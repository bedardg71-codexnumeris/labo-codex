import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

// 20 déc. 2026 — ORTHOPÉDAGOGIE : DEUX TYPES DE CODES (ERREUR DE LANGUE, PROCESSUS OBSERVÉ).
//
// Rapport : plans de travail/RAPPORT-2026-12-20-ortho-deux-types-de-codes.md.
//
// Le chemin, depuis un espace vide : créer le service, ouvrir le dossier de Zoé ; monter une grille de deux erreurs de
// langue (le menu « Type » dit « Erreur de langue » d'office) ; relever une copie de 300 mots (ACC 2, SYN 4) : « 1 erreur
// aux 50 mots », aucun « Processus observés » ; le formulaire n'a pas de titres. Passer SYN en « Processus observé » et
// ajouter PLA (processus) : l'ANCIENNE copie se relit « 1 erreur aux 150 mots », SYN paraît sous « Processus observés »
// sans rapport aux mots, et le relevé rangé n'a pas changé d'un octet ; le formulaire range ses codes en deux groupes
// titrés. Joué à 1180, 820 et 390 px. Rien ne déborde ; boutons, menus et champs font au moins 44 px.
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

async function poserUneLigne(page, rang, code, nom, famille, type) {
    await vue(page).getByRole('button', { name: 'Ajouter un code' }).click();
    await expect(vue(page).locator(`[data-ortho-type="${rang}"]`)).toHaveValue('erreur');
    await vue(page).locator(`[data-ortho-code-copie="${rang}"]`).fill(code);
    await vue(page).locator(`[data-ortho-nom-code="${rang}"]`).fill(nom);
    if (famille) await vue(page).locator(`[data-ortho-famille="${rang}"]`).fill(famille);
    if (type) await vue(page).locator(`[data-ortho-type="${rang}"]`).selectOption({ label: type });
}

const allerAuxCodes = async (page) => {
    await page.locator('#ortho-navigation').getByRole('button', { name: 'Réglages du service' }).click();
    await page.locator('#ortho-sous-navigation').getByRole('button', { name: 'Codes' }).click();
};
const allerAuDossier = async (page) => {
    await page.locator('#ortho-navigation').getByRole('button', { name: 'Dossiers', exact: true }).click();
    await vue(page).getByRole('button', { name: 'Relire le dossier' }).click();
};

