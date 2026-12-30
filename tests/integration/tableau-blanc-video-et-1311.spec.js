// @ts-check
/**
 * Assemblage de la 1.313.0 (29 déc. 2026) — ce que la 1.311.0 a ajouté au tableau (le Polygone, les quatre coins d'un
 * texte), sur ce que la 1.313.0 apporte (la vidéo, sa marge, le Pointeur, l'exportation). Les deux lots ont été codés
 * sans se voir : aucun de leurs bancs ne les joue ensemble.
 * Pas éprouvé ici : Safari, l'iPad, le Pencil.
 */
import { test, expect } from '@playwright/test';
import { SCENE, tableauNeuf, poserVideo, allerA, choisirOutil, lesVideos, objets, encre, barre, pointSur } from './harness/tableau-blanc-video.js';

test.beforeEach(async ({ page }) => { page.setDefaultTimeout(15000); });

const ecrits = async (page) => (await objets(page)).filter((o) => o.k !== 'video');
/** Un triangle autour de (fx, fy) de la vidéo, fermé en touchant le premier sommet. */
async function triangle(page, fx, fy) {
    const sommets = [[fx, fy], [fx + 0.3, fy], [fx + 0.15, fy + 0.4], [fx, fy]];
    for (const [x, y] of sommets) await page.mouse.click(...(await pointSur(page, x, y)));
}

test('⭐ un polygone tracé sur la vidéo arrêtée est un marqueur : il ne se voit qu\'à son instant', async ({ page }) => {
    const erreurs = await tableauNeuf(page);
    await poserVideo(page);
    await allerA(page, 2);
    await choisirOutil(page, 'polygone');
    await triangle(page, 0.2, 0.2);
    const [p] = await ecrits(page);
    const [v] = await lesVideos(page);
    expect(p).toMatchObject({ k: 'forme', type: 'polygone', sur: v.id });
    expect(p.t).toBeCloseTo(2, 1);
    expect(p.sommets).toHaveLength(3);
    expect(p.sommets[0].x, 'les sommets sont dans le repère de la vidéo').toBeCloseTo(v.l * 0.2, -1);
    await expect.poll(() => encre(page)).toBeGreaterThan(0);
    await allerA(page, 4);
    await expect.poll(() => encre(page)).toBe(0);
    await allerA(page, 2);
    await expect.poll(() => encre(page)).toBeGreaterThan(0);
    expect(erreurs).toEqual([]);
});

test('⭐ un polygone dans la marge va avec elle ; prendre le Pointeur abandonne un tracé non fermé', async ({ page }) => {
    const erreurs = await tableauNeuf(page);
    await poserVideo(page);
    await barre(page).locator('.tableau-video-marge').click();
    await allerA(page, 1);
    await choisirOutil(page, 'polygone');
    await triangle(page, 1.1, 0.2);
    expect((await ecrits(page))[0]).toMatchObject({ type: 'polygone', enMarge: true });
    await page.mouse.click(...(await pointSur(page, 0.3, 0.3)));
    await page.mouse.click(...(await pointSur(page, 0.6, 0.3)));
    await choisirOutil(page, 'pointeur');
    await choisirOutil(page, 'polygone');
    await page.mouse.click(...(await pointSur(page, 0.4, 0.8)));   // le premier sommet d'un autre : rien ne se ferme
    expect(await ecrits(page)).toHaveLength(1);
    expect(erreurs).toEqual([]);
});

test('⭐ un texte de la marge garde sa largeur ; un coin tiré à la saisie la change, et il reste dans la marge', async ({ page }) => {
    const erreurs = await tableauNeuf(page);
    await poserVideo(page);
    await barre(page).locator('.tableau-video-marge').click();
    await allerA(page, 1);
    await choisirOutil(page, 'texte');
    const zone = page.locator(SCENE + ' textarea.tableau-zone-texte');
    await page.mouse.click(...(await pointSur(page, 1.1, 0.3)));
    await zone.fill('Un commentaire assez long pour aller à la ligne dans la marge');
    await page.keyboard.press('Escape');
    const [avant] = await ecrits(page);
    expect(avant.width).toBeGreaterThan(0);
    // Rouvert puis refermé sans rien changer : le même objet.
    await page.mouse.click(...(await pointSur(page, 1.12, 0.3)));
    await expect(zone).toBeVisible();
    await page.keyboard.press('Escape');
    expect((await ecrits(page))[0]).toEqual(avant);
    // Rouvert, un coin de droite tiré vers la gauche.
    await page.mouse.click(...(await pointSur(page, 1.12, 0.3)));
    const r = /** @type {any} */ (await zone.boundingBox());
    await page.mouse.move(r.x + r.width, r.y + r.height);
    await page.mouse.down();
    await page.mouse.move(r.x + r.width - 60, r.y + r.height, { steps: 5 });
    await page.mouse.up();
    await page.keyboard.press('Escape');
    const [apres] = await ecrits(page);
    expect(apres.width).toBeLessThan(avant.width - 20);
    expect([apres.sur, apres.t, apres.enMarge, apres.x]).toEqual([avant.sur, avant.t, true, avant.x]);
    expect(erreurs).toEqual([]);
});

test('⭐ l\'exportation dessine le polygone et le texte à largeur réglée, à leur place', async ({ page }) => {
    const erreurs = await tableauNeuf(page);
    const n = await page.evaluate(async () => {
        const objets = [
            { id: 'p', k: 'forme', type: 'polygone', color: '#ff0000', lineWidth: 6, x1: 100, y1: 100, x2: 300, y2: 250, sommets: [{ x: 100, y: 100 }, { x: 300, y: 100 }, { x: 200, y: 250 }] },
            { id: 't', k: 'texte', x: 400, y: 120, text: 'un deux trois quatre cinq', fontSize: 20, color: '#0000ff', width: 80 }
        ];
        const c = await window.TableauBlancRendu.enCanevas({ contenu: { version: 1, objets }, fond: 'vierge', lireImage: async () => null, largeur: 600, hauteur: 400, ratio: 1, vue: { x: 0, y: 0, z: 1 } });
        const ctx = c.getContext('2d');
        const compte = (x, y, l, h, garde) => { const d = ctx.getImageData(x, y, l, h).data; let k = 0; for (let i = 0; i < d.length; i += 4) if (garde(d[i], d[i + 1], d[i + 2])) k++; return k; };
        const rouge = (r, v, b) => r > 200 && v < 90 && b < 90, bleu = (r, v, b) => b > 200 && r < 90 && v < 90;
        return { cote: compte(190, 90, 20, 20, rouge), dehors: compte(320, 90, 60, 200, rouge), ligne1: compte(400, 100, 85, 25, bleu), ligne3: compte(400, 150, 85, 40, bleu), tropLarge: compte(500, 90, 100, 200, bleu) };
    });
    expect(n.cote).toBeGreaterThan(40);
    expect(n.dehors).toBe(0);
    expect(n.ligne1).toBeGreaterThan(10);
    expect(n.ligne3, 'le texte s\'est replié').toBeGreaterThan(10);
    expect(n.tropLarge).toBe(0);
    expect(erreurs).toEqual([]);
});
