/**
 * WIZARD PRATIQUE V2
 * Wizard de création de pratique de notation aligné sur l'architecture Beta 95
 *
 * ÉCRITURES pratiquesConfigurables : création et modification via wizard
 *
 * Structure :
 * 1. Définition des étapes (ETAPES_WIZARD)
 * 2. Gestion de la navigation (suivant, précédent, saut conditionnel)
 * 3. Affichage dynamique selon branche
 * 4. Validation et sauvegarde
 *
 * @version 2.0.0
 * @date 26 décembre 2025
 */

(function() {
'use strict';

// ============================================================================
// ÉTAT DU WIZARD
// ============================================================================

/**
 * État global du wizard
 */
const wizardState = {
    etapeActuelle: 'entree-pratique',
    historique: [],          // Pile des étapes visitées pour navigation arrière
    reponses: {},            // Réponses collectées à chaque étape
    modeEdition: false,      // true si modification d'une pratique existante
    pratiqueId: null,        // ID de la pratique en édition (null si création)
    grilleDeBase: null,      // Lot E1 : la grille de base proposée, pas encore écrite
    // Lot 1 de la pratique « Par standards » (21 nov. 2026) : même règle que la grille de base — rien n'existe tant
    // qu'on n'a pas cliqué « Créer la pratique ». L'échelle de départ proposée et l'ensemble de cibles à ranger.
    echelleDeDepart: null,
    ensembleCiblesAEcrire: null
};

/**
 * Lot E1 (D3 : « tant qu'on n'a pas cliqué, rien n'existe ») — les grilles que
 * l'assistant peut proposer : celles en base, plus la grille de base générée à sa
 * demande, qui n'est écrite qu'avec la pratique (`finaliserCreationPratique`).
 */
function grillesDuWizard() {
    const grilles = db.getSync(cle('grillesTemplates'), []) || [];
    return wizardState.grilleDeBase ? grilles.concat([wizardState.grilleDeBase]) : grilles;
}

// Familles canoniques → badge (code court + libellé + description du diagnostic).
// SSOT du vocabulaire de famille dans l'assistant : consommé par le récapitulatif
// (genererRecapitulatif) ET par l'écran « Partir d'un modèle » (#319 Lot 2 a7,
// badge famille). Un seul endroit à éditer, pas de microcopy dupliqué.
// 28 nov. 2026 (familles par réglages) : les entrées `sommative` (cumulative) et `standards` (hybride) se lisent par la
// famille DÉDUITE des réglages (`familleDeduiteDeLaPratique(...).cle`, registre), plus par le type. Descriptions de Grégoire.
/** Le nom d'une famille : le registre, seul point (`nomDeLaFamille`, 3 déc. 2026). Lu au moment d'afficher. */
function _nomFamille(type) {
    return typeof nomDeLaFamille === 'function' ? nomDeLaFamille(type) : '';
}
const TYPE_BADGES = {
    'sommative': { code: 'CUM', classe: 'som', get label() { return _nomFamille('sommative'); }, description: 'Ta note finale est le cumul pondéré de toutes tes évaluations, sans reprise. C\'est la méthode habituelle, souvent appelée sommative.' },
    // 21 nov. 2026 (« le sigle suit le nom », décision de Grégoire) : `code` est ici le SIGLE AFFICHÉ (badge du
    // récapitulatif, ligne de « Partir d'un modèle ») ; le code interne vit au registre. `classe` porte la couleur de la
    // famille au récapitulatif : sarcelle pour « Hybride », bleu pour « Par standards ».
    // 27 nov. 2026 (trois familles, décision de Grégoire) : « Sommative » → « Cumulative » (CUM), « Par sélection de
    // productions » → « Hybride » (HYB). `classe` ne bouge pas : la couleur reste celle de la famille.
    'standards': { code: 'HYB', classe: 'sel', get label() { return _nomFamille('standards'); }, description: 'Ta note se construit par cumul, mais une note peut être révisée : ta règle retient certaines productions, ou tes étudiant·es ont des jetons de reprise. D\'autres productions peuvent compter d\'office.' },
    'specifications': { code: 'SPE', classe: 'spe', get label() { return _nomFamille('specifications'); }, description: 'Chaque travail est jugé acceptable ou non. La note finale dépend du nombre de spécifications réussies (ensembles).' },
    // #319 Lot 5 (#318) : DEN reconnue à l'édition (code/couleur du registre canonique,
    // --den-violet). Elle se crée aussi : la carte « Note finale posée, pas calculée » de
    // « Décrire ma pratique », et le « Modèle de base » de « Partir d'un modèle ».
    'denotation': { code: 'DEN', classe: 'den', get label() { return _nomFamille('denotation'); }, description: 'Rétroaction qualitative sur des cibles et des critères explicites ; la note certificative est posée par jugement à la fin.' },
    // Lot 1 de la pratique « Par standards » (21 nov. 2026). Mots PROPOSÉS (plans de travail/TEXTES-2026-11-20-par-standards-lot-1.md).
    // 30 nov. 2026 : la seconde phrase est celle que Grégoire a acceptée le 29 nov. pour définir la pratique (le meilleur
    // niveau est un réglage, plus la définition).
    'cibles': { code: 'STD', classe: 'std', get label() { return _nomFamille('cibles'); }, description: 'Pour chaque cible d\'apprentissage du cours, tu inscris le niveau que l\'étudiant·e a démontré. La note se construit d\'après les niveaux que l\'étudiant·e a démontrés pour chaque cible.' }
};

// ============================================================================
// DÉFINITION DES ÉTAPES
// ============================================================================

/**
 * #903 (21 sept. 2026) — TROIS RÈGLES QUE RIEN N'APPLIQUE ONT QUITTÉ L'ASSISTANT :
 * le plafonnement (sa condition est un texte libre), le remplacement (un nombre de
 * paires, sans dire lesquelles) et le déclaratif des reprises (une reprise vaut par
 * `remplaceeParId`, quel que soit le mode coché). Tranché par Grégoire le 17 sept.
 * On a retiré des CASES, pas des données : une pratique déjà enregistrée garde ce
 * qu'elle porte — voir `conserverReglesRetirees`, appelée par `sauvegarderPratique`.
 */
const REGLES_SOMMATIVES_RETIREES = ['remplacement', 'plafonnement', 'portfolio'];
// E2 (décision de Grégoire, 28 oct. 2026, 14 h 44) — « Portfolio de progression » les rejoint : aucun calcul ne lisait
// `reglesSpeciales: ['portfolio']` (SOM-C11 du banc du 28 oct.). Même traitement : la case sort, la clé reste.

// ───────────────────────────────────────────────────────────────────────────
// LE PARCOURS DU 29 NOV. 2026 (décisions de Grégoire ; cadre du 2 déc. ; lot du 4 déc.)
// La fiche d'une pratique (Conception › Pratiques) est la référence. L'assistant n'ajoute aucun paramètre : chaque
// réponse écrit un champ que la fiche lit déjà, ou n'écrit rien (elle choisit un chemin). Inventaire, réponse par
// réponse : plans de travail/INVENTAIRE-2026-12-04-assistant-et-fiche.md.
// Les textes entre guillemets du relais sont VALIDÉS par Grégoire : posés mot pour mot, ils ne se reformulent pas.
// Les huit mots que le relais ne donnait pas (proposés le 4 déc.) portent « validé par Grégoire le 6 déc. 2026 ».
// Déclarations de fonction → hoistées, donc appelables dans le littéral ETAPES_WIZARD.

/** Les mots de la vue simple (les cartes de famille, l'inscription des résultats), lus à LEUR source : jamais recopiés. */
function _motsVueSimple() {
    return (typeof window !== 'undefined' && window.VueSimple && window.VueSimple.MOTS) || null;
}

/**
 * Un mot de la FICHE, lu dans la fiche elle-même (index.html) : la page porte la fiche et l'assistant, donc le mot a une
 * seule source. Seuls les nœuds de texte directs comptent (un `label` qui enveloppe son champ ne rend que son libellé).
 * Sans la fiche (un banc hors navigateur) : chaîne vide, aucun mot inventé.
 */
function _motDeLaFiche(selecteur) {
    const el = (typeof document !== 'undefined' && document.querySelector) ? document.querySelector(selecteur) : null;
    if (!el) return '';
    return Array.from(el.childNodes).filter(n => n.nodeType === 3).map(n => n.textContent).join(' ').replace(/\s+/g, ' ').trim();
}

/** « Jetons de reprise », le titre sous lequel la fiche règle la reprise (le `strong` qui précède `#mat-reprise-compte`). */
function _titreJetonsDeRepriseDeLaFiche() {
    const bloc = (typeof document !== 'undefined' && document.getElementById) ? document.getElementById('mat-reprise-compte') : null;
    const titre = bloc && bloc.parentElement ? bloc.parentElement.querySelector('strong') : null;
    return titre ? titre.textContent.trim() : '';
}

// Question 3 du cumul, « Quels résultats comptent dans la note ? » — UNE question sert l'hybride et les standards
// (décision de Grégoire, 29 nov.) : « Par standards » n'en offre que les réponses que sa fiche sait enregistrer.
const REPONSES_RESULTATS_QUI_COMPTENT = Object.freeze([
    { value: 'tous', label: 'Tous les résultats', description: 'Chaque production compte dans la note, du début à la fin du trimestre.' },
    { value: 'recents', label: 'Les résultats les plus récents', description: 'Les premières productions servent à apprendre. Seules les dernières productions comptent dans la note.' },
    { value: 'meilleurs', label: 'Les meilleurs résultats', description: 'Pour chaque étudiant·e, seuls ses meilleurs résultats comptent dans la note.' }
]);

// Question 2 des objectifs et des seuils, « Comment décides-tu qu'un objectif est atteint ? ». La valeur est le TYPE de
// la pratique, celui du menu « Calcul de la note » de la fiche.
const REPONSES_DECISION_OBJECTIF = Object.freeze([
    { value: 'specifications', label: 'Une tâche respecte ses exigences, ou elle ne les respecte pas encore',
        description: 'Tu décris des tâches et les exigences de chaque tâche. La note dépend du nombre de tâches acceptables, et l\'étudiant·e peut choisir ses tâches d\'après la note visée.' },
    { value: 'cibles', label: 'Je situe l\'étudiant·e sur une échelle de niveaux, pour chaque cible',
        description: 'Tu écris les cibles d\'apprentissage de ton cours. Pour chaque cible, tu situes l\'étudiant·e de part et d\'autre du seuil minimal de réussite. La note se construit d\'après les niveaux que l\'étudiant·e a démontrés pour chaque cible.' },
    { value: 'denotation', label: 'Je pose moi-même la note à la fin, d\'après les cibles atteintes',
        description: 'Pendant le trimestre, tu donnes une rétroaction sans chiffre sur des cibles d\'apprentissage. À la fin du trimestre, tu poses toi-même la note du cours, d\'après les cibles que l\'étudiant·e a atteintes. Cette note n\'est pas calculée.' }
]);

// Les verdicts (points D, E et H : le seuil minimal de réussite ne paraît dans aucun).
const TEXTES_VERDICT = Object.freeze({
    retour: 'Si ce nom ne décrit pas ce que tu veux faire, tu peux revenir aux questions et changer une réponse.',
    // Les deux familles qui cumulent, lues par la CLÉ de la famille déduite (`familleDeduiteDeLaPratique`, registre).
    cumul: {
        sommative: { titre: 'Ta pratique est cumulative',
            raison: 'Tous les résultats comptent et aucun résultat n\'est repris. C\'est la notation habituelle : la note s\'obtient par cumul.' },
        standards: { titre: 'Ta pratique est hybride',
            raison: 'La note s\'obtient encore par cumul, mais le résultat d\'une production n\'est pas définitif.' }
    },
    // Ce qui rend la pratique hybride, d'après les deux réponses (la reprise, la règle).
    motifs: {
        reprise: 'Tu offres une possibilité de reprise.',
        regle: 'Ta règle ne retient que certains résultats.',
        repriseEtRegle: 'Tu offres une possibilité de reprise, et ta règle ne retient que certains résultats.'
    },
    alternative: 'Ta pratique est une pratique alternative de notation (PAN) : la note ne s\'obtient pas par cumul de points.',
    specifications: 'Chaque tâche est acceptable ou pas encore acceptable, et la note dépend du nombre de tâches acceptables.',
    cibles: 'Tu situes l\'étudiant·e sur une échelle de niveaux pour chaque cible, et la note se construit d\'après les niveaux que l\'étudiant·e a démontrés pour chaque cible.',
    denotation: 'Tu donnes une rétroaction sans chiffre pendant le trimestre, et tu poses toi-même la note du cours à la fin.',
    // validé par Grégoire le 6 déc. 2026 : le bouton du verdict d'une pratique qu'on modifie (mot 4 du rapport).
    revenir: 'Revenir aux questions'
});

/**
 * Le titre du verdict d'une pratique alternative : il nomme la pratique par son nom de la liste unique (registre).
 * validé par Grégoire le 6 déc. 2026 : la forme du titre (mots 1 à 3 du rapport).
 */
function _titreVerdictAlternative(type) {
    const nom = _nomFamille(type);
    if (!nom) return '';
    const minuscule = nom.charAt(0).toLowerCase() + nom.slice(1);
    return type === 'denotation' ? 'Ta pratique est une pratique de ' + minuscule : 'Ta pratique est une pratique ' + minuscule;
}

/** La branche que les réponses ont prise : 'cumul', 'objectifs', ou null tant que rien ne le dit. */
function _brancheDesReponses(r) {
    if (r.porteEntree === 'modele') return null;   // un modèle adopté n'a pas de branche : sa configuration se copie
    if (r.porteEntree === 'famille') {
        if (r.familleChoisie === 'cumulative' || r.familleChoisie === 'hybride') return 'cumul';
        return r.familleChoisie === 'alternative' ? 'objectifs' : null;
    }
    if (r.constructionNote === 'cumul' || r.constructionNote === 'objectifs') return r.constructionNote;
    if (r.constructionNote === 'pas-certain') {
        if (r.gesteEvaluation === 'points') return 'cumul';
        if (r.gesteEvaluation === 'seuil') return 'objectifs';
    }
    return null;
}

/**
 * LE TYPE qu'une pratique qui cumule range (la fiche le montre au menu « Calcul de la note » ; l'assistant, qui déduit la
 * famille, n'a pas de menu). Supposé (inventaire, § 4.2) : une règle qui retient des résultats demande le type qui
 * sélectionne (`standards`) ; quand tout compte, une pratique NEUVE est du type cumulatif (`sommative` : chaque production
 * compte selon sa pondération) et une pratique MODIFIÉE garde le type qu'elle a, pour que son calcul ne change pas.
 */
function _typeCumulDesReponses(r) {
    if (r.resultatsQuiComptent === 'recents' || r.resultatsQuiComptent === 'meilleurs') return 'standards';
    const enregistre = r._aOuverture && r._aOuverture.type;
    return (enregistre === 'standards' || enregistre === 'sommative') ? enregistre : 'sommative';
}

/** Le nombre de jetons de REPRISE d'un bloc plat : `nombreReprise`, sinon l'ancien `nombre` unique ; NaN sans maximum. */
function _nombreDeReprisesDuBloc(bloc) {
    const brut = bloc.nombreReprise !== undefined ? bloc.nombreReprise : bloc.nombre;
    return brut === null ? NaN : Number(brut);
}

/** Le bloc de jetons que la fiche écrit quand on y coche « Activer » : écrivain unique, celui de la vue simple. */
function _blocRepriseDeclaree() {
    const VSD = (typeof window !== 'undefined') ? window.VueSimpleDonnees : null;
    return (VSD && VSD.blocRepriseDeclaree) ? VSD.blocRepriseDeclaree() : { actif: true, nombreDelai: 0, nombreReprise: null };
}

/**
 * L'APERÇU de la pratique que les réponses décrivent, pour en lire la famille par la règle de déduction en place
 * (`familleDeduiteDeLaPratique`, registre) : l'assistant ne la recalcule pas autrement. Lecture seule.
 */
function _apercuDesReponses(r) {
    const branche = _brancheDesReponses(r);
    if (branche === 'objectifs') return r.decisionObjectif ? { type: r.decisionObjectif } : null;
    if (branche !== 'cumul') return null;
    const regle = r.resultatsQuiComptent || 'tous';
    return {
        type: _typeCumulDesReponses(r),
        configuration: { portfolio: { methodeSelection: regle } },
        jetons: r.repriseOfferte === 'oui' ? _blocRepriseDeclaree() : { actif: false }
    };
}

/** La famille déduite : des réponses, ou, à l'ouverture d'une modification, de la pratique enregistrée telle quelle. */
function _familleDuVerdict(r) {
    if (typeof familleDeduiteDeLaPratique !== 'function') return null;
    const enregistree = (wizardState.modeEdition && wizardState.historique.length === 0) ? _pratiqueEnModification() : null;
    const lue = enregistree || _apercuDesReponses(r);
    return lue ? familleDeduiteDeLaPratique(lue) : null;
}

/** La pratique enregistrée que l'assistant modifie, ou null. */
function _pratiqueEnModification() {
    if (!wizardState.modeEdition || !wizardState.pratiqueId) return null;
    return (db.getSync(cle('pratiquesConfigurables'), null) || []).find(p => p && p.id === wizardState.pratiqueId) || null;
}

/** La phrase qui dit ce qui rend la pratique hybride, d'après les deux réponses ; aucune quand rien n'est repris et que tout compte. */
function _motifDesReponses(r) {
    const reprise = r.repriseOfferte === 'oui';
    const regle = r.resultatsQuiComptent === 'recents' || r.resultatsQuiComptent === 'meilleurs';
    if (reprise && regle) return [TEXTES_VERDICT.motifs.repriseEtRegle];
    if (reprise) return [TEXTES_VERDICT.motifs.reprise];
    return regle ? [TEXTES_VERDICT.motifs.regle] : [];
}

/** Le verdict à afficher : son titre et ses phrases. null tant qu'aucune famille ne se lit. */
function _verdictDesReponses(r) {
    const famille = _familleDuVerdict(r);
    if (!famille) return null;
    const cumul = TEXTES_VERDICT.cumul[famille.cle];
    if (cumul) return { titre: cumul.titre, phrases: [cumul.raison].concat(cumul === TEXTES_VERDICT.cumul.standards ? _motifDesReponses(r) : []) };
    if (!TEXTES_VERDICT[famille.type]) return null;
    return { titre: _titreVerdictAlternative(famille.type), phrases: [TEXTES_VERDICT.alternative, TEXTES_VERDICT[famille.type]] };
}

/** L'étape des réglages qui suit la famille (après le verdict, ou après « Je sais ce que je veux »). */
function _etapeDesReglages(r) {
    const branche = _brancheDesReponses(r);
    if (branche === 'cumul') return 'reglages-cumul';
    if (branche !== 'objectifs') return null;
    if (r.decisionObjectif === 'specifications') return 'config-specifications';
    if (r.decisionObjectif === 'cibles') return 'niveau-retenu-cibles';
    if (r.decisionObjectif === 'denotation') return 'config-denotation';
    return null;
}

const _MODE_DE_LA_REGLE = { tous: 'tous', recents: 'derniers', meilleurs: 'n_meilleurs' };
const _CALCUL_DU_TYPE = { sommative: 'moyenne', standards: 'niveaux', specifications: 'acceptable', denotation: 'jugement', cibles: 'cibles' };

/**
 * Pose, d'après les réponses du parcours, les réponses que la création lit depuis toujours (`calcNoteFinale`,
 * `approcheEvaluation`, `modeSelectionPortfolio`) : un seul moteur de déduction (`deduireTypePratique`), une seule
 * écriture (`creerPratiqueV2`). Sans réponse du parcours (un modèle adopté, un banc qui pose ses réponses) : rien.
 * Une réponse INCHANGÉE depuis l'ouverture d'une modification ne réécrit pas la règle que la pratique porte.
 */
function _poserFamilleDesReponses(r) {
    const branche = _brancheDesReponses(r);
    if (branche === 'objectifs') {
        if (_CALCUL_DU_TYPE[r.decisionObjectif]) r.calcNoteFinale = _CALCUL_DU_TYPE[r.decisionObjectif];
        return;
    }
    if (branche !== 'cumul' || !r.resultatsQuiComptent) return;
    const type = _typeCumulDesReponses(r);
    r.calcNoteFinale = _CALCUL_DU_TYPE[type];
    if (type !== 'standards') return;
    r.approcheEvaluation = 'par-artefacts';
    // RÈGLE 0 : la réponse n'a pas changé depuis l'ouverture d'une modification — la règle que la pratique porte reste
    // telle quelle. Le moteur connaît plus de règles que les trois réponses (« recents-meilleurs ») : la réécrire d'après
    // la réponse relue changerait la note sans qu'on l'ait demandé.
    if (r._aOuverture && r._aOuverture.resultatsQuiComptent === r.resultatsQuiComptent) return;
    // Une pratique à deux blocs dont on change la règle garde ses deux blocs : seule la règle du bloc « Sélection » change
    // (`sauvegarderPratique`). « Tous les résultats » éteint la sélection, comme la case « Utiliser ce bloc » de la fiche.
    if (r.modeSelectionPortfolio === 'hybride' && r.resultatsQuiComptent !== 'tous') {
        r._regleDuBlocSelection = r.resultatsQuiComptent;
        return;
    }
    r.modeSelectionPortfolio = _MODE_DE_LA_REGLE[r.resultatsQuiComptent];
}

/**
 * Les réponses du parcours RELUES d'une pratique enregistrée (la modification s'ouvre sur son verdict, point G). La
 * famille, la reprise et la règle se lisent par les lecteurs en place (registre, `lireModeleDeuxBlocs`, vue simple).
 * `_aOuverture` garde ce qui a été lu : une réponse qui n'a pas changé n'écrit rien. Lecture seule.
 */
function _reponsesDuParcoursDepuisPratique(pratique) {
    const famille = (typeof familleDeduiteDeLaPratique === 'function') ? familleDeduiteDeLaPratique(pratique) : null;
    if (!famille) return {};
    const cumule = famille.type === 'sommative' || famille.type === 'standards';
    const lues = cumule ? _reponsesDuCumulLues(pratique, famille) : _reponsesDesObjectifsLues(pratique, famille);
    return Object.assign(lues, { _aOuverture: Object.assign({ type: famille.type }, lues) });
}

/** Branche des objectifs : la pratique nommée et, pour « Par standards », le niveau retenu (règle du moteur). */
function _reponsesDesObjectifsLues(pratique, famille) {
    const lues = { constructionNote: 'objectifs', decisionObjectif: famille.type };
    const NC = window.NoteCibles;
    if (famille.type === 'cibles' && NC) {
        lues.niveauRetenuCibles = NC.lireRegleRetenu(pratique.configuration || {}) === NC.REGLES_RETENU.RECENT ? 'recents' : 'meilleurs';
    }
    if (famille.type === 'cibles') Object.assign(lues, _delaiLu(pratique));
    return lues;
}

/** Branche du cumul : la reprise, la règle, l'inscription et le nombre de jetons, tels que la fiche les montre. */
function _reponsesDuCumulLues(pratique, famille) {
    const config = pratique.configuration || {};
    const selection = (famille.type === 'standards' && typeof window.lireModeleDeuxBlocs === 'function')
        ? window.lireModeleDeuxBlocs(config).selection : null;
    const VSD = window.VueSimpleDonnees;
    const regle = selection && selection.regle === 'recents' ? 'recents' : 'meilleurs';
    const lues = {
        constructionNote: 'cumul',
        repriseOfferte: famille.hybrideParReprises ? 'oui' : 'non',
        resultatsQuiComptent: selection ? regle : 'tous',
        inscription: (VSD && VSD.enPoints(pratique)) ? 'points' : 'niveaux'
    };
    // Jetons séparés (7 déc. 2026) : l'assistant règle la REPRISE. Son nombre : `nombreReprise`, sinon l'ancien `nombre`
    // unique ; une reprise sans maximum (`nombreReprise: null`, la vue simple) n'a pas de nombre à relire.
    const nombre = pratique.jetons && _nombreDeReprisesDuBloc(pratique.jetons);
    if (nombre > 0) lues.nombreJetons = nombre;
    if (famille.hybrideParReprises && VSD) lues.repriseCompte = VSD.repriseCompte(pratique);
    return Object.assign(lues, _delaiLu(pratique));
}

/** Les jetons de délai que le moteur résout pour cette pratique, en réponses de l'assistant ; aucun : rien. */
function _delaiLu(pratique) {
    const VSD = window.VueSimpleDonnees;
    const config = typeof window.configJetonsResolueDeLaPratique === 'function' ? window.configJetonsResolueDeLaPratique(pratique) : null;
    if (!VSD || !config) return {};
    const j = VSD.jetonsAuBrouillon(config, false);
    return j.delai ? { jetonsDelaiNombre: j.delai, jetonsDelaiDuree: j.duree } : {};
}

/**
 * #1176, port sur la 1.270 (9 déc. 2026) — les familles à qui l'assistant ne pose pas la question de la copie non
 * recevable : la dénotation (la note est un jugement saisi) et « Par standards » (type `cibles`, née le 21 nov. 2026 :
 * son calcul, `note-cibles.js`, ne lit pas cette règle ; question remontée à Grégoire).
 */
const FAMILLES_SANS_REGLE_NON_RECEVABLE_ASSISTANT = Object.freeze(['denotation', 'cibles']);

/**
 * #1176 — les deux réponses à « que devient une copie non recevable dans la note ? », dites pour la famille choisie.
 * TEXTES VALIDÉS PAR GRÉGOIRE, MOT POUR MOT (9 nov. 2026, 10 h 08 à 10 h 13, en Cowork) ; « Lui mettre 0 » en standards est
 * le sien. Exigés par sentinelle-textes-copie-non-recevable-valides-9-nov.
 * @param {string} famille
 * @returns {Array<{value:string,label:string,description:string}>}
 */
function optionsSortCopieNonRecevable(famille) {
    // 1.320 : les trois types que le calcul connaît lisent LA SOURCE (js/questions-pratique.js), la même que la démarche.
    if (['sommative', 'specifications', 'standards'].includes(famille)) return _optionsDeLaQuestion('sortCopieNonRecevable', famille);
    return [
        { value: 'ecarter', label: 'L\'écarter', description: 'Elle est traitée comme une production non remise.' },
        { value: 'zero', label: 'Lui mettre 0', description: 'Elle vaut 0.' }
    ];
}

/** Le nombre entier répondu ; sans réponse lisible, `undefined` : la clé n'est pas écrite, plutôt qu'un nombre choisi d'avance. */
function _nombreRepondu(valeur) {
    const n = parseInt(valeur, 10);
    return Number.isFinite(n) ? n : undefined;
}

/** La pratique par spécifications en modification porte-t-elle ses jetons dans `configuration.jetons` (l'assistant d'avant la 1.320) ? */
function _jetonsSpecificationsDAvant() {
    const enregistree = _pratiqueEnModification();
    return !!(enregistree && enregistree.configuration && enregistree.configuration.jetons);
}

/** Ce bloc plat offre-t-il les reprises SANS LES COMPTER (`nombreReprise: null`, la démarche « Construire une note ») ? */
function _repriseSansCompterDuBloc(bloc) {
    return !!bloc && bloc.actif === true && bloc.nombreReprise === null;
}

/**
 * Le bloc plat des jetons, d'après les réponses de l'écran « Configuration des jetons » : écrit par l'écrivain de la
 * démarche (`VueSimpleDonnees.poserJetons`), SUR le bloc que la pratique porte déjà (ce que la fiche y a réglé d'autre
 * reste, et des réponses inchangées rendent le même bloc). Des reprises offertes sans les compter le restent tant que le
 * champ du nombre reste vide.
 */
function _jetonsPlatsDesReponses(r) {
    const VSD = window.VueSimpleDonnees;
    const existante = _pratiqueEnModification();
    const avant = existante && existante.jetons ? { jetons: JSON.parse(JSON.stringify(existante.jetons)) } : {};
    if (!VSD) return avant.jetons || { actif: false };
    const dit = _ceQueLEcranDitDesJetons(r, avant.jetons);
    if (!dit) return VSD.poserReprise(avant, false).jetons;
    const config = avant.jetons && typeof window.configJetonsResolueDeLaPratique === 'function' ? window.configJetonsResolueDeLaPratique(avant) : null;
    dit.offerte = !!(config && config.actif && config.reprise && config.reprise.nombre > 0);
    return VSD.poserJetons(avant, dit, config).jetons;
}

/** Les réponses de l'écran des jetons, dans la forme que lit `VueSimpleDonnees.poserJetons` ; null : aucun jeton. */
function _ceQueLEcranDitDesJetons(r, blocDAvant) {
    const entier = (v) => parseInt(v, 10) || 0;
    const brut = String(r.nbJetonsReprise == null ? '' : r.nbJetonsReprise).trim();
    const sansCompter = brut === '' && _repriseSansCompterDuBloc(blocDAvant);
    const delai = entier(r.nbJetonsDelai), reprise = sansCompter || entier(brut) > 0;
    if (!r.utiliserJetons || (!delai && !reprise)) return null;
    return { delai: String(delai), duree: String(entier(r.dureeDelaiJours) || ''), surReprise: r.delaiSurReprise === true, reprise, nombre: sansCompter ? '' : String(entier(brut)) };
}

/** Les réponses de l'écran des jetons, relues de `configuration.jetons` (une pratique par spécifications d'avant la 1.320). */
function _reponsesDesJetonsDAvant(jetons) {
    const lues = { utiliserJetons: jetons.activer === true };
    if (!lues.utiliserJetons) return lues;
    if (jetons.delai) Object.assign(lues, { nbJetonsDelai: jetons.delai.nombre, dureeDelaiJours: jetons.delai.dureeJours, delaiSurReprise: jetons.delai.surReprise === true });
    if (jetons.reprise) lues.nbJetonsReprise = jetons.reprise.nombre;
    return lues;
}

/** Les réponses de l'écran des jetons, relues d'un bloc plat (`pratique.jetons`) ; l'ancien `nombre` unique vaut pour les deux. */
function _reponsesDesJetonsPlats(bloc) {
    if (!bloc || bloc.actif !== true) return { utiliserJetons: false };
    const reprises = _nombreDeReprisesDuBloc(bloc);   // NaN : offertes sans les compter
    const delai = Number(bloc.nombreDelai !== undefined ? bloc.nombreDelai : bloc.nombre) || 0;
    const lues = { utiliserJetons: true, nbJetonsDelai: delai, nbJetonsReprise: Number.isNaN(reprises) ? '' : (reprises || 0), delaiSurReprise: bloc.delaiSurReprise === true };
    if (delai > 0) lues.dureeDelaiJours = bloc.delaiDuree;
    return lues;
}

/**
 * LES QUESTIONS D'UNE PRATIQUE, LUES À LEUR SOURCE (1.320 ; Grégoire, 31 déc. 2026 : « les questions soient les mêmes dans
 * les deux »). `js/questions-pratique.js` se charge après ce fichier : tout se lit au moment de dessiner l'écran.
 */
function _questionDeLaPratique(cleQuestion, type) {
    return window.QuestionsPratique.question(cleQuestion, type);
}

/** Les réponses d'une question de la source, dans la forme des cartes de l'assistant. */
function _optionsDeLaQuestion(cleQuestion, type) {
    return _questionDeLaPratique(cleQuestion, type).choix.map(c => ({ value: c.valeur, label: c.libelle, description: c.description }));
}

/**
 * #1176 — la règle choisie à l'assistant, posée dans la configuration que le calcul lit (`.configuration`, sinon
 * `.config`, la forme d'import #712) ; sans réponse ou en dénotation, rien n'est écrit.
 * @param {Object} pratique - la pratique à écrire (mutée)
 * @param {Object} r - les réponses de l'assistant
 */
function poserSortCopieNonRecevableAssistant(pratique, r) {
    if (!pratique || !(window.SORTS_COPIE_NON_RECEVABLE || []).includes(r.sortCopieNonRecevable)) return;
    const famille = (typeof normaliserIdPratique === 'function') ? normaliserIdPratique(pratique.type || r.typePratique) : (pratique.type || r.typePratique);
    if (FAMILLES_SANS_REGLE_NON_RECEVABLE_ASSISTANT.includes(famille)) return;
    // Rouvrir sans règle écrite : la réponse ne s'écrit que si elle change ce que la pratique lirait sans elle (décision 5 :
    // la lecture n'est pas une écriture). Comparée à la famille FINALE (relecture du 9 nov.) : si la famille a changé à
    // l'assistant, la réponse montrée s'écrit plutôt que de céder à la lecture de l'autre famille.
    const lue = r._sortCopieNonRecevableLu;
    if (lue && !lue.ecrite && r.sortCopieNonRecevable === window.sortCopieNonRecevableDeLaPratique(null, famille)) return;
    const cible = pratique.configuration || pratique.config || (pratique.configuration = {});
    cible.sortCopieNonRecevable = r.sortCopieNonRecevable;
}

/**
 * #738 — la règle du non-remis choisie à l'assistant, posée dans la configuration que le calcul lit ; seulement pour une
 * cumulative. Rouverte sans règle écrite, la réponse ne s'écrit que si elle change ce que la pratique lit déjà (« zero »).
 * @param {Object} pratique - la pratique à écrire (mutée)
 * @param {Object} r - les réponses de l'assistant
 */
function poserSortNonRemisAssistant(pratique, r) {
    if (!pratique || !(window.SORTS_NON_REMIS || []).includes(r.sortNonRemis)) return;
    const famille = (typeof normaliserIdPratique === 'function') ? normaliserIdPratique(pratique.type || r.typePratique) : (pratique.type || r.typePratique);
    if (famille !== 'sommative') return;
    const lue = r._sortNonRemisLu;
    if (lue && !lue.ecrite && r.sortNonRemis === window.sortNonRemisDeLaPratique(null, famille)) return;
    const cible = pratique.configuration || pratique.config || (pratique.configuration = {});
    cible.sortNonRemis = r.sortNonRemis;
}

/**
 * #738 — rouvrir une cumulative montre sa règle du non-remis telle que le calcul la lit (« zero » sans règle écrite),
 * et retient si elle était écrite : ré-enregistrer sans y toucher n'écrit pas la lecture.
 * @returns {Object} les réponses à poser (vide hors cumulative)
 */
function lireSortNonRemisAssistant(pratique, typeCanon) {
    if (typeof window.sortNonRemisDeLaPratique !== 'function' || typeCanon !== 'sommative') return {};
    const configuration = pratique.configuration || pratique.config || null;
    const regle = window.sortNonRemisDeLaPratique(configuration, typeCanon);
    if (!regle) return {};
    const ecrite = !!(configuration && configuration.sortNonRemis);
    return { sortNonRemis: regle, _sortNonRemisLu: { regle, ecrite } };
}

/**
 * #1176 — rouvrir une pratique montre sa règle telle que le calcul la lit (sans règle écrite : le comportement d'avant,
 * décision 5), et retient si elle était écrite : ré-enregistrer sans y toucher n'écrit pas la lecture.
 * @returns {Object} les réponses à poser (vide en dénotation, ou sans registre)
 */
function lireSortCopieNonRecevableAssistant(pratique, typeCanon) {
    if (typeof window.sortCopieNonRecevableDeLaPratique !== 'function') return {};
    const configuration = pratique.configuration || pratique.config || null;
    if (FAMILLES_SANS_REGLE_NON_RECEVABLE_ASSISTANT.includes(typeCanon)) return {};
    const regle = window.sortCopieNonRecevableDeLaPratique(configuration, typeCanon);
    if (!regle) return {};
    const ecrite = !!(configuration && configuration.sortCopieNonRecevable);
    return { sortCopieNonRecevable: regle, _sortCopieNonRecevableLu: { regle, ecrite } };
}

/**
 * Configuration de toutes les étapes du wizard
 * Chaque étape définit son contenu, sa validation et sa navigation
 */
const ETAPES_WIZARD = {
    // ─────────────────────────────────────────────────────────────────────────
    // ENTRÉE — Deux portes (#319 Lot 2 a7)
    // Le novice rencontre du sens d'abord ; l'expert part d'un modèle et va vite.
    // Étape de tête en CRÉATION uniquement (la modification s'ouvre sur le verdict). Trois portes depuis le 4 déc. 2026
    // (point A) : la porte « Je sais ce que je veux » remplace le lien « Je sais déjà ce que je veux ».
    // ─────────────────────────────────────────────────────────────────────────

    'entree-pratique': {
        id: 'entree-pratique',
        titre: 'Comment veux-tu créer ta pratique de notation ?',
        description: '',
        branche: 'commune',
        ordre: 1,
        champs: [
            {
                id: 'porteEntree',
                type: 'radio-cards',
                required: true,
                options: [
                    {
                        value: 'modele',
                        label: 'Partir d\'un modèle',
                        description: 'Tu copies un modèle fourni avec l\'application ou une de tes pratiques. Tu pourras ensuite renommer ta copie et ajuster ses réglages.'
                    },
                    {
                        value: 'famille',
                        label: 'Je sais ce que je veux',
                        description: 'Tu connais déjà ta famille de pratiques. Tu choisis cette famille et tu passes directement aux réglages de ta pratique.'
                    },
                    {
                        value: 'decrire',
                        label: 'Décrire ma pratique',
                        description: 'Tu réponds à quelques questions sur la façon dont tu veux construire la note. L\'assistant déduit de tes réponses la famille de pratiques qui te convient.'
                    }
                ]
            }
        ],
        suivant: (reponses) => ({ modele: 'choix-modele', famille: 'choix-famille', decrire: 'construction-note' })[reponses.porteEntree] || null,
        precedent: () => null
    },

    'choix-modele': {
        id: 'choix-modele',
        titre: 'Choisis un modèle',
        description: 'Adopter un modèle crée une nouvelle pratique à partir de lui ; l\'original n\'est pas modifié et tu pourras renommer et ajuster ta copie ensuite.',
        branche: 'commune',
        ordre: 2,
        // Liste construite dynamiquement : gabarits prédéfinis + pratiques de la
        // bibliothèque de l'enseignant. L'adoption saute au récapitulatif ; le clonage
        // réel est fait par etapeSuivanteV2 (préparation) puis creerPratiqueV2 (écriture).
        getChampsDynamiques: () => [
            {
                id: 'modeleChoisi',
                type: 'radio-cards',
                required: true,
                options: obtenirOptionsModeles()
            }
        ],
        // Le « Modèle par standards » (21 nov. 2026) n'est pas un gabarit qu'on clone : il ouvre l'étape des cibles.
        // #1176 (port sur la 1.270) : un modèle adopté saute toujours au récapitulatif (promesse du 21 nov., et le parcours
        // « Évaluer une première production » en dépend) ; il ne porte aucune règle écrite pour une copie non recevable et
        // se lit donc comme une pratique d'avant le choix. La règle se choisit dans Conception → Pratiques. Le lot du 9 nov.
        // posait la question ici aussi : rendu à Grégoire (rapport du 10 déc.).
        suivant: (reponses) => reponses._modeleParStandards ? 'config-cibles' : 'recapitulatif',
        precedent: () => 'entree-pratique'
    },

    // ─────────────────────────────────────────────────────────────────────────
    // « JE SAIS CE QUE JE VEUX » (point B) — les trois cartes de famille de la vue simple, leurs textes lus à la même
    // source (`VueSimple.MOTS.familles`). Chaque carte porte son bouton ; l'écran n'a pas de « Suivant → ».
    // ─────────────────────────────────────────────────────────────────────────

    'choix-famille': {
        id: 'choix-famille',
        get titre() { const M = _motsVueSimple(); return M ? M.familles.titre : ''; },
        get description() { const M = _motsVueSimple(); return M ? M.familles.intro : ''; },
        branche: 'commune',
        ordre: 2,
        sansSuivant: true,
        large: true,
        champs: [{ id: 'familleChoisie', type: 'cartes-famille' }],
        suivant: (reponses) => {
            if (reponses.familleChoisie === 'cumulative') return 'reglages-cumul';
            if (reponses.familleChoisie === 'hybride') return 'reprise-production';
            return reponses.familleChoisie === 'alternative' ? 'choix-alternative' : null;
        },
        precedent: () => 'entree-pratique'
    },

    'choix-alternative': {
        id: 'choix-alternative',
        get titre() { const M = _motsVueSimple(); return M ? M.alternative.titre : ''; },
        // validé par Grégoire le 6 déc. 2026 : l'introduction de la vue simple dit « deux pratiques » (mot 5 du rapport).
        description: 'La famille alternative offre ici trois pratiques.',
        branche: 'commune',
        ordre: 3,
        // Les textes de « Par spécifications » et de « Par standards » : ceux de la vue simple (`MOTS.modeles`). La carte de
        // la dénotation, absente de la vue simple, prend le texte de la réponse 3 du point E.
        getChampsDynamiques: () => {
            const modeles = (_motsVueSimple() || { modeles: [] }).modeles;
            const texteDe = (type) => {
                const carte = modeles.find(m => m.famille === type);
                return carte ? carte.texte : REPONSES_DECISION_OBJECTIF.find(o => o.value === type).description;
            };
            return [{
                id: 'decisionObjectif',
                type: 'radio-cards',
                required: true,
                options: REPONSES_DECISION_OBJECTIF.map(o => ({ value: o.value, label: echapperHtml(_nomFamille(o.value)), description: echapperHtml(texteDe(o.value)) }))
            }];
        },
        suivant: (reponses) => _etapeDesReglages(reponses),
        precedent: () => 'choix-famille'
    },

    // ─────────────────────────────────────────────────────────────────────────
    // « DÉCRIRE MA PRATIQUE » (points C à F)
    // ─────────────────────────────────────────────────────────────────────────

    'construction-note': {
        id: 'construction-note',
        titre: 'Comment veux-tu construire la note de ton cours ?',
        description: '',
        branche: 'commune',
        ordre: 2,
        champs: [
            {
                id: 'constructionNote',
                type: 'radio-cards',
                required: true,
                options: [
                    { value: 'cumul', label: 'Par cumul', description: 'Chaque production donne des points, et la note s\'obtient en additionnant ces points.' },
                    { value: 'objectifs', label: 'D\'après des objectifs et des seuils', description: 'Tu fixes des objectifs, et la note se construit d\'après les seuils que l\'étudiant·e atteint.' },
                    { value: 'pas-certain', label: 'Je ne suis pas certain·e', description: 'L\'assistant te pose une question sur ce que tu fais concrètement quand tu évalues une production.' }
                ]
            }
        ],
        suivant: (reponses) => ({ 'cumul': 'reprise-production', 'objectifs': 'decision-objectif', 'pas-certain': 'geste-evaluation' })[reponses.constructionNote] || null,
        precedent: () => 'entree-pratique'
    },

    // Point F : UNE question remplace les anciens écrans « Identifions ta méthode » et « Une dernière précision ». Elle
    // n'écrit rien : elle mène à la question 2 de l'une des deux branches.
    'geste-evaluation': {
        id: 'geste-evaluation',
        titre: 'Quand tu évalues une production, que cherches-tu à établir ?',
        description: '',
        branche: 'commune',
        ordre: 3,
        champs: [
            {
                id: 'gesteEvaluation',
                type: 'radio-cards',
                required: true,
                options: [
                    { value: 'points', label: 'Combien de points cette production vaut', description: '' },
                    { value: 'seuil', label: 'Si cette production atteint le seuil d\'un objectif', description: '' }
                ]
            }
        ],
        suivant: (reponses) => ({ points: 'reprise-production', seuil: 'decision-objectif' })[reponses.gesteEvaluation] || null,
        precedent: () => 'construction-note'
    },

    // Point D, question 2. Fiche : le bloc de jetons (« Activer le système de jetons », sous « Jetons de reprise »).
    'reprise-production': {
        id: 'reprise-production',
        titre: 'Une production peut-elle être reprise ?',
        description: '',
        branche: 'cumul',
        ordre: 3,
        champs: [
            {
                id: 'repriseOfferte',
                type: 'radio-cards',
                required: true,
                options: [
                    { value: 'non', label: 'Non, le résultat inscrit est définitif', description: 'Une fois que tu as inscrit le résultat d\'une production, ce résultat ne change plus.' },
                    { value: 'oui', label: 'Oui, l\'étudiant·e peut la reprendre', description: 'Après ta rétroaction, l\'étudiant·e peut reprendre une production et améliorer son résultat.' }
                ]
            }
        ],
        suivant: () => 'resultats-comptes',
        precedent: (reponses) => reponses.porteEntree === 'famille' ? 'choix-famille' : 'construction-note'
    },

    // Point D, question 3. Fiche : la « Règle » du bloc « Sélection » (`portfolio.methodeSelection`).
    'resultats-comptes': {
        id: 'resultats-comptes',
        titre: 'Quels résultats comptent dans la note ?',
        description: '',
        branche: 'cumul',
        ordre: 4,
        champs: [
            { id: 'resultatsQuiComptent', type: 'radio-cards', required: true, options: REPONSES_RESULTATS_QUI_COMPTENT },
        ],
        // Après « Choisir l'hybride » : la famille est déjà dite, pas de verdict (point B).
        suivant: (reponses) => reponses.porteEntree === 'famille' ? 'reglages-cumul' : 'verdict',
        precedent: () => 'reprise-production'
    },

    // Point E, question 2. Fiche : le « Calcul de la note ».
    'decision-objectif': {
        id: 'decision-objectif',
        titre: 'Comment décides-tu qu\'un objectif est atteint ?',
        description: '',
        branche: 'objectifs',
        ordre: 3,
        champs: [
            { id: 'decisionObjectif', type: 'radio-cards', required: true, options: REPONSES_DECISION_OBJECTIF }
        ],
        suivant: () => 'verdict',
        precedent: () => 'construction-note'
    },

    // LE VERDICT (points D, E, G, H). Il n'écrit rien : la famille se déduit des réglages, par la règle du registre. La
    // modification d'une pratique s'ouvre ici (point G).
    'verdict': {
        id: 'verdict',
        get titre() { const v = _verdictDesReponses(wizardState.reponses); return v ? v.titre : ''; },
        description: '',
        branche: 'commune',
        ordre: 5,
        champs: [{ id: 'verdict', type: 'verdict' }],
        suivant: (reponses) => _etapeDesReglages(reponses),
        precedent: (reponses) => _brancheDesReponses(reponses) === 'cumul' ? 'resultats-comptes' : 'decision-objectif'
    },

    // LES RÉGLAGES D'UNE PRATIQUE QUI CUMULE (point D) — ceux de la fiche qui ont un sens pour la famille déduite, avec
    // les mots de la fiche, lus à leur source : l'inscription des résultats (`VueSimple.MOTS.inscription`, que la fiche
    // lit aussi), le nombre de jetons sous « Jetons de reprise », le « Nombre à retenir ».
    'reglages-cumul': {
        id: 'reglages-cumul',
        // validé par Grégoire le 6 déc. 2026 : le titre de l'écran des réglages (mot 6 du rapport).
        titre: 'Les réglages de ta pratique',
        description: '',
        branche: 'cumul',
        ordre: 6,
        getChampsDynamiques: (reponses) => _champsDesReglagesDuCumul(reponses),
        suivant: (reponses) => _typeCumulDesReponses(reponses) === 'standards' ? 'echelle-performance' : 'regles-sommative',
        precedent: (reponses) => reponses.porteEntree === 'famille'
            ? (reponses.familleChoisie === 'hybride' ? 'resultats-comptes' : 'choix-famille') : 'verdict'
    },

    // Après « Par standards » : la question 3 du cumul, avec ses seules réponses que la fiche sait enregistrer
    // (`configuration.niveauRetenu`, en ligne depuis la 1.263.0).
    'niveau-retenu-cibles': {
        id: 'niveau-retenu-cibles',
        titre: 'Quels résultats comptent dans la note ?',
        description: '',
        branche: 'cibles',
        ordre: 3,
        // 1.320 : aucune réponse cochée d'avance (avant : « meilleurs ») ; les jetons de délai, comme dans la démarche.
        getChampsDynamiques: () => [
            { id: 'niveauRetenuCibles', type: 'radio-cards', required: true,
                options: REPONSES_RESULTATS_QUI_COMPTENT.filter(o => o.value !== 'tous').reverse() }
        ].concat(_champsDesJetonsDeDelai()),
        suivant: () => 'config-cibles',
        precedent: (reponses) => reponses.porteEntree === 'famille' ? 'choix-alternative' : 'verdict'
    },

    // ─────────────────────────────────────────────────────────────────────────
    // BRANCHE DÉNOTATION (DEN couche 2, #318)
    // ─────────────────────────────────────────────────────────────────────────

    'config-denotation': {
        id: 'config-denotation',
        titre: 'Configuration de la dénotation',
        description: 'La note finale sera un jugement que tu poses, gardé par la confirmation que chaque cible d\'apprentissage est atteinte.',
        branche: 'denotation',
        ordre: 3,
        champs: [
            {
                id: 'infoDenotation',
                type: 'info',
                variante: 'attention',
                texte: 'La dénotation s\'appuie sur des cibles et des critères explicites (grille, échelle) pour la rétroaction ; elle abandonne la fonction de tri, mais produit toujours une note certificative (RREC : 60 réussite / 59 échec).'
            },
            {
                // #717 : une ligne par cible, chacune porte son id (EditeurCibles).
                id: 'ciblesDenotation',
                label: 'Cibles d\'apprentissage',
                type: 'liste-cibles',
                required: true
            },
            {
                id: 'infoMethodeSuggestion',
                type: 'info',
                // #1081 (4.49), décision de Grégoire du 13 oct. 2026 : l'idée est dite inspirée de sa source, sans guillemets de citation.
                texte: 'Suggestion statistique : un ancrage facultatif calculé à partir des niveaux atteints par cible. L\'algorithme propose, le jugement tranche : tu peux toujours t\'écarter de cette suggestion. Idée inspirée de Bruno Voisard, « La machine à produire des notes » (Substack, 4 mai 2026).'
            },
            {
                id: 'methodeSuggestionDen',
                type: 'radio-cards',
                required: true,
                options: [
                    { value: 'mode', label: 'Mode', description: 'La note la plus fréquente parmi les niveaux atteints par cible.' },
                    { value: 'mediane', label: 'Médiane', description: 'La valeur centrale des niveaux atteints par cible.' },
                    { value: 'moyenne', label: 'Moyenne', description: 'La moyenne des niveaux atteints par cible.' }
                ]
            },
            {
                // #343 (b) : DEN s'appuie sur des critères EXPLICITES pour la
                // rétroaction formative (échelle + grille), comme toute pratique.
                // Ces outils NE servent PAS à calculer la note (qui reste un jugement
                // saisi, gardé par les cibles) — ils explicitent les critères tout au
                // long de la session. Les deux sont optionnels.
                id: 'infoMaterielDen',
                type: 'info',
                texte: 'Tu peux rattacher une échelle de performance et une grille de critères pour ta rétroaction tout au long de la session. Elles rendent tes critères explicites, mais ne calculent pas la note finale — celle-ci reste le jugement que tu poses à la fin.'
            },
            {
                id: 'echelleId',
                type: 'select-echelle',
                required: false,
                label: 'Échelle de performance (optionnelle, pour la rétroaction)'
            },
            {
                id: 'grilleId',
                type: 'select-grille',
                required: false,
                label: 'Grille de critères (optionnelle, pour la rétroaction)'
            }
        ],
        suivant: () => 'infos-base',
        precedent: (reponses) => reponses.porteEntree === 'famille' ? 'choix-alternative' : 'verdict'
    },

    // ─────────────────────────────────────────────────────────────────────────
    // BRANCHE « PAR STANDARDS » (lot 1, 21 nov. 2026)
    // Plan : plans de travail/PLAN-2026-11-20-moteur-par-objectifs.md ; règles : fiche de conception, C1 à C8, E1 à E6.
    // Les refus sont ceux d'`EnsemblesCibles` (ensembles-cibles.js), lus aussi à la création : écrits une fois.
    // ─────────────────────────────────────────────────────────────────────────

    'config-cibles': {
        id: 'config-cibles',
        titre: 'Les cibles du cours',
        description: 'Dis les cibles d\'apprentissage de ton cours : pour chacune, une étiquette courte, un énoncé, ses critères et son poids.',
        branche: 'cibles',
        ordre: 3,
        champs: [
            {
                id: 'infoCibles',
                type: 'info',
                texte: 'Une cible d\'apprentissage est un objectif de ton cours, à mi-chemin entre l\'objectif terminal et le critère ; un cours en compte souvent de cinq à une quinzaine. Les critères essentiels sont ceux sans lesquels une cible n\'est pas acquise. Une cible terminale est une de celles que vise le second seuil de réussite.'
            },
            { id: 'coursCibles', label: 'Cours', type: 'select-cours' },
            {
                id: 'ciblesStandards',
                label: 'Cibles d\'apprentissage',
                type: 'liste-cibles-standards',
                marquerEnErreur: false,   // toute la liste en rouge masquerait la case fautive (le poids se marque seul)
                motifRefus: (el) => window.EnsemblesCibles.motifsRefusCibles(window.EditeurCibles.lireStandards(el))[0] || null
            }
        ],
        // Par le « Modèle par standards », l'échelle est déjà posée : son étape ne s'ouvre que si elle manque.
        suivant: (reponses) => (reponses._modeleParStandards && !_echelleDuModeleManque(reponses)) ? 'recapitulatif' : 'echelle-cibles',
        precedent: (reponses) => reponses._modeleParStandards ? 'choix-modele' : 'niveau-retenu-cibles'
    },

    'echelle-cibles': {
        id: 'echelle-cibles',
        titre: 'L\'échelle des niveaux',
        description: 'Choisis l\'échelle des niveaux que tu inscriras pour chaque cible, et le niveau qui veut dire « sans donnée ».',
        branche: 'cibles',
        ordre: 4,
        champs: [
            {
                id: 'echelleCibles',
                label: 'Échelle des niveaux',
                type: 'echelle-cibles',
                motifRefus: () => {
                    const choix = _lireChoixEchelleCibles();
                    return window.EnsemblesCibles.motifsRefusEchelle(echelleDuWizard(choix.echelleId), choix.niveauSansDonnee)[0] || null;
                }
            },
            {
                id: 'infoSansDonnee',
                type: 'info',
                texte: 'Le niveau « sans donnée » vaut 0\u00a0%. Une cible le porte tant qu\'aucun niveau n\'y est inscrit : pendant la session, la note chiffrée attend et la liste des cibles en attente se lit ; à l\'arrêt des notes, la cible compte pour 0\u00a0%.'
            }
        ],
        suivant: (reponses) => reponses._modeleParStandards ? 'recapitulatif' : 'infos-base',
        precedent: () => 'config-cibles'
    },

    // ─────────────────────────────────────────────────────────────────────────
    // ÉTAPES COMMUNES
    // ─────────────────────────────────────────────────────────────────────────

    'infos-base': {
        id: 'infos-base',
        titre: 'Informations de base',
        description: 'Ces informations servent à identifier ta pratique et à générer la licence Creative Commons (CC BY-NC-SA 4.0) pour le partage.',
        branche: 'commune',
        ordre: 1,
        champs: [
            { id: 'nom', label: 'Nom de la pratique', type: 'text', required: true, placeholder: 'Ex: Ma pratique de notation' },
            { id: 'auteur-row', type: 'row', champs: [
                { id: 'prenom', label: 'Prénom', type: 'text', required: true, placeholder: 'Prénom' },
                { id: 'nomAuteur', label: 'Nom', type: 'text', required: true, placeholder: 'Nom' }
            ]},
            { id: 'etablissement', label: 'Établissement', type: 'text', required: true, placeholder: 'Ex: Cégep de Drummondville' },
            { id: 'discipline', label: 'Discipline', type: 'select-disciplines', required: true },
            { id: 'description', label: 'Description', type: 'textarea', required: false, placeholder: 'Décris brièvement ta pratique (optionnel)' },
            { id: 'infoCC', type: 'info', texte: 'Le partage n\'est pas obligatoire, mais ces informations permettent de protéger ton travail sous licence Creative Commons (CC BY-NC-SA 4.0) et d\'en attribuer la création si tu choisis de le partager.' }
        ],
        // #319 Lot 2 (a6) : infos-base est désormais juste AVANT le récapitulatif —
        // on nomme/attribue la pratique une fois qu'on sait ce qu'elle est.
        suivant: () => 'recapitulatif',
        precedent: (reponses) => {
            if (reponses.typePratique === 'denotation') return 'config-denotation';
            if (reponses.typePratique === 'cibles') return 'echelle-cibles';   // lot 1 « Par standards »
            if (reponses.typePratique === 'sommative') return 'non-remis-cumulative';   // #738 (cumulative seulement)
            return 'copie-non-recevable';   // #1176 (sautée en dénotation et en « Par standards »)
        }
    },

    // #738 (décision de Grégoire du 10 déc. 2026, 7 h 22) — UNE CUMULATIVE DEMANDE CE QUE VAUT UN TRAVAIL NON REMIS DANS
    // LA NOTE, sur le patron de la copie non recevable (#1176), sans réponse cochée d'avance. La réponse devient sa règle
    // (`configuration.sortNonRemis`, registre). Rouverte sans règle écrite, la pratique montre « 0 », ce qu'elle fait
    // déjà, et rien n'est écrit si l'on n'y touche pas. La complétion ne change pas. MOTS PROPOSÉS, À FAIRE VALIDER PAR
    // GRÉGOIRE AVANT FUSION (rapport du 14 déc. 2026).
    'non-remis-cumulative': {
        id: 'non-remis-cumulative',
        get titre() { return _questionDeLaPratique('sortNonRemis', 'sommative').titre; },
        get description() { return _questionDeLaPratique('sortNonRemis', 'sommative').question; },
        branche: 'finale',
        ordre: 9,
        condition: (reponses) => reponses.typePratique === 'sommative',
        champs: [
            {
                id: 'sortNonRemis',
                type: 'radio-cards',
                required: true,
                get options() { return _optionsDeLaQuestion('sortNonRemis', 'sommative'); }
            },
            {
                id: 'infoSortNonRemis',
                type: 'info',
                texte: 'C\'est ta règle pour toute la pratique. Elle se change ici ou dans les réglages de ta pratique.'   // #1353 (Grégoire, 17 déc. 2026) : la fiche la règle aussi
            }
        ],
        suivant: () => 'infos-base',
        precedent: () => 'copie-non-recevable'
    },

    // #1176 (9 nov. 2026, décision 5 de Grégoire du 8 nov.) — UNE NOUVELLE PRATIQUE DEMANDE CE QUE VAUT UNE COPIE NON
    // RECEVABLE, SANS RÉPONSE COCHÉE D'AVANCE. La réponse devient sa règle (`configuration.sortCopieNonRecevable`), que
    // chaque copie marquée montre déjà cochée. Dénotation : sautée (la note est un jugement saisi) ; « Par standards »
    // aussi (port sur la 1.270 : son calcul ne lit pas la règle). Un modèle adopté n'y passe pas (voir « choix-modele »). Textes validés par
    // Grégoire, mot pour mot (9 nov. 2026, en Cowork), sans réponse cochée d'avance.
    'copie-non-recevable': {
        id: 'copie-non-recevable',
        get titre() { return _questionDeLaPratique('sortCopieNonRecevable', 'sommative').titre; },
        get description() { return _questionDeLaPratique('sortCopieNonRecevable', 'sommative').question; },
        branche: 'finale',
        ordre: 8,
        condition: (reponses) => !FAMILLES_SANS_REGLE_NON_RECEVABLE_ASSISTANT.includes(reponses.typePratique),
        getChampsDynamiques: (reponses) => [
            {
                id: 'sortCopieNonRecevable',
                type: 'radio-cards',
                required: true,
                options: optionsSortCopieNonRecevable(reponses.typePratique)
            },
            {
                id: 'infoSortCopieNonRecevable',
                type: 'info',
                texte: 'C\'est ta règle. Quand tu marqueras une production non recevable, elle apparaîtra déjà cochée, et tu pourras la changer pour cette production-là. La règle elle-même se change dans les réglages de ta pratique.'
            }
        ],
        suivant: (reponses) => reponses.typePratique === 'sommative' ? 'non-remis-cumulative' : 'infos-base',   // #738
        precedent: (reponses) => {
            // Précédent = la dernière étape de configuration (ex-précédent d'infos-base).
            // #900 (lot N6) : l'étape « Configuration sommative » (rang, moyenne du groupe) est retirée.
            if (reponses.typePratique === 'sommative') {
                const regles = deduireTypePratique(reponses).regles || [];
                return (regles.length > 0 && !regles.includes('aucune')) ? 'config-sommative-regles' : 'regles-sommative';
            }
            if (reponses.typePratique === 'specifications') return 'choix-modele-bundles';
            return 'grille-criteres'; // PAN-Standards (portfolio — seule approche depuis #443)
        }
    },

    // Les écrans « Comment calcules-tu la note finale ? », « Identifions ta méthode » et « Une dernière précision » sont
    // retirés (4 déc. 2026) : les questions du parcours du 29 nov. les remplacent (plus haut).

    'regles-sommative': {
        id: 'regles-sommative',
        // 1.320 : la question et ses deux réponses sont celles de la source (`evaluationAReussir`). L'identifiant du champ
        // et ses valeurs (`reglesSommatives` : 'double_verrou', 'aucune') restent ceux que l'assistant écrit et relit.
        get titre() { return _questionDeLaPratique('evaluationAReussir', 'sommative').question; },
        description: '',
        branche: 'sommative',
        ordre: 3,
        champs: [
            {
                id: 'reglesSommatives',
                type: 'checkbox-cards',
                required: true,
                get options() {
                    const parValeur = { non: 'aucune', oui: 'double_verrou' };
                    return _questionDeLaPratique('evaluationAReussir', 'sommative').choix.map(c => (
                        { value: parValeur[c.valeur], label: c.libelle, description: c.description, exclusive: c.valeur === 'non' }));
                }
            }
        ],
        // Bloc 9 (15 oct. 2026) : l'aiguillage de l'ex-étape « Tes seuils personnels », sa seule sortie sommative.
        suivant: (reponses) => {
            const regles = deduireTypePratique(reponses).regles || [];
            return (regles.length > 0 && !regles.includes('aucune')) ? 'config-sommative-regles' : 'copie-non-recevable';   // #1176
        },
        precedent: () => 'reglages-cumul'
    },

    // Bloc 9 des textes relus (15 oct. 2026, décision de Grégoire) : les étapes « Nombre
    // d'évaluations » et « Tes seuils personnels » sont retirées. Elles écrivaient
    // `nbEvaluationsPrevues` et `seuils` (va_bien, difficulte, grande_difficulte), qu'aucun écran
    // ne lit : seules `detecterDefis` et `interpreterNiveau` de la configurable les lisaient, et rien
    // ne les appelait (#551 ; les deux méthodes sont retirées depuis #1368, 1.305). Les valeurs déjà enregistrées restent : la réédition les conserve
    // (elles ne sont plus dans CHAMPS_EDITES_PAR_L_ASSISTANT).

    // ─────────────────────────────────────────────────────────────────────────
    // PHASE 2 : ENRICHISSEMENT DE LA CAPTURE
    // ─────────────────────────────────────────────────────────────────────────

    'config-sommative-regles': {
        id: 'config-sommative-regles',
        titre: 'Configuration des règles spéciales',
        description: 'Précise les détails de tes règles de notation.',
        branche: 'sommative',
        ordre: 6,
        champs: [],
        getChampsDynamiques: (reponses) => {
            const regles = reponses.reglesSommatives || [];
            const champs = [];

            if (regles.includes('double_verrou')) {
                champs.push({
                    id: 'infoVerrou',
                    type: 'info',
                    texte: 'Verrou : une évaluation doit être réussie pour que la note finale dépasse un plafond.'
                });
                // 1.320 : les trois intitulés viennent de la source ; AUCUNE VALEUR DE DÉPART (avant : 60 et 55). « Rien coder
                // en dur […] c'est l'utilisateur qui fait le choix des paramètres » (Grégoire, 31 déc. 2026, 13 h 07).
                const nom = _questionDeLaPratique('nomEvalVerrouillee'), seuil = _questionDeLaPratique('seuilVerrou'), plafond = _questionDeLaPratique('plafondVerrou');
                champs.push({ id: 'nomEvalVerrouillee', label: nom.question, help: nom.aide, type: 'text', required: true });
                champs.push({ id: 'seuilVerrou', label: seuil.question, type: 'number', min: seuil.min, max: seuil.max, required: true });
                champs.push({ id: 'plafondVerrou', label: plafond.question, type: 'number', min: plafond.min, max: plafond.max, required: true });
            }

            return champs;
        },
        suivant: () => 'copie-non-recevable',   // #1176
        precedent: () => 'regles-sommative'
    },

    // ─────────────────────────────────────────────────────────────────────────
    // BRANCHE SOMMATIVE
    // ─────────────────────────────────────────────────────────────────────────

    // #900 (lot N6, 23 sept. 2026) : l'étape « Configuration sommative » (« Afficher le rang
    // dans le groupe ? », « Afficher la moyenne du groupe ? ») est retirée. Ses deux réponses
    // (`afficherRang`, `afficherMoyenneGroupe`) n'étaient lues par aucun écran.

    // ─────────────────────────────────────────────────────────────────────────
    // BRANCHE PAN-STANDARDS
    // ─────────────────────────────────────────────────────────────────────────

    // Les écrans « Approche d'évaluation » (une carte unique, déjà cochée) et « Construction de la note » de l'assistant
    // sont retirés (4 déc. 2026) : la question 3 du cumul et l'écran des réglages les remplacent. L'approche reste écrite
    // d'office (`_poserFamilleDesReponses`) ; le minimum d'évaluations et les deux blocs se règlent dans la fiche, et une
    // pratique qui les porte les garde (`reponsesDepuisPratique` les relit, la création les réécrit tels quels).

    // ─────────────────────────────────────────────────────────────────────────
    // BRANCHE PAN-SPÉCIFICATIONS
    // ─────────────────────────────────────────────────────────────────────────

    'config-specifications': {
        id: 'config-specifications',
        titre: 'Configuration de base',
        description: 'Paramètre le seuil d\'acceptabilité et les jetons',
        branche: 'specifications',
        ordre: 4,
        champs: [
            {
                // 1.320 : la question et son aide viennent de la source ; aucune valeur de départ (avant : 100).
                id: 'seuilAcceptabilite',
                get label() { return _questionDeLaPratique('seuilAcceptabilite').question; },
                type: 'number',
                get min() { return _questionDeLaPratique('seuilAcceptabilite').min; },
                get max() { return _questionDeLaPratique('seuilAcceptabilite').max; },
                required: true,
                get help() { return _questionDeLaPratique('seuilAcceptabilite').aide; }
            },
            // #1193 (décision de Grégoire, 10 déc. 2026, 7 h 22) : une pratique NEUVE part des deux seuils de l'échelle
            // (`seuilsDeDepartSpecifications`), modifiables ici. Rouverte, elle montre les siens (`reponsesDepuisPratique`).
            {
                id: 'seuilReussiteSpe',
                get label() { return _questionDeLaPratique('seuilReussiteSpe').question; },
                type: 'number',
                min: 1,
                max: 100,
                // Proposé d'après l'échelle : gardé (Grégoire, 31 déc. 2026, 14 h 16 ; il ne change aucune note).
                get default() { return seuilsDeDepartSpecifications().reussite; },
                get help() { return _questionDeLaPratique('seuilReussiteSpe').aide + ' Il part du seuil de ton échelle.'; }
            },
            {
                id: 'seuilExcellenceSpe',
                get label() { return _questionDeLaPratique('seuilExcellenceSpe').question; },
                type: 'number',
                min: 1,
                max: 100,
                get default() { return seuilsDeDepartSpecifications().excellence; },
                get help() { return _questionDeLaPratique('seuilExcellenceSpe').aide + ' Il part du seuil de ton échelle.'; }
            },
            {
                id: 'utiliserJetons',
                label: 'Utiliser un système de jetons ?',
                type: 'toggle',
                default: false   // 1.320 : rien de coché d'avance (avant : oui) ; sans déclaration, pas de jetons
            }
        ],
        suivant: (reponses) => {
            if (reponses.utiliserJetons) return 'config-jetons';
            return 'choix-modele-bundles';
        },
        precedent: (reponses) => reponses.porteEntree === 'famille' ? 'choix-alternative' : 'verdict'
    },

    'config-jetons': {
        id: 'config-jetons',
        titre: 'Configuration des jetons',
        description: 'Paramètre le système de jetons',
        branche: 'specifications',
        ordre: 5,
        condition: (reponses) => reponses.utiliserJetons === true,
        champs: [
            {
                // 1.320 : aucun nombre d'avance (avant : 3 jetons de délai, 3 jours, 2 jetons de reprise). 0 : aucun.
                id: 'nbJetonsDelai',
                label: 'Nombre de jetons délai par étudiant',
                type: 'number',
                min: 0,
                max: 10,
                required: true
            },
            {
                id: 'dureeDelaiJours',
                label: 'Durée du délai accordé (jours)',
                type: 'number',
                min: 1,
                max: 14,
                // Demandée seulement s'il y a des jetons de délai.
                motifRefus: (element) => {
                    const delai = parseInt((document.getElementById(`${WIZARD_V2_ID_PREFIX}nbJetonsDelai`) || {}).value, 10);
                    return delai > 0 && !String(element ? element.value : '').trim() ? 'Remplis\u00a0: Durée du délai accordé (jours)' : null;
                }
            },
            {
                // #853 (13 sept. 2026) : réglage de la pratique ; non = comportement antérieur.
                id: 'delaiSurReprise',
                label: 'Permettre un délai sur une reprise ?',
                type: 'toggle',
                default: false
            },
            {
                // 0 : aucun. Vide : refusé, sauf pour une pratique qui offre déjà les reprises sans les compter (la démarche).
                id: 'nbJetonsReprise',
                label: 'Nombre de jetons reprise par étudiant',
                type: 'number',
                min: 0,
                max: 10,
                get help() {
                    const J = (_motsVueSimple() || {}).reprise;
                    return J && _repriseSansCompterDuBloc((_pratiqueEnModification() || {}).jetons) ? echapperHtml(J.repriseVide) : '';
                },
                motifRefus: (element) => (!String(element ? element.value : '').trim() && !_repriseSansCompterDuBloc((_pratiqueEnModification() || {}).jetons)
                    ? 'Remplis\u00a0: Nombre de jetons reprise par étudiant' : null)
            }
        ],
        suivant: () => 'choix-modele-bundles',
        precedent: () => 'config-specifications'
    },

    'choix-modele-bundles': {
        id: 'choix-modele-bundles',
        titre: 'Ensembles de productions',
        description: 'Choisis un modèle prédéfini ou personnalise',
        branche: 'specifications',
        ordre: 6,
        champs: [], // Champs dynamiques (modèles de forfaits prédéfinis)
        getChampsDynamiques: () => {
            return [
                {
                    id: 'modeleBundle',
                    type: 'radio-cards',
                    required: true,
                    // #687 — LES QUATRE LIBELLÉS VIENNENT DU MODULE PUR, PAS D'ICI.
                    // Ils s'appelaient « Modèle Sciences » / « Modèle Littérature »
                    // et invitaient « les disciplines scientifiques » ou
                    // « littéraires » à se reconnaître, alors que ce qui les
                    // distingue est le nombre de forfaits et la place laissée à la
                    // reprise. Le résumé d'attributs affiche les MÊMES libellés
                    // pour les pratiques déjà créées : une seule source, donc les
                    // deux écrans ne peuvent plus diverger.
                    options: (window.ConstructionAttributs
                        ? window.ConstructionAttributs.MODELES_FORFAITS
                        : []).map(function(m) {
                            return { value: m.value, label: m.label, description: m.description };
                        })
                }
            ];
        },
        suivant: () => 'copie-non-recevable',   // #1176
        precedent: (reponses) => {
            if (reponses.utiliserJetons) return 'config-jetons';
            return 'config-specifications';
        }
    },

    // ─────────────────────────────────────────────────────────────────────────
    // ÉTAPES FINALES (COMMUNES)
    // ─────────────────────────────────────────────────────────────────────────

    'echelle-performance': {
        id: 'echelle-performance',
        titre: 'Échelle de performance',
        description: 'Sélectionne l\'échelle à utiliser pour les évaluations',
        branche: 'finale',
        ordre: 7,
        condition: (reponses) => reponses.typePratique !== 'sommative',
        champs: [
            {
                id: 'echelleId',
                type: 'select-echelle',
                required: true,
                label: 'Échelle de performance',
                // #577 : choisir une échelle re-rend l'étape, pour que le bloc
                // des repères ci-dessous parle de CETTE échelle.
                rafraichir: true
            },
            {
                // #577 (28 août 2026, décision de Grégoire — A3, option A) : les
                // deux repères de maîtrise de l'échelle choisie se posent ICI,
                // au moment où l'utilisateur pense sa pratique, et restent
                // modifiables ensuite dans Conception → Échelles de performance.
                // Le bloc est CELUI de l'éditeur d'échelle (`blocReperesEchelle`),
                // pas une copie ; seul le handler diffère.
                //
                // ⚠ VOCABULAIRE : cette étape parle de « repères », jamais de
                // « seuils » — le mot est déjà pris par le dépistage (les seuils du
                // Labo), et deux notions sous un même mot seraient indémêlables.
                //
                // ⏳ RÉSERVE DE GRÉGOIRE (arbitrage A1) : « suffisant / maîtrisé »
                // est le vocabulaire de PAN-Standards. Une autre famille de
                // pratique — ou un autre utilisateur — pourra nommer ces deux
                // repères autrement. Les libellés viennent d'une source unique
                // (`REPERES_ECHELLE`, echelles.js) ; les rendre configurables par
                // famille est un chantier à part, pas une retouche ici.
                id: 'reperesEchelle',
                type: 'reperes-echelle'
            }
        ],
        suivant: () => 'grille-criteres',
        precedent: (reponses) => {
            if (reponses.typePratique === 'standards') return 'reglages-cumul';
            return 'choix-modele-bundles';
        }
    },

    'grille-criteres': {
        id: 'grille-criteres',
        titre: 'Grille de critères',
        description: 'Sélectionne la grille de critères pour l\'évaluation et le dépistage',
        branche: 'finale',
        ordre: 8,
        condition: (reponses) => reponses.typePratique !== 'sommative',
        champs: [
            {
                id: 'grilleId',
                type: 'select-grille',
                required: false,
                label: 'Grille de critères (optionnel)'
            },
            {
                id: 'infoGrille',
                type: 'info',
                texte: 'La grille peut également être configurée plus tard dans Conception › Grilles de critères.'
            }
        ],
        suivant: () => 'copie-non-recevable',   // #1176
        precedent: () => 'echelle-performance'
    },

    'recapitulatif': {
        id: 'recapitulatif',
        titre: 'Récapitulatif',
        description: 'Vérifie tes choix avant de créer la pratique',
        branche: 'finale',
        ordre: 9,
        champs: [], // Généré dynamiquement
        suivant: () => null, // Fin du wizard
        // #319 Lot 2 (a6) : infos-base précède désormais le récap. Cas modèle (a7) :
        // l'adoption d'un gabarit saute à la fin → le retour ramène au choix du modèle.
        precedent: (reponses) => reponses._modeleAdopte ? 'choix-modele'
            : (reponses._modeleParStandards ? 'config-cibles' : 'infos-base')
    }
};

// ============================================================================
// MODÈLES ADOPTABLES (#319 Lot 2 a7)
// ============================================================================

/**
 * Libellé court de la famille d'un modèle (badge de l'écran « Partir d'un modèle »).
 * Dérivé du type canonique via le SSOT TYPE_BADGES. Retourne '' si famille inconnue.
 * @param {Object} p - Modèle (gabarit prédéfini ou pratique de la bibliothèque)
 * @returns {string} - Code court ('SOM' / 'STD' / 'SPE') ou ''
 */
function libelleFamilleModele(p) {
    // 28 nov. 2026 : la famille déduite des réglages du modèle (registre, lecteur unique).
    const famille = (typeof familleDeduiteDeLaPratique === 'function') ? familleDeduiteDeLaPratique(p) : null;
    return (famille && TYPE_BADGES[famille.cle] && TYPE_BADGES[famille.cle].code) || '';
}

/**
 * Construit la liste d'options radio-cards de l'étape 'choix-modele' :
 * gabarits prédéfinis + pratiques de la bibliothèque (helper canonique
 * obtenirToutesLesPratiquesBibliothequeSync, déjà dédoublonné par id).
 *
 * Sécurité : genererRadioCards n'échappe que la `value`. Les noms/descriptions
 * peuvent venir de données utilisateur (pratiques de la bibliothèque) → on les
 * échappe ICI avant injection. Le badge famille provient d'un mapping contrôlé.
 * @returns {Array<{value, label, description}>}
 */
function obtenirOptionsModeles() {
    let modeles = [];
    if (typeof obtenirToutesLesPratiquesBibliothequeSync === 'function') {
        try { modeles = obtenirToutesLesPratiquesBibliothequeSync(true) || []; }
        catch (e) { modeles = []; }
    }
    const versOption = (m) => {
        const titre = echapperHtml(m.nom || 'Sans nom');
        const badge = libelleFamilleModele(m);
        const meta = [badge, m.discipline ? echapperHtml(m.discipline) : '']
            .filter(Boolean).join(' · ');
        return {
            value: m.id,
            // Le titre est échappé ; le badge famille est ajouté en HTML contrôlé.
            label: meta ? `${titre} <span class="wizard-v2-modele-famille">${meta}</span>` : titre,
            description: echapperHtml(m.description || '')
        };
    };
    const liste = modeles.filter(m => m && m.id);
    const options = liste.map(versOption);
    // Le « Modèle par standards » suit les modèles de l'application, avant les pratiques de la bibliothèque.
    if (window.EnsemblesCibles) {
        const apresLesModeles = liste.filter(m => m.estGabarit && m.dateAjoutBiblio === null).length;
        options.splice(apresLesModeles, 0, versOption(MODELE_PAR_STANDARDS));
    }
    return options;
}

/**
 * LE « MODÈLE PAR STANDARDS » (21 nov. 2026, décision de Grégoire de 21 h 33). Il n'est PAS dans
 * `MODELES_PRATIQUES_PREDEFINIS` et n'entre jamais dans la bibliothèque : il n'existe que dans cette liste. Ce n'est pas
 * un gabarit qu'on clone (il ne porte aucune cible : les cibles appartiennent au cours de l'enseignant·e), c'est une
 * ENTRÉE dans le chemin « Par standards » de l'assistant, réglages posés : l'échelle de départ, son niveau « sans
 * donnée », le double seuil éteint. ⛔ GARDE : aucune autre voie (bibliothèque, « Utiliser dans ce trimestre »,
 * « Dupliquer », vue simple, démo) ne le voit, donc aucune ne peut l'installer sans cibles ; ici, la création passe par
 * l'étape des cibles et par les refus d'`EnsemblesCibles` (`_motifRefusAvantCreation`).
 * L'identité est celle du modèle de la vue simple (provenance commune) ; elle ne commence pas par « STD- », l'ancien
 * sens. Mots PROPOSÉS : plans de travail/TEXTES-2026-11-21-modele-par-standards.md.
 */
const MODELE_PAR_STANDARDS = Object.freeze({
    id: 'par-standards',
    nom: 'Modèle par standards',
    description: 'Pour débuter avec une notation par standards : tu écris les cibles de ton cours',
    type: 'cibles',
    discipline: 'Général'
});

/** L'échelle de départ déjà rangée dans le trimestre (même nom, mêmes codes et valeurs), ou null : on ne la double pas. */
function _echelleDeDepartDejaLa() {
    const EC = window.EnsemblesCibles;
    const depart = EC.echelleDeDepart('');
    const forme = (e) => JSON.stringify((Array.isArray(e.niveaux) ? e.niveaux : []).map(n => [String(n && n.code), Number(n && n.valeurCalcul)]));
    return (db.getSync(cle('echellesTemplates'), []) || [])
        .find(e => e && e.id && e.nom === depart.nom && forme(e) === forme(depart)) || null;
}

/** Par le « Modèle par standards » : l'échelle posée est-elle refusée (absente, ou sans son niveau « sans donnée ») ? */
function _echelleDuModeleManque(r) {
    return window.EnsemblesCibles.motifsRefusEchelle(echelleDuWizard(r.echelleId), r.niveauSansDonnee).length > 0;
}

/**
 * Le « Modèle par standards » est choisi : rien n'est cloné, rien n'est écrit. Les réponses sont posées comme si
 * l'enseignant·e avait décrit une pratique par standards, et l'assistant ouvre l'étape des cibles.
 * @param {Object} r - wizardState.reponses (muté)
 */
function preparerModeleParStandards(r) {
    const EC = window.EnsemblesCibles;
    delete r._modeleAdopte;
    delete r._gabaritSource;
    r._modeleParStandards = true;
    r.typePratique = 'cibles';
    r.calcNoteFinale = 'cibles';
    if (_echelleDuModeleManque(r)) {
        const dejaLa = _echelleDeDepartDejaLa();
        if (!dejaLa && !wizardState.echelleDeDepart) wizardState.echelleDeDepart = EC.echelleDeDepart(genererIdUnique('ECH_'));
        r.echelleId = (dejaLa || wizardState.echelleDeDepart).id;
        r.niveauSansDonnee = EC.CODE_SANS_DONNEE_DEPART;
    }
    if (!r.nom) r.nom = MODELE_PAR_STANDARDS.nom;
}

/** Le « Modèle par standards » n'est plus le choix : ses réglages posés d'office repartent, les cibles écrites restent. */
function quitterModeleParStandards(r) {
    if (!r._modeleParStandards) return;
    delete r._modeleParStandards;
    if (wizardState.echelleDeDepart && r.echelleId === wizardState.echelleDeDepart.id) {
        wizardState.echelleDeDepart = null;
        delete r.echelleId;
        delete r.niveauSansDonnee;
    }
    if (r.nom === MODELE_PAR_STANDARDS.nom) delete r.nom;
}

/**
 * Prépare l'adoption d'un modèle au départ de l'étape 'choix-modele'.
 * Pose une COPIE PROFONDE figée du gabarit (_gabaritSource) que creerPratiqueV2
 * clonera tel quel — on court-circuite la reconstruction depuis les réponses, qui
 * est cassée pour les modèles (SPE : forfaits/typesTravaux perdus ; STD : echelleId
 * absente → création bloquée). Renseigne aussi les champs lus par le récapitulatif.
 * @param {Object} r - wizardState.reponses (muté)
 */
function preparerAdoptionModele(r) {
    if (r.modeleChoisi === MODELE_PAR_STANDARDS.id && window.EnsemblesCibles) {
        preparerModeleParStandards(r);
        return;
    }
    quitterModeleParStandards(r);
    let modeles = [];
    if (typeof obtenirToutesLesPratiquesBibliothequeSync === 'function') {
        try { modeles = obtenirToutesLesPratiquesBibliothequeSync(true) || []; }
        catch (e) { modeles = []; }
    }
    const gabarit = modeles.find(m => m && m.id === r.modeleChoisi);
    if (!gabarit) {
        // Id introuvable : retomber sur le parcours « décrire » plutôt que cloner du vide.
        reinitialiserAdoptionModele(r);
        return;
    }
    // Copie profonde : le clone final ne doit jamais aliaser le gabarit source.
    r._modeleAdopte = true;
    r._gabaritSource = JSON.parse(JSON.stringify(gabarit));
    // Champs d'affichage du récapitulatif (le diagnostic lit calcNoteFinale).
    const typeCanon = (typeof normaliserIdPratique === 'function' ? normaliserIdPratique(gabarit.type) : gabarit.type);
    const calcNoteFinaleMap = { 'sommative': 'moyenne', 'standards': 'niveaux', 'specifications': 'acceptable', 'denotation': 'jugement', 'cibles': 'cibles' };
    r.typePratique = typeCanon;
    r.calcNoteFinale = calcNoteFinaleMap[typeCanon] || 'moyenne';
    if (!r.nom) r.nom = gabarit.nom || '';
}

/**
 * Nettoie tout état d'adoption (retour arrière vers la porte « décrire », ou id de
 * modèle introuvable). Sans ça, recapitulatif.precedent ramènerait à tort vers
 * 'choix-modele' et creerPratiqueV2 clonerait un gabarit fantôme.
 * @param {Object} r - wizardState.reponses (muté)
 */
function reinitialiserAdoptionModele(r) {
    quitterModeleParStandards(r);
    delete r._modeleAdopte;
    delete r._gabaritSource;
    delete r.modeleChoisi;
}

// ============================================================================
// NAVIGATION
// ============================================================================

/**
 * Obtient l'étape suivante en fonction des réponses
 * @param {string} etapeActuelle - ID de l'étape actuelle
 * @param {Object} reponses - Réponses collectées
 * @returns {string|null} - ID de l'étape suivante ou null si fin
 */
function obtenirEtapeSuivante(etapeActuelle, reponses) {
    const etape = ETAPES_WIZARD[etapeActuelle];
    if (!etape || !etape.suivant) return null;

    const prochaine = etape.suivant(reponses);

    // Vérifier si l'étape suivante a une condition qui n'est pas remplie
    if (prochaine && ETAPES_WIZARD[prochaine]) {
        const etapeSuivante = ETAPES_WIZARD[prochaine];
        if (etapeSuivante.condition && !etapeSuivante.condition(reponses)) {
            // Sauter cette étape et passer à la suivante
            return obtenirEtapeSuivante(prochaine, reponses);
        }
    }

    return prochaine;
}

/**
 * Obtient l'étape précédente en fonction des réponses
 * @param {string} etapeActuelle - ID de l'étape actuelle
 * @param {Object} reponses - Réponses collectées
 * @returns {string|null} - ID de l'étape précédente ou null si début
 */
function obtenirEtapePrecedente(etapeActuelle, reponses) {
    const etape = ETAPES_WIZARD[etapeActuelle];
    if (!etape || !etape.precedent) return null;

    const precedente = etape.precedent(reponses);

    // Vérifier si l'étape précédente a une condition qui n'est pas remplie
    if (precedente && ETAPES_WIZARD[precedente]) {
        const etapePrecedente = ETAPES_WIZARD[precedente];
        if (etapePrecedente.condition && !etapePrecedente.condition(reponses)) {
            // Sauter cette étape et passer à la précédente
            return obtenirEtapePrecedente(precedente, reponses);
        }
    }

    return precedente;
}

/**
 * Passe à l'étape suivante
 */
function etapeSuivanteV2() {
    // Valider l'étape actuelle
    if (!validerEtape(wizardState.etapeActuelle)) {
        return;
    }

    // Sauvegarder les réponses
    sauvegarderReponsesEtape(wizardState.etapeActuelle);

    // Après « Choisir l'hybride » (point B) : sans reprise et sans sélection, la pratique serait cumulative. L'écran le
    // dit avec la phrase de la vue simple, et attend.
    if (wizardState.etapeActuelle === 'resultats-comptes' && _hybrideChoisieSeraitCumulative(wizardState.reponses)) {
        const M = _motsVueSimple();
        if (M && typeof notifications !== 'undefined') notifications.erreur(M.hybride.cumulative);
        return;
    }

    // Les réponses du parcours posent celles que la création lit, puis le type se déduit (un seul moteur). Le type
    // n'est redéduit qu'aux étapes qui peuvent le changer : ailleurs, celui que la pratique ouverte porte reste.
    _poserFamilleDesReponses(wizardState.reponses);
    if (ETAPES_QUI_DISENT_LE_TYPE.includes(wizardState.etapeActuelle)) _poserTypeDeduit(wizardState.reponses);

    // #319 Lot 2 (a7) — Adoption d'un modèle : au départ de 'choix-modele', préparer le
    // clonage (creerPratiqueV2 écrira le clone). Une autre porte nettoie tout état
    // d'adoption résiduel — l'utilisateur a pu revenir en arrière puis changer d'avis.
    if (wizardState.etapeActuelle === 'choix-modele') {
        preparerAdoptionModele(wizardState.reponses);
    } else if (wizardState.etapeActuelle === 'entree-pratique' && wizardState.reponses.porteEntree !== 'modele') {
        reinitialiserAdoptionModele(wizardState.reponses);
    }

    // Obtenir l'étape suivante
    const suivante = obtenirEtapeSuivante(wizardState.etapeActuelle, wizardState.reponses);

    if (suivante) {
        // Ajouter l'étape actuelle à l'historique
        wizardState.historique.push(wizardState.etapeActuelle);
        wizardState.etapeActuelle = suivante;
        afficherEtapeWizardV2(suivante);
    } else {
        // Fin du wizard - créer la pratique
    }
}

/**
 * Retourne à l'étape précédente
 */
function etapePrecedenteV2() {
    // Utiliser l'historique pour la navigation arrière
    if (wizardState.historique.length > 0) {
        const precedente = wizardState.historique.pop();
        wizardState.etapeActuelle = precedente;
        afficherEtapeWizardV2(precedente);
    }
}

/** Les étapes après lesquelles le type de la pratique peut avoir changé. */
const ETAPES_QUI_DISENT_LE_TYPE = ['choix-alternative', 'resultats-comptes', 'decision-objectif', 'verdict', 'reglages-cumul', 'regles-sommative'];

/** Le type et la variante, déduits des réponses par le moteur unique (`deduireTypePratique`). */
function _poserTypeDeduit(r) {
    const classification = deduireTypePratique(r);
    r.typePratique = classification.type;
    r.typeVariante = classification.variante;
}

/**
 * Après « Choisir l'hybride » : sans reprise et sans règle qui retient, la pratique décrite est cumulative (la règle de
 * déduction, dans les mots des deux réponses ; `sentinelle-assistant-pratique-2026-12-04` tient les deux lectures ensemble).
 */
function _hybrideChoisieSeraitCumulative(r) {
    return r.porteEntree === 'famille' && r.familleChoisie === 'hybride' && _motifDesReponses(r).length === 0;
}

/**
 * Re-rend l'étape courante après avoir sauvegardé ses champs (#319 Lot 3 a4).
 * Permet aux champs dynamiques dépendant d'une valeur saisie (garde-fou « >15
 * objectifs ») d'apparaître/disparaître en direct. Déclenché sur 'change' (après
 * blur) → aucun risque de perte de focus en cours de frappe.
 */
function wizardV2RafraichirEtapeCourante() {
    sauvegarderReponsesEtape(wizardState.etapeActuelle);
    afficherEtapeWizardV2(wizardState.etapeActuelle);
}

/**
 * Calcule le nombre total d'étapes pour le parcours actuel
 * @returns {number} - Nombre total d'étapes
 */
function calculerNbEtapes() {
    // #134 : dériver le total du graphe réel (obtenirEtapeSuivante) au lieu d'un compteur
    // manuel qui divergeait — il oubliait des étapes conditionnelles (config-sommative-regles,
    // config-sommative-regles…) → « étape 8 sur 7 » et dots désynchronisés. Le parcours
    // suit exactement les mêmes transitions et conditions que la navigation, donc le total
    // reste synchrone par construction selon les réponses actuelles.
    let count = 1; // point d'entrée du parcours (#319 Lot 2 : plus 'infos-base')
    let etape = wizardState.etapeInitiale || 'construction-note';
    let garde = 0;
    while (etape && garde++ < 50) {
        const suivante = obtenirEtapeSuivante(etape, wizardState.reponses);
        if (!suivante) break;
        count++;
        etape = suivante;
    }
    return count;
}

/**
 * Progression affichée (numéro courant + total), avec l'invariant total ≥ numéro.
 * #343-T4b : la projection de calculerNbEtapes (depuis etapeInitiale) peut être plus courte que le chemin réellement
 * parcouru (« Revenir aux questions » repart du verdict d'une modification) : le total affiché ne doit jamais être
 * inférieur au numéro de l'étape courante.
 * @returns {{numActuel: number, numTotal: number}}
 */
function calculerProgression() {
    const numActuel = calculerNumeroEtape();
    const numTotal = Math.max(calculerNbEtapes(), numActuel);
    return { numActuel, numTotal };
}

/**
 * Calcule le numéro de l'étape actuelle
 * @returns {number} - Numéro de l'étape (1-indexed)
 */
function calculerNumeroEtape() {
    return wizardState.historique.length + 1;
}

// ============================================================================
// AFFICHAGE
// ============================================================================

/**
 * Affiche une étape du wizard V2
 * @param {string} etapeId - ID de l'étape à afficher
 */
/** Bloc 3 (15 oct. 2026) : les étapes dont le titre porte une bulle. Les étapes d'identification
 * ont déjà une phrase d'explication sous leur titre ; elles n'en portent pas. */
const ETAPES_AVEC_INFOBULLE = ['regles-sommative', 'config-sommative-regles',
    'config-specifications', 'config-jetons', 'choix-modele-bundles', 'config-denotation', 'echelle-performance',
    'grille-criteres', 'recapitulatif'];

function afficherEtapeWizardV2(etapeId) {
    const etape = ETAPES_WIZARD[etapeId];
    if (!etape) {
        console.error('[WizardV2] Étape inconnue:', etapeId);
        return;
    }


    // Mettre à jour le titre et la description
    const titreEl = document.getElementById('wizard-v2-titre');
    if (titreEl) {
        titreEl.textContent = etape.titre;
        // Bloc 3 des textes relus (15 oct. 2026, #18) : une bulle par étape de configuration,
        // sur son titre (catalogue : `wizard-etape-<id>`, accompagnement-contenu-hover.js).
        if (ETAPES_AVEC_INFOBULLE.includes(etapeId)) titreEl.setAttribute('data-tooltip', 'wizard-etape-' + etapeId);
        else titreEl.removeAttribute('data-tooltip');
    }

    const descEl = document.getElementById('wizard-v2-description');
    if (descEl) descEl.textContent = etape.description || '';

    // L'écran des trois cartes de famille élargit la fenêtre ; les autres gardent sa largeur.
    const fenetre = document.querySelector('#modalWizardPratiqueV2 .modal-contenu');
    if (fenetre) fenetre.classList.toggle('wizard-v2--large', !!etape.large);

    // Mettre à jour la progression
    mettreAJourProgression();

    // Générer le contenu
    const contenu = genererContenuEtape(etape);

    const conteneurContenu = document.getElementById('wizard-v2-contenu');

    if (conteneurContenu) {
        conteneurContenu.innerHTML = contenu;
    } else {
        console.error('[WizardV2] Conteneur #wizard-v2-contenu non trouvé !');
    }

    // Restaurer les valeurs précédentes si elles existent
    restaurerValeursEtape(etapeId);

    // Mettre à jour les boutons
    mettreAJourBoutons();
}

/**
 * Génère le contenu HTML pour une étape
 * @param {Object} etape - Configuration de l'étape
 * @returns {string} - HTML du contenu
 */
function genererContenuEtape(etape) {

    if (etape.id === 'recapitulatif') {
        return genererRecapitulatif();
    }

    // Obtenir les champs (statiques ou dynamiques)
    let champs = etape.champs || [];

    if (etape.getChampsDynamiques) {
        champs = etape.getChampsDynamiques(wizardState.reponses);
    }

    let html = '<div class="wizard-v2-champs">';

    champs.forEach((champ, index) => {
        const champHtml = genererChamp(champ);
        html += champHtml;
    });

    html += '</div>';
    return html;
}

/**
 * Génère le HTML pour un champ
 * @param {Object} champ - Configuration du champ
 * @returns {string} - HTML du champ
 */
function genererChamp(champ) {
    switch (champ.type) {
        case 'text':
            return genererChampTexte(champ);
        case 'textarea':
            return genererChampTextarea(champ);
        case 'liste-cibles':
            return genererChampListeCibles(champ);
        case 'liste-cibles-standards':
            return genererChampListeCiblesStandards(champ);
        case 'select-cours':
            return genererSelectCours(champ);
        case 'echelle-cibles':
            return genererChampEchelleCibles(champ);
        case 'number':
            return genererChampNumber(champ);
        case 'toggle':
            return genererChampToggle(champ);
        case 'select':
            return genererChampSelect(champ);
        case 'radio-cards':
            return genererRadioCards(champ);
        case 'checkbox-cards':
            return genererCheckboxCards(champ);
        case 'select-echelle':
            return genererSelectEchelle(champ);
        case 'reperes-echelle':
            return genererReperesEchelle(champ);
        case 'select-grille':
            return genererSelectGrille(champ);
        case 'select-disciplines':
            return genererChampSelectDisciplines(champ);
        case 'row':
            return genererChampRow(champ);
        case 'info':
            return genererInfo(champ);
        case 'cartes-famille':
            return genererCartesFamille();
        case 'verdict':
            return genererVerdict();
        case 'sous-titre':
            return genererSousTitre(champ);
        default:
            console.warn('[WizardV2] Type de champ inconnu:', champ.type);
            return '';
    }
}

/**
 * Les trois cartes de famille de la vue simple (point B), leurs textes lus à la même source (`VueSimple.MOTS.familles`).
 * Chaque carte porte son bouton (« Choisir la cumulative », « Choisir l'hybride », « Choisir l'alternative »).
 * Sortie contrôlée : textes fixes de l'application, échappés ; aucune donnée de l'enseignant·e.
 */
function genererCartesFamille() {
    const M = _motsVueSimple();
    if (!M) return '';
    const F = M.familles;
    const cartes = F.cartes.map(carte => {
        const lignes = carte.lignes.map((ligne, i) =>
            `<dt>${echapperHtml(F.intitules[i])}</dt><dd>${echapperHtml(ligne)}</dd>`).join('');
        return `
            <section class="wizard-v2-famille" data-famille="${echapperHtml(carte.cle)}">
                <p class="wizard-v2-famille-etiquette">${echapperHtml(carte.etiquette)}</p>
                <h3 class="wizard-v2-famille-titre">${echapperHtml(carte.titre)}</h3>
                <p class="wizard-v2-famille-accroche">${echapperHtml(carte.accroche)}</p>
                <dl class="wizard-v2-famille-lignes">${lignes}</dl>
                <button type="button" class="btn btn-principal wizard-v2-famille-choisir" data-action="wizardV2ChoisirFamille" data-param="${echapperHtml(carte.cle)}">${echapperHtml(carte.lien)}</button>
            </section>`;
    }).join('');
    return `<div class="wizard-v2-familles">${cartes}</div>`;
}

/**
 * « Choisir la cumulative », « Choisir l'hybride », « Choisir l'alternative » (point B). La cumulative n'a rien à
 * choisir : sans reprise, tout compte. L'hybride passe par ses deux réglages (la reprise, la règle) ; l'alternative par
 * le choix de sa pratique. Rien n'est écrit avant « Créer la pratique ».
 */
function wizardV2ChoisirFamille(cleFamille) {
    if (wizardState.etapeActuelle !== 'choix-famille') return;
    if (['cumulative', 'hybride', 'alternative'].indexOf(cleFamille) < 0) return;
    const r = wizardState.reponses;
    r.familleChoisie = cleFamille;
    if (cleFamille === 'cumulative') { r.repriseOfferte = 'non'; r.resultatsQuiComptent = 'tous'; }
    _poserFamilleDesReponses(r);
    _poserTypeDeduit(r);
    const suivante = obtenirEtapeSuivante('choix-famille', r);
    if (!suivante) return;
    wizardState.historique.push('choix-famille');
    wizardState.etapeActuelle = suivante;
    afficherEtapeWizardV2(suivante);
}

/** Le verdict : ses phrases, la phrase de retour aux questions et, en modification, le bouton qui y ramène. */
function genererVerdict() {
    const verdict = _verdictDesReponses(wizardState.reponses);
    if (!verdict) return '';
    const phrases = verdict.phrases.map(p => `<p class="wizard-v2-verdict-phrase">${echapperHtml(p)}</p>`).join('');
    // En création, « ← Précédent » ramène aux questions. La modification s'ouvre sur le verdict : elle a son bouton.
    const revenir = (wizardState.modeEdition && wizardState.historique.length === 0)
        ? `<button type="button" class="btn btn-secondaire wizard-v2-verdict-revenir" data-action="wizardV2RevenirAuxQuestions">${echapperHtml(TEXTES_VERDICT.revenir)}</button>`
        : '';
    return `
        <div class="wizard-v2-verdict">
            ${phrases}
            <p class="wizard-v2-verdict-retour">${echapperHtml(TEXTES_VERDICT.retour)}</p>
            ${revenir}
        </div>`;
}

/** Du verdict d'une pratique qu'on modifie, retour à la question 1, réponses relues de la pratique (point G). N'écrit rien. */
function wizardV2RevenirAuxQuestions() {
    if (wizardState.etapeActuelle !== 'verdict') return;
    wizardState.historique.push('verdict');
    wizardState.etapeActuelle = 'construction-note';
    afficherEtapeWizardV2('construction-note');
}

/** Un intertitre de l'écran des réglages (le titre que la fiche donne au bloc). */
function genererSousTitre(champ) {
    return champ.texte ? `<div class="wizard-v2-champ"><p class="wizard-v2-question">${echapperHtml(champ.texte)}</p></div>` : '';
}

/** L'inscription des résultats est-elle figée ? Le verrou de la fiche et de l'écran simple (`aDesResultats`). */
function _inscriptionFigee() {
    const enregistree = _pratiqueEnModification();
    const VSD = window.VueSimpleDonnees;
    if (!enregistree || !VSD) return false;
    return VSD.aDesResultats(enregistree, db.getSync(cle('groupesCours'), []) || [], db.getSync(cle('evaluationsSauvegardees'), []) || []);
}

/** Les jetons de la pratique modifiée sont-ils réglés ailleurs que dans le bloc de la fiche (elle les verrouille alors) ? */
function _jetonsReglesAilleurs() {
    const enregistree = _pratiqueEnModification();
    const VSD = window.VueSimpleDonnees;
    return !!(enregistree && VSD && VSD.jetonsReglesAilleurs(enregistree));
}

/**
 * Les champs de l'écran des réglages d'une pratique qui cumule : ce qui n'a pas de sens ne paraît pas.
 *   - l'inscription des résultats (la question et ses deux réponses, mots de la fiche) ; figée, elle le dit ;
 *   - sous « Jetons de reprise », le nombre de jetons : seulement si une reprise est offerte ;
 *   - le « Nombre à retenir » : seulement si la règle retient des résultats.
 */
function _champsDesReglagesDuCumul(reponses) {
    const M = _motsVueSimple();
    const I = M ? M.inscription : { question: '', points: '', niveaux: '', figee: '' };
    const J = (M && M.reprise) || {}, R = (M && M.repriseCompte) || {};
    const figee = _inscriptionFigee();
    const champs = [{
        id: 'inscription', type: 'radio-cards', required: true, question: I.question,
        options: [
            { value: 'points', label: echapperHtml(I.points), description: '', disabled: figee },
            { value: 'niveaux', label: echapperHtml(I.niveaux), description: '', disabled: figee }
        ]
    }];
    if (figee) champs.push({ id: 'infoInscriptionFigee', type: 'info', texte: I.figee });
    if (reponses.repriseOfferte === 'oui') {
        champs.push({ id: 'titreJetonsReprise', type: 'sous-titre', texte: _titreJetonsDeRepriseDeLaFiche() });
        if (_jetonsReglesAilleurs()) {
            champs.push({ id: 'infoJetonsAilleurs', type: 'info', texte: _motDeLaFiche('#mat-jetons-regles-ailleurs') });
        } else {
            // 1.320 : aucun nombre d'avance (avant : 1). Vide : des reprises offertes sans les compter, comme dans la démarche.
            champs.push({ id: 'nombreJetons', label: echapperHtml(J.parEtudiant), help: echapperHtml(J.repriseVide), type: 'number', min: 1, max: 20 });
            champs.push({ id: 'repriseCompte', type: 'radio-cards', required: true, question: R.question, options: ['meilleur', 'reprise'].map((c) => ({ value: c, label: echapperHtml(R[c]), description: '' })) });
        }
    }
    if (reponses.resultatsQuiComptent === 'recents' || reponses.resultatsQuiComptent === 'meilleurs') {
        champs.push({ id: 'nbArtefactsRetenus', label: _motDeLaFiche('label[for="mat-selection-nombre"]'), type: 'number', min: 1, max: 20, required: true });   // 1.320 : aucun nombre d'avance (avant : 7)
    }
    return champs.concat(_champsDesJetonsDeDelai());
}

/**
 * Les jetons de délai (1.320), avec les mots de la démarche (`VueSimple.MOTS.reprise`) : un nombre par étudiant·e, vide pour
 * ne pas en offrir, et la durée d'un délai, demandée seulement s'il y en a. Rien quand la pratique règle ses jetons ailleurs.
 */
function _champsDesJetonsDeDelai() {   // (le refus : `_refusDuDelai`, plus bas)
    const J = (_motsVueSimple() || {}).reprise;
    if (!J || _jetonsReglesAilleurs()) return [];
    const valeur = (id) => String((document.getElementById(`${WIZARD_V2_ID_PREFIX}${id}`) || {}).value || '').trim();
    return [
        { id: 'titreJetonsDelai', type: 'sous-titre', texte: J.delaiTitre },
        { id: 'infoJetonsDelai', type: 'info', texte: echapperHtml(J.delaiAide) },
        { id: 'jetonsDelaiNombre', label: echapperHtml(J.parEtudiant), help: echapperHtml(J.delaiVide), type: 'number', min: 0, max: 20,
            motifRefus: () => _refusDuDelai(valeur, 'nombreDeJetons') },
        { id: 'jetonsDelaiDuree', label: echapperHtml(J.duree), type: 'number', min: 1, max: 60,
            motifRefus: () => _refusDuDelai(valeur, 'dureeDuDelai') }
    ];
}

/** Le refus de la démarche (`VueSimpleDonnees.refusDesJetons`) pour les deux champs du délai, dit avec ses mots. */
function _refusDuDelai(valeur, lequel) {
    const VSD = window.VueSimpleDonnees, M = _motsVueSimple();
    const refus = VSD ? VSD.refusDesJetons({ delai: valeur('jetonsDelaiNombre'), duree: valeur('jetonsDelaiDuree'), reprise: false }) : null;
    const mot = M && M.refus && M.refus[lequel];
    return refus && refus.refus === lequel && mot ? mot() : null;
}

// Préfixe unique pour éviter conflits avec ancien wizard
const WIZARD_V2_ID_PREFIX = 'wizardv2-';

/**
 * Génère un champ texte
 */
function genererChampTexte(champ) {
    const required = champ.required ? 'required' : '';
    return `
        <div class="wizard-v2-champ">
            <label for="${WIZARD_V2_ID_PREFIX}${champ.id}">${champ.label}${champ.required ? ' *' : ''}</label>
            <input type="text"
                   id="${WIZARD_V2_ID_PREFIX}${champ.id}"
                   name="${champ.id}"
                   placeholder="${champ.placeholder || ''}"
                   ${required}>
        </div>
    `;
}

/**
 * 🆕 Beta 95.4 : Génère une rangée de champs côte à côte (2 colonnes)
 */
function genererChampRow(champ) {
    const champsHTML = champ.champs.map(sousChamp => {
        const required = sousChamp.required ? 'required' : '';
        return `
            <div class="wizard-v2-champ" style="flex: 1;">
                <label for="${WIZARD_V2_ID_PREFIX}${sousChamp.id}">${sousChamp.label}${sousChamp.required ? ' *' : ''}</label>
                <input type="text"
                       id="${WIZARD_V2_ID_PREFIX}${sousChamp.id}"
                       name="${sousChamp.id}"
                       placeholder="${sousChamp.placeholder || ''}"
                       ${required}>
            </div>
        `;
    }).join('');

    return `
        <div style="display: flex; gap: 15px;">
            ${champsHTML}
        </div>
    `;
}

/**
 * Génère un champ textarea
 */
function genererChampTextarea(champ) {
    return `
        <div class="wizard-v2-champ">
            <label for="${WIZARD_V2_ID_PREFIX}${champ.id}">${champ.label}</label>
            <textarea id="${WIZARD_V2_ID_PREFIX}${champ.id}"
                      name="${champ.id}"
                      placeholder="${champ.placeholder || ''}"
                      rows="3"></textarea>
        </div>
    `;
}

/**
 * #717 — Liste des cibles de la dénotation : le composant commun `EditeurCibles`
 * (une ligne par cible, chacune porte son id). Les valeurs sont posées par
 * `restaurerValeursEtape`.
 */
function genererChampListeCibles(champ) {
    return `
        <div class="wizard-v2-champ">
            <label id="${WIZARD_V2_ID_PREFIX}${champ.id}-label">${champ.label}${champ.required ? ' *' : ''}</label>
            <div id="${WIZARD_V2_ID_PREFIX}${champ.id}" role="group" aria-labelledby="${WIZARD_V2_ID_PREFIX}${champ.id}-label">${window.EditeurCibles.rendre([])}</div>
        </div>
    `;
}

/* ─── Lot 1 de la pratique « Par standards » (21 nov. 2026) : les cibles, le cours, l'échelle ─── */

/**
 * Les cibles du cours, dans le mode « Par standards » du composant commun (`EditeurCibles`) : une ligne par cible,
 * avec son étiquette, son énoncé, ses critères, son poids et la case « terminale ». Les valeurs sont posées au rendu.
 */
function genererChampListeCiblesStandards(champ) {
    const cibles = wizardState.reponses[champ.id] || [];
    return `
        <div class="wizard-v2-champ">
            <label id="${WIZARD_V2_ID_PREFIX}${champ.id}-label">${champ.label}</label>
            <div id="${WIZARD_V2_ID_PREFIX}${champ.id}" role="group" aria-labelledby="${WIZARD_V2_ID_PREFIX}${champ.id}-label">${window.EditeurCibles.rendreStandards(cibles)}</div>
        </div>
    `;
}

/** Le cours du groupe-cours actif, ou '' : le cours proposé d'office aux cibles (C8 : l'ensemble est rattaché au cours). */
function coursDuGroupeActif() {
    try {
        const actif = db.getSync('groupeCoursActif', null);
        const groupes = db.getSync(cle('groupesCours'), []) || [];
        const gc = (actif && actif.id && Array.isArray(groupes)) ? groupes.find(g => g && g.id === actif.id) : null;
        return (gc && gc.coursId) || '';
    } catch (e) {
        return '';
    }
}

/**
 * Le cours auquel l'ensemble de cibles est rattaché (C7, C8). Les cours de la bibliothèque (`cours`, clé globale), hors
 * démo quand on n'y est pas (même filtre que l'assemblage d'un groupe-cours). D'office : le cours du groupe-cours actif.
 * Facultatif : un·e enseignant·e sans cours encore créé peut dire ses cibles.
 */
function genererSelectCours(champ) {
    const enDemo = typeof estEnModeDemo === 'function' && estEnModeDemo();
    const cours = (db.getSync('cours', []) || []).filter(c => c && c.id && (enDemo || !c.isDemo));
    const choisi = wizardState.reponses[champ.id] !== undefined ? wizardState.reponses[champ.id] : coursDuGroupeActif();
    const options = cours.map(c => {
        const libelle = (window.EnsemblesCibles && window.EnsemblesCibles.libelleDuCours(c.id)) || c.id;
        return `<option value="${echapperHtml(c.id)}"${c.id === choisi ? ' selected' : ''}>${echapperHtml(libelle)}</option>`;
    }).join('');
    return `
        <div class="wizard-v2-champ">
            <label for="${WIZARD_V2_ID_PREFIX}${champ.id}">${champ.label}</label>
            <select id="${WIZARD_V2_ID_PREFIX}${champ.id}" name="${champ.id}">
                <option value="">— Aucun cours pour l'instant —</option>
                ${options}
            </select>
            <small class="wizard-v2-help">Les cibles appartiennent au cours : deux groupes d'un même cours ont les mêmes.</small>
        </div>
    `;
}

/** Les échelles offertes à une pratique par standards : celles de la bibliothèque, plus l'échelle de départ proposée. */
function echellesDuWizardCibles() {
    const idsOfferts = new Set(window.obtenirEchellesOffertesAdoption().map(e => e.id));
    const idChoisi = wizardState.reponses.echelleId;
    const echelles = (db.getSync(cle('echellesTemplates'), []) || [])
        .filter(e => e && (idsOfferts.has(e.id) || (idChoisi && e.id === idChoisi)));
    return wizardState.echelleDeDepart ? echelles.concat([wizardState.echelleDeDepart]) : echelles;
}

/** Une échelle par son id : en base, ou l'échelle de départ proposée et pas encore écrite. */
function echelleDuWizard(echelleId) {
    if (!echelleId) return null;
    if (wizardState.echelleDeDepart && wizardState.echelleDeDepart.id === echelleId) return wizardState.echelleDeDepart;
    return (db.getSync(cle('echellesTemplates'), []) || []).find(e => e && e.id === echelleId) || null;
}

/** Ce que l'écran de l'échelle montre : l'échelle et le niveau « sans donnée » choisis. */
function _lireChoixEchelleCibles() {
    const echelle = document.getElementById(`${WIZARD_V2_ID_PREFIX}echelleCibles-echelle`);
    const niveau = document.getElementById(`${WIZARD_V2_ID_PREFIX}echelleCibles-sansDonnee`);
    return { echelleId: echelle ? echelle.value : '', niveauSansDonnee: niveau ? niveau.value : '' };
}

/**
 * L'échelle des niveaux et le niveau « sans donnée » (E1, E2, E6) : le choix de l'échelle (celles de la bibliothèque,
 * ou l'échelle de départ que l'assistant propose), puis, parmi ses niveaux qui valent 0 %, celui qui veut dire
 * « sans donnée ». Aucun niveau n'est choisi d'office pour une échelle existante : c'est l'enseignant·e qui désigne.
 * Choisir une échelle re-rend l'étape, pour que la liste des niveaux parle de CETTE échelle.
 */
function genererChampEchelleCibles(champ) {
    const echelles = echellesDuWizardCibles();
    const idChoisi = wizardState.reponses.echelleId || '';
    const options = echelles.map(e => {
        const n = Array.isArray(e.niveaux) ? e.niveaux.length : 0;
        return `<option value="${echapperHtml(e.id)}"${e.id === idChoisi ? ' selected' : ''}>${echapperHtml(e.nom || 'Sans nom')} (${n} niveaux)</option>`;
    }).join('');
    const proposer = wizardState.echelleDeDepart ? '' : `
            <div class="wizard-v2-echelle-depart">
                <button type="button" class="btn btn-secondaire btn-mini" data-action="wizardV2ProposerEchelleDepart">Proposer l'échelle de départ (5 niveaux)</button>
                <small class="wizard-v2-help">Cinq niveaux, de 0 à 4, qui valent 0, 25, 50, 75 et 100\u00a0%. Elle n'est enregistrée qu'avec la pratique.</small>
            </div>`;

    const echelle = echelles.find(e => e.id === idChoisi) || null;
    let blocNiveau = '';
    if (echelle) {
        const possibles = window.EnsemblesCibles.niveauxSansDonneePossibles(echelle);
        const apercu = (Array.isArray(echelle.niveaux) ? echelle.niveaux : []).map(n => {
            const v = (n && n.valeurCalcul !== null && n.valeurCalcul !== undefined && n.valeurCalcul !== '') ? formaterPourcentage(n.valeurCalcul) : '—';
            return `<li><span class="wizard-v2-niveau-code">${echapperHtml(n.code)}</span> ${echapperHtml(n.nom || '')} <span class="wizard-v2-niveau-valeur">${echapperHtml(v)}</span></li>`;
        }).join('');
        if (possibles.length === 0) {
            blocNiveau = genererInfo({ variante: 'attention', texte: echapperHtml(window.EnsemblesCibles.MOTIFS.ECHELLE_SANS_ZERO) });
        } else {
            const codeChoisi = String(wizardState.reponses.niveauSansDonnee == null ? '' : wizardState.reponses.niveauSansDonnee);
            const optionsNiveau = possibles.map(n => `<option value="${echapperHtml(n.code)}"${String(n.code) === codeChoisi ? ' selected' : ''}>${echapperHtml(n.code)} – ${echapperHtml(n.nom || '')}</option>`).join('');
            blocNiveau = `
                <div class="wizard-v2-champ">
                    <label for="${WIZARD_V2_ID_PREFIX}echelleCibles-sansDonnee">Niveau « sans donnée »</label>
                    <select id="${WIZARD_V2_ID_PREFIX}echelleCibles-sansDonnee">
                        <option value="">— Désigner le niveau —</option>
                        ${optionsNiveau}
                    </select>
                    <small class="wizard-v2-help">Seuls les niveaux qui valent 0\u00a0% peuvent dire « sans donnée ».</small>
                </div>`;
        }
        blocNiveau += `<ul class="wizard-v2-niveaux-apercu" aria-label="Niveaux de l'échelle">${apercu}</ul>`;
    }

    return `
        <div class="wizard-v2-champ" id="${WIZARD_V2_ID_PREFIX}${champ.id}">
            <label for="${WIZARD_V2_ID_PREFIX}echelleCibles-echelle">${champ.label}</label>
            <select id="${WIZARD_V2_ID_PREFIX}echelleCibles-echelle" data-on-change="wizardV2RafraichirEtapeCourante">
                <option value="">-- Sélectionner une échelle --</option>
                ${options}
            </select>
            ${proposer}
        </div>
        ${blocNiveau}
    `;
}

/**
 * « Proposer l'échelle de départ » : l'assistant la garde en attente (rien n'est écrit) et la choisit, avec son niveau
 * « sans donnée ». Elle entre en base avec la pratique, et seulement si la pratique la retient (`finaliserCreationPratique`).
 */
function wizardV2ProposerEchelleDepart() {
    sauvegarderReponsesEtape(wizardState.etapeActuelle);
    const echelle = window.EnsemblesCibles.echelleDeDepart(genererIdUnique('ECH_'));
    wizardState.echelleDeDepart = echelle;
    wizardState.reponses.echelleId = echelle.id;
    wizardState.reponses.niveauSansDonnee = window.EnsemblesCibles.CODE_SANS_DONNEE_DEPART;
    afficherEtapeWizardV2(wizardState.etapeActuelle);
}

/**
 * Génère un champ number
 */
function genererChampNumber(champ) {
    const step = champ.step || 1;
    // onChange optionnel : re-render live de l'étape (ex. garde-fou a4 sur nbObjectifs).
    const onChange = champ.onChange ? `data-on-change="${champ.onChange}"` : '';
    return `
        <div class="wizard-v2-champ">
            <label for="${WIZARD_V2_ID_PREFIX}${champ.id}">${champ.label}${champ.required ? ' *' : ''}</label>
            <input type="number"
                   id="${WIZARD_V2_ID_PREFIX}${champ.id}"
                   name="${champ.id}"
                   min="${champ.min || 0}"
                   max="${champ.max || 100}"
                   step="${step}"
                   value="${champ.default || ''}"
                   ${onChange}>
            ${champ.help ? `<small class="wizard-v2-help">${champ.help}</small>` : ''}
        </div>
    `;
}

/**
 * Génère un champ toggle
 */
function genererChampToggle(champ) {
    const checked = champ.default ? 'checked' : '';
    return `
        <div class="wizard-v2-champ wizard-v2-toggle">
            <label class="toggle-label">
                <input type="checkbox"
                       id="${WIZARD_V2_ID_PREFIX}${champ.id}"
                       name="${champ.id}"
                       ${checked}>
                <span class="toggle-slider"></span>
                <span class="toggle-text">${champ.label}</span>
            </label>
        </div>
    `;
}

/**
 * Génère un champ select
 */
function genererChampSelect(champ) {
    let options = champ.options.map(opt => {
        const selected = opt.value === champ.default ? 'selected' : '';
        return `<option value="${echapperHtml(opt.value)}" ${selected}>${opt.label}</option>`;
    }).join('');

    return `
        <div class="wizard-v2-champ">
            <label for="${WIZARD_V2_ID_PREFIX}${champ.id}">${champ.label}</label>
            <select id="${WIZARD_V2_ID_PREFIX}${champ.id}" name="${champ.id}">
                ${options}
            </select>
        </div>
    `;
}

/**
 * Génère un champ select pour les disciplines (dropdown complet)
 * 🆕 Beta 95.4 : Utilise le même dropdown que le profil enseignant
 */
function genererChampSelectDisciplines(champ) {
    return `
        <div class="wizard-v2-champ">
            <label for="${WIZARD_V2_ID_PREFIX}${champ.id}">${champ.label}${champ.required ? ' *' : ''}</label>
            <select id="${WIZARD_V2_ID_PREFIX}${champ.id}" name="${champ.id}" class="controle-form" ${champ.required ? 'required' : ''}>
                <option value="">— Sélectionner —</option>
                <optgroup label="Sciences de la santé et techniques (100)">
                    <option value="101 Biologie">101 Biologie</option>
                    <option value="109 Éducation physique">109 Éducation physique</option>
                    <option value="180 Soins infirmiers">180 Soins infirmiers</option>
                </optgroup>
                <optgroup label="Sciences et techniques (200)">
                    <option value="201 Mathématique">201 Mathématique</option>
                    <option value="202 Chimie">202 Chimie</option>
                    <option value="203 Physique">203 Physique</option>
                </optgroup>
                <optgroup label="Sciences humaines (300)">
                    <option value="300 Sciences humaines">300 Sciences humaines</option>
                    <option value="305 Économique">305 Économique</option>
                    <option value="320 Géographie">320 Géographie</option>
                    <option value="330 Histoire">330 Histoire</option>
                    <option value="332 Civilisations anciennes">332 Civilisations anciennes</option>
                    <option value="340 Philosophie">340 Philosophie</option>
                    <option value="345 Humanities">345 Humanities</option>
                    <option value="350 Psychologie">350 Psychologie</option>
                    <option value="360 Science politique">360 Science politique</option>
                    <option value="370 Intervention sociale">370 Intervention sociale</option>
                    <option value="381 Anthropologie">381 Anthropologie</option>
                    <option value="383 Études religieuses">383 Études religieuses</option>
                    <option value="385 Sociologie">385 Sociologie</option>
                    <option value="387 Sexologie">387 Sexologie</option>
                </optgroup>
                <optgroup label="Administration (400)">
                    <option value="401 Gestion et administration">401 Gestion et administration</option>
                    <option value="410 Techniques de comptabilité et de gestion">410 Techniques de comptabilité et de gestion</option>
                    <option value="412 Techniques de bureautique">412 Techniques de bureautique</option>
                    <option value="420 Informatique">420 Informatique</option>
                </optgroup>
                <optgroup label="Arts (500)">
                    <option value="502 Danse">502 Danse</option>
                    <option value="504 Art et esthétique">504 Art et esthétique</option>
                    <option value="506 Cinéma">506 Cinéma</option>
                    <option value="510 Arts plastiques">510 Arts plastiques</option>
                    <option value="520 Histoire de l'art">520 Histoire de l'art</option>
                    <option value="530 Musique">530 Musique</option>
                    <option value="550 Esthétique industrielle">550 Esthétique industrielle</option>
                    <option value="551 Arts et technologies">551 Arts et technologies</option>
                    <option value="560 Théâtre">560 Théâtre</option>
                    <option value="570 Design">570 Design</option>
                    <option value="581 Création littéraire">581 Création littéraire</option>
                    <option value="582 Techniques professionnelles de musique et de chanson">582 Techniques professionnelles de musique et de chanson</option>
                    <option value="589 Communication">589 Communication</option>
                </optgroup>
                <optgroup label="Langues et littérature (600)">
                    <option value="601 Français (langue et littérature)">601 Français (langue et littérature)</option>
                    <option value="602 Anglais (langue seconde)">602 Anglais (langue seconde)</option>
                    <option value="603 Anglais (langue et littérature)">603 Anglais (langue et littérature)</option>
                    <option value="604 Français (langue seconde)">604 Français (langue seconde)</option>
                    <option value="607 Espagnol">607 Espagnol</option>
                    <option value="608 Italien">608 Italien</option>
                    <option value="609 Allemand">609 Allemand</option>
                    <option value="610 Langues autochtones">610 Langues autochtones</option>
                    <option value="613 Mandarin">613 Mandarin</option>
                    <option value="615 Russe">615 Russe</option>
                    <option value="618 Hébreu">618 Hébreu</option>
                    <option value="619 Multilingue">619 Multilingue</option>
                </optgroup>
            </select>
        </div>
    `;
}

/**
 * Génère des cartes radio
 */
function genererRadioCards(champ) {
    let cards = champ.options.map(opt => {
        const disabled = opt.disabled ? 'disabled' : '';
        const disabledClass = opt.disabled ? 'wizard-v2-card-disabled' : '';
        // #443 : `champ.default` pré-coche une carte. Le collecteur lit
        // `input:checked` dans le DOM, donc une carte cochée d'avance suffit à
        // satisfaire `required` — pas besoin de semer la réponse à côté.
        // Utilisé par « Approche d'évaluation », devenue une étape à carte
        // unique : sans ça, l'utilisateur devrait cliquer une option qui n'a
        // pas d'alternative.
        const checked = (champ.default !== undefined && opt.value === champ.default) ? 'checked' : '';
        return `
            <label class="wizard-v2-radio-card ${disabledClass}">
                <input type="radio"
                       name="${champ.id}"
                       value="${echapperHtml(opt.value)}"
                       ${checked}
                       ${disabled}>
                <div class="wizard-v2-card-content">
                    <div class="wizard-v2-card-title">${opt.label}</div>
                    <div class="wizard-v2-card-description">${opt.description}</div>
                </div>
            </label>
        `;
    }).join('');

    // Énoncé optionnel (champ.question) : un radio-cards comportemental porte sa
    // propre question (l'étape peut en empiler plusieurs). Absent → markup inchangé.
    const idQ = WIZARD_V2_ID_PREFIX + champ.id + '-q';
    const enonce = champ.question
        ? `<p class="wizard-v2-question" id="${idQ}">${echapperHtml(champ.question)}</p>`
        : '';
    const a11y = champ.question ? ` role="radiogroup" aria-labelledby="${idQ}"` : '';

    return `
        <div class="wizard-v2-champ">
            ${enonce}
            <div class="wizard-v2-radio-cards"${a11y}>
                ${cards}
            </div>
        </div>
    `;
}

/**
 * Génère des cartes checkbox (multi-sélection)
 */
function genererCheckboxCards(champ) {
    let cards = champ.options.map(opt => {
        const exclusiveAttr = opt.exclusive ? 'data-exclusive="true"' : '';
        return `
            <label class="wizard-v2-radio-card wizard-v2-checkbox-card">
                <input type="checkbox"
                       name="${champ.id}"
                       value="${echapperHtml(opt.value)}"
                       ${exclusiveAttr}
                       data-action="wizardV2GererExclusionCheckbox">
                <div class="wizard-v2-card-content">
                    <div class="wizard-v2-card-title">${opt.label}</div>
                    <div class="wizard-v2-card-description">${opt.description}</div>
                </div>
            </label>
        `;
    }).join('');

    return `
        <div class="wizard-v2-champ">
            <div class="wizard-v2-radio-cards wizard-v2-checkbox-cards">
                ${cards}
            </div>
        </div>
    `;
}

/**
 * Génère un sélecteur d'échelle
 */
function genererSelectEchelle(champ) {
    // #910 — La liste offre les échelles de la bibliothèque, par le prédicat de la
    // question d'adoption (`obtenirEchellesOffertesAdoption`, pratiques-bibliotheque.js,
    // chargé avant ce fichier) : pas de filtre de plus écrit à la main.
    // ⚠ L'échelle DÉJÀ CHOISIE reste offerte même retirée de la bibliothèque. Sans
    // elle, `restaurerValeursEtape` ne trouve plus son <option>, le select retombe
    // sur « -- » et la pratique rouverte perd son échelle en silence à l'enregistrement.
    const idsOfferts = new Set(window.obtenirEchellesOffertesAdoption().map(e => e.id));
    const idChoisi = wizardState.reponses[champ.id];
    const echelles = (db.getSync(cle('echellesTemplates'), []) || [])
        .filter(e => e && (idsOfferts.has(e.id) || (idChoisi && e.id === idChoisi)));

    // Le vide se juge APRÈS le filtre : une bibliothèque où tout est retiré dit
    // le message, pas une liste vide.
    if (echelles.length === 0) {
        return `
            <div class="wizard-v2-champ">
                <label>${champ.label}</label>
                <div class="wizard-v2-alerte">
                    Aucune échelle de performance n'a été créée.
                    Tu pourras en créer une dans Conception › Échelles de performance.
                </div>
            </div>
        `;
    }

    let options = echelles.map(e => {
        const niveaux = e.niveaux ? e.niveaux.length : 0;
        return `<option value="${echapperHtml(e.id)}">${echapperHtml(e.nom || 'Sans nom')} (${niveaux} niveaux)</option>`;
    }).join('');

    // #577 : `rafraichir` re-rend l'étape au choix d'une échelle (même
    // mécanique que le garde-fou a4 : 'change', donc après blur).
    const onChange = champ.rafraichir ? ' data-on-change="wizardV2RafraichirEtapeCourante"' : '';

    return `
        <div class="wizard-v2-champ">
            <label for="${WIZARD_V2_ID_PREFIX}${champ.id}">${champ.label}</label>
            <select id="${WIZARD_V2_ID_PREFIX}${champ.id}" name="${champ.id}"${onChange}>
                <option value="">-- Sélectionner une échelle --</option>
                ${options}
            </select>
        </div>
    `;
}

/**
 * #577 — Le bloc « Repères de maîtrise » de l'échelle CHOISIE, dans l'assistant.
 *
 * Trois états, et chacun se dit :
 *   · aucune échelle choisie → rien (le bloc désigne des niveaux d'une échelle) ;
 *   · l'ordre des plages de l'échelle n'est pas lisible → on renvoie à l'éditeur,
 *     où chaque niveau reçoit un code et une borne « Min » ;
 *   · sinon le bloc lui-même, précédé d'un avertissement si un repère manque —
 *     l'utilisateur peut avancer sans, mais il sait ce que ça coûte.
 *
 * L'écriture passe par `ecrireRepereEchelle` (echelles.js), la même transaction
 * que l'éditeur : mêmes refus, même règle du vide. L'aperçu est le même
 * producteur (`apercuNiveauxEchelleHtml`) : la zone de chaque niveau se lit
 * dès que les deux repères sont posés.
 */
function genererReperesEchelle(champ) {
    const echelleId = wizardState.reponses.echelleId;
    if (!echelleId) return '';

    const echelles = db.getSync(cle('echellesTemplates'), []) || [];
    const echelle = echelles.find(e => e && e.id === echelleId);
    if (!echelle) return '';

    const renvoi = 'Conception › Échelles de performance';
    if (typeof window.blocReperesEchelle !== 'function') {
        return genererInfo({ texte: `Les seuils de réussite et de maîtrise de cette échelle se posent dans ${renvoi}.` });
    }

    const bloc = window.blocReperesEchelle(echelle, { handler: 'wizardV2ModifierRepereEchelle' });
    if (!bloc) {
        return genererInfo({
            variante: 'attention',
            texte: `L'ordre des niveaux de cette échelle n'est pas lisible : ses seuils de réussite et de maîtrise se posent dans ${renvoi}, une fois chaque niveau doté d'un code et d'une borne « Min ».`
        });
    }

    const manque = !echelle.seuilSuffisance || !echelle.seuilMaitrise;
    const avertissement = manque
        ? genererInfo({
            variante: 'attention',
            texte: 'Sans ces deux seuils, la rétroaction remise à l\'étudiant·e ne peut ni nommer ses priorités ni dire ce qui est acquis. Tu peux les poser ici, ou plus tard dans ' + renvoi + '.'
        })
        : '';
    const apercu = (typeof window.apercuNiveauxEchelleHtml === 'function')
        ? `<div style="display: flex; gap: 10px; flex-wrap: wrap; margin-top: 12px;">${window.apercuNiveauxEchelleHtml(echelle)}</div>`
        : '';

    return `
        ${avertissement}
        <div class="wizard-v2-champ" id="${WIZARD_V2_ID_PREFIX}${champ.id}-bloc">
            ${bloc}
            ${apercu}
        </div>
    `;
}

/**
 * #577 — Un repère posé depuis l'assistant : écrit sur l'échelle, puis l'étape
 * est re-rendue pour que la liste et l'aperçu disent l'état enregistré. Un
 * refus se voit sur le champ, sans rien écrire — comme dans l'éditeur.
 */
function wizardV2ModifierRepereEchelle(el) {
    if (typeof window.ecrireRepereEchelle !== 'function') return;
    return Promise.resolve(window.ecrireRepereEchelle(el.dataset.echelleId, el.dataset.champ, el.value))
        .then((resultat) => {
            if (resultat && resultat.ok) {
                wizardV2RafraichirEtapeCourante();
                return resultat;
            }
            if (typeof window.marquerChampRefuseEchelle === 'function') {
                window.marquerChampRefuseEchelle(el, resultat && resultat.refuse);
            }
            return resultat;
        });
}

/**
 * Génère un sélecteur de grille
 */
function genererSelectGrille(champ) {
    // Récupérer les grilles existantes (et la grille de base en attente, lot E1)
    const grilles = grillesDuWizard();

    if (grilles.length === 0) {
        return `
            <div class="wizard-v2-champ">
                <label>${champ.label}</label>
                <div class="wizard-v2-info-block" style="flex-direction: column; align-items: stretch;">
                    <p style="margin: 0 0 10px 0;">Aucune grille de critères n'a été créée. Tu peux en générer une de base pour commencer.</p>
                    <button type="button" class="wizard-v2-btn-demo-grille" data-action="wizardV2CreerGrilleDemo">Créer une grille de base (4\u00a0critères)</button>
                    <p class="wizard-v2-demo-grille-aide">Tu pourras la modifier plus tard dans Conception › Grilles de critères.</p>
                </div>
            </div>
        `;
    }

    let options = grilles.map(g => {
        const criteres = g.criteres ? g.criteres.length : 0;
        return `<option value="${echapperHtml(g.id)}">${echapperHtml(g.nom || 'Sans nom')} (${criteres} critères)</option>`;
    }).join('');

    return `
        <div class="wizard-v2-champ">
            <label for="${WIZARD_V2_ID_PREFIX}${champ.id}">${champ.label}</label>
            <select id="${WIZARD_V2_ID_PREFIX}${champ.id}" name="${champ.id}">
                <option value="">-- Aucune grille (configurer plus tard) --</option>
                ${options}
            </select>
        </div>
    `;
}

/**
 * Crée une grille de critères démo (4 critères de base) et rafraîchit l'affichage
 *
 * #1108 (22 déc. 2026) — les quatre critères portent `ponderation: 25`. Ils portaient `poids: 25`, un champ
 * que rien ne lit : l'évaluation (`calculerPortee`, evaluation-calcul.js) et Grilles de critères ne lisent
 * que `ponderation`. Une copie évaluée avec cette grille donnait 0 %, sans niveau, sans avertissement.
 * ⚠ LE STOCK, ASSUMÉ : une « Grille de base » déjà créée garde ses critères « sans pondération » ; elle se
 * complète à la main dans Conception › Grilles de critères. Rien ne la réécrit d'office.
 */
function wizardV2CreerGrilleDemo() {
    const grilleDemo = {
        id: genererIdUnique('GRILLE_'),
        nom: 'Grille de base',
        description: 'Grille générique créée par l\'assistant. Modifiable dans Conception › Grilles de critères.',
        criteres: [
            { id: 'c1', nom: 'Compréhension du sujet', description: 'Démontrer une compréhension juste du sujet traité.', ponderation: 25 },
            { id: 'c2', nom: 'Qualité de la démarche', description: 'Appliquer une démarche méthodique et rigoureuse.', ponderation: 25 },
            { id: 'c3', nom: 'Communication', description: 'Présenter les résultats de façon claire et structurée.', ponderation: 25 },
            { id: 'c4', nom: 'Esprit critique', description: 'Porter un regard critique et nuancé sur la production.', ponderation: 25 }
        ],
        dateCreation: new Date().toISOString()
    };

    // Lot E1 (D3) : RIEN n'est écrit ici. Avant, la grille entrait en base à ce clic
    // et y restait même si l'assistant était abandonné. Elle attend « Créer la pratique ».
    wizardState.grilleDeBase = grilleDemo;

    // Stocker l'ID pour pré-sélection
    wizardState.reponses.grilleId = grilleDemo.id;

    // Rafraîchir l'affichage de l'étape (#131 : la fonction s'appelle afficherEtapeWizardV2,
    // afficherEtapeV2 n'existe pas → ReferenceError, l'écran ne se rafraîchissait pas)
    afficherEtapeWizardV2(wizardState.etapeActuelle);
}

/**
 * Génère un bloc d'information
 */
function genererInfo(champ) {
    // variante 'attention' (a4) : bloc ambre distinct des infos neutres (bleues).
    const modif = champ.variante === 'attention' ? ' wizard-v2-info-block--attention' : '';
    return `
        <div class="wizard-v2-champ">
            <div class="wizard-v2-info-block${modif}">
                <span class="wizard-v2-info-icon icone-inline icone-inline--info" aria-hidden="true"></span>
                <span>${champ.texte}</span>
            </div>
        </div>
    `;
}

// ─── #319 Lot 4 (a8) — exemple de conséquence « ordre de grandeur » ───
// Décision Grégoire 7 juin 2026 : le chiffre reflète le TYPE de notation, PAS les
// réglages fins (artefacts retenus, seuils…). On simule la FAMILLE générique (id de
// pratique enregistré par défaut, résoluble par obtenirPratiqueParId SANS toucher
// aux données) sur deux profils démo contrastés. Lecture seule absolue : simulerIndices
// (#307) ne fait que lire (aucun write indicesCP). Hors démo : repli qualitatif, jamais
// de chiffre fabriqué. La pratique simulée ≠ la pratique active de l'utilisateur.
const ID_SIMULATION_PAR_FAMILLE = {
    'sommative': 'sommative',
    'standards': 'standards',
    'specifications': 'specifications'
};

const REPLI_EXEMPLE_PAR_FAMILLE = {
    'sommative': 'La note finale serait une moyenne pondérée : chaque évaluation compte une fois, selon son poids.',
    'standards': 'La note refléterait le niveau de maîtrise démontré ; une reprise réussie remplace un premier essai.',
    'specifications': 'La note dépendrait du nombre de spécifications réussies — un ensemble atteint, un palier de note.'
};

/**
 * Calcule l'exemple « ordre de grandeur » (a8). Disponible en mode démo seulement
 * (les profils-types DEMO0xx vivent dans le namespace démo). Lecture seule.
 * @param {string} famille - classification.type (sommative|standards|specifications|denotation)
 * @returns {{disponible:boolean, idSimulation?:string, fortP?:number, difficulteP?:number}}
 */
function calculerExempleConsequence(famille) {
    const idSim = ID_SIMULATION_PAR_FAMILLE[famille];
    if (!idSim) return { disponible: false };
    if (typeof estEnModeDemo !== 'function' || !estEnModeDemo()) return { disponible: false };
    if (typeof simulerIndices !== 'function') return { disponible: false };
    const fort = simulerIndices('DEMO010', idSim);      // profil Fort (§8 note conception)
    const diff = simulerIndices('DEMO004', idSim);      // profil En difficulté
    if (!fort || !diff) return { disponible: false };
    return { disponible: true, idSimulation: idSim, fortP: fort.P, difficulteP: diff.P };
}

/**
 * Section « Ce que ça donnerait » (a8) : exemple chiffré en démo, repli qualitatif
 * hors démo. Chaîne vide si la famille n'est pas simulable (DEN/indéterminé).
 */
function genererSectionExemple(famille) {
    const ex = calculerExempleConsequence(famille);
    let html = '<div class="wizard-v2-recap-section">';
    html += '<h4>Ce que ça donnerait</h4>';
    if (ex.disponible) {
        html += '<p class="wizard-v2-recap-aide">Avec une pratique de ce type, sur les profils-types de la démonstration :</p>';
        html += `<p>Un profil <strong>fort</strong> : <strong>~${formaterPourcentage(ex.fortP)}</strong></p>`;
        html += `<p>Un profil <strong>en difficulté</strong> : <strong>~${formaterPourcentage(ex.difficulteP)}</strong></p>`;
        html += '<p class="wizard-v2-recap-aide">Ordre de grandeur lié au <em>type</em> de notation, pas à tes réglages fins.</p>';
    } else {
        const repli = REPLI_EXEMPLE_PAR_FAMILLE[famille];
        if (!repli) return '';   // famille non simulable (DEN/indéterminé) : pas de section
        html += `<p class="wizard-v2-recap-aide">${repli}</p>`;
    }
    html += '</div>';
    return html;
}

/**
 * #899 — la pratique EN RÉÉDITION porte-t-elle déjà des types de productions ET des forfaits ?
 * (le formulaire de gestion écrit `forfaits`, les gabarits `tableBundles` : les deux se lisent.)
 * En création, il n'y a rien à relire : faux.
 */
function _specificationPorteTypesEtForfaits() {
    if (!wizardState.modeEdition || !wizardState.pratiqueId) return false;
    const pratiques = db.getSync(cle('pratiquesConfigurables'), null) || [];
    const existante = pratiques.find(p => p.id === wizardState.pratiqueId);
    const configuration = existante && existante.configuration;
    if (!configuration) return false;
    const types = configuration.typesTravaux || [];
    const forfaits = configuration.forfaits || configuration.tableBundles || [];
    return types.length > 0 && forfaits.length > 0;
}

/**
 * Génère le récapitulatif
 */
function genererRecapitulatif() {
    const r = wizardState.reponses;
    const classification = deduireTypePratique(r);
    let html = '<div class="wizard-v2-recapitulatif">';

    // ─── Section 1 : Diagnostic du type de notation (proéminent) ───
    // Familles : SSOT module TYPE_BADGES (partagé avec l'écran « Partir d'un modèle »).
    // 28 nov. 2026 (familles par réglages) : la famille montrée est celle que les RÉPONSES donnent (sélection, jetons de
    // reprise), déduite au registre sur l'aperçu de la pratique que « Créer » écrirait ; plus le type seul.
    const badge = badgeDuRecapitulatif(r, classification);

    html += `
        <div class="wizard-v2-recap-diagnostic wizard-v2-recap-diagnostic--${badge.classe}">
            <div class="wizard-v2-recap-diagnostic-intro">Ta pratique de notation a été identifiée comme</div>
            <div class="wizard-v2-recap-diagnostic-titre">
                <span class="wizard-v2-recap-badge">${badge.code}</span>
                <span class="wizard-v2-recap-badge-label">${badge.label}</span>
            </div>
            <p class="wizard-v2-recap-diagnostic-desc">${badge.description}</p>
    `;
    // #343-T4a — en DEN, la « variante » est un mode technique (eliminee/reduite/differee),
    // pas une variante de calcul lisible par l'enseignant ; le récap affiche déjà une
    // description DEN complète juste au-dessus → on n'ajoute pas une ligne redondante et
    // cryptique (« Variante : eliminee »). Les autres familles gardent la ligne.
    // 3 déc. 2026 (décision de Grégoire) : « Variante : Classique » ne s'affiche plus — une cumulative sans verrou n'a
    // pas de variante à annoncer. Les autres variantes gardent leur ligne.
    if (classification.variante && classification.variante !== 'classique' && classification.type !== 'denotation') {
        const varianteLabels = {
            'verrou': 'Avec verrou d\'évaluation',
            // #901 (C-1) : sans parenthèse — la méthode ne se dit qu'à « Construction de la note ».
            'n-meilleurs': window.motsPoolStd().variante,   // lot 5 des standards sans portfolio : suit la variante des mots
            'objectifs-ponderes': 'Par objectifs pondérés',
            'moyenne-ponderee': 'Moyenne pondérée des objectifs',
            'comptage': 'Comptage d\'objectifs',
            'seuils-critiques': 'Seuils critiques',
            'holistique': 'Holistique',
            'bundles': 'Ensembles de productions'
        };
        html += `<p class="wizard-v2-recap-diagnostic-meta">Variante\u00a0: <strong>${varianteLabels[classification.variante] || classification.variante}</strong></p>`;
    }
    if (classification.regles && classification.regles.length > 0 && !classification.regles.includes('aucune')) {
        // #809 (9 sept. 2026) — SOURCE UNIQUE. Ces quatre libellés vivaient ici
        // ET dans `construction-attributs.js` : deux tables identiques, deux
        // occasions de diverger. Ils vivent désormais là-bas seulement, comme
        // MODELES_FORFAITS et pour la même raison (module PUR, chargé avant
        // celui-ci). Le repli rend la clé brute — jamais un trou.
        const libelleRegle = (rl) => (window.ConstructionAttributs
            && window.ConstructionAttributs.libelleRegleSommative)
                ? window.ConstructionAttributs.libelleRegleSommative(rl)
                : rl;
        const reglesTexte = classification.regles.map(libelleRegle).join(', ');
        html += `<p class="wizard-v2-recap-diagnostic-meta">Règles\u00a0: ${reglesTexte}</p>`;
    }
    html += '</div>';

    // ─── Section 2 : Nom de la pratique (modifiable) ───
    const nomActuel = r.nom || 'Ma pratique de notation';
    html += `
        <div class="wizard-v2-recap-section">
            <h4>Nom de la pratique</h4>
            <p class="wizard-v2-recap-aide">Maintenant que tu connais ton type de notation, tu peux ajuster le nom si tu le souhaites.</p>
            <input type="text" id="wizard-v2-recap-nom" class="wizard-v2-recap-nom-input" value="${echapperHtml(nomActuel)}" placeholder="Ex\u00a0: ${badge.label} \u2013 Littérature H2026">
        </div>
    `;

    // ─── Section 3 : Informations de base ───
    html += '<div class="wizard-v2-recap-section">';
    html += '<h4>Informations de base</h4>';
    if (r.auteur) html += `<p><strong>Auteur\u00a0:</strong> ${echapperHtml(r.auteur)}</p>`;
    if (r.etablissement) html += `<p><strong>Établissement\u00a0:</strong> ${echapperHtml(r.etablissement)}</p>`;
    if (r.discipline) html += `<p><strong>Discipline\u00a0:</strong> ${echapperHtml(r.discipline)}</p>`;
    html += '</div>';

    // La section « Configuration – <type> » : source unique, partagée avec l'Exploration des pratiques (21 nov. 2026).
    html += sectionConfigurationDuRecapitulatif(r);

    html += genererSectionMateriel(r);   // comparateur-synthese (21 nov. 2026) : sortie en fonction, texte inchangé

    // ─── #319 Lot 4 — exemple de conséquence (a8) + réassurance non-destructive (a9) ───
    html += genererSectionExemple(classification.type);
    if (!wizardState.modeEdition) {
        // a9 — création seulement : la garantie existe dans sauvegarderPratique,
        // on la rend visible (encadré info bleu réutilisé, design system).
        html += '<div class="wizard-v2-info-block">'
              + '<span>Ta pratique active n\'est pas modifiée : celle-ci s\'ajoute à ta bibliothèque.</span>'
              + '</div>';
    }

    // ─── Lien vers le banc de décision (#326, demande terrain 17 juin) ───
    // Depuis le formulaire d'une pratique, accès direct au comparateur du Labo
    // pour mettre cette pratique en regard d'autres sur des profils-types.
    // #345 — masquage réversible : toute la section (titre + aide + bouton) est
    // gated par COMPARATEUR_VISIBLE (config.js). Ne PAS laisser le titre orphelin.
    if (typeof COMPARATEUR_VISIBLE === 'undefined' || COMPARATEUR_VISIBLE) {
        html += '<div class="wizard-v2-recap-section">';
        html += '<h4>Comparer ce type de notation</h4>';
        html += '<p class="wizard-v2-recap-aide">Le banc de décision du Labo met plusieurs pratiques en regard, sur des profils-types, pour voir ce que chaque réglage change sur les notes.</p>';
        html += '<button type="button" class="btn btn-secondaire" data-action="ouvrirComparateurDepuisWizard">Ouvrir la Comparaison des pratiques</button>';
        html += '</div>';
    }

    html += '</div>';
    return html;
}

/**
 * La section « Matériel pédagogique » du récapitulatif (échelle, seuils, grille), sortie de `genererRecapitulatif` le
 * 21 nov. 2026 (lot/comparateur-synthese) pour que la section « Configuration » en sorte sans faire monter le compte des
 * fonctions complexes. Texte inchangé ; l'Exploration des pratiques ne la montre pas.
 * @param {Object} r - réponses de l'assistant
 * @returns {string} HTML
 */
function genererSectionMateriel(r) {
    let html = '';
    // Échelle et grille — section « Matériel pédagogique » pour STD/SPE (l'échelle y sert
    // au calcul/conversion de niveaux). DEN les affiche dans SON bloc ci-dessus, en
    // rétroaction formative : la note DEN est un jugement, PAS une conversion de niveaux.
    // Par standards : son échelle est dans sa section, et elle n'a pas de grille.
    if (!['sommative', 'denotation', 'cibles'].includes(r.typePratique)) {
        html += '<div class="wizard-v2-recap-section">';
        html += '<h4>Matériel pédagogique</h4>';
        if (r.echelleId) {
            const echelles = db.getSync(cle('echellesTemplates'), []);
            const echelle = echelles.find(e => e.id === r.echelleId);
            html += `<p><strong>Échelle\u00a0:</strong> ${echapperHtml(echelle?.nom || r.echelleId)}</p>`;
            // #577 : le récapitulatif dit si les deux repères sont posés — et ce
            // que leur absence coûte, plutôt que de la taire.
            if (echelle) {
                const posees = echelle.seuilSuffisance && echelle.seuilMaitrise;
                html += posees
                    // ↻ 19 nov. 2026 (noms des seuils) : le titre et les deux noms de l'écran de l'échelle.
                    ? `<p><strong>Seuils de réussite et de maîtrise\u00a0:</strong> seuil minimal de réussite ${echapperHtml(echelle.seuilSuffisance)}, seuil de maîtrise ${echapperHtml(echelle.seuilMaitrise)}</p>`
                    : '<p><strong>Seuils de réussite et de maîtrise\u00a0:</strong> non posés — la rétroaction ne pourra ni nommer les priorités ni dire ce qui est acquis.</p>';
            }
        }
        if (r.grilleId) {
            const grille = grillesDuWizard().find(g => g.id === r.grilleId);
            html += `<p><strong>Grille\u00a0:</strong> ${echapperHtml(grille?.nom || r.grilleId)}</p>`;
        } else {
            html += `<p><strong>Grille\u00a0:</strong> <em>À configurer plus tard</em></p>`;
        }
        // #899 (texte choisi par Grégoire, 17 sept. 2026) — UNE SPÉCIFICATION CRÉÉE ICI NE PEUT
        // PAS ENCORE CALCULER : l'assistant ne collecte ni types de productions ni forfaits
        // (écarté : les collecter ici, ce serait un second écrivain). Le récapitulatif dit où
        // les régler. En réédition d'une pratique qui porte déjà les deux, la ligne se tait.
        if (r.typePratique === 'specifications' && !_specificationPorteTypesEtForfaits()) {
            html += '<p><strong>Types de productions et ensembles :</strong> à régler après la création, dans Conception › Pratiques de notation (clique sur la pratique). Tant qu\'ils manquent, aucune note ne peut être calculée.</p>';
        }
        html += '</div>';
    }
    return html;
}

/**
 * La section « Configuration – <type> » du récapitulatif, seule (lot/comparateur-synthese, 21 nov. 2026). SOURCE UNIQUE
 * de ce texte : le récapitulatif de l'assistant l'appelle avec ses réponses, et l'Exploration des pratiques (Labo) avec celles d'une
 * pratique enregistrée (`syntheseConfigurationDePratique`). Chaîne vide pour une famille qui n'en a pas (sommative).
 * Lecture seule ; tout texte de l'enseignant·e est échappé.
 * @param {Object} r - réponses de l'assistant
 * @returns {string} HTML
 */
function genererSectionConfiguration(r) {
    // Les valeurs relues d'une pratique enregistrée (ou importée) sont échappées : l'Exploration des pratiques les rend
    // aussi (21 nov. 2026). `String` d'abord : une valeur absente s'écrit comme avant.
    const e = (v) => echapperHtml(String(v));
    let html = '';
    // Section spécifique selon le type (#900, lot N6 : la section « Configuration » d'une
    // sommative — rang et moyenne du groupe — part avec son étape.)
    if (r.typePratique === 'standards') {
        html += '<div class="wizard-v2-recap-section">';
        html += '<h4>Configuration – Hybride</h4>';
        // #443 : le libellé « Par objectifs » part avec la carte. Le repli
        // `|| r.approcheEvaluation` reste : une pratique stockée qui porte encore
        // l'ancienne valeur s'affiche telle quelle plutôt que « undefined ».
        const approcheLabels = {
            'par-artefacts': window.motsPoolStd().approche
        };
        html += `<p><strong>Approche\u00a0:</strong> ${e(approcheLabels[r.approcheEvaluation] || r.approcheEvaluation)}</p>`;

        if (r.approcheEvaluation === 'par-artefacts') {
            // #133 : le wizard prime — on affiche les réponses saisies, défauts
            // alignés sur l'écriture (plus de lecture prioritaire de Primo).
            const nbRetenus = r.nbArtefactsRetenus || 7;
            const mots = window.motsPoolStd();
            html += `<p><strong>${mots.retenusRecapitulatif}\u00a0:</strong> ${e(nbRetenus)}</p>`;
            const modeSelectionLabels = {
                'n_meilleurs': mots.modeMeilleurs,
                'tous': mots.modeTous,
                'derniers': mots.modeDerniers,
                'hybride': 'Deux blocs (N meilleures + Obligatoires)'
            };
            const modeSelection = r.modeSelectionPortfolio || 'n_meilleurs';
            html += `<p><strong>Construction de la note\u00a0:</strong> ${e(modeSelectionLabels[modeSelection] || modeSelection)}</p>`;
        }
        html += '</div>';
    }

    if (r.typePratique === 'specifications') {
        html += '<div class="wizard-v2-recap-section">';
        html += '<h4>Configuration – ' + _nomFamille('specifications') + '</h4>';
        html += `<p><strong>Seuil d'acceptabilité\u00a0:</strong> ${e(formaterPourcentage(r.seuilAcceptabilite))}</p>`;
        html += `<p><strong>Système de jetons\u00a0:</strong> ${r.utiliserJetons ? 'Activé' : 'Désactivé'}</p>`;
        if (r.utiliserJetons) {
            html += `<p><strong>Jetons délai\u00a0:</strong> ${e(r.nbJetonsDelai)} (${e(r.dureeDelaiJours)} jours)</p>`;
            html += `<p><strong>Jetons reprise\u00a0:</strong> ${e(r.nbJetonsReprise)}</p>`;
        }
        html += '</div>';
    }

    if (r.typePratique === 'denotation') {
        const cibles = Array.isArray(r.ciblesDenotation) ? r.ciblesDenotation : [];
        const methodeLabels = { 'mode': 'Mode', 'mediane': 'Médiane', 'moyenne': 'Moyenne' };
        html += '<div class="wizard-v2-recap-section">';
        html += '<h4>Configuration – ' + _nomFamille('denotation') + '</h4>';
        html += `<p><strong>Mode :</strong> Éliminée (jugement narratif → note)</p>`;
        html += `<p><strong>Cibles d'apprentissage :</strong> ${cibles.length}</p>`;
        html += `<p><strong>Suggestion statistique :</strong> ${e(methodeLabels[r.methodeSuggestionDen] || r.methodeSuggestionDen || 'Mode')}</p>`;
        // #343 (b) : échelle/grille de rétroaction formative (n'entrent pas dans la note).
        if (r.echelleId) {
            const echelles = db.getSync(cle('echellesTemplates'), []);
            const echelle = echelles.find(e => e.id === r.echelleId);
            html += `<p><strong>Échelle (rétroaction) :</strong> ${echapperHtml(echelle?.nom || r.echelleId)}</p>`;
        }
        if (r.grilleId) {
            const grille = grillesDuWizard().find(g => g.id === r.grilleId);
            html += `<p><strong>Grille (rétroaction) :</strong> ${echapperHtml(grille?.nom || r.grilleId)}</p>`;
        }
        html += '</div>';
    }

    // Lot 1 de la pratique « Par standards » (21 nov. 2026) : le cours, les cibles, l'échelle et le niveau « sans
    // donnée ». Elle ne calcule encore rien : le récapitulatif le dit.
    if (r.typePratique === 'cibles') {
        html += genererRecapitulatifCibles(r);
    }
    return html;
}

/** La règle du niveau retenu de la pratique modifiée (30 nov. 2026) ; une pratique neuve : « meilleur ». Lecture seule. */
function _regleDuRecapCibles() {
    if (!window.NoteCibles || !wizardState.modeEdition || !wizardState.pratiqueId) return 'meilleur';
    const existante = (db.getSync(cle('pratiquesConfigurables'), null) || []).find(p => p && p.id === wizardState.pratiqueId);
    return window.NoteCibles.lireRegleRetenu(existante ? existante.configuration : null);
}

/**
 * Lot 1 « Par standards » — la section du récapitulatif : le cours, chaque cible (sa part du total, « terminale », ses
 * critères), l'échelle et le niveau « sans donnée ». Tout texte de l'enseignant·e est échappé.
 */
function genererRecapitulatifCibles(r) {
    const EC = window.EnsemblesCibles;
    const cibles = EC.normaliserCibles(r.ciblesStandards);
    const total = EC.totalDesPoids(cibles);
    const echelle = echelleDuWizard(r.echelleId);
    const niveau = echelle && Array.isArray(echelle.niveaux)
        ? echelle.niveaux.find(n => n && String(n.code) === String(r.niveauSansDonnee)) : null;
    const cours = EC.libelleDuCours(r.coursCibles);
    const lignes = cibles.map(c => {
        const essentiels = c.criteres.filter(k => k.essentiel).length;
        const criteres = c.criteres.length === 0 ? 'aucun critère'
            : `${c.criteres.length} ${c.criteres.length > 1 ? 'critères' : 'critère'}${essentiels > 0 ? `, dont ${essentiels} ${essentiels > 1 ? 'essentiels' : 'essentiel'}` : ''}`;
        return `<li><strong>${echapperHtml(c.etiquette)}</strong> · ${echapperHtml(EC.formaterPart(EC.partDuTotal(c.poids, total)))}${c.terminale ? ' · cible terminale' : ''}${c.essentielle ? ' · cible essentielle' : ''} · ${criteres}</li>`;
    }).join('');
    let html = '<div class="wizard-v2-recap-section">';
    html += '<h4>Configuration – ' + _nomFamille('cibles') + '</h4>';
    html += `<p><strong>Cours\u00a0:</strong> ${cours ? echapperHtml(cours) : 'aucun pour l\'instant'}</p>`;
    html += `<p><strong>Cibles d'apprentissage\u00a0:</strong> ${cibles.length}</p>`;
    if (lignes) html += `<ul class="wizard-v2-recap-cibles">${lignes}</ul>`;
    html += `<p><strong>Échelle\u00a0:</strong> ${echapperHtml(echelle ? (echelle.nom || 'Sans nom') : (r.echelleId || '—'))}</p>`;
    const libelleNiveau = niveau ? String(niveau.code) + ' – ' + (niveau.nom || '') : '—';
    html += `<p><strong>Niveau «\u00a0sans donnée\u00a0»\u00a0:</strong> ${echapperHtml(libelleNiveau)}</p>`;
    // 30 nov. 2026 : la phrase dit la règle de CETTE pratique (réglage de la fiche, `NoteCibles.lireRegleRetenu`) ; une pratique
    // neuve part sur « le meilleur ». La variante « recent » : PROPOSÉE par Claude Code, à relire.
    html += `<p class="wizard-v2-recap-aide">La note est la moyenne pondérée des niveaux retenus : pour chaque cible, ${_regleDuRecapCibles() === 'recent' ? 'le dernier niveau inscrit' : 'le meilleur niveau inscrit'}. Le double seuil, éteint au départ, se règle dans la fiche de la pratique.</p>`;
    html += '</div>';
    return html;
}

/**
 * Ferme le wizard puis ouvre le banc de décision (Labo › Comparateur). Lien
 * proposé dans le récapitulatif du formulaire de pratique (#326). Routé par le
 * dispatcher data-action (CSP-safe, aucun handler inline).
 */
function ouvrirComparateurDepuisWizard() {
    fermerWizardV2();
    if (typeof naviguerVers === 'function') {
        naviguerVers('labo', 'comparateur');
    }
}

/**
 * Met à jour l'indicateur de progression
 */
function mettreAJourProgression() {
    const { numActuel, numTotal } = calculerProgression();

    // Mettre à jour le texte
    const numEl = document.getElementById('wizard-v2-etape-num');
    if (numEl) numEl.textContent = numActuel;

    const totalEl = document.getElementById('wizard-v2-etape-total');
    if (totalEl) totalEl.textContent = numTotal;

    const nomEl = document.getElementById('wizard-v2-etape-nom');
    if (nomEl) {
        const etape = ETAPES_WIZARD[wizardState.etapeActuelle];
        nomEl.textContent = etape?.titre || '';
    }

    // Mettre à jour les dots
    mettreAJourDots(numActuel, numTotal);
}

/**
 * Met à jour les indicateurs visuels (dots)
 */
function mettreAJourDots(actuel, total) {
    const dotsContainer = document.getElementById('wizard-v2-dots');
    if (!dotsContainer) return;

    let html = '';
    for (let i = 1; i <= total; i++) {
        const classe = i < actuel ? 'wizard-v2-dot-complete' :
                       i === actuel ? 'wizard-v2-dot-active' : '';
        html += `<span class="wizard-v2-dot ${classe}"></span>`;
    }
    dotsContainer.innerHTML = html;
}

/**
 * Met à jour l'état des boutons de navigation
 */
function mettreAJourBoutons() {
    const btnPrecedent = document.getElementById('wizard-v2-btn-precedent');
    const btnSuivant = document.getElementById('wizard-v2-btn-suivant');
    const btnCreer = document.getElementById('wizard-v2-btn-creer');

    // Bouton Précédent
    if (btnPrecedent) {
        toggleDisplay(btnPrecedent, wizardState.historique.length > 0);
    }

    // Boutons Suivant/Créer
    const estDerniereEtape = wizardState.etapeActuelle === 'recapitulatif';
    if (btnSuivant) {
        // L'écran des familles n'a pas de « Suivant → » : chaque carte porte son bouton (point B).
        const etape = ETAPES_WIZARD[wizardState.etapeActuelle];
        toggleDisplay(btnSuivant, !estDerniereEtape && !(etape && etape.sansSuivant));
    }
    if (btnCreer) {
        toggleDisplay(btnCreer, estDerniereEtape);
        // Lot E1 (D3) : le bouton final nomme le geste.
        btnCreer.textContent = wizardState.modeEdition ? 'Appliquer à la pratique' : 'Créer la pratique';
    }
}

// ============================================================================
// VALIDATION ET SAUVEGARDE
// ============================================================================

/**
 * Valide les champs de l'étape actuelle
 * @param {string} etapeId - ID de l'étape
 * @returns {boolean} - true si valide
 */
function validerEtape(etapeId) {
    const etape = ETAPES_WIZARD[etapeId];
    if (!etape) return false;

    // Obtenir les champs
    let champs = etape.champs || [];
    if (etape.getChampsDynamiques) {
        champs = etape.getChampsDynamiques(wizardState.reponses);
    }

    let valide = true;
    const champsInvalides = [];
    const motifs = [];   // lot 1 « Par standards » : les refus qui se disent en mots (`champ.motifRefus`)

    champs.forEach(champ => {
        // Ignorer les champs de type 'info' (pas de validation)
        if (champ.type === 'info') return;

        // Lot 1 « Par standards » (21 nov. 2026) : un champ qui porte son refus le dit en mots, au lieu de
        // « Remplis : … ». Aucun autre champ ne passe par ici.
        if (typeof champ.motifRefus === 'function') {
            if (!_validerParMotif(champ, motifs)) valide = false;
            return;
        }

        if (champ.required) {
            let element = null;
            let valeurTrouvee = '';

            // Chercher l'élément selon le type de champ
            if (champ.type === 'radio-cards') {
                // Pour les radio-cards, chercher le radio coché
                element = document.querySelector(`input[name="${champ.id}"]:checked`);
                valeurTrouvee = element?.value || '';
            } else if (champ.type === 'checkbox-cards') {
                // Pour les checkbox-cards, chercher au moins une case cochée
                const checked = document.querySelectorAll(`input[name="${champ.id}"]:checked`);
                element = checked.length > 0 ? checked[0] : null;
                valeurTrouvee = checked.length > 0 ? 'selected' : '';
            } else if (champ.type === 'liste-cibles') {
                // #717 : au moins une cible nommée — règle du composant (lot N6), lue aussi par la gestion.
                element = document.getElementById(`${WIZARD_V2_ID_PREFIX}${champ.id}`);
                valeurTrouvee = window.EditeurCibles.motifRefus(window.EditeurCibles.lire(element)) === null ? 'cibles' : '';
            } else {
                // Pour les autres champs, chercher par ID avec préfixe V2
                element = document.getElementById(`${WIZARD_V2_ID_PREFIX}${champ.id}`);
                valeurTrouvee = element?.value || '';
            }


            // Validation selon le type
            let estValide = false;
            if (champ.type === 'radio-cards' || champ.type === 'checkbox-cards') {
                // Pour radio/checkbox-cards, vérifier qu'au moins un est coché
                estValide = !!element;
            } else {
                // Pour les autres champs, vérifier que la valeur n'est pas vide
                estValide = element && valeurTrouvee.trim() !== '';
            }

            if (!estValide) {
                valide = false;
                champsInvalides.push(champ.label || champ.id);

                // Afficher une erreur visuelle
                const container = document.querySelector(`[name="${champ.id}"]`)?.closest('.wizard-v2-champ') ||
                                 document.getElementById(`${WIZARD_V2_ID_PREFIX}${champ.id}`)?.closest('.wizard-v2-champ');
                if (container) {
                    container.classList.add('wizard-v2-champ-erreur');
                }
            } else {

                // Retirer l'erreur visuelle si présente
                const container = document.getElementById(`${WIZARD_V2_ID_PREFIX}${champ.id}`)?.closest('.wizard-v2-champ');
                if (container) {
                    container.classList.remove('wizard-v2-champ-erreur');
                }
            }
        }
    });

    if (!valide) {
        const remplis = champsInvalides.length > 0
            ? `Remplis\u00a0: ${champsInvalides.join(', ')}`
            : 'Remplis tous les champs obligatoires.';
        const message = motifs.length > 0
            ? motifs.concat(champsInvalides.length > 0 ? [remplis] : []).join(' ')
            : remplis;
        notifications.erreur(message);
    }

    return valide;
}

/**
 * Lot 1 « Par standards » (21 nov. 2026) : un champ qui porte son refus (`champ.motifRefus`) le dit en mots. Le motif
 * rejoint `motifs` ; le champ est marqué ou démarqué. Vrai si le champ passe.
 */
function _validerParMotif(champ, motifs) {
    const element = document.getElementById(`${WIZARD_V2_ID_PREFIX}${champ.id}`);
    const motif = champ.motifRefus(element);
    const container = element ? element.closest('.wizard-v2-champ') : null;
    if (container && champ.marquerEnErreur !== false) container.classList.toggle('wizard-v2-champ-erreur', !!motif);
    if (motif) motifs.push(motif);
    return !motif;
}

/**
 * Sauvegarde les réponses de l'étape actuelle
 * @param {string} etapeId - ID de l'étape
 */
function sauvegarderReponsesEtape(etapeId) {
    const etape = ETAPES_WIZARD[etapeId];
    if (!etape) return;

    // Obtenir les champs
    let champs = etape.champs || [];
    if (etape.getChampsDynamiques) {
        champs = etape.getChampsDynamiques(wizardState.reponses);
    }

    // Fonction interne pour sauvegarder un champ
    const sauvegarderChamp = (champ) => {
        if (champ.type === 'info') return;

        // 🆕 Beta 95.4 : Gérer les rows avec sous-champs
        if (champ.type === 'row' && champ.champs) {
            champ.champs.forEach(sousChamp => sauvegarderChamp(sousChamp));
            return;
        }

        const element = document.getElementById(`${WIZARD_V2_ID_PREFIX}${champ.id}`);

        if (champ.type === 'radio-cards') {
            const checked = document.querySelector(`input[name="${champ.id}"]:checked`);
            if (checked) {
                wizardState.reponses[champ.id] = checked.value;
            }
        } else if (champ.type === 'checkbox-cards') {
            const checked = document.querySelectorAll(`input[name="${champ.id}"]:checked`);
            wizardState.reponses[champ.id] = Array.from(checked).map(cb => cb.value);
        } else if (champ.type === 'toggle') {
            wizardState.reponses[champ.id] = element?.checked || false;
        } else if (champ.type === 'liste-cibles') {
            if (element) wizardState.reponses[champ.id] = window.EditeurCibles.lire(element);
        } else if (champ.type === 'liste-cibles-standards') {
            if (element) wizardState.reponses[champ.id] = window.EditeurCibles.lireStandards(element);
        } else if (champ.type === 'echelle-cibles') {
            // L'échelle et son niveau « sans donnée » : deux réponses, celles que lit la création.
            const choix = _lireChoixEchelleCibles();
            wizardState.reponses.echelleId = choix.echelleId;
            wizardState.reponses.niveauSansDonnee = choix.niveauSansDonnee;
        } else if (element) {
            wizardState.reponses[champ.id] = element.value;
        }
    };

    champs.forEach(sauvegarderChamp);

}

/** Lot 1 « Par standards » : les types de champs qui posent leur valeur au rendu (rien à restaurer après coup). */
const CHAMPS_POSES_AU_RENDU = ['liste-cibles-standards', 'echelle-cibles', 'select-cours'];

/**
 * Restaure les valeurs d'une étape précédemment remplie
 * @param {string} etapeId - ID de l'étape
 */
function restaurerValeursEtape(etapeId) {
    const etape = ETAPES_WIZARD[etapeId];
    if (!etape) return;

    // Obtenir les champs
    let champs = etape.champs || [];
    if (etape.getChampsDynamiques) {
        champs = etape.getChampsDynamiques(wizardState.reponses);
    }

    // Fonction interne pour restaurer un champ
    const restaurerChamp = (champ) => {
        if (champ.type === 'info') return;

        // 🆕 Beta 95.4 : Gérer les rows avec sous-champs
        if (champ.type === 'row' && champ.champs) {
            champ.champs.forEach(sousChamp => restaurerChamp(sousChamp));
            return;
        }

        // Lot 1 « Par standards » : ces trois champs posent leur valeur au rendu.
        if (CHAMPS_POSES_AU_RENDU.includes(champ.type)) return;

        const valeur = wizardState.reponses[champ.id];
        if (valeur === undefined) return;

        const element = document.getElementById(`${WIZARD_V2_ID_PREFIX}${champ.id}`);

        if (champ.type === 'radio-cards') {
            const radio = document.querySelector(`input[name="${champ.id}"][value="${valeur}"]`);
            if (radio) radio.checked = true;
        } else if (champ.type === 'checkbox-cards') {
            const values = Array.isArray(valeur) ? valeur : [];
            values.forEach(val => {
                const cb = document.querySelector(`input[name="${champ.id}"][value="${val}"]`);
                if (cb) cb.checked = true;
            });
        } else if (champ.type === 'toggle') {
            if (element) element.checked = valeur;
        } else if (champ.type === 'liste-cibles') {
            window.EditeurCibles.poser(element, valeur);
        } else if (element) {
            element.value = valeur;
        }
    };

    champs.forEach(restaurerChamp);
}

// ============================================================================
// CLASSIFICATION COMPORTEMENTALE - Moteur d'inférence
// ============================================================================

/**
 * Déduit le type de pratique à partir des réponses comportementales
 * @param {Object} reponses - Réponses collectées dans le wizard
 * @returns {{ type: string, variante: string, regles: string[], confiance: number }}
 */
function deduireTypePratique(reponses) {
    const q1 = reponses.calcNoteFinale;

    if (q1 === 'moyenne') {
        // #903 : une clé retirée qui traînerait dans les réponses ne s'écrit pas.
        const regles = (reponses.reglesSommatives || []).filter(regle => !REGLES_SOMMATIVES_RETIREES.includes(regle));
        let variante = 'classique';

        if (regles.includes('double_verrou')) variante = 'verrou';

        return { type: 'sommative', variante, regles, confiance: 1.0 };
    }

    if (q1 === 'niveaux') {
        // #443 : PAN-Standards n'a plus qu'une approche — la variante est
        // constante. Un `if` à branche unique donnerait à croire qu'il en
        // existe une autre.
        return { type: 'standards', variante: 'n-meilleurs', regles: [], confiance: 1.0 };
    }

    if (q1 === 'acceptable') {
        return { type: 'specifications', variante: 'bundles', regles: [], confiance: 1.0 };
    }

    // DEN couche 2 (#318, DEN-3) : 'jugement' est produit par la carte de la voie
    // rapide (création) ET par chargerPratiqueExistante (édition). Variante = le mode
    // de dénotation ; seul 'eliminee' est offert au premier lot (mode « réduite » plus tard).
    if (q1 === 'jugement') {
        return { type: 'denotation', variante: 'eliminee', regles: [], confiance: 1.0 };
    }

    // Lot 1 de la pratique « Par standards » (21 nov. 2026) : une seule voie, aucune variante.
    if (q1 === 'cibles') {
        return { type: 'cibles', variante: null, regles: [], confiance: 1.0 };
    }

    return { type: null, variante: null, regles: [], confiance: 0 };
}

/**
 * Gestion de l'exclusion mutuelle pour checkbox-cards
 * Quand une option exclusive (ex: "aucune") est cochée, les autres sont décochées et vice-versa
 */
function wizardV2GererExclusionCheckbox(el) {
    const container = el.closest('.wizard-v2-checkbox-cards');
    if (!container) return;

    if (el.dataset.exclusive === 'true' && el.checked) {
        container.querySelectorAll('input[type="checkbox"]').forEach(cb => {
            if (cb !== el) cb.checked = false;
        });
    } else if (el.checked) {
        container.querySelectorAll('input[type="checkbox"][data-exclusive="true"]').forEach(cb => {
            cb.checked = false;
        });
    }
}

// ============================================================================
// CRÉATION DE LA PRATIQUE
// ============================================================================

/**
 * Crée la pratique à partir des réponses collectées
 * 🆕 FIX (20 jan 2026) : Async pour attendre la sauvegarde
 */
async function creerPratiqueV2() {
    // `_reponsesASec` (retouche du 4 déc. au soir) : la même construction, sur les réponses lues à l'ouverture, sans rien
    // écrire ni annoncer. Elle rend alors l'objet (voir `_neChangerQueCeQuiAChange`).
    const r = _reponsesASec || wizardState.reponses;

    // Lire le nom final depuis le champ éditable du récapitulatif (si présent)
    const champNomRecap = _reponsesASec ? null : document.getElementById('wizard-v2-recap-nom');
    if (champNomRecap && champNomRecap.value.trim()) {
        r.nom = champNomRecap.value.trim();
    }

    // 4 déc. 2026 : la famille des réponses du parcours se pose ICI aussi, pas seulement au fil des écrans — la création
    // ne dépend pas du chemin qui y mène. Sans réponse du parcours (modèle adopté, banc), l'appel ne pose rien.
    _poserFamilleDesReponses(r);

    // #319 Lot 2 (a7) — Adoption d'un modèle = CLONE FIDÈLE du gabarit. On copie sa
    // configuration intégrale et on court-circuite toute la reconstruction ci-dessous :
    // celle-ci, pilotée par les réponses, perd la config des gabarits (SPE : forfaits/
    // typesTravaux ; STD : echelleId absente → création bloquée). Le clone reçoit un
    // nouvel id, le nom/auteur du récap, et entre dans la bibliothèque.
    if (r._modeleAdopte && r._gabaritSource) {
        const src = r._gabaritSource;
        // #898 — un modèle Standards sans échelle DEMANDE l'échelle avant de s'adopter.
        // Question fermée sans choix : rien n'est écrit, l'assistant reste ouvert.
        const reponseEchelle = await demanderEchelleAdoption(src);
        if (!reponseEchelle.adopter) return;
        const clone = poserEchelleAdoption(JSON.parse(JSON.stringify(src)), reponseEchelle.echelleId);
        clone.id = wizardState.pratiqueId || genererIdUnique('pratique_');
        clone.nom = r.nom || src.nom || 'Pratique adoptée';
        clone.auteur = auteurDeLaCopie(clone, `${r.prenom || ''} ${r.nomAuteur || ''}`.trim());
        if (r.etablissement) clone.etablissement = r.etablissement;
        if (r.discipline) clone.discipline = r.discipline;
        if (r.description) clone.description = r.description;
        clone.dansBibliotheque = true;
        clone.dateCreation = new Date().toISOString();
        // Le clone est une pratique à part entière, pas un gabarit/seed prédéfini.
        delete clone.estGabarit;
        delete clone.dateAjoutBiblio;
        await finaliserCreationPratique(clone);
        return;
    }

    // Construire l'objet pratique. typeFinal vient de deduireTypePratique
    // (jamais 'pan-maitrise') → l'entrée 'pan-maitrise':'PAN' était du code mort,
    // retirée (A-2 4e, zéro-dette).
    const typeMapping = {
        'sommative': 'SOM',
        'standards': 'STD',
        'specifications': 'SPE',
        'denotation': 'DEN',
        'cibles': 'CIB'          // lot 1 « Par standards »
    };

    // Utiliser la classification comportementale déduite
    const classification = deduireTypePratique(r);
    const typeFinal = classification.type || r.typePratique;

    // Les refus AVANT toute écriture (`_motifRefusAvantCreation`) : une Standards sans échelle (bug 31 mai) ; une
    // pratique par standards incomplète (lot 1, 21 nov. 2026).
    const refus = _motifRefusAvantCreation(typeFinal, r);
    if (refus) return _direLeRefus(refus);

    const pratique = {
        id: wizardState.pratiqueId || genererIdUnique('pratique_'),
        nom: r.nom,
        auteur: `${r.prenom || ''} ${r.nomAuteur || ''}`.trim(),
        etablissement: r.etablissement || '',
        description: r.description || '',
        discipline: r.discipline || '',
        // La pratique naît canonique. Depuis #319 Lot 1, deduireTypePratique et tout
        // le flux interne produisent déjà le vocabulaire canonique ('standards'…) ;
        // normaliserIdPratique reste appelé ici par sécurité défensive (idempotent sur
        // un type déjà canonique, et ramène un éventuel legacy résiduel au canonique).
        type: (typeof normaliserIdPratique === 'function' ? normaliserIdPratique(typeFinal) : typeFinal),
        variante: classification.variante || null,
        pratiques: [typeMapping[typeFinal] || 'STD'],  // Pour le badge (typeMapping indexé legacy, OK)
        dansBibliotheque: true,  // Pour apparaître dans la sidebar
        dateCreation: new Date().toISOString(),
        configuration: {}
    };

    // Bug 31 mai : méthode de calcul EXPLICITE par famille (`_METHODE_DU_TYPE`). Sans ça, construireConfigComplete
    // défaute tout à 'conversion_niveaux' (IDME) → une pratique Sommative ou Spécifications serait calculée comme une PAN
    // et exigerait une échelle. Le switch de PratiqueConfigurable.calculerPerformance attend ces codes.
    pratique.calcul_note = { methode: _METHODE_DU_TYPE[typeFinal] || 'conversion_niveaux' };

    // Règles sommatives (stockées pour référence)
    if (classification.regles && classification.regles.length > 0) {
        pratique.reglesSpeciales = classification.regles;
    }

    // Configuration selon le type
    if (typeFinal === 'sommative') {
        // #900 (lot N6) : ni `afficherRang`, ni `afficherMoyenneGroupe` (aucun lecteur), ni
        // `configuration.reglesSommatives` (doublon de `reglesSpeciales`, écrit plus haut).
        pratique.configuration = {};

        // Phase 2 : Enrichissement sommative
        const regles = classification.regles || [];
        if (regles.includes('double_verrou')) {
            pratique.configuration.conditions_speciales = pratique.configuration.conditions_speciales || [];
            pratique.configuration.conditions_speciales.push({
                type: 'double_verrou',
                condition: {
                    // 1.320 : ce qui a été répondu, rien d'autre (avant : « Analyse finale », 60 et 55 en repli ; le repli
                    // de la note maximale remplaçait aussi un 0 tapé par 55).
                    evaluation: String(r.nomEvalVerrouillee == null ? '' : r.nomEvalVerrouillee).trim(),
                    comparateur: '<',
                    seuil: _nombreRepondu(r.seuilVerrou)
                },
                consequence: {
                    action: 'echec',
                    note_max: _nombreRepondu(r.plafondVerrou)
                }
            });
        }
        // (#900, lot N6 : le bloc `portfolio` d'une sommative n'est plus écrit — ni `utiliser`, ni
        //  `nbArtefacts`, ni `qualitatif` n'ont de lecteur ; la règle vit dans `reglesSpeciales`.)
    } else if (typeFinal === 'standards') {
        pratique.configuration = _configurationStandardsDesReponses(r);
    } else if (typeFinal === 'specifications') {
        pratique.configuration = {
            // #935 (lot N6) : UN nom, celui que le moteur lit — `seuilAcceptable`. La réponse de
            // l'assistant garde son id d'étape (`seuilAcceptabilite`) ; seul le champ écrit change.
            // #935 (15 oct. 2026) : un 0 écrit reste 0 ; sans réponse, 100.
            // 1.320 : la réponse, qui est obligatoire à l'écran (avant : 100 sans réponse) ; sans réponse, rien n'est écrit.
            seuilAcceptable: _nombreRepondu(r.seuilAcceptabilite)
        };
        poserSeuilsSpecificationsAssistant(pratique.configuration, r);   // #1193

        // LES JETONS (1.320). Une pratique NEUVE les écrit dans le bloc plat `pratique.jetons`, celui de la fiche et de la
        // démarche « Construire une note » : un seul écrivain, `VueSimpleDonnees.poserJetons`. Une pratique DÉJÀ
        // enregistrée avec `configuration.jetons` (l'assistant d'avant) garde cette forme : le moteur la lit d'abord, et
        // rien n'est converti dans les données de quelqu'un. Aucun nombre en repli (avant : 3, 3 et 2).
        if (!_jetonsSpecificationsDAvant()) {
            pratique.jetons = _jetonsPlatsDesReponses(r);
        } else {
            pratique.configuration.jetons = { activer: r.utiliserJetons || false };
            if (r.utiliserJetons) {
                pratique.configuration.jetons = {
                    activer: true,
                    // #853 : `surReprise` n'est écrit que coché — absent = non.
                    delai: Object.assign({
                        nombre: parseInt(r.nbJetonsDelai) || 0,
                        dureeJours: parseInt(r.dureeDelaiJours) || 0
                    }, r.delaiSurReprise === true ? { surReprise: true } : {}),
                    reprise: {
                        nombre: parseInt(r.nbJetonsReprise) || 0
                    }
                };
            }
        }

        if (r.modeleBundle) {
            pratique.configuration.modeleBundle = r.modeleBundle;
        }
    } else if (typeFinal === 'denotation') {
        // DEN couche 2 (#318, DEN-3). Mode « éliminée » seul pour l'instant.
        // #717 : chaque cible garde l'id reçu à sa création (EditeurCibles) ; les coches
        // du jugement y sont indexées. Déplacer ou renommer ne les touche pas.
        const cibles = (Array.isArray(r.ciblesDenotation) ? r.ciblesDenotation : [])
            .map(c => ({ id: c.id, nom: c.nom }));

        // #717 (2c) : retirer une cible cochée change la note — la question avant d'écrire.
        if (wizardState.modeEdition && wizardState.pratiqueId) {
            const existante = (db.getSync(cle('pratiquesConfigurables'), null) || []).find(p => p.id === wizardState.pratiqueId);
            const anciennes = (existante && existante.configuration && existante.configuration.objectifs) || [];
            if (!(await window.EditeurCibles.confirmerRetraits(wizardState.pratiqueId, anciennes, cibles))) return;
        }

        pratique.configuration = {
            type: 'denotation',
            modeDEN: 'eliminee',
            objectifs: cibles,
            suggestion: { methode: r.methodeSuggestionDen || 'mode' },
            // #343 (b) : échelle + grille OPTIONNELLES pour la rétroaction formative.
            // Elles n'entrent PAS dans le calcul (note = jugement saisi, jugement_global) ;
            // la validation n'exige pas d'échelle pour jugement_global. null si non choisies.
            echelleId: r.echelleId || null,
            grilleId: r.grilleId || null
        };
    } else if (typeFinal === 'cibles') {
        // Lot 2 « Par standards » : retirer une cible qui porte des niveaux inscrits pose la question AVANT d'écrire (#717).
        // 22 déc. 2026 : la même fonction pose ensuite la question des réglages d'une cible qui changent des notes.
        if (!(await _confirmerRetraitCiblesInscrites(r))) return;
        _configurerPratiqueParStandards(r, pratique);   // lot 1 « Par standards » (refus déjà relus plus haut)
    }

    poserSortCopieNonRecevableAssistant(pratique, r);   // #1176 : la règle d'une copie non recevable, choisie à l'assistant
    poserSortNonRemisAssistant(pratique, r);   // #738 : le non-remis d'une cumulative, choisi à l'assistant

    // Les réglages du parcours (l'inscription, la reprise, le niveau retenu), chacun dans le champ de la fiche, puis la
    // finalisation (sauvegarde + fermeture + notification + rafraîchissements).
    return _finaliserAvecLesReglagesDuParcours(r, pratique);
}

/** Les réponses de la construction « à sec » en cours, ou null. Voir `_neChangerQueCeQuiAChange`. */
let _reponsesASec = null;

/**
 * La méthode de calcul de chaque type (extrait tel quel de `creerPratiqueV2`). `denotation` : la note est un jugement
 * saisi (#318, moteur DEN-1). Tout autre type (la famille Standards, qui n'a plus qu'une voie depuis #443 ; la méthode
 * « par objectif » est retirée, #396) : la conversion de niveaux. « Par standards » pose la sienne plus loin.
 */
const _METHODE_DU_TYPE = { sommative: 'moyenne_ponderee', specifications: 'specifications', denotation: 'jugement_global' };

/** Un refus avant création : dit à l'écran, sauf pendant la construction à sec. Rien n'est écrit. */
function _direLeRefus(refus) {
    if (!_reponsesASec) notifications.erreur(refus);
}

/**
 * LES RÉGLAGES DU PARCOURS QUI S'ÉCRIVENT À CÔTÉ DE LA CONFIGURATION RECONSTRUITE (4 déc. 2026) — chacun dans le champ
 * que la fiche lit, par l'écrivain de la fiche :
 *   - l'inscription des résultats : `configuration.inscription` (`VueSimpleDonnees.ecrireInscription`) ;
 *   - la reprise : le bloc plat `jetons` (`VueSimpleDonnees.poserReprise`, le bloc que la fiche écrit en cochant « Activer ») ;
 *   - pour « Par standards », le niveau retenu : `configuration.niveauRetenu`.
 * RÈGLE 0 (celle de la fiche) : en modification, une réponse INCHANGÉE depuis l'ouverture n'écrit rien — la pratique
 * garde ce qu'elle porte. L'inscription figée (un résultat existe) et des jetons réglés ailleurs ne se réécrivent pas.
 * Changer le niveau retenu d'une pratique qui a des niveaux inscrits pose d'abord la question de la fiche.
 * Mute `pratique`. Rend false si l'enseignant·e a refusé la question (rien ne doit alors s'écrire).
 * @param {Object} r - les réponses @param {Object} pratique - l'objet reconstruit @param {?Object} existante
 * @returns {Promise<boolean>}
 */
async function _ecrireReglagesDuParcours(r, pratique, existante) {
    const ouverture = r._aOuverture || {};
    if (pratique.type === 'sommative' || pratique.type === 'standards') {
        _ecrireInscriptionDuParcours(r, ouverture, pratique, existante);
        _ecrireRepriseDuParcours(r, ouverture, pratique, existante);
        _ecrireRepriseCompteDuParcours(r, ouverture, pratique, existante);
    }
    if (pratique.type !== 'specifications' && pratique.type !== 'denotation') _ecrireDelaiDuParcours(r, ouverture, pratique, existante);
    return pratique.type !== 'cibles' || _ecrireNiveauRetenuDuParcours(r, ouverture, pratique, existante);
}

/** L'inscription : la réponse si elle a changé (et qu'aucun résultat ne la fige), sinon le champ que la pratique porte. */
function _ecrireInscriptionDuParcours(r, ouverture, pratique, existante) {
    const VSD = window.VueSimpleDonnees;
    const portee = existante && existante.configuration ? existante.configuration.inscription : undefined;
    const change = !!VSD && r.inscription !== undefined && r.inscription !== ouverture.inscription && !(existante && _inscriptionFigee());
    if (change) VSD.ecrireInscription(pratique.configuration, r.inscription);
    else if (portee !== undefined) pratique.configuration.inscription = portee;
}

/** 1.320 : le nombre de jetons de reprise répondu, de 1 à 20 ; un champ vide offre les reprises sans les compter (null). Plus de 1 posé d'avance. */
function _nombreDeReprisesRepondu(r) {
    const brut = String(r.nombreJetons == null ? '' : r.nombreJetons).trim();
    return brut === '' ? null : Math.max(1, Math.min(20, parseInt(brut, 10) || 1));
}

/** La reprise : le bloc de jetons de la fiche (écrivain de la vue simple) si la réponse a changé ; sinon, le nombre seul. */
function _ecrireRepriseDuParcours(r, ouverture, pratique, existante) {
    const VSD = window.VueSimpleDonnees;
    if (!VSD || r.repriseOfferte === undefined || (existante && VSD.jetonsReglesAilleurs(existante))) return;
    const nombre = _nombreDeReprisesRepondu(r);
    // Jetons séparés (7 déc. 2026) : la question de l'assistant est celle des jetons de REPRISE ; le nombre s'écrit dans
    // `nombreReprise`. Le délai n'est pas touché : 0 pour une reprise neuve (`blocRepriseDeclaree`), l'ancien `nombre`
    // pour un bloc d'avant, qui continue de valoir pour le délai.
    if (r.repriseOfferte !== ouverture.repriseOfferte) {
        pratique.jetons = VSD.poserReprise(existante || {}, r.repriseOfferte === 'oui').jetons;
        if (r.repriseOfferte === 'oui') pratique.jetons.nombreReprise = nombre;
        return;
    }
    // Comparé à ce que l'écran montrait à l'ouverture (le nombre relu, sinon le champ vide) : une reprise sans maximum
    // qu'on traverse sans toucher au champ reste sans maximum.
    const montre = ouverture.nombreJetons !== undefined ? Number(ouverture.nombreJetons) : null;
    const nombreChange = existante && existante.jetons && r.repriseOfferte === 'oui' && r.nombreJetons !== undefined
        && nombre !== montre;
    if (nombreChange) pratique.jetons = Object.assign({}, existante.jetons, { nombreReprise: nombre });
}

/** « Quel résultat compte après une reprise ? » (1.320) : la réponse si elle a changé, sinon ce que la pratique porte. */
function _ecrireRepriseCompteDuParcours(r, ouverture, pratique, existante) {
    const portee = existante && existante.configuration ? existante.configuration.repriseCompte : undefined;
    const change = r.repriseOfferte === 'oui' && r.repriseCompte !== undefined && r.repriseCompte !== ouverture.repriseCompte;
    if (change && r.repriseCompte === 'reprise') pratique.configuration.repriseCompte = 'reprise';
    else if (!change && portee !== undefined) pratique.configuration.repriseCompte = portee;
}

/**
 * Les jetons de délai (1.320), par l'écrivain de la démarche (`VueSimpleDonnees.poserJetons`) : le même bloc plat. Inchangés
 * depuis l'ouverture, ou réglés ailleurs : rien n'est réécrit. Les reprises restent ce que la pratique en dit déjà.
 */
function _ecrireDelaiDuParcours(r, ouverture, pratique, existante) {
    const VSD = window.VueSimpleDonnees;
    const texte = (v) => String(v == null ? '' : v).trim();
    const memes = ['jetonsDelaiNombre', 'jetonsDelaiDuree'].every((c) => texte(r[c]) === texte(ouverture[c]));
    if (!VSD || memes || r.jetonsDelaiNombre === undefined || (existante && VSD.jetonsReglesAilleurs(existante))) return;
    const porteur = { jetons: pratique.jetons || (existante && existante.jetons) || { actif: false } };   // sans réglage : aucun jeton, pas ceux du défaut
    const config = typeof window.configJetonsResolueDeLaPratique === 'function' ? window.configJetonsResolueDeLaPratique(porteur) : null;
    const offerte = pratique.type === 'cibles' ? !!(config && config.actif && config.reprise && config.reprise.nombre > 0) : r.repriseOfferte === 'oui';
    const pose = VSD.poserJetons(porteur, { delai: texte(r.jetonsDelaiNombre), duree: texte(r.jetonsDelaiDuree), offerte }, config).jetons;
    if (pose) pratique.jetons = pose;
}

/**
 * Le niveau retenu d'une pratique par standards (`configuration.niveauRetenu`, la règle de la fiche). En modification,
 * la question de la fiche est posée avant d'écrire ; un refus rend `false` et rien n'est écrit. Une pratique neuve qui
 * retient le meilleur niveau n'écrit rien : c'est la lecture sans réglage.
 */
async function _ecrireNiveauRetenuDuParcours(r, ouverture, pratique, existante) {
    const NC = window.NoteCibles;
    if (!NC || r.niveauRetenuCibles === undefined || r.niveauRetenuCibles === ouverture.niveauRetenuCibles) return true;
    const regle = r.niveauRetenuCibles === 'recents' ? NC.REGLES_RETENU.RECENT : NC.REGLES_RETENU.MEILLEUR;
    if (!existante) {
        if (regle === NC.REGLES_RETENU.RECENT) pratique.configuration.niveauRetenu = regle;
        return true;
    }
    const demander = window.confirmerChangementRegleRetenu;
    if (typeof demander === 'function' && !(await demander(existante.configuration, regle))) return false;
    pratique.configuration.niveauRetenu = regle;
    return true;
}

/** Les réglages du parcours, chacun dans le champ de la fiche, puis la sauvegarde. Un refus n'écrit rien. */
async function _finaliserAvecLesReglagesDuParcours(r, pratique) {
    const existante = _pratiqueEnModification();
    if (!(await _ecrireReglagesDuParcours(r, pratique, existante))) return;
    if (_reponsesASec) return existante ? _avecCeQueLaPratiqueGarde(pratique, existante, r) : null;   // à sec : l'objet, rien d'écrit
    const VSD = window.VueSimpleDonnees;
    const avant = existante && VSD ? VSD.repriseCompte(existante) : null;
    if (!(await finaliserCreationPratique(pratique))) return;
    // Comme la fiche (`suitesInscriptionMat`) : les cases qui portent déjà deux résultats sont marquées de nouveau.
    if (avant && VSD.repriseCompte(pratique) !== avant && window.VueSimple && window.VueSimple.remarquerLesReprises) window.VueSimple.remarquerLesReprises(pratique, VSD.repriseCompte(pratique));
}

/**
 * RÈGLE 0 ÉTENDUE À TOUT L'ENREGISTREMENT (retouche du 4 déc. 2026 au soir, décision de Cowork dite à Grégoire) — en
 * modification, aucun champ que l'assistant ne montre pas, ou dont la réponse n'a pas changé, n'est réécrit.
 * L'assistant reconstruit l'objet à neuf depuis ses réponses ; or relire une pratique en réponses perd ce que la fiche
 * a réglé (les poids des deux blocs, relus des modalités d'évaluation ; un nombre d'obligatoires ; un verrou…).
 * D'où : la MÊME construction est rejouée à sec sur les réponses telles que lues à l'ouverture (le témoin). Ce qui est
 * identique dans le témoin et dans l'objet des réponses actuelles n'a pas été changé par l'enseignant·e : la valeur
 * ENREGISTRÉE reste, telle quelle (absente si elle était absente). Seul ce qui diffère est écrit.
 * Sans témoin (pratique neuve, refus à sec) : l'objet tel quel, comme avant.
 * @param {Object} pratique - l'objet des réponses actuelles @param {Object} existante - l'objet enregistré
 * @returns {Promise<Object>} l'objet à écrire
 */
async function _neChangerQueCeQuiAChange(pratique, existante) {
    const ouverture = wizardState.reponsesALOuverture;
    if (!ouverture || !wizardState.modeEdition || _reponsesASec) return pratique;
    // La construction pose sur l'état de l'assistant ce qu'elle veut ranger avec la pratique : l'à-sec n'y touche pas.
    const etat = { ensemble: wizardState.ensembleCiblesAEcrire, echelle: wizardState.echelleDeDepart, grille: wizardState.grilleDeBase };
    let temoin = null;
    _reponsesASec = JSON.parse(JSON.stringify(ouverture));
    try {
        temoin = await creerPratiqueV2();
    } finally {
        _reponsesASec = null;
        wizardState.ensembleCiblesAEcrire = etat.ensemble; wizardState.echelleDeDepart = etat.echelle; wizardState.grilleDeBase = etat.grille;
    }
    if (!temoin) return pratique;
    temoin.dateCreation = pratique.dateCreation;   // l'horloge n'est pas une réponse : une pratique sans date reste sans date
    return _garderCeQuiNAPasChange(existante, temoin, pratique);
}

/**
 * La fusion de la règle 0 étendue, champ par champ : identique au témoin → la valeur enregistrée ; différent → la valeur
 * neuve. Les objets se descendent ; une liste se compare et se garde entière. Pure.
 */
function _garderCeQuiNAPasChange(enregistre, temoin, neuf) {
    const copie = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
    if (JSON.stringify(temoin) === JSON.stringify(neuf)) return copie(enregistre);
    const objet = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
    if (!objet(temoin) || !objet(neuf) || !objet(enregistre)) return copie(neuf);
    const fusion = {};
    for (const champ of new Set([...Object.keys(enregistre), ...Object.keys(neuf), ...Object.keys(temoin)])) {
        const valeur = _garderCeQuiNAPasChange(enregistre[champ], temoin[champ], neuf[champ]);
        if (valeur !== undefined) fusion[champ] = valeur;
    }
    return fusion;
}

/**
 * CE QU'UNE PRATIQUE DÉJÀ ENREGISTRÉE GARDE quand l'assistant la reconstruit (extrait tel quel de `sauvegarderPratique`,
 * 4 déc. 2026 au soir, pour que la construction à sec passe par les mêmes gardes). Mute et rend `pratique`.
 */
function _avecCeQueLaPratiqueGarde(pratique, existante, r) {
    // La construction réécrit dateCreation et force dansBibliotheque:true —
    // l'édition ne change ni la date de naissance, ni le statut de sidebar
    // (une maquette adoptée passe par « Adopter », pas par « Enregistrer »).
    if (existante.dateCreation) pratique.dateCreation = existante.dateCreation;
    if (existante.dansBibliotheque !== undefined) pratique.dansBibliotheque = existante.dansBibliotheque;
    // L'étape auteur peut être sautée en édition : ne jamais remplacer par du vide.
    if (!pratique.auteur && existante.auteur) pratique.auteur = existante.auteur;
    if (!pratique.etablissement && existante.etablissement) pratique.etablissement = existante.etablissement;
    conserverReglesRetirees(pratique, existante);
    conserverReglagesSansLecteur(pratique, existante);           // lot N6 (#900)
    conserverConfigurationSpecifications(pratique, existante);   // lot N4 (#854)
    conserverCeQueLAssistantNEditePas(pratique, existante);      // #938 (inspireDe, metadata_cc… compris)
    reglerLesDeuxBlocsDeLAssistant(pratique, existante);         // 29 nov. 2026 (calcul hybride unique)
    // 4 déc. 2026 : la question 3, changée sur une pratique à deux blocs, change la règle du bloc « Sélection », et elle seule.
    const regleChoisie = r._regleDuBlocSelection;
    const categories = pratique.configuration && pratique.configuration.categories;
    if (regleChoisie && categories && categories.actif && categories.selection) categories.selection.regle = regleChoisie;
    return pratique;
}

/** Les deux blocs (Sélection, Obligatoires) d'une pratique de type `standards` : extrait tel quel de `creerPratiqueV2`. */
function _categoriesStandardsDesReponses(estHybride, nbRetenus, modalites) {
    return {
        actif: true,
        selection: {
            nombreARetenir: _nombreRetenuDeLaSelection(estHybride, nbRetenus, modalites),
            ponderation: parseInt(modalites.categories?.selection?.ponderation) || 65
        },
        obligatoires: {
            nombre: parseInt(modalites.categories?.obligatoires?.nombre) || 2,
            ponderation: parseInt(modalites.categories?.obligatoires?.ponderation) || 35
        }
    };
}

/**
 * La configuration d'une pratique de type `standards`, telle que les RÉPONSES de l'assistant la donnent. Extraite de
 * `creerPratiqueV2` le 28 nov. 2026 (familles par réglages), mot pour mot : le récapitulatif en déduit la famille
 * (`pratiqueApercuDuRecapitulatif`) sur la même configuration que « Créer » écrit, sans seconde lecture des réponses.
 */
function _configurationStandardsDesReponses(r) {
    const modeSelection = r.modeSelectionPortfolio || 'n_meilleurs';
    const estHybride = modeSelection === 'hybride';

    // #900 (lot N6) : `varianteCalcul` n'est plus écrit — aucun lecteur depuis #435 (le moteur
    // ne route plus « par-objectifs »). Le mode de sélection est la seule commande.
    const configuration = {
        approcheEvaluation: r.approcheEvaluation,
        echelleId: r.echelleId || null,
        grilleId: r.grilleId || null
    };

    if (r.approcheEvaluation === 'par-artefacts') {
        // #133 : le wizard prime — retenus/min viennent des réponses
        // saisies, plus du SSOT global modalitesEvaluation (Primo n'écrase plus
        // ce que l'utilisateur tape). modalites reste lu ci-dessous pour les
        // catégories hybrides détaillées (la fiche de la pratique), non collectées ici.
        const modalites = db.getSync(cle('modalitesEvaluation'), null) || {};
        // 1.320 : le champ « Nombre à retenir » n'a plus de valeur de départ, et il est obligatoire dès que la règle retient
        // des résultats. Ce 7 ne sert donc plus qu'à une règle qui les compte TOUS, où aucun calcul ne le lit : gardé pour
        // ne pas changer la forme enregistrée (vrai, sans conséquence observable).
        const nbRetenus = parseInt(r.nbArtefactsRetenus) || 7;
        const minFormatif = parseInt(r.minAvantCalculFormatif) || 3;

        // Lot 5 des standards sans portfolio : ni `utiliser` ni `nombreTotal`, sans lecteur ; une pratique
        // qui les porte les garde (`conserverReglagesSansLecteur`).
        configuration.portfolio = {
            // Noms standardisés (cohérents avec pratiques-gestion.js)
            nombreARetenir: nbRetenus,
            methodeSelection: estHybride ? 'meilleurs' : (modeSelection === 'n_meilleurs' ? 'meilleurs' : modeSelection),
            minimumCompletion: minFormatif
        };
        // 🆕 #24 : Activer catégories automatiquement si hybride. #900 (lot N6) : le drapeau
        // `portfolio.hybride` n'est plus écrit — `categories.actif` est ce que le moteur lit
        // (`obtenirConfigCategories`, portfolio.js), et la relecture le lit aussi.
        if (estHybride || modalites.utiliserCategories === 'oui' || modalites.categories?.actif) {
            configuration.categories = _categoriesStandardsDesReponses(estHybride, nbRetenus, modalites);
        }
    }
    return configuration;
}

/**
 * Calcul hybride unique (29 nov. 2026) — LES TROIS RÉGLAGES DES DEUX BLOCS QUE L'ASSISTANT NE COLLECTE PAS : la règle du
 * bloc Sélection à deux blocs, la répartition du bloc Obligatoires et ce que vaut une production non remise. L'assistant
 * reconstruit `portfolio` et `categories` à neuf : sans ceci, rouvrir par l'assistant une pratique réglée dans la fiche
 * les effaçait, et sa note changeait sans qu'on l'ait demandé.
 *   - La pratique enregistrée avait déjà un bloc Obligatoires : ce bloc garde sa répartition et sa non-remise, telles
 *     que le calcul les LISAIT (une « Toutes » d'avant le lot reste « ignoree »).
 *   - Elle n'en avait pas, ou la pratique est NEUVE : une production non remise VAUT 0 une fois les notes finales
 *     cochées (décision 1 de Grégoire, 29 nov. 2026).
 *   - Les deux blocs avant et après : la règle du bloc Sélection reste.
 * Mute et rend `pratique`. Sans effet hors du type `standards`, ou sans bloc Obligatoires.
 * @param {Object} pratique - l'objet reconstruit par l'assistant
 * @param {?Object} existante - l'objet enregistré qu'il remplace, ou null pour une pratique neuve
 */
function reglerLesDeuxBlocsDeLAssistant(pratique, existante) {
    const modele = _modeleDeuxBlocsDeLaPratique(pratique);
    if (!modele || !modele.obligatoires) return pratique;
    const avant = _modeleDeuxBlocsDeLaPratique(existante);
    const blocAvant = avant ? avant.obligatoires : null;
    const configuration = pratique.configuration;
    const categories = configuration.categories || (configuration.categories = { actif: false });
    categories.obligatoires = Object.assign({}, categories.obligatoires, {
        repartition: blocAvant ? blocAvant.repartition : 'egales',
        nonRemise: blocAvant ? blocAvant.nonRemise : 'zero'
    });
    if (blocAvant && modele.rangement === 'categorie' && avant.rangement === 'categorie') {
        categories.selection.regle = avant.selection.regle;
    }
    // Le rangement propre à la pratique (29 nov. 2026, soir) : l'assistant ne le collecte pas, il reste. Sans cela, la
    // pratique rééditée retombait sur la catégorie des productions, et sa note pouvait changer.
    const rangementAvant = existante ? window.rangementPropreDeLaPratique(existante.configuration) : null;
    if (rangementAvant) categories.rangement = Object.assign({}, rangementAvant);
    return pratique;
}

/** Le modèle à deux blocs d'une pratique de type `standards` qui porte un portfolio ; null sinon (ou sans pratique). */
function _modeleDeuxBlocsDeLaPratique(pratique) {
    const configuration = pratique && pratique.configuration;
    if (!configuration || !configuration.portfolio) return null;
    const type = (typeof normaliserIdPratique === 'function') ? normaliserIdPratique(pratique.type) : pratique.type;
    return type === 'standards' ? window.lireModeleDeuxBlocs(configuration) : null;
}

/** Le badge du récapitulatif : l'entrée de `TYPE_BADGES` de la famille déduite de l'aperçu, ou « Indéterminé ». */
function badgeDuRecapitulatif(r, classification) {
    const familleDeduite = (typeof familleDeduiteDeLaPratique === 'function')
        ? familleDeduiteDeLaPratique(pratiqueApercuDuRecapitulatif(r, classification)) : null;
    return (familleDeduite && TYPE_BADGES[familleDeduite.cle])
        || { code: '?', classe: 'indetermine', label: 'Indéterminé', description: '' };
}

/**
 * Familles par réglages (28 nov. 2026) — L'APERÇU de la pratique que le récapitulatif s'apprête à créer, pour en déduire
 * la famille (`familleDeduiteDeLaPratique`, registre) : son type, sa sélection, ses jetons. Un modèle adopté : le modèle
 * lui-même (il est cloné tel quel). En création, les jetons sont refusés (`poserJetonsRefusesSiAucunReglage`) ; en
 * modification, la pratique garde ceux qu'elle porte. Lecture seule, rien n'est écrit.
 */
function pratiqueApercuDuRecapitulatif(r, classification) {
    if (r._modeleAdopte && r._gabaritSource) return r._gabaritSource;
    const type = classification && classification.type;
    const existante = (wizardState.modeEdition && wizardState.pratiqueId)
        ? (db.getSync(cle('pratiquesConfigurables'), null) || []).find(p => p && p.id === wizardState.pratiqueId) : null;
    const configuration = type === 'standards' ? _configurationStandardsDesReponses(r) : {};
    // Une pratique neuve : les jetons sont refusés, sauf si le parcours offre une reprise (le bloc que la fiche écrit).
    if (!existante) return { type, configuration, jetons: r.repriseOfferte === 'oui' ? _blocRepriseDeclaree() : { actif: false } };
    const jetonsDeLaConfiguration = existante.configuration && existante.configuration.jetons;
    if (jetonsDeLaConfiguration) configuration.jetons = jetonsDeLaConfiguration;
    return { type, configuration, config: existante.config, jetons: existante.jetons };
}

/**
 * Les refus qui empêchent la création, AVANT toute écriture. Une réponse gardée d'un aller-retour dans l'assistant ne
 * passe pas sans eux.
 * - Bug 31 mai : une pratique PAN-Standards calcule par conversion de niveaux (IDME) → elle DOIT avoir une échelle.
 *   SOM (moyenne pondérée) et SPE (seuils) n'utilisent pas d'échelle IDME → non bloqués.
 * - Lot 1 « Par standards » (21 nov. 2026) : les refus d'`EnsemblesCibles` (aucune cible ; une cible sans étiquette ;
 *   un poids nul ou négatif ; aucune échelle ; aucun niveau « sans donnée »), le premier en mots.
 * @returns {string|null}
 */
function _motifRefusAvantCreation(typeFinal, r) {
    if (typeFinal === 'standards' && !r.echelleId) {
        return 'Choisis une échelle de performance (IDME) avant de créer cette pratique hybride. Reviens à l\'étape « Échelle de performance ».';
    }
    if (typeFinal !== 'cibles') return null;
    const motifs = window.EnsemblesCibles.motifsRefus({ cibles: r.ciblesStandards, echelle: echelleDuWizard(r.echelleId), niveauSansDonnee: r.niveauSansDonnee });
    return motifs[0] || null;
}

/**
 * Lot 2 de la pratique « Par standards » (21 nov. 2026) — LA QUESTION AVANT DE RETIRER UNE CIBLE QUI PORTE DES NIVEAUX
 * INSCRITS (le patron de #717). En modification seulement : les cibles rangées absentes de la nouvelle liste, et leurs
 * inscriptions non annulées (`InscriptionsCibles.ciblesRetireesInscrites`). Les inscriptions ne sont PAS effacées : la cible
 * cesse d'être montrée au tableau. Le codex n'est pas proposé ici (rien ne s'efface ; la phrase du codex pour « cibles » dit
 * « les efface pour de bon », ce qui serait faux). Rien à demander → vrai.
 * UN CRITÈRE retiré ou réécrit ne pose pas de question : chaque inscription garde le texte des critères qu'elle a jugés
 * (`criteres: [{ id, texte, essentiel, respecte }]`), et aucun calcul ne lit les coches (choix de Grégoire, 21 nov. 2026).
 * Mots PROPOSÉS (TEXTES-2026-11-21-par-standards-lot-2.md, W1 à W4).
 * @returns {Promise<boolean>} vrai si l'assistant peut écrire
 */
async function _confirmerRetraitCiblesInscrites(r) {
    return (await _confirmerLeRetraitSeul(r)) && (await _confirmerReglagesDesCibles(r));
}

async function _confirmerLeRetraitSeul(r) {
    if (!wizardState.modeEdition || !wizardState.pratiqueId || !window.InscriptionsCibles) return true;
    const existante = (db.getSync(cle('pratiquesConfigurables'), null) || []).find(p => p.id === wizardState.pratiqueId);
    const ensembleId = existante && existante.configuration && existante.configuration.ensembleCiblesId;
    const ensemble = ensembleId ? window.EnsemblesCibles.lireParId(ensembleId) : null;
    if (!ensemble) return true;
    const IC = window.InscriptionsCibles;
    const retraits = IC.ciblesRetireesInscrites(IC.lireToutes(), ensembleId, ensemble.cibles,
        window.EnsemblesCibles.normaliserCibles(r.ciblesStandards));
    // La question est partagée avec la vue simple (21 nov. 2026) : `InscriptionsCibles.questionRetraitCibles`, mots inchangés.
    const q = IC.questionRetraitCibles(retraits);
    if (!q) return true;
    if (window.uiDialogues && typeof window.uiDialogues.confirmerAction === 'function') {
        return !!(await window.uiDialogues.confirmerAction({ titre: q.titre, message: q.message,
            preformate: true, texteConfirmer: q.texteConfirmer, variante: 'danger' }));
    }
    return confirm(q.message);
}

/**
 * Relevé par cible, lots A et B (22 déc. 2026) — LA QUESTION AVANT DE CHANGER LA RÈGLE OU LA JUMELLE D'UNE CIBLE QUAND
 * DES NOTES CHANGENT (le patron de « Changer la règle change des notes », `confirmerChangementRegleRetenu`). En
 * modification seulement ; le compte vient du calcul lui-même (`NoteCibles.notesQuiChangentParCible`). Aucune note ne
 * change : pas de question. Mots PROPOSÉS (`NoteCibles.TEXTES_REGLE.confirmationCibles`).
 * @returns {Promise<boolean>} vrai si l'assistant peut écrire
 */
async function _confirmerReglagesDesCibles(r) {
    const NC = window.NoteCibles;
    if (!wizardState.modeEdition || !wizardState.pratiqueId || !NC || typeof NC.notesQuiChangentParCible !== 'function') return true;
    const existante = (db.getSync(cle('pratiquesConfigurables'), null) || []).find(p => p.id === wizardState.pratiqueId);
    if (!existante || !existante.configuration) return true;
    const n = NC.notesQuiChangentParCible(existante.configuration, r.ciblesStandards).nombre;
    if (n === 0) return true;
    const T = NC.TEXTES_REGLE.confirmationCibles;
    if (window.uiDialogues && typeof window.uiDialogues.confirmerAction === 'function') {
        return !!(await window.uiDialogues.confirmerAction({ titre: T.titre, message: T.texte(n), texteConfirmer: T.changer, texteAnnuler: T.garder }));
    }
    return confirm(T.titre + '\n\n' + T.texte(n));
}

/**
 * Lot 1 de la pratique « Par standards » (21 nov. 2026) — la méthode et la configuration de la pratique, et l'ensemble de
 * cibles à ranger avec elle (`finaliserCreationPratique` l'écrit AVANT la pratique). En modification, l'ensemble garde
 * son identité : la pratique le désigne déjà. (Lot 2 : retirer une cible qui porte des niveaux inscrits pose la question
 * avant d'écrire, `_confirmerRetraitCiblesInscrites`.) Mute `pratique`.
 */
function _configurerPratiqueParStandards(r, pratique) {
    const existante = (wizardState.modeEdition && wizardState.pratiqueId)
        ? (db.getSync(cle('pratiquesConfigurables'), null) || []).find(p => p.id === wizardState.pratiqueId) : null;
    const ensembleId = (existante && existante.configuration && existante.configuration.ensembleCiblesId)
        || genererIdUnique('ENSC_');
    wizardState.ensembleCiblesAEcrire = { id: ensembleId, coursId: r.coursCibles || null, cibles: window.EnsemblesCibles.normaliserCibles(r.ciblesStandards) };
    // La méthode arrêtée au lot 0 ; aucun moteur ne la calcule encore (lot 4). Elle remplace le repli de la chaîne des méthodes.
    pratique.calcul_note = { methode: 'niveaux_par_cible' };
    pratique.configuration = {
        type: 'cibles',
        ensembleCiblesId: ensembleId,
        echelleId: r.echelleId,
        niveauSansDonnee: String(r.niveauSansDonnee)
    };
    // Née du « Modèle par standards » : sa provenance, et les jetons éteints comme pour toute pratique installée d'un
    // modèle (décision du 29 oct. 2026). Le double seuil n'est pas écrit : absent, il est éteint (`NoteCibles`).
    if (r._modeleParStandards && !existante) {
        pratique.inspireDe = { sourceId: MODELE_PAR_STANDARDS.id, nom: MODELE_PAR_STANDARDS.nom };
        pratique.jetons = { actif: false };
    }
}

/**
 * L'auteur de la copie d'un modèle adopté : celui du récapitulatif, sinon celui du modèle. Neuvième parcours (8 nov. 2026,
 * nuit) — trois modèles portent l'auteur « Demo Labo Codex », qui est AUSSI le marqueur d'un item de la démo
 * (`BibliothequeUI.estItemDemo`, #692). Sans auteur au récapitulatif (aucun profil d'enseignant·e), la copie le gardait :
 * hors démo, elle manquait au menu de Conception › Pratiques. La copie n'est pas un item de la démo : elle perd ce
 * marqueur. Le stock déjà écrit n'est pas touché.
 */
function auteurDeLaCopie(clone, auteurRecap) {
    if (auteurRecap) return auteurRecap;
    const marqueDemo = window.BibliothequeUI && BibliothequeUI.estItemDemo(clone) && clone.isDemo !== true;
    return marqueDemo ? '' : clone.auteur;
}

/**
 * Finalise la création d'une pratique : sauvegarde puis fermeture, notification et
 * rafraîchissement des vues. Partagée par le parcours « décrire » (reconstruction
 * depuis les réponses) et l'adoption d'un modèle (#319 Lot 2 a7, clone du gabarit).
 * @param {Object} pratique - Objet pratique prêt à être persisté
 */
async function finaliserCreationPratique(pratique) {
    // Lot E1 (D3) : le mode est lu AVANT la fermeture, qui le remet à « création ».
    const enModification = wizardState.modeEdition === true;

    // Lot E1 : la grille de base proposée par l'assistant n'entre en base qu'ici, et
    // seulement si la pratique la retient.
    const grilleDeBase = wizardState.grilleDeBase;
    if (grilleDeBase && pratique.configuration && pratique.configuration.grilleId === grilleDeBase.id) {
        const ecrite = await modifierEtAnnoncer(cle('grillesTemplates'), (lues) => {
            const grilles = lues || [];
            return grilles.some(g => g.id === grilleDeBase.id) ? grilles : grilles.concat([grilleDeBase]);
        }, [], { geste: 'Créer la pratique', discret: true }).catch(() => undefined);
        if (!ecrite) return;
        wizardState.grilleDeBase = null;
    }

    // Lot 1 « Par standards » : l'échelle de départ et l'ensemble de cibles, AVANT la pratique qui les désigne.
    if (!(await _ecrireCeQueDesigneLaPratique(pratique, enModification))) return;

    // Jetons par défaut (décision de Grégoire, 29 oct. 2026) : une pratique CRÉÉE sans réglage de jetons les refuse
    // explicitement. Seule une Spécifications pose la question ; les autres familles en naissaient sans réglage, donc
    // avec les jetons du défaut. En modification, rien : la pratique enregistrée garde ce qu'elle fait.
    if (!enModification) window.poserJetonsRefusesSiAucunReglage(pratique);

    // Un échec : le témoin l'a dit ; l'assistant reste ouvert, rien n'est perdu.
    if (!(await sauvegarderPratique(pratique))) return;
    window.mesurerGeste?.('Pratique configurée');

    // Fermer le wizard
    fermerWizardV2();

    // D3 : l'assistant disait « créée » même en modification.
    notifications.succes(enModification
        ? `Pratique «\u00a0${pratique.nom}\u00a0» mise à jour.`
        : `Pratique «\u00a0${pratique.nom}\u00a0» créée.`);

    // Rafraîchir l'interface si nécessaire
    if (typeof chargerPratiques === 'function') {
        chargerPratiques();
    }

    // 🆕 FIX (20 jan 2026) : Rafraîchir aussi la sidebar de Construction > Pratiques
    if (typeof afficherListePratiquesMateriel === 'function') {
        afficherListePratiquesMateriel();
    }

    // 🆕 Bug 31 mai : rafraîchir AUSSI le select « Pratique de notation » de
    // l'assemblage groupe-cours. La sidebar était rafraîchie mais pas les dropdowns
    // d'assemblage → une pratique fraîchement créée restait invisible dans
    // « Modifier le groupe-cours » jusqu'au rechargement du formulaire.
    if (typeof window.populerDropdownsAssemblageV2 === 'function') {
        window.populerDropdownsAssemblageV2();
    }
    return true;
}

/**
 * Lot 1 « Par standards » (21 nov. 2026) : l'échelle de départ proposée n'entre en base qu'ici, et seulement si la
 * pratique la retient ; puis l'ensemble de cibles, que la pratique désigne. Les deux AVANT la pratique : une pratique
 * n'est jamais écrite en désignant un ensemble ou une échelle qui n'existent pas. Un échec : faux, et rien de plus
 * n'est écrit.
 * @returns {Promise<boolean>}
 */
async function _ecrireCeQueDesigneLaPratique(pratique, enModification) {
    const configuration = pratique.configuration || {};
    const echelleDeDepart = wizardState.echelleDeDepart;
    if (echelleDeDepart && configuration.echelleId === echelleDeDepart.id) {
        const ecrite = await modifierEtAnnoncer(cle('echellesTemplates'), (lues) => {
            const echelles = lues || [];
            return echelles.some(e => e && e.id === echelleDeDepart.id) ? echelles : echelles.concat([echelleDeDepart]);
        }, [], { geste: 'Créer la pratique', discret: true }).catch(() => undefined);
        if (!ecrite) return false;
        wizardState.echelleDeDepart = null;
    }
    const ensembleCibles = wizardState.ensembleCiblesAEcrire;
    if (ensembleCibles && configuration.ensembleCiblesId === ensembleCibles.id) {
        const ecrit = await window.EnsemblesCibles.enregistrer(ensembleCibles,
            { geste: enModification ? 'Appliquer à la pratique' : 'Créer la pratique' });
        if (!ecrit) return false;
        wizardState.ensembleCiblesAEcrire = null;
    }
    return true;
}

/**
 * E3 (décision de Grégoire, 28 oct. 2026, 14 h 45) — EN HYBRIDE, « Nombre d'artefacts retenus pour la note finale »
 * EST le N des meilleures (les obligatoires s'y ajoutent). Avant : lu de `modalitesEvaluation`, sinon 4, et la réponse
 * de l'assistant ignorée (STD-H2 du banc du 28 oct.). Hors hybride (catégories activées par les modalités), inchangé.
 * Une pratique déjà créée garde son nombre : rien n'est réécrit (voir `_nombreRetenuARelire`).
 */
function _nombreRetenuDeLaSelection(estHybride, nbRetenus, modalites) {
    if (estHybride) return nbRetenus;
    return parseInt(modalites.categories?.selection?.nombreARetenir) || 4;
}

/**
 * E3 — rouvrir une hybride montre le N que le calcul lit (`categories.selection.nombreARetenir`), pour que
 * ré-enregistrer ne le change pas ; ailleurs, `portfolio.nombreARetenir`, comme avant.
 */
function _nombreRetenuARelire(config, modeSelection) {
    const nSelection = config.categories?.selection?.nombreARetenir;
    if (modeSelection === 'hybride' && typeof nSelection === 'number') return nSelection;
    return config.portfolio.nombreARetenir;
}

/**
 * #903 — UNE PRATIQUE DÉJÀ ENREGISTRÉE GARDE CE QU'ELLE PORTE (limite de Grégoire du
 * 20 sept. 2026 : « Je ne veux pas qu'on efface des données de façon irréversible »).
 * L'assistant reconstruit l'objet à neuf et ne connaît plus le plafonnement, le
 * remplacement ni le déclaratif des reprises : sans ce passage, rouvrir puis enregistrer
 * les effacerait. Ils passent donc TELS QUELS de `existante` à `pratique` — aucun calcul
 * ne les lit (mesuré au lot 29 et remesuré le 21 sept.). Mute et rend `pratique`.
 * @param {Object} pratique - l'objet reconstruit par l'assistant
 * @param {Object} existante - l'objet enregistré qu'il remplace
 * @returns {Object} pratique
 */
function conserverReglesRetirees(pratique, existante) {
    if (!pratique || !existante) return pratique;
    const clone = (v) => JSON.parse(JSON.stringify(v));
    const avant = existante.configuration || {};

    // Le déclaratif des reprises d'un portfolio Standards.
    if (pratique.type === 'standards' && pratique.configuration && pratique.configuration.portfolio
        && avant.portfolio && avant.portfolio.reprisesPermises !== undefined) {
        pratique.configuration.portfolio.reprisesPermises = clone(avant.portfolio.reprisesPermises);
    }
    if (pratique.type !== 'sommative' || existante.type !== 'sommative') return pratique;

    pratique.configuration = pratique.configuration || {};
    if (avant.reprises !== undefined) pratique.configuration.reprises = clone(avant.reprises);
    if (avant.remplacement !== undefined) pratique.configuration.remplacement = clone(avant.remplacement);
    const plafonnements = (avant.conditions_speciales || []).filter(c => c && c.type === 'plafonnement');
    if (plafonnements.length > 0) {
        pratique.configuration.conditions_speciales =
            (pratique.configuration.conditions_speciales || []).concat(clone(plafonnements));
    }

    // Les clés des règles : l'ordre enregistré est gardé, et « aucune » ne cohabite pas
    // avec une règle que la pratique porte encore.
    const fusionner = (nouvelles, anciennes) => {
        if (!Array.isArray(anciennes) || !anciennes.some(k => REGLES_SOMMATIVES_RETIREES.includes(k))) return nouvelles;
        const base = (Array.isArray(nouvelles) ? nouvelles : []).filter(k => k !== 'aucune');
        return anciennes.filter(k => REGLES_SOMMATIVES_RETIREES.includes(k) || base.includes(k))
            .concat(base.filter(k => !anciennes.includes(k)));
    };
    const cochees = pratique.reglesSpeciales;
    const reglesSpeciales = fusionner(cochees, existante.reglesSpeciales);
    if (reglesSpeciales !== undefined) pratique.reglesSpeciales = reglesSpeciales;
    // #900 (lot N6) : l'assistant n'écrit plus le doublon `configuration.reglesSommatives` ; une
    // pratique qui le porte le garde, fusionné avec les MÊMES cases cochées que `reglesSpeciales`.
    if (avant.reglesSommatives !== undefined) {
        const reglesSommatives = fusionner(cochees, avant.reglesSommatives);
        if (reglesSommatives !== undefined) pratique.configuration.reglesSommatives = reglesSommatives;
    }

    // La variante suivait la première règle cochée (remplacement > verrou > portfolio >
    // plafonnement) : elle reste ce qu'elle était tant que sa règle est toujours portée.
    const portees = pratique.reglesSpeciales || [];
    if (portees.includes('remplacement')) pratique.variante = 'progressive';
    else if (portees.includes('plafonnement') && pratique.variante === 'classique') pratique.variante = 'plafonnement';
    else if (portees.includes('portfolio') && pratique.variante === 'classique') pratique.variante = 'portfolio';   // E2
    return pratique;
}

/**
 * #900 (lot N6, 23 sept. 2026) — LES RÉGLAGES SANS LECTEUR QU'UNE PRATIQUE PORTE DÉJÀ RESTENT.
 * L'assistant n'écrit plus « Afficher le rang », « Afficher la moyenne du groupe », le portfolio d'une
 * sommative (nombre d'artefacts, qualitatif) ni `portfolio.decouplerPN` : aucun écran ni calcul ne les lit.
 * Une pratique qui les porte les garde à la réédition (limite de Grégoire du 20 sept. : on cesse d'écrire, on
 * n'efface pas) — tels quels, puisque plus rien ne les édite. `varianteCalcul` (projection du mode de sélection,
 * lue seulement par l'avertissement « par-objectifs ») passe aussi tel quel. `portfolio.hybride` est à part : le
 * formulaire, son badge et la relecture le lisent encore (en « ou » avec `categories.actif`) — gardé figé, il
 * ferait rouvrir en « hybride » une pratique qu'on vient d'en sortir. Il n'est plus créé ; une pratique qui le
 * porte le garde ALIGNÉ sur `categories.actif`, ce que le moteur calcule. Mute et rend `pratique`.
 * @param {Object} pratique - l'objet reconstruit par l'assistant
 * @param {Object} existante - l'objet enregistré qu'il remplace
 * @returns {Object} pratique
 */
function conserverReglagesSansLecteur(pratique, existante) {
    if (!pratique || !existante) return pratique;
    const canon = (t) => (typeof normaliserIdPratique === 'function' ? normaliserIdPratique(t) : t);
    if (canon(pratique.type) !== canon(existante.type)) return pratique;
    const clone = (v) => JSON.parse(JSON.stringify(v));
    const avant = existante.configuration || {};
    pratique.configuration = pratique.configuration || {};
    if (pratique.type === 'sommative') {
        for (const cle of ['afficherRang', 'afficherMoyenneGroupe', 'portfolio']) {
            if (avant[cle] !== undefined && pratique.configuration[cle] === undefined) pratique.configuration[cle] = clone(avant[cle]);
        }
    } else if (pratique.type === 'standards') {
        if (avant.varianteCalcul !== undefined) pratique.configuration.varianteCalcul = clone(avant.varianteCalcul);
        const portfolio = pratique.configuration.portfolio;
        if (portfolio && avant.portfolio) {
            for (const champ of ['decouplerPN', 'utiliser', 'nombreTotal']) {   // lot 5 : `utiliser`, `nombreTotal`
                if (avant.portfolio[champ] !== undefined) portfolio[champ] = clone(avant.portfolio[champ]);
            }
            if (avant.portfolio.hybride !== undefined) portfolio.hybride = !!(pratique.configuration.categories && pratique.configuration.categories.actif);
        }
    }
    return pratique;
}

/** Les seuils que le moteur des spécifications applique à une pratique qui n'en porte pas (`PratiquePanSpecifications`). */
const SEUILS_SPECIFICATIONS_SANS_REGLAGE = Object.freeze({ reussite: 60, excellence: 80 });

/**
 * #1193 (décision de Grégoire, 10 déc. 2026, 7 h 22) — LES SEUILS D'UNE PRATIQUE PAR SPÉCIFICATIONS NEUVE, ceux de
 * l'échelle de départ de la bibliothèque du trimestre (`ECHELLE_IDME_DEPART`) : le minimum du niveau qui porte son seuil
 * minimal de réussite et celui du niveau qui porte son seuil de maîtrise ; une échelle de départ semée avant le 27 nov.,
 * restée sans seuils, se lit à D et M (même lecture que `contexte-qualification.js` : 65 et 75 sur celle-là, 60 et 75 sur
 * une échelle semée depuis le 29 nov.). Un seuil qu'elle ne dit pas garde le défaut du moteur. Lecture seule.
 * ⚠ Pas l'échelle des copies du groupe (les repères de P) : l'assistant ne lit pas la source de P (banc B4 du
 * 27 nov., `echelle-de-depart-deux-seuils`), et une pratique neuve n'a pas encore de copies.
 * @returns {{reussite:number, excellence:number}}
 */
function seuilsDeDepartSpecifications() {
    const echelles = (typeof db !== 'undefined' && typeof cle === 'function') ? (db.getSync(cle('echellesTemplates'), []) || []) : [];
    const depart = echelles.find((ech) => ech && ech.id === 'ECHELLE_IDME_DEPART');
    const sansSeuils = !!depart && !depart.seuilSuffisance && !depart.seuilMaitrise;
    const minDuCode = (code) => {
        const niveau = (code && depart && Array.isArray(depart.niveaux))
            ? depart.niveaux.find((n) => n && String(n.code).trim().toUpperCase() === String(code).trim().toUpperCase()) : null;
        return (niveau && Number.isFinite(Number(niveau.min))) ? Number(niveau.min) : null;
    };
    const reussite = minDuCode(sansSeuils ? 'D' : depart && depart.seuilSuffisance);
    const excellence = minDuCode(sansSeuils ? 'M' : depart && depart.seuilMaitrise);
    return {
        reussite: reussite !== null ? reussite : SEUILS_SPECIFICATIONS_SANS_REGLAGE.reussite,
        excellence: excellence !== null ? excellence : SEUILS_SPECIFICATIONS_SANS_REGLAGE.excellence
    };
}

/**
 * #1193 — les deux seuils écrits dans la configuration d'une spécification : ceux de l'écran ; sans réponse, ceux de
 * l'échelle de départ. Ils ne touchent pas la note (paliers des forfaits) : ils règlent la priorité des travaux manquants
 * et le pattern du suivi (`PratiquePanSpecifications`).
 * @param {Object} configuration - mutée
 * @param {Object} r - les réponses de l'assistant
 */
function poserSeuilsSpecificationsAssistant(configuration, r) {
    const depart = seuilsDeDepartSpecifications();
    const reussite = parseInt(r.seuilReussiteSpe);
    const excellence = parseInt(r.seuilExcellenceSpe);
    configuration.seuilReussite = Number.isFinite(reussite) ? reussite : depart.reussite;
    configuration.seuilExcellence = Number.isFinite(excellence) ? excellence : depart.excellence;
}

/**
 * #1193 — rouvrir une spécification montre les seuils que le moteur lui applique : les siens, ou, sans eux, ses défauts
 * de toujours (60 et 80), pas ceux de l'échelle. Ré-enregistrer les écrit tels quels : aucune lecture du suivi ne bouge.
 * @param {Object} config - la configuration enregistrée
 * @returns {{seuilReussiteSpe:number, seuilExcellenceSpe:number}}
 */
function lireSeuilsSpecificationsAssistant(config) {
    return {
        seuilReussiteSpe: (typeof config.seuilReussite === 'number') ? config.seuilReussite : SEUILS_SPECIFICATIONS_SANS_REGLAGE.reussite,
        seuilExcellenceSpe: (typeof config.seuilExcellence === 'number') ? config.seuilExcellence : SEUILS_SPECIFICATIONS_SANS_REGLAGE.excellence
    };
}

/**
 * Lot N4 (#854, volet spécifications, 23 sept. 2026) — UNE SPÉCIFICATION ROUVERTE GARDE SA CONFIGURATION.
 * L'assistant reconstruit `configuration` à neuf avec ce qu'il sait éditer (seuil, jetons, modèle de forfaits) ;
 * les types de productions et les forfaits — le palier d'échec compris — se règlent ailleurs (formulaire de
 * gestion) et disparaissaient au premier enregistrement. On part donc de la configuration ENREGISTRÉE et on n'y
 * remplace que ce que l'assistant gère, à la place où chaque clé se trouvait : rouvrir puis enregistrer sans
 * rien toucher rend la même configuration, à l'octet.
 * - Le seuil s'écrit sous `seuilAcceptable`, le nom que le moteur lit (#935, lot N6). Une pratique ancienne qui
 *   porte `seuilAcceptabilite` le garde (aucune conversion en base) : le moteur, le formulaire et l'assistant
 *   lisent `seuilAcceptable` d'abord, il cesse d'être lu dès que le nom unique est écrit.
 * - Des jetons « désactivés » ne s'ajoutent pas à une pratique qui n'en portait pas.
 * Mute et rend `pratique`.
 * @param {Object} pratique - l'objet reconstruit par l'assistant
 * @param {Object} existante - l'objet enregistré qu'il remplace
 * @returns {Object} pratique
 */
function conserverConfigurationSpecifications(pratique, existante) {
    if (!pratique || !existante || pratique.type !== 'specifications' || existante.type !== 'specifications') return pratique;
    const avant = JSON.parse(JSON.stringify(existante.configuration || {}));
    const neuve = Object.assign({}, pratique.configuration || {});
    if (avant.jetons === undefined && neuve.jetons && neuve.jetons.activer !== true) delete neuve.jetons;
    pratique.configuration = Object.assign(avant, neuve);
    return pratique;
}

/**
 * #938 (10 oct. 2026) — L'ASSISTANT GARDE CE QU'IL N'ÉDITE PAS.
 * Il reconstruit l'objet à neuf ; tout champ réglé ailleurs (formulaire de gestion, partage CC) partait au premier
 * enregistrement. Mesuré par le vrai code, une pratique passée au formulaire puis rouverte par l'assistant perdait :
 * le bloc plat `jetons` (sommative, standards, dénotation — le moteur le lit en dernier recours), `affichageNote`
 * (lu par l'évaluation : note en lettre), `configuration.notesFinales` (lu par le calcul de la note finale), et les
 * catégories inactives d'une Standards. On nomme donc ce que l'assistant ÉDITE ; le reste de la pratique enregistrée
 * passe tel quel. S'il édite un champ, sa valeur l'emporte, même absente (une règle décochée, un seuil vidé).
 * - Les jetons : l'assistant n'écrit que `configuration.jetons`, et seulement pour une spécification ; le moteur le lit
 *   AVANT le bloc plat du formulaire. Aucun conflit : chacun garde le sien, le moteur tranche comme avant.
 * - La configuration ne passe que si la famille ne change pas : celle d'une autre famille ne s'applique pas.
 *   Les spécifications ont déjà leur passage (`conserverConfigurationSpecifications`, lot N4).
 * - Les catégories d'une Standards : leur absence dit « inactives ». Un bloc enregistré inactif reste ; un bloc actif
 *   que l'assistant n'écrit plus a été désactivé par lui (sortie du mode hybride) et ne revient pas.
 * Mute et rend `pratique`.
 * @param {Object} pratique - l'objet reconstruit par l'assistant
 * @param {Object} existante - l'objet enregistré qu'il remplace
 * @returns {Object} pratique
 */
// Bloc 9 (15 oct. 2026) : `seuils` et `nbEvaluationsPrevues` n'y sont plus — l'assistant ne les
// écrit plus ; une pratique rouverte garde les siens, rien n'est effacé.
const CHAMPS_EDITES_PAR_L_ASSISTANT = ['id', 'nom', 'auteur', 'etablissement', 'description', 'discipline', 'type',
    'variante', 'pratiques', 'dansBibliotheque', 'dateCreation', 'configuration', 'calcul_note', 'reglesSpeciales'];
const CONFIGURATION_EDITEE_PAR_L_ASSISTANT = {
    // `inscription` (4 déc. 2026) : écrite par `_ecrireReglagesDuParcours`, qui garde celle de la pratique si rien n'a changé.
    // `repriseCompte` (1.320) : de même, par `_ecrireRepriseCompteDuParcours`.
    sommative: ['conditions_speciales', 'inscription', 'repriseCompte'],
    standards: ['approcheEvaluation', 'echelleId', 'grilleId', 'portfolio', 'categories', 'inscription', 'repriseCompte'],
    denotation: ['type', 'modeDEN', 'objectifs', 'suggestion', 'echelleId', 'grilleId'],
    cibles: ['type', 'ensembleCiblesId', 'echelleId', 'niveauSansDonnee']   // lot 1 « Par standards »
};
function conserverCeQueLAssistantNEditePas(pratique, existante) {
    if (!pratique || !existante) return pratique;
    const clone = (v) => JSON.parse(JSON.stringify(v));
    for (const champ of Object.keys(existante)) {
        if (!CHAMPS_EDITES_PAR_L_ASSISTANT.includes(champ) && pratique[champ] === undefined && existante[champ] !== undefined) {
            pratique[champ] = clone(existante[champ]);
        }
    }
    const canon = (t) => (typeof normaliserIdPratique === 'function' ? normaliserIdPratique(t) : t);
    const editee = CONFIGURATION_EDITEE_PAR_L_ASSISTANT[canon(pratique.type)];
    const avant = existante.configuration;
    if (!editee || canon(pratique.type) !== canon(existante.type) || !avant) return pratique;
    pratique.configuration = pratique.configuration || {};
    for (const champ of Object.keys(avant)) {
        if (!editee.includes(champ) && pratique.configuration[champ] === undefined && avant[champ] !== undefined) {
            pratique.configuration[champ] = clone(avant[champ]);
        }
    }
    if (canon(pratique.type) === 'standards' && pratique.configuration.categories === undefined
        && avant.categories && avant.categories.actif !== true) {
        pratique.configuration.categories = clone(avant.categories);
    }
    return pratique;
}

/**
 * Sauvegarde la pratique dans le stockage
 * 🆕 FIX (20 jan 2026) : Sauvegarde robuste avec vérification
 * @param {Object} pratique - Objet pratique à sauvegarder
 * @returns {boolean} true si l'écriture a eu lieu (lot E1 : le témoin dit l'échec)
 */
async function sauvegarderPratique(pratique) {
    // Récupérer les pratiques existantes
    let pratiques = db.getSync(cle('pratiquesConfigurables'), null) || [];

    // Mise à jour ou ajout
    const index = pratiques.findIndex(p => p.id === pratique.id);
    if (index >= 0) {
        // CO-01 (Bloquant, audit Conception 20-21 août 2026) : l'édition wizard
        // reconstruit l'objet à neuf — on FUSIONNE l'enveloppe que l'assistant ne
        // sait pas éditer, au lieu de la détruire. Invariant CC (SPEC D §3.1) :
        // inspireDe n'est JAMAIS effacé. #938 : l'enveloppe n'est plus une liste de
        // quatre champs, c'est tout ce que l'assistant n'édite pas (plus bas).
        const existante = pratiques[index];
        _avecCeQueLaPratiqueGarde(pratique, existante, wizardState.reponses);
        // Retouche du 4 déc. au soir : seul ce que l'enseignant·e a changé est écrit ; le reste garde la valeur enregistrée.
        pratique = await _neChangerQueCeQuiAChange(pratique, existante);
        pratiques[index] = pratique;
    } else {
        reglerLesDeuxBlocsDeLAssistant(pratique, null);              // une pratique neuve
        pratiques.push(pratique);
    }

    // Lot E1 (D0 point 2) : par le témoin commun. Avant, `db.setSync` direct : un échec
    // n'était dit nulle part, et l'assistant annonçait « créée » quand même.
    const ecrite = sauvegarderDonneesSelonMode('pratiquesConfigurables', pratiques, {
        geste: wizardState.modeEdition ? 'Appliquer à la pratique' : 'Créer la pratique'
    });

    // #328 L2-b2 : plus AUCUNE synchronisation miroir — le type de la pratique
    // active se dérive partout de la SSOT groupesCours[].pratiqueId via
    // obtenirTypePratiqueActive (helper D2). Sauvegarder une pratique ne touche
    // plus modalitesEvaluation.
    return ecrite;
}

// ============================================================================
// INTERFACE PUBLIQUE
// ============================================================================

/**
 * Ouvre le wizard V2
 * @param {boolean} modeEdition - true pour modifier une pratique existante
 * @param {string} pratiqueId - ID de la pratique à modifier (si modeEdition)
 */
function ouvrirWizardV2(modeEdition = false, pratiqueId = null) {

    // En CRÉATION, le parcours démarre à l'écran d'entrée à trois portes. La MODIFICATION s'ouvre sur le verdict de la
    // pratique (point G, 4 déc. 2026) : son titre, sa raison, la phrase de retour aux questions. `etapeInitiale` sert aussi
    // de point de départ au compteur de progression (calculerNbEtapes).
    let etapeInitiale = modeEdition ? 'verdict' : 'entree-pratique';

    // Réinitialiser l'état
    wizardState.etapeActuelle = etapeInitiale;
    wizardState.etapeInitiale = etapeInitiale;
    wizardState.historique = [];
    wizardState.reponses = {};
    wizardState.modeEdition = modeEdition;
    wizardState.reponsesALOuverture = null;   // posées par `chargerPratiqueExistante`, en modification seulement
    wizardState.pratiqueId = pratiqueId;
    wizardState.echelleDeDepart = null;          // lot 1 « Par standards »
    wizardState.ensembleCiblesAEcrire = null;

    // 🆕 Beta 95.4 : Pré-remplir avec le profil enseignant du groupe-cours actif
    if (!modeEdition) {
        const profilEnseignant = obtenirProfilEnseignantActifWizard();
        if (profilEnseignant) {
            wizardState.reponses.prenom = profilEnseignant.prenom || '';
            wizardState.reponses.nomAuteur = profilEnseignant.nom || '';
            wizardState.reponses.etablissement = profilEnseignant.institution || '';
            wizardState.reponses.discipline = profilEnseignant.discipline || '';
        }
    }

    // Si édition, charger les données existantes
    if (modeEdition && pratiqueId) {
        chargerPratiqueExistante(pratiqueId);
        // Une pratique dont aucune famille ne se lit n'a pas de verdict : elle s'ouvre sur la question 1.
        if (!_verdictDesReponses(wizardState.reponses)) {
            etapeInitiale = 'construction-note';
            wizardState.etapeActuelle = wizardState.etapeInitiale = etapeInitiale;
        }
    }

    // Afficher le modal
    const modal = document.getElementById('modalWizardPratiqueV2');
    if (modal) {
        modal.classList.add('actif');
        afficherEtapeWizardV2(wizardState.etapeActuelle);
    } else {
        console.error('[WizardV2] Modal #modalWizardPratiqueV2 non trouvé');
    }
}

/**
 * 🆕 Beta 95.4 : Obtient le profil de l'enseignant du groupe-cours actif
 * @returns {Object|null} - { prenom, nom, institution, discipline } ou null
 */
function obtenirProfilEnseignantActifWizard() {
    try {
        const trimestreActif = window.trimestreActif || (typeof db !== 'undefined' && db.getSync ? db.getSync('trimestreActif', null) : null);
        if (!trimestreActif) return null;

        const groupesCours = db.getSync(`${trimestreActif}_groupesCours`, []);
        const groupeActif = groupesCours.find(gc => gc.actif);
        if (!groupeActif || !groupeActif.enseignantId) return null;

        const enseignants = db.getSync('enseignants', []);
        const enseignant = enseignants.find(e => e.id === groupeActif.enseignantId);
        if (!enseignant) return null;

        return {
            prenom: enseignant.prenom || '',
            nom: enseignant.nom || '',
            institution: enseignant.institution || '',
            discipline: enseignant.discipline || ''
        };
    } catch (e) {
        console.warn('[WizardV2] Erreur obtention profil enseignant:', e);
        return null;
    }
}

/**
 * Ferme le wizard V2
 */
function fermerWizardV2() {
    const modal = document.getElementById('modalWizardPratiqueV2');
    if (modal) {
        modal.classList.remove('actif');
    }

    // Réinitialiser l'état (ouvrirWizardV2 réécrit etapeActuelle/etapeInitiale selon
    // le mode ; on réaligne sur l'entrée de création par cohérence).
    wizardState.etapeActuelle = 'entree-pratique';
    wizardState.historique = [];
    wizardState.reponses = {};
    wizardState.modeEdition = false;
    wizardState.pratiqueId = null;
    wizardState.grilleDeBase = null;   // lot E1 : abandonner l'assistant n'écrit aucune grille
    wizardState.echelleDeDepart = null;          // lot 1 « Par standards » : ni échelle de départ…
    wizardState.ensembleCiblesAEcrire = null;    // … ni ensemble de cibles
}

/**
 * Charge une pratique existante pour édition
 * @param {string} pratiqueId - ID de la pratique
 */
function chargerPratiqueExistante(pratiqueId) {
    const pratiques = db.getSync(cle('pratiquesConfigurables'), null) || [];
    const enregistree = pratiques.find(p => p.id === pratiqueId);

    if (!enregistree) {
        console.warn('[WizardV2] Pratique non trouvée:', pratiqueId);
        return;
    }
    // #465 (24 déc. 2026) : une pratique de forme ancienne (`.config` seul) se relit comme le moteur la lit. Lecture seule.
    const pratique = _formeRelue(enregistree);

    // Les réponses que la création lit, puis celles du parcours du 29 nov. (la reprise, la règle, l'inscription).
    wizardState.reponses = Object.assign(reponsesDepuisPratique(pratique), _reponsesDuParcoursDepuisPratique(pratique));
    // Retouche du 4 déc. au soir : TOUTES les réponses telles que lues, pour la règle 0 étendue (`_neChangerQueCeQuiAChange`).
    wizardState.reponsesALOuverture = JSON.parse(JSON.stringify(wizardState.reponses));
    const conf = pratique.configuration;
    const typeLu = (typeof normaliserIdPratique === 'function' ? normaliserIdPratique(pratique.type) : pratique.type);
    if (conf && typeLu === 'standards' && (conf.approcheEvaluation === 'par-objectifs' || conf.objectifs)) {
        console.warn('[WizardV2] Approche « par objectifs » retirée (#443) : la pratique « '
            + (pratique.nom || pratique.id) + ' » s\'ouvre sur le portfolio. '
            + 'Sa configuration `objectifs` est ignorée, et sera remplacée si tu sauvegardes.');
    }
}

/** #465 : la vue canonique d'une pratique de forme ancienne (`formeCanoniqueDeLaPratique`, registre) ; l'entrée telle quelle sinon. */
function _formeRelue(pratique) {
    return (typeof window.formeCanoniqueDeLaPratique === 'function') ? window.formeCanoniqueDeLaPratique(pratique) : pratique;
}

/**
 * Les réponses de l'assistant relues d'une pratique ENREGISTRÉE — le geste de « Modifier » (`chargerPratiqueExistante`),
 * extrait le 21 nov. 2026 pour que l'Exploration des pratiques (Labo) rende la même section « Configuration » que le récapitulatif
 * (`syntheseConfigurationDePratique`). Lecture seule : rien n'est écrit, `wizardState` n'est pas touché.
 * @param {Object} pratique - l'enveloppe enregistrée (pratiquesConfigurables)
 * @returns {Object} réponses
 */
function reponsesDepuisPratique(pratique) {
    pratique = _formeRelue(pratique);   // #465 : sans elle, une forme ancienne s'ouvrait sans type ni portfolio
    // Mapper les données vers les réponses du wizard.
    // Normalisation défensive à la lecture : pratique.type peut être stocké en
    // legacy ('standards'…) dans d'anciennes données ; normaliserIdPratique
    // (registre) le ramène au canonique ('standards'/'specifications'/'sommative').
    // Depuis #319 Lot 1, le flux INTERNE du wizard est canonique de bout en bout :
    // plus de pont de conversion canon→legacy (l'ancienne table interne est retirée).
    const typeCanon = (typeof normaliserIdPratique === 'function' ? normaliserIdPratique(pratique.type) : pratique.type);
    const calcNoteFinaleMap = {
        'sommative': 'moyenne',
        'standards': 'niveaux',
        'specifications': 'acceptable',
        'denotation': 'jugement',  // #319 Lot 5 : sans ça, une DEN retombait sur 'moyenne' → badge SOM
        'cibles': 'cibles'         // lot 1 « Par standards »
    };

    // CO-01 : recharger l'AUTEUR dans les clés que lit la construction
    // (prenom/nomAuteur) — sinon l'auteur d'origine est remplacé par ce que
    // l'éditeur retape, ou par du vide quand l'étape infos est sautée.
    const morceauxAuteur = (pratique.auteur || '').trim().split(/\s+/).filter(Boolean);

    const reponses = {
        nom: pratique.nom,
        auteur: pratique.auteur,
        prenom: morceauxAuteur.length > 1 ? morceauxAuteur[0] : '',
        nomAuteur: morceauxAuteur.length > 1 ? morceauxAuteur.slice(1).join(' ') : (morceauxAuteur[0] || ''),
        etablissement: pratique.etablissement,
        description: pratique.description,
        discipline: pratique.discipline,
        typePratique: typeCanon,
        calcNoteFinale: calcNoteFinaleMap[typeCanon] || 'moyenne',
        typeVariante: pratique.variante || null,
        // #903 : les règles retirées ne reviennent ni dans les cases ni dans le récapitulatif ;
        // l'objet enregistré les garde (`conserverReglesRetirees`).
        reglesSommatives: (pratique.reglesSpeciales || pratique.configuration?.reglesSommatives || [])
            .filter(regle => !REGLES_SOMMATIVES_RETIREES.includes(regle))
    };
    Object.assign(reponses, lireSortCopieNonRecevableAssistant(pratique, typeCanon));   // #1176
    Object.assign(reponses, lireSortNonRemisAssistant(pratique, typeCanon));   // #738

    // Ajouter la configuration spécifique
    if (pratique.configuration) {
        const config = pratique.configuration;

        if (typeCanon === 'sommative') {
            // #854 (audit du 16 sept. 2026, constat A-2) — ROUVRIR NE CHANGE PAS UNE RÈGLE.
            // Les valeurs des règles spéciales n'étaient pas relues : ré-enregistrer les
            // ramenait aux défauts (verrou « Dissertation, 90, 50 » → « Analyse finale, 60, 55 »).
            // Condition posée par Grégoire pour brancher le verrou (#897) : une règle appliquée
            // ne change pas à l'insu de l'enseignant·e. (#903 : le remplacement et le
            // plafonnement ne se relisent plus ici — ils passent tels quels à l'enregistrement.)
            for (const regle of (config.conditions_speciales || [])) {
                if (regle && regle.type === 'double_verrou') {
                    reponses.nomEvalVerrouillee = regle.condition?.evaluation;
                    reponses.seuilVerrou = regle.condition?.seuil;
                    reponses.plafondVerrou = regle.consequence?.note_max;
                }
            }
        } else if (typeCanon === 'standards') {
            // Audit du 16 sept. 2026, constat B-2 — L'APPROCHE SE DÉDUIT DU PORTFOLIO.
            // Les gabarits « N meilleures » / « N plus récentes » portent un `portfolio` mais
            // pas d'`approcheEvaluation`. Enregistrer avec une approche absente n'écrit pas le
            // bloc portfolio : la pratique revient sans lui. Mesuré le 17 sept. : DANS LA PAGE,
            // l'étape « Approche d'évaluation » (carte unique pré-cochée, #443) repose la valeur
            // avant l'enregistrement, et le portfolio survivait ; seul un enregistrement qui ne
            // traverse pas l'étape le perdait (le banc de l'audit). La relecture ne dépend plus
            // de cette carte : un portfolio présent EST l'approche par artefacts.
            reponses.approcheEvaluation = config.approcheEvaluation
                || (config.portfolio ? 'par-artefacts' : undefined);
            reponses.echelleId = config.echelleId;
            reponses.grilleId = config.grilleId;

            if (config.portfolio) {
                // #132 : la création écrit les noms standardisés (nombreARetenir /
                // methodeSelection / minimumCompletion). Relire d'anciens noms rendait
                // undefined → la config réelle était écrasée par les défauts à la
                // re-sauvegarde. On relit les bons noms.
                reponses.minAvantCalculFormatif = config.portfolio.minimumCompletion;
                // Restaurer la méthode de sélection (sinon le round-trip repart sur 'n_meilleurs').
                // L'écriture stocke 'meilleurs' pour le mode 'n_meilleurs' → mapping inverse.
                // B-2 (suite) : la table ignorait le vocabulaire du MOTEUR. `recents` (le gabarit
                // « N plus récentes », et toute pratique d'avant #434) se relisait « N meilleurs ».
                // `recents` = `derniers` (alias, portfolio.js) → l'option « N derniers » de l'écran.
                // `recents-meilleurs` n'a plus d'option depuis #434 : la valeur est GARDÉE telle
                // quelle, et l'écriture la repasse intacte — jamais convertie en silence ici.
                const methodeVersMode = {
                    'meilleurs': 'n_meilleurs', 'tous': 'tous', 'derniers': 'derniers',
                    'recents': 'derniers', 'recents-meilleurs': 'recents-meilleurs'
                };
                // #900 (lot N6) : hybride = catégories actives, comme au moteur et au formulaire de
                // gestion ; `portfolio.hybride` reste lu pour les pratiques qui le portent encore.
                reponses.modeSelectionPortfolio = (config.portfolio.hybride || config.categories?.actif)
                    ? 'hybride'
                    : (methodeVersMode[config.portfolio.methodeSelection] || 'n_meilleurs');
                reponses.nbArtefactsRetenus = _nombreRetenuARelire(config, reponses.modeSelectionPortfolio);
            }

            // #443 (10 août 2026) — NORMALISATION d'une pratique legacy « par
            // objectifs », dans la continuité de #396 et #435. L'approche est
            // retirée du wizard : une config stockée qui la porte encore
            // s'ouvre sur sa structure RÉELLE (le portfolio), avec un
            // avertissement console. LECTURE SEULE : rien n'est réécrit tant
            // que l'utilisateur ne sauvegarde pas lui-même — même patron que
            // les normalisations de #396 (registre) et #435
            // (pratiques-gestion.js:1135).
            //
            // ⚠ NE PAS écrire ici le nom du jeton retiré par #396 : sa
            // sentinelle est un cliquet d'ABSENCE qui grep ce fichier en
            // entier, commentaires compris. Une note de bas de page suffit à
            // le faire rougir — c'est arrivé en écrivant celle-ci.
            // (21 nov. 2026 : l'avertissement console est donné par `chargerPratiqueExistante` seul — l'Exploration des
            // pratiques relit aussi par ici, à chaque rendu.)
            if (config.approcheEvaluation === 'par-objectifs' || config.objectifs) {
                reponses.approcheEvaluation = 'par-artefacts';
            }
        } else if (typeCanon === 'specifications') {
            // Lot N4 (#854, volet spécifications) — ROUVRIR NE CHANGE RIEN. Sans cette branche, le seuil
            // repassait à 100 et les jetons à « désactivés » au premier enregistrement. Le seuil se lit
            // sous ses deux noms, dans l'ordre du moteur (#935, lot N6) : `seuilAcceptable` (le nom unique),
            // puis `seuilAcceptabilite` (l'assistant d'avant N6). Types et forfaits ne sont pas des réponses
            // de l'assistant : ils passent tels quels à l'enregistrement (`conserverConfigurationSpecifications`).
            const seuil = (typeof config.seuilAcceptable === 'number') ? config.seuilAcceptable : config.seuilAcceptabilite;
            if (seuil !== undefined) reponses.seuilAcceptabilite = seuil;
            Object.assign(reponses, lireSeuilsSpecificationsAssistant(config));   // #1193
            // 1.320 : une pratique neuve porte ses jetons dans le bloc plat ; celle d'avant, dans `configuration.jetons`.
            Object.assign(reponses, config.jetons ? _reponsesDesJetonsDAvant(config.jetons) : _reponsesDesJetonsPlats(pratique.jetons));
            if (config.modeleBundle !== undefined) reponses.modeleBundle = config.modeleBundle;
        } else if (typeCanon === 'denotation') {
            // #343 (b) round-trip d'édition DEN : restaurer les cibles, la suggestion, et
            // l'échelle/grille de rétroaction. #717 : les cibles reviennent AVEC leur id.
            if (Array.isArray(config.objectifs)) {
                reponses.ciblesDenotation = config.objectifs
                    .filter(o => o && o.id).map(o => ({ id: o.id, nom: o.nom }));
            }
            if (config.suggestion && config.suggestion.methode) {
                reponses.methodeSuggestionDen = config.suggestion.methode;
            }
            reponses.echelleId = config.echelleId;
            reponses.grilleId = config.grilleId;
        } else if (typeCanon === 'cibles') {
            Object.assign(reponses, _relireParStandards(config));   // lot 1 « Par standards »
        }
    }
    return reponses;
}

/**
 * Ce que règle une pratique ENREGISTRÉE : la section « Configuration – <type> » de son récapitulatif, mot pour mot
 * (lot/comparateur-synthese, 21 nov. 2026). Lue par l'Exploration des pratiques (Labo), sous le menu de chaque colonne. Chaîne vide
 * si la famille n'en a pas.
 * @param {Object} pratique - l'enveloppe enregistrée
 * @returns {string} HTML
 */
function syntheseConfigurationDePratique(pratique) {
    if (!pratique) return '';
    // Les pratiques de la démo (et des modèles) ne portent leur famille que sous `configuration.type` ; relues telles
    // quelles, elles passeraient pour des sommatives et n'auraient aucune section. On lit la famille là où elle est, sur
    // une copie : la pratique enregistrée n'est pas touchée. (« Modifier » lit encore le seul `type` : inscrit au
    // rapport du lot, 21 nov. 2026.)
    const lue = (!pratique.type && pratique.configuration && pratique.configuration.type)
        ? Object.assign({}, pratique, { type: pratique.configuration.type }) : pratique;
    return genererSectionConfiguration(reponsesDepuisPratique(lue));
}

/**
 * #1384 : la section « Configuration » du récapitulatif de l'assistant. Un modèle adopté n'a pas de réponses
 * d'assistant (l'adoption ne pose ni approche, ni portfolio, ni seuil : la ligne disait « Approche : undefined ») ;
 * sa section se lit donc dans le gabarit qui sera recopié, comme l'Exploration des pratiques. Lecture seule :
 * « Créer » recopie toujours `_gabaritSource` tel quel.
 * @param {Object} r - réponses de l'assistant
 * @returns {string} HTML
 */
function sectionConfigurationDuRecapitulatif(r) {
    return (r && r._modeleAdopte && r._gabaritSource)
        ? syntheseConfigurationDePratique(r._gabaritSource)
        : genererSectionConfiguration(r);
}

/**
 * Lot 1 « Par standards » (21 nov. 2026) : les réponses relues d'une pratique par standards. Les cibles reviennent de
 * leur ensemble, AVEC leurs ids et ceux de leurs critères. Un ensemble introuvable (pratique importée seule) rouvre une
 * liste vide : l'enregistrer le recrée sous l'id que la pratique désigne déjà.
 */
function _relireParStandards(config) {
    const ensemble = window.EnsemblesCibles.lireParId(config.ensembleCiblesId) || { cibles: [], coursId: '' };
    return {
        ciblesStandards: JSON.parse(JSON.stringify(ensemble.cibles || [])),
        coursCibles: ensemble.coursId || '',
        echelleId: config.echelleId,
        niveauSansDonnee: config.niveauSansDonnee
    };
}

// ============================================================================
// EXPORTS
// ============================================================================

window.ouvrirWizardV2 = ouvrirWizardV2;
window.fermerWizardV2 = fermerWizardV2;
window.etapeSuivanteV2 = etapeSuivanteV2;
window.etapePrecedenteV2 = etapePrecedenteV2;
window.creerPratiqueV2 = creerPratiqueV2;
window.deduireTypePratique = deduireTypePratique;
window.wizardV2GererExclusionCheckbox = wizardV2GererExclusionCheckbox;
window.wizardV2CreerGrilleDemo = wizardV2CreerGrilleDemo;
window.wizardV2ChoisirFamille = wizardV2ChoisirFamille;           // « Je sais ce que je veux » (4 déc. 2026)
window.wizardV2RevenirAuxQuestions = wizardV2RevenirAuxQuestions; // le verdict d'une pratique qu'on modifie
window.wizardV2RafraichirEtapeCourante = wizardV2RafraichirEtapeCourante;
window.wizardV2ModifierRepereEchelle = wizardV2ModifierRepereEchelle;   // #577
window.wizardV2ProposerEchelleDepart = wizardV2ProposerEchelleDepart;   // lot 1 « Par standards »
window.ouvrirComparateurDepuisWizard = ouvrirComparateurDepuisWizard;

// Exposés pour la testabilité (#317) : la relecture d'édition (#132) et le
// calcul du nombre d'étapes (#134) sont verrouillés par sentinelles. wizardState
// est exposé pour permettre aux tests de poser les réponses et de lire le résultat.
window.chargerPratiqueExistante = chargerPratiqueExistante;
window.reponsesDepuisPratique = reponsesDepuisPratique;                 // comparateur-synthese (21 nov. 2026)
window.seuilsDeDepartSpecifications = seuilsDeDepartSpecifications;   // #1193 (banc du 14 déc. 2026)
window.syntheseConfigurationDePratique = syntheseConfigurationDePratique; // l'Exploration des pratiques (Labo) : « Ce que règle cette pratique »
window.genererSectionConfiguration = genererSectionConfiguration;
window.sectionConfigurationDuRecapitulatif = sectionConfigurationDuRecapitulatif;   // #1384 : lue par sa sentinelle
window.calculerNbEtapes = calculerNbEtapes;
window.calculerProgression = calculerProgression;               // #343-T4b (testabilité de l'invariant total ≥ numéro)
window.obtenirEtapeSuivante = obtenirEtapeSuivante;
window.wizardState = wizardState;
// #319 Lot 3 : testabilité des configs de champs (défaut reprises a3, garde-fou a4).
window.ETAPES_WIZARD = ETAPES_WIZARD;
// #443 — exposé pour la sentinelle : que la définition d'étape porte un
// `default` ne prouve pas que le RENDU pré-coche. Les deux se cassent
// séparément, et seul le rendu compte pour l'utilisateur.
window.genererRadioCards = genererRadioCards;
window.conserverReglesRetirees = conserverReglesRetirees;
window.conserverReglagesSansLecteur = conserverReglagesSansLecteur;
window.calculerExempleConsequence = calculerExempleConsequence; // #319 Lot 4 a8 (testabilité)
window.genererRecapitulatif = genererRecapitulatif;             // #319 Lot 4 a8/a9 (testabilité du rendu)
window.genererContenuEtape = genererContenuEtape;
// #691 l'exposait pour le sélecteur de modèles de pratiques-bibliotheque.js, retiré avec
// lui (#469, 12 oct. 2026, cible absente) ; la pose reste pour les bancs (#577).
window.libelleFamilleModele = libelleFamilleModele;   // familles par réglages (28 nov. 2026) : le sigle d'un modèle, pour le banc
window.TYPE_BADGES = TYPE_BADGES;               // #577 (testabilité du rendu d'une étape)
window.afficherEtapeWizardV2 = afficherEtapeWizardV2;           // #577 (spec WebKit : rendre une étape dans le vrai DOM)
window.obtenirOptionsModeles = obtenirOptionsModeles;           // « Modèle par standards » (21 nov. 2026) : la liste de « Choisis un modèle », pour la sentinelle
window.MODELE_ASSISTANT_PAR_STANDARDS = MODELE_PAR_STANDARDS;
window.preparerAdoptionModele = preparerAdoptionModele;         // idem : ce que le choix d'un modèle pose dans les réponses
window.reinitialiserAdoptionModele = reinitialiserAdoptionModele;

})();
