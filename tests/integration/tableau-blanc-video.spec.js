// @ts-check
/**
 * Tableau blanc, lot C3-a (28 déc. 2026) : une vidéo de l'appareil posée sur le tableau, ses marqueurs, son retour
 * après un rechargement (js/tableau-blanc-video.js).
 *
 * Vidéos d'essai fabriquées (mires) : tests/fixtures/tableau-blanc-video/. `mire-6s.webm` : 320 × 180, 6 s, 24 images par
 * seconde, avec du son ; `autre-3s.webm` : 320 × 240, 3 s.
 * ⚠ Un canevas se lit par `expect.poll` : la peinture suit le geste d'une image de l'écran.
 * PAS éprouvé ici : Safari, l'iPad, le Pencil (essai de Grégoire).
 */
import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { attendreApplication } from './harness/attendre-application.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.resolve(__dirname, '../../index.html');
const F = path.resolve(__dirname, '../fixtures/tableau-blanc-video');
const MIRE = path.join(F, 'mire-6s.webm');
const AUTRE = path.join(F, 'autre-3s.webm');
const FAUX = path.resolve(__dirname, '../fixtures/tableau-blanc-images/faux.jpg');

test.use({ viewport: { width: 1180, height: 820 } });

const ESPACE = {
    trimestres: [{ id: 'h2027', nom: 'Hiver 2027', session: 'H', annee: '2027', actif: true }],
    trimestreActif: 'h2027',
    cours: [{ id: 'C_BANC_1', codeCours: '601-101', nomCours: 'Cours du banc' }],
    h2027_groupesCours: [{ id: 'GC_A', coursId: 'C_BANC_1', groupeNum: '00001', trimestreId: 'h2027', actif: true }]
};
const SCENE = '#model-tableau-scene';

/* ----- ouvrir ----- */

async function recharger(page) {
    await page.reload();
    await attendreApplication(page);
    await page.evaluate(() => { if (window.backupReminder) window.backupReminder.reporterApresMiseAJourDuCodex(); });
}

async function ouvrirLOutil(page) {
    await page.evaluate(() => { afficherSection('animation'); });
    await expect(page.locator('#model-toolbar')).toBeVisible();
}

async function tableauNeuf(page) {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(String(e)));
    // Les adresses blob: des fichiers choisis (les seules faites d'un File) : créées, libérées.
    await page.addInitScript(() => {
        const creer = URL.createObjectURL, liberer = URL.revokeObjectURL;
        const vives = new Set();
        URL.createObjectURL = function (o) { const u = creer.call(URL, o); if (o instanceof File) vives.add(u); return u; };
        URL.revokeObjectURL = function (u) { vives.delete(u); return liberer.call(URL, u); };
        window.__blobsVives = () => vives.size;
    });
    await page.goto(indexHtml);
    await attendreApplication(page);
    await page.evaluate(async (d) => { Object.keys(d).forEach((k) => db.setSync(k, d[k])); await db.flush(); }, ESPACE);
    await recharger(page);
    await ouvrirLOutil(page);
    await page.locator('#model-btn-tableaux').click();
    await page.locator('#model-menu-nouveau').click();
    await expect(page.locator(SCENE)).toBeVisible();
    await expect.poll(() => page.evaluate(() => !!window.modelisation.tableauOuvert())).toBe(true);
    return erreurs;
}

/* ----- lire l'état ----- */

const objets = (page) => page.evaluate(() => window.modelisation.tableauOuvert().moteur.contenu().objets);
const lesVideos = async (page) => (await objets(page)).filter((o) => o.k === 'video');
const lecteurs = (page) => page.evaluate(() => window.modelisation.tableauOuvert().moteur.videos());
const lecteur = async (page, rang = 0) => (await lecteurs(page))[rang];
const blobs = (page) => page.evaluate(() => window.__blobsVives());
const choisirOutil = (page, id) => page.evaluate((id) => { window.travauxOutils.setOutilActif(id); }, id);
/** Le nombre de pixels peints sur l'encre. */
const encre = (page) => page.evaluate(() => {
    const c = window.modelisation.tableauOuvert().moteur.couches().encre;
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++;
    return n;
});
async function attendreEnregistre(page) {
    await expect.poll(() => page.evaluate(() => window.modelisation.tableauOuvert().aEnregistrer), { timeout: 8000 }).toBe(false);
    await page.evaluate(() => db.flush());
}

