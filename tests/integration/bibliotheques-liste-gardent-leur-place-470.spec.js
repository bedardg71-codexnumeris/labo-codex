import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// #470, CT-18 (1.305, lot D du ménage, 27 déc. 2026) — APRÈS UN GESTE, UNE BIBLIOTHÈQUE RESTE OÙ ELLE ÉTAIT.
//
// Les trois bibliothèques à une seule liste (trimestres, groupes-cours, cours) se ferment et se redessinent
// après chaque geste. Le reproche de CT-18 : on se retrouvait en haut de la liste, le groupe du bas refermé.
// Ce banc MESURE, pour chacune des trois : le défilement, le groupe replié du bas resté ouvert, et, pour les
// cours, l'aperçu d'une rangée resté déplié.
//
// CE QUE LA MESURE A DIT (Chromium, 27 déc. 2026) : sur la 1.304.0, les trois essais sont VERTS. Depuis #1159 (lot 6,
// 25 oct. 2026), ces trois fenêtres passent par `BibliothequeUI.creerFenetreListe`, et `BibliothequeUI.fermerModal`
// retient le défilement, les aperçus et les replis d'une fenêtre que le code ferme pour la redessiner. Le lot D n'a
// donc rien eu à corriger ici ; ce banc garde ce qui tient.
//
// BREAK-TEST (27 déc. 2026) : la ligne de `fermerModal` qui retient l'état neutralisée, les trois essais rougissent
// (« le groupe du bas reste ouvert »).
//
// Toutes les données sont fictives (trimestres 2030 à 2044, cours « FIC-… »).

const ETROIT = { width: 820, height: 460 };   // bas, pour que la liste défile avec une douzaine de rangées

async function ouvrirEspaceVide(page) {
    page.setDefaultTimeout(15000);
    await page.setViewportSize(ETROIT);
    await page.goto(indexHtml);
    await page.waitForLoadState('domcontentloaded');
    await attendreApplication(page);
    await page.evaluate(async () => {
        localStorage.clear();
        if (window.db && db.memoryCache) db.memoryCache.clear();
        await new Promise((res) => {
            const req = indexedDB.deleteDatabase('LaboCodexDB');
            req.onsuccess = req.onerror = req.onblocked = () => res();
            setTimeout(res, 1500);
        });
    });
    await page.reload();
    await page.waitForLoadState('domcontentloaded');
    await attendreApplication(page);
    await page.evaluate(() => { window.uiDialogues.confirmerAction = async () => true; });
}

/**
 * Ouvre le groupe replié du bas, amène le bouton du geste à l'écran (le navigateur d'essai défilerait de
 * lui-même vers lui au moment de cliquer), et rend le défilement lu JUSTE AVANT le geste.
 */
async function seMettreDevant(page, sel, bouton) {
    const fenetre = page.locator(sel + ' .biblio2-fenetre');
    await expect(fenetre).toBeVisible();
    await page.locator(sel + ' details[data-repli="repli"] > summary').click();
    await expect(page.locator(sel + ' details[data-repli="repli"]')).toHaveAttribute('open', '');
    await bouton.scrollIntoViewIfNeeded();
    const pose = await fenetre.evaluate((f) => f.scrollTop);
    expect(pose, 'la liste défile : sans défilement, le banc ne mesurerait rien').toBeGreaterThan(60);
    return pose;
}

async function verifierPlace(page, sel, defilementAvant) {
    const fenetre = page.locator(sel + ' .biblio2-fenetre');
    await expect(fenetre).toBeVisible();
    await expect(page.locator(sel + ' details[data-repli="repli"]'), 'le groupe du bas reste ouvert').toHaveAttribute('open', '');
    const apres = await fenetre.evaluate((f) => f.scrollTop);
    expect(Math.abs(apres - defilementAvant), 'le défilement est rendu (avant ' + defilementAvant + ', après ' + apres + ')').toBeLessThanOrEqual(2);
}

