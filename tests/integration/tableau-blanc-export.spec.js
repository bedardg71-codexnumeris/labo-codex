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

/* ----- la planche ----- */

test.describe('la planche des marqueurs', () => {
    test('à chaque marqueur, l\'image de son instant, ce qui y est écrit et sa minute ; rien n\'est changé dans Luciole', async ({ page }) => {
        const erreurs = await tableauNeuf(page);
        await poserVideo(page, FILM);
        // Posés dans le désordre ; 7,9 et 8,1 : deux marqueurs voisins, de part et d'autre d'un changement de couleur.
        const instants = [8.1, 0, 5.5, 12, 7.9, 1.05];
        await marquer(page, instants);
        await allerA(page, 3.4);
        // La place à l'écran se range un peu après le dernier déplacement.
        await expect.poll(() => page.evaluate(() => localStorage.getItem('_codex_appareil_vuesTableauBlanc'))).not.toBeNull();
        await page.evaluate(() => window.modelisation.enregistrerTableau());
        await page.evaluate(() => { window.refuserSiTrimestreClos = () => true; });   // un trimestre clos : permis
        const avant = await toutLeCodex(page), contenu = await objets(page), adresses = await blobs(page);

        await ouvrirExport(page);
        const f = await planche(page);
        expect(f.type).toBe('application/pdf');
        expect(f.nom).toMatch(/^Tableau du .+ - planche des marqueurs - \d{4}-\d\d-\d\d\.pdf$/);

        const ou = await pointsDuBloc(page, 6);
        const pages = await relirePDF(page, f.octets, ou.flatMap((o) => [o.film, o.trait]));
        expect(pages.map((p) => [p.largeur, p.hauteur, p.images])).toEqual([[612, 792, 2], [612, 792, 2], [612, 792, 2]]);
        const films = [ROUGE, VERT_LIME, CYAN, NOIR, ORANGE, VERT];
        films.forEach((c, i) => {
            const p = pages[Math.floor(i / 2)].couleurs, d = i * 2;
            imageDuFilm(p[d], c, 'film du marqueur ' + (i + 1));
            proche(p[d + 1], [255, 0, 255], 'trait du marqueur ' + (i + 1), 45);
        });
        const textes = pages.flatMap((p) => p.texte);
        expect(textes.slice(0, 3)).toEqual([expect.stringMatching(/^Tableau du /), expect.stringMatching(/^Planche des marqueurs · \d/), 'couleurs-12s.webm']);
        expect(textes.filter((t) => t.startsWith('Marqueur '))).toEqual(['Marqueur 1 · 0:00', 'Marqueur 2 · 0:01', 'Marqueur 3 · 0:05', 'Marqueur 4 · 0:07', 'Marqueur 5 · 0:08', 'Marqueur 6 · 0:12']);

        await page.locator('#tableau-export-fermer').click();
        await expect(page.locator(FENETRE)).toHaveCount(0);
        await expect(page.locator('.tableau-saisie-hote, .tableau-vue-hote')).toHaveCount(0);
        expect(Object.keys(avant).length).toBeGreaterThan(20);
        expect(Object.keys(avant).filter((k) => /tableauBlanc_/.test(k) && avant[k].includes('"video"')), 'le tableau est bien relu').toHaveLength(1);
        expect(clesChangees(avant, await toutLeCodex(page))).toEqual([]);
        expect(await objets(page)).toEqual(contenu);
        expect((await lecteur(page)).reel).toBeCloseTo(3.4, 1);
        expect(await blobs(page), 'l\'adresse de la seconde balise est libérée').toBe(adresses);
        expect(erreurs).toEqual([]);
    });

    test('ce qui dépasse de la vidéo reste dans le bloc ; « Cacher ce qui est écrit » : l\'image seule, et la fenêtre le dit', async ({ page }) => {
        await tableauNeuf(page);
        await poserVideo(page, FILM);
        await marquer(page, [5.5], { fy: 2.5 });   // sous la vidéo
        await marquer(page, [5.5], { fy: 0.5 });
        await ouvrirExport(page);
        await expect(page.locator(FENETRE)).not.toContainText('caché à l’écran');
        const compter = (octets) => page.evaluate(async (b64) => {
            pdfjsLib.GlobalWorkerOptions.workerSrc = 'libs/pdf.worker.min.js?v=3.11.174';
            const p = await (await pdfjsLib.getDocument({ data: Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)) }).promise).getPage(1);
            const vue = p.getViewport({ scale: 1 }), c = document.createElement('canvas');
            c.width = vue.width; c.height = vue.height;
            await p.render({ canvasContext: c.getContext('2d'), viewport: vue }).promise;
            const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
            let rose = 0, cyan = 0;
            for (let i = 0; i < d.length; i += 4) { if (d[i] > 200 && d[i + 1] < 90 && d[i + 2] > 200) rose++; if (d[i] < 110 && d[i + 1] > 200 && d[i + 2] > 200) cyan++; }
            return { rose, cyan };
        }, octets.toString('base64'));
        const visible = await compter((await planche(page)).octets);
        expect(visible.rose).toBeGreaterThan(100);
        expect(visible.cyan).toBeGreaterThan(5000);
        await page.locator('#tableau-export-fermer').click();

        await page.locator('#model-btn-cacher-ecrit').click();
        await ouvrirExport(page);
        await expect(page.locator(FENETRE)).toContainText('caché à l’écran');
        const cache = await compter((await planche(page)).octets);
        expect(cache.rose).toBe(0);
        expect(cache.cyan).toBeGreaterThan(visible.cyan);
    });

    test('lot D-b : la marge d\'une vidéo est à droite de l\'image là où elle porte quelque chose, même fermée ; ailleurs l\'image garde sa largeur', async ({ page }) => {
        await tableauNeuf(page);
        await poserVideo(page, FILM);
        await marquer(page, [2.5, 5.5]);
        // Au second marqueur, un trait dans la marge ; elle est fermée à l'écran.
        const contenu = await page.evaluate(() => {
            const l = window.modelisation.tableauOuvert().moteur.contenu().objets, v = l.find((o) => o.k === 'video'), h = v.l * v.r;
            l.push({ id: 'M', k: 'trait', o: 'stylo', c: '#ff00ff', e: 14, p: [v.l * 1.1, h * 0.5, 0, v.l * 1.5, h * 0.5, 0], sur: v.id, sl: v.l, t: 5.5, enMarge: true });
            return JSON.parse(JSON.stringify(l));
        });
        await ouvrirExport(page);
        const f = await planche(page);
        const ou = await pointsDuBloc(page);
        const [, b] = await boites(page, [9 / 16, 9 / 25.6]);
        const l = b.l / 1.6, h = l * 9 / 16;
        const [p] = await relirePDF(page, f.octets, [
            ou[0].film, [b.x + l * 0.9, b.y + h * 0.9], [b.x + l * 1.3, b.y + h * 0.5], [b.x + l * 1.3, b.y + h * 0.8], [b.x + l * 0.5, b.y + h + 12]
        ]);
        imageDuFilm(p.couleurs[0], [0, 0, 255], 'premier marqueur, sans marge : l\'image en pleine largeur');
        imageDuFilm(p.couleurs[1], CYAN, 'second marqueur : l\'image, réduite');
        proche(p.couleurs[2], [255, 0, 255], 'le trait de la marge', 45);
        expect(Math.min(...p.couleurs[3]), 'le fond de la marge : léger, pas blanc').toBeGreaterThan(215);
        expect(Math.min(...p.couleurs[3])).toBeLessThan(250);
        proche(p.couleurs[4], [255, 255, 255], 'sous l\'image : la page', 3);
        expect(await objets(page), 'la marge reste fermée à l\'écran').toEqual(contenu);
    });

    test('la seconde balise refusée : la vidéo du tableau sert, puis revient où elle était', async ({ page }) => {
        await tableauNeuf(page);
        await poserVideo(page, FILM);
        await marquer(page, [2.5, 5.5]);
        await allerA(page, 9.5);
        await page.evaluate(() => {
            const vrai = window.TableauBlancVideo.allumer;
            window.TableauBlancVideo.allumer = (f) => { const v = vrai(f); v.el.load = () => { v.el.removeAttribute('src'); window.__refusee = true; }; return v; };
        });
        await ouvrirExport(page);
        const f = await planche(page);
        expect(await page.evaluate(() => window.__refusee)).toBe(true);
        const ou = await pointsDuBloc(page);
        const [p] = await relirePDF(page, f.octets, [ou[0].film, ou[1].film]);
        imageDuFilm(p.couleurs[0], [0, 0, 255], 'premier marqueur');
        imageDuFilm(p.couleurs[1], CYAN, 'second marqueur');
        await expect.poll(async () => (await lecteur(page)).reel).toBeCloseTo(9.5, 1);
    });

    test('un film lent à se rendre : on attend l\'image de l\'instant demandé, jamais la précédente', async ({ page }) => {
        await tableauNeuf(page);
        await poserVideo(page, FILM);
        await marquer(page, [2.5, 5.5]);
        // Chaque déplacement de la seconde balise ne part qu'après un moment, comme un gros fichier.
        await page.evaluate(() => {
            const d = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'currentTime');
            Object.defineProperty(HTMLMediaElement.prototype, 'currentTime', { ...d, set(t) { if (this.closest('.tableau-saisie-hote')) setTimeout(() => d.set.call(this, t), 600); else d.set.call(this, t); } });
        });
        await ouvrirExport(page);
        const f = await planche(page);
        const ou = await pointsDuBloc(page);
        const [p] = await relirePDF(page, f.octets, [ou[0].film, ou[1].film]);
        imageDuFilm(p.couleurs[0], [0, 0, 255], 'premier marqueur');
        imageDuFilm(p.couleurs[1], CYAN, 'second marqueur');
    });

    test('une image impossible à saisir : dite dans la planche et à la fin ; les autres y sont, et ce qui est écrit', async ({ page }) => {
        await tableauNeuf(page);
        await poserVideo(page, FILM);
        await marquer(page, [2.5, 5.5, 9.5]);
        // Le film ne se rend jamais à 5,5 s dans la seconde balise : le vrai délai d'attente joue.
        await page.evaluate(() => {
            const d = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'currentTime');
            Object.defineProperty(HTMLMediaElement.prototype, 'currentTime', { ...d, set(t) { if (!(t === 5.5 && this.closest('.tableau-saisie-hote'))) d.set.call(this, t); } });
        });
        await ouvrirExport(page);
        const f = await planche(page);
        await expect(page.locator(FENETRE)).toBeVisible();
        const ou = await pointsDuBloc(page, 3);
        const pages = await relirePDF(page, f.octets, [ou[0].film, ou[1].film, ou[1].trait, ou[2].film]);
        expect(pages.length).toBe(2);
        imageDuFilm(pages[0].couleurs[0], [0, 0, 255], 'premier marqueur');
        proche(pages[0].couleurs[2], [255, 0, 255], 'le trait du marqueur sans image', 45);
        expect(Math.max(...pages[0].couleurs[1].map((v, i) => Math.abs(v - CYAN[i]))), 'pas l\'image du film').toBeGreaterThan(110);
        imageDuFilm(pages[1].couleurs[3], [128, 0, 128], 'troisième marqueur');
        expect(pages[0].texte).toContain('Marqueur 2 · 0:05 · Image du film non saisie');
    });

    test('l\'image ratée est annoncée dans la fenêtre', async ({ page }) => {
        await tableauNeuf(page);
        await poserVideo(page, FILM);
        await marquer(page, [2.5, 5.5]);
        await page.evaluate(() => {
            const vrai = window.TableauBlancSaisie.ouvrir;
            window.TableauBlancSaisie.ouvrir = async (...a) => { const s = await vrai(...a); return { ...s, aller: (t) => (t === 5.5 ? Promise.resolve(null) : s.aller(t)) }; };
        });
        await ouvrirExport(page);
        await choisir(page, 'quoi', 'planche');
        await preparer(page);
        await expect(page.locator('#planche-statut')).toContainText('L’image du marqueur 2 n’a pas pu être saisie');
    });

    test('arrêtée en chemin : rien n\'est offert, la vidéo n\'a pas bougé, on peut recommencer ; fermer l\'arrête aussi', async ({ page }) => {
        await tableauNeuf(page);
        await poserVideo(page, FILM);
        await marquer(page, [1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5, 8.5]);
        await allerA(page, 10.5);
        // Le dessin s'arrête à une image donnée jusqu'à ce qu'on le relâche : l'arrêt tombe toujours au même endroit.
        await page.evaluate(() => {
            const vrai = window.TableauBlancRendu.enJpeg;
            window.TableauBlancRendu.enJpeg = async (...a) => {
                window.__rendus++;
                if (window.__rendus === window.__retenir) await new Promise((r) => { window.__relacher = r; });
                return vrai(...a);
            };
        });
        const preparerJusqua = async (n) => {
            await page.evaluate((n) => { window.__rendus = 0; window.__retenir = n; }, n);
            await page.locator('#tableau-export-preparer').click();
            await expect(page.locator(STATUT)).toHaveText('Image ' + n + ' sur 8');
            await expect.poll(() => page.evaluate(() => window.__rendus)).toBe(n);   // le dessin retenu
        };
        await ouvrirExport(page);
        await choisir(page, 'quoi', 'planche');
        await preparerJusqua(3);
        await expect(page.locator('input[value=tout]')).toBeDisabled();
        await page.locator('#tableau-export-arreter').click();
        await expect(page.locator(STATUT)).toHaveText('Arrêt…');
        await page.evaluate(() => window.__relacher());
        await expect(page.locator(STATUT)).toContainText('Préparation arrêtée');
        await expect(page.locator('#overlay-planche-apercu')).toHaveCount(0);
        expect(await page.evaluate(() => window.__rendus)).toBe(3);
        expect((await lecteur(page)).reel).toBeCloseTo(10.5, 1);
        await expect(page.locator('.tableau-saisie-hote')).toHaveCount(0);

        await preparerJusqua(2);
        await page.keyboard.press('Escape');
        await expect(page.locator(FENETRE)).toHaveCount(0);
        await page.evaluate(() => window.__relacher());
        await expect(page.locator('.tableau-saisie-hote')).toHaveCount(0);
        expect(await page.evaluate(() => window.__rendus), 'la préparation n\'a pas suivi son cours').toBe(2);
    });

    test('sans son fichier : « Choisir de nouveau » dans la fenêtre ; un autre film est refusé d\'abord', async ({ page }) => {
        await tableauNeuf(page);
        await poserVideo(page, FILM);
        await allerA(page, 5.5);
        await ecrireSur(page, 0.3);
        await attendreEnregistre(page);
        await recharger(page);
        await ouvrirLOutil(page);
        await expect.poll(() => page.evaluate(() => !!window.modelisation.tableauOuvert())).toBe(true);
        await ouvrirExport(page);
        await choisir(page, 'quoi', 'planche');
        await expect(page.locator(FENETRE)).toContainText('n’est pas ouvert');
        await expect(page.locator('#tableau-export-preparer')).toBeHidden();
        const redonner = async (fichier) => {
            const [s] = await Promise.all([page.waitForEvent('filechooser'), page.locator('#tableau-export-choisir').click()]);
            await s.setFiles(fichier);
        };
        await redonner(MIRE);
        await expect(page.locator('#overlay-ui-dialogue')).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(page.locator('#overlay-ui-dialogue')).toHaveCount(0);
        await expect(page.locator(FENETRE), 'Échap répond à la question, pas à la fenêtre').toBeVisible();
        await redonner(FILM);
        await preparer(page);
        const ou = await pointsDuBloc(page);
        const [p] = await relirePDF(page, (await sortir(page)).octets, [ou[0].film]);
        imageDuFilm(p.couleurs[0], CYAN, 'le marqueur');
    });

    test('deux vidéos annotées : aucune n\'est présumée ; la planche est celle de la vidéo choisie', async ({ page }) => {
        await tableauNeuf(page);
        await poserVideo(page, FILM);
        await poserVideo(page, FILM);
        await marquer(page, [2.5], { rang: 0 });
        await marquer(page, [5.5, 9.5], { rang: 1 });
        await ouvrirExport(page);
        await choisir(page, 'quoi', 'planche');
        await expect(page.locator('input[name=tableau-export-video]:checked')).toHaveCount(0);
        await expect(page.locator('#tableau-export-preparer')).toBeDisabled();
        await page.locator('input[name=tableau-export-video]').nth(1).check();
        await preparer(page);
        const [p] = await relirePDF(page, (await sortir(page)).octets);
        expect(p.texte.filter((t) => t.startsWith('Marqueur '))).toEqual(['Marqueur 1 · 0:05', 'Marqueur 2 · 0:09']);
    });

    test('mode anonymisé : le nom du fichier de la vidéo n\'est nulle part ; un nom que la police ne sait pas écrire est dessiné', async ({ page }) => {
        await tableauNeuf(page);
        await poserVideo(page, FILM);
        await marquer(page, [5.5]);
        await page.evaluate(() => {
            const t = window.modelisation.tableauOuvert();
            window.TableauBlancTableaux.lireListe(t.trimestreId).forEach((f) => { f.nom = 'Été « 日本 »'; });
            window.estModeAnonymisation = () => true;
        });
        await page.evaluate(() => {
            const vrai = window.TableauBlancExportUI.ouvrir;
            window.TableauBlancExportUI.ouvrir = (s) => vrai({ ...s, nom: 'Été « 日本 »' });
        });
        await ouvrirExport(page);
        await expect(page.locator(FENETRE)).toContainText('Mode anonymisé');
        const f = await planche(page);
        const [p] = await relirePDF(page, f.octets);
        expect(p.texte.join(' ')).not.toContain('couleurs');
        expect(p.texte).toContain('Vidéo');
        expect(p.texte.join(' ')).not.toContain('Été');
        expect(p.images, 'le nom dessiné et le bloc').toBe(2);
    });
});

