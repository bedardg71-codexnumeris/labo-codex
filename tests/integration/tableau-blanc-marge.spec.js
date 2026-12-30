// @ts-check
/**
 * Tableau blanc, lot D-b (29 déc. 2026) — la marge d'une vidéo : une place à sa droite, dont le contenu va avec le marqueur.
 * La planche exportée avec sa marge : tableau-blanc-export.spec.js. Géométrie : tests/unit/tableau-blanc-contenu.test.js.
 * Pas éprouvé ici : Safari, l'iPad, le Pencil.
 */
import { test, expect } from '@playwright/test';
import {
    SCENE, tableauNeuf, poserVideo, allerA, ecrireSur, tracer, choisirOutil, choisirDeNouveau, lecteur, lecteurs, lesVideos, objets, encre,
    recharger, ouvrirLOutil, attendreEnregistre, barre, pointSur, lire, attendreArret, MIRE
} from './harness/tableau-blanc-video.js';

test.beforeEach(async ({ page }) => { page.setDefaultTimeout(15000); });

const boutonMarge = (page, rang = 0) => barre(page, rang).locator('.tableau-video-marge');
const basculer = (page) => boutonMarge(page).click();
/** Un trait du Stylo dans la marge (de 1,1 à 1,4 largeur de la vidéo). */
async function ecrireEnMarge(page, fy = 0.3) {
    await choisirOutil(page, 'stylo');
    await tracer(page, await pointSur(page, 1.1, fy), await pointSur(page, 1.4, fy));
}
const ecrits = async (page) => (await objets(page)).filter((o) => o.k !== 'video');
const moteur = (page, geste) => page.evaluate((g) => window.modelisation.tableauOuvert().moteur[g](), geste);
/** La couleur du canevas des images, à (fx, fy) de la vidéo : la marge y est peinte. */
const fondEn = async (page, fx, fy) => {
    const [x, y] = await pointSur(page, fx, fy);
    return page.evaluate(({ x, y }) => {
        const c = window.modelisation.tableauOuvert().moteur.couches().images, r = c.getBoundingClientRect(), k = c.width / r.width;
        return c.getContext('2d').getImageData(Math.round((x - r.x) * k), Math.round((y - r.y) * k), 1, 1).data[3];
    }, { x, y });
};

test('⭐ fermée au départ ; ouverte, ce qu\'on y écrit va avec le marqueur, comme ce qui est écrit sur l\'image', async ({ page }) => {
    const erreurs = await tableauNeuf(page);
    await poserVideo(page);
    await expect(boutonMarge(page)).toHaveAttribute('aria-label', 'Ouvrir la marge');
    await allerA(page, 2);
    await ecrireEnMarge(page);                       // la marge est fermée : c'est le tableau
    let e = await ecrits(page);
    expect([e.length, e[0].sur, e[0].t, e[0].enMarge]).toEqual([1, undefined, undefined, undefined]);
    const libre = await encre(page);

    await basculer(page);
    await expect(boutonMarge(page)).toHaveAttribute('aria-label', 'Fermer la marge');
    await expect.poll(() => fondEn(page, 1.5, 0.9)).toBeGreaterThan(0);
    await ecrireEnMarge(page, 0.6);
    await ecrireSur(page, 0.5);
    e = await ecrits(page);
    const v = (await lesVideos(page))[0];
    expect(e[0].sur, 'ce qui était déjà là n\'est pas lié').toBe(undefined);
    expect([e[1].sur, e[1].enMarge, e[2].sur, e[2].enMarge]).toEqual([v.id, true, v.id, undefined]);
    expect(e[1].t).toBe(e[2].t);
    expect((await lecteur(page)).marqueurs).toEqual([e[1].t]);

    await allerA(page, 4);
    await expect.poll(() => encre(page), 'à un autre instant, seul le trait du tableau reste').toBe(libre);
    expect(erreurs).toEqual([]);
});

