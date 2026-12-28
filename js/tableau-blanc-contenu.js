/* ===============================
   MODULE TABLEAU-BLANC-CONTENU — ce qu'un tableau vide contient (tableau blanc, lot B, 28 déc. 2026)

   Module PUR : aucune base, aucun écran. Il dit la forme du contenu d'un tableau, ce qu'on y ajoute, ce qu'on en
   retire, et comment un geste se défait.

   LA FORME. `{ version: 1, objets: [] }`, dans l'ordre d'empilement. Chaque objet porte un `id` stable et un type
   (`k`). Quatre types (le trait : lot B1 ; les trois autres : lot B2) :
       { id, k: 'trait', o: 'stylo' | 'surligneur', c: '#rrggbb', e: épaisseur, p: [x, y, pression, x, y, pression…] }
       { id, k: 'forme', type, color, lineWidth, x1, y1, x2, y2, … }   les champs d'une forme d'Annoter, TELS QUELS
           (ligne, flèche, vague, pointillé, cercle, rectangle, polygone, symbole, code) : le même dessin les lit
           (js/annotation-dessin.js). Ses coordonnées sont en unités du tableau, pas en fractions d'une page.
       { id, k: 'texte', x, y, text, fontSize, color, width? }
       { id, k: 'tampon', autocollantId, x, y, width, height, tint?, texteTampon? }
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

/** Un trait du stylo ou du surligneur, avec au moins un point entier. */
function estTrait(o) {
    return !!o && o.k === 'trait' && Array.isArray(o.p) && o.p.length >= 3 && o.p.length % 3 === 0;
}

function _nombres(o, noms) { return noms.every(function (n) { return typeof o[n] === 'number' && isFinite(o[n]); }); }

/** Une forme d'Annoter posée sur le tableau (ligne, flèche, cercle, rectangle, polygone, symbole, code). */
function estForme(o) {
    return !!o && o.k === 'forme' && typeof o.type === 'string' && _nombres(o, ['x1', 'y1', 'x2', 'y2']);
}

function estTexte(o) {
    return !!o && o.k === 'texte' && typeof o.text === 'string' && _nombres(o, ['x', 'y']);
}

function estTampon(o) {
    return !!o && o.k === 'tampon' && _nombres(o, ['x', 'y', 'width', 'height']);
}

/** Un objet que cette version sait dessiner, toucher et déplacer. */
function estConnu(o) { return estTrait(o) || estForme(o) || estTexte(o) || estTampon(o); }

var LIGNES = ['ligne', 'fleche', 'ondule', 'pointille', 'surligneur'];

/** Une forme qui va d'un bout à l'autre (deux poignées), par opposition à celle qui tient dans une boîte. */
function estLigne(o) { return estForme(o) && LIGNES.indexOf(o.type) !== -1; }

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

/* ----- les objets du lot B2 : leur boîte, les toucher, les déplacer, les agrandir, les copier ----- */

/** La demi-épaisseur à compter autour de la boîte d'un objet (la pression peut doubler celle d'un trait). */
function margeDe(o) {
    if (estTrait(o)) return o.e;
    if (estForme(o)) return (o.lineWidth || 2) / 2 + (estLigne(o) ? 12 : 0);   // une pointe de flèche déborde
    return 0;
}

/**
 * La taille d'un texte sans canevas : une estimation (0,6 de la taille par lettre). Le moteur passe la sienne,
 * mesurée dans le canevas.
 */
function mesureEstimee(texte) {
    var taille = texte.fontSize || 14;
    var lignes = String(texte.text || '').split('\n');
    var plusLongue = lignes.reduce(function (m, l) { return Math.max(m, l.length); }, 1);
    return { largeur: texte.width > 0 ? texte.width : plusLongue * taille * 0.6, hauteur: lignes.length * taille * 1.3 };
}

/**
 * La boîte d'un objet connu, sans son épaisseur : `[x1, y1, x2, y2]`, x1 ≤ x2 et y1 ≤ y2.
 * @param {function(Object): {largeur: number, hauteur: number}} [mesurer] - la taille d'un texte
 */
function boiteDe(o, mesurer) {
    if (estTrait(o)) return boite(o);
    if (estForme(o)) {
        var xs = [o.x1, o.x2], ys = [o.y1, o.y2];
        if (typeof o.cx === 'number' && typeof o.cy === 'number') { xs.push(o.cx); ys.push(o.cy); }
        if (Array.isArray(o.sommets)) o.sommets.forEach(function (s) { xs.push(s.x); ys.push(s.y); });
        return [Math.min.apply(null, xs), Math.min.apply(null, ys), Math.max.apply(null, xs), Math.max.apply(null, ys)];
    }
    if (estTexte(o)) {
        var m = (mesurer || mesureEstimee)(o);
        // Le texte s'écrit sur sa ligne de base : sa boîte monte d'une hauteur de lettre au-dessus de `y`.
        var haut = o.y - (o.fontSize || 14);
        return [o.x, haut, o.x + m.largeur, haut + m.hauteur];
    }
    return [o.x, o.y, o.x + o.width, o.y + o.height];
}

