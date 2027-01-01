/* ===============================
   TABLEAU BLANC, lot E2-b (31 déc. 2026) — RÉGLER, ACCROCHER, ALIGNER : les calculs
   ===============================

   Consigne : CONSIGNE-2026-12-31-lot-E.md, § 5. Module PUR : aucune base, aucun écran, aucun canevas. Les gestes sont
   dans js/tableau-blanc-objets.js, qui appelle ce module ; la forme des pièces est dans js/tableau-blanc-signes.js.

   TROIS POIGNÉES DE RÉGLAGE (décidées le 27 déc. 2026), en plus des coins et de la poignée qui tourne le signe :
     ouvrir    tient à la SORTE de la pièce : un faisceau (son ouverture et sa longueur), un angle, une porte ;
     étirer    une fenêtre, un mur, et toute pièce qui porte `pg: 'etirer'` : sa largeur, par l'un ou l'autre bout
               (le bout opposé ne bouge pas) ; pour une ligne : ses deux bouts et sa courbure ;
     pivoter   une tête, et toute pièce qui porte `pg: 'pivoter'` : elle tourne sur elle-même, dans le signe.
   Dans l'atelier on dit quelle pièce porte quelle poignée (`avecPoignee`) ; au tableau on la glisse (`regle`).
   Un schéma verrouillé ne montre aucune poignée : on le déverrouille d'abord. Une ligne posée seule se prend par
   ses deux bouts, comme une ligne de la barre.

   ACCROCHER, la seule relation (décidée le 27 déc., 12 h 26). Un signe déposé sur un signe plus grand que lui, ou le
   bout d'une ligne déposé sur un signe, le SUIT quand on le déplace ou le tourne ; tirer ailleurs le décroche.
       objet   `acc` : l'id du support ; `ap` : [x, y, angle, sens], sa pose dans le repère du support
       ligne   `ac1`, `ac2` : l'id du support de chaque bout ; `ab` : [x1, y1, x2, y2], chaque bout dans le repère
               de son support
   Un support absent (supprimé) laisse l'objet où il est, sans rien changer : Annuler le remet, et le lien avec lui.
   Limite acceptée le 27 déc. : un support qu'on déforme ne replace pas ce qu'il porte.

   L'AIMANT, repris de la carte d'alignement : pendant qu'on déplace, les bords et le milieu de ce qu'on tient se
   posent sur ceux d'un voisin, à moins de 6 px d'écran. Un bord ne vise pas un milieu. L'accrochage l'emporte.

   ⛔ Toute fonction qui change un objet en rend une COPIE, sauf `deposer`, `accrocher` et `raccrocher`, qui
   finissent une copie déjà en main (elles sont nommées à l'infinitif pour cela).

   Banc : tests/unit/tableau-blanc-reglages.test.js.
   =============================== */
