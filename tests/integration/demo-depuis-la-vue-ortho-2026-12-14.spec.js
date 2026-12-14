// 14 déc. 2026 — LA DÉMO DEPUIS LA VUE D'ORTHOPÉDAGOGIE (demande de Grégoire).
//
// Depuis la vue d'un vrai service, le menu offre « Explorer la démo » : la démo s'ouvre sur son service d'orthopédagogie
// fictif (js/pack-demo-10.js, `serviceOrthopedagogie`), la vue reste à l'écran, ses dossiers sont là ; en démo, le menu
// offre « Quitter la démo » ; la sortie rend la vue du vrai service, avec ses élèves, sans rien de la démo.
// Élève fictif.
import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');
test.use({ viewport: { width: 1180, height: 820 } });
test('la démo depuis la vue ortho', async ({ page }) => {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    await page.clock.setFixedTime(new Date('2026-12-14T10:00:00'));
    await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
    await page.goto(indexHtml);
    await attendreApplication(page);
    await page.locator('#entete-menu-bouton').click();
    await page.locator('#menu-vue-etendue').click();
    await page.locator('.accueil-porte', { hasText: 'Tu offres un service d’aide ?' }).getByRole('button', { name: 'Commencer' }).click();
    await page.locator('#rencontres-dateDebut').fill('2026-08-24');
    await page.locator('#rencontres-dateFin').fill('2026-12-18');
    await page.locator('#rencontres-nomService').fill('Mon vrai service (fictif)');
    await page.locator('#rencontres-eleves').fill('Zoé Tremblay-Fictif');
    await page.locator('[data-action="creerMonService"]').click();
    await expect(page.locator('body')).toHaveClass(/vue-ortho/);
    await page.locator('#entete-menu-bouton').click();
    await expect(page.locator('#menu-demo-explorer')).toBeVisible();
    await expect(page.locator('#menu-demo-quitter')).toBeHidden();
    await page.locator('#menu-demo-explorer').click();
    await expect(page.locator('body')).toHaveClass(/mode-demo/);
    await expect(page.locator('body')).toHaveClass(/vue-ortho/);
    await expect(page.locator('#orthopedagogie-hote')).toContainText('Orthopédagogie (démo)');
    await expect(page.locator('#orthopedagogie-hote')).toContainText('Loutre Studieuse');
    await page.locator('#entete-menu-bouton').click();
    await expect(page.locator('#menu-demo-quitter')).toBeVisible();
    await expect(page.locator('#menu-demo-explorer')).toBeHidden();
    await page.keyboard.press('Escape');
    await page.locator('#orthopedagogie-hote .ortho-ligne', { hasText: 'Loutre Studieuse' }).getByRole('button').first().click();
    await expect(page.locator('.ortho-nom-dossier')).toHaveText('Loutre Studieuse');
    await page.locator('#entete-menu-bouton').click();
    await page.locator('#menu-demo-quitter').click();
    await expect(page.locator('body')).not.toHaveClass(/mode-demo/);
    await expect(page.locator('body')).toHaveClass(/vue-ortho/);
    await expect(page.locator('#orthopedagogie-hote')).toContainText('Mon vrai service (fictif)');
    await expect(page.locator('#orthopedagogie-hote')).not.toContainText('Loutre');
    expect(erreurs).toEqual([]);
});