function _distanceAuSegment(px, py, ax, ay, bx, by) {
    var dx = bx - ax, dy = by - ay;
    var l2 = dx * dx + dy * dy;
    var t = l2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2));
    var x = ax + t * dx - px, y = ay + t * dy - py;
    return Math.sqrt(x * x + y * y);
}

/** Les points par où passe une ligne : ses deux bouts, ou sa courbe en seize pas. */
function _cheminDeLaLigne(o) {
    if (typeof o.cx !== 'number' || typeof o.cy !== 'number') return [o.x1, o.y1, o.x2, o.y2];
    var pts = [];
    for (var i = 0; i <= 16; i++) {
        var t = i / 16, u = 1 - t;
        pts.push(u * u * o.x1 + 2 * u * t * o.cx + t * t * o.x2, u * u * o.y1 + 2 * u * t * o.cy + t * t * o.y2);
    }
    return pts;
}

function _distanceAuChemin(px, py, pts, pas) {
    var min = Infinity;
    if (pts.length === pas) return _distanceAuSegment(px, py, pts[0], pts[1], pts[0], pts[1]);
    for (var i = 0; i + pas + 1 < pts.length; i += pas) {
        var d = _distanceAuSegment(px, py, pts[i], pts[i + 1], pts[i + pas], pts[i + pas + 1]);
        if (d < min) min = d;
    }
    return min;
}

/**
 * Le point touche-t-il l'objet ? Un trait et une ligne : à `tolerance` de leur tracé (demi-épaisseur comprise).
 * Tout le reste (forme fermée, symbole, code, texte, tampon) : dans sa boîte, élargie de `tolerance`.
 */
function touche(o, x, y, tolerance, mesurer) {
    if (!estConnu(o)) return false;
    var b = boiteDe(o, mesurer);
    var m = tolerance + margeDe(o);
    if (x < b[0] - m || x > b[2] + m || y < b[1] - m || y > b[3] + m) return false;
    if (estTrait(o)) return _distanceAuChemin(x, y, o.p, 3) <= tolerance + o.e / 2;
    if (estLigne(o)) return _distanceAuChemin(x, y, _cheminDeLaLigne(o), 2) <= tolerance + (o.lineWidth || 2) / 2;
    return x >= b[0] - tolerance && x <= b[2] + tolerance && y >= b[1] - tolerance && y <= b[3] + tolerance;
}

/** Le plus haut des objets que le point touche (le dernier de la liste), ou null. */
function objetAuPoint(liste, x, y, tolerance, mesurer) {
    for (var i = liste.length - 1; i >= 0; i--) if (touche(liste[i], x, y, tolerance, mesurer)) return liste[i];
    return null;
}

/** Les objets connus dont la boîte croise le rectangle `[x1, y1, x2, y2]`. */
function objetsDansLeRectangle(liste, r, mesurer) {
    var x1 = Math.min(r[0], r[2]), y1 = Math.min(r[1], r[3]), x2 = Math.max(r[0], r[2]), y2 = Math.max(r[1], r[3]);
    return liste.filter(function (o) {
        if (!estConnu(o)) return false;
        var b = boiteDe(o, mesurer);
        return b[0] <= x2 && b[2] >= x1 && b[1] <= y2 && b[3] >= y1;
    });
}

/** La boîte commune de plusieurs objets, ou null. */
function boiteCommune(objets, mesurer) {
    var x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    objets.forEach(function (o) {
        var b = boiteDe(o, mesurer);
        x1 = Math.min(x1, b[0]); y1 = Math.min(y1, b[1]); x2 = Math.max(x2, b[2]); y2 = Math.max(y2, b[3]);
    });
    return x1 === Infinity ? null : [x1, y1, x2, y2];
}

/**
 * Une COPIE de l'objet, chaque point passé par `f(x, y) → [x, y]`. L'objet reçu n'est pas changé : un geste se défait
 * en remettant l'ancien à sa place (`echanger`).
 */
function _transforme(o, f, facteur) {
    var c = JSON.parse(JSON.stringify(o));
    var a;
    if (estTrait(o)) {
        for (var i = 0; i < c.p.length; i += 3) { a = f(c.p[i], c.p[i + 1]); c.p[i] = _arrondi(a[0]); c.p[i + 1] = _arrondi(a[1]); }
    } else if (estForme(o)) {
        a = f(o.x1, o.y1); c.x1 = _arrondi(a[0]); c.y1 = _arrondi(a[1]);
        a = f(o.x2, o.y2); c.x2 = _arrondi(a[0]); c.y2 = _arrondi(a[1]);
        if (typeof o.cx === 'number' && typeof o.cy === 'number') { a = f(o.cx, o.cy); c.cx = _arrondi(a[0]); c.cy = _arrondi(a[1]); }
        if (Array.isArray(o.sommets)) c.sommets = o.sommets.map(function (s) { var p = f(s.x, s.y); return { x: _arrondi(p[0]), y: _arrondi(p[1]) }; });
    } else if (estTexte(o)) {
        a = f(o.x, o.y); c.x = _arrondi(a[0]); c.y = _arrondi(a[1]);
        if (facteur && o.width > 0) c.width = _arrondi(o.width * facteur[0]);
    } else if (estTampon(o)) {
        a = f(o.x, o.y); c.x = _arrondi(a[0]); c.y = _arrondi(a[1]);
        if (facteur) { c.width = _arrondi(o.width * facteur[0]); c.height = _arrondi(o.height * facteur[1]); }
    }
    return c;
}

