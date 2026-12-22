import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// FERMER LA NOTATION, POINT 12 (4 déc. 2026) — LA FICHE D'UNE PRATIQUE ET LE MODE LECTURE SEULE DE LA DÉMO.
// Rapport : plans de travail/RAPPORT-2026-12-04-fermer-la-notation.md.
//  1. Hors de la démo, le mode lecture seule se retire en rouvrant TOUS les champs (bibliotheque-ui.js) : les champs des
//     jetons « réglés ailleurs » se rouvraient sous la note qui dit qu'ils ne se modifient pas ici. Le verrou se repose.
//  2. Dans la démo, l'exemple est en lecture seule et le bouton « Supprimer » de l'en-tête restait actif. Il se grise,
//     et la suppression est refusée ; une pratique qui n'est pas un exemple garde son bouton.
// Écrit et éprouvé sous Chromium. Jeux d'essai littéraux, aucun nom de personne.

const JETONS_DE_L_ASSISTANT = { activer: false };

/** Sème une pratique dans le trimestre courant. security-ok : jeu d'essai littéral d'un test. */
const semer = (page, pratique) => page.evaluate((p) => {
    const liste = db.getSync(cle('pratiquesConfigurables'), []) || [];
    liste.push(p);
    db.setSync(cle('pratiquesConfigurables'), liste);
}, pratique);

const ouvrirFiche = async (page, id) => {
    await page.evaluate(() => naviguerVers('conception', 'pratiques-notation'));
    await page.evaluate((i) => chargerPratiquePourModif(i), id);
};

const CHAMPS_JETONS = ['mat-jetons-actif', 'mat-jetons-nombre-delai', 'mat-jetons-nombre-reprise', 'mat-delai-duree', 'mat-delai-sur-reprise', 'mat-jeton-ciblee-actif', 'mat-ciblee-plafond'];
const etatDesJetons = (page) => page.evaluate((ids) => ({
    fermes: ids.filter((i) => document.getElementById(i) && document.getElementById(i).disabled),
    radiosFermees: [...document.querySelectorAll('input[name="mat-reprise-originale"]')].every((r) => r.disabled),
    noteVisible: !document.getElementById('mat-jetons-regles-ailleurs').classList.contains('u-hide')
}), CHAMPS_JETONS);

test('hors de la démo : les jetons réglés ailleurs restent inertes dans la fiche ; une pratique sans ce réglage garde ses champs ouverts', async ({ page }) => {
    await page.goto(indexHtml);
    await attendreApplication(page);
    expect(await page.evaluate(() => BibliothequeUI.modeDemoActif())).toBe(false);
    await semer(page, { id: 'pratique_banc_ailleurs', nom: 'Banc — jetons réglés ailleurs', type: 'sommative', configuration: { type: 'sommative', jetons: JETONS_DE_L_ASSISTANT } });
    await semer(page, { id: 'pratique_banc_libre', nom: 'Banc — jetons libres', type: 'sommative', configuration: { type: 'sommative' } });

    await ouvrirFiche(page, 'pratique_banc_ailleurs');
    const ailleurs = await etatDesJetons(page);
    expect(ailleurs.noteVisible).toBe(true);
    expect(ailleurs.fermes).toEqual(CHAMPS_JETONS);
    expect(ailleurs.radiosFermees).toBe(true);
    // Le reste de la fiche n'est pas en lecture seule.
    expect(await page.evaluate(() => document.getElementById('conteneurEditionPratique').classList.contains('demo-readonly'))).toBe(false);
    await expect(page.locator('[data-action="supprimerPratiqueMaterielActive"]')).toBeEnabled();

    await ouvrirFiche(page, 'pratique_banc_libre');
    const libre = await etatDesJetons(page);
    expect(libre.noteVisible).toBe(false);
    expect(libre.fermes).toEqual([]);
    expect(libre.radiosFermees).toBe(false);
});

test('dans la démo : « Supprimer » est grisé sur l\'exemple et la suppression est refusée ; une pratique à soi garde son bouton', async ({ page }) => {
    page.on('dialog', async (d) => { await d.accept(); });
    await page.goto(indexHtml);
    await page.waitForFunction(() => window.dbReady === true && window.demarrageTermine === true && typeof window.activerModeDemo === 'function', null, { timeout: 20000 });
    await page.evaluate(async () => { await window.activerModeDemo(); });
    await page.waitForFunction(() => typeof window.obtenirIdPratiqueActive === 'function' && !!window.obtenirIdPratiqueActive(), null, { timeout: 20000 });
    const exemple = await page.evaluate(() => {
        const p = (db.getSync(cle('pratiquesConfigurables'), []) || []).find((x) => BibliothequeUI.estPratiqueDeDemo(x));
        return p && p.id;
    });
    expect(exemple).toBeTruthy();
    await semer(page, { id: 'pratique_banc_a_soi', nom: 'Banc — pratique à soi', type: 'sommative', configuration: { type: 'sommative' } });
    const compte = () => page.evaluate(() => (db.getSync(cle('pratiquesConfigurables'), []) || []).map((p) => p.id));
    const avant = await compte();

    await ouvrirFiche(page, exemple);
    const bouton = page.locator('[data-action="supprimerPratiqueMaterielActive"]');
    await expect(bouton).toBeDisabled();
    await expect(bouton).toHaveAttribute('title', 'Un exemple fourni par Luciole ne se supprime pas.');
    await expect(page.locator('[data-action="dupliquerPratiqueMaterielActive"]')).toBeEnabled();
    // Un appel venu d'ailleurs que le bouton : refusé aussi. Les questions (codex, confirmation) sont acceptées d'office.
    await page.evaluate(async (i) => { await window.supprimerPratiqueMateriel(i); }, exemple);
    expect(await compte()).toEqual(avant);

    await ouvrirFiche(page, 'pratique_banc_a_soi');
    await expect(bouton).toBeEnabled();
    expect(await bouton.getAttribute('title')).toBeNull();
});

/* BREAK-TESTS (5 déc. 2026, js/pratiques-gestion.js ; source restaurée après chacun) :
 *   1. `verrouillerJetonsReglesAilleursMat(pratique, pratiqueDeDemo)` retiré de `chargerPratiquePourModif`
 *      → rouge : « hors de la démo » (les six champs des jetons sont ouverts sous la note).
 *   2. `verrouillerSupprimerDeDemoMat(pratiqueDeDemo)` retiré → rouge : « dans la démo » (bouton actif).
 *   3. la garde de `supprimerPratiqueMateriel` retirée → rouge : « dans la démo » (l'exemple est supprimé).
 */
