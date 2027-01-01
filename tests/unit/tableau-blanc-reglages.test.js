// Tableau blanc, lot E2-b (31 déc. 2026) — RÉGLER, ACCROCHER, ALIGNER : les calculs (js/tableau-blanc-reglages.js).
//
// Jugé ici, sans navigateur :
//   1. les poignées de réglage : qui en porte, où elles sont, ce que chacune change, et jamais l'objet d'origine ;
//   2. accrocher : ce qu'un objet déposé prend pour support, ce qui le suit (déplacé, tourné, agrandi, retourné),
//      ce qui le décroche ; un support absent ne change rien ;
//   3. l'accrochage voyage : grouper, dégrouper, déverrouiller, verrouiller, dupliquer ;
//   4. l'aimant : six pixels d'écran, bords et milieux, voisins proches seulement ;
//   5. un fichier reçu : l'accrochage et la poignée dans leurs bornes.
import { describe, it, expect, beforeEach } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

let R, S, A;
beforeEach(() => {
    const win = chargerScript('js/tableau-blanc-signes.js', {});
    ['js/tableau-blanc-contenu.js', 'js/tableau-blanc-atelier.js', 'js/tableau-blanc-reglages.js'].forEach((f) => chargerScript(f, {}, win));
    R = win.TableauBlancReglages; S = win.TableauBlancSignes; A = win.TableauBlancAtelier;
});

const signe = (id, x, y, pieces, plus) => Object.assign({ id, k: 'signe', nom: id, x, y, a: 0, s: 1, m: 1, pieces }, plus);
const table = (plus) => signe('T', 300, 300, [{ id: 'T.1', t: 'rect', w: 200, h: 120, c: '#7a4146', pg: 'etirer' }], plus);
const pion = (plus) => signe('P', 340, 320, [{ id: 'P.1', t: 'ellipse', w: 30, h: 30, c: '#cfe0f5' }], plus);
const ligne = (plus) => signe('L', 0, 0, [{ id: 'L.1', t: 'ligne', p: [100, 100, 320, 310], c: '#1d1d1f', e: 2 }], plus);
const camera = () => signe('C', 500, 500, [{ id: 'C.1', t: 'rect', w: 40, h: 30, c: '#888888' }, { id: 'C.2', t: 'faisceau', x: 20, y: 0, o: 20, l: 160 }]);
const personnage = () => signe('H', 100, 100, [{ id: 'H.1', t: 'corps' }, { id: 'H.2', t: 'tete', x: 4, y: 0 }]);
const fige = (o) => JSON.stringify(o);
const proche = (a, b, tolerance = 0.2) => a.every((v, i) => Math.abs(v - b[i]) <= tolerance);
const poignee = (o, quoi) => R.poignees(o).filter((p) => p.quoi === quoi)[0];

