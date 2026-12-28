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
// ↻ 16 déc. 2026 (assemblage 1.278.0, règle 18 cas 2). Sondé sous WebKit (requestfailed) : une seule ressource échoue,
// `icons/luciole/confidentialite.svg` (type image), le masque CSS d'une icône qui remplace un emoji (PR 154, styles.css).
// WebKit la refuse depuis `file://` et écrit deux lignes ; en ligne, la page et l'icône ont la même origine. Rien ne part
// vers `/lc/e` ni `plausible.io`. Même motif que lot-g-codex-ipad-echec-se-dit et fiche-complete-2026-12-02.
const patternsAttendus = [/version\.json/i, /Cross origin requests/i, /Not allowed to load local resource/i, /favicon/i, /ERR_FILE_NOT_FOUND/i,
    /Origin null is not allowed by Access-Control-Allow-Origin/i];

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
        await expect(lignesDuMenu(page)).toHaveText(['Vue étendue', 'Vue des services d’aide']);   // ↻ 10 déc. 2026 (services d’aide) : sans service actif, la ligne ne nomme pas de type
        await expect(ligneOrtho(page).locator('.entete-menu-sous')).toHaveText('Crée ton service d’aide');
        const hauteur = await ligneOrtho(page).evaluate((el) => Math.round(el.getBoundingClientRect().height));
        expect(hauteur).toBeGreaterThanOrEqual(44);
        await ligneOrtho(page).click();

        // Droit aux trois questions, dans l'hôte de la vue : les mêmes champs que par l'accueil (une seule fois dans la page),
        // sans passer par la vue étendue ni rien mémoriser.
        await expect(page.locator('#orthopedagogie-hote .ortho-titre')).toHaveText('Vue des services d’aide');
        await expect(page.locator('#ortho-avant-service [data-action="creerMonService"]')).toBeVisible();
        await expect(page.locator('#rencontres-nomService')).toHaveCount(1);
        await expect(page.locator('.entete .navigation-principale:visible')).toHaveCount(0);
        // Tant qu'aucun service n'est actif, l'écran reste : un suivi du contexte (créer un service en déclenche plusieurs) ne l'emporte pas.
        await page.evaluate(() => window.HoteOrthopedagogie.suivreContexte());
        await expect(page.locator('#ortho-avant-service [data-action="creerMonService"]')).toBeVisible();
        await expect(page.locator('#orthopedagogie-hote .ortho-titre')).toHaveText('Vue des services d’aide');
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

        // ↻ Lot 3 (7 déc. 2026) : dans la vue, « Assistance », « Aide », « Signaler », « Soutenir », puis « Vue étendue » ; la
        // ligne « Parcours guidé » est retirée (le parcours est offert par « Assistance »).
        // « Vue étendue » ramène ; la ligne « Vue d'orthopédagogie » y est, avec son autre sous-titre.
        await page.locator('#entete-menu-bouton').click();
        await expect(page.locator('#entete-menu-panneau > button:visible .entete-menu-mot')).toHaveText(['Assistance', 'Explorer la démo', 'Aide', 'Signaler', 'Soutenir', 'Mode sombre', /^Vue étendue/]);   // ↻ 14 déc. 2026 : la démo depuis la vue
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
        await expect(lignesDuMenu(page)).toContainText(['Vue simple', 'Vue des services d’aide']);
        await expect(page.locator('#menu-ortho-etendue')).toBeHidden();
        await expect(ligneOrtho(page).locator('.entete-menu-sous')).toHaveText('Crée ton service d’aide');
        await page.keyboard.press('Escape');
        // D'abord par la carte de l'accueil : les trois questions sont dans Suivi. Puis par le menu : elles passent dans l'hôte
        // de la vue, et ne restent pas en double dans Suivi (leurs champs ont un identifiant, lu par la création).
        await page.locator('.accueil-porte', { hasText: 'Tu offres un service d’aide ?' }).getByRole('button', { name: 'Commencer' }).click();
        await expect(page.locator('#conteneurRencontres #rencontres-nomService')).toBeVisible();
        await page.locator('#entete-menu-bouton').click();
        await ligneOrtho(page).click();
        await expect(page.locator('#ortho-avant-service #rencontres-nomService')).toBeVisible();
        await expect(page.locator('#rencontres-nomService')).toHaveCount(1);
        // « Revenir sans créer » ramène à l'accueil de la vue étendue. La carte de l'accueil reste le second chemin, vers les mêmes questions.
        await page.locator('#ortho-revenir').click();
        await expect(page.locator('#section-accueil')).toBeVisible();
        await expect(page.locator('.entete .navigation-principale:not(.navigation-vue-simple)')).toBeVisible();
        await expect(page.locator('.accueil-porte', { hasText: 'Tu offres un service d’aide ?' })).toBeVisible();
        await page.locator('.accueil-porte', { hasText: 'Tu offres un service d’aide ?' }).getByRole('button', { name: 'Commencer' }).click();
        await expect(page.locator('#conteneurRencontres #rencontres-nomService')).toBeVisible();
        await expect(page.locator('#rencontres-nomService')).toHaveCount(1);
        await repondreAuxTroisQuestions(page);
        await expect(page.locator('body')).toHaveClass(/vue-ortho/);
        expect(erreurs).toEqual([]);
    });
});

