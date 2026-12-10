/* ===============================
   MODULE: GESTION DES JETONS D'ÉVALUATION
   Version: Beta 90 - Refonte ciblée

   ⚠️ PRINCIPES DE CONCEPTION:
   - Pas d'ID spéciaux (tous les ID sont EVAL_[timestamp])
   - Propriétés explicites (jetonDelaiApplique, repriseDeId, etc.)
   - Sauvegardes cohérentes via obtenirDonneesSelonMode/sauvegarderDonneesSelonMode
   - Pas de reload de page
   =============================== */

(function() {
'use strict';

/* ===============================
   FONCTIONS HELPER DE CONFIGURATION
   =============================== */

/**
 * #328 L2-c — Normalise une config de jetons (forme plate OU imbriquée) vers la forme
 * canonique imbriquée attendue par les consommateurs (`actif`, `delai.nombre`,
 * `reprise.nombre`, `repriseCiblee`…). Les jetons d'une pratique ont vécu sous 3 formes :
 *   - PLATE        : `{nombre, delaiDuree, repriseOriginale, cibleeActif, cibleePlafond}`
 *   - IMBRIQUÉE    : `{actif, delai{}, reprise{}, repriseCiblee{}}`  (config.jetons)
 *   - IMBRIQUÉE v2 : idem mais champ d'activation `activer`         (configuration.jetons, wizard)
 * La conversion PLATE → canonique est IDENTIQUE à l'ancien `_synchroniserJetonsPratique`
 * (préservation stricte du miroir dégonflé). Une forme NON reconnue ⇒ `null` (repli sûr
 * et visible — jamais absorbée en silence).
 *
 * @param {object|null} brut - jetons bruts portés par la pratique
 * @returns {object|null} config canonique, ou null si non reconnue
 */
/**
 * #853 (13 sept. 2026) — « Permettre un délai sur une reprise », réglage de la PRATIQUE.
 * Grégoire : « la question dépend de l'utilisateur, je ne veux pas imposer ma pratique à moi. »
 * La clé n'apparaît dans la config canonique QUE si le réglage est coché : absent (toute
 * pratique antérieure, importée ou partagée) = comportement antérieur (refus), et les configs
 * existantes restent identiques à l'octet (sentinelle L2c).
 * Formes : `delaiSurReprise` (PLATE, formulaire de gestion) ; `delai.surReprise` (IMBRIQUÉE, assistant).
 */
function _optionDelaiSurReprise(valeur) {
    return valeur === true ? { surReprise: true } : {};
}

/**
 * Les VALEURS de départ des jetons (2 / 2 / 2, reprise ciblée active) : ce qu'un réglage incomplet reçoit pour ses
 * champs absents, et ce que le formulaire de la pratique pré-remplit.
 * ⚠ 28 nov. 2026 (décision de Grégoire, 8 h 42) : ce n'est PLUS ce que vaut une pratique sans réglage. Du 29 oct. au
 * 28 nov., le moteur prêtait ces jetons, actifs, à toute pratique sans réglage, et sa fiche s'affichait cochée. Sans
 * déclaration, pas de jetons : voir `jetonsSansDeclaration`.
 */
function jetonsParDefaut() {
    return {
        actif: true,
        delai: { nombre: 2, dureeJours: 2 },  // 🆕 Beta 95.7 : défaut 2 jours
        reprise: { nombre: 2, maxParProduction: 1, archiverOriginale: true },
        repriseCiblee: { actif: true, nombre: 2, plafondNote: null }
    };
}

/**
 * SANS DÉCLARATION, PAS DE JETONS (décision de Grégoire, 28 nov. 2026, 8 h 42) — ce que vaut une pratique qui ne porte
 * AUCUN réglage de jetons, ancienne ou neuve : les valeurs du défaut (pour ce qu'un écran doit pré-remplir), jetons
 * ÉTEINTS. Il étend aux pratiques d'avant le 29 oct. la règle posée pour l'élève (D5, 24 sept.) et pour toute pratique
 * neuve (29 oct.). Changement de comportement du moteur, pas une réécriture : aucune pratique n'est modifiée. Les jetons
 * déjà accordés se lisent sur les évaluations, pas ici : ils restent comptés, affichés et retirables.
 */
function jetonsSansDeclaration() {
    return Object.assign(jetonsParDefaut(), { actif: false });
}

/**
 * LES JETONS DE DÉLAI SÉPARÉS DES JETONS DE REPRISE (décision de Grégoire, 4 déc. 2026, 19 h 05) — les deux nombres du
 * bloc plat. Depuis le 7 déc., la fiche écrit `nombreDelai` et `nombreReprise` ; la reprise déclarée de la vue simple
 * écrit `nombreDelai: 0` et `nombreReprise: null`, une reprise offerte SANS COMPTER, qui n'a pas de maximum.
 * LE STOCK : un bloc d'avant ne porte que `nombre`, qui vaut pour les deux, lu comme avant (`|| 2` compris : un ancien
 * `nombre: 0` restait 2). Rien n'est réécrit. Un nombre neuf se lit tel quel : 0 vaut 0.
 * @returns {{delai:number, reprise:number, repriseSansMaximum:boolean}} sans maximum : `reprise` vaut Infinity
 */
function _nombresDuBlocPlat(brut) {
    const unique = brut.nombre || 2;
    const entier = (v, repli) => { const n = Number(v); return (v !== null && v !== '' && Number.isFinite(n) && n >= 0) ? Math.floor(n) : repli; };
    const delai = brut.nombreDelai !== undefined ? entier(brut.nombreDelai, unique) : unique;
    const repriseSansMaximum = brut.nombreReprise === null;
    const reprise = repriseSansMaximum ? Infinity
        : (brut.nombreReprise !== undefined ? entier(brut.nombreReprise, unique) : unique);
    return { delai, reprise, repriseSansMaximum };
}

/** Une reprise offerte sans compter (`reprise.sansMaximum`) : aucun « sur N » ne se dit ni ne se compare. */
function repriseSansMaximum(config) {
    return !!(config && config.reprise && (config.reprise.sansMaximum === true || config.reprise.nombre === Infinity));
}

function _normaliserConfigJetons(brut) {
    if (!brut || typeof brut !== 'object') return null;

    // Jetons par défaut (décision de Grégoire, 29 oct. 2026) — UN « NON » EXPLICITE EST RESPECTÉ, quelle que soit la
    // forme. Avant : `{ activer: false }` seul (l'assistant, réponse « non ») n'était reconnu par aucune forme (null,
    // donc le défaut, actif) ; et la forme imbriquée lisait `actif` avant `activer` (la classe Spécifications étale
    // `{ activer: false }` sur un défaut `actif: true`) : actifs.
    const refuse = brut.actif === false || brut.activer === false;

    // Forme PLATE (marqueurs `nombre`/`nombreDelai`/`nombreReprise`/`delaiDuree`/`repriseOriginale`/`cibleeActif`).
    const estPlat = brut.nombre !== undefined || brut.nombreDelai !== undefined || brut.nombreReprise !== undefined
        || brut.delaiDuree !== undefined || brut.repriseOriginale !== undefined || brut.cibleeActif !== undefined;
    if (estPlat) {
        const nombres = _nombresDuBlocPlat(brut);
        return {
            actif: !refuse,
            delai: Object.assign({ nombre: nombres.delai, dureeJours: brut.delaiDuree || 2 },
                _optionDelaiSurReprise(brut.delaiSurReprise)),
            reprise: Object.assign({
                nombre: nombres.reprise,
                maxParProduction: 1,
                archiverOriginale: brut.repriseOriginale === 'archiver'
            }, nombres.repriseSansMaximum ? { sansMaximum: true } : {}),
            repriseCiblee: {
                actif: brut.cibleeActif || false,
                plafondNote: brut.cibleePlafond || null
            }
        };
    }

    // Forme IMBRIQUÉE (delai/reprise sont des objets). `activer` (wizard) → `actif`.
    if ((brut.delai && typeof brut.delai === 'object') || (brut.reprise && typeof brut.reprise === 'object')) {
        const d = brut.delai || {};
        const r = brut.reprise || {};
        const rc = brut.repriseCiblee || null;
        return {
            actif: !refuse,
            delai: Object.assign({ nombre: d.nombre != null ? d.nombre : 2, dureeJours: d.dureeJours != null ? d.dureeJours : 2 },
                _optionDelaiSurReprise(d.surReprise)),
            reprise: {
                nombre: r.nombre != null ? r.nombre : 2,
                maxParProduction: r.maxParProduction != null ? r.maxParProduction : 1,
                archiverOriginale: r.archiverOriginale !== false
            },
            // #328 L2-c (décision Grégoire, 27 juin) : repriseCiblee NON configurée sur la forme
            // imbriquée → défaut de l'app (ACTIF), cohérent avec jetonsParDefaut et avec le comportement
            // antérieur d'une pratique sans miroir. Une pratique qui veut l'éteindre pose actif:false.
            repriseCiblee: rc
                ? { actif: rc.actif !== false, nombre: rc.nombre != null ? rc.nombre : 2, plafondNote: rc.plafondNote != null ? rc.plafondNote : null }
                : { actif: true, nombre: 2, plafondNote: null },
            // Agrégat « jetons par élève » : porté UNIQUEMENT par la forme imbriquée (jamais par
            // la forme plate, que l'ancien miroir ne synchronisait pas avec ce champ). undefined si
            // absent → l'appelant retombe sur configurationJetons puis défaut (préservation stricte).
            nombreParEleve: brut.nombreParEleve
        };
    }

    // Le seul drapeau (`{ activer: false }`, `{ actif: false }`) : les jetons sont refusés, les valeurs sont celles du défaut.
    if (refuse) return jetonsSansDeclaration();

    // Forme non reconnue → null (repli LOUD : obtenirConfigJetons retombe sur le défaut).
    return null;
}

/**
 * Le réglage de jetons que porte une pratique, à l'emplacement que le moteur lit en premier :
 * configuration.jetons (assistant) → config.jetons → jetons (plat, formulaire). `null` sans réglage.
 */
function _jetonsBrutsDeLaPratique(pratique) {
    if (!pratique) return null;
    return (pratique.configuration && pratique.configuration.jetons)
        || (pratique.config && pratique.config.jetons)
        || pratique.jetons
        || null;
}

/**
 * Jetons par défaut (29 oct. 2026) — CE QUE LE MOTEUR RÉSOUT POUR UNE PRATIQUE DONNÉE : son réglage normalisé, sinon
 * AUCUN jeton (`jetonsSansDeclaration`, 28 nov. 2026 ; avant : le défaut, actif). Lu par le formulaire de la pratique (la case et les valeurs affichées), qui n'a plus sa propre lecture.
 * (Le repli `modalitesEvaluation.configurationJetons` du trimestre n'a plus d'écrivain : il n'est pas reflété ici.)
 * @param {object} pratique - une entrée de `pratiquesConfigurables`
 * @returns {object} configuration canonique
 */
/**
 * Familles par réglages (28 nov. 2026) — LES JETONS QUE CETTE PRATIQUE DÉCLARE, ou `null` sans réglage reconnu : le bloc
 * qu'elle PORTE, normalisé, sans le défaut du moteur. C'est la lecture de `obtenirConfigJetonsPratique` (et donc de
 * `jetonsDeclares`, D5 du 24 sept. 2026), sur une pratique donnée plutôt que sur un identifiant : la famille déduite
 * (`familleDeduiteDeLaPratique`, registre) la lit, pour dire si des jetons de reprise sont réellement offerts. Pure.
 * @param {object} pratique - une pratique (bibliothèque, modèle, aperçu de l'assistant)
 * @returns {object|null} configuration canonique, ou null
 */
function configJetonsDeclareeDeLaPratique(pratique) {
    return _normaliserConfigJetons(_jetonsBrutsDeLaPratique(pratique));
}

function configJetonsResolueDeLaPratique(pratique) {
    return configJetonsDeclareeDeLaPratique(pratique) || jetonsSansDeclaration();   // 28 nov. 2026 : sans déclaration, pas de jetons
}

/**
 * Jetons par défaut (décision de Grégoire, 29 oct. 2026) — UNE PRATIQUE NEUVE PORTE UN CHOIX EXPLICITE : sans réglage de
 * jetons, elle les refuse (`jetons: { actif: false }`, le bloc plat que le formulaire relit et que sa case change). Une
 * pratique qui porte déjà un réglage n'est pas touchée. Appelée à la CRÉATION seulement (l'assistant) : une pratique
 * existante sans réglage garde les jetons du défaut. Mute et rend la pratique.
 */
function poserJetonsRefusesSiAucunReglage(pratique) {
    if (pratique && !_jetonsBrutsDeLaPratique(pratique)) pratique.jetons = { actif: false };
    return pratique;
}

/**
 * #328 L2-c — Dérive la config des jetons depuis la PRATIQUE ACTIVE (SSOT vivante),
 * en remplacement du miroir `modalitesEvaluation.configPAN.jetons` (décision D3 : pas de
 * snapshot, la config suit la pratique vivante). Lit la pratique configurable du
 * groupe-cours actif (ou demandée pour la simulation #307), puis normalise ses jetons.
 * Renvoie `null` pour une pratique codée-dur (aucune entrée configurable) → l'appelant
 * retombe sur son repli historique.
 *
 * @param {string|null} pratiqueIdDemande - pratique à inspecter (#307) ; absent ⇒ active
 * @returns {object|null} config canonique des jetons, ou null
 */
function obtenirConfigJetonsPratique(pratiqueIdDemande = null) {
    // Lot N1b (21 sept. 2026) : sans pratique demandée, l'id que rend LA désignation (un ancien
    // pointeur mène à SA pratique de bibliothèque) ; sans pratique assignée, aucune config de jetons.
    const pratiqueId = pratiqueIdDemande
        || (typeof obtenirIdPratiqueActive === 'function' ? obtenirIdPratiqueActive() : null);
    if (!pratiqueId) return null;

    const pratiques = db.getSync(cle('pratiquesConfigurables'), null) || [];
    if (!Array.isArray(pratiques)) return null;
    const pratique = pratiques.find(p => p && p.id === pratiqueId);
    if (!pratique) return null;

    return configJetonsDeclareeDeLaPratique(pratique);
}

/**
 * Obtient la configuration des jetons.
 * #328 L2-c : DÉRIVE de la pratique active (SSOT) ; le miroir `configPAN.jetons` n'est
 * plus lu. Repli historique conservé pour les pratiques codées-dur : `configurationJetons`
 * (format v2 plat) puis valeurs par défaut.
 * @returns {object} Configuration des jetons avec valeurs par défaut
 */
function obtenirConfigJetons() {
    // SSOT : config dérivée de la pratique active vivante.
    const depuisPratique = obtenirConfigJetonsPratique();
    if (depuisPratique) {
        return depuisPratique;
    }


    // Fallback: configurationJetons (format plat du module v2) et convertir
    const modalites = db.getSync(cle('modalitesEvaluation'), null) || {};
    const configV2 = modalites.configurationJetons;
    if (configV2) {
        return {
            actif: configV2.jetonsActif !== false,
            delai: {
                nombre: configV2.nombreParEleve || 2,
                dureeJours: configV2.dureeDelaiJours || 2
            },
            reprise: {
                nombre: configV2.nombreParEleve || 2,
                maxParProduction: 1,
                archiverOriginale: configV2.gestionOriginale === 'archiver'
            },
            repriseCiblee: {
                actif: configV2.repriseCibleeActif || false,
                plafondNote: configV2.plafondCiblee || null
            }
        };
    }

    // 28 nov. 2026 (décision de Grégoire, 8 h 42) : sans déclaration (ni la pratique, ni l'ancien réglage du trimestre),
    // le moteur ne prête plus les jetons du défaut. Vaut aussi pour la pratique codée sans entrée de bibliothèque.
    return jetonsSansDeclaration();
}

/**
 * #941 lot S3 (D5, décision de Grégoire du 24 sept. 2026) — LES JETONS QUE LA PRATIQUE DÉCLARE,
 * ou `null`. Ce que l'élève lit des jetons (le bloc « Jetons utilisés » de la synthèse, PDF et
 * écran, et la mention « Note provisoire ») n'existe que si la pratique déclare des jetons ACTIFS.
 * Les valeurs par défaut de `obtenirConfigJetons` (2 / 2 / 2) n'atteignent jamais l'élève : il
 * lirait des délais et des reprises que son enseignant·e n'offre pas.
 *   · pratique configurable active : son bloc de jetons, s'il existe et est actif ;
 *   · sinon, l'ancien réglage explicite (`modalitesEvaluation.configurationJetons`), s'il est actif :
 *     c'est une déclaration de l'enseignant·e, pas un défaut ;
 *   · sinon : `null`.
 * `obtenirConfigJetons` garde ses défauts pour les gestes de l'enseignant·e (appliquer un jeton).
 */
function jetonsDeclares() {
    const depuisPratique = obtenirConfigJetonsPratique();
    if (depuisPratique) return depuisPratique.actif ? depuisPratique : null;
    const modalites = db.getSync(cle('modalitesEvaluation'), null) || {};
    if (!modalites.configurationJetons) return null;
    const config = obtenirConfigJetons();
    return (config && config.actif) ? config : null;
}

/* ===============================
   #1043 (10 déc. 2026) — UN COMPTE DE JETONS PAR TRIMESTRE ET PAR GROUPE-COURS

   Règle de Grégoire (9 déc. 2026, 18 h 10) : « Les jetons ne sont pas transmissibles d'un trimestre à l'autre ou
   d'un cours à l'autre. »

   Mesuré : un jeton de délai ou de reprise n'a pas de compteur. C'est une marque sur une ÉVALUATION
   (`jetonDelaiApplique`, `jetonRepriseApplique`), et le compte est le nombre d'évaluations marquées. Les évaluations
   sont déjà rangées par trimestre ; chacune porte le cours où elle a été faite (`coursId`). Avant le lot, le compte
   prenait toutes les évaluations du trimestre : un·e étudiant·e inscrit·e à deux cours du même trimestre y partageait
   ses jetons. Le cours d'un jeton est donc celui de l'évaluation qui le porte.

   · Le cours demandé (celui de l'évaluation sur laquelle on agit), sinon le cours actif.
   · Une évaluation SANS `coursId` (d'avant) compte dans chaque cours : la même règle que le filtre de cours des
     lectures (`obtenirDonneesSelonMode`, modes.js). Sans cours actif, tout le trimestre est compté, comme avant.

   PAR GROUPE-COURS (décision de Grégoire, 10 déc. 2026). Une évaluation porte aussi son groupe-cours
   (`groupeCoursId`, posé par la sauvegarde). Le compte se fait dans le groupe-cours de l'évaluation sur laquelle on
   agit, sinon dans le groupe-cours actif. Une évaluation SANS `groupeCoursId` (d'avant) retombe sur la règle du
   cours ci-dessus. Si l'évaluation sur laquelle on agit n'a pas de groupe-cours, c'est son cours qui compte.
   =============================== */

/**
 * L'id du cours actif, ou null : `infoCours.id`, lu au stockage. C'est l'id que la sauvegarde pose sur une évaluation
 * (`obtenirCoursActifId`, cours.js) et celui que compare le filtre de cours des lectures (modes.js).
 * ⚠ `obtenirContexteCoursActif` (modes.js) n'est PAS exposé sur `window` : un `typeof … === 'function'` y rend faux
 * dans l'app et vrai sous un banc qui le fournit (mesuré le 10 déc. 2026 sous Chromium, le cours n'était jamais vu).
 */
function _coursActifDesJetons() {
    const infoCours = db.getSync('infoCours', null);
    return (infoCours && infoCours.id) ? String(infoCours.id) : null;
}

/** L'id du groupe-cours actif, ou null : `groupeCoursActif.id`, lu au stockage (patron de `cleEtudiantsSuivis`). */
function _groupeCoursActifDesJetons() {
    const gc = db.getSync('groupeCoursActif', null);
    return (gc && gc.id) ? String(gc.id) : null;
}

/**
 * Compte le nombre de jetons utilisés par un étudiant pour un type donné, dans UN groupe-cours du trimestre actif (#1043).
 * @param {string} da - Code permanent de l'étudiant
 * @param {string} type - Type de jeton ('delai', 'reprise' ou 'repriseCiblee')
 * @param {string|null} [coursId] - le cours où compter ; absent : le cours actif
 * @param {string|null} [groupeCoursId] - le groupe-cours où compter ; absent : le groupe-cours actif, sauf si un
 *   cours est demandé (l'évaluation sur laquelle on agit n'a pas de groupe-cours : son cours seul compte)
 * @returns {number} Nombre de jetons utilisés
 */
function compterJetonsUtilises(da, type, coursId, groupeCoursId) {
    // IMPORTANT: Utiliser directement db.getSync pour accéder aux données réelles
    const evaluations = db.getSync(cle('evaluationsSauvegardees'), []);
    const cours = coursId ? String(coursId) : _coursActifDesJetons();
    const groupe = groupeCoursId ? String(groupeCoursId) : (coursId ? null : _groupeCoursActifDesJetons());
    const marque = { delai: 'jetonDelaiApplique', reprise: 'jetonRepriseApplique', repriseCiblee: 'jetonRepriseCibleeApplique' }[type];
    if (!marque) return 0;

    return evaluations.filter(e =>
        e.etudiantDA === da &&
        e[marque] === true &&
        ((groupe && e.groupeCoursId)
            ? String(e.groupeCoursId) === groupe
            : (!cours || !e.coursId || String(e.coursId) === cours))
    ).length;
}

/**
 * Vérifie si un étudiant a encore des jetons disponibles
 * @param {string} da - Code permanent de l'étudiant
 * @param {string} type - Type de jeton ('delai' ou 'reprise')
 * @param {string|null} [coursId] - #1043 : le cours où compter ; absent : le cours actif
 * @param {string|null} [groupeCoursId] - #1043 : le groupe-cours où compter (voir `compterJetonsUtilises`)
 * @returns {boolean} true si des jetons sont disponibles
 */
function verifierDisponibiliteJeton(da, type, coursId, groupeCoursId) {
    const config = obtenirConfigJetons();

    // Vérifier que les jetons sont activés
    if (!config.actif) {
        return false;
    }

    // Compter les jetons utilisés
    const utilises = compterJetonsUtilises(da, type, coursId, groupeCoursId);

    // Comparer avec le nombre disponible
    if (type === 'delai') {
        return utilises < config.delai.nombre;
    } else if (type === 'reprise') {
        return utilises < config.reprise.nombre;
    }

    return false;
}

/**
 * #563 — Persiste les évaluations et DIT si l'écriture a été refusée.
 *
 * Les six sites d'écriture de ce module ignoraient le retour de
 * `sauvegarderDonneesSelonMode` : le jeton n'était pas enregistré, mais l'interface se
 * mettait à jour comme si tout allait bien — badges, notification de succès,
 * rafraîchissement de la liste. Au rechargement, le jeton avait disparu sans que
 * personne n'ait rien vu passer.
 *
 * Point de persistance UNIQUE : le prochain site d'écriture n'a plus à se
 * souvenir d'examiner le retour, il a juste à passer par ici.
 *
 * Lot B de l'enregistrement (27 sept. 2026) : l'échec est dit UNE fois, par le témoin
 * commun, que `sauvegarderDonneesSelonMode` fait parler avec le geste (« Non enregistré –
 * ‹geste› : ‹raison› »). L'ancien toast « Modification non enregistrée » est retiré. La
 * fonction rend `true` ou `false`, jamais une chaîne (#786).
 *
 * @param {Array} evaluations - Le tableau complet à persister
 * @param {string} geste - Ce que l'utilisateur croyait faire, pour le message
 * @returns {boolean} true si l'écriture a bien eu lieu, false sinon
 */
function _persisterEvaluationsJetons(evaluations, geste) {
    return sauvegarderDonneesSelonMode('evaluationsSauvegardees', evaluations, { geste }) === true;
}

/**
 * #607 — combien de fichiers actifs sont liés à cette évaluation. Lecture
 * seule : sert à ANNONCER dans le `confirm` ce que le geste va emporter, avant
 * qu'il l'emporte.
 * @param {string} evaluationId
 * @returns {number}
 */
function _compterFichiersDeEvaluation(evaluationId) {
    if (!evaluationId) return 0;
    if (typeof travauxStockage === 'undefined' || !travauxStockage) return 0;
    return travauxStockage.obtenirFichiersTravaux()
        .filter(f => f.evaluationId === evaluationId).length;
}

/**
 * #607 (constat S5 de l'audit du 30 août 2026) — les fichiers d'une évaluation
 * qui disparaît ne peuvent pas rester actifs.
 *
 * La liste résout le fichier de chaque ligne SANS `id` (`liste-evaluations.js`),
 * donc par le repli (DA, production) → « le plus récent par dateModification ».
 * Un fichier de reprise orphelin est TOUJOURS le plus récent de la paire : sans
 * ce détachement, la ligne de l'originale restaurée ouvre le travail de la
 * reprise qu'on vient d'effacer.
 *
 * Deux modes, parce que les deux gestes ne disent pas la même chose :
 *  - `corbeille` : la reprise est annulée, le travail remis pour elle n'a plus
 *    de raison d'être actif — il part à la corbeille (blob intact, restaurable).
 *  - `delier` : l'originale est supprimée au profit de la reprise
 *    (`archiverOriginale: false`). L'élève a bien remis ce travail : on ne le
 *    jette pas, on coupe seulement son lien vers une évaluation disparue.
 *
 * À appeler APRÈS `_persisterEvaluationsJetons`, et seulement s'il a rendu `true` (#617,
 * 13 sept. 2026 — appelé avant, un refus d'écriture laissait le fichier à la corbeille et
 * l'évaluation en place). Les deux écritures se suivent sans point d'attente entre elles.
 *
 * @param {string} evaluationId - ID de l'évaluation qui disparaît
 * @param {string} mode - 'corbeille' ou 'delier'
 * @returns {number} nombre de fichiers touchés
 */
function _detacherFichiersDeEvaluation(evaluationId, mode) {
    if (!evaluationId) return 0;
    if (typeof travauxStockage === 'undefined' || !travauxStockage) return 0;

    const fichiers = travauxStockage.obtenirFichiersTravaux()
        .filter(f => f.evaluationId === evaluationId);

    fichiers.forEach(f => {
        if (mode === 'corbeille') {
            travauxStockage.deplacerEnCorbeille(f.id);
        } else {
            travauxStockage.mettreAJourFichier(f.id, { evaluationId: '', estReprise: false });
        }
    });

    return fichiers.length;
}

/* ===============================
   JETON DE DÉLAI
   =============================== */

/**
 * Applique un jeton de délai à une évaluation
 * @param {string} evaluationId - ID de l'évaluation
 * @returns {boolean} Succès ou échec
 */
function appliquerJetonDelai(evaluationId) {

    // IMPORTANT: Utiliser directement localStorage pour éviter le conflit avec les modes
    const evaluations = db.getSync(cle('evaluationsSauvegardees'), []);
    const evaluation = evaluations.find(e => e.id === evaluationId);

    if (!evaluation) {
        notifications.erreur('Erreur', 'Évaluation introuvable');
        return false;
    }

    // Vérifier la disponibilité des jetons de délai pour cet étudiant
    const da = evaluation.etudiantDA;
    // #1043 : le compte est celui du groupe-cours (à défaut, du cours) de CETTE évaluation.
    if (!verifierDisponibiliteJeton(da, 'delai', evaluation.coursId, evaluation.groupeCoursId)) {
        const config = obtenirConfigJetons();
        const utilises = compterJetonsUtilises(da, 'delai', evaluation.coursId, evaluation.groupeCoursId);
        notifications.erreur(
            'Jetons épuisés',
            `Plus de jetons de délai disponibles (${utilises}/${config.delai.nombre} utilisés)`
        );
        return false;
    }

    // Obtenir la configuration (durée du délai, et #853 : délai permis sur une reprise ?)
    const config = obtenirConfigJetons();

    // Une copie REMPLACÉE ne compte plus : jamais de délai sur elle.
    if (evaluation.remplaceeParId) {
        notifications.erreur('Conflit', 'Cette évaluation a une reprise : un délai ne s\'y applique pas.');
        return false;
    }
    // #853 (13 sept. 2026) — un délai SUR une reprise dépend du réglage de la pratique
    // (`delai.surReprise`, absent = refus, comportement antérieur). Grégoire : « je ne veux pas
    // imposer ma pratique à moi ».
    // (`config.delai` est toujours posé : les trois constructeurs de config et le défaut le portent.)
    if (evaluation.repriseDeId && config.delai.surReprise !== true) {
        notifications.erreur('Conflit', 'Ta pratique ne permet pas de délai sur une reprise (réglage des jetons)');
        return false;
    }
    const dureeDelai = config.delai.dureeJours;

    // Appliquer le jeton
    evaluation.jetonDelaiApplique = true;
    evaluation.dateApplicationJetonDelai = new Date().toISOString();
    evaluation.delaiAccorde = true;
    evaluation.dureeDelaiJours = dureeDelai; // Stocker la durée appliquée

    // Journal de bord — jeton de délai
    if (typeof Journal !== 'undefined') {
        Journal.ajouterEntree(evaluation,
            Journal.ACTIONS.JETON_APPLIQUE,
            { type: 'delai', dureeJours: dureeDelai });
    }

    // Sauvegarder via sauvegarderDonneesSelonMode (bloque en mode anonymisation)
    if (!_persisterEvaluationsJetons(evaluations, 'Application du jeton de délai')) return false;


    // Mettre à jour evaluationEnCours si c'est l'évaluation active
    if (window.evaluationEnCours?.idModification === evaluationId) {
        window.evaluationEnCours.jetonDelaiApplique = true;
        window.evaluationEnCours.dateApplicationJetonDelai = evaluation.dateApplicationJetonDelai;
        window.evaluationEnCours.delaiAccorde = true;
    }

    // Rafraîchir l'affichage
    if (typeof afficherBadgesJetons === 'function') {
        afficherBadgesJetons();
    }

    // Recalculer les indices
    if (typeof calculerEtStockerIndicesCP === 'function') {
        calculerEtStockerIndicesCP();
    }

    // Rafraîchir le tableau
    if (typeof initialiserListeEvaluations === 'function') {
        setTimeout(() => initialiserListeEvaluations(), 150);
    }

    notifications.succes('Jeton de délai appliqué');
    return true;
}

/**
 * Retire un jeton de délai d'une évaluation
 * @param {string} evaluationId - ID de l'évaluation
 * @returns {boolean} Succès ou échec
 */
function retirerJetonDelai(evaluationId) {

    // IMPORTANT: Utiliser directement localStorage pour éviter le conflit avec les modes
    const evaluations = db.getSync(cle('evaluationsSauvegardees'), []);
    const evaluation = evaluations.find(e => e.id === evaluationId);

    if (!evaluation) {
        notifications.erreur('Erreur', 'Évaluation introuvable');
        return false;
    }

    // Retirer le jeton
    delete evaluation.jetonDelaiApplique;
    delete evaluation.dateApplicationJetonDelai;
    delete evaluation.delaiAccorde;
    delete evaluation.dureeDelaiJours;

    // Sauvegarder via sauvegarderDonneesSelonMode (bloque en mode anonymisation)
    if (!_persisterEvaluationsJetons(evaluations, 'Retrait du jeton de délai')) return false;


    // Mettre à jour evaluationEnCours si c'est l'évaluation active
    if (window.evaluationEnCours?.idModification === evaluationId) {
        delete window.evaluationEnCours.jetonDelaiApplique;
        delete window.evaluationEnCours.dateApplicationJetonDelai;
        delete window.evaluationEnCours.delaiAccorde;
    }

    // Rafraîchir l'affichage
    if (typeof afficherBadgesJetons === 'function') {
        afficherBadgesJetons();
    }

    // Recalculer les indices
    if (typeof calculerEtStockerIndicesCP === 'function') {
        calculerEtStockerIndicesCP();
    }

    // Rafraîchir le tableau
    if (typeof initialiserListeEvaluations === 'function') {
        setTimeout(() => initialiserListeEvaluations(), 150);
    }

    notifications.succes('Jeton de délai retiré');
    return true;
}

/* ===============================
   JETON DE REPRISE
   =============================== */

/**
 * Applique un jeton de reprise à une évaluation
 * Crée une nouvelle évaluation qui remplace l'originale
 *
 * @param {string} evaluationOriginaleId - ID de l'évaluation à remplacer
 * @param {boolean} archiverOriginale - Si true, archive l'originale; sinon la supprime (optionnel, lit config si omis)
 * @param {Object} [options] - { silencieux: false } pour supprimer les notifications ;
 *   #1007 (2a-2) : `codexPropose: true` saute la proposition du codex (déjà faite par
 *   l'appelant pour tout un lot) ; sur « Annuler » dans la fenêtre, la fonction pose
 *   `options.codexRefuse = true` avant de rendre null (un appelant en lot s'arrête là).
 * @returns {Promise<object|null>} La nouvelle évaluation créée, ou null si échec
 */
async function appliquerJetonReprise(evaluationOriginaleId, archiverOriginale, options) {
    if (archiverOriginale === undefined) archiverOriginale = null;
    var silencieux = options && options.silencieux;

    // IMPORTANT: Utiliser directement localStorage pour éviter le conflit avec les modes
    const evaluations = db.getSync(cle('evaluationsSauvegardees'), []);
    const indexOriginal = evaluations.findIndex(e => e.id === evaluationOriginaleId);

    if (indexOriginal === -1) {
        if (!silencieux) notifications.erreur('Erreur', 'Évaluation introuvable');
        return null;
    }

    const evaluationOriginale = evaluations[indexOriginal];
    const da = evaluationOriginale.etudiantDA;

    // #724 (13 sept. 2026) — garde symétrique à celle d'`appliquerJetonDelai` : une évaluation
    // déjà REMPLACÉE (par une reprise, ou par réconciliation d'un doublon #360) ne compte plus.
    // En faire une reprise créait une copie qui héritait de `remplaceeParId` — donc exclue de tout
    // calcul de note — et que la garde `maxParProduction` ne voyait pas (pas de jetonRepriseApplique).
    // Une reprise de reprise reste permise : c'est `maxParProduction` qui la borne.
    if (evaluationOriginale.remplaceeParId || evaluationOriginale.reconcilieParDoublon) {
        if (!silencieux) notifications.erreur('Conflit', 'Cette évaluation est déjà remplacée : applique la reprise sur celle qui compte.');
        return null;
    }

    // Tableau de notation (9 nov. 2026, relecture neuve) : un résultat saisi sans grille n'a pas de reprise. La reprise
    // naissait déverrouillée (hors de la note) et le tableau écrivait dedans sans qu'elle compte ; la vider laissait
    // l'originale pointer vers une copie disparue. Son résultat se change au tableau. Mots validés par Grégoire, mot pour mot (9 nov. 2026, 16 h 20).
    if (evaluationOriginale.sansGrille === true) {
        if (!silencieux) notifications.info('Résultat saisi sans grille', 'Cette production a été évaluée dans Évaluation › Tableau de notation : c\'est là que tu changes son résultat, sans reprise.');
        return null;
    }

    // Vérifier la disponibilité des jetons de reprise pour cet étudiant
    // #1043 : le compte est celui du groupe-cours (à défaut, du cours) de CETTE évaluation.
    if (!verifierDisponibiliteJeton(da, 'reprise', evaluationOriginale.coursId, evaluationOriginale.groupeCoursId)) {
        const config = obtenirConfigJetons();
        const utilises = compterJetonsUtilises(da, 'reprise', evaluationOriginale.coursId, evaluationOriginale.groupeCoursId);
        if (!silencieux) notifications.erreur(
            'Jetons épuisés',
            'Plus de jetons de reprise disponibles (' + utilises + '/' + config.reprise.nombre + ' utilisés)'
        );
        return null;
    }

    // Vérifier le nombre maximum de reprises par production
    const config = obtenirConfigJetons();
    const productionId = evaluationOriginale.productionId;

    // Compter combien de reprises existent déjà pour cette production et cet étudiant
    const reprisesExistantes = evaluations.filter(e =>
        e.etudiantDA === da &&
        e.productionId === productionId &&
        e.jetonRepriseApplique === true
    ).length;

    if (reprisesExistantes >= config.reprise.maxParProduction) {
        if (!silencieux) notifications.erreur(
            'Limite atteinte',
            'Maximum de reprises atteint pour cette production (' + reprisesExistantes + '/' + config.reprise.maxParProduction + ')'
        );
        return null;
    }

    // Utiliser la config pour déterminer si on archive ou supprime l'originale
    // Si le paramètre n'est pas fourni, utiliser la valeur de la config
    if (archiverOriginale === null) {
        archiverOriginale = config.reprise.archiverOriginale;
    }

    // #1007 (2a-2) — la pratique « supprimer l'originale » l'efface pour de bon : le codex est
    // proposé, après les gardes (un refus ne propose rien). L'archivage n'efface rien.
    // Après l'attente, la fonction repart du début : tout est relu et revérifié, sans redemander.
    if (!archiverOriginale && !(options && options.codexPropose)) {
        if (typeof Codex !== 'undefined' && !(await Codex.proposerAvantSuppression('repriseOriginale'))) return _codexRefuse(options);
        return appliquerJetonReprise(evaluationOriginaleId, archiverOriginale,
            Object.assign({}, options, { codexPropose: true }));
    }


    // ✅ CORRECTIF (30 déc 2025): Deep copy pour éviter la modification de l'original
    const copieOriginale = structuredClone(evaluationOriginale);

    // Créer la nouvelle évaluation (duplicata) avec un nouvel ID unique
    // Les scores de l'originale sont conservés — l'enseignant les modifiera lors de la réévaluation (sauf d'une copie non recevable, ci-dessous)
    const nouvelId = genererIdUnique('EVAL_');
    const nouvelleEvaluation = {
        ...copieOriginale,
        id: nouvelId,
        dateEvaluation: new Date().toISOString(),
        dateCreation: new Date().toISOString(),
        repriseDeId: evaluationOriginaleId, // Lien vers l'originale
        jetonRepriseApplique: true,
        dateApplicationJetonReprise: new Date().toISOString(),
        verrouillee: false, // Déverrouiller pour permettre modification
        dateModification: undefined,
        heureModification: undefined
    };
    // #720/#724 (13 sept. 2026) — la reprise naît PROPRE : elle ne recopie pas l'état que
    // l'originale portait comme copie jugée. Le délai déjà accordé (qui comptait un second jeton
    // au quota), le remplacement et l'archivage (qui l'excluaient de la note), la marque de
    // réconciliation et la reprise ciblée retirée restent sur l'originale.
    // #1175, troisième retouche (relecture de Cowork, 28 oct. 2026, 7 h 33) — le statut d'intégrité et ses preuves aussi :
    // la reprise est une nouvelle remise, que rien n'a encore jugée. Depuis que le statut fait la note et l'affichage, une
    // reprise accordée après un plagiat valait 0 et se montrait « Non recevable ». L'originale garde les siens.
    ['jetonDelaiApplique', 'dateApplicationJetonDelai', 'delaiAccorde', 'dureeDelaiJours',
        'jetonRepriseCibleeApplique', 'remplaceeParId', 'dateRemplacement', 'archivee',
        'dateArchivage', 'reconcilieParDoublon', 'statutIntegrite', 'notesIntegrite',
        // Lot « Un mot pour ton étudiant·e » (supposition de Cowork, 9 nov. 2026) — la reprise part sans le mot :
        // il s'écrit pour une production précise. L'originale garde le sien.
        'motPourEtudiant'].forEach(champ => { delete nouvelleEvaluation[champ]; });
    // #1175, quatrième retouche (relecture de Cowork, 28 oct. 2026, 8 h 20) — la reprise d'une copie NON RECEVABLE part vide :
    // ses niveaux ne se lisent nulle part (décision de Grégoire, 6 h 46), pas même sur la reprise qui les recopiait. Vidé :
    // les niveaux des critères, la note, le niveau final, la portée, les points, les comptes, la rétroaction et sa marque —
    // l'état d'un formulaire neuf. Une reprise ordinaire part toujours des niveaux de l'originale. L'originale ne bouge pas.
    if (typeof evaluationNonRecevable === 'function' && evaluationNonRecevable(evaluationOriginale)) {   // le prédicat du registre
        ['noteFinale', 'niveauFinal', 'ponderationCouverte', 'retroactionFinale', 'retroactionReecrite']
            .forEach(champ => { delete nouvelleEvaluation[champ]; });
        Object.assign(nouvelleEvaluation, { criteres: [], pointsAnalytiques: {}, donneesAlgorithmiques: {} });
    }


    // Journal de bord — jeton de reprise (avant splice pour garder la bonne référence)
    var refOriginale = evaluations[indexOriginal];
    if (typeof Journal !== 'undefined') {
        Journal.ajouterEntree(refOriginale,
            Journal.ACTIONS.JETON_APPLIQUE,
            { type: 'reprise', nouvelleId: nouvelleEvaluation.id });
        Journal.ajouterEntree(nouvelleEvaluation,
            Journal.ACTIONS.JETON_APPLIQUE,
            { type: 'reprise', originaleId: evaluationOriginaleId });
    }

    if (archiverOriginale) {
        // Option 1: Archiver l'originale
        evaluations[indexOriginal].remplaceeParId = nouvelleEvaluation.id;
        evaluations[indexOriginal].dateRemplacement = new Date().toISOString();
        evaluations[indexOriginal].archivee = true;
        evaluations[indexOriginal].dateArchivage = new Date().toISOString();
    } else {
        // Option 2: Supprimer l'originale.
        // Audit du 5 sept. 2026 (G-4) : `repriseDeId` désigne alors un id disparu. L'aval
        // est cohérent — retirer le jeton nettoie sans restaurer (`:692-699`), l'impact des
        // jetons rend `noteOriginale: null` — et la note du cours ne le lit pas. Commenté, pas de fiche.
        evaluations.splice(indexOriginal, 1);
    }

    // Ajouter la nouvelle évaluation
    evaluations.push(nouvelleEvaluation);

    // Sauvegarder via sauvegarderDonneesSelonMode (bloque en mode anonymisation)
    if (!_persisterEvaluationsJetons(evaluations, 'Application du jeton de reprise')) return null;

    // #607 — sans quoi le fichier de l'originale supprimée garde un evaluationId mort.
    // #617 (13 sept. 2026) : APRÈS l'écriture confirmée — délier avant, sur un refus, coupait le
    // fichier d'une originale restée en place.
    if (!archiverOriginale) _detacherFichiersDeEvaluation(evaluationOriginaleId, 'delier');

    // Recalculer les indices
    if (typeof calculerEtStockerIndicesCP === 'function') {
        calculerEtStockerIndicesCP();
    }

    // Rafraîchir le tableau
    if (typeof initialiserListeEvaluations === 'function') {
        setTimeout(() => initialiserListeEvaluations(), 150);
    }

    if (!silencieux) notifications.succes('Jeton de reprise appliqué (' + (archiverOriginale ? 'original gardé' : 'original supprimé') + ')');
    return nouvelleEvaluation;
}

/** #1007 (2a-2) — « Annuler » dans la fenêtre du codex : rien n'est fait, et l'appelant le sait. */
function _codexRefuse(options) {
    if (options) options.codexRefuse = true;
    return null;
}

/**
 * Retire un jeton de reprise d'une évaluation
 * Demande à l'utilisateur s'il veut archiver ou supprimer l'originale
 *
 * @param {string} evaluationId - ID de l'évaluation de reprise
 * @param {Object} [options] - #1007 (2a-2) : `codexPropose: true` après la proposition
 *   (la fonction repart du début, tout relu, sans redemander)
 * @returns {Promise<boolean>} Succès ou échec
 */
async function retirerJetonReprise(evaluationId, options) {
    const codexPropose = !!(options && options.codexPropose);

    // IMPORTANT: Utiliser directement localStorage pour éviter le conflit avec les modes
    const evaluations = db.getSync(cle('evaluationsSauvegardees'), []);
    const indexReprise = evaluations.findIndex(e => e.id === evaluationId);

    if (indexReprise === -1) {
        notifications.erreur('Erreur', 'Évaluation introuvable');
        return false;
    }

    const evaluationReprise = evaluations[indexReprise];

    // #725/#617 (13 sept. 2026) — les branches ci-dessous DÉCIDENT, elles n'agissent pas hors
    // du tableau : la notification de succès, la mise à la corbeille des fichiers de reprise et
    // le rechargement de l'originale attendent que l'écriture soit CONFIRMÉE (queue de fonction).
    // Avant : « Originale restaurée » et la corbeille partaient, puis l'écriture échouait.
    // Modèle : `retirerJetonDelai` (persister, puis dire).
    let messageSucces = 'Jeton de reprise retiré';
    let idFichiersACorbeille = null;
    let idOriginaleARecharger = null;

    // #141 — appelée sur une ORIGINALE remplacée (et non sur la reprise) :
    // proposer la restauration au lieu de l'ancien no-op au message menteur
    // (« Jeton de reprise retiré » sans rien faire).
    // #360 (Option A) — exclure un marqueur de réconciliation : un doublon
    // `reconcilieParDoublon` porte `remplaceeParId` SANS être une originale
    // archivée par reprise ; le traiter ici splice-supprimerait le survivant
    // légitime (perte de la vraie note) avec un message mensonger.
    if (evaluationReprise.remplaceeParId && !evaluationReprise.reconcilieParDoublon) {
        const indexRepriseLiee = evaluations.findIndex(e => e.id === evaluationReprise.remplaceeParId);
        const noteRepriseLiee = indexRepriseLiee !== -1 ? (evaluations[indexRepriseLiee].noteFinale || 0) : null;
        // #607 — même annonce du côté de l'originale.
        const nbFichiersLiesAnnonces = _compterFichiersDeEvaluation(evaluationReprise.remplaceeParId);
        // #1007 (2a-2) — la reprise liée part pour de bon (s'il y en a une) ; relu après l'attente.
        if (indexRepriseLiee !== -1 && !codexPropose) {
            if (typeof Codex !== 'undefined' && !(await Codex.proposerAvantSuppression('reprise'))) return false;
            return retirerJetonReprise(evaluationId, { codexPropose: true });
        }
        const confirmer = confirm(
            'Cette évaluation est l\'ORIGINALE d\'une reprise'
            + (noteRepriseLiee !== null ? ` (${formaterNotePourcentage(noteRepriseLiee)})` : '') + '.\n\n'
            + 'La restaurer supprimera la reprise.'
            + (nbFichiersLiesAnnonces
                ? ` Le ou les ${nbFichiersLiesAnnonces} fichier(s) remis pour la reprise iront à la corbeille (récupérables 30 jours).`
                : '')
            + ' Continuer ?'
        );
        if (!confirmer) return false;

        // #607 — capturer l'id AVANT le `delete` : sans cela, la lecture plus
        // bas rendait `undefined` et le fichier de la reprise restait actif.
        const idRepriseLiee = evaluationReprise.remplaceeParId;

        delete evaluationReprise.remplaceeParId;
        delete evaluationReprise.dateRemplacement;
        delete evaluationReprise.archivee;
        delete evaluationReprise.dateArchivage;
        if (indexRepriseLiee !== -1) {
            evaluations.splice(indexRepriseLiee, 1);
            // #607 — le fichier remis pour la reprise part avec elle (après l'écriture, #617).
            idFichiersACorbeille = idRepriseLiee;
        }
        messageSucces = 'Originale restaurée' + (indexRepriseLiee !== -1 ? ', reprise supprimée' : '');
    } else {

    // Trouver l'évaluation originale si elle existe
    // #360 (Option A) — parité avec restaurerOriginaleSiReprise : exclure un
    // doublon réconcilié. Sans `!reconcilieParDoublon`, si un doublon note-égale
    // pointe le survivant (cas reprise-survivante), ce find() peut le renvoyer
    // AVANT l'originale archivée → on ressuscite le doublon (re-double-compte) et
    // on splice la reprise légitime (perte de note) — exactement ce qu'on ferme.
    const evaluationOriginale = evaluations.find(e =>
        e.etudiantDA === evaluationReprise.etudiantDA &&
        e.productionId === evaluationReprise.productionId &&
        e.remplaceeParId === evaluationId &&
        !e.reconcilieParDoublon
    );

    if (evaluationOriginale) {
        // #141 — décocher le jeton = DÉFAIRE la reprise, un seul confirm,
        // défaut sûr (Annuler = aucun changement). L'ancienne branche
        // « OK = entériner la reprise » est RETIRÉE : une reprise assumée se
        // garde en laissant le jeton en place (l'originale archivée est la
        // trace) ; l'entérinement effaçait repriseDeId et fabriquait un état
        // orphelin irréparable depuis l'interface (bug terrain 10 juin).
        const noteOriginale = evaluationOriginale.noteFinale || 0;
        const noteReprise = evaluationReprise.noteFinale || 0;

        // #607 — annoncer le sort du fichier AVANT de le décider.
        const nbFichiersAnnonces = _compterFichiersDeEvaluation(evaluationId);
        const mentionFichiers = nbFichiersAnnonces
            ? `\n\nLe ou les ${nbFichiersAnnonces} fichier(s) remis pour la reprise iront à la corbeille (récupérables 30 jours).`
            : '';

        // #1007 (2a-2) — la reprise part pour de bon ; relu après l'attente.
        if (!codexPropose) {
            if (typeof Codex !== 'undefined' && !(await Codex.proposerAvantSuppression('reprise'))) return false;
            return retirerJetonReprise(evaluationId, { codexPropose: true });
        }
        const confirmer = confirm(
            `Retirer le jeton de reprise ?\n\n` +
            `La reprise (${formaterNotePourcentage(noteReprise)}) sera supprimée et l'originale (${formaterNotePourcentage(noteOriginale)}) sera restaurée.` +
            mentionFichiers + `\n\n` +
            `(Pour conserver la reprise, garde simplement le jeton en place.)`
        );
        if (!confirmer) {
            return false; // aucun changement — le caller remet la checkbox
        }

        // Retirer les flags de l'originale
        delete evaluationOriginale.remplaceeParId;
        delete evaluationOriginale.dateRemplacement;
        delete evaluationOriginale.archivee;
        delete evaluationOriginale.dateArchivage;

        // Supprimer la reprise
        evaluations.splice(indexReprise, 1);

        // #607 — le fichier importé pour la reprise part avec elle, sinon il
        // reste « le plus récent » et la ligne de l'originale l'ouvre (après l'écriture, #617).
        idFichiersACorbeille = evaluationId;
        messageSucces = 'Reprise supprimée, originale restaurée';
        idOriginaleARecharger = evaluationOriginale.id;
    } else {
        // Pas d'originale trouvée, juste nettoyer les propriétés
        delete evaluationReprise.repriseDeId;
        delete evaluationReprise.jetonRepriseApplique;
        delete evaluationReprise.dateApplicationJetonReprise;
    }
    }

    // Sauvegarder via sauvegarderDonneesSelonMode (bloque en mode anonymisation).
    // Refus (`false`) → rien n'a bougé : ni succès annoncé, ni fichier déplacé ; le témoin commun dit l'échec.
    if (!_persisterEvaluationsJetons(evaluations, 'Retrait du jeton de reprise')) return false;

    // #607 — l'écriture a eu lieu : le détachement la suit sans point d'attente.
    const nbFichiersCorbeille = idFichiersACorbeille
        ? _detacherFichiersDeEvaluation(idFichiersACorbeille, 'corbeille') : 0;
    notifications.succes(messageSucces
        + (nbFichiersCorbeille ? ' — ' + nbFichiersCorbeille + ' fichier(s) de reprise mis à la corbeille' : ''));

    // Recharger l'originale
    if (idOriginaleARecharger && window.evaluationEnCours?.idModification === evaluationId) {
        setTimeout(() => {
            if (typeof modifierEvaluation === 'function') {
                modifierEvaluation(idOriginaleARecharger);
            }
        }, 500);
    }

    // Recalculer les indices
    if (typeof calculerEtStockerIndicesCP === 'function') {
        calculerEtStockerIndicesCP();
    }

    // Rafraîchir le tableau
    if (typeof initialiserListeEvaluations === 'function') {
        setTimeout(() => initialiserListeEvaluations(), 150);
    }

    // Rafraîchir les badges si on est sur cette évaluation
    if (window.evaluationEnCours?.idModification === evaluationId) {
        if (typeof afficherBadgesJetons === 'function') {
            afficherBadgesJetons();
        }
    }

    return true;
}

/* ===============================
   JETONS PERSONNALISÉS
   =============================== */

/**
 * Récupère tous les types de jetons (prédéfinis + personnalisés)
 * @returns {Array} Liste de tous les types de jetons
 */
function obtenirTousTypesJetons() {
    const config = obtenirConfigJetons();
    const typesJetons = [];

    // Jetons prédéfinis (toujours présents)
    typesJetons.push({
        id: 'delai',
        nom: 'Jeton de délai',
        description: 'Prolonge l\'échéance d\'une production',
        nombreTotal: config.delai?.nombre ?? 2,   // 7 déc. 2026 : 0 jeton de délai vaut 0
        predefini: true
    });

    typesJetons.push({
        id: 'reprise',
        nom: 'Jeton de reprise',
        description: 'Permet de refaire une évaluation',
        nombreTotal: config.reprise?.nombre ?? 2,   // sans maximum : Infinity (`repriseSansMaximum`)
        predefini: true
    });

    // Jeton de reprise ciblée (si activé — actif par défaut si l'objet existe)
    if (config.repriseCiblee && config.repriseCiblee.actif !== false) {
        typesJetons.push({
            id: 'repriseCiblee',
            nom: 'Jeton de reprise ciblée',
            description: 'Permet de refaire un seul critère d\'une évaluation',
            nombreTotal: config.repriseCiblee?.nombre || 2,
            predefini: true
        });
    }

    // Jetons personnalisés
    const typesPersonnalises = config.typesPersonnalises || [];
    typesPersonnalises.forEach(jeton => {
        typesJetons.push({
            id: jeton.id,
            nom: jeton.nom,
            description: jeton.description,
            nombreTotal: config.nombreParEleve || 2,
            predefini: false
        });
    });

    return typesJetons;
}

/**
 * Obtient le statut de tous les jetons pour un étudiant
 * @param {string} da - Code permanent de l'étudiant
 * @returns {Object} Statut des jetons { typeId: { utilises, total, restants } }
 */
function obtenirStatutJetonsEtudiant(da) {
    // #721 (jetons séparés, 7 déc. 2026 ; tari sans condition) : LIRE le statut n'écrit plus rien. Avant, il posait d'abord
    // `jetonsEtudiants[da] = {}` (`initialiserJetonsEtudiant`, retirée) : ouvrir un profil, même dans la démo, écrivait la clé
    // globale hors de la démo (trouvaille du 22 nov.). Le stock déjà écrit reste tel quel : des entrées vides, lues `|| 0`.

    const tousTypes = obtenirTousTypesJetons();
    const statut = {};

    tousTypes.forEach(type => {
        if (type.predefini) {
            // Pour les jetons prédéfinis, compter depuis les évaluations
            const utilises = compterJetonsUtilises(da, type.id);
            statut[type.id] = {
                nom: type.nom,
                utilises: utilises,
                total: type.nombreTotal,
                restants: Math.max(0, type.nombreTotal - utilises)
            };
        } else {
            // Pour les jetons personnalisés, lire le compte du groupe-cours actif (#1043)
            const utilises = lireJetonsEtudiant(da)[type.id] || 0;
            statut[type.id] = {
                nom: type.nom,
                utilises: utilises,
                total: type.nombreTotal,
                restants: Math.max(0, type.nombreTotal - utilises)
            };
        }
    });

    return statut;
}

/* ===============================
   #1043 (10 déc. 2026) — `jetonsEtudiants`, PAR TRIMESTRE ET PAR GROUPE-COURS

   Avant : une seule liste `jetonsEtudiants[da]` pour tous les trimestres et tous les cours (clé nue, #721).
   · ÉCRITURE : `<trim>_jetonsEtudiants_gc_<groupeCoursId>` (le groupe-cours actif ; décision de Grégoire du 10 déc.
     2026) ; `<trim>_jetonsEtudiants` sans groupe-cours actif.
   · LECTURE de l'entrée d'un·e étudiant·e : la clé du groupe-cours, puis celle du COURS
     (`<trim>_jetonsEtudiants_c_<coursId>`, le stock écrit pendant la 1.272, plus jamais écrit), puis celle du
     trimestre, puis l'ANCIENNE clé nue, lue seulement dans le trimestre de sa date (règle B).
   · L'ancienne clé n'est jamais écrite ni effacée (décision du 15 oct. 2026). À la première écriture pour un·e
     étudiant·e, SON entrée héritée est recopiée dans la clé du groupe-cours, puis modifiée là.
   Mêmes suffixes que `jugementsDenotation` (pratiques/denotation-jugements.js) ; nommé par la Réserve et CorrectionDA.
   =============================== */
const CLE_JETONS_ETUDIANTS = 'jetonsEtudiants';
const SUFFIXE_GC_JETONS = '_gc_';
// Le stock de la 1.272 (clé par cours) : lu, plus jamais écrit.
const SUFFIXE_COURS_JETONS = '_c_';

/**
 * La clé où S'ÉCRIVENT les jetons d'un groupe-cours du trimestre actif ; sans groupe-cours, la clé du trimestre. SANS
 * TRIMESTRE ACTIF (un espace où rien n'est encore créé), `cle()` rend le nom nu : tout se lit et s'écrit là, comme
 * avant le lot, sans suffixe.
 */
function cleJetonsDuGroupeCours(groupeCoursId) {
    const base = cle(CLE_JETONS_ETUDIANTS);
    if (base === CLE_JETONS_ETUDIANTS) return base;
    const id = (groupeCoursId === undefined) ? _groupeCoursActifDesJetons() : groupeCoursId;
    return id ? base + SUFFIXE_GC_JETONS + id : base;
}

/** La clé du COURS, le stock écrit pendant la 1.272 : lecture seule depuis le rangement par groupe-cours. */
function cleJetonsDuCours(coursId) {
    const base = cle(CLE_JETONS_ETUDIANTS);
    if (base === CLE_JETONS_ETUDIANTS) return base;
    const id = (coursId === undefined) ? _coursActifDesJetons() : coursId;
    return id ? base + SUFFIXE_COURS_JETONS + id : base;
}

function _lireObjetJetons(k) {
    const v = db.getSync(k, null);
    return (v && typeof v === 'object' && !Array.isArray(v)) ? v : {};
}

/**
 * L'ANCIENNE clé nue, en lecture seule, réduite à ce que le trimestre actif a le droit d'en lire (règle B, décision du
 * 10 déc. 2026). La date d'une entrée de jetons est celle de son dernier geste (`_historique`) ; une entrée sans
 * geste daté n'est lue que si le trimestre ne peut pas juger (`regleDuStockAncien`, trimestres.js). Sans trimestre
 * actif, `cle()` rend déjà l'ancienne clé : rien de plus ancien à lire.
 * @returns {object} `{ [da]: entrée }`
 */
function anciensJetonsDuTrimestre() {
    if (cle(CLE_JETONS_ETUDIANTS) === CLE_JETONS_ETUDIANTS) return {};
    const ancienne = _lireObjetJetons(CLE_JETONS_ETUDIANTS);
    const estDuTrimestre = (typeof window.regleDuStockAncien === 'function') ? window.regleDuStockAncien() : () => true;
    const vue = {};
    Object.keys(ancienne).forEach((da) => {
        const entree = ancienne[da];
        if (!entree || typeof entree !== 'object') return;
        const dates = (Array.isArray(entree._historique) ? entree._historique : [])
            .map((h) => h && h.date).filter((d) => typeof d === 'string').sort();
        if (estDuTrimestre(dates[dates.length - 1])) vue[da] = entree;
    });
    return vue;
}

/**
 * L'entrée de jetons d'un·e étudiant·e dans le groupe-cours actif : celle du groupe-cours, sinon celle du cours (stock
 * de la 1.272), sinon celle du trimestre, sinon celle de l'ancienne liste (règle B). Lecture seule ; rend `{}` sans entrée.
 * @param {string} da
 * @returns {object} `{ [jetonId]: nombre, _historique?: [] }`
 */
function lireJetonsEtudiant(da) {
    if (!da) return {};
    const cles = [];
    [cleJetonsDuGroupeCours(), cleJetonsDuCours(), cle(CLE_JETONS_ETUDIANTS)].forEach((k) => { if (cles.indexOf(k) === -1) cles.push(k); });
    const sources = cles.map(_lireObjetJetons);
    sources.push(anciensJetonsDuTrimestre());
    for (let i = 0; i < sources.length; i++) {
        const entree = sources[i][da];
        if (entree && typeof entree === 'object') return entree;
    }
    return {};
}

/**
 * Écrit l'entrée d'un·e étudiant·e dans la clé du groupe-cours actif : l'entrée lue (héritage compris) est recopiée,
 * modifiée par `mutateur`, puis écrite. Dès qu'un trimestre est actif, l'ancienne clé nue n'est plus jamais écrite, ni
 * la clé du cours.
 * @returns {boolean}
 */
function _ecrireJetonsEtudiant(da, mutateur) {
    const cleCible = cleJetonsDuGroupeCours();
    const entree = JSON.parse(JSON.stringify(lireJetonsEtudiant(da)));
    mutateur(entree);
    const jetons = _lireObjetJetons(cleCible);
    jetons[da] = entree;
    db.setSync(cleCible, jetons);
    return true;
}

/**
 * Attribue (utilise) un jeton personnalisé à un étudiant
 * @param {string} da - Code permanent de l'étudiant
 * @param {string} jetonId - ID du type de jeton
 * @param {string} motif - Motif de l'utilisation (optionnel)
 * @returns {boolean} Succès ou échec
 */
function attribuerJetonPersonnalise(da, jetonId, motif = '') {
    const statut = obtenirStatutJetonsEtudiant(da);

    // Vérifier que le jeton existe et qu'il en reste
    if (!statut[jetonId]) {
        console.error('Type de jeton introuvable:', jetonId);
        return false;
    }

    if (statut[jetonId].restants <= 0) {
        alert(`Plus de jetons "${statut[jetonId].nom}" disponibles pour cet·te étudiant·e.`);
        return false;
    }

    // Incrémenter le compteur et l'historique, dans la clé du cours actif (#1043)
    return _ecrireJetonsEtudiant(da, (entree) => {
        entree[jetonId] = (entree[jetonId] || 0) + 1;
        if (!entree._historique) entree._historique = [];
        entree._historique.push({
            jetonId: jetonId,
            action: 'attribue',
            motif: motif,
            date: new Date().toISOString()
        });
    });
}

/**
 * Retire (annule l'utilisation de) un jeton personnalisé d'un étudiant
 * @param {string} da - Code permanent de l'étudiant
 * @param {string} jetonId - ID du type de jeton
 * @returns {boolean} Succès ou échec
 */
function retirerJetonPersonnalise(da, jetonId) {
    const entreeLue = lireJetonsEtudiant(da);

    if (!entreeLue[jetonId] || entreeLue[jetonId] <= 0) {
        console.error('Aucun jeton à retirer pour:', da, jetonId);
        return false;
    }

    // Décrémenter le compteur et l'historique, dans la clé du cours actif (#1043)
    return _ecrireJetonsEtudiant(da, (entree) => {
        entree[jetonId] = Math.max(0, entree[jetonId] - 1);
        if (!entree._historique) entree._historique = [];
        entree._historique.push({
            jetonId: jetonId,
            action: 'retire',
            date: new Date().toISOString()
        });
    });
}

/* ===============================
   JETON DE REPRISE CIBLÉE — PLUS D'APPLICATION (#563, 29 août 2026)
   =============================== */

// `appliquerJetonRepriseCiblee` et `nettoyerEvaluationsRepriseCiblee` sont
// RETIRÉES. La première n'avait qu'un appelant — la case « Reprise ciblée » du
// formulaire d'évaluation, retirée par décision de Grégoire (option C : « retirons
// la case et voyons à l'usage ») ; la seconde n'en avait aucun. Le TYPE reste
// connu de la configuration et de l'affichage (`jetonRepriseCibleeApplique` sur
// les évaluations déjà créées, badge, bilan, filtre de la liste) : ces données
// existent, on ne les efface pas. Ce qui n'existe plus, c'est le geste qui en
// crée de nouvelles.

/* ===============================
   EXPORTS
   =============================== */

// Exporter les fonctions vers window pour qu'elles soient accessibles globalement
window.obtenirConfigJetons = obtenirConfigJetons;
window.jetonsDeclares = jetonsDeclares;   // #941 lot S3 (D5)
window.repriseSansMaximum = repriseSansMaximum;   // jetons séparés (7 déc. 2026) : aucun « sur N » sans maximum
window.obtenirConfigJetonsPratique = obtenirConfigJetonsPratique;
window.configJetonsDeclareeDeLaPratique = configJetonsDeclareeDeLaPratique;   // familles par réglages (28 nov. 2026)
window.configJetonsResolueDeLaPratique = configJetonsResolueDeLaPratique;   // jetons par défaut (29 oct. 2026) : le formulaire
window.poserJetonsRefusesSiAucunReglage = poserJetonsRefusesSiAucunReglage;   // jetons par défaut (29 oct. 2026) : l'assistant  // #328 L2-c (réutilisé par les lecteurs migrés)
window.compterJetonsUtilises = compterJetonsUtilises;
window.verifierDisponibiliteJeton = verifierDisponibiliteJeton;
window.appliquerJetonDelai = appliquerJetonDelai;
window.retirerJetonDelai = retirerJetonDelai;
window.appliquerJetonReprise = appliquerJetonReprise;
window.retirerJetonReprise = retirerJetonReprise;

// Jetons personnalisés
window.obtenirTousTypesJetons = obtenirTousTypesJetons;
window.obtenirStatutJetonsEtudiant = obtenirStatutJetonsEtudiant;
window.attribuerJetonPersonnalise = attribuerJetonPersonnalise;
window.retirerJetonPersonnalise = retirerJetonPersonnalise;
window.lireJetonsEtudiant = lireJetonsEtudiant;   // #1043
window.cleJetonsDuCours = cleJetonsDuCours;       // #1043 (stock de la 1.272, lecture)
window.cleJetonsDuGroupeCours = cleJetonsDuGroupeCours;   // #1043
window.anciensJetonsDuTrimestre = anciensJetonsDuTrimestre;   // #1043, règle B

// #612 (T6.6) — le trou de #607 avait une seconde porte : `supprimerEvaluation`
// (`js/liste-evaluations.js`), qui restaure l'originale d'une reprise depuis la
// LISTE sans toucher au fichier. Le geste est le même, il ne doit pas être
// réécrit là-bas — une seconde définition finirait par diverger (#557).
// Les deux IIFE ne se voient que par `window` : le souligné dit « pas une API ».
window._detacherFichiersDeEvaluation = _detacherFichiersDeEvaluation;
window._compterFichiersDeEvaluation = _compterFichiersDeEvaluation;



})();
