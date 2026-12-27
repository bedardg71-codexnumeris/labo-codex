import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// #465 (lot A de la 1.300, 24 déc. 2026) — UNE VARIANTE DÉRIVÉE PUIS RETOUCHÉE CALCULE COMME ELLE EST RÉGLÉE.
// Dans la vraie page : « Dériver une variante » (`deriverMaquette`, le geste du Labo › Exploration des pratiques) écrit
// une copie qui porte un instantané résolu (`.config`). La fiche n'écrit que `configuration.*` : avant ce lot, la cible
// retirée dans la fiche restait exigée par le moteur (80 plafonné à 59). Pratique et jugement FICTIFS.
// BREAK-TEST (24 déc. 2026, Chromium) : `_champEcrit(pratiqueData, 'objectifs')` remis dans l'ordre d'avant
// (`config.objectifs` d'abord) dans `construireConfigComplete` → ROUGE (« la note suit la fiche » : 59 au lieu de 80).

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');
const DA = '1000001';
const PRATIQUE = {
    id: 'P_DEN_465', nom: 'DEN 465', type: 'denotation', pratiques: ['DEN'], dansBibliotheque: true, auteur: 'Banc',
    calcul_note: { methode: 'jugement_global' },
    configuration: { type: 'denotation', modeDEN: 'eliminee', objectifs: [{ id: 'cible_lire', nom: 'Lire' }, { id: 'cible_ecrire', nom: 'Écrire' }],
        suggestion: { methode: 'mode' }, echelleId: null, grilleId: null }
};

test('une variante dérivée dont on retire une cible dans la fiche : le moteur ne l\'exige plus', async ({ page }) => {
    await page.setViewportSize({ width: 1180, height: 820 });
    page.on('dialog', (d) => d.accept());
    await page.goto(indexHtml); await page.waitForFunction(() => window.demarrageTermine === true);
    await page.waitForFunction(() => typeof window.chargerPratiquePourModif === 'function' && !!window.EditeurCibles && typeof window.deriverMaquette === 'function', null, { timeout: 15000 });
    await page.evaluate(({ PRATIQUE }) => {
        window.db.setSync(window.cle('pratiquesConfigurables'), [PRATIQUE]);
        window.Codex.proposerAvantSuppression = async () => true;
    }, { PRATIQUE });

    // Le geste réel de la dérivation.
    const idVariante = await page.evaluate(() => window.deriverMaquette('P_DEN_465'));
    expect(idVariante).toBeTruthy();
    const variante = () => page.evaluate((id) => window.db.getSync(window.cle('pratiquesConfigurables'), []).find(p => p.id === id), idVariante);
    expect((await variante()).config.objectifs.map(c => c.id), 'la variante porte un instantané').toEqual(['cible_lire', 'cible_ecrire']);

    // Un jugement fictif sur la variante : 80, seule « Lire » cochée.
    await page.evaluate(({ id, DA }) => window.db.setSync(window.cle('jugementsDenotation'),
        { [id]: { [DA]: { ciblesAtteintes: { cible_lire: true }, noteFinale: 80, justification: 'banc', date: '2026-09-01' } } }), { id: idVariante, DA });
    const performance = () => page.evaluate(({ id, DA }) => { const p = window.obtenirPratiqueParId(id); return p ? p.calculerPerformance(DA) : 'aucune instance'; }, { id: idVariante, DA });
    expect(await performance(), 'deux cibles exigées, une cochée : plafonnée').toBeCloseTo(0.59, 5);

    // La fiche : retirer « Écrire » (vrai clic).
    await page.evaluate(() => { window.afficherSection('conception'); window.afficherSousSection('conception-pratiques-notation'); });
    // L'arrivée dans la page (100 ms après, js/navigation.js) remet l'accueil : le menu des pratiques dessiné dit qu'elle est passée (#1350).
    await expect(page.locator('#selectionPratiques > *').first()).toBeAttached();
    await page.evaluate((id) => window.chargerPratiquePourModif(id), idVariante);
    const liste = page.locator('#mat-den-cibles');
    await expect(liste.locator('.editeur-cibles-ligne')).toHaveCount(2);
    await liste.locator('.editeur-cibles-ligne').nth(1).locator('[data-action="EditeurCibles.retirer"]').click();
    await expect.poll(async () => (await variante()).configuration.objectifs.map(c => c.id)).toEqual(['cible_lire']);
    // L'instantané n'est pas réécrit (aucun écran ne l'édite) ; le moteur lit ce que la fiche a écrit.
    expect((await variante()).config.objectifs.length).toBe(2);
    expect(await performance(), 'la note suit la fiche').toBeCloseTo(0.8, 5);
});
