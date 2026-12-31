// Tableau blanc, lot E2-c (31 déc. 2026) — LES ÉTAPES D'UN SCHÉMA : les calculs (js/tableau-blanc-etapes.js) et ce que
// le lecteur de signes en garde (js/tableau-blanc-signes.js).
//
// Jugé ici, sans navigateur :
//   1. dans l'atelier : ajouter, passer, supprimer une étape ; ce qui est propre à l'étape et ce qui est commun ;
//      un signe posé depuis, un signe caché ; jamais l'objet d'origine ;
//   2. de l'atelier au schéma : « Garder comme schéma » emporte les étapes, pièce par pièce ;
//   3. sur un tableau : le schéma à une étape, son cadre, déverrouiller, dupliquer ;
//   4. entre deux étapes : le glissement ;
//   5. un fichier reçu : les notes dans leurs bornes.
import { describe, it, expect, beforeEach } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

let E, S, A;
beforeEach(() => {
    const win = chargerScript('js/tableau-blanc-signes.js', {});
    ['js/tableau-blanc-contenu.js', 'js/tableau-blanc-atelier.js', 'js/tableau-blanc-etapes.js'].forEach((f) => chargerScript(f, {}, win));
    E = win.TableauBlancEtapes; S = win.TableauBlancSignes; A = win.TableauBlancAtelier;
});

const signe = (id, x, y, pieces, plus) => Object.assign({ id, k: 'signe', nom: id, x, y, a: 0, s: 1, m: 1, pieces }, plus);
const chariot = () => signe('C', 100, 300, [{ id: 'C.1', t: 'rect', w: 110, h: 64, c: '#d6d9dc' }]);
const camera = () => signe('K', 100, 290, [{ id: 'K.1', t: 'rect', w: 40, h: 30, c: '#888888' }, { id: 'K.2', t: 'faisceau', x: 20, y: 0, o: 20, l: 160 }]);
const etiquette = () => signe('T', 400, 100, [{ id: 'T.1', t: 'texte', txt: 'Rencontre', z: 30, c: '#1d1d1f' }]);
const trait = () => ({ id: 'tr', k: 'trait', o: 'stylo', c: '#000000', e: 2, p: [0, 0, 0, 10, 10, 0] });
const fige = (o) => JSON.stringify(o);
/** Applique des paires à une liste, comme le fait le geste : la liste d'après. */
const apres = (liste, paires) => liste.map((o) => { const p = paires.filter((x) => x.avant === o)[0]; return p ? p.apres : o; });
/** « + Étape » sur une liste : la liste d'après. */
const plus = (liste) => apres(liste, E.ajouter(liste));
const de = (liste, id) => liste.filter((o) => o.id === id)[0];
/** Déplace un signe de la liste (une copie le remplace), comme un geste de l'atelier. */
const bouge = (liste, id, plus) => liste.map((o) => (o.id === id ? Object.assign(JSON.parse(fige(o)), plus) : o));

