// Tableau blanc, lot C3-a (28 déc. 2026) — la vidéo posée sur un tableau, sans navigateur : l'objet et ses marqueurs
// (js/tableau-blanc-contenu.js), les règles de la lecture (js/tableau-blanc-video.js), ce qui se reprend, ce qui part
// dans un fichier de partage, et la politique de contenu.
// Le geste entier : tests/integration/tableau-blanc-video.spec.js.

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { chargerScript } from './_helpers/charger-script.js';

const racine = path.resolve(import.meta.dirname, '..', '..');
const win = {};
['tableau-blanc-contenu', 'tableau-blanc-video', 'tableau-blanc-tableaux', 'partage-schemas', 'tableau-blanc-partage'].forEach((m) => chargerScript('js/' + m + '.js', {}, win));
const C = win.TableauBlancContenu, V = win.TableauBlancVideo;

const video = (id, plus = {}) => ({ id, k: 'video', nom: 'film.mp4', taille: 1000, duree: 60, x: 100, y: 100, l: 320, r: 0.5, ...plus });
const image = (id, plus = {}) => ({ id, k: 'image', img: 'TI_1', x: 100, y: 100, l: 400, r: 0.5, ...plus });
const trait = (id, plus = {}) => ({ id, k: 'trait', o: 'stylo', c: '#000000', e: 3, p: [10, 10, 0.5, 60, 10, 0.5], ...plus });

describe('l\'objet vidéo', () => {
    it('est connu, est un support, n\'est pas « écrit », et ne désigne aucun fichier du magasin', () => {
        const v = video('v');
        expect([C.estVideo(v), C.estSupport(v), C.estConnu(v), C.estEcrit(v), C.estImage(v)]).toEqual([true, true, true, false, false]);
        expect(C.estVideo(video('v', { l: 0 }))).toBe(false);
        expect(C.estVideo(video('v', { nom: undefined }))).toBe(false);
        expect(C.fichiersDesImages([v])).toEqual([]);
    });

    it('une vidéo passe au-dessus des images, quel que soit l\'ordre de la liste', () => {
        const v = video('v'), i = image('i');
        expect(C.supportAuPoint([v, i], 150, 150).id).toBe('v');
        expect(C.supportAuPoint([v, i], 460, 150).id).toBe('i');   // à droite de la vidéo, encore sur l'image
    });

    it('ce qui s\'y attache porte l\'instant ; sur une image, rien', () => {
        const forme = { id: 'f', k: 'forme', type: 'ligne', color: '#000', lineWidth: 2, x1: 150, y1: 150, x2: 200, y2: 160 };
        expect(C.attache(forme, video('v'), 12.5)).toMatchObject({ sur: 'v', sl: 320, t: 12.5, x1: 50, y1: 50 });
        expect(C.attache(forme, image('i'), null)).not.toHaveProperty('t');
    });

    it('ce qui ne se voit pas ne se touche pas et ne se prend pas au rectangle', () => {
        const liste = [video('v'), trait('t', { sur: 'v', sl: 320, t: 5 })];
        expect(C.objetAuPoint(liste, 130, 110, 4, null, { montre: () => true }).id).toBe('t');
        const cache = { montre: (o) => o.t === undefined };
        expect(C.objetAuPoint(liste, 130, 110, 4, null, cache).id).toBe('v');
        expect(C.objetsDansLeRectangle(liste, [90, 90, 500, 400], null, cache).map((o) => o.id)).toEqual(['v']);
    });
});

