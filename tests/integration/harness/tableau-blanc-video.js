// @ts-check
/**
 * Tableau blanc, lots C3-a et C3-b : ouvrir un tableau, y poser une vidéo d'essai, la mener et écrire dessus.
 * Commun à tableau-blanc-video.spec.js et tableau-blanc-pointeur.spec.js.
 */
import { expect } from '@playwright/test';
import path from 'path';
import { fileURLToPath } from 'url';
import { existsSync } from 'node:fs';
import { attendreApplication } from './attendre-application.js';
import { fichiersEnBaseSousWebkit } from './fichiers-en-base-webkit.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const indexHtml = 'file://' + path.resolve(__dirname, '../../../index.html');
export const F = path.resolve(__dirname, '../../fixtures/tableau-blanc-video');
export const MIRE = path.join(F, 'mire-6s.webm');
export const AUTRE = path.join(F, 'autre-3s.webm');
export const FAUX = path.resolve(__dirname, '../../fixtures/tableau-blanc-images/faux.jpg');

export const ESPACE = {
    trimestres: [{ id: 'h2027', nom: 'Hiver 2027', session: 'H', annee: '2027', actif: true }],
    trimestreActif: 'h2027',
    cours: [{ id: 'C_BANC_1', codeCours: '601-101', nomCours: 'Cours du banc' }],
    h2027_groupesCours: [{ id: 'GC_A', coursId: 'C_BANC_1', groupeNum: '00001', trimestreId: 'h2027', actif: true }]
};
export const SCENE = '#model-tableau-scene';

/* ----- ouvrir ----- */

export async function recharger(page) {
    await page.reload();
    await attendreApplication(page);
    await page.evaluate(() => { if (window.backupReminder) window.backupReminder.reporterApresMiseAJourDuCodex(); });
}

export async function ouvrirLOutil(page) {
    await page.evaluate(() => { afficherSection('animation'); });
    await expect(page.locator('#model-toolbar')).toBeVisible();
}

/** Sert le dépôt en http ; rend l'adresse à passer à `tableauNeuf`. Un fichier absent : 404 (WebKit demande aussi le service worker). */
export async function servirEnHttp(page) {
    const racine = path.resolve(__dirname, '../../..');
    await page.route('http://localhost/**', (r) => {
        const fichier = path.join(racine, decodeURIComponent(new URL(r.request().url()).pathname));
        return existsSync(fichier) ? r.fulfill({ path: fichier }) : r.fulfill({ status: 404, body: '' });
    });
    return 'http://localhost/index.html';
}

/** `adresse` : servie en http pour un banc qui relit un canevas où un SVG est peint (ouverte en file://, la page le refuse). */
export async function tableauNeuf(page, adresse = indexHtml) {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(String(e)));
    await fichiersEnBaseSousWebkit(page);
    // Les adresses blob: des fichiers choisis (les seules faites d'un File) : créées, libérées.
    await page.addInitScript(() => {
        const creer = URL.createObjectURL, liberer = URL.revokeObjectURL;
        const vives = new Set();
        URL.createObjectURL = function (o) { const u = creer.call(URL, o); if (o instanceof File) vives.add(u); return u; };
        URL.revokeObjectURL = function (u) { vives.delete(u); return liberer.call(URL, u); };
        window.__blobsVives = () => vives.size;
    });
    await page.goto(adresse);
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

export const objets = (page) => page.evaluate(() => window.modelisation.tableauOuvert().moteur.contenu().objets);
export const lesVideos = async (page) => (await objets(page)).filter((o) => o.k === 'video');
export const lecteurs = (page) => page.evaluate(() => window.modelisation.tableauOuvert().moteur.videos());
export const lecteur = async (page, rang = 0) => (await lecteurs(page))[rang];
export const blobs = (page) => page.evaluate(() => window.__blobsVives());
export const choisirOutil = (page, id) => page.evaluate((id) => { window.travauxOutils.setOutilActif(id); }, id);
/** Le nombre de pixels peints sur l'encre. */
export const encre = (page) => page.evaluate(() => {
    const c = window.modelisation.tableauOuvert().moteur.couches().encre;
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++;
    return n;
});
export async function attendreEnregistre(page) {
    await expect.poll(() => page.evaluate(() => window.modelisation.tableauOuvert().aEnregistrer), { timeout: 8000 }).toBe(false);
    await page.evaluate(() => db.flush());
}

