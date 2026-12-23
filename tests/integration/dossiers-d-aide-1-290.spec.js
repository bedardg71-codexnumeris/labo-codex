import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

// 23 déc. 2026 — 1.290, DES DOSSIERS D'AIDE QU'ON PEUT CORRIGER (lot A) ET LE MOIS DES SÉANCES (lot D).
//
// Rapport : /mnt/project-files/plan-1.290/RAPPORT-2026-12-23-dossiers-d-aide.md. Le calcul est tenu par
// tests/unit/dossiers-d-aide-lot-a-corriger-2026-12-23.test.js et tests/unit/dossiers-d-aide-lot-d-mois-2026-12-23.test.js ;
// ce banc tient le chemin à l'écran, depuis un espace vide, à 1180 et à 820 px :
//   - dans un dossier, une séance se corrige sur place, se retire (elle reste, barrée) et se reprend ;
//   - dans l'Accueil, le choix « Semaine » / « Mois » ; au mois, toucher le jour de la séance donne sa liste, et
//     « Voir le dossier » y mène ; une séance retirée n'y paraît plus ;
//   - aucune erreur en console, aucun débordement, boutons d'au moins 44 px.
//
// CE QUE CE BANC NE COUVRE PAS : la fusion de deux codex (lot B, tenue par le banc d'unité) ; le mode anonymisé à
// l'écran ; l'iPad. Élève, besoin et séance fictifs.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');
const patternsAttendus = [/version\.json/i, /Cross origin requests/i, /Not allowed to load local resource/i, /favicon/i, /ERR_FILE_NOT_FOUND/i];
const CAPTURES = process.env.ORTHO_CAPTURES || '';

/** Une capture en clair, puis la même en sombre (le <body> sans `.mode-clair`), quand un dossier de captures est donné. */
const capture = async (page, nom) => {
    if (!CAPTURES) return;
    await page.screenshot({ path: path.join(CAPTURES, nom + '-clair.png'), fullPage: true });
    await page.evaluate(() => document.body.classList.remove('mode-clair'));
    await page.screenshot({ path: path.join(CAPTURES, nom + '-sombre.png'), fullPage: true });
    await page.evaluate(() => document.body.classList.add('mode-clair'));
};
const vue = (page) => page.locator('#orthopedagogie-hote');

async function tientDansLaLargeur(page) {
    const mesure = await page.evaluate(() => ({
        deborde: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        dehors: Array.from(document.querySelectorAll('#orthopedagogie-hote *')).filter((el) => el.offsetParent !== null && el.getBoundingClientRect().right > window.innerWidth + 0.5)
            .map((el) => el.tagName + '.' + el.className).slice(0, 5),
        petits: Array.from(document.querySelectorAll('#orthopedagogie-hote button')).filter((b) => b.offsetParent !== null && Math.round(b.getBoundingClientRect().height) < 44)
            .map((b) => b.textContent.trim() + ' : ' + Math.round(b.getBoundingClientRect().height))
    }));
    expect(mesure.deborde).toBeLessThanOrEqual(0);
    expect(mesure.dehors).toEqual([]);
    expect(mesure.petits).toEqual([]);
}

