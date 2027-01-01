/* ===============================
   TABLEAU BLANC, lot E2-d (31 déc. 2026) — INDICE, EXPOSANT ET SYMBOLES dans le texte d'une pièce
   ===============================

   Consigne : CONSIGNE-2026-12-31-lot-E.md, § 7 (principe accepté le 27 déc. 2026). Module PUR.

   La donnée ne change pas (js/tableau-blanc-signes.js la dessine depuis le lot E1) : `txt` reste du texte simple ;
   `fm`, de même longueur, dit la place de chaque caractère : n (sur la ligne), b (indice), h (exposant).
   Pas d'éditeur d'équations : ni fractions, ni racines.

   La page d'essai s'appuyait sur un champ `contenteditable` et sur les commandes `subscript` / `superscript` du
   navigateur (anciennes). ICI, le champ est un champ de texte ORDINAIRE : le clavier de l'iPad, la dictée et
   l'écriture au Pencil y marchent comme partout. Ce module tient `fm` à côté du texte : à chaque frappe, il retrouve
   ce qui a été ajouté ou retiré (`ajuster`) ; un bouton marque les caractères choisis (`marquer`). Un aperçu, peint
   par le lecteur de signes, montre le résultat.

   Banc : tests/unit/tableau-blanc-formules.test.js.
   =============================== */
(function () {
'use strict';

var SYMBOLES = ['\u2192', '\u0394', '\u03b8', '\u00d7'];   // →, Δ, θ, ×
var TEXTE_MAX = 300;       // ce qu'une pièce de texte reçue peut porter (js/tableau-blanc-signes.js)
var TAILLE = 28;
var NOIR = '#1d1d1f';

function _mode(m) { return m === 'b' || m === 'h' ? m : 'n'; }

/** `fm` ramené à la longueur du texte : ce qui manque est sur la ligne, tout caractère inconnu aussi. */
function normal(txt, fm) {
    var t = String(txt === undefined || txt === null ? '' : txt), f = typeof fm === 'string' ? fm : '', s = '';
    for (var i = 0; i < t.length; i++) s += _mode(f.charAt(i));
    return s;
}

/**
 * Le texte vient de changer dans le champ : `fm` suit. Ce qui est pareil au début et à la fin garde sa place ; ce
 * qui a été tapé entre les deux prend `mode` (le bouton allumé).
 * @returns {string} le `fm` du texte d'après
 */
function ajuster(avantTxt, avantFm, apresTxt, mode) {
    var a = String(avantTxt || ''), b = String(apresTxt || ''), f = normal(a, avantFm);
    var debut = 0, max = Math.min(a.length, b.length);
    while (debut < max && a.charAt(debut) === b.charAt(debut)) debut++;
    var fin = 0;
    while (fin < max - debut && a.charAt(a.length - 1 - fin) === b.charAt(b.length - 1 - fin)) fin++;
    var milieu = '', combien = b.length - debut - fin, m = _mode(mode);
    for (var i = 0; i < combien; i++) milieu += m;
    return f.slice(0, debut) + milieu + f.slice(a.length - fin);
}

/**
 * Les caractères de `debut` à `fin` (exclu) prennent `mode`. S'ils l'ont déjà tous, ils reviennent sur la ligne :
 * le bouton s'allume et s'éteint.
 * @returns {string}
 */
function marquer(fm, debut, fin, mode) {
    var f = String(fm || ''), m = _mode(mode);
    debut = Math.max(0, Math.min(f.length, debut)); fin = Math.max(debut, Math.min(f.length, fin));
    if (fin === debut) return f;
    var choisi = f.slice(debut, fin), deja = choisi.split('').every(function (c) { return c === m; });
    var neuf = '';
    for (var i = debut; i < fin; i++) neuf += deja ? 'n' : m;
    return f.slice(0, debut) + neuf + f.slice(fin);
}

/** Le mode que portent TOUS les caractères de `debut` à `fin` ; 'n' s'ils diffèrent ou s'il n'y en a pas. */
function modeDe(fm, debut, fin) {
    var choisi = String(fm || '').slice(debut, fin);
    if (!choisi) return 'n';
    return choisi.split('').every(function (c) { return c === choisi.charAt(0); }) ? _mode(choisi.charAt(0)) : 'n';
}

/**
 * La pièce de texte d'une formule, centrée. `fm` n'y est que si un caractère quitte la ligne. Null pour un texte vide.
 * @param {string} txt
 * @param {string} fm
 * @param {Object} [depuis] - la pièce que l'on réécrit : sa taille, sa couleur et le reste sont gardés
 */
function piece(txt, fm, depuis) {
    var t = String(txt || '').replace(/[\r\n\t]+/g, ' ').slice(0, TEXTE_MAX);
    if (!t.trim()) return null;
    var p = depuis ? JSON.parse(JSON.stringify(depuis)) : { t: 'texte', z: TAILLE, g: 0, c: NOIR };
    var f = normal(t, fm);
    p.txt = t;
    if (/[bh]/.test(f)) p.fm = f; else delete p.fm;
    return p;
}

/** Le signe d'une seule pièce de texte que l'on peut réécrire ici ; sinon null. */
function texteDe(signe) {
    if (!signe || signe.k !== 'signe' || signe.bloc || !Array.isArray(signe.pieces) || signe.pieces.length !== 1) return null;
    var p = signe.pieces[0];
    return p && p.t === 'texte' ? p : null;
}

window.TableauBlancFormules = {
    SYMBOLES: SYMBOLES,
    TEXTE_MAX: TEXTE_MAX,
    normal: normal,
    ajuster: ajuster,
    marquer: marquer,
    modeDe: modeDe,
    piece: piece,
    texteDe: texteDe
};

})();
