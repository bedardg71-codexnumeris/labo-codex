/* ===============================
   MODULE : PRATIQUES DE NOTATION — Gestion UI (Section Construction)
   (c) 2 janvier 2026 - Beta 95
   Renommé pratiques-materiel.js → pratiques-gestion.js le 11 mai 2026 (#266)

   Interface sidebar + bibliothèque + édition pour les pratiques de notation.
   Suit le même pattern que echelles.js (sidebar gauche, zone principale, modal bibliothèque).

   Distinction avec les autres modules « pratique » :
   - pratiques.js — configuration globale du cours (quelle pratique appliquer)
   - pratiques-bibliotheque.js — gabarits et fonctions de bibliothèque

   Dépendances:
   - pratiques-bibliotheque.js (gabarits et fonctions de bibliothèque)
   - db.js (stockage IndexedDB/localStorage)
   =============================== */

(function() {
'use strict';

// #464/CO-09 (21 août 2026) : la constante CLE_PRATIQUES_CONFIGURATIONS est
// RETIRÉE avec le repli de lecture vers la clé nue qu'elle servait (31 sites
// dans ce fichier). La clé est NAMESPACÉE depuis le 24 mai 2026 — toujours
// lire/écrire via cle('pratiquesConfigurables'). L'ancien commentaire « NON
// namespacée = partagée entre trimestres » était faux depuis mai.

/**
 * ID de la pratique actuellement en édition
 */
let pratiqueEnEditionMateriel = null;

/**
 * 🆕 FIX #4 (20 jan 2026) : Flag pour bloquer les sauvegardes pendant le remplissage
 * Évite que les fonctions appelées pendant remplirFormulairePratique() écrasent les valeurs
 */
let enChargementFormulaire = false;

// #1156 (25 oct. 2026) — `genererBadgeSourcePratique` (marques « Retirée » et « Gabarit ») et
// `genererIdCourtPratique` retirés, faute de lecteur : la fenêtre en deux colonnes ne porte plus de
// badge, et la puce d'identifiant vient du composant (`BibliothequeUI.renderPuceId`).

/* ===============================
   INITIALISATION DU MODULE
   =============================== */

/**
 * Point d'entrée appelé par navigation.js quand on navigue vers conception-pratiques-notation
 * Note: Renommé en "Materiel" pour éviter conflit avec pratiques.js
 */
async function initialiserModulePratiquesMateriel() {

    // ↻ 2 janv. 2027 (signalé par Grégoire) : la pratique ouverte RESTE ouverte au retour d'un autre onglet, comme une
    // production, une grille ou une échelle. L'arrivée la refermait. Elle ne revient que si le menu peut encore la nommer.
    const conteneurEdition = document.getElementById('conteneurEditionPratique');
    const accueil = document.getElementById('accueilPratiques');
    const estOuverte = () => !!conteneurEdition && !conteneurEdition.classList.contains('u-hide');
    const aRouvrir = estOuverte() && pratiqueDeLaSelectionMat(pratiqueEnEditionMateriel) ? pratiqueEnEditionMateriel : null;

    // ↻ #1350 (24 déc. 2026) : l'accueil se remet AVANT d'attendre la liste, pas après. Une pratique ouverte pendant cette
    // attente (le lien « Réglages de la pratique » du profil, un parcours) voyait sa fiche se refermer quand la liste arrivait.
    if (!aRouvrir) {
        if (conteneurEdition) conteneurEdition.classList.add('u-hide');
        if (accueil) accueil.classList.remove('u-hide');
    }

    // Afficher la sidebar avec la liste des pratiques
    await afficherListePratiquesMateriel();

    // La fiche restée ouverte se relit : ses menus (échelle, grille) montrent ce qui a changé dans les autres onglets.
    if (aRouvrir && estOuverte() && pratiqueEnEditionMateriel === aRouvrir) await chargerPratiquePourModif(aRouvrir);

    // Le menu dit la pratique ouverte, s'il y en a une ; sinon « aucune ».
    MenuSelection.marquer('menuPratiques', estOuverte() ? pratiqueEnEditionMateriel : null);

}

/** Cette pratique est-elle dans le menu de la page (la sélection du trimestre, sans les variantes d'essai) ? */
function pratiqueDeLaSelectionMat(id) {
    if (!id) return false;
    const dansLaSelection = (db.getSync(cle('pratiquesConfigurables'), null) || []).filter(p => p && p.dansBibliotheque !== false);
    return BibliothequeUI.filtrerParMaquette(dansLaSelection).some(p => p.id === id);
}

/* ===============================
   GESTION DE LA SIDEBAR
   =============================== */

/**
 * Affiche la sélection des pratiques dans son menu (#1147 : la barre latérale est partie)
 * Note: Le bouton "Consulter la bibliothèque" est maintenant dans le HTML statique
 * Renommé avec suffixe "Materiel" pour éviter conflit avec pratiques.js
 */
async function afficherListePratiquesMateriel() {

    const emplacement = document.getElementById('selectionPratiques');
    if (!emplacement) {
        console.warn('[pratiques-gestion] ⚠️ Élément selectionPratiques introuvable');
        return;
    }

    // 🆕 FIX v3 (20 jan 2026) : Utiliser localStorage (cache synchrone) comme source principale
    // localStorage est toujours à jour grâce à la double écriture (setSync + set)
    const configurations = db.getSync(cle('pratiquesConfigurables'), null) || [];

    // Filtrer les pratiques dans la bibliothèque (affichées dans la sélection)
    // #326 axe D : masque les variantes d'essai (réservées au Labo › Exploration).
    // Question 11 du neuvième parcours (9 nov. 2026, Cowork) : plus de filtre « démo » ici. Dans la démo, il ne
    // masquait rien ; hors de la démo, il masquait une pratique dont l'auteur dit « Demo Labo Codex » — la copie
    // d'un modèle, la tienne (`BibliothequeUI.estPratiqueDeDemo`).
    const pratiquesDansBibliotheque = BibliothequeUI.filtrerParMaquette(
        configurations.filter(p => p.dansBibliotheque !== false)
    );

    // #762 (6 sept. 2026) — LA PRATIQUE ASSIGNÉE AU GROUPE-COURS ACTIF SE VOIT ICI : un enseignant
    // pouvait croire sa pratique « activée » sans qu'aucune le soit (le repli « sommative » ne
    // correspond à aucune pratique de la liste). La SSOT : `obtenirIdPratiqueActive`.
    // #1147 (24 oct. 2026) : dans le menu, le nom seul ; « (active) » après le nom, parce que c'est un
    // ÉTAT et non une caractéristique (le badge « Active » de la barre latérale). Les badges de type et
    // de caractéristiques sont partis avec la barre ; la bibliothèque les montre.
    const pratiqueActiveId = (typeof obtenirIdPratiqueActive === 'function')
        ? obtenirIdPratiqueActive()
        : null;
    const edition = document.getElementById('conteneurEditionPratique');
    MenuSelection.rendre(emplacement, {
        idMenu: 'menuPratiques',
        elements: pratiquesDansBibliotheque.map(p => ({
            id: p.id, nom: p.nom, suffixe: p.id === pratiqueActiveId ? '(active)' : ''
        })),
        idOuvert: (pratiqueEnEditionMateriel && edition && !edition.classList.contains('u-hide')) ? pratiqueEnEditionMateriel : null,
        libelleAucun: 'Aucune pratique ouverte',
        libelleMenu: 'Pratique ouverte',
        phraseVide: 'Crée une nouvelle pratique ou puise dans la bibliothèque',
        ouvrir: chargerPratiquePourModif
    });
    // #1149, lot 3b : le menu se redessine après l'assistant et après « Appliquer au cours actif » ;
    // la chaîne de la pratique ouverte suit (sa méthode, « active »).
    if (edition && !edition.classList.contains('u-hide')) rendreChainePratique();
}

/**
 * Descriptions taxonomiques complètes selon le type (clés canoniques). #1156 : la table est éclatée
 * en ses trois parties, pour que la fenêtre de bibliothèque dise la famille en français
 * (`familleDeLaPratique`) avec les mêmes mots ; `obtenirDescriptionCourtePratique` la recompose
 * telle qu'avant.
 */
const FAMILLES_TAXONOMIQUES = {
    // 27 nov. 2026 (trois familles, décision de Grégoire) : « Sommative » → « Cumulative », « Par sélection de productions »
    // → « Hybride ». Les clés (ids internes) ne changent pas.
    // 28 nov. 2026 (familles par réglages) : ces deux entrées se lisent par la famille DÉDUITE (`familleDeLaPratique`), pas
    // par le type. Résumés de Grégoire (7 h 18).
    // Validé par Grégoire le 6 déc. 2026, texte inchangé (mot du 4 déc.) (fermer la notation, point 10) : la parenthèse anglaise « (Traditional Grading) » est retirée
    // de la description de la fiche, lue par l'enseignant·e ; « (Specifications Grading) » aussi, plus bas. Les deux
    // autres familles n'en portaient déjà plus (20 et 21 nov.). Le résumé de Grégoire (28 nov.) ne change pas.
    'sommative': { resume: 'Cumul pondéré de toutes les évaluations, sans reprise' },
    // 21 nov. 2026 (choix de Grégoire, 7 h 44 ; les sources ne tranchent pas) : l'application n'affirme plus que cette
    // pratique est une PAN, ni qu'elle n'en est pas une. Le nom accepté le 20 nov., sans préfixe ni parenthèse anglaise ;
    // le résumé reprend les mots acceptés de la carte de la voie rapide (D5), à la place de « Maîtrise de standards/objectifs ».
    'standards': { resume: 'Un cumul où une note peut être révisée' },
    'specifications': { resume: 'Évaluation dichotomique par ensembles' },
    'denotation': { resume: 'Note finale certificative posée (non calculée) selon l\'atteinte de cibles d\'apprentissage' },
    // Lot 1 de la pratique « Par standards » (21 nov. 2026). Mots PROPOSÉS.
    'cibles': { resume: 'Un niveau par cible d\'apprentissage. La note se construit d\'après les niveaux que l\'étudiant·e a démontrés pour chaque cible' }
};

// 3 déc. 2026 : le NOM de chaque famille se lit au registre (`nomDeLaFamille`, le seul point) ; cette table ne garde
// que ce qu'elle est seule à dire (le résumé ; le nom anglais est retiré le 4 déc. 2026).
Object.entries(FAMILLES_TAXONOMIQUES).forEach(([type, mots]) => {
    Object.defineProperty(mots, 'nom', {
        enumerable: true,
        get: () => (typeof nomDeLaFamille === 'function' ? nomDeLaFamille(type) : '')
    });
});

/**
 * Retourne la description courte (taxonomique) d'une pratique pour la sidebar
 * @param {Object} pratique - La configuration de pratique
 * @returns {string} Description courte
 */
function obtenirDescriptionCourtePratique(pratique) {
    if (!pratique) return '';

    // Retourner la description personnalisée si disponible, sinon la taxonomique
    if (pratique.description && pratique.description.trim().length > 0) {
        // Tronquer si trop long
        const desc = pratique.description.trim();
        return desc.length > 100 ? desc.substring(0, 97) + '...' : desc;
    }

    // 28 nov. 2026 : la famille DÉDUITE des réglages (`familleDeLaPratique`, lecteur unique au registre).
    const f = familleDeLaPratique(pratique);
    return f ? `${f.nom} - ${f.resume}` : (pratique.type || '');
}

/**
 * Génère un badge coloré selon le type de pratique (SOM, STD, SPE, DEN)
 * Utilise les variables CSS définies dans styles.css (03c-barres-gradient)
 */
function genererBadgeTypePratique(pratique) {
    if (!pratique) return '';
    // 28 nov. 2026 (familles par réglages) : le sigle, la classe et le survol viennent de la famille DÉDUITE des réglages
    // (`familleDeduiteDeLaPratique`, registre, lecteur unique) ; plus aucune lecture du type ici. Un type inconnu : rien.
    // Une fiche dont `pratiques[0]` dit « PAN » (forme ancienne) garde son badge « PAN » (point 4 du 21 nov. 2026).
    if (Array.isArray(pratique.pratiques) && pratique.pratiques[0] === 'PAN') {
        return '<span class="badge-type-pratique" title="Pratique alternative de notation.">PAN</span>';
    }
    const famille = (typeof familleDeduiteDeLaPratique === 'function') ? familleDeduiteDeLaPratique(pratique) : null;
    if (!famille) return '';

    // #343-T3 — infobulle au survol du tag de famille. Textes STATIQUES (pas de donnée utilisateur), donc pas
    // d'échappement requis. Apostrophes seules → sûres dans un attribut "double". Les bulles des PAN sont rangées par
    // CODE interne ; celles des deux familles qui cumulent disent le MOTIF et vivent au registre (textes 8 et 9).
    // 21 nov., 7 h 44 (choix de Grégoire) : la bulle PAN ne liste plus de sigles (G2).
    const TOOLTIPS_PAN = {
        SPE: 'Par spécifications : travaux acceptables ou non ; note selon les ensembles réussis.',
        DEN: 'Dénotation : note finale certificative posée (non calculée) selon l\'atteinte de cibles d\'apprentissage explicites ; abandonne la fonction de tri.',
        CIB: 'Par standards : un niveau par cible d\'apprentissage du cours. La note se construit d\'après les niveaux que l\'étudiant·e a démontrés pour chaque cible.'
    };
    return genererBadgeFamilleDeduiteHTML(famille, TOOLTIPS_PAN[famille.code] || '');
}

/**
 * Le code court d'un type canonique, pour `pratiques[]` et le badge de la fiche. Lot 1 « Par standards » (21 nov.
 * 2026) : une table, à la place des deux chaînes de ternaires qui la répétaient (le changement de type, l'écriture).
 */
const CODE_PAR_TYPE = { standards: 'STD', specifications: 'SPE', sommative: 'SOM', denotation: 'DEN', cibles: 'CIB' };
function pratiquesDuType(typeCanon) {
    return CODE_PAR_TYPE[typeCanon] ? [CODE_PAR_TYPE[typeCanon]] : [];
}

/* ===============================
   MODAL BIBLIOTHÈQUE
   =============================== */

// #327 — Les répertoires de classement (zone « Mes dossiers », ligne-select,
// handlers créer/renommer/supprimer/classer/retirer) sont désormais GÉNÉRIQUES
// dans BibliothequeUI.repertoires (js/bibliotheque-ui.js), paramétrés par `biblio`.
// La bibliothèque pratiques s'y enregistre dans afficherBibliothequePratiques()
// avec ses callbacks spécifiques. Le moteur (repertoires-bibliotheque.js, range
// PAR IDENTITÉ) est inchangé.

/**
 * #1156 (lot 3 des bibliothèques en deux colonnes) — LA FAMILLE D'UNE PRATIQUE, EN MOTS : la partie
 * française de la description taxonomique (`FAMILLES_TAXONOMIQUES`), à la place des badges SOM, STD,
 * SPE, DEN. Le code vient du registre (`obtenirRepresentationPratiqueStricte`, source unique), lu sur
 * `pratiques[0]`, puis `type`, puis `configuration.type` (la lecture du moteur,
 * `PratiqueConfigurable._typeFamille` : les pratiques de la démo n'ont que celui-là).
 */
function familleDeLaPratique(pratique) {
    if (!pratique) return null;
    // 28 nov. 2026 : la famille DÉDUITE des réglages (registre, lecteur unique). `cle` est la clé de la table de mots.
    const famille = (typeof familleDeduiteDeLaPratique === 'function') ? familleDeduiteDeLaPratique(pratique) : null;
    return famille ? (FAMILLES_TAXONOMIQUES[famille.cle] || null) : null;
}

/** #1156 — la ligne en clair : la famille, puis l'auteur quand ce n'est pas l'utilisateur actif. */
function lignePratiqueBibliotheque(pratique, auteurActif) {
    const parts = [];
    const famille = familleDeLaPratique(pratique);
    if (famille) parts.push(famille.nom);
    const auteur = (pratique.metadata_cc && pratique.metadata_cc.auteur_original) || pratique.auteur || '';
    if (auteur && auteur !== auteurActif) parts.push('par ' + (window.BibliothequeUI ? window.BibliothequeUI.auteurAffiche(auteur) : auteur));
    return parts.join(' · ');
}

/**
 * Lot modele-fourni-non-supprimable (22 nov. 2026) — la mention d'un modèle fourni avec l'application, intact.
 * Mots validés par Grégoire le 22 nov. 2026.
 */
const MENTION_MODELE_FOURNI = 'fourni avec l\'application';

/** Lot modele-fourni-non-supprimable — un modèle fourni avec l'application, intact (`estModeleFourniIntact`, pratiques-bibliotheque.js). */
function estFourniIntact(pratique) {
    return typeof estModeleFourniIntact === 'function' && estModeleFourniIntact(pratique);
}

/**
 * Lot (f), point 6 (4 déc. 2026) : la copie MODIFIÉE d'un modèle fourni. Elle porte l'identifiant d'un modèle
 * (`MODELES_PRATIQUES_PREDEFINIS`) et n'est pas intacte. L'effacer ne retire aucune ligne de la bibliothèque : le modèle
 * reprend sa place à la lecture. Le geste porte donc le nom de ce qu'il fait, « Revenir au modèle d'origine ».
 * @param {Object} pratique @returns {?Object} le modèle d'origine, ou null si la pratique n'est pas une copie modifiée
 */
function modeleDOrigineDeLaCopieModifiee(pratique) {
    const modeles = window.MODELES_PRATIQUES_PREDEFINIS || {};
    if (!pratique || typeof pratique.id !== 'string') return null;
    if (!Object.prototype.hasOwnProperty.call(modeles, pratique.id) || estFourniIntact(pratique)) return null;
    return modeles[pratique.id];
}
// MOTS PROPOSÉS 2026-12-04 (lot f, point 6), lus par l'enseignant·e dans la bibliothèque des pratiques. Avant : le libellé
// « Supprimer de ma bibliothèque », et la question « Supprimer définitivement la pratique « X » de la bibliothèque ?
// Cette action est irréversible. », alors que la ligne restait, redevenue le modèle.
const MOTS_REVENIR_AU_MODELE = Object.freeze({
    libelle: 'Revenir au modèle d\'origine',
    survol: 'Effacer les modifications de cette pratique et retrouver le modèle fourni avec l\'application'
});
/** La question posée avant d'effacer `copie` de la bibliothèque : celle du retour au modèle, ou celle de la suppression. */
function questionSupprimerDeLaBibliothequeMat(copie, nom) {
    const modeleDOrigine = modeleDOrigineDeLaCopieModifiee(copie);
    if (modeleDOrigine) return questionRevenirAuModele(copie.nom || nom, modeleDOrigine.nom);
    return 'Supprimer définitivement la pratique « ' + nom + ' » de la bibliothèque ?\n\nCette action est irréversible.';
}
/** La question du geste « Revenir au modèle d'origine » : elle nomme la copie, et le modèle qui revient. */
function questionRevenirAuModele(nomCopie, nomModele) {
    return 'Revenir au modèle d\'origine « ' + nomModele + ' » ?\n\n'
        + 'Les modifications apportées à la pratique « ' + nomCopie + ' » dans ta bibliothèque seront perdues. '
        + 'Le modèle « ' + nomModele + ' » revient dans ta bibliothèque tel qu\'il est fourni avec l\'application.\n\n'
        + 'Cette action est irréversible.';
}

/** Lot modele-fourni-non-supprimable — la ligne d'un modèle fourni intact : sa famille, puis la mention (à la place de l'auteur). */
function lignePratiqueFournie(pratique) {
    const famille = familleDeLaPratique(pratique);
    return (famille ? famille.nom + ' · ' : '') + MENTION_MODELE_FOURNI;
}

/**
 * #1156 — L'aperçu qu'ouvre le nom d'une rangée : la description de la pratique, ou sa description
 * taxonomique sans la parenthèse anglaise ; la provenance ; puis l'échelle et la grille qu'elle
 * emploie (`configuration.echelleId`, `configuration.grilleId`), cherchées dans ce trimestre puis
 * dans la bibliothèque. Un identifiant qu'aucun des deux ne connaît n'est pas montré.
 */
function apercuPratiqueBibliotheque(pratique, catalogues) {
    const famille = familleDeLaPratique(pratique);
    const description = (pratique.description && pratique.description.trim())
        || (famille ? famille.nom + ' - ' + famille.resume : '');
    const conf = pratique.configuration || {};
    const nomDans = (liste, id) => {
        const x = id ? liste.find(e => e && (e.id === id || e.idOriginal === id)) : null;
        return x ? (x.nom || '') : '';
    };
    const lignes = [];
    const echelle = nomDans(catalogues.echelles, conf.echelleId);
    if (echelle) lignes.push(['Échelle de performance', echelle, '']);
    const grille = nomDans(catalogues.grilles, conf.grilleId);
    if (grille) lignes.push(['Grille de critères d\'évaluation', grille, '']);
    // Lot pratique-std-voyage : un exemplaire « Par standards » de la bibliothèque dit les cibles qu'il emporte, et son
    // échelle même quand ce trimestre ne l'a pas.
    const EC = window.EnsemblesCibles;
    if (EC && EC.aEmporte(pratique)) {
        const emporte = conf[EC.CHAMP_EMPORTE];
        if (!echelle && emporte.echelle && emporte.echelle.nom) lignes.unshift(['Échelle de performance', emporte.echelle.nom, '']);
        const etiquettes = EC.etiquettesEmportees(pratique);
        if (etiquettes.length) lignes.push(['Cibles', etiquettes.join(', '), '']);
    }
    return { paragraphes: [description, BibliothequeUI.formaterInspireDe(pratique)], lignes: lignes };
}

/**
 * Les données de la bibliothèque des pratiques. #1156 : des rangées pour la fenêtre en deux colonnes
 * (`BibliothequeUI.creerFenetreDeuxColonnes`), plus aucun HTML. Mêmes gestes, mêmes fonctions de
 * données qu'avant ; seuls la place et le libellé changent.
 */
async function preparerDonneesBibliothequePratiques() {
    // Beta 99.39 Phase B : migration vers BibliothequeUI (sortir de l'outlier).
    const configurations = db.getSync(cle('pratiquesConfigurables'), null) || [];

    // #326 axe D : masque les variantes d'essai (réservées au Labo › Exploration).
    // Question 11 du neuvième parcours (9 nov. 2026) : tes pratiques ne passent plus par le filtre « démo » (voir
    // `afficherListePratiquesMateriel`). Les modèles de la bibliothèque, eux, le gardent (ligne suivante).
    const pratiquesDansBibliotheque = BibliothequeUI.filtrerParMaquette(
        configurations.filter(p => p.dansBibliotheque !== false)
    );

    let toutesBibliotheque = [];
    if (typeof obtenirToutesLesPratiquesBibliotheque === 'function') {
        toutesBibliotheque = await obtenirToutesLesPratiquesBibliotheque();
    }
    const pratiquesDisponibles = BibliothequeUI.filtrerParMaquette(BibliothequeUI.filtrerParModeDemo(toutesBibliotheque));

    // Lot modele-fourni-non-supprimable (22 nov. 2026) — un modèle fourni avec l'application, intact, n'a rien à trancher :
    // il ne se supprime pas. Il sort donc de l'analyse des doublons (côté bibliothèque seulement : ce qui est dans ce
    // trimestre appartient à l'enseignant·e, et y reste).
    const disponiblesATrancher = pratiquesDisponibles.filter(p => !estFourniIntact(p));

    // #291 — réunion des deux magasins avant analyse (cf. grilles.js).
    const doublonsDetectes = analyserDoublons(
        reunirSources(pratiquesDansBibliotheque, disponiblesATrancher), 'nom');
    // #291 — la puce d'identifiant ne s'affiche que sur une rangée que le bandeau nomme.
    const idsNommes = new Set();
    doublonsDetectes.forEach(groupe => groupe.exemplaires.forEach(ex => idsNommes.add(ex.id)));

    // #326 (demande terrain 17 juin) — Découvrabilité des maquettes. Les maquettes
    // d'exploration sont VOLONTAIREMENT masquées de cette bibliothèque (D-2 : elles
    // vivent dans le Labo → Comparateur). Résultat terrain : l'utilisateur les cherche
    // ici pour les supprimer et ne les trouve pas. On signale donc leur existence et
    // on pointe vers le seul endroit où on peut les comparer, les adopter ou les jeter.
    const nbMaquettes = configurations.filter(p => p.dansBibliotheque !== false)
        .filter(p => BibliothequeUI.estMaquette(p)).length;

    // #320 — répertoires de classement (couche par-dessus, range par identité).
    const repsPratiques = (window.repertoiresBibliotheque && typeof window.repertoiresBibliotheque.obtenir === 'function')
        ? window.repertoiresBibliotheque.obtenir('pratiques')
        : [];
    const repParPratique = {};
    repsPratiques.forEach(r => (r.itemIds || []).forEach(id => { repParPratique[id] = r.id; }));

    const auteurActif = BibliothequeUI.obtenirAuteurActif();
    const catalogues = {
        echelles: [].concat(db.getSync(cle('echellesTemplates'), []) || [],
            typeof obtenirToutesLesEchellesBibliotheque === 'function' ? (await obtenirToutesLesEchellesBibliotheque() || []) : []),
        grilles: [].concat(db.getSync(cle('grillesTemplates'), []) || [],
            typeof obtenirToutesLesGrillesBibliotheque === 'function' ? (await obtenirToutesLesGrillesBibliotheque() || []) : [])
    };

    // Colonne « Dans ce trimestre ». #1164 (lot pratique-std-voyage, 21 nov. 2026) : « Garder dans ma
    // bibliothèque → » sur chaque rangée, pour toutes les familles (`garderPratiqueDansBibliotheque`), au
    // patron des grilles. Pas de « Tout garder » : un seul geste, par rangée. L'état calme paraît quand la
    // relation unique (`BibliothequeUI.lieeAExemplaire`) le dit — un gabarit livré avec l'app compte : il
    // est listé dans la bibliothèque.
    const rangeesTrimestre = pratiquesDansBibliotheque.map(pratique => {
        const rangee = {
            id: pratique.id,
            nom: BibliothequeUI.formaterTitre(pratique.nom || 'Sans titre'),
            ligne: lignePratiqueBibliotheque(pratique, auteurActif),
            afficherId: idsNommes.has(pratique.id),
            apercu: apercuPratiqueBibliotheque(pratique, catalogues),
            menu: [
                // Renommer depuis la bibliothèque (28 nov. 2026) : en tête, sauf pour une pratique de la démo (en
                // lecture seule dans la fiche aussi).
                ...(estDeDemoPourRenommer(pratique) ? [] : [ligneMenuRenommer(pratique.id, 'trimestre')]),
                { label: 'Dupliquer', action: 'dupliquerPratiqueBibliotheque', param: pratique.id, title: 'Créer une copie' },
                { label: 'Exporter pour partager', action: 'partageExport.exporterPourPartager', param: 'pratique', param2: pratique.id, title: 'Générer un fichier .luciole signé à transmettre (#329)' },
                // Legacy JSON — retrait prévu à la convergence des formats (P8 #329)
                { label: 'Exporter (JSON)', action: 'partagerPratiqueMateriel', param: pratique.id, title: 'Exporter en JSON (ancien format)' },
                { separateur: true },
                { label: 'Retirer de ce trimestre', action: 'retirerPratiqueDeBibliothequeMateriel', param: pratique.id, classe: 'btn-supprimer', title: 'La pratique quitte le menu de l\'écran ; ses données sont conservées' },
                { label: 'Supprimer définitivement', action: 'supprimerPratiqueDefinitivement', param: pratique.id, classe: 'btn-supprimer', title: 'Supprimer définitivement' }
            ]
        };
        if (toutesBibliotheque.some(ex => BibliothequeUI.lieeAExemplaire(pratique, ex))) {
            rangee.etat = 'Aussi dans ta bibliothèque';
        } else {
            rangee.passage = { label: 'Garder dans ma bibliothèque', action: 'garderPratiqueDansBibliotheque', param: pratique.id, sens: 'versBibliotheque' };
        }
        return rangee;
    });

    // Colonne « Dans ta bibliothèque », gabarits compris (leur marque « Gabarit » part, comme les badges
    // de type). « Déjà dans ce trimestre » par la même relation.
    const rangeesBibliotheque = pratiquesDisponibles.map(pratique => {
        const dejaPresent = pratiquesDansBibliotheque.some(p => BibliothequeUI.lieeAExemplaire(p, pratique));
        const repCourant = repParPratique[pratique.id] || null;
        // Lot modele-fourni-non-supprimable — un modèle fourni, intact, n'offre pas « Supprimer » : le geste n'aurait aucun
        // effet visible (le modèle reprend sa place à la lecture). Sa ligne dit d'où il vient, à la place de son auteur.
        // Renommer depuis la bibliothèque (28 nov. 2026) : il n'offre pas « Renommer » non plus (décision de Grégoire).
        const fourniIntact = estFourniIntact(pratique);
        const menu = [];
        if (!fourniIntact && !estDeDemoPourRenommer(pratique)) {
            menu.push(ligneMenuRenommer(pratique.id, 'bibliotheque'));
            if (repsPratiques.some(r => r.id !== repCourant) || repCourant) menu.push({ separateur: true });
        }
        repsPratiques.forEach(r => {
            if (r.id !== repCourant) {
                menu.push({ label: 'Classer dans : ' + r.nom, action: 'BibliothequeUI.repertoires.classer', param: 'pratiques', param2: pratique.id, param3: r.id, title: 'Ranger dans ce dossier' });
            }
        });
        if (repCourant) {
            menu.push({ label: 'Retirer du dossier', action: 'BibliothequeUI.repertoires.retirer', param: 'pratiques', param2: pratique.id, title: 'Sortir du dossier (repasse en non classées)' });
        }
        if (!fourniIntact) {
            if (menu.length) menu.push({ separateur: true });
            const versLeModele = !!modeleDOrigineDeLaCopieModifiee(pratique);
            menu.push({ label: versLeModele ? MOTS_REVENIR_AU_MODELE.libelle : 'Supprimer de ma bibliothèque', action: 'supprimerPratiqueDeBibliothequePartagee', param: pratique.id, classe: 'btn-supprimer', title: versLeModele ? MOTS_REVENIR_AU_MODELE.survol : 'Supprimer de la bibliothèque' });
        }

        const rangee = {
            id: pratique.id,
            nom: BibliothequeUI.formaterTitre(pratique.nom || 'Sans titre'),
            ligne: fourniIntact ? lignePratiqueFournie(pratique) : lignePratiqueBibliotheque(pratique, auteurActif),
            afficherId: idsNommes.has(pratique.id),
            dossier: repCourant,
            apercu: apercuPratiqueBibliotheque(pratique, catalogues),
            dejaPresent: dejaPresent,
            menu: menu
        };
        if (dejaPresent) {
            rangee.etat = 'Déjà dans ce trimestre';
        } else {
            rangee.passage = { label: 'Utiliser dans ce trimestre', action: 'ajouterPratiqueALaSelection', param: pratique.id, sens: 'versTrimestre' };
        }
        return rangee;
    });

    return {
        rangeesTrimestre,
        rangeesBibliotheque,
        doublonsDetectes,
        pratiquesDansBibliotheque,
        repsPratiques,
        nbMaquettes,
        trimestresAvecPratiques: (typeof listerTrimestresAvecPratiques === 'function') ? listerTrimestresAvecPratiques() : []
    };
}

/**
 * #326 — la note des maquettes, au-dessus des colonnes : elles ne s'affichent dans aucune des deux,
 * et l'utilisateur les cherche ici. Mêmes mots, même geste qu'avant ; des classes, aucun style en
 * ligne. #345 — masquée tant que COMPARATEUR_VISIBLE est false (lien vers une page masquée).
 */
function noteMaquettesBibliotheque(nbMaquettes) {
    const comparateurVisible = (typeof COMPARATEUR_VISIBLE === 'undefined' || COMPARATEUR_VISIBLE);
    if (!(nbMaquettes > 0 && comparateurVisible)) return '';
    const motMaquette = nbMaquettes > 1 ? 'maquettes' : 'maquette';
    return '<div class="biblio2-note">' +
        '<p>Tu as <strong>' + nbMaquettes + ' ' + motMaquette + '</strong> d\'exploration. ' +
            'Les maquettes ne s\'affichent pas ici : elles vivent dans <strong>Labo › Comparaison des pratiques</strong>, ' +
            'où tu peux les comparer, les adopter ou les jeter.</p>' +
        '<button type="button" class="btn btn-secondaire" data-action="ouvrirExplorationMaquettes">Gérer mes maquettes</button>' +
    '</div>';
}

/**
 * Affiche la bibliothèque des pratiques de notation. #1156 : en deux colonnes. L'encadré « Pour
 * éditer une pratique, transfère-la d'abord dans ta sélection… » est parti : les deux colonnes le
 * disent (plan du 24 oct., lot 3).
 */
async function afficherBibliothequePratiques() {
    // #327 — la biblio « pratiques » auprès du moteur des dossiers (idempotent) : ses gestes
    // (créer, renommer, classer…) redessinent la fenêtre par ce rappel. #1156 : plus de « select »
    // de dossier par cartes (`renderLigneDossierSelect`), donc plus de `labelItem`.
    BibliothequeUI.repertoires.enregistrer('pratiques', {
        rafraichir: afficherBibliothequePratiques
    });

    const data = await preparerDonneesBibliothequePratiques();

    // #293 — « Masquer ce qui est déjà dans ce trimestre » (même préférence qu'avant).
    const rangeesBibliotheque = BibliothequeUI.filtrerParDejaPresent(data.rangeesBibliotheque);
    const toutesMasquees = data.rangeesBibliotheque.length > 0 && rangeesBibliotheque.length === 0;

    BibliothequeUI.creerFenetreDeuxColonnes({
        modalId: 'modalBibliothequePratiques',
        titre: 'Bibliothèque de pratiques de notation',
        aide: 'bibliotheque-fonctionnement',
        menuFichiers: [
            { label: 'Importer des pratiques', action: 'ouvrirFilePickerImportPratiques' },
            { label: 'Importer le partage d\'une ou d\'un collègue', action: 'partageImport.ouvrirSelecteurFichier' },
            { separateur: true },
            { label: 'Exporter les pratiques de ce trimestre', action: 'exporterPratiquesUtilisateur' },
            { note: 'Fichiers .json et .luciole' }
        ],
        champsFichier: [{ id: 'fichier-import-pratiques-modal', accept: '.json', onChange: 'importerPratiquesUtilisateur' }],
        avantColonnes: noteMaquettesBibliotheque(data.nbMaquettes) +
            BibliothequeUI.renderAvertissementDoublons(data.doublonsDetectes, {
                famille: 'pratiques',
                itemsSelection: data.pratiquesDansBibliotheque,
                mots: { selection: 'Dans ce trimestre', bibliotheque: 'Dans ta bibliothèque', retirer: 'Retirer de ce trimestre (données conservées)' },
                actions: {
                    retirer: 'retirerPratiqueDeBibliothequeMateriel',
                    supprimer: 'supprimerPratiqueDefinitivement',
                    supprimerPartagee: 'supprimerPratiqueDeBibliothequePartagee'
                }
            }),
        trimestre: {
            titre: 'Dans ce trimestre',
            phrase: 'Les pratiques que le menu de l\'écran te propose pendant ce trimestre. Ce que tu y modifies ne change pas l\'exemplaire de ta bibliothèque.',
            idListe: 'listePratiquesDansBibliotheque',
            rangees: data.rangeesTrimestre,
            vide: 'Aucune pratique dans ce trimestre. Prends-en une dans ta bibliothèque, ou crée-la avec « + Nouvelle pratique ».',
            // Brique C namespacing — pas 5, modèle COPIE. DIVERGENCE vs grilles : pratiquesConfigurables
            // est NAMESPACÉE par trimestre, donc listerTrimestresAvecPratiques() liste TOUS les trimestres
            // ≠ actif ayant des pratiques. Destination = trimestre ACTIF (`copierPratiqueDepuisTrimestre`) :
            // la ligne reste au pied de « Dans ce trimestre ». Garde D-C7 (cible jamais archivée) incluse.
            importAutreTrimestre: {
                titre: 'Importer depuis un autre trimestre',
                selectId: 'selectTrimestreImportPratiques',
                apercuId: 'previewPratiquesTrimestre',
                options: data.trimestresAvecPratiques.map(t => ({ value: t.id, label: `${t.nom} (${t.nombre} pratique${t.nombre > 1 ? 's' : ''})` })),
                actionVoir: 'afficherPratiquesTrimestreModal',
                libelleVoir: 'Voir les pratiques',
                actionTout: 'importerToutPratiquesTrimestreModal',
                tooltipTout: 'import-trimestre-tout-pratiques',
                aide: 'import-autre-trimestre'
            }
        },
        bibliotheque: {
            titre: 'Dans ta bibliothèque',
            // Sans « C'est d'ici que tu peux les partager. » : même raison qu'aux lots 1 et 2.
            phrase: 'Les pratiques que tu gardes pour tous tes trimestres.',
            idListe: 'listePratiquesDisponibles',
            compte: data.rangeesBibliotheque.length,
            rangees: rangeesBibliotheque,
            vide: toutesMasquees
                ? 'Toutes les pratiques de ta bibliothèque sont déjà dans ce trimestre.'
                : 'Ta bibliothèque est vide.',
            videFiltre: 'Aucune pratique dans ce dossier.',
            dossiers: {
                biblio: 'pratiques',
                reps: data.repsPratiques.map(r => ({ id: r.id, nom: r.nom })),
                refreshFn: 'afficherBibliothequePratiques',
                masquerLibelle: 'Masquer ce qui est déjà dans ce trimestre',
                labelPluriel: 'pratiques'
            },
            partages: window.partageSection ? partageSection.rangeesDeuxColonnes('pratique') : null
        }
    });
}

/**
 * Ferme le modal de bibliothèque
 */
function fermerModalBibliothequePratiques() {
    BibliothequeUI.fermerModal('modalBibliothequePratiques');
}

/* ===================================================================
   IMPORT INTER-TRIMESTRE DE PRATIQUES (Brique C namespacing — pas 5)
   Modèle COPIE : une pratique d'un trimestre source est DUPLIQUÉE dans le
   trimestre actif (id neuf + trace inspireDe), la source n'est JAMAIS mutée.
   DIVERGENCE vs grilles (pas 4) : pratiquesConfigurables ∈ CLES_NAMESPACEES →
   cleSource('pratiquesConfigurables', srcId) rend TOUJOURS <srcId>_pratiquesConfigurables
   (jamais la clé globale nue), donc TOUS les trimestres ≠ actif sont des sources
   (pas seulement les archivés). Cadrage C/D §2.5.
   Dépendances (option A, décision Grégoire 26 juin) : echelleId/grilleId de la
   pratique importée NE sont PAS remappés ; s'ils ne résolvent pas dans le
   trimestre actif, on AVERTIT (re-sélection manuelle), pas de copie transitive.
   =================================================================== */

/**
 * Liste les trimestres ≠ actif qui possèdent des pratiques configurées.
 * pratiquesConfigurables étant namespacée, cleSource rend toujours la clé propre du
 * trimestre source — il n'y a donc PAS de filtre « copie propre » comme pour les grilles.
 * Garde D-C7 : la cible d'un import n'est jamais un trimestre archivé (consultation =
 * lecture seule, cohérence avec la garde anti-écriture en archive de la Brique B).
 * @returns {Array<{id:string, nom:string, nombre:number}>}
 */
function listerTrimestresAvecPratiques() {
    if (typeof obtenirTrimestres !== 'function' || typeof cleSource !== 'function') return [];
    if (window.estTrimestreArchive && window.estTrimestreArchive()) return [];
    const actif = (typeof obtenirTrimestreId === 'function') ? obtenirTrimestreId() : (window.trimestreActif || '');
    const resultat = [];
    (obtenirTrimestres() || []).forEach(t => {
        if (!t || !t.id || t.id === actif) return;
        const pratiques = (db.getSync(cleSource('pratiquesConfigurables', t.id), []) || [])
            .filter(p => p && p.dansBibliotheque !== false);
        if (pratiques.length > 0) {
            resultat.push({ id: t.id, nom: t.nom || t.id, nombre: pratiques.length });
        }
    });
    resultat.sort((a, b) => String(b.id).localeCompare(String(a.id)));
    return resultat;
}

/**
 * Vérifie si les dépendances (échelle, grille de rétroaction DEN) d'une pratique
 * EXISTENT dans le trimestre actif. Lecture du catalogue actif par la clé GLOBALE NUE
 * ('echellesTemplates'/'grillesTemplates'), comme les dropdowns de l'éditeur de pratique
 * (chargerDropdownEchellesMat / chargerDropdownGrillesMat) — PAS cle(), qui ne préfixe
 * ces collections globales que hors de notre cas (actif archivé).
 * @param {Object} pratique
 * @returns {Array<string>} libellés des dépendances absentes (vide si tout résout)
 */
function verifierDependancesPratique(pratique) {
    const manquantes = [];
    const conf = (pratique && pratique.configuration) ? pratique.configuration : {};
    // « Existe » doit signifier « RE-SÉLECTIONNABLE » : les dropdowns de l'éditeur
    // (chargerDropdownEchellesMat / chargerDropdownGrillesMat) n'offrent que les
    // items dansBibliotheque !== false. On filtre pareil pour que l'avertissement
    // (option A) ne rate pas le cas « présente mais retirée de la barre latérale ».
    if (conf.echelleId) {
        const echelles = (db.getSync(cle('echellesTemplates'), []) || []).filter(e => e && e.dansBibliotheque !== false);
        if (!echelles.some(e => e.id === conf.echelleId)) manquantes.push('échelle');
    }
    if (conf.grilleId) {
        const grilles = (db.getSync(cle('grillesTemplates'), []) || []).filter(g => g && g.dansBibliotheque !== false);
        if (!grilles.some(g => g.id === conf.grilleId)) manquantes.push('grille de rétroaction');
    }
    // Lot pratique-std-voyage : une pratique « Par standards » arrivée sans ses cibles le dit aussi.
    if (conf.type === 'cibles' && window.EnsemblesCibles && !window.EnsemblesCibles.lireParId(conf.ensembleCiblesId)) manquantes.push('cibles');
    return manquantes;
}

/**
 * Copie une pratique d'un trimestre source vers le trimestre ACTIF.
 * La trace de provenance (inspireDe / inspireDeTrimestre) est posée sur une COPIE —
 * la pratique source en mémoire et en stockage n'est jamais mutée. Id neuf, métadonnées
 * de partage retirées (comme dupliquerPratiqueBibliotheque). echelleId/grilleId NON
 * remappés (option A) ; les dépendances manquantes sont retournées pour avertissement.
 * @param {Object} pratiqueSource - pratique telle que lue dans le trimestre source
 * @param {string} srcId - id du trimestre source (ex. 'a2025')
 * @returns {{pratique:Object, depsManquantes:Array<string>}}
 */
function copierPratiqueDepuisTrimestre(pratiqueSource, srcId) {
    // Copie PROFONDE : aucune référence partagée avec la source (sous-objets
    // configuration / jetons / objectifs). Garantit STRUCTURELLEMENT l'invariant
    // §5.5 « source immuable » — pas seulement par la sérialisation de la
    // persistance. Une pratique est full-JSON (issue de localStorage) → round-trip
    // sans perte. Verrouillé par un break-test d'indépendance dans la sentinelle.
    const nouvellePratique = JSON.parse(JSON.stringify(pratiqueSource));
    nouvellePratique.id = genererIdUnique('pratique_');
    nouvellePratique.nom = `${pratiqueSource.nom || 'Pratique'} (importée)`;
    nouvellePratique.auteur = BibliothequeUI.obtenirAuteurActif();
    nouvellePratique.isDemo = false;
    // Trace de provenance : objet inspireDe structuré (schéma CC transversal lu par
    // formaterInspireDe / cc-license) + trimestre source (ajout Brique C). NB : une
    // STRING brute afficherait « Inspiré de Inconnu par Inconnu » sur la carte.
    nouvellePratique.inspireDe = BibliothequeUI.forgerInspireDe(pratiqueSource);
    nouvellePratique.inspireDeTrimestre = srcId;
    nouvellePratique.dansBibliotheque = true;
    nouvellePratique.dateCreation = new Date().toISOString();
    delete nouvellePratique.metadata_cc;
    delete nouvellePratique.auteurOriginal;
    delete nouvellePratique.idOriginal;   // #586 : la copie ne répond pas à l'identifiant de sa source
    delete nouvellePratique.estGabarit;

    const configurations = db.getSync(cle('pratiquesConfigurables'), null) || [];
    configurations.push(nouvellePratique);
    db.setSync(cle('pratiquesConfigurables'), configurations);
    if (window.annoncerEcritureUsager) window.annoncerEcritureUsager(cle('pratiquesConfigurables'));   // lot F : geste hors témoin (copierPratiqueDepuisTrimestre)

    return { pratique: nouvellePratique, depsManquantes: verifierDependancesPratique(nouvellePratique) };
}

/**
 * Lot pratique-std-voyage (21 nov. 2026) — l'import d'un trimestre à l'autre, AVEC ce que la pratique désigne. Une
 * pratique « Par standards » emporte une copie de son ensemble de cibles et de son échelle, lus dans le trimestre
 * SOURCE (jamais écrit), et les dépose dans le trimestre actif AVANT d'y être copiée ; la copie nomme l'ensemble recréé.
 * Les autres familles passent telles quelles à `copierPratiqueDepuisTrimestre`, qui reste synchrone et inchangée.
 * @returns {Promise<{pratique:Object, depsManquantes:Array<string>}|null>} null : le dépôt a échoué, rien n'est copié
 */
async function importerPratiqueDepuisTrimestre(pratiqueSource, srcId) {
    const EC = window.EnsemblesCibles;
    const prete = EC ? await EC.deposer(EC.emporter(pratiqueSource, srcId), { geste: 'Importer depuis un autre trimestre' }) : pratiqueSource;
    if (!prete) return null;
    return copierPratiqueDepuisTrimestre(prete, srcId);
}

/**
 * Bouton « Voir les pratiques » : affiche, sous le sélecteur, la liste des pratiques du
 * trimestre choisi avec un bouton « Importer » par ligne.
 */
function afficherPratiquesTrimestreModal() {
    const select = document.getElementById('selectTrimestreImportPratiques');
    const preview = document.getElementById('previewPratiquesTrimestre');
    if (!select || !preview) return;

    const srcId = select.value;
    if (!srcId) { preview.classList.add('u-hide'); return; }

    const pratiques = (db.getSync(cleSource('pratiquesConfigurables', srcId), []) || [])
        .filter(p => p && p.dansBibliotheque !== false);
    if (pratiques.length === 0) {
        preview.innerHTML = '<p class="biblio2-phrase">Aucune pratique trouvée.</p>';
        preview.classList.remove('u-hide');
        return;
    }

    // #1156 — l'aperçu vit dans la fenêtre en deux colonnes : des classes, aucun style en ligne.
    let html = '<ul class="biblio2-import-liste">';
    pratiques.forEach(pratique => {
        const desc = pratique.description ? `<p class="biblio2-rangee-meta">${echapperHtml(pratique.description)}</p>` : '';
        html += `
            <li class="biblio2-import-rangee">
                <div>
                    <strong>${echapperHtml(pratique.nom || 'Sans titre')}</strong>${desc}
                </div>
                <button type="button" data-action="importerUnePratiqueTrimestre" data-param="${echapperAttribut(srcId)}" data-param2="${echapperAttribut(pratique.id)}" class="btn btn-secondaire">
                    Importer
                </button>
            </li>
        `;
    });
    html += '</ul>';

    preview.innerHTML = html;
    preview.classList.remove('u-hide');
}

/**
 * Bouton « Importer » d'une ligne d'aperçu : copie une seule pratique du trimestre source.
 * @param {string} srcId - id du trimestre source
 * @param {string} pratiqueId - id de la pratique dans le trimestre source
 */
/** État de la section d'import, à reposer après reconstruction du modal. */
function etatImportPratiques() {
    return BibliothequeUI.capturerImportTrimestre({
        modalId: 'modalBibliothequePratiques',
        selects: ['selectTrimestreImportPratiques'],
        apercu: 'previewPratiquesTrimestre'
    });
}

async function importerUnePratiqueTrimestre(srcId, pratiqueId) {
    if (window.estTrimestreArchive && window.estTrimestreArchive()) {
        alert('Import impossible : le trimestre actif est clos (consultation). Active un trimestre courant pour importer des pratiques.');
        return;
    }
    const pratiques = (db.getSync(cleSource('pratiquesConfigurables', srcId), []) || [])
        .filter(p => p && p.dansBibliotheque !== false);
    const pratique = pratiques.find(p => p.id === pratiqueId);
    if (!pratique) { alert('Pratique introuvable.'); return; }

    // L'import reconstruit le modal : sans capture/restauration, le trimestre
    // choisi, l'aperçu déplié et le défilement disparaissent avec l'ancien DOM.
    const etatSection = etatImportPratiques();

    const res = await importerPratiqueDepuisTrimestre(pratique, srcId);
    if (!res) return;   // le témoin a dit pourquoi ; rien n'a été copié

    fermerModalBibliothequePratiques();
    await afficherListePratiquesMateriel();
    await afficherBibliothequePratiques();
    await BibliothequeUI.restaurerImportTrimestre(etatSection, afficherPratiquesTrimestreModal);

    const details = res.depsManquantes.length > 0
        ? `À re-sélectionner à l'édition (absent de ce trimestre) : ${res.depsManquantes.join(', ')}.`
        : '';
    notifications.succes(`« ${pratique.nom || 'Pratique'} » importée dans ce trimestre.`, details);
}

/**
 * Bouton « Tout importer » : copie toutes les pratiques du trimestre sélectionné dans
 * le trimestre actif.
 */
async function importerToutPratiquesTrimestreModal() {
    if (window.estTrimestreArchive && window.estTrimestreArchive()) {
        alert('Import impossible : le trimestre actif est clos (consultation). Active un trimestre courant pour importer des pratiques.');
        return;
    }
    const select = document.getElementById('selectTrimestreImportPratiques');
    if (!select || !select.value) { alert('Sélectionne d\'abord un trimestre.'); return; }

    const srcId = select.value;
    const trimestres = (typeof obtenirTrimestres === 'function') ? (obtenirTrimestres() || []) : [];
    const trimSrc = trimestres.find(t => t && t.id === srcId);
    const nomTrim = (trimSrc && trimSrc.nom) ? trimSrc.nom : srcId;

    const pratiques = (db.getSync(cleSource('pratiquesConfigurables', srcId), []) || [])
        .filter(p => p && p.dansBibliotheque !== false);
    if (pratiques.length === 0) { alert('Aucune pratique à importer dans ce trimestre.'); return; }

    const confirmation = confirm(
        `Veux-tu importer les ${pratiques.length} pratique(s) de ${nomTrim} dans ce trimestre ?\n\n` +
        'Chaque pratique est COPIÉE (l\'original du trimestre source reste intact).'
    );
    if (!confirmation) return;

    // L'import reconstruit le modal : sans capture/restauration, le trimestre
    // choisi, l'aperçu déplié et le défilement disparaissent avec l'ancien DOM.
    const etatSection = etatImportPratiques();

    let nb = 0;
    const depsGlobales = new Set();
    for (const pratique of pratiques) {
        const res = await importerPratiqueDepuisTrimestre(pratique, srcId);
        if (!res) continue;   // le témoin a dit pourquoi ; cette pratique n'est pas copiée
        nb++;
        res.depsManquantes.forEach(d => depsGlobales.add(d));
    }

    fermerModalBibliothequePratiques();
    await afficherListePratiquesMateriel();
    await afficherBibliothequePratiques();
    await BibliothequeUI.restaurerImportTrimestre(etatSection, afficherPratiquesTrimestreModal);

    let details = `${nb} pratique(s) copiée(s).`;
    if (depsGlobales.size > 0) {
        details += ` Certaines référencent des éléments absents de ce trimestre (${[...depsGlobales].join(', ')}) — à re-sélectionner à l'édition.`;
    }
    notifications.succes('Import terminé', details);
}

/**
 * Ferme la bibliothèque puis ouvre le Labo → Comparateur, où vivent les maquettes
 * d'exploration (comparer / adopter / jeter). Routé par le dispatcher data-action
 * depuis la bannière de découvrabilité (#326). CSP-safe, aucun handler inline.
 */
function ouvrirExplorationMaquettes() {
    fermerModalBibliothequePratiques();
    if (typeof naviguerVers === 'function') {
        naviguerVers('labo', 'comparateur');
    }
}

/* ===============================
   GESTION DES PRATIQUES (AJOUT/RETRAIT)
   =============================== */

/**
 * Ajoute une pratique de la bibliothèque à la sélection de l'utilisateur
 */
async function ajouterPratiqueALaSelection(pratiqueId) {

    // Obtenir la configuration depuis la bibliothèque
    let configSource = null;
    if (typeof obtenirConfigurationPratiqueParId === 'function') {
        configSource = await obtenirConfigurationPratiqueParId(pratiqueId);
    }

    if (!configSource) {
        console.error('[pratiques-gestion] Configuration introuvable:', pratiqueId);
        return;
    }

    // #898 — un modèle Standards sans échelle DEMANDE l'échelle avant de rejoindre la
    // sélection. La question porte sur ce qui sera réellement écrit : la pratique déjà
    // en base si elle avait été retirée, sinon le modèle de la bibliothèque. Déjà dans
    // la sélection : pas de question, le verdict « déjà » répond plus bas. Question
    // fermée sans choix : rien n'est écrit, la bibliothèque reste ouverte.
    const enBase = (db.getSync(cle('pratiquesConfigurables'), null) || []).find(p => p.id === pratiqueId);
    let echelleAdoption = null;
    if (!enBase || enBase.dansBibliotheque === false) {
        const reponseEchelle = await demanderEchelleAdoption(enBase || configSource);
        if (!reponseEchelle.adopter) return;
        echelleAdoption = reponseEchelle.echelleId;
    }

    // Lot pratique-std-voyage (21 nov. 2026) — un exemplaire « Par standards » DÉPOSE ses cibles et son échelle dans ce
    // trimestre AVANT d'y entrer (`EnsemblesCibles.deposer`) : la pratique écrite nomme l'ensemble recréé. Seulement pour
    // une entrée neuve que la garde d'identité laissera passer (lue ici une première fois, rejugée dans la file) : une
    // pratique déjà en base garde l'ensemble qu'elle nomme. Les autres familles : `configSource`, tel quel.
    // (Une pratique supprimée définitivement puis reprise ici reçoit un ensemble NEUF : l'ancien et ses niveaux inscrits
    // restent dans le trimestre, intacts, sans pratique qui les nomme. Rien n'est effacé ; c'est voulu.)
    const EC = window.EnsemblesCibles;
    if (EC && EC.aEmporte(configSource) && !enBase
        && ajouterAvecGardeIdentite(db.getSync(cle('pratiquesConfigurables'), null) || [], configSource).ajoute) {
        configSource = await EC.deposer(configSource, { geste: 'Utiliser dans ce trimestre' });
        if (!configSource) return;   // le témoin a dit pourquoi ; rien n'est ajouté
    }

    // #522 — la recherche, la garde d'identité et l'écriture tiennent dans la
    // file : entre une lecture et une écriture séparées, un second ajout lancé
    // depuis le même modal passerait la garde sur un instantané périmé.
    // ⚠ Le mutateur ne notifie pas : il rend un verdict, et l'appelant parle.
    let verdict = null;
    let nomEnPlace = null;
    const ecritLotF = await db.modifier(cle('pratiquesConfigurables'), (lues) => {
        const configurations = lues || [];

        // Vérifier si déjà présente
        const existante = configurations.find(p => p.id === pratiqueId);

        if (existante) {
            // La pratique existe - vérifier si elle est dans la sélection
            if (existante.dansBibliotheque !== false) {
                verdict = 'deja';
                return undefined;
            }

            // La pratique existe mais a été retirée - la réactiver
            if (modeleDemandeEchelle(existante)) poserEchelleAdoption(existante, echelleAdoption);
            existante.dansBibliotheque = true;
            existante.dateAjout = new Date().toISOString();
            verdict = 'ajoutee';
            return configurations;
        }

        // Ajouter avec le flag dansBibliotheque
        // #1298 (19 nov. 2026) — copie PROFONDE : l'étalement partageait `calcul_note`,
        // `configuration` et `config` avec la bibliothèque (ou avec le modèle prédéfini, une
        // constante en mémoire) quand `db` sert les clés par son cache mémoire (mesuré).
        const nouvelleConfig = poserEchelleAdoption({
            ...JSON.parse(JSON.stringify(configSource)),
            dansBibliotheque: true,
            dateAjout: new Date().toISOString()
        }, echelleAdoption);

        // #476 — garde d'identité au point d'écriture. La recherche ci-dessus
        // ne teste que `p.id === pratiqueId` : une pratique importée d'un autre
        // trimestre porte son ascendance dans `inspireDe.sourceId` sous un id
        // neuf, et s'ajoutait donc une seconde fois sans que rien ne le dise.
        const gardePratique = ajouterAvecGardeIdentite(configurations, nouvelleConfig);
        if (!gardePratique.ajoute) {
            verdict = 'conflit';
            nomEnPlace = (gardePratique.conflit || {}).nom || null;
            return undefined;
        }
        verdict = 'ajoutee';
        // security-ok: `configSource` vient de la bibliothèque, où toute entrée
        // passe déjà par assainirObjet (pratiques-bibliotheque.js, B-β). La garde
        // ne fait que refuser un doublon ; elle n'introduit aucune donnée neuve.
        return gardePratique.liste;
    }, []);
    if (ecritLotF !== undefined && window.annoncerEcritureUsager) window.annoncerEcritureUsager(cle('pratiquesConfigurables'));   // lot F : geste hors témoin (ajouterPratiqueALaSelection)

    if (verdict === 'deja') {
        notifications.info('Cette pratique est déjà dans ce trimestre.');
        return;
    }
    if (verdict === 'conflit') {
        notifications.info(
            `« ${nomEnPlace || 'Cette pratique'} » est déjà dans ce trimestre.`,
            'Pour en avoir un second exemplaire, utilise « Dupliquer ».');
        return;
    }

    // ⚠ Relecture-vérification : la garde d'écriture de db.js (#340) peut
    // refuser une écriture en silence — le succès et le refus se ressemblent
    // depuis l'appelant. On relit avant d'annoncer quoi que ce soit.
    const verifPratiques = await db.get(cle('pratiquesConfigurables'), null) || [];

    // Rafraîchir la sidebar, puis la fenêtre. #1156 : la fenêtre se redessine, à la même position de
    // défilement, comme après un passage dans les quatre autres (consigne du lot 1, § 1.7) ; avant, elle
    // se fermait.
    await afficherListePratiquesMateriel();
    fermerModalBibliothequePratiques();
    await afficherBibliothequePratiques();

    if (!verifPratiques.some(p => p.id === pratiqueId && p.dansBibliotheque !== false)) {
        console.error('[pratiques-gestion] Écriture non confirmée —', pratiqueId,
            'absente de la sélection après db.modifier.');
        notifications.erreur(
            `« ${configSource.nom || 'Cette pratique'} » n'a PAS pu être ajoutée.`,
            'L\'enregistrement a été refusé. Ouvre la console pour la raison.');
        return;
    }

    notifications.succes(`Pratique "${configSource.nom}" ajoutée`);
    direArriveeSansCibles(verifPratiques.find(p => p.id === pratiqueId));
}

/**
 * #1164 (lot pratique-std-voyage, 21 nov. 2026) — « Garder dans ma bibliothèque → » : une pratique du trimestre entre
 * dans la bibliothèque, par l'écriture qui existait sans appelant (`importerPratiquesDansBibliotheque`). Toutes les
 * familles ; une pratique « Par standards » emporte une copie de ses cibles et de son échelle (`EnsemblesCibles.emporter`).
 * Rien n'est retiré ni réécrit dans le trimestre : la pratique, son ensemble, ses inscriptions restent où ils sont.
 * @param {string} pratiqueId - la pratique du trimestre
 */
async function garderPratiqueDansBibliotheque(pratiqueId) {
    try {
        const pratique = (db.getSync(cle('pratiquesConfigurables'), null) || []).find(p => p.id === pratiqueId);
        if (!pratique) {
            alert('Pratique introuvable');
            return;
        }
        const resultat = await copierPratiqueDansBibliothequeMat(pratique);

        fermerModalBibliothequePratiques();
        await afficherBibliothequePratiques();

        if (resultat.ajoutees > 0) {
            notifications.succes('Pratique ajoutée à la bibliothèque !');
        } else {
            notifications.info('Cette pratique était déjà dans la bibliothèque.');
        }
    } catch (error) {
        console.error('Erreur lors de l\'ajout à la bibliothèque:', error);
        alert('Erreur lors de l\'ajout de la pratique à la bibliothèque.');
    }
}

/**
 * L'écriture de « Garder dans ma bibliothèque → » (#1164), sans son écran : une pratique du trimestre entre dans la
 * bibliothèque, avec ses cibles et son échelle si elle est « Par standards ». Lue par ce geste et par « Retirer ».
 * @returns {Promise<{ajoutees: number, existantes: number}>}
 */
async function copierPratiqueDansBibliothequeMat(pratique) {
    const EC = window.EnsemblesCibles;
    return importerPratiquesDansBibliotheque([EC ? EC.emporter(pratique) : pratique], { sourceLocale: true });
}

// Validé par Grégoire le 6 déc. 2026, texte inchangé (fiches de la notation, point 2 ; mot du 4 déc.) — lu par l'enseignant·e après « Retirer de ce trimestre ».
// Texte d'avant : « Pratique retirée de ce trimestre ». Le geste nommé est celui de la colonne « Dans ta bibliothèque ».
const motRetireeDuTrimestreMat = (nom) => `La pratique « ${nom} » est retirée de ce trimestre. La pratique « ${nom} » reste dans ta bibliothèque : `
    + `le geste « Utiliser dans ce trimestre » ramène la pratique « ${nom} » dans ce trimestre.`;

/**
 * Retire une pratique de la sélection (mais pas de la bibliothèque globale).
 * FICHES DE LA NOTATION, POINT 2 (#1066, 4 déc. 2026) : une pratique qui n'existe que dans le trimestre (faite par
 * l'assistant, dupliquée, copiée d'un trimestre) n'a pas d'exemplaire dans la bibliothèque ; retirée, plus aucun écran
 * ne la montrait, alors que le geste promet « données conservées ». Elle est donc d'abord copiée dans la bibliothèque,
 * par l'écriture de « Garder dans ma bibliothèque → », puis retirée. Si la copie échoue, rien n'est retiré.
 * Source seulement : une pratique retirée ainsi avant ce jour reste telle quelle chez les gens.
 */
async function retirerPratiqueDeLaSelection(pratiqueId) {
    const visee = (db.getSync(cle('pratiquesConfigurables'), null) || []).find(p => p && p.id === pratiqueId);
    if (!visee) return;
    const exemplaires = typeof obtenirToutesLesPratiquesBibliotheque === 'function' ? (await obtenirToutesLesPratiquesBibliotheque() || []) : [];
    if (!exemplaires.some(ex => BibliothequeUI.lieeAExemplaire(visee, ex))) {
        try {
            await copierPratiqueDansBibliothequeMat(visee);
        } catch (error) {
            console.error('Erreur lors de la copie dans la bibliothèque avant le retrait :', error);
            alert('La pratique n\'a pas pu être copiée dans ta bibliothèque : elle n\'est pas retirée de ce trimestre.');
            return;
        }
    }

    // Marquer comme retirée (au lieu de supprimer complètement)
    let retiree = false;
    const ecritLotF = await db.modifier(cle('pratiquesConfigurables'), (lues) => {
        const configurations = lues || [];
        const index = configurations.findIndex(p => p.id === pratiqueId);
        if (index === -1) return undefined;

        configurations[index].dansBibliotheque = false;
        retiree = true;
        return configurations;
    }, []);
    if (ecritLotF !== undefined && window.annoncerEcritureUsager) window.annoncerEcritureUsager(cle('pratiquesConfigurables'));   // lot F : geste hors témoin (retirerPratiqueDeLaSelection)

    if (retiree) {
        // Rafraîchir la sidebar AVANT de réouvrir le modal
        await afficherListePratiquesMateriel();

        // Rafraîchir le modal
        fermerModalBibliothequePratiques();
        await afficherBibliothequePratiques();

        notifications.succes(motRetireeDuTrimestreMat(visee.nom || 'sans nom'));
    }
}

// Alias pour compatibilité - renommé avec suffixe Materiel
async function retirerPratiqueDeBibliothequeMateriel(pratiqueId) {
    await retirerPratiqueDeLaSelection(pratiqueId);
}

/**
 * Fiches de la notation, point 1 (#1057, 4 déc. 2026) : une pratique qu'un groupe-cours du trimestre emploie ne se
 * supprime pas. Le refus nomme les groupes et dit quoi faire (`refusSuppressionPratiqueEmployee`, au registre) ; il
 * passe AVANT la proposition du codex. Modèle : la grille employée (`supprimerGrilleAvecPorteDeSortie`, grilles.js).
 * @returns {boolean} vrai quand la suppression est refusée (le message est affiché)
 */
function refuserSuppressionSiEmployeeMat(pratique) {
    const refus = typeof window.refusSuppressionPratiqueEmployee === 'function' ? window.refusSuppressionPratiqueEmployee(pratique) : null;
    if (!refus) return false;
    alert(refus);
    return true;
}

/**
 * ✅ AJOUT (28 janvier 2026) : Supprimer définitivement une pratique (hard delete)
 * @param {string} pratiqueId - ID de la pratique à supprimer
 */
async function supprimerPratiqueDefinitivement(pratiqueId) {
    const configurations = await db.get(cle('pratiquesConfigurables'), null) || [];
    const pratique = configurations.find(p => p.id === pratiqueId);

    if (!pratique) return;

    if (refuserSuppressionSiEmployeeMat(pratique)) return;   // #1057 : avant le codex et avant la question

    // Confirmation
    // #1156 — ce chemin n'efface pas l'exemplaire de la bibliothèque (il n'écrit que
    // `pratiquesConfigurables`) ; la question le dit, quand la relation unique le lie à un exemplaire
    // (gabarit compris : il reste dans la bibliothèque). Ses deux chemins (⋮ de « Dans ce trimestre »,
    // bandeau des doublons) passent ici. Même `confirm` qu'avant.
    const biblio = typeof obtenirToutesLesPratiquesBibliotheque === 'function'
        ? (await obtenirToutesLesPratiquesBibliotheque() || []) : [];
    const phraseBibliotheque = biblio.some(ex => BibliothequeUI.lieeAExemplaire(pratique, ex))
        ? '\n\nSon exemplaire de ta bibliothèque reste.' : '';
    // #1007 : le codex proposé s'il n'est pas à jour, avant la question habituelle.
    if (typeof Codex !== 'undefined' && !(await Codex.proposerAvantSuppression('pratique'))) return;
    if (!confirm(`Supprimer définitivement la pratique «${pratique.nom}» ?\n\nCette action est irréversible.${phraseBibliotheque}`)) {
        return;
    }

    // Suppression définitive — le filtre s'applique à la collection FRAÎCHE,
    // pas à celle lue avant la question : la réponse peut se faire attendre.
    const ecritLotF = await db.modifier(cle('pratiquesConfigurables'), (lues) => {
        return (lues || []).filter(p => p.id !== pratiqueId);
    }, []);
    if (ecritLotF !== undefined && window.annoncerEcritureUsager) window.annoncerEcritureUsager(cle('pratiquesConfigurables'));   // lot F : geste hors témoin (supprimerPratiqueDefinitivement)

    // Rafraîchir UI
    fermerModalBibliothequePratiques();
    await afficherListePratiquesMateriel();
    await afficherBibliothequePratiques();

}

/**
 * Supprime définitivement une pratique de la Bibliothèque
 * (section 2 de la modale Bibliothèque). Refuse les gabarits prédéfinis
 * (seeds présents dans MODELES_PRATIQUES_PREDEFINIS) qui seraient recréés
 * au prochain chargement de toute façon.
 * @param {string} pratiqueId - ID de la pratique à supprimer
 */
async function supprimerPratiqueDeBibliothequePartagee(pratiqueId) {
    // Une pratique peut exister à deux endroits :
    //   - dans bibliothequePratiques IDB (copie utilisateur, supprimable)
    //   - dans MODELES_PRATIQUES_PREDEFINIS (seed code source, non supprimable depuis l'UI)
    // Si l'ID partage entre les deux et que la copie DIFFÈRE du seed, on autorise la suppression de
    // la copie IDB : le seed se réinjecte au prochain rafraîchissement via
    // obtenirToutesLesPratiquesBibliotheque. Depuis le lot (f), point 6 (4 déc. 2026), ce geste s'appelle alors
    // « Revenir au modèle d'origine » et sa question le dit ; le mécanisme n'a pas changé.
    const bibliotheque = await db.get('bibliothequePratiques') || [];
    const copie = bibliotheque.find(p => p.id === pratiqueId);

    // Lot modele-fourni-non-supprimable (22 nov. 2026) — une copie identique au modèle fourni est refusée comme le modèle
    // lui-même : la retirer ne changerait rien à l'écran. La fenêtre n'offre plus ce geste ; la fonction dit la même règle.
    // (Deux copies sous le même id — une collision — : seule la première est lue ici ; le bandeau des doublons la signale.)
    if (!copie || estFourniIntact(copie)) {
        // L'ID n'existe que dans le seed (ou sa copie est identique) — gabarit non supprimable
        if (typeof notifications !== 'undefined' && notifications.info) {
            notifications.info('Gabarit prédéfini', 'Ce gabarit est fourni par défaut avec l\'application et ne peut pas être supprimé. Il se réinjecte automatiquement au rafraîchissement.');
        } else {
            alert('Ce gabarit est fourni par défaut avec l\'application et ne peut pas être supprimé.');
        }
        return;
    }

    let items = [];
    if (typeof obtenirToutesLesPratiquesBibliotheque === 'function') {
        items = await obtenirToutesLesPratiquesBibliotheque();
    }
    const pratique = items.find(p => p.id === pratiqueId);
    const nom = (pratique && pratique.nom) || pratiqueId;
    // #1007 : le codex proposé s'il n'est pas à jour, avant la question habituelle.
    if (typeof Codex !== 'undefined' && !(await Codex.proposerAvantSuppression('pratiqueBibliotheque'))) return;
    // Lot (f), point 6 : pour la copie modifiée d'un modèle fourni, la question dit ce qui arrive (le mécanisme est le même).
    if (!confirm(questionSupprimerDeLaBibliothequeMat(copie, nom))) return;
    const ok = await retirerPratiqueDeLaBibliotheque(pratiqueId);
    if (!ok) {
        if (typeof notifications !== 'undefined' && notifications.erreur) {
            notifications.erreur('Suppression échouée', 'La pratique n\'a pas pu être supprimée de la bibliothèque.');
        } else {
            alert('Impossible de supprimer cette pratique.');
        }
        return;
    }
    fermerModalBibliothequePratiques();
    await afficherBibliothequePratiques();
}

/**
 * ✅ AJOUT (28 janvier 2026) : Dupliquer une pratique dans la bibliothèque
 * @param {string} pratiqueId - ID de la pratique à dupliquer
 * @returns {Promise<Object|undefined>} la copie créée (undefined si pratique introuvable)
 */
async function dupliquerPratiqueBibliotheque(pratiqueId) {
    // #476 volet 2 — séquence partagée. Les pratiques sont la seule famille à
    // lire/écrire en SYNCHRONE et à RENDRE la copie. La copie PROFONDE (aucune
    // référence partagée avec la source : configuration / jetons / objectifs) est
    // désormais celle de toutes les familles (#1298, 19 nov. 2026 : `cloneProfond` retiré).
    return await BibliothequeUI.dupliquerVersBibliotheque({
        id: pratiqueId,
        prefixeId: 'pratique_',
        modifierListe: (mutateur) => db.modifier(cle('pratiquesConfigurables'), mutateur, []), // security-ok: la liste écrite est la collection lue en stockage, augmentée d'une copie forgée localement — aucune source externe
        // ✅ D3 (arbitrage du 24 août) — `nommerCopie` remplace la concaténation
        // nue, qui empilait « X (copie) (copie) ».
        nommerLaCopie: (copie, source, liste) => { copie.nom = nommerCopie(source.nom, liste); },
        forgerProvenance: (source) => BibliothequeUI.forgerInspireDe(source),
        siIntrouvable: () => alert('Pratique introuvable'),
        retoucherCopie: (copie) => { delete copie.estGabarit; }, // ce n'est plus un gabarit
        rafraichirUI: async () => {
            fermerModalBibliothequePratiques();
            await afficherListePratiquesMateriel();
            await afficherBibliothequePratiques();
        }
    });
}

/* ===============================
   RENOMMER DEPUIS LA BIBLIOTHÈQUE (28 nov. 2026)
   =============================== */

/**
 * Les textes d'écran du geste « Renommer » (posés par Cowork le 28 nov. 2026 ; Grégoire peut les corriger avant la
 * mise en ligne). Les deux derniers (échecs d'écriture) sont de la session : le mandat demandait de le dire à l'écran
 * sans en donner les mots.
 */
const TEXTES_RENOMMER_PRATIQUE = Object.freeze({
    menu: 'Renommer',
    menuTitle: 'Changer le nom de cette pratique',
    titre: 'Renommer la pratique',
    champ: 'Nouveau nom',
    noteExemplaire: 'Son exemplaire de ta bibliothèque portera le même nom.',
    noteTrimestre: 'Elle est aussi dans ce trimestre : elle y portera le même nom.',
    noteFournie: 'Le modèle fourni avec l\'application garde son nom.',
    noteDejaPorte: 'Une autre pratique porte déjà ce nom. Tu peux le garder quand même.',
    refusVide: 'Donne un nom à la pratique.',
    annuler: 'Annuler',
    confirmer: 'Renommer',
    fait: 'Pratique renommée.',
    faitLesDeux: 'Pratique renommée, dans ce trimestre et dans ta bibliothèque.',
    noteBas: 'Tes autres trimestres gardent le nom qu\'elle y porte.',
    echec: 'La pratique n\'a pas pu être renommée.',
    echecJumelle: Object.freeze({
        exemplaire: 'Pratique renommée dans ce trimestre seulement. Son exemplaire de ta bibliothèque n\'a pas pu être renommé.',
        trimestre: 'Pratique renommée dans ta bibliothèque seulement. Dans ce trimestre, elle n\'a pas pu être renommée.'
    })
});

/**
 * Une pratique de la démo (`BibliothequeUI.estPratiqueDeDemo` : dans la démo seulement) est en lecture seule dans la
 * fiche ; elle ne se renomme pas ici non plus. Hors de la démo, toute pratique se renomme, celle d'un·e collègue comprise.
 */
function estDeDemoPourRenommer(pratique) {
    return typeof BibliothequeUI.estPratiqueDeDemo === 'function' && BibliothequeUI.estPratiqueDeDemo(pratique);
}

/** La ligne « Renommer » du menu ⋮ d'une rangée ; `cote` : 'trimestre' ou 'bibliotheque'. */
function ligneMenuRenommer(pratiqueId, cote) {
    return { label: TEXTES_RENOMMER_PRATIQUE.menu, action: 'renommerPratiqueDepuisBibliotheque', param: pratiqueId, param2: cote, title: TEXTES_RENOMMER_PRATIQUE.menuTitle };
}

/**
 * LE SEUL ÉCRIVAIN DU NOM d'une pratique du trimestre : la fiche (`mettreAJourNomPratiqueMat`) et le geste
 * « Renommer » de la bibliothèque passent par ici. Un trimestre clos refuse (le témoin le dit).
 * @returns {Promise<boolean>} true si le nom a été écrit
 */
async function ecrireNomPratiqueDuTrimestre(pratiqueId, nouveauNom) {
    let ecrit = false;
    const resultat = await modifierEtAnnoncer(cle('pratiquesConfigurables'), (lues) => {
        const configurations = lues || [];
        const index = configurations.findIndex(p => p.id === pratiqueId);
        if (index === -1) return undefined;

        // Le nom en entier : `nom`, et la seconde copie que le moteur lit avant lui quand elle existe (`config.nom`).
        poserNomDeLaPratique(configurations[index], nouveauNom);
        ecrit = true;
        return configurations;
    }, [], { geste: 'Modifier la pratique' });
    const fait = ecrit && resultat !== undefined;
    // L'instance de la pratique active est gardée en mémoire avec son nom : elle se reconstruit à la prochaine lecture.
    if (fait && window.invaliderCachePratique) window.invaliderCachePratique();
    return fait;
}

/** L'une des deux écritures du geste ; un échec rend `false` (le témoin ou la console l'ont déjà dit). */
async function ecrireNomSelonCote(cote, pratiqueId, nom) {
    try {
        return cote === 'trimestre'
            ? await ecrireNomPratiqueDuTrimestre(pratiqueId, nom)
            : await renommerExemplairePratique(pratiqueId, nom);
    } catch (e) {
        console.error('[pratiques-gestion] Renommer : écriture échouée', e);
        return false;
    }
}

/**
 * « Renommer » au menu ⋮ des deux colonnes de la bibliothèque des pratiques (demande de Grégoire, 28 nov. 2026).
 * Ce que le geste vise et écrit est décidé par deux fonctions pures (`cibleRenommagePratique`, `jugerNomPratique`,
 * pratiques-bibliotheque.js). Aucune écriture hors du trimestre ouvert et de la bibliothèque.
 * @param {string} pratiqueId
 * @param {string} cote - 'trimestre' ou 'bibliotheque' : la colonne d'où part le geste
 */
async function renommerPratiqueDepuisBibliotheque(pratiqueId, cote) {
    const T = TEXTES_RENOMMER_PRATIQUE;
    const trimestre = db.getSync(cle('pratiquesConfigurables'), null) || [];
    const bibliotheque = await obtenirToutesLesPratiquesBibliotheque() || [];
    const cible = cibleRenommagePratique({
        cote, id: pratiqueId, trimestre, bibliotheque,
        liee: BibliothequeUI.lieeAExemplaire, estDeDemo: estDeDemoPourRenommer
    });
    if (cible.refus) return;   // la fenêtre n'offre pas ce geste dans ces cas

    const autres = trimestre.concat(bibliotheque);
    const saisie = await demanderNouveauNomPratique(cible, autres);
    if (saisie === null) return;
    const plan = jugerNomPratique(saisie, cible, autres);
    if (plan.refus || !plan.ecrireRangee) return;   // nom inchangé : rien n'est écrit

    const coteJumelle = cible.cote === 'trimestre' ? 'bibliotheque' : 'trimestre';
    const rangeeEcrite = await ecrireNomSelonCote(cible.cote, cible.rangee.id, plan.nom);
    if (!rangeeEcrite) {
        notifications.erreur(T.echec);
        return;
    }
    const jumelleEcrite = plan.ecrireJumelle ? await ecrireNomSelonCote(coteJumelle, cible.jumelle.id, plan.nom) : false;

    reporterNomDansLaFiche(cible.cote === 'trimestre' ? cible.rangee.id : (jumelleEcrite ? cible.jumelle.id : null), plan.nom);
    fermerModalBibliothequePratiques();
    await afficherListePratiquesMateriel();
    await afficherBibliothequePratiques();

    if (plan.ecrireJumelle && !jumelleEcrite) notifications.erreur(T.echecJumelle[cible.typeJumelle]);
    else notifications.succes(jumelleEcrite ? T.faitLesDeux : T.fait);
}

/** La fenêtre de saisie du geste (patron `uiDialogues.demanderSaisie`) ; rend la saisie, ou null si annulé. */
function demanderNouveauNomPratique(cible, autres) {
    const T = TEXTES_RENOMMER_PRATIQUE;
    const noteDeLaJumelle = { exemplaire: T.noteExemplaire, trimestre: T.noteTrimestre, fournie: T.noteFournie }[cible.typeJumelle];
    return uiDialogues.demanderSaisie({
        titre: T.titre,
        message: T.champ,
        valeurInitiale: cible.rangee.nom || '',
        texteAnnuler: T.annuler,
        texteConfirmer: T.confirmer,
        notes: noteDeLaJumelle ? [noteDeLaJumelle] : [],
        noteSelonSaisie: (valeur) => {
            const p = jugerNomPratique(valeur, cible, autres);
            return (p.dejaPorte && !p.inchange) ? T.noteDejaPorte : '';
        },
        valider: (valeur) => (jugerNomPratique(valeur, cible, autres).refus === 'vide' ? T.refusVide : ''),
        noteBas: T.noteBas
    });
}

/**
 * La fiche : son titre et son champ, si la pratique renommée dans ce trimestre y est ouverte (un champ resté à
 * l'ancien nom le réécrirait au prochain passage).
 */
function reporterNomDansLaFiche(idDuTrimestre, nom) {
    if (!idDuTrimestre || idDuTrimestre !== pratiqueEnEditionMateriel) return;
    const titre = document.getElementById('mat-titre-pratique');
    if (titre) titre.textContent = nom;
    const champ = document.getElementById('mat-pratique-nom');
    if (champ) champ.value = nom;
}

/* ===============================
   ÉDITION DES PRATIQUES
   =============================== */

/**
 * Charge une pratique pour modification dans la zone principale
 * Utilise le formulaire HTML statique (IDs préfixés mat-)
 */
async function chargerPratiquePourModif(pratiqueId) {

    pratiqueEnEditionMateriel = pratiqueId;
    champToucheMat = null;   // fiche composée : aucun champ touché dans la fiche qui s'ouvre

    // Charger la configuration
    let pratique = null;

    // 🆕 FIX v3 (20 jan 2026) : localStorage comme source principale
    const configurations = db.getSync(cle('pratiquesConfigurables'), null) || [];
    pratique = configurations.find(p => p.id === pratiqueId);

    // Si pas trouvée, chercher dans la bibliothèque globale
    if (!pratique && typeof obtenirConfigurationPratiqueParId === 'function') {
        pratique = await obtenirConfigurationPratiqueParId(pratiqueId);
    }

    if (!pratique) {
        console.error('[pratiques-gestion] Pratique introuvable:', pratiqueId);
        return;
    }
    pratique = formeRelueMat(pratique);   // #465 : une forme ancienne s'ouvre remplie (lecture seule, rien n'est écrit)

    // Afficher le formulaire d'édition
    const conteneurEdition = document.getElementById('conteneurEditionPratique');
    const accueil = document.getElementById('accueilPratiques');

    if (accueil) accueil.classList.add('u-hide');
    if (conteneurEdition) {
        conteneurEdition.classList.remove('u-hide');
        conteneurEdition.style.minHeight = '';   // 3 déc. 2026 : la cale de hauteur est relâchée (`calerLaHauteurDeLaFicheMat`)
    }

    // ✅ FIX (10 jan 2026) : Charger le dropdown des échelles AVANT de remplir le formulaire
    // Sinon la valeur de l'échelle ne peut pas être appliquée car le dropdown est vide
    await chargerDropdownEchellesMat();
    // #343-T1 — idem pour la grille de rétroaction DEN (section mat-config-denotation).
    await chargerDropdownGrillesMat();

    // Remplir les champs du formulaire (incluant l'échelle)
    remplirFormulairePratique(pratique);

    // Le menu montre la pratique ouverte
    MenuSelection.marquer('menuPratiques', pratiqueId);

    // Phase 4.B : mode lecture seule si item démo. Question 11 du neuvième parcours (9 nov. 2026) : une pratique
    // ne l'est que dans la démo (`estPratiqueDeDemo`) ; sinon, l'appel nettoie (item nul).
    if (conteneurEdition && typeof BibliothequeUI !== 'undefined' && BibliothequeUI.appliquerModeLectureSeuleDemo) {
        const deDemo = BibliothequeUI.estPratiqueDeDemo(pratique);
        BibliothequeUI.appliquerModeLectureSeuleDemo(conteneurEdition, deDemo ? pratique : null, 'dupliquerEtEditerPratique', 'Dupliquer pour créer ma pratique');
    }

    // Fermer la notation, point 12 (4 déc. 2026) : la lecture seule vient de rouvrir ou de fermer tous les champs.
    const pratiqueDeDemo = estPratiqueDeDemoMat(pratique);
    verrouillerJetonsReglesAilleursMat(pratique, pratiqueDeDemo);
    verrouillerSupprimerDeDemoMat(pratiqueDeDemo);
    verrouillerTypeParStandardsMat(pratique);   // lot 1 « Par standards »
    verrouillerEchelleIntegreeMat(pratique);   // 3 déc. 2026 : hors démo, la lecture seule vient de rendre le menu de l'échelle
    // Le mode lecture seule de la démo vient de rendre tous les champs à leur état : hors démo, les champs des deux
    // blocs que les réglages n'offrent pas (un bloc non utilisé, une position non offerte) se reverrouillent ici.
    if (!(typeof BibliothequeUI !== 'undefined' && BibliothequeUI.estPratiqueDeDemo && BibliothequeUI.estPratiqueDeDemo(pratique))) {
        afficherConstructionNoteMat();
    }
    composerInscriptionMat();   // 2 déc. 2026 : la lecture seule vient de rendre ou de retirer tous les champs ; ses verrous se reposent
    pratiqueOuverte = pratique;
    rendreChainePratique();   // #1149, lot 3b
    poserAvertissementMethodeResteeMat();   // 4 déc. 2026 : une pratique restée en méthode du jugement le dit en tête
}

/* ===============================
   LA CHAÎNE DES ÉTAPES (#1149, lot 3b, 24 oct. 2026)
   =============================== */

/** La pratique ouverte, telle que chargée (une pratique de la bibliothèque globale n'est pas dans la collection). */
let pratiqueOuverte = null;

/**
 * LES ÉTAPES D'UNE PRATIQUE (validées par Grégoire, 24 oct., 19 h 51). Fonction pure : la pratique, et ce
 * que l'écran a lu pour elle — la méthode que le moteur appliquera (`methodeDeCalculDeLaPratique`), son
 * libellé, le total des pondérations des productions, la pratique active du groupe-cours, les méthodes qui
 * consomment une échelle.
 * La famille sommative se reconnaît à sa MÉTHODE (`moyenne_ponderee`), pas à un nom affiché. « Échelle »
 * n'existe que pour les méthodes qui la consomment ; « Pondération », que pour la sommative : sous 100 %,
 * elle est « à régler » sans couleur (toutes les productions ne sont pas créées), au-dessus, critique.
 */
function etapesChainePratique(pratique, contexte) {
    const p = pratique || {};
    const c = contexte || {};
    const methode = c.methode || null;
    const etapes = [
        { id: 'methode', libelle: 'Méthode', reglee: !!methode, info: methode ? (c.libelleMethode || methode) : 'à choisir' }
    ];
    if (methode && (c.methodesAvecEchelle || []).includes(methode)) etapes.push(etapeEchelleDeLaPratique(p));
    // Fiche composée (2 déc. 2026) : en points, la pondération des productions ne se règle pas (`compositionFicheMat`).
    if (methode === 'moyenne_ponderee' && !c.enPoints) etapes.push(etapePonderationSommative(c.totalPonderation));
    const active = !!p.id && c.idActive === p.id;
    etapes.push({ id: 'groupe-cours', libelle: 'Groupe-cours', arrivee: true, reglee: active,
        info: active ? 'active' : 'à activer' });
    return etapes;
}

/**
 * Fiche composée (2 déc. 2026) — UNE ÉCHELLE EST-ELLE RÉELLEMENT CHOISIE ? Lue où le calcul la lit, dans son ordre
 * (`construireConfigComplete`, registre) : l'échelle intégrée à la pratique (`config.echelle`, puis `echelle`) si elle
 * n'est pas la marque `introuvable`, sinon une référence (`configuration.echelleId`, `config.echelleId`, l'id de la
 * marque). « Hybride (démo) » porte la sienne intégrée, sans `echelleId` : la pastille disait « à choisir ». Pure.
 */
function echelleChoisieDeLaPratique(pratique) {
    const p = pratique || {};
    const config = p.config || {};
    const integree = config.echelle || p.echelle;
    if (echelleIntegreeDeLaPratique(p)) return true;
    return !!((p.configuration && p.configuration.echelleId) || config.echelleId || (integree && integree.echelle_id));
}

/** L'échelle INTÉGRÉE à la pratique, que le calcul lit avant toute référence (`construireConfigComplete`), ou null. Pure. */
function echelleIntegreeDeLaPratique(pratique) {
    const p = pratique || {};
    const integree = (p.config || {}).echelle || p.echelle;
    return (integree && !integree.introuvable) ? integree : null;
}

/** Le menu de l'échelle d'une pratique à échelle intégrée reste verrouillé. */
function verrouillerEchelleIntegreeMat(pratique) {
    const menu = document.getElementById('mat-echelle-id');
    if (menu && echelleIntegreeDeLaPratique(pratique)) menu.disabled = true;
}

/** La valeur de l'option « Échelle intégrée à la pratique » du menu : jamais un id d'échelle, jamais enregistrée. */
const VALEUR_ECHELLE_INTEGREE_MAT = '__integree__';

/**
 * Retouches du 3 déc. 2026 (trouvaille E du lot) — UNE PRATIQUE QUI PORTE SON ÉCHELLE INTÉGRÉE LE DIT, ET SON MENU NE SE
 * CHANGE PAS. Le calcul lit l'échelle intégrée avant `configuration.echelleId` : y choisir une autre échelle écrivait un
 * champ que la note ne lisait pas. Le menu montre « Échelle intégrée à la pratique », verrouillé ; l'enregistrement
 * laisse `echelleId` tel qu'il est (`appliquerFormulaireDansCollection`). Rien n'est écrit ici.
 */
function poserEchelleIntegreeMat(pratique) {
    const menu = document.getElementById('mat-echelle-id');
    if (!menu || !menu.appendChild) return;
    const integree = !!echelleIntegreeDeLaPratique(pratique);
    menu.disabled = integree;   // le mode lecture seule de la démo, appliqué ensuite, referme le menu s'il le faut
    if (!integree) return;
    const option = document.createElement('option');
    option.value = VALEUR_ECHELLE_INTEGREE_MAT;
    option.textContent = 'Échelle intégrée à la pratique';
    menu.appendChild(option);
    menu.value = VALEUR_ECHELLE_INTEGREE_MAT;
}

/** « Échelle » : seulement pour les méthodes qui la consomment. */
function etapeEchelleDeLaPratique(pratique) {
    const choisie = echelleChoisieDeLaPratique(pratique);
    return { id: 'echelle', libelle: 'Échelle', reglee: choisie, info: choisie ? 'choisie' : 'à choisir' };
}

/** « Pondération » : la sommative seulement ; sous 100 %, à régler sans couleur ; au-dessus, critique. */
function etapePonderationSommative(totalPonderation) {
    const total = Number(totalPonderation) || 0;
    return { id: 'ponderation', libelle: 'Pondération', reglee: total === 100,
        info: formaterPourcentage(total), ton: total > 100 ? 'critique' : '' };
}

/** La pratique ouverte, dans sa version enregistrée d'abord (la fiche écrit à chaque changement de champ). */
function pratiquePourLaChaine() {
    const enregistree = (db.getSync(cle('pratiquesConfigurables'), null) || []).find(p => p && p.id === pratiqueEnEditionMateriel);
    if (enregistree) return enregistree;
    return (pratiqueOuverte && pratiqueOuverte.id === pratiqueEnEditionMateriel) ? pratiqueOuverte : null;
}

/** Le calcul d'une méthode, tel que la fiche le dit dans son menu « Calcul de la note » (8 déc. 2026 : l'étape « Méthode »
 *  de la chaîne dit le calcul, comme le menu ; le nom de la famille reste au badge). */
function libelleDeLaMethode(methode) {
    const familles = window.METHODE_PAR_FAMILLE || {};
    const famille = Object.keys(familles).find(f => familles[f] === methode);
    const menuType = document.getElementById('mat-pratique-type');
    const option = (famille && menuType) ? [...menuType.options].find(o => o.value === famille) : null;
    return option ? option.textContent.trim() : '';
}

/** Dessine la chaîne de la pratique ouverte (`#chainePratique`) ; elle paraît et part avec la fiche. */
function rendreChainePratique() {
    const conteneur = document.getElementById('chainePratique');
    if (!conteneur || typeof ChaineEtapes === 'undefined' || !pratiqueEnEditionMateriel) return;
    const pratique = pratiquePourLaChaine();
    if (!pratique) return;
    const methode = typeof methodeDeCalculDeLaPratique === 'function' ? methodeDeCalculDeLaPratique(pratique) : null;
    // Fiche composée : une étape qui paraît ou part peut changer la hauteur de la chaîne ; le champ touché garde sa place.
    garderLaPlaceMat(() => ChaineEtapes.dessiner(conteneur, etapesChainePratique(pratique, {
        methode: methode,
        libelleMethode: libelleDeLaMethode(methode),
        totalPonderation: typeof totalPonderationProductions === 'function'
            ? totalPonderationProductions(db.getSync(cle('productions'), []) || []) : 0,
        idActive: typeof obtenirIdPratiqueActive === 'function' ? obtenirIdPratiqueActive() : null,
        enPoints: !!(window.VueSimpleDonnees && window.VueSimpleDonnees.enPoints(pratique)),
        methodesAvecEchelle: window.METHODES_AVEC_ECHELLE || []
    }), { libelle: 'Étapes de la pratique', surClic: suivreEtapeDeLaPratique }));
}

/**
 * Le clic conduit, il n'agit pas. « Méthode » rouvre l'assistant en édition (comme `editerPratique`) ;
 * « Échelle » descend au menu de l'échelle ; « Pondération » ouvre les productions, où elle se règle ;
 * « Groupe-cours » descend au bouton « Appliquer au cours actif », sans l'appuyer.
 */
function suivreEtapeDeLaPratique(idEtape) {
    if (idEtape === 'methode') {
        if (typeof ouvrirWizardV2 === 'function' && pratiqueEnEditionMateriel) ouvrirWizardV2(true, pratiqueEnEditionMateriel);
        return;
    }
    if (idEtape === 'ponderation') {
        if (typeof afficherSousSection === 'function') afficherSousSection('conception-productions');
        return;
    }
    const cible = idEtape === 'echelle'
        ? document.getElementById('mat-echelle-id')
        : document.querySelector('#conteneurEditionPratique [data-action="appliquerPratiqueAuCoursActive"]');
    if (cible) cible.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

/**
 * Phase 4.B : fork une pratique démo et charge la copie en édition.
 */
async function dupliquerEtEditerPratique(id) {
    // #476 volet 2 — séquence partagée. Les pratiques sont la seule famille à
    // lire et écrire en SYNCHRONE (`getSync`/`setSync`, localStorage) et la seule
    // à disposer d'un repli quand la source n'est pas dans la collection.
    // La collection transmise à `forkerItem` sert à sauter au premier rang de
    // copie libre (CO-24) : le moteur lui passe la liste lue, qui est la même.
    await BibliothequeUI.dupliquerEtEditerItem({
        id: id,
        prefixeId: 'pratique_',
        modifierListe: (mutateur) => db.modifier(cle('pratiquesConfigurables'), mutateur, []), // security-ok: la liste écrite est la collection lue en stockage, augmentée d'une copie forgée localement par forkerItem — aucune source externe
        repliSource: async (idSource) => (
            typeof obtenirConfigurationPratiqueParId === 'function'
                ? await obtenirConfigurationPratiqueParId(idSource)
                : null
        ),
        // Retouches de la 1.262 (1er déc. 2026) : le menu « Pratique ouverte » (#1147), pas l'ancienne barre latérale
        // (`afficherListePratiquesSidebar`, dont le conteneur n'est plus dans la page). Sans la copie parmi ses options,
        // le menu restait sur « Aucune pratique ouverte » jusqu'au rechargement.
        rafraichirListe: async () => { await afficherListePratiquesMateriel(); },
        chargerPourModif: async (idCopie) => { await chargerPratiquePourModif(idCopie); },
        champFocus: 'mat-pratique-nom'
    });
}

/**
 * Retouches de la 1.262 (1er déc. 2026) — LE TYPE QU'UNE PRATIQUE ENREGISTRÉE PORTE, lu dans l'ordre du moteur
 * (`PratiqueConfigurable._typeFamille` : `type`, puis `configuration.type`). Les deux pratiques de départ de la démo
 * (`js/pack-demo-10.js`) ne le rangent que sous `configuration.type`, et cette forme vit chez les gens : une démo déjà
 * entrée n'est jamais réécrite, et ses copies la gardent. La fiche ne lisait que `type` : « Hybride (démo) » s'ouvrait
 * sans son type (menu « — Choisir un type — », blocs vides). Lecture seule.
 * @param {?Object} pratique
 * @returns {string} le type tel qu'écrit (legacy compris), ou ''
 */
function typeEnregistreDeLaPratique(pratique) {
    if (!pratique) return '';
    return pratique.type || (pratique.configuration && pratique.configuration.type) || '';
}

/**
 * #465, le reste (28 déc. 2026) — LA FICHE RELIT UNE FORME ANCIENNE COMME L'ASSISTANT ET LE MOTEUR.
 * Une pratique qui ne porte que `.config` (copies d'avant le 21 juin 2026, anciens imports) calcule (#712), mais la fiche
 * ne lisait que la racine : elle s'ouvrait vide. Vue en lecture seule (`formeCanoniqueDeLaPratique`, registre) ; une
 * pratique qui porte `configuration` est rendue telle quelle.
 */
function formeRelueMat(pratique) {
    return (typeof window.formeCanoniqueDeLaPratique === 'function') ? window.formeCanoniqueDeLaPratique(pratique) : pratique;
}

/**
 * #465, le reste — AU GESTE D'ENREGISTRER, la forme ancienne reçoit à la racine ce que la fiche vient de montrer
 * (`type`, `calcul_note`, `configuration`, tirés de `.config`). Sans cela, l'enregistrement posait une `configuration`
 * neuve, que le moteur lit AVANT `.config` : la pratique perdait son échelle, sa règle et sa note. `.config` reste tel
 * quel. ⚠ La SOURCE seulement : aucune pratique n'est réécrite d'office, seule celle qu'on enregistre de sa main.
 * @param {Object} pratique - l'entrée de la collection (mutée)
 */
function poserLaFormeCanoniqueMat(pratique) {
    const vue = formeRelueMat(pratique);
    if (!pratique || vue === pratique) return;
    pratique.configuration = vue.configuration;
    if (!pratique.type && vue.type) pratique.type = vue.type;
    if (!pratique.calcul_note && vue.calcul_note) pratique.calcul_note = vue.calcul_note;
}

/**
 * Remplit tous les champs du formulaire avec les données de la pratique
 */
function remplirFormulairePratique(pratique) {
    // 🆕 FIX #4 (20 jan 2026) : Bloquer les sauvegardes pendant le remplissage
    enChargementFormulaire = true;

    // Normalisation à la lecture (A-2 4c) : type canonique pour les branches de
    // configuration, tout en restant tolérant aux données legacy non migrées.
    // 1er déc. 2026 : le type se lit là où le moteur le lit (`typeEnregistreDeLaPratique`).
    const typeLu = typeEnregistreDeLaPratique(pratique);
    const typeCanon = (typeof normaliserIdPratique === 'function' ? normaliserIdPratique(typeLu) : typeLu);

    // En-tête
    const titrePratique = document.getElementById('mat-titre-pratique');
    const badgePratique = document.getElementById('mat-badge-pratique');
    const descriptionPratique = document.getElementById('mat-description-pratique');

    if (titrePratique) titrePratique.textContent = pratique.nom || 'Sans titre';
    if (badgePratique) badgePratique.innerHTML = genererBadgeTypePratique(pratique);
    // Ligne 2 : description personnalisée ou description taxonomique
    if (descriptionPratique) {
        descriptionPratique.textContent = pratique.description || obtenirDescriptionCourtePratique(pratique);
    }

    // Informations de base
    setValeurChamp('mat-pratique-nom', pratique.nom || '');
    // Volet B étape 2 : le <select> mat-pratique-type est désormais en valeurs canoniques.
    // On normalise pratique.type à la lecture pour qu'une pratique stockée en legacy
    // (pan-standards…) retrouve son option (standards…) sans rester non sélectionnée.
    setValeurChamp('mat-pratique-type', typeCanon || '');
    setValeurChamp('mat-pratique-description', pratique.description || '');
    setValeurChamp('mat-pratique-discipline', pratique.discipline || '');

    // Affichage note
    const affNote = (typeof affichageNoteDeLaPratique === 'function')   // #1346 : la même lecture que le PDF
        ? affichageNoteDeLaPratique(pratique) : (pratique.affichageNote || 'complet');
    const radioComplet = document.getElementById('mat-affichage-note-complet');
    const radioLettre = document.getElementById('mat-affichage-note-lettre');
    if (affNote === 'lettre' && radioLettre) radioLettre.checked = true;
    else if (radioComplet) radioComplet.checked = true;

    // Toggle Provisoire/Finale (lit configuration.notesFinales)
    setCheckbox('mat-notes-finales', pratique.configuration?.notesFinales === true);

    // #1176 : la règle d'une copie non recevable, telle que le calcul la lit (sans règle écrite : le comportement d'avant)
    poserSortNonRecevableMat(pratique, typeCanon);
    poserSortNonRemisMat(pratique, typeCanon);   // #1353 : la règle du non-remis (cumulative), telle que le calcul la lit

    // Afficher la description taxonomique selon le type
    afficherDescriptionTaxonomiqueMat(typeLu);

    // Afficher les sections de configuration selon le type
    afficherConfigurationTypeMat(typeLu);

    // Fiche composée (2 déc. 2026) : les réglages de TOUTES les familles se posent d'après ce que la pratique porte, que
    // leur section paraisse ou non (`poserReglagesDesFamillesMat`).
    poserReglagesDesFamillesMat(pratique, typeCanon);

    // Lot 1 « Par standards » : la fiche des cibles, et le menu du type verrouillé (ou l'option fermée).
    afficherFicheParStandardsMat(pratique);

    // Échelle de performance
    if (pratique.configuration?.echelleId) {
        setValeurChamp('mat-echelle-id', pratique.configuration.echelleId);
        afficherPreviewEchelleMat();
        peuplerDropdownNoteMaximaleMat(); // 🆕 Beta 95.7 : Peupler dropdown note maximale
    }
    poserEchelleIntegreeMat(pratique);   // 3 déc. 2026 : une échelle intégrée se dit, et son menu ne se change pas

    // Système de jetons — jetons par défaut (29 oct. 2026) : la case et les valeurs disent CE QUE LE MOTEUR RÉSOUT pour
    // cette pratique (`configJetonsResolueDeLaPratique`, evaluation-jetons.js), une seule source.
    // ↻ 28 nov. 2026 (décision de Grégoire, 8 h 42) : SANS DÉCLARATION, PAS DE JETONS. Une pratique sans réglage s'affiche
    // DÉCOCHÉE, parce que le moteur ne lui prête plus rien ; et l'enregistrement d'un champ voisin n'écrit aucun bloc de
    // jetons tant qu'on n'a pas touché aux jetons (`instantaneJetonsMat`, `blocJetonsAEcrireMat`).
    const jetons = window.configJetonsResolueDeLaPratique(pratique);
    setCheckbox('mat-jetons-actif', jetons.actif);
    toggleSystemeJetonsMat(); // Afficher/masquer le contenu
    // Jetons séparés (décision de Grégoire, 4 déc. 2026) : chacun son nombre. Un bloc d'avant (un seul `nombre`) montre le
    // même nombre dans les deux champs ; une reprise sans maximum (vue simple) laisse le champ de la reprise vide.
    setValeurChamp('mat-jetons-nombre-delai', jetons.delai.nombre);
    setValeurChamp('mat-jetons-nombre-reprise', Number.isFinite(jetons.reprise.nombre) ? jetons.reprise.nombre : '');
    setValeurChamp('mat-delai-duree', jetons.delai.dureeJours);
    setCheckbox('mat-delai-sur-reprise', jetons.delai.surReprise === true);  // #853 : absent = non (comportement antérieur)
    // Radio pour l'évaluation originale
    const radioArchiver = document.querySelector('input[name="mat-reprise-originale"][value="archiver"]');
    const radioSupprimer = document.querySelector('input[name="mat-reprise-originale"][value="supprimer"]');
    if (!jetons.reprise.archiverOriginale && radioSupprimer) {
        radioSupprimer.checked = true;
    } else if (radioArchiver) {
        radioArchiver.checked = true;
    }
    setCheckbox('mat-jeton-ciblee-actif', jetons.repriseCiblee.actif);
    setValeurChamp('mat-ciblee-plafond', jetons.repriseCiblee.plafondNote || ''); // 🆕 Beta 95.7 : Pas de défaut, l'utilisateur doit choisir
    // #853 (relecture de Cowork) : jetons réglés à la création (assistant, import) → ce formulaire
    // est inerte pour le moteur. On le DIT, et on désactive ses champs, au lieu de laisser cocher en vain.
    verrouillerJetonsReglesAilleursMat(pratique);
    // Ce que la fiche montre des jetons à l'ouverture : le témoin de « l'enseignant·e n'y a pas touché » (28 nov. 2026).
    instantaneJetonsMat = JSON.stringify(lireBlocJetonsMat());
    rafraichirPhraseJetonsHybrideMat();   // 28 nov. 2026, 10 h 10 : la phrase suit les champs dès l'ouverture
    poserInscriptionMat(pratique);   // 2 déc. 2026 : l'inscription des résultats, et le résultat qui compte après une reprise

    // 🆕 Beta 95.4 : Afficher le panneau métadonnées CC
    const panneauMeta = document.getElementById('panneauMetadonneesPratique');
    if (panneauMeta && typeof genererPanneauMetadonnees === 'function') {
        panneauMeta.innerHTML = genererPanneauMetadonnees(pratique, 'pratique');
    }

    // 🆕 FIX #4 (20 jan 2026) : Débloquer les sauvegardes après le remplissage
    enChargementFormulaire = false;
}

/* ===============================
   LA FICHE COMPOSÉE : LES RÉGLAGES DE CHAQUE FAMILLE, POSÉS À L'OUVERTURE (2 déc. 2026)
   ===============================
   Avant ce lot, seule la section de la famille AFFICHÉE était remplie. Les champs des autres gardaient ce que la fiche
   ouverte juste avant y avait laissé, et changer de type enregistrait ces restes : les réglages d'une autre pratique, et,
   au retour vers une famille déjà réglée, la perte de ce que la pratique portait encore. Chaque famille se pose donc
   d'après ce que la pratique PORTE, que sa section paraisse ou non. Rien n'est écrit à l'ouverture.
   Note : la sommative n'a aucun champ à elle (elle n'utilise que les pondérations des productions). */

/**
 * L'état des deux blocs à poser dans les champs. Une pratique hybride, ou qui porte encore des réglages de sélection
 * (`portfolio`, `categories`), se lit par le modèle du calcul (`FicheDeuxBlocs.etatDepuisConfiguration`). Une pratique
 * qui n'en a JAMAIS porté reçoit l'état vierge de la page (aucun bloc utilisé, 4 retenues, 65 et 35) : passer au type
 * « Hybride » lui écrit alors ce que ce geste écrivait déjà depuis une page fraîche (« tout compte »). Pure.
 */
function etatDeuxBlocsAPoserMat(configuration, estHybride) {
    const config = configuration || {};
    if (estHybride || config.portfolio || config.categories) return window.FicheDeuxBlocs.etatDepuisConfiguration(config);
    return {
        selection: { actif: false, regle: null, nombre: window.NOMBRE_A_RETENIR_PAR_DEFAUT, poids: 65 },
        obligatoires: { actif: false, repartition: null, nonRemise: null, poids: 35 }
    };
}

/** Hybride : le minimum et les deux blocs. Calcul hybride unique (29 nov. 2026) : la pratique se LIT comme deux blocs. */
function poserFamilleHybrideMat(pratique, estHybride) {
    const config = pratique.configuration || {};
    // #435 (9 août 2026) — le mode « par-objectifs » est retiré de l'application, moteur compris. Une pratique stockée
    // qui le porte encore s'ouvre sur ses deux blocs, avec un avertissement console. LECTURE SEULE.
    if (estHybride && (config.varianteCalcul === 'par-objectifs' || config.parObjectifs)) {
        console.warn('[Pratiques] Mode « par-objectifs » retiré (#435) : la pratique « '
            + (pratique.nom || pratique.id) + ' » est affichée avec sa construction de la note. '
            + 'Sa configuration parObjectifs est ignorée.');
    }
    poserLesMotsDeLaFicheStd();   // lot 5 des standards sans portfolio : le libellé du minimum suit la variante du cours actif
    setValeurChamp('mat-portfolio-minimum', (config.portfolio && (config.portfolio.minAvantCalculFormatif || config.portfolio.minimumCompletion)) || 7);
    poserEtatDeuxBlocsMat(etatDeuxBlocsAPoserMat(config, estHybride));
    if (estHybride) afficherConstructionNoteMat();
}

/** Spécifications : le seuil, les types de travaux, les forfaits. */
function poserFamilleSpecificationsMat(config) {
    // #935 (lot N6) : la valeur que la pratique PORTE, sous l'un ou l'autre nom, dans l'ordre du moteur
    // (`pratique-pan-specifications.js`). Lire le seul `seuilAcceptable` montrait 75 pour une pratique
    // de l'assistant créée à 70 — et l'enregistrer écrivait 75, qui l'emportait.
    const seuilPorte = (typeof config.seuilAcceptable === 'number') ? config.seuilAcceptable
        : (typeof config.seuilAcceptabilite === 'number' ? config.seuilAcceptabilite : null);
    // #935 (15 oct. 2026, Grégoire) : sans seuil, 100 % — une copie est satisfaisante quand toutes ses spécifications sont respectées ; un seuil écrit à 0 reste 0.
    setValeurChamp('mat-spec-seuil', seuilPorte !== null ? seuilPorte : 100);
    afficherTypesTravauxMat(config.typesTravaux || []);
    afficherForfaitsMat(config.forfaits || [], config.typesTravaux || []);
}

/**
 * #343-T1 — DEN éditable inline : cibles, méthode de suggestion, grille de rétroaction (l'échelle utilise la carte commune).
 * #717 : les cibles s'éditent par le composant commun, chacune avec son id. Seule la dénotation écrit
 * `configuration.objectifs` : une pratique passée à un autre type garde les siennes, et les retrouve au retour.
 */
function poserFamilleDenotationMat(config) {
    window.EditeurCibles.poser(document.getElementById('mat-den-cibles'), Array.isArray(config.objectifs) ? config.objectifs : []);
    setValeurChamp('mat-den-suggestion', (config.suggestion && config.suggestion.methode) || 'mode');
    setValeurChamp('mat-den-grille', config.grilleId || '');
}

/** Pose les réglages de toutes les familles d'après la pratique (comparaisons sur la forme canonique du type). */
function poserReglagesDesFamillesMat(pratique, typeCanon) {
    const config = pratique.configuration || {};
    poserFamilleHybrideMat(pratique, typeCanon === 'standards');
    poserFamilleSpecificationsMat(config);
    poserFamilleDenotationMat(config);
}

/**
 * Utilitaires pour manipuler les champs
 */
function setValeurChamp(id, valeur) {
    const el = document.getElementById(id);
    if (el) el.value = valeur;
}

function setCheckbox(id, valeur) {
    const el = document.getElementById(id);
    if (el) el.checked = valeur;
}

function getValeurChamp(id) {
    const el = document.getElementById(id);
    return el ? el.value : '';
}

function getCheckbox(id) {
    const el = document.getElementById(id);
    return el ? el.checked : false;
}

/** Ce que les champs des jetons de la fiche montraient à son ouverture (JSON), ou null avant toute ouverture. Reposé après
 *  chaque enregistrement qui a écrit ces champs tels quels (`reposerInstantaneJetonsMat`). */
let instantaneJetonsMat = null;

/**
 * Jetons séparés (7 déc. 2026) — le témoin de « l'enseignant·e n'y a pas touché » suit le bloc ENREGISTRÉ. Un bloc porté n'est
 * récrit que si les champs diffèrent du témoin (`blocJetonsAEcrireMat`) ; sans ce repos, cocher puis décocher reviendrait à
 * l'état de l'ouverture, et le décochage ne s'écrirait pas. Reposé seulement si la base porte exactement ce que les champs
 * disent (une écriture refusée laisse le témoin tel quel).
 */
function reposerInstantaneJetonsMat() {
    const enregistree = _pratiqueEnregistreeMat();
    const bloc = lireBlocJetonsMat();
    if (!enregistree || !enregistree.jetons) return;
    // Les deux clés mortes de #900 (`delaiActif`, `repriseActif`) que l'enregistrement garde sur un bloc d'avant ne sont pas des
    // champs de la fiche : elles n'entrent pas dans la comparaison (relecture croisée du 7 déc.).
    const porte = Object.assign({}, enregistree.jetons);
    delete porte.delaiActif; delete porte.repriseActif;
    if (JSON.stringify(porte) === JSON.stringify(bloc)) instantaneJetonsMat = JSON.stringify(bloc);
}

/** Un nombre de jetons écrit dans son champ : un entier ramené de 0 à 20 ; vide ou illisible, `siVide`. Lit le DOM. */
function _nombreDeJetonsDuChampMat(id, siVide) {
    const t = String(getValeurChamp(id) == null ? '' : getValeurChamp(id)).trim();
    const n = parseInt(t, 10);
    if (t === '' || !Number.isFinite(n)) return siVide;
    return Math.max(0, Math.min(20, n));   // un nombre négatif tapé vaut 0, jamais « sans compter » (relecture croisée du 7 déc.)
}

/** Le bloc plat de jetons, tel que les champs de la fiche le disent en ce moment. Lit le DOM, n'écrit rien. */
function lireBlocJetonsMat() {
    const repriseOriginale = document.querySelector('input[name="mat-reprise-originale"]:checked');
    return {
        actif: getCheckbox('mat-jetons-actif'),
        // Jetons séparés (7 déc. 2026) : le délai et la reprise ont chacun leur nombre. 0 vaut 0. Le délai vide vaut 0 ;
        // la reprise vide est une reprise offerte sans compter (`null`, sans maximum).
        nombreDelai: _nombreDeJetonsDuChampMat('mat-jetons-nombre-delai', 0),
        nombreReprise: _nombreDeJetonsDuChampMat('mat-jetons-nombre-reprise', null),
        delaiDuree: parseInt(getValeurChamp('mat-delai-duree')) || 2,  // 🆕 Beta 95.7 : défaut 2 jours
        delaiSurReprise: getCheckbox('mat-delai-sur-reprise'),  // #853 : réglage de la pratique
        repriseOriginale: repriseOriginale ? repriseOriginale.value : 'archiver',
        cibleeActif: getCheckbox('mat-jeton-ciblee-actif'),
        cibleePlafond: getValeurChamp('mat-ciblee-plafond') || ''  // 🆕 Beta 95.7 : pas de défaut
    };
}

/**
 * SANS DÉCLARATION, PAS DE JETONS (décision de Grégoire, 28 nov. 2026, 8 h 42) — le bloc de jetons que l'enregistrement
 * de la fiche doit écrire, ou `undefined` pour n'en écrire AUCUN. Une pratique qui porte déjà un bloc le voit récrit si les
 * champs des jetons ont bougé, et gardé tel quel sinon (7 déc. 2026). Une pratique sans bloc n'en reçoit un que si les champs des jetons ont bougé depuis l'ouverture de la fiche : sans
 * geste sur les jetons, rien ne s'écrit, son badge et ce que l'élève reçoit ne changent pas. Pure.
 * @param {object|undefined} blocPorte - le bloc `jetons` que la pratique porte déjà
 * @param {object} blocDuFormulaire - `lireBlocJetonsMat()`
 * @param {?string} instantane - le JSON du bloc lu à l'ouverture de la fiche
 * @returns {object|undefined}
 */
function blocJetonsAEcrireMat(blocPorte, blocDuFormulaire, instantane) {
    const touche = instantane !== null && JSON.stringify(blocDuFormulaire) !== instantane;
    // ↻ Jetons séparés (7 déc. 2026) : un bloc PORTÉ que l'enregistrement d'un champ voisin récrivait d'office est gardé
    // TEL QUEL tant que les jetons n'ont pas bougé. Récrit, un bloc d'avant (un seul `nombre`) passerait aux deux nombres
    // séparés sans geste ; la règle « tarir n'est pas réparer » le refuse. Un geste sur les jetons récrit, comme avant.
    if (blocPorte) return touche ? blocDuFormulaire : blocPorte;
    return touche ? blocDuFormulaire : undefined;
}

/**
 * #853 (relecture de Cowork, 13 sept. 2026) — la pratique porte-t-elle des jetons réglés
 * AILLEURS que dans ce formulaire ? Le moteur (`obtenirConfigJetonsPratique`) lit
 * `configuration.jetons` (assistant), puis `config.jetons`, et seulement ensuite le bloc plat
 * `jetons` que ce formulaire écrit. Si l'un des deux premiers existe, le formulaire est inerte :
 * on le dit à l'écran et on n'écrit rien (cause profonde : #854).
 */
function jetonsReglesAilleurs(pratique) {
    return !!(pratique && ((pratique.configuration && pratique.configuration.jetons)
        || (pratique.config && pratique.config.jetons)));
}

/**
 * Le verrou des jetons réglés ailleurs : la note le dit, les champs sont inertes. Posé au remplissage du formulaire, et
 * REPOSÉ après le mode lecture seule de la démo (fermer la notation, point 12, 4 déc. 2026) : hors de la démo, ce mode
 * rend tous les champs en se retirant (`c.disabled = false`, bibliotheque-ui.js), et les champs des jetons se rouvraient
 * sous la note qui dit qu'ils ne se modifient pas ici. Dans la démo, la lecture seule tient déjà tout fermé : `garderFermes`.
 */
function verrouillerJetonsReglesAilleursMat(pratique, garderFermes) {
    const jetonsAilleurs = jetonsReglesAilleurs(pratique);
    const noteAilleurs = document.getElementById('mat-jetons-regles-ailleurs');
    if (noteAilleurs) noteAilleurs.classList.toggle('u-hide', !jetonsAilleurs);
    if (garderFermes) return;
    CHAMPS_JETONS_MAT.forEach(id => { const el = document.getElementById(id); if (el) el.disabled = jetonsAilleurs; });
    document.querySelectorAll('input[name="mat-reprise-originale"]').forEach(r => { r.disabled = jetonsAilleurs; });
}

// #900 (lot N6) : les cases « Jetons de délai » et « Jetons de reprise » sont retirées — le moteur
// (`evaluation-jetons.js`) ne lisait ni `delaiActif` ni `repriseActif`. Le titre de chaque type reste.
const CHAMPS_JETONS_MAT = ['mat-jetons-actif', 'mat-jetons-nombre-delai', 'mat-jetons-nombre-reprise', 'mat-delai-duree',
    'mat-delai-sur-reprise', 'mat-jeton-ciblee-actif', 'mat-ciblee-plafond'];

/**
 * Affiche la description taxonomique selon le type de pratique
 * Note: Carte retirée du formulaire - info maintenant dans la sidebar
 * Fonction conservée pour compatibilité mais ne fait plus rien
 */
function afficherDescriptionTaxonomiqueMat(type) {
    // Description taxonomique maintenant affichée dans la sidebar
    // Cette fonction est conservée pour éviter les erreurs d'appel
    return;
}

/**
 * Affiche les sections de configuration selon le type
 */
function afficherConfigurationTypeMat(type) {
    // Normalisation à la lecture (A-2 4c) : le select peut encore livrer une
    // valeur legacy (pan-standards…) tant que le Temps 2 n'est pas fait.
    // Les ids DOM ci-dessous (mat-config-pan-standards…) sont des identifiants
    // d'éléments HTML, PAS des id de pratique — ils restent tels quels.
    const typeCanon = (typeof normaliserIdPratique === 'function' ? normaliserIdPratique(type) : type);

    // Cacher toutes les sections (style.display pour surcharger le style inline du HTML)
    const sections = ['mat-config-pan-standards', 'mat-config-sommative', 'mat-config-pan-specifications', 'mat-config-denotation', 'mat-config-cibles', 'mat-config-defaut'];
    sections.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = 'none';
    });

    // (#434, 9 août 2026 : le bloc « Variante PAN-Standards » est retiré — le
    //  mode de sélection vit dans la section `mat-config-pan-standards`, dont
    //  la visibilité est déjà pilotée juste en dessous.)

    // Afficher la section appropriée
    let configId = 'mat-config-defaut';
    if (typeCanon === 'standards') {
        configId = 'mat-config-pan-standards';
    } else if (typeCanon === 'sommative') {
        configId = 'mat-config-sommative';
    } else if (typeCanon === 'specifications') {
        configId = 'mat-config-pan-specifications';
    } else if (typeCanon === 'denotation') {
        configId = 'mat-config-denotation';
    } else if (typeCanon === 'cibles') {
        configId = 'mat-config-cibles';
    }

    const config = document.getElementById(configId);
    if (config) config.style.display = '';

    // Les cartes communes (l'échelle, la structure) se composent selon le type ET la façon d'inscrire : `composerCartesFicheMat`.
    composerCartesFicheMat();
}

/**
 * Lot 1 de la pratique « Par standards » (21 nov. 2026) — LA FICHE MONTRE LES CIBLES, ELLE NE LES ÉDITE PAS.
 * L'ensemble de cibles a un seul écrivain, l'assistant (`EnsemblesCibles.enregistrer`). Le type d'une pratique par
 * standards ne se change pas ici (son ensemble et son échelle n'auraient plus de sens), et une autre pratique ne
 * devient pas « Par standards » par ce menu : elle se crée dans l'assistant.
 * @param {Object} pratique
 */
function afficherFicheParStandardsMat(pratique) {
    const estParStandards = estParStandardsMat(pratique);
    const menu = document.getElementById('mat-pratique-type');
    const option = menu ? menu.querySelector('option[value="cibles"]') : null;
    if (option) option.disabled = !estParStandards;
    // Une autre pratique ouverte après une pratique par standards retrouve son menu ; le mode lecture seule de la démo,
    // appliqué ensuite, le referme s'il le faut, et `verrouillerTypeParStandardsMat` le verrouille pour celle-ci.
    if (menu && !estParStandards) menu.disabled = false;
    const hote = document.getElementById('mat-cibles-fiche');
    if (!hote) return;
    // security-ok: rendreFiche échappe tout texte de l'enseignant·e (étiquettes, énoncés, critères, noms)
    hote.innerHTML = (estParStandards && window.EnsemblesCibles) ? window.EnsemblesCibles.rendreFiche(pratique.configuration) : '';
    poserRegleRetenuParStandardsMat(estParStandards ? pratique : null);
    if (estParStandards) poserDoubleSeuilParStandardsMat(pratique);
}

/**
 * 30 nov. 2026 — LA RÈGLE DU NIVEAU RETENU, réglage de la pratique (« Quels résultats comptent dans la note ? »). Deux
 * réponses, mots de `NoteCibles.TEXTES_REGLE` (acceptés par Grégoire, 30 nov., 15 h 34). Le bouton coché est la règle
 * que lit le calcul (`NoteCibles.lireRegleRetenu` : sans réglage, « meilleur »). Dessiné ici, AVANT le mode lecture seule
 * de la démo, qui le referme comme les autres champs. Hors « Par standards » : vide.
 * @param {?Object} pratique - une pratique par standards, ou null
 */
function poserRegleRetenuParStandardsMat(pratique) {
    const hote = document.getElementById('mat-cibles-regle-retenu');
    if (!hote) return;
    const NC = window.NoteCibles;
    if (!pratique || !NC) { hote.innerHTML = ''; return; }
    const T = NC.TEXTES_REGLE;
    const esc = (t) => echapperHtml(String(t));
    const choix = [NC.REGLES_RETENU.MEILLEUR, NC.REGLES_RETENU.RECENT].map(v => `
        <label class="cibles-reglages-choix" for="mat-cibles-niveau-retenu-${esc(v)}">
            <input type="radio" name="mat-cibles-niveau-retenu" id="mat-cibles-niveau-retenu-${esc(v)}" value="${esc(v)}" data-on-change="sauvegarderConfigPratiqueMat">
            <span><span class="u-texte-gras">${esc(T.choix[v].libelle)}</span>
                <span class="text-muted u-texte-petit cibles-reglages-choix-texte">${esc(T.choix[v].description)}</span></span>
        </label>`).join('');
    // security-ok : textes fixes du moteur, échappés ; aucune donnée de l'enseignant·e.
    hote.innerHTML = `<fieldset class="cibles-reglages-regle"><legend class="cibles-reglages-question">${esc(T.question)}</legend>${choix}</fieldset>`;
    cocherRegleRetenuMat(pratique);
}

/** Coche la règle que porte la pratique (sans réglage : « meilleur »). Ne dessine rien. */
function cocherRegleRetenuMat(pratique) {
    const NC = window.NoteCibles;
    if (!NC || !pratique) return;
    const regle = NC.lireRegleRetenu(pratique.configuration);
    document.querySelectorAll('input[name="mat-cibles-niveau-retenu"]').forEach(r => { r.checked = (r.value === regle); });
}

/** La règle cochée dans la fiche, ou null (aucun bouton : la fiche n'est pas celle d'une pratique par standards). */
function lireRegleRetenuDuFormulaireMat() {
    const coche = document.querySelector('input[name="mat-cibles-niveau-retenu"]:checked');
    return coche ? coche.value : null;
}

/**
 * Règle 0 : la règle n'est ÉCRITE que si l'enseignant·e l'a changée. Enregistrer un champ voisin (le double seuil,
 * « Notes finales ») n'écrit rien dans une pratique qui ne porte pas le réglage. Mute `pratique.configuration`.
 */
function ecrireRegleRetenuParStandardsMat(pratique, typeCanon) {
    const NC = window.NoteCibles;
    if (typeCanon !== 'cibles' || !NC) return;
    const choix = lireRegleRetenuDuFormulaireMat();
    if (!choix || choix === NC.lireRegleRetenu(pratique.configuration)) return;
    pratique.configuration.niveauRetenu = choix;
}

/**
 * Changer la règle quand des niveaux sont déjà inscrits peut changer des notes : avant d'écrire, l'écran le dit et demande
 * une confirmation. Le compte vient du calcul lui-même (`NoteCibles.notesQuiChangent`). Aucune note ne change : pas de
 * question. Partagée par la fiche et par la vue simple. Rend true pour écrire, false pour garder la règle actuelle.
 * Texte de la fenêtre : PROPOSÉ par Cowork, à relire.
 * @param {Object} configuration - la configuration ENREGISTRÉE
 * @param {string} regle - la règle choisie
 * @param {{classe?:string}} [options] - une classe de plus sur le fond (la vue simple : `ui-dialogue--tactile`)
 * @returns {Promise<boolean>}
 */
async function confirmerChangementRegleRetenu(configuration, regle, options) {
    const NC = window.NoteCibles;
    if (!NC) return true;
    const n = NC.notesQuiChangent(configuration, regle).nombre;
    if (n === 0) return true;
    const T = NC.TEXTES_REGLE;
    const message = T.confirmation.texte(T.choix[regle].libelle, n);
    if (window.uiDialogues && typeof window.uiDialogues.confirmerAction === 'function') {
        return !!(await window.uiDialogues.confirmerAction({ titre: T.confirmation.titre, message,
            texteConfirmer: T.confirmation.changer, texteAnnuler: T.confirmation.garder, classe: options && options.classe }));
    }
    return confirm(T.confirmation.titre + '\n\n' + message);
}
window.confirmerChangementRegleRetenu = confirmerChangementRegleRetenu;

/** Dans la fiche : la règle cochée diffère-t-elle de l'enregistrée ? Alors la question ; « Garder » recoche l'enregistrée. */
async function confirmerRegleRetenuMat() {
    const NC = window.NoteCibles;
    const enregistree = _pratiqueEnregistreeMat();
    const choix = lireRegleRetenuDuFormulaireMat();
    if (!NC || !enregistree || !choix || choix === NC.lireRegleRetenu(enregistree.configuration)) return true;
    if (await confirmerChangementRegleRetenu(enregistree.configuration, choix)) return true;
    cocherRegleRetenuMat(enregistree);
    return false;
}

/** Les cibles de l'ensemble que désigne une pratique par standards (rangées), ou []. Lecture seule. */
function ciblesDeLaPratiqueMat(pratique) {
    const EC = window.EnsemblesCibles;
    const conf = (pratique && pratique.configuration) || {};
    const ensemble = EC ? EC.lireParId(conf.ensembleCiblesId) : null;
    return ensemble ? EC.normaliserCibles(ensemble.cibles) : [];
}

/**
 * Lots 3 et 4 « Par standards » (21 nov. 2026) — LE DOUBLE SEUIL, réglage de la pratique, éteint au départ (choix de
 * Grégoire, 21 nov. 2026, 12 h 20). Sans cible terminale, il ne peut pas s'allumer : la case reste décochée, fermée, et
 * l'écran dit pourquoi (`verrouillerTypeParStandardsMat` la referme après le mode lecture seule de la démo, qui rouvre
 * tous les champs). Le seuil et le plafond (60 et 55 d'office) ne se règlent que le double seuil allumé.
 * @param {Object} pratique
 */
function poserDoubleSeuilParStandardsMat(pratique) {
    if (!window.NoteCibles) return;
    const ds = window.NoteCibles.lireDoubleSeuil(pratique.configuration);
    const terminales = window.NoteCibles.aDesCiblesTerminales(ciblesDeLaPratiqueMat(pratique));
    setCheckbox('mat-cibles-double-seuil', ds.actif && terminales);
    setValeurChamp('mat-cibles-seuil', String(ds.seuil));
    setValeurChamp('mat-cibles-plafond', String(ds.plafond));
    const motif = document.getElementById('mat-cibles-double-seuil-motif');
    if (motif) motif.classList.toggle('u-hide', terminales);
    const seuils = document.getElementById('mat-cibles-seuils');
    if (seuils) seuils.classList.toggle('u-hide', !(ds.actif && terminales));
}

/** Lots 3 et 4 : après l'écriture, le double seuil allumé montre son seuil et son plafond ; éteint, il les cache. Relu tel qu'écrit. */
function reposerDoubleSeuilApresEcritureMat() {
    const ecrite = (db.getSync(cle('pratiquesConfigurables'), null) || []).find(p => p.id === pratiqueEnEditionMateriel);
    if (!ecrite || !estParStandardsMat(ecrite)) return;
    poserDoubleSeuilParStandardsMat(ecrite);
    verrouillerDoubleSeuilSansTerminaleMat(ecrite);
    cocherRegleRetenuMat(ecrite);   // 30 nov. 2026 : relue telle qu'écrite
}

/**
 * Lots 3 et 4 : le double seuil est le seul réglage de la note que la fiche écrit pour une pratique par standards (les
 * cibles, l'échelle et le niveau « sans donnée » restent à l'assistant). Mute `pratique.configuration`.
 */
function ecrireDoubleSeuilParStandardsMat(pratique, typeCanon) {
    if (typeCanon !== 'cibles' || !window.NoteCibles) return;
    pratique.configuration.doubleSeuil = lireDoubleSeuilDuFormulaireMat(pratique);
}

/** Ferme la case du double seuil quand aucune cible n'est terminale. Ne rouvre jamais rien. */
function verrouillerDoubleSeuilSansTerminaleMat(pratique) {
    const caseDS = document.getElementById('mat-cibles-double-seuil');
    if (!caseDS || !estParStandardsMat(pratique) || !window.NoteCibles) return;
    if (!window.NoteCibles.aDesCiblesTerminales(ciblesDeLaPratiqueMat(pratique))) caseDS.disabled = true;
}

/**
 * Le double seuil tel que le formulaire le dit, pour l'enregistrement. Sans cible terminale : éteint. Un seuil ou un
 * plafond vide ou hors de 0 à 100 garde la valeur enregistrée (ou celle d'office) : jamais un nombre inventé.
 * @param {Object} pratique - la pratique telle qu'enregistrée
 * @returns {{actif:boolean, seuil:number, plafond:number}}
 */
function lireDoubleSeuilDuFormulaireMat(pratique) {
    const avant = window.NoteCibles.lireDoubleSeuil(pratique.configuration);
    const terminales = window.NoteCibles.aDesCiblesTerminales(ciblesDeLaPratiqueMat(pratique));
    const lire = (id, defaut) => {
        const brut = String(getValeurChamp(id) == null ? '' : getValeurChamp(id)).trim().replace(',', '.');
        const n = Number(brut);
        return (brut !== '' && Number.isFinite(n) && n >= 0 && n <= 100) ? n : defaut;
    };
    return { actif: terminales && getCheckbox('mat-cibles-double-seuil'), seuil: lire('mat-cibles-seuil', avant.seuil),
        plafond: lire('mat-cibles-plafond', avant.plafond) };
}

function estParStandardsMat(pratique) {
    const type = typeEnregistreDeLaPratique(pratique);
    return ((typeof normaliserIdPratique === 'function') ? normaliserIdPratique(type) : type) === 'cibles';
}

/**
 * Le menu du type d'une pratique par standards est verrouillé. Posé APRÈS le mode lecture seule de la démo
 * (`appliquerModeLectureSeuleDemo`), qui rend les champs à leur état : il ne fait que verrouiller, jamais déverrouiller.
 */
function verrouillerTypeParStandardsMat(pratique) {
    const menu = document.getElementById('mat-pratique-type');
    if (menu && estParStandardsMat(pratique)) menu.disabled = true;
    verrouillerDoubleSeuilSansTerminaleMat(pratique);   // lots 3 et 4
}

/** « Modifier les cibles dans l'assistant » : rouvre la pratique ouverte dans l'assistant, en modification. */
function modifierCiblesDansAssistantMat() {
    if (typeof ouvrirWizardV2 === 'function' && pratiqueEnEditionMateriel) ouvrirWizardV2(true, pratiqueEnEditionMateriel);
}
window.modifierCiblesDansAssistantMat = modifierCiblesDansAssistantMat;

/* ===============================
   L'INSCRIPTION DES RÉSULTATS, ET LE RÉSULTAT QUI COMPTE APRÈS UNE REPRISE (2 déc. 2026)
   La fiche est la référence (décision de Grégoire, 2 déc.) : elle offre les deux réglages que seul l'écran « Ta pratique
   de notation » de la vue simple portait. UN réglage = UN champ : `configuration.inscription` et
   `configuration.repriseCompte`, lus et écrits par les fonctions de `VueSimpleDonnees` (js/vue-simple-donnees.js), avec
   le verrou de l'écran simple (`aDesResultats`). Les mots sont ceux de l'écran simple, posés dans index.html par
   `data-vs-mot` : aucun n'est écrit ici.
   CE QUE LA FICHE NE FAIT PAS : changer le type. L'écran simple, qui n'a pas de menu du type, le pose avec l'inscription ;
   ici le menu « Calcul de la note » le dit, et l'enseignant·e le choisit.
   =============================== */

/** Les types de la fiche dont les résultats s'inscrivent au tableau en points ou en niveaux : les pratiques qui cumulent. */
const TYPES_QUI_INSCRIVENT_MAT = Object.freeze(['sommative', 'standards']);

/**
 * Ce que la carte « L'inscription des résultats » montre. Pure.
 * @param {{typeCanon: string, enPoints: boolean, figee: boolean, repriseOfferte: boolean, jetonsAilleurs: boolean, lectureSeule: boolean}} lu
 * @returns {{offerte: boolean, caseSeule: boolean, figee: boolean, inscriptionVerrouillee: boolean, repriseCompte: boolean, repriseCompteVerrouillee: boolean}}
 *   - `offerte` : la carte paraît (une pratique qui cumule) ;
 *   - `caseSeule` : type « Cumulative » — la seule case « En points » (sans elle, les résultats viennent des évaluations
 *     avec une grille : le tableau ne reçoit pas une cumulative « en niveaux ») ;
 *   - `figee` : un résultat existe déjà dans un groupe qui a cette pratique (le verrou de l'écran simple) ;
 *   - `repriseCompte` : « Quel résultat compte après une reprise ? » paraît — la pratique offre des reprises, et le
 *     tableau la reçoit (hybride, ou cumulative en points), comme à l'écran simple.
 */
function etatInscriptionMat(lu) {
    const offerte = TYPES_QUI_INSCRIVENT_MAT.indexOf(lu.typeCanon) >= 0;
    const figee = offerte && !!lu.figee;
    return {
        offerte,
        caseSeule: lu.typeCanon === 'sommative',
        figee,
        inscriptionVerrouillee: figee || !!lu.lectureSeule,
        repriseCompte: offerte && !!lu.repriseOfferte && (lu.typeCanon === 'standards' || !!lu.enPoints),
        repriseCompteVerrouillee: !!lu.jetonsAilleurs || !!lu.lectureSeule
    };
}

/** L'inscription d'une pratique enregistrée est-elle figée ? Lit les groupes et les résultats du trimestre, n'écrit rien. */
/**
 * LA FICHE COMPOSÉE (décision de Grégoire, 2 déc. 2026) — les cartes communes que la fiche montre pour la forme affichée.
 * Un réglage sans objet est CACHÉ ; sa valeur enregistrée reste (le champ garde la sienne, et l'enregistrement la récrit).
 *   - `echelle` : sans objet pour une cumulative, en points ou avec une grille (sa méthode n'exige aucune échelle, sa note
 *     ne se situe dans aucune) ; une pratique par standards lit la sienne dans sa section (lot 1) ;
 *   - `structure` : pour une cumulative en points, la carte ne porte que le renvoi aux pondérations, que le tableau ne
 *     demande pas ; elle n'a aucun réglage à montrer.
 * Inventaire : plans de travail/INVENTAIRE-2026-12-02-composition-de-la-fiche.md (§ 2). Pure.
 * @param {{typeCanon: string, enPoints: boolean}} lu
 * @returns {{echelle: boolean, structure: boolean}}
 */
function compositionFicheMat(lu) {
    const cumulative = lu.typeCanon === 'sommative';
    return {
        echelle: !cumulative && lu.typeCanon !== 'cibles',
        structure: !(cumulative && !!lu.enPoints)
    };
}

/** Pose la composition des cartes communes d'après le menu du type et la case « En points ». N'écrit rien dans les données. */
function composerCartesFicheMat() {
    const composition = compositionFicheMat({ typeCanon: _typeCanonDuMenuMat(), enPoints: getCheckbox('mat-inscription-points') });
    const montrer = (id, visible) => { const el = document.getElementById(id); if (el) el.style.display = visible ? '' : 'none'; };
    montrer('mat-carte-echelle', composition.echelle);
    montrer('mat-carte-structure', composition.structure);
}

function inscriptionFigeeMat(pratique) {
    if (!pratique || !window.VueSimpleDonnees) return false;
    return window.VueSimpleDonnees.aDesResultats(pratique, db.getSync(cle('groupesCours'), []) || [], db.getSync(cle('evaluationsSauvegardees'), []) || []);
}

function _typeCanonDuMenuMat() {
    const type = getValeurChamp('mat-pratique-type');
    return (typeof normaliserIdPratique === 'function') ? normaliserIdPratique(type) : type;
}

/** Ce que la carte montre en ce moment, d'après la pratique enregistrée et les champs de la fiche. Lecture seule. */
function lireEtatInscriptionMat() {
    const enregistree = _pratiqueEnregistreeMat();
    if (!enregistree || !window.VueSimpleDonnees) return etatInscriptionMat({ typeCanon: '' });
    const selonLaFiche = pratiqueSelonLaFicheMat();
    const famille = (selonLaFiche && typeof familleDeduiteDeLaPratique === 'function') ? familleDeduiteDeLaPratique(selonLaFiche) : null;
    return etatInscriptionMat({
        typeCanon: _typeCanonDuMenuMat(),
        enPoints: getCheckbox('mat-inscription-points'),
        figee: inscriptionFigeeMat(enregistree),
        repriseOfferte: jetonsRendentHybrideMat(famille),
        jetonsAilleurs: jetonsReglesAilleurs(enregistree),
        lectureSeule: typeof BibliothequeUI !== 'undefined' && !!BibliothequeUI.estPratiqueDeDemo && BibliothequeUI.estPratiqueDeDemo(enregistree)
    });
}

/**
 * COMPOSE la carte selon les choix de la fiche (le type, les jetons, « En points ») : ce qui n'a pas de sens ne paraît pas.
 * N'écrit rien dans les données.
 */
function composerInscriptionMat() {
    garderLaPlaceMat(_composerInscriptionMat);
}

/* LA PAGE NE SAUTE PAS (fiche composée, 2 déc. 2026). Une recomposition peut faire paraître ou partir un bloc AU-DESSUS du
   champ qu'on vient de toucher (« En points » retire la carte de la structure ; la case des jetons fait paraître « Quel
   résultat compte après une reprise ? »). Le champ touché reste à la hauteur où il était : l'écart se rend au défilement. */

/**
 * Ce qu'on vient de toucher dans la fiche (sous le doigt, sous le pointeur, ou au clavier), ou null ; remis à null à
 * l'ouverture d'une fiche. Noté AVANT le geste (`pointerdown`, `keydown`) : au `change`, le répartiteur des `data-on-change`
 * a déjà pu lancer la recomposition.
 */
let champToucheMat = null;
function noterChampToucheMat(e) {
    const fiche = document.getElementById('conteneurEditionPratique');
    if (fiche && fiche.contains && fiche.contains(e.target)) champToucheMat = e.target;
}
if (typeof document !== 'undefined' && document.addEventListener) {
    ['pointerdown', 'keydown', 'change'].forEach((geste) => document.addEventListener(geste, noterChampToucheMat, true));
}

/** Le premier ancêtre qui défile autour d'un élément, ou null (c'est alors la fenêtre). */
function _defilantAutourDeMat(el) {
    for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) {
        const debordement = window.getComputedStyle(n).overflowY;
        if ((debordement === 'auto' || debordement === 'scroll') && n.scrollHeight > n.clientHeight) return n;
    }
    return null;
}

