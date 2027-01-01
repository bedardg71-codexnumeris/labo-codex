/* ===============================
   MODULE TABLEAU-BLANC-SIGNES — le dessin d'un signe et sa géométrie (tableau blanc, lot E1, 31 déc. 2026)

   SEUL LECTEUR DES PIÈCES. Le tableau, la petite vue d'un modèle et l'exportation passent tous par le moteur
   (js/tableau-blanc-moteur.js), qui appelle `peindre` ; l'atelier (lot E2) y passera aussi.
   ⛔ Ne jamais redessiner une pièce ailleurs, ni convertir un signe en image ou en tampon.

   TROIS NIVEAUX (décidés le 27 déc. 2026) : une PIÈCE (forme, ligne, texte), un SIGNE (groupe de pièces), un SCHÉMA
   (disposition de signes). Sur le tableau, un signe et un schéma sont le même objet :
       { id, k: 'signe', nom, x, y, a, s, m, pieces: [...] }
   `x`, `y` : sa place en unités du tableau ; `a` : son angle en degrés ; `s` : sa taille (1 par défaut) ; `m` : son
   sens (-1 : retourné). Un SCHÉMA porte en plus `bloc: 1` : « Déverrouiller » libère ses pièces d'un niveau, chacune
   devenant un signe qui porte `b` (l'id du schéma) et `bn` (son nom) ; « Verrouiller » les réunit.
   LE DESSIN COMPLET EST DANS L'OBJET : retoucher un signe en bibliothèque ne change jamais ceux déjà posés.

   UNE PIÈCE : { id, t, x, y, a, s, m, … }, dans le repère de son parent (mêmes champs que le signe ; absents : 0, 0,
   0, 1, 1). `id` est stable. `nom` et `ro` (le rôle : ce que la pièce représente, pour changer sa couleur d'un coup,
   lot E2) sont libres. Les sortes (`t`) :
       groupe    pieces: [...]                              des pièces réunies, qui bougent ensemble
       rect      w, h, r (coins ronds)                      centré
       ellipse   w, h                                       centrée
       tri       w, h                                       pointe en haut
       dessin    d (chemin SVG : M L H V C Q A Z, absolus)  plein ; `tr: 1` : tracé seulement
       ligne     p: [x1, y1, x2, y2, mx, my]                (mx, my) : le point milieu, posé SUR la courbe ;
                 `ti: 1` tiretée, `fl: 1` flèche au bout, `mu` : un, deux ou trois traits parallèles
       trait     p: [x, y, x, y…]                           à la main, lissé
       texte     txt, z (taille)                            centré ; `g: 0` maigre, `al: 'g'` : commence en x = 0 ;
                 `fm` : la place de chaque caractère, n (ligne), b (indice) ou h (exposant)
       faisceau  o (demi-ouverture, degrés), l (longueur)   deux lignes depuis l'origine (cadrage, lumière)
       angle     v (degrés)                                 deux côtés, un arc et sa mesure
       porte     w, o (ouverture)        fenetre  w        mur  w        corps        tete  co (coiffe)
       image     w, h, src (lot E2-d)                       une image d'UN SEUL BLOC, centrée : un emoji figé en PNG à la
                 saisie, ou une image SVG nettoyée à l'entrée. `src` est une adresse `data:` ; elle se peint
                 comme une image (rien ne s'y exécute), jamais décomposée, ses couleurs ne changent pas.
                 Le décodage et le nettoyage : js/tableau-blanc-pieces-images.js.
       Un `dessin` qui porte `pts` est un CONTOUR À POINTS (lot E2-d, js/tableau-blanc-contour.js) : `pts` garde ses
       points pour la retouche, `d` en est le tracé.
   Les couleurs : `c` (le plein d'une forme, le tracé d'une ligne ; 'none' : sans plein), `b` et `eb` (la couleur et
   l'épaisseur du bord d'une forme pleine ; `eb: 0` : sans bord), `tb` (les tirets du bord), `e` (l'épaisseur d'un tracé).
   LES RÉGLAGES ET L'ACCROCHAGE (lot E2-b ; js/tableau-blanc-reglages.js les lit, ce module les GARDE) :
       `pg`             la poignée que porte la pièce : 'pivoter' ou 'etirer' (« ouvrir » tient à la sorte de la pièce)
       `acc`, `ap`      l'id de l'objet sur lequel celui-ci est accroché, et sa pose dans le repère de ce support :
                        [x, y, angle, sens]
       `ac1`, `ac2`, `ab`   pour une ligne : l'id du support de chaque bout, et les deux points [x1, y1, x2, y2], chacun
                        dans le repère de son support
   Ces champs désignent un VOISIN : une pièce du même groupe, ou, pour un signe, un autre objet du tableau. Ils
   passent du signe à la pièce et de la pièce au signe (grouper, dégrouper, verrouiller, déverrouiller).
   LES ÉTAPES (lot E2-c ; js/tableau-blanc-etapes.js les conduit) : un schéma qui porte `etapes` (leur nombre) et `et`
   (celle qui est montrée, comptée de 0) a des pièces qui portent `ne`, une NOTE par étape : la place, les réglages,
   l'accrochage et la présence (`cache: 1` : absente) de la pièce à cette étape. Les champs de la pièce sont ceux de
   l'étape montrée ; couleur, texte et nom sont communs à toutes. `op` (0 à 1) n'existe que le temps d'un glissement
   entre deux étapes : il n'est jamais écrit. Une pièce d'une sorte inconnue est gardée telle quelle et n'est pas dessinée.

   Module PUR sauf `peindre` (un contexte de canevas) et la mesure d'un texte (un canevas hors écran quand il y en a un).
   Banc : tests/unit/tableau-blanc-signes.test.js.
   =============================== */

