/* ===============================
   TABLEAU BLANC, lot E2-d (31 déc. 2026) — LE CONTOUR À POINTS
   ===============================

   Consigne : CONSIGNE-2026-12-31-lot-E.md, § 7 (demande de Grégoire, 27 déc. 2026, 12 h 33). Module PUR : aucune base,
   aucun écran ; il rend toujours des COPIES.

   Un contour est une pièce `dessin` (js/tableau-blanc-signes.js) qui porte en plus ses points :
       { t: 'dessin', d, pts: [x, y, ax, ay, bx, by, …], f: 1 (fermé), tr: 1 (tracé seulement), c, e }
   Six nombres par point : sa place, puis ses deux tiges de courbe, comptées DEPUIS le point (celle qui arrive, celle
   qui part). Deux tiges nulles : un angle. `d` est le tracé de ces points : c'est lui que le lecteur de signes peint
   et mesure, comme tout dessin. Ce module est le seul à écrire `pts`, et il réécrit `d` à chaque fois.
   Sur l'atelier, un contour est un signe d'une seule pièce, comme toute pièce : il se prend, se tourne, s'agrandit, se
   groupe. La retouche des points ne vaut que pour ce signe-là (un contour pris dans un groupe : dégrouper d'abord).

   Banc : tests/unit/tableau-blanc-contour.test.js.
   =============================== */