/**
 * Retouches du 3 déc. 2026 (essai de Grégoire sur iPad) — LA FICHE NE RACCOURCIT PAS SOUS LE DOIGT. Une carte qui part
 * SOUS le champ touché raccourcit la page ; près du bas, le navigateur la ramène alors de lui-même, et ce mouvement se
 * voit. La fiche garde donc la plus grande hauteur qu'elle a eue depuis son ouverture (un blanc en bas, au plus la
 * hauteur d'une carte) ; `chargerPratiquePourModif` la relâche. Avec la carte de l'inscription placée AVANT ce qu'elle
 * gouverne, plus rien ne bouge au-dessus ni en dessous : aucun défilement n'est à rendre.
 */
function calerLaHauteurDeLaFicheMat() {
    const fiche = document.getElementById('conteneurEditionPratique');
    if (fiche && fiche.style && fiche.offsetHeight) fiche.style.minHeight = fiche.offsetHeight + 'px';
}

/** Joue une recomposition, puis rend au défilement l'écart de hauteur du champ touché. Sans champ touché : la joue, c'est tout. */
function garderLaPlaceMat(composer) {
    const champ = champToucheMat;
    const mesurable = !!(champ && champ.isConnected && champ.getBoundingClientRect && champ.offsetParent);
    const avant = mesurable ? champ.getBoundingClientRect().top : 0;
    if (mesurable) calerLaHauteurDeLaFicheMat();
    composer();
    if (!mesurable || !champ.offsetParent) return;
    const ecart = champ.getBoundingClientRect().top - avant;
    if (!ecart) return;
    const defilant = _defilantAutourDeMat(champ);
    if (defilant) defilant.scrollTop += ecart; else window.scrollBy(0, ecart);
}