describe('réglages · qui porte une poignée', () => {
    it('⭐ un faisceau s\'ouvre, une table marquée s\'étire par ses deux bouts, une tête pivote dans son signe', () => {
        expect(R.poignees(camera()).map((p) => [p.regle, p.quoi, p.chemin.join('/')])).toEqual([['ouvrir', 'o', 'C.2']]);
        expect(R.poignees(table()).map((p) => [p.regle, p.quoi])).toEqual([['etirer', 'w+'], ['etirer', 'w-']]);
        expect(R.poignees(personnage()).map((p) => [p.regle, p.quoi, p.chemin.join('/')])).toEqual([['pivoter', 'a', 'H.2']]);
    });

    it('⭐ la poignée est là où la pièce la montre : au bout du rayon du faisceau, au bord de la table, même tournée et agrandie', () => {
        const c = camera();
        const o = poignee(c, 'o');
        expect(proche([o.x, o.y], [500 + 20 + 160 * Math.cos(20 * Math.PI / 180), 500 - 160 * Math.sin(20 * Math.PI / 180)])).toBe(true);
        const t = table({ a: 90, s: 2 });
        expect(proche([poignee(t, 'w+').x, poignee(t, 'w+').y], [300, 500])).toBe(true);
        expect(proche([poignee(t, 'w-').x, poignee(t, 'w-').y], [300, 100])).toBe(true);
    });

    it('un rectangle sans marque n\'a aucune poignée de réglage ; un schéma verrouillé non plus, quoi qu\'il contienne', () => {
        expect(R.poignees(signe('r', 0, 0, [{ id: 'r.1', t: 'rect', w: 100, h: 50 }]))).toEqual([]);
        expect(R.poignees(Object.assign(camera(), { bloc: 1 }))).toEqual([]);
        expect(R.poignees(null)).toEqual([]);
    });

    it('une tête posée seule ne pivote pas par une poignée de réglage : la poignée du signe la tourne déjà', () => {
        expect(R.poignees(signe('t', 0, 0, [{ id: 't.1', t: 'tete' }]))).toEqual([]);
    });

    it('⭐ une ligne posée seule se prend par ses deux bouts et son milieu ; dans un signe, seulement si elle est marquée', () => {
        expect(R.poignees(ligne()).map((p) => [p.quoi, p.bout || 0, Math.round(p.x), Math.round(p.y)])).toEqual([['b0', 1, 100, 100], ['b1', 2, 320, 310], ['mi', 0, 210, 205]]);
        expect(R.ligneSeule(ligne())).toBeTruthy();
        const dedans = (pg) => signe('g', 0, 0, [{ id: 'g.1', t: 'rect', w: 10, h: 10 }, Object.assign({ id: 'g.2', t: 'ligne', p: [0, 0, 50, 0] }, pg ? { pg } : {})]);
        expect(R.poignees(dedans()).length).toBe(0);
        expect(R.poignees(dedans('etirer')).map((p) => p.quoi)).toEqual(['b0', 'b1', 'mi']);
        expect(R.ligneSeule(dedans('etirer'))).toBeNull();
    });

    it('les poignées d\'une pièce au fond d\'un groupe suivent le groupe : sa place, son angle, sa taille', () => {
        const g = signe('g', 100, 100, [{ id: 'g.1', t: 'groupe', x: 50, y: 0, a: 90, s: 2, pieces: [{ id: 'g.2', t: 'mur', x: 10, w: 100 }] }, { id: 'g.3', t: 'rect', w: 10, h: 10 }]);
        const p = poignee(g, 'w+');
        expect(p.chemin).toEqual(['g.1', 'g.2']);
        expect(proche([p.x, p.y], [150, 220])).toBe(true);   // la place de la pièce DANS son groupe compte aussi
    });
});

