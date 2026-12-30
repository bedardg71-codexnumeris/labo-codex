// RÉGLAGES › PRÉFÉRENCES (30 déc. 2026, Grégoire) : les trois réglages des lucioles, et une valeur d'avant ce jour.
import { test, expect } from '@playwright/test';
import path from 'path';
import { fileURLToPath } from 'url';
import { attendreApplication } from './harness/attendre-application.js';

const INDEX = 'file://' + path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../index.html');
const ANCIENNE = { actives: true, traversee: false, irregulier: false, profondeur: false, trainee: true, nombre: 5, vitesse: 120,
    allumage: 4, extinction: 6, longueur: 400, irregularite: 100, effetProfondeur: 100, intensite: 45, effacement: 8, pointe: false };

async function ouvrir(page) {
    await page.goto(INDEX);
    await attendreApplication(page);
    await page.evaluate(() => window.naviguerVers('reglages', 'preferences'));
    await expect(page.locator('#lucioles-reglages')).toBeVisible();
}

test('une valeur enregistrée avant garde le nombre et l\'intensité ; un geste n\'écrit que les trois réglages', async ({ page }) => {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    await page.addInitScript((v) => {
        if (!localStorage.getItem('preferencesUtilisateur')) localStorage.setItem('preferencesUtilisateur', JSON.stringify({ luciolesEntete: v }));
    }, ANCIENNE);
    await ouvrir(page);
    await expect(page.locator('#luc-nombre')).toHaveValue('5');
    await expect(page.locator('#luc-intensite')).toHaveValue('45');

    await page.locator('#luc-nombre').fill('2');
    await expect(page.locator('#luc-nombre-val')).toHaveText('2');
    expect(await page.evaluate(() => window.obtenirPreference('luciolesEntete'))).toEqual({ actives: true, nombre: 2, intensite: 45 });
    await expect(page.locator('#bulles-container .lucioles-ciel')).toHaveCount(1);

    await page.locator('#luc-actives').uncheck();
    await expect(page.locator('.lucioles-ciel')).toHaveCount(0);
    await page.reload();
    await attendreApplication(page);
    await expect(page.locator('#luc-actives')).not.toBeChecked();
    expect(erreurs).toEqual([]);
});

test('les lucioles s\'allument dans l\'en-tête', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('preferencesUtilisateur', JSON.stringify({ luciolesEntete: { actives: true, nombre: 12, intensite: 100 } })));
    await ouvrir(page);
    await expect.poll(() => page.evaluate(() => {
        document.dispatchEvent(new Event('pointermove'));
        return [...document.querySelectorAll('.lucioles-ciel')].some((c) => c.width && c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some((x) => x > 0));
    }), { timeout: 20000 }).toBe(true);
});
