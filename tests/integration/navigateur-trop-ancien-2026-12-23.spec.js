import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

// =======================================================================
// NAVIGATEUR TROP ANCIEN — 23 DÉC. 2026 (lot « machines modestes »)
// =======================================================================
// Sous le seuil de la mesure du 20 déc. (`color-mix()` et `:has()` : Chrome et Edge 111, Safari 16.2, Firefox 121),
// l'accueil montre un bandeau calme, refermable, une fois par ouverture. Texte validé par Grégoire le 23 déc. 2026.
// Le vieux navigateur est SIMULÉ : `CSS.supports` répond non à la fonction retirée. Aucun vrai vieux navigateur
// n'est joué ici.
//
// BREAK-TESTS (23 déc. 2026) : l'appel `montrerBandeauNavigateurAncien()` retiré d'`initialiserAccueil` → les essais
// 2 et 3 ROUGES ; `navigateurTropAncien` qui rend toujours vrai → l'essai 1 ROUGE ; `bandeauNavigateurAncienFerme`
// jamais levé → l'essai 2 ROUGE (le bandeau revient). Remis.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');
const TEXTE = 'Ton navigateur est trop ancien pour afficher Luciole correctement\u00a0: certaines parties de Luciole peuvent mal paraître. '
    + 'Un navigateur ancien protège aussi moins bien tes données. Passe à un navigateur à jour quand tu le peux.';

async function ouvrir(page, manque) {
    page.on('dialog', (d) => d.accept().catch(() => {}));
    if (manque) {
        await page.addInitScript((mot) => {
            const vrai = CSS.supports.bind(CSS);
            CSS.supports = (...args) => (args.join(' ').includes(mot) ? false : vrai(...args));
        }, manque);
    }
    await page.goto(indexHtml);
    await attendreApplication(page);
}

test('navigateur à jour : aucun bandeau', async ({ page }) => {
    await ouvrir(page, null);
    await expect(page.locator('#bandeau-navigateur-ancien')).toBeHidden();
    expect(await page.evaluate(() => window.navigateurTropAncien((a, b) => (b === undefined ? CSS.supports(a) : CSS.supports(a, b))))).toBe(false);
});

test('sans color-mix() : le bandeau dit le texte validé, se ferme, et revient à l’ouverture suivante', async ({ page }) => {
    await ouvrir(page, 'color-mix');
    const bandeau = page.locator('#bandeau-navigateur-ancien');
    await expect(bandeau).toBeVisible();
    expect(await bandeau.locator('p').evaluate((p) => p.textContent)).toBe(TEXTE);

    await bandeau.getByRole('button', { name: 'Fermer' }).click();
    await expect(bandeau).toBeHidden();
    // Fermé pour cette ouverture : un tour par une autre section puis le retour à l'accueil ne le ramène pas.
    await page.evaluate(() => { window.afficherSection('reglages'); window.afficherSection('accueil'); window.initialiserAccueil(); });
    await expect(bandeau).toBeHidden();

    await page.reload();
    await attendreApplication(page);
    await expect(bandeau).toBeVisible();
});

test('sans :has() : le bandeau aussi ; sans CSS.supports du tout : trop ancien', async ({ page }) => {
    await ouvrir(page, ':has');
    await expect(page.locator('#bandeau-navigateur-ancien')).toBeVisible();
    expect(await page.evaluate(() => [window.navigateurTropAncien(undefined), window.navigateurTropAncien(() => { throw new Error('refus'); })])).toEqual([true, true]);
});
