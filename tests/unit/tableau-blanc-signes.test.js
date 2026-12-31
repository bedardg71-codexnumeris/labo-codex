// Tableau blanc, lot E1 (31 déc. 2026) — le signe, sans navigateur.
//
// Jugé ici :
//   1. la géométrie d'un signe (js/tableau-blanc-signes.js) : son cadre, sa boîte, tourner, agrandir, dupliquer ;
//   2. « Déverrouiller » et « Verrouiller » : un aller-retour rend le même schéma ;
//   3. ce qu'un signe REÇU doit respecter (`refus`), et le partage qui s'en sert (js/tableau-blanc-partage.js) ;
//   4. ce que le contenu du tableau sait d'un signe (js/tableau-blanc-contenu.js, js/tableau-blanc-tableaux.js) :
//      du matériel, gardé quand on reprend un tableau sans ce qui est écrit, pris par tout son cadre.
//
// Le dessin et les gestes, sur la vraie page : tests/integration/tableau-blanc-signes.spec.js.
// BREAK-TESTS joués le 31 déc. 2026 : dits au rapport du lot (§ preuves).

import { describe, it, expect, beforeEach } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

let win, S, C, T, P;

beforeEach(() => {
    const db = { getSync: (k, d = null) => d, get: async (k, d = null) => d, setSync: () => {}, removeSync: () => {}, keysSync: () => [] };
    win = chargerScript('js/partage-schemas.js', { db });
    ['js/tableau-blanc-signes.js', 'js/date-en-lettres.js', 'js/tableau-blanc-rangement.js', 'js/tableau-blanc-contenu.js', 'js/tableau-blanc-tableaux.js',
        'js/tableau-blanc-bibliotheque.js', 'js/tableau-blanc-partage.js'].forEach((f) => chargerScript(f, { db }, win));
    S = win.TableauBlancSignes; C = win.TableauBlancContenu; T = win.TableauBlancTableaux; P = win.TableauBlancPartage;
});

const carre = (plus) => Object.assign({ id: 's1', k: 'signe', nom: 'Carré', x: 100, y: 200, a: 0, s: 1, m: 1, pieces: [{ id: 'p1', t: 'rect', w: 40, h: 20, eb: 0, c: '#ff0000' }] }, plus);
const schema = () => ({ id: 'sch', k: 'signe', bloc: 1, nom: 'Montage', x: 500, y: 300, a: 0, s: 1, m: 1, pieces: [
    { id: 'g1', t: 'groupe', nom: 'Caméra', x: -100, y: 0, a: 90, pieces: [{ id: 'g1a', t: 'rect', w: 30, h: 20, eb: 0 }, { id: 'g1b', t: 'faisceau', x: 15, o: 20, l: 100 }] },
    { id: 'l1', t: 'ligne', nom: 'Axe', x: 50, y: 40, p: [-60, 0, 60, 0], e: 4 },
    { id: 't1', t: 'texte', txt: '2A', x: 0, y: -80, z: 40 }] });
const proche = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 0.11);