/* ----- le tableau ----- */

/** Un tableau de tout ce qui se pose : photo, trait, surligneur, forme, ligne, texte, tampon ; le texte loin à droite. */
async function tableauGarni(page) {
    await page.locator('#model-btn-image').click();
    const [s] = await Promise.all([page.waitForEvent('filechooser'), page.locator('#model-image-photo').click()]);
    await s.setFiles(PHOTO);
    await expect.poll(async () => (await objets(page)).filter((o) => o.k === 'image').length).toBe(1);
    await page.evaluate(async () => {
        const m = window.modelisation.tableauOuvert().moteur;
        const photo = Object.assign({}, m.contenu().objets[0], { x: 40, y: 40, l: 300 });
        const liste = [
            photo,
            { id: 'a', k: 'trait', o: 'surligneur', c: '#ffff00', e: 40, p: [380, 100, 0, 700, 100, 0] },
            { id: 'b', k: 'trait', o: 'stylo', c: '#0000ff', e: 12, p: [500, 60, 0, 500, 160, 0] },
            { id: 'c', k: 'forme', type: 'rectangle', color: '#ff0000', lineWidth: 6, x1: 400, y1: 200, x2: 560, y2: 280 },
            { id: 'd', k: 'texte', x: 600, y: 200, text: 'Élève à l’œuvre', fontSize: 30, color: '#008000' }
        ];
        // Un tampon image est un SVG : servi en http seulement.
        if (location.protocol === 'http:') {
            await window.travauxOutils.attendreChargementAutocollants();
            const tampon = Object.values(window.travauxOutils.obtenirAutocollants()).find((t) => t && t.id && !t.texteTampon);
            liste.push({ id: 'e', k: 'tampon', autocollantId: tampon.id, x: 740, y: 60, width: 60, height: 60 });
        }
        m.ouvrir({ version: 1, objets: liste }, { fond: 'quadrille', vue: { x: 0, y: 0, z: 1 } });
    });
}

