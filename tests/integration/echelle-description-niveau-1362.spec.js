import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// #1362 (22 déc. 2026) — LA DESCRIPTION D'UN NIVEAU, DANS UN VRAI NAVIGATEUR.
// Vécu par Grégoire le 21 déc. : une échelle importée garde la description de ses niveaux,
// mais le formulaire ne la montrait pas. Ce spec prouve que le champ est visible, rempli,
// qu'il tient dans la carte du niveau, et qu'un changement s'enregistre par le délégué de
// `data-on-change` (un <textarea>, pas un <input>), sans toucher aux autres niveaux.
//
// ⛔ Aucun `waitForTimeout` : on attend la base.

const SEMER = `async () => {
    db.setSync('trimestres', [{ id: 'a2026', nom: 'Automne 2026', annee: 2026, session: 'A', actif: true }]);
    db.setSync('trimestreActif', 'a2026');
    // security-ok: fixtures littérales écrites par le spec, aucune source externe.
    await db.set(cle('echellesTemplates'), [{ id: 'ECH_D', nom: 'Échelle D', dansBibliotheque: true, niveaux: [
        { code: 'I', nom: 'Insuffisant', min: 0, max: 59, valeurCalcul: 40, couleur: '#c62828', description: 'Tu nommes une idée, sans la relier au texte.' },
        { code: 'D', nom: 'En développement', min: 60, max: 74, valeurCalcul: 67, couleur: '#e65100', description: 'Tu relies quelques idées au texte.' },
        { code: 'M', nom: 'Maîtrisé', min: 75, max: 100, valeurCalcul: 88, couleur: '#2e7d32' }
    ] }]);
    window.afficherSection('conception');
    await window.chargerEchellePourModif('ECH_D');
    ['conteneurEditionEchelle', 'conception-echelle-performance', 'section-conception'].forEach((id) => {
        const n = document.getElementById(id);
        if (n) { n.classList.remove('u-hide'); n.style.display = 'block'; }
    });
}`;

const descriptionsEnBase = (page) => page.evaluate(async () => ((await db.get(cle('echellesTemplates'))) || []).find((e) => e.id === 'ECH_D').niveaux.map((n) => n.description));
const champs = (page) => page.locator('#tableauNiveauxEchelle textarea[data-champ="description"]');

test('#1362 · la description de chaque niveau est visible, modifiable, et s\'enregistre', async ({ page }) => {
    await page.goto(indexHtml);
    await page.waitForLoadState('domcontentloaded');
    await page.waitForFunction(() => window.dbReady === true && window.demarrageTermine === true, null, { timeout: 20000 });
    await page.evaluate(eval(SEMER));

    // 1 — un champ par niveau, rempli de ce que l'échelle importée portait.
    await expect(champs(page)).toHaveCount(3);
    await expect(champs(page).nth(0)).toHaveValue('Tu nommes une idée, sans la relier au texte.');
    await expect(champs(page).nth(2)).toHaveValue('');
    await expect(champs(page).nth(0)).toHaveAttribute('maxlength', '500');

    // 2 — le champ tient dans la carte de son niveau, sans passer sous le coin d'outils.
    const mesure = await page.locator('#tableauNiveauxEchelle .item-liste').first().evaluate((carte) => {
        const c = carte.getBoundingClientRect();
        const t = carte.querySelector('textarea[data-champ="description"]').getBoundingClientRect();
        return { dedans: t.left >= c.left && t.right <= c.right && t.bottom <= c.bottom, largeur: Math.round(t.width), hauteur: Math.round(t.height) };
    });
    expect(mesure.dedans).toBe(true);
    expect(mesure.largeur).toBeGreaterThan(300);
    expect(mesure.hauteur).toBeGreaterThanOrEqual(44);

    // 3 — corriger la troisième : la base suit, les deux autres ne bougent pas.
    await champs(page).nth(2).fill('Tu relies tes idées entre elles et au texte.');
    await champs(page).nth(2).dispatchEvent('change');
    await expect.poll(() => descriptionsEnBase(page)).toEqual([
        'Tu nommes une idée, sans la relier au texte.',
        'Tu relies quelques idées au texte.',
        'Tu relies tes idées entre elles et au texte.'
    ]);
    await expect(champs(page).nth(2)).toHaveValue('Tu relies tes idées entre elles et au texte.');

    if (process.env.CAPTURE_1362) await page.locator('#tableauNiveauxEchelle').screenshot({ path: process.env.CAPTURE_1362 });
});