describe('signe · sa géométrie', () => {
    it('la boîte d\'un signe droit est celle de ses pièces, à sa place', () => {
        expect(S.boite(carre())).toEqual([80, 190, 120, 210]);
        expect(S.centre(carre())).toEqual([100, 200]);
    });

    it('agrandi, retourné, tourné : la boîte suit', () => {
        expect(S.boite(carre({ s: 2 }))).toEqual([60, 180, 140, 220]);
        expect(proche(S.boite(carre({ a: 90 })), [90, 180, 110, 220])).toBe(true);
        expect(S.boite(carre({ m: -1 }))).toEqual([80, 190, 120, 210]);
    });

    it('⭐ un point est pris par tout le cadre, même tourné, et pas à côté', () => {
        const o = carre({ a: 90 });
        expect(S.touche(o, 100, 218, 0)).toBe(true);    // dans le cadre tourné (haut de 40)
        expect(S.touche(o, 118, 200, 0)).toBe(false);   // dans la boîte d'AVANT la rotation seulement
        expect(S.touche(o, 113, 200, 4)).toBe(true);    // à la tolérance près
    });

    it('le faisceau d\'une caméra ne fait pas son cadre ; celui d\'un schéma compte tout', () => {
        const camera = { id: 'c', k: 'signe', x: 0, y: 0, pieces: [{ id: 'a', t: 'rect', w: 30, h: 20, eb: 0 }, { id: 'b', t: 'faisceau', x: 15, o: 20, l: 100 }] };
        expect(S.cadre(camera)).toEqual([-15, -10, 15, 10]);
        expect(S.cadre(Object.assign({}, camera, { bloc: 1 }))[2]).toBeGreaterThan(100);
    });

    it('⭐ tourner : autour du milieu du cadre, qui ne bouge pas, et l\'original n\'est pas touché', () => {
        const o = { id: 's', k: 'signe', x: 100, y: 100, a: 0, s: 1, m: 1, pieces: [{ id: 'p', t: 'rect', x: 50, y: 0, w: 20, h: 20, eb: 0 }] };
        const avant = JSON.stringify(o), t = S.tourne(o, 90);
        expect(JSON.stringify(o)).toBe(avant);
        expect(t.a).toBe(90);
        expect(proche(S.centre(t), S.centre(o))).toBe(true);
        expect(proche([t.x, t.y], [150, 50])).toBe(true);
        expect(S.tourne(S.tourne(o, 170), 30).a).toBe(-160);   // l'angle reste entre -180 et 180
    });

    it('déplacer et agrandir : une copie, la taille multipliée, jamais nulle', () => {
        const o = carre(), g = S.transforme(o, (x, y) => [x * 2, y * 2], 2);
        expect([g.x, g.y, g.s]).toEqual([200, 400, 2]);
        expect(o.s).toBe(1);
        expect(S.transforme(o, (x, y) => [x, y], 0.000001).s).toBe(0.02);
    });

    it('⭐ dupliquer : le signe et CHAQUE pièce ont un id neuf', () => {
        let n = 0;
        const copie = S.avecIdsNeufs(schema(), () => 'n' + (++n));
        const ids = [];
        (function voir(o) { ids.push(o.id); (o.pieces || []).forEach(voir); })(copie);
        expect(ids).toEqual(['n1', 'n2', 'n3', 'n4', 'n5', 'n6']);
        expect(S.compter(copie)).toBe(5);
    });

    it('les petits chiffres d\'une formule : indices et exposants', () => {
        expect(S.morceaux({ txt: '2 H\u2082O' })).toEqual([{ k: 'n', t: '2 H' }, { k: 'b', t: '2' }, { k: 'n', t: 'O' }]);
        expect(S.morceaux({ txt: 'x2', fm: 'nh' })).toEqual([{ k: 'n', t: 'x' }, { k: 'h', t: '2' }]);
    });

    it('un chemin : ses points, arcs compris', () => {
        const pts = S.pointsDuChemin('M0 0H10V10A10 10 0 0 1 0 20Z');
        expect(pts.slice(0, 6)).toEqual([0, 0, 10, 0, 10, 10]);
        expect(Math.abs(pts[pts.length - 2])).toBeLessThan(0.001);
        expect(Math.abs(pts[pts.length - 1] - 20)).toBeLessThan(0.001);
    });
});

