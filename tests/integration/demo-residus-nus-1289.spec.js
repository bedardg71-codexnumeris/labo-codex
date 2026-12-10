import { test, expect } from '@playwright/test';
import { ouvrirEspaceVide, enDemo } from './harness/deux-temps-de-banc.js';
import { attendreApplication } from './harness/attendre-application.js';

// =======================================================================
// #1289 — UNE GRILLE COMPOSÉE SANS TRIMESTRE DISPARAÎT AU RECHARGEMENT DANS LA DÉMO
// =======================================================================
// Vécu par Grégoire le 18 nov. 2026 (aperçu n° 31, Chrome sur l'iPad) : un espace sans aucun trimestre, l'entrée dans la
// démo, puis une grille composée à la main et une échelle ne sont plus là après un rechargement.
// Mesuré le 10 déc. 2026 sous Chromium : sans trimestre, une grille s'écrit sous la clé nue `grillesTemplates`. Au
// rechargement dans la démo, `migrerVersMultiTrimestres` voit le résidu nu `calendrierComplet` et appelle
// `forcerMigration('demo')` : chaque résidu nu est « copié seulement si la cible est vide, purgé dans tous les cas » ; les
// clés de la démo sont pleines, la grille est purgée sans copie. Correctif (js/trimestres.js) : ni `forcerMigration` ni
// `migrerResidusClesNues` ne visent le trimestre de la démo ; les résidus attendent un trimestre réel.
// ⚠ Inférence : le cas vécu n'a pas été rejoué tel quel (on ne sait pas si la grille a été composée avant ou dans la
// démo). Composée DANS la démo, elle s'écrit sous `demo_grillesTemplates` et survit au rechargement (mesuré, deuxième essai).
// Break-test (10 déc. 2026) : le correctif retiré, le premier essai rougit (la grille n'est plus nulle part).
// Jugé sous Chromium dans le conteneur ; Safari reste dû au Mac.

async function rechargerDansLaDemo(page) {
    await page.evaluate(() => db.flush());   // les écritures différées posées, sans délai fixe
    await page.reload();
    await attendreApplication(page);
    expect(await enDemo(page)).toBe(true);
}

const ids = (page, c) => page.evaluate(async (k) => ((await db.get(k)) || []).map((x) => x.id), c);

test('une grille composée sans trimestre survit au rechargement dans la démo, et reste à la personne', async ({ page }) => {
    test.setTimeout(120000);
    await ouvrirEspaceVide(page);
    expect(await page.evaluate(() => cle('grillesTemplates'))).toBe('grillesTemplates');
    await page.evaluate(() => db.modifier(cle('grillesTemplates'), (l) => (l || []).concat([{ id: 'G_AVANT', nom: 'Grille fictive', criteres: [] }]), []));
    await page.evaluate(() => activerModeDemo());
    await expect.poll(() => enDemo(page)).toBe(true);
    await rechargerDansLaDemo(page);
    expect(await ids(page, 'grillesTemplates'), 'la grille reste sous la clé nue, à la personne').toEqual(['G_AVANT']);
    expect(await ids(page, 'demo_grillesTemplates'), 'elle n\'entre pas dans la démo').not.toContain('G_AVANT');
    await page.evaluate(() => desactiverModeDemo());
    await expect.poll(() => enDemo(page)).toBe(false);
    expect(await page.evaluate(() => (db.getSync(cle('grillesTemplates'), []) || []).map((x) => x.id))).toContain('G_AVANT');
});

test('une grille et une échelle composées dans la démo survivent au rechargement', async ({ page }) => {
    test.setTimeout(120000);
    await ouvrirEspaceVide(page);
    await page.evaluate(() => activerModeDemo());
    await expect.poll(() => enDemo(page)).toBe(true);
    await page.evaluate(async () => {
        await db.modifier(cle('grillesTemplates'), (l) => (l || []).concat([{ id: 'G_DANS', nom: 'Grille fictive', criteres: [] }]), []);
        await db.modifier(cle('echellesTemplates'), (l) => (l || []).concat([{ id: 'E_DANS', nom: 'IDME et niv 0 (copie)', niveaux: [] }]), []);
    });
    await rechargerDansLaDemo(page);
    expect(await ids(page, 'demo_grillesTemplates')).toContain('G_DANS');
    expect(await ids(page, 'demo_echellesTemplates')).toContain('E_DANS');
});