(function () {
'use strict';

var RAD = Math.PI / 180;
var NOIR = '#1d1d1f';
var BORD = 1.6;                 // l'épaisseur du bord d'une forme pleine, sans `eb`
var POLICE = 'Luciole, Verdana, sans-serif';
var PETIT = 0.66;               // la taille d'un indice ou d'un exposant, en part de celle du texte
var DECALAGE = { n: 0, b: 0.2, h: -0.36 };
var SORTES = ['groupe', 'rect', 'ellipse', 'tri', 'dessin', 'ligne', 'trait', 'texte', 'faisceau', 'angle', 'porte', 'fenetre', 'mur', 'corps', 'tete', 'image'];
var NOMS = { image: 'Image', rect: 'Rectangle', ellipse: 'Ovale', tri: 'Triangle', dessin: 'Dessin', trait: 'Trait', ligne: 'Ligne', texte: 'Texte', faisceau: 'Faisceau', angle: 'Angle', porte: 'Porte', fenetre: 'Fen\u00eatre', mur: 'Mur', corps: '\u00c9paules', tete: 'T\u00eate', groupe: 'Signe' };

// Ce qu'un fichier reçu peut porter (js/tableau-blanc-partage.js) : au-delà, il est refusé.
var LIMITES = { pieces: 3000, profondeur: 8, nombre: 1e6, chemin: 6000, texte: 300, points: 6000, etapes: 60, source: 280000 };
// La seule adresse qu'une image peut porter : des données, PNG ou SVG, dans l'objet même. Jamais un lien.
var MOTIF_SOURCE = /^data:image\/(png|svg\+xml);base64,[A-Za-z0-9+/]+={0,2}$/;
var MOTIF_CHEMIN = /^[MLHVCQAZ0-9eE .,\-]*$/;
var MOTIF_COULEUR = /^(none|transparent|#[0-9a-fA-F]{3,8})$/;

var TETE = 'M20 -20A36 24 0 1 0 20 20C13 18 9 13 12 10C15 6 22 6 22 0C22 -6 15 -6 12 -10C9 -13 13 -18 20 -20Z';
var COIFFE = 'M19 -20C6 -31 -38 -30 -38 0C-38 30 6 31 19 20Q12 0 19 -20Z';
var PEAU = '#f3d3cf';

function n1(v) { return Math.round(v * 10) / 10; }
function norme(a) { return ((a + 180) % 360 + 360) % 360 - 180; }
function nombre(v, defaut) { return typeof v === 'number' && isFinite(v) ? v : defaut; }

/** Une liste de pièces, quoi qu'on ait reçu. */
function piecesDe(o) { return o && Array.isArray(o.pieces) ? o.pieces.filter(function (p) { return !!p && typeof p === 'object'; }) : []; }

/* ----- les matrices : [a, b, c, d, e, f], x' = a·x + c·y + e ----- */

function matrice(o) {
    var s = nombre(o.s, 1) || 1, m = o.m === -1 ? -1 : 1, a = nombre(o.a, 0) * RAD;
    var c = Math.cos(a), d = Math.sin(a);
    return [c * s * m, d * s * m, -d * s, c * s, nombre(o.x, 0), nombre(o.y, 0)];
}
function produit(A, B) {
    return [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3],
        A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]];
}
function applique(M, x, y) { return [M[0] * x + M[2] * y + M[4], M[1] * x + M[3] * y + M[5]]; }
function inverse(M) {
    var d = M[0] * M[3] - M[1] * M[2] || 1e-9;
    return [M[3] / d, -M[1] / d, -M[2] / d, M[0] / d, (M[2] * M[5] - M[3] * M[4]) / d, (M[1] * M[4] - M[0] * M[5]) / d];
}

function polaire(r, a) { return [r * Math.cos(a * RAD), -r * Math.sin(a * RAD)]; }

/* ----- le texte : ses morceaux (ligne, indice, exposant) et sa largeur ----- */

var PETITS = {};
'\u2080\u2081\u2082\u2083\u2084\u2085\u2086\u2087\u2088\u2089\u208a\u208b'.split('').forEach(function (c, i) { PETITS[c] = ['0123456789+\u2212'.charAt(i), 'b']; });
'\u2070\u00b9\u00b2\u00b3\u2074\u2075\u2076\u2077\u2078\u2079\u207a\u207b'.split('').forEach(function (c, i) { PETITS[c] = ['0123456789+\u2212'.charAt(i), 'h']; });

/** Les morceaux d'un texte : `[{ k: 'n' | 'b' | 'h', t }]`. Les petits chiffres d'Unicode se dessinent comme les nôtres. */
function morceaux(p) {
    var L = [], t = String(p.txt === undefined ? '' : p.txt), f = typeof p.fm === 'string' ? p.fm : '';
    for (var i = 0; i < t.length; i++) {
        var u = PETITS[t.charAt(i)], c = u ? u[0] : t.charAt(i), k = u ? u[1] : (f.charAt(i) === 'b' || f.charAt(i) === 'h' ? f.charAt(i) : 'n');
        var d = L[L.length - 1];
        if (d && d.k === k) d.t += c; else L.push({ k: k, t: c });
    }
    return L;
}

var ctxMesure = null;
function contexteDeMesure() {
    if (ctxMesure === null) {
        try { ctxMesure = typeof document !== 'undefined' ? document.createElement('canvas').getContext('2d') : false; }
        catch (e) { ctxMesure = false; }
    }
    return ctxMesure || null;
}

function policeDe(p, taille) { return (p.g === 0 ? '400 ' : '700 ') + taille + 'px ' + POLICE; }

/** La largeur d'un texte ; sans canevas (les bancs purs), une estimation : 0,6 de la taille par caractère. */
function largeurDuTexte(p) {
    var z = nombre(p.z, 16), ctx = contexteDeMesure();
    return morceaux(p).reduce(function (somme, m) {
        var taille = m.k === 'n' ? z : z * PETIT;
        if (!ctx) return somme + m.t.length * taille * 0.6;
        ctx.font = policeDe(p, taille);
        return somme + ctx.measureText(m.t).width;
    }, 0);
}

/* ----- un chemin SVG : ses points, pour sa boîte (les seules commandes admises : M L H V C Q A Z, absolues) ----- */

var _pointsDesChemins = {};

function _nombresDe(texte) { return (texte.match(/-?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g) || []).map(Number); }

/** Les points d'un arc d'ellipse SVG, de (x1, y1) à (x2, y2) : sa fin et douze points en chemin. */
function _pointsDeLArc(x1, y1, rx, ry, phi, grand, sens, x2, y2) {
    rx = Math.abs(rx); ry = Math.abs(ry);
    if (!rx || !ry) return [x2, y2];
    var cp = Math.cos(phi * RAD), sp = Math.sin(phi * RAD);
    var dx = (x1 - x2) / 2, dy = (y1 - y2) / 2;
    var xp = cp * dx + sp * dy, yp = -sp * dx + cp * dy;
    var l = xp * xp / (rx * rx) + yp * yp / (ry * ry);
    if (l > 1) { rx *= Math.sqrt(l); ry *= Math.sqrt(l); }
    var num = rx * rx * ry * ry - rx * rx * yp * yp - ry * ry * xp * xp, den = rx * rx * yp * yp + ry * ry * xp * xp;
    var k = (grand === sens ? -1 : 1) * Math.sqrt(Math.max(0, num / (den || 1)));
    var cxp = k * rx * yp / ry, cyp = -k * ry * xp / rx;
    var cx = cp * cxp - sp * cyp + (x1 + x2) / 2, cy = sp * cxp + cp * cyp + (y1 + y2) / 2;
    var t1 = Math.atan2((yp - cyp) / ry, (xp - cxp) / rx), t2 = Math.atan2((-yp - cyp) / ry, (-xp - cxp) / rx);
    var dt = t2 - t1;
    if (sens && dt < 0) dt += 2 * Math.PI;
    if (!sens && dt > 0) dt -= 2 * Math.PI;
    var pts = [];
    for (var i = 1; i <= 12; i++) {
        var t = t1 + dt * i / 12, ex = rx * Math.cos(t), ey = ry * Math.sin(t);
        pts.push(cx + cp * ex - sp * ey, cy + sp * ex + cp * ey);
    }
    return pts;
}

/** Les points par où passe un chemin (ceux de contrôle compris : la boîte est alors un peu large, jamais trop petite). */
function pointsDuChemin(d) {
    d = String(d || '');
    if (_pointsDesChemins[d]) return _pointsDesChemins[d];
    var pts = [], x = 0, y = 0, i;
    (d.match(/[MLHVCQAZ][^MLHVCQAZ]*/g) || []).forEach(function (morceau) {
        var c = morceau.charAt(0), n = _nombresDe(morceau.slice(1));
        if (c === 'H') { for (i = 0; i < n.length; i++) { x = n[i]; pts.push(x, y); } return; }
        if (c === 'V') { for (i = 0; i < n.length; i++) { y = n[i]; pts.push(x, y); } return; }
        if (c === 'A') {
            for (i = 0; i + 6 < n.length; i += 7) {
                _pointsDeLArc(x, y, n[i], n[i + 1], n[i + 2], n[i + 3] ? 1 : 0, n[i + 4] ? 1 : 0, n[i + 5], n[i + 6]).forEach(function (v) { pts.push(v); });
                x = n[i + 5]; y = n[i + 6];
            }
            return;
        }
        if (c === 'Z') return;
        for (i = 0; i + 1 < n.length; i += 2) { x = n[i]; y = n[i + 1]; pts.push(x, y); }
    });
    _pointsDesChemins[d] = pts;
    return pts;
}

function _boiteDesPoints(pts, marge) {
    if (pts.length < 2) return null;
    var x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    for (var i = 0; i + 1 < pts.length; i += 2) {
        if (pts[i] < x1) x1 = pts[i];
        if (pts[i] > x2) x2 = pts[i];
        if (pts[i + 1] < y1) y1 = pts[i + 1];
        if (pts[i + 1] > y2) y2 = pts[i + 1];
    }
    return [x1 - marge, y1 - marge, x2 + marge, y2 + marge];
}

/* ----- la ligne : son tracé et sa pointe ----- */

function geometrieDeLaLigne(p) {
    var q = p.p, a = q[0], b = q[1], c = q[2], d = q[3];
    var mx = nombre(q[4], (a + c) / 2), my = nombre(q[5], (b + d) / 2);
    var cx = 2 * mx - (a + c) / 2, cy = 2 * my - (b + d) / 2;
    var e = nombre(p.e, 2);
    var L = Math.hypot(c - cx, d - cy) || 1, u = (c - cx) / L, v = (d - cy) / L, g = p.fl ? 8 + e * 2.4 : 0;
    return { a: a, b: b, c: c, d: d, cx: cx, cy: cy, u: u, v: v, g: g, e: e, finX: c - u * g * 0.8, finY: d - v * g * 0.8 };
}

function estLigne(p) { return Array.isArray(p.p) && p.p.length >= 4 && p.p.slice(0, 4).every(function (v) { return typeof v === 'number' && isFinite(v); }); }

/* ----- la boîte d'une pièce, dans SON repère : [x1, y1, x2, y2], ou null si elle ne dessine rien -----
   `avecHors` : compter aussi ce qui déborde du signe sans en faire le cadre (un faisceau). */

var _boites = typeof WeakMap === 'function' ? new WeakMap() : null;

function _bordDe(p) { return p.eb === 0 ? 0 : nombre(p.eb, BORD) / 2; }

function _boiteCentree(p, marge) {
    var w = Math.abs(nombre(p.w, 0)) / 2, h = Math.abs(nombre(p.h, 0)) / 2;
    return [-w - marge, -h - marge, w + marge, h + marge];
}

function _boiteDuGroupe(p, avecHors) {
    var x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    piecesDe(p).forEach(function (k) {
        if (k.cache) return;
        var b = boiteDeLaPiece(k, avecHors);
        if (!b) return;
        var M = matrice(k);
        [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]].forEach(function (q) {
            var r = applique(M, q[0], q[1]);
            if (r[0] < x1) x1 = r[0];
            if (r[0] > x2) x2 = r[0];
            if (r[1] < y1) y1 = r[1];
            if (r[1] > y2) y2 = r[1];
        });
    });
    return x1 === Infinity ? null : [x1, y1, x2, y2];
}