for (const largeur of [{ nom: '1180', width: 1180, height: 820 }, { nom: '820', width: 820, height: 1180 }]) {
    test.describe(`1.290, dossiers d'aide — à ${largeur.nom} px de large`, () => {
        test.use({ viewport: { width: largeur.width, height: largeur.height } });

        test('corriger, retirer et reprendre une séance ; le mois des séances dans l\'Accueil', async ({ page }) => {
            const erreurs = [];
            const garder = (m) => { if (!patternsAttendus.some((re) => re.test(m))) erreurs.push(m); };
            page.on('console', (m) => { if (m.type() === 'error') garder(`console.error: ${m.text()}`); });
            page.on('pageerror', (e) => garder(`pageerror: ${e.message}`));
            await page.clock.setFixedTime(new Date('2026-12-02T10:00:00'));   // un mercredi
            await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
            await page.goto(indexHtml);
            await attendreApplication(page);

            await page.locator('#entete-menu-bouton').click();
            await page.locator('#menu-ortho-vue').click();
            await page.locator('#rencontres-dateDebut').fill('2026-08-24');
            await page.locator('#rencontres-dateFin').fill('2026-12-18');
            await page.locator('#rencontres-nomService').fill('Aide en lecture (fictif)');
            await page.locator('#rencontres-eleves').fill('Zoé Tremblay-Fictif\n9990002 ; Inventé ; Yan');
            await page.locator('[data-action="creerMonService"]').click();
            await expect(page.locator('body')).toHaveClass(/vue-ortho/);

            // Zoé : un dossier, une séance.
            await page.locator('#ortho-navigation').getByRole('button', { name: 'Dossiers', exact: true }).click();
            await vue(page).locator('#ortho-eleves-sans-dossier .ortho-ligne', { hasText: 'Zoé Tremblay-Fictif' }).locator('[data-action="VueOrthopedagogie.ouvrirDossier"]').click();
            await vue(page).locator('#ortho-btn-seance').click();
            await vue(page).locator('#ortho-seance-description').fill('Rencontre de Zoé (fictive).');
            await vue(page).locator('.ortho-formulaire .btn-principal').click();
            const seance = vue(page).locator('.ortho-journal-seance');
            await expect(seance).toHaveCount(1);

            // Lot A : corriger sur place.
            await seance.locator('[data-action="VueOrthopedagogie.ouvrirCorrectionSeance"]').click();
            await expect(vue(page).locator('#ortho-t-form')).toHaveText('Corriger la séance');
            await capture(page, `1290-${largeur.nom}-corriger-la-seance`);
            await tientDansLaLargeur(page);
            await vue(page).locator('#ortho-seance-description').fill('Rencontre de Zoé, corrigée (fictive).');
            await vue(page).locator('#ortho-form-seance .btn-principal').click();
            await expect(seance.locator('.ortho-seance-description')).toHaveText('Rencontre de Zoé, corrigée (fictive).');
            await expect(seance).toHaveCount(1);

            // Lot A : retirer (deux gestes), la séance reste, barrée ; puis reprendre.
            await seance.locator('[data-action="VueOrthopedagogie.demanderAnnulation"]').click();
            await seance.locator('[data-action="VueOrthopedagogie.retirerSeance"]').click();
            await expect(vue(page).locator('.ortho-seance-retiree')).toHaveCount(1);
            await expect(vue(page).locator('.ortho-seance-retiree .ortho-seance-description')).toHaveCSS('text-decoration-line', 'line-through');
            await capture(page, `1290-${largeur.nom}-seance-retiree`);
            await tientDansLaLargeur(page);

            // Lot D : retirée, elle ne paraît pas au mois.
            await page.locator('#ortho-navigation').getByRole('button', { name: 'Accueil', exact: true }).click();
            await expect(vue(page).locator('.auj-choix button[aria-pressed="true"]')).toHaveText('Semaine');
            await vue(page).locator('.auj-choix').getByRole('button', { name: 'Mois' }).click();
            await expect(vue(page).locator('#ortho-auj-semaine strong')).toHaveText('Décembre 2026');
            await expect(vue(page).locator('.auj-mois button')).toHaveCount(0);

            // Reprise : elle y revient, le mercredi 2.
            await page.locator('#ortho-navigation').getByRole('button', { name: 'Dossiers', exact: true }).click();
            await vue(page).locator('#ortho-dossiers-ouverts [data-action="VueOrthopedagogie.relire"]').first().click();
            await vue(page).locator('[data-action="VueOrthopedagogie.reprendreSeance"]').click();
            await expect(vue(page).locator('.ortho-seance-retiree')).toHaveCount(0);
            await page.locator('#ortho-navigation').getByRole('button', { name: 'Accueil', exact: true }).click();
            await expect(vue(page).locator('.auj-choix button[aria-pressed="true"]')).toHaveText('Mois');   // le choix vaut pour la visite
            const jour = vue(page).locator('.auj-mois button[data-param="2026-12-02"]');
            await expect(jour).toContainText('Zoé Tremblay-Fictif');
            await expect(vue(page).locator('.auj-mois [aria-current="date"]')).toHaveCount(1);
            await jour.click();
            await expect(vue(page).locator('#ortho-auj-jour-titre')).toHaveText('Mercredi 2 décembre');
            await expect(vue(page).locator('#ortho-auj-jour .auj-ligne')).toHaveCount(1);
            await capture(page, `1290-${largeur.nom}-mois-des-seances`);
            await tientDansLaLargeur(page);

            // Décembre, puis janvier de l'année suivante, et retour.
            await vue(page).getByRole('button', { name: 'Mois suivant' }).click();
            await expect(vue(page).locator('#ortho-auj-semaine strong')).toHaveText('Janvier 2027');
            await tientDansLaLargeur(page);
            await vue(page).getByRole('button', { name: 'Mois précédent' }).click();

            // « Voir le dossier » mène au dossier.
            await vue(page).locator('.auj-mois button[data-param="2026-12-02"]').click();
            await vue(page).locator('#ortho-auj-jour').getByRole('button', { name: 'Voir le dossier' }).click();
            await expect(vue(page).locator('.ortho-journal-seance .ortho-seance-description')).toHaveText('Rencontre de Zoé, corrigée (fictive).');

            expect(erreurs).toEqual([]);
        });
    });
}
