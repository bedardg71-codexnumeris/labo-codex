import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { enHtml } from '../unit/_helpers/grilles-fictives-dissection.js';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');
// Les captures vont où `CAPTURES_1098` le dit (la nuit du 9 déc. : le dossier du projet) ; sans lui, aucune capture.
const CAPTURES = process.env.CAPTURES_1098 || '';

// #1098 (Grégoire, 9 déc. 2026, 18 h 16) — dans la dissection, une ligne de calcul de la langue est PROPOSÉE comme critère
// algorithmique ; « En faire un critère algorithmique » pose l'étiquette « Calcul de la langue », et la grille créée porte
// un critère algorithmique (le facteur lu). Rien ne se crée sans ce geste. Grille FICTIVE.

const GRILLE = [
    [{ l: [['Thèse', 'critere']] }, { l: [['/ 20', 'ponderation']] }],
    [{ l: [['Thèse claire et nuancée', 'descripteur']] }, { l: [['15-20', 'points']] }],
    [{ l: [['Thèse floue', 'descripteur']] }, { l: [['0-14', 'points']] }],
    [{ cs: 2, l: [['Langue : (erreurs ÷ mots) × 100, sur 10', null]] }],
    [{ cs: 2, l: [['Total : / 30', 'total']] }]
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

test('#1098 · la ligne de la langue est proposée ; acceptée, la grille créée porte un critère algorithmique', async ({ page }) => {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    await page.setViewportSize({ width: 1180, height: 820 });
    await ouvrirConception(page);
    await coller(page, enHtml(GRILLE));
    await expect(page.locator('#dissection-contenu .dissection-morceau')).toHaveCount(8);

    // La proposition est là dès le collage, avant toute étiquette ; rien n'est compris d'elle.
    const prop = page.locator('#dissection-propositions .dissection-proposition');
    await expect(prop).toHaveCount(1);
    await expect(prop).toContainText('sur 10, facteur 100');

    const groupes = { critere: ['Thèse'], ponderation: ['/ 20'], descripteur: ['Thèse claire et nuancée', 'Thèse floue'], points: ['15-20', '0-14'], total: ['Total : / 30'] };
    for (const [type, textes] of Object.entries(groupes)) await etiqueter(page, type, textes);
    await expect(page.locator('#dissection-comprise tbody tr')).toHaveCount(1);
    await expect(prop).toHaveCount(1);
    if (CAPTURES) await page.locator('.dissection-resultat').screenshot({ path: path.join(CAPTURES, '1098-proposition.png') });

    await prop.getByRole('button', { name: 'En faire un critère algorithmique' }).click();
    await expect(prop).toHaveCount(0);
    await expect(page.locator('#dissection-statut')).toContainText('Calcul de la langue');
    await expect(page.locator('#dissection-comprise tbody tr')).toHaveCount(2);
    await expect(page.locator('#dissection-comprise')).toContainText('Critère algorithmique : les erreurs divisées par les mots, facteur 100');
    if (CAPTURES) await page.locator('.dissection-resultat').screenshot({ path: path.join(CAPTURES, '1098-acceptee.png') });

    await page.locator('#dissection-nom-grille').fill('Texte argumentatif (fictif)');
    await page.locator('[data-action="materielDissection.creer"]').click();
    // Par son nom : le trimestre neuf peut recevoir ses grilles de départ pendant le banc (l'ordre n'est pas sûr).
    const g = await page.waitForFunction((nom) => (db.getSync(cle('grillesTemplates'), []) || []).find((x) => x && x.nom === nom) || null,
        'Texte argumentatif (fictif)', { timeout: 10000 }).then((h) => h.jsonValue());
    expect(g.criteres.map((c) => [c.nom, c.type, c.ponderation])).toEqual([['Thèse', 'analytique', 20], ['Langue', 'algorithmique', 10]]);
    expect(g.criteres[1]).toMatchObject({ modeleFormule: 'penalite_normalisee', paramsFormule: { facteurNormalisation: 100 } });
    expect(erreurs).toEqual([]);
});

test('#1098 · « Laisser de côté » pose « À ignorer » ; la grille n’a que son critère', async ({ page }) => {
    await ouvrirConception(page);
    await coller(page, enHtml(GRILLE));
    const prop = page.locator('#dissection-propositions .dissection-proposition');
    await prop.getByRole('button', { name: 'Laisser de côté' }).click();
    await expect(prop).toHaveCount(0);
    await expect(page.locator('#dissection-contenu .dis-t-ignorer')).toHaveCount(1);
    await expect(page.locator('#dissection-statut')).toContainText('À ignorer');
});
