import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

// 10 déc. 2026 — ORTHOPÉDAGOGIE, LOT 4 : LES CODES D'UNE COPIE ET LE DIAGNOSTIC ERREURS-MOTS, SANS NOTE.
//
// Plan : plans de travail/PLAN-2026-12-10-ortho-lot-4-codes-sur-une-copie.md. Rapport : RAPPORT-2026-12-10-ortho-lot-4….
//
// Le chemin, depuis un espace vide : créer le service, ouvrir le dossier de Zoé ; « Relever une copie » sans grille mène à
// « Codes » ; monter une grille de trois codes fictifs (deux d'une même famille) ; un code de cinq caractères est refusé
// par le champ (4 au plus) ; relever une copie de 450 mots (ACC 3, SYN 2, PO 5) : « 1 erreur aux 45 mots », à côté de
// « Seuil : 1 erreur aux 30 mots », le détail par code et par famille ; relever une seconde copie sans erreur ; annuler la
// première (elle reste, barrée) ; un code compté ne se retire plus. Joué quatre fois : 1180 et 820 px, clair et sombre.
// Rien ne déborde ; boutons, menus et champs de compte font au moins 44 px.
//
// Codes fictifs, inventés pour le banc (ce ne sont pas ceux d'une orthopédagogue). Élèves fictifs.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');
const patternsAttendus = [/version\.json/i, /Cross origin requests/i, /Not allowed to load local resource/i, /favicon/i, /ERR_FILE_NOT_FOUND/i];
const CAPTURES = process.env.ORTHO_CAPTURES || '';

async function ouvrir(page) {
    const erreurs = [];
    const garder = (m) => { if (!patternsAttendus.some((re) => re.test(m))) erreurs.push(m); };
    page.on('console', (m) => { if (m.type() === 'error') garder(`console.error: ${m.text()}`); });
    page.on('pageerror', (e) => garder(`pageerror: ${e.message}`));
    await page.clock.setFixedTime(new Date('2026-12-10T10:00:00'));
    await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
    await page.goto(indexHtml);
    await attendreApplication(page);
    return erreurs;
}

const capture = async (page, nom) => { if (CAPTURES) await page.screenshot({ path: path.join(CAPTURES, nom + '.png'), fullPage: true }); };
const vue = (page) => page.locator('#orthopedagogie-hote');
const service = (page) => page.evaluate(() => Object.values(window.db.getSync('dossiersService', null).services)[0]);

async function tientDansLaLargeur(page) {
    const mesure = await page.evaluate(() => ({
        deborde: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        dehors: Array.from(document.querySelectorAll('#orthopedagogie-hote *')).filter((el) => el.offsetParent !== null && el.getBoundingClientRect().right > window.innerWidth + 0.5)
            .map((el) => el.tagName + '.' + el.className).slice(0, 5),
        petits: Array.from(document.querySelectorAll('#orthopedagogie-hote button:not(.ortho-lien), #orthopedagogie-hote select, #orthopedagogie-hote summary, #orthopedagogie-hote input'))
            .filter((b) => b.offsetParent !== null && b.type !== 'checkbox' && Math.round(b.getBoundingClientRect().height) < 44).map((b) => b.tagName + ' ' + (b.textContent || b.id).trim().slice(0, 30) + ' : ' + Math.round(b.getBoundingClientRect().height))
    }));
    expect(mesure.deborde).toBeLessThanOrEqual(0);
    expect(mesure.dehors).toEqual([]);
    expect(mesure.petits).toEqual([]);
}

