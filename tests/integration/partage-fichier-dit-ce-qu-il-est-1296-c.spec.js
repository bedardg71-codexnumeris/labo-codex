import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racineProjet = path.resolve(__dirname, '..', '..');
const indexHtml = 'file://' + path.join(racineProjet, 'index.html');

// 1.296, lot C (#840, #696, #1091) — LE FICHIER PARTAGÉ DIT D'OÙ IL VIENT ET CE QU'IL EST (24 déc. 2026).
//
// Trajet réel entre DEUX espaces, comme #643 : l'émettrice, dans un service d'orthopédagogie fictif, fabrique le
// fichier signé de sa grille ; il passe dans un espace vierge ; la fenêtre de réception dit la provenance et que
// c'est une copie ; « Partagés » garde la provenance. Puis la fenêtre de partage dit la copie, et une grille trop
// décrite est refusée avant elle. Données fictives. Textes PROPOSÉS, à valider par Grégoire.

const patternsAttendus = [
    /version\.json.*access control/i,
    /Cross origin requests are only supported/i,
    /Not allowed to load local resource.*\.(svg|png)/i,
    // Chromium formule autrement les mêmes refus du protocole file:// (playwright.chromium.config.js).
    /Failed to load resource: net::ERR_(FAILED|FILE_NOT_FOUND)/i,
    /has been blocked by CORS policy/i
];
const estErreurAttendue = (msg) => patternsAttendus.some((re) => re.test(msg));

function attacherCaptureErreurs(page, erreurs, dialogues) {
    page.on('pageerror', (e) => { const m = `pageerror: ${e.message}`; if (!estErreurAttendue(m)) erreurs.push(m); });
    page.on('console', (msg) => {
        if (msg.type() === 'error') { const m = `console.error: ${msg.text()}`; if (!estErreurAttendue(m)) erreurs.push(m); }
    });
    page.on('dialog', (d) => { if (dialogues) dialogues.push(d.message()); d.dismiss().catch(() => {}); });
}

const AUTEUR = 'Collègue fictive 1296';

async function ouvrir(page) {
    await page.goto(indexHtml);
    await page.waitForLoadState('domcontentloaded');
    await attendreApplication(page);
}

/** Pose un trimestre actif et, si `service` est donné, un service fictif actif ('ortho' ou 'centre-aide'). */
async function poserContexte(page, service) {
    await page.evaluate((service) => {
        window.db.setSync('trimestres', [{ id: 'h2027', nom: 'Hiver 2027', annee: 2027, session: 'H', actif: true }]);
        window.db.setSync('trimestreActif', 'h2027');
        if (!service) return;
        // security-ok: fixture littérale du banc, aucune source externe.
        const fiche = { id: 'SERVICE-FICTIF', nature: 'service', nom: 'Service fictif', actif: true };
        if (service === 'centre-aide') fiche.typeService = 'centre-aide';
        // security-ok: fixture littérale du banc, aucune source externe.
        window.db.setSync('cours', [fiche]);
        window.db.setSync('groupeCoursActif', { id: 'GC-FICTIF', coursId: 'SERVICE-FICTIF' });
    }, service);
}

const GRILLE = { id: 'G1296', nom: 'Grille fictive du service', type: 'holistique', criteres: [
    { id: 'c1', nom: 'Structure fictive', ponderation: 50 }, { id: 'c2', nom: 'Rigueur fictive', ponderation: 50 }] };

/** Émet le fichier signé d'une grille depuis un espace dont le contexte actif est donné. */
async function emettre(browser, erreurs, service) {
    const ctxA = await browser.newContext();
    const pageA = await ctxA.newPage();
    attacherCaptureErreurs(pageA, erreurs);
    await ouvrir(pageA);
    await poserContexte(pageA, service);
    const r = await pageA.evaluate(async ({ auteur, grille }) => {
        // security-ok: fixture littérale du banc, aucune source externe.
        window.db.setSync(cle('grillesTemplates'), [grille]);
        const avant = JSON.stringify(window.db.getSync(cle('grillesTemplates'), []));
        const pkg = await window.partageFormat.construirePackageSigne(grille, { type: 'grille', identiteAuteur: auteur });
        const blob = await window.partageExport.genererLcz(pkg);
        const octets = new Uint8Array(await blob.arrayBuffer());
        let binaire = '';
        octets.forEach((o) => { binaire += String.fromCharCode(o); });
        return { base64: btoa(binaire), manifest: pkg.manifest,
            materielIntact: JSON.stringify(window.db.getSync(cle('grillesTemplates'), [])) === avant };
    }, { auteur: AUTEUR, grille: GRILLE });
    await ctxA.close();
    return r;
}