function _composerInscriptionMat() {
    const carte = document.getElementById('mat-carte-inscription');
    const points = document.getElementById('mat-inscription-points');
    const niveaux = document.getElementById('mat-inscription-niveaux');
    if (!carte || !points || !niveaux) return;
    composerCartesFicheMat();   // « En points » décide aussi de la carte de la structure
    const etat = lireEtatInscriptionMat();
    carte.classList.toggle('u-hide', !etat.offerte);
    // Suite des retouches (4 déc. 2026) : la question vit dans « Système de jetons », sous « Jetons de reprise ». Elle se
    // compose donc AVANT la sortie : la carte de l'inscription peut être absente, la question doit alors l'être aussi.
    document.getElementById('mat-reprise-compte').classList.toggle('u-hide', !etat.repriseCompte);
    document.querySelectorAll('input[name="mat-reprise-compte"]').forEach(r => { r.disabled = etat.repriseCompteVerrouillee; });
    if (!etat.offerte) return;
    // Type « Cumulative » : une case (elle se décoche) ; type « Hybride » : deux choix, dont l'un est toujours coché.
    points.type = etat.caseSeule ? 'checkbox' : 'radio';
    document.getElementById('mat-inscription-niveaux-choix').classList.toggle('u-hide', etat.caseSeule);
    if (!etat.caseSeule) niveaux.checked = !points.checked;
    points.disabled = niveaux.disabled = etat.inscriptionVerrouillee;
    document.getElementById('mat-inscription-figee').classList.toggle('u-hide', !etat.figee);
}

