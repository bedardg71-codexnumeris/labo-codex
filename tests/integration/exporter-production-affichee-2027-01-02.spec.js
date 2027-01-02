import { test, expect } from '@playwright/test';
import path from 'node:path';
import { ouvrirCopie } from './harness/banc-copie-annotation.js';

// « EXPORTER CETTE PRODUCTION » (demande de Grégoire, 2 janv. 2027) : la production affichée en un PDF, avec ou sans les
// annotations, avec ou sans la rétroaction. La copie FT651 du banc (blanche) reçoit un trait rouge en travers du milieu et
// une évaluation. Élèves fictifs. ⚠ La feuille de partage de l'iPad n'est pas éprouvée ici : le fichier est téléchargé.
// Captures : CAPTURES_DEMARCHES=<dossier>.

const DOSSIER = process.env.CAPTURES_DEMARCHES || '';
const F = '#overlay-exporter-production';
const enregistrer = (page) => page.locator('#exporter-production-enregistrer');

async function monter(page, { evaluee = true, annotee = true } = {}) {
    const suivi = await ouvrirCopie(page);
    await page.evaluate(({ evaluee, annotee }) => {
        const f = window.db.getSync(window.cle('fichiersTravaux'))[0];
        if (annotee) {
            window.db.setSync(window.cle('annotationsTravaux'), [{ // security-ok: fixture de test
                id: 'ANN651', fichierId: f.id,
                pages: { 0: { strokes: [{ tool: 'stylo', color: '#ff0000', lineWidth: 60, opacity: 1,
                    points: [{ x: 0.1, y: 0.5, pressure: 1 }, { x: 0.9, y: 0.5, pressure: 1 }] }], shapes: [], textAnnotations: [], stickers: [] } }
            }]);
        }
        window.db.setSync(window.cle('evaluationsSauvegardees'), evaluee ? [{ // security-ok: fixture de test
            id: 'EV1', etudiantDA: f.etudiantDA, productionId: f.productionId, noteFinale: 80, statutIntegrite: 'evalue', criteres: [],
            dateEvaluation: '2026-10-01T10:00:00.000Z', retroactionFinale: 'Mot fictif.'
        }] : []);
    }, { evaluee, annotee });
    await page.evaluate(() => window.travauxUI.ouvrirFichier('FT651'));
    await page.waitForFunction(() => (window.travauxVisionneuse.getFichierActuel() || {}).id === 'FT651');
    return suivi;
}

async function ouvrirLaFenetre(page) {
    await page.locator('#travaux-btn-actions').click();
    await page.locator('#travaux-btn-exporter').click();
    await expect(page.locator(F)).toBeVisible();
}

/** Enregistre, relit le PDF : son nom, ses pages, la couleur du milieu de la première. */
async function lireLePdf(page) {
    await expect(enregistrer(page)).toBeEnabled({ timeout: 15000 });
    await page.evaluate(() => {
        window.FichierSortant.telecharger = (blob, nom) => { window.__sorti = { blob, nom }; return {}; };
    });
    await enregistrer(page).click();
    return page.evaluate(async () => {
        const { blob, nom } = window.__sorti;
        const pdf = await window.pdfjsLib.getDocument({ data: await blob.arrayBuffer(), isEvalSupported: false }).promise;
        const p = await pdf.getPage(1);
        const vue = p.getViewport({ scale: 0.5 });
        const cv = document.createElement('canvas'); cv.width = vue.width; cv.height = vue.height;
        const cx = cv.getContext('2d');
        await p.render({ canvasContext: cx, viewport: vue }).promise;
        const d = cx.getImageData(Math.floor(cv.width / 2), Math.floor(cv.height / 2), 1, 1).data;
        return { nom, pages: pdf.numPages, rouge: d[0] > 200 && d[1] < 90 && d[2] < 90 };
    });
}

test('les quatre combinaisons ; rien n’est marqué exporté ni réécrit', async ({ page }) => {
    test.slow();   // quatre PDF préparés puis relus : près de 30 s à lui seul
    const suivi = await monter(page);
    const etat = () => page.evaluate(() => ['fichiersTravaux', 'annotationsTravaux', 'evaluationsSauvegardees'].map((k) => JSON.stringify(window.db.getSync(window.cle(k)))));
    const avant = await etat();
    await ouvrirLaFenetre(page);
    const annotations = page.getByLabel('Inclure mes annotations');
    const retroaction = page.getByLabel('Inclure la rétroaction');
    await expect(annotations).toBeChecked();
    await expect(retroaction).toBeChecked();
    await expect(page.locator(F)).not.toContainText('Mode anonymisé');

    const tout = await lireLePdf(page);
    expect(tout).toMatchObject({ pages: 2, rouge: true });
    expect(tout.nom).toMatch(/_annote\.pdf$/);
    if (DOSSIER) await page.screenshot({ path: path.join(DOSSIER, 'exporter-production.png') });

    await retroaction.uncheck();
    expect(await lireLePdf(page)).toMatchObject({ pages: 1, rouge: true });
    await annotations.uncheck();
    const nue = await lireLePdf(page);
    expect(nue).toMatchObject({ pages: 1, rouge: false });
    expect(nue.nom).not.toMatch(/annote|retroaction/);
    await retroaction.check();
    const mot = await lireLePdf(page);
    expect(mot).toMatchObject({ pages: 2, rouge: false });
    expect(mot.nom).toMatch(/_retroaction\.pdf$/);

    // Aucune touche n'atteint Annoter ; Échap ferme ; à la réouverture, tout est coché de nouveau.
    await page.keyboard.press('Delete');
    await page.keyboard.press('Escape');
    await expect(page.locator(F)).toHaveCount(0);
    await ouvrirLaFenetre(page);
    await expect(annotations).toBeChecked();
    await expect(retroaction).toBeChecked();
    expect(await etat()).toEqual(avant);
    expect(suivi.erreurs).toEqual([]);
});

