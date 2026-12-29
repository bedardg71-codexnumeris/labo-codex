// @ts-check
/**
 * Tableau blanc, lot C3-b (29 déc. 2026) : le Pointeur, une luciole sous le contact, partout dans le Tableau blanc ; sur une
 * vidéo qui joue, son passage est gardé et rejoué au même moment du film (js/tableau-blanc-pointeur.js).
 *
 * ⚠ Une luciole se lit par `expect.poll` : la peinture suit le geste d'une image de l'écran.
 * PAS éprouvé ici : Safari, l'iPad, le Pencil (essai de Grégoire).
 */
import { test, expect } from '@playwright/test';
import { SCENE, AUTRE, MIRE, recharger, ouvrirLOutil, tableauNeuf, objets, lesVideos, lecteur, choisirOutil, attendreEnregistre, barre, poserVideo, choisirDeNouveau, allerA, pointSur, avecMarqueurs, lire, attendreArret } from './harness/tableau-blanc-video.js';

test.use({ viewport: { width: 1180, height: 820 } });
test.beforeEach(({ page }) => { page.setDefaultTimeout(20000); });

const lesPointeurs = async (page) => (await objets(page)).filter((o) => o.k === 'pointeur');
/** Les lucioles allumées : leur centre à l'écran, leur diamètre, leur couleur. */
const lucioles = (page) => page.evaluate(() => [...document.querySelectorAll('.luciole-pointeur')].filter((l) => Number(l.style.opacity) > 0).map((l) => {
    const r = l.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, d: r.width, c: l.style.getPropertyValue('--c') };
}));
const allumees = (page) => expect.poll(async () => (await lucioles(page)).length);
const proche = (page, x, y) => expect.poll(async () => { const l = (await lucioles(page))[0]; return l ? Math.hypot(l.x - x, l.y - y) : 999; });
const outil = (page) => page.evaluate(() => window.travauxOutils.getOutilActif().id);
const bouton = (page) => page.locator('#travaux-barre2-ecrire');
const menu = (page) => page.locator('#travaux-barre2-pop-ecrire');

/**
 * Le contact passe de (0,2) à (0,7) de la vidéo, à la hauteur `fy`, pendant que le film avance de `avance` secondes ;
 * 0 : d'un coup, sans attendre le film.
 */
async function pointer(page, fy = 0.5, avance = 0.8) {
    const de = await pointSur(page, 0.2, fy), vers = await pointSur(page, 0.7, fy);
    const debut = (await lecteur(page)).reel;
    await page.mouse.move(de[0], de[1]);
    await page.mouse.down();
    for (let i = 1; i <= 8; i++) {
        if (avance) await page.waitForFunction((t) => window.modelisation.tableauOuvert().moteur.videos()[0].reel >= t, debut + avance * i / 8);
        await page.mouse.move(de[0] + (vers[0] - de[0]) * i / 8, de[1]);
    }
    await page.mouse.up();
}
/** Une vidéo, un passage du Pointeur vers 1 s du film ; la vidéo arrêtée ensuite. */
async function avecUnPassage(page) {
    await poserVideo(page);
    await choisirOutil(page, 'pointeur');
    await allerA(page, 1);
    await lire(page);
    await pointer(page);
    expect((await lecteur(page)).joue).toBe(true);
    await lire(page);
    await attendreArret(page);
    const p = await lesPointeurs(page);
    expect(p.length).toBe(1);
    return p[0];
}
const finDuPassage = (p) => p.t + p.p[p.p.length - 1] / 1000;

