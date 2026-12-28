/**
 * PRATIQUE PAN-STANDARDS - Implémentation complète
 *
 * Pratique PAN Standards-Based Grading (SBG) selon l'approche de Grégoire Bédard.
 * Évaluation formative basée sur les N meilleurs artefacts de portfolio.
 *
 * CARACTÉRISTIQUES :
 * - Échelle de niveaux (ex: IDME - Incomplet, en Développement, Maîtrisé, Étendu)
 * - ✅ Critères d'évaluation configurables (grille de référence)
 * - Performance calculée sur N meilleurs artefacts (configurable: 3, 7 ou 12)
 * - Meilleur résultat retenu (non-rétrogradable)
 * - Détection défis spécifiques par critère
 * - Cibles RàI personnalisées selon pattern et défi principal
 *
 * TAXONOMIE : PAN-Standards (Standards-Based Grading)
 * - Distinction avec PAN-Spécifications (Pass/Fail, bundles)
 * - Distinction avec PAN-Dénotation (sans notes pendant le cours)
 *
 * VERSION : 2.0 (Taxonomie 4 familles)
 * DATE : 25 décembre 2025
 * AUTEUR : Grégoire Bédard (Labo Codex)
 */

(function() {
'use strict';

/**
 * Suggestion holistique partagée (mode / médiane / moyenne des notes par objectif).
 *
 * Helper PUR extrait de _calculerModeHolistique (#318, DEN-1) pour être réutilisé
 * SANS instancier une PratiquePANStandards entière :
 *  - STD (mode holistique) l'appelle ci-dessous — comportement strictement identique
 *    à l'avant-extraction (sentinelle de parité, golden master) ;
 *  - l'UI de saisie DEN (couche 2, DEN-2) l'appellera comme ANCRAGE de la note
 *    (« l'algorithme propose, le jugement tranche »), jamais comme valeur
 *    finale du calcul.
 *
 * @param {Array<{note:number}|null>} niveauxParObjectif - niveaux atteints par objectif
 *   (sortie de _calculerNiveauxParObjectif : un élément par objectif, ou null)
 * @param {'mode'|'mediane'|'moyenne'} methode
 * @returns {number|null} note suggérée en décimal 0-1, ou null si aucune note exploitable
 */
function suggererNoteHolistique(niveauxParObjectif, methode) {
    if (!Array.isArray(niveauxParObjectif)) return null;

    const notes = niveauxParObjectif
        .map(niveau => (niveau ? niveau.note : undefined))
        .filter(n => n !== undefined && n !== null);

    if (notes.length === 0) return null;

    switch (methode) {
        case 'mode': {
            // Mode : note la plus fréquente
            const frequences = {};
            notes.forEach(n => {
                const key = Math.round(n * 100);
                frequences[key] = (frequences[key] || 0) + 1;
            });
            const modeKey = Object.entries(frequences).reduce((a, b) => b[1] > a[1] ? b : a)[0];
            return parseInt(modeKey) / 100;
        }
        case 'mediane': {
            const sorted = [...notes].sort((a, b) => a - b);
            const mid = Math.floor(sorted.length / 2);
            return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
        }
        case 'moyenne':
        default: {
            return notes.reduce((a, b) => a + b, 0) / notes.length;
        }
    }
}

/**
 * #1176 — « Notes finalisées » cochée sur la pratique, lue comme le chemin riche (`calculerDetailsNoteFinale`) : une capture
 * se calcule toujours en provisoire (#716, `contexteImposeNoteProvisoire`).
 * @param {Object|null} configuration
 * @returns {boolean}
 */
function _notesFinalesCochees(configuration) {
    if (!configuration || configuration.notesFinales !== true) return false;
    return !(typeof contexteImposeNoteProvisoire === 'function' && contexteImposeNoteProvisoire());
}

class PratiquePANStandards {

    constructor() {
        // ✅ DÉSACTIVÉ (7 déc 2025): Pour performance Safari
    }

    // ========================================================================
    // MÉTHODES D'IDENTITÉ (Interface IPratique)
    // ========================================================================

    obtenirNom() {
        return "Hybride";
    }

    obtenirId() {
        return "standards";
    }

    obtenirDescription() {
        return "Pratique PAN-Standards (SBG) basée sur les N meilleurs artefacts de portfolio " +
               "avec évaluation par niveaux de maîtrise et critères configurables.";
    }

    // Représentations (Session B) — déléguées au registre (source unique)
    obtenirCode() { return window.obtenirCodePratique(this.obtenirId()); }
    obtenirCouleur() { return window.obtenirCouleurPratique(this.obtenirId()); }
    obtenirLabelFamille() { return window.obtenirLabelFamillePratique(this.obtenirId()); }

    // Session C — source unique des modalités de calcul.
    // Pour la pratique ACTIVE : repli sur le SSOT global `modalitesEvaluation`
    // (décision b, comportement strictement identique à avant). Une instance
    // SIMULÉE (#307) peut porter `this.config.modalites` pour calculer une pratique
    // NON active sur les mêmes données. Ce singleton n'a pas de `this.config` →
    // retourne donc toujours le global : aucun changement de comportement.
    _modalites() {
        if (this.config && this.config.modalites) return this.config.modalites;
        return db.getSync(cle('modalitesEvaluation'), null) || {};
    }

    // ========================================================================
    // MÉTHODES DE CALCUL (Interface IPratique)
    // ========================================================================

    /**
     * Calcule l'indice P (Performance) selon PAN-Standards
     *
     * Formule : Selon la modalité configurée dans la pratique active (pratiquesConfigurables)
     *
     * @param {string} da - Numéro de dossier d'admission
     * @returns {number} Indice P entre 0 et 1, ou null si pas de données
     */
    /**
     * Les copies d'un élève sur les artefacts du pool. #706 : la règle unique du registre (remplacées, sans note,
     * brouillons, portée nulle : hors note). #1176 : une copie non recevable écartée manque au portfolio, comme une
     * copie non remise ; gardée, elle y entre à 0 (registre), comme au chemin riche.
     * @param {Array} evaluations @param {string} da @param {Array<string>} artefactsIds
     * @param {?string} regle - la règle de la pratique pour une copie non recevable
     * @returns {Array}
     */
    _copiesDuPool(evaluations, da, artefactsIds, regle) {
        return evaluations.filter(e =>
            e.etudiantDA === da &&
            artefactsIds.includes(e.productionId) &&
            window.evaluationEntreDansLaNote(e) &&
            !window.copieNonRecevableEcartee(e, regle) &&
            !window.copieNonRemiseHorsDuCalcul(e, null)   // #738 (22 déc. 2026) : évaluée puis « Non reçu », elle manque au pool
        );
    }

    calculerPerformance(da) {
        if (!da || da.length !== 7) {
            // console.warn('[PAN] DA invalide:', da);
            return null;
        }

        // #435 (9 août 2026) — le routage « par-objectifs » est RETIRÉ, extension
        // de la décision #396 (Grégoire, 5 août : retirer les chemins par
        // objectifs jamais fonctionnels). Celui-ci avait le même défaut de
        // naissance que pan_par_objectif : _calculerNiveauxParObjectif apparie
        // les productions par `objectifId` (AUCUN écrivain dans js/) ou par
        // égalité stricte texte-libre ↔ nom d'objectif. Une modalité stockée
        // portant encore `varianteCalcul: 'par-objectifs'` tombe désormais dans
        // le calcul portfolio ci-dessous — qui, lui, calcule.

        // #339 (15 oct. 2026) : le détour par `calculerNoteAvecCategories` (Sélection/Obligatoires) est retiré
        // avec la fonction — la note hybride n'a plus qu'un moteur, celui du profil (`calculerDetailsNoteFinale`).

        // Lire configuration
        const config = this._lireConfiguration();
        const portfolioActif = config.portfolioActif;
        const regle = config.sortCopieNonRecevable;   // #1176 : la règle de la pratique pour une copie non recevable

        // Si portfolio désactivé, retourner null (productions indépendantes)
        if (!portfolioActif) {
            return null;
        }

        // Lire les évaluations et productions
        // #326 R2 : injection mémoire prioritaire (banc de décision) ; repli inchangé.
        const evaluations = this._lireEvaluations();
        const productions = (typeof obtenirDonneesSimulationOuNull === 'function' && obtenirDonneesSimulationOuNull('productions')) || db.getSync(cle('productions'), []);

        // #394 (D1) : rôles des productions par la SSOT partagée avec le chemin riche
        // (pratique-registre.js) — terminale = type === 'terminale' STRICT, jamais
        // une inférence par pondération ; pool = artefacts déclarés sinon productions
        // non pondérées ; récence = numéro de production.
        const productionTerminale = window.identifierProductionTerminale(productions);
        const terminalId = productionTerminale?.id || null;
        const artefactsIds = window.obtenirArtefactsIdsPoolStd(productions, terminalId);

        const evaluationsEleve = this._copiesDuPool(evaluations, da, artefactsIds, regle);

        if (evaluationsEleve.length === 0) {
            return null;
        }

        // LE calcul unique à deux blocs (registre, 29 nov. 2026) : cette instance ne refait plus sa sélection. Elle lit
        // le modèle de la même configuration que la note du profil ; les notes finales ne s'y lisent pas (un indice,
        // calculé au fil de la session). #1176 : une copie non recevable gardée au pool y vaut 0 (la règle de la pratique,
        // passée au calcul) ; celle que la règle écarte n'y est pas (filtre ci-dessus).
        const { moyennePortfolio } = window.calculerNoteDeuxBlocs(window.lireModeleDeuxBlocs(config.configPratique), {
            copies: evaluationsEleve, productions, idsPool: artefactsIds, terminalId, estFinale: false, regleNonRecevable: regle
        });
        if (moyennePortfolio === null) {
            return null;
        }

        // #394 (D1) : agrégation pool + terminale ALIGNÉE sur le chemin riche.
        // Pas de terminale typée → rien n'en tient lieu, le pool vaut 100 %.
        if (!productionTerminale) {
            return moyennePortfolio / 100;
        }

        const noteTerminale = this._noteTerminaleRetenue(evaluations, da, productionTerminale.id, config);
        if (noteTerminale === null) {
            return moyennePortfolio / 100;
        }

        // Pondérations SAISIES par l'utilisateur — les défauts 60/40 sont morts (D1).
        // Conteneur portfolio optionnel : absent → règle du complément (pool = 100 − p).
        const productionPortfolio = productions.find(p => p.type === 'portfolio');
        const ponderationTerminale = productionTerminale.ponderation;
        if (ponderationTerminale == null) {
            return null; // pondération manquante → non constructible (parité chemin riche)
        }
        let ponderationPortfolio;
        if (!productionPortfolio) {
            ponderationPortfolio = Math.max(0, 100 - ponderationTerminale);
        } else {
            ponderationPortfolio = productionPortfolio.ponderation;
            if (ponderationPortfolio == null) {
                return null; // pondération manquante → non constructible (parité chemin riche)
            }
        }
        const totalPonderation = ponderationPortfolio + ponderationTerminale;
        if (!(totalPonderation > 0)) {
            return null; // 0/0 : configuration invalide, jamais un NaN
        }

        const moyennePonderee = (
            (moyennePortfolio * ponderationPortfolio / totalPonderation) +
            (noteTerminale * ponderationTerminale / totalPonderation)   // #1176 : gardée non recevable → 0 ; manquante aux notes finales → 0
        );

        return moyennePonderee / 100;
    }

    /**
     * #1176 — la note de la terminale d'un élève : celle que le calcul retient pour sa copie (#706 : un brouillon de
     * terminale n'est pas une terminale ; une terminale non recevable écartée non plus, comme une non remise). Manquante
     * (non remise, ou écartée) : null pendant le trimestre (la note reste provisoire, le pool seul), 0 une fois les notes
     * finales cochées (décision 4 de Grégoire, 8 nov. 2026 ; parité avec `_obtenirNoteTerminaleEtudiant`,
     * profil-etudiant-actions.js). Un brouillon ne manque pas (`terminaleManquante`) : provisoire.
     * @param {Array} evaluations @param {string} da @param {string} terminalId
     * @param {Object} config - `_lireConfiguration()` : `sortCopieNonRecevable`, `notesFinales`
     * @returns {number|null}
     */
    _noteTerminaleRetenue(evaluations, da, terminalId, config) {
        const regle = config.sortCopieNonRecevable;
        const evalTerminale = evaluations.find(e =>
            e.etudiantDA === da &&
            e.productionId === terminalId &&
            window.evaluationEntreDansLaNote(e) &&
            !window.copieNonRecevableEcartee(e, regle) &&
            !window.copieNonRemiseHorsDuCalcul(e, null)   // #738 : une terminale « Non reçu » manque (`terminaleManquante`)
        );
        if (evalTerminale) return window.noteRetenueParLeCalcul(evalTerminale, regle);
        const manqueAuxNotesFinales = config.notesFinales && window.terminaleManquante(evaluations, da, terminalId, regle);
        return manqueAuxNotesFinales ? 0 : null;
    }

    // Lot 2 des standards sans portfolio (29 oct. 2026) : `calculerPerformanceRecente` est retirée — aucun appelant
    // (git grep sur js/ et tests/), et elle refaisait sa propre sélection (« N plus récents » par date).

    /**
     * Calcule l'indice C (Complétion) selon PAN-Standards
     *
     * Formule : Nombre d'artefacts portfolio remis / Nombre d'artefacts évalués
     * Un artefact est considéré "évalué" si au moins une évaluation existe pour celui-ci
     * (pas seulement "créé dans le système")
     *
     * #871 (17 sept. 2026) : rend le DÉTAIL — { remis, total } — et non plus le quotient ; `calculerCompletion`
     * en découle (plus bas). Ce que cette famille compte n'a pas changé.
     * @param {string} da - Numéro de dossier d'admission
     * @returns {{remis:number,total:number}|null} Le détail de la complétion, ou null si pas de données
     */
    calculerDetailsCompletion(da) {
        if (!da || da.length !== 7) {
            // console.warn('[PAN] DA invalide:', da);
            return null;
        }

        // ✅ CORRECTION (11 déc 2025): Utiliser dateEcheance pour identifier les travaux assignés
        // C = travaux certifiés remis / travaux assignés (avec dateEcheance)

        // Lire les productions
        const productions = this._lireProductions();

        // Lire les évaluations
        const evaluations = this._lireEvaluations();

        // 1. Identifier les travaux ASSIGNÉS (ont une dateEcheance et ne sont pas facultatifs)
        // 🆕 Beta 98.3 : Résoudre via obtenirEcheanceEffective (multi-groupe + assignee)
        const infoCoursC = db.getSync('infoCours', null);
        const gcIdC = obtenirIdContexteActif(infoCoursC);
        const travauxAssignes = productions.filter(p => {
            if (p.facultatif || p.type === 'portfolio') return false;
            if (typeof obtenirEcheanceEffective === 'function') {
                const { date, assignee } = obtenirEcheanceEffective(p, gcIdC);
                return assignee && !!date;
            }
            return !!p.dateEcheance;
        });

        if (travauxAssignes.length === 0) {
            return null;
        }

        // 2. Compter combien CET ÉTUDIANT a remis — lot A du 16 sept. 2026 (#737, #738) : une copie
        // qui COMPTE (enregistrée, règle unique #706) et qui n'est pas NON REMISE (les deux chaînes).
        // Lot 30 (17 sept. 2026) — LE DÉTAIL DIT AUSSI LESQUELLES : `productions` porte chaque production comptée au
        // dénominateur et si elle est remise ; `remis` en est le compte (jamais un second calcul). La carte Complétion
        // du profil y lit sa liste des non-remises et son message, comme la fraction (DEMO006 : « 9/10 » à côté de
        // « tous les artefacts remis ! » — la terminale manquante n'était nulle part).
        // La complétion suit la remise (décisions de Grégoire, 8 nov. 2026, étendues aux quatre familles le 9 nov.) : une copie
        // IMPORTÉE compte comme remise dès sa réception, l'évaluation la confirme ou la corrige ; sans import, l'évaluation seule
        // confirme. Règle et familles : pratique-registre.js (`productionRemiseParEleve`, `receptionVautRemise`). Le dénominateur
        // ne change pas : les travaux assignés avec une échéance, évalués ou non. ⚠ D'où une différence avec la sommative : ici,
        // une copie importée compte avant toute évaluation de son travail (le travail est déjà au dénominateur).
        const copiesRecues = window.receptionVautRemise(this) ? window.lireCopiesRecues(this._lireFichiersRecus()) : null;
        const detailProductions = travauxAssignes.map(travail => ({
            id: travail.id,
            remis: window.productionRemiseParEleve(da, travail.id, evaluations, copiesRecues)   // lot 30, statut incomplet, 8 et 9 nov. 2026
        }));

        return { remis: detailProductions.filter(p => p.remis).length, total: detailProductions.length, productions: detailProductions };
    }

    /**
     * #871, volet complétion (17 sept. 2026) — L'INDICE C DÉCOULE DU DÉTAIL, jamais l'inverse.
     * « Le pourcentage doit suivre la fraction » (Grégoire, 15 sept.) : `calculerDetailsCompletion` compte,
     * ici on divise. Le profil et le rapport lisent le même détail (`obtenirDetailsCompletion`, portfolio.js) :
     * la fraction affichée à côté de C ne peut plus compter autre chose que lui.
     *
     * @param {string} da - Numéro de dossier d'admission
     * @returns {number|null} Indice C entre 0 et 1, ou null si pas de données
     */
    calculerCompletion(da) {
        const details = this.calculerDetailsCompletion(da);
        return details ? details.remis / details.total : null;
    }

    // ========================================================================
    // MÉTHODES PRIVÉES (HELPERS)
    // ========================================================================

    /**
     * Lit la configuration du pool (portfolio) de la pratique
     * #394 (L10) : source canonique = pratiquesConfigurables via
     * obtenirConfigPratiqueActive (Phase G2-a) — la source legacy
     * modalitesEvaluation.configPAN, qui driftait à l'édition wizard, n'est
     * plus consultée. Repli explicite : défauts neutres (3 / meilleurs) pour
     * l'id registre 'standards' sans configurable associée.
     * Une instance SIMULÉE (#307) peut porter sa config via this.config.modalites
     * (chemin conservé pour la parité du banc de décision).
     * @private
     */
    _lireConfiguration() {
        let configPratique = null;
        let configuration = null;   // #1176 : la configuration de la pratique active, pour la règle et les notes finales

        if (this.config && this.config.modalites && this.config.modalites.configPAN) {
            // Instance simulée (#307) : config injectée, pas de lecture du stockage.
            configPratique = this.config.modalites.configPAN;
        } else if (typeof obtenirConfigPratiqueActive === 'function') {
            configPratique = obtenirConfigPratiqueActive() || null;
            configuration = configPratique;
        }
        const portfolio = (configPratique && configPratique.portfolio) || null;

        return {
            nombreCours: 3,                                                        // fenêtre « récents » du dépistage (3 cours = 6 artefacts)
            portfolioActif: portfolio ? portfolio.actif !== false : true,
            // 29 nov. 2026 : la méthode, le nombre à retenir et les deux blocs ne se lisent plus ici. Le calcul unique
            // (`lireModeleDeuxBlocs`, pratique-registre.js) les lit de cette configuration, comme la note du profil.
            configPratique: configPratique || {},
            // #1176 : la règle de la pratique (sans règle écrite : écartée, le comportement d'avant) ; les notes finales,
            // lues comme le chemin riche (une capture se calcule en provisoire, #716).
            sortCopieNonRecevable: window.sortCopieNonRecevableDeLaPratique(configuration, 'standards'),
            notesFinales: _notesFinalesCochees(configuration)
        };
    }

    /**
     * Lit les évaluations depuis db.getSync
     * @private
     */
    _lireEvaluations() {
    // #790, PORTES 1 ET 3 — LA NOTE, L'INDICE P ET LA COMPLÉTION, EN UN SEUL POINT.
    // ⮕ LE FILTRE EST POSÉ ICI, DANS L'ACCESSEUR, ET PAS DANS CHAQUE CALCUL. Motif
    // mesuré : tous les appelants de ces deux accesseurs sont des CALCULS
    // (performance, historique, complétion, défis, patterns, données du profil) —
    // aucun n'affiche la liste des copies d'un élève. Poser l'exclusion dans chaque
    // `calculer*` aurait fait huit sites à tenir alignés, et le neuvième écrit dans
    // six mois serait passé au travers.
    // ⚠ CE QUI RESTE VISIBLE, ET C'EST LA DÉCISION : la production diagnostique
    // demeure ENTIÈRE dans le dossier de l'élève — copie, annotation, rétroaction,
    // résultat. Le dossier ne passe pas par ces accesseurs. On lui retire son poids,
    // pas son existence.
        // Utiliser obtenirDonneesSelonMode si disponible, sinon db.getSync direct
        const brutes = (typeof obtenirDonneesSelonMode === 'function')
            ? (obtenirDonneesSelonMode('evaluationsSauvegardees') || [])
            : db.getSync(cle('evaluationsSauvegardees'), []);
        return window.ProductionDiagnostique
            ? window.ProductionDiagnostique.filtrerEvaluations(brutes, this._lireProductionsBrutes())
            : brutes;
    }

    /**
     * Les productions TELLES QU'ELLES SONT EN BASE, diagnostiques comprises — voir
     * la note de `_lireEvaluations` : sans elles, une copie diagnostique n'a plus de
     * production à laquelle se rattacher, et passe au travers du filtre.
     * @private
     */
    _lireProductionsBrutes() {
        return obtenirDonneesSelonMode('productions') || [];
    }

    /**
     * Les copies importées (`fichiersTravaux`, travaux-stockage.js), pour la complétion : une copie importée compte comme
     * remise dès sa réception (8 nov. 2026 en sommative, étendu aux standards le 9 nov.). Lues au stockage du mode.
     * @private
     */
    _lireFichiersRecus() {
        return obtenirDonneesSelonMode('fichiersTravaux') || [];
    }


    /**
     * Lit toutes les productions depuis le stockage
     * @private
     * @returns {Array} Liste des productions
     */
    _lireProductions() {
        const brutes = this._lireProductionsBrutes();
        return window.ProductionDiagnostique
            ? window.ProductionDiagnostique.filtrerProductions(brutes)
            : brutes;
    }


    // #435 (9 août 2026) — le « système de comptage d'objectifs » (Beta 95) est
    // RETIRÉ : _calculerPerformanceParObjectifs et ses quatre modes (comptage,
    // moyenne-ponderee, seuils-critiques, holistique) sont partis avec le
    // routage de calculerPerformance. `_calculerNiveauxParObjectif` (juste en
    // dessous) et le helper pur `suggererNoteHolistique` SURVIVENT : la
    // suggestion holistique de DEN (denotation-saisie-ui.js) s'en sert — et
    // elle est défensive (null si rien d'exploitable), pas un chemin de note.

    /**
     * Calcule les niveaux atteints par objectif pour un étudiant
     * @returns {Array} Tableau de {note, meilleureNote} par objectif
     */
    _calculerNiveauxParObjectif(da, objectifs) {
        const evaluations = this._lireEvaluations();
        // #326 R2 : injection mémoire prioritaire ; repli inchangé.
        const productions = (typeof obtenirDonneesSimulationOuNull === 'function' && obtenirDonneesSimulationOuNull('productions')) || db.getSync(cle('productions'), []);

        const evaluationsEleve = evaluations.filter(e =>
            e.etudiantDA === da &&
            !e.remplaceeParId &&
            e.noteFinale !== null &&
            e.noteFinale !== undefined
        );

        if (evaluationsEleve.length === 0) {
            return null;
        }

        return objectifs.map(obj => {
            // Trouver les productions liées à cet objectif
            const productionsObj = productions.filter(p =>
                p.objectifId === obj.id || p.objectif === obj.nom
            );

            if (productionsObj.length === 0) {
                return null;
            }

            // Trouver la meilleure note de l'étudiant pour cet objectif
            const productionsIds = productionsObj.map(p => p.id);
            const evalsObj = evaluationsEleve.filter(e => productionsIds.includes(e.productionId));

            if (evalsObj.length === 0) {
                return null;
            }

            const meilleureNote = Math.max(...evalsObj.map(e => e.noteFinale));
            return {
                note: meilleureNote / 100,
                meilleureNote: meilleureNote
            };
        });
    }

    // (#435 : _convertirNoteEnNiveau est partie avec _calculerModeSeuilsCritiques,
    //  son unique appelant.)
}

// ============================================================================
// AUTO-ENREGISTREMENT
// ============================================================================

(function() {
    // Vérifier que le registre est chargé
    if (typeof window.enregistrerPratique !== 'function') {
        console.error(
            '[PAN-Standards] Le registre n\'est pas chargé ! ' +
            'Assure-toi de charger pratique-registre.js avant pratique-pan-standards.js'
        );
        return;
    }

    // Créer et enregistrer l'instance
    const instance = new PratiquePANStandards();

    try {
        window.enregistrerPratique('standards', instance);
        // ✅ DÉSACTIVÉ (7 déc 2025): Pour performance Safari
    } catch (error) {
        console.error('[PAN-Standards] Erreur lors de l\'enregistrement:', error);
    }
})();

// Export pour utilisation directe
window.PratiquePANStandards = PratiquePANStandards;

// Helper de suggestion holistique partagé (STD + UI de saisie DEN, #318)
window.suggererNoteHolistique = suggererNoteHolistique;

// ✅ DÉSACTIVÉ (7 déc 2025): Pour performance Safari

})();
