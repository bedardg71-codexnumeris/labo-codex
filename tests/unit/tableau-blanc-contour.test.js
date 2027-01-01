// Tableau blanc, lot E2-d (31 déc. 2026) — LE CONTOUR À POINTS (js/tableau-blanc-contour.js) et LE TEXTE À INDICES
// (js/tableau-blanc-formules.js) : les calculs, sans navigateur.
//
// Jugé ici :
//   1. le tracé d'un contour : droites entre deux angles, courbes dès qu'une tige y mène ; ouvert ou fermé ;
//   2. le signe d'un contour tracé : posé au milieu de ses points, accepté comme un signe reçu ;
//   3. la retouche : déplacer un point, tirer une tige (l'autre suit), ajouter sans changer la forme, retirer, courber,
//      fermer, surface ; jamais l'objet d'origine ; les bornes ;
//   4. le texte à indices : `fm` suit la frappe, un bouton marque les caractères choisis, la pièce ne porte `fm` que
//      s'il sert.
import { describe, it, expect, beforeEach } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

let K, S, F;
beforeEach(() => {
    const win = chargerScript('js/tableau-blanc-signes.js', {});
    ['js/tableau-blanc-contour.js', 'js/tableau-blanc-formules.js'].forEach((f) => chargerScript(f, {}, win));
    K = win.TableauBlancContour; S = win.TableauBlancSignes; F = win.TableauBlancFormules;
});

const angle = (x, y) => [x, y, 0, 0, 0, 0];
const triangle = () => [...angle(100, 100), ...angle(300, 100), ...angle(200, 260)];
const fige = (o) => JSON.stringify(o);
const piece = (signe) => signe.pieces[0];

describe('contour · le tracé', () => {
    it('⭐ deux angles : une droite ; une tige : une courbe ; fermé : il revient au départ et finit par Z', () => {
        expect(K.chemin([...angle(0, 0), ...angle(10, 0)], false)).toBe('M0 0L10 0');
        expect(K.chemin([0, 0, 0, 0, 5, 5, 10, 0, -5, 5, 0, 0], false)).toBe('M0 0C5 5 5 5 10 0');
        expect(K.chemin([...angle(0, 0), ...angle(10, 0), ...angle(5, 8)], true)).toBe('M0 0L10 0L5 8L0 0Z');
    });
    it('une liste qui n\'est pas faite de sixains de nombres n\'est pas un contour', () => {
        expect(K.combien(triangle())).toBe(3);
        expect(K.combien([1, 2, 3])).toBe(0);
        expect(K.combien(angle(0, 0))).toBe(0);
        expect(K.combien([...angle(0, 0), 1, 2, 3, 4, 5, 'x'])).toBe(0);
        expect(K.combien([...angle(0, 0), 1, 2, 3, 4, 5, NaN])).toBe(0);
        expect(K.combien(new Array((K.POINTS_MAX + 1) * 6).fill(0))).toBe(0);
    });
});

describe('contour · le signe tracé', () => {
    it('⭐ fermé : une surface, posée au milieu de ses points, que le lecteur de signes accepte et mesure', () => {
        const s = K.signeDe(triangle(), true, 'C1');
        expect([s.x, s.y]).toEqual([200, 180]);
        const p = piece(s);
        expect(p.t).toBe('dessin');
        expect(p.f).toBe(1);
        expect(p.tr).toBeUndefined();
        expect(p.d).toBe('M-100 -80L100 -80L0 80L-100 -80Z');
        expect(S.refus(s)).toBeNull();
        const b = S.boite(s);
        expect(Math.round(b[0])).toBeLessThanOrEqual(100);
        expect(Math.round(b[2])).toBeGreaterThanOrEqual(300);
        expect(K.etat(s)).toEqual({ points: 3, ferme: true, surface: true });
    });
    it('ouvert : un tracé seulement ; moins de deux points, ou fermé à deux : rien', () => {
        const s = K.signeDe([...angle(0, 0), ...angle(40, 0)], false, 'C2');
        expect(piece(s).tr).toBe(1);
        expect(piece(s).f).toBeUndefined();
        expect(K.etat(s)).toEqual({ points: 2, ferme: false, surface: false });
        expect(K.signeDe(angle(0, 0), false, 'C3')).toBeNull();
        expect(K.signeDe([...angle(0, 0), ...angle(40, 0)], true, 'C4')).toBeNull();
    });
    it('un signe de plusieurs pièces, un schéma ou un dessin sans points n\'est pas un contour', () => {
        const s = K.signeDe(triangle(), true, 'C1');
        expect(K.estContour(s)).toBe(true);
        expect(K.estContour(Object.assign({}, s, { bloc: 1 }))).toBe(false);
        expect(K.estContour(Object.assign({}, s, { pieces: [piece(s), { id: 'x', t: 'rect', w: 1, h: 1 }] }))).toBe(false);
        expect(K.estContour(Object.assign({}, s, { pieces: [{ id: 'x', t: 'dessin', d: 'M0 0L1 1' }] }))).toBe(false);
        expect(K.poignees(Object.assign({}, s, { bloc: 1 }), 0)).toEqual([]);
    });
});

