// @ts-check
/**
 * Tableau blanc, lot D-c (29 déc. 2026) — « Aperçu de la planche » : dimensionner, déplacer, retirer les images avant
 * d'enregistrer. Le PDF enregistré est relu par pdf.js : chaque image est à la place montrée, avec son titre.
 * Géométrie : tests/unit/tableau-blanc-planche-plan.test.js. Pas éprouvé ici : Safari, l'iPad.
 */
import { test, expect } from '@playwright/test';
import path from 'path';
import { readFileSync } from 'node:fs';
import { F, tableauNeuf, poserVideo, imageDuFilm } from './harness/tableau-blanc-video.js';

const FILM = path.join(F, 'couleurs-12s.webm');
const INSTANTS = [0.5, 2.5, 5.5, 8.5, 9.5];
const COULEURS = [[255, 0, 0], [0, 0, 255], [0, 255, 255], [255, 165, 0], [128, 0, 128]];
const APERCU = '#overlay-planche-apercu', FENETRE = '#overlay-tableau-export', ENREGISTRER = '#planche-enregistrer';

// Sans carte graphique, WebKit met jusqu'à une demi-minute à dessiner les pages d'une planche.
test.describe.configure({ timeout: 90000 });
test.beforeEach(async ({ page }) => { page.setDefaultTimeout(15000); });

const image = (page, n) => page.locator('.planche-image').nth(n - 1);
const pret = (page) => expect(page.locator(ENREGISTRER)).toBeEnabled({ timeout: 40000 });

async function ouvrirLApercu(page, instants = INSTANTS) {
    const erreurs = await tableauNeuf(page);
    await poserVideo(page, FILM);
    await page.evaluate((instants) => {
        const m = window.modelisation.tableauOuvert().moteur, l = m.contenu().objets, v = l.find((o) => o.k === 'video'), h = v.l * v.r;
        instants.forEach((t, i) => l.push({ id: 'T' + i, k: 'trait', o: 'stylo', c: '#ff00ff', e: 10, p: [v.l * 0.2, h * 0.3, 0, v.l * 0.6, h * 0.3, 0], sur: v.id, sl: v.l, t }));
        m.zoomCent();
    }, instants);
    await page.locator('#model-btn-tableaux').click();
    await page.locator('#model-menu-exporter').click();
    await page.locator('input[value=planche]').check();
    await page.locator('#tableau-export-preparer').click();
    await expect(page.locator(APERCU)).toBeVisible({ timeout: 40000 });
    await poses(page);
    return erreurs;
}
/** Les images ont fini de glisser vers leur place. */
const poses = (page) => page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => null))));
/** Ce qui est montré : pour chaque image visible, sa feuille et sa place EN POINTS, lues à l'écran. */
async function montre(page) {
    await poses(page);
    return page.evaluate(() => {
        const feuilles = [...document.querySelectorAll('.planche-feuille')].map((f) => f.getBoundingClientRect());
        const large = document.querySelector('#planche-sens-h').getAttribute('aria-pressed') === 'true' ? 792 : 612;
        const vues = {};
        document.querySelectorAll('.planche-image').forEach((v, i) => {
            if (!(/** @type {HTMLElement} */ (v)).offsetParent) return;
            const b = v.querySelector('img').getBoundingClientRect(), p = feuilles.findIndex((f) => b.top >= f.top && b.bottom <= f.bottom + 1), f = feuilles[p], k = large / f.width;
            vues[i + 1] = { page: p, x: (b.left - f.left) * k, y: (b.top - f.top) * k, l: b.width * k, h: b.height * k };
        });
        return { feuilles: feuilles.length, vues };
    });
}
async function enregistrer(page) {
    await pret(page);
    const [t] = await Promise.all([page.waitForEvent('download'), page.locator(ENREGISTRER).click()]);
    return readFileSync(await t.path());
}
/** Relit le PDF ; par page : sa taille, ses titres, où sont ses images (en points) et leur couleur en bas à droite. */
const relire = (page, octets) => page.evaluate(async (b64) => {
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'libs/pdf.worker.min.js?v=3.11.174';
    const doc = await pdfjsLib.getDocument({ data: Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)) }).promise, pages = [];
    for (let n = 1; n <= doc.numPages; n++) {
        const p = await doc.getPage(n), vue = p.getViewport({ scale: 1 }), c = document.createElement('canvas');
        c.width = vue.width; c.height = vue.height;
        await p.render({ canvasContext: c.getContext('2d'), viewport: vue }).promise;
        const ops = await p.getOperatorList(), images = [];
        ops.fnArray.forEach((f, i) => {
            if (f !== pdfjsLib.OPS.paintImageXObject) return;
            let k = i;
            while (ops.fnArray[k] !== pdfjsLib.OPS.transform) k--;
            const [l, , , h, x, bas] = ops.argsArray[k], y = vue.height - bas - h;
            images.push({ x, y, l, h, couleur: [...c.getContext('2d').getImageData(Math.round(x + l * 0.9), Math.round(y + h * 0.9), 1, 1).data].slice(0, 3) });
        });
        pages.push({ taille: [Math.round(vue.width), Math.round(vue.height)], images, titres: (await p.getTextContent()).items.map((i) => i.str).filter((t) => t.startsWith('Marqueur ')) });
    }
    return pages;
}, octets.toString('base64'));