describe('les marqueurs', () => {
    const liste = [video('v'), video('w'), trait('a', { sur: 'v', sl: 320, t: 9 }), trait('b', { sur: 'v', sl: 320, t: 2 }), trait('c', { sur: 'v', sl: 320, t: 9 }), trait('d', { sur: 'w', sl: 320, t: 4 }), trait('e', { sur: 'v', sl: 320 }), { id: 'x', k: 'inconnu', sur: 'v', t: 7 }];

    it('un par instant écrit, en ordre, pour chaque vidéo', () => {
        expect(C.marqueursDe(liste, 'v')).toEqual([2, 9]);
        expect(C.marqueursDe(liste, 'w')).toEqual([4]);
    });

    it('on est sur le plus proche, à moins de 50 ms', () => {
        expect(C.marqueurA([2, 2.06], 2.04)).toBe(2.06);
        expect(C.marqueurA([2], 2.049)).toBe(2);
        expect(C.marqueurA([2], 2.06)).toBeNull();
        expect(C.marqueurA([], 0)).toBeNull();
    });

    it('le voisin saute celui où l\'on est ; l\'aimant prend le plus proche dans sa portée', () => {
        expect(V.marqueurVoisin([1, 2, 3], 2.02, 1)).toBe(3);
        expect(V.marqueurVoisin([1, 2, 3], 1.98, -1)).toBe(1);
        expect(V.marqueurVoisin([1, 2, 3], 3, 1)).toBeNull();
        expect(V.aimanter([10, 12], 11.2, 1)).toBe(12);
        expect(V.aimanter([10, 12], 14, 1)).toBe(14);
    });
});

describe('le fichier', () => {
    it('le même : nom et poids égaux, durée à une demi-seconde près ; une durée inconnue ne tranche pas', () => {
        const a = { nom: 'film.mp4', taille: 1000, duree: 60 };
        expect(V.estLeMeme(a, { ...a, duree: 60.4 })).toBe(true);
        expect(V.estLeMeme(a, { ...a, duree: 61 })).toBe(false);
        expect(V.estLeMeme(a, { ...a, duree: 0 })).toBe(true);
        expect(V.estLeMeme(a, { ...a, taille: 1001 })).toBe(false);
        expect(V.estLeMeme(a, { ...a, nom: 'Film.mp4' })).toBe(false);
    });

    it('le temps se dit en minutes, en heures au-delà', () => {
        expect([V.minutes(0), V.minutes(65.9), V.minutes(3723), V.minutes(NaN)]).toEqual(['0:00', '1:05', '1:02:03', '0:00']);
    });
});

describe('ce qui se reprend, ce qui part', () => {
    it('« Avec ce qui est écrit » décochée : la vidéo reste, sans ses marqueurs', () => {
        const liste = { version: 1, objets: [video('v'), trait('a', { sur: 'v', sl: 320, t: 9 }), trait('b')] };
        expect(win.TableauBlancTableaux.contenuAReprendre(liste, false).objets.map((o) => o.id)).toEqual(['v']);
        expect(win.TableauBlancTableaux.contenuAReprendre(liste, true).objets.length).toBe(3);
    });

    it('un instant, un poids ou une durée qui n\'est pas un nombre refuse le fichier reçu', () => {
        const juger = (o) => win.TableauBlancPartage.verifierContenu({ version: 1, objets: o }).map((p) => p.champ);
        expect(juger([video('v'), trait('a', { sur: 'v', sl: 320, t: 9 })])).toEqual([]);
        expect(juger([video('v'), trait('a', { sur: 'v', sl: 320, t: null })])).toEqual(['contenu.objets[1].t']);
        expect(juger([video('v', { taille: '1000' })])).toEqual(['contenu.objets[0]']);   // pas une vidéo : sorte refusée
    });

    it('le rappel dit que la vidéo ne part pas et que son nom part', () => {
        // Le rappel se lit dans le module : il n'est montré que par la fenêtre d'export.
        const source = readFileSync(path.join(racine, 'js', 'tableau-blanc-partage.js'), 'utf8');
        expect(source).toMatch(/if \(nVideos\) rappels\.push\(MOTS\.rappelVideos\(nVideos\)\)/);
    });
});

describe('sécurité', () => {
    it('la politique de contenu ne permet qu\'une vidéo de l\'application ou de l\'appareil', () => {
        const csp = readFileSync(path.join(racine, 'index.html'), 'utf8').match(/Content-Security-Policy" content="([^"]*)"/)[1];
        expect(csp.match(/media-src ([^;]*)/)[1]).toBe("'self' blob:");
    });

    it('le module ne lit pas les octets du fichier, ne va pas sur le réseau et ne pose rien en HTML', () => {
        const source = readFileSync(path.join(racine, 'js', 'tableau-blanc-video.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
        expect(source).not.toMatch(/arrayBuffer|FileReader|\.slice\(0, *\d|fetch\(|innerHTML|db\.|localStorage|stockerBlob|https?:/);
    });
});