/* ----- agir ----- */

const barre = (page, rang = 0) => page.locator('.tableau-video-barre').nth(rang);

async function poserVideo(page, fichier = MIRE) {
    const avant = (await lesVideos(page)).length;
    await page.locator('#model-btn-image').click();
    const attente = page.waitForEvent('filechooser');
    await page.locator('#model-image-video').click();
    await (await attente).setFiles(fichier);
    await expect.poll(async () => (await lesVideos(page)).length).toBe(avant + 1);
    await expect.poll(async () => { const l = await lecteurs(page); return l[l.length - 1].instant; }).not.toBeNull();
}

async function choisirDeNouveau(page, fichier, rang = 0) {
    const attente = page.waitForEvent('filechooser');
    await barre(page, rang).locator('.tableau-video-choisir').click();
    await (await attente).setFiles(fichier);
}

/** La barre du temps menée à `t` secondes, comme au doigt : elle glisse, puis se lâche. */
async function allerA(page, t, rang = 0) {
    await barre(page, rang).locator('input[type=range]').evaluate((el, t) => {
        const d = window.modelisation.tableauOuvert().moteur.contenu().objets.filter((o) => o.k === 'video')[0].duree;
        el.value = String(Math.round(t / d * Number(el.max)));
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
    }, t);
    await expect.poll(async () => (await lecteur(page, rang)).deplacement).toBe(false);
}

/** Un point de la scène, à (fx, fy) de la vidéo de rang donné. */
async function pointSur(page, fx, fy, rang = 0) {
    const r = await page.locator(SCENE + ' video').nth(rang).boundingBox();
    return [r.x + r.width * fx, r.y + r.height * fy];
}
async function tracer(page, de, vers) {
    await page.mouse.move(de[0], de[1]);
    await page.mouse.down();
    await page.mouse.move(vers[0], vers[1], { steps: 5 });
    await page.mouse.up();
}
/** Un trait du Stylo sur la vidéo, à la hauteur `fy`. */
async function ecrireSur(page, fy, rang = 0) {
    await choisirOutil(page, 'stylo');
    await tracer(page, await pointSur(page, 0.2, fy, rang), await pointSur(page, 0.6, fy, rang));
}
/** La vidéo posée, puis un trait à chacun de ces instants. */
async function avecMarqueurs(page, instants) {
    await poserVideo(page);
    for (let i = 0; i < instants.length; i++) { await allerA(page, instants[i]); await ecrireSur(page, 0.2 + i * 0.2); }
    await expect.poll(async () => (await lecteur(page)).marqueurs.length).toBe(instants.length);
}
const lire = (page, rang = 0) => barre(page, rang).locator('.tableau-video-lire').click();
const attendreArret = (page, rang = 0) => expect.poll(async () => (await lecteur(page, rang)).joue, { timeout: 9000 }).toBe(false);

test.beforeEach(({ page }) => { page.setDefaultTimeout(20000); });

/* ----- poser, écrire, revenir ----- */