// 2 déc. 2026 — RETOUCHES D, vues à l'essai de Grégoire sur l'iPad (14 h 18 à 14 h 21).
//   D1  le sous-titre « Crée ton service d'orthopédagogie » débordait du menu ☰ et son dernier mot était coupé : dans les
//       trois menus (vue simple, vue étendue, vue d'orthopédagogie), à 1180 et à 820 px, aucun texte ne sort du menu ;
//   D2  le menu de la vue d'orthopédagogie offre « Signaler » (la même fenêtre que partout), pas « Aide » ; le journal du
//       rapport y note l'écran de la vue, et un clic dans la fenêtre du rapport n'y entre pas (#1280) ;
//   D3  les trois questions ouvertes par le menu disent « Pour ouvrir tes dossiers… » ; par l'accueil, la phrase d'avant.

/** Le menu ouvert : chaque texte de chaque ligne visible tient dans le panneau, et le panneau dans la fenêtre. */
async function menuTient(page) {
    const mesure = await page.evaluate(() => {
        const panneau = document.getElementById('entete-menu-panneau').getBoundingClientRect();
        const dehors = [];
        document.querySelectorAll('#entete-menu-panneau > button').forEach((ligne) => {
            if (ligne.offsetParent === null) return;
            // Le TEXTE lui-même (une boîte peut tenir dans le menu pendant que son texte, sur une seule ligne, en sort).
            ligne.querySelectorAll('span').forEach((mot) => {
                if (mot.children.length || !mot.textContent.trim()) return;
                if (!mot.getClientRects().length) return;   // ↻ lot 3 (7 déc. 2026) : un mot masqué (le rang de l'Assistance, dans la vue) n'a pas de place à tenir
                const etendue = document.createRange();
                etendue.selectNodeContents(mot);
                const r = etendue.getBoundingClientRect();
                if (r.right > panneau.right + 0.5 || r.left < panneau.left - 0.5) dehors.push(mot.textContent.trim().slice(0, 40));
            });
            const l = ligne.getBoundingClientRect();
            if (l.right > panneau.right + 0.5) dehors.push('ligne : ' + ligne.id);
        });
        return { dehors, panneauDansLaFenetre: panneau.right <= window.innerWidth + 0.5 && panneau.left >= -0.5, lignes: Array.from(document.querySelectorAll('#entete-menu-panneau > button')).filter((b) => b.offsetParent !== null).length };
    });
    expect(mesure.dehors).toEqual([]);
    expect(mesure.panneauDansLaFenetre).toBe(true);
    return mesure.lignes;
}

