/* ===============================
   MODULE TABLEAU-BLANC-PARTAGE — remettre un tableau modèle à un collègue (tableau blanc, lot C2-b, 28 déc. 2026)

   Le fichier `.luciole` d'un tableau modèle est fait par les modules de partage de Luciole (js/partage-format.js,
   js/partage-export.js, js/partage-validation.js, js/partage-import.js) : type `tableau`, paquet signé. Ce module
   leur donne ce qu'ils ne savent pas d'un tableau :

   1. CE QUI PART (`preparer`, `exporter`). La fiche et le contenu du modèle, et ses images dans le dossier
      `medias/` du conteneur. Les ids locaux des fichiers ne partent pas : les images sont renommées `img1`, `img2`…
      Chaque média déclare son poids, ses dimensions et son empreinte SHA-256 ; l'empreinte est dans le paquet, donc
      sous la signature. La petite vue ne part pas : qui reçoit la redessine.

   2. CE QUI ENTRE (`verifierContenu`, `lireMedias`, `ranger`). ⛔ Tout est vérifié avant la moindre écriture :
        - le contenu : sortes d'objets connues, nombres finis, listes bornées, aucune clé interne ;
        - chaque image : présente, du poids déclaré, de l'empreinte signée, JPEG par ses OCTETS, dimensions lues
          dans son en-tête et bornées AVANT de la décoder, puis décodée et RÉENCODÉE ici (ce qui est rangé est ce
          que ce navigateur a peint, pas le fichier reçu) ;
        - le total : 10 Mo, paquet et images ensemble (la borne du partage, pas relevée).
      Un paquet refusé n'écrit rien. Un texte reste un texte : il est peint sur le canevas, jamais posé en HTML.

   Un modèle reçu entre dans la bibliothèque de tableaux (js/tableau-blanc-bibliotheque.js, `recevoir`), source
   « collegue », avec le nom de qui l'a partagé. Il n'entre pas dans les collections `partage_*`.
   En démo, rien n'entre dans la bibliothèque : l'import est refusé.

   Bancs : tests/unit/tableau-blanc-partage.test.js ; tests/integration/tableau-blanc-partage.spec.js.
   =============================== */

