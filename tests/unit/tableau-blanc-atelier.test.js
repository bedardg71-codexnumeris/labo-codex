// Tableau blanc, lot E2-a (31 déc. 2026) — L'ATELIER : les pièces de base, grouper, dégrouper (js/tableau-blanc-atelier.js).
//
// Jugé ici, sans navigateur :
//   1. chaque pièce de la bande est un signe sain d'une seule pièce, que le lecteur des signes accepte ;
//   2. « Grouper » : signes, traits du stylo et textes deviennent UN signe dont le dessin ne bouge pas d'un point ;
//      le surligneur, les formes, les tampons, les images et ce qui est attaché à une image n'y entrent pas ;
//   3. « Dégrouper » : l'inverse, d'un niveau ; un signe d'une seule pièce n'a rien à libérer ;
//   4. un schéma porte `bloc: 1`.
import { describe, it, expect, beforeEach } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

let A, S, C;
beforeEach(() => {
    const win = chargerScript('js/tableau-blanc-signes.js', {});
    ['js/tableau-blanc-contenu.js', 'js/tableau-blanc-atelier.js'].forEach((f) => chargerScript(f, {}, win));
    A = win.TableauBlancAtelier; S = win.TableauBlancSignes; C = win.TableauBlancContenu;
});

const rect = (plus) => Object.assign({ id: 'r', k: 'signe', nom: 'Rectangle', x: 100, y: 200, a: 0, s: 1, m: 1, pieces: [{ id: 'r.1', t: 'rect', w: 120, h: 80, c: '#cfe0f5' }] }, plus);
const rond = (plus) => Object.assign({ id: 'o', k: 'signe', nom: 'Ovale', x: 300, y: 200, a: 30, s: 2, m: 1, pieces: [{ id: 'o.1', t: 'ellipse', w: 60, h: 40, c: '#cfe0f5' }] }, plus);
const trait = (plus) => Object.assign({ id: 't', k: 'trait', o: 'stylo', c: '#d8322a', e: 3, p: [10, 10, 50, 40, 20, 60, 90, 30, 70] }, plus);
const texte = (plus) => Object.assign({ id: 'x', k: 'texte', x: 400, y: 300, text: 'Acide\nBase', fontSize: 20, color: '#1a1a2e' }, plus);
const proche = (a, b, tolerance = 0.2) => a.every((v, i) => Math.abs(v - b[i]) <= tolerance);

describe('atelier · les pièces de la bande', () => {
    it('⭐ onze pièces : rectangle, ovale, triangle, les deux qui s\'ouvrent (angle, faisceau), et six lignes (droite, fléchée, tiretée, courbe, double, triple)', () => {
        expect(A.PIECES.map((p) => p.sorte)).toEqual(['rect', 'ellipse', 'tri', 'angle', 'faisceau', 'ligne', 'fleche', 'tirets', 'courbe', 'double', 'triple']);
        expect(A.PIECES.filter((p) => p.piece.t === 'ligne').map((p) => [p.sorte, !!p.piece.fl, !!p.piece.ti, p.piece.mu || 1, p.piece.p.length])).toEqual([
            ['ligne', false, false, 1, 4], ['fleche', true, false, 1, 4], ['tirets', false, true, 1, 4], ['courbe', false, false, 1, 6], ['double', false, false, 2, 4], ['triple', false, false, 3, 4]]);
    });

    it('⭐ chacune donne un signe d\'une seule pièce que le lecteur des signes accepte, et une copie à chaque fois', () => {
        A.PIECES.forEach((p) => {
            const signe = A.pieceNeuve(p.sorte);
            expect(C.estSigne(signe), p.sorte).toBe(true);
            expect(S.refus(signe), p.sorte).toBeFalsy();
            expect(signe.pieces.length).toBe(1);
            expect(signe.nom).toBe(p.nom);
            const b = S.boite(signe);
            expect(b[2] - b[0], p.sorte).toBeGreaterThan(20);
        });
        A.pieceNeuve('rect').pieces[0].w = 1;
        expect(A.pieceNeuve('rect').pieces[0].w).toBe(120);
        expect(A.pieceNeuve('inconnue')).toBeNull();
    });
});