/** À l'ouverture de la fiche : les deux réglages tels que la pratique les porte, puis la carte composée. */
function poserInscriptionMat(pratique) {
    const VSD = window.VueSimpleDonnees;
    if (!VSD) return;
    setCheckbox('mat-inscription-points', VSD.enPoints(pratique));
    setCheckbox('mat-inscription-niveaux', !VSD.enPoints(pratique));
    const compte = VSD.repriseCompte(pratique);
    document.querySelectorAll('input[name="mat-reprise-compte"]').forEach(r => { r.checked = r.value === compte; });
    composerInscriptionMat();
}

/**
 * Écrit les deux réglages dans la pratique (mutée), au geste. Appelée par le mutateur de la fiche.
 * - L'inscription : rien si le type n'inscrit pas au tableau (le champ reste, le tableau ne le lit pas alors), rien si
 *   elle est figée ; sinon le champ seul (`VueSimpleDonnees.ecrireInscription`).
 * - Le résultat qui compte après une reprise : seulement quand le réglage est offert et libre (`etat`).
 * @param {Object} pratique @param {Object} etat - `lireEtatInscriptionMat()`, lu AVANT d'entrer dans la file
 */
function ecrireInscriptionEtRepriseMat(pratique, etat) {
    const VSD = window.VueSimpleDonnees;
    if (!VSD || !etat || !etat.offerte) return;
    if (!etat.inscriptionVerrouillee && !inscriptionFigeeMat(pratique)) {
        VSD.ecrireInscription(pratique.configuration, getCheckbox('mat-inscription-points') ? 'points' : 'niveaux');
    }
    if (etat.repriseCompte && !etat.repriseCompteVerrouillee) {
        const coche = document.querySelector('input[name="mat-reprise-compte"]:checked');
        if (coche) pratique.configuration = VSD.poserRepriseCompte(pratique, coche.value).configuration;
    }
}

