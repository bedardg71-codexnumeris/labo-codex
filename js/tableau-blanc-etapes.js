/* ===============================
   MODULE TABLEAU-BLANC-ETAPES — les étapes d'un schéma (tableau blanc, lot E2-c, 31 déc. 2026)

   Module PUR : aucune base, aucun écran, aucun geste. js/tableau-blanc-objets.js en fait des gestes (un seul Annuler
   chaque fois), js/tableau-blanc-signes.js garde la forme d'une note et dessine.

   LE TEMPS = UNE SUITE D'ÉTAPES DU MÊME SCHÉMA (décidé le 27 déc. 2026) : les mêmes objets, placés, réglés, présents
   ou absents à chaque étape. Couleur, texte et nom sont communs à toutes. Pas de ligne de temps.

   DEUX ENDROITS, UNE SEULE NOTE (`TableauBlancSignes.note`) :
   1. DANS L'ATELIER, on compose. Chaque signe de la surface porte `ne` (sa note à chaque étape) et `se` (l'étape
      montrée, la même pour tous) ; ses pièces portent leur `ne` elles aussi. Les champs du signe sont ceux de l'étape
      montrée : on la NOTE avant d'en montrer une autre. Un signe posé depuis est absent des étapes d'avant.
      Un trait du stylo ou un texte de la barre n'a pas de note : il est le même à toutes les étapes, tant qu'il
      n'est pas groupé dans un signe.
   2. SUR UN TABLEAU, on joue. « Garder comme schéma » fait de ce qui est pris un schéma qui porte `etapes` (leur
      nombre) et `et` (celle qui est montrée) ; ses pièces portent `ne`. Verrouillé, il ne se retouche pas : rien à noter.
      « Déverrouiller » le fige à l'étape montrée (`TableauBlancSignes.liberer`).
   Tout rend des COPIES.

   Banc : tests/unit/tableau-blanc-etapes.test.js.
   =============================== */