/** L'objet déplacé de (dx, dy) : une copie. */
function decale(o, dx, dy) {
    return _transforme(o, function (x, y) { return [x + dx, y + dy]; }, null);
}

/**
 * L'objet agrandi comme sa boîte : ce qui était en `avant` va en `apres` (deux boîtes `[x1, y1, x2, y2]`). Une copie.
 * L'épaisseur d'un trait et la taille des lettres d'un texte ne changent pas.
 */
function agrandi(o, avant, apres) {
    var l = avant[2] - avant[0], h = avant[3] - avant[1];
    var fx = l > 0 ? (apres[2] - apres[0]) / l : 1, fy = h > 0 ? (apres[3] - apres[1]) / h : 1;
    return _transforme(o, function (x, y) { return [apres[0] + (x - avant[0]) * fx, apres[1] + (y - avant[1]) * fy]; }, [Math.abs(fx), Math.abs(fy)]);
}

/** Un bout d'une ligne posé ailleurs (`bout` : 1 ou 2). Une copie. */
function boutDeplace(o, bout, x, y) {
    var c = JSON.parse(JSON.stringify(o));
    c['x' + bout] = _arrondi(x);
    c['y' + bout] = _arrondi(y);
    return c;
}

/**
 * L'étendue de ce qui est dessiné, épaisseur comprise : `[x1, y1, x2, y2]`, ou null si rien ne l'est.
 * @param {Array} objets
 */
function etendue(objets, mesurer) {
    var x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    (objets || []).forEach(function (o) {
        if (!estConnu(o)) return;
        var b = boiteDe(o, mesurer);
        var m = margeDe(o);
        if (b[0] - m < x1) x1 = b[0] - m;
        if (b[1] - m < y1) y1 = b[1] - m;
        if (b[2] + m > x2) x2 = b[2] + m;
        if (b[3] + m > y2) y2 = b[3] + m;
    });
    return x1 === Infinity ? null : [x1, y1, x2, y2];
}

/* ----- les gestes, et comment ils se défont -----
   Un geste est une donnée : { type: 'ajout', objets } · { type: 'retrait', rangs: [{ rang, objet }] } ·
   { type: 'remplacement', avant, apres } · { type: 'echange', paires: [{ avant, apres }] } (déplacer, agrandir : l'objet
   est remplacé par sa copie changée, à son rang). `defaire` et `refaire` changent la liste reçue, sur place. */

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

/**
 * Remplace des objets par d'autres, chacun à son rang, et rend le geste qui le défait (null si aucun n'y était).
 * @param {Array<{avant: Object, apres: Object}>} paires
 */
function echanger(liste, paires) {
    var faites = paires.filter(function (p) { return liste.indexOf(p.avant) !== -1; });
    if (faites.length === 0) return null;
    _echanger(liste, faites, 'avant', 'apres');
    return { type: 'echange', paires: faites };
}

function _echanger(liste, paires, de, vers) {
    paires.forEach(function (p) {
        var i = liste.indexOf(p[de]);
        if (i !== -1) liste[i] = p[vers];
    });
}

/** Ajoute des objets au-dessus des autres et rend le geste qui le défait (null si aucun). */
function ajouter(liste, objets) {
    if (!objets.length) return null;
    objets.forEach(function (o) { liste.push(o); });
    return { type: 'ajout', objets: objets.slice() };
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
    else if (geste.type === 'echange') _echanger(liste, geste.paires, 'apres', 'avant');
}

function refaire(liste, geste) {
    if (geste.type === 'ajout') geste.objets.forEach(function (o) { liste.push(o); });
    else if (geste.type === 'retrait') _retirer(liste, geste.rangs.map(function (r) { return r.objet; }));
    else if (geste.type === 'remplacement') _remplacer(liste, geste.apres);
    else if (geste.type === 'echange') _echanger(liste, geste.paires, 'avant', 'apres');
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
    estForme: estForme,
    estTexte: estTexte,
    estTampon: estTampon,
    estConnu: estConnu,
    estLigne: estLigne,
    margeDe: margeDe,
    mesureEstimee: mesureEstimee,
    boiteDe: boiteDe,
    touche: touche,
    objetAuPoint: objetAuPoint,
    objetsDansLeRectangle: objetsDansLeRectangle,
    boiteCommune: boiteCommune,
    decale: decale,
    agrandi: agrandi,
    boutDeplace: boutDeplace,
    echanger: echanger,
    ajouter: ajouter,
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