describe('étapes · dans l\'atelier', () => {
    it('⭐ sans étapes, la surface n\'en dit rien ; « + Étape » en fait deux pareilles et montre la deuxième', () => {
        const L = [chariot(), camera(), trait()];
        expect(E.etat(L)).toBeNull();
        const avant = fige(L);
        const L2 = apres(L, E.ajouter(L));
        expect(fige(L)).toBe(avant);   // les objets d'origine ne changent pas
        expect(E.etat(L2)).toEqual({ n: 2, j: 1 });
        expect(de(L2, 'C').ne).toEqual([{ x: 100, y: 300, a: 0, s: 1, m: 1 }, { x: 100, y: 300, a: 0, s: 1, m: 1 }]);
        expect(de(L2, 'K').pieces[1].ne[0]).toEqual({ x: 20, y: 0, o: 20, l: 160 });
        expect(de(L2, 'tr')).toBe(L[2]);   // un trait du stylo n'a pas de note : le même à toutes les étapes
    });

    it('⭐ ce qu\'on déplace et règle à une étape ne change pas l\'autre : aller et revenir rend chaque étape telle qu\'on l\'a laissée', () => {
        let L = plus([chariot(), camera()]);
        L = bouge(L, 'C', { x: 400 });
        L = L.map((o) => (o.id === 'K' ? Object.assign(JSON.parse(fige(o)), { x: 400, pieces: [o.pieces[0], Object.assign({}, o.pieces[1], { o: 45 })] }) : o));
        const L1 = apres(L, E.aller(L, 0));
        expect(E.etat(L1)).toEqual({ n: 2, j: 0 });
        expect([de(L1, 'C').x, de(L1, 'K').x, de(L1, 'K').pieces[1].o]).toEqual([100, 100, 20]);
        const L2 = apres(L1, E.aller(L1, 1));
        expect([de(L2, 'C').x, de(L2, 'K').x, de(L2, 'K').pieces[1].o]).toEqual([400, 400, 45]);
    });

    it('⭐ la couleur, le texte et le nom sont communs : changés à une étape, ils le sont à toutes', () => {
        let L = plus([etiquette()]);
        L = L.map((o) => Object.assign(JSON.parse(fige(o)), { nom: 'Titre', pieces: [Object.assign({}, o.pieces[0], { txt: 'Adieu', c: '#aa0000' })] }));
        const L1 = apres(L, E.aller(L, 0));
        expect([de(L1, 'T').nom, de(L1, 'T').pieces[0].txt, de(L1, 'T').pieces[0].c]).toEqual(['Titre', 'Adieu', '#aa0000']);
    });

    it('⭐ un signe posé à la deuxième étape est absent de la première, présent à la troisième', () => {
        let L = plus([chariot()]);
        L = L.concat([etiquette()]);
        L = plus(L);
        expect(E.etat(L)).toEqual({ n: 3, j: 2 });
        expect(de(L, 'T').cache).toBeUndefined();
        const L0 = apres(L, E.aller(L, 0));
        expect(de(L0, 'T').cache).toBe(1);
        expect(E.absents(L0).map((o) => o.id)).toEqual(['T']);
        expect(de(apres(L0, E.aller(L0, 1)), 'T').cache).toBeUndefined();
    });

    it('⭐ « Cacher à cette étape » : absent ici, présent ailleurs ; « remontrer » le ramène ; sans étapes, rien ne se cache', () => {
        expect(E.cacher([chariot()], [chariot()])).toBeNull();
        let L = plus([chariot(), etiquette()]);
        const present = de(L, 'T');
        L = apres(L, E.cacher(L, [present]));
        expect(present.cache).toBeUndefined();   // l'objet d'origine ne change pas : Annuler le retrouve
        expect(de(L, 'T').cache).toBe(1);
        const L0 = apres(L, E.aller(L, 0));
        expect(de(L0, 'T').cache).toBeUndefined();
        const L1 = apres(L0, E.aller(L0, 1));
        expect(de(L1, 'T').cache).toBe(1);
        expect(de(apres(L1, E.remontrer(L1, 'T')), 'T').cache).toBeUndefined();
        expect(E.remontrer(L1, 'C')).toBeNull();
    });

    it('⭐ une étape ajoutée au milieu copie celle qui est montrée et se place juste après', () => {
        let L = plus([chariot()]);
        L = bouge(L, 'C', { x: 400 });
        L = apres(L, E.aller(L, 0));
        L = plus(L);
        expect(E.etat(L)).toEqual({ n: 3, j: 1 });
        expect(de(L, 'C').ne.map((r) => r.x)).toEqual([100, 100, 400]);
    });

    it('⭐ supprimer l\'étape montrée : la suivante prend sa place ; à une seule, plus aucune trace d\'étape, et rien n\'est perdu', () => {
        let L = plus([chariot(), etiquette()]);
        L = bouge(L, 'C', { x: 400 });
        L = plus(L);
        L = bouge(L, 'C', { x: 700 });
        L = apres(L, E.aller(L, 1));
        L = apres(L, E.cacher(L, [de(L, 'T')]));
        const moins = apres(L, E.retirer(L));
        expect(E.etat(moins)).toEqual({ n: 2, j: 1 });
        expect(de(moins, 'C').x).toBe(700);
        expect(de(moins, 'T').cache).toBeUndefined();
        const seule = apres(moins, E.retirer(moins));
        expect(E.etat(seule)).toBeNull();
        expect(de(seule, 'C').x).toBe(100);
        expect(fige(seule)).not.toContain('"ne"');
        expect(fige(seule)).not.toContain('"se"');
        expect(E.retirer(seule)).toBeNull();
    });

    it('aller à l\'étape déjà montrée, ou hors des bornes, ne change rien ; pas plus de soixante étapes', () => {
        let L = plus([chariot()]);
        expect(E.aller(L, 1)).toBeNull();
        expect(E.aller(L, 2)).toBeNull();
        expect(E.aller(L, -1)).toBeNull();
        expect(E.ajouter([trait()])).toBeNull();
        for (let i = 2; i < E.MAX; i++) L = plus(L);
        expect(E.etat(L).n).toBe(60);
        expect(E.ajouter(L)).toBeNull();
    });

    it('⭐ un signe fait de plusieurs autres dans l\'atelier est présent partout, pareil à lui-même', () => {
        let L = plus([chariot()]);
        const g = E.commeMembre(signe('G', 50, 50, [{ id: 'G.1', t: 'rect', w: 10, h: 10, ne: [{ x: 1 }, { x: 2 }] }], { ne: [{ x: 0 }], se: 0, cache: 1 }), L);
        expect(g.se).toBe(1);
        expect(g.cache).toBeUndefined();
        expect(g.ne).toEqual([{ x: 50, y: 50, a: 0, s: 1, m: 1 }, { x: 50, y: 50, a: 0, s: 1, m: 1 }]);
        expect(g.pieces[0].ne).toEqual([{ w: 10, h: 10 }, { w: 10, h: 10 }]);
        // Sur une surface sans étapes, il n'en porte aucune trace.
        expect(fige(E.commeMembre(signe('H', 0, 0, [{ id: 'H.1', t: 'rect', w: 10, h: 10, ne: [{}, {}] }], { ne: [{}, {}], se: 1 }), [chariot()]))).not.toContain('"ne"');
    });
});