/** Le PDF porte les marqueurs `ordre`, chacun sur sa feuille, à la place montrée, avec son image et son titre. */
async function commeMontre(page, ordre) {
    const m = await montre(page), pages = await relire(page, await enregistrer(page));
    expect(pages.length).toBe(m.feuilles);
    expect(Object.keys(m.vues).map(Number).sort()).toEqual([...ordre].sort());
    expect(pages.flatMap((p) => p.titres.map((t) => Number(t.split(' ')[1])))).toEqual(ordre);
    const lues = pages.flatMap((p, page) => p.images.map((i) => ({ ...i, page })));
    ordre.forEach((n, k) => {
        const lue = lues[k], vue = m.vues[n];
        expect(lue.page, 'feuille du marqueur ' + n).toBe(vue.page);
        for (const c of ['x', 'y', 'l', 'h']) expect(Math.abs(lue[c] - vue[c]), c + ' du marqueur ' + n + ' : ' + lue[c] + ', montré ' + vue[c]).toBeLessThan(1.5);
        imageDuFilm(lue.couleur, COULEURS[n - 1], 'film du marqueur ' + n);
    });
    return pages;
}
/** Tire de (x, y) vers (x + dx, y + dy), en plusieurs pas ; `lacher` faux : le bouton reste enfoncé. */
async function tirer(page, de, dx, dy, lacher = true) {
    await page.mouse.move(de[0], de[1]);
    await page.mouse.down();
    await page.mouse.move(de[0] + dx / 2, de[1] + dy / 2, { steps: 4 });
    await page.mouse.move(de[0] + dx, de[1] + dy, { steps: 4 });
    if (lacher) await page.mouse.up();
}
async function centre(page, loc) {
    await poses(page);
    const b = await loc.boundingBox();
    return [b.x + b.width / 2, b.y + b.height / 2];
}
const ordre = async (page) => {
    const { vues } = await montre(page);
    return Object.keys(vues).map(Number).sort((a, b) => { const p = vues[a], q = vues[b]; return p.page - q.page || (Math.abs(p.y - q.y) > 2 ? p.y - q.y : p.x - q.x); });
};

