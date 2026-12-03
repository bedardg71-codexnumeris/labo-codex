import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// LOT « POINTS I » (2 déc. 2026) — UNE INFOBULLE S'OUVRE AU DOIGT.
//
// Vingt fiches « i » deviennent des infobulles : sur l'iPad, elles n'ont de sens que si le doigt les ouvre.
// Mesuré avant ce lot, à 820 px, écran tactile : un toucher bref n'ouvrait RIEN, seul l'appui long le faisait, et
// sur une étiquette de champ la bulle se refermait au relâchement.
//
// Ce banc tient le CHEMIN RÉEL (les vrais écouteurs de `js/accompagnement.js`, un vrai doigt) sur des repères posés
// dans la page : ce qu'on éprouve est le geste, pas le texte d'une infobulle en particulier.

test.use({ hasTouch: true, viewport: { width: 820, height: 1180 } });

async function ouvrir(page) {
    await page.goto(indexHtml);
    await attendreApplication(page);
    await page.evaluate(() => {
        const hote = document.createElement('div');
        hote.id = 'essai-infobulle';
        hote.style.cssText = 'position: fixed; left: 40px; top: 300px; width: 700px; padding: 20px; background: #fff; z-index: 99999;';
        // `tdb-selecteur-indice` : n'importe quelle infobulle du catalogue ferait l'affaire, seul le geste compte.
        hote.innerHTML = '<h4 id="essai-titre" data-tooltip="tdb-selecteur-indice">Un titre</h4>'
            + '<label id="essai-etiquette" for="essai-champ" data-tooltip="tdb-selecteur-indice">Une étiquette</label> '
            + '<input id="essai-champ" type="text"> '
            + '<button id="essai-bouton" type="button" data-tooltip="tdb-selecteur-indice">Un bouton</button>'
            + '<p id="essai-ailleurs">Ailleurs</p>';
        document.body.appendChild(hote);
        window.__clicsBouton = 0;
        window.__clicsRepere = 0;
        hote.addEventListener('click', (e) => { if (e.target.closest('[data-tooltip]:not(button)')) window.__clicsRepere++; });
        document.getElementById('essai-bouton').addEventListener('click', () => { window.__clicsBouton++; });
    });
}

const bulle = (page) => page.locator('#tooltip-bulle.tooltip-visible');

/** Le clic que le navigateur fabrique après un toucher est passé, et la page a été repeinte deux fois. */
async function clicSimulePasse(page, combien = 1) {
    await page.waitForFunction((n) => window.__clicsRepere >= n, combien);
    await page.evaluate(() => new Promise((fin) => requestAnimationFrame(() => requestAnimationFrame(fin))));
}

test('un toucher bref sur un repère de texte ouvre son infobulle, qui tient jusqu\'au toucher ailleurs', async ({ page }) => {
    await ouvrir(page);
    await page.locator('#essai-titre').tap();
    await expect(bulle(page)).toBeVisible();
    await clicSimulePasse(page);   // elle TIENT : le clic que le toucher fabrique ne la referme pas
    await expect(bulle(page)).toBeVisible();

    await page.locator('#essai-ailleurs').tap();
    await expect(bulle(page)).toHaveCount(0);
});

test('l\'étiquette d\'un champ ouvre son infobulle, et le focus qu\'elle donne au champ ne la referme pas', async ({ page }) => {
    await ouvrir(page);
    await page.locator('#essai-etiquette').tap();
    await expect(bulle(page)).toBeVisible();
    await expect(page.locator('#essai-champ')).toBeFocused();   // l'étiquette garde son geste
    await clicSimulePasse(page);
    await expect(bulle(page)).toBeVisible();
});

test('retoucher le même repère referme l\'infobulle', async ({ page }) => {
    await ouvrir(page);
    await page.locator('#essai-titre').tap();
    await expect(bulle(page)).toBeVisible();
    await clicSimulePasse(page);
    await page.locator('#essai-titre').tap();
    await expect(bulle(page)).toHaveCount(0);
});

test('un bouton garde son geste : le toucher bref le déclenche sans ouvrir d\'infobulle', async ({ page }) => {
    await ouvrir(page);
    await page.locator('#essai-bouton').tap();
    expect(await page.evaluate(() => window.__clicsBouton)).toBe(1);
    await expect(bulle(page)).toHaveCount(0);
});

test('l\'infobulle ne bloque rien : aucun voile, aucun toucher intercepté, et elle tient dans 820 px', async ({ page }) => {
    await ouvrir(page);
    await page.locator('#essai-titre').tap();
    await expect(bulle(page)).toBeVisible();
    const mesure = await page.evaluate(() => {
        const b = document.getElementById('tooltip-bulle');
        const r = b.getBoundingClientRect();
        return { gauche: r.left, droite: r.right, pointeur: getComputedStyle(b).pointerEvents, largeur: window.innerWidth };
    });
    expect(mesure.pointeur).toBe('none');
    expect(mesure.gauche).toBeGreaterThanOrEqual(0);
    expect(mesure.droite).toBeLessThanOrEqual(mesure.largeur);

    // Le bouton reste touchable pendant que la bulle est ouverte, et ce toucher la referme.
    await clicSimulePasse(page);
    await page.locator('#essai-bouton').tap();
    expect(await page.evaluate(() => window.__clicsBouton)).toBe(1);
    await expect(bulle(page)).toHaveCount(0);
});
