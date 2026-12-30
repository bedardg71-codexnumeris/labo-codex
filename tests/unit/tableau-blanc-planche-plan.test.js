// Tableau blanc, lot D-c (29 déc. 2026) — où va chaque image sur les feuilles de la planche (js/tableau-blanc-planche-plan.js).
// La fenêtre et le PDF relu : tests/integration/tableau-blanc-planche.spec.js.

import { describe, it, expect } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

const win = {};
chargerScript('js/tableau-blanc-planche-plan.js', {}, win);
const P = win.TableauBlancPlanchePlan;
const FILM = 9 / 16, AVEC_MARGE = 9 / 25.6, DEBOUT = 16 / 9;
const films = (n) => new Array(n).fill(FILM);

/** Toutes sur leur feuille, dans les marges, sous l'en-tête à la première, et jamais l'une sur l'autre. */
function verifier(a, formes) {
    const { places, pages } = P.placer(a, formes), f = P.feuille(a), l = a.ordre.map((i) => places[i]);
    expect(Object.keys(places).length).toBe(a.ordre.length);
    l.forEach((o) => {
        expect(o.x).toBeGreaterThanOrEqual(36);
        expect(o.x + o.l).toBeLessThanOrEqual(f.largeur - 36 + 0.5);
        expect(o.y).toBeGreaterThanOrEqual(o.page ? 36 : 36 + 62);
        expect(o.y + o.h).toBeLessThanOrEqual(f.hauteur - 36 + 0.5);
        expect(o.page).toBeLessThan(pages);
    });
    l.forEach((o, i) => l.slice(i + 1).forEach((q) => {
        expect(o.page !== q.page || o.x + o.l <= q.x + 0.5 || o.y + o.h <= q.y + 0.5 || q.x + q.l <= o.x + 0.5).toBe(true);
    }));
    return { places, pages };
}

describe('la mise en place', () => {
    it('au départ : portrait, une par rangée, deux par feuille', () => {
        const { places, pages } = verifier(P.depart(5), films(5));
        expect([0, 1, 2, 3, 4].map((i) => places[i].page)).toEqual([0, 0, 1, 1, 2]);
        expect(pages).toBe(3);
        expect(places[0].l).toBeGreaterThan(530);
    });

    it('jamais l\'une sur l\'autre ni hors de la feuille : toutes les rangées, les deux sens, des formes mêlées, des largeurs au hasard', () => {
        let graine = 7;
        const hasard = () => (graine = (graine * 16807) % 2147483647) / 2147483647;
        const formes = Array.from({ length: 11 }, (_, i) => [FILM, AVEC_MARGE, DEBOUT, 1][i % 4]);
        for (const sens of ['v', 'h']) for (const rang of [1, 2, 3]) {
            let a = P.parRangee(P.tourner(P.depart(11), sens), rang);
            verifier(a, formes);
            for (let k = 0; k < 20; k++) {
                const i = Math.floor(hasard() * 11);
                a = P.mettreA(P.dimensionner(a, formes, i, hasard() * 900), i, Math.floor(hasard() * 11));
                verifier(a, formes);
            }
        }
    });

    it('deux et trois par rangée : côte à côte, à la même hauteur', () => {
        for (const n of [2, 3]) {
            const { places } = P.placer(P.parRangee(P.depart(n + 1), n), films(n + 1));
            expect(new Set(Array.from({ length: n }, (_, i) => places[i].y)).size).toBe(1);
            expect(places[n].y).toBeGreaterThan(places[0].y);
        }
    });

    it('une petite image a un titre plus petit, jamais sous 8 points', () => {
        expect(P.tailleDuTitre(540)).toBe(12);
        expect(P.tailleDuTitre(108)).toBeCloseTo(9.8, 1);
        expect(P.tailleDuTitre(50)).toBe(8);
    });
});

describe('dimensionner', () => {
    const a = P.parRangee(P.depart(4), 2);
    it('une seule image change ; bornée au cinquième de la page et à la page', () => {
        const b = P.dimensionner(a, films(4), 1, 200);
        expect([0, 1, 2].map((i) => P.largeurDe(b, films(4), i))).toEqual([263, 200, 263]);
        expect(P.largeurDe(P.dimensionner(a, films(4), 1, 5), films(4), 1)).toBeCloseTo(108, 6);
        expect(P.largeurDe(P.dimensionner(a, films(4), 1, 5000), films(4), 1)).toBe(540);
        expect(P.pareils(a, P.parRangee(P.depart(4), 2)), 'l\'arrangement de départ est intact').toBe(true);
    });
    it('près d\'un cran, elle s\'y pose ; loin, elle reste où on la met', () => {
        expect(P.aimanter(a, FILM, 268)).toBe(263);
        expect(P.aimanter(a, FILM, 170)).toBeCloseTo(170.67, 1);
        expect(P.aimanter(a, FILM, 220)).toBe(220);
        expect(P.aimanter(a, FILM, 1000)).toBe(540);
    });
    it('« Agrandir » et « Réduire » : un dixième de la page', () => {
        expect(P.largeurDe(P.changerDUnPas(a, films(4), 0, 1), films(4), 0)).toBeCloseTo(263 + 54, 6);
        expect(P.largeurDe(P.changerDUnPas(a, films(4), 0, -1), films(4), 0)).toBeCloseTo(263 - 54, 6);
    });
    it('un choix de rangée efface les largeurs à la main ; tourner la feuille garde leur part', () => {
        const b = P.dimensionner(a, films(4), 1, 216);
        expect(P.parRangee(b, 3).largeurs).toEqual({});
        expect(P.largeurDe(P.tourner(b, 'h'), films(4), 1) / 720).toBeCloseTo(216 / 540, 6);
    });
});

describe('l\'ordre, retirer, remettre', () => {
    it('déplacer : à la place demandée, bornée', () => {
        expect(P.mettreA(P.depart(4), 3, 1).ordre).toEqual([0, 3, 1, 2]);
        expect(P.mettreA(P.depart(4), 0, 99).ordre).toEqual([1, 2, 3, 0]);
        expect(P.mettreA(P.depart(4), 2, -1).ordre).toEqual([2, 0, 1, 3]);
    });
    it('la place visée suit l\'ordre de lecture', () => {
        const a = P.parRangee(P.depart(6), 2), { places } = P.placer(a, films(6));
        const viser = (x, y, page = 0) => P.placeVisee(a, places, 5, page, x, y);
        expect(viser(40, 110)).toBe(0);
        expect(viser(290, 110)).toBe(1);
        expect(viser(600, 110)).toBe(2);
        expect(viser(50, places[2].y + 40)).toBe(2);
        expect(viser(300, 780)).toBe(5);
        expect(viser(50, 50, 1)).toBe(5);
    });
    it('retirer, puis remettre à sa place dans le film ; la dernière ne se retire pas', () => {
        const a = P.retirer(P.retirer(P.dimensionner(P.depart(4), films(4), 1, 200), 2), 1);
        expect([a.ordre, a.dehors, a.largeurs]).toEqual([[0, 3], [1, 2], {}]);
        expect(P.remettre(a, 2)).toMatchObject({ ordre: [0, 2, 3], dehors: [1] });
        expect(P.remettre(P.retirer(P.depart(2), 1), 1).ordre).toEqual([0, 1]);
        const seule = P.depart(1);
        expect(P.retirer(seule, 0)).toBe(seule);
    });
});
