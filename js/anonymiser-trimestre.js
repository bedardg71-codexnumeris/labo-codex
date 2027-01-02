/* ===============================
   ANONYMISER ET FIGER UN TRIMESTRE CLOS — LA LOGIQUE (1.325, 2 janv. 2027)
   ===============================
   Cadrage : plans de travail/CADRAGE-2027-01-02-anonymiser-et-figer.md. Décisions de Grégoire (28 et 30 déc. 2026,
   2 janv. 2027) : détruire le nom, garder les données ; aucun retour possible au nom ; le trimestre reste dans Luciole
   et s'ouvre comme avant ; plus rien n'y change, sauf le bilan et l'appréciation des élèves.

   CE QUE LE GESTE FAIT, sur un trimestre DÉJÀ CLOS et qui n'est pas ouvert à l'écran :
     1. lit tout le trimestre (ses clés `<id>_…`, les séances de ses groupes-cours, ses copies de modèles) ;
     2. en prépare la réécriture par le moteur du fichier anonymisé (`CodexDataAnonyme.construireSurPlace`) : chaque
        élève reçoit un identifiant et un surnom tirés au hasard ; aucune table de correspondance n'existe, ni ici ni
        ailleurs : le lien ne vit que dans la mémoire de la fenêtre, et part avec elle ;
     3. fait relire les passages douteux (la fenêtre : js/cloture-trimestre.js, mode `anonymiser`) ;
     4. refuse d'écrire s'il resterait un DA ou un nom connu ;
     5. écrit : les clés réécrites, les clés détruites, les fichiers des productions retirés, puis la marque
        `anonymise` sur le trimestre au registre.

   UNE ÉCRITURE QUI NE RESTE PAS À MOITIÉ FAITE. Une panne entre deux clés laisserait des fiches sous le DA et d'autres
   sous l'identifiant, sans rien pour les relier. Le plan entier (déjà anonymisé : il ne porte aucun nom) est donc
   d'abord rangé d'UN seul geste sous `_anonymisationEnCours` ; il est ensuite exécuté, puis retiré. Au démarrage, un
   plan resté là est repris (`reprendre`) : chaque pas se rejoue sans dommage.

   LE TRIMESTRE FIGÉ. La marque `anonymise` du registre est lue par : `desarchiverTrimestre` (refus), le garde-fou des
   écritures (modes.js : « Permission d'écriture » ne lève plus rien), la bibliothèque des trimestres et le bandeau de
   lecture seule (trimestres.js), le rappel de l'accueil (cloture-trimestre.js), la fusion et l'ouverture d'un codex
   (codex.js).

   Dépendances (à l'appel) : db, obtenirTrimestres, CodexDataAnonyme, FichiersRestes.
   Clé écrite : `_anonymisationEnCours` (le temps du geste). Champ écrit au registre `trimestres` : `anonymise`.
*/
(function() {
'use strict';

var CLE_EN_COURS = '_anonymisationEnCours';

/* ===============================
   LES MOTS — VALIDÉS par Grégoire le 2 janv. 2027, 9 h 09 à 9 h 38 (rapport du lot, A1 à A40)
   =============================== */
var MOTS = {
    menu: 'Anonymiser et figer…',
    menuTitre: 'Détruire les noms de ce trimestre et le garder en lecture seule, pour de bon',
    titre: function(nom) { return 'Anonymiser et figer le trimestre « ' + nom + ' »'; },
    intro: 'Ce geste détruit les noms et les DA des élèves de ce trimestre, ainsi que leurs productions. Le trimestre reste dans Luciole et s\'ouvre comme avant : chaque élève y porte un surnom tiré au hasard, avec ses notes, ses évaluations et tes commentaires. Plus rien n\'y changera, sauf ton bilan et l\'appréciation des élèves. Ce geste ne se défait pas : aucun nom ne pourra être retrouvé.',
    conservation: 'Avant de continuer, vérifie combien de temps ton cégep exige de garder les noms avec les notes (révision de notes, plainte, demande du registrariat). Après ce geste, Luciole ne pourra plus dire à qui appartient une note.',
    etape1Aide: 'Facultatif. Un fichier pour la recherche, hors de Luciole : les résultats du trimestre, sans nom ni DA. Le trimestre anonymisé reste de toute façon dans Luciole. Les surnoms du fichier ne sont pas ceux que les élèves porteront dans Luciole.',
    etape2: '2. Ce qui disparaît, ce qui reste',
    detruit: 'Détruit dans Luciole : le nom, le prénom et le DA de chaque élève, son programme, les informations confidentielles, les productions déposées et ce que tu y as tracé à la main, la corbeille et les copies de sécurité de ce trimestre.',
    reste: 'Reste : les évaluations avec les niveaux par critère, les notes, tes commentaires et tes rétroactions, les tampons et les codes posés, les présences, les interventions, les services adaptés et la mesure d\'aide, ton matériel, ta planification et ta carte d\'alignement.',
    resteDehors: 'Luciole ne peut pas détruire tes fichiers : les codex déjà enregistrés, les archives et les fichiers exportés de ce trimestre portent encore les noms. Après ce geste, mets ton codex à jour, puis supprime toi-même les anciens fichiers.',
    limites: 'Anonymisé ne veut pas dire sans risque : dans un petit groupe, une combinaison rare ou un commentaire peut suffire à reconnaître quelqu\'un. Ce que tu as écrit à la main sur un tableau blanc n\'est pas relu.',
    suivis: function(n) {
        return n > 1
            ? n + ' élèves de ce trimestre sont inscrits au suivi d\'un trimestre à l\'autre. La copie de leur dossier y reste sous leur nom : leurs notes pourraient se recouper avec celles de ce trimestre.'
            : '1 élève de ce trimestre est inscrit au suivi d\'un trimestre à l\'autre. La copie de son dossier y reste sous son nom : ses notes pourraient se recouper avec celles de ce trimestre.';
    },
    etape3: '3. Relire, puis anonymiser',
    attenteFichier: 'Décide d\'abord du fichier : prépare-le, ou choisis de ne pas en garder.',
    preparer: 'Préparer l\'anonymisation',
    preparation: 'Lecture du trimestre…',
    pret: function(eleves) { return 'Prêt : ' + eleves + (eleves > 1 ? ' élèves recevront un surnom.' : ' élève recevra un surnom.'); },
    passagesAide: 'Dans les textes, ces mots sont peut-être des noms. Pour chacun, dis ce qu\'il devient dans le trimestre.',
    saisie: function(nom) { return 'Pour anonymiser et figer, retape le nom du trimestre (« ' + nom + ' ») :'; },
    bouton: 'Anonymiser et figer',
    enCours: 'Anonymisation en cours…',
    fait: function(nom) { return 'Trimestre « ' + nom + ' » anonymisé et figé.'; },
    faitSuite: 'Mets ton codex à jour, puis supprime les anciens fichiers de ce trimestre.',
    fichiersRestes: 'Des fichiers de ses productions sont restés dans ce navigateur. Réglages › Données › Maintenance les retrouve.',
    repris: function(nom) { return 'L\'anonymisation du trimestre « ' + nom + ' », interrompue, vient d\'être terminée.'; },
    bandeau: 'ANONYMISÉ ET FIGÉ',
    bandeauSuite: 'Les productions déposées ont été retirées ; les évaluations, les commentaires et les résultats restent.',
    ligne: 'Anonymisé',
    // A38 (validé par Grégoire, 2 janv. 2027, 9 h 19) : ce que la page d'Annoter dit d'une production dont le
    // fichier est parti à l'anonymisation.
    production: {
        etiquette: 'Production retirée',   // A39, le titre au-dessus de la phrase (validé, 2 janv. 2027, 9 h 38)
        message: 'Cette production a été retirée quand le trimestre a été anonymisé. Ses évaluations et ses traces restent.'
    },
    refus: {
        introuvable: 'Trimestre non trouvé',
        nonClos: 'Ce trimestre n\'est pas clos. Clos-le d\'abord.',
        actif: 'Ce trimestre est ouvert à l\'écran. Active un autre trimestre d\'abord.',
        deja: 'Ce trimestre est déjà anonymisé.',
        aucunEleve: 'Ce trimestre n\'a aucun élève : il n\'y a rien à anonymiser.',
        rouvrir: 'Ce trimestre est anonymisé et figé : il ne se rouvre plus.',
        // A40 (validé par Grégoire, 2 janv. 2027, 9 h 38) : la suite de « Non enregistré : » quand on tente d'écrire dans un trimestre figé.
        ecrire: 'ce trimestre est anonymisé et figé. Seuls le bilan et l\'appréciation des élèves s\'y écrivent encore.'
    },
    erreurs: {
        fuite: 'Rien n\'est changé : un nom ou un DA resterait dans le trimestre. Revois les passages laissés tels quels.',
        preparation: 'Le trimestre n\'a pas pu être lu. Rien n\'est changé.',
        ecriture: 'L\'anonymisation n\'a pas pu se terminer. Recharge la page : Luciole la reprendra où elle s\'est arrêtée.'
    }
};

/* ===============================
   L'ÉTAT
   =============================== */

function _trimestres() {
    var liste = typeof window.obtenirTrimestres === 'function' ? window.obtenirTrimestres() : window.db.getSync('trimestres', []);
    return Array.isArray(liste) ? liste : [];
}

function _trimestre(id) {
    return _trimestres().filter(function(t) { return t && t.id === id; })[0] || null;
}

/** Ce trimestre (son identifiant ou sa fiche du registre) est-il anonymisé ? */
function estAnonymise(trimestre) {
    var t = (trimestre && typeof trimestre === 'object') ? trimestre : _trimestre(trimestre);
    return !!t && !!t.anonymise && typeof t.anonymise === 'object';
}

/** Le trimestre ouvert à l'écran est-il anonymisé ? */
function actifEstAnonymise() {
    return _trimestres().some(function(t) { return t && t.actif === true && estAnonymise(t); });
}

/** Pourquoi ce trimestre ne peut pas être anonymisé, ou `null`. */
function refus(id) {
    var t = _trimestre(id);
    if (!t) return MOTS.refus.introuvable;
    if (estAnonymise(t)) return MOTS.refus.deja;
    if (!t.archive) return MOTS.refus.nonClos;
    if (t.actif) return MOTS.refus.actif;
    return null;
}

/* ===============================
   LIRE
   =============================== */

async function _toutesLesCles() {
    var cles = new Set(await window.db.keys());
    if (typeof window.db.keysSync === 'function') window.db.keysSync().forEach(function(k) { cles.add(k); });
    return Array.from(cles).filter(function(k) { return typeof k === 'string'; });
}

/** Les clés qui appartiennent au trimestre : les siennes, les séances de ses groupes-cours, ses copies de modèles. */
async function clesDuTrimestre(id) {
    var toutes = await _toutesLesCles();
    var groupes = await window.db.get(id + '_groupesCours', []);
    var seances = {};
    (Array.isArray(groupes) ? groupes : []).forEach(function(g) { if (g && g.id) seances['seancesCompletes_gc_' + g.id] = true; });
    return toutes.filter(function(k) {
        return k.indexOf(id + '_') === 0 || seances[k] === true || k.indexOf('snapshot_' + id + '_') === 0;
    }).sort();
}

/**
 * Les clés rangées HORS du trimestre qui portent encore les DA de ses élèves (1.325, assemblage) ; elles partent entières :
 *   - `tableCorrespondance_<id>` : code de l'export pour la recherche → DA (trimestres.js, `exporterFormatRecherche`) ;
 *   - `presencesSecoursFermeture` : le double des présences, s'il est celui de ce trimestre (saisie-presences.js) ;
 *   - `etatTirage` et l'ancienne `mapping_anonymisation` globale : des états d'écran refaits au besoin, s'ils nomment un·e
 *     élève du trimestre.
 */
async function _clesHorsDuTrimestre(id, fiches) {
    var das = fiches.map(function(e) { return e && e.da !== undefined && e.da !== null ? String(e.da).trim() : ''; }).filter(Boolean);
    var cles = [];
    async function si(nomCle, juge) {
        var v = await window.db.get(nomCle, null);
        if (v !== null && v !== undefined && juge(typeof v === 'string' ? v : JSON.stringify(v))) cles.push(nomCle);
    }
    function nommeUnEleve(texte) { return das.some(function(da) { return texte.indexOf('"' + da + '"') !== -1; }); }
    await si('tableCorrespondance_' + id, function() { return true; });
    await si('presencesSecoursFermeture', function(texte) { return texte.indexOf('"' + id + '_') !== -1; });
    await si('etatTirage', nommeUnEleve);
    await si('mapping_anonymisation', nommeUnEleve);
    return cles;
}

/**
 * Prépare l'anonymisation SANS rien écrire. Rend la session du moteur (`CodexDataAnonyme.construireSurPlace`) :
 * ce qui serait écrit, ce qui serait détruit, les passages à relire.
 * Erreurs à code : 'refus' (avec `message`), 'aucun-eleve'.
 */
async function preparer(id, options) {
    var r = refus(id);
    if (r) throw _erreur('refus', r);
    var cles = await clesDuTrimestre(id);
    var donnees = {};
    for (var i = 0; i < cles.length; i++) {
        var v = await window.db.get(cles[i], null);
        if (v !== null && v !== undefined) donnees[cles[i]] = v;
    }
    var fiches = donnees[id + '_groupeEtudiants'];
    if (!Array.isArray(fiches) || fiches.length === 0) throw _erreur('aucun-eleve', MOTS.refus.aucunEleve);
    // Les élèves supprimés du trimestre : leur DA est masqué par le moteur ; leur nom, quand la trace le porte, aussi.
    var retires = donnees[id + '_elevesDesinscrits'];
    var personnes = (Array.isArray(retires) ? retires : []).filter(function(e) { return e && (e.prenom || e.nom); })
        .map(function(e) { return { prenom: e.prenom || '', nom: e.nom || '', role: 'eleve' }; });
    var dehors = await _clesHorsDuTrimestre(id, fiches);
    for (var j = 0; j < dehors.length; j++) donnees[dehors[j]] = await window.db.get(dehors[j], null);
    return window.CodexDataAnonyme.construireSurPlace({ trimestre: id, donnees: donnees }, {
        personnes: personnes, aDetruire: dehors, hasard: options && options.hasard
    });
}

function _erreur(code, message) {
    var e = new Error(message || code);
    e.code = code;
    return e;
}

/* ===============================
   ÉCRIRE
   =============================== */

/** Exécute un plan rangé. Chaque pas se rejoue sans dommage : c'est ce qui permet la reprise. */
async function _executer(plan) {
    var db = window.db;
    for (var i = 0; i < plan.aDetruire.length; i++) await db.remove(plan.aDetruire[i]);
    var cles = Object.keys(plan.donnees);
    for (var j = 0; j < cles.length; j++) await db.set(cles[j], plan.donnees[cles[j]]);

    var FR = window.FichiersRestes;
    var bilan = { retires: 0, echecs: [] };
    if (plan.fichiers.length > 0 && FR && typeof FR.retirerApresSuppression === 'function') {
        bilan = await FR.retirerApresSuppression(plan.fichiers);
    }

    // La marque en DERNIER : elle dit que tout ce qui précède est fait.
    var liste = _trimestres();
    var t = liste.filter(function(x) { return x && x.id === plan.trimestre; })[0];
    if (t) {
        t.anonymise = { date: plan.date, eleves: plan.eleves };
        db.setSync('trimestres', liste);
    }
    await db.remove(CLE_EN_COURS);
    if (typeof db.flush === 'function') await db.flush();
    return { success: true, eleves: plan.eleves, fichiers: { retires: bilan.retires, echecs: bilan.echecs.length, nonVerifie: plan.fichiersNonVerifies === true } };
}

/**
 * Anonymise le trimestre : applique la relecture, contrôle, écrit. Ne se défait pas.
 * @param {string} id
 * @param {Object} session - rendue par `preparer`
 * @param {Object} [choix] - { [idDuPassage]: 'original' | 'remplace' | 'masque' }
 * @returns {Promise<Object>} { success, eleves, fichiers } ou { success: false, code, error }
 */
async function appliquer(id, session, choix) {
    var r = refus(id);
    if (r) return { success: false, code: 'refus', error: r };
    if (!session || session.surPlace !== true || session.trimestre !== id) return { success: false, code: 'session', error: MOTS.erreurs.preparation };
    var A = window.CodexDataAnonyme;
    A.appliquerRelecture(session, choix || {});
    var controle = A.controler(session);
    if (controle.das > 0 || controle.noms.length > 0) return { success: false, code: 'fuite', error: MOTS.erreurs.fuite, bilan: controle };

    // Les fichiers des productions : relevés AVANT que leurs fiches partent (après, rien ne dit lesquels étaient les siens).
    var FR = window.FichiersRestes;
    var releve = (FR && typeof FR.releverPourSuppression === 'function')
        ? await FR.releverPourSuppression(session.aDetruire.concat([id + '_fichiersTravaux']))   // les fiches restent, réduites ; leurs fichiers partent
        : { aRetirer: [], nonVerifie: true };

    var plan = {
        trimestre: id,
        date: new Date().toISOString().split('T')[0],
        eleves: session.rapport.comptes.eleves,
        donnees: session.donnees,
        aDetruire: session.aDetruire,
        fichiers: releve.aRetirer || [],
        fichiersNonVerifies: releve.nonVerifie === true
    };
    try {
        await window.db.set(CLE_EN_COURS, plan);
        if (typeof window.db.flush === 'function') await window.db.flush();
        return await _executer(plan);
    } catch (e) {
        console.error('[Anonymiser] Écriture interrompue :', e);
        return { success: false, code: 'ecriture', error: MOTS.erreurs.ecriture };
    }
}

/** Au démarrage : un plan resté rangé (page fermée en cours d'écriture) est terminé. Rend le nom du trimestre, ou null. */
async function reprendre() {
    var plan = await window.db.get(CLE_EN_COURS, null);
    if (!plan || typeof plan !== 'object' || !plan.trimestre || !plan.donnees || !Array.isArray(plan.aDetruire)) return null;
    if (!Array.isArray(plan.fichiers)) plan.fichiers = [];
    var t = _trimestre(plan.trimestre);
    try {
        await _executer(plan);
    } catch (e) {
        console.error('[Anonymiser] Reprise impossible :', e);
        return null;
    }
    var nom = (t && (t.nom || t.id)) || plan.trimestre;
    if (window.notifications && typeof window.notifications.info === 'function') window.notifications.info(MOTS.repris(nom));
    return nom;
}

if (typeof window.auDbPret === 'function') window.auDbPret(function() { reprendre(); });

window.AnonymiserTrimestre = {
    CLE_EN_COURS: CLE_EN_COURS,
    MOTS: MOTS,
    estAnonymise: estAnonymise,
    actifEstAnonymise: actifEstAnonymise,
    refus: refus,
    clesDuTrimestre: clesDuTrimestre,
    preparer: preparer,
    appliquer: appliquer,
    reprendre: reprendre
};

})();