test('⭐ poser, écrire à trois instants, recharger, rechoisir le fichier : chaque trait revient à son instant, et rien de la vidéo n\'est rangé', async ({ page }) => {
    const erreurs = await tableauNeuf(page);
    await avecMarqueurs(page, [1, 2.5, 4]);

    const [v] = await lesVideos(page);
    expect(Object.keys(v).sort()).toEqual(['duree', 'id', 'k', 'l', 'nom', 'r', 'taille', 'x', 'y']);
    expect([v.nom, v.duree, v.r]).toEqual(['mire-6s.webm', 6, 0.5625]);
    const traits = (await objets(page)).filter((o) => o.k === 'trait');
    expect(traits.map((t) => t.sur)).toEqual([v.id, v.id, v.id]);
    [1, 2.5, 4].forEach((t, i) => expect(Math.abs(traits[i].t - t)).toBeLessThan(0.01));

    // Entre deux marqueurs, rien ne se voit.
    await allerA(page, 3.2);
    await expect.poll(() => encre(page)).toBe(0);
    expect((await lecteur(page)).montre).toBeNull();

    // Ni fichier au magasin, ni octets dans la base.
    await attendreEnregistre(page);
    const range = await page.evaluate(async () => {
        const id = window.modelisation.tableauOuvert().id;
        const contenu = await db.get('h2027_tableauBlanc_' + id);
        return { images: db.getSync('h2027_imagesTableauBlanc', []), poids: JSON.stringify(contenu).length, blob: /blob:|data:/.test(JSON.stringify(contenu)) };
    });
    expect(range.images).toEqual([]);
    expect(range.poids).toBeLessThan(5000);
    expect(range.blob).toBe(false);

    await recharger(page);
    await ouvrirLOutil(page);
    await expect.poll(() => page.evaluate(() => !!window.modelisation.tableauOuvert())).toBe(true);
    await expect(page.locator(SCENE + ' video')).toHaveCount(0);
    await expect(barre(page).locator('.tableau-video-choisir')).toHaveText('Choisir de nouveau');
    await expect.poll(() => encre(page)).toBe(0);

    const avant = JSON.stringify(await objets(page));
    await choisirDeNouveau(page, MIRE);
    await expect.poll(async () => (await lecteur(page)).instant).not.toBeNull();
    await expect(page.locator('#overlay-ui-dialogue')).toHaveCount(0);
    expect(JSON.stringify(await objets(page))).toBe(avant);

    for (const t of traits) {
        await barre(page).locator('.tableau-video-suivant').click();
        await expect.poll(async () => (await lecteur(page)).montre).toBe(t.t);
        await expect.poll(() => encre(page)).toBeGreaterThan(50);
    }
    await expect(barre(page).locator('.tableau-video-suivant')).toBeDisabled();
    expect(erreurs).toEqual([]);
});

test('⭐ un autre fichier avertit : Annuler ne change rien ; « Utiliser ce fichier » le prend, sur la copie aussi, et Annuler le défait', async ({ page }) => {
    await tableauNeuf(page);
    await avecMarqueurs(page, [1]);
    await page.evaluate(() => { const m = window.modelisation.tableauOuvert().moteur; m.zoomCent(); });
    await choisirOutil(page, 'selection');
    const p = await pointSur(page, 0.9, 0.9);
    await page.mouse.click(p[0], p[1]);
    await page.evaluate(() => window.modelisation.tableauOuvert().moteur.dupliquerSelection());
    expect((await lesVideos(page)).length).toBe(2);
    await attendreEnregistre(page);
    await recharger(page);
    await ouvrirLOutil(page);
    await expect(barre(page).locator('.tableau-video-choisir')).toBeVisible();

    const avant = JSON.stringify(await objets(page));
    await choisirDeNouveau(page, AUTRE, 1);
    const fenetre = page.locator('#overlay-ui-dialogue');
    await expect(fenetre).toContainText('mire-6s.webm');
    await expect(fenetre).toContainText('autre-3s.webm');
    await fenetre.getByRole('button', { name: 'Annuler' }).click();
    expect(JSON.stringify(await objets(page))).toBe(avant);
    await expect(page.locator(SCENE + ' video')).toHaveCount(0);

    await choisirDeNouveau(page, AUTRE, 1);
    await fenetre.getByRole('button', { name: 'Utiliser ce fichier' }).click();
    await expect(page.locator(SCENE + ' video')).toHaveCount(2);
    expect((await lesVideos(page)).map((v) => [v.nom, v.r])).toEqual([['autre-3s.webm', 0.75], ['autre-3s.webm', 0.75]]);
    await page.evaluate(() => window.travauxAnnotation.annuler());
    expect(JSON.stringify(await objets(page))).toBe(avant);
    await expect(page.locator(SCENE + ' video')).toHaveCount(0);
});