async function creerLeServiceEtLeDossier(page, sombre) {
    await expect(page.locator('body')).toHaveClass(/vue-simple/);
    // ↻ 27 déc. 2026 : le thème est une ligne du menu (il a quitté la barre du haut) ; le choix referme le menu.
    if (sombre) { await page.locator('#entete-menu-bouton').click(); await page.locator('#btn-toggle-theme-nav').click(); await expect(page.locator('body')).not.toHaveClass(/mode-clair/); }
    await page.locator('#entete-menu-bouton').click();
    await page.locator('#menu-vue-etendue').click();
    await page.locator('.accueil-porte', { hasText: 'Tu offres un service d’aide ?' }).getByRole('button', { name: 'Commencer' }).click();
    await page.locator('#rencontres-dateDebut').fill('2026-08-24');
    await page.locator('#rencontres-dateFin').fill('2026-12-18');
    await page.locator('#rencontres-nomService').fill('Aide en français (fictif)');
    await page.locator('#rencontres-eleves').fill('Zoé Tremblay-Fictif\n2612345 ; Inventé ; Yan');
    await page.locator('[data-action="creerMonService"]').click();
    await expect(page.locator('body')).toHaveClass(/vue-ortho/);
    await vue(page).locator('#ortho-eleves-sans-dossier .ortho-ligne', { hasText: 'Zoé Tremblay-Fictif' }).getByRole('button', { name: 'Ouvrir le dossier' }).click();
    await expect(vue(page).locator('.ortho-nom-dossier')).toHaveText('Zoé Tremblay-Fictif');
}

async function poserUneLigne(page, rang, code, nom, famille) {
    await vue(page).getByRole('button', { name: 'Ajouter un code' }).click();
    await vue(page).locator(`[data-ortho-code-copie="${rang}"]`).fill(code);
    await vue(page).locator(`[data-ortho-nom-code="${rang}"]`).fill(nom);
    if (famille) await vue(page).locator(`[data-ortho-famille="${rang}"]`).fill(famille);
}

async function relever(page, mots, comptes) {
    await vue(page).getByRole('button', { name: 'Relever une production' }).click();
    await vue(page).locator('#ortho-releve-mots').fill(String(mots));
    const ids = await page.evaluate(() => Object.fromEntries(Object.values(window.db.getSync('dossiersService', null).services)[0].codes.map((c) => [c.code, c.id])));
    for (const [code, n] of Object.entries(comptes)) await vue(page).locator(`[data-ortho-compte="${ids[code]}"]`).fill(String(n));
}