test.describe('#470 — après un geste, une bibliothèque à une liste reste où elle était', () => {
    test('trimestres : « Rouvrir » un trimestre clos', async ({ page }) => {
        await ouvrirEspaceVide(page);
        await page.evaluate(() => {
            const ouverts = Array.from({ length: 9 }, (_, i) => ({ id: 'a203' + i, nom: 'Automne 203' + i + ' fictif', actif: i === 0 }));
            const clos = Array.from({ length: 5 }, (_, i) => ({ id: 'h204' + i, nom: 'Hiver 204' + i + ' fictif', archive: true }));
            db.setSync('trimestres', ouverts.concat(clos));
            db.setSync('trimestreActif', 'a2030');
            ouvrirBibliothequeTrimestreV2();
        });
        const sel = '#modalBibliothequeTrimestres';
        const bouton = page.locator(sel + ' [data-action="confirmerDesarchivage"][data-param="h2042"]');
        const avant = await seMettreDevant(page, sel, bouton);
        await bouton.click();
        await expect(page.locator(sel + ' [data-action="confirmerDesarchivage"][data-param="h2042"]')).toHaveCount(0);
        await verifierPlace(page, sel, avant);
        await expect(page.locator(sel + ' details[data-repli="repli"] .biblio2-compte')).toHaveText('(4)');
    });

    test('groupes-cours : « Remettre dans le menu » un groupe mis de côté', async ({ page }) => {
        await ouvrirEspaceVide(page);
        await page.evaluate(() => {
            db.setSync('trimestres', [{ id: 'a2031', nom: 'Automne 2031 fictif', actif: true }]);
            db.setSync('trimestreActif', 'a2031');
            db.setSync('cours', [{ id: 'COURS_FIC', codeCours: 'FIC-101', nomCours: 'Cours fictif', dansBibliotheque: true }]);
            const gc = Array.from({ length: 14 }, (_, i) => ({ id: 'GC_FIC_' + i, coursId: 'COURS_FIC', groupeNum: '000' + String(10 + i), dansSidebar: i < 9 }));
            db.setSync(cle('groupesCours'), gc);
            ouvrirModalBibliothequeGroupeCours();
        });
        const sel = '#modalBibliothequeGroupeCours';
        const bouton = page.locator(sel + ' [data-action="afficherGroupeCoursDepuisBibliotheque"][data-param="GC_FIC_11"]');
        const avant = await seMettreDevant(page, sel, bouton);
        await bouton.click();
        await expect(page.locator(sel + ' [data-action="afficherGroupeCoursDepuisBibliotheque"][data-param="GC_FIC_11"]')).toHaveCount(0);
        await verifierPlace(page, sel, avant);
        await expect(page.locator(sel + ' details[data-repli="repli"] .biblio2-compte')).toHaveText('(4)');
    });

    test('cours : « Remettre dans mes cours », un aperçu déplié le reste', async ({ page }) => {
        await ouvrirEspaceVide(page);
        await page.evaluate(async () => {
            const cours = Array.from({ length: 14 }, (_, i) => ({
                id: 'COURS_FIC_' + i, codeCours: 'FIC-' + (100 + i), nomCours: 'Cours fictif ' + (i + 1),
                competence: 'Compétence fictive du cours ' + (i + 1) + '.', dansBibliotheque: i < 9
            }));
            db.setSync('cours', cours);
            await ouvrirModalBibliothequeCours();
        });
        const sel = '#modalBibliothequeCours';
        const nom = page.locator(sel + ' .biblio2-rangee[data-biblio-item-id="COURS_FIC_3"] button.biblio2-rangee-nom');
        await nom.click();
        await expect(nom).toHaveAttribute('aria-expanded', 'true');
        const bouton = page.locator(sel + ' [data-action="ajouterCoursIndividuel"][data-param="COURS_FIC_11"]');
        const avant = await seMettreDevant(page, sel, bouton);
        await bouton.click();
        await expect(page.locator(sel + ' [data-action="ajouterCoursIndividuel"][data-param="COURS_FIC_11"]')).toHaveCount(0);
        await verifierPlace(page, sel, avant);
        await expect(page.locator(sel + ' .biblio2-rangee[data-biblio-item-id="COURS_FIC_3"] button.biblio2-rangee-nom')).toHaveAttribute('aria-expanded', 'true');
    });
});
