import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// FICHES DE LA NOTATION, POINT 2 (#1066, 4 déc. 2026) — « RETIRER DE CE TRIMESTRE » GARDE LA PRATIQUE DANS LA BIBLIOTHÈQUE.
// Rapport : plans de travail/RAPPORT-2026-12-04-fiches-notation.md.
// Une pratique qui n'existe que dans le trimestre n'a pas d'exemplaire dans la bibliothèque : retirée, plus aucun écran
// ne la montrait. Elle est d'abord copiée dans la bibliothèque (l'écriture de « Garder dans ma bibliothèque → »), puis
// retirée ; la fenêtre la montre dans « Dans ta bibliothèque », et « Utiliser dans ce trimestre » la ramène.
// Écrit et éprouvé sous Chromium. Jeux d'essai littéraux ; aucun nom de personne.

const NOM = 'Banc — née dans le trimestre';

async function ouvrir(page) {
    await page.goto(indexHtml);
    await attendreApplication(page);
    await page.evaluate((nom) => {
        // security-ok : jeu d'essai littéral d'un test, aucune source externe.
        db.setSync(cle('pratiquesConfigurables'), [{ id: 'pratique_banc_nee_ici', nom, type: 'sommative', dansBibliotheque: true, configuration: { type: 'sommative' } }]);
        window.__dits = [];
        const dire = notifications.succes;
        notifications.succes = function (...a) { window.__dits.push(a.join(' ')); return dire.apply(this, a); };
    }, NOM);
}
const etat = (page) => page.evaluate(async () => ({
    trimestre: (db.getSync(cle('pratiquesConfigurables'), []) || []).map((p) => [p.id, p.dansBibliotheque]),
    bibliotheque: ((await db.get('bibliothequePratiques')) || []).filter((p) => p.id === 'pratique_banc_nee_ici').length
}));

test('une pratique sans exemplaire : copiée dans la bibliothèque, puis retirée ; l\'écran la montre et le geste habituel la ramène', async ({ page }) => {
    await ouvrir(page);
    expect((await etat(page)).bibliotheque).toBe(0);

    await page.evaluate(async () => { await window.retirerPratiqueDeBibliothequeMateriel('pratique_banc_nee_ici'); });
    // Rien n'est supprimé : la pratique reste dans le trimestre, retirée de la sélection ; son exemplaire est né.
    expect(await etat(page)).toEqual({ trimestre: [['pratique_banc_nee_ici', false]], bibliotheque: 1 });
    expect(await page.evaluate(() => window.__dits)).toEqual([
        `La pratique « ${NOM} » est retirée de ce trimestre. La pratique « ${NOM} » reste dans ta bibliothèque : le geste « Utiliser dans ce trimestre » ramène la pratique « ${NOM} » dans ce trimestre.`
    ]);

    // L'écran : la fenêtre de la bibliothèque la montre, avec le geste qui la ramène.
    const rangee = page.locator('.biblio2-rangee, .biblio2-liste > *').filter({ hasText: NOM });
    await expect(rangee.first()).toBeVisible();
    await expect(rangee.filter({ hasText: 'Utiliser dans ce trimestre' }).first()).toBeVisible();

    await page.evaluate(async () => { await window.ajouterPratiqueALaSelection('pratique_banc_nee_ici'); });
    expect(await etat(page)).toEqual({ trimestre: [['pratique_banc_nee_ici', true]], bibliotheque: 1 });
});

test('une pratique qui a déjà son exemplaire : retirée comme avant, sans seconde copie', async ({ page }) => {
    await ouvrir(page);
    await page.evaluate(async () => { await window.garderPratiqueDansBibliotheque('pratique_banc_nee_ici'); });
    expect((await etat(page)).bibliotheque).toBe(1);
    await page.evaluate(async () => { await window.retirerPratiqueDeBibliothequeMateriel('pratique_banc_nee_ici'); });
    expect(await etat(page)).toEqual({ trimestre: [['pratique_banc_nee_ici', false]], bibliotheque: 1 });
});

test('la copie échoue : rien n\'est retiré, et l\'écran le dit', async ({ page }) => {
    const alertes = [];
    page.on('dialog', async (d) => { alertes.push(d.message()); await d.accept(); });
    await ouvrir(page);
    await page.evaluate(async () => {
        window.importerPratiquesDansBibliotheque = async () => { throw new Error('banc'); };
        await window.retirerPratiqueDeBibliothequeMateriel('pratique_banc_nee_ici');
    });
    expect(await etat(page)).toEqual({ trimestre: [['pratique_banc_nee_ici', true]], bibliotheque: 0 });
    expect(alertes).toEqual(['La pratique n\'a pas pu être copiée dans ta bibliothèque : elle n\'est pas retirée de ce trimestre.']);
});

/* BREAK-TEST (5 déc. 2026, js/pratiques-gestion.js ; source restaurée après) :
 *   l'appel `copierPratiqueDansBibliothequeMat(visee)` retiré de `retirerPratiqueDeLaSelection` (le retrait d'avant)
 *   → rouges : « une pratique sans exemplaire » (aucun exemplaire, aucune rangée à l'écran) et « la copie échoue »
 *     (la pratique est retirée quand même) ; vert : « déjà son exemplaire ».
 */