/**
 * Les suites d'un enregistrement qui a changé l'un des deux réglages — celles de l'écran simple, par ses fonctions :
 * « Annuler » du tableau oublie son dernier geste ; si « Quel résultat compte après une reprise ? » a changé, les cases
 * qui portent déjà deux résultats sont marquées de nouveau (`VueSimple.remarquerLesReprises` ; aucune copie créée ni retirée).
 * @param {?Object} avant - la pratique enregistrée avant l'écriture
 */
function suitesInscriptionMat(avant) {
    const VSD = window.VueSimpleDonnees;
    const apres = _pratiqueEnregistreeMat();
    if (!VSD || !avant || !apres) return;
    const compteChange = VSD.repriseCompte(avant) !== VSD.repriseCompte(apres);
    if (VSD.enPoints(avant) === VSD.enPoints(apres) && !compteChange) return;
    if (window.invaliderCachePratique) window.invaliderCachePratique();
    if (window.TableauNotation && window.TableauNotation.oublierLeDernierGeste) window.TableauNotation.oublierLeDernierGeste();
    if (compteChange && window.VueSimple && window.VueSimple.remarquerLesReprises) window.VueSimple.remarquerLesReprises(apres, VSD.repriseCompte(apres));
}

/** L'un des deux réglages a bougé : la carte se recompose (« En points » peut faire paraître la reprise), puis la fiche s'enregistre. */
function onInscriptionChangeMat() {
    composerInscriptionMat();
    sauvegarderConfigPratiqueMat();
}
window.onInscriptionChangeMat = onInscriptionChangeMat;
window.etatInscriptionMat = etatInscriptionMat;
window.compositionFicheMat = compositionFicheMat;

/* ===============================
   HANDLERS DU FORMULAIRE (préfixe mat-)
   =============================== */

/**
 * Handler : Changement du type de pratique
 */
function changerTypePratiqueMat() {
    garderLaPlaceMat(_montrerLeTypeChoisiMat);   // fiche composée : l'en-tête, au-dessus du menu, peut changer de hauteur
    sauvegarderConfigPratiqueMat().then(reposerApresChangementDeTypeMat);
}

/** Ce que la fiche montre du type choisi au menu, avant l'enregistrement : sa section, son badge, sa description, sa composition. */
function _montrerLeTypeChoisiMat() {
    const type = getValeurChamp('mat-pratique-type');
    afficherDescriptionTaxonomiqueMat(type);
    afficherConfigurationTypeMat(type);
    relireSortNonRecevableMat(type);   // #1176 : la lecture de la règle suit la famille (une règle choisie reste cochée)
    relireSortNonRemisMat(type);       // #1353 : de même pour le non-remis (montré pour la cumulative seulement)

    // Mettre à jour le badge (comparaison sur la forme canonique ; le select
    // peut encore livrer une valeur legacy tant que le Temps 2 n'est pas fait).
    const badge = document.getElementById('mat-badge-pratique');
    if (badge) {
        const typeCanon = (typeof normaliserIdPratique === 'function' ? normaliserIdPratique(type) : type);
        // 28 nov. 2026 : la famille se déduit des réglages ; le type choisi se pose sur la pratique enregistrée (ses
        // jetons, sa sélection), et l'enregistrement qui suit redit le badge (`rafraichirBadgeFamilleMat`).
        badge.innerHTML = genererBadgeTypePratique(Object.assign({}, _pratiqueEnregistreeMat() || {},
            { pratiques: pratiquesDuType(typeCanon), type: typeCanon }));
    }

    // Mettre à jour la description (ligne 2)
    const descriptionPratique = document.getElementById('mat-description-pratique');
    if (descriptionPratique) {
        // Utiliser la description personnalisée si disponible, sinon la taxonomique
        const descCustom = getValeurChamp('mat-pratique-description');
        descriptionPratique.textContent = descCustom || obtenirDescriptionCourtePratique({ type });
    }

    composerInscriptionMat();   // 2 déc. 2026 : la carte de l'inscription suit le type choisi
}

/**
 * Fiche composée (2 déc. 2026) — après l'enregistrement d'un changement de type vers « Hybride », les deux blocs redisent
 * ce que la pratique ENREGISTRÉE fait (ce que rouvrir la fiche montrerait), et leurs verrous se posent. Avant, la section
 * révélée gardait l'état d'avant le geste. N'écrit rien.
 * @param {boolean} ecrit - le retour de `sauvegarderConfigPratiqueMat`
 */
function reposerApresChangementDeTypeMat(ecrit) {
    const pratique = _pratiqueEnregistreeMat();
    if (!ecrit || !pratique || !window.FicheDeuxBlocs || _typeCanonDuMenuMat() !== 'standards') return;
    poserEtatDeuxBlocsMat(window.FicheDeuxBlocs.etatDepuisConfiguration(pratique.configuration || {}));
    afficherConstructionNoteMat();
}


/**
 * Handler : Mise à jour du nom
 */
async function mettreAJourNomPratiqueMat() {
    const nouveauNom = getValeurChamp('mat-pratique-nom');
    if (!pratiqueEnEditionMateriel) return;

    // #522 — le nom, la description et la discipline sont trois champs voisins
    // du même formulaire : les quitter l'un après l'autre est le geste qui
    // lançait deux enregistrements sur le même instantané.
    // 28 nov. 2026 : un seul écrivain du nom, partagé avec « Renommer » de la bibliothèque.
    const ecrit = await ecrireNomPratiqueDuTrimestre(pratiqueEnEditionMateriel, nouveauNom);

    if (ecrit) {
        // Mettre à jour le titre et la sidebar
        const titre = document.getElementById('mat-titre-pratique');
        if (titre) titre.textContent = nouveauNom;
        await afficherListePratiquesMateriel();
    }
}

/**
 * Handler : Mise à jour de la description
 */
async function mettreAJourDescriptionPratiqueMat() {
    if (!pratiqueEnEditionMateriel) return;

    const nouvelleDescription = getValeurChamp('mat-pratique-description');

    let pratiqueApres = null;
    await modifierEtAnnoncer(cle('pratiquesConfigurables'), (lues) => {
        const configurations = lues || [];
        const index = configurations.findIndex(p => p.id === pratiqueEnEditionMateriel);
        if (index === -1) return undefined;

        configurations[index].description = nouvelleDescription;
        pratiqueApres = configurations[index];
        return configurations;
    }, [], { geste: 'Modifier la pratique' });

    if (pratiqueApres) {
        // Mettre à jour l'en-tête
        const descriptionPratique = document.getElementById('mat-description-pratique');
        if (descriptionPratique) {
            descriptionPratique.textContent = nouvelleDescription || obtenirDescriptionCourtePratique(pratiqueApres);
        }
    }
}

/**
 * Handler : Mise à jour de la discipline
 */
async function mettreAJourDisciplinePratiqueMat() {
    if (!pratiqueEnEditionMateriel) return;

    const discipline = getValeurChamp('mat-pratique-discipline');
    await modifierEtAnnoncer(cle('pratiquesConfigurables'), (lues) => {
        const configurations = lues || [];
        const index = configurations.findIndex(p => p.id === pratiqueEnEditionMateriel);
        if (index === -1) return undefined;

        configurations[index].discipline = discipline;
        return configurations;
    }, [], { geste: 'Modifier la pratique' });
}

/**
 * #1176 (9 nov. 2026) — LA RÈGLE DE LA PRATIQUE POUR UNE COPIE NON RECEVABLE, à l'écran : cochée comme le calcul la lit
 * (`sortCopieNonRecevableDeLaPratique`, registre) ; cachée en dénotation (la note est un jugement saisi) et, depuis le
 * port sur la 1.270 (9 déc. 2026), pour une pratique « Par standards » (type `cibles`, née le 21 nov.) : son calcul
 * (`note-cibles.js`) ne lit pas cette règle, l'écran ne la promet donc pas (question remontée à Grégoire).
 * @param {Object|null} pratique - la pratique enregistrée
 * @param {string} typeCanon - la famille
 */
const FAMILLES_SANS_REGLE_NON_RECEVABLE_MAT = Object.freeze(['denotation', 'cibles']);
function poserSortNonRecevableMat(pratique, typeCanon) {
    const groupe = document.getElementById('mat-sort-non-recevable');
    if (!groupe) return;
    groupe.setAttribute('data-choisi', '');
    groupe.style.display = FAMILLES_SANS_REGLE_NON_RECEVABLE_MAT.includes(typeCanon) ? 'none' : '';
    const configuration = pratique ? (pratique.configuration || pratique.config || null) : null;
    const regle = (typeof window.sortCopieNonRecevableDeLaPratique === 'function')
        ? window.sortCopieNonRecevableDeLaPratique(configuration, typeCanon) : null;
    const ecarter = document.getElementById('mat-sort-non-recevable-ecarter');
    const zero = document.getElementById('mat-sort-non-recevable-zero');
    if (ecarter) ecarter.checked = (regle === 'ecarter');
    if (zero) zero.checked = (regle === 'zero');
}

/** Le type change au formulaire : la règle se relit pour la nouvelle famille, sauf une règle déjà choisie à l'écran. */
function relireSortNonRecevableMat(type) {
    const groupe = document.getElementById('mat-sort-non-recevable');
    if (!groupe || groupe.getAttribute('data-choisi') === '1') return;
    const enregistree = (db.getSync(cle('pratiquesConfigurables'), null) || []).find(p => p.id === pratiqueEnEditionMateriel);
    poserSortNonRecevableMat(enregistree || null, (typeof normaliserIdPratique === 'function') ? normaliserIdPratique(type) : type);
}

/**
 * #1176 — à l'écriture du formulaire : la règle s'écrit au geste seulement (« rien n'est écrit tant que l'utilisateur ne
 * choisit pas », décision 5) ; une règle déjà écrite reste telle quelle quand un autre champ change. Dénotation et
 * « Par standards » : rien.
 */
function appliquerSortNonRecevableMat(configuration, typeCanon) {
    const groupe = document.getElementById('mat-sort-non-recevable');
    const regle = document.querySelector('input[name="mat-sort-non-recevable"]:checked')?.value || null;
    if (!groupe || groupe.getAttribute('data-choisi') !== '1' || FAMILLES_SANS_REGLE_NON_RECEVABLE_MAT.includes(typeCanon)) return;
    if ((window.SORTS_COPIE_NON_RECEVABLE || []).includes(regle)) configuration.sortCopieNonRecevable = regle;
}

/** Le geste sur la règle : marqué, pour que la sauvegarde l'écrive (et rien d'autre ne l'écrit). */
function choisirSortNonRecevableMat() {
    const groupe = document.getElementById('mat-sort-non-recevable');
    if (groupe) groupe.setAttribute('data-choisi', '1');
    return sauvegarderConfigPratiqueMat();
}

/**
 * #1353 (17 déc. 2026) — LA RÈGLE DU NON-REMIS D'UNE CUMULATIVE (#738), à l'écran de la fiche, sur le patron de la copie
 * non recevable ci-dessus : cochée comme le calcul la lit (`sortNonRemisDeLaPratique`, registre : « zero » sans règle
 * écrite) ; cachée pour toute famille qui n'a pas cette règle (le registre rend null), comme à l'assistant.
 * @param {Object|null} pratique - la pratique enregistrée
 * @param {string} typeCanon - la famille
 */
function poserSortNonRemisMat(pratique, typeCanon) {
    const groupe = document.getElementById('mat-sort-non-remis');
    if (!groupe) return;
    groupe.setAttribute('data-choisi', '');
    const configuration = pratique ? (pratique.configuration || pratique.config || null) : null;
    const regle = (typeof window.sortNonRemisDeLaPratique === 'function')
        ? window.sortNonRemisDeLaPratique(configuration, typeCanon) : null;
    groupe.style.display = regle ? '' : 'none';
    const zero = document.getElementById('mat-sort-non-remis-zero');
    const ecarter = document.getElementById('mat-sort-non-remis-ecarter');
    if (zero) zero.checked = (regle === 'zero');
    if (ecarter) ecarter.checked = (regle === 'ecarter');
}

/** Le type change au formulaire : la règle se relit pour la nouvelle famille, sauf une règle déjà choisie à l'écran. */
function relireSortNonRemisMat(type) {
    const groupe = document.getElementById('mat-sort-non-remis');
    if (!groupe) return;
    const typeCanon = (typeof normaliserIdPratique === 'function') ? normaliserIdPratique(type) : type;
    if (groupe.getAttribute('data-choisi') === '1') {
        // Le choix reste coché ; le bloc, lui, suit la famille (il ne promet rien hors de la cumulative).
        groupe.style.display = (typeof window.sortNonRemisDeLaPratique === 'function' && window.sortNonRemisDeLaPratique(null, typeCanon)) ? '' : 'none';
        return;
    }
    const enregistree = (db.getSync(cle('pratiquesConfigurables'), null) || []).find(p => p.id === pratiqueEnEditionMateriel);
    poserSortNonRemisMat(enregistree || null, typeCanon);
}