/** Ouvre le fichier dans un espace VIERGE (contexte d'enseignement) ; rend la fenêtre, importe, lit « Partagés ». */
async function recevoir(browser, erreurs, base64) {
    const ctxB = await browser.newContext();
    const page = await ctxB.newPage();
    attacherCaptureErreurs(page, erreurs);
    await ouvrir(page);
    await poserContexte(page, null);
    const r = await page.evaluate(async (base64) => {
        const binaire = atob(base64);
        const octets = new Uint8Array(binaire.length);
        for (let i = 0; i < binaire.length; i++) octets[i] = binaire.charCodeAt(i);
        const promesse = window.partageImport.importerFichier(new File([octets], 'grille-1296.luciole'));
        await new Promise(res => setTimeout(res, 500));
        const previz = document.getElementById('modalPartagePreviz');
        const texte = (id) => { const n = previz && previz.querySelector('#' + id); return n ? n.textContent : null; };
        const provenance = texte('partage-previz-provenance');
        const copie = texte('partage-previz-copie');
        const paragraphes = previz ? [...previz.querySelectorAll('p')].map(p => p.textContent) : [];
        const bouton = previz ? previz.querySelector('[data-decision="importer"]') : null;
        if (bouton) bouton.click();
        const issue = await promesse;
        window.partageImport.rafraichirSection();
        const liste = document.getElementById('partage-imports-liste');
        const dansListe = liste ? [...liste.querySelectorAll('.partage-provenance')].map(n => n.textContent) : [];
        const rangees = window.partageSection.rangeesDeuxColonnes('grille');
        const recue = (window.db.getSync('partage_grilles', []) || [])[0] || null;
        // Le ré-export : ce que « Partagés » passerait au paquet, depuis CET espace (enseignement).
        const repart = recue ? window.partageFormat.construirePackage(recue, {
            type: 'grille', identiteAuteur: 'Receveuse fictive', lecteurs: { cartouchesDeGrille: () => [], grilleParId: () => recue },
            natureContexte: window.partageSection.natureContextePour(recue) }).manifest : null;
        return { statut: issue.statut, provenance, copie, paragraphes, dansListe,
            ligne: rangees ? rangees.rangees[0].ligne : null,
            registre: (window.db.getSync('partage_packagesImportes', []) || []).map(e => e.natureContexte),
            itemPorteLaNature: JSON.stringify(recue || {}).includes('natureContexte'),
            natureRepartie: repart ? (repart.natureContexte || null) : undefined };
    }, base64);
    await ctxB.close();
    return r;
}

test('#840 · un fichier parti d\'un service d\'orthopédagogie dit sa provenance, à la réception et dans « Partagés »', async ({ browser }) => {
    const erreurs = [];
    const emis = await emettre(browser, erreurs, 'ortho');
    console.log('MANIFESTE →', JSON.stringify({ natureContexte: emis.manifest.natureContexte }));
    expect(emis.manifest.natureContexte).toBe('service');
    expect(emis.materielIntact).toBe(true);

    const recu = await recevoir(browser, erreurs, emis.base64);
    console.log('RÉCEPTION →', JSON.stringify(recu));
    expect(recu.statut).toBe('importe');
    expect(recu.provenance).toBe('Provenance : Orthopédagogie');
    expect(recu.dansListe).toEqual(['Provenance : Orthopédagogie']);
    expect(recu.ligne).toBe('par ' + AUTEUR + ' · Provenance : Orthopédagogie');
    expect(recu.registre).toEqual(['service']);
    expect(recu.itemPorteLaNature).toBe(false);
    // Reçu en enseignement, il repartirait avec sa nature d'ORIGINE.
    expect(recu.natureRepartie).toBe('service');

    expect(erreurs, `Erreurs console : ${erreurs.join(' | ')}`).toEqual([]);
});