(function () {
'use strict';

var NOIR = '#1d1d1f';
var BLEU = '#cfe0f5';
var POINTS_MAX = 120;      // au-delà, le tracé dépasserait ce qu'un signe reçu peut porter (6 000 caractères)
var EPAISSEUR = 2.5;
var NOM = 'Contour';

function S() { return window.TableauBlancSignes; }
function n1(v) { return Math.round(v * 10) / 10 || 0; }   // jamais « moins zéro »
function copie(o) { return JSON.parse(JSON.stringify(o)); }

/** Le nombre de points d'une liste `pts` ; 0 si elle n'est pas faite de sixains de nombres. */
function combien(pts) {
    if (!Array.isArray(pts) || pts.length < 12 || pts.length % 6 !== 0 || pts.length > POINTS_MAX * 6) return 0;
    return pts.every(function (v) { return typeof v === 'number' && isFinite(v); }) ? pts.length / 6 : 0;
}

/** La pièce de contour d'un signe d'une seule pièce ; sinon null. */
function pieceDe(signe) {
    if (!signe || signe.k !== 'signe' || signe.bloc || !Array.isArray(signe.pieces) || signe.pieces.length !== 1) return null;
    var p = signe.pieces[0];
    return p && p.t === 'dessin' && combien(p.pts) ? p : null;
}

function estContour(signe) { return !!pieceDe(signe); }

/** Le tracé des points : des droites entre deux angles, des courbes dès qu'une tige y mène. */
function chemin(pts, ferme) {
    var n = pts.length / 6, d = 'M' + n1(pts[0]) + ' ' + n1(pts[1]);
    var dernier = ferme ? n : n - 1;
    for (var k = 0; k < dernier; k++) {
        var i = k * 6, j = ((k + 1) % n) * 6;
        var droit = !pts[i + 4] && !pts[i + 5] && !pts[j + 2] && !pts[j + 3];
        d += droit ? 'L' + n1(pts[j]) + ' ' + n1(pts[j + 1])
            : 'C' + [pts[i] + pts[i + 4], pts[i + 1] + pts[i + 5], pts[j] + pts[j + 2], pts[j + 1] + pts[j + 3], pts[j], pts[j + 1]].map(n1).join(' ');
    }
    return ferme ? d + 'Z' : d;
}

/** La pièce, ses points réécrits et son tracé refait. `ferme` et `surface` : tels quels s'ils sont absents. */
function _avec(p, pts, ferme, surface) {
    var q = copie(p);
    if (ferme === undefined) ferme = !!p.f;
    if (surface === undefined) surface = !p.tr;
    q.pts = pts.map(n1);
    if (ferme) q.f = 1; else delete q.f;
    // Une surface demande un contour fermé ; ouvert, il n'est qu'un tracé.
    if (ferme && surface) {
        if (p.tr) { q.c = BLEU; delete q.e; }
        delete q.tr;
    } else {
        if (!p.tr) { q.c = NOIR; q.e = EPAISSEUR; }
        q.tr = 1;
    }
    q.d = chemin(q.pts, ferme);
    return q;
}

/**
 * Le signe d'un contour qu'on vient de tracer. `points` : en unités du tableau, six nombres par point. Il est posé au
 * milieu de ses points. Null s'il y en a moins de deux, ou trop.
 * @param {Array<number>} points
 * @param {boolean} ferme - fermé en surface
 * @param {string} id
 */
function signeDe(points, ferme, id) {
    var n = combien(points);
    if (!n || (ferme && n < 3)) return null;
    var x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    for (var i = 0; i < points.length; i += 6) {
        x1 = Math.min(x1, points[i]); x2 = Math.max(x2, points[i]);
        y1 = Math.min(y1, points[i + 1]); y2 = Math.max(y2, points[i + 1]);
    }
    var cx = n1((x1 + x2) / 2), cy = n1((y1 + y2) / 2);
    var pts = points.map(function (v, k) { return k % 6 === 0 ? v - cx : (k % 6 === 1 ? v - cy : v); });
    var piece = _avec({ id: id + '.1', t: 'dessin', c: NOIR, e: EPAISSEUR, tr: 1 }, pts, !!ferme, !!ferme);
    return { id: id, k: 'signe', nom: NOM, x: cx, y: cy, a: 0, s: 1, m: 1, pieces: [piece] };
}

function _signeAvec(signe, piece) {
    var c = copie(signe);
    c.pieces = [piece];
    return c;
}

/* ----- les poignées de la retouche ----- */

/**
 * Les poignées des points, en unités du tableau : une par point (`quoi: 'p'`) et, pour le point `courant` s'il est
 * courbé, ses deux tiges (`'a'` : celle qui arrive, `'b'` : celle qui part).
 * @returns {Array<{regle: boolean, contour: boolean, i: number, quoi: string, x: number, y: number, tige?: Array, courant?: boolean}>}
 */
function poignees(signe, courant) {
    var p = pieceDe(signe);
    if (!p) return [];
    var M = S().produit(S().matrice(signe), S().matrice(p)), L = [];
    var poser = function (i, quoi, x, y, ancre) {
        var q = S().applique(M, x, y), h = { regle: true, contour: true, i: i, quoi: quoi, x: q[0], y: q[1] };
        if (ancre) h.tige = S().applique(M, ancre[0], ancre[1]);   // la tige se trace du point à sa poignée
        else if (i === courant) h.courant = true;
        L.push(h);
    };
    for (var i = 0; i < p.pts.length / 6; i++) {
        var k = i * 6, ici = [p.pts[k], p.pts[k + 1]];
        poser(i, 'p', p.pts[k], p.pts[k + 1]);
        if (i !== courant) continue;
        if (p.pts[k + 2] || p.pts[k + 3]) poser(i, 'a', p.pts[k] + p.pts[k + 2], p.pts[k + 1] + p.pts[k + 3], ici);
        if (p.pts[k + 4] || p.pts[k + 5]) poser(i, 'b', p.pts[k] + p.pts[k + 4], p.pts[k + 1] + p.pts[k + 5], ici);
    }
    return L;
}

/** Le signe, la poignée menée au point (x, y) du tableau. Tirer une tige mène l'autre à l'opposé : la courbe reste lisse. */
function regle(signe, poignee, x, y) {
    var p = pieceDe(signe);
    if (!p || !(poignee.i >= 0) || poignee.i >= p.pts.length / 6) return copie(signe);
    var l = S().applique(S().inverse(S().produit(S().matrice(signe), S().matrice(p))), x, y);
    var pts = p.pts.slice(), k = poignee.i * 6;
    if (poignee.quoi === 'p') { pts[k] = l[0]; pts[k + 1] = l[1]; }
    else {
        var dx = l[0] - pts[k], dy = l[1] - pts[k + 1], ici = poignee.quoi === 'a' ? 2 : 4, autre = poignee.quoi === 'a' ? 4 : 2;
        pts[k + ici] = dx; pts[k + ici + 1] = dy;
        pts[k + autre] = -dx; pts[k + autre + 1] = -dy;
    }
    return _signeAvec(signe, _avec(p, pts));
}

/* ----- ajouter, retirer, courber un point ----- */

function _milieu(a, b) { return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }

/**
 * Un point de plus, au milieu du côté qui part du point `i` : la forme ne change pas d'un trait (la courbe est
 * coupée en deux). Null s'il n'y a pas de côté après ce point, ou si le contour est plein.
 */
function ajouter(signe, i) {
    var p = pieceDe(signe);
    if (!p) return null;
    var n = p.pts.length / 6;
    if (n >= POINTS_MAX || !(i >= 0) || i >= n || (i === n - 1 && !p.f)) return null;
    var pts = p.pts.slice(), k = i * 6, j = ((i + 1) % n) * 6;
    // Un côté droit reste droit : le point neuf est un angle, en son milieu.
    if (!pts[k + 4] && !pts[k + 5] && !pts[j + 2] && !pts[j + 3]) {
        pts.splice(k + 6, 0, (pts[k] + pts[j]) / 2, (pts[k + 1] + pts[j + 1]) / 2, 0, 0, 0, 0);
        return _signeAvec(signe, _avec(p, pts));
    }
    var P0 = [pts[k], pts[k + 1]], P1 = [pts[k] + pts[k + 4], pts[k + 1] + pts[k + 5]];
    var P2 = [pts[j] + pts[j + 2], pts[j + 1] + pts[j + 3]], P3 = [pts[j], pts[j + 1]];
    var A = _milieu(P0, P1), B = _milieu(P1, P2), D = _milieu(P2, P3), E = _milieu(A, B), F = _milieu(B, D), G = _milieu(E, F);
    pts[k + 4] = A[0] - P0[0]; pts[k + 5] = A[1] - P0[1];
    pts[j + 2] = D[0] - P3[0]; pts[j + 3] = D[1] - P3[1];
    var neuf = [G[0], G[1], E[0] - G[0], E[1] - G[1], F[0] - G[0], F[1] - G[1]];
    Array.prototype.splice.apply(pts, [k + 6, 0].concat(neuf));
    return _signeAvec(signe, _avec(p, pts));
}

/** Le point `i` de moins. Null s'il n'en resterait pas assez (deux ; trois pour un contour fermé). */
function retirer(signe, i) {
    var p = pieceDe(signe);
    if (!p) return null;
    var n = p.pts.length / 6;
    if (!(i >= 0) || i >= n || n <= (p.f ? 3 : 2)) return null;
    var pts = p.pts.slice();
    pts.splice(i * 6, 6);
    return _signeAvec(signe, _avec(p, pts));
}

/** Le point `i` : un angle devient une courbe (ses tiges suivent ses deux voisins), une courbe redevient un angle. */
function courber(signe, i) {
    var p = pieceDe(signe);
    if (!p) return null;
    var n = p.pts.length / 6;
    if (!(i >= 0) || i >= n) return null;
    var pts = p.pts.slice(), k = i * 6;
    if (pts[k + 2] || pts[k + 3] || pts[k + 4] || pts[k + 5]) {
        pts[k + 2] = pts[k + 3] = pts[k + 4] = pts[k + 5] = 0;
    } else {
        var avant = (i === 0 ? (p.f ? n - 1 : 0) : i - 1) * 6, apres = (i === n - 1 ? (p.f ? 0 : n - 1) : i + 1) * 6;
        var dx = (pts[apres] - pts[avant]) / 4, dy = (pts[apres + 1] - pts[avant + 1]) / 4;
        if (!dx && !dy) dx = 20;
        pts[k + 2] = -dx; pts[k + 3] = -dy; pts[k + 4] = dx; pts[k + 5] = dy;
    }
    return _signeAvec(signe, _avec(p, pts));
}

/** « Fermer / Ouvrir le contour ». Fermé, il devient une surface ; ouvert, un tracé. Null : moins de trois points. */
function fermer(signe) {
    var p = pieceDe(signe);
    if (!p || (!p.f && p.pts.length / 6 < 3)) return null;
    return _signeAvec(signe, _avec(p, p.pts, !p.f, !p.f));
}

/** « Surface » : un contour fermé, plein ou seulement tracé. Null pour un contour ouvert. */
function surface(signe) {
    var p = pieceDe(signe);
    if (!p || !p.f) return null;
    return _signeAvec(signe, _avec(p, p.pts, true, !!p.tr));
}

/** Ce que la bande montre du contour pris : `{ points, ferme, surface }`, ou null. */
function etat(signe) {
    var p = pieceDe(signe);
    return p ? { points: p.pts.length / 6, ferme: !!p.f, surface: !!p.f && !p.tr } : null;
}

window.TableauBlancContour = {
    POINTS_MAX: POINTS_MAX,
    NOM: NOM,
    combien: combien,
    estContour: estContour,
    chemin: chemin,
    signeDe: signeDe,
    poignees: poignees,
    regle: regle,
    ajouter: ajouter,
    retirer: retirer,
    courber: courber,
    fermer: fermer,
    surface: surface,
    etat: etat
};

})();
