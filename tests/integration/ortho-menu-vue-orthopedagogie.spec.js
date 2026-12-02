import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

// 2 déc. 2026 — L'ENTRÉE PAR LE MENU ☰ (amendement au lot 2, demandé par Grégoire le 2 déc. à 13 h 40).
//
// La ligne « Vue d'orthopédagogie » est TOUJOURS dans le menu ☰, à côté de « Vue simple » et « Vue étendue », en vue
// simple comme en vue étendue. Sans service, elle mène droit aux trois questions de création (les mêmes que celles de
// l'accueil, dessinées par rencontres.js) ; avec un service, elle ouvre la vue.
//
// Ce que le banc joue : espace vide › ☰ › « Vue d'orthopédagogie » › les trois questions › la vue ouverte. Puis le
// retour par le menu, dans les deux sens, et la même entrée depuis la vue étendue.
//
// Le drapeau des bancs est éteint (la règle que vivent les utilisateurs). Données fictives.
// Break-test (2 déc. 2026) : journal au rapport du lot 2, § « Amendement du 2 déc. ».

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');
const patternsAttendus = [/version\.json/i, /Cross origin requests/i, /Not allowed to load local resource/i, /favicon/i, /ERR_FILE_NOT_FOUND/i];

async function ouvrir(page) {
    const erreurs = [];
    const garder = (m) => { if (!patternsAttendus.some((re) => re.test(m))) erreurs.push(m); };
    page.on('console', (m) => { if (m.type() === 'error') garder(`console.error: ${m.text()}`); });
    page.on('pageerror', (e) => garder(`pageerror: ${e.message}`));
    await page.clock.setFixedTime(new Date('2026-12-02T10:00:00'));
    await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
    await page.goto(indexHtml);
    await attendreApplication(page);
    return erreurs;
}

const lignesDuMenu = (page) => page.locator('#entete-menu-panneau > button:visible .entete-menu-mot > span:first-child');
const ligneOrtho = (page) => page.locator('#menu-ortho-vue');

async function repondreAuxTroisQuestions(page) {
    await expect(page.locator('#rencontres-nomService')).toBeVisible();
    await expect(page.locator('#rencontres-dateDebut')).toBeVisible();   // espace vide : les dates du trimestre sont demandées
    await page.locator('#rencontres-dateDebut').fill('2026-08-24');
    await page.locator('#rencontres-dateFin').fill('2026-12-18');
    await page.locator('#rencontres-nomService').fill('Aide en français (fictif)');
    await page.locator('#rencontres-eleves').fill('Zoé Tremblay-Fictif');
    await page.locator('[data-action="creerMonService"]').click();
}

