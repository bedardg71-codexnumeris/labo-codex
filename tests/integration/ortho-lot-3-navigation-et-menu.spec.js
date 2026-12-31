import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

// 7 déc. 2026 — ORTHOPÉDAGOGIE, LOT 3 : LA NAVIGATION ET LE MENU DE LA VUE.
//
// Rapport : plans de travail/RAPPORT-2026-12-07-ortho-navigation-et-menu.md. Ses « Gestes pour Grégoire » suivent ce chemin.
//
// Depuis un espace vide, en vue simple : le menu ouvre la vue d'orthopédagogie, on crée le service ; puis :
//   - « Dossiers » et « Réglages du service » sont dans le bandeau du haut, centrés, sans toucher le logo ni les boutons de
//     droite ; l'onglet actif porte `aria-current` ; « Dossiers » reste actif sur un dossier ouvert ;
//   - sous « Réglages du service », la deuxième rangée : « Processus », « Échelle », « Interventions », trois écrans ;
//   - « Interventions » : la banque ; un nom corrigé change dans le dossier ; rien ne s'y retire ;
//   - le menu : « Assistance » (le seul parcours de la vue), « Aide » (sans quitter la vue, la vue simple n'y reprend pas
//     la page, et une ligne visible y ramène), « Signaler », « Soutenir », puis « Espace enseignement » ;
//   - le clavier : les onglets se prennent au Tab et s'activent à Entrée.
// Joué à 1180 et à 820 px de large. Le drapeau des bancs (`navigator.webdriver`) est éteint. Élèves et interventions fictifs.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');
// ↻ 16 déc. 2026 (assemblage 1.278.0, règle 18 cas 2). Sondé sous WebKit (requestfailed) : une seule ressource échoue,
// `icons/luciole/confidentialite.svg` (type image), le masque CSS d'une icône qui remplace un emoji (PR 154, styles.css).
// WebKit la refuse depuis `file://` et écrit deux lignes ; en ligne, la page et l'icône ont la même origine. Rien ne part
// vers `/lc/e` ni `plausible.io`. Même motif que lot-g-codex-ipad-echec-se-dit et fiche-complete-2026-12-02.
const patternsAttendus = [/version\.json/i, /Cross origin requests/i, /Not allowed to load local resource/i, /favicon/i, /ERR_FILE_NOT_FOUND/i,
    /Origin null is not allowed by Access-Control-Allow-Origin/i];
const CAPTURES = process.env.ORTHO_CAPTURES || '';
const INTERVENTION = 'Atelier de relecture guidée (fictif)';

async function ouvrir(page) {
    const erreurs = [];
    const garder = (m) => { if (!patternsAttendus.some((re) => re.test(m))) erreurs.push(m); };
    page.on('console', (m) => { if (m.type() === 'error') garder(`console.error: ${m.text()}`); });
    page.on('pageerror', (e) => garder(`pageerror: ${e.message}`));
    await page.clock.setFixedTime(new Date('2026-12-07T10:00:00'));
    await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
    await page.goto(indexHtml);
    await attendreApplication(page);
    return erreurs;
}

const capture = async (page, nom) => { if (CAPTURES) await page.screenshot({ path: path.join(CAPTURES, nom + '.png') }); };
const vue = (page) => page.locator('#orthopedagogie-hote');
const haut = (page) => page.locator('#ortho-navigation');
const bas = (page) => page.locator('#ortho-sous-navigation');
const lignesDuMenu = (page) => page.locator('#entete-menu-panneau > button:visible .entete-menu-mot');

async function ouvrirLeMenu(page) {
    await page.locator('#entete-menu-bouton').click();
    await expect(page.locator('#entete-menu-panneau')).toBeVisible();
}