describe('étapes · de l\'atelier au schéma', () => {
    const faire = (objets) => A.grouper(objets, { id: 'S', nom: 'Travelling', bloc: true });
    /** Trois étapes : le chariot et la caméra avancent ; l'étiquette est absente de la dernière. */
    const surface = () => {
        let L = plus([chariot(), camera(), etiquette()]);
        L = bouge(bouge(L, 'C', { x: 300 }), 'K', { x: 300 });
        L = plus(L);
        L = bouge(bouge(L, 'C', { x: 500 }), 'K', { x: 500, a: 30 });
        L = apres(L, E.cacher(L, [de(L, 'T')]));
        return L;
    };

    it('⭐ « Garder comme schéma » emporte les étapes : le nombre, celle qui est montrée, une note par pièce', () => {
        const L = surface(), s = E.schema(L, L, faire);
        expect([s.bloc, s.etapes, s.et]).toEqual([1, 3, 2]);
        expect(s.pieces.map((p) => p.id)).toEqual(['C', 'K', 'T']);
        expect(s.pieces.every((p) => p.ne.length === 3)).toBe(true);
        expect(s.pieces[2].ne.map((r) => r.cache)).toEqual([undefined, undefined, 1]);
        expect(s.pieces[1].ne.map((r) => r.a)).toEqual([0, 0, 30]);
        expect(S.refus(s)).toBeNull();
        expect(fige(s)).not.toContain('"se"');
    });

    it('⭐ à chaque étape, chaque pièce est exactement là où elle était sur la surface', () => {
        const L = surface(), s = E.schema(L, L, faire);
        [0, 1, 2].forEach((j) => {
            const Lj = j === 2 ? L : apres(L, E.aller(L, j));
            const sj = S.aLEtape(s, j);
            ['C', 'K'].forEach((id) => {
                const piece = sj.pieces.filter((p) => p.id === id)[0];
                expect([Math.round(s.x + piece.x), Math.round(s.y + piece.y)]).toEqual([de(Lj, id).x, de(Lj, id).y]);
            });
        });
    });

    it('la surface d\'origine ne change pas ; sans étapes sur la surface, pas de schéma à étapes', () => {
        const L = surface(), avant = fige(L);
        E.schema(L, L, faire);
        expect(fige(L)).toBe(avant);
        expect(E.schema([chariot()], [chariot()], faire)).toBeNull();
    });

    it('⭐ un schéma à étapes pris dans un autre n\'y joue plus les siennes : il y reste tel qu\'on le voit', () => {
        const dedans = signe('D', 0, 0, [{ id: 'D.1', t: 'rect', w: 20, h: 20, x: 0, ne: [{ x: 0 }, { x: 90 }] }], { bloc: 1, etapes: 2, et: 1 });
        dedans.pieces[0].x = 90;
        let L = plus([chariot(), dedans]);
        L = bouge(L, 'C', { x: 300 });
        const s = E.schema(L, L, faire);
        expect(s.etapes).toBe(2);
        const d = s.pieces.filter((p) => p.id === 'D')[0];
        expect(JSON.stringify(d)).not.toMatch(/"etapes"|"et"/);
        expect(d.pieces[0].ne.map((r) => r.x)).toEqual([90, 90]);   // la même place aux deux étapes : celle qu'on voyait
        expect(d.pieces[0].x).toBe(90);
    });

    it('si deux étapes n\'ont pas la même forme, pas de schéma à étapes plutôt qu\'un schéma faux', () => {
        // Une pièce seule déplacée DANS son signe à une étape : « Grouper » en fait un groupe là, une pièce ailleurs.
        const tordu = signe('X', 0, 0, [{ id: 'X.1', t: 'rect', w: 10, h: 10, x: 0, ne: [{ x: 0 }, { x: 25 }] }], { ne: [{ x: 0, y: 0 }, { x: 0, y: 0 }], se: 0 });
        const L = [tordu, Object.assign(chariot(), { ne: [{ x: 100, y: 300 }, { x: 100, y: 300 }], se: 0 })];
        expect(E.schema(L, L, faire)).toBeNull();
    });

    it('⭐ un trait du stylo pris avec les signes entre dans le schéma, le même à toutes les étapes', () => {
        const L = surface().concat([trait()]), s = E.schema(L, L, faire);
        const t = s.pieces.filter((p) => p.t === 'trait')[0];
        expect(t.ne.length).toBe(3);
        const places = [0, 1, 2].map((j) => { const p = S.aLEtape(s, j).pieces.filter((q) => q.t === 'trait')[0]; return [Math.round(s.x + p.x), Math.round(s.y + p.y)]; });
        expect(places[0]).toEqual(places[1]);
        expect(places[1]).toEqual(places[2]);
    });
});