(function () {
'use strict';

var RAD = Math.PI / 180;
var AIMANT = 6;             // px d'écran : en deçà, un bord ou un milieu se pose sur celui du voisin
var VOISIN = 380;           // px d'écran : au-delà, un voisin n'attire pas
var MARGE_DU_BOUT = 10;     // px d'écran : un bout de ligne prend l'objet qui est à moins de ceci
var MARGE_DU_TEXTE = 8;     // px d'écran : un texte prend l'objet qu'il touche à ceci près
var PLUS_GRAND = 1.15;      // un support est au moins de cette part plus grand que ce qu'il porte
var TIGE_DU_PIVOT = 26;     // unités de la pièce : la poignée qui pivote, au-delà du bord de la pièce
var LARGEUR_MIN = 20;       // unités de la pièce : une pièce étirée ne descend pas sous ceci
var CRANS_DE_L_ANGLE = [30, 45, 60, 90, 120, 180];
var CRANS_DU_PIVOT = [-180, -90, 0, 90, 180];
var LARGEURS = { fenetre: 200, mur: 220 };   // la largeur d'une pièce qui n'en dit pas (js/tableau-blanc-signes.js)
var OUVRENT = ['faisceau', 'angle', 'porte'];
var NE_PORTENT_RIEN = ['texte', 'faisceau', 'angle'];   // seules, ces pièces ne servent pas de support

function S() { return window.TableauBlancSignes; }
function copie(o) { return JSON.parse(JSON.stringify(o)); }
function n1(v) { return Math.round(v * 10) / 10; }
function n2(v) { return Math.round(v * 100) / 100; }
function norme(a) { return ((a + 180) % 360 + 360) % 360 - 180; }
function nombre(v, defaut) { return typeof v === 'number' && isFinite(v) ? v : defaut; }
function borne(v, min, max) { return Math.min(max, Math.max(min, v)); }
function sens(o) { return o.m === -1 ? -1 : 1; }
function polaire(r, a) { return [r * Math.cos(a * RAD), -r * Math.sin(a * RAD)]; }
function estSigne(o) { return !!o && o.k === 'signe' && Array.isArray(o.pieces); }
function piecesDe(o) { return o && Array.isArray(o.pieces) ? o.pieces.filter(function (p) { return !!p && typeof p === 'object'; }) : []; }

/** La pièce d'un signe qui n'en a qu'une, simple (pas un groupe) ; sinon null. */
function pieceSeule(signe) {
    var P = piecesDe(signe);
    return P.length === 1 && P[0].t !== 'groupe' ? P[0] : null;
}

/** La ligne d'un signe fait d'une seule ligne ; sinon null. Elle se prend par ses bouts. */
function ligneSeule(signe) {
    var p = estSigne(signe) && !signe.bloc ? pieceSeule(signe) : null;
    return p && p.t === 'ligne' && S().estLigne(p) ? p : null;
}

/* ===== LES POIGNÉES DE RÉGLAGE ===== */

function largeurDe(p) { return Math.abs(nombre(p.w, LARGEURS[p.t] || 0)); }

function sEtire(p) { return p.t === 'fenetre' || p.t === 'mur' || (p.pg === 'etirer' && typeof p.w === 'number'); }

/** La distance de la poignée qui pivote, depuis l'origine de la pièce. */
function rayonDuPivot(p) {
    var b = S().boiteDeLaPiece(p, false) || S().boiteDeLaPiece(p, true);
    var loin = b ? Math.max(Math.abs(b[0]), Math.abs(b[1]), Math.abs(b[2]), Math.abs(b[3])) : 20;
    return Math.max(loin, 20) + TIGE_DU_PIVOT;
}

function _poigneesDeLaPiece(p, T, chemin, seule, L) {
    var A = S().applique;
    var poser = function (regle, quoi, x, y, plus) {
        var q = A(T, x, y);
        L.push(Object.assign({ regle: regle, quoi: quoi, chemin: chemin, x: q[0], y: q[1] }, plus || {}));
    };
    var q;
    if (p.t === 'faisceau') { q = polaire(nombre(p.l, 100), nombre(p.o, 20)); poser('ouvrir', 'o', q[0], q[1]); }
    if (p.t === 'angle') { q = polaire(80, nombre(p.v, 60)); poser('ouvrir', 'o', q[0], q[1]); }
    if (p.t === 'porte') { var w = nombre(p.w, 90); q = polaire(w, nombre(p.o, 55)); poser('ouvrir', 'o', q[0] - w / 2, q[1]); }
    if (sEtire(p)) { var demi = largeurDe(p) / 2; poser('etirer', 'w+', demi, 0); poser('etirer', 'w-', -demi, 0); }
    if (p.t === 'ligne' && S().estLigne(p) && (seule || p.pg === 'etirer')) {
        var g = p.p;
        poser('etirer', 'b0', g[0], g[1], { bout: 1 });
        poser('etirer', 'b1', g[2], g[3], { bout: 2 });
        poser('etirer', 'mi', nombre(g[4], (g[0] + g[2]) / 2), nombre(g[5], (g[1] + g[3]) / 2), { courbe: true });
    }
    if (!seule && (p.t === 'tete' || p.pg === 'pivoter')) poser('pivoter', 'a', rayonDuPivot(p), 0, { tige: A(T, 0, 0) });
    if (p.t === 'groupe') {
        piecesDe(p).forEach(function (k) { _poigneesDeLaPiece(k, S().produit(T, S().matrice(k)), chemin.concat(k.id), false, L); });
    }
}

/**
 * Les poignées de réglage d'un signe, en unités du tableau : `[{ regle, quoi, chemin, x, y, bout?, courbe?, tige? }]`.
 * `regle` : 'ouvrir', 'etirer' ou 'pivoter' ; `chemin` : les ids des pièces, du signe jusqu'à celle qui la porte.
 */
function poignees(signe) {
    if (!estSigne(signe) || signe.bloc) return [];
    var M = S().matrice(signe), L = [], seule = !!pieceSeule(signe);
    piecesDe(signe).forEach(function (p) { _poigneesDeLaPiece(p, S().produit(M, S().matrice(p)), [p.id], seule, L); });
    return L;
}

/** Les deux bouts d'une ligne passent en N = [x1, y1, x2, y2] ; sa courbure tourne et grandit avec elle. */
function _boutsEn(p, N) {
    var g = p.p, u = g[2] - g[0], v = g[3] - g[1], d = u * u + v * v;
    var courbe = typeof g[4] === 'number' && typeof g[5] === 'number';
    var ex = courbe ? g[4] - (g[0] + g[2]) / 2 : 0, ey = courbe ? g[5] - (g[1] + g[3]) / 2 : 0;
    var U = N[2] - N[0], W = N[3] - N[1];
    var re = d > 1 ? (ex * u + ey * v) / d : 0, im = d > 1 ? (ey * u - ex * v) / d : 0;
    p.p = N.map(n1);
    if (courbe && Math.hypot(ex, ey) >= 1) p.p.push(n1((N[0] + N[2]) / 2 + re * U - im * W), n1((N[1] + N[3]) / 2 + re * W + im * U));
}

/** Ce que chaque poignée change, la pièce `p` étant déjà une copie. `l` : le point dans la pièce ; `u` : dans son parent. */
var REGLER = {
    o: function (p, l) {
        var q;
        if (p.t === 'faisceau') {
            p.o = n1(borne(Math.abs(Math.atan2(l[1], l[0]) / RAD), 2, 80));
            p.l = Math.round(borne(Math.hypot(l[0], l[1]), 40, 1200));
        } else if (p.t === 'angle') {
            q = Math.atan2(-l[1], l[0]) / RAD;
            if (q < 0) q = l[0] < 0 ? 180 : 0;
            CRANS_DE_L_ANGLE.forEach(function (cran) { if (Math.abs(q - cran) < 2.5) q = cran; });
            p.v = Math.round(q);
        } else if (p.t === 'porte') {
            q = Math.atan2(-l[1], l[0] + nombre(p.w, 90) / 2) / RAD;
            if (q < -90) q = 170;
            p.o = Math.round(borne(q, 0, 170));
        }
    },
    'w+': function (p, l) { _etirer(p, 1, l[0]); },
    'w-': function (p, l) { _etirer(p, -1, l[0]); },
    b0: function (p, l) { _boutsEn(p, [l[0], l[1], p.p[2], p.p[3]]); },
    b1: function (p, l) { _boutsEn(p, [p.p[0], p.p[1], l[0], l[1]]); },
    mi: function (p, l, u, precision) {
        var g = p.p, mx = (g[0] + g[2]) / 2, my = (g[1] + g[3]) / 2;
        p.p = g.slice(0, 4);
        // Ramenée près du milieu, la ligne redevient droite.
        if (Math.hypot(l[0] - mx, l[1] - my) >= precision) p.p.push(n1(l[0]), n1(l[1]));
    },
    a: function (p, l, u) {
        var q = Math.atan2(u[1] - nombre(p.y, 0), u[0] - nombre(p.x, 0)) / RAD;
        if (p.m === -1) q = norme(q + 180);
        CRANS_DU_PIVOT.forEach(function (cran) { if (Math.abs(q - cran) < 4) q = cran; });
        p.a = n1(norme(q));
    }
};

/** Le bout `cote` (1 ou -1) de la pièce est tiré en x, dans son repère : l'autre bout ne bouge pas. */
function _etirer(p, cote, x) {
    var w0 = largeurDe(p), w = Math.max(LARGEUR_MIN, w0 / 2 + cote * x), d = cote * (w - w0) / 2;
    var q = S().applique(S().matrice(p), d, 0);
    p.w = n1(w);
    p.x = n1(q[0]);
    p.y = n1(q[1]);
}

/**
 * Le signe dont la poignée `poignee` est glissée au point (x, y) du tableau : une COPIE.
 * @param {number} [precision] - ce que valent 7 px d'écran en unités du tableau (une courbe ramenée au milieu se redresse)
 */
function regle(signe, poignee, x, y, precision) {
    var c = copie(signe), parent = c, Mp = S().matrice(c), p = null;
    for (var i = 0; i < poignee.chemin.length; i++) {
        if (p) { Mp = S().produit(Mp, S().matrice(p)); parent = p; }
        p = piecesDe(parent).filter(function (k) { return k.id === poignee.chemin[i]; })[0];
        if (!p) return c;
    }
    if (!p || !REGLER[poignee.quoi]) return c;
    var l = S().applique(S().inverse(S().produit(Mp, S().matrice(p))), x, y);
    var u = S().applique(S().inverse(Mp), x, y);
    var echelle = Math.abs(Mp[0] * Mp[3] - Mp[1] * Mp[2]) || 1;
    REGLER[poignee.quoi](p, l, u, (precision || 0) / Math.sqrt(echelle) / (nombre(p.s, 1) || 1));
    // La pièce unique d'un signe reste à l'origine du signe : c'est le signe qui se déplace.
    if (parent === c && piecesDe(c).length === 1 && (nombre(p.x, 0) || nombre(p.y, 0))) {
        var q = S().applique(S().matrice(c), p.x, p.y);
        c.x = n1(q[0]); c.y = n1(q[1]);
        p.x = 0; p.y = 0;
    }
    return c;
}

/**
 * Les poignées qu'on peut donner au signe pris dans l'atelier : `{ valeur, choix, fixe }`. `fixe` : la sorte de la
 * pièce décide (un faisceau s'ouvre, un mur s'étire), rien à choisir.
 */
function choixDePoignee(signe) {
    if (!estSigne(signe) || signe.bloc) return null;
    var p = pieceSeule(signe);
    if (!p) return { valeur: signe.pg === 'pivoter' ? 'pivoter' : '', choix: ['', 'pivoter'], fixe: false };
    if (OUVRENT.indexOf(p.t) !== -1) return { valeur: 'ouvrir', choix: ['ouvrir'], fixe: true };
    if (p.t === 'fenetre' || p.t === 'mur') return { valeur: 'etirer', choix: ['etirer'], fixe: true };
    if (p.t === 'tete') return { valeur: 'pivoter', choix: ['pivoter'], fixe: true };
    var choix = ['', 'pivoter'];
    if (typeof p.w === 'number' || p.t === 'ligne') choix.push('etirer');
    return { valeur: choix.indexOf(p.pg) > 0 ? p.pg : '', choix: choix, fixe: false };
}

/** Le signe qui porte la poignée `sorte` ('' : aucune) : une COPIE, ou null si rien ne change ou si ce n'est pas permis. */
function avecPoignee(signe, sorte) {
    var etat = choixDePoignee(signe);
    if (!etat || etat.choix.indexOf(sorte) === -1 || etat.valeur === sorte) return null;   // une sorte qui s'ouvre n'offre qu'elle-même
    var c = copie(signe), cible = pieceSeule(c) || c;
    if (sorte) cible.pg = sorte; else delete cible.pg;
    return c;
}

/** Le signe retourné sur place (le milieu de son cadre ne bouge pas) : une COPIE. */
function retourne(signe) {
    var c = copie(signe), avant = S().centre(signe);
    c.m = -sens(signe);
    var apres = S().centre(c);
    c.x = n1(nombre(c.x, 0) + avant[0] - apres[0]);
    c.y = n1(nombre(c.y, 0) + avant[1] - apres[1]);
    return c;
}

/* ===== ACCROCHER ===== */

function estAccroche(o) {
    return estSigne(o) && (typeof o.acc === 'string' || typeof o.ac1 === 'string' || typeof o.ac2 === 'string');
}

/** Les ids des supports de l'objet. */
function supportsDe(o) {
    return ['acc', 'ac1', 'ac2'].map(function (champ) { return o[champ]; }).filter(function (id) { return typeof id === 'string' && id !== ''; });
}

function index(liste) {
    var parId = {};
    liste.forEach(function (o) { if (o && typeof o.id === 'string') parId[o.id] = o; });
    return parId;
}

/** Un signe fait seulement de traits à la main : il ne s'accroche pas et ne porte rien. */
function estFiliforme(signe) {
    var n = 0, autre = false;
    (function voir(o) { piecesDe(o).forEach(function (p) { if (p.t === 'groupe') voir(p); else if (p.t === 'trait') n++; else autre = true; }); })(signe);
    return n > 0 && !autre;
}

/** L'objet est-il porté, de proche en proche, par l'un des objets `ids` ? */
function estSous(o, parId, ids) {
    var vus = {};
    var monter = function (x, reste) {
        if (!x || reste < 0 || vus[x.id]) return false;
        if (ids.indexOf(x.id) !== -1) return true;
        vus[x.id] = true;
        return supportsDe(x).some(function (id) { return monter(parId[id], reste - 1); });
    };
    return monter(o, 50);
}

function aireDe(signe) {
    var b = S().cadre(signe), s = nombre(signe.s, 1) || 1;
    return (b[2] - b[0]) * (b[3] - b[1]) * s * s;
}

/**
 * Ce sur quoi on peut déposer, du plus petit au plus grand. Mesuré au DÉBUT du geste : rien d'autre ne bouge pendant
 * qu'on vise.
 * @param {Array} liste - les objets du tableau
 * @param {Array} pris - ce qu'on déplace : ni eux, ni ce qu'ils portent, ne sont des supports
 * @param {Function} [montre] - l'objet se voit-il ?
 */
function cibles(liste, pris, montre) {
    var parId = index(liste), ids = pris.map(function (o) { return o.id; });
    return liste.filter(function (o) {
        return estSigne(o) && (!montre || montre(o)) && !ligneSeule(o) && !estFiliforme(o) && !estSous(o, parId, ids);
    }).map(function (o) {
        return { o: o, B: S().cadre(o), T: S().inverse(S().matrice(o)), S: aireDe(o) };
    }).sort(function (a, b) { return a.S - b.S; });
}

function _dedans(c, x, y, marge) {
    var p = S().applique(c.T, x, y), k = marge / (Math.abs(nombre(c.o.s, 1)) || 1);
    return p[0] > c.B[0] - k && p[0] < c.B[2] + k && p[1] > c.B[1] - k && p[1] < c.B[3] + k;
}

/** Le bout `e` (0 ou 1) d'une ligne seule, sur le tableau. */
function boutDe(signe, e) {
    var p = ligneSeule(signe);
    return S().applique(S().produit(S().matrice(signe), S().matrice(p)), p.p[2 * e], p.p[2 * e + 1]);
}

/**
 * Ce que l'objet prendrait pour support s'il était déposé là où il est. Un bout de ligne prend l'objet sous lui ; un
 * texte, l'objet qu'il touche ; un autre objet, le plus petit support plus grand que lui, sous son milieu.
 * @param {number} z - l'agrandissement de la vue (les marges sont en px d'écran)
 * @param {number} [e] - pour une ligne : le bout visé
 * @returns {Object|null} une des `cibles`
 */
function cibleDe(o, C, z, e) {
    if (!estSigne(o) || o.bloc || estFiliforme(o)) return null;
    var trouve = function (L, f) { for (var i = 0; i < L.length; i++) if (f(L[i])) return L[i]; return null; };
    if (ligneSeule(o)) {
        var b = boutDe(o, e || 0);
        return trouve(C, function (c) { return _dedans(c, b[0], b[1], MARGE_DU_BOUT / z); });
    }
    var seule = pieceSeule(o), aire = aireDe(o);
    var portent = C.filter(function (c) { var p = pieceSeule(c.o); return !(p && NE_PORTENT_RIEN.indexOf(p.t) !== -1); });
    if (seule && seule.t === 'texte') {
        var Q = S().coins(o);
        return trouve(portent, function (c) {
            var k = MARGE_DU_TEXTE / z / (Math.abs(nombre(c.o.s, 1)) || 1);
            var L = Q.map(function (q) { return S().applique(c.T, q[0], q[1]); });
            var X = L.map(function (q) { return q[0]; }), Y = L.map(function (q) { return q[1]; });
            return Math.max.apply(null, X) > c.B[0] - k && Math.min.apply(null, X) < c.B[2] + k && Math.max.apply(null, Y) > c.B[1] - k && Math.min.apply(null, Y) < c.B[3] + k;
        });
    }
    var m = S().centre(o);
    return trouve(portent, function (c) { return c.S > aire * PLUS_GRAND && _dedans(c, m[0], m[1], 0); });
}

/** Les supports que vise l'objet là où il est (pour les marquer pendant le geste). `bouts` : ceux d'une ligne qu'on juge. */
function visee(o, C, z, bouts) {
    var L = ligneSeule(o) ? (bouts || [0, 1]).map(function (e) { return cibleDe(o, C, z, e); }) : [cibleDe(o, C, z)];
    return L.filter(Boolean).map(function (c) { return c.o; });
}

/** ⚠ Finit la copie `o` : la voilà accrochée au support `t`, à la pose qu'elle a maintenant. */
function accrocher(o, t) {
    var q = S().applique(S().inverse(S().matrice(t)), nombre(o.x, 0), nombre(o.y, 0));
    o.acc = t.id;
    o.ap = [n2(q[0]), n2(q[1]), n1(norme(sens(t) * (nombre(o.a, 0) - nombre(t.a, 0)))), sens(o) * sens(t)];
    return o;
}

function _accrocherLeBout(o, e, t) {
    var b = boutDe(o, e), q = S().applique(S().inverse(S().matrice(t)), b[0], b[1]);
    var ab = Array.isArray(o.ab) && o.ab.length === 4 ? o.ab.slice() : [0, 0, 0, 0];
    ab[2 * e] = n2(q[0]); ab[2 * e + 1] = n2(q[1]);
    o['ac' + (e + 1)] = t.id;
    o.ab = ab;
}

function _libererLeBout(o, e) {
    delete o['ac' + (e + 1)];
    if (o.ac1 === undefined && o.ac2 === undefined) delete o.ab;
}

/**
 * ⚠ Finit la copie `o`, qu'on vient de lâcher : accrochée à ce qui est sous elle, ou décrochée s'il n'y a rien.
 * @param {Array} [bouts] - pour une ligne, les bouts qu'on juge (les deux si elle a été déplacée entière)
 */
function deposer(o, C, z, bouts) {
    if (!estSigne(o)) return o;
    if (ligneSeule(o)) {
        (bouts || [0, 1]).forEach(function (e) {
            var c = cibleDe(o, C, z, e);
            if (c) _accrocherLeBout(o, e, c.o); else _libererLeBout(o, e);
        });
        delete o.acc; delete o.ap;
        return o;
    }
    var c = cibleDe(o, C, z);
    if (c) accrocher(o, c.o); else { delete o.acc; delete o.ap; }
    delete o.ac1; delete o.ac2; delete o.ab;
    return o;
}

/**
 * ⚠ Finit la copie `o`, qu'on vient de tourner, d'agrandir, de régler ou de copier : elle garde ses supports, à la
 * pose qu'elle a maintenant.
 */
function raccrocher(o, parId) {
    if (!estSigne(o)) return o;
    if (typeof o.acc === 'string' && parId[o.acc] && parId[o.acc] !== o) accrocher(o, parId[o.acc]);
    if (ligneSeule(o)) [0, 1].forEach(function (e) {
        var t = parId[o['ac' + (e + 1)]];
        if (t && t !== o) _accrocherLeBout(o, e, t);
    });
    return o;
}

/** L'objet sans aucun accrochage : une COPIE, ou null s'il n'était accroché à rien. */
function decroche(o) {
    if (!estAccroche(o)) return null;
    return S().sansAccroche(copie(o));
}

/**
 * L'objet remis à sa place sur ses supports tels qu'ils sont maintenant : une COPIE s'il bouge, lui-même sinon.
 * @param {Function} de - id → le support, tel qu'il est maintenant (ou rien)
 */
function pose(o, de) {
    var c = _poseSurSonSupport(o, de);
    var N = _boutsSurLeursSupports(o, de);
    if (N) {
        c = c || copie(o);
        _boutsEn(pieceSeule(c), N);
    }
    return c || o;
}

/** Le signe accroché, remis sur son support : une copie s'il bouge, rien sinon. */
function _poseSurSonSupport(o, de) {
    if (typeof o.acc !== 'string' || !Array.isArray(o.ap) || o.ap.length !== 4) return null;
    var t = de(o.acc);
    if (!t || t.id === o.id || !estSigne(t)) return null;
    var q = S().applique(S().matrice(t), o.ap[0], o.ap[1]);
    var m = sens(t) * (o.ap[3] === -1 ? -1 : 1), a = n1(norme(nombre(t.a, 0) + sens(t) * o.ap[2]));
    var loin = Math.abs(q[0] - nombre(o.x, 0)) > 0.05 || Math.abs(q[1] - nombre(o.y, 0)) > 0.05;
    if (!loin && m === sens(o) && Math.abs(norme(a - nombre(o.a, 0))) <= 0.05) return null;
    var c = copie(o);
    c.x = n1(q[0]); c.y = n1(q[1]); c.m = m; c.a = a;
    return c;
}

/** Les bouts d'une ligne seule, remis sur leurs supports : les quatre nombres s'ils bougent, rien sinon. */
function _boutsSurLeursSupports(o, de) {
    var ligne = ligneSeule(o);
    if (!ligne || !Array.isArray(o.ab) || o.ab.length !== 4) return null;
    var versLaLigne = S().inverse(S().produit(S().matrice(o), S().matrice(ligne)));
    var N = ligne.p.slice(0, 4), bouge = false;
    [0, 1].forEach(function (e) {
        var s = de(o['ac' + (e + 1)]);
        if (!s || s.id === o.id || !estSigne(s)) return;
        var ici = S().applique(S().matrice(s), o.ab[2 * e], o.ab[2 * e + 1]);
        var r = S().applique(versLaLigne, ici[0], ici[1]);
        if (Math.abs(r[0] - N[2 * e]) > 0.05 || Math.abs(r[1] - N[2 * e + 1]) > 0.05) bouge = true;
        N[2 * e] = r[0]; N[2 * e + 1] = r[1];
    });
    return bouge ? N : null;
}

/**
 * Ceux qui suivent : les objets de la liste portés, de proche en proche, par l'un des `pris`, sans être pris
 * eux-mêmes. Un support y précède toujours ce qu'il porte.
 */
function suiveurs(liste, pris) {
    var dedans = {}, L = [], ajoute = true;
    pris.forEach(function (o) { dedans[o.id] = true; });
    while (ajoute) {
        ajoute = false;
        for (var i = 0; i < liste.length; i++) {
            var o = liste[i];
            if (!estAccroche(o) || dedans[o.id]) continue;
            if (supportsDe(o).some(function (id) { return dedans[id]; })) { dedans[o.id] = true; L.push(o); ajoute = true; }
        }
    }
    return L;
}

/**
 * Les suiveurs, remis à leur place : dans l'ordre de `ceuxQuiSuivent`, chacun une copie s'il bouge, lui-même sinon.
 * @param {Array} ceuxQuiSuivent - rendu par `suiveurs`
 * @param {Array} avant - les objets pris, tels qu'ils étaient
 * @param {Array} apres - les mêmes, tels qu'ils sont maintenant
 * @param {Object} parId - tous les objets du tableau, par id
 */
function poses(ceuxQuiSuivent, avant, apres, parId) {
    var maintenant = {};
    avant.forEach(function (o, i) { maintenant[o.id] = apres[i]; });
    var de = function (id) { return maintenant[id] || parId[id]; };
    return ceuxQuiSuivent.map(function (o) {
        var p = pose(o, de);
        maintenant[o.id] = p;
        return p;
    });
}

/* ===== L'AIMANT ===== */

function _reperes(b, k) { return [(b[k] + b[k + 2]) / 2, b[k], b[k + 2]]; }   // le milieu, puis les deux bords

/**
 * Le décalage qui aligne la boîte `B` (ce qu'on déplace, déjà à sa place du moment) sur le voisin le plus proche.
 * @param {Array} B - [x1, y1, x2, y2], en unités du tableau
 * @param {Array} voisines - les boîtes des voisins visibles
 * @param {number} z - l'agrandissement de la vue
 * @returns {{dx: number, dy: number, guides: Array}} `guides` : `[{ k, v, a, b }]`, k = 0 : un trait vertical en x = v, de y = a à y = b
 */
function aimante(B, voisines, z) {
    var seuil = AIMANT / z, loin = VOISIN / z, d = [0, 0], G = [];
    var L = voisines.filter(function (b) {
        return Math.hypot(Math.max(b[0] - B[2], B[0] - b[2], 0), Math.max(b[1] - B[3], B[1] - b[3], 0)) < loin;
    });
    [0, 1].forEach(function (k) {
        var m = null, miens = _reperes(B, k);
        L.forEach(function (b) {
            _reperes(b, k).forEach(function (v, i) {
                miens.forEach(function (a, j) {
                    if (!i !== !j) return;   // un bord ne vise pas un milieu
                    var q = v - a;
                    // À égalité, le milieu passe d'abord.
                    if (Math.abs(q) <= seuil && (!m || Math.abs(q) < Math.abs(m.q) - (i ? 0.01 : -0.01))) m = { q: q, v: v, i: i };
                });
            });
        });
        if (m) { d[k] = m.q; G.push(m); m.k = k; }
    });
    var N = [B[0] + d[0], B[1] + d[1], B[2] + d[0], B[3] + d[1]];
    return { dx: d[0], dy: d[1], guides: G.map(function (m) {
        var k = m.k, l = 1 - k;
        var alignees = [N].concat(L.filter(function (b) {
            return (m.i ? [b[k], b[k + 2]] : [(b[k] + b[k + 2]) / 2]).some(function (q) { return Math.abs(q - m.v) < 0.05; });
        }));
        return { k: k, v: m.v, a: Math.min.apply(null, alignees.map(function (b) { return b[l]; })), b: Math.max.apply(null, alignees.map(function (b) { return b[l + 2]; })) };
    }) };
}

window.TableauBlancReglages = {
    AIMANT: AIMANT,
    VOISIN: VOISIN,
    pieceSeule: pieceSeule,
    ligneSeule: ligneSeule,
    poignees: poignees,
    regle: regle,
    choixDePoignee: choixDePoignee,
    avecPoignee: avecPoignee,
    retourne: retourne,
    estAccroche: estAccroche,
    estFiliforme: estFiliforme,
    index: index,
    cibles: cibles,
    cibleDe: cibleDe,
    visee: visee,
    boutDe: boutDe,
    accrocher: accrocher,
    deposer: deposer,
    raccrocher: raccrocher,
    decroche: decroche,
    pose: pose,
    suiveurs: suiveurs,
    poses: poses,
    aimante: aimante
};

})();