test('un fichier que le navigateur ne lit pas : dit, rien n\'est posé, aucune adresse ne reste', async ({ page }) => {
    await tableauNeuf(page);
    await page.locator('#model-btn-image').click();
    const attente = page.waitForEvent('filechooser');
    await page.locator('#model-image-video').click();
    await (await attente).setFiles({ name: 'film.mp4', mimeType: 'video/mp4', buffer: fs.readFileSync(FAUX) });
    await expect(page.locator('.notification-erreur').last()).toContainText('Vidéo non posée');
    expect(await lesVideos(page)).toEqual([]);
    expect(await blobs(page)).toBe(0);
});

test('⭐ sans son fichier, on n\'écrit pas sur la vidéo : le tableau se déplace, et c\'est dit une fois', async ({ page }) => {
    await tableauNeuf(page);
    await poserVideo(page);
    await attendreEnregistre(page);
    await recharger(page);
    await ouvrirLOutil(page);
    await expect(barre(page).locator('.tableau-video-choisir')).toBeVisible();
    await choisirOutil(page, 'stylo');
    const s = await page.locator(SCENE).boundingBox();
    const [v] = await lesVideos(page);
    const vue = await page.evaluate(() => window.modelisation.tableauOuvert().moteur.vue());
    const x = s.x + (v.x + 20 - vue.x) * vue.z, y = s.y + (v.y + 20 - vue.y) * vue.z;
    await tracer(page, [x, y], [x + 60, y + 30]);
    await tracer(page, [x + 60, y + 30], [x, y]);
    expect((await objets(page)).length).toBe(1);
    await expect(page.locator('.notification-info', { hasText: 'Fichier de la vidéo à choisir' })).toHaveCount(1);
    // À côté de la vidéo, on écrit.
    await tracer(page, [s.x + 30, s.y + 500], [s.x + 90, s.y + 520]);
    expect((await objets(page)).length).toBe(2);
    expect((await objets(page))[1].sur).toBeUndefined();
});

test('⭐ trimestre clos : « Vidéo… » ne s\'ouvre pas ; un autre fichier se lit sans que rien ne s\'écrive', async ({ page }) => {
    const objetsClos = [
        { id: 'v', k: 'video', nom: 'perdu.mp4', taille: 999, duree: 6, x: 100, y: 60, l: 480, r: 0.5625 },
        { id: 'a', k: 'trait', o: 'stylo', c: '#cc0000', e: 4, sur: 'v', sl: 480, t: 1, p: [40, 40, 0, 200, 60, 0] }
    ];
    await page.goto(indexHtml);
    await attendreApplication(page);
    await page.evaluate(async (d) => { Object.keys(d).forEach((k) => db.setSync(k, d[k])); await db.flush(); }, {
        trimestres: [{ id: 'a2026', nom: 'Automne 2026', session: 'A', annee: '2026', actif: true, archive: true }],
        trimestreActif: 'a2026', cours: ESPACE.cours,
        a2026_groupesCours: [{ id: 'GC_AUT', coursId: 'C_BANC_1', groupeNum: '00009', trimestreId: 'a2026', actif: true }],
        a2026_tableauxBlancs: [{ id: 'TB_CLOS', nom: 'Analyse', fond: 'vierge', groupeCoursId: 'GC_AUT', dateCreation: '2026-10-01T12:00:00Z', dateModification: '2026-10-01T12:00:00Z' }],
        a2026_tableauBlanc_TB_CLOS: { version: 1, objets: objetsClos }
    });
    await recharger(page);
    await ouvrirLOutil(page);
    await page.locator('#model-btn-tableaux').click();
    await page.locator('#model-tableaux-dropdown [data-action="modelisation.ouvrirTableau"]').click();
    let selecteurs = 0;
    page.on('filechooser', () => { selecteurs++; });
    await expect(barre(page).locator('.tableau-video-choisir')).toBeVisible();
    await page.locator('#model-btn-image').click();
    await page.locator('#model-image-video').click();
    expect(selecteurs).toBe(0);

    await choisirDeNouveau(page, MIRE);
    await page.locator('#overlay-ui-dialogue').getByRole('button', { name: 'Utiliser ce fichier' }).click();
    await expect.poll(async () => (await lecteur(page)).instant).not.toBeNull();
    await barre(page).locator('.tableau-video-suivant').click();
    await expect.poll(() => encre(page)).toBeGreaterThan(50);
    expect(await objets(page)).toEqual(objetsClos);
    expect(await page.evaluate(() => window.modelisation.tableauOuvert().aEnregistrer)).toBe(false);
});