test('⭐ au départ, deux par feuille ; le PDF est ce qui est montré ; les rangées et le paysage aussi', async ({ page }) => {
    const erreurs = await ouvrirLApercu(page);
    await expect(page.locator('.planche-compte')).toHaveText('5 images, 3 feuilles');
    await expect(page.locator('.planche-numero').first()).toHaveText('Feuille 1 sur 3');
    await expect(page.locator('#planche-rang-1')).toHaveAttribute('aria-pressed', 'true');
    await commeMontre(page, [1, 2, 3, 4, 5]);
    await page.locator('#planche-rang-2').click();
    await expect(page.locator('.planche-compte')).toHaveText('5 images, 1 feuille');
    await commeMontre(page, [1, 2, 3, 4, 5]);
    await page.locator('#planche-sens-h').click();
    const pages = await commeMontre(page, [1, 2, 3, 4, 5]);
    expect(pages.map((p) => p.taille)).toEqual(pages.map(() => [792, 612]));
    await page.locator('#planche-annuler').click();
    await page.locator('#planche-annuler').click();
    await expect(page.locator('.planche-compte')).toHaveText('5 images, 3 feuilles');
    await expect(page.locator('#planche-annuler')).toBeDisabled();
    expect(erreurs).toEqual([]);
});

test('⭐ tirer le coin dimensionne une seule image ; glisser la déplace ; un geste, une annulation', async ({ page }) => {
    await ouvrirLApercu(page);
    await page.locator('#planche-rang-2').click();
    const avant = await montre(page);
    await image(page, 1).click();
    await expect(page.locator('#planche-reduire')).toBeVisible();
    await tirer(page, await centre(page, image(page, 1).locator('.planche-coin')), -60, -60, false);
    await expect(image(page, 1).locator('.planche-part')).toHaveText(/^\d\d\s%$/);
    await page.mouse.up();
    const apres = await montre(page);
    expect(apres.vues[1].l).toBeLessThan(avant.vues[1].l - 40);
    expect(apres.vues[2].l).toBeCloseTo(avant.vues[2].l, 0);
    await expect(page.locator('#planche-rang-2')).toHaveAttribute('aria-pressed', 'false');

    // Le marqueur 4 vient devant le premier ; le pointillé montre sa place avant qu'on le lâche.
    const c1 = await centre(page, image(page, 1)), c4 = await centre(page, image(page, 4));
    await tirer(page, c4, c1[0] - 40 - c4[0], c1[1] - c4[1], false);
    await expect(page.locator('.planche-place')).toBeVisible();
    await expect(page.locator('.planche-image.tenue')).toHaveCount(1);
    await page.mouse.up();
    await expect(page.locator('.planche-place')).toBeHidden();
    expect(await ordre(page)).toEqual([4, 1, 2, 3, 5]);
    await commeMontre(page, [4, 1, 2, 3, 5]);
    await page.locator('#planche-annuler').click();
    expect(await ordre(page)).toEqual([1, 2, 3, 4, 5]);
    expect((await montre(page)).vues[1].l, 'sa taille demeure').toBeCloseTo(apres.vues[1].l, 0);
    await page.locator('#planche-annuler').click();
    expect((await montre(page)).vues[1].l).toBeCloseTo(avant.vues[1].l, 0);
});

test('⭐ les boutons font les mêmes gestes ; une image retirée n\'est pas dans le PDF et se remet à sa place', async ({ page }) => {
    await ouvrirLApercu(page);
    await page.locator('#planche-rang-3').click();
    await image(page, 1).click();
    await expect(page.locator('.planche-soustitre').nth(2)).toHaveText('Marqueur 1 · 0:00');
    await expect(page.locator('#planche-avancer')).toBeDisabled();
    await page.locator('#planche-reculer').click();
    expect(await ordre(page)).toEqual([2, 1, 3, 4, 5]);
    const l = (await montre(page)).vues[1].l;
    await page.locator('#planche-agrandir').click();
    expect((await montre(page)).vues[1].l).toBeCloseTo(l + 54, 0);
    await page.locator('#planche-reduire').click();
    await page.locator('#planche-reduire').click();
    await page.locator('#planche-reduire').click();
    await expect(page.locator('#planche-reduire'), 'au plus petit').toBeDisabled();
    await expect(image(page, 1), 'le clavier revient à l\'image').toBeFocused();
    // Safari ne donne pas le clavier au bouton touché : il le donne à la fenêtre. Rejoué ici pour tous les navigateurs.
    await page.evaluate((f) => { document.querySelector(f + ' [role="dialog"]').focus(); document.querySelector('#planche-agrandir').click(); }, APERCU);
    await expect(image(page, 1), 'le clavier revient à l\'image, touchée ou non').toBeFocused();
    await page.locator('#planche-retirer').click();
    await expect(page.locator('.planche-aide')).toBeVisible();
    await commeMontre(page, [2, 3, 4, 5]);
    await page.locator('#planche-remettre-1').click();
    expect(await ordre(page)).toEqual([1, 2, 3, 4, 5]);
    await expect(page.locator('.planche-dehors button')).toHaveCount(0);
});

