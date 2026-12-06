import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');
const patternsAttendus = [/version\.json/i, /Cross origin requests/i, /Not allowed to load local resource/i, /favicon/i, /ERR_FILE_NOT_FOUND/i];
const LISTE = '9990001, Albatros, Ada\n9990002;Baobab;Boréal';
const HOTE = '#tableau-notation-hote';

// FICHES DE LA NOTATION, POINT 4 (#483, 4 déc. 2026) — LE TABLEAU DIT QU'UNE PONDÉRATION VIDE COMPTE POUR 1 EN CUMULATIVE.
// Rapport : plans de travail/RAPPORT-2026-12-04-fiches-notation.md.
// Règle de Grégoire (E1, 28 oct.), gardée : en cumulative, une pondération de 0 vaut 0 (formatif, hors de la note) ; une
// pondération vide, illisible ou introuvable vaut 1. Le tableau montrait la production à pondération vide sans points,
// comme hors de la note. Une mention sous le titre de sa colonne dit maintenant ce que le calcul fait.
// Aucun calcul ne change. Écrit et éprouvé sous Chromium. Noms fictifs, espace vide.

async function ouvrir(page) {
    const erreurs = [];
    const garder = (m) => { if (!patternsAttendus.some((re) => re.test(m))) erreurs.push(m); };
    page.on('console', (m) => { if (m.type() === 'error') garder(`console.error: ${m.text()}`); });
    page.on('pageerror', (e) => garder(`pageerror: ${e.message}`));
    page.on('dialog', async (d) => { await d.accept(); });
    await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
    await page.goto(indexHtml);
    await attendreApplication(page);
    return erreurs;
}

const ecran = (page, nom) => page.locator(`#simple-${nom}-contenu`);
const allerA = async (page, nom) => { await page.locator(`.navigation-vue-simple [data-onglet="simple-${nom}"]`).click(); await expect(page.locator(`#section-simple-${nom}`)).toBeVisible(); };

/** Une classe de deux étudiant·es, une pratique cumulative en points, deux productions (20 et 30 points) : par la vue simple. */
async function preparer(page) {
    await ecran(page, 'accueil').locator('[data-param="classe"]').click();
    await page.fill('#vs-liste', LISTE);
    await ecran(page, 'classe').locator('[data-action="VueSimple.creerClasse"]').click();
    await expect(ecran(page, 'classe').locator('.vs-succes')).toHaveText('Classe créée : 2 étudiant·es.');
    await allerA(page, 'pratique');
    await page.locator('[data-action="VueSimple.choisirFamille"][data-param="cumulative"]').click();
    for (const [nom, points] of [['Travail 1', 20], ['Travail 2', 30]]) {
        await allerA(page, 'resultats');
        await ecran(page, 'resultats').locator('[data-action="VueSimple.ouvrirProduction"]').first().click();
        await page.fill('#vs-production-nom', nom);
        await page.fill('#vs-production-points', String(points));
        await page.locator('[data-action="VueSimple.ajouterProduction"]').click();
        await expect(page.locator('#vs-tableau-hote .tn-production-titre', { hasText: new RegExp(`^${nom}$`) })).toBeVisible();
    }
    // La vue étendue.
    await page.locator('#entete-menu-bouton').click();
    await page.locator('#menu-vue-etendue').click();
    await expect(page.locator('body')).toHaveClass(/^(?!.*vue-simple)/);
}

const tableau = async (page) => { await page.evaluate(() => window.naviguerVers('evaluations', 'tableau')); await expect(page.locator(`${HOTE} .tn-case`).first()).toBeVisible(); };

/** Change la pondération d'une production dans le stock (le formulaire refuse un champ vide). security-ok : jeu d'essai littéral. */
const poserPonderation = (page, titre, valeur) => page.evaluate(([t, v]) => {
    const l = db.getSync(cle('productions'), []) || [];
    const p = l.find((x) => x.titre === t);
    if (v === undefined) delete p.ponderation; else p.ponderation = v;
    db.setSync(cle('productions'), l);
}, [titre, valeur]);
const mentions = (page) => page.evaluate((hote) => [...document.querySelectorAll(hote + ' thead th.tn-col-production')].map((th) => {
    const m = th.querySelector('[data-mention="poids-de-un"]');
    return [th.querySelector('.tn-production-titre').textContent.trim(), m ? m.textContent : null];
}), HOTE);
const poids = (page) => page.evaluate(() => (db.getSync(cle('productions'), []) || []).map((p) => [p.titre, window.poidsStrictDeLaProduction(p)]));

test('cumulative : la colonne d\'une production à pondération vide porte la mention ; à 0 ou avec des points, non', async ({ page }) => {
    test.setTimeout(90000);
    const erreurs = await ouvrir(page);
    await preparer(page);
    await tableau(page);
    expect(await mentions(page)).toEqual([['Travail 1', null], ['Travail 2', null]]);

    for (const [valeur, attendu, poidsAttendu] of [['', 'compte pour 1 tant que la pondération est vide', 1], [undefined, 'compte pour 1 tant que la pondération est vide', 1],
        ['abc', 'compte pour 1 tant que la pondération est vide', 1], [0, null, 0], [30, null, 30]]) {
        await poserPonderation(page, 'Travail 2', valeur);
        await page.evaluate(() => window.naviguerVers('conception', 'productions'));
        await tableau(page);
        expect(await mentions(page), `pondération ${JSON.stringify(valeur)}`).toEqual([['Travail 1', null], ['Travail 2', attendu]]);
        // La mention dit ce que le calcul fait : le poids que la cumulative donne à la production.
        expect((await poids(page)).find((x) => x[0] === 'Travail 2')[1]).toBe(poidsAttendu);
    }
    expect(erreurs).toEqual([]);
});

/* BREAK-TESTS (5 déc. 2026 ; source restaurée après chacun) :
 *   1. js/tableau-notation.js, `poidsDeUn` rend toujours '' → rouge : la mention manque aux trois pondérations sans valeur.
 *   2. js/pratiques/pratique-registre.js, `ponderationSansValeur` tient aussi 0 pour sans valeur → rouge : la mention
 *      paraît à 0, et le poids lu vaut 1 au lieu de 0 (le banc de la cumulative, 96 cas, rougit aussi : E1).
 */
