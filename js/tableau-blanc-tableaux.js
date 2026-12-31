/* ===============================
   MODULE TABLEAU-BLANC-TABLEAUX — où vivent les tableaux vides (tableau blanc, lot B, 28 déc. 2026)

   DEUX SORTES DE CLÉS, par trimestre :
   - LA LISTE, `<trimestre>_tableauxBlancs` : une fiche par tableau,
         { id, nom, groupeCoursId (absent : commun), fond, dateCreation, dateModification }
   - LE CONTENU, `<trimestre>_tableauBlanc_<id>` : une clé PAR tableau (`{ version, objets }`,
     js/tableau-blanc-contenu.js). ⛔ Jamais tous les tableaux dans une seule valeur : chaque trait ferait réécrire
     tous les autres tableaux (c'est ce qui rend `annotationsTravaux` lourd à réécrire).

   L'ORDRE DES ÉCRITURES, pour qu'il n'y ait jamais de fiche sans contenu : à la création, le contenu puis la fiche ;
   à la suppression, la fiche puis le contenu.

   Les règles de groupe sont celles des documents (lot A) : `TableauBlancRangement.groupeAEcrire`, `estCommun`,
   `documentsAffiches`. La liste est RELUE avant chaque écriture.

   LE TRIMESTRE EST REÇU, jamais deviné : celui qui ouvre un tableau garde son trimestre d'ouverture et le redonne à
   l'enregistrement. Un trait écrit juste avant un changement de trimestre reste ainsi dans le trimestre où il a été
   tracé (le défaut relevé dans Annoter par le lot A, à ne pas reproduire).

   Sans trimestre, pas de tableau : les boucles du démarrage rapatrient un nom du registre vers le trimestre actif,
   pas une famille de clés ; une liste écrite sans trimestre y arriverait sans ses contenus.

   LES IMAGES (lot C, 28 déc. 2026). Une photo ou une page posée sur un tableau est un FICHIER du magasin
   (`travauxStockage`), jamais une valeur du contenu. Deux choses le désignent :
   - LA LISTE DU TRIMESTRE, `<trimestre>_imagesTableauBlanc` : une fiche par fichier,
         { id, nomFichier, typeMIME, tailleFichier, largeur, hauteur, dateImport }
     C'est une liste de fichiers du codex (js/codex.js, LISTES_DE_FICHIERS) : le codex emporte ses fichiers, son
     ouverture ne les retire pas, la recherche des fichiers restés ne les propose pas. ⛔ Sans fiche dans cette liste,
     une image serait retirée sans bruit à l'ouverture d'un codex.
   - LA FICHE DU TABLEAU, `images: [ids]` : les fichiers que SON contenu désigne, tenue à jour à chaque écriture du
     contenu. Elle sert à savoir, sans lire les contenus, si un autre tableau du trimestre désigne encore un fichier.
   L'ORDRE : le fichier, puis sa fiche dans la liste (`inscrireImage`), puis seulement le contenu et la fiche du
   tableau. Un fichier n'est RETIRÉ (`libererImages`) que si plus aucun tableau du trimestre ne le désigne (sa fiche
   sort alors de la liste), puis si plus aucune liste d'aucun trimestre ne le désigne (le fichier sort du magasin) ;
   celui qui appelle le fait à la fermeture du tableau, jamais tant qu'Annuler peut ramener l'image.

   LA BIBLIOTHÈQUE (lot C2, 28 déc. 2026). Un tableau gardé hors de tout trimestre est un MODÈLE
   (js/tableau-blanc-bibliotheque.js). Un tableau tiré d'un modèle porte `modele` (l'id du modèle) sur sa fiche. Ses
   images sont les mêmes fichiers : leurs fiches passent d'une liste à l'autre (`inscrireFichesDImages`), et la liste de
   la bibliothèque est une liste de fichiers de plus pour `libererImages`.

   Dépendances, lues à l'appel : db, window.TableauBlancRangement, window.TableauBlancContenu ; pour les images,
   window.travauxStockage et window.Codex (la règle de ce qu'une liste désigne).
   Banc : tests/unit/tableau-blanc-tableaux.test.js.
   =============================== */