/* ----- lire ----- */

test('⭐ la lecture s\'arrête à chaque marqueur et montre ce qui y est écrit ; écrit caché, elle passe', async ({ page }) => {
    await tableauNeuf(page);
    await avecMarqueurs(page, [1, 1.8]);
    const [a, b] = (await lecteur(page)).marqueurs;
    await allerA(page, 0.3);
    await expect.poll(() => encre(page)).toBe(0);
    await page.evaluate(() => {   // jusqu'où le film est allé avant de s'arrêter
        const v = document.querySelector('#model-tableau-scene video');
        window.__plusLoin = 0;
        v.addEventListener('timeupdate', () => { window.__plusLoin = Math.max(window.__plusLoin, v.currentTime); });
    });
    await lire(page);
    await expect.poll(async () => (await lecteur(page)).joue).toBe(true);
    await attendreArret(page);
    expect((await lecteur(page)).montre).toBe(a);
    expect(await page.evaluate(() => window.__plusLoin)).toBeLessThan(b);
    await expect.poll(() => encre(page)).toBeGreaterThan(50);
    await lire(page);
    await expect.poll(() => encre(page)).toBe(0);   // rien d'écrit pendant la lecture
    await attendreArret(page);
    expect((await lecteur(page)).montre).toBe(b);

    await allerA(page, 0.6);
    await page.locator('#model-btn-cacher-ecrit').click();
    await lire(page);
    await expect.poll(async () => (await lecteur(page)).instant, { timeout: 9000 }).toBeGreaterThan(2.1);
    expect((await lecteur(page)).joue).toBe(true);
});

test('la barre du temps se colle aux marqueurs ; « précédent » et « suivant » sautent de l\'un à l\'autre', async ({ page }) => {
    await tableauNeuf(page);
    await avecMarqueurs(page, [1, 2.5, 4]);
    const m = (await lecteur(page)).marqueurs;
    await allerA(page, m[1] + 0.09);
    expect((await lecteur(page)).montre).toBe(m[1]);
    await barre(page).locator('.tableau-video-precedent').click();
    await expect.poll(async () => (await lecteur(page)).montre).toBe(m[0]);
    await expect(barre(page).locator('.tableau-video-precedent')).toBeDisabled();
    await barre(page).locator('.tableau-video-suivant').click();
    await barre(page).locator('.tableau-video-suivant').click();
    await expect.poll(async () => (await lecteur(page)).montre).toBe(m[2]);
    await expect(barre(page).locator('.tableau-video-reperes i')).toHaveCount(3);
});

