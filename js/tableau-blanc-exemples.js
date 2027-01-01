/* ===============================
   MODULE TABLEAU-BLANC-EXEMPLES — les six tableaux d'exemple fournis par Luciole (tableau blanc, lot E1, 31 déc. 2026)

   Chaque exemple est un TABLEAU ENTIER (décidé le 27 déc. 2026) : la collection de signes à gauche, un ou deux schémas
   déjà posés à droite, des titres en texte ordinaire. Ils montrent ce qu'un enseignant peut faire lui-même ; ce ne sont
   pas des outils complets d'une discipline.

   ⛔ ILS NE SONT ÉCRITS NULLE PART : ni dans la base, ni dans le codex. Ils sont bâtis ici, à la demande, et
   js/tableau-blanc-bibliotheque.js les réunit aux modèles de l'enseignant quand il lit. « Utiliser dans ce trimestre » en
   fait une copie ordinaire, qui ne change plus ensuite. Un exemple retouché ici change donc pour tout le monde à la
   version suivante, sans toucher aux tableaux déjà tirés de lui.

   LES IDS SONT STABLES : chaque tableau compte ses objets et ses pièces dans l'ordre où ce fichier les bâtit
   (`cin-1`, `cin-2`…). Ajouter un signe au MILIEU d'un tableau décale donc les suivants : sans conséquence, puisqu'une
   copie tirée d'un exemple ne lui est plus liée que par l'id du tableau (`modele` de sa fiche).

   ⚠ CONTENU NON RELU hors du cinéma : la chimie, la physique, le génie mécanique et la biologie ont été dessinés sans
   qu'un enseignant de ces disciplines les ait vus. Les mentions prudentes des planches sont gardées sur les tableaux.
   ⛔ Cinéma : aucun nom de film, aucune image d'une présentation réelle (le dépôt est public).

   Sources : les planches de physique, de génie mécanique et de biologie, et la page d'essai de l'atelier (cinéma, chimie).
   Module PUR. Banc : tests/unit/tableau-blanc-exemples.test.js.
   =============================== */

