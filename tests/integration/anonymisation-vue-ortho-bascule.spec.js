import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// =======================================================================
// ANONYMISATION — la vue d'orthopédagogie, à la bascule (9 déc. 2026)
// =======================================================================
//
// Même cause que « Ce qui ressort » sur l'accueil (anonymisation-accueil-ce-qui-ressort.spec.js) :
// la vue n'a pas de sous-section, `rafraichirContenuSelonMode` (modes.js) ne la redessinait pas.
// Mesuré avant le correctif : « Accueil » et « Dossiers » gardaient le vrai nom jusqu'au clic suivant.
// Élèves fictifs.

const NOM = 'Zoé Tremblay-Fictif';

test('à la bascule en anonymisation, la vue d’orthopédagogie est redessinée sans le vrai nom', async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width: 1180, height: 900 });
    await page.clock.setFixedTime(new Date('2026-12-07T10:00:00'));
    await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
    await page.goto(indexHtml);
    await attendreApplication(page);

    await page.locator('#entete-menu-bouton').click();
    await page.locator('#menu-ortho-vue').click();
    await page.locator('#rencontres-dateDebut').fill('2026-08-24');
    await page.locator('#rencontres-dateFin').fill('2026-12-18');
    await page.locator('#rencontres-nomService').fill('Aide en français (fictif)');
    await page.locator('#rencontres-eleves').fill(`${NOM}\nYan Inventé`);
    await page.locator('[data-action="creerMonService"]').click();
    const vue = page.locator('#orthopedagogie-hote');
    await vue.locator('#ortho-eleves-sans-dossier .ortho-ligne', { hasText: NOM }).getByRole('button', { name: 'Ouvrir le dossier' }).click();
    await vue.getByRole('button', { name: 'Ajouter une intervention' }).click();
    await vue.locator('#ortho-intervention-nom').fill('Atelier (fictif)');
    await vue.locator('#ortho-intervention-besoin').fill('Besoin fictif.');
    await vue.getByRole('button', { name: 'Ajouter l\'intervention' }).click();
    await expect(vue.locator('.ortho-succes')).toBeVisible();

    for (const ecran of ['Accueil', 'Dossiers']) {
        await page.locator('#ortho-navigation button', { hasText: ecran }).click();
        await expect(page.locator('#ortho-navigation button.actif')).toHaveText(ecran);
        await expect(vue, `témoin : « ${ecran} » montre le vrai nom en mode normal`).toContainText(NOM);

        await page.evaluate(() => changerMode('anonymisation'));
        await expect(page.locator('body')).toHaveAttribute('data-mode', 'anonymisation');
        await expect(vue, `« ${ecran} » garde le vrai nom après la bascule`).not.toContainText('Zoé');

        await page.evaluate(() => changerMode('normal'));
        await expect(vue).toContainText(NOM);
    }
});