(function () {
'use strict';

var MAX = 60;       // autant d'étapes au plus (la borne d'un fichier reçu : LIMITES.etapes)
var DUREE = 700;    // ms : le glissement d'une étape à l'autre

function S() { return window.TableauBlancSignes; }
function estSigne(o) { return !!o && o.k === 'signe' && Array.isArray(o.pieces); }
function piecesDe(o) { return o && Array.isArray(o.pieces) ? o.pieces.filter(function (p) { return !!p && typeof p === 'object'; }) : []; }
function norme(a) { return ((a + 180) % 360 + 360) % 360 - 180; }

/* ===== DANS L'ATELIER : les signes de la surface ===== */

/** Où en est la surface : `{ n, j }` (le nombre d'étapes, celle qui est montrée), ou null si elle n'en a pas. */
function etat(liste) {
    for (var i = 0; i < liste.length; i++) {
        var o = liste[i];
        if (estSigne(o) && Array.isArray(o.ne) && o.ne.length >= 2 && typeof o.se === 'number') return { n: Math.min(o.ne.length, MAX), j: Math.max(0, Math.min(o.ne.length - 1, o.se)) };
    }
    return null;
}

/** ⚠ Change `o` : ses notes ont `n` cases. Sans notes, il est NEUF : présent d'ici la fin, absent avant (`neuf`), ou partout. */
function _assurer(o, n, j, neuf) {
    if (!Array.isArray(o.ne) || o.ne.length !== n) {
        var r = S().note(o), ancien = Array.isArray(o.ne) ? o.ne : null;
        o.ne = [];
        for (var i = 0; i < n; i++) {
            var q = ancien && ancien[i] ? ancien[i] : JSON.parse(JSON.stringify(r));
            if (!ancien && neuf && i < j) q.cache = 1;
            o.ne.push(q);
        }
    }
    // Un schéma posé dans l'atelier garde SES étapes : ses pièces ne prennent pas celles de la surface.
    if (!S().nombreDEtapes(o)) piecesDe(o).forEach(function (p) { _assurer(p, n, j, false); });
}

/** ⚠ Change `o` : l'étape `j` est notée telle qu'il est maintenant, pièces comprises. */
function _noter(o, j) {
    o.ne[j] = S().note(o);
    if (!S().nombreDEtapes(o)) piecesDe(o).forEach(function (p) { _noter(p, j); });
}

/** ⚠ Change `o` : il prend l'étape `j`. Un schéma qui a ses propres étapes ne les joue pas ici : il reste tel qu'on le voit. */
function _montrer(o, j) {
    S().mettre(o, o.ne[j]);
    if (S().nombreDEtapes(o)) return;
    piecesDe(o).forEach(function (p) { if (Array.isArray(p.ne) && p.ne[j]) _montrer(p, j); });
}

/** Les signes de la liste, chacun avec sa copie prête à changer : `[{ avant, apres }]`. */
function _copies(liste) {
    return liste.filter(estSigne).map(function (o) { return { avant: o, apres: JSON.parse(JSON.stringify(o)) }; });
}

/** Chaque copie a ses `n` notes et l'étape `j` y est notée. */
function _aJour(paires, n, j) {
    paires.forEach(function (p) {
        _assurer(p.apres, n, j, true);
        _noter(p.apres, j);
    });
}

/**
 * « + Étape » : une étape de plus, juste après celle qui est montrée, et qui lui est pareille. On y passe.
 * @returns {Array|null} les paires à échanger ; null s'il n'y a aucun signe, ou déjà trop d'étapes
 */
function ajouter(liste) {
    var e = etat(liste) || { n: 1, j: 0 }, paires = _copies(liste);
    if (!paires.length || e.n >= MAX) return null;
    _aJour(paires, e.n, e.j);
    paires.forEach(function (p) {
        (function doubler(o) {
            o.ne.splice(e.j + 1, 0, JSON.parse(JSON.stringify(o.ne[e.j])));
            if (!S().nombreDEtapes(o)) piecesDe(o).forEach(doubler);
        })(p.apres);
        p.apres.se = e.j + 1;
    });
    return paires;
}

/** ⚠ Change `o` : plus aucune note de la surface, ni absence ; un schéma garde ses propres étapes. */
function _sansNotes(o) {
    delete o.ne; delete o.se; delete o.cache;
    if (!S().nombreDEtapes(o)) piecesDe(o).forEach(_sansNotes);
}

/**
 * « Supprimer l'étape » : celle qui est montrée s'en va ; on montre la suivante, ou la dernière. À une seule étape,
 * la surface n'en a plus : tout ce qui était absent redevient présent (rien n'est perdu).
 * @returns {Array|null}
 */
function retirer(liste) {
    var e = etat(liste);
    if (!e) return null;
    var paires = _copies(liste), j = Math.min(e.j, e.n - 2);
    _aJour(paires, e.n, e.j);
    paires.forEach(function (p) {
        (function oter(o) {
            o.ne.splice(e.j, 1);
            if (!S().nombreDEtapes(o)) piecesDe(o).forEach(oter);
        })(p.apres);
        _montrer(p.apres, j);
        p.apres.se = j;
        if (e.n === 2) _sansNotes(p.apres);
    });
    return paires;
}

/**
 * Passer à l'étape `j` : celle qu'on quitte est notée, l'autre est montrée.
 * @returns {Array|null} null si la surface n'a pas d'étapes, ou pas celle-là
 */
function aller(liste, j) {
    var e = etat(liste);
    if (!e || !(j >= 0 && j < e.n) || j === e.j) return null;
    var paires = _copies(liste);
    _aJour(paires, e.n, e.j);
    paires.forEach(function (p) { _montrer(p.apres, j); p.apres.se = j; });
    return paires;
}

/** « Cacher à cette étape » : ces signes sont absents de l'étape montrée. Seulement quand la surface a des étapes. */
function cacher(liste, objets) {
    if (!etat(liste)) return null;
    var paires = objets.filter(function (o) { return estSigne(o) && !o.cache; }).map(function (o) {
        return { avant: o, apres: Object.assign(JSON.parse(JSON.stringify(o)), { cache: 1 }) };
    });
    return paires.length ? paires : null;
}

/** Les signes absents de l'étape montrée. */
function absents(liste) { return liste.filter(function (o) { return estSigne(o) && !!o.cache; }); }

/** Remontre un signe absent : la paire à échanger, ou null. */
function remontrer(liste, id) {
    var o = absents(liste).filter(function (x) { return x.id === id; })[0];
    if (!o) return null;
    var c = JSON.parse(JSON.stringify(o));
    delete c.cache;
    return [{ avant: o, apres: c }];
}

/**
 * ⚠ Finit `o`, un signe que l'atelier vient de faire de plusieurs autres (grouper, dégrouper) : il est présent à
 * toutes les étapes de la surface, pareil à lui-même. Sans étapes sur la surface, il n'en porte aucune trace.
 */
function commeMembre(o, liste) {
    var e = etat(liste);
    _sansNotes(o);
    if (!e) return o;
    _assurer(o, e.n, e.j, false);
    o.se = e.j;
    return o;
}

/* ===== DE L'ATELIER AU SCHÉMA ===== */

/** Deux arbres de pièces ont-ils la même forme (mêmes ids, mêmes sortes, dans le même ordre) ? */
function _memeForme(a, b) {
    var A = piecesDe(a), B = piecesDe(b);
    return A.length === B.length && A.every(function (p, i) { return p.id === B[i].id && p.t === B[i].t && _memeForme(p, B[i]); });
}

/**
 * Le schéma à étapes fait des signes pris dans l'atelier.
 * @param {Array} pris - ce qui est pris, tel qu'il est sur la surface (avec ses notes)
 * @param {Array} liste - toute la surface (pour savoir où elle en est)
 * @param {function(Array): Object|null} grouper - fait UN schéma d'une liste d'objets (`TableauBlancAtelier.grouper`)
 * @returns {Object|null} le schéma, avec `etapes`, `et` et les notes de ses pièces ; null si la surface n'a pas
 *   d'étapes, ou si les étapes ne donnent pas toutes un schéma de la même forme (il se garde alors sans étapes)
 */
function schema(pris, liste, grouper) {
    var e = etat(liste);
    if (!e) return null;
    var paires = _copies(pris);
    if (!paires.length) return null;
    _aJour(paires, e.n, e.j);
    var signes = [];
    for (var j = 0; j < e.n; j++) {
        var objets = pris.map(function (o) {
            var p = paires.filter(function (x) { return x.avant === o; })[0];
            if (!p) return o;   // un trait, un texte : le même à toutes les étapes
            var c = JSON.parse(JSON.stringify(p.apres));
            _montrer(c, j);
            // Un schéma pris dans un schéma n'y joue plus ses propres étapes : « Grouper » ne garde ni leur nombre ni
            // celle qui est montrée, et ses pièces sont notées plus bas telles qu'on les voit.
            _sansNotes(c);
            if (p.apres.ne[j].cache) c.cache = 1;
            return c;
        });
        signes.push(grouper(objets));
    }
    var montre = signes[e.j];
    if (!montre || signes.some(function (s) { return !s || !_memeForme(s, montre); })) return null;
    (function noter(o, lesAutres, niveau) {
        piecesDe(o).forEach(function (p, i) {
            p.ne = lesAutres.map(function (autre, j) {
                var q = piecesDe(autre)[i], r = S().note(q);
                // Chaque étape a été groupée autour de SON milieu : ses pièces sont ramenées au milieu de celle qui est montrée.
                if (niveau === 0) {
                    r.x = Math.round(((r.x || 0) + signes[j].x - montre.x) * 10) / 10;
                    r.y = Math.round(((r.y || 0) + signes[j].y - montre.y) * 10) / 10;
                }
                return r;
            });
            noter(p, lesAutres.map(function (autre) { return piecesDe(autre)[i]; }), niveau + 1);
        });
    })(montre, signes, 0);
    montre.etapes = e.n;
    montre.et = e.j;
    return montre;
}

/* ===== SUR UN TABLEAU : jouer ===== */

/** Le schéma à étapes qu'on joue : celui qui est pris, sinon le premier de la liste ; null s'il n'y en a pas. */
function porteur(liste, pris) {
    var L = liste.filter(function (o) { return estSigne(o) && S().nombreDEtapes(o) > 0; });
    return L.filter(function (o) { return pris.indexOf(o) !== -1; })[0] || L[0] || null;
}

/** L'étape montrée d'un schéma, dans ses bornes. */
function montree(signe) {
    var n = S().nombreDEtapes(signe), j = typeof signe.et === 'number' ? Math.floor(signe.et) : 0;
    return Math.max(0, Math.min(n - 1, j));
}

/* ===== ENTRE DEUX ÉTAPES : le glissement ===== */

function _entreDeuxNombres(a, b, u) { return a + (b - a) * u; }

/** ⚠ Change `o` : absent s'il l'est des deux côtés ; sinon, ce qui paraît ou disparaît est plus ou moins opaque (`op`). */
function _fondu(o, a, b, u) {
    delete o.cache; delete o.op;
    if (a.cache && b.cache) o.cache = 1;
    else if (a.cache) o.op = u;
    else if (b.cache) o.op = 1 - u;
}

/** ⚠ Change `o` (une copie) : entre `a` et `b`, deux états de la même pièce. Ce qui paraît ou disparaît le fait sur place, en fondu. */
function _entre(o, a, b, u) {
    var A = a.cache ? b : a, B = b.cache ? a : b;
    _fondu(o, a, b, u);
    ['x', 'y', 's', 'w', 'h', 'o', 'l', 'v'].forEach(function (k) {
        if (typeof A[k] === 'number' && typeof B[k] === 'number') o[k] = _entreDeuxNombres(A[k], B[k], u);
    });
    if (typeof A.a === 'number' && typeof B.a === 'number') o.a = A.a + norme(B.a - A.a) * u;
    o.m = (u < 0.5 ? A : B).m === -1 ? -1 : 1;
    if (Array.isArray(A.p) && Array.isArray(B.p)) {
        o.p = A.p.length === B.p.length ? A.p.map(function (v, i) { return _entreDeuxNombres(v, B.p[i], u); }) : (u < 0.5 ? A : B).p.slice();
    }
    var P = piecesDe(o), PA = piecesDe(a), PB = piecesDe(b);
    if (PA.length === P.length && PB.length === P.length) P.forEach(function (p, i) { _entre(p, PA[i], PB[i], u); });
}

/**
 * Le signe entre deux de ses états (deux étapes), à la part `u` du chemin (0 : `a`, 1 : `b`) : une COPIE, jamais écrite.
 * L'allure : lente au départ et à l'arrivée.
 */
function entre(a, b, u) {
    var v = Math.max(0, Math.min(1, u)), douce = v * v * (3 - 2 * v);
    var c = JSON.parse(JSON.stringify(b));
    _entre(c, a, b, douce);
    return c;
}

window.TableauBlancEtapes = {
    MAX: MAX,
    DUREE: DUREE,
    etat: etat,
    ajouter: ajouter,
    retirer: retirer,
    aller: aller,
    cacher: cacher,
    absents: absents,
    remontrer: remontrer,
    commeMembre: commeMembre,
    schema: schema,
    porteur: porteur,
    montree: montree,
    entre: entre
};

})();