test.describe('le tableau', () => {
    test('« Ce qui est à l\'écran » en image : pareil à l\'écran, couche sur couche', async ({ page }) => {
        const erreurs = await tableauNeuf(page, await servirEnHttp(page));
        await tableauGarni(page);
        expect((await objets(page)).filter((o) => o.k === 'tampon')).toHaveLength(1);
        await expect.poll(() => page.evaluate(() => { const i = window.modelisation.tableauOuvert().moteur.mesurer().images; return i.connues - i.decodees; })).toBe(0);
        await ouvrirExport(page);
        await pret(page);
        await choisir(page, 'quoi', 'ecran');
        await choisir(page, 'format', 'image');
        await expect(page.locator(STATUT)).toContainText('.jpg');
        const f = await enregistrer(page);
        expect(f.type).toBe('image/jpeg');
        expect(f.nom).toMatch(/\.jpg$/);
        const ecart = await page.evaluate(async (b64) => {
            const m = window.modelisation.tableauOuvert().moteur, c = m.couches(), l = c.encre.width, h = c.encre.height;
            const toile = () => { const t = document.createElement('canvas'); t.width = l; t.height = h; const x = t.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, l, h); return x; };
            const ecran = toile(), lu = toile();
            ecran.drawImage(c.fond, 0, 0); ecran.drawImage(c.images, 0, 0);
            ecran.globalAlpha = 0.5; ecran.drawImage(c.surligneur, 0, 0); ecran.globalAlpha = 1; ecran.drawImage(c.encre, 0, 0);
            const img = await createImageBitmap(new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))]));
            lu.imageSmoothingQuality = 'high';
            lu.drawImage(img, 0, 0, l, h);
            // Les points se disent en pixels de la page : un écran Retina (la config WebKit) en a deux fois plus.
            const fin = l / document.querySelector('#model-tableau-scene').getBoundingClientRect().width;
            // Par carrés de 8 px de la page : la finesse du dessin et le JPEG changent les pixels, pas les carrés.
            const a = ecran.getImageData(0, 0, l, h).data, b = lu.getImageData(0, 0, l, h).data;
            const cote = Math.round(8 * fin), aire = cote * cote;
            let pire = 0, ou = null;
            for (let y = 0; y + cote <= h; y += cote) for (let x = 0; x + cote <= l; x += cote) for (let k = 0; k < 3; k++) {
                let s = 0;
                for (let j = 0; j < cote; j++) for (let i = 0; i < cote; i++) { const n = ((y + j) * l + x + i) * 4 + k; s += a[n] - b[n]; }
                if (Math.abs(s / aire) > pire) { pire = Math.abs(s / aire); ou = [x, y, k]; }
            }
            const compte = (d, x0, y0, c) => { x0 = Math.round(x0 * fin); y0 = Math.round(y0 * fin); c = Math.round(c * fin); let n = 0; for (let y = y0; y < y0 + c; y++) for (let x = x0; x < x0 + c; x++) if (d[(y * l + x) * 4] + d[(y * l + x) * 4 + 1] < 330) n++; return n; };
            const pixel = (x, y) => { const i = (Math.round(y * fin) * l + Math.round(x * fin)) * 4; return [...b.slice(i, i + 3)]; };
            return { pire, ou, largeur: img.width / l * fin, surligneur: pixel(430, 110), croisement: pixel(500, 100), tampon: compte(a, 740, 60, 60) + ' / ' + compte(b, 740, 60, 60), tamponPeint: compte(b, 740, 60, 60) };
        }, f.octets.toString('base64'));
        expect(ecart.pire, 'le pire carré, en ' + ecart.ou).toBeLessThan(26);
        expect(ecart.tamponPeint, 'le tampon est peint : ' + ecart.tampon).toBeGreaterThan(30);
        expect(ecart.largeur, 'plus fin que la page').toBeGreaterThan(1.5);
        proche(ecart.surligneur, [255, 255, 128], 'le surligneur laisse voir le fond', 12);
        proche(ecart.croisement, [0, 0, 255], 'l\'encre passe sur le surligneur');

        // « Cacher ce qui est écrit » : la photo reste, l'encre n'y est plus.
        await page.locator('#tableau-export-fermer').click();
        await page.locator('#model-btn-cacher-ecrit').click();
        await ouvrirExport(page);
        await choisir(page, 'quoi', 'ecran');
        await choisir(page, 'format', 'image');
        await expect(page.locator(STATUT)).toContainText('.jpg');
        const cache = await enregistrer(page);
        const vu = await page.evaluate(async (b64) => {
            const img = await createImageBitmap(new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))]));
            const f = img.width / document.querySelector('#model-tableau-scene').getBoundingClientRect().width;
            const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
            const x = c.getContext('2d'); x.drawImage(img, 0, 0);
            const lire = (a, b) => [...x.getImageData(Math.round(a * f), Math.round(b * f), 1, 1).data].slice(0, 3);
            return { encre: lire(500, 100), photo: [60, 65, 70, 75].map((a) => Math.min(...lire(a, 60))) };
        }, cache.octets.toString('base64'));
        expect(Math.min(...vu.encre), 'le trait bleu').toBeGreaterThan(180);
        expect(Math.min(...vu.photo), 'la photo').toBeLessThan(180);
        expect(erreurs).toEqual([]);
    });

    test('« Tout le tableau » : ce qui est hors de l\'écran y est, sur une page lettre dans le bon sens ; l\'aperçu est l\'image du fichier', async ({ page }) => {
        await tableauNeuf(page);
        await tableauGarni(page);
        await page.evaluate(() => {
            const m = window.modelisation.tableauOuvert().moteur;
            const liste = m.contenu().objets.concat([{ id: 'z', k: 'forme', type: 'rectangle', color: '#ff00ff', lineWidth: 400, x1: 200, y1: 5000, x2: 600, y2: 5400 }]);
            m.ouvrir({ version: 1, objets: liste }, { fond: 'vierge', vue: { x: 0, y: 0, z: 1 } });
        });
        await ouvrirExport(page);
        await pret(page);
        const apercu = page.locator('.tableau-export-page img');
        await expect.poll(() => apercu.evaluate((i) => i.naturalWidth)).toBeGreaterThan(1000);
        const boite = await page.locator('.tableau-export-page').boundingBox();
        expect(boite.height / boite.width).toBeCloseTo(792 / 612, 1);
        const [p, ...autres] = await relirePDF(page, (await enregistrer(page)).octets, [[306, 720], [20, 400]]);
        expect(autres).toEqual([]);
        expect([p.largeur, p.hauteur, p.images]).toEqual([612, 792, 1]);
        proche(p.couleurs[1], [255, 255, 255], 'la marge');
        const rose = await page.evaluate(() => {
            const i = document.querySelector('.tableau-export-page img'), c = document.createElement('canvas');
            c.width = 200; c.height = 260;
            c.getContext('2d').drawImage(i, 0, 0, 200, 260);
            const d = c.getContext('2d').getImageData(0, 130, 200, 130).data;
            let n = 0;
            for (let k = 0; k < d.length; k += 4) if (d[k] > 200 && d[k + 1] < 80 && d[k + 2] > 200) n++;
            return n;
        });
        expect(rose, 'la forme posée 5 000 px plus bas').toBeGreaterThan(50);
    });

    test('une vidéo arrêtée sur un marqueur : son image et ce qui est écrit à cet instant ; sans son fichier, son cadre', async ({ page }) => {
        await tableauNeuf(page);
        await poserVideo(page, FILM);
        const auStylo = (couleur) => page.evaluate((c) => { const o = window.travauxOutils; o.setOutilActif('stylo'); o.setCouleurActive(c); o.setEpaisseurActive(10); }, couleur);
        await auStylo('#ffffff');
        await allerA(page, 2.5);
        await ecrireSur(page, 0.6);
        await auStylo('#ff00ff');
        await allerA(page, 5.5);
        await ecrireSur(page, 0.3);
        const lireLImage = (octets) => page.evaluate(async (b64) => {
            const img = await createImageBitmap(new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))]));
            const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
            c.getContext('2d').drawImage(img, 0, 0);
            const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
            const n = { cyan: 0, rose: 0, total: d.length / 4 };
            for (let i = 0; i < d.length; i += 4) { if (d[i] < 110 && d[i + 1] > 215 && d[i + 2] > 215) n.cyan++; if (d[i] > 215 && d[i + 1] < 60 && d[i + 2] > 215) n.rose++; }
            const blanc = (x, y) => Math.min(...c.getContext('2d').getImageData(Math.round(x), Math.round(y), 1, 1).data) > 230;
            return { cyan: n.cyan / n.total, rose: n.rose / n.total, traitDeLAutre: blanc(c.width / 2 - c.width * 0.07, c.height * 0.58) };
        }, octets.toString('base64'));
        await ouvrirExport(page);
        await choisir(page, 'format', 'image');
        await expect(page.locator(STATUT)).toContainText('.jpg');
        const avec = await lireLImage((await enregistrer(page)).octets);
        expect(avec.cyan).toBeGreaterThan(0.5);
        expect(avec.rose).toBeGreaterThan(0.005);
        expect(avec.traitDeLAutre, 'ce qui est écrit à 2,5 s n\'y est pas').toBe(false);
        await page.locator('#tableau-export-fermer').click();

        await page.evaluate(() => window.modelisation.enregistrerTableau());
        await page.evaluate(() => db.flush());
        await recharger(page);
        await ouvrirLOutil(page);
        await expect.poll(() => page.evaluate(() => !!window.modelisation.tableauOuvert())).toBe(true);
        await ouvrirExport(page);
        await choisir(page, 'format', 'image');
        await expect(page.locator(STATUT)).toContainText('.jpg');
        const sans = await lireLImage((await enregistrer(page)).octets);
        expect([sans.cyan, sans.rose]).toEqual([0, 0]);
    });

    test('un tableau vide : le geste est inactif et dit pourquoi ; le premier trait l\'allume. Tout caché : rien à exporter', async ({ page }) => {
        await tableauNeuf(page);
        await page.locator('#model-btn-tableaux').click();
        await expect(page.locator('#model-menu-exporter')).toBeDisabled();
        await expect(page.locator('#model-menu-exporter-vide')).toBeVisible();
        await page.keyboard.press('Escape');
        await choisirOutil(page, 'stylo');
        const r = await page.locator(SCENE).boundingBox();
        await tracer(page, [r.x + 500, r.y + 200], [r.x + 600, r.y + 260]);
        await expect.poll(async () => (await objets(page)).length).toBe(1);
        await page.locator('#model-btn-cacher-ecrit').click();
        await ouvrirExport(page);
        await expect(page.locator(STATUT)).toContainText('Rien à exporter');
        await expect(page.locator(ENREGISTRER)).toBeDisabled();
        await expect(page.locator('input[value=planche]'), 'pas de vidéo annotée').toHaveCount(0);
        await expect(page.locator(FENETRE), 'ni photo ni vidéo').not.toContainText('élève');
    });

    test('le clavier ne traverse pas la fenêtre : ce qui est pris sur le tableau n\'est pas supprimé', async ({ page }) => {
        await tableauNeuf(page);
        await poserVideo(page, FILM);   // la vidéo posée est prise
        await ouvrirExport(page);
        await pret(page);
        await page.keyboard.press('Delete');
        await page.evaluate(() => { /** @type {HTMLElement} */ (document.activeElement).blur(); });
        await page.keyboard.press('Delete');
        expect((await objets(page)).length).toBe(1);
        await page.keyboard.press('Tab');
        await expect(page.locator('#tableau-export-fermer')).toBeFocused();
        await page.keyboard.press('Escape');
        await expect(page.locator(FENETRE)).toHaveCount(0);
        await page.evaluate(() => { /** @type {HTMLElement} */ (document.activeElement).blur(); });
        await page.keyboard.press('Delete');
        await expect.poll(async () => (await objets(page)).length, { message: 'fenêtre fermée, la touche sert de nouveau' }).toBe(0);
    });
});

