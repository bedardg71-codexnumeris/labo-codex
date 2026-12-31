import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

// 30 déc. 2026 — UN SERVICE D'AIDE ET L'ENSEIGNEMENT SONT DEUX ESPACES, PAS DEUX VUES (décision de Grégoire, 18 h 45).
//
//   · sur un service, le menu mène à l'« Espace enseignement » ; de là, à l'espace du service, sous son nom ;
//   · aucun accueil de service n'offre « Vue concise | Vue détaillée » : ce serait promettre deux niveaux du même écran ;
//   · la porte de Suivi nomme le même espace que le menu.
//
// Le drapeau des bancs est éteint (la règle que vivent les utilisateurs). Service fictif de la démo.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

for (const largeur of [390, 820, 1180]) {
    test(`du service à l'enseignement, puis retour, ${largeur} px`, async ({ page }) => {
        await page.setViewportSize({ width: largeur, height: 1000 });
        await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
        await page.goto(indexHtml);
        await attendreApplication(page);
        await page.evaluate(async () => {
            await window.activerModeDemo();
            const cours = window.db.getSync('cours', []);
            const groupe = window.db.getSync('demo_groupesCours', []).find((g) => cours.some((c) => c.id === g.coursId && c.nature === 'service'));
            await window.changerGroupeCoursActifV2(groupe.id);
        });
        const ligne = (id) => page.locator(id + ' [data-ortho-mot="nom"]');
        const selecteur = page.locator('.vc-selecteur:visible');

        await expect(page.locator('body')).toHaveClass(/vue-ortho/);
        await expect(selecteur).toHaveCount(0);
        await page.locator('#entete-menu-bouton').click();
        await expect(ligne('#menu-ortho-etendue')).toHaveText('Espace enseignement');
        await page.locator('#menu-ortho-etendue').click();

        await expect(page.locator('#section-accueil')).toBeVisible();
        await expect(selecteur).toHaveCount(0);
        await page.evaluate(() => { window.afficherSection('suivi'); window.afficherSousSection('suivi-rencontres'); });
        await expect(page.locator('#ortho-porte strong')).toHaveText('Tes dossiers sont dans l’espace orthopédagogie.');
        await page.locator('#entete-menu-bouton').click();
        await expect(ligne('#menu-ortho-vue')).toHaveText('Espace orthopédagogie');
        expect(await page.locator('#entete-menu-panneau').evaluate((n) => n.scrollWidth - n.clientWidth)).toBeLessThanOrEqual(0);
        await page.locator('#menu-ortho-vue').click();
        await expect(page.locator('body')).toHaveClass(/vue-ortho/);
    });
}
