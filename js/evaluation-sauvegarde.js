/* ===============================
   MODULE EVALUATION-SAUVEGARDE — Sauvegarde + jetons + badges + statuts

   Extrait de js/evaluation.js (session B 3e sous-module refactor evaluation,
   2026-05-18 — beta 99.48). Zone Sauvegarde + jetons résidu L60-893,
   ~833 LOC. Risque ÉLEVÉ selon MODULES-MAP §2.1 (touche au pivot
   `window.evaluationEnCours`), MAIS audit pivot pré-extraction approfondi
   a conclu LOW :
     · 0 réassignation du pivot dans la zone (les 4 sites de réassignation
       sont dans `chargement.js:464` `chargerEvaluationsEtudiant`,
       `evaluation.js:976` `nouvelleEvaluation`, `evaluation.js:2951`
       `modifierEvaluation`, `travaux-ui.js:4639` cross-module). Aucune
       n'est dans la zone Sauvegarde extraite.
     · Toutes les mutations sont des `.<prop> = X` sur l'objet pivot
       existant. Atomicité préservée 1:1 post-extraction (même objet,
       mêmes patterns d'accès bare + window.).
     · 1 couple atomique `idModification = id; sauvegarderEvaluationModifiee()`
       préservé (sauvegarderEvaluationModifiee reste résidu — §5.6 patches
       à 2 sites internes).

   12 fonctions migrées :
     · sauvegarderEvaluation (cyc 70 MONSTRE — préservé tel quel,
       éclatement reporté étape 4 si N=50 acté avec Grégoire)
     · majBadgesApresEvaluation (PROMOTION §5.6 — appelée par sauvegarder
       Evaluation intra-zone, mais aussi par sauvegarderEvaluationModifiee
       du résidu)
     · mettreAJourPillStatut (déjà exporté)
     · changerStatutRemise (déjà exporté)
     · changerStatutIntegrite (déjà exporté)
     · afficherBadgesJetons (PROMOTION §5.6 — appelée par évalContext
       residue + 3 sites evaluation-jetons.js typeof-guarded)
     · afficherGestionJetons (PROMOTION §5.6 — appelée par évalContext
       residue 2 sites)
     · peuplementOptJetons (cyc 33 — déjà exporté)
     · gererChangementCheckboxJetonDelai (déjà exporté)
     · gererChangementCheckboxJetonReprise (déjà exporté)
     · retirerJetonDepuisSidebar (déjà exporté)

   11 exports window.X (8 préservés + 3 PROMOTIONS §5.6 nouvelles ; #563 a retiré
   gererChangementCheckboxJetonRepriseCiblee avec la case) :
     · window.sauvegarderEvaluation
     · window.majBadgesApresEvaluation (NOUVEAU — utilisé sauvegarder
       EvaluationModifiee résidu)
     · window.mettreAJourPillStatut
     · window.changerStatutRemise
     · window.changerStatutIntegrite
     · window.afficherBadgesJetons (NOUVEAU — utilisé 4 sites résidu +
       3 typeof-guarded evaluation-jetons.js)
     · window.afficherGestionJetons (NOUVEAU — utilisé 2 sites résidu)
     · window.peuplementOptJetons
     · window.gererChangementCheckboxJetonDelai
     · window.gererChangementCheckboxJetonReprise
     · window.retirerJetonDepuisSidebar

   Patches §5.6 appliqués DANS ce sous-module :
     · 2 sites `sauvegarderEvaluationModifiee()` → `window.sauvegarder
       EvaluationModifiee()` (L94 mode modification existante + L253
       garde-fou double-clic). sauvegarderEvaluationModifiee reste dans
       le résidu zone Modification — promotion `window.sauvegarder
       EvaluationModifiee = ...` ajoutée au résidu (cycle Cat-B en cours).
     · 1 site `initialiserListeEvaluations()` → bare reference préservée
       (déjà sur window via liste-evaluations.js:2787, bare ref walks
       scope chain → globalThis → trouve).

   Bug #109 FIXÉ (étape 4, 2026-05-18) :
     · `_timerAutoSave` et `_pendingAutoSaveSnapshot` promus `window.X` dans
       evaluation-chargement.js (L1086-1087). Tous les sites cross-IIFE
       (résidu evaluation.js × 3 + ce sous-module × 1) patchés §5.6 vers
       `window._timerAutoSave` / `window._pendingAutoSaveSnapshot`. Plus
       de ReferenceError au runtime — sauvegarde manuelle exerce le path
       sans crash.

   Helpers cross-module consommés (script-scope globaux, bare access OK
   via window.X fallthrough) :
     · evaluationEnCours (`var` global de config.js : le nom nu et `window.` sont le même emplacement, #646)
     · db.getSync, db.setSync (db.js global)
     · echapperHtml, cle (config.js global)
     · obtenirDonneesSelonMode, sauvegarderDonneesSelonMode (donnees-v2.js)
     · obtenirPreference, obtenirCoursActifId (preferences/main.js)
     · genererIdUnique (main.js)
     · obtenirConfigJetons, obtenirTousTypesJetons, obtenirStatutJetons
       Etudiant (evaluation-jetons.js)
     · verifierDisponibiliteJeton, compterJetonsUtilises (evaluation-
       jetons.js, déjà window.X)
     · appliquerJetonDelai, appliquerJetonReprise, appliquerJetonReprise
       Ciblee (evaluation-jetons.js, déjà window.X)
     · retirerJetonReprise, retirerJetonDelai (evaluation-jetons.js)
     · calculerEtStockerIndicesCP (portfolio.js, déjà window.X)
     · initialiserListeEvaluations (liste-evaluations.js, déjà window.X)
     · Journal.capturerFinEvaluation (journal.js namespace)
     · travauxUI, travauxVisionneuse, travauxStockage, travauxResolution
       (travaux-*.js namespaces)
     · actionsRLO.agregerActionsRLO (actions-rlo.js namespace)
     · BibliothequeUI.verifierReferencesPasDemo (bibliotheque-ui.js)
     · cartoucheSelectionnee (chargement.js, déjà window.X session A)
     · window.calculerNote (calcul.js session B 1er sous-module, déjà
       patché §5.6 dans le code extrait)

   Chargé ENTRE evaluation-retroaction.js et evaluation.js dans
   index.html (4e position dans la séquence d'évaluation, juste avant
   le résidu). Les exports window.X sont consommés :
     · ~13 sites résidu pour les 12 fonctions extraites (patches §5.6
       appliqués dans evaluation.js)
     · 1 site evaluation-chargement.js (mettreAJourPillStatut L494 —
       patch §5.6 nouveau, parallèle au pattern obtenirCouleurNiveau
       session B 1er sous-module)
     · 3 sites evaluation-jetons.js (afficherBadgesJetons typeof-guarded,
       devient maintenant fonctionnel — réveil de dead-code par effet
       de bord de la promotion §5.6). Documenté en commit comme side
       effect bénin.
     · 8 sites travaux-ui.js (typeof-guarded bare refs — continuent
       de fonctionner via window fallthrough après promotion §5.6).
   =============================== */