describe('réglages · ce que chaque poignée change', () => {
    it('⭐ ouvrir un faisceau : son ouverture et sa longueur suivent le doigt, dans leurs bornes ; l\'original ne change pas', () => {
        const c = camera(), avant = fige(c);
        const r = R.regle(c, poignee(c, 'o'), 520 + 100, 500 - 100);
        expect([r.pieces[1].o, r.pieces[1].l]).toEqual([45, 141]);
        expect(fige(c)).toBe(avant);
        expect(R.regle(c, poignee(c, 'o'), 520 + 5000, 500).pieces[1]).toMatchObject({ o: 2, l: 1200 });
        expect(R.regle(c, poignee(c, 'o'), 520, 500 - 10).pieces[1]).toMatchObject({ o: 80, l: 40 });
    });

    it('⭐ étirer par un bout : la largeur change, le bout opposé ne bouge pas d\'un point, même tourné', () => {
        const t = table({ a: 30 });
        const fixe = poignee(t, 'w-');
        const r = R.regle(t, poignee(t, 'w+'), poignee(t, 'w+').x + 60 * Math.cos(Math.PI / 6), poignee(t, 'w+').y + 60 * Math.sin(Math.PI / 6));
        expect(r.pieces[0].w).toBe(260);
        expect(proche([poignee(r, 'w-').x, poignee(r, 'w-').y], [fixe.x, fixe.y])).toBe(true);
        // La pièce unique reste à l'origine de son signe : c'est le signe qui s'est déplacé.
        expect([r.pieces[0].x, r.pieces[0].y]).toEqual([0, 0]);
        expect(R.regle(t, poignee(t, 'w+'), fixe.x, fixe.y).pieces[0].w).toBe(20);
    });

    it('étirer une pièce dans un groupe déplace la pièce, pas le signe', () => {
        const g = signe('g', 100, 100, [{ id: 'g.1', t: 'mur', w: 100, x: 0, y: 0 }, { id: 'g.2', t: 'rect', w: 10, h: 10, x: 0, y: 50 }]);
        const r = R.regle(g, poignee(g, 'w+'), 190, 100);
        expect([r.x, r.y, r.pieces[0].w, r.pieces[0].x]).toEqual([100, 100, 140, 20]);
    });

    it('⭐ pivoter une tête : elle regarde vers le doigt, s\'arrête sur les quarts de tour, et les épaules ne bougent pas', () => {
        const h = personnage();
        const r = R.regle(h, poignee(h, 'a'), 104, 300);
        expect(r.pieces[1].a).toBe(90);
        expect(fige(r.pieces[0])).toBe(fige(h.pieces[0]));
        expect(R.regle(h, poignee(h, 'a'), 204, 200).pieces[1].a).toBe(45);
        expect(R.regle(h, poignee(h, 'a'), 304, 104).pieces[1].a).toBe(0);
        // Retourné, le signe pivote encore vers le doigt.
        const miroir = Object.assign(personnage(), { m: -1 });
        const p = R.regle(miroir, poignee(miroir, 'a'), 96, 300);
        const vers = poignee(p, 'a');
        expect(proche([vers.x], [96], 1)).toBe(true);
        expect(vers.y).toBeGreaterThan(100);
        // Une tête elle-même en miroir dans son signe : sa poignée vient encore sous le doigt.
        const envers = personnage();
        envers.pieces[1].m = -1;
        const e = poignee(R.regle(envers, poignee(envers, 'a'), 104, 300), 'a');
        expect(proche([e.x], [104], 1)).toBe(true);
        expect(e.y).toBeGreaterThan(100);
    });

    it('ouvrir un angle : sa mesure, arrondie, s\'arrête sur les angles usuels ; une porte : de 0 à 170 degrés', () => {
        const a = signe('a', 0, 0, [{ id: 'a.1', t: 'angle', v: 60 }]);
        expect(R.regle(a, poignee(a, 'o'), 80 * Math.cos(44 * Math.PI / 180), -80 * Math.sin(44 * Math.PI / 180)).pieces[0].v).toBe(45);
        expect(R.regle(a, poignee(a, 'o'), 80 * Math.cos(70 * Math.PI / 180), -80 * Math.sin(70 * Math.PI / 180)).pieces[0].v).toBe(70);
        expect(R.regle(a, poignee(a, 'o'), -50, 20).pieces[0].v).toBe(180);
        const p = signe('p', 0, 0, [{ id: 'p.1', t: 'porte', w: 90, o: 55 }]);
        expect(R.regle(p, poignee(p, 'o'), -45, -90).pieces[0].o).toBe(90);
        expect(R.regle(p, poignee(p, 'o'), 0, 40).pieces[0].o).toBe(0);
    });

    it('⭐ un bout de ligne tiré : l\'autre ne bouge pas, et la courbure tourne et grandit avec elle', () => {
        const l = signe('l', 0, 0, [{ id: 'l.1', t: 'ligne', p: [0, 0, 100, 0, 50, -20] }]);
        const r = R.regle(l, poignee(l, 'b1'), 0, 200);
        expect(r.pieces[0].p.slice(0, 4)).toEqual([0, 0, 0, 200]);
        expect(proche(r.pieces[0].p.slice(4), [40, 100])).toBe(true);
        const droite = R.regle(ligne(), poignee(ligne(), 'b0'), 50, 60);
        expect(droite.pieces[0].p).toEqual([50, 60, 320, 310]);
    });

    it('le milieu d\'une ligne la courbe ; ramené près du milieu, il la redresse', () => {
        const l = ligne();
        expect(R.regle(l, poignee(l, 'mi'), 250, 150, 7).pieces[0].p).toEqual([100, 100, 320, 310, 250, 150]);
        expect(R.regle(l, poignee(l, 'mi'), 213, 207, 7).pieces[0].p).toEqual([100, 100, 320, 310]);
    });

    it('une poignée dont la pièce n\'existe plus ne change rien', () => {
        const c = camera();
        expect(fige(R.regle(c, { regle: 'ouvrir', quoi: 'o', chemin: ['absente'] }, 0, 0))).toBe(fige(c));
    });
});

