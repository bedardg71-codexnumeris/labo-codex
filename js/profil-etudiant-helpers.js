/* ===============================
   MODULE 15a: PROFIL ÉTUDIANT — HELPERS
   Extrait de profil-etudiant.js (zone L50-636) — refactor 17 mai 2026

   Contenu de ce sous-module :
   - Helpers IDME (couleurs, conversion pourcentage→niveau)
   - Terminologie configurable (artefact/production)
   - Accesseurs (pratique actuelle, grille de référence, critères avec valeurs)
   - Init module (initialiserModuleProfilEtudiant)
   - Badges (pratique, pattern)
   - (Les interprétations des indices A, C et M — `interpreterAssiduite`,
     `interpreterCompletion`, `interpreterMobilisation` — ont déménagé dans
     `contexte-qualification.js` le 10 sept. 2026, #821 lot A ; celle de P a été
     retirée par #542.)

   Tous les helpers sont promus `window.X` (Écart #4 MODULES-MAP §2.3 + décision
   étape 1 b — convention systématique cross-zones).

   Chargé AVANT profil-etudiant.js (zone résidu) dans index.html — les sections,
   calculs, diagnostics, rapport, actions et confidentiel l'utilisent via window.X.
   =============================== */

(function() {
'use strict';

/* ===============================
   🎨 FONCTIONS HELPER POUR COULEURS IDME
   =============================== */

/* ===============================
   📚 FONCTION HELPER POUR TERMINOLOGIE CONFIGURABLE
   =============================== */

/** Lot 5 : la règle est celle du registre (`coursActifFaitDArtefacts`), jamais recopiée ici. */
function _termeEstArtefact(pratique) {
    return pratique === 'standards' && window.coursActifFaitDArtefacts();
}

/**
 * Retourne le terme approprié pour désigner les productions évaluées selon la pratique de notation
 * Évite le terme "artefact" codé en dur qui est spécifique au portfolio
 *
 * DISTINCTION IMPORTANTE :
 * - Production = Travail soumis par l'élève (objet évalué)
 * - Évaluation = Acte pédagogique de l'enseignant (porter un jugement)
 *
 * @param {string} context - Contexte d'utilisation: 'singulier', 'pluriel', 'partitif' (d'artefact)
 * @param {boolean} majuscule - Mettre une majuscule (défaut: false)
 * @returns {string} - Le terme approprié ("artefact", "production", "travail", etc.)
 */
function obtenirTermeProduction(context = 'singulier', majuscule = false) {
    // #328 L2-b1 : type dérivé de la SSOT (groupesCours), plus du miroir.
    const pratique = ((typeof obtenirTypePratiqueActive === 'function')
        ? obtenirTypePratiqueActive() : null);   // lot N1b : null sans pratique assignée — aucun repli

    // Standards avec au moins un « Artefact » au cours actif : « artefact » (lot 5 des standards sans
    // portfolio, 29 oct. 2026). Standards sans artefact, sommative ou autre : « production » (neutre et non ambigu).
    const termes = _termeEstArtefact(pratique)
        ? { singulier: 'artefact', pluriel: 'artefacts', partitif: "d'artefact" }
        : { singulier: 'production', pluriel: 'productions', partitif: 'de production' };

    let terme = termes[context] || termes.singulier;

    // Appliquer majuscule si demandé
    if (majuscule) {
        terme = terme.charAt(0).toUpperCase() + terme.slice(1);
    }

    return terme;
}

/**
 * Table d'accord (genre + nombre) des mots qui qualifient le terme production/artefact.
 * #309 : quand le terme passe au féminin (« production »), ces mots doivent suivre,
 * sinon « productions remis / totaux » au lieu de « remises / totales ».
 * Ordre des formes : [masc-sing, masc-plur, fém-sing, fém-plur].
 */
const _ACCORDS_TERME_PRODUCTION = {
    remis:     ['remis', 'remis', 'remise', 'remises'],
    retenu:    ['retenu', 'retenus', 'retenue', 'retenues'],
    evalue:    ['évalué', 'évalués', 'évaluée', 'évaluées'],
    recevable: ['recevable', 'recevables', 'recevable', 'recevables'],
    meilleur:  ['meilleur', 'meilleurs', 'meilleure', 'meilleures'],
    recent:    ['récent', 'récents', 'récente', 'récentes'],
    aucun:     ['aucun', 'aucuns', 'aucune', 'aucunes'],
    total:     ['total', 'totaux', 'totale', 'totales'],
    tous:      ['tout', 'tous', 'toute', 'toutes'],
    dernier:   ['dernier', 'derniers', 'dernière', 'dernières']
};

/**
 * Genre du terme production/artefact selon la pratique active. #309.
 * Standards avec un « Artefact » au cours actif → « artefact » masculin ; sinon → « production » féminin (lot 5).
 * Même résolution de pratique que obtenirTermeProduction (id canonique normalisé).
 * @returns {'m'|'f'}
 */
function genreTermeProduction() {
    // #328 L2-b1 : type dérivé de la SSOT (groupesCours), plus du miroir.
    const pratique = ((typeof obtenirTypePratiqueActive === 'function')
        ? obtenirTypePratiqueActive() : null);   // lot N1b : null sans pratique assignée — aucun repli
    return _termeEstArtefact(pratique) ? 'm' : 'f';
}

/**
 * Renvoie un mot d'accord accordé au genre du terme actif ET au nombre. #309.
 * @param {string} motCle - clé dans _ACCORDS_TERME_PRODUCTION (ex. 'remis', 'total', 'aucun')
 * @param {number} nombre - quantité (>1 → pluriel)
 * @param {boolean} majuscule - capitaliser la 1re lettre (ex. « Aucune » en début de phrase)
 * @returns {string} la forme accordée ; renvoie motCle tel quel si la clé est inconnue
 */
function accordTermeProduction(motCle, nombre = 1, majuscule = false) {
    const formes = _ACCORDS_TERME_PRODUCTION[motCle];
    if (!formes) {
        console.warn('[accordTermeProduction] mot-clé inconnu : ' + motCle);
        return motCle;
    }
    const idx = (genreTermeProduction() === 'f' ? 2 : 0) + (nombre > 1 ? 1 : 0);
    let forme = formes[idx];
    if (majuscule) forme = forme.charAt(0).toUpperCase() + forme.slice(1);
    return forme;
}

// #869 (10 déc. 2026) : `obtenirCouleurNiveauIDME`, `genererBadgePratiqueProfil` et `genererBadgePatternProfil` sont retirées : aucun appelant dans `js/`, `index.html` ni `tests/` (seule leur exposition sur `window` les tenait). La couleur d'un niveau : `couleurDuNiveau`.

/**
 * Situe un pourcentage dans les PLAGES de l'échelle fournie et rend le NIVEAU
 * atteint — l'objet complet, pas seulement son code.
 *
 * ⮕ #542 lot 3, pas 1. C'est la moitié « SITUER » du dépistage. La moitié
 * « INTERPRÉTER » — lire l'étiquette `niveauSOLO` du niveau obtenu — est
 * volontairement dehors : les deux ne demandent pas la même chose de
 * l'utilisateur. Situer ne demande que des plages, présentes dans toute
 * échelle ; interpréter demande une étiquette SOLO, facultative.
 *
 * POURQUOI ELLE EXISTE. Les bornes de l'échelle de Grégoire ont longtemps été recopiées
 * dans le code (0,64 / 0,75 / 0,85, retirées le 30 oct. 2026) : le dépistage d'un utilisateur
 * qui note autrement lisait l'échelle d'un autre. Ici, les bornes viennent de SON échelle.
 *
 * CE QUI RESTE NUMÉRIQUE, ET POURQUOI. Agréger plusieurs évaluations exige une
 * moyenne, donc des nombres. Ce qui doit disparaître n'est pas le calcul : c'est
 * le fait que les BORNES viennent d'ailleurs que de l'échelle de l'utilisateur.
 *
 * CONTRAT D'ENTRÉE : un POURCENTAGE 0-100, comme les `min`/`max` des niveaux.
 * Aucune détection du genre « si c'est petit, c'est sans doute déjà 0-1 » —
 * c'est exactement le défaut #541, et un devineur n'est pas un contrat.
 *
 * LA PREMIÈRE PLAGE QUI CONTIENT LA VALEUR GAGNE. Ce n'est pas un détail : dans
 * l'échelle réelle de Grégoire, « 0 » couvre 0-0 et « I » couvre 0-64 — les deux
 * contiennent 0. Une moyenne de 0 rend donc « 0 », pas « I ». C'est le
 * comportement de `calculerNote` (`evaluation-calcul.js`) depuis toujours, et le
 * reproduire ici est délibéré : deux écrans qui situent la même note ne doivent
 * pas rendre deux niveaux différents.
 *
 * AUCUN PLANCHER N'EST ATTEINT : rend `null`. PAS de repli « niveau le plus proche » : il fabriquerait une réponse
 * que l'échelle ne donne pas, et le projet interdit ce genre de repli (le même argument qu'a retenu #526 pour refuser
 * de déduire `valeurCalcul` du milieu d'une plage, `echelles.js`, `refusChampNiveau`). Ici, `null` veut dire « cette
 * échelle ne répond pas pour cette valeur », et c'est à l'appelant de le DIRE, jamais de le masquer.
 * (Jusqu'au 24 déc. 2026, `null` couvrait aussi une valeur tombée ENTRE deux plages ; la lecture par le plancher,
 * plus bas, n'a plus ce cas.)
 *
 * ⮕ CINQ SITES DU DÉPÔT répètent cette mise en plage à la main —
 * `evaluation-calcul.js:130, 263, 439, 638` et
 * `profil-etudiant-sections-affichage.js:709`. Ils sont candidats à converger
 * ici, mais aucun n'est touché par le lot 3 : ce sont des écrans de NOTATION.
 *
 * Verrouillé par `tests/unit/sentinelle-542-situer-pourcentage-dans-echelle.test.js`.
 *
 * ⮕ LA RÈGLE DE `niveauDuPourcentage` (evaluation-calcul.js), depuis le 24 déc. 2026 (décision de Grégoire, 23 déc.,
 * 20 h 26 et 20 h 28) : le pourcentage est lu AU DIXIÈME, comme la note s'affiche (#1076), et le niveau atteint est le
 * plus haut dont le PLANCHER (`min`) est atteint. Le `max` ne ferme plus rien : 74,6 % sur « 60-74 / 75-89 » est au
 * niveau du bas (avant : aucun niveau), et une moyenne de 110 % est au plus haut niveau, sans règle à part. L'écart
 * noté le 27 oct. (#1152 ; 39,5 % : « PS » ici, « I » là-bas) est fermé : les deux fonctions rendent le même niveau.
 * ⚠ Deux lectures restent propres à ce lecteur, comme avant : un niveau n'entre que s'il porte SES DEUX bornes
 * (`_borneNumeriqueOuNull`), et SOUS LE PLUS BAS PLANCHER (une échelle qui commence à 40, devant 12 %) rien n'est
 * atteint : `null`, là où `niveauDuPourcentage`, qui doit nommer un niveau à imprimer, rend le plus bas.
 * ▣ Deux niveaux au même plancher : le premier, dans l'ordre de l'échelle, dont la plage contient le pourcentage ;
 * sinon la plage qui monte le plus haut.
 *
 * @param {number} pourcentage - Pourcentage sur 0-100 (et non un score 0-1)
 * @param {Object} echelle - Échelle de l'évaluation, avec son tableau `niveaux`
 * @returns {Object|null} - Le niveau atteint (objet complet), ou `null`
 */
function situerPourcentageDansEchelle(pourcentage, echelle) {
    if (!Number.isFinite(pourcentage)) return null;

    const niveaux = (echelle && Array.isArray(echelle.niveaux)) ? echelle.niveaux : null;
    if (!niveaux || niveaux.length === 0) return null;

    const aSeuils = [];
    niveaux.forEach(function(n) {
        const min = _borneNumeriqueOuNull(n && n.min);
        const max = _borneNumeriqueOuNull(n && n.max);
        if (min !== null && max !== null) aSeuils.push({ niveau: n, bornes: { min: min, max: max } });
    });
    // Même expression que `arrondirNoteAuDixieme` (note-pourcentage.js) : le millionième retire le bruit flottant.
    const auDixieme = Math.round(Math.round(pourcentage * 10 * 1e6) / 1e6) / 10;
    const atteints = aSeuils.filter(function(x) { return auDixieme >= x.bornes.min; });
    if (atteints.length === 0) return null;
    const plancher = Math.max.apply(null, atteints.map(function(x) { return x.bornes.min; }));
    const auPlancher = atteints.filter(function(x) { return x.bornes.min === plancher; });
    const contient = auPlancher.find(function(x) { return auDixieme <= x.bornes.max; });
    if (contient) return contient.niveau;
    return auPlancher.reduce(function(haut, x) { return x.bornes.max > haut.bornes.max ? x : haut; }).niveau;
}

/**
 * Une borne de niveau lue comme nombre, ou `null` si elle n'en est pas un.
 *
 * `Number('')` vaut 0 : une borne VIDE deviendrait donc la borne zéro, et un
 * niveau mal saisi capturerait toutes les moyennes nulles. #526 refuse désormais
 * une borne vide à la saisie (`refusChampNiveau`), mais les échelles écrites
 * avant lui vivent encore dans les données. Privée au module : ce n'est pas une
 * règle métier, c'est la lecture prudente d'un champ.
 */
function _borneNumeriqueOuNull(valeur) {
    if (valeur === null || valeur === undefined || valeur === '') return null;
    const nombre = Number(valeur);
    return Number.isFinite(nombre) ? nombre : null;
}

/**
 * Interprète le NIVEAU ATTEINT — celui que rend `situerPourcentageDansEchelle` —
 * par l'étiquette SOLO que l'utilisateur a posée dessus.
 *
 * ⮕ #542 lot 3, pas 2. C'est la moitié « INTERPRÉTER ». Elle est séparée de la
 * moitié « SITUER » parce que les deux ne demandent pas la même chose : situer ne
 * demande que des plages, présentes dans TOUTE échelle ; interpréter demande une
 * étiquette SOLO, qui est FACULTATIVE.
 *
 * ⚠ DÉCISION DE GRÉGOIRE, 27 août 2026 — OPTION B : « l'étiquette est
 * facultative, et son absence est DITE ». Deux options ont été écartées ce
 * jour-là, et il faut savoir pourquoi avant de les rouvrir :
 *
 *   A — exiger que l'utilisateur étiquette son échelle d'abord. Écartée : elle
 *       rend le dépistage MUET tant que la porte n'est pas passée, et un
 *       utilisateur qui n'a jamais entendu parler de SOLO ne la passera jamais.
 *   C — retomber sur les seuils `idme.*` quand l'étiquette manque. Écartée : ce
 *       sont les bornes de Grégoire recopiées dans le code, et les retirer est
 *       tout l'objet du chantier. Un repli les y remettrait par la porte
 *       arrière — c'est exactement la manière dont ils y étaient entrés.
 *
 * ⮕ CE QUE B DONNE, ET QUI EST LE POINT : sans étiquette, le dépistage rend le
 * NOM DU NIVEAU ATTEINT — « Avancé », « Maîtrise », ce que l'utilisateur a écrit —
 * et DIT que l'interprétation SOLO n'est pas configurée. Il ne se tait pas, il
 * n'invente pas, et il nomme ce qui manque. C'est le patron du lot 1
 * (`diagnostiquerConversionNiveaux`) : un message qui NOMME la cause, parce
 * qu'une cause nommée se répare et qu'un silence ne se répare pas.
 *
 * ⚠ AUJOURD'HUI, AUCUNE ÉCHELLE RÉELLE NE PORTE D'ÉTIQUETTE : le lot 2 a livré le
 * champ, et il naît vide. Le chemin « non interprétée » est donc, pour l'instant,
 * le SEUL que les données de Grégoire empruntent. Ce n'est pas un cas de bord
 * théorique, c'est le cas courant — et c'est lui qu'une porte terrain doit
 * regarder.
 *
 * Verrouillé par `tests/unit/sentinelle-542-interpreter-niveau-atteint.test.js`.
 *
 * @param {Object|null} niveau - Le niveau atteint, tel que rendu par `situerPourcentageDansEchelle`
 * @returns {Object} - `{ interpretee, solo, libelleSOLO, texte, raison, message }`
 */
function interpreterNiveauAtteint(niveau) {
    // Aucun niveau : la moyenne ne tombait dans aucune plage, ou l'échelle est
    // introuvable. Il n'y a rien à interpréter, et surtout rien à supposer.
    if (!niveau) {
        return {
            interpretee: false,
            solo: null,
            libelleSOLO: null,
            texte: null,
            raison: 'sans-niveau',
            message: 'La moyenne ne correspond à aucun niveau de l\'échelle utilisée. '
                + 'Vérifie que les plages de l\'échelle couvrent bien tout l\'intervalle des notes.'
        };
    }

    const nomDuNiveau = String(niveau.nom || niveau.code || '').trim() || null;
    const etiquette = String(niveau.niveauSOLO == null ? '' : niveau.niveauSOLO).trim();

    // Sans étiquette : le NOM du niveau, et l'absence est dite. C'est l'option B.
    if (!etiquette) {
        return {
            interpretee: false,
            solo: null,
            libelleSOLO: null,
            texte: nomDuNiveau,
            raison: 'sans-etiquette',
            message: 'Le niveau atteint est affiché tel que tu l\'as nommé. '
                + 'Pour obtenir une interprétation en termes de taxonomie SOLO, associe une '
                + 'étiquette SOLO à chaque niveau de ton échelle, dans l\'éditeur d\'échelles.'
        };
    }

    // La table des cinq niveaux SOLO vit dans `echelles.js` — UN seul producteur,
    // celui-là même qui alimente le menu de l'éditeur (#542 lot 2). On la lit, on
    // n'en refait pas une copie : deux copies d'une même liste finissent toujours
    // par diverger, et #529 a passé une session à défaire ce patron.
    const table = (typeof NIVEAUX_SOLO_ECHELLE !== 'undefined')
        ? NIVEAUX_SOLO_ECHELLE
        : (typeof window !== 'undefined' ? window.NIVEAUX_SOLO_ECHELLE : null);

    const entree = Array.isArray(table)
        ? table.find(function(n) { return n && n.valeur === etiquette; })
        : null;

    // Étiquette posée mais inconnue de la table — donnée importée, ou table non
    // chargée. On ne devine pas : on retombe sur le nom du niveau, et on dit
    // laquelle des deux causes s'applique.
    if (!entree || !entree.description) {
        return {
            interpretee: false,
            solo: etiquette,
            libelleSOLO: entree ? entree.libelle : null,
            texte: nomDuNiveau,
            raison: Array.isArray(table) ? 'etiquette-inconnue' : 'table-absente',
            message: Array.isArray(table)
                ? 'Ce niveau porte l\'étiquette SOLO « ' + etiquette + ' », qui ne fait pas '
                    + 'partie des cinq niveaux de la taxonomie. Le niveau atteint est affiché tel quel.'
                : 'La table des niveaux SOLO n\'est pas disponible. Le niveau atteint est affiché tel quel.'
        };
    }

    return {
        interpretee: true,
        solo: entree.valeur,
        libelleSOLO: entree.libelle,
        texte: entree.description,
        raison: null,
        message: null
    };
}

/* ===============================
   🚀 INITIALISATION DU MODULE
   =============================== */

/**
 * Obtient le nombre de productions à analyser pour les patterns
 * depuis la configuration des seuils d'interprétation
 * @returns {number} - Nombre de productions (défaut: 3)
 */
function obtenirNombreProductionsPourPatterns() {
    const seuils = chargerSeuilsInterpretation();
    return seuils.nombreProductionsAnalyse || 3;
}

/**
 * #871 (17 sept. 2026) — UN NOMBRE DE PÉRIODES, TEL QU'IL S'ÉCRIT À L'ÉCRAN ET DANS LE RAPPORT.
 *
 * Règle de Grégoire (15 sept.) : « le pourcentage doit suivre la fraction » — la fraction montre les
 * présences TELLES QUE SAISIES, demi-période comprise (« 90% (22,5 / 25 périodes) »). Avant, le profil
 * arrondissait les périodes pour les afficher et écrivait « 90% (23 / 25 périodes) », or 23 / 25 = 92 %.
 * Le seul endroit où ce nombre se met en forme : virgule décimale, un entier reste un entier
 * (« 23 », jamais « 23,0 »), et le bruit binaire d'une somme de demi-périodes ou d'heures converties
 * est ramené à deux décimales au plus. Une valeur absente ou non numérique s'écrit « 0 », comme avant.
 *
 * @param {number} n - Nombre de périodes (entier, demi-période, ou conversion d'heures)
 * @returns {string}
 */
function formaterNombrePeriodes(n) {
    return formaterNombre(n) || '0';   // #1137 : la virgule vit dans js/note-pourcentage.js
}

/**
 * Retourne les IDs des productions évaluables selon la pratique active.
 * PAN/Standards : le pool de la note (`obtenirIdsPoolStdDuCorpus`, pratique-registre.js) — les « Artefact » s'il y en a,
 *   sinon toutes les productions hors conteneur et terminale (lot 2 des standards sans portfolio, 29 oct. 2026 ; avant :
 *   les seuls « Artefact », et le dépistage d'une pratique sans artefacts ne voyait rien)
 * Sommative : toutes les productions sauf le conteneur portfolio
 * @param {Array} productions - Liste des productions
 * @returns {Array<string>} - IDs des productions évaluables
 */
function obtenirIdsProductionsEvaluables(productions) {
    // #790, PORTE 2 — LA FENÊTRE DES PATTERNS. Cette fonction est le point unique
    // que cinq appelants du dépistage partagent, et la fenêtre qu'elle alimente
    // moyenne des NOTES FINALES : une production évaluée sur une seule dimension y
    // entrerait comme si elle mesurait la compétence entière, et ferait basculer en
    // palier 2 ou 3, dès la première semaine, un élève solide ailleurs — sans que
    // l'écran dise nulle part que ce palier repose sur une dimension unique.
    // ⚠ Le filtre est posé EN PREMIER, avant la bifurcation PAN/Sommative : il vaut
    // pour les deux, et une exclusion recopiée dans chaque branche finirait par ne
    // plus valoir que pour l'une.
    var evaluables = (typeof window.ProductionDiagnostique !== 'undefined')
        ? window.ProductionDiagnostique.filtrerProductions(productions)
        : (Array.isArray(productions) ? productions : []);
    // #328 L2-b1 : type dérivé de la SSOT (groupesCours), plus du miroir.
    var estPAN = ((typeof obtenirTypePratiqueActive === 'function')
        ? obtenirTypePratiqueActive() : null) === 'standards';
    if (estPAN) {
        return window.obtenirIdsPoolStdDuCorpus(evaluables);
    }
    // Sommative : toutes les productions sauf le conteneur portfolio
    return evaluables.filter(function(p) { return p.type !== 'portfolio'; }).map(function(p) { return p.id; });
}

/**
 * Une couleur d'échelle, rendue sûre pour un attribut `style`.
 *
 * ⮕ #575 — EXTRAITE, PAS ÉCRITE. Cette fonction vivait en fermeture locale dans
 * `genererSectionPerformance` (`profil-etudiant-sections-affichage.js`), donc
 * inaccessible aux autres sites qui injectent une couleur d'échelle — dont les
 * badges d'artefacts, qui posaient `niveau.couleur` BRUT dans un `style`
 * (constat §5.5 de l'audit du 27 août 2026). Un seul des deux était protégé.
 *
 * ⚠ `echapperHtml` NE SUFFIT PAS ICI. Elle neutralise l'évasion d'attribut, pas
 * l'injection de CSS : une « couleur » valant `red; background: url(...)` passe
 * l'échappement HTML sans difficulté. On n'accepte donc qu'un code hexadécimal.
 *
 * @param {*} valeur - la couleur telle que l'utilisateur l'a saisie
 * @returns {string} un `#rrggbb`, ou le neutre `#999999`
 */
function couleurCssSure(valeur) {
    const c = String(valeur == null ? '' : valeur).trim();
    if (/^#[0-9a-fA-F]{6}$/.test(c)) return c;
    // `#RGB` est une écriture légitime : on la développe plutôt que de la
    // rejeter, sinon un suffixe alpha ajouté ensuite (`${couleur}22`) produirait
    // du CSS invalide.
    if (/^#[0-9a-fA-F]{3}$/.test(c)) return '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3];
    return '#999999';
}

/**
 * La couleur d'un CODE de niveau, lue dans l'échelle qui a produit ce code.
 *
 * ⮕ #575 (lot 4 du plan SOLO, rapport §3 n° 4). Les badges d'artefacts
 * choisissaient leur couleur en SITUANT la note dans `echelles.find(e => e.active)
 * || echelles[0]` — l'échelle « active, sinon la première », devinée, alors que
 * chaque évaluation porte la sienne. Et quand il n'y en avait aucune, ils
 * repliaient sur quatre couleurs IDME derrière `note >= 85 / 75 / 65`.
 *
 * Deux défauts en un : la couleur pouvait CONTREDIRE le code affiché juste à
 * côté (situer 82 dans une autre échelle ne redonne pas forcément le niveau que
 * l'évaluation a enregistré), et hors IDME elle ne voulait plus rien dire.
 *
 * ⮕ On ne situe plus rien : le code est DÉJÀ connu, on lit sa couleur dans SON
 * échelle. Sans échelle résolue, sans code, ou sans couleur saisie : le neutre.
 *
 * @param {string} code - le code de niveau enregistré par l'évaluation
 * @param {string} echelleId - l'échelle de cette évaluation
 * @returns {string} un `#rrggbb` sûr, neutre si rien ne se résout
 */
function couleurDuNiveau(code, echelleId) {
    if (code == null || String(code).trim() === '') return '#999999';
    const echelle = (typeof obtenirEchelleResolue === 'function')
        ? obtenirEchelleResolue(echelleId || null)
        : null;
    if (!echelle || !Array.isArray(echelle.niveaux)) return '#999999';
    const cherche = String(code).trim().toUpperCase();
    const niveau = echelle.niveaux.find(function(n) {
        return n && String(n.code == null ? '' : n.code).trim().toUpperCase() === cherche;
    });
    return niveau ? couleurCssSure(niveau.couleur) : '#999999';
}

// Lot C des traces (1.278, 16 déc. 2026) : `niveauxEtGradientDesEvaluations` (#575, le dégradé et la légende des barres
// « Forces et défis ») est retirée avec ces barres. L'onglet se rend en trois listes (js/profil-forces-defis.js).

/**
 * LE niveau dans lequel se lit la note globale d'un élève — ou la raison pour
 * laquelle il n'y en a pas.
 *
 * ⮕ #575 (lot 4 du plan SOLO) — EXTRAIT, PAS ÉCRIT. Ce raisonnement vivait déjà,
 * au complet, dans `genererSectionPerformance` (pas 3c-1 de #542, 27 août) ; le
 * bloc « Développement des habiletés » du MÊME écran, lui, affichait une lettre
 * IDME par un ternaire en dur (`P >= 85 ? 'E' : …`). Deux réponses différentes à
 * la même question, sur la même page, pour le même élève. L'extraction met la
 * règle à UN endroit plutôt que d'en recopier une seconde version — c'est le
 * patron que #529 a passé une session à défaire.
 *
 * ⮕ LA RÈGLE, TELLE QUE GRÉGOIRE L'A TRANCHÉE LE 27 AOÛT 2026 : « c'est la
 * pratique de notation qui établit la note globale de l'élève ». C'est donc elle
 * qui dit dans quoi cette note se lit. Une sommative répond « aucune échelle » —
 * et c'est la bonne réponse, pas un manque : un pourcentage pondéré n'a jamais
 * prétendu être un niveau atteint.
 *
 * Aucun repli : sans échelle, `niveau` vaut `null` et l'appelant n'affiche pas de
 * code. Jamais une lettre inventée.
 *
 * @param {string} da - Numéro de DA
 * @param {number} pourcentage - la note globale, 0-100
 * @returns {Object} `{ niveau, survol, raison }` — `niveau` est l'objet niveau de
 *   l'échelle (avec son `code`), ou `null` ; `survol` est le texte d'infobulle
 *   (explication SOLO quand il y en a une, sinon la cause) ; `raison` est nulle
 *   quand la lecture a abouti.
 */
function lireNiveauNoteGlobale(da, pourcentage) {
    const lecture = lireEchelleNoteGlobale(da);

    const niveau = lecture.echelle
        ? situerPourcentageDansEchelle(pourcentage, lecture.echelle)
        : null;

    if (!niveau) {
        return { niveau: null, survol: lecture.message || '', raison: lecture.raison || 'hors-echelle' };
    }

    // Le niveau atteint est ce qu'on LIT ; SOLO est ce qui l'explique, et il
    // reste au SURVOL — décision de Grégoire sur le comparateur, même esprit
    // ici : ne pas mettre une taxonomie en vedette devant un enseignant qui ne
    // l'emploie pas.
    return { niveau: niveau, survol: survolNiveauAtteint(niveau), raison: null };
}

/**
 * Le texte du SURVOL d'un niveau atteint, au profil (note globale et lecture par
 * critère) : ces survols sont rendus hors de la carte SOLO.
 * Observation SOLO activée : le palier SOLO et son explication, ou le nom du niveau
 * et ce qui manque pour l'interpréter (`interpreterNiveauAtteint`).
 * Désactivée (#1117, suite — 20 oct. 2026) : le NOM du niveau, seul. Ni palier, ni
 * l'invitation à poser une étiquette SOLO : elle renvoie à un champ que #1117 masque.
 * @param {Object} niveau - le niveau atteint (`situerPourcentageDansEchelle`)
 * @returns {string}
 */
function survolNiveauAtteint(niveau) {
    if (!etiquettesSOLOLuesParDepistage()) {
        return niveau ? String(niveau.nom || niveau.code || '').trim() : '';
    }
    const solo = (typeof interpreterNiveauAtteint === 'function')
        ? interpreterNiveauAtteint(niveau)
        : { interpretee: false, texte: '', message: '' };
    return solo.interpretee
        ? solo.libelleSOLO + ' — ' + solo.texte
        : (solo.texte || '') + (solo.message ? ' · ' + solo.message : '');
}

/**
 * L'échelle dans laquelle se lit la note globale d'un élève, selon la FAMILLE de la pratique
 * assignée au groupe-cours — ou la raison pour laquelle il n'y en a pas.
 *
 * ⮕ LOT N7 (23 sept. 2026) — LA RÈGLE VIT ICI, ET SEULEMENT ICI. Décision de Grégoire (22 sept.,
 * soir) : pour une Standards, le niveau se lit dans l'échelle COMMUNE AUX ÉVALUATIONS de l'élève
 * (`obtenirEchelleCommuneDesEvaluations`, #575, sa règle du 27 août) — jamais dans l'échelle
 * rangée dans la pratique (`config.echelle`) : mesuré par N1a, le « M » d'une échelle remplacée
 * (#648) y disparaissait. Et son principe : « L'échelle IDME est ma pratique personnelle. On ne
 * peut l'imposer à aucun utilisateur. » Aucune échelle, aucun code, aucune borne ici : on route.
 *
 * Avant, `obtenirPratiqueActuelle` rendait l'instance du REGISTRE de la famille, qui portait la
 * règle ; c'était sa dernière raison d'être (N2 avait retiré le P historique). Elle part, avec
 * les méthodes `obtenirEchelleNoteGlobale` de PratiquePANStandards et de PratiqueSommative.
 * On route sur la DÉSIGNATION, pas sur l'instance : une Standards adoptée sans échelle avant
 * #898 n'a pas d'instance constructible, mais ses évaluations ont une échelle, et son niveau
 * s'affichait — il s'affiche toujours.
 *
 *   · standards      → l'échelle commune des évaluations (règle A) ; si elles ne s'accordent
 *                      pas, aucune échelle et la cause nommée ;
 *   · sommative      → aucune échelle : une note pondérée n'est pas un niveau atteint ;
 *   · specifications → aucune échelle, comme avant ce lot (« pratique sans méthode ») : lui en
 *                      donner une serait une décision de didactique, pas un refactor ;
 *   · autre (dénotation…) → la pratique assignée répond elle-même (`PratiqueConfigurable`).
 *
 * @param {string} da - Numéro de DA
 * @returns {Object} `{ echelle, raison, message }`
 */
function lireEchelleNoteGlobale(da) {
    const sansMethode = { echelle: null, raison: 'pratique-sans-methode', message: '' };
    const designation = (typeof designerPratiqueActive === 'function') ? designerPratiqueActive() : null;
    if (!designation || designation.etat !== 'ok') return sansMethode;

    switch (designation.famille) {
        case 'standards':
            return (typeof obtenirEchelleCommuneDesEvaluations === 'function')
                ? obtenirEchelleCommuneDesEvaluations(da)
                : { echelle: null, raison: 'helper-absent', message: 'Le module de calcul du profil n\'est pas disponible.' };
        case 'sommative':
            return {
                echelle: null,
                raison: 'note-chiffree',
                message: 'La pratique cumulative établit la note globale comme un pourcentage '
                    + 'pondéré. Elle ne la situe dans aucune échelle de niveaux — c\'est une note, '
                    + 'pas un niveau atteint.'
            };
        case 'specifications':
            return sansMethode;
        default: {
            const pratique = (typeof resoudrePratiqueActive === 'function') ? resoudrePratiqueActive().pratique : null;
            return (pratique && typeof pratique.obtenirEchelleNoteGlobale === 'function')
                ? pratique.obtenirEchelleNoteGlobale(da)
                : sansMethode;
        }
    }
}

/* =====================================================================
   #1195 (1.286) — LA GRILLE DE DÉPISTAGE, PROPRE À CHAQUE TRIMESTRE
   Décision de Grégoire (10 déc. 2026) : un réglage par trimestre ; dans un ancien
   trimestre sans grille désignée, l'écran propose d'en choisir une ; rien n'est
   réécrit sans geste.

   La préférence globale `grilleReferenceDepistage` (preferencesUtilisateur) portait
   UN id pour tous les trimestres : choisir la grille de l'hiver faisait dire à
   l'automne « la grille désignée a été supprimée ».

   Clé : `<trim>_grilleDepistage` = { grilleId, nom }. `grilleId: ''` = « aucune »,
   choisie exprès. `nom` n'est qu'un libellé (la fusion de deux codex le dit).
   UN lecteur (`lireGrilleDepistageDuTrimestre`), UN écrivain
   (`ecrireGrilleDepistageDuTrimestre`). L'ancienne préférence n'est plus écrite ;
   elle reste en place et n'est lue qu'ici, comme repli.
   ===================================================================== */

/**
 * Le choix de grille de dépistage du trimestre actif. N'ÉCRIT RIEN (#806).
 *
 * Ordre de lecture :
 *   1. la clé du trimestre (y compris « aucune » choisie exprès) ;
 *   2. sinon l'ancienne préférence globale, SI sa grille est dans ce trimestre :
 *      le trimestre où elle avait été choisie garde sa grille sans migration ;
 *      de même si sa grille n'existe plus NULLE PART (« a été supprimée », inchangé) ;
 *   3. sinon rien : la grille de l'ancienne préférence est celle d'un AUTRE
 *      trimestre, et `ancienneAilleurs` le dit.
 * ⚠ Liste de grilles VIDE : on ne peut pas savoir si l'ancienne préférence est
 * d'ici (IndexedDB pas encore hydratée, #806). Elle est rendue telle quelle, et le
 * diagnostic dit « grilles indisponibles », comme avant.
 *
 * @returns {{id: string, source: ('trimestre'|'ancienne'|null), ancienneAilleurs: boolean}}
 */
function lireGrilleDepistageDuTrimestre() {
    const propre = db.getSync(cle('grilleDepistage'), null);
    if (propre && typeof propre === 'object' && typeof propre.grilleId === 'string') {
        return { id: propre.grilleId, source: 'trimestre', ancienneAilleurs: false };
    }
    const ancienne = (typeof obtenirPreference === 'function'
        ? obtenirPreference('grilleReferenceDepistage') : '') || '';
    if (!ancienne) return { id: '', source: null, ancienneAilleurs: false };
    const grilles = db.getSync(cle('grillesTemplates'), []) || [];
    const listeVide = !Array.isArray(grilles) || grilles.length === 0;
    if (listeVide || grilles.some(g => g && g.id === ancienne)) {
        return { id: ancienne, source: 'ancienne', ancienneAilleurs: false };
    }
    // Absente d'ici : est-elle la grille d'un AUTRE trimestre (`resoudreModeleParId` cherche dans tous), ou
    // n'existe-t-elle plus nulle part ? Dans le second cas, rien ne change : l'id est rendu, et le diagnostic
    // dit « a été supprimée », comme avant.
    const ailleurs = typeof window.resoudreModeleParId === 'function' && !!window.resoudreModeleParId('grille', ancienne);
    if (!ailleurs) return { id: ancienne, source: 'ancienne', ancienneAilleurs: false };
    return { id: '', source: null, ancienneAilleurs: true };
}

/**
 * Enregistre le choix de grille de dépistage du trimestre actif, et rien d'autre :
 * l'ancienne préférence globale reste telle quelle.
 *
 * - En démo, rien n'est écrit (#829) : la démo résout sa grille à la lecture (#749).
 * - Trimestre clos : permis (supposition SB1 de la consigne du 22 déc. 2026). C'est
 *   un réglage de lecture, il ne touche aucune donnée d'élève ; d'où l'écriture par
 *   `db.setSync`, hors du refus de `sauvegarderDonneesSelonMode`.
 *
 * @param {string} grilleId - l'id choisi ; '' = « aucune », choisie exprès
 * @returns {boolean|undefined} le résultat de l'écriture ; undefined si rien n'est écrit
 */
function ecrireGrilleDepistageDuTrimestre(grilleId) {
    if (typeof estEnModeDemo === 'function' && estEnModeDemo()) return undefined;
    const id = typeof grilleId === 'string' ? grilleId : '';
    const grilles = db.getSync(cle('grillesTemplates'), []) || [];
    const grille = id ? grilles.find(g => g && g.id === id) : null;
    const cleEcrite = cle('grilleDepistage');
    const ecrit = db.setSync(cleEcrite, { grilleId: id, nom: grille ? (grille.nom || id) : (id ? id : 'Aucune grille') });
    if (typeof invaliderCacheLecture === 'function') invaliderCacheLecture(cleEcrite);
    return ecrit !== false;
}

/**
 * La grille de référence du dépistage, AVEC la cause quand il n'y en a pas.
 *
 * ⮕ #550 — CE QUI MANQUAIT, ET POURQUOI ÇA COMPTE. L'écran voyait `null` et
 * n'avait aucun moyen de savoir POURQUOI. Il affichait donc « Aucune force ni
 * défi identifié selon la taxonomie SOLO » — une phrase qui se lit comme un
 * verdict rassurant SUR L'ÉLÈVE, alors qu'elle voulait dire « je n'ai aucun
 * critère à quoi comparer ». Symptôme vécu par Grégoire le 27 août 2026 au
 * matin, sur ses données réelles.
 *
 * ⮕ C'est le patron A2/A3 de #542, que le lot 1 a refermé pour les conversions
 * d'échelle et le lot 3 pour les échelles absentes : **nommer la cause, parce
 * qu'une cause nommée se répare et qu'un silence ne se répare pas.** Même forme
 * de retour que `obtenirEchelleCommuneDesEvaluations` et
 * `diagnostiquerConversionNiveaux` — `{ …, raison, message }`.
 *
 * ⚠ TROIS CAUSES DISTINCTES, et elles ne demandent pas le même geste :
 *   · `aucune-grille-designee` — la préférence est vide. Fraîche installation,
 *     ou grille jamais choisie. C'est le cas de Grégoire ce matin-là.
 *   · `grille-introuvable` — la grille désignée n'est pas parmi celles du
 *     trimestre, ALORS QUE LA LISTE EN CONTIENT : elle a bien été supprimée.
 *   · `grilles-indisponibles` (#806) — la liste entière est vide. Ce n'est pas
 *     une suppression : c'est une base pas encore hydratée, ou un trimestre sans
 *     grilles. La préférence est CONSERVÉE, et le message le dit.
 *   · `grille-sans-criteres` — la grille existe et est bien désignée, mais elle
 *     est vide. L'écran serait tout aussi muet, pour une raison encore
 *     différente : c'est la grille qu'il faut remplir, pas en choisir une autre.
 *
 * ⛔ #806 (9 sept. 2026) — CETTE FONCTION N'ÉCRIT PLUS RIEN. Elle effaçait la
 * préférence quand la grille ne se résolvait pas (« auto-nettoyage »), ce qui
 * faisait perdre son choix à Grégoire à chaque course d'hydratation d'IndexedDB.
 * Un chemin d'affichage constate ; il ne détruit pas un réglage. Le corollaire
 * pour les tests : `grille-introuvable` s'observe autant de fois qu'on l'appelle,
 * et la préférence vaut toujours ce que l'utilisateur y a mis.
 *
 * Verrouillé par `tests/unit/sentinelle-550-grille-reference-cause-nommee.test.js`.
 *
 * @returns {Object} `{ grille, raison, message }` — `grille` non nulle et `raison`
 *   nulle quand une grille utilisable est désignée.
 */
function diagnostiquerGrilleReferenceDepistage() {
    // Le chemin de réglage est cité tel qu'il s'écrit à l'écran : « Suivi ›
    // Dépistage », section « Grille de critères pour le dépistage »
    // (`index.html`). Un message qui envoie vers un libellé périmé est pire
    // qu'un message absent — il fait chercher.
    const OU = 'Suivi › Dépistage › « Grille de critères pour le dépistage »';

    // #1195 : le choix se lit par trimestre, en un seul endroit.
    const choix = lireGrilleDepistageDuTrimestre();
    const grilleId = choix.id;

    // DÉMO (#749 lot 1, 11 sept. 2026). La préférence est GLOBALE
    // (`preferencesUtilisateur`, docs/DATA-OWNERSHIP.md) : elle porte l'id d'une
    // grille du trimestre RÉEL de l'enseignant, qui n'existe pas dans
    // `demo_grillesTemplates`. Résultat mesuré à l'audit du 6 : 520 avertissements
    // « Pas de grille de référence » à l'ouverture du Suivi, « Défi spécifique »
    // à 0 en démo — ce que vingt collègues verraient le 14. Poser la préférence
    // à l'activation de la démo aurait ÉCRASÉ le choix réel de l'enseignant (la
    // classe de défaut de #806) : la démo se résout donc À LA LECTURE, sans rien
    // écrire — la grille désignée si elle est dans le pack, sinon la première
    // grille du pack qui a des critères. Hors démo, rien ne change.
    if (typeof estEnModeDemo === 'function' && estEnModeDemo()) {
        const grillesDemo = db.getSync(cle('grillesTemplates'), []) || [];
        const designee = grilleId ? grillesDemo.find(g => g && g.id === grilleId) : null;
        // #1425 : la grille d'un groupe à comparer porte le cours de ce groupe ; celles du pack n'en portent pas.
        const cours = db.getSync('infoCours', null);
        const duGroupe = cours && grillesDemo.find(g => g && g.isDemo && g.coursId && g.coursId === cours.id);
        const grilleDemo = designee || duGroupe || grillesDemo.find(g => g && g.isDemo
            && Array.isArray(g.criteres) && g.criteres.length > 0);
        if (grilleDemo && Array.isArray(grilleDemo.criteres) && grilleDemo.criteres.length > 0) {
            return { grille: grilleDemo, raison: null, message: null };
        }
    }

    if (!grilleId && choix.ancienneAilleurs) {
        // #1195 : un ancien choix existe, mais sa grille est celle d'un AUTRE trimestre.
        // Avant, l'écran disait « a été supprimée » : faux, elle vit ailleurs. Rien n'est
        // réécrit ; l'écran propose de choisir (`lien` : le geste qu'offre la carte).
        return {
            grille: null,
            raison: 'aucune-grille-dans-ce-trimestre',
            message: 'Aucune grille n\'est choisie pour le dépistage dans ce trimestre. '
                + 'Choisis-en une dans Suivi › Dépistage.',
            lien: 'ouvrirReferenceSoloAccompagnement'
        };
    }

    if (!grilleId) {
        return {
            grille: null,
            raison: 'aucune-grille-designee',
            message: 'Aucune grille de critères n\'est désignée pour le dépistage : il n\'y a '
                + 'rien à quoi comparer les résultats. Choisis-en une dans ' + OU + '.'
        };
    }

    const grilles = db.getSync(cle('grillesTemplates'), []);
    const grille = grilles.find(g => g.id === grilleId);

    if (!grille) {
        // ⛔⛔ #806 — CETTE FONCTION N'ÉCRIT PLUS. Elle écrivait, et c'est ce qui
        // faisait « disparaître » le réglage de Grégoire (rapporté le 9 sept. 2026 :
        // « il faut régulièrement que je l'enregistre à nouveau »).
        //
        // Ce qui vivait ici :
        //     definirPreference('grilleReferenceDepistage', '');
        // sous le nom rassurant d'« auto-nettoyage silencieux ». Il partait d'une
        // prémisse fausse : « la grille est absente de la liste DONC elle a été
        // supprimée ». `db.getSync(cle('grillesTemplates'), [])` rend `[]` aussi
        // quand IndexedDB n'est pas encore hydratée — et le localStorage de
        // Grégoire est saturé (5 119 Ko au rapport), donc ses grilles vivent en
        // IDB. UN SEUL RENDU DE PROFIL PARTI TROP TÔT SUFFISAIT À EFFACER SON
        // CHOIX, définitivement, sans qu'il voie rien.
        //
        // ⮕ LA RÈGLE, ET ELLE NE VAUT PAS QUE POUR CE FICHIER : un chemin
        // d'AFFICHAGE ne détruit pas un réglage de l'utilisateur. Il constate, il
        // nomme, il laisse la donnée intacte. Réparer d'office est exclu (CLAUDE.md,
        // « tarir n'est pas réparer ») : on tarit la source, le stock déjà effacé
        // se re-désigne à la main, une fois.
        //
        // ⚠ DEUX CAUSES SOUS UN MÊME SILENCE, et elles ne se disent pas pareil.
        // Affirmer « supprimée » quand la liste entière est vide, c'est mentir à
        // l'utilisateur sur ce qui s'est passé — et l'envoyer réparer ce qui n'est
        // pas cassé.
        const listeVide = !Array.isArray(grilles) || grilles.length === 0;
        if (listeVide) {
            console.warn(`[Depistage] Aucune grille chargée pour le trimestre — la référence "${grilleId}" est CONSERVÉE`);
            return {
                grille: null,
                raison: 'grilles-indisponibles',
                message: 'Aucune grille n\'est chargée pour ce trimestre : le dépistage n\'a '
                    + 'rien à quoi comparer les résultats pour l\'instant. Ton choix de grille est '
                    + 'conservé. Si l\'écran reste vide après un rechargement, revérifie ' + OU + '.'
            };
        }

        console.warn(`[Depistage] Grille de référence "${grilleId}" absente des ${grilles.length} grilles du trimestre`);
        return {
            grille: null,
            raison: 'grille-introuvable',
            message: 'La grille désignée pour le dépistage a été supprimée : il n\'y a plus '
                + 'rien à quoi comparer les résultats. Désignes-en une autre dans ' + OU + '.'
        };
    }

    if (!Array.isArray(grille.criteres) || grille.criteres.length === 0) {
        // ⚠ LA GRILLE EST RENDUE QUAND MÊME, et c'est délibéré. Avant #550,
        // `obtenirGrilleReferenceDepistage` rendait une grille vide telle quelle,
        // et ses treize appelants comptent là-dessus — celui qui veut son `nom`
        // le perdrait si on rendait `null` ici. Le contrat de l'adaptateur ne
        // change pas : ce qui s'ajoute, c'est une `raison` que seul l'écran lit.
        // Un correctif d'affichage n'a pas à modifier ce que douze autres sites
        // reçoivent.
        return {
            grille: grille,
            raison: 'grille-sans-criteres',
            message: 'La grille « ' + (grille.nom || grille.id) + ' » est désignée pour le '
                + 'dépistage, mais elle ne contient aucun critère. Ajoute-lui des critères, ou '
                + 'désignes-en une autre dans ' + OU + '.'
        };
    }

    return { grille: grille, raison: null, message: null };
}

/**
 * #1195 — le lien qui suit le message « Aucune grille n'est choisie pour le dépistage
 * dans ce trimestre » : il ouvre le réglage, sans rien choisir à la place de l'enseignant.
 * Vide pour toute autre cause (leurs messages nomment déjà le chemin).
 * @param {Object} lecture - rendu par `diagnostiquerGrilleReferenceDepistage`
 * @returns {string} HTML sûr (aucune donnée d'utilisateur)
 */
function lienChoisirGrilleDepistage(lecture) {
    if (!lecture || !lecture.lien) return '';
    return ' <button type="button" class="lien-reglages" data-action="' + lecture.lien + '" '
        + 'title="Ouvrir Suivi › Dépistage, à « Grille de critères pour le dépistage »">'
        + 'Choisir une grille</button>';
}

// =============================================================================
// #1118 (1.288, lot A) — LES DEUX INVITATIONS : RàI ET SOLO SONT ÉTEINTS AU DÉPART
// =============================================================================
//
// Une invitation est une porte vers LE réglage de Suivi › Dépistage, jamais un second réglage (Grégoire, 19 oct.
// 2026). RàI : dans la carte « Observation globale des besoins d'intervention » du Suivi du groupe, à la place
// des barres. SOLO : dans profil › Accompagnement, à la place de la carte SOLO. Mots VALIDÉS par Grégoire le
// 22 déc. 2026, 21 h 47 : ne pas les changer. « Ne plus proposer » : une préférence par invitation.
const INVITATIONS_OUTILS = {
    rai: {
        preference: 'activerRai',
        masquee: 'invitationRaiMasquee',
        caseDuReglage: 'v2-pref-rai',
        texte: 'Luciole peut repérer les étudiant·es qui auraient besoin d\'aide, d\'après leur note du cours à ce jour et leurs critères en difficulté. Ce dépistage adapte le modèle de la Réponse à l\'intervention (RàI). L\'activer ne change aucune note.',
        versLesGrilles: false
    },
    solo: {
        preference: 'afficherDescriptionsSOLO',
        masquee: 'invitationSoloMasquee',
        caseDuReglage: 'v2-pref-solo',
        texte: 'Luciole peut décrire comment l\'étudiant·e relie ses idées dans ses productions, d\'après la taxonomie SOLO. L\'activer ajoute un menu à chaque critère de tes grilles. Les critères créés avant portent « Aucun » : le dépistage ne les surveillera plus tant que tu n\'auras pas choisi leur niveau.',
        versLesGrilles: true
    }
};

/**
 * L'invitation est-elle à montrer ? Oui quand l'outil est éteint et que « Ne plus proposer » n'a pas été touché.
 * Jamais sur un service (supposition du lot) : ses mots parlent de la note du cours et des grilles d'un cours.
 * @param {'rai'|'solo'} sorte
 * @returns {boolean}
 */
function invitationOutilAProposer(sorte) {
    const def = INVITATIONS_OUTILS[sorte];
    if (!def || typeof obtenirPreference !== 'function') return false;
    if (typeof contexteActifEstService === 'function' && contexteActifEstService()) return false;
    return obtenirPreference(def.preference) === false && obtenirPreference(def.masquee) !== true;
}

/**
 * Le HTML d'une invitation, ou '' quand elle n'est pas à montrer.
 * @param {'rai'|'solo'} sorte
 * @returns {string} HTML sûr (aucune donnée d'utilisateur)
 */
function invitationOutilHTML(sorte) {
    if (!invitationOutilAProposer(sorte)) return '';
    const def = INVITATIONS_OUTILS[sorte];
    return '<div class="invitation-outil" data-invitation="' + sorte + '">'
        + '<p class="invitation-outil-texte">' + echapperHtml(def.texte) + '</p>'
        + '<div class="invitation-outil-actions">'
        + '<button type="button" class="btn btn-secondaire btn-compact" data-action="ouvrirOutilsObservation" data-param="' + def.caseDuReglage + '">Voir le réglage</button>'
        + (def.versLesGrilles
            ? '<button type="button" class="btn btn-secondaire btn-compact" data-action="naviguerVers" data-param="conception" data-param2="grille-criteres">Voir mes grilles</button>'
            : '')
        + '<button type="button" class="btn-lien-discret invitation-outil-fermer" data-action="nePlusProposerOutil" data-param="' + sorte + '">Ne plus proposer</button>'
        + '</div></div>';
}

/**
 * « Ne plus proposer » : écrit la préférence de l'invitation et la retire de l'écran (avec sa carte, dans le
 * profil, où elle est seule dans la sienne). Une écriture refusée la laisse en place.
 * @param {'rai'|'solo'} sorte
 * @returns {boolean} false si rien n'a été écrit
 */
function nePlusProposerOutil(sorte) {
    const def = INVITATIONS_OUTILS[sorte];
    if (!def || typeof definirPreference !== 'function') return false;
    if (definirPreference(def.masquee, true) === false) return false;
    document.querySelectorAll('.invitation-outil[data-invitation="' + sorte + '"]').forEach(function (invitation) {
        const carte = invitation.closest('.profil-carte-invitation');
        (carte || invitation).remove();
    });
    return true;
}

window.invitationOutilAProposer = invitationOutilAProposer;
window.invitationOutilHTML = invitationOutilHTML;
window.nePlusProposerOutil = nePlusProposerOutil;

/**
 * Obtient la grille de référence configurée pour le dépistage
 * Cette grille définit les critères utilisés pour identifier forces/défis
 *
 * ⮕ #550 — ADAPTATEUR. Tout le travail vit dans
 * `diagnostiquerGrilleReferenceDepistage` ; celle-ci n'en garde que la grille.
 * Le contrat est INCHANGÉ, et c'est délibéré : treize sites l'appellent, et
 * aucun n'avait besoin de changer pour que #550 soit réglé. Un seul chemin de
 * décision, donc un seul endroit où l'auto-nettoyage se produit.
 *
 * @returns {Object|null} - Grille complète avec {id, nom, criteres[], ...} ou null si non configurée
 */
function obtenirGrilleReferenceDepistage() {
    return diagnostiquerGrilleReferenceDepistage().grille;
}

/**
 * #740 (lot B du cadrage du 16 sept. 2026, tranché par Grégoire) — CE QUE LE
 * DÉPISTAGE LIT D'UNE GRILLE : ses critères, SAUF ceux réglés « Aucun » au menu
 * « Niveau SOLO ». Un tel critère compte dans la note du cours comme les autres
 * (la note ne passe pas par ici), mais aucun lecteur du dépistage ne le voit :
 * ni les barres et moyennes par critère, ni l'IPB, ni le défi principal de la
 * carte RàI, ni le défi spécifique, ni les cibles proposées par une intervention.
 * C'est la phrase de l'Aide : « le dépistage des fondations ne le surveille pas ».
 *
 * ⚠ UN SEUL ENDROIT. Avant, `calculerIPB` filtrait seul (sur « multistructurel »),
 * et les quatre autres lecteurs prenaient un critère « Aucun » noté I pour un
 * défi (constat C-6 de l'audit du 5 sept.). Tout lecteur du dépistage passe par
 * `criteresSurveillesParDepistage` (la liste) ou `trouverCritereDepistage`
 * (l'appariement d'un critère d'évaluation, dans `profil-etudiant-calculs.js`),
 * qui reposent tous deux sur ce prédicat. Pas de garde par site.
 *
 * Le défaut ne bouge pas : sans étiquette, un critère est multistructurel
 * (#542), donc surveillé. Seul « aucun » sort.
 *
 * ⮕ #1117, suite (Grégoire, 19 oct. 2026, 22 h 21) : « Aucun » n'exclut que si
 * l'observation SOLO est activée. Désactivée, le dépistage examine TOUS les
 * critères, sans lire leur étiquette — une grille faite par « Apporter mon
 * matériel » (toujours « aucun ») trouve donc ses défis.
 *
 * @param {Object|null} critere - un critère de la grille de référence
 * @returns {boolean}
 */
function estCritereSurveilleParDepistage(critere) {
    if (!critere) return false;
    if (!etiquettesSOLOLuesParDepistage()) return true;
    return critere.niveauSOLO !== 'aucun';
}

/**
 * #1117, suite (20 oct. 2026) — le dépistage lit-il les étiquettes SOLO des critères ?
 * Oui quand la case « Activer l'observation de la structure des résultats
 * d'apprentissage » (`afficherDescriptionsSOLO`) est cochée — même lecture `!== false`
 * que les autres lecteurs de la préférence. Sans `obtenirPreference` (bancs) : oui.
 * @returns {boolean}
 */
function etiquettesSOLOLuesParDepistage() {
    return typeof obtenirPreference !== 'function' || obtenirPreference('afficherDescriptionsSOLO') !== false;
}

/**
 * Les critères de la grille que le dépistage lit (voir `estCritereSurveilleParDepistage`).
 * @param {Object|null} grille - la grille de référence du dépistage
 * @returns {Array} - sous-ensemble de `grille.criteres`, dans l'ordre de la grille
 */
function criteresSurveillesParDepistage(grille) {
    if (!grille || !Array.isArray(grille.criteres)) return [];
    return grille.criteres.filter(estCritereSurveilleParDepistage);
}

/**
 * Les critères que lit le SUIVI DES FONDATIONS (`calculerIPB`), et que nomme le
 * sous-titre de sa barre au tableau de bord (`libelleCriteresMultiSurveilles`) :
 * UNE règle pour les deux, pour que la barre annonce ce que le calcul lit.
 * Observation SOLO activée : les multistructurels parmi les critères surveillés
 * (défaut si pas d'étiquette, #542). Désactivée (#1117, suite — Grégoire, 20 oct.,
 * 6 h 48, option A) : tous les critères surveillés, c'est-à-dire tous.
 * @param {Object|null} grille - la grille de référence du dépistage
 * @returns {Array} - sous-ensemble de `grille.criteres`, dans l'ordre de la grille
 */
function criteresSuiviFondations(grille) {
    const surveilles = criteresSurveillesParDepistage(grille);
    if (!etiquettesSOLOLuesParDepistage()) return surveilles;
    return surveilles.filter(c => (c.niveauSOLO || 'multistructurel') === 'multistructurel');
}

/**
 * Obtient la liste des critères de la grille de référence avec leurs valeurs pour un étudiant
 * Cette fonction remplace le tableau SRPNF codé en dur par une extraction dynamique
 *
 * @param {string} da - Numéro DA de l'étudiant
 * @returns {Array} - Tableau de { nom, valeur, cleNormalisee } ou tableau vide si erreur
 */
/**
 * Clé de moyenne d'un nom de critère (#529).
 *
 * ⚠ MÊME normalisation que `calculerMoyennesCriteres`, qui construit ses clés
 * ainsi. Toute divergence entre les deux rend les blocs silencieusement vides :
 * l'affichage cherche des clés que le calcul n'a pas produites, ne trouve
 * rien, et n'a aucun moyen de le signaler. D'où un seul endroit pour la règle.
 */
function cleCritere(nom) {
    return String(nom || '').toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/\s+/g, '');
}

/**
 * Les critères distincts d'un lot de copies, pour le graphique des critères d'un profil et sa légende (décision de
 * Grégoire, 27 nov. 2026) : deux noms qui ne diffèrent que par les majuscules, les accents ou les espaces sont UN
 * critère (`cleCritere`) ; « Structure » et « Structure du texte » restent deux. Le nom montré est celui de la copie la
 * plus récente (SUPPOSÉ : c'est l'orthographe que l'enseignant·e emploie maintenant). Rien n'est réécrit.
 * @param {Array} evaluations - copies portant `criteres: [{ critereNom }]`, dans n'importe quel ordre
 * @returns {Array<string>} les noms montrés, triés comme avant (`sort()`)
 */
function criteresDistinctsDesEvaluations(evaluations) {
    const parCle = new Map();
    (evaluations || []).slice()
        .sort((a, b) => String(a.dateEvaluation || '').localeCompare(String(b.dateEvaluation || '')))
        .forEach(e => (Array.isArray(e.criteres) ? e.criteres : []).forEach(c => {
            if (c && c.critereNom) parCle.set(cleCritere(c.critereNom), c.critereNom);
        }));
    return Array.from(parCle.values()).sort();
}

// Lot C des traces (1.278, 16 déc. 2026) : `criteresDeLaGrillePourAffichage` (#529, les critères de la grille de
// référence pour les barres « Forces et défis ») est retirée avec ces barres : l'onglet lit tous les critères du
// cours (`CriteresDuCours`, QC4).

function obtenirCriteresAvecValeurs(da) {
    const grille = obtenirGrilleReferenceDepistage();
    if (!grille || !grille.criteres || grille.criteres.length === 0) {
        console.warn('⚠️ Pas de grille de référence - impossible d\'obtenir les critères');
        return [];
    }

    // #1259 (1.287) : la même correspondance que le suivi. Un critère relié à un objectif laisse sa ligne à cet objectif.
    const lecture = lireMoyennesSuivies(da);
    if (!lecture) {
        console.warn('⚠️ Pas de moyennes calculées pour DA', da);
        return [];
    }
    const moyennesCriteres = lecture.moyennes;

    // Construire le tableau dynamiquement depuis la grille — sans les critères
    // « Aucun » (#740) : `moyennesCriteres` ne porte pas leur clé, et `?? 0`
    // en ferait une valeur de 0 %.
    const lignes = criteresSurveillesParDepistage(grille).map(critere => {
        // #553 — la même clé que `calculerMoyennesCriteres` : le nom normalisé entier,
        // sans rabotage de « francais… » (deux critères de français gardent chacun leur valeur).
        const cleNormalisee = cleCritere(critere.nom);

        return {
            nom: critere.nom,
            valeur: moyennesCriteres[cleNormalisee] ?? 0,
            cleNormalisee: cleNormalisee
        };
    }).filter(ligne => !lecture.remplaces.has(ligne.cleNormalisee));
    // Les objectifs, après les critères restés à leur nom ; `cleNormalisee` porte leur clé suivie (`OBJ:…`).
    lecture.objectifs.forEach((etiquette, cleObjectif) => {
        lignes.push({ nom: etiquette, valeur: moyennesCriteres[cleObjectif] ?? 0, cleNormalisee: cleObjectif, objectif: true });
    });
    return lignes;
}

/**
 * Initialise le module de profil étudiant
 * Appelée automatiquement par 99-main.js au chargement
 *
 * FONCTIONNEMENT:
 * 1. Vérifie que les éléments DOM existent
 * 2. Attache les événements si nécessaire
 *
 * NOTE: Ce module est principalement appelé par d'autres modules
 * via afficherProfilComplet(da)
 */
function initialiserModuleProfilEtudiant() {

    // Vérifier que le conteneur existe
    const container = document.getElementById('contenuProfilEtudiant');
    if (!container) {
        return;
    }

}

/* ===============================
   🔧 FONCTIONS HELPERS
   =============================== */

// calculerTousLesIndices → déplacé dans indices.js (#206)

// #821 lot A (10 sept. 2026) — `interpreterMobilisation` (neuf branches par
// conjonction sur A et C, bornes 70 / 80 / 90) vit dans
// `contexte-qualification.js`, LE SEUL endroit où les règles qui qualifient un
// contexte sont écrites côte à côte. Déplacée telle quelle, sans alias ici.

// ⚠⚠ #542 lot 3, pas 3c-3 — `interpreterPerformance` A ÉTÉ SUPPRIMÉE, ET ELLE
// N'A PAS ÉTÉ REMPLACÉE : SON RÉSULTAT N'ÉTAIT LU NULLE PART.
//
// Elle portait le plus gros gisement de valeurs en dur du dépistage : QUATRE
// seuils (0,85 / 0,75 / 0,65 / 0,40) ET un TROISIÈME jeu de descriptions SOLO
// reformulées — « Maîtrise étendue des compétences avec transfert à d'autres
// contextes » pour l'abstrait étendu, « Points pertinents identifiés, liens à
// consolider » pour le multistructurel, et ainsi de suite. Elle était exportée
// sur `window`, et ses deux voisines `interpreterCompletion` et
// `interpreterAssiduite` lisent leurs seuils par `obtenirSeuil` : elle seule ne
// consultait rien.
//
// ⮕ CE QUE LA VÉRIFICATION A MONTRÉ. Ses deux appelants
// (`profil-etudiant-sections-affichage.js`) rangeaient le résultat dans une
// variable `interpP`… que rien ne lisait. Grep récursif sur tout le dépôt :
// deux appels, une définition, un export, une ligne de sentinelle d'exports.
// Aucun appel dynamique par nom (`window[...]`) ne la rattrape. Ses quatre
// descriptions ne se sont jamais affichées.
//
// ⮕ La consigne du lot 3 la donnait pour vivante — « elle est exportée sur
// `window` et son résultat s'affiche ». C'est faux, et c'est ce qui change le
// geste : la brancher sur l'échelle de l'utilisateur aurait rendu vivant du
// code mort. Le retrait est complet, avec ses deux appels et son export.
//
// ⮕ CE QUI SUBSISTE DE SON RÔLE : la performance globale est située dans
// l'échelle de la pratique depuis le pas 3c-1, et interprétée par l'étiquette
// SOLO du niveau atteint (`situerPourcentageDansEchelle` +
// `interpreterNiveauAtteint`). C'est le chemin vivant, celui qui s'affiche.
//
// Verrouillé par `tests/unit/sentinelle-542-3c3-depistage-sans-seuils.test.js`.

// #821 lot A (10 sept. 2026) — `interpreterCompletion` et `interpreterAssiduite`
// (un seuil sur un scalaire, réglable par `obtenirSeuil('interpretation.*')`,
// plus une borne fixe à 60 %) vivent dans `contexte-qualification.js`.

// Exporter les fonctions vers window (décision étape 1 b — convention systématique
// cross-zones, Écart #4 MODULES-MAP §2.3).
// ⮕ Ce libellé annonçait « les 16 fonctions ». Le compte réel était de 19 au
// 27 août 2026, AVANT l'ajout de #542 : le chiffre s'était périmé en silence à
// coups d'extractions. Il est retiré plutôt que corrigé — un compte figé dans un
// commentaire se re-périme au prochain ajout.
window.obtenirTermeProduction = obtenirTermeProduction;
window.genreTermeProduction = genreTermeProduction;
window.accordTermeProduction = accordTermeProduction;
window.situerPourcentageDansEchelle = situerPourcentageDansEchelle;
window.interpreterNiveauAtteint = interpreterNiveauAtteint;
window.obtenirNombreProductionsPourPatterns = obtenirNombreProductionsPourPatterns;
window.obtenirIdsProductionsEvaluables = obtenirIdsProductionsEvaluables;
window.formaterNombrePeriodes = formaterNombrePeriodes;   // #871 — le seul formatage d'un nombre de périodes
window.obtenirGrilleReferenceDepistage = obtenirGrilleReferenceDepistage;
// #740 — le seul filtre SOLO « Aucun » du dépistage.
window.estCritereSurveilleParDepistage = estCritereSurveilleParDepistage;
window.criteresSurveillesParDepistage = criteresSurveillesParDepistage;
// #1117, suite — SOLO désactivé : tous les critères ; la règle du suivi des fondations ; le survol du niveau.
window.etiquettesSOLOLuesParDepistage = etiquettesSOLOLuesParDepistage;
window.criteresSuiviFondations = criteresSuiviFondations;
window.survolNiveauAtteint = survolNiveauAtteint;
// #550 — le diagnostiqueur qui NOMME la cause quand il n'y a pas de grille.
window.diagnostiquerGrilleReferenceDepistage = diagnostiquerGrilleReferenceDepistage;
// #1195 (1.286) : le lecteur et l'écrivain uniques de la grille de dépistage du trimestre, et le lien de l'écran.
window.lireGrilleDepistageDuTrimestre = lireGrilleDepistageDuTrimestre;
window.ecrireGrilleDepistageDuTrimestre = ecrireGrilleDepistageDuTrimestre;
window.lienChoisirGrilleDepistage = lienChoisirGrilleDepistage;
window.cleCritere = cleCritere;
window.criteresDistinctsDesEvaluations = criteresDistinctsDesEvaluations;   // 27 nov. 2026 : le graphique des critères et sa légende
window.obtenirCriteresAvecValeurs = obtenirCriteresAvecValeurs;
window.initialiserModuleProfilEtudiant = initialiserModuleProfilEtudiant;
// `window.interpreterPerformance` retiré au pas 3c-3 de #542 — la fonction n'existe plus.
window.couleurCssSure = couleurCssSure;                    // #575 — la couleur utilisateur, filtrée, pour TOUS les sites
window.couleurDuNiveau = couleurDuNiveau;                  // #575 — la couleur d'un code, dans SON échelle
window.lireNiveauNoteGlobale = lireNiveauNoteGlobale;      // #575 — LA règle, pour les deux blocs du profil

})();