describe('étapes · sur un tableau', () => {
    const schema = () => signe('S', 500, 500, [
        { id: 'S.1', t: 'rect', w: 100, h: 60, x: -200, y: 0, ne: [{ x: -200, y: 0 }, { x: 0, y: 0 }, { x: 200, y: 0 }] },
        { id: 'S.2', t: 'texte', txt: 'Fin', z: 20, x: 200, y: -80, cache: 1, ne: [{ x: 200, y: -80, cache: 1 }, { x: 200, y: -80, cache: 1 }, { x: 200, y: -80 }] }
    ], { bloc: 1, etapes: 3, et: 0 });

    it('⭐ le schéma à une autre étape : une copie, ses pièces à leur note, l\'absente absente', () => {
        const s = schema(), avant = fige(s), t = S.aLEtape(s, 2);
        expect(fige(s)).toBe(avant);
        expect([t.et, t.pieces[0].x, t.pieces[1].cache]).toEqual([2, 200, undefined]);
        expect(S.aLEtape(t, 0).pieces[1].cache).toBe(1);
        expect(S.aLEtape(s, 3)).toBe(s);
        expect(S.aLEtape(s, -1)).toBe(s);
        expect(E.montree(Object.assign(schema(), { et: 9 }))).toBe(2);
    });

    it('⭐ son cadre contient toutes ses étapes : il ne change pas de l\'une à l\'autre', () => {
        const s = schema(), c0 = S.cadre(s), c2 = S.cadre(S.aLEtape(s, 2));
        expect(c0).toEqual(c2);
        expect(c0[0]).toBeLessThan(-240);
        expect(c0[2]).toBeGreaterThan(240);
        expect(c0[1]).toBeLessThan(-80);   // l'étiquette de la dernière étape y compte, même absente de la première
    });

    it('⭐ « Déverrouiller » fige l\'étape montrée : plus de notes, et ce qui en est absent ne vient pas', () => {
        const libres = S.liberer(S.aLEtape(schema(), 1));
        expect(libres.map((o) => o.id)).toEqual(['S.1']);
        expect([libres[0].x, libres[0].y]).toEqual([500, 500]);
        expect(fige(libres)).not.toContain('"ne"');
        expect(S.liberer(S.aLEtape(schema(), 2)).map((o) => o.id)).toEqual(['S.1', 'S.2']);
    });

    it('⭐ dupliqué, le schéma garde ses étapes, et un accrochage noté suit les ids neufs', () => {
        const s = schema();
        s.pieces[1].ne[2].acc = 'S.1';
        let n = 0;
        const c = S.avecIdsNeufs(s, () => 'n' + (++n));
        expect(c.etapes).toBe(3);
        expect(c.pieces[1].ne[2].acc).toBe(c.pieces[0].id);
        expect(S.aLEtape(c, 2).pieces[1].acc).toBe(c.pieces[0].id);
    });

    it('⭐ un schéma absent de l\'étape montrée ne se touche pas', () => {
        const s = schema();
        expect(S.touche(s, 500, 500, 0)).toBe(true);
        expect(S.touche(Object.assign(schema(), { cache: 1 }), 500, 500, 0)).toBe(false);
    });

    it('le schéma qu\'on joue : celui qui est pris, sinon le premier qui a des étapes', () => {
        const a = schema(), b = Object.assign(schema(), { id: 'B' }), sans = signe('X', 0, 0, [{ id: 'X.1', t: 'rect', w: 1, h: 1 }]);
        expect(E.porteur([sans, a, b], [])).toBe(a);
        expect(E.porteur([sans, a, b], [b])).toBe(b);
        expect(E.porteur([sans], [sans])).toBeNull();
    });
});

