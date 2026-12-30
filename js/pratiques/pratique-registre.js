/**
 * REGISTRE DE PRATIQUES - Gestion centralisée des pratiques de notation
 *
 * Ce module gère l'enregistrement et la détection automatique des pratiques de notation.
 * Il agit comme un registre central permettant de charger dynamiquement la pratique active.
 *
 * RESPONSABILITÉS :
 * - Enregistrer les pratiques disponibles
 * - Détecter automatiquement la pratique active
 * - Fournir l'instance de la pratique courante
 * - Lister les pratiques disponibles
 * - Gérer les erreurs (pratique non trouvée)
 *
 * VERSION : 1.0
 * DATE : 11 novembre 2025
 * AUTEUR : Grégoire Bédard (Labo Codex)
 */

(function() {
'use strict';

// ============================================================================
// IDENTIFIANTS CANONIQUES (Session A — assainissement, mai 2026)
// ============================================================================
// Un seul identifiant neutre par pratique. La famille « PAN » n'est plus un
// préfixe technique ni un jeton de calcul. Les codes courts (SOM/STD/SPE/DEN)
// restent inchangés (décision 29 mai 2026 : STD demeure le code de Standards).

const PRATIQUE_DEFAUT = 'standards';

// Table de normalisation legacy → canonique.
// 'pan-objectifs' (décision D1) : granularité fine de 'standards', foldée en
// Session C (Lot 4) — l'instance séparée a été retirée ; tout id legacy résiduel
// résout désormais vers 'standards' (la variante par-objectifs vit dans Standards).
const TABLE_NORMALISATION_PRATIQUE = {
    'alternative': 'standards',
    'pan-maitrise': 'standards',
    'pan-maitrise-json': 'standards',
    'pan-standards': 'standards',
    'pan-objectifs': 'standards',
    'pan-specifications': 'specifications',
    'pan-denotation': 'denotation'
};

/**
 * Normalise un identifiant de pratique vers sa forme canonique neutre.
 * Idempotent : normaliserIdPratique(normaliserIdPratique(x)) === normaliserIdPratique(x).
 * @param {string} id - identifiant éventuellement legacy
 * @returns {string} identifiant canonique (ou l'entrée telle quelle si déjà canonique / inconnue)
 */
function normaliserIdPratique(id) {
    if (!id || typeof id !== 'string') return id;
    return TABLE_NORMALISATION_PRATIQUE[id] || id;
}

// ============================================================================
// REPRÉSENTATIONS CANONIQUES (Session B — source unique, juin 2026)
// ============================================================================
// Le registre est la SOURCE UNIQUE du triplet {code, couleur, famille} d'une
// pratique. Avant la Session B, ce triplet était dupliqué dans ~7 tables locales
// (main.js, etudiants.js, gabarits-utils.js, donnees-v2.js, pratiques-gestion.js,
// pratique-notation-v2.js, echelles.js). Toute représentation passe désormais ici.
//
// - couleurVar : variable CSS canonique du design system (styles.css). Les classes
//   .badge-type-* lisent la même couleur ; obtenirCouleurPratique renvoie var(--…)
//   pour les usages hors badge (style inline, Chart.js).
// - famille : « Cumulative » (SOM), « Hybride » (STD) ou « PAN » (SPE/DEN/CIB), 27 nov. 2026 — « PAN » est un
//   libellé de famille, plus un préfixe technique (décision 29 mai 2026).
// Taxonomie (#318, DEN-F) : le badge « PAN » est conservé pour l'UI (cohérence avec
// le billet CoP vulgarisé), MAIS la dénotation est académiquement une PRÉN (pratique
// de réduction/élimination de la notation), pas une PAN (Girouard-Gagné et al. 2024).
// Distinction documentée ici, dans SKILL_pratiques_notation §2 bis, et dans le guide PAN.
// ⚠ LE CODE N'EST PAS LE SIGLE (décision de Grégoire, 21 nov. 2026, 6 h 56 : « le sigle suit le nom »).
//   - `code` : l'identifiant INTERNE de la famille. Le moteur le compare (`obtenirCode() === 'STD'`, une douzaine de
//     branchements du portfolio), et les pratiques rangées chez les gens le portent (`pratiques: ['STD']`). Il ne
//     change pas : aucune donnée n'est réécrite.
//   - `sigle` : ce que l'écran AFFICHE. « Hybride » (code STD) s'affiche HYB (SEL avant le 27 nov.) ; « Par standards »
//     (code CIB) s'affiche STD ; « CIB » ne s'affiche nulle part. Tout écran qui montre un sigle le lit ici
//     (`obtenirSiglePratique`, `sigleDuCode`, `genererBadgePratiqueHTML`), jamais le `code`.
// Couleurs (décision de Grégoire, 21 nov. 2026, 6 h 59) : « Par standards » garde le bleu du badge STD ; « Par sélection
// de productions » prend la sarcelle.
// ⚠ TROIS FAMILLES À L'ÉCRAN (décisions de Grégoire, 27 nov. 2026, 14 h 07 à 14 h 21) : « Sommative » s'appelle
//   « Cumulative » (sigle CUM) ; « Par sélection de productions » s'appelle « Hybride » (sigle HYB) ; les PAN gardent le
//   sigle de leur pratique (STD, SPE, DEN). `famille` prend trois valeurs : « Cumulative », « Hybride », « PAN ». Le code,
//   les ids et les couleurs ne changent pas. Un seul lecteur affiche `famille` : le repli de `_nomPratique` du Comparateur
//   (une pratique sans nom), mesuré le 27 nov.
// `nom` (second lot du renommage, 28 nov. 2026) : le nom de la pratique, tel que l'écran de l'enseignant·e le dit quand
//   il nomme la pratique active (carte « Méthodologie de calcul » du profil). Lu par `familleDeduiteDeLaPratique`
//   (28 nov. 2026, familles par réglages), hors de `obtenirRepresentationPratique` (dont un banc fige le retour).
const REPRESENTATIONS_PRATIQUES = {
    sommative:      { code: 'SOM', sigle: 'CUM', couleurVar: '--som-orange', famille: 'Cumulative', nom: 'Cumulative' },
    standards:      { code: 'STD', sigle: 'HYB', couleurVar: '--sel-sarcelle', famille: 'Hybride', nom: 'Hybride' },  // « Hybride » (27 nov. 2026)
    specifications: { code: 'SPE', sigle: 'SPE', couleurVar: '--spe-vert',   famille: 'PAN', nom: 'Par spécifications' },
    denotation:     { code: 'DEN', sigle: 'DEN', couleurVar: '--den-violet', famille: 'PAN', nom: 'Dénotation' }, // PRÉN académiquement (voir note ci-dessus)
    // La pratique « Par standards » (lot 1, 21 nov. 2026) : un niveau par cible d'apprentissage, une famille de code à
    // elle. Sous le code « STD », douze branchements l'enverraient au moteur du portfolio (plan du 20 nov., § 2).
    cibles:         { code: 'CIB', sigle: 'STD', couleurVar: '--std-bleu',   famille: 'PAN', nom: 'Par standards' }
};

/** Le sigle AFFICHÉ d'un code interne de famille (`pratiques[0]`, `obtenirCode()`) ; un code inconnu passe tel quel. */
const SIGLE_PAR_CODE = Object.freeze(Object.keys(REPRESENTATIONS_PRATIQUES).reduce((t, id) => {
    t[REPRESENTATIONS_PRATIQUES[id].code] = REPRESENTATIONS_PRATIQUES[id].sigle;
    return t;
}, {}));
/**
 * LE NOM D'UNE FAMILLE, EN UN SEUL POINT (3 déc. 2026, décision de Grégoire) : « Cumulative », « Hybride », « Par
 * spécifications », « Dénotation », « Par standards ». La fiche, l'assistant, la chaîne, le Comparateur et le profil le
 * lisent ici ; aucun ne le réécrit. C'est le nom de la FAMILLE : le nom qu'une personne donne à sa pratique n'y passe pas.
 * @param {string} type - le type de la pratique (id canonique ou ancien)
 * @returns {string} '' pour un type inconnu
 */
function nomDeLaFamille(type) {
    const id = normaliserIdPratique(type);
    return Object.prototype.hasOwnProperty.call(REPRESENTATIONS_PRATIQUES, id) ? REPRESENTATIONS_PRATIQUES[id].nom : '';
}
function sigleDuCode(code) {
    return (code && Object.prototype.hasOwnProperty.call(SIGLE_PAR_CODE, code)) ? SIGLE_PAR_CODE[code] : code;
}

// Représentation par défaut = celle de la pratique par défaut (Standards).
const REPRESENTATION_DEFAUT = REPRESENTATIONS_PRATIQUES[PRATIQUE_DEFAUT];

/**
 * Obtient la représentation canonique {code, couleurVar, famille, classe} d'une pratique.
 * Normalise l'id (les variantes legacy comme pan-objectifs y sont foldées, Lot 4),
 * retombe sur le défaut si inconnu.
 * @param {string} id - identifiant de pratique (legacy ou canonique)
 * @returns {{code:string, couleurVar:string, famille:string, classe:string}}
 */
function obtenirRepresentationPratique(id) {
    const idNorm = normaliserIdPratique(id);
    const rep = REPRESENTATIONS_PRATIQUES[idNorm] || REPRESENTATION_DEFAUT;
    return {
        code: rep.code,
        sigle: rep.sigle,
        couleurVar: rep.couleurVar,
        famille: rep.famille,
        classe: 'badge-type-' + rep.code.toLowerCase()
    };
}

/**
 * Variante STRICTE : retourne null si l'id n'est pas une famille connue (après
 * normalisation). Pour les consommateurs qui ont un état
 * « inconnu / multi / masqué » distinct (badge configurable CFG, badge caché…) et
 * ne doivent PAS retomber sur le défaut STD.
 * @param {string} id @returns {?{code,couleurVar,famille,classe}}
 */
function obtenirRepresentationPratiqueStricte(id) {
    const idNorm = normaliserIdPratique(id);
    if (!REPRESENTATIONS_PRATIQUES[idNorm]) return null;
    return obtenirRepresentationPratique(id);
}

/** Code court INTERNE (SOM/STD/SPE/DEN/CIB) : pour comparer, jamais pour afficher. @param {string} id @returns {string} */
function obtenirCodePratique(id) {
    return obtenirRepresentationPratique(id).code;
}

/** Sigle AFFICHÉ (CUM/HYB/SPE/DEN/STD), 21 et 27 nov. 2026. @param {string} id @returns {string} */
function obtenirSiglePratique(id) {
    return obtenirRepresentationPratique(id).sigle;
}

/** Couleur sous forme var(--…) (style inline / Chart.js). @param {string} id @returns {string} */
function obtenirCouleurPratique(id) {
    return 'var(' + obtenirRepresentationPratique(id).couleurVar + ')';
}

/** Libellé de famille (« Cumulative » / « Hybride » / « PAN »). @param {string} id @returns {string} */
function obtenirLabelFamillePratique(id) {
    return obtenirRepresentationPratique(id).famille;
}

/**
 * Génère le badge HTML court d'une pratique — GÉNÉRATEUR UNIQUE.
 * Sortie 100 % contrôlée (codes du registre, jamais de donnée utilisateur) → pas
 * d'échappement requis, zéro handler inline (conforme CSP script-src 'self').
 * @param {string} id - identifiant de pratique
 * @returns {string} `<span class="badge-type-pratique badge-type-std">HYB</span>` (la classe suit le code interne,
 *          le texte, le sigle affiché)
 */
function genererBadgePratiqueHTML(id) {
    const rep = obtenirRepresentationPratique(id);
    return '<span class="badge-type-pratique ' + rep.classe + '">' + rep.sigle + '</span>';
}

// ============================================================================
// LA FAMILLE SE DÉDUIT DES RÉGLAGES (28 nov. 2026)
// ============================================================================
// Définition rapportée par Grégoire de la communauté de pratique sur les PAN (rencontre du 27 nov. ; arrêtée le 28 nov.,
// 7 h 01 à 7 h 12) :
//   - la note ne se construit pas par cumul : pratique alternative de notation (STD, SPE, DEN), inchangée ;
//   - la note se construit par cumul et aucune note n'est révisée : CUMULATIVE ;
//   - la note se construit par cumul et une note peut être révisée en cours d'apprentissage : HYBRIDE.
// Deux types cumulent, quels que soient leurs noms internes : `sommative` et `standards`. Rendent une pratique hybride,
// un seul suffit : (1) un bloc RETENU (la sélection garde les N meilleures, les N plus récentes ou les plus récentes
// parmi les meilleures, seule ou à côté d'un bloc où tout compte) ; (2) des jetons de REPRISE réellement offerts.
// Ne rendent pas hybride : les jetons de délai seuls, le verrou, les anciennes clés « remplacement », « plafonnement »,
// « portfolio » qu'aucun calcul n'applique (elles ne sont pas lues ici).
//
// ⚠ L'ÉCRAN SEULEMENT. Le CALCUL suit toujours le TYPE (`obtenirCodePratique`, `obtenirCode()`, `METHODE_PAR_FAMILLE`) :
//   aucune note ne bouge, aucune donnée n'est réécrite. Tout écran qui DIT la famille d'une pratique (sigle, nom,
//   couleur, survol) passe par `familleDeduiteDeLaPratique` ; une sentinelle interdit un second lecteur par type.

/** Les types dont la note se construit par cumul. */
const TYPES_QUI_CUMULENT = Object.freeze(['sommative', 'standards']);

/** Le type que porte chaque code interne (`pratiques[0]`). */
const TYPE_PAR_CODE = Object.freeze(Object.keys(REPRESENTATIONS_PRATIQUES).reduce((t, id) => {
    t[REPRESENTATIONS_PRATIQUES[id].code] = id;
    return t;
}, {}));

/** Survols du badge, par motif (textes de Grégoire, 28 nov. 2026, 7 h 18 et 7 h 19 : ne pas reformuler). */
const SURVOLS_FAMILLE_DEDUITE = Object.freeze({
    'tout-compte': 'Cumulative : toutes les évaluations sommatives comptent, sans reprise.',
    'retenu': 'Hybride : cette pratique retient certaines productions.',
    'reprise': 'Hybride : cette pratique offre des jetons de reprise.',
    'retenu-et-reprise': 'Hybride : cette pratique retient certaines productions et offre des jetons de reprise.'
});

/**
 * Le type canonique d'une pratique, pour DIRE sa famille : `pratiques[0]` (le code de la fiche), puis `type`,
 * `configuration.type`, `config.type` (les pratiques de la démo n'ont que `configuration.type`). null si rien de connu.
 */
function _typeDeLaPratiquePourLaFamille(pratique) {
    const p = pratique || {};
    const sources = [
        Array.isArray(p.pratiques) ? p.pratiques[0] : null,
        p.type, p.configuration && p.configuration.type, p.config && p.config.type
    ];
    for (const source of sources) {
        if (!source || typeof source !== 'string') continue;
        if (Object.prototype.hasOwnProperty.call(TYPE_PAR_CODE, source)) return TYPE_PAR_CODE[source];
        const type = normaliserIdPratique(source);
        if (Object.prototype.hasOwnProperty.call(REPRESENTATIONS_PRATIQUES, type)) return type;
    }
    return null;
}

/**
 * Un bloc RETENU : la pratique a un bloc « Sélection », qui ne garde pas tout. Seul le type `standards` sélectionne
 * (`configuration.portfolio`, ou `config.portfolio`). Lu dans LE modèle à deux blocs du calcul (`lireModeleDeuxBlocs`,
 * 29 nov. 2026) : les deux blocs actifs, ou une règle de sélection seule, retiennent ; « tous », un bloc
 * « Obligatoires » seul, ne retient rien.
 */
function _pratiqueRetientDesProductions(pratique, type) {
    if (type !== 'standards') return false;
    const config = (pratique && (pratique.configuration || pratique.config)) || {};
    return lireModeleDeuxBlocs(config).selection !== null;
}

/**
 * Des jetons de REPRISE réellement offerts : le bloc de jetons que la pratique DÉCLARE (`configJetonsDeclareeDeLaPratique`,
 * evaluation-jetons.js : la lecture de `jetonsDeclares`, D5 du 24 sept. 2026) est actif et offre au moins un jeton de
 * reprise, ou la reprise ciblée avec un nombre non nul. Sans réglage : aucun (décision du 28 nov. 2026, 8 h 00 : le
 * défaut du moteur n'est pas une déclaration). Les jetons de délai ne comptent pas.
 */
function _pratiqueOffreDesReprises(pratique) {
    const jetons = (typeof window !== 'undefined' && typeof window.configJetonsDeclareeDeLaPratique === 'function')
        ? window.configJetonsDeclareeDeLaPratique(pratique) : null;
    if (!jetons || !jetons.actif) return false;
    if (jetons.reprise && Number(jetons.reprise.nombre) > 0) return true;
    const ciblee = jetons.repriseCiblee;
    // La forme plate ne porte pas de nombre pour la reprise ciblée : active, elle est offerte.
    return !!(ciblee && ciblee.actif && (ciblee.nombre === undefined || ciblee.nombre === null || Number(ciblee.nombre) > 0));
}

/**
 * LA FAMILLE D'UNE PRATIQUE, DÉDUITE DE SES RÉGLAGES — lecteur UNIQUE de ce que l'écran dit d'une pratique.
 * Pure (hors la lecture des jetons déclarés, pure elle aussi) : rien n'est lu en base, rien n'est écrit.
 * @param {object} pratique - une pratique (bibliothèque, modèle, aperçu de l'assistant) ; `{ type }` suffit
 * @returns {?{type:string, cle:string, code:string, sigle:string, famille:string, nom:string, couleurVar:string,
 *            classe:string, motif:?string, survol:?string}}
 *   - `type` : le type rangé (ce que le calcul suit) ; `cle` : la famille AFFICHÉE, clé des tables de mots
 *     (`sommative` = cumulative, `standards` = hybride, sinon le type de la PAN) ;
 *   - `code`, `sigle`, `famille`, `nom`, `couleurVar`, `classe` : la représentation de `cle` ;
 *   - `motif` : 'tout-compte', 'retenu', 'reprise', 'retenu-et-reprise', ou null pour une PAN ; `survol` : sa phrase ;
 *   - `hybrideParReprises` : vrai quand ses jetons de reprise la rendent hybride (faux pour une PAN).
 *   null quand aucun type connu ne se lit.
 */
function familleDeduiteDeLaPratique(pratique) {
    const type = _typeDeLaPratiquePourLaFamille(pratique);
    if (!type) return null;
    let cleFamille = type;
    let motif = null;
    if (TYPES_QUI_CUMULENT.indexOf(type) >= 0) {
        const retenu = _pratiqueRetientDesProductions(pratique, type);
        const reprise = _pratiqueOffreDesReprises(pratique);
        motif = retenu ? (reprise ? 'retenu-et-reprise' : 'retenu') : (reprise ? 'reprise' : 'tout-compte');
        cleFamille = motif === 'tout-compte' ? 'sommative' : 'standards';
    }
    const rep = REPRESENTATIONS_PRATIQUES[cleFamille];
    return {
        type, cle: cleFamille, code: rep.code, sigle: rep.sigle, famille: rep.famille, nom: rep.nom, couleurVar: rep.couleurVar,
        classe: 'badge-type-' + rep.code.toLowerCase(),
        motif, survol: motif ? SURVOLS_FAMILLE_DEDUITE[motif] : null,
        // 28 nov. 2026, 10 h 10 : la pratique est hybride À CAUSE de ses jetons de reprise (seuls, ou à côté d'un bloc retenu).
        // Toujours faux pour une PAN. Lu par la fiche, qui n'a pas à comparer un motif.
        hybrideParReprises: motif === 'reprise' || motif === 'retenu-et-reprise'
    };
}

/**
 * La famille déduite d'une pratique connue par son IDENTIFIANT : son entrée de bibliothèque, sinon la configuration de
 * son instance enregistrée, sinon l'identifiant lu comme un type (les pratiques codées : `sommative`, `standards`…).
 * @param {string} id @returns {?object} voir `familleDeduiteDeLaPratique`
 */
function familleDeduiteParId(id) {
    if (!id) return null;
    let donnees = null;
    try { donnees = trouverPratiqueEnBibliotheque(id); } catch (e) { donnees = null; }
    if (!donnees) {
        const instance = pratiquesEnregistrees.get(id);
        donnees = (instance && instance.config) || { type: id };
    }
    return familleDeduiteDeLaPratique(donnees);
}

/** La famille déduite de la pratique ACTIVE du groupe-cours, ou null sans pratique résolue. */
function familleDeduiteDeLaPratiqueActive() {
    try {
        const designation = designerPratiqueActive();
        if (designation.etat !== 'ok') return null;
        return familleDeduiteDeLaPratique(designation.donnees || { type: designation.famille });
    } catch (e) {
        console.warn('[Registre] Famille de la pratique active illisible :', e.message || e);
        return null;
    }
}

/**
 * Le badge court de la famille DÉDUITE, avec son survol — générateur unique des badges CUM et HYB. Sortie contrôlée
 * (sigles et phrases du registre, jamais une donnée utilisateur ; apostrophes absentes des survols).
 * @param {?object} famille - le retour de `familleDeduiteDeLaPratique`
 * @param {string} [survolSansMotif] - le survol d'une PAN (texte statique de l'appelant)
 * @returns {string} HTML, ou '' sans famille
 */
function genererBadgeFamilleDeduiteHTML(famille, survolSansMotif) {
    if (!famille) return '';
    const survol = famille.survol || survolSansMotif || '';
    return '<span class="badge-type-pratique ' + famille.classe + '"' + (survol ? ' title="' + survol + '"' : '') + '>'
        + famille.sigle + '</span>';
}

// ============================================================================
// ÉTAT DU REGISTRE
// ============================================================================

/**
 * Map des pratiques enregistrées
 * Clé : ID de la pratique (string)
 * Valeur : Instance de la pratique (object implémentant IPratique)
 */
const pratiquesEnregistrees = new Map();


// ============================================================================
// ENREGISTREMENT DE PRATIQUES
// ============================================================================

/**
 * Enregistre une nouvelle pratique dans le registre
 *
 * @param {string} id - Identifiant unique de la pratique (ex: 'pan-standards')
 * @param {Object} instance - Instance de la classe implémentant IPratique
 * @throws {Error} Si l'ID est vide ou si la pratique est invalide
 *
 * @example
 * const pratiquePAN = new PratiquePANStandards();
 * enregistrerPratique('pan-standards', pratiquePAN);
 */
function enregistrerPratique(id, instance) {
    // Validation de l'ID
    if (!id || typeof id !== 'string' || id.trim() === '') {
        throw new Error('L\'ID de la pratique doit être une chaîne non vide');
    }

    // Validation de l'instance
    if (!instance || typeof instance !== 'object') {
        throw new Error('L\'instance de la pratique doit être un objet');
    }

    // Validation des méthodes obligatoires (contrat IPratique)
    const methodesRequises = [
        'obtenirNom',
        'obtenirId',
        'obtenirDescription',
        'calculerPerformance',
        'calculerCompletion',
        'calculerDetailsCompletion'    // #871 : { remis, total } — calculerCompletion en découle, l'affichage le lit
        // #1368 (1.305, 27 déc. 2026) : `detecterDefis`, `identifierPattern` et `genererCibleIntervention` sortent du
        // contrat. Aucun écran ne les lisait depuis #551 ; le dépistage vivant passe par `determinerCibleIntervention`
        // et `identifierPatternActuel` (js/profil-etudiant-calculs.js).
    ];

    for (const methode of methodesRequises) {
        if (typeof instance[methode] !== 'function') {
            throw new Error(
                `La pratique "${id}" doit implémenter la méthode "${methode}"`
            );
        }
    }

    // Vérifier cohérence ID
    const idInstance = instance.obtenirId();
    if (idInstance !== id) {
        console.warn(
            `Incohérence d'ID : enregistrement "${id}" mais instance retourne "${idInstance}"`
        );
    }

    // Enregistrer la pratique
    pratiquesEnregistrees.set(id, instance);

}

// ============================================================================
// HELPER : Construction de config complète
// ============================================================================

/**
 * Construit une config complète pour PratiqueConfigurable
 * en fusionnant les champs racine et config interne.
 *
 * Certaines pratiques ont les champs (id, nom, echelle...) à la racine,
 * d'autres dans pratiqueData.config. Cette fonction normalise les deux formats.
 *
 * NOUVEAU (Beta 96.2): Charge l'échelle par ID si non embarquée
 *
 * @param {Object} pratiqueData - Données de la pratique depuis pratiquesConfigurables
 * @returns {Object} Config complète prête pour PratiqueConfigurable
 */
/** #762 — la méthode de calcul de chaque famille, quand une pratique ne porte pas de `calcul_note`. */
const METHODE_PAR_FAMILLE = {
    sommative: 'moyenne_ponderee',
    specifications: 'specifications',
    denotation: 'jugement_global',
    standards: 'conversion_niveaux',
    // Lot 1 de la pratique « Par standards » (21 nov. 2026) : la méthode arrêtée au lot 0. Aucun moteur ne la calcule
    // encore (lot 4) : `PratiqueConfigurable.calculerPerformance` rend null et la pratique dit pourquoi.
    cibles: 'niveaux_par_cible'
};

/**
 * #465 (24 déc. 2026) — CE QUE LA FICHE ET L'ASSISTANT ÉCRIVENT PRIME SUR L'INSTANTANÉ `.config`.
 *
 * « Dériver une variante » (Labo › Exploration des pratiques ; `dupliquerPratique`, pratiques.js) écrit dans la copie un
 * instantané résolu (`.config`), à côté des champs que la fiche et l'assistant éditent (`type`, `calcul_note`,
 * `configuration.*`). Une maquette adoptée le garde. Ni la fiche ni l'assistant n'écrivent `.config` :
 * tant qu'il passait en premier, une cible retirée d'une copie en dénotation restait exigée (80 plafonné à 59, mesuré),
 * une cible ajoutée n'était pas exigée, et un type changé gardait la méthode de l'ancien.
 * Ordre : la racine, puis `configuration`, puis `.config` (le repli : la forme d'import, #712, qui n'a que lui).
 * Une pratique sans `.config` se lit exactement comme avant. À sa naissance, une copie porte trois fois la même valeur :
 * rien ne change pour elle tant qu'on ne la retouche pas. Fonctions pures.
 */
function _typeEcrit(pratiqueData) {
    const p = pratiqueData || {};
    return p.type || (p.configuration && p.configuration.type) || (p.config && p.config.type) || undefined;
}
function _champEcrit(pratiqueData, champ) {
    const p = pratiqueData || {};
    return p[champ] || (p.configuration && p.configuration[champ]) || (p.config && p.config[champ]) || undefined;
}
/** Le `calcul_note` porté : celui de la racine, sinon celui de l'instantané s'il est de la même famille que le type écrit. */
function _calculNotePorte(pratiqueData) {
    const p = pratiqueData || {};
    if (p.calcul_note) return p.calcul_note;
    const instantane = p.config || {};
    if (!instantane.calcul_note) return undefined;
    const ecrit = p.type || (p.configuration && p.configuration.type);
    // Un type changé depuis la copie : la méthode de l'instantané est celle de l'ANCIEN type, elle ne se lit plus.
    if (ecrit && instantane.type && normaliserIdPratique(ecrit) !== normaliserIdPratique(instantane.type)) return undefined;
    return instantane.calcul_note;
}

/**
 * Assemblage de la 1.300.0 (26 déc. 2026) — LA CORRECTION DE #465 CHANGE-T-ELLE LA LECTURE DE CETTE PRATIQUE ?
 * Vrai seulement quand elle porte un instantané `.config` et qu'un de ses réglages en diffère : une variante dérivée ou
 * une maquette adoptée, PUIS retouchée. Lu par `js/notes-changees.js` (`CORRECTIONS`, 1.300.0) : la liste des notes
 * changées ne s'ouvre que pour elle, pas pour une note qui a bougé pour une autre raison. Pure, n'écrit rien.
 * @param {Object|null} pratiqueData - une entrée de `pratiquesConfigurables`
 * @returns {boolean}
 */
function retoucheeDepuisSonInstantane(pratiqueData) {
    const instantane = pratiqueData && pratiqueData.config;
    if (!instantane || typeof instantane !== 'object') return false;
    const differe = (avant, maintenant) => !!avant && JSON.stringify(avant) !== JSON.stringify(maintenant);
    return differe(instantane.type && normaliserIdPratique(instantane.type), normaliserIdPratique(_typeEcrit(pratiqueData)))
        || differe(instantane.calcul_note, _calculNotePorte(pratiqueData))
        || ['seuils', 'portfolio', 'objectifs'].some((champ) => differe(instantane[champ], _champEcrit(pratiqueData, champ)));
}

/**
 * #465 (24 déc. 2026, résiduel #326) — LA FORME ANCIENNE SE RELIT COMME LE MOTEUR LA LIT.
 * Une pratique de forme ancienne ne porte que `.config` (copies d'avant le 21 juin 2026, anciens imports) : ni `type`
 * ni `configuration` à la racine. Le moteur la résout (#712 : `configuration` se lit `.configuration`, sinon `.config`),
 * mais l'assistant ne relisait que la racine et l'ouvrait vide. Cette vue rend la même pratique avec `type`,
 * `calcul_note` et `configuration` à la racine, tirés de `.config` : les champs mêmes que le moteur y lit, sans
 * l'enveloppe ni l'échelle intégrée. Une pratique qui porte déjà `configuration` est rendue TELLE QUELLE (la même
 * référence). LECTURE SEULE : l'entrée reçue n'est pas modifiée, rien n'est écrit en base. Pure.
 * @param {Object|null} pratiqueData - une entrée de `pratiquesConfigurables`
 * @returns {Object|null}
 */
const CHAMPS_HORS_CONFIGURATION = ['id', 'nom', 'description', 'auteur', 'etablissement', 'discipline', 'version', 'date_creation',
    'calcul_note', 'echelle', 'configuration'];
function formeCanoniqueDeLaPratique(pratiqueData) {
    const p = pratiqueData;
    if (!p || !p.config || typeof p.config !== 'object' || p.configuration) return p;
    const configuration = {};
    Object.keys(p.config).forEach((champ) => {
        if (!CHAMPS_HORS_CONFIGURATION.includes(champ)) configuration[champ] = JSON.parse(JSON.stringify(p.config[champ]));
    });
    const vue = Object.assign({}, p, { configuration });
    if (!vue.type && p.config.type) vue.type = p.config.type;
    if (!vue.calcul_note && p.config.calcul_note) vue.calcul_note = JSON.parse(JSON.stringify(p.config.calcul_note));
    return vue;
}

/** La méthode que sa famille donne à une pratique (le type écrit, `_typeEcrit`), ou null. */
function methodeDeLaFamille(pratiqueData) {
    return METHODE_PAR_FAMILLE[normaliserIdPratique(_typeEcrit(pratiqueData))] || null;
}

/**
 * #1149, lot 3b (24 oct. 2026) — LA MÉTHODE QUE LE MOTEUR APPLIQUERA, lue comme `construireConfigComplete`
 * la lit : le `calcul_note` porté (`pan_par_objectif` normalisée, #396), sinon celle de la famille (#762).
 * `null` quand rien ne la dit : là où le moteur retombe sur `conversion_niveaux` par défaut, la chaîne
 * des étapes, elle, ne prétend pas qu'une méthode est posée. Fonction pure.
 */
function methodeDeCalculDeLaPratique(pratiqueData) {
    const p = pratiqueData || {};
    const portee = _calculNotePorte(p);   // #465 : la racine d'abord
    if (portee) return portee.methode === 'pan_par_objectif' ? 'conversion_niveaux' : (portee.methode || null);
    return methodeDeLaFamille(p);
}

/**
 * #579 (décisions de Grégoire du 8 déc. 2026, 11 h 49 et 12 h 01) — LA PRATIQUE LIT L'ÉCHELLE ELLE-MÊME.
 *
 * « Dupliquer » et « Dériver une variante » écrivent dans la copie une échelle FIGÉE (`config.echelle`, ses niveaux
 * seulement, sans repères), qu'aucun écran n'édite : les évaluations `pratique-<id>` ne pouvaient pas recevoir de
 * seuils. Lecture, sans aucune réécriture des données :
 *   · une copie faite depuis ce correctif porte `config.echelle.suitSonEchelle` : elle lit toujours l'échelle
 *     qu'elle nomme (`echelle_id`, sinon `config.echelleId` / `configuration.echelleId`) ;
 *   · une copie figée DÉJÀ PRÉSENTE (option « Suivre si rien ne change », 12 h 01) lit l'échelle nommée seulement
 *     si ses niveaux sont IDENTIQUES à la copie figée (code, min, max, valeurCalcul, dans l'ordre) : alors aucune
 *     note ne bouge, et les repères, le nom et les libellés viennent de l'échelle. Sinon, la copie figée, comme hier.
 *     Limite assumée : si l'on retouche ensuite les niveaux de l'échelle, une telle copie cesse de la suivre.
 *   · échelle nommée introuvable, ou aucune référence : la copie figée, comme hier.
 * Une évaluation verrouillée garde sa note remise (#1173) : rien ici ne la recalcule.
 * @param {Object} pratiqueData
 * @returns {Object|null} l'échelle à lire (forme de `config.echelle`), ou null sans `config.echelle`
 */
function _signatureDesNiveaux(niveaux) {
    return JSON.stringify((Array.isArray(niveaux) ? niveaux : []).map((n) => [
        n && n.code, n && n.min, n && n.max, n && (n.valeurCalcul === undefined ? null : n.valeurCalcul)]));
}
function _referenceDeLEchelle(pratique, figee) {
    const config = pratique.config || {};
    return figee.echelle_id || config.echelleId || (pratique.configuration && pratique.configuration.echelleId) || null;
}
function _echelleVivante(refId) {
    const vivante = (typeof resoudreModeleParId === 'function')
        ? resoudreModeleParId('echelle', refId)
        : ((db.getSync(cle('echellesTemplates'), []) || []).find((e) => e && e.id === refId) || null);
    return (vivante && Array.isArray(vivante.niveaux) && vivante.niveaux.length > 0) ? vivante : null;
}
function _echelleSuivie(figee, vivante) {
    const lue = Object.assign({}, figee, { echelle_id: vivante.id, echelle_nom: vivante.nom, niveaux: vivante.niveaux });
    ['seuilSuffisance', 'seuilMaitrise'].forEach((k) => { if (vivante[k] !== undefined) lue[k] = vivante[k]; else delete lue[k]; });
    return lue;
}
/**
 * #1346 (Grégoire, 8 déc. 2026, 12 h 00) — « AFFICHAGE DE LA NOTE » : UNE SEULE LECTURE.
 * La fiche de la pratique écrit le choix à la racine (`pratique.affichageNote`,
 * `appliquerFormulaireDansCollection`) ; le PDF de rétroaction le cherchait sous `configuration`,
 * où personne ne l'écrit : sans choix enregistré dans l'évaluation, l'élève recevait la note
 * complète même quand la fiche disait « lettre ». La racine l'emporte ; `configuration` puis
 * `config` (pratique importée) servent de repli. Sans rien : « complet ».
 * @param {Object|null} pratiqueData - l'entrée de bibliothèque de la pratique
 * @returns {'complet'|'lettre'}
 */
function affichageNoteDeLaPratique(pratiqueData) {
    const p = pratiqueData || {};
    const choix = p.affichageNote
        || (p.configuration && p.configuration.affichageNote)
        || (p.config && p.config.affichageNote);
    return choix === 'lettre' ? 'lettre' : 'complet';
}

function echelleLueDeLaPratique(pratiqueData) {
    const p = pratiqueData || {};
    const figee = (p.config || {}).echelle;
    if (!figee || figee.introuvable) return figee || null;
    const refId = _referenceDeLEchelle(p, figee);
    const vivante = refId ? _echelleVivante(refId) : null;
    if (!vivante) return figee;
    const suivre = figee.suitSonEchelle === true || _signatureDesNiveaux(figee.niveaux) === _signatureDesNiveaux(vivante.niveaux);
    return suivre ? _echelleSuivie(figee, vivante) : figee;
}

function construireConfigComplete(pratiqueData) {
    // #465 (24 déc. 2026) : pour la famille, la méthode, les cibles, le portfolio et les seuils, ce que la fiche et
    // l'assistant écrivent (racine, `configuration`) passe avant l'instantané `.config` (`_typeEcrit`, `_champEcrit`,
    // `_calculNotePorte`). L'enveloppe (nom, auteur…) et l'échelle intégrée (#579) gardent leur ordre.
    const config = pratiqueData.config || {};

    // Résoudre l'échelle (embarquée ou par référence ID)
    // #579 : l'embarquée passe par `echelleLueDeLaPratique` (l'échelle nommée, quand rien ne change ou que la copie la suit).
    let echelle = echelleLueDeLaPratique(pratiqueData) || pratiqueData.echelle;
    // #590 (verdict de Cowork, 11 oct.) : la marque `introuvable` posée plus bas voyage dans les
    // données — « Dupliquer » et « Dériver une variante » embarquent la config résolue. Embarquée,
    // elle passerait avant toute référence et figerait la copie sur une échelle vide. Elle reste
    // stockée (la validation de sauvegarde exige `config.echelle`), mais ne vaut pas résolution.
    // Son `echelle_id` reste la référence de dernier recours : la copie d'une pratique de forme
    // `.config` (#712) ne porte ni `configuration.echelleId` ni `config.echelleId` (le `return`
    // plus bas ne le recopie pas). Sans ce repli, plus aucune référence, et la copie ne se charge plus.
    let idDeLaMarque = null;
    if (echelle && echelle.introuvable) {
        idDeLaMarque = echelle.echelle_id || null;
        echelle = null;
    }
    if (!echelle) {
        // Chercher par ID dans configuration ou config, puis dans la marque écartée
        const echelleId = pratiqueData.configuration?.echelleId || config.echelleId || idDeLaMarque;
        if (echelleId) {
            // 🆕 #358 (Option A) : résolution namespacée par id (actif puis repli pool).
            const echelleRef = (typeof resoudreModeleParId === 'function')
                ? resoudreModeleParId('echelle', echelleId)
                : ((db.getSync('echellesTemplates', []) || []).find(e => e.id === echelleId) || null);
            if (echelleRef) {
                echelle = {
                    type: 'niveaux',
                    echelle_id: echelleRef.id,
                    echelle_nom: echelleRef.nom,
                    niveaux: echelleRef.niveaux
                };
            } else {
                // #590 (option A de Grégoire, 28 août 2026 : « Rien codé en dur ! ») —
                // l'échelle IDME 50/65/80/95 posée ici contredisait celle de
                // l'utilisateur. Une échelle introuvable reste VIDE et le dit : la
                // pratique se charge encore (sa note ne passe pas par ces niveaux,
                // `calculerNoteFinale` n'a aucun appelant), et aucun niveau n'est inventé.
                console.warn(`[construireConfigComplete] Échelle "${echelleId}" introuvable : aucun niveau n'est inventé (#590)`);
                echelle = {
                    type: 'niveaux',
                    echelle_id: echelleId,
                    introuvable: true,
                    niveaux: []
                };
            }
        }
    }

    // #396 (5 août 2026) : la méthode 'pan_par_objectif' est RETIRÉE (chemin jamais
    // fonctionnel — décision D2). Une config stockée qui la porte encore est
    // NORMALISÉE ici, à la LECTURE, vers le mode STD correspondant — aucune
    // écriture de données, avertissement visible.
    // #762 (6 sept. 2026) — SANS `calcul_note`, LA MÉTHODE SE DÉDUIT DE LA FAMILLE, pas d'un
    // défaut PAN-Standards. Le « Modèle sommatif » adopté par Grégoire le 2 septembre (clone
    // fidèle du gabarit `SOM-simple` : `type: 'sommative'`, pas de `calcul_note`, pas d'échelle)
    // tombait sur `conversion_niveaux`, qui exige une échelle : « Champ obligatoire manquant :
    // echelle », et la pratique était introuvable partout où le registre résout (comparateur,
    // activation, calculs). Une sommative n'a pas d'échelle à fournir. Lecture seule : le stock
    // déjà adopté est lu juste sans être réécrit. Une PAN-Standards sans échelle reste refusée.
    let calcul_note = _calculNotePorte(pratiqueData)
        || { methode: methodeDeLaFamille(pratiqueData) || 'conversion_niveaux' };
    if (calcul_note && calcul_note.methode === 'pan_par_objectif') {
        console.warn(`[construireConfigComplete] Méthode retirée « pan_par_objectif » (pratique « ${config.id || pratiqueData.id || '?'} ») — normalisée vers conversion_niveaux (#396). Ré-enregistrer la pratique au wizard pour faire disparaître cet avertissement.`);
        calcul_note = Object.assign({}, calcul_note, { methode: 'conversion_niveaux' });
    }

    // #897 (audit du 16 sept. 2026, constat A-1 ; « brancher », tranché par Grégoire le 17) —
    // LE MOTEUR LIT CE QUE L'ASSISTANT ÉCRIT. L'assistant écrit les règles spéciales d'une
    // sommative sous `configuration.conditions_speciales` ; le moteur ne connaît qu'un lecteur,
    // `calcul_note.conditions_speciales` (la forme des gabarits). Renvoi à la LECTURE, sans
    // écriture ; une pratique qui porte déjà les siennes sous `calcul_note` les garde.
    // ⚠ Seul le VERROU s'applique (PratiqueConfigurable._appliquerVerrousSommatifs) : le
    // plafonnement de l'assistant n'a qu'une condition en texte libre, voir là-bas.
    const reglesAssistant = pratiqueData.configuration?.conditions_speciales;
    if (Array.isArray(reglesAssistant) && reglesAssistant.length > 0
        && calcul_note && !calcul_note.conditions_speciales) {
        calcul_note = Object.assign({}, calcul_note, { conditions_speciales: reglesAssistant });
    }

    return {
        // Champs obligatoires - prendre de config si présent, sinon de racine
        id: config.id || pratiqueData.id,
        nom: config.nom || pratiqueData.nom,
        // Type canonique (famille) — requis par les représentations Session B
        type: _typeEcrit(pratiqueData),
        echelle: echelle,
        calcul_note: calcul_note,

        // Champs optionnels
        description: config.description || pratiqueData.description,
        auteur: config.auteur || pratiqueData.auteur,
        etablissement: config.etablissement || pratiqueData.etablissement,
        discipline: config.discipline || pratiqueData.discipline,
        version: config.version || pratiqueData.version,
        date_creation: config.date_creation || pratiqueData.dateCreation,

        // Sections de configuration
        structure_evaluations: config.structure_evaluations || pratiqueData.structure_evaluations,
        systeme_reprises: config.systeme_reprises || pratiqueData.systeme_reprises,
        gestion_criteres: config.gestion_criteres || pratiqueData.gestion_criteres,
        seuils: _champEcrit(pratiqueData, 'seuils'),
        interface: config.interface || pratiqueData.interface,
        portfolio: _champEcrit(pratiqueData, 'portfolio'),
        jetons: config.jetons || pratiqueData.jetons,
        objectifs: _champEcrit(pratiqueData, 'objectifs'),

        // Champs ajoutés par le wizard comportemental
        variante: pratiqueData.variante || null,
        reglesSpeciales: pratiqueData.reglesSpeciales || null,
        nbEvaluationsPrevues: pratiqueData.nbEvaluationsPrevues || null,

        // Configuration spécifique (pour pratiques avec approcheEvaluation, etc.)
        configuration: pratiqueData.configuration
    };
}

// ============================================================================
// DÉTECTION DE LA PRATIQUE ACTIVE
// ============================================================================

/**
 * Obtient l'ID de la pratique active depuis localStorage
 *
 * @returns {string|null} ID de la pratique active, ou null si non configuré
 *
 * @example
 * obtenirIdPratiqueActive() => "pan-standards"
 */
function obtenirIdPratiqueActive() {
    try {
        // Lot N1a (21 sept. 2026) : l'id que rend LA résolution (`designerPratiqueActive`), ou null.
        // Avant, le pointeur normalisé, repli « sommative » compris : l'export des résultats
        // simulait une sommative pour un groupe-cours sans pratique.
        const designation = designerPratiqueActive();
        return designation.etat === 'ok' ? designation.id : null;
    } catch (error) {
        console.error('Erreur lors de la lecture de la pratique active:', error);
        return null;
    }
}

/* ===============================
   LOT N1a (#710, #711, #712, #713 volet registre, #719 — 21 sept. 2026)
   LA PRATIQUE ACTIVE SE TROUVE D'UNE SEULE FAÇON

   Avant, sept fonctions répondaient « quelle est la pratique active ? », avec deux replis
   contraires (« sommative » dans modes.js, PRATIQUE_DEFAUT = « standards » chez le profil) :
   P 87 au tableau de bord, « introuvable » au profil, pour le même groupe-cours.

   Décision de Grégoire (21 sept. 2026, 14 h 31) : SANS PRATIQUE ASSIGNÉE, AUCUNE NOTE. Pas de
   repli. Rien n'est effacé : les notes reviennent dès qu'une pratique est assignée.

   La chaîne : pointeur du groupe-cours actif (brut, modes.js) → entrée de la bibliothèque
   désignée PAR SON ID (brut, puis normalisé ; jamais par son type) → configuration complète
   (`construireConfigComplete`) → instance.

   Les états :
   - 'illisible'   : (résolution seulement) assignée et trouvée, mais l'instance ne se construit pas ;
   - 'aucune'      : rien n'est assigné ;
   - 'introuvable' : un id est assigné, mais il ne mène à aucune pratique de la bibliothèque
                     (supprimée, id ancien jamais réécrit, `standards` ou `specifications` nus :
                     une instance du registre jamais configurée calculait avec SES défauts, #711,
                     ou rendait 50 % à tout le monde, #713) ;
   - 'ok'.

   ⚠ SUPPOSITION NOMMÉE : un pointeur `sommative` nu reste 'ok'. La moyenne pondérée est la
   seule famille du registre qui n'a besoin d'aucune configuration ; elle calcule juste
   aujourd'hui, au tableau de bord comme au profil. Ce n'est pas un repli : c'est ce qui est assigné.

   ⚠ AUCUNE ÉCRITURE : un pointeur ancien reste tel quel en base, seule la lecture le normalise.
   =============================== */

/**
 * L'entrée de la bibliothèque du trimestre qu'un id désigne : id brut d'abord, puis id normalisé
 * (#711 : un pointeur `pan-standards` désigne la pratique rangée sous cet id, ou sous `standards`).
 * Jamais par type : « la première pratique de la même famille » serait une pratique devinée.
 * @param {string} id
 * @returns {Object|null}
 */
function trouverPratiqueEnBibliotheque(id) {
    if (!id) return null;
    const liste = db.getSync(cle('pratiquesConfigurables'), null);
    if (!Array.isArray(liste)) return null;
    const canonique = normaliserIdPratique(id);
    return liste.find(p => p && p.id === id)
        || liste.find(p => p && p.id === canonique)
        || liste.find(p => p && normaliserIdPratique(p.id) === canonique)
        || null;
}

/** La désignation seule (sans instance) : ce que `obtenirIdPratiqueActive` et la résolution partagent. */
function designerPratiqueActive() {
    const idBrut = (typeof window.lirePointeurPratiqueGroupeCours === 'function')
        ? window.lirePointeurPratiqueGroupeCours()
        : null;
    if (!idBrut) return { etat: 'aucune', idBrut: null, id: null, donnees: null, famille: null };
    const donnees = trouverPratiqueEnBibliotheque(idBrut);
    if (donnees) {
        // La famille se lit sur l'ENTRÉE de bibliothèque (comme `obtenirTypePratiqueActive`, plus la
        // forme d'import `.config`, #712), pas sur l'instance : une Standards adoptée sans échelle
        // avant #898 n'a pas d'instance constructible, mais son portfolio calcule — ce stock garde sa note.
        const type = (donnees.configuration && donnees.configuration.type) || donnees.type || (donnees.config && donnees.config.type) || null;
        return { etat: 'ok', idBrut, id: donnees.id, donnees, famille: type ? normaliserIdPratique(type) : null };
    }
    if (normaliserIdPratique(idBrut) === 'sommative' && pratiquesEnregistrees.has('sommative')) {
        return { etat: 'ok', idBrut, id: 'sommative', donnees: null, famille: 'sommative' };
    }
    return { etat: 'introuvable', idBrut, id: null, donnees: null, famille: null };
}

/**
 * LA résolution de la pratique active du groupe-cours. Tout ce qui calcule ou écrit une note passe par ici.
 *
 * @returns {{etat:'aucune'|'introuvable'|'illisible'|'ok', idBrut:?string, famille:?string, id:?string, donnees:?Object,
 *            configuration:?Object, pratique:?Object}}
 *          `configuration` : ce que lisent le portfolio et ses règles — `.configuration`, sinon
 *          `.config` (#712, la forme d'import) ; null pour la sommative du registre.
 */
function resoudrePratiqueActive() {
    const designation = designerPratiqueActive();
    if (designation.etat !== 'ok') {
        return Object.assign({ configuration: null, pratique: null }, designation);
    }
    const pratique = obtenirPratiqueParId(designation.id);
    const donnees = designation.donnees;
    return Object.assign({}, designation, {
        // 'illisible' : une pratique EST assignée et se trouve en bibliothèque, mais son instance ne se
        // construit pas (le stock de #898 : Standards adoptée sans échelle). Ce n'est ni « aucune »
        // ni « introuvable » : on n'écrit pas « non constructible » par-dessus, on ne calcule pas non plus.
        etat: pratique ? 'ok' : 'illisible',
        configuration: donnees ? (donnees.configuration || donnees.config || null) : null,
        pratique
    });
}

/**
 * Obtient l'instance de la pratique active
 *
 * Cette fonction détecte automatiquement la pratique configurée et retourne
 * l'instance correspondante depuis le registre OU depuis PratiqueManager
 * (pour les pratiques configurables).
 *
 * NOUVEAU (Beta 92): Support pratiques configurables JSON
 * Si la pratique n'est pas dans le registre, tente de la charger via PratiqueManager
 *
 * @returns {Object|null} Instance de la pratique active, ou null si non trouvée
 *
 * @example
 * const pratique = obtenirPratiqueActive();
 * if (pratique) {
 *   const indiceP = pratique.calculerPerformance(da);
 * }
 */
function obtenirPratiqueActive() {
    // #465 (24 déc. 2026) : PLUS DE CACHE. Il ne comparait que l'identifiant : après un enregistrement qui ne
    // l'invalidait pas (l'assistant), ou dans un autre trimestre qui porte une pratique du même identifiant, la saisie
    // du jugement (son seul lecteur, `denotation-saisie-ui.js`) recevait la pratique d'avant, avec ses anciennes cibles.
    // Les calculs, eux, résolvent déjà à chaque lecture (`resoudrePratiqueActive`). Une résolution, pas d'état à tenir.
    if (!obtenirIdPratiqueActive()) {
        // Fraîche installation — pas de pratique active encore. Silent.
        return null;
    }
    return resoudrePratiqueActive().pratique || null;
}

// ============================================================================
// LISTAGE DES PRATIQUES
// ============================================================================

/**
 * Liste toutes les pratiques enregistrées
 *
 * @returns {Array<Object>} Tableau d'objets {id, nom, description, instance}
 *
 * @example
 * listerPratiquesDisponibles() => [
 *   {
 *     id: 'pan-standards',
 *     nom: 'PAN-Standards',
 *     description: 'Pratique PAN-Standards...',
 *     instance: PratiquePANStandards {...}
 *   },
 *   {
 *     id: 'sommative',
 *     nom: 'Sommative',
 *     description: 'Pratique sommative...',
 *     instance: PratiqueSommative {...}
 *   }
 * ]
 */
function listerPratiquesDisponibles() {
    const pratiques = [];

    for (const [id, instance] of pratiquesEnregistrees.entries()) {
        pratiques.push({
            id: id,
            nom: instance.obtenirNom(),
            description: instance.obtenirDescription(),
            instance: instance
        });
    }

    return pratiques;
}

/**
 * Vérifie si une pratique est enregistrée
 *
 * @param {string} id - ID de la pratique à vérifier
 * @returns {boolean} true si la pratique est enregistrée
 *
 * @example
 * pratiqueEstDisponible('pan-standards') => true
 * pratiqueEstDisponible('inexistante') => false
 */
function pratiqueEstDisponible(id) {
    return pratiquesEnregistrees.has(id);
}

/**
 * Obtient une pratique spécifique par son ID
 *
 * NOUVEAU (Beta 96.2): Support pratiques configurables JSON
 * Si la pratique n'est pas dans le registre, tente de la charger depuis pratiquesConfigurables
 *
 * @param {string} id - ID de la pratique
 * @returns {Object|null} Instance de la pratique, ou null si non trouvée
 *
 * @example
 * const pratiquePAN = obtenirPratiqueParId('pan-standards');
 */
function obtenirPratiqueParId(id) {
    // Session A volet B : normaliser l'id AU POINT DE RÉSOLUTION. Le SSOT peut
    // contenir une valeur legacy non migrée (pan-standards…) ; or depuis A-1 les
    // instances codées en dur sont enregistrées sous l'id canonique (standards…),
    // donc une résolution sur la valeur brute échouait silencieusement (bug terrain
    // 31 mai : portfolio.js → « Pratique pan-standards non disponible dans le
    // registre » → indices C/P non calculés). Les ids configurables (pan-standards-
    // bedard…) sont absents de la table → restent inchangés et résolvent comme avant.
    const idCanonique = normaliserIdPratique(id);

    // Lot N1a (#711, 21 sept. 2026) : LA BIBLIOTHÈQUE D'ABORD, le registre ensuite. Avant, un id
    // que la normalisation menait au registre (`pan-standards` → `standards`) n'atteignait jamais
    // la pratique rangée sous ce même id : l'instance du registre calculait avec SES défauts
    // (3 / meilleurs) à la place de la configuration de l'enseignant (N = 4).
    const pratiqueData = window.PratiqueManager ? trouverPratiqueEnBibliotheque(id) : null;
    if (pratiqueData) {
        try {
            // Construire la config complète en fusionnant racine + config
            // (certaines pratiques ont les champs à la racine, d'autres dans config)
            return new PratiqueConfigurable(construireConfigComplete(pratiqueData));
        } catch (error) {
            console.error(`Erreur lors du chargement de la pratique configurable "${idCanonique}":`, error);
            return null;
        }
    }

    // Pratiques codées en dur
    return pratiquesEnregistrees.get(idCanonique) || null;
}

// ============================================================================
// GESTION DU CACHE
// ============================================================================

/**
 * Invalide le cache de la pratique active
 *
 * À appeler lorsque la configuration change (ex: changement de pratique dans réglages)
 *
 * @example
 * // Après modification dans pratiques.js
 * sauvegarderModalites();
 * invaliderCachePratique();
 */
function invaliderCachePratique() {
    // #465 (24 déc. 2026) : il n'y a plus de cache à vider (`obtenirPratiqueActive` résout à chaque lecture).
    // La fonction reste pour ses appelants (fiche, écran simple, gestionnaire) : l'appeler ne coûte rien.
}

// ============================================================================
// DÉSENREGISTREMENT (pour tests)
// ============================================================================

/**
 * Désenregistre une pratique (utile pour les tests)
 *
 * @param {string} id - ID de la pratique à désenregistrer
 * @returns {boolean} true si la pratique a été désenregistrée
 */
function desenregistrerPratique(id) {
    const existed = pratiquesEnregistrees.delete(id);


    return existed;
}

/**
 * Désenregistre toutes les pratiques (utile pour les tests)
 */
function viderRegistre() {
    pratiquesEnregistrees.clear();
    invaliderCachePratique();
}

// ============================================================================
// INITIALISATION DU REGISTRE
// ============================================================================

/**
 * Initialise le registre avec les pratiques disponibles
 *
 * Cette fonction doit être appelée au chargement de l'application,
 * APRÈS avoir chargé tous les modules de pratiques.
 *
 * @example
 * // Dans main.js
 * import './pratiques/pratique-pan-standards.js';
 * import './pratiques/pratique-sommative.js';
 * import { initialiserRegistrePratiques } from './pratiques/pratique-registre.js';
 *
 * initialiserRegistrePratiques();
 */
function initialiserRegistrePratiques() {

    // Les pratiques doivent s'enregistrer elles-mêmes au chargement de leur module
    // Cette fonction vérifie simplement qu'au moins une pratique est disponible

    const nbPratiques = pratiquesEnregistrees.size;

    if (nbPratiques === 0) {
        console.warn(
            '⚠️ Aucune pratique enregistrée ! ' +
            'Assure-toi que les modules de pratiques sont chargés.'
        );
    } else {

        // Afficher les pratiques enregistrées
        for (const pratique of listerPratiquesDisponibles()) {
        }

        // Afficher la pratique active (silent si aucune — fraîche installation)
        obtenirPratiqueActive();
    }
}

// ============================================================================
// EXPORTS
// ============================================================================

/**
 * La FAMILLE canonique de la pratique active — #328 L2-b1, réécrite au lot N1b (21 sept. 2026).
 *
 * Avant, une HUITIÈME lecture du pointeur vivait ici (SSOT, puis copies, puis registre, puis
 * bibliothèque par id brut seulement) : un pointeur `standards` nu rendait « standards » pendant
 * que la résolution le disait introuvable, et chaque appelant ajoutait son repli
 * (PRATIQUE_DEFAUT, « sommative »). Elle rend maintenant la famille que porte LA désignation
 * (`designerPratiqueActive`) : lue sur l'entrée de bibliothèque désignée par son id, « sommative »
 * pour la sommative du registre, null dans tous les autres cas (aucune, introuvable).
 *
 * ⚠ Le type ne sert PLUS à fabriquer une instance ni à choisir un calcul : il ne décide que de
 * mots et de mises en forme. Un appelant qui reçoit null n'a pas de pratique — il n'en invente pas.
 * (Le paramètre `contexte` {gcId, trimestreId} est retiré : aucun appelant ne le passait.)
 *
 * @returns {string|null} 'sommative'|'standards'|'specifications'|'denotation', ou null
 */
function obtenirTypePratiqueActive() {
    try {
        const designation = designerPratiqueActive();
        return designation.etat === 'ok' ? (designation.famille || null) : null;
    } catch (e) {
        console.warn('[Registre] Résolution du type de pratique active échouée :', e.message || e);
        return null;
    }
}

/* ===============================
   #394 — RÔLES DES PRODUCTIONS DANS LE CALCUL STD (SSOT)
   Les DEUX systèmes de calcul (chemin riche calculerDetailsNoteFinale et
   instance PratiquePANStandards, snapshots compris) DOIVENT passer par ces
   trois fonctions. Décision D1 (Grégoire, 5 août 2026) :
   - une production joue le rôle de terminale ssi type === 'terminale'
     (déclaration explicite au formulaire Productions, JAMAIS une inférence
     par pondération) ;
   - le pool = artefacts déclarés, sinon toutes les productions hors
     conteneur et terminale, quelle que soit leur pondération (lot 1 des
     standards sans portfolio, 28 oct. 2026) — le conteneur « portfolio » est
     optionnel ; une catégorie ne compte qu'en hybride ; hors hybride, moins les
     productions que la pratique exclut (lot 4, 29 oct. 2026) ;
   - la récence = numéro de production décroissant (correctif 24 jan 2026),
     pas la date d'évaluation.
   =============================== */

/**
 * Identifie LA production terminale d'un corpus : type === 'terminale' strict.
 * Pas de terminale typée → null (rien n'en tient lieu, aucun fallback pondéré).
 */
function identifierProductionTerminale(productions) {
    if (!Array.isArray(productions)) return null;
    return productions.find(p => p && p.type === 'terminale') || null;
}

/**
 * Vrai si le pool STD est fait d'artefacts : au moins une production de type « Artefact » (hors terminale).
 * La règle du calcul (l'invariant du chantier « standards sans portfolio », 28 oct. 2026) et celle des mots
 * (décision Q1 : « portfolio » et « artefact » avec un « Artefact », « productions » sans) : une seule condition.
 */
function poolStdFaitDArtefacts(productions, terminalId) {
    return Array.isArray(productions)
        && productions.some(p => p && p.type === 'artefact-portfolio' && p.id !== terminalId);
}

/**
 * Lot 5 des standards sans portfolio (29 oct. 2026) — les productions et la terminale du COURS ACTIF, diagnostiques
 * retirées : la lecture de la liste du lot 4 et celle du calcul (`calculerDetailsNoteFinale`).
 * @returns {{productions: Array, terminalId: (string|null)}}
 */
function lireProductionsStdDuCoursActif() {
    const brutes = obtenirDonneesSelonMode('productions') || [];
    const productions = window.ProductionDiagnostique ? window.ProductionDiagnostique.filtrerProductions(brutes) : brutes;
    const terminale = identifierProductionTerminale(productions);
    return { productions, terminalId: terminale ? terminale.id : null };
}

/**
 * Lot 5 — LA règle de la variante des mots : « artefact » si le cours actif a au moins un « Artefact », « production »
 * sinon, y compris sans aucune production encore créée (un artefact en est une, la phrase reste vraie). L'assistant, la
 * fiche de la pratique et `obtenirTermeProduction` la lisent ; aucun ne recopie la règle.
 * @returns {boolean}
 */
function coursActifFaitDArtefacts() {
    const { productions, terminalId } = lireProductionsStdDuCoursActif();
    return poolStdFaitDArtefacts(productions, terminalId);
}

/**
 * Lot 5 — les mots de l'assistant et de la fiche de la pratique, selon la variante. Validés par Grégoire le 29 oct. 2026
 * (21 h 08 à 21 h 40), un à un : plans de travail/TEXTES-2026-10-29-standards-lot-5.md, textes 1 à 4 et 6.
 */
const MOTS_POOL_STD = {
    artefacts: {
        approche: 'Par artefacts (portfolio)',
        variante: 'Par artefacts',
        modeMeilleurs: 'N meilleurs artefacts',
        modeTous: 'Tous les artefacts',
        modeDerniers: 'N derniers artefacts',
        retenusRecapitulatif: 'Artefacts retenus',
        minimum: 'Minimum d\'artefacts évalués pour un indice P fiable'
    },
    productions: {
        approche: 'Par productions',
        variante: 'Par productions',
        modeMeilleurs: 'N meilleures productions',
        modeTous: 'Toutes les productions',
        modeDerniers: 'N dernières productions',
        retenusRecapitulatif: 'Productions retenues',
        minimum: 'Minimum de productions évaluées pour un indice P fiable'
    }
};

/**
 * Lot 5 — les mots d'une variante ; sans argument, celle du cours actif.
 * @param {boolean} [avecArtefacts]
 */
function motsPoolStd(avecArtefacts = coursActifFaitDArtefacts()) {
    return avecArtefacts ? MOTS_POOL_STD.artefacts : MOTS_POOL_STD.productions;
}

/**
 * Ids du pool STD. Avec un « Artefact » : les artefacts déclarés, comme avant (décision Q2 de Grégoire, 28 oct. 2026).
 * Sans aucun « Artefact » (lot 1 des standards sans portfolio, 28 oct. 2026) : toutes les productions hors conteneur
 * et terminale, QUELLE QUE SOIT LEUR PONDÉRATION. Avant : les seules productions non pondérées, alors que le formulaire
 * Productions exige une pondération hors « Artefact » — une pratique de laboratoires et d'examens n'avait aucune note.
 * Une catégorie (« sélection », « obligatoire ») ne compte qu'en hybride, où `calculerNoteDeuxBlocs` la lit ;
 * ailleurs, c'est un reste (l'hybride retiré) et elle ne restreint rien (retouche R1, 28 oct. 2026).
 * Sans « Artefact » et hors hybride, la pratique en retire ses productions exclues (lot 4, `productionsExcluesDuPoolStd`).
 * Les diagnostiques sont retirées en amont, par les appelants (#883).
 */
function obtenirArtefactsIdsPoolStd(productions, terminalId, configPratique) {
    if (!Array.isArray(productions)) return [];
    if (poolStdFaitDArtefacts(productions, terminalId)) {
        return productions
            .filter(p => p && p.type === 'artefact-portfolio' && p.id !== terminalId)
            .map(p => p.id);
    }
    const exclues = productionsExcluesDuPoolStd(configPratique);
    // Les anciens types « …-formatif » (que les cases des catégories écartent) n'ont plus aucun écrivain (grep, 28 oct. 2026) : non filtrés ici.
    return productions
        .filter(p => p && p.type !== 'portfolio' && p.type !== 'terminale' && p.id !== terminalId && !exclues.has(p.id))
        .map(p => p.id);
}

/**
 * Lot 4 des standards sans portfolio (29 oct. 2026) — les productions décochées sous « Productions qui comptent dans la
 * note » : `configuration.productionsExclues`, des ids, écrits au seul geste de l'enseignant·e. Une liste d'EXCLUSIONS et
 * non une catégorie (la catégorie hors hybride est un reste, retouche R1) : une production créée plus tard compte d'office,
 * un id sans production n'exclut rien. Hors hybride seulement : l'hybride désigne par ses deux listes.
 * `configPratique` absent : la pratique active — les appels d'avant le lot 4 gardent leur sens ; `{}` : aucune exclusion.
 */
function productionsExcluesDuPoolStd(configPratique) {
    const config = configPratique === undefined
        ? (typeof window.obtenirConfigPratiqueActive === 'function' ? window.obtenirConfigPratiqueActive() : null)
        : configPratique;
    if (!config || (config.categories && config.categories.actif)) return new Set();   // l'hybride : `modeHybride` du profil
    return new Set(Array.isArray(config.productionsExclues) ? config.productionsExclues : []);
}

/**
 * Ids du pool STD d'un corpus, terminale identifiée ici : ce que lisent les lecteurs secondaires (dépistage, panneau
 * « Engagement », colonne « ≥ Min. », export recherche, « à venir » du PDF ; lot 2 des standards sans portfolio, 29 oct.
 * 2026). Ils parlaient chacun des seuls « Artefact » ; ils parlent maintenant des mêmes productions que la note.
 * Les diagnostiques sont retirées en amont, par les appelants (#883), comme pour le pool.
 */
function obtenirIdsPoolStdDuCorpus(productions) {
    const terminale = identifierProductionTerminale(productions);
    return obtenirArtefactsIdsPoolStd(productions, terminale ? terminale.id : null);
}

/**
 * Mot neuf 2 du chantier (validé par Grégoire le 28 oct. 2026, 20 h 13) — POURQUOI UNE NOTE STANDARDS MANQUE quand
 * aucune production du pool n'a de note. Source unique de la phrase : le profil (`calculerDetailsNoteFinale`, champ
 * `erreur`), le rapport et l'export (`expliquerNoteNonConstructible` de la pratique) la lisent ici.
 * @param {boolean} avecArtefacts - `poolStdFaitDArtefacts` : la variante « artefact » (décision Q1)
 * @param {boolean} terminaleNotee - seule la terminale a une note (décision Q3 : la note ne se calcule pas)
 * @returns {string}
 */
function causeNoteStdSansProductionNotee(avecArtefacts, terminaleNotee) {
    if (terminaleNotee) {
        return 'Seule l\'évaluation terminale a une note. En pratique hybride, la note du cours s\'appuie aussi sur '
            + (avecArtefacts ? 'les artefacts du portfolio' : 'les productions retenues')
            + ' : elle ne se calcule pas sur la terminale seule.';
    }
    return avecArtefacts
        ? 'Aucune production n\'est encore évaluée.'   // 9 nov. 2026, 17 h 38 (Grégoire) : remplace « Aucun artefact du portfolio n'est encore évalué. », partout
        : 'Aucune production retenue pour la note n\'est encore évaluée.';
}

/**
 * Comparateur de récence des évaluations (ordre décroissant) : par NUMÉRO de
 * production — une reprise évaluée tard reste « ancienne » si sa production
 * l'est (L9 : la date d'évaluation divergeait entre les deux systèmes).
 */
function creerComparateurRecenceStd(productions) {
    const liste = Array.isArray(productions) ? productions : [];
    const numero = (ev) => {
        const prod = liste.find(p => p && p.id === ev.productionId);
        return prod?.numero || parseInt(String(ev.productionId).match(/(\d+)$/)?.[1]) || 0;
    };
    return (a, b) => numero(b) - numero(a);
}

/* ===============================
   LE CALCUL UNIQUE À DEUX BLOCS (29 nov. 2026) — décisions de Grégoire des 27, 28 et 29 nov.
   Une pratique qui cumule par sélection se LIT comme deux blocs, « Sélection » et « Obligatoires », et UN calcul en
   tire la moyenne du pool. Les modes d'avant en sont des cas, lus sans rien écrire :
     - « N meilleures », « N plus récentes », « récentes parmi les meilleures » : un bloc Sélection seul ;
     - « Toutes » : un bloc Obligatoires seul dont la non-remise est IGNORÉE (décision 1 du 29 nov.) ;
     - `categories.actif` : les deux blocs, rangés par la catégorie de chaque production.
     - la CUMULATIVE (type « sommative », second temps, 4 déc. 2026) : un bloc Obligatoires seul qui reçoit toutes les
       productions du cours, chacune à sa pondération, sans reprise ni sélection (`lireModeleCumulatif`).
   Trois réglages neufs, écrits au seul geste de l'enseignant·e dans la fiche : `categories.selection.regle` (la règle
   du bloc Sélection quand les deux blocs sont actifs), `categories.obligatoires.repartition` (« egales » ou
   « ponderation ») et `categories.obligatoires.nonRemise` (« zero » ou « ignoree »).
   Le banc `banc-equivalence-calcul-hybride-2026-11-28` fige la note et les retenues de chaque mode d'avant, au dernier
   bit : l'ORDRE DES OPÉRATIONS de ce calcul ne se réécrit pas sous une forme algébriquement égale.
   =============================== */

/** Le nombre à retenir d'un bloc Sélection quand la pratique n'en porte pas (la valeur d'avant le lot, recopiée en quatre lieux). */
const NOMBRE_A_RETENIR_PAR_DEFAUT = 4;
const REPARTITIONS_BLOC_OBLIGATOIRES = Object.freeze(['egales', 'ponderation']);
const NON_REMISES_BLOC_OBLIGATOIRES = Object.freeze(['zero', 'ignoree']);
/** La répartition de la cumulative (4 déc. 2026). Aucune pratique ne la PORTE : seul `lireModeleCumulatif` la pose. */
const REPARTITION_STRICTE = 'ponderation-stricte';

/**
 * LE MODÈLE À DEUX BLOCS d'une pratique, lu de sa configuration. Pur : rien n'est lu en base, rien n'est écrit.
 * @param {Object} configPratique - `{ portfolio, categories }` (la `configuration` de la pratique)
 * @returns {{rangement: ('categorie'|'pool'), cle: string,
 *            selection: ?{regle: string, nombreARetenir: number, poids: number},
 *            obligatoires: ?{repartition: string, nonRemise: string, poids: number}}}
 *   - `rangement` : où se lit le bloc de chaque production (la cumulative a le sien, « tout » : `lireModeleCumulatif`). « categorie » : `blocDeLaProduction` (les deux blocs :
 *     le rangement propre à la pratique, sinon la catégorie de la production). « pool » : toutes les productions du pool de la pratique vont dans son seul bloc.
 *   - `cle` : la clé de méthode d'avant le lot (« hybride », « meilleurs », « recents », « recents-meilleurs »,
 *     « tous », ou la valeur inconnue telle quelle), que le récit, le PDF et les phrases de règle lisent encore.
 *   - un bloc absent vaut null.
 */
function lireModeleDeuxBlocs(configPratique) {
    const config = configPratique || {};
    const portfolio = config.portfolio || {};
    const categories = config.categories || null;
    const reglages = _reglagesDuBlocObligatoires(categories);

    if (categories && categories.actif) {
        // Les défauts d'avant le lot, tels quels (le banc fige `{ actif: true }` seul : 4 retenues, 65 et 35).
        const { nombreARetenir, ponderation: poidsSelection } = categories.selection
            || { nombreARetenir: NOMBRE_A_RETENIR_PAR_DEFAUT, ponderation: 65 };
        const { ponderation: poidsObligatoires } = categories.obligatoires || { ponderation: 35 };
        return {
            rangement: 'categorie',
            // Le rangement PROPRE à la pratique (29 nov. 2026, soir), ou null : la lecture de repli (la catégorie de la production).
            rangementPropre: rangementPropreDeLaPratique(config),
            cle: 'hybride',
            selection: _marquerEnPoints(config, { regle: (categories.selection && categories.selection.regle) || 'meilleurs', nombreARetenir, poids: poidsSelection }),
            // Avant le lot, une obligatoire non remise valait toujours 0 en notes finales : c'est la lecture sans réglage.
            obligatoires: { repartition: reglages.repartition, nonRemise: reglages.nonRemise || 'zero', poids: poidsObligatoires }
        };
    }

    let methode = portfolio.methodeSelection || 'meilleurs';
    if (methode === 'derniers') methode = 'recents';
    if (methode === 'tous') {
        // Décision 1 du 29 nov. 2026 : une pratique « Toutes » déjà créée ne porte pas le réglage, et sa non-remise
        // reste IGNORÉE (sa note d'avant). Une pratique neuve où tout compte écrit « zero ».
        return {
            rangement: 'pool', cle: 'tous', selection: null,
            obligatoires: { repartition: reglages.repartition, nonRemise: reglages.nonRemise || 'ignoree', poids: 100 }
        };
    }
    return {
        rangement: 'pool',
        cle: methode,
        selection: _marquerEnPoints(config, { regle: methode, nombreARetenir: portfolio.nombreARetenir || NOMBRE_A_RETENIR_PAR_DEFAUT, poids: 100 }),
        obligatoires: null
    };
}

/**
 * EN POINTS, LES RÉSULTATS RETENUS COMPTENT SELON LEURS POINTS (décision de Grégoire du 4 déc. 2026, 19 h 01 ; lot du
 * 7 déc.). Une pratique qui le dit elle-même (`configuration.inscription === 'points'`) marque son bloc Sélection
 * `enPoints: true` ; ailleurs, le bloc ne porte pas la marque, et son modèle reste celui d'avant, au champ près.
 * Le tri des « meilleures » ne change pas (le pourcentage) ; seule la moyenne du bloc change (`_moyenneDuBlocSelection`).
 */
function _marquerEnPoints(config, selection) {
    if (config.inscription === 'points') selection.enPoints = true;
    return selection;
}

/**
 * Les points d'une production dans une pratique en points : sa pondération, un nombre plus grand que 0 ; null sinon (la
 * même règle que `pointsDeLaProduction`, js/tableau-notation-donnees.js, qui dit les points au tableau).
 * @param {Object|undefined} production
 * @returns {?number}
 */
function _pointsDuCalcul(production) {
    const brute = production ? production.ponderation : null;
    const n = (brute === null || brute === undefined || brute === '') ? NaN : Number(brute);
    return (Number.isFinite(n) && n > 0) ? n : null;
}

/**
 * LA MOYENNE DU BLOC SÉLECTION et ce qu'elle a additionné.
 *   - Hors points : la moyenne simple des notes retenues, à parts égales (l'expression d'avant le lot, au bit près).
 *   - En points (`selection.enPoints`) : les points obtenus sur les points possibles des productions retenues, soit la
 *     somme des pourcentages pondérés par les points, dans l'ordre des retenues, puis une seule division. Exemple de
 *     Grégoire : 10/10 et 24/40 retenus donnent (100 × 10 + 60 × 40) ÷ 50 = 68, et non (100 + 60) ÷ 2 = 80.
 *   - En points, deux replis gardent la note d'avant, au bit près : des points tous égaux (une seule retenue comprise :
 *     le résultat est le même, et l'expression d'avant le garde au dernier chiffre) ; une retenue dont la production
 *     n'a pas de points lisibles (pondération vide, nulle ou illisible, artefact) : le bloc compte alors à parts égales,
 *     comme aujourd'hui, plutôt que de lui inventer un poids.
 * @param {Array} retenues - non vide
 * @param {Object} selection - le bloc Sélection du modèle
 * @param {Array} productions
 * @returns {{moyenne: number, termes: Array<{copie: Object, production: ?Object, poids: number}>, denominateur: number,
 *            repartition: ('egales'|'ponderation')}}
 */
function _moyenneDuBlocSelection(retenues, selection, productions, regleNonRecevable) {
    const productionDe = (copie) => (productions || []).find(p => p && p.id === copie.productionId) || null;
    const points = selection.enPoints ? retenues.map(copie => _pointsDuCalcul(productionDe(copie))) : null;
    const selonLesPoints = !!points && points.every(p => p !== null) && points.some(p => p !== points[0]);
    return selonLesPoints
        ? _moyenneSelonLesPoints(retenues, points, productionDe, regleNonRecevable)
        : _moyenneAPartsEgales(retenues, productionDe, regleNonRecevable);
}

/** Le bloc Sélection à parts égales : l'expression d'avant le lot du 7 déc. 2026, au bit près. */
function _moyenneAPartsEgales(retenues, productionDe, regleNonRecevable) {
    const note = (e) => noteRetenueParLeCalcul(e, regleNonRecevable);
    return {
        moyenne: retenues.reduce((s, e) => s + note(e), 0) / retenues.length,
        termes: retenues.map(copie => ({ copie, production: productionDe(copie), poids: 1 })),
        denominateur: retenues.length,
        repartition: 'egales'
    };
}

/** Le bloc Sélection en points : la somme des notes pondérées, dans l'ordre des retenues, puis une seule division. */
function _moyenneSelonLesPoints(retenues, points, productionDe, regleNonRecevable) {
    const note = (e) => noteRetenueParLeCalcul(e, regleNonRecevable);
    let numerateur = 0;
    let denominateur = 0;
    retenues.forEach((copie, i) => {
        numerateur += note(copie) * points[i];
        denominateur += points[i];
    });
    return {
        moyenne: numerateur / denominateur,
        termes: retenues.map((copie, i) => ({ copie, production: productionDe(copie), poids: points[i] })),
        denominateur,
        repartition: 'ponderation'
    };
}

/**
 * LA CUMULATIVE, LUE COMME UN CAS DU CALCUL À DEUX BLOCS (second temps, 4 déc. 2026 ; décision de Grégoire du 28 nov.) :
 * un bloc Obligatoires seul, où TOUTES les productions du cours vont (`rangement: 'tout'`), chaque copie au poids de la
 * pondération de sa production (`poidsStrictDeLaProduction`), une production sans copie ignorée, notes finales cochées
 * ou non. Le modèle ne dépend d'aucun réglage : une pratique de type « sommative » n'en porte aucun que ce calcul lise
 * (ses restes de sélection, de deux blocs ou de productions écartées restent sans effet, comme avant). Pur.
 * Le banc `banc-equivalence-cumulative-2026-12-04` fige la note de ce cas au dernier bit.
 * @returns {{rangement: 'tout', cle: string, selection: null, obligatoires: {repartition: string, nonRemise: string, poids: number}}}
 */
const MODELE_CUMULATIF = Object.freeze({
    rangement: 'tout', cle: METHODE_PAR_FAMILLE.sommative, selection: null,
    obligatoires: Object.freeze({ repartition: REPARTITION_STRICTE, nonRemise: 'ignoree', poids: 100 })
});
function lireModeleCumulatif() {
    return MODELE_CUMULATIF;
}

/**
 * E1 (décision de Grégoire, 28 oct. 2026, 14 h 43) — LE POIDS D'UNE PRODUCTION DANS LA CUMULATIVE : sa pondération, et
 * une pondération de 0 vaut 0 (un travail formatif : la production reste hors de la note). Une pondération absente
 * (champ vide), illisible, ou une production introuvable garde le poids de 1. Se lit au calcul : le stock suit sans
 * écriture. (Venue de `PratiqueSommative._ponderationDe`, le 4 déc. 2026 : la règle vit avec le calcul qui l'applique.)
 * @param {Object|undefined} production
 * @returns {number}
 */
function poidsStrictDeLaProduction(production) {
    return ponderationSansValeur(production) ? 1 : Number(production.ponderation);
}

/**
 * La pondération d'une production est-elle SANS VALEUR (champ vide, illisible, production introuvable) ? C'est le cas
 * où la cumulative lui donne le poids de 1 (E1) ; une pondération de 0 a une valeur. Séparée le 4 déc. 2026 (fiches de
 * la notation, point 4, #483) pour que le tableau de notation dise ce cas avec la règle du calcul, sans la recopier.
 * @param {Object|undefined} production
 * @returns {boolean}
 */
function ponderationSansValeur(production) {
    const brute = production ? production.ponderation : undefined;
    if (brute === undefined || brute === null || brute === '') return true;
    return !Number.isFinite(Number(brute));
}

/**
 * LE RANGEMENT PROPRE À UNE PRATIQUE (décision de Grégoire, 29 nov. 2026) : `configuration.categories.rangement`, un
 * objet `{ idDeProduction: 'selection' | 'obligatoire' }`. Une production absente de cet objet est hors de la note.
 * Il naît au premier geste de rangement dans la fiche (une copie ENTIÈRE de ce que la pratique lisait), jamais à
 * l'ouverture. null tant que la pratique n'en porte pas : elle lit alors la catégorie de chaque production.
 * @param {Object} configPratique
 * @returns {?Object}
 */
function rangementPropreDeLaPratique(configPratique) {
    const rangement = configPratique && configPratique.categories && configPratique.categories.rangement;
    return (rangement && typeof rangement === 'object' && !Array.isArray(rangement)) ? rangement : null;
}

/**
 * LE BLOC D'UNE PRODUCTION POUR UNE PRATIQUE À DEUX BLOCS — le lecteur UNIQUE du rangement (le calcul, la fiche, le
 * récit du profil, la carte de la note, le panneau des habiletés, le PDF de l'élève). Aucun autre code ne lit la
 * catégorie d'une production.
 *   - La pratique porte son rangement : c'est lui, et lui seul. Deux pratiques du même trimestre peuvent ranger
 *     différemment la même production ; ranger dans l'une ne change rien pour l'autre.
 *   - Elle n'en porte pas : la catégorie écrite sur la production (la lecture de repli des pratiques jamais rouvertes).
 * @param {?Object} rangementPropre - `rangementPropreDeLaPratique(configuration)`
 * @param {Object} production
 * @returns {?('selection'|'obligatoire')} null : hors de la note
 */
function _blocSelonLeRangement(rangementPropre, production) {
    if (!production) return null;
    const bloc = rangementPropre ? rangementPropre[production.id] : production.categorie;
    return (bloc === 'selection' || bloc === 'obligatoire') ? bloc : null;
}

/** @param {Object} configPratique @param {Object} production @returns {?('selection'|'obligatoire')} voir `_blocSelonLeRangement` */
function blocDeLaProduction(configPratique, production) {
    return _blocSelonLeRangement(rangementPropreDeLaPratique(configPratique), production);
}

/**
 * Les deux réglages neufs du bloc Obligatoires, tels que la pratique les PORTE (`categories.obligatoires`) : la
 * répartition (« egales » sans réglage) et la non-remise (null sans réglage : l'appelant pose la lecture d'avant le lot).
 * Une valeur inconnue se lit comme l'absence de réglage.
 */
function _reglagesDuBlocObligatoires(categories) {
    const portes = (categories && categories.obligatoires) || {};
    return {
        repartition: REPARTITIONS_BLOC_OBLIGATOIRES.indexOf(portes.repartition) >= 0 ? portes.repartition : 'egales',
        nonRemise: NON_REMISES_BLOC_OBLIGATOIRES.indexOf(portes.nonRemise) >= 0 ? portes.nonRemise : null
    };
}

/**
 * Les copies qu'un bloc Sélection RETIENT, selon sa règle. Les tris sont stables : l'ordre de stockage départage deux
 * notes égales à la coupure (audit du 5 sept. 2026, D-2b). Une règle inconnue coupe à N dans l'ordre de stockage : le
 * comportement d'avant le lot, figé par le banc ; aucune pratique écrite par l'application n'en porte.
 */
function _retenirSelonLaRegle(copies, regle, nombreARetenir, parRecence, regleNonRecevable) {
    const parNote = (a, b) => noteRetenueParLeCalcul(b, regleNonRecevable) - noteRetenueParLeCalcul(a, regleNonRecevable);
    let retenues = [...copies];
    if (regle === 'meilleurs' || regle === 'hybride') {
        retenues.sort(parNote);
    } else if (regle === 'recents') {
        retenues.sort(parRecence);
    } else if (regle === 'recents-meilleurs') {
        // La meilleure moitié (fixe à 50 %, décision du 28 nov. 2026, 8 h 30), puis les plus récentes de cette moitié.
        const nombreMeilleurs = Math.max(1, Math.ceil(retenues.length * 0.5));
        retenues.sort(parNote);
        retenues = retenues.slice(0, nombreMeilleurs);
        retenues.sort(parRecence);
    }
    return retenues.slice(0, nombreARetenir);
}

/**
 * « Selon la pondération de chaque production » n'est offert, et n'est appliqué, que si CHAQUE production du bloc
 * Obligatoires porte une pondération non nulle, et jamais avec des artefacts, qui n'ont pas de pondération propre
 * (décision 2 du 29 nov. 2026). Sinon le bloc compte à parts égales.
 * @param {Array} productionsDuBloc
 * @returns {boolean}
 */
function repartitionSelonPonderationPossible(productionsDuBloc) {
    return Array.isArray(productionsDuBloc) && productionsDuBloc.length > 0
        && productionsDuBloc.every(p => p && p.type !== 'artefact-portfolio' && Number(p.ponderation) > 0);
}

/**
 * LE CALCUL UNIQUE : la moyenne du pool d'un·e élève et les copies retenues, pour un modèle à deux blocs.
 * Pur : ne lit que ses arguments. La terminale, la conformité et l'agrégation finale restent à l'appelant.
 * @param {Object} modele - `lireModeleDeuxBlocs`
 * @param {Object} entrees
 * @param {Array} entrees.copies - les copies de l'élève qui entrent dans la note, au pool, dans l'ordre de stockage
 * @param {Array} entrees.productions - les productions du cours (diagnostiques déjà retirées)
 * @param {Array} entrees.idsPool - `obtenirArtefactsIdsPoolStd` pour cette pratique
 * @param {?string} entrees.terminalId
 * @param {boolean} entrees.estFinale - les notes finales sont cochées
 * @param {?string} [entrees.regleNonRecevable] - #1176 : la règle de LA pratique calculée pour une copie non recevable
 *        (`sortCopieNonRecevableDeLaPratique`) ; absente, celle de la pratique active. L'appelant a déjà sorti de
 *        `copies` celles que la règle écarte (`copieNonRecevableEcartee`) ; celles qui restent valent 0.
 * @param {?string} [entrees.regleNonRemis] - #738 : la règle du non-remis de la cumulative calculée ; « zero » : une
 *        copie « Non reçu » du bloc Obligatoires vaut 0. Absente (les autres familles) : l'appelant a déjà sorti ces
 *        copies (`copieNonRemiseHorsDuCalcul`).
 * @returns {{artefactsRetenus: Array, moyennePortfolio: ?number,
 *            blocs: {selection: ?Object, obligatoires: ?Object}}}
 *   `blocs.selection` : `{ copies, retenues, moyenne, poids, repartition, termes, denominateur }` (`termes` dans l'ordre de
 *   `retenues` ; en points, `repartition` « ponderation » et chaque terme au poids de ses points) ; `blocs.obligatoires` : `{ copies, productions,
 *   repartition (celle qui a servi), nonRemise, absentesComptees, numerateur, denominateur, moyenne, poids, termes }`.
 *   `termes` : ce que le bloc a additionné, une entrée par copie, dans l'ordre de `copies` : `{ copie, production,
 *   poids }` (`poids` : 1 à parts égales). Un lecteur qui montre les poids les lit ici ; aucun ne les relit ailleurs.
 *   Les objets de `artefactsRetenus` sont ceux de `copies` (le récit compare par identité).
 */
function calculerNoteDeuxBlocs(modele, entrees) {
    const { productions, estFinale, regleNonRecevable } = entrees;

    // 1. Le rangement : quelles copies, et quelles productions, vont dans chaque bloc.
    const { copiesSelection, copiesObligatoires, productionsObligatoires } = _rangerDansLesDeuxBlocs(modele, entrees);

    // 2. Le bloc Sélection : une partie de ses copies est retenue (le tri, toujours par la note en pourcentage).
    const retenues = modele.selection
        ? _retenirSelonLaRegle(copiesSelection, modele.selection.regle, modele.selection.nombreARetenir,
            creerComparateurRecenceStd(productions), regleNonRecevable)
        : [];

    // 3. Le bloc Obligatoires : toutes ses copies comptent.
    const reglages = modele.obligatoires;
    const somme = _sommerLeBlocObligatoires(reglages, copiesObligatoires, productionsObligatoires, estFinale, regleNonRecevable, entrees.regleNonRemis);
    const { numerateur, denominateur } = somme;

    // 4. La moyenne du pool. ⚠ Ordre des opérations figé par le banc (41 cas rougissent sous une forme égale).
    let moyennePortfolio = null;
    let moyenneSelection = null;
    let moyenneObligatoires = null;
    // Seule la moyenne du bloc Sélection change, et seulement en points (`_moyenneDuBlocSelection`, lot du 7 déc. 2026).
    const calculSelection = retenues.length > 0 ? _moyenneDuBlocSelection(retenues, modele.selection, productions, regleNonRecevable) : null;
    if (retenues.length > 0 || denominateur > 0) {
        const moySel = calculSelection ? calculSelection.moyenne : 0;
        const moyObl = denominateur > 0 ? numerateur / denominateur : 0;
        if (retenues.length > 0) moyenneSelection = moySel;
        if (denominateur > 0) moyenneObligatoires = moyObl;
        if (retenues.length > 0 && denominateur > 0) {
            moyennePortfolio = (moySel * modele.selection.poids + moyObl * reglages.poids)
                / (modele.selection.poids + reglages.poids);
        } else if (retenues.length > 0) {
            moyennePortfolio = moySel;
        } else {
            moyennePortfolio = moyObl;
        }
    }

    return {
        artefactsRetenus: [...retenues, ...copiesObligatoires],
        moyennePortfolio,
        blocs: {
            selection: modele.selection
                ? _blocSelectionCalcule(modele.selection, copiesSelection, retenues, moyenneSelection, calculSelection)
                : null,
            obligatoires: reglages
                ? {
                    copies: copiesObligatoires, productions: productionsObligatoires,
                    repartition: somme.repartition, nonRemise: reglages.nonRemise,
                    absentesComptees: somme.absentesComptees, numerateur, denominateur, moyenne: moyenneObligatoires, poids: reglages.poids,
                    termes: copiesObligatoires.map(copie => {
                        const production = productionsObligatoires.find(p => p.id === copie.productionId);
                        return { copie, production, poids: somme.poidsDeLaProduction(production) };
                    })
                }
                : null
        }
    };
}

/**
 * Le bloc Sélection tel que le calcul le rend : ses copies, ses retenues, sa moyenne, son poids, et ce que la moyenne a
 * additionné (7 déc. 2026 : en points, chaque retenue au poids de ses points ; sans retenue, aucun terme).
 */
function _blocSelectionCalcule(selection, copies, retenues, moyenne, calcul) {
    const additionne = calcul || { repartition: 'egales', termes: [], denominateur: 0 };
    return {
        copies, retenues, moyenne, poids: selection.poids,
        repartition: additionne.repartition, termes: additionne.termes, denominateur: additionne.denominateur
    };
}

/**
 * Le rangement du calcul : les copies de chaque bloc, et les productions du bloc Obligatoires (celles dont l'absence
 * peut compter). « categorie » : la catégorie de chaque production ; « pool » : tout le pool dans le seul bloc ;
 * « tout » (la cumulative) : toutes les copies reçues et toutes les productions du cours dans le bloc Obligatoires.
 */
function _rangerDansLesDeuxBlocs(modele, entrees) {
    const { copies, productions, idsPool, terminalId } = entrees;
    if (modele.rangement === 'tout') return { copiesSelection: [], copiesObligatoires: copies, productionsObligatoires: productions };
    if (modele.rangement === 'categorie') {
        const horsConteneur = productions.filter(p => p.type !== 'portfolio');
        const blocDe = (production) => _blocSelonLeRangement(modele.rangementPropre, production);
        const blocDeLaCopie = (copie) => blocDe(horsConteneur.find(p => p.id === copie.productionId));
        return {
            copiesSelection: copies.filter(copie => blocDeLaCopie(copie) === 'selection'),
            copiesObligatoires: copies.filter(copie => blocDeLaCopie(copie) === 'obligatoire'),
            // #339 (15 oct. 2026) : la terminale marquée « obligatoire » garde sa pondération à part, elle ne compte pas
            // ici. Une production marquée « obligatoire » HORS du pool, elle, compte (cas `ART_OBL_HORS` du banc, figé).
            productionsObligatoires: horsConteneur.filter(p => blocDe(p) === 'obligatoire' && p.id !== terminalId)
        };
    }
    if (modele.selection) return { copiesSelection: copies, copiesObligatoires: [], productionsObligatoires: [] };
    return { copiesSelection: [], copiesObligatoires: copies, productionsObligatoires: productions.filter(p => idsPool.includes(p.id)) };
}

/**
 * La somme du bloc Obligatoires et ce par quoi elle se divise. Une production non remise vaut 0 une fois les notes
 * finales cochées, sauf si la pratique l'ignore ; en notes provisoires, elle est toujours ignorée. « Selon la
 * pondération » : chaque note au poids de la pondération de sa production, quand la répartition est possible ; sinon, à
 * parts égales. La répartition STRICTE (la cumulative) : toujours au poids de `poidsStrictDeLaProduction`, sans repli.
 * ⚠ Ordre des opérations figé par les deux bancs d'équivalence : la somme des notes pondérées, dans l'ordre des copies,
 * puis une seule division (par l'appelant).
 * @returns {{numerateur: number, denominateur: number, absentesComptees: boolean, selonPonderation: boolean,
 *            repartition: string, poidsDeLaProduction: function(?Object): number}}
 */
function _sommerLeBlocObligatoires(reglages, copiesObligatoires, productionsObligatoires, estFinale, regleNonRecevable, regleNonRemis) {
    const aPartsEgales = () => 1;
    if (!reglages) {
        return { numerateur: 0, denominateur: 0, absentesComptees: false, selonPonderation: false, repartition: 'egales', poidsDeLaProduction: aPartsEgales };
    }
    const note = (e) => noteRetenueParLeCalcul(e, regleNonRecevable, regleNonRemis);
    const absentesComptees = !!(estFinale && reglages.nonRemise === 'zero');
    const stricte = reglages.repartition === REPARTITION_STRICTE;
    const selonPonderation = stricte || (reglages.repartition === 'ponderation'
        && repartitionSelonPonderationPossible(productionsObligatoires));
    if (selonPonderation) {
        const poidsDeLaProduction = stricte
            ? poidsStrictDeLaProduction
            : (production) => (production ? Number(production.ponderation) : 0);
        const poidsDeLaCopie = (e) => poidsDeLaProduction(productionsObligatoires.find(p => p.id === e.productionId));
        return {
            numerateur: copiesObligatoires.reduce((s, e) => s + note(e) * poidsDeLaCopie(e), 0),
            denominateur: absentesComptees
                ? productionsObligatoires.reduce((s, p) => s + poidsDeLaProduction(p), 0)
                : copiesObligatoires.reduce((s, e) => s + poidsDeLaCopie(e), 0),
            absentesComptees, selonPonderation, repartition: stricte ? REPARTITION_STRICTE : 'ponderation', poidsDeLaProduction
        };
    }
    return {
        numerateur: copiesObligatoires.reduce((s, e) => s + note(e), 0),
        denominateur: absentesComptees ? productionsObligatoires.length : copiesObligatoires.length,
        absentesComptees, selonPonderation, repartition: 'egales', poidsDeLaProduction: aPartsEgales
    };
}

/* ===============================
   #706 — CE QUI ENTRE DANS LA NOTE DU COURS (SSOT des quatre familles et des deux systèmes)
   Règle arrêtée par Grégoire le 5 septembre 2026, après l'audit de la pratique de notation
   (Rapports/AUDIT-pratique-de-notation-2026-09-05.md, C-1) : une évaluation NON VERROUILLÉE
   — brouillon de l'enregistrement automatique (#674), reprise pas encore réévaluée
   (evaluation-jetons.js, `verrouillee: false`), copie déverrouillée pour modification —, ou
   dont la portée `ponderationCouverte` est INCOMPLÈTE, N'ENTRE PAS dans la note du cours.
   Les DEUX systèmes (calculerDetailsNoteFinale et chaque calculerPerformance) passent ici,
   et le profil comme l'export disent combien ont été écartées (compterEvaluationsEcarteesDeLaNote).

   ⮕ LOT A DU CADRAGE DU 16 SEPT. 2026 (#737, #741, #718) — LA MÊME RÈGLE VAUT PARTOUT :
   « une copie compte quand l'enseignant l'a ENREGISTRÉE, avec ou sans commentaire final ».
   La complétion (SOM, configurable, STD, snapshots), le dépistage (moyennes par critère,
   IPB, défi spécifique, directions, performance des N derniers artefacts, carte RàI) et le
   niveau de la note globale (échelle commune) lisent CE prédicat, et plus jamais
   `e.retroactionFinale` (le filtre datait de la lecture de la prose, #529). Un brouillon
   (verrouillee: false) ne compte donc nulle part — décision de Grégoire, 16 sept. 2026.

   ⚠ « Incomplète » se juge SANS relire la grille : la porte #674 refuse d'enregistrer une
   portée partielle, donc une évaluation verrouillée est complète à l'enregistrement — sauf
   le zéro « rien couvert » (portée 0 : évaluation enregistrée sans aucun critère, ou fossile
   #697), écarté lui aussi. Comparer la portée à la grille COURANTE (grille rééditée après
   coup) est #705, à trancher après le 14 : pas ici. Les évaluations d'avant le 2 septembre
   n'ont pas de portée déclarée (undefined) : elles comptent comme avant.
   ⚠ Conséquence nommée : une copie enregistrée sans aucun critère (0 sur portée 0) ne pèse
   plus 0 dans une moyenne sommative — un « non remis » qui doit compter 0 se note.
   =============================== */

/**
 * Vrai si l'évaluation compte dans la note du cours ; faux pour une remplacée (voir E4 ci-dessous), une sans note,
 * un brouillon (non verrouillée), une portée nulle ou une copie « Incomplet ; travail en cours ».
 * @param {Object} evaluation
 * @param {Array} [evaluations] - la liste où chercher la reprise d'une originale gardée (sinon : le stockage)
 * @returns {boolean}
 */
function evaluationEntreDansLaNote(evaluation, evaluations) {
    if (!evaluation) return false;
    if (evaluation.remplaceeParId && originaleEstRemplacee(evaluation, evaluations)) return false;
    return _copieCompteParElleMeme(evaluation);
}

/* #1064 (23 déc. 2026) — LE VERROU D'UNE ORIGINALE REMPLACÉE QU'ON CORRIGE.
   « Modifier l'évaluation » (Liste) et « Déverrouiller » (formulaire) écrivent `verrouillee: false` sur l'originale
   pour qu'on la corrige ; « Verrouiller » le rend. Quitter sans verrouiller laissait l'originale déverrouillée pour
   de bon : la reprise retirée ensuite, elle était restaurée en brouillon et sortait de la note (95 au lieu de 68
   au banc) ; et tant que la reprise attendait d'être réévaluée, la production ne comptait plus du tout.
   Le déverrouillage pose donc `verrouAReprendre` sur l'originale qui était verrouillée. Tant qu'elle le porte et
   qu'elle est remplacée, elle compte comme avant d'être ouverte (ce n'est pas un brouillon) ; le retrait de la
   reprise lui rend son verrou (`reprendreVerrouOriginale`) ; « Verrouiller » l'efface. Une originale qui n'était
   pas verrouillée avant ne le porte pas : elle reste le brouillon qu'elle était.
   STOCK : une originale déjà laissée déverrouillée avant ce correctif n'a pas la marque ; rien ne la distingue
   d'un brouillon, elle reste « Non verrouillée » au retrait de sa reprise, à reverrouiller à la main. */

/** L'évaluation est-elle un brouillon (non verrouillée) ? Pas l'originale remplacée dont le verrou est à reprendre. */
function evaluationEstBrouillon(evaluation) {
    if (!evaluation || evaluation.verrouillee !== false) return false;
    return !(evaluation.verrouAReprendre === true && evaluation.remplaceeParId);
}

/**
 * Au retrait de sa reprise : l'originale reprend le verrou qu'elle avait avant d'être ouverte pour correction.
 * Mutation en place ; l'appelant écrit. @returns {boolean} vrai si le verrou a été rendu
 */
function reprendreVerrouOriginale(evaluation) {
    if (!evaluation || evaluation.verrouAReprendre !== true) return false;
    delete evaluation.verrouAReprendre;
    evaluation.verrouillee = true;
    return true;
}

/** Tout ce qui décide qu'une copie compte, sauf son remplacement. */
function _copieCompteParElleMeme(evaluation) {
    if (evaluationTravailEnCours(evaluation)) return false;   // statut incomplet (25 oct. 2026) : verrouillée ou non
    if (evaluation.noteFinale === null || evaluation.noteFinale === undefined) return false;
    if (evaluationEstBrouillon(evaluation)) return false;
    if (evaluation.ponderationCouverte === 0) return false;
    return true;
}

/**
 * E4 (décision de Grégoire, 28 oct. 2026, 14 h 45) — UNE ORIGINALE GARDÉE COMPTE JUSQU'À CE QUE SA REPRISE
 * ENTRE DANS LA NOTE. `appliquerJetonReprise` marque l'originale (`remplaceeParId`) dès l'octroi, et la reprise
 * naît déverrouillée : avant E4, ni l'une ni l'autre ne comptait, et la production sortait de la note jusqu'à la
 * réévaluation (SOM-C7, SPE-C4, STD-C5 du banc du 28 oct.). Maintenant l'originale compte tant que sa reprise ne
 * compte pas d'elle-même (évaluée, verrouillée, ni « Incomplet » ni de portée 0) ; la reprise la remplace alors.
 * Une reprise de reprise se lit maillon par maillon : chaque originale ne regarde que SA reprise.
 * Restent remplacés comme avant : un doublon réconcilié (#360, `reconcilieParDoublon`), et une originale dont la
 * reprise est introuvable (dans la liste fournie, sinon dans le stockage). Une originale SUPPRIMÉE (réglage
 * « Supprimer ») n'est plus là : rien ne reste à compter, la production reste hors de la note d'ici là.
 * ⚠ Se lit AU CALCUL : les copies déjà marquées suivent sans écriture ; les captures déjà prises gardent leurs valeurs.
 * @param {Object} evaluation - une copie qui porte `remplaceeParId`
 * @param {Array} [evaluations]
 * @returns {boolean} vrai si la copie est hors de la note parce que remplacée
 */
function originaleEstRemplacee(evaluation, evaluations) {
    if (!evaluation || !evaluation.remplaceeParId) return false;
    if (evaluation.reconcilieParDoublon) return true;
    const reprise = _indexDesEvaluations(Array.isArray(evaluations) ? evaluations : _lireEvaluationsDuCalcul())
        .get(evaluation.remplaceeParId);
    return !reprise || _copieCompteParElleMeme(reprise);
}

function _lireEvaluationsDuCalcul() {
    // Le lecteur des calculs : il suit la simulation du Comparateur et la mémoïsation d'un lot de calculs (modes.js).
    if (typeof obtenirDonneesSelonMode === 'function') return obtenirDonneesSelonMode('evaluationsSauvegardees') || [];
    return (typeof db !== 'undefined' && typeof cle === 'function') ? (db.getSync(cle('evaluationsSauvegardees'), []) || []) : [];
}

// Retouche E4 (mesure du 28 oct. 2026) — L'INDEX NE SURVIT PAS AU LOT QUI L'A CONSTRUIT. Hors cours actif,
// `obtenirDonneesSelonMode` rend la référence de `db.getSync`, et `memoryCache` rend la même d'un appel à l'autre ;
// `appliquerJetonReprise` (evaluation-jetons.js) modifie CE tableau en place (`remplaceeParId` posé, `push` de la
// reprise) puis le réécrit. Un index gardé par tableau y lisait la reprise « introuvable » : l'originale sortait de la
// note. D'où : un index par lot de calculs (`jetonCacheLecture`, modes.js : un objet neuf à chaque lot) ou par jeu
// simulé (le Comparateur, le P des snapshots : des tableaux construits pour le calcul) ; partout ailleurs, reconstruit
// à chaque lecture. Les trois lots (indices.js, portfolio.js, tableau-bord-apercu.js) sont synchrones et n'écrivent
// pas les évaluations : rien ne modifie le tableau pendant leur durée.
const _indexParLot = new WeakMap();
function _indexDesEvaluations(liste) {
    if (!Array.isArray(liste)) return new Map();
    const lot = _lotQuiGardeLIndex(liste);
    let parListe = lot ? _indexParLot.get(lot) : null;
    let index = parListe ? parListe.get(liste) : null;
    if (!index) {
        index = new Map();
        liste.forEach(e => { if (e && e.id) index.set(e.id, e); });
        if (lot) {
            if (!parListe) { parListe = new WeakMap(); _indexParLot.set(lot, parListe); }
            parListe.set(liste, index);
        }
    }
    return index;
}

function _lotQuiGardeLIndex(liste) {
    const simule = typeof obtenirDonneesSimulationOuNull === 'function' ? obtenirDonneesSimulationOuNull('evaluationsSauvegardees') : null;
    if (simule === liste) return liste;
    return typeof jetonCacheLecture === 'function' ? jetonCacheLecture() : null;
}

/**
 * Lot A du cadrage du 16 sept. 2026 (#738, volet complétion) — LA COPIE EST NON REMISE.
 * Deux valeurs pour une seule réalité : « non-remis », que l'ancien menu écrivait, et
 * « non-recu », que le menu de remise écrit depuis février 2026 (c'est aussi sa valeur par
 * défaut). La complétion ne compte JAMAIS une copie non remise, quelle que soit la pratique ;
 * ce que sa NOTE vaut reste la règle de sa famille (cadrage du 5 sept., hors de ce prédicat).
 * ⚠ Un seul lecteur de ces deux chaînes dans les calculs : ici. Un site qui les recopie
 * en oublie une (mesuré le 16 sept. : STD et les snapshots ne lisaient que « non-remis »).
 * @param {Object} evaluation
 * @returns {boolean}
 */
// E8 (mesure du 28 oct. 2026) — une copie « Non reçu » qui PORTE une note ne valait pas la même chose partout : la
// sommative la comptait, les standards la gardaient au pool, les spécifications la refusaient (SOM-C2, STD-C2, SPE-C1).
// L'écran produit cet état (une copie évaluée dont on remet le menu de remise à « Non reçu », puis qu'on enregistre).
// Réglé le 23 déc. 2026 (#738, décision du 22 déc.) : `copieNonRemiseHorsDuCalcul` et `noteRetenueParLeCalcul`.
function evaluationNonRemise(evaluation) {
    if (!evaluation) return false;
    return evaluation.statutRemise === 'non-remis' || evaluation.statutRemise === 'non-recu';
}

/**
 * Lot 30 (17 sept. 2026) — LA COPIE EST NON RECEVABLE (plagiat, IA non autorisée) : CE N'EST PAS UNE REMISE.
 * Tranché par Grégoire le 17 sept. 2026, chiffres en main : sur le pack démo, l'indice C comptait comme remise
 * la copie marquée « plagiat » de DEMO004 (90 %, « 9/10 ») pendant que la carte du profil la rangeait sous
 * « non remis ou non recevable » — aucun calcul de complétion ne lisait le statut d'intégrité. La complétion
 * (les trois familles qui comptent des productions, et les snapshots) lit maintenant CE prédicat, à côté de
 * `evaluationNonRemise`. Ce que la NOTE fait d'une telle copie ne change pas (hors de ce prédicat).
 * ⚠ SOURCE seulement : l'indice C courant se recalcule ; un snapshot déjà écrit garde sa valeur.
 * @param {Object} evaluation
 * @returns {boolean}
 */
function evaluationNonRecevable(evaluation) {
    if (!evaluation) return false;
    return evaluation.statutIntegrite === 'plagiat' || evaluation.statutIntegrite === 'ia';
}

/**
 * #1176 (lot du 9 nov. 2026, consigne `CONSIGNE-LOT-2026-11-08-copie-non-recevable-choix.md`) — CE QUE VAUT UNE COPIE
 * NON RECEVABLE DANS LA NOTE : L'UTILISATEUR CHOISIT. Décisions de Grégoire du 8 nov. 2026 (15 h 28 à 15 h 40).
 * Ce n'est la pratique de personne : « c'est lui qui sait comment il gère dans sa classe ». Deux choix :
 * - « l'écarter » : la copie est traitée EXACTEMENT comme une copie non remise, dans toutes les familles. Elle n'entre
 *   dans aucun calcul de la note (sommative : hors de la moyenne ; spécifications : un travail non remis ; standards :
 *   elle manque au portfolio, avec ce que la pratique fait déjà d'une copie manquante ; terminale : note provisoire,
 *   puis 0 une fois les notes finales cochées, comme une terminale non remise, décision 4).
 * - « lui mettre 0 » : 0 en sommative, un travail non satisfaisant en spécifications, 0 en standards (au portfolio
 *   comme à la terminale). Dénotation : sans objet, la note est un jugement saisi.
 * OÙ VIT LE CHOIX (décision 1) : la RÈGLE dans la pratique (`configuration.sortCopieNonRecevable`), et sur la COPIE
 * (`evaluation.sortCopieNonRecevable`), qui la remplace pour cette copie-là. Les deux se lisent AU CALCUL.
 * PRATIQUES EXISTANTES (décision 5) : sans règle écrite, la pratique se LIT comme son comportement d'avant ce lot
 * (sommative : 0 ; spécifications : non satisfaisant ; standards : écartée). Rien n'est écrit dans
 * `pratiquesConfigurables` tant que l'utilisateur ne choisit pas ; une copie sans le champ suit la règle.
 * ⚠ La complétion (C) ne lit pas ce choix : non remise dans les deux cas (décision 3, `evaluationCompteCommeRemise`).
 * ⚠ Les niveaux d'une copie non recevable restent hors des lectures dans les deux cas (#1228).
 * ⚠ Aucune famille ne relit `statutIntegrite` : toutes passent par les quatre fonctions ci-dessous, en nommant la
 * règle de LA pratique qu'elles calculent (le Comparateur en simule d'autres que l'active).
 * Les captures déjà prises gardent leurs valeurs jusqu'à « Recalculer les captures ».
 */
const SORTS_COPIE_NON_RECEVABLE = Object.freeze(['ecarter', 'zero']);

const VALEUR_COPIE_NON_RECEVABLE = Object.freeze({
    ecarter: Object.freeze({ sort: 'ecarter', entreDansLeCalcul: false, note: null, satisfaisante: false, dansLePortfolio: false }),
    zero: Object.freeze({ sort: 'zero', entreDansLeCalcul: true, note: 0, satisfaisante: false, dansLePortfolio: true })
});

function _sortCopieValide(sort) {
    return SORTS_COPIE_NON_RECEVABLE.includes(sort) ? sort : null;
}

/**
 * La règle d'une pratique : celle qu'elle porte, sinon son comportement d'avant ce lot (décision 5).
 * @param {Object|null} configuration - `.configuration` (ou `.config`) de l'entrée de bibliothèque ; null : aucune
 * @param {string|null} famille - 'sommative' | 'standards' | 'specifications' | 'denotation' (normalisée ici)
 * @returns {'ecarter'|'zero'|null} null : la famille n'a pas de règle (dénotation)
 */
function sortCopieNonRecevableDeLaPratique(configuration, famille) {
    const ecrite = _sortCopieValide(configuration && configuration.sortCopieNonRecevable);
    if (ecrite) return ecrite;
    const f = normaliserIdPratique(famille || (configuration && configuration.type) || '');
    if (f === 'denotation') return null;
    if (f === 'standards') return 'ecarter';
    return 'zero';   // sommative, spécifications, et une famille illisible : la valeur d'avant ce lot
}

/** La règle de la pratique active du groupe-cours ; null sans pratique (ou en dénotation). */
function sortCopieNonRecevableDeLaPratiqueActive() {
    const designation = designerPratiqueActive();
    if (designation.etat !== 'ok') return null;
    const donnees = designation.donnees;
    return sortCopieNonRecevableDeLaPratique(donnees ? (donnees.configuration || donnees.config || null) : null, designation.famille);
}

/**
 * #738 (décision de Grégoire du 10 déc. 2026, 7 h 22) — CE QUE VAUT UN TRAVAIL NON REMIS DANS LA NOTE D'UNE CUMULATIVE,
 * choisi à la création de la pratique, sur le patron de la copie non recevable (#1176) : « 0 » (il entre dans la
 * moyenne avec la note de sa copie, 0 d'ordinaire) ou « hors du calcul » (il n'y entre pas, comme une production
 * sans copie). La RÈGLE vit dans la pratique (`configuration.sortNonRemis`) ; sans règle écrite, une cumulative se lit
 * comme avant, avec son 0 : aucune note existante ne change, rien n'est écrit dans `pratiquesConfigurables`.
 * ⚠ La complétion (C) ne lit pas cette règle : un non-remis n'y compte jamais (16 sept. 2026, `evaluationCompteCommeRemise`).
 * ⚠ Les autres familles n'ont pas cette règle (null) : leur non-remis garde le traitement de leur moteur.
 * « Non remis » : `evaluationNonRemise` (« non-remis » ou « non-recu »). Une copie sans note n'entre déjà dans aucune note.
 */
const SORTS_NON_REMIS = Object.freeze(['zero', 'ecarter']);

/**
 * La règle du non-remis d'une pratique : celle qu'elle porte, sinon « zero » (le comportement d'avant #738).
 * @param {Object|null} configuration - `.configuration` (ou `.config`) de l'entrée de bibliothèque ; null : aucune
 * @param {string|null} famille - la famille ; seule la cumulative (`sommative`) a cette règle
 * @returns {'zero'|'ecarter'|null} null : la famille n'a pas cette règle
 */
function sortNonRemisDeLaPratique(configuration, famille) {
    const f = normaliserIdPratique(famille || (configuration && configuration.type) || '');
    if (f !== 'sommative') return null;
    const ecrite = configuration && configuration.sortNonRemis;
    return SORTS_NON_REMIS.includes(ecrite) ? ecrite : 'zero';
}

/**
 * La copie est un travail non remis que la règle de la pratique sort du calcul (#738).
 * @param {Object} evaluation
 * @param {string|null} sortNonRemis - la règle de la pratique qui calcule (`sortNonRemisDeLaPratique`)
 * @returns {boolean}
 */
function nonRemisEcarte(evaluation, sortNonRemis) {
    return sortNonRemis === 'ecarter' && evaluationNonRemise(evaluation);
}

/**
 * #738, le reste (décision de Grégoire, 22 déc. 2026) — UNE COPIE ÉVALUÉE PUIS REPASSÉE « NON REÇU » NE GARDE PAS SA
 * NOTE DANS LE CALCUL : elle suit ce que la pratique fait d'un travail non remis. L'évaluation reste en base, intacte,
 * et tout revient si le statut change (rien n'est écrit : la règle se lit au calcul).
 * Ce que chaque famille fait d'un travail non remis ordinaire (aucune copie), et donc de cette copie-là :
 * - cumulative, règle « zero » : la production vaut 0 (`noteRetenueParLeCalcul`, troisième argument) ;
 * - cumulative, règle « ecarter » : hors du calcul (`nonRemisEcarte`, déjà fait le 14 déc.) ;
 * - hybride (`standards`) : la copie manque au pool et à la terminale, comme si elle n'existait pas ; le minimum, une
 *   obligatoire aux notes finales et la terminale manquante la comptent alors comme telle (`terminaleManquante`) ;
 * - par spécifications : aucune copie pour ce travail (elle y était déjà non satisfaisante, 16 sept. 2026) ;
 * - par standards (`cibles`) et dénotation : sans objet, la note ne lit pas les évaluations.
 * @param {Object} evaluation
 * @param {string|null} sortNonRemis - `sortNonRemisDeLaPratique` : « zero », « ecarter », ou null (la famille n'a pas
 *        de règle écrite : un travail non remis y est une copie qui manque)
 * @returns {boolean} la copie sort du calcul comme une copie qui manque
 */
function copieNonRemiseHorsDuCalcul(evaluation, sortNonRemis) {
    return evaluationNonRemise(evaluation) && sortNonRemis !== 'zero';
}

/**
 * Ce que vaut une copie : null si elle est recevable ; sinon le choix de la copie, à défaut la règle nommée.
 * @param {Object} evaluation
 * @param {string|null} [sortDeLaPratique] - la règle de la pratique qui calcule ; ABSENT (undefined) : celle de la
 *        pratique active. Une règle illisible ou absente (dénotation, aucune pratique) : 0, la valeur d'avant ce lot.
 * @returns {{sort:string, entreDansLeCalcul:boolean, note:(number|null), satisfaisante:boolean, dansLePortfolio:boolean}|null}
 */
function valeurCopieNonRecevable(evaluation, sortDeLaPratique) {
    if (!evaluationNonRecevable(evaluation)) return null;
    const regle = (sortDeLaPratique === undefined) ? sortCopieNonRecevableDeLaPratiqueActive() : sortDeLaPratique;
    const sort = _sortCopieValide(evaluation.sortCopieNonRecevable) || _sortCopieValide(regle) || 'zero';
    return VALEUR_COPIE_NON_RECEVABLE[sort];
}

/**
 * La copie est non recevable ET écartée : elle sort du calcul comme une copie non remise (aucune place, aucune note).
 * Ne décide rien d'autre : `evaluationEntreDansLaNote` reste la règle de ce qui compte (brouillons, portée nulle…).
 * @param {Object} evaluation
 * @param {string|null} [sortDeLaPratique] - comme `valeurCopieNonRecevable`
 * @returns {boolean}
 */
function copieNonRecevableEcartee(evaluation, sortDeLaPratique) {
    const valeur = valeurCopieNonRecevable(evaluation, sortDeLaPratique);
    return !!valeur && !valeur.entreDansLeCalcul;
}

/**
 * La note qu'un calcul retient pour une copie : la sienne, ou ce que vaut une copie non recevable (0 ; null si elle
 * est écartée : l'appelant l'a déjà sortie par `copieNonRecevableEcartee`, ou la lit comme absente).
 * Ne décide pas si la copie entre dans la note (`evaluationEntreDansLaNote`) : seulement ce qu'elle y vaut.
 * @param {Object} evaluation
 * @param {string|null} [sortDeLaPratique] - comme `valeurCopieNonRecevable`
 * @param {string|null} [sortNonRemis] - #738 : la règle du non-remis de la cumulative qui calcule ; absente : sans effet
 * @returns {number|null|undefined}
 */
function noteRetenueParLeCalcul(evaluation, sortDeLaPratique, sortNonRemis) {
    const valeur = valeurCopieNonRecevable(evaluation, sortDeLaPratique);
    if (valeur) return valeur.note;
    // #738, le reste (22 déc. 2026) : dans une cumulative où un travail non remis vaut 0, une copie « Non reçu » vaut 0,
    // même si elle porte encore la note de son évaluation. Seule la cumulative nomme cette règle ; ailleurs, la copie
    // est déjà sortie du calcul (`copieNonRemiseHorsDuCalcul`).
    if (sortNonRemis === 'zero' && evaluationNonRemise(evaluation)) return 0;
    return evaluation.noteFinale;
}

/**
 * #1176 (décision 4 de Grégoire, 8 nov. 2026) — LA TERMINALE DE L'ÉLÈVE MANQUE : aucune copie (non remise), une copie
 * « Non reçu », ou une copie non recevable que la règle écarte. Une fois les notes finales cochées, elle vaut alors 0.
 * ⚠ Un brouillon, un « Incomplet ; travail en cours » ou une copie de portée nulle NE MANQUENT PAS (relecture du 9 nov.) :
 * la décision ne les nomme pas ; la note reste provisoire pour eux, comme avant ce lot. Question remontée à Grégoire.
 * Une originale remplacée par sa reprise ne compte pas ; une reprise pas encore évaluée, si (une copie est attendue).
 * @param {Array} evaluations
 * @param {string} da
 * @param {string} productionId - la production terminale
 * @param {string|null} [sortDeLaPratique] - comme `valeurCopieNonRecevable`
 * @returns {boolean}
 */
function terminaleManquante(evaluations, da, productionId, sortDeLaPratique) {
    const liste = evaluations || [];
    const copies = liste.filter(e => e && e.etudiantDA === da && e.productionId === productionId
        && !(e.remplaceeParId && originaleEstRemplacee(e, liste)));
    return copies.every(e => evaluationNonRemise(e) || copieNonRecevableEcartee(e, sortDeLaPratique));
}

/**
 * CE QUE MONTRE UNE COPIE NON RECEVABLE à la place de sa note et de ses niveaux, sur le formulaire et sur le PDF
 * de l'étudiant·e (décision de Grégoire, 28 oct. 2026, 6 h 46). Les libellés du menu « Intégrité académique »
 * (`index.html`), à la casse de l'écran. Un AFFICHAGE : l'évaluation de l'enseignant·e reste en base, intacte, et
 * retirer le statut fait tout revenir.
 */
const LIBELLES_COPIE_NON_RECEVABLE = Object.freeze({
    plagiat: 'Non recevable (Plagiat)',
    ia: 'Non recevable (IA non autorisée)'
});

/**
 * @param {Object} evaluation
 * @returns {string|null} null : la copie est recevable
 */
function libelleCopieNonRecevable(evaluation) {
    return evaluationNonRecevable(evaluation) ? LIBELLES_COPIE_NON_RECEVABLE[evaluation.statutIntegrite] : null;
}

/**
 * Statut « Incomplet ; travail en cours » (décisions de Grégoire, 25 oct. 2026) — l'élève n'a pas eu
 * le temps de finir et l'enseignant lui donne un délai, SANS jeton. Tant que le statut est posé, la
 * copie n'a pas de note et ne compte jamais dans la note du cours (`evaluationEntreDansLaNote`) ;
 * elle compte comme REMISE pour l'indice C (`evaluationCompteCommeRemise`). Le travail terminé
 * remplace la première copie (« Remplacer l'existant » à l'import) ; l'enseignant décoche ensuite.
 * Un champ à part, pas une valeur de `statutRemise` : celui-ci est réécrit par l'application
 * (« evalue » à chaque verrouillage, « importe » à l'import).
 * @param {Object} evaluation
 * @returns {boolean}
 */
function evaluationTravailEnCours(evaluation) {
    return !!evaluation && evaluation.travailEnCours === true;
}

/**
 * LA COPIE COMPTE COMME REMISE POUR L'INDICE C — la règle unique des calculs de complétion (SOM,
 * configurable, STD, et les deux des snapshots). Une copie qui compte (#706), qui n'est ni non remise
 * ni non recevable ; ou une copie « Incomplet ; travail en cours » non remplacée (l'élève a remis à
 * temps, le délai vient de l'enseignant : Grégoire, 25 oct. 2026). Une non recevable ne l'est jamais.
 * E15 (décision de Grégoire, 28 oct. 2026, 15 h 22) : l'originale gardée qui compte dans la note (E4) compte aussi
 * comme remise, jusqu'à ce que sa reprise la remplace ; l'élève a remis ce travail. Se lit au calcul.
 * @param {Object} evaluation
 * @param {Array} [evaluations] - la liste où chercher la reprise d'une originale gardée (sinon : le stockage)
 * @returns {boolean}
 */
function evaluationCompteCommeRemise(evaluation, evaluations) {
    if (!evaluation) return false;
    if (evaluation.remplaceeParId && originaleEstRemplacee(evaluation, evaluations)) return false;
    if (evaluationNonRecevable(evaluation)) return false;
    if (evaluationTravailEnCours(evaluation)) return true;
    // Tableau de notation (lot 1, 9 nov. 2026) : un « acceptable / non acceptable » saisi sans grille est une remise jugée.
    return (evaluationEntreDansLaNote(evaluation, evaluations) || resultatBinaireCompte(evaluation, evaluations))
        && !evaluationNonRemise(evaluation);
}

/* ===============================
   TABLEAU DE NOTATION, LOT 1 (9 nov. 2026) — LE RÉSULTAT « ACCEPTABLE / NON ACCEPTABLE » SANS GRILLE
   Décision de Grégoire (9 nov.) : en spécifications, ce qu'on saisit au tableau est « acceptable ou non
   acceptable », pas un pourcentage. La copie porte `sansGrille: true`, `acceptable` (booléen) et
   `noteFinale: null` : aucun chiffre n'est fabriqué. Elle ne passe donc PAS par `evaluationEntreDansLaNote`,
   qui exige une note — une trentaine de lecteurs (moyennes, dépistage, sommative) supposent qu'une copie qui
   compte porte un nombre. Seuls les lecteurs qui savent lire un jugement binaire l'admettent : le calcul des
   spécifications (`evaluationCompteEnSpecifications`) et la complétion (`evaluationCompteCommeRemise`).
   Mêmes exclusions que la règle commune, la note en moins : remplacée, brouillon, « Incomplet », portée nulle.
   =============================== */

/**
 * Le jugement d'une copie saisie sans grille en spécifications : true / false, ou null (pas un tel résultat).
 * @param {Object} evaluation
 * @returns {boolean|null}
 */
function resultatAcceptableSansGrille(evaluation) {
    if (!evaluation || evaluation.sansGrille !== true) return null;
    return typeof evaluation.acceptable === 'boolean' ? evaluation.acceptable : null;
}

/**
 * Les mots d'un jugement sans grille, là où une copie montre son niveau (la liste des évaluations, le tableau).
 * Validés par Grégoire, mot pour mot (9 nov. 2026, 15 h 38 à 15 h 40) : les mots de la légende du tableau.
 */
const LIBELLES_JUGEMENT_SANS_GRILLE = Object.freeze({ acceptable: 'Acceptable', nonAcceptable: 'Non acceptable' });

/** @returns {string|null} « Acceptable », « Non acceptable », ou null (pas un jugement sans grille) */
function libelleJugementSansGrille(evaluation) {
    const jugement = resultatAcceptableSansGrille(evaluation);
    if (jugement === null) return null;
    return jugement ? LIBELLES_JUGEMENT_SANS_GRILLE.acceptable : LIBELLES_JUGEMENT_SANS_GRILLE.nonAcceptable;
}

/** Un jugement binaire sans grille qui compte (enregistré, ni remplacé, ni brouillon, ni « Incomplet »). */
function resultatBinaireCompte(evaluation, evaluations) {
    if (resultatAcceptableSansGrille(evaluation) === null) return false;
    if (evaluation.remplaceeParId && originaleEstRemplacee(evaluation, evaluations)) return false;
    if (evaluationTravailEnCours(evaluation)) return false;
    if (evaluationEstBrouillon(evaluation)) return false;
    return evaluation.ponderationCouverte !== 0;
}

/**
 * LA COPIE PORTE UNE ÉVALUATION — le statut « Évalué » de la liste, de la pastille d'une copie et du rythme. Depuis
 * Beta 99.30, une copie sans critère noté (un jeton de délai seul) n'est pas évaluée ; un résultat saisi au tableau
 * de notation n'a pas de critères par nature, et il l'est (9 nov. 2026) : un niveau, un jugement « acceptable », ou des
 * points (2 déc. 2026 : sans eux, la Liste disait « Non reçu » à côté de la note). Ne décide PAS si la copie compte dans la
 * note : `evaluationEntreDansLaNote` et `evaluationCompteEnSpecifications` le font.
 * @param {Object} evaluation
 * @returns {boolean}
 */
function copiePorteUneEvaluation(evaluation) {
    if (!evaluation) return false;
    if (Array.isArray(evaluation.criteres) && evaluation.criteres.length > 0) return true;
    if (evaluation.sansGrille !== true) return false;
    if (resultatAcceptableSansGrille(evaluation) !== null || !!evaluation.niveauFinal) return true;
    // Un résultat inscrit EN POINTS (29 nov. 2026) ne porte ni niveau ni jugement : son chiffre est son évaluation.
    // Le zéro est une valeur (0 point inscrit est un résultat) ; `null` (un jugement par spécifications) n'en est pas une.
    return typeof evaluation.noteFinale === 'number' && Number.isFinite(evaluation.noteFinale);
}

/**
 * Une copie compte dans une note par spécifications : la règle commune (#706), ou un jugement binaire sans grille.
 * @param {Object} evaluation
 * @param {Array} [evaluations]
 * @returns {boolean}
 */
function evaluationCompteEnSpecifications(evaluation, evaluations) {
    return evaluationEntreDansLaNote(evaluation, evaluations) || resultatBinaireCompte(evaluation, evaluations);
}

/* ===============================
   LA COMPLÉTION SUIT LA REMISE, DANS LES QUATRE FAMILLES : décisions de Grégoire du 8 nov. 2026 (7 h 58 et 7 h 59),
   étendues aux quatre familles le 9 nov. (9 h 27 à 9 h 30, en Cowork) ; lot de la session D de la nuit du 8 au 9 nov.
   (`plans de travail/RAPPORT-2026-11-09-completion-suit-la-remise.md`).
   Une copie IMPORTÉE compte comme remise dès sa réception ; l'évaluation vient la confirmer, ou la corriger (non remise,
   non recevable). Sans import (une copie papier), l'évaluation seule confirme la remise, comme avant.
   Avant : une copie n'était remise qu'évaluée et verrouillée. Pendant une correction, chaque élève pas encore corrigé·e
   perdait de la complétion (onze sur douze à 0 % après une première copie évaluée, mesuré par Cowork le 8 nov.) : le
   signal dépendait de l'ordre de correction.
   ⚠ UNE COPIE IMPORTÉE N'EST PAS UNE ÉVALUATION : c'est une fiche de `fichiersTravaux` (travaux-stockage.js), par élève
   et par production ; la corbeille l'en retire. Chaque calcul la lit au stockage de son mode et passe la liste ici.
   ⚠ LES QUATRE FAMILLES (Grégoire, 9 nov. : il a lui-même constaté le défaut hors sommative). La liste ci-dessous les
   nomme : sommative, standards, spécifications, dénotation. Elle sert la configurable (un seul calcul de C pour les
   quatre), les captures du Suivi, la sommative et les standards codés en dur. ⚠ Le calcul de C des spécifications
   CODÉES EN DUR ne la lit pas : il compte les travaux ACCEPTABLES du palier le plus haut, pas des remises
   (pratique-pan-specifications.js) ; une copie reçue n'y est pas encore jugée. `receptionVautRemise` rend pourtant vrai
   pour cette instance ('SPE' est dans la liste) : les CAPTURES, qui comptent des remises, lui appliquent la règle.
   Sans pratique résolue : la règle d'avant.
   ⚠ Le dénominateur ne change pas : une production y entre à la première copie évaluée du groupe (sommative,
   configurable) ; dans les standards codés en dur, ce sont les travaux assignés avec une échéance, comme avant.
   ⚠ Une copie qui CORRIGE la réception est enregistrée (verrouillée) : un brouillon ne compte nulle part (16 sept.).
   ⚠ Se lit AU CALCUL : les captures déjà prises gardent leur C jusqu'à « Recalculer les captures ».
   =============================== */

const FAMILLES_OU_LA_RECEPTION_VAUT_REMISE = Object.freeze(['SOM', 'STD', 'SPE', 'DEN']);

/**
 * La réception d'une copie importée vaut-elle remise dans cette pratique ? Dans les quatre familles (8 nov. 2026 en
 * sommative, étendu le 9 nov.) ; sans pratique, non.
 * @param {Object} pratique - une instance (codée en dur ou configurable)
 * @returns {boolean}
 */
function receptionVautRemise(pratique) {
    if (!pratique || typeof pratique.obtenirCode !== 'function') return false;
    return FAMILLES_OU_LA_RECEPTION_VAUT_REMISE.includes(pratique.obtenirCode());
}

function _cleCopieRecue(da, productionId) {
    return String(da) + '|' + String(productionId);
}

/**
 * Les copies reçues par import : une clé « DA|production » par fiche de `fichiersTravaux` rattachée à un·e élève et à
 * une production. Une fiche orpheline (sans production) n'est la remise de rien ; une copie mise à la corbeille n'est
 * plus dans la liste (`deplacerEnCorbeilleLot`, travaux-stockage.js).
 * @param {Array} fichiers - la liste `fichiersTravaux` du mode actif
 * @returns {Set<string>}
 */
function lireCopiesRecues(fichiers) {
    const recues = new Set();
    (Array.isArray(fichiers) ? fichiers : []).forEach(f => {
        if (!f || !f.etudiantDA || !f.productionId) return;   // la corbeille retire la fiche de la liste (deplacerEnCorbeilleLot)
        recues.add(_cleCopieRecue(f.etudiantDA, f.productionId));
    });
    return recues;
}

/**
 * L'évaluation CORRIGE la réception de sa copie : enregistrée (un brouillon ne compte nulle part), pas une originale
 * remplacée, et non remise ou non recevable (« qu'elle soit écartée ou mise à 0 », Grégoire, 8 nov. 2026 : le statut
 * suffit, ce que vaut la copie dans la note n'y entre pas).
 * @param {Object} evaluation
 * @param {Array} [evaluations]
 * @returns {boolean}
 */
function evaluationCorrigeLaReception(evaluation, evaluations) {
    if (!evaluation || evaluationEstBrouillon(evaluation)) return false;
    if (evaluation.remplaceeParId && originaleEstRemplacee(evaluation, evaluations)) return false;
    return evaluationNonRecevable(evaluation) || evaluationNonRemise(evaluation);
}

/**
 * La copie de cet élève pour cette production a été reçue par import, et aucune évaluation ne la corrige.
 * @param {string} da
 * @param {string} productionId
 * @param {Array} evaluations
 * @param {Set<string>|null} copiesRecues - `lireCopiesRecues` ; null : la réception ne vaut pas remise (pas de pratique)
 * @returns {boolean}
 */
function receptionNonCorrigee(da, productionId, evaluations, copiesRecues) {
    if (!copiesRecues || !copiesRecues.has(_cleCopieRecue(da, productionId))) return false;
    return !_receptionCorrigee(da, productionId, Array.isArray(evaluations) ? evaluations : []);
}

/** Une évaluation enregistrée de cet élève dit cette production non remise ou non recevable. */
function _receptionCorrigee(da, productionId, evaluations) {
    return evaluations.some(e => e && String(e.etudiantDA) === String(da) && e.productionId === productionId
        && evaluationCorrigeLaReception(e, evaluations));
}

/**
 * #1420 (30 déc. 2026 ; règle acceptée par Grégoire le 29 déc., 21 h 25) — EN « PAR STANDARDS », UN NIVEAU DE CIBLE TIRÉ
 * D'UNE PRODUCTION VAUT UNE ÉVALUATION DE CETTE PRODUCTION, pour la complétion seulement. Lit les inscriptions non annulées
 * qui portent un niveau, d'origine « production », dans l'ensemble de cibles de la pratique. Une remarque sans niveau, une
 * observation, une conversation ou une trace lue en direct n'en sont pas. Les autres familles : null, rien ne change.
 * @param {Object} pratique - l'instance qui calcule
 * @param {string} [jusquAu] - AAAA-MM-JJ : la date d'une capture ; absente, aujourd'hui
 * @returns {Map<string, Set<string>>|null} productionId → les DA (`InscriptionsCibles.productionsAvecNiveau`)
 */
function niveauxTiresDesProductions(pratique, jusquAu) {
    const conf = (pratique && pratique.config && pratique.config.configuration) || null;
    if (!conf || conf.type !== 'cibles' || !window.InscriptionsCibles) return null;
    // Un lot lit tout le groupe : une lecture du stock par lot, pas une par élève (comme `_fondsDeLObjetSuivi`).
    const lot = (!jusquAu && typeof jetonCacheLecture === 'function' && !(typeof sourceFermeeActive === 'function' && sourceFermeeActive())) ? jetonCacheLecture() : null;
    const garde = lot && _niveauxTiresParLot.get(lot);
    if (garde && garde.conf === conf) return garde.niveaux;
    const niveaux = window.InscriptionsCibles.productionsAvecNiveau(window.InscriptionsCibles.lireToutes(),
        { ensembleId: conf.ensembleCiblesId, codeSansDonnee: conf.niveauSansDonnee, jusquAu });
    if (lot) _niveauxTiresParLot.set(lot, { conf, niveaux });
    return niveaux;
}
const _niveauxTiresParLot = new WeakMap();

/** Un niveau de cible de cet élève vient de cette production, et aucune évaluation ne la dit non remise ou non recevable. */
function niveauTireNonCorrige(da, productionId, evaluations, niveauxTires) {
    const das = niveauxTires ? niveauxTires.get(String(productionId)) : null;
    return !!das && das.has(String(da)) && !_receptionCorrigee(da, productionId, Array.isArray(evaluations) ? evaluations : []);
}

/**
 * LA PRODUCTION EST REMISE PAR CET ÉLÈVE : la règle par production des calculs de complétion qui la reçoivent (la
 * sommative, les standards, la configurable, les deux C des captures) : une copie qui compte comme remise, ou une copie reçue par
 * import que rien ne corrige, ou (« Par standards », #1420) un niveau de cible tiré de cette production.
 * @param {string} da
 * @param {string} productionId
 * @param {Array} evaluations
 * @param {Set<string>|null} copiesRecues - null : seule l'évaluation confirme la remise (la règle d'avant)
 * @param {Map<string, Set<string>>|null} [niveauxTires] - `niveauxTiresDesProductions`
 * @returns {boolean}
 */
function productionRemiseParEleve(da, productionId, evaluations, copiesRecues, niveauxTires) {
    const liste = Array.isArray(evaluations) ? evaluations : [];
    if (liste.some(e => e && e.etudiantDA === da && e.productionId === productionId && evaluationCompteCommeRemise(e, liste))) return true;
    return receptionNonCorrigee(da, productionId, liste, copiesRecues) || niveauTireNonCorrige(da, productionId, liste, niveauxTires);
}

/**
 * Combien d'évaluations de cet élève portent une note mais sont écartées par #706.
 * @param {string} da
 * @param {Array} [evaluations] - liste déjà lue (sinon lue via obtenirDonneesSelonMode)
 * @returns {{brouillons:number, sansPortee:number, total:number}}
 */
function compterEvaluationsEcarteesDeLaNote(da, evaluations) {
    const liste = Array.isArray(evaluations) ? evaluations
        : ((typeof obtenirDonneesSelonMode === 'function')
            ? (obtenirDonneesSelonMode('evaluationsSauvegardees') || [])
            : (db.getSync(cle('evaluationsSauvegardees'), []) || []));
    let brouillons = 0, sansPortee = 0;
    liste.forEach(e => {
        if (!e || e.etudiantDA !== da || e.remplaceeParId) return;
        if (e.noteFinale === null || e.noteFinale === undefined) return;
        if (evaluationEntreDansLaNote(e)) return;
        if (e.verrouillee === false) brouillons++; else sansPortee++;
    });
    return { brouillons: brouillons, sansPortee: sansPortee, total: brouillons + sansPortee };
}

// Fonctions principales
window.enregistrerPratique = enregistrerPratique;
window.affichageNoteDeLaPratique = affichageNoteDeLaPratique;   // #1346 : la fiche, l'évaluation, l'aperçu et le PDF lisent ici
window.echelleLueDeLaPratique = echelleLueDeLaPratique;   // #579 : les lecteurs de `pratique-<id>` lisent ici
// #706 — la règle unique de ce qui entre dans la note du cours, et son compte
window.evaluationEntreDansLaNote = evaluationEntreDansLaNote;
window.reprendreVerrouOriginale = reprendreVerrouOriginale;   // #1064 — les trois retraits d'une reprise
window.originaleEstRemplacee = originaleEstRemplacee;   // E4 (28 oct. 2026) — pour les récits qui nomment les remplacées
window.compterEvaluationsEcarteesDeLaNote = compterEvaluationsEcarteesDeLaNote;
// Lot A (16 sept. 2026) — la règle unique de ce qui est « non remis » (deux chaînes, un lecteur)
window.evaluationNonRemise = evaluationNonRemise;
// Lot 30 (17 sept. 2026) — une copie non recevable (plagiat, IA) n'est pas une remise pour la complétion
window.evaluationNonRecevable = evaluationNonRecevable;
// #1176 (9 nov. 2026) — ce que vaut une copie non recevable dans la note : la règle de la pratique, le choix de la copie
window.SORTS_COPIE_NON_RECEVABLE = SORTS_COPIE_NON_RECEVABLE;
window.sortCopieNonRecevableDeLaPratique = sortCopieNonRecevableDeLaPratique;
window.SORTS_NON_REMIS = SORTS_NON_REMIS;                         // #738 : le non-remis d'une cumulative
window.sortNonRemisDeLaPratique = sortNonRemisDeLaPratique;
window.copieNonRemiseHorsDuCalcul = copieNonRemiseHorsDuCalcul;   // #738, le reste (22 déc. 2026)
window.nonRemisEcarte = nonRemisEcarte;
window.sortCopieNonRecevableDeLaPratiqueActive = sortCopieNonRecevableDeLaPratiqueActive;
window.valeurCopieNonRecevable = valeurCopieNonRecevable;
window.copieNonRecevableEcartee = copieNonRecevableEcartee;
window.terminaleManquante = terminaleManquante;   // #1176 : décision 4, la terminale non remise ou écartée
window.noteRetenueParLeCalcul = noteRetenueParLeCalcul;
window.libelleCopieNonRecevable = libelleCopieNonRecevable;   // ce que la copie montre à la place
// Statut « Incomplet ; travail en cours » (25 oct. 2026) — hors de la note, remise pour C
window.evaluationTravailEnCours = evaluationTravailEnCours;
window.evaluationCompteCommeRemise = evaluationCompteCommeRemise;
// La complétion suit la remise, dans les quatre familles (8 et 9 nov. 2026) : une copie importée compte dès sa réception
window.receptionVautRemise = receptionVautRemise;
window.lireCopiesRecues = lireCopiesRecues;
window.receptionNonCorrigee = receptionNonCorrigee;
window.productionRemiseParEleve = productionRemiseParEleve;
window.niveauxTiresDesProductions = niveauxTiresDesProductions;   // #1420 : la complétion en « Par standards »
window.niveauTireNonCorrige = niveauTireNonCorrige;
window.resultatAcceptableSansGrille = resultatAcceptableSansGrille;   // tableau de notation, lot 1 (9 nov. 2026)
window.evaluationCompteEnSpecifications = evaluationCompteEnSpecifications;
window.copiePorteUneEvaluation = copiePorteUneEvaluation;
window.libelleJugementSansGrille = libelleJugementSansGrille;
window.LIBELLES_JUGEMENT_SANS_GRILLE = LIBELLES_JUGEMENT_SANS_GRILLE;   // le tableau de notation dit les mêmes mots
// #394 — rôles des productions STD (SSOT des deux systèmes de calcul)
window.identifierProductionTerminale = identifierProductionTerminale;
window.obtenirArtefactsIdsPoolStd = obtenirArtefactsIdsPoolStd;
window.obtenirIdsPoolStdDuCorpus = obtenirIdsPoolStdDuCorpus;
window.poolStdFaitDArtefacts = poolStdFaitDArtefacts;
window.lireProductionsStdDuCoursActif = lireProductionsStdDuCoursActif;
window.coursActifFaitDArtefacts = coursActifFaitDArtefacts;
window.motsPoolStd = motsPoolStd;
window.causeNoteStdSansProductionNotee = causeNoteStdSansProductionNotee;
window.creerComparateurRecenceStd = creerComparateurRecenceStd;
// Le calcul unique à deux blocs (29 nov. 2026) : le modèle lu d'une pratique, et la moyenne du pool qu'il donne.
window.lireModeleDeuxBlocs = lireModeleDeuxBlocs;
window.calculerNoteDeuxBlocs = calculerNoteDeuxBlocs;
window.lireModeleCumulatif = lireModeleCumulatif;   // la cumulative, un cas du calcul unique (4 déc. 2026)
window.poidsStrictDeLaProduction = poidsStrictDeLaProduction;
window.blocDeLaProduction = blocDeLaProduction;   // le lecteur unique du rangement d'une production pour une pratique
window.rangementPropreDeLaPratique = rangementPropreDeLaPratique;
window.repartitionSelonPonderationPossible = repartitionSelonPonderationPossible;
window.NOMBRE_A_RETENIR_PAR_DEFAUT = NOMBRE_A_RETENIR_PAR_DEFAUT;
window.obtenirPratiqueActive = obtenirPratiqueActive;
window.obtenirIdPratiqueActive = obtenirIdPratiqueActive;
window.resoudrePratiqueActive = resoudrePratiqueActive;
/**
 * FICHES DE LA NOTATION, POINT 1 (#1057, 4 déc. 2026) — UNE PRATIQUE QU'UN GROUPE-COURS EMPLOIE NE SE SUPPRIME PAS.
 * Les groupes-cours du trimestre qui désignent la pratique (`groupesCours[].pratiqueId`), comparaison normalisée comme
 * `getCoursUtilisantPratique`. Lecteur unique des chemins qui suppriment une pratique du trimestre : la fiche et le
 * menu ⋮ (pratiques-gestion.js), le gestionnaire (pratique-manager.js), l'onglet Données (donnees-v2.js).
 * Avant : la pratique partait, le pointeur du groupe restait, et plus aucune note ne se calculait.
 * @returns {Array<Object>} les groupes-cours, tels qu'enregistrés
 */
function groupesCoursEmployantLaPratique(pratiqueId) {
    if (!pratiqueId) return [];
    const groupes = db.getSync(cle('groupesCours'), []);
    const visee = normaliserIdPratique(pratiqueId);
    return (Array.isArray(groupes) ? groupes : []).filter(g => g && g.pratiqueId && normaliserIdPratique(g.pratiqueId) === visee);
}

/** Le nom d'un groupe-cours comme l'application l'affiche (recalculé ; le nom enregistré en repli). */
function _nomDuGroupeCoursPourRefus(groupe) {
    if (typeof nomAfficheGroupeCours === 'function') return nomAfficheGroupeCours(groupe);
    return groupe.nom || groupe.id || '';
}

/**
 * Le refus, en clair : il nomme la pratique et les groupes-cours, et dit quoi faire. Nul quand aucun groupe ne l'emploie.
 * Validé par Grégoire le 6 déc. 2026, texte inchangé (mot du 4 déc.) — lu par l'enseignant·e. Chaque phrase nomme la pratique et le groupe-cours dont elle parle.
 * @param {string} nomPratique
 * @param {string[]} nomsGroupes - les noms affichés des groupes-cours qui emploient la pratique
 * @returns {string|null}
 */
function messageRefusSuppressionPratiqueEmployee(nomPratique, nomsGroupes) {
    const noms = (nomsGroupes || []).filter(Boolean);
    if (noms.length === 0) return null;
    const pratique = `la pratique « ${nomPratique || 'sans nom'} »`;
    const cites = noms.map(n => `« ${n} »`);
    const liste = cites.length === 1 ? cites[0] : `${cites.slice(0, -1).join(', ')} et ${cites[cites.length - 1]}`;
    const un = noms.length === 1;
    return `Impossible de supprimer ${pratique}.\n\n`
        + `${un ? 'Le groupe-cours' : 'Les groupes-cours'} ${liste} ${un ? 'emploie' : 'emploient'} ${pratique}.\n\n`
        + `Choisis d'abord une autre pratique pour ${un ? 'ce groupe-cours' : 'ces groupes-cours'}, dans Cadre › Trimestre. `
        + `Ensuite, ${pratique} pourra être supprimée.`;
}

/** Le refus pour une pratique du trimestre : le message, ou nul si aucun groupe-cours ne la désigne. */
function refusSuppressionPratiqueEmployee(pratique) {
    if (!pratique || !pratique.id) return null;
    return messageRefusSuppressionPratiqueEmployee(pratique.nom, groupesCoursEmployantLaPratique(pratique.id).map(_nomDuGroupeCoursPourRefus));
}

window.ponderationSansValeur = ponderationSansValeur;
window.groupesCoursEmployantLaPratique = groupesCoursEmployantLaPratique;
window.messageRefusSuppressionPratiqueEmployee = messageRefusSuppressionPratiqueEmployee;
window.refusSuppressionPratiqueEmployee = refusSuppressionPratiqueEmployee;
window.designerPratiqueActive = designerPratiqueActive;
window.trouverPratiqueEnBibliotheque = trouverPratiqueEnBibliotheque;
window.obtenirTypePratiqueActive = obtenirTypePratiqueActive;
window.normaliserIdPratique = normaliserIdPratique;
// Lot N1b (21 sept. 2026) : `window.PRATIQUE_DEFAUT` n'est PLUS exporté — plus aucun lecteur ne se replie sur
// une pratique par défaut. La constante ne sert plus qu'à la représentation neutre d'un badge (ci-dessus).

// Représentations canoniques (Session B) — source unique code/couleur/famille/badge
window.obtenirRepresentationPratique = obtenirRepresentationPratique;
window.obtenirRepresentationPratiqueStricte = obtenirRepresentationPratiqueStricte;
window.obtenirCodePratique = obtenirCodePratique;
window.obtenirSiglePratique = obtenirSiglePratique;   // 21 nov. 2026 : le sigle affiché, séparé du code
window.sigleDuCode = sigleDuCode;
window.nomDeLaFamille = nomDeLaFamille;   // le seul point des noms de familles (3 déc. 2026)
window.obtenirCouleurPratique = obtenirCouleurPratique;
window.obtenirLabelFamillePratique = obtenirLabelFamillePratique;
window.genererBadgePratiqueHTML = genererBadgePratiqueHTML;
// Familles par réglages (28 nov. 2026) : le lecteur unique de ce que l'écran dit d'une pratique.
window.familleDeduiteDeLaPratique = familleDeduiteDeLaPratique;
window.familleDeduiteParId = familleDeduiteParId;
window.familleDeduiteDeLaPratiqueActive = familleDeduiteDeLaPratiqueActive;
window.genererBadgeFamilleDeduiteHTML = genererBadgeFamilleDeduiteHTML;
window.listerPratiquesDisponibles = listerPratiquesDisponibles;
window.pratiqueEstDisponible = pratiqueEstDisponible;
window.obtenirPratiqueParId = obtenirPratiqueParId;
window.initialiserRegistrePratiques = initialiserRegistrePratiques;
// #326 terrain : exposé pour que dupliquerPratique résolve la config exécutable
// d'une pratique quelle que soit sa forme stockée (.config legacy OU .configuration
// + racine du wizard) — la SSOT de résolution, pas une relecture à l'aveugle.
window.construireConfigComplete = construireConfigComplete;
window.formeCanoniqueDeLaPratique = formeCanoniqueDeLaPratique;   // #465 : l'assistant relit une forme ancienne
window.retoucheeDepuisSonInstantane = retoucheeDepuisSonInstantane;   // 1.300.0 : js/notes-changees.js
window.methodeDeCalculDeLaPratique = methodeDeCalculDeLaPratique;   // #1149, lot 3b : la chaîne de la pratique
window.METHODE_PAR_FAMILLE = METHODE_PAR_FAMILLE;

// Gestion du cache
window.invaliderCachePratique = invaliderCachePratique;

// Fonctions de test (ne pas utiliser en production)
window.desenregistrerPratique = desenregistrerPratique;
window.viderRegistre = viderRegistre;



})();
