// LE MOTIF DU FOND DES CANEVAS QUI DÉFILENT (28 déc. 2026, js/fond-canevas.js).
// Grégoire, 15 h 26 et 15 h 31 : le fond pointillé par défaut dans tous les canevas ; et, avec un document ouvert au tableau
// blanc, le menu « Fond » n'offrait que des couleurs. Le tableau vide a son banc (tableau-blanc-tableau-vide.spec.js).
// Fichiers et copies fictifs.
import { test, expect } from '@playwright/test';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ouvrirCopie } from './harness/banc-copie-annotation.js';

test.use({ viewport: { width: 1180, height: 820 } });
const ACCUEIL = pathToFileURL(path.resolve(process.cwd(), '..', 'index.html')).href;
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC', 'base64');

/** Ce que le cadre peint : son motif, son image de fond, sa couleur, l'écart du motif. */
const fond = (page, sel) => page.evaluate((s) => {
    const e = document.querySelector(s), c = getComputedStyle(e);
    return { motif: e.getAttribute('data-canevas-motif'), image: c.backgroundImage.split('(')[0], couleur: c.backgroundColor, pas: parseFloat(c.backgroundSize) };
}, sel);

async function demarrer(page) {
    page.on('dialog', (d) => d.dismiss().catch(() => {}));
    await page.goto(ACCUEIL);
    await page.waitForFunction(() => window.demarrageTermine === true && window.travauxUI && window.FondCanevas);
}

async function ouvrirDocument(page) {
    await page.evaluate(() => {
        if (window.backupReminder) window.backupReminder.reporterApresMiseAJourDuCodex();
        const blobs = {};
        const avant = window.travauxStockage.recupererBlob;
        window.travauxStockage.stockerBlob = async (id, blob) => { blobs[id] = blob; };
        window.travauxStockage.recupererBlob = async function (id) { return blobs[id] || avant.apply(this, arguments); };
        window.afficherSection('animation');
    });
    const [choix] = await Promise.all([
        page.waitForEvent('filechooser'),
        page.locator('#model-toolbar [data-action="modelisation.ouvrirFichierLocal"]').click()
    ]);
    await choix.setFiles({ name: 'banc-fond.png', mimeType: 'image/png', buffer: PNG });
    await page.waitForFunction(() => window.travauxAnnotation.estActif() && !!document.querySelector('#model-conteneur-document #travaux-barre2-annoter'));
}

test('un document au tableau blanc : pointillé d’office, le motif se choisit, la couleur ne l’efface pas', async ({ page }) => {
    await demarrer(page);
    await ouvrirDocument(page);
    const CADRE = '#model-canvas-container';
    expect(await fond(page, CADRE)).toMatchObject({ motif: 'pointille', image: 'radial-gradient', pas: 40 });

    await page.locator('#model-btn-fond').click();
    const motifs = page.locator('#model-fond-dropdown .canevas-motif');
    await expect(motifs).toHaveText(['Vierge', 'Ligné', 'Quadrillé', 'Pointillé']);
    await expect(page.locator('#model-fond-motifs'), 'les motifs du tableau vide restent au tableau').toBeHidden();
    await expect(motifs.nth(3)).toHaveAttribute('aria-pressed', 'true');

    await motifs.nth(2).click();
    await expect(motifs.nth(2), 'le menu reste ouvert').toBeVisible();
    await expect(motifs.nth(2)).toHaveAttribute('aria-pressed', 'true');
    await expect(motifs.nth(3)).toHaveAttribute('aria-pressed', 'false');
    await page.locator('#model-fond-swatches [data-fond="#2c3e50"]').click();
    expect(await fond(page, CADRE)).toMatchObject({ motif: 'quadrille', image: 'linear-gradient', couleur: 'rgb(44, 62, 80)' });

    await motifs.nth(0).click();
    expect(await fond(page, CADRE)).toMatchObject({ motif: 'vierge', image: 'none', couleur: 'rgb(44, 62, 80)' });
});

// Grégoire, 29 déc. 2026 : avec un motif, il croyait pouvoir écrire en marge de la copie. Break-test : `appliquerFondCanvas`
// qui pose le motif sans regarder la rangée, ou la rangée remise au menu « Annoter » → ROUGE.
test('Annoter : aucun motif, même gardé au tableau blanc, aucun choix de motif au menu ; la couleur du fond reste', async ({ page }) => {
    await ouvrirCopie(page);
    const CADRE = '#travaux-canvas-container';
    expect(await fond(page, CADRE)).toMatchObject({ motif: null, image: 'none' });
    await page.locator('#travaux-btn-actions').click();
    await expect(page.locator('#travaux-fond-swatches')).toBeVisible();
    await expect(page.locator('#travaux-actions-dropdown .canevas-motif')).toHaveCount(0);
    await page.locator('#travaux-fond-swatches [data-fond="#2c3e50"]').click();
    expect(await fond(page, CADRE)).toMatchObject({ motif: null, image: 'none', couleur: 'rgb(44, 62, 80)' });
    await page.keyboard.press('Escape');

    await ouvrirDocument(page);
    expect(await fond(page, '#model-canvas-container')).toMatchObject({ motif: 'pointille', couleur: 'rgb(44, 62, 80)' });
    expect(await fond(page, CADRE)).toMatchObject({ motif: null, image: 'none' });
});

test('la carte d’alignement : pointillée d’office, l’écart suit le zoom, le motif se choisit dans « Vue » et se garde', async ({ page }) => {
    await demarrer(page);
    const aller = () => page.evaluate(() => window.naviguerVers('conception', 'carte'));
    await aller();
    const ZONE = '#planif-zone-travail';
    await expect(page.locator('#planif-btn-vue')).toBeVisible();
    expect(await fond(page, ZONE)).toMatchObject({ motif: 'pointille', image: 'radial-gradient' });

    await page.locator('#planif-btn-vue').click();
    await page.locator('.planif-vue-zoom').filter({ hasText: '100' }).click();
    await expect.poll(async () => (await fond(page, ZONE)).pas).toBe(40);
    if (!(await page.locator('#planif-vue-dropdown').isVisible())) await page.locator('#planif-btn-vue').click();
    await page.locator('.planif-vue-zoom').filter({ hasText: '75' }).click();
    await expect.poll(async () => (await fond(page, ZONE)).pas).toBe(30);

    if (!(await page.locator('#planif-vue-dropdown').isVisible())) await page.locator('#planif-btn-vue').click();
    await page.locator('#planif-fond-motifs [data-motif="quadrille"]').click();
    await expect(page.locator('#planif-fond-motifs [data-motif="quadrille"]')).toHaveAttribute('aria-pressed', 'true');
    // Le motif est sur la zone, la couleur derrière elle : l'une ne cache pas l'autre.
    expect(await fond(page, ZONE)).toMatchObject({ motif: 'quadrille', image: 'linear-gradient', couleur: 'rgba(0, 0, 0, 0)' });

    await page.reload();
    await page.waitForFunction(() => window.demarrageTermine === true);
    await aller();
    expect(await fond(page, ZONE)).toMatchObject({ motif: 'quadrille' });
});
