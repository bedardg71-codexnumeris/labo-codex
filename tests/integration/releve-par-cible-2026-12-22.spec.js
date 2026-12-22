import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { ouvrirEspaceVide, enDemo } from './harness/deux-temps-de-banc.js';

// =======================================================================
// LE RELEVÉ PAR CIBLE REMIS À L'ÉLÈVE, DANS L'APPLICATION RÉELLE (22 DÉCEMBRE 2026)
// =======================================================================
// Rapport : `plans de travail/RAPPORT-2026-12-22-releve-par-cible.md`. Les bancs Vitest jugent le modèle et le PDF ;
// celui-ci joue les gestes dans le navigateur, sur le troisième groupe de la démo (« Par standards »), où le banc pose
// un cours fictif : douze cibles dont six dédoublées (trimestre et finale), l'échelle 0-IDME, deux productions passées
// et trois à venir. Aucune donnée réelle : les élèves sont ceux de la démo (Girafe Lumineuse, Panthère Cordiale).
//   A · au tableau des cibles : la case « À confirmer », « Confirmer ce niveau », puis « Retirer la confirmation » ;
//   B · au profil : « Relevé de l'élève », l'aperçu (cible évaluée, « À confirmer », « Pas encore évaluée », cibles
//       jumelées sur une ligne), ni note ni pourcentage, et le PDF téléchargé ;
//   C · au tableau : « Relevés du groupe », un .zip d'un PDF par élève.
// L'attente du démarrage est celle du harnais (`ouvrirEspaceVide` → `attendreApplication`, `window.demarrageTermine`).

const require = createRequire(import.meta.url);
const JSZip = require('../../libs/jszip.min.js');
const GIRAFE = '9700002';
const PANTHERE = '9700003';
const JOUR = new Date('2027-02-12T15:00:00');
const caseDe = (page, da, cible) => page.locator(`.tc-tableau [data-tc="case"][data-da="${da}"][data-cible="${cible}"]`);
/** Le texte posé dans un PDF de jsPDF (non compressé) : les chaînes de ses opérateurs `Tj`. */
const texteDuPDF = (octets) => {
    const morceaux = [];
    const re = /\(((?:\\.|[^\\)])*)\) Tj/g;
    const brut = Buffer.from(octets).toString('latin1');
    let m;
    while ((m = re.exec(brut)) !== null) morceaux.push(m[1].replace(/\\(\d{3})/g, (_, o) => String.fromCharCode(parseInt(o, 8))).replace(/\\(.)/g, '$1'));
    // jsPDF écrit en WinAnsi : l'apostrophe typographique y est l'octet 0x92.
    return morceaux.join('\n').replace(/\x92/g, '’');
};

