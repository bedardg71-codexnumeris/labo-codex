/**
 * profil-etudiant-actions.js
 *
 * Sous-module extrait de profil-etudiant.js (session C refactor, 18 mai 2026).
 *
 * Périmètre : zone HIGH partie 1 — orchestrateur cascade `consulterEvaluation`
 * (multi-timeouts T+200/500/300ms avec race guard `window._consulterEvalTimerId`
 * et callback `window._apresOuvertureFichier`), CRUD évaluations, calcul détails
 * note finale, jetons personnalisés, patterns de groupe (Beta 91).
 *
 * 8 fonctions, 8 exports window.X.
 *
 * Cyc > 30 hérité : `calculerDetailsNoteFinale` 57 (à éclater étape 4 session D).
 *
 * Timers cascade globaux préservés (`window._consulterEvalTimerId`,
 * `window._apresOuvertureFichier`) — atomicité critique pour les clics rapides.
 *
 * Consommé par d'autres modules (4 exports critiques) :
 * - consulterEvaluation : evaluation.js, travaux-ui.js
 * - calculerDetailsNoteFinale : portfolio.js, synthese-retroaction-data.js (FIX #37 Beta 96)
 * - calculerEtStockerPatternsGroupe + obtenirPatternEtudiant : tableau-bord-apercu.js
 *
 * @see SESSION.md — Récap session C
 * @see audit/refactoring-prep/MODULES-MAP.md §2.3
 */