/** La boîte de chaque sorte de pièce, dans SON repère. Une sorte absente d'ici n'a pas de boîte. */
var BOITES = {
    groupe: function (p, avecHors) { return _boiteDuGroupe(p, avecHors); },
    rect: function (p) { return _boiteCentree(p, _bordDe(p)); },
    ellipse: function (p) { return _boiteCentree(p, _bordDe(p)); },
    tri: function (p) { return _boiteCentree(p, _bordDe(p)); },
    dessin: function (p) { return _boiteDesPoints(pointsDuChemin(p.d), p.tr ? nombre(p.e, 2) / 2 : _bordDe(p)); },
    trait: function (p) { return Array.isArray(p.p) ? _boiteDesPoints(p.p, nombre(p.e, 2) / 2) : null; },
    ligne: function (p) {
        if (!estLigne(p)) return null;
        var g = geometrieDeLaLigne(p);
        return _boiteDesPoints([g.a, g.b, g.c, g.d, nombre(p.p[4], g.a), nombre(p.p[5], g.b)], Math.max(g.e * (Math.min(3, Math.max(1, Math.round(p.mu) || 1)) * 1.3), g.g * 0.6));
    },
    texte: function (p) {
        var t = nombre(p.z, 16), w = largeurDuTexte(p);
        return p.al === 'g' ? [-4, -t * 0.62, w + 4, t * 0.72] : [-w / 2 - 4, -t * 0.62, w / 2 + 4, t * 0.72];
    },
    faisceau: function (p, avecHors) {
        if (!avecHors) return null;
        var q = polaire(nombre(p.l, 100), nombre(p.o, 20));
        return _boiteDesPoints([0, 0, q[0], q[1], q[0], -q[1]], nombre(p.e, 2) / 2);
    },
    angle: function (p) {
        var q = polaire(80, nombre(p.v, 60));
        return _boiteDesPoints([80, 0, 0, 0, q[0], q[1]], 12);
    },
    porte: function (p) {
        var w = nombre(p.w, 90), q = polaire(w, nombre(p.o, 55));
        return _boiteDesPoints([-w / 2 - 26, -16, w / 2 + 26, 16, -w / 2 + q[0], q[1]], 2);
    },
    fenetre: function (p) { var w = nombre(p.w, 200); return [-w / 2 - 14, -18, w / 2 + 14, 18]; },
    mur: function (p) { var w = nombre(p.w, 220); return [-w / 2, -18, w / 2, 18]; },
    corps: function () { return [-18, -63, 29, 63]; },
    tete: function () { return [-39, -32, 43, 32]; },
    image: function (p) { return _boiteCentree(p, 0); }
};

function _calculerLaBoite(p, avecHors) {
    // Une sorte inconnue : gardée, pas dessinée.
    return SORTES.indexOf(p.t) === -1 ? null : BOITES[p.t](p, avecHors);
}

function boiteDeLaPiece(p, avecHors) {
    var gardees = _boites ? _boites.get(p) : null;
    var laquelle = avecHors ? 'avec' : 'sans';
    if (gardees && gardees[laquelle] !== undefined) return gardees[laquelle];
    var b = _calculerLaBoite(p, !!avecHors);
    if (_boites) { gardees = gardees || {}; gardees[laquelle] = b; _boites.set(p, gardees); }
    return b;
}