/* ----- agir ----- */

export const barre = (page, rang = 0) => page.locator('.tableau-video-barre').nth(rang);

export async function poserVideo(page, fichier = MIRE) {
    const avant = (await lesVideos(page)).length;
    await page.locator('#model-btn-image').click();
    const attente = page.waitForEvent('filechooser');
    await page.locator('#model-image-video').click();
    await (await attente).setFiles(fichier);
    await expect.poll(async () => (await lesVideos(page)).length).toBe(avant + 1);
    await expect.poll(async () => { const l = await lecteurs(page); return l[l.length - 1].instant; }).not.toBeNull();
}

export async function choisirDeNouveau(page, fichier, rang = 0) {
    const attente = page.waitForEvent('filechooser');
    await barre(page, rang).locator('.tableau-video-choisir').click();
    await (await attente).setFiles(fichier);
}

/** La barre du temps menée à `t` secondes, comme au doigt : elle glisse, puis se lâche. */
export async function allerA(page, t, rang = 0) {
    await barre(page, rang).locator('input[type=range]').evaluate((el, t) => {
        const d = window.modelisation.tableauOuvert().moteur.contenu().objets.filter((o) => o.k === 'video')[0].duree;
        el.value = String(Math.round(t / d * Number(el.max)));
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
    }, t);
    await expect.poll(async () => (await lecteur(page, rang)).deplacement).toBe(false);
}

/** Un point de la scène, à (fx, fy) de la vidéo de rang donné. */
export async function pointSur(page, fx, fy, rang = 0) {
    const r = await page.locator(SCENE + ' video').nth(rang).boundingBox();
    return [r.x + r.width * fx, r.y + r.height * fy];
}
export async function tracer(page, de, vers) {
    await page.mouse.move(de[0], de[1]);
    await page.mouse.down();
    await page.mouse.move(vers[0], vers[1], { steps: 5 });
    await page.mouse.up();
}
/** Un trait du Stylo sur la vidéo, à la hauteur `fy`. */
export async function ecrireSur(page, fy, rang = 0) {
    await choisirOutil(page, 'stylo');
    await tracer(page, await pointSur(page, 0.2, fy, rang), await pointSur(page, 0.6, fy, rang));
}
/** La vidéo posée, puis un trait à chacun de ces instants. */
export async function avecMarqueurs(page, instants) {
    await poserVideo(page);
    for (let i = 0; i < instants.length; i++) { await allerA(page, instants[i]); await ecrireSur(page, 0.2 + i * 0.2); }
    await expect.poll(async () => (await lecteur(page)).marqueurs.length).toBe(instants.length);
}
export const lire = (page, rang = 0) => barre(page, rang).locator('.tableau-video-lire').click();
export const attendreArret = (page, rang = 0) => expect.poll(async () => (await lecteur(page, rang)).joue, { timeout: 9000 }).toBe(false);

/* ----- le film des couleurs ----- */

/** couleurs-12s.webm : la couleur de chaque seconde. */
export const FILM_COULEURS = [
    [255, 0, 0], [0, 255, 0], [0, 0, 255], [255, 255, 0], [255, 0, 255], [0, 255, 255],
    [255, 255, 255], [0, 0, 0], [255, 165, 0], [128, 0, 128], [128, 128, 128], [0, 128, 0]
];
/**
 * L'image lue est-elle celle de la bonne seconde ? Le décodeur du Mac décale les teintes du film, avec ou sans Luciole
 * (cyan lu 70,253,255 ; rouge 247,36,0 : mesuré le 29 déc. 2026). On demande donc de QUELLE seconde la couleur est la
 * plus proche, et non si elle est exacte.
 */
export function imageDuFilm(lue, attendue, quoi) {
    const ecart = (c) => Math.hypot(...lue.map((v, i) => v - c[i]));
    const proche = FILM_COULEURS.reduce((a, b) => (ecart(b) < ecart(a) ? b : a));
    expect(proche, quoi + ' : lu ' + lue).toEqual(attendue);
    expect(ecart(proche), quoi + ' : lu ' + lue + ', attendu ' + attendue).toBeLessThan(90);
}