(function () {
    'use strict';

// ============================================
// FONCTIONS HELPER POUR SECTION PRODUCTIONS
// ============================================

/**
 * Consulte une évaluation existante (ouvre le fichier dans la visionneuse en mode évaluer)
 */
function consulterEvaluation(da, productionId) {
    // 🔧 FIX (6 mars 2026) : Annuler tout timer d'ouverture précédent (même protection
    // que consulterEvaluationDepuisListe pour éviter les courses sur clics rapides)
    if (window._consulterEvalTimerId) {
        clearTimeout(window._consulterEvalTimerId);
        window._consulterEvalTimerId = null;
    }
    window._apresOuvertureFichier = null;

    // Trouver l'évaluation (résolution centralisée + fallback)
    let evaluation = null;
    if (typeof travauxResolution !== 'undefined') {
        evaluation = travauxResolution.trouverEvaluationPourFichier({ id: null, etudiantDA: da, productionId });
    }
    if (!evaluation) {
        const evaluations = obtenirDonneesSelonMode('evaluationsSauvegardees') || [];
        evaluation = evaluations.find(e => e.etudiantDA === da && e.productionId === productionId && !e.remplaceeParId);
    }

    if (!evaluation) {
        alert('Évaluation non trouvée');
        return;
    }

    // Trouver le fichier importé (résolution centralisée)
    let fichierId = null;
    if (typeof travauxResolution !== 'undefined') {
        const fichierTrouve = travauxResolution.trouverFichierPourEvaluation(evaluation);
        if (fichierTrouve) fichierId = fichierTrouve.id;
    }

    // Naviguer vers la section Évaluations d'abord (on vient du profil étudiant)
    afficherSection('evaluations');

    if (fichierId && typeof travauxUI !== 'undefined' && typeof travauxUI.ouvrirFichier === 'function') {
        // Mettre le filtre production sur la bonne production AVANT d'ouvrir le fichier
        if (productionId) {
            sessionStorage.setItem(cle('travaux-filtre-production'), productionId);
        }
        // Workflow visionneuse : naviguer vers Annoter, attendre l'init du module,
        // puis ouvrir le fichier. Le callback _apresOuvertureFichier est appelé
        // par ouvrirFichier APRÈS que le fichier soit complètement chargé dans le canvas.
        window._apresOuvertureFichier = function() {
            // Basculer en mode évaluer (affiche les palettes eval par-dessus le canvas)
            if (typeof travauxUI.basculerMode === 'function') {
                travauxUI.basculerMode('evaluer');
            }
            // Charger l'évaluation sauvegardée dans le formulaire
            setTimeout(function() {
                if (typeof window.modifierEvaluationParId === 'function') {
                    window.modifierEvaluationParId(evaluation.id);
                }
            }, 200);
        };
        // Naviguer vers evaluations-annoter (déclenche initialiserModuleTravaux à +100ms)
        afficherSousSection('evaluations-annoter');
        // Attendre que initialiserModuleTravaux soit terminé (+300ms de marge),
        // puis ouvrir le fichier dans la visionneuse
        window._consulterEvalTimerId = setTimeout(function() {
            window._consulterEvalTimerId = null;
            // Synchroniser le dropdown filtre avec la production cible
            // 🔧 FIX (5 mars 2026) : Synchroniser le dropdown SANS passer le select
            // en argument — passer le select déclenche l'auto-navigation (estChangementManuel)
            // qui ouvre un fichier parasite AVANT ouvrirFichier(fichierId), créant une course.
            const selectFiltre = document.querySelector('#evaluations-contenu-fichiers .travaux-filtre-production');
            if (selectFiltre && productionId) {
                selectFiltre.value = productionId;
                if (typeof travauxUI.filtrerBadgesParProduction === 'function') {
                    travauxUI.filtrerBadgesParProduction();
                }
            }
            travauxUI.ouvrirFichier(fichierId);
        }, 500);
    } else {
        // Fallback : pas de fichier importé, ouvrir le formulaire en standalone
        setTimeout(function() {
            if (typeof window.modifierEvaluationParId === 'function') {
                window.modifierEvaluationParId(evaluation.id);
            }
        }, 300);
    }
}

// #868 (15 sept. 2026) — `evaluerProduction` ne vit plus ici : sa définition unique est dans
// evaluation.js. Celle-ci visait deux identifiants inexistants et était écrasée au chargement.


// #128 (31 mai) : message DIAGNOSTIQUE du « non calculable ». Objectif (retour Grégoire) :
// que l'enseignant sache si c'est SON assignation/config à corriger, ou si c'est l'app qui
// ne sait pas encore calculer cette famille (ses données étant cohérentes). Brique de la
// future fonction « simuler / comparer des pratiques sur les mêmes données ».
function _diagnostiquerNoteNonCalculable() {
    // #762 (6 sept. 2026) — LA SOURCE DE VÉRITÉ D'ABORD. `obtenirPratiqueActiveGroupeCours`
    // (modes.js) ne rend jamais null : sans `pratiqueId`, elle rend le repli « sommative », que
    // ce diagnostic cherchait ensuite dans la bibliothèque — d'où « introuvable dans la
    // bibliothèque (supprimée, ou assignation vers un identifiant obsolète) » pour un
    // groupe-cours simplement SANS pratique, et une consigne qui ne pouvait pas le résoudre.
    // Mesuré sur les données de Grégoire (BUG_grégoire_2026-09-06_07-48-42 : `pratiqueId: null`)
    // et par l'audit du 5 septembre (constat A-1, #710). Le groupe-cours actif est lu tel quel ;
    // sans groupe-cours résolu, rien ne peut porter l'assignation : même réponse.
    const gcActif = db.getSync('groupeCoursActif', null);
    const groupesCours = db.getSync(cle('groupesCours'), []) || [];
    const gc = (gcActif && gcActif.id && Array.isArray(groupesCours))
        ? groupesCours.find(g => g && g.id === gcActif.id) : null;
    const pratiqueId = (gc && gc.pratiqueId) ? gc.pratiqueId : null;
    if (!pratiqueId) {
        return 'Aucune pratique de notation n\'est assignée à ce groupe-cours. Ouvre Conception › Pratiques de notation, choisis ta pratique et clique « Appliquer au cours actif ».';
    }
    // Lot N1a (#711) : la même désignation que le calcul (id brut, puis normalisé). Avant, l'id
    // brut seul : un pointeur ancien qui menait à une pratique se disait « introuvable ».
    const pratiqueData = (typeof trouverPratiqueEnBibliotheque === 'function')
        ? trouverPratiqueEnBibliotheque(pratiqueId)
        : ((db.getSync(cle('pratiquesConfigurables'), null) || []).find(p => p.id === pratiqueId) || null);
    if (!pratiqueData) {
        return 'La pratique assignée à ce groupe-cours est introuvable dans la bibliothèque (supprimée, ou assignation vers un identifiant obsolète). Réassigne une pratique dans Conception › Pratiques de notation.';
    }
    const famille = (typeof normaliserIdPratique === 'function') ? normaliserIdPratique(pratiqueData.type || '') : (pratiqueData.type || '');
    const methode = pratiqueData.calcul_note && pratiqueData.calcul_note.methode;
    if (famille === 'sommative' || methode === 'moyenne_ponderee') {
        return 'Cette pratique est de type Cumulative (moyenne pondérée). La note de session affichée ici se calcule par portfolio, propre aux pratiques hybrides : le calcul cumulatif dans le profil n\'est pas encore branché. Tes données sont cohérentes – c\'est l\'affichage qui ne couvre pas encore cette famille (à venir).';
    }
    if (famille === 'specifications' || methode === 'specifications') {
        return 'Cette pratique est de type Spécifications (exigences/seuils). Son calcul dans le profil n\'est pas encore branché. Tes données sont cohérentes – c\'est l\'affichage qui ne couvre pas encore cette famille (à venir).';
    }
    if (famille === 'denotation' || methode === 'jugement_global') {
        // DEN couche 2 (#318, DEN-4) : la note finale est un JUGEMENT saisi, pas un
        // calcul sur les artefacts — elle ne « manque » pas, elle se pose. On oriente
        // donc l'enseignant vers la saisie plutôt que vers une config à corriger.
        return 'Cette pratique est de type Dénotation : la note finale est un jugement que tu poses, pas un calcul sur les artefacts. Ouvre la section « Jugement » du profil pour confirmer les cibles atteintes et saisir la note (la garde « cibles atteintes » conditionne la certification ≥ 60).';
    }
    // #1188 (8 nov. 2026) : des standards sans « Artefact » au cours n'ont ni portfolio ni artefacts. Les mots de la
    // fiche où mène « Réglages de la pratique » : la carte « Structure des évaluations », ses champs « Productions pour
    // la note finale » et le minimum du lot 5 (§ 6, un indice P fiable — pas un préalable à la note). Le message ne
    // part que si la structure manque entière (`!portfolio`) : « n'est pas réglée », pas « incomplète ».
    // Relecture neuve du 8 nov. : l'ancienne phrase (avec artefacts) garde « minimum requis » et « incomplète »,
    // deux inexactitudes héritées ; la même phrase paraît aussi dans la carte Contexte, sans le bouton qu'elle nomme.
    const sansArtefact = typeof obtenirTermeProduction === 'function' && obtenirTermeProduction('singulier') !== 'artefact';
    if (sansArtefact) {
        return 'Pratique hybride, mais la carte « Structure des évaluations » de sa fiche n\'est pas réglée (productions pour la note finale, minimum de productions évaluées). Ouvre « Réglages de la pratique » pour la régler.';
    }
    return 'Pratique hybride, mais sa configuration de portfolio (nombre d\'artefacts à retenir, minimum requis) est absente ou incomplète. Ouvre « Réglages de la pratique » pour la compléter.';
}
// #318 DEN-4 : exposé pour la sentinelle du diagnostic DEN (diagnostic-denotation-DEN4).
window._diagnostiquerNoteNonCalculable = _diagnostiquerNoteNonCalculable;

function _obtenirConfigPortfolioCalcul(modalites, pratiqueIdDemande = null) {
    // Phase G2-a (24 mai 2026) : la pratique active est lue UNIQUEMENT depuis
    // la bibliothèque (pratiquesConfigurables, via obtenirConfigPratiqueActive).
    // Plus de fallback sur le snapshot modalitesEvaluation.configPAN.portfolio,
    // qui drift quand l'utilisateur édite la pratique dans le wizard.
    // #307 : pratiqueIdDemande permet de lire la config d'une pratique simulée
    // (absent ⇒ pratique active, comportement inchangé).
    const configPratiqueActive = typeof obtenirConfigPratiqueActive === 'function' ? obtenirConfigPratiqueActive(pratiqueIdDemande) : null;
    if (!configPratiqueActive || !configPratiqueActive.portfolio) {
        // Message précis selon la cause réelle (#128) au lieu d'un générique.
        return { erreur: _diagnostiquerNoteNonCalculable() };
    }
    const configPortfolio = configPratiqueActive.portfolio;
    return {
        nombreARetenir: configPortfolio.nombreARetenir || window.NOMBRE_A_RETENIR_PAR_DEFAUT,
        minimumRequis: configPortfolio.minimumCompletion || 7,
        reglesConformite: configPortfolio.reglesConformite || { actif: false },
        // 29 nov. 2026 : la pratique lue comme deux blocs (registre). La méthode et les catégories ne se relisent plus ici.
        modele: window.lireModeleDeuxBlocs(configPratiqueActive),
        configPratique: configPratiqueActive   // lot 4 : ses productions exclues, pour le pool (la pratique demandée, #307)
    };
}

// #394 : l'identification de la terminale et du pool vit dans la SSOT partagée
// avec l'instance registre (window.identifierProductionTerminale /
// window.obtenirArtefactsIdsPoolStd, pratique-registre.js) — plus de définition
// locale qui pourrait dériver de celle des snapshots/replis.

function _filtrerEvaluationsArtefactsValides(evaluations, da, artefactsIds, terminalId, regle) {
    return evaluations.filter(e => {
        if (e.etudiantDA !== da) return false;
        if (!artefactsIds.includes(e.productionId)) return false;
        if (e.productionId === terminalId) return false;
        // #706 — la règle unique du registre : remplacées, sans note, brouillons (non
        // verrouillées) et portée nulle n'entrent pas dans la note du cours.
        if (!window.evaluationEntreDansLaNote(e)) return false;
        // #1176 : une copie non recevable écartée manque au portfolio, comme une copie non remise (le minimum et, en
        // hybride, une obligatoire aux notes finales la comptent alors comme telle) ; gardée, elle y entre à 0.
        // La règle est celle de la pratique calculée (le Comparateur en simule d'autres), pas une relecture du statut.
        const nonRecevable = window.valeurCopieNonRecevable(e, regle);
        if (nonRecevable && !nonRecevable.dansLePortfolio) return false;
        // #738, le reste (décision du 22 déc. 2026) : une copie évaluée puis repassée « Non reçu » manque au portfolio,
        // comme un travail non remis ; son évaluation reste en base et revient si le statut change.
        if (window.copieNonRemiseHorsDuCalcul(e, null)) return false;
        return true;
    });
}

// La note qu'un calcul retient pour une copie (registre) : sa note, ou ce que vaut une copie non recevable gardée (0).
// Le calcul unique à deux blocs (`calculerNoteDeuxBlocs`, pratique-registre.js) trie et somme sur elle, avec la règle de
// la pratique calculée (#1176) ; le récit la montre.
const noteRetenueSelon = (regle) => (e) => window.noteRetenueParLeCalcul(e, regle);

/**
 * Les deux blocs du calcul unique, décrits pour les lecteurs qui montrent la décomposition de la note (la carte de la
 * note au profil, le PDF de l'élève : décision 3 du 29 nov. 2026). Des nombres seulement, ceux que le calcul a
 * additionnés. Aucun lecteur ne refait une moyenne à partir des copies : avant, chacun des deux la refaisait, avec ses
 * propres copies, et sa ligne ne s'additionnait pas toujours.
 * @param {Object} blocs - `calculerNoteDeuxBlocs(...).blocs`
 * @param {Object} modele - `lireModeleDeuxBlocs` : la règle et le nombre à retenir du bloc Sélection
 * @param {function(Object): ?number} noteRetenue - la note que le calcul a retenue pour une copie (#1176 : avec la règle de la pratique)
 * @returns {{selection: ?Object, obligatoires: ?Object}} les deux blocs sous la même forme :
 *   `{ poids, moyenne, repartition, termes, diviseur, contribution }`.
 *   - `termes` : `{ note, poids }`. Bloc Sélection : une note retenue par terme, de la plus haute à la plus basse.
 *     En points, chaque terme du bloc Sélection porte les points de sa production (`repartition` « ponderation »).
 *     Bloc Obligatoires : un terme par copie comptée, et un terme à 0 (`absente`) par production non remise que le
 *     calcul a comptée. `poids` : la pondération de la production (« selon la pondération »), sinon 1 ;
 *   - `diviseur` : ce par quoi le calcul a divisé la somme des termes ;
 *   - `contribution` : la moyenne du bloc × le poids du bloc ÷ 100, ou null quand le bloc n'a rien additionné ;
 *   - en plus, `selection.regle` et `selection.nombreARetenir` ; `obligatoires.nonRemise`, `.absentesComptees` et
 *     `.productionIds` (les productions du bloc, comptées ou non) ; un terme compté porte `evaluationId`, sa copie.
 */
function _decrireBlocsDuCalcul(blocs, modele, noteRetenue) {
    const contribution = (moyenne, poids) => (moyenne === null || poids == null ? null : moyenne * poids / 100);
    const selection = blocs.selection ? {
        poids: blocs.selection.poids,
        moyenne: blocs.selection.moyenne,
        // En points (7 déc. 2026), le calcul pondère chaque retenue par ses points : la ligne dit les poids et leur somme.
        repartition: blocs.selection.repartition,
        // `productionId` (25 déc. 2026) : le bilan d'une page nomme chaque production retenue à côté de sa note.
        termes: blocs.selection.termes.map(t => ({ productionId: t.copie.productionId, note: noteRetenue(t.copie), poids: t.poids })).sort((a, b) => b.note - a.note),
        diviseur: blocs.selection.denominateur,
        contribution: contribution(blocs.selection.moyenne, blocs.selection.poids),
        regle: modele.selection.regle,
        nombreARetenir: modele.selection.nombreARetenir
    } : null;
    let obligatoires = null;
    if (blocs.obligatoires) {
        const bloc = blocs.obligatoires;
        const selonPonderation = bloc.repartition === 'ponderation';
        const termes = [];
        bloc.productions.forEach(production => {
            const poids = selonPonderation ? Number(production.ponderation) : 1;
            const copies = bloc.copies.filter(e => e.productionId === production.id);
            copies.forEach(e => termes.push({ productionId: production.id, evaluationId: e.id, note: noteRetenue(e), poids, absente: false }));
            // Une production non remise vaut 0 seulement quand le calcul l'a comptée (notes finales, réglage « vaut 0 »).
            if (copies.length === 0 && bloc.absentesComptees) termes.push({ productionId: production.id, note: 0, poids, absente: true });
        });
        obligatoires = {
            poids: bloc.poids, moyenne: bloc.moyenne, repartition: bloc.repartition,
            termes, diviseur: bloc.denominateur, contribution: contribution(bloc.moyenne, bloc.poids),
            nonRemise: bloc.nonRemise, absentesComptees: bloc.absentesComptees,
            // Les productions du bloc, comptées ou non : la liste du PDF et de la carte part d'elles (29 nov. 2026, soir).
            productionIds: bloc.productions.map(p => p.id)
        };
    }
    return { selection, obligatoires };
}

/** Les titres des productions des deux blocs (les copies retenues et les productions du bloc Obligatoires), par id. */
function _titresDesDeuxBlocs(artefactsRetenus, blocs, titre) {
    const obligatoires = blocs.obligatoires ? blocs.obligatoires.productions.map(p => p.id) : [];
    return Object.fromEntries([...artefactsRetenus.map(e => e.productionId), ...obligatoires].map(id => [id, titre(id)]));
}

function _appliquerPlafonnementConformite(moyennePortfolio, reglesConformite, deficit) {
    if (!reglesConformite.actif || deficit <= 0 || moyennePortfolio === null) {
        return { moyenne: moyennePortfolio, plafonnement: null };
    }
    const plafonds = reglesConformite.plafonds || [];
    // Déficit 3+ utilise la règle deficit:3 ; sinon règle exacte
    const cibleDeficit = deficit >= 3 ? 3 : deficit;
    const plafondApplicable = plafonds.find(p => p.deficit === cibleDeficit);
    if (!plafondApplicable) {
        return { moyenne: moyennePortfolio, plafonnement: null };
    }
    if (plafondApplicable.echec) {
        return {
            moyenne: 0,
            plafonnement: {
                actif: true,
                deficit: deficit,
                niveauCode: null,
                seuilMax: 0,
                echec: true,
                moyenneOriginale: moyennePortfolio
            }
        };
    }
    if (plafondApplicable.seuilMax !== null && moyennePortfolio > plafondApplicable.seuilMax) {
        return {
            moyenne: plafondApplicable.seuilMax,
            plafonnement: {
                actif: true,
                deficit: deficit,
                niveauCode: plafondApplicable.niveauCode,
                seuilMax: plafondApplicable.seuilMax,
                echec: false,
                moyenneOriginale: moyennePortfolio
            }
        };
    }
    return { moyenne: moyennePortfolio, plafonnement: null };
}

/**
 * E7, ajout de Cowork (28 oct. 2026, 14 h 55) — seule une terminale PRÉVUE (une production de ce type existe) qui ne
 * compte pas encore rend la note provisoire. Sans production terminale (des standards sans terminale, en chimie par
 * exemple), la note est celle du pool, à 100 % : elle n'attend rien. Avant : « provisoire » pour toujours à l'export.
 */
function _noteAttendSaTerminale(productionTerminale, noteTerminale) {
    return productionTerminale !== null && noteTerminale === null;
}

/**
 * La note de la terminale d'un élève. #1176 (décision 4 de Grégoire, 8 nov. 2026) : pendant le trimestre, une terminale
 * qui manque (non remise, ou non recevable écartée) laisse la note provisoire, comme avant ; une fois les notes finales
 * cochées, elle vaut 0, non remise comme écartée. ⚠ Le sort d'une terminale NON REMISE change aussi (accord explicite
 * de Grégoire, 15 h 38). Une terminale non recevable gardée (« lui mettre 0 ») vaut 0 tout de suite. Un brouillon de
 * terminale ne manque pas : provisoire, comme avant (`terminaleManquante`, registre).
 */
function _obtenirNoteTerminaleEtudiant(evaluations, da, productionTerminale, regle, estFinale) {
    if (!productionTerminale) return { noteTerminale: null, evaluationTerminale: null };
    // #706 : un brouillon de terminale n'est pas une terminale — la note reste provisoire.
    const evaluationTerminale = evaluations.find(e =>
        e.etudiantDA === da &&
        e.productionId === productionTerminale.id &&
        window.evaluationEntreDansLaNote(e) &&
        !window.copieNonRecevableEcartee(e, regle) &&
        !window.copieNonRemiseHorsDuCalcul(e, null)   // #738 : une terminale « Non reçu » manque (`terminaleManquante`)
    ) || null;
    const manqueAuxNotesFinales = estFinale && window.terminaleManquante(evaluations, da, productionTerminale.id, regle);
    const noteTerminale = evaluationTerminale
        ? window.noteRetenueParLeCalcul(evaluationTerminale, regle)
        : (manqueAuxNotesFinales ? 0 : null);
    return { noteTerminale, evaluationTerminale };
}

function _calculerNoteFinaleAggregee(moyennePortfolio, noteTerminale, pondP, pondT, totalPond) {
    if (moyennePortfolio === null) return null;
    if (noteTerminale === null) return moyennePortfolio; // provisoire
    return (moyennePortfolio * pondP / totalPond) + (noteTerminale * pondT / totalPond);
}

/**
 * Lot 1 des standards sans portfolio (28 oct. 2026), mot neuf 2 — aucune production du pool n'a de note : la note manque,
 * et l'on dit pourquoi (avant : `erreur: null`). Seule la terminale notée passe avant (décision Q3). Une note qui manque
 * pour une autre raison n'a pas de phrase ici. La phrase vient du registre (`causeNoteStdSansProductionNotee`).
 * @returns {string|null}
 */
function _causeNoteAbsenteStd(erreurConfiguration, noteFinale, nombreEvaluesAuPool, avecArtefacts, noteTerminale) {
    if (erreurConfiguration || noteFinale !== null || nombreEvaluesAuPool > 0) return null;
    return window.causeNoteStdSansProductionNotee(avecArtefacts, noteTerminale !== null);
}

/**
 * Mot neuf 1 du lot 1 (validé par Grégoire le 28 oct. 2026, 15 h 20) — la formule du récit : une partie absente ne
 * s'écrit pas ; « portfolio » avec un « Artefact », « productions retenues » sans (décision Q1). Texte 10 du lot 5
 * (validé le 29 oct. 2026, 21 h 45) : sans terminale, la même forme, sans le terme absent (« portfolio × 100 % »).
 * @param {boolean} avecArtefacts
 * @param {Object|null} productionTerminale
 * @param {number} ponderationTerminale - sans poids, la terminale ne s'écrit pas (jamais « terminale × 0 % »)
 * @param {string} pctPool - pondération normalisée du pool
 * @param {string} pctTerminale - pondération normalisée de la terminale
 */
function _formuleRecitStd(avecArtefacts, productionTerminale, ponderationTerminale, pctPool, pctTerminale) {
    const pool = avecArtefacts ? 'portfolio' : 'productions retenues';
    if (productionTerminale === null || !(ponderationTerminale > 0)) return pool + ' × ' + formaterPourcentage(100);
    return pool + ' × ' + formaterPourcentage(pctPool)
        + ' + terminale × ' + formaterPourcentage(pctTerminale);
}

/**
 * Les copies du pool qu'une autre remplace, relues pour les nommer dans le récit. E4 (28 oct. 2026) : une originale
 * gardée dont la reprise ne compte pas encore est au pool, pas ici. Lot 1 (28 oct. 2026) : un doublon réconcilié (#360)
 * n'est pas une reprise — nommé à part, comme au récit sommatif.
 * @returns {{remplacees: Array, doublons: Array}}
 */
function _copiesRemplaceesDuPoolStd(evaluations, da, artefactsIds, terminalId) {
    const duPool = evaluations.filter(e => e.etudiantDA === da && artefactsIds.includes(e.productionId) && e.productionId !== terminalId);
    return {
        remplacees: duPool.filter(e => e.remplaceeParId && !e.reconcilieParDoublon && window.originaleEstRemplacee(e, evaluations)),
        doublons: duPool.filter(e => e.reconcilieParDoublon)
    };
}

/**
 * Calcule les détails de la note finale de session pour un étudiant (pratique PAN-Standards)
 * Retourne les informations nécessaires pour afficher la construction de la note
 *
 * @param {string} da - Numéro DA de l'étudiant
 * @param {string|null} pratiqueIdDemande - Session C : si fourni, identifie explicitement
 *   la pratique à représenter (brique simulation #307). Si null (cas par défaut, tous les
 *   appelants actuels), on résout la pratique ACTIVE du groupe-cours → comportement
 *   strictement identique à avant. NB : le basculement complet de la CONFIG de calcul vers
 *   la pratique demandée (lecture de sa config au lieu du SSOT global) arrive au Lot 5 ;
 *   ici on plombe la signature + la résolution d'identité, sans changer le calcul actif.
 * @returns {Object|null} - Détails de la note finale ou null si pas de données
 */
/**
 * #941 lot S1 (décision A, 24 sept. 2026) — le niveau que le récit de la note porte VERS LES VUES :
 * aucun pour une copie en points, ni « -- ». Le calcul de la note ne lit pas ce champ.
 */
function _niveauVu(evaluation) {
    if (!evaluation) return null;
    if (typeof niveauFinalAffichable === 'function') return niveauFinalAffichable(evaluation) || null;
    return evaluation.niveauFinal || null;
}

/**
 * Une copie retenue, telle que les vues la lisent (le profil, le bilan et le PDF de l'élève). #1176 (relecture du 9 nov.) :
 * une copie non recevable gardée à 0 (« lui mettre 0 ») entre au pool ; elle montre son libellé à la place de son niveau,
 * et le 0 que le calcul retient à la place de sa note — jamais sa note ni ses niveaux d'origine (décision du 28 oct., #1228).
 * `bloc` : « selection » ou « obligatoires », où le calcul a rangé cette copie.
 */
function _artefactRetenuVu(e, noteRetenue, bloc) {
    const libelle = window.libelleCopieNonRecevable(e);
    return {
        productionId: e.productionId,
        note: libelle ? noteRetenue(e) : e.noteFinale,
        bloc: bloc,
        niveau: libelle || _niveauVu(e),   // #941 lot S1 — affichage seulement
        enPoints: !libelle && typeof evaluationEnPoints === 'function' && evaluationEnPoints(e),
        nonRecevable: !!libelle
    };
}

function calculerDetailsNoteFinale(da, pratiqueIdDemande = null) {
    const modalites = db.getSync(cle('modalitesEvaluation'), null) || {};
    // Lot N1a (#710, 21 sept. 2026) : LA résolution du registre, sans repli. Avant, le TYPE de
    // la pratique active, et PRATIQUE_DEFAUT (« standards ») quand rien n'était assigné — pendant
    // que l'indice P, lui, se calculait en « sommative ».
    // La désignation suffit (id, entrée de bibliothèque, famille) : le portfolio se calcule sur la
    // configuration, sans instance — et aucune instance n'est construite par élève.
    const resolution = (!pratiqueIdDemande && typeof designerPratiqueActive === 'function')
        ? designerPratiqueActive() : null;

    // On gère seulement Standards (portfolio à note construite). Les autres pratiques
    // (sommative, specifications, denotation) n'ont pas de détail de note finale portfolio.
    // #307 (simulation) : la garde porte sur la famille de la pratique DEMANDÉE (via son
    // code court 'STD'), pas l'active — sinon simuler une sommative pendant qu'une
    // standards est active calculerait un portfolio à tort. Sans demande, garde inchangée.
    let estFamilleStandards;
    if (pratiqueIdDemande) {
        const _instDemande = (typeof obtenirPratiqueParId === 'function') ? obtenirPratiqueParId(pratiqueIdDemande) : null;
        estFamilleStandards = !!(_instDemande && typeof _instDemande.obtenirCode === 'function' && _instDemande.obtenirCode() === 'STD');
    } else if (resolution && resolution.etat !== 'ok') {
        // Aucune pratique assignée, ou un id qui ne mène à rien : aucune note, et la vraie raison.
        return {
            pratique: null,
            pratiqueId: null,
            pratiqueNom: null,
            erreur: _diagnostiquerNoteNonCalculable(),
            portfolio: null,
            terminal: null,
            noteFinale: null,
            estProvisoire: false,
            ecartees: window.compterEvaluationsEcarteesDeLaNote(da),
            recit: null
        };
    } else {
        estFamilleStandards = !!(resolution && resolution.famille === 'standards');
    }
    if (!estFamilleStandards) return null;

    // #127 (31 mai) : identifier la pratique active DÈS MAINTENANT, pour la nommer
    // même dans le cas « non calculable » (retour Grégoire 05:26 : « celles qui ne
    // sont pas calculables ne sont pas identifiées »). Lu depuis la bibliothèque.
    // Session C (Lot 2) : si une pratique est explicitement demandée (#307), on la
    // privilégie ; sinon repli sur la pratique active du groupe-cours (identique à avant).
    const pratiqueId = pratiqueIdDemande || (resolution ? resolution.id : null);
    const pratiqueNom = ((typeof trouverPratiqueEnBibliotheque === 'function')
        ? trouverPratiqueEnBibliotheque(pratiqueId)?.nom : null) || null;

    // Lecture config portfolio (source canonique : pratiquesConfigurables, via
    // obtenirConfigPratiqueActive). Plus de fallback sur configPAN.portfolio
    // (Phase G2-a, 24 mai 2026).
    // #706 — combien d'évaluations de l'élève sont écartées de la note (brouillons, portée
    // nulle) : dit au profil et à l'export, sur le modèle « 2 évaluations en brouillon, non comptées ».
    const ecartees = window.compterEvaluationsEcarteesDeLaNote(da);

    const cfg = _obtenirConfigPortfolioCalcul(modalites, pratiqueIdDemande);
    if (cfg.erreur) {
        return {
            pratique: 'Hybride',
            pratiqueId: pratiqueId,
            pratiqueNom: pratiqueNom,
            erreur: cfg.erreur,
            portfolio: null,
            terminal: null,
            noteFinale: null,
            estProvisoire: false,
            ecartees: ecartees,
            recit: null
        };
    }
    const { nombreARetenir, minimumRequis, reglesConformite, modele } = cfg;
    const modeHybrideNote = modele.rangement === 'categorie';   // les deux blocs, rangés par la catégorie des productions

    const evaluations = obtenirDonneesSelonMode('evaluationsSauvegardees') || [];
    // #883 (16 sept. 2026) — LA PORTE 1 DE #790 MANQUAIT ICI. Les familles de `js/pratiques/`
    // retirent les productions diagnostiques ; ce second système (profil, PDF de l'élève)
    // les lisait toutes : un « Portrait de lecteur » diagnostique comptait dans « N évaluées »
    // et réduisait le déficit du plafonnement (mesuré sur A2026 : 28 élèves sur 28), et
    // entrait dans la note en sélection non hybride. Filtré ici, il sort du pool d'artefacts,
    // donc de tout ce qui en découle.
    const productionsBrutes = obtenirDonneesSelonMode('productions') || [];
    const productions = (typeof window.ProductionDiagnostique !== 'undefined')
        ? window.ProductionDiagnostique.filtrerProductions(productionsBrutes)
        : productionsBrutes;

    const productionPortfolio = productions.find(p => p.type === 'portfolio');
    const productionTerminale = window.identifierProductionTerminale(productions);
    const terminalId = productionTerminale?.id || null;

    const artefactsIds = window.obtenirArtefactsIdsPoolStd(productions, terminalId, cfg.configPratique);
    // #1176 : la règle de LA pratique calculée pour une copie non recevable (sans règle écrite : écartée).
    const regleNonRecevable = window.sortCopieNonRecevableDeLaPratique(cfg.configPratique, 'standards');
    const noteRetenue = noteRetenueSelon(regleNonRecevable);
    const evaluationsArtefacts = _filtrerEvaluationsArtefactsValides(evaluations, da, artefactsIds, terminalId, regleNonRecevable);

    // Statut Provisoire/Finale lu tôt — pilote la règle « obligatoires non
    // remises = 0 » : appliquée uniquement en mode finale. En provisoire,
    // les non-remises restent simplement ignorées.
    const cfgPratiqueActive = (typeof obtenirConfigPratiqueActive === 'function') ? obtenirConfigPratiqueActive(pratiqueIdDemande) : null;
    // Lot N2 (#716) : le P historique d'un snapshot se calcule en provisoire (décision de Grégoire,
    // 22 sept. 2026) — voir `contexteImposeNoteProvisoire` (modes.js).
    const estFinale = !!(cfgPratiqueActive && cfgPratiqueActive.notesFinales)
        && !(typeof contexteImposeNoteProvisoire === 'function' && contexteImposeNoteProvisoire());
    // pratiqueId / pratiqueNom : déjà résolus en tête de fonction (#127, pour couvrir
    // aussi le cas « non calculable »).

    // LE calcul unique à deux blocs (registre, 29 nov. 2026) : les copies retenues et la moyenne du pool.
    const { artefactsRetenus, moyennePortfolio: moyenneBrute, blocs } = window.calculerNoteDeuxBlocs(modele, {
        copies: evaluationsArtefacts, productions, idsPool: artefactsIds, terminalId, estFinale, regleNonRecevable
    });

    // Plafonnement conformité (déficit d'artefacts)
    const nombreEvalues = evaluationsArtefacts.length;
    const deficit = minimumRequis - nombreEvalues;
    const { moyenne: moyennePortfolio, plafonnement } = _appliquerPlafonnementConformite(moyenneBrute, reglesConformite, deficit);

    // Pondérations : déterminées par l'utilisateur, jamais de fallback arbitraire.
    // - Pas de terminale → pool = 100% (conséquence logique, pas un défaut codé en dur).
    // - Terminale présente + conteneur portfolio présent → pondérations explicites
    //   obligatoires sur les deux productions.
    // - #394 (D1, règle du complément) : le conteneur « Portfolio » est OPTIONNEL —
    //   sans conteneur, une terminale pondérée p donne au pool le complément 100 − p.
    //   L'avertissement de transparence (zone « À vérifier » des Productions) le
    //   signale ; ici on porte le flag ponderationParComplement dans le retour.
    let ponderationPortfolio;
    let ponderationTerminale;
    let erreurConfiguration = null;
    let ponderationParComplement = false;
    if (productionTerminale === null) {
        ponderationPortfolio = 100;
        ponderationTerminale = 0;
    } else {
        const pondT = productionTerminale.ponderation;
        if (pondT == null) {
            erreurConfiguration = 'Pondération manquante (pondération de l\'évaluation terminale). Corriger la configuration des productions pour que la note finale soit calculable.';
            ponderationPortfolio = 0;
            ponderationTerminale = 0;
        } else if (productionPortfolio == null) {
            ponderationTerminale = pondT;
            ponderationPortfolio = Math.max(0, 100 - pondT);
            ponderationParComplement = true;
        } else {
            const pondP = productionPortfolio.ponderation;
            if (pondP == null) {
                erreurConfiguration = 'Pondération manquante (pondération du portfolio). Corriger la configuration des productions pour que la note finale soit calculable.';
            }
            ponderationPortfolio = pondP ?? 0;
            ponderationTerminale = pondT;
        }
    }
    const totalPonderation = ponderationPortfolio + ponderationTerminale;
    // #399 (L6) : pondérations 0/0 — sans cette garde, la division par totalPond
    // produit NaN, qui traverse « erreur == null » et se STOCKE (affichages « NaN »).
    if (!erreurConfiguration && productionTerminale !== null && totalPonderation === 0) {
        erreurConfiguration = 'Pondérations nulles (portfolio 0\u00a0% + terminale 0\u00a0%). Saisir des pondérations pour que la note finale soit calculable.';
    }

    // Note terminale + agrégation finale
    const { noteTerminale, evaluationTerminale } = _obtenirNoteTerminaleEtudiant(evaluations, da, productionTerminale, regleNonRecevable, estFinale);
    const noteFinale = erreurConfiguration
        ? null
        : _calculerNoteFinaleAggregee(moyennePortfolio, noteTerminale, ponderationPortfolio, ponderationTerminale, totalPonderation);
    // Lot 1 des standards sans portfolio (28 oct. 2026) : la règle des mots est celle du pool (décision Q1).
    const avecArtefacts = window.poolStdFaitDArtefacts(productions, terminalId);
    const causeNoteAbsente = _causeNoteAbsenteStd(erreurConfiguration, noteFinale, evaluationsArtefacts.length, avecArtefacts, noteTerminale);

    // Label méthode de sélection en français : la clé du modèle (« hybride » pour les deux blocs).
    const methodeSelection = modele.cle;
    const methodesLabels = {
        'meilleurs': 'meilleurs',
        'recents': 'plus récents',
        'recents-meilleurs': 'récents parmi les meilleurs',
        'tous': 'tous',
        'hybride': 'hybride (catégories)'
    };

    const normaliser = (pond) => totalPonderation > 0 ? (pond / totalPonderation * 100).toFixed(0) : '0';
    // `estFinale` et `pratiqueId` sont déjà calculés plus haut (avant l'appel
    // au calculateur hybride, car le flag pilote le traitement des obligatoires
    // non remises).

    // ── C2-a (Comparateur, fiche de profil) : récit de calcul STD — traçabilité
    // ADDITIVE. Contrat NOTE-CONCEPTION-C2 §4 : on ne lit QUE des valeurs déjà
    // établies ci-dessus pour décrire le « sort » de chaque résultat. Aucun calcul
    // n'est modifié → la note finale est strictement inchangée (sentinelle de parité).
    const _titreProd = (pid) => {
        const p = productions.find(pr => pr.id === pid);
        return p?.titre || p?.activiteApprentissage || p?.description || pid;
    };
    // Le bloc d'une copie retenue, tel que le calcul l'a rangée (le lecteur unique du rangement, registre) : aucun
    // lecteur d'affichage ne relit la catégorie d'une production.
    const _blocDeLaCopie = (e) => ((blocs.obligatoires && blocs.obligatoires.copies.includes(e)) ? 'obligatoires' : 'selection');
    const _estObligatoireHybride = (pid) => modeHybrideNote && blocs.obligatoires.copies.some(e => e.productionId === pid);
    const _resArtefact = (e, sort, detail) => ({
        label: _titreProd(e.productionId),
        date: e.dateEvaluation || null,
        niveau: _niveauVu(e),   // code BRUT — traduit par l'échelle à la vue (neutralité) ; #941 lot S1
        enPoints: typeof evaluationEnPoints === 'function' && evaluationEnPoints(e),
        note: (noteRetenue(e) ?? null),   // la note que la sélection a retenue (parité)
        sort: sort,
        detail: detail
    });
    // Écartées = évaluées et valides mais hors sélection (mêmes références d'objets
    // que artefactsRetenus, donc comparaison par identité fiable).
    const _artefactsEcartes = evaluationsArtefacts.filter(e => !artefactsRetenus.includes(e));
    // Remplacées par reprise : exclues dès le filtrage des valides (remplaceeParId),
    // relues ici dans les évaluations brutes pour les nommer dans le récit.
    const { remplacees: _remplacees, doublons: _doublons } = _copiesRemplaceesDuPoolStd(evaluations, da, artefactsIds, terminalId);
    const _resultatsRecit = [];
    artefactsRetenus.forEach(e => {
        const obl = _estObligatoireHybride(e.productionId);
        _resultatsRecit.push(_resArtefact(e, obl ? 'obligatoire' : 'compte',
            obl ? 'obligatoire · comptée' : 'retenue dans la sélection'));
    });
    _artefactsEcartes.forEach(e => {
        _resultatsRecit.push(_resArtefact(e, 'ecarte',
            'écartée · hors des ' + artefactsRetenus.length + ' retenues'));
    });
    _remplacees.forEach(e => {
        _resultatsRecit.push(_resArtefact(e, 'remplace', 'remplacée par une reprise'));
    });
    _doublons.forEach(e => {
        _resultatsRecit.push(_resArtefact(e, 'remplace', 'en double · comptée une seule fois'));
    });
    // #706 — brouillons et portée nulle (pool et terminale) : nommés, non comptés.
    evaluations
        .filter(e => e.etudiantDA === da &&
            (artefactsIds.includes(e.productionId) || e.productionId === terminalId) &&
            !e.remplaceeParId && e.noteFinale !== null && e.noteFinale !== undefined &&
            !window.evaluationEntreDansLaNote(e))
        .forEach(e => {
            _resultatsRecit.push(_resArtefact(e, 'ecarte',
                e.verrouillee === false ? 'évaluation non verrouillée · non comptée' : 'sans critère évalué · non comptée'));
        });
    // #738, le reste (22 déc. 2026) — évaluées puis repassées « Non reçu » (pool et terminale) : nommées, non comptées,
    // sans la note ni le niveau de l'évaluation gardée. Les mots sont ceux du récit de la cumulative (14 déc. 2026).
    evaluations
        .filter(e => e.etudiantDA === da &&
            (artefactsIds.includes(e.productionId) || e.productionId === terminalId) &&
            window.evaluationEntreDansLaNote(e) && !window.copieNonRecevableEcartee(e, regleNonRecevable) &&
            window.copieNonRemiseHorsDuCalcul(e, null))
        .forEach(e => {
            _resultatsRecit.push({ ..._resArtefact(e, 'ecarte', 'non remise · hors du calcul'), niveau: null, note: null });
        });
    // #1176 : une terminale qui manque aux notes finales (non remise ou écartée) s'inscrit ici à 0, « comptée » : elle
    // compte bien, pour 0. Aucun mot neuf (relecture du 9 nov., à revoir avec Grégoire s'il veut la dire « manquante »).
    if (productionTerminale && noteTerminale !== null) {
        _resultatsRecit.push({
            label: productionTerminale.titre || productionTerminale.activiteApprentissage || 'Évaluation terminale',
            date: evaluationTerminale?.dateEvaluation || null,
            niveau: _niveauVu(evaluationTerminale),
            enPoints: typeof evaluationEnPoints === 'function' && evaluationEnPoints(evaluationTerminale),
            note: noteTerminale,
            sort: 'compte',
            detail: 'comptée · poids ' + formaterPourcentage(normaliser(ponderationTerminale))
        });
    }
    const recit = {
        famille: 'STD',
        pratiqueNom: pratiqueNom,
        resultats: _resultatsRecit,
        synthese: {
            formuleTexte: erreurConfiguration ? null
                : _formuleRecitStd(avecArtefacts, productionTerminale, ponderationTerminale,
                    normaliser(ponderationPortfolio), normaliser(ponderationTerminale)),
            noteFinale: noteFinale,
            plafonnement: plafonnement
        }
    };

    return {
        pratique: 'Hybride',
        erreur: erreurConfiguration || causeNoteAbsente,
        // La même phrase, seule : ce que la pratique déclare au rapport et à l'export (`expliquerNoteNonConstructible`).
        causeNoteAbsente: causeNoteAbsente,
        pratiqueId: pratiqueId,
        pratiqueNom: pratiqueNom,
        estFinale: estFinale,
        portfolio: {
            nombreARetenir: nombreARetenir,
            nombreEvalues: evaluationsArtefacts.length,
            nombreRetenus: artefactsRetenus.length,
            minimumRequis: minimumRequis,
            methodeSelection: methodesLabels[methodeSelection] || methodeSelection,
            // #714 — la CLÉ, à côté du libellé : le panneau « Développement des habiletés » choisit
            // sa phrase de règle sur elle ('meilleurs', 'recents', 'recents-meilleurs', 'tous', 'hybride').
            methodeSelectionCle: methodeSelection,
            moyenne: moyennePortfolio,
            ponderation: ponderationPortfolio,
            ponderationNormalisee: normaliser(ponderationPortfolio),
            // #333 (23 déc. 2026) : le bilan d'une page dit « ton portfolio » ou « tes productions retenues », comme le récit.
            avecArtefacts: avecArtefacts,
            artefactsRetenus: artefactsRetenus.map(e => _artefactRetenuVu(e, noteRetenue, _blocDeLaCopie(e))),
            plafonnement: plafonnement,
            // 29 nov. 2026 — les deux blocs tels que le calcul unique les a additionnés (le PDF de l'élève les lit).
            blocs: _decrireBlocsDuCalcul(blocs, modele, noteRetenue),
            // 25 déc. 2026 — les titres des productions des deux blocs, tels que le récit les nomme (`_titreProd`) :
            // le tableau du calcul du bilan d'une page les lit ici, sans relire les productions.
            titresDesProductions: _titresDesDeuxBlocs(artefactsRetenus, blocs, _titreProd)
        },
        terminal: {
            nom: productionTerminale?.titre || productionTerminale?.activiteApprentissage || productionTerminale?.description || 'Évaluation terminale',
            note: noteTerminale,
            niveau: _niveauVu(evaluationTerminale),
            enPoints: typeof evaluationEnPoints === 'function' && evaluationEnPoints(evaluationTerminale),
            ponderation: ponderationTerminale,
            ponderationNormalisee: normaliser(ponderationTerminale),
            present: productionTerminale !== null
        },
        noteFinale: noteFinale,
        estProvisoire: _noteAttendSaTerminale(productionTerminale, noteTerminale),
        ponderationParComplement: ponderationParComplement,
        ecartees: ecartees,   // #706 : { brouillons, sansPortee, total }
        recit: recit
    };
}

/**
 * DÉCISION DU 29 NOV. 2026 (soir) — PRÉVENIR L'ENSEIGNANT·E, PAS L'ÉLÈVE. Les productions du bloc Obligatoires que le
 * calcul compte à 0 pour cet·te élève alors que ce 0 ne dit pas « non remis » :
 *   - `pasEvaluees` : une copie est remise, mais son évaluation n'est pas terminée (brouillon, « Incomplet ; travail en
 *     cours », aucun critère évalué) ;
 *   - `horsDuPortfolio` : la production est dans le bloc Obligatoires sans faire partie du pool (elle compte pour 0,
 *     même évaluée : cas `ART_OBL_HORS` du banc d'équivalence).
 * Vide tant que les notes finales ne sont pas cochées, quand le réglage dit « Ignorée », et hors d'une pratique à bloc
 * Obligatoires. Une production jamais remise et une copie non recevable n'y sont pas : leur 0 est la règle.
 * Lecture seule ; les termes sont ceux du calcul (`portfolio.blocs`).
 * @param {string} da
 * @returns {{pasEvaluees: string[], horsDuPortfolio: string[]}} des titres de productions
 */
function obligatoiresCompteesAZeroSansRaison(da) {
    const vide = { pasEvaluees: [], horsDuPortfolio: [] };
    const details = calculerDetailsNoteFinale(da);
    const bloc = details && details.portfolio && details.portfolio.blocs && details.portfolio.blocs.obligatoires;
    if (!bloc || !bloc.absentesComptees) return vide;
    const { productions, terminalId } = window.lireProductionsStdDuCoursActif();
    const config = (typeof obtenirConfigPratiqueActive === 'function') ? obtenirConfigPratiqueActive() : null;
    const pool = new Set(window.obtenirArtefactsIdsPoolStd(productions, terminalId, config));
    const evaluations = (obtenirDonneesSelonMode('evaluationsSauvegardees') || []).filter(e => e.etudiantDA === da && !e.remplaceeParId);
    const titre = (p) => p.titre || p.activiteApprentissage || p.description || p.id;
    bloc.termes.filter(t => t.absente).forEach(terme => {
        const production = productions.find(p => p.id === terme.productionId);
        if (!production) return;
        if (!pool.has(production.id)) { vide.horsDuPortfolio.push(titre(production)); return; }
        const remise = evaluations.find(e => e.productionId === production.id && !window.evaluationNonRemise(e) && !window.evaluationNonRecevable(e));
        if (remise) vide.pasEvaluees.push(titre(production));
    });
    return vide;
}

/**
 * Le texte de l'avertissement avant de produire le PDF de l'élève, ou null quand rien n'est à dire. La première phrase
 * est posée par Cowork (29 nov. 2026) et accordée au nombre ; celle des productions hors du portfolio et le titre sont
 * écrits ici. Les trois sont acceptés par Grégoire (29 nov. 2026).
 * @param {{pasEvaluees: string[], horsDuPortfolio: string[]}} zeros
 * @returns {?{titre: string, message: string, texteConfirmer: string, texteAnnuler: string}}
 */
function avertissementAvantLePdf(zeros) {
    const nommer = (titres) => {
        const cites = titres.map(t => '«\u00a0' + t + '\u00a0»');
        return cites.length <= 1 ? cites.join('') : cites.slice(0, -1).join(', ') + ' et ' + cites[cites.length - 1];
    };
    const phrases = [];
    const n = zeros.pasEvaluees.length;
    if (n > 0) {
        phrases.push(n === 1
            ? `1 production du bloc Obligatoires n'est pas encore évaluée : ${nommer(zeros.pasEvaluees)}. Dans le PDF, cette production comptera pour 0.`
            : `${n} productions du bloc Obligatoires ne sont pas encore évaluées : ${nommer(zeros.pasEvaluees)}. Dans le PDF, ces productions compteront pour 0.`);
    }
    const h = zeros.horsDuPortfolio.length;
    if (h > 0) {
        phrases.push(h === 1
            ? `1 production du bloc Obligatoires ne fait pas partie du portfolio : ${nommer(zeros.horsDuPortfolio)}. Dans le PDF, cette production comptera pour 0, même évaluée.`
            : `${h} productions du bloc Obligatoires ne font pas partie du portfolio : ${nommer(zeros.horsDuPortfolio)}. Dans le PDF, ces productions compteront pour 0, même évaluées.`);
    }
    if (phrases.length === 0) return null;
    return {
        titre: 'Notes finales cochées',
        message: 'Les notes finales sont cochées, et ' + phrases.join(' De plus, '),
        texteConfirmer: 'Produire le PDF quand même',
        texteAnnuler: 'Annuler'
    };
}
/**
 * « EXPORTER POUR LÉA » SUR UN GROUPE (décision de Grégoire, 29 nov. 2026) — UNE fenêtre avant l'export, jamais une par
 * élève. Les mêmes cas que pour un·e élève (`obligatoiresCompteesAZeroSansRaison`), comptés sur tout le groupe : la
 * fenêtre nomme les productions et COMPTE les étudiant·es, sans lister les personnes.
 * @param {string[]} das - les étudiant·es dont un PDF part
 * @returns {?{titre: string, message: string, texteConfirmer: string, texteAnnuler: string}} null : rien à dire
 */
function avertissementAvantLExportDuGroupe(das) {
    const compter = (champ) => {
        const parProduction = new Map();
        das.forEach(da => obligatoiresCompteesAZeroSansRaison(da)[champ].forEach(titre => parProduction.set(titre, (parProduction.get(titre) || 0) + 1)));
        return [...parProduction.entries()];
    };
    const cite = (titre) => '«\u00a0' + titre + '\u00a0»';
    const etudiants = (n) => (n === 1 ? '1 étudiant·e' : n + ' étudiant·es');
    const enumerer = (morceaux) => (morceaux.length <= 1 ? morceaux.join('') : morceaux.slice(0, -1).join(', ') + ' et ' + morceaux[morceaux.length - 1]);
    const phrase = (liste, unSeul, plusieurs) => {
        if (liste.length === 0) return null;
        if (liste.length === 1) return unSeul(cite(liste[0][0]), liste[0][1]);
        return plusieurs(liste.length, enumerer(liste.map(([titre, n]) => cite(titre) + ' pour ' + etudiants(n))));
    };
    const phrases = [
        phrase(compter('pasEvaluees'),
            (production, n) => `la production ${production} du bloc Obligatoires n'est pas encore évaluée pour ${etudiants(n)}. Dans ${n === 1 ? 'son' : 'leur'} PDF, cette production comptera pour 0.`,
            (nombre, liste) => `${nombre} productions du bloc Obligatoires ne sont pas encore évaluées : ${liste}. Dans leur PDF, ces productions compteront pour 0.`),
        phrase(compter('horsDuPortfolio'),
            (production, n) => `la production ${production} du bloc Obligatoires ne fait pas partie du portfolio. Dans le PDF de ${etudiants(n)}, cette production comptera pour 0, même évaluée.`,
            (nombre, liste) => `${nombre} productions du bloc Obligatoires ne font pas partie du portfolio : ${liste}. Dans leur PDF, ces productions compteront pour 0, même évaluées.`)
    ].filter(Boolean);
    if (phrases.length === 0) return null;
    return {
        titre: 'Notes finales cochées',
        message: 'Les notes finales sont cochées, et ' + phrases.join(' De plus, '),
        texteConfirmer: 'Exporter quand même',
        texteAnnuler: 'Annuler'
    };
}
window.avertissementAvantLExportDuGroupe = avertissementAvantLExportDuGroupe;
window.obligatoiresCompteesAZeroSansRaison = obligatoiresCompteesAZeroSansRaison;
window.avertissementAvantLePdf = avertissementAvantLePdf;

/* ===============================
   GESTION DES JETONS PERSONNALISÉS
   =============================== */



// Exporter les fonctions vers window

// 🆕 Exporter les nouvelles fonctions de niveau RàI (Beta 90+)
// window.determinerNiveauRaiPedagogique → profil-etudiant-calculs.js
// window.determinerAlerteContextuelle → profil-etudiant-calculs.js
// window.determinerCibleIntervention → profil-etudiant-calculs.js (FIX Beta 97.4 : utilisé par afficherPatternsApprentissage)
// window.calculerMoyennesCriteres → profil-etudiant-calculs.js
// window.calculerIPB → profil-etudiant-calculs.js
// window.obtenirGrilleReferenceDepistage → profil-etudiant-helpers.js

/**
 * 🆕 BETA 91: Calcule et stocke les patterns + RàI pour TOUT le groupe
 * Cette fonction est appelée par apercu-contenu.js au chargement
 * pour avoir des données à jour pour tous les étudiants
 *
 * @returns {Object} - Patterns et RàI de tous les étudiants
 */
function calculerEtStockerPatternsGroupe() {
    // ✅ NAMESPACING (Beta 95.5)
    const etudiants = obtenirDonneesSelonMode('groupeEtudiants');
    const patternsGroupe = {};

    if (typeof demarrerCacheLecture === 'function') demarrerCacheLecture();
    try {
    etudiants.forEach(etudiant => {
        const da = etudiant.da;

        try {
            // Récupérer le modèle RàI (contient pattern et niveau)
            const modelRai = determinerNiveauRaiPedagogique(da);

            // Récupérer les indices pour avoir la performance
            const indices = calculerTousLesIndices(da);

            // Stocker les informations essentielles
            patternsGroupe[da] = {
                pattern: modelRai.pattern,
                niveauRai: modelRai.niveau,
                defi: modelRai.defi,
                performancePct: indices.P, // 0-100
                dateCalcul: new Date().toISOString()
            };
        } catch (error) {
            console.warn('⚠️ Erreur calcul pattern pour DA', da, error);
            patternsGroupe[da] = {
                pattern: 'Inconnu',
                niveauRai: null,
                defi: null,
                performancePct: 0,
                dateCalcul: new Date().toISOString()
            };
        }
    });
    } finally {
        if (typeof terminerCacheLecture === 'function') terminerCacheLecture();
    }

    // Stocker avec namespace trimestre
    db.setSyncSiChange(cle('indicesPatternsRaI'), patternsGroupe, ['dateCalcul']);   // #1040


    return patternsGroupe;
}

/**
 * 🆕 BETA 91: Récupère les patterns stockés pour un étudiant
 * @param {string} da - Numéro de DA
 * @returns {Object|null} - Pattern et RàI de l'étudiant, ou null si non trouvé
 */
function obtenirPatternEtudiant(da) {
    const patterns = db.getSync(cle('indicesPatternsRaI'), null) || db.getSync('indicesPatternsRaI', {});
    return patterns[da] || null;
}


    // === EXPORTS window.X (convention systématique session A décision b) ===
    // Lot 4 du cadrage 11 (11 sept. 2026, tableau 4.1 de l'audit du 6) : trois gestes
    // exportés sans aucun bouton ni appelant — `supprimerEvaluationDepuisProfil`,
    // `attribuerJetonPersonnaliseAvecPrompt`, `retirerJetonPersonnaliseAvecConfirmation`
    // (remesurés dans js/, index.html et tests/, chaîne comprise) — retirés, pas câblés.
    window.consulterEvaluation                       = consulterEvaluation;
    window.calculerDetailsNoteFinale                 = calculerDetailsNoteFinale;
    window.calculerEtStockerPatternsGroupe           = calculerEtStockerPatternsGroupe;
    window.obtenirPatternEtudiant                    = obtenirPatternEtudiant;
})();