/**
 * Le cadre d'un signe dans SON repère : ce qui se prend, ce que la sélection entoure. Un schéma compte tout ; un
 * signe ne compte pas ce qui en déborde (le faisceau d'une caméra), sauf s'il n'a que cela.
 */
function cadre(signe) {
    var g = { t: 'groupe', pieces: signe.pieces };
    var gardee = _boites ? _boites.get(signe) : null;
    if (gardee && gardee.cadre) return gardee.cadre;
    var b = (signe.bloc ? null : _boiteDuGroupe(g, false)) || _boiteDuGroupe(g, true) || [-10, -10, 10, 10];
    // Un schéma à étapes : son cadre les contient toutes, pour ne pas changer quand on passe de l'une à l'autre.
    for (var j = 0, n = nombreDEtapes(signe); j < n; j++) {
        if (j === signe.et) continue;
        var autre = _boiteDuGroupe({ t: 'groupe', pieces: aLEtape(signe, j).pieces }, true);
        if (autre) b = [Math.min(b[0], autre[0]), Math.min(b[1], autre[1]), Math.max(b[2], autre[2]), Math.max(b[3], autre[3])];
    }
    if (_boites) _boites.set(signe, { cadre: b });
    return b;
}

/** Les quatre coins du cadre d'un signe, sur le tableau. */
function coins(signe) {
    var b = cadre(signe), M = matrice(signe);
    return [applique(M, b[0], b[1]), applique(M, b[2], b[1]), applique(M, b[2], b[3]), applique(M, b[0], b[3])];
}

/** La boîte droite d'un signe sur le tableau : `[x1, y1, x2, y2]`. */
function boite(signe) {
    var q = coins(signe);
    return [Math.min(q[0][0], q[1][0], q[2][0], q[3][0]), Math.min(q[0][1], q[1][1], q[2][1], q[3][1]),
        Math.max(q[0][0], q[1][0], q[2][0], q[3][0]), Math.max(q[0][1], q[1][1], q[2][1], q[3][1])];
}

/** Le milieu du cadre d'un signe, sur le tableau : c'est autour de lui qu'il tourne. */
function centre(signe) {
    var b = cadre(signe);
    return applique(matrice(signe), (b[0] + b[2]) / 2, (b[1] + b[3]) / 2);
}

/** Le point du tableau est-il dans le cadre du signe (tout son cadre le prend), à `tolerance` près ? */
function touche(signe, x, y, tolerance) {
    if (signe.cache) return false;   // absent de l'étape montrée
    var b = cadre(signe), p = applique(inverse(matrice(signe)), x, y);
    var t = (tolerance || 0) / Math.abs(nombre(signe.s, 1) || 1);
    return p[0] >= b[0] - t && p[0] <= b[2] + t && p[1] >= b[1] - t && p[1] <= b[3] + t;
}

/* ----- changer un signe : toujours une COPIE ----- */

function copie(o) { return JSON.parse(JSON.stringify(o)); }

/** Le signe passé par `f(x, y) → [x, y]` (une translation, ou un agrandissement de facteur `facteur`). */
function transforme(signe, f, facteur) {
    var c = copie(signe), q = f(nombre(signe.x, 0), nombre(signe.y, 0));
    c.x = n1(q[0]); c.y = n1(q[1]);
    if (facteur > 0 && facteur !== 1) c.s = Math.max(0.02, Math.round(nombre(signe.s, 1) * facteur * 1000) / 1000);
    return c;
}

/** Le signe tourné de `degres` autour du milieu de son cadre. */
function tourne(signe, degres) {
    var c = copie(signe), o = centre(signe), r = degres * RAD;
    var dx = nombre(signe.x, 0) - o[0], dy = nombre(signe.y, 0) - o[1];
    c.x = n1(o[0] + dx * Math.cos(r) - dy * Math.sin(r));
    c.y = n1(o[1] + dx * Math.sin(r) + dy * Math.cos(r));
    c.a = n1(norme(nombre(signe.a, 0) + degres));
    return c;
}

/** Une copie dont le signe ET chacune de ses pièces ont un id neuf (dupliquer : deux pièces n'ont jamais le même). */
function avecIdsNeufs(signe, idNeuf) {
    var c = copie(signe);
    c.id = idNeuf();
    (function renommer(o) {
        var neufs = {}, P = piecesDe(o);
        P.forEach(function (p) { var ancien = p.id; p.id = idNeuf(); neufs[ancien] = p.id; renommer(p); });
        // Ce qui est accroché à une pièce voisine suit le nouvel id de cette voisine.
        P.forEach(function (p) {
            [p].concat(Array.isArray(p.ne) ? p.ne : []).forEach(function (q) {
                ['acc', 'ac1', 'ac2'].forEach(function (champ) { if (q && typeof q[champ] === 'string' && neufs[q[champ]]) q[champ] = neufs[q[champ]]; });
            });
        });
    })(c);
    return c;
}

/* ----- les étapes : ce qu'une pièce a de propre à chacune (lot E2-c) ----- */

var NOMBRES_PAR_ETAPE = ['x', 'y', 'a', 's', 'm', 'w', 'h', 'o', 'l', 'v'];
var LISTES_PAR_ETAPE = ['p', 'ap', 'ab'];
var LIENS_PAR_ETAPE = ['acc', 'ac1', 'ac2'];

/** La note d'une pièce (ou d'un signe) : ce qu'elle a de propre à l'étape montrée. */
function note(o) {
    var r = {};
    NOMBRES_PAR_ETAPE.forEach(function (k) { if (typeof o[k] === 'number') r[k] = o[k]; });
    LISTES_PAR_ETAPE.forEach(function (k) { if (Array.isArray(o[k])) r[k] = o[k].slice(); });
    LIENS_PAR_ETAPE.forEach(function (k) { if (typeof o[k] === 'string') r[k] = o[k]; });
    if (o.cache) r.cache = 1;
    return r;
}

/** ⚠ Change `o` : il prend ce que la note dit. Ce qu'elle ne dit pas d'un accrochage ou d'une absence est retiré. */
function mettre(o, r) {
    if (!r || typeof r !== 'object') return o;
    NOMBRES_PAR_ETAPE.forEach(function (k) { if (typeof r[k] === 'number') o[k] = r[k]; });
    if (Array.isArray(r.p)) o.p = r.p.slice();
    ['ap', 'ab'].forEach(function (k) { if (Array.isArray(r[k])) o[k] = r[k].slice(); else delete o[k]; });
    LIENS_PAR_ETAPE.forEach(function (k) { if (typeof r[k] === 'string') o[k] = r[k]; else delete o[k]; });
    if (r.cache) o.cache = 1; else delete o.cache;
    return o;
}

/** Le nombre d'étapes d'un schéma ; 0 s'il n'en a pas. */
function nombreDEtapes(signe) {
    var n = signe ? signe.etapes : 0;
    return typeof n === 'number' && n >= 2 && n <= LIMITES.etapes && Math.floor(n) === n ? n : 0;
}

function _piecesALEtape(o, j) {
    piecesDe(o).forEach(function (p) {
        if (Array.isArray(p.ne) && p.ne[j]) mettre(p, p.ne[j]);
        _piecesALEtape(p, j);
    });
}