test('⭐ sur un tableau vide et sur une vidéo arrêtée : une luciole suit le contact, s\'éteint à la levée, et rien n\'est écrit', async ({ page }) => {
    const erreurs = await tableauNeuf(page);
    await choisirOutil(page, 'pointeur');
    await page.evaluate(() => { window.travauxOutils.setCouleurActive('#ff0000'); window.travauxOutils.setEpaisseurActive(40); });
    const s = await page.locator(SCENE).boundingBox();
    await allumees(page).toBe(0);
    await page.mouse.move(s.x + 200, s.y + 200);
    await page.mouse.down();
    await proche(page, s.x + 200, s.y + 200).toBeLessThan(1);
    await page.mouse.move(s.x + 320, s.y + 260, { steps: 4 });
    await proche(page, s.x + 320, s.y + 260).toBeLessThan(1);
    const [l] = await lucioles(page);
    expect([Math.round(l.d), l.c]).toEqual([40, '#ff0000']);
    await page.mouse.up();
    await allumees(page).toBe(0);
    expect(await objets(page)).toEqual([]);

    // Vidéo arrêtée : ni marqueur, ni passage gardé.
    await poserVideo(page);
    await choisirOutil(page, 'pointeur');
    await allerA(page, 2);
    await pointer(page, 0.5, 0);
    await allumees(page).toBe(0);
    expect((await objets(page)).map((o) => o.k)).toEqual(['video']);
    expect((await lecteur(page)).marqueurs).toEqual([]);
    expect(erreurs).toEqual([]);
});

test('⭐ sur une vidéo qui joue : il ne l\'arrête pas, il est gardé, et reparaît au même moment, après un rechargement aussi', async ({ page }) => {
    const erreurs = await tableauNeuf(page);
    const p = await avecUnPassage(page);
    const [v] = await lesVideos(page);
    expect([p.sur, p.sl, p.e, 'd' in p]).toEqual([v.id, v.l, 24, false]);
    expect(p.t).toBeGreaterThan(0.95);
    expect(p.t).toBeLessThan(2);
    const duree = finDuPassage(p) - p.t;
    expect(duree).toBeGreaterThan(0.5);
    expect(duree).toBeLessThan(2);
    // Il n'est pas un marqueur : la lecture ne s'y arrêtera pas. La barre du temps le montre à part.
    expect((await lecteur(page)).marqueurs).toEqual([]);
    await expect(barre(page).locator('.tableau-video-reperes i.pointeur')).toHaveCount(1);

    const verifier = async () => {
        await allerA(page, p.t - 0.2);
        await allumees(page).toBe(0);
        await allerA(page, finDuPassage(p) + 0.05);
        await proche(page, ...(await pointSur(page, 0.7, 0.5))).toBeLessThan(3);
        await allerA(page, finDuPassage(p) + 0.5);
        await allumees(page).toBe(0);
        // En arrière : la luciole est où elle était à ce moment du film.
        await allerA(page, p.t + 0.02);
        await proche(page, ...(await pointSur(page, 0.2, 0.5))).toBeLessThan(40);
        await allumees(page).toBe(1);
    };
    await verifier();

    await attendreEnregistre(page);
    await recharger(page);
    await ouvrirLOutil(page);
    await expect(barre(page).locator('.tableau-video-choisir')).toBeVisible();
    await allumees(page).toBe(0);
    await choisirDeNouveau(page, MIRE);
    await expect.poll(async () => (await lecteur(page)).instant).not.toBeNull();
    await verifier();

    // En lecture : elle paraît, puis s'éteint sans qu'on touche à rien.
    await allerA(page, p.t - 0.3);
    await lire(page);
    await allumees(page).toBe(1);
    await allumees(page).toBe(0);
    expect((await lecteur(page)).reel).toBeGreaterThan(finDuPassage(p) + 0.3);
    expect(erreurs).toEqual([]);
});