describe('signe · « Déverrouiller » et « Verrouiller »', () => {
    it('⭐ déverrouiller libère d\'UN niveau : chaque pièce devient un signe à sa place, qui sait d\'où il vient', () => {
        const L = S.liberer(schema());
        expect(L.map((o) => o.id)).toEqual(['g1', 'l1', 't1']);
        expect(L.every((o) => o.k === 'signe' && o.b === 'sch' && o.bn === 'Montage' && !o.bloc)).toBe(true);
        expect([L[0].x, L[0].y, L[0].a, L[0].nom]).toEqual([400, 300, 90, 'Caméra']);
        expect(L[0].pieces.map((p) => p.id)).toEqual(['g1a', 'g1b']);     // la caméra reste un signe entier
        expect(L[1].pieces).toEqual([{ id: 'l1.1', t: 'ligne', nom: 'Axe', x: 0, y: 0, p: [-60, 0, 60, 0], e: 4, a: 0, s: 1, m: 1 }]);
        expect(L.every((o) => C.estSigne(o))).toBe(true);
    });

    it('⭐ déverrouiller puis verrouiller : le même dessin, à la même place, sous le même id', () => {
        const s = schema(), L = S.liberer(s), r = S.reunir(L);
        expect([r.id, r.nom, r.bloc]).toEqual(['sch', 'Montage', 1]);
        expect(r.pieces.map((p) => p.id)).toEqual(['g1', 'l1', 't1']);
        expect(r.pieces[1].t).toBe('ligne');                               // la pièce seule redevient cette pièce, sans groupe de plus
        expect(proche(S.boite(r), S.boite(s))).toBe(true);
        const L2 = S.liberer(r);
        L2.forEach((o, i) => expect(proche([o.x, o.y, o.a], [L[i].x, L[i].y, L[i].a])).toBe(true));
        expect(JSON.stringify(S.reunir(S.liberer(r)))).toBe(JSON.stringify(r));   // stable dès le deuxième tour
    });

    it('un schéma tourné, agrandi et retourné : ses signes libérés gardent sa pose', () => {
        const s = Object.assign(schema(), { a: 90, s: 2, m: -1 });
        const L = S.liberer(s);
        expect(proche([L[0].x, L[0].y], [500, 500])).toBe(true);   // (-100, 0) retourné, doublé, tourné d'un quart
        expect([L[0].s, L[0].m, L[0].a]).toEqual([2, -1, 0]);
        expect(proche(S.boite(S.reunir(L)), S.boite(s))).toBe(true);
    });

    it('⭐ un signe d\'une seule pièce garde son nom à travers l\'aller-retour (il reste un signe, pas une pièce nue)', () => {
        const s = { id: 'sch', k: 'signe', bloc: 1, nom: 'Montage', x: 0, y: 0, pieces: [{ id: 'g', t: 'groupe', nom: 'Rond', x: 50, y: 0, pieces: [{ id: 'ga', t: 'ellipse', w: 20, h: 20 }] }] };
        const r = S.reunir(S.liberer(s));
        expect(r.pieces.map((p) => [p.id, p.t, p.nom])).toEqual([['g', 'groupe', 'Rond']]);
        expect(r.pieces[0].pieces.map((p) => p.id)).toEqual(['ga']);
    });

    it('un signe déplacé avant de verrouiller reste où on l\'a mis', () => {
        const L = S.liberer(schema());
        L[2] = S.transforme(L[2], (x, y) => [x + 300, y]);
        const r = S.reunir(L);
        expect(proche(S.boite(S.liberer(r)[2]), S.boite(L[2]))).toBe(true);
    });
});