describe('contour · la retouche', () => {
    it('⭐ une poignée par point, à sa place sur le tableau, même tourné et agrandi ; le point courant est marqué', () => {
        const s = K.signeDe(triangle(), true, 'C1');
        const P = K.poignees(s, 1);
        expect(P.map((h) => [h.i, h.quoi, Math.round(h.x), Math.round(h.y)])).toEqual([[0, 'p', 100, 100], [1, 'p', 300, 100], [2, 'p', 200, 260]]);
        expect(P.every((h) => h.regle && h.contour)).toBe(true);
        expect(P.map((h) => !!h.courant)).toEqual([false, true, false]);
        const grand = Object.assign({}, s, { s: 2, a: 90 });
        const Q = K.poignees(grand, 0);
        expect([Math.round(Q[0].x), Math.round(Q[0].y)]).toEqual([360, -20]);
        // Les tiges : celles du point courant seulement, chacune reliée à son point.
        const courbe = K.signeDe([0, 0, -20, 0, 20, 0, 100, 0, -20, 0, 20, 0, 50, 80, 0, 0, 0, 0], true, 'C6');
        expect(K.poignees(courbe, 1).map((h) => [h.i, h.quoi])).toEqual([[0, 'p'], [1, 'p'], [1, 'a'], [1, 'b'], [2, 'p']]);
        expect(K.poignees(courbe, 2).map((h) => [h.i, h.quoi])).toEqual([[0, 'p'], [1, 'p'], [2, 'p']]);
    });
    it('⭐ déplacer un point : lui seul bouge, le tracé est refait, l\'original n\'est pas touché', () => {
        const s = K.signeDe(triangle(), true, 'C1'), avant = fige(s);
        const t = K.regle(s, { i: 2, quoi: 'p' }, 220, 300);
        expect(fige(s)).toBe(avant);
        expect(piece(t).pts.slice(12, 14)).toEqual([20, 120]);
        expect(piece(t).pts.slice(0, 12)).toEqual(piece(s).pts.slice(0, 12));
        expect(piece(t).d).toBe('M-100 -80L100 -80L20 120L-100 -80Z');
    });
    it('déplacer un point d\'un contour tourné et agrandi : le point arrive sous le doigt', () => {
        const s = Object.assign(K.signeDe(triangle(), true, 'C1'), { s: 2, a: 90, m: -1 });
        const t = K.regle(s, { i: 0, quoi: 'p' }, 50, 60);
        const h = K.poignees(t, 0)[0];
        expect([Math.round(h.x), Math.round(h.y)]).toEqual([50, 60]);
    });
    it('⭐ courber un angle lui donne deux tiges opposées ; tirer l\'une mène l\'autre à l\'opposé ; recourber : un angle', () => {
        const s = K.signeDe(triangle(), true, 'C1');
        const c = K.courber(s, 1);
        const q = piece(c).pts.slice(6, 12);
        expect(q.slice(2)).toEqual([-25, -40, 25, 40]);
        expect(piece(c).d).toContain('C');
        const P = K.poignees(c, 1);
        expect(P.map((h) => h.quoi)).toEqual(['p', 'p', 'a', 'b', 'p']);
        expect(P[2].tige.map(Math.round)).toEqual([300, 100]);
        const t = K.regle(c, { i: 1, quoi: 'b' }, 330, 130);
        expect(piece(t).pts.slice(8, 12)).toEqual([-30, -30, 30, 30]);
        const u = K.regle(c, { i: 1, quoi: 'a' }, 290, 80);
        expect(piece(u).pts.slice(8, 12)).toEqual([-10, -20, 10, 20]);
        expect(piece(K.courber(c, 1)).pts).toEqual(piece(s).pts);
    });
    it('⭐ ajouter un point coupe le côté en deux sans changer la forme ; sur le dernier point d\'un contour ouvert : rien', () => {
        const s = K.signeDe(triangle(), true, 'C1');
        const t = K.ajouter(s, 0);
        expect(K.etat(t).points).toBe(4);
        expect(piece(t).pts.slice(6, 12)).toEqual([0, -80, 0, 0, 0, 0]);   // un côté droit reste droit : le point neuf est un angle
        // Une courbe coupée garde sa forme : le milieu de la courbe d'origine est le point neuf.
        const courbe = K.signeDe([0, 0, 0, 0, 0, 40, 100, 0, 0, 40, 0, 0], false, 'C5');
        const u = K.ajouter(courbe, 0);
        expect(piece(u).pts.slice(6, 8)).toEqual([0, 30]);
        expect(piece(u).pts.slice(4, 6)).toEqual([0, 20]);
        expect(K.ajouter(courbe, 1)).toBeNull();
        expect(K.ajouter(s, 7)).toBeNull();
        const dernier = K.ajouter(s, 2);
        expect(piece(dernier).pts.slice(18, 20)).toEqual([-50, 0]);
    });
    it('un contour plein ne reçoit plus de point', () => {
        const pts = [];
        for (let i = 0; i < K.POINTS_MAX; i++) pts.push(i * 3, (i % 2) * 5, 0, 0, 0, 0);
        const s = K.signeDe(pts, false, 'C6');
        expect(S.refus(s)).toBeNull();
        expect(K.ajouter(s, 0)).toBeNull();
    });
    it('⭐ retirer un point ; il en reste toujours deux, trois pour un contour fermé', () => {
        const s = K.signeDe([...triangle(), ...angle(100, 260)], true, 'C1');
        const t = K.retirer(s, 3);
        expect(piece(t).pts).toEqual(piece(K.signeDe(triangle(), true, 'x')).pts);
        expect(K.retirer(t, 0)).toBeNull();
        const ouvert = K.signeDe(triangle(), false, 'C7');
        expect(K.etat(K.retirer(ouvert, 0)).points).toBe(2);
        expect(K.retirer(K.retirer(ouvert, 0), 0)).toBeNull();
        expect(K.retirer(s, 9)).toBeNull();
    });
    it('⭐ « Fermer / Ouvrir » : fermé, une surface ; rouvert, un tracé ; « Surface » ne vaut que fermé', () => {
        const ouvert = K.signeDe(triangle(), false, 'C8');
        expect(K.surface(ouvert)).toBeNull();
        const ferme = K.fermer(ouvert);
        expect(K.etat(ferme)).toEqual({ points: 3, ferme: true, surface: true });
        expect(piece(ferme).d.slice(-1)).toBe('Z');
        expect(piece(ferme).c).not.toBe(piece(ouvert).c);
        const trace = K.surface(ferme);
        expect(K.etat(trace)).toEqual({ points: 3, ferme: true, surface: false });
        expect(piece(trace).d.slice(-1)).toBe('Z');
        expect(piece(trace).tr).toBe(1);
        expect(K.etat(K.surface(trace)).surface).toBe(true);
        expect(K.etat(K.fermer(ferme))).toEqual({ points: 3, ferme: false, surface: false });
        expect(K.fermer(K.signeDe([...angle(0, 0), ...angle(9, 9)], false, 'C9'))).toBeNull();
        [ferme, trace, K.courber(ferme, 0), K.ajouter(ferme, 1)].forEach((x) => expect(S.refus(x)).toBeNull());
    });
});

