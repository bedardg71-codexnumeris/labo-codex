import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// #333, LOT 3 (lot B de la 1.293, 23 déc. 2026) — LE BILAN D'UNE PAGE, À L'ÉCRAN, dans l'espace de démonstration
// (dix élèves fictifs). Le bouton de la carte « Résultats finaux » ouvre la fenêtre du relevé par cible ; un·e élève
// donne un PDF, tout le groupe un .zip d'un PDF par élève ; la note de chaque bilan est celle de la synthèse CSV.

async function entrerDansLaDemo(page) {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(`pageerror: ${e.message}`));
    await page.goto(indexHtml);
    await attendreApplication(page);
    await page.evaluate(() => window.activerModeDemo());
    await page.waitForFunction(() => {
        const c = window._exportResultats && window._exportResultats.collecterContexteActif();
        return !!(c && c.etudiants.length === 10 && c.contexte.pratiqueId && window.ReleveCibles && window.BilanFinDeTrimestre);
    }, null, { timeout: 60000 });
    return erreurs;
}

const ouvrir = (page) => page.evaluate(() => document.querySelector('#carte-resultats-finaux button[data-action="ouvrirBilansFinDeTrimestre"]').click());

test('le bouton suit « Exporter la synthèse (CSV) » ; la fenêtre offre le groupe ou un·e élève ; un·e élève donne un PDF d\'une page', async ({ page }) => {
    test.setTimeout(120000);
    const erreurs = await entrerDansLaDemo(page);
    const boutons = await page.evaluate(() => Array.from(document.querySelectorAll('#carte-resultats-finaux button')).map((b) => b.textContent.trim()));
    expect(boutons).toEqual(['Exporter la synthèse (CSV)', 'Bilans d\'une page (PDF)']);

    await ouvrir(page);
    const fenetre = page.locator('.rc-fenetre');
    await expect(fenetre.locator('.rc-fenetre-titre')).toHaveText('Bilans de fin de trimestre');
    const options = await fenetre.locator('select[data-bilan="choix"] option').allTextContents();
    expect(options.length).toBe(11);
    expect(options[0]).toBe('Tout le groupe (10 élèves, un fichier .zip)');
    await expect(fenetre.locator('.rc-avis-anonyme')).toHaveCount(0);   // hors du mode anonymisé : aucun avis

    // Un·e élève : un PDF à son nom, une page, la note de sa ligne de la synthèse.
    const eleve = await page.evaluate(() => window._exportResultats.collecterContexteActif().etudiants[0]);
    await fenetre.locator('select[data-bilan="choix"]').selectOption(String(eleve.da));
    const [pdf] = await Promise.all([page.waitForEvent('download'), fenetre.locator('[data-rc="telecharger-bilans"]').click()]);
    expect(pdf.suggestedFilename()).toMatch(/^bilan-[A-Za-z0-9-]+\.pdf$/);
    await expect(fenetre.locator('.rc-annonce')).toHaveText('1 bilan téléchargé.');
    const juge = await page.evaluate((da) => {
        const c = window._exportResultats.collecterContexteActif();
        const e = c.etudiants.find((x) => String(x.da) === String(da));
        const ligne = window._exportResultats.construireLignesSynthese([e], c.contexte, simulerIndices)[0];
        const bilan = window.BilanFinDeTrimestre.construire(e, c.contexte, simulerIndices);
        return { csv: ligne[8], statut: ligne[9], bilan: bilan.note, statutBilan: bilan.statut, pages: window.BilanFinDeTrimestre.versPDF(bilan).getNumberOfPages() };
    }, eleve.da);
    expect(juge.bilan).toBe(juge.csv);
    expect(juge.statutBilan).toBe(juge.statut);
    expect(typeof juge.csv).toBe('number');
    expect(juge.pages).toBe(1);

    // Échap ferme la fenêtre.
    await page.keyboard.press('Escape');
    await expect(fenetre).toHaveCount(0);
    expect(erreurs).toEqual([]);
});

