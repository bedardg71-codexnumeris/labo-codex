import { test, expect } from '@playwright/test';
import { ouvrirEspaceVide, enDemo } from './harness/deux-temps-de-banc.js';

// =======================================================================
// #1290 — « ARTEFACT 1 » DE LA DÉMO : LES MENUS « ÉCHELLE » ET « CARTOUCHE » GRIS, « GRILLE » OUVERT
// =======================================================================
// Vécu par Grégoire le 18 nov. 2026 (aperçu n° 31, Chrome sur l'iPad) : dans la production « Artefact 1 » de la démo,
// « Échelle de performance » et « Cartouche de rétroaction » sont gris et ne s'ouvrent pas ; « Grille de critères
// d'évaluation » s'ouvre.
// Mesuré le 10 déc. 2026 sous Chromium, sur la 1.270 : ouverte par le menu de la sélection (`chargerProductionPourModif`),
// la production de la démo est un EXEMPLE en lecture seule (`BibliothequeUI.appliquerModeLectureSeuleDemo`, Phase 4.B) :
// les TROIS menus sont gris, avec le bandeau « Exemple fourni par Luciole (lecture seule) » et « Dupliquer pour créer ma
// production ». L'écart vécu (la grille seule ouverte) n'est pas reproduit ; `gererChangementTypeProduction` rouvre la
// grille (et non les deux autres) s'il joue APRÈS la lecture seule : c'est la seule voie lue au code qui donne ce
// mélange, et aucun geste de l'utilisateur ne l'atteint (le menu « Type » est lui-même gris).
// Ce banc tient la cohérence : les trois menus dans le même état, le bandeau qui dit pourquoi. Que les exemples de la
// démo restent en lecture seule DANS la démo est une question à Grégoire, pas à ce banc.
// Jugé sous Chromium dans le conteneur ; Safari et l'iPad restent dus.

test('« Artefact 1 » de la démo : grille, échelle et cartouche dans le même état, et le bandeau dit pourquoi', async ({ page }) => {
    test.setTimeout(120000);
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    await ouvrirEspaceVide(page);
    await page.evaluate(() => activerModeDemo());
    await expect.poll(() => enDemo(page)).toBe(true);
    await page.evaluate(() => naviguerVers('conception', 'productions'));
    const id = await page.evaluate(() => (db.getSync(cle('productions'), []) || []).find((p) => p.titre === 'Artefact 1').id);
    await page.evaluate((x) => chargerProductionPourModif(x), id);
    const etats = await page.evaluate(() => ['productionGrille', 'productionEchelle', 'productionCartouche']
        .map((x) => document.getElementById(x).disabled));
    expect(etats, 'les trois menus dans le même état').toEqual([true, true, true]);
    await expect(page.locator('#formulaireProduction .bandeau-demo-readonly')).toBeVisible();
    await expect(page.locator('#formulaireProduction .bandeau-demo-readonly-btn')).toHaveText('Dupliquer pour créer ma production');
    // Les menus ont de quoi s'ouvrir : l'échelle et les cartouches de la démo y sont offertes.
    const nombres = await page.evaluate(() => ['productionEchelle', 'productionCartouche'].map((x) => document.getElementById(x).options.length));
    expect(nombres[0]).toBeGreaterThan(1);
    expect(nombres[1]).toBeGreaterThan(1);
    expect(erreurs).toEqual([]);
});
