import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// #1160 (1.286, lot B) — « RETIRER DE CE TRIMESTRE » GARDE LA GRILLE, OU L'ÉCHELLE, DANS LA BIBLIOTHÈQUE.
// Règle approuvée par Grégoire le 22 déc. 2026 : celle des pratiques (#1066, 4 déc.), dont ce banc reprend la forme
// (fiches-notation-retirer-garde-en-bibliotheque-2026-12-04.spec.js).
// Rapport : plans de travail/RAPPORT-2026-12-22-lot-B-ce-qui-reste.md.
// Une grille ou une échelle qui n'existe que dans le trimestre n'a pas d'exemplaire dans la bibliothèque : retirée,
// plus aucun écran ne la montrait. Elle est d'abord copiée dans la bibliothèque (l'écriture de « Garder dans ma
// bibliothèque → »), puis retirée ; la fenêtre la montre dans « Dans ta bibliothèque », avec le geste qui la ramène.
// Jeux d'essai littéraux ; aucun nom de personne.

const FAMILLES = [
    {
        mot: 'grille', Mot: 'La grille', id: 'grille_banc_nee_ici', nom: 'Banc 1160, grille née dans le trimestre',
        cleTrimestre: 'grillesTemplates', cleBibliotheque: 'bibliothequeGrilles',
        objet: { type: 'holistique', criteres: [{ id: 'c1', nom: 'Contenu', ponderation: 100, type: 'holistique' }] },
        retirer: 'retirerGrilleDeBibliotheque', garder: 'garderGrilleDansBibliotheque', importer: 'importerGrillesDansBibliotheque',
        refus: 'La grille n\'a pas pu être copiée dans ta bibliothèque : elle n\'est pas retirée de ce trimestre.'
    },
    {
        mot: 'échelle', Mot: 'L\'échelle', id: 'echelle_banc_nee_ici', nom: 'Banc 1160, échelle née dans le trimestre',
        cleTrimestre: 'echellesTemplates', cleBibliotheque: 'bibliothequeEchelles',
        objet: { niveaux: [{ code: 'I', nom: 'Insuffisant', min: 0, max: 59, valeurCalcul: 50 }, { code: 'M', nom: 'Maîtrisé', min: 60, max: 100, valeurCalcul: 80 }] },
        retirer: 'retirerEchelleDeBibliotheque', garder: 'garderEchelleDansBibliotheque', importer: 'importerEchellesDansBibliotheque',
        refus: 'L\'échelle n\'a pas pu être copiée dans ta bibliothèque : elle n\'est pas retirée de ce trimestre.'
    }
];

async function ouvrir(page, f) {
    await page.goto(indexHtml);
    await attendreApplication(page);
    await page.evaluate((f) => {
        // security-ok : jeu d'essai littéral d'un test, aucune source externe.
        const liste = (db.getSync(cle(f.cleTrimestre), []) || []).slice();
        liste.push(Object.assign({ id: f.id, nom: f.nom, dansBibliotheque: true }, f.objet));
        db.setSync(cle(f.cleTrimestre), liste);
        window.__dits = [];
        const dire = notifications.succes;
        notifications.succes = function (...a) { window.__dits.push(a.join(' ')); return dire.apply(this, a); };
    }, f);
}
const etat = (page, f) => page.evaluate(async (f) => ({
    trimestre: (db.getSync(cle(f.cleTrimestre), []) || []).filter((x) => x.id === f.id).map((x) => x.dansBibliotheque),
    bibliotheque: ((await db.get(f.cleBibliotheque)) || []).filter((x) => x.id === f.id).length
}), f);

for (const f of FAMILLES) {
    test(`${f.mot} sans exemplaire : copiée dans la bibliothèque, puis retirée ; l'écran la montre avec le geste qui la ramène`, async ({ page }) => {
        await ouvrir(page, f);
        expect(await etat(page, f)).toEqual({ trimestre: [true], bibliotheque: 0 });

        await page.evaluate(async (f) => { await window[f.retirer](f.id); }, f);
        // Rien n'est supprimé : elle reste dans le trimestre, retirée de la sélection ; son exemplaire est né.
        expect(await etat(page, f)).toEqual({ trimestre: [false], bibliotheque: 1 });
        expect(await page.evaluate(() => window.__dits)).toEqual([
            `${f.Mot} « ${f.nom} » est retirée de ce trimestre. Elle reste dans ta bibliothèque : « Utiliser dans ce trimestre » la ramène.`
        ]);

        // L'écran : la fenêtre de la bibliothèque la montre, avec le geste qui la ramène.
        const rangee = page.locator('.biblio2-rangee, .biblio2-liste > *').filter({ hasText: f.nom });
        await expect(rangee.first()).toBeVisible();
        await expect(rangee.filter({ hasText: 'Utiliser dans ce trimestre' }).first()).toBeVisible();
    });

    test(`${f.mot} qui a déjà son exemplaire : retirée comme avant, sans seconde copie`, async ({ page }) => {
        await ouvrir(page, f);
        await page.evaluate(async (f) => { await window[f.garder](f.id); }, f);
        expect((await etat(page, f)).bibliotheque).toBe(1);
        await page.evaluate(async (f) => { await window[f.retirer](f.id); }, f);
        expect(await etat(page, f)).toEqual({ trimestre: [false], bibliotheque: 1 });
    });

    test(`${f.mot} : la copie échoue, rien n'est retiré, et l'écran le dit`, async ({ page }) => {
        const natifs = [];   // #678 (1.288) : le refus passe par l'avis rouge de l'application, plus par alert()
        page.on('dialog', async (d) => { natifs.push(d.message()); await d.accept(); });
        await ouvrir(page, f);
        await page.evaluate(async (f) => {
            window[f.importer] = async () => { throw new Error('banc'); };
            await window[f.retirer](f.id);
        }, f);
        expect(await etat(page, f)).toEqual({ trimestre: [true], bibliotheque: 0 });
        await expect(page.locator('.notification-erreur')).toHaveCount(1);
        await expect(page.locator('.notification-erreur')).toContainText(f.refus);
        expect(natifs).toEqual([]);
        expect(await page.evaluate(() => window.__dits)).toEqual([]);
    });

    test(`${f.mot} : une copie qui n'écrit rien, sans erreur, ne laisse pas retirer non plus`, async ({ page }) => {
        const natifs = [];   // #678 (1.288) : le refus passe par l'avis rouge de l'application, plus par alert()
        page.on('dialog', async (d) => { natifs.push(d.message()); await d.accept(); });
        await ouvrir(page, f);
        await page.evaluate(async (f) => {
            window[f.importer] = async () => ({ ajoutees: 0, existantes: 1 });
            await window[f.retirer](f.id);
        }, f);
        expect(await etat(page, f)).toEqual({ trimestre: [true], bibliotheque: 0 });
        await expect(page.locator('.notification-erreur')).toHaveCount(1);
        await expect(page.locator('.notification-erreur')).toContainText(f.refus);
        expect(natifs).toEqual([]);
    });
}