(function () {
'use strict';

var NOM_LISTE = 'tableauxBlancs';
var NOM_CONTENU = 'tableauBlanc';
var NOM_IMAGES = 'imagesTableauBlanc';
var PREFIXE_ID = 'TB_';
var PREFIXE_IMAGE = 'TI_';

/** La clé de la liste des tableaux d'un trimestre. */
function cleListe(trimestreId) { return trimestreId + '_' + NOM_LISTE; }

/** La clé du contenu d'un tableau. */
function cleContenu(trimestreId, id) { return trimestreId + '_' + NOM_CONTENU + '_' + id; }

/** La clé de la liste des images posées sur les tableaux d'un trimestre. */
function cleImages(trimestreId) { return trimestreId + '_' + NOM_IMAGES; }

function _fiches(valeur) {
    return Array.isArray(valeur) ? valeur.filter(function (f) { return f && typeof f === 'object' && f.id; }) : [];
}

function _dateDe(f) { return String(f.dateModification || f.dateCreation || ''); }

/**
 * Les tableaux que le groupe affiché voit (fonction pure), du plus récent au plus ancien : les siens et les communs,
 * selon la règle des documents.
 * @param {Array} liste - la liste ENTIÈRE du trimestre
 * @param {{groupeActif: Object|null, groupes: Array}} contexte
 */
function tableauxAffiches(liste, contexte) {
    return window.TableauBlancRangement.documentsAffiches(liste, contexte).sort(function (a, b) {
        return _dateDe(a) < _dateDe(b) ? 1 : (_dateDe(a) > _dateDe(b) ? -1 : 0);
    });
}

var MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

/**
 * Le nom proposé à un tableau neuf (fonction pure) : « Tableau du 28 décembre », puis « (2) », « (3) » si le nom
 * existe déjà dans le trimestre, quel que soit le groupe.
 * @param {Array} liste - la liste ENTIÈRE du trimestre
 * @param {Date} jour
 */
function nomPropose(liste, jour) {
    var numero = jour.getDate();
    // Le jour passe par le formateur commun (js/date-en-lettres.js) : il écrit le premier du mois comme partout.
    var base = 'Tableau du ' + window.dateEnLettres.jourEnLettres(numero) + ' ' + MOIS[jour.getMonth()];
    var pris = {};
    _fiches(liste).forEach(function (f) { pris[String(f.nom)] = true; });
    if (!pris[base]) return base;
    var n = 2;
    while (pris[base + ' (' + n + ')']) n++;
    return base + ' (' + n + ')';
}

/** Le nom d'une copie (fonction pure) : « Nom (copie) », puis « (copie 2) »… */
function nomDeLaCopie(liste, nom) {
    var pris = {};
    _fiches(liste).forEach(function (f) { pris[String(f.nom)] = true; });
    var base = String(nom).replace(/ \(copie(?: \d+)?\)$/, '');
    if (!pris[base + ' (copie)']) return base + ' (copie)';
    var n = 2;
    while (pris[base + ' (copie ' + n + ')']) n++;
    return base + ' (copie ' + n + ')';
}

/**
 * Le fond d'un tableau neuf (fonction pure) : celui du dernier tableau CRÉÉ dans le trimestre ; POINTILLÉ la première
 * fois (demande de Grégoire, 28 déc. 2026 : le fond pointillé par défaut). Un fond inconnu sur la dernière fiche
 * reste lu comme vierge : les tableaux déjà écrits ne changent pas.
 */
var FOND_DU_PREMIER_TABLEAU = 'pointille';
function fondInitial(liste) {
    var C = window.TableauBlancContenu;
    var dernier = _fiches(liste).slice().sort(function (a, b) {
        var da = String(a.dateCreation || ''), db_ = String(b.dateCreation || '');
        return da < db_ ? 1 : (da > db_ ? -1 : 0);
    })[0];
    return C.fondConnu(dernier ? dernier.fond : FOND_DU_PREMIER_TABLEAU);
}

/* ----- la base ----- */

function lireListe(trimestreId) {
    if (!trimestreId) return [];
    return _fiches(window.db.getSync(cleListe(trimestreId), []));
}

/** La liste RELUE, changée, écrite. Rend ce que `mutateur` a rendu en second (`[liste, resultat]`). */
function _modifierListe(trimestreId, mutateur) {
    var laCle = cleListe(trimestreId);
    var lue = window.db.getSync(laCle, []);
    var issue = mutateur(Array.isArray(lue) ? lue.slice() : []);
    if (!issue) return null;
    window.db.setSync(laCle, issue[0]);
    return issue[1];
}

function _idNeuf() {
    if (typeof window.genererIdUnique === 'function') return window.genererIdUnique(PREFIXE_ID);
    return PREFIXE_ID + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

/**
 * Le contenu d'un tableau, en COPIE sûre à manier (`TableauBlancContenu.normaliser`). Une clé absente : un contenu vide.
 * Lu dans la base À LA DEMANDE : ces clés ne sont pas chargées au démarrage (`CLE_A_LA_DEMANDE`, js/db.js), et
 * `getSync` ne les voit pas. ⛔ Une lecture qui échoue REJETTE : l'appelant n'ouvre pas un tableau vide à la place.
 * @returns {Promise<Object>}
 */
async function lireContenu(trimestreId, id) {
    return window.TableauBlancContenu.normaliser(await window.db.get(cleContenu(trimestreId, id), null));
}

/**
 * Crée un tableau vide : le contenu d'abord, la fiche ensuite.
 * @param {string} trimestreId
 * @param {{groupeActif: Object|null, jour?: Date, contenu?: Object, nom?: string, fond?: string, repriseDe?: string, modele?: string}} options
 * @returns {Object|null} la fiche créée ; null sans trimestre
 */
function creer(trimestreId, options) {
    if (!trimestreId) return null;
    options = options || {};
    var C = window.TableauBlancContenu;
    var maintenant = (options.jour || new Date());
    var id = _idNeuf();
    window.db.setSync(cleContenu(trimestreId, id), options.contenu || C.vide());
    var images = C.fichiersDesImages(options.contenu && options.contenu.objets);
    return _modifierListe(trimestreId, function (liste) {
        var fiche = {
            id: id,
            nom: options.nom || nomPropose(liste, maintenant),
            fond: C.fondConnu(options.fond || fondInitial(liste)),
            dateCreation: maintenant.toISOString(),
            dateModification: maintenant.toISOString()
        };
        // Une copie partage les images de l'original : mêmes fichiers, déjà inscrits à la liste du trimestre.
        if (images.length) fiche.images = images;
        if (options.repriseDe) fiche.repriseDe = options.repriseDe;
        if (options.modele) fiche.modele = options.modele;   // lot C2 : tiré de ce modèle de la bibliothèque
        var groupe = window.TableauBlancRangement.groupeAEcrire(options.groupeActif || null);
        if (groupe) fiche.groupeCoursId = groupe;
        liste.push(fiche);
        return [liste, fiche];
    });
}

/**
 * Change une fiche (nom, fond, date). Rend la fiche changée, ou null si elle n'est plus dans la liste.
 * @param {function(Object): void} changer - reçoit une COPIE de la fiche, à changer sur place
 */
function modifierFiche(trimestreId, id, changer) {
    return _modifierListe(trimestreId, function (liste) {
        var rang = -1;
        liste.forEach(function (f, i) { if (f && f.id === id) rang = i; });
        if (rang === -1) return null;
        var fiche = Object.assign({}, liste[rang]);
        changer(fiche);
        liste[rang] = fiche;
        return [liste, fiche];
    });
}

/** Renomme un tableau. Un nom vide ne change rien. */
function renommer(trimestreId, id, nom) {
    var propre = String(nom || '').trim();
    if (!propre) return null;
    return modifierFiche(trimestreId, id, function (f) { f.nom = propre; f.dateModification = new Date().toISOString(); });
}

/**
 * Duplique un tableau dans le groupe affiché : son contenu tel qu'il est ENREGISTRÉ, sous un id neuf.
 * @returns {Promise<Object|null>} la fiche de la copie
 */
async function dupliquer(trimestreId, id, options) {
    var source = lireListe(trimestreId).filter(function (f) { return f.id === id; })[0];
    if (!source) return null;
    var contenu = await lireContenu(trimestreId, id);
    return creer(trimestreId, {
        groupeActif: options && options.groupeActif,
        contenu: contenu,
        nom: nomDeLaCopie(lireListe(trimestreId), source.nom),
        fond: source.fond
    });
}

/* ----- reprendre un tableau d'un autre groupe ou d'un autre trimestre (lot C-b) ----- */

/**
 * Ce que la copie reprise contient (fonction pure) : tout, ou les images et les vidéos seules quand « Avec ce qui est écrit » est
 * décochée. Elles ne portent rien d'écrit ; ce qui lui était attaché (`sur`) part avec le reste de l'écriture.
 */
function contenuAReprendre(contenu, avecEcrit) {
    var C = window.TableauBlancContenu;
    var net = C.normaliser(contenu);
    if (avecEcrit) return net;
    net.objets = net.objets.filter(function (o) { return C.estMateriel(o); });   // images, vidéos et signes
    return net;
}

/** Le nom du tableau repris (fonction pure) : celui de l'original ; « (copie) » si le trimestre en a déjà un de ce nom. */
function nomDeLaReprise(liste, nom) {
    var pris = _fiches(liste).some(function (f) { return String(f.nom) === String(nom); });
    return pris ? nomDeLaCopie(liste, nom) : String(nom);
}

/** Le nom d'un tableau tiré d'un modèle (fonction pure, lot C2) : celui du modèle ; « (2) », « (3) » s'il est pris. */
function nomDuTirage(liste, nom) {
    var pris = {};
    _fiches(liste).forEach(function (f) { pris[String(f.nom)] = true; });
    var base = String(nom);
    if (!pris[base]) return base;
    var n = 2;
    while (pris[base + ' (' + n + ')']) n++;
    return base + ' (' + n + ')';
}

/**
 * Inscrit des fiches d'images à la liste de `versTrimestre` (celles qui n'y sont pas déjà, par leur id). Les FICHIERS
 * ne bougent pas : une liste de plus les désigne. À faire AVANT d'écrire le contenu qui les pose.
 * @param {string} versTrimestre
 * @param {Array<Object>} fiches - des fiches à `id` (copiées, jamais partagées)
 */
function inscrireFichesDImages(versTrimestre, fiches) {
    var neuves = _fiches(fiches);
    if (!versTrimestre || neuves.length === 0) return;
    var laCle = cleImages(versTrimestre);
    var lue = window.db.getSync(laCle, []);
    var liste = Array.isArray(lue) ? lue.slice() : [];
    var deja = {};
    liste.forEach(function (f) { if (f && f.id) deja[f.id] = true; });
    neuves = neuves.filter(function (f) { if (deja[f.id]) return false; deja[f.id] = true; return true; });
    if (neuves.length === 0) return;
    window.db.setSync(laCle, liste.concat(neuves.map(function (f) { return Object.assign({}, f); })));
}

/**
 * Inscrit à la liste des images de `versTrimestre` les fiches que `deTrimestre` tient pour ces fichiers. Les FICHIERS
 * ne sont pas copiés : deux listes désignent le même, et il ne part que lorsque plus aucune ne le désigne
 * (`libererImages`, la recherche des fichiers restés, la suppression d'un trimestre suivent cette règle du codex).
 */
function _partagerLesImages(deTrimestre, versTrimestre, ids) {
    if (deTrimestre === versTrimestre || ids.length === 0) return;
    var voulus = {};
    ids.forEach(function (id) { voulus[id] = true; });
    inscrireFichesDImages(versTrimestre, lireImages(deTrimestre).filter(function (f) { return voulus[f.id]; }));
}

/**
 * « Reprendre… » un tableau : une COPIE dans le groupe affiché de `versTrimestre`, sous un id neuf, avec son fond et
 * `repriseDe`. L'original ne change pas. Les images sont partagées (mêmes fichiers) ; d'un autre trimestre, leurs
 * fiches sont inscrites d'abord à la liste d'ici, puis le contenu, puis la fiche du tableau.
 * @param {{deTrimestre: string, versTrimestre: string, id: string}} quoi
 * @param {{groupeActif: Object|null, avecEcrit: boolean}} options
 * @returns {Promise<Object|null>} la fiche de la copie ; null si l'original n'est plus là
 */
async function reprendre(quoi, options) {
    var source = lireListe(quoi.deTrimestre).filter(function (f) { return f.id === quoi.id; })[0];
    if (!source || !quoi.versTrimestre) return null;
    var contenu = contenuAReprendre(await lireContenu(quoi.deTrimestre, quoi.id), !options || options.avecEcrit !== false);
    _partagerLesImages(quoi.deTrimestre, quoi.versTrimestre, window.TableauBlancContenu.fichiersDesImages(contenu.objets));
    return creer(quoi.versTrimestre, {
        groupeActif: options && options.groupeActif,
        contenu: contenu,
        nom: nomDeLaReprise(lireListe(quoi.versTrimestre), source.nom),
        fond: source.fond,
        repriseDe: source.id
    });
}

/**
 * Supprime un tableau : la fiche d'abord, le contenu ensuite. Rend les fichiers d'images que sa fiche désignait :
 * à l'appelant de les libérer (`libererImages`), une fois la fiche partie.
 * @returns {string[]}
 */
function supprimer(trimestreId, id) {
    var images = [];
    _modifierListe(trimestreId, function (liste) {
        liste.forEach(function (f) { if (f && f.id === id && Array.isArray(f.images)) images = f.images.slice(); });
        return [liste.filter(function (f) { return !f || f.id !== id; }), true];
    });
    window.db.removeSync(cleContenu(trimestreId, id));
    return images;
}

/**
 * Enregistre le contenu d'un tableau, puis date sa fiche. L'écriture du contenu est ATTENDUE : un échec est rendu
 * (`false`), rien n'est daté, et l'appelant garde le contenu en mémoire pour un nouvel essai.
 * ⛔ Un tableau dont la fiche n'est plus dans la liste (supprimé ailleurs) n'est pas réécrit : pas de contenu sans fiche.
 * @returns {Promise<boolean|null>} true : écrit ; false : échec ; null : la fiche n'existe plus, rien n'est écrit
 */
async function enregistrerContenu(trimestreId, id, contenu) {
    if (!lireListe(trimestreId).some(function (f) { return f.id === id; })) return null;
    try {
        await window.db.set(cleContenu(trimestreId, id), contenu);
    } catch (e) {
        console.error('[Tableau blanc] Le tableau n\'a pas pu être enregistré :', e && e.name);
        return false;
    }
    var images = window.TableauBlancContenu.fichiersDesImages(contenu && contenu.objets);
    modifierFiche(trimestreId, id, function (f) {
        f.dateModification = new Date().toISOString();
        if (images.length) f.images = images; else delete f.images;
    });
    return true;
}

/* ----- les images (lot C) ----- */

function lireImages(trimestreId) {
    if (!trimestreId) return [];
    return _fiches(window.db.getSync(cleImages(trimestreId), []));
}

function idImageNeuf() {
    if (typeof window.genererIdUnique === 'function') return window.genererIdUnique(PREFIXE_IMAGE);
    return PREFIXE_IMAGE + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

/**
 * Range une image : LE FICHIER D'ABORD, sa fiche dans la liste du trimestre ensuite. Un échec du fichier rejette et
 * n'inscrit rien. Après cet appel, le fichier est désigné : le poser sur un tableau peut suivre.
 * @param {string} trimestreId
 * @param {Blob} blob - l'image déjà réduite (JPEG)
 * @param {{nom?: string, largeur: number, hauteur: number}} mesures
 * @returns {Promise<Object>} la fiche inscrite
 */
async function inscrireImage(trimestreId, blob, mesures) {
    if (!trimestreId) throw new Error('sans trimestre');
    var id = idImageNeuf();
    await window.travauxStockage.stockerBlob(id, blob, '', '', { notifier: false });
    var fiche = {
        id: id,
        nomFichier: id + '.jpg',
        typeMIME: blob.type || 'image/jpeg',
        tailleFichier: blob.size,
        largeur: mesures.largeur,
        hauteur: mesures.hauteur,
        source: 'tableau-blanc',
        dateImport: new Date().toISOString()
    };
    var laCle = cleImages(trimestreId);
    var lue = window.db.getSync(laCle, []);
    window.db.setSync(laCle, (Array.isArray(lue) ? lue.slice() : []).concat([fiche]));
    return fiche;
}

/** Les fichiers que désignent les tableaux du trimestre, par leur fiche (`images`) : `{ id: true }`. */
function imagesDesTableaux(trimestreId) {
    var ids = {};
    lireListe(trimestreId).forEach(function (f) {
        (Array.isArray(f.images) ? f.images : []).forEach(function (id) { ids[id] = true; });
    });
    return ids;
}

/** Vrai si aucune liste de fichiers (tous trimestres, démo comprise) ne désigne plus cet id. Règle : js/codex.js. */
function _plusAucuneListeNeDesigne(id) {
    var C = window.Codex;
    if (!C || typeof C.idsReferencesParLesListes !== 'function' || typeof C.cleReferenceDesFichiers !== 'function') return false;
    var donnees = {};
    (window.db.keysSync() || []).forEach(function (k) {
        if (C.cleReferenceDesFichiers(k)) donnees[k] = window.db.getSync(k, null);
    });
    return !C.idsReferencesParLesListes(donnees)[id];
}

/**
 * Libère des images que le tableau qu'on ferme (ou qu'on supprime) ne désigne plus. Pour chaque id :
 *   - un tableau du trimestre le désigne encore (sa fiche) : rien ne bouge ;
 *   - sinon sa fiche sort de la liste du trimestre ;
 *   - puis, si plus aucune liste d'aucun trimestre ne le désigne, le fichier sort du magasin.
 * ⛔ Dans le doute (règle du codex absente, échec), le fichier RESTE : une image de trop se retrouve, une image
 * retirée à tort est perdue. Ne touche jamais qu'aux ids reçus.
 * @param {string} trimestreId
 * @param {string[]} ids - les fichiers à examiner
 * @returns {Promise<{sorties: string[], retires: string[]}>} `sorties` : sortis de la liste ; `retires` : sortis du magasin
 */
async function libererImages(trimestreId, ids) {
    var rapport = { sorties: [], retires: [] };
    if (!trimestreId || !Array.isArray(ids) || ids.length === 0) return rapport;
    var encore = imagesDesTableaux(trimestreId);
    var aSortir = {};
    ids.forEach(function (id) { if (id && !encore[id]) aSortir[id] = true; });
    if (Object.keys(aSortir).length === 0) return rapport;
    var laCle = cleImages(trimestreId);
    var lue = window.db.getSync(laCle, []);
    if (Array.isArray(lue) && lue.some(function (f) { return f && aSortir[f.id]; })) {
        window.db.setSync(laCle, lue.filter(function (f) { return !f || !aSortir[f.id]; }));
    }
    rapport.sorties = Object.keys(aSortir);
    for (var i = 0; i < rapport.sorties.length; i++) {
        var id = rapport.sorties[i];
        if (!_plusAucuneListeNeDesigne(id)) continue;
        try {
            await window.travauxStockage.supprimerBlob(id);
            rapport.retires.push(id);
        } catch (e) {
            console.warn('[Tableau blanc] Une image n\'a pas pu être retirée du magasin :', e && e.name);
        }
    }
    return rapport;
}

window.TableauBlancTableaux = {
    NOM_LISTE: NOM_LISTE,
    NOM_CONTENU: NOM_CONTENU,
    cleListe: cleListe,
    cleContenu: cleContenu,
    NOM_IMAGES: NOM_IMAGES,
    cleImages: cleImages,
    lireImages: lireImages,
    inscrireImage: inscrireImage,
    imagesDesTableaux: imagesDesTableaux,
    libererImages: libererImages,
    tableauxAffiches: tableauxAffiches,
    nomPropose: nomPropose,
    nomDeLaCopie: nomDeLaCopie,
    fondInitial: fondInitial,
    lireListe: lireListe,
    lireContenu: lireContenu,
    creer: creer,
    modifierFiche: modifierFiche,
    renommer: renommer,
    dupliquer: dupliquer,
    contenuAReprendre: contenuAReprendre,
    nomDeLaReprise: nomDeLaReprise,
    nomDuTirage: nomDuTirage,
    inscrireFichesDImages: inscrireFichesDImages,
    plusAucuneListeNeDesigne: _plusAucuneListeNeDesigne,
    reprendre: reprendre,
    supprimer: supprimer,
    enregistrerContenu: enregistrerContenu
};

})();