(function() {
'use strict';

/**
 * Sauvegarde l'évaluation complète dans localStorage
 *
 * FONCTIONNEMENT:
 * 1. Valide les champs obligatoires
 * 2. Crée l'objet évaluation complet
 * 3. Sauvegarde dans localStorage
 * 4. Affiche notification de succès
 *
 * STRUCTURE DONNÉES:
 * Evaluation = {
 *   id, etudiantDA, etudiantNom, groupe,
 *   productionId, productionNom,
 *   grilleId, grilleNom,
 *   echelleId, cartoucheId,
 *   dateEvaluation, statutRemise,
 *   criteres: [{critereId, critereNom, niveauSelectionne, retroaction, ponderation}],
 *   noteFinale, niveauFinal,
 *   retroactionFinale,
 *   optionsAffichage: {description, objectif, tache, adresse, contexte}
 * }
 */
// Helpers privés _Sauv* pour sauvegarderEvaluation (extraction étape 4 — éclatement cyc 70 → cyc ≤ 30)

function _lireEntreesFormulaireSauv() {
    const ec = window.evaluationEnCours;
    return {
        etudiantDA: document.getElementById('selectEtudiantEval').value || (ec && ec.etudiantDA) || '',
        productionId: document.getElementById('selectProduction1').value || (ec && ec.productionId) || '',
        grilleId: document.getElementById('selectGrille1').value || (ec && ec.grilleId) || ''
    };
}

function _validerReferencesSauv(etudiant, production, grille, etudiantDA, productionId, grilleId) {
    if (!etudiant) {
        notifications.erreur('Étudiant introuvable', `L'étudiant ${etudiantDA} n'existe pas dans le groupe actif.`);
        console.error('[Évaluation] ❌ Référence invalide: etudiantDA', etudiantDA);
        return false;
    }
    if (!production) {
        notifications.erreur('Production introuvable', `La production sélectionnée n'existe plus.`);
        console.error('[Évaluation] ❌ Référence invalide: productionId', productionId);
        return false;
    }
    if (!grille) {
        notifications.erreur('Grille introuvable', `La grille de critères sélectionnée n'existe plus.`);
        console.error('[Évaluation] ❌ Référence invalide: grilleId', grilleId);
        return false;
    }
    return true;
}

function _validerReferencesNonDemoSauv(productionId, grilleId) {
    if (typeof BibliothequeUI === 'undefined' || !BibliothequeUI.verifierReferencesPasDemo) return true;
    const violationDemo = BibliothequeUI.verifierReferencesPasDemo([
        // T5 — la collection en nom NU : la garde la passe elle-même par cle() (getCleProductions()
        // la rendait déjà préfixée, d'où « demo_productions » passé une seconde fois à cle()).
        { id: productionId, collection: 'productions', labelType: 'production' },
        { id: grilleId, collection: 'grillesTemplates', labelType: 'grille' }
    ], { cible: cle('evaluationsSauvegardees') });   // T5 — écrire dans la démo n'est pas refusé
    if (violationDemo) {
        notifications.erreur('Référence démo non autorisée', violationDemo.message);
        return false;
    }
    return true;
}

/**
 * #674 — LA PORTE DE L'ENREGISTREMENT : une note qui ne porte pas sur toute la grille
 * ne s'enregistre pas. Même patron que `_validerReferencesSauv` (dit pourquoi, rend
 * `false`, l'appelant sort). La règle et le message vivent dans `evaluation-calcul.js`
 * (`verifierPorteeAvantSauvegarde`), à côté du calcul dont ils sont la portée.
 * ⚠ Jamais appelée par l'auto-save : pendant la saisie, l'évaluation est incomplète
 * par nature, et elle continue de s'écrire — avec sa portée.
 */
function _validerPorteeSauv() {
    if (typeof window.verifierPorteeAvantSauvegarde !== 'function') return true;
    return window.verifierPorteeAvantSauvegarde();
}

function _collecterCriteresSauv(grille) {
    const criteres = [];
    if (!grille || !grille.criteres) return criteres;
    grille.criteres.forEach(critere => {
        const niveau = evaluationEnCours.criteres[critere.id];
        // #941 lot S1 — sans échelle, un critère analytique n'a pas de niveau déduit : ses
        // points suffisent à le faire entrer (`niveauSelectionne` vide).
        const ptsSaisis = (evaluationEnCours.pointsAnalytiques || {})[critere.id];
        const aDesPoints = critere.type === 'analytique' && typeof ptsSaisis === 'number' && !isNaN(ptsSaisis);
        if (niveau || aDesPoints) {
            const commDiv = document.getElementById(`comm_${critere.id}`);
            const entree = {
                critereId: critere.id,
                critereNom: critere.nom,
                niveauSelectionne: niveau || '',
                retroaction: commDiv ? commDiv.textContent : '',
                ponderation: critere.ponderation || 0
            };
            // Lot 3 (4 sept. 2026) — un critère analytique entre avec ses POINTS et son
            // niveau DÉDUIT (`niveauSelectionne`, posé par `calculerNote`) : les seize
            // lecteurs de `criteres[]` voient le niveau, et le PDF de l'élève imprime
            // « points / pondération ». La source des points reste `pointsAnalytiques`.
            const pts = (evaluationEnCours.pointsAnalytiques || {})[critere.id];
            if (critere.type === 'analytique' && typeof pts === 'number' && !isNaN(pts)) entree.points = pts;
            criteres.push(entree);
        }
    });
    return criteres;
}

function _lireChampsDOMSauv() {
    return {
        echelleId: document.getElementById('selectEchelle1').value,
        cartoucheId: document.getElementById('selectCartoucheEval').value,
        statutRemise: document.getElementById('remiseProduction1').value,
        statutIntegrite: document.getElementById('statutIntegrite').value || 'recevable',
        notesIntegrite: document.getElementById('notesIntegrite').value || '',
        sortCopieNonRecevable: lireChoixCopieNonRecevableEcran(),   // #1176 — null : la copie suit la règle (retiré plus bas)
        noteFinale: (typeof window.noteCalculeeCourante === 'number') ? window.noteCalculeeCourante : 0,   // #572 — la valeur calculée, pas l'écran
        ponderationCouverte: (window.porteeCalculeeCourante && typeof window.porteeCalculeeCourante.ponderationCouverte === 'number') ? window.porteeCalculeeCourante.ponderationCouverte : null,   // #674 — la portée voyage avec la note
        niveauFinal: document.getElementById('niveauProduction1').textContent,
        retroactionFinale: document.getElementById('retroactionFinale1').value,
        retroactionReecrite: (typeof window.marqueRetroactionAEcrire === 'function') ? window.marqueRetroactionAEcrire() === true : false   // #961 — copie neuve : jamais « à demander »
    };
}

function _lireOptionsAffichageSauv() {
    return {
        description: document.getElementById('afficherDescription1').checked,
        objectif: document.getElementById('afficherObjectif1').checked,
        tache: document.getElementById('afficherTache1').checked,
        adresse: document.getElementById('afficherAdresse1').checked,
        contexte: document.getElementById('afficherContexte1').checked,
        affichageNote: document.querySelector('input[name="affichageNote1"]:checked')?.value || 'complet'
    };
}

function _construireObjetEvaluationSauv(ctx) {
    const { etudiant, production, grille, etudiantDA, productionId, grilleId, criteres, coursId, groupeCoursActif, maintenant } = ctx;
    const evaluation = Object.assign({
        id: genererIdUnique('EVAL_'),
        etudiantDA: etudiantDA,
        etudiantNom: etudiant ? `${etudiant.prenom} ${etudiant.nom}` : '',
        groupe: etudiant ? etudiant.groupe : '',
        coursId: coursId,
        groupeCoursId: groupeCoursActif?.id || null,
        productionId: productionId,
        productionNom: production ? (production.titre || production.nom) : '',
        grilleId: grilleId,
        grilleNom: grille ? grille.nom : '',
        dateEvaluation: maintenant.toISOString(),
        heureEvaluation: maintenant.toLocaleTimeString('fr-CA', { hour: '2-digit', minute: '2-digit' }),
        criteres: criteres,
        optionsAffichage: _lireOptionsAffichageSauv(),
        // #1142 — des copies : le pivot et la base ne partagent aucun objet (voir `sauvegarderEvaluationModifiee`).
        donneesAlgorithmiques: JSON.parse(JSON.stringify(evaluationEnCours.donneesAlgorithmiques || {})),
        pointsAnalytiques: JSON.parse(JSON.stringify(evaluationEnCours.pointsAnalytiques || {})),   // lot 2 — les points, sous leur nom
        verrouillee: true
    }, _lireChampsDOMSauv());
    poserChoixCopieNonRecevable(evaluation, evaluation.sortCopieNonRecevable);   // #1176 : sans choix sur la copie, aucun champ
    return evaluation;
}

function _appliquerProfilACOSauv(evaluation) {
    // Profil ACO — uniquement si l'observation des actions est activée.
    // null explicite quand toggle activé mais pas d'annotation : distingue « pas de données »
    // de « zéro geste observé » (objet aux compteurs à zéro).
    if (typeof obtenirPreference === 'function' && obtenirPreference('activerActionsRLO') === true) {
        evaluation.actionsRLO = (typeof actionsRLO !== 'undefined' && actionsRLO.agregerActionsRLO)
            ? actionsRLO.agregerActionsRLO(evaluation)
            : null;
    }
}

function _appliquerJetonDelaiSiCocheSauv(evaluation, etudiantDA, maintenant) {
    const checkboxDelai = document.getElementById('checkboxJetonDelai');
    if (!checkboxDelai || !checkboxDelai.checked) return;
    if (typeof verifierDisponibiliteJeton === 'function' && verifierDisponibiliteJeton(etudiantDA, 'delai')) {
        const config = obtenirConfigJetons();
        evaluation.jetonDelaiApplique = true;
        evaluation.dateApplicationJetonDelai = maintenant.toISOString();
        evaluation.delaiAccorde = true;
        evaluation.dureeDelaiJours = config.delai.dureeJours;
    } else {
        checkboxDelai.checked = false;
        const config = obtenirConfigJetons();
        const utilises = compterJetonsUtilises(etudiantDA, 'delai');
        notifications.erreur(
            'Jetons épuisés',
            `Plus de jetons de délai disponibles (${utilises}/${config.delai.nombre} utilisés)`
        );
    }
}

function _basculerEnModificationActiveSauv(existanteActive) {
    console.warn(`[Évaluation] Évaluation active existante détectée (${existanteActive.id}) — bascule en modification`);
    // #919 (18 sept. 2026) : l'id n'était posé nulle part quand `window.evaluationEnCours` n'existait
    // pas, `sauvegarderEvaluationModifiee` renvoyait à `sauvegarderEvaluation`, qui revenait ici :
    // pile débordée, rien d'écrit. Le pivot était alors PRÊTÉ le temps de l'enregistrement.
    // #646 (9 déc. 2026) : `evaluationEnCours` n'a plus qu'un emplacement (`var` de config.js). Dès
    // qu'un élève est chargé, l'objet existe, et l'id y RESTE : c'est lui que « Déverrouiller » lit
    // juste après (#1064, point 1 : le pivot repris laissait « Impossible de modifier une évaluation
    // verrouillée »). La garde de `verifierEtChargerEvaluationExistante` lit désormais l'identité sur
    // l'évaluation enregistrée, et un changement d'élève refait l'objet : l'id laissé ne saute aucun
    // rechargement. Le prêt ne subsiste que si aucun objet n'existe (aucun élève chargé).
    const pivotPrete = !evaluationEnCours;
    if (pivotPrete) evaluationEnCours = { idModification: existanteActive.id };
    else evaluationEnCours.idModification = existanteActive.id;
    try {
        // Patch §5.6 — promotion sauvegarderEvaluationModifiee vers résidu evaluation.js
        window.sauvegarderEvaluationModifiee();
    } finally {
        if (pivotPrete) evaluationEnCours = null;
    }
}

function _synchroniserGroupeCoursFichierSauv(groupeCoursActif) {
    // 🔧 FIX (5 mars 2026) : Synchroniser UNIQUEMENT le groupeCoursId du fichier.
    // NE PAS écraser productionId ni etudiantDA — cela corrompait les métadonnées
    // quand le formulaire affichait une production différente du fichier ouvert.
    const fichierActuel = (typeof travauxVisionneuse !== 'undefined' && travauxVisionneuse.getFichierActuel)
        ? travauxVisionneuse.getFichierActuel() : null;
    if (!fichierActuel || typeof travauxStockage === 'undefined' || !travauxStockage.mettreAJourFichier) return;
    const modifications = {};
    if (groupeCoursActif?.id && fichierActuel.groupeCoursId !== groupeCoursActif.id) {
        modifications.groupeCoursId = groupeCoursActif.id;
        fichierActuel.groupeCoursId = groupeCoursActif.id;
    }
    if (Object.keys(modifications).length > 0) {
        travauxStockage.mettreAJourFichier(fichierActuel.id, modifications);
    }
}

function _postSauvegardeSauv(evaluation, groupeCoursActif) {
    // Tier 6.3 : Invalider les caches de moyennes
    window._moyennesQualifies = null;
    window._moyennesToutes = null;

    // Lot C de l'enregistrement (D1) — ce chemin VERROUILLE (`verrouillee: true`) : il le dit.
    notifications.succes(window.messageVerrouEvaluation
        ? window.messageVerrouEvaluation(evaluation, true)
        : `Évaluation verrouillée : ${evaluation.etudiantNom} – ${evaluation.productionNom}`);

    if (typeof travauxUI !== 'undefined' && travauxUI.arreterChrono) {
        travauxUI.arreterChrono();
    }

    // Basculer en mode modification pour qu'un 2e clic ne crée pas de doublon
    if (window.evaluationEnCours) {
        window.evaluationEnCours.idModification = evaluation.id;
    }

    // L'évaluation est enregistrée ET verrouillée (verrouillee:true). Refléter
    // l'état verrouillé comme le chemin modification : cadenas FERMÉ visible +
    // formulaire en lecture seule. Sans ça, après une PREMIÈRE sauvegarde le
    // cadenas restait masqué (display:none) — impossible de (dé)verrouiller.
    if (window.evaluationEnCours) window.evaluationEnCours.verrouillee = !!evaluation.verrouillee;
    if (typeof window.afficherOuMasquerBoutonVerrouillage === 'function') {
        window.afficherOuMasquerBoutonVerrouillage(true, !!evaluation.verrouillee);
    }
    if (evaluation.verrouillee && typeof window.desactiverFormulaireEvaluation === 'function') {
        window.desactiverFormulaireEvaluation(true);
    }

    _synchroniserGroupeCoursFichierSauv(groupeCoursActif);
    majBadgesApresEvaluation(evaluation);

    if (typeof calculerEtStockerIndicesCP === 'function') {
        calculerEtStockerIndicesCP();
    }
    if (typeof initialiserListeEvaluations === 'function') {
        setTimeout(() => initialiserListeEvaluations(), 150);
    }
}

function sauvegarderEvaluation() {
    // Statut incomplet (25 oct. 2026) : refusé AVANT d'annuler l'enregistrement automatique, qui
    // porte peut-être le statut qu'on vient de poser.
    if (refuserVerrouTravailEnCours()) return;

    // Annuler le debounce auto-save (la sauvegarde manuelle prend le relais) — Patch §5.6 fix #109 (étape 4)
    window._annulerAutoSaveEnAttente();   // #1145 — l'instantané part avec le minuteur

    // 🔄 Détecter si on est en mode modification d'une évaluation existante
    if (window.evaluationEnCours?.idModification) {
        // Patch §5.6 — promotion sauvegarderEvaluationModifiee vers résidu evaluation.js (session B 3e sous-module)
        window.sauvegarderEvaluationModifiee();
        return;
    }

    const { etudiantDA, productionId, grilleId } = _lireEntreesFormulaireSauv();
    if (!etudiantDA || !productionId || !grilleId) {
        alert('Sélectionne un·e étudiant·e, une production et une grille avant de verrouiller.');
        return;
    }

    const etudiants = obtenirDonneesSelonMode('groupeEtudiants');
    const etudiant = etudiants.find(e => e.da === etudiantDA);
    const productions = obtenirDonneesSelonMode('productions');
    const production = productions.find(p => p.id === productionId);
    const grilles = db.getSync(cle('grillesTemplates'), []);
    const grille = grilles.find(g => g.id === grilleId);

    if (!_validerReferencesSauv(etudiant, production, grille, etudiantDA, productionId, grilleId)) return;
    if (!_validerReferencesNonDemoSauv(productionId, grilleId)) return;

    // Fix #110 v3 (restauré 24 mai 2026) : forcer recalcul algo depuis le DOM
    // avant collecte, sinon donneesAlgorithmiques peut être stale.
    if (typeof window._forcerRecalculAlgorithmiqueAvantSauvegarde === 'function') {
        window._forcerRecalculAlgorithmiqueAvantSauvegarde(grille);
    }

    // #674 — après le recalcul algorithmique, avant toute collecte : la portée jugée
    // est celle de la note qui serait écrite.
    if (!_validerPorteeSauv()) return;

    const criteres = _collecterCriteresSauv(grille);
    const coursId = typeof obtenirCoursActifId === 'function' ? obtenirCoursActifId() : null;
    const groupeCoursActif = db.getSync('groupeCoursActif', null);
    const maintenant = new Date();

    const evaluation = _construireObjetEvaluationSauv({
        etudiant, production, grille,
        etudiantDA, productionId, grilleId,
        criteres, coursId, groupeCoursActif, maintenant
    });

    // Lot « Un mot pour ton étudiant·e » (9 nov. 2026) — le mot de cette copie, s'il lui appartient.
    if (typeof window.enregistrerMotDeLaCopie === 'function') {
        window.enregistrerMotDeLaCopie(evaluation, { etudiantDA: etudiantDA, productionId: productionId });
    }
    _appliquerProfilACOSauv(evaluation);
    _appliquerJetonDelaiSiCocheSauv(evaluation, etudiantDA, maintenant);

    // Garde-fou : si une évaluation active existe déjà pour ce couple étudiant+production,
    // basculer en modification plutôt que d'en créer une deuxième (double-clic, etc.)
    let evaluations = db.getSync(cle('evaluationsSauvegardees'), []);

    // #360 — réconciliation des doublons NOTE-ÉGALE déjà présents pour ce couple
    // (re-clic ou non-persistance d'un reload antérieur). On marque les
    // surnuméraires AVANT la garde double-clic, pour que `existanteActive` voie
    // l'état nettoyé et pointe le survivant. PERSISTER si modifié : la bascule en
    // modification (`sauvegarderEvaluationModifiee`) RE-LIT le disque et jetterait
    // sinon le tableau muté — le chemin de naissance le plus courant ne taris rien.
    if (typeof window.ReconciliationEvaluations !== 'undefined') {
        const recon = window.ReconciliationEvaluations.reconcilierActivesNoteEgale(
            evaluations, etudiantDA, productionId
        );
        if (recon.modifie) {
            sauvegarderDonneesSelonMode('evaluationsSauvegardees', evaluations);
        }
    }

    const existanteActive = evaluations.find(e =>
        !e.remplaceeParId && e.etudiantDA === etudiantDA && e.productionId === productionId
    );
    if (existanteActive) {
        _basculerEnModificationActiveSauv(existanteActive);
        return;
    }

    // Persister la durée d'évaluation + journal
    const dureeMs = (typeof travauxUI !== 'undefined' && travauxUI.getDureeMs)
        ? travauxUI.getDureeMs() : null;
    if (dureeMs) evaluation.dureeEvaluation = Math.round(dureeMs / 1000);
    if (typeof Journal !== 'undefined') {
        Journal.capturerFinEvaluation(evaluation, dureeMs);
    }

    evaluations.push(evaluation);
    // Lot B de l'enregistrement (27 sept. 2026) : l'échec est dit par le témoin commun, avec
    // le geste ; les deux toasts propres à ce module (« Espace de stockage insuffisant »,
    // « Erreur de sauvegarde ») sont retirés — un échec ne se dit qu'une fois.
    // Lot C : ce geste est le verrouillage ; sur un échec, le tableau lu (peut-être l'objet du
    // cache mémoire de `db`, R4 du lot B) rend l'évaluation qu'il n'a pas écrite.
    if (sauvegarderDonneesSelonMode('evaluationsSauvegardees', evaluations,
        { geste: 'Verrouillage de l\'évaluation' }) !== true) {
        const i = evaluations.indexOf(evaluation);
        if (i !== -1) evaluations.splice(i, 1);
        return;
    }

    _postSauvegardeSauv(evaluation, groupeCoursActif);
}

/**
 * Met à jour les badges (pills) du fichier actif après sauvegarde d'évaluation.
 * Passe la pill à "ÉVALUÉ" (vert) UNIQUEMENT si l'évaluation contient au moins
 * un critère noté. Une sauvegarde sans critère (ex. application d'un jeton de
 * délai uniquement) ne doit pas marquer le fichier comme évalué.
 *
 * @param {Object} [evaluation] - L'évaluation qui vient d'être sauvegardée.
 *   Si omis, on laisse la pill telle quelle.
 */
function majBadgesApresEvaluation(evaluation) {
    const fichier = (typeof travauxVisionneuse !== 'undefined' && travauxVisionneuse.getFichierActuel)
        ? travauxVisionneuse.getFichierActuel() : null;
    if (!fichier) return;

    const evaluationNotee = evaluation
        && Array.isArray(evaluation.criteres)
        && evaluation.criteres.length > 0;
    if (!evaluationNotee) return;

    document.querySelectorAll(`.annot-badge[data-fichier-id="${fichier.id}"]`).forEach(badge => {
        const pill = badge.querySelector('.travaux-badge-pill');
        if (!pill) return;
        window.travauxUI.poserEtatPastille(pill, 'ÉVALUÉ', 'evalue');
        // Mettre à jour l'état d'origine stocké (pour la restauration lors du changement de fichier)
        if (pill.dataset.origTexte !== undefined) {
            pill.dataset.origTexte = 'ÉVALUÉ';
            pill.dataset.origClasse = 'evalue';
        }
    });
}

/* ===============================
   🔄 AUTRES FONCTIONS
   =============================== */

/**
 * Met à jour la pill de statut dans la palette Paramètres
 * ⚠ Constat du 25 oct. 2026 (verdict de Cowork, « commenter et oublier ») : `#travaux-eval-statut-pill`
 * n'existe plus dans index.html — la fonction sort à la ligne suivante, sans effet visible.
 */
function mettreAJourPillStatut(valeur) {
    const pill = document.getElementById('travaux-eval-statut-pill');
    if (!pill) return;
    const map = {
        'non-recu': { texte: 'Non reçu',  classe: '' },
        'recu':     { texte: 'Reçu',      classe: 'en-cours' },
        'importe':  { texte: 'Importé',    classe: 'en-cours' },
        'annote':   { texte: 'Annoté',     classe: 'en-cours' },
        'evalue':   { texte: 'Évalué',     classe: 'evalue' }
    };
    const info = map[valeur] || map['importe'];
    pill.textContent = info.texte;
    pill.className = 'travaux-badge-pill' + (info.classe ? ' ' + info.classe : '');
}

/**
 * Change le statut de remise
 */
function changerStatutRemise(num) {
    const statut = document.getElementById('remiseProduction1').value;

    if (evaluationEnCours) {
        evaluationEnCours.statutRemise = statut;
    }

    mettreAJourPillStatut(statut);

    // Si non reçu, masquer les critères
    if (statut === 'non-recu') {
        document.getElementById('listeCriteresGrille1').innerHTML =
            '<p class="eval-texte-italic-gris">Le travail doit être reçu avant évaluation</p>';
    } else if (evaluationEnCours?.cartoucheId) {
        cartoucheSelectionnee();
    }
}

/**
 * L'avis « Travail non recevable » du formulaire — mots de Grégoire, validés le 28 oct. 2026 à 6 h 49 (« je garde »),
 * mot pour mot. La phrase du jeton, pour le plagiat seulement.
 * ↻ #1176 — retrait VALIDÉ par Grégoire (9 nov. 2026, 10 h 08 à 10 h 13, en Cowork) : la phrase « Dans la note du cours,
 * elle vaut ce que dit ta pratique : 0 en sommative, un travail non satisfaisant en spécifications, hors du portfolio en
 * standards. » est retirée.
 * Elle ne tient plus : le choix « l'écarter » ou « lui mettre 0 » s'affiche juste sous le menu, coché selon la règle de
 * la pratique (`afficherChoixCopieNonRecevable`). Le reste est mot pour mot.
 */
const AVIS_COPIE_NON_RECEVABLE = Object.freeze({
    titre: 'Travail non recevable',
    corps: 'Ton évaluation est gardée, mais la copie montre «\u00a0Non recevable\u00a0» au lieu de sa note et de ses niveaux, '
        + 'jusque sur le PDF de l\'étudiant·e. Dans la complétion, elle compte '
        + 'comme non remise. Retirer le statut fait tout revenir.',
    jeton: 'Un jeton de reprise peut être appliqué pour permettre une nouvelle remise.'
});

/**
 * #1176 (9 nov. 2026, décision 1 de Grégoire du 8 nov.) — CE QUE LA COPIE NON RECEVABLE DEVIENT DANS LA NOTE, SUR LA COPIE.
 * Quand l'utilisateur marque une copie « Non recevable », la règle de sa pratique apparaît déjà cochée, avec ce qu'elle
 * fera à la note ; il la change pour cette copie-là. Le choix fait sur la copie s'enregistre (`sortCopieNonRecevable`) ;
 * sans geste, rien ne s'écrit : la copie suit la règle de la pratique, lue au calcul (pratique-registre.js).
 * TEXTES VALIDÉS PAR GRÉGOIRE, MOT POUR MOT (9 nov. 2026, 10 h 08 à 10 h 13, en Cowork) : ils ne vivent qu'ici ;
 * sentinelle-textes-copie-non-recevable-valides-9-nov les exige. Une seule variante, la sienne : en standards, au pool
 * (portfolio ou productions retenues), quand le mode de sélection de la pratique est « N meilleures », « lui mettre 0 »
 * dit que ce 0 ne compte que s'il manque des productions (`zeroNMeilleures`) — c'est l'effet mesuré du calcul (rapport,
 * § « Le minimum »). ↻ Décision de Cowork (9 nov. 2026, après le relevé de Grégoire) : la même phrase, mot pour mot,
 * s'affiche aussi en mode hybride, dont la partie au choix (la Sélection) retient les meilleures. Les modes « Tous » et
 * « N plus récentes » gardent le texte commun.
 * Le mot du pool suit la règle du récit (décision Q1 du 28 oct.) : « portfolio » avec des « Artefact », sinon
 * « productions retenues ». Dénotation : aucun choix, la note est un jugement saisi.
 */
const TEXTES_SORT_COPIE_NON_RECEVABLE = Object.freeze({
    titre: 'Dans la note du cours\u00a0:',
    regle: { ecarter: 'l\'écarter', zero: 'lui mettre 0' },
    aide: (regle) => 'Règle de ta pratique\u00a0: ' + regle + '. Ton choix ne vaut que pour cette copie.',
    aideSansPratique: 'Ton choix ne vaut que pour cette copie.',
    sommative: {
        ecarter: 'l\'écarter, comme une copie non remise\u00a0: elle n\'entre pas dans la moyenne',
        zero: 'lui mettre 0\u00a0: elle compte pour 0 dans la moyenne'
    },
    specifications: {
        ecarter: 'l\'écarter, comme un travail non remis',
        zero: 'lui mettre 0\u00a0: elle compte comme un travail non satisfaisant'
    },
    standardsPortfolio: {
        ecarter: 'l\'écarter, comme une copie non remise\u00a0: elle manque au portfolio',
        zero: 'lui mettre 0\u00a0: elle entre au portfolio avec 0',
        zeroNMeilleures: 'lui mettre 0\u00a0: elle entre au portfolio avec 0\u00a0; en «\u00a0N meilleures\u00a0», ce 0 ne compte que s\'il te manque des productions'
    },
    standardsProductions: {
        ecarter: 'l\'écarter, comme une copie non remise\u00a0: elle manque aux productions retenues',
        zero: 'lui mettre 0\u00a0: elle entre aux productions retenues avec 0',
        zeroNMeilleures: 'lui mettre 0\u00a0: elle entre aux productions retenues avec 0\u00a0; en «\u00a0N meilleures\u00a0», ce 0 ne compte que s\'il te manque des productions'
    },
    standardsObligatoire: {
        ecarter: 'l\'écarter, comme une obligatoire non remise\u00a0: elle vaut 0 une fois les notes finales cochées',
        zero: 'lui mettre 0\u00a0: elle compte pour 0 tout de suite'
    },
    standardsTerminale: {
        ecarter: 'l\'écarter, comme une terminale non remise\u00a0: la note reste provisoire, puis la terminale vaut 0 une fois les notes finales cochées',
        zero: 'lui mettre 0\u00a0: la terminale vaut 0 tout de suite'
    },
    generique: {
        ecarter: 'l\'écarter, comme une copie non remise',
        zero: 'lui mettre 0'
    }
});

/** Les deux choix, lus au registre (absent : aucun choix ne s'écrit). */
function _sortsCopie() {
    return window.SORTS_COPIE_NON_RECEVABLE || [];
}

function _estStatutNonRecevable(statut) {
    return statut === 'plagiat' || statut === 'ia';
}

/**
 * Les mots du choix, selon la famille de la pratique active et la place de la production dans la note. Au pool des
 * standards, en « N meilleures » ou en hybride, « lui mettre 0 » prend la variante de Grégoire (9 nov. 2026).
 * @returns {{ecarter:string, zero:string}}
 */
function _textesDuChoixCopie(famille, productionId) {
    const T = TEXTES_SORT_COPIE_NON_RECEVABLE;
    if (famille !== 'standards') return T[famille] || T.generique;   // sommative, specifications ; sinon (aucune pratique) : générique
    const textes = T[_placeEnStandards(productionId)];
    if (textes.zeroNMeilleures && _poolRetientLesMeilleures()) return { ecarter: textes.ecarter, zero: textes.zeroNMeilleures };
    return textes;
}

/**
 * Le pool de la pratique active retient-il les meilleures ? Vrai en « N meilleures » et en hybride (décision de Cowork du
 * 9 nov. 2026 : la Sélection de l'hybride retient les N meilleures). La phrase dit ce que fait la NOTE : elle se lit comme
 * le calcul (`_obtenirConfigPortfolioCalcul`, profil-etudiant-actions.js) — hybride si les catégories sont actives
 * (`_selectionnerArtefactsHybride`) ; sinon `portfolio.methodeSelection`, « meilleurs » par défaut, et « hybride » écrit
 * sans catégories actives se trie comme « meilleurs » (`_selectionnerArtefactsLegacy`). « Tous » et « N plus récentes » :
 * non. L'ancien drapeau `portfolio.hybride` n'est pas lu : le calcul ne le lit plus (wizard-pratique-v2.js) ; seul, avec
 * « Tous », l'écran des réglages dirait « Hybride » pendant que la note fait « Tous » (écart d'avant ce lot).
 * Sans configuration de portfolio : non.
 */
function _poolRetientLesMeilleures() {
    const configuration = (typeof window.obtenirConfigPratiqueActive === 'function') ? window.obtenirConfigPratiqueActive() : null;
    const portfolio = configuration && configuration.portfolio;
    if (!portfolio) return false;
    if (configuration.categories && configuration.categories.actif) return true;
    return ['meilleurs', 'hybride'].includes(portfolio.methodeSelection || 'meilleurs');
}

/** Standards : la place de la production — terminale, obligatoire (hybride), ou pool (portfolio / productions retenues). */
function _placeEnStandards(productionId) {
    const productions = (typeof obtenirDonneesSelonMode === 'function') ? (obtenirDonneesSelonMode('productions') || []) : [];
    const production = productions.find(p => p && p.id === productionId) || {};
    const terminale = window.identifierProductionTerminale(productions);
    if (terminale && production.id === terminale.id) return 'standardsTerminale';
    // Le bloc se lit par le lecteur unique du registre (le rangement de la pratique, sinon la catégorie) : port sur la 1.270.
    const config = window.obtenirConfigPratiqueActive();
    if (config && config.categories && config.categories.actif && window.blocDeLaProduction(config, production) === 'obligatoire') return 'standardsObligatoire';
    return window.poolStdFaitDArtefacts(productions, terminale ? terminale.id : null) ? 'standardsPortfolio' : 'standardsProductions';
}

/**
 * Montre (ou cache) le choix sous le menu « Intégrité académique ». Coché : le choix de la copie s'il y en a un, sinon
 * la règle de la pratique active ; sans pratique, rien n'est coché (aucune règle à montrer).
 * ⚠ LE CHOIX DE LA COPIE VIT SUR L'ÉCRAN (`data-choix-copie` du bloc), comme le statut dans son menu : l'application a
 * deux « évaluation en cours » (le nom nu de config.js et `window.evaluationEnCours`), qui ne sont pas toujours le même
 * objet (#699) — mesuré par la spec copie-non-recevable-choix-1176. Le chargeur d'une copie le pose
 * (`poserChoixCopieEcran`), le geste le change, les trois écritures le lisent (`lireChoixCopieNonRecevableEcran`).
 */
function afficherChoixCopieNonRecevable() {
    const bloc = document.getElementById('divSortNonRecevable');
    if (!bloc) return;
    const statut = (document.getElementById('statutIntegrite') || {}).value || 'recevable';
    const famille = (typeof window.obtenirTypePratiqueActive === 'function') ? window.obtenirTypePratiqueActive() : null;
    if (!_estStatutNonRecevable(statut)) bloc.setAttribute('data-choix-copie', '');   // recevable ou soupçonnée : le choix part
    if (!_estStatutNonRecevable(statut) || famille === 'denotation') {
        bloc.classList.add('u-hide');
        return;
    }
    _remplirChoixCopie(bloc, famille);
}

/** Le chargeur d'une copie pose son choix (ou aucun) AVANT de poser son statut. */
function poserChoixCopieEcran(choix) {
    const bloc = document.getElementById('divSortNonRecevable');
    if (bloc) bloc.setAttribute('data-choix-copie', _sortsCopie().includes(choix) ? choix : '');
}

/** La production de la copie à l'écran (le menu), pour dire la place qu'elle a dans la note. */
function _productionDeLaCopie() {
    const menu = document.getElementById('selectProduction1');
    return (menu && menu.value) || (window.evaluationEnCours && window.evaluationEnCours.productionId) || null;
}

/** Les mots, la coche (le choix de la copie, sinon la règle) et le choix porté par le bloc. */
function _remplirChoixCopie(bloc, famille) {
    const lu = bloc.getAttribute('data-choix-copie');
    const choix = _sortsCopie().includes(lu) ? lu : '';
    const regle = (typeof window.sortCopieNonRecevableDeLaPratiqueActive === 'function') ? window.sortCopieNonRecevableDeLaPratiqueActive() : null;
    const textes = _textesDuChoixCopie(famille, _productionDeLaCopie());
    const T = TEXTES_SORT_COPIE_NON_RECEVABLE;
    document.getElementById('titreSortNonRecevable').textContent = T.titre;
    document.getElementById('libelleSortNonRecevableEcarter').textContent = textes.ecarter;
    document.getElementById('libelleSortNonRecevableZero').textContent = textes.zero;
    document.getElementById('aideSortNonRecevable').textContent = regle ? T.aide(T.regle[regle]) : T.aideSansPratique;
    const coche = choix || regle || '';
    document.getElementById('sortNonRecevableEcarter').checked = (coche === 'ecarter');
    document.getElementById('sortNonRecevableZero').checked = (coche === 'zero');
    bloc.setAttribute('data-choix-copie', choix);
    bloc.classList.remove('u-hide');
}

/** Le geste sur la copie : son choix s'enregistre avec elle (auto-sauvegarde, comme le statut d'intégrité). */
function changerSortCopieNonRecevable(el) {
    if (!el || !_sortsCopie().includes(el.value)) return;
    const bloc = document.getElementById('divSortNonRecevable');
    if (bloc) bloc.setAttribute('data-choix-copie', el.value);
    if (typeof window._debouncerAutoSave === 'function') window._debouncerAutoSave();
}

/**
 * Le choix fait SUR LA COPIE, tel que l'écran le porte : null quand la copie suit la règle de sa pratique, ou quand
 * elle n'est pas non recevable. Lu par les trois écritures (« Enregistrer », la modification, l'auto-sauvegarde).
 * @returns {'ecarter'|'zero'|null}
 */
function lireChoixCopieNonRecevableEcran() {
    const statut = (document.getElementById('statutIntegrite') || {}).value || 'recevable';
    const bloc = document.getElementById('divSortNonRecevable');
    const choix = bloc ? bloc.getAttribute('data-choix-copie') : null;
    return (_estStatutNonRecevable(statut) && _sortsCopie().includes(choix)) ? choix : null;
}

/** Écrit le choix sur une évaluation (ou l'en retire : elle suit alors la règle de sa pratique). */
function poserChoixCopieNonRecevable(evaluation, choix) {
    if (!evaluation) return;
    if (_sortsCopie().includes(choix)) evaluation.sortCopieNonRecevable = choix;
    else delete evaluation.sortCopieNonRecevable;
}

/**
 * Décision de Grégoire (28 oct. 2026, 6 h 46) — SUR LE FORMULAIRE, LA NOTE ET LE NIVEAU D'UNE COPIE NON RECEVABLE CÈDENT
 * LEUR PLACE à son libellé (`libelleCopieNonRecevable`, pratique-registre.js), comme dans la Liste des évaluations.
 * Une classe sur le panneau, comme le statut incomplet : `calculerNote` écrit toujours la note et le niveau, masqués,
 * parce que la sauvegarde relit `niveauProduction1` — y écrire le libellé l'aurait enregistré comme `niveauFinal`.
 * Les cartes des critères se masquent sous la même classe (seconde retouche, verdict de Cowork du 28 oct., 7 h 17) :
 * masquées, pas vidées — l'évaluation de l'enseignant·e, gardée, revient quand le statut part. Rien ne s'écrit dans la copie.
 * @param {string|null} libelle - null : la copie est recevable
 */
function afficherCopieNonRecevable(libelle) {
    const panneau = document.getElementById('travaux-eval-droite');
    if (panneau) panneau.classList.toggle('copie-non-recevable', !!libelle);
    const el = document.getElementById('libelleNonRecevable1');
    if (el) {
        el.textContent = libelle || '';
        el.classList.toggle('u-hide', !libelle);
    }
}

/**
 * Gère le changement de statut d'intégrité académique
 */
function changerStatutIntegrite() {
    const statut = document.getElementById('statutIntegrite').value;
    const divNotes = document.getElementById('divNotesIntegrite');
    const notes = document.getElementById('notesIntegrite');

    // Sauvegarder dans evaluationEnCours
    if (evaluationEnCours) {
        evaluationEnCours.statutIntegrite = statut;
        const masque = typeof champMasqueAnonymisation === 'function' && champMasqueAnonymisation(notes);   // Lot A, R4
        if (!masque) evaluationEnCours.notesIntegrite = notes.value;
    }

    // Afficher le champ de notes seulement si ce n'est pas "recevable"
    if (statut !== 'recevable') {
        divNotes.classList.remove('u-hide');
        // Lot A, R4 : en anonymisation, le champ se montre masqué (texte libre).
        if (typeof estModeAnonymisation === 'function' && estModeAnonymisation()
            && typeof poserChampTexteLibre === 'function') poserChampTexteLibre(notes, '');
    } else {
        divNotes.classList.add('u-hide');
        notes.value = ''; // Vider les notes si on repasse à recevable
        if (evaluationEnCours) {
            delete evaluationEnCours.notesIntegrite;
        }
    }
    afficherChoixCopieNonRecevable();   // #1176 : recevable ou soupçonnée, le choix fait sur la copie part avec le statut

    // Non recevable (plagiat ou IA) : un avis, et rien d'autre ne change dans le formulaire.
    // 28 oct. 2026 — LES CRITÈRES GARDENT L'ÉVALUATION DE L'ENSEIGNANT. Ce que vaut la copie dans la note se lit
    // AU CALCUL, sur le statut (`valeurCopieNonRecevable`, pratique-registre.js) : les menus n'en portent plus la règle.
    // Le bloc qui les passait à « 0 » est retiré : son sélecteur (`select[id^="critere"]`) ne trouvait aucun menu
    // (ils s'appellent `eval_…`, evaluation-chargement.js), et une échelle sans niveau « 0 » n'a pas ce choix.
    const estNonRecevable = (statut === 'plagiat' || statut === 'ia');
    afficherCopieNonRecevable(typeof libelleCopieNonRecevable === 'function'
        ? libelleCopieNonRecevable({ statutIntegrite: statut }) : null);

    if (estNonRecevable) {
        const listeCriteres = document.getElementById('listeCriteresGrille1');

        // L'avis, réécrit à chaque changement : de « Plagiat » à « IA », la phrase du jeton part.
        const messageExistant = document.getElementById('message-non-recevable');
        if (messageExistant) messageExistant.remove();
        if (listeCriteres) {
            const message = document.createElement('div');
            message.id = 'message-non-recevable';
            message.className = 'alerte alerte-info';
            message.style.marginBottom = '15px';
            const titre = document.createElement('strong');
            titre.textContent = AVIS_COPIE_NON_RECEVABLE.titre;
            message.appendChild(titre);
            message.appendChild(document.createElement('br'));
            message.appendChild(document.createTextNode(AVIS_COPIE_NON_RECEVABLE.corps
                + (statut === 'plagiat' ? ' ' + AVIS_COPIE_NON_RECEVABLE.jeton : '')));
            listeCriteres.insertBefore(message, listeCriteres.firstChild);
        }

        // Patch §5.6 — promotion calculerNote vers evaluation-calcul.js (session B 1er sous-module)
        window.calculerNote();
    } else {
        // Retirer le message d'avertissement si présent
        const message = document.getElementById('message-non-recevable');
        if (message) {
            message.remove();
        }

        // Recalculer la note avec les valeurs actuelles
        // Patch §5.6 — promotion calculerNote vers evaluation-calcul.js (session B 1er sous-module)
        window.calculerNote();
    }

    // Lot C de l'enregistrement (D1) — l'intégrité s'enregistre toute seule, comme un niveau.
    // Les chargeurs qui posent ce menu par `change` (#959) sont tus par les gardes de
    // `_debouncerAutoSave` (suspension, compteur #960).
    if (typeof window._debouncerAutoSave === 'function') window._debouncerAutoSave();
}

/**
 * Statut « Incomplet ; travail en cours » (décisions de Grégoire, 25 oct. 2026) — la case de la
 * palette Paramètres. Posée : les critères et la note disparaissent du formulaire, la copie
 * s'enregistre sans note (`_majTravailEnCoursAutoSave`, evaluation-chargement.js) et n'entre
 * jamais dans la note (`evaluationEntreDansLaNote`). Décochée : elle redevient ordinaire.
 */
function changerTravailEnCours() {
    const caseEnCours = document.getElementById('travailEnCours');
    const enCours = !!(caseEnCours && caseEnCours.checked);
    if (evaluationEnCours) {
        if (enCours) evaluationEnCours.travailEnCours = true;
        else delete evaluationEnCours.travailEnCours;
    }
    afficherTravailEnCours(enCours);
    // Comme l'intégrité (lot C) : le statut s'enregistre tout seul ; les chargeurs qui posent
    // la case par `change` sont tus par les gardes de `_debouncerAutoSave`.
    if (typeof window._debouncerAutoSave === 'function') window._debouncerAutoSave();
}

/**
 * L'écran du statut incomplet : la classe du panneau des critères (une classe, pas le contenu de
 * la liste : les rendus des critères la réécrivent) et la pastille de la copie active.
 * Appelée aussi par les chargeurs (evaluation.js) pour une évaluation qui porte déjà le statut.
 * @param {boolean} enCours
 */
function afficherTravailEnCours(enCours) {
    const panneau = document.getElementById('travaux-eval-droite');
    if (panneau) panneau.classList.toggle('travail-en-cours', enCours);
    const message = document.getElementById('messageTravailEnCours');
    if (message) message.classList.toggle('u-hide', !enCours);
    const caseEnCours = document.getElementById('travailEnCours');
    if (caseEnCours && caseEnCours.checked !== enCours) caseEnCours.checked = enCours;
    _poserPastilleTravailEnCours(enCours);
}

/**
 * La pastille de la copie active (barre latérale, barre d'outils) dit « Incomplet » ; décochée, elle
 * reprend l'état réel de la copie — celui que calcule sa sélection (`travauxUI.statutPastilleFichier`,
 * affiché par `travauxUI.afficherPastilleActive`) : une copie annotée redevient « Annoté », une copie
 * dont les niveaux étaient saisis sous la case redevient « Évalué ». Retouche de Cowork, 25 oct. 2026.
 */
function _poserPastilleTravailEnCours(enCours) {
    const ui = window.travauxUI;
    if (!ui || typeof ui.statutPastilleFichier !== 'function' || typeof ui.afficherPastilleActive !== 'function') return;
    const etat = enCours ? { texte: 'Incomplet', classe: 'incomplet' } : _etatReelCopieActiveSansStatut(ui);
    if (!etat) return;
    const badges = [
        document.querySelector('.annot-badge.actif'),
        document.querySelector('#travaux-badge-fichier-actif .annot-badge')
    ];
    badges.forEach(badge => {
        const pill = badge && badge.querySelector('.travaux-badge-pill');
        if (!pill) return;
        if (!enCours && !pill.classList.contains('incomplet') && pill.dataset.origClasse !== 'incomplet') return;
        // À la sélection d'une autre copie, la pastille reprend cet état (travaux-ui.js).
        if (pill.dataset.origTexte !== undefined) { pill.dataset.origTexte = etat.texte; pill.dataset.origClasse = etat.classe; }
        ui.afficherPastilleActive(pill, etat.classe);
    });
}

/**
 * L'état de la copie ouverte une fois la case décochée : son évaluation en base, sans le statut (l'auto-save
 * l'écrira ainsi 1,5 s plus tard). Les niveaux saisis sous la case sont restés en base : ils comptent.
 */
function _etatReelCopieActiveSansStatut(ui) {
    const fichier = (typeof travauxVisionneuse !== 'undefined' && travauxVisionneuse.getFichierActuel)
        ? travauxVisionneuse.getFichierActuel() : null;
    if (!fichier) return null;
    const evaluation = (typeof travauxResolution !== 'undefined' && travauxResolution.trouverEvaluationPourFichier)
        ? travauxResolution.trouverEvaluationPourFichier(fichier) : null;
    const sansStatut = evaluation ? Object.assign({}, evaluation) : null;
    if (sansStatut) delete sansStatut.travailEnCours;
    return ui.statutPastilleFichier(fichier, sansStatut);
}

/**
 * La porte du verrouillage refuse une copie « Incomplet ; travail en cours » : elle n'a pas de note
 * à figer. Rend vrai quand elle refuse (et le dit).
 */
function refuserVerrouTravailEnCours() {
    if (!_lireTravailEnCoursCoche()) return false;
    notifications.warning('Copie incomplète',
        'Une copie « Incomplet ; travail en cours » ne se verrouille pas : décoche la case pour évaluer la copie terminée.');
    return true;
}

function _lireTravailEnCoursCoche() {
    const caseEnCours = document.getElementById('travailEnCours');
    return !!(caseEnCours && caseEnCours.checked);
}

// Fonction gererDelaiAccorde() supprimée - remplacée par appliquerJetonDelaiDepuisSidebar()

/**
 * Affiche les badges des jetons appliqués sur l'évaluation courante
 */
function afficherBadgesJetons() {
    const section = document.getElementById('gestionJetonsEvaluation');
    const conteneur = document.getElementById('infoJetonsAppliques');

    if (!section || !conteneur || !window.evaluationEnCours?.idModification) {
        if (section) section.classList.add('u-hide');
        return;
    }

    // CORRECTION: Utiliser obtenirDonneesSelonMode au lieu de localStorage direct
    const evaluations = obtenirDonneesSelonMode('evaluationsSauvegardees');
    const evaluation = evaluations.find(e => e.id === window.evaluationEnCours.idModification);

    if (evaluation) {
    }

    if (!evaluation) {
        section.classList.add('u-hide');
        return;
    }

    let badges = [];

    // Badge pour jeton de reprise (violet)
    // CORRECTION: Vérifier aussi si l'ID commence par EVAL_REPRISE_ (même logique que le tableau)
    const estNouvelleReprise = evaluation.jetonRepriseApplique || evaluation.repriseDeId || evaluation.id.startsWith('EVAL_REPRISE_');
    if (estNouvelleReprise) {
        badges.push(`
            <span class="statut-badge" style="background: var(--violet-jeton, #9c27b0); color: white; padding: 4px 10px; border-radius: 4px; font-size: 0.85rem; display: inline-flex; align-items: center; gap: 8px;">
                <span>⭐ Reprise</span>
                <button class="btn-jeton-retirer" data-action="retirerJetonDepuisSidebar" data-param="${evaluation.id}" data-param2="reprise"
                        title="Retirer le jeton de reprise"><img src="icons/luciole/supprimer.svg" alt="" class="btn-delete-icon"></button>
            </span>
        `);
    }

    // Badge pour jeton de délai (orange)
    const aDejaJetonDelai = evaluation.jetonDelaiApplique || evaluation.delaiAccorde;
    if (aDejaJetonDelai) {
        badges.push(`
            <span class="statut-badge" style="background: var(--orange-accent); color: white; padding: 4px 10px; border-radius: 4px; font-size: 0.85rem; display: inline-flex; align-items: center; gap: 8px;">
                <span>⭐ Délai</span>
                <button class="btn-jeton-retirer" data-action="retirerJetonDepuisSidebar" data-param="${evaluation.id}" data-param2="delai"
                        title="Retirer le jeton de délai"><img src="icons/luciole/supprimer.svg" alt="" class="btn-delete-icon"></button>
            </span>
        `);
    }

    // Afficher ou masquer la section selon qu'il y a des badges
    if (badges.length > 0) {
        conteneur.innerHTML = badges.join('');
        section.classList.remove('u-hide');
    } else {
        section.classList.add('u-hide');
    }
}

/**
 * Affiche ou masque la section de gestion des jetons
 * @param {boolean} afficher - true pour afficher, false pour masquer
 */
function afficherGestionJetons(afficher) {
    const sectionBadges = document.getElementById('gestionJetonsEvaluation');
    const sectionOptions = document.getElementById('optionsJetons');

    if (afficher) {
        // Masquer la section des badges inline (on utilise les checkboxes)
        if (sectionBadges) sectionBadges.classList.add('u-hide');

        // Peupler dynamiquement les jetons selon la config
        peuplementOptJetons();

        // Afficher la section
        if (sectionOptions) sectionOptions.classList.remove('u-hide');
    } else {
        // MODE MASQUÉ : Tout masquer
        if (sectionBadges) sectionBadges.classList.add('u-hide');
        if (sectionOptions) sectionOptions.classList.add('u-hide');
    }
}

/**
 * Peuple dynamiquement le conteneur de jetons dans le formulaire d'évaluation.
 * Source unique de vérité : obtenirTousTypesJetons() (basé sur la pratique de notation).
 * Utilisé en mode standalone ET en mode visionneuse (plus de doublon).
 */
function _collecterJetonsUtilisesParType(da) {
    var jetonsParType = { delai: [], reprise: [], repriseCiblee: [] };
    if (!da) return { jetonsParType, totalUtilises: 0, totalMax: 0 };
    var toutesEvals = obtenirDonneesSelonMode('evaluationsSauvegardees');
    var productions = typeof obtenirDonneesSelonMode === 'function'
        ? obtenirDonneesSelonMode('productions') || [] : [];
    toutesEvals.filter(function(e) {
        return e.etudiantDA === da && !e.remplaceeParId;
    }).forEach(function(e) {
        var prod = productions.find(function(p) { return p.id === e.productionId; });
        var nomProd = prod ? (prod.titre || prod.nom || e.productionId) : e.productionId;
        if (e.jetonDelaiApplique) jetonsParType.delai.push(echapperHtml(nomProd));
        if (e.jetonRepriseApplique || e.repriseDeId) jetonsParType.reprise.push(echapperHtml(nomProd));
        if (e.jetonRepriseCibleeApplique) jetonsParType.repriseCiblee.push(echapperHtml(nomProd));
    });
    var totalUtilises = jetonsParType.delai.length + jetonsParType.reprise.length + jetonsParType.repriseCiblee.length;
    // #328 L2-c : nombreParEleve dérive de la pratique active (plus du miroir configPAN.jetons) ;
    // repli historique configurationJetons (config v2, non-miroir) puis défaut.
    var configJetons = (typeof obtenirConfigJetons === 'function') ? obtenirConfigJetons() : null;
    var modalites = db.getSync(cle('modalitesEvaluation'), null) || {};
    var totalMax = (configJetons && configJetons.nombreParEleve)
        || (modalites.configurationJetons && modalites.configurationJetons.nombreParEleve)
        || 2;
    return { jetonsParType, totalUtilises, totalMax };
}

function _construireMapPredefinis(evalCourante) {
    return {
        'delai': {
            checkboxId: 'checkboxJetonDelai',
            handler: 'gererChangementCheckboxJetonDelai',
            wrapperClass: 'badge-jeton-delai-wrapper',
            tooltip: 'eval-jeton-delai',
            estCoche: function() {
                return evalCourante ? !!(evalCourante.jetonDelaiApplique || evalCourante.delaiAccorde) : false;
            }
        },
        'reprise': {
            checkboxId: 'checkboxJetonReprise',
            handler: 'gererChangementCheckboxJetonReprise',
            wrapperClass: 'badge-jeton-reprise-wrapper',
            tooltip: 'eval-jeton-reprise',
            estCoche: function() {
                return evalCourante ? !!(evalCourante.jetonRepriseApplique || evalCourante.repriseDeId || (evalCourante.id && evalCourante.id.startsWith('EVAL_REPRISE_'))) : false;
            }
        },
        // #563 (29 août 2026, option C de Grégoire) — la case « Reprise ciblée »
        // est RETIRÉE. Décocher ne retirait rien (le retrait n'existe pas : défaire
        // une reprise ciblée = supprimer l'évaluation qu'elle a créée), et cette
        // case était le SEUL chemin qui appliquait ce jeton. « Retirons la case et
        // voyons à l'usage ce qu'en feront les utilisateurs. » Les reprises ciblées
        // déjà faites restent visibles là où elles s'affichent (liste, bilan).
    };
}

function _renderHtmlJetonPredefini(type, mp, artefacts, tokenImg) {
    var coche = mp.estCoche() ? ' checked' : '';
    var ligne =
        '<div>' +
            '<div class="u-flex-gap-8 u-align-center">' +
                '<input type="checkbox" id="' + mp.checkboxId + '" data-on-change="' + mp.handler + '"' + coche + '>' +
                '<span class="' + mp.wrapperClass + '">' +
                    // #240 : cliquer le mot du jeton active le tampon texte (apposé sur le
                    // travail annoté, il coche cette checkbox). role/tabindex = activable au clavier.
                    '<span class="badge-jeton-titre badge-jeton-titre--tampon" data-tooltip="' + mp.tooltip + '" data-action="travauxOutils.activerTamponJeton" data-param="' + type.id + '" role="button" tabindex="0" title="Cliquer pour apposer le tampon « ' + echapperHtml(type.nom) + ' » sur le travail">' + echapperHtml(type.nom.replace(/^Jeton de /i, '').replace(/^./, function(c) { return c.toUpperCase(); })) + '</span>' +
                '</span>' +
                tokenImg +
            '</div>';
    if (artefacts.length > 0) {
        ligne += '<div class="eval-aide" style="margin-left: 26px;">';
        artefacts.forEach(function(nom) { ligne += '<div>• ' + nom + '</div>'; });
        ligne += '</div>';
    }
    return ligne + '</div>';
}

function _renderHtmlJetonPerso(type, tokenImg) {
    return '<div style="display: flex; align-items: flex-start; gap: 10px;">' +
                '<input type="checkbox" id="checkboxJetonPerso_' + type.id + '" class="u-mt-6">' +
                '<div class="u-flex-1">' +
                    '<span class="badge-jeton-personnalise-wrapper">' +
                        '<span class="badge-jeton-titre">' + echapperHtml(type.nom) + '</span>' +
                    '</span>' +
                    (type.description ? '<p class="text-085-muted-m5-0-0-0 u-texte-075">' + echapperHtml(type.description) + '</p>' : '') +
                '</div>' +
                tokenImg +
            '</div>';
}

function peuplementOptJetons() {
    var conteneur = document.getElementById('optionsJetonsContenu');
    if (!conteneur) return;

    var config = typeof obtenirConfigJetons === 'function' ? obtenirConfigJetons() : null;
    if (!config || !config.actif) {
        conteneur.innerHTML = '<p class="eval-vide">Système de jetons désactivé</p>';
        return;
    }

    var types = typeof obtenirTousTypesJetons === 'function' ? obtenirTousTypesJetons() : [];
    if (types.length === 0) {
        conteneur.innerHTML = '<p class="eval-vide">Aucun type de jeton configuré</p>';
        return;
    }

    var evalId = window.evaluationEnCours ? window.evaluationEnCours.idModification : null;
    var evaluations = typeof obtenirDonneesSelonMode === 'function'
        ? obtenirDonneesSelonMode('evaluationsSauvegardees') || [] : [];
    var evalCourante = evalId ? evaluations.find(function(e) { return e.id === evalId; }) : null;
    var da = window.evaluationEnCours ? window.evaluationEnCours.etudiantDA : null;
    var statut = (da && typeof obtenirStatutJetonsEtudiant === 'function')
        ? obtenirStatutJetonsEtudiant(da) : {};

    var { jetonsParType, totalUtilises, totalMax } = _collecterJetonsUtilisesParType(da);
    var mapPredefinis = _construireMapPredefinis(evalCourante);

    var htmlJetons = [];
    var htmlPerso = [];
    for (var i = 0; i < types.length; i++) {
        var type = types[i];
        var s = statut[type.id] || { utilises: 0, total: type.nombreTotal || 0 };
        var tokenIdx = Math.min(s.utilises, 2);
        // Jetons séparés (7 déc. 2026) : une reprise sans maximum (total Infinity) se dit sans « / N ».
        var surTotal = Number.isFinite(s.total) ? '/' + s.total : '';
        var tokenImg = '<img src="icons/outils-token' + tokenIdx + '-100.png" alt="' + s.utilises + surTotal + '" class="jeton-icone" title="' + s.utilises + (surTotal ? ' / ' + s.total : '') + ' utilisés">';
        var artefacts = jetonsParType[type.id] || [];

        if (type.predefini && mapPredefinis[type.id]) {
            htmlJetons.push(_renderHtmlJetonPredefini(type, mapPredefinis[type.id], artefacts, tokenImg));
        } else if (!type.predefini) {
            htmlPerso.push(_renderHtmlJetonPerso(type, tokenImg));
        }
    }

    var html = '<div style="display: flex; flex-direction: column; gap: 8px;">' + htmlJetons.join('') + '</div>';
    if (htmlPerso.length > 0) {
        html += '<div class="u-flex-gap-10 u-flex-col" style="margin-top: 10px;">' + htmlPerso.join('') + '</div>';
    }
    html += '<div class="eval-aide" style="margin-top: 6px; padding-top: 4px; border-top: 1px solid var(--bordure-claire); text-align: right;">' +
        'Total utilisés : <strong>' + totalUtilises + ' / ' + totalMax + '</strong></div>';

    conteneur.innerHTML = html;
}

/**
 * Gère le changement de la checkbox jeton de délai
 * Applique ou retire le jeton selon l'état de la checkbox
 */
function gererChangementCheckboxJetonDelai() {
    const checkbox = document.getElementById('checkboxJetonDelai');
    const evaluationId = window.evaluationEnCours?.idModification;

    if (!evaluationId) {
        // Nouvelle évaluation : on laisse la checkbox cochée
        // Le jeton sera appliqué lors de la sauvegarde
        if (checkbox.checked) {
        }
        return;
    }

    // Évaluation existante : appliquer ou retirer immédiatement
    if (checkbox.checked) {
        // Appliquer le jeton
        const succes = appliquerJetonDelai(evaluationId);
        if (!succes) {
            // Si l'application a échoué, décocher la checkbox
            checkbox.checked = false;
        }
    } else {
        // Retirer le jeton
        retirerJetonDelai(evaluationId);
    }
}

/**
 * Gère le changement de la checkbox jeton de reprise
 * Applique ou retire le jeton selon l'état de la checkbox
 */
async function gererChangementCheckboxJetonReprise() {
    const checkbox = document.getElementById('checkboxJetonReprise');
    const evaluationId = window.evaluationEnCours?.idModification;

    if (!evaluationId) {
        console.warn('⚠️ Jeton de reprise : Impossible d\'appliquer sur une nouvelle évaluation (pas encore sauvegardée)');
        checkbox.checked = false;
        notifications.erreur('Erreur', 'Choisis d\'abord un niveau : l\'évaluation n\'existe pas encore.');   // lot C — elle s'enregistre toute seule
        return;
    }

    if (checkbox.checked) {
        // Pour le jeton de reprise, demander confirmation car cela crée une nouvelle évaluation
        const confirmer = confirm(
            'Appliquer un jeton de reprise créera une nouvelle évaluation qui remplacera celle-ci.\n\n' +
            'Veux-tu continuer ?'
        );

        if (confirmer) {
            const nouvelleEval = await appliquerJetonReprise(evaluationId);   // #1007 (2a-2) : async
            if (nouvelleEval) {
                // Charger la nouvelle évaluation dans le formulaire
                setTimeout(() => {
                    if (typeof modifierEvaluation === 'function') {
                        modifierEvaluation(nouvelleEval.id);
                    }
                }, 500);
            } else {
                // Si l'application a échoué, décocher la checkbox
                checkbox.checked = false;
            }
        } else {
            // L'utilisateur a annulé, décocher la checkbox
            checkbox.checked = false;
        }
    } else {
        // Retirer le jeton — si l'utilisateur annule le confirm, rien n'a
        // changé : la checkbox doit refléter l'état réel (jeton en place).
        const retire = await retirerJetonReprise(evaluationId);   // #1007 (2a-2) : async
        if (!retire) {
            checkbox.checked = true;
        }
    }
}

/**
 * Retire un jeton depuis la barre latérale (pendant l'édition)
 *
 * #563 : le JSDoc annonçait trois types, le code n'en a jamais géré que deux —
 * 'reprise-ciblee' tombait dans le vide, sans `else` ni message. Documenté tel
 * qu'il EST, avec le manque nommé plutôt que suggéré.
 *
 * @param {string} evaluationId - ID de l'évaluation
 * @param {string} typeJeton - 'reprise' ou 'delai'. 'reprise-ciblee' n'est PAS
 *   pris en charge : `retirerJetonRepriseCiblee` n'existe pas, et défaire une
 *   reprise ciblée suppose de supprimer l'évaluation qu'elle a créée. Depuis #563
 *   (29 août 2026), la case qui APPLIQUAIT ce jeton est retirée : une reprise
 *   ciblée ne peut plus naître, seules les anciennes subsistent.
 */
async function retirerJetonDepuisSidebar(evaluationId, typeJeton) {

    if (typeJeton === 'reprise') {
        // Utiliser le module evaluation-jetons.js pour retirer le jeton de reprise
        if (typeof retirerJetonReprise === 'function') {
            await retirerJetonReprise(evaluationId);
        } else {
            console.error('❌ Fonction retirerJetonReprise non disponible');
            notifications.erreur('Erreur', 'Module jetons non disponible');
        }
    } else if (typeJeton === 'delai') {
        // Utiliser le module evaluation-jetons.js pour retirer le jeton de délai
        if (typeof retirerJetonDelai === 'function') {
            const succes = retirerJetonDelai(evaluationId);
            if (succes) {
                // Réafficher le bouton pour permettre de réappliquer le jeton
                const bouton = document.getElementById('boutonJetonDelai');
                if (bouton) bouton.classList.remove('u-hide');
            }
        } else {
            console.error('❌ Fonction retirerJetonDelai non disponible');
            notifications.erreur('Erreur', 'Module jetons non disponible');
        }
    } else {
        // #563 — 'reprise-ciblee' arrivait ici et repartait sans rien faire ni
        // rien dire. Le type n'est pas pris en charge : autant que l'appelant et
        // l'utilisateur l'apprennent, plutôt qu'un silence qui passe pour un succès.
        console.warn('[Jetons] Retrait non pris en charge pour le type : ' + typeJeton);
        notifications.info('Retrait non disponible', 'Ce type de jeton ne peut pas être retiré ici.');
    }
}

/**
 * #1007, lot 2b (3 oct. 2026) — UNE LIGNE D'ÉDITEUR PORTE-T-ELLE DES NOTES ? Lecture
 * seule, au moment du geste. Vrai si au moins une évaluation du trimestre actif l'emploie :
 * - `{ grilleId, critere }` : une évaluation de cette grille a une entrée pour ce critère
 *   (par `critereId` ; un critère sans identifiant, #674, par `critereNom` parmi les entrées
 *   sans identifiant) ;
 * - `{ grilleId, critere, sousCritereCode }` : une évaluation de cette grille a ce code
 *   dans les catégories saisies du critère (`donneesAlgorithmiques[critereId].codes`) ;
 * - `{ echelleId, niveauCode }` : une évaluation de cette échelle porte ce code de niveau
 *   (`niveauSelectionne` d'un critère, ou `niveauFinal`).
 * - `{ typeTravail }` (#1015) : une évaluation porte sur une production de ce type de travail
 *   (appariement du moteur des spécifications, `productionEstDuType` : id ou nom). Une
 *   évaluation ne cite ni type ni forfait ; c'est par sa production qu'elle les emploie.
 * Les évaluations sont lues sous `cle()`, comme les grilles et les échelles que les éditeurs
 * écrivent : même trimestre par construction. Brouillons compris : ils portent des notes
 * en devenir. (Les cibles de dénotation ont leur propre lecture : `EditeurCibles`.)
 * @returns {boolean}
 */
function ligneEmployeeParUneEvaluation(ligne) {
    if (!ligne) return false;
    const evaluations = db.getSync(cle('evaluationsSauvegardees'), []) || [];
    if (ligne.typeTravail) {
        if (typeof window.productionEstDuType !== 'function') return false;
        const productions = db.getSync(cle('productions'), []) || [];
        const idsDuType = new Set(productions
            .filter(p => p && window.productionEstDuType(p, ligne.typeTravail)).map(p => p.id));
        return evaluations.some(ev => ev && idsDuType.has(ev.productionId));
    }
    if (ligne.echelleId) {
        const code = ligne.niveauCode;
        if (code === undefined || code === null || String(code).trim() === '') return false;
        return evaluations.some(ev => ev && ev.echelleId === ligne.echelleId && (
            ev.niveauFinal === code
            || (Array.isArray(ev.criteres) && ev.criteres.some(c => c && c.niveauSelectionne === code))));
    }
    const critere = ligne.critere;
    if (!ligne.grilleId || !critere) return false;
    const deLaGrille = evaluations.filter(ev => ev && ev.grilleId === ligne.grilleId);
    if (ligne.sousCritereCode !== undefined) {
        const code = ligne.sousCritereCode;
        if (!critere.id || code === null || String(code).trim() === '') return false;
        return deLaGrille.some(ev => {
            const algo = ev.donneesAlgorithmiques && ev.donneesAlgorithmiques[critere.id];
            return !!(algo && Array.isArray(algo.codes) && algo.codes.includes(code));
        });
    }
    return deLaGrille.some(ev => Array.isArray(ev.criteres) && ev.criteres.some(c => c && (critere.id
        ? c.critereId === critere.id
        : !c.critereId && c.critereNom === critere.nom)));
}

// =====================================================================
// Exports window.X (13) — voir en-tête pour détails
// =====================================================================

// Préservés depuis bloc principal evaluation.js :
window.sauvegarderEvaluation = sauvegarderEvaluation;
window.mettreAJourPillStatut = mettreAJourPillStatut;
window.changerStatutRemise = changerStatutRemise;
window.changerStatutIntegrite = changerStatutIntegrite;
// Statut « Incomplet ; travail en cours » (25 oct. 2026)
window.changerTravailEnCours = changerTravailEnCours;
window.afficherTravailEnCours = afficherTravailEnCours;
window.afficherCopieNonRecevable = afficherCopieNonRecevable;   // 28 oct. 2026
// #1176 (9 nov. 2026) — le sort de la copie non recevable, choisi sur la copie
window.afficherChoixCopieNonRecevable = afficherChoixCopieNonRecevable;
window.poserChoixCopieEcran = poserChoixCopieEcran;
window.changerSortCopieNonRecevable = changerSortCopieNonRecevable;
window.lireChoixCopieNonRecevableEcran = lireChoixCopieNonRecevableEcran;
window.poserChoixCopieNonRecevable = poserChoixCopieNonRecevable;
window.refuserVerrouTravailEnCours = refuserVerrouTravailEnCours;
window.peuplementOptJetons = peuplementOptJetons;
window.gererChangementCheckboxJetonDelai = gererChangementCheckboxJetonDelai;
window.gererChangementCheckboxJetonReprise = gererChangementCheckboxJetonReprise;
window.retirerJetonDepuisSidebar = retirerJetonDepuisSidebar;

// Promotions §5.6 nouvelles (session B 3e sous-module) :
window.majBadgesApresEvaluation = majBadgesApresEvaluation;
window.afficherBadgesJetons = afficherBadgesJetons;
window.afficherGestionJetons = afficherGestionJetons;

// #1007, lot 2b : lue par les éditeurs de grilles et d'échelles avant de retirer une ligne.
window.ligneEmployeeParUneEvaluation = ligneEmployeeParUneEvaluation;

})();