/* ----- enregistrer sur un iPad ----- */

test('sur un iPad : la feuille de partage reçoit le fichier seul ; refusée, « Télécharger » prend la suite', async ({ page }) => {
    await tableauNeuf(page);
    await poserVideo(page, FILM);
    await page.evaluate(() => {
        const vrai = window.Appareil.ici;
        window.Appareil.ici = () => ({ ...vrai(), appareil: 'iPad' });
        window.__partages = [];
        navigator.canShare = () => true;
        navigator.share = (d) => { window.__partages.push({ cles: Object.keys(d), nom: d.files[0].name, type: d.files[0].type, geste: navigator.userActivation.isActive }); return window.__refus ? Promise.reject(new DOMException('', 'AbortError')) : Promise.resolve(); };
        window.__refus = true;
    });
    await ouvrirExport(page);
    await pret(page);
    await expect(page.locator('#tableau-export-telecharger')).toBeHidden();
    await page.locator(ENREGISTRER).click();
    await expect(page.locator(STATUT)).toContainText('Le partage n’a pas abouti');
    const [t] = await Promise.all([page.waitForEvent('download'), page.locator('#tableau-export-telecharger').click()]);
    expect(readFileSync(await t.path()).subarray(0, 5).toString()).toBe('%PDF-');
    await page.evaluate(() => { window.__refus = false; });
    await page.locator(ENREGISTRER).click();
    await expect(page.locator(FENETRE)).toHaveCount(0);
    const partages = await page.evaluate(() => window.__partages);
    expect(partages).toHaveLength(2);
    expect(partages[1]).toEqual({ cles: ['files'], nom: expect.stringMatching(/\.pdf$/), type: 'application/pdf', geste: true });
});
