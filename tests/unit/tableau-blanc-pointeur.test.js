// Tableau blanc, lot C3-b (29 déc. 2026) — le Pointeur, sans navigateur : son objet, où est la luciole à un
// instant du film, ce qui se reprend et ce qui part dans un fichier de partage (js/tableau-blanc-pointeur.js).
// Le geste entier : tests/integration/tableau-blanc-pointeur.spec.js.

import { describe, it, expect } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

const win = {};
['tableau-blanc-contenu', 'tableau-blanc-pointeur', 'tableau-blanc-tableaux', 'partage-schemas', 'tableau-blanc-partage'].forEach((m) => chargerScript('js/' + m + '.js', {}, win));
const C = win.TableauBlancContenu, P = win.TableauBlancPointeur;

const video = { id: 'v', k: 'video', nom: 'film.mp4', taille: 1000, duree: 60, x: 100, y: 100, l: 320, r: 0.5 };
/** De 10 s à 12 s du film. */
const pointeur = (plus = {}) => ({ id: 'p', k: 'pointeur', c: '#cc0000', e: 24, p: [10, 10, 0, 20, 10, 1000, 30, 10, 2000], sur: 'v', sl: 320, t: 10, ...plus });

describe('l\'objet pointeur', () => {
    it('n\'est ni écrit, ni un marqueur, ni pris par la Sélection ; abîmé, il n\'est pas dessiné', () => {
        const p = pointeur(), liste = [video, p];
        expect([C.estPointeur(p), C.estConnu(p), C.estEcrit(p)]).toEqual([true, false, false]);
        expect(C.marqueursDe(liste, 'v')).toEqual([]);
        expect(C.objetAuPoint(liste, 120, 110, 6).id).toBe('v');
        [{ p: [] }, { p: [1, 2] }, { e: '3' }, { t: undefined }, { sur: undefined }].forEach((x) => expect(C.estPointeur(pointeur(x))).toBe(false));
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
        expect(verifier(pointeur({ e: 'x' })).length).toBeGreaterThan(0);
    });
});

describe('où est la luciole ne dépend que de l\'instant du film', () => {
    const ici = (t, plus) => { const r = P.positionA(pointeur(plus), t); return r && [Math.round(r.x * 1000) / 1000, r.y, Math.round(r.force * 100) / 100]; };

    it('elle paraît au premier point, glisse d\'un point au suivant, puis s\'éteint', () => {
        expect(ici(9.9)).toBe(null);
        expect(ici(10)).toEqual([10, 10, 1]);
        expect(ici(10.5)).toEqual([15, 10, 1]);
        expect(ici(11)).toEqual([20, 10, 1]);
        expect(ici(11.9)).toEqual([29, 10, 1]);
        expect(ici(12)).toEqual([30, 10, 1]);
        expect(ici(12.2)).toEqual([30, 10, 0.5]);
        expect(ici(12.4)).toBe(null);
        expect(P.finDe(pointeur())).toBeCloseTo(12.4, 6);
    });

    it('dans n\'importe quel ordre : un retour en arrière montre la même chose', () => {
        expect([11.5, 10.2, 11.5].map((t) => ici(t)[0])).toEqual([25, 12, 25]);
    });

    it('un seul point, ou deux au même moment : aucune division par zéro', () => {
        expect(ici(10.2, { p: [7, 8, 0] })).toEqual([7, 8, 0.5]);
        expect(ici(10, { p: [1, 1, 0, 5, 5, 0] })).toEqual([5, 5, 1]);
    });

    it('le temps ne recule jamais d\'un point au suivant', () => {
        const o = pointeur({ p: [] });
        P.ajouterPoint(o, 1.26, 2, 10.5);
        P.ajouterPoint(o, 3, 4, 10.4);
        expect(o.p).toEqual([1.3, 2, 500, 3, 4, 500]);
    });
});