test('⭐ écrire sur une vidéo qui joue l\'arrête ; ce qui est écrit au même endroit du film rejoint le même marqueur', async ({ page }) => {
    await tableauNeuf(page);
    await poserVideo(page);
    await lire(page);
    await expect.poll(async () => (await lecteur(page)).instant).toBeGreaterThan(0.4);
    await ecrireSur(page, 0.3);
    expect((await lecteur(page)).joue).toBe(false);
    const premier = (await objets(page))[1].t;
    expect(premier).toBeGreaterThan(0.4);
    await expect.poll(() => encre(page)).toBeGreaterThan(50);
    // Une forme, puis un texte, sans bouger du marqueur.
    await choisirOutil(page, 'fleche');
    await tracer(page, await pointSur(page, 0.2, 0.7), await pointSur(page, 0.5, 0.8));
    await choisirOutil(page, 'texte');
    const p = await pointSur(page, 0.6, 0.5);
    await page.mouse.click(p[0], p[1]);
    await page.locator('.tableau-zone-texte').fill('Contre-plongée');
    await page.keyboard.press('Escape');
    const o = await objets(page);
    expect(o.slice(1).map((x) => x.k)).toEqual(['trait', 'forme', 'texte']);
    expect(o.slice(1).map((x) => x.t)).toEqual([premier, premier, premier]);
    expect((await lecteur(page)).marqueurs).toEqual([premier]);

    // Ailleurs dans le film, ce qui ne se voit pas ne se prend pas.
    await allerA(page, 5);
    await choisirOutil(page, 'selection');
    await page.mouse.click(p[0] + 10, p[1]);
    expect(await page.evaluate(() => window.modelisation.tableauOuvert().moteur.selection().map((x) => x.k))).toEqual(['video']);
});

test('une seule vidéo joue à la fois ; à la fin, « Lire » repart du début', async ({ page }) => {
    await tableauNeuf(page);
    await poserVideo(page);
    await poserVideo(page, AUTRE);
    await lire(page, 0);
    await expect.poll(async () => (await lecteurs(page)).map((l) => l.joue)).toEqual([true, false]);
    await lire(page, 1);
    await expect.poll(async () => (await lecteurs(page)).map((l) => l.joue)).toEqual([false, true]);
    await attendreArret(page, 1);
    expect((await lecteur(page, 1)).instant).toBeGreaterThan(2.8);
    await lire(page, 1);
    await expect.poll(async () => { const l = await lecteur(page, 1); return l.joue && l.instant < 1.5; }).toBe(true);
});

/* ----- la place, la page, la mémoire ----- */

test('⭐ déplacée, agrandie et retournée en lecture, la vidéo suit son objet ; ce qui est écrit dessus aussi', async ({ page }) => {
    await tableauNeuf(page);
    await avecMarqueurs(page, [1]);
    const cale = async () => page.evaluate(() => {
        const m = window.modelisation.tableauOuvert().moteur, v = m.vue();
        const o = m.contenu().objets.filter((x) => x.k === 'video')[0];
        const s = document.getElementById('model-tableau-scene').getBoundingClientRect();
        const r = document.querySelector('#model-tableau-scene video').getBoundingClientRect();
        const l = document.querySelector('#model-tableau-scene video').classList.length;
        return [r.left - s.left - (o.x - v.x) * v.z, r.top - s.top - (o.y - v.y) * v.z, r.width - o.l * v.z, r.height - o.l * o.r * v.z].every((e) => Math.abs(e) < 1) && l === 0;
    });
    await expect.poll(cale).toBe(true);
    await lire(page);
    await choisirOutil(page, 'selection');
    const avant = (await lesVideos(page))[0];
    await tracer(page, await pointSur(page, 0.5, 0.5), await pointSur(page, 0.7, 0.8));
    const apres = (await lesVideos(page))[0];
    expect(apres.x).toBeGreaterThan(avant.x + 20);
    await expect.poll(cale).toBe(true);
    expect((await lecteur(page)).joue).toBe(true);
    const coin = await pointSur(page, 1, 1);
    await tracer(page, coin, [coin[0] + 80, coin[1] + 45]);
    expect((await lesVideos(page))[0].l).toBeGreaterThan(apres.l + 40);
    await expect.poll(cale).toBe(true);
    await page.evaluate(() => window.modelisation.tableauOuvert().moteur.zoomer(1.5));
    await expect.poll(cale).toBe(true);
    const b = await barre(page).boundingBox();
    const s = await page.locator(SCENE).boundingBox();
    expect(b.x).toBeGreaterThanOrEqual(s.x);
    expect(b.x + b.width).toBeLessThanOrEqual(s.x + s.width);
    expect(b.y + b.height).toBeLessThanOrEqual(s.y + s.height);
    for (const c of await barre(page).locator('button').all()) { const r = await c.boundingBox(); expect(Math.min(r.width, r.height)).toBeGreaterThanOrEqual(44); }
});

