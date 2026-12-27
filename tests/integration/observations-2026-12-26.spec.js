import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// OBSERVATIONS DE GRÉGOIRE SUR LA 1.298.0 (26 déc. 2026), toutes antérieures à cette version :
//  1. les titres des blocs de la carte d'alignement étaient tous en gras (600 demandé, rendu en 700 : la police Luciole
//     n'a que 400 et 700) ;
//  2. le texte des pastilles en capitales (« ÉVALUÉ ») montait jusqu'au bord, l'accent sortait du fond ;
//  3. le Tableau de notation de la démo disait « Ni tes productions ni ta pratique n'ont d'échelle… » ;
//  4. dans la barre de l'Alignement, à 1180 px, le menu de la carte passait sous « Actions ».
// Élèves fictifs de la démo.

async function ouvrirLaDemo(page) {
    await page.goto(indexHtml);
    await attendreApplication(page);
    await page.evaluate(async () => { await window.activerModeDemo(); await window.db.flush(); });
    await expect(page.locator('#bandeau-demo')).toBeVisible();
}

async function ouvrir(page, section, sousSection) {
    await page.evaluate(([s, ss]) => { window.afficherSection(s); window.afficherSousSection(ss); }, [section, sousSection]);
    await expect(page.locator('#' + sousSection)).toBeVisible();
}

test('démo : le Tableau de notation du groupe hybride a ses cases, et aucun repère « Échelle : » vide', async ({ page }) => {
    await ouvrirLaDemo(page);
    await ouvrir(page, 'evaluations', 'evaluations-tableau');
    const hote = page.locator('#tableau-notation-hote');
    await expect(hote).toContainText('Hybride (démo)');
    await expect(hote).not.toContainText('aucun niveau ne peut être saisi');
    // Dix élèves, dix productions évaluées : cent cases, dont au moins une porte un niveau de chaque échelle du pack.
    const lu = await hote.evaluate((h) => ({
        rangees: h.querySelectorAll('tbody tr').length,
        niveaux: Array.from(h.querySelectorAll('tbody button')).map((b) => (b.textContent || '').trim()).filter((t) => /^[IDME]$/.test(t)).length,
        reperes: Array.from(h.querySelectorAll('.tn-repere-titre')).map((e) => e.textContent.trim())
    }));
    expect(lu.rangees).toBe(10);
    expect(lu.niveaux).toBeGreaterThan(80);
    expect(lu.reperes).not.toContain('Échelle :');
});

test('carte d\'alignement : le titre d\'un bloc est en maigre, son type reste en gras', async ({ page }) => {
    await ouvrirLaDemo(page);
    await ouvrir(page, 'conception', 'conception-carte');
    const titre = page.locator('.planif-noeud-titre').first();
    await expect(titre).toBeAttached();
    const graisses = await page.evaluate(() => Array.from(new Set(Array.from(document.querySelectorAll('.planif-noeud-titre')).map((e) => getComputedStyle(e).fontWeight))));
    expect(graisses).toEqual(['400']);
    const type = await page.evaluate(() => { const e = document.querySelector('.planif-noeud-type, .planif-noeud-type-select'); return e ? Number(getComputedStyle(e).fontWeight) : null; });
    expect(type).toBeGreaterThanOrEqual(600);
});

test('pastille de statut : un bloc en ligne, les capitales au centre (3 px de plus en haut qu\'en bas)', async ({ page }) => {
    await ouvrirLaDemo(page);
    await ouvrir(page, 'evaluations', 'evaluations-liste');
    const pastille = page.locator('#evaluations-liste .travaux-badge-pill.evalue').first();
    await expect(pastille).toBeVisible();
    const m = await pastille.evaluate((e) => {
        const c = getComputedStyle(e);
        return { display: c.display, interligne: parseFloat(c.lineHeight), taille: parseFloat(c.fontSize), haut: parseFloat(c.paddingTop), bas: parseFloat(c.paddingBottom), hauteur: e.getBoundingClientRect().height };
    });
    expect(m.display).toBe('inline-block');
    expect(m.interligne).toBeCloseTo(m.taille, 1);
    expect(m.haut - m.bas).toBe(3);
    expect(m.hauteur).toBeCloseTo(m.taille + m.haut + m.bas, 0);
});

// La barre : le menu de la carte tient dans sa bande, et rien ne le recouvre. Au doigt (icônes de 44 px) et à la souris.
for (const doigt of [true, false]) {
    test.describe('barre de l\'Alignement, ' + (doigt ? 'au doigt' : 'à la souris'), () => {
        test.use({ hasTouch: doigt });
        for (const largeur of [1024, 1180, 1219, 1220, 1279, 1280, 1366]) {
            test('à ' + largeur + ' px, le menu de la carte reste dans sa bande, « Actions » à sa droite', async ({ page }) => {
                await page.setViewportSize({ width: largeur, height: 820 });
                await ouvrirLaDemo(page);
                await ouvrir(page, 'conception', 'conception-carte');
                const g = await page.evaluate(() => {
                    const r = (s) => document.querySelector(s).getBoundingClientRect();
                    const barre = document.querySelector('.planif-header-toolbar');
                    return { bande: r('.planif-couple-selection'), menu: r('#planif-liste-cartes'), actions: r('#planif-btn-actions'),
                        droite: r('.planif-toolbar-droite'), gauche: r('#planif-selecteur-cartes'), barre: barre.getBoundingClientRect(),
                        deborde: barre.scrollWidth > barre.clientWidth, grossier: matchMedia('(pointer: coarse)').matches };
                });
                expect(g.grossier).toBe(doigt);
                expect(g.menu.width).toBeGreaterThanOrEqual(150);
                expect(g.menu.right).toBeLessThanOrEqual(g.bande.right);
                expect(g.actions.left).toBeGreaterThanOrEqual(g.bande.right);
                expect(g.deborde).toBe(false);
                expect(g.droite.right).toBeLessThanOrEqual(g.barre.right + 0.5);
                // Les deux groupes ne se touchent pas : côte à côte, ou la rangée de droite dessous.
                const coteACote = g.droite.left >= g.gauche.right;
                const dessous = g.droite.top >= g.gauche.bottom - 12;   // la bande dépasse de 6 px ses voisins, en haut et en bas
                expect(coteACote || dessous).toBe(true);
                // Une seule rangée à partir de 1280 px au doigt, de 1220 px à la souris ; à 1180 px, la rangée de droite descend.
                // Entre les deux, c'est le nom de la carte qui décide (la rangée reste unique s'il est assez court).
                if (largeur >= (doigt ? 1280 : 1220)) { expect(coteACote).toBe(true); expect(g.barre.height).toBeLessThanOrEqual(60); }
                if (largeur <= 1180) expect(dessous).toBe(true);
            });
        }
    });
}