test('⭐ fermer garde l\'arrangement tant que la fenêtre d\'exportation est là ; Échap : le choix d\'abord ; rien n\'est écrit', async ({ page }) => {
    await ouvrirLApercu(page);
    const contenu = await page.evaluate(() => JSON.stringify(window.modelisation.tableauOuvert().moteur.contenu()));
    await page.locator('#planche-rang-3').click();
    await image(page, 2).click();
    await page.locator('#planche-retirer').click();
    await image(page, 3).click();
    await page.keyboard.press('Escape');
    await expect(page.locator('.planche-image.choisie')).toHaveCount(0);
    await expect(page.locator(APERCU)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator(APERCU)).toHaveCount(0);
    await expect(page.locator(FENETRE), 'Échap ne ferme qu\'une fenêtre').toBeVisible();
    await expect(page.locator('#tableau-export-enregistrer')).toBeHidden();

    await page.evaluate(() => { window.TableauBlancSaisie.ouvrir = () => { throw new Error('refaite'); }; });
    await page.locator('#tableau-export-preparer', { hasText: 'Rouvrir l’aperçu' }).click();
    await expect(page.locator('.planche-compte')).toHaveText('4 images, 1 feuille');
    await commeMontre(page, [1, 3, 4, 5]);
    await page.locator('#planche-annuler').click();
    await expect(page.locator('.planche-compte'), 'Annuler aussi').toHaveText('5 images, 1 feuille');
    await page.locator('#planche-fermer').click();
    await page.locator('#tableau-export-fermer').click();
    expect(await page.evaluate(() => JSON.stringify(window.modelisation.tableauOuvert().moteur.contenu()))).toBe(contenu);
});

test('« Enregistrer » s\'éteint après un geste, jusqu\'à ce que le PDF soit refait ; le dernier geste gagne', async ({ page }) => {
    await ouvrirLApercu(page);
    await pret(page);
    await page.evaluate(() => {
        const vrai = window.TableauBlancExport.composerPlanche;
        window.TableauBlancExport.composerPlanche = async (...a) => { await new Promise((r) => { window.__relacher = r; }); return vrai(...a); };
    });
    await page.locator('#planche-rang-2').click();
    await expect(page.locator(ENREGISTRER)).toBeDisabled();
    await expect.poll(() => page.evaluate(() => typeof window.__relacher)).toBe('function');
    await page.locator('#planche-rang-3').click();
    await page.evaluate(() => { const r = window.__relacher; window.__relacher = null; r(); });
    await expect.poll(() => page.evaluate(() => typeof window.__relacher), 'la seconde mise en page').toBe('function');
    await expect(page.locator(ENREGISTRER), 'la première n\'a rien allumé').toBeDisabled();
    await page.evaluate(() => window.__relacher());
    await commeMontre(page, [1, 2, 3, 4, 5]);
});

