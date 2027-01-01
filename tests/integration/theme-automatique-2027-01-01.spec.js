import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

// =======================================================================
// THÈME « AUTOMATIQUE (COMME L'APPAREIL) » — 1er JANVIER 2027
// =======================================================================
// Grégoire, 1er janv. 2027 : trois choix dans les Réglages (toujours sombre, toujours clair, automatique) ; le bouton
// de l'en-tête, à gauche du groupe actif, règle à la main. « Automatique » suit `prefers-color-scheme`, au chargement
// et quand l'appareil change. Le bouton sort de l'automatique : le thème choisi à la main tient.
// Aucune donnée d'élève.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

async function ouvrir(page, appareil) {
    await page.emulateMedia({ colorScheme: appareil });
    await page.goto(indexHtml);
    await attendreApplication(page);
}
const corps = (page) => page.locator('body');
const choix = (page) => page.evaluate(() => ['sombre', 'clair', 'auto'].filter((c) => document.getElementById('radio-mode-' + c).checked));
const prefs = (page) => page.evaluate(() => ({ auto: obtenirPreference('themeAuto'), clair: obtenirPreference('modeClair') }));
const choisir = (page, c) => page.evaluate((v) => { const r = document.getElementById('radio-mode-' + v); r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); }, c);

test('sans y toucher, rien ne change : clair, même sur un appareil sombre', async ({ page }) => {
    await ouvrir(page, 'dark');
    await expect(corps(page)).toHaveClass(/mode-clair/);
    expect(await choix(page)).toEqual(['clair']);
    expect(await prefs(page)).toEqual({ auto: false, clair: true });
});

test('« Automatique » suit l\'appareil : tout de suite, quand il change, et au rechargement', async ({ page }) => {
    await ouvrir(page, 'dark');
    await choisir(page, 'auto');
    await expect(corps(page)).not.toHaveClass(/mode-clair/);
    expect(await choix(page)).toEqual(['auto']);
    await expect(page.locator('#btn-toggle-theme-nav')).toHaveAccessibleName('Passer au mode clair');

    await page.emulateMedia({ colorScheme: 'light' });
    await expect(corps(page)).toHaveClass(/mode-clair/);
    expect(await choix(page)).toEqual(['auto']);
    await expect(page.locator('#btn-toggle-theme-nav')).toHaveAccessibleName('Passer au mode sombre');

    await page.emulateMedia({ colorScheme: 'dark' });
    await expect(corps(page)).not.toHaveClass(/mode-clair/);
    await page.evaluate(() => db.flush && db.flush());
    await page.reload();
    await attendreApplication(page);
    await expect(corps(page)).not.toHaveClass(/mode-clair/);
    expect(await choix(page)).toEqual(['auto']);
});

test('le bouton de l\'en-tête règle à la main : il sort de l\'automatique, et l\'appareil ne reprend plus la main', async ({ page }) => {
    await ouvrir(page, 'dark');
    await choisir(page, 'auto');
    await expect(corps(page)).not.toHaveClass(/mode-clair/);
    await page.locator('#btn-toggle-theme-nav').click();
    await expect(corps(page)).toHaveClass(/mode-clair/);
    expect(await choix(page)).toEqual(['clair']);
    expect(await prefs(page)).toEqual({ auto: false, clair: true });
    await page.emulateMedia({ colorScheme: 'light' });
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    await expect(corps(page)).toHaveClass(/mode-clair/);
});

test('« Toujours sombre » et « Toujours clair » ne suivent pas l\'appareil ; les trois choix se lisent dans les Réglages', async ({ page }) => {
    await ouvrir(page, 'light');
    await choisir(page, 'sombre');
    await expect(corps(page)).not.toHaveClass(/mode-clair/);
    expect(await prefs(page)).toEqual({ auto: false, clair: false });
    await choisir(page, 'clair');
    await expect(corps(page)).toHaveClass(/mode-clair/);
    const mots = await page.locator('input[name="theme-mode"]').evaluateAll((l) => l.map((r) => r.closest('label').textContent.trim()));
    expect(mots).toEqual(['Toujours sombre', 'Toujours clair', 'Automatique (comme l’appareil)']);
});

for (const largeur of [390, 820, 1180]) {
    test(`à ${largeur} px : le bouton du thème à gauche du groupe, l'anonymisation à droite, rien ne déborde`, async ({ page }) => {
        await page.setViewportSize({ width: largeur, height: 850 });
        await ouvrir(page, 'light');
        const [b, g, a] = await Promise.all(['#btn-toggle-theme-nav', '.groupe-selecteur', '#btn-toggle-anonymisation-nav'].map((s) => page.locator(s).boundingBox()));
        expect(b.x).toBeGreaterThanOrEqual(0);
        expect(b.x + b.width).toBeLessThanOrEqual(g.x);
        expect(a.x).toBeGreaterThanOrEqual(g.x + g.width);
        expect(a.x + a.width).toBeLessThanOrEqual(largeur);
        expect([b.width, b.height]).toEqual([a.width, a.height]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    });
}
