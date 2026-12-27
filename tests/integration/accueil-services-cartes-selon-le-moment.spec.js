// 25 déc. 2026 — LES CARTES DE L'ACCUEIL DES SERVICES SUIVENT LE MOMENT DU TRIMESTRE (lot C, visé pour la 1.304).
//
// Consigne : plans de travail/CONSIGNE-2026-12-25-cartes-de-l-accueil.md. Dans la démo (trimestre d'automne 2025, service
// d'orthopédagogie fictif de js/pack-demo-10.js), l'horloge du navigateur réglée sur quatre dates : une semaine de cours, la
// semaine sans cours, la fin du trimestre, et (lot D, 27 déc. 2026) entre deux trimestres. À chaque moment, ses trois cartes, sans erreur de page ; un bouton d'une carte
// ouvre le dossier. Le détail des faits est éprouvé par tests/unit/accueil-services-cartes-2026-12-25.test.js.
// Élève fictif.
import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');
test.use({ viewport: { width: 1180, height: 820 } });

const MOMENTS = [
    { nom: 'une semaine de cours', date: '2025-10-29T10:00:00', titres: ['Aujourd’hui', 'Interventions en cours', 'À relancer cette semaine'], dit: 'Inscrire une séance' },
    { nom: 'la semaine sans cours', date: '2025-10-14T10:00:00', titres: ['Aujourd’hui', 'Dossiers à compléter', 'Pour le retour'], dit: 'Les cours reprennent lundi 20 octobre.' },
    { nom: 'la fin du trimestre', date: '2025-12-17T10:00:00', titres: ['Aujourd’hui', 'Épisodes à fermer ou à poursuivre', 'Le chemin parcouru'], dit: 'Les cours sont terminés.' },
    // Lot D (27 déc. 2026) : entre deux trimestres. Le trimestre de la démo ne dit pas sa saison : des mots sans saison.
    { nom: 'entre deux trimestres', date: '2026-01-05T10:00:00', titres: ['Aujourd’hui', 'Pour terminer le trimestre', 'Pour préparer le prochain trimestre'], dit: 'Le trimestre est terminé.', versUnEcran: 'processus' }
];

for (const m of MOMENTS) {
    test(`accueil des services, ${m.nom} : ses trois cartes`, async ({ page }) => {
        const erreurs = [];
        page.on('pageerror', (e) => erreurs.push(e.message));
        await page.clock.setFixedTime(new Date(m.date));
        await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
        await page.goto(indexHtml);
        await attendreApplication(page);
        await page.locator('#entete-menu-bouton').click();
        await page.locator('#menu-vue-etendue').click();
        await page.locator('.accueil-porte', { hasText: 'Tu offres un service d’aide ?' }).getByRole('button', { name: 'Commencer' }).click();
        await page.locator('#rencontres-dateDebut').fill('2025-08-25');
        await page.locator('#rencontres-dateFin').fill('2025-12-19');
        await page.locator('#rencontres-nomService').fill('Mon vrai service (fictif)');
        await page.locator('#rencontres-eleves').fill('Zoé Tremblay-Fictif');
        await page.locator('[data-action="creerMonService"]').click();
        await expect(page.locator('body')).toHaveClass(/vue-ortho/);
        await page.locator('#entete-menu-bouton').click();
        await page.locator('#menu-demo-explorer').click();
        await expect(page.locator('body')).toHaveClass(/mode-demo/);
        await expect(page.locator('#orthopedagogie-hote')).toContainText('Loutre Studieuse');
        await page.locator('[data-action="VueOrthopedagogie.aller"][data-param="accueil"]').first().click();

        const blocs = page.locator('.ortho-accueil .auj-blocs');
        await expect(blocs.locator('.auj-bloc-titre')).toHaveText(m.titres);
        await expect(blocs.locator('.auj-salutation')).toHaveCount(1);
        await expect(blocs).toContainText(m.dit);
        await expect(blocs).not.toContainText('retiens');

        // Un bouton d'une carte ouvre le dossier ; aucun n'écrit.
        const avant = await page.evaluate(() => JSON.stringify(window.db.getSync('demo_dossiersService')));
        if (m.versUnEcran) {
            await blocs.locator(`[data-action="VueOrthopedagogie.aller"][data-param="${m.versUnEcran}"]`).first().click();
            await expect(page.locator('.ortho-accueil')).toHaveCount(0);
        } else {
            await blocs.locator('[data-action="VueOrthopedagogie.relire"]').first().click();
            await expect(page.locator('.ortho-nom-dossier')).toBeVisible();
        }
        expect(await page.evaluate(() => JSON.stringify(window.db.getSync('demo_dossiersService')))).toBe(avant);
        expect(erreurs).toEqual([]);
    });
}
