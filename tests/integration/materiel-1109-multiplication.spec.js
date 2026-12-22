import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { enHtml } from '../unit/_helpers/grilles-fictives-dissection.js';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');
const CAPTURES = process.env.CAPTURES_1098 || '';

// #1109 (Grégoire, 10 déc. 2026, 7 h 32) — « 23 points X 2 = / 46 » : la pondération 46, et les points des niveaux doublés
// dans la grille créée (18-23 → 36-46). Grille FICTIVE.

const GRILLE = [
    [{ l: [['', null]] }, { l: [['Bien', 'niveau']] }, { l: [['Faible', 'niveau']] }],
    [{ l: [['Rédaction', 'critere'], ['23 points X 2 = / 46', 'ponderation']] }, { l: [['Rédige clairement', 'descripteur'], ['12-23', 'points']] }, { l: [['Rédige avec peine', 'descripteur'], ['0-11', 'points']] }]
];

async function ouvrirConception(page) {
    await page.goto(indexHtml);
    await page.waitForLoadState('domcontentloaded');
    await page.waitForFunction(() => window.dbReady === true && window.demarrageTermine === true, null, { timeout: 20000 });
    await page.evaluate(() => {
        db.setSync('trimestres', [{ id: 'a2032', nom: 'Automne 2032', actif: true }]);
        db.setSync('trimestreActif', 'a2032');
        db.setSync('backupNePlusRappeler', 'true');
    });
    await page.reload();
    await page.waitForLoadState('domcontentloaded');
    await page.waitForFunction(() => window.dbReady === true && window.demarrageTermine === true, null, { timeout: 20000 });
    await page.waitForFunction(() => !!db.getSync('migration_pratiqueId_to_configurable_id_done', false)
        && document.getElementById('materiel-zone-collage')?.dataset.materielBranche === '1', null, { timeout: 20000 });
    await page.evaluate(() => window.afficherSection('conception'));
    await expect(page.locator('#conception-materiel')).toBeVisible();
}

async function coller(page, html) {
    await page.evaluate((h) => {
        const zone = document.getElementById('materiel-zone-collage');
        const ev = new Event('paste', { bubbles: true, cancelable: true });
        Object.defineProperty(ev, 'clipboardData', { value: { getData: (k) => (k === 'text/html' ? h : '') } });
        zone.dispatchEvent(ev);
    }, html);
}

/** Une étiquette en main, puis un toucher de souris sur chaque morceau nommé. */
async function etiqueter(page, type, textes) {
    await page.locator(`#dissection-palette [data-param="${type}"]`).click();
    for (const t of textes) {
        await page.evaluate((tx) => {
            const b = [...document.querySelectorAll('#dissection-contenu .dissection-morceau')].find((x) => x.textContent === tx);
            b.scrollIntoView({ block: 'center' });
            const r = b.getBoundingClientRect();
            const o = { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'mouse', isPrimary: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 };
            b.dispatchEvent(new PointerEvent('pointerdown', o));
            b.dispatchEvent(new PointerEvent('pointerup', o));
        }, t);
    }
    await page.locator('#dissection-terminer').click();
}

test('#1109 · la partie « × 2 » : pondération 46, tranches doublées dans la grille créée', async ({ page }) => {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    await page.setViewportSize({ width: 1180, height: 820 });
    await ouvrirConception(page);
    await coller(page, enHtml(GRILLE));
    const groupes = { niveau: ['Bien', 'Faible'], critere: ['Rédaction'], ponderation: ['23 points X 2 = / 46'],
        descripteur: ['Rédige clairement', 'Rédige avec peine'], points: ['12-23', '0-11'] };
    for (const [type, textes] of Object.entries(groupes)) await etiqueter(page, type, textes);
    await expect(page.locator('#dissection-comprise')).toContainText('(points des réponses × 2)');
    await expect(page.locator('#dissection-comprise')).toContainText('24 à 46');
    if (CAPTURES) await page.locator('.dissection-resultat').screenshot({ path: path.join(CAPTURES, '1109-tranches-doublees.png') });
    await page.locator('#dissection-nom-grille').fill('Rédaction (fictive)');
    await page.locator('[data-action="materielDissection.creer"]').click();
    // Par son nom : le trimestre neuf peut recevoir ses grilles de départ pendant le banc (l'ordre n'est pas sûr).
    const g = await page.waitForFunction((nom) => (db.getSync(cle('grillesTemplates'), []) || []).find((x) => x && x.nom === nom) || null,
        'Rédaction (fictive)', { timeout: 10000 }).then((h) => h.jsonValue());
    expect(g.criteres[0].ponderation).toBe(46);
    expect(g.criteres[0].bareme.map((t) => [t.pointsMin, t.pointsMax])).toEqual([[24, 46], [0, 22]]);
    expect(erreurs).toEqual([]);
});
