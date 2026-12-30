import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

// 30 déc. 2026 — LES SERVICES D'AIDE PARLENT AUSSI DE « VUE CONCISE » ET DE « VUE DÉTAILLÉE ».
//
//   · sur un service actif, les deux accueils portent le même sélecteur ; un service sans dossier arrive sur « Dossiers »,
//     qui le porte à la place de l'accueil ;
//   · les autres écrans du service, un accueil sans service et un cours n'ont pas de sélecteur ;
//   · le menu garde un chemin dans chaque sens, sous les mêmes noms ; rien n'est mémorisé.
//
// Le drapeau des bancs est éteint (la règle que vivent les utilisateurs). Données fictives.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

const concise = (page) => page.locator('.ortho-vues[data-vue="concise"]');
const detaillee = (page) => page.locator('.ortho-vues[data-vue="detaillee"]');
const bouton = (place, nom) => place.getByRole('button', { name: nom, exact: true });

async function ouvrir(page) {
    await page.clock.setFixedTime(new Date('2026-12-02T10:00:00'));
    await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
    await page.goto(indexHtml);
    await attendreApplication(page);
}

const milieu = (place) => place.locator('.vc-selecteur').evaluate((n) => { const r = n.getBoundingClientRect(); return Math.round(r.left + r.width / 2); });

for (const largeur of [390, 820, 1180]) {
    test(`un service neuf : le sélecteur mène d'une vue à l'autre, ${largeur} px`, async ({ page }) => {
        await page.setViewportSize({ width: largeur, height: 1000 });
        await ouvrir(page);
        await expect(page.locator('#aud')).toBeVisible();
        await expect(page.locator('.ortho-vues .vc-selecteur')).toHaveCount(0);   // sans service, rien à choisir

        await page.locator('#entete-menu-bouton').click();
        await page.locator('#menu-ortho-vue').click();
        await expect(page.locator('#rencontres-nomService')).toBeVisible();
        await expect(page.locator('.ortho-vues .vc-selecteur')).toHaveCount(0);
        await page.locator('#rencontres-dateDebut').fill('2026-08-24');
        await page.locator('#rencontres-dateFin').fill('2026-12-18');
        await page.locator('#rencontres-nomService').fill('Aide en français (fictif)');
        await page.locator('#rencontres-eleves').fill('Zoé Tremblay-Fictif');
        await page.locator('[data-action="creerMonService"]').click();

        // Le service, sans dossier : l'écran d'arrivée est « Dossiers », et il porte le sélecteur.
        await expect(page.locator('#ortho-eleves-sans-dossier .ortho-ligne')).toHaveCount(1);
        await expect(bouton(concise(page), 'Vue concise')).toHaveAttribute('aria-pressed', 'true');
        const place = await milieu(concise(page));
        const avant = await page.evaluate(() => JSON.stringify(window.db.getSync('vuesDesEcrans', null)));

        await bouton(concise(page), 'Vue détaillée').click();
        await expect(page.locator('body')).not.toHaveClass(/vue-ortho/);
        await expect(page.locator('#section-accueil')).toBeVisible();
        await expect(bouton(detaillee(page), 'Vue détaillée')).toHaveAttribute('aria-pressed', 'true');
        await expect(bouton(detaillee(page), 'Vue détaillée')).toBeFocused();
        expect(Math.abs(await milieu(detaillee(page)) - place)).toBeLessThanOrEqual(1);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);

        await bouton(detaillee(page), 'Vue concise').click();
        await expect(page.locator('body')).toHaveClass(/vue-ortho/);
        await expect(bouton(concise(page), 'Vue concise')).toBeFocused();

        // Rien n'est mémorisé : la vue détaillée demandée vaut pour la page ouverte, comme avant.
        expect(await page.evaluate(() => JSON.stringify(window.db.getSync('vuesDesEcrans', null)))).toBe(avant);

        // Un dossier ouvert : « Dossiers » cède le sélecteur à l'accueil.
        await page.locator('#ortho-eleves-sans-dossier').getByRole('button', { name: 'Ouvrir le dossier' }).click();
        await expect(concise(page)).toBeHidden();
        await page.locator('#ortho-navigation').getByRole('button', { name: 'Dossiers' }).click();
        await expect(concise(page)).toBeHidden();
        await page.locator('#ortho-navigation').getByRole('button', { name: 'Accueil' }).click();
        await expect(bouton(concise(page), 'Vue concise')).toBeVisible();
    });
}

test('dans la démo : un cours n\'a pas de sélecteur, son service en a un ; la porte de Suivi dit « vue concise »', async ({ page }) => {
    await page.setViewportSize({ width: 1180, height: 1000 });
    await ouvrir(page);
    await page.evaluate(() => window.activerModeDemo());
    const groupes = await page.evaluate(() => {
        const cours = window.db.getSync('cours', []);
        const service = (g) => cours.some((c) => c.id === g.coursId && c.nature === 'service');
        const tous = window.db.getSync('demo_groupesCours', []);
        return { service: tous.find(service).id, cours: tous.find((g) => !service(g)).id };
    });
    await page.evaluate((id) => window.changerGroupeCoursActifV2(id), groupes.cours);
    await expect(page.locator('.ortho-vues .vc-selecteur')).toHaveCount(0);

    await page.evaluate((id) => window.changerGroupeCoursActifV2(id), groupes.service);
    await expect(page.locator('body')).toHaveClass(/vue-ortho/);
    await bouton(concise(page), 'Vue détaillée').click();
    await page.locator('.navigation-principale').getByRole('button', { name: 'Suivi' }).click();
    await page.evaluate(() => window.afficherSousSection('suivi-rencontres'));
    await expect(page.locator('#ortho-porte strong')).toHaveText('Tes dossiers sont dans la vue concise.');
    await page.locator('#ortho-porte').getByRole('button', { name: 'Ouvrir la vue concise' }).click();
    await expect(page.locator('body')).toHaveClass(/vue-ortho/);

    // Du service au cours : le sélecteur s'en va avec la vue.
    await page.evaluate((id) => window.changerGroupeCoursActifV2(id), groupes.cours);
    await expect(page.locator('body')).not.toHaveClass(/vue-ortho/);
    await expect(page.locator('.ortho-vues .vc-selecteur')).toHaveCount(0);
});