/** Le schéma montré à son étape `j` : une COPIE (lui-même s'il n'a pas cette étape). */
function aLEtape(signe, j) {
    if (!(j >= 0 && j < nombreDEtapes(signe))) return signe;
    var c = copie(signe);
    _piecesALEtape(c, j);
    c.et = j;
    return c;
}

/** ⚠ Change `o` : plus aucune étape, ni en lui ni dans ses pièces ; une pièce absente de l'étape montrée est retirée. */
function sansEtapes(o) {
    delete o.etapes; delete o.et; delete o.ne; delete o.se; delete o.op;
    if (Array.isArray(o.pieces)) {
        o.pieces = o.pieces.filter(function (p) { return !(p && p.cache); });
        piecesDe(o).forEach(sansEtapes);
    }
    return o;
}

/* ----- l'accrochage voyage avec l'objet : du signe à la pièce, de la pièce au signe (lot E2-b) ----- */

var ACCROCHE = ['acc', 'ap', 'ac1', 'ac2', 'ab'];

/** Les champs d'accrochage de `o`, copiés ; avec `pg` si `avecPoignee`. Un objet vide s'il n'en porte pas. */
function accrocheDe(o, avecPoignee) {
    var r = {};
    ACCROCHE.concat(avecPoignee ? ['pg'] : []).forEach(function (champ) { if (o[champ] !== undefined) r[champ] = copie(o[champ]); });
    return r;
}

function sansAccroche(o) {
    ACCROCHE.forEach(function (champ) { delete o[champ]; });
    return o;
}

function nomDe(p) { return String(p.nom || NOMS[p.t] || NOMS.groupe); }

function _estNeutre(o) { return !nombre(o.x, 0) && !nombre(o.y, 0) && !nombre(o.a, 0) && nombre(o.s, 1) === 1 && o.m !== -1; }

/**
 * « Déverrouiller » : les pièces d'un schéma, libérées d'UN niveau. Chacune devient un signe à sa place sur le
 * tableau, qui garde l'id de la pièce et porte `b` et `bn` : de quel schéma il vient, pour « Verrouiller ».
 * @returns {Array} les signes, dans l'ordre des pièces
 */
function liberer(schema) {
    var M = matrice(schema), sens = schema.m === -1 ? -1 : 1, taille = nombre(schema.s, 1) || 1;
    // Un schéma à étapes se fige à celle qui est montrée : ce qui en est absent ne vient pas (lot E2-c).
    if (nombreDEtapes(schema)) schema = sansEtapes(copie(schema));
    return piecesDe(schema).map(function (k) {
        var q = applique(M, nombre(k.x, 0), nombre(k.y, 0));
        var o = { id: k.id, k: 'signe', nom: nomDe(k), x: n1(q[0]), y: n1(q[1]),
            a: n1(norme(nombre(schema.a, 0) + sens * nombre(k.a, 0))), s: taille * (nombre(k.s, 1) || 1), m: sens * (k.m === -1 ? -1 : 1) };
        // L'accrochage passe au signe ; la poignée d'un groupe aussi (celle d'une pièce simple reste sur la pièce).
        Object.assign(o, accrocheDe(k, k.t === 'groupe'));
        if (k.t === 'groupe') o.pieces = copie(piecesDe(k));
        else o.pieces = [sansAccroche(Object.assign(copie(k), { id: k.id + '.1', x: 0, y: 0, a: 0, s: 1, m: 1 }))];
        o.b = schema.id;
        o.bn = String(schema.nom || '');
        return o;
    });
}

/**
 * « Verrouiller » : les signes libérés d'un même schéma, réunis en un schéma qui reprend son id et son nom. Sa place
 * est le milieu de leurs boîtes ; chacun y redevient une pièce, à la place qu'il a maintenant.
 * @param {Array} signes - ceux qui portent le même `b`
 * @returns {Object|null}
 */
function reunir(signes) {
    if (!signes.length) return null;
    var x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    signes.forEach(function (o) {
        var b = boite(o);
        x1 = Math.min(x1, b[0]); y1 = Math.min(y1, b[1]); x2 = Math.max(x2, b[2]); y2 = Math.max(y2, b[3]);
    });
    var cx = n1((x1 + x2) / 2), cy = n1((y1 + y2) / 2);
    return { id: signes[0].b, k: 'signe', bloc: 1, nom: String(signes[0].bn || ''), x: cx, y: cy, a: 0, s: 1, m: 1,
        pieces: signes.map(function (o) {
            var place = { x: n1(nombre(o.x, 0) - cx), y: n1(nombre(o.y, 0) - cy), a: nombre(o.a, 0), s: nombre(o.s, 1) || 1, m: o.m === -1 ? -1 : 1 };
            var seule = piecesDe(o);
            // Une pièce libérée seule (enveloppée par `liberer`, qui lui a donné l'id « <signe>.1 ») redevient cette pièce,
            // sans un groupe de plus à chaque aller-retour. Un signe d'une seule pièce, lui, reste un signe : il a un nom.
            if (seule.length === 1 && seule[0].id === o.id + '.1' && seule[0].t !== 'groupe' && _estNeutre(seule[0])) return Object.assign(copie(seule[0]), { id: o.id }, place, accrocheDe(o, false));
            return Object.assign({ id: o.id, t: 'groupe', nom: String(o.nom || '') }, place, accrocheDe(o, true), { pieces: copie(seule) });
        }) };
}

/* ----- ce qu'un fichier reçu doit respecter ----- */

var NOMBRES_D_UNE_PIECE = ['x', 'y', 'a', 's', 'm', 'w', 'h', 'r', 'e', 'eb', 'z', 'o', 'l', 'v', 'mu'];

function _refusDesNombres(o, noms) {
    for (var i = 0; i < noms.length; i++) {
        var v = o[noms[i]];
        if (v === undefined) continue;
        if (typeof v !== 'number') return 'nombre attendu (' + noms[i] + ')';   // sa borne : `_refusDesChamps`
    }
    if (o.s !== undefined && !(o.s > 0)) return 'taille refus\u00e9e';
    return null;
}

function _refusDeLaListe(v, nom, max) {
    if (v === undefined) return null;
    if (!Array.isArray(v) || v.length > max) return 'liste refus\u00e9e (' + nom + ')';
    return v.every(function (n) { return typeof n === 'number' && isFinite(n) && Math.abs(n) <= LIMITES.nombre; }) ? null : 'nombre refus\u00e9 (' + nom + ')';
}

function _refusDuTexte(v, nom, max) {
    return v === undefined || (typeof v === 'string' && v.length <= max) ? null : 'texte refus\u00e9 (' + nom + ')';
}

/**
 * Aucun champ n'échappe aux bornes, même un champ que cette version ne lit pas : un nombre fini, un oui/non, un texte
 * borné ou une liste bornée de nombres. Une clé interne (`_…`) et tout autre objet sont refusés.
 */