describe('réglages · donner une poignée, retourner', () => {
    it('⭐ l\'atelier offre « pivoter » à toute pièce, « étirer » à celles qui ont une largeur et aux lignes ; une sorte qui s\'ouvre ne se choisit pas', () => {
        const r = signe('r', 0, 0, [{ id: 'r.1', t: 'rect', w: 100, h: 50 }]);
        expect(R.choixDePoignee(r)).toEqual({ valeur: '', choix: ['', 'pivoter', 'etirer'], fixe: false });
        expect(R.choixDePoignee(ligne()).choix).toEqual(['', 'pivoter', 'etirer']);
        expect(R.choixDePoignee(signe('x', 0, 0, [{ id: 'x.1', t: 'texte', txt: 'a' }])).choix).toEqual(['', 'pivoter']);
        expect(R.choixDePoignee(camera())).toEqual({ valeur: '', choix: ['', 'pivoter'], fixe: false });
        expect(R.choixDePoignee(signe('f', 0, 0, [{ id: 'f.1', t: 'faisceau' }]))).toEqual({ valeur: 'ouvrir', choix: ['ouvrir'], fixe: true });
        expect(R.choixDePoignee(signe('m', 0, 0, [{ id: 'm.1', t: 'mur' }])).fixe).toBe(true);
        expect(R.choixDePoignee(Object.assign(camera(), { bloc: 1 }))).toBeNull();
    });

    it('⭐ la poignée d\'une pièce simple s\'écrit sur la pièce, celle d\'un groupe sur le signe ; « Aucune » l\'efface', () => {
        const r = signe('r', 0, 0, [{ id: 'r.1', t: 'rect', w: 100, h: 50 }]);
        const e = R.avecPoignee(r, 'etirer');
        expect([e.pieces[0].pg, e.pg, r.pieces[0].pg]).toEqual(['etirer', undefined, undefined]);
        expect(R.avecPoignee(e, 'etirer')).toBeNull();
        expect(R.avecPoignee(e, '').pieces[0].pg).toBeUndefined();
        const g = R.avecPoignee(camera(), 'pivoter');
        expect([g.pg, g.pieces[0].pg]).toEqual(['pivoter', undefined]);
        expect(R.avecPoignee(camera(), 'etirer')).toBeNull();
        expect(R.avecPoignee(signe('f', 0, 0, [{ id: 'f.1', t: 'faisceau' }]), 'pivoter')).toBeNull();
    });

    it('⭐ un groupe marqué « pivoter », une fois dans un signe, y pivote sur lui-même', () => {
        const tete = R.avecPoignee(signe('t', 200, 100, [{ id: 't.1', t: 'ellipse', w: 40, h: 30 }, { id: 't.2', t: 'tri', w: 10, h: 10, x: 20 }]), 'pivoter');
        const corps = signe('c', 200, 100, [{ id: 'c.1', t: 'rect', w: 80, h: 30 }]);
        const g = A.grouper([corps, tete], { id: 'G', nom: 'Bonhomme' });
        expect(g.pieces[1]).toMatchObject({ t: 'groupe', pg: 'pivoter' });
        const p = poignee(g, 'a');
        expect(p.chemin).toEqual(['t']);
        expect(R.regle(g, p, g.x, g.y + 80).pieces[1].a).toBe(90);
        // Dégroupé, le groupe retrouve sa poignée sur le signe.
        expect(A.degrouper(g)[1].pg).toBe('pivoter');
    });

    it('⭐ retourner : le sens change, le milieu du cadre ne bouge pas, l\'original non plus', () => {
        // Un signe au cadre décentré : sans la remise en place, son milieu partirait de l'autre côté.
        const c = signe('K', 500, 500, [{ id: 'K.1', t: 'rect', w: 40, h: 30 }, { id: 'K.2', t: 'rect', x: 90, y: 20, w: 40, h: 30 }], { a: 30 }), avant = fige(c), milieu = S.centre(c);
        const r = R.retourne(c);
        expect(r.m).toBe(-1);
        expect(proche(S.centre(r), milieu)).toBe(true);
        expect(fige(c)).toBe(avant);
        expect(R.retourne(r).m).toBe(1);
    });
});