describe('atelier · grouper', () => {
    it('⭐ deux signes deviennent UN signe ; son dessin ne bouge pas : la boîte du groupe est celle des deux réunis', () => {
        const a = rect(), b = rond();
        const g = A.grouper([a, b], { id: 'G', nom: 'Les deux' });
        expect([g.id, g.k, g.nom, g.a, g.s, g.m, g.bloc]).toEqual(['G', 'signe', 'Les deux', 0, 1, 1, undefined]);
        expect(g.pieces.length).toBe(2);
        // Chaque pièce, remise sur le tableau, est où son signe était, avec son angle et sa taille.
        const [p, q] = g.pieces;
        expect(proche(S.applique(S.matrice(g), p.x, p.y), [100, 200])).toBe(true);
        expect(proche(S.applique(S.matrice(g), q.x, q.y), [300, 200])).toBe(true);
        expect([q.a, q.s, q.w, q.h]).toEqual([30, 2, 60, 40]);
        // Le signe est posé au milieu de sa boîte.
        const boite = S.boite(g);
        expect(proche([g.x, g.y], [(boite[0] + boite[2]) / 2, (boite[1] + boite[3]) / 2])).toBe(true);
        expect(S.refus(g)).toBeFalsy();
    });

    it('⭐ une pièce jamais retouchée redevient cette pièce ; un signe composé garde son groupe, son angle et sa taille', () => {
        const compose = { id: 'c', k: 'signe', nom: 'Composé', x: 50, y: 60, a: 45, s: 1.5, m: -1, pieces: [{ id: 'c1', t: 'rect', w: 10, h: 10 }, { id: 'c2', t: 'ellipse', w: 10, h: 10, x: 20 }] };
        const g = A.grouper([rect(), compose], { id: 'G' });
        expect(g.pieces.map((p) => p.t)).toEqual(['rect', 'groupe']);
        expect([g.pieces[0].id, g.pieces[0].nom, g.pieces[0].w]).toEqual(['r', 'Rectangle', 120]);
        expect([g.pieces[1].a, g.pieces[1].s, g.pieces[1].m, g.pieces[1].pieces.length]).toEqual([45, 1.5, -1, 2]);
    });

    it('⭐ un trait du stylo y entre sans sa pression, à sa place ; un texte y entre ligne par ligne, à la même hauteur', () => {
        const g = A.grouper([trait(), texte()], { id: 'G' });
        expect(g.pieces.map((p) => p.t)).toEqual(['trait', 'texte', 'texte']);
        const t = g.pieces[0];
        expect([t.c, t.e, t.p.length]).toEqual(['#d8322a', 3, 6]);
        // Le premier point du trait, remis sur le tableau : là où il a été tracé.
        expect(proche(S.applique(S.matrice(g), t.x + t.p[0], t.y + t.p[1]), [10, 10])).toBe(true);
        const [l1, l2] = g.pieces.slice(1);
        expect([l1.txt, l2.txt, l1.z, l1.al, l1.c]).toEqual(['Acide', 'Base', 20, 'g', '#1a1a2e']);
        expect(l2.y - l1.y).toBeCloseTo(26, 1);
        // La ligne de base de la première ligne reste celle du texte de départ (y = 300).
        expect(g.y + l1.y + 20 * 0.36).toBeCloseTo(300, 0);
        expect(g.x + l1.x).toBeCloseTo(400, 0);
        expect(S.refus(g)).toBeFalsy();
    });

    it('⛔ le surligneur, une forme, un tampon, une image et ce qui est attaché à une image n\'y entrent pas', () => {
        const dehors = [trait({ o: 'surligneur' }), { id: 'f', k: 'forme', type: 'ligne', x1: 0, y1: 0, x2: 10, y2: 10 }, { id: 'p', k: 'tampon', autocollantId: 'a', x: 0, y: 0, width: 10, height: 10 },
            { id: 'i', k: 'image', img: 'TI_1', x: 0, y: 0, l: 100, r: 1 }, trait({ id: 't2', sur: 'i', sl: 100 }), texte({ id: 'x2', sur: 'i', sl: 100 })];
        dehors.forEach((o) => expect(A.entre(o), o.id).toBe(false));
        expect(A.grouper(dehors, { id: 'G' })).toBeNull();
        expect(A.grouper(dehors.concat([rect()]), { id: 'G' }).pieces.length).toBe(1);
        expect(A.grouper([texte({ text: '  \n ' })], { id: 'G' })).toBeNull();
    });

    it('⭐ « Garder comme schéma » : le groupe porte `bloc: 1`, et « Déverrouiller » en rend les signes', () => {
        const g = A.grouper([rect(), rond()], { id: 'G', nom: 'Montage', bloc: true });
        expect(g.bloc).toBe(1);
        expect(S.liberer(g).map((o) => o.nom)).toEqual(['Rectangle', 'Ovale']);
    });

    it('⛔ les objets de départ ne sont pas modifiés', () => {
        const a = rect(), b = trait(), avant = JSON.stringify([a, b]);
        A.grouper([a, b], { id: 'G' });
        expect(JSON.stringify([a, b])).toBe(avant);
    });
});

describe('atelier · dégrouper', () => {
    it('⭐ grouper puis dégrouper rend les deux signes à leur place, sans trace du groupe', () => {
        const a = rect(), b = rond();
        const libres = A.degrouper(A.grouper([a, b], { id: 'G' }));
        expect(libres.length).toBe(2);
        expect(libres.map((o) => [o.id, o.nom, o.b, o.bn])).toEqual([['r', 'Rectangle', undefined, undefined], ['o', 'Ovale', undefined, undefined]]);
        expect(proche(S.boite(libres[0]), S.boite(a))).toBe(true);
        expect(proche([libres[1].x, libres[1].y], [300, 200])).toBe(true);
        expect([libres[1].a, libres[1].s]).toEqual([30, 2]);
    });

    it('⛔ un signe d\'une seule pièce simple n\'a rien à libérer ; d\'un seul groupe, il en libère le contenu', () => {
        expect(A.degrouper(rect())).toBeNull();
        const un = { id: 'u', k: 'signe', x: 0, y: 0, pieces: [{ id: 'g', t: 'groupe', x: 10, y: 0, pieces: [{ id: 'g1', t: 'rect', w: 5, h: 5 }, { id: 'g2', t: 'rect', w: 5, h: 5, x: 9 }] }] };
        expect(A.degrouper(un).length).toBe(1);
        expect(A.degrouper(A.degrouper(un)[0]).length).toBe(2);
    });
});