for (const largeur of [{ nom: '1180', width: 1180, height: 820 }, { nom: '820', width: 820, height: 1180 }]) {
    test.describe(`retouches D — à ${largeur.nom} px de large`, () => {
        test.use({ viewport: { width: largeur.width, height: largeur.height } });

        test('les trois menus tiennent leurs textes ; « Signaler » depuis la vue ; la phrase des trois questions', async ({ page }) => {
            const erreurs = await ouvrir(page);

            // D1 — le menu de la vue simple : « Vue étendue » et « Vue d'orthopédagogie », son sous-titre en entier.
            await page.locator('#entete-menu-bouton').click();
            await expect(ligneOrtho(page).locator('.entete-menu-sous')).toHaveText('Crée ton service d’aide');
            expect(await menuTient(page)).toBe(3);   // ↻ 27 déc. 2026 : « Mode sombre » est une ligne du menu
            const sousTitre = await ligneOrtho(page).locator('.entete-menu-sous').evaluate((el) => ({ lignes: Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight || '15')), ligne: Math.round(el.closest('button').getBoundingClientRect().height) }));
            expect(sousTitre.ligne).toBeGreaterThanOrEqual(44);

            // D3 — par le menu : la phrase qui parle de dossiers ; « 3. Tes élèves » garde sa phrase.
            await ligneOrtho(page).click();
            await expect(page.locator('#rencontres-intro-questions')).toHaveText('Pour ouvrir tes dossiers, l\'application a besoin de trois choses. Elle crée ensuite ton service.');
            await expect(page.locator('#ortho-avant-service')).toContainText('Sans numéro de DA, un numéro provisoire est attribué. Tu pourras compléter la liste plus tard dans Cadre › Trimestre.');

            // D1 — le menu de l'écran des trois questions (la vue est posée). ↻ Lot 3 (7 déc. 2026) : le menu de la vue.
            await page.locator('#entete-menu-bouton').click();
            await expect(page.locator('#entete-menu-panneau > button:visible .entete-menu-mot')).toHaveText(['Assistance', 'Explorer la démo', 'Aide', 'Signaler', 'Soutenir', 'Mode sombre', /^Vue étendue/]);   // ↻ 14 déc. 2026 : la démo depuis la vue
            expect(await menuTient(page)).toBe(7);   // ↻ 14 déc. 2026 : « Explorer la démo » ; 27 déc. : « Mode sombre »
            await page.keyboard.press('Escape');

            // D3 — par la carte de l'accueil (vue étendue) : la phrase d'avant, inchangée.
            await page.locator('#ortho-revenir').click();
            await page.locator('#entete-menu-bouton').click();
            await page.locator('#menu-vue-etendue').click();
            await page.locator('#entete-menu-bouton').click();
            await expect(page.locator('#menu-vue-simple')).toBeVisible();
            await expect(ligneOrtho(page)).toBeVisible();
            await menuTient(page);   // D1 — le menu de la vue étendue, toutes ses lignes
            await page.keyboard.press('Escape');
            await page.locator('.accueil-porte', { hasText: 'Tu offres un service d’aide ?' }).getByRole('button', { name: 'Commencer' }).click();
            await expect(page.locator('#rencontres-intro-questions')).toHaveText('Pour tenir tes rencontres ici, l\'application a besoin de trois choses. Elle crée ensuite ton service, visible dans Cadre, tel quel.');
            await repondreAuxTroisQuestions(page);
            await expect(page.locator('body')).toHaveClass(/vue-ortho/);

            // D2 — dans la vue : la fenêtre du rapport s'ouvre sans quitter la vue. ↻ Lot 3 (7 déc. 2026) : « Aide » y est
            // aussi ; « Réglages », « Explorer la démo » et « Vue simple », non.
            await page.locator('#ortho-navigation').getByRole('button', { name: 'Réglages du service' }).click();
            await page.locator('#entete-menu-bouton').click();
            await expect(page.locator('#entete-menu-panneau > button:visible .entete-menu-mot')).toHaveText(['Assistance', 'Explorer la démo', 'Aide', 'Signaler', 'Soutenir', 'Mode sombre', /^Vue étendue/]);   // ↻ 14 déc. 2026 : la démo depuis la vue
            await expect(page.locator('#entete-menu-panneau > [data-param="reglages"]')).toBeHidden();
            await expect(page.locator('#menu-demo-explorer')).toBeVisible();   // ↻ 14 déc. 2026 (Grégoire) : la démo s'ouvre depuis la vue
            await expect(page.locator('#menu-vue-simple')).toBeHidden();
            expect(await menuTient(page)).toBe(7);   // ↻ 14 déc. 2026 : « Explorer la démo » ; 27 déc. : « Mode sombre »
            await page.locator('#entete-menu-panneau > [data-action="ouvrirModalRapportBug"]').click();
            await expect(page.locator('#modalRapportBug')).toBeVisible();
            await expect(page.locator('body')).toHaveClass(/vue-ortho/);
            await page.locator('#descriptionBug').click();
            await page.locator('#descriptionBug').fill('Un défaut fictif, décrit depuis la vue.');
            await page.locator('#descriptionBug').click();
            await page.evaluate(() => window.mettreAJourRapport());
            const rapport = await page.locator('#rapportBugTexte').textContent();
            // Le journal a noté les écrans de la vue, et le clic qui ouvre la fenêtre ; aucun clic fait DANS la fenêtre (#1280).
            expect(rapport).toContain('écran: vue d’orthopédagogie › dossiers');
            expect(rapport).toContain('écran: vue d’orthopédagogie › processus');
            const actions = rapport.split('\n').filter((l) => /^\[.*\] (clic|écran): /.test(l));
            expect(actions[actions.length - 1]).toContain('[ouvrirModalRapportBug]');
            expect(actions.join('\n')).not.toMatch(/descriptionBug|modalRapportBug/);
            expect(rapport).toMatch(/Fenêtre: \d+x\d+ \(fenêtre entière/);
            expect(rapport).not.toMatch(/Zoé|Tremblay/);

            expect(erreurs).toEqual([]);
        });
    });
}