describe('réglages · accrocher', () => {
    it('⭐ un objet déposé sur un plus grand s\'y accroche : l\'id du support et sa pose dans le repère du support', () => {
        const t = table({ a: 90 }), p = pion();
        const C = R.cibles([t, p], [p]);
        expect(C.map((c) => c.o.id)).toEqual(['T']);
        const depose = R.deposer(JSON.parse(fige(p)), C, 1);
        expect(depose.acc).toBe('T');
        expect(proche(depose.ap, [20, -40, -90, 1])).toBe(true);
        expect(R.estAccroche(depose)).toBe(true);
        expect(R.visee(p, C, 1).map((o) => o.id)).toEqual(['T']);
    });

    it('⭐ il prend le plus PETIT support plus grand que lui sous son milieu ; un support à peine plus grand ne le prend pas', () => {
        const grand = signe('G', 300, 300, [{ id: 'G.1', t: 'rect', w: 600, h: 600 }]);
        const t = table(), p = pion();
        expect(R.cibleDe(p, R.cibles([grand, t, p], [p]), 1).o.id).toBe('T');
        expect(R.cibleDe(p, R.cibles([t, grand, p], [p]), 1).o.id).toBe('T');
        const jumeau = signe('J', 340, 320, [{ id: 'J.1', t: 'ellipse', w: 31, h: 31 }]);
        expect(R.cibleDe(p, R.cibles([jumeau, p], [p]), 1)).toBeNull();
    });

    it('⭐ déposé dans le vide, il se décroche ; ce qu\'il portait d\'accrochage disparaît', () => {
        const p = pion({ x: 900, y: 900, acc: 'T', ap: [20, 10, 0, 1] });
        const depose = R.deposer(JSON.parse(fige(p)), R.cibles([table(), p], [p]), 1);
        expect([depose.acc, depose.ap]).toEqual([undefined, undefined]);
        expect(R.estAccroche(depose)).toBe(false);
    });

    it('⭐ le support déplacé, tourné, agrandi ou retourné : ce qu\'il porte le suit, à la même place SUR lui', () => {
        const t = table(), p = R.deposer(pion(), R.cibles([table(), pion()], [pion()]), 1);
        const suivre = (apres) => R.poses(R.suiveurs([t, p], [t]), [t], [apres], R.index([t, p]))[0];
        expect([suivre(S.transforme(t, (x, y) => [x + 50, y - 20])).x, suivre(S.transforme(t, (x, y) => [x + 50, y - 20])).y]).toEqual([390, 300]);
        const tourne = suivre(S.tourne(t, 90));
        expect([tourne.x, tourne.y, tourne.a]).toEqual([280, 340, 90]);
        const grandi = suivre(Object.assign(JSON.parse(fige(t)), { s: 2 }));
        expect([grandi.x, grandi.y, grandi.s]).toEqual([380, 340, 1]);
        const miroir = suivre(R.retourne(t));
        expect([miroir.x, miroir.y, miroir.m]).toEqual([260, 320, -1]);
        // L'objet d'origine n'a pas changé : chaque pose est une copie.
        expect([p.x, p.y, p.a, p.m]).toEqual([340, 320, 0, 1]);
    });

    it('ce qui n\'a pas à bouger est rendu tel quel, le même objet', () => {
        const t = table(), p = R.deposer(pion(), R.cibles([table(), pion()], [pion()]), 1);
        expect(R.pose(p, (id) => ({ T: t })[id])).toBe(p);
    });

    it('⭐ un support absent ne change rien à l\'objet : Annuler remettra le support, et le lien avec lui', () => {
        const p = pion({ acc: 'parti', ap: [0, 0, 0, 1] }), avant = fige(p);
        expect(R.pose(p, () => undefined)).toBe(p);
        expect(R.suiveurs([p], [table()])).toEqual([]);
        expect(fige(p)).toBe(avant);
    });

    it('⭐ la chaîne suit : une table sur un tapis, un pion sur la table ; le tapis bouge, les deux suivent, le support avant ce qu\'il porte', () => {
        const tapis = signe('S', 300, 300, [{ id: 'S.1', t: 'rect', w: 500, h: 400 }]);
        const t = R.deposer(table(), R.cibles([tapis, table()], [table()]), 1);
        const p = R.deposer(pion(), R.cibles([tapis, t, pion()], [pion()]), 1);
        expect([t.acc, p.acc]).toEqual(['S', 'T']);
        const liste = [p, t, tapis];
        const suivent = R.suiveurs(liste, [tapis]);
        expect(suivent.map((o) => o.id)).toEqual(['T', 'P']);
        const apres = R.poses(suivent, [tapis], [S.transforme(tapis, (x, y) => [x + 100, y + 100])], R.index(liste));
        expect(apres.map((o) => [o.x, o.y])).toEqual([[400, 400], [440, 420]]);
    });

    it('⭐ ni ce qu\'on déplace, ni ce qu\'il porte, ne peut lui servir de support (pas de boucle)', () => {
        const t = table(), p = R.deposer(pion(), R.cibles([table(), pion()], [pion()]), 1);
        const petit = signe('Q', 340, 320, [{ id: 'Q.1', t: 'ellipse', w: 5, h: 5 }], { acc: 'P', ap: [0, 0, 0, 1] });
        expect(R.cibles([t, p, petit], [t]).map((c) => c.o.id)).toEqual([]);
        expect(R.cibles([t, p, petit], [p]).map((c) => c.o.id)).toEqual(['T']);
    });

    it('une ligne, un signe fait de traits à la main, un objet caché ne servent pas de support ; un texte, un angle, un faisceau seuls non plus', () => {
        const traits = signe('M', 340, 320, [{ id: 'M.1', t: 'trait', p: [-200, -200, 200, 200] }]);
        expect(R.estFiliforme(traits)).toBe(true);
        expect(R.cibles([ligne(), traits, pion()], [pion()])).toEqual([]);
        expect(R.cibles([table(), pion()], [pion()], () => false)).toEqual([]);
        const angle = signe('A', 340, 320, [{ id: 'A.1', t: 'angle', v: 90 }], { s: 5 });
        expect(R.cibleDe(pion(), R.cibles([angle, pion()], [pion()]), 1)).toBeNull();
    });

    it('un schéma verrouillé et un signe fait de traits ne s\'accrochent à rien', () => {
        const C = R.cibles([table()], []);
        expect(R.cibleDe(pion({ bloc: 1 }), C, 1)).toBeNull();
        expect(R.cibleDe(signe('M', 340, 320, [{ id: 'M.1', t: 'trait', p: [0, 0, 5, 5] }]), C, 1)).toBeNull();
    });

    it('⭐ un texte s\'accroche à l\'objet qu\'il touche, même plus petit que lui', () => {
        const mot = signe('X', 300, 225, [{ id: 'X.1', t: 'texte', txt: 'Une très longue étiquette posée au bord', z: 40 }]);
        const C = R.cibles([table(), mot], [mot]);
        expect(R.cibleDe(mot, C, 1).o.id).toBe('T');
        expect(R.cibleDe(Object.assign(JSON.parse(fige(mot)), { y: 100 }), C, 1)).toBeNull();
    });

    it('⭐ une ligne : chaque bout prend l\'objet sous lui, à dix pixels d\'écran près ; l\'autre reste libre', () => {
        const l = ligne(), C = R.cibles([table(), l], [l]);
        expect(R.visee(l, C, 1).map((o) => o.id)).toEqual(['T']);
        const d = R.deposer(JSON.parse(fige(l)), C, 1);
        expect([d.ac1, d.ac2]).toEqual([undefined, 'T']);
        expect(d.ab).toEqual([0, 0, 20, 10]);
        const pres = ligne();
        pres.pieces[0].p = [100, 100, 300, 232];   // sept pixels au-dessus du bord de la table
        expect(R.deposer(JSON.parse(fige(pres)), C, 1).ac2).toBe('T');
        expect(R.deposer(JSON.parse(fige(pres)), C, 4).ac2).toBeUndefined();   // agrandi quatre fois : sept unités valent 28 px
    });

    it('⭐ le support d\'un bout déplacé ou tourné : ce bout suit, l\'autre reste où il est', () => {
        const t = table(), l = R.deposer(ligne(), R.cibles([table(), ligne()], [ligne()]), 1);
        const apres = R.poses(R.suiveurs([t, l], [t]), [t], [S.transforme(t, (x, y) => [x + 100, y])], R.index([t, l]))[0];
        expect(apres.pieces[0].p).toEqual([100, 100, 420, 310]);
        const tourne = R.poses([l], [t], [S.tourne(t, 180)], R.index([t, l]))[0];
        expect(tourne.pieces[0].p).toEqual([100, 100, 280, 290]);
        expect(l.pieces[0].p).toEqual([100, 100, 320, 310]);
    });

    it('un seul bout jugé : l\'autre garde son accrochage', () => {
        const C = R.cibles([table()], []);
        const l = R.deposer(ligne(), C, 1);
        l.pieces[0].p = [900, 900, 320, 310];
        const d = R.deposer(JSON.parse(fige(l)), C, 1, [0]);
        expect([d.ac1, d.ac2]).toEqual([undefined, 'T']);
        // Le bout qu'on ne juge pas garde son support, même si l'on ne regarde que l'autre.
        const loin = JSON.parse(fige(l));
        loin.pieces[0].p = [100, 100, 900, 900];
        expect(R.deposer(loin, C, 1, [0]).ac2).toBe('T');
        const ailleurs = JSON.parse(fige(l));
        ailleurs.pieces[0].p = [100, 100, 900, 900];
        expect(R.deposer(ailleurs, C, 1, [1]).ab).toBeUndefined();
    });

    it('⭐ raccrocher : tourné ou agrandi sur son support, l\'objet y garde sa nouvelle pose au lieu de revenir à l\'ancienne', () => {
        const t = table(), p = R.deposer(pion(), R.cibles([table(), pion()], [pion()]), 1);
        const tourne = R.raccrocher(S.tourne(p, 45), R.index([t, p]));
        expect(tourne.ap[2]).toBe(45);
        expect(R.pose(tourne, (id) => ({ T: t })[id])).toBe(tourne);
        // Un support disparu : rien ne change.
        const seul = R.raccrocher(S.tourne(p, 45), {});
        expect(seul.ap).toEqual(p.ap);
    });

    it('décrocher rend une copie sans accrochage, ou rien si l\'objet était libre', () => {
        const p = pion({ acc: 'T', ap: [0, 0, 0, 1] });
        expect(R.decroche(p).acc).toBeUndefined();
        expect(p.acc).toBe('T');
        expect(R.decroche(pion())).toBeNull();
        expect(R.decroche(ligne({ ac2: 'T', ab: [0, 0, 1, 1] })).ab).toBeUndefined();
    });
});

