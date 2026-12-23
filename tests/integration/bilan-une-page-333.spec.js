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
