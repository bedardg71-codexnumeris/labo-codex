// @ts-check
/**
 * Tableau blanc, lot D-a (29 déc. 2026) — « Exporter… » : un tableau en PDF ou en image, la planche des marqueurs d'une
 * vidéo. Chaque fichier enregistré est RELU : le PDF par pdf.js (pages, texte, couleurs), l'image par le navigateur.
 *
 * Le film d'essai (couleurs-12s.webm, fabriqué par ffmpeg) change de couleur à chaque seconde : une image en retard, en
 * avance ou noire se voit à sa couleur.
 *
 * Pas éprouvé ici : Safari, l'iPad, la vraie feuille de partage.
 */
import { test, expect } from '@playwright/test';
import path from 'path';
import { readFileSync } from 'node:fs';
import {
    F, SCENE, MIRE, tableauNeuf, poserVideo, allerA, ecrireSur, tracer, choisirOutil,
    lecteur, objets, recharger, servirEnHttp, imageDuFilm, ouvrirLOutil, attendreEnregistre, blobs
} from './harness/tableau-blanc-video.js';

const FILM = path.join(F, 'couleurs-12s.webm');
const PHOTO = path.join(F, '../tableau-blanc-images/photo-paysage.jpg');
const ROUGE = [255, 0, 0], VERT_LIME = [0, 255, 0], CYAN = [0, 255, 255], NOIR = [0, 0, 0], ORANGE = [255, 165, 0], VERT = [0, 128, 0];
const ENREGISTRER = '#tableau-export-enregistrer', STATUT = '#tableau-export-statut', FENETRE = '#overlay-tableau-export';

// Sans carte graphique, WebKit met jusqu'à une demi-minute à dessiner les pages d'une planche.
test.describe.configure({ timeout: 90000 });
test.beforeEach(async ({ page }) => { page.setDefaultTimeout(20000); });

/* ----- les gestes ----- */

async function ouvrirExport(page) {
    await page.locator('#model-btn-tableaux').click();
    await page.locator('#model-menu-exporter').click();
    await expect(page.locator(FENETRE)).toBeVisible();
}
const choisir = (page, groupe, valeur) => page.locator('input[name="tableau-export-' + groupe + '"][value="' + valeur + '"]').check();
const pret = (page) => expect(page.locator(ENREGISTRER)).toBeEnabled({ timeout: 40000 });

/** Touche « Enregistrer » ; rend le nom et les octets de ce qui est téléchargé. */
async function enregistrer(page, ou = ENREGISTRER) {
    await page.evaluate(() => {
        if (window.__sorti) return;
        const vrai = window.FichierSortant.telecharger;
        window.__sorti = [];
        window.FichierSortant.telecharger = (blob, nom) => { window.__sorti.push({ nom, type: blob.type }); return vrai(blob, nom); };
    });
    const [t] = await Promise.all([page.waitForEvent('download'), page.locator(ou).click()]);
    const octets = readFileSync(await t.path());
    return { ...(await page.evaluate(() => window.__sorti.pop())), octets };
}
/** « Préparer la planche », jusqu'à ce que l'aperçu soit là, son PDF fait. */
async function preparer(page) {
    await page.locator('#tableau-export-preparer').click();
    await expect(page.locator('#planche-enregistrer')).toBeEnabled({ timeout: 40000 });
}
/** Enregistre la planche telle que proposée ; revient à la fenêtre d'exportation. L'aperçu : tableau-blanc-planche.spec.js. */
async function sortir(page) {
    const f = await enregistrer(page, '#planche-enregistrer');
    await page.locator('#planche-fermer').click();
    return f;
}
async function planche(page) {
    await choisir(page, 'quoi', 'planche');
    await preparer(page);
    return sortir(page);
}

/** Relit un PDF : pour chaque page, sa taille en points, son texte, le nombre d'images et la couleur aux points demandés. */
const relirePDF = (page, octets, points = []) => page.evaluate(async ({ b64, points }) => {
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'libs/pdf.worker.min.js?v=3.11.174';
    const doc = await pdfjsLib.getDocument({ data: Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)) }).promise;
    const pages = [];
    for (let n = 1; n <= doc.numPages; n++) {
        const p = await doc.getPage(n), vue = p.getViewport({ scale: 2 });
        const c = document.createElement('canvas');
        c.width = vue.width; c.height = vue.height;
        await p.render({ canvasContext: c.getContext('2d'), viewport: vue }).promise;
        const ops = (await p.getOperatorList()).fnArray.filter((f) => f === pdfjsLib.OPS.paintImageXObject).length;
        pages.push({
            largeur: Math.round(vue.width / 2), hauteur: Math.round(vue.height / 2), images: ops,
            texte: (await p.getTextContent()).items.map((i) => i.str).filter((s) => s.trim()),
            couleurs: points.map(([x, y]) => [...c.getContext('2d').getImageData(Math.round(x * 2), Math.round(y * 2), 1, 1).data].slice(0, 3))
        });
    }
    return pages;
}, { b64: octets.toString('base64'), points });

function proche(lue, attendue, quoi, tolerance = 30) {
    expect(Math.max(...lue.map((v, i) => Math.abs(v - attendue[i]))), quoi + ' : lu ' + lue + ', attendu ' + attendue).toBeLessThanOrEqual(tolerance);
}

