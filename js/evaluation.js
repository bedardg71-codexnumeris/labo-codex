/* ===============================
   MODULE EVALUATION: ÉVALUATIONS ET RÉTROACTIONS
   Index: 50 10-10-2025a → Modularisation
   Version: 2025122905 (29 déc 2025 - Fix anonymisation)

   ⚠️ AVERTISSEMENT ⚠️
   Ce module gère l'évaluation des productions étudiantes
   et la génération automatique de rétroactions.
   
   Contenu de ce module:
   - Sélection étudiant/production/grille/échelle/cartouche
   - Évaluation par critères avec niveaux
   - Génération automatique de rétroaction
   - Calcul de la note finale
   - Sauvegarde des évaluations
   - Navigation vers la liste des évaluations
   =============================== */

// PATTERN LECTURE ÉVALUATIONS :
// - obtenirDonneesSelonMode() → lectures read-only (affichage, stats) — filtré par coursId
// - db.getSync(cle()) → lectures read-modify-write (modification, suppression) — toutes les évals
// - sauvegarderDonneesSelonMode() → toutes les écritures

(function() {
'use strict';

/* ===============================
   DÉPENDANCES DE CE MODULE
   
   Modules requis (doivent être chargés AVANT):
   - 01-config.js : Variables globales, evaluationEnCours
   - 02-navigation.js : Pour navigation vers liste
   
   Fonctions utilisées:
   - echapperHtml() (depuis 01-config.js)
   - afficherSousSection() (depuis 02-navigation.js)
   
   Éléments HTML requis:
   - #selectGroupeEval : Select pour filtrer par groupe
   - #selectEtudiantEval : Select pour choisir l'étudiant
   - #selectProduction1 : Select pour choisir la production
   - #selectGrille1 : Select pour choisir la grille
   - #selectEchelle1 : Select pour choisir l'échelle
   - #selectCartoucheEval : Select pour choisir la cartouche
   - #remiseProduction1 : Select pour le statut de remise
   - #listeCriteresGrille1 : Conteneur des critères
   - #noteProduction1 : Affichage de la note
   - #niveauProduction1 : Affichage du niveau
   - #retroactionFinale1 : Textarea de la rétroaction
   - #afficherDescription1, #afficherObjectif1, etc. : Checkboxes options
   
   LocalStorage utilisé:
   - 'groupeEtudiants' : Array des étudiants
   - 'productions' : Array des productions (nom historique)
   - 'grillesTemplates' : Array des grilles de critères
   - 'niveauxEchelle' : Array des niveaux de performance
   - 'cartouches_{grilleId}' : Array des cartouches par grille
   - 'evaluationsSauvegardees' : Array des évaluations complètes
   =============================== */

/**
 * Change l'échelle d'évaluation
 */
function changerEchelleEvaluation(num) {
    const selectEchelle = document.getElementById('selectEchelle1');
    const echelleId = selectEchelle.value;
    // #941 lot S1 — un choix fait au menu n'est plus celui de l'application (`_retirerEchelleDOffice`).
    delete selectEchelle.dataset.choixAuto;

    if (evaluationEnCours) {
        evaluationEnCours.echelleId = echelleId;
        // Troisième parcours (9 nov. 2026, mesuré sous Chromium) : une grille à niveaux, une production qui ne nomme pas
        // d'échelle, deux échelles au trimestre → l'écran dit « Choisis maintenant une échelle de performance : sans
        // elle, les critères ne peuvent pas apparaître ». Choisie, elle ne les faisait pas paraître : seul le choix de la
        // grille les dessine (`chargerGrilleSelectionnee`). Les critères qui l'attendaient sont dessinés ici.
        // Relecture neuve du 9 nov. : seulement quand les critères attendent l'ÉCHELLE (le texte d'attente posé, une copie
        // reçue) ; une copie « Non reçu » n'a pas de critères pour une autre raison. La cartouche choisie est gardée :
        // `chargerGrilleSelectionnee` refait son menu.
        const grilleChoisie = document.getElementById('selectGrille1')?.value;
        const criteresEnAttente = !document.querySelector('#listeCriteresGrille1 [id^="eval_"]')
            && !!document.querySelector('#listeCriteresGrille1 .eval-texte-placeholder')
            && document.getElementById('remiseProduction1')?.value !== 'non-recu';
        if (echelleId && grilleChoisie && criteresEnAttente && typeof window.chargerGrilleSelectionnee === 'function') {
            const selectCartouche = document.getElementById('selectCartoucheEval');
            const cartouche = selectCartouche ? selectCartouche.value : '';
            window.chargerGrilleSelectionnee();
            if (cartouche && selectCartouche && Array.from(selectCartouche.options).some(o => o.value === cartouche)) {
                selectCartouche.value = cartouche;
                if (typeof window.cartoucheSelectionnee === 'function') window.cartoucheSelectionnee();
            }
            return;
        }
        // Recalculer la note et regénérer la rétroaction avec la nouvelle échelle
        // Patch §5.6 — promotion calculerNote vers evaluation-calcul.js (session B étape 3 refactor 2026-05-18)
        window.calculerNote();
        // Patch §5.6 — promotion genererRetroaction vers evaluation-retroaction.js (session B étape 3 refactor 2026-05-18)
        window.genererRetroaction(1);
    }
}

/**
 * Coche toutes les options par défaut
 */
function cocherOptionsParDefaut() {
    const options = ['Description', 'Objectif', 'Tache', 'Adresse', 'Contexte'];
    options.forEach(option => {
        const checkbox = document.getElementById(`afficher${option}1`);
        if (checkbox) {
            checkbox.checked = true;
        }
    });

    // Initialiser affichageNote depuis la pratique active du groupe-cours
    try {
        // Lot N1b (21 sept. 2026) : l'entrée de bibliothèque que rend LA désignation (id brut, puis
        // normalisé — un ancien pointeur « pan-standards » y mène), jamais « la première du même type ».
        var pratiqueActive = (typeof designerPratiqueActive === 'function') ? designerPratiqueActive().donnees : null;
        if (typeof affichageNoteDeLaPratique === 'function' && affichageNoteDeLaPratique(pratiqueActive) === 'lettre') {   // #1346
            document.getElementById('affichageNoteLettre1').checked = true;
        } else {
            document.getElementById('affichageNoteComplet1').checked = true;
        }
    } catch(e) {
        const radioComplet = document.getElementById('affichageNoteComplet1');
        if (radioComplet) radioComplet.checked = true;
    }
    if (typeof window.mettreAJourResumeOptionsRetroaction === 'function') window.mettreAJourResumeOptionsRetroaction();
}

/**
 * Prépare une nouvelle évaluation (réinitialise le formulaire ET les sélections mémorisées)
 */
function nouvelleEvaluation() {
    // Réinitialiser tous les selects
    document.getElementById('selectGroupeEval').value = '';
    document.getElementById('selectEtudiantEval').value = '';
    document.getElementById('selectProduction1').value = '';
    document.getElementById('selectGrille1').value = '';
    document.getElementById('selectEchelle1').value = '';
    document.getElementById('selectCartoucheEval').value = '';
    document.getElementById('remiseProduction1').value = 'non-recu';
    window.mettreAJourPillStatut('non-recu');
    if (typeof window.afficherTravailEnCours === 'function') window.afficherTravailEnCours(false);   // statut incomplet (25 oct. 2026)
    window.ecrireAttenteCriteres(window.MESSAGE_ATTENTE_CRITERES);
    document.getElementById('retroactionFinale1').value = '';
    if (typeof window.poserRetroactionReecrite === 'function') window.poserRetroactionReecrite(false);   // #961
    if (typeof window.poserMotPourEtudiant === 'function') window.poserMotPourEtudiant(null);   // un mot pour ton étudiant·e : à personne
    document.getElementById('noteProduction1').textContent = '0.0';
    document.getElementById('niveauProduction1').textContent = '--';
    if (typeof window.ecrireLigneNoteRemise === 'function') window.ecrireLigneNoteRemise('');   // #1173

    // Masquer les badges de jetons et boutons de jetons
    const section = document.getElementById('gestionJetonsEvaluation');
    const boutonDelai = document.getElementById('boutonJetonDelai');
    const boutonReprise = document.getElementById('boutonJetonReprise');
    if (section) section.classList.add('u-hide');
    if (boutonDelai) boutonDelai.classList.add('u-hide');
    if (boutonReprise) boutonReprise.classList.add('u-hide');

    cocherOptionsParDefaut();

    // Annuler tout auto-save en attente (race condition) — Patch §5.6 fix #109 (étape 4)
    window._annulerAutoSaveEnAttente();   // #1145 — l'instantané part avec le minuteur

    // 🔄 Réinitialiser evaluationEnCours à un objet vide (pas null) pour permettre l'affichage des jetons
    window.evaluationEnCours = {
        criteres: {}
    };
    filtrerEtudiantsParGroupe();

    // 🔄 Effacer les sélections mémorisées du mode évaluation en série
    db.removeSync('dernieresSelectionsEvaluation');

    // Masquer l'indicateur de modification
    const indicateurModif = document.getElementById('indicateurModeModification');
    if (indicateurModif) indicateurModif.classList.add('u-hide');

    // Masquer le bouton de verrouillage et réactiver le formulaire
    afficherOuMasquerBoutonVerrouillage(false);
    desactiverFormulaireEvaluation(false);

    // Afficher les options de jetons pour nouvelle évaluation
    window.afficherGestionJetons(true);

    // Masquer le bouton Éditer (sera réaffiché au prochain chargement d'évaluation)
    var btnEditer = document.getElementById('btnEditerFichierEval');
    if (btnEditer) btnEditer.classList.add('u-hide');

    notifications.succes('Paramètres réinitialisés - Prêt pour une nouvelle série d\'évaluations');
}

/**
 * Réinitialise uniquement le formulaire (critères, notes) sans effacer les sélections
 */
/**
 * La confirmation de « Effacer la saisie » (1.276, lot B), sur le patron de « Effacer la page » : le bouton est monté
 * dans la deuxième barre, à portée du doigt. Mots PROPOSÉS (D8), à valider par Grégoire.
 * @returns {Promise<boolean>} true sur « Effacer » ; true aussi sans la fenêtre de l'application
 */
async function _confirmerEffacerSaisie() {
    if (typeof uiDialogues === 'undefined') return true;
    return (await uiDialogues.confirmerAction({
        titre: 'Effacer la saisie de cette évaluation ?',
        message: 'Les niveaux, la note, la rétroaction, le mot pour ton étudiant·e et les jetons cochés seront vidés. La grille, l\'échelle et la cartouche restent choisies.',
        texteAnnuler: 'Annuler',
        texteConfirmer: 'Effacer',
        variante: 'danger'
    })) === true;
}

async function reinitialiserFormulaire() {
    if (!(await _confirmerEffacerSaisie())) return;
    // Réinitialiser uniquement les éléments du formulaire de notation
    window.ecrireAttenteCriteres(window.MESSAGE_ATTENTE_CRITERES);
    document.getElementById('retroactionFinale1').value = '';
    if (typeof window.poserRetroactionReecrite === 'function') window.poserRetroactionReecrite(false);   // #961
    // Un mot pour ton étudiant·e — vidé, comme la rétroaction, et toujours à la copie ouverte.
    if (typeof window.poserMotPourEtudiant === 'function') {
        window.poserMotPourEtudiant(null, (typeof window.etatVivantEvaluationEnCours === 'function')
            ? window.etatVivantEvaluationEnCours() : window.evaluationEnCours);
    }
    document.getElementById('noteProduction1').textContent = '0.0';
    document.getElementById('niveauProduction1').textContent = '--';
    if (typeof window.ecrireLigneNoteRemise === 'function') window.ecrireLigneNoteRemise('');   // #1173

    // Réinitialiser les checkboxes jetons
    const checkboxDelai = document.getElementById('checkboxJetonDelai');
    const checkboxReprise = document.getElementById('checkboxJetonReprise');
    if (checkboxDelai) checkboxDelai.checked = false;
    if (checkboxReprise) checkboxReprise.checked = false;

    // Réinitialiser la rétroaction finale
    const retroactionFinale = document.getElementById('retroactionFinale1');
    if (retroactionFinale) retroactionFinale.value = '';

    notifications.succes('Formulaire réinitialisé - Les sélections sont conservées');
}

/**
 * Navigation vers la liste des évaluations
 */
function naviguerVersListeEvaluations() {
    afficherSousSection('evaluations-liste');
}

/**
 * « Évaluer » une production d'un élève — LA définition unique (#868, 15 sept. 2026).
 *
 * Appelée par les boutons « Évaluer » du profil (data-action) et par le menu « Actions… »
 * de la liste des évaluations. Il en existait trois, et aucune ne présélectionnait rien,
 * en silence : celle du profil visait deux identifiants inexistants et était écrasée au
 * chargement par celle d'ici, qui remplissait des listes cachées encore vides (elles ne
 * se peuplent qu'à l'ouverture d'une copie) ; la liste avait sa propre copie.
 *
 * - Copie importée, annotée ou non : elle s'ouvre, en mode Évaluer (décision de Grégoire,
 *   15 sept.). `ouvrirFichier` fait lui-même l'arrivée dans Évaluations (#761).
 * - Aucune copie : le formulaire sans copie, élève et production choisis, avec les outils
 *   (Grégoire : « un enseignant pourrait évaluer une copie sans l'importer […] il devrait
 *   pouvoir utiliser les outils »).
 *
 * @param {string} da - DA de l'élève
 * @param {string} productionId - ID de la production à évaluer
 */
function evaluerProduction(da, productionId) {
    const fichier = (typeof travauxResolution !== 'undefined')
        ? travauxResolution.trouverFichierPourEvaluation({ etudiantDA: da, productionId: productionId })
        : null;

    if (fichier && typeof travauxUI !== 'undefined' && typeof travauxUI.ouvrirFichier === 'function') {
        if (productionId) sessionStorage.setItem(cle('travaux-filtre-production'), productionId);
        // Consommé par `ouvrirFichier` une fois la copie chargée — le protocole de « Consulter ».
        window._apresOuvertureFichier = function() { travauxUI.basculerMode('evaluer'); };
        travauxUI.ouvrirFichier(fichier.id);
        return;
    }
    _evaluerSansCopie(da, productionId);
}

/**
 * Le formulaire sans copie, élève et production présélectionnés (#868). Réutilise le
 * chemin autonome de `modifierEvaluation` : mêmes panneaux, mêmes listes, mêmes outils.
 */
function _evaluerSansCopie(da, productionId) {
    // Une copie ouverte en mode Évaluer tient les panneaux dans ses palettes : les rendre au formulaire.
    if (document.getElementById('travaux-palette-eval-droite')
        && typeof travauxUI !== 'undefined' && typeof travauxUI.fermerModeEvaluation === 'function') {
        travauxUI.fermerModeEvaluation();
    }
    // Même drapeau que `modifierEvaluation` : `afficherFichiers`, relancé par l'arrivée sur
    // la sous-section, ne masque pas le formulaire qu'on s'apprête à montrer.
    window._modifierEvaluationEnCours = true;
    // Et l'arrivée ne rouvre aucune copie : ni celle encore dans la visionneuse (drapeau lu par
    // `initialiserModuleTravaux`), ni la dernière de la session (clé lue à la restauration).
    window._evaluerSansCopieEnCours = true;
    sessionStorage.removeItem(cle('travaux-dernier-fichier'));
    afficherSection('evaluations');
    afficherSousSection('evaluations-annoter');

    setTimeout(async () => {
        try {
            _setupAffichagePanneauxModif(false);
            // Neuvième parcours (8 nov. 2026, nuit) — une évaluation neuve prend l'affichage de la pratique active
            // (« Note chiffrée » ou « Niveau de performance »), comme avec une copie : sans copie, le formulaire gardait
            // celui de l'évaluation d'avant, ou « Note chiffrée », et le PDF de l'étudiant·e suivait. Une évaluation déjà
            // enregistrée pose ensuite le sien (`verifierEtChargerEvaluationExistante`).
            cocherOptionsParDefaut();
            // Sans copie, le travail est « Reçu » — remis, non importé (Grégoire, 15 sept.) — et les
            // critères s'ouvrent ; « Non reçu », le défaut du formulaire, les verrouillait. Posé AVANT
            // l'élève et la production : leur chargement lit ce statut. Une évaluation déjà
            // enregistrée pose ensuite le sien (`verifierEtChargerEvaluationExistante`).
            const selectRemise = document.getElementById('remiseProduction1');
            if (selectRemise) {
                selectRemise.value = 'recu';
                if (typeof window.mettreAJourPillStatut === 'function') window.mettreAJourPillStatut('recu');
            }
            // Sans copie, rien n'a peuplé la liste des élèves : seule l'ouverture d'une copie le fait.
            if (typeof chargerListeEtudiantsEval === 'function') chargerListeEtudiantsEval();
            const etudiant = (obtenirDonneesSelonMode('groupeEtudiants') || []).find(e => e.da === da);
            await _chargerSelectsStandalone(
                { etudiantDA: da, productionId: productionId },
                _attendreOptionSelect,
                () => (etudiant && etudiant.groupe) || null
            );
            mettreAJourNavigationSansCopie();   // #920
        } catch (erreur) {
            console.error('[Évaluer sans copie]', erreur);
        } finally {
            window._modifierEvaluationEnCours = false;
            window._evaluerSansCopieEnCours = false;
        }
    }, 200);
}


/* ===============================
   REFONTE MODULE EVALUATION: LISTE DES ÉVALUATIONS
   Nouvelles fonctions pour la liste avec calcul des indices
   =============================== */

// === VARIABLES GLOBALES ===
// #575 (28 août 2026) — `donneesEvaluationsFiltrees` est retirée avec la vue
// « accordéon » : elle n'alimentait qu'elle.

/* ===============================
   CALCUL DES INDICES
   =============================== */

// SUPPRIMÉ (Tier 6.2, 3 avril 2026) : calculerEtSauvegarderIndicesEvaluation()
// Écrivait dans cle('indicesEvaluation') avec une structure {DA: {completion, performance}}
// mais la clé n'est lue par aucun module. Les vrais indices C et P sont dans
// cle('indicesCP') (calculés par portfolio.js). Code mort supprimé.


/**
 * Obtient le nom réel d'une cartouche
 */
function obtenirNomCartouche(cartoucheId, grilleId) {
    if (!cartoucheId) return '—';

    // Si pas de grilleId, chercher dans toutes les cartouches
    if (!grilleId) {
        // #389 : keysSync (localStorage ∪ memoryCache) — une banque de cartouches
        // basculée hors localStorage (quota) disparaissait de l'évaluation.
        const cartouchesKeys = db.keysSync().filter(key => key.startsWith('cartouches_'));
        for (let key of cartouchesKeys) {
            const cartouches = db.getSync(key, []);
            const cartouche = cartouches.find(c => c.id === cartoucheId);
            if (cartouche) return cartouche.nom;
        }
        return cartoucheId; // Retourner l'ID si rien trouvé
    }

    // Chercher dans la grille spécifique
    const cartouchesKey = `cartouches_${grilleId}`;
    const cartouches = db.getSync(cle(cartouchesKey), []);
    const cartouche = cartouches.find(c => c.id === cartoucheId);

    return cartouche ? cartouche.nom : cartoucheId;
}

/**
 * Obtient la classe CSS ou le style pour une note selon l'échelle
 */
function obtenirClasseNote(note, echelleId) {
    // Si pas d'échelle spécifiée, utiliser les classes par défaut
    if (!echelleId) {
        const classes = {
            'M': 'note-maitrise',
            'I': 'note-intermediaire',
            'D': 'note-developpement',
            'B': 'note-base',
            'O': 'note-observation'
        };
        return classes[note] || '';
    }

    // Chercher l'échelle dans localStorage
    const echelles = db.getSync(cle('echellesTemplates'), []);
    const echelle = echelles.find(e => e.id === echelleId);

    if (!echelle) {
        // Fallback sur les classes par défaut si échelle non trouvée
        const classes = {
            'M': 'note-maitrise',
            'I': 'note-intermediaire',
            'D': 'note-developpement',
            'B': 'note-base',
            'O': 'note-observation'
        };
        return classes[note] || '';
    }

    // Trouver le niveau correspondant à la note
    const niveau = echelle.niveaux?.find(n => n.lettre === note || n.nom?.startsWith(note));

    // Si on a une couleur personnalisée, retourner un style inline
    if (niveau && niveau.couleur) {
        // Retourner comme attribut style au lieu de classe
        return `style="background: ${niveau.couleur}; color: white; padding: 4px 8px; border-radius: 4px; font-weight: bold;"`;
    }

    // Sinon utiliser les classes par défaut
    const classes = {
        'M': 'note-maitrise',
        'I': 'note-intermediaire',
        'D': 'note-developpement',
        'B': 'note-base',
        'O': 'note-observation'
    };
    return classes[note] || '';
}

/* ===============================
   AFFICHAGE DE LA LISTE
   =============================== */






/* ===============================
   🔍 FILTRAGE
   =============================== */



/**
 * Réinitialise tous les filtres
 * OBSOLETE: Cette fonction est maintenant gérée par liste-evaluations.js
 * Ne pas redéfinir ici pour éviter d'écraser la fonction moderne
 */
// function reinitialiserFiltresEval() {
//     // FONCTION OBSOLÈTE - Voir liste-evaluations.js ligne 377
//     // La fonction moderne reinitialiserFiltres() est exportée comme window.reinitialiserFiltresEval
// }



/* ===============================
   STATISTIQUES
   =============================== */


/* ===============================
   FONCTIONS UTILITAIRES
   =============================== */

// ✅ Fonction obtenirNomCartouche() supprimée (doublon incorrect)
// La version correcte est définie ligne 1107



// #575 (28 août 2026) — la vue « accordéon » des évaluations est RETIRÉE, avec
// son initialisation restée en commentaire. La liste des évaluations est rendue
// par `liste-evaluations.js` (tableau), seul module dont le conteneur existe
// dans `index.html`.

/* ===============================
   🔄 MODE ÉVALUATION EN SÉRIE
   Mémorisation et navigation fluide pour évaluer plusieurs étudiants
   =============================== */

/**
 * Mémorise les sélections actuelles pour réutilisation
 * Appelée automatiquement lors des changements de select
 */
function memoriserSelectionsEvaluation() {
    // Ne pas mémoriser pendant le setup (afficherPalettesEval) pour éviter
    // d'écraser les bonnes valeurs avec des selects encore vides
    if (window._bloquerMemorisation) return;

    const selections = {
        production: document.getElementById('selectProduction1')?.value || '',
        grille: document.getElementById('selectGrille1')?.value || '',
        echelle: document.getElementById('selectEchelle1')?.value || '',
        cartouche: document.getElementById('selectCartoucheEval')?.value || '',
        remise: document.getElementById('remiseProduction1')?.value || 'evalue',
        // Options d'affichage
        afficherDescription: document.getElementById('afficherDescription1')?.checked ?? true,
        afficherObjectif: document.getElementById('afficherObjectif1')?.checked ?? true,
        afficherTache: document.getElementById('afficherTache1')?.checked ?? true,
        afficherAdresse: document.getElementById('afficherAdresse1')?.checked ?? true,
        afficherContexte: document.getElementById('afficherContexte1')?.checked ?? true,
        affichageNote: document.querySelector('input[name="affichageNote1"]:checked')?.value || 'complet'
    };

    db.setSync('dernieresSelectionsEvaluation', selections);
}

/**
 * Sauvegarde les sélections actuelles pour les restaurer lors de la navigation
 * Appelée avant de changer d'étudiant (Précédent/Suivant)
 */
function sauvegarderSelectionsEvaluation() {
    const selectProduction = document.getElementById('selectProduction1');
    const selectGrille = document.getElementById('selectGrille1');
    const selectEchelle = document.getElementById('selectEchelle1');
    const selectCartouche = document.getElementById('selectCartoucheEval');
    const selectRemise = document.getElementById('remiseProduction1');

    const selections = {
        production: selectProduction?.value || '',
        grille: selectGrille?.value || '',
        echelle: selectEchelle?.value || '',
        cartouche: selectCartouche?.value || '',
        remise: selectRemise?.value || '',
        afficherDescription: document.getElementById('afficherDescription1')?.checked ?? true,
        afficherObjectif: document.getElementById('afficherObjectif1')?.checked ?? true,
        afficherTache: document.getElementById('afficherTache1')?.checked ?? true,
        afficherAdresse: document.getElementById('afficherAdresse1')?.checked ?? true,
        afficherContexte: document.getElementById('afficherContexte1')?.checked ?? true,
        affichageNote: document.querySelector('input[name="affichageNote1"]:checked')?.value || 'complet'
    };

    db.setSync('dernieresSelectionsEvaluation', JSON.stringify(selections));
}

/**
 * Aucune copie pour l'élève et la production choisis : le formulaire repart à neuf (extrait de
 * `verifierEtChargerEvaluationExistante` le 9 nov. 2026, pour servir aussi au résultat sans grille).
 */
function _reinitialiserFormulaireSansCopie() {

    // Masquer l'indicateur de verrouillage et réactiver le formulaire
    afficherOuMasquerBoutonVerrouillage(false);
    desactiverFormulaireEvaluation(false);

    // Réinitialiser l'ID de modification si présent
    if (window.evaluationEnCours?.idModification) {
        delete window.evaluationEnCours.idModification;
    }

    // Réinitialiser les données algorithmiques (codes d'erreurs, nombre de mots)
    if (window.evaluationEnCours) {
        window.evaluationEnCours.donneesAlgorithmiques = {};
        window.evaluationEnCours.pointsAnalytiques = {};   // lot 2
    }
    // Lot 2 — vider aussi les champs de points des critères analytiques
    document.querySelectorAll('input[id^="eval_pts_"]').forEach(champ => { champ.value = ''; });
    // #1120, lot 3 — vidés sans passer par la frappe : les tranches du barème ne restent pas choisies.
    if (typeof window.marquerBaremesEvaluation === 'function') window.marquerBaremesEvaluation();
    // Lot « Un mot pour ton étudiant·e » (relecture du 9 nov.) — aucune évaluation : aucun mot, à personne.
    if (typeof window.poserMotPourEtudiant === 'function') window.poserMotPourEtudiant(null);

    // Vider les champs algorithmiques dans le DOM
    // IDs: eval_categories_*, eval_erreurs_*, eval_mots_*, resultat_algo_*
    const champsCategories = document.querySelectorAll('input[id^="eval_categories_"]');
    const champsErreurs = document.querySelectorAll('input[id^="eval_erreurs_"]');
    const champsMots = document.querySelectorAll('input[id^="eval_mots_"]');
    const zonesResultat = document.querySelectorAll('div[id^="resultat_algo_"]');

    champsCategories.forEach(input => input.value = '');
    champsErreurs.forEach(input => window.poserErreursDuChamp(input, ''));   // 21 oct. 2026 : et sa somme pondérée
    champsMots.forEach(input => input.value = '');
    zonesResultat.forEach(div => {
        const spans = div.querySelectorAll('span');
        spans.forEach(span => span.textContent = '--');
    });

    // #959 — le statut d'intégrité de l'élève précédent (« IA », ses notes) ne passe pas à celui-ci :
    // rien d'autre ne remet ce menu à « recevable ». `changerStatutIntegrite` vide les notes.
    const selectIntegrite = document.getElementById('statutIntegrite');
    if (selectIntegrite && selectIntegrite.value !== 'recevable') {
        selectIntegrite.value = 'recevable';
        selectIntegrite.dispatchEvent(new Event('change', { bubbles: true }));
    }
    // Statut incomplet (25 oct. 2026) — la case de la copie précédente ne passe pas à celle-ci.
    if (window.evaluationEnCours) delete window.evaluationEnCours.travailEnCours;
    if (typeof window.afficherTravailEnCours === 'function') window.afficherTravailEnCours(false);

    // Masquer les badges de jetons
    const section = document.getElementById('gestionJetonsEvaluation');
    if (section) section.classList.add('u-hide');

    // Régénérer la rétroaction avec les options d'affichage actuelles
    // Patch §5.6 — promotion genererRetroaction vers evaluation-retroaction.js (session B étape 3 refactor 2026-05-18)
    window.genererRetroaction(1);
}

/**
 * Vérifie s'il existe une évaluation sauvegardée pour l'étudiant et la production actuels
 * et charge les niveaux de maîtrise si elle existe
 */
function verifierEtChargerEvaluationExistante() {
    // 🔧 FIX (20 mars 2026) : Ne pas interférer quand modifierEvaluation charge une évaluation spécifique
    if (window._modifierEvaluationEnCours) {
        return;
    }

    const etudiantDA = document.getElementById('selectEtudiantEval')?.value;
    const productionId = document.getElementById('selectProduction1')?.value;

    if (!etudiantDA || !productionId) {
        return;
    }

    const evaluations = obtenirDonneesSelonMode('evaluationsSauvegardees') || [];

    // Ne pas écraser si modifierEvaluation a déjà chargé une évaluation spécifique
    // pour ce même étudiant+production (protège originale remplacée ET reprise).
    // #646 (9 déc. 2026) — l'identité se lit sur l'évaluation ENREGISTRÉE que `idModification`
    // désigne, pas sur les champs du pivot : depuis qu'il n'y a qu'un emplacement, `chargerProduction`
    // écrit la production choisie dans le même objet que l'id, et la comparaison des champs du pivot
    // au menu serait toujours vraie. Une production changée sous le même élève doit recharger.
    const idOuvert = evaluationEnCours?.idModification;
    const ouverte = idOuvert ? evaluations.find(e => e.id === idOuvert) : null;
    if (ouverte && ouverte.etudiantDA === etudiantDA && ouverte.productionId === productionId) {
        return;
    }

    // Chercher une évaluation existante
    const evaluationExistante = evaluations.find(e =>
        e.etudiantDA === etudiantDA &&
        e.productionId === productionId &&
        !e.remplaceeParId // Exclure les évaluations remplacées par un jeton
    );

    if (!evaluationExistante) {
        _reinitialiserFormulaireSansCopie();
        return;
    }

    // Tableau de notation (9 nov. 2026) : un résultat sans grille ne se charge pas dans les critères d'une grille.
    // Le formulaire repart vide (rien de l'élève précédent), verrouillé, sans cadenas, et il le dit.
    if (evaluationExistante.sansGrille === true) {
        _reinitialiserFormulaireSansCopie();
        _formulaireSurResultatSansGrille();
        return;
    }

    // 1er janv. 2027 : un appel à la suspension de l'auto-save vivait dans cette fonction, sans jamais s'exécuter (nom introuvable).
    // Retiré, pas rétabli : réactivé, il couvrait encore l'écran une fois la copie posée, et un choix fait à ce moment ne
    // s'écrivait pas (banc #882). Les chargeurs suspendent déjà 500 ms avant d'appeler, et #960 tait les `input` scriptés tardifs.

    // #349 — verrouillée : figée dès maintenant, critères dessinés en chemin compris, jusqu'à l'état final posé
    // 300 ms plus bas. Le lâcher suit la restauration dans la file des minuteries, même si elle échoue.
    const gelOuverture = evaluationExistante.verrouillee ? _figerPendantLOuverture() : _lacherGelOuverture();

    // Charger la grille (AVANT la cartouche — nécessaire pour peupler les options cartouche)
    if (evaluationExistante.grilleId) {
        const selectGrille = document.getElementById('selectGrille1');
        if (selectGrille) {
            selectGrille.value = evaluationExistante.grilleId;
            // Peupler les cartouches pour cette grille
            chargerGrilleSelectionnee();
        }
    }

    // Charger la cartouche (les options existent maintenant grâce à chargerGrilleSelectionnee)
    if (evaluationExistante.cartoucheId) {
        const selectCartouche = document.getElementById('selectCartoucheEval');
        if (selectCartouche) {
            selectCartouche.value = evaluationExistante.cartoucheId;
        }
    }

    // Statut de remise et statut d'intégrité : le chargeur de « Modifier » (Liste des évaluations).
    // #959 — ce chemin posait la remise seule : une évaluation « IA » ouverte depuis sa copie
    // repassait à « recevable » et perdait ses notes d'intégrité à « Enregistrer ».
    _chargerStatutsEtBadgesModif(evaluationExistante);

    // Charger l'échelle (si elle existe)
    if (evaluationExistante.echelleId) {
        const selectEchelle = document.getElementById('selectEchelle1');
        if (selectEchelle) {
            selectEchelle.value = evaluationExistante.echelleId;
        }
    }

    // Déclencher l'affichage des critères maintenant que cartouche et statut sont chargés
    cartoucheSelectionnee();

    // Charger les niveaux de maîtrise dans les selects de critères
    // Attendre que les selects soient générés
    setTimeout(() => {
        let criteresCharges = 0;

        // Lot 2 (4 sept. 2026) — LES POINTS D'UN CRITÈRE ANALYTIQUE reviennent dans leur
        // champ, et le même événement que la frappe les remet en mémoire (`pointsSaisis`,
        // comme `change` remet les niveaux par `niveauSelectionne`).
        Object.entries(evaluationExistante.pointsAnalytiques || {}).forEach(([critereId, pts]) => {
            const champ = document.getElementById(`eval_pts_${critereId}`);
            if (!champ || typeof pts !== 'number') return;
            champ.value = pts;
            champ.dispatchEvent(new Event('input', { bubbles: true }));
            criteresCharges++;
        });

        evaluationExistante.criteres.forEach(critere => {
            const selectId = `eval_${critere.critereId}`;
            const selectCritere = document.getElementById(selectId);

            if (selectCritere) {
                // Vérifier si c'est un critère algorithmique avec données sauvegardées
                const estAlgorithmique = evaluationExistante.donneesAlgorithmiques &&
                                         evaluationExistante.donneesAlgorithmiques[critere.critereId] &&
                                         evaluationExistante.donneesAlgorithmiques[critere.critereId].pourcentage !== undefined;

                if (estAlgorithmique) {
                    // Pour les critères algorithmiques, laisser le select VIDE
                    // Le niveau sera calculé automatiquement à partir des données algorithmiques
                    selectCritere.value = '';
                } else {
                    // Pour les critères normaux, restaurer le niveau sélectionné
                    selectCritere.value = critere.niveauSelectionne;
                }
                selectCritere.dispatchEvent(new Event('change', { bubbles: true }));
                criteresCharges++;
            }
        });

        // Charger la rétroaction finale
        // ✅ CORRECTION (30 déc 2025): Anonymiser le texte si en mode Anonymisé
        const retroaction = document.getElementById('retroactionFinale1');
        if (retroaction && evaluationExistante.retroactionFinale) {
            // Utiliser anonymiserTexteRetroaction() pour remplacer les prénoms réels
            const texteRetroaction = typeof anonymiserTexteRetroaction === 'function'
                ? anonymiserTexteRetroaction(evaluationExistante.retroactionFinale, evaluationExistante.etudiantDA)
                : evaluationExistante.retroactionFinale;
            retroaction.value = texteRetroaction;
        }
        // #961 (D7) — la marque enregistrée revient avec le texte ; sans clé (stock d'avant D7),
        // la question due au premier geste qui régénérerait (R2).
        if (typeof window.preparerRetroactionEnregistree === 'function') window.preparerRetroactionEnregistree(evaluationExistante);
        // Lot « Un mot pour ton étudiant·e » — le mot revient avec la copie.
        if (typeof window.poserMotPourEtudiant === 'function') window.poserMotPourEtudiant(evaluationExistante);
        // Patch §5.6 — promotion mettreAJourCompteurMots vers evaluation-retroaction.js (session B étape 3 refactor 2026-05-18)
        window.mettreAJourCompteurMots();

        // Mettre à jour evaluationEnCours pour indiquer qu'on modifie cette évaluation
        if (window.evaluationEnCours) {
            window.evaluationEnCours.idModification = evaluationExistante.id;
            window.evaluationEnCours.delaiAccorde = evaluationExistante.delaiAccorde || false;
            window.evaluationEnCours.grilleId = evaluationExistante.grilleId;
            window.evaluationEnCours.echelleId = evaluationExistante.echelleId;
            window.evaluationEnCours.cartoucheId = evaluationExistante.cartoucheId;
            window.evaluationEnCours.statutRemise = evaluationExistante.statutRemise;
            window.evaluationEnCours.criteres = {};
            evaluationExistante.criteres.forEach(c => {
                window.evaluationEnCours.criteres[c.critereId] = c.niveauSelectionne;
            });
            // #1142 — des COPIES, jamais les objets de la base : au-delà de 25 Ki, `db.getSync` rend ceux du
            // cache mémoire, et le calcul qui écrit dans le pivot réécrivait l'évaluation enregistrée en place,
            // verrou compris (« le pivot et la base ne partagent aucun objet »).
            window.evaluationEnCours.pointsAnalytiques = JSON.parse(JSON.stringify(evaluationExistante.pointsAnalytiques || {}));   // lot 2

            // Restaurer les données algorithmiques (français écrit)
            if (evaluationExistante.donneesAlgorithmiques && Object.keys(evaluationExistante.donneesAlgorithmiques).length > 0) {

                // Sauvegarder dans evaluationEnCours
                window.evaluationEnCours.donneesAlgorithmiques = JSON.parse(JSON.stringify(evaluationExistante.donneesAlgorithmiques));   // #1142
                const choisisALaMain = _niveauxChoisisALaMainModif(evaluationExistante);   // 1.324 : le choix fait à la main reste

                Object.keys(evaluationExistante.donneesAlgorithmiques).forEach(critereId => {
                    const donnees = evaluationExistante.donneesAlgorithmiques[critereId];

                    // Restaurer le champ des codes (si existant - catégories)
                    if (donnees.codes && Array.isArray(donnees.codes)) {
                        const inputCategories = document.getElementById(`eval_categories_${critereId}`);
                        if (inputCategories) {
                            inputCategories.value = donnees.codes.join(';');
                        }
                    }

                    // Restaurer le champ du nombre de mots
                    if (donnees.mots !== undefined) {
                        const inputMots = document.getElementById(`eval_mots_${critereId}`);
                        if (inputMots) {
                            inputMots.value = donnees.mots;
                        }
                    }

                    // Restaurer le champ d'erreurs (si mode simple - sans catégorisation)
                    // CORRECTION: Supporter aussi totalErreurs pour compatibilité avec anciennes évaluations
                    const nbErreurs = donnees.erreurs !== undefined ? donnees.erreurs : donnees.totalErreurs;
                    if (nbErreurs !== undefined) {
                        const inputErreurs = document.getElementById(`eval_erreurs_${critereId}`);
                        if (inputErreurs) {
                            window.poserErreursDuChamp(inputErreurs, nbErreurs, donnees.sommePonderee, { enregistree: true });   // 21 oct. 2026
                        }
                    }

                    // Déclencher le recalcul pour afficher les résultats
                    setTimeout(() => {
                        const inputCategories = document.getElementById(`eval_categories_${critereId}`);
                        const inputErreurs = document.getElementById(`eval_erreurs_${critereId}`);

                        // Lot C de l'enregistrement — ce `input` scripté n'est pas un geste : depuis que le
                        // nombre d'erreurs s'enregistre tout seul, il arme l'écriture, et il part après la
                        // suspension de 500 ms (mesuré : +560 ms). Le compteur de #960 le tait.
                        window._chargementsEvaluationEnCours = (window._chargementsEvaluationEnCours || 0) + 1;
                        try {
                            if (inputCategories) {
                                inputCategories.dispatchEvent(new Event('input', { bubbles: true }));
                            } else if (inputErreurs) {
                                inputErreurs.dispatchEvent(new Event('input', { bubbles: true }));
                            }
                            _reposerNiveauChoisiALaMainModif(critereId, choisisALaMain[critereId]);
                        } finally {
                            window._chargementsEvaluationEnCours = Math.max(0, window._chargementsEvaluationEnCours - 1);
                        }
                    }, 100);
                });

            }

            // Note: Jetons de délai sont maintenant gérés par les badges cliquables
            // Plus besoin de restaurer une checkbox

            // Afficher l'indicateur de verrouillage si l'évaluation existe
            afficherOuMasquerBoutonVerrouillage(true, evaluationExistante.verrouillee || false);

            // Désactiver le formulaire si l'évaluation est verrouillée
            if (evaluationExistante.verrouillee) {
                desactiverFormulaireEvaluation(true);
            } else {
                desactiverFormulaireEvaluation(false);
            }

            // Afficher les badges des jetons appliqués
            window.afficherBadgesJetons();
        }

        // Recalculer la note APRÈS restauration des données algorithmiques
        // IMPORTANT: Délai de 350ms pour s'assurer que les données algorithmiques
        // sont restaurées (100ms) et que leur recalcul est déclenché (100ms de plus)
        setTimeout(() => {
            // Patch §5.6 — promotion calculerNote vers evaluation-calcul.js (session B étape 3 refactor 2026-05-18)
            if (typeof window.calculerNote === 'function') {
                window.calculerNote();
            }
            // Restaurer les options d'affichage sauvegardées dans l'évaluation
            if (evaluationExistante.optionsAffichage) {
                const opts = evaluationExistante.optionsAffichage;
                const checkboxMap = {
                    'afficherDescription1': opts.description,
                    'afficherObjectif1': opts.objectif,
                    'afficherTache1': opts.tache,
                    'afficherAdresse1': opts.adresse,
                    'afficherContexte1': opts.contexte
                };
                Object.entries(checkboxMap).forEach(([id, val]) => {
                    const cb = document.getElementById(id);
                    if (cb) cb.checked = val ?? true;
                });
                if (opts.affichageNote === 'lettre') {
                    const r = document.getElementById('affichageNoteLettre1');
                    if (r) r.checked = true;
                } else {
                    const r = document.getElementById('affichageNoteComplet1');
                    if (r) r.checked = true;
                }
                if (typeof window.mettreAJourResumeOptionsRetroaction === 'function') window.mettreAJourResumeOptionsRetroaction();
            }
            // Régénérer la rétroaction avec les options d'affichage restaurées — SEULEMENT si
            // l'évaluation n'en a pas. #960 : la rétroaction enregistrée fait foi ; régénérée ici,
            // elle remplaçait le texte réécrit à la main, après que « Modifier » l'eut remis.
            if (!evaluationExistante.retroactionFinale) window.genererRetroaction(1);
        }, 350);
    }, 300);
    setTimeout(() => _lacherGelOuverture(gelOuverture), 300);   // #349 — même délai, posée après : elle passe juste après la restauration
}

/**
 * D'un élève à l'autre sur le formulaire sans copie (#920). Avec une copie, c'est la bande des
 * élèves de la visionneuse qui fait ce geste ; sans copie, rien ne le permettait (rapport du
 * 18 sept. 2026, saisie des notes d'A2024). L'ordre est celui de `selectEtudiantEval`.
 * `chargerEvaluationsEtudiant` vide l'auto-save en attente AVANT de changer d'élève, garde la
 * production, la grille et l'échelle, puis recharge l'évaluation existante s'il y en a une.
 * @param {number} pas -1 ou +1
 */
function _naviguerEtudiant(pas) {
    const selectEtudiant = document.getElementById('selectEtudiantEval');
    if (!selectEtudiant || !selectEtudiant.value) return;

    const options = Array.from(selectEtudiant.options).filter(opt => opt.value !== '');
    const cible = options[options.findIndex(opt => opt.value === selectEtudiant.value) + pas];
    if (!cible) return;

    // Lue AVANT le chargement : `chargerEvaluationsEtudiant` vide le sélecteur de production et ne le
    // repose qu'un instant plus tard — l'étiquette dirait « Non associée ».
    const productionId = document.getElementById('selectProduction1')?.value || '';
    // « Consulter » a posé `window.evaluationEnCours` avec l'élève et l'id de SON évaluation. Laissé tel quel, il
    // garderait cet élève pendant que l'id suit les suivants : au retour, la garde de
    // `verifierEtChargerEvaluationExistante` (même élève, même production, un id) sauterait le rechargement, et
    // « Enregistrer » écrirait ce formulaire dans l'évaluation d'un AUTRE élève. Même remise à zéro que
    // `demarrerEvaluationDepuisFichier` quand la copie change ; l'id est reposé par le rechargement.
    if (window.evaluationEnCours) {
        window.evaluationEnCours.etudiantDA = cible.value;
        window.evaluationEnCours.criteres = {};
        window.evaluationEnCours.donneesAlgorithmiques = {};
        window.evaluationEnCours.pointsAnalytiques = {};
        delete window.evaluationEnCours.idModification;
    }
    selectEtudiant.value = cible.value;
    chargerEvaluationsEtudiant();
    if (typeof travauxUI !== 'undefined' && typeof travauxUI.ecrireLabelsIdentite === 'function') {
        travauxUI.ecrireLabelsIdentite(cible.value, productionId);
    }
    mettreAJourNavigationSansCopie();
}

function naviguerEtudiantPrecedent() { _naviguerEtudiant(-1); }
function naviguerEtudiantSuivant() { _naviguerEtudiant(1); }

/**
 * La barre du formulaire sans copie : « Élève 3 de 54 », flèches éteintes aux deux bouts.
 * Cachée tant qu'aucun élève n'est choisi.
 */
function mettreAJourNavigationSansCopie() {
    const barre = document.getElementById('eval-navigation-sans-copie');
    const selectEtudiant = document.getElementById('selectEtudiantEval');
    if (!barre || !selectEtudiant) return;

    const options = Array.from(selectEtudiant.options).filter(opt => opt.value !== '');
    const formulaire = document.getElementById('evaluations-contenu-evaluation');
    const sansCopie = !!formulaire && formulaire.contains(document.getElementById('travaux-eval-gauche'));
    const index = sansCopie ? options.findIndex(opt => opt.value === selectEtudiant.value) : -1;
    barre.classList.toggle('u-hide', index === -1);
    if (index === -1) return;

    const position = document.getElementById('eval-navigation-position');
    if (position) position.textContent = `Étudiant·e ${index + 1} de ${options.length}`;
    const precedent = barre.querySelector('[data-action="naviguerEtudiantPrecedent"]');
    const suivant = barre.querySelector('[data-action="naviguerEtudiantSuivant"]');
    if (precedent) precedent.disabled = index === 0;
    if (suivant) suivant.disabled = index === options.length - 1;
}

/**
 * Attache les événements de mémorisation aux selects
 * Appelée lors de l'initialisation du module
 */
function attacherEvenementsMemorisation() {
    const selectsAMemoriser = [
        'selectProduction1',
        'selectGrille1',
        'selectEchelle1',
        'selectCartoucheEval',
        'remiseProduction1'
    ];

    selectsAMemoriser.forEach(id => {
        const select = document.getElementById(id);
        if (select && !select.dataset.memoAttache) {
            select.addEventListener('change', memoriserSelectionsEvaluation);
            select.dataset.memoAttache = '1';
        }
    });

    // Mémoriser aussi les checkboxes
    const checkboxesAMemoriser = [
        'afficherDescription1',
        'afficherObjectif1',
        'afficherTache1',
        'afficherAdresse1',
        'afficherContexte1'
    ];

    // #882 (16 sept. 2026) — ces options vivent dans l'évaluation (`optionsAffichage`) et le PDF
    // de l'élève les relit : les changer arme l'auto-save, comme un critère.
    // Par `window` : `_debouncerAutoSave` est privé à l'IIFE d'evaluation-chargement.js.
    const armerAutoSave = () => { if (typeof window._debouncerAutoSave === 'function') window._debouncerAutoSave(); };

    checkboxesAMemoriser.forEach(id => {
        const checkbox = document.getElementById(id);
        if (checkbox && !checkbox.dataset.memoAttache) {
            checkbox.addEventListener('change', memoriserSelectionsEvaluation);
            checkbox.addEventListener('change', armerAutoSave);
            checkbox.dataset.memoAttache = '1';
        }
    });

    // Mémoriser aussi les radios affichageNote
    ['affichageNoteComplet1', 'affichageNoteLettre1'].forEach(id => {
        const radio = document.getElementById(id);
        if (radio && !radio.dataset.memoAttache) {
            radio.addEventListener('change', memoriserSelectionsEvaluation);
            radio.addEventListener('change', armerAutoSave);
            radio.dataset.memoAttache = '1';
        }
    });
}

/* ===============================
   🔄 REPRISE ET VERROUILLAGE D'ÉVALUATIONS
   =============================== */

/**
 * Charge une évaluation existante dans le formulaire pour modification
 * Utilisé notamment lors de l'application de jetons de reprise
 * @param {string} evaluationId - ID de l'évaluation à charger
 */

/**
 * ✨ FALLBACK: Extrait les niveaux des critères depuis la rétroaction
 * Utilisé quand evaluation.criteres est vide mais que la rétroaction contient les niveaux
 * Format attendu : "STRUCTURE (I) : commentaire..."
 */
function extraireNiveauxDepuisRetroaction(retroaction, grille) {
    if (!retroaction || !grille) return {};

    const niveauxExtrait = {};

    // Regex pour capturer : NOM_CRITERE (NIVEAU)
    // Ex: "STRUCTURE (I)" ou "PLAUSIBILITÉ (M)"
    const regex = /([A-ZÀÂÇÉÈÊËÎÏÔÛÙÜŸŒÆ\s]+)\s*\(([IDMBE])\)/gi;
    let match;

    while ((match = regex.exec(retroaction)) !== null) {
        const nomCritere = match[1].trim();
        const niveau = match[2].toUpperCase();

        // Trouver le critère correspondant dans la grille
        const critere = grille.criteres.find(c =>
            c.nom.toUpperCase() === nomCritere.toUpperCase()
        );

        if (critere) {
            niveauxExtrait[critere.id] = niveau;
        } else {
            console.warn(`  ⚠️ Critère non trouvé dans la grille : ${nomCritere}`);
        }
    }

    return niveauxExtrait;
}

/**
 * Affiche les critères d'une évaluation quand la grille n'existe plus dans les templates.
 * Reconstruit un affichage en lecture seule depuis les données sauvegardées.
 */
function _afficherCriteresDepuisEvaluation(evaluation) {
    const conteneur = document.getElementById('listeCriteresGrille1');
    if (!conteneur) return;

    // Récupérer les niveaux de l'échelle pour afficher les noms
    let niveauxMap = {};
    const echelleId = evaluation.echelleId;
    if (echelleId && echelleId.startsWith('pratique-')) {
        const pratiqueId = echelleId.replace('pratique-', '');
        const pratiques = db.getSync(cle('pratiquesConfigurables'), null) || [];
        const p = pratiques.find(pr => pr.id === pratiqueId);
        if (p?.config?.echelle?.niveaux) {
            // #579 : l'échelle que la pratique lit.
            const lue = (typeof window.echelleLueDeLaPratique === 'function') ? window.echelleLueDeLaPratique(p) : p.config.echelle;
            (lue.niveaux || []).forEach(n => { niveauxMap[n.code] = n.nom || n.code; });
        }
    } else {
        const echelles = db.getSync(cle('echellesTemplates'), []);
        const echelle = echelles.find(e => e.id === echelleId);
        if (echelle?.niveaux) {
            echelle.niveaux.forEach(n => { niveauxMap[n.code] = n.nom || n.code; });
        }
    }
    // Fallback IDME
    if (Object.keys(niveauxMap).length === 0) {
        niveauxMap = { I: 'Incomplet', D: 'Développement', M: 'Maîtrise', E: 'Étendu' };
    }

    const html = evaluation.criteres.map(critere => {
        const nom = echapperHtml(critere.critereNom || critere.critereId);
        const niveau = critere.niveauSelectionne || '--';
        const niveauNom = niveauxMap[niveau] || niveau;
        // Générer un <select> avec le même ID que le flux normal pour que l'étape 10 puisse le remplir
        const selectId = `eval_${critere.critereId}`;
        const optionsHtml = Object.keys(niveauxMap).map(code =>
            `<option value="${code}"${code === niveau ? ' selected' : ''}>${code} — ${echapperHtml(niveauxMap[code])}</option>`
        ).join('');
        return `
        <div class="eval-critere-carte">
            <div class="eval-grid-critere">
                <div>
                    <strong class="u-texte-09">${nom}</strong>
                </div>
                <div>
                    <select id="${selectId}" class="eval-select-niveau" data-on-change="niveauSelectionne" data-param="${critere.critereId}">
                        <option value="">--</option>
                        ${optionsHtml}
                    </select>
                </div>
            </div>
        </div>`;
    }).join('');

    conteneur.innerHTML = `
        <div class="alerte alerte-attention" style="margin-bottom: 1rem">
            Grille d'origine introuvable dans les modèles actuels : affichage depuis les données enregistrées.
        </div>
        ${html}`;
}

/**
 * Attend qu'une option précise apparaisse dans un select (polling actif, pas de délai
 * fixe). Sortie de `modifierEvaluation` le 15 sept. 2026 (#868) : le formulaire sans
 * copie s'en sert aussi.
 */
function _attendreOptionSelect(selectId, valeurCherchee, maxTentatives = 20, delai = 100) {
    return new Promise((resolve, reject) => {
        let tentatives = 0;
        const intervalle = setInterval(() => {
            tentatives++;
            const select = document.getElementById(selectId);
            const optionTrouvee = select ? Array.from(select.options).find(opt => opt.value === valeurCherchee) : null;

            if (optionTrouvee) {
                clearInterval(intervalle);
                resolve(select);
            } else if (tentatives >= maxTentatives) {
                clearInterval(intervalle);
                reject(new Error(`Timeout: option "${valeurCherchee}" introuvable dans #${selectId}`));
            }
        }, delai);
    });
}

/**
 * Charge une évaluation existante pour modification
 * Refactorisé le 16 novembre 2025 pour corriger bug timing chargement
 *
 * @param {string} evaluationId - ID de l'évaluation à charger
 */
/** #960, B1 — au plus tard, le compteur de chargement est rendu à l'auto-save. */
const DELAI_BORNE_CHARGEMENT_EVALUATION = 15000;

/* ===============================
   #349 (1.294, lot C) — L'ÉVALUATION VERROUILLÉE L'EST DÈS L'OUVERTURE
   ===============================
   Les deux chargeurs (`modifierEvaluation`, `verifierEtChargerEvaluationExistante`) savent dès leur début
   que l'évaluation est en lecture seule, mais ne figeaient le formulaire qu'à leur dernière étape. Entre
   les deux, les champs paraissaient modifiables. Figer une seule fois au début ne suffit pas : les critères
   sont dessinés EN CHEMIN, et `desactiverFormulaireEvaluation` ne touche que ce qui existe déjà.
   Le gel fige donc au début, puis refige chaque fois que des critères sont dessinés sous lui : un
   observateur de mutations, dont le rappel passe avant que le navigateur ne peigne. Aucune minuterie
   existante n'est touchée, aucun voile.
   UNE RÈGLE DE SÛRETÉ : tout appel qui RALLUME le formulaire (`desactiverFormulaireEvaluation(false)`)
   lâche le gel. Le pire cas est donc le clignotement d'avant, jamais un formulaire resté figé à tort
   (#926). Le gel est aussi lâché dès que l'état final est posé, et à l'ouverture suivante. */
let _gelOuvertureEnCours = null;

/** Des critères viennent-ils d'être dessinés ? Seul ce changement fait refiger. */
function _mutationDessineDesCriteres(mutation) {
    const cible = mutation.target;
    return mutation.addedNodes.length > 0 && !!cible && typeof cible.closest === 'function'
        && !!cible.closest('#listeCriteresGrille1');
}

/** Fige le formulaire et le garde figé jusqu'à `_lacherGelOuverture`. Rend le gel, à lui rendre. */
function _figerPendantLOuverture() {
    desactiverFormulaireEvaluation(true);
    _lacherGelOuverture();
    if (typeof MutationObserver !== 'function' || !document.body) return null;
    const gel = {
        observateur: new MutationObserver((mutations) => {
            if (_gelOuvertureEnCours === gel && mutations.some(_mutationDessineDesCriteres)) desactiverFormulaireEvaluation(true);
        })
    };
    // Le corps entier : le panneau des critères est déplacé d'une palette à l'autre, et parfois reconstruit.
    gel.observateur.observe(document.body, { subtree: true, childList: true });
    _gelOuvertureEnCours = gel;
    return gel;
}

/** Lâche le gel de l'ouverture : celui qu'on lui rend, ou celui en cours quel qu'il soit. Ne rallume rien. */
function _lacherGelOuverture(gel) {
    const vise = gel || _gelOuvertureEnCours;
    if (!vise) return null;
    vise.observateur.disconnect();
    if (_gelOuvertureEnCours === vise) _gelOuvertureEnCours = null;
    return null;
}

/**
 * Avant même le chargement : la copie qu'on ouvre porte-t-elle une évaluation verrouillée ? Alors le formulaire est
 * figé tout de suite (`preRemplirEvaluation`, travaux-ui.js, qui ne choisit l'élève et la production que 300 ms plus tard).
 */
function figerSiEvaluationVerrouillee(etudiantDA, productionId) {
    const evaluations = obtenirDonneesSelonMode('evaluationsSauvegardees') || [];
    const active = evaluations.find(e => e.etudiantDA === etudiantDA && e.productionId === productionId && !e.remplaceeParId);
    if (active && active.verrouillee === true) _figerPendantLOuverture();
}

function modifierEvaluation(evaluationId) {

    const evaluations = obtenirDonneesSelonMode('evaluationsSauvegardees');
    const evaluation = evaluations.find(e => e.id === evaluationId);

    if (!evaluation) {
        notifications.erreur('Erreur', 'Évaluation introuvable');
        return;
    }
    // Tableau de notation (9 nov. 2026) : sans grille, rien à ouvrir dans le formulaire ; le résultat vit au tableau.
    if (evaluation.sansGrille === true) {
        _direResultatSansGrille();
        return;
    }

    // Lot du 9 nov. 2026 — une originale remplacée s'ouvre en lecture seule, même non verrouillée en base.
    // L'écriture en attente part D'ABORD (relecture du 9 nov.) : faite après l'oubli, elle trouvait l'originale
    // déverrouillée exprès redevenue en lecture seule, et le niveau tapé dans la seconde se perdait sans un mot.
    if (typeof window._flusherAutoSave === 'function') window._flusherAutoSave();
    _oublierDeverrouillageExpres(evaluationId);
    const estVerrouillee = evaluationEnLectureSeule(evaluation);
    // #349 — sous le verrou, le formulaire est figé dès le geste, et le reste pendant tout le chargement.
    const gelOuverture = estVerrouillee ? _figerPendantLOuverture() : _lacherGelOuverture();

    // Flag pour empêcher afficherFichiers() de masquer le formulaire d'évaluation
    // (afficherSousSection déclenche initialiserModuleTravaux → rafraichirUI → afficherFichiers
    // qui masquerait le formulaire avant qu'on ait le temps de le rendre visible)
    window._modifierEvaluationEnCours = true;

    // Naviguer vers la section d'évaluation (onglet Annoter et évaluer)
    // Ne pas re-naviguer si on y est déjà (sinon ça réinitialise le module et écrase le mode évaluer)
    if (typeof sousSectionActive === 'undefined' || sousSectionActive !== 'evaluations-annoter') {
        afficherSousSection('evaluations-annoter');
    }

    // ========== FONCTIONS HELPER ==========

    // L'attente d'une option vit au niveau du module : `_attendreOptionSelect` (#868 la
    // partage avec le formulaire sans copie).
    const attendreOption = _attendreOptionSelect;

    /**
     * Trouve le numéro de groupe d'un étudiant
     * Cherche d'abord dans les étudiants, puis en fallback dans l'évaluation elle-même
     */
    const trouverGroupeEtudiant = (da) => {
        // Méthode 1: Chercher dans la liste des étudiants
        // NOTE: La clé est 'groupeEtudiants', pas 'etudiants' (cohérence avec reste du code)
        const etudiants = obtenirDonneesSelonMode('groupeEtudiants') || [];
        const etudiant = etudiants.find(e => e.da === da);
        if (etudiant && etudiant.groupe) {
            return etudiant.groupe;
        }

        // Méthode 2 (fallback): Si l'étudiant n'est pas trouvé, chercher le groupe
        // depuis l'évaluation elle-même (peut arriver si mode données différent)
        console.warn(`⚠️ Étudiant DA ${da} non trouvé dans liste étudiants, utilisation fallback`);

        // L'évaluation contient déjà le groupe via etudiantNom qui peut être parsé
        // OU on peut chercher dans d'autres évaluations du même étudiant
        const evaluations = obtenirDonneesSelonMode('evaluationsSauvegardees') || [];
        const autreEval = evaluations.find(e => e.etudiantDA === da && e.id !== evaluationId);

        if (autreEval && autreEval.groupe) {
            return autreEval.groupe;
        }

        // Si l'évaluation actuelle contient le groupe, l'utiliser
        if (evaluation.groupe) {
            return evaluation.groupe;
        }

        return null;
    };

    // L'attente des critères rendus vit au niveau du module : `_attendreSaisiePremierCritereModif`
    // (retouche du 4 sept. 2026 — elle attendait un <select> que le critère analytique n'a pas).

    // ========== CHARGEMENT SÉQUENTIEL ==========

    // #960 — ouvrir n'écrit rien : l'auto-save ne s'arme pas pendant la restauration (compteur,
    // et non `_modifierEvaluationEnCours`, que `ouvrirFichier` remet à faux en chemin). Posé
    // juste avant le minuteur dont le `finally` le rend : aucune sortie ne le laisse armé.
    // B1 (contre-vérification de Cowork) — et une BORNE : la vue côte à côte attend PDF.js sans
    // délai maximal ; un `finally` qui n'arrive pas laisserait l'auto-save muet pour la séance.
    // Rendu une seule fois, par le premier des deux.
    window._chargementsEvaluationEnCours = (window._chargementsEvaluationEnCours || 0) + 1;
    let compteurRendu = false;
    const rendreCompteur = () => {
        if (compteurRendu) return;
        compteurRendu = true;
        window._chargementsEvaluationEnCours = Math.max(0, (window._chargementsEvaluationEnCours || 1) - 1);
    };
    const borneCompteur = setTimeout(() => {
        if (compteurRendu) return;
        console.warn('[Modifier] Chargement de l\'évaluation non terminé après 15 s : l\'enregistrement automatique reprend.');
        rendreCompteur();
    }, DELAI_BORNE_CHARGEMENT_EVALUATION);
    setTimeout(async () => {
        try {
            // 🔧 FIX (20 mars 2026) : _forceStandaloneEval permet à modifierEvaluationRemplacee()
            // de forcer le mode standalone pour éviter que preRemplirEvaluation charge la reprise
            const enModeEvaluer = !window._forceStandaloneEval && !!document.getElementById('travaux-palette-eval-droite');
            if (window._forceStandaloneEval) {
                window._forceStandaloneEval = false;
            }
            _setupAffichagePanneauxModif(enModeEvaluer);

            // Chargement selects (deux branches : enModeEvaluer / standalone)
            if (enModeEvaluer) {
                _chargerSelectsModeEvaluer(evaluation);
            } else {
                await _chargerSelectsStandalone(evaluation, attendreOption, trouverGroupeEtudiant);
            }

            // Annuler tout auto-save en attente (race condition) — Patch §5.6 fix #109 (étape 4)
            window._annulerAutoSaveEnAttente();   // #1145 — l'instantané part avec le minuteur

            // ÉTAPE 5 : Initialiser evaluationEnCours + pré-remplir critères + fallback rétroaction
            _initEvaluationEnCoursPourModif(evaluation, evaluationId);

            // ÉTAPES 6+7 : Charger échelle + cartouche/fallback critères + fallback grille manquante
            _chargerEchelleEtCartoucheModif(evaluation);

            // ÉTAPE 8 : Charger statuts (remise + intégrité) + afficher badges jetons
            _chargerStatutsEtBadgesModif(evaluation);

            // ÉTAPES 9-10 : Attendre selects critères + charger valeurs + données algorithmiques
            await _chargerValeursEtAlgoModif(evaluation, _attendreSaisiePremierCritereModif);

            // ÉTAPES 11-12 : Options d'affichage + rétroaction finale (avec anonymisation)
            _chargerOptionsEtRetroactionModif(evaluation);

            // ÉTAPES 13-14 : Indicateur mode modification + verrouillage
            _gererIndicateurEtVerrouillageModif(evaluation, estVerrouillee);
            _lacherGelOuverture(gelOuverture);   // #349 — l'état final est posé : le gel de l'ouverture a fini son travail
            mettreAJourNavigationSansCopie();   // #920 — « Consulter » est le seul geste offert pour un élève déjà noté

            // ÉTAPES 15-16 : Gestion jetons + bouton Éditer
            window.afficherGestionJetons(true);
            _afficherBoutonEditerFichierModif();

            // ÉTAPE 17 : Ouvrir le travail de l'étudiant en vue côte à côte (si disponible)
            await _ouvrirVueCoteACoteModif(evaluation, enModeEvaluer);

        } catch (erreur) {
            console.error('❌ Erreur lors du chargement de l\'évaluation:', erreur);
            notifications.erreur(
                'Erreur de chargement',
                `Impossible de charger l'évaluation: ${erreur.message}`
            );
        } finally {
            _lacherGelOuverture(gelOuverture);   // #349 — sur une erreur aussi : le formulaire reste figé, plus rien ne le surveille
            window._modifierEvaluationEnCours = false;
            clearTimeout(borneCompteur);
            rendreCompteur();
        }
    }, 200);
}

// ========== HELPERS PRIVÉS _Modif* (extraction étape 4 — éclatement async arrow cyc 78 → cyc ≤ 30) ==========

function _setupAffichagePanneauxModif(enModeEvaluer) {
    // Si on est en mode évaluer (visionneuse avec fichier ouvert), les panneaux sont déjà
    // visibles via afficherPalettesEval. Sinon (standalone), afficher le formulaire directement.
    if (enModeEvaluer) return;
    const evalDiv = document.getElementById('evaluations-contenu-evaluation');
    const fichiersDiv = document.getElementById('evaluations-contenu-fichiers');
    const visDiv3 = document.getElementById('evaluations-contenu-visionneuse');
    if (evalDiv) evalDiv.classList.remove('u-hide');
    if (fichiersDiv) fichiersDiv.classList.add('u-hide');
    if (visDiv3) visDiv3.classList.add('u-hide');

    // Rendre visibles les panneaux enfants du formulaire (u-hide par défaut)
    ['travaux-eval-gauche', 'travaux-eval-droite', 'travaux-eval-retroaction'].forEach(id => {
        const panneau = document.getElementById(id);
        if (panneau) panneau.classList.remove('u-hide');
    });

    // #868 — sans copie, les mêmes outils que les palettes du mode Évaluer : le cadenas,
    // les vues de la rétroaction, « Copier tout » et « Copier ».
    if (typeof travauxUI !== 'undefined' && typeof travauxUI.equiperFormulaireSansCopie === 'function') {
        travauxUI.equiperFormulaireSansCopie();
    }
}

function _chargerSelectsModeEvaluer(evaluation) {
    // 🔧 FIX (5 mars 2026) : En mode évaluer, les selects groupe/étudiant/production sont
    // déjà peuplés par afficherPalettesEval(). Les reconfigurer provoque un timeout.
    if (typeof chargerGrillesDansSelect === 'function') chargerGrillesDansSelect();
    if (typeof chargerEchellePerformance === 'function') chargerEchellePerformance();
    const selectGrille = document.getElementById('selectGrille1');
    if (selectGrille && evaluation.grilleId) {
        selectGrille.value = evaluation.grilleId;
        selectGrille.dispatchEvent(new Event('change', { bubbles: true }));
    }
}

async function _chargerSelectsStandalone(evaluation, attendreOption, trouverGroupeEtudiant) {
    // #868 — le nom de l'élève et de la production en tête, comme avec une copie
    // (ils restaient à « — » sur le formulaire sans copie).
    if (typeof travauxUI !== 'undefined' && typeof travauxUI.ecrireLabelsIdentite === 'function') {
        travauxUI.ecrireLabelsIdentite(evaluation.etudiantDA, evaluation.productionId);
    }

    // ÉTAPE 0 : selects de base (groupes, grilles, échelles)
    if (typeof chargerGroupesEval === 'function') chargerGroupesEval();
    if (typeof chargerGrillesDansSelect === 'function') chargerGrillesDansSelect();
    if (typeof chargerEchellePerformance === 'function') chargerEchellePerformance();

    // ÉTAPES 1-3 : Charger groupe, étudiant, production (tolérantes aux données manquantes)
    const numeroGroupe = trouverGroupeEtudiant(evaluation.etudiantDA);
    if (numeroGroupe) {
        const selectGroupe = document.getElementById('selectGroupeEval');
        if (selectGroupe) {
            selectGroupe.value = numeroGroupe;
            selectGroupe.dispatchEvent(new Event('change', { bubbles: true }));
        }
    } else {
        console.warn('⚠️ Groupe introuvable pour DA', evaluation.etudiantDA, '— étapes étudiant/production ignorées');
    }

    // Étudiant
    try {
        await attendreOption('selectEtudiantEval', evaluation.etudiantDA);
        const selectEtudiant = document.getElementById('selectEtudiantEval');
        selectEtudiant.value = evaluation.etudiantDA;
        selectEtudiant.dispatchEvent(new Event('change', { bubbles: true }));
    } catch (_errEtudiant) {
        console.warn('⚠️ Étudiant', evaluation.etudiantDA, 'introuvable dans les selects');
    }

    // Production
    try {
        await attendreOption('selectProduction1', evaluation.productionId);
        const selectProduction = document.getElementById('selectProduction1');
        selectProduction.value = evaluation.productionId;
        selectProduction.dispatchEvent(new Event('change', { bubbles: true }));
    } catch (_errProd) {
        console.warn('⚠️ Production', evaluation.productionId, 'introuvable dans les selects');
    }

    // ÉTAPE 4 : Grille (peut ne plus exister dans les templates). Une évaluation NEUVE
    // (#868, sans copie) n'en porte pas : la production la pose elle-même (`chargerProduction`).
    if (!evaluation.grilleId) return;
    try {
        await attendreOption('selectGrille1', evaluation.grilleId);
        const selectGrille = document.getElementById('selectGrille1');
        selectGrille.value = evaluation.grilleId;
        selectGrille.dispatchEvent(new Event('change', { bubbles: true }));
    } catch (_errGrille) {
        console.warn('⚠️ Grille', evaluation.grilleId, 'introuvable dans les templates — affichage depuis les données sauvegardées');
    }
}

function _initEvaluationEnCoursPourModif(evaluation, evaluationId) {
    window.evaluationEnCours = {
        etudiantDA: evaluation.etudiantDA,
        productionId: evaluation.productionId,
        grilleId: evaluation.grilleId,
        echelleId: evaluation.echelleId,
        cartoucheId: evaluation.cartoucheId,
        statutRemise: evaluation.statutRemise,
        statutIntegrite: evaluation.statutIntegrite || 'recevable',
        notesIntegrite: evaluation.notesIntegrite || '',
        delaiAccorde: evaluation.delaiAccorde || false,
        jetonDelaiApplique: evaluation.jetonDelaiApplique || false,
        dateApplicationJetonDelai: evaluation.dateApplicationJetonDelai,
        jetonRepriseApplique: evaluation.jetonRepriseApplique || false,
        repriseDeId: evaluation.repriseDeId,
        dateApplicationJetonReprise: evaluation.dateApplicationJetonReprise,
        jetonRepriseCibleeApplique: evaluation.jetonRepriseCibleeApplique || false,
        repriseDeIdCiblee: evaluation.repriseDeIdCiblee,
        critereRepriseCiblee: evaluation.critereRepriseCiblee,
        plafondNoteCiblee: evaluation.plafondNoteCiblee,
        dateApplicationJetonRepriseCiblee: evaluation.dateApplicationJetonRepriseCiblee,
        criteres: {},
        // Retouche du 4 sept. 2026 — les points d'un critère analytique, sur l'objet `window`
        // aussi (#646 ; un seul objet depuis le 9 déc. 2026) : le bilan les y lit (`_collecterCriteresBilan`), comme l'autre chemin de
        // réouverture (`verifierEtChargerEvaluationExistante`) les y remet déjà.
        pointsAnalytiques: (evaluation.pointsAnalytiques && typeof evaluation.pointsAnalytiques === 'object')
            ? JSON.parse(JSON.stringify(evaluation.pointsAnalytiques)) : {},
        // #1034 — posées AVANT le rendu des critères : la détection des codes
        // (`evaluation-chargement.js`) les lit pour faire naître le critère algorithmique en
        // mode catégories. Absentes, il naissait en mode simple, sans champ pour les codes, et
        // le premier geste écrivait 0 erreur en base (BUG_grégoire_2026-10-06_15-34-54).
        donneesAlgorithmiques: (evaluation.donneesAlgorithmiques && typeof evaluation.donneesAlgorithmiques === 'object')
            ? JSON.parse(JSON.stringify(evaluation.donneesAlgorithmiques)) : {},
        idModification: evaluationId
    };

    // Pré-remplir les critères depuis l'évaluation
    if (evaluation.criteres && Array.isArray(evaluation.criteres) && evaluation.criteres.length > 0) {
        evaluation.criteres.forEach(critere => {
            window.evaluationEnCours.criteres[critere.critereId] = critere.niveauSelectionne;
        });
        return;
    }

    // FALLBACK : Extraire depuis rétroaction si criteres[] vide
    console.warn('⚠️ Extraction niveaux depuis rétroaction...');
    const grilles = db.getSync(cle('grillesTemplates'), []);
    const grille = grilles.find(g => g.id === evaluation.grilleId);
    if (!grille || !evaluation.retroactionFinale) return;
    const niveauxExtrait = extraireNiveauxDepuisRetroaction(evaluation.retroactionFinale, grille);
    if (Object.keys(niveauxExtrait).length === 0) return;
    window.evaluationEnCours.criteres = niveauxExtrait;
    evaluation.criteres = Object.keys(niveauxExtrait).map(critereId => ({
        critereId,
        critereNom: grille.criteres.find(c => c.id === critereId)?.nom || critereId,
        niveauSelectionne: niveauxExtrait[critereId]
    }));
}

function _chargerCartoucheDropdownModif(evaluation) {
    // Charger échelle
    const selectEchelle = document.getElementById('selectEchelle1');
    if (selectEchelle) {
        selectEchelle.value = evaluation.echelleId;
        selectEchelle.dispatchEvent(new Event('change', { bubbles: true }));
    }

    // ÉTAPE 7 : Charger cartouche OU générer critères depuis grille (fallback)
    const selectCartouche = document.getElementById('selectCartoucheEval');
    if (!selectCartouche || !evaluation.grilleId) return false;

    // ✅ CORRIGÉ (31 déc 2025) : Peupler explicitement le dropdown avant de sélectionner
    const cartouches = db.getSync(cle(`cartouches_${evaluation.grilleId}`), []);
    selectCartouche.innerHTML = '<option value="">— Choisir une cartouche —</option>';
    cartouches.forEach(cartouche => {
        const option = document.createElement('option');
        option.value = cartouche.id;
        option.textContent = cartouche.nom || cartouche.id;
        selectCartouche.appendChild(option);
    });

    // Sélectionner la cartouche si elle existe dans l'évaluation
    if (!evaluation.cartoucheId) return false;
    const cartoucheExiste = cartouches.some(c => c.id === evaluation.cartoucheId);
    if (cartoucheExiste) {
        window.poserCartoucheParChargeur(selectCartouche, evaluation.cartoucheId);   // #944
        return true;
    }
    console.warn(`   ⚠️ Cartouche ${evaluation.cartoucheId} non trouvée dans les ${cartouches.length} cartouches`);
    return false;
}

function _appliquerFallbackGrilleManquanteModif(evaluation) {
    const grilles = db.getSync(cle('grillesTemplates'), []);
    const grilleExiste = grilles.some(g => g.id === evaluation.grilleId);
    if (grilleExiste) return;

    if (evaluation.criteres && Array.isArray(evaluation.criteres) && evaluation.criteres.length > 0) {
        _afficherCriteresDepuisEvaluation(evaluation);
    }
    // Afficher la note et le niveau sauvegardés (calculerNote() ne peut pas fonctionner sans grille)
    const noteElem = document.getElementById('noteProduction1');
    const niveauElem = document.getElementById('niveauProduction1');
    if (noteElem && evaluation.noteFinale != null) {
        noteElem.textContent = formaterNotePourcentage(evaluation.noteFinale);
    }
    if (niveauElem && evaluation.niveauFinal) {
        niveauElem.textContent = evaluation.niveauFinal;
    }
}

function _chargerEchelleEtCartoucheModif(evaluation) {
    const cartoucheChargee = _chargerCartoucheDropdownModif(evaluation);

    // FALLBACK : Si pas de cartouche, générer les critères directement depuis la grille
    if (!cartoucheChargee) {
        // Patch §5.6 — promotion afficherCriteresDepuisGrille (session A étape 3)
        window.afficherCriteresDepuisGrille(evaluation.grilleId, evaluation.echelleId);
    }

    _appliquerFallbackGrilleManquanteModif(evaluation);
}

function _chargerStatutsEtBadgesModif(evaluation) {
    // ÉTAPE 8 : Charger statut de remise
    // Partagé avec le chemin de la copie (`verifierEtChargerEvaluationExistante`, #959).
    const selectRemise = document.getElementById('remiseProduction1');
    if (selectRemise) {
        // Les anciens statuts (le chemin de la copie les traduisait seul ; « Modifier » posait une
        // valeur absente du menu, qui se relisait vide à « Enregistrer »).
        const statutMap = { 'non-remis': 'non-recu', 'remis': 'evalue' };
        selectRemise.value = statutMap[evaluation.statutRemise] || evaluation.statutRemise;
        window.mettreAJourPillStatut(selectRemise.value);
        selectRemise.dispatchEvent(new Event('change', { bubbles: true }));
    }

    // Charger statut d'intégrité académique
    const selectIntegrite = document.getElementById('statutIntegrite');
    const notesIntegrite = document.getElementById('notesIntegrite');
    if (selectIntegrite) {
        // #1176 : le choix fait sur cette copie, à l'écran, avant le `change` qui montre le bloc.
        if (typeof window.poserChoixCopieEcran === 'function') window.poserChoixCopieEcran(evaluation.sortCopieNonRecevable);
        selectIntegrite.value = evaluation.statutIntegrite || 'recevable';
        // Lot A, R4 : texte libre, masqué en anonymisation (`poserChampTexteLibre`, modes.js).
        if (notesIntegrite) {
            if (typeof poserChampTexteLibre === 'function') poserChampTexteLibre(notesIntegrite, evaluation.notesIntegrite || '');
            else notesIntegrite.value = evaluation.notesIntegrite || '';
        }
        selectIntegrite.dispatchEvent(new Event('change', { bubbles: true }));
    }

    // Statut « Incomplet ; travail en cours » (25 oct. 2026) — les deux chemins passent ici (#959).
    const travailEnCours = evaluation.travailEnCours === true;
    if (window.evaluationEnCours) {
        if (travailEnCours) window.evaluationEnCours.travailEnCours = true;
        else delete window.evaluationEnCours.travailEnCours;
    }
    if (typeof window.afficherTravailEnCours === 'function') window.afficherTravailEnCours(travailEnCours);

    // Afficher badges jetons
    window.afficherBadgesJetons();
}

// Lot 2 — jumeau de `_restaurerDonneesAlgorithmiquesModif` pour les points analytiques.
function _restaurerPointsAnalytiquesModif(evaluation) {
    Object.entries((evaluation && evaluation.pointsAnalytiques) || {}).forEach(([critereId, pts]) => {
        const champ = document.getElementById(`eval_pts_${critereId}`);
        if (!champ || typeof pts !== 'number') return;
        champ.value = pts;
        champ.dispatchEvent(new Event('input', { bubbles: true }));
    });
}

/**
 * 1.324 (2 janv. 2027, décision de Grégoire : « Oui, mon choix reste ») — LES NIVEAUX CHOISIS À LA MAIN pour un
 * critère algorithmique, lus dans l'évaluation enregistrée. La trace d'un tel choix est l'écart entre
 * `criteres[].niveauSelectionne` et `donneesAlgorithmiques[id].niveau`, le niveau calculé (même lecture que
 * `noteDuCalculActuel`, evaluation-calcul.js). Un choix égal au niveau calculé ne laisse aucune trace.
 */
function _niveauxChoisisALaMainModif(evaluation) {
    const choisis = {};
    (Array.isArray(evaluation.criteres) ? evaluation.criteres : []).forEach(c => {
        const d = c && evaluation.donneesAlgorithmiques[c.critereId];
        if (d && d.niveau && c.niveauSelectionne && String(d.niveau) !== String(c.niveauSelectionne)) choisis[c.critereId] = c.niveauSelectionne;
    });
    return choisis;
}

/**
 * Le recalcul de l'ouverture vide le menu (il le fait après toute saisie d'erreurs ou de mots, pour que la note
 * suive le pourcentage exact). À l'ouverture, personne n'a rien saisi : le niveau choisi à la main revient, et
 * la note avec lui. Avant : rouvrir une copie non verrouillée effaçait ce choix et réécrivait la note
 * (verdict de la 1.323.0, § 4 du rapport : 80 devenait 82,33 sans un geste).
 */
function _reposerNiveauChoisiALaMainModif(critereId, niveau) {
    const menu = niveau ? document.getElementById(`eval_${critereId}`) : null;
    if (!menu || menu.value === niveau) return;
    menu.value = niveau;
    if (menu.value !== niveau) return;   // ce niveau n'est plus dans l'échelle : le calcul reste
    menu.dispatchEvent(new Event('change', { bubbles: true }));
}

function _restaurerDonneesAlgorithmiquesModif(evaluation) {
    if (!evaluation.donneesAlgorithmiques || Object.keys(evaluation.donneesAlgorithmiques).length === 0) return;
    const choisisALaMain = _niveauxChoisisALaMainModif(evaluation);

    Object.keys(evaluation.donneesAlgorithmiques).forEach(critereId => {
        const donnees = evaluation.donneesAlgorithmiques[critereId];

        // Restaurer le champ des codes (catégories)
        if (donnees.codes && Array.isArray(donnees.codes)) {
            const inputCategories = document.getElementById(`eval_categories_${critereId}`);
            if (inputCategories) inputCategories.value = donnees.codes.join(';');
        }
        // Restaurer le champ du nombre de mots
        if (donnees.mots !== undefined) {
            const inputMots = document.getElementById(`eval_mots_${critereId}`);
            if (inputMots) inputMots.value = donnees.mots;
        }
        // Restaurer le champ d'erreurs (mode simple sans catégorisation). #1034 — repli sur
        // `totalErreurs`, comme le jumeau `verifierEtChargerEvaluationExistante` : le calcul en
        // mode catégories n'écrit pas `erreurs`.
        const nbErreurs = donnees.erreurs !== undefined ? donnees.erreurs : donnees.totalErreurs;
        if (nbErreurs !== undefined) {
            const inputErreurs = document.getElementById(`eval_erreurs_${critereId}`);
            if (inputErreurs) window.poserErreursDuChamp(inputErreurs, nbErreurs, donnees.sommePonderee, { enregistree: true });   // 21 oct. 2026
        }

        // Déclencher le recalcul pour afficher les résultats (attendre que le DOM soit prêt)
        setTimeout(() => {
            const inputCategories = document.getElementById(`eval_categories_${critereId}`);
            const inputErreurs = document.getElementById(`eval_erreurs_${critereId}`);
            if (inputCategories) {
                inputCategories.dispatchEvent(new Event('input', { bubbles: true }));
            } else if (inputErreurs) {
                inputErreurs.dispatchEvent(new Event('input', { bubbles: true }));
            }
            _reposerNiveauChoisiALaMainModif(critereId, choisisALaMain[critereId]);
        }, 100);
    });
}

/**
 * Attend que le PREMIER critère de l'évaluation soit rendu dans la palette — son élément de
 * saisie, QUEL QUE SOIT SON TYPE : le menu de niveaux (`#eval_<id>`, holistique ou
 * algorithmique) ou le champ de points (`#eval_pts_<id>`, analytique).
 *
 * ⚠ RÉGRESSION DU LOT 3, trouvée par Grégoire à l'écran le 4 septembre 2026 : cette attente
 * (alors une fermeture de `modifierEvaluation`, `attendreSelectsCriteres`) n'attendait que le
 * <select>. Avant le lot 3, un critère analytique n'entrait jamais dans `criteres[]`, le premier
 * était toujours holistique ou algorithmique, et le select existait. Depuis, sur une grille
 * entièrement analytique, le premier critère est analytique → 3 s → rejet → le `catch` de
 * `modifierEvaluation` affichait « Impossible de charger l'évaluation : Timeout génération
 * selects critères », et les étapes 13-14 (indicateur, verrouillage) ne s'exécutaient jamais :
 * c'est le cadenas absent. Deux symptômes, une cause.
 *
 * #652 (16 sept. 2026) — elle guettait le PREMIER critère enregistré. Si la grille a été modifiée
 * depuis et que ce critère en est sorti, les autres cartes étaient rendues mais l'attente expirait :
 * « Erreur de chargement », aucun niveau restauré (rapport de Grégoire du 31 août, 13 h 57 ; spec
 * WebKit evaluation-652). Elle guette maintenant N'IMPORTE LEQUEL des critères enregistrés ; et si
 * aucun n'est rendu mais que des cartes le sont au bout du délai, la grille est là : on continue.
 * Rend `true` quand l'élément est là, `false` sans critère, rejette après 3 secondes sans carte.
 */
function _attendreSaisiePremierCritereModif(evaluation) {
    return new Promise((resolve, reject) => {
        if (!evaluation.criteres || evaluation.criteres.length === 0) {
            console.warn('⚠️ Aucun critère à charger');
            resolve(false); // Pas de critères, mais pas une erreur
            return;
        }

        let tentatives = 0;
        const maxTentatives = 30; // 3 secondes max
        const ids = evaluation.criteres.map(c => c && c.critereId).filter(Boolean);

        const intervalle = setInterval(() => {
            tentatives++;
            const saisie = ids.some(id => document.getElementById(`eval_${id}`) || document.getElementById(`eval_pts_${id}`));

            if (saisie) {
                clearInterval(intervalle);
                resolve(true);
            } else if (tentatives >= maxTentatives && document.querySelector('#listeCriteresGrille1 .eval-critere-carte')) {
                clearInterval(intervalle);
                console.warn('⚠️ Aucun critère enregistré n\'est dans la grille rendue : ouverture sur la grille actuelle');
                resolve(true);
            } else if (tentatives >= maxTentatives) {
                clearInterval(intervalle);
                console.error('❌ Timeout : le premier critère n\'est pas rendu (ni menu de niveaux, ni champ de points)');
                console.error('Contenu listeCriteresGrille1:', document.getElementById('listeCriteresGrille1')?.innerHTML.substring(0, 200));
                reject(new Error('Timeout : les critères de la grille ne sont pas rendus'));
            }
        }, 100);
    });
}

async function _chargerValeursEtAlgoModif(evaluation, attendreSaisiePremierCritere) {
    // ÉTAPE 9 : Attendre que le premier critère soit rendu (menu OU champ de points)
    const criteresGeneres = await attendreSaisiePremierCritere(evaluation);

    if (!criteresGeneres || !evaluation.criteres || !Array.isArray(evaluation.criteres)) return;

    // ÉTAPE 10 : Charger les valeurs des critères
    evaluation.criteres.forEach(critere => {
        // Un critère analytique n'a pas de menu : ses points reviennent à l'étape 10.5
        // (`_restaurerPointsAnalytiquesModif`), et son niveau se redéduit au calcul.
        if (typeof critere.points === 'number') return;
        const selectId = `eval_${critere.critereId}`;
        const selectCritere = document.getElementById(selectId);
        if (selectCritere) {
            selectCritere.value = critere.niveauSelectionne;
            selectCritere.dispatchEvent(new Event('change', { bubbles: true }));
        } else {
            console.warn(`  ⚠️ Select non trouvé pour critère ${critere.critereId}`);
        }
    });

    // ÉTAPE 10.5 : Restaurer les données algorithmiques (français écrit)
    _restaurerDonneesAlgorithmiquesModif(evaluation);
    _restaurerPointsAnalytiquesModif(evaluation);   // lot 2

    // Forcer le recalcul de la note après restauration données algorithmiques
    setTimeout(() => {
        // Patch §5.6 — promotion calculerNote vers evaluation-calcul.js (session B étape 3)
        if (typeof window.calculerNote === 'function') window.calculerNote();
    }, 200);
}

function _chargerOptionsEtRetroactionModif(evaluation) {
    // ÉTAPE 11 : Charger les options d'affichage
    // 🔧 FIX (24 fév 2026) : Les checkboxes sont toujours cochées par défaut au chargement.
    // L'utilisateur peut les décocher manuellement. cocherOptionsParDefaut() coche tout
    // ET applique la préférence de pratique pour le radio affichageNote.
    cocherOptionsParDefaut();

    // ÉTAPE 12 : Charger la rétroaction finale (anonymisation si mode Anonymisé)
    const retroaction = document.getElementById('retroactionFinale1');
    if (retroaction) {
        const texteRetroaction = typeof anonymiserTexteRetroaction === 'function'
            ? anonymiserTexteRetroaction(evaluation.retroactionFinale || '', evaluation.etudiantDA)
            : (evaluation.retroactionFinale || '');
        retroaction.value = texteRetroaction;
    }
    // #961 (D7) — la marque (ou la question due, R2) revient avec le texte (jumeau de la copie).
    if (typeof window.preparerRetroactionEnregistree === 'function') window.preparerRetroactionEnregistree(evaluation);
    // Lot « Un mot pour ton étudiant·e » — le mot revient aussi (jumeau du chargeur de la copie).
    if (typeof window.poserMotPourEtudiant === 'function') window.poserMotPourEtudiant(evaluation);
}

function _gererIndicateurEtVerrouillageModif(evaluation, estVerrouillee) {
    // ÉTAPE 13 : Afficher indicateur de mode modification
    afficherIndicateurModeModification(evaluation);

    // ÉTAPE 14 : Gérer le verrouillage
    afficherOuMasquerBoutonVerrouillage(true, estVerrouillee);
    if (estVerrouillee) {
        desactiverFormulaireEvaluation(true);
        notifications.succes('Évaluation chargée en lecture seule (verrouillée)');
    } else {
        // #926 (20 sept. 2026) — le panneau Paramètres est du HTML statique : il garde l'état du DERNIER chargement.
        // Après « Consulter » une verrouillée, « Consulter » une non verrouillée ouvrait le cadenas sur un
        // « Enregistrer » resté éteint — l'évaluation ne pouvait plus être enregistrée, donc jamais comptée.
        desactiverFormulaireEvaluation(false);
        notifications.succes('Évaluation chargée - Tu peux maintenant la modifier');
    }
}

function _afficherBoutonEditerFichierModif() {
    const btnEditer = document.getElementById('btnEditerFichierEval');
    if (!btnEditer) return;
    const fichierDispo = (typeof travauxVisionneuse !== 'undefined' && typeof travauxVisionneuse.getFichierActuel === 'function')
        ? travauxVisionneuse.getFichierActuel() : null;
    if (fichierDispo) {
        btnEditer.classList.remove('u-hide');
    } else {
        btnEditer.classList.add('u-hide');
    }
}

async function _ouvrirVueCoteACoteModif(evaluation, enModeEvaluer) {
    // ÉTAPE 17 : Seulement en standalone (pas quand le fichier est déjà dans la visionneuse en mode évaluer)
    if (enModeEvaluer || typeof travauxStockage === 'undefined' || typeof travauxUI === 'undefined') return;
    try {
        const fichierCote = (typeof travauxResolution !== 'undefined')
            ? travauxResolution.trouverFichierPourEvaluation(evaluation) : null;
        if (!fichierCote) return;
        const conteneurGrille = document.getElementById('listeCriteresGrille1')?.closest('.form-group') || document.getElementById('listeCriteresGrille1');
        if (conteneurGrille) {
            await travauxUI.ouvrirVueCoteACote(fichierCote.id, conteneurGrille);
        }
    } catch (e) {
        console.warn('⚠️ Ouverture du travail ignorée:', e.message);
    }
}

/**
 * Sauvegarde une évaluation modifiée (écrase l'ancienne)
 * Appelée à la place de sauvegarderEvaluation() si on modifie une évaluation existante
 */
// Helpers privés _Mod pour sauvegarderEvaluationModifiee (extraction étape 4 — éclatement cyc 58 → cyc ≤ 30)
// Note : helpers dupliqués depuis evaluation-sauvegarde.js _Sauv (pattern profil-etudiant —
// duplication intra-IIFE préférée à consolidation cross-IIFE qui exigerait promotion window.X).

function _lireEntreesFormulaireMod() {
    const ec = window.evaluationEnCours;
    return {
        etudiantDA: document.getElementById('selectEtudiantEval').value || (ec && ec.etudiantDA) || '',
        productionId: document.getElementById('selectProduction1').value || (ec && ec.productionId) || '',
        grilleId: document.getElementById('selectGrille1').value || (ec && ec.grilleId) || ''
    };
}

function _validerReferencesMod(etudiant, production, grille, etudiantDA, productionId, grilleId) {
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

function _validerReferencesNonDemoMod(productionId, grilleId) {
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
 * #674 — LA PORTE DE L'ENREGISTREMENT, côté modification : même patron que
 * `_validerReferencesMod`, même règle que `_validerPorteeSauv` (evaluation-sauvegarde.js).
 * La règle et le message vivent dans `evaluation-calcul.js` (`verifierPorteeAvantSauvegarde`).
 */
function _validerPorteeMod() {
    if (typeof window.verifierPorteeAvantSauvegarde !== 'function') return true;
    return window.verifierPorteeAvantSauvegarde();
}

function _collecterCriteresMod(grille) {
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

function _extraireProprietesJetons(evalExistante) {
    return {
        jetonRepriseCibleeApplique: evalExistante.jetonRepriseCibleeApplique,
        repriseDeIdCiblee: evalExistante.repriseDeIdCiblee,
        critereRepriseCiblee: evalExistante.critereRepriseCiblee,
        plafondNoteCiblee: evalExistante.plafondNoteCiblee,
        dateApplicationJetonRepriseCiblee: evalExistante.dateApplicationJetonRepriseCiblee,
        jetonDelaiApplique: evalExistante.jetonDelaiApplique,
        dateEcheanceOriginale: evalExistante.dateEcheanceOriginale,
        nombreJoursDelai: evalExistante.nombreJoursDelai,
        dateApplicationJetonDelai: evalExistante.dateApplicationJetonDelai,
        repriseDeId: evalExistante.repriseDeId,
        dateApplicationJetonReprise: evalExistante.dateApplicationJetonReprise,
        remplaceeParId: evalExistante.remplaceeParId,
        dateRemplacement: evalExistante.dateRemplacement,
        archivee: evalExistante.archivee,
        dateArchivage: evalExistante.dateArchivage
    };
}

/** #1176 : le choix fait sur la copie non recevable, tel que l'écran le porte (evaluation-sauvegarde.js), ou rien. */
function _poserChoixCopieDeLEcran(evaluation) {
    if (typeof window.poserChoixCopieNonRecevable !== 'function') return;
    window.poserChoixCopieNonRecevable(evaluation, window.lireChoixCopieNonRecevableEcran());
}

function _lireChampsDOMMod(maintenant) {
    const champs = {
        echelleId: document.getElementById('selectEchelle1').value,
        cartoucheId: document.getElementById('selectCartoucheEval').value,
        dateModification: maintenant.toISOString(),
        heureModification: maintenant.toLocaleTimeString('fr-CA', { hour: '2-digit', minute: '2-digit' }),
        statutRemise: document.getElementById('remiseProduction1').value,
        statutIntegrite: document.getElementById('statutIntegrite').value || 'recevable',
        notesIntegrite: document.getElementById('notesIntegrite').value || '',
        // #572, quatrième site (2 sept. 2026) — LA VALEUR CALCULÉE EST LA SOURCE. Ce
        // chemin (modification d'une évaluation existante) relisait l'écran : un
        // rendu arrondi (`toFixed(1)`) redevenait la note stockée, et un affichage
        // « -- » (rendu différé, #321) écrivait 0 par-dessus une vraie note. Les deux
        // effets ont été reproduits avant correction. Même patron que les trois sœurs.
        noteFinale: (typeof window.noteCalculeeCourante === 'number') ? window.noteCalculeeCourante : 0,
        ponderationCouverte: (window.porteeCalculeeCourante && typeof window.porteeCalculeeCourante.ponderationCouverte === 'number') ? window.porteeCalculeeCourante.ponderationCouverte : null,   // #674 — la portée voyage avec la note
        niveauFinal: document.getElementById('niveauProduction1').textContent,
        retroactionFinale: document.getElementById('retroactionFinale1').value,
        retroactionReecrite: (typeof window.marqueRetroactionAEcrire === 'function') ? window.marqueRetroactionAEcrire() : false   // #961
    };
    // #961 R2 — question du stock sans réponse : la clé reste absente.
    if (champs.retroactionReecrite === undefined) delete champs.retroactionReecrite;
    // Lot A, R4 : notes d'intégrité masquées en anonymisation — la fusion garde celles de la base.
    if (typeof champMasqueAnonymisation === 'function'
        && champMasqueAnonymisation(document.getElementById('notesIntegrite'))) delete champs.notesIntegrite;
    return champs;
}

function _lireOptionsAffichageMod() {
    return {
        description: document.getElementById('afficherDescription1').checked,
        objectif: document.getElementById('afficherObjectif1').checked,
        tache: document.getElementById('afficherTache1').checked,
        adresse: document.getElementById('afficherAdresse1').checked,
        contexte: document.getElementById('afficherContexte1').checked,
        affichageNote: document.querySelector('input[name="affichageNote1"]:checked')?.value || 'complet'
    };
}

function _marquerModificationJournalMod(evalModifiee, dureeMs) {
    if (typeof Journal === 'undefined') return;
    Journal.capturerFinEvaluation(evalModifiee, dureeMs);
    const jrnl = evalModifiee.journal;
    if (!jrnl || jrnl.length === 0) return;
    // Trouver la dernière entrée evaluation_fin et ajouter le flag modification
    for (let ji = jrnl.length - 1; ji >= 0; ji--) {
        if (jrnl[ji].action === Journal.ACTIONS.EVALUATION_FIN) {
            jrnl[ji].details.modification = true;
            break;
        }
    }
}

function _traiterPostRepriseMod(evaluations, indexEval, evaluationId) {
    if (!window._snapshotAvantModifRemplacee || window._snapshotAvantModifRemplacee.evalId !== evaluationId) return;
    const snapshot = window._snapshotAvantModifRemplacee;
    const apres = {
        statutIntegrite: evaluations[indexEval].statutIntegrite,
        noteFinale: evaluations[indexEval].noteFinale,
        niveauFinal: evaluations[indexEval].niveauFinal,
        criteres: (evaluations[indexEval].criteres || []).map(function(c) {
            return { critereId: c.critereId, niveau: c.niveauSelectionne };
        })
    };
    if (typeof Journal !== 'undefined') {
        Journal.ajouterEntree(evaluations[indexEval],
            Journal.ACTIONS.MODIFICATION_POST_REPRISE,
            { avant: snapshot.avant, apres: apres });
    }
    evaluations[indexEval].verrouillee = true;
    sauvegarderDonneesSelonMode('evaluationsSauvegardees', evaluations);
    window._snapshotAvantModifRemplacee = null;
}

function _ajouterCadenasBadgesMod() {
    [
        document.querySelector('.annot-badge.actif'),
        document.querySelector('#travaux-badge-fichier-actif .annot-badge')
    ].forEach(badge => {
        if (!badge) return;
        let verrou = badge.querySelector('.travaux-badge-verrou');
        if (!verrou) {
            verrou = document.createElement('span');
            verrou.className = 'travaux-badge-verrou';
            verrou.title = 'Évaluation verrouillée';
            verrou.innerHTML = '<img src="icons/luciole/verrouille.svg" alt="" class="btn-inline-icon">';
            badge.appendChild(verrou);
        }
    });
}

function _postSauvegardeMod(evalModifiee) {
    notifications.succes(messageVerrouEvaluation(evalModifiee, true));   // lot C — le seul message du geste
    window.mesurerGeste?.('Évaluation verrouillée');

    if (typeof travauxUI !== 'undefined' && travauxUI.arreterChrono) {
        travauxUI.arreterChrono();
    }

    window.majBadgesApresEvaluation(evalModifiee);
    _ajouterCadenasBadgesMod();

    // L'évaluation est enregistrée ET verrouillée (verrouillee:true). On CONSERVE
    // idModification : le cadenas de la palette en a besoin pour (dé)verrouiller
    // (basculerVerrouillageEvaluationCourante), et un nouvel « Enregistrer »
    // repasse correctement par le chemin modification.
    if (window.evaluationEnCours) window.evaluationEnCours.verrouillee = true;

    const indicateurModif = document.getElementById('indicateurModeModification');
    if (indicateurModif) indicateurModif.classList.add('u-hide');

    // Refléter l'état verrouillé : cadenas FERMÉ + formulaire en lecture seule.
    // Avant, on masquait le cadenas (afficher=false), si bien qu'après une
    // sauvegarde le cadenas ouvert disparaissait sans cadenas fermé pour rouvrir.
    afficherOuMasquerBoutonVerrouillage(true, true);
    if (typeof desactiverFormulaireEvaluation === 'function') {
        desactiverFormulaireEvaluation(true);
    }

    if (typeof calculerEtStockerIndicesCP === 'function') {
        calculerEtStockerIndicesCP();
    }
    if (typeof initialiserListeEvaluations === 'function') {
        setTimeout(() => initialiserListeEvaluations(), 150);
    }
}

function sauvegarderEvaluationModifiee() {
    // Annuler le debounce auto-save (la sauvegarde manuelle prend le relais) — Patch §5.6 fix #109 (étape 4)
    window._annulerAutoSaveEnAttente();   // #1145 — l'instantané part avec le minuteur

    const evaluationId = window.evaluationEnCours?.idModification;
    if (!evaluationId) {
        // Pas en mode modification, utiliser la sauvegarde normale
        window.sauvegarderEvaluation();
        return;
    }

    // CORRECTION: Lire TOUTES les évaluations (pas seulement celles du cours actif)
    let evaluations = db.getSync(cle('evaluationsSauvegardees'), []);
    const indexEval = evaluations.findIndex(e => e.id === evaluationId);
    if (indexEval === -1) {
        notifications.erreur('Erreur', 'Évaluation introuvable');
        return;
    }

    // Vérifier que l'évaluation n'est pas verrouillée
    // Exception : modification post-reprise autorisée via _snapshotAvantModifRemplacee
    // (Lot du 9 nov. 2026 : l'instantané de CETTE évaluation, pas celui d'une autre.)
    if (evaluations[indexEval].verrouillee && !originaleDeverrouilleeExpres(evaluations[indexEval])) {
        notifications.erreur('Évaluation verrouillée', 'Impossible de modifier une évaluation verrouillée');
        return;
    }

    const { etudiantDA, productionId, grilleId } = _lireEntreesFormulaireMod();
    const etudiants = obtenirDonneesSelonMode('groupeEtudiants');
    const etudiant = etudiants.find(e => e.da === etudiantDA);
    const productions = obtenirDonneesSelonMode('productions');
    const production = productions.find(p => p.id === productionId);
    const grilles = db.getSync(cle('grillesTemplates'), []);
    const grille = grilles.find(g => g.id === grilleId);

    if (!_validerReferencesMod(etudiant, production, grille, etudiantDA, productionId, grilleId)) return;
    if (!_validerReferencesNonDemoMod(productionId, grilleId)) return;

    // Fix #110 v3 (restauré 24 mai 2026) : forcer recalcul algo depuis le DOM
    // avant collecte, sinon donneesAlgorithmiques peut être stale.
    if (typeof window._forcerRecalculAlgorithmiqueAvantSauvegarde === 'function') {
        window._forcerRecalculAlgorithmiqueAvantSauvegarde(grille);
    }

    // #674 — après le recalcul algorithmique, avant toute collecte (cf. evaluation-sauvegarde.js).
    if (!_validerPorteeMod()) return;

    const criteres = _collecterCriteresMod(grille);
    const maintenant = new Date();
    const proprietesJetons = _extraireProprietesJetons(evaluations[indexEval]);
    const avantEcriture = evaluations[indexEval];   // lot C — rendu sur un échec (R4 du lot B)

    evaluations[indexEval] = Object.assign({},
        evaluations[indexEval], // Garder l'ID et la date originale
        {
            etudiantDA: etudiantDA,
            etudiantNom: etudiant ? `${etudiant.prenom} ${etudiant.nom}` : '',
            groupe: etudiant ? etudiant.groupe : '',
            productionId: productionId,
            productionNom: production ? (production.titre || production.nom) : '',
            grilleId: grilleId,
            grilleNom: grille ? grille.nom : '',
            criteres: criteres.concat(window.criteresHorsGrille(evaluations[indexEval], grille)),   // #652 — conservés
            optionsAffichage: _lireOptionsAffichageMod(),
            // #1142 (23 oct. 2026) — des COPIES. L'objet même du pivot rangé dans la base (le cache mémoire
            // de `db` au-delà de 25 Ki) : le calcul suivant — celui que la copie SUIVANTE déclenche à la
            // bascule — réécrivait cette évaluation verrouillée en place, sans « Enregistrer », sans verrou,
            // sans toucher la phrase ni la note. Mesuré au banc `compte-erreurs-autre-copie-1142`.
            donneesAlgorithmiques: JSON.parse(JSON.stringify(evaluationEnCours.donneesAlgorithmiques || {})),
            pointsAnalytiques: JSON.parse(JSON.stringify(evaluationEnCours.pointsAnalytiques || {})),   // lot 2
            verrouillee: true
        },
        _lireChampsDOMMod(maintenant),
        proprietesJetons // Préserver toutes les propriétés de jetons en dernier
    );
    delete evaluations[indexEval].verrouAReprendre;   // #1064 — verrouillée : plus de verrou à reprendre
    // #1176 : le choix fait sur la copie, ou rien (elle suit la règle de sa pratique) — un choix ancien ne survit pas.
    _poserChoixCopieDeLEcran(evaluations[indexEval]);
    // Lot « Un mot pour ton étudiant·e » — le mot de cette copie, s'il lui appartient (masqué : la base garde le sien).
    if (typeof window.enregistrerMotDeLaCopie === 'function') {
        window.enregistrerMotDeLaCopie(evaluations[indexEval], { etudiantDA: etudiantDA, productionId: productionId });
    }

    // Lot A de la 1.275 : plus de relevé `actionsRLO` écrit ici ; les tampons se comptent en direct (traces-apprentissage.js).

    // Persister la durée d'évaluation (modification)
    const dureeMsModif = (typeof travauxUI !== 'undefined' && travauxUI.getDureeMs)
        ? travauxUI.getDureeMs() : null;
    if (dureeMsModif) evaluations[indexEval].dureeEvaluation = Math.round(dureeMsModif / 1000);

    _marquerModificationJournalMod(evaluations[indexEval], dureeMsModif);

    // Lot B de l'enregistrement (#618) : le message ne part que sur une écriture réelle ;
    // l'échec, c'est le témoin commun qui le dit. Lot C : ce geste est le verrouillage, et le
    // tableau lu — peut-être l'objet du cache mémoire de `db` — reprend l'évaluation d'avant :
    // l'enregistrement automatique suivant n'écrira pas un verrou que l'écran ne montre pas.
    if (sauvegarderDonneesSelonMode('evaluationsSauvegardees', evaluations,
        { geste: 'Verrouillage de l\'évaluation' }) !== true) {
        evaluations[indexEval] = avantEcriture;
        return;
    }

    _traiterPostRepriseMod(evaluations, indexEval, evaluationId);
    _postSauvegardeMod(evaluations[indexEval]);
}

/**
 * Affiche un indicateur visuel indiquant qu'on est en mode modification d'une évaluation
 * @param {Object} evaluation - L'évaluation en cours de modification
 */
function afficherIndicateurModeModification(evaluation) {
    // Chercher si l'indicateur existe déjà
    let indicateur = document.getElementById('indicateurModeModification');

    if (!indicateur) {
        // Créer l'indicateur
        indicateur = document.createElement('div');
        indicateur.id = 'indicateurModeModification';
        indicateur.style.cssText = `
            background: linear-gradient(135deg, #ff9800 0%, #f57c00 100%);
            color: white;
            padding: 15px 20px;
            margin: 15px 0;
            border-radius: 8px;
            border-left: 5px solid var(--orange-accent);
            box-shadow: 0 2px 8px rgba(0,0,0,0.15);
            font-weight: 500;
            display: flex;
            align-items: center;
            gap: 10px;
        `;

        // Insérer l'indicateur au début du formulaire d'évaluation
        const conteneurForm = document.querySelector('#evaluations-saisie .contenu');
        if (conteneurForm) {
            conteneurForm.insertBefore(indicateur, conteneurForm.firstChild);
        }
    }

    // Mettre à jour le contenu
    const dateEval = evaluation.dateEvaluation ? new Date(evaluation.dateEvaluation).toLocaleString('fr-CA') : 'Inconnue';
    indicateur.innerHTML = `
        <div class="u-flex-1">
            <strong>MODE MODIFICATION</strong><br>
            <span style="font-size: var(--taille-controle); opacity: 0.95;">
                Tu modifies l'évaluation de <strong>${echapperHtml(evaluation.etudiantNom)}</strong>
                pour <strong>${echapperHtml(evaluation.productionNom)}</strong><br>
                Évaluation initiale : ${dateEval}
            </span>
        </div>
    `;

    indicateur.classList.remove('u-hide');
}

/* #557 (28 août 2026) — `supprimerEvaluation` A ÉTÉ RETIRÉE D'ICI.
 *
 * Ce module en portait une seconde définition, sans la restauration de
 * l'originale d'une reprise (correctif du 8 juin) ni la tolérance aux
 * évaluations orphelines verrouillées (correctif du 16 mars). `evaluation.js`
 * étant chargé APRÈS `liste-evaluations.js`, c'est cette version-là qui gagnait
 * `window` : supprimer une reprise depuis le profil étudiant laissait son
 * originale « remplacée » à jamais.
 * ⮕ La définition unique vit dans `liste-evaluations.js`, et elle a absorbé les
 * deux apports de celle-ci : la garde « évaluation introuvable » et la
 * confirmation qui nomme l'étudiant·e et la production.
 * ⮕ Même mécanique que les doublons retirés par #575 (`trierListeEvaluations`,
 * `rechargerFiltreProduction`) : quand deux fichiers posent le même `window.X`,
 * c'est le dernier chargé qui gagne, en silence.
 * Les appels de ce fichier (`confirmerSuppressionEvaluationSidebar`) résolvent
 * désormais vers le global posé par `liste-evaluations.js`, chargé avant.
 */

/**
 * Applique un jeton de délai depuis la sidebar (pendant l'édition)
 */
// Issue 3 (#489, 15 oct. 2026) : sans appelant vivant non plus (`#boutonJetonDelai` absent d'index.html) ;
// hors du lot, qui ne retire que la Banque et les verrous. Sa jumelle « reprise » est partie avec la Banque.
function appliquerJetonDelaiDepuisSidebar() {
    // Vérifier qu'on est en train de modifier une évaluation
    if (!window.evaluationEnCours || !window.evaluationEnCours.idModification) {
        notifications.erreur('Erreur', 'Tu dois charger une évaluation existante pour appliquer un jeton de délai');
        return;
    }

    const evaluationId = window.evaluationEnCours.idModification;

    // Appliquer le jeton via le module evaluation-jetons.js
    if (typeof appliquerJetonDelai === 'function') {
        const succes = appliquerJetonDelai(evaluationId);
        if (succes) {
            // Masquer le bouton et afficher le badge
            const bouton = document.getElementById('boutonJetonDelai');
            if (bouton) bouton.classList.add('u-hide');
            window.afficherBadgesJetons();
        }
    } else {
        console.error('❌ Fonction appliquerJetonDelai non disponible');
        notifications.erreur('Erreur', 'Module jetons non disponible');
    }
}

/* ===============================
   SYSTÈME DE VERROUILLAGE
   =============================== */

/**
 * Tableau de notation (9 nov. 2026) — CE QUE DIT LE FORMULAIRE D'UN RÉSULTAT SAISI SANS GRILLE. Il n'a ni grille
 * ni critères : le formulaire ne peut ni l'afficher ni le modifier. Mots validés par Grégoire, mot pour mot (9 nov. 2026) ;
 * le chemin suit la sous-section du tableau (11 nov. 2026).
 */
function _direResultatSansGrille() {
    notifications.info('Résultat saisi sans grille',
        'Cette production a été évaluée dans Évaluation › Tableau de notation. C\'est là que tu changes son résultat.');
}

/**
 * « Verrouiller » n'a rien à verrouiller sur le formulaire vidé d'un résultat sans grille (Cowork, 9 nov. 2026) : masqué.
 * Avant, il restait visible et répondait « Impossible de modifier une évaluation verrouillée ». Tout autre chargement
 * du formulaire le remontre (`afficherOuMasquerBoutonVerrouillage`).
 */
function _masquerVerrouDuFormulaire(masquer) {
    const bouton = document.getElementById('btnVerrouillerEvaluation');
    if (bouton) bouton.classList.toggle('u-hide', !!masquer);
}

/** Le formulaire rencontre un résultat sans grille (élève et production choisis) : verrouillé, sans cadenas ni bouton de verrou, et il le dit. */
function _formulaireSurResultatSansGrille() {
    afficherOuMasquerBoutonVerrouillage(false);
    _masquerVerrouDuFormulaire(true);
    desactiverFormulaireEvaluation(true);
    _direResultatSansGrille();
}

/**
 * Lot C de l'enregistrement (D1, Grégoire, 26 sept. 2026) — UNE SEULE PORTE POUR LE VERROU.
 * « Verrouiller » (le bouton du panneau Paramètres) appelle cette fonction, et elle seule ; le
 * bouton de la palette Annotation (24 oct. 2026) y passe aussi (`basculerVerrouDepuisAnnotation`).
 * Le cadenas sans texte de l'en-tête (`btnVerrouPalette`) est retiré le 2 nov. 2026 (une seule forme) :
 *   · évaluation non verrouillée, ou pas encore créée → `sauvegarderEvaluation`, qui fait les
 *     vérifications (références, échelle résolue #697, portée #674), crée l'évaluation au besoin
 *     et la verrouille. Le cadenas verrouillait sans rien vérifier : ce raccourci est fermé ;
 *   · évaluation verrouillée → la déverrouiller, sans vérification : elle ne compte plus dans la
 *     note jusqu'à ce qu'on la reverrouille (`evaluationEntreDansLaNote`, pratique-registre.js).
 * Les badges de la barre latérale et de la barre d'outils (`.travaux-badge-verrou`) montrent l'état
 * et ne se cliquent pas. La Liste n'a pas de cadenas. Les autres verrous (Banque d'évaluations,
 * verrouillage en lot, verrouillage individuel), sans appelant vivant, sont retirés (#489, 15 oct. 2026).
 */
function basculerVerrouillageEvaluationCourante() {
    const evaluationId = window.evaluationEnCours?.idModification;

    // CORRECTION: Lire TOUTES les évaluations (pas seulement celles du cours actif)
    let evaluations = db.getSync(cle('evaluationsSauvegardees'), []);
    const index = evaluationId ? evaluations.findIndex(e => e.id === evaluationId) : -1;

    // Lot du 9 nov. 2026 — une originale remplacée, ouverte en lecture seule : « Déverrouiller » la rend
    // modifiable exprès, qu'elle soit verrouillée en base ou non.
    if (index !== -1 && estOriginaleRemplacee(evaluations[index]) && !originaleDeverrouilleeExpres(evaluations[index])) {
        _deverrouillerOriginaleExpres(evaluations, index);
        return;
    }

    // Verrouiller : la porte de l'enregistrement, avec ses vérifications. Pas d'évaluation connue
    // (copie neuve, id perdu) : elle retrouve l'existante par l'élève et la production.
    if (index === -1 || evaluations[index].verrouillee !== true) {
        window.sauvegarderEvaluation();
        return;
    }

    _deverrouillerEvaluation(evaluations, index);
}

/* ===============================
   LOT DU 9 NOV. 2026 — L'ORIGINALE REMPLACÉE S'OUVRE EN LECTURE SEULE
   ===============================
   Décision de Grégoire (9 nov., 9 h 04, en Cowork) : une originale remplacée par une reprise s'ouvre en
   lecture seule, comme une copie verrouillée, même si elle n'est pas verrouillée en base. Rien n'est écrit
   dans ses données pour ça : la lecture seule se décide à l'ouverture. Pour la corriger, on la déverrouille
   exprès (« Déverrouiller », ou « Modifier l'évaluation » sur sa ligne de la Liste) ; ce qu'on y change
   s'écrit alors sur ELLE, et « Verrouiller » le trace au journal (modification après reprise).
   AVANT : l'enregistrement automatique écrivait l'évaluation EN VIGUEUR du couple élève-production — la
   reprise — et non celle qui était ouverte.
   « Déverrouillée exprès » = l'instantané d'avant modification (`_snapshotAvantModifRemplacee`) porte son
   id : un seul état, celui que « Verrouiller » consomme pour le journal. Toute autre ouverture l'efface
   (`_oublierDeverrouillageExpres`, dans `modifierEvaluation`). Doublon réconcilié (#360) compris : il porte
   `remplaceeParId`, et ne compte nulle part. */

/** L'évaluation est-elle une originale remplacée (par une reprise, ou un doublon réconcilié) ? */
function estOriginaleRemplacee(evaluation) {
    return !!(evaluation && evaluation.remplaceeParId);
}

/** L'enseignant l'a-t-il déverrouillée exprès dans ce formulaire ? */
function originaleDeverrouilleeExpres(evaluation) {
    const instantane = window._snapshotAvantModifRemplacee;
    return !!(evaluation && instantane && instantane.evalId === evaluation.id);
}

/** La règle de l'ouverture et des écrivains : verrouillée en base, ou originale remplacée non déverrouillée exprès. */
function evaluationEnLectureSeule(evaluation) {
    if (!evaluation) return false;
    if (evaluation.verrouillee === true) return true;
    return estOriginaleRemplacee(evaluation) && !originaleDeverrouilleeExpres(evaluation);
}

/** L'instantané d'avant modification, que « Verrouiller » journalise (`_traiterPostRepriseMod`). */
function armerDeverrouillageExpres(evaluation) {
    window._snapshotAvantModifRemplacee = {
        evalId: evaluation.id,
        avant: {
            statutIntegrite: evaluation.statutIntegrite,
            noteFinale: evaluation.noteFinale,
            niveauFinal: evaluation.niveauFinal,
            criteres: (evaluation.criteres || []).map(c => ({ critereId: c.critereId, niveau: c.niveauSelectionne }))
        }
    };
}

/** À l'ouverture d'une évaluation : l'originale reprend sa lecture seule, sauf si l'ouverture est le geste exprès. */
function _oublierDeverrouillageExpres(evaluationId) {
    const instantane = window._snapshotAvantModifRemplacee;
    if (!instantane) return;
    if (instantane.ouverture === true && instantane.evalId === evaluationId) {
        delete instantane.ouverture;   // « Modifier l'évaluation » (Liste) : elle s'ouvre déverrouillée
        return;
    }
    window._snapshotAvantModifRemplacee = null;
}

/** « Déverrouiller » sur une originale remplacée : verrouillée en base, le déverrouillage s'écrit sur elle ; sinon rien à écrire. */
function _deverrouillerOriginaleExpres(evaluations, index) {
    const evaluation = evaluations[index];
    if (evaluation.verrouillee === true) {
        _deverrouillerEvaluation(evaluations, index);
        if (evaluations[index].verrouillee === true) return;   // échec d'écriture : rien ne bascule
        armerDeverrouillageExpres(evaluation);
        return;
    }
    armerDeverrouillageExpres(evaluation);
    if (window.evaluationEnCours) window.evaluationEnCours.verrouillee = false;
    mettreAJourBoutonVerrouillage(false);
    desactiverFormulaireEvaluation(false);
    if (typeof window.afficherCalculActuel === 'function') window.afficherCalculActuel();
    notifications.succes(messageVerrouEvaluation(evaluation, false));
}

/** #1064 — au déverrouillage : la marque sur une originale remplacée, aucune sur une autre. Rend la marque d'avant. */
function _marquerVerrouAReprendre(evaluation) {
    const avant = evaluation.verrouAReprendre;
    _poserMarqueVerrou(evaluation, evaluation.remplaceeParId ? true : undefined);
    return avant;
}

function _poserMarqueVerrou(evaluation, marque) {
    if (marque === undefined) delete evaluation.verrouAReprendre;
    else evaluation.verrouAReprendre = marque;
}

/**
 * Le déverrouillage, noyau de la porte : `basculerVerrouillageEvaluationCourante` et le bouton de
 * la palette Annotation l'appellent, sans vérification (cf. la porte). Le formulaire, le cadenas
 * et `evaluationEnCours` ne bougent que si l'évaluation déverrouillée est celle du formulaire :
 * en mode Annoter, il peut porter une AUTRE copie (#1142).
 * @param {Array} evaluations - le tableau lu par `db.getSync(cle('evaluationsSauvegardees'))`
 * @param {number} index - l'évaluation à déverrouiller dans ce tableau
 */
function _deverrouillerEvaluation(evaluations, index) {
    // Tableau de notation (9 nov. 2026) : un résultat saisi sans grille ne se déverrouille pas ici. Déverrouillé, il
    // sortait de la note, et l'enregistrement automatique pouvait l'écrire sous la grille du formulaire, sans ses champs.
    if (evaluations[index].sansGrille === true) {
        _direResultatSansGrille();
        return;
    }
    // #1064 — une originale remplacée garde la marque de son verrou (pratique-registre.js) ; toute autre la perd.
    const marqueAvant = _marquerVerrouAReprendre(evaluations[index]);
    evaluations[index].verrouillee = false;
    const estVerrouillee = false;
    const estCelleDuFormulaire = !!window.evaluationEnCours
        && window.evaluationEnCours.idModification === evaluations[index].id;

    // Lot B de l'enregistrement (#618) : sur un échec, rien ne bascule à l'écran (cadenas,
    // formulaire, message) et le tableau lu reprend son état — il peut être l'objet du
    // cache mémoire de `db`. Le témoin commun dit l'échec.
    if (sauvegarderDonneesSelonMode('evaluationsSauvegardees', evaluations, {
        geste: 'Déverrouillage de l\'évaluation'
    }) !== true) {
        evaluations[index].verrouillee = true;
        _poserMarqueVerrou(evaluations[index], marqueAvant);
        return;
    }

    if (estCelleDuFormulaire) {
        // Mettre à jour evaluationEnCours pour refléter le changement
        window.evaluationEnCours.verrouillee = estVerrouillee;
        // Mettre à jour l'icône de verrouillage (et les deux boutons à libellé)
        mettreAJourBoutonVerrouillage(estVerrouillee);
        // Activer/désactiver tous les champs du formulaire (sans reload)
        desactiverFormulaireEvaluation(estVerrouillee);
        // #1173 — l'écran passe au calcul actuel de la grille ; rien ne s'écrit avant un geste.
        if (typeof window.afficherCalculActuel === 'function') window.afficherCalculActuel();
    } else {
        // Le formulaire porte une autre copie : seuls les badges et le bouton d'Annotation suivent.
        _poserCadenasDesBadges(estVerrouillee);
        mettreAJourVerrouAnnotation();
    }

    notifications.succes(messageVerrouEvaluation(evaluations[index], false));

    // Mettre à jour le cadenas sur le badge du fichier actuel (sans reconstruire la grille)
    const fichierActuel = (typeof travauxVisionneuse !== 'undefined' && travauxVisionneuse.getFichierActuel)
        ? travauxVisionneuse.getFichierActuel() : null;
    if (fichierActuel) {
        const badge = document.querySelector(`.annot-badge[data-fichier-id="${fichierActuel.id}"]`);
        if (badge) {
            const verrouExistant = badge.querySelector('.travaux-badge-verrou');
            if (estVerrouillee && !verrouExistant) {
                // Ajouter le cadenas avant le bouton supprimer
                const btnSupp = badge.querySelector('.annot-badge-supprimer');
                const span = document.createElement('span');
                span.className = 'travaux-badge-verrou';
                span.title = 'Évaluation verrouillée';
                span.innerHTML = '<img src="icons/luciole/verrouille.svg" alt="" class="btn-inline-icon">';
                if (btnSupp) badge.insertBefore(span, btnSupp);
                else badge.appendChild(span);
            } else if (!estVerrouillee && verrouExistant) {
                verrouExistant.remove();
            }
        }
    }
}

/**
 * Le verrou dit l'état de l'évaluation chargée : le bouton de Paramètres, les badges, et celui d'Annotation.
 */
function mettreAJourBoutonVerrouillage(estVerrouillee) {
    _libellerBoutonVerrouiller(estVerrouillee);
    _poserCadenasDesBadges(estVerrouillee);
    // Le bouton de la palette Annotation dit l'état de la copie AFFICHÉE, lu en stockage : en mode
    // Annoter, `estVerrouillee` (celui du formulaire) peut être celui d'une autre copie (#1142).
    mettreAJourVerrouAnnotation();
}

/** Cadenas sur les badges de la copie active (barre latérale + barre d'outils). */
function _poserCadenasDesBadges(estVerrouillee) {
    const badgesActifs = [
        document.querySelector('.annot-badge.actif'),
        document.querySelector('#travaux-badge-fichier-actif .annot-badge')
    ];
    badgesActifs.forEach(badge => {
        if (!badge) return;
        let verrou = badge.querySelector('.travaux-badge-verrou');
        if (estVerrouillee) {
            if (!verrou) {
                verrou = document.createElement('span');
                verrou.className = 'travaux-badge-verrou';
                const pill = badge.querySelector('.travaux-badge-pill');
                if (pill) pill.after(verrou);
            }
            verrou.innerHTML = '<img src="icons/luciole/verrouille.svg" alt="" class="btn-inline-icon">';
            verrou.title = 'Évaluation verrouillée';
        } else {
            if (verrou) verrou.remove();
        }
    });
}

/**
 * Affiche ou masque l'indicateur de verrouillage selon le contexte
 */
function afficherOuMasquerBoutonVerrouillage(afficher, estVerrouillee = false) {
    _masquerVerrouDuFormulaire(false);   // tableau de notation : masqué seulement devant un résultat sans grille
    if (afficher) {
        mettreAJourBoutonVerrouillage(estVerrouillee);
    } else {
        _libellerBoutonVerrouiller(false);   // lot C — copie neuve : « Verrouiller »
        // Retirer le cadenas des badges
        document.querySelectorAll('.travaux-badge-verrou').forEach(el => el.remove());
        mettreAJourVerrouAnnotation();
    }
}

/**
 * Désactive ou active les champs du formulaire d'évaluation
 */
function desactiverFormulaireEvaluation(desactiver) {
    if (!desactiver) _lacherGelOuverture();   // #349 — qui rallume le formulaire lâche le gel d'une ouverture

    // Désactiver les selects de paramètres principaux
    // 🔧 #355 (2 juillet 2026) : selectEtudiantEval RETIRÉ de la liste — c'est
    // de la NAVIGATION (passer à l'élève suivant·e), pas de l'édition. En
    // consultation/verrouillé, changer d'élève recharge son évaluation, qui
    // ré-applique elle-même l'état verrouillé au reste du formulaire.
    const selects = [
        'selectGroupeEval',
        'selectProduction1',
        'selectGrille1',
        'selectCartoucheEval',
        'selectEchelle1',
        'remiseProduction1',
        'statutIntegrite',  // Intégrité académique (recevabilité)
        'sortNonRecevableEcarter', 'sortNonRecevableZero',   // #1176 — le sort de la copie non recevable
        'travailEnCours'    // Statut « Incomplet ; travail en cours » (25 oct. 2026)
    ];

    selects.forEach(id => {
        const elem = document.getElementById(id);
        if (elem) {
            elem.disabled = desactiver;
        }
    });

    // Désactiver tous les selects de critères dans listeCriteresGrille1
    const selectsCriteres = document.querySelectorAll('#listeCriteresGrille1 select');
    selectsCriteres.forEach(select => {
        select.disabled = desactiver;
    });

    // Désactiver tous les champs algorithmiques (codes d'erreurs, nombre de mots)
    const inputsAlgorithmiques = document.querySelectorAll('#listeCriteresGrille1 input[type="text"], #listeCriteresGrille1 input[type="number"]');
    inputsAlgorithmiques.forEach(input => {
        input.disabled = desactiver;
    });

    // #1120, lot 3 — le barème d'une copie verrouillée se lit, il ne se touche pas.
    document.querySelectorAll('#listeCriteresGrille1 .eval-bareme button').forEach(bouton => {
        bouton.disabled = desactiver;
    });

    // Désactiver la zone de rétroaction finale
    const retroaction = document.getElementById('retroactionFinale1');
    if (retroaction) {
        retroaction.disabled = desactiver;
    }
    // Un mot pour ton étudiant·e : en lecture seule sous le verrou ; masqué en anonymisation, il le reste.
    const mot = document.getElementById('motPourEtudiant1');
    if (mot) {
        mot.disabled = desactiver || (typeof champMasqueAnonymisation === 'function' && champMasqueAnonymisation(mot));
    }

    // Désactiver les checkboxes d'options d'affichage
    const checkboxes = [
        'afficherDescription1',
        'afficherObjectif1',
        'afficherTache1',
        'afficherAdresse1',
        'afficherContexte1'
    ];

    checkboxes.forEach(id => {
        const checkbox = document.getElementById(id);
        if (checkbox) checkbox.disabled = desactiver;
    });

    // Corrections du neuvième parcours (9 nov. 2026, décision de Cowork, étape 5) : les deux boutons d'affichage de la
    // palette « Rétroaction » (« Note chiffrée », « Niveau de performance ») suivent le reste de la fiche. Sous le
    // verrou, ils restaient cliquables sans rien enregistrer (la garde d'`autoSave`, evaluation-chargement.js) : le
    // choix semblait pris, et ne l'était pas. Pour changer l'affichage d'une évaluation verrouillée : « Déverrouiller ».
    ['affichageNoteComplet1', 'affichageNoteLettre1'].forEach(id => {
        const radio = document.getElementById(id);
        if (radio) radio.disabled = desactiver;
    });

    // Lot C de l'enregistrement — « Verrouiller » n'est plus éteint sous le verrou :
    // il y devient « Déverrouiller » (`_libellerBoutonVerrouiller`). Toujours actif.
    const btnVerrouiller = document.getElementById('btnVerrouillerEvaluation');
    if (btnVerrouiller) btnVerrouiller.disabled = false;
}

/**
 * LE VERROU, UNE SEULE FORME (consigne du 2 nov. 2026, § 4) : un bouton à texte en haut de la palette de gauche
 * (Annotation en Annoter, Paramètres en Évaluer), le cadenas ouvert ou fermé et un mot sur une ligne, « Verrouiller » /
 * « Déverrouiller » (mots validés par Grégoire). Le cadenas sans texte de l'en-tête de Paramètres (`btnVerrouPalette`)
 * est retiré. Le `title` et l'`aria-label` disent l'objet : l'évaluation.
 */
function _poserMotsDuVerrou(btn, estVerrouillee) {
    const icone = estVerrouillee ? 'luciole/verrouille.svg' : 'luciole/deverrouille.svg';
    const mot = estVerrouillee ? 'D\u00e9verrouiller' : 'Verrouiller';
    btn.innerHTML = '<img src="icons/' + icone + '" alt="" class="btn-inline-icon"><span>' + mot + '</span>'; // security-ok: constantes, aucune donnée
    btn.title = mot + ' l\u2019\u00e9valuation';
    btn.setAttribute('aria-label', btn.title);
}

/**
 * Le bouton du panneau Paramètres (`btnVerrouillerEvaluation`) : l'état du FORMULAIRE. Son jumeau
 * de la palette Annotation (`travaux-annot-btn-verrou`) est tenu par `mettreAJourVerrouAnnotation`.
 */
function _libellerBoutonVerrouiller(estVerrouillee) {
    const btn = document.getElementById('btnVerrouillerEvaluation');
    if (!btn) return;
    _poserMotsDuVerrou(btn, estVerrouillee);
    btn.disabled = false;
}

/* ===============================
   LE VERROU DANS LA PALETTE ANNOTATION (24 oct. 2026)
   ===============================
   Demande de Grégoire (24 oct., 8 h 51) : après l'enregistrement, ajouter un commentaire, un
   tampon ou un code sans faire le détour par la palette d'évaluation pour déverrouiller.
   Le bouton dit l'état de l'évaluation de la copie AFFICHÉE, lu en stockage : en mode Annoter,
   le formulaire et `evaluationEnCours` restent ceux de la dernière copie évaluée — naviguer
   d'une copie à l'autre ne les recharge pas (`ouvrirFichier`, travaux-ui.js ; #1142). Caché
   quand la copie n'a pas d'évaluation : la palette Annotation n'en crée pas. */

/** L'évaluation active de la copie affichée (même résolution que les badges), ou null. */
function _evaluationDeLaCopieAffichee() {
    const fichier = (typeof travauxVisionneuse !== 'undefined' && travauxVisionneuse.getFichierActuel)
        ? travauxVisionneuse.getFichierActuel() : null;
    const resolution = window.travauxResolution;
    if (!fichier || !fichier.etudiantDA || !resolution) return null;
    let production = fichier.productionId || '';
    if (!production && typeof resolution.trouverProductionPourFichier === 'function') {
        production = resolution.trouverProductionPourFichier(fichier) || '';
    }
    return resolution.trouverEvaluationPourFichier(Object.assign({}, fichier, { productionId: production }));
}

/** Montre (ou cache) le bouton de la palette Annotation et lui donne les mots de l'état. */
function mettreAJourVerrouAnnotation() {
    const btn = document.getElementById('travaux-annot-btn-verrou');
    if (!btn) return;
    const evaluation = _evaluationDeLaCopieAffichee();
    if (btn.parentElement) btn.parentElement.classList.toggle('u-hide', !evaluation);
    if (evaluation) _poserMotsDuVerrou(btn, evaluation.verrouillee === true);
}

/**
 * Le clic du bouton de la palette Annotation. Une seule porte (lot C) :
 *   · la copie affichée est celle du formulaire → `basculerVerrouillageEvaluationCourante`, telle quelle ;
 *   · sinon, déverrouiller → le noyau de la porte, sur l'évaluation de la copie affichée (aucun
 *     formulaire lu) ;
 *   · sinon, verrouiller → la porte lit le formulaire, qui porte une autre copie : l'évaluation de
 *     la copie affichée y est d'abord chargée par le chemin d'« Évaluer » (`basculerMode`), et la
 *     porte n'est passée qu'une fois ce chargement fini et l'identité vérifiée. Faute de quoi,
 *     rien n'est écrit, et un message le dit : jamais un verrouillage avec les données d'une
 *     autre copie.
 */
async function basculerVerrouDepuisAnnotation() {
    const evaluation = _evaluationDeLaCopieAffichee();
    if (!evaluation) { mettreAJourVerrouAnnotation(); return; }
    const fichier = travauxVisionneuse.getFichierActuel();
    const enCours = window.evaluationEnCours;
    if (enCours && enCours.idModification === evaluation.id && copieEstCelleDeLEvaluationEnCours(fichier.id)) {
        basculerVerrouillageEvaluationCourante();
        return;
    }
    if (evaluation.verrouillee === true) {
        const evaluations = db.getSync(cle('evaluationsSauvegardees'), []);
        const index = evaluations.findIndex(e => e.id === evaluation.id);
        if (index !== -1 && evaluations[index].verrouillee === true) _deverrouillerEvaluation(evaluations, index);
        return;
    }
    if (typeof travauxUI === 'undefined' || typeof travauxUI.basculerMode !== 'function') return;
    travauxUI.basculerMode('evaluer');
    if (await _attendreEvaluationChargee(evaluation.id, fichier.id)) {
        basculerVerrouillageEvaluationCourante();
    } else {
        // Rien n'est écrit, et c'est dit (verdict de Cowork, 24 oct. 2026, 9 h 33 ; ses mots).
        notifications.erreur('L\'évaluation n\'a pas été verrouillée : son chargement n\'a pas abouti.');
    }
}

/**
 * Attend que le formulaire porte l'évaluation `evaluationId` de la copie `fichierId`, chargement
 * fini et retombé. DEUX chargeurs posent `idModification` sur le chemin d'« Évaluer » :
 * `verifierEtChargerEvaluationExistante` (~150 ms, valeurs posées d'abord) puis `modifierEvaluation`
 * (~600 ms, compteur #960) ; et `afficherPalettesEval` injecte le compte des codes à +2 s. La
 * condition (identité, aucun chargeur en cours, aucun enregistrement automatique en attente) doit
 * donc tenir une seconde d'affilée, pas avant 3 s : l'état où l'enseignant cliquerait lui-même.
 * Bornée par `DELAI_BORNE_CHARGEMENT_EVALUATION` ; la copie quittée en chemin, faux.
 * @returns {Promise<boolean>}
 */
function _attendreEvaluationChargee(evaluationId, fichierId) {
    const debut = Date.now();
    let stableDepuis = 0;
    return new Promise(resolve => {
        (function verifier() {
            const actuel = travauxVisionneuse.getFichierActuel();
            if (!actuel || actuel.id !== fichierId) return resolve(false);
            const enCours = window.evaluationEnCours;
            const pret = enCours && enCours.idModification === evaluationId
                && !(window._chargementsEvaluationEnCours > 0) && !window._modifierEvaluationEnCours
                && !window._timerAutoSave && copieEstCelleDeLEvaluationEnCours(fichierId);
            const maintenant = Date.now();
            stableDepuis = pret ? (stableDepuis || maintenant) : 0;
            if (pret && maintenant - debut >= 3000 && maintenant - stableDepuis >= 1000) return resolve(true);
            if (maintenant - debut > DELAI_BORNE_CHARGEMENT_EVALUATION) return resolve(false);
            setTimeout(verifier, 100);
        })();
    });
}

/**
 * Lot C — « Évaluation verrouillée : ‹étudiant·e› – ‹production› », ou « déverrouillée ». Un seul
 * message par geste. En anonymisation, le nom est celui de l'anonymisation (règle du lot A).
 */
function messageVerrouEvaluation(evaluation, verrouillee) {
    const ev = evaluation || {};
    const anonyme = typeof estModeAnonymisation === 'function' && estModeAnonymisation();
    const nom = anonyme
        ? ((typeof anonymiserNom === 'function' && anonymiserNom(ev.etudiantDA)) || '---')
        : (ev.etudiantNom || '');
    return (verrouillee ? 'Évaluation verrouillée : ' : 'Évaluation déverrouillée : ')
        + nom + ' – ' + (ev.productionNom || '');
}

/**
 * Ouvre le profil de l'étudiant depuis le formulaire d'évaluation
 */
function ouvrirProfilDepuisEvaluation() {
    const etudiantDA = document.getElementById('selectEtudiantEval').value;

    if (!etudiantDA) {
        alert('Sélectionne un·e étudiant·e');
        return;
    }

    // Naviguer vers la section Suivi > Profil
    afficherSection('suivi');

    // Attendre que la section soit chargée
    setTimeout(() => {
        // Afficher la sous-section profil
        if (typeof afficherSousSection === 'function') {
            afficherSousSection('suivi-profil');
        }

        // Attendre un peu puis charger le profil de l'étudiant
        setTimeout(() => {
            if (typeof afficherProfilComplet === 'function') {
                afficherProfilComplet(etudiantDA);

                // Attendre que le profil soit généré, puis scroller vers la section Productions
                setTimeout(() => {
                    const sectionProductions = document.querySelector('#contenuProfilEtudiant h3:contains("Productions")');
                    if (sectionProductions) {
                        sectionProductions.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    } else {
                        // Fallback: chercher par texte
                        const allH3 = document.querySelectorAll('#contenuProfilEtudiant h3');
                        for (let h3 of allH3) {
                            if (h3.textContent.includes('Productions')) {
                                h3.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                break;
                            }
                        }
                    }
                }, 300);
            } else {
                console.error('❌ Fonction afficherProfilComplet non disponible');
            }
        }, 100);
    }, 200);
}

/**
 * #1010 (4 oct. 2026) — LE SIGNAL AU DÉBUT DE L'ÉVALUATION.
 *
 * Décision de Grégoire (1er oct.) : quand la case « Consignes transmises » d'une
 * production est décochée pour le groupe de l'élève et qu'il commence à évaluer,
 * l'application le lui signale. Un constat, pas un blocage ; pas de coche
 * automatique. Le bandeau paraît à CHAQUE ouverture tant que la case est décochée
 * (aucune mémoire « déjà vu » : tant qu'elle l'est, c'est vrai) et part dès qu'elle
 * est cochée.
 *
 * ▣ UN SEUL POINT D'APPEL : `travauxUI.ecrireLabelsIdentite`, l'en-tête élève /
 * production de l'écran. Mesuré le 4 oct. : tous les chemins qui ouvrent une
 * évaluation l'écrivent — la copie ouverte en mode Évaluer (première ouverture et
 * retour), la copie changée dans la visionneuse, la réassignation, le formulaire
 * sans copie (`_evaluerSansCopie`, « Évaluer » de la Liste), `modifierEvaluation`,
 * et les flèches élève précédent / suivant.
 *
 * ▣ UNE SEULE LECTURE : `obtenirEcheanceEffective` (`assignee !== false`), sur le
 * groupe-cours de l'ÉLÈVE (`groupeCoursIdDeLEleve`, celui de la synthèse), pas du
 * contexte affiché. Le bandeau ne nomme personne ; le titre passe par `textContent`.
 */
function mettreAJourSignalConsignes(etudiantDA, productionId) {
    const bandeau = document.getElementById('travaux-eval-signal-consignes');
    if (!bandeau) return;
    const masquer = () => {
        bandeau.classList.add('u-hide');
        delete bandeau.dataset.productionId;
        delete bandeau.dataset.gcId;
        delete bandeau.dataset.da;
    };
    if (!etudiantDA || !productionId || typeof obtenirEcheanceEffective !== 'function') return masquer();

    const production = (obtenirDonneesSelonMode('productions') || []).find(p => p && p.id === productionId);
    const synthese = window.syntheseRetroactionData;
    const gcId = (synthese && typeof synthese.groupeCoursIdDeLEleve === 'function')
        ? synthese.groupeCoursIdDeLEleve(etudiantDA) : null;
    if (!production || !gcId || obtenirEcheanceEffective(production, gcId).assignee !== false) return masquer();

    const titre = production.titre || production.nom || '';
    document.getElementById('travaux-eval-signal-consignes-texte').textContent =
        `Les consignes de «\u00a0${titre}\u00a0» ne semblent pas avoir été transmises à ce groupe\u00a0: ` +
        'la case «\u00a0Consignes transmises\u00a0» est décochée. Tant qu\u2019elle l\u2019est, cette production ' +
        'n\u2019apparaît pas au calendrier et ce qui est remis pour elle ne compte pas dans les courbes de progression.';
    bandeau.dataset.productionId = productionId;
    bandeau.dataset.gcId = gcId;
    bandeau.dataset.da = etudiantDA;
    bandeau.classList.remove('u-hide');
}

/** Le bouton du bandeau #1010 : coche la case pour ce groupe-cours, sur ce clic seulement. */
async function cocherConsignesDepuisEvaluation() {
    const bandeau = document.getElementById('travaux-eval-signal-consignes');
    if (!bandeau || !bandeau.dataset.productionId) return;
    const { productionId, gcId, da } = bandeau.dataset;
    const ecrit = await marquerConsignesTransmises(productionId, gcId);
    if (ecrit) mettreAJourSignalConsignes(da, productionId);
}

/**
 * Ouvre le travail de l'etudiant en vue cote-a-cote depuis l'evaluation
 * 🆕 BETA 96.3 : Integration module Travaux
 */
function ouvrirTravailDepuisEvaluation() {
    const etudiantDA = document.getElementById('selectEtudiantEval')?.value;
    const productionId = document.getElementById('selectProduction1')?.value;

    if (!etudiantDA) {
        alert('Sélectionne un·e étudiant·e');
        return;
    }

    if (typeof travauxStockage === 'undefined') {
        console.warn('[Evaluation] Module Travaux non disponible');
        return;
    }

    // Trouver le fichier associé via résolution centralisée
    let fichierTrouve = null;
    if (typeof travauxResolution !== 'undefined' && productionId) {
        fichierTrouve = travauxResolution.trouverFichierPourEvaluation({ etudiantDA, productionId });
    }
    // Fallback : recherche directe si la résolution centralisée échoue
    if (!fichierTrouve) {
        let fichiers = travauxStockage.obtenirFichiersEtudiant(etudiantDA);
        if (productionId) {
            fichiers = fichiers.filter(f => f.productionId === productionId);
        }
        if (fichiers.length > 0) fichierTrouve = fichiers[0];
    }

    if (!fichierTrouve) {
        alert('Aucun travail trouvé pour cet·te étudiant·e');
        return;
    }

    const fichierId = fichierTrouve.id;
    const conteneurGrille = document.getElementById('listeCriteresGrille1')?.closest('.form-group') || document.getElementById('listeCriteresGrille1');

    if (conteneurGrille && typeof travauxUI !== 'undefined') {
        travauxUI.ouvrirVueCoteACote(fichierId, conteneurGrille);
    }
}

/**
 * Met a jour la visibilite du bouton "Voir le travail"
 * Appele quand l'etudiant ou la production change
 * 🆕 BETA 96.3
 */
function mettreAJourBoutonVoirTravail() {
    const btn = document.getElementById('btnVoirTravailDepuisEval');
    if (!btn) return;

    if (typeof travauxStockage === 'undefined') {
        btn.classList.add('u-hide');
        return;
    }

    const etudiantDA = document.getElementById('selectEtudiantEval')?.value;
    const productionId = document.getElementById('selectProduction1')?.value;

    if (!etudiantDA) {
        btn.classList.add('u-hide');
        return;
    }

    let fichiers = travauxStockage.obtenirFichiersEtudiant(etudiantDA);
    if (productionId) {
        fichiers = fichiers.filter(f => f.productionId === productionId);
    }

    toggleDisplay(btn, fichiers.length > 0);
}

// Exporter les fonctions
// window.filtrerListeEvaluations = filtrerListeEvaluations; // DÉSACTIVÉ : Géré par liste-evaluations.js
window.modifierEvaluationParId = modifierEvaluation; // Export sous un nom différent pour éviter conflit avec liste-evaluations.js
window.figerSiEvaluationVerrouillee = figerSiEvaluationVerrouillee;   // #349 — pour l'ouverture d'une copie (travaux-ui.js)
window._attendreSaisiePremierCritereModif = _attendreSaisiePremierCritereModif;   // retouche du 4 sept. 2026 — exposée pour les bancs
window.ouvrirProfilDepuisEvaluation = ouvrirProfilDepuisEvaluation;
window.ouvrirTravailDepuisEvaluation = ouvrirTravailDepuisEvaluation;
window.mettreAJourBoutonVoirTravail = mettreAJourBoutonVoirTravail;

// ============================================
// FONCTIONS POUR JETONS PERSONNALISÉS
// ============================================

// #560 (29 août 2026) — `afficherJetonsPersonnalisesEvaluation` et
// `appliquerJetonPersonnalise` sont RETIRÉES : sans appelant, sans `data-action`,
// sans conteneur `jetonsPersonnalisesOptions` nulle part — mortes depuis juin.
// C'était pourtant le seul site des trois de l'audit qui LISAIT par
// `obtenirDonneesSelonMode` et ÉCRIVAIT en direct : un corpus de simulation
// aurait pu être reversé dans la clé réelle. Du code mort ne se corrige pas,
// il se retire.

/**
 * Confirme et supprime l'évaluation en cours depuis le sidebar
 */
function confirmerSuppressionEvaluationSidebar() {
    if (!window.evaluationEnCours?.idModification) {
        notifications.erreur('Erreur', 'Aucune évaluation en cours de modification');
        return;
    }

    const evaluationId = window.evaluationEnCours.idModification;

    // Appeler la fonction existante de suppression (qui inclut déjà la confirmation)
    supprimerEvaluation(evaluationId);

    // Si la suppression réussit, réinitialiser le formulaire
    setTimeout(() => {
        const evaluations = obtenirDonneesSelonMode('evaluationsSauvegardees') || [];
        const evalExiste = evaluations.find(e => e.id === evaluationId);

        if (!evalExiste) {
            // L'évaluation a été supprimée, réinitialiser le formulaire
            nouvelleEvaluation();
        }
    }, 100);
}

// Écouter les changements de mode pour régénérer la rétroaction avec les noms anonymisés/réels
window.addEventListener('modeChanged', (event) => {

    // Si une évaluation est en cours et que la checkbox d'adresse est cochée, régénérer la rétroaction
    if (window.evaluationEnCours && document.getElementById('afficherAdresse1')?.checked) {
        // Patch §5.6 — promotion genererRetroaction vers evaluation-retroaction.js (session B étape 3 refactor 2026-05-18)
        window.genererRetroaction(1);
    }
});

/**
 * Copie du texte en format TSV (Tab-Separated Values)
 * Utilise l'API Clipboard moderne avec le bon MIME type
 */
async function copierEnFormatTSV(texte) {
    try {
        const blob = new Blob([texte], { type: 'text/plain' });
        const clipboardItem = new ClipboardItem({
            'text/plain': blob
        });
        await navigator.clipboard.write([clipboardItem]);
        return true;
    } catch (err) {
        console.error('Erreur lors de la copie TSV:', err);
        return false;
    }
}

/**
 * Copie les 4 premiers critères (SRPN) dans le presse-papiers
 */
async function copierCriteresSRPN() {
    const element = document.getElementById('criteresCopier');
    if (!element || element.textContent === '--') {
        notifications.erreur('Erreur', 'Aucun critère à copier');
        return;
    }

    // Extraire les 4 premiers critères (SRPN) avec tabulations
    const texte = element.textContent.trim();
    const criteres = texte.split('\t');
    const srpn = criteres.slice(0, 4).join('\t');

    // Copier en format TSV
    const succes = await copierEnFormatTSV(srpn);
    if (succes) {
        notifications.succes('Copié', 'SRPN copiés dans le presse-papiers');
    } else {
        notifications.erreur('Erreur', 'Impossible de copier dans le presse-papiers');
    }
}

/**
 * Copie les 5 critères (SRPNF) dans le presse-papiers
 */
async function copierCriteresSRPNF() {
    const element = document.getElementById('criteresCopier');
    if (!element || element.textContent === '--') {
        notifications.erreur('Erreur', 'Aucun critère à copier');
        return;
    }

    // Copier tous les critères avec tabulations
    const texte = element.textContent.trim();

    // Copier en format TSV
    const succes = await copierEnFormatTSV(texte);
    if (succes) {
        notifications.succes('Copié', 'SRPNF copiés dans le presse-papiers');
    } else {
        notifications.erreur('Erreur', 'Impossible de copier dans le presse-papiers');
    }
}

// Exporter les fonctions
window.confirmerSuppressionEvaluationSidebar = confirmerSuppressionEvaluationSidebar;
window.reinitialiserFormulaire = reinitialiserFormulaire;
window.copierCriteresSRPN = copierCriteresSRPN;
window.copierCriteresSRPNF = copierCriteresSRPNF;

// Exports requis pour le mode evaluation depuis la visionneuse (travaux-ui.js)
window.changerEchelleEvaluation = changerEchelleEvaluation;
window.basculerVerrouillageEvaluationCourante = basculerVerrouillageEvaluationCourante;
// Lot du 9 nov. 2026 — la lecture seule de l'originale remplacée : l'enregistrement automatique, les lecteurs
// du verrou (evaluation-retroaction.js, evaluation-calcul.js) et « Modifier l'évaluation » (liste-evaluations.js).
window.evaluationEnLectureSeule = evaluationEnLectureSeule;
window.armerDeverrouillageExpres = armerDeverrouillageExpres;
window.basculerVerrouDepuisAnnotation = basculerVerrouDepuisAnnotation;   // 24 oct. 2026 — le bouton de la palette Annotation
window.mettreAJourVerrouAnnotation = mettreAJourVerrouAnnotation;         // appelé par travaux-ui.js et travaux-outils.js
window.messageVerrouEvaluation = messageVerrouEvaluation;   // lot C — evaluation-sauvegarde.js
window.nouvelleEvaluation = nouvelleEvaluation;

// Promotion §5.6 (session B 3e sous-module) — sauvegarderEvaluationModifiee
// reste résidu mais est appelée depuis evaluation-sauvegarde.js (2 sites internes).
window.sauvegarderEvaluationModifiee = sauvegarderEvaluationModifiee;

// Phase 5 — fonctions utilisées par data-action / data-on-change
window.modifierEvaluation = modifierEvaluation;
// #557 : `window.supprimerEvaluation` n'est plus posé ici — la définition unique
// est dans `liste-evaluations.js`, chargé avant. Réexporter depuis ce fichier
// écrasait la version corrigée par la version incomplète, en silence.
window.evaluerProduction = evaluerProduction;
window.naviguerEtudiantPrecedent = naviguerEtudiantPrecedent;
window.naviguerEtudiantSuivant = naviguerEtudiantSuivant;
window.mettreAJourNavigationSansCopie = mettreAJourNavigationSansCopie;
window.mettreAJourSignalConsignes = mettreAJourSignalConsignes;     // #1010 : appelé par travauxUI.ecrireLabelsIdentite
window.cocherConsignesDepuisEvaluation = cocherConsignesDepuisEvaluation;

// Exports manqués lors de l'extraction de evaluation-chargement.js et autres
// sous-modules (refactor évaluation 18-21 mai 2026). Sans ces exports, les
// fonctions définies ici déclenchent ReferenceError ou échec silencieux quand
// appelées depuis evaluation-chargement.js, evaluation-calcul.js,
// evaluation-retroaction.js, evaluation-sauvegarde.js, modes.js, travaux-ui.js,
// liste-evaluations.js. Bug rapporté 21 mai 2026 (rien ne s'affiche au clic) :
// verifierEtChargerEvaluationExistante crashait au changement d'étudiant ou de
// production → l'éval existante n'était jamais pré-chargée.
window.verifierEtChargerEvaluationExistante = verifierEtChargerEvaluationExistante;
window.desactiverFormulaireEvaluation = desactiverFormulaireEvaluation;
window.appliquerJetonDelaiDepuisSidebar = appliquerJetonDelaiDepuisSidebar;
window.attacherEvenementsMemorisation = attacherEvenementsMemorisation;
window.cocherOptionsParDefaut = cocherOptionsParDefaut;
window.memoriserSelectionsEvaluation = memoriserSelectionsEvaluation;
window.obtenirNomCartouche = obtenirNomCartouche;
window.sauvegarderSelectionsEvaluation = sauvegarderSelectionsEvaluation;
// Exposé pour révéler le cadenas de (dé)verrouillage depuis le module de
// sauvegarde (evaluation-sauvegarde.js) après une première sauvegarde.
window.afficherOuMasquerBoutonVerrouillage = afficherOuMasquerBoutonVerrouillage;

})();