/** Un champ quelconque, dans ses bornes : une phrase de refus, ou null. */
function _refusDuChamp(k, v) {
    if (k.charAt(0) === '_' || k.length > 20) return 'champ refus\u00e9';
    if (k === 'pieces' || k === 'ne' || typeof v === 'boolean') return null;
    if (k === 'src') return sourceRefusee(v) ? 'image refus\u00e9e' : null;
    if (typeof v === 'number') return !isFinite(v) || Math.abs(v) > LIMITES.nombre ? 'nombre refus\u00e9 (' + k + ')' : null;
    if (typeof v === 'string') return v.length > LIMITES.chemin ? 'texte refus\u00e9 (' + k + ')' : null;
    return Array.isArray(v) ? _refusDeLaListe(v, k, LIMITES.points) : 'champ refus\u00e9 (' + k + ')';
}

function _refusDesChamps(o) {
    var cles = Object.keys(o);
    if (cles.length > 40) return 'trop de champs';
    for (var i = 0; i < cles.length; i++) {
        var r = _refusDuChamp(cles[i], o[cles[i]]);
        if (r) return r;
    }
    return null;
}

/** L'adresse d'une image : des données PNG ou SVG en base64, bornées. Tout le reste (un lien, un autre type) est refusé. */
function sourceRefusee(v) { return typeof v !== 'string' || v.length > LIMITES.source || !MOTIF_SOURCE.test(v); }

function _refusDeLIdentite(p) {
    if (typeof p.id !== 'string' || !p.id || p.id.length > 80) return 'identifiant de pi\u00e8ce attendu';
    return SORTES.indexOf(p.t) === -1 ? 'sorte de pi\u00e8ce inconnue' : null;
}

/** L'accrochage et la poignée (lot E2-b) : des ids courts, deux listes de quatre nombres, une poignée connue. */
function _refusDeLAccroche(o) {
    var r = _refusDuTexte(o.acc, 'acc', 80) || _refusDuTexte(o.ac1, 'ac1', 80) || _refusDuTexte(o.ac2, 'ac2', 80)
        || _refusDeLaListe(o.ap, 'ap', 4) || _refusDeLaListe(o.ab, 'ab', 4);
    if (r) return r;
    return o.pg === undefined || o.pg === 'pivoter' || o.pg === 'etirer' ? null : 'poign\u00e9e inconnue';
}

/** Les notes d'étapes (lot E2-c) : une liste bornée de notes, chacune faite des seuls champs qu'une étape peut porter. */
function _refusDesNotes(o) {
    if (o.ne === undefined) return null;
    if (!Array.isArray(o.ne) || o.ne.length > LIMITES.etapes) return 'notes d\u2019\u00e9tapes refus\u00e9es';
    for (var i = 0; i < o.ne.length; i++) {
        var r = o.ne[i];
        if (!r || typeof r !== 'object' || Array.isArray(r)) return 'note d\u2019\u00e9tape refus\u00e9e';
        var inconnu = Object.keys(r).filter(function (k) { return NOMBRES_PAR_ETAPE.concat(LISTES_PAR_ETAPE, LIENS_PAR_ETAPE, ['cache']).indexOf(k) === -1; });
        var refus = inconnu.length ? 'note d\u2019\u00e9tape refus\u00e9e (' + inconnu[0] + ')'
            : (_refusDesChamps(r) || _refusDesNombres(r, NOMBRES_PAR_ETAPE) || _refusDeLaListe(r.p, 'p', LIMITES.points) || _refusDeLAccroche(r));
        if (refus) return refus;
    }
    return null;
}

/** Les champs que cette version lit : chacun dans ses bornes. */
function _refusDesValeurs(p) {
    return _refusDesNombres(p, NOMBRES_D_UNE_PIECE)
        || _refusDeLaListe(p.p, 'p', LIMITES.points) || _refusDeLaListe(p.tb, 'tb', 8)
        || _refusDuTexte(p.txt, 'txt', LIMITES.texte) || _refusDuTexte(p.fm, 'fm', LIMITES.texte)
        || _refusDuTexte(p.nom, 'nom', LIMITES.texte) || _refusDuTexte(p.ro, 'ro', LIMITES.texte)
        || _refusDeLAccroche(p) || _refusDesNotes(p);
}

function _couleurRefusee(v) { return v !== undefined && !MOTIF_COULEUR.test(String(v)); }

/** Ce qui se dessine : le chemin, les couleurs, les deux bouts d'une ligne. */
function _refusDuDessin(p) {
    if (p.d !== undefined && (typeof p.d !== 'string' || !MOTIF_CHEMIN.test(p.d))) return 'chemin refus\u00e9';
    if (_couleurRefusee(p.c) || _couleurRefusee(p.b)) return 'couleur refus\u00e9e';
    if (p.t === 'ligne' && !estLigne(p)) return 'ligne sans ses deux bouts';
    if ((p.t === 'image') !== (p.src !== undefined)) return p.t === 'image' ? 'image sans source' : 'image refusée';
    return null;
}

function _refusDeLaPiece(p, profondeur, compte) {
    if (!p || typeof p !== 'object' || Array.isArray(p)) return 'pi\u00e8ce attendue';
    if (++compte.n > LIMITES.pieces) return 'trop de pi\u00e8ces (max ' + LIMITES.pieces + ')';
    if (profondeur > LIMITES.profondeur) return 'pi\u00e8ces trop embo\u00eet\u00e9es (max ' + LIMITES.profondeur + ')';
    var refus = _refusDeLIdentite(p) || _refusDesChamps(p) || _refusDesValeurs(p) || _refusDuDessin(p);
    if (refus) return refus;
    if (p.t !== 'groupe') return p.pieces === undefined ? null : 'pi\u00e8ces hors d\u2019un groupe';
    if (!Array.isArray(p.pieces)) return 'liste de pi\u00e8ces attendue';
    for (var i = 0; i < p.pieces.length; i++) {
        refus = _refusDeLaPiece(p.pieces[i], profondeur + 1, compte);
        if (refus) return refus;
    }
    return null;
}

/**
 * Ce qui fait refuser un signe REÇU (plus strict que la lecture locale, qui garde une sorte inconnue) : une phrase,
 * ou null. Bornes : le nombre de pièces, leur emboîtement, chaque nombre, chaque texte, chaque chemin.
 */
/** Ce qu'un schéma dit de lui-même : son schéma d'origine, son nombre d'étapes. */
function _refusDuSchema(signe) {
    if (signe.b !== undefined && (typeof signe.b !== 'string' || signe.b.length > 80)) return 'sch\u00e9ma d\u2019origine refus\u00e9';
    if (signe.etapes !== undefined && !nombreDEtapes(signe)) return 'nombre d\u2019\u00e9tapes refus\u00e9';
    if (signe.src !== undefined) return 'image refus\u00e9e';
    return null;
}