test('⭐ sous le bouton du Stylo, comme une forme : un second toucher ouvre le choix ; le bouton garde le dernier', async ({ page }) => {
    await tableauNeuf(page);
    await choisirOutil(page, 'gomme');
    await expect(bouton(page)).toHaveAttribute('data-montre', 'stylo');
    await bouton(page).click();
    expect(await outil(page)).toBe('stylo');
    await expect(menu(page)).toBeHidden();
    await bouton(page).click();
    await menu(page).locator('[data-outil="pointeur"]').click();
    await expect(menu(page)).toBeHidden();
    expect(await outil(page)).toBe('pointeur');
    await expect(bouton(page)).toHaveAttribute('data-montre', 'pointeur');
    await expect(bouton(page)).toHaveClass(/actif/);
    await choisirOutil(page, 'gomme');
    await bouton(page).click();
    expect(await outil(page)).toBe('pointeur');

    // Chacun sa grosseur : grossir la luciole ne grossit pas le trait.
    const epaisseur = () => page.evaluate(() => window.travauxOutils.getEpaisseurActive());
    await page.evaluate(() => window.travauxOutils.setEpaisseurActive(50));
    await choisirOutil(page, 'stylo');
    expect(await epaisseur()).toBe(2);
    await choisirOutil(page, 'pointeur');
    expect(await epaisseur()).toBe(50);
});

test('⭐ barre détachée en palette, étendue ou compacte : le Pointeur est à côté du Stylo', async ({ page }) => {
    await tableauNeuf(page);
    await page.locator('#travaux-btn-detacher-barre').click();
    const palette = page.locator('#travaux-palette-flottante');
    for (const compacte of [false, true]) {
        await page.evaluate((c) => window.travauxOutils.definirVersionPalette('travaux-palette-flottante', c), compacte);
        await choisirOutil(page, 'stylo');
        await palette.locator('[data-outil="pointeur"]').click();
        expect(await outil(page)).toBe('pointeur');
        await expect(palette.locator('[data-outil="pointeur"]')).toHaveClass(/actif/);
        await expect(palette.locator('[data-outil="stylo"]')).not.toHaveClass(/actif/);
    }
});

test('⭐ la Gomme enlève un passage quand la luciole est allumée, pas autrement ; Annuler le remet, Rétablir le retire', async ({ page }) => {
    await tableauNeuf(page);
    const p = await avecUnPassage(page);
    const gommer = async (aCote = 0) => {
        await choisirOutil(page, 'gomme');
        const de = await pointSur(page, 0.7, 0.35), vers = await pointSur(page, 0.7, 0.65);
        await page.mouse.move(de[0] + aCote, de[1]);
        await page.mouse.down();
        await page.mouse.move(vers[0] + aCote, vers[1], { steps: 5 });
        await page.mouse.up();
    };
    await allerA(page, 5);
    await gommer();
    expect((await lesPointeurs(page)).length).toBe(1);

    await allerA(page, finDuPassage(p) + 0.05);
    // La luciole garde sa grosseur à l'écran : agrandie deux fois, la vue ne la rend pas plus facile à toucher.
    const zoomer = (z) => page.evaluate((z) => window.modelisation.tableauOuvert().moteur.zoomer(z), z);
    await zoomer(2);
    await gommer(30);
    expect((await lesPointeurs(page)).length).toBe(1);
    await zoomer(0.5);
    await gommer();
    expect(await lesPointeurs(page)).toEqual([]);
    await allumees(page).toBe(0);
    await expect(barre(page).locator('.tableau-video-reperes i.pointeur')).toHaveCount(0);
    const moteur = (geste) => page.evaluate((g) => window.modelisation.tableauOuvert().moteur[g](), geste);
    await moteur('annuler');
    expect((await lesPointeurs(page)).length).toBe(1);
    await allumees(page).toBe(1);
    await moteur('retablir');
    await allumees(page).toBe(0);
    // Un passage gardé est un geste, que l'on annule aussi : il reste la vidéo.
    await moteur('annuler');
    await moteur('annuler');
    expect((await objets(page)).map((o) => o.k)).toEqual(['video']);
});

