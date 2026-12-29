// Tableau blanc, lot C3-b (29 déc. 2026) — le pointeur éphémère, sans navigateur : son objet, ce qu'on en voit à un
// instant du film, ce qui se reprend et ce qui part dans un fichier de partage (js/tableau-blanc-pointeur.js).
// Le geste entier : tests/integration/tableau-blanc-pointeur.spec.js.

import { describe, it, expect } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

const win = {};
['tableau-blanc-contenu', 'tableau-blanc-pointeur', 'tableau-blanc-tableaux', 'partage-schemas', 'tableau-blanc-partage'].forEach((m) => chargerScript('js/' + m + '.js', {}, win));
const C = win.TableauBlancContenu, P = win.TableauBlancPointeur;

const video = { id: 'v', k: 'video', nom: 'film.mp4', taille: 1000, duree: 60, x: 100, y: 100, l: 320, r: 0.5 };
/** De 10 s à 12 s du film ; chaque point dure 3 s. */
const pointeur = (plus = {}) => ({ id: 'p', k: 'pointeur', c: '#cc0000', e: 4, d: 3, p: [10, 10, 0, 20, 10, 1000, 30, 10, 2000], sur: 'v', sl: 320, t: 10, ...plus });

describe('l\'objet pointeur', () => {
    it('n\'est ni écrit, ni un marqueur, ni pris par la Sélection ; abîmé, il n\'est pas dessiné', () => {
        const p = pointeur(), liste = [video, p];
        expect([C.estPointeur(p), C.estConnu(p), C.estEcrit(p)]).toEqual([true, false, false]);
        expect(C.marqueursDe(liste, 'v')).toEqual([]);
        expect(C.objetAuPoint(liste, 120, 110, 6).id).toBe('v');
        [{ p: [] }, { p: [1, 2] }, { d: '3' }, { t: undefined }, { sur: undefined }].forEach((x) => expect(C.estPointeur(pointeur(x))).toBe(false));
    });

    it('suit sa vidéo : retiré et copié avec elle ; laissé quand on reprend sans ce qui est écrit', () => {
        const liste = [video, pointeur()];
        expect(C.attachesA(liste, [video]).map((o) => o.id)).toEqual(['p']);
        expect(C.decale(liste[1], 0, 0)).toEqual(liste[1]);
        expect(win.TableauBlancTableaux.contenuAReprendre({ version: 1, objets: liste }, false).objets.map((o) => o.id)).toEqual(['v']);
    });

    it('part dans un fichier de partage ; abîmé, il fait refuser le fichier', () => {
        const verifier = (p) => win.TableauBlancPartage.verifierContenu({ version: 1, objets: [video, p] });
        expect(verifier(pointeur())).toEqual([]);
        expect(verifier(pointeur({ d: 'x' })).length).toBeGreaterThan(0);
    });
});

describe('ce qu\'on voit ne dépend que de l\'instant du film', () => {
    const ici = (t, plus) => P.pointsA(pointeur(plus), t).map((x) => x.x);

    it('chaque point paraît à son moment et s\'efface après sa durée', () => {
        expect(ici(9.9)).toEqual([]);
        expect(ici(10)).toEqual([10]);
        expect(ici(11.5)).toEqual([10, 20]);
        expect(ici(12.9)).toEqual([10, 20, 30]);
        expect(ici(13.5)).toEqual([20, 30]);
        expect(ici(15)).toEqual([]);
        expect(ici(11.5, { d: 1 })).toEqual([20]);
    });

    it('dans n\'importe quel ordre : un retour en arrière montre la même chose', () => {
        expect([14, 11.5, 14].map((t) => ici(t).join())).toEqual(['30', '10,20', '30']);
    });

    it('le trait s\'amincit avant de disparaître', () => {
        expect(P.largeurDuPoint(0, 3)).toBe(1);
        expect(P.largeurDuPoint(1.5, 3)).toBe(1);
        expect(P.largeurDuPoint(2.7, 3)).toBeCloseTo(0.22, 2);
        expect(P.largeurDuPoint(3, 3)).toBe(0);
        expect(P.largeurDuPoint(-0.1, 3)).toBe(0);
    });

    it('sa fin : le dernier point, plus sa durée', () => {
        expect(P.finDe(pointeur())).toBe(15);
        expect([P.seVoit(pointeur(), 9.9), P.seVoit(pointeur(), 10), P.seVoit(pointeur(), 14.9), P.seVoit(pointeur(), 15)]).toEqual([false, true, true, false]);
    });

    it('le temps ne recule jamais d\'un point au suivant', () => {
        const o = pointeur({ p: [] });
        P.ajouterPoint(o, 1.26, 2, 10.5);
        P.ajouterPoint(o, 3, 4, 10.4);
        expect(o.p).toEqual([1.3, 2, 500, 3, 4, 500]);
    });
});