test('#840 · un centre d\'aide est nommé par son mot', async ({ browser }) => {
    const erreurs = [];
    const emis = await emettre(browser, erreurs, 'centre-aide');
    expect(emis.manifest.natureContexte).toBe('centre-aide');
    const recu = await recevoir(browser, erreurs, emis.base64);
    expect(recu.provenance).toBe('Provenance : Centre d’aide');
    expect(erreurs, `Erreurs console : ${erreurs.join(' | ')}`).toEqual([]);
});

test('#840 · un fichier parti SANS cours actif s\'ouvre et ne dit aucune provenance ; #696 · la réception dit la copie', async ({ browser }) => {
    const erreurs = [];
    const emis = await emettre(browser, erreurs, null);
    expect(emis.manifest).not.toHaveProperty('natureContexte');

    const recu = await recevoir(browser, erreurs, emis.base64);
    console.log('RÉCEPTION (sans nature) →', JSON.stringify(recu));
    expect(recu.statut).toBe('importe');
    // Témoin : la fenêtre a bien été lue.
    expect(recu.paragraphes.some(p => p.startsWith('Contenu : '))).toBe(true);
    expect(recu.provenance).toBe(null);
    expect(recu.paragraphes.join(' | ')).not.toContain('Provenance');
    expect(recu.dansListe).toEqual([]);
    expect(recu.ligne).toBe('par ' + AUTEUR);
    expect(recu.registre).toEqual([null]);
    expect(recu.natureRepartie).toBe(null);
    // #696 — une seule phrase, qui dit la copie ET sa place à part.
    expect(recu.copie).toBe('C\'est une copie : ce que tu en fais ne change rien à l\'original. Elle reste à part, dans la section « Partagés ».');
    expect(recu.paragraphes.filter(p => /à part/.test(p))).toHaveLength(1);

    expect(erreurs, `Erreurs console : ${erreurs.join(' | ')}`).toEqual([]);
});

test('#696 · la fenêtre de partage dit que la personne reçoit une copie ; #1091 · une grille trop décrite est refusée avant elle', async ({ page }) => {
    const erreurs = []; const dialogues = [];
    attacherCaptureErreurs(page, erreurs, dialogues);
    await ouvrir(page);
    await poserContexte(page, null);

    const r = await page.evaluate(async (grille) => {
        // #696 : la vraie fenêtre, puis « Annuler » (rien n'est téléchargé).
        const promesse = window.partageExport.exporterEntite(grille, 'grille');
        await new Promise(res => setTimeout(res, 300));
        const fenetre = document.getElementById('modalPartageExport');
        const copie = fenetre && fenetre.querySelector('#partage-export-copie');
        const texteCopie = copie ? copie.textContent : null;
        const annuler = fenetre && fenetre.querySelector('[data-decision="annuler"]');
        if (annuler) annuler.click();
        const issueOk = await promesse;

        // #1091 : 21 descripteurs sur un critère. Aucune fenêtre ne doit s'ouvrir.
        const par = {};
        for (let i = 0; i < 21; i++) par['N' + i] = 'Texte fictif ' + i;
        const trop = JSON.parse(JSON.stringify(grille));
        trop.id = 'G1296-TROP';
        trop.criteres[0].descripteurs = { parNiveau: par };
        const issueTrop = await window.partageExport.exporterEntite(trop, 'grille');
        return { texteCopie, issueOk, issueTrop, fenetreApresRefus: !!document.getElementById('modalPartageExport') };
    }, GRILLE);
    console.log('PARTAGE →', JSON.stringify(r), '· dialogues →', JSON.stringify(dialogues));

    expect(r.texteCopie).toBe('La personne reçoit une copie. Ce qu\'elle en fait ne change rien à ton original.');
    expect(r.issueOk).toBe(false);
    expect(r.issueTrop).toBe(false);
    expect(r.fenetreApresRefus).toBe(false);
    expect(dialogues).toEqual([
        'Le critère « Structure fictive » a des descripteurs pour plus de 20 niveaux. Retire ceux qui ne servent plus avant de partager.'
    ]);

    expect(erreurs, `Erreurs console : ${erreurs.join(' | ')}`).toEqual([]);
});