/**
 * #1353 — à l'écriture du formulaire : la règle s'écrit au geste seulement (rien n'est écrit tant que l'utilisateur ne
 * choisit pas) ; une règle déjà écrite reste telle quelle quand un autre champ change. Hors cumulative : rien.
 */
function appliquerSortNonRemisMat(configuration, typeCanon) {
    const groupe = document.getElementById('mat-sort-non-remis');
    const regle = document.querySelector('input[name="mat-sort-non-remis"]:checked')?.value || null;
    if (!groupe || groupe.getAttribute('data-choisi') !== '1') return;
    if (typeof window.sortNonRemisDeLaPratique !== 'function' || !window.sortNonRemisDeLaPratique(null, typeCanon)) return;
    if ((window.SORTS_NON_REMIS || []).includes(regle)) configuration.sortNonRemis = regle;
}

/** Le geste sur la règle : marqué, pour que la sauvegarde l'écrive (et rien d'autre ne l'écrit). */
function choisirSortNonRemisMat() {
    const groupe = document.getElementById('mat-sort-non-remis');
    if (groupe) groupe.setAttribute('data-choisi', '1');
    return sauvegarderConfigPratiqueMat();
}

/**
 * 1.280, lot 3 (suite de #1353, supposition S-N4 du lot N) — CHANGER LA RÈGLE DU NON-REMIS QUAND DES RÉSULTATS EXISTENT
 * recalcule des notes : avant d'écrire, l'écran le dit et demande une confirmation, sur le patron de la règle du niveau
 * retenu (`confirmerRegleRetenuMat`). La question ne se pose que si la règle cochée diffère de celle que le calcul lit
 * (`sortNonRemisDeLaPratique`) ET que la pratique a au moins une évaluation (`inscriptionFigeeMat`, le verrou de la fiche).
 * « Annuler » n'écrit rien et recoche la règle enregistrée. Textes M2, validés par Grégoire le 17 déc. 2026 ; le titre de
 * la fenêtre reprend celui du bloc (« Un travail non remis »).
 * @param {string} typeCanon - la famille que montre le menu
 * @returns {Promise<boolean>} true pour écrire
 */
const TEXTES_CONFIRMER_NON_REMIS_MAT = Object.freeze({
    titre: 'Un travail non remis',
    message: 'Changer cette règle recalcule la note des élèves qui ont un travail non remis.',
    changer: 'Changer',
    annuler: 'Annuler'
});
async function confirmerSortNonRemisMat(typeCanon) {
    const groupe = document.getElementById('mat-sort-non-remis');
    if (!groupe || groupe.getAttribute('data-choisi') !== '1' || typeof window.sortNonRemisDeLaPratique !== 'function') return true;
    const enregistree = _pratiqueEnregistreeMat();
    if (!enregistree) return true;
    const actuelle = window.sortNonRemisDeLaPratique(enregistree.configuration || enregistree.config || null, typeCanon);
    const choix = document.querySelector('input[name="mat-sort-non-remis"]:checked')?.value || null;
    if (!actuelle || !choix || choix === actuelle || !inscriptionFigeeMat(enregistree)) return true;
    const T = TEXTES_CONFIRMER_NON_REMIS_MAT;
    const oui = (window.uiDialogues && typeof window.uiDialogues.confirmerAction === 'function')
        ? !!(await window.uiDialogues.confirmerAction({ titre: T.titre, message: T.message, texteConfirmer: T.changer, texteAnnuler: T.annuler }))
        : confirm(T.message);
    if (!oui) poserSortNonRemisMat(enregistree, typeCanon);
    return oui;
}

/**
 * Les questions posées AVANT d'écrire, selon la famille (sorties de `sauvegarderConfigPratiqueMat` le 30 nov. 2026, telles
 * quelles pour la dénotation). Rend false pour ne rien écrire.
 * - Dénotation (#717, 2c ; lot N6) : zéro cible ne s'enregistre pas ; retirer une cible cochée change la note. « Annuler »
 *   n'écrit rien et remet la liste enregistrée à l'écran.
 * - Par standards (30 nov. 2026) : changer la règle du niveau retenu peut changer des notes. « Garder la règle actuelle »
 *   n'écrit rien et recoche la règle enregistrée.
 * @param {string} typeCanon - le type canonique que montre le menu
 * @returns {Promise<boolean>}
 */
async function questionsAvantDEcrireMat(typeCanon) {
    if (!(await confirmerSortNonRemisMat(typeCanon))) return false;   // 1.280, lot 3 : cumulative seulement (le registre)
    if (typeCanon === 'cibles') return confirmerRegleRetenuMat();
    if (typeCanon !== 'denotation') return true;
    const enregistree = (db.getSync(cle('pratiquesConfigurables'), null) || []).find(p => p.id === pratiqueEnEditionMateriel);
    const anciennes = (enregistree && enregistree.configuration && enregistree.configuration.objectifs) || [];
    const conteneur = document.getElementById('mat-den-cibles');
    const cibles = window.EditeurCibles.lire(conteneur);
    // Lot N6 : zéro cible ne s'enregistre pas (même règle que l'assistant, lue dans le
    // composant). La liste reste à l'écran telle quelle : c'est là qu'on ajoute la cible.
    const motif = window.EditeurCibles.motifRefus(cibles);
    if (motif) {
        // #1081 (4.31) — le refus est dit par le témoin, là où « Enregistré » aurait paru, et il reste
        // affiché jusqu'à la première cible enregistrée (même clé). Les mots du motif ne changent pas.
        const raison = typeof window.raisonPourTemoin === 'function' ? window.raisonPourTemoin(motif) : motif;
        if (window.temoinEnregistrement) window.temoinEnregistrement.nonEnregistre(raison, 'Modifier la pratique', cle('pratiquesConfigurables'));
        else notifications.erreur('Aucune cible', motif);
        return false;
    }
    if (!(await window.EditeurCibles.confirmerRetraits(pratiqueEnEditionMateriel, anciennes, cibles))) {
        window.EditeurCibles.poser(conteneur, anciennes);
        return false;
    }
    return true;
}

/**
 * Sauvegarde la configuration complète de la pratique
 */
async function sauvegarderConfigPratiqueMat() {
    if (!pratiqueEnEditionMateriel) return;

    // 🆕 FIX #4 (20 jan 2026) : Ne pas sauvegarder pendant le remplissage du formulaire
    if (enChargementFormulaire) {
        return;
    }

    // Phase 4.C : interdire références à des items démo (Plan §3.4)
    const echelleIdCourante = getValeurChamp('mat-echelle-id');
    if (echelleIdCourante && echelleIdCourante !== VALEUR_ECHELLE_INTEGREE_MAT && typeof BibliothequeUI !== 'undefined' && BibliothequeUI.verifierReferencesPasDemo) {
        const violationDemo = BibliothequeUI.verifierReferencesPasDemo([
            { id: echelleIdCourante, collection: 'echellesTemplates', labelType: 'échelle' }
        ], { cible: cle('pratiquesConfigurables') });   // chantier du démo : écrire dans la démo n'est pas refusé
        if (violationDemo) {
            notifications.erreur('Référence démo non autorisée', violationDemo.message);
            // Revert le champ pour que l'utilisateur ne soit pas bloqué
            setValeurChamp('mat-echelle-id', '');
            return;
        }
    }

    // #522 (30 août 2026) — dix champs de ce formulaire portent
    // `data-on-change` vers cette fonction, et les tableaux voisins écrivent la
    // MÊME collection : la lecture, les mutations et l'écriture doivent tenir
    // dans la file par clé. Le corps est extrait tel quel dans
    // `appliquerFormulaireDansCollection`, qui est le mutateur.
    // #717 (2c) et 30 nov. 2026 : les questions AVANT d'écrire (`questionsAvantDEcrireMat`).
    const typeCanonEdite = (typeof normaliserIdPratique === 'function')
        ? normaliserIdPratique(getValeurChamp('mat-pratique-type')) : getValeurChamp('mat-pratique-type');
    if (!(await questionsAvantDEcrireMat(typeCanonEdite))) return false;

    // 2 déc. 2026 : l'état de la carte de l'inscription se lit AVANT la file (le mutateur n'attend rien et ne relit pas la base).
    const pratiqueAvant = _pratiqueEnregistreeMat();
    etatInscriptionAEcrireMat = lireEtatInscriptionMat();
    await modifierEtAnnoncer(cle('pratiquesConfigurables'), appliquerFormulaireDansCollection, [], { geste: 'Modifier la pratique' });
    rendreChainePratique();   // #1149, lot 3b : l'échelle choisie, une conversion vers DEN
    rafraichirBadgeFamilleMat();   // 28 nov. 2026 : un réglage changé (sélection, jetons de reprise) peut changer la famille
    reposerInstantaneJetonsMat();   // jetons séparés (7 déc. 2026) : le témoin suit ce qui est enregistré
    reposerDoubleSeuilApresEcritureMat();   // lots 3 et 4 : une pratique par standards seulement
    etatInscriptionAEcrireMat = null;
    suitesInscriptionMat(pratiqueAvant);   // 2 déc. 2026 : les suites de l'écran simple, si l'un des deux réglages a changé
    poserAvertissementMethodeResteeMat();   // 4 déc. 2026 : réparée, l'avertissement part
    return true;
}

/** L'état de la carte de l'inscription lu par `sauvegarderConfigPratiqueMat` pour le mutateur ; null hors d'un enregistrement. */
let etatInscriptionAEcrireMat = null;

/** La pratique ouverte dans la fiche, telle qu'elle est enregistrée, ou null. */
function _pratiqueEnregistreeMat() {
    if (!pratiqueEnEditionMateriel) return null;
    return (db.getSync(cle('pratiquesConfigurables'), null) || []).find(p => p && p.id === pratiqueEnEditionMateriel) || null;
}

/** Familles par réglages (28 nov. 2026) — le badge de la fiche redit la famille déduite de la pratique enregistrée. */
function rafraichirBadgeFamilleMat() {
    const badge = document.getElementById('mat-badge-pratique');
    const pratique = _pratiqueEnregistreeMat();
    // Fiche composée : l'en-tête peut changer de hauteur avec la famille ; le champ touché garde sa place.
    garderLaPlaceMat(() => {
        // security-ok : `genererBadgeTypePratique` ne rend que des sigles et des phrases du registre.
        if (badge && pratique) badge.innerHTML = genererBadgeTypePratique(pratique);
        rafraichirPhraseJetonsHybrideMat();
    });
}

/**
 * Décision de Grégoire (28 nov. 2026, 10 h 10) — LES JETONS DE REPRISE RENDENT-ILS CETTE PRATIQUE HYBRIDE ? Vrai quand sa
 * famille déduite (`familleDeduiteDeLaPratique`, registre : la seule règle) le dit (`hybrideParReprises`), seules ou à côté
 * d'un bloc retenu (la phrase reste vraie). Faux pour des jetons de délai seuls, pour des jetons éteints, et pour une PAN,
 * dont la famille ne change pas (aucun motif). Pure.
 * @param {?object} famille - le retour de `familleDeduiteDeLaPratique`
 */
function jetonsRendentHybrideMat(famille) {
    return !!(famille && famille.hybrideParReprises);
}

/**
 * La pratique telle que la fiche la montre EN CE MOMENT, pour en déduire la famille : la pratique enregistrée, avec le type
 * du menu et le bloc de jetons des champs. Jetons réglés ailleurs (assistant, import) : les champs sont inertes, la pratique
 * enregistrée dit tout. Lecture seule.
 */
function pratiqueSelonLaFicheMat() {
    const enregistree = _pratiqueEnregistreeMat();
    if (!enregistree) return null;
    if (jetonsReglesAilleurs(enregistree)) return enregistree;
    const type = getValeurChamp('mat-pratique-type') || enregistree.type;
    const typeCanon = (typeof normaliserIdPratique === 'function') ? normaliserIdPratique(type) : type;
    return Object.assign({}, enregistree, { type: typeCanon, pratiques: pratiquesDuType(typeCanon), jetons: lireBlocJetonsMat() });
}

/**
 * La phrase sous la case des jetons (« Avec des jetons de reprise, ta pratique est hybride : une note peut être révisée. »,
 * texte de Grégoire, posé dans index.html) : montrée ou cachée selon l'état des champs, en direct. Le nom de la pratique ne
 * change jamais : l'application ne renomme rien.
 */
function rafraichirPhraseJetonsHybrideMat() {
    const phrase = document.getElementById('mat-jetons-famille-hybride');
    if (!phrase) return;
    const pratique = pratiqueSelonLaFicheMat();
    const famille = (pratique && typeof familleDeduiteDeLaPratique === 'function') ? familleDeduiteDeLaPratique(pratique) : null;
    phrase.classList.toggle('u-hide', !jetonsRendentHybrideMat(famille));
    composerInscriptionMat();   // 2 déc. 2026 : « Quel résultat compte après une reprise ? » suit la même déduction
}

/**
 * UN TYPE RENDU APRÈS LA DÉNOTATION NE GARDE PAS LA MÉTHODE DU JUGEMENT (3 déc. 2026, tranché par Grégoire : un défaut).
 * La dénotation pose `calcul_note: { methode: 'jugement_global' }` à la racine, et le moteur lit cette méthode AVANT la
 * famille (`methodeDeCalculDeLaPratique`, registre). Restée sous un autre type, elle faisait calculer la note comme un
 * jugement : mesuré, une cumulative dont les copies donnent 86 n'avait plus aucune note. Le champ part : la méthode
 * redevient celle de la famille. Toute autre méthode portée reste (celle d'un modèle, de l'assistant).
 * ⚠ La SOURCE seulement : une pratique déjà dans cet état n'est réécrite que par un enregistrement de sa fiche, donc par
 * un geste de la personne (`poserAvertissementMethodeResteeMat` le lui dit).
 */
function rendreLaMethodeALaFamilleMat(pratique, typeCanon) {
    const portee = pratique && pratique.calcul_note;
    if (typeCanon && typeCanon !== 'denotation' && portee && portee.methode === 'jugement_global') delete pratique.calcul_note;
}

/**
 * LA PRATIQUE EST-ELLE RESTÉE EN MÉTHODE DU JUGEMENT SOUS UN AUTRE TYPE ? (4 déc. 2026) La règle de reconnaissance du
 * stock : `calcul_note.methode === 'jugement_global'` alors que le type (`type`, sinon `configuration.type`) n'est pas la
 * dénotation. Une pratique sans type n'est pas jugée. Fonction pure : elle ne lit que la pratique reçue.
 */
function pratiqueResteeEnMethodeDuJugement(pratique) {
    const p = pratique || {};
    const type = p.type || (p.configuration || {}).type;
    if (!type || !p.calcul_note || p.calcul_note.methode !== 'jugement_global') return false;
    return (typeof normaliserIdPratique === 'function' ? normaliserIdPratique(type) : type) !== 'denotation';
}

// Mots DÉCIDÉS par Grégoire le 4 déc. 2026, mot pour mot (ils remplacent ceux que la session avait proposés). Textes fixes :
// aucune donnée de la personne n'y entre.
const MOTS_METHODE_RESTEE = {
    // Types « Cumulative » et « Par spécifications » (et tout type qui n'est pas l'hybride) : la note attend le jugement.
    titre: 'Cette pratique calcule encore comme une dénotation.',
    texte: 'Elle a déjà eu le type «\u00a0Dénotation\u00a0», puis en a reçu un autre. '
        + 'Depuis, sa note attend ton jugement au lieu de se calculer\u00a0: tes étudiant·es n’ont pas de note, ou gardent celle d’un ancien jugement. '
        + 'Touche «\u00a0Réparer cette pratique\u00a0»\u00a0: la note se calculera selon le type affiché. '
        + 'Aucune évaluation n’est modifiée.',
    // Type hybride (`standards`), mesuré au navigateur le 4 déc. : la note reste juste (la famille calcule), seul l'onglet
    // « Jugement » du profil reste offert. Dire « pas de note » y serait faux : la fiche a donc deux textes.
    titreHybride: 'Cette pratique garde une trace de la dénotation.',
    texteHybride: 'Sa note est juste, mais le profil de tes étudiant·es montre encore un onglet «\u00a0Jugement\u00a0» qui ne sert plus. '
        + 'Touche «\u00a0Réparer cette pratique\u00a0»\u00a0: l’onglet partira. '
        + 'Aucune évaluation n’est modifiée.',
    bouton: 'Réparer cette pratique'
};

/** Les mots de l'avertissement selon le type : en hybride la note est juste, ailleurs elle attend le jugement. */
function motsDeLaMethodeRestee(pratique) {
    const p = pratique || {};
    const type = p.type || (p.configuration || {}).type;
    const hybride = (typeof normaliserIdPratique === 'function' ? normaliserIdPratique(type) : type) === 'standards';
    return hybride
        ? { titre: MOTS_METHODE_RESTEE.titreHybride, texte: MOTS_METHODE_RESTEE.texteHybride, bouton: MOTS_METHODE_RESTEE.bouton }
        : { titre: MOTS_METHODE_RESTEE.titre, texte: MOTS_METHODE_RESTEE.texte, bouton: MOTS_METHODE_RESTEE.bouton };
}

/**
 * L'AVERTISSEMENT EN TÊTE DE LA FICHE (4 déc. 2026) : il paraît quand la pratique ENREGISTRÉE est dans cet état, et part
 * dès qu'elle ne l'est plus. Il n'écrit rien : seul le geste « Réparer cette pratique » enregistre la fiche.
 */
function poserAvertissementMethodeResteeMat() {
    const hote = document.getElementById('mat-avertissement-methode-restee');
    if (!hote) return;
    const enregistree = _pratiqueEnregistreeMat();
    const restee = pratiqueResteeEnMethodeDuJugement(enregistree);
    const mots = motsDeLaMethodeRestee(enregistree);
    hote.innerHTML = restee
        ? `<strong>${echapperHtml(mots.titre)}</strong> ${echapperHtml(mots.texte)}`
            + `<p class="u-mt-10" style="margin-bottom: 0"><button type="button" class="btn btn-principal" data-action="reparerMethodeResteeMat">${echapperHtml(mots.bouton)}</button></p>`
        : '';
    hote.classList.toggle('u-hide', !restee);
}

/** Le geste de la personne : la fiche s'enregistre telle qu'elle est affichée, et la méthode restée part avec (`rendreLaMethodeALaFamilleMat`). */
function reparerMethodeResteeMat() {
    return sauvegarderConfigPratiqueMat();
}

/**
 * Applique les champs du formulaire à la pratique en édition.
 *
 * ⚠ C'est le MUTATEUR de `db.modifier` : il reçoit la collection lue DANS la
 * file et rend celle à écrire — ou `undefined` pour ne rien écrire du tout.
 * Il lit le DOM, mais n'attend rien : la file ne doit pas rester ouverte sur
 * une opération asynchrone.
 *
 * @param {Array|null} lues - la collection lue par la file
 * @returns {Array|undefined} la collection à écrire, ou `undefined` (refus)
 */
function appliquerFormulaireDansCollection(lues) {
    const configurations = lues || [];
    const index = configurations.findIndex(p => p.id === pratiqueEnEditionMateriel);

    if (index === -1) {
        console.warn('[pratiques-gestion] ⚠️ Pratique en édition introuvable:', pratiqueEnEditionMateriel);
        return undefined;
    }

    poserLaFormeCanoniqueMat(configurations[index]);   // #465 : avant toute écriture

    const type = getValeurChamp('mat-pratique-type');
    // NB (A-2 4c) : on persiste `type` tel quel (legacy tant que le select n'est
    // pas canonisé au Temps 2, fusionné avec 4d). typeCanon ne sert qu'aux
    // comparaisons internes, qui restent ainsi correctes legacy OU migré.
    configurations[index].type = type;
    // 1er déc. 2026 : une pratique qui porte aussi `configuration.type` (la démo, ses copies, la vue simple) le garde
    // égal à `type`. Sinon, un type changé ici laissait l'ancien dessous, que la désignation de la pratique active lit
    // en premier (`designerPratiqueActive`) : deux familles pour une pratique. Écrit au geste, comme `type`.
    if (configurations[index].configuration && configurations[index].configuration.type !== undefined && type) {
        configurations[index].configuration.type = type;
    }
    const typeCanon = (typeof normaliserIdPratique === 'function' ? normaliserIdPratique(type) : type);
    rendreLaMethodeALaFamilleMat(configurations[index], typeCanon);

    // Affichage note
    configurations[index].affichageNote =
        document.querySelector('input[name="mat-affichage-note"]:checked')?.value || 'complet';

    // Mettre à jour pratiques[]
    configurations[index].pratiques = pratiquesDuType(typeCanon);

    // Initialiser la configuration si absente
    if (!configurations[index].configuration) {
        configurations[index].configuration = {};
    }

    // Toggle Provisoire/Finale (pilote le titre du bloc Note dans le PDF rétroaction
    // via construireNoteProvisoire → renderRangeeNote).
    configurations[index].configuration.notesFinales = getCheckbox('mat-notes-finales');

    appliquerSortNonRecevableMat(configurations[index].configuration, typeCanon);   // #1176 : au geste seulement
    appliquerSortNonRemisMat(configurations[index].configuration, typeCanon);       // #1353 : au geste seulement

    // Sauvegarder selon le type (comparaison canonique)
    if (typeCanon === 'standards') {
        // Calcul hybride unique (29 nov. 2026) — les deux cartes de « Construction de la note » sont la SEULE saisie :
        // `FicheDeuxBlocs.ecrireDansConfiguration` en tire `portfolio` et `categories`.
        // #435 : le portfolio est LA configuration STD, toujours écrite (plus de branche « par objectifs »).
        // #900 (lot N6) : `varianteCalcul` n'est plus écrite ; une pratique qui la porte la garde (on n'efface pas).
        // ⚠ Les règles de conformité (`portfolio.reglesConformite`) n'ont aucun champ dans la fiche : elles restent où
        // elles sont. Avant le 29 nov., cet enregistrement les effaçait sans le dire.
        {
            const portfolioAvant = configurations[index].configuration.portfolio;
            window.FicheDeuxBlocs.ecrireDansConfiguration(configurations[index].configuration, lireEtatDeuxBlocsMat(),
                parseInt(getValeurChamp('mat-portfolio-minimum')) || 7);
            _garderLesChampsSansLecteur(configurations[index].configuration.portfolio, portfolioAvant);
        }

        // (#435 : la branche de sauvegarde « Par objectifs » est retirée avec le
        //  mode. Une config legacy `parObjectifs` déjà stockée n'est NI relue NI
        //  réécrite ici — elle reste inerte tant que l'utilisateur ne sauvegarde
        //  pas, et la normalisation d'ouverture l'a signalée en console.)
    } else if (typeCanon === 'specifications') {
        const seuilSaisi = parseInt(getValeurChamp('mat-spec-seuil'));   // #935 : défaut 100, un 0 reste 0
        configurations[index].configuration.seuilAcceptable = Number.isFinite(seuilSaisi) ? seuilSaisi : 100;
        // typesTravaux et forfaits sont gérés par leurs propres fonctions
    } else if (typeCanon === 'denotation') {
        // #343-T1 — DEN éditée inline. MÊME forme de config que la création assistant
        // (creerPratiqueV2) : la note finale reste un jugement saisi ; cibles = critères
        // explicites ; échelle/grille = rétroaction (n'entrent pas dans le calcul).
        // #717 : chaque cible garde l'id reçu à sa création (EditeurCibles).
        const cibles = window.EditeurCibles.lire(document.getElementById('mat-den-cibles'));
        configurations[index].configuration.type = 'denotation';
        configurations[index].configuration.modeDEN = 'eliminee';
        configurations[index].configuration.objectifs = cibles;
        configurations[index].configuration.suggestion = { methode: getValeurChamp('mat-den-suggestion') || 'mode' };
        configurations[index].configuration.grilleId = getValeurChamp('mat-den-grille') || null;
        // Le moteur DEN se déclenche sur calcul_note.methode='jugement_global' (racine,
        // skill §8/§10) ; on le pose pour rester valide à l'édition ET à une conversion vers DEN.
        configurations[index].calcul_note = { methode: 'jugement_global' };
    }

    // Lots 3 et 4 « Par standards » : le double seuil (`notesFinales` est écrit plus haut, pour tous) ; la règle du niveau
    // retenu (30 nov. 2026), seulement si elle a changé.
    ecrireDoubleSeuilParStandardsMat(configurations[index], typeCanon);
    ecrireRegleRetenuParStandardsMat(configurations[index], typeCanon);

    // 2 déc. 2026 : l'inscription des résultats, et le résultat qui compte après une reprise (les champs de l'écran simple).
    ecrireInscriptionEtRepriseMat(configurations[index], etatInscriptionAEcrireMat);

    // Échelle
    // Lot 1 « Par standards » : l'échelle et son niveau « sans donnée » vont ensemble et se choisissent dans
    // l'assistant ; la carte de l'échelle est masquée pour cette pratique, et le formulaire ne la réécrit pas.
    // 3 déc. 2026 : une échelle intégrée à la pratique (son option n'est pas un id) laisse `echelleId` tel qu'il est.
    const echelleDuMenu = getValeurChamp('mat-echelle-id');
    if (typeCanon !== 'cibles' && echelleDuMenu !== VALEUR_ECHELLE_INTEGREE_MAT) configurations[index].configuration.echelleId = echelleDuMenu;

    // Système de jetons
    // #853 (relecture de Cowork) : jetons réglés ailleurs (assistant, import) → le moteur ne lit pas le
    // bloc plat ; on n'en fabrique pas un qu'il ignorerait (cause profonde : #854).
    // 28 nov. 2026 (décision de Grégoire, 8 h 42) : une pratique SANS bloc de jetons n'en reçoit un que si l'enseignant·e
    // a touché aux jetons depuis l'ouverture de la fiche (`blocJetonsAEcrireMat`). Enregistrer un champ voisin n'écrit rien.
    const blocJetons = jetonsReglesAilleurs(configurations[index]) ? undefined
        : blocJetonsAEcrireMat(configurations[index].jetons, lireBlocJetonsMat(), instantaneJetonsMat);
    if (blocJetons) {
    const jetonsAvant = configurations[index].jetons || {};
    configurations[index].jetons = blocJetons;
    // #900 (lot N6) : les cases « actif » du délai et de la reprise sont retirées (aucun lecteur) ; une
    // pratique qui porte leurs valeurs les garde — on cesse d'écrire, on n'efface pas.
    for (const cleMorte of ['delaiActif', 'repriseActif']) {
        if (jetonsAvant[cleMorte] !== undefined) configurations[index].jetons[cleMorte] = jetonsAvant[cleMorte];
    }
    }

    // 🆕 Beta 95.4 : Ajouter contributeur si l'utilisateur actif n'est pas l'auteur
    if (typeof ajouterContributeurSiNecessaire === 'function') {
        configurations[index] = ajouterContributeurSiNecessaire(configurations[index]);
    }

    // L'écriture est faite par la file, qui écrit dans les deux stores.
    // ⚠ L'ancien repli `catch → db.setSync` est retiré avec elle : réécrire la
    // collection hors de la file après un échec d'écriture y remettrait
    // exactement l'instantané que la file sert à ne plus perdre.
    return configurations;
}

/* ===============================
   ÉCHELLES DE PERFORMANCE
   =============================== */

/**
 * Charge le dropdown des échelles
 * ✅ FIX (10 jan 2026) : N'affiche que les échelles dans la sidebar (dansBibliotheque !== false)
 */
async function chargerDropdownEchellesMat() {
    const select = document.getElementById('mat-echelle-id');
    if (!select) return;

    let echelles = [];
    try {
        const toutesEchelles = await db.get(cle('echellesTemplates')) || [];
        // Filtrer pour n'afficher que les échelles dans la sidebar
        echelles = toutesEchelles.filter(e => e.dansBibliotheque !== false);
    } catch (e) {
        echelles = [];
    }

    let html = '<option value="">-- Sélectionner une échelle --</option>';
    echelles.forEach(e => {
        html += `<option value="${echapperHtml(e.id)}">${echapperHtml(e.nom || 'Sans nom')}</option>`;
    });

    select.innerHTML = html;
}

/**
 * #343-T1 — Peuple le sélecteur de grille de la section DEN (rétroaction optionnelle).
 * Modelé sur chargerDropdownEchellesMat. Grilles depuis `grillesTemplates`.
 */
async function chargerDropdownGrillesMat() {
    const select = document.getElementById('mat-den-grille');
    if (!select) return;

    let grilles = [];
    try {
        const toutes = await db.get(cle('grillesTemplates')) || [];
        grilles = toutes.filter(g => g.dansBibliotheque !== false);
    } catch (e) {
        grilles = [];
    }

    let html = '<option value="">— Aucune —</option>';
    grilles.forEach(g => {
        html += `<option value="${echapperHtml(g.id)}">${echapperHtml(g.nom || 'Sans nom')}</option>`;
    });

    select.innerHTML = html;
}

/**
 * Affiche l'aperçu de l'échelle sélectionnée
 */
async function afficherPreviewEchelleMat() {
    const echelleId = getValeurChamp('mat-echelle-id');
    const preview = document.getElementById('mat-preview-echelle');
    const contenu = document.getElementById('mat-preview-echelle-contenu');

    if (!preview || !contenu) return;

    if (!echelleId) {
        preview.classList.add('u-hide');
        return;
    }

    let echelles = [];
    try {
        echelles = await db.get(cle('echellesTemplates')) || [];
    } catch (e) {
        echelles = [];
    }

    const echelle = echelles.find(e => e.id === echelleId);
    if (!echelle || !echelle.niveaux) {
        preview.classList.add('u-hide');
        return;
    }

    let html = '';
    echelle.niveaux.forEach(n => {
        html += `<div style="margin-bottom: 4px;"><span style="font-weight: 600;">${echapperHtml(n.code || n.nom)}</span>: ${echapperHtml(n.nom)}</div>`;
    });

    contenu.innerHTML = html;
    preview.classList.remove('u-hide');

    // 🆕 FIX #4 (20 jan 2026) : NE PAS sauvegarder ici !
    // Cette fonction est appelée pendant remplirFormulairePratique()
    // Sauvegarder à ce moment écrase les valeurs avec les défauts du formulaire
    // La sauvegarde se fait via les onchange des champs individuels
}

/**
 * 🆕 Beta 95.7 : Peuple le dropdown "Note maximale" avec les niveaux de l'échelle sélectionnée
 * Utilise db.getSync() pour être synchrone (compatible avec remplirFormulairePratique)
 */
function peuplerDropdownNoteMaximaleMat() {
    const select = document.getElementById('mat-ciblee-plafond');
    if (!select) return;

    const echelleId = getValeurChamp('mat-echelle-id');

    if (!echelleId) {
        select.innerHTML = '<option value="">— Sélectionner l\'échelle d\'abord —</option>';
        return;
    }

    const echelles = db.getSync(cle('echellesTemplates'), []);
    const echelle = echelles.find(e => e.id === echelleId);

    if (!echelle || !echelle.niveaux) {
        select.innerHTML = '<option value="">— Échelle sans niveaux —</option>';
        return;
    }

    // Construire les options avec code et nom
    let html = '<option value="">— Sélectionner —</option>';
    echelle.niveaux.forEach(n => {
        const label = n.code ? `${n.code} (${n.nom})` : n.nom;
        const value = n.code || n.nom;
        html += `<option value="${echapperHtml(value)}">${echapperHtml(label)}</option>`;
    });

    select.innerHTML = html;
}

/* ===============================
   PAN-SPÉCIFICATIONS : Types de travaux
   =============================== */

/**
 * Affiche la liste des types de travaux
 */