(function () {
'use strict';

var INK = '#1a1a2e', NOIR = '#1d1d1f', DOUX = '#5a6472', GRIS = '#e8ecf3', PALE = '#f1f3ee', BLANC = '#ffffff';
var ROUGE = '#d8322a', BLEU = '#2f5fd0', ORANGE = '#d97a12', VERT = '#2e9e48';
var RAD = Math.PI / 180;
var SOURCE = 'luciole';
var FOND = 'vierge';

var prefixe = '', compte = 0;

function n1(v) { return Math.round(v * 10) / 10; }
function n2(v) { return Math.round(v * 100) / 100; }
function reste(a, b) { return a - Math.floor(a / b) * b; }
function idNeuf() { return prefixe + (++compte); }
function avec(o, plus) { for (var k in plus) if (plus[k] !== undefined) o[k] = plus[k]; return o; }

/* ----- les pièces ----- */

function P(t, o) { return avec({ id: idNeuf(), t: t }, o); }
function G(nom, pieces, o) { return avec(avec({ id: idNeuf(), t: 'groupe', nom: nom }, o), { pieces: pieces }); }
function rect(x, y, w, h, o) { return P('rect', avec({ x: n1(x + w / 2), y: n1(y + h / 2), w: w, h: h }, o)); }
function disque(cx, cy, r, o) { return P('ellipse', avec({ x: n1(cx), y: n1(cy), w: 2 * r, h: 2 * r }, o)); }
function mot(x, y, txt, z, c, o) { return P('texte', avec({ x: n1(x), y: n1(y), txt: txt, z: z || 15, c: c || INK }, o)); }
function trace(d, c, e, o) { return P('dessin', avec({ d: d, tr: 1, c: c || INK, e: e || 2 }, o)); }
function plein(d, c, o) { return P('dessin', avec({ d: d, c: c }, o)); }
function seg(x1, y1, x2, y2, c, e, o) { return P('ligne', avec({ p: [n1(x1), n1(y1), n1(x2), n1(y2)], c: c || INK, e: e || 3 }, o)); }
function fleche(x1, y1, x2, y2, c, e, o) { return seg(x1, y1, x2, y2, c, e, avec({ fl: 1 }, o)); }
function chemin(pts, ferme) {
    return pts.map(function (p, i) { return (i ? 'L' : 'M') + n2(p[0]) + ' ' + n2(p[1]); }).join('') + (ferme ? 'Z' : '');
}

function decaler(pieces, dx, dy) {
    pieces.forEach(function (p) { p.x = n1((p.x || 0) + dx); p.y = n1((p.y || 0) + dy); });
    return pieces;
}

/* ----- les objets du tableau ----- */

function signe(nom, x, y, pieces, plus) {
    return avec({ id: idNeuf(), k: 'signe', nom: nom, x: n1(x), y: n1(y), a: 0, s: 1, m: 1, pieces: pieces }, plus);
}
/** Un groupe (ou une pièce seule) posé sur le tableau comme un signe. */
function pose(g, x, y) {
    return g.t === 'groupe' ? signe(g.nom, x, y, g.pieces) : signe(g.nom || '', x, y, [g]);
}
/** Un signe dessiné dans une carte de la planche (`l` × `h`, coin en haut à gauche) ; son origine est le milieu de la carte. */
function carte(nom, x, y, l, h, pieces) {
    return signe(nom, x + l / 2, y + h / 2, decaler(pieces, -l / 2, -h / 2));
}
function schema(nom, x, y, pieces) { return signe(nom, x, y, pieces, { bloc: 1 }); }
/**
 * Lot E2-c : un schéma à étapes. `etats[j]` dit ce qui change à l'étape `j`, pièce par pièce, dans l'ordre des pièces
 * (rien = la pièce reste comme elle est) ; `cache: 1` l'en rend absente. Le schéma est montré à sa première étape.
 */
function schemaEnEtapes(nom, x, y, pieces, etats) {
    pieces.forEach(function (p, i) {
        p.ne = etats.map(function (etat) {
            var r = { x: p.x || 0, y: p.y || 0 };
            if (typeof p.a === 'number') r.a = p.a;
            if (p.t === 'ligne') r.p = p.p.slice();
            return avec(r, etat[i] || {});
        });
        avec(p, p.ne[0]);   // la pièce telle qu'elle est rangée EST sa première étape
        if (p.ne[0].p) p.p = p.ne[0].p.slice();
    });
    return signe(nom, x, y, pieces, { bloc: 1, etapes: etats.length, et: 0 });
}
function ecrit(x, y, texte, taille, largeur) {
    return avec({ id: idNeuf(), k: 'texte', x: x, y: y, text: texte, fontSize: taille || 22, color: INK }, { width: largeur });
}
function rangee(objets, y, cartes) {
    cartes.forEach(function (c) { objets.push(carte(c[0], c[1], y, c[2], c[3], c[4])); });
}

/* ===== 1. Cinéma : plan de tournage (d'après la page d'essai de l'atelier) ===== */

function faisceau(x, o, l, c, ro) { return P('faisceau', { x: x, o: o, l: l, c: c, e: 2, ro: ro }); }
function camera(o, l) {
    return G('Cam\u00e9ra', [P('rect', { x: -6, w: 36, h: 24, r: 2, c: '#f0a03c', ro: 'Cam\u00e9ra' }), plein('M12 0L26 -12L26 12Z', '#f0a03c', { ro: 'Cam\u00e9ra' }), faisceau(26, o || 20, l || 150, '#c97a10', 'Cadrage')]);
}
function perso(vetement, cheveux) {
    return G('Personnage', [P('corps', { c: vetement, ro: 'V\u00eatement' }), P('tete', { c: cheveux, co: 0, ro: 'Cheveux' })]);
}
function dure(o, l) { return G('Lumi\u00e8re dure', [trace('M4 -15H-14V15H4', '#3b82f6', 7, { ro: 'Lumi\u00e8re' }), faisceau(6, o || 30, l || 150, '#6a93d8', 'Faisceau')]); }
function douce(o, l) { return G('Lumi\u00e8re douce', [trace('M3 -14A15 15 0 1 0 3 14', '#3b82f6', 7, { ro: 'Lumi\u00e8re' }), faisceau(6, o || 38, l || 140, '#6a93d8', 'Faisceau')]); }
function lampe() { return G('Lampe de d\u00e9cor', [plein('M-18 -8H18A18 18 0 0 1 -18 -8Z', '#7eaaf8')]); }
function banquette() { return G('Banquette', [P('rect', { x: 13, w: 52, h: 256, c: '#4a2327', ro: 'Banquette' }), P('rect', { x: -26, w: 26, h: 270, c: '#6d3438', ro: 'Banquette' })]); }
function table() { return P('rect', { nom: 'Table', w: 180, h: 276, r: 18, c: '#7a4146', pg: 'etirer' }); }   // elle s'étire (lot E2-b)
function chaise() { return G('Chaise', [P('rect', { w: 52, h: 52, r: 8, c: '#8a6a4a', ro: 'Chaise' }), P('rect', { x: -25, w: 9, h: 58, r: 4, c: '#5d452e', ro: 'Chaise' })]); }
function fenetre(w) { return P('fenetre', { nom: 'Fen\u00eatre', w: w || 200, c: '#c3ccf2' }); }
function mur(w) { return P('mur', { nom: 'Mur', w: w || 220, c: '#5a6472' }); }
function porte() { return P('porte', { nom: 'Porte', w: 90, o: 55, c: '#5a6472' }); }
function deplacement() { return P('ligne', { nom: 'D\u00e9placement', p: [-80, -14, 80, -14, 0, 22], e: 5, ti: 1, fl: 1, c: '#f08c1a' }); }
function axe(d) { d = d || 160; return P('ligne', { nom: 'Axe des regards', p: [-d, 0, d, 0, 0, 0], e: 4, ti: 1, c: '#b5651d' }); }
function position(t, z) { return P('texte', { nom: 'Position', txt: t, z: z || 40, c: INK }); }
function angle(v) { return P('angle', { nom: 'Angle', v: v || 60, c: '#5a6472', e: 2.5 }); }
function interdit() { return G('Interdit', [trace('M-34 -28L34 28M34 -28L-34 28', '#c2301c', 10)]); }
function mets(o, x, y, a, plus) { return avec(avec(o, { x: n1(x), y: n1(y), a: a || 0 }), plus); }

function restaurant() {
    var L = [];
    [0, 370, 741].forEach(function (x) {
        L.push(mets(fenetre(330), x + 172, 8), mets(banquette(), x + 39, 173), mets(banquette(), x + 305, 173, 0, { m: -1 }), mets(table(), x + 172, 173));
    });
    function cam(x, y, a, o, l) { return mets(camera(o, l), x - 26 * Math.cos(a * RAD), y - 26 * Math.sin(a * RAD), a); }
    L.push(mets(axe(247), 540, 170), mets(perso('#7eaaf8', '#8a3b26'), 415, 170), mets(perso('#21499a', '#84857f'), 667, 170, 180),
        cam(541, 560, -90, 25, 560), mets(position('2'), 541, 664), cam(393, 378, -34, 12, 390), mets(position('2A'), 345, 450),
        cam(691, 378, -146, 12, 390), mets(position('2B'), 742, 450));
    return L;
}
function troisPoints() {
    return [mets(axe(240), 0, 60, -76), mets(perso('#7eaaf8', '#8a3b26'), 20, -30, 96), mets(perso('#3f8f2f', '#8a3b26'), -45, 230, -76), mets(camera(14, 260), 45, 165, -98),
        mets(dure(24, 300), -230, 50, -22), mets(position('principale', 26), -290, 120), mets(douce(28, 300), 165, 130, -150), mets(position('appoint', 26), 265, 150),
        mets(douce(26, 290), 130, -230, 122), mets(position('d\u00e9crochage', 26), 245, -235)];
}
function regle180() {
    return [mets(axe(330), 0, 0), mets(perso('#7eaaf8', '#8a3b26'), -240, 0), mets(perso('#7eaaf8', '#8a3b26'), 240, 0, 180), mets(angle(180), 0, 0, 180),
        mets(camera(14, 200), -320, 110, -14), mets(camera(14, 200), 320, 110, -166), mets(camera(14, 120), 330, -120, 166), mets(interdit(), 334, -121)];
}

/** Lot E2-c : un travelling en trois étapes. Le chariot, la caméra et un personnage avancent ; l'étiquette paraît à la fin. */
function travelling() {
    var pieces = [P('rect', { nom: 'Rail', y: 190, w: 620, h: 14, c: '#8b8f93' }), P('rect', { nom: 'Chariot', x: -230, y: 190, w: 110, h: 64, r: 6, c: '#d6d9dc' }),
        mets(perso('#7eaaf8', '#8a3b26'), -230, -60), mets(perso('#3f8f2f', '#84857f'), 230, -60, 180), mets(axe(230), 0, -60),
        mets(camera(24, 190), -230, 184, -90), mets(position('Rencontre', 30), 165, -165, 0, { nom: '\u00c9tiquette' })];
    return schemaEnEtapes('Travelling en trois \u00e9tapes', 340, 1480, pieces, [-230, -60, 100].map(function (x, j) {
        return [null, { x: x }, { x: x }, null, { p: [x, 0, 230, 0, n1((x + 230) / 2), 0] }, { x: x }, j < 2 ? { cache: 1 } : null];
    }));
}

function cinema() {
    var O = [ecrit(0, 40, 'Cin\u00e9ma : plan de tournage', 34)];
    O.push(ecrit(0, 110, 'Plateau'),
        pose(perso('#7eaaf8', '#8a3b26'), 60, 210), pose(camera(), 200, 210), pose(position('2A'), 470, 210), pose(deplacement(), 660, 210));
    O.push(ecrit(0, 330, 'D\u00e9cor'),
        pose(table(), 100, 510), pose(banquette(), 270, 510), pose(chaise(), 390, 510), pose(fenetre(), 620, 400), pose(mur(), 620, 470), pose(porte(), 620, 600));
    O.push(ecrit(0, 720, '\u00c9clairage'), pose(dure(), 40, 830), pose(douce(), 290, 830), pose(lampe(), 560, 830));
    O.push(ecrit(0, 960, 'Rep\u00e8res'), pose(axe(), 170, 1050), pose(angle(), 410, 1080), pose(interdit(), 640, 1050));
    O.push(ecrit(900, 110, 'Restaurant, trois cam\u00e9ras'), schema('Restaurant, trois cam\u00e9ras', 900, 150, restaurant()));
    O.push(ecrit(900, 960, '\u00c9clairage en trois points'), schema('\u00c9clairage en trois points', 1250, 1330, troisPoints()));
    O.push(ecrit(1700, 960, 'R\u00e8gle du 180\u00b0'), schema('R\u00e8gle du 180\u00b0', 2120, 1230, regle180()));
    O.push(ecrit(0, 1230, 'Travelling en trois \u00e9tapes'), travelling());
    return O;
}

/* ===== 2. Chimie : atomes et molécules (boules et bâtonnets à plat, couleurs usuelles des chimistes) ===== */

var ATOMES = { H: ['Hydrog\u00e8ne', BLANC, NOIR, 45], C: ['Carbone', '#33363b', BLANC, 66], N: ['Azote', BLEU, BLANC, 66], O: ['Oxyg\u00e8ne', ROUGE, BLANC, 66],
    Cl: ['Chlore', VERT, BLANC, 72], S: ['Soufre', '#e9c62a', NOIR, 72], Na: ['Sodium', '#8a5bd0', BLANC, 72] };

function atome(k, x, y) {
    var A = ATOMES[k];
    return G(A[0], [P('ellipse', { w: A[3], h: A[3], c: A[1], ro: A[0] }), P('texte', { txt: k, z: A[3] > 50 ? 26 : 21, c: A[2], ro: 'Symbole' })], { x: x || 0, y: y || 0 });
}
function liaison(mu, nom) { return P('ligne', { nom: nom || 'Liaison simple', p: [-50, 0, 50, 0, 0, 0], e: 4, c: NOIR, mu: mu || 1 }); }
function lier(a, b, mu) {
    var dx = (b.x - a.x) / 2, dy = (b.y - a.y) / 2;
    return P('ligne', { nom: 'Liaison', ro: 'Liaison', x: n1(a.x + dx), y: n1(a.y + dy), p: [n1(-dx), n1(-dy), n1(dx), n1(dy), 0, 0], e: 4, c: NOIR, mu: mu || 1 });
}
function paire(x, y) {
    return G('Paire d\'\u00e9lectrons', [-8, 8].map(function (d) { return P('ellipse', { x: d, w: 9, h: 9, c: NOIR, ro: '\u00c9lectrons' }); }), { x: x || 0, y: y || 0 });
}
function charge(plus, x, y) {
    return G(plus ? 'Charge positive' : 'Charge n\u00e9gative', [P('ellipse', { w: 28, h: 28, c: BLANC, ro: 'Fond' }), trace(plus ? 'M-7 0H7M0 -7V7' : 'M-7 0H7', NOIR, 3, { ro: 'Signe' })], { x: x || 0, y: y || 0 });
}
function molecule(nom, atomes, liaisons, plus) {
    var A = atomes.map(function (a) { return atome(a[0], a[1], a[2]); });
    return G(nom, liaisons.map(function (l) { return lier(A[l[0]], A[l[1]], l[2]); }).concat(A, plus || []));
}
function flecheDeReaction() { return P('ligne', { nom: 'Fl\u00e8che de r\u00e9action', p: [-70, 0, 70, 0, 0, 0], e: 4, fl: 1, c: NOIR }); }
var EAU = [61.7, 47.7];
function h2() { return molecule('Dihydrog\u00e8ne', [['H', -36], ['H', 36]], [[0, 1]]); }
function o2() { return molecule('Dioxyg\u00e8ne', [['O', -48], ['O', 48]], [[0, 1, 2]]); }
function h2o() { return molecule('Eau', [['O', 0, -21], ['H', -EAU[0], EAU[1] - 21], ['H', EAU[0], EAU[1] - 21]], [[0, 1], [0, 2]]); }
function etat(nom, places) {
    return G(nom, [P('rect', { w: 240, h: 162, r: 6, c: BLANC, ro: 'R\u00e9cipient' })].concat(places.map(function (q) {
        return P('ellipse', { x: n1(q[0] - 140), y: n1(q[1] - 95), w: 18, h: 18, c: '#3f8f8a', ro: 'Particules' });
    })));
}
function solide() {
    var Q = [];
    for (var i = 0; i < 40; i++) { var l = i >> 3; Q.push([72 + i % 8 * 19 + l % 2 * 9.5, 164 - l * 16.5]); }
    return etat('Solide', Q);
}
function liquide() {
    // Des places un peu dérangées, toujours les mêmes (un tirage à graine fixe) : le liquide n'est pas rangé.
    var g = 7, Q = [];
    function h() { g = reste(g * 16807, 2147483647); return (g / 2147483647 - 0.5) * 4; }
    for (var l = 0; l < 4; l++) for (var c = 0; c < 10; c++) if (l < 3 || c % 4 !== 1) Q.push([40 + c * 22 + l % 2 * 11 - (c === 9 && l % 2 ? 6 : 0) + h(), 163 - l * 19.8 + h()]);
    return etat('Liquide', Q);
}
function gaz() { return etat('Gaz', [[52, 44], [130, 70], [222, 40], [80, 128], [178, 140], [236, 104]]); }

function reaction() {
    var legende = function (t, x) { return P('texte', { nom: 'L\u00e9gende', txt: t, x: x, y: 190, z: 34, c: INK }); };
    return [mets(h2(), -230, -90), mets(h2(), -230, 90), P('texte', { nom: 'Plus', txt: '+', x: 0, y: 0, z: 46, c: INK }), mets(o2(), 210, 0), legende('2 H\u2082 + O\u2082', 0),
        mets(flecheDeReaction(), 430, 0),
        mets(h2o(), 700, 1), mets(h2o(), 1020, 1), legende('2 H\u2082O', 860)];
}

/**
 * Lot E2-c : 2 H2 + O2 donnent 2 H2O, en trois étapes. Les mêmes six atomes aux trois étapes ; seules leurs places et
 * les liaisons changent. ⚠ L'étape du milieu est une image (toutes les liaisons défaites d'un coup), pas un mécanisme.
 */
function reactionEnEtapes() {
    var a = EAU[0], b = EAU[1];
    var places = [[[-266, -90], [-194, -90], [-266, 90], [-194, 90], [162, 0], [258, 0]],
        [[-270, -80], [30, -85], [-270, 90], [30, 95], [-130, 0], [190, 0]],
        [[-160 - a, b - 20], [160 - a, b - 20], [-160 + a, b - 20], [160 + a, b - 20], [-160, -20], [160, -20]]];
    var en = function (j) { return ['H', 'H', 'H', 'H', 'O', 'O'].map(function (k, i) { return atome(k, n1(places[j][i][0]), n1(places[j][i][1])); }); };
    var A = en(0), Z = en(2);
    var avant = [lier(A[0], A[1]), lier(A[2], A[3]), lier(A[4], A[5], 2)], apres = [lier(Z[4], Z[0]), lier(Z[4], Z[2]), lier(Z[5], Z[1]), lier(Z[5], Z[3])];
    var legende = function (t) { return P('texte', { nom: 'L\u00e9gende', txt: t, y: 190, z: 34, c: INK }); };
    var legendes = [legende('2 H\u2082 + O\u2082'), legende('Les liaisons se d\u00e9font'), legende('2 H\u2082O')];
    var pieces = avant.concat(apres, A, [P('texte', { nom: 'Plus', txt: '+', z: 46, c: INK })], legendes);
    var absent = { cache: 1 };
    return schemaEnEtapes('Formation de l\'eau en trois \u00e9tapes', 1330, 920, pieces, [0, 1, 2].map(function (j) {
        return avant.map(function () { return j ? absent : null; })
            .concat(apres.map(function () { return j < 2 ? absent : null; }))
            .concat(places[j].map(function (q) { return { x: n1(q[0]), y: n1(q[1]) }; }))
            .concat([j ? absent : null])
            .concat(legendes.map(function (l, i) { return i === j ? null : absent; }));
    }));
}

function chimie() {
    var O = [ecrit(0, 40, 'Chimie : atomes et mol\u00e9cules', 34), ecrit(0, 110, 'Atomes')];
    ['H', 'C', 'N', 'O', 'Cl', 'S', 'Na'].forEach(function (k, i) { O.push(pose(atome(k), 40 + i * 100, 180)); });
    O.push(ecrit(0, 290, 'Liaisons et marques'),
        pose(liaison(1), 60, 350), pose(liaison(2, 'Liaison double'), 190, 350), pose(liaison(3, 'Liaison triple'), 320, 350),
        pose(paire(), 430, 350), pose(charge(true), 510, 350), pose(charge(false), 580, 350), pose(flecheDeReaction(), 720, 350));
    O.push(ecrit(0, 450, 'Mol\u00e9cules'),
        pose(h2(), 70, 540), pose(o2(), 260, 540),
        pose(molecule('Diazote', [['N', -48], ['N', 48]], [[0, 1, 3]]), 480, 540), pose(h2o(), 700, 540),
        pose(molecule('Dioxyde de carbone', [['O', -96], ['C'], ['O', 96]], [[0, 1, 2], [1, 2, 2]]), 140, 740),
        pose(molecule('M\u00e9thane', [['C'], ['H', 0, -75], ['H', 75], ['H', 0, 75], ['H', -75]], [[0, 1], [0, 2], [0, 3], [0, 4]]), 400, 740),
        pose(molecule('Ammoniac', [['N', 0, -18], ['H', -69, 30], ['H', 0, 60], ['H', 69, 30]], [[0, 1], [0, 2], [0, 3]], [paire(0, -63)]), 610, 740),
        pose(molecule('Sel de table', [['Na', -45], ['Cl', 45]], [], [charge(true, -72, -36), charge(false, 75, -36)]), 810, 740),
        ecrit(0, 880, 'Les mol\u00e9cules sont dessin\u00e9es \u00e0 plat. Le m\u00e9thane r\u00e9el, par exemple, est en volume.', 15, 880));
    O.push(ecrit(0, 960, '\u00c9tats de la mati\u00e8re'), pose(solide(), 130, 1080), pose(liquide(), 400, 1080), pose(gaz(), 670, 1080),
        ecrit(0, 1200, 'Les m\u00eames particules, rang\u00e9es autrement. Le liquide est presque aussi dense que le solide : les particules se touchent encore, mais ne sont plus rang\u00e9es. C\'est le gaz qui est beaucoup moins dense. L\'eau fait exception (la glace flotte), d\'o\u00f9 des particules neutres ici plut\u00f4t que des mol\u00e9cules d\'eau.', 15, 800));
    O.push(ecrit(1000, 110, 'R\u00e9action : formation de l\'eau'), schema('R\u00e9action : formation de l\'eau', 1330, 330, reaction()),
        ecrit(1000, 600, 'Les atomes restent : quatre hydrog\u00e8nes et deux oxyg\u00e8nes avant, les m\u00eames apr\u00e8s.', 15, 900));
    O.push(ecrit(1000, 690, 'La m\u00eame r\u00e9action, en trois \u00e9tapes'), reactionEnEtapes(),
        ecrit(1000, 1180, 'Prends le sch\u00e9ma, puis joue ses \u00e9tapes avec les fl\u00e8ches. L\'\u00e9tape du milieu est une image : dans la r\u00e9alit\u00e9, les liaisons ne se d\u00e9font pas toutes d\'un coup.', 15, 700));
    return O;
}

/* ===== 3. Physique : forces et plan incliné (d'après la planche de mécanique) ===== */

var FORCES = { P: ROUGE, N: BLEU, f: ORANGE, T: VERT };

function bloc(cx, cy, rot) { return P('rect', { nom: 'Bloc', x: n1(cx), y: n1(cy), a: rot || 0, w: 80, h: 50, r: 3, c: GRIS, b: INK, eb: 2 }); }
function bille(cx, cy) { return disque(cx, cy, 22, { nom: 'Bille', c: GRIS, b: INK, eb: 2 }); }
function point(cx, cy) { return disque(cx, cy, 4, { nom: 'Point', c: INK, eb: 0 }); }
/** Une flèche de force, de (x, y) dans la direction (dx, dy), avec sa lettre au bout. */
function force(nom, x, y, dx, dy, c, lettre) {
    var l = Math.hypot(dx, dy), f = fleche(x, y, x + dx, y + dy, c, 4, { nom: nom });
    return lettre ? G(nom, [f, mot(x + dx + dx / l * 15, y + dy + dy / l * 15, lettre, 17, c)]) : f;
}
function hachures(nom, x1, x2, y, pas, recul, bas) {
    var d = '';
    for (var x = x1 + 6; x < x2; x += pas) d += 'M' + x + ' ' + (y + 2) + 'L' + (x - recul) + ' ' + (y + bas);
    return G(nom, [trace('M' + x1 + ' ' + y + 'L' + x2 + ' ' + y, INK, 2.5), trace(d, INK, 1.3)]);
}
function sol(x1, x2, y) { return hachures('Sol', x1, x2, y, 14, 9, 12); }
function planIncline(A, B, angle, rayon, etiquette, ex, ey) {
    var haut = [B[0], B[1] - (B[0] - A[0]) * Math.tan(angle * RAD)];
    return G('Plan inclin\u00e9', [plein(chemin([A, B, haut], true), PALE, { b: INK, eb: 2.5 }),
        trace('M' + n2(A[0] + rayon) + ' ' + A[1] + 'A' + rayon + ' ' + rayon + ' 0 0 0 ' + n2(A[0] + rayon * Math.cos(angle * RAD)) + ' ' + n2(A[1] - rayon * Math.sin(angle * RAD)), INK, 1.6),
        mot(ex, ey, etiquette, 16)]);
}

/** Le bloc immobile sur un plan à 30° : N = P·cos 30°, f = P·sin 30°, et les trois forces s'annulent. */
function blocSurLePlan() {
    var A = [70, 280], B = [470, 280], th = 30 * RAD, poids = 110;
    var u = [Math.cos(th), -Math.sin(th)], n = [-Math.sin(th), -Math.cos(th)];
    var S = [A[0] + u[0] * 250, A[1] + u[1] * 250], c = [S[0] + n[0] * 26, S[1] + n[1] * 26];
    return [sol(40, 520, 280), planIncline(A, B, 30, 70, '30\u00b0', A[0] + 96, A[1] - 22), bloc(c[0], c[1], -30),
        force('Poids', c[0], c[1], 0, poids, FORCES.P, 'P'),
        force('Normale', c[0], c[1], n[0] * poids * Math.cos(th), n[1] * poids * Math.cos(th), FORCES.N, 'N'),
        force('Frottement', c[0], c[1], u[0] * poids * Math.sin(th), u[1] * poids * Math.sin(th), FORCES.f, 'f'),
        point(c[0], c[1])];
}

function physique() {
    var O = [ecrit(0, 40, 'Physique : forces et plan inclin\u00e9', 34)];
    O.push(ecrit(0, 110, 'Le corps'));
    rangee(O, 130, [['Bloc', 0, 160, 90, [bloc(80, 45)]], ['Bille', 180, 160, 90, [bille(80, 45)]], ['Point', 360, 160, 90, [point(80, 45)]]]);
    O.push(ecrit(0, 280, 'La fl\u00e8che de force'));
    rangee(O, 300, [['Fl\u00e8che', 0, 160, 90, [force('Fl\u00e8che', 35, 45, 90, 0, INK)]],
        ['Longueur', 180, 160, 90, [force('Faible', 20, 30, 40, 0, INK), force('Forte', 20, 62, 120, 0, INK)]],
        ['Direction', 360, 160, 90, [point(80, 50)].concat([[60, 0], [42, -42], [0, -40], [-52, 22]].map(function (d) { return force('Fl\u00e8che', 80, 50, d[0], d[1], INK); }))]]);
    O.push(ecrit(0, 450, 'Le support'));
    rangee(O, 470, [['Sol', 0, 280, 110, [sol(30, 250, 60)]],
        ['Plan inclin\u00e9', 300, 280, 110, [planIncline([40, 92], [240, 92], 18.78, 52, '\u03b8', 112, 81)]],
        ['Fil', 600, 280, 110, [sol(60, 220, 14), seg(140, 14, 140, 66, INK, 2), bille(140, 84)]]]);
    O.push(ecrit(0, 640, 'Les forces courantes'));
    rangee(O, 660, [['Poids', 0, 170, 150, [bloc(85, 45), force('Poids', 85, 45, 0, 75, FORCES.P, 'P')]],
        ['Normale', 190, 170, 150, [sol(20, 150, 120), bloc(85, 95), force('Normale', 85, 95, 0, -75, FORCES.N, 'N')]],
        ['Frottement', 380, 170, 150, [sol(20, 150, 100), bloc(85, 75), force('Frottement', 85, 75, -60, 0, FORCES.f, 'f')]],
        ['Tension', 570, 170, 150, [sol(35, 135, 14), seg(85, 14, 85, 90, INK, 2), bille(85, 110), force('Tension', 85, 110, 0, -58, FORCES.T), mot(104, 62, 'T', 17, FORCES.T)]]]);
    O.push(ecrit(1000, 110, 'Un bloc immobile sur un plan inclin\u00e9'), schema('Bloc sur un plan inclin\u00e9', 1000, 150, blocSurLePlan()),
        ecrit(1000, 520, 'Trois forces s\'\u00e9quilibrent : le poids tire vers le bas, le plan repousse le bloc, le frottement le retient. Les longueurs sont justes pour un angle de 30\u00b0 : la normale vaut 87\u00a0% du poids, le frottement 50\u00a0%. Les trois fl\u00e8ches partent du centre du bloc, une simplification courante au tableau.', 15, 560));
    return O;
}

/* ===== 4. Génie mécanique : transmission (d'après la planche de génie mécanique) ===== */

function moyeu(cx, cy) { return disque(cx, cy, 4.5, { c: BLANC, b: INK, eb: 2 }); }
/** Un engrenage : le cercle de tête plein, et le cercle primitif (rayon r) en trait mixte, qui remplace les dents. */
function engrenage(cx, cy, r) {
    return G('Engrenage', decaler([disque(cx, cy, r + 5, { c: GRIS, b: INK, eb: 2, ro: 'Roue' }), disque(cx, cy, r, { c: 'none', b: INK, eb: 1.2, tb: [9, 3, 2, 3], ro: 'Cercle primitif' }), moyeu(cx, cy)], -cx, -cy), { x: cx, y: cy });
}
function poulie(cx, cy, r) {
    return G('Poulie', decaler([disque(cx, cy, r, { c: GRIS, b: INK, eb: 2, ro: 'Roue' }), disque(cx, cy, r - 5, { c: 'none', b: INK, eb: 1.2, ro: 'Gorge' }), moyeu(cx, cy)], -cx, -cy), { x: cx, y: cy });
}
/** La courroie droite : les deux tangentes extérieures aux deux poulies. */
function courroie(x1, y, r1, x2, r2) {
    var a = Math.asin((r1 - r2) / (x2 - x1)), s = Math.sin(a), c = Math.cos(a);
    return G('Courroie', [-1, 1].map(function (k) { return seg(x1 + r1 * s, y + k * r1 * c, x2 + r2 * s, y + k * r2 * c, INK, 3); }));
}
function bati(x1, x2, y) { return hachures('B\u00e2ti', x1, x2, y, 12, 8, 11); }
function pivot(x, y, h) {
    return G('Pivot', [plein(chemin([[x, y], [x - h * 0.6, y + h], [x + h * 0.6, y + h]], true), BLANC, { b: INK, eb: 2 }), bati(x - h * 0.6 - 10, x + h * 0.6 + 10, y + h), disque(x, y, 5, { c: BLANC, b: INK, eb: 2 })]);
}
/** La flèche courbe du sens de rotation : de l'angle a1 à a2 (degrés, 0 à droite ; a2 > a1 : sens horaire à l'écran). */
function tourne(cx, cy, r, a1, a2) {
    function p(a) { return [cx + r * Math.cos(a * RAD), cy + r * Math.sin(a * RAD)]; }
    var sens = a2 > a1 ? 1 : -1, fin = a2 - sens * (13 / r) / RAD, A = p(a1), B = p(fin), C = p(a2);
    var l = Math.hypot(C[0] - B[0], C[1] - B[1]), ux = (C[0] - B[0]) / l, uy = (C[1] - B[1]) / l;
    return G(sens > 0 ? 'Sens horaire' : 'Sens antihoraire', [
        trace('M' + n2(A[0]) + ' ' + n2(A[1]) + 'A' + r + ' ' + r + ' 0 ' + (Math.abs(fin - a1) > 180 ? 1 : 0) + ' ' + (sens > 0 ? 1 : 0) + ' ' + n2(B[0]) + ' ' + n2(B[1]), ROUGE, 3.5),
        plein(chemin([C, [B[0] - uy * 7, B[1] + ux * 7], [B[0] + uy * 7, B[1] - ux * 7]], true), ROUGE, { eb: 0 })]);
}
function pousse(x, y, dx, dy) { return fleche(x, y, x + dx, y + dy, ROUGE, 3.5, { nom: 'D\u00e9placement' }); }

function train() {
    var y = 150, r1 = 50, r2 = 100, x1 = 150, x2 = x1 + r1 + r2;
    return [engrenage(x1, y, r1), engrenage(x2, y, r2), tourne(x1, y, r1 + 22, 150, 250), tourne(x2, y, r2 + 22, 30, -40),
        mot(x1, y + 26, '20 dents'), mot(x2, y + 30, '40 dents'),
        mot(x1 - 20, y - r1 - 40, '2 tours', 15, ROUGE), mot(x2 + r2 + 52, y - 52, '1 tour', 15, ROUGE),
        mot(x1, y + r1 + 34, 'menante', 14), mot(x2, y + r2 + 26, 'men\u00e9e', 14)];
}

function genie() {
    var O = [ecrit(0, 40, 'G\u00e9nie m\u00e9canique : transmission', 34)];
    O.push(ecrit(0, 110, 'La roue'));
    rangee(O, 130, [['Engrenage', 0, 160, 110, [engrenage(80, 55, 36)]], ['Poulie', 180, 160, 110, [poulie(80, 55, 38)]]]);
    O.push(ecrit(0, 300, 'Le lien'));
    rangee(O, 320, [['Courroie', 0, 280, 110, [courroie(80, 55, 34, 205, 20), poulie(80, 55, 34), poulie(205, 55, 20)]],
        ['Contact', 300, 280, 110, [engrenage(105, 55, 34), engrenage(165, 55, 26)]]]);
    O.push(ecrit(0, 490, 'Le pivot'));
    rangee(O, 510, [['Pivot', 0, 160, 110, [pivot(80, 40, 44)]], ['B\u00e2ti', 180, 160, 110, [bati(30, 130, 55)]]]);
    O.push(ecrit(0, 680, 'La marque'));
    rangee(O, 700, [['Sens horaire', 0, 160, 110, [tourne(80, 55, 34, 200, 340)]], ['Sens antihoraire', 180, 160, 110, [tourne(80, 55, 34, 340, 200)]],
        ['D\u00e9placement', 360, 160, 110, [pousse(35, 55, 90, 0)]]]);
    O.push(ecrit(0, 870, 'Des m\u00e9canismes simples'));
    rangee(O, 890, [['Poulies et courroie', 0, 280, 150, [courroie(85, 80, 38, 205, 22), poulie(85, 80, 38), poulie(205, 80, 22), tourne(85, 80, 52, 215, 300), tourne(205, 80, 36, 215, 310)]],
        ['Deux engrenages', 300, 280, 150, [engrenage(105, 80, 40), engrenage(171, 80, 26), tourne(105, 80, 58, 200, 265), tourne(171, 80, 44, 340, 275)]],
        ['Levier', 600, 280, 150, [seg(40, 95, 240, 55, INK, 7, { nom: 'Barre' }), pivot(110, 81, 40), pousse(48, 40, 0, 38), pousse(232, 100, 0, -32)]]]);
    O.push(ecrit(1000, 110, 'Un train de deux engrenages'), schema('Train de deux engrenages', 1000, 150, train()),
        ecrit(1000, 500, 'La petite roue entra\u00eene la grande. Elles tournent en sens contraires, et la grande tourne deux fois moins vite. Le rapport est juste : 20 dents contre 40, donc deux tours de la petite roue pour un tour de la grande. Les deux cercles en trait mixte se touchent, c\'est l\u00e0 que les dents s\'engr\u00e8nent. On ne dessine pas les dents : le cercle en trait mixte les remplace, comme en dessin technique.', 15, 560));
    return O;
}

/* ===== 5. Biologie : circulation sanguine (d'après la planche de biologie) ===== */

var ROSE = '#f9dedb', CIEL = '#dde6f7';

function caseDuCoeur(x, y, w, h, fond) { return rect(x, y, w, h, { nom: 'Case', c: fond || GRIS, b: INK, eb: 2 }); }
function boite(cx, cy, w, h, nom, sous, fond, rayon, taille) {
    var L = [rect(cx - w / 2, cy - h / 2, w, h, { r: rayon || 16, c: fond || PALE, b: INK, eb: 2, ro: 'Bo\u00eete' }), mot(cx, sous ? cy - 9 : cy, nom, taille || 15)];
    if (sous) L.push(mot(cx, cy + (taille === 14 ? 10 : 11), sous, 12, DOUX, { g: 0 }));
    return G(nom, L);
}
function vaisseau(pts, c, e, nom) { return trace(chemin(pts), c, e || 9, { nom: nom || 'Vaisseau' }); }
/** La marque de sens : une pointe posée sur le vaisseau. */
function sens(x, y, ux, uy, c) {
    return plein(chemin([[x + ux * 11, y + uy * 11], [x - ux * 8 - uy * 11, y - uy * 8 + ux * 11], [x - ux * 8 + uy * 11, y - uy * 8 - ux * 11]], true), c, { nom: 'Sens', b: BLANC, eb: 1.5 });
}
function pastille(cx, cy, s, c, w) {
    w = w || 44;
    return G('\u00c9tiquette', [rect(cx - w / 2, cy - 12, w, 24, { r: 12, c: BLANC, b: c || INK, eb: 1.8 }), mot(cx, cy, s, 13, c || INK)]);
}
function effet(cx, cy, s) { return G('Effet', [disque(cx, cy, 15, { c: BLANC, b: INK, eb: 2 }), mot(cx, cy, s, 22)]); }
function fine(x, y, dx, dy, c, e) { return fleche(x, y, x + dx, y + dy, c || INK, e || 3); }
/** Le cœur en quatre cases, coin haut gauche en (x, y) : vu de face, son côté droit est à gauche du dessin. */
function coeur(x, y, w, h) {
    var f = Math.min(14, h * 0.3);
    return G('C\u0153ur', [caseDuCoeur(x, y, w, h, CIEL), caseDuCoeur(x + w, y, w, h, ROSE), caseDuCoeur(x, y + h, w, h, CIEL), caseDuCoeur(x + w, y + h, w, h, ROSE),
        mot(x + w * 0.3, y + h * 0.5, 'OD', f), mot(x + w * 1.7, y + h * 0.5, 'OG', f), mot(x + w * 0.3, y + h * 1.5, 'VD', f), mot(x + w * 1.7, y + h * 1.5, 'VG', f),
        fine(x + w * 0.74, y + h * 0.72, 0, h * 0.56, INK, 2.4), fine(x + w * 1.26, y + h * 0.72, 0, h * 0.56, INK, 2.4)]);
}

function doubleCirculation() {
    var pulmonaire = [[225, 293], [155, 293], [155, 56], [205, 56]];
    var gauche = function (x, y, t) { return mot(x, y, t, 13, INK, { g: 0, al: 'g' }); };
    return decaler([
        G('Veines caves', [vaisseau([[205, 452], [95, 452], [95, 235], [225, 235]], BLEU), sens(95, 345, 0, -1, BLEU), mot(84, 484, 'Veines caves', 14, BLEU)]),
        // Les deux vaisseaux bleus se croisent : un pont blanc les sépare.
        G('Art\u00e8re pulmonaire', [vaisseau(pulmonaire, BLANC, 19, 'Pont'), vaisseau(pulmonaire, BLEU), sens(155, 140, 0, -1, BLEU), mot(84, 24, 'Art\u00e8re pulmonaire', 14, BLEU)]),
        G('Veines pulmonaires', [vaisseau([[395, 56], [445, 56], [445, 235], [375, 235]], ROUGE), sens(445, 140, 0, 1, ROUGE), mot(516, 24, 'Veines pulmonaires', 14, ROUGE)]),
        G('Aorte', [vaisseau([[375, 293], [505, 293], [505, 452], [395, 452]], ROUGE), sens(505, 375, 0, 1, ROUGE), mot(516, 484, 'Aorte', 14, ROUGE)]),
        boite(300, 56, 190, 64, 'Poumons', 'le sang prend O\u2082 et laisse CO\u2082'),
        boite(300, 452, 190, 64, 'Organes', 'le sang laisse O\u2082 et prend CO\u2082'),
        coeur(225, 206, 75, 58), mot(300, 190, 'C\u0153ur'),
        G('L\u00e9gende', [vaisseau([[150, 522], [180, 522]], ROUGE), gauche(190, 522, 'riche en oxyg\u00e8ne'), vaisseau([[330, 522], [360, 522]], BLEU), gauche(370, 522, 'pauvre en oxyg\u00e8ne')])
    ], 0, 14);
}

function boucleDeLaPression() {
    return [boite(125, 50, 220, 60, 'La pression monte', 'dans les art\u00e8res'), boite(475, 50, 220, 60, 'Des capteurs le d\u00e9tectent', 'aorte et carotides'),
        boite(475, 236, 220, 60, 'Le bulbe rachidien r\u00e9agit', 'il commande le c\u0153ur'), boite(125, 236, 220, 60, 'Le c\u0153ur ralentit', 'les vaisseaux se rel\u00e2chent'),
        fine(243, 50, 114, 0), fine(475, 88, 0, 110), fine(357, 236, -114, 0), fine(125, 198, 0, -110, ROUGE),
        effet(125, 143, '\u2212'), mot(222, 143, 'la pression redescend', 13, ROUGE), mot(378, 143, 'r\u00e9troaction n\u00e9gative', 13, DOUX)];
}

function circulation() {
    var O = [ecrit(0, 40, 'Biologie : circulation sanguine', 34)];
    O.push(ecrit(0, 110, 'Les objets'));
    rangee(O, 130, [['Case', 0, 170, 90, [caseDuCoeur(50, 20, 70, 50)]], ['Bo\u00eete', 190, 170, 90, [boite(85, 45, 130, 50, 'Organe')]]]);
    O.push(ecrit(0, 280, 'Les liens'));
    rangee(O, 300, [['Vaisseau', 0, 170, 90, [vaisseau([[25, 45], [145, 45]], INK)]],
        ['\u00c9paisseur', 190, 170, 90, [vaisseau([[25, 28], [145, 28]], INK, 13), vaisseau([[25, 64], [145, 64]], INK, 4)]],
        ['Coude', 380, 170, 90, [vaisseau([[25, 66], [85, 66], [85, 24], [145, 24]], INK)]]]);
    O.push(ecrit(0, 450, 'Les marques'));
    rangee(O, 470, [['Sens', 0, 170, 90, [vaisseau([[25, 45], [145, 45]], INK), sens(88, 45, 1, 0, INK)]],
        ['Couleur', 190, 170, 90, [vaisseau([[25, 28], [145, 28]], ROUGE), vaisseau([[25, 64], [145, 64]], BLEU)]],
        ['\u00c9tiquette', 380, 170, 90, [pastille(55, 45, 'O\u2082'), pastille(115, 45, 'CO\u2082')]],
        ['Effet', 570, 170, 90, [effet(60, 45, '\u2212'), effet(110, 45, '+')]]]);
    O.push(ecrit(0, 620, 'Les assemblages courants'));
    rangee(O, 640, [['C\u0153ur', 0, 170, 130, [coeur(35, 15, 50, 50)]],
        ['Art\u00e8re', 190, 170, 130, [caseDuCoeur(20, 40, 50, 50, ROSE), vaisseau([[70, 65], [150, 65]], ROUGE), sens(112, 65, 1, 0, ROUGE)]],
        ['Veine', 380, 170, 130, [caseDuCoeur(100, 40, 50, 50, CIEL), vaisseau([[20, 65], [100, 65]], BLEU), sens(56, 65, 1, 0, BLEU)]],
        ['\u00c9change', 570, 170, 130, [vaisseau([[10, 40], [85, 40]], ROUGE), vaisseau([[85, 40], [160, 40]], BLEU), sens(30, 40, 1, 0, ROUGE), sens(146, 40, 1, 0, BLEU),
            boite(85, 40, 76, 40, 'Organe'), fine(68, 62, 0, 34, INK, 2.4), pastille(45, 112, 'O\u2082'), fine(102, 96, 0, -34, INK, 2.4), pastille(125, 112, 'CO\u2082')]]]);
    O.push(ecrit(0, 830, 'L\'\u00e9paisseur d\'un vaisseau dit combien de sang y passe. Le rouge : sang riche en oxyg\u00e8ne ; le bleu : sang pauvre en oxyg\u00e8ne.', 15, 760));
    O.push(ecrit(900, 110, 'La double circulation'), schema('Double circulation', 900, 130, doubleCirculation()),
        ecrit(900, 740, 'Le sang passe deux fois par le c\u0153ur : une fois pour aller aux poumons, une fois pour aller aux organes. Le c\u0153ur est vu de face : son c\u00f4t\u00e9 droit est \u00e0 gauche du dessin. L\'art\u00e8re pulmonaire est bleue, car une art\u00e8re est un vaisseau qui quitte le c\u0153ur, quelle que soit la couleur du sang. Les deux vaisseaux bleus se croisent sur le dessin : un petit pont blanc les s\u00e9pare.', 15, 600));
    O.push(ecrit(1600, 110, 'Une boucle de r\u00e9troaction'), schema('Boucle de r\u00e9troaction', 1600, 150, boucleDeLaPression()),
        ecrit(1600, 480, 'Quand la pression monte, le corps la fait redescendre. Le dernier lien revient au point de d\u00e9part et ferme la boucle. Le signe \u00ab \u2212 \u00bb dit que l\'effet corrige la cause. Avec un \u00ab + \u00bb, l\'effet l\'amplifierait.', 15, 600));
    return O;
}

/* ===== 6. Biologie : écosystème (d'après la planche d'écosystème) ===== */

var NIVEAUX = { prod: '#dcefd0', herb: '#fbeebf', carn: '#f8d9c4', deco: '#e6ddd2' };
var CHALEUR = ROUGE, SOLEIL = '#f6c83a';

function vivant(cx, cy, w, h, nom, niveau, sous) { return boite(cx, cy, w, h, nom, sous, niveau ? NIVEAUX[niveau] : PALE, 14, 14); }
function soleil(cx, cy, r) { return disque(cx, cy, r, { nom: 'Soleil', c: SOLEIL, b: INK, eb: 2 }); }
function mange(x1, y1, x2, y2, tirets) { return fleche(x1, y1, x2, y2, INK, 2.4, { nom: tirets ? 'Retour' : 'Est mang\u00e9 par', ti: tirets ? 1 : undefined }); }
/** Un flux d'énergie : une flèche pleine dont l'épaisseur dit la quantité (indicative, pas à l'échelle). */
function flux(x1, y1, x2, y2, e) {
    var l = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / l, uy = (y2 - y1) / l, t = Math.max(10, e * 1.1), d = Math.max(5, e * 0.5 + 5), bx = x2 - ux * t, by = y2 - uy * t, m = e / 2;
    return plein(chemin([[x1 - uy * m, y1 + ux * m], [bx - uy * m, by + ux * m], [bx - uy * d, by + ux * d], [x2, y2], [bx + uy * d, by - ux * d], [bx + uy * m, by - ux * m], [x1 + uy * m, y1 - ux * m]], true), ORANGE, { nom: 'Flux', eb: 0 });
}
function perte(x, y1, y2, ex, ey) { return G('Perte en chaleur', [fleche(x, y1, x, y2, CHALEUR, 2.4), mot(ex, ey, 'chaleur', 13, CHALEUR)]); }

function reseauAlimentaire() {
    var W = 150, H = 44, L = [];
    var E = { herbes: [190, 340, 'Herbes et graines', 'prod'], arbustes: [370, 340, 'Arbustes', 'prod'], feuilles: [550, 340, 'Feuilles des arbres', 'prod'],
        campagnol: [190, 215, 'Campagnol', 'herb'], lievre: [370, 215, 'Li\u00e8vre', 'herb'], chenille: [550, 215, 'Chenille', 'herb'],
        hibou: [190, 90, 'Hibou', 'carn'], renard: [370, 90, 'Renard', 'carn'], mesange: [550, 90, 'M\u00e9sange', 'carn'] };
    [['Carnivores', 90], ['Herbivores', 215], ['Producteurs', 340]].forEach(function (n) { L.push(mot(14, n[1], n[0], 12, DOUX, { al: 'g' })); });
    [['herbes', 'campagnol'], ['herbes', 'lievre'], ['arbustes', 'lievre'], ['arbustes', 'chenille'], ['feuilles', 'chenille'],
        ['campagnol', 'hibou'], ['campagnol', 'renard'], ['lievre', 'renard'], ['lievre', 'hibou'], ['chenille', 'mesange']].forEach(function (l) {
        var A = E[l[0]], B = E[l[1]], dx = (B[0] - A[0]) * 0.22;
        L.push(mange(A[0] + dx, A[1] - H / 2 - 3, B[0] - dx, B[1] + H / 2 + 5));
    });
    Object.keys(E).forEach(function (k) { L.push(vivant(E[k][0], E[k][1], W, H, E[k][2], E[k][3])); });
    // La boucle de la matière, en tirets : les restes vont aux décomposeurs, qui rendent les minéraux au sol.
    L.push(vivant(370, 440, 250, 48, 'D\u00e9composeurs', 'deco', 'champignons, bact\u00e9ries'),
        G('Restes de tous', [trace('M628 90L668 90L668 440L510 440', INK, 2.4, { tb: [7, 6] }), mange(510, 440, 500, 440), mot(588, 422, 'restes de tous', 12, DOUX)]),
        G('Min\u00e9raux', [mange(370, 414, 370, 368, true), mot(412, 392, 'min\u00e9raux', 12, DOUX)]));
    return L;
}

function fluxDEnergie() {
    var y = 130, L = [soleil(50, y, 30), mot(50, y + 48, 'Soleil', 13), flux(88, y, 156, y, 26), vivant(225, y, 126, 50, 'Producteurs', 'prod', 'plantes'),
        flux(294, y, 346, y, 10), vivant(415, y, 126, 50, 'Herbivores', 'herb', 'li\u00e8vre, chenille'), flux(484, y, 526, y, 3.2), vivant(592, y, 120, 50, 'Carnivores', 'carn', 'renard, hibou')];
    [225, 415, 592].forEach(function (x) { L.push(perte(x, y - 30, y - 76, x, y - 90)); });
    L.push(pastille(320, y + 48, '\u2248 10\u00a0%', ORANGE, 64), pastille(505, y + 48, '\u2248 10\u00a0%', ORANGE, 64));
    return L;
}

function ecosysteme() {
    var O = [ecrit(0, 40, 'Biologie : \u00e9cosyst\u00e8me', 34)];
    O.push(ecrit(0, 110, 'Les objets'));
    rangee(O, 130, [['Bo\u00eete', 0, 170, 90, [vivant(85, 45, 120, 44, 'Li\u00e8vre')]], ['Disque', 190, 170, 90, [soleil(85, 45, 26)]]]);
    O.push(ecrit(0, 280, 'Les liens'));
    rangee(O, 300, [['Fl\u00e8che', 0, 170, 90, [mange(25, 45, 145, 45)]], ['Flux', 190, 170, 90, [flux(25, 26, 145, 26, 18), flux(25, 66, 145, 66, 4)]], ['Retour', 380, 170, 90, [mange(25, 45, 145, 45, true)]]]);
    O.push(ecrit(0, 450, 'Les marques'));
    rangee(O, 470, [['Couleur', 0, 170, 90, [['prod', 28], ['herb', 66], ['carn', 104], ['deco', 142]].map(function (n) { return rect(n[1] - 15, 30, 30, 30, { r: 7, c: NIVEAUX[n[0]], b: INK, eb: 1.8 }); })],
        ['\u00c9tiquette', 190, 170, 90, [pastille(85, 45, '10\u00a0%', INK, 52)]],
        ['Perte', 380, 170, 90, [perte(70, 70, 24, 110, 46)]]]);
    O.push(ecrit(0, 620, 'Les assemblages courants'));
    rangee(O, 640, [['Producteur', 0, 280, 110, [soleil(50, 55, 24), flux(82, 55, 128, 55, 8), vivant(200, 55, 130, 44, 'Herbes', 'prod')]],
        ['Cha\u00eene', 300, 280, 110, [vivant(48, 55, 76, 40, 'Herbes', 'prod'), mange(90, 55, 108, 55), vivant(146, 55, 68, 40, 'Li\u00e8vre', 'herb'), mange(184, 55, 202, 55), vivant(240, 55, 68, 40, 'Renard', 'carn')]],
        ['Perte \u00e0 un niveau', 600, 280, 110, [flux(20, 68, 96, 68, 16), vivant(140, 68, 80, 44, 'Li\u00e8vre', 'herb'), flux(184, 68, 260, 68, 4), perte(140, 42, 8, 180, 20)]]]);
    O.push(ecrit(0, 810, 'La fl\u00e8che va de celui qui est mang\u00e9 vers celui qui mange : elle suit l\'\u00e9nergie. La couleur d\'une bo\u00eete dit son niveau dans le r\u00e9seau : producteur, herbivore, carnivore, d\u00e9composeur.', 15, 860));
    O.push(ecrit(1000, 110, 'Le r\u00e9seau alimentaire d\'une for\u00eat'), schema('R\u00e9seau alimentaire', 1000, 130, reseauAlimentaire()),
        ecrit(1000, 650, 'Chaque fl\u00e8che se lit \u00ab est mang\u00e9 par \u00bb. Un m\u00eame animal mange plusieurs choses : les cha\u00eenes se croisent et forment un r\u00e9seau. Les traits tiret\u00e9s ferment une boucle : les restes de tous les \u00eatres vivants vont aux d\u00e9composeurs, qui rendent les min\u00e9raux au sol, o\u00f9 les plantes les reprennent. La mati\u00e8re tourne en rond. L\'\u00e9nergie, elle, ne revient pas.', 15, 690));
    O.push(ecrit(1000, 830, 'Le flux d\'\u00e9nergie'), schema('Flux d\'\u00e9nergie', 1000, 840, fluxDEnergie()),
        ecrit(1000, 1100, '\u00c0 chaque niveau, la plus grande part de l\'\u00e9nergie sert \u00e0 vivre et part en chaleur. L\'\u00e9paisseur des fl\u00e8ches est indicative. La part transmise d\'un niveau \u00e0 l\'autre tourne autour de 10\u00a0%, avec de grands \u00e9carts selon les milieux. \u00c0 l\'\u00e9chelle, chaque fl\u00e8che serait dix fois plus mince que la pr\u00e9c\u00e9dente.', 15, 660));
    return O;
}

/* ===== la liste ===== */

var EXEMPLES = [
    { id: 'TX_cinema', nom: 'Cin\u00e9ma : plan de tournage', code: 'cin', objets: cinema, collection: ['cinema', 'Cin\u00e9ma'] },
    { id: 'TX_chimie', nom: 'Chimie : atomes et mol\u00e9cules', code: 'chi', objets: chimie, collection: ['chimie', 'Chimie'] },
    { id: 'TX_physique', nom: 'Physique : forces et plan inclin\u00e9', code: 'phy', objets: physique, collection: ['physique', 'Physique'] },
    { id: 'TX_genie', nom: 'G\u00e9nie m\u00e9canique : transmission', code: 'gen', objets: genie, collection: ['genie', 'G\u00e9nie m\u00e9canique'] },
    { id: 'TX_circulation', nom: 'Biologie : circulation sanguine', code: 'cir', objets: circulation, collection: ['biologie', 'Biologie'], court: 'circulation' },
    { id: 'TX_ecosysteme', nom: 'Biologie : \u00e9cosyst\u00e8me', code: 'eco', objets: ecosysteme, collection: ['biologie', 'Biologie'], court: '\u00e9cosyst\u00e8me' }
];

var _batis = {};

function _exemple(id) { return EXEMPLES.filter(function (e) { return e.id === id; })[0] || null; }

/** Un id d'exemple ? (Un modèle de l'enseignant commence par `TM_`.) */
function estExemple(id) { return !!_exemple(id); }

/** Les fiches des six exemples, dans leur ordre : la forme d'une fiche de modèle, de source `luciole`. */
function fiches() {
    return EXEMPLES.map(function (e) { return { id: e.id, nom: e.nom, fond: FOND, source: SOURCE, exemple: true }; });
}

/** Le contenu d'un exemple, en copie à manier ; null si l'id n'est pas celui d'un exemple. */
function contenu(id) {
    var e = _exemple(id);
    if (!e) return null;
    if (!_batis[id]) {
        prefixe = e.code + '-';
        compte = 0;
        _batis[id] = JSON.stringify({ version: 1, objets: e.objets() });
    }
    return JSON.parse(_batis[id]);
}

/* ----- les collections de la palette (lot E2-a) : tirées des MÊMES tableaux, une seule source ----- */

var TAILLE_D_INTERTITRE = 22;   // celle d'`ecrit` par défaut : l'intertitre d'une rangée de la collection
var _collections = null;

/**
 * Les catégories d'un tableau d'exemple, lues dans son contenu : un intertitre ouvre une catégorie, les signes qui le
 * suivent y entrent, un schéma (d'un bloc) va aux schémas. Un intertitre sans signe (celui d'un schéma) ne donne rien.
 */
function _categoriesDe(e) {
    var categories = [], schemas = [], courante = null;
    contenu(e.id).objets.forEach(function (o) {
        if (o.k === 'texte') {
            courante = o.fontSize === TAILLE_D_INTERTITRE ? { id: 'CF_' + o.id, nom: e.court ? o.text + ' (' + e.court + ')' : o.text, signes: [] } : courante;
            return;
        }
        if (o.k !== 'signe') return;
        if (o.bloc) { schemas.push(o); return; }
        if (!courante) return;
        if (courante.signes.length === 0) categories.push(courante);
        courante.signes.push(o);
    });
    return { categories: categories, schemas: schemas };
}

/**
 * Les collections fournies, dans l'ordre du menu : `[{ id, nom, categories: [{ id, nom, signes }], schemas }]`. Les
 * deux tableaux de biologie n'en font qu'une. Une copie à manier ; l'id d'un signe est celui qu'il a dans son tableau.
 */
function collections() {
    if (!_collections) {
        var liste = [];
        EXEMPLES.forEach(function (e) {
            var c = liste.filter(function (x) { return x.id === e.collection[0]; })[0];
            if (!c) liste.push(c = { id: e.collection[0], nom: e.collection[1], categories: [], schemas: [] });
            var lues = _categoriesDe(e);
            c.categories = c.categories.concat(lues.categories);
            c.schemas = c.schemas.concat(lues.schemas);
        });
        _collections = JSON.stringify(liste);
    }
    return JSON.parse(_collections);
}

window.TableauBlancExemples = {
    SOURCE: SOURCE,
    estExemple: estExemple,
    fiches: fiches,
    contenu: contenu,
    collections: collections
};

})();
