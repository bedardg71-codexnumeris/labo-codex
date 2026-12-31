import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ouvrirEspaceVide, ouvrirPanneau, capture } from './harness/classe-de-banc.js';
import { jugerLePied } from './harness/pied-de-page-de-banc.js';

// =======================================================================
// LE PIED DE PAGE ET LE PANNEAU « ASSISTANCE » (10 nov. 2026, Grégoire, 20 h, sur captures)
// =======================================================================
//
// a) Pied de page : ce qu'il montre, centré (`harness/pied-de-page-de-banc.js`).
// b) Panneau « Assistance » : l'interrupteur « Aide dans les pages » et sa ligne montent juste
//    sous la présentation, avant « Tes parcours ». Aucun mot ne change.
//
// Les deux ne paraissent qu'en vue étendue : la vue simple n'a ni ce pied de page ni l'entrée
// « Assistance » (mesuré le 10 nov. sous WebKit, espace vide, 820 px). D'où ce banc, en vue
// étendue, à 820 px (iPad en portrait) et à 390 px (téléphone), en clair et en sombre.
// ↻ 29 déc. 2026 (#1354, #1284) : le pied d'avant le 13 déc. (deux moitiés autour d'un filet) n'est plus décrit ici.
// Captures : CAPTURES_PARCOURS=1 → « plans de travail/captures-2026-11-10-pied-et-assistance/ ».

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DOSSIER = process.env.CAPTURES_PARCOURS
    ? path.resolve(__dirname, '..', '..', 'plans de travail', 'captures-2026-11-10-pied-et-assistance')
    : '';

async function poserLeTheme(page, theme) {
    await page.evaluate((clair) => {
        definirPreference('modeClair', clair);
        document.body.classList.toggle('mode-clair', clair);
    }, theme === 'clair');
}

for (const largeur of [820, 390]) {
    for (const theme of ['sombre', 'clair']) {
        test(`pied de page et « Parcours assistés », vue étendue, ${largeur} px, ${theme}`, async ({ page }) => {
            test.setTimeout(120000);
            const erreurs = [];
            page.on('pageerror', (e) => erreurs.push(e.message));
            await ouvrirEspaceVide(page, largeur, { hauteur: largeur === 390 ? 844 : 1180 });
            await poserLeTheme(page, theme);

            // a) Le pied de page.
            await page.evaluate(() => afficherSection('accueil'));
            await jugerLePied(page, `${largeur} px, ${theme}`);
            await page.locator('.accueil-pied').scrollIntoViewIfNeeded();
            await capture(page, DOSSIER, `pied-${largeur}-${theme}`);

            // b) Le panneau « Parcours assistés » : la définition, puis « Tes parcours » ; l'aide dans les pages est dans le menu (30 déc. 2026).
            await page.click('#entete-menu-bouton');
            await expect(page.locator('#btn-aide-pages-menu')).toBeVisible();
            await page.keyboard.press('Escape');
            await ouvrirPanneau(page);
            await expect(page.locator('#panneau-assistance .assistance-intro strong').first()).toHaveText('Développer une approche, par la modélisation et la pratique guidée.');
            await expect(page.locator('#assistance-intitule')).toHaveText('Tes parcours');
            await expect(page.locator('#panneau-assistance [role="switch"]')).toHaveCount(0);
            await capture(page, DOSSIER, `assistance-${largeur}-${theme}`);

            expect(erreurs, erreurs.join(' | ')).toEqual([]);
        });
    }
}