/** Le cours fictif : posé par les écrivains réels (`EnsemblesCibles.enregistrer`, `InscriptionsCibles.inscrire`). */
async function poserLeCoursFictif(page) {
    await page.evaluate(() => activerModeDemo());
    await expect.poll(() => enDemo(page)).toBe(true);
    await page.selectOption('#selectGroupeCoursHeader', 'GC_DEMO_STD');
    await expect.poll(() => page.evaluate(() => (db.getSync('groupeCoursActif', null) || {}).id)).toBe('GC_DEMO_STD');
    const pose = await page.evaluate(async ([G, P]) => {
        const noms = ['Dégager le sujet d’un texte', 'Repérer les procédés d’écriture', 'Formuler une idée principale', 'Appuyer une idée par une citation',
            'Construire un paragraphe', 'Organiser un plan', 'Rédiger une introduction', 'Rédiger un développement', 'Rédiger une conclusion',
            'Réviser la syntaxe', 'Réviser l’orthographe', 'Respecter les normes de présentation'];
        const cibles = [];
        noms.forEach((nom, i) => {
            const k = i + 1;
            const c = { id: 'c' + k, etiquette: nom, enonce: '', poids: 5, terminale: false, criteres: [] };
            if (k === 3 || k === 4) c.niveauRetenu = 'deuxieme';
            cibles.push(c);
            if ([5, 7, 8, 9, 10, 11].includes(k)) cibles.push({ id: 'f' + k, etiquette: nom + ' (finale)', enonce: '', poids: 5, terminale: false, criteres: [], jumelleId: 'c' + k });
        });
        const refus = EnsemblesCibles.motifsRefusCibles(cibles);
        const ensemble = await EnsemblesCibles.enregistrer({ id: 'ENSC_DEMO_STD', coursId: 'demo-cours-std', cibles });
        const echelles = db.getSync(cle('echellesTemplates'), []);
        const e = echelles.find(x => x.id === 'ECH_DEMO_STD');
        const N = [['0', 'Données insuffisantes', 0, 19.99, 0], ['I', 'Insuffisant', 20, 49.99, 40], ['D', 'En développement', 50, 67.49, 60], ['M', 'Maîtrisé', 67.5, 87.49, 75], ['E', 'Étendu', 87.5, 100, 100]];
        e.niveaux = N.map(([code, nom, min, max, valeurCalcul], i) => Object.assign({}, e.niveaux[i], { code, nom, min, max, valeurCalcul }));
        db.setSync(cle('echellesTemplates'), echelles);
        const productions = db.getSync(cle('productions'), []);
        const modele = productions.find(p => p.id === 'PROD_DEMO_STD_DEUXRIVES');
        const Pr = (id, titre, date, cs, n) => Object.assign({}, modele, { id, titre, description: titre, dateEcheance: date, ciblesRenseignees: cs, numero: n });
        db.setSync(cle('productions'), productions.filter(p => !/^PROD_DEMO_STD/.test(p.id)).concat([
            Pr('PROD_DEMO_STD_DEUXRIVES', 'Artefact 1', '2027-01-29', ['c1', 'c2', 'c3'], 1),
            Pr('PROD_DEMO_STD_MARINE', 'Artefact 2', '2027-02-05', ['c1', 'c3', 'c4', 'c5'], 2),
            Pr('PROD_DEMO_STD_A3', 'Artefact 3', '2027-02-26', ['c3', 'c4', 'c5', 'c8'], 3),
            Pr('PROD_DEMO_STD_A4', 'Artefact 4', null, ['c6', 'c7'], 4),
            Pr('PROD_DEMO_STD_FIN', 'Épreuve finale', '2027-05-20', ['f5', 'f7', 'f8', 'f9', 'f10', 'f11', 'c12'], 5)]));
        db.setSync(cle('inscriptionsCibles'), db.getSync(cle('inscriptionsCibles'), []).filter(i => i.ensembleId !== 'ENSC_DEMO_STD'));
        const I = (da, cibleId, niveau, date, productionId) => ({ da, ensembleId: 'ENSC_DEMO_STD', cibleId, niveau, echelleId: 'ECH_DEMO_STD', date,
            productionId: productionId || null, origine: productionId ? 'production' : 'observation' });
        const inscrit = await InscriptionsCibles.inscrire([
            I(G, 'c1', 'D', '2027-01-29', 'PROD_DEMO_STD_DEUXRIVES'), I(G, 'c1', 'M', '2027-02-05', 'PROD_DEMO_STD_MARINE'),
            I(G, 'c2', 'I', '2027-01-29', 'PROD_DEMO_STD_DEUXRIVES'),
            I(G, 'c3', 'D', '2027-01-29', 'PROD_DEMO_STD_DEUXRIVES'), I(G, 'c3', 'M', '2027-02-05', 'PROD_DEMO_STD_MARINE'),
            I(G, 'c4', 'M', '2027-02-05', 'PROD_DEMO_STD_MARINE'),
            I(G, 'c5', 'D', '2027-02-05', 'PROD_DEMO_STD_MARINE'), I(G, 'f5', 'M', '2027-02-10'),
            I(P, 'c1', 'E', '2027-01-29', 'PROD_DEMO_STD_DEUXRIVES')]);
        await db.flush();
        return { refus, ensemble, inscrit: inscrit.ok };
    }, [GIRAFE, PANTHERE]);
    expect(pose).toEqual({ refus: [], ensemble: true, inscrit: true });
    await page.clock.setFixedTime(JOUR);
}

async function ouvrirLeTableau(page) {
    await page.evaluate(() => naviguerVers('evaluations', 'tableau'));
    await expect(page.locator('.tc-tableau')).toBeVisible();
}

test.beforeEach(async ({ page }) => {
    test.setTimeout(180000);
    page.setDefaultTimeout(20000);
    await ouvrirEspaceVide(page, 1180, 820);
    await poserLeCoursFictif(page);
});

