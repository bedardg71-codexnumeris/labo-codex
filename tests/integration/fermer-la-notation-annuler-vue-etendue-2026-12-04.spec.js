import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// FERMER LA NOTATION, POINT 9 (4 déc. 2026) — « ANNULER » DU TABLEAU DE LA VUE ÉTENDUE NE SAUTE PLUS PAR-DESSUS UN GESTE
// FAIT HORS DES CASES. Rapport : plans de travail/RAPPORT-2026-12-04-fermer-la-notation.md.
// L'amendement 7 (29 nov., `493ec853`) avait réparé la vue simple : là, les gestes qui écrivent hors des cases sont sur
// le même écran, et chacun vide la mémoire d'« Annuler ». En vue étendue, ces gestes se font dans d'autres écrans
// (Conception › Productions, la fiche d'une pratique) : au retour, « Annuler » restait actif et retirait le résultat
// inscrit AVANT. Le tableau garde maintenant, avec son dernier geste, l'empreinte de ce qui s'écrit hors des cases.
// Écrit et éprouvé sous Chromium (session cloud) ; le verdict WebKit se prend sur le Mac. Noms fictifs, espace vide.

const patternsAttendus = [/version\.json/i, /Cross origin requests/i, /Not allowed to load local resource/i, /favicon/i, /ERR_FILE_NOT_FOUND/i];
const LISTE = '9990001, Albatros, Ada\n9990002;Baobab;Boréal';
const HOTE = '#tableau-notation-hote';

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
const caseTn = (page, rangee, colonne) => page.locator(`${HOTE} tbody tr:nth-child(${rangee}) td.tn-cellule:nth-of-type(${colonne}) .tn-case`);
async function inscrire(page, rangee, colonne, texte) {
    await caseTn(page, rangee, colonne).click();
    await page.locator('.tn-saisie').fill(texte);
    await page.keyboard.press('Enter');
    await expect(page.locator('.tn-saisie')).toHaveCount(0);
}
const resultats = (page) => page.evaluate(async () => {
    await window.db.flush();
    return (window.db.getSync(window.cle('evaluationsSauvegardees'), []) || []).map((e) => `${e.etudiantDA} ${e.productionNom} ${e.pointsInscrits}/${e.pointsSur}`).sort();
});
const annuler = (page) => page.locator(`${HOTE} #tn-annuler`);

/** Conception › Productions : ouvre « Travail 1 » par le menu et change ses points, par le vrai formulaire. */
async function changerLesPoints(page, titre, points) {
    await page.evaluate(() => window.naviguerVers('conception', 'productions'));
    await expect(page.locator('#menuProductions')).toBeVisible();
    const valeur = await page.locator('#menuProductions option', { hasText: titre }).first().getAttribute('value');
    await page.locator('#menuProductions').selectOption(valeur);
    await expect(page.locator('#productionTitre')).toHaveValue(titre);
    await page.locator('#productionPonderation').fill(String(points));
    await page.locator('#productionPonderation').dispatchEvent('change');
    await page.waitForFunction(([t, p]) => (window.db.getSync(window.cle('productions'), []) || []).some((x) => x.titre === t && Number(x.ponderation) === p), [titre, points]);
}

test('un détour SANS rien changer : « Annuler » reste offert au retour, et défait le dernier résultat', async ({ page }) => {
    test.setTimeout(120000);
    const erreurs = await ouvrir(page);
    await preparer(page);
    await tableau(page);
    await inscrire(page, 1, 1, '15');
    await inscrire(page, 2, 1, '12');
    await expect(annuler(page)).toBeEnabled();
    await page.evaluate(() => window.naviguerVers('conception', 'productions'));
    await expect(page.locator('#menuProductions')).toBeVisible();
    await tableau(page);
    await expect(annuler(page)).toBeEnabled();
    await annuler(page).click();
    expect(await resultats(page)).toEqual(['9990001 Travail 1 15/20']);
    await expect(annuler(page)).toBeDisabled();
    expect(erreurs).toEqual([]);
});

test('les points d\'une production changés dans Conception › Productions : au retour, « Annuler » est grisé et ⌘Z ne retire rien', async ({ page }) => {
    test.setTimeout(120000);
    const erreurs = await ouvrir(page);
    await preparer(page);
    await tableau(page);
    await inscrire(page, 1, 1, '15');
    await expect(annuler(page)).toBeEnabled();

    await changerLesPoints(page, 'Travail 2', 40);

    await tableau(page);
    await expect(annuler(page)).toBeDisabled();
    await page.locator(`${HOTE} .tn-titre`).click();
    await page.keyboard.press('Control+z');
    await page.keyboard.press('Meta+z');
    expect(await resultats(page)).toEqual(['9990001 Travail 1 15/20']);   // le résultat inscrit AVANT le changement de points est resté
    // Un geste neuf dans une case redonne « Annuler », qui défait ce geste-là et lui seul.
    await inscrire(page, 2, 1, '10');
    await expect(annuler(page)).toBeEnabled();
    await annuler(page).click();
    expect(await resultats(page)).toEqual(['9990001 Travail 1 15/20']);
    expect(erreurs).toEqual([]);
});

test('le nom de la pratique changé dans sa fiche : au retour, « Annuler » est grisé', async ({ page }) => {
    test.setTimeout(120000);
    const erreurs = await ouvrir(page);
    await preparer(page);
    await tableau(page);
    await inscrire(page, 1, 1, '15');
    await expect(annuler(page)).toBeEnabled();
    // Un réglage que `suitesInscriptionMat` ne couvrait pas : le nom de la pratique, par la fiche.
    await page.evaluate(() => window.naviguerVers('conception', 'pratiques-notation'));
    const valeur = await page.locator('#menuPratiques option', { hasText: 'Cumulative' }).first().getAttribute('value');
    await page.locator('#menuPratiques').selectOption(valeur);
    await expect(page.locator('#mat-titre-pratique')).toHaveText('Cumulative');
    await page.locator('#mat-pratique-nom').fill('Cumulative du groupe 1');
    await page.locator('#mat-pratique-nom').dispatchEvent('change');
    await page.waitForFunction(() => (window.db.getSync(window.cle('pratiquesConfigurables'), []) || []).some((p) => p.nom === 'Cumulative du groupe 1'));
    await tableau(page);
    await expect(annuler(page)).toBeDisabled();
    expect(await resultats(page)).toEqual(['9990001 Travail 1 15/20']);
    expect(erreurs).toEqual([]);
});

/* BREAK-TEST (4 déc. 2026, js/tableau-notation.js ; source restaurée après) :
 *   `_gesteAnnulable` sans la comparaison de l'empreinte (le code d'avant)
 *   → rouges : les essais 2 et 3 (« Annuler » encore actif au retour ; ⌘Z retire le résultat). L'essai 1 reste vert.
 *   `_empreinteHorsDesCases` rend une valeur qui change à chaque appel (`+ Math.random()`)
 *   → rouge : l'essai 1 (« Annuler » grisé sans raison), les essais 2 et 3 à leur dernière étape.
 */