test('sans annotation ni évaluation, les deux cases sont éteintes et disent pourquoi', async ({ page }) => {
    await monter(page, { evaluee: false, annotee: false });
    await ouvrirLaFenetre(page);
    await expect(page.getByLabel('Inclure mes annotations')).toBeDisabled();
    await expect(page.getByLabel('Inclure la rétroaction')).toBeDisabled();
    await expect(page.locator(F)).toContainText('n’a pas d’annotations');
    await expect(page.locator(F)).toContainText('n’est pas encore évaluée');
    expect(await lireLePdf(page)).toMatchObject({ pages: 1, rouge: false });
});

test('en mode anonymisé, le nom du fichier ne dit pas l’élève, et la limite est dite', async ({ page }) => {
    await monter(page);
    const eleve = await page.evaluate(() => window.db.getSync(window.cle('groupeEtudiants'))[0]);
    await page.evaluate(() => window.basculerModeAnonymisation());
    await page.evaluate(() => window.travauxUI.ouvrirFichier('FT651'));
    await page.waitForFunction(() => (window.travauxVisionneuse.getFichierActuel() || {}).id === 'FT651');
    await ouvrirLaFenetre(page);
    await expect(page.locator(F)).toContainText('Un nom écrit sur la page ou dans une annotation reste visible.');
    if (DOSSIER) await page.screenshot({ path: path.join(DOSSIER, 'exporter-anonymise.png') });
    const { nom, pages } = await lireLePdf(page);
    expect(pages).toBe(2);
    for (const reel of [eleve.nom, eleve.prenom, eleve.da]) expect(nom.toLowerCase()).not.toContain(String(reel).toLowerCase());
});

// Le groupe : les deux mêmes cases dans « Exporter des travaux » (Grégoire, 2 janv. 2027, 14 h 57), cochées au départ.
test('« Exporter des travaux » : les deux cases décident de ce que le ZIP emporte', async ({ page }) => {
    await monter(page);
    await page.evaluate(() => {
        window.afficherSousSection('evaluations-exporter');
        const creer = URL.createObjectURL.bind(URL);   // l'image à annoter passe aussi par là
        window.URL.createObjectURL = (b) => { if (b.type === 'application/zip') window.__zip = b; return creer(b); };
        HTMLAnchorElement.prototype.click = function () {};
    });
    const annotations = page.locator('#travaux-archivage-annotations');
    const retroaction = page.locator('#travaux-archivage-retroaction');
    await expect(annotations).toBeChecked();
    await expect(retroaction).toBeChecked();
    if (DOSSIER) await annotations.locator('xpath=ancestor::div[contains(@class,"travaux-archivage-carte")]').screenshot({ path: path.join(DOSSIER, 'exporter-groupe.png') });
    const telecharger = async () => {
        await page.evaluate(() => { window.__zip = null; });
        await page.locator('#travaux-archivage-telecharger').click();
        await page.waitForFunction(() => window.__zip, null, { timeout: 20000 });
        await expect(page.locator('#travaux-archivage-telecharger')).toBeVisible();
        return page.evaluate(async () => {
            const noms = Object.values((await window.JSZip.loadAsync(window.__zip)).files).filter((f) => !f.dir).map((f) => f.name.split('/').pop());
            const sorte = (n) => /_annote\./.test(n) ? 'annote' : /_retroaction\.pdf$/.test(n) ? 'retroaction' : /\.json$/.test(n) ? n : 'remis';
            return { sortes: noms.map(sorte).sort(), statut: window.db.getSync(window.cle('fichiersTravaux'))[0].blobStatut };
        });
    };
    await annotations.uncheck();
    await retroaction.uncheck();
    const nu = await telecharger();
    expect(nu.sortes).toEqual(['_resume.json', 'remis']);
    expect(nu.statut).not.toBe('exporte');
    await annotations.check();
    expect((await telecharger()).sortes).toEqual(['_resume.json', 'annote', 'remis']);
    await annotations.uncheck();
    await retroaction.check();
    expect((await telecharger()).sortes).toEqual(['_evaluations.json', '_resume.json', 'remis', 'retroaction']);
    await annotations.check();
    const tout = await telecharger();
    expect(tout.sortes).toEqual(['_evaluations.json', '_resume.json', 'annote', 'remis', 'retroaction']);
    expect(tout.statut).toBe('exporte');
});
