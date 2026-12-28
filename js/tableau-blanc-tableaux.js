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

   Dépendances, lues à l'appel : db, window.TableauBlancRangement, window.TableauBlancContenu.
   Banc : tests/unit/tableau-blanc-tableaux.test.js.
   =============================== */

(function () {
'use strict';

var NOM_LISTE = 'tableauxBlancs';
var NOM_CONTENU = 'tableauBlanc';
var PREFIXE_ID = 'TB_';

/** La clé de la liste des tableaux d'un trimestre. */
function cleListe(trimestreId) { return trimestreId + '_' + NOM_LISTE; }

/** La clé du contenu d'un tableau. */
function cleContenu(trimestreId, id) { return trimestreId + '_' + NOM_CONTENU + '_' + id; }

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

/** Le fond d'un tableau neuf (fonction pure) : celui du dernier tableau CRÉÉ dans le trimestre ; vierge la première fois. */
function fondInitial(liste) {
    var C = window.TableauBlancContenu;
    var dernier = _fiches(liste).slice().sort(function (a, b) {
        var da = String(a.dateCreation || ''), db_ = String(b.dateCreation || '');
        return da < db_ ? 1 : (da > db_ ? -1 : 0);
    })[0];
    return C.fondConnu(dernier ? dernier.fond : null);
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
 * @param {{groupeActif: Object|null, jour?: Date, contenu?: Object, nom?: string, fond?: string}} options
 * @returns {Object|null} la fiche créée ; null sans trimestre
 */
function creer(trimestreId, options) {
    if (!trimestreId) return null;
    options = options || {};
    var C = window.TableauBlancContenu;
    var maintenant = (options.jour || new Date());
    var id = _idNeuf();
    window.db.setSync(cleContenu(trimestreId, id), options.contenu || C.vide());
    return _modifierListe(trimestreId, function (liste) {
        var fiche = {
            id: id,
            nom: options.nom || nomPropose(liste, maintenant),
            fond: C.fondConnu(options.fond || fondInitial(liste)),
            dateCreation: maintenant.toISOString(),
            dateModification: maintenant.toISOString()
        };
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

/** Supprime un tableau : la fiche d'abord, le contenu ensuite. */
function supprimer(trimestreId, id) {
    _modifierListe(trimestreId, function (liste) {
        return [liste.filter(function (f) { return !f || f.id !== id; }), true];
    });
    window.db.removeSync(cleContenu(trimestreId, id));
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
    modifierFiche(trimestreId, id, function (f) { f.dateModification = new Date().toISOString(); });
    return true;
}

window.TableauBlancTableaux = {
    NOM_LISTE: NOM_LISTE,
    NOM_CONTENU: NOM_CONTENU,
    cleListe: cleListe,
    cleContenu: cleContenu,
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
    supprimer: supprimer,
    enregistrerContenu: enregistrerContenu
};

})();
