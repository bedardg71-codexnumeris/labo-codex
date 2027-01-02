import { test, expect } from '@playwright/test';
import { mkdirSync, writeFileSync, rmSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racineProjet = path.resolve(__dirname, '..', '..');
const indexHtml = 'file://' + path.join(racineProjet, 'index.html');

// =======================================================================
// 1.322 (1er janv. 2027) — LE RENVOI AUX ARCHIVES GARDE LES FICHIERS DU TABLEAU BLANC
// =======================================================================
//
// Constat D de l'audit du 1er janvier 2027 : l'archive d'un trimestre ne prenait que les productions
// (`fichiersTravaux`, `corbeilleFichiers`). « Renvoyer aux archives » retirait pourtant les listes du
// tableau blanc : ses documents et ses photos restaient sans liste, le codex suivant ne les emportait pas,
// et ils disparaissaient. Ici, dans la vraie page :
//
//   1. un trimestre clos h2032 avec un document du tableau blanc (`fichiersModelisation`) et deux photos
//      posées sur un tableau (`imagesTableauBlanc`), dont une sert AUSSI dans le trimestre en cours ;
//   2. ARCHIVER, VÉRIFIER : l'archive porte les trois fichiers ;
//   3. RENVOYER : la fenêtre les compte à part des productions ; le document et la photo propre au
//      trimestre partent, la photo partagée RESTE ;
//   4. FAIRE REVENIR : les listes, le tableau et les fichiers sont ceux d'avant, octet pour octet.
//
// Le banc est celui d'e3-renvoyer-trimestre.spec.js (même espace, mêmes aides). Noms fictifs.

const IPAD_PORTRAIT = { width: 820, height: 1180 };

const patternsAttendus = [
    /version\.json.*access control/i,
    /Cross origin requests are only supported/i,
    /Not allowed to load local resource.*\.(svg|png)/i,
    /Failed to load resource/i
];

function brancherEcouteurs(page) {
    const erreurs = [];
    const estAttendue = (m) => patternsAttendus.some((re) => re.test(m)) || /\[Archives\] Renvoi interrompu/.test(m);
    page.on('pageerror', (e) => { const m = `pageerror: ${e.message}`; if (!estAttendue(m)) erreurs.push(m); });
    page.on('console', (msg) => { if (msg.type() === 'error') { const m = `console.error: ${msg.text()}`; if (!estAttendue(m)) erreurs.push(m); } });
    page.on('dialog', (d) => d.accept().catch(() => {}));
    return erreurs;
}

async function poserEspace(page) {
    await page.goto(indexHtml);
    await page.waitForLoadState('domcontentloaded');
    await attendreApplication(page);
    await page.evaluate(async () => {
        localStorage.clear();
        if (window.db && db.memoryCache) db.memoryCache.clear();
        await new Promise((res) => {
            const req = indexedDB.deleteDatabase('LaboCodexDB');
            req.onsuccess = req.onerror = req.onblocked = () => res();
            setTimeout(res, 1500);
        });
    });
    await page.reload();
    await page.waitForLoadState('domcontentloaded');
    await attendreApplication(page);
    await page.evaluate(async () => {
        const ecrire = (k, v) => db.setSync(k, v);
        ecrire('trimestres', [
            { id: 'a2032', nom: 'Automne 2032', actif: true },
            { id: 'h2032', nom: 'Hiver 2032', archive: true, dateFin: '2032-05-20' }
        ]);
        ecrire('trimestreActif', 'a2032');
        ecrire('cours', [{ id: 'C1', codeCours: '601-101-MQ', nomCours: 'Cours fictif' }]);
        ecrire('profilEnseignant', { nom: 'Enseignant fictif', courriel: 'avant@exemple.test' });
        ecrire('h2032_groupesCours', [{ id: 'GC_H1', coursId: 'C1', groupeNum: '1' }, { id: 'GC_H2', coursId: 'C1', groupeNum: '2' }]);
        ecrire('h2032_groupeEtudiants', [
            { da: '0000001', nom: 'Élève fictive Une', groupe: '1' },
            { da: '0000002', nom: 'Élève fictif Deux', groupe: '2' },
            { da: '0000009', nom: 'Élève fictif Doubleur', groupe: '2' }
        ]);
        ecrire('h2032_evaluationsSauvegardees', [{ id: 'EV1', etudiantDA: '0000001', note: 80 }]);
        ecrire('h2032_productions', [{ id: 'P1', titre: 'Production fictive', coursId: 'C1' }, { id: 'P2', titre: 'Autre production', coursId: 'C1' }]);
        ecrire('h2032_fichiersTravaux', [
            { id: 'FT_h1', nomFichier: 'copie-une.pdf', etudiantDA: '0000001', groupeCoursId: 'GC_H1', tailleFichier: 120000, typeMIME: 'application/pdf' },
            { id: 'FT_h2', nomFichier: 'copie-deux.pdf', etudiantDA: '0000009', groupeCoursId: 'GC_H2', tailleFichier: 64000, typeMIME: 'application/pdf' }
        ]);
        ecrire('h2032_corbeilleFichiers', [
            { id: 'FT_hc', nomFichier: 'jetee.pdf', etudiantDA: '0000002', groupeCoursId: 'GC_H2', tailleFichier: 9000, dateSuppression: '2032-03-01T00:00:00.000Z' }
        ]);
        ecrire('seancesCompletes_gc_GC_H1', [{ id: 'S1' }]);
        ecrire('seancesCompletes_gc_GC_H2', [{ id: 'S2' }]);
        ecrire('thumbnail_FT_h1', 'data:image/png;base64,AAAA');
        ecrire('thumbnail_FT_a1', 'data:image/png;base64,CCCC');
        ecrire('a2032_groupesCours', [{ id: 'GC_A1', coursId: 'C1', groupeNum: '1' }]);
        ecrire('a2032_groupeEtudiants', [{ da: '0000009', nom: 'Élève fictif Doubleur', groupe: '1' }]);
        ecrire('a2032_productions', [{ id: 'PA', titre: 'Production d\'automne', coursId: 'C1' }]);
        ecrire('seancesCompletes_gc_GC_A1', [{ id: 'SA' }]);
        await db.flush();
    });
    await page.reload();
    await page.waitForLoadState('domcontentloaded');
    await attendreApplication(page);
    // Le magasin des copies : WebKit éphémère refuse un Blob dans IndexedDB ; le magasin de `db`
    // est tenu en mémoire, et la VRAIE pile travauxStockage → db.storeBlob/getBlob/deleteBlob s'en sert.
    await page.evaluate(async () => {
        window.__copies = new Map();
        window.__refuserRetrait = null;
        db.storeBlob = async (enr) => { window.__copies.set(enr.id, enr); };
        db.getBlob = async (id) => window.__copies.get(id) || null;
        db.deleteBlob = async (id) => {
            if (window.__refuserRetrait && window.__refuserRetrait(id)) throw new Error('retrait refusé (banc)');
            window.__copies.delete(id);
        };
        db.listBlobIds = async () => [...window.__copies.keys()];
        const octets = (n, g) => { const u = new Uint8Array(n); let x = g; for (let i = 0; i < n; i++) { x = (x * 1103515245 + 12345) >>> 0; u[i] = x >>> 24; } return u; };
        await travauxStockage.stockerBlob('FT_h1', new Blob([octets(120000, 1)], { type: 'application/pdf' }), '0000001', '');
        await travauxStockage.stockerBlob('FT_h2', new Blob([octets(64000, 2)], { type: 'application/pdf' }), '0000009', '');
        await travauxStockage.stockerBlob('FT_hc', new Blob([octets(9000, 3)], { type: 'application/pdf' }), '0000002', '');
        await travauxStockage.stockerBlob('FT_a1', new Blob([octets(5000, 4)], { type: 'application/pdf' }), '0000009', '');
        // AUDIT : un document du tableau blanc et une photo posée sur un tableau du trimestre clos
        await travauxStockage.stockerBlob('FM_h1', new Blob([octets(30000, 7)], { type: 'application/pdf' }), '', '');
        db.setSync('h2032_fichiersModelisation', [{ id: 'FM_h1', nomFichier: 'document-fictif.pdf', typeMIME: 'application/pdf', tailleFichier: 30000, source: 'modelisation', dateImport: '2032-02-01T00:00:00.000Z' }]);
        const fi = await TableauBlancTableaux.inscrireImage('h2032', new Blob([octets(20000, 8)], { type: 'image/jpeg' }), { largeur: 100, hauteur: 80 });
        window.__idImage = fi.id;
        const fp = await TableauBlancTableaux.inscrireImage('h2032', new Blob([octets(15000, 9)], { type: 'image/jpeg' }), { largeur: 90, hauteur: 60 });
        window.__idImagePartagee = fp.id;
        // La même photo sert dans le trimestre en cours (un tableau repris) : sa liste la désigne aussi.
        db.setSync('a2032_imagesTableauBlanc', (db.getSync('h2032_imagesTableauBlanc', []) || []).filter((f) => f.id === fp.id));
        const tb = TableauBlancTableaux.creer('h2032', { groupeActif: null, nom: 'Tableau fictif' });
        await TableauBlancTableaux.enregistrerContenu('h2032', tb.id, { version: 1, objets: [{ id: 'i1', k: 'image', img: fi.id, x: 1, y: 1, l: 100, r: 0.8 }, { id: 't1', k: 'texte', text: 'fictif', x: 2, y: 2 }] });
        await db.flush();
        window.SecuriteExportPreview.previewZipEtConfirmer = async () => true;
        window.FichierSortant.telecharger = (blob, nom) => { window.__archive = { blob, nom }; return { methode: 'banc' }; };
        window.FichierSortant.confirmerTelechargement = async () => true;
    });
}

/** Toutes les clés (valeur sérialisée) et tous les fichiers (taille et somme des octets). */
async function photo(page) {
    return page.evaluate(async () => {
        const cles = {};
        for (const k of await db.keys()) cles[k] = JSON.stringify(await db.get(k));
        const copies = {};
        for (const id of await db.listBlobIds()) {
            const b = await travauxStockage.recupererBlob(id);
            const u8 = new Uint8Array(await b.arrayBuffer());
            let h = 0; for (let i = 0; i < u8.length; i++) h = (h * 31 + u8[i]) >>> 0;
            copies[id] = b.size + ':' + h;
        }
        return { cles, copies };
    });
}

const DU_TRIMESTRE = (k) => k.startsWith('h2032_') || k.startsWith('seancesCompletes_gc_GC_H') || k === 'thumbnail_FT_h1';
function horsTrimestre(p) {
    const cles = {};
    for (const k of Object.keys(p.cles)) if (!DU_TRIMESTRE(k) && k !== 'trimestres') cles[k] = p.cles[k];
    const copies = {};
    for (const id of Object.keys(p.copies)) if (!['FT_h1', 'FT_h2', 'FT_hc'].includes(id)) copies[id] = p.copies[id];
    return { cles, copies };
}

async function lireFenetre(page) {
    const fenetre = page.locator('#overlay-ui-dialogue');
    await expect(fenetre).toBeVisible({ timeout: 30000 });
    const titre = await fenetre.locator('#ui-dialogue-titre').innerText();
    const message = await fenetre.locator('.modal-section').innerText();
    return { fenetre, titre, message };
}

async function attendreFenetre(page, titre) {
    await expect(page.locator('#ui-dialogue-titre')).toHaveText(titre, { timeout: 30000 });
    return lireFenetre(page);
}

async function fermerFenetre(page) {
    const fenetre = page.locator('#overlay-ui-dialogue');
    await fenetre.locator('.modal-actions button').first().click();
    await expect(fenetre).toHaveCount(0);
}

/** Archive h2032 (E1) sans fenêtre, écrit le ZIP sur disque, le vérifie par le vrai bouton. */
async function archiverEtVerifier(page, dossierTmp, rang) {
    await page.evaluate(() => { window.__archive = null; });
    await page.evaluate(() => ReserveTrimestre.archiverTrimestre('h2032', { sansConfirmation: true }));
    return ecrireEtVerifier(page, dossierTmp, rang);
}

async function ecrireEtVerifier(page, dossierTmp, rang) {
    await page.waitForFunction(() => window.__archive && window.__archive.blob, null, { timeout: 30000 });
    const rendu = await page.evaluate(async () => {
        const u8 = new Uint8Array(await window.__archive.blob.arrayBuffer());
        let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
        return { base64: btoa(s), nom: window.__archive.nom };
    });
    const fichier = path.join(dossierTmp, rang + '-' + rendu.nom);
    writeFileSync(fichier, Buffer.from(rendu.base64, 'base64'));
    await page.evaluate(() => ReserveReglages.rafraichir());
    const attente = page.waitForEvent('filechooser');
    await page.evaluate(() => document.querySelector('[data-action="ReserveVerifier.actionVerifier"][data-param="h2032-trimestre"]').click());
    await (await attente).setFiles(fichier);
    expect((await lireFenetre(page)).titre).toBe('Archive vérifiée');
    await fermerFenetre(page);
    return fichier;
}

async function ouvrirArchives(page) {
    await page.evaluate(() => { afficherSection('reglages'); afficherSousSection('reglages-donnees'); });
    const accordeon = page.locator('#accordeon-reserve');
    await expect(accordeon).toBeVisible();
    if (await accordeon.evaluate((el) => el.classList.contains('ferme'))) await accordeon.locator('.accordeon-header').click();
    await expect(accordeon).not.toHaveClass(/\bferme\b/);
}


// #1159 (lot 6, 25 oct. 2026) — RÉANCRÉ : les trimestres clos sont rangés en bas de la bibliothèque, sous
// « Clos (n) », replié ; le banc l'ouvre comme l'utilisateur, par son intitulé (s'il ne l'est pas déjà).
const ouvrirClos = async (modale) => {
    const intitule = modale.locator('details.biblio2-repli:not([open]) > summary');
    if (await intitule.count()) await intitule.click();
};

/** Le menu ⋮ de la carte h2032 : « Renvoyer aux archives… », puis le fichier. */
async function renvoyerParLeMenu(page, fichier) {
    await page.evaluate(() => ouvrirBibliothequeTrimestreV2());
    const modale = page.locator('#modalBibliothequeTrimestres');
    await expect(modale).toBeVisible();
    const geste = modale.locator('[data-action="ReserveRenvoyer.actionRenvoyer"]');
    await expect(geste).toHaveCount(1);
    await expect(geste).toHaveAttribute('data-param', 'h2032');
    await ouvrirClos(modale);
    await modale.locator('[data-param="biblio-menu-h2032"]').click();
    await expect(geste).toBeVisible();
    await expect(geste).toHaveText('Renvoyer aux archives…');
    const boite = await geste.boundingBox();
    expect(boite.x).toBeGreaterThanOrEqual(0);
    expect(boite.x + boite.width).toBeLessThanOrEqual(IPAD_PORTRAIT.width);
    const attente = page.waitForEvent('filechooser');
    await geste.click();
    await (await attente).setFiles(fichier);
}

async function faireRevenir(page, fichier) {
    await page.evaluate(() => ReserveReglages.rafraichir());
    const bouton = page.locator('#reserve-reglages-table-conteneur tr', { hasText: 'Trimestre entier' }).locator('[data-action="ReserveEmprunter.actionEmprunter"]');
    const attente = page.waitForEvent('filechooser');
    await bouton.click();
    await (await attente).setFiles(fichier);
    const f = await attendreFenetre(page, 'Faire revenir Hiver 2032 ?');
    await f.fenetre.locator('.modal-actions button', { hasText: 'Faire revenir' }).click();
    const b = await attendreFenetre(page, 'Trimestre revenu');
    await fermerFenetre(page);
    return b;
}


test.use({ viewport: IPAD_PORTRAIT });
test('1.322 · le document et les photos du tableau blanc partent avec l\'archive et en reviennent ; la photo partagée reste', async ({ page }) => {
    test.setTimeout(300000);
    page.setDefaultTimeout(15000);
    const erreurs = brancherEcouteurs(page);
    await poserEspace(page);
    await ouvrirArchives(page);
    const dossierTmp = path.join(__dirname, '.tmp-renvoi-tableau-blanc');
    mkdirSync(dossierTmp, { recursive: true });
    const ids = await page.evaluate(() => ({ image: window.__idImage, partagee: window.__idImagePartagee }));
    const duTableauBlanc = (p) => {
        const cles = {};
        for (const k of Object.keys(p.cles)) if (/^h2032_(fichiersModelisation|imagesTableauBlanc|tableauxBlancs|tableauBlanc)/.test(k)) cles[k] = p.cles[k];
        const copies = {};
        for (const id of ['FM_h1', ids.image, ids.partagee]) copies[id] = p.copies[id];
        return { cles, copies };
    };
    try {
        const avant = await photo(page);
        expect(Object.keys(avant.copies)).toEqual(expect.arrayContaining(['FM_h1', ids.image, ids.partagee]));
        expect(Object.keys(duTableauBlanc(avant).cles).length).toBeGreaterThanOrEqual(3);

        // 2. L'archive porte les trois fichiers du tableau blanc.
        const fichier = await archiverEtVerifier(page, dossierTmp, 1);
        const JSZip = (await import('jszip')).default;
        const entrees = Object.keys((await JSZip.loadAsync(readFileSync(fichier))).files).join('\n');
        for (const id of ['FT_h1', 'FT_h2', 'FT_hc', 'FM_h1', ids.image, ids.partagee]) expect(entrees).toContain('/travaux/' + id + '.');

        // 3. Le renvoi : comptés à part ; la photo partagée reste.
        await renvoyerParLeMenu(page, fichier);
        let f = await attendreFenetre(page, 'Renvoyer Hiver 2032 aux archives ?');
        expect(f.message).toContain('3 étudiant·es, 3 productions, 2 fichiers du tableau blanc, environ');
        await f.fenetre.locator('.modal-actions button', { hasText: 'Renvoyer aux archives' }).click();
        f = await attendreFenetre(page, 'Hiver 2032 est renvoyé aux archives');
        expect(f.message).toContain('3 productions retirées, 2 fichiers du tableau blanc retirés.');
        await fermerFenetre(page);
        const renvoye = await photo(page);
        expect(Object.keys(renvoye.cles).filter((k) => k.startsWith('h2032_'))).toEqual([]);
        expect(Object.keys(renvoye.copies).sort()).toEqual(['FT_a1', ids.partagee].sort());
        expect(renvoye.copies[ids.partagee]).toBe(avant.copies[ids.partagee]);
        expect(renvoye.cles.a2032_imagesTableauBlanc).toBe(avant.cles.a2032_imagesTableauBlanc);

        // 4. « Faire revenir » : le tableau blanc du trimestre est celui d'avant.
        await faireRevenir(page, fichier);
        const revenu = await photo(page);
        expect(duTableauBlanc(revenu)).toEqual(duTableauBlanc(avant));
        expect(revenu.copies).toEqual(avant.copies);
        expect(erreurs).toEqual([]);
    } finally {
        rmSync(dossierTmp, { recursive: true, force: true });
    }
});
