/* ===============================
   TABLEAU BLANC, lot E2-d (31 déc. 2026) — PARTAGER DES SIGNES, comme les tampons
   ===============================

   Consigne : CONSIGNE-2026-12-31-lot-E.md, § 7. Décision de Grégoire, 27 déc. 2026 (11 h 59 et 12 h 17) : « comme les
   tampons » ; licence CC BY-NC-SA 4.0, avec l'auteur·e.

   UN FICHIER .json porte un signe, une catégorie, une collection ou tous les signes créés :
       { type: 'luciole-signes', version: 1, dateExport,
         metadata_cc: { licence: 'CC BY-NC-SA 4.0', auteur_original },
         signes: [{ nom, signe, schema?, categorie?, collection?, auteur? }] }
   `categorie` et `collection` sont des NOMS : à l'arrivée, un signe va dans la catégorie du même nom, créée au besoin.
   `auteur` suit le signe : reçu d'une personne puis renvoyé à une autre, il garde le nom de son auteur·e.
   Les emojis et les images SVG voyagent dans le signe (pièces `image`).

   CE QUI ENTRE EST VÉRIFIÉ PIÈCE PAR PIÈCE (`lire`), avant toute écriture :
     - le fichier : 5 Mo et 200 signes au plus (les bornes des tampons), le bon type, une liste ;
     - chaque entrée : seules les propriétés connues sont REPRISES, les autres ne passent pas ;
     - chaque signe : `TableauBlancSignes.refus` (pièces, emboîtement, nombres, textes, chemins, adresses d'images) ;
     - chaque image : `TableauBlancPiecesImages.revoir` (un SVG repasse par le nettoyage, un PNG doit en être un).
   Un seul refus refuse tout le fichier, et rien n'est écrit. Le rangement (sans doublon) est dans
   js/tableau-blanc-collections.js (`recevoir`).
   Écarts voulus avec les tampons : pas de sceau ni d'aperçu avant l'envoi (un signe est un dessin, sans lien avec un
   critère ni avec un élève) ; le nom de l'auteur·e est écrit dans CHAQUE fichier, même pour un signe seul.

   Bancs : tests/unit/tableau-blanc-signes-partage.test.js, tests/integration/tableau-blanc-pieces.spec.js.
   =============================== */