test('⭐ page cachée : la vidéo s\'arrête ; vidéo retirée ou tableau fermé en lecture : son adresse est libérée', async ({ page }) => {
    const erreurs = await tableauNeuf(page);
    await poserVideo(page);
    expect(await blobs(page)).toBe(1);
    await lire(page);
    await expect.poll(async () => (await lecteur(page)).joue).toBe(true);
    await page.evaluate(() => {
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
        document.dispatchEvent(new Event('visibilitychange'));
        delete document.hidden;
    });
    expect((await lecteur(page)).joue).toBe(false);

    await lire(page);
    await page.evaluate(() => { const m = window.modelisation.tableauOuvert().moteur; m.supprimerSelection(); });
    await expect(page.locator(SCENE + ' video')).toHaveCount(0);
    expect(await blobs(page)).toBe(0);
    // Annuler la remet, avec son fichier.
    await page.evaluate(() => window.travauxAnnotation.annuler());
    await expect.poll(async () => (await lecteur(page)).instant).not.toBeNull();
    expect(await blobs(page)).toBe(1);

    await lire(page);
    const id = await page.evaluate(() => window.modelisation.tableauOuvert().id);
    await page.evaluate(() => window.modelisation.fermer());
    expect(await blobs(page)).toBe(0);
    await expect(page.locator('.tableau-video-barre, .tableau-videos')).toHaveCount(0);
    // Sans recharger la page, le tableau rouvert retrouve son fichier.
    await page.evaluate((id) => window.modelisation.ouvrirTableau(id), id);
    await expect.poll(async () => { const l = await lecteur(page); return l && l.instant; }).not.toBeNull();
    expect(erreurs).toEqual([]);
});

test('⭐ la petite vue d\'un modèle montre le cadre, sans ouvrir de vidéo ; elle suit une vidéo du tableau', async ({ page }) => {
    await tableauNeuf(page);
    await avecMarqueurs(page, [1]);
    const vue = await page.evaluate(async () => {
        const creees = [];
        const origine = URL.createObjectURL;
        URL.createObjectURL = function (o) { if (o instanceof File) creees.push(o.name); return origine.call(URL, o); };
        const blob = await window.TableauBlancBibliotheque.dessinerVue(window.modelisation.tableauOuvert().moteur.contenu(), 'vierge', async () => null);
        URL.createObjectURL = origine;
        const b = await createImageBitmap(blob);
        const c = document.createElement('canvas');
        c.width = b.width; c.height = b.height;
        const x = c.getContext('2d');
        x.drawImage(b, 0, 0);
        return { creees, centre: Array.from(x.getImageData(b.width / 2, b.height / 2, 1, 1).data) };
    });
    expect(vue.creees).toEqual([]);
    expect(vue.centre[0]).toBeLessThan(80);   // le cadre sombre
});

/* ----- la politique de contenu ----- */

test('⭐ aucune vidéo du web ne se charge : la politique de contenu ne permet que l\'appareil', async ({ page }) => {
    await tableauNeuf(page);
    const refus = await page.evaluate(() => new Promise((r) => {
        document.addEventListener('securitypolicyviolation', (e) => r(e.effectiveDirective), { once: true });
        const v = document.createElement('video');
        v.src = 'https://example.com/film.mp4';
        v.load();
        setTimeout(() => r('aucun refus'), 5000);
    }));
    expect(refus).toBe('media-src');
});
