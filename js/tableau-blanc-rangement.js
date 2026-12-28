/* ===============================
   MODULE TABLEAU-BLANC-RANGEMENT — les documents du tableau blanc, par trimestre et par groupe (27 déc. 2026)

   LE DÉFAUT. Jusqu'à ce lot, la liste des documents du tableau blanc (l'ancienne « Modélisation », aujourd'hui Animation › Tableau blanc)
   vivait sous la clé `fichiersModelisation`, sans préfixe : une seule liste pour tous les trimestres et pour la démo.
   Leurs annotations, elles, sont rangées par trimestre (`<trimestre>_annotationsTravaux`). Au passage à l'hiver, les
   documents de l'automne restaient affichés, sans leurs traits.

   CE QUE FAIT CE MODULE.
   - LA SOURCE : la liste vit maintenant sous `<trimestre>_fichiersModelisation` (le nom est au registre de
     js/trimestres.js), et chaque fiche peut porter `groupeCoursId`. `documentsAffiches` dit ce qu'un groupe voit ;
     `autresDocuments`, ce que « Reprendre… » offre.
   - LE STOCK : `ranger` répartit l'ancienne liste commune. Chaque document va dans CHAQUE trimestre qui porte pour lui
     une annotation réelle (démo comprise) ; sans annotation, dans le trimestre dont les dates contiennent son import ;
     sinon, dans le trimestre réel actif. Il arrive sans groupe : commun à tous les groupes du trimestre.

   ⛔ Inscrire le nom au registre ne suffisait pas (mesuré sous Chromium le 27 déc. 2026) : sur un appareil en service,
   la liste restait sous l'ancienne clé que plus rien ne lisait, ou les boucles du démarrage la versaient entière dans
   le trimestre actif, loin de ses annotations. D'où `CLES_A_REPARTITION_PROPRE` (js/trimestres.js), que ces boucles
   sautent, et cette répartition.

   PAS DE DRAPEAU « FAIT ». La présence de l'ancienne clé déclenche la reprise : un codex d'avant, ouvert ou réuni, la
   ramène. Elle rejoue au démarrage (js/main.js), après l'ouverture et la réunion d'un codex (js/codex.js) et quand
   l'outil s'allume (js/modelisation.js), par `rangerSansEchec`. Rejouée, elle ne change rien : une fiche déjà en place garde sa version.

   Aucun fichier, aucune annotation, aucune vignette n'est déplacé ni réécrit : seules les fiches changent de liste.

   Dépendances, lues à l'appel : db, window.travauxUI.annotationContientDuContenu (la règle d'une annotation réelle).
   Bancs : tests/unit/tableau-blanc-rangement.test.js, tests/integration/tableau-blanc-rangement.spec.js.
   =============================== */