for (const cas of [{ nom: '1180', width: 1180, height: 820 }, { nom: '820', width: 820, height: 1180 }, { nom: '390', width: 390, height: 844 }]) {
    test.describe(`Orthopédagogie, deux types de codes — ${cas.nom}`, () => {
        test.use({ viewport: { width: cas.width, height: cas.height } });

        test('une erreur de langue entre dans le rapport, un processus observé est compté à part ; retyper relit l\'ancienne copie sans la réécrire', async ({ page }) => {
            const erreurs = await ouvrir(page);
            await creerLeServiceEtLeDossier(page, false);

            // Une grille de deux erreurs de langue.
            await allerAuxCodes(page);
            await poserUneLigne(page, 0, 'ACC', 'Accord (fictif)', 'Grammaire (fictive)');
            await poserUneLigne(page, 1, 'SYN', 'Syntaxe (fictive)', '');
            await expect(vue(page).locator('[data-ortho-type="0"] option')).toHaveText(['Erreur de langue', 'Processus observé']);
            await tientDansLaLargeur(page);
            await vue(page).getByRole('button', { name: 'Enregistrer la grille' }).click();
            await expect(vue(page).locator('.ortho-succes')).toHaveText('Grille de codes enregistrée.');
            expect((await service(page)).codes.every((c) => !('type' in c))).toBe(true);

            // Une copie de 300 mots : rien ne parle de processus.
            await allerAuDossier(page);
            await vue(page).getByRole('button', { name: 'Relever une production' }).click();
            await expect(vue(page).locator('#ortho-form-releve [data-ortho-groupe]')).toHaveCount(0);
            await vue(page).locator('#ortho-releve-mots').fill('300');
            let ids = Object.fromEntries((await service(page)).codes.map((c) => [c.code, c.id]));
            await vue(page).locator(`[data-ortho-compte="${ids.ACC}"]`).fill('2');
            await vue(page).locator(`[data-ortho-compte="${ids.SYN}"]`).fill('4');
            await vue(page).getByRole('button', { name: 'Enregistrer le relevé' }).click();
            const copie = vue(page).locator('#ortho-liste-releves [data-releve]').first();
            await expect(copie.locator('.ortho-rapport-total')).toHaveText('1 erreur aux 50 mots');
            await expect(copie).toContainText('300 mots, 6 erreurs');
            await expect(vue(page).locator('#ortho-releves')).not.toContainText('Processus observés');
            const relevesAvant = JSON.stringify((await service(page)).releves);

            // SYN devient un processus observé ; PLA s'ajoute, processus aussi.
            await allerAuxCodes(page);
            await vue(page).locator('[data-ortho-type="1"]').selectOption({ label: 'Processus observé' });
            await poserUneLigne(page, 2, 'PLA', 'Planifie (fictif)', '', 'Processus observé');
            await tientDansLaLargeur(page);
            await capture(page, `${cas.nom}-types-1-grille`);
            await vue(page).getByRole('button', { name: 'Enregistrer la grille' }).click();
            await expect(vue(page).locator('.ortho-succes')).toHaveText('Grille de codes enregistrée.');
            expect((await service(page)).codes.map((c) => [c.code, c.type])).toEqual([['ACC', undefined], ['SYN', 'processus'], ['PLA', 'processus']]);
            // Rechargée, la grille garde ses types.
            await expect(vue(page).locator('[data-ortho-type="0"]')).toHaveValue('erreur');
            await expect(vue(page).locator('[data-ortho-type="1"]')).toHaveValue('processus');

            // L'ancienne copie se relit avec les types du moment ; le relevé rangé n'a pas bougé.
            await allerAuDossier(page);
            await expect(copie.locator('.ortho-rapport-total')).toHaveText('1 erreur aux 150 mots');
            await expect(copie).toContainText('300 mots, 2 erreurs');
            await copie.locator('summary').click();
            await expect(copie.locator('[data-code-compte]')).toHaveCount(1);
            await expect(copie.locator('.ortho-table-processus th[scope="rowgroup"]')).toHaveText('Processus observés');
            await expect(copie.locator('[data-processus-compte]')).toHaveText([/SYN\s*Syntaxe \(fictive\)\s*4 fois\s*$/]);
            expect(JSON.stringify((await service(page)).releves)).toBe(relevesAvant);
            await tientDansLaLargeur(page);
            await capture(page, `${cas.nom}-types-2-copies`);

            // Le formulaire range ses codes en deux groupes titrés.
            await vue(page).getByRole('button', { name: 'Relever une production' }).click();
            await expect(vue(page).locator('#ortho-form-releve [data-ortho-groupe] > p')).toHaveText(['Erreurs de langue', 'Processus observés']);
            await expect(vue(page).locator('[data-ortho-groupe="erreur"] [data-ortho-compte]')).toHaveCount(1);
            await expect(vue(page).locator('[data-ortho-groupe="processus"] [data-ortho-compte]')).toHaveCount(2);
            ids = Object.fromEntries((await service(page)).codes.map((c) => [c.code, c.id]));
            await vue(page).locator('#ortho-releve-mots').fill('200');
            await vue(page).locator(`[data-ortho-compte="${ids.ACC}"]`).fill('1');
            await vue(page).locator(`[data-ortho-compte="${ids.PLA}"]`).fill('3');
            await tientDansLaLargeur(page);
            await capture(page, `${cas.nom}-types-3-formulaire`);
            await vue(page).getByRole('button', { name: 'Enregistrer le relevé' }).click();
            const neuve = vue(page).locator('#ortho-liste-releves [data-releve]').first();
            await expect(neuve.locator('.ortho-rapport-total')).toHaveText('1 erreur aux 200 mots');
            await expect(neuve.locator('[data-processus-compte]')).toHaveText([/SYN.*aucune/s, /PLA.*3 fois/s]);
            await tientDansLaLargeur(page);

            expect(erreurs).toEqual([]);
        });
    });
}
