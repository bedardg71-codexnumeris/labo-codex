/* ===============================
   TABLEAU BLANC, lot E2-d (31 déc. 2026) — LES IMAGES D'UN SEUL BLOC : un emoji figé, une image SVG nettoyée
   ===============================

   Consigne : CONSIGNE-2026-12-31-lot-E.md, § 7. Décisions du 27 déc. 2026 (emojis acceptés ; SVG « un seul bloc »).

   Une pièce `t: 'image'` porte `w`, `h` et `src`, une adresse `data:` (PNG ou SVG, en base64) : TOUT est dans l'objet,
   comme le reste du dessin d'un signe. Rien n'est rangé ailleurs, rien ne se retire à l'ouverture.

   L'EMOJI est un contenu, jamais une icône de l'interface. Comme pour les tampons (#1244), il est figé en image à la
   saisie : le même dessin ensuite sur tous les appareils, avec ses couleurs.

   L'IMAGE SVG entre par `nettoyerSvg` : lue comme un document XML, puis RECONSTRUITE à partir d'une liste de balises
   et d'attributs admis. Scripts, contenu étranger (`foreignObject`), images incluses, liens, gestionnaires
   d'événements et toute adresse qui sort du fichier sont laissés derrière. Ensuite elle n'est jamais insérée dans la
   page : elle se peint comme une IMAGE (`drawImage`), où rien ne s'exécute et où rien n'est chargé du réseau.
   ⛔ Ne jamais poser ce texte dans la page par `innerHTML`, ni l'afficher autrement que par une image.
   Un signe REÇU (fichier de signes, tableau partagé) repasse par `revoir` : chaque SVG est nettoyé de nouveau, chaque
   PNG doit commencer comme un PNG. Un seul refus refuse tout.
   Un SVG n'a pas d'octets de tête à vérifier (`validerMagicBytes` ne le connaît pas) : sa vérification est cette
   lecture stricte.

   Bancs : tests/unit/tableau-blanc-pieces-images.test.js (les adresses), tests/integration/tableau-blanc-pieces.spec.js
   (le nettoyage, dans un vrai navigateur).
   =============================== */