function afficherTypesTravauxMat(typesTravaux) {
    const conteneur = document.getElementById('mat-spec-types-travaux-liste');
    if (!conteneur) return;

    if (!typesTravaux || typesTravaux.length === 0) {
        conteneur.innerHTML = '<p style="color: var(--gris-clair); font-style: italic;">Aucun type de production défini</p>';
        return;
    }

    let html = '<table class="table-bordures" style="width: 100%;">';
    html += '<thead><tr><th>Nom</th><th>Description</th><th style="width: 80px;">Actions</th></tr></thead>';
    html += '<tbody>';

    typesTravaux.forEach((t, index) => {
        html += `
            <tr>
                <td><input type="text" class="controle-form" value="${echapperHtml(t.nom || '')}" data-on-change="modifierTypeTravailMatHandler" data-mat-index="${index}" data-champ="nom"></td>
                <td><input type="text" class="controle-form" value="${echapperHtml(t.description || '')}" data-on-change="modifierTypeTravailMatHandler" data-mat-index="${index}" data-champ="description"></td>
                <td style="text-align: center;">
                    ${corbeilleMat('supprimerTypeTravailMat', index, 'Supprimer ce type de travail')}
                </td>
            </tr>
        `;
    });

    html += '</tbody></table>';
    conteneur.innerHTML = html;
}

// #522 (30 août 2026) — LA COURSE DE #510, SUR LA CLÉ DES PRATIQUES.
//
// Les éditeurs qui suivent lisaient la collection entière, y changeaient une
// valeur et la réécrivaient entière. Or leurs champs portent `data-on-change` :
// le `change` part AU BLUR, donc au moment précis où l'on clique dans la
// cellule voisine. Deux enregistrements coup sur coup lisaient le même
// instantané, et le second réécrivait la collection SANS la modification du
// premier — sans erreur et sans message.
//
// ⚠⚠ ET `getSync` NE PROTÉGEAIT PAS, contrairement à ce que « lecture
// synchrone » laisse croire : dans `db.set`, l'écriture IndexedDB est ATTENDUE
// avant le rafraîchissement de localStorage. Pendant tout cet aller-retour,
// `getSync` rend encore l'ANCIENNE valeur. La fenêtre est étroite, et réelle.
//
// `db.modifier` sérialise la séquence entière PAR CLÉ (cf. db.js) — ce qui
// couvre aussi deux éditeurs DIFFÉRENTS du même écran (un type de travail et un
// forfait) qui écrivent la même collection.
// ⚠ Le mutateur rend `undefined` pour ANNULER l'écriture : une pratique ou un
// index introuvable ne doit pas réécrire la collection telle quelle.
async function ajouterTypeTravailMat() {
    if (!pratiqueEnEditionMateriel) return;

    let typesApres = null;
    await modifierEtAnnoncer(cle('pratiquesConfigurables'), (lues) => {
        const configurations = lues || [];
        const index = configurations.findIndex(p => p.id === pratiqueEnEditionMateriel);
        if (index === -1) return undefined;

        if (!configurations[index].configuration) configurations[index].configuration = {};
        if (!configurations[index].configuration.typesTravaux) configurations[index].configuration.typesTravaux = [];

        const nouveauId = configurations[index].configuration.typesTravaux.length + 1;
        configurations[index].configuration.typesTravaux.push({
            id: nouveauId,
            nom: `Type ${nouveauId}`,
            description: ''
        });

        typesApres = configurations[index].configuration.typesTravaux;
        return configurations;
    }, [], { geste: 'Modifier la pratique' });

    if (typesApres) afficherTypesTravauxMat(typesApres);
}

async function modifierTypeTravailMat(indexType, propriete, valeur) {
    if (!pratiqueEnEditionMateriel) return;

    await modifierEtAnnoncer(cle('pratiquesConfigurables'), (lues) => {
        const configurations = lues || [];
        const index = configurations.findIndex(p => p.id === pratiqueEnEditionMateriel);
        if (index === -1) return undefined;

        // ⚠ Les bornes du type, pas seulement l'existence du tableau : sans ce
        // test, un index hors bornes levait une TypeError (le banc l'a attrapé).
        const types = configurations[index].configuration?.typesTravaux;
        if (!types || !types[indexType]) return undefined;

        types[indexType][propriete] = valeur;
        return configurations;
    }, [], { geste: 'Modifier la pratique' });
}

/**
 * #1081 (4.169) — la corbeille commune (`boutonRetirerBloc`, ui-blocs.js) dans les deux tableaux du matériel
 * (types de travaux, ensembles), à la place du bouton rouge plein. Même garde que `grilles.js`.
 */
function corbeilleMat(action, index, titre) {
    return (typeof window.boutonRetirerBloc === 'function')
        ? window.boutonRetirerBloc({ action: action, param: index, titre: titre }) : '';
}

/**
 * #1015 (11 oct. 2026) — un type de travail entre dans la note des spécifications : s'il porte
 * déjà des notes (une évaluation porte sur une production de ce type), le codex est proposé
 * avant de le retirer, comme pour un critère ou un niveau (#1007, lot 2b). Un forfait, lui,
 * fixe la note de quiconque a des travaux de ses types : il porte des notes dès qu'un des
 * types de la pratique en porte. Lecture seule.
 */
function _typesPortentDesNotes(types) {
    return typeof window.ligneEmployeeParUneEvaluation === 'function'
        && (types || []).some(t => t && window.ligneEmployeeParUneEvaluation({ typeTravail: t }));
}

function _pratiqueEnEditionLue() {
    return (db.getSync(cle('pratiquesConfigurables'), []) || []).find(p => p && p.id === pratiqueEnEditionMateriel) || null;
}

async function supprimerTypeTravailMat(indexType) {
    if (!pratiqueEnEditionMateriel) return;
    const typeLu = ((_pratiqueEnEditionLue() || {}).configuration?.typesTravaux || [])[indexType];
    const porteDesNotes = !!typeLu && _typesPortentDesNotes([typeLu]);
    if (porteDesNotes && typeof Codex !== 'undefined' && !(await Codex.proposerAvantSuppression('typeTravail'))) return;

    let typesApres = null;
    await modifierEtAnnoncer(cle('pratiquesConfigurables'), (lues) => {
        const configurations = lues || [];
        const index = configurations.findIndex(p => p.id === pratiqueEnEditionMateriel);
        if (index === -1 || !configurations[index].configuration?.typesTravaux) return undefined;
        // #1015 — relu après l'attente : si la ligne a changé pendant la fenêtre, rien n'est retiré.
        if (typeLu && JSON.stringify(configurations[index].configuration.typesTravaux[indexType]) !== JSON.stringify(typeLu)) return undefined;

        configurations[index].configuration.typesTravaux.splice(indexType, 1);
        typesApres = configurations[index].configuration.typesTravaux;
        return configurations;
    }, [], { geste: 'Modifier la pratique' });

    if (typesApres) afficherTypesTravauxMat(typesApres);
}

/* ===============================
   PAN-SPÉCIFICATIONS : Forfaits
   =============================== */

/**
 * Affiche la table des forfaits
 */
function afficherForfaitsMat(forfaits, typesTravaux) {
    const conteneur = document.getElementById('mat-spec-forfaits-liste');
    if (!conteneur) return;

    if (!forfaits || forfaits.length === 0) {
        conteneur.innerHTML = '<p style="color: var(--gris-clair); font-style: italic;">Aucun ensemble défini</p>';
        return;
    }

    let html = '<table class="table-bordures" style="width: 100%;">';
    html += '<thead><tr><th>Lettre</th><th>Note (%)</th>';

    typesTravaux.forEach(t => {
        html += `<th>${echapperHtml(t.nom)}</th>`;
    });

    html += '<th style="width: 80px;">Actions</th></tr></thead>';
    html += '<tbody>';

    forfaits.forEach((f, index) => {
        html += `<tr>
            <td><input type="text" class="controle-form" value="${echapperHtml(f.lettre || '')}" style="width: 50px;" data-on-change="modifierForfaitMatHandler" data-mat-index="${index}" data-champ="lettre"></td>
            <td><input type="number" class="controle-form" value="${f.note || 0}" style="width: 60px;" data-on-change="modifierForfaitMatHandler" data-mat-index="${index}" data-champ="note"></td>`;

        typesTravaux.forEach(t => {
            const quantite = f.travaux?.[t.id] || 0;
            html += `<td><input type="number" class="controle-form" value="${quantite}" style="width: 50px;" min="0" data-on-change="modifierTravailForfaitMatHandler" data-mat-index="${index}" data-type-id="${t.id}"></td>`;
        });

        html += `<td style="text-align: center;">${corbeilleMat('supprimerForfaitMat', index, 'Supprimer cet ensemble')}</td></tr>`;
    });

    html += '</tbody></table>';
    conteneur.innerHTML = html;
}

async function ajouterForfaitMat() {
    if (!pratiqueEnEditionMateriel) return;

    let apres = null;
    await modifierEtAnnoncer(cle('pratiquesConfigurables'), (lues) => {
        const configurations = lues || [];
        const index = configurations.findIndex(p => p.id === pratiqueEnEditionMateriel);
        if (index === -1) return undefined;

        if (!configurations[index].configuration) configurations[index].configuration = {};
        if (!configurations[index].configuration.forfaits) configurations[index].configuration.forfaits = [];

        const nouveauId = configurations[index].configuration.forfaits.length + 1;
        configurations[index].configuration.forfaits.push({
            id: nouveauId,
            lettre: String.fromCharCode(64 + nouveauId),
            note: 100 - (nouveauId - 1) * 10,
            travaux: {}
        });

        apres = configurations[index].configuration;
        return configurations;
    }, [], { geste: 'Modifier la pratique' });

    if (apres) afficherForfaitsMat(apres.forfaits, apres.typesTravaux || []);
}

async function modifierForfaitMat(indexForfait, propriete, valeur) {
    if (!pratiqueEnEditionMateriel) return;

    if (propriete === 'note') valeur = parseInt(valeur) || 0;
    await modifierEtAnnoncer(cle('pratiquesConfigurables'), (lues) => {
        const configurations = lues || [];
        const index = configurations.findIndex(p => p.id === pratiqueEnEditionMateriel);
        if (index === -1) return undefined;

        const forfaits = configurations[index].configuration?.forfaits;
        if (!forfaits || !forfaits[indexForfait]) return undefined;

        forfaits[indexForfait][propriete] = valeur;
        return configurations;
    }, [], { geste: 'Modifier la pratique' });
}

async function modifierTravailForfaitMat(indexForfait, typeTravailId, valeur) {
    if (!pratiqueEnEditionMateriel) return;

    const quantite = parseInt(valeur) || 0;
    await modifierEtAnnoncer(cle('pratiquesConfigurables'), (lues) => {
        const configurations = lues || [];
        const index = configurations.findIndex(p => p.id === pratiqueEnEditionMateriel);
        if (index === -1) return undefined;

        const forfaits = configurations[index].configuration?.forfaits;
        if (!forfaits || !forfaits[indexForfait]) return undefined;

        if (!forfaits[indexForfait].travaux) forfaits[indexForfait].travaux = {};
        forfaits[indexForfait].travaux[typeTravailId] = quantite;
        return configurations;
    }, [], { geste: 'Modifier la pratique' });
}

async function supprimerForfaitMat(indexForfait) {
    if (!pratiqueEnEditionMateriel) return;
    const configLue = (_pratiqueEnEditionLue() || {}).configuration || {};
    const porteDesNotes = !!(configLue.forfaits || [])[indexForfait] && _typesPortentDesNotes(configLue.typesTravaux);
    if (porteDesNotes && typeof Codex !== 'undefined' && !(await Codex.proposerAvantSuppression('forfait'))) return;

    let apres = null;
    await modifierEtAnnoncer(cle('pratiquesConfigurables'), (lues) => {
        const configurations = lues || [];
        const index = configurations.findIndex(p => p.id === pratiqueEnEditionMateriel);
        if (index === -1 || !configurations[index].configuration?.forfaits) return undefined;
        // #1015 — relu après l'attente : si la ligne a changé pendant la fenêtre, rien n'est retiré.
        const forfaitLu = (configLue.forfaits || [])[indexForfait];
        if (forfaitLu && JSON.stringify(configurations[index].configuration.forfaits[indexForfait]) !== JSON.stringify(forfaitLu)) return undefined;

        configurations[index].configuration.forfaits.splice(indexForfait, 1);
        apres = configurations[index].configuration;
        return configurations;
    }, [], { geste: 'Modifier la pratique' });

    if (apres) afficherForfaitsMat(apres.forfaits, apres.typesTravaux || []);
}

/* ===============================
   MISE À JOUR DES CHAMPS
   =============================== */

async function mettreAJourNomPratique(nouveauNom) {
    if (!pratiqueEnEditionMateriel) return;

    let ecrit = false;
    await db.modifier(cle('pratiquesConfigurables'), (lues) => {
        const configurations = lues || [];
        const index = configurations.findIndex(p => p.id === pratiqueEnEditionMateriel);
        if (index === -1) return undefined;

        configurations[index].nom = nouveauNom;
        ecrit = true;
        return configurations;
    }, []);

    if (ecrit) {
        // Mettre à jour le titre dans l'interface
        const titre = document.getElementById('titreEditionPratique');
        if (titre) titre.textContent = nouveauNom;

        // Rafraîchir la sidebar
        await afficherListePratiquesMateriel();
    }
}

async function mettreAJourDescriptionPratique(nouvelleDescription) {
    if (!pratiqueEnEditionMateriel) return;

    await db.modifier(cle('pratiquesConfigurables'), (lues) => {
        const configurations = lues || [];
        const index = configurations.findIndex(p => p.id === pratiqueEnEditionMateriel);
        if (index === -1) return undefined;

        configurations[index].description = nouvelleDescription;
        return configurations;
    }, []);
}

async function mettreAJourDisciplinePratique(nouvelleDiscipline) {
    if (!pratiqueEnEditionMateriel) return;

    await db.modifier(cle('pratiquesConfigurables'), (lues) => {
        const configurations = lues || [];
        const index = configurations.findIndex(p => p.id === pratiqueEnEditionMateriel);
        if (index === -1) return undefined;

        configurations[index].discipline = nouvelleDiscipline;
        return configurations;
    }, []);
}

/* ===============================
   ACTIONS SUR LES PRATIQUES
   =============================== */

/**
 * Duplique une pratique existante
 */
async function dupliquerPratiqueMateriel(pratiqueId) {
    let configurations = await db.get(cle('pratiquesConfigurables'), null) || [];
    const original = configurations.find(p => p.id === pratiqueId);

    if (!original) {
        console.error('[pratiques-gestion] Pratique à dupliquer introuvable:', pratiqueId);
        return;
    }

    // ✅ D3 + D4 + D7 (arbitrage du 24 août). Avant : le nom était concaténé à la
    // main (« X (copie) (copie) » au deuxième tour), et ni les métadonnées de
    // partage ni le drapeau `estGabarit` n'étaient retirés — la copie gardait la
    // licence de la source et sa nature de gabarit.
    const copie = JSON.parse(JSON.stringify(original));
    copie.id = genererIdUnique('pratique_');
    copie.nom = nommerCopie(original.nom, configurations);
    copie.auteur = BibliothequeUI.obtenirAuteurActif();
    copie.isDemo = false;
    copie.inspireDe = BibliothequeUI.forgerInspireDe(original);
    copie.dateCreation = new Date().toISOString();
    delete copie.metadata_cc;
    delete copie.auteurOriginal;
    delete copie.idOriginal;   // #586 : la copie ne répond pas à l'identifiant de sa source
    delete copie.estGabarit;

    // #522 — l'ajout de la copie se fait DANS la file : la collection lue plus
    // haut a servi à NOMMER la copie, elle ne doit pas servir à réécrire le tout.
    await modifierEtAnnoncer(cle('pratiquesConfigurables'), (lues) => {
        const fraiches = lues || [];
        fraiches.push(copie);
        return fraiches;
    }, [], { geste: 'Dupliquer la pratique' });

    await afficherListePratiquesMateriel();
    await chargerPratiquePourModif(copie.id);

    notifications.succes('Pratique dupliquée');
}

/**
 * Fermer la notation, point 12 (4 déc. 2026) : l'exemple de la démo est en lecture seule dans la fiche, et le bouton
 * « Supprimer » de l'en-tête restait actif — le mode lecture seule ne ferme que les champs. Le bouton se grise ; la
 * garde de `supprimerPratiqueMateriel` tient le même refus pour un appel venu d'ailleurs. « Dupliquer » reste offert.
 * Hors du lot, inscrit au rapport : le menu ⋮ d'une rangée offre encore « Supprimer définitivement » sur cet exemple.
 */
// Validé par Grégoire le 6 déc. 2026, texte inchangé (mot du 4 déc.) — le motif au survol du bouton grisé, lu par l'enseignant·e.
const MOTIF_SUPPRIMER_EXEMPLE_MAT = 'Un exemple fourni par Luciole ne se supprime pas.';

/** La pratique est-elle un exemple de la démo ? Faux sans la Bibliothèque (un banc qui ne la charge pas). */
function estPratiqueDeDemoMat(pratique) {
    return typeof BibliothequeUI !== 'undefined' && typeof BibliothequeUI.estPratiqueDeDemo === 'function' && !!BibliothequeUI.estPratiqueDeDemo(pratique);
}

function verrouillerSupprimerDeDemoMat(pratiqueDeDemo) {
    const bouton = document.querySelector('[data-action="supprimerPratiqueMaterielActive"]');
    if (!bouton) return;
    bouton.disabled = !!pratiqueDeDemo;
    if (pratiqueDeDemo) bouton.title = MOTIF_SUPPRIMER_EXEMPLE_MAT; else bouton.removeAttribute('title');
}

/**
 * Supprime une pratique
 */
async function supprimerPratiqueMateriel(pratiqueId) {
    // Point 12 (4 déc. 2026) : l'exemple de la démo, en lecture seule, ne se supprime pas depuis la fiche.
    const visee = (db.getSync(cle('pratiquesConfigurables'), []) || []).find(p => p && p.id === pratiqueId);
    if (visee && estPratiqueDeDemoMat(visee)) return;
    if (refuserSuppressionSiEmployeeMat(visee)) return;   // #1057 : avant le codex et avant la question
    // #1007 : le codex proposé s'il n'est pas à jour, avant la question habituelle.
    if (typeof Codex !== 'undefined' && !(await Codex.proposerAvantSuppression('pratique'))) return;
    if (!confirm('Es-tu sûr de vouloir supprimer cette pratique ?')) {
        return;
    }

    await modifierEtAnnoncer(cle('pratiquesConfigurables'), (lues) => {
        return (lues || []).filter(p => p.id !== pratiqueId);
    }, [], { geste: 'Supprimer la pratique' });

    pratiqueEnEditionMateriel = null;

    // Rafraîchir et afficher l'accueil
    await afficherListePratiquesMateriel();

    const conteneurEdition = document.getElementById('conteneurEditionPratique');
    const accueil = document.getElementById('accueilPratiques');

    if (conteneurEdition) conteneurEdition.classList.add('u-hide');
    if (accueil) accueil.classList.remove('u-hide');

    notifications.succes('Pratique supprimée');
}

/**
 * Applique une pratique au cours actif
 */
async function appliquerPratiqueAuCours(pratiqueId) {
    // Bug 31 mai : message explicite (l'ancien « Erreur lors de l'application »
    // n'expliquait pas la cause). On distingue les trois échecs possibles.
    if (!pratiqueId) {
        alert('Aucune pratique ouverte à appliquer. Ouvre d\'abord une pratique dans la liste, puis réessaie.');
        return;
    }
    if (typeof appliquerConfigurationPratique !== 'function') {
        alert('Fonction d\'application non disponible.');
        return;
    }
    // #1140 (14 déc. 2026) : trimestre clos, refusé à voix haute avant toute écriture (modalités, groupe-cours).
    if (window.refuserSiTrimestreClos && window.refuserSiTrimestreClos(cle('groupesCours'), 'Appliquer la pratique au cours')) return;

    const succes = await appliquerConfigurationPratique(pratiqueId);
    if (!succes) {
        alert('Impossible d\'appliquer cette pratique : sa configuration est introuvable dans la bibliothèque. Enregistre-la d\'abord dans la bibliothèque, puis réessaie.');
        return;
    }

    // #762 (6 sept. 2026) — « AU COURS ACTIF », ET C'EST ÉCRIT DANS LA SOURCE DE VÉRITÉ.
    // `appliquerConfigurationPratique` n'écrit que les modalités (portfolio, variante) et le
    // dit depuis #328 (e3179c41, 11 juin) : « seule l'activation par la SSOT change la
    // pratique active ». Or cette activation n'avait plus de bouton — les cartes « Activer »
    // vivaient dans `#listePratiques`, retiré de la page le 9 décembre 2025. L'enseignant
    // cliquait ce bouton (infobulle : « Définit cette pratique comme configuration active du
    // cours »), lisait un succès, et `groupesCours[].pratiqueId` restait null : l'application
    // calculait en « sommative » et le profil disait « introuvable » (rapport de Grégoire,
    // BUG_grégoire_2026-09-06_07-48-42 ; ses données : `pratiqueId: null`, champ 6 du
    // groupe-cours vide, aucun badge). Le bouton fait maintenant ce qu'il dit.
    try {
        await PratiqueManager.changerPratiqueActive(pratiqueId);
    } catch (e) {
        alert('La configuration est appliquée, mais la pratique n\'a pas pu être assignée au groupe-cours actif : ' + (e && e.message ? e.message : e));
        return;
    }
    // La barre latérale suit : le badge « Active » se pose sur la pratique assignée.
    await afficherListePratiquesMateriel();
    notifications.succes('Pratique appliquée au cours actif', 'C\'est elle qui calcule maintenant les notes et les indices de ce groupe-cours.');
}

/**
 * Sauvegarde les modifications de la pratique en cours
 */
async function sauvegarderPratiqueMateriel() {
    if (!pratiqueEnEditionMateriel) {
        console.warn('[pratiques-gestion] Aucune pratique en édition');
        return;
    }


    // Les modifications sont déjà sauvegardées au fur et à mesure
    // Cette fonction sert de confirmation visuelle

    notifications.succes('Pratique enregistrée');
}

/**
 * Partage une pratique (export JSON)
 */
async function partagerPratiqueMateriel(pratiqueId) {
    let configurations = db.getSync(cle('pratiquesConfigurables'), null) || [];
    const pratique = configurations.find(p => p.id === pratiqueId);

    if (!pratique) {
        console.error('[pratiques-gestion] Pratique à partager introuvable');
        return;
    }

    const exportData = {
        version: '1.0',
        type: 'configuration-pratique',
        dateExport: new Date().toISOString(),
        // Lot pratique-std-voyage : une pratique « Par standards » part avec ses cibles et son échelle.
        configuration: window.EnsemblesCibles ? window.EnsemblesCibles.emporter(pratique) : pratique
    };

    // Beta 99.39 : Nommage standardisé via helper unifié (#262 Phase 2)
    const nomFichier = genererNomFichierExport('pratique', {
        nom: pratique.nom,
        inclureLicence: true,
        precisionDate: 'minute'
    });

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = nomFichier;
    a.click();
    URL.revokeObjectURL(url);

    notifications.succes('Fichier de partage téléchargé');
}

/**
 * Exporte toutes les pratiques de l'utilisateur
 * MODIFIÉ (8 jan 2026) : Support métadonnées CC comme les autres modules
 */
