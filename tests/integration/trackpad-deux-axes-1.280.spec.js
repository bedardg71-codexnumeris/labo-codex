import { test, expect } from '@playwright/test';
import { ouvrirCopie, attendre } from './harness/banc-copie-annotation.js';

// DEUX DOIGTS AU TRACKPAD DÉPLACENT LA COPIE DANS LES DEUX SENS (retour de Grégoire, 17 déc. 2026, Safari sur Mac).
//
// « Le document ne bouge que sur l'axe horizontal et l'axe vertical. Il ne bouge pas sur les deux axes en même temps. »
// Déjà vrai en 1.279 : le défilement du cadre, laissé au navigateur, se verrouillait sur un axe par geste. Le cadre est
// maintenant déplacé par l'application, des deux composantes de l'événement de molette.
//
// L'événement est fabriqué : il ne fait défiler rien de lui-même. Si le cadre bouge, c'est l'application qui l'a bougé.
// Ce banc ne juge pas le ressenti du trackpad (inertie, fluidité) : il se juge à la main, dans Safari.

const molette = (page, dx, dy, options = {}) => page.evaluate(([dx, dy, o]) => {
    const cadre = document.getElementById('travaux-canvas-container');
    const avant = { x: cadre.scrollLeft, y: cadre.scrollTop };
    const ev = new WheelEvent('wheel', Object.assign({ deltaX: dx, deltaY: dy, deltaMode: 0, bubbles: true, cancelable: true }, o));
    document.getElementById('travaux-canvas-document').dispatchEvent(ev);
    return { dx: cadre.scrollLeft - avant.x, dy: cadre.scrollTop - avant.y, retenu: ev.defaultPrevented };
}, [dx, dy, options]);

test.describe('Deux doigts au trackpad : la copie se déplace sur les deux axes', () => {
    test.beforeEach(async ({ page }) => {
        await page.setViewportSize({ width: 1180, height: 820 });
        await ouvrirCopie(page);
        await page.evaluate(() => window.travauxVisionneuse.setZoomManuel(1.5));
        await attendre(page, 400);
        // Au milieu de la course, dans les deux sens.
        await page.evaluate(() => { const c = document.getElementById('travaux-canvas-container'); c.scrollLeft = Math.round((c.scrollWidth - c.clientWidth) / 2); c.scrollTop = 200; });
    });

    test('un geste en diagonale déplace la copie en largeur ET en hauteur, et le navigateur ne refait pas le geste', async ({ page }) => {
        expect(await molette(page, 30, 40)).toEqual({ dx: 30, dy: 40, retenu: true });
        expect(await molette(page, -12, -25)).toEqual({ dx: -12, dy: -25, retenu: true });
    });

    test('le premier événement du geste, sans déplacement, est retenu lui aussi : le geste reste à l’application', async ({ page }) => {
        // Sans cela, le navigateur garde le geste entier pour lui, et le verrouille sur un axe (Safari, 17 déc. 2026).
        expect(await molette(page, 0, 0)).toEqual({ dx: 0, dy: 0, retenu: true });
    });

    test('en bout de course, ce que le cadre ne prend plus est donné à la page : elle défile sous le cadre', async ({ page }) => {
        await page.evaluate(() => { document.getElementById('travaux-canvas-container').scrollTop = 0; window.scrollTo(0, 120); });
        const avant = await page.evaluate(() => window.scrollY);
        expect(avant).toBeGreaterThan(0); // témoin : la page a de quoi remonter
        expect(await molette(page, 0, -40)).toEqual({ dx: 0, dy: 0, retenu: true });
        expect(await page.evaluate(() => window.scrollY)).toBe(avant - 40);
    });

    test('une molette à crans reste au navigateur', async ({ page }) => {
        expect(await molette(page, 0, 3, { deltaMode: 1 })).toEqual({ dx: 0, dy: 0, retenu: false });
    });

    test('Ctrl + molette zoome toujours, sans déplacer la copie de la valeur du geste', async ({ page }) => {
        const avant = await page.evaluate(() => window.travauxVisionneuse.getZoomActuel());
        const r = await molette(page, 0, -60, { ctrlKey: true });
        expect(r.retenu).toBe(true);
        await attendre(page, 700);
        expect(await page.evaluate(() => window.travauxVisionneuse.getZoomActuel())).toBeGreaterThan(avant);
    });
});