(function () {
'use strict';

var SVG = 'http://www.w3.org/2000/svg';
var XLINK = 'http://www.w3.org/1999/xlink';
var COTE_EMOJI = 160;            // px : l'image d'un emoji (décision du 27 déc.)
var TAILLE_POSEE = 72;           // unités du tableau : le côté d'un emoji posé ; une image SVG, le double pour son plus grand côté
var POIDS_SVG_MAX = 150 * 1024;  // octets : une image SVG, avant et après nettoyage
var NOEUDS_MAX = 4000;
var EMOJI_MAX = 16;              // unités de code : un emoji composé (famille, drapeau, teinte) tient dedans
var PREFIXE_PNG = 'data:image/png;base64,';
var PREFIXE_SVG = 'data:image/svg+xml;base64,';

// Ce qu'une image SVG peut contenir. Tout le reste est laissé derrière, avec ce qu'il contient.
var BALISES = ['svg', 'g', 'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'text', 'tspan', 'defs', 'linearGradient',
    'radialGradient', 'stop', 'clipPath', 'mask', 'title', 'desc', 'use', 'symbol', 'pattern', 'marker', 'style'];
var ATTRIBUTS = ['id', 'class', 'd', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'fx', 'fy', 'dx', 'dy', 'width', 'height', 'points', 'viewBox',
    'preserveAspectRatio', 'transform', 'fill', 'fill-opacity', 'fill-rule', 'clip-rule', 'clip-path', 'mask', 'stroke', 'stroke-width', 'stroke-opacity',
    'stroke-linecap', 'stroke-linejoin', 'stroke-miterlimit', 'stroke-dasharray', 'stroke-dashoffset', 'opacity', 'color', 'display', 'visibility', 'style',
    'offset', 'stop-color', 'stop-opacity', 'gradientUnits', 'gradientTransform', 'spreadMethod', 'patternUnits', 'patternTransform', 'patternContentUnits',
    'maskUnits', 'maskContentUnits', 'clipPathUnits', 'markerWidth', 'markerHeight', 'markerUnits', 'refX', 'refY', 'orient', 'marker-start', 'marker-mid',
    'marker-end', 'font-family', 'font-size', 'font-weight', 'font-style', 'text-anchor', 'dominant-baseline', 'letter-spacing', 'paint-order', 'vector-effect',
    'href', 'version'];
// Une valeur qui sort du fichier, ou qui pourrait s'exécuter : l'attribut n'est pas repris.
var MOTIF_DEHORS = /url\s*\(\s*(?!['"]?\s*#)|javascript:|data:|expression\s*\(|@import|\\|<|&#/i;

var ecouteurs = [];
var images = {};      // src → { img, prete, ratee }
var enCours = 0;

/* ----- les adresses (fonctions pures) ----- */

function _enBase64(texte) {
    var octets = new TextEncoder().encode(texte), binaire = '';
    for (var i = 0; i < octets.length; i += 0x8000) binaire += String.fromCharCode.apply(null, octets.subarray(i, i + 0x8000));
    return btoa(binaire);
}

function _deBase64(b64) {
    var binaire = atob(b64), octets = new Uint8Array(binaire.length);
    for (var i = 0; i < binaire.length; i++) octets[i] = binaire.charCodeAt(i);
    return octets;
}

/** Le texte d'une adresse SVG, ou null si ce n'en est pas une lisible. */
function texteDuSvg(src) {
    if (typeof src !== 'string' || src.indexOf(PREFIXE_SVG) !== 0) return null;
    try { return new TextDecoder('utf-8', { fatal: true }).decode(_deBase64(src.slice(PREFIXE_SVG.length))); } catch (e) { return null; }
}

/** L'adresse est-elle celle d'un vrai PNG (ses huit octets de tête) ? */
function estPng(src) {
    if (typeof src !== 'string' || src.indexOf(PREFIXE_PNG) !== 0) return false;
    var tete;
    try { tete = _deBase64(src.slice(PREFIXE_PNG.length, PREFIXE_PNG.length + 12)); } catch (e) { return false; }
    return [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A].every(function (o, i) { return tete[i] === o; });
}

/* ----- le nettoyage d'une image SVG ----- */

function _nombreDe(v) {
    var n = parseFloat(String(v === null || v === undefined ? '' : v));
    return isFinite(n) && n > 0 && !/%/.test(String(v)) ? n : 0;
}

/** Les dimensions que le dessin déclare : sa `viewBox`, sinon sa largeur et sa hauteur. Null s'il n'en dit rien de juste. */
function _dimensions(racine) {
    var vb = String(racine.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(parseFloat);
    if (vb.length === 4 && vb.every(isFinite) && vb[2] > 0 && vb[3] > 0) return { boite: vb, w: vb[2], h: vb[3] };
    var w = _nombreDe(racine.getAttribute('width')), h = _nombreDe(racine.getAttribute('height'));
    return w && h ? { boite: [0, 0, w, h], w: w, h: h } : null;
}

function _attributAdmis(nom, valeur) {
    if (ATTRIBUTS.indexOf(nom) === -1 || MOTIF_DEHORS.test(valeur) || valeur.length > 20000) return false;
    return nom !== 'href' || /^#[\w.:-]{1,80}$/.test(valeur);   // un renvoi dans le fichier, rien d'autre
}

/** Reconstruit `source` dans `doc` : seuls les balises et les attributs admis passent. Null : la balise est laissée. */
function _reconstruire(source, doc, compte) {
    if (source.namespaceURI !== SVG || BALISES.indexOf(source.localName) === -1) return null;
    if (++compte.n > NOEUDS_MAX) { compte.trop = true; return null; }
    var el = doc.createElementNS(SVG, source.localName);
    Array.prototype.forEach.call(source.attributes, function (a) {
        var horsEspace = a.namespaceURI && a.namespaceURI !== XLINK;
        if (horsEspace || a.name.indexOf('xmlns') === 0) return;
        if (_attributAdmis(a.localName, String(a.value))) el.setAttribute(a.localName, a.value);
    });
    Array.prototype.forEach.call(source.childNodes, function (enfant) {
        if (enfant.nodeType === 3 || enfant.nodeType === 4) {
            // Le texte d'une feuille de style qui sort du fichier n'est pas repris ; la balise reste, vide.
            if (source.localName !== 'style' || !MOTIF_DEHORS.test(enfant.nodeValue)) el.appendChild(doc.createTextNode(enfant.nodeValue));
        } else if (enfant.nodeType === 1) {
            var copie = _reconstruire(enfant, doc, compte);
            if (copie) el.appendChild(copie);
        }
    });
    return el;
}

/**
 * Nettoie une image SVG. Rend `{ svg, w, h }` (le texte nettoyé et ses dimensions), ou null si ce n'est pas une image
 * SVG lisible, si elle est trop lourde, ou si elle ne dit pas ses dimensions.
 * @param {string} texte
 */
function nettoyerSvg(texte) {
    if (typeof texte !== 'string' || !texte || texte.length > POIDS_SVG_MAX || /<!ENTITY/i.test(texte)) return null;
    var doc;
    try { doc = new DOMParser().parseFromString(texte, 'image/svg+xml'); } catch (e) { return null; }
    var racine = doc && doc.documentElement;
    if (!racine || racine.localName !== 'svg' || racine.namespaceURI !== SVG || doc.getElementsByTagName('parsererror').length) return null;
    var d = _dimensions(racine);
    if (!d) return null;
    var compte = { n: 0, trop: false };
    var neuf = document.implementation.createDocument(SVG, null, null);
    var propre = _reconstruire(racine, neuf, compte);
    if (!propre || compte.trop) return null;
    // Les dimensions en clair : sans elles, une image SVG n'a pas de taille à elle dans tous les navigateurs.
    propre.setAttribute('viewBox', d.boite.join(' '));
    propre.setAttribute('width', String(Math.round(d.w * 100) / 100));
    propre.setAttribute('height', String(Math.round(d.h * 100) / 100));
    var sortie = new XMLSerializer().serializeToString(propre);
    return sortie.length > POIDS_SVG_MAX ? null : { svg: sortie, w: d.w, h: d.h };
}

/** La pièce d'image d'un SVG nettoyé, son plus grand côté ramené à la taille posée. Null si le texte est refusé. */
function pieceDuSvg(texte) {
    var n = nettoyerSvg(texte);
    if (!n) return null;
    var k = TAILLE_POSEE * 2 / Math.max(n.w, n.h);
    return { t: 'image', w: Math.round(n.w * k * 10) / 10, h: Math.round(n.h * k * 10) / 10, src: PREFIXE_SVG + _enBase64(n.svg) };
}

/* ----- l'emoji, figé en image (comme `emojiEnImage` des tampons, #1244) ----- */

/** Ce qui a été tapé est-il fait de signes d'écriture ordinaires (lettres, chiffres, ponctuation) seulement ? */
function _estDuTexte(t) { return /^[\u0020-\u024F\u2000-\u206F]*$/.test(t); }

/**
 * La pièce d'image d'un emoji : un PNG carré, le même ensuite sur tous les appareils. Null si rien n'a été tapé, si
 * c'est du texte ordinaire (une pièce de texte est faite pour cela), ou si le canevas manque.
 * @param {string} emoji
 */
function pieceDeLEmoji(emoji) {
    var t = String(emoji === null || emoji === undefined ? '' : emoji).trim();
    if (!t || t.length > EMOJI_MAX || _estDuTexte(t)) return null;
    var canevas = document.createElement('canvas');
    canevas.width = canevas.height = COTE_EMOJI;
    var ctx = canevas.getContext && canevas.getContext('2d');
    if (!ctx) return null;
    ctx.font = Math.round(COTE_EMOJI * 0.78) + 'px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
    // Centré à la main : sous WebKit, `textAlign = 'center'` place mal un emoji fait de plusieurs caractères (#1244).
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    var largeur = Math.min(ctx.measureText(t).width || 0, COTE_EMOJI);
    ctx.fillText(t, (COTE_EMOJI - largeur) / 2, COTE_EMOJI / 2 + COTE_EMOJI * 0.05, COTE_EMOJI);
    var src;
    try { src = canevas.toDataURL('image/png'); } catch (e) { return null; }
    return estPng(src) ? { t: 'image', w: TAILLE_POSEE, h: TAILLE_POSEE, src: src } : null;
}

/* ----- un signe reçu : chaque image revue ----- */

/** L'adresse revue : la même pour un vrai PNG, le SVG nettoyé de nouveau ; null si elle est refusée. */
function _sourceRevue(src) {
    if (window.TableauBlancSignes.sourceRefusee(src)) return null;
    if (estPng(src)) return src;
    var texte = texteDuSvg(src);
    var n = texte === null ? null : nettoyerSvg(texte);
    return n ? PREFIXE_SVG + _enBase64(n.svg) : null;
}

function _revoirLesPieces(pieces) {
    return pieces.every(function (p) {
        if (!p || typeof p !== 'object') return true;
        if (p.t === 'image') {
            var src = _sourceRevue(p.src);
            if (!src) return false;
            p.src = src;
        }
        return !Array.isArray(p.pieces) || _revoirLesPieces(p.pieces);
    });
}

/**
 * Le signe REÇU, chaque image revue : une COPIE, ou null si une seule image est refusée.
 * @param {Object} signe - déjà accepté par `TableauBlancSignes.refus`
 */
function revoir(signe) {
    var c = JSON.parse(JSON.stringify(signe));
    return Array.isArray(c.pieces) && _revoirLesPieces(c.pieces) ? c : null;
}

/** Les objets d'un tableau REÇU, les images de leurs signes revues : une liste neuve, ou null au premier refus. */
function revoirLesObjets(objets) {
    var sortie = [];
    for (var i = 0; i < objets.length; i++) {
        var o = objets[i];
        if (o && o.k === 'signe' && Array.isArray(o.pieces)) {
            o = revoir(o);
            if (!o) return null;
        }
        sortie.push(o);
    }
    return sortie;
}

/* ----- le décodage, pour la peinture ----- */

function _prevenir() { ecouteurs.slice().forEach(function (f) { f(); }); }

/**
 * L'image décodée d'une adresse, ou null tant qu'elle ne l'est pas (les écouteurs sont prévenus quand elle arrive).
 * Une adresse refusée n'est jamais chargée.
 */
function imageDe(src) {
    var e = images[src];
    if (e) return e.prete ? e.img : null;
    if (window.TableauBlancSignes.sourceRefusee(src)) return null;
    var img = new Image();
    e = images[src] = { img: img, prete: false };
    enCours++;
    img.onload = function () { e.prete = true; enCours--; _prevenir(); };
    img.onerror = function () { e.ratee = true; enCours--; _prevenir(); };
    img.src = src;
    return null;
}

/** Prévenu chaque fois qu'une image vient d'être décodée. Rend la fonction qui retire l'écouteur. */
function ecouter(f) {
    ecouteurs.push(f);
    return function () { ecouteurs = ecouteurs.filter(function (g) { return g !== f; }); };
}

window.TableauBlancPiecesImages = {
    POIDS_SVG_MAX: POIDS_SVG_MAX,
    TAILLE_POSEE: TAILLE_POSEE,
    nettoyerSvg: nettoyerSvg,
    pieceDuSvg: pieceDuSvg,
    pieceDeLEmoji: pieceDeLEmoji,
    texteDuSvg: texteDuSvg,
    estPng: estPng,
    revoir: revoir,
    revoirLesObjets: revoirLesObjets,
    imageDe: imageDe,
    ecouter: ecouter,
    enAttente: function () { return enCours; }
};

})();