async function exporterPratiquesUtilisateur() {
    const toutesConfigurations = db.getSync(cle('pratiquesConfigurables'), null) || [];

    // ✅ MODIFIÉ (8 jan 2026) : Utiliser détection heuristique pour filtrer démo + importées
    const configurations = typeof filtrerRessourcesNonDemo === 'function'
        ? filtrerRessourcesNonDemo(toutesConfigurations, 'pratique')
        : toutesConfigurations.filter(c => !c.estDemo && !c.auteurOriginal);
    const nbExclues = toutesConfigurations.length - configurations.length;

    if (configurations.length === 0) {
        if (nbExclues > 0) {
            alert(`Aucune pratique personnelle à exporter.\n\n${nbExclues} pratique(s) exclue(s) car elles proviennent du matériel démo ou d'imports de collègues.`);
        } else {
            alert('Aucune pratique à exporter.');
        }
        return;
    }

    // Informer si des pratiques ont été exclues
    let infoExclusion = '';
    if (nbExclues > 0) {
        infoExclusion = ` (${nbExclues} exclue(s) : démo/importées)`;
    }

    // ✅ AJOUTÉ (8 jan 2026) : Demander métadonnées enrichies CC
    const metaEnrichies = await demanderMetadonneesEnrichies(
        'Pratiques de notation',
        `${configurations.length} pratique(s)${infoExclusion}`
    );

    if (!metaEnrichies) {
        return;
    }

    // Lot 4 des standards sans portfolio (29 oct. 2026) : comme au partage `.lcz` (`projeterEntite`), les productions
    // exclues ne partent pas — des ids de productions d'ici ; chez qui reçoit, tout compte par défaut.
    const aExporter = configurations.map(c => {
        // Lot pratique-std-voyage : une pratique « Par standards » part avec ses cibles et son échelle.
        const copie = Object.assign({}, window.EnsemblesCibles ? window.EnsemblesCibles.emporter(c) : c);
        for (const champ of ['configuration', 'config']) {   // où le calcul la lit (#712)
            if (!copie[champ] || !('productionsExclues' in copie[champ])) continue;
            copie[champ] = Object.assign({}, copie[champ]);
            delete copie[champ].productionsExclues;
        }
        return copie;
    });

    // Emballer avec métadonnées CC enrichies
    const donnees = ajouterMetadonnéesCC(
        { pratiques: aExporter },
        'pratiques',
        'Pratiques de notation',
        metaEnrichies
    );

    // Beta 95.3 : Nommage standardisé via helper unifié (horodaté pour éviter écrasement)
    const nomFichier = genererNomFichierExport('pratiques', { inclureLicence: true, precisionDate: 'minute' });

    const blob = new Blob([JSON.stringify(donnees, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = nomFichier;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    notifications.succes(`${configurations.length} pratique(s) exportée(s) avec succès`);
}

/**
 * Importer des pratiques depuis un fichier JSON
 * MODIFIÉ (8 jan 2026) : Support métadonnées CC comme les autres modules
 * @param {Event} event - Événement du changement de fichier
 */
async function importerPratiquesUtilisateur(eventOuEl) {
    var target = eventOuEl.target || eventOuEl;
    const file = target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const donnees = JSON.parse(e.target.result);

            // Stocker temporairement dans une variable globale
            window._pratiquesImportEnAttente = donnees;

            // Vérifier licence CC et afficher badge
            const estCC = typeof verifierLicenceCC === 'function' && verifierLicenceCC(donnees);

            // Défense A : badge CC rendu dans une iframe sandbox isolée.
            // Voir js/securite-apercu-sandbox.js et MODELE-MENACES.md §D-01.
            // La classe `modal-import-pratiques` cible la fermeture sans
            // impacter la bibliothèque ouverte en arrière-plan.
            const modal = document.createElement('div');
            modal.classList.add('modal-import-pratiques');
            modal.innerHTML = `
                <div class="modal-js-overlay" style="z-index: 10001;">
                    <div class="modal-js-contenu" style="max-width: 600px; padding: 20px;">
                        <div data-apercu-cc-slot style="margin-bottom: 15px;"></div>
                        <p><strong>Veux-tu importer ces pratiques de notation ?</strong></p>
                        <div style="display: flex; gap: 10px; margin-top: 15px; justify-content: flex-end;">
                            <button class="btn btn-annuler" data-action="fermerModalImportPratiques">Annuler</button>
                            <button class="btn btn-confirmer" data-action="confirmerEtFermerImportPratiques">Importer</button>
                        </div>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);

            if (estCC && window.ApercuSandbox && typeof genererBadgeCC === 'function') {
                const slot = modal.querySelector('[data-apercu-cc-slot]');
                if (slot) {
                    window.ApercuSandbox.afficher(slot, genererBadgeCC(donnees.metadata), {
                        hauteurMin: 120,
                        hauteurMax: 500
                    });
                }
            } else if (!estCC && typeof avertirSansLicence === 'function') {
                avertirSansLicence(donnees);
            }

        } catch (error) {
            console.error('Erreur lors de l\'import:', error);
            alert('Erreur lors de la lecture du fichier.\n' + error.message);
        }
    };
    reader.readAsText(file);

    // Réinitialiser l'input pour permettre le même fichier
    event.target.value = '';
}

/**
 * Les pratiques qu'un fichier .json apporte, quel que soit son âge. Lève une erreur si aucune forme n'est reconnue.
 *   - { metadata, contenu: { pratiques: [...] } } : « Exporter les pratiques de ce trimestre » (format CC) ;
 *   - { configurations: [...] } : l'ancien format ;
 *   - { type: 'configuration-pratique', configuration: {...} } : « Exporter (JSON) » d'UNE pratique
 *     (`partagerPratiqueMateriel`, `exporterConfigurationPratique`). Ce fichier n'avait aucun lecteur (« Format
 *     invalide », mesuré le 21 nov. 2026) : une pratique, la même porte.
 */
function pratiquesDuFichier(donnees) {
    if (donnees.contenu && donnees.contenu.pratiques) return donnees.contenu.pratiques;
    if (donnees.configurations) return donnees.configurations;
    const une = donnees.configuration;
    if (donnees.type === 'configuration-pratique' && une && typeof une === 'object' && !Array.isArray(une)) return [une];
    throw new Error('Format invalide: pratiques ou configurations non trouvées');
}

/**
 * Une « Par standards » qui arrive SANS ses cibles (un fichier ou un exemplaire d'avant le voyage des cibles, 21 nov.
 * 2026) : elle entre quand même, et ça se DIT, jamais en silence. Les autres pratiques : rien.
 */
function direArriveeSansCibles(pratique) {
    const EC = window.EnsemblesCibles;
    if (!EC || !pratique || !EC.arriveSansCibles(pratique)) return;
    const avis = EC.avisSansCibles(pratique.nom);
    notifications.info(avis.titre, avis.detail);
}

/**
 * Confirme l'import et fusionne les pratiques
 * AJOUTÉ (8 jan 2026) : Fonction helper appelée depuis le modal de confirmation
 */
window.confirmerImportPratiques = async function(donnees) {
    try {
        let pratiquesImportees = pratiquesDuFichier(donnees);

        if (!Array.isArray(pratiquesImportees)) {
            throw new Error('Format invalide: les pratiques doivent être un tableau');
        }
        // #467 — un nom reçu n'entre pas brut dans la Bibliothèque (import-export.js).
        pratiquesImportees = pratiquesImportees.map(p => window.assainirImportJson(p, 'pratique'));

        // ✅ CORRIGÉ (8 janvier 2026) : Ajouter UNIQUEMENT dans bibliothequePratiques
        // L'utilisateur consulte puis choisit lesquelles ajouter à sa barre latérale
        const CLE_BIBLIOTHEQUE = window.CLE_BIBLIOTHEQUE_PRATIQUES || 'bibliothequePratiques';
        // #599 — la fusion passe par la file : la Bibliothèque est
        // relue à l'instant de l'écriture. Hors file, un import et un ajout
        // concurrents s'écrasaient l'un l'autre.
        let nbAjoutees = 0;
        let nbMisesAJour = 0;
        let idsImportes = [];

        const ecritLotF = await db.modifier(CLE_BIBLIOTHEQUE, (lues) => {
            const bibliotheque = lues || [];
            nbAjoutees = 0;
            nbMisesAJour = 0;
            idsImportes = [];

            for (const config of pratiquesImportees) {
                // Ajouter avec un nouvel ID si nécessaire
                if (!config.id) {
                    config.id = genererIdUnique('PRAT_');
                }
                idsImportes.push(config.id);

                const indexBiblio = bibliotheque.findIndex(c => c.id === config.id);
                if (indexBiblio >= 0) {
                    bibliotheque[indexBiblio] = { ...config, dateAjoutBiblio: bibliotheque[indexBiblio].dateAjoutBiblio };
                    nbMisesAJour++;
                } else {
                    bibliotheque.push({ ...config, dateAjoutBiblio: new Date().toISOString() });
                    nbAjoutees++;
                }
            }

            return bibliotheque;
        }, []);
        if (ecritLotF !== undefined && window.annoncerEcritureUsager) window.annoncerEcritureUsager(CLE_BIBLIOTHEQUE);   // lot F : geste hors témoin (confirmerImportPratiques)

        // #793 — la bibliothèque ouverte est redessinée, puis l'œil conduit aux cartes importées.
        const ligneMasquee = await BibliothequeUI.conduireAuxImportes(
            'modalBibliothequePratiques', afficherBibliothequePratiques, idsImportes);

        const details = [];
        if (nbAjoutees > 0) details.push(`${nbAjoutees} nouvelle(s) pratique(s) ajoutée(s).`);
        if (nbMisesAJour > 0) details.push(`${nbMisesAJour} pratique(s) mise(s) à jour.`);
        // #1156 — « Pratiques disponibles » n'existe plus : les mots des grilles, des échelles et des cartouches.
        details.push(ligneMasquee || 'Elles sont dans ta bibliothèque : « Utiliser dans ce trimestre » les ajoute à ce trimestre.');
        notifications.succes('Import réussi', details.join(' '));
        pratiquesImportees.forEach(direArriveeSansCibles);

    } catch (error) {
        console.error('Erreur lors de l\'import:', error);
        alert('Erreur lors de l\'import.\n' + error.message);
    }
};

/* ===============================
   SYSTÈME DE JETONS
   =============================== */

/**
 * Toggle la visibilité du contenu du système de jetons
 */
function toggleSystemeJetonsMat() {
    const checkbox = document.getElementById('mat-jetons-actif');
    const contenu = document.getElementById('mat-contenu-jetons');

    if (contenu) {
        toggleDisplay(contenu, checkbox && checkbox.checked);
    }
}

/**
 * Lot E1 (D3) : la case « Système de jetons », cochée par l'usager. Les jetons
 * s'enregistrent comme leurs voisins, au changement ; avant, seul « Enregistrer la
 * pratique » les écrivait, et quitter la fiche les perdait.
 * ⚠ Séparée de `toggleSystemeJetonsMat`, que le CHARGEMENT du formulaire appelle :
 * enregistrer depuis elle écrirait un formulaire à moitié rempli.
 */
function onJetonsActifChangeMat() {
    toggleSystemeJetonsMat();
    rafraichirPhraseJetonsHybrideMat();   // sans attendre l'enregistrement : la phrase suit la case
    sauvegarderConfigPratiqueMat();
}

/**
 * #900 (lot N6) : `decouplerPN` n'est plus écrit ; une pratique qui le porte le garde. Lot 5 des standards sans
 * portfolio : de même pour `utiliser` et `nombreTotal`.
 */
function _garderLesChampsSansLecteur(portfolio, avant) {
    if (!avant) return;
    for (const champ of ['decouplerPN', 'utiliser', 'nombreTotal']) {
        if (avant[champ] !== undefined) portfolio[champ] = avant[champ];
    }
}

/**
 * Lot 5 des standards sans portfolio (29 oct. 2026) — le libellé du minimum suit la variante (`motsPoolStd`, registre) :
 * il n'existe qu'ici, `index.html` le laisse vide. 29 nov. 2026 : les libellés du menu « Mode de sélection » et du nombre
 * à retenir sont partis avec eux (les deux cartes de « Construction de la note » portent leurs mots).
 */
function poserLesMotsDeLaFicheStd() {
    const label = document.querySelector('label[for="mat-portfolio-minimum"]');
    if (label) label.textContent = window.motsPoolStd().minimum;
}

/* ===============================
   CONSTRUCTION DE LA NOTE : LES DEUX BLOCS (calcul hybride unique, 29 nov. 2026)
   ===============================
   Le menu « Mode de sélection », la liste « Productions qui comptent dans la note » et la case « Activer les
   catégories Sélection / Obligatoires » sont retirés avec leur code (onPortfolioSelectionChangeMat,
   appliquerModeSelectionMat, toggleCategoriesMat, validerPonderationsCategoriesMat, chargerProductionsPourCategories,
   genererCheckboxesCategorie, toggleProductionCategorie, afficherProductionsQuiComptentMat,
   basculerProductionQuiCompte, recalculerPonderationsUnitaires, modeSelectionDuMenu). Ce qu'ils réglaient se règle
   dans les deux cartes et dans la liste « Où va chaque production ».
   Ce que l'écran lit et écrit vient de js/pratiques/fiche-deux-blocs.js (pur, jugé par ses bancs) ; ici, le DOM. */

/** La configuration ENREGISTRÉE de la pratique en édition, lue où le calcul la lit (`configuration`, sinon `config`, #712). */
function _configurationEnregistreeMat() {
    const pratique = _pratiqueEnregistreeMat();
    return pratique ? (pratique.configuration || pratique.config || {}) : null;
}

/** L'état des deux cartes, lu des champs (la forme de `FicheDeuxBlocs.etatDepuisConfiguration`). */
function lireEtatDeuxBlocsMat() {
    const coche = (nom) => { const el = document.querySelector(`input[name="${nom}"]:checked`); return el ? el.value : null; };
    return {
        selection: {
            actif: getCheckbox('mat-bloc-selection-actif'),
            regle: coche('mat-selection-regle'),
            nombre: parseInt(getValeurChamp('mat-selection-nombre')) || window.NOMBRE_A_RETENIR_PAR_DEFAUT,
            poids: parseInt(getValeurChamp('mat-selection-ponderation')) || 65
        },
        obligatoires: {
            actif: getCheckbox('mat-bloc-obligatoires-actif'),
            repartition: coche('mat-obligatoires-repartition') || 'egales',
            nonRemise: coche('mat-obligatoires-non-remise') || 'zero',
            poids: parseInt(getValeurChamp('mat-obligatoires-ponderation')) || 35
        }
    };
}

/** Pose l'état des deux cartes dans les champs. N'enregistre rien. */
function poserEtatDeuxBlocsMat(etat) {
    const cocher = (nom, valeur) => {
        document.querySelectorAll(`input[name="${nom}"]`).forEach(r => { r.checked = (r.value === valeur); });
    };
    setCheckbox('mat-bloc-selection-actif', etat.selection.actif);
    cocher('mat-selection-regle', etat.selection.regle);
    setValeurChamp('mat-selection-nombre', etat.selection.nombre);
    setValeurChamp('mat-selection-ponderation', etat.selection.poids);
    setCheckbox('mat-bloc-obligatoires-actif', etat.obligatoires.actif);
    cocher('mat-obligatoires-repartition', etat.obligatoires.repartition);
    cocher('mat-obligatoires-non-remise', etat.obligatoires.nonRemise);
    setValeurChamp('mat-obligatoires-ponderation', etat.obligatoires.poids);
}

/** Active ou désactive les champs des deux cartes selon les blocs utilisés. Le seul bloc utilisé ne se décoche pas. */
function _activerChampsDeuxBlocsMat(etat, raisonPartsEgales) {
    const deuxBlocs = etat.selection.actif && etat.obligatoires.actif;
    const desactiver = (selecteur, inactif) => document.querySelectorAll(selecteur).forEach(el => { el.disabled = inactif; });
    const carte = (id, actif) => { const el = document.getElementById(id); if (el) el.classList.toggle('deux-blocs-carte--inactive', !actif); };
    carte('mat-carte-bloc-selection', etat.selection.actif);
    carte('mat-carte-bloc-obligatoires', etat.obligatoires.actif);
    desactiver('#mat-bloc-selection-actif', etat.selection.actif && !etat.obligatoires.actif);
    desactiver('#mat-bloc-obligatoires-actif', etat.obligatoires.actif && !etat.selection.actif);
    desactiver('input[name="mat-selection-regle"], #mat-selection-nombre', !etat.selection.actif);
    desactiver('input[name="mat-obligatoires-repartition"], input[name="mat-obligatoires-non-remise"]', !etat.obligatoires.actif);
    // Le poids d'un bloc ne sert que si les deux blocs sont utilisés.
    desactiver('#mat-selection-ponderation, #mat-obligatoires-ponderation', !deuxBlocs);
    // Décision 2 du 29 nov. 2026 : « selon la pondération » n'est offert que si chaque production du bloc en porte une.
    if (raisonPartsEgales) desactiver('input[name="mat-obligatoires-repartition"][value="ponderation"]', true);
}

/** Une ligne de « Où va chaque production » : le titre, et ses trois positions. */
function _ligneRangementMatHTML(ligne, index) {
    const positions = [['selection', 'Sélection'], ['obligatoires', 'Obligatoires'], ['hors', 'Hors de la note']];
    const boutons = positions.map(([position, libelle]) => `
            <label class="deux-blocs-choix">
                <input type="radio" name="mat-rangement-${index}" value="${position}" ${ligne.position === position ? 'checked' : ''}
                       ${ligne.offertes[position] || ligne.position === position ? '' : 'disabled'}
                       data-on-change="onRangementChangeMat" data-prod-id="${echapperHtml(ligne.production.id)}">
                <span>${libelle}</span>
            </label>`).join('');
    // Une production du bloc Obligatoires qui ne fait pas partie du portfolio compte pour 0 une fois les notes finales
    // cochées : la fiche le signale sous sa ligne (décision du 29 nov. 2026 ; le calcul ne change pas).
    const alerte = ligne.horsDuPortfolio
        ? `<p class="deux-blocs-rangement-alerte">${echapperHtml(window.FicheDeuxBlocs.alerteHorsDuPortfolio())}</p>` : '';
    return `
        <fieldset class="deux-blocs-rangement-ligne">
            <legend>${echapperHtml(ligne.production.titre || 'Sans titre')}</legend>
            <div class="deux-blocs-rangement-positions">${boutons}</div>
            ${alerte}
        </fieldset>`;
}

/**
 * Pose tout ce que le bloc « Construction de la note » montre : l'état des champs, les lignes d'état, le total, la
 * liste « Où va chaque production » et « Ta note, en clair ». Les réglages viennent des champs ; le rangement, de la
 * pratique enregistrée et des productions du cours actif (ce que le profil, à côté, calcule). N'enregistre rien.
 */
function afficherConstructionNoteMat() {
    const F = window.FicheDeuxBlocs;
    const config = _configurationEnregistreeMat();
    if (!F || !config || !document.getElementById('mat-construction-note')) return;
    const etat = lireEtatDeuxBlocsMat();
    const { productions, terminalId } = window.lireProductionsStdDuCoursActif();
    const rangement = F.rangerLesProductions(config, productions, terminalId);
    const raison = etat.obligatoires.actif ? F.raisonPartsEgales(rangement) : null;
    const poser = (id, texte) => { const el = document.getElementById(id); if (el) el.textContent = texte || ''; };

    _activerChampsDeuxBlocsMat(etat, raison);
    const etats = F.lignesDEtat(etat, rangement, terminalId !== null);
    poser('mat-selection-etat', etats.selection);
    poser('mat-obligatoires-etat', etats.obligatoires);
    poser('mat-obligatoires-repartition-raison', raison);
    poser('mat-obligatoires-non-remise-phrase', F.phraseNonRemise(etat.obligatoires.nonRemise));
    poser('mat-construction-alerte', F.alerteAucuneProductionRangee(rangement));

    const total = F.texteDuTotal(etat);
    const elTotal = document.getElementById('mat-blocs-total');
    if (elTotal) {
        elTotal.textContent = total.texte;
        elTotal.className = 'deux-blocs-total' + (total.etat === 'aucun' ? '' : ' deux-blocs-total--' + total.etat);
    }

    poser('mat-rangement-note', (rangement.avecArtefacts && !rangement.deuxBlocs)
        ? 'Tous les artefacts du portfolio comptent dans le bloc utilisé. Pour sortir un artefact de la note, utilise les deux blocs.'
        : '');
    const liste = document.getElementById('mat-rangement-liste');
    if (liste) {
        liste.innerHTML = rangement.lignes.length
            ? rangement.lignes.map(_ligneRangementMatHTML).join('')
            : '<p class="deux-blocs-rangement-vide">Aucune production dans ce cours pour le moment.</p>';
    }
    const enClair = document.getElementById('mat-note-en-clair');
    if (enClair) {
        enClair.innerHTML = F.phrasesEnClair(etat, rangement, terminalId !== null).map(p => `<p>${echapperHtml(p)}</p>`).join('');
    }
}

/** Un réglage d'une carte a changé (règle, nombre, poids, répartition, non-remise) : enregistrer, puis redire. */
async function onReglageDeuxBlocsChangeMat() {
    await sauvegarderConfigPratiqueMat();
    afficherConstructionNoteMat();
}

/** Les productions du trimestre, diagnostiques retirées : ce que le rangement propre d'une pratique peut ranger (tous les cours). */
function _productionsDuTrimestreMat() {
    const brutes = db.getSync(cle('productions'), []) || [];
    return window.ProductionDiagnostique ? window.ProductionDiagnostique.filtrerProductions(brutes) : brutes;
}

/**
 * Écrit le rangement PROPRE de la pratique en édition (`configuration.categories.rangement`, décision de Grégoire du
 * 29 nov. 2026). Seul écrivain du rangement : depuis ce lot, aucun geste de la fiche n'écrit la catégorie d'une
 * production. La catégorie déjà écrite sur les productions n'est ni effacée ni réécrite.
 */
async function _ecrireRangementPropreMat(rangement) {
    await modifierEtAnnoncer(cle('pratiquesConfigurables'), (lues) => {
        const configurations = lues || [];
        const pratique = configurations.find(p => p.id === pratiqueEnEditionMateriel);
        if (!pratique) return undefined;
        const config = pratique.configuration || pratique.config || (pratique.configuration = {});
        config.categories = config.categories || { actif: false };
        config.categories.rangement = Object.assign({}, rangement);
        return configurations;
    }, [], { geste: 'Modifier la pratique' });
}

/** Écrit les productions écartées de la pratique en édition (`configuration.productionsExclues`) ; vide : le champ part. */
async function _ecrireProductionsExcluesMat(ids) {
    await modifierEtAnnoncer(cle('pratiquesConfigurables'), (lues) => {
        const configurations = lues || [];
        const pratique = configurations.find(p => p.id === pratiqueEnEditionMateriel);
        if (!pratique) return undefined;
        // Une pratique rangée sous `.config` seul (forme d'import, #712) : même règle que la liste du lot 4.
        const config = pratique.configuration || pratique.config || (pratique.configuration = {});
        if (ids.length > 0) config.productionsExclues = ids.slice();
        else delete config.productionsExclues;
        return configurations;
    }, [], { geste: 'Modifier la pratique' });
}

/**
 * « Utiliser ce bloc », coché ou décoché (décision 4 du 29 nov. 2026). Activer le second bloc change l'endroit où le
 * rangement se lit : le geste range dans le bloc d'origine, DANS LA PRATIQUE, les productions qui y étaient, et
 * l'annonce en les nommant. Rien n'est écrit sur les productions. Ne garder qu'un bloc fait le chemin inverse : les productions des autres positions sont
 * écartées de la pratique (sans artefact), et l'annonce les nomme. Aucune catégorie n'est retirée.
 */
async function onBlocActifChangeMat(el) {
    const F = window.FicheDeuxBlocs;
    const configAvant = _configurationEnregistreeMat();
    if (!F || !configAvant) return;
    const apres = lireEtatDeuxBlocsMat();
    if (!apres.selection.actif && !apres.obligatoires.actif) {   // garde : la case du seul bloc utilisé est désactivée
        el.checked = true;
        return;
    }
    const avant = F.etatDepuisConfiguration(configAvant);
    const etaientDeux = avant.selection.actif && avant.obligatoires.actif;
    const serontDeux = apres.selection.actif && apres.obligatoires.actif;
    const { productions, terminalId } = window.lireProductionsStdDuCoursActif();
    const rangementAvant = F.rangerLesProductions(configAvant, productions, terminalId);
    let annonce = null;
    if (!etaientDeux && serontDeux) {
        // Le rangement d'abord (inerte tant qu'un seul bloc est utilisé), puis les deux blocs : la pratique n'est jamais
        // lue à deux blocs sans son rangement.
        const plan = F.planActiverSecondBloc(configAvant, _productionsDuTrimestreMat());
        await _ecrireRangementPropreMat(plan.rangement);
        await sauvegarderConfigPratiqueMat();
        // Retouches de la 1.262 (cas 2, tranché par Cowork le 2 déc. 2026) : l'annonce nomme les productions du cours
        // ouvert, celles que la carte compte (elle nommait celles de tous les cours du trimestre). Aucun mot ne change ;
        // le rangement écrit ci-dessus, lui, reste celui du plan (trouvaille n° 3 du rapport du lot, inscrite).
        // ↻ 4 déc. 2026 (fermer la notation, point 3) : l'annonce dit aussi, en une phrase, combien de productions des
        // autres cours du trimestre le même geste a rangées (`ailleurs`).
        const duCoursOuvert = plan.rangees.filter(r => productions.some(p => p && p.id === r.id));
        annonce = F.annonceSecondBloc(Object.assign({}, plan,
            { rangees: duCoursOuvert, ailleurs: plan.rangees.length - duCoursOuvert.length }));
    } else if (etaientDeux && !serontDeux) {
        const blocGarde = apres.selection.actif ? 'selection' : 'obligatoires';
        const plan = F.planRevenirAUnBloc(rangementAvant, blocGarde);
        await sauvegarderConfigPratiqueMat();
        if (plan.exclues) await _ecrireProductionsExcluesMat(plan.exclues);
        annonce = F.annonceUnSeulBloc(plan, blocGarde);
    } else {
        await sauvegarderConfigPratiqueMat();
    }
    if (annonce) notifications.info(annonce.titre, annonce.detail);
    afficherConstructionNoteMat();
}

/**
 * Une production change de position dans « Où va chaque production ». Les deux blocs utilisés : la position s'écrit
 * dans le rangement propre de la pratique (« Hors de la note » : la production en sort). Un seul bloc : la position est dans la pratique
 * (`productionsExclues`), et la dernière production qui compte ne sort pas du bloc.
 */
async function onRangementChangeMat(el) {
    const F = window.FicheDeuxBlocs;
    const config = _configurationEnregistreeMat();
    if (!F || !config) return;
    const prodId = el.dataset.prodId;
    const position = el.value;
    const { productions, terminalId } = window.lireProductionsStdDuCoursActif();
    const rangement = F.rangerLesProductions(config, productions, terminalId);
    const ligne = rangement.lignes.find(l => l.production.id === prodId);
    if (ligne && ligne.offertes[position] && ligne.position !== position) {
        if (rangement.deuxBlocs) {
            // Le premier geste donne à la pratique une copie ENTIÈRE du rangement qu'elle lisait, puis s'y applique. La copie
            // ne change aucune note ni aucun écran : elle se fait sans annonce.
            await _ecrireRangementPropreMat(F.rangementApresGeste(config, _productionsDuTrimestreMat(), prodId, position));
        } else {
            const exclues = new Set(Array.isArray(config.productionsExclues) ? config.productionsExclues : []);
            if (position === 'hors') exclues.add(prodId); else exclues.delete(prodId);
            await _ecrireProductionsExcluesMat([...exclues]);
        }
    }
    afficherConstructionNoteMat();
}

/* ===============================
   PAR-OBJECTIFS — RETIRÉ (#435, 9 août 2026)
   ===============================
   La section entière (table MODES_PAR_OBJECTIFS + 10 fonctions d'édition :
   chargerConfigParObjectifsMat, changerModeCalculObjectifsMat,
   afficherListeObjectifsMat, rafraichirListeObjectifsMat, ajouterObjectifMat,
   modifierObjectifMat, supprimerObjectifMat, afficherGrilleConversionMat,
   genererGrilleConversionMat, modifierGrilleConversionMat) est partie avec le
   panneau `mat-config-par-objectifs` et le moteur `_calculerPerformanceParObjectifs`.
   Extension de la décision #396 (Grégoire) : chemin jamais fonctionnel —
   l'appariement production→objectif reposait sur un `objectifId` sans écrivain. */

/* ===============================
   WRAPPERS DELEGATION (Phase 5)
   =============================== */

/** Handler pour modifierTypeTravailMat(index, champ, value) */
function modifierTypeTravailMatHandler(el) {
    var index = parseInt(el.dataset.matIndex);
    var champ = el.dataset.champ;
    modifierTypeTravailMat(index, champ, el.value);
}

/** Handler pour modifierForfaitMat(index, champ, value) */
function modifierForfaitMatHandler(el) {
    var index = parseInt(el.dataset.matIndex);
    var champ = el.dataset.champ;
    modifierForfaitMat(index, champ, el.value);
}

/** Handler pour modifierTravailForfaitMat(index, typeId, value) */
function modifierTravailForfaitMatHandler(el) {
    var index = parseInt(el.dataset.matIndex);
    var typeId = parseInt(el.dataset.typeId);
    modifierTravailForfaitMat(index, typeId, el.value);
}

/** Ouvrir le file picker import pratiques */
function ouvrirFilePickerImportPratiques() {
    var input = document.getElementById('fichier-import-pratiques-modal');
    if (input) input.click();
}

/** Fermer modal import pratiques */
function fermerModalImportPratiques() {
    // Cibler le wrapper d'import par sa classe dédiée (pas `.modal-js-overlay`,
    // qui matche aussi la bibliothèque ouverte en arrière-plan dont le parent
    // est `<body>` → `.remove()` effacerait toute l'application).
    var wrapper = document.querySelector('.modal-import-pratiques');
    if (wrapper) wrapper.remove();
    delete window._pratiquesImportEnAttente;
}

/** Confirmer import pratiques + fermer */
function confirmerEtFermerImportPratiques() {
    window.confirmerImportPratiques(window._pratiquesImportEnAttente);
    fermerModalImportPratiques();
}

/* ===============================
   EXPORTS GLOBAUX
   =============================== */

// Module principal
window.initialiserModulePratiquesMateriel = initialiserModulePratiquesMateriel;
window.obtenirDescriptionCourtePratique = obtenirDescriptionCourtePratique;   // l'Exploration des pratiques (Labo) : le volet d'une famille de base (21 nov. 2026)
window.etapesChainePratique = etapesChainePratique;   // #1149, lot 3b
window.rendreChainePratique = rendreChainePratique;
window.afficherListePratiquesMateriel = afficherListePratiquesMateriel;
// 🆕 #466/CO-16 (21 août 2026) : appelé par changerTrimestreActifV2 (même patron
// que grilles/échelles) — le pointeur d'édition ne survit pas à la bascule
// (l'auto-save avalait ses échecs en console.warn : modifications perdues).
/**
 * #1081 (4.29) — « Fermer » de la fiche d'une pratique, comme les fiches Grille et Échelle. Une pratique
 * s'enregistre à chaque champ (lot E1) : il n'y a rien à confirmer, rien à perdre. L'accueil revient et
 * le menu « Pratique ouverte » se remet à « Aucune pratique ouverte ».
 */
function fermerFichePratique() {
    pratiqueEnEditionMateriel = null;
    const conteneurEdition = document.getElementById('conteneurEditionPratique');
    const accueil = document.getElementById('accueilPratiques');
    if (conteneurEdition) conteneurEdition.classList.add('u-hide');
    if (accueil) accueil.classList.remove('u-hide');
    MenuSelection.marquer('menuPratiques', null);
}
window.fermerFichePratique = fermerFichePratique;
function reinitialiserEditeurPratiquesApresBascule() {
    pratiqueEnEditionMateriel = null;
    // #1079 (2.11, 2.21) : l'éditeur ouvert se ferme aussi ; l'accueil revient (comme après une suppression).
    const conteneurEdition = document.getElementById('conteneurEditionPratique');
    const accueil = document.getElementById('accueilPratiques');
    if (conteneurEdition) conteneurEdition.classList.add('u-hide');
    if (accueil) accueil.classList.remove('u-hide');
}
window.reinitialiserEditeurPratiquesApresBascule = reinitialiserEditeurPratiquesApresBascule;
window.afficherBibliothequePratiques = afficherBibliothequePratiques;
window.fermerModalBibliothequePratiques = fermerModalBibliothequePratiques;
window.ouvrirExplorationMaquettes = ouvrirExplorationMaquettes;
// #327 — la gestion des répertoires de classement est passée au helper générique
// BibliothequeUI.repertoires (js/bibliotheque-ui.js). Plus d'exports spécifiques ici.
window.ajouterPratiqueALaSelection = ajouterPratiqueALaSelection;
window.garderPratiqueDansBibliotheque = garderPratiqueDansBibliotheque;   // #1164
window.importerPratiqueDepuisTrimestre = importerPratiqueDepuisTrimestre;
window.retirerPratiqueDeLaSelection = retirerPratiqueDeLaSelection;
window.retirerPratiqueDeBibliothequeMateriel = retirerPratiqueDeBibliothequeMateriel;

// Édition
window.chargerPratiquePourModif = chargerPratiquePourModif;

/**
 * Navigation directe vers les réglages d'une pratique précise depuis n'importe
 * où dans l'app (utilisé par le lien « Réglages de la pratique » dans la
 * section Note finale du profil étudiant). Enchaîne section → sous-section →
 * chargement de la pratique. Les setTimeout laissent la cascade
 * `afficherSousSection → afficherListePratiquesMateriel` (async) peupler la
 * sidebar avant qu'on tente de sélectionner l'item.
 */
function ouvrirReglagesPratique(pratiqueId) {
    if (!pratiqueId) return;
    if (typeof afficherSection === 'function') afficherSection('conception');
    setTimeout(() => {
        if (typeof afficherSousSection === 'function') afficherSousSection('conception-pratiques-notation');
        setTimeout(() => {
            if (typeof chargerPratiquePourModif === 'function') chargerPratiquePourModif(pratiqueId);
        }, 150);
    }, 50);
}
window.ouvrirReglagesPratique = ouvrirReglagesPratique;
window.dupliquerEtEditerPratique = dupliquerEtEditerPratique;
window.dupliquerPratiqueMateriel = dupliquerPratiqueMateriel;
window.supprimerPratiqueMateriel = supprimerPratiqueMateriel;
window.appliquerPratiqueAuCours = appliquerPratiqueAuCours;
window.sauvegarderPratiqueMateriel = sauvegarderPratiqueMateriel;
window.partagerPratiqueMateriel = partagerPratiqueMateriel;
window.exporterPratiquesUtilisateur = exporterPratiquesUtilisateur;
window.importerPratiquesUtilisateur = importerPratiquesUtilisateur;

// Handlers formulaire (préfixe mat-)
window.changerTypePratiqueMat = changerTypePratiqueMat;
window.mettreAJourNomPratiqueMat = mettreAJourNomPratiqueMat;
window.mettreAJourDescriptionPratiqueMat = mettreAJourDescriptionPratiqueMat;
window.mettreAJourDisciplinePratiqueMat = mettreAJourDisciplinePratiqueMat;
window.sauvegarderConfigPratiqueMat = sauvegarderConfigPratiqueMat;
window.choisirSortNonRecevableMat = choisirSortNonRecevableMat;   // #1176 — la règle d'une copie non recevable
window.choisirSortNonRemisMat = choisirSortNonRemisMat;           // #1353 — la règle du non-remis d'une cumulative
window.reparerMethodeResteeMat = reparerMethodeResteeMat;   // l'avertissement d'une pratique restée en méthode du jugement (4 déc. 2026)
window.pratiqueResteeEnMethodeDuJugement = pratiqueResteeEnMethodeDuJugement;
window.toggleSystemeJetonsMat = toggleSystemeJetonsMat;
window.onJetonsActifChangeMat = onJetonsActifChangeMat;
// Calcul hybride unique (29 nov. 2026) : les gestes du bloc « Construction de la note » (les deux cartes, la liste unique)
window.onReglageDeuxBlocsChangeMat = onReglageDeuxBlocsChangeMat;
window.onBlocActifChangeMat = onBlocActifChangeMat;
window.onRangementChangeMat = onRangementChangeMat;
window.afficherConstructionNoteMat = afficherConstructionNoteMat;

// Échelles
window.chargerDropdownEchellesMat = chargerDropdownEchellesMat;
window.chargerDropdownGrillesMat = chargerDropdownGrillesMat;
window.afficherPreviewEchelleMat = afficherPreviewEchelleMat;
window.peuplerDropdownNoteMaximaleMat = peuplerDropdownNoteMaximaleMat;

// PAN-Spécifications : Types de travaux
window.afficherTypesTravauxMat = afficherTypesTravauxMat;
window.ajouterTypeTravailMat = ajouterTypeTravailMat;
window.modifierTypeTravailMat = modifierTypeTravailMat;
window.supprimerTypeTravailMat = supprimerTypeTravailMat;

// PAN-Spécifications : Forfaits
window.afficherForfaitsMat = afficherForfaitsMat;
window.jetonsRendentHybrideMat = jetonsRendentHybrideMat;   // 28 nov. 2026, 10 h 10 : la condition de la phrase, pour le banc
window.blocJetonsAEcrireMat = blocJetonsAEcrireMat;   // sans déclaration, pas de jetons (28 nov. 2026) : pour le banc
window.ajouterForfaitMat = ajouterForfaitMat;
window.modifierForfaitMat = modifierForfaitMat;
window.modifierTravailForfaitMat = modifierTravailForfaitMat;
window.supprimerForfaitMat = supprimerForfaitMat;

// PAN-Standards : Par-Objectifs (variante STD)

// Anciennes fonctions (compatibilité)
window.mettreAJourNomPratique = mettreAJourNomPratique;
window.mettreAJourDescriptionPratique = mettreAJourDescriptionPratique;
window.mettreAJourDisciplinePratique = mettreAJourDisciplinePratique;

// Fonctions bibliothèque (manquantes avant Phase 5)
window.dupliquerPratiqueBibliotheque = dupliquerPratiqueBibliotheque;
window.renommerPratiqueDepuisBibliotheque = renommerPratiqueDepuisBibliotheque;
// Portrait de fin de trimestre, lot 2 (24 déc. 2026) : la famille d'une pratique EN MOTS (nom et résumé validés), lue par
// le portrait du groupe (js/portrait-trimestre.js) pour écrire la pratique sans recopier ces mots.
window.familleDeLaPratique = familleDeLaPratique;
// Brique C namespacing pas 5 — import inter-trimestre de pratiques (modèle COPIE).
window.listerTrimestresAvecPratiques = listerTrimestresAvecPratiques;
window.afficherPratiquesTrimestreModal = afficherPratiquesTrimestreModal;
window.importerUnePratiqueTrimestre = importerUnePratiqueTrimestre;
window.importerToutPratiquesTrimestreModal = importerToutPratiquesTrimestreModal;
window.copierPratiqueDepuisTrimestre = copierPratiqueDepuisTrimestre;
window.supprimerPratiqueDefinitivement = supprimerPratiqueDefinitivement;
window.supprimerPratiqueDeBibliothequePartagee = supprimerPratiqueDeBibliothequePartagee;

// Wrappers délégation (Phase 5)
window.modifierTypeTravailMatHandler = modifierTypeTravailMatHandler;
window.modifierForfaitMatHandler = modifierForfaitMatHandler;
window.modifierTravailForfaitMatHandler = modifierTravailForfaitMatHandler;
// #468/CO-18 : exporté pour la sentinelle de rendu (le HTML des cases du mode
// hybride est vérifié hors navigateur — une balise laissée béante y est fatale).
window.ouvrirFilePickerImportPratiques = ouvrirFilePickerImportPratiques;
window.fermerModalImportPratiques = fermerModalImportPratiques;
window.confirmerEtFermerImportPratiques = confirmerEtFermerImportPratiques;

// Constantes
// ⚠️ Accesseur VIVANT (bug 31 mai) : exporter la valeur brute figeait un snapshot
// à `null` au chargement (jamais re-synchronisé), car `pratiqueEnEditionMateriel` est
// un `let` interne à cette IIFE. Les wrappers de main.js (Dupliquer/Supprimer/Appliquer)
// lisaient ce null périmé. Un getter de closure renvoie toujours la valeur courante.
window.obtenirPratiqueEnEditionMateriel = function() { return pratiqueEnEditionMateriel; };



})();
