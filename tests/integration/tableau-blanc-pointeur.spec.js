// @ts-check
/**
 * Tableau blanc, lot C3-b (29 déc. 2026) : le pointeur éphémère, tracé pendant la lecture d'une vidéo, effacé après
 * quelques secondes et rejoué au même moment du film (js/tableau-blanc-pointeur.js).
 *
 * ⚠ Un canevas se lit par `expect.poll` : la peinture suit le geste d'une image de l'écran.
 * PAS éprouvé ici : Safari, l'iPad, le Pencil (essai de Grégoire).
 */
import { test, expect } from '@playwright/test';
import { SCENE, AUTRE, MIRE, recharger, ouvrirLOutil, tableauNeuf, objets, lesVideos, lecteur, choisirOutil, attendreEnregistre, barre, poserVideo, choisirDeNouveau, allerA, pointSur, avecMarqueurs, lire, attendreArret } from './harness/tableau-blanc-video.js';

test.use({ viewport: { width: 1180, height: 820 } });
test.beforeEach(({ page }) => { page.setDefaultTimeout(20000); });

const lesPointeurs = async (page) => (await objets(page)).filter((o) => o.k === 'pointeur');
/** Les pixels peints par le pointeur, et la boîte qu'ils occupent, en px de canevas ; `n` vaut 0 quand rien ne se voit. */
const peint = (page) => page.evaluate(() => {
    const c = document.querySelector('.tableau-couche-pointeur');
    if (!c.width) return { n: 0, x1: 0, x2: 0 };
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let n = 0, x1 = Infinity, x2 = -Infinity;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 0) { n++; const x = ((i - 3) / 4) % c.width; x1 = Math.min(x1, x); x2 = Math.max(x2, x); }
    return { n, x1: n ? x1 : 0, x2: n ? x2 : 0 };
});
const seVoit = (page) => expect.poll(async () => (await peint(page)).n > 0);
/** Le bouton du Stylo : une famille de deux traits quand une vidéo est sur le tableau. */
const boutonStylo = (page) => page.locator('#travaux-barre2-stylo');
const menuStylo = (page) => page.locator('#travaux-barre2-pop-stylo');
/** Par la barre, comme au doigt : le Stylo, puis son menu, puis « Stylo » ou « Pointeur » ; la durée d'abord, s'il y en a une. */
async function choisirTrait(page, trait, duree) {
    await choisirOutil(page, 'selection');
    await boutonStylo(page).click();
    await expect(menuStylo(page)).toBeHidden();
    await boutonStylo(page).click();
    if (duree) await page.locator('#model-pointeur-duree').selectOption(duree);
    await menuStylo(page).locator(`[data-trait-stylo="${trait}"]`).click();
    await expect(menuStylo(page)).toBeHidden();
}

