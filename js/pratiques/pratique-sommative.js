/**
 * PRATIQUE SOMMATIVE TRADITIONNELLE - Implémentation complète
 *
 * Pratique sommative avec moyenne pondérée de toutes les évaluations.
 * Approche traditionnelle centrée sur la note finale.
 *
 * CARACTÉRISTIQUES :
 * - Moyenne pondérée de TOUTES les évaluations — depuis le 4 déc. 2026, un CAS du calcul unique à deux blocs
 *   (`calculerNoteDeuxBlocs`, pratique-registre.js) : cette pratique ne fait plus la somme elle-même
 * - Respect des pondérations par production
 * - Exclut les évaluations remplacées
 * - Inclut les jetons de reprise
 * - Défis génériques (notes faibles, tendance, irrégularité)
 * - Cibles RàI basées sur productions faibles
 *
 * VERSION : 1.0
 * DATE : 11 novembre 2025
 * AUTEUR : Grégoire Bédard (Labo Codex)
 */

(function() {
'use strict';

// #941 lot S1 (décision A, 24 sept. 2026) — ce que le RÉCIT dit du niveau d'une copie : rien pour
// une copie en points (`evaluationEnPoints`, gabarits-utils.js), ni pour le « -- » faute de niveau.
// Le récit est lu par les vues (profil, Comparateur) ; la note, elle, ne lit pas ce champ.
function estEnPoints(e) {
    return typeof window.evaluationEnPoints === 'function' && window.evaluationEnPoints(e);
}
function niveauDuRecit(e) {
    if (typeof window.niveauFinalAffichable === 'function') return window.niveauFinalAffichable(e) || null;
    return (e && e.niveauFinal) || null;
}

class PratiqueSommative {

    constructor() {
        // ✅ DÉSACTIVÉ (7 déc 2025): Pour performance Safari
        // #1176 (9 nov. 2026) : la règle d'une copie non recevable de la pratique qui délègue ici (sommative
        // configurable, `pratique-configurable.js`). Absente : celle de la famille, la valeur d'avant ce lot (0).
        this.sortCopieNonRecevable = undefined;
    }

    /** #1176 — la règle que ce calcul applique aux copies non recevables ('ecarter' | 'zero'). */
    _sortCopieNonRecevable() {
        return this.sortCopieNonRecevable || window.sortCopieNonRecevableDeLaPratique(null, 'sommative');
    }

    /**
     * #738 — la règle du non-remis de la pratique qui calcule : posée par la pratique configurable qui délègue
     * (`sortNonRemis`) ; une instance sans règle compte le non-remis comme avant (« zero »).
     * @returns {'zero'|'ecarter'}
     */
    _sortNonRemis() {
        return this.sortNonRemis || window.sortNonRemisDeLaPratique(null, 'sommative');
    }

    // ========================================================================
    // MÉTHODES D'IDENTITÉ (Interface IPratique)
    // ========================================================================

    obtenirNom() {
        return "Cumulative habituelle";
    }

    obtenirId() {
        return "sommative";
    }

    obtenirDescription() {
        return "Pratique cumulative habituelle avec moyenne pondérée de toutes les évaluations. " +
               "Approche centrée sur la note finale avec prise en compte des pondérations.";
    }

    // Représentations (Session B) — déléguées au registre (source unique)
    obtenirCode() { return window.obtenirCodePratique(this.obtenirId()); }
    obtenirCouleur() { return window.obtenirCouleurPratique(this.obtenirId()); }
    obtenirLabelFamille() { return window.obtenirLabelFamillePratique(this.obtenirId()); }

    // ========================================================================
    // MÉTHODES DE CALCUL (Interface IPratique)
    // ========================================================================

    /**
     * Calcule l'indice P (Performance) selon pratique sommative
     *
     * Formule : Moyenne pondérée de TOUTES les évaluations
     *
     * @param {string} da - Numéro de dossier d'admission
     * @returns {number} Indice P entre 0 et 1, ou null si pas de données
     */
    calculerPerformance(da) {
        return this.calculerDetailsPerformance(da).indiceP;
    }

    /**
     * LA NOTE D'UNE CUMULATIVE, PAR LE CALCUL UNIQUE (second temps, 4 déc. 2026). La cumulative est un cas du calcul à
     * deux blocs (`calculerNoteDeuxBlocs`, pratique-registre.js) : un bloc Obligatoires seul, toutes les productions,
     * chaque copie à la pondération de sa production. Cette pratique ne somme et ne divise plus rien elle-même : elle
     * donne au calcul les copies de l'élève qui entrent dans la note (#706, la règle unique du registre : remplacées,
     * sans note, brouillons et portée nulle n'y entrent pas) et les productions du cours, diagnostiques retirées (#790).
     * Les notes finales ne s'y lisent pas : une production sans copie reste hors de la moyenne, cochées ou non.
     *
     * @param {string} da
     * @returns {{indiceP: ?number, termes: Array<{copie: Object, production: ?Object, poids: number}>}}
     *   `indiceP` : entre 0 et 1, ou null sans copie pondérée (E1 : ni 0 ni NaN) ; `termes` : ce que le calcul a
     *   additionné, une entrée par copie reçue, dans l'ordre de stockage (une copie de poids 0 y est, sans peser).
     */
    calculerDetailsPerformance(da) {
        if (!da || da.length !== 7) {
            return { indiceP: null, termes: [] };
        }
        const productions = this._lireProductions();
        // #1176 : une copie non recevable que la règle écarte sort comme une copie non remise ; gardée, elle vaut 0.
        const regle = this._sortCopieNonRecevable();
        // #738 : un travail non remis sort du calcul si la pratique le dit ; sinon il y entre à 0, même si sa copie
        // porte encore la note d'une évaluation faite avant « Non reçu » (décision du 22 déc. 2026).
        const regleNonRemis = this._sortNonRemis();
        const copies = this._lireEvaluations().filter(e =>
            e.etudiantDA === da && window.evaluationEntreDansLaNote(e) && !window.copieNonRecevableEcartee(e, regle)
            && !window.nonRemisEcarte(e, regleNonRemis)
        );
        const { moyennePortfolio, blocs } = window.calculerNoteDeuxBlocs(window.lireModeleCumulatif(), {
            copies, productions, idsPool: [], terminalId: null, estFinale: false, regleNonRecevable: regle, regleNonRemis
        });
        return {
            // ⚠ La note passe par l'indice (÷ 100) : le récit la relit × 100, et le banc d'équivalence fige ce chiffre.
            indiceP: moyennePortfolio === null ? null : moyennePortfolio / 100,
            termes: blocs.obligatoires.termes
        };
    }

    /**
     * C2-b (Comparateur, fiche de profil) — RÉCIT DE CALCUL SOM, traçabilité ADDITIVE.
     *
     * Produit l'objet normalisé `RecitCalcul` (contrat NOTE-CONCEPTION-C2 §4) qui
     * décrit le « sort » de chaque résultat : en sommative, chaque évaluation valide
     * est COMPTÉE UNE FOIS, à son poids ; les remplacées par reprise sont exclues de
     * la moyenne (nommées tout de même, pour l'honnêteté du récit).
     *
     * Orientation A (SSOT) : la note du récit, les copies comptées et le poids de chacune viennent
     * du calcul unique (`calculerDetailsPerformance`, 4 déc. 2026) ; aucune somme n'est refaite ici.
     * Seule la PART de chaque résultat (un pourcentage, pour l'affichage) se calcule sur ces poids.
     *
     * Neutralité (continuité C1) : `niveau` reste un CODE BRUT, traduit par l'échelle
     * à la vue. Aucun littéral I/D/M/E ici.
     *
     * @param {string} da - Numéro de dossier d'admission
     * @returns {Object|null} RecitCalcul §4, ou null si non calculable
     */
    decrireCalcul(da) {
        if (!da || da.length !== 7) {
            return null;
        }

        const evaluations = this._lireEvaluations();
        const productions = this._lireProductions();

        const titreProd = (pid) => {
            const p = productions.find(pr => pr.id === pid);
            return p?.titre || p?.activiteApprentissage || p?.description || pid;
        };

        // CE QUE LE CALCUL UNIQUE A ADDITIONNÉ (4 déc. 2026) : les copies qui entrent dans la note et le poids de chacune.
        // Le récit ne refiltre pas les copies et ne relit aucune pondération. #1176 : une copie non recevable écartée
        // n'est pas nommée, comme une copie non remise (le calcul ne l'a pas reçue).
        const regle = this._sortCopieNonRecevable();
        // #738, le reste (22 déc. 2026) : une copie « Non reçu » qui porte encore la note de son évaluation, comptée 0
        // par la règle « zero », se dit à 0, sans le niveau de l'évaluation gardée (il n'a pas servi au calcul). Un
        // non-remis déjà noté 0 garde sa ligne d'avant (le banc d'équivalence du 4 déc. la fige).
        const regleNonRemisDuCalcul = this._sortNonRemis();
        const nonRemiseAZero = (e) => regleNonRemisDuCalcul === 'zero' && window.evaluationNonRemise(e)
            && !window.valeurCopieNonRecevable(e, regle) && e.noteFinale !== 0;
        const noteDuCalcul = (e) => (window.noteRetenueParLeCalcul(e, regle, regleNonRemisDuCalcul) ?? null);
        const { indiceP, termes } = this.calculerDetailsPerformance(da);
        const poidsDeLaCopie = new Map(termes.map(t => [t.copie, t.poids]));
        const pondProd = (e) => poidsDeLaCopie.get(e);
        // E1 — une production à pondération 0 n'entre pas dans la moyenne : nommée, non comptée (plus bas).
        const valides = termes.filter(t => t.poids > 0).map(t => t.copie);
        const sansPoids = termes.filter(t => t.poids <= 0).map(t => t.copie);

        if (valides.length === 0) {
            return null;
        }

        // La part de chaque résultat, pour l'AFFICHAGE (un pourcentage des copies comptées). La note, elle, est celle
        // du calcul unique.
        const pondTotal = valides.reduce((somme, e) => somme + pondProd(e), 0);
        const poidsPct = (e) => pondTotal > 0 ? (pondProd(e) / pondTotal * 100) : 0;

        const parDate = (a, b) =>
            new Date(a.dateEvaluation || a.dateCreation || 0) - new Date(b.dateEvaluation || b.dateCreation || 0);

        const resultats = [];

        // Comptées : chaque évaluation valide, une fois, à son poids.
        valides.slice().sort(parDate).forEach(e => {
            resultats.push({
                label: titreProd(e.productionId),
                // #922 — la vue en fait une pastille cliquable, à la couleur de SON échelle (#575) : elle ne devine rien.
                productionId: e.productionId,
                echelleId: e.echelleId ?? null,
                date: e.dateEvaluation || null,
                niveau: nonRemiseAZero(e) ? null : niveauDuRecit(e),   // code BRUT — traduit par l'échelle à la vue ; #941 lot S1 : aucun en points
                enPoints: estEnPoints(e),
                note: noteDuCalcul(e),   // la note que calculerPerformance retient (parité)
                sort: 'compte',
                // 25 déc. 2026 — le bilan d'une page dit « non remise » à côté d'une production comptée pour 0.
                nonRemise: !!window.evaluationNonRemise(e),
                // #921 — le poids en NOMBRE, pour qui écrit la ligne de calcul (profil) : `ponderation` est le poids que
                // le calcul a donné à la copie (la pondération de sa production, 1 par défaut), `poids` sa part en %
                // des copies comptées.
                ponderation: pondProd(e),
                poids: poidsPct(e),
                detail: (nonRemiseAZero(e) ? 'non remise · comptée 0 · poids ' : 'comptée une fois · poids ') + formaterPourcentage(poidsPct(e), 0)
            });
        });

        // E1 — pondération 0 : nommée, non comptée.
        sansPoids.slice().sort(parDate).forEach(e => {
            resultats.push({
                label: titreProd(e.productionId),
                date: e.dateEvaluation || null,
                niveau: niveauDuRecit(e),
                enPoints: estEnPoints(e),
                note: noteDuCalcul(e),
                sort: 'ecarte',
                detail: 'pondération 0 · non comptée'
            });
        });

        // #706 — brouillons (non verrouillées) et portée nulle : nommés, non comptés.
        evaluations
            .filter(e => e.etudiantDA === da && !e.remplaceeParId
                && e.noteFinale !== null && e.noteFinale !== undefined
                && !window.evaluationEntreDansLaNote(e))
            .slice().sort(parDate)
            .forEach(e => {
                resultats.push({
                    label: titreProd(e.productionId),
                    date: e.dateEvaluation || null,
                    niveau: niveauDuRecit(e),
                    enPoints: estEnPoints(e),
                    note: (e.noteFinale ?? null),
                    sort: 'ecarte',
                    detail: e.verrouillee === false ? 'évaluation non verrouillée · non comptée' : 'sans critère évalué · non comptée'
                });
            });

        // #738 — non remis, hors du calcul par la règle de la pratique : nommés, non comptés.
        const regleNonRemis = this._sortNonRemis();
        evaluations
            .filter(e => e.etudiantDA === da && window.evaluationEntreDansLaNote(e) && !window.copieNonRecevableEcartee(e, regle)
                && window.nonRemisEcarte(e, regleNonRemis))
            .slice().sort(parDate)
            .forEach(e => {
                resultats.push({
                    label: titreProd(e.productionId),
                    date: e.dateEvaluation || null,
                    niveau: niveauDuRecit(e),
                    enPoints: estEnPoints(e),
                    note: null,
                    sort: 'ecarte',
                    detail: 'non remise · hors du calcul'
                });
            });

        // Remplacées par reprise : exclues de la moyenne (parité), nommées pour l'honnêteté.
        // #360 — exclure les doublons réconciliés : ils portent remplaceeParId SANS
        // être des reprises ; les étiqueter « par une reprise » serait mensonger.
        // E4 (28 oct. 2026) — une originale gardée dont la reprise ne compte pas encore est COMPTÉE (plus haut), pas nommée ici.
        evaluations
            .filter(e => e.etudiantDA === da && e.remplaceeParId && !e.reconcilieParDoublon
                && window.originaleEstRemplacee(e))
            .slice().sort(parDate)
            .forEach(e => {
                resultats.push({
                    label: titreProd(e.productionId),
                    date: e.dateEvaluation || null,
                    niveau: niveauDuRecit(e),
                    enPoints: estEnPoints(e),
                    note: (e.noteFinale ?? null),
                    sort: 'remplace',
                    detail: 'remplacée par une reprise · exclue de la moyenne'
                });
            });

        // #360 — doublons note-égale réconciliés : exclus de la moyenne, motif honnête.
        evaluations
            .filter(e => e.etudiantDA === da && e.reconcilieParDoublon)
            .slice().sort(parDate)
            .forEach(e => {
                resultats.push({
                    label: titreProd(e.productionId),
                    date: e.dateEvaluation || null,
                    niveau: niveauDuRecit(e),
                    enPoints: estEnPoints(e),
                    note: (e.noteFinale ?? null),
                    sort: 'remplace',
                    detail: 'en double · comptée une seule fois'
                });
            });

        const noteFinale = (indiceP === null || indiceP === undefined) ? null : indiceP * 100;

        return {
            famille: this.obtenirCode(),     // 'SOM' (registre, source unique)
            pratiqueNom: this.obtenirNom(),
            resultats: resultats,
            synthese: {
                formuleTexte: 'moyenne pondérée de ' + valides.length + ' évaluation' + (valides.length > 1 ? 's' : ''),
                noteFinale: noteFinale,
                plafonnement: null               // la sommative ne plafonne pas
            }
        };
    }

    /**
     * Calcule l'indice C (Complétion) selon pratique sommative
     *
     * Formule : Nombre de productions remises / Nombre de productions évaluées
     * Une production est considérée "évaluée" si au moins une évaluation existe pour celle-ci
     * (pas seulement "créée dans le système")
     *
     * #871 (17 sept. 2026) : rend le DÉTAIL — { remis, total } — et non plus le quotient ; `calculerCompletion`
     * en découle (plus bas). Ce que cette famille compte n'a pas changé.
     * @param {string} da - Numéro de dossier d'admission
     * @returns {{remis:number,total:number}|null} Le détail de la complétion, ou null si pas de données
     */
    calculerDetailsCompletion(da) {
        if (!da || da.length !== 7) {
            // console.warn('[SOM] DA invalide:', da);
            return null;
        }

        // Lire les productions et évaluations
        const productions = this._lireProductions();
        const evaluations = this._lireEvaluations();

        // 1. Identifier les productions QUI ONT ÉTÉ ÉVALUÉES (au moins une copie qui COMPTE existe)
        // Lot A du cadrage du 16 sept. 2026 (#737, #738) — les deux prédicats de pratique-registre.js :
        // une copie compte quand elle est ENREGISTRÉE (un brouillon ne compte nulle part), et une copie
        // NON REMISE (« non-remis » ou « non-recu ») n'est jamais une remise, même notée 0. Au
        // dénominateur, un « non remis » enregistré atteste que le travail a été traité : il y reste.
        const productionsEvaluees = productions.filter(production => {
            // Exclure les productions facultatives
            if (production.facultatif) return false;

            // Vérifier qu'au moins une copie qui compte existe pour cette production
            return evaluations.some(e =>
                e.productionId === production.id &&
                window.evaluationEntreDansLaNote(e)
            );
        });

        if (productionsEvaluees.length === 0) {
            return null;
        }

        // 2. Compter combien CET ÉTUDIANT a remis parmi les productions évaluées
        // Lot 30 (17 sept. 2026) — LE DÉTAIL DIT AUSSI LESQUELLES : `productions` porte chaque production comptée au
        // dénominateur et si elle est remise ; `remis` en est le compte (jamais un second calcul). La carte Complétion
        // du profil y lit sa liste des non-remises et son message, comme la fraction (DEMO006 : « 9/10 » à côté de
        // « tous les artefacts remis ! » — la terminale manquante n'était nulle part).
        // La complétion suit la remise (décisions de Grégoire, 8 nov. 2026) : une copie IMPORTÉE compte comme remise dès sa
        // réception, l'évaluation la confirme ou la corrige ; sans import, l'évaluation seule confirme. Règle et famille :
        // pratique-registre.js (`productionRemiseParEleve`, `receptionVautRemise`). Le dénominateur ci-dessus ne change pas.
        const copiesRecues = window.receptionVautRemise(this) ? window.lireCopiesRecues(this._lireFichiersRecus()) : null;
        const detailProductions = productionsEvaluees.map(production => ({
            id: production.id,
            remis: window.productionRemiseParEleve(da, production.id, evaluations, copiesRecues)   // lot 30, statut incomplet, 8 nov. 2026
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
    // MÉTHODES D'ANALYSE (Interface IPratique)
    // ========================================================================

    /**
     * Détecte les défis génériques de l'étudiant
     *
     * Défis génériques :
     * - Notes faibles (< 60%)
     * - Tendance à la baisse
     * - Irrégularité (écart-type élevé)
     *
     * @param {string} da - Numéro de dossier d'admission
     * @returns {Object} { type: 'generique', defis: [], tendance: {} }
     */
    detecterDefis(da) {
        if (!da || da.length !== 7) {
            // console.warn('[SOM] DA invalide:', da);
            return { type: 'generique', defis: [], tendance: {} };
        }

        const evaluations = this._lireEvaluations();
        const productions = this._lireProductions();

        // Filtrer évaluations actives de l'étudiant
        const evaluationsEleve = evaluations.filter(e =>
            e.etudiantDA === da &&
            !e.remplaceeParId &&
            e.noteFinale !== null &&
            e.noteFinale !== undefined
        );

        if (evaluationsEleve.length === 0) {
            return { type: 'generique', defis: [], tendance: {} };
        }

        // Trier par date
        evaluationsEleve.sort((a, b) => {
            const dateA = a.dateEvaluation || a.dateCreation || 0;
            const dateB = b.dateEvaluation || b.dateCreation || 0;
            return new Date(dateA) - new Date(dateB);
        });

        const defis = [];

        // DÉFI 1 : Notes faibles (< 60%)
        const notesFaibles = evaluationsEleve.filter(e => e.noteFinale < 60);
        if (notesFaibles.length > 0) {
            notesFaibles.forEach(e => {
                const production = productions.find(p => p.id === e.productionId);
                defis.push({
                    type: 'note-faible',
                    production: production?.titre || 'Production inconnue',
                    productionId: e.productionId,
                    note: e.noteFinale,
                    seuil: 60,
                    priorite: e.noteFinale < 50 ? 'haute' : 'moyenne'
                });
            });
        }

        // DÉFI 2 : Tendance à la baisse
        const tendance = this._calculerTendance(evaluationsEleve);
        if (tendance.direction === 'baisse' && tendance.variation < -10) {
            defis.push({
                type: 'tendance-baisse',
                variation: tendance.variation,
                moyenneRecente: tendance.moyenneRecente,
                moyenneAncienne: tendance.moyenneAncienne,
                priorite: 'haute'
            });
        }

        // DÉFI 3 : Irrégularité (écart-type élevé)
        const stats = this._calculerStatistiques(evaluationsEleve);
        if (stats.ecartType > 15) {
            defis.push({
                type: 'irregularite',
                ecartType: stats.ecartType,
                moyenne: stats.moyenne,
                priorite: 'moyenne'
            });
        }

        // Trier défis par priorité
        defis.sort((a, b) => {
            const priorites = { 'haute': 0, 'moyenne': 1, 'basse': 2 };
            return priorites[a.priorite] - priorites[b.priorite];
        });

        return {
            type: 'generique',
            defis: defis,
            tendance: tendance,
            statistiques: stats
        };
    }

    /**
     * Identifie le pattern d'apprentissage de l'étudiant
     *
     * Décision de Grégoire (9 déc. 2026, 17 h 22) : le classement suit les seuils de l'ÉCHELLE (seuil minimal de
     * réussite, seuil de maîtrise), comme dans les autres pratiques. Les cinq bornes fixes (60, 65, 70, 80 et 85 % de P)
     * et la mesure d'engagement sont retirées ; la règle est celle du dépistage (`identifierPatternActuel`,
     * profil-etudiant-calculs.js, lue sur `bornesDepistage`) :
     * - Difficulté persistante : P sous le seuil minimal de réussite (la note de passage, sans ce seuil)
     * - Difficulté émergente : P sous le seuil de maîtrise, avec au moins un défi
     * - Défi spécifique : P au seuil de maîtrise ou au-dessus (ou échelle sans ce seuil), avec au moins un défi
     * - Stable : aucun défi
     * « Progression » (P ≥ 85 %) n'existe plus : ce rangement des cinq bornes sur les deux seuils est une PROPOSITION,
     * à valider par Grégoire avant toute fusion (rapport du 9 déc.). P reste celui de la pratique (tout le trimestre).
     * Aucune note ne dépend de cette méthode, et aucun écran ne la lit aujourd'hui (#551) : le profil affiché au Suivi
     * passe déjà par `identifierPatternActuel`.
     *
     * @param {string} da - Numéro de dossier d'admission
     * @returns {Object} { type, description, indices, couleur, recommandation }
     */
    identifierPattern(da) {
        if (!da || da.length !== 7) {
            return {
                type: 'inconnu',
                description: 'DA invalide',
                couleur: '#999999'
            };
        }

        const indiceP = this.calculerPerformance(da);
        const indiceC = this.calculerCompletion(da);

        if (indiceP === null || indiceC === null) {
            return {
                type: 'insuffisant',
                description: 'Données insuffisantes pour identifier le pattern',
                couleur: '#999999'
            };
        }

        const aDesDefis = this.detecterDefis(da).defis.length > 0;
        const PATTERNS = {
            'Difficulté persistante': {
                type: 'difficulte-persistante',
                description: 'Difficulté persistante - Sous le seuil minimal de réussite',
                couleur: '#dc3545',
                recommandation: 'Intervention intensive immédiate (Niveau 3 RàI)'
            },
            'Difficulté émergente': {
                type: 'difficulte-emergente',
                description: 'Difficulté émergente - Sous le seuil de maîtrise, avec des défis',
                couleur: '#ff9800',
                recommandation: 'Intervention préventive ciblée (Niveau 2 RàI)'
            },
            'Défi spécifique': {
                type: 'defi-specifique',
                description: 'Défi spécifique - Performance acceptable mais défis identifiés',
                couleur: '#ffc107',
                recommandation: 'Suivi régulier et renforcement (Niveau 1-2 RàI)'
            },
            'Stable': {
                type: 'stable',
                description: 'Stable - Progression régulière',
                couleur: '#4caf50',
                recommandation: 'Poursuivre les efforts'
            }
        };
        const pattern = PATTERNS[window.identifierPatternActuel(indiceP, aDesDefis)];

        return {
            type: pattern.type,
            description: pattern.description,
            indices: {
                C: indiceC,
                P: indiceP
            },
            couleur: pattern.couleur,
            recommandation: pattern.recommandation
        };
    }

    /**
     * Génère une cible d'intervention RàI personnalisée
     *
     * Cible basée sur :
     * - Pattern actuel
     * - Productions avec notes les plus faibles
     * - Tendance (baisse ou stabilité)
     *
     * @param {string} da - Numéro de dossier d'admission
     * @returns {Object} { type, cible, strategies, ressources, niveau }
     */
    genererCibleIntervention(da) {
        if (!da || da.length !== 7) {
            // console.warn('[SOM] DA invalide:', da);
            return null;
        }

        const pattern = this.identifierPattern(da);
        const defis = this.detecterDefis(da);

        // ✅ DÉSACTIVÉ (7 déc 2025): Pour performance Safari

        // Identifier la production la plus faible
        const productionFaible = defis.defis.find(d => d.type === 'note-faible');

        // Cible par défaut
        let cible = {
            type: 'production-faible',
            cible: '',
            strategies: [],
            ressources: [],
            niveau: 1,
            couleur: pattern.couleur
        };

        // DIFFICULTÉ PERSISTANTE (Niveau 3 RàI)
        if (pattern.type === 'difficulte-persistante') {
            cible.niveau = 3;
            cible.couleur = '#dc3545';

            if (productionFaible) {
                cible.cible = `Reprise obligatoire : ${productionFaible.production}`;
                cible.strategies = [
                    'Rencontre individuelle pour identifier les obstacles',
                    'Plan de rattrapage détaillé avec échéances',
                    'Jeton de reprise disponible (sous conditions)',
                    'Suivi hebdomadaire des progrès'
                ];
            } else {
                cible.cible = 'Plan de rattrapage global';
                cible.strategies = [
                    'Rencontre d\'urgence avec l\'étudiant',
                    'Évaluation des difficultés (académiques, personnelles)',
                    'Référence aux services de soutien du collège',
                    'Plan d\'action intensif individualisé'
                ];
            }

            cible.ressources = [
                'Services adaptés du collège',
                'Centre d\'aide du collège',
                'Mentorat par les pairs',
                'Capsules de révision'
            ];
        }

        // DIFFICULTÉ ÉMERGENTE (Niveau 2 RàI)
        else if (pattern.type === 'difficulte-emergente') {
            cible.niveau = 2;
            cible.couleur = '#ff9800';

            if (productionFaible) {
                cible.cible = `Rattrapage ciblé : ${productionFaible.production}`;
                cible.strategies = [
                    'Révision des concepts mal maîtrisés',
                    'Exercices supplémentaires sur les lacunes identifiées',
                    'Feedback formatif régulier',
                    'Possibilité de reprise (jeton)'
                ];
            } else {
                cible.cible = 'Renforcement des apprentissages';
                cible.strategies = [
                    'Séances de révision en petits groupes',
                    'Accompagnement personnalisé',
                    'Stratégies d\'étude efficaces'
                ];
            }

            cible.ressources = [
                'Séances de révision',
                'Exercices supplémentaires',
                'Tutorat par les pairs'
            ];
        }

        // DÉFI SPÉCIFIQUE (Niveau 1-2 RàI)
        else if (pattern.type === 'defi-specifique') {
            cible.niveau = 2;
            cible.couleur = '#ffc107';

            if (productionFaible) {
                cible.cible = `Amélioration : ${productionFaible.production}`;
                cible.strategies = [
                    'Révision ciblée des points faibles',
                    'Pratique délibérée avec feedback',
                    'Auto-évaluation guidée'
                ];
            } else if (defis.tendance.direction === 'baisse') {
                cible.cible = 'Renverser la tendance à la baisse';
                cible.strategies = [
                    'Identifier les causes de la baisse',
                    'Ajuster les stratégies d\'apprentissage',
                    'Renforcer la motivation et l\'engagement'
                ];
            } else {
                cible.cible = 'Consolidation des apprentissages';
                cible.strategies = [
                    'Pratique régulière',
                    'Feedback continu',
                    'Préparation aux évaluations futures'
                ];
            }

            cible.ressources = [
                'Grilles d\'auto-évaluation',
                'Capsules de révision',
                'Forum d\'entraide'
            ];
        }

        // STABLE (Niveau 1 RàI)
        else {
            cible.niveau = 1;
            cible.couleur = '#4caf50';
            cible.cible = 'Maintien et consolidation';
            cible.strategies = [
                'Encourager la persévérance',
                'Viser l\'excellence',
                'Développer l\'autonomie d\'apprentissage'
            ];

            cible.ressources = [
                'Ressources d\'enrichissement',
                'Projets avancés',
                'Mentorat de pairs'
            ];
        }

        return cible;
    }

    // ========================================================================
    // MÉTHODES PRIVÉES (HELPERS)
    // ========================================================================

    /**
     * Lit les évaluations depuis localStorage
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
        const brutes = (typeof obtenirDonneesSelonMode === 'function')
            ? (obtenirDonneesSelonMode('evaluationsSauvegardees') || [])
            : db.getSync(cle('evaluationsSauvegardees'), []);
        return window.ProductionDiagnostique
            ? window.ProductionDiagnostique.filtrerEvaluations(brutes, this._lireProductionsBrutes())
            : brutes;
    }

    /**
     * Les productions TELLES QU'ELLES SONT EN BASE, diagnostiques comprises.
     * N'existe que pour que `_lireEvaluations` sache à quelle production rattacher
     * chaque copie : filtrer d'abord les productions rendrait les diagnostiques
     * introuvables, et leurs copies passeraient donc au travers.
     * @private
     */
    _lireProductionsBrutes() {
        if (typeof obtenirDonneesSelonMode === 'function') {
            return obtenirDonneesSelonMode('productions') || [];
        }
        return db.getSync(cle('productions'), []);
    }

    /**
     * Les copies importées (`fichiersTravaux`, travaux-stockage.js), pour la complétion : en sommative, une copie
     * importée compte comme remise dès sa réception (8 nov. 2026). Lues au stockage du mode, comme les évaluations.
     * @private
     */
    _lireFichiersRecus() {
        if (typeof obtenirDonneesSelonMode === 'function') {
            return obtenirDonneesSelonMode('fichiersTravaux') || [];
        }
        return db.getSync(cle('fichiersTravaux'), []);
    }

    /**
     * Lit les productions depuis db.getSync
     * @private
     */
    _lireProductions() {
        const brutes = this._lireProductionsBrutes();
        return window.ProductionDiagnostique
            ? window.ProductionDiagnostique.filtrerProductions(brutes)
            : brutes;
    }

    /**
     * Calcule la tendance (direction) des notes
     *
     * Compare la moyenne récente (1/3 dernières évaluations) vs moyenne ancienne (1/3 premières)
     *
     * @private
     * @param {Array} evaluations - Évaluations triées par date croissante
     * @returns {Object} { direction, variation, moyenneRecente, moyenneAncienne }
     */
    _calculerTendance(evaluations) {
        if (evaluations.length < 3) {
            return {
                direction: 'stable',
                variation: 0,
                moyenneRecente: 0,
                moyenneAncienne: 0
            };
        }

        const n = Math.ceil(evaluations.length / 3);

        // Anciennes : 1/3 premières
        const anciennes = evaluations.slice(0, n);
        const moyenneAncienne = anciennes.reduce((sum, e) => sum + e.noteFinale, 0) / anciennes.length;

        // Récentes : 1/3 dernières
        const recentes = evaluations.slice(-n);
        const moyenneRecente = recentes.reduce((sum, e) => sum + e.noteFinale, 0) / recentes.length;

        const variation = moyenneRecente - moyenneAncienne;

        let direction;
        if (variation > 5) {
            direction = 'hausse';
        } else if (variation < -5) {
            direction = 'baisse';
        } else {
            direction = 'stable';
        }

        return {
            direction: direction,
            variation: variation,
            moyenneRecente: moyenneRecente,
            moyenneAncienne: moyenneAncienne
        };
    }

    /**
     * Calcule statistiques descriptives des notes
     *
     * @private
     * @param {Array} evaluations - Évaluations de l'étudiant
     * @returns {Object} { moyenne, ecartType, min, max }
     */
    _calculerStatistiques(evaluations) {
        if (evaluations.length === 0) {
            return { moyenne: 0, ecartType: 0, min: 0, max: 0 };
        }

        const notes = evaluations.map(e => e.noteFinale);

        // Moyenne
        const moyenne = notes.reduce((sum, n) => sum + n, 0) / notes.length;

        // Écart-type
        const variance = notes.reduce((sum, n) => sum + Math.pow(n - moyenne, 2), 0) / notes.length;
        const ecartType = Math.sqrt(variance);

        // Min et max
        const min = Math.min(...notes);
        const max = Math.max(...notes);

        return {
            moyenne: moyenne,
            ecartType: ecartType,
            min: min,
            max: max
        };
    }
}

// ============================================================================
// AUTO-ENREGISTREMENT
// ============================================================================

(function() {
    // Vérifier que le registre est chargé
    if (typeof window.enregistrerPratique !== 'function') {
        console.error(
            '[SOM] Le registre n\'est pas chargé ! ' +
            'Assure-toi de charger pratique-registre.js avant pratique-sommative.js'
        );
        return;
    }

    // Créer et enregistrer l'instance
    const instance = new PratiqueSommative();

    try {
        window.enregistrerPratique('sommative', instance);
        // ✅ DÉSACTIVÉ (7 déc 2025): Pour performance Safari
    } catch (error) {
        console.error('[SOM] Erreur lors de l\'enregistrement:', error);
    }
})();

// Export pour utilisation directe
window.PratiqueSommative = PratiqueSommative;

// ✅ DÉSACTIVÉ (7 déc 2025): Pour performance Safari

})();
