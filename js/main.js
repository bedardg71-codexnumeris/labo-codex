/* ===============================
   MODULE 99: POINT D'ENTRÉE ET INITIALISATION
   Index: 50 10-10-2025a → Modularisation

   ⚠️ AVERTISSEMENT CRITIQUE ⚠️
   Ce module doit être chargé EN DERNIER après tous les autres modules.
   Il initialise l'application et attache tous les événements globaux.

   Contenu de ce module:
   - Initialisation au chargement du DOM
   - Événements de navigation principale
   - Démarrage de la section par défaut
   - Initialisations conditionnelles des modules
   =============================== */

(function() {
'use strict';

// Snapshot du build embarqué dans CE fichier (cf. BACKLOG #285).
// init-inline.js compare cette valeur au BUILD_ID lu depuis version.json :
// si différent, Safari file:// a probablement un main.js périmé en cache,
// et la séquence reload+bandeau s'enclenche. SYNCHRONISER À CHAQUE BUMP.
window._SCRIPT_BUILD_main = '1229-1453';

/* ===============================
   FONCTION GLOBALE: Génération d'ID uniques
   =============================== */
/**
 * Génère un ID unique avec préfixe, résistant aux collisions même en boucle
 * @param {string} prefix - Préfixe (ex: 'EVAL_', 'PROD_', 'CR')
 * @returns {string} - ID unique (ex: 'EVAL_1707123456789_k7x2m')
 */
window.genererIdUnique = (function() {
    let compteur = 0;
    return function(prefix) {
        prefix = prefix || '';
        compteur = (compteur + 1) % 0xFFFF;
        const ts = Date.now();
        const rnd = crypto.getRandomValues(new Uint8Array(6));
        const hex = Array.from(rnd, b => b.toString(16).padStart(2, '0')).join('');
        return prefix + ts + '_' + compteur.toString(16) + '_' + hex;
    };
})();

/* ===============================
   FONCTION GLOBALE: Toggle visibilité (Beta 97.1)
   =============================== */
/**
 * Toggle la visibilité d'un élément via la classe CSS .u-hide.
 * Remplace element.style.display = 'none'/'block'/'flex'/etc.
 * @param {HTMLElement|null} element - L'élément à montrer/cacher
 * @param {boolean} show - true pour montrer, false pour cacher
 */
/**
 * LIE UNE BARRE D'ACTIONS À SON FORMULAIRE (#503, 25 août 2026).
 *
 * ⚠⚠ POURQUOI UN OBSERVATEUR PLUTÔT QU'UN APPEL À CHAQUE OUVERTURE. Les boutons
 * d'une fiche — Dupliquer, Supprimer, Annuler, Enregistrer — tiraient leur
 * visibilité du formulaire qui les CONTENAIT : il disparaissait, ils
 * disparaissaient avec lui. Remontés dans la barre de section, ils n'ont plus
 * ce parent, et rien ne commande leur affichage.
 *
 * ⮕ Les accrocher à chaque endroit qui ouvre ou ferme le formulaire aurait
 * demandé de tous les trouver — et d'en retrouver un de plus au prochain
 * chantier, le jour où quelqu'un ajoute un chemin d'ouverture sans savoir que
 * des boutons en dépendent ailleurs. L'observateur, lui, regarde le formulaire :
 * quel que soit le chemin, la barre suit.
 *
 * @param {string} idFormulaire - le formulaire observé
 * @param {string} idActions - la barre qui doit le suivre
 */
window.lierActionsAuFormulaire = function(idFormulaire, idActions) {
    const formulaire = document.getElementById(idFormulaire);
    const actions = document.getElementById(idActions);
    if (!formulaire || !actions) return null;

    const synchroniser = function() {
        // `u-hide` OU un style inline : les deux ont cours dans le projet, et
        // ne regarder que l'un des deux laisserait la barre visible sur un
        // écran vide dans la moitié des cas.
        const masque = formulaire.classList.contains('u-hide')
            || formulaire.style.display === 'none';
        actions.classList.toggle('u-hide', masque);
        actions.style.display = masque ? 'none' : '';
    };

    synchroniser();
    const observateur = new MutationObserver(synchroniser);
    observateur.observe(formulaire, { attributes: true, attributeFilter: ['class', 'style'] });
    return observateur;
};

window.toggleDisplay = function(element, show) {
    if (!element) return;
    if (show) {
        element.classList.remove('u-hide');
        element.style.display = '';
    } else {
        element.classList.add('u-hide');
        element.style.display = 'none';
    }
};

/**
 * Vérifie si un étudiant est exclu des calculs du groupe.
 * Inactivité (registrariat) et décrochage (enseignant) : résultats affichés
 * jusqu'à la dernière présence, mais exclus des moyennes et statistiques.
 * @param {Object} etudiant - Objet étudiant avec propriété .statut
 * @returns {boolean}
 */
window.estEtudiantExclu = function(etudiant) {
    if (!etudiant || !etudiant.statut) return false;
    return etudiant.statut === 'inactif' || etudiant.statut === 'décrochage' || etudiant.statut === 'abandon';
};

/**
 * #749 lot 2 (L-2, 11 sept. 2026) — le MOT que porte un statut exclu, à côté de
 * la règle qui l'exclut. Ce sont les mots du sélecteur de Cadre › Trimestre
 * (« Inactivité », « Décrochage ») ; « abandon » est une valeur d'avant ce
 * sélecteur, encore présente en base : elle garde son mot. Un statut actif ou
 * inconnu rend '' — rien à afficher.
 * @param {string} statut
 * @returns {string}
 */
window.libelleStatutEtudiant = function(statut) {
    return { 'inactif': 'Inactivité', 'décrochage': 'Décrochage', 'abandon': 'Abandon' }[statut] || '';
};

/* ===============================
   FONCTIONS GLOBALES: Ressources supprimées volontairement (Beta 98.7)
   Empêche les fonctions assurer*() de réinjecter des gabarits
   que l'utilisateur a supprimés.
   =============================== */
// #683 (15 oct. 2026, décision de Grégoire à 11 h 04) — une suppression du matériel
// de départ ne vaut que pour SON trimestre. La marque se pose donc dans une clé du
// trimestre (`<trim>_ressourcesSupprimeesTrimestre`, CLES_NAMESPACEES). L'ancienne
// clé globale `ressourcesSupprimees` n'est ni migrée ni vidée : elle est LUE en plus,
// et les suppressions déjà faites gardent leur portée de tous les trimestres.
// ⚠ Pourquoi un autre nom que la clé nue : inscrite telle quelle au registre, les
// boucles de rapatriement des résidus nus (trimestres.js, forcerMigration,
// migrerResidusClesNues) déplaceraient l'ancienne marque globale dans le seul
// trimestre actif, puis l'effaceraient.
// ⚠ La portée de la marque suit celle de la collection : les `GABARIT_*` vivent dans
// des bibliothèques GLOBALES (`bibliothequeGrilles`, gabarits-utils.js) ; une marque
// par trimestre les ferait ressemer partout à la bascule suivante (#468/CO-25). Leur
// marque reste globale.
const CLE_RESSOURCES_SUPPRIMEES_TRIMESTRE = 'ressourcesSupprimeesTrimestre';
function marqueRessourceEstGlobale(id) {
    return String(id || '').indexOf('GABARIT_') === 0;
}
/** La clé du trimestre actif, ou null si `cle()` retombe sur la clé nue (aucun trimestre connu). */
function cleRessourcesSupprimeesDuTrimestre() {
    if (typeof window.cle !== 'function') return null;
    const cleT = window.cle(CLE_RESSOURCES_SUPPRIMEES_TRIMESTRE);
    return cleT === CLE_RESSOURCES_SUPPRIMEES_TRIMESTRE ? null : cleT;
}

window.estRessourceSupprimee = function(id) {
    if ((db.getSync('ressourcesSupprimees', []) || []).includes(id)) return true;
    if (marqueRessourceEstGlobale(id)) return false;
    const cleT = cleRessourcesSupprimeesDuTrimestre();
    return !!cleT && (db.getSync(cleT, []) || []).includes(id);
};

window.marquerRessourceSupprimee = function(id) {
    let cleCible = 'ressourcesSupprimees';
    if (!marqueRessourceEstGlobale(id)) {
        const cleT = cleRessourcesSupprimeesDuTrimestre();
        if (cleT) {
            cleCible = cleT;
        } else {
            // Garde de boot (#358) : sans trimestre connu, la suppression reste durable
            // — mais à la portée de TOUS les trimestres, et ça se dit.
            console.warn(`[main] #683 : aucun trimestre actif, la suppression de « ${id} » est marquée pour tous les trimestres (clé globale ressourcesSupprimees).`);
        }
    }
    const supprimees = db.getSync(cleCible, []) || [];
    if (!supprimees.includes(id)) {
        supprimees.push(id);
        db.setSync(cleCible, supprimees);
        if (window.annoncerEcritureUsager) window.annoncerEcritureUsager(cleCible);   // lot F : geste hors témoin (marquerRessourceSupprimee)
    }
};

/* ===============================
   #684 (15 oct. 2026, décision de Grégoire à 11 h 20, issue (A)) — LES ANCIENS NOMS
   DU MATÉRIEL DE DÉPART, RATTRAPÉS UNE FOIS.
   Le §3 du 1er sept. a renommé les trois pièces semées, mais le semis ne renomme
   jamais ce qui est déjà en base (#682) : le script de Grégoire n'a atteint que lui.
   Table et condition reprises de `scripts/renommage-682-materiel-seme.js` : un nom
   n'est réécrit QUE s'il est égal, au caractère près, à l'ancien libellé écrit par
   le code, et c'est revérifié DANS le mutateur. Tout autre nom appartient à
   l'usager. Écriture dans les données de collègues qui ne l'ont pas demandée :
   autorisée par Grégoire pour ce cas seulement ; le nom d'une grille s'imprime sur
   le PDF des élèves (assumé par lui).
   Portée : chaque trimestre du registre, archivés compris (les copies y vivent).
   =============================== */
window.FLAG_MIGRATION_NOMS_MATERIEL_684 = 'migration_noms_materiel_depart_684_20261015_done';
const PIECES_MATERIEL_684 = [
    { id: 'GRILLE_GENERIQUE', collection: 'grillesTemplates',
      ancien: 'Grille générique (exemple)', nouveau: 'Grille de départ' },
    { id: 'ECHELLE_IDME_DEPART', collection: 'echellesTemplates',
      ancien: 'Échelle IDME (point de départ)', nouveau: 'Échelle de départ (IDME)' },
    { id: 'CART_GENERIQUE', collection: 'cartouches_GRILLE_GENERIQUE',
      ancien: 'Cartouche générique (exemple)', nouveau: 'Cartouche de départ' }
];

/** @returns {Promise<{renommes: Array<{cle: string, id: string}>}>} */
window.migrerNomsMaterielDeDepart684 = async function() {
    const renommes = [];
    const trimestres = (db.getSync('trimestres', []) || []).filter(t => t && t.id);
    for (const t of trimestres) {
        for (const p of PIECES_MATERIEL_684) {
            const cleT = `${t.id}_${p.collection}`;
            const lue = db.getSync(cleT, null);
            if (!Array.isArray(lue) || !lue.some(o => o && o.id === p.id && o.nom === p.ancien)) continue;
            await db.modifier(cleT, (lues) => {
                const liste = Array.isArray(lues) ? lues : [];
                const item = liste.find(o => o && o.id === p.id);
                // ⚠ ÉGALITÉ STRICTE, revérifiée à l'instant de l'écriture : aucune normalisation.
                if (!item || item.nom !== p.ancien) return undefined;
                item.nom = p.nouveau;
                renommes.push({ cle: cleT, id: p.id });
                return liste;
            }, []);
        }
    }
    return { renommes };
};

/** Au démarrage (auDbReady) : une fois, puis le drapeau daté. Sur une erreur, pas de drapeau : réessai. */
window.lancerMigrationNomsMateriel684 = async function() {
    if (db.getSync(window.FLAG_MIGRATION_NOMS_MATERIEL_684, false)) return;
    try {
        const { renommes } = await window.migrerNomsMaterielDeDepart684();
        if (typeof db.flush === 'function') await db.flush();
        db.setSync(window.FLAG_MIGRATION_NOMS_MATERIEL_684, window.dateLocaleYMD ? window.dateLocaleYMD() : true);
        if (renommes.length) console.warn(`[migration #684] ${renommes.length} nom(s) du matériel de départ mis à jour.`, renommes);
    } catch (e) {
        console.error('[migration #684] erreur — drapeau non posé, réessai au prochain démarrage :', e);
    }
};

// IDs des gabarits hardcodés (réinjectés par assurer*() si absents).
// #468/CO-25 (21 août 2026) : les GABARIT_* de gabarits-utils.js y entrent aussi.
// Ils étaient re-semés à CHAQUE chargement sans que leur suppression laisse la
// moindre trace — cette liste est ce qui fait poser le tombstone, donc ce qui
// rend la suppression durable.
// ↻ #690 (2 sept. 2026) — LES HUIT ÉCHELLES DISCIPLINAIRES SONT RETIRÉES D'ICI.
// Elles y étaient au motif, écrit dans `echelles-bibliotheque.js`, qu'une
// suppression doit rester durable. Ce motif est périmé depuis le retrait du semis
// du 1er septembre : mesuré, le tombstone n'a que quatre lecteurs et aucun ne les
// regarde, et le chemin d'import ne le consulte pas du tout. Elles n'y faisaient
// plus qu'écrire une marque que personne ne relit. Leur identifiant portait le
// prénom du collègue dont l'échelle venait, dans un fichier servi au navigateur
// de tout le monde. ⚠ Ce qui reste dans cette liste est VIVANT : chacun de ces
// identifiants est semé par un `assurer*()`, et l'y retirer rendrait une
// suppression réversible. La sentinelle #464, cas D, garde nommément les cinq.
//
// ⚠ UNE GARDE QUI SE TAIT (#629, relue au ménage 1.305, lot C). Les lecteurs de cette
// liste (grilles.js, cartouches.js, echelles.js, donnees-v2.js, parcours-evaluer.js)
// écrivent tous `window.IDS_GABARITS_HARDCODES && window.IDS_GABARITS_HARDCODES.includes(id)`.
// Si la liste manque, la condition est fausse SANS UN MOT : la suppression se fait,
// la marque « supprimée » n'est pas écrite, et le modèle semé revient au démarrage
// suivant. La liste ne peut manquer que si ce fichier n'a pas été exécuté ; elle est
// posée ici, au chargement, avant tout geste. Qui déplace cette déclaration, ou la rend
// tardive, rend réversibles les suppressions de modèles semés, sans erreur à l'écran.
window.IDS_GABARITS_HARDCODES = [
    'ECHELLE_GENERIQUE',
    'GRILLE_GENERIQUE', 'CART_GENERIQUE',
    // §2 du PLAN-2026-09-01 (1er sept. 2026) — l'échelle IDME de départ est semée
    // à chaque initialisation du module Échelles. Sans son id ICI, l'utilisateur
    // qui la supprime la verrait revenir au boot suivant.
    'ECHELLE_IDME_DEPART',
    'GABARIT_ECHELLE_IDME', 'GABARIT_ECHELLE_STD_MASTERY',
    'GABARIT_GRILLE_ANALYTIQUE', 'GABARIT_GRILLE_CHECKLIST_SPE',
    'GABARIT_GRILLE_STD_OBJECTIFS'
];

/* ===============================
   FONCTIONS GLOBALES: Formatage de dates (Beta 97.1 - #68)
   3 formats canoniques, tous acceptent ISO string, tous avec TZ fix
   =============================== */
/** "6 février 2026" */
window.formaterDate = function(dateISO) {
    if (!dateISO) return '—';
    const date = new Date(dateISO + 'T12:00:00');
    return window.dateEnLettres(date, { year: 'numeric', month: 'long', day: 'numeric' });
};

/** "6 fév." */
window.formaterDateCourte = function(dateISO) {
    if (!dateISO) return '—';
    const date = new Date(dateISO + 'T12:00:00');
    return date.toLocaleDateString('fr-CA', { day: 'numeric', month: 'short' });
};

/** "jeudi 6 février 2026" */
window.formaterDateComplete = function(dateISO) {
    if (!dateISO) return '—';
    const date = new Date(dateISO + 'T12:00:00');
    return window.dateEnLettres(date, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
};

/* ===============================
   FONCTION GLOBALE: Badge de pratique de notation
   =============================== */
/**
 * Génère un badge HTML indiquant la pratique de notation
 * Fonction globale unique utilisée partout dans l'application
 * @param {string} type - 'SOM' ou 'PAN' (fourni par calculerTousLesIndices)
 * @param {boolean} compact - true pour version compacte (profil), false pour version normale
 * @returns {string} - HTML du badge avec classes CSS
 */
window.genererBadgePratique = function(type, compact = false) {
    const config = db.getSync(cle('modalitesEvaluation'), null) || {};
    const typePAN = config.typePAN || 'maitrise';

    let classe = compact ? 'badge-pratique-compact' : 'badge-pratique';

    // Session B : code dérivé du registre (source unique). SOM direct ; sinon le
    // typePAN (maitrise/standards/specifications/denotation) → code via le registre
    // (maitrise et inconnu retombent sur STD, comportement historique préservé).
    const code = (type === 'SOM')
        ? 'SOM'
        : (typeof obtenirCodePratique === 'function' ? obtenirCodePratique(typePAN) : 'STD');
    classe += ' ' + code.toLowerCase();
    // 21 nov. 2026 (« le sigle suit le nom ») : le texte est le SIGLE affiché (registre), la classe reste le code interne.
    const sigle = (typeof sigleDuCode === 'function') ? sigleDuCode(code) : code;

    return `<span class="${classe}">${sigle}</span>`;
};

// ✅ Fonction reactiverGroupeDemo() supprimée (Beta 93.5)
// Le groupe démo est maintenant géré via checkbox dans le formulaire Trimestre

// ✅ Fonction prechargerGroupeDemo() supprimée (Beta 93.5)
// Le groupe démo est maintenant géré via checkbox dans le formulaire Trimestre
// L'import s'effectue uniquement quand l'utilisateur coche la checkbox

// ===============================
// WRAPPERS — Fonctions extraites des onclick complexes (Phase 4)
// ===============================
// L'horaire se configure dans « Cadre › Trimestre » — section `calendrier`
// (« Cadre » dans la barre de navigation), et non dans `reglages`. Les deux noms
// de wrapper disent « Reglages » : ils datent d'une navigation antérieure. Ils
// sont conservés (index.html les référence : bouton « Trimestres » du bandeau
// archive, lien du bandeau d'alerte des présences), seule leur DESTINATION
// est corrigée.
//
// FIX (26 août 2026, retour d'un testeur) : « le lien ne débouche nulle
// part ». Deux fautes cumulées, chacune suffisante :
//   1. cette fonction faisait `location.href = '#calendrier-trimestre'` — le
//      dépôt n'a AUCUN routeur de hash (grep hashchange/location.hash = 0) —
//      puis appelait `afficherSousSectionActuelle`, qui n'existe nulle part.
//      Résultat : le clic changeait l'URL et rien d'autre ;
//   2. elle ÉCRASAIT au chargement le wrapper homonyme de saisie-presences.js
//      (main.js est chargé après), lequel visait de toute façon `reglages` :
//      la sous-section #calendrier-trimestre vit dans #section-calendrier, donc
//      même ce chemin-là n'affichait rien de visible.
// Une seule implémentation subsiste ; le doublon de saisie-presences.js est
// retiré. Répare du même coup le bouton « Trimestres » du bandeau archive.
window.naviguerVersReglagesTrimestre = function() {
    if (typeof afficherSection === 'function') afficherSection('calendrier');
    if (typeof afficherSousSection === 'function') afficherSousSection('calendrier-trimestre');
};
window.naviguerVersReglagesTrimestreDepuisPresences = window.naviguerVersReglagesTrimestre;
// #800 (niveau 3, assumé) : reload nu. Le bouton n'apparaît que si `version.json` vient de répondre
// (le serveur vivait une seconde avant) et ne suit aucune écriture de données ; sinon : `rechargerSiLeServeurRepond`.
// Même choix, même motif, pour les trois reloads de `reinitialiserDonnees` (import-export.js) : rien à préserver.
// 1.292 (23 déc. 2026) : avec la réserve hors ligne, recharger ne suffit plus, l'ancienne version reste servie tant
// que la nouvelle attend. « Recharger » active d'abord la version en attente (js/reserve-hors-ligne.js).
window.rechargerPage = function() {
    if (window.reserveHorsLigne && typeof window.reserveHorsLigne.activerPuisRecharger === 'function') {
        window.reserveHorsLigne.activerPuisRecharger();
        return;
    }
    window.location.reload();
};
window.ouvrirImportTxtCartouche = function() {
    var el = document.getElementById('fichier-import-txt-cartouche');
    if (el) el.click();
};
// Bug 31 mai : lire l'id de la pratique en édition via le getter VIVANT
// (l'ancien window.pratiqueEnEditionMateriel était un snapshot figé à null →
// ces trois boutons passaient null silencieusement). On no-op proprement si
// aucune pratique n'est ouverte plutôt que d'appeler avec null.
function _idPratiqueEnEdition() {
    return (typeof obtenirPratiqueEnEditionMateriel === 'function')
        ? obtenirPratiqueEnEditionMateriel()
        : null;
}
window.dupliquerPratiqueMaterielActive = function() {
    const id = _idPratiqueEnEdition();
    if (typeof dupliquerPratiqueMateriel === 'function' && id) {
        dupliquerPratiqueMateriel(id);
    }
};
window.supprimerPratiqueMaterielActive = function() {
    const id = _idPratiqueEnEdition();
    if (typeof supprimerPratiqueMateriel === 'function' && id) {
        supprimerPratiqueMateriel(id);
    }
};
window.appliquerPratiqueAuCoursActive = function() {
    const id = _idPratiqueEnEdition();
    if (typeof appliquerPratiqueAuCours === 'function') {
        appliquerPratiqueAuCours(id);
    }
};
// LE DÉMARRAGE ATTEND LA PAGE **ET** LA BASE (#1363, 22 déc. 2026). Avant, il partait à DOMContentLoaded seul : sous
// Safari, la base répond parfois après. Une clé de plus de 25 Ki caractères, qui ne vit qu'en IndexedDB, se lisait
// alors vide, et le module qui « assurait sa présence » écrivait sa valeur de départ PAR-DESSUS les données
// (reproduit sous WebKit : les interventions du trimestre remplacées par `[]`). Base déjà lisible à DOMContentLoaded
// (le cas courant) : `auDbPret` exécute tout de suite, l'ordre du démarrage ne change pas.
document.addEventListener('DOMContentLoaded', function () { window.auDbPret(demarrerLApplication); });

// LA FIN DU DÉMARRAGE (#1363) : `window.demarrageTermine` passe à `true` quand les étapes ASYNCHRONES lancées par
// `demarrerLApplication` ont fini (migrations, grille, échelle et cartouche de départ, espace de démo). Le dernier
// drapeau de migration ne suffit pas à le dire : la cartouche de départ s'écrivait après lui. Lu par les bancs
// (tests/integration/harness/attendre-application.js). `finally` ne retient pas l'erreur : elle reste signalée.
window.demarrageTermine = false;
let _etapesEnCours = 0;
function finirEtape() {
    _etapesEnCours--;
    if (_etapesEnCours === 0) window.demarrageTermine = true;
}
function suivreEtape(promesse) {
    if (!promesse || typeof promesse.finally !== 'function') return;
    _etapesEnCours++;
    promesse.finally(finirEtape);
}

function demarrerLApplication() {

    // #503 — les actions de fiche suivent leur formulaire, maintenant qu'elles
    // vivent dans la barre de section. Un couple par écran : le formulaire
    // observé, et la barre qui le suit.
    [
        ['formulaireProduction', 'actionsFicheProduction'],
        ['conteneurEditionGrille', 'actionsFicheGrille'],
        ['conteneurEditionEchelle', 'actionsFicheEchelle'],
        // 30 août 2026 — la cartouche rejoint les trois autres. Son formulaire
        // est `#infoCartouche`, basculé par `u-hide` dans cartouches.js.
        ['infoCartouche', 'actionsFicheCartouche']
    ].forEach(function(couple) {
        window.lierActionsAuFormulaire(couple[0], couple[1]);
    });

    // ===============================
    // FONCTION UTILITAIRE : Recalcul indices C-P
    // ===============================
    function recalculerIndicesSiDemande() {
        if (db.getSync('recalculerIndicesCP', null) === 'true') {
            db.setSync('recalculerIndicesCP', null); // Effacer le flag immédiatement
            if (typeof calculerEtStockerIndicesCP === 'function') {
                try {
                    calculerEtStockerIndicesCP();
                } catch (e) {
                    console.error('❌ [Main] Erreur lors du recalcul:', e);
                }
            } else {
                console.warn('⚠️ [Main] Fonction calculerEtStockerIndicesCP non disponible');
            }
        }
    }

    // ===============================
    // 0. ÉCOUTER LA SYNCHRONISATION IndexedDB
    // ===============================
    // Recharger les données quand la synchronisation IndexedDB → localStorage est terminée
    // ⚠ COURSE CORRIGÉE LE 7 AOÛT 2026 — la cause de #367 non migré.
    //
    // Ce bloc porte les MIGRATIONS AU BOOT. Il ne s'abonnait qu'à `db-ready`,
    // depuis `DOMContentLoaded`. Or `db.syncToLocalStorageCache()` émet cet
    // événement dès la fin de la synchro IndexedDB — qui peut se terminer AVANT
    // que ce code ait posé son écouteur. Dans ce cas l'événement est déjà passé,
    // l'écouteur ne se déclenche jamais, et TOUTES les migrations de ce bloc
    // sont sautées EN SILENCE — sans erreur, sans trace.
    //
    // Constat terrain (Grégoire, 7 août) : `migration_planification_seances_done`
    // encore à `false` et 38 entrées dans la clé nue, des heures après le
    // déploiement, avec un main.js pourtant à jour.
    //
    // `codex.js` connaissait déjà le piège et le contourne correctement. Le
    // même patron est appliqué ici : si la DB est DÉJÀ prête, on exécute
    // immédiatement ; sinon on attend l'événement.
    async function auDbReady(event) {
        _etapesEnCours++;   // une étape du démarrage : `finirEtape` à la fin du bloc

        // #374-bis (6 août 2026) : RE-scanner la fusion des journées sans cours
        // maintenant que memoryCache est hydraté. La passe de DOMContentLoaded
        // (§3.6b-bis) rate les clés vivant UNIQUEMENT en IndexedDB — classe de
        // bug #142 « lu trop tôt, relu à db-ready ». Constaté le 6 août : les
        // 2 congés A2026 de Grégoire, jamais fusionnés, semblaient disparus.
        // Idempotente (dédoublonnage id + contenu) ; si elle rattrape des
        // événements, le calendrier doit être régénéré pour les refléter.
        if (typeof migrerJourneesSansCours === 'function') {
            try {
                if (migrerJourneesSansCours() > 0 && typeof genererCalendrierComplet === 'function') {
                    genererCalendrierComplet();
                }
            } catch (e) {
                console.warn('[Migration #374-bis] re-scan db-ready échoué:', e);
            }
        }

        // Migration consolidation onboarding v6.21 (21 avril 2026) : nettoie
        // les flags localStorage + IDB orphelins après retrait des modules
        // primo-* (Phase 3) et modal-bienvenue (20 avril). Idempotent.
        if (!db.getSync('migration_onboarding_v6_21_done', false)) {
            try { db.removeSync('primo_accueil_vu'); } catch(e) {}
            try { db.removeSync('bienvenue_vu'); } catch(e) {}
            db.setSync('migration_onboarding_v6_21_done', true);
        }

        // Migration rétention rapportsBugArchives (22 mai 2026, Phase 6.2
        // PLAN-AQPC) : seuil réduit de 50 → 20 rapports max pour limiter
        // l'empreinte de PII potentielle. Tronque immédiatement si la liste
        // dépasse 20. Idempotent.
        if (!db.getSync('migration_rapports_bug_20_done', false)) {
            try {
                const archives = db.getSync('rapportsBugArchives', []);
                if (Array.isArray(archives) && archives.length > 20) {
                    archives.length = 20;
                    db.setSync('rapportsBugArchives', archives);
                }
            } catch(e) {
                console.warn('[migration_rapports_bug_20] erreur ignorée:', e);
            }
            db.setSync('migration_rapports_bug_20_done', true);
        }

        // (#900, lot N6, 23 sept. 2026 — la migration `decouplerPR` → `decouplerPN` est
        // retirée : elle renommait, dans `bibliothequePratiques`, un champ que personne
        // ne lit sous l'un ou l'autre nom. Rien n'est effacé : ce qu'elle a écrit reste,
        // et le repère `migration_decoupler_pn_done` déjà posé chez les gens aussi.)

        // Migration namespacing de modalitesEvaluation (24 mai 2026) :
        // la pratique de notation devient namespacée par trimestre pour que
        // chaque session conserve sa propre pratique (modèle qui évolue d'un
        // semestre à l'autre). On copie le global existant dans la clé
        // namespacée de chaque trimestre encore dépourvu. Idempotent.
        // ⚠️ BORNÉE (Lot 3 #328, 11 juin 2026) : SEUL lecteur autorisé de la
        // clé nue 'modalitesEvaluation' dans js/ — pont pour les données
        // pré-24 mai 2026. La sentinelle L3 verrouille ce périmètre ; ne pas
        // ajouter d'autre lecture de la clé nue.
        if (!db.getSync('migration_modalites_namespacees_done', false)) {
            try {
                const modalitesGlobales = db.getSync('modalitesEvaluation', null);
                if (modalitesGlobales) {
                    const trimestres = db.getSync('trimestres', []);
                    if (Array.isArray(trimestres)) {
                        trimestres.forEach(t => {
                            if (!t || !t.id) return;
                            const cleNamespacee = `${t.id}_modalitesEvaluation`;
                            if (db.getSync(cleNamespacee, null) === null) {
                                db.setSync(cleNamespacee, modalitesGlobales);
                            }
                        });
                    }
                }
            } catch(e) {
                console.warn('[migration_modalites_namespacees] erreur ignorée:', e);
            }
            db.setSync('migration_modalites_namespacees_done', true);
        }

        // === #367 (7 août 2026) — notes de leçon : namespacer ET composer ===
        //
        // `planification_seances` n'avait jamais été namespacée : les notes
        // étaient partagées entre TOUS les trimestres et avec la démo. Et son
        // dictionnaire était PLAT par id de leçon, alors que ces ids sont
        // produits par un compteur PAR CARTE — les notes étaient donc déjà
        // aliassées entre cartes d'un même trimestre (rouge D1, audit 5 août).
        //
        // SÉMANTIQUE RETENUE — chaque carte GARDE CE QU'ELLE AFFICHE AUJOURD'HUI.
        // Puisque toutes les cartes lisent actuellement le même dictionnaire
        // plat, une carte qui montre la note X pour `planif-noeud_3` continue de
        // la montrer. La migration fige l'état visible ; elle ne propage rien de
        // neuf et ne retire rien à personne. C'est la lecture la plus sûre de la
        // décision Grégoire du 7 août (« dupliquer vers tous, purger la nue »).
        //
        // ⚠ FILET RETIRÉ le 8 août 2026 (#409). La migration archivait d'abord la
        // clé nue dans `planification_seances_archive_pre367`. Grégoire a vérifié
        // ses données réelles (A2026 et H2026) après le premier démarrage en
        // 1.50.0 : la clé nue ne portait que des productions de TEST, et l'archive
        // ne protégeait précisément que celles-là. Elle n'a jamais eu de lecteur —
        // aucun chemin de restauration n'existait, seulement une copie morte.
        // ⮕ CONSÉQUENCE ASSUMÉE, et c'est la seule : sur un codex qui n'a PAS
        //    encore migré, une note dont la leçon n'existe dans aucune carte n'a
        //    pas de destination composite et est désormais PERDUE à la purge, au
        //    lieu d'être archivée. C'est la portée exacte de la décision du 7 août.
        if (!db.getSync('migration_planification_seances_done', false)) {
            try {
                const notesNues = db.getSync('planification_seances', null);
                const aDesNotes = notesNues && typeof notesNues === 'object' && Object.keys(notesNues).length > 0;

                if (aDesNotes) {
                    const listeTrim = db.getSync('trimestres', []);
                    if (Array.isArray(listeTrim)) {
                        listeTrim.forEach(t => {
                            if (!t || !t.id) return;
                            const donneesCartes = db.getSync(`${t.id}_planification_mindmap`, null);
                            if (!donneesCartes || !donneesCartes.cartes) return;

                            const cleCible = `${t.id}_planification_seances`;
                            const cible = db.getSync(cleCible, {}) || {};
                            let modifie = false;

                            Object.keys(donneesCartes.cartes).forEach(carteId => {
                                const contenu = donneesCartes.cartes[carteId];
                                const noeuds = (contenu && contenu.noeuds) || [];
                                noeuds.forEach(n => {
                                    if (!n || n.type !== 'lecon') return;
                                    const source = notesNues[n.id];
                                    if (!source) return;
                                    const cleComposite = `${carteId}::${n.id}`;
                                    if (cleComposite in cible) return; // idempotent
                                    cible[cleComposite] = JSON.parse(JSON.stringify(source));
                                    modifie = true;
                                });
                            });

                            if (modifie) db.setSync(cleCible, cible); // security-ok: redistribution interne de données locales
                        });
                    }

                    // Purge de la nue : sans elle, `cle()` continuerait de la
                    // servir aux codex qui n'ont pas encore migré ET la démo
                    // continuerait d'y écrire.
                    db.setSync('planification_seances', {});
                }
            } catch (e) {
                console.warn('[migration_planification_seances] erreur ignorée:', e);
            }
            db.setSync('migration_planification_seances_done', true);
        }

        // #409 (8 août 2026) — retrait de l'archive de #367 déjà STOCKÉE.
        // Retirer l'écriture ci-dessus ne suffit pas : la clé existe déjà chez
        // qui a démarré 1.50.0-1.55.x, et c'est une copie intégrale du
        // dictionnaire de notes qui pèse pour rien sur le budget localStorage
        // (#353). Sans drapeau, comme la purge dureePeriodeMinutes juste en
        // dessous, et pour la même raison : un backup Codex pris dans la fenêtre
        // du 7-8 août PORTE cette clé et la réintroduirait à l'import. Une purge
        // à drapeau, elle, ne repasserait jamais.
        // ⮕ À RETIRER quand les backups de cette fenêtre seront hors rotation —
        //    au plus tard à la rentrée (septembre 2026). Item BACKLOG #428.
        try {
            if (db.getSync('planification_seances_archive_pre367', null) !== null) {
                db.removeSync('planification_seances_archive_pre367');
            }
        } catch (e) {
            console.warn('[purge archive pre367] erreur ignorée:', e);
        }

        // #424 Lot F (8 août 2026) — MOISSONNEUSE des rattachements d'activités.
        // La page « Plan de la leçon » écrivait {retroaction, productionId}
        // dans planification_seances[<carte>::<lecon>].activites[<actId>] — un
        // porteur PARALLÈLE au nœud. Depuis le portage #424, la vérité vit sur
        // le nœud : metadata.retroaction de l'ACTIVITÉ (formative, Lot E),
        // metadata.productionId de l'ÉVALUATION (Inspecteur). La moisson porte
        // les valeurs vers le nœud puis retire le sous-objet — TOUS les
        // trimestres (leçon #429), par les clés namespacées composites (leçon
        // #419 : on moissonne par le chemin par lequel on lit).
        // SANS DRAPEAU, patron #409/#428 : un backup Codex d'avant le portage
        // réintroduirait `activites` à l'import ; une moisson à drapeau ne
        // repasserait jamais. Idempotente : le nœud est PRIORITAIRE, une
        // valeur déjà posée n'est jamais écrasée.
        // ⚠ Ne rien inventer : ce qui ne se résout pas (carte disparue, nœud
        // absent, production sans évaluation unique libre dans la leçon) est
        // CONSIGNÉ en console et LAISSÉ EN PLACE — une entrée n'est retirée
        // que moissonnée.
        // ⮕ À RETIRER quand les backups d'avant le portage seront hors
        //    rotation — au plus tard à la rentrée (septembre 2026). BACKLOG #430.
        try {
            const listeTrimMoisson = db.getSync('trimestres', []);
            (Array.isArray(listeTrimMoisson) ? listeTrimMoisson : []).forEach(t => {
                if (!t || !t.id) return;
                const cleSeancesT = `${t.id}_planification_seances`;
                const seancesT = db.getSync(cleSeancesT, null);
                if (!seancesT || typeof seancesT !== 'object') return;

                const mindmap = db.getSync(`${t.id}_planification_mindmap`, null);
                let seancesModifiees = false;
                let mindmapModifiee = false;

                Object.keys(seancesT).forEach(cleComposite => {
                    const entree = seancesT[cleComposite];
                    if (!entree || typeof entree !== 'object' || !entree.activites) return;
                    const morceaux = cleComposite.split('::');
                    const carte = mindmap && mindmap.cartes && mindmap.cartes[morceaux[0]];
                    if (!carte || !Array.isArray(carte.noeuds)) {
                        console.warn('[moisson #424] ' + t.id + '/' + cleComposite + ' : carte introuvable, rattachements laissés en place');
                        return;
                    }
                    const leconId = morceaux[1];
                    const activites = entree.activites;

                    Object.keys(activites).forEach(actId => {
                        const choix = activites[actId] || {};
                        const noeudAct = carte.noeuds.find(n => n && n.id === actId);
                        if (!noeudAct) {
                            console.warn('[moisson #424] ' + t.id + '/' + cleComposite + ' : nœud ' + actId + ' introuvable, rattachement laissé en place');
                            return;
                        }

                        // productionId posé sur une ACTIVITÉ (0 au relevé D1 —
                        // cas backup ancien) : sa destination est le nœud
                        // ÉVALUATION de la MÊME leçon, s'il est UNIQUE et
                        // encore libre. Sinon : ne rien inventer.
                        if (choix.productionId) {
                            const lecon = carte.noeuds.find(n => n && n.id === leconId);
                            const evals = ((lecon && lecon.enfants) || [])
                                .map(eid => carte.noeuds.find(n => n && n.id === eid))
                                .filter(n => n && n.type === 'evaluation');
                            const cibleLibre = evals.length === 1 && !(evals[0].metadata && evals[0].metadata.productionId);
                            if (!cibleLibre) {
                                console.warn('[moisson #424] ' + t.id + '/' + cleComposite + '/' + actId + ' : production ' + choix.productionId + ' sans évaluation unique libre, rattachement laissé en place');
                                return; // l'entrée reste, on ne détruit pas ce qu'on n'a pas porté
                            }
                            if (!evals[0].metadata) evals[0].metadata = {};
                            evals[0].metadata.productionId = choix.productionId;
                            mindmapModifiee = true;
                        }

                        // Rétroaction formative → le nœud ACTIVITÉ, s'il n'en
                        // porte pas déjà une (« aucune » n'est pas un rattachement).
                        if (choix.retroaction && choix.retroaction !== 'aucune'
                            && !(noeudAct.metadata && noeudAct.metadata.retroaction)) {
                            if (!noeudAct.metadata) noeudAct.metadata = {};
                            noeudAct.metadata.retroaction = choix.retroaction;
                            mindmapModifiee = true;
                        }

                        delete activites[actId];
                        seancesModifiees = true;
                    });

                    if (Object.keys(activites).length === 0) {
                        delete entree.activites;
                        seancesModifiees = true;
                    }
                });

                if (mindmapModifiee) db.setSync(`${t.id}_planification_mindmap`, mindmap); // security-ok: redistribution interne de données locales du même utilisateur
                if (seancesModifiees) db.setSync(cleSeancesT, seancesT); // security-ok: idem
            });
        } catch (e) {
            console.warn('[moisson #424] erreur ignorée:', e);
        }

        // Purge du champ legacy dureePeriodeMinutes dans les modalités de
        // chaque trimestre (Lot 3 #328, 11 juin 2026). Sans flag : idempotente
        // et robuste face aux réintroductions par import de données anciennes
        // (même patron que nettoyerLegacy de preferences.js). La valeur est
        // rapatriée dans la clé `dureePeriode` (domaine horaire) au passage.
        try {
            if (window.modalitesEvaluation && typeof window.modalitesEvaluation.purgerLegacy === 'function') {
                window.modalitesEvaluation.purgerLegacy();
            }
        } catch(e) {
            console.warn('[purge dureePeriodeMinutes] erreur ignorée:', e);
        }

        // Migration namespacing de pratiquesConfigurables (24 mai 2026) :
        // la bibliothèque de templates de pratiques devient namespacée par
        // trimestre. Chaque trimestre conserve sa propre bibliothèque, isolée
        // des autres (modèle C — décision Grégoire). Le partage inter-
        // utilisateurs passera par la Voûte (future). On copie le global
        // existant dans la clé namespacée de chaque trimestre encore
        // dépourvu. Idempotent.
        if (!db.getSync('migration_pratiques_namespacees_done', false)) {
            try {
                const pratiquesGlobales = db.getSync('pratiquesConfigurables', null);
                if (Array.isArray(pratiquesGlobales) && pratiquesGlobales.length > 0) {
                    const trimestres = db.getSync('trimestres', []);
                    if (Array.isArray(trimestres)) {
                        trimestres.forEach(t => {
                            if (!t || !t.id) return;
                            const cleNamespacee = `${t.id}_pratiquesConfigurables`;
                            if (db.getSync(cleNamespacee, null) === null) {
                                db.setSync(cleNamespacee, pratiquesGlobales);
                            }
                        });
                    }
                }
            } catch(e) {
                console.warn('[migration_pratiques_namespacees] erreur ignorée:', e);
            }
            db.setSync('migration_pratiques_namespacees_done', true);
        }

        // Migration namespacing des MODÈLES grilles/échelles (#358, Option A —
        // 28 juin 2026) : grillesTemplates / echellesTemplates ont été déplacés de
        // CLES_GLOBALES vers CLES_NAMESPACEES (l'« interrupteur »). C1
        // (migrerModelesVersNamespace) peuple <trim>_grillesTemplates /
        // <trim>_echellesTemplates par USAGE (productions + évaluations grade-bearing,
        // via identifierTemplatesUtilises) — AVANT tout lecteur — pour que la bascule
        // cle() → régime namespacé préserve chaque note (sentinelle d'intégrité 358).
        // ADDITIF / IDEMPOTENT : ne touche NI au catalogue de gabarits
        // (bibliothequeGrilles/Echelles), NI à la clé globale héritée (son retrait est
        // la dernière étape, live, sur backup). Flag idempotent. Placée APRÈS la
        // migration des pratiques (registre des trimestres déjà stable) et avant tout
        // rendu (aucune lecture de grilles/échelles plus haut dans ce handler db-ready).
        if (!db.getSync('migration_modeles_namespacees_done', false)) {
            try {
                if (typeof migrerModelesVersNamespace === 'function') {
                    migrerModelesVersNamespace();
                    // G4 (#358) — VIDAGE de la clé globale héritée, TOUTE DERNIÈRE
                    // étape : ne s'exécute QUE si le peuplement n'a pas levé d'exception
                    // (sinon on garderait le global comme filet). Retire les modèles
                    // redondants, CONSERVE + journalise les orphelins non capturés.
                    if (typeof viderModelesGlobalHerite === 'function') {
                        viderModelesGlobalHerite();
                    }
                }
                // Boot ATOMIQUE (#358 follow-up, 3 juillet 2026) : G4 (removeSync) et
                // le peuplement C1 (setSync) sont des écritures fire-and-forget — si le
                // contexte meurt entre elles et la pose du flag, on pouvait obtenir
                // « flag posé mais global non vidé » (origine du reliquat du 28 juin).
                // On DRAINE donc tout (_pendingWrites → commit IDB) AVANT de poser le
                // flag : un flush qui échoue lève → catch → flag NON posé → nouvelle
                // tentative au prochain boot (migrerModelesVersNamespace est idempotent).
                if (db && typeof db.flush === 'function') {
                    await db.flush();
                }
                // Flag posé seulement après peuplement + vidage réussis ET durables :
                // un échec partiel laisse le global intact et fait re-tenter au
                // prochain boot (migrerModelesVersNamespace est idempotent/additif).
                db.setSync('migration_modeles_namespacees_done', true);
            } catch(e) {
                console.warn('[migration_modeles_namespacees] erreur ignorée:', e);
            }
        }

        // S5/#623 — MIGRATION DES CARTOUCHES VERS LE NAMESPACE DE LEUR TRIMESTRE.
        //
        // ⚠ L'ORDRE EST CONTRAINT, PAS PRÉFÉRENTIEL : APRÈS le bloc
        // `migration_modeles_namespacees_done` ci-dessus. La migration des cartouches
        // énumère les trimestres et écrit sous leurs préfixes ; elle suppose donc le
        // registre des trimestres et les copies de modèles déjà stables.
        //
        // ⚠⚠ ELLE SUPPRIME LES CLÉS NUES, SANS ANNULATION. La fonction ne le fait
        // qu'après avoir DRAINÉ puis RELU chaque copie (voir son en-tête) : un seul
        // échec de relecture retient toute la suppression. Le drapeau n'est posé que
        // si le rapport ne porte aucun échec — sinon le prochain démarrage réessaie,
        // la fonction étant idempotente.
        if (!db.getSync('migration_cartouches_namespacees_done', false)) {
            try {
                if (typeof migrerCartouchesVersNamespace === 'function') {
                    const rapport = await migrerCartouchesVersNamespace();

                    if (rapport && Array.isArray(rapport.echecs) && rapport.echecs.length > 0) {
                        // Rien n'a été supprimé. On NE POSE PAS le drapeau : réessai au
                        // prochain démarrage. L'état reste « encore sous clé nue », que
                        // le fil de détente de `creerSnapshotRessources` sait reconnaître
                        // et qui fait refuser l'archivage plutôt que de l'amputer.
                        console.error(
                            '[migration_cartouches_namespacees] INTERROMPUE — aucune clé nue ' +
                            'supprimée, rien de perdu. Réessai au prochain démarrage.',
                            rapport.echecs
                        );
                    } else {
                        // Drainer AVANT de poser le drapeau : sans ce flush, on pourrait
                        // obtenir « drapeau posé » alors que les suppressions n'ont pas
                        // atterri — le boot suivant ne réessaierait pas. Même raison
                        // qu'au bloc des modèles ci-dessus.
                        if (db && typeof db.flush === 'function') {
                            await db.flush();
                        }
                        db.setSync('migration_cartouches_namespacees_done', true);
                        if (rapport && rapport.migrees > 0) {
                            console.log(
                                `[migration_cartouches_namespacees] ${rapport.migrees} copie(s) ` +
                                `posée(s) dans ${rapport.trimestres} trimestre(s), ` +
                                `${rapport.nuesSupprimees} clé(s) nue(s) retirée(s).`
                            );
                        }
                    }
                }
            } catch(e) {
                // Drapeau NON posé : réessai au prochain démarrage.
                console.error('[migration_cartouches_namespacees] erreur —  drapeau non posé, réessai au prochain démarrage :', e);
            }
        }

        // Tableau blanc, lot A (27 déc. 2026) : l'ancienne liste commune des documents du tableau blanc est répartie
        // entre les trimestres, chaque document avec ses annotations (js/tableau-blanc-rangement.js). Pas de drapeau :
        // la présence de l'ancienne clé déclenche la reprise, et un échec la laisse en place pour le démarrage suivant.
        await window.TableauBlancRangement.rangerSansEchec();

        // #684 (15 oct. 2026) : les anciens noms du matériel de départ, une fois. APRÈS la
        // migration des cartouches : elle lit `<trim>_cartouches_GRILLE_GENERIQUE`. Le
        // drapeau voyage avec le codex : un codex qui ne le porte pas le retire à
        // l'ouverture (codex.js), et la migration rejoue au démarrage suivant.
        await window.lancerMigrationNomsMateriel684();

        // Migration #326 R1 (16 juin 2026) : le flag transitoire de maquette
        // d'exploration passe de `estEssai` à `estMaquette` (renommage zéro-dette).
        // Préserve les maquettes créées en terrain (iPad) en réécrivant le champ
        // dans `pratiquesConfigurables` (global + chaque trimestre). Aucun chemin
        // de lecture ne lit plus `estEssai` → on rebaptise une fois et on supprime
        // l'ancien champ (pas d'alias dormant). Idempotent.
        if (!db.getSync('migration_estEssai_to_estMaquette_done', false)) {
            try {
                const _rebaptiserMaquettes = (cleStore) => {
                    const liste = db.getSync(cleStore, null);
                    if (!Array.isArray(liste) || liste.length === 0) return;
                    let modifie = false;
                    liste.forEach(p => {
                        if (p && Object.prototype.hasOwnProperty.call(p, 'estEssai')) {
                            if (p.estEssai === true) p.estMaquette = true;
                            delete p.estEssai;
                            modifie = true;
                        }
                    });
                    if (modifie) db.setSync(cleStore, liste);
                };
                _rebaptiserMaquettes('pratiquesConfigurables');
                const trimestres = db.getSync('trimestres', []);
                if (Array.isArray(trimestres)) {
                    trimestres.forEach(t => {
                        if (t && t.id) _rebaptiserMaquettes(`${t.id}_pratiquesConfigurables`);
                    });
                }
            } catch(e) {
                console.warn('[migration_estEssai_to_estMaquette] erreur ignorée:', e);
            }
            db.setSync('migration_estEssai_to_estMaquette_done', true);
        }

        // Migration Phase G1 (24 mai 2026) : groupesCours[].pratiqueId qui
        // contient un type ('pan-standards', 'sommative', etc.) est remplacé
        // par un id de pratique configurable réel (premier entry avec ce type
        // dans la bibliothèque locale du trimestre). Source canonique de la
        // pratique active = groupe-cours, pas le trimestre (décision Grégoire).
        // Idempotent.
        if (!db.getSync('migration_pratiqueId_to_configurable_id_done', false)) {
            try {
                const typesLegacy = new Set([
                    'pan-standards', 'pan-maitrise', 'sommative',
                    'pan-specifications', 'specifications', 'pan-denotation'
                ]);
                const trimestres = db.getSync('trimestres', []);
                if (Array.isArray(trimestres)) {
                    trimestres.forEach(t => {
                        if (!t || !t.id) return;
                        const cleGC = `${t.id}_groupesCours`;
                        const groupesCours = db.getSync(cleGC, []);
                        if (!Array.isArray(groupesCours) || groupesCours.length === 0) return;

                        const clePratiques = `${t.id}_pratiquesConfigurables`;
                        const pratiques = db.getSync(clePratiques, []);
                        if (!Array.isArray(pratiques) || pratiques.length === 0) return;

                        let modifie = false;
                        groupesCours.forEach(gc => {
                            if (!gc || !typesLegacy.has(gc.pratiqueId)) return;
                            const cible = pratiques.find(p => p && p.type === gc.pratiqueId);
                            if (cible) {
                                console.warn(`[migration_pratiqueId G1] ${t.id}/${gc.id} : "${gc.pratiqueId}" → "${cible.id}" (${cible.nom})`);
                                gc.pratiqueId = cible.id;
                                modifie = true;
                            } else {
                                console.warn(`[migration_pratiqueId G1] ${t.id}/${gc.id} : aucune pratique configurable de type "${gc.pratiqueId}" trouvée — laissé en l'état`);
                            }
                        });
                        if (modifie) db.setSync(cleGC, groupesCours);
                    });
                }

                // Aussi groupeCoursActif (global, pointeur dynamique)
                const gcActif = db.getSync('groupeCoursActif', null);
                if (gcActif && typesLegacy.has(gcActif.pratiqueId) && gcActif.trimestreId && gcActif.id) {
                    const pratiques = db.getSync(`${gcActif.trimestreId}_pratiquesConfigurables`, []);
                    if (Array.isArray(pratiques)) {
                        const cible = pratiques.find(p => p && p.type === gcActif.pratiqueId);
                        if (cible) {
                            console.warn(`[migration_pratiqueId G1] groupeCoursActif : "${gcActif.pratiqueId}" → "${cible.id}" (${cible.nom})`);
                            gcActif.pratiqueId = cible.id;
                            db.setSync('groupeCoursActif', gcActif);
                        }
                    }
                }
            } catch(e) {
                console.warn('[migration_pratiqueId_to_configurable_id] erreur ignorée:', e);
            }
            db.setSync('migration_pratiqueId_to_configurable_id_done', true);
        }

        // Purge du champ legacy `groupe` des groupe-cours (27 juin 2026, dette
        // d'intégrité #130/#306). Le champ d'identité canonique est `groupeNum`
        // (seul champ écrit par `sauvegarderGroupeCoursV2`, cohérent avec `nom`) ;
        // l'ancien `groupe` n'est plus produit que par du code archivé et, quand
        // il réapparaît périmé/inversé (reconstruction, import de codex ancien),
        // il gagne à tort dans les lectures `groupe || groupeNum`. La règle
        // (`GroupeCoursEntite.normaliserCanonique`) retire `groupe` sans jamais
        // écraser un `groupeNum` présent. SANS flag (comme la purge de
        // `dureePeriodeMinutes`) : idempotente et robuste face aux réintroductions
        // — c'est le « tarir la source » du fond restant #306.
        try {
            if (window.GroupeCoursEntite && typeof window.GroupeCoursEntite.normaliserCanonique === 'function') {
                const trimestres = db.getSync('trimestres', []);
                if (Array.isArray(trimestres)) {
                    trimestres.forEach(t => {
                        if (!t || !t.id) return;
                        const cleGC = `${t.id}_groupesCours`;
                        const groupesCours = db.getSync(cleGC, null);
                        if (!Array.isArray(groupesCours) || groupesCours.length === 0) return;
                        const res = window.GroupeCoursEntite.normaliserCanonique(groupesCours);
                        if (res.divergences && res.divergences.length > 0) {
                            res.divergences.forEach(d => {
                                console.warn(`[purge groupe legacy] ${t.id}/${d.id} : "groupe"="${d.groupe}" ≠ canonique groupeNum="${d.groupeNum}" (nom="${d.nom}") → retiré, groupeNum fait foi`);
                            });
                        }
                        if (res.modifie) db.setSync(cleGC, groupesCours);
                    });
                }
            }
        } catch(e) {
            console.warn('[purge groupe legacy] erreur ignorée:', e);
        }

        // ✅ NOUVEAU (30 déc 2025): Recalculer les indices C et P si demandé (après chargement démo)
        recalculerIndicesSiDemande();

        // Recharger les données de toutes les sections affichées
        if (typeof chargerInfosCours === 'function') {
            chargerInfosCours();
        }
        // 1.294, lot B (#470) : un onglet du Suivi ne se dessine ici que s'il est à l'écran (ce bloc rejoue à
        // chaque `db-ready`, donc aussi après un import fait depuis n'importe quel onglet). Caché, il se dessine
        // en s'ouvrant (js/navigation.js). Ce que le Suivi du groupe PRÉPARE (séances, indices A, C et P,
        // patterns) reste fait ici dans tous les cas : d'autres écrans le lisent (js/tableau-bord-apercu.js,
        // `dessinerSiALEcran` et `actualiserSuiviGroupe`).
        if (typeof chargerListeEtudiants === 'function') {
            window.dessinerSiALEcran('suivi-liste', chargerListeEtudiants);
        }
        if (typeof rafraichirAvertissementsProductions === 'function') {
            await rafraichirAvertissementsProductions();
        }
        // ✅ NOUVEAU (29 déc 2025): Recharger le tableau de bord après synchronisation IndexedDB
        if (typeof chargerTableauBordApercu === 'function') {
            window.actualiserSuiviGroupe();
        }

        // [Chantier 1] chargerEtatCheckboxDemo supprimée
        queueMicrotask(finirEtape);   // jamais avant que les étapes suivantes soient lancées
    }

    // L'écouteur reste posé (db-ready peut être réémis après un import), ET le
    // rattrapage couvre le cas où il a déjà eu lieu. Les migrations du bloc sont
    // toutes idempotentes (drapeaux), donc une double exécution est sans effet.
    //
    // #414 (8 août 2026) : le rattrapage écrit à la main ici le 7 août est passé
    // au portillon commun `auDbPret` — sémantique STRICTEMENT identique
    // (`once: false` = écouteur maintenu + exécution immédiate si l'événement
    // est déjà passé). L'audit de #414 a montré que ce geste était réécrit à la
    // main en neuf endroits, avec trois familles de défauts ; le laisser en
    // version manuelle ICI, sur le bloc de migrations le plus critique du boot,
    // aurait maintenu la variante que le cliquet doit précisément interdire.
    window.auDbPret(auDbReady, { once: false });

    // ===============================
    // 1. GÉNÉRATION DYNAMIQUE DES BULLES — VORTEX (Beta 99.19+)
    // Rotation rigide autour d'un axe horizontal commun (top:50 %),
    // dérive horizontale lente, densité dilatée, opacité réduite.
    // ===============================

    // Luciole (8 déc. 2026) : les bulles deviennent des lucioles, réglées avec Grégoire sur une page
    // d'essai à part. Comme une photo à longue pose : le vol éclairé laisse un trait fin qui reste,
    // puis pâlit d'un seul tenant. Pas de queue qui suit la luciole (rejeté, 9 h 11).
    // Retouche du soir (15 h 38 à 15 h 50, « plus des petits insectes que des étoiles filantes ») :
    // - la traversée : une même luciole va d'un bord à l'autre sans s'arrêter, sa lumière s'allume
    //   par intermittence ; on ne voit que les bouts de vol éclairés ;
    // - le vol irrégulier : hésitations, petits changements de cap, vitesse qui varie.
    // Sans traversée, une luciole luit une seule fois le temps de tracer `longueur`, puis disparaît.
    // Réglages de Grégoire, offerts par défaut (préférence `luciolesEntete`, preferences.js), réglables
    // dans Réglages › Préférences › Expérience visuelle. Un canvas par bande : la sombre
    // (#bulles-container, dans <header>) et celle du bas (#bulles-container-nav) ; data-lucioles dit
    // la part de chaque bande (2 et 1). Toujours derrière le contenu (z-index 0) ; rien sous
    // « Réduire les animations » ; la boucle s'arrête quand l'onglet est caché ou qu'aucun ciel n'est à l'écran.
    const CONTENEURS_BULLES = ['bulles-container', 'bulles-container-nav'];
    // Défauts de Grégoire du 8 déc., 16 h 20 : traversée, vol irrégulier et profondeur ; pas de traînée.
    const LUCIOLES_DEFAUT = { actives: true, traversee: true, irregulier: true, profondeur: true, trainee: false, nombre: 3,
        vitesse: 60, allumage: 1.2, extinction: 2, longueur: 100, irregularite: 15, effetProfondeur: 60, intensite: 30,
        effacement: 4, pointe: true };
    let LUCIOLES = Object.assign({}, LUCIOLES_DEFAUT);
    let cielsLucioles = [];
    let boucleLucioles = 0;
    let instantLucioles = 0;
    let pauseLucioles = 0;
    let dernierGesteLucioles = 0;   // instant du dernier geste (horloge de la page)
    let reposLucioles = 0;          // instant où le ciel s'est figé faute de geste ; 0 s'il tourne
    let decalageLucioles = 0;       // temps passé figé : l'horloge du ciel ne l'a pas vu passer
    const REPOS_LUCIOLES = 60000;   // une minute sans geste : le ciel se fige (Grégoire, 22 déc. 2026 ; durée retenue par Claude, à confirmer)
    let observateurCiels = null;

    function hasard(a, b) { return a + Math.random() * (b - a); }
    // Un tirage centré, à peu près gaussien (écart type 1).
    function tirageCentre() { return (Math.random() + Math.random() + Math.random() - 1.5) / 0.5; }

    function lireReglagesLucioles() {
        let r = null;
        try { r = typeof obtenirPreference === 'function' ? obtenirPreference('luciolesEntete') : null; } catch (e) { r = null; }
        return Object.assign({}, LUCIOLES_DEFAUT, (r && typeof r === 'object') ? r : {});
    }

    // Les réglages pour le dessin, et la part de chaque bande ; les lucioles en vol gardent leur élan.
    function appliquerReglagesLucioles(r) {
        LUCIOLES = Object.assign({}, r);
        const parts = cielsLucioles.reduce(function (s, c) { return s + c.part; }, 0) || 1;
        let reste = Math.max(0, Math.round(r.nombre));
        cielsLucioles.forEach(function (ciel, i) {
            ciel.nombre = i === cielsLucioles.length - 1 ? reste : Math.round(r.nombre * ciel.part / parts);
            reste -= ciel.nombre;
        });
    }

    function nouvelleLuciole(ciel, maintenant, delai) {
        const traversee = LUCIOLES.traversee !== false;
        const f = { traversee: traversee, debut: maintenant + delai, vit: hasard(0.8, 1.2), mul: 1, cibleMul: 1,
            allumee: !traversee, phase: 0, parcouru: 0, longueur: LUCIOLES.longueur * hasard(0.6, 1.3), age: 0,
            p1: hasard(0, 6.3), p2: hasard(0, 6.3), f1: hasard(0.15, 0.4), f2: hasard(0.6, 1.1), a1: hasard(0.2, 0.5), a2: hasard(0.1, 0.3),
            trait: null, z: null, fz: hasard(0.04, 0.12), pz: hasard(0, 6.3), k: 1, alpha: LUCIOLES.intensite / 100 * hasard(0.6, 1), epaisseur: hasard(0.7, 1.3), eclat: 0, finie: false };
        if (traversee) {
            f.sens = Math.random() < 0.5 ? 1 : -1;
            f.x = f.sens > 0 ? -10 : ciel.l + 10;
            f.y = hasard(10, ciel.h - 10);
            f.angle = (f.sens > 0 ? 0 : Math.PI) + hasard(-0.35, 0.35);
            f.phase = hasard(0.3, 1) * LUCIOLES.extinction * 1000;
        } else {
            f.x = hasard(0, ciel.l);
            f.y = hasard(8, ciel.h - 8);
            f.angle = hasard(0, Math.PI * 2);
        }
        return f;
    }

    function allumerLuciole(ciel, f) {
        f.allumee = true;
        f.phase = Math.max(0.15, LUCIOLES.allumage * hasard(0.5, 1.5)) * 1000;
        // Sans traînée (15 h 53) : seulement des points lumineux, aucun trait de longue pose.
        if (LUCIOLES.trainee === false) { f.trait = { points: [], fin: 0 }; return; }
        f.trait = { profondeur: LUCIOLES.profondeur !== false, points: [[f.x, f.y, f.k]], fin: 0, tenue: hasard(300, 900),
            effacement: LUCIOLES.effacement * 1000 * hasard(0.7, 1.3), alpha: f.alpha, epaisseur: f.epaisseur };
        ciel.traces.push(f.trait);
    }

    function eteindreLuciole(f, maintenant) {
        f.allumee = false;
        f.phase = LUCIOLES.extinction * 1000 * hasard(0.5, 1.6);
        if (f.trait) { f.trait.fin = maintenant; f.trait = null; }
    }

    // Le changement de cap d'une image : courbes douces, plus, si le vol est irrégulier, une marche au
    // hasard et de rares virages brusques ; la traversée ramène vers son bord d'arrivée ; la bande retient.
    function virageLuciole(ciel, f, s, irr) {
        let d = (f.a1 * Math.sin(f.age * f.f1 * 6.28 + f.p1) + f.a2 * Math.sin(f.age * f.f2 * 6.28 + f.p2)) * s;
        if (irr) {
            d += tirageCentre() * irr * 2.2 * Math.sqrt(s);
            if (Math.random() < irr * 0.7 * s) d += (Math.random() < 0.5 ? -1 : 1) * hasard(0.5, 1.4) * irr;
        }
        if (f.traversee) {
            const but = f.sens > 0 ? 0 : Math.PI;
            d += Math.atan2(Math.sin(but - f.angle), Math.cos(but - f.angle)) * 0.25 * s;
        }
        const versLaDroite = Math.cos(f.angle) > 0 ? 1 : -1;
        if (f.y < 12 && Math.sin(f.angle) < 0) d += versLaDroite * 1.5 * s;
        if (f.y > ciel.h - 12 && Math.sin(f.angle) > 0) d -= versLaDroite * 1.5 * s;
        return d;
    }

    // L'allure : constante, ou qui varie avec de brèves hésitations si le vol est irrégulier.
    function allureLuciole(f, s, irr) {
        if (!irr) { f.mul = 1; return; }
        if (Math.random() < 1.2 * s) {
            f.cibleMul = Math.random() < irr * 0.35 ? hasard(0.05, 0.25) : hasard(1 - irr * 0.6, 1 + irr * 0.7);
        }
        f.mul += (f.cibleMul - f.mul) * Math.min(1, s * 3);
    }

    // La lumière : éclairs et noirs en traversée ; sinon un seul éclair, le temps de la longueur.
    function lumiereLuciole(ciel, f, dt, maintenant) {
        f.phase -= dt;
        if (f.traversee) {
            if (f.phase <= 0) { if (f.allumee) eteindreLuciole(f, maintenant); else allumerLuciole(ciel, f); }
            if (f.x < -30 || f.x > ciel.l + 30) { eteindreLuciole(f, maintenant); f.finie = true; }
        } else {
            if (!f.trait && f.allumee) allumerLuciole(ciel, f);
            if (f.parcouru >= f.longueur) { eteindreLuciole(f, maintenant); f.finie = true; }
        }
        // L'éclat monte et descend en une soixantaine de ms : net, sans clignoter sec.
        f.eclat += ((f.allumee ? 1 : 0) - f.eclat) * Math.min(1, dt / 60);
    }

    // Profondeur (16 h 03 à 16 h 16) : z va de 0 (loin) à 1 (près) et ondule lentement ; k, l'échelle de
    // perspective, règle la taille, l'éclat, l'épaisseur du trait et la vitesse à l'écran. Quand la distance
    // change vite, le vol passe en profondeur : la luciole bouge moins à l'écran (« plan », de 0,12 à 1).
    function profondeurLuciole(f, s) {
        if (LUCIOLES.profondeur === false) { f.k = 1; return 1; }
        const effet = LUCIOLES.effetProfondeur / 100;
        const z = Math.max(0, Math.min(1, 0.5 + 0.42 * Math.sin(f.age * f.fz * 6.28 + f.pz)
            + 0.12 * Math.sin(f.age * f.fz * 2.3 * 6.28 + f.pz * 1.7)));
        const avant = f.z === null ? z : f.z;
        f.z = z;
        f.k = 1 + (z - 0.5) * 2 * effet * 0.7;
        const vz = Math.abs(z - avant) / Math.max(s, 0.001);
        return Math.max(0.12, 1 - Math.min(1, vz / (6.28 * f.fz * 0.7)) * effet * 1.1);
    }

    function avancerLuciole(ciel, f, dt, maintenant) {
        const irr = LUCIOLES.irregulier !== false ? LUCIOLES.irregularite / 100 : 0;
        const s = dt / 1000;
        f.age += s;
        f.angle += virageLuciole(ciel, f, s, irr);
        allureLuciole(f, s, irr);
        const plan = profondeurLuciole(f, s);
        const pas = LUCIOLES.vitesse * f.vit * f.mul * f.k * plan * s;
        f.x += Math.cos(f.angle) * pas;
        f.y = Math.max(3, Math.min(ciel.h - 3, f.y + Math.sin(f.angle) * pas * 0.8));
        f.parcouru += pas;
        if (f.trait && f.trait.points.length) {
            const dernier = f.trait.points[f.trait.points.length - 1];
            if (Math.hypot(f.x - dernier[0], f.y - dernier[1]) >= 1.5) f.trait.points.push([f.x, f.y, f.k]);
        }
        lumiereLuciole(ciel, f, dt, maintenant);
    }

    function tracerLigne(cx, points, epaisseur, alpha) {
        if (points.length < 2 || alpha <= 0.005) return;
        cx.lineWidth = epaisseur;
        cx.strokeStyle = `rgba(190, 226, 130, ${alpha})`;
        cx.beginPath();
        cx.moveTo(points[0][0], points[0][1]);
        for (let i = 1; i < points.length; i++) cx.lineTo(points[i][0], points[i][1]);
        cx.stroke();
    }

    // Un ruban dont la largeur suit l'échelle de chaque point : le trait s'épaissit quand la luciole approche.
    function tracerRuban(cx, points, epaisseur, alpha) {
        if (points.length < 2 || alpha <= 0.005) return;
        const gauche = [], droite = [];
        for (let i = 0; i < points.length; i++) {
            const p = points[Math.max(0, i - 1)], q = points[Math.min(points.length - 1, i + 1)];
            const dx = q[0] - p[0], dy = q[1] - p[1], n = Math.hypot(dx, dy) || 1;
            const w = Math.max(0.15, points[i][2] * epaisseur / 2);
            gauche.push([points[i][0] - dy / n * w, points[i][1] + dx / n * w]);
            droite.push([points[i][0] + dy / n * w, points[i][1] - dx / n * w]);
        }
        const contour = gauche.concat(droite.reverse());
        cx.fillStyle = `rgba(190, 226, 130, ${alpha})`;
        cx.beginPath();
        cx.moveTo(contour[0][0], contour[0][1]);
        for (let i = 1; i < contour.length; i++) cx.lineTo(contour[i][0], contour[i][1]);
        cx.closePath();
        cx.fill();
    }

    // Un trait de longue pose : il reste, puis pâlit d'un seul tenant ; false quand il est effacé.
    function dessinerTrait(cx, t, maintenant) {
        let alpha = t.alpha;
        if (t.fin) {
            const x = maintenant - t.fin;
            if (x > t.tenue + t.effacement) return false;
            if (x > t.tenue) alpha *= 1 - (x - t.tenue) / t.effacement;
        }
        const tracer = t.profondeur ? tracerRuban : tracerLigne;
        tracer(cx, t.points, t.epaisseur * 4, alpha * 0.12);   // lueur large et pâle
        tracer(cx, t.points, t.epaisseur * (t.profondeur ? 1.2 : 1), alpha);   // le fil
        return true;
    }

    function dessinerPointe(cx, f) {
        if ((LUCIOLES.pointe === false && LUCIOLES.trainee !== false) || f.eclat <= 0.02) return;
        const rayon = 7 * f.k;
        const b = f.alpha * f.eclat * Math.min(1.4, 0.45 + 0.55 * f.k);
        const g = cx.createRadialGradient(f.x, f.y, 0, f.x, f.y, rayon);
        g.addColorStop(0, `rgba(235, 250, 170, ${Math.min(1, b * 1.6)})`);
        g.addColorStop(0.35 / Math.max(1, f.k), `rgba(190, 226, 130, ${b * 0.6})`);
        g.addColorStop(1, 'rgba(169, 212, 111, 0)');
        cx.fillStyle = g;
        cx.beginPath();
        cx.arc(f.x, f.y, rayon, 0, Math.PI * 2);
        cx.fill();
    }

    function mesurerCiel(ciel) {
        const l = ciel.conteneur.clientWidth, h = ciel.conteneur.clientHeight;
        if (!l || !h) return false;   // bande cachée
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        if (l !== ciel.l || h !== ciel.h || dpr !== ciel.dpr) {
            ciel.l = l; ciel.h = h; ciel.dpr = dpr;
            ciel.canvas.width = l * dpr;
            ciel.canvas.height = h * dpr;
            ciel.cx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        return true;
    }

    // Départs étalés, jamais en vague ; moins de lucioles demandées : celles qui n'ont pas décollé partent.
    function peuplerCiel(ciel, maintenant) {
        const cycle = LUCIOLES.traversee !== false ? 4000
            : (LUCIOLES.longueur / Math.max(1, LUCIOLES.vitesse) + LUCIOLES.effacement) * 1000;
        if (ciel.lucioles.length > ciel.nombre) {
            ciel.lucioles = ciel.lucioles.filter(function (f, i) { return f.debut <= maintenant || i < ciel.nombre; });
        }
        while (ciel.lucioles.length < ciel.nombre) {
            ciel.lucioles.push(nouvelleLuciole(ciel, maintenant, hasard(0, ciel.premier ? cycle : cycle * 0.7)));
        }
        ciel.premier = false;
    }

    function animerCiel(ciel, dt, maintenant) {
        if (!mesurerCiel(ciel)) return;
        const cx = ciel.cx;
        cx.clearRect(0, 0, ciel.l, ciel.h);
        cx.lineCap = 'round';
        cx.lineJoin = 'round';
        ciel.traces = ciel.traces.filter(function (t) { return dessinerTrait(cx, t, maintenant); });
        ciel.lucioles.sort(function (a, b) { return (a.z || 0) - (b.z || 0); });   // les lointaines d'abord
        ciel.lucioles = ciel.lucioles.filter(function (f) {
            if (maintenant < f.debut) return true;
            avancerLuciole(ciel, f, dt, maintenant);
            dessinerPointe(cx, f);
            return !f.finie;
        });
        peuplerCiel(ciel, maintenant);
    }

    // Machines modestes, piste B (22 déc. 2026) : la boucle ne tourne que s'il y a un ciel à dessiner. Mesuré le
    // 20 déc. : elle se relançait sans condition, ~64 images/s en permanence, même en-tête caché ou hors de l'écran.
    // Elle s'arrête d'elle-même (onglet caché, aucun ciel à l'écran) et ce sont les événements qui la réveillent :
    // `visibilitychange`, le redimensionnement, et l'observateur qui voit un ciel entrer ou sortir de l'écran.
    function cielADessiner() {
        if (document.hidden) return false;
        return cielsLucioles.some(function (ciel) { return ciel.aLEcran !== false && ciel.conteneur.clientWidth && ciel.conteneur.clientHeight; });
    }

    function animerLucioles(maintenant) {
        if (!cielADessiner()) {
            boucleLucioles = 0;
            pauseLucioles = maintenant;
            instantLucioles = 0;
            return;
        }
        // Pause après un temps sans geste (22 déc. 2026, QB2 du lot « machines modestes »). Mesuré : tant que la boucle
        // tourne, le navigateur produit une image à chaque rafraîchissement, et le suivi du groupe recalcule alors ses
        // 50 lucioles à chaque image. Sans geste depuis une minute, la boucle rend la main : la dernière image reste
        // au canevas, figée, et le premier geste la fait repartir d'où elle était.
        if (maintenant - dernierGesteLucioles > REPOS_LUCIOLES) {
            boucleLucioles = 0;
            if (!reposLucioles) reposLucioles = maintenant;
            instantLucioles = 0;
            return;
        }
        boucleLucioles = requestAnimationFrame(animerLucioles);
        // Le temps passé figé ne compte pas : traits et départs gardent leur âge, rien ne s'efface d'un coup au réveil.
        if (reposLucioles) {
            decalageLucioles += maintenant - reposLucioles;
            reposLucioles = 0;
        }
        // Après une vraie pause, les départs sont étalés de nouveau : sinon toutes les lucioles en retard partent en vague.
        if (pauseLucioles && maintenant - pauseLucioles > 1000) {
            cielsLucioles.forEach(function (ciel) { ciel.lucioles = []; ciel.traces = []; ciel.premier = true; });
        }
        pauseLucioles = 0;
        const dt = Math.min(50, maintenant - (instantLucioles || maintenant));
        instantLucioles = maintenant;
        const horloge = maintenant - decalageLucioles;
        cielsLucioles.forEach(function (ciel) { if (ciel.aLEcran !== false) animerCiel(ciel, dt, horloge); });
    }

    function reveillerLucioles() {
        if (boucleLucioles || !cielADessiner()) return;
        boucleLucioles = requestAnimationFrame(animerLucioles);
    }

    function surveillerCiels() {
        if (observateurCiels) observateurCiels.disconnect();
        observateurCiels = null;
        if (!cielsLucioles.length || typeof IntersectionObserver !== 'function') return;   // sans observateur : `aLEcran` reste indéfini, la taille seule décide
        observateurCiels = new IntersectionObserver(function (entrees) {
            entrees.forEach(function (e) {
                const ciel = cielsLucioles.find(function (c) { return c.conteneur === e.target; });
                if (ciel) ciel.aLEcran = e.isIntersecting;
            });
            reveillerLucioles();
        });
        cielsLucioles.forEach(function (ciel) { observateurCiels.observe(ciel.conteneur); });
    }

    // Un geste : l'heure est notée, et le ciel figé repart. Écouteurs passifs, en capture : rien n'est retenu ni empêché.
    function noterGesteLucioles() {
        dernierGesteLucioles = performance.now();
        if (reposLucioles) reveillerLucioles();
    }
    ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart', 'scroll'].forEach(function (type) {
        window.addEventListener(type, noterGesteLucioles, { passive: true, capture: true });
    });

    document.addEventListener('visibilitychange', reveillerLucioles);
    window.addEventListener('resize', reveillerLucioles, { passive: true });

    function genererBullesApprentissage() {
        // Accessibilité (Phase 5.3 axe-core) : rien du tout si l'utilisateur a activé
        // « Réduire les animations » dans son OS (macOS, iPadOS).
        const reduire = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const reglages = lireReglagesLucioles();
        cancelAnimationFrame(boucleLucioles);
        boucleLucioles = 0;
        pauseLucioles = 0;
        reposLucioles = 0;
        decalageLucioles = 0;
        dernierGesteLucioles = performance.now();   // un ciel neuf tourne d'abord
        instantLucioles = 0;
        cielsLucioles = [];
        CONTENEURS_BULLES.forEach(function (id) {
            const conteneur = document.getElementById(id);
            if (!conteneur) return;
            conteneur.innerHTML = '';
            if (reduire || reglages.actives === false) return;
            const part = parseInt(conteneur.getAttribute('data-lucioles'), 10) || 0;
            if (!part) return;
            const canvas = document.createElement('canvas');
            canvas.className = 'lucioles-ciel';
            canvas.setAttribute('aria-hidden', 'true');
            conteneur.appendChild(canvas);
            cielsLucioles.push({ conteneur: conteneur, canvas: canvas, cx: canvas.getContext('2d'),
                part: part, nombre: 0, lucioles: [], traces: [], premier: true, l: 0, h: 0, dpr: 0 });
        });
        appliquerReglagesLucioles(reglages);
        surveillerCiels();
        reveillerLucioles();
    }

    // Réglages › Préférences › Expérience visuelle : les curseurs écrivent la préférence et l'en-tête
    // suit en direct. Les champs sont dans index.html dès le chargement (pas de handler inline).
    const CURSEURS_LUCIOLES = { nombre: '', vitesse: ' px/s', allumage: ' s', extinction: ' s', longueur: ' px',
        irregularite: ' %', effetProfondeur: ' %', intensite: ' %', effacement: ' s' };
    const CASES_LUCIOLES = { actives: 'luc-actives', traversee: 'luc-traversee', irregulier: 'luc-irregulier',
        profondeur: 'luc-profondeur', trainee: 'luc-trainee', pointe: 'luc-pointe' };

    // Une glissière sans effet avec les cases actuelles est grisée et bloquée (16 h 08 : « difficile de
    // comprendre quelle glissière contrôle quoi »). data-si : active si la case est cochée ; data-sinon : l'inverse.
    function griserReglagesLucioles() {
        document.querySelectorAll('#luc-curseurs .lucioles-dependant').forEach(function (d) {
            const idCase = d.getAttribute('data-si') || d.getAttribute('data-sinon');
            const c = document.getElementById(idCase);
            const coche = c ? c.checked : true;
            const actif = d.hasAttribute('data-si') ? coche : !coche;
            d.classList.toggle('est-inactif', !actif);
            d.querySelectorAll('input').forEach(function (i) { i.disabled = !actif; });
        });
    }

    function remplirReglagesLucioles(r) {
        Object.keys(CASES_LUCIOLES).forEach(function (k) {
            const c = document.getElementById(CASES_LUCIOLES[k]);
            if (c) c.checked = r[k] !== false;
        });
        Object.keys(CURSEURS_LUCIOLES).forEach(function (k) {
            const champ = document.getElementById('luc-' + k);
            const sortie = document.getElementById('luc-' + k + '-val');
            if (champ) champ.value = r[k];
            if (sortie) sortie.textContent = formaterNombre(r[k]) + CURSEURS_LUCIOLES[k];   // note-pourcentage.js
        });
        const bloc = document.getElementById('luc-curseurs');
        if (bloc) bloc.classList.toggle('est-inactif', r.actives === false);
        griserReglagesLucioles();
    }

    function lireFormulaireLucioles() {
        const r = {};
        Object.keys(CASES_LUCIOLES).forEach(function (k) {
            const c = document.getElementById(CASES_LUCIOLES[k]);
            r[k] = c ? c.checked : LUCIOLES_DEFAUT[k];
        });
        Object.keys(CURSEURS_LUCIOLES).forEach(function (k) {
            const champ = document.getElementById('luc-' + k);
            r[k] = champ ? parseFloat(champ.value) : LUCIOLES_DEFAUT[k];
        });
        return r;
    }

    function enregistrerReglagesLucioles(r, regenerer) {
        if (typeof definirPreference === 'function') definirPreference('luciolesEntete', r);
        remplirReglagesLucioles(r);
        if (regenerer) genererBullesApprentissage();
        else appliquerReglagesLucioles(r);
    }

    function brancherReglagesLucioles() {
        const bloc = document.getElementById('lucioles-reglages');
        if (!bloc) return;
        remplirReglagesLucioles(lireReglagesLucioles());
        bloc.addEventListener('input', function (e) {
            if (e.target.type === 'range') enregistrerReglagesLucioles(lireFormulaireLucioles(), false);
        });
        bloc.addEventListener('change', function (e) {
            // Activer, traversée ou vol irrégulier : on repart d'un ciel neuf ; la pointe suit en direct.
            if (e.target.type === 'checkbox') enregistrerReglagesLucioles(lireFormulaireLucioles(), e.target.id !== 'luc-pointe' && e.target.id !== 'luc-trainee');
        });
        const defaut = document.getElementById('luc-defaut');
        if (defaut) defaut.addEventListener('click', function () {
            enregistrerReglagesLucioles(Object.assign({}, LUCIOLES_DEFAUT), true);
        });
    }
    brancherReglagesLucioles();

    // Si « Réduire les animations » change pendant que l'application est ouverte.
    function surveillerReduireAnimations() {
        if (!window.matchMedia) return;
        const mqReduire = window.matchMedia('(prefers-reduced-motion: reduce)');
        if (mqReduire.addEventListener) mqReduire.addEventListener('change', genererBullesApprentissage);
    }
    surveillerReduireAnimations();

    // Les bulles passent DERRIÈRE le contenu (z-index 0, sous les rangées à 1 et 2) et restent
    // visibles à travers son fond, sous le logo, les mots, les onglets et le groupe. Décision de
    // Grégoire du 10 nov. 2026 : le masque du 7 nov. (« jamais par-dessus un texte », lu comme
    // « jamais visibles là ») les effaçait sur toute la hauteur de chaque colonne et faisait un
    // fond opaque en vue étendue. Retiré, comme ses mesures au redimensionnement.

    // Générer les bulles au chargement
    genererBullesApprentissage();

    // Régénérer si la liste d'étudiants change
    window.addEventListener('storage', function(e) {
        if (e.key && e.key.includes('groupeEtudiants')) {
            genererBullesApprentissage();
        }
    });

    // ===============================
    // 1. NAVIGATION PRINCIPALE
    // ===============================

    document.querySelectorAll('.navigation-principale button').forEach(bouton => {
        bouton.addEventListener('click', function () {
            const onglet = this.getAttribute('data-onglet');
            afficherSection(onglet);
        });
    });

    // Section d'ouverture : TOUJOURS l'accueil (décision de Grégoire, 31 août 2026).
    //
    // Le « Chantier 3 » ouvrait sur Suivi › groupe dans deux cas — mode démo actif
    // (clé `demo-actif`) ou mode expert — et sur l'accueil sinon. Les deux
    // dérivations sont retirées : la porte d'entrée est la même pour tout le monde.
    //
    // Le motif est le parcours de rentrée, pas la simplification. Un enseignant qui
    // explore en démo gagne à voir les trois portes de l'accueil, les guides et l'invitation
    // à la communauté de pratique, plutôt qu'un tableau de bord déjà rempli de
    // données fictives dont il ne sait pas encore lire les indices. Constaté le
    // 31 août sur l'application en ligne : la démo laissée active renvoyait
    // directement au Suivi, sans jamais montrer l'accueil.
    //
    // ⚠ Le retrait vaut AUSSI pour le mode expert, qui perd donc son raccourci.
    // C'est délibéré (« dans tous les cas »), et c'est la ligne à remettre si
    // l'usage montre que c'était de trop.
    afficherSection('accueil');

// ===============================
    // 2. CHARGEMENTS CONDITIONNELS
    // ===============================


    // ===============================
    // PRIORITÉ 0 : MULTI-TRIMESTRES (Beta 95)
    // Doit s'exécuter EN PREMIER pour la migration et le namespacing
    // ===============================

    if (typeof initialiserModuleTrimestres === 'function') {
        initialiserModuleTrimestres();
    }

    // ===============================
    // PRIORITÉ 1 : MODULES GÉNÉRATEURS DE DONNÉES
    // Ces modules créent les sources uniques de vérité
    // ===============================

    // MODULE HORAIRE: Génère seancesCompletes (source unique)
    if (typeof initialiserModuleHoraire === 'function') {
        initialiserModuleHoraire();
    }

    // ===============================
    // PRIORITÉ 2 : DONNÉES DE BASE
    // ===============================

    // MODULE 03: Liste des étudiants
    // 1.294, lot B (#470) : la liste ne se dessine que si elle est à l'écran ; sinon son onglet la dessine en
    // s'ouvrant (js/navigation.js, `suivi-liste`). Au démarrage, c'est l'Accueil qui est à l'écran.
    if (typeof initialiserModuleListeEtudiants === 'function') {
        window.dessinerSiALEcran('suivi-liste', initialiserModuleListeEtudiants);
    }

    // MODULE 04: Productions et évaluations
    if (typeof initialiserModuleProductions === 'function') {
        initialiserModuleProductions();
    }

    // MODULE 05: Grilles de critères
    if (typeof initialiserModuleGrilles === 'function') {
        suivreEtape(initialiserModuleGrilles());
    }

    // MODULE 06: Échelles de performance
    if (typeof initialiserModuleEchelles === 'function') {
        suivreEtape(initialiserModuleEchelles());
    }

    // MODULE 07: Cartouches de rétroaction
    if (typeof initialiserModuleCartouches === 'function') {
        suivreEtape(initialiserModuleCartouches());
    }

    // MODULE 07B (objectifs d'apprentissage) : retiré au lot 1 « Par standards » (21 nov. 2026) — son écran n'avait plus
    // d'hôte dans index.html. Les cibles d'une pratique par standards : js/pratiques/ensembles-cibles.js.

    // MODULE 08: Cours
    if (typeof initialiserModuleCours === 'function') {
        initialiserModuleCours();
    }

    // MODULE CONTEXTE: Affichage informations contextuelles dans l'en-tête
    if (typeof initialiserModuleContexte === 'function') {
        initialiserModuleContexte();
    }

    // MODULE DONNÉES DEMO (Phase 5.D) : si demo-actif='true' au boot,
    // ré-afficher le bandeau. Pas de nettoyage automatique — le legacy
    // supprimait les clés demo_* de Phase 1 (bug question 3 de l'audit).
    if (typeof initialiserBandeauDemoSiActif === 'function') {
        initialiserBandeauDemoSiActif();
    }
    // PLAN 1 Phase 5.E — Migration silencieuse one-shot des résidus legacy
    // (isDemo/estDemo dans globaux, trimestre demo orphelin). Idempotente
    // via flag migration-phase5-done. Skippée si demo-actif='true'.
    if (typeof migrerResidusPhase5 === 'function') {
        migrerResidusPhase5();
    }
    // PLAN 1 Phase 1 — Initialiser le namespace demo_* permanent
    // (idempotent via flag demo-version-installee).
    if (typeof initialiserDemoNamespace === 'function') {
        suivreEtape(initialiserDemoNamespace());
    }

    // MODULE ACCUEIL: Page d'accueil (Chantier 3)
    if (typeof initialiserAccueil === 'function') {
        initialiserAccueil();
    }

    // MODULE 12: Pratiques de notation
    if (typeof initialiserModulePratiques === 'function') {
        initialiserModulePratiques();
    }

    // REGISTRE DES PRATIQUES: Initialiser et vérifier les pratiques enregistrées
    if (typeof initialiserRegistrePratiques === 'function') {
        initialiserRegistrePratiques();
    }

    // ===============================
    // PRIORITÉ 3 : MODULES LECTEURS
    // Ces modules lisent les données générées par les modules sources
    // ===============================

    // MODULE 09-1: Calendrier scolaire (lit calendrierComplet)
    if (typeof initialiserModuleVueCalendaire === 'function') {
        initialiserModuleVueCalendaire();
    }

    // MODULE 09-2: Saisie des présences (lit seancesCompletes)
    // #990 (lot 8, 11 oct. 2026) : par le portillon `auDbPret`, jamais avant `db-ready`. Quand
    // « trimestres » ne tient plus dans le localStorage (vécu sur l'iPad à 85 %), elle est encore
    // inconnue ici : `cle()` rendait des clés NUES, le module écrivait `{}` dans `calendrierComplet`
    // et rendait l'écran sans ses élèves, sans que rien ne le refasse. Famille de #142.
    // STOCK : les clés nues déjà écrites ne sont pas nettoyées (assumé, fiche #990).
    if (typeof initialiserModuleSaisiePresences === 'function') {
        window.auDbPret(function() { initialiserModuleSaisiePresences(); });
    }

    // ===============================
    // PRIORITÉ 4 : MODULES AVANCÉS
    // ===============================

    // MODULE 15: Profil étudiant
    if (typeof initialiserModuleProfilEtudiant === 'function') {
        initialiserModuleProfilEtudiant();
    }

    // MODULE 16: Liste des évaluations
    if (typeof initialiserListeEvaluations === 'function') {
        // Note: Initialisation différée lors de l'affichage de la sous-section
    }

    // MODULE 17: Gestion des modes
    if (typeof initialiserSystemeModes === 'function') {
        // Note: initialiserSystemeModes() est appelé automatiquement à la fin de modes.js
        // pour garantir que le système est prêt AVANT les autres modules
    }

    // MODULE: Interventions RàI (Beta 85)
    if (typeof initialiserModuleInterventions === 'function') {
        initialiserModuleInterventions();
    }

    // MODULE: Snapshots progression longitudinale (Beta 93)
    if (typeof initialiserModuleSnapshots === 'function') {
        initialiserModuleSnapshots();
    }

    // ===============================
    // PRIORITÉ 5 : UTILITAIRES
    // ===============================

    // MODULE : Utilitaires
    if (typeof initialiserModuleUtilitaires === 'function') {
        initialiserModuleUtilitaires();
    }

    // MODULE : Import/Export
    if (typeof initialiserModuleImportExport === 'function') {
        initialiserModuleImportExport();
    }

    // ===============================
    // PRIORITÉ 6 : TABLEAU DE BORD (SYNTHÈSE)
    // Doit être initialisé en dernier car il lit toutes les sources
    // ===============================
    
    if (typeof initialiserModuleTableauBordApercu === 'function') {
        initialiserModuleTableauBordApercu();
    }

    if (typeof initialiserModulePresencesApercu === 'function') {
        initialiserModulePresencesApercu();
    }

    if (typeof initialiserModuleEvaluationsApercu === 'function') {
        initialiserModuleEvaluationsApercu();
    }

    // ===============================
    // 3. ÉVÉNEMENTS GLOBAUX
    // ===============================

    // Sélecteur d'étudiant dans le détail individuel
    const selectEtudiant = document.getElementById('select-etudiant');
    if (selectEtudiant) {
        selectEtudiant.addEventListener('change', function () {
            if (typeof chargerDetailEtudiant === 'function') {
                chargerDetailEtudiant(this.value);
            }
        });
    }

    // Délégation des accordéons (remplace 78+ onclick inline)
    document.addEventListener('click', function (e) {
        var header = e.target.closest('.accordeon-header');
        if (header) {
            e.stopPropagation();
            if (typeof toggleAccordeonV2 === 'function') {
                toggleAccordeonV2(header);
            }
        }
    });

    // Délégation générique des actions (remplace onclick inline dans index.html)
    document.addEventListener('click', function(e) {
        var el = e.target.closest('[data-action]');
        if (!el) return;

        var action = el.dataset.action;

        // Confirmation optionnelle
        if (el.dataset.confirm && !confirm(el.dataset.confirm)) return;

        // stopPropagation optionnel
        if (el.hasAttribute('data-stop')) e.stopPropagation();

        // preventDefault optionnel (liens <a> avec data-action)
        if (el.hasAttribute('data-prevent')) e.preventDefault();

        // Résoudre la fonction (supporte dot notation : Codex.actionOuvrir)
        var fn = action.split('.').reduce(function(obj, key) {
            return obj ? obj[key] : undefined;
        }, window);

        if (typeof fn === 'function') {
            // Auto-conversion numérique limitée aux petits nombres (indices).
            // Les DA (7 chiffres), IDs et grands nombres restent strings.
            var _num = function(v) { return v !== '' && !isNaN(v) && Number(v) < 10000 ? Number(v) : v; };
            var param = el.dataset.param;
            var param2 = el.dataset.param2;
            var param3 = el.dataset.param3;
            if (param !== undefined) {
                param = _num(param);
                if (param2 !== undefined) {
                    param2 = _num(param2);
                    if (param3 !== undefined) {
                        param3 = _num(param3);
                        fn(param, param2, param3);
                    } else {
                        fn(param, param2);
                    }
                } else {
                    fn(param);
                }
            } else {
                fn(el);
            }
        } else if (action) {
            console.warn('[data-action] Fonction non trouv\u00e9e : "' + action + '". V\u00e9rifier que le module est charg\u00e9.');
        }
    });

    // Activation clavier des [data-action] rendus focusables artificiellement
    // (ex. <div role="button" tabindex="0"> : cartes d'accueil, demi-cartes).
    // Le dispatcher click ci-dessus n'écoute que la souris ; on simule le clic
    // sur Entrée/Espace via el.click() (réutilise toute la logique de routage).
    // Les éléments nativement activables (button, a, input, textarea, select)
    // gèrent Entrée/Espace eux-mêmes : on ne les double pas.
    document.addEventListener('keydown', function(e) {
        if (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'Spacebar') return;
        var el = e.target.closest('[data-action]');
        if (!el) return;
        var tag = el.tagName;
        if (tag === 'BUTTON' || tag === 'A' || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        if (el.getAttribute('role') !== 'button' && !el.hasAttribute('tabindex')) return;
        e.preventDefault(); // évite le défilement sur Espace
        el.click();
    });

    // Délégation change / input / keyup / mousedown (Phase 5 — remplace on* inline)
    ['change', 'input', 'keyup', 'mousedown', 'focusin'].forEach(function(eventType) {
        document.addEventListener(eventType, function(e) {
            var attr = 'data-on-' + eventType;
            var el = e.target.closest('[' + attr + ']');
            if (!el) return;

            var action = el.getAttribute(attr);
            var fn = action.split('.').reduce(function(obj, key) {
                return obj ? obj[key] : undefined;
            }, window);

            if (typeof fn !== 'function') {
                if (action) console.warn('[' + attr + '] Fonction non trouv\u00e9e : "' + action + '".');
                return;
            }

            var param = el.dataset.param;
            var param2 = el.dataset.param2;
            var _num = function(v) { return v !== '' && !isNaN(v) && Number(v) < 10000 ? Number(v) : v; };
            if (param !== undefined) param = _num(param);

            if (param !== undefined && param2 !== undefined) {
                fn(param, param2);
            } else if (param !== undefined) {
                fn(param, el);
            } else {
                fn(el);
            }
        });
    });

    // #481 (29 déc. 2026) — RECHOISIR LE MÊME FICHIER. Un champ de fichier n'annonce un choix (« change ») que si sa valeur
    // change : une liste corrigée dans le tableur, puis rechoisie sous le même nom, ne se relisait pas. Le champ marqué
    // `data-rechoisir` se vide au clic qui ouvre le sélecteur. Pas au « change » : le nom du fichier lu reste visible.
    // ⚠ Seulement pour un champ dont le fichier est lu dès le choix. Un champ relu plus tard (`el.files`) y perdrait le sien.
    document.addEventListener('click', function(e) {
        if (e.target.matches && e.target.matches('input[type="file"][data-rechoisir]')) e.target.value = '';
    });

    // Délégation fermeture overlay (click sur le fond = fermer la modale)
    document.addEventListener('click', function(e) {
        if (e.target.hasAttribute && e.target.hasAttribute('data-close-on-bg')) {
            var action = e.target.getAttribute('data-close-on-bg');
            var fn = action.split('.').reduce(function(obj, key) {
                return obj ? obj[key] : undefined;
            }, window);
            if (typeof fn === 'function') fn();
        }
    });

    // Délégation dragstart (remplace ondragstart inline)
    document.addEventListener('dragstart', function(e) {
        var el = e.target.closest('[data-drag-data]');
        if (!el) return;
        var data = el.getAttribute('data-drag-data');
        var idx = data.indexOf(':');
        if (idx > -1) {
            e.dataTransfer.setData(data.substring(0, idx), data.substring(idx + 1));
        }
    });

    /**
     * Ferme la modale/overlay la plus proche en remontant le DOM.
     * Usage : data-action="fermerOverlayParent"
     */
    window.fermerOverlayParent = function(el) {
        var overlay = el.closest('.modal-overlay');
        if (overlay) overlay.remove();
    };

    // ===============================
    // 3.5 EXÉCUTION DES MIGRATIONS (Beta 93.5)
    // ===============================
    // Ajouter coursId aux données existantes si nécessaire
    if (typeof executerMigrationsBeta935 === 'function') {
        executerMigrationsBeta935();
    }

    // ===============================
    // 3.6 EXÉCUTION DES MIGRATIONS (Beta 95)
    // ===============================
    // Migrer horaires globaux vers horaires par cours
    if (typeof executerMigrationsBeta95 === 'function') {
        executerMigrationsBeta95();
    }

    // ===============================
    // 3.6b MIGRATION CLÉ PRODUCTIONS (Beta 97)
    // ===============================
    // Copier productionsPedagogiques → productions (clé canonique)
    if (typeof migrerCleProductionsPedagogiques === 'function') {
        migrerCleProductionsPedagogiques();
    }

    // ===============================
    // 3.6b-bis FUSION JOURNÉES SANS COURS (#374, 5 août 2026)
    // ===============================
    // evenementsPrevus + evenementsImprevus → journeesSansCours (tous
    // trimestres). Sans flag : couvre aussi les imports d'archives pré-fusion.
    if (typeof migrerJourneesSansCours === 'function') {
        migrerJourneesSansCours();
    }

    // ===============================
    // 3.6c MIGRATION CLÉS SANS NAMESPACE (Beta 99.01)
    // ===============================
    // Copier indicesPatternsRaI, indicesEvaluation, horaireSelectionne vers clés namespacées
    if (typeof migrerClesSansNamespace === 'function') {
        migrerClesSansNamespace();
    }

    // Renommage description → activiteApprentissage (Beta 99.06)
    if (typeof migrerDescriptionVersActivite === 'function') {
        migrerDescriptionVersActivite();
    }

    // ===============================
    // 3.7 GROUPE DÉMO (Beta 93.5)
    // ===============================
    // ✅ Préchargement automatique supprimé
    // Le groupe démo est maintenant géré via checkbox dans Réglages → Trimestre
    // Voir fonction basculerDonneesDemo() dans trimestre.js

    // ===============================
    // 3.8 RECALCUL INDICES C-P (FALLBACK)
    // ===============================
    // Si db-ready n'a pas été capturé, recalculer après un délai
    setTimeout(() => {
        recalculerIndicesSiDemande();
    }, 1500); // Attendre 1.5s pour s'assurer que tout est chargé

    // ===============================
    // 4. FIN D'INITIALISATION
    // ===============================
}

})();
