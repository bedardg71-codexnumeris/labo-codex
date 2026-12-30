/* ===============================
   MODULE TABLEAU-BLANC-PLANCHE-PLAN — où va chaque image sur les feuilles de la planche (lot D-c, 29 déc. 2026)

   Fonctions PURES, sans écran : la fenêtre d'aperçu (js/tableau-blanc-planche-ui.js) et le PDF
   (js/tableau-blanc-export.js) lisent le même plan, l'un ne peut donc pas montrer autre chose que l'autre.

   Un arrangement : { sens: 'v'|'h', rang: 1|2|3, ordre: [i, …], largeurs: { i: points }, dehors: [i, …] }
     i : le rang du marqueur dans le film, à partir de 0 ; il garde son numéro où qu'on le mette.
     largeurs : seulement les images dimensionnées à la main ; les autres suivent « Images par rangée ».
   Les images se suivent en rangées, dans l'ordre, et passent à la rangée ou à la feuille suivante : jamais l'une sur
   l'autre. `formes[i]` : la hauteur d'une image divisée par sa largeur. Tout est en points (72 par pouce).
   Chaque geste rend un NOUVEL arrangement.

   Banc : tests/unit/tableau-blanc-planche-plan.test.js.
   =============================== */

(function () {
'use strict';

var LETTRE = { petit: 612, grand: 792 };
var MARGE = 36;
var ENTETE = 62;            // sur la première feuille : le nom du tableau, la date, la vidéo
var LIGNE = 20;             // « Marqueur 3 · 1:05 », au-dessus de son image
var ECART = 14;
var PART_MIN = 0.2;         // de la largeur utile
var PAS = 0.1;              // « Agrandir », « Réduire »
var AIMANT = 9;             // points : une largeur proche d'un cran s'y pose

function depart(nombre) {
    var ordre = [];
    for (var i = 0; i < nombre; i++) ordre.push(i);
    return { sens: 'v', rang: 1, ordre: ordre, largeurs: {}, dehors: [] };
}

function avec(a, champs) {
    return Object.assign({ sens: a.sens, rang: a.rang, ordre: a.ordre.slice(), largeurs: Object.assign({}, a.largeurs), dehors: a.dehors.slice() }, champs);
}

function feuille(a) {
    return a.sens === 'h' ? { largeur: LETTRE.grand, hauteur: LETTRE.petit } : { largeur: LETTRE.petit, hauteur: LETTRE.grand };
}
function utile(a) { return feuille(a).largeur - 2 * MARGE; }

/** La plus grande largeur d'une image de cette forme : elle tient sur la première feuille, sous l'en-tête. */
function plusLarge(a, forme) {
    return Math.min(utile(a), (feuille(a).hauteur - 2 * MARGE - ENTETE - LIGNE) / forme);
}
function plusPetite(a, forme) { return Math.min(utile(a) * PART_MIN, plusLarge(a, forme)); }
function borner(a, forme, l) { return Math.max(plusPetite(a, forme), Math.min(plusLarge(a, forme), l)); }

/** La largeur d'une image quand il y en a `n` par rangée. Une par rangée, en portrait : deux tiennent sur la feuille. */
function enRangee(a, forme, n) {
    var l = (utile(a) - ECART * (n - 1)) / n;
    if (n === 1 && a.sens === 'v') l = Math.min(l, ((feuille(a).hauteur - 2 * MARGE - ENTETE - ECART) / 2 - LIGNE) / forme);
    return Math.min(l, plusLarge(a, forme));
}

function largeurDe(a, formes, i) {
    var l = a.largeurs[i];
    return l === undefined ? enRangee(a, formes[i], a.rang) : borner(a, formes[i], l);
}

/** La taille du titre d'une image : 12 points, moins pour une petite, dont il déborderait. */
function tailleDuTitre(l) { return Math.max(8, Math.min(12, l / 11)); }

/**
 * Où va chaque image.
 * @returns {{places: Object<number, {page: number, x: number, y: number, l: number, h: number}>, pages: number}} `y` et `h`
 *   comptent la ligne de titre, au-dessus de l'image
 */
function placer(a, formes) {
    var f = feuille(a), places = {}, page = 0, x = MARGE, y = MARGE + ENTETE, haut = 0;
    a.ordre.forEach(function (i) {
        var l = largeurDe(a, formes, i), h = l * formes[i] + LIGNE;
        if (x > MARGE && x + l > f.largeur - MARGE + 0.5) { x = MARGE; y += haut + ECART; haut = 0; }
        if (y + h > f.hauteur - MARGE + 0.5) { page++; x = MARGE; y = MARGE; haut = 0; }
        places[i] = { page: page, x: x, y: y, l: l, h: h };
        x += l + ECART;
        haut = Math.max(haut, h);
    });
    return { places: places, pages: page + 1 };
}

/* ----- les gestes ----- */

/** Une largeur choisie à la main, posée sur un cran proche : de une à quatre par rangée, les deux tiers, la pleine largeur. */
function aimanter(a, forme, l) {
    var u = utile(a), crans = [1, 2, 3, 4].map(function (n) { return (u - ECART * (n - 1)) / n; });
    crans.push((2 * u - ECART) / 3, enRangee(a, forme, 1), plusLarge(a, forme));
    l = borner(a, forme, l);
    var pres = crans.filter(function (c) { return Math.abs(c - l) < AIMANT; })
        .sort(function (c, d) { return Math.abs(c - l) - Math.abs(d - l); });
    return pres.length ? borner(a, forme, pres[0]) : l;
}

function dimensionner(a, formes, i, l) {
    var b = avec(a);
    b.largeurs[i] = borner(a, formes[i], l);
    return b;
}
/** « Agrandir » (sens 1), « Réduire » (sens -1). */
function changerDUnPas(a, formes, i, sens) { return dimensionner(a, formes, i, largeurDe(a, formes, i) + sens * PAS * utile(a)); }

/** L'image `i` prend la place `ou` parmi les autres. */
function mettreA(a, i, ou) {
    var ordre = a.ordre.filter(function (j) { return j !== i; });
    ordre.splice(Math.max(0, Math.min(ordre.length, ou)), 0, i);
    return avec(a, { ordre: ordre });
}
/** La place, parmi les autres, d'une image tenue au point (x, y) de la feuille `page`, dans l'ordre de lecture. */
function placeVisee(a, places, i, page, x, y) {
    var autres = a.ordre.filter(function (j) { return j !== i; });
    var k = autres.findIndex(function (j) {
        var o = places[j];
        if (o.page !== page) return o.page > page;
        if (y < o.y) return true;
        return y <= o.y + o.h && x < o.x + o.l / 2;
    });
    return k < 0 ? autres.length : k;
}

function retirer(a, i) {
    if (a.ordre.length < 2 || a.ordre.indexOf(i) < 0) return a;
    var b = avec(a, { ordre: a.ordre.filter(function (j) { return j !== i; }) });
    delete b.largeurs[i];
    b.dehors.push(i);
    b.dehors.sort(function (j, k) { return j - k; });
    return b;
}
/** Revient devant la première image qui la suit dans le film. */
function remettre(a, i) {
    if (a.dehors.indexOf(i) < 0) return a;
    var ou = a.ordre.findIndex(function (j) { return j > i; });
    var b = avec(a, { dehors: a.dehors.filter(function (j) { return j !== i; }) });
    b.ordre.splice(ou < 0 ? b.ordre.length : ou, 0, i);
    return b;
}

function parRangee(a, n) { return avec(a, { rang: n, largeurs: {} }); }
/** Portrait ou paysage : une image dimensionnée à la main garde sa part de la largeur. */
function tourner(a, sens) {
    var b = avec(a, { sens: sens }), f = utile(b) / utile(a);
    Object.keys(b.largeurs).forEach(function (i) { b.largeurs[i] *= f; });
    return b;
}

function pareils(a, b) { return JSON.stringify(a) === JSON.stringify(b); }

window.TableauBlancPlanchePlan = {
    MARGE: MARGE, ENTETE: ENTETE, LIGNE: LIGNE, ECART: ECART,
    depart: depart, feuille: feuille, utile: utile,
    plusLarge: plusLarge, plusPetite: plusPetite, largeurDe: largeurDe, tailleDuTitre: tailleDuTitre, placer: placer,
    aimanter: aimanter, dimensionner: dimensionner, changerDUnPas: changerDUnPas,
    mettreA: mettreA, placeVisee: placeVisee, retirer: retirer, remettre: remettre, parRangee: parRangee, tourner: tourner, pareils: pareils
};

})();