/** Le bandeau : les deux onglets sont centrés entre le logo et les boutons de droite, sans les toucher, sur une ligne. */
async function bandeauTient(page) {
    const m = await page.evaluate(() => {
        const r = (s) => document.querySelector(s).getBoundingClientRect();
        const nav = r('#ortho-navigation'), logo = r('.entete-logo'), droite = r('.entete-actions');
        const boutons = Array.from(document.querySelectorAll('#ortho-navigation button')).map((b) => b.getBoundingClientRect());
        return {
            ecartLogo: Math.round(nav.left - logo.right), ecartDroite: Math.round(droite.left - nav.right),
            hauteurs: boutons.map((b) => Math.round(b.height)), uneLigne: new Set(boutons.map((b) => Math.round(b.top))).size,
            deborde: document.documentElement.scrollWidth - document.documentElement.clientWidth
        };
    });
    expect(m.ecartLogo).toBeGreaterThanOrEqual(0);
    expect(m.ecartDroite).toBeGreaterThanOrEqual(0);
    expect(m.hauteurs.every((h) => h >= 44)).toBe(true);
    expect(m.uneLigne).toBe(1);
    expect(m.deborde).toBeLessThanOrEqual(0);
}

for (const largeur of [{ nom: '1180', width: 1180, height: 820 }, { nom: '820', width: 820, height: 1180 }]) {
    test.describe(`Orthopédagogie, lot 3 — à ${largeur.nom} px de large`, () => {
        test.use({ viewport: { width: largeur.width, height: largeur.height } });

        test('les onglets dans le bandeau, la deuxième rangée, « Interventions », le menu de la vue et ses quatre lignes', async ({ page }) => {
            test.setTimeout(90000);
            const erreurs = await ouvrir(page);

            // Espace vide, vue simple : le menu ouvre la vue, on crée le service.
            await expect(page.locator('#aud')).toBeVisible();   // ↻ 30 déc. 2026 (accueil unique) : un espace vide s'ouvre sur l'accueil et sa démarche
            await ouvrirLeMenu(page);
            await page.locator('#menu-ortho-vue').click();
            await expect(haut(page).locator('button')).toHaveCount(0);   // pas de service : pas d'onglets
            await page.locator('#rencontres-dateDebut').fill('2026-08-24');
            await page.locator('#rencontres-dateFin').fill('2026-12-18');
            await page.locator('#rencontres-nomService').fill('Aide en français (fictif)');
            await page.locator('#rencontres-eleves').fill('Zoé Tremblay-Fictif\nYan Inventé');
            await page.locator('[data-action="creerMonService"]').click();
            await expect(page.locator('body')).toHaveClass(/vue-ortho/);

            // Le bandeau : deux onglets ; le titre de la page est le nom du service ; aucun onglet dans la page.
            await expect(haut(page)).toBeVisible();
            await expect(haut(page).locator('button')).toHaveText(['Dossiers', 'Réglages du service']);   // « Accueil » paraît au premier dossier (8 déc. 2026)
            await expect(haut(page).locator('[aria-current="page"]')).toHaveText('Dossiers');
            await expect(bas(page)).toBeHidden();
            await expect(vue(page).locator('.ortho-titre')).toHaveText('Aide en français (fictif)');
            await expect(vue(page).locator('.ortho-onglet, nav')).toHaveCount(0);
            await expect(page.locator('.entete .navigation-principale:visible')).toHaveCount(0);
            await bandeauTient(page);
            await capture(page, `${largeur.nom}-lot3-1-dossiers`);

            // « Réglages du service » : la deuxième rangée, trois écrans.
            await haut(page).getByRole('button', { name: 'Réglages du service' }).click();
            await expect(bas(page)).toBeVisible();
            await expect(bas(page).locator('button')).toHaveText(['Processus', 'Échelle', 'Codes', 'Interventions']);   // ↻ 10 déc. 2026, ortho lot 4 : « Codes »
            await expect(bas(page).locator('[aria-current="page"]')).toHaveText('Processus');
            await expect(haut(page).locator('button.actif')).toHaveText('Réglages du service');
            await expect(vue(page).locator('#ortho-t-proc')).toBeVisible();
            await expect(vue(page).locator('#ortho-echelle')).toHaveCount(0);
            await bandeauTient(page);
            await capture(page, `${largeur.nom}-lot3-2-processus`);
            await bas(page).getByRole('button', { name: 'Échelle' }).click();
            await expect(bas(page).locator('[aria-current="page"]')).toHaveText('Échelle');
            await expect(vue(page).locator('#ortho-echelle .ortho-niveau-ligne')).toHaveCount(5);
            await expect(vue(page).locator('#ortho-t-proc')).toHaveCount(0);
            await bas(page).getByRole('button', { name: 'Interventions' }).click();
            await expect(vue(page).locator('.ortho-vide')).toHaveText('Aucune intervention pour l\'instant. Tu en ajoutes une dans le dossier d\'un·e élève.');

            // Le clavier : « Dossiers » se prend au focus et s'active à Entrée.
            await haut(page).getByRole('button', { name: 'Dossiers' }).focus();
            await page.keyboard.press('Enter');
            await expect(haut(page).locator('[aria-current="page"]')).toHaveText('Dossiers');
            await expect(bas(page)).toBeHidden();

            // Une intervention dans le dossier de Zoé ; « Dossiers » reste actif sur le dossier ouvert.
            await vue(page).locator('#ortho-eleves-sans-dossier .ortho-ligne', { hasText: 'Zoé Tremblay-Fictif' }).getByRole('button', { name: 'Ouvrir le dossier' }).click();
            await expect(haut(page).locator('button.actif')).toHaveText('Dossiers');
            await expect(haut(page).locator('[aria-current="true"]')).toHaveText('Dossiers');
            await vue(page).getByRole('button', { name: 'Ajouter une intervention' }).click();
            await vue(page).locator('#ortho-intervention-nom').fill(INTERVENTION);
            await vue(page).locator('#ortho-intervention-besoin').fill('Relire son texte sans aide (besoin fictif).');
            await vue(page).getByRole('button', { name: 'Ajouter l\'intervention' }).click();
            await expect(vue(page).locator('.ortho-succes')).toHaveText('Intervention ajoutée.');

            // « Interventions » : la banque ; corriger un nom ; le dossier le montre corrigé.
            await haut(page).getByRole('button', { name: 'Réglages du service' }).click();
            await bas(page).getByRole('button', { name: 'Interventions' }).click();
            await expect(vue(page).locator('#ortho-banque .ortho-ligne-nom')).toHaveText([INTERVENTION]);
            await expect(vue(page).locator('#ortho-banque .ortho-ligne-detail')).toHaveText(['1 intervention, 1 dossier']);
            await vue(page).getByRole('button', { name: 'Corriger le nom' }).click();
            await expect(vue(page).locator('#ortho-nom-corrige')).toBeFocused();
            await vue(page).locator('#ortho-nom-corrige').fill('Atelier de relecture ciblée (fictif)');
            await capture(page, `${largeur.nom}-lot3-3-interventions`);
            await vue(page).getByRole('button', { name: 'Enregistrer le nom' }).click();
            await expect(vue(page).locator('.ortho-succes')).toHaveText('Nom corrigé dans 1 intervention.');
            await expect(vue(page).locator('#ortho-banque .ortho-ligne-nom')).toHaveText(['Atelier de relecture ciblée (fictif)']);
            await expect(vue(page).getByRole('button', { name: /Retirer|Supprimer/ })).toHaveCount(0);
            await haut(page).getByRole('button', { name: 'Dossiers' }).click();
            await vue(page).getByRole('button', { name: 'Relire le dossier' }).click();
            await expect(vue(page).locator('[data-intervention]')).toContainText('Atelier de relecture ciblée (fictif)');

            // Le menu de la vue : cinq lignes, dans l'ordre décidé.
            await ouvrirLeMenu(page);
            await expect(lignesDuMenu(page)).toHaveText(['Parcours assistés', 'Aide dans les pages', 'Explorer la démo', 'Aide', 'Signaler', 'Soutenir', 'Mode sombre', /^Espace enseignement/]);   // ↻ 14 déc. 2026 : la démo depuis la vue
            await expect(page.locator('#menu-ortho-filet')).toBeVisible();
            await expect(page.locator('#assistance-menu-rang')).toBeHidden();

            // « Assistance » : le seul parcours de la vue ; Échap ferme, la vue reste.
            await page.locator('#btn-assistance-menu').click();
            const panneau = page.locator('#panneau-assistance');
            await expect(panneau).toBeVisible();
            await expect(panneau.locator('.assistance-parcours-item')).toHaveCount(1);
            await expect(panneau.locator('.assistance-parcours-titre')).toHaveText('Ouvrir ton service');
            await expect(panneau.getByRole('button', { name: 'Commencer' })).toBeVisible();
            await expect(panneau.locator('#assistance-a-venir')).toHaveCount(0);
            await capture(page, `${largeur.nom}-lot3-4-assistance`);
            await page.keyboard.press('Escape');
            await expect(panneau).toHaveCount(0);
            await expect(page.locator('body')).toHaveClass(/vue-ortho/);

            // « Aide » : elle prend la page sans quitter la vue ; la vue simple n'y reprend pas la page ; la ligne de retour.
            await ouvrirLeMenu(page);
            await page.locator('#entete-menu-panneau > [data-param="aide"]').click();
            await expect(page.locator('#section-aide')).toBeVisible();
            await expect(page.locator('body')).toHaveClass(/vue-ortho/);
            await expect(page.locator('#sous-navigation button')).toHaveCount(8);
            await expect(page.locator('#sous-navigation')).toBeVisible();
            await expect(page.locator('.bande-groupe')).toBeHidden();
            await expect(haut(page).locator('button')).toHaveText(['Accueil', 'Dossiers', 'Réglages du service']);   // le service a ses dossiers : « Accueil » paraît (8 déc. 2026)
            await expect(haut(page).locator('button.actif')).toHaveCount(0);
            const retour = page.locator('#ortho-retour-aide button');
            await expect(retour).toBeVisible();
            await expect(retour).toHaveText('‹ Revenir à ton espace orthopédagogie');
            await page.locator('#sous-navigation button').nth(1).click();   // un onglet de l'Aide : on reste dans l'Aide
            await expect(page.locator('#section-aide')).toBeVisible();
            await capture(page, `${largeur.nom}-lot3-5-aide`);
            await retour.click();
            await expect(page.locator('#section-orthopedagogie')).toBeVisible();
            await expect(page.locator('#section-aide')).toBeHidden();
            await expect(vue(page).locator('.ortho-nom-dossier')).toHaveText('Zoé Tremblay-Fictif');   // là où on l'avait laissée
            await expect(haut(page).locator('button.actif')).toHaveText('Dossiers');
            // L'autre retour : un onglet du bandeau.
            await ouvrirLeMenu(page);
            await page.locator('#entete-menu-panneau > [data-param="aide"]').click();
            await expect(page.locator('#section-aide')).toBeVisible();
            await haut(page).getByRole('button', { name: 'Réglages du service' }).click();
            await expect(page.locator('#section-orthopedagogie')).toBeVisible();
            await expect(bas(page).locator('[aria-current="page"]')).toHaveText('Processus');

            // « Signaler » et « Soutenir » : leurs fenêtres, sans quitter la vue.
            await ouvrirLeMenu(page);
            await page.locator('#entete-menu-panneau > [data-action="ouvrirModalRapportBug"]').click();
            await expect(page.locator('#modalRapportBug')).toBeVisible();
            await page.locator('#modalRapportBug [data-action="fermerModalRapportBug"]').first().click();
            await expect(page.locator('body')).toHaveClass(/vue-ortho/);
            await ouvrirLeMenu(page);
            await page.locator('#entete-menu-panneau > [data-action="ouvrirModalSoutien"]').click();
            await expect(page.locator('#modalSoutien')).toBeVisible();
            await page.keyboard.press('Escape');
            await expect(page.locator('#modalSoutien')).toHaveCount(0);
            await expect(page.locator('body')).toHaveClass(/vue-ortho/);

            // « Espace enseignement » : la vue se retire, ses deux rangées aussi.
            await ouvrirLeMenu(page);
            await page.locator('#menu-ortho-etendue').click();
            await expect(page.locator('body')).not.toHaveClass(/vue-ortho/);
            await expect(haut(page)).toBeHidden();
            await expect(bas(page)).toBeHidden();
            await expect(page.locator('#ortho-retour-aide')).toBeHidden();

            expect(erreurs).toEqual([]);
        });
    });
}