test.describe('la ligne « Vue d\'orthopédagogie » du menu ☰', () => {
    test.use({ viewport: { width: 820, height: 1180 } });

    test('espace vide, vue simple : ☰ › « Vue d\'orthopédagogie » › les trois questions › la vue ouverte ; puis le menu, dans les deux sens', async ({ page }) => {
        const erreurs = await ouvrir(page);
        await expect(page.locator('body')).toHaveClass(/vue-simple/);

        // Le menu de la vue simple : sa ligne, et celle de la vue d'orthopédagogie, qui dit qu'il faut créer le service.
        await page.locator('#entete-menu-bouton').click();
        await expect(lignesDuMenu(page)).toHaveText(['Vue étendue', 'Vue d’orthopédagogie']);
        await expect(ligneOrtho(page).locator('.entete-menu-sous')).toHaveText('Crée ton service d’orthopédagogie');
        const hauteur = await ligneOrtho(page).evaluate((el) => Math.round(el.getBoundingClientRect().height));
        expect(hauteur).toBeGreaterThanOrEqual(44);
        await ligneOrtho(page).click();

        // Droit aux trois questions, dans l'hôte de la vue : les mêmes champs que par l'accueil (une seule fois dans la page),
        // sans passer par la vue étendue ni rien mémoriser.
        await expect(page.locator('#orthopedagogie-hote .ortho-titre')).toHaveText('Vue d’orthopédagogie');
        await expect(page.locator('#ortho-avant-service [data-action="creerMonService"]')).toBeVisible();
        await expect(page.locator('#rencontres-nomService')).toHaveCount(1);
        await expect(page.locator('.entete .navigation-principale:visible')).toHaveCount(0);
        // Tant qu'aucun service n'est actif, l'écran reste : un suivi du contexte (créer un service en déclenche plusieurs) ne l'emporte pas.
        await page.evaluate(() => window.HoteOrthopedagogie.suivreContexte());
        await expect(page.locator('#ortho-avant-service [data-action="creerMonService"]')).toBeVisible();
        await expect(page.locator('#orthopedagogie-hote .ortho-titre')).toHaveText('Vue d’orthopédagogie');
        expect(await page.evaluate(() => window.localStorage.getItem(window.VueSimpleDonnees.CLE_CHOIX))).toBe(null);

        // « Revenir sans créer » ramène à l'accueil de la vue simple, où l'on était ; rien n'a été créé ; puis on y retourne.
        await page.locator('#ortho-revenir').click();
        await expect(page.locator('body')).not.toHaveClass(/vue-ortho/);
        await expect(page.locator('body')).toHaveClass(/vue-simple/);
        await expect(page.locator('#section-simple-accueil')).toBeVisible();
        await expect(page.locator('#rencontres-nomService')).toHaveCount(0);
        expect(await page.evaluate(() => (window.db.getSync('trimestres', []) || []).length + (window.db.getSync('cours', []) || []).filter((c) => c.nature === 'service').length)).toBe(0);
        await page.locator('#entete-menu-bouton').click();
        await ligneOrtho(page).click();
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
        await repondreAuxTroisQuestions(page);

        // La vue s'ouvre d'elle-même.
        await expect(page.locator('body')).toHaveClass(/vue-ortho/);
        await expect(page.locator('#orthopedagogie-hote .ortho-titre')).toHaveText('Aide en français (fictif)');
        await expect(page.locator('#orthopedagogie-hote #ortho-eleves-sans-dossier .ortho-ligne')).toHaveCount(1);

        // Dans la vue : une seule ligne, « Vue étendue ». Elle ramène ; la ligne « Vue d'orthopédagogie » y est, avec son autre sous-titre.
        await page.locator('#entete-menu-bouton').click();
        await expect(lignesDuMenu(page)).toHaveText(['Vue étendue']);
        await page.locator('#menu-ortho-etendue').click();
        await expect(page.locator('body')).not.toHaveClass(/vue-ortho/);
        await page.locator('#entete-menu-bouton').click();
        await expect(lignesDuMenu(page)).toContainText(['Vue simple', 'Vue d’orthopédagogie']);
        await expect(ligneOrtho(page).locator('.entete-menu-sous')).toHaveText('Tes dossiers et tes séances');
        await ligneOrtho(page).click();
        await expect(page.locator('body')).toHaveClass(/vue-ortho/);
        await expect(page.locator('#orthopedagogie-hote .ortho-titre')).toBeVisible();

        // Un seul service a été créé, et rien n'a été écrit dans le magasin des dossiers.
        const lu = await page.evaluate(() => ({ services: (window.db.getSync('cours', []) || []).filter((c) => c.nature === 'service').length, stock: window.db.getSync('dossiersService', null) }));
        expect(lu).toEqual({ services: 1, stock: null });
        expect(erreurs).toEqual([]);
    });

    test('espace vide, vue étendue : la ligne y est aussi, à côté de « Vue simple », et mène aux mêmes trois questions', async ({ page }) => {
        const erreurs = await ouvrir(page);
        await page.locator('#entete-menu-bouton').click();
        await page.locator('#menu-vue-etendue').click();
        await expect(page.locator('#section-accueil')).toBeVisible();
        await page.locator('#entete-menu-bouton').click();
        await expect(lignesDuMenu(page)).toContainText(['Vue simple', 'Vue d’orthopédagogie']);
        await expect(page.locator('#menu-ortho-etendue')).toBeHidden();
        await expect(ligneOrtho(page).locator('.entete-menu-sous')).toHaveText('Crée ton service d’orthopédagogie');
        await page.keyboard.press('Escape');
        // D'abord par la carte de l'accueil : les trois questions sont dans Suivi. Puis par le menu : elles passent dans l'hôte
        // de la vue, et ne restent pas en double dans Suivi (leurs champs ont un identifiant, lu par la création).
        await page.locator('.accueil-porte', { hasText: 'Tu es orthopédagogue ?' }).getByRole('button', { name: 'Commencer' }).click();
        await expect(page.locator('#conteneurRencontres #rencontres-nomService')).toBeVisible();
        await page.locator('#entete-menu-bouton').click();
        await ligneOrtho(page).click();
        await expect(page.locator('#ortho-avant-service #rencontres-nomService')).toBeVisible();
        await expect(page.locator('#rencontres-nomService')).toHaveCount(1);
        // « Revenir sans créer » ramène à l'accueil de la vue étendue. La carte de l'accueil reste le second chemin, vers les mêmes questions.
        await page.locator('#ortho-revenir').click();
        await expect(page.locator('#section-accueil')).toBeVisible();
        await expect(page.locator('.entete .navigation-principale:not(.navigation-vue-simple)')).toBeVisible();
        await expect(page.locator('.accueil-porte', { hasText: 'Tu es orthopédagogue ?' })).toBeVisible();
        await page.locator('.accueil-porte', { hasText: 'Tu es orthopédagogue ?' }).getByRole('button', { name: 'Commencer' }).click();
        await expect(page.locator('#conteneurRencontres #rencontres-nomService')).toBeVisible();
        await expect(page.locator('#rencontres-nomService')).toHaveCount(1);
        await repondreAuxTroisQuestions(page);
        await expect(page.locator('body')).toHaveClass(/vue-ortho/);
        expect(erreurs).toEqual([]);
    });
});