/** Des marqueurs posés aux instants donnés, dans l'ordre donné : un trait épais à (0,2 à 0,6 ; `fy`) de la vidéo. */
const marquer = (page, instants, { fy = 0.3, couleur = '#ff00ff', rang = 0 } = {}) => page.evaluate(({ instants, fy, couleur, rang }) => {
    const m = window.modelisation.tableauOuvert().moteur, liste = m.contenu().objets;
    const v = liste.filter((o) => o.k === 'video')[rang], h = v.l * v.r;
    instants.forEach((t, i) => liste.push({
        id: 'T' + rang + '_' + i, k: 'trait', o: 'stylo', c: couleur, e: 10,
        p: [v.l * 0.2, h * fy, 0, v.l * 0.6, h * fy, 0], sur: v.id, sl: v.l, t
    }));
    m.zoomCent();
}, { instants, fy, couleur, rang });

/** Où est l'image de chaque marqueur, telle que proposée, pour ces formes (hauteur sur largeur). */
const boites = (page, formes) => page.evaluate((f) => {
    const P = window.TableauBlancPlanchePlan, { places } = P.placer(P.depart(f.length), f);
    return f.map((_, i) => ({ x: places[i].x, y: places[i].y + P.LIGNE, l: places[i].l, h: places[i].h - P.LIGNE }));
}, formes);
/** Où lire dans un bloc de la planche (film 16:9) : le film en bas à droite de l'image, et au milieu du trait. */
const pointsDuBloc = async (page, n = 2) => (await boites(page, new Array(n).fill(9 / 16))).map((b) => (
    { film: [b.x + b.l * 0.9, b.y + b.h * 0.9], trait: [b.x + b.l * 0.4, b.y + b.h * 0.3] }));

/** Tout ce que la base porte, et les fichiers du magasin. */
const toutLeCodex = (page) => page.evaluate(async () => {
    await db.flush();
    const tout = {};
    for (const k of (await db.keys()).sort()) tout[k] = JSON.stringify(await db.get(k));   // `get` : un tableau n'est pas dans la mémoire que lit `getSync`
    // Les écrans visités de l'accueil s'inscrivent quelques secondes après l'arrivée : pas l'affaire de l'exportation.
    Object.keys(localStorage).filter((k) => k !== 'laboCodex.outilsRecents').forEach((k) => { tout['local ' + k] = localStorage.getItem(k); });
    return tout;
});
/** Les clés qui ne sont plus les mêmes (leurs noms : les valeurs pèsent des milliers de lignes). */
const clesChangees = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => a[k] !== b[k]);


// BANC JETABLE (30 déc. 2026) : à quelle étape l'image du film devient-elle blanche ?
for (const relire of [true, false]) test('sonde film, relecture ' + relire, async ({ page }) => {
    await page.addInitScript((relire) => {
        window.__s = [];
        const P = CanvasRenderingContext2D.prototype, vrai = P.drawImage, blob = HTMLCanvasElement.prototype.toBlob;
        const lu = (c, fx, fy) => [...c.getContext('2d').getImageData(Math.floor(c.width * fx), Math.floor(c.height * fy), 1, 1).data].join(',');
        const essai = (v, l, h) => { const c = document.createElement('canvas'); c.width = l; c.height = h; vrai.call(c.getContext('2d'), v, 0, 0, l, h); return lu(c, 0.9, 0.9); };
        P.drawImage = function (src, ...a) {
            const r = vrai.call(this, src, ...a);
            if (src instanceof HTMLVideoElement) {
                const c = this.canvas, o = { quoi: 'video', t: src.currentTime.toFixed(2), pret: src.readyState, css: src.clientWidth + 'x' + src.clientHeight, canevas: c.width + 'x' + c.height, a: a.map((x) => Math.round(x)).join(' ') };
                if (relire) { o.dessine = lu(c, 0.9, 0.9); o.naturel = essai(src, src.videoWidth, src.videoHeight); o.petit = essai(src, 160, 90); o.grand = essai(src, c.width, c.height); }
                window.__s.push(o);
            } else if (relire && src instanceof HTMLCanvasElement && this.canvas.width > 300) window.__s.push({ quoi: 'canevas', de: src.width + 'x' + src.height, lu: lu(src, 0.9, 0.9), vers: lu(this.canvas, 0.9, 0.9) });
            return r;
        };
        HTMLCanvasElement.prototype.toBlob = function (f, ...a) {
            const t = this.width + 'x' + this.height, avant = relire ? lu(this, 0.9, 0.9) : '-';
            return blob.call(this, async (b) => { const i = await createImageBitmap(b), c = document.createElement('canvas'); c.width = i.width; c.height = i.height; vrai.call(c.getContext('2d'), i, 0, 0); window.__s.push({ quoi: 'toBlob', t, avant, jpeg: lu(c, 0.9, 0.9) }); f(b); }, ...a);
        };
    }, relire);
    await tableauNeuf(page);
    await poserVideo(page, FILM);
    await marquer(page, [1.05, 5.5]);
    await ouvrirExport(page);
    await page.evaluate(() => { window.__s = []; });
    const f = await planche(page);
    const ou = await pointsDuBloc(page, 2);
    const pages = await relirePDF(page, f.octets, ou.map((o) => o.film));
    console.log('SONDE relecture ' + relire + ' (attendu : vert lime puis cyan)');
    (await page.evaluate(() => window.__s)).slice(0, 40).forEach((l) => console.log('SONDE ' + JSON.stringify(l)));
    console.log('SONDE pdf ' + JSON.stringify(pages.map((p) => p.couleurs)));
});
