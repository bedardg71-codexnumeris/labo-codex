/* ===============================
   MODULE TABLEAU-BLANC-CONTENU — ce qu'un tableau vide contient (tableau blanc, lot B, 28 déc. 2026)

   Module PUR : aucune base, aucun écran. Il dit la forme du contenu d'un tableau, ce qu'on y ajoute, ce qu'on en
   retire, et comment un geste se défait.

   LA FORME. `{ version: 1, objets: [] }`, dans l'ordre d'empilement. Chaque objet porte un `id` stable et un type
   (`k`). Ce lot ne connaît que le trait :
       { id, k: 'trait', o: 'stylo' | 'surligneur', c: '#rrggbb', e: épaisseur, p: [x, y, pression, x, y, pression…] }
   Les coordonnées sont en unités du tableau (1 = un pixel à 100 %), à une décimale. La pression va de 0 à 100 ;
   0 : le pointeur n'en donnait pas (souris, doigt). L'épaisseur est celle de la glissière d'Annoter.
   Deux noms sont RÉSERVÉS pour les lots suivants et ne servent pas ici : `sur` (l'objet auquel un trait est attaché)
   et `t` (l'instant d'une vidéo).

   ⛔ UN TYPE INCONNU EST GARDÉ TEL QUEL. Un codex écrit par une version plus récente peut porter des objets que
   celle-ci ne sait pas dessiner : ils restent dans la liste, à leur rang, et ne sont ni dessinés ni touchés par la
   gomme. Seul « Effacer le tableau » les emporte, avec le reste (Annuler les remet).

   Banc : tests/unit/tableau-blanc-contenu.test.js.
   =============================== */