test('tout le groupe : un .zip de dix PDF, un par élève, chacun d\'une page', async ({ page }) => {
    test.setTimeout(120000);
    const erreurs = await entrerDansLaDemo(page);
    await ouvrir(page);
    const fenetre = page.locator('.rc-fenetre');
    const [zip] = await Promise.all([page.waitForEvent('download'), fenetre.locator('[data-rc="telecharger-bilans"]').click()]);
    expect(zip.suggestedFilename()).toMatch(/bilans-fin-de-trimestre.*\.zip$/);
    await expect(fenetre.locator('.rc-annonce')).toHaveText('10 bilans téléchargés.');
    const contenu = await page.evaluate(async (octets) => {
        const z = await window.JSZip.loadAsync(Uint8Array.from(octets));
        const noms = Object.keys(z.files).sort();
        const tetes = await Promise.all(noms.map(async (n) => (await z.files[n].async('string')).slice(0, 5)));
        return { noms, tetes };
    }, Array.from(await (await import('node:fs/promises')).readFile(await zip.path())));
    expect(contenu.noms.length).toBe(10);
    expect(new Set(contenu.noms).size).toBe(10);
    for (const n of contenu.noms) expect(n).toMatch(/^bilan-[A-Za-z0-9-]+\.pdf$/);
    expect(contenu.tetes.every((t) => t === '%PDF-')).toBe(true);
    const pages = await page.evaluate(() => window.BilanFinDeTrimestre.duGroupe().map((b) => window.BilanFinDeTrimestre.versPDF(b.bilan).getNumberOfPages()));
    expect(pages).toEqual(Array(10).fill(1));
    expect(erreurs).toEqual([]);
});

// ↻ 25 déc. 2026 (Grégoire, 14 h 33 : « Oui pour la note de chaque production ») — LE CALCUL SOUS LA PHRASE. Le PDF de
// chaque élève de la démo est relu tel que l'outil l'écrit (chaque texte posé dans le document, avec sa position) :
// les trois colonnes, chaque ligne du tableau, la note au bas ; l'addition des points redonne la note ; rien ne
// descend sous le pied de page. Les neuf cas de la consigne ont leur banc Vitest (bilan-calcul-de-la-note-333).
test('le calcul sous la phrase : le PDF de chaque élève porte le tableau, son addition donne la note, la page reste unique', async ({ page }) => {
    test.setTimeout(120000);
    const erreurs = await entrerDansLaDemo(page);
    const lus = await page.evaluate(() => {
        const B = window.BilanFinDeTrimestre;
        const E = window.ExportPDF;
        return B.duGroupe().map(({ bilan }) => {
            const doc = E.creerDocument();
            const ecrits = [];
            const texte = doc.text.bind(doc);
            doc.text = (t, x, y, o) => { [].concat(t).forEach((ligne) => ecrits.push({ t: String(ligne).replace(/\u00a0/g, ' '), y })); return texte(t, x, y, o); };
            B.versPDF(bilan, { doc });
            return {
                note: bilan.note, texteNote: bilan.texteNote.replace(/\u00a0/g, ' '), construction: bilan.construction.replace(/\u00a0/g, ' '), calcul: bilan.calcul, ecrits,
                pages: doc.getNumberOfPages(), bas: doc.internal.pageSize.getHeight() - E.config.marges.bas
            };
        });
    });
    expect(lus.length).toBe(10);
    const avecTableau = lus.filter((b) => b.calcul);
    expect(avecTableau.length).toBeGreaterThan(0);   // sinon ce banc ne lirait aucun tableau
    for (const b of lus) {
        const textes = b.ecrits.map((e) => e.t);
        expect(b.pages).toBe(1);
        if (!b.calcul) { expect(textes).not.toContain('Points'); continue; }
        const titre = textes.indexOf('Comment ta note est construite');
        expect(titre).toBeGreaterThan(0);
        const tableau = textes.slice(titre + 1);
        expect(tableau[0]).toBe(b.construction);   // la phrase reste, le tableau vient dessous
        for (const mot of ['Note', 'Poids', 'Points']) expect(tableau, mot).toContain(mot);
        for (const ligne of b.calcul.lignes) {
            expect(tableau.some((t) => t === ligne.libelle || (t.endsWith('...') && ligne.libelle.startsWith(t.slice(0, -3)))), ligne.libelle).toBe(true);
        }
        const total = b.calcul.lignes[b.calcul.lignes.length - 1];
        expect(total.points).toBe(b.note);
        expect(tableau[tableau.lastIndexOf(total.libelle) + 1]).toBe(b.texteNote);   // au bas du tableau, la note écrite en grand plus haut
        // L'addition : les blocs (ou, sans bloc, les productions d'une cumulative) redonnent la note.
        const blocs = b.calcul.lignes.filter((l) => l.genre === 'bloc' && l.points !== null);
        const comptees = blocs.length ? blocs : b.calcul.lignes.filter((l) => l.genre === 'production');
        expect(Math.abs(comptees.reduce((s, l) => s + l.points, 0) - b.note)).toBeLessThanOrEqual(0.05 + 1e-9);
        // Rien du tableau ne descend sous la marge du bas.
        const plusBas = Math.max(...b.ecrits.slice(titre).filter((e) => tableau.includes(e.t) && e.y < b.bas + 3).map((e) => e.y));
        expect(plusBas).toBeLessThanOrEqual(b.bas);
        expect(b.ecrits.slice(titre + 1).filter((e) => e.y > b.bas).length).toBeLessThanOrEqual(2);   // le pied de page seul (enseignant·e, date)
    }
    expect(erreurs).toEqual([]);
});