describe('réglages · l\'accrochage voyage avec l\'objet', () => {
    const scene = () => {
        const t = table(), p = R.deposer(pion(), R.cibles([table(), pion()], [pion()]), 1);
        const l = R.deposer(ligne(), R.cibles([table(), ligne()], [ligne()]), 1);
        return [t, p, l];
    };

    it('⭐ groupés ensemble, le pion et la ligne restent accrochés à la table, devenue une pièce voisine', () => {
        const g = A.grouper(scene(), { id: 'G', nom: 'Scène' });
        expect(g.pieces.map((p) => [p.id, p.acc, p.ac2])).toEqual([['T', undefined, undefined], ['P', 'T', undefined], ['L', undefined, 'T']]);
        expect(g.pieces[1].ap).toEqual([40, 20, 0, 1]);
        expect(S.refus(g)).toBeFalsy();
    });

    it('⭐ dégroupé ou déverrouillé, chacun retrouve son accrochage sur le tableau, et suit de nouveau', () => {
        const g = A.grouper(scene(), { id: 'G', nom: 'Scène', bloc: true });
        [A.degrouper(g), S.liberer(g)].forEach((libres) => {
            const [t, p, l] = libres;
            expect([p.acc, l.ac2, p.pieces[0].acc, l.pieces[0].ac2]).toEqual(['T', 'T', undefined, undefined]);
            const apres = R.poses(R.suiveurs(libres, [t]), [t], [S.transforme(t, (x, y) => [x + 10, y])], R.index(libres));
            expect(apres.map((o) => o.id)).toEqual(['P', 'L']);
            expect(apres[0].x).toBe(350);
            expect(apres[1].pieces[0].p[2]).toBeCloseTo(330, 0);
        });
    });

    it('⭐ verrouillé de nouveau, l\'accrochage est encore là', () => {
        const g = A.grouper(scene(), { id: 'G', nom: 'Scène', bloc: true });
        const r = S.reunir(S.liberer(g));
        expect(r.pieces.map((p) => [p.id, p.acc, p.ac2])).toEqual([['T', undefined, undefined], ['P', 'T', undefined], ['L', undefined, 'T']]);
    });

    it('⭐ groupé SANS son support, l\'objet n\'est plus accroché à rien', () => {
        const [, p, l] = scene();
        const g = A.grouper([p, l], { id: 'G', nom: 'Sans table' });
        expect(g.pieces.map((q) => [q.acc, q.ap, q.ac2, q.ab])).toEqual([[undefined, undefined, undefined, undefined], [undefined, undefined, undefined, undefined]]);
    });

    it('⭐ dupliqué, un signe garde ses accrochages internes, sur les NOUVEAUX ids de ses pièces', () => {
        const g = A.grouper(scene(), { id: 'G', nom: 'Scène' });
        let n = 0;
        const c = S.avecIdsNeufs(g, () => 'n' + (++n));
        expect(c.id).toBe('n1');
        const [t, p, l] = c.pieces;
        expect([p.acc, l.ac2]).toEqual([t.id, t.id]);
        expect(new Set([c.id, t.id, p.id, l.id]).size).toBe(4);
        expect(g.pieces[1].acc).toBe('T');
    });
});