(function () {
'use strict';

/** Le nom de la liste, sans préfixe. Gardé tel quel : le codex, les fichiers restés et la démo le reconnaissent déjà. */
var NOM = 'fichiersModelisation';
var ANNOTATIONS = 'annotationsTravaux';
var DEMO = 'demo';

function _a(objet, nom) { return !!objet && Object.prototype.hasOwnProperty.call(objet, nom); }

function _estLaDemo(t) { return !!t && (t.id === DEMO || t.isDemo === true); }

/** Les fiches d'une liste : des objets qui portent un `id`. Le reste (null, valeur abîmée) n'est pas une fiche. */
function _fiches(valeur) {
    return Array.isArray(valeur) ? valeur.filter(function (f) { return f && typeof f === 'object' && f.id; }) : [];
}

/** Les trimestres d'un espace lu, sans doublon d'id (le premier de chaque id est gardé, comme `obtenirTrimestres`). */
function _trimestres(donnees) {
    var vus = {};
    return (Array.isArray(donnees && donnees.trimestres) ? donnees.trimestres : []).filter(function (t) {
        if (!t || !t.id || vus[t.id]) return false;
        vus[t.id] = true;
        return true;
    });
}

var ISO = /^\d{4}-\d{2}-\d{2}/;

/** Les dates d'un cadre de calendrier : son début, et la plus tardive de ses fins. `debutTrimestre` : l'ancien nom. */
function _bornes(cadre) {
    var c = cadre && typeof cadre === 'object' ? cadre : {};
    var jour = function (v) { return typeof v === 'string' && ISO.test(v) ? v.slice(0, 10) : null; };
    var debut = jour(c.dateDebut) || jour(c.debutTrimestre);
    var fin = [jour(c.finCours), jour(c.finTrimestre), jour(c.remiseNotes)].filter(Boolean).sort().pop() || null;
    return debut && fin && debut <= fin ? { debut: debut, fin: fin } : null;
}

/**
 * LE PLAN de la reprise (fonction pure). `donnees` : un espace lu, clé → valeur (`trimestres`, l'ancienne liste, et pour
 * chaque trimestre ses annotations, son cadre de calendrier et sa liste en place).
 * @param {Object} donnees
 * @param {{annotationContient: function(Object): boolean}} options - la règle d'une annotation réelle (travaux-ui.js)
 * @returns {{raison: string|null, documents: number, versements: Object<string, Array>, attendus: Object<string, string[]>, parRegle: {annotation: number, date: number, actif: number}}}
 *   `raison` non nulle : rien à faire (`absente`, `sans-trimestre`, `demo-ouverte`). `versements[cle]` : les fiches à
 *   AJOUTER à la liste en place ; `attendus[cle]` : tous les ids qui doivent s'y relire avant de retirer l'ancienne clé.
 */
function planDeReprise(donnees, options) {
    var plan = { raison: null, documents: 0, versements: {}, attendus: {}, parRegle: { annotation: 0, date: 0, actif: 0 } };
    if (!_a(donnees, NOM) || donnees[NOM] === null || donnees[NOM] === undefined) { plan.raison = 'absente'; return plan; }
    var trimestres = _trimestres(donnees);
    var reels = trimestres.filter(function (t) { return !_estLaDemo(t); });
    // Sans trimestre réel, l'ancienne clé est la bonne : `cle()` la rend telle quelle.
    if (reels.length === 0) { plan.raison = 'sans-trimestre'; return plan; }
    // La démo ouverte n'est pas un trimestre où ranger le travail de la personne (#1289) : la reprise attend sa sortie.
    if (trimestres.some(function (t) { return _estLaDemo(t) && t.actif === true; })) { plan.raison = 'demo-ouverte'; return plan; }

    var contient = options && typeof options.annotationContient === 'function' ? options.annotationContient : function () { return false; };
    var actif = reels.filter(function (t) { return t.actif === true; })[0] || reels[reels.length - 1];
    var prefixes = reels.map(function (t) { return t.id; });
    if (Array.isArray(donnees[DEMO + '_' + ANNOTATIONS])) prefixes.push(DEMO);

    var annotes = {};   // préfixe → { fichierId: true } pour les annotations qui portent un contenu réel
    prefixes.forEach(function (p) {
        annotes[p] = {};
        (Array.isArray(donnees[p + '_' + ANNOTATIONS]) ? donnees[p + '_' + ANNOTATIONS] : []).forEach(function (a) {
            if (a && a.fichierId && contient(a)) annotes[p][a.fichierId] = true;
        });
    });
    var bornes = {};
    reels.forEach(function (t) { bornes[t.id] = _bornes(donnees[t.id + '_cadreCalendrier']); });

    var enPlace = {};   // clé → { id: true }
    function listeEnPlace(cleListe) {
        if (!enPlace[cleListe]) {
            enPlace[cleListe] = {};
            _fiches(donnees[cleListe]).forEach(function (f) { enPlace[cleListe][f.id] = true; });
        }
        return enPlace[cleListe];
    }

    var dejaVus = {};
    _fiches(donnees[NOM]).forEach(function (doc) {
        if (dejaVus[doc.id]) return;   // un id en double dans l'ancienne liste : la première fiche vaut
        dejaVus[doc.id] = true;
        plan.documents++;
        var destinations = prefixes.filter(function (p) { return annotes[p][doc.id]; });
        if (destinations.length > 0) {
            plan.parRegle.annotation++;
        } else {
            var jour = typeof doc.dateImport === 'string' && ISO.test(doc.dateImport) ? doc.dateImport.slice(0, 10) : null;
            var parDate = jour ? reels.filter(function (t) { return bornes[t.id] && bornes[t.id].debut <= jour && jour <= bornes[t.id].fin; }) : [];
            if (parDate.length > 0) {
                // Deux trimestres dont les dates se recouvrent : l'actif s'il en est, sinon le premier du registre.
                destinations = [(parDate.filter(function (t) { return t.id === actif.id; })[0] || parDate[0]).id];
                plan.parRegle.date++;
            } else {
                destinations = [actif.id];
                plan.parRegle.actif++;
            }
        }
        destinations.forEach(function (p) {
            var cleListe = p + '_' + NOM;
            if (!plan.attendus[cleListe]) plan.attendus[cleListe] = [];
            plan.attendus[cleListe].push(doc.id);
            if (listeEnPlace(cleListe)[doc.id]) return;   // une fiche déjà en place garde sa version
            if (!plan.versements[cleListe]) plan.versements[cleListe] = [];
            plan.versements[cleListe].push(doc);
        });
    });
    return plan;
}

var _enCours = null;
var _suspendue = false;

/**
 * Suspend la reprise (`true`) ou la rend (`false`). L'ouverture d'un codex la suspend : elle rejoue le démarrage avant
 * sa purge, qui retirerait les listes rangées que le fichier ne porte pas. Suspendue, la reprise ne lit ni n'écrit rien :
 * l'ancienne liste reste en place, et l'appel suivant la range.
 */
function suspendre(oui) { _suspendue = oui === true; }

/**
 * LA REPRISE : écrit le plan. Ordre strict (modèle : `migrerCartouchesVersNamespace`) : écrire, vider la file, relire
 * chaque liste, puis seulement retirer l'ancienne clé. Un échec laisse tout en place ; le prochain appel réessaie.
 * @returns {Promise<{raison: string|null, documents: number, ajoutes: number, echecs: string[], ancienneCleRetiree: boolean}>}
 */
function ranger() {
    if (_enCours) return _enCours;
    _enCours = _ranger().then(
        function (r) { _enCours = null; return r; },
        function (e) { _enCours = null; throw e; }
    );
    return _enCours;
}

async function _ranger() {
    var rapport = { raison: null, documents: 0, ajoutes: 0, echecs: [], ancienneCleRetiree: false };
    if (_suspendue) { rapport.raison = 'suspendue'; return rapport; }
    var db = window.db;
    var ancienne = db ? db.getSync(NOM, null) : null;
    if (ancienne === null || ancienne === undefined) { rapport.raison = 'absente'; return rapport; }
    var regle = window.travauxUI && window.travauxUI.annotationContientDuContenu;
    if (typeof regle !== 'function') { rapport.raison = 'regle-absente'; return rapport; }

    var donnees = { trimestres: db.getSync('trimestres', []) };
    donnees[NOM] = ancienne;
    _trimestres(donnees).map(function (t) { return t.id; }).concat([DEMO]).forEach(function (p) {
        [ANNOTATIONS, 'cadreCalendrier', NOM].forEach(function (nom) {
            var v = db.getSync(p + '_' + nom, null);
            if (v !== null && v !== undefined) donnees[p + '_' + nom] = v;
        });
    });

    var plan = planDeReprise(donnees, { annotationContient: regle });
    rapport.raison = plan.raison;
    rapport.documents = plan.documents;
    if (plan.raison) return rapport;

    Object.keys(plan.versements).forEach(function (cleListe) {
        var liste = _fiches(db.getSync(cleListe, []));
        var dejaLa = {};
        liste.forEach(function (f) { dejaLa[f.id] = true; });
        var neuves = plan.versements[cleListe].filter(function (f) { return !dejaLa[f.id]; });
        if (neuves.length === 0) return;
        // security-ok: réunion de deux listes DÉJÀ stockées (l'ancienne liste commune et celle du trimestre).
        db.setSync(cleListe, liste.concat(neuves));
        rapport.ajoutes += neuves.length;
    });

    // Vider la file AVANT de relire : sans cela, on retirerait l'ancienne clé sur la foi d'une écriture pendante.
    try {
        if (typeof db.flush === 'function') await db.flush();
    } catch (e) {
        rapport.echecs.push('file');
        console.error('[Tableau blanc] Rangement interrompu : la file d\'écriture ne s\'est pas vidée. L\'ancienne liste reste en place.', e);
        return rapport;
    }

    Object.keys(plan.attendus).forEach(function (cleListe) {
        var relus = {};
        _fiches(db.getSync(cleListe, null)).forEach(function (f) { relus[f.id] = true; });
        if (plan.attendus[cleListe].some(function (id) { return !relus[id]; })) rapport.echecs.push(cleListe);
    });
    if (rapport.echecs.length > 0) {
        console.error('[Tableau blanc] Rangement interrompu : ' + rapport.echecs.length + ' liste(s) ne se relisent pas entières. ' +
            'L\'ancienne liste reste en place, rien n\'est perdu, et le rangement sera repris.', rapport.echecs);
        return rapport;
    }

    db.removeSync(NOM);
    rapport.ancienneCleRetiree = true;
    return rapport;
}

/**
 * La reprise, pour ses appelants du démarrage et du codex : elle ne lève jamais. Un échec laisse l'ancienne liste en
 * place ; le prochain appel réessaie.
 * @returns {Promise<Object|null>} le rapport de `ranger`, ou null si elle a levé
 */
async function rangerSansEchec() {
    try {
        return await ranger();
    } catch (e) {
        console.error('[Tableau blanc] Rangement des documents remis à plus tard :', e);
        return null;
    }
}

/* ----- ce qu'un groupe voit ----- */

function _groupeDe(groupes, id) {
    return (Array.isArray(groupes) ? groupes : []).filter(function (g) { return g && g.id === id; })[0] || null;
}

/**
 * Un document est COMMUN quand il n'a pas de groupe, ou que son groupe n'existe plus dans le trimestre : sans cette
 * règle, supprimer un groupe rendrait ses documents introuvables.
 */
function estCommun(doc, groupes) {
    return !doc || !doc.groupeCoursId || !_groupeDe(groupes, doc.groupeCoursId);
}

/** L'id à écrire sur un document qu'on ouvre : celui du groupe actif ; rien en mode cours ou sans groupe. */
function groupeAEcrire(groupeActif) {
    return groupeActif && !groupeActif.modeCours && groupeActif.id ? groupeActif.id : null;
}

/**
 * Les documents affichés (fonction pure) : ceux du groupe actif et les communs ; en mode cours, les communs et ceux de
 * tous les groupes du cours ; sans groupe actif, les communs.
 * @param {Array} liste - la liste ENTIÈRE du trimestre
 * @param {{groupeActif: Object|null, groupes: Array}} contexte - `groupeCoursActif` et les groupes du trimestre
 */
function documentsAffiches(liste, contexte) {
    var groupes = contexte && contexte.groupes;
    var actif = contexte && contexte.groupeActif;
    return _fiches(liste).filter(function (doc) {
        if (estCommun(doc, groupes)) return true;
        if (!actif) return false;
        if (actif.modeCours) return _groupeDe(groupes, doc.groupeCoursId).coursId === actif.coursId;
        return doc.groupeCoursId === actif.id;
    });
}

/**
 * Ce que « Reprendre… » offre (fonction pure) : les documents des autres groupes du trimestre affiché et ceux des
 * autres trimestres, rangés par trimestre puis par groupe. Ceux qui sont déjà affichés n'y sont pas ; un même document
 * rangé dans deux trimestres n'est offert qu'une fois. La démo et les vrais trimestres ne se voient pas l'un l'autre.
 * @param {Object} donnees - `trimestres`, et par trimestre sa liste et ses `groupesCours`
 * @param {{trimestreId: string, affiches: Array, nom?: string}} contexte - `nom` : une autre liste rangée selon la même
 *   règle (lot C-b : les tableaux, `tableauxBlancs`) ; sans lui, les documents
 * @returns {Array<{trimestre: Object, groupes: Array<{groupe: Object|null, documents: Array}>}>} `groupe` nul : commun
 */
function autresDocuments(donnees, contexte) {
    var ici = contexte && contexte.trimestreId;
    var trimestres = _trimestres(donnees);
    var actuel = trimestres.filter(function (t) { return t.id === ici; })[0] || null;
    if (!actuel) return [];
    var enDemo = _estLaDemo(actuel);
    var sources = [actuel].concat(trimestres.filter(function (t) { return t.id !== ici && _estLaDemo(t) === enDemo; }));
    var nomDeLaListe = (contexte && contexte.nom) || NOM;
    var pris = {};
    _fiches(contexte && contexte.affiches).forEach(function (f) { pris[f.id] = true; });
    var resultat = [];
    sources.forEach(function (t) {
        var groupesDuTrimestre = Array.isArray(donnees[t.id + '_groupesCours']) ? donnees[t.id + '_groupesCours'] : [];
        var parGroupe = [];
        var rang = {};
        _fiches(donnees[t.id + '_' + nomDeLaListe]).forEach(function (doc) {
            if (pris[doc.id]) return;
            pris[doc.id] = true;
            var groupe = estCommun(doc, groupesDuTrimestre) ? null : _groupeDe(groupesDuTrimestre, doc.groupeCoursId);
            var cleGroupe = groupe ? groupe.id : '';
            if (rang[cleGroupe] === undefined) { rang[cleGroupe] = parGroupe.length; parGroupe.push({ groupe: groupe, documents: [] }); }
            parGroupe[rang[cleGroupe]].documents.push(doc);
        });
        if (parGroupe.length > 0) resultat.push({ trimestre: t, groupes: parGroupe });
    });
    return resultat;
}

window.TableauBlancRangement = {
    NOM: NOM,
    planDeReprise: planDeReprise,
    ranger: ranger,
    rangerSansEchec: rangerSansEchec,
    suspendre: suspendre,
    estCommun: estCommun,
    groupeAEcrire: groupeAEcrire,
    documentsAffiches: documentsAffiches,
    autresDocuments: autresDocuments
};

})();