(function () {
'use strict';

var VERSION = 1;
var FONDS = ['vierge', 'ligne', 'quadrille', 'pointille'];
var OUTILS_DU_TRAIT = ['stylo', 'surligneur'];

/** Un contenu neuf. */
function vide() {
    return { version: VERSION, objets: [] };
}

/**
 * Un contenu lu de la base, rendu sûr à manier : une COPIE (la valeur lue reste celle de la base), dont `objets` est
 * une liste. Ce qui n'est pas un objet à `id` en sort ; un objet d'un type inconnu y reste. Une valeur absente ou
 * abîmée donne un contenu vide. Les propriétés que ce module ne connaît pas (une version plus récente) sont gardées.
 */
function normaliser(valeur) {
    if (!valeur || typeof valeur !== 'object' || Array.isArray(valeur)) return vide();
    var copie = JSON.parse(JSON.stringify(valeur));
    if (typeof copie.version !== 'number') copie.version = VERSION;
    copie.objets = (Array.isArray(copie.objets) ? copie.objets : []).filter(function (o) {
        return !!o && typeof o === 'object' && !Array.isArray(o) && (typeof o.id === 'string' || typeof o.id === 'number') && o.id !== '';
    });
    return copie;
}

/** Le fond d'un tableau : l'un des quatre connus, sinon vierge. */
function fondConnu(fond) {
    return FONDS.indexOf(fond) !== -1 ? fond : FONDS[0];
}

/** Un objet que ce lot sait dessiner : un trait du stylo ou du surligneur, avec au moins un point entier. */
function estTrait(o) {
    return !!o && o.k === 'trait' && Array.isArray(o.p) && o.p.length >= 3 && o.p.length % 3 === 0;
}

function _arrondi(v) { return Math.round(v * 10) / 10; }

/**
 * Un trait neuf, sans point.
 * @param {{id: string, outil: string, couleur: string, epaisseur: number}} options
 */
function nouveauTrait(options) {
    return {
        id: options.id,
        k: 'trait',
        o: OUTILS_DU_TRAIT.indexOf(options.outil) !== -1 ? options.outil : OUTILS_DU_TRAIT[0],
        c: String(options.couleur || '#000000'),
        e: options.epaisseur > 0 ? options.epaisseur : 2,
        p: []
    };
}

/**
 * Ajoute un point au trait. Un point posé à moins de 0,05 unité du précédent n'ajoute rien (le capteur qui tremble).
 * @param {Object} trait
 * @param {number} x - en unités du tableau
 * @param {number} y
 * @param {number} pression - de 0 à 1 ; 0 ou absente : sans pression
 * @returns {boolean} vrai si le point est entré
 */
function ajouterPoint(trait, x, y, pression) {
    var p = trait.p;
    var ax = _arrondi(x), ay = _arrondi(y);
    var n = p.length;
    if (n >= 3 && p[n - 3] === ax && p[n - 2] === ay) return false;
    p.push(ax, ay, pression > 0 ? Math.max(1, Math.min(100, Math.round(pression * 100))) : 0);
    _oublier(trait);
    return true;
}

/* ----- ce qui se calcule d'un trait, gardé à côté de lui (jamais dans lui : le contenu s'écrit tel quel) ----- */

var _boites = typeof WeakMap === 'function' ? new WeakMap() : null;
var _points = typeof WeakMap === 'function' ? new WeakMap() : null;

function _oublier(trait) {
    if (_boites) _boites.delete(trait);
    if (_points) _points.delete(trait);
}

/** La boîte d'un trait, sans son épaisseur : `[x1, y1, x2, y2]`. */
function boite(trait) {
    var b = _boites ? _boites.get(trait) : null;
    if (b) return b;
    var p = trait.p;
    var x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    for (var i = 0; i < p.length; i += 3) {
        if (p[i] < x1) x1 = p[i];
        if (p[i] > x2) x2 = p[i];
        if (p[i + 1] < y1) y1 = p[i + 1];
        if (p[i + 1] > y2) y2 = p[i + 1];
    }
    b = [x1, y1, x2, y2];
    if (_boites) _boites.set(trait, b);
    return b;
}

/**
 * Les points du trait sous la forme qu'attendent les fonctions d'Annoter (`calculerTraceLisse`,
 * `traitToucheParLaGomme`) : `[{ x, y, pressure }]`, en unités du tableau.
 */
function pointsPourAnnoter(trait) {
    var pts = _points ? _points.get(trait) : null;
    if (pts) return pts;
    pts = [];
    var p = trait.p;
    for (var i = 0; i < p.length; i += 3) pts.push({ x: p[i], y: p[i + 1], pressure: p[i + 2] / 100 });
    if (_points) _points.set(trait, pts);
    return pts;
}

/**
 * L'étendue de ce qui est dessiné, épaisseur comprise : `[x1, y1, x2, y2]`, ou null si rien ne l'est.
 * @param {Array} objets
 */
function etendue(objets) {
    var x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    (objets || []).forEach(function (o) {
        if (!estTrait(o)) return;
        var b = boite(o);
        var m = o.e;   // la pression peut doubler l'épaisseur : une épaisseur entière de marge de chaque côté
        if (b[0] - m < x1) x1 = b[0] - m;
        if (b[1] - m < y1) y1 = b[1] - m;
        if (b[2] + m > x2) x2 = b[2] + m;
        if (b[3] + m > y2) y2 = b[3] + m;
    });
    return x1 === Infinity ? null : [x1, y1, x2, y2];
}

/* ----- les gestes, et comment ils se défont -----
   Un geste est une donnée : { type: 'ajout', objets } · { type: 'retrait', rangs: [{ rang, objet }] } ·
   { type: 'remplacement', avant, apres }. `defaire` et `refaire` changent la liste reçue, sur place. */

function _retirer(liste, objets) {
    objets.forEach(function (o) {
        var i = liste.indexOf(o);
        if (i !== -1) liste.splice(i, 1);
    });
}

function _remettre(liste, rangs) {
    rangs.slice().sort(function (a, b) { return a.rang - b.rang; }).forEach(function (r) {
        liste.splice(Math.min(r.rang, liste.length), 0, r.objet);
    });
}

function _remplacer(liste, objets) {
    liste.length = 0;
    objets.forEach(function (o) { liste.push(o); });
}

/**
 * Retire de la liste les objets donnés et rend le geste qui le défait (null si aucun n'y était). Chaque objet
 * garde son rang d'avant : remis, il reprend sa place dans l'empilement.
 */
function retirer(liste, objets) {
    var rangs = [];
    objets.forEach(function (o) {
        var i = liste.indexOf(o);
        if (i !== -1) rangs.push({ rang: i, objet: o });
    });
    if (rangs.length === 0) return null;
    _retirer(liste, objets);
    return { type: 'retrait', rangs: rangs };
}

/** Vide la liste et rend le geste qui le défait (null si elle était vide). */
function toutEffacer(liste) {
    if (liste.length === 0) return null;
    var avant = liste.slice();
    liste.length = 0;
    return { type: 'remplacement', avant: avant, apres: [] };
}

function defaire(liste, geste) {
    if (geste.type === 'ajout') _retirer(liste, geste.objets);
    else if (geste.type === 'retrait') _remettre(liste, geste.rangs);
    else if (geste.type === 'remplacement') _remplacer(liste, geste.avant);
}

function refaire(liste, geste) {
    if (geste.type === 'ajout') geste.objets.forEach(function (o) { liste.push(o); });
    else if (geste.type === 'retrait') _retirer(liste, geste.rangs.map(function (r) { return r.objet; }));
    else if (geste.type === 'remplacement') _remplacer(liste, geste.apres);
}

/**
 * L'historique d'un tableau ouvert : ce qui peut s'annuler, ce qui peut se rétablir. Il vit le temps de l'ouverture
 * et ne s'écrit pas. Un geste neuf vide ce qui pouvait se rétablir.
 * @param {number} [limite=200] - gestes gardés
 */
function creerHistorique(limite) {
    var max = limite > 0 ? limite : 200;
    var faits = [];
    var defaits = [];
    return {
        noter: function (geste) {
            if (!geste) return;
            faits.push(geste);
            if (faits.length > max) faits.shift();
            defaits.length = 0;
        },
        annuler: function (liste) {
            var g = faits.pop();
            if (!g) return false;
            defaire(liste, g);
            defaits.push(g);
            return true;
        },
        retablir: function (liste) {
            var g = defaits.pop();
            if (!g) return false;
            refaire(liste, g);
            faits.push(g);
            return true;
        },
        peutAnnuler: function () { return faits.length > 0; },
        peutRetablir: function () { return defaits.length > 0; }
    };
}

window.TableauBlancContenu = {
    VERSION: VERSION,
    FONDS: FONDS,
    vide: vide,
    normaliser: normaliser,
    fondConnu: fondConnu,
    estTrait: estTrait,
    nouveauTrait: nouveauTrait,
    ajouterPoint: ajouterPoint,
    boite: boite,
    pointsPourAnnoter: pointsPourAnnoter,
    etendue: etendue,
    retirer: retirer,
    toutEffacer: toutEffacer,
    defaire: defaire,
    refaire: refaire,
    creerHistorique: creerHistorique
};

})();