function refus(signe) {
    if (!signe || signe.k !== 'signe' || !Array.isArray(signe.pieces)) return 'signe attendu';
    var r = _refusDesChamps(signe) || _refusDesNombres(signe, ['x', 'y', 'a', 's', 'm']) || _refusDuTexte(signe.nom, 'nom', LIMITES.texte) || _refusDuTexte(signe.bn, 'bn', LIMITES.texte)
        || _refusDeLAccroche(signe) || _refusDesNotes(signe) || _refusDuSchema(signe);
    if (r) return r;
    var compte = { n: 0 }, ids = {};
    for (var i = 0; i < signe.pieces.length; i++) {
        r = _refusDeLaPiece(signe.pieces[i], 1, compte);
        if (r) return r;
    }
    var double = false;
    (function voir(o) { piecesDe(o).forEach(function (p) { if (ids[p.id]) double = true; ids[p.id] = true; voir(p); }); })(signe);
    return double ? 'identifiant de pi\u00e8ce en double' : null;
}

/** Le nombre de pièces d'un signe, groupes compris. */
function compter(signe) {
    var n = 0;
    (function voir(o) { piecesDe(o).forEach(function (p) { n++; voir(p); }); })(signe);
    return n;
}

/* ----- le dessin, sur un canevas ----- */

var _chemins = {};
function cheminDe(d) {
    d = String(d || '');
    if (!_chemins[d]) _chemins[d] = new Path2D(d);
    return _chemins[d];
}

function _border(ctx, p) {
    var eb = p.eb === 0 ? 0 : nombre(p.eb, BORD);
    if (!(eb > 0)) return;
    ctx.strokeStyle = p.b || NOIR;
    ctx.lineWidth = eb;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.setLineDash(Array.isArray(p.tb) ? p.tb : []);
    ctx.stroke.apply(ctx, Array.prototype.slice.call(arguments, 2));
    ctx.setLineDash([]);
}

function _remplir(ctx, p, chemin) {
    if (p.c && p.c !== 'none' && p.c !== 'transparent') {
        ctx.fillStyle = p.c;
        if (chemin) ctx.fill(chemin); else ctx.fill();
    }
    if (chemin) _border(ctx, p, chemin); else _border(ctx, p);
}

function _tracer(ctx, couleur, epaisseur, chemin, tirets) {
    ctx.strokeStyle = couleur || NOIR;
    ctx.lineWidth = epaisseur;
    ctx.lineCap = tirets ? 'butt' : 'round';
    ctx.lineJoin = 'round';
    ctx.setLineDash(tirets || []);
    if (chemin) ctx.stroke(chemin); else ctx.stroke();
    ctx.setLineDash([]);
}

function _rectangle(ctx, x, y, w, h, r) {
    r = Math.max(0, Math.min(r || 0, w / 2, h / 2));
    ctx.beginPath();
    if (!r) { ctx.rect(x, y, w, h); return; }
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}

function _peindreLaLigne(ctx, p) {
    var g = geometrieDeLaLigne(p), n = Math.min(3, Math.max(1, Math.round(p.mu) || 1));
    var L = Math.hypot(g.c - g.a, g.d - g.b) || 1, ecart = g.e * 2.6;
    for (var i = 0; i < n; i++) {
        // mu : un, deux ou trois traits parallèles, de part et d'autre du même tracé.
        var q = (i - (n - 1) / 2) * ecart, dx = -(g.d - g.b) / L * q, dy = (g.c - g.a) / L * q;
        ctx.beginPath();
        ctx.moveTo(g.a + dx, g.b + dy);
        ctx.quadraticCurveTo(g.cx + dx, g.cy + dy, g.finX + dx, g.finY + dy);
        _tracer(ctx, p.c, g.e, null, p.ti ? [g.e * 2.6, g.e * 2] : null);
    }
    if (!g.g) return;
    ctx.beginPath();
    ctx.moveTo(g.c, g.d);
    ctx.lineTo(g.c - g.u * g.g - g.v * g.g * 0.55, g.d - g.v * g.g + g.u * g.g * 0.55);
    ctx.lineTo(g.c - g.u * g.g + g.v * g.g * 0.55, g.d - g.v * g.g - g.u * g.g * 0.55);
    ctx.closePath();
    ctx.fillStyle = p.c || NOIR;
    ctx.fill();
}

function _peindreLeTrait(ctx, p) {
    var q = p.p, i;
    if (!Array.isArray(q) || q.length < 2) return;
    ctx.beginPath();
    ctx.moveTo(q[0], q[1]);
    if (q.length < 6) ctx.lineTo(q.length >= 4 ? q[2] : q[0] + 0.1, q.length >= 4 ? q[3] : q[1]);
    else {
        for (i = 2; i < q.length - 2; i += 2) ctx.quadraticCurveTo(q[i], q[i + 1], (q[i] + q[i + 2]) / 2, (q[i + 1] + q[i + 3]) / 2);
        ctx.lineTo(q[q.length - 2], q[q.length - 1]);
    }
    _tracer(ctx, p.c, nombre(p.e, 2));
}

/** Un texte reste à l'endroit dans un signe retourné : `sens` est le sens cumulé jusqu'à lui. */
function _peindreLeTexte(ctx, p, sens) {
    var z = nombre(p.z, 16), L = morceaux(p);
    ctx.save();
    ctx.scale(sens, 1);
    ctx.fillStyle = p.c || NOIR;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    var largeurs = L.map(function (m) { ctx.font = policeDe(p, m.k === 'n' ? z : z * PETIT); return ctx.measureText(m.t).width; });
    var x = p.al === 'g' ? 0 : -largeurs.reduce(function (s, w) { return s + w; }, 0) / 2;
    L.forEach(function (m, i) {
        ctx.font = policeDe(p, m.k === 'n' ? z : z * PETIT);
        ctx.fillText(m.t, x, z * 0.36 + DECALAGE[m.k] * z);
        x += largeurs[i];
    });
    ctx.restore();
}

function _peindreLAngle(ctx, p, A) {
    var v = nombre(p.v, 60), e = nombre(p.e, 2.5), q = polaire(80, v), milieu = polaire(56, v / 2);
    ctx.beginPath();
    ctx.moveTo(80, 0); ctx.lineTo(0, 0); ctx.lineTo(q[0], q[1]);
    _tracer(ctx, p.c, e);
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, -v * RAD, v > 0);
    _tracer(ctx, p.c, e, null, [6, 4]);
    // La mesure reste droite et à l'endroit, quels que soient l'angle et le sens cumulés.
    ctx.save();
    ctx.translate(milieu[0], milieu[1]);
    ctx.scale(A.m, 1);
    ctx.rotate(-A.a * RAD);
    ctx.fillStyle = p.c || NOIR;
    ctx.font = '700 17px ' + POLICE;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(Math.round(v) + '\u00b0', 0, 6);
    ctx.restore();
}

function _peindreLaPorte(ctx, p) {
    var w = nombre(p.w, 90), q = polaire(w, nombre(p.o, 55)), c = p.c || NOIR;
    ctx.beginPath();
    ctx.moveTo(-w / 2 - 26, 0); ctx.lineTo(-w / 2, 0); ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2 + 26, 0);
    _tracer(ctx, c, 8, null, []);
    ctx.beginPath();
    ctx.moveTo(-w / 2, 0); ctx.lineTo(-w / 2 + q[0], q[1]);
    _tracer(ctx, c, 4, null, []);
    ctx.beginPath();
    ctx.arc(-w / 2, 0, w, 0, -nombre(p.o, 55) * RAD, true);
    _tracer(ctx, c, 1.5, null, [4, 4]);
}