test('⭐ fermer la marge cache ce qui y est ; le marqueur reste et la lecture s\'y arrête ; Annuler la rouvre', async ({ page }) => {
    await tableauNeuf(page);
    await poserVideo(page);
    await basculer(page);
    await allerA(page, 1);
    await ecrireEnMarge(page);
    const t = (await ecrits(page))[0].t;
    await expect.poll(() => encre(page)).toBeGreaterThan(0);
    const ouverte = await encre(page);
    await basculer(page);
    await expect.poll(() => encre(page)).toBe(0);
    await expect.poll(() => fondEn(page, 1.5, 0.9)).toBe(0);
    expect((await ecrits(page)).length).toBe(1);
    await expect(barre(page).locator('.tableau-video-reperes i')).toHaveCount(1);

    // La Sélection et la Gomme n'atteignent pas ce qui ne se voit pas.
    await choisirOutil(page, 'selection');
    await page.mouse.click(...(await pointSur(page, 1.25, 0.3)));
    expect(await page.evaluate(() => window.modelisation.tableauOuvert().moteur.selection().length)).toBe(0);
    await choisirOutil(page, 'gomme');
    await tracer(page, await pointSur(page, 1.2, 0.2), await pointSur(page, 1.2, 0.4));
    expect((await ecrits(page)).length).toBe(1);

    await allerA(page, 0);
    await lire(page);
    await attendreArret(page);
    expect((await lecteur(page)).instant).toBe(t);
    await expect.poll(() => encre(page)).toBe(0);   // relu : le WebKit de Linux rend parfois, une fois, les pixels d'une autre image (icônes de la barre)

    await moteur(page, 'annuler');
    await expect(boutonMarge(page)).toHaveAttribute('aria-label', 'Fermer la marge');
    await expect.poll(() => encre(page)).toBe(ouverte);
    await choisirOutil(page, 'gomme');
    await tracer(page, await pointSur(page, 1.2, 0.2), await pointSur(page, 1.2, 0.4));
    expect((await ecrits(page)).length, 'ouverte, la Gomme l\'enlève').toBe(0);
});

test('⭐ écrire dans la marge pendant la lecture arrête la vidéo', async ({ page }) => {
    await tableauNeuf(page);
    await poserVideo(page);
    await basculer(page);
    await lire(page);
    await expect.poll(async () => (await lecteur(page)).instant).toBeGreaterThan(0.3);
    await ecrireEnMarge(page);
    const l = await lecteur(page), e = await ecrits(page);
    expect(l.joue).toBe(false);
    expect([e[0].enMarge, e[0].t]).toEqual([true, l.instant]);
    expect(l.instant).toBeGreaterThan(0.3);
});

test('⭐ un texte touché dans la marge y tient : il va à la ligne à son bord droit', async ({ page }) => {
    await tableauNeuf(page);
    await poserVideo(page);
    await basculer(page);
    // Le second loin sous le premier : selon la police du système, le premier texte tient en quatre lignes ou en cinq,
    // et un point qui le touche le rouvrirait.
    for (const [fx, fy] of [[1.1, 0.2], [1.58, 0.9]]) {
        await choisirOutil(page, 'texte');
        await page.mouse.click(...(await pointSur(page, fx, fy)));
        await page.locator('.tableau-zone-texte').fill('Regarde comment la question relance la discussion du groupe, puis le silence.');
        await page.keyboard.press('Escape');
    }
    const v = (await lesVideos(page))[0], e = await ecrits(page);
    expect(e.length).toBe(2);
    for (const o of e) {
        expect(o.enMarge).toBe(true);
        expect(o.x).toBeGreaterThan(v.l);
        expect(o.x + o.width).toBeLessThan(v.l * 1.6);
        expect(o.width).toBeGreaterThanOrEqual(v.l * 0.25);
    }
    const large = await page.evaluate((id) => { const m = window.modelisation.tableauOuvert().moteur, l = m.contenu().objets; return [m.etendueDe(l)[2], window.TableauBlancContenu.boiteDeLaMarge(l.find((o) => o.id === id))[2]]; }, v.id);
    expect(large[0]).toBeCloseTo(large[1], 0);
    // Hors de la marge, un texte garde sa forme.
    await choisirOutil(page, 'texte');
    await page.mouse.click(...(await pointSur(page, 0.3, 0.4)));
    await page.locator('.tableau-zone-texte').fill('Sur l\'image');
    await page.keyboard.press('Escape');
    const dernier = (await ecrits(page))[2];
    expect([dernier.width, dernier.enMarge]).toEqual([undefined, undefined]);
});

test('⭐ la marge suit la vidéo déplacée, agrandie et copiée ; glissé sur l\'image, un commentaire quitte la marge', async ({ page }) => {
    await tableauNeuf(page);
    await poserVideo(page);
    await basculer(page);
    await allerA(page, 1);
    await ecrireEnMarge(page);
    const avant = (await ecrits(page))[0];
    await choisirOutil(page, 'selection');
    await tracer(page, await pointSur(page, 0.5, 0.8), await pointSur(page, 0.4, 0.7));
    await expect.poll(() => fondEn(page, 1.5, 0.9)).toBeGreaterThan(0);
    expect((await ecrits(page))[0]).toEqual(avant);
    await tracer(page, await pointSur(page, 0, 0), await pointSur(page, 0.2, 0.2));      // un coin : plus petite
    await expect.poll(() => fondEn(page, 1.5, 0.9)).toBeGreaterThan(0);
    expect(await fondEn(page, 1.7, 0.5)).toBe(0);
    expect((await ecrits(page))[0]).toEqual(avant);

    await moteur(page, 'dupliquerSelection');
    const v = await lesVideos(page), e = await ecrits(page);
    expect(v.map((o) => o.marge)).toEqual([true, true]);
    expect(e.map((o) => [o.sur, o.enMarge])).toEqual([[v[0].id, true], [v[1].id, true]]);
    // La copie ouverte avant d'être retirée : le lecteur du WebKit de Linux (GStreamer) se bloque si on le ferme pendant qu'il s'ouvre.
    await expect.poll(async () => (await lecteurs(page)).map((l) => l.instant !== null)).toEqual([true, true]);
    await moteur(page, 'annuler');

    await moteur(page, 'toutVoir');
    await page.mouse.click(...(await pointSur(page, 1.25, 0.3)));
    await tracer(page, await pointSur(page, 1.25, 0.3), await pointSur(page, 0.5, 0.3));
    expect((await ecrits(page))[0].enMarge).toBe(undefined);
    await tracer(page, await pointSur(page, 0.5, 0.3), await pointSur(page, 1.3, 0.3));
    expect((await ecrits(page))[0].enMarge).toBe(true);
});