/**
 * Le stylo passe de (0,2) à (0,7) de la vidéo, à la hauteur `fy`, pendant que le film avance de `avance` secondes ;
 * 0 : d'un coup, sans attendre le film (un geste qui l'arrête).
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
/** Une vidéo, « Pointeur » allumé à `duree` secondes, un trait tracé vers 1 s du film ; la vidéo arrêtée ensuite. */
async function avecUnPointeur(page, duree = '1') {
    await poserVideo(page);
    await choisirTrait(page, 'pointeur', duree);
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
const finDuTrace = (p) => p.t + p.p[p.p.length - 1] / 1000;

test('⭐ tracé en lecture, il n\'arrête pas la vidéo, s\'efface, et reparaît au même moment, après un rechargement aussi', async ({ page }) => {
    const erreurs = await tableauNeuf(page);
    const p = await avecUnPointeur(page);
    const [v] = await lesVideos(page);
    expect([p.sur, p.sl, p.d]).toEqual([v.id, v.l, 1]);
    expect(p.t).toBeGreaterThan(0.95);
    expect(p.t).toBeLessThan(2);
    const dureeDuTrace = finDuTrace(p) - p.t;
    expect(dureeDuTrace).toBeGreaterThan(0.5);
    expect(dureeDuTrace).toBeLessThan(2);
    // Il n'est pas un marqueur : la lecture ne s'y arrêtera pas. La barre du temps le montre à part.
    expect((await lecteur(page)).marqueurs).toEqual([]);
    await expect(barre(page).locator('.tableau-video-reperes i.pointeur')).toHaveCount(1);

    const verifier = async () => {
        await allerA(page, p.t - 0.2);
        await seVoit(page).toBe(false);
        await allerA(page, finDuTrace(p) + 0.05);
        await seVoit(page).toBe(true);
        await allerA(page, finDuTrace(p) + 1.1);
        await seVoit(page).toBe(false);
        // En arrière : ce qu'on voit est ce qui se voyait à ce moment du film.
        await allerA(page, p.t + 0.3);
        await seVoit(page).toBe(true);
    };
    // Le trait est tracé depuis plusieurs secondes : ce qui revient suit le film, pas l'horloge.
    await verifier();

    await attendreEnregistre(page);
    await recharger(page);
    await ouvrirLOutil(page);
    await expect(barre(page).locator('.tableau-video-choisir')).toBeVisible();
    await seVoit(page).toBe(false);
    await choisirDeNouveau(page, MIRE);
    await expect.poll(async () => (await lecteur(page)).instant).not.toBeNull();
    await verifier();

    // En lecture : il paraît, puis s'efface sans qu'on touche à rien.
    await allerA(page, p.t - 0.3);
    await lire(page);
    await seVoit(page).toBe(true);
    await seVoit(page).toBe(false);
    expect((await lecteur(page)).reel).toBeGreaterThan(finDuTrace(p) + 0.9);
    expect(erreurs).toEqual([]);
});

test('⭐ « Pointeur », sous le Stylo, n\'est offert qu\'avec une vidéo ; éteint, ou vidéo arrêtée, le Stylo écrit et pose un marqueur', async ({ page }) => {
    await tableauNeuf(page);
    // Sans vidéo, le Stylo est un bouton simple : pas de menu à ouvrir.
    await expect(page.locator('#travaux-barre2-annoter [data-outil="stylo"]')).toBeVisible();
    await expect(boutonStylo(page)).toHaveCount(0);
    await poserVideo(page);
    await expect(boutonStylo(page)).toHaveAttribute('data-montre', 'stylo');

    // Éteint : écrire arrête la vidéo.
    await choisirOutil(page, 'stylo');
    await allerA(page, 1);
    await lire(page);
    await pointer(page, 0.3, 0);
    await attendreArret(page);
    expect((await lecteur(page)).marqueurs.length).toBe(1);

    // Allumé : le Stylo vient en main, la durée se règle ; vidéo arrêtée, il écrit.
    await choisirOutil(page, 'gomme');
    await boutonStylo(page).click();
    await boutonStylo(page).click();
    await expect(menuStylo(page).locator('[data-trait-stylo="stylo"]')).toHaveClass(/actif/);
    await expect(page.locator('#model-pointeur-duree')).toHaveValue('3');
    await menuStylo(page).locator('[data-trait-stylo="pointeur"]').click();
    expect(await page.evaluate(() => window.travauxOutils.getOutilActif().id)).toBe('stylo');
    await expect(boutonStylo(page)).toHaveAttribute('data-montre', 'pointeur');
    await expect(boutonStylo(page)).toHaveAttribute('aria-label', /^Pointeur/);
    await expect(boutonStylo(page)).toHaveClass(/actif/);
    await expect(menuStylo(page).locator('[data-trait-stylo="pointeur"]')).toHaveClass(/actif/);
    await allerA(page, 4);
    await pointer(page, 0.6, 0);
    expect((await lecteur(page)).marqueurs.length).toBe(2);
    expect(await lesPointeurs(page)).toEqual([]);

    // Un autre outil arrête la vidéo, comme avant.
    await allerA(page, 2);
    await choisirOutil(page, 'rectangle');
    await lire(page);
    const [x, y] = await pointSur(page, 0.3, 0.6);
    await page.mouse.move(x, y);
    await page.mouse.down();
    expect((await lecteur(page)).joue).toBe(false);
    await page.mouse.move(x + 60, y + 30, { steps: 3 });
    await page.mouse.up();
    expect(await lesPointeurs(page)).toEqual([]);

    // La vidéo retirée : plus de pointeur à offrir.
    await page.evaluate(() => { const m = window.modelisation.tableauOuvert().moteur; m.toutEffacer(); });
    await expect(boutonStylo(page)).toHaveCount(0);
    await expect(page.locator('#travaux-barre2-annoter [data-outil="stylo"]')).toBeVisible();
});

test('⭐ le Stylo repris garde son dernier trait ; « Stylo » dans son menu éteint le pointeur', async ({ page }) => {
    await tableauNeuf(page);
    await poserVideo(page);
    await choisirTrait(page, 'pointeur');
    const allume = () => page.evaluate(() => window.modelisation.tableauOuvert().moteur.pointeur().allume);
    await choisirOutil(page, 'gomme');
    await boutonStylo(page).click();
    expect(await allume()).toBe(true);
    await choisirTrait(page, 'stylo');
    expect(await allume()).toBe(false);
    await expect(boutonStylo(page)).toHaveAttribute('data-montre', 'stylo');

    // Le tableau fermé : Annoter, qui partage ces outils, ne montre pas de pointeur.
    const outils = () => page.evaluate(() => window.travauxOutils.genererHTMLPalette());
    expect(await outils()).toContain('data-trait-stylo');
    await page.locator('#model-btn-fermer').click();
    await page.waitForFunction(() => !window.modelisation.tableauOuvert());
    expect(await outils()).not.toContain('data-trait-stylo');
});

test('⭐ barre détachée en palette, étendue ou compacte : « Pointeur » et sa durée y sont, avec une vidéo seulement', async ({ page }) => {
    await tableauNeuf(page);
    await page.locator('#travaux-btn-detacher-barre').click();
    const palette = page.locator('#travaux-palette-flottante');
    await expect(palette.locator('[data-outil="stylo"]')).toBeVisible();
    await expect(palette.locator('[data-trait-stylo]')).toHaveCount(0);
    await poserVideo(page);
    const allume = () => page.evaluate(() => window.modelisation.tableauOuvert().moteur.pointeur());
    for (const version of ['etendue', 'compacte']) {
        await page.evaluate((v) => window.travauxOutils.definirVersionPalette('travaux-palette-flottante', v), version === 'compacte');
        await expect(palette).toHaveClass(version === 'compacte' ? /annotation-compacte/ : /^(?!.*annotation-compacte)/);
        await palette.locator('[data-trait-stylo="pointeur"]').click();
        await palette.locator('#model-pointeur-duree').selectOption(version === 'compacte' ? '10' : '5');
        await expect(palette.locator('[data-trait-stylo="pointeur"]')).toHaveClass(/actif/);
        await expect(palette.locator('[data-trait-stylo="stylo"]')).not.toHaveClass(/actif/);
        expect(await allume()).toEqual({ allume: true, duree: version === 'compacte' ? 10 : 5 });
        await palette.locator('[data-trait-stylo="stylo"]').click();
        await expect(palette.locator('[data-trait-stylo="stylo"]')).toHaveClass(/actif/);
        expect((await allume()).allume).toBe(false);
    }
});

test('⭐ la Gomme l\'enlève quand il est à l\'écran, pas autrement ; Annuler le remet, Rétablir le retire', async ({ page }) => {
    await tableauNeuf(page);
    const p = await avecUnPointeur(page);
    const gommer = async () => {
        await choisirOutil(page, 'gomme');
        const de = await pointSur(page, 0.6, 0.4), vers = await pointSur(page, 0.6, 0.6);
        await page.mouse.move(de[0], de[1]);
        await page.mouse.down();
        await page.mouse.move(vers[0], vers[1], { steps: 5 });
        await page.mouse.up();
    };
    await allerA(page, 5);
    await gommer();
    expect((await lesPointeurs(page)).length).toBe(1);

    await allerA(page, finDuTrace(p) + 0.05);
    await gommer();
    expect(await lesPointeurs(page)).toEqual([]);
    await seVoit(page).toBe(false);
    await expect(barre(page).locator('.tableau-video-reperes i.pointeur')).toHaveCount(0);
    const moteur = (geste) => page.evaluate((g) => window.modelisation.tableauOuvert().moteur[g](), geste);
    await moteur('annuler');
    expect((await lesPointeurs(page)).length).toBe(1);
    await seVoit(page).toBe(true);
    await moteur('retablir');
    await seVoit(page).toBe(false);
    // Tracer est un geste, que l'on annule aussi : il reste la vidéo.
    await moteur('annuler');
    await moteur('annuler');
    expect((await objets(page)).map((o) => o.k)).toEqual(['video']);
});

test('⭐ écriture cachée : il ne se rejoue pas ; pointer la remontre', async ({ page }) => {
    await tableauNeuf(page);
    const p = await avecUnPointeur(page);
    await allerA(page, finDuTrace(p));
    await seVoit(page).toBe(true);
    await page.locator('#model-btn-cacher-ecrit').click();
    await seVoit(page).toBe(false);
    await allerA(page, 3);
    await lire(page);
    await pointer(page, 0.3, 0.3);
    await expect(page.locator('#model-btn-cacher-ecrit')).toHaveAttribute('aria-pressed', 'false');
    expect((await lesPointeurs(page)).length).toBe(2);
});

test('⭐ pendant qu\'on pointe, la lecture passe un marqueur sans s\'y arrêter ; ensuite elle s\'y arrête', async ({ page }) => {
    await tableauNeuf(page);
    await avecMarqueurs(page, [1.5, 4]);
    await choisirTrait(page, 'pointeur');
    await allerA(page, 1);
    await lire(page);
    await pointer(page, 0.8, 1.2);
    const etat = await lecteur(page);
    expect([etat.joue, etat.reel > 1.6]).toEqual([true, true]);
    await attendreArret(page);
    expect(Math.abs((await lecteur(page)).instant - 4)).toBeLessThan(0.01);
});

test('⭐ la vidéo s\'arrête pendant qu\'on pointe (fin du film) : le trait est gardé, la suite du geste n\'écrit rien', async ({ page }) => {
    await tableauNeuf(page);
    await poserVideo(page, AUTRE);
    await choisirTrait(page, 'pointeur');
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
    // Le contact est resté immobile jusqu'à la fin : sa tête est restée à l'écran, sans un mouvement.
    expect(finDuTrace(tous[0])).toBeGreaterThan(2.7);
});

test('⭐ le trait suit la vidéo déplacée et agrandie, et la vue ; retirée, elle l\'emporte ; copiée, elle le garde', async ({ page }) => {
    await tableauNeuf(page);
    const p = await avecUnPointeur(page, '10');
    await allerA(page, finDuTrace(p) + 0.5);
    await seVoit(page).toBe(true);
    const ecart = async () => {
        const v = await page.locator(SCENE + ' video').first().boundingBox(), s = await page.locator(SCENE).boundingBox(), c = await peint(page);
        return [(c.x1 - (v.x - s.x)) / v.width, (c.x2 - (v.x - s.x)) / v.width];
    };
    const depart = await ecart();
    expect(Math.abs(depart[0] - 0.2)).toBeLessThan(0.02);
    expect(Math.abs(depart[1] - 0.7)).toBeLessThan(0.02);
    const proche = () => expect.poll(async () => { const e = await ecart(); return Math.max(Math.abs(e[0] - depart[0]), Math.abs(e[1] - depart[1])); });

    await page.evaluate(() => window.modelisation.tableauOuvert().moteur.zoomer(1.25));
    await proche().toBeLessThan(0.01);
    await page.evaluate(() => window.modelisation.tableauOuvert().moteur.zoomer(0.6));
    await proche().toBeLessThan(0.01);

    // Prise par la Sélection, déplacée : le trait suit pendant le geste.
    await choisirOutil(page, 'selection');
    const [x, y] = await pointSur(page, 0.5, 0.2);
    await page.mouse.click(x, y);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 60, y + 30, { steps: 5 });
    await proche().toBeLessThan(0.01);
    await page.mouse.up();
    await proche().toBeLessThan(0.01);

    const moteur = (geste) => page.evaluate((g) => window.modelisation.tableauOuvert().moteur[g](), geste);
    await moteur('dupliquerSelection');
    const videos = (await lesVideos(page)).map((v) => v.id);
    expect((await lesPointeurs(page)).map((o) => o.sur)).toEqual(videos);
    await moteur('supprimerSelection');
    expect((await lesPointeurs(page)).length).toBe(1);
});