test('⭐ écriture cachée : un passage gardé ne se rejoue pas ; pointer ne la remontre pas, mais la luciole se voit', async ({ page }) => {
    await tableauNeuf(page);
    const p = await avecUnPassage(page);
    await allerA(page, finDuPassage(p));
    await allumees(page).toBe(1);
    await page.locator('#model-btn-cacher-ecrit').click();
    await allumees(page).toBe(0);
    const [x, y] = await pointSur(page, 0.4, 0.3);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await proche(page, x, y).toBeLessThan(1);
    await page.mouse.up();
    await expect(page.locator('#model-btn-cacher-ecrit')).toHaveAttribute('aria-pressed', 'true');
});

test('⭐ pendant qu\'on pointe, la lecture passe un marqueur sans s\'y arrêter ; ensuite elle s\'y arrête', async ({ page }) => {
    await tableauNeuf(page);
    await avecMarqueurs(page, [1.5, 4]);
    await choisirOutil(page, 'pointeur');
    await allerA(page, 1);
    await lire(page);
    await pointer(page, 0.8, 1.2);
    const etat = await lecteur(page);
    expect([etat.joue, etat.reel > 1.6]).toEqual([true, true]);
    await attendreArret(page);
    expect(Math.abs((await lecteur(page)).instant - 4)).toBeLessThan(0.01);
});

test('⭐ la vidéo s\'arrête pendant qu\'on pointe (fin du film) : le passage est gardé, la suite du geste n\'écrit rien', async ({ page }) => {
    await tableauNeuf(page);
    await poserVideo(page, AUTRE);
    await choisirOutil(page, 'pointeur');
    await allerA(page, 2.4);
    await lire(page);
    const [x, y] = await pointSur(page, 0.3, 0.5);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 20, y, { steps: 3 });
    await attendreArret(page);
    await expect.poll(async () => (await lesPointeurs(page)).length).toBe(1);
    await page.mouse.move(x + 90, y, { steps: 5 });
    await page.mouse.up();
    const tous = (await objets(page)).filter((o) => o.k !== 'video');
    expect(tous.map((o) => o.k)).toEqual(['pointeur']);
    // Le contact est resté immobile jusqu'à la fin : le temps qu'il est resté là est gardé.
    expect(finDuPassage(tous[0])).toBeGreaterThan(2.7);
});

test('⭐ la luciole suit la vidéo déplacée et la vue, à la même grosseur ; vidéo retirée ou copiée, son passage aussi', async ({ page }) => {
    await tableauNeuf(page);
    const p = await avecUnPassage(page);
    await allerA(page, finDuPassage(p) + 0.02);
    const enPlace = async () => {
        await expect.poll(async () => {
            const l = (await lucioles(page))[0], [x, y] = await pointSur(page, 0.7, 0.5);
            return l ? Math.hypot(l.x - x, l.y - y) : 999;
        }).toBeLessThan(3);
        expect(Math.round((await lucioles(page))[0].d)).toBe(24);
    };
    await enPlace();
    await page.evaluate(() => window.modelisation.tableauOuvert().moteur.zoomer(1.25));
    await enPlace();
    await page.evaluate(() => window.modelisation.tableauOuvert().moteur.zoomer(0.6));
    await enPlace();

    // Prise par la Sélection, déplacée : elle suit pendant le geste.
    await choisirOutil(page, 'selection');
    const [x, y] = await pointSur(page, 0.5, 0.2);
    await page.mouse.click(x, y);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 60, y + 30, { steps: 5 });
    await enPlace();
    await page.mouse.up();
    await enPlace();

    const moteur = (geste) => page.evaluate((g) => window.modelisation.tableauOuvert().moteur[g](), geste);
    await moteur('dupliquerSelection');
    const videos = (await lesVideos(page)).map((v) => v.id);
    expect((await lesPointeurs(page)).map((o) => o.sur)).toEqual(videos);
    await moteur('supprimerSelection');
    expect((await lesPointeurs(page)).length).toBe(1);
});