test('⭐ gardée après un rechargement ; « Tout voir » et la fenêtre la montrent en entier', async ({ page }) => {
    const erreurs = await tableauNeuf(page);
    await poserVideo(page);
    await page.evaluate(() => { const m = window.modelisation.tableauOuvert().moteur; m.zoomer(2.4); });
    await basculer(page);
    const bords = () => page.evaluate(() => {
        const m = window.modelisation.tableauOuvert().moteur, f = m.fenetre(), v = m.contenu().objets.find((o) => o.k === 'video');
        const b = window.TableauBlancContenu.boiteDeLaMarge(v);
        return [(v.x - f.x) * f.z >= 0, (b[2] - f.x) * f.z <= f.largeur];
    });
    await expect.poll(bords, 'ouverte hors de la fenêtre, elle y vient').toEqual([true, true]);
    await allerA(page, 1);
    await ecrireEnMarge(page);
    await attendreEnregistre(page);
    await recharger(page);
    await ouvrirLOutil(page);
    await expect(page.locator(SCENE)).toBeVisible();
    await expect.poll(async () => (await lesVideos(page)).length).toBe(1);
    expect((await lesVideos(page))[0].marge).toBe(true);
    await choisirDeNouveau(page, MIRE);
    await expect.poll(async () => { const l = await lecteur(page); return l && l.instant; }).not.toBeNull();
    await expect(boutonMarge(page)).toHaveAttribute('aria-label', 'Fermer la marge');
    await page.evaluate(() => { const m = window.modelisation.tableauOuvert().moteur; m.zoomer(4); m.toutVoir(); });
    expect(await bords()).toEqual([true, true]);
    expect(erreurs).toEqual([]);
});

test('⭐ trimestre clos : la marge s\'ouvre pour lire, et rien n\'est écrit', async ({ page }) => {
    await tableauNeuf(page);
    await poserVideo(page);
    await basculer(page);
    await allerA(page, 1);
    await ecrireEnMarge(page);
    await basculer(page);
    await attendreEnregistre(page);
    const base = () => page.evaluate(async () => JSON.stringify(await Promise.all((await db.keys()).filter((k) => /tableauBlanc_/.test(k)).map((k) => db.get(k)))));
    const avant = await base();
    expect(avant, 'le tableau est bien relu').toContain('marge');
    await page.evaluate(() => { window.__dits = 0; window.refuserSiTrimestreClos = (cle, geste, discret) => { if (!discret) window.__dits++; return true; }; });
    await expect.poll(() => encre(page)).toBe(0);
    await basculer(page);
    await expect(boutonMarge(page)).toHaveAttribute('aria-label', 'Fermer la marge');
    await expect.poll(() => encre(page)).toBeGreaterThan(0);
    expect(await page.evaluate(() => [window.modelisation.tableauOuvert().aEnregistrer, window.__dits]), 'rien à enregistrer, aucun refus affiché').toEqual([false, 0]);
    await page.evaluate(async () => { window.modelisation.enregistrerTableau(); await db.flush(); });
    expect(await base()).toBe(avant);
});

test('la vidéo prise le reste quand sa marge s\'ouvre ; à l\'écriture cachée, la marge se voit, son contenu non', async ({ page }) => {
    await tableauNeuf(page);
    await poserVideo(page);
    await choisirOutil(page, 'selection');
    await page.mouse.click(...(await pointSur(page, 0.5, 0.5)));
    await basculer(page);
    expect(await page.evaluate(() => window.modelisation.tableauOuvert().moteur.selection().map((o) => [o.k, o.marge]))).toEqual([['video', true]]);
    await allerA(page, 1);
    await ecrireEnMarge(page);
    await expect.poll(() => encre(page)).toBeGreaterThan(0);
    await page.locator('#model-btn-cacher-ecrit').click();
    await expect.poll(() => encre(page)).toBe(0);
    expect(await fondEn(page, 1.5, 0.9)).toBeGreaterThan(0);
});