describe('signe · ce qu\'un fichier reçu doit respecter', () => {
    const refuse = (change) => { const o = schema(); change(o); return S.refus(o); };

    it('un schéma sain passe', () => { expect(S.refus(schema())).toBeNull(); });

    it('⭐ refusés : sorte inconnue, nombre non fini, chemin qui n\'en est pas un, couleur qui n\'en est pas une', () => {
        expect(refuse((o) => { o.pieces[0].t = 'script'; })).toMatch(/sorte/);
        expect(refuse((o) => { o.pieces[1].x = Infinity; })).toMatch(/nombre/);
        expect(refuse((o) => { o.x = 1e9; })).toMatch(/nombre/);
        expect(refuse((o) => { o.s = 0; })).toMatch(/taille/);
        expect(refuse((o) => { o.pieces.push({ id: 'd', t: 'dessin', d: 'M0 0L5 5<script>' }); })).toMatch(/chemin/);
        expect(refuse((o) => { o.pieces.push({ id: 'd', t: 'dessin', d: 'M0 0'.repeat(2000) }); })).toMatch(/refus/);
        expect(refuse((o) => { o.pieces[0].pieces[0].c = 'url(javascript:alert(1))'; })).toMatch(/couleur/);
        expect(refuse((o) => { o.pieces[1].p = [0, 0, 'a', 1]; })).toMatch(/nombre|ligne/);
        expect(refuse((o) => { o.pieces[2].txt = 'x'.repeat(301); })).toMatch(/texte/);
        expect(refuse((o) => { o.nom = 'x'.repeat(301); })).toMatch(/texte/);
        expect(refuse((o) => { o.pieces[1].x = '12'; })).toMatch(/nombre attendu/);
        expect(refuse((o) => { o.pieces.push({ id: 'l', t: 'ligne', p: [0, 0] }); })).toMatch(/ligne sans ses deux bouts/);
        expect(refuse((o) => { for (let i = 0; i < 41; i++) o.pieces[2]['c' + i] = 1; })).toMatch(/trop de champs/);
    });

    it('⭐ refusés : un champ interne, un objet glissé dans un champ, un champ sans borne', () => {
        expect(refuse((o) => { o.pieces[0]._proto = 1; })).toMatch(/champ/);
        expect(refuse((o) => { o.pieces[2].zzz = { a: 1 }; })).toMatch(/champ/);
        expect(refuse((o) => { o.inconnu = 'x'.repeat(7000); })).toMatch(/texte/);
        expect(refuse((o) => { o.pieces[2].liste = new Array(7000).fill(1); })).toMatch(/liste/);
    });

    it('⭐ refusés : trop de pièces, pièces trop emboîtées, deux pièces du même id, des pièces hors d\'un groupe', () => {
        expect(refuse((o) => { for (let i = 0; i < 3001; i++) o.pieces.push({ id: 'n' + i, t: 'rect', w: 1, h: 1 }); })).toMatch(/trop de pi/);
        expect(refuse((o) => { let g = o.pieces[0]; for (let i = 0; i < 9; i++) { const n = { id: 'e' + i, t: 'groupe', pieces: [] }; g.pieces.push(n); g = n; } })).toMatch(/embo/);
        expect(refuse((o) => { o.pieces[1].id = 'g1a'; })).toMatch(/double/);
        expect(refuse((o) => { o.pieces[1].pieces = []; })).toMatch(/hors/);
        expect(refuse((o) => { o.pieces[1].id = 7; })).toMatch(/identifiant/);
    });

    it('⭐ le partage s\'en sert : un tableau à signe sain est accepté, un signe abîmé le fait refuser', () => {
        const sain = { version: 1, objets: [schema(), carre()] };
        expect(P.verifierContenu(sain)).toEqual([]);
        const abime = { version: 1, objets: [schema()] };
        abime.objets[0].pieces[0].t = 'iframe';
        expect(P.verifierContenu(abime).map((p) => p.message).join(' ')).toMatch(/signe refus/);
        // Les pièces pèsent dans le poids du tableau : 130 signes de 3 000 pièces dépassent la borne du partage.
        const lourd = { version: 1, objets: [] };
        for (let n = 0; n < 130; n++) {
            const pieces = [];
            for (let i = 0; i < 3000; i++) pieces.push({ id: 'p' + i, t: 'rect', w: 1, h: 1 });
            lourd.objets.push({ id: 'lourd' + n, k: 'signe', x: 0, y: 0, pieces });
        }
        expect(P.verifierContenu(lourd).map((p) => p.message).join(' ')).toMatch(/trop lourd/);
        const sansPieces = { version: 1, objets: [{ id: 'x', k: 'signe', x: 0, y: 0 }] };
        expect(P.verifierContenu(sansPieces).length).toBeGreaterThan(0);   // pas un signe : une sorte inconnue, refusée à l'entrée
    });
});

describe('signe · ce que le tableau en sait', () => {
    const trait = { id: 't', k: 'trait', o: 'stylo', c: '#111111', e: 2, p: [95, 195, 0, 105, 205, 0] };

    it('un signe est connu, du matériel, pas de l\'écrit', () => {
        expect([C.estConnu(carre()), C.estMateriel(carre()), C.estEcrit(carre()), C.estSupport(carre())]).toEqual([true, true, false, false]);
        expect(C.estSigne({ id: 'x', k: 'signe', x: 0, y: 0 })).toBe(false);   // sans ses pièces, ce n'en est pas un
    });

    it('⭐ S1 — reprendre un tableau SANS ce qui est écrit garde les signes', () => {
        const repris = T.contenuAReprendre({ version: 1, objets: [carre(), trait] }, false);
        expect(repris.objets.map((o) => o.id)).toEqual(['s1']);
    });

    it('au même point, l\'écrit passe devant le signe ; le signe est pris quand il est seul', () => {
        expect(C.objetAuPoint([carre(), trait], 100, 200, 4).id).toBe('t');
        expect(C.objetAuPoint([carre()], 100, 200, 4).id).toBe('s1');
        expect(C.objetAuPoint([carre()], 300, 200, 4)).toBeNull();
    });

    it('déplacer un signe par le contenu : une copie à sa nouvelle place, ses pièces intactes', () => {
        const o = carre(), d = C.decale(o, 10, -20);
        expect([d.x, d.y]).toEqual([110, 180]);
        expect(d.pieces).toEqual(o.pieces);
        expect(o.x).toBe(100);
    });
});
