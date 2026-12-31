import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

// =======================================================================
// OUVRIR UN SERVICE À PARTIR DE RIEN — 31 DÉCEMBRE 2026 (1.318.1, vérification A9)
// =======================================================================
// Luciole vide, sans horaire. Un refus corrigé quitte l'écran : il couvrait « Ouvrir le dossier ». Une ligne d'un seul mot est
// un prénom. Le premier dossier et la première séance se gardent après un rechargement. Noms fictifs.

const indexHtml = 'file://' + path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), 'index.html');

for (const type of ['Services adaptés', 'Centre d’aide']) {
    test(`${type} : du formulaire vide à la première séance gardée`, async ({ page }) => {
        await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
        await page.goto(indexHtml);
        await attendreApplication(page);
        await page.getByRole('button', { name: 'Tu offres un service d’aide ?' }).click();
        const creer = page.getByRole('button', { name: 'Créer mon service' });
        const refus = page.locator('#notifications-pile .notification-ok, .notifications-pile .notification-ok');
        await creer.click();
        await expect(refus).toHaveCount(1);
        await page.getByRole('radio', { name: type, exact: true }).check();
        await page.fill('#rencontres-nomService', 'Aide fictive');
        await page.fill('#rencontres-dateDebut', '2027-01-20');
        await page.fill('#rencontres-dateFin', '2027-01-10');
        await page.fill('#rencontres-eleves', 'Alix Fictif\nMika');
        await creer.click();
        await expect(page.getByText('Dates du trimestre requises')).toBeVisible();
        await expect(refus, 'le premier refus, corrigé, est parti').toHaveCount(1);
        await page.fill('#rencontres-dateFin', '2027-05-28');
        await creer.click();

        const hote = page.locator('#orthopedagogie-hote');
        await expect(hote.getByRole('button', { name: 'Ouvrir le dossier' })).toHaveCount(2);
        await expect(refus, 'plus aucun refus à l’écran').toHaveCount(0);
        await expect(hote.getByText('Mika', { exact: true })).toBeVisible();
        await expect(hote.getByText('Mika Mika')).toHaveCount(0);

        await hote.getByRole('button', { name: 'Ouvrir le dossier' }).first().click();
        await hote.getByRole('button', { name: 'Inscrire une séance' }).click();
        await page.fill('#ortho-seance-description', 'Plan du texte');
        await hote.getByRole('button', { name: 'Inscrire la séance', exact: true }).click();
        await expect(hote.getByText('Plan du texte')).toBeVisible();
        await page.evaluate(() => db.flush());
        await page.reload();
        await attendreApplication(page);
        await page.getByRole('button', { name: 'Dossiers', exact: true }).locator('visible=true').first().click();
        await page.locator('#orthopedagogie-hote').getByRole('button', { name: 'Relire le dossier' }).click();
        await expect(page.locator('#orthopedagogie-hote').getByText('Plan du texte')).toBeVisible();
    });
}
