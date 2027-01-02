/* ===============================
   📂 MODULE: CODEX
   Flux de travail portable USB multi-appareil

   Le Codex est un espace de travail exportable en ZIP
   qui permet de travailler sur n'importe quel appareil
   (Mac, iPad, etc.) via clé USB, sans cloud.

   DEPENDANCES:
   - db.js (Database, IndexedDB, blobs)
   - trimestres.js (cle() pour namespacing)
   - travaux-stockage.js (recupererBlob, stockerBlob)
   - JSZip (libs/jszip.min.js)
   - fichier-sortant.js (assemblerZip, entreesDuZip, telecharger,
     confirmerTelechargement)
   - taille-fichier.js (TailleFichier.dire : toute taille dite à l'usager, #993)
   - reserve-verifier.js (lireRepertoireZip : reconnaître un codex sans le lire
     en entier, estUnFichierDeCodex)
   =============================== */

(function() {
'use strict';

/* ===============================
   CONSTANTES
   =============================== */

const FORMAT_VERSION = 1;
// Convention #262 — extension simple (pas de double point). L'ancien
// `.codex.zip` reste lisible (le filtre input file accepte `.zip`).
const EXTENSION_CODEX = '.zip';
const NOM_MANIFESTE = 'codex-manifeste.json';
// Rétrocompatibilité : accepter aussi l'ancien nom de manifeste à l'import
const NOM_MANIFESTE_ANCIEN = 'classeur-manifeste.json';
const NOM_DONNEES = 'donnees.json';
const DOSSIER_TRAVAUX = 'travaux';

// #1014 — les trois listes qui désignent un fichier du magasin `fichiers` : les copies de travail,
// la corbeille (le fichier y reste intact et restaurable), la Modélisation (ses fichiers sous le
// même id que leurs métadonnées). Le codex emporte les fichiers des trois, rangés côte à côte dans
// DOSSIER_TRAVAUX, et le manifeste les déclare (`contenu.listesDeFichiers`) : un codex d'avant
// ne les déclare pas, et l'absence de leurs fichiers n'y est pas un manque.
// Tableau blanc, lot C (28 déc. 2026) : `imagesTableauBlanc`, les photos et les pages posées sur les tableaux du
// trimestre (js/tableau-blanc-tableaux.js). Une liste de fiches à `id`, comme les trois autres : chaque règle qui lit
// ces listes (codex écrit, ouvert, réuni ; purge ; fichiers restés ; trimestre supprimé) la lit sans rien changer.
// Lot C2 (28 déc. 2026) : `imagesTableauxBibliotheque`, les fichiers que désigne la bibliothèque de tableaux modèles
// (clé globale, hors de tout trimestre). Les mêmes fichiers peuvent être désignés par un trimestre : un fichier ne sort
// du magasin que si plus aucune de ces listes ne le désigne.
const LISTES_DE_FICHIERS = ['fichiersTravaux', 'corbeilleFichiers', 'fichiersModelisation', 'imagesTableauBlanc', 'imagesTableauxBibliotheque'];

// Clés de stockage (non namespacées — globales)
// Migré de _classeur_* vers _codex_* — voir _migrerClesClasseurVersCodex()
const CLE_ETAT_CODEX = '_codex_etat';
// #1182 (29 oct. 2026) : le snapshot de référence (`_codex_snapshot_avant`), ancêtre de l'ancienne
// fusion 3-way, est retiré avec elle : la fusion copie par copie n'a pas d'ancêtre. La clé déjà
// écrite chez les gens reste (stock assumé, quelques dizaines de Ko que plus rien ne lit).
// Flag de purge unique des clés _codex_hist_* / _classeur_hist_* (ex-TimeMachine, #250)
const CLE_PURGE_TIMEMACHINE_FAITE = '_codex_purge_timemachine_done';

/* ===============================
   ÉTAT INTERNE
   =============================== */

let _etat = {
    actif: false,                  // Un codex est-il chargé ?
    nom: '',                       // Nom du codex
    derniereSauvegarde: null,      // Date ISO de la dernière sauvegarde
    modificationsDepuis: null,     // Date ISO de la première modif non sauvegardée
    manifeste: null                // Manifeste complet du codex chargé
};

// Handle FSAPI — non sérialisable, vit en mémoire seulement.
// Permet de ré-écrire vers le même fichier sans dialogue.
// Perdu au rechargement de la page (comportement normal).
var _fileHandle = null;

// Lot F (29 sept. 2026) : l'enregistrement automatique « Toutes les 5 min » est RETIRÉ,
// décision de Grégoire (« on ne peut pas produire un backup de 1 Go à chaque 5 minutes ») :
// le codex est sa copie de sûreté, un automate qui l'écrase sans aperçu pourrait remplacer
// une bonne copie par un état fautif. Le fichier ne s'écrit que par « Mettre à jour le
// codex ». Aucun réglage n'était persisté (mesuré) : rien à ignorer à la lecture.

// Lot F (D4) : compte les modifications marquées. Une écriture du fichier ne remet le
// codex « à jour » que si aucune modification n'est survenue PENDANT sa génération.
var _compteurModifications = 0;

/* ===============================
   MIGRATION CLASSEUR → CODEX
   =============================== */

// Anciennes clés (classeur) — pour la migration uniquement
const CLE_ETAT_ANCIEN = '_classeur_etat';

// Drapeau pour ne migrer qu'une seule fois
const CLE_MIGRATION_FAITE = '_codex_migration_classeur_done';

/**
 * Migre les clés _classeur_* vers _codex_*.
 * - Lit chaque ancienne clé
 * - Copie la valeur vers la nouvelle clé
 * - Supprime l'ancienne SEULEMENT après confirmation de la copie
 * - Gère les clés dynamiques _classeur_hist_<DATE> via db.keys()
 *
 * Idempotente : ne fait rien si déjà exécutée (drapeau _codex_migration_classeur_done).
 * @returns {Promise<{migrees: number, ignorees: number}>}
 */
async function _migrerClesClasseurVersCodex() {
    // Attendre que IndexedDB soit prêt (obligatoire pour lire les vraies données)
    if (!db.ready) {
        await db.init();
    }

    // Déjà fait ? Vérifier dans IDB (pas seulement localStorage)
    var dejaMigre = await db.get(CLE_MIGRATION_FAITE, false);
    if (dejaMigre) {
        return { migrees: 0, ignorees: 0 };
    }


    var migrees = 0;
    var ignorees = 0;

    // Table de correspondance pour les clés fixes encore migrables
    // (la clé _classeur_hist_index et les snapshots _classeur_hist_<DATE> ne sont
    //  plus migrés depuis le retrait du TimeMachine (#250) — ils sont purgés par
    //  _purgerCodexHistLegacy au démarrage)
    var clesFixes = [
        { ancien: CLE_ETAT_ANCIEN,           nouveau: CLE_ETAT_CODEX }
    ];

    // 1. Migrer les clés fixes
    for (var i = 0; i < clesFixes.length; i++) {
        var paire = clesFixes[i];
        var valeur = await db.get(paire.ancien, null);
        if (valeur !== null) {
            // Écriture async — attend la confirmation IDB
            await db.set(paire.nouveau, valeur);
            // Vérification : relire depuis IDB (pas le cache localStorage)
            var verification = await db.get(paire.nouveau, null);
            if (verification !== null) {
                // Suppression async — attend la confirmation IDB
                await db.remove(paire.ancien);
                migrees++;
            } else {
                console.error('  ✗ Échec vérification pour ' + paire.nouveau + ', ancienne clé conservée');
                ignorees++;
            }
        } else {
            ignorees++;
        }
    }

    // 3. Marquer la migration comme terminée SEULEMENT si au moins une clé a été migrée
    //    ou si aucune ancienne clé n'existait (rien à migrer)
    var clesRestantes = await db.keys();
    var anciennesRestantes = clesRestantes.filter(function(c) { return c.startsWith('_classeur_'); });
    if (anciennesRestantes.length === 0) {
        await db.set(CLE_MIGRATION_FAITE, true);
    } else {
        console.error('📂 Migration INCOMPLÈTE — clés _classeur_* restantes : ' + anciennesRestantes.join(', '));
        console.error('📂 Le drapeau de migration N\'A PAS été posé. La migration sera retentée au prochain chargement.');
    }

    return { migrees: migrees, ignorees: ignorees };
}

/* ===============================
   INITIALISATION
   =============================== */

/**
 * Purge silencieuse des snapshots TimeMachine (#250 — 28 avril 2026).
 * Le TimeMachine a été retiré : ses clés IDB (_codex_hist_*, _classeur_hist_*,
 * et leurs index) sont obsolètes et peuvent libérer 400-800 Mo. Idempotente
 * via le flag CLE_PURGE_TIMEMACHINE_FAITE.
 */
async function _purgerCodexHistLegacy() {
    if (!db.ready) {
        await db.init();
    }
    var dejaFait = await db.get(CLE_PURGE_TIMEMACHINE_FAITE, false);
    if (dejaFait) return { purgees: 0 };

    var toutes = await db.keys();
    var aPurger = toutes.filter(function(k) {
        return k.indexOf('_codex_hist_') === 0 ||
               k.indexOf('_classeur_hist_') === 0;
    });

    var purgees = 0;
    for (var i = 0; i < aPurger.length; i++) {
        try {
            await db.remove(aPurger[i]);
            purgees++;
        } catch (e) {
            console.warn('[Codex] Purge TimeMachine : suppression échouée pour ' + aPurger[i], e.message || e);
        }
    }

    await db.set(CLE_PURGE_TIMEMACHINE_FAITE, true);

    if (purgees > 0) {
        console.warn('[Codex] TimeMachine retiré (#250) — ' + purgees + ' clé(s) historique purgée(s).');
    }
    return { purgees: purgees };
}

/**
 * Restaure l'état du codex depuis le stockage (au démarrage de l'app)
 */
function initialiserCodex() {
    // Lot F (D4) : le témoin du codex dit vrai. Chaque « Enregistré » du témoin commun
    // (une écriture faite par l'usager) rend le codex « pas à jour ». Les écritures
    // silencieuses de l'application (indices recalculés, migrations : `discret`) ne
    // parlent pas au témoin commun, et ne touchent donc pas celui du codex : mesuré le
    // 28 sept., chaque ouverture réécrit une quinzaine de clés sans geste de l'usager.
    window.addEventListener('donnees-enregistrees', function() { marquerModification(); });

    // Lancer la migration (async, non bloquante pour le premier rendu)
    _migrerClesClasseurVersCodex().then(function(resultat) {
        if (resultat.migrees > 0) {
            // Relire l'état depuis la nouvelle clé après migration
            var etatMigre = db.getSync(CLE_ETAT_CODEX, null);
            if (etatMigre && etatMigre.actif) {
                _etat = Object.assign({}, _etat, etatMigre);
                _marquerStockAvantLotF(etatMigre);
                _mettreAJourIndicateur();
            }
        }
    }).catch(function(e) {
        console.error('📂 Erreur migration classeur → codex :', e);
    });

    // Purge unique des snapshots TimeMachine (#250)
    _purgerCodexHistLegacy().catch(function(e) {
        console.error('[Codex] Erreur purge TimeMachine :', e);
    });

    // CLE_ETAT_CODEX pointe maintenant vers _codex_etat
    // Fallback sur l'ancienne clé pour le premier chargement avant que la migration async ne termine
    var etatSauve = db.getSync(CLE_ETAT_CODEX, null) || db.getSync(CLE_ETAT_ANCIEN, null);
    if (etatSauve && etatSauve.actif) {
        _etat = Object.assign({}, _etat, etatSauve);
        _marquerStockAvantLotF(etatSauve);
    } else {
        // #142 — quand localStorage est saturé, _codex_etat est refoulé en
        // IndexedDB seulement : à DOMContentLoaded la lecture synchrone tombe
        // sur du vide (la sync IDB → cache n'a pas fini) et le menu affiche
        // « Aucun codex actif » alors que les données sont là. Relire après
        // db-ready (même patron que la migration ci-dessus). Bug terrain
        // Grégoire 10 juin 2026.
        var relireEtatTardif = function() {
            if (_etat.actif) return; // un geste utilisateur a déjà activé
            var etatTardif = db.getSync(CLE_ETAT_CODEX, null) || db.getSync(CLE_ETAT_ANCIEN, null);
            if (etatTardif && etatTardif.actif) {
                _etat = Object.assign({}, _etat, etatTardif);
                _marquerStockAvantLotF(etatTardif);
                _mettreAJourIndicateur();
            }
        };
        // #414 : idem — portillon commun, sémantique inchangée.
        window.auDbPret(relireEtatTardif);
    }
    _mettreAJourIndicateur();
    window.auDbPret(function() { _direLOuvertureInterrompue().catch(function(e) { console.warn('[Codex] ouverture interrompue :', e); }); });

    // #230 : Rappel d'enregistrer avant de quitter si modifications non sauvegardées
    // « Effacer Luciole de cet appareil » (22 déc. 2026) : pas d'invite pendant le départ d'un effacement
    // confirmé (js/effacer-appareil.js), et seulement là.
    window.addEventListener('beforeunload', function(e) {
        if (window.effacementConfirmeEnCours === true) return;
        if (_etat.actif && _etat.modificationsDepuis) {
            e.preventDefault();
            e.returnValue = '';
        }
    });
}

/**
 * Persiste l'état courant du codex
 */
function _sauvegarderEtat() {
    db.setSync(CLE_ETAT_CODEX, _instantaneEtat());
}

/**
 * L'état tel qu'il est persisté. `temoinFiable` : écrit par une version dont le
 * témoin dit vrai (lot F) — voir _marquerStockAvantLotF.
 */
function _instantaneEtat() {
    return {
        actif: _etat.actif,
        nom: _etat.nom,
        derniereSauvegarde: _etat.derniereSauvegarde,
        modificationsDepuis: _etat.modificationsDepuis,
        manifeste: _etat.manifeste,
        temoinFiable: true
    };
}

/**
 * Lot F, le stock (décision de Grégoire, 29 sept., option b) : avant le lot, rien ne
 * marquait les changements, et un codex actif disait « à jour » depuis sa dernière
 * écriture. Un état actif écrit avant le lot (sans `temoinFiable`) est donc posé
 * « pas à jour », une seule fois : l'écriture ajoute le drapeau. N'écrit que
 * `_codex_etat`, jamais les données ; sans codex actif, rien.
 * La marque est posée en mémoire tout de suite (le menu dit vrai dès l'ouverture),
 * et persistée après db-ready : écrite avant, la synchronisation IDB → cache du
 * démarrage la réécrasait par l'ancien état (mesuré par le banc du stock).
 * @param {Object} etatLu - l'état relu du stockage
 */
function _marquerStockAvantLotF(etatLu) {
    if (!etatLu || !etatLu.actif || etatLu.temoinFiable) return;
    if (!_etat.modificationsDepuis) _etat.modificationsDepuis = new Date().toISOString();
    window.auDbPret(_sauvegarderEtat);
}

/* ===============================
   GÉNÉRATION D'UN CLASSEUR (EXPORT)
   =============================== */

/**
 * Génère un Codex ZIP depuis les données IndexedDB actuelles.
 * @param {Object} [options]
 * @param {string} [options.nom] - Nom du codex
 * @param {function(number, number): Promise<boolean>} [options.confirmerCopiesManquantes] - #1012 :
 *   appelée avec (manquantes, attendues) quand des copies attendues n'ont pas de fichier, avant
 *   l'aperçu ; rend false pour renoncer (la génération rend alors null, comme un aperçu refusé)
 * @param {{titre: string, texteConfirmer: string}} [options.motsApercu] - le titre et le bouton de
 *   l'aperçu ; sans eux, ceux de « Mettre à jour le codex » (le codex à part a les siens)
 * @returns {Promise<{blob: Blob, nomFichier: string, manifeste: Object,
 *   copies: {attendues: number, manquantes: number}}|null>}
 */
/**
 * #1014 — les clés de `cles` qui portent une des `listes` (LISTES_DE_FICHIERS), tous trimestres.
 * Les copies de travail gardent leur règle d'avant (toute clé qui contient le nom, H5) ; les deux
 * autres listes se reconnaissent à leur nom exact, nu ou préfixé d'un trimestre, pour ne pas
 * prendre leur sauvegarde de migration (`corbeilleFichiers_backup_v1`).
 * @returns {Array<{cle: string, liste: string}>}
 */
function _clesDesListesDeFichiers(cles, listes) {
    var trouvees = [];
    cles.forEach(function(c) {
        for (var i = 0; i < listes.length; i++) {
            var liste = listes[i];
            var porte = (liste === 'fichiersTravaux')
                ? c.includes(liste)
                : new RegExp('^(?:(?:[aeh]\\d{4}|demo)_)?' + liste + '$').test(c);
            if (porte) { trouvees.push({ cle: c, liste: liste }); return; }
        }
    });
    return trouvees;
}

/**
 * T2 du chantier du démo (décision G1 de Grégoire, 6 oct. 2026) : le codex n'emporte pas le
 * démo, et ouvrir un codex ne le touche plus. Le démo se réinstalle depuis l'application.
 * Les listes du démo dont les ids désignent des fichiers : copies, corbeille, annotations
 * (celles-ci par `fichierId`).
 */
// Tableau blanc, lot A (27 déc. 2026) : `demo_fichiersModelisation`, les documents ouverts au tableau blanc pendant la
// démo. Avant ce lot, leur liste était commune aux trimestres et à la démo ; sans ce nom, un document ouvert en démo ne
// serait plus reconnu comme étant du démo.
// Lot C (28 déc. 2026) : `demo_imagesTableauBlanc`, les images posées sur un tableau pendant la démo.
var LISTES_DU_DEMO = ['demo_fichiersTravaux', 'demo_corbeilleFichiers', 'demo_annotationsTravaux', 'demo_fichiersModelisation', 'demo_imagesTableauBlanc'];

function _estCleDuDemo(cle) {
    return typeof cle === 'string' && cle.indexOf('demo_') === 0;
}

/** Les ids de fichier que portent les listes du démo de `donnees`. */
function _idsDuDemo(donnees) {
    var ids = {};
    LISTES_DU_DEMO.forEach(function(cle) {
        var liste = donnees && donnees[cle];
        if (!Array.isArray(liste)) return;
        liste.forEach(function(e) {
            var id = e && (cle === 'demo_annotationsTravaux' ? e.fichierId : e.id);
            if (id) ids[id] = true;
        });
    });
    return ids;
}

/**
 * T2 — la part du démo dans `donnees` (fonction pure) : toute clé `demo_*`, et la vignette
 * `thumbnail_<id>` de chaque fichier du démo (constat C4 : la vignette vit sous une clé
 * globale). Sélection par IDENTITÉ, au modèle de la Réserve (reserve-copies.js) : un id que
 * porte aussi une liste réelle reste à la copie réelle, sa vignette avec elle.
 * @returns {{cles: Object<string, boolean>, ids: Object<string, boolean>}} `ids` : les
 *   fichiers du démo seulement
 */
function _partDuDemo(donnees) {
    var cles = {};
    var toutes = Object.keys(donnees || {});
    toutes.forEach(function(c) { if (_estCleDuDemo(c)) cles[c] = true; });
    var idsReels = {};
    toutes.forEach(function(c) {
        if (_estCleDuDemo(c) || !Array.isArray(donnees[c])) return;
        var annotations = /^(?:[aeh]\d{4}_)?annotationsTravaux$/.test(c);
        if (!annotations && _clesDesListesDeFichiers([c], LISTES_DE_FICHIERS).length === 0) return;
        donnees[c].forEach(function(e) {
            var id = e && (annotations ? e.fichierId : e.id);
            if (id) idsReels[id] = true;
        });
    });
    var ids = {};
    Object.keys(_idsDuDemo(donnees)).forEach(function(id) {
        if (idsReels[id]) return;
        ids[id] = true;
        if (Object.prototype.hasOwnProperty.call(donnees, 'thumbnail_' + id)) cles['thumbnail_' + id] = true;
    });
    return { cles: cles, ids: ids };
}

/** T2 — `donnees` sans la part du démo (nouvel objet ; l'original n'est pas touché). */
function _sansLeDemo(donnees, part) {
    var p = part || _partDuDemo(donnees);
    var reste = {};
    Object.keys(donnees || {}).forEach(function(c) { if (!p.cles[c]) reste[c] = donnees[c]; });
    return _commeHorsDeLaDemo(reste, donnees);
}

/**
 * #1300 — la démo OUVERTE occupe des clés globales (`trimestres`, `trimestreActif`, `infoCours`,
 * `groupeCoursActif`, `cours`, `listeCours`, `enseignants`, `modeApplication`, `etatTirage`,
 * `seancesCompletes_gc_<id>`) et pose `demo-actif` et `demo-etat-precedent`. Retirer les clés
 * `demo_*` ne suffit pas : un codex écrit pendant la démo portait ses valeurs, et le rouvrir
 * mêlait la démo au réel (règle de Grégoire : jamais). Le codex prend donc ces clés telles que
 * la SORTIE de la démo les rendrait (`desactiverModeDemo`, js/demo-activation.js), lues dans
 * l'instantané d'entrée. Fonction pure : `reste` est déjà une copie ; `donnees` (avec ses
 * clés `demo_*`) sert seulement à reconnaître les groupes-cours et les cours de la démo.
 * Sans `demo-actif`, rien ne bouge. Vaut aussi à l'ouverture et à la fusion d'un codex écrit
 * avant ce correctif (stock) : la base de l'appareil n'est pas touchée.
 */
function _commeHorsDeLaDemo(reste, donnees) {
    if (!reste || reste['demo-actif'] !== 'true') return reste;
    var etat = reste['demo-etat-precedent'];
    etat = (etat && typeof etat === 'object') ? etat : null;
    _rendreLeCadreReel(reste, etat);
    _retirerLesCoursDeLaDemo(reste, donnees);
    _retirerLesSeancesSansGroupeReel(reste);
    _effacerLesClesRedevenuesAbsentes(reste, etat);
    delete reste['demo-actif'];
    delete reste['demo-etat-precedent'];
    return reste;
}

// #1300 — trimestres, trimestre actif, cours et groupe-cours actifs, tirage et mode : ceux de l'instantané d'entrée.
function _rendreLeCadreReel(reste, etat) {
    var actifId = etat && etat.trimestreActifId ? etat.trimestreActifId : null;
    if (Array.isArray(reste.trimestres)) {
        reste.trimestres = reste.trimestres
            .filter(function(t) { return t && t.id !== 'demo'; })
            .map(function(t) { return Object.assign({}, t, { actif: t.id === actifId }); });
    }
    if (actifId) reste.trimestreActif = actifId; else delete reste.trimestreActif;
    ['infoCours', 'groupeCoursActif', 'etatTirage'].forEach(function(c) {
        if (etat && etat[c]) reste[c] = etat[c]; else delete reste[c];
    });
    if (etat && etat.modeApplication) {
        reste.modeApplication = etat.modeApplication === 'simulation' ? 'normal' : etat.modeApplication;
    }
}

// #1300 — les cours de la démo (ceux du pack, rangés dans `demo_listeCours`, et ceux qu'on y a créés) :
// retirés seulement s'ils portent la marque de la démo, comme à la sortie ; l'enseignant de la démo aussi.
function _retirerLesCoursDeLaDemo(reste, donnees) {
    var idsCoursDemo = {};
    var pack = (typeof PACK_DEMARRAGE !== 'undefined' && PACK_DEMARRAGE) ? PACK_DEMARRAGE : null;
    [].concat((pack && pack.listeCours) || [], (donnees && donnees.demo_listeCours) || []).forEach(function(c) {
        if (c && c.id) idsCoursDemo[c.id] = true;
    });
    function coursDeLaDemo(c) {
        return !!(c && (c.isDemo === true || c.estDemo === true) && (idsCoursDemo[c.id] || c.creeEnDemonstration === true));
    }
    ['cours', 'listeCours'].forEach(function(c) {
        if (Array.isArray(reste[c])) reste[c] = reste[c].filter(function(x) { return !coursDeLaDemo(x); });
    });
    if (Array.isArray(reste.enseignants)) {
        reste.enseignants = reste.enseignants.filter(function(e) { return !(e && e.id === 'ENS_DEMO'); });
    }
}

// #1300 — les séances (clé sans préfixe, un cache que l'application régénère) d'un groupe-cours qu'aucun
// trimestre réel ne porte : celles de la démo. Par cette règle et non par `demo_groupesCours`,
// parce qu'un codex écrit avant ce correctif n'a plus ses clés `demo_*` (T2) : il faut le lire aussi.
function _retirerLesSeancesSansGroupeReel(reste) {
    var gcReels = {};
    Object.keys(reste).forEach(function(c) {
        if (!/(^|_)groupesCours$/.test(c) || !Array.isArray(reste[c])) return;
        reste[c].forEach(function(g) { if (g && g.id) gcReels[g.id] = true; });
    });
    Object.keys(reste).forEach(function(c) {
        if (c.indexOf('seancesCompletes_gc_') === 0 && !gcReels[c.slice('seancesCompletes_gc_'.length)]) delete reste[c];
    });
}

// #1300 — une clé absente avant l'entrée dans la démo et restée vide redevient absente.
function _effacerLesClesRedevenuesAbsentes(reste, etat) {
    ((etat && etat.absentes) || []).forEach(function(c) {
        var v = reste[c];
        var vide = c === 'modeApplication' ? v === 'normal' : (Array.isArray(v) && v.length === 0);
        if (vide) delete reste[c];
    });
}

// #1300 — la démo ouverte, le manifeste nomme le trimestre réel que la sortie rendrait, pas « demo ».
function _trimestreActifDuManifeste(lues, donnees) {
    if (lues['demo-actif'] === 'true') return typeof donnees.trimestreActif === 'string' ? donnees.trimestreActif : '';
    return (typeof window.trimestreActif === 'string') ? window.trimestreActif : '';
}

/**
 * #1014 — l'extension d'une entrée du codex. Celle du nom de fichier quand elle tient dans la
 * liste blanche de l'export (lettres et chiffres), sinon 'bin' : un nom de Modélisation est celui
 * du fichier choisi sur l'appareil, et une extension hors liste bloquerait tout le codex.
 */
function _extensionDansLeCodex(nomFichier) {
    var nf = nomFichier || '';
    var ext = (nf.indexOf('.') !== -1) ? nf.split('.').pop() : 'bin';
    return /^[A-Za-z0-9]+$/.test(ext) ? ext : 'bin';
}

/** #1028/#1184 — les ids que la marque portée par `donnees` dit aux archives (reserve-copies.js). */
function _idsAuxArchives(donnees) {
    return (window.ReserveCopies && typeof window.ReserveCopies.idsDansDonnees === 'function')
        ? window.ReserveCopies.idsDansDonnees(donnees) : {};
}

/**
 * #1184 — l'entrée d'un codex ouvert est-elle écrite ici ? Les clés `_…` restent à l'appareil,
 * sauf la marque des archives (reserve-copies.js) : portée par le codex, elle remplace celle
 * d'ici ; absente (codex d'avant #1028), rien ne bouge. `_manifesteReserve` décrit le dossier
 * d'archives de CET appareil : il reste chez lui.
 */
function _entreeEcriteALOuverture(entree) {
    var cleDeLaMarque = window.ReserveCopies ? window.ReserveCopies.CLE : null;
    if (cleDeLaMarque && entree[0] === cleDeLaMarque) {
        return !!entree[1] && typeof entree[1] === 'object' && !Array.isArray(entree[1]);
    }
    return !entree[0].startsWith('_');
}

/** #1184 — la vignette `thumbnail_<id>` d'une copie marquée aux archives ? */
function _estVignetteAuxArchives(nomCle, auxArchives) {
    return nomCle.indexOf('thumbnail_') === 0 && !!auxArchives[nomCle.slice('thumbnail_'.length)];
}

/** Les mots de l'aperçu pour « Mettre à jour le codex » et « Enregistrer sous » (Grégoire, 24 oct. 2026). */
const MOTS_APERCU_CODEX = { titre: 'Mettre à jour le codex', texteConfirmer: 'Mettre à jour' };

/**
 * Tableau blanc, lot B (28 déc. 2026) : un tableau ouvert s'enregistre en différé, après la dernière touche. Le dernier
 * trait est écrit ici, avant la lecture des clés, pour que le codex le porte.
 */
async function _ecrireLeTableauOuvert() {
    if (!window.modelisation || typeof window.modelisation.enregistrerTableau !== 'function') return;
    await window.modelisation.enregistrerTableau();
    await db.flush();
}

async function genererCodex(options = {}) {
    if (typeof JSZip === 'undefined') {
        throw new Error('JSZip non disponible. Impossible de générer le codex.');
    }

    await _ecrireLeTableauOuvert();

    var compteurAuDebut = _compteurModifications;

    const debut = performance.now();
    var _prog = _majProgression;
    var _progMasquer = _masquerProgression;

    _afficherProgression('Génération du codex');
    _prog(0, 'Lecture des données…');
    if (options.suivreTentative) _noterTentative({ etape: 'lecture des données' });
    await _yield(); // laisser le navigateur peindre l'overlay

    try {

    // 1. Collecter toutes les clés depuis IndexedDB
    const toutesLesCles = await db.keys();
    const clesFiltrees = toutesLesCles.filter(function(c) { return !c.startsWith('_codex_'); });
    let donnees = {};
    for (var i = 0; i < clesFiltrees.length; i++) {
        var valeur = await db.get(clesFiltrees[i], null);
        if (valeur !== null) {
            donnees[clesFiltrees[i]] = valeur;
        }
        if (i % 10 === 0) {
            _prog(
                Math.round((i / clesFiltrees.length) * 20),
                'Lecture des données…',
                (i + 1) + '/' + clesFiltrees.length + ' clés'
            );
            await _yield();
        }
    }

    // 1 bis. T2 : le démo n'entre pas dans le codex (ni ses clés, ni ses fichiers, ni leurs
    //        vignettes). Les listes de fichiers et le manifeste se lisent après ce retrait.
    const partDuDemo = _partDuDemo(donnees);
    const lues = donnees;
    donnees = _sansLeDemo(donnees, partDuDemo);
    // #1300 : une clé que la démo ouverte a posée (`demo-actif`, ses séances…) sort aussi du manifeste.
    const retireeHorsDemo = function(c) { return Object.prototype.hasOwnProperty.call(lues, c) && !Object.prototype.hasOwnProperty.call(donnees, c); };
    // 1 bis'. Vue simple (9 nov. 2026, décision de Cowork) : la vue voyage avec le FICHIER. Il porte la vue d'où il est
    //         enregistré ; ouvert sur un appareil qui n'a fait aucun choix, il s'ouvre dans cette vue. La marque s'écrit
    //         ICI, dans le fichier, jamais à la bascule. À l'OUVERTURE d'un fichier, elle arrive dans la base avec le reste
    //         de ses données ; une fusion ne l'importe pas (REGLAGES_DE_L_APPAREIL).
    // 1 ter. #1184 : une copie marquée aux archives (la marque des données qu'on écrit, comme à
    //        l'ouverture) ne part pas, même si son fichier est encore ici : ni son fichier, ni sa
    //        vignette. Sans risque : la marque n'est posée que si l'archive rend le même fichier.
    const auxArchives = _idsAuxArchives(donnees);
    Object.keys(auxArchives).forEach(function(id) { delete donnees['thumbnail_' + id]; });
    const clesDuCodex = clesFiltrees.filter(function(c) { return !partDuDemo.cles[c] && !retireeHorsDemo(c) && !_estVignetteAuxArchives(c, auxArchives); });

    // 2. Construire le ZIP
    _prog(20, 'Préparation du ZIP…');
    const zip = new JSZip();

    // 2a. Données JSON
    const json = JSON.stringify(donnees, null, 0); // compact
    zip.file(NOM_DONNEES, json);

    // 2b. Blobs des travaux
    let nbBlobs = 0;
    let tailleTotale = 0;
    // Capturer TOUTES les cles fichiersTravaux : un codex peut contenir
    // plusieurs trimestres (h2026_fichiersTravaux + a2025_fichiersTravaux,
    // etc.). find() ne retournait que la premiere, les blobs des autres
    // trimestres etaient ignores. (H5)
    // #1014 : et celles de la corbeille et de la Modélisation, par le même chemin.
    const clesFT = _clesDesListesDeFichiers(clesDuCodex, LISTES_DE_FICHIERS);
    zip.folder(DOSSIER_TRAVAUX);
    // Lot J0 (#988) : les copies ne sont plus confiées à JSZip, qui les lisait toutes en
    // mémoire dès leur dépôt. On n'en garde que la référence ; `FichierSortant.assemblerZip`
    // les range (la pièce vit dans js/fichier-sortant.js depuis le lot A1 : l'archive l'emploie aussi).
    const copies = [];
    const rangDeLaCopie = {};
    // #1012 — le signal de l'avertissement, COMPTÉ ici et non lu dans les statuts (cf.
    // _creerCompteDesCopies). Le statut ne décide de rien d'autre : tout fichier présent part dans
    // le codex, « exporte » et « manquant » compris — sauf celui d'une copie marquée aux archives.
    const compteDesCopies = _creerCompteDesCopies();

    if (clesFT.length > 0 && typeof travauxStockage !== 'undefined') {
        // Aplatir les listes des differents trimestres ; seules les copies de travail comptent
        // pour l'avertissement (#1014 : il ne change pas).
        var fichiers = [];
        var estUneCopie = [];
        clesFT.forEach(function(c) {
            if (Array.isArray(donnees[c.cle])) {
                donnees[c.cle].forEach(function(f) {
                    // #1184 : ni lue, ni écrite, ni comptée (attendue ou manquante).
                    if (f && auxArchives[f.id]) return;
                    fichiers.push(f);
                    estUneCopie.push(c.liste === 'fichiersTravaux');
                });
            }
        });
        for (var j = 0; j < fichiers.length; j++) {
            var f = fichiers[j];
            var copieTrouvee = false;
            try {
                var blob = await travauxStockage.recupererBlob(f.id);
                if (blob) {
                    copieTrouvee = true;
                    // Extension : si nomFichier ne contient pas de point,
                    // 'bin' (sinon split('.').pop() retourne le nom complet,
                    // produisant FT_abc.monfichier au lieu de FT_abc.bin). (M3)
                    var ext = _extensionDansLeCodex(f.nomFichier);
                    // JSZip acceptait aussi un tampon d'octets : on l'enveloppe, pour ne pas
                    // perdre une copie qui ne serait pas stockée en Blob.
                    if (!(blob instanceof Blob)) blob = new Blob([blob]);
                    // Un même nom déposé deux fois : le dernier l'emporte, à la place du premier
                    // (ce que faisait JSZip).
                    var nomEntree = DOSSIER_TRAVAUX + '/' + f.id + '.' + ext;
                    if (Object.prototype.hasOwnProperty.call(rangDeLaCopie, nomEntree)) {
                        copies[rangDeLaCopie[nomEntree]].blob = blob;
                    } else {
                        rangDeLaCopie[nomEntree] = copies.length;
                        copies.push({ nom: nomEntree, blob: blob });
                    }
                    nbBlobs++;
                    tailleTotale += blob.size || 0;
                }
            } catch (e) {
                console.warn('📂 Codex : blob ignoré pour ' + f.id, e.message);
            }
            if (estUneCopie[j]) compteDesCopies.noter(f, copieTrouvee);
            if (j % 5 === 0) {
                _prog(
                    20 + Math.round((j / fichiers.length) * 50),
                    'Ajout des fichiers travaux…',
                    nbBlobs + '/' + fichiers.length + ' fichiers (' + window.TailleFichier.dire(tailleTotale) + ')'
                );
                await _yield();
            }
        }
    }

    // 2c. #1012 — des copies attendues manquent : l'appelant qui va écrire le codex hors de
    //     l'application le dit AVANT l'aperçu et avant toute écriture. Un refus sort comme un
    //     aperçu refusé : rien n'est préparé, rien n'est écrit.
    if (compteDesCopies.manquantes > 0 && typeof options.confirmerCopiesManquantes === 'function') {
        _progMasquer();
        if (options.suivreTentative) _noterTentative({ etape: 'avertissement des copies manquantes' });
        if (!(await options.confirmerCopiesManquantes(compteDesCopies.manquantes, compteDesCopies.attendues))) {
            return null;
        }
        _afficherProgression('Génération du codex');
        _prog(70, 'Préparation du ZIP…', _nombreDeFichiers(nbBlobs) + ', ' + window.TailleFichier.dire(tailleTotale));
    }

    // 4. Manifeste
    const maintenant = new Date().toISOString();
    const auteur = _obtenirAuteur();
    const trimestreActif = _trimestreActifDuManifeste(lues, donnees);   // #1300

    const manifeste = {
        formatVersion: FORMAT_VERSION,
        appVersion: _obtenirVersionApp(),
        nom: options.nom || _etat.nom || _genererNomCodex(),
        auteur: auteur,
        dateCreation: _etat.manifeste?.dateCreation || maintenant,
        dateDerniereModification: maintenant,
        appareil: _appareilPourLeManifeste().appareil,
        navigateur: _appareilPourLeManifeste().navigateur,   // #244 (11 mai 2026) · #1186 : la lecture unique
        userAgent: navigator.userAgent,             // #244 (string complète pour diagnostic)
        trimestre: trimestreActif,
        contenu: {
            cles: clesDuCodex,
            nombreFichiersTravaux: nbBlobs,
            tailleTotaleOctets: new Blob([json]).size + tailleTotale,
            listesDeFichiers: LISTES_DE_FICHIERS.slice()   // #1014
        }
    };
    // #1020 (22 déc. 2026) : le codex à part porte, en plus de son nom à lui, le nom habituel du
    // codex. Champ additif : sa présence dit « codex à part », et l'ouverture reprend ce nom.
    _inscrireNomHabituel(manifeste, options.nomHabituel);

    zip.file(NOM_MANIFESTE, JSON.stringify(manifeste, null, 2));
    // Lot G (#988) : la taille se voit AVANT (aperçu). Les travaux (PDF, images) se
    // compressent peu : la taille non compressée est une estimation honnête du fichier.
    var tailleEstimee = manifeste.contenu.tailleTotaleOctets;
    // Parcours 6 : le compte des copies manquantes est gardé avant l'aperçu, pour que le parcours
    // sache, pendant l'aperçu, que l'application demandera où écrire (#1012). Le rapport de bug
    // ne le montre pas (rapport-bug.js nomme ses champs).
    if (options.suivreTentative) _noterTentative({ etape: 'aperçu', tailleEstimeeOctets: tailleEstimee, copiesManquantes: compteDesCopies.manquantes });

    // Défense K — valider que le ZIP ne contient que les entrées attendues
    // avant de le sérialiser. Si un payload a tenté d'ajouter un fichier
    // annexe (cf. MODELE-MENACES.md §X-02), l'export est bloqué ici.
    if (window.SecuriteExportValidation && typeof window.SecuriteExportValidation.validerExportCodex === 'function') {
        window.SecuriteExportValidation.validerExportCodex(window.FichierSortant.entreesDuZip(zip, copies, DOSSIER_TRAVAUX + '/'));
    }

    // K-β — preview UI : montrer la liste des fichiers à l'utilisateur
    // avant compression et écriture du fichier. L'utilisateur peut annuler.
    // Sautée seulement si le module preview n'est pas chargé (dégradation gracieuse).
    //
    // Le codex n'est pas un export (D4, 26 sept. 2026) : la fenêtre dit « Mettre à jour
    // le codex » et son bouton « Mettre à jour » (mots de Grégoire, 24 oct. 2026) pour
    // « Mettre à jour le codex » et « Enregistrer sous » ; le codex à part avant une
    // suppression passe les siens (`options.motsApercu`).
    //
    // Important UX : on masque l'overlay de progression avant la modale
    // (sinon double affichage), puis on le RÉAFFICHE après le clic
    // « Mettre à jour » pour montrer la compression (qui peut prendre plusieurs
    // minutes avec beaucoup de fichiers). Sans réaffichage, l'utilisateur
    // attend dans le noir pendant generateAsync.
    if (window.SecuriteExportPreview && typeof window.SecuriteExportPreview.previewZipEtConfirmer === 'function') {
        _progMasquer();
        const mots = Object.assign({}, MOTS_APERCU_CODEX, options.motsApercu);
        const ok = await window.SecuriteExportPreview.previewZipEtConfirmer(window.FichierSortant.entreesDuZip(zip, copies, DOSSIER_TRAVAUX + '/'), 'codex', {
            taille: window.TailleFichier.dire(tailleEstimee, { environ: true }),
            titre: mots.titre,
            texteConfirmer: mots.texteConfirmer
        });
        if (!ok) {
            return null;
        }
        // Recréer l'overlay pour la phase compression (peut être longue).
        _afficherProgression('Génération du codex');
        _prog(70, 'Compression du ZIP…', _nombreDeFichiers(nbBlobs) + ', ' + window.TailleFichier.dire(tailleTotale));
    }

    // 5. Générer le blob ZIP
    if (options.suivreTentative) _noterTentative({ etape: 'compression' });
    _prog(70, 'Compression du ZIP…', _nombreDeFichiers(nbBlobs) + ', ' + window.TailleFichier.dire(tailleTotale));
    const zipBlob = await window.FichierSortant.assemblerZip(zip, copies, function(pourcent) {
        _prog(
            70 + Math.round(pourcent * 0.28),
            'Compression du ZIP…',
            window.formaterPourcentage(Math.round(pourcent)) + ' compressé'
        );
    });

    // 6. L'état « à jour » n'est PAS posé ici (lot F, D4) : le fichier n'est pas encore
    //    écrit. Avant, un aperçu annulé ou une écriture refusée laissait « Tout est
    //    enregistré ». C'est `_marquerCodexAJour`, après l'écriture réussie, qui le pose.
    _prog(98, 'Finalisation…');

    const duree = Math.round(performance.now() - debut);

    _prog(100, 'Codex prêt !', window.TailleFichier.dire(zipBlob.size));

    // Pause brève pour que l'utilisateur voie "100%"
    await new Promise(function(r) { setTimeout(r, 500); });
    _progMasquer();

    // Nom de fichier avec horodatage
    const nomFichier = _genererNomFichier(manifeste.nom);

    return {
        blob: zipBlob, nomFichier, manifeste, donnees, compteurAuDebut,
        copies: { attendues: compteDesCopies.attendues, manquantes: compteDesCopies.manquantes }
    };

    } catch (erreur) {
        _progMasquer();
        throw erreur;
    }
}

/* ===============================
   CHARGEMENT D'UN CLASSEUR (IMPORT)
   =============================== */

/**
 * #292 : détermine si une clé de stockage correspond à une bibliothèque
 * partagée susceptible de contenir des doublons d'ID (collection d'objets
 * avec .id). Utilisé par chargerCodex pour appliquer verifierUniciteIds
 * avant restauration. Accepte les variantes namespacées (h2026_, a2025_).
 *
 * Liste alignée avec les sites qui appliquent déjà verifierUniciteIds dans
 * import-export.js (echelles/grilles/productions/cartouches/pratiques).
 */
function _estBiblioPartagee(cle) {
    if (typeof cle !== 'string') return false;
    var cleBase = cle.replace(/^[aeh]\d{4}_/, '');
    var ciblesExactes = [
        'grillesTemplates',
        'echellesTemplates',
        'pratiquesConfigurables',
        'ensemblesCibles',          // lot 1 « Par standards » (21 nov. 2026) : une collection d'objets à `id`
        'bibliothequePratiques',
        'bibliothequeGrilles',
        'bibliothequeEchelles',
        'bibliothequeCartouches',
        'bibliothequeProductions',
        'bibliothequeSkillsIA',     // bibliothèque IA (22 déc. 2026) : les copies et les skills reçus, une liste d'objets à `id`
        'bibliothequeTableaux',     // tableau blanc, lot C2 (28 déc. 2026) : les fiches des tableaux modèles
        'signesTableauBlanc'        // tableau blanc, lot E2-a (31 déc. 2026) : les signes gardés, une liste d'objets à `id`
    ];
    if (ciblesExactes.indexOf(cleBase) !== -1) return true;
    if (cleBase.indexOf('cartouches_') === 0) return true;
    return false;
}

/**
 * #684 (15 oct. 2026) : le drapeau du renommage du matériel de départ suit le codex. Un codex
 * qui ne le porte pas date d'avant la migration : ses anciens noms reviennent avec lui, et la
 * migration (main.js, égalité stricte) doit rejouer au démarrage suivant. Un codex qui le porte
 * l'a déjà écrit, par la boucle d'ouverture.
 * @param {Object} donnees - les entrées du codex ouvert
 */
async function _drapeau684SuitLeCodex(donnees) {
    var drapeau = window.FLAG_MIGRATION_NOMS_MATERIEL_684;
    if (!drapeau || Object.prototype.hasOwnProperty.call(donnees, drapeau)) return;
    await db.remove(drapeau);
}

/**
 * 1.299, lot B (#1194) : le drapeau de la migration des grilles et des échelles suit le codex, comme celui de #684.
 * Un codex d'avant cette migration (juin 2026) les porte encore sous leur ancienne clé commune ; l'appareil, lui, a déjà
 * posé son drapeau. Sans ce retrait la migration ne rejouait pas : seul le trimestre actif recevait ces modèles (par la
 * boucle des résidus nus), les autres trimestres du fichier n'en avaient aucun. Retiré seulement quand le fichier porte
 * vraiment l'ancienne clé : la migration est additive et rejoue au démarrage suivant.
 * @param {Object} donnees - les entrées du codex ouvert
 */
async function _drapeauDesModelesSuitLeCodex(donnees) {
    var drapeau = 'migration_modeles_namespacees_done';
    if (_a(donnees, drapeau)) return;
    var ancienneCle = ['grillesTemplates', 'echellesTemplates'].some(function(c) { return Array.isArray(donnees[c]) && donnees[c].length > 0; });
    if (ancienneCle) await db.remove(drapeau);
}

/* ----- 1.299, lot B : le travail fait avant tout trimestre (décisions de Grégoire, 23 déc. 2026) ----- */

// Les mots de ce travail, comptés. Le reste est dit « d'autres réglages ». Mots PROPOSÉS (rapport du lot B, 25 déc. 2026).
var MOTS_DU_TRAVAIL_SANS_TRIMESTRE = {
    grillesTemplates: ['grille', 'grilles'],
    echellesTemplates: ['échelle', 'échelles'],
    cartouches: ['cartouche de rétroaction', 'cartouches de rétroaction'],
    productions: ['production à évaluer', 'productions à évaluer'],
    pratiquesConfigurables: ['pratique de notation', 'pratiques de notation'],
    groupeEtudiants: ['élève', 'élèves'],
    groupesCours: ['groupe', 'groupes'],
    evaluationsSauvegardees: ['évaluation', 'évaluations'],
    interventions: ['intervention', 'interventions'],
    presences: ['présence', 'présences'],
    fichiersTravaux: ['fichier de production', 'fichiers de production'],
    fichiersModelisation: ['document du tableau blanc', 'documents du tableau blanc'],   // tableau blanc, lot A (mots à valider)
    tableauxBlancs: ['tableau du tableau blanc', 'tableaux du tableau blanc'],   // tableau blanc, lot B (mots à valider)
    imagesTableauBlanc: ['image du tableau blanc', 'images du tableau blanc']   // tableau blanc, lot C (mots à valider)
};

/** Le travail d'avant tout trimestre d'un espace (trimestres.js en tient la règle) ; `donnees` omis : le stockage. */
function _travailSansTrimestre(donnees) {
    return typeof window.travailSansTrimestre === 'function' ? window.travailSansTrimestre(donnees) : [];
}

/** « 2 grilles, 1 intervention et d'autres réglages » ; '' si rien. */
function _direLeTravailSansTrimestre(travail) {
    var comptes = {};
    var autres = false;
    travail.forEach(function(t) {
        var base = t.cle.indexOf('cartouches_') === 0 ? 'cartouches' : t.cle;
        if (_a(MOTS_DU_TRAVAIL_SANS_TRIMESTRE, base)) comptes[base] = (comptes[base] || 0) + t.nombre;
        else autres = true;
    });
    var parties = Object.keys(MOTS_DU_TRAVAIL_SANS_TRIMESTRE).filter(function(k) { return comptes[k] > 0; }).map(function(k) {
        return comptes[k] + ' ' + MOTS_DU_TRAVAIL_SANS_TRIMESTRE[k][comptes[k] > 1 ? 1 : 0];
    });
    if (autres) parties.push(parties.length ? 'd\'autres réglages' : 'des réglages');
    if (parties.length <= 1) return parties.join('');
    return parties.slice(0, -1).join(', ') + ' et ' + parties[parties.length - 1];
}

/** Ce que l'écran dit AVANT d'ouvrir un codex quand du travail d'avant tout trimestre va disparaître (fonction pure). */
function _fenetreTravailSansTrimestre(travail) {
    return {
        titre: 'Ouvrir ce codex',
        message: 'Tu as du travail fait ici avant d\'avoir un trimestre : ' + _direLeTravailSansTrimestre(travail) + '.\n\n' +
            'Ouvrir ce codex remplace ton espace : ce travail disparaîtra.\n\n' +
            'Pour le garder, annule, puis enregistre-le d\'abord dans un codex (menu Codex, « Mettre à jour le codex »). ' +
            'Tu pourras ensuite réunir les deux avec « Fusionner avec un codex ».',
        texteConfirmer: 'Ouvrir quand même'
    };
}

/**
 * Un trimestre réel (pas celui de la démo) existe-t-il ici ? « Avant d'avoir un trimestre » ne se dit que sinon. Avec un
 * trimestre, une clé sans préfixe est un reste d'une ancienne version (les cartouches d'avant #623, par exemple) :
 * l'ouverture d'un codex ne l'a jamais touché (#1313, banc codex-1281) et ne le touche toujours pas.
 */
function _aUnTrimestreReelIci() {
    var liste = db.getSync('trimestres', []);
    return Array.isArray(liste) && liste.some(function(t) { return t && t.id && t.id !== 'demo' && t.isDemo !== true; });
}

/**
 * Avant d'ouvrir : dit le travail d'avant tout trimestre qui va disparaître et attend la réponse. « Annuler » lève
 * l'annulation de l'ouverture (rien n'est écrit). Rien à dire : aucune fenêtre.
 * @returns {Promise<Array>} le travail annoncé, à effacer une fois le codex écrit (`_effacerLeTravailAnnonce`)
 */
async function _direLeTravailQuiVaDisparaitre(fichierZip) {
    var travail = _aUnTrimestreReelIci() ? [] : _travailSansTrimestre();
    if (travail.length === 0) return travail;
    _masquerProgression();
    var fenetre = _fenetreTravailSansTrimestre(travail);
    var oui = await uiDialogues.confirmerAction({
        titre: fenetre.titre, message: fenetre.message, texteConfirmer: fenetre.texteConfirmer, variante: 'danger', preformate: true
    });
    if (!oui) throw new Error('Import annulé : ton espace de travail n\'a pas été modifié.');
    _afficherProgression('Ouverture du codex', fichierZip && fichierZip.name);
    _majProgression(15, 'Extraction des données…');
    return travail;
}

/* ----- Audit des fichiers reçus (1er janv. 2027) : un codex ne remplace plus le travail d'ici sans le demander ----- */

/**
 * Ce que l'ouverture de ce codex ferait perdre ICI (lecture seule). Trois pertes, et seulement elles : un trimestre
 * d'ici que le fichier ne porte pas ; des changements qui ne sont pas encore dans le codex actif ; un espace qui n'est
 * dans aucun codex. Rouvrir son propre codex à jour ne perd rien : `null`, aucune question.
 * @param {Object} donnees - les entrées du fichier choisi
 * @param {Object} etat - l'état du codex actif (`actif`, `nom`, `modificationsDepuis`)
 * @param {Array} trimestresIci - la liste `trimestres` de l'espace
 * 2 janv. 2027 (« Anonymiser et figer », supposition 7 du cadrage) : une quatrième chose à dire, qui n'est pas une
 * perte : un trimestre ANONYMISÉ ici que le fichier porte encore avec ses noms. L'ouvrir les ramènerait. Le champ
 * `nomsReviennent` n'existe que dans ce cas.
 * @returns {{absents: string[], nonEnregistre: boolean, sansCodex: boolean, nomCodex: string, nomsReviennent?: string[]}|null}
 */
function _ceQueLOuvertureFeraitPerdre(donnees, etat, trimestresIci) {
    var reels = (Array.isArray(trimestresIci) ? trimestresIci : []).filter(function(t) {
        return t && t.id && t.id !== 'demo' && t.isDemo !== true;
    });
    if (reels.length === 0) return null;
    var dansLeFichier = {};
    (Array.isArray(donnees && donnees.trimestres) ? donnees.trimestres : []).forEach(function(t) {
        if (t && t.id) dansLeFichier[t.id] = true;
    });
    Object.keys(donnees || {}).forEach(function(nomCle) {
        var m = /^([aeh]\d{4})_/.exec(nomCle);
        if (m) dansLeFichier[m[1]] = true;
    });
    var absents = reels.map(function(t) { return t.id; }).filter(function(id) { return !_a(dansLeFichier, id); });
    var anonymisesDansLeFichier = {};
    _trimestresAnonymises(donnees).forEach(function(id) { anonymisesDansLeFichier[id] = true; });
    var nomsReviennent = _trimestresAnonymises({ trimestres: reels }).filter(function(id) {
        return _a(dansLeFichier, id) && !_a(anonymisesDansLeFichier, id);
    });
    var actif = !!(etat && etat.actif);
    var nonEnregistre = actif && !!etat.modificationsDepuis;
    if (absents.length === 0 && nomsReviennent.length === 0 && actif && !nonEnregistre) return null;
    var perte = { absents: absents, nonEnregistre: nonEnregistre, sansCodex: !actif, nomCodex: actif ? String(etat.nom || '') : '' };
    if (nomsReviennent.length > 0) perte.nomsReviennent = nomsReviennent;
    return perte;
}

/** « Hiver 2031 », « Hiver 2031 et Automne 2030 » ; un trimestre sans nom lisible est compté, jamais montré par son identifiant. */
function _trimestresEnMots(ids, noms) {
    var nommes = [];
    var sansNom = 0;
    ids.forEach(function(id) {
        var nom = _trimestreEnMots(id, noms);
        if (nom) nommes.push(nom); else sansNom++;
    });
    if (sansNom > 0) nommes.push(sansNom === 1 ? (nommes.length ? 'un autre trimestre' : 'un trimestre') : sansNom + (nommes.length ? ' autres trimestres' : ' trimestres'));
    if (nommes.length <= 1) return nommes.join('');
    return nommes.slice(0, -1).join(', ') + ' et ' + nommes[nommes.length - 1];
}

/** Ce que l'écran dit AVANT qu'un codex remplace le travail d'ici (fonction pure). Mots PROPOSÉS, à valider par Grégoire. */
function _fenetreAvantDeRemplacer(perte, nomFichier, noms) {
    var lignes = [];
    if (perte.absents.length > 0) {
        var pluriel = perte.absents.length > 1;
        lignes.push(_trimestresEnMots(perte.absents, noms) + (pluriel ? ' sont ici, mais pas dans ce codex : ils disparaîtront.'
            : ' est ici, mais pas dans ce codex : il disparaîtra.'));
    }
    if (perte.nonEnregistre) {
        lignes.push('Tes derniers changements ne sont pas encore dans ton codex' + (perte.nomCodex ? ' « ' + perte.nomCodex + ' »' : '') +
            ' : ils disparaîtront.');
    }
    if (perte.sansCodex) lignes.push('Ce qui est ici n\'est enregistré dans aucun codex : rien ne permettra de le retrouver.');
    // 2 janv. 2027 — mots VALIDÉS par Grégoire le même jour (C1 du rapport).
    if (perte.nomsReviennent && perte.nomsReviennent.length > 0) {
        var plusieurs = perte.nomsReviennent.length > 1;
        lignes.push(_trimestresEnMots(perte.nomsReviennent, noms) + (plusieurs
            ? ' sont anonymisés ici, mais ce codex les porte encore avec les noms des élèves : les noms reviendront.'
            : ' est anonymisé ici, mais ce codex le porte encore avec les noms des élèves : les noms reviendront.'));
    }
    return {
        titre: 'Ouvrir ce codex',
        message: (nomFichier ? 'Fichier : « ' + nomFichier + ' ».\n\n' : '') +
            'Ouvrir ce codex met son contenu à la place de tout ce qui est ici.\n\n' +
            lignes.join('\n') + '\n\n' +
            'Pour garder ce qui est ici, annule, puis enregistre-le d\'abord dans un codex (menu Codex, « Mettre à jour le codex »). ' +
            'Si ce codex vient d\'une autre personne, « Fusionner avec un codex » réunit les deux au lieu de remplacer.\n\n' +
            '« Annuler » ne touche à rien.',
        texteConfirmer: 'Remplacer'
    };
}

/**
 * Avant d'ouvrir : dit ce que l'ouverture ferait perdre ici et attend la réponse. « Annuler » lève l'annulation de
 * l'ouverture (rien n'est écrit). Rien à perdre, ou question déjà posée par une autre garde (`dejaDemande`) : aucune fenêtre.
 */
async function _demanderAvantDeRemplacer(donnees, fichierZip, dejaDemande) {
    var perte = dejaDemande ? null : _ceQueLOuvertureFeraitPerdre(donnees, _etat, db.getSync('trimestres', []));
    if (!perte) return;
    _masquerProgression();
    var fenetre = _fenetreAvantDeRemplacer(perte, fichierZip && fichierZip.name, _nomsPourLaGarde(donnees));
    var oui = await uiDialogues.confirmerAction({
        titre: fenetre.titre, message: fenetre.message, texteConfirmer: fenetre.texteConfirmer, variante: 'danger', preformate: true
    });
    if (!oui) throw new Error('Import annulé : ton espace de travail n\'a pas été modifié.');
    _afficherProgression('Ouverture du codex', fichierZip && fichierZip.name);
    _majProgression(15, 'Extraction des données…');
}

/**
 * Une fois le codex écrit : le travail annoncé est effacé, sauf une clé que le codex porte lui-même (la boucle
 * d'ouverture vient de l'écrire). Avant ce lot, il restait sous sa clé nue et le démarrage suivant le versait dans le
 * trimestre actif du codex ouvert, ou le purgeait sans le dire.
 */
async function _effacerLeTravailAnnonce(travail, donnees) {
    for (var i = 0; i < travail.length; i++) {
        if (!_a(donnees, travail[i].cle)) await db.remove(travail[i].cle);
    }
}

/** Ouvrir ou réunir un codex écrit des listes entières à bon droit : la garde du trimestre quitté n'a rien à y juger. */
function _oublierLeTrimestreQuitte() {
    if (window.GardeTrimestreQuitte) window.GardeTrimestreQuitte.oublier();
}

/** Le trimestre actif d'un espace lu (clé → valeur), sinon null. */
function _trimestreActifDe(donnees) {
    var liste = Array.isArray(donnees && donnees.trimestres) ? donnees.trimestres : [];
    var actif = liste.filter(function(t) { return t && t.id && t.actif === true && t.id !== 'demo' && t.isDemo !== true; })[0];
    return actif || null;
}

/** Un trimestre réel (pas celui de la démo) figure-t-il dans cet espace lu ? */
function _aUnTrimestreReelDans(donnees) {
    var liste = Array.isArray(donnees && donnees.trimestres) ? donnees.trimestres : [];
    return liste.some(function(t) { return t && t.id && t.id !== 'demo' && t.isDemo !== true; });
}

/**
 * Tableau blanc, lot A (27 déc. 2026) — un codex d'avant ce lot, ouvert ou réuni, ramène l'ancienne liste commune des
 * documents du tableau blanc : elle est répartie entre les trimestres (js/tableau-blanc-rangement.js). Sans cette
 * liste, rien n'est fait. Ne fait jamais échouer l'ouverture ni la réunion : le démarrage suivant réessaie.
 */
async function _rangerLesDocumentsDuTableauBlanc() {
    if (window.TableauBlancRangement) await window.TableauBlancRangement.rangerSansEchec();
}

/** Suspend ou rend la reprise des documents du tableau blanc, le temps d'une ouverture de codex. */
function _suspendreLeRangementDuTableauBlanc(oui) {
    if (window.TableauBlancRangement) window.TableauBlancRangement.suspendre(oui);
}

/** Deux listes dont chaque élément porte un `id` : ceux de `nue` absents de `cible` y sont ajoutés (la cible gagne). */
function _unirParId(cible, nue) {
    var dejaLa = {};
    cible.forEach(function(e) { dejaLa[e.id] = true; });
    return cible.concat(nue.filter(function(e) { return !dejaLa[e.id]; }));
}

/** Le DA d'une fiche d'élève, en texte ; '' si elle n'en porte pas. */
function _daDe(e) {
    if (!e || typeof e !== 'object' || Array.isArray(e) || e.da === undefined || e.da === null) return '';
    return String(e.da).trim();
}

/**
 * Une liste d'élèves : non vide, chaque fiche porte un DA. Les fiches du formulaire et de l'import
 * (trimestre-v2-etudiants.js) n'ont pas d'`id` ; celles nées de la démo en portent un EN PLUS du DA. Le DA est leur
 * identité dans les deux cas (rejeu de l'audit, 25 déc. 2026 : une liste sans `id` ici, avec `id` dans l'autre codex).
 */
function _estListeADa(v) {
    return Array.isArray(v) && v.length > 0 && v.every(function(e) { return _daDe(e) !== ''; });
}

/** Deux listes d'élèves : ceux de `nue` dont le DA n'est pas dans `cible` y sont ajoutés (la cible gagne). */
function _unirParDa(cible, nue) {
    var dejaLa = {};
    cible.forEach(function(e) { dejaLa[_daDe(e)] = true; });
    return cible.concat(nue.filter(function(e) { return !dejaLa[_daDe(e)]; }));
}

/** La liste des élèves : la seule que le DA identifie (les présences portent un DA aussi, plusieurs fois le même). */
var CLE_DES_ELEVES = 'groupeEtudiants';

/** Réunit `nue` à `cible` élément par élément quand les deux listes s'y prêtent (à `id`, ou d'élèves) ; sinon undefined. */
function _unirLeTravail(nomCle, cible, nue) {
    if (nomCle === CLE_DES_ELEVES && _estListeADa(cible) && _estListeADa(nue)) return _unirParDa(cible, nue);
    if (_estListeAId(cible) && _estListeAId(nue)) return _unirParId(cible, nue);
    return undefined;
}

/**
 * Réunir deux codex : le travail d'avant tout trimestre ENTRE dans le trimestre actif (le sien s'il y en a un, sinon celui
 * de l'autre codex). Fonction pure : rend l'espace d'ici tel qu'il sera une fois ce travail versé, et ce qui est versé.
 * La fusion compare ensuite cet espace à l'autre codex : un élément seulement ici est gardé, un même id qui diffère est
 * une rangée de la fenêtre. Une valeur nue qui ne se réunit pas élément par élément et dont la clé du trimestre est déjà
 * occupée ici n'est pas versée (elle reste où elle est).
 *
 * Les ÉLÈVES (audit d'intégrité, 25 déc. 2026) : leur liste n'a pas d'`id`, et la fusion la compare en bloc. Un élève
 * ajouté avant tout trimestre devenait la rangée « 1 élément ici, 24 dans l'autre codex » : aucun choix ne gardait les
 * 25. Quand le trimestre n'a pas encore d'élèves ici, les élèves versés rejoignent donc ceux de l'autre codex (par DA,
 * l'autre codex gagne) et le versement le note (`surLAutre`) : cette clé n'est plus une rangée.
 * @returns {{local: Object, verses: Array<{cle: string, vers: string, nombre: number, surLAutre?: boolean, valeur?: Array}>, trimestre: Object|null}}
 */
function _verserLeTravailSansTrimestre(local, externe) {
    var trimestre = _trimestreActifDe(local) || _trimestreActifDe(externe);
    var travail = trimestre ? _travailSansTrimestre(local) : [];
    // Tableau blanc, lot A (27 déc. 2026) : quand un trimestre réel existe déjà ici, une liste nue des documents du
    // tableau blanc n'est pas du travail d'avant tout trimestre : c'est l'ancienne liste commune. Elle ne se verse pas
    // dans le trimestre actif ; `TableauBlancRangement.ranger` la répartit après la réunion, chaque document avec ses
    // annotations.
    if (_aUnTrimestreReelDans(local)) travail = travail.filter(function(t) { return t.cle !== 'fichiersModelisation'; });
    if (travail.length === 0) return { local: local, verses: [], trimestre: trimestre };
    var apres = Object.assign({}, local);
    var verses = [];
    travail.forEach(function(t) {
        var vers = trimestre.id + '_' + t.cle;
        var cible = _a(apres, vers) ? apres[vers] : null;
        var verse = { cle: t.cle, vers: vers, nombre: t.nombre };
        if (cible === null || cible === undefined || _estVide(cible)) {
            var labas = externe && _a(externe, vers) ? externe[vers] : null;
            if (t.cle === CLE_DES_ELEVES && _estListeADa(t.valeur) && _estListeADa(labas)) {
                apres[vers] = _unirParDa(labas, t.valeur);
                verse.surLAutre = true;
                verse.valeur = apres[vers];
            } else {
                apres[vers] = t.valeur;
            }
        } else {
            var unie = _unirLeTravail(t.cle, cible, t.valeur);
            if (unie === undefined) return;
            apres[vers] = unie;
        }
        delete apres[t.cle];
        verses.push(verse);
    });
    return { local: apres, verses: verses, trimestre: trimestre };
}

/**
 * Les élèves versés sur ceux de l'autre codex (`surLAutre`) : l'espace d'ici porte déjà les deux listes réunies. La
 * différence en bloc que l'analyse en tire n'est pas une question à poser : elle est retirée des rangées.
 */
function _retirerLesRangeesDuTravailVerse(analyse, versement) {
    var reunies = {};
    versement.verses.forEach(function(v) { if (v.surLAutre) reunies[v.vers] = true; });
    analyse.conflits = analyse.conflits.filter(function(c) { return !(c.id === undefined && reunies[c.cle]); });
    return analyse;
}

/** Écrit ce que `_verserLeTravailSansTrimestre` a prévu : chaque clé dans sa file, puis la clé nue est retirée. */
async function _ecrireLeTravailVerse(verses) {
    for (var i = 0; i < verses.length; i++) {
        var nue = await db.get(verses[i].cle, null);
        if (nue === null) continue;
        var prevue = verses[i].valeur;
        var cleNue = verses[i].cle;
        await db.modifier(verses[i].vers, function(lue) {
            if (lue === null || lue === undefined || _estVide(lue)) return prevue || nue;
            return _unirLeTravail(cleNue, lue, nue);
        }, null);
        await db.remove(verses[i].cle);
    }
}

/** La phrase de la fenêtre de réunion et du bilan qui montre ce travail ; '' si rien n'est versé. */
function _direLeTravailVerse(versement, fait) {
    if (!versement || versement.verses.length === 0) return '';
    var quoi = _direLeTravailSansTrimestre(versement.verses.map(function(v) { return { cle: v.cle, nombre: v.nombre }; }));
    var ou = versement.trimestre.nom || versement.trimestre.id;
    return fait
        ? 'Ce que tu avais fait ici avant d\'avoir un trimestre (' + quoi + ') est maintenant dans ' + ou + '.'
        : 'Ce que tu as fait ici avant d\'avoir un trimestre (' + quoi + ') entrera dans ' + ou + '.';
}

/**
 * #1312 — hors de la démo, rien. Dans la démo, la quitte (la vraie sortie, js/demo-activation.js).
 * @returns {Promise<boolean>} false si la démo est restée ouverte
 */
async function _quitterLaDemoAvantDEcrire() {
    function enDemo() { return typeof window.estEnModeDemo === 'function' && window.estEnModeDemo(); }
    if (!enDemo()) return true;
    if (typeof window.desactiverModeDemo === 'function') await window.desactiverModeDemo();
    return !enDemo();
}

/**
 * Demande le stockage persistant (s'il n'est pas déjà accordé) sans jamais retenir l'appelant.
 *
 * Sous Firefox, `navigator.storage.persist()` pose une invite, et sa promesse reste en attente
 * tant que personne n'y répond (mesuré au banc Firefox 150, 20 déc. 2026). Chrome et Safari
 * répondent sans invite : pour eux, seul le moment où le journal s'écrit change.
 * Le refus reste noté au journal, quand la réponse arrive.
 */
function _demanderStockagePersistantSansAttendre() {
    if (!(navigator.storage && navigator.storage.persisted && navigator.storage.persist)) return;
    try {
        Promise.resolve(navigator.storage.persisted()).then(function (dejaAccorde) {
            if (dejaAccorde) return true;
            return navigator.storage.persist();
        }).then(function (persistAccorde) {
            if (!persistAccorde) {
                console.warn('[Codex] persist() refusé — le stockage reste susceptible d\'éviction.');
            }
        }).catch(function (ePersist) {
            console.warn('[Codex] persisted()/persist() indisponible :', ePersist && ePersist.message);
        });
    } catch (ePersist) {
        console.warn('[Codex] persisted()/persist() indisponible :', ePersist && ePersist.message);
    }
}

/** Accueil unique (30 déc. 2026) : l'accueil posé d'office sur cet appareil cède la place à celui du codex ouvert. */
async function _accorderLAccueil(donnees) {
    if (!window.AccueilDemarches) return;
    try { await window.AccueilDemarches.apresOuvertureDUnCodex(donnees); } catch (e) { console.warn('[Codex] accueil de départ :', e.message || e); }
}

/*
 * L'OUVERTURE INTERROMPUE (30 déc. 2026, 1.318, vérification C4). L'ouverture écrit les clés du fichier une à une par-dessus celles d'ici.
 * Un onglet fermé au milieu laissait un mélange des deux espaces, sans un mot : l'application redémarrait comme si tout allait bien, et ce
 * mélange pouvait ensuite s'enregistrer. La marque est posée avant la première écriture et retirée à la fin ; retrouvée au démarrage (ou après
 * un échec en cours d'écriture), elle le dit. Clé `_codex_…` : propre à l'appareil, jamais dans un codex.
 *
 * 1.322 (audit d'intégrité du 1er janv. 2027, constat C). La marque n'était dite qu'UNE fois, puis retirée : l'état du codex restait celui
 * d'avant (« à jour »), et rien ne retenait ensuite « Mettre à jour le codex » d'écrire le mélange dans le fichier. Elle RESTE maintenant
 * jusqu'à ce qu'un codex soit ouvert en entier (`chargerCodex` la retire à la fin) : le démarrage le redit à chaque fois, et « Mettre à jour
 * le codex » demande une confirmation (`_permettreLaMiseAJourMalgreLInterruption`), qui seule la retire autrement.
 */
const CLE_OUVERTURE_EN_COURS = '_codex_ouvertureEnCours';

async function _marquerLOuvertureEnCours(nomFichier) {
    try { await db.set(CLE_OUVERTURE_EN_COURS, { nom: String(nomFichier || ''), date: new Date().toISOString() }); } catch (e) { console.warn('[Codex] marque d\'ouverture non posée :', e.message || e); }
}

async function _oublierLOuvertureEnCours() {
    try { await db.remove(CLE_OUVERTURE_EN_COURS); } catch (e) { console.warn('[Codex] marque d\'ouverture non retirée :', e.message || e); }
}

async function _direLOuvertureInterrompue() {
    const marque = await db.get(CLE_OUVERTURE_EN_COURS, null);
    if (!marque) return;
    await uiDialogues.informer({
        titre: 'Ouverture du codex interrompue',
        message: `L'ouverture ${marque.nom ? `de « ${marque.nom} »` : 'de ton codex'} s'est arrêtée avant la fin. Ce que tu vois mélange tes données d'avant et celles de ce fichier.\n\nOuvre de nouveau le même codex avant de continuer : menu Codex › Ouvrir un codex. Ton fichier, lui, n'a pas changé.`,
        preformate: true,
        boutonSeul: true
    });
}

// 1.322 — mots À VALIDER par Grégoire.
const MOTS_MAJ_APRES_INTERRUPTION = {
    titre: 'Ouverture du codex interrompue',
    message: function(nom) {
        return `L'ouverture ${nom ? `de « ${nom} »` : 'de ton codex'} s'est arrêtée avant la fin. Luciole contient un mélange de tes données d'avant et de celles de ce fichier.\n\n` +
            'Mettre à jour le codex maintenant enregistrerait ce mélange. Ouvre plutôt de nouveau le même codex : menu Codex › Ouvrir un codex.';
    },
    confirmer: 'Mettre à jour quand même',
    annuler: 'Annuler'
};

/**
 * 1.322 — « Mettre à jour le codex » après une ouverture interrompue : le dit, et n'avance que sur un oui exprès.
 * @returns {Promise<{permis: boolean, interrompue: boolean}>} `interrompue` : la marque était là (le oui l'a retirée)
 */
async function _permettreLaMiseAJourMalgreLInterruption() {
    const marque = await db.get(CLE_OUVERTURE_EN_COURS, null);
    if (!marque) return { permis: true, interrompue: false };
    const oui = await uiDialogues.confirmerAction({
        titre: MOTS_MAJ_APRES_INTERRUPTION.titre,
        message: MOTS_MAJ_APRES_INTERRUPTION.message(marque.nom),
        texteConfirmer: MOTS_MAJ_APRES_INTERRUPTION.confirmer,
        texteAnnuler: MOTS_MAJ_APRES_INTERRUPTION.annuler,
        variante: 'danger',
        preformate: true
    });
    if (!oui) return { permis: false, interrompue: true };
    // Le mélange est accepté en connaissance de cause : il devient les données de l'appareil.
    await _oublierLOuvertureEnCours();
    return { permis: true, interrompue: true };
}

/**
 * Charge un Codex ZIP dans IndexedDB.
 * @param {File|Blob} fichierZip - Le fichier ZIP à charger
 * @returns {Promise<{manifeste: Object, stats: Object}>}
 */
async function chargerCodex(fichierZip) {
    if (typeof JSZip === 'undefined') {
        throw new Error('JSZip non disponible. Impossible de charger le codex.');
    }

    const debut = performance.now();
    _afficherProgression('Ouverture du codex', fichierZip && fichierZip.name);
    _majProgression(0, 'Validation du fichier…', window.TailleFichier.dire(fichierZip.size));
    await _yield(); // laisser le navigateur peindre l'overlay

    try {

    // Tableau blanc, lot A : la reprise attend la fin de l'ouverture. La synchronisation du cache (étape 3) rejoue le
    // démarrage, qui rangeait l'ancienne liste AVANT la purge (5 ter) : la purge retirait alors les listes rangées, que
    // le fichier ne porte pas, et les documents étaient perdus (mesuré le 27 déc. 2026, codex d'avant ouvert par l'écran).
    _suspendreLeRangementDuTableauBlanc(true);

    // 1. Valider le ZIP
    const validation = await validerCodex(fichierZip);
    if (!validation.valide) {
        _masquerProgression();
        throw new Error('Codex invalide : ' + validation.erreurs.join(', '));
    }

    const zip = validation._zip;
    const manifeste = validation._manifeste;

    // 1a. Codex plus récent que l'application (hors ligne, lot 1) : la question vient AVANT le
    // pré-vol de stockage, la garde de modèle antérieur et la sortie de la démo. « Annuler »
    // sort comme la garde de modèle antérieur : rien d'écrit, démo intacte, fichier d'origine gardé.
    await _questionDeVersionAvantDOuvrir(manifeste, fichierZip);

    // Détection d'un codex legacy (#250) : dossier historique/ + champ manifeste.historique
    // sont ignorés silencieusement depuis le retrait du TimeMachine.
    var aHistoriqueLegacy = !!(manifeste && Array.isArray(manifeste.historique) && manifeste.historique.length > 0);
    if (!aHistoriqueLegacy) {
        var nomsZip = Object.keys(zip.files);
        for (var iz = 0; iz < nomsZip.length; iz++) {
            if (nomsZip[iz].indexOf('historique/') === 0) {
                aHistoriqueLegacy = true;
                break;
            }
        }
    }
    if (aHistoriqueLegacy) {
        console.warn('[Codex] ZIP legacy : le dossier historique/ et les snapshots TimeMachine sont ignorés (#250).');
    }

    // 1b. Pré-vol stockage (#334 session A) : refuser AVANT toute écriture si
    // le quota WebKit ne suffira pas (quota proportionnel à l'espace libre de
    // l'appareil — cas réel iPad saturé du 10 juin 2026).
    _majProgression(10, 'Vérification de l\'espace disponible…');

    // Stockage persistant : revérifier ICI, sur geste utilisateur frais —
    // meilleures chances d'octroi, et c'est le moment où ça compte (l'appel
    // du boot dans travaux-stockage.js ignore son résultat ; D1).
    // La demande part SANS être attendue (22 déc. 2026) : sous Firefox, persist() pose une
    // invite et sa promesse reste en attente tant que personne n'y répond ; attendue ici,
    // elle laissait l'ouverture d'un codex muette, sans message. Le résultat ne sert qu'au
    // journal : le refus y est toujours noté, quand la réponse arrive.
    _demanderStockagePersistantSansAttendre();

    var estimationStockage = null;
    if (navigator.storage && navigator.storage.estimate) {
        try {
            var brutEstimation = await navigator.storage.estimate();
            estimationStockage = { usage: brutEstimation.usage || 0, quota: brutEstimation.quota || 0 };
        } catch (eEstimate) {
            console.warn('[Codex] estimate() indisponible :', eEstimate.message);
        }
    }

    var prevol = evaluerPrevolStockage(validation._tailleDecompressee || 0, fichierZip.size, estimationStockage);
    if (prevol.verdict === 'refus') {
        _masquerProgression();
        // Mots tranchés par Grégoire le 1er oct. 2026 (#1011) : un seul texte partout,
        // sans nommer de navigateur ; le chemin de l'iPad est dans le texte même,
        // sans détection d'appareil (un iPad se présente souvent comme un Mac).
        var msgPrevol = 'Espace insuffisant pour ouvrir ce codex. Il a besoin d\'environ ' +
            window.TailleFichier.dire(prevol.besoin) + ', mais le navigateur n\'accorde que ' +
            window.TailleFichier.dire(prevol.disponible) + ' à l\'application. ' +
            'Libère environ ' + window.TailleFichier.dire(prevol.manque * 2) +
            ' sur l\'appareil, puis réessaie. ' +
            'Sur un iPad : Réglages › Général › Stockage iPad.';
        if (prevol.quotaFaible) {
            msgPrevol += ' Si tu navigues en privé, rouvre l\'application dans une fenêtre normale.';
        }
        throw new Error(msgPrevol);
    }
    if (prevol.verdict === 'inconnu') {
        console.warn('[Codex] Pré-vol stockage sans verdict (estimate() indisponible) — l\'import journalisé sert de filet.');
    }

    // 2. Extraire et charger les données JSON
    _majProgression(15, 'Extraction des données…');
    const jsonStr = await zip.file(NOM_DONNEES).async('string');
    // T2 : un codex d'avant G1 peut porter le démo ; il n'est pas écrit, ses fichiers ne
    // sont ni restaurés ni comptés dans le bilan, et le démo installé reste tel quel.
    const donnees = _sansLeDemo(JSON.parse(jsonStr));

    // 2 bis. Garde de modèle antérieur (#335 Lot A) : AVANT toute écriture.
    var detectionModele = _detecterModeleAnterieur(donnees, manifeste);
    if (detectionModele) {
        _masquerProgression();
        var fenetreModele = _fenetreModeleAnterieur(detectionModele, 'remplacer', fichierZip && fichierZip.name, _nomsPourLaGarde(donnees));
        if (!(await uiDialogues.confirmerAction({
            titre: fenetreModele.titre,
            message: fenetreModele.message,
            texteConfirmer: fenetreModele.texteConfirmer,
            variante: 'danger',
            preformate: true
        }))) {
            throw new Error('Import annulé : ton espace de travail n\'a pas été modifié.');
        }
        _majProgression(15, 'Extraction des données…');
    }

    // 2 ter. 1.299, lot B (décision de Grégoire, 23 déc. 2026) : le travail fait avant tout trimestre disparaît à
    // l'ouverture, et l'application le dit AVANT d'ouvrir. Annuler sort comme la garde de modèle antérieur : rien d'écrit.
    var travailDAvant = await _direLeTravailQuiVaDisparaitre(fichierZip);

    // 2 quater. Audit des fichiers reçus (1er janv. 2027) : le codex d'une autre personne remplaçait tout le travail
    // d'ici sans une question. La garde de modèle antérieur a déjà posé la sienne (« Remplacer ») : pas deux fois.
    await _demanderAvantDeRemplacer(donnees, fichierZip, !!detectionModele);

    // #1012 (1er oct. 2026) : à partir d'ici, l'espace change. Le fichier d'origine
    // tenu jusque-là portait les données d'AVANT : l'application l'oublie, pour que
    // « Mettre à jour le codex » ne puisse y écrire ni les données d'un autre codex,
    // ni un espace à moitié remplacé. Avant ce point (fichier refusé, pré-vol, garde
    // de modèle antérieur), rien n'a bougé : elle le garde. `_ouvrirLeFichierChoisi`
    // adopte le fichier choisi, une fois l'ouverture complète.
    //
    // #1312 (décision de Grégoire, 18 déc. 2026) : ouvrir un codex pendant la démo QUITTE la démo
    // d'office, sans question. Ici et pas plus tôt : un refus d'avant laisse la démo intacte. La
    // sortie rend d'abord l'espace réel d'avant la démo ; le codex s'écrit ensuite par-dessus,
    // comme hors de la démo. Sans elle, `demo-actif` restait posé sur l'appareil et la bande
    // verte coiffait les données du fichier. Une sortie refusée (import de copies en cours, qui
    // donne son avis) arrête l'ouverture avant toute écriture.
    if (await _quitterLaDemoAvantDEcrire() === false) {
        _masquerProgression();
        throw new Error('Import annulé : ton espace de travail n\'a pas été modifié.');
    }
    _fileHandle = null;
    _oublierLeTrimestreQuitte();

    // #1118 (1.288, lot A) : un codex d'avant les défauts éteints garde RàI et SOLO allumés.
    _garderRaiEtSoloDUnCodexDAvant(donnees, manifeste, await db.get('preferencesUtilisateur', null));

    var temoinsDAvant = await _lireLesTemoinsDAvant(donnees);
    await _marquerLOuvertureEnCours(fichierZip.name);

    // #1184 : les clés `_…` restent à l'appareil, sauf la marque des archives.
    var entreesData = Object.entries(donnees).filter(_entreeEcriteALOuverture);
    let nbCles = 0;
    for (var i = 0; i < entreesData.length; i++) {
        var cleEntree = entreesData[i][0];
        var valeurEntree = entreesData[i][1];
        // #292 : filet anti-doublons. Si la clé est une Bibliothèque
        // (collection d'objets avec .id), appliquer verifierUniciteIds avant
        // l'écriture pour éviter de propager les doublons d'ID d'un codex source
        // infecté. Les chemins d'import historiques ont parfois contourné
        // verifierUniciteIds (cf. BACKLOG #292) — ce filet sécurise désormais
        // toute restauration de codex.
        if (_estBiblioPartagee(cleEntree) && Array.isArray(valeurEntree) && typeof window.verifierUniciteIds === 'function') {
            valeurEntree = window.verifierUniciteIds(valeurEntree, cleEntree);
        }
        try {
            await db.set(cleEntree, valeurEntree);
        } catch (errSet) {
            // Échec dur en phase données : le noyau JSON doit être cohérent
            // (D7 du plan #334 — pas de rollback, mais pas de demi-noyau
            // silencieux non plus). Sur quota, dire où on en était et quoi faire.
            if (errSet && errSet.name === 'QuotaExceededError') {
                throw new Error(
                    'L\'espace s\'est rempli pendant l\'import (' + nbCles + '/' +
                    entreesData.length + ' clés écrites). Les données sont partielles : ' +
                    'libère de l\'espace puis rouvre ton codex (le ZIP est toujours dans Fichiers).'
                );
            }
            throw errSet;
        }
        nbCles++;
        if (i % 10 === 0) {
            _majProgression(
                15 + Math.round((i / entreesData.length) * 20),
                'Restauration des données…',
                (i + 1) + '/' + entreesData.length + ' clés'
            );
            await _yield();
        }
    }
    await _drapeau684SuitLeCodex(donnees);
    await _drapeauDesModelesSuitLeCodex(donnees);
    await _effacerLeTravailAnnonce(travailDAvant, donnees);

    // 2 bis. Première vérification d'écriture, AVANT la synchronisation du cache : celle-ci réémet `db-ready`, et les
    // mises à niveau du démarrage réécrivent alors les groupes ou les productions d'un ancien codex (1.318.1, C1).
    await db.flush();
    var ecartsPersistance = await _verifierEcritureTemoins(donnees);
    if (ecartsPersistance.length > 0) await _reecrireLesTemoins(donnees, ecartsPersistance);

    // 3. Synchroniser le cache localStorage
    _majProgression(35, 'Synchronisation du cache…');
    await db.syncToLocalStorageCache();

    // 4. Restaurer les blobs — journalisé (#334 session B) : chaque échec est
    //    compté avec sa raison, plus aucun n'est silencieux. stockerBlob est
    //    appelé avec notifier:false (une notification par blob refusé = avalanche
    //    de bandeaux en import massif) ; le bilan est rendu en fin d'import.
    let nbBlobs = 0;
    var blobsEchecs = [];        // [{id, raison}] — raison : 'quota' | 'erreur'
    var blobsRefusesMagic = [];  // [id] — magic bytes invalides
    var blobsAbsentsDuZip = [];  // [id] — attendus (statut avec blob) mais absents du ZIP
    var idsRevenus = {};         // #997 — fiches « manquant » dont le fichier vient d'être rangé
    var nbBlobsAttendus = 0;
    // Memes raisons que cote export (genererCodex) : un codex peut contenir
    // plusieurs trimestres, on doit toutes les capturer. (H5)
    // #1014 : les listes que le codex déclare emporter ; un codex d'avant n'en déclare aucune et
    // n'emportait que les copies de travail — il s'ouvre comme avant.
    var listesDeclarees = (manifeste && manifeste.contenu && Array.isArray(manifeste.contenu.listesDeFichiers))
        ? LISTES_DE_FICHIERS.filter(function(l) { return l === 'fichiersTravaux' || manifeste.contenu.listesDeFichiers.indexOf(l) !== -1; })
        : ['fichiersTravaux'];
    const clesFTImport = _clesDesListesDeFichiers(Object.keys(donnees), listesDeclarees).map(function(c) { return c.cle; });
    var auxArchives = _idsAuxArchives(donnees);
    if (clesFTImport.length > 0 && typeof travauxStockage !== 'undefined') {
        var fichiers = [];
        clesFTImport.forEach(function(cle) {
            if (Array.isArray(donnees[cle])) {
                fichiers = fichiers.concat(donnees[cle]);
            }
        });
        for (var j = 0; j < fichiers.length; j++) {
            var f = fichiers[j];
            // Un statut 'exporte' n'a légitimement pas de blob dans le ZIP
            // (le blob avait déjà quitté l'app au moment de l'export).
            // #1028 : ni une copie aux archives (la marque `_copiesAuxArchives` voyage dans le
            // codex) : elle n'est jamais dite « manquante ».
            var blobAttendu = f.blobStatut !== 'exporte' && !auxArchives[f.id];
            if (blobAttendu) nbBlobsAttendus++;
            try {
                var pattern = new RegExp('^' + DOSSIER_TRAVAUX + '/' + _echapperRegex(f.id) + '\\.');
                var entries = zip.file(pattern);
                if (entries && entries.length > 0) {
                    // #1236 : le type vient des octets (JSZip rend un Blob sans type).
                    var blobData = await _avecLeTypeDeSesOctets(await entries[0].async('blob'));
                    // Verifier les magic bytes : un codex compromis peut contenir
                    // un blob malveillant deguise en image/PDF. Sans ce check,
                    // chargerCodex stocke n'importe quel contenu dans le blob
                    // store, qui sera ensuite servi par travaux-visionneuse.
                    if (window.travauxImport && typeof window.travauxImport.validerMagicBytes === 'function') {
                        var magicOk = await window.travauxImport.validerMagicBytes(blobData);
                        if (!magicOk) {
                            console.warn('📂 Codex : blob refuse (magic bytes invalides) pour ' + f.id);
                            blobsRefusesMagic.push(f.id);
                            continue;
                        }
                    }
                    await travauxStockage.stockerBlob(f.id, blobData, f.etudiantDA, f.productionId, { notifier: false });
                    nbBlobs++;
                    // #997 : validée ET rangée, une production dite « manquante » ne l'est plus.
                    if (f.blobStatut === 'manquant' && !auxArchives[f.id]) idsRevenus[f.id] = true;
                } else if (blobAttendu) {
                    console.warn('📂 Codex : blob attendu mais absent du ZIP pour ' + f.id);
                    blobsAbsentsDuZip.push(f.id);
                }
            } catch (e) {
                var raison = 'erreur';
                if (e && e.name === 'QuotaExceededError') raison = 'quota';
                blobsEchecs.push({ id: f.id, raison: raison });
                console.warn('📂 Codex : blob ignoré pour ' + f.id + ' (' + raison + ')', e.message);
            }
            if (j % 5 === 0) {
                _majProgression(
                    35 + Math.round((j / fichiers.length) * 60),
                    'Restauration des fichiers travaux…',
                    nbBlobs + '/' + fichiers.length + ' fichiers'
                );
                await _yield();
            }
        }

        // Marquer les fichiers sans blob pour que la visionneuse affiche l'état
        // manquant au lieu d'un visualiseur vide, et remettre « présent » ceux qui
        // sont revenus (#997). Une seule réécriture par liste.
        var idsManquants = {};
        blobsRefusesMagic.forEach(function(id) { idsManquants[id] = true; });
        blobsAbsentsDuZip.forEach(function(id) { idsManquants[id] = true; });
        blobsEchecs.forEach(function(e) { idsManquants[e.id] = true; });
        await _ecrireLesStatutsDesFichiers(donnees, clesFTImport, idsManquants, idsRevenus);
    }

    // 5 bis. Vérification d'écriture (#335 Lot C, 11 juin 2026) : relire en
    // IndexedDB les clés témoins du modèle et comparer à ce qui vient d'être
    // écrit. Leçon de l'incident bis du 11 juin : une écriture qui ne persiste
    // pas (ou une copie périmée qui survit en IDB) ressuscite un ancien état
    // au prochain rechargement — ça ne doit JAMAIS passer sous silence.
    _majProgression(96, 'Vérification de la persistance…');
    // 1.318.1 (C1) : une clé que la mise à niveau vient de réécrire diffère du fichier sans être périmée. La « corriger »
    // annulait la mise à niveau, parfois pour toujours (la pratique d'un codex de la 1.0). Est périmé ce qui manque ou ce qui
    // est redevenu l'état d'AVANT l'ouverture, le cas de l'incident.
    await db.flush();
    ecartsPersistance = await _verifierEcritureTemoins(donnees, null, temoinsDAvant);
    if (ecartsPersistance.length > 0) {
        // Une seule retentative ciblée, puis alerte honnête.
        await _reecrireLesTemoins(donnees, ecartsPersistance);
        ecartsPersistance = await _verifierEcritureTemoins(donnees, ecartsPersistance);
    }
    if (ecartsPersistance.length > 0) {
        console.error('[Codex] Échec de persistance après retentative : ' + ecartsPersistance.join(', '));
        await uiDialogues.informer({
            titre: 'Vérification de persistance échouée',
            message: 'Vérification de persistance échouée pour ' + ecartsPersistance.length
                + ' clé(s) : ' + ecartsPersistance.join(', ')
                + '\n\nTes données sont chargées pour cette session, mais le stockage du navigateur '
                + 'n\'a pas confirmé l\'écriture — au prochain rechargement, une ANCIENNE version '
                + 'pourrait réapparaître.\n\nQuoi faire : réessaie « Ouvrir un codex » avec le même '
                + 'fichier ; si le problème persiste, libère de l\'espace disque puis réessaie.',
            preformate: true
        });
    }

    // 5 ter. Purge de l'espace précédent (#336 Lot D ; exécutée d'office depuis #1313, décision
    // de Grégoire du 18 déc. 2026). Ouvrir un codex = REMPLACEMENT : ce qui n'est pas dans le
    // fichier ouvert est un résidu de l'espace d'avant (une évaluation, une image d'un autre
    // codex restaient à l'appareil et gonflaient l'espace occupé). De juin à décembre, le plan
    // n'était qu'affiché en console et exécuté à la main. Périmètre inchangé, celui de
    // `_planifierPurgeEspace` : clés namespacées par trimestre et fichiers non référencés ;
    // jamais les globales (bibliothèques, préférences), jamais la démo installée. Seulement
    // après une ouverture COMPLÈTE et confirmée : quand une copie manque ou qu'une écriture
    // n'a pas été relue, on ne retire rien (supposition S-A1). La fusion et la comparaison
    // ne passent jamais ici.
    var ouvertureIncomplete = (blobsEchecs.length + blobsRefusesMagic.length + blobsAbsentsDuZip.length) > 0;
    if (!ouvertureIncomplete && ecartsPersistance.length === 0) {
        try {
            var clesStockage = await db.keys();
            var blobIdsStockage = (typeof db.listBlobIds === 'function') ? await db.listBlobIds() : [];
            // T2 : le codex ne porte plus le démo ; les fichiers du démo installé ne sont pas des résidus.
            var listesDuDemoInstalle = {};
            for (var ld = 0; ld < LISTES_DU_DEMO.length; ld++) {
                listesDuDemoInstalle[LISTES_DU_DEMO[ld]] = await db.get(LISTES_DU_DEMO[ld], null);
            }
            // 1.322 : les listes de fichiers que l'ouverture LAISSE en place (globales que le fichier ne porte
            // pas : la bibliothèque de tableaux modèles devant un codex d'avant le tableau blanc) désignent
            // toujours leurs fichiers. Ils ne sont pas des résidus (audit d'intégrité du 1er janv. 2027, constat B).
            var idsGardes = Object.assign({}, _idsDuDemo(listesDuDemoInstalle), await _idsDesListesQuiRestent(donnees, clesStockage));
            var planPurge = _planifierPurgeEspace(donnees, clesStockage, blobIdsStockage, idsGardes);
            if (planPurge.clesOrphelines.length + planPurge.blobsOrphelins.length > 0) {
                _majProgression(97, 'Retrait de ce que le fichier ne porte pas…');
                await _executerPurgeEspace(planPurge);
                await db.flush();
            }
            // Stock : le plan qu'une ouverture d'avant #1313 avait persisté pour la console.
            await db.remove(CLE_PLAN_PURGE_AVANT_1313);
        } catch (ePurge) {
            // La purge ne doit jamais faire échouer une ouverture réussie.
            console.warn('[Codex] #336 purge de l\'espace précédent impossible :', ePurge.message || ePurge);
        }
    }

    await _accorderLAccueil(donnees);

    // 5 quater. Tableau blanc, lot A : après la purge (elle retirerait les listes par trimestre que le fichier ne porte pas).
    _suspendreLeRangementDuTableauBlanc(false);
    await _rangerLesDocumentsDuTableauBlanc();

    // 6. Mettre à jour l'état
    _majProgression(98, 'Finalisation…');
    const maintenant = new Date().toISOString();
    _etat.actif = true;
    // #1020 : rouvrir un codex à part reprend le nom habituel. Sans cela, le nom « … avant-suppression »
    // restait, et les mises à jour suivantes s'écrivaient sous ce nom.
    const nomHabituel = _nomHabituelDuCodexAPart(manifeste);
    _etat.nom = _nomAdopteALOuverture(manifeste, nomHabituel);
    _etat.derniereSauvegarde = maintenant;
    _etat.modificationsDepuis = null;
    _etat.manifeste = manifeste;
    _sauvegarderEtat();
    _mettreAJourIndicateur();
    await _oublierLOuvertureEnCours();

    const duree = Math.round(performance.now() - debut);
    const stats = {
        nbCles: nbCles,
        nbBlobs: nbBlobs,
        nbBlobsAttendus: nbBlobsAttendus,
        blobsEchecs: blobsEchecs,
        blobsRefusesMagic: blobsRefusesMagic,
        blobsAbsentsDuZip: blobsAbsentsDuZip,
        incomplet: ouvertureIncomplete,
        lectureParTranches: !!validation._parTranches,
        dureeMs: duree
    };

    _majProgression(
        100,
        stats.incomplet ? 'Import terminé — incomplet' : 'Codex chargé !',
        nbCles + ' clés, ' + nbBlobs + (stats.incomplet ? '/' + nbBlobsAttendus : '') + ' fichiers'
    );
    await new Promise(function(r) { setTimeout(r, 800); });
    _masquerProgression();

    return { manifeste, stats, nomHabituel: nomHabituel };

    } catch (erreur) {
        _suspendreLeRangementDuTableauBlanc(false);
        _masquerProgression();
        throw erreur;
    }
}

/**
 * À la fin de l'ouverture d'un codex, écrit dans les listes de fichiers ce que l'appareil a
 * réellement : « manquant » pour une production dont le fichier n'est pas venu, « present » pour
 * une production dite « manquante » dont le fichier vient d'être validé et rangé (#997 : avant
 * la 1.295, rien ne la remettait « présente », et le codex suivant ne l'emportait plus comme
 * telle). Les entrées des listes sont des références dans `donnees[cle]`.
 *
 * Une seule réécriture par liste, et seulement si un statut y change. « exporte » n'est jamais
 * lu ici comme revenu (seul « manquant » redevient « present ») ; l'appelant écarte les
 * productions aux archives.
 *
 * #1011 (1er oct. 2026) : quand l'espace manque, cette réécriture est refusée elle aussi. Elle
 * ne doit pas emporter l'ouverture : les données sont écrites, le bilan de l'ouverture
 * incomplète doit être rendu et le rechargement proposé. Une liste dont les statuts n'ont pas pu
 * s'écrire reprend ceux d'avant, pour que la mémoire dise ce qui est réellement stocké.
 *
 * @param {Object} donnees - les données du codex, déjà écrites
 * @param {string[]} cles - les clés des listes de fichiers
 * @param {Object<string, boolean>} idsManquants
 * @param {Object<string, boolean>} idsRevenus
 */
async function _ecrireLesStatutsDesFichiers(donnees, cles, idsManquants, idsRevenus) {
    function statutVoulu(fic) {
        if (idsManquants[fic.id]) return 'manquant';
        return (idsRevenus[fic.id] && fic.blobStatut === 'manquant') ? 'present' : null;
    }
    for (var k = 0; k < cles.length; k++) {
        var liste = donnees[cles[k]];
        if (!Array.isArray(liste)) continue;
        var statutsAvant = [];
        liste.forEach(function(fic) {
            var voulu = statutVoulu(fic);
            if (!voulu) return;
            statutsAvant.push({ fic: fic, avait: Object.prototype.hasOwnProperty.call(fic, 'blobStatut'), statut: fic.blobStatut });
            fic.blobStatut = voulu;
        });
        if (statutsAvant.length === 0) continue;
        try {
            await db.set(cles[k], liste);
        } catch (eMarquage) {
            statutsAvant.forEach(function(s) {
                if (s.avait) s.fic.blobStatut = s.statut;
                else delete s.fic.blobStatut;
            });
            console.warn('[Codex] Marquage des copies manquantes non écrit pour ' + cles[k] + ' :', eMarquage && (eMarquage.message || eMarquage.name));
        }
    }
}

/**
 * Construit le bilan d'une ouverture incomplète (#334 session B), tel que le porte la
 * fenêtre de rechargement (#1012) : son titre, et son message qui finit par la question.
 * Fonction pure : ne lit ni le DOM ni le stockage — testable en Vitest. Appelée seulement
 * quand il manque au moins une copie (`stats.incomplet`).
 *
 * Un seul cadre, celui du manque d'espace (mots acceptés par Grégoire le 1er oct. 2026,
 * 12 h 40) : le titre, une première phrase qui compte, « Tes données, elles, sont
 * complètes… », le conseil, la question. Seuls la première phrase et le conseil changent
 * avec la cause ; les mots des trois autres causes ont été acceptés par Grégoire le même
 * jour (17 h 55) et remplacent les phrases de #334.
 *
 * Un MÉLANGE de causes (composition de Cowork) : une première phrase qui donne le nombre par
 * cause, puis le conseil de chaque cause présente, celui de l'espace en premier. Chaque
 * conseil y est précédé du nom de sa cause, repris de la première phrase : sans lui, « rouvre
 * le même codex » et « rouvrir le même codex ne les ramènera pas » se suivraient sans qu'on
 * sache de quelles copies chacun parle.
 * @param {{nbCles: number, nbBlobs: number, nbBlobsAttendus: number,
 *          blobsEchecs: Array<{id: string, raison: string}>,
 *          blobsRefusesMagic: string[], blobsAbsentsDuZip: string[]}} stats
 * @returns {{titre: string, message: string}}
 */
function construireBilanImport(stats) {
    var echecs = stats.blobsEchecs || [];
    var nbQuota = echecs.filter(function(e) { return e.raison === 'quota'; }).length;
    var compte = function(n) { return n + (n === 1 ? ' production' : ' productions') + ' sur ' + stats.nbBlobsAttendus; };

    // Dans l'ordre de la phrase d'un mélange, qui est aussi celui des conseils.
    var causes = [
        {
            n: nbQuota,
            phrase: function(une) { return (une ? ' n\'a pas pu revenir' : ' n\'ont pas pu revenir') + ', faute d\'espace.'; },
            part: function() { return 'faute d\'espace'; },
            conseil: function(une) {
                return 'Pour retrouver ' + (une ? 'cette production' : 'ces productions') + ' : si tu es en navigation privée, ' +
                    'rouvre l\'application dans une fenêtre normale. Sinon, libère de l\'espace sur le disque de ' +
                    'l\'appareil (vide la corbeille, retire de gros fichiers), puis rouvre le même codex.';
            }
        },
        {
            n: (stats.blobsAbsentsDuZip || []).length,
            phrase: function(une) { return (une ? ' n\'est pas' : ' ne sont pas') + ' dans ce fichier de codex.'; },
            part: function(une) { return (une ? 'absente' : 'absentes') + ' du fichier'; },
            conseil: function(une) {
                return (une ? 'Elle manquait' : 'Elles manquaient') + ' déjà quand ce codex a été écrit : le rouvrir ne ' +
                    (une ? 'la' : 'les') + ' ramènera pas. ' + (une ? 'Cherche-la' : 'Cherche-les') +
                    ' dans un codex plus ancien ou dans une archive.';
            }
        },
        {
            n: (stats.blobsRefusesMagic || []).length,
            phrase: function(une) {
                return (une ? ' n\'a pas été reprise : son contenu' : ' n\'ont pas été reprises : leur contenu') +
                    ' n\'est ni une image ni un PDF.';
            },
            part: function() { return 'dans un format non reconnu'; },
            conseil: function(une) { return 'Rouvrir le même codex ne ' + (une ? 'la' : 'les') + ' ramènera pas.'; }
        },
        {
            n: echecs.length - nbQuota,
            phrase: function(une) { return (une ? ' n\'a pas pu revenir' : ' n\'ont pas pu revenir') + ', à cause d\'une erreur.'; },
            part: function() { return 'à cause d\'une erreur'; },
            // Sans « : le détail y sera » (mots proposés) : mesuré par le geste le 1er oct. 2026,
            // le détail de l'erreur est dans le signalement tant que la page n'est pas rechargée,
            // et n'y est plus après « Recharger », le bouton principal de cette même fenêtre.
            conseil: function(une) {
                return 'Pour retrouver ' + (une ? 'cette production' : 'ces productions') + ' : rouvre le même codex. Si l\'erreur ' +
                    'revient, utilise « Signaler un bug ou donner ton avis ».';
            }
        }
    ].filter(function(c) { return c.n > 0; });

    var nbManquantes = causes.reduce(function(somme, c) { return somme + c.n; }, 0);
    var premiere, conseils;
    if (causes.length === 1) {
        premiere = compte(nbManquantes) + causes[0].phrase(nbManquantes === 1);
        conseils = [causes[0].conseil(nbManquantes === 1)];
    } else {
        premiere = compte(nbManquantes) + ' n\'ont pas pu revenir : ' +
            causes.map(function(c) { return c.n + ' ' + c.part(c.n === 1); }).join(', ') + '.';
        conseils = causes.map(function(c) {
            var nom = c.part(c.n === 1);
            return nom.charAt(0).toUpperCase() + nom.slice(1) + '. ' + c.conseil(c.n === 1);
        });
    }

    return {
        titre: 'Codex ouvert, mais incomplet',
        message: premiere + ' Tes données, elles, sont complètes, et ton fichier de codex n\'a pas changé.\n\n' +
            conseils.join('\n\n') + '\n\n' +
            'Recharger la page pour appliquer les données ?'
    };
}

/**
 * 18 déc. 2026 — sur iPad, le sélecteur de fichiers remet au navigateur une COPIE du fichier
 * choisi, et le navigateur la garde tant que l'onglet vit : ni la lâcher ni recharger la page
 * ne la rend, seule la fermeture de l'onglet le fait (mesuré dans Safari sur l'iPad de
 * Grégoire : codex de 896,5 Mo, 4,3 Go → 6,14 Go ouvert → 5,08 Go onglet fermé). L'app ne peut
 * pas fermer un onglet qu'elle n'a pas ouvert : elle le demande. Mots acceptés par Grégoire le
 * 18 déc. 2026, 11 h 13. Fonction pure, testable en Vitest.
 * @param {string} nom - nom du fichier de codex
 * @param {string} taille - sa taille, déjà dite (« 896,5 Mo »)
 * @returns {{titre: string, message: string, texteConfirmer: string}}
 */
function construireInviteFermerOnglet(nom, taille) {
    return {
        titre: 'Ferme cet onglet',
        message: 'Codex chargé depuis « ' + nom + ' » (' + taille + ').\n\n' +
            'Ton fichier de codex n\'a pas changé : garde-le, c\'est ta copie hors de l\'application.\n\n' +
            'Sur iPad, le navigateur garde une copie de ce fichier tant que cet onglet reste ouvert. ' +
            'Ferme l\'onglet, puis rouvre Luciole : tes données y seront et l\'espace sera rendu.',
        texteConfirmer: 'Recharger sans fermer'
    };
}

/**
 * #1012 — les mots de l'avertissement à l'écriture d'un codex auquel des copies manquent
 * (acceptés par Grégoire le 1er oct. 2026, 17 h 52 ; l'accord en nombre est de la grammaire).
 * Fonction pure, testable en Vitest.
 * @param {number} manquantes - copies attendues sans fichier dans l'application (au moins 1)
 * @param {number} attendues - copies attendues (statut autre que « exporte »)
 * @returns {{titre: string, message: string, texteConfirmer: string}}
 */
function construireAvertissementCopiesManquantes(manquantes, attendues) {
    var une = manquantes === 1;
    return {
        titre: 'Ce codex n\'aura pas toutes tes productions',
        message: _direCopiesAbsentes(manquantes, attendues, 'Le codex') + '\n\n' +
            'Si un autre fichier de codex ' + (une ? 'la' : 'les') + ' contient encore, ne le remplace pas : ' +
            'donne un autre nom à celui-ci.',
        texteConfirmer: une ? 'Écrire sans cette production' : 'Écrire sans ces productions'
    };
}

/**
 * #1012 — les mots de l'avertissement à l'export d'une sélection à laquelle des copies manquent
 * (acceptés par Grégoire le 2 oct. 2026, 7 h 21). Pas de seconde phrase : une sélection demande
 * toujours où écrire et ne s'écrit jamais dans le fichier tenu. Fonction pure, testable en Vitest.
 * @param {number} manquantes - copies attendues sans fichier dans l'application (au moins 1)
 * @param {number} attendues - copies attendues de la sélection (statut autre que « exporte »)
 * @returns {{titre: string, message: string, texteConfirmer: string}}
 */
function construireAvertissementSelectionIncomplete(manquantes, attendues) {
    return {
        titre: 'Cette sélection n\'aura pas toutes ses productions',
        message: _direCopiesAbsentes(manquantes, attendues, 'Le fichier'),
        texteConfirmer: manquantes === 1 ? 'Écrire sans cette production' : 'Écrire sans ces productions'
    };
}

/** #1012 — les deux phrases communes aux deux avertissements ; `sujet` : « Le codex » ou « Le fichier ». */
function _direCopiesAbsentes(manquantes, attendues, sujet) {
    var une = manquantes === 1;
    return manquantes + (une ? ' production' : ' productions') + ' sur ' + attendues +
        (une ? ' n\'est pas' : ' ne sont pas') + ' dans l\'application. ' +
        sujet + ' que tu vas écrire ne ' + (une ? 'la' : 'les') + ' contiendra pas.';
}

/**
 * #1012 — le compte des copies attendues et manquantes, partagé par la génération du codex et
 * l'export d'une sélection. « Attendue » : une entrée de la liste des copies dont le statut
 * déclaré n'est pas « exporte » (celle-là a quitté l'application, c'est voulu). Une copie
 * attendue dont le fichier ne se lit pas ne sera pas dans le fichier écrit : elle manque.
 * Compté à la lecture des fichiers, jamais lu dans les statuts (un marquage « manquant » refusé
 * faute d'espace laisse des copies absentes se dire présentes).
 * @returns {{attendues: number, manquantes: number, noter: function(Object, boolean)}}
 */
function _creerCompteDesCopies() {
    var compte = { attendues: 0, manquantes: 0 };
    compte.noter = function(copie, trouvee) {
        if (copie.blobStatut === 'exporte') return;
        // #1028 : une copie aux archives a quitté l'application, c'est voulu ; la marque voyage
        // dans le codex, qui ne prétend donc pas la contenir.
        if (!trouvee && window.ReserveCopies && window.ReserveCopies.estAuxArchives(copie.id)) return;
        compte.attendues++;
        if (!trouvee) compte.manquantes++;
    };
    return compte;
}

/* ===============================
   PRÉ-VOL STOCKAGE (#334 session A)
   =============================== */

// Marges du pré-vol (plan #334 §A.3) — marges TECHNIQUES documentées, pas des
// valeurs métier : double écriture JSON tant que la session C (snapshot haché)
// n'est pas livrée, enrobage structured-clone/SQLite WebKit (~10-20 %),
// estimate() arrondi volontairement par WebKit. Conserver 1,5 même après C
// (fragmentation).
var PREVOL_FACTEUR_MARGE = 1.5;
var PREVOL_PLANCHER_LIBRE = 100 * 1024 * 1024;  // coussin de fonctionnement post-import
var PREVOL_FACTEUR_ZIP = 3;       // D6 : taille décompressée inconnue → borne conservatrice
                                  // (blobs quasi incompressibles, JSON ~×5)
var PREVOL_QUOTA_PRIVE = 500 * 1024 * 1024;     // heuristique navigation privée WebKit

/**
 * Évalue si l'espace accordé par le navigateur suffit pour ouvrir un codex.
 * Fonction PURE (ne lit ni navigator ni le DOM) — testable en Vitest.
 *
 * @param {number} tailleDecompressee - Somme des entrées du ZIP (0 = inconnue, cf. D6)
 * @param {number} tailleZip - Taille du fichier ZIP (fallback quand tailleDecompressee = 0)
 * @param {{usage: number, quota: number}|null} estimation - storage.estimate(), ou null si indisponible
 * @returns {{verdict: 'ok'|'refus'|'inconnu', besoin: number, disponible: number,
 *            manque: number, approximatif: boolean, quotaFaible: boolean}}
 */
function evaluerPrevolStockage(tailleDecompressee, tailleZip, estimation) {
    var approximatif = !(tailleDecompressee > 0);
    var besoin = (approximatif
        ? (tailleZip || 0) * PREVOL_FACTEUR_ZIP
        : tailleDecompressee * PREVOL_FACTEUR_MARGE) + PREVOL_PLANCHER_LIBRE;

    if (!estimation || !(estimation.quota > 0)) {
        return { verdict: 'inconnu', besoin: besoin, disponible: 0, manque: 0,
                 approximatif: approximatif, quotaFaible: false };
    }

    var disponible = Math.max(0, estimation.quota - (estimation.usage || 0));
    var manque = Math.max(0, besoin - disponible);
    return {
        verdict: manque > 0 ? 'refus' : 'ok',
        besoin: besoin,
        disponible: disponible,
        manque: manque,
        approximatif: approximatif,
        quotaFaible: estimation.quota < PREVOL_QUOTA_PRIVE
    };
}

/* ===============================
   VALIDATION
   =============================== */

/**
 * Vérifie si un fichier est un Codex valide.
 * @param {File|Blob} fichierZip
 * @returns {Promise<{valide: boolean, erreurs: string[], _zip?: Object, _manifeste?: Object,
 *   _parTranches?: boolean}>} `_zip` : une instance JSZip, ou l'objet de même forme de la
 *   lecture par tranches (#992)
 */
async function validerCodex(fichierZip) {
    const erreurs = [];

    // 1. Taille minimale
    if (!fichierZip || fichierZip.size === 0) {
        return { valide: false, erreurs: ['Fichier vide'] };
    }

    // 2. Ouvrir le ZIP et passer ses gardes (#992 : par tranches quand le fichier s'y prête)
    const ouvert = await _ouvrirLeZip(fichierZip);
    if (ouvert.erreur) {
        return { valide: false, erreurs: [ouvert.erreur] };
    }
    const zip = ouvert.zip;
    const tailleDecompressee = ouvert.tailleDecompressee;

    // 3. Vérifier la présence du manifeste (accepte aussi l'ancien nom)
    var entreeManifeste = zip.file(NOM_MANIFESTE) || zip.file(NOM_MANIFESTE_ANCIEN);
    if (!entreeManifeste) {
        erreurs.push('Manifeste manquant (' + NOM_MANIFESTE + ' ou ' + NOM_MANIFESTE_ANCIEN + ')');
    }

    // 4. Vérifier la présence des données
    const entreeDonnees = zip.file(NOM_DONNEES);
    if (!entreeDonnees) {
        erreurs.push('Données manquantes (' + NOM_DONNEES + ')');
    }

    if (erreurs.length > 0) {
        return { valide: false, erreurs };
    }

    // 5. Lire et valider le manifeste
    let manifeste;
    try {
        const manifesteStr = await entreeManifeste.async('string');
        manifeste = JSON.parse(manifesteStr);
    } catch (e) {
        return { valide: false, erreurs: ['Manifeste illisible : ' + e.message] };
    }

    if (!manifeste.formatVersion) {
        erreurs.push('Version de format manquante dans le manifeste');
    }

    if (manifeste.formatVersion > FORMAT_VERSION) {
        erreurs.push(`Format trop récent (v${manifeste.formatVersion}), cette version supporte v${FORMAT_VERSION}`);
    }

    // 6. Vérifier que les données JSON sont lisibles ET respectent le schema
    // attendu : un objet (pas null, pas un tableau, pas un primitif). Schema
    // validation minimale -- validerCodex est l'unique frontiere avant que
    // les donnees touchent le storage de l'app. Cf. SKILL_Securite_donnees §9.1.2.
    try {
        const jsonStr = await entreeDonnees.async('string');
        const donnees = JSON.parse(jsonStr);
        if (donnees === null || typeof donnees !== 'object' || Array.isArray(donnees)) {
            erreurs.push('Données JSON invalides : objet attendu, recu ' + (Array.isArray(donnees) ? 'tableau' : typeof donnees));
        }
    } catch (e) {
        erreurs.push('Données JSON illisibles : ' + e.message);
    }

    return {
        valide: erreurs.length === 0,
        erreurs,
        _zip: zip,
        _manifeste: manifeste,
        _tailleDecompressee: tailleDecompressee,
        _parTranches: ouvert.parTranches
    };
}

/* ===============================
   LECTURE PAR TRANCHES (#992, 1.295)
   ===============================
   Jusqu'à la 1.294, tout lecteur d'un codex chargeait le fichier ENTIER en mémoire (FileReader,
   puis JSZip), et `validerZipSecurite` refusait plus de 2 Go : un codex s'écrivait jusqu'à 4 Go
   (`FichierSortant.assemblerZip`) mais ne se rouvrait plus passé 2 Go.

   Depuis le lot J0, les productions sont rangées dans le ZIP sans compression : la tranche du
   fichier EST la production. On lit donc le répertoire central
   (`ReserveVerifier.lireRepertoireZip`), les textes un à la fois, puis chaque production dans sa
   tranche, une seule en mémoire à la fois. La borne devient celle du format (4 Go, sans ZIP64).

   L'objet rendu a la forme que les lecteurs lisent d'une instance JSZip (`files`, `forEach`,
   `file(nom | RegExp)`, `async('string' | 'blob')`). L'ouverture, la comparaison, la fusion et
   `lireManifeste` passent tous par `_ouvrirLeZip`.

   Gardent la lecture entière ET la borne de 2 Go : un vieux codex aux productions compressées,
   un ZIP64, un navigateur sans `DecompressionStream`, un fichier dont le répertoire ne se lit
   pas par tranches (JSZip dit alors pourquoi, avec ses mots d'avant).
*/

/** Au-delà, un fichier n'est jamais lu en entier : la borne d'avant, celle de `validerZipSecurite`. */
var LIMITE_LECTURE_ENTIERE_OCTETS = 2 * 1024 * 1024 * 1024;

/**
 * Ouvre le ZIP d'un codex et passe ses gardes, par tranches quand le fichier s'y prête.
 * @param {File|Blob} fichierZip
 * @returns {Promise<{zip?: Object, tailleDecompressee?: number, parTranches?: boolean,
 *   erreur?: string, illisible?: boolean}>} `erreur` : le fichier est refusé ; `illisible` :
 *   ce n'est pas un ZIP lisible (les autres refus viennent des gardes).
 */
async function _ouvrirLeZip(fichierZip) {
    var tranches = await _zipParTranches(fichierZip);
    if (tranches) {
        if (tranches.erreur) return { erreur: tranches.erreur };
        return { zip: tranches.zip, tailleDecompressee: tranches.tailleDecompressee, parTranches: true };
    }

    // Lecture entière. Un fichier de plus de 2 Go n'y entre pas : le lire coûterait sa taille en
    // mémoire avant d'être refusé par la même borne.
    if (fichierZip.size > LIMITE_LECTURE_ENTIERE_OCTETS) {
        return {
            erreur: 'ZIP trop volumineux une fois décompressé (' +
                window.TailleFichier.dire(fichierZip.size, { decimales: 1 }) + '). Limite : ' +
                window.TailleFichier.dire(LIMITE_LECTURE_ENTIERE_OCTETS, { decimales: 0 }) + '.'
        };
    }
    var zip;
    try {
        var buffer = await _lireCommeArrayBuffer(fichierZip);
        zip = await JSZip.loadAsync(buffer);
    } catch (e) {
        return { erreur: 'Fichier ZIP invalide : ' + e.message, illisible: true };
    }
    // Validation sécurité ZIP (taille décompressée + path traversal)
    var tailleDecompressee = 0;
    if (typeof validerZipSecurite === 'function') {
        var securite = validerZipSecurite(zip);
        if (!securite.valide) return { erreur: securite.erreur };
        tailleDecompressee = securite.tailleDecompressee || 0;
    }
    return { zip: zip, tailleDecompressee: tailleDecompressee, parTranches: false };
}

var TYPE_PAR_TETE = { '%PDF': 'application/pdf', '\x89PNG': 'image/png' };
/** Les marques HEIF que `validerMagicBytes` accepte (un MP4 ou un MOV a aussi « ftyp » : rien). */
var TYPE_PAR_MARQUE = {
    avif: 'image/avif', heic: 'image/heic', heix: 'image/heic', heim: 'image/heic', heis: 'image/heic',
    hevc: 'image/heic', hevx: 'image/heic', mif1: 'image/heif', msf1: 'image/heif'
};

/**
 * Le type d'une production d'après ses OCTETS, jamais d'après son nom (#1236) : les mêmes
 * signatures que `travauxImport.validerMagicBytes`. '' : rien de reconnu.
 * @param {Uint8Array} o - les 16 premiers octets au moins
 * @returns {string}
 */
function _typeDesOctets(o) {
    if (!o || o.length < 4) return '';
    var tete = String.fromCharCode(o[0], o[1], o[2], o[3]);
    if (TYPE_PAR_TETE[tete]) return TYPE_PAR_TETE[tete];
    if (o[0] === 0xFF && o[1] === 0xD8 && o[2] === 0xFF) return 'image/jpeg';
    if (o.length < 12) return '';
    var marque = String.fromCharCode(o[8], o[9], o[10], o[11]);
    if (tete === 'RIFF') return marque === 'WEBP' ? 'image/webp' : '';
    return String.fromCharCode(o[4], o[5], o[6], o[7]) === 'ftyp' ? (TYPE_PAR_MARQUE[marque] || '') : '';
}

/**
 * #1236 : la production telle qu'elle sera rangée, avec le type de ses octets. JSZip rend un
 * Blob sans type ; la lecture par tranches le pose elle-même, et la production revient ici telle quelle.
 * @param {Blob} blob
 * @returns {Promise<Blob>}
 */
async function _avecLeTypeDeSesOctets(blob) {
    if (!(blob instanceof Blob)) return blob;
    var type = _typeDesOctets(new Uint8Array(await blob.slice(0, 16).arrayBuffer()));
    return blob.type === type ? blob : new Blob([blob], { type: type });
}

/**
 * Les gardes d'un ZIP lu par tranches (#992). Les chemins suspects sont déjà refusés par
 * `lireRepertoireZip` (mêmes règles que `validerZipSecurite`). Ici, les tailles : ce que le
 * répertoire déclare ne peut ni sortir du fichier, ni le dépasser, ni mentir sur une production.
 * @returns {string|null} le motif du refus, ou null
 */
function _refusDesTailles(entrees, tailleFichier) {
    var total = 0;
    for (var i = 0; i < entrees.length; i++) {
        var e = entrees[i];
        if (e.dir) continue;
        if (e.methode === 0 && e.tailleComp !== e.tailleReelle) return 'tailles incohérentes (' + e.nom + ')';
        if (e.offset + 30 + e.tailleComp > tailleFichier) return 'entrée hors du fichier (' + e.nom + ')';
        total += e.tailleComp;
    }
    return total > tailleFichier ? 'le contenu déclaré dépasse la taille du fichier' : null;
}

/** Le lecteur de répertoire, s'il sait tout ce que la lecture par tranches lui demande. */
function _lecteurParTranches() {
    var lecteur = window.ReserveVerifier;
    var complet = lecteur && typeof lecteur.lireRepertoireZip === 'function' &&
        typeof lecteur.blobDeLEntree === 'function' && typeof lecteur.lireTexteDeLEntree === 'function';
    return complet ? lecteur : null;
}

/**
 * Ce que le répertoire déclare : les textes compressés (pour le plafond de ce qu'ils gonflent)
 * et la taille de tout le contenu. null : une entrée ne se lit pas par tranches.
 * @returns {{textes: Object, tailleDecompressee: number}|null}
 */
function _declareParLeRepertoire(entrees) {
    var sansGonflage = typeof DecompressionStream !== 'function';
    var prefixeProductions = DOSSIER_TRAVAUX + '/';
    var textes = {};
    var tailleDecompressee = 0;
    for (var i = 0; i < entrees.length; i++) {
        var e = entrees[i];
        if (e.dir) continue;
        tailleDecompressee += e.tailleReelle;
        if (e.methode === 0) continue;
        // Méthode inconnue ; production compressée (vieux codex) ; texte compressé sans de quoi le gonfler.
        if (e.methode !== 8 || sansGonflage || e.nom.indexOf(prefixeProductions) === 0) return null;
        textes[e.nom] = { dir: false, _data: { uncompressedSize: e.tailleReelle } };
    }
    return { textes: textes, tailleDecompressee: tailleDecompressee };
}

/** Une entrée, sous la forme qu'en rend JSZip : `async('string')` pour un texte, `async('blob')` pour une production. */
function _entreeParTranches(lecteur, fichier, e) {
    var texte = null;
    async function lireLeTexte() {
        if (texte === null) {
            texte = await lecteur.lireTexteDeLEntree(fichier, e);
            if (texte === null) throw new Error('entrée tronquée (' + e.nom + ')');
        }
        return texte;
    }
    async function lireLaProduction() {
        if (e.methode !== 0) throw new Error('entrée compressée (' + e.nom + ')');
        var tranche = await lecteur.blobDeLEntree(fichier, e);
        if (!tranche) throw new Error('entrée tronquée (' + e.nom + ')');
        // ⛔ NE JAMAIS RENDRE LA TRANCHE TELLE QUELLE. Mesuré le 18 déc. 2026 dans Safari (Mac) :
        // une tranche adossée au fichier choisi, rangée en IndexedDB, fait écrire par WebKit le
        // fichier ENTIER pour chaque production (290 fichiers de 896 Mo, 242 Go). Recopiée en
        // mémoire, elle ne pèse que ses octets (reproduit : 8 tranches de 2 Mo → 8 fichiers de
        // 2 Mo). Une seule production est en mémoire à la fois.
        // Sentinelle : codex-par-tranches-2026-12-23.test.js.
        var tampon = await tranche.arrayBuffer();
        return new Blob([tampon], { type: _typeDesOctets(new Uint8Array(tampon, 0, Math.min(16, tampon.byteLength))) });
    }
    return {
        name: e.nom,
        dir: e.dir,
        _data: { uncompressedSize: e.tailleReelle, compressedSize: e.tailleComp },
        async: function(type) {
            if (type === 'string') return lireLeTexte();
            if (type === 'blob') return lireLaProduction();
            return Promise.reject(new Error('lecture non prévue par tranches : ' + type));
        }
    };
}

/**
 * @param {File|Blob} fichier
 * @returns {Promise<{zip: Object, tailleDecompressee: number}|{erreur: string}|null>}
 *   null : ce fichier garde la lecture entière (lecteur absent, répertoire illisible par
 *   tranches, ZIP64, production compressée d'un vieux codex, texte compressé sans
 *   DecompressionStream) ; `erreur` : lisible par tranches, mais refusé par une garde.
 */
async function _zipParTranches(fichier) {
    var lecteur = _lecteurParTranches();
    if (!lecteur || !fichier || typeof fichier.slice !== 'function') return null;

    var entrees;
    try {
        entrees = await lecteur.lireRepertoireZip(fichier);
    } catch (e) {
        // Pas un ZIP, ZIP64, nom suspect : la lecture entière le dit avec ses mots d'avant.
        return null;
    }
    var declare = _declareParLeRepertoire(entrees);
    if (!declare) return null;

    var refus = _refusDesTailles(entrees, fichier.size);
    if (refus) return { erreur: 'Fichier ZIP invalide : ' + refus };
    // Les textes compressés gardent le plafond d'avant sur ce qu'ils gonflent (2 Go en tout, par
    // `validerZipSecurite` ; 1 Go chacun, par le lecteur). Les productions, rangées telles
    // quelles, ne gonflent pas : leur somme est bornée par la taille du fichier.
    if (typeof validerZipSecurite === 'function') {
        var securite = validerZipSecurite({ files: declare.textes });
        if (!securite.valide) return { erreur: securite.erreur };
    }

    var files = {};
    entrees.forEach(function(e) { files[e.nom] = _entreeParTranches(lecteur, fichier, e); });
    var zip = {
        files: files,
        forEach: function(surChaque) {
            Object.keys(files).forEach(function(nom) { surChaque(nom, files[nom]); });
        },
        file: function(nomOuMotif) {
            if (nomOuMotif instanceof RegExp) {
                return Object.keys(files).filter(function(nom) {
                    return !files[nom].dir && nomOuMotif.test(nom);
                }).map(function(nom) { return files[nom]; });
            }
            var entree = files[nomOuMotif];
            return entree && !entree.dir ? entree : null;
        }
    };
    return { zip: zip, tailleDecompressee: declare.tailleDecompressee };
}

/**
 * Lit le manifeste d'un Codex sans charger les données.
 * @param {File|Blob} fichierZip
 * @returns {Promise<Object>} Le manifeste
 */
async function lireManifeste(fichierZip) {
    // Validation securite : verifier la taille decompressee et les chemins
    // (path traversal). API publique, doit etre defendue meme si le caller
    // est interne -- le ZIP vient toujours d'un fichier externe.
    // #992 : par tranches quand le fichier s'y prête, comme l'ouverture.
    const ouvert = await _ouvrirLeZip(fichierZip);
    if (ouvert.erreur) {
        throw new Error(ouvert.illisible ? ouvert.erreur : 'ZIP refuse : ' + ouvert.erreur);
    }
    const zip = ouvert.zip;
    var entree = zip.file(NOM_MANIFESTE) || zip.file(NOM_MANIFESTE_ANCIEN);
    if (!entree) {
        throw new Error('Ce fichier ne contient pas de manifeste de codex.');
    }
    const str = await entree.async('string');
    return JSON.parse(str);
}

/**
 * Ce fichier est-il un codex ? Répond en ne lisant que le répertoire central du ZIP (la
 * fin du fichier, où le nom de chaque entrée est écrit) : ni le fichier entier, ni JSZip.
 *
 * LOT I BIS (1er oct. 2026) — la case « Ouvrir une configuration partagée » de Réglages › Données doit savoir
 * à qui confier le fichier AVANT de le lire : un codex pèse jusqu'à 1 Go environ sur
 * l'iPad, et le lire une fois pour le reconnaître puis une fois pour l'ouvrir doublerait
 * la mémoire demandée. Cette réponse ne VALIDE rien, elle aiguille : le fichier reconnu
 * passe ensuite par chargerCodex, donc par validerCodex et validerZipSecurite, comme
 * au menu.
 *
 * @param {File|Blob} fichier
 * @returns {Promise<boolean|null>} true : le manifeste d'un codex y est nommé ; false : un
 *   ZIP lisible, sans ce manifeste ; null : illisible par ce moyen (pas un ZIP, ZIP64,
 *   répertoire hors du fichier ou trop lourd) — à l'appelant de retomber sur sa lecture.
 */
async function estUnFichierDeCodex(fichier) {
    try {
        var entrees = await window.ReserveVerifier.lireRepertoireZip(fichier);
        return entrees.some(function(e) {
            return e.nom === NOM_MANIFESTE || e.nom === NOM_MANIFESTE_ANCIEN;
        });
    } catch (e) {
        return null;
    }
}

/* ===============================
   LECTURE EXTERNE (FUSION — Phase 3)
   =============================== */

/**
 * Lit un codex ZIP en mémoire SANS écrire dans IndexedDB.
 * Utilisé pour la comparaison et la fusion avec un autre codex.
 *
 * @param {File|Blob} fichierZip - Le fichier ZIP à lire
 * @returns {Promise<{manifeste: Object, donnees: Object, travauxListe: string[]}>}
 *   - manifeste : le manifeste complet du codex externe
 *   - donnees : toutes les clés/valeurs de donnees.json (en mémoire)
 *   - travauxListe : liste des chemins de fichiers dans travaux/ (ex: "travaux/FT_abc123.pdf")
 */
async function lireCodexExterne(fichierZip) {
    if (typeof JSZip === 'undefined') {
        throw new Error('JSZip non disponible.');
    }

    // 1. Valider le ZIP
    var validation = await validerCodex(fichierZip);
    if (!validation.valide) {
        throw new Error('Codex invalide : ' + validation.erreurs.join(', '));
    }

    var zip = validation._zip;
    var manifeste = validation._manifeste;

    // 2. Extraire les données JSON en mémoire
    var jsonStr = await zip.file(NOM_DONNEES).async('string');
    // T2 : la fusion n'écrit pas le démo d'un codex d'avant G1, ni ses fichiers.
    var brut = JSON.parse(jsonStr);
    var partDuDemo = _partDuDemo(brut);
    var donnees = _sansLeDemo(brut, partDuDemo);

    // 3. Lister les fichiers travaux (sans les extraire)
    var travauxListe = [];
    zip.forEach(function(cheminRelatif) {
        if (cheminRelatif.startsWith(DOSSIER_TRAVAUX + '/') && !cheminRelatif.endsWith('/')) {
            var nom = cheminRelatif.slice(DOSSIER_TRAVAUX.length + 1);
            var point = nom.lastIndexOf('.');
            if (partDuDemo.ids[point > 0 ? nom.slice(0, point) : nom]) return;
            travauxListe.push(cheminRelatif);
        }
    });


    return {
        manifeste: manifeste,
        donnees: donnees,
        travauxListe: travauxListe,
        _zip: zip  // conservé pour extraction ultérieure des blobs lors de la fusion
    };
}

/* ===============================
   ÉTAT DU CLASSEUR
   =============================== */

/**
 * Retourne l'état courant du codex.
 * @returns {Object}
 */
function etatCodex() {
    return {
        actif: _etat.actif,
        nom: _etat.nom,
        derniereSauvegarde: _etat.derniereSauvegarde,
        modificationsNonSauvees: _etat.modificationsDepuis !== null,
        modificationsDepuis: _etat.modificationsDepuis,
        manifeste: _etat.manifeste ? Object.assign({}, _etat.manifeste) : null,
        handleFSAPI: !!_fileHandle      // true si ré-écriture directe possible (Chrome/Edge)
    };
}

/**
 * Marque qu'une modification a eu lieu depuis la dernière écriture du fichier.
 * Lot F (D4) : appelé à chaque « Enregistré » du témoin commun (événement
 * `donnees-enregistrees`, voir initialiserCodex), plus le renommage et la fusion.
 */
function marquerModification() {
    _compteurModifications++;
    if (!_etat.actif) return;
    if (!_etat.modificationsDepuis) {
        _etat.modificationsDepuis = new Date().toISOString();
        _sauvegarderEtat();
    }
    _mettreAJourIndicateur();
}

/**
 * Lot F (D4) : pose l'état « Ton codex est à jour », APRÈS l'écriture réussie du
 * fichier, et seulement là.
 * Une modification survenue pendant la génération n'est pas dans le fichier : le
 * codex reste alors « pas à jour ».
 * @param {{manifeste: Object, donnees: Object, compteurAuDebut: number}} resultat - rendu par genererCodex
 */
async function _marquerCodexAJour(resultat) {
    _etat.actif = true;
    _etat.nom = resultat.manifeste.nom;
    _etat.derniereSauvegarde = resultat.manifeste.dateDerniereModification;
    _etat.manifeste = resultat.manifeste;
    if (_compteurModifications === resultat.compteurAuDebut) {
        _etat.modificationsDepuis = null;
    } else if (!_etat.modificationsDepuis) {
        _etat.modificationsDepuis = new Date().toISOString();
    }
    _sauvegarderEtat();
    _mettreAJourIndicateur();
    // Lot I (#985, D8) : un codex à jour repousse le rappel. Posé ici, pas au clic.
    if (window.backupReminder && typeof window.backupReminder.reporterApresMiseAJourDuCodex === 'function') {
        window.backupReminder.reporterApresMiseAJourDuCodex();
    }
}

/**
 * Désactive le codex actif (retour au mode local seul).
 */
function fermerCodex() {
    _etat.actif = false;
    _etat.nom = '';
    _etat.derniereSauvegarde = null;
    _etat.modificationsDepuis = null;
    _etat.manifeste = null;
    _fileHandle = null;
    _sauvegarderEtat();
    _mettreAJourIndicateur();
}

/* ===============================
   SAUVEGARDE MULTI-PLATEFORME
   =============================== */

/**
 * Écrit un blob via un FileSystemFileHandle FSAPI existant.
 * @param {FileSystemFileHandle} handle
 * @param {Blob} blob
 * @returns {Promise<void>}
 */
async function _ecrireViaHandle(handle, blob) {
    // FSAPI atomicité : createWritable() écrit dans un fichier temporaire.
    // close() remplace l'original atomiquement. abort() annule sans corruption.
    // Si crash avant close(), l'ancien fichier est préservé (comportement Chrome).
    var writable = await handle.createWritable();
    try {
        await writable.write(blob);
        await writable.close();
    } catch (e) {
        // Écriture échouée → avorter proprement sans corrompre le fichier original
        try { await writable.abort(); } catch (_) { /* ignore abort error */ }
        throw e;
    }
}

/**
 * Sauvegarde le codex vers un emplacement choisi par l'utilisateur.
 * Détecte la meilleure stratégie selon le navigateur :
 * 1. showSaveFilePicker (Chrome/Edge — choix de destination natif)
 * 2. navigator.share (iPad Safari — "Enregistrer dans Fichiers")
 * 3. <a download> (fallback — dossier Téléchargements)
 *
 * Lot G (#988) : `options.sansRepli` (la mise à jour du codex) : un partage qui échoue,
 * AbortError comprise, rend `{ methode: 'echec' }` au lieu de glisser en silence vers le
 * téléchargement ; l'appelant le dit et propose lui-même « Télécharger à la place »
 * (`options.telechargementDirect`). Sans ces options (export sélectif), un partage qui
 * échoue glisse encore vers le téléchargement.
 * Chaque résultat nomme sa `strategie` ; un échec porte son `erreur`.
 *
 * @param {Blob} blob - Le blob ZIP du codex
 * @param {string} nomFichier - Le nom de fichier suggéré
 * @param {Object} [options]
 * @param {boolean} [options.forcerDialogue=false] - Force le dialogue même si un handle existe
 * @param {boolean} [options.sansAdoption=false] - #1012 : la destination choisie n'est pas tenue ensuite
 * @param {boolean} [options.sansRepli=false] - Un échec du partage est rendu, pas replié
 * @param {boolean} [options.telechargementDirect=false] - Stratégie 3 seule
 * @param {function(string): Promise<boolean>} [options.toucherFrais] - Lot J0 bis : appelée
 *   avant le partage (et, depuis #995, avant la fenêtre de choix de fichier) quand le toucher
 *   n'est plus actif ; rend true si l'usager en a donné un
 *   frais, false s'il renonce (rendu `annule`, avec `toucherRefuse`)
 * @param {function(boolean): void} [options.attentePartage] - Lot J0 ter : appelée, de façon
 *   synchrone, avec true juste avant `navigator.share`, puis avec false quand il se termine
 * @returns {Promise<{methode: string, strategie: string, erreur?: Error, toucherRefuse?: boolean}>}
 */
async function sauvegarderVersDestination(blob, nomFichier, options) {
    var forcerDialogue = options && options.forcerDialogue;
    var sansRepli = !!(options && options.sansRepli);
    var sansAdoption = !!(options && options.sansAdoption);
    if (options && options.telechargementDirect) return window.FichierSortant.telecharger(blob, nomFichier);

    // Stratégie 1a : Ré-écriture directe via handle FSAPI existant (pas de dialogue)
    if (_fileHandle && !forcerDialogue) {
        try {
            await _ecrireViaHandle(_fileHandle, blob);
            return { methode: 'fsapi', strategie: 'fichier tenu (FSAPI)' };
        } catch (e) {
            // Handle invalide (fichier déplacé, clé USB retirée, etc.)
            // Issue 3 assumée (15 oct. 2026) : la cause de ce premier échec ne parvient pas au message ;
            // le second échec, par la fenêtre de choix, porte la sienne (seule son annulation la perd).
            console.warn('📂 Handle FSAPI invalide, on redemande...', e.message);
            _fileHandle = null;
        }
    }

    // Stratégie 1b : File System Access API avec dialogue (Chrome/Edge sur Mac/PC)
    if (window.showSaveFilePicker) {
        // #995 : la fenêtre de choix exige aussi un toucher actif. Mesuré le 11 oct. 2026 sous
        // Chrome 154 : actif à 4,8 s, éteint à 5 s ; au-delà, SecurityError (« Must be handling a
        // user gesture to show a file picker ») et « Codex non mis à jour ». Même remède que le partage.
        var motifFenetre = options && typeof options.toucherFrais === 'function' ? _motifToucherFrais() : null;
        if (motifFenetre && !(await options.toucherFrais(motifFenetre))) {
            return { methode: 'annule', strategie: 'fenêtre de choix (FSAPI)', toucherRefuse: true };
        }
        try {
            var handle = await window.showSaveFilePicker({
                suggestedName: nomFichier,
                types: [{
                    description: 'Codex Luciole',
                    accept: { 'application/zip': ['.zip'] }
                }]
            });
            await _ecrireViaHandle(handle, blob);
            // Conserver le handle pour les sauvegardes suivantes — sauf `sansAdoption` (#1012) :
            // ce fichier-là n'est pas le codex de l'espace (une sélection, ou un codex écrit
            // sans toutes ses copies) ; le réécrire en place plus tard serait le défaut.
            if (!sansAdoption) _fileHandle = handle;
            return { methode: 'fsapi', strategie: 'fenêtre de choix (FSAPI)' };
        } catch (e) {
            // Ici, AbortError ne vient que de l'usager (« Annuler » de la fenêtre de choix) :
            // elle reste une annulation, comme l'aperçu refusé (banc du lot F, g).
            if (e.name === 'AbortError') {
                return { methode: 'annule', strategie: 'fenêtre de choix (FSAPI)', erreur: e };
            }
            console.warn('📂 FSAPI échoué, fallback...', e.message);
            if (sansRepli) return { methode: 'echec', strategie: 'fenêtre de choix (FSAPI)', erreur: e };
        }
    }

    // Stratégie 2 : Web Share API (iPad Safari)
    if (_peutPartagerFichier(blob, nomFichier)) {
        // Lot J0 bis (#988) : le partage exige un toucher encore actif. Expiré (préparation
        // longue), on en demande un frais au lieu d'aller au refus.
        var motifToucher = options && typeof options.toucherFrais === 'function' ? _motifToucherFrais() : null;
        if (motifToucher && !(await options.toucherFrais(motifToucher))) {
            return { methode: 'annule', strategie: 'partage (Enregistrer dans Fichiers)', toucherRefuse: true };
        }
        var attentePartage = options && typeof options.attentePartage === 'function' ? options.attentePartage : null;
        try {
            var fichier = new File([blob], nomFichier, { type: 'application/zip' });
            // Lot J0 ter (#988) : le message d'attente se pose de façon SYNCHRONE, juste avant
            // l'appel. Rien d'asynchrone (ni await, ni minuterie) entre le toucher et le partage.
            if (attentePartage) attentePartage(true);
            // 1er déc. 2026 (vécu par Grégoire sur l'iPad) : `files` SEUL. Un `title` (ou un `text`) est enregistré
            // par iPadOS comme un second élément, « texte.txt » de 16 octets, à côté du ZIP.
            await navigator.share({ files: [fichier] });
            return { methode: 'share', strategie: 'partage (Enregistrer dans Fichiers)' };
        } catch (e) {
            // #988 : sur l'iPad, AbortError vient de l'usager qui ferme la feuille OU d'un
            // refus du système ; on ne peut pas les distinguer. Avec `sansRepli`, c'est un
            // échec dit, jamais une sortie muette.
            console.warn('[Codex] Partage du fichier échoué : ' + e.name + ' – ' + e.message);
            if (sansRepli) return { methode: 'echec', strategie: 'partage (Enregistrer dans Fichiers)', erreur: e };
            if (e.name === 'AbortError') {
                return { methode: 'annule', strategie: 'partage (Enregistrer dans Fichiers)', erreur: e };
            }
        } finally {
            // Réussite, échec ou feuille refermée : le message d'attente s'en va.
            if (attentePartage) attentePartage(false);
        }
    }

    // Stratégie 3 : Téléchargement classique (fallback universel). Rend `download` : il est
    // LANCÉ ; l'application ne peut pas savoir s'il s'est terminé (js/fichier-sortant.js).
    return window.FichierSortant.telecharger(blob, nomFichier);
}

/**
 * Parcours 6 (9 nov. 2026) : le chemin que prendra la PROCHAINE écriture de « Mettre à jour le
 * codex », lu avant qu'elle parte, dans l'ordre de `sauvegarderVersDestination` ci-dessus. Le
 * parcours « Mettre tes données à l'abri » choisit sa phrase avec lui : sa bulle doit être lue
 * avant qu'une fenêtre du système s'ouvre. Il dit le premier essai ; un échec peut ensuite
 * mener ailleurs (un fichier tenu devenu invalide, une fenêtre de choix qui échoue).
 * @param {boolean} copiesManquent - #1012 : l'application demande alors toujours où écrire
 * @returns {'tenu'|'fenetre'|'partage'|'telechargement'}
 */
function cheminDeLaProchaineEcriture(copiesManquent) {
    if (_fileHandle && !copiesManquent) return 'tenu';
    if (window.showSaveFilePicker) return 'fenetre';
    if (_partageraUnCodex()) return 'partage';
    return 'telechargement';
}

/** Sans fenêtre de choix : le navigateur offre-t-il le partage d'un codex (stratégie 2 ci-dessus) ? */
function _partageraUnCodex() {
    return _peutPartagerFichier(new Blob([], { type: 'application/zip' }), 'codex' + EXTENSION_CODEX);
}

/**
 * Lot J0 bis (#988) : faut-il un toucher frais avant `navigator.share` ? WebKit refuse le
 * partage (NotAllowedError) quand l'activation du dernier toucher a expiré : environ 5 s,
 * mesuré le 30 sept. 2026 sous WebKit 26.4 (actif à 4,5 s, éteint à 5,5 s), et vécu sur
 * l'iPad le même jour (préparation de 8 s, codex de 1,3 Go). `navigator.userActivation.isActive`
 * lit cette même activation. API absente (Safari d'avant 16.4) : on ne sait pas, on demande.
 * @returns {string|null} le motif de la demande, ou null si le toucher est encore actif
 */
function _motifToucherFrais() {
    var activation = navigator.userActivation;
    if (!activation) return 'activation illisible';
    return activation.isActive === true ? null : 'toucher expiré';
}

/**
 * Ouvre un dialogue de sélection de fichier pour choisir un codex.
 * @returns {Promise<File|null>} Le fichier sélectionné ou null si annulé
 */
function ouvrirDialogueFichier() {
    return new Promise((resolve) => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.zip';
        input.style.display = 'none';
        input.addEventListener('change', () => {
            const fichier = input.files[0] || null;
            document.body.removeChild(input);
            resolve(fichier);
        });
        // Gérer l'annulation (le change ne se déclenche pas)
        input.addEventListener('cancel', () => {
            document.body.removeChild(input);
            resolve(null);
        });
        document.body.appendChild(input);
        input.click();
    });
}

/* ===============================
   YIELD — CÉDER LE THREAD POUR LE RENDU
   =============================== */

/**
 * Cède le thread principal au navigateur pour qu'il puisse peindre.
 * Utilise requestAnimationFrame + setTimeout pour garantir un cycle de rendu.
 */
function _yield() {
    return new Promise(function(resolve) {
        requestAnimationFrame(function() {
            setTimeout(resolve, 0);
        });
    });
}

/* ===============================
   OVERLAY DE PROGRESSION — délégué à window.afficherProgression (#229)
   =============================== */

var _afficherProgression = window.afficherProgression;
var _majProgression = window.majProgression;
var _masquerProgression = window.masquerProgression;

/**
 * Cours référencés par les données d'un trimestre (productions, évaluations,
 * groupes-cours). Sert de signature du MODÈLE de données (#335 Lot A).
 * @returns {string[]} coursId uniques
 */
function _coursReferences(productions, evaluations, groupesCours) {
    var set = {};
    (Array.isArray(productions) ? productions : []).forEach(function(x) { if (x && x.coursId) set[x.coursId] = true; });
    (Array.isArray(evaluations) ? evaluations : []).forEach(function(x) { if (x && x.coursId) set[x.coursId] = true; });
    (Array.isArray(groupesCours) ? groupesCours : []).forEach(function(x) { if (x && x.coursId) set[x.coursId] = true; });
    return Object.keys(set);
}

/**
 * Détecte un codex externe porteur d'un modèle de données DIVERGENT
 * (probablement antérieur) de l'espace courant — #335 Lot A, décisions
 * Grégoire 11 juin 2026 (D2 : marqueur = coursId référencés ; D3 : garde
 * bloquante avec choix, posée par l'appelant).
 *
 * Marqueur : pour chaque trimestre présent des DEUX côtés avec des données,
 * si l'ensemble des coursId référencés par l'externe est totalement DISJOINT
 * de celui de l'espace courant, les deux états ne parlent pas du même modèle
 * (cas réels I1/I3 : codex pré-chantier-D sur COURS1766455789356 vs espace
 * consolidé sur h2026-…). Un chevauchement même partiel = même lignée → pas
 * d'alerte (un backup plus ancien du MÊME modèle reste importable sans bruit).
 *
 * @param {Object} donneesExternes - dataset du codex externe
 * @param {Object|null} manifesteExterne - pour dater l'alerte (appoint)
 * @returns {null|{suspects: Array, dateExterne: string|null}}
 */
function _detecterModeleAnterieur(donneesExternes, manifesteExterne) {
    var tids = {};
    Object.keys(donneesExternes).forEach(function(k) {
        var m = k.match(/^(.+)_(productions|evaluationsSauvegardees|groupesCours)$/);
        if (m && !m[1].startsWith('_')) tids[m[1]] = true;
    });
    var suspects = [];
    Object.keys(tids).forEach(function(tid) {
        var locaux = _coursReferences(
            db.getSync(tid + '_productions', null),
            db.getSync(tid + '_evaluationsSauvegardees', null),
            db.getSync(tid + '_groupesCours', null)
        );
        if (locaux.length === 0) return;   // rien à protéger localement
        var externes = _coursReferences(
            donneesExternes[tid + '_productions'],
            donneesExternes[tid + '_evaluationsSauvegardees'],
            donneesExternes[tid + '_groupesCours']
        );
        if (externes.length === 0) return;
        var commun = externes.some(function(c) { return locaux.indexOf(c) !== -1; });
        if (!commun) suspects.push({ trimestre: tid, locaux: locaux, externes: externes });
    });
    if (suspects.length === 0) return null;
    return {
        suspects: suspects,
        dateExterne: (manifesteExterne && manifesteExterne.dateDerniereModification) || null
    };
}

var TITRE_MODELE_ANTERIEUR = 'Ce fichier ne parle pas des mêmes cours';
var SESSIONS_EN_MOTS = { a: 'Automne', h: 'Hiver', e: 'Été' };

/**
 * #1314 — les noms que la garde montre à la place des identifiants : chaque cours par son sigle,
 * sinon son titre ; chaque trimestre par son nom. Lus dans les cours et les trimestres du fichier
 * ET de l'espace (le fichier d'abord : c'est lui qu'on ne connaît pas). Un service n'a pas de
 * sigle, son nom en tient lieu (cadrage « Rencontres »).
 * @param {Object} donneesExternes - les données du fichier
 * @returns {{cours: Object<string, string>, trimestres: Object<string, string>}}
 */
function _nomsPourLaGarde(donneesExternes) {
    var noms = { cours: {}, trimestres: {} };
    var ext = donneesExternes || {};
    function ranger(liste, sorte, nommer) {
        (Array.isArray(liste) ? liste : []).forEach(function(x) {
            if (!x || !x.id || noms[sorte][x.id]) return;
            var nom = nommer(x);
            if (nom) noms[sorte][x.id] = String(nom).trim();
        });
    }
    function nomDuCours(c) { return c.codeCours || c.code || c.sigle || c.nomCours || c.titre || ''; }
    function nomDuTrimestre(t) { return t.nom || ''; }
    [ext.cours, ext.listeCours, db.getSync('cours', null), db.getSync('listeCours', null)]
        .forEach(function(liste) { ranger(liste, 'cours', nomDuCours); });
    [ext.trimestres, db.getSync('trimestres', null)]
        .forEach(function(liste) { ranger(liste, 'trimestres', nomDuTrimestre); });
    return noms;
}

/** #1314 — « Automne 2026 » : le nom du trimestre, sinon celui que dit sa clé (`a2026`) ; jamais la clé. */
function _trimestreEnMots(tid, noms) {
    if (noms && noms.trimestres && noms.trimestres[tid]) return noms.trimestres[tid];
    var m = /^([aeh])(\d{4})$/.exec(String(tid));
    return m ? SESSIONS_EN_MOTS[m[1]] + ' ' + m[2] : '';
}

/**
 * #1314 — une liste de cours en mots : trois au plus, puis « et N autres ». Un cours dont ni le
 * fichier ni l'espace ne disent le sigle ou le titre est compté, jamais montré par son identifiant.
 */
function _coursEnMots(ids, noms) {
    var nommes = [];
    var sansNom = 0;
    ids.forEach(function(id) {
        var nom = noms && noms.cours ? noms.cours[id] : '';
        if (!nom) { sansNom++; return; }
        if (nommes.indexOf(nom) === -1) nommes.push(nom);
    });
    if (sansNom > 0) nommes.push(sansNom === 1 ? 'un cours sans nom' : sansNom + ' cours sans nom');
    if (nommes.length <= 3) return nommes.join(', ');
    var reste = nommes.length - 3;
    return nommes.slice(0, 3).join(', ') + ' et ' + reste + (reste === 1 ? ' autre' : ' autres');
}

/** #1314 — « 18 décembre 2026 » ; '' quand la date du fichier manque ou ne se lit pas. */
function _dateEnToutesLettres(iso) {
    var d = iso ? new Date(iso) : null;
    if (!d || isNaN(d.getTime())) return '';
    return window.dateEnLettres(d, { day: 'numeric', month: 'long', year: 'numeric' });
}

/* ===============================
   CODEX PLUS RÉCENT QUE L'APPLICATION (hors ligne, lot 1 ; 21 déc. 2026)
   =============================== */

/**
 * Vrai quand `version` est un numéro lisible : des nombres séparés par des points
 * (« 1.282.0 »). `'inconnue'`, un texte libre, une valeur absente : faux.
 */
function _versionLisible(version) {
    return typeof version === 'string' && /^\d+(\.\d+)*$/.test(version);
}

/**
 * Le codex vient-il d'une version de l'application plus récente que celle qui l'ouvre ?
 * Au patch près (décision de Grégoire, 20 déc. 2026) : 1.281.2 est plus récent que 1.281.1.
 * La comparaison est celle du bandeau de mise à jour (`versionPlusRecente`, js/init-inline.js) ;
 * elle n'est pas recopiée ici. Une version absente ou illisible, d'un côté ou de l'autre, répond
 * « non » : on n'avertit jamais sur un numéro qu'on ne sait pas lire.
 */
function _codexPlusRecentQueLApp(versionCodex, versionApp) {
    if (!_versionLisible(versionCodex) || !_versionLisible(versionApp)) return false;
    if (typeof versionPlusRecente !== 'function') return false;
    return versionPlusRecente(versionCodex, versionApp);
}

/**
 * #1118 (1.288, lot A) — la première version où RàI et SOLO sont éteints au départ. Un codex écrit avant elle
 * vient d'une installation où une préférence ABSENTE se lisait allumée.
 * ⚠ Si ce lot sort sous un autre numéro, cette constante le suit.
 */
const VERSION_DES_DEFAUTS_ETEINTS = '1.288.0';

/** Le codex vient-il d'une version d'avant les défauts éteints ? Une version absente ou illisible : oui. */
function _codexDAvantLesDefautsEteints(manifeste) {
    var versionCodex = manifeste && manifeste.appVersion;
    if (!_versionLisible(versionCodex)) return true;
    return typeof versionPlusRecente === 'function' && versionPlusRecente(VERSION_DES_DEFAUTS_ETEINTS, versionCodex);
}

/**
 * #1118 — à l'OUVERTURE d'un codex d'avant la 1.288 qui porte un trimestre réel : `true` pour RàI et SOLO quand
 * les préférences du fichier ne portent pas la clé (même règle que `migrerDefautsEteints1118`, js/preferences.js ;
 * une clé présente, même `false`, n'est jamais touchée). Le drapeau de la migration n'est pas consulté : il voyage
 * avec les codex et ne doit pas empêcher ce cas. Un fichier sans préférences du tout laisse celles d'ici en
 * place (l'ouverture n'écrit que les clés du fichier) : ce sont elles qu'on complète. Modifie `donnees`, que
 * l'ouverture écrit ensuite.
 * @returns {string[]} les clés posées
 */
function _garderRaiEtSoloDUnCodexDAvant(donnees, manifeste, prefsDIci) {
    if (!_codexDAvantLesDefautsEteints(manifeste)) return [];
    if (typeof window.aUnTrimestreReel !== 'function' || typeof window.garderAllumeCeQuiLEtait !== 'function') return [];
    if (!window.aUnTrimestreReel(donnees.trimestres)) return [];
    var prefs = Object.assign({}, _estObjetSimple(donnees.preferencesUtilisateur)
        ? donnees.preferencesUtilisateur
        : (_estObjetSimple(prefsDIci) ? prefsDIci : {}));
    var posees = window.garderAllumeCeQuiLEtait(prefs);
    if (posees.length > 0) donnees.preferencesUtilisateur = prefs;
    return posees;
}

/**
 * #1118 — à la FUSION, RàI et SOLO restent ceux d'ici (décision de Grégoire, 19 oct. 2026), même quand les
 * préférences de l'autre codex sont prises en entier : la clé d'ici est gardée, et une clé absente ici le reste.
 * @param {*} valeur - ce que la fusion s'apprête à écrire dans `preferencesUtilisateur` (`undefined` : rien)
 * @param {*} lue - les préférences d'ici
 */
function _raiEtSoloRestentCeuxDIci(valeur, lue) {
    if (!_estObjetSimple(valeur)) return valeur;
    var ici = _estObjetSimple(lue) ? lue : {};
    var res = Object.assign({}, valeur);
    ['activerRai', 'afficherDescriptionsSOLO'].forEach(function(c) {
        if (_a(ici, c)) res[c] = ici[c]; else delete res[c];
    });
    return res;
}

const TITRE_VERSION_PLUS_RECENTE = 'Ce codex vient d\'une version plus récente';

/**
 * Les mots de la question posée devant un codex plus récent que l'application (décision de
 * Grégoire, 20 déc. 2026 : avertir sans refuser, un refus laisserait la personne sans ses
 * données sur un appareil hors ligne). `geste` : 'ouvrir' ou 'fusionner'.
 */
function _fenetreVersionPlusRecente(versionCodex, versionApp, geste) {
    var fusion = geste === 'fusionner';
    return {
        titre: TITRE_VERSION_PLUS_RECENTE,
        message: 'Ce codex a été fait avec Luciole ' + versionCodex + '. Tu utilises Luciole ' + versionApp + '.\n\n' +
            'Une version plus ancienne peut mal lire ce qu\'une version plus récente a ajouté. ' +
            'Mets Luciole à jour avant ' + (fusion ? 'de fusionner' : 'd\'ouvrir') + ' ce codex, si tu le peux.\n\n' +
            '« Annuler » ne touche à rien.',
        texteConfirmer: fusion ? 'Fusionner quand même' : 'Ouvrir quand même'
    };
}

/**
 * Pose la question si le codex lu est plus récent que l'application. Rend `false` quand la
 * personne annule ; `true` sinon (aucune question, ou « quand même »). N'écrit rien.
 * La fenêtre de progression, retirée le temps de la question, est remise après un « quand même ».
 */
async function _confirmerVersionPlusRecente(manifeste, geste, titreProgression, nomFichier) {
    var versionCodex = manifeste && manifeste.appVersion;
    var versionApp = _obtenirVersionApp();
    if (!_codexPlusRecentQueLApp(versionCodex, versionApp)) return true;
    _masquerProgression();
    var fenetre = _fenetreVersionPlusRecente(versionCodex, versionApp, geste);
    var accepte = !!(await uiDialogues.confirmerAction({
        titre: fenetre.titre,
        message: fenetre.message,
        texteConfirmer: fenetre.texteConfirmer,
        variante: 'danger',
        preformate: true
    }));
    if (accepte) _afficherProgression(titreProgression, nomFichier);
    return accepte;
}

/**
 * À l'ouverture : la question, et l'annulation dite comme celle de la garde de modèle antérieur
 * (`_ouvrirLeFichierChoisi` reconnaît « Import annulé » et l'annonce sans alarme).
 */
async function _questionDeVersionAvantDOuvrir(manifeste, fichierZip) {
    var nomFichier = fichierZip ? fichierZip.name : undefined;
    if (await _confirmerVersionPlusRecente(manifeste, 'ouvrir', 'Ouverture du codex', nomFichier)) return;
    throw new Error('Import annulé : ton espace de travail n\'a pas été modifié.');
}

/**
 * La fenêtre de la garde (#335 Lot A), dans les mots validés par Grégoire le 20 déc. 2026
 * (#1314) : ni identifiant de cours, ni clé de trimestre, ni rappel d'un incident. Fonction pure.
 * @param {{suspects: Array, dateExterne: string|null}} detection
 * @param {string} geste - 'remplacer' (ouverture) ou 'fusionner' (fusion)
 * @param {string} [nomFichier]
 * @param {{cours: Object, trimestres: Object}} [noms] - rendus par `_nomsPourLaGarde`
 * @returns {{titre: string, message: string, texteConfirmer: string}}
 */
function _fenetreModeleAnterieur(detection, geste, nomFichier, noms) {
    var date = _dateEnToutesLettres(detection.dateExterne);
    var fichier = nomFichier
        ? 'Fichier : « ' + nomFichier + ' »' + (date ? ', modifié le ' + date : '') + '.\n\n'
        : (date ? 'Fichier modifié le ' + date + '.\n\n' : '');
    var lignes = detection.suspects.map(function(sus) {
        var trimestre = _trimestreEnMots(sus.trimestre, noms);
        return (trimestre ? 'Pour ' + trimestre + ', ce' : 'Ce') + ' fichier porte ' + _coursEnMots(sus.externes, noms) +
            ' ; ton espace porte ' + _coursEnMots(sus.locaux, noms) + '.';
    }).join('\n');
    var fusion = geste === 'fusionner';
    return {
        titre: TITRE_MODELE_ANTERIEUR,
        message: fichier + lignes + ' Aucun cours n\'est commun aux deux.\n\n' +
            'Ce fichier vient peut-être d\'un autre appareil ou d\'une ancienne sauvegarde. ' +
            (fusion
                ? '« Fusionner » réunira deux espaces qui ne parlent pas des mêmes cours.'
                : '« Remplacer » met son contenu à la place de ton espace : ce que ton espace porte et que le fichier n\'a pas sera retiré.') +
            '\n\n« Annuler » ne touche à rien.',
        texteConfirmer: fusion ? 'Fusionner' : 'Remplacer'
    };
}

/*
 * 1.318.1, C3 (31 déc. 2026) — le même cours créé SÉPARÉMENT sur deux appareils. Chaque appareil a donné son propre
 * identifiant au cours, au groupe et aux productions : la fusion gardait deux cours « Philosophie », deux groupes 1,
 * et la note d'un élève tombait dans un groupe où il n'est pas. La garde le voit ; quand un cours porte le même sigle
 * et le même nom des deux côtés, elle propose de les RELIER. Rien n'est relié sans la réponse de la personne.
 */

/** Un texte pour comparer deux noms : sans accents, sans majuscules, espaces réduits. */
function _nomAComparer(texte) {
    return String(texte === null || texte === undefined ? '' : texte).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .toLowerCase().replace(/\s+/g, ' ').trim();
}

/** Pose dans `ids` l'identifiant de là-bas vers celui d'ici, quand UN SEUL élément de chaque côté porte la même signature. */
function _apparierLesSeuls(ids, ici, labas, signer) {
    function parSignature(liste) {
        var par = new Map();
        (Array.isArray(liste) ? liste : []).forEach(function(x) {
            var s = _aUnId(x) ? signer(x) : '';
            if (s) par.set(s, (par.get(s) || []).concat([x]));
        });
        return par;
    }
    var dIci = parSignature(ici);
    parSignature(labas).forEach(function(eux, s) {
        var nous = dIci.get(s) || [];
        if (eux.length === 1 && nous.length === 1 && eux[0].id !== nous[0].id) ids.set(String(eux[0].id), String(nous[0].id));
    });
}

/**
 * Ce qui se relierait entre l'espace et l'autre codex (fonction pure) : les cours des trimestres suspects qui portent
 * le même sigle et le même nom, puis leurs groupes de même numéro, leurs productions de même titre et de même type,
 * et l'évaluation unique d'un même élève pour une même production. Un nom porté deux fois du même côté ne relie rien.
 * @returns {null|{ids: Map<string, string>, cours: string[], trimestres: string[]}} null si aucun cours ne se relie
 */
function _aRelier(local, externe, suspects) {
    var ids = new Map();
    var parmi = function(liste, permis) { return (Array.isArray(liste) ? liste : []).filter(function(c) { return c && permis[c.id]; }); };
    var permisIci = {}, permisLabas = {};
    suspects.forEach(function(sus) {
        sus.locaux.forEach(function(id) { permisIci[id] = true; });
        sus.externes.forEach(function(id) { permisLabas[id] = true; });
    });
    _apparierLesSeuls(ids, parmi(local.cours, permisIci), parmi(externe.cours, permisLabas), function(c) {
        var nom = _nomAComparer(c.nomCours), sigle = _nomAComparer(c.codeCours);
        return nom || sigle ? sigle + '|' + nom : '';
    });
    if (ids.size === 0) return null;
    var dici = Array.from(ids.values());
    var leCours = function(x) { return ids.get(String(x.coursId)) || (dici.indexOf(String(x.coursId)) !== -1 ? String(x.coursId) : ''); };
    suspects.forEach(function(sus) {
        var liste = function(source, nom) { return source[sus.trimestre + '_' + nom]; };
        _apparierLesSeuls(ids, liste(local, 'groupesCours'), liste(externe, 'groupesCours'), function(g) {
            return leCours(g) && g.groupeNum ? leCours(g) + '|' + String(g.groupeNum).replace(/^0+(?=.)/, '') : '';
        });
        _apparierLesSeuls(ids, liste(local, 'productions'), liste(externe, 'productions'), function(p) {
            var titre = _nomAComparer(p.titre);
            return leCours(p) && titre ? leCours(p) + '|' + (p.type || '') + '|' + titre : '';
        });
        _apparierLesSeuls(ids, liste(local, 'evaluationsSauvegardees'), liste(externe, 'evaluationsSauvegardees'), function(e) {
            return leCours(e) && e.etudiantDA && e.productionId
                ? e.etudiantDA + '|' + (ids.get(String(e.productionId)) || e.productionId) : '';
        });
    });
    return {
        ids: ids,
        cours: local.cours.filter(function(c) { return c && dici.indexOf(String(c.id)) !== -1; })
            .map(function(c) { return c.nomCours || c.codeCours; }),
        trimestres: suspects.map(function(sus) { return sus.trimestre; })
    };
}

/** Les données de l'autre codex avec les identifiants d'ici, dans les valeurs comme dans les clés qui les portent. */
function _avecLesIdsDIci(donnees, ids) {
    var motifs = Array.from(ids.keys()).sort(function(a, b) { return b.length - a.length; })
        .map(function(id) { return id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); });
    var motif = new RegExp('(^|[^A-Za-z0-9])(' + motifs.join('|') + ')(?![A-Za-z0-9])', 'g');
    return JSON.parse(JSON.stringify(donnees).replace(motif, function(tout, avant, id) { return avant + ids.get(id); }));
}

/** La question posée quand des cours du même nom peuvent être reliés. */
function _fenetreDesCoursARelier(liens, nomFichier, noms) {
    var pluriel = liens.cours.length > 1;
    var trimestre = _trimestreEnMots(liens.trimestres[0], noms);
    return {
        titre: pluriel ? 'Les mêmes cours, créés sur deux appareils ?' : 'Le même cours, créé sur deux appareils ?',
        message: (nomFichier ? 'Fichier : « ' + nomFichier + ' ».\n\n' : '') +
            (trimestre && liens.trimestres.length === 1 ? 'Pour ' + trimestre + ', ce' : 'Ce') + ' fichier et ton espace ont chacun ' +
            liens.cours.map(function(c) { return '«\u00a0' + c + '\u00a0»'; }).join(', ') + ', créé' + (pluriel ? 's' : '') + ' séparément.\n\n' +
            '« Relier » en fait ' + (pluriel ? 'les mêmes cours' : 'un seul cours') + ' : les groupes de même numéro et les productions de même titre sont reliés aussi. ' +
            'Ce qui diffère te sera montré avant la fusion.\n\n« Annuler » ne touche à rien.',
        texteConfirmer: 'Relier'
    };
}

/**
 * La garde du modèle antérieur, à la fusion (#335, lot A) : pose la question qui convient et, si les cours sont reliés,
 * met les identifiants d'ici dans `externe.donnees`.
 * @returns {Promise<boolean>} false si la personne annule
 */
async function _passerLaGardeALaFusion(externe, local, nomFichier) {
    var detection = _detecterModeleAnterieur(externe.donnees, externe.manifeste || null);
    if (!detection) return true;
    _masquerProgression();
    var noms = _nomsPourLaGarde(externe.donnees);
    var liens = _aRelier(local, externe.donnees, detection.suspects);
    var fenetre = liens ? _fenetreDesCoursARelier(liens, nomFichier, noms) : _fenetreModeleAnterieur(detection, 'fusionner', nomFichier, noms);
    if (!(await uiDialogues.confirmerAction({
        titre: fenetre.titre,
        message: fenetre.message,
        texteConfirmer: fenetre.texteConfirmer,
        variante: liens ? 'primaire' : 'danger',
        preformate: true
    }))) return false;
    if (liens) externe.donnees = _avecLesIdsDIci(externe.donnees, liens.ids);
    return true;
}

/** Les clés témoins présentes dans un jeu de données : `trimestres` et, par trimestre, le cœur du modèle. */
function _clesTemoins(donnees) {
    var suffixes = ['productions', 'evaluationsSauvegardees', 'groupesCours', 'groupeEtudiants'];
    return Object.keys(donnees).filter(function(k) {
        return k === 'trimestres' || suffixes.some(function(s) { return k.endsWith('_' + s); });
    });
}

/** Les témoins tels qu'ils sont à l'appareil avant l'ouverture, en JSON : c'est à eux qu'on reconnaît une copie périmée. */
async function _lireLesTemoinsDAvant(donnees) {
    var avant = {};
    var cles = _clesTemoins(donnees);
    for (var i = 0; i < cles.length; i++) avant[cles[i]] = JSON.stringify(await db.get(cles[i], null));
    return avant;
}

/** Une retentative ciblée sur les témoins que la relecture n'a pas confirmés. */
async function _reecrireLesTemoins(donnees, cles) {
    console.warn('[Codex] Persistance non confirmée pour : ' + cles.join(', ') + ' — retentative.');
    for (var i = 0; i < cles.length; i++) await db.set(cles[i], donnees[cles[i]]);
    await db.flush();
}

/**
 * Vérifie que les clés TÉMOINS du modèle relues depuis le stockage persistant
 * correspondent à ce qui vient d'être écrit (#335 Lot C, 11 juin 2026).
 *
 * Témoins = le cœur du modèle de données — les clés dont la résurrection d'une
 * version périmée a causé les incidents des 10-11 juin : productions,
 * évaluations, groupes-cours, étudiant·es (toutes namespacées) + `trimestres`.
 * Comparaison par JSON.stringify strict (pas de hachage : exactitude, zéro
 * dépendance). db.get lit IndexedDB en priorité — c'est précisément la couche
 * dont une copie périmée peut survivre à un import.
 *
 * @param {Object} donnees - dataset qui vient d'être écrit (état attendu)
 * @param {string[]} [cibles] - restreindre la vérification à ces clés
 * @param {Object} [avant] - les témoins d'avant l'ouverture (JSON) ; une valeur présente, différente du fichier ET
 *        différente d'avant vient de la mise à niveau : ce n'est pas un écart
 * @returns {Promise<string[]>} clés dont la relecture ne correspond pas
 */
async function _verifierEcritureTemoins(donnees, cibles, avant) {
    var temoins = Array.isArray(cibles) ? cibles : _clesTemoins(donnees);
    var ecarts = [];
    for (var j = 0; j < temoins.length; j++) {
        var cleTemoin = temoins[j];
        if (!(cleTemoin in donnees)) continue;
        try {
            var relu = await db.get(cleTemoin, null);
            var texteRelu = JSON.stringify(relu);
            if (texteRelu === JSON.stringify(donnees[cleTemoin])) continue;
            if (avant && relu !== null && texteRelu !== avant[cleTemoin]) continue;
            ecarts.push(cleTemoin);
        } catch (e) {
            // Une lecture qui ÉCHOUE est un écart : on ne peut pas confirmer.
            console.warn('[Codex] Relecture impossible pour ' + cleTemoin + ' :', e.message || e);
            ecarts.push(cleTemoin);
        }
    }
    return ecarts;
}

/* ===============================
   PURGE DE L'ESPACE PRÉCÉDENT (#336 Lot D)
   =============================== */

// #1313 : jusqu'au 20 déc. 2026, le plan n'était qu'affiché en console, persisté sous cette clé
// pour survivre au rechargement, et exécuté à la main. Il s'exécute maintenant à l'ouverture ;
// la clé ne sert plus qu'à retirer ce qu'une ouverture d'avant a laissé.
var CLE_PLAN_PURGE_AVANT_1313 = '_codex_planPurge336';

/**
 * Planifie la purge de l'espace précédent après un import COMPLET (#336 Lot D).
 * Fonction PURE (ne lit ni le stockage ni le DOM) — testable en Vitest.
 *
 * Ouvrir un codex = REMPLACEMENT (ECOSYSTEME-DONNEES.md) : ce qui reste en
 * stockage sans figurer dans le codex importé est un résidu de l'espace
 * précédent. Périmètre volontairement restreint par IDENTITÉ (jamais par
 * flag — SKILL_integrite_globaux) :
 * - clés : seules les clés namespacées par trimestre (`h2026_…`) sont
 *   candidates. Les clés globales (trimestres, bibliothèques, préférences,
 *   `_codex_*`, espace démo `demo_…`) ne sont JAMAIS touchées.
 * - blobs : seuls les blobs du store fichiers non référencés par le codex
 *   importé — travaux actifs, corbeille ET modélisation, tous trimestres
 *   confondus (#614 S10 : les deux dernières familles manquaient).
 *
 * @param {Object} donnees - dataset du codex qui vient d'être écrit
 * @param {string[]} clesStockage - toutes les clés présentes en stockage (db.keys())
 * @param {string[]} blobIdsStockage - tous les ids du store fichiers (db.listBlobIds())
 * @param {Object<string, boolean>} [idsDuDemoInstalle] - les fichiers que le codex ne porte pas mais qu'une liste
 *   restée en place désigne encore ; jamais orphelins. T2 : ceux du démo installé. 1.322 : ceux des listes de
 *   fichiers globales que le fichier ne porte pas (`_listesDeFichiersQuiRestent`)
 * @returns {{clesOrphelines: string[], blobsOrphelins: string[]}}
 */
function _planifierPurgeEspace(donnees, clesStockage, blobIdsStockage, idsDuDemoInstalle) {
    // Clés du nouvel espace — même filtre que la phase d'écriture (les
    // entrées `_…` du dataset ne sont pas écrites, elles ne comptent pas).
    var clesNouvelEspace = {};
    Object.keys(donnees || {}).forEach(function(c) {
        if (c.charAt(0) !== '_') clesNouvelEspace[c] = true;
    });

    var clesOrphelines = (clesStockage || []).filter(function(c) {
        return typeof c === 'string' &&
            /^[a-z]\d{4}_/.test(c) &&      // identité : clé d'espace trimestre
            !clesNouvelEspace[c];
    });

    // #614 (S10) — tout ce qui REFERENCE un blob du store `fichiers`, pas
    // seulement les travaux actifs. La corbeille conserve le blob intact et
    // reste restaurable (`deplacerEnCorbeille`, travaux-stockage.js:965) ; la
    // modelisation stocke ses fichiers sous le meme id que ses metadonnees
    // (modelisation.js:276 et :290). Les omettre revenait a recenser des
    // blobs VIVANTS en « orphelins » : un enseignant qui suivait la console
    // apres ouverture d'un codex detruisait sa corbeille restaurable.
    var idsReferences = _idsReferencesParLesListes(donnees);
    var blobsOrphelins = (blobIdsStockage || []).filter(function(id) {
        return !idsReferences[id] && !(idsDuDemoInstalle && idsDuDemoInstalle[id]);
    });

    return { clesOrphelines: clesOrphelines, blobsOrphelins: blobsOrphelins };
}

/**
 * Les ids de fichier que désigne une liste de `donnees` (LISTES_DE_FICHIERS, tous trimestres et
 * démo confondus). Fonction pure, extraite de `_planifierPurgeEspace` le 22 déc. 2026 (#1077) :
 * la purge à l'ouverture d'un codex, la suppression d'un trimestre et la recherche des fichiers
 * restés (js/fichiers-restes.js) lisent la même règle. Elle est large exprès (toute clé dont le
 * nom CONTIENT celui d'une liste, sauvegardes de migration comprises) : un id de trop ici est
 * un fichier gardé, jamais un fichier perdu.
 * @returns {Object<string, boolean>}
 */
function _idsReferencesParLesListes(donnees) {
    var idsReferences = {};
    Object.keys(donnees || {}).forEach(function(c) {
        var referenceDesBlobs = LISTES_DE_FICHIERS.some(function(motif) {
            return c.indexOf(motif) !== -1;
        });
        if (!referenceDesBlobs) return;
        var liste = donnees[c];
        if (!Array.isArray(liste)) return;
        liste.forEach(function(f) { if (f && f.id) idsReferences[f.id] = true; });
    });
    return idsReferences;
}

/**
 * 1.322 — les listes de fichiers que l'ouverture d'un codex laisse en place : présentes en stockage, absentes du
 * fichier, et hors du périmètre de la purge des clés (`_planifierPurgeEspace` ne retire que les clés d'un
 * trimestre). Ce sont les listes globales (`imagesTableauxBibliotheque`, l'ancienne `fichiersModelisation` sans
 * préfixe) et celles de la démo. Puisque la clé reste, ses fichiers restent. Fonction pure.
 * @returns {string[]}
 */
function _listesDeFichiersQuiRestent(donnees, clesStockage) {
    var duFichier = donnees || {};
    return (clesStockage || []).filter(function(c) {
        return typeof c === 'string' &&
            !/^[a-z]\d{4}_/.test(c) &&                                  // une clé de trimestre absente du fichier part
            !Object.prototype.hasOwnProperty.call(duFichier, c) &&      // celle du fichier a remplacé celle d'ici
            _cleReferenceDesFichiers(c);
    });
}

/** 1.322 — les fichiers que désignent les listes restées en place (`_listesDeFichiersQuiRestent`), lues dans la base. */
async function _idsDesListesQuiRestent(donnees, clesStockage) {
    var listes = {};
    var cles = _listesDeFichiersQuiRestent(donnees, clesStockage);
    for (var i = 0; i < cles.length; i++) listes[cles[i]] = await db.get(cles[i], null);
    return _idsReferencesParLesListes(listes);
}

/** #1077 — une clé dont le nom contient celui d'une liste de fichiers (la règle large ci-dessus). */
function _cleReferenceDesFichiers(nomCle) {
    return typeof nomCle === 'string' && LISTES_DE_FICHIERS.some(function(motif) { return nomCle.indexOf(motif) !== -1; });
}

/**
 * Exécute un plan de purge (#336 Lot D) : supprime clés (localStorage + IDB
 * + memoryCache via db.remove) et blobs orphelins. Zéro-silence : chaque clé
 * supprimée est loggée, décompte final retourné.
 * @param {{clesOrphelines: string[], blobsOrphelins: string[]}} plan
 * @returns {Promise<{clesSupprimees: number, blobsSupprimes: number, echecs: string[]}>}
 */
async function _executerPurgeEspace(plan) {
    var bilan = { clesSupprimees: 0, blobsSupprimes: 0, echecs: [] };
    for (var i = 0; i < plan.clesOrphelines.length; i++) {
        var clePurge = plan.clesOrphelines[i];
        try {
            await db.remove(clePurge);
            bilan.clesSupprimees++;
            console.warn('[Codex] #336 purge : clé supprimée — ' + clePurge);
        } catch (e) {
            bilan.echecs.push(clePurge);
            console.error('[Codex] #336 purge : échec sur la clé ' + clePurge, e);
        }
    }
    for (var j = 0; j < plan.blobsOrphelins.length; j++) {
        var idBlob = plan.blobsOrphelins[j];
        try {
            await db.deleteBlob(idBlob);
            bilan.blobsSupprimes++;
        } catch (e2) {
            bilan.echecs.push(idBlob);
            console.error('[Codex] #336 purge : échec sur le blob ' + idBlob, e2);
        }
    }
    console.warn('[Codex] #336 purge terminée : ' + bilan.clesSupprimees + ' clé(s), ' +
        bilan.blobsSupprimes + ' blob(s) supprimé(s)' +
        (bilan.echecs.length ? ', ' + bilan.echecs.length + ' échec(s)' : '') + '.');
    return bilan;
}

/* ===============================
   FUSION COPIE PAR COPIE (#1182)
   =============================== */

/*
 * #1182 (29 oct. 2026) — la fusion réunit deux codex élément par élément, sans ancêtre.
 * L'ancienne comparait des clés entières à un ancêtre, le dernier codex écrit ou ouvert SUR
 * L'APPAREIL : entre deux appareils partis du même codex, il contient déjà les changements de
 * celui qui fusionne, qui se voyait « inchangé » ; la fusion prenait la liste de l'autre sans
 * annoncer de conflit, et les évaluations faites ici disparaissaient en silence.
 * Décision de Grégoire (29 oct., 14 h 36) : un élément présent d'un seul côté est gardé, la
 * fusion n'efface rien. Faire voyager les suppressions d'un appareil à l'autre est une suite
 * possible (#1182), non faite.
 *
 * Les familles de clés (_familleDeLaCle) :
 *   - l'appareil : les clés `_*` (internes, dont la marque des archives), REGLAGES_DE_L_APPAREIL
 *     et les drapeaux de migration — la valeur d'ici, sans question ; rien n'est importé ;
 *   - calculées (CLES_CALCULEES, DATA-OWNERSHIP « Indices ») : ni d'ici ni de l'autre, leur
 *     module les recalcule après la fusion (_recalculerApresFusion) ;
 *   - une vignette `thumbnail_<id>` suit sa copie ;
 *   - une liste d'objets à `id` : union par `id` ; un même `id` différent des deux côtés est
 *     le conflit de CET élément ;
 *   - une liste à règle d'écrivain (LISTES_PAR_CONTENU) : union par le contenu, puis la règle ;
 *   - le reste (objets, valeurs simples, autres listes) : absent d'un côté, gardé ; différent
 *     des deux côtés, montré.
 */

// Ce qui règle l'affichage de CET appareil (mesuré le 29 oct. sur les codex du Mac et de
// l'iPad) : vus, rappels, onglets, positions, les accès aux dossiers. #1183 (20 déc. 2026) : les réglages de la
// palette des tampons en sont sortis (REGLAGES_DE_LA_PALETTE) ; cette liste ne sert qu'à la fusion.
var REGLAGES_DE_L_APPAREIL = [
    'backupProchainRappel', 'bienvenue_vu', 'tutoriel_demo_vu', 'nouveautes-beta-93-vue',
    'monitorage-version-vue', 'monitorage-build-vu', 'monitorage-bandeau-vu', 'manifeste-masque',
    'profilOngletDeveloppementActif', 'profilSousOngletDeveloppement', 'etatsAccordeonsV2', 'biblio_active_tab', 'biblio-masquer-deja-present',
    'filtresListeEvaluations', 'preferenceTriEvaluations', 'dernieresSelectionsEvaluation',
    'etudiantEnCours', 'exportPDF_derniersReglages', 'rythmeColonnesT1',
    'travaux-fond-canvas', 'travaux-motif-canvas', 'travaux-palette-eval-droite-pos', 'travaux-palette-eval-gauche-pos',
    'planif-fond-canvas', 'planif-motif-canvas', 'planif-liens-contourner',
    'modeApplication', 'trimestreActif', 'groupeCoursActif', 'demo-chargees', 'demo-version-installee',
    'fsapi_persistance_handles',
    // La vue d'où un fichier d'avant l'accueil unique a été enregistré (10 nov. 2026) : lue seulement (accueil-demarches.js) ;
    // une fusion ne l'importe pas et ne la met pas en conflit.
    'vueDuFichier',
    // « Tes outils » (27 déc. 2026) : les cartes de l'accueil. À la fusion de deux codex, celles de l'appareil restent, sans
    // question ; à l'OUVERTURE d'un codex, elles arrivent avec lui (du Mac à l'iPad).
    'outilsAccueil',
    'demarchesAccueil',   // « Tes démarches » (29 déc. 2026) : même nature
    'vuesDesEcrans'   // la dernière vue choisie de chaque écran (30 déc. 2026) : même nature
];

/*
 * #1183 (20 déc. 2026) — la palette des tampons est UN TOUT à la fusion. Avant : ses réglages d'affichage restaient
 * à l'appareil, ses textes et ses retouches étaient deux données montrées chacune en entier ; prendre l'autre codex
 * pour les textes seuls laissait des tampons sans texte, et, mesuré le 20 déc., le texte et le dessin d'un tampon à
 * soi venu de l'autre codex se perdaient quel que soit le choix. Une seule rangée (CLE_DE_LA_PALETTE dans les choix)
 * emporte les huit clés ensemble. À l'OUVERTURE d'un codex rien ne change : `_estCleDeLaPalette` n'est lue que par
 * la fusion. Les définitions (`tamponsPersonnalises`, liste à `id`) restent fusionnées tampon par tampon.
 */
var REGLAGES_DE_LA_PALETTE = ['categoriesMasquees', 'elementsMasques', 'ordreCategories', 'couleursCategories',
    'raccourcisAnnotation', 'categoriesTamponsRepliees'];
// Par identifiant de tampon : la phrase, et la retouche (nom, dessin).
var DONNEES_DE_LA_PALETTE = ['retroactionsObservations', 'personnalisationObservations'];
var CLE_DE_LA_PALETTE = 'paletteDeTampons';
// Ce par quoi deux palettes diffèrent, en mots d'utilisateur (une même expression pour deux clés n'est dite qu'une fois).
var MOTS_DE_LA_PALETTE = {
    categoriesMasquees: 'les tampons montrés', elementsMasques: 'les tampons montrés',
    ordreCategories: 'l\'ordre des catégories', couleursCategories: 'les couleurs',
    raccourcisAnnotation: 'les raccourcis', categoriesTamponsRepliees: 'les catégories repliées',
    retroactionsObservations: 'les textes', personnalisationObservations: 'les noms et les dessins retouchés'
};

function _estCleDeLaPalette(nomCle) {
    return REGLAGES_DE_LA_PALETTE.indexOf(nomCle) !== -1 || DONNEES_DE_LA_PALETTE.indexOf(nomCle) !== -1;
}

/** Rien de réglé : absente, null, liste ou objet vide (l'application remet une clé de palette à null pour dire « le défaut »). */
function _estVide(v) {
    return v === null || v === undefined || (typeof v === 'object' && Object.keys(v).length === 0);
}

/** Les identifiants des tampons à soi d'un codex (`tamponsPersonnalises`). */
function _idsDesTamponsASoi(donnees, ids) {
    (Array.isArray(donnees.tamponsPersonnalises) ? donnees.tamponsPersonnalises : []).forEach(function(t) {
        if (_aUnId(t)) ids[t.id] = true;
    });
    return ids;
}

/**
 * #1183 — une clé de la palette après la fusion (fonction pure). Le côté retenu donne la valeur ; pour un tampon À SOI
 * que ce côté ne connaît pas, la phrase et la retouche de l'autre côté sont gardées : la fusion n'efface rien. Un
 * tampon fourni suit le côté retenu (son entrée absente veut dire « le défaut »).
 * @param {*} retenue - la valeur du côté retenu
 * @param {*} autre - la valeur de l'autre côté
 * @param {Object<string, boolean>} aSoi - les tampons à soi des deux codex
 */
function _valeurDeLaPalette(nomCle, retenue, autre, aSoi) {
    if (DONNEES_DE_LA_PALETTE.indexOf(nomCle) === -1) return _estVide(retenue) ? null : retenue;
    var base = _estObjetSimple(retenue) ? retenue : {};
    var complete = null;
    if (_estObjetSimple(autre)) {
        Object.keys(autre).forEach(function(id) {
            if (!aSoi[id] || _a(base, id)) return;
            complete = complete || Object.assign({}, base);
            complete[id] = autre[id];
        });
    }
    var valeur = complete || base;
    return Object.keys(valeur).length === 0 ? null : valeur;
}

/**
 * #1183 — ce que la fusion ferait de la palette (fonction pure).
 * @returns {{question: boolean, sens: 'local'|'externe', aSoi: Object, differe: string[], identiques: number,
 *   aEcrire: {local: string[], externe: string[]}}}
 *   `question` : les deux côtés ont réglé une palette et le choix change le résultat (une rangée) ; sinon `sens`
 *   dit d'où elle vient sans question (un côté n'a rien réglé : l'autre est gardé, ou vient). `differe` : les clés
 *   par lesquelles les deux résultats diffèrent. `aEcrire` : par côté retenu, les clés dont la valeur change ici.
 */
function _analyserLaPalette(local, externe) {
    var aSoi = _idsDesTamponsASoi(externe, _idsDesTamponsASoi(local, {}));
    var cles = REGLAGES_DE_LA_PALETTE.concat(DONNEES_DE_LA_PALETTE);
    var siIci = {}, siLabas = {};
    cles.forEach(function(c) {
        siIci[c] = _jsonStable(_valeurDeLaPalette(c, local[c], externe[c], aSoi));
        siLabas[c] = _jsonStable(_valeurDeLaPalette(c, externe[c], local[c], aSoi));
    });
    var differe = cles.filter(function(c) { return siIci[c] !== siLabas[c]; });
    var change = function(resultat) {
        return cles.filter(function(c) { return resultat[c] !== _jsonStable(_estVide(local[c]) ? null : local[c]); });
    };
    var rienIci = cles.every(function(c) { return _estVide(local[c]); });
    var rienLabas = cles.every(function(c) { return _estVide(externe[c]); });
    return {
        question: differe.length > 0 && !rienIci && !rienLabas,
        sens: (rienIci && !rienLabas) ? 'externe' : 'local',
        aSoi: aSoi, differe: differe,
        identiques: cles.filter(function(c) { return (c in local || c in externe) && differe.indexOf(c) === -1; }).length,
        aEcrire: { local: change(siIci), externe: change(siLabas) }
    };
}

/** #1183 — écrit dans `res` ce que la fusion ferait de la palette ; sa rangée, si elle pose une question. */
function _poserLaPalette(res, local, externe) {
    res.palette = _analyserLaPalette(local, externe);
    res.identiques += res.palette.identiques;
    if (res.palette.question) res.conflits.push({ cle: CLE_DE_LA_PALETTE });
}

/** #1183 — le côté dont la palette est retenue : le choix de la rangée, sinon le sens sans question. */
function _coteDeLaPalette(analyse, choix) {
    return analyse.palette.question ? (choix[CLE_DE_LA_PALETTE] === 'externe' ? 'externe' : 'local') : analyse.palette.sens;
}


/*
 * 1.290, lot B (23 déc. 2026) — les dossiers d'aide se réunissent DOSSIER PAR DOSSIER. Avant : `dossiersService` est un
 * objet, la fusion le traitait d'un bloc (« ici » ou « l'autre »), et le dossier ajouté sur l'autre appareil se perdait.
 * Le calcul appartient au seul écrivain de la clé (`DossiersService.fusionner`, fonction pure) ; ici, comme pour la
 * palette (#1183) : ce qu'il apporte, une rangée par dossier qui diffère, et l'écriture recalculée sur la valeur LUE.
 * La clé de démonstration (`demo_dossiersService`) reste hors de la fusion, comme toute clé du démo.
 */
var CLE_DES_DOSSIERS = 'dossiersService';

/** Ce que l'écrivain de la clé ferait des deux stocks ; null s'il n'est pas chargé (la clé suit alors la règle générale). */
function _fusionDesDossiers(ici, autre, choix) {
    var DS = window.DossiersService;
    return (DS && typeof DS.fusionner === 'function') ? DS.fusionner(ici, autre, choix || {}) : null;
}

/** Écrit dans `res` ce que la fusion ferait des dossiers d'aide ; rend true si la clé est traitée ici. */
function _poserLesDossiers(res, local, externe, horsFusion) {
    res.dossiers = null;
    if (horsFusion[CLE_DES_DOSSIERS] || !(CLE_DES_DOSSIERS in externe)) return false;
    var f = _fusionDesDossiers(local[CLE_DES_DOSSIERS], externe[CLE_DES_DOSSIERS]);
    if (!f) return false;
    res.dossiers = f;
    if (f.etat === 'identique') res.identiques++;
    if (f.etat === 'vient') res.importees.push(CLE_DES_DOSSIERS);
    f.conflits.forEach(function(c) { res.conflits.push({ cle: CLE_DES_DOSSIERS, id: c.id }); });
    return true;
}

function _estConflitDeDossiers(c) { return c.cle === CLE_DES_DOSSIERS && c.id !== undefined; }

/** Les dossiers d'aide après la fusion, recalculés sur la valeur LUE dans la file ; undefined : rien à écrire. */
function _valeurDesDossiers(lue, externe, analyse, choix) {
    var parConflit = {};
    analyse.conflits.forEach(function(c) {
        if (_estConflitDeDossiers(c) && choix[_cleDuConflit(c)] === 'externe') parConflit[c.id] = 'externe';
    });
    var f = _fusionDesDossiers(lue, externe[CLE_DES_DOSSIERS], parConflit);
    return (f && f.change) ? f.valeur : undefined;
}

// Mots PROPOSÉS (plans de travail/TEXTES-2026-12-23-dossiers-d-aide-lot-b.md, B1 à B18).
var MOTS_DE_L_APPORT = {
    services: ['service d\'aide', 'services d\'aide'], dossiers: ['dossier d\'aide', 'dossiers d\'aide'],
    seances: ['séance', 'séances'], observations: ['observation', 'observations'],
    releves: ['production relevée', 'productions relevées'], rencontres: ['rencontre ponctuelle', 'rencontres ponctuelles']
};
var MOTS_DES_DIFFERENCES = {
    identite: 'le nom ou le DA', episode: 'les dates d\'un épisode', intervention: 'une intervention', seance: 'la séance',
    echelle: 'l\'échelle', processus: 'les processus', codes: 'les codes', seuil: 'le seuil', coursEleves: 'les cours des élèves'
};
var MOTS_SANS_MELANGE = {
    ICI_ILLISIBLE: 'Les dossiers d\'aide de cet appareil sont illisibles : ils restent tels quels, rien n\'y est mélangé.',
    ICI_PLUS_RECENT: 'Les dossiers d\'aide de cet appareil viennent d\'une version plus récente de l\'application : ils restent tels quels, rien n\'y est mélangé.',
    AUTRE_ILLISIBLE: 'Les dossiers d\'aide de l\'autre codex sont illisibles : ceux d\'ici restent tels quels.',
    AUTRE_PLUS_RECENT: 'Les dossiers d\'aide de l\'autre codex viennent d\'une version plus récente de l\'application : ceux d\'ici restent tels quels. Mets l\'application à jour, puis refais la fusion.'
};

/** Ce que les dossiers d'aide apportent, compté dans `venues` (« 2 dossiers d'aide », « 3 séances »). */
function _compterLApportDesDossiers(venues, analyse) {
    var f = analyse.dossiers;
    if (!f || f.etat !== 'fusion') return;
    Object.keys(MOTS_DE_L_APPORT).forEach(function(k) {
        var n = f.apport[k] || 0;
        if (n <= 0) return;
        venues.noms.push(n + ' ' + MOTS_DE_L_APPORT[k][n > 1 ? 1 : 0]);
        venues.n += n;
    });
}

/** Ce qui se DIT des dossiers d'aide, sans question : rien de mélangé, des dossiers réunis, deux dossiers, deux épisodes. */
function _direLesDossiers(analyse) {
    var f = analyse.dossiers;
    if (!f) return [];
    if (f.etat === 'garde') return [MOTS_SANS_MELANGE[f.motif]];
    var a = f.aDire;
    var lignes = [];
    if (a.dossiersReunis > 0) lignes.push(a.dossiersReunis > 1
        ? a.dossiersReunis + ' dossiers d\'aide de l\'autre codex rejoignent ceux des mêmes élèves (même DA).'
        : '1 dossier d\'aide de l\'autre codex rejoint celui du même élève (même DA).');
    if (a.deuxDossiers > 0) lignes.push(a.deuxDossiers > 1
        ? a.deuxDossiers + ' élèves gardent deux dossiers d\'aide : le même nom, mais pas le même DA.'
        : '1 élève garde deux dossiers d\'aide : le même nom, mais pas le même DA.');
    if (a.deuxEpisodesOuverts > 0) lignes.push(a.deuxEpisodesOuverts > 1
        ? a.deuxEpisodesOuverts + ' dossiers d\'aide ont deux épisodes en cours : ferme, dans chacun, celui qui ne sert plus.'
        : '1 dossier d\'aide a deux épisodes en cours : ferme celui qui ne sert plus.');
    // 23 déc. 2026 : une destruction l'emporte (X2, validé le 24 déc. 2026). Dit seulement quand un dossier encore présent ici part.
    if (a.dossiersDetruits > 0) lignes.push(a.dossiersDetruits > 1
        ? a.dossiersDetruits + ' dossiers d\'aide ont été détruits dans l\'autre codex : ils le seront ici aussi.'
        : '1 dossier d\'aide a été détruit dans l\'autre codex : il le sera ici aussi.');
    return lignes;
}

/*
 * Suivi longitudinal, lot C (26 déc. 2026) — le registre se réunit ÉLÈVE PAR ÉLÈVE, avec ses règles et sa trace des
 * fermetures. Avant : la clé venait d'un bloc, « ici » ou « l'autre ». Le calcul appartient au seul écrivain de la clé
 * (`registreLongitudinal.fusionner`, fonction pure) ; ici, comme pour les dossiers d'aide : ce qu'il apporte, une rangée
 * par suivi que l'autre codex porte encore et qui a pu être FERMÉ ici, et l'écriture recalculée sur la valeur LUE.
 */
var CLE_DU_REGISTRE = 'registreLongitudinal';

/** Ce que l'écrivain de la clé ferait des deux registres ; null s'il n'est pas chargé ou ne les lit pas (règle générale). */
function _fusionDuRegistre(ici, autre, choix) {
    var RL = window.registreLongitudinal;
    return (RL && typeof RL.fusionner === 'function') ? RL.fusionner(ici, autre, choix || {}) : null;
}

/** Écrit dans `res` ce que la fusion ferait du registre ; rend true si la clé est traitée ici. */
function _poserLeRegistre(res, local, externe, horsFusion) {
    res.registre = null;
    if (horsFusion[CLE_DU_REGISTRE] || !(CLE_DU_REGISTRE in externe)) return false;
    var f = _fusionDuRegistre(local[CLE_DU_REGISTRE], externe[CLE_DU_REGISTRE]);
    if (!f) return false;
    res.registre = f;
    if (f.etat === 'identique') res.identiques++;
    f.conflits.forEach(function(c) { res.conflits.push({ cle: CLE_DU_REGISTRE, id: c.id }); });
    return true;
}

function _estConflitDuRegistre(c) { return c.cle === CLE_DU_REGISTRE && c.id !== undefined; }

/** Le registre après la fusion, recalculé sur la valeur LUE dans la file ; undefined : rien à écrire. */
function _valeurDuRegistre(lue, externe, analyse, choix) {
    var repris = {};
    analyse.conflits.forEach(function(c) {
        if (_estConflitDuRegistre(c) && choix[_cleDuConflit(c)] === 'externe') repris[c.id] = 'externe';
    });
    var f = _fusionDuRegistre(lue, externe[CLE_DU_REGISTRE], repris);
    return (f && f.change) ? f.valeur : undefined;
}

// Mots VALIDÉS par Grégoire le 26 déc. 2026, 9 h 29 (R1 à R9 du rapport du lot C).
var MOTS_DU_REGISTRE = {
    apport: {
        eleves: ['suivi longitudinal', 'suivis longitudinaux'], dossiers: ['dossier de suivi', 'dossiers de suivi'],
        resultats: ['résultat ultérieur', 'résultats ultérieurs'], regles: ['règle de suivi', 'règles de suivi']
    },
    reglesGardees: ['1 règle de suivi diffère dans l\'autre codex : celle d\'ici est gardée.', ' règles de suivi diffèrent dans l\'autre codex : celles d\'ici sont gardées.'],
    peutEtreFermes: ['1 suivi d\'ici a peut-être été fermé dans l\'autre codex : il reste ici. Ferme-le si c\'est le cas.', ' suivis d\'ici ont peut-être été fermés dans l\'autre codex : ils restent ici. Ferme-les si c\'est le cas.'],
    rangeeTitre: 'Cheminement',   // le nom de la page depuis le 27 déc. 2026 (avant : « Suivi longitudinal »)
    rangeeIci: 'Ne pas le reprendre',
    rangeeIciDetail: function(jour) { return 'Tu as fermé des suivis le ' + jour + ' : celui-ci en faisait peut-être partie.'; },
    rangeeAutre: 'Le reprendre de l\'autre codex',
    rangeeAutreDetail: function(jour) { return 'Inscrit·e le ' + jour + ', sous son nom.'; }
};

function _accorderDuRegistre(n, paire) { return n > 1 ? n + paire[1] : paire[0]; }

/** Ce que le registre apporte, compté dans `venues` (« 2 suivis longitudinaux », « 1 règle de suivi »). */
function _compterLApportDuRegistre(venues, analyse) {
    var f = analyse.registre;
    if (!f) return;
    Object.keys(MOTS_DU_REGISTRE.apport).forEach(function(k) {
        var n = f.apport[k] || 0;
        if (n <= 0) return;
        venues.noms.push(n + ' ' + MOTS_DU_REGISTRE.apport[k][n > 1 ? 1 : 0]);
        venues.n += n;
    });
}

/** Ce qui se DIT du registre, sans question. */
function _direLeRegistre(analyse) {
    var f = analyse.registre;
    if (!f) return [];
    var lignes = [];
    if (f.aDire.reglesGardees > 0) lignes.push(_accorderDuRegistre(f.aDire.reglesGardees, MOTS_DU_REGISTRE.reglesGardees));
    if (f.aDire.peutEtreFermesLaBas > 0) lignes.push(_accorderDuRegistre(f.aDire.peutEtreFermesLaBas, MOTS_DU_REGISTRE.peutEtreFermes));
    return lignes;
}

/** La rangée d'un suivi que l'autre codex porte encore et qui a pu être fermé ici. */
function _decrireLeSuivi(c, local, externe) {
    var f = _fusionDuRegistre(local[CLE_DU_REGISTRE], externe[CLE_DU_REGISTRE]);
    var k = ((f && f.conflits) || []).find(function(x) { return x.id === c.id; }) || {};
    return {
        titre: MOTS_DU_REGISTRE.rangeeTitre, qui: [k.prenom, k.nom].filter(Boolean).join(' '),
        ici: { texte: MOTS_DU_REGISTRE.rangeeIci, detail: MOTS_DU_REGISTRE.rangeeIciDetail(k.fermeLe || '') },
        autre: { texte: MOTS_DU_REGISTRE.rangeeAutre, detail: MOTS_DU_REGISTRE.rangeeAutreDetail(k.inscritLe || '') },
        recente: null
    };
}

/** « 3 déc. » pour une date AAAA-MM-JJ (le jour d'une séance, sans heure) ; '' si elle ne se lit pas. */
function _jourCourt(ymd) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(ymd || ''));
    if (!m) return '';
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).toLocaleDateString('fr-CA', { day: 'numeric', month: 'short' });
}

/** La rangée d'un dossier d'aide (ou des réglages d'un service) qui diffère : ce par quoi les deux versions diffèrent. */
function _decrireLeDossier(c, local, externe) {
    var f = _fusionDesDossiers(local[CLE_DES_DOSSIERS], externe[CLE_DES_DOSSIERS]);
    var k = ((f && f.conflits) || []).find(function(x) { return x.id === c.id; }) || { differences: [] };
    var mots = [];
    k.differences.forEach(function(d) {
        var jour = d.quoi === 'seance' ? _jourCourt(d.date) : '';
        var mot = MOTS_DES_DIFFERENCES[d.quoi] + (jour ? ' du ' + jour : '');
        if (mots.indexOf(mot) === -1) mots.push(mot);
    });
    var detail = mots.length ? 'Diffère par : ' + mots.join(', ') : '';
    var fiche = (Array.isArray(local.cours) ? local.cours : []).find(function(x) { return x && x.id === k.coursId; });
    var service = (fiche && fiche.nomCours) || '';
    return {
        titre: k.type === 'service' ? 'Réglages du service' : 'Dossier d\'aide',
        qui: k.type === 'service' ? service : [k.prenom, k.nom].filter(Boolean).join(' '),
        ici: { texte: 'La version de cet appareil', detail: detail },
        autre: { texte: 'La version de l\'autre codex', detail: detail },
        recente: null
    };
}


// Les valeurs calculées (nues ou préfixées d'un trimestre).
var CLES_CALCULEES = ['indicesCP', 'indicesAssiduite', 'indicesAssiduiteDetailles', 'indicesPatternsRaI'];

// Les listes sans `id` dont l'écrivain a une règle : chronoEvaluations (travaux-ui.js, le
// chronomètre) garde les 200 dernières entrées, dans l'ordre où elles ont été écrites.
var LISTES_PAR_CONTENU = {
    chronoEvaluations: function(liste) {
        var triee = liste.slice().sort(function(a, b) {
            var da = (a && a.date) || '', db_ = (b && b.date) || '';
            return da < db_ ? -1 : (da > db_ ? 1 : 0);
        });
        return triee.length > 200 ? triee.slice(-200) : triee;
    }
};

/** #1395 — la clé des séances verrouillées d'un groupe-cours (`<trim>_datesVerrouillees_gc_<id>`), ou la nue d'avant. */
function _estCleDesVerrous(nomCle) {
    return /^datesVerrouillees(_gc_.+)?$/.test(_nomDeBase(nomCle));
}

/**
 * La règle d'une liste qui se réunit par contenu, ou undefined. #1395 : les séances verrouillées (des dates en texte)
 * se réunissent telles quelles, celles d'ici d'abord : une séance verrouillée d'un côté le reste.
 */
function _regleParContenu(nomCle, ici, labas) {
    var regle = LISTES_PAR_CONTENU[_nomDeBase(nomCle)];
    if (regle) return regle;
    var deDates = function(l) { return Array.isArray(l) && l.every(function(d) { return typeof d === 'string'; }); };
    if (_estCleDesVerrous(nomCle) && deDates(ici) && deDates(labas)) return function(liste) { return liste; };
    return undefined;
}

/** Le nom sous lequel une clé a ses mots (`MOTS_DES_ELEMENTS`) : son nom de base, sauf les verrous d'un groupe-cours. */
function _baseDesMots(nomCle) {
    return _estCleDesVerrous(nomCle) ? 'datesVerrouillees' : _nomDeBase(nomCle);
}

// Ce que la fusion compte, en mots d'utilisateur ; le reste est nommé par LIBELLES_DES_CLES (#1186).
var MOTS_DES_ELEMENTS = {
    evaluationsSauvegardees: ['évaluation', 'évaluations'],
    annotationsTravaux: ['annotation', 'annotations'],
    fichiersTravaux: ['production', 'productions'],
    corbeilleFichiers: ['production à la corbeille', 'productions à la corbeille'],
    fichiersModelisation: ['document du tableau blanc', 'documents du tableau blanc'],   // tableau blanc, lot A (27 déc. 2026)
    tableauxBlancs: ['tableau du tableau blanc', 'tableaux du tableau blanc'],   // tableau blanc, lot B (28 déc. 2026, mots à valider)
    imagesTableauBlanc: ['image du tableau blanc', 'images du tableau blanc'],   // tableau blanc, lot C (28 déc. 2026, mots à valider)
    bibliothequeTableaux: ['tableau modèle', 'tableaux modèles'],   // tableau blanc, lot C2 (28 déc. 2026, mots à valider)
    signesTableauBlanc: ['signe du tableau blanc', 'signes du tableau blanc'],   // lot E2-a (31 déc. 2026, mots à valider)
    imagesTableauxBibliotheque: ['image d\'un tableau modèle', 'images des tableaux modèles'],   // lot C2 (mots à valider)
    chronoEvaluations: ['durée d\'évaluation', 'durées d\'évaluation'],   // #1186 : le mot de l'écran Rythme
    dossiersService: ['dossier d\'aide', 'dossiers d\'aide'],   // 1.290, lot B : une rangée par dossier qui diffère
    groupeEtudiants: ['élève', 'élèves'],   // 1.299, lot B bis : la liste des élèves se réunit élève par élève
    presences: ['présence', 'présences'],   // #1395 : les présences se réunissent fiche par fiche
    seancesDePresences: ['séance de présences', 'séances de présences'],   // #1395 : une rangée tranchée pour l'autre codex
    datesVerrouillees: ['séance verrouillée', 'séances verrouillées'],   // #1395 : un verrou posé d'un côté le reste
    registreLongitudinal: ['suivi longitudinal', 'suivis longitudinaux']   // lot C des suivis : une rangée par suivi peut-être fermé ici
};

function _a(objet, nomCle) { return Object.prototype.hasOwnProperty.call(objet, nomCle); }

/** Le nom d'une clé sans son trimestre (`a2026_evaluationsSauvegardees` → `evaluationsSauvegardees`). */
function _nomDeBase(nomCle) {
    return nomCle.replace(/^[aeh]\d{4}_/, '');
}

/** #1182 — la famille d'une clé pour la fusion : 'appareil', 'calculee', 'vignette' ou 'donnee'. */
function _familleDeLaCle(nomCle) {
    if (nomCle.charAt(0) === '_') return 'appareil';
    if (REGLAGES_DE_L_APPAREIL.indexOf(nomCle) !== -1) return 'appareil';
    if (/migration/i.test(nomCle) || /_done$/.test(nomCle) || /^fichierIds_nettoyes_v\d+$/.test(nomCle)) return 'appareil';
    if (CLES_CALCULEES.indexOf(_nomDeBase(nomCle)) !== -1) return 'calculee';
    if (nomCle.indexOf('thumbnail_') === 0) return 'vignette';
    return 'donnee';
}

/**
 * JSON aux propriétés triées : deux appareils peuvent écrire le même objet dans un autre ordre.
 * Suit la sémantique de JSON.stringify, parce que l'autre côté vient d'un fichier JSON et celui
 * d'ici d'IndexedDB : une propriété `undefined` (ou fonction, symbole) est absente, `null` dans
 * une liste ; `toJSON` est respecté (une Date devient sa chaîne). Sinon, un élément gardé ici avec
 * `dateModification: undefined` diffère de lui-même relu d'un codex (retouche de #1182, 29 oct.).
 */
function _jsonStable(v, propriete) {
    if (v && typeof v.toJSON === 'function') v = v.toJSON(propriete === undefined ? '' : propriete);
    if (v instanceof Number || v instanceof String || v instanceof Boolean) v = v.valueOf();
    if (v === undefined || typeof v === 'function' || typeof v === 'symbol') return undefined;
    if (Array.isArray(v)) {
        return '[' + v.map(function(e, i) {
            var j = _jsonStable(e, String(i));
            return j === undefined ? 'null' : j;
        }).join(',') + ']';
    }
    if (v && typeof v === 'object') {
        var parties = [];
        Object.keys(v).sort().forEach(function(k) {
            var j = _jsonStable(v[k], k);
            if (j !== undefined) parties.push(JSON.stringify(k) + ':' + j);
        });
        return '{' + parties.join(',') + '}';
    }
    return JSON.stringify(v);
}

function _aUnId(e) {
    return !!e && typeof e === 'object' && !Array.isArray(e) &&
        ((typeof e.id === 'string' && e.id !== '') || typeof e.id === 'number');
}

/** Une liste dont chaque élément porte un `id` (une liste vide en est une). */
function _estListeAId(v) {
    return Array.isArray(v) && v.every(_aUnId);
}

function _estListeDeFichiers(nomCle) {
    return _clesDesListesDeFichiers([nomCle], LISTES_DE_FICHIERS).length > 0;
}

function _unionParContenu(local, externe, regle) {
    var vus = {};
    var union = [];
    local.concat(externe).forEach(function(e) {
        var j = _jsonStable(e);
        if (vus[j]) return;
        vus[j] = true;
        union.push(e);
    });
    return regle(union);
}

/** L'identifiant d'un conflit dans les choix (`cle`, ou `cle` + `id` pour un élément). */
function _cleDuConflit(c) {
    return c.id === undefined ? c.cle : c.cle + '\n' + c.id;
}

/** Les identifiants des trimestres que le registre de `donnees` dit anonymisés (2 janv. 2027). */
function _trimestresAnonymises(donnees) {
    return (Array.isArray(donnees && donnees.trimestres) ? donnees.trimestres : [])
        .filter(function(t) { return t && t.id && t.anonymise && typeof t.anonymise === 'object'; })
        .map(function(t) { return t.id; });
}

/** Les trimestres que `donnees` porte : au registre, ou par au moins une liste d'élèves. Rend { id: true }. */
function _trimestresPresents(donnees) {
    var presents = {};
    (Array.isArray(donnees && donnees.trimestres) ? donnees.trimestres : []).forEach(function(t) { if (t && t.id) presents[t.id] = true; });
    Object.keys(donnees || {}).forEach(function(nomCle) {
        var m = /^(.+)_groupeEtudiants$/.exec(nomCle);
        if (m) presents[m[1]] = true;
    });
    return presents;
}

/**
 * 2 janv. 2027 (« Anonymiser et figer », supposition 7 du cadrage) — UN TRIMESTRE ANONYMISÉ NE SE FUSIONNE PAS
 * (fonction pure). Réunir élève par élève un trimestre anonymisé et sa version d'avant ramènerait les noms à côté des
 * surnoms, sans rien pour les relier. Le trimestre d'ici reste donc tel qu'il est, qu'il soit anonymisé ici, dans
 * l'autre codex, ou des deux côtés. De l'autre codex sont retirés : les clés de ce trimestre, les séances de ses
 * groupes-cours, ses copies de modèles, les vignettes de ses fichiers ; sa fiche au registre devient celle d'ici.
 * @returns {{donnees: Object, ids: string[]}} `donnees` : l'autre codex sans ces trimestres (nouvel objet) ; `ids` :
 *   ceux dont il portait quelque chose
 */
function _sansLesTrimestresAnonymises(local, externe) {
    var vus = {};
    // Anonymisé dans l'autre codex et ABSENT d'ici : rien ne peut s'y mêler, il entre comme tout trimestre neuf. Le mettre
    // de côté le perdrait, avec une phrase fausse (« celui d'ici reste »). 1.325, assemblage.
    var ici = _trimestresPresents(local);
    _trimestresAnonymises(local).concat(_trimestresAnonymises(externe).filter(function(id) { return _a(ici, id); }))
        .forEach(function(id) { vus[id] = true; });
    var ids = Object.keys(vus);
    if (ids.length === 0) return { donnees: externe, ids: [] };
    var seances = {};
    ids.forEach(function(id) {
        [local, externe].forEach(function(d) {
            var gcs = d && d[id + '_groupesCours'];
            (Array.isArray(gcs) ? gcs : []).forEach(function(g) { if (g && g.id) seances['seancesCompletes_gc_' + g.id] = id; });
        });
    });
    function trimestreDe(nomCle) {
        if (_a(seances, nomCle)) return seances[nomCle];
        for (var i = 0; i < ids.length; i++) {
            if (nomCle.indexOf(ids[i] + '_') === 0 || nomCle.indexOf('snapshot_' + ids[i] + '_') === 0) return ids[i];
            if (nomCle === 'tableCorrespondance_' + ids[i]) return ids[i];   // code de l'export pour la recherche → DA
        }
        return null;
    }
    var touches = {};
    var vignettes = {};
    var reste = {};
    Object.keys(externe || {}).forEach(function(nomCle) {
        var id = trimestreDe(nomCle);
        if (id === null) { reste[nomCle] = externe[nomCle]; return; }
        touches[id] = true;
        if (_clesDesListesDeFichiers([nomCle], LISTES_DE_FICHIERS).length > 0 && Array.isArray(externe[nomCle])) {
            externe[nomCle].forEach(function(f) { if (f && f.id) vignettes['thumbnail_' + f.id] = true; });
        }
    });
    Object.keys(vignettes).forEach(function(v) { delete reste[v]; });
    // Deux états d'écran rangés hors du trimestre portent des DA (le tirage au sort, l'ancienne table des noms masqués) :
    // ils ne viennent pas s'ils nomment un·e élève d'un trimestre mis de côté (le banc de fusion, 2 janv. 2027).
    var das = [];
    ids.forEach(function(id) {
        var eleves = (externe || {})[id + '_groupeEtudiants'];
        (Array.isArray(eleves) ? eleves : []).forEach(function(e) { if (e && e.da) das.push('"' + String(e.da).trim() + '"'); });
    });
    ['etatTirage', 'mapping_anonymisation'].forEach(function(nomCle) {
        var texte = reste[nomCle] ? JSON.stringify(reste[nomCle]) : '';
        if (das.some(function(da) { return texte.indexOf(da) !== -1; })) delete reste[nomCle];
    });
    if (Array.isArray(reste.trimestres)) {
        var dIci = {};
        (Array.isArray(local && local.trimestres) ? local.trimestres : []).forEach(function(t) { if (t && t.id) dIci[t.id] = t; });
        reste.trimestres = reste.trimestres.map(function(t) {
            if (!t || !_a(vus, t.id)) return t;
            touches[t.id] = true;
            return _a(dIci, t.id) ? dIci[t.id] : null;
        }).filter(function(t) { return t !== null; });
    }
    return { donnees: reste, ids: ids.filter(function(id) { return touches[id]; }) };
}

/** Ce que la fusion dit des trimestres mis de côté. Mots VALIDÉS par Grégoire le 2 janv. 2027 (C2 du rapport). */
function _direLesTrimestresAnonymises(ids, noms) {
    if (!ids || ids.length === 0) return '';
    return _trimestresEnMots(ids, noms) + (ids.length > 1
        ? ' sont anonymisés : ils ne se fusionnent pas. Ceux d\'ici restent tels qu\'ils sont.'
        : ' est anonymisé : il ne se fusionne pas. Celui d\'ici reste tel qu\'il est.');
}

/**
 * #1182 — ce que la fusion ferait de chaque clé (fonction pure, sans ancêtre).
 * @param {Object} local - les données d'ici
 * @param {Object} externe - les données du codex externe
 * @param {{auxArchives?: Object<string, boolean>}} [options] - les ids que la marque D'ICI
 *   (`_copiesAuxArchives`) dit aux archives : ni leur fichier ni leur fiche ne viennent de l'autre
 * @returns {{
 *   identiques: number,
 *   importees: string[],     clés absentes ici, prises de l'autre codex
 *   ajouts: Object<string, Object[]>,   par liste à id : les éléments venus de l'autre
 *   parContenu: Object<string, {ajouts: number}>,  listes à règle d'écrivain (la valeur se
 *                            recalcule à l'écriture, sur ce qui est lu)
 *   conflits: Array<{cle: string, id?: (string|number)}>,  ce qui est montré
 *   vignettes: Object<string, string>,  vignette différente des deux côtés → l'id de sa copie
 *   versLaCorbeille: Object<string, Array>,  liste des copies → ids qui partent à la corbeille
 *   calculees: string[], appareil: string[], auxArchives: number
 * }}
 */
function _analyserFusion(local, externe, options) {
    var auxArchives = (options && options.auxArchives) || {};
    // T2 : le démo ne se fusionne pas — ni écrit, ni supprimé, ni compté.
    var horsFusion = _partDuDemo(local).cles;
    var res = {
        identiques: 0, importees: [], ajouts: {}, parContenu: {}, conflits: [], vignettes: {},
        versLaCorbeille: {}, calculees: [], appareil: [], auxArchives: 0, palette: null, dossiers: null, registre: null, presences: {}
    };
    // #1183 : la palette des tampons d'un bloc, hors de la boucle des clés.
    // 1.290, lot B : les dossiers d'aide aussi, réunis par leur écrivain.
    var dossiersPoses = _poserLesDossiers(res, local, externe, horsFusion);
    var registrePose = _poserLeRegistre(res, local, externe, horsFusion);   // suivi longitudinal, lot C (26 déc. 2026)
    var toutesLesCles = new Set(Object.keys(local).concat(Object.keys(externe)).filter(function(c) {
        // Tableau blanc, lot B : le contenu d'un tableau ne se décide jamais seul, il suit sa fiche (_lierLesTableaux).
        return !_estCleDeLaPalette(c) && !(dossiersPoses && c === CLE_DES_DOSSIERS) && !(registrePose && c === CLE_DU_REGISTRE)
            && !_estContenuDeTableau(c);
    }));
    _poserLaPalette(res, local, externe);

    for (var nomCle of toutesLesCles) {
        if (nomCle.startsWith('_codex_')) continue;
        if (_estCleDuDemo(nomCle) || horsFusion[nomCle]) continue;

        var dansLocal = nomCle in local;
        var dansExterne = nomCle in externe;
        if (dansLocal && dansExterne && JSON.stringify(local[nomCle]) === JSON.stringify(externe[nomCle])) {
            res.identiques++;
            continue;
        }
        var famille = _familleDeLaCle(nomCle);
        if (famille === 'appareil') { res.appareil.push(nomCle); continue; }
        if (famille === 'calculee') { res.calculees.push(nomCle); continue; }
        if (famille === 'vignette' && auxArchives[nomCle.slice('thumbnail_'.length)]) {
            if (dansExterne) res.auxArchives++;
            continue;
        }
        if (!dansExterne) continue;                                   // seulement ici : gardée
        // Une liste à id absente d'ici se fusionne comme une liste vide : ses éléments sont comptés,
        // et une copie aux archives n'en vient pas.
        var listeVenue = !dansLocal && _estListeAId(externe[nomCle]) && externe[nomCle].length > 0;
        if (!dansLocal && !listeVenue) { res.importees.push(nomCle); continue; }
        var valeurIci = dansLocal ? local[nomCle] : [];
        if (_jsonStable(valeurIci) === _jsonStable(externe[nomCle])) { res.identiques++; continue; }
        if (famille === 'vignette') { res.vignettes[nomCle] = nomCle.slice('thumbnail_'.length); continue; }

        var regle = _regleParContenu(nomCle, valeurIci, externe[nomCle]);
        if (regle && Array.isArray(valeurIci) && Array.isArray(externe[nomCle])) {
            var dejaIci = {};
            valeurIci.forEach(function(e) { dejaIci[_jsonStable(e)] = true; });
            res.parContenu[nomCle] = {
                ajouts: _unionParContenu(valeurIci, externe[nomCle], regle)
                    .filter(function(e) { return !dejaIci[_jsonStable(e)]; }).length
            };
            continue;
        }

        if (_comparerLesListes(nomCle, valeurIci, externe[nomCle], auxArchives, res)) continue;

        res.conflits.push({ cle: nomCle });
    }

    _verserALaCorbeille(local, externe, res);
    _lierLesTableaux(local, externe, res, horsFusion);
    return res;
}

/** Deux listes qui se réunissent élément par élément (élèves, présences, listes à id) : comparées dans `res`. Faux sinon. */
function _comparerLesListes(nomCle, ici, labas, auxArchives, res) {
    // 1.299, lot B bis (décision de Grégoire, 25 déc. 2026) : les élèves se réunissent par DA, « comme le reste ».
    if (_estListeDEleves(nomCle, ici, labas)) { _comparerLesEleves(nomCle, ici, labas, res); return true; }
    // #1395 (décision de Grégoire, 28 déc. 2026) : les présences se réunissent fiche par fiche, la séance en désaccord se montre.
    if (_estListeDePresences(nomCle, ici, labas)) { _comparerLesPresences(nomCle, ici, labas, res); return true; }
    if (_estListeAId(ici) && _estListeAId(labas)) {
        _comparerListeAId(nomCle, ici, labas, _estListeDeFichiers(nomCle) ? auxArchives : {}, res);
        return true;
    }
    return false;
}

/* ----- Tableau blanc, lot B (28 déc. 2026) : la fiche d'un tableau et son contenu voyagent ENSEMBLE ----- */

var NOM_LISTE_TABLEAUX = 'tableauxBlancs';
var PREFIXE_CONTENU_TABLEAU = 'tableauBlanc_';
// Lot C2 (28 déc. 2026) : les tableaux MODÈLES de la bibliothèque suivent la même règle, sous leurs clés globales
// (js/tableau-blanc-bibliotheque.js). Un modèle est une rangée à la réunion : fiche, contenu et images ensemble.
var NOM_LISTE_MODELES = 'bibliothequeTableaux';
var PREFIXE_CONTENU_MODELE = 'bibliothequeTableau_';
var LISTES_A_CONTENU = [
    { liste: NOM_LISTE_TABLEAUX, contenu: PREFIXE_CONTENU_TABLEAU },
    { liste: NOM_LISTE_MODELES, contenu: PREFIXE_CONTENU_MODELE }
];

/** La règle (`LISTES_A_CONTENU`) d'une liste de tableaux ou de modèles, par le nom de sa clé ; undefined sinon. */
function _regleDeLaListeAContenu(cleListe) {
    var base = _nomDeBase(cleListe);
    return LISTES_A_CONTENU.filter(function(r) { return r.liste === base; })[0];
}

/** `<trimestre>_tableauBlanc_<id>` ou `bibliothequeTableau_<id>` : le contenu d'un tableau (jamais sa liste). */
function _estContenuDeTableau(nomCle) {
    var base = _nomDeBase(nomCle);
    return LISTES_A_CONTENU.some(function(r) { return base.indexOf(r.contenu) === 0; });
}

/** La clé du contenu du tableau `id` rangé dans la liste `cleListe` (même trimestre ; sans trimestre pour un modèle). */
function _cleDuContenuDeTableau(cleListe, id) {
    var regle = _regleDeLaListeAContenu(cleListe);
    return cleListe.slice(0, cleListe.length - regle.liste.length) + regle.contenu + id;
}

/**
 * Le contenu d'un tableau vit dans sa propre clé ; sa fiche, dans la liste du trimestre. La fusion décide de la FICHE
 * (elle vient, ou sa rangée est tranchée) et le contenu SUIT, jamais l'inverse :
 *   - une fiche venue de l'autre codex amène son contenu ; si l'autre codex n'a pas ce contenu, la fiche ne vient pas ;
 *   - un tableau des deux côtés dont le contenu diffère est UNE rangée (celle de la fiche), même si les deux fiches
 *     sont identiques ; le contenu prend le côté choisi pour elle.
 * Un contenu sans fiche, d'un côté ou de l'autre, n'est ni écrit ni retiré. Écrit `res.tableaux` : par clé de contenu,
 * `{ liste, id, venu }` (`venu` : la fiche vient sans question).
 */
function _lierLesTableaux(local, externe, res, horsFusion) {
    res.tableaux = {};
    Object.keys(externe).forEach(function(cleListe) {
        if (!_regleDeLaListeAContenu(cleListe) || _estCleDuDemo(cleListe) || horsFusion[cleListe]) return;
        if (!Array.isArray(externe[cleListe])) return;
        var ici = {};
        (Array.isArray(local[cleListe]) ? local[cleListe] : []).forEach(function(e) { if (_aUnId(e)) ici[e.id] = true; });
        // La liste absente d'ici et sans élément à id là-bas serait venue entière (`importees`) : elle suit la même règle.
        var venues = res.ajouts[cleListe] || [];
        var gardees = venues.filter(function(e) {
            var cleContenu = _cleDuContenuDeTableau(cleListe, e.id);
            if (!_a(externe, cleContenu) || externe[cleContenu] === null) return false;   // jamais une fiche sans contenu
            res.tableaux[cleContenu] = { liste: cleListe, id: e.id, venu: true };
            return true;
        });
        if (gardees.length !== venues.length) {
            if (gardees.length > 0) res.ajouts[cleListe] = gardees; else delete res.ajouts[cleListe];
        }
        externe[cleListe].forEach(function(e) {
            if (!_aUnId(e) || !ici[e.id]) return;
            var cleContenu = _cleDuContenuDeTableau(cleListe, e.id);
            if (!_a(externe, cleContenu) || externe[cleContenu] === null) {
                // L'autre codex n'a pas le contenu : sa fiche ne peut pas remplacer celle d'ici.
                res.conflits = res.conflits.filter(function(c) { return !(c.cle === cleListe && c.id === e.id); });
                return;
            }
            var differe = !_a(local, cleContenu) || _jsonStable(local[cleContenu]) !== _jsonStable(externe[cleContenu]);
            var enConflit = res.conflits.some(function(c) { return c.cle === cleListe && c.id === e.id; });
            if (!differe && !enConflit) return;
            if (differe && !enConflit) res.conflits.push({ cle: cleListe, id: e.id });
            if (differe) res.tableaux[cleContenu] = { liste: cleListe, id: e.id, venu: false };
        });
    });
}

/** La valeur du contenu d'un tableau après la fusion : celle de l'autre codex si sa fiche en vient, sinon rien. */
function _valeurDuContenuDeTableau(nomCle, lue, externe, analyse, choix) {
    var lien = analyse.tableaux && analyse.tableaux[nomCle];
    if (!lien) return undefined;
    if (lien.venu) return (lue === null || lue === undefined) ? externe[nomCle] : undefined;
    return choix[_cleDuConflit({ cle: lien.liste, id: lien.id })] === 'externe' ? externe[nomCle] : undefined;
}

/**
 * 1.299, lot B bis — l'identité d'un élément pour la fusion : le DA pour une fiche d'élève (elle n'a pas toujours
 * d'`id`), l'`id` pour tout le reste ; undefined si l'élément n'en porte pas.
 */
function _identDe(nomCle, e) {
    if (_nomDeBase(nomCle) === CLE_DES_ELEVES) { var da = _daDe(e); return da === '' ? undefined : da; }
    return _aUnId(e) ? e.id : undefined;
}

/** Les deux listes d'élèves d'un même trimestre, chacune vide ou faite de fiches à DA (une au moins non vide). */
function _estListeDEleves(nomCle, ici, labas) {
    if (_nomDeBase(nomCle) !== CLE_DES_ELEVES || !Array.isArray(ici) || !Array.isArray(labas)) return false;
    return (ici.length === 0 || _estListeADa(ici)) && (labas.length === 0 || _estListeADa(labas)) && ici.length + labas.length > 0;
}

/**
 * 1.299, lot B bis — deux listes d'élèves : un élève seulement là-bas vient ; un même DA dont la fiche diffère est la
 * rangée de cet élève. Avant : la liste entière était UNE rangée, à prendre d'un côté ou de l'autre (mesuré le
 * 25 déc. 2026). Un élève retiré ici et encore dans l'autre codex REVIENT : rien ne garde la trace d'un retrait
 * (conséquence dite à Grégoire sur la carte de décision).
 */
function _comparerLesEleves(nomCle, ici, labas, res) {
    var parDa = {};
    ici.forEach(function(e) { if (!_a(parDa, _daDe(e))) parDa[_daDe(e)] = _jsonStable(e); });
    var vus = {};
    var ajouts = [];
    labas.forEach(function(e) {
        var da = _daDe(e);
        if (_a(vus, da)) return;
        vus[da] = true;
        if (!_a(parDa, da)) { ajouts.push(e); return; }
        if (parDa[da] !== _jsonStable(e)) res.conflits.push({ cle: nomCle, id: da });
    });
    if (ajouts.length > 0) res.ajouts[nomCle] = ajouts;
}

/* ----- #1395 : les présences à la réunion de deux codex ----- */

var CLE_DES_PRESENCES = 'presences';

/** Une fiche de compensation d'absence (#978) : elle n'est pas la fiche de l'appel (saisie-presences.js, `estCompensationIntervention`). */
function _estCompensation(p) {
    return !!p && p.facultatif === true && !!p.interventionId;
}

/**
 * L'identité d'une présence : l'élève (DA), la date et le groupe-cours ; une fiche de compensation porte en plus son
 * intervention, et ne remplace donc jamais la présence de la séance. undefined sans DA ou sans date.
 */
function _identDeLaPresence(p) {
    var da = _daDe(p);
    if (da === '' || typeof p.date !== 'string' || p.date === '') return undefined;
    return da + '|' + p.date + '|' + (p.coursId || '') + (_estCompensation(p) ? '|i:' + p.interventionId : '');
}

/** Les deux listes de présences d'un même trimestre, chaque fiche avec son élève et sa date (une liste au moins non vide). */
function _estListeDePresences(nomCle, ici, labas) {
    if (_nomDeBase(nomCle) !== CLE_DES_PRESENCES || !Array.isArray(ici) || !Array.isArray(labas)) return false;
    var deFiches = function(l) { return l.every(function(p) { return _identDeLaPresence(p) !== undefined; }); };
    return deFiches(ici) && deFiches(labas) && ici.length + labas.length > 0;
}

/**
 * La fiche d'ici qui est la même présence que celle de l'autre codex, ou undefined. Une fiche d'avant le groupe-cours
 * (sans `coursId`) et une fiche du même élève à la même date qui en porte un sont la même présence : les garder toutes
 * deux doublerait la séance. Une compensation ne répond qu'à elle-même.
 */
function _laMemePresence(ici, p) {
    var ident = _identDeLaPresence(p);
    var exacte = ici.find(function(q) { return _identDeLaPresence(q) === ident; });
    if (exacte || _estCompensation(p)) return exacte;
    var da = _daDe(p);
    return ici.find(function(q) {
        return !_estCompensation(q) && _daDe(q) === da && q.date === p.date && (!p.coursId || !q.coursId);
    });
}

/** Deux fiches de la même présence disent-elles la même chose ? Le groupe-cours qui manque à l'une ne compte pas. */
function _presencesPareilles(a, b) {
    if (!a.coursId || !b.coursId) {
        a = Object.assign({}, a); b = Object.assign({}, b);
        delete a.coursId; delete b.coursId;
    }
    return _jsonStable(a) === _jsonStable(b);
}

/** La séance d'une présence en désaccord : sa date et son groupe-cours (celui de la fiche qui en porte un). */
function _seanceDe(ici, labas) {
    return labas.date + '|' + (ici.coursId || labas.coursId || '');
}

/**
 * #1395 — deux listes de présences réunies (fonction pure). Une saisie présente d'un seul côté vient ; deux saisies
 * pareilles n'en font qu'une ; deux saisies qui se contredisent gardent celle d'ici, sauf si `prendreLAutre(séance)` :
 * alors chaque fiche en désaccord de cette séance prend celle de l'autre codex. Une saisie retirée d'un seul côté
 * REVIENT : rien ne garde la trace d'un retrait (comme les élèves, 25 déc. 2026). Les fiches d'ici gardent leur ordre.
 * @returns {{liste: Object[], ajouts: Object[], seances: string[], desaccords: Array<{seance: string, ici: Object, autre: Object}>, change: boolean}}
 */
function _reunirLesPresences(ici, labas, prendreLAutre) {
    var liste = ici.slice();
    var ajouts = [], desaccords = [], seances = [], vues = {}, change = false;
    labas.forEach(function(p) {
        var ident = _identDeLaPresence(p);
        if (_a(vues, ident)) return;
        vues[ident] = true;
        var meme = _laMemePresence(ici, p);
        if (!meme) { ajouts.push(p); liste.push(p); change = true; return; }
        if (_presencesPareilles(meme, p)) return;
        var seance = _seanceDe(meme, p);
        desaccords.push({ seance: seance, ici: meme, autre: p });
        if (seances.indexOf(seance) === -1) seances.push(seance);
        if (!prendreLAutre || !prendreLAutre(seance)) return;
        var rang = liste.indexOf(meme);
        liste[rang] = (!p.coursId && meme.coursId) ? Object.assign({}, p, { coursId: meme.coursId }) : p;
        change = true;
    });
    return { liste: liste, ajouts: ajouts, seances: seances, desaccords: desaccords, change: change };
}

/** #1395 — les présences à l'analyse : celles qui viennent sont comptées, chaque séance en désaccord est une rangée. */
function _comparerLesPresences(nomCle, ici, labas, res) {
    var r = _reunirLesPresences(ici, labas, null);
    if (r.ajouts.length > 0) res.ajouts[nomCle] = r.ajouts;
    r.seances.forEach(function(seance) { res.conflits.push({ cle: nomCle, id: seance }); });
    res.presences[nomCle] = true;
}

function _estConflitDePresences(c) { return _nomDeBase(c.cle) === CLE_DES_PRESENCES && c.id !== undefined; }

/** #1395 — les présences à l'écriture, recalculées sur la liste LUE : une saisie faite pendant la fusion n'est pas écrasée. */
function _valeurDesPresences(nomCle, lue, labas, choix) {
    var r = _reunirLesPresences(Array.isArray(lue) ? lue : [], Array.isArray(labas) ? labas : [], function(seance) {
        return choix[nomCle + '\n' + seance] === 'externe';
    });
    return r.change ? r.liste : undefined;
}

/** « 2 périodes », « 1 période, facultative, avec une note » : ce qu'une fiche de présence dit, en mots d'utilisateur. */
function _direLaPresence(p) {
    var n = typeof p.periodesPresentes === 'number' ? p.periodesPresentes : null;
    var mots = [n === null ? (p.heures !== undefined && p.heures !== null ? _valeurCourte(p.heures) + ' h' : 'sans durée')
        : _valeurCourte(n) + (n > 1 ? ' périodes' : ' période')];
    if (_estCompensation(p)) mots.push('compensation d\'une absence');
    else if (p.facultatif === true) mots.push('facultative');
    if (typeof p.notes === 'string' && p.notes.trim() !== '') mots.push('avec une note');
    return mots.join(', ');
}

/** #1395 — la rangée d'une séance dont les présences se contredisent : sa date, et pour chaque élève ce que dit chaque côté. */
function _decrireLaSeance(c, local, externe) {
    var r = _reunirLesPresences(Array.isArray(local[c.cle]) ? local[c.cle] : [], Array.isArray(externe[c.cle]) ? externe[c.cle] : [], null);
    var paires = r.desaccords.filter(function(d) { return d.seance === c.id; });
    var cleEleves = c.cle.slice(0, c.cle.length - CLE_DES_PRESENCES.length) + CLE_DES_ELEVES;
    var eleves = (Array.isArray(local[cleEleves]) ? local[cleEleves] : []).concat(Array.isArray(externe[cleEleves]) ? externe[cleEleves] : []);
    var nomDe = function(p) {
        var e = eleves.find(function(x) { return _daDe(x) === _daDe(p); });
        return (e && [e.prenom, e.nom].filter(Boolean).join(' ')) || _daDe(p);
    };
    var cote = function(lequel) {
        var dits = paires.slice(0, 4).map(function(d) { return nomDe(d.ici) + ' : ' + _direLaPresence(d[lequel]); });
        if (paires.length > 4) dits.push('et ' + (paires.length - 4) + (paires.length - 4 > 1 ? ' autres' : ' autre'));
        return dits.join(' ; ');
    };
    var date = String(c.id).split('|')[0];
    return {
        titre: 'Présences du ' + _texteCourt(date),
        qui: paires.length + (paires.length > 1 ? ' élèves n\'ont pas la même saisie des deux côtés.' : ' élève n\'a pas la même saisie des deux côtés.'),
        ici: { texte: 'La saisie d\'ici', detail: cote('ici') }, autre: { texte: 'La saisie de l\'autre codex', detail: cote('autre') },
        recente: null
    };
}

/**
 * #1182 — une liste à id : un élément seulement là-bas vient (sauf une copie aux archives ici) ;
 * un même id différent des deux côtés est le conflit de cet élément. Écrit dans `res`.
 */
function _comparerListeAId(nomCle, ici, labas, ignorer, res) {
    var parId = {};
    ici.forEach(function(e) { if (!_a(parId, e.id)) parId[e.id] = _jsonStable(e); });
    var vus = {};
    var ajouts = [];
    labas.forEach(function(e) {
        if (_a(vus, e.id)) return;
        vus[e.id] = true;
        if (ignorer[e.id]) { res.auxArchives++; return; }
        if (!_a(parId, e.id)) { ajouts.push(e); return; }
        if (parId[e.id] !== _jsonStable(e)) res.conflits.push({ cle: nomCle, id: e.id });
    });
    if (ajouts.length > 0) res.ajouts[nomCle] = ajouts;
}

/**
 * #1182 — une copie à la corbeille d'un côté et dans les travaux de l'autre va à la corbeille
 * (la corbeille se reprend, rien n'est perdu) : elle ne vient pas de l'autre dans les travaux,
 * n'y est pas un conflit, et la liste d'ici la retire.
 */
function _verserALaCorbeille(local, externe, res) {
    var vues = {};
    Object.keys(local).concat(Object.keys(externe)).forEach(function(cleT) {
        if (vues[cleT] || _nomDeBase(cleT) !== 'fichiersTravaux' || _estCleDuDemo(cleT)) return;
        vues[cleT] = true;
        var cleC = cleT.replace('fichiersTravaux', 'corbeilleFichiers');
        var aLaCorbeille = {};
        [local[cleC], externe[cleC]].forEach(function(liste) {
            if (Array.isArray(liste)) liste.forEach(function(e) { if (_aUnId(e)) aLaCorbeille[e.id] = true; });
        });
        if (Object.keys(aLaCorbeille).length === 0) return;
        if (res.ajouts[cleT]) {
            res.ajouts[cleT] = res.ajouts[cleT].filter(function(e) { return !aLaCorbeille[e.id]; });
            if (res.ajouts[cleT].length === 0) delete res.ajouts[cleT];
        }
        res.conflits = res.conflits.filter(function(c) {
            return !(c.cle === cleT && c.id !== undefined && aLaCorbeille[c.id]);
        });
        var aRetirer = (Array.isArray(local[cleT]) ? local[cleT] : [])
            .filter(function(e) { return _aUnId(e) && aLaCorbeille[e.id]; })
            .map(function(e) { return e.id; });
        if (aRetirer.length > 0) res.versLaCorbeille[cleT] = aRetirer;
    });
}

/**
 * #1182 — les copies dont la fusion prend la version de l'autre codex : venues de l'autre, ou
 * leur conflit tranché pour l'autre. Leur fichier (et leur vignette) vient avec elles.
 * @returns {Object<string, boolean>} ids
 */
function _copiesPrisesDeLAutre(analyse, choix) {
    var ids = {};
    Object.keys(analyse.ajouts).forEach(function(nomCle) {
        if (!_estListeDeFichiers(nomCle)) return;
        analyse.ajouts[nomCle].forEach(function(e) { ids[e.id] = true; });
    });
    analyse.conflits.forEach(function(c) {
        if (c.id !== undefined && _estListeDeFichiers(c.cle) && choix[_cleDuConflit(c)] === 'externe') ids[c.id] = true;
    });
    return ids;
}

/**
 * #1182 — la valeur d'une clé après la fusion (fonction pure), calculée sur la valeur LUE dans la
 * file de la clé (db.modifier) : un geste fait pendant la fusion n'est pas écrasé.
 * @param {string} cle
 * @param {*} lue - la valeur d'ici au moment d'écrire (null si absente)
 * @param {Object} externe - les données du codex externe
 * @param {Object} analyse - rendue par _analyserFusion
 * @param {Object<string, 'local'|'externe'>} choix - par _cleDuConflit ; sans choix, ici
 * @param {Object<string, boolean>} [manquants] - copies prises de l'autre dont le fichier n'a pas
 *   pu venir : marquées « manquant », comme à l'ouverture
 * @returns {*} la valeur à écrire, ou undefined : rien à écrire
 */
function _valeurApresFusion(nomCle, lue, externe, analyse, choix, manquants) {
    var valeur = _valeurApresFusionDeLaCle(nomCle, lue, externe, analyse, choix, manquants);
    return nomCle === 'preferencesUtilisateur' ? _raiEtSoloRestentCeuxDIci(valeur, lue) : valeur;   // #1118
}

function _valeurApresFusionDeLaCle(nomCle, lue, externe, analyse, choix, manquants) {
    manquants = manquants || {};
    if (_estCleDeLaPalette(nomCle)) {
        return _coteDeLaPalette(analyse, choix) === 'externe'
            ? _valeurDeLaPalette(nomCle, externe[nomCle], lue, analyse.palette.aSoi)
            : _valeurDeLaPalette(nomCle, lue, externe[nomCle], analyse.palette.aSoi);
    }
    // 1.290, lot B : avant la règle des clés venues entières (un dossier ouvert ici pendant la fusion n'est pas écrasé).
    if (nomCle === CLE_DES_DOSSIERS && analyse.dossiers) return _valeurDesDossiers(lue, externe, analyse, choix);
    if (nomCle === CLE_DU_REGISTRE && analyse.registre) return _valeurDuRegistre(lue, externe, analyse, choix);   // lot C des suivis
    if (_estContenuDeTableau(nomCle)) return _valeurDuContenuDeTableau(nomCle, lue, externe, analyse, choix);   // tableau blanc, lot B
    if (analyse.importees.indexOf(nomCle) !== -1) {
        return (lue === null || lue === undefined) ? externe[nomCle] : undefined;
    }
    if (choix[nomCle] === 'externe' && analyse.conflits.some(function(c) { return c.cle === nomCle && c.id === undefined; })) {
        return externe[nomCle];
    }
    if (analyse.parContenu[nomCle]) {
        var regle = _regleParContenu(nomCle, [], externe[nomCle]);
        return _unionParContenu(Array.isArray(lue) ? lue : [], externe[nomCle], regle);
    }
    if (analyse.presences && analyse.presences[nomCle]) return _valeurDesPresences(nomCle, lue, externe[nomCle], choix);   // #1395
    if (_a(analyse.vignettes, nomCle)) {
        return _copiesPrisesDeLAutre(analyse, choix)[analyse.vignettes[nomCle]] ? externe[nomCle] : undefined;
    }

    var ajouts = analyse.ajouts[nomCle] || [];
    var remplaces = {};
    analyse.conflits.forEach(function(c) {
        if (c.cle === nomCle && c.id !== undefined && choix[_cleDuConflit(c)] === 'externe') remplaces[c.id] = true;
    });
    var retires = {};
    (analyse.versLaCorbeille[nomCle] || []).forEach(function(id) { retires[id] = true; });
    if (ajouts.length === 0 && Object.keys(remplaces).length === 0 && Object.keys(retires).length === 0) return undefined;

    var deLAutre = {};
    var idDe = function(e) { return _identDe(nomCle, e); };   // 1.299, lot B bis : le DA pour un élève
    (Array.isArray(externe[nomCle]) ? externe[nomCle] : []).forEach(function(e) { var i = idDe(e); if (i !== undefined && !_a(deLAutre, i)) deLAutre[i] = e; });
    var fichiers = _estListeDeFichiers(nomCle);
    function venu(e) {
        if (!fichiers || !manquants[e.id]) return e;
        var copie = Object.assign({}, e);
        copie.blobStatut = 'manquant';
        return copie;
    }

    var liste = (Array.isArray(lue) ? lue : []).filter(function(e) { var i = idDe(e); return !(i !== undefined && retires[i]); });
    var remplace = {};
    liste = liste.map(function(e) {
        var i = idDe(e);
        if (i === undefined || !remplaces[i] || remplace[i] || !deLAutre[i]) return e;
        remplace[i] = true;
        return venu(deLAutre[i]);
    });
    var ici = {};
    liste.forEach(function(e) { var i = idDe(e); if (i !== undefined) ici[i] = true; });
    ajouts.forEach(function(e) {
        var i = idDe(e);
        if (ici[i]) return;
        ici[i] = true;
        liste.push(venu(e));
    });
    return liste;
}

/** Les clés que la fusion écrit ; la corbeille avant les travaux (une copie y arrive avant de partir). */
function _clesAEcrire(analyse, choix) {
    var cles = {};
    analyse.importees.forEach(function(c) { cles[c] = true; });
    Object.keys(analyse.ajouts).forEach(function(c) { cles[c] = true; });
    Object.keys(analyse.parContenu).forEach(function(c) { cles[c] = true; });
    Object.keys(analyse.vignettes).forEach(function(c) { cles[c] = true; });
    Object.keys(analyse.versLaCorbeille).forEach(function(c) { cles[c] = true; });
    analyse.conflits.forEach(function(c) {
        if (c.cle !== CLE_DE_LA_PALETTE && choix[_cleDuConflit(c)] === 'externe') cles[c.cle] = true;
    });
    analyse.palette.aEcrire[_coteDeLaPalette(analyse, choix)].forEach(function(c) { cles[c] = true; });   // #1183
    if (analyse.dossiers && analyse.dossiers.etat === 'fusion') cles[CLE_DES_DOSSIERS] = true;   // 1.290, lot B : recalculée à l'écriture
    if (analyse.registre && analyse.registre.change) cles[CLE_DU_REGISTRE] = true;   // lot C des suivis : recalculée à l'écriture
    // Tableau blanc, lot B : le contenu d'un tableau s'écrit avec sa fiche, et AVANT elle (une fiche n'apparaît jamais
    // sans son contenu, même si l'écriture s'arrête entre les deux).
    Object.keys(analyse.tableaux || {}).forEach(function(c) {
        var lien = analyse.tableaux[c];
        if (lien.venu || choix[_cleDuConflit({ cle: lien.liste, id: lien.id })] === 'externe') cles[c] = true;
    });
    var rang = function(c) { return _nomDeBase(c) === 'corbeilleFichiers' || _estContenuDeTableau(c) ? 0 : 1; };
    return Object.keys(cles).sort(function(a, b) { return rang(a) - rang(b); });
}

/* ----- Les mots ----- */

/**
 * « 14 évaluations, 14 annotations et le rythme de travail » : les comptes dans l'ordre de
 * MOTS_DES_ELEMENTS, puis les noms (#1186 : ce qui n'est pas compté est nommé, par
 * LIBELLES_DES_CLES, au lieu de « N autres données ») ; '' si rien.
 */
function _direLesComptes(bilan) {
    var parties = [];
    Object.keys(MOTS_DES_ELEMENTS).forEach(function(k) {
        var c = bilan.comptes[k];
        if (c > 0) parties.push(c + ' ' + MOTS_DES_ELEMENTS[k][c > 1 ? 1 : 0]);
    });
    bilan.noms.forEach(function(nom) { if (parties.indexOf(nom) === -1) parties.push(nom); });
    if (parties.length <= 1) return parties.join('');
    return parties.slice(0, -1).join(', ') + ' et ' + parties[parties.length - 1];
}

function _nouveauBilan() { return { comptes: {}, noms: [], n: 0 }; }

/** Des éléments d'une liste : comptés si la liste a ses mots, sinon nommés avec leur nombre. */
function _compter(bilan, nomCle, n) {
    if (n <= 0) return;
    var base = _baseDesMots(nomCle);
    if (_a(MOTS_DES_ELEMENTS, base)) bilan.comptes[base] = (bilan.comptes[base] || 0) + n;
    else bilan.noms.push(_libelleDeLaCle(nomCle) + ' (' + n + ')');
    bilan.n += n;
}

/** Une clé venue entière : ses éléments si c'est une liste qui a ses mots, sinon son nom. Une valeur vide n'apporte rien. */
function _compterLaCleEntiere(bilan, nomCle, v) {
    if (_familleDeLaCle(nomCle) === 'vignette') return;
    if (v === null || v === undefined || (typeof v === 'object' && Object.keys(v).length === 0)) return;
    if (_a(MOTS_DES_ELEMENTS, _baseDesMots(nomCle)) && Array.isArray(v)) { _compter(bilan, nomCle, v.length); return; }
    bilan.noms.push(_libelleDeLaCle(nomCle));
    bilan.n += 1;
}

/** Une rangée tranchée pour l'autre codex : un élément compté, sinon la clé nommée. */
function _compterLaVersionRetenue(remplacees, c) {
    // 1.290, lot B : les réglages d'un service d'aide ne sont pas un dossier.
    if (_estConflitDeDossiers(c) && String(c.id).indexOf('S|') === 0) { remplacees.noms.push('les réglages d\'un service d\'aide'); remplacees.n += 1; return; }
    if (_estConflitDePresences(c)) { _compter(remplacees, 'seancesDePresences', 1); return; }   // #1395 : une séance, pas une fiche
    if (c.id !== undefined) _compter(remplacees, c.cle, 1);
    else { remplacees.noms.push(_libelleDeLaCle(c.cle)); remplacees.n += 1; }
}

/**
 * #1182 — ce qui entre, en mots d'utilisateur. Les vignettes ne comptent pas : elles suivent
 * leur copie. #1186 : une clé entière est nommée (« le rythme de travail »).
 * @returns {{venues: string, nbVenues: number, remplacees: string, nbRemplacees: number,
 *   versLaCorbeille: string, nbVersLaCorbeille: number}}
 */
function _direCeQuiEntre(analyse, externe, choix) {
    var venues = _nouveauBilan();
    var remplacees = _nouveauBilan();
    var corbeille = _nouveauBilan();
    Object.keys(analyse.ajouts).forEach(function(nomCle) { _compter(venues, nomCle, analyse.ajouts[nomCle].length); });
    Object.keys(analyse.parContenu).forEach(function(nomCle) { _compter(venues, nomCle, analyse.parContenu[nomCle].ajouts); });
    analyse.importees.forEach(function(nomCle) { _compterLaCleEntiere(venues, nomCle, externe[nomCle]); });
    // #1183 : rien de réglé ici, la palette de l'autre codex vient entière, sans question.
    if (!analyse.palette.question && analyse.palette.sens === 'externe') { venues.noms.push(_libelleDeLaCle(CLE_DE_LA_PALETTE)); venues.n += 1; }
    _compterLApportDesDossiers(venues, analyse);   // 1.290, lot B
    _compterLApportDuRegistre(venues, analyse);    // lot C des suivis
    analyse.conflits.forEach(function(c) {
        if (choix[_cleDuConflit(c)] === 'externe') _compterLaVersionRetenue(remplacees, c);
    });
    Object.keys(analyse.versLaCorbeille).forEach(function(nomCle) { _compter(corbeille, nomCle, analyse.versLaCorbeille[nomCle].length); });
    return {
        venues: _direLesComptes(venues), nbVenues: venues.n,
        remplacees: _direLesComptes(remplacees), nbRemplacees: remplacees.n,
        versLaCorbeille: _direLesComptes(corbeille), nbVersLaCorbeille: corbeille.n
    };
}

/* ----- Ce que la fenêtre de fusion montre (#1186) ----- */

/** Le nom d'un tampon : celui d'un tampon personnalisé, sinon celui du catalogue de la palette. */
function _nomDuTampon(id, ici, labas) {
    var perso = [ici, labas].find(function(v) { return v && typeof v === 'object' && typeof v.nom === 'string' && v.nom; });
    var catalogue = (window.travauxOutils && Array.isArray(window.travauxOutils.AUTOCOLLANTS)) ? window.travauxOutils.AUTOCOLLANTS : [];
    var t = perso || catalogue.find(function(a) { return a && a.id === id; });
    return t && t.nom ? 'Tampon « ' + t.nom + ' »' : id;
}

/** Une grille en cours dit son nom : ses entrées (`doc`, `liens`…) ne parlent à personne. */
function _coteDeLaGrilleEnCours(v) {
    return { texte: v && v.nomSaisi ? '« ' + v.nomSaisi + ' »' : 'Grille sans nom', detail: '' };
}

/**
 * #1186 — LA table des libellés : le titre d'une rangée et le nom de ce qui arrive en entier.
 * Par nom de base (sans trimestre). `nom` : la clé entière, avec son article (il se lit dans une
 * énumération) ; `ou` : où elle se règle ; `titre` : le titre de sa rangée, si ce n'est pas `nom` ;
 * `unite` : le nom d'une de ses entrées (« 1 autre réglage identique ») ; `entrees` : le libellé
 * d'une entrée d'une clé-objet, table ou fonction ; `cote` : ce que dit un côté de la rangée, quand
 * ses entrées ne se lisent pas. Une clé ou une entrée inconnue garde son nom technique, jamais d'erreur.
 */
var LIBELLES_DES_CLES = {
    preferencesRythme: { nom: 'le rythme de travail', ou: 'Rythme de travail', unite: 'réglage',
        entrees: { dateObjectif: 'Date objectif (remise)', heureObjectif: 'Heure objectif (remise)' } },
    // #1183 (20 déc. 2026) : la palette d'un bloc. Ses textes (`retroactionsObservations`) et ses retouches
    // (`personnalisationObservations`) n'ont plus de rangée à eux ; « tes tampons personnalisés » nomme maintenant les
    // définitions (`tamponsPersonnalises`, liste à `id`), dites « « tamponsPersonnalises » » jusque-là. Mots validés par
    // Grégoire le 20 déc. 2026 (RAPPORT-2026-12-20-lot-B-palette-des-tampons.md, B-1 à B-6).
    paletteDeTampons: { nom: 'ta palette de tampons', ou: 'Annotation › Tampons' },
    tamponsPersonnalises: { nom: 'tes tampons personnalisés', ou: 'Annotation › Tampons', unite: 'tampon' },
    // Tampons d'observation, lot 1 (24 nov. 2026) : une DONNÉE, pas un réglage de l'appareil (elle n'est pas dans
    // REGLAGES_DE_L_APPAREIL). Mots acceptés par Grégoire le 24 nov. 2026 (TEXTES-2026-11-24-tampons-observation-lot-1.md).
    categoriesObservation: { nom: 'tes catégories de tampons d\'observation', ou: 'Annotation › Tampons', unite: 'catégorie' },
    // Lot A de la 1.275 (14 déc. 2026) : les tampons à soi supprimés, gardés sous leur dernier nom (traces d'apprentissage).
    // Une DONNÉE (hors REGLAGES_DE_L_APPAREIL). Mots PROPOSÉS (TEXTES-2026-12-14-traces-apprentissage.md, T13).
    tamponsRetires: { nom: 'les noms de tes tampons supprimés', ou: 'Annotation › Tampons', unite: 'tampon', entrees: _nomDuTampon },
    grilleEnChantier: { nom: 'la grille que tu construis à l’accueil', ou: 'Accueil › Construire une grille' },
    cartoucheEnChantier: { nom: 'la cartouche que tu construis à l’accueil', ou: 'Accueil › Construire une cartouche' },
    carteEnChantier: { nom: 'le cours que tu planifies à l’accueil', ou: 'Accueil › Planifier un cours' },
    echelleEnChantier: { nom: 'l’échelle que tu construis à l’accueil', ou: 'Accueil › Construire une échelle' },
    productionEnChantier: { nom: 'la production que tu prépares à l’accueil', ou: 'Accueil › Préparer une production' },
    receptionEnChantier: { nom: 'la production que tu reçois à l’accueil', ou: 'Accueil › Recevoir les productions' },
    brouillonDissection: { nom: 'ta grille en cours dans « Apporter mon matériel »', titre: 'Ta grille en cours',
        ou: 'Conception › Apporter mon matériel', cote: _coteDeLaGrilleEnCours },
    // Lot « Le devis ministériel » (28 nov. 2026) : la réserve des devis numérisés, une liste à `id` (la fusion la
    // traite devis par devis). Mots de travail, à relire (TEXTES-2026-11-28-devis-ministeriel.md).
    devisMinisteriels: { nom: 'tes devis ministériels', ou: 'Conception › Apporter mon matériel', unite: 'devis' },
    // Bibliothèque IA (22 déc. 2026) : les copies et les skills reçus, une liste à `id` (la fusion la traite skill par
    // skill) ; la case « Offrir dans la section » et l'étoile « Par défaut », un OBJET (d'un bloc, ici ou l'autre).
    // Mots PROPOSÉS (RAPPORT-2026-12-22-bibliotheque-ia.md).
    bibliothequeSkillsIA: { nom: 'tes skills IA', ou: 'Conception › Skills IA', unite: 'skill' },
    // Tableau blanc, lot C2 (28 déc. 2026) : les tableaux modèles, une liste à `id` (la fusion la traite modèle par
    // modèle, et le contenu de chacun suit sa fiche : `_lierLesTableaux`). Mots PROPOSÉS (rapport du lot C2-a).
    bibliothequeTableaux: { nom: 'tes tableaux modèles', ou: 'Tableau blanc › Bibliothèque de tableaux', unite: 'tableau modèle' },
    // Tableau blanc, lot E2-a (31 déc. 2026) : les signes gardés depuis l'atelier, une liste à `id` (la fusion la traite
    // signe par signe) ; le rangement de la palette et la surface de l'atelier, deux OBJETS (d'un bloc, ici ou l'autre).
    // Mots PROPOSÉS (RAPPORT-2026-12-31-tableau-blanc-lot-E2-a.md).
    signesTableauBlanc: { nom: 'tes signes du tableau blanc', ou: 'Tableau blanc › Signes', unite: 'signe' },
    signesReglages: { nom: 'le rangement de ta palette de signes', ou: 'Tableau blanc › Signes › Signes et catégories' },
    signesAtelier: { nom: 'ce que tu as laissé dans l’atelier de signes', ou: 'Tableau blanc › Signes › Atelier de signes' },
    reglagesSkillsIA: { nom: 'les réglages de tes skills IA', ou: 'Conception › Skills IA', unite: 'réglage' },
    // Orthopédagogie, lot 1 (2 déc. 2026) : un OBJET (pas une liste à `id`) : la fusion le traite d'un bloc, ici ou
    // l'autre. Mots PROPOSÉS (TEXTES-2026-12-02-ortho-lot-1.md, T100 et T101).
    // Le mot du service vient du point unique (js/mots-nature.js), lu au moment de le dire (un accesseur : rien au chargement).
    dossiersService: { get nom() { return 'les dossiers de ton ' + motsNature('service').objetLong; },
        get ou() { return 'Menu › ' + motsNature('services-aide').nomVue; }, unite: 'dossier' },
    // #1195 (1.286) : la grille de dépistage du trimestre, un OBJET { grilleId, nom } : d'un bloc, ici ou l'autre ;
    // la fusion dit le `nom`. Mots PROPOSÉS (RAPPORT-2026-12-22-lot-B-ce-qui-reste.md).
    grilleDepistage: { nom: 'la grille choisie pour le dépistage', ou: 'Suivi › Dépistage', unite: 'réglage' },
    interventions: { nom: 'les interventions' },
    // Lot 2 « Par standards » (21 nov. 2026) : une liste où l'on ajoute (une annulation est une entrée de plus) ; la fusion
    // en fait l'union, sans conflit. Mots PROPOSÉS (TEXTES-2026-11-21-par-standards-lot-2.md, H2).
    inscriptionsCibles: { nom: 'les inscriptions sur les cibles', unite: 'inscription' },   // K2' (complément 9 h 17)
    // La note retenue (8 déc. 2026) : un objet { [da]: entrée }. Mots PROPOSÉS (rapport du 8 déc.).
    notesRetenues: { nom: 'les notes que tu as fixées', unite: 'note' },
    // Les notes livrées (24 déc. 2026), inscrites à « Clore » : un objet { [da]: entrée }. Mots validés par Grégoire le 24 déc. 2026, 10 h 21 (rapport du lot E, N12).
    notesLivrees: { nom: 'les notes finales livrées', unite: 'note' },
    // Les notes changées par une correction de Luciole (25 déc. 2026) : un objet { [da]: entrée }. Mot validé par Grégoire le 25 déc. 2026, 14 h 21 (rapport du lot, M7).
    notesChangees: { nom: 'la liste des notes changées par une correction', unite: 'note' }
};

function _majuscule(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

/** Le nom d'une clé dans une énumération (« le rythme de travail »), sinon « « nomTechnique » ». */
function _libelleDeLaCle(nomCle) {
    var l = LIBELLES_DES_CLES[_nomDeBase(nomCle)];
    return l ? l.nom : '« ' + _nomDeBase(nomCle) + ' »';
}

function _libelleDeLEntree(nomCle, entree, ici, labas) {
    var l = LIBELLES_DES_CLES[_nomDeBase(nomCle)];
    var e = l && l.entrees;
    if (typeof e === 'function') return e(entree, ici, labas);
    return (e && e[entree]) || entree;
}

function _heure(d) { return d.getHours() + ' h ' + String(d.getMinutes()).padStart(2, '0'); }

/** « 30 octobre 2026 », ou « 29 octobre 2026 à 17 h 45 » avec l'heure. */
function _dateLongue(iso, avecHeure) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso);
    var jour = window.dateEnLettres(d, { day: 'numeric', month: 'long', year: 'numeric' });
    return avecHeure ? jour + ' à ' + _heure(d) : jour;
}

/** « 27 oct. à 14 h 18 » (l'année quand ce n'est pas celle-ci). */
function _dateCourte(iso) {
    var d = new Date(iso);
    if (!iso || isNaN(d.getTime())) return 'date inconnue';
    var annee = d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : '';
    return d.getDate() + ' ' + d.toLocaleDateString('fr-CA', { month: 'short' }) + annee + ' à ' + _heure(d);
}

function _texteCourt(s) {
    if (s === '') return 'vide';
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return _dateLongue(s + 'T12:00:00', false);
    return '« ' + (s.length > 60 ? s.slice(0, 57) + '…' : s) + ' »';
}

/** Une valeur dite en peu de mots ; « absente » quand l'entrée manque de ce côté. */
function _valeurCourte(v) {
    if (v === undefined || v === null) return 'absente';
    if (typeof v === 'boolean') return v ? 'oui' : 'non';
    if (typeof v === 'number') return window.formaterNombre ? window.formaterNombre(v) : String(v);
    if (typeof v === 'string') return _texteCourt(v);
    if (Array.isArray(v)) return v.length + (v.length > 1 ? ' éléments' : ' élément');
    if (typeof v.nom === 'string' && v.nom) return '« ' + v.nom + ' »';
    var n = Object.keys(v).length;
    return n + (n > 1 ? ' propriétés' : ' propriété');
}

function _estObjetSimple(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }

/** Les entrées présentes d'un côté ou de l'autre (ordre d'ici, puis celles de là-bas). */
function _entreesDesDeux(ici, labas) { return Object.keys(Object.assign({}, ici, labas)); }

var MOTS_DES_PROPRIETES = { imageBase64: 'image', image: 'image', nom: 'nom', couleur: 'couleur', texte: 'texte' };

/** « Diffère par : image » quand deux objets se disent pareil (même nom) mais diffèrent. */
function _differePar(a, b) {
    if (!_estObjetSimple(a) || !_estObjetSimple(b)) return '';
    var mots = _entreesDesDeux(a, b).filter(function(p) { return _jsonStable(a[p]) !== _jsonStable(b[p]); })
        .map(function(p) { return MOTS_DES_PROPRIETES[p] || p; });
    return mots.length ? 'Diffère par : ' + mots.join(', ') : '';
}

/** « 1 autre réglage identique », « 2 autres réglages identiques » ; le nom suit la clé (`unite`). */
function _direLesIdentiques(n, unite) {
    if (n <= 0) return '';
    var u = unite || 'élément';
    return n > 1 ? n + ' autres ' + u + 's identiques' : '1 autre ' + u + ' identique';
}

/**
 * #1186 — un conflit de clé entière, de chaque côté. Une clé-objet dit les entrées qui changent
 * (« absente » quand une entrée manque) et « N autres réglages identiques » ; une entrée seule
 * devient le titre de la rangée. Pas de date : « La plus récente » ne se dit pas.
 */
function _decrireLaCle(nomCle, ici, labas) {
    var l = LIBELLES_DES_CLES[_nomDeBase(nomCle)] || {};
    var titre = l.titre || _majuscule(_libelleDeLaCle(nomCle));
    if (l.cote) return { titre: titre, qui: l.ou || '', ici: l.cote(ici), autre: l.cote(labas), recente: null };
    if (!_estObjetSimple(ici) || !_estObjetSimple(labas)) {
        return { titre: titre, qui: l.ou || '',
            ici: { texte: _valeurCourte(ici), detail: '' }, autre: { texte: _valeurCourte(labas), detail: '' }, recente: null };
    }
    var toutes = _entreesDesDeux(ici, labas);
    var diff = toutes.filter(function(e) { return _jsonStable(ici[e]) !== _jsonStable(labas[e]); });
    var premiere = diff[0];
    var nomEntree = _libelleDeLEntree(nomCle, premiere, ici[premiere], labas[premiere]);
    var identiques = toutes.length - diff.length;
    var reste = [
        diff.length > 1 ? (diff.length - 1) + (diff.length > 2 ? ' autres différences' : ' autre différence') : '',
        _direLesIdentiques(identiques, l.unite)
    ];
    var cote = function(v, w) {
        var texte = (diff.length > 1 ? nomEntree + ' : ' : '') + _valeurCourte(v);
        return { texte: texte, detail: [_differePar(v, w)].concat(reste).filter(Boolean).join(' · ') };
    };
    return {
        titre: diff.length > 1 ? titre : nomEntree,
        qui: diff.length > 1 ? (l.ou || '') : titre,
        ici: cote(ici[premiere], labas[premiere]), autre: cote(labas[premiere], ici[premiere]), recente: null
    };
}

/** La production et l'élève d'un élément (jamais dans un rapport). */
function _nomsDeLElement(nomCle, e, donnees) {
    var prefixe = (/^([aeh]\d{4})_/.exec(nomCle) || [])[1];
    function cleDe(nom) { return prefixe ? prefixe + '_' + nom : nom; }
    function trouver(nom, champ, valeur) {
        var liste = donnees[cleDe(nom)];
        return (valeur && Array.isArray(liste)) ? liste.find(function(x) { return x && x[champ] === valeur; }) : null;
    }
    var p = e.productionNom ? null : trouver('productions', 'id', e.productionId);
    var et = e.etudiantNom ? null : trouver('groupeEtudiants', 'da', e.etudiantDA);
    return {
        production: e.productionNom || (p && (p.titre || p.nom)) || '',
        eleve: e.etudiantNom || (et ? [et.prenom, et.nom].filter(Boolean).join(' ') : '')
    };
}

function _dateDe(e) {
    return (e && (e.dateModification || e.dateEvaluation || e.dateCreation || e.dateImport)) || '';
}

/** La plus récente des deux dates : 'local', 'externe', ou null (une date manque, ou elles sont égales). */
function _laPlusRecente(dIci, dLabas) {
    var a = dIci ? new Date(dIci).getTime() : NaN;
    var b = dLabas ? new Date(dLabas).getTime() : NaN;
    if (isNaN(a) || isNaN(b) || a === b) return null;
    return a > b ? 'local' : 'externe';
}

function _estAnnotee(nomCle, id, donnees) {
    var prefixe = (/^([aeh]\d{4})_/.exec(nomCle) || [])[1];
    var liste = donnees[(prefixe ? prefixe + '_' : '') + 'annotationsTravaux'];
    return Array.isArray(liste) && liste.some(function(a) {
        return a && a.fichierId === id && _estObjetSimple(a.pages) && Object.keys(a.pages).length > 0;
    });
}

/** Un côté d'un élément : une copie dit la date de son fichier, sa taille, annotée ou non ; une évaluation, sa note si elle diffère. */
function _coteDeLElement(nomCle, e, autre, donnees) {
    if (!e) return { texte: 'absente', detail: '' };
    if (_estListeDeFichiers(nomCle)) {
        var taille = (typeof e.tailleFichier === 'number' && window.TailleFichier) ? window.TailleFichier.dire(e.tailleFichier) : '';
        return { texte: 'Fichier du ' + _dateCourte(_dateDe(e)),
            detail: [taille, _estAnnotee(nomCle, e.id, donnees) ? 'annotée' : 'sans annotation'].filter(Boolean).join(' · ') };
    }
    var note = (_nomDeBase(nomCle) === 'evaluationsSauvegardees' && autre && autre.noteFinale !== e.noteFinale)
        ? 'Note : ' + _valeurCourte(e.noteFinale) : '';
    if (_regleDeLaListeAContenu(nomCle)) return { texte: 'Modifié le ' + _dateCourte(_dateDe(e)), detail: '' };   // un tableau, un modèle
    return { texte: 'Modifiée le ' + _dateCourte(_dateDe(e)), detail: note };
}

/** #1186 — un conflit d'élément (même id, différent des deux côtés), de chaque côté. */
/** 1.299, lot B bis — les mots des renseignements d'une fiche d'élève, pour dire par quoi deux fiches diffèrent. */
var MOTS_DE_LA_FICHE_D_ELEVE = {
    nom: 'nom', prenom: 'prénom', groupe: 'groupe', programme: 'programme', sa: 'services adaptés', caf: 'mesure d\'aide',
    coursId: 'cours', dateArrivee: 'date d\'arrivée'
};

/** La rangée d'un élève dont la fiche diffère des deux côtés : son nom, et par quoi les fiches diffèrent. */
function _decrireLEleve(eIci, eLabas) {
    var e = eIci || eLabas;
    var mots = [];
    Object.keys(Object.assign({}, eIci, eLabas)).forEach(function(champ) {
        if (_jsonStable((eIci || {})[champ]) === _jsonStable((eLabas || {})[champ])) return;
        var mot = MOTS_DE_LA_FICHE_D_ELEVE[champ] || 'autres renseignements';
        if (mots.indexOf(mot) === -1) mots.push(mot);
    });
    var detail = mots.length ? 'Diffère par : ' + mots.join(', ') : '';
    return {
        titre: 'Élève : ' + ([e.prenom, e.nom].filter(Boolean).join(' ') || _daDe(e)), qui: '',
        ici: { texte: 'La fiche d\'ici', detail: detail }, autre: { texte: 'La fiche de l\'autre codex', detail: detail },
        recente: null
    };
}

function _decrireLElement(c, local, externe) {
    var trouver = function(liste) {
        return (Array.isArray(liste) ? liste : []).find(function(e) { return _identDe(c.cle, e) === c.id; });
    };
    var eIci = trouver(local[c.cle]);
    var eLabas = trouver(externe[c.cle]);
    if (_nomDeBase(c.cle) === CLE_DES_ELEVES) return _decrireLEleve(eIci, eLabas);
    var e = eIci || eLabas;
    var noms = _nomsDeLElement(c.cle, e, local);
    var mots = MOTS_DES_ELEMENTS[_nomDeBase(c.cle)];
    var sujet = mots ? _majuscule(mots[0]) : _majuscule(_libelleDeLaCle(c.cle));
    var objet = noms.production ? ' d\'« ' + noms.production + ' »' : ' — ' + (e.nomFichier || e.titre || e.nom || e.nomCours || String(e.id));
    return {
        titre: sujet + objet, qui: noms.eleve,
        ici: _coteDeLElement(c.cle, eIci, eLabas, local), autre: _coteDeLElement(c.cle, eLabas, eIci, externe),
        recente: _laPlusRecente(_dateDe(eIci), _dateDe(eLabas))
    };
}

/**
 * #1183 — la rangée de la palette des tampons : ce qu'elle emporte (sous le titre), et, de chaque côté, ce par quoi
 * les deux palettes diffèrent. Pas de date : une palette n'en porte pas.
 */
function _decrireLaPalette(local, externe) {
    var mots = [];
    _analyserLaPalette(local, externe).differe.forEach(function(c) {
        if (mots.indexOf(MOTS_DE_LA_PALETTE[c]) === -1) mots.push(MOTS_DE_LA_PALETTE[c]);
    });
    var detail = mots.length ? 'Diffère par : ' + mots.join(', ') : '';
    return {
        titre: _majuscule(_libelleDeLaCle(CLE_DE_LA_PALETTE)),
        qui: 'Les catégories et les tampons montrés, leur ordre, leurs couleurs, leurs raccourcis, leurs textes et leurs dessins : le tout ensemble.',
        ici: { texte: 'La palette de cet appareil', detail: detail },
        autre: { texte: 'La palette de l\'autre codex', detail: detail },
        recente: null
    };
}

/** #1186 — une rangée de la fenêtre : `cle` (celle des choix), son titre, et ses deux côtés. */
function _decrireLeConflit(c, local, externe) {
    var d = c.cle === CLE_DE_LA_PALETTE ? _decrireLaPalette(local, externe)
        : _estConflitDeDossiers(c) ? _decrireLeDossier(c, local, externe)
        : _estConflitDuRegistre(c) ? _decrireLeSuivi(c, local, externe)
        : _estConflitDePresences(c) ? _decrireLaSeance(c, local, externe)
        : (c.id === undefined ? _decrireLaCle(c.cle, local[c.cle], externe[c.cle]) : _decrireLElement(c, local, externe));
    d.cle = _cleDuConflit(c);
    return d;
}

/** Le haut de la fenêtre : ce qui viendra sans question (fort), puis ce qui est vrai de la fusion. */
function _phrasesDeLaFusion(analyse, externe) {
    var entre = _direCeQuiEntre(analyse, externe, {});
    var fort = [entre.venues
        ? 'Viendront de l\'autre codex, sans question : ' + entre.venues + '.'
        : 'Rien de neuf ne viendra de l\'autre codex sans question.'];
    if (entre.versLaCorbeille) fort.push('Iront à la corbeille, comme dans l\'autre codex : ' + entre.versLaCorbeille + '.');
    var fin = ['Rien n\'est effacé : ce qui n\'est qu\'ici est gardé.'];
    var verse = _direLeTravailVerse(analyse.travailVerse, false);   // 1.299, lot B
    if (verse) fin.push(verse);
    if (analyse.auxArchives > 0) fin.push('Les productions aux archives ici ne sont pas reprises.');
    if (analyse.calculees.length > 0) fin.push('Les indices seront recalculés après la fusion.');
    _direLesDossiers(analyse).forEach(function(l) { fin.push(l); });   // 1.290, lot B
    _direLeRegistre(analyse).forEach(function(l) { fin.push(l); });    // lot C des suivis
    return { fort: fort.join(' '), fin: fin.join(' ') };
}

/** « Codex du 29 octobre 2026 à 17 h 45 » (la date du manifeste), sinon son nom. */
function _direLaDateDuCodex(manifeste) {
    var m = manifeste || {};
    var d = m.dateDerniereModification || m.dateCreation;
    return d ? 'Codex du ' + _dateLongue(d, true) : (m.nom || 'L\'autre codex');
}

/** #1186 — ce que la fenêtre de fusion montre (fonction pure, sauf la lecture de cet appareil). */
function _modeleDeLaFenetre(analyse, local, externe, manifesteExterne) {
    var A = window.Appareil;
    return {
        phrases: _phrasesDeLaFusion(analyse, externe),
        conflits: analyse.conflits.map(function(c) { return _decrireLeConflit(c, local, externe); }),
        ici: { appareil: A ? A.libelle(A.ici()) : '', sous: 'Ton espace actuel' },
        autre: { appareil: A ? A.libelleDuManifeste(manifesteExterne) : '', sous: _direLaDateDuCodex(manifesteExterne) }
    };
}

/**
 * Recueille les choix de la fusion. Rien à fusionner : on le dit, sans fenêtre. Sinon, la fenêtre
 * à deux colonnes (codex-fusion-fenetre.js, #1186) : rien n'y est choisi d'office, « Fusionner »
 * attend un choix par rangée, « Annuler » n'écrit rien.
 * @returns {Promise<{choix: Object<string, 'local'|'externe'>, annule: boolean}>}
 */
async function _resoudreConflits(analyse, donneesLocales, donneesExternes, manifesteExterne) {
    // 1.299, lot B : du travail d'avant tout trimestre à verser, c'est quelque chose à fusionner.
    var aVerser = !!analyse.travailVerse && analyse.travailVerse.verses.length > 0;
    if (analyse.conflits.length === 0 && _clesAEcrire(analyse, {}).length === 0 && !aVerser) {
        // 1.290, lot B : des dossiers d'aide qu'on ne sait pas lire ne se mélangent pas, et ça se dit (les codex ne sont pas « identiques »).
        var sansMelange = _direLesDossiers(analyse);
        notifications.info(sansMelange.length ? 'Rien à fusionner. ' + sansMelange.join(' ') : 'Les deux codex sont identiques. Rien à fusionner.');
        return { choix: {}, annule: true };
    }
    return window.CodexFusionFenetre.ouvrir(_modeleDeLaFenetre(analyse, donneesLocales, donneesExternes, manifesteExterne));
}

/* ===============================
   EXPORT SÉLECTIF (Phase 3)
   =============================== */

/**
 * Détecte les trimestres disponibles dans un jeu de données.
 * Scanne les préfixes de clés pour trouver les trimestres (h2026_, a2025_, demo_, etc.).
 *
 * @param {Object} donnees - Objet clé/valeur (de IDB ou d'un codex)
 * @returns {string[]} Liste triée des préfixes de trimestre détectés (ex: ["a2025", "h2026"])
 */
function _detecterTrimestresDisponibles(donnees) {
    var prefixes = new Set();
    var cles = Object.keys(donnees);

    // Pattern : un préfixe de trimestre est [a|e|h|demo]NNNN_ ou "demo_"
    var regex = /^([aeh]\d{4}|demo)_/;

    for (var i = 0; i < cles.length; i++) {
        var match = cles[i].match(regex);
        if (match) {
            prefixes.add(match[1]);
        }
    }

    var liste = [];
    prefixes.forEach(function(p) { liste.push(p); });
    liste.sort();
    return liste;
}

/**
 * Filtre un jeu de données pour ne garder que les clés des trimestres sélectionnés
 * + les clés globales (sans préfixe de trimestre).
 *
 * @param {Object} donnees - Objet clé/valeur complet
 * @param {string[]} trimestresChoisis - Préfixes à inclure (ex: ["h2026"])
 * @param {boolean} [inclureGlobales=true] - Inclure les clés sans préfixe de trimestre
 * @returns {{donneesFiltrees: Object, stats: {total: number, gardees: number, exclues: number}}}
 */
function _filtrerDonneesPourExport(donnees, trimestresChoisis, inclureGlobales) {
    if (inclureGlobales === undefined) inclureGlobales = true;

    var regex = /^([aeh]\d{4}|demo)_/;
    var setTrimestres = new Set(trimestresChoisis);

    var donneesFiltrees = {};
    var gardees = 0;
    var exclues = 0;

    var cles = Object.keys(donnees);
    for (var i = 0; i < cles.length; i++) {
        var cle = cles[i];

        // Ignorer les clés internes du codex
        if (cle.startsWith('_codex_') || cle.startsWith('_')) {
            continue;
        }

        var match = cle.match(regex);
        if (match) {
            // Clé namespacée — garder si le trimestre est sélectionné
            if (setTrimestres.has(match[1])) {
                donneesFiltrees[cle] = donnees[cle];
                gardees++;
            } else {
                exclues++;
            }
        } else if (inclureGlobales) {
            // Clé globale (pas de préfixe de trimestre)
            donneesFiltrees[cle] = donnees[cle];
            gardees++;
        } else {
            exclues++;
        }
    }

    return {
        donneesFiltrees: donneesFiltrees,
        stats: { total: cles.length, gardees: gardees, exclues: exclues }
    };
}

/**
 * Filtre les chemins de fichiers travaux pour ne garder que ceux référencés
 * dans les données filtrées (via la clé fichiersTravaux du trimestre).
 *
 * @param {Object} donneesFiltrees - Données après filtrage par trimestre
 * @param {string[]} tousLesTravauxChemins - Liste complète des chemins travaux
 * @returns {string[]} Chemins à inclure dans l'export
 */
function _filtrerTravauxPourExport(donneesFiltrees, tousLesTravauxChemins) {
    // Collecter les IDs de fichiers référencés dans les données filtrées
    var idsRefereces = new Set();
    var cles = Object.keys(donneesFiltrees);
    for (var i = 0; i < cles.length; i++) {
        if (cles[i].includes('fichiersTravaux')) {
            var liste = donneesFiltrees[cles[i]];
            if (Array.isArray(liste)) {
                for (var j = 0; j < liste.length; j++) {
                    if (liste[j].id) idsRefereces.add(liste[j].id);
                }
            }
        }
    }

    if (idsRefereces.size === 0) return [];

    // Garder seulement les chemins dont l'ID est référencé
    return tousLesTravauxChemins.filter(function(chemin) {
        var nomFichier = chemin.replace(DOSSIER_TRAVAUX + '/', '');
        var pointIndex = nomFichier.lastIndexOf('.');
        var idFichier = pointIndex > 0 ? nomFichier.substring(0, pointIndex) : nomFichier;
        return idsRefereces.has(idFichier);
    });
}

/* ===============================
   FUSION DES TRAVAUX / BLOBS (Phase 3)
   =============================== */

/** L'id d'une copie d'après son chemin dans le codex (« travaux/FT_abc.pdf » → « FT_abc »). */
function _idDuChemin(chemin) {
    var nom = chemin.replace(DOSSIER_TRAVAUX + '/', '');
    var point = nom.lastIndexOf('.');
    return point > 0 ? nom.substring(0, point) : nom;
}

/**
 * Importe les fichiers des copies que la fusion prend de l'autre codex. Leurs fiches, elles, sont
 * écrites par la fusion (_ecrireLaFusion, #1182) : ici, seulement les fichiers.
 *
 * @param {JSZip} zipExterne - Instance JSZip du codex externe (de lireCodexExterne._zip)
 * @param {Object} donneesExternes - donnees.json du codex externe
 * @param {string[]} cheminsAImporter - Chemins des fichiers à importer (ex: "travaux/FT_abc.pdf")
 * @param {Function} [onProgression] - Callback optionnel (pourcentage, message)
 * @returns {Promise<{importes: number, ignores: number, erreurs: string[], manquants: Object<string, boolean>}>}
 *   `manquants` : les ids dont le fichier n'est pas venu
 */
async function _fusionnerTravaux(zipExterne, donneesExternes, cheminsAImporter, onProgression) {
    if (!cheminsAImporter || cheminsAImporter.length === 0) {
        return { importes: 0, ignores: 0, erreurs: [], manquants: {} };
    }

    var manquants = {};
    if (typeof travauxStockage === 'undefined') {
        console.warn('📂 Fusion : travauxStockage non disponible, blobs ignorés');
        cheminsAImporter.forEach(function(ch) { manquants[_idDuChemin(ch)] = true; });
        return { importes: 0, ignores: cheminsAImporter.length, erreurs: ['travauxStockage non disponible'], manquants: manquants };
    }

    // Un index id → fiche, depuis TOUTES les listes de fichiers, tous trimestres (H5, #1014,
    // #1182 : `.find` ne lisait que la première).
    var indexFT = {};
    _clesDesListesDeFichiers(Object.keys(donneesExternes), LISTES_DE_FICHIERS).forEach(function(c) {
        if (!Array.isArray(donneesExternes[c.cle])) return;
        donneesExternes[c.cle].forEach(function(f) {
            if (f && !indexFT[f.id]) indexFT[f.id] = f;
        });
    });

    var importes = 0;
    var ignores = 0;
    var erreurs = [];

    for (var i = 0; i < cheminsAImporter.length; i++) {
        var chemin = cheminsAImporter[i];

        var idFichier = _idDuChemin(chemin);
        manquants[idFichier] = true;

        try {
            var entree = zipExterne.file(chemin);
            if (!entree) {
                erreurs.push(chemin + ' : introuvable dans le ZIP');
                ignores++;
                continue;
            }

            var blobData = await entree.async('blob');

            // #614 (S9) — meme regle que le chemin « ouvrir » (:698-706) : un
            // codex recu d'un collegue peut contenir un blob deguise en PDF,
            // que travaux-visionneuse servirait ensuite. La fusion ecrit dans
            // le MEME store `fichiers` : elle valide avant de stocker.
            //
            // FAIL-CLOSED, la ou le chemin « ouvrir » est fail-open : un
            // module de validation absent ne vaut pas « validation reussie ».
            // Le message nomme la cause, pour ne pas faire passer un
            // chargement incomplet pour un fichier corrompu.
            var validerOctets = window.travauxImport && window.travauxImport.validerMagicBytes;
            if (typeof validerOctets !== 'function') {
                erreurs.push(chemin + ' : validation impossible (module travauxImport non charge)');
                ignores++;
                continue;
            }
            if (!(await window.travauxImport.validerMagicBytes(blobData))) {
                console.warn('📂 Fusion : blob refuse (magic bytes invalides) pour ' + idFichier);
                erreurs.push(chemin + ' : contenu refuse (pas une image ni un PDF)');
                ignores++;
                continue;
            }

            var meta = indexFT[idFichier];
            var etudiantDA = meta ? meta.etudiantDA : '';
            var productionId = meta ? meta.productionId : '';

            // #1236 : rangée avec le type de ses octets (JSZip rend un Blob sans type).
            await travauxStockage.stockerBlob(idFichier, await _avecLeTypeDeSesOctets(blobData), etudiantDA, productionId);
            delete manquants[idFichier];
            importes++;
        } catch (e) {
            erreurs.push(chemin + ' : ' + e.message);
            ignores++;
        }

        if (onProgression && i % 3 === 0) {
            onProgression(
                Math.round((i / cheminsAImporter.length) * 100),
                importes + '/' + cheminsAImporter.length + ' fichiers'
            );
            await _yield();
        }
    }

    return { importes: importes, ignores: ignores, erreurs: erreurs, manquants: manquants };
}

/* ===============================
   UTILITAIRES PRIVÉS
   =============================== */

/**
 * Vérifie si navigator.share supporte le partage de fichiers
 */
function _peutPartagerFichier(blob, nomFichier) {
    if (!navigator.canShare) return false;
    try {
        const fichier = new File([blob], nomFichier, { type: 'application/zip' });
        return navigator.canShare({ files: [fichier] });
    } catch (e) {
        return false;
    }
}

/**
 * Lit un File/Blob comme ArrayBuffer
 */
function _lireCommeArrayBuffer(fichier) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('Erreur de lecture du fichier'));
        reader.readAsArrayBuffer(fichier);
    });
}

/**
 * Échappe les caractères spéciaux pour usage dans un RegExp
 */
function _echapperRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Génère un nom de codex par défaut basé sur le contexte
 */
function _genererNomCodex() {
    const infoCours = db.getSync('infoCours', {});
    const trimestre = (typeof window.trimestreActif === 'string') ? window.trimestreActif : '';
    const parties = [];
    if (infoCours.nomCours) parties.push(infoCours.nomCours);
    if (trimestre) parties.push(trimestre.toUpperCase());
    return parties.length > 0 ? parties.join(' — ') : 'Mon codex';
}

/**
 * Génère un nom de fichier avec horodatage
 */
function _genererNomFichier(nomCodex) {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    const heure = `${pad(now.getHours())}h${pad(now.getMinutes())}`;
    const nomNettoye = nomCodex.replace(/[^a-zA-Z0-9àâéèêëïîôùûüçÀÂÉÈÊËÏÎÔÙÛÜÇ _-]/g, '').trim().replace(/\s+/g, '-');
    return `codex-${nomNettoye}-${date}-${heure}${EXTENSION_CODEX}`;
}

/**
 * #1186 — l'appareil et le navigateur du manifeste, par la lecture unique (appareil.js) ; leur
 * forme ne change pas : « Mac — Chrome », « Chrome 156 / macOS ».
 */
function _appareilPourLeManifeste() {
    return window.Appareil ? window.Appareil.pourLeManifeste() : { appareil: 'Inconnu', navigateur: 'Inconnu' };
}

/**
 * Obtient la version de l'application
 */
function _obtenirVersionApp() {
    if (typeof window.VERSION_MAJEURE === 'string') return window.VERSION_MAJEURE;
    return 'inconnue';
}

/**
 * Obtient le nom de l'auteur depuis le profil enseignant (#231).
 * Cascade : profilEnseignant (prenom+nom) → infoCours.enseignant (string)
 */
function _obtenirAuteur() {
    var profil = db.getSync('profilEnseignant', null);
    if (profil && (profil.prenom || profil.nom)) {
        return ((profil.prenom || '') + ' ' + (profil.nom || '')).trim();
    }
    var infoCours = db.getSync('infoCours', {});
    if (typeof infoCours?.enseignant === 'string' && infoCours.enseignant.trim()) {
        return infoCours.enseignant.trim();
    }
    return '';
}

/* ===============================
   INDICATEUR EN-TÊTE
   =============================== */

/**
 * Met à jour l'indicateur visuel dans l'en-tête.
 */
function _mettreAJourIndicateur() {
    // TODO Étape 1.3 : mettre à jour la pastille dans l'en-tête
    const indicateur = document.getElementById('codex-indicateur');
    if (!indicateur) return; // Le bouton n'existe pas encore

    if (!_etat.actif) {
        indicateur.classList.add('u-hide');
        return;
    }

    indicateur.classList.remove('u-hide');
    if (_etat.modificationsDepuis) {
        indicateur.textContent = '\u25C9'; // ◉
        indicateur.classList.add('codex-indicateur--modifie');
        indicateur.classList.remove('codex-indicateur--sauve');
    } else {
        indicateur.textContent = '\u25C9'; // ◉
        indicateur.classList.remove('codex-indicateur--modifie');
        indicateur.classList.add('codex-indicateur--sauve');
    }

    // Tooltip du bouton : résumé de l'état
    // Le statut du codex est affiché dans le menu (codex-menu-statut-haut),
    // pas en title natif (conflit avec data-tooltip personnalisé).
}

/* ===============================
   MENU EN-TÊTE
   =============================== */

var _menuOuvert = false;

/**
 * Ouvre/ferme le menu déroulant du codex
 */
function toggleMenu() {
    var menu = document.getElementById('codex-menu');
    if (!menu) return;

    _menuOuvert = !_menuOuvert;

    if (_menuOuvert) {
        // Actualiser les items selon l'état
        _actualiserMenu();
        menu.classList.remove('u-hide');
        // Fermer le menu si on clique ailleurs
        setTimeout(function() {
            document.addEventListener('click', _fermerMenuExterne);
        }, 0);
    } else {
        menu.classList.add('u-hide');
        document.removeEventListener('click', _fermerMenuExterne);
    }
}

function _fermerMenu() {
    var menu = document.getElementById('codex-menu');
    if (menu) menu.classList.add('u-hide');
    _menuOuvert = false;
    document.removeEventListener('click', _fermerMenuExterne);
}

function _fermerMenuExterne(e) {
    var controle = document.getElementById('codex-controle');
    if (controle && !controle.contains(e.target)) {
        _fermerMenu();
    }
}

/* ===============================
   COPIES ÉVALUÉES DEPUIS LE DERNIER CODEX (hors ligne, lot 1, Q9 ; 21 déc. 2026)
   =============================== */

/**
 * La dernière écriture connue d'une évaluation, en millisecondes, ou `null`.
 * Deux dates la disent : `dateEvaluation` (posée à la création) et `dateModification`
 * (posée quand l'évaluation est reprise dans « Évaluer » ou que sa rétroaction est retouchée).
 * La plus tardive des deux l'emporte.
 */
function _derniereEcritureDeLEvaluation(evaluation) {
    if (!evaluation || typeof evaluation !== 'object') return null;
    var dates = [evaluation.dateModification, evaluation.dateEvaluation]
        .map(function(d) { return typeof d === 'string' ? Date.parse(d) : NaN; })
        .filter(function(t) { return !isNaN(t); });
    return dates.length ? Math.max.apply(null, dates) : null;
}

/**
 * Combien d'évaluations ont été écrites après `dateDuCodex` (ISO) ? Fonction pure.
 * Date du codex absente ou illisible : 0. Une évaluation sans date n'est pas comptée.
 */
function _compterEvaluationsDepuis(evaluations, dateDuCodex) {
    var seuil = typeof dateDuCodex === 'string' ? Date.parse(dateDuCodex) : NaN;
    if (isNaN(seuil) || !Array.isArray(evaluations)) return 0;
    return evaluations.filter(function(e) {
        var ecrite = _derniereEcritureDeLEvaluation(e);
        return ecrite !== null && ecrite > seuil;
    }).length;
}

/** Les mots de la mention (HL6), ou une chaîne vide quand il n'y a rien à dire. */
function _direCopiesEvalueesDepuis(nombre) {
    if (!(nombre > 0)) return '';
    var suite = ' depuis ton dernier codex';
    return nombre === 1
        ? '1 production évaluée' + suite
        : nombre + ' productions évaluées' + suite;
}

/**
 * Le compte pour tout l'espace : chaque `<trimestre>_evaluationsSauvegardees`, tous groupes
 * confondus. Les clés de la démo (`demo_…`) et celles de l'appareil (`_…`) ne comptent pas.
 */
function _evaluationsDepuisLeDernierCodex() {
    if (!_etat.actif || !_etat.derniereSauvegarde) return 0;
    if (typeof db === 'undefined' || !db || typeof db.keysSync !== 'function') return 0;
    var total = 0;
    db.keysSync().forEach(function(nomCle) {
        if (!/_evaluationsSauvegardees$/.test(nomCle) || nomCle.charAt(0) === '_' || nomCle.indexOf('demo_') === 0) return;
        total += _compterEvaluationsDepuis(db.getSync(nomCle, []), _etat.derniereSauvegarde);
    });
    return total;
}

/** La ligne du menu Sauvegarder (HTML, mots fixes et un nombre), ou une chaîne vide. */
function _ligneCopiesEvalueesDepuis() {
    if (!_etat.modificationsDepuis) return '';
    var mots = _direCopiesEvalueesDepuis(_evaluationsDepuisLeDernierCodex());
    return mots ? '<div class="codex-statut-fichier" data-codex-copies-depuis>' + mots + '</div>' : '';
}

/**
 * Actualise la visibilité des items selon l'état du codex
 */
function _actualiserMenu() {
    // Bandeau de statut en haut du menu (#230)
    var statutHaut = document.getElementById('codex-menu-statut-haut');
    if (statutHaut) {
        if (_etat.actif) {
            var modifie = !!_etat.modificationsDepuis;
            var classePastille = modifie ? 'codex-statut-pastille--orange' : 'codex-statut-pastille--vert';
            var texteEtat = modifie ? 'Ton codex n\'a pas tes derniers changements' : 'Ton codex est à jour';
            // _etat.nom est saisi par l'utilisateur (renommage codex). echapper
            // pour eviter qu'un nom contenant <script> ou des attributs event-handler
            // ne soit injecte dans le DOM via innerHTML (XSS).
            var esc = (typeof window.echapperHtml === 'function')
                ? window.echapperHtml
                : function(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;'); };
            // Ligne d'info : dernier fichier enregistré
            var ligneInfo = '';
            if (_etat.derniereSauvegarde) {
                var d = new Date(_etat.derniereSauvegarde);
                var pad = function(n) { return String(n).padStart(2, '0'); };
                var dateStr = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
                var heureStr = pad(d.getHours()) + 'h' + pad(d.getMinutes());
                var nomNettoye = (_etat.nom || 'codex').replace(/[^a-zA-Z0-9àâéèêëïîôùûüçÀÂÉÈÊËÏÎÔÙÛÜÇ _-]/g, '').trim().replace(/\s+/g, '-');
                var nomFichierAffiche = 'codex-' + nomNettoye + '-' + dateStr + '-' + heureStr + EXTENSION_CODEX;
                ligneInfo = '<div class="codex-statut-fichier">Dernier fichier\u00a0: ' + esc(nomFichierAffiche) + '</div>';
            }
            statutHaut.innerHTML =
                '<div class="codex-statut-nom" data-action="Codex.actionRenommer" title="Cliquer pour renommer">' + esc(_etat.nom || 'Codex') + '</div>' +
                '<div class="codex-statut-etat"><span class="codex-statut-pastille ' + classePastille + '">\u25C9</span> ' + texteEtat + '</div>' +
                _ligneCopiesEvalueesDepuis() +
                ligneInfo;
            statutHaut.classList.remove('u-hide');
        } else {
            // Parcours 6 (mots validés par Grégoire le 8 nov. 2026, 14 h 47) : « Ouvrir » remplace
            // l'espace et « Nouveau codex » n'écrit rien ; c'est la mise à jour qui crée le codex.
            // Dessous, la phrase arrêtée par Grégoire le 9 nov. 2026 pour la vue simple ; dans ce menu depuis l'accueil unique.
            statutHaut.innerHTML = '<div class="codex-statut-etat">Pas encore de codex : « Mettre à jour le codex » en crée un avec tes données.</div><p class="codex-statut-phrase">Tes données restent dans ce navigateur. Enregistre-les dans un fichier, ton codex, pour ne pas les perdre et pour les rouvrir ailleurs.</p>';
            statutHaut.classList.remove('u-hide');
        }
    }

    var details = document.getElementById('codex-menu-details');
    var fermerItem = document.getElementById('codex-menu-fermer');
    if (details) {
        if (_etat.actif) details.classList.remove('u-hide');
        else details.classList.add('u-hide');
    }
    if (fermerItem) {
        if (_etat.actif) fermerItem.classList.remove('u-hide');
        else fermerItem.classList.add('u-hide');
    }
    var fusionnerItem = document.getElementById('codex-menu-fusionner');
    if (fusionnerItem) {
        if (_etat.actif) fusionnerItem.classList.remove('u-hide');
        else fusionnerItem.classList.add('u-hide');
    }
    var comparerItem = document.getElementById('codex-menu-comparer');
    if (comparerItem) {
        if (_etat.actif) comparerItem.classList.remove('u-hide');
        else comparerItem.classList.add('u-hide');
    }

    // Libellé canonique « Mettre à jour le codex » partout (D4, Grégoire, 26 sept. 2026 :
    // « Enregistré » ne veut plus dire qu'écrit dans l'application ; le codex a son verbe).
    // Sans fenêtre de choix, la mécanique (partage ou téléchargement d'un nouveau fichier)
    // reste dite par le sous-texte.
    var fsapiOk = (typeof window.showSaveFilePicker === 'function');
    var enregLabel = document.getElementById('codex-menu-enreg-label');
    if (enregLabel) {
        enregLabel.textContent = 'Mettre à jour le codex';
    }

    // Sous-texte "Enregistrer" : montre le bon mode selon le contexte
    var enregInfo = document.getElementById('codex-menu-enreg-info');
    if (enregInfo) {
        if (!fsapiOk) {
            // Parcours 6 (mots validés par Grégoire le 9 nov. 2026, 9 h 33) : sur l'iPad, l'écriture
            // passe par la feuille de partage ; la bulle 3 du parcours le dit, le menu aussi.
            enregInfo.textContent = _partageraUnCodex() ? 'Partage un nouveau fichier' : 'Télécharge un nouveau fichier';
            enregInfo.classList.remove('u-hide');
        } else if (_fileHandle) {
            enregInfo.textContent = 'Dans le même fichier';
            enregInfo.classList.remove('u-hide');
        } else {
            enregInfo.classList.add('u-hide');
        }
    }
}

/* ===============================
   ACTIONS DU MENU
   =============================== */

/**
 * Ouvrir un codex depuis un fichier.
 * Sur Chrome/Edge, utilise showOpenFilePicker pour obtenir un handle FSAPI
 * réutilisable lors de la prochaine sauvegarde. #1012 : ce handle n'est PAS rangé
 * ici. L'application ne l'adopte qu'après une ouverture complète
 * (`_ouvrirLeFichierChoisi`) ; d'ici là, elle tient le fichier d'avant.
 */
async function actionOuvrir() {
    _fermerMenu();

    var fichier = null;
    var poignee = null;

    // Chrome/Edge : showOpenFilePicker donne un handle réutilisable
    if (window.showOpenFilePicker) {
        try {
            var handles = await window.showOpenFilePicker({
                types: [{
                    description: 'Codex Luciole',
                    accept: { 'application/zip': ['.zip'] }
                }],
                multiple: false
            });
            var handle = handles[0];
            fichier = await handle.getFile();
            poignee = handle;
        } catch (e) {
            if (e.name === 'AbortError') return; // Annulé par l'utilisateur
            console.warn('📂 showOpenFilePicker échoué, fallback input file', e.message);
        }
    }

    // Fallback : input file classique (iPad, Firefox, etc.) — pas de handle disponible
    if (!fichier) {
        fichier = await ouvrirDialogueFichier();
    }

    if (!fichier) return;

    await _ouvrirLeFichierChoisi(fichier, poignee);
}

/**
 * Ouvrir un codex dont le fichier est DÉJÀ choisi (lot I bis, 1er oct. 2026) : la case
 * « Ouvrir une configuration partagée » de Réglages › Données, qui reçoit son fichier d'un champ de
 * fichier. Même chemin que le menu, mêmes confirmations. Pas de handle : un fichier
 * venu d'un champ ne se réécrit pas en place, comme au repli d'actionOuvrir.
 * @param {File} fichier
 */
async function ouvrirFichier(fichier) {
    if (!fichier) return;
    await _ouvrirLeFichierChoisi(fichier, null);
}

/**
 * La suite commune du menu et de la case : charger, dire le bilan, proposer de recharger.
 *
 * #1012 — le fichier d'origine n'est tenu qu'à bon droit (règle de Cowork, 1er oct. 2026) :
 *  - après une ouverture COMPLÈTE, l'application adopte le fichier choisi (`poignee`, ou
 *    aucun quand le fichier vient d'un champ) ;
 *  - après une annulation ou un refus d'AVANT toute écriture, elle garde celui d'avant ;
 *  - après toute autre fin (incomplète, échec en cours d'écriture), elle n'en tient aucun.
 * `chargerCodex` oublie le fichier d'avant à sa première écriture ; il ne reste ici qu'à
 * adopter le nouveau.
 * @param {File} fichier
 * @param {FileSystemFileHandle|null} poignee - rendue par le sélecteur de Chrome, sinon null
 */
async function _ouvrirLeFichierChoisi(fichier, poignee) {
    try {
        var resultat = await chargerCodex(fichier);
        window.mesurerGeste?.('Codex ouvert');
        // Bilan honnête (#334 session B) : ne pas déclarer « ouvert » un codex dont
        // des fichiers travaux manquent. Le bilan est porté par la fenêtre de
        // rechargement, qui reste à l'écran tant qu'on n'a pas répondu (#1012,
        // remarque de Grégoire à la porte : « Le message ne reste pas longtemps »).
        var bilan = null;
        // #1020 : un codex à part rouvert. Son fichier n'est JAMAIS tenu : la mise à jour suivante
        // demandera où écrire, et ne réécrira pas le fichier mis à part.
        var avisAPart = resultat.nomHabituel ? construireAvisCodexAPartRouvert(resultat.manifeste, resultat.nomHabituel) : '';
        if (resultat.nomHabituel) poignee = null;
        if (resultat.stats.incomplet) {
            // Le fichier choisi n'est PAS adopté : « Mettre à jour le codex » réécrirait
            // EN PLACE, sans les copies qui manquent, le seul fichier qui les portait
            // toutes. Il demandera où écrire.
            bilan = construireBilanImport(resultat.stats);
        } else {
            if (poignee) _fileHandle = poignee;
            notifications.succes(
                'Codex ouvert : ' + (resultat.nomHabituel || resultat.manifeste.nom),
                resultat.stats.nbCles + ' clés, ' + resultat.stats.nbBlobs + ' fichiers'
            );
        }
        // Attendre la fin des écritures IDB pendantes AVANT de proposer le
        // rechargement : avec un localStorage saturé, les clés passées par
        // setSync (dont le marqueur de codex actif) ne vivent qu'en
        // memoryCache + écriture IDB asynchrone — un reload immédiat les
        // coupe et l'app redémarre « sans codex actif » alors que les
        // données, elles, sont écrites. Bug terrain iPad 10 juin 2026.
        // (confirm bloque la boucle d'événements : flush AVANT le dialogue.)
        await db.flush();
        // Proposer de recharger pour appliquer les données. Une ouverture
        // COMPLÈTE rappelle de garder le fichier de codex (#1012, 2 oct. 2026) :
        // c'est la seule copie hors de l'application — l'ancien conseil de le
        // supprimer (piste 5 du plan #334) est retiré. En cas d'import
        // incomplet, le bilan conseille de rouvrir le même codex.
        if (await _proposerLaSuiteDeLOuverture(fichier, bilan, avisAPart)) {
            // #795 : ne pas se saborder si le serveur ne répond plus — les
            // données viennent d'être écrites, l'écran doit le dire.
            await window.rechargerSiLeServeurRepond();
        }
    } catch (e) {
        // Une annulation volontaire (garde de modèle antérieur, #335 A) n'est
        // pas une erreur — message neutre, sans préfixe alarmant.
        if (e && e.message && e.message.indexOf('Import annulé') === 0) {
            notifications.info(e.message);
            return;
        }
        console.error('📂 Erreur ouverture codex:', e);
        notifications.erreur('Le codex n\'a pas pu être ouvert', e.message);
    }
}

/** Vrai sur un iPad ou un iPhone : là où le sélecteur de fichiers laisse sa copie à l'onglet. */
function _selecteurLaisseUneCopie() {
    var ici = window.Appareil && window.Appareil.ici ? window.Appareil.ici() : null;
    return !!ici && (ici.appareil === 'iPad' || ici.appareil === 'iPhone');
}

/**
 * Ce que l'écran propose une fois le codex écrit. Rend vrai s'il faut recharger la page.
 * Une ouverture COMPLÈTE rappelle de garder le fichier de codex (#1012, 2 oct. 2026) : c'est la
 * seule copie hors de l'application. Une ouverture incomplète montre son bilan, qui conseille
 * de rouvrir le même codex (inchangé, iPad compris). Sur iPad, l'ouverture complète demande de
 * fermer l'onglet ; seul son bouton la ferme (et recharge : les données sont écrites, l'écran ne
 * doit pas rester sur celles d'avant). Un toucher à côté ou Échap ne font rien.
 */
async function _proposerLaSuiteDeLOuverture(fichier, bilan, avisAPart) {
    var taille = window.TailleFichier.dire(fichier.size);
    var enTete = avisAPart ? avisAPart + '\n\n' : '';   // #1020 : dit avant tout le reste, dans la fenêtre qui reste à l'écran
    if (!bilan && _selecteurLaisseUneCopie()) {
        var invite = construireInviteFermerOnglet(fichier.name, taille);
        invite.message = enTete + invite.message;
        // `boutonSeul` : un toucher à côté fermait la fenêtre et rechargeait, soit le contraire de
        // ce qu'elle demande (vécu par Grégoire sur l'iPad le 18 déc. 2026, 17 h 50).
        await uiDialogues.informer({ titre: invite.titre, message: invite.message, texteConfirmer: invite.texteConfirmer, preformate: true, boutonSeul: true });
        return true;
    }
    var msgReload = bilan
        ? bilan.message
        : 'Codex chargé depuis « ' + fichier.name + ' » (' + taille +
          ').\n\nTon fichier de codex n\'a pas changé : garde-le, c\'est ta copie hors de ' +
          'l\'application. Recharger la page pour appliquer les données ?';
    return uiDialogues.confirmerAction({
        titre: bilan ? bilan.titre : 'Recharger la page',
        message: enTete + msgReload,
        texteConfirmer: 'Recharger',
        preformate: true
    });
}

/**
 * Mettre à jour le codex (génère + écrit le fichier).
 * Si un handle FSAPI est disponible, ré-écrit directement sans dialogue.
 */
async function actionEnregistrer() {
    await _mettreAJourLeCodex(false);
}

/**
 * Enregistrer sous... (force le dialogue de destination, même si un handle existe).
 * @returns {Promise<boolean>} true seulement si le fichier est écrit (lu par « Effacer Luciole de cet
 *   appareil », js/effacer-appareil.js, qui ne passe à la suite qu'à cette condition).
 */
async function actionEnregistrerSous() {
    return _mettreAJourLeCodex(true);
}

/* ===============================
   LOT G (#988) — L'ÉCHEC SE DIT, LA CAUSE SE LIT
   ===============================
   Le 29 sept., sur l'iPad (codex d'environ 1 Go), « Mettre à jour le codex » n'a écrit
   aucun fichier et n'a rien dit. Trois règles :
   1. Seul un refus de l'usager sort sans message : « Annuler » de l'aperçu, ou de la
      fenêtre de choix de Chrome. Toute autre issue sans fichier dit « Codex non mis à
      jour » par le témoin commun, qui reste affiché, et propose « Réessayer » (le même
      fichier, sans le refaire) ou « Télécharger à la place ».
   2. Un téléchargement direct est LANCÉ, pas vérifié : l'état « à jour » n'est posé que
      si l'usager dit avoir trouvé le fichier.
   3. La dernière tentative (heure, étape, taille, stratégie, erreur) est gardée pour le
      rapport de bug, et survit au rechargement de l'onglet (sessionStorage) : une page
      tuée pendant la tentative se lit « interrompue ». Rien de personnel : ni nom de
      fichier, ni contenu.
   =============================== */

var CLE_TEMOIN_CODEX = '_codex_fichier';
var CLE_DERNIERE_TENTATIVE = 'labo_codex_derniere_maj_codex';
var _derniereTentative = null;

function _memoriserTentative() {
    try { sessionStorage.setItem(CLE_DERNIERE_TENTATIVE, JSON.stringify(_derniereTentative)); }
    catch (e) { /* stockage de session refusé : la mémoire vive suffit */ }
}

function _debuterTentative(geste) {
    _derniereTentative = {
        debut: new Date().toISOString(),
        geste: geste,
        etape: 'début',
        tailleEstimeeOctets: null,
        tailleOctets: null,
        copiesManquantes: null,
        essais: 0,
        strategie: null,
        toucherFrais: null,
        erreur: null,
        issue: 'en cours',
        fin: null
    };
    _memoriserTentative();
}

function _noterTentative(champs) {
    if (!_derniereTentative) return;
    Object.assign(_derniereTentative, champs);
    _memoriserTentative();
}

function _finirTentative(issue, erreur) {
    var champs = { issue: issue, fin: new Date().toISOString() };
    if (erreur) champs.erreur = { nom: String(erreur.name || 'Error'), message: String(erreur.message || '').slice(0, 300) };
    _noterTentative(champs);
}

/**
 * La dernière tentative de mise à jour du codex, pour le rapport de bug. Après un
 * rechargement, relue du stockage de session : restée « en cours », elle a été interrompue.
 * @returns {Object|null}
 */
function derniereTentative() {
    if (_derniereTentative) return Object.assign({}, _derniereTentative);
    try {
        var lu = JSON.parse(sessionStorage.getItem(CLE_DERNIERE_TENTATIVE) || 'null');
        if (lu && lu.issue === 'en cours') lu.issue = 'interrompue (la page a été rechargée pendant la tentative)';
        return lu;
    } catch (e) {
        return null;
    }
}

/** « 1 fichier », « 12 fichiers » (mots de Grégoire, 29 sept. : plus de « (s) »). */
function _nombreDeFichiers(n) {
    return n + (n > 1 ? ' fichiers' : ' fichier');
}

/**
 * Lot J0 ter (#988) : le message d'attente pendant que l'appareil prépare le fichier pour la
 * feuille de partage. Vécu sur l'iPad le 30 sept. 2026 : un délai assez long pour qu'on se
 * demande s'il y a un problème. C'est la fenêtre de progression du parcours, sans sa barre :
 * il n'y a rien à mesurer. Mots acceptés par Grégoire le 30 sept. 2026.
 * ⚠ SYNCHRONE : appelée entre le toucher et `navigator.share` ; n'y mettre ni await ni minuterie.
 */
function _afficherAttentePartage(taille) {
    _afficherProgression('Ouverture de la feuille de partage…');
    _majProgression(0, 'Ton appareil prépare le fichier (' + taille + '). Ça peut prendre un moment : elle va s\'ouvrir.');
    var piste = document.querySelector('#progression-overlay .progression-piste');
    if (piste) piste.classList.add('u-hide');
}

/** #994 : seulement quand le navigateur signale lui-même un manque d'espace (`QuotaExceededError`). */
var MOTS_MANQUE_D_ESPACE = 'Ton appareil manque d\'espace : libères-en, puis réessaie.';
/**
 * 9 déc. 2026 (rapport de Grégoire, iPad, 1.269.0) : un codex de 766 Mo, la feuille de partage
 * ouverte mais vide, puis AbortError ; enregistré après avoir libéré de l'espace. Le partage ne
 * dit pas sa cause : la phrase reste au conditionnel. Exception à #994 (l'espace nommé seulement
 * s'il est signalé), acceptée par Grégoire le 9 déc. 2026, 17 h 34.
 */
var MOTS_PARTAGE_VIDE = 'Si la feuille de partage est restée vide, vérifie l\'espace libre de ton iPad (Réglages › Général › Stockage).';
var STRATEGIE_PARTAGE = 'partage (Enregistrer dans Fichiers)';

function _direNonMisAJour(raison) {
    if (window.temoinEnregistrement) {
        window.temoinEnregistrement.nonEnregistre(raison, undefined, CLE_TEMOIN_CODEX, 'Codex non mis à jour');
    }
}

/**
 * #1012 — l'avertissement : des copies attendues n'ont pas de fichier dans l'application.
 * Mots acceptés par Grégoire le 1er oct. 2026 (17 h 52). Il avertit sans refuser : un refus
 * bloquerait pour toujours quelqu'un dont des copies sont vraiment perdues. « Annuler » a le
 * focus (variante `danger`) : une touche Entrée donnée par réflexe n'écrit rien.
 * #1007 : partagé par la mise à jour et le codex à part, comme toute écriture de codex.
 * @returns {{confirmer: function(number, number): Promise<boolean>, refuse: function(): boolean}}
 */
function _avertissementDesCopies() {
    var refuse = false;
    return {
        confirmer: async function(manquantes, attendues) {
            var avertissement = construireAvertissementCopiesManquantes(manquantes, attendues);
            var accepte = await uiDialogues.confirmerAction({
                titre: avertissement.titre,
                message: avertissement.message,
                texteAnnuler: 'Annuler',
                texteConfirmer: avertissement.texteConfirmer,
                variante: 'danger',
                preformate: true
            }) === true;
            refuse = !accepte;
            return accepte;
        },
        refuse: function() { return refuse; }
    };
}

/**
 * L'écriture d'un codex préparé par `genererCodex`, jusqu'au bout : le fichier est écrit, ou
 * l'usager renonce. Le même chemin pour la mise à jour et pour le codex à part (#1007), sur
 * chaque navigateur : la fenêtre de choix (Chrome, Edge), la feuille de partage (iPad), le
 * téléchargement dit trouvé (« Il y est »). Un échec se dit, et propose « Réessayer » ou
 * « Télécharger à la place ».
 * @param {Object} resultat - ce que rend `genererCodex`
 * @param {Object} reglage
 * @param {boolean} reglage.forcerDialogue - demander où écrire, même si un fichier est tenu
 * @param {boolean} reglage.sansAdoption - la destination choisie n'est pas tenue ensuite
 * @param {function(string, boolean): {titre: string, message: string}} reglage.echec - les mots
 *   de l'échec, selon la taille dite et selon que le navigateur a signalé lui-même un manque
 *   d'espace (#994) ; appelée quand aucun fichier n'a été écrit
 * @returns {Promise<{ecrit: boolean, methode?: string}>}
 */
async function _ecrireLeCodexPrepare(resultat, reglage) {
    var taille = window.TailleFichier.dire(resultat.blob.size, { environ: true });
    // Lot J0 bis (#988) : la fenêtre du toucher frais. Mots acceptés par Grégoire le
    // 30 sept. 2026 ; « Touche » devenu « Appuie sur » le 11 oct. (décision de Grégoire : depuis
    // #995, la fenêtre se voit aussi à la souris). « Enregistrer » résout dans son clic : le
    // partage (ou la fenêtre de choix) part dans le geste.
    var toucherFrais = async function(motif) {
        _noterTentative({ toucherFrais: 'demandé (' + motif + ')' });
        var accorde = await uiDialogues.confirmerAction({
            titre: 'Ton codex est prêt',
            message: 'Le fichier (' + taille + ') est préparé. Appuie sur « Enregistrer » pour choisir où le ranger.',
            texteAnnuler: 'Annuler',
            texteConfirmer: 'Enregistrer'
        }) === true;
        _noterTentative({ toucherFrais: 'demandé (' + motif + '), ' + (accorde ? 'accordé' : 'refusé') });
        return accorde;
    };
    // Lot J0 ter (#988) : le message d'attente, tant que le partage est en cours. L'affichage
    // ne doit jamais empêcher le partage : une panne de la fenêtre est avalée ici.
    var attentePartage = function(enCours) {
        try {
            if (enCours) _afficherAttentePartage(taille);
            else _masquerProgression();
        } catch (e) { /* le partage continue sans le message */ }
    };
    var options = { forcerDialogue: reglage.forcerDialogue, sansAdoption: reglage.sansAdoption, sansRepli: true, toucherFrais: toucherFrais, attentePartage: attentePartage };
    while (true) {
        _noterTentative({
            etape: 'enregistrement du fichier',
            tailleOctets: resultat.blob.size,
            essais: _derniereTentative.essais + 1,
            erreur: null
        });
        var sauvegarde;
        try {
            sauvegarde = await sauvegarderVersDestination(resultat.blob, resultat.nomFichier, options);
        } catch (e) {
            console.warn('[Codex] Écriture du fichier échouée : ' + (e && e.name) + ' – ' + (e && e.message));
            sauvegarde = { methode: 'echec', strategie: 'inconnue', erreur: e };
        }
        _noterTentative({ strategie: sauvegarde.strategie || sauvegarde.methode });

        if (sauvegarde.methode === 'annule') {
            _finirTentative(sauvegarde.toucherRefuse ? 'fenêtre « Ton codex est prêt » refusée par l\'usager'
                                                     : 'fenêtre de choix refusée par l\'usager', sauvegarde.erreur);
            return { ecrit: false };
        }

        var ecrit = sauvegarde.methode === 'fsapi' || sauvegarde.methode === 'share';
        if (sauvegarde.methode === 'download') {
            // #1185 (capture de Grégoire, iPad, 29 oct. 2026) : le bandeau de l'échec que ce téléchargement rattrape ne
            // reste pas sous « Téléchargement lancé », qui le contredirait. « Il n'y est pas » le redit (`reglage.echec`).
            if (window.temoinEnregistrement) window.temoinEnregistrement.fermerSi(CLE_TEMOIN_CODEX);
            _noterTentative({ etape: 'téléchargement lancé, en attente de l\'usager' });
            ecrit = await window.FichierSortant.confirmerTelechargement(resultat.nomFichier, taille);
            if (!ecrit) console.warn('[Codex] Téléchargement direct : fichier non trouvé par l\'usager.');
        }

        if (ecrit) {
            _finirTentative(sauvegarde.methode === 'download' ? 'téléchargement confirmé par l\'usager' : 'réussie');
            return { ecrit: true, methode: sauvegarde.methode };
        }

        // Aucun fichier écrit : on le dit, et on propose de réessayer.
        _finirTentative(sauvegarde.methode === 'download' ? 'téléchargement non trouvé par l\'usager' : 'échec de l\'écriture du fichier', sauvegarde.erreur);
        // #994 (décision de Grégoire, 15 oct. 2026, 9 h 18) : l'espace n'est nommé que si le
        // navigateur le signale lui-même. Les autres refus (fenêtre de choix, partage,
        // téléchargement dit absent) ne disent pas leur cause : le message ne la devine pas.
        var manqueEspace = !!(sauvegarde.erreur && sauvegarde.erreur.name === 'QuotaExceededError');
        // 9 déc. 2026 : le partage a échoué sans dire pourquoi ; l'espace libre est à vérifier.
        var partageEchoue = !manqueEspace && sauvegarde.methode === 'echec' && sauvegarde.strategie === STRATEGIE_PARTAGE;
        var echec = reglage.echec(taille, manqueEspace, partageEchoue);
        var geste = await uiDialogues.demanderAction({
            titre: echec.titre,
            message: echec.message,
            actions: [
                { valeur: 'telecharger', texte: 'Télécharger à la place' },
                { valeur: 'reessayer', texte: 'Réessayer', principal: true }
            ]
        });
        if (geste === 'reessayer') {
            // Sans `toucherFrais` : le clic sur « Réessayer » en est un, et le partage le suit aussitôt.
            options = { forcerDialogue: reglage.forcerDialogue, sansAdoption: reglage.sansAdoption, sansRepli: true, attentePartage: attentePartage };
        } else if (geste === 'telecharger') {
            options = { telechargementDirect: true };
        } else {
            return { ecrit: false };
        }
    }
}

/**
 * « Mettre à jour le codex », du menu ou de la fenêtre qui propose le codex avant une
 * suppression (#1007, second lot) : le même chemin, une seule fois écrit.
 * @returns {Promise<boolean>} true seulement si le fichier est écrit
 */
async function _mettreAJourLeCodex(forcerDialogue) {
    _fermerMenu();
    _debuterTentative(forcerDialogue ? 'Enregistrer sous' : 'Mettre à jour le codex');

    // 1.322 : après une ouverture interrompue, rien ne s'écrit sans un oui exprès ; et jamais en silence dans le
    // fichier tenu (celui d'AVANT l'ouverture interrompue) : la destination est redemandée.
    var apresInterruption = await _permettreLaMiseAJourMalgreLInterruption();
    if (!apresInterruption.permis) {
        _finirTentative('ouverture interrompue : mise à jour refusée par l\'usager');
        return false;
    }
    if (apresInterruption.interrompue) forcerDialogue = true;

    var avertissement = _avertissementDesCopies();
    var resultat;
    try {
        resultat = await genererCodex({ suivreTentative: true, confirmerCopiesManquantes: avertissement.confirmer });
    } catch (e) {
        console.error('📂 Erreur enregistrement codex:', e);
        _finirTentative('échec de la préparation du fichier', e);
        // Le message du navigateur reste dans la tentative (rapport de bug), pas à l'écran.
        _direNonMisAJour('le fichier n\'a pas pu être préparé. Tes données restent dans l\'application. ' +
                         'Si ça se répète, utilise « Signaler un bug » : le détail y sera.');
        return false;
    }
    // Avertissement ou aperçu refusé par l'usager : les seules sorties sans message.
    if (!resultat) {
        _finirTentative(avertissement.refuse() ? 'avertissement des copies manquantes refusé par l\'usager'
                                               : 'aperçu refusé par l\'usager');
        return false;
    }

    // #1012 — tant que des copies manquent, l'application demande toujours où écrire : jamais
    // dans le fichier tenu (qui reste tenu, pour le jour où les copies seront revenues), et la
    // destination choisie n'est pas adoptée. C'est ce qui rend utile la dernière phrase de
    // l'avertissement (« donne un autre nom à celui-ci »). Décision de Cowork, 1er oct. 2026.
    var copiesManquent = resultat.copies.manquantes > 0;
    var demanderOuEcrire = forcerDialogue || copiesManquent;
    var avaitHandle = !!_fileHandle && !demanderOuEcrire;

    var ecriture = await _ecrireLeCodexPrepare(resultat, {
        forcerDialogue: demanderOuEcrire,
        sansAdoption: copiesManquent,
        echec: function(taille, manqueEspace, partageEchoue) {
            // Le témoin le dit et reste ; le menu garde « pas à jour ».
            _direNonMisAJour('le fichier (' + taille + ') n\'a pas été enregistré. Tes données restent dans l\'application.');
            // Mots acceptés par Grégoire le 15 oct. 2026 (9 h 18, #994).
            return {
                titre: 'Codex non mis à jour',
                message: 'Le fichier (' + taille + ') n\'a pas été enregistré. ' +
                         (manqueEspace ? MOTS_MANQUE_D_ESPACE + ' ' : '') +
                         (partageEchoue ? MOTS_PARTAGE_VIDE + ' ' : '') +
                         'Tes données restent dans l\'application. ' +
                         'Si ça se répète, utilise « Signaler un bug » : le détail y sera.'
            };
        }
    });
    if (!ecriture.ecrit) return false;

    await _marquerCodexAJour(resultat);
    if (window.temoinEnregistrement) window.temoinEnregistrement.fermerSi(CLE_TEMOIN_CODEX);
    var methodeLabel = avaitHandle ? 'même fichier' :
                       ecriture.methode === 'fsapi' ? (forcerDialogue ? 'nouveau fichier' : 'fichier choisi') :
                       ecriture.methode === 'share' ? 'Fichiers' : 'Téléchargements';
    notifications.succes('Codex mis à jour', window.TailleFichier.dire(resultat.blob.size) + ' – ' + methodeLabel);
    window.mesurerGeste?.('Codex mis à jour');
    return true;
}

/* ===============================
   #1007 (PREMIER LOT) — AVANT DE SUPPRIMER, UN CODEX À PART
   ===============================
   Cinq gestes effacent un trimestre, un groupe ou toutes les données : supprimer un
   trimestre, un groupe-cours, « Supprimer un groupe… », « Vider la liste », « Réinitialiser
   toutes les données ». Décision de Grégoire (2 oct. 2026) : ils EXIGENT un fichier à part,
   sous un autre nom, écrit sans être adopté (la mise à jour suivante n'y touche pas),
   confirmé avant que la suppression puisse se faire. Une seule fonction pour les cinq.
   Mots de la fenêtre acceptés par Grégoire le 15 oct. 2026 (9 h 23, #1020).
   =============================== */

/** Le nom du codex à part : le nom habituel, suivi de « avant-suppression » (la date suit, `_genererNomFichier`). */
var SUFFIXE_CODEX_A_PART = ' avant-suppression';

/**
 * #1020 — le nom habituel que porte un codex à part, ou null si ce codex n'en est pas un.
 * Depuis la 1.286, le manifeste le dit (`nomHabituel`) ; pour un fichier d'avant, le suffixe exact
 * en fin de nom. Fonction pure.
 * @param {{nom?: string, nomHabituel?: string}} manifeste
 * @returns {string|null}
 */
function _nomHabituelDuCodexAPart(manifeste) {
    if (!manifeste) return null;
    if (typeof manifeste.nomHabituel === 'string' && manifeste.nomHabituel.trim()) return manifeste.nomHabituel.trim();
    var nom = typeof manifeste.nom === 'string' ? manifeste.nom : '';
    if (nom.length > SUFFIXE_CODEX_A_PART.length && nom.slice(-SUFFIXE_CODEX_A_PART.length) === SUFFIXE_CODEX_A_PART) {
        return nom.slice(0, -SUFFIXE_CODEX_A_PART.length);
    }
    return null;
}

/** #1020 — le manifeste d'un codex à part porte le nom habituel ; celui d'un codex ordinaire, rien. */
function _inscrireNomHabituel(manifeste, nomHabituel) {
    if (nomHabituel) manifeste.nomHabituel = nomHabituel;
}

/** #1020 — le nom que l'application adopte à l'ouverture : le nom habituel d'un codex à part, sinon celui du manifeste. */
function _nomAdopteALOuverture(manifeste, nomHabituel) {
    return nomHabituel || manifeste.nom;
}

/**
 * #1020 — l'avis d'un codex à part rouvert. Mots proposés le 22 déc. 2026, à valider. Fonction pure
 * (la date en lettres vient de `window.dateEnLettres`).
 */
function construireAvisCodexAPartRouvert(manifeste, nomHabituel) {
    var d = manifeste && manifeste.dateDerniereModification ? new Date(manifeste.dateDerniereModification) : null;
    var quand = (d && !isNaN(d.getTime()) && typeof window.dateEnLettres === 'function')
        ? window.dateEnLettres(d, { day: 'numeric', month: 'long', year: 'numeric' }) : '';
    return 'Ton espace est revenu à son état ' + (quand ? 'du ' + quand : 'd\'avant la suppression') + '. ' +
        'Tes prochaines mises à jour s\'écriront dans « ' + nomHabituel + ' » ; le fichier mis à part reste intact.';
}

/** L'aperçu du codex à part : il n'écrit pas dans le codex tenu, mais un autre fichier (Grégoire, 24 oct. 2026, 9 h 01). */
const MOTS_APERCU_CODEX_A_PART = { titre: 'Écrire le codex à part', texteConfirmer: 'Écrire' };

function _nomHabituelDuCodex() {
    return _etat.nom || _genererNomCodex();
}

function _nomDuCodexAPart() {
    return _nomHabituelDuCodex() + SUFFIXE_CODEX_A_PART;
}

/**
 * La fenêtre, puis l'écriture du codex à part. L'appelant ne supprime que sur `true`.
 * Rien n'est adopté, et l'état « à jour » du codex habituel n'est pas touché : ce fichier
 * n'est pas le codex de l'espace.
 * @param {string} premierePhrase - ce que le geste efface (la variante de la première phrase)
 * @returns {Promise<boolean>} true seulement si le fichier à part est écrit (téléchargement :
 *   dit trouvé, « Il y est ») ; « Annuler » ou un échec, à n'importe quelle étape : false
 */
async function ecrireCodexAPartAvantSuppression(premierePhrase) {
    var accepte = await uiDialogues.confirmerAction({
        titre: 'Avant de supprimer, un codex à part',
        message: premierePhrase + '\n' +
            'L\'application va d\'abord écrire un codex à part, sous un autre nom. ' +
            'Tes prochaines mises à jour n\'y toucheront pas. ' +
            'Le rouvrir ramènerait ce que tu supprimes, mais remettrait aussi le reste de tes données ' +
            'dans leur état d\'aujourd\'hui : des changements faits entre-temps pourraient être perdus.\n' +
            'Quand tu n\'en as plus besoin, mets ce codex à la corbeille : garder toutes les copies encombre ton disque et multiplie les risques de fuite.',
        texteAnnuler: 'Annuler',
        texteConfirmer: 'Écrire le codex à part',
        variante: 'danger',   // « Annuler » a le focus : une touche Entrée réflexe n'écrit rien
        preformate: true
    }) === true;
    if (!accepte) return false;

    _debuterTentative('Codex à part avant une suppression');
    var avertissement = _avertissementDesCopies();
    var resultat;
    try {
        resultat = await genererCodex({ suivreTentative: true, confirmerCopiesManquantes: avertissement.confirmer, nom: _nomDuCodexAPart(), nomHabituel: _nomHabituelDuCodex(), motsApercu: MOTS_APERCU_CODEX_A_PART });
    } catch (e) {
        console.error('[Codex] Codex à part non préparé :', e);
        _finirTentative('échec de la préparation du fichier', e);
        await uiDialogues.demanderAction({
            titre: 'Codex à part non écrit',
            message: 'Le fichier n\'a pas pu être préparé : rien n\'a été supprimé. ' +
                     'Si ça se répète, utilise « Signaler un bug » : le détail y sera.',
            actions: []
        });
        return false;
    }
    if (!resultat) {
        _finirTentative(avertissement.refuse() ? 'avertissement des copies manquantes refusé par l\'usager'
                                               : 'aperçu refusé par l\'usager');
        return false;
    }

    var ecriture = await _ecrireLeCodexPrepare(resultat, {
        forcerDialogue: true,
        sansAdoption: true,
        echec: function(taille, manqueEspace, partageEchoue) {
            // Mots acceptés par Grégoire le 15 oct. 2026 (9 h 18, #994).
            return {
                titre: 'Codex à part non écrit',
                message: 'Le fichier (' + taille + ') n\'a pas été enregistré : rien n\'a été supprimé. ' +
                         (manqueEspace ? MOTS_MANQUE_D_ESPACE + ' ' : '') +
                         (partageEchoue ? MOTS_PARTAGE_VIDE + ' ' : '') +
                         'Si ça se répète, utilise « Signaler un bug » : le détail y sera.'
            };
        }
    });
    if (ecriture.ecrit) notifications.succes('Codex à part écrit', resultat.nomFichier);
    return ecriture.ecrit;
}

/* ===============================
   #1007 (SECOND LOT, 2a) — AVANT DE SUPPRIMER, LE CODEX PROPOSÉ
   ===============================
   Les gestes du côté « propose » (décisions de Grégoire du 2 oct. 2026, § 1, 2 et 8) :
   les données de classe, l'évaluation et les copies, le matériel pédagogique, la corbeille
   et la Modélisation, et deux paramètres de configuration (`enseignants`,
   `modalitesEvaluation`). Codex à jour : rien ne change. Sinon, avant la confirmation
   habituelle du geste, une fenêtre propose la mise à jour, par le chemin même de
   « Mettre à jour le codex » (`_mettreAJourLeCodex`). Une seule fonction pour toutes
   les portes. Lot 2a-2 : les gestes sans question (fusion, pages) ne l'appellent que si quelque chose sera effacé. Mots de la fenêtre acceptés par
   Grégoire le 2 oct. 2026 (20 h 29) ; les variantes de la première phrase, une par
   geste, sont dans ce registre et à lui.
   =============================== */

/**
 * Une variante par geste : la première phrase, et le pronom de la seconde (« te la
 * rendre »). Une porte passe sa clé ; une clé absente de ce registre ne supprime rien.
 */
var PROPOSITIONS_AVANT_SUPPRESSION = {
    // Structure et données de classe
    cours:                 { premiere: 'Supprimer cette fiche de cours l\'efface pour de bon.', pronom: 'la' },
    eleve:                 { premiere: 'Supprimer la fiche de cet·te étudiant·e l\'efface pour de bon.', pronom: 'la' },
    enseignant:            { premiere: 'Supprimer ce profil l\'efface pour de bon.', pronom: 'le' },
    horaire:               { premiere: 'Supprimer cet horaire l\'efface pour de bon.', pronom: 'le' },
    // Évaluation et copies
    production:            { premiere: 'Supprimer cette production l\'efface pour de bon.', pronom: 'la' },
    evaluation:            { premiere: 'Supprimer cette évaluation l\'efface pour de bon.', pronom: 'la' },
    copiesExportees:       { premiere: 'Retirer ces productions les efface pour de bon.', pronom: 'les' },
    intervention:          { premiere: 'Supprimer cette intervention l\'efface pour de bon.', pronom: 'la' },
    rencontre:             { premiere: 'Supprimer cette rencontre l\'efface pour de bon.', pronom: 'la' },
    questionnaire:         { premiere: 'Remplacer ce questionnaire l\'efface pour de bon.', pronom: 'le' },
    // Matériel pédagogique et bibliothèques
    grille:                { premiere: 'Supprimer cette grille l\'efface pour de bon.', pronom: 'la' },
    grilleBibliotheque:    { premiere: 'Supprimer cette grille de la Bibliothèque l\'efface pour de bon.', pronom: 'la' },
    collection:            { premiere: 'Supprimer cette collection l\'efface pour de bon.', pronom: 'la' },
    echelle:               { premiere: 'Supprimer cette échelle l\'efface pour de bon.', pronom: 'la' },
    echelleBibliotheque:   { premiere: 'Supprimer cette échelle de la Bibliothèque l\'efface pour de bon.', pronom: 'la' },
    cartouche:             { premiere: 'Supprimer cette cartouche l\'efface pour de bon.', pronom: 'la' },
    cartoucheBibliotheque: { premiere: 'Supprimer cette cartouche de la Bibliothèque l\'efface pour de bon.', pronom: 'la' },
    pratique:              { premiere: 'Supprimer cette pratique l\'efface pour de bon.', pronom: 'la' },
    pratiqueBibliotheque:  { premiere: 'Supprimer cette pratique de la Bibliothèque l\'efface pour de bon.', pronom: 'la' },
    maquette:              { premiere: 'Jeter cette maquette l\'efface pour de bon.', pronom: 'la' },
    ressource:             { premiere: 'Supprimer cette ressource l\'efface pour de bon.', pronom: 'la' },
    productionBibliotheque: { premiere: 'Supprimer cette production de la Bibliothèque l\'efface pour de bon.', pronom: 'la' },
    tampon:                { premiere: 'Supprimer ce tampon l\'efface pour de bon.', pronom: 'le' },
    carte:                 { premiere: 'Supprimer cette carte l\'efface pour de bon.', pronom: 'la' },
    carteBibliotheque:     { premiere: 'Supprimer cette carte de la Bibliothèque l\'efface pour de bon.', pronom: 'la' },
    // Corbeille et Modélisation
    copieCorbeille:        { premiere: 'Supprimer cette production l\'efface pour de bon.', pronom: 'la' },
    corbeille:             { premiere: 'Vider la corbeille efface pour de bon ces productions.', pronom: 'les' },
    fichierModelisation:   { premiere: 'Supprimer ce fichier l\'efface pour de bon.', pronom: 'le' },
    // Tableau blanc, lot B (28 déc. 2026) : un tableau vide et tout ce qui y est écrit. Mots proposés, à Grégoire.
    tableauBlanc:          { premiere: 'Supprimer ce tableau l\'efface pour de bon.', pronom: 'le' },
    // Configuration (`enseignants`, `modalitesEvaluation` seulement)
    parametre:             { premiere: 'Supprimer ce paramètre l\'efface pour de bon.', pronom: 'le' },
    // Lot 2a-2 (3 oct. 2026) : les gestes qui demandaient un travail de structure
    fusionCopies:          { premiere: 'Fusionner ces productions efface pour de bon celles qui sont absorbées.', pronom: 'les' },
    copieImportee:         { premiere: 'Supprimer cette production l\'efface pour de bon.', pronom: 'la' },
    repriseOriginale:      { premiere: 'Appliquer ce jeton de reprise efface pour de bon l\'évaluation originale.', pronom: 'la' },
    reprise:               { premiere: 'Retirer ce jeton de reprise efface pour de bon la reprise.', pronom: 'la' },
    pages:                 { premiere: 'Retirer ces pages les efface pour de bon.', pronom: 'les' },
    remplacement:          { premiere: 'Remplacer celle qui porte déjà ce nom l\'efface pour de bon.', pronom: 'la' },
    // #1075, point 4 (22 oct. 2026) : « Remplacer l'existant » au doublon d'une copie importée. L'ancienne
    // va à la corbeille, qui l'efface pour de bon après 30 jours. Mots proposés, à Grégoire avant la release.
    copieRemplacee:        { premiere: 'Remplacer ce fichier envoie l\'ancien à la corbeille, qui l\'efface pour de bon après 30 jours.', pronom: 'le', infinitif: 'remplacer' },
    // #1077 (22 déc. 2026) : les fichiers restés d'un trimestre supprimé. Aucune liste ne les désigne, donc
    // aucun codex ne les emporte : la fenêtre le dit à la place de « pourra te les rendre ». Mots à valider.
    fichiersRestes:        { premiere: 'Retirer ces fichiers les efface pour de bon.', pronom: 'les', infinitif: 'retirer',
                             suite: 'Ton codex ne les contient pas, même à jour : le mettre à jour protège le reste de tes données, pas ces fichiers.' },
    seance:                { premiere: 'Réinitialiser cette séance efface pour de bon ses présences et ses notes.', pronom: 'les' },
    registreLongitudinal:  { premiere: 'Retirer cet·te étudiant·e du registre efface pour de bon sa copie et ses résultats ultérieurs.', pronom: 'les' },
    resultatsBilan:        { premiere: 'Supprimer ces résultats les efface pour de bon.', pronom: 'les' },
    // Portrait de fin de trimestre, lot 1 (24 déc. 2026) : l'appréciation de l'enseignement d'un groupe-cours.
    // Mots VALIDÉS par Grégoire le 24 déc. 2026, 10 h 23 (rapport du lot 1).
    appreciationEnseignement: { premiere: 'Retirer cette appréciation l\'efface pour de bon.', pronom: 'la', infinitif: 'retirer' },
    appreciationRemplacee: { premiere: 'Remplacer l\'appréciation de ce groupe-cours efface pour de bon celle qui s\'y trouve.', pronom: 'la', infinitif: 'remplacer' },
    // Lot 2b (3 oct. 2026) : une ligne d'éditeur, seulement si une évaluation l'emploie
    critere:               { premiere: 'Supprimer ce critère l\'efface pour de bon.', pronom: 'le' },
    sousCritere:           { premiere: 'Supprimer ce sous-critère l\'efface pour de bon.', pronom: 'le' },
    niveau:                { premiere: 'Supprimer ce niveau l\'efface pour de bon.', pronom: 'le' },
    cible:                 { premiere: 'Retirer cette cible l\'efface pour de bon.', pronom: 'la' },
    cibles:                { premiere: 'Retirer ces cibles les efface pour de bon.', pronom: 'les' },
    // #1015 (11 oct. 2026) : seulement si une évaluation porte sur une production de ses types.
    // Mots neufs, à Grégoire avant la release.
    typeTravail:           { premiere: 'Retirer ce type de production l\'efface pour de bon, et la note des spécifications change.', pronom: 'le' },
    forfait:               { premiere: 'Retirer cet ensemble l\'efface pour de bon, et la note des spécifications change.', pronom: 'le' },
    // #976 (8 oct. 2026) : un geste qui DÉPLACE, sans rien effacer — `infinitif` remplace
    // « supprimer » dans le titre et les boutons. Mots proposés, à Grégoire avant la release.
    corrigerDA:            { premiere: 'Corriger ce DA déplace sous le nouveau DA tout ce que porte l\'ancien.', pronom: 'le', infinitif: 'corriger' },
    // #1233 (5 nov. 2026) : une page dont l'image s'est perdue ; le fichier de la copie est remplacé par
    // le fichier réparé. Décision de Grégoire (12 h 34) : codex proposé juste avant. Mots proposés, à Grégoire.
    reparationImage:       { premiere: 'Réparer cette production remplace son fichier par le fichier réparé.', pronom: 'le', infinitif: 'réparer' },
    // #1080 (3.114), 1.289 lot A : la note remise d'une évaluation verrouillée est remplacée par celle du calcul actuel.
    // Mots validés par Grégoire le 23 déc. 2026.
    recalculNotes:         { premiere: 'Recalculer ces évaluations remplace leur note remise.', pronom: 'la', infinitif: 'recalculer' },
    // #291 (1.296 lot A) : un geste qui DÉPLACE des évaluations et des productions d'une grille sur sa jumelle.
    // Mots proposés, à Grégoire.
    reunirGrilles:         { premiere: 'Réunir ces deux grilles déplace sur l\'une les évaluations et les productions de l\'autre.', pronom: 'les', infinitif: 'réunir' }
};

/**
 * Le message de la fenêtre, pour un geste du registre.
 * @param {string} geste - une clé de PROPOSITIONS_AVANT_SUPPRESSION
 * @returns {string|null} null si la clé est inconnue
 */
function messageDeLaProposition(geste) {
    var v = Object.prototype.hasOwnProperty.call(PROPOSITIONS_AVANT_SUPPRESSION, geste) ? PROPOSITIONS_AVANT_SUPPRESSION[geste] : null;
    if (!v) return null;
    if (v.suite) return v.premiere + ' ' + v.suite;   // #1077 : un geste que le codex ne rattrape pas le dit
    return v.premiere + ' Ton codex à jour pourra te ' + v.pronom + ' rendre, jusqu\'à ta mise à jour suivante.';
}

/**
 * Avant une suppression du côté « propose ». L'appelant ne supprime que sur `true`, et
 * ne fait rien d'autre sur `false` ; sa confirmation habituelle vient APRÈS.
 * - codex à jour : true, sans rien afficher ;
 * - sinon, la fenêtre : « Annuler » (focus) → false ; « Supprimer sans mettre à jour »
 *   → true ; « Mettre à jour, puis supprimer » → le chemin de « Mettre à jour le codex »,
 *   avertissement des copies manquantes compris : true seulement si le fichier est écrit.
 * - aucun codex actif : la même fenêtre ; le bouton du milieu dit « Supprimer sans codex »
 *   (mots acceptés par Grégoire le 3 oct. 2026, 7 h 56) et le troisième écrit un codex (même
 *   chemin : sans fichier tenu, la destination est demandée).
 * @param {string} geste - une clé de PROPOSITIONS_AVANT_SUPPRESSION
 * @returns {Promise<boolean>}
 */
async function proposerCodexAvantSuppression(geste) {
    var message = messageDeLaProposition(geste);
    if (message === null) {
        // Une porte mal branchée ne supprime pas : la sentinelle #1007 le verrouille aussi.
        console.error('[Codex] Geste inconnu avant une suppression : ' + geste);
        return false;
    }
    if (_etat.actif && !_etat.modificationsDepuis) return true;

    var sansCodex = !_etat.actif;
    var verbe = PROPOSITIONS_AVANT_SUPPRESSION[geste].infinitif || 'supprimer';   // #976
    var Verbe = verbe.charAt(0).toUpperCase() + verbe.slice(1);
    var choix = await uiDialogues.demanderAction({
        titre: sansCodex ? 'Écrire un codex avant de ' + verbe + ' ?' : 'Mettre ton codex à jour avant de ' + verbe + ' ?',
        message: message,
        texteFermer: 'Annuler',   // sans bouton « principal », c'est lui qui a le focus
        actions: [
            { valeur: 'sans', texte: sansCodex ? Verbe + ' sans codex' : Verbe + ' sans mettre à jour' },
            { valeur: 'maj', texte: sansCodex ? 'Écrire un codex, puis ' + verbe : 'Mettre à jour, puis ' + verbe }
        ]
    });
    if (choix === 'sans') return true;
    if (choix !== 'maj') return false;
    return (await _mettreAJourLeCodex(false)) === true;
}

/**
 * Créer un nouveau codex (marque l'état actif sans exporter)
 */
async function actionNouveau() {
    _fermerMenu();

    var nom = await uiDialogues.demanderSaisie({
        titre: 'Nouveau codex',
        message: 'Nom du codex :',
        valeurInitiale: _genererNomCodex()
    });
    if (!nom) return;

    _etat.actif = true;
    _etat.nom = nom;
    _etat.derniereSauvegarde = null;
    _etat.modificationsDepuis = new Date().toISOString();
    _etat.manifeste = null;
    _sauvegarderEtat();
    _mettreAJourIndicateur();

    notifications.succes('Nouveau codex : ' + nom);
}

/**
 * Affiche les détails du codex actif
 */
function actionDetails() {
    _fermerMenu();

    var fsapiOk = (typeof window.showSaveFilePicker === 'function');
    var noteFsapi = fsapiOk
        ? '\n\nMode : mise à jour directe du fichier ouvert (Chrome/Edge).'
        : '\n\nMode : téléchargement d\'un nouveau fichier à chaque mise à jour (Safari/iPad). Pense à remplacer toi-même le fichier précédent sur ta clé USB.';

    if (!_etat.manifeste) {
        uiDialogues.informer({
            titre: 'Aucun codex actif',
            message: 'Pour commencer :\n• « Ouvrir un codex » pour charger un fichier existant\n• « Nouveau codex » pour en créer un\n• « Mettre à jour le codex » pour mettre tes données actuelles dans un fichier' + noteFsapi,
            preformate: true
        });
        return;
    }

    var m = _etat.manifeste;
    var details = 'Codex : ' + m.nom + '\n' +
        'Auteur : ' + (m.auteur || 'non défini') + '\n' +
        'Trimestre : ' + (m.trimestre || 'non défini') + '\n' +
        'Appareil : ' + (m.appareil || 'inconnu') + '\n' +
        'Version app : ' + (m.appVersion || '?') + '\n' +
        '\nCréé : ' + _formaterDateLocale(m.dateCreation) + '\n' +
        'Dernière mise à jour : ' + _formaterDateLocale(m.dateDerniereModification) + '\n' +
        '\nContenu :\n' +
        '  ' + (m.contenu.cles ? m.contenu.cles.length : '?') + ' clés de données\n' +
        '  ' + (m.contenu.nombreFichiersTravaux || 0) + ' fichiers travaux\n' +
        '  ' + window.TailleFichier.dire(m.contenu.tailleTotaleOctets || 0) +
        noteFsapi;

    uiDialogues.informer({ titre: 'Détails du codex', message: details, preformate: true });
}

/**
 * Renomme le codex actif via une modale de saisie (uiDialogues.demanderSaisie).
 */
async function actionRenommer() {
    if (!_etat.actif) return;

    var nouveauNom = await uiDialogues.demanderSaisie({
        titre: 'Renommer le codex',
        message: 'Nouveau nom du codex :',
        valeurInitiale: _etat.nom || ''
    });
    if (nouveauNom === null) return; // annulé
    nouveauNom = nouveauNom.trim();
    if (!nouveauNom) return;
    if (nouveauNom === _etat.nom) return;

    _etat.nom = nouveauNom;
    if (_etat.manifeste) _etat.manifeste.nom = nouveauNom;
    marquerModification();
    _actualiserMenu();
    _sauvegarderEtat();
    // ✅ CORRIGÉ (16 mars 2026) : forcer l'écriture IDB pour que syncToLocalStorageCache
    // au prochain chargement ne réécrase pas le nouveau nom avec l'ancien
    await db.set(CLE_ETAT_CODEX, _instantaneEtat());
}

/**
 * Fusionner un codex externe avec le codex local.
 * Flux complet : file picker → lecture externe → analyse → résolution → application → notification.
 */
/** #1182 — les ids que la marque d'ICI dit aux archives (reserve-copies.js, son propriétaire). */
function _copiesAuxArchivesIci() {
    return (window.ReserveCopies && typeof window.ReserveCopies.tousLesIdsMarques === 'function')
        ? window.ReserveCopies.tousLesIdsMarques() : {};
}

/**
 * #1182 — écrit la fusion clé par clé, chacune dans sa file (db.modifier) : la valeur est
 * recalculée sur ce qui est lu au moment d'écrire, un geste fait entre-temps n'est pas écrasé.
 * @returns {Promise<number>} le nombre de clés écrites
 */
async function _ecrireLaFusion(analyse, externe, choix, manquants, onProgression) {
    var cles = _clesAEcrire(analyse, choix);
    var ecrites = 0;
    for (var i = 0; i < cles.length; i++) {
        var nomCle = cles[i];
        var ecrite = await db.modifier(nomCle, function(lue) {
            return _valeurApresFusion(nomCle, lue, externe, analyse, choix, manquants);
        }, null);
        if (ecrite !== undefined) ecrites++;
        if (onProgression && i % 10 === 0) {
            onProgression(Math.round((i / cles.length) * 100), (i + 1) + '/' + cles.length);
            await _yield();
        }
    }
    return ecrites;
}

/**
 * #1182 — les valeurs calculées ne viennent ni d'ici ni de l'autre codex : leur module les
 * recalcule. Mesuré le 29 oct. : rien ne le garantit au retour à l'écran (le drapeau de
 * démarrage `recalculerIndicesCP` de main.js n'a aucun écrivain), d'où l'appel. L'assiduité
 * (indices.js) recalcule A, puis C et P, pour le trimestre actif ; les patterns RàI se
 * recalculent à l'affichage du tableau de bord (tableau-bord-apercu.js). Les autres trimestres
 * gardent leurs valeurs d'ici.
 * @returns {boolean} recalculé
 */
function _recalculerApresFusion() {
    if (typeof window.calculerEtSauvegarderIndicesAssiduite !== 'function') return false;
    try {
        window.calculerEtSauvegarderIndicesAssiduite();
        return true;
    } catch (e) {
        console.warn('[Codex] Recalcul des indices après la fusion :', e && e.message);
        return false;
    }
}

/**
 * #1182 — la fin de la fusion, en mots d'utilisateur. #1186 : « Fusion terminée. » d'abord ; les
 * bilans sans participe, qui ne s'accorderait pas avec des noms de genres mêlés.
 */
function _direLaFinDeLaFusion(nomExterne, analyse, externe, choix, statsTravaux, recalcule) {
    var entre = _direCeQuiEntre(analyse, externe, choix);
    var lignes = ['Fusion terminée.', ''];
    lignes.push(entre.venues
        ? 'De l\'autre codex : ' + entre.venues + '.'
        : 'Rien de neuf n\'est venu de l\'autre codex.');
    if (entre.remplacees) lignes.push('Versions de l\'autre codex retenues : ' + entre.remplacees + '.');
    if (entre.versLaCorbeille) lignes.push('À la corbeille, comme dans l\'autre codex : ' + entre.versLaCorbeille + '.');
    var gardes = analyse.conflits.filter(function(c) { return choix[_cleDuConflit(c)] !== 'externe'; }).length;
    if (gardes > 0) {
        lignes.push(gardes + (gardes > 1 ? ' différences gardées' : ' différence gardée') + ' telles qu\'ici.');
    }
    if (statsTravaux.importes > 0) {
        lignes.push(statsTravaux.importes + (statsTravaux.importes > 1 ? ' fichiers de productions reçus.' : ' fichier de production reçu.'));
    }
    if (statsTravaux.erreurs.length > 0) {
        lignes.push(statsTravaux.erreurs.length + ' fichier(s) de production non reçu(s) : leur production est dite « manquante ».');
    }
    if (analyse.auxArchives > 0) {
        lignes.push('Les productions aux archives ici n\'ont pas été reprises de l\'autre codex.');
    }
    _direLesDossiers(analyse).forEach(function(l) { lignes.push(l); });   // 1.290, lot B
    var verse = _direLeTravailVerse(analyse.travailVerse, true);   // 1.299, lot B
    if (verse) lignes.push(verse);
    _direLeRegistre(analyse).forEach(function(l) { lignes.push(l); });    // lot C des suivis
    lignes.push('');
    lignes.push((recalcule ? 'Les indices ont été recalculés. ' : '') + 'Pense à mettre à jour le codex pour y garder la fusion.');
    return lignes.join('\n');
}

async function actionFusionner() {
    _fermerMenu();

    if (!_etat.actif) {
        notifications.info('Aucun codex actif', 'Ouvre d\'abord un codex (ou mets à jour le codex avec tes données), puis utilise « Fusionner » pour combiner avec un autre codex.');
        return;
    }

    // 1. Choisir le fichier externe
    var fichier = await ouvrirDialogueFichier();
    if (!fichier) return;

    _afficherProgression('Fusion de codex', fichier && fichier.name);
    _majProgression(0, 'Lecture du codex externe…');
    await _yield();

    try {

    // 2. Lire le codex externe en mémoire (sans toucher à IDB)
    var externe = await lireCodexExterne(fichier);

    // 2 bis. Codex plus récent que l'application (hors ligne, lot 1) : même question qu'à
    // l'ouverture, avant la garde de modèle antérieur et toute écriture.
    if (!(await _confirmerVersionPlusRecente(externe.manifeste || null, 'fusionner', 'Fusion de codex', fichier && fichier.name))) {
        notifications.warning('Fusion annulée', 'Ton espace de travail n\'a pas été modifié.');
        return;
    }

    // 3. Collecter les données locales depuis IndexedDB
    _majProgression(15, 'Lecture des données locales…');
    await _yield();

    var toutesLesCles = await db.keys();
    var clesFiltrees = toutesLesCles.filter(function(c) {
        return !c.startsWith('_codex_') && !c.startsWith('_');
    });
    var donneesLocales = {};
    for (var i = 0; i < clesFiltrees.length; i++) {
        var val = await db.get(clesFiltrees[i], null);
        if (val !== null) donneesLocales[clesFiltrees[i]] = val;
        if (i % 20 === 0) {
            _majProgression(15 + Math.round((i / clesFiltrees.length) * 15),
                'Lecture des données locales…', (i + 1) + '/' + clesFiltrees.length);
            await _yield();
        }
    }

    // 3 bis. #1312, suite (décision de Grégoire, 20 déc. 2026) : fusionner pendant la démo QUITTE la
    // démo d'office, comme ouvrir un codex. La démo ouverte occupe des clés globales (`trimestres`,
    // `infoCours`, `cours`…) : lues telles quelles, la fenêtre de fusion comparait la démo à
    // l'autre codex, et la fusion l'écrivait dans les données réelles (mesuré le 20 déc.). L'espace
    // se compare donc tel que la sortie de la démo le rendra (`_sansLeDemo`, la règle de #1300) ;
    // la sortie elle-même attend la confirmation, juste avant la première écriture : une
    // annulation laisse la démo intacte.
    var fusionPendantLaDemo = donneesLocales['demo-actif'] === 'true';
    if (fusionPendantLaDemo) donneesLocales = _sansLeDemo(donneesLocales);

    // 4. Garde de modèle antérieur (#335 Lot A) : un externe d'un modèle divergent
    // apporterait des éléments d'un autre modèle de données.
    // 1.318.1, C3 : le même cours créé sur deux appareils peut y être relié.
    if (!(await _passerLaGardeALaFusion(externe, donneesLocales, fichier && fichier.name))) {
        notifications.warning('Fusion annulée', 'Ton espace de travail n\'a pas été modifié.');
        return;
    }

    // 4 bis. 1.299, lot B (décision de Grégoire, 23 déc. 2026) : le travail fait avant tout trimestre est GARDÉ. L'espace
    // d'ici se compare tel qu'il sera une fois ce travail versé dans le trimestre actif ; il y est écrit après la
    // confirmation, avant les données de l'autre codex. Avant ce lot, il restait sous sa clé nue et le démarrage suivant
    // le purgeait dès que le trimestre portait déjà quelque chose (constat 1 de l'audit d'intégrité, 24 déc. 2026).
    // 4 ter. 2 janv. 2027 : un trimestre anonymisé (ici ou dans l'autre codex) ne se fusionne pas ; il est dit.
    var nomsDesTrimestres = _nomsPourLaGarde(Object.assign({}, externe.donnees, { trimestres: (externe.donnees.trimestres || []).concat(donneesLocales.trimestres || []) }));
    var anonymises = _sansLesTrimestresAnonymises(donneesLocales, externe.donnees);
    externe.donnees = anonymises.donnees;
    if (anonymises.ids.length > 0) notifications.info('Fusion', _direLesTrimestresAnonymises(anonymises.ids, nomsDesTrimestres));

    var versement = _verserLeTravailSansTrimestre(donneesLocales, externe.donnees);
    donneesLocales = versement.local;

    // 5. Analyser, élément par élément (#1182)
    _majProgression(35, 'Analyse des différences…');
    await _yield();
    var auxArchives = _copiesAuxArchivesIci();
    var analyse = _analyserFusion(donneesLocales, externe.donnees, { auxArchives: auxArchives });
    analyse.travailVerse = versement;
    _retirerLesRangeesDuTravailVerse(analyse, versement);

    _masquerProgression();

    // 6. Résolution des conflits (interaction utilisateur)
    var plan = await _resoudreConflits(analyse, donneesLocales, externe.donnees, externe.manifeste);

    if (plan.annule) {
        return;
    }

    // 6 bis. #1312, suite : la démo est quittée ici, avant la première écriture. Une sortie refusée
    // (import de copies en cours, qui donne son avis) arrête la fusion sans rien écrire.
    if (fusionPendantLaDemo && await _quitterLaDemoAvantDEcrire() === false) {
        notifications.warning('Fusion annulée', 'Ton espace de travail n\'a pas été modifié.');
        return;
    }

    // 6 ter. 1.299, lot B : le travail d'avant tout trimestre entre dans le trimestre actif, avant les données de l'autre
    // codex (chaque clé de la fusion relit ce qui est en place au moment d'écrire). Réunir écrit des listes entières à
    // bon droit : la garde du trimestre quitté n'a rien à y juger.
    _oublierLeTrimestreQuitte();
    await _ecrireLeTravailVerse(versement.verses);

    // 7. Les fichiers des copies prises de l'autre codex, avant leurs fiches : une fiche dont le
    //    fichier n'a pas pu venir est écrite « manquante ». Jamais une copie aux archives ici.
    _afficherProgression('Application de la fusion');
    var prises = _copiesPrisesDeLAutre(analyse, plan.choix);
    var chemins = (externe.travauxListe || []).filter(function(ch) {
        var id = _idDuChemin(ch);
        return prises[id] && !auxArchives[id];
    });
    var statsTravaux = await _fusionnerTravaux(
        externe._zip, externe.donnees, chemins,
        function(pct, msg) {
            _majProgression(Math.round(pct * 0.5), 'Import des fichiers des productions…', msg);
        }
    );

    // 8. Les données, clé par clé
    var nbEcrites = await _ecrireLaFusion(analyse, externe.donnees, plan.choix, statsTravaux.manquants,
        function(pct, msg) {
            _majProgression(50 + Math.round(pct * 0.4), 'Écriture des données…', msg);
        });

    // 8 bis. Tableau blanc, lot A : l'autre codex a pu ramener l'ancienne liste commune des documents.
    await _rangerLesDocumentsDuTableauBlanc();

    // 9. Synchroniser le cache localStorage
    _majProgression(90, 'Synchronisation du cache…');
    await db.syncToLocalStorageCache();

    // 10. Les valeurs calculées
    var recalcule = nbEcrites > 0 ? _recalculerApresFusion() : false;

    // 11. Marquer comme modifié (il faudra réenregistrer le codex)
    marquerModification();

    // 12. Résumé final
    _majProgression(100, 'Fusion terminée !');
    await new Promise(function(r) { setTimeout(r, 800); });
    _masquerProgression();

    // #1186 : la fin propose le geste qui garde la fusion (« Mettre à jour le codex », le geste existant).
    var mettreAJour = await uiDialogues.confirmerAction({
        titre: 'Fusionner avec un codex',
        message: _direLaFinDeLaFusion(externe.manifeste.nom, analyse, externe.donnees, plan.choix, statsTravaux, recalcule),
        texteConfirmer: 'Mettre à jour le codex',
        texteAnnuler: 'Fermer',
        preformate: true
    });
    if (mettreAJour) await actionEnregistrer();


    } catch (erreur) {
        _masquerProgression();
        notifications.erreur('Erreur lors de la fusion', erreur.message);
        console.error('📂 Fusion : erreur', erreur);
    }
}

/* ===============================
   COMPARAISON DE CODEX (#243)
   Rapport diagnostic copiable + téléchargeable, sans appliquer
   aucune modification au codex local.
   =============================== */

// Mémoire du dernier rapport généré (pour Copier / Télécharger)
var _dernierRapportComparaison = null;
var _dernierRapportNomFichier = null;

/**
 * Compare le codex actif avec un codex externe et affiche un rapport texte.
 * Aucune donnée locale n'est modifiée.
 */
async function actionComparer() {
    _fermerMenu();

    if (!_etat.actif) {
        notifications.info('Aucun codex actif', 'Ouvre d\'abord un codex (ou mets à jour le codex avec tes données), puis utilise « Comparer » pour analyser les différences avec un autre codex.');
        return;
    }

    var fichier = await ouvrirDialogueFichier();
    if (!fichier) return;

    _afficherProgression('Comparaison de codex', fichier && fichier.name);
    _majProgression(0, 'Lecture du codex externe…');
    await _yield();

    try {
        var externe = await lireCodexExterne(fichier);

        _majProgression(20, 'Lecture des données locales…');
        await _yield();

        var toutesLesCles = await db.keys();
        var clesFiltrees = toutesLesCles.filter(function(c) {
            return !c.startsWith('_codex_') && !c.startsWith('_');
        });
        var donneesLocales = {};
        for (var i = 0; i < clesFiltrees.length; i++) {
            var val = await db.get(clesFiltrees[i], null);
            if (val !== null) donneesLocales[clesFiltrees[i]] = val;
        }

        _majProgression(65, 'Analyse des différences…');
        await _yield();
        var auxArchives = _copiesAuxArchivesIci();
        externe.donnees = _sansLesTrimestresAnonymises(donneesLocales, externe.donnees).donnees;   // 2 janv. 2027 : ils ne se fusionnent pas
        var analyse = _analyserFusion(donneesLocales, externe.donnees, { auxArchives: auxArchives });
        var prises = _copiesPrisesDeLAutre(analyse, {});
        var fichiersAImporter = (externe.travauxListe || []).filter(function(ch) {
            var id = _idDuChemin(ch);
            return prises[id] && !auxArchives[id];
        }).length;

        _majProgression(90, 'Construction du rapport…');
        await _yield();

        var rapport = _construireRapportComparaison(externe, analyse, fichiersAImporter);

        _masquerProgression();
        _afficherModalComparaison(externe, analyse, rapport);

    } catch (erreur) {
        _masquerProgression();
        notifications.erreur('Erreur lors de la comparaison', erreur.message);
        console.error('📂 Comparaison : erreur', erreur);
    }
}

/**
 * Construit le rapport texte détaillé (liste exhaustive des clés par catégorie).
 * @returns {string}
 */
function _construireRapportComparaison(externe, analyse, fichiersAImporter) {
    var lignes = [];
    var nomLocal = _etat.nom || '(codex local)';
    var nomExterne = (externe.manifeste && externe.manifeste.nom) || '(codex externe)';

    lignes.push('═══ Rapport de comparaison de codex ═══');
    lignes.push('Généré le : ' + _formaterDateLocale(new Date().toISOString()));
    lignes.push('');
    lignes.push('Codex local   : ' + nomLocal);
    if (_etat.manifeste) {
        lignes.push('  Dernière mise à jour : ' + _formaterDateLocale(_etat.manifeste.dateDerniereModification));
        lignes.push('  Trimestre : ' + (_etat.manifeste.trimestre || 'non défini'));
    }
    lignes.push('');
    lignes.push('Codex externe : ' + nomExterne);
    if (externe.manifeste) {
        lignes.push('  Dernière mise à jour : ' + _formaterDateLocale(externe.manifeste.dateDerniereModification));
        lignes.push('  Trimestre : ' + (externe.manifeste.trimestre || 'non défini'));
        lignes.push('  Auteur : ' + (externe.manifeste.auteur || 'non défini'));
    }
    lignes.push('');

    var entre = _direCeQuiEntre(analyse, externe.donnees, {});

    lignes.push('───────── Synthèse ─────────');
    lignes.push('Clés identiques             : ' + analyse.identiques);
    lignes.push('Viendraient de l\'autre codex : ' + (entre.venues || 'rien'));
    if (entre.versLaCorbeille) lignes.push('Iraient à la corbeille      : ' + entre.versLaCorbeille);
    lignes.push('Différents des deux côtés   : ' + analyse.conflits.length);
    lignes.push('Fichiers de productions à recevoir : ' + fichiersAImporter);
    if (analyse.auxArchives > 0) lignes.push('Aux archives ici, non repris : ' + analyse.auxArchives);
    lignes.push('Rien n\'est effacé : ce qui n\'est qu\'ici est gardé.');
    lignes.push('');

    function bloc(titre, items, marqueur) {
        if (!items || items.length === 0) return;
        lignes.push('───────── ' + titre + ' (' + items.length + ') ─────────');
        var tries = items.slice().sort();
        for (var i = 0; i < tries.length; i++) {
            lignes.push('  ' + marqueur + ' ' + tries[i]);
        }
        lignes.push('');
    }

    // Le rapport se copie et s'envoie : des clés et des ids, jamais de noms.
    bloc('Éléments qui viendraient de l\'autre codex, par clé', Object.keys(analyse.ajouts).map(function(c) {
        return c + ' : ' + analyse.ajouts[c].length;
    }).concat(Object.keys(analyse.parContenu).map(function(c) {
        return c + ' : ' + analyse.parContenu[c].ajouts;
    })), '←');
    bloc('Clés absentes ici, qui viendraient de l\'autre codex', analyse.importees, '←');
    bloc('Vers la corbeille, par clé', Object.keys(analyse.versLaCorbeille).map(function(c) {
        return c + ' : ' + analyse.versLaCorbeille[c].length;
    }), '✗');
    bloc('CONFLITS — différent des deux côtés', analyse.conflits.map(function(c) {
        return c.id === undefined ? c.cle : c.cle + ' · ' + c.id;
    }), '⚠');
    bloc('Réglages de cet appareil (gardés tels qu\'ici)', analyse.appareil, '·');
    bloc('Valeurs calculées (recalculées après la fusion)', analyse.calculees, '·');

    lignes.push('───────── Fin du rapport ─────────');
    return lignes.join('\n');
}

/**
 * Affiche la modale de comparaison avec le rapport pré-rempli.
 */
function _afficherModalComparaison(externe, analyse, rapport) {
    _dernierRapportComparaison = rapport;

    var nomExterne = (externe.manifeste && externe.manifeste.nom) || 'externe';
    var horodatage = new Date().toISOString().slice(0, 16).replace('T', '-').replace(':', 'h');
    _dernierRapportNomFichier = 'comparaison-codex-' + nomExterne.replace(/[^a-z0-9-]+/gi, '-') + '-' + horodatage + '.txt';

    var resume = document.getElementById('codex-comparer-resume');
    if (resume) {
        var entre = _direCeQuiEntre(analyse, externe.donnees, {});
        resume.textContent = 'Comparaison avec « ' + nomExterne + ' » : ' +
            analyse.identiques + ' clé(s) identique(s) ; ' +
            (entre.venues ? entre.venues + ' viendraient de l\'autre codex' : 'rien de neuf ne viendrait de l\'autre codex') + ' ; ' +
            analyse.conflits.length + ' conflit(s).';
    }

    var textarea = document.getElementById('codex-comparer-rapport');
    if (textarea) textarea.value = rapport;

    var modal = document.getElementById('modalCodexComparer');
    if (modal) modal.classList.add('actif');
}

function fermerModalComparer() {
    var modal = document.getElementById('modalCodexComparer');
    if (modal) modal.classList.remove('actif');
}

async function copierRapportComparaison() {
    if (!_dernierRapportComparaison) return;
    try {
        await navigator.clipboard.writeText(_dernierRapportComparaison);
        var btn = document.querySelector('[data-action="Codex.copierRapportComparaison"]');
        if (btn) {
            var orig = btn.innerHTML;
            btn.innerHTML = '<span class="icone-inline icone-inline--check" aria-hidden="true"></span>Copié';
            setTimeout(function() { btn.innerHTML = orig; }, 1500);
        }
    } catch (e) {
        // Fallback : sélectionne le textarea pour copie manuelle
        var ta = document.getElementById('codex-comparer-rapport');
        if (ta) { ta.focus(); ta.select(); }
        notifications.warning('Copie automatique refusée', 'Le texte est sélectionné — fais Cmd+C / Ctrl+C.');
    }
}

function telechargerRapportComparaison() {
    if (!_dernierRapportComparaison) return;
    var blob = new Blob([_dernierRapportComparaison], { type: 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = _dernierRapportNomFichier || 'comparaison-codex.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function() { URL.revokeObjectURL(url); }, 1000);
}

/**
 * Exporter une sélection de données (par trimestre) dans un codex partiel.
 * Génère un ZIP contenant uniquement les trimestres choisis + clés globales + blobs associés.
 */
async function actionExporterSelection() {
    _fermerMenu();

    _afficherProgression('Export sélectif');
    _majProgression(0, 'Lecture des données…');
    await _yield();

    try {

    // 1. Collecter toutes les données depuis IndexedDB
    var toutesLesCles = await db.keys();
    var clesFiltrees = toutesLesCles.filter(function(c) {
        return !c.startsWith('_codex_') && !c.startsWith('_');
    });
    var donnees = {};
    for (var i = 0; i < clesFiltrees.length; i++) {
        var val = await db.get(clesFiltrees[i], null);
        if (val !== null) donnees[clesFiltrees[i]] = val;
        if (i % 20 === 0) {
            _majProgression(Math.round((i / clesFiltrees.length) * 20),
                'Lecture des données…', (i + 1) + '/' + clesFiltrees.length);
            await _yield();
        }
    }

    _masquerProgression();

    // T2 : le démo n'est pas un trimestre qu'un codex emporte.
    donnees = _sansLeDemo(donnees);

    // 2. Détecter les trimestres disponibles
    var trimestres = _detecterTrimestresDisponibles(donnees);

    if (trimestres.length === 0) {
        notifications.info('Aucun trimestre détecté dans les données.', 'Il n\'y a rien à exporter.');
        return;
    }

    if (trimestres.length === 1) {
        notifications.info('Un seul trimestre détecté (' + trimestres[0] + ').', 'Utilise « Mettre à jour le codex » pour un export complet.');
        return;
    }

    // 3. Proposer le choix des trimestres
    var listeChoix = 'Quels trimestres exporter ?\n\n';
    for (var t = 0; t < trimestres.length; t++) {
        var nbCles = Object.keys(donnees).filter(function(c) {
            return c.startsWith(trimestres[t] + '_');
        }).length;
        listeChoix += (t + 1) + '.  ' + _formaterNomTrimestre(trimestres[t]) + '  (' + nbCles + ' clés)\n';
    }
    listeChoix += '\nEntrer les numéros séparés par des virgules (ex: 1,3)\nou "tous" pour tout exporter :';

    var choix = await uiDialogues.demanderSaisie({
        titre: 'Export sélectif',
        message: listeChoix,
        preformate: true
    });
    if (!choix) return;

    // 4. Parser la sélection
    var trimestresChoisis = [];
    var choixTrim = choix.trim().toLowerCase();

    if (choixTrim === 'tous' || choixTrim === 'tout') {
        trimestresChoisis = trimestres.slice();
    } else {
        var nums = choixTrim.split(/[,;\s]+/);
        for (var n = 0; n < nums.length; n++) {
            var idx = parseInt(nums[n].trim(), 10);
            if (!isNaN(idx) && idx >= 1 && idx <= trimestres.length) {
                var pref = trimestres[idx - 1];
                if (trimestresChoisis.indexOf(pref) === -1) {
                    trimestresChoisis.push(pref);
                }
            }
        }
    }

    if (trimestresChoisis.length === 0) {
        notifications.warning('Aucun trimestre sélectionné. Export annulé.');
        return;
    }

    // 5. Filtrer les données
    var resultat = _filtrerDonneesPourExport(donnees, trimestresChoisis, true);
    var donneesFiltrees = resultat.donneesFiltrees;

    // 6. Confirmer avec résumé
    var nomsTrimestres = trimestresChoisis.map(function(p) { return _formaterNomTrimestre(p); }).join(', ');
    var resume = 'Export sélectif : ' + nomsTrimestres + '\n\n' +
        'Clés à exporter : ' + resultat.stats.gardees + '\n' +
        'Clés exclues : ' + resultat.stats.exclues + '\n' +
        '(Les données globales sont toujours incluses)\n\n' +
        'Continuer ?';

    if (!(await uiDialogues.confirmerAction({
        titre: 'Export sélectif',
        message: resume,
        texteConfirmer: 'Continuer',
        preformate: true
    }))) return;

    // 7. Construire le ZIP partiel
    _afficherProgression('Export sélectif');
    _majProgression(25, 'Préparation du ZIP…');
    await _yield();

    if (typeof JSZip === 'undefined') {
        _masquerProgression();
        throw new Error('JSZip non disponible.');
    }

    var zip = new JSZip();

    // 7a. Données JSON filtrées
    var json = JSON.stringify(donneesFiltrees, null, 0);
    zip.file(NOM_DONNEES, json);

    // 7b. Blobs travaux associés aux trimestres sélectionnés
    var nbBlobs = 0;
    var tailleTotale = 0;
    zip.folder(DOSSIER_TRAVAUX);
    // #991 : les copies ne sont plus confiées à JSZip ; on n'en garde que la référence, et
    // `FichierSortant.assemblerZip` les range, comme pour « Mettre à jour le codex » (lot J0).
    var copies = [];
    var rangDeLaCopie = {};

    // Collecter les IDs de fichiers référencés dans les données filtrées
    // #1014 : les trois listes, comme le codex entier ; seules les copies de travail comptent
    // pour l'avertissement.
    var cleFT = _clesDesListesDeFichiers(Object.keys(donneesFiltrees), LISTES_DE_FICHIERS);
    var compteDesCopies = _creerCompteDesCopies();

    if (cleFT.length > 0 && typeof travauxStockage !== 'undefined') {
        var tousLesFichiers = [];
        var estUneCopieSel = [];
        for (var ft = 0; ft < cleFT.length; ft++) {
            var liste = donneesFiltrees[cleFT[ft].cle];
            if (Array.isArray(liste)) {
                for (var lf = 0; lf < liste.length; lf++) {
                    tousLesFichiers.push(liste[lf]);
                    estUneCopieSel.push(cleFT[ft].liste === 'fichiersTravaux');
                }
            }
        }

        for (var j = 0; j < tousLesFichiers.length; j++) {
            var f = tousLesFichiers[j];
            var copieTrouvee = false;
            try {
                var blob = await travauxStockage.recupererBlob(f.id);
                if (blob) {
                    copieTrouvee = true;
                    var ext = _extensionDansLeCodex(f.nomFichier);
                    // Comme `genererCodex` : un tampon d'octets est enveloppé, et un même nom
                    // déposé deux fois garde le dernier (ce que faisait JSZip).
                    if (!(blob instanceof Blob)) blob = new Blob([blob]);
                    var nomEntree = DOSSIER_TRAVAUX + '/' + f.id + '.' + ext;
                    if (Object.prototype.hasOwnProperty.call(rangDeLaCopie, nomEntree)) {
                        copies[rangDeLaCopie[nomEntree]].blob = blob;
                    } else {
                        rangDeLaCopie[nomEntree] = copies.length;
                        copies.push({ nom: nomEntree, blob: blob });
                    }
                    nbBlobs++;
                    tailleTotale += blob.size || 0;
                }
            } catch (e) {
                console.warn('📂 Export sélectif : blob ignoré pour ' + f.id, e.message);
            }
            if (estUneCopieSel[j]) compteDesCopies.noter(f, copieTrouvee);
            if (j % 5 === 0) {
                _majProgression(25 + Math.round((j / tousLesFichiers.length) * 35),
                    'Ajout des fichiers travaux…', nbBlobs + '/' + tousLesFichiers.length);
                await _yield();
            }
        }
    }

    // 7b bis. #1012 — des copies attendues de la sélection n'ont pas de fichier : la même fenêtre
    //     que l'avertissement du codex, avant d'écrire. « Annuler » a le focus (variante `danger`)
    //     et n'écrit rien, sans message.
    if (compteDesCopies.manquantes > 0) {
        _masquerProgression();
        var avertissement = construireAvertissementSelectionIncomplete(compteDesCopies.manquantes, compteDesCopies.attendues);
        if (await uiDialogues.confirmerAction({
            titre: avertissement.titre,
            message: avertissement.message,
            texteAnnuler: 'Annuler',
            texteConfirmer: avertissement.texteConfirmer,
            variante: 'danger',
            preformate: true
        }) !== true) return;
        _afficherProgression('Export sélectif');
        _majProgression(60, 'Préparation du ZIP…');
    }

    // 7c. Manifeste (partiel)
    var maintenant = new Date().toISOString();
    var manifeste = {
        formatVersion: FORMAT_VERSION,
        appVersion: _obtenirVersionApp(),
        nom: (_etat.nom || _genererNomCodex()) + ' (sélection)',
        auteur: _etat.manifeste ? _etat.manifeste.auteur : '',
        dateCreation: maintenant,
        dateDerniereModification: maintenant,
        appareil: _appareilPourLeManifeste().appareil,
        navigateur: _appareilPourLeManifeste().navigateur,   // #244 (11 mai 2026) · #1186 : la lecture unique
        userAgent: navigator.userAgent,             // #244 (string complète pour diagnostic)
        trimestre: trimestresChoisis.join(', '),
        exportSelectif: true,
        trimestresInclus: trimestresChoisis,
        contenu: {
            cles: Object.keys(donneesFiltrees),
            nombreFichiersTravaux: nbBlobs,
            tailleTotaleOctets: new Blob([json]).size + tailleTotale,
            listesDeFichiers: LISTES_DE_FICHIERS.slice()   // #1014
        },
        historique: []
    };

    zip.file(NOM_MANIFESTE, JSON.stringify(manifeste, null, 2));

    // 8. Générer le blob
    _majProgression(65, 'Compression du ZIP…');
    var zipBlob = await window.FichierSortant.assemblerZip(zip, copies, function(pourcent) {
        _majProgression(65 + Math.round(pourcent * 0.30),
            'Compression du ZIP…', window.formaterPourcentage(Math.round(pourcent)));
    });

    _majProgression(98, 'Enregistrement…');
    await _yield();

    // 9. Sauvegarder. #1012 (règle de Cowork, 1er oct. 2026) : une sélection n'est pas le codex
    //    de l'espace. Elle ne s'écrit jamais dans le fichier tenu, demande toujours où écrire,
    //    et sa destination n'est jamais adoptée : « Mettre à jour le codex » y écrirait ensuite
    //    le codex entier, « Dans le même fichier ».
    var nomFichier = _genererNomFichier(manifeste.nom);
    var resultatSave = await sauvegarderVersDestination(zipBlob, nomFichier, { forcerDialogue: true, sansAdoption: true });

    _majProgression(100, 'Export terminé !');
    await new Promise(function(r) { setTimeout(r, 500); });
    _masquerProgression();

    if (resultatSave.methode !== 'annule') {

        notifications.succes(
            'Export sélectif terminé',
            nomsTrimestres + ' — ' + window.TailleFichier.dire(zipBlob.size)
        );
    }

    } catch (erreur) {
        _masquerProgression();
        notifications.erreur('Erreur lors de l\'export sélectif', erreur.message);
        console.error('📂 Export sélectif : erreur', erreur);
    }
}

/**
 * Formate un préfixe de trimestre en nom lisible.
 * @param {string} prefixe - ex: "h2026", "a2025", "demo"
 * @returns {string} - ex: "Hiver 2026", "Automne 2025", "Démo"
 */
function _formaterNomTrimestre(prefixe) {
    if (prefixe === 'demo') return 'Démo';
    var saison = prefixe.charAt(0);
    var annee = prefixe.substring(1);
    if (saison === 'h' || saison === 'e' || saison === 'a') {
        return (window.nomSession ? window.nomSession(saison) : saison) + ' ' + annee;
    }
    return prefixe;
}

/**
 * Fermer le codex actif
 */
async function actionFermer() {
    _fermerMenu();

    if (_etat.modificationsDepuis) {
        if (!(await uiDialogues.confirmerAction({
            titre: 'Ton codex n\'a pas tes derniers changements',
            message: 'Tes données restent dans l\'application ; seul le fichier du codex n\'est pas à jour. Fermer le codex quand même ?',
            texteConfirmer: 'Fermer'
        }))) {
            return;
        }
    }

    fermerCodex();

    notifications.succes('Codex fermé');
}

/**
 * Formate une date ISO en format lisible local
 */
function _formaterDateLocale(dateISO) {
    if (!dateISO) return 'jamais';
    try {
        var d = new Date(dateISO);
        return window.dateEnLettres(d, {
            year: 'numeric', month: 'long', day: 'numeric',
            hour: '2-digit', minute: '2-digit'
        });
    } catch (e) {
        return dateISO;
    }
}

/* ===============================
   API PUBLIQUE
   =============================== */

window.Codex = {
    // Initialisation
    initialiser: initialiserCodex,

    // Opérations principales
    generer: genererCodex,
    charger: chargerCodex,
    fermer: fermerCodex,

    // Validation / lecture
    valider: validerCodex,
    lireManifeste: lireManifeste,
    estUnFichierDeCodex: estUnFichierDeCodex,
    lireExterne: lireCodexExterne,
    partDuDemo: _partDuDemo,   // T2 du chantier du démo : aussi pour les fichiers anciens (import-export.js)
    construireBilanImport: construireBilanImport,
    construireAvertissementCopiesManquantes: construireAvertissementCopiesManquantes,
    construireInviteFermerOnglet: construireInviteFermerOnglet,
    construireAvertissementSelectionIncomplete: construireAvertissementSelectionIncomplete,
    evaluerPrevolStockage: evaluerPrevolStockage,
    // Internes exposés pour les tests Vitest (#1182 — la fusion copie par copie ;
    // #335 C — vérification de persistance post-import ; #336 D — purge)
    _analyserFusion: _analyserFusion,
    // 1.299, lot B : le travail fait avant tout trimestre (fonctions pures, pour la sentinelle)
    _verserLeTravailSansTrimestre: _verserLeTravailSansTrimestre,
    _retirerLesRangeesDuTravailVerse: _retirerLesRangeesDuTravailVerse,
    _direLeTravailSansTrimestre: _direLeTravailSansTrimestre,
    _direLeTravailVerse: _direLeTravailVerse,
    _fenetreTravailSansTrimestre: _fenetreTravailSansTrimestre,
    _ceQueLOuvertureFeraitPerdre: _ceQueLOuvertureFeraitPerdre,
    _sansLesTrimestresAnonymises: _sansLesTrimestresAnonymises,
    _fenetreAvantDeRemplacer: _fenetreAvantDeRemplacer,
    _phrasesDeLaFusion: _phrasesDeLaFusion,
    _valeurApresFusion: _valeurApresFusion,
    _clesAEcrire: _clesAEcrire,
    _copiesPrisesDeLAutre: _copiesPrisesDeLAutre,
    _direLaFinDeLaFusion: _direLaFinDeLaFusion,
    _modeleDeLaFenetre: _modeleDeLaFenetre,   // #1186 — ce que la fenêtre de fusion montre
    _decrireLeConflit: _decrireLeConflit,
    _direCeQuiEntre: _direCeQuiEntre,   // tableau blanc, lot B : jugé par tests/unit/tableau-blanc-tableaux.test.js
    _ecrireLaFusion: _ecrireLaFusion,
    _recalculerApresFusion: _recalculerApresFusion,
    _familleDeLaCle: _familleDeLaCle,
    _verifierEcritureTemoins: _verifierEcritureTemoins,
    _detecterModeleAnterieur: _detecterModeleAnterieur,
    _fenetreModeleAnterieur: _fenetreModeleAnterieur,
    _aRelier: _aRelier, _avecLesIdsDIci: _avecLesIdsDIci,   // 1.318.1, C3
    _codexPlusRecentQueLApp: _codexPlusRecentQueLApp,   // hors ligne, lot 1
    _compterEvaluationsDepuis: _compterEvaluationsDepuis,
    _direCopiesEvalueesDepuis: _direCopiesEvalueesDepuis,
    _fenetreVersionPlusRecente: _fenetreVersionPlusRecente,
    _nomsPourLaGarde: _nomsPourLaGarde,
    _planifierPurgeEspace: _planifierPurgeEspace,
    _permettreLaMiseAJourMalgreLInterruption: _permettreLaMiseAJourMalgreLInterruption,   // 1.322
    MOTS_MAJ_APRES_INTERRUPTION: MOTS_MAJ_APRES_INTERRUPTION,
    _garderRaiEtSoloDUnCodexDAvant: _garderRaiEtSoloDUnCodexDAvant,   // #1118
    _raiEtSoloRestentCeuxDIci: _raiEtSoloRestentCeuxDIci,
    _nomHabituelDuCodexAPart: _nomHabituelDuCodexAPart,   // #1020
    construireAvisCodexAPartRouvert: construireAvisCodexAPartRouvert,
    // #1077 — la règle des fichiers désignés, partagée avec trimestres.js et fichiers-restes.js
    LISTES_DE_FICHIERS: LISTES_DE_FICHIERS.slice(),
    LISTES_DU_DEMO: LISTES_DU_DEMO.slice(),
    idsReferencesParLesListes: _idsReferencesParLesListes,
    listesDeFichiersQuiRestent: _listesDeFichiersQuiRestent,
    cleReferenceDesFichiers: _cleReferenceDesFichiers,
    idsDuDemo: _idsDuDemo,
    _executerPurgeEspace: _executerPurgeEspace,
    // #614 — la fusion est une voie d'entrée de blobs vers le store `fichiers`
    // au même titre que `chargerCodex` : elle doit être testable directement.
    _fusionnerTravaux: _fusionnerTravaux,

    // Sauvegarde multi-plateforme
    sauvegarder: sauvegarderVersDestination,
    ouvrirDialogue: ouvrirDialogueFichier,

    // Menu en-tête
    toggleMenu: toggleMenu,
    actionOuvrir: actionOuvrir,
    ouvrirFichier: ouvrirFichier,
    actionEnregistrer: actionEnregistrer,
    derniereTentative: derniereTentative,
    cheminDeLaProchaineEcriture: cheminDeLaProchaineEcriture,   // parcours 6
    actionEnregistrerSous: actionEnregistrerSous,
    ecrireAPartAvantSuppression: ecrireCodexAPartAvantSuppression,   // #1007
    proposerAvantSuppression: proposerCodexAvantSuppression,         // #1007, second lot
    estAJour: function() { return !!(_etat.actif && !_etat.modificationsDepuis); },   // #1142 — la réparation du stock l'exige
    messageDeLaProposition: messageDeLaProposition,
    actionNouveau: actionNouveau,
    actionDetails: actionDetails,
    actionRenommer: actionRenommer,
    actionFusionner: actionFusionner,
    actionComparer: actionComparer,
    fermerModalComparer: fermerModalComparer,
    copierRapportComparaison: copierRapportComparaison,
    telechargerRapportComparaison: telechargerRapportComparaison,
    actionExporterSelection: actionExporterSelection,
    actionFermer: actionFermer,

    // État
    etat: etatCodex,
    marquerModification: marquerModification
};

/* ===============================
   AUTO-INITIALISATION
   =============================== */

// Initialiser quand le DOM est prêt
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialiserCodex);
} else {
    initialiserCodex();
}

})();