(function () {
'use strict';

var TYPE = 'tableau';
var TYPE_JPEG = 'image/jpeg';
var PROFONDEUR_MAX = 6;
var PROBLEMES_MAX = 20;   // au-delà, le paquet est déjà refusé : inutile de tout lire
var MOTIF_FORME = /^[A-Za-z0-9_-]{1,60}$/;
// Les champs qui sont des nombres. Un nombre démesuré écrit dans le fichier (1e999) devient `null` à la copie du paquet :
// un `null` à leur place, ou dans une liste, est donc refusé.
var CHAMPS_NOMBRES = ['e', 'x', 'y', 'l', 'r', 'sl', 't', 'taille', 'duree', 'width', 'height', 'fontSize', 'lineWidth', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'opacity', 'amplitude', 'wavelength'];

var MOTS = {
    rappelImages: function (n) {
        return (n === 1 ? 'Ce tableau porte une image.' : 'Ce tableau porte ' + n + ' images.')
            + ' Elles partent avec lui\u00a0: n\u2019y laisse aucune image qui montre un \u00e9l\u00e8ve ou son nom.';
    },
    rappelDroit: 'Assure-toi d\u2019avoir le droit de partager ces images\u00a0: le fichier est publi\u00e9 sous licence Creative Commons.',
    // Lot C3 (28 déc. 2026), à valider par Grégoire.
    rappelVideos: function (n) {
        return (n === 1 ? 'Ce tableau porte une vid\u00e9o. Elle ne part pas' : 'Ce tableau porte ' + n + ' vid\u00e9os. Elles ne partent pas')
            + '\u00a0: la personne qui importe le tableau choisira ' + (n === 1 ? 'son fichier' : 'leurs fichiers') + ' sur son appareil. '
            + (n === 1 ? 'Le nom du fichier part\u00a0: assure-toi qu\u2019il ne nomme' : 'Les noms des fichiers partent\u00a0: assure-toi qu\u2019ils ne nomment') + ' aucun \u00e9l\u00e8ve.';
    },
    rappelTampons: function (n) {
        return (n === 1 ? 'Ce tableau porte un tampon ou un symbole \u00e0 toi.' : 'Ce tableau porte ' + n + ' tampons ou symboles \u00e0 toi.')
            + ' La personne qui importe le tableau ne le' + (n === 1 ? '' : 's') + ' verra pas\u00a0: seuls ceux de Luciole s\u2019affichent partout.';
    },
    tropGros: function (taille, max) {
        return 'Ce tableau p\u00e8se ' + taille + ' avec ses images. Un fichier de partage fait au plus ' + max
            + '\u00a0: retire des images du tableau, garde-le de nouveau en biblioth\u00e8que, puis r\u00e9essaie. Rien n\u2019a \u00e9t\u00e9 export\u00e9.';
    },
    tropDImages: function (n, max) {
        return 'Ce tableau porte ' + n + ' images. Un fichier de partage en porte au plus ' + max + '. Rien n\u2019a \u00e9t\u00e9 export\u00e9.';
    },
    imageAbsente: 'Une image de ce tableau n\u2019est plus sur cet appareil\u00a0: il ne peut pas \u00eatre partag\u00e9 tel quel. Rien n\u2019a \u00e9t\u00e9 export\u00e9.',
    modeleAbsent: 'Ce mod\u00e8le n\u2019est plus dans ta biblioth\u00e8que. Rien n\u2019a \u00e9t\u00e9 export\u00e9.',
    fourni: 'Un tableau fourni par Luciole ne s\u2019exporte pas\u00a0: il est d\u00e9j\u00e0 dans Luciole.',
    enDemo: 'En d\u00e9mo, rien n\u2019entre dans ta biblioth\u00e8que\u00a0: ce tableau n\u2019a pas \u00e9t\u00e9 import\u00e9. Quitte la d\u00e9mo, puis importe-le de nouveau.',
    sansConteneur: 'Ce tableau d\u00e9clare des images, mais le fichier ne les porte pas.',
    imageManquante: function (nom) { return 'Une image annonc\u00e9e manque dans le fichier (' + nom + ').'; },
    imagePoids: function (nom) { return 'Une image n\u2019a pas le poids annonc\u00e9 (' + nom + ').'; },
    imageChangee: function (nom) { return 'Une image a \u00e9t\u00e9 chang\u00e9e apr\u00e8s la cr\u00e9ation du fichier (' + nom + ').'; },
    imageType: function (nom) { return 'Un fichier annonc\u00e9 comme une image n\u2019en est pas une (' + nom + ').'; },
    imageDimensions: function (nom, max) { return 'Une image d\u00e9passe ' + max + ' pixels de c\u00f4t\u00e9 (' + nom + ').'; },
    imageIllisible: function (nom) { return 'Une image ne s\u2019ouvre pas (' + nom + ').'; },
    imageDeSigne: 'Une image d\u2019un signe de ce tableau n\u2019est pas conforme\u00a0: rien n\u2019a \u00e9t\u00e9 import\u00e9.',
    espace: 'Le tableau n\u2019a pas pu \u00eatre rang\u00e9 sur cet appareil\u00a0: rien n\u2019a \u00e9t\u00e9 import\u00e9. Lib\u00e8re de l\u2019espace, puis r\u00e9essaie.'
};

function S() { return window.partageSchemas; }
function B() { return window.TableauBlancBibliotheque; }
function C() { return window.TableauBlancContenu; }

function estObjetPlat(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }

function direTaille(octets) {
    return window.TailleFichier ? window.TailleFichier.dire(octets, { decimales: 1 }) : Math.round(octets / 1000) + ' Ko';
}

/* ----- le contenu (fonctions pures) ----- */

/** Une valeur sans enfants : nombre fini, chaîne bornée, booléen ou absente. Rend faux si ce n'en est pas une. */
function _verifierSimple(v, chemin, problemes, compte) {
    var max = S().LIMITES.longueurMaxChaineLibre;
    if (v === null || typeof v === 'boolean') return true;
    if (typeof v === 'number') {
        compte.nombres++;
        if (!isFinite(v)) problemes.push({ champ: chemin, message: 'nombre non fini' });
        return true;
    }
    if (typeof v !== 'string') return false;
    if (v.length > max) problemes.push({ champ: chemin, message: 'cha\u00eene > max ' + max });
    return true;
}

function _verifierListe(v, chemin, profondeur, problemes, compte) {
    var max = S().LIMITES.maxNombresParTrait;
    if (v.length > max) { problemes.push({ champ: chemin, message: 'liste > max ' + max }); return; }
    if (v.every(function (x) { return typeof x === 'number' && isFinite(x); })) { compte.nombres += v.length; return; }   // les points d'un trait
    if (v.indexOf(null) !== -1) { problemes.push({ champ: chemin, message: 'valeur absente dans une liste' }); return; }
    for (var i = 0; i < v.length && problemes.length < PROBLEMES_MAX; i++) _verifierValeur(v[i], chemin + '[' + i + ']', profondeur + 1, problemes, compte);
}

/**
 * Parcourt une valeur d'un objet du tableau : nombres finis, chaînes et listes bornées, profondeur bornée, aucune
 * clé interne (`_…`). Compte les nombres dans `compte.nombres`.
 */
function _verifierValeur(v, chemin, profondeur, problemes, compte) {
    if (_verifierSimple(v, chemin, problemes, compte)) return;
    if (profondeur > PROFONDEUR_MAX) { problemes.push({ champ: chemin, message: 'profondeur > max ' + PROFONDEUR_MAX }); return; }
    if (Array.isArray(v)) { _verifierListe(v, chemin, profondeur, problemes, compte); return; }
    if (!estObjetPlat(v)) { problemes.push({ champ: chemin, message: 'type non JSON : ' + typeof v }); return; }
    Object.keys(v).forEach(function (k) {
        var ici = chemin + '.' + k;
        if (k.charAt(0) === S().PREFIXE_CHAMP_INTERDIT) problemes.push({ champ: ici, message: 'cl\u00e9 pr\u00e9fix\u00e9e \u00ab\u00a0_\u00a0\u00bb interdite' });
        else if (CHAMPS_NOMBRES.indexOf(k) !== -1 && typeof v[k] !== 'number') problemes.push({ champ: ici, message: 'nombre fini attendu' });
        else _verifierValeur(v[k], ici, profondeur + 1, problemes, compte);
    });
}

function _idValide(id) {
    return typeof id === 'string' ? (id !== '' && id.length <= 80) : (typeof id === 'number' && isFinite(id));
}

/** Ce qui fait refuser un objet, avant de regarder ses valeurs : `{ champ, message }`, ou null. */
function _refusDeLObjet(o, chemin, ids) {
    if (!estObjetPlat(o)) return { champ: chemin, message: 'objet attendu' };
    if (!_idValide(o.id)) return { champ: chemin + '.id', message: 'identifiant attendu' };
    if (ids[o.id]) return { champ: chemin + '.id', message: 'identifiant en double' };
    if (!C().estConnu(o) && !C().estPointeur(o)) return { champ: chemin, message: 'sorte d\u2019objet inconnue : \u00ab\u00a0' + String(o.k).slice(0, 40) + '\u00a0\u00bb', inconnu: true };
    if (C().estForme(o) && !MOTIF_FORME.test(o.type)) return { champ: chemin + '.type', message: 'sorte de forme refus\u00e9e' };
    if (C().estImage(o) && !S().MOTIF_ID_MEDIA.test(o.img)) return { champ: chemin + '.img', message: 'nom d\u2019image refus\u00e9' };
    return null;
}

/**
 * Vérifie le contenu d'un tableau REÇU. Plus strict que la lecture d'un contenu local (qui garde un objet d'une
 * sorte inconnue) : ici, une sorte inconnue refuse le paquet.
 * @param {*} contenu - `{ version, objets }`
 * @returns {Array<{champ: string, message: string}>} vide si le contenu est accepté
 */
function verifierContenu(contenu) {
    var L = S().LIMITES, problemes = [];
    if (!estObjetPlat(contenu)) return [{ champ: 'contenu', message: 'objet attendu' }];
    Object.keys(contenu).forEach(function (k) {
        if (k !== 'version' && k !== 'objets') problemes.push({ champ: 'contenu.' + k, message: 'champ inconnu', inconnu: true });
    });
    if (typeof contenu.version !== 'number' || !isFinite(contenu.version)) problemes.push({ champ: 'contenu.version', message: 'nombre fini attendu' });
    if (!Array.isArray(contenu.objets)) { problemes.push({ champ: 'contenu.objets', message: 'liste attendue' }); return problemes; }
    if (contenu.objets.length > L.maxObjetsTableau) {
        problemes.push({ champ: 'contenu.objets', message: contenu.objets.length + ' objets > max ' + L.maxObjetsTableau });
        return problemes;
    }
    var compte = { nombres: 0 }, ids = Object.create(null);
    for (var i = 0; i < contenu.objets.length && problemes.length < PROBLEMES_MAX; i++) {
        var o = contenu.objets[i], chemin = 'contenu.objets[' + i + ']';
        var refus = _refusDeLObjet(o, chemin, ids);
        if (refus) { problemes.push(refus); continue; }
        ids[o.id] = true;
        // Lot E1 — un signe porte ses pièces, emboîtées : ses bornes à lui sont dans js/tableau-blanc-signes.js.
        if (C().estSigne(o)) {
            var refusDuSigne = window.TableauBlancSignes.refus(o);
            if (refusDuSigne) problemes.push({ champ: chemin, message: 'signe refus\u00e9 : ' + refusDuSigne });
            else compte.nombres += window.TableauBlancSignes.compter(o) * 8;
            continue;
        }
        _verifierValeur(o, chemin, 0, problemes, compte);
    }
    if (compte.nombres > L.maxNombresTableau) problemes.push({ champ: 'contenu.objets', message: 'tableau trop lourd : ' + compte.nombres + ' nombres > max ' + L.maxNombresTableau });
    return problemes;
}

/** Les images que pose un contenu (les valeurs `img`, sans doublon). */
function imagesDuContenu(contenu) {
    return C().fichiersDesImages(contenu && contenu.objets);
}

/**
 * Vérifie la liste `medias` d'un paquet contre son tableau (fonction pure) : fiches fermées, ids et noms réguliers,
 * aucun doublon, et les MÊMES images que celles que pose le contenu. Le poids compte dans la borne du paquet.
 * @param {Array} medias
 * @param {Object} tableau - l'entité du paquet
 * @returns {{problemes: Array<{champ: string, message: string}>, poids: number}}
 */
function verifierMedias(medias, tableau) {
    var L = S().LIMITES, problemes = [], poids = 0, vus = {};
    if (medias.length > L.maxMedias) return { problemes: [{ champ: 'medias', message: medias.length + ' m\u00e9dias > max ' + L.maxMedias }], poids: 0 };
    medias.forEach(function (m, i) {
        var chemin = 'medias[' + i + ']';
        if (!estObjetPlat(m)) { problemes.push({ champ: chemin, message: 'objet attendu' }); return; }
        if (typeof m.id !== 'string' || !S().MOTIF_ID_MEDIA.test(m.id)) { problemes.push({ champ: chemin + '.id', message: 'identifiant refus\u00e9' }); return; }
        if (vus[m.id]) { problemes.push({ champ: chemin + '.id', message: 'm\u00e9dia en double' }); return; }
        vus[m.id] = true;
        if (m.nom !== S().DOSSIER_MEDIAS + m.id + '.jpg') problemes.push({ champ: chemin + '.nom', message: 'nom de fichier refus\u00e9' });
        if (typeof m.sha256 !== 'string' || !S().MOTIF_SHA256.test(m.sha256)) problemes.push({ champ: chemin + '.sha256', message: 'empreinte refus\u00e9e' });
        if (typeof m.taille === 'number' && isFinite(m.taille)) poids += m.taille;
    });
    var posees = imagesDuContenu(tableau && tableau.contenu), attendues = {};
    posees.forEach(function (id) {
        attendues[id] = true;
        if (!vus[id]) problemes.push({ champ: 'medias', message: 'image pos\u00e9e sans fichier : ' + String(id).slice(0, 80) });
    });
    Object.keys(vus).forEach(function (id) {
        if (!attendues[id]) problemes.push({ champ: 'medias', message: 'fichier qu\u2019aucun objet ne pose : ' + id });
    });
    return { problemes: problemes, poids: poids };
}

/* ----- les octets d'une image (fonctions pures) ----- */

/** Vrai si ces octets commencent comme un JPEG (FF D8 FF). */
function estJpeg(octets) {
    return !!octets && octets.length >= 4 && octets[0] === 0xFF && octets[1] === 0xD8 && octets[2] === 0xFF;
}

/** Une marque de JPEG qui n'est suivie d'aucune longueur (SOI, RST, TEM). */
function _sansLongueur(marque) { return marque === 0xD8 || marque === 0x01 || (marque >= 0xD0 && marque <= 0xD7); }

/** Une marque SOF : le segment qui porte les dimensions (C0 à CF, sauf DHT, JPG et DAC). */
function _estSOF(marque) { return marque >= 0xC0 && marque <= 0xCF && [0xC4, 0xC8, 0xCC].indexOf(marque) === -1; }

function _dimensionsDuSOF(octets, i) {
    if (i + 8 >= octets.length) return null;
    var hauteur = (octets[i + 5] << 8) | octets[i + 6];
    var largeur = (octets[i + 7] << 8) | octets[i + 8];
    return (largeur > 0 && hauteur > 0) ? { largeur: largeur, hauteur: hauteur } : null;
}

/**
 * Les dimensions d'un JPEG, lues dans son en-tête (segment SOF), sans le décoder.
 * @param {Uint8Array} octets
 * @returns {{largeur: number, hauteur: number}|null} null si ce n'est pas un JPEG lisible
 */
function dimensionsJpeg(octets) {
    if (!estJpeg(octets)) return null;
    var i = 2;
    while (i + 3 < octets.length && octets[i] === 0xFF) {
        var marque = octets[i + 1];
        if (marque === 0xFF) { i++; continue; }                        // remplissage
        if (_sansLongueur(marque)) { i += 2; continue; }
        if (marque === 0xD9 || marque === 0xDA) return null;           // fin, ou données, avant tout SOF
        if (_estSOF(marque)) return _dimensionsDuSOF(octets, i);
        var longueur = (octets[i + 2] << 8) | octets[i + 3];
        if (longueur < 2) return null;
        i += 2 + longueur;
    }
    return null;
}

function _hex(tampon) {
    var o = new Uint8Array(tampon), s = '';
    for (var i = 0; i < o.length; i++) s += (o[i] < 16 ? '0' : '') + o[i].toString(16);
    return s;
}

/** L'empreinte SHA-256 d'octets, en hexadécimal. */
async function empreinte(octets) {
    return _hex(await window.crypto.subtle.digest('SHA-256', octets));
}

/* ----- ce qui part ----- */

function _refus(message) {
    var e = new Error(message);
    e.pourLaPersonne = true;
    return e;
}

/** Une image du modèle, prête à partir sous le nom `nomNeuf` : sa fiche de média et ses octets. */
async function _mediaPour(idLocal, nomNeuf) {
    var L = S().LIMITES;
    var blob = await window.travauxStockage.recupererBlob(idLocal);
    if (!blob) throw _refus(MOTS.imageAbsente);
    var octets = new Uint8Array(await blob.arrayBuffer());
    var d = dimensionsJpeg(octets);
    if (!d || Math.max(d.largeur, d.hauteur) > L.coteMaxImagePixels || octets.length > L.tailleMaxMediaOctets) {
        // Une image rangée sous une autre forme que celle du tableau blanc : refaite comme une page posée.
        var refaite = await window.TableauBlancImages.reduire(blob, { page: true });
        octets = new Uint8Array(await refaite.blob.arrayBuffer());
        d = { largeur: refaite.largeur, hauteur: refaite.hauteur };
    }
    return {
        descripteur: { id: nomNeuf, nom: S().DOSSIER_MEDIAS + nomNeuf + '.jpg', type: TYPE_JPEG, taille: octets.length, largeur: d.largeur, hauteur: d.hauteur, sha256: await empreinte(octets) },
        blob: new Blob([octets], { type: TYPE_JPEG })
    };
}

/** L'entité `tableau` d'une fiche et de son contenu : aucun état local. */
function _entiteDe(fiche, contenu) {
    var entite = { id: String(fiche.id), nom: String(fiche.nom || ''), fond: C().fondConnu(fiche.fond), contenu: { version: contenu.version, objets: contenu.objets } };
    ['dateCreation', 'dateModification'].forEach(function (k) { if (fiche[k]) entite[k] = String(fiche[k]); });
    if (estObjetPlat(fiche.inspireDe)) entite.inspireDe = JSON.parse(JSON.stringify(fiche.inspireDe));
    return entite;
}

/**
 * Prépare l'export d'un modèle : son entité (images renommées `img1`…), ses médias et le poids du tout.
 * ⛔ Rejette, avec une phrase pour la personne, si le modèle n'est plus là, s'il est fourni par Luciole, si une
 * image manque, s'il y a trop d'images ou si le tout dépasse la borne du partage.
 * @param {string} id - le modèle
 * @returns {Promise<{entite: Object, medias: Array<{descripteur: Object, blob: Blob}>, poids: number, fiche: Object}>}
 */
async function preparer(id) {
    var L = S().LIMITES;
    var fiche = B().ficheDe(id);
    var contenu = fiche ? await B().lireContenu(id) : null;
    if (!fiche || !contenu) throw _refus(MOTS.modeleAbsent);
    if (fiche.source === B().SOURCE_LUCIOLE) throw _refus(MOTS.fourni);

    var locales = imagesDuContenu(contenu);
    if (locales.length > L.maxMedias) throw _refus(MOTS.tropDImages(locales.length, L.maxMedias));
    var nomNeufDe = {}, medias = [], poids = 0;
    for (var i = 0; i < locales.length; i++) {
        nomNeufDe[locales[i]] = 'img' + (i + 1);
        medias.push(await _mediaPour(locales[i], nomNeufDe[locales[i]]));
        poids += medias[i].descripteur.taille;
    }
    contenu.objets.forEach(function (o) { if (C().estImage(o)) o.img = nomNeufDe[o.img]; });
    var entite = _entiteDe(fiche, contenu);

    poids += JSON.stringify(entite).length;
    if (poids > L.tailleMaxPackageOctets) throw _refus(MOTS.tropGros(direTaille(poids), direTaille(L.tailleMaxPackageOctets)));
    return { entite: entite, medias: medias, poids: poids, fiche: fiche };
}

/**
 * Combien d'objets ne se verront pas ailleurs : un tampon à image qui n'est pas fourni par Luciole, un symbole créé
 * par la personne. Leur dessin vit dans SES réglages ; le tableau n'en garde que l'identifiant.
 * @param {Object} contenu
 * @param {Object} [outils] - `window.travauxOutils`
 */
function objetsPersonnels(contenu, outils) {
    return contenu.objets.filter(function (o) {
        if (C().estForme(o)) return o.type.indexOf('sym-') === 0;
        if (!C().estTampon(o) || o.texteTampon) return false;
        var def = outils && outils.getAutocollant ? outils.getAutocollant(o.autocollantId) : null;
        return !def || def.custom === true;
    }).length;
}

function _memeAuteur(a, b) {
    return String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();
}

/**
 * La chaîne d'attribution à émettre pour un modèle (fonction pure) : celle qu'il portait en arrivant, plus qui l'a
 * partagé, sauf si c'est la personne qui exporte ou si la chaîne le nomme déjà. Vide pour un modèle à soi.
 */
function chaineDe(fiche, auteurExport) {
    var chaine = Array.isArray(fiche.attribution) ? JSON.parse(JSON.stringify(fiche.attribution)) : [];
    var origine = estObjetPlat(fiche.inspireDe) ? String(fiche.inspireDe.auteur || '') : '';
    if (!origine || _memeAuteur(origine, auteurExport)) return chaine;
    if (chaine.some(function (m) { return m && _memeAuteur(m.auteur, origine); })) return chaine;
    chaine.push({ niveau: chaine.length, auteur: origine, nomItem: String(fiche.inspireDe.nom || fiche.nom || '') });
    return chaine;
}

/**
 * « Exporter pour partager » un modèle : la fenêtre de confirmation commune, puis le fichier `.luciole` signé.
 * Un refus est dit avant toute fenêtre, avec la taille quand le tableau est trop lourd.
 * @returns {Promise<boolean>} vrai si un fichier a été remis
 */
async function exporter(id) {
    var prepare;
    try {
        prepare = await preparer(id);
    } catch (e) {
        if (!e || !e.pourLaPersonne) console.error('[Tableau blanc] L\'export d\'un mod\u00e8le a \u00e9chou\u00e9 :', e && e.name);
        if (window.notifications && window.notifications.erreur) window.notifications.erreur('Tableau non export\u00e9', (e && e.pourLaPersonne) ? e.message : 'Ce tableau n\u2019a pas pu \u00eatre lu sur cet appareil. Rien n\u2019a \u00e9t\u00e9 export\u00e9.');
        return false;
    }
    var auteur = (window.BibliothequeUI && window.BibliothequeUI.obtenirAuteurActif) ? window.BibliothequeUI.obtenirAuteurActif() : '';
    var n = prepare.medias.length, personnels = objetsPersonnels(prepare.entite.contenu, window.travauxOutils);
    var rappels = n ? [MOTS.rappelImages(n), MOTS.rappelDroit] : [];
    var nVideos = prepare.entite.contenu.objets.filter(C().estVideo).length;
    if (nVideos) rappels.push(MOTS.rappelVideos(nVideos));
    if (personnels) rappels.push(MOTS.rappelTampons(personnels));
    return window.partageExport.exporterEntite(prepare.entite, TYPE, {
        medias: prepare.medias,
        rappels: rappels,
        chaineAttribution: chaineDe(prepare.fiche, auteur),
        natureContexte: null
    });
}

/* ----- ce qui entre ----- */

/** Lit une entrée du conteneur morceau par morceau, et s'arrête dès que `max` octets sont dépassés. */
function _lireBorne(entree, max) {
    return new Promise(function (resoudre, rejeter) {
        var morceaux = [], total = 0, fini = false;
        var flux = entree.internalStream('uint8array');
        flux.on('data', function (d) {
            if (fini) return;
            total += d.length;
            if (total > max) { fini = true; flux.pause(); rejeter(new Error('borne')); return; }
            morceaux.push(d);
        }).on('error', function (e) {
            if (!fini) { fini = true; rejeter(e); }
        }).on('end', function () {
            if (fini) return;
            fini = true;
            var tout = new Uint8Array(total), rang = 0;
            morceaux.forEach(function (m) { tout.set(m, rang); rang += m.length; });
            resoudre(tout);
        }).resume();
    });
}

/** Les octets d'un média déclaré : présents, du poids annoncé et de l'empreinte signée. */
async function _octetsDuMedia(zip, m) {
    var entree = zip.file(m.nom);
    if (!entree) throw _refus(MOTS.imageManquante(m.nom));
    var octets = null;
    try {
        octets = await _lireBorne(entree, m.taille);
    } catch (e) { /* plus lourd qu'annoncé, ou abîmé : refusé juste après */ }
    if (!octets || octets.length !== m.taille) throw _refus(MOTS.imagePoids(m.nom));
    if (await empreinte(octets) !== m.sha256) throw _refus(MOTS.imageChangee(m.nom));
    return octets;
}

/** L'image d'octets vérifiés : un JPEG par ses octets, aux dimensions bornées AVANT le décodage, puis refait ici. */
async function _imageDesOctets(octets, m, refaire) {
    var max = S().LIMITES.coteMaxImagePixels;
    var d = dimensionsJpeg(octets);
    if (!d) throw _refus(MOTS.imageType(m.nom));
    if (Math.max(d.largeur, d.hauteur) > max) throw _refus(MOTS.imageDimensions(m.nom, max));
    var refaite = null;
    try {
        refaite = await refaire(new Blob([octets], { type: TYPE_JPEG }));
    } catch (e) { /* le navigateur ne la décode pas : refusée juste après */ }
    if (!refaite || !refaite.blob || !refaite.blob.size) throw _refus(MOTS.imageIllisible(m.nom));
    return { cle: m.id, blob: refaite.blob, largeur: refaite.largeur, hauteur: refaite.hauteur };
}

function _refaireCommeUnePage(blob) { return window.TableauBlancImages.reduire(blob, { page: true }); }

/**
 * Lit et vérifie les images d'un paquet VALIDÉ ET SIGNÉ, dans son conteneur. Rien n'est écrit. Le total est déjà
 * borné par les poids déclarés (`validerPackage`), et aucune image n'est lue au-delà du sien.
 * ⛔ Rejette à la première image refusée, avec une phrase pour la personne.
 * @param {Object|null} zip - le conteneur ouvert par JSZip
 * @param {Object} pkgNettoye - le paquet rendu par `validerPackage`
 * @param {{refaire?: function(Blob): Promise<{blob: Blob, largeur: number, hauteur: number}>}} [outils]
 * @returns {Promise<Array<{cle: string, blob: Blob, largeur: number, hauteur: number}>>}
 */
async function lireMedias(zip, pkgNettoye, outils) {
    var medias = pkgNettoye.medias || [], images = [];
    if (medias.length === 0) return images;
    if (!zip || typeof zip.file !== 'function') throw _refus(MOTS.sansConteneur);
    var refaire = (outils && outils.refaire) || _refaireCommeUnePage;
    for (var i = 0; i < medias.length; i++) {
        images.push(await _imageDesOctets(await _octetsDuMedia(zip, medias[i]), medias[i], refaire));
    }
    return images;
}

function _tableauDuPaquet(pkg) {
    var ip = pkg.manifest.item_principal;
    var liste = (pkg.entites && pkg.entites[S().CLES_ENTITES[TYPE]]) || [];
    return liste.filter(function (t) { return t && t.id === ip.id; })[0] || null;
}

/**
 * Le modèle déjà reçu de la même personne pour le même tableau d'origine, ou null (fonction sur la bibliothèque).
 * @returns {{id: string, nom: string, dateImport: string}|null}
 */
function dejaRecu(pkgNettoye) {
    var auteur = pkgNettoye.manifest.auteur.nom, origine = pkgNettoye.manifest.item_principal.id;
    var trouve = B().lireFiches().filter(function (f) {
        return f.source === B().SOURCE_COLLEGUE && estObjetPlat(f.inspireDe) && f.inspireDe.idOriginal === origine && _memeAuteur(f.inspireDe.auteur, auteur);
    })[0];
    return trouve ? { id: trouve.id, nom: String(trouve.nom || ''), dateImport: String(trouve.dateModification || trouve.dateCreation || '') } : null;
}

/** Vrai quand l'écran est en démo : rien n'y entre dans la bibliothèque réelle. */
function enDemo() {
    var id = typeof window.obtenirTrimestreId === 'function' ? window.obtenirTrimestreId() : null;
    return B().estDeLaDemo(id);
}

/**
 * Range un tableau reçu dans la bibliothèque de tableaux. À n'appeler qu'après la validation, la signature, les
 * images lues (`lireMedias`) et l'accord de la personne.
 * @param {Object} pkgNettoye
 * @param {Array} images - ce que `lireMedias` a rendu
 * @param {{remplacer?: string}} [options] - l'id du modèle déjà reçu à remplacer
 * @returns {Promise<Object>} la fiche du modèle
 */
async function ranger(pkgNettoye, images, options) {
    if (enDemo()) throw _refus(MOTS.enDemo);
    var tableau = _tableauDuPaquet(pkgNettoye), manifest = pkgNettoye.manifest;
    // Lot E2-d : les images que portent les signes reçus (emoji, SVG) sont revues ; un SVG repasse par le nettoyage.
    var revus = window.TableauBlancPiecesImages.revoirLesObjets(tableau.contenu.objets);
    if (!revus) throw _refus(MOTS.imageDeSigne);
    tableau.contenu = Object.assign({}, tableau.contenu, { objets: revus });
    var fiche;
    try {
        fiche = await B().recevoir({
            nom: String(tableau.nom || ''),
            fond: tableau.fond,
            contenu: tableau.contenu,
            images: images,
            origine: {
                nom: String(tableau.nom || ''),
                auteur: String(manifest.auteur.nom),
                date: String(manifest.dateExport || '').slice(0, 10),
                idOriginal: String(tableau.id)
            },
            attribution: Array.isArray(manifest.chaineAttribution) ? manifest.chaineAttribution : []
        }, { remplacer: options && options.remplacer });
    } catch (e) {
        console.error('[Tableau blanc] Un tableau re\u00e7u n\'a pas pu \u00eatre rang\u00e9 :', e && e.name);
        throw _refus(MOTS.espace);
    }
    if (window.annoncerEcritureUsager) {
        window.annoncerEcritureUsager([B().CLE_FICHES, B().cleContenu(fiche.id), B().CLE_IMAGES], { geste: 'Importer un tableau mod\u00e8le' });
    }
    if (window.tableauBlancBibliotheque && window.tableauBlancBibliotheque.rafraichir) window.tableauBlancBibliotheque.rafraichir();
    return fiche;
}

window.TableauBlancPartage = {
    TYPE: TYPE,
    MOTS: MOTS,
    verifierContenu: verifierContenu,
    verifierMedias: verifierMedias,
    imagesDuContenu: imagesDuContenu,
    estJpeg: estJpeg,
    dimensionsJpeg: dimensionsJpeg,
    empreinte: empreinte,
    chaineDe: chaineDe,
    objetsPersonnels: objetsPersonnels,
    preparer: preparer,
    exporter: exporter,
    lireMedias: lireMedias,
    dejaRecu: dejaRecu,
    enDemo: enDemo,
    ranger: ranger
};

})();