test('A · au tableau des cibles : « À confirmer », « Confirmer ce niveau », puis « Retirer la confirmation »', async ({ page }) => {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    await ouvrirLeTableau(page);
    await expect(page.locator('.tc-case--a-confirmer')).toHaveCount(1);
    await expect(caseDe(page, GIRAFE, 'c4')).toContainText('À confirmer');
    const niveauDeC4 = () => page.evaluate((da) => { const l = ReleveCibles.lire(da).lignes[3]; return [l.etat, l.niveau, l.confirme]; }, GIRAFE);
    expect(await niveauDeC4()).toEqual(['a-confirmer', 'M · Maîtrisé', false]);

    await caseDe(page, GIRAFE, 'c4').click();
    const confirmer = page.locator('[data-tc="confirmer"]');
    await expect(confirmer).toHaveText('Confirmer ce niveau');
    await confirmer.click();
    await expect(page.locator('[data-tc="retirer-confirmation"]')).toHaveText('Retirer la confirmation');
    expect(await niveauDeC4()).toEqual(['retenu', 'M · Maîtrisé', true]);
    await expect(page.locator('.tc-tableau .tc-case--a-confirmer')).toHaveCount(0);

    await page.locator('[data-tc="retirer-confirmation"]').click();
    await expect(page.locator('[data-tc="confirmer"]')).toBeVisible();
    expect(await niveauDeC4()).toEqual(['a-confirmer', 'M · Maîtrisé', false]);
    await expect(page.locator('.tc-tableau .tc-case--a-confirmer')).toHaveCount(1);
    expect(erreurs).toEqual([]);
});

test('B · au profil : « Relevé de l\'élève », son aperçu sans note ni pourcentage, et le PDF téléchargé', async ({ page }) => {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    await page.evaluate((da) => { window.afficherSection('suivi'); window.afficherProfilComplet(da); }, GIRAFE);
    await page.locator('[data-action="changerSectionProfil"][data-param="cibles"]').click();
    const bouton = page.locator('[data-action="ReleveCibles.ouvrir"]');
    await expect(bouton).toHaveText('Relevé de l’élève');
    await bouton.click();
    const fenetre = page.locator('.rc-overlay');
    await expect(fenetre.locator('.rc-fenetre-titre')).toHaveText('Relevé de Girafe Lumineuse');

    // Douze lignes pour dix-huit cibles rangées : les jumelées tiennent sur une ligne.
    const lignes = await page.evaluate((da) => ReleveCibles.lire(da).lignes.map(l => [l.numero, l.jumelee, l.etat || null,
        l.niveau || null, l.trimestre ? l.trimestre.niveau : null, l.finale ? l.finale.niveau : null, l.passees.length, l.aVenir.length]), GIRAFE);
    expect(lignes.length).toBe(12);
    expect(lignes[0]).toEqual([1, false, 'retenu', 'M · Maîtrisé', null, null, 2, 0]);          // cible évaluée, deux occasions passées
    expect(lignes[3]).toEqual([4, false, 'a-confirmer', 'M · Maîtrisé', null, null, 1, 1]);     // un seul résultat
    expect(lignes[4]).toEqual([5, true, null, null, 'D · En développement', 'M · Maîtrisé', 2, 2]);   // jumelées : deux niveaux, une ligne
    expect(lignes[5]).toEqual([6, false, 'pas-encore', null, null, null, 0, 1]);                // pas encore évaluée, une occasion à venir
    await expect(fenetre.locator('.rc-commentaire')).toHaveCount(12);

    const apercu = (await fenetre.locator('.rc-apercu').innerText()).replace(/ /g, ' ');
    for (const mot of ['1. Dégager le sujet d’un texte', 'Niveau retenu : M · Maîtrisé', 'À confirmer. Tu as un seul résultat (M · Maîtrisé)',
        'Niveau retenu : aucun pour l’instant (cible pas encore évaluée)', 'Pendant le trimestre : D · En développement', 'À l’évaluation finale : M · Maîtrisé',
        'Par exemple, si tu obtiens D, puis M, je retiens D. Si tu obtiens M une deuxième fois, je retiens M.',
        'Artefact 3, 26 février 2027', 'Artefact 4, date à venir']) expect(apercu, mot).toContain(mot);
    expect(apercu, 'aucun pourcentage').not.toMatch(/%/);
    for (const mot of ['Poids', 'poids', 'Provisoire', 'Moyenne', 'moyenne', 'Panthère', 'Étendu', '(finale)']) expect(apercu, mot).not.toContain(mot);

    await fenetre.locator('.rc-general-champ').fill('Continue de justifier tes réponses.');
    await fenetre.locator('.rc-commentaire[data-cible="c2"]').fill('Relis tes notes avant l’artefact 3.');
    const [telechargement] = await Promise.all([page.waitForEvent('download'), fenetre.locator('[data-rc="telecharger"]').click()]);
    expect(telechargement.suggestedFilename()).toBe('releve-cibles-Girafe-Lumineuse-2027-02-12.pdf');
    const octets = fs.readFileSync(await telechargement.path());
    expect(octets.subarray(0, 5).toString('latin1')).toBe('%PDF-');
    const texte = texteDuPDF(octets);
    for (const mot of ['Relevé de tes cibles', 'Girafe Lumineuse', 'Artefact 1, 29 janvier 2027 : D · En développement', 'Artefact 2, 5 février 2027 : M · Maîtrisé',
        'Artefact 3, 26 février 2027', 'aucun pour l’instant (cible pas encore évaluée)', 'Un mot de ton enseignant·e : Continue de justifier tes réponses.',
        'Commentaire : Relis tes notes avant l’artefact 3.']) expect(texte, mot).toContain(mot);
    expect((texte.match(/Artefact \d, \d+ \S+ 2027 : /g) || []).length, 'plus d\'une occasion passée lue dans le PDF').toBeGreaterThan(1);
    expect(texte, 'aucun pourcentage dans le PDF').not.toMatch(/%/);
    for (const mot of ['Panthère', 'Poids', 'Provisoire']) expect(texte, mot).not.toContain(mot);
    // Les commentaires partent avec le PDF : rien n'en est gardé.
    expect(await page.evaluate(() => JSON.stringify(Object.keys(localStorage).map(k => localStorage.getItem(k))).includes('Relis tes notes avant'))).toBe(false);
    expect(erreurs).toEqual([]);
});