for (const cas of [{ nom: '1180-clair', width: 1180, height: 820, sombre: false }, { nom: '820-clair', width: 820, height: 1180, sombre: false },
    { nom: '1180-sombre', width: 1180, height: 820, sombre: true }, { nom: '820-sombre', width: 820, height: 1180, sombre: true }]) {
    test.describe(`Orthopédagogie, lot 4 — ${cas.nom}`, () => {
        test.use({ viewport: { width: cas.width, height: cas.height } });

        test('la grille de codes, le relevé d\'une copie, le rapport erreurs-mots à côté du seuil, sans note', async ({ page }) => {
            const erreurs = await ouvrir(page);
            await creerLeServiceEtLeDossier(page, cas.sombre);
            await expect(vue(page).locator('#ortho-releves .ortho-vide')).toHaveText('Aucune production relevée pour l\'instant.');

            // Sans grille, le formulaire mène à « Codes ».
            await vue(page).getByRole('button', { name: 'Relever une production' }).click();
            await expect(vue(page).locator('#ortho-form-releve .ortho-vide')).toContainText('Ta grille de codes est vide');
            await vue(page).getByRole('button', { name: 'Monter ma grille de codes' }).click();
            await expect(page.locator('#ortho-sous-navigation [aria-current="page"]')).toHaveText('Codes');
            await expect(vue(page).locator('#ortho-seuil')).toHaveValue('30');

            // La grille : trois codes fictifs ; le champ du code n'accepte pas un cinquième caractère.
            await poserUneLigne(page, 0, 'ACCOR', 'Accord (fictif)', 'Grammaire (fictive)');
            await expect(vue(page).locator('[data-ortho-code-copie="0"]')).toHaveValue('ACCO');
            await vue(page).locator('[data-ortho-code-copie="0"]').fill('ACC');
            await poserUneLigne(page, 1, 'SYN', 'Syntaxe (fictive)', 'Grammaire (fictive)');
            await poserUneLigne(page, 2, 'P-G', 'Ponctuation (fictive)', '');
            await tientDansLaLargeur(page);
            await capture(page, `${cas.nom}-lot4-1-grille`);
            await vue(page).getByRole('button', { name: 'Enregistrer la grille' }).click();
            await expect(vue(page).locator('.ortho-succes')).toHaveText('Grille de codes enregistrée.');
            expect((await service(page)).codes.map((c) => c.code)).toEqual(['ACC', 'SYN', 'P-G']);
            expect((await service(page)).seuilMotsParErreur).toBe(30);

            // Le relevé d'une copie de 450 mots.
            await page.locator('#ortho-navigation').getByRole('button', { name: 'Dossiers', exact: true }).click();
            await vue(page).getByRole('button', { name: 'Relire le dossier' }).click();
            await relever(page, 450, { ACC: 3, SYN: 2, 'P-G': 5 });
            await tientDansLaLargeur(page);
            await capture(page, `${cas.nom}-lot4-2-formulaire`);
            await vue(page).getByRole('button', { name: 'Enregistrer le relevé' }).click();
            await expect(vue(page).locator('.ortho-succes')).toHaveText('Production relevée.');
            const premier = vue(page).locator('#ortho-liste-releves [data-releve]').first();
            await expect(premier.locator('.ortho-rapport-total')).toHaveText('1 erreur aux 45 mots');
            await expect(premier.locator('.ortho-rapport-seuil')).toHaveText('Seuil : 1 erreur aux 30 mots');
            await expect(premier).toContainText('450 mots, 10 erreurs');
            // Le détail du relevé neuf est ouvert : par code, puis par famille.
            await expect(premier.locator('details')).toHaveAttribute('open', '');
            await expect(premier.locator('[data-code-compte]')).toHaveCount(3);
            await expect(premier.locator('[data-code-compte]').nth(2)).toContainText('5 fois');
            await expect(premier.locator('[data-code-compte]').nth(2)).toContainText('1 erreur aux 90 mots');
            await expect(premier.locator('[data-famille-compte]')).toHaveText([/Grammaire \(fictive\).*5 fois.*1 erreur aux 90 mots/]);
            await expect(vue(page).locator('#ortho-releves')).not.toContainText('%');
            await tientDansLaLargeur(page);
            await capture(page, `${cas.nom}-lot4-3-diagnostic`);

            // Une seconde copie, sans erreur : elle passe en tête.
            await relever(page, 200, {});
            await vue(page).getByRole('button', { name: 'Enregistrer le relevé' }).click();
            await expect(vue(page).locator('#ortho-liste-releves [data-releve]').first().locator('.ortho-rapport-total')).toHaveText('Aucune erreur sur 200 mots');

            // Le nombre de mots manque : refusé, rien n'est écrit.
            await vue(page).getByRole('button', { name: 'Relever une production' }).click();
            await vue(page).getByRole('button', { name: 'Enregistrer le relevé' }).click();
            await expect(vue(page).locator('.ortho-erreur')).toHaveText('Écris le nombre de mots de la production : un nombre entier, 1 ou plus.');
            expect((await service(page)).releves).toHaveLength(2);
            await vue(page).getByRole('button', { name: 'Fermer sans inscrire' }).click();

            // Annuler la première copie : elle reste, barrée.
            const ancienne = vue(page).locator('#ortho-liste-releves [data-releve]').nth(1);
            await ancienne.getByRole('button', { name: 'Annuler' }).click();
            await ancienne.getByRole('button', { name: 'Confirmer l\'annulation' }).click();
            await expect(vue(page).locator('.ortho-succes')).toHaveText('Relevé annulé. Il reste au dossier, barré.');
            await expect(vue(page).locator('#ortho-liste-releves [data-releve]').nth(1)).toHaveClass(/ortho-trace-annulee/);
            expect((await service(page)).releves).toHaveLength(2);

            // Un code compté ne se retire plus.
            await page.locator('#ortho-navigation').getByRole('button', { name: 'Réglages du service' }).click();
            await page.locator('#ortho-sous-navigation').getByRole('button', { name: 'Codes' }).click();
            await vue(page).locator('#ortho-codes li').first().getByRole('button', { name: 'Retirer' }).click();
            await vue(page).getByRole('button', { name: 'Enregistrer la grille' }).click();
            await expect(vue(page).locator('.ortho-erreur')).toContainText('Le code « ACC » est déjà compté dans une production');
            expect((await service(page)).codes).toHaveLength(3);

            expect(erreurs).toEqual([]);
        });
    });
}