describe('étapes · le glissement', () => {
    const a = () => signe('S', 0, 0, [{ id: 'S.1', t: 'rect', w: 100, h: 60, x: -200, a: 170 }, { id: 'S.2', t: 'texte', txt: 'Fin', x: 0, cache: 1 }, { id: 'S.3', t: 'ligne', p: [0, 0, 10, 0] }], { bloc: 1 });
    const b = () => signe('S', 0, 0, [{ id: 'S.1', t: 'rect', w: 200, h: 60, x: 200, a: -170 }, { id: 'S.2', t: 'texte', txt: 'Fin', x: 50 }, { id: 'S.3', t: 'ligne', p: [0, 0, 30, 20] }], { bloc: 1 });

    it('⭐ à mi-chemin : la place, la largeur et les bouts d\'une ligne sont entre les deux ; l\'angle prend le plus court chemin', () => {
        const m = E.entre(a(), b(), 0.5);
        expect([m.pieces[0].x, m.pieces[0].w]).toEqual([0, 150]);
        expect(Math.abs(m.pieces[0].a)).toBe(180);   // de 170 à -170 : vingt degrés par 180, pas 340 par 0
        expect(m.pieces[2].p).toEqual([0, 0, 20, 10]);
    });

    it('⭐ ce qui paraît le fait sur place, en fondu ; au départ et à l\'arrivée, les deux états eux-mêmes', () => {
        const m = E.entre(a(), b(), 0.5);
        expect(m.pieces[1].cache).toBeUndefined();
        expect(m.pieces[1].op).toBe(0.5);
        expect(m.pieces[1].x).toBe(50);   // là où il paraît, pas en chemin depuis sa place d'absent
        expect(E.entre(b(), a(), 0.5).pieces[1].x).toBe(50);
        expect(E.entre(b(), a(), 0.25).pieces[1].op).toBeGreaterThan(0.5);
        expect(E.entre(a(), b(), 0).pieces[0].x).toBe(-200);
        expect(E.entre(a(), b(), 1).pieces[0].x).toBe(200);
        expect(E.entre(a(), b(), 7).pieces[0].x).toBe(200);
    });

    it('lent au départ et à l\'arrivée ; ni `a` ni `b` ne changent', () => {
        const A0 = a(), B0 = b(), fa = fige(A0), fb = fige(B0);
        expect(E.entre(A0, B0, 0.1).pieces[0].x).toBeLessThan(-200 + 400 * 0.1);
        expect(E.entre(A0, B0, 0.9).pieces[0].x).toBeGreaterThan(-200 + 400 * 0.9);
        expect([fige(A0), fige(B0)]).toEqual([fa, fb]);
    });
});

describe('étapes · un fichier reçu', () => {
    const recu = (note, plus) => signe('S', 0, 0, [{ id: 'S.1', t: 'rect', w: 10, h: 10, ne: [note, {}] }], Object.assign({ bloc: 1, etapes: 2, et: 0 }, plus));

    it('⭐ des notes dans leurs bornes passent', () => {
        expect(S.refus(recu({ x: 4, y: 5, a: 90, cache: 1, acc: 'S.2', ap: [0, 0, 0, 1], p: [0, 0, 1, 1] }))).toBeNull();
    });

    it('⭐ un champ étranger dans une note, un nombre démesuré, un objet à la place d\'une note, trop de notes, un nombre d\'étapes absurde : refusés', () => {
        expect(S.refus(recu({ txt: 'x' }))).toMatch(/note/);
        expect(S.refus(recu({ x: 1e9 }))).toMatch(/nombre/);
        expect(S.refus(recu({ x: 'loin' }))).not.toBeNull();
        expect(S.refus(recu(null))).toMatch(/note/);
        expect(S.refus(recu({ x: { y: 1 } }))).not.toBeNull();
        expect(S.refus(recu('x'))).toMatch(/note/);
        expect(S.refus(recu({ ap: [1, 2, 3, 4, 5] }))).not.toBeNull();
        const trop = recu({});
        trop.pieces[0].ne = Array.from({ length: 61 }, () => ({}));
        expect(S.refus(trop)).toMatch(/notes/);
        expect(S.refus(recu({}, { etapes: 1 }))).toMatch(/tapes/);
        expect(S.refus(recu({}, { etapes: 2.5 }))).toMatch(/tapes/);
        expect(S.refus(recu({}, { etapes: 900 }))).toMatch(/tapes/);
    });
});