test('C · au tableau : « Relevés du groupe », un .zip d\'un PDF par élève, chacun avec ses seules données', async ({ page }) => {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    await ouvrirLeTableau(page);
    const bouton = page.locator('[data-action="ReleveCibles.ouvrirGroupe"]');
    await expect(bouton).toHaveText('Relevés du groupe');
    await bouton.click();
    const fenetre = page.locator('.rc-overlay');
    await expect(fenetre.locator('.rc-fenetre-titre')).toHaveText('Relevés du groupe');
    await fenetre.locator('.rc-general-champ').fill('Bonne relâche.');
    const [telechargement] = await Promise.all([page.waitForEvent('download'), fenetre.locator('[data-rc="telecharger-groupe"]').click()]);
    expect(telechargement.suggestedFilename()).toBe('releves-cibles-2027-02-12.zip');
    await expect(fenetre.locator('.rc-annonce')).toHaveText('10 relevés téléchargés.');

    const zip = await JSZip.loadAsync(fs.readFileSync(await telechargement.path()));
    const noms = Object.keys(zip.files);
    expect(noms.length, 'un PDF par élève du groupe').toBe(10);
    expect(new Set(noms).size).toBe(10);
    for (const nom of noms) expect(nom).toMatch(/^releve-cibles-.+-2027-02-12(-\d+)?\.pdf$/);
    const lire = async (nom) => texteDuPDF(await zip.file(nom).async('uint8array'));
    const girafe = await lire('releve-cibles-Girafe-Lumineuse-2027-02-12.pdf');
    const panthere = await lire('releve-cibles-Panthere-Cordiale-2027-02-12.pdf');
    expect(girafe).toContain('Girafe Lumineuse');
    expect(girafe).not.toContain('Panthère');
    expect(girafe).not.toContain('E · Étendu');
    expect(panthere).toContain('Panthère Cordiale');
    expect(panthere).toContain('E · Étendu');
    expect(panthere).not.toContain('Girafe');
    for (const t of [girafe, panthere]) { expect(t).toContain('Bonne relâche.'); expect(t).not.toMatch(/%/); }
    expect(erreurs).toEqual([]);
});