function _peindreLeCorps(ctx, p) {
    [1, -1].forEach(function (s) {
        ctx.save();
        ctx.scale(1, s);
        _remplir(ctx, { c: '#e3b3a8' }, cheminDe('M14 40L26 41L28 45L26 50L14 51Z'));
        _remplir(ctx, { c: p.c }, cheminDe('M-17 12L-16 52Q-15 61 -7 62L8 62Q14 61 15 54L17 12Z'));
        ctx.restore();
    });
    ctx.fillStyle = p.c || NOIR;
    ctx.fillRect(-15, -13, 30, 26);
}

function _peindreLaTete(ctx, p) {
    _remplir(ctx, { c: PEAU }, cheminDe('M34 -4Q42 0 34 4Z'));
    ctx.beginPath();
    ctx.ellipse(0, 0, 36, 24, 0, 0, Math.PI * 2);
    _remplir(ctx, { c: PEAU });
    _remplir(ctx, { c: p.c }, cheminDe(p.co ? COIFFE : TETE));
    _tracer(ctx, NOIR, BORD, cheminDe('M25 -14Q30 -10 27 -5L35 -3.5M25 14Q30 10 27 5L35 3.5'));
}

/** Le dessin de chaque sorte de pièce, dans SON repère. `ici` : l'angle et le sens cumulés jusqu'à elle. */
var PEINTRES = {
    groupe: function (ctx, p, ici) { piecesDe(p).forEach(function (k) { _peindreLaPiece(ctx, k, ici); }); },
    rect: function (ctx, p) { var w = nombre(p.w, 0), h = nombre(p.h, 0); _rectangle(ctx, -w / 2, -h / 2, w, h, nombre(p.r, 0)); _remplir(ctx, p); },
    ellipse: function (ctx, p) { ctx.beginPath(); ctx.ellipse(0, 0, Math.abs(nombre(p.w, 0)) / 2, Math.abs(nombre(p.h, 0)) / 2, 0, 0, Math.PI * 2); _remplir(ctx, p); },
    tri: function (ctx, p) {
        var w = nombre(p.w, 0), h = nombre(p.h, 0);
        ctx.beginPath(); ctx.moveTo(0, -h / 2); ctx.lineTo(w / 2, h / 2); ctx.lineTo(-w / 2, h / 2); ctx.closePath(); _remplir(ctx, p);
    },
    dessin: function (ctx, p) {
        if (p.tr) _tracer(ctx, p.c, nombre(p.e, 2), cheminDe(p.d), Array.isArray(p.tb) ? p.tb : null);
        else _remplir(ctx, p, cheminDe(p.d));
    },
    trait: function (ctx, p) { _peindreLeTrait(ctx, p); },
    ligne: function (ctx, p) { if (estLigne(p)) _peindreLaLigne(ctx, p); },
    texte: function (ctx, p, ici) { _peindreLeTexte(ctx, p, ici.m); },
    faisceau: function (ctx, p) {
        var q = polaire(nombre(p.l, 100), nombre(p.o, 20));
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(q[0], q[1]); ctx.moveTo(0, 0); ctx.lineTo(q[0], -q[1]);
        _tracer(ctx, p.c, nombre(p.e, 2));
    },
    angle: function (ctx, p, ici) { _peindreLAngle(ctx, p, ici); },
    porte: function (ctx, p) { _peindreLaPorte(ctx, p); },
    fenetre: function (ctx, p) {
        var c = nombre(p.w, 200);
        ctx.beginPath(); ctx.moveTo(-c / 2 - 14, 0); ctx.lineTo(c / 2 + 14, 0);
        _tracer(ctx, '#8b8f93', 4, null, []);
        _rectangle(ctx, -c / 2, -7, c, 14, 0);
        _remplir(ctx, { c: p.c, eb: 1.2 });
    },
    mur: function (ctx, p) { var c = nombre(p.w, 220); ctx.fillStyle = p.c || NOIR; ctx.fillRect(-c / 2, -4, c, 8); },
    corps: function (ctx, p) { _peindreLeCorps(ctx, p); },
    tete: function (ctx, p) { _peindreLaTete(ctx, p); },
    // Lot E2-d : rien tant que l'image n'est pas décodée ; le module des images redemande alors une peinture.
    image: function (ctx, p) {
        var I = window.TableauBlancPiecesImages, img = I ? I.imageDe(p.src) : null;
        var w = Math.abs(nombre(p.w, 0)), h = Math.abs(nombre(p.h, 0));
        if (img && w && h) ctx.drawImage(img, -w / 2, -h / 2, w, h);
    }
};

/**
 * Peint une pièce dans le repère de son parent.
 * @param {{a: number, m: number}} A - l'angle et le sens cumulés jusqu'au parent (pour tenir droits les textes de mesure)
 */
function _peindreLaPiece(ctx, p, A) {
    if (!p || p.cache || SORTES.indexOf(p.t) === -1) return;
    var sens = A.m * (p.m === -1 ? -1 : 1);
    var M = matrice(p);
    ctx.save();
    if (typeof p.op === 'number') ctx.globalAlpha *= Math.max(0, Math.min(1, p.op));
    ctx.transform(M[0], M[1], M[2], M[3], M[4], M[5]);
    PEINTRES[p.t](ctx, p, { a: A.a + A.m * nombre(p.a, 0), m: sens });
    ctx.restore();
}

/** Peint un signe sur un contexte déjà placé en unités du tableau. */
function peindre(ctx, signe) {
    var M = matrice(signe), sens = signe.m === -1 ? -1 : 1;
    var A = { a: nombre(signe.a, 0) * sens, m: sens };
    if (signe.cache) return;   // absent de l'étape montrée (atelier)
    ctx.save();
    if (typeof signe.op === 'number') ctx.globalAlpha *= Math.max(0, Math.min(1, signe.op));
    ctx.transform(M[0], M[1], M[2], M[3], M[4], M[5]);
    piecesDe(signe).forEach(function (p) { _peindreLaPiece(ctx, p, A); });
    ctx.restore();
}

window.TableauBlancSignes = {
    SORTES: SORTES,
    LIMITES: LIMITES,
    POLICE: POLICE,
    matrice: matrice,
    produit: produit,
    applique: applique,
    inverse: inverse,
    morceaux: morceaux,
    pointsDuChemin: pointsDuChemin,
    boiteDeLaPiece: boiteDeLaPiece,
    cadre: cadre,
    coins: coins,
    boite: boite,
    centre: centre,
    touche: touche,
    transforme: transforme,
    tourne: tourne,
    avecIdsNeufs: avecIdsNeufs,
    accrocheDe: accrocheDe,
    sansAccroche: sansAccroche,
    estLigne: estLigne,
    nomDe: nomDe,
    liberer: liberer,
    reunir: reunir,
    note: note,
    mettre: mettre,
    nombreDEtapes: nombreDEtapes,
    aLEtape: aLEtape,
    sansEtapes: sansEtapes,
    copie: copie,
    refus: refus,
    sourceRefusee: sourceRefusee,
    compter: compter,
    peindre: peindre
};

})();