(function () {
'use strict';

var TYPE = 'luciole-signes';
var LICENCE = 'CC BY-NC-SA 4.0';
var POIDS_MAX = 5 * 1024 * 1024;
var SIGNES_MAX = 200;
var NOM_MAX = 80;

var MOTS = {
    trop: ['Fichier trop volumineux', 'Un fichier de signes p\u00e8se au plus 5\u00a0Mo. Rien n\u2019a \u00e9t\u00e9 ajout\u00e9.'],
    illisible: ['Fichier illisible', 'Ce fichier n\u2019a pas pu \u00eatre lu. Rien n\u2019a \u00e9t\u00e9 ajout\u00e9.'],
    autre: ['Ce n\u2019est pas un fichier de signes', 'Ce fichier ne vient pas de l\u2019export des signes de Luciole. Rien n\u2019a \u00e9t\u00e9 ajout\u00e9.'],
    tropDeSignes: ['Trop de signes', 'Un fichier porte au plus ' + SIGNES_MAX + ' signes. Rien n\u2019a \u00e9t\u00e9 ajout\u00e9.'],
    refuse: function (rang) { return ['Fichier refus\u00e9', 'Le signe n\u00b0\u00a0' + rang + ' de ce fichier n\u2019est pas conforme. Rien n\u2019a \u00e9t\u00e9 ajout\u00e9.']; },
    plein: ['Palette pleine', 'Ta palette ne peut pas recevoir autant de signes. Rien n\u2019a \u00e9t\u00e9 ajout\u00e9.'],
    enDemo: ['Mode d\u00e9monstration', 'En d\u00e9monstration, la palette ne re\u00e7oit rien. Quitte la d\u00e9monstration pour importer des signes.'],
    rien: ['Rien \u00e0 exporter', 'Seuls les signes que tu as cr\u00e9\u00e9s ou re\u00e7us s\u2019exportent. Il n\u2019y en a pas ici.'],
    exporte: function (n) { return [n > 1 ? n + ' signes export\u00e9s' : '1 signe export\u00e9', 'Le fichier est dans tes t\u00e9l\u00e9chargements. Licence\u00a0: ' + LICENCE + '.']; },
    recu: function (b) {
        var titre = b.ajoutes > 1 ? b.ajoutes + ' signes ajout\u00e9s' : (b.ajoutes === 1 ? '1 signe ajout\u00e9' : 'Aucun signe ajout\u00e9');
        if (b.doubles) return [titre, b.doubles > 1 ? b.doubles + ' \u00e9taient d\u00e9j\u00e0 dans ta palette.' : '1 \u00e9tait d\u00e9j\u00e0 dans ta palette.'];
        if (!b.ajoutes) return [titre, 'Ce fichier ne contient aucun signe.'];
        return [titre, b.ajoutes > 1 ? 'Ils sont dans ta palette.' : 'Il est dans ta palette.'];
    },
    geste: 'Importer des signes'
};

function _nom(v) { return typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, NOM_MAX) : ''; }
function _estObjet(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }

/* ----- ce qui part ----- */

/**
 * Le contenu d'un fichier de signes.
 * @param {Array} entrees - ce que rend `TableauBlancCollections.aPartager`
 * @param {string} auteur - le nom de la personne qui exporte ; il signe les signes qui n'ont pas déjà un·e auteur·e
 * @param {string} [date] - ISO
 */
function paquet(entrees, auteur, date) {
    var nom = _nom(auteur);
    return {
        type: TYPE,
        version: 1,
        dateExport: date || new Date().toISOString(),
        metadata_cc: { licence: LICENCE, auteur_original: nom },
        signes: entrees.map(function (e) {
            var s = { nom: _nom(e.nom), signe: JSON.parse(JSON.stringify(e.signe)) };
            if (e.schema) s.schema = true;
            if (_nom(e.categorie)) s.categorie = _nom(e.categorie);
            if (_nom(e.collection)) s.collection = _nom(e.collection);
            if (_nom(e.auteur) || nom) s.auteur = _nom(e.auteur) || nom;
            return s;
        })
    };
}

/** Un nom de fichier sans rien qui gêne un système de fichiers. */
function nomDeFichier(base, date) {
    var propre = String(base || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).toLowerCase();
    return 'signes-' + (propre || 'luciole') + '-' + String(date || new Date().toISOString()).slice(0, 10) + '.json';
}

/* ----- ce qui arrive ----- */

/** Une entrée du fichier : seules les propriétés connues sont reprises. Null si elle est refusée. */
function _entree(brute) {
    var S = window.TableauBlancSignes, I = window.TableauBlancPiecesImages;
    if (!_estObjet(brute) || !_estObjet(brute.signe) || S.refus(brute.signe)) return null;
    var signe = I ? I.revoir(brute.signe) : JSON.parse(JSON.stringify(brute.signe));
    if (!signe || S.refus(signe)) return null;
    var e = { nom: _nom(brute.nom) || _nom(signe.nom), signe: signe };
    if (brute.schema === true) e.schema = true;
    ['categorie', 'collection', 'auteur'].forEach(function (k) { if (_nom(brute[k])) e[k] = _nom(brute[k]); });
    return e;
}

/**
 * Lit le texte d'un fichier de signes. Rend `{ signes: [...] }`, chaque entrée vérifiée et revue, ou `{ refus: [titre,
 * phrase] }`. N'écrit rien.
 * @param {string} texte
 */
function lire(texte) {
    if (typeof texte !== 'string' || texte.length > POIDS_MAX) return { refus: MOTS.trop };
    var data;
    try { data = JSON.parse(texte); } catch (e) { return { refus: MOTS.illisible }; }
    if (!_estObjet(data) || data.type !== TYPE || !Array.isArray(data.signes)) return { refus: MOTS.autre };
    if (data.signes.length > SIGNES_MAX) return { refus: MOTS.tropDeSignes };
    var signes = [];
    for (var i = 0; i < data.signes.length; i++) {
        var e = _entree(data.signes[i]);
        if (!e) return { refus: MOTS.refuse(i + 1) };
        signes.push(e);
    }
    return { signes: signes };
}

/* ----- les deux gestes (écran) ----- */

function _dire(sorte, mots) {
    if (window.notifications && window.notifications[sorte]) window.notifications[sorte](mots[0], mots[1]);
}

function _auteur() {
    return typeof window.obtenirIdentiteCCUtilisateur === 'function' ? window.obtenirIdentiteCCUtilisateur() : '';
}

/**
 * Télécharge le fichier de ce qui est demandé. Rend le nombre de signes exportés (0 : rien à exporter).
 * @param {{signe?: string, categorie?: string, collection?: string}} quoi
 * @param {string} base - ce qui nomme le fichier (le nom du signe, de la catégorie, de la collection)
 */
function exporter(quoi, base) {
    var entrees = window.TableauBlancCollections.aPartager(quoi);
    if (!entrees.length) { _dire('info', MOTS.rien); return 0; }
    var contenu = paquet(entrees, _auteur());
    var blob = new Blob([JSON.stringify(contenu, null, 1)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = nomDeFichier(base, contenu.dateExport);
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    _dire('succes', MOTS.exporte(entrees.length));
    return entrees.length;
}

/**
 * Reçoit un fichier choisi par la personne. Rend le bilan `{ ajoutes, doubles }`, ou null si rien n'est entré (le
 * motif est dit à l'écran).
 * @param {File|Blob} fichier
 */
async function importer(fichier) {
    var K = window.TableauBlancCollections;
    if (K.estEnDemo()) { _dire('erreur', MOTS.enDemo); return null; }
    if (!fichier || fichier.size > POIDS_MAX) { _dire('erreur', MOTS.trop); return null; }
    var texte;
    try { texte = await fichier.text(); } catch (e) { _dire('erreur', MOTS.illisible); return null; }
    var lu = lire(texte);
    if (lu.refus) { _dire('erreur', lu.refus); return null; }
    var bilan = K.recevoir(lu.signes);
    if (!bilan) { _dire('erreur', MOTS.illisible); return null; }
    if (bilan.plein) { _dire('erreur', MOTS.plein); return null; }
    if (bilan.ajoutes && window.annoncerEcritureUsager) window.annoncerEcritureUsager([K.CLE_SIGNES, K.CLE_REGLAGES], { geste: MOTS.geste });
    _dire(bilan.ajoutes ? 'succes' : 'info', MOTS.recu(bilan));
    return bilan;
}

window.TableauBlancSignesPartage = {
    TYPE: TYPE,
    LICENCE: LICENCE,
    POIDS_MAX: POIDS_MAX,
    SIGNES_MAX: SIGNES_MAX,
    MOTS: MOTS,
    paquet: paquet,
    nomDeFichier: nomDeFichier,
    lire: lire,
    exporter: exporter,
    importer: importer
};

})();