describe('texte à indices', () => {
    it('⭐ ce qu\'on tape prend le mode allumé ; ce qui était là garde sa place', () => {
        let fm = F.ajuster('', '', 'H', 'n');
        fm = F.ajuster('H', fm, 'H2', 'b');
        fm = F.ajuster('H2', fm, 'H2O', 'n');
        expect(fm).toBe('nbn');
        // Une lettre tapée au milieu, en exposant : le reste ne bouge pas.
        expect(F.ajuster('H2O', 'nbn', 'H2+O', 'h')).toBe('nbhn');
        // Effacer : la place de ce qui reste suit.
        expect(F.ajuster('H2+O', 'nbhn', 'H+O', 'n')).toBe('nhn');
        expect(F.ajuster('H2O', 'nbn', '', 'b')).toBe('');
        // Remplacer ce qui est choisi : ce qui entre prend le mode.
        expect(F.ajuster('CO2', 'nnb', 'CH42', 'b')).toBe('nbbb');
    });
    it('⭐ un bouton marque les caractères choisis ; s\'ils le sont déjà tous, ils reviennent sur la ligne', () => {
        expect(F.marquer('nnn', 1, 2, 'b')).toBe('nbn');
        expect(F.marquer('nbn', 1, 2, 'b')).toBe('nnn');
        expect(F.marquer('nbn', 0, 3, 'b')).toBe('bbb');
        expect(F.marquer('nbn', 1, 2, 'h')).toBe('nhn');
        expect(F.marquer('nnn', 2, 2, 'b')).toBe('nnn');
        expect(F.marquer('nnn', -4, 99, 'h')).toBe('hhh');
        expect(F.modeDe('nbb', 1, 3)).toBe('b');
        expect(F.modeDe('nbb', 0, 3)).toBe('n');
    });
    it('⭐ la pièce : `fm` de la longueur du texte, absent s\'il ne sert pas ; le lecteur de signes la découpe', () => {
        const p = F.piece('H2O', 'nbn');
        expect(p).toMatchObject({ t: 'texte', txt: 'H2O', fm: 'nbn' });
        expect(S.morceaux(p)).toEqual([{ k: 'n', t: 'H' }, { k: 'b', t: '2' }, { k: 'n', t: 'O' }]);
        expect(F.piece('Eau', 'nnn').fm).toBeUndefined();
        expect(F.piece('x2', 'nhzzz').fm).toBe('nh');
        expect(F.piece('   ', '')).toBeNull();
        expect(F.piece('a\nb', '').txt).toBe('a b');
        expect(F.piece('x'.repeat(400), '').txt.length).toBe(F.TEXTE_MAX);
        expect(F.normal('abc', 'bX')).toBe('bnn');
        expect(S.refus({ id: 's', k: 'signe', x: 0, y: 0, pieces: [Object.assign({ id: 's.1' }, p)] })).toBeNull();
    });
    it('réécrire une pièce garde sa taille, sa couleur et le reste ; l\'originale n\'est pas touchée', () => {
        const avant = { id: 'T.1', t: 'texte', txt: 'CO2', fm: 'nnb', z: 40, c: '#aa0000', al: 'g' };
        const fige0 = fige(avant);
        const p = F.piece('CO', 'nn', avant);
        expect(p).toEqual({ id: 'T.1', t: 'texte', txt: 'CO', z: 40, c: '#aa0000', al: 'g' });
        expect(fige(avant)).toBe(fige0);
        expect(F.texteDe({ k: 'signe', pieces: [avant] })).toBe(avant);
        expect(F.texteDe({ k: 'signe', bloc: 1, pieces: [avant] })).toBeNull();
        expect(F.texteDe({ k: 'signe', pieces: [avant, avant] })).toBeNull();
        expect(F.texteDe({ k: 'signe', pieces: [{ t: 'rect' }] })).toBeNull();
    });
    it('les quatre symboles offerts', () => {
        expect(F.SYMBOLES).toEqual(['→', 'Δ', 'θ', '×']);
    });
});