test('près du bas, une image tenue fait défiler les feuilles ; Échap la remet où elle était', async ({ page }) => {
    test.setTimeout(90000);   // 9 px par image d'écran : sans carte graphique, WebKit n'en peint que quelques-unes par seconde
    await ouvrirLApercu(page);
    const c = await centre(page, image(page, 1)), bas = await page.locator('.planche-defile').evaluate((d) => d.getBoundingClientRect().bottom);
    await tirer(page, c, 0, bas - 20 - c[1], false);
    await expect.poll(() => page.locator('.planche-defile').evaluate((d) => d.scrollTop), { timeout: 45000 }).toBeGreaterThan(300);
    await page.keyboard.press('Escape');
    await page.mouse.up();
    await expect(page.locator(APERCU)).toBeVisible();
    expect(await ordre(page)).toEqual([1, 2, 3, 4, 5]);
    await expect(page.locator('#planche-annuler')).toBeDisabled();
});

test.describe('au doigt', () => {
    test.use({ hasTouch: true });
    test('⭐ le premier toucher choisit ; seule l\'image choisie se laisse tirer, ailleurs le doigt fait défiler', async ({ page, browserName }) => {
        test.skip(browserName !== 'chromium', 'le doigt qui glisse est mené par CDP, propre à Chromium ; à éprouver sur l\'iPad');
        await ouvrirLApercu(page);
        await pret(page);
        await page.locator('#planche-rang-2').click();
        const cdp = await page.context().newCDPSession(page);
        const glisser = async (de, dx, dy) => {
            const t = (type, k) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: de[0] + dx * k, y: de[1] + dy * k }] });
            await t('touchStart', 0);
            for (let k = 1; k <= 8; k++) await t('touchMove', k / 8);
            await t('touchEnd', 1);
        };
        const c1 = await centre(page, image(page, 1)), c2 = await centre(page, image(page, 2));
        await glisser(c1, c2[0] + 60 - c1[0], 0);
        expect(await ordre(page), 'pas choisie : elle ne bouge pas').toEqual([1, 2, 3, 4, 5]);
        await expect(page.locator('.planche-image').first()).toHaveCSS('touch-action', 'auto');
        await page.touchscreen.tap(c1[0], c1[1]);
        await expect(image(page, 1)).toHaveClass(/choisie/);
        await expect(image(page, 1)).toHaveCSS('touch-action', 'none');
        await glisser(await centre(page, image(page, 1)), c2[0] + 60 - c1[0], 0);
        expect(await ordre(page)).toEqual([2, 1, 3, 4, 5]);
    });
});

test('sur un iPad : la feuille de partage reçoit la planche dans le toucher ; partagée, on revient à l\'exportation', async ({ page }) => {
    await ouvrirLApercu(page, [2.5]);
    await expect(page.locator('.planche-compte')).toHaveText('1 image, 1 feuille');
    await page.evaluate(() => {
        const vrai = window.Appareil.ici;
        window.Appareil.ici = () => ({ ...vrai(), appareil: 'iPad' });
        window.__partages = [];
        navigator.canShare = () => true;
        navigator.share = (d) => { window.__partages.push([Object.keys(d).join(), d.files[0].name, navigator.userActivation.isActive]); return window.__partages.length === 1 ? Promise.reject(new DOMException('', 'AbortError')) : Promise.resolve(); };
    });
    await pret(page);
    await expect(page.locator('#planche-telecharger')).toBeHidden();
    await page.locator(ENREGISTRER).click();
    await expect(page.locator('#planche-statut')).toContainText('Le partage n’a pas abouti');
    const [t] = await Promise.all([page.waitForEvent('download'), page.locator('#planche-telecharger').click()]);
    expect(readFileSync(await t.path()).subarray(0, 5).toString()).toBe('%PDF-');
    await page.locator(ENREGISTRER).click();
    await expect(page.locator(APERCU)).toHaveCount(0);
    await expect(page.locator(FENETRE)).toBeVisible();
    expect(await page.evaluate(() => window.__partages[1])).toEqual(['files', expect.stringMatching(/planche des marqueurs.*\.pdf$/), true]);
});