describe('réglages · l\'aimant', () => {
    it('⭐ à six pixels d\'écran ou moins, un bord se pose sur le bord du voisin ; à sept, rien', () => {
        const voisin = [200, 0, 300, 100];
        expect(R.aimante([94, 300, 194, 400], [voisin], 1)).toMatchObject({ dx: 6, dy: 0 });
        expect(R.aimante([93, 300, 193, 400], [voisin], 1)).toMatchObject({ dx: 0, dy: 0, guides: [] });
        // Agrandi deux fois, six pixels d'écran ne valent que trois unités.
        expect(R.aimante([196, 150, 296, 250], [voisin], 2).dx).toBe(0);
        expect(R.aimante([197, 150, 297, 250], [voisin], 2).dx).toBe(3);
    });

    it('⭐ un milieu vise un milieu, un bord vise un bord, jamais l\'un l\'autre', () => {
        const voisin = [200, 0, 300, 100];
        expect(R.aimante([225, 300, 271, 400], [voisin], 1).dx).toBe(2);       // milieu 248 → 250
        expect(R.aimante([246, 300, 346, 400], [voisin], 1).dx).toBe(0);       // son bord gauche est près du MILIEU du voisin : rien
    });

    it('les deux axes à la fois, et un trait par axe, d\'un bout à l\'autre de ce qui est aligné', () => {
        const a = R.aimante([203, 204, 253, 254], [[200, 0, 300, 100], [0, 200, 100, 300]], 1);
        expect([a.dx, a.dy]).toEqual([-3, -4]);
        expect(a.guides).toEqual([{ k: 0, v: 200, a: 0, b: 250 }, { k: 1, v: 200, a: 0, b: 250 }]);
    });

    it('⭐ un voisin à plus de 380 pixels d\'écran n\'attire pas', () => {
        expect(R.aimante([0, 0, 100, 100], [[0, 479, 100, 579]], 1).dx).toBe(0);
        expect(R.aimante([2, 0, 102, 100], [[0, 479, 100, 579]], 1).dx).toBe(-2);
        expect(R.aimante([2, 0, 102, 100], [[0, 481, 100, 581]], 1).dx).toBe(0);
    });

    it('sans voisin, rien ne bouge', () => {
        expect(R.aimante([0, 0, 10, 10], [], 1)).toEqual({ dx: 0, dy: 0, guides: [] });
    });
});

describe('réglages · un fichier reçu', () => {
    it('⭐ l\'accrochage et la poignée passent quand ils sont dans leurs bornes', () => {
        const g = A.grouper([table(), R.deposer(pion(), R.cibles([table(), pion()], [pion()]), 1)], { id: 'G', nom: 'Scène' });
        expect(S.refus(g)).toBeFalsy();
        expect(S.refus(pion({ acc: 'T', ap: [1, 2, 3, 1] }))).toBeFalsy();
    });

    it('⭐ une poignée inconnue, un id démesuré, une pose de cinq nombres ou un objet à la place d\'une liste : refusés', () => {
        const avec = (plus) => S.refus(signe('s', 0, 0, [Object.assign({ id: 's.1', t: 'rect', w: 10, h: 10 }, plus)]));
        expect(avec({ pg: 'exploser' })).toBeTruthy();
        expect(avec({ acc: 'x'.repeat(81) })).toBeTruthy();
        expect(avec({ ap: [1, 2, 3, 4, 5] })).toBeTruthy();
        expect(avec({ ab: { x: 1 } })).toBeTruthy();
        expect(avec({ ac1: 12 })).toBeTruthy();
        expect(S.refus(pion({ pg: 'exploser' }))).toBeTruthy();
    });
});
