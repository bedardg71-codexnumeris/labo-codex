/* ===============================
   MODULE 05: GESTION DES GRILLES DE CRITÈRES
   Index: 50 10-10-2025a → Modularisation
   
   ⚠️ AVERTISSEMENT CRITIQUE ⚠️
   INTERDICTION ABSOLUE de modifier les noms de fonctions.
   Les identifiants HTML et les clés localStorage sont protégés.
   Seuls les commentaires peuvent être modifiés/ajoutés.
   
   Contenu de ce module:
   - Gestion des grilles de critères d'évaluation
   - Ajout, modification, suppression de critères
   - Duplication et sauvegarde de grilles
   - Calcul des pondérations
   - Verrouillage des critères
   =============================== */

(function() {
'use strict';

/* ===============================
   DÉPENDANCES DE CE MODULE
   
   Variables du module 01-config.js:
   - grilleTemplateActuelle : Grille actuellement en édition
   - critereEnEdition : ID du critère en cours d'édition (variable globale locale)
   - echapperHtml() : Fonction de sécurité XSS (si utilisée)
   
   Variables globales locales:
   - window.tempCriteres : Array temporaire pour nouvelle grille
   
   Fonctions du module 14-utilitaires.js (si disponibles):
   - notifications.succes(message, details)
   - notifications.erreur(message, details)
   
   Éléments HTML requis:
   - #selectGrilleTemplate : Select des grilles
   - #nomGrilleContainer : Conteneur du nom de grille
   - #nomGrilleTemplate : Input du nom
   - #criteresContainer : Conteneur des critères
   - #listeCriteres : Liste des critères
   - #formAjoutCritere : Formulaire de critère
   - #totalPonderationCriteres : Total pondération
   - #statutPonderationCriteres : Statut pondération
   - #modalGrilles : Modal des grilles existantes
   - Tous les champs du formulaire (critereNom, critereDescription, etc.)
   
   LocalStorage utilisé:
   - 'grillesTemplates' : Array des grilles de critères
   =============================== */

/* ===============================
   🔄 VARIABLE GLOBALE MODULE
   Critère en cours d'édition
   =============================== */

/**
 * ID du critère actuellement en cours d'édition
 * null si création d'un nouveau critère
 * 
 * Note: Déclarée ici car spécifique à ce module
 */
let critereEnEdition = null;

/* ===============================
   ✅ AJOUT (28 janvier 2026) : DÉTECTION DES DOUBLONS
   Fonctions pour identifier les grilles avec des noms similaires
   =============================== */

/* ===============================
   FONCTION: CHARGER LISTE GRILLES
   Charge les grilles dans le select
   ⚠️ NE PAS RENOMMER - Référencé dans noms_stables.json
   =============================== */

/**
 * Charge la liste des grilles dans le sélecteur
 * 
 * UTILISÉ PAR:
 * - initialiserModuleGrilles() au chargement
 * - sauvegarderGrilleTemplate() après sauvegarde
 * - dupliquerGrille() après duplication
 * 
 * FONCTIONNEMENT:
 * 1. Charge toutes les grilles depuis localStorage
 * 2. Génère les options du select
 * 3. Ajoute les options spéciales (nouvelle grille, créer)
 */
async function chargerListeGrillesTemplates() {
    const grilles = await db.get(cle('grillesTemplates')) || [];
    const select = document.getElementById('selectGrilleTemplate');

    if (!select) return;

    select.innerHTML = '<option value="">-- Nouvelle grille --</option>' +
        '<option value="new">+ Créer une nouvelle grille</option>' +
        grilles.map(grille => `<option value="${echapperHtml(grille.id)}">${echapperHtml(grille.nom)}</option>`).join('');
}

/* ===============================
   FONCTION: CHARGER GRILLE TEMPLATE
   Charge une grille pour édition
   ⚠️ NE PAS RENOMMER - Référencé dans noms_stables.json
   =============================== */

/**
 * Charge une grille de critères pour édition ou crée une nouvelle
 *
 * UTILISÉ PAR:
 * - Select "Créer ou modifier une grille" (événement onchange)
 * - chargerGrilleEnEdition() depuis le modal
 *
 * FONCTIONNEMENT:
 * 1. Récupère l'ID sélectionné
 * 2. Si vide ou "new" : mode création
 *    - Affiche champ nom
 *    - Cache bouton dupliquer
 *    - Initialise tempCriteres
 * 3. Si ID existant : mode édition
 *    - Charge la grille
 *    - Affiche ses critères
 *    - Affiche bouton dupliquer
 */
async function chargerGrilleTemplate(grilleId) {
    // Afficher le conteneur d'édition et cacher la vue hiérarchique
    const conteneurEdition = document.getElementById('conteneurEditionGrille');
    const vueHierarchique = document.getElementById('vueGrillesCriteres');
    if (conteneurEdition) conteneurEdition.classList.remove('u-hide');
    if (vueHierarchique) vueHierarchique.classList.add('u-hide');

    // Si aucun ID fourni en paramètre, lire depuis le select
    const select = document.getElementById('selectGrilleTemplate');
    const selectValue = grilleId || (select ? select.value : '');
    const nomContainer = document.getElementById('nomGrilleContainer');
    const nomInput = document.getElementById('nomGrilleTemplate');
    const btnDupliquer = document.getElementById('btnDupliquerGrille');
    const criteresContainer = document.getElementById('criteresContainer');
    const aucuneEvalDiv = document.getElementById('aucuneEvalSelectionnee');

    if (!selectValue || selectValue === 'new') {
        // Mode création nouvelle grille
        if (nomContainer) nomContainer.classList.remove('u-hide');
        if (nomInput) nomInput.value = '';
        if (criteresContainer) criteresContainer.classList.remove('u-hide');
        if (aucuneEvalDiv) aucuneEvalDiv.classList.add('u-hide');
        if (btnDupliquer) btnDupliquer.classList.add('u-hide');

        // Initialiser avec un tableau vide
        grilleTemplateActuelle = null;
        // 🔧 #625 (31 août 2026) — T7.3, décision C. Cette porte d'ENTRÉE en
        // création remet à zéro, comme `creerNouvelleGrille` : elle ne PRÉSERVE
        // plus le résidu (`|| []`), qui était précisément le chemin par lequel
        // des critères fantômes revenaient dans une grille neuve.
        // ⚠ CETTE BRANCHE EST PRÉSUMÉE MORTE au 31 août 2026, par MESURE
        // STATIQUE et SANS exécution du test §4.4 : `#selectGrilleTemplate` est
        // un `<div>` vide du bloc « Conteneurs cachés pour compatibilité »
        // (index.html), aucun `addEventListener` n'existe dans ce fichier, et
        // les quatre appelants de `chargerGrilleTemplate` passent tous l'id
        // d'une grille EXISTANTE. Le JSDoc de la fonction décrit donc une UI
        // disparue. Le retrait du div et de cette branche appartient à
        // S10 / #628 ; cette ligne est là pour que le résidu soit inoffensif
        // AU CAS OÙ la branche serait atteignable par un chemin que la mesure
        // statique n'a pas vu — une inférence statique ne distingue pas
        // « aucun chemin » de « aucun chemin que j'ai su voir ».
        // ⮕ Ce n'est pas une ceinture sur une bretelle : la purge posée dans
        // `retourVueHierarchique` ferme le cas où l'on abandonne puis revient ;
        // celle-ci couvre ce qui reste, c'est-à-dire toute autre entrée par ce
        // chemin avec un tampon encore plein.
        window.tempCriteres = [];
        afficherListeCriteres(window.tempCriteres, null);
    } else {
        // Charger la grille existante
        const grilles = await db.get(cle('grillesTemplates')) || [];
        const grille = grilles.find(g => g.id === selectValue);

        if (grille) {
            // Mettre à jour le select si un ID a été passé en paramètre
            if (grilleId && select) {
                select.value = grilleId;
            }

            grilleTemplateActuelle = grille;
            if (nomContainer) nomContainer.classList.remove('u-hide');
            if (nomInput) nomInput.value = grille.nom;
            if (criteresContainer) criteresContainer.classList.remove('u-hide');
            if (aucuneEvalDiv) aucuneEvalDiv.classList.add('u-hide');
            if (btnDupliquer) btnDupliquer.classList.remove('u-hide');

            afficherListeCriteres(grille.criteres || [], grille.id);

            // Scroll vers le conteneur d'édition
            if (conteneurEdition) {
                conteneurEdition.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        }
    }
}

/* ===============================
   FONCTION: AFFICHER FORMULAIRE CRITÈRE
   Affiche le formulaire d'ajout/modification
   ⚠️ NE PAS RENOMMER - Référencé dans noms_stables.json
   =============================== */

/**
 * Affiche et configure le formulaire de critère
 * 
 * @param {string} id - ID du critère à modifier (null pour création)
 * 
 * UTILISÉ PAR:
 * - Bouton "+ Ajouter un critère"
 * - modifierCritere(id) pour édition
 * 
 * FONCTIONNEMENT:
 * 1. Affiche le formulaire
 * 2. Cache le bouton d'ajout
 * 3. Si id fourni : mode modification
 *    - Charge les données du critère
 *    - Remplit les champs
 * 4. Sinon : mode création
 *    - Vide les champs
 */
function afficherFormCritere(id = null) {
    const form = document.getElementById('formAjoutCritere');
    const btnAjouter = document.getElementById('btnAjouterCritere');
    const btnTexte = document.getElementById('btnTexteCritere');

    if (!form || !btnAjouter) return;

    form.classList.remove('u-hide');
    btnAjouter.classList.add('u-hide');

    if (id) {
        // Mode édition
        let critere = null;
        if (grilleTemplateActuelle) {
            critere = grilleTemplateActuelle.criteres.find(c => c.id === id);
        } else if (window.tempCriteres) {
            critere = window.tempCriteres.find(c => c.id === id);
        }

        if (critere) {
            critereEnEdition = id;
            if (btnTexte) btnTexte.textContent = 'Sauvegarder';
            document.getElementById('critereNom').value = critere.nom;
            document.getElementById('criterePonderation').value = critere.ponderation || '';
            document.getElementById('critereDescription').value = critere.description || '';
            document.getElementById('critereType').value = critere.type;
            document.getElementById('critereFormule').value = critere.formule || '';
            afficherChampFormule();
        }
    } else {
        // Mode ajout
        critereEnEdition = null;
        if (btnTexte) btnTexte.textContent = 'Ajouter et continuer';
        document.getElementById('critereNom').value = '';
        document.getElementById('criterePonderation').value = '';
        document.getElementById('critereDescription').value = '';
        document.getElementById('critereType').value = typeCritereParDefautEnCours();
        document.getElementById('critereFormule').value = '';
        afficherChampFormule();
    }
}

/* ===============================
   FONCTION: MODIFIER CRITÈRE
   Lance la modification d'un critère
   ⚠️ NE PAS RENOMMER - Référencé dans noms_stables.json
   =============================== */

/**
 * Lance la modification d'un critère existant
 * 
 * @param {string} id - ID du critère à modifier
 * 
 * UTILISÉ PAR:
 * - Bouton "Modifier" dans la liste des critères
 * 
 * FONCTIONNEMENT:
 * 1. Vérifie qu'une grille est active
 * 2. Trouve le critère
 * 3. Vérifie qu'il n'est pas verrouillé
 * 4. Appelle afficherFormCritere(id)
 */
function modifierCritere(id) {
    if (!grilleTemplateActuelle && (!window.tempCriteres || window.tempCriteres.length === 0)) {
        notifications.info('Aucune grille en cours de modification');
        return;
    }

    afficherFormCritere(id);
}

/**
 * #1007, lot 2b — la ligne qu'on retire porte-t-elle des notes ? (lecture seule,
 * `ligneEmployeeParUneEvaluation`, evaluation-sauvegarde.js)
 */
function _lignePorteDesNotes(ligne) {
    return typeof window.ligneEmployeeParUneEvaluation === 'function' && window.ligneEmployeeParUneEvaluation(ligne);
}

/** #1007, lot 2b — le critère tel qu'il est écrit, lu avant l'attente de la fenêtre. */
function _critereEnBase(grilleId, critereIndex) {
    const g = (db.getSync(cle('grillesTemplates'), []) || []).find(x => x.id === grilleId);
    return (g && g.criteres && g.criteres[critereIndex]) || null;
}

/** #1007, lot 2b — après l'attente, la ligne à cet index est-elle encore celle qu'on a lue ? */
function _memeCritere(c, lu) {
    return !lu || !!(c && (lu.id ? c.id === lu.id : (!c.id && c.nom === lu.nom)));
}

/* ===============================
   FONCTION: SUPPRIMER CRITÈRE
   Supprime un critère après confirmation
   ⚠️ NE PAS RENOMMER - Référencé dans noms_stables.json
   =============================== */

/**
 * Supprime un critère de la grille
 * 
 * @param {string} id - ID du critère à supprimer
 * 
 * UTILISÉ PAR:
 * - Bouton "Supprimer" dans la liste
 * 
 * FONCTIONNEMENT:
 * 1. Vérifie qu'une grille est active
 * 2. Trouve le critère
 * 3. Vérifie qu'il n'est pas verrouillé
 * 4. Demande confirmation
 * 5. Filtre le critère de la liste
 * 6. Sauvegarde et rafraîchit
 */
async function supprimerCritere(id) {
    if (!grilleTemplateActuelle && (!window.tempCriteres || window.tempCriteres.length === 0)) {
        notifications.info('Aucune grille en cours de modification');
        return;
    }

    // #1007, lot 2b : un critère qu'une évaluation emploie porte des notes ; le codex est
    // proposé avant la question. Une grille neuve (`tempCriteres`) ne propose jamais rien.
    const critereLu = grilleTemplateActuelle ? (grilleTemplateActuelle.criteres || []).find(c => c.id === id) : null;
    const porteDesNotes = !!critereLu && _lignePorteDesNotes({ grilleId: grilleTemplateActuelle.id, critere: critereLu });
    if (porteDesNotes && typeof Codex !== 'undefined' && !(await Codex.proposerAvantSuppression('critere'))) return;
    if (await uiDialogues.confirmerAction({ message: 'Es-tu sûr de vouloir supprimer ce critère ?', texteConfirmer: 'Supprimer', variante: 'danger' })) {
        if (grilleTemplateActuelle) {
            // #957 : retiré de la version en base, pas de l'objet mémoire.
            await sauvegarderGrilleTemplate(false, (g) => {
                g.criteres = (g.criteres || []).filter(c => c.id !== id);
            });
            afficherListeCriteres(grilleTemplateActuelle.criteres, grilleTemplateActuelle.id);
        } else {
            window.tempCriteres = window.tempCriteres.filter(c => c.id !== id);
            afficherListeCriteres(window.tempCriteres, null);
        }
    }
}

/* ===============================
   FONCTION: AFFICHER LISTE CRITÈRES
   Affiche tous les critères d'une grille
   ⚠️ NE PAS RENOMMER - Référencé dans noms_stables.json
   =============================== */

/**
 * Affiche la liste complète des critères
 * 
 * @param {Array} criteres - Liste des critères
 * @param {string} grilleId - ID de la grille (ou null)
 * 
 * UTILISÉ PAR:
 * - chargerGrilleTemplate() après chargement
 * - supprimerCritere() après suppression
 * 
 * FONCTIONNEMENT:
 * 1. Si liste vide : affiche message
 * 2. Sinon : génère le HTML pour chaque critère
 * 3. Calcule le total des pondérations
 */
function afficherListeCriteres(criteres, grilleId) {
    const container = document.getElementById('listeCriteres');

    if (!container) return;

    if (!criteres || criteres.length === 0) {
        container.innerHTML = '<p class="text-muted grille-italic">Aucun critère défini pour cette grille.</p>';
        const totalSpan = document.getElementById('totalPonderationCriteres');
        const statutSpan = document.getElementById('statutPonderationCriteres');
        if (totalSpan) totalSpan.textContent = '0\u00a0%';
        if (statutSpan) statutSpan.textContent = '';
        return;
    }

    const enPoints = ponderationEnPoints(criteres);
    container.innerHTML = criteres.map(critere => `
        <div class="item-liste" style="margin-bottom: 8px; padding: 12px 15px;
             border-left: 4px solid var(--accent-primaire);
             display: flex; justify-content: space-between; align-items: center;">
            <div class="grille-flex-1">
                <div style="font-weight: 600; color: var(--accent-primaire); margin-bottom: 2px;">
                    ${echapperHtml(critere.nom)} (${texteDePonderationDuCritere(critere, enPoints)}) • ${getTypeCritereLabel(critere.type)}${critere.type === 'algorithmique' && critere.formule ? ` • ${echapperHtml(critere.formule)}` : ''}
                </div>
                ${critere.description ? `
                    <details class="grille-mt-4">
                        <summary style="cursor: pointer; color: var(--texte-secondaire); font-size: var(--taille-controle); padding: 4px 0;">
                            Voir la description
                        </summary>
                        <div style="margin-top: 8px; padding: 8px; background: var(--bleu-tres-pale);
                             border-radius: 4px; font-size: var(--taille-controle); color: var(--gris-moyen);">
                            ${echapperHtml(critere.description)}
                        </div>
                    </details>
                ` : ''}
            </div>
            <div style="white-space: nowrap; margin-left: 15px;">
                <button class="btn btn-modifier" data-action="modifierCritere" data-param="${critere.id}"
                        style="padding: 4px 10px; font-size: var(--taille-petit); margin-right: 5px;">
                    Modifier
                </button>
                <button class="btn btn-supprimer" data-action="supprimerCritere" data-param="${critere.id}"
                        style="padding: 4px 10px; font-size: var(--taille-petit);">
                    Supprimer
                </button>
            </div>
        </div>
    `).join('');

    calculerTotalPonderationCriteres(criteres);
    // #1103 (10 déc. 2026) : le total sous les critères suit aussi une grille CHARGÉE. Il ne suivait que les critères en
    // création (`tempCriteres`) : une grille existante affichait « 0 % », quel que soit son total (mesuré sous Chromium).
    afficherTotalPonderation(criteres);
}

/* ===============================
   🎯 FONCTION: AFFICHER CHAMP FORMULE
   Gère l'affichage conditionnel du champ formule
   ⚠️ NE PAS RENOMMER - Référencé dans noms_stables.json
   =============================== */

/**
 * Affiche ou masque le champ formule selon le type
 * 
 * UTILISÉ PAR:
 * - Select "Type de critère" (événement onchange)
 * - afficherFormCritere() lors du chargement
 * 
 * FONCTIONNEMENT:
 * Si type = "algorithmique" : affiche le champ formule
 * Sinon : masque le champ
 */
function afficherChampFormule() {
    const type = document.getElementById('critereType')?.value;
    const champFormule = document.getElementById('champFormule');

    if (!champFormule) return;

    toggleDisplay(champFormule, type === 'algorithmique');
}

/* ===============================
   FONCTION: SAUVEGARDER GRILLE TEMPLATE
   Enregistre la grille complète
   ⚠️ NE PAS RENOMMER - Référencé dans noms_stables.json
   =============================== */

/**
 * Sauvegarde la grille de critères dans localStorage
 * 
 * @param {boolean} silencieux - Si true, pas de notification
 * @param {Function} [appliquer] - #957 : en édition, le changement propre au geste,
 *   appliqué à la version EN BASE de la grille (jamais à `grilleTemplateActuelle`)
 *
 * UTILISÉ PAR:
 * - sauvegarderNomGrille() après changement de nom
 * 
 * FONCTIONNEMENT:
 * 1. Valide le nom de la grille
 * 2. Si grilleTemplateActuelle existe : modification
 * 3. Sinon : création avec tempCriteres
 * 4. Sauvegarde dans localStorage
 * 5. Recharge le select
 * 6. Affiche notification si pas silencieux
 */
async function sauvegarderGrilleTemplate(silencieux = false, appliquer = null) {
    let nomGrille = document.getElementById('nomGrilleTemplate')?.value?.trim();

    if (!nomGrille) {
        if (!silencieux) {
            notifications.warning('Le nom de la grille est obligatoire');
        } else if (grilleTemplateActuelle && window.temoinEnregistrement) {
            // Lot E1 (D3) : un nom vidé sur une grille existante le dit, par le témoin.
            window.temoinEnregistrement.nonEnregistre('le nom ne peut pas être vide.', 'Modifier la grille', cle('grillesTemplates'));
        }
        return;
    }

    // ⚠ Cette lecture sert à POSER LA QUESTION du doublon, pas de base à
    // l'écriture : `verifierEtGererDoublon` peut attendre l'utilisateur. La
    // collection écrite plus bas est relue DANS la file.
    const grilles = await db.get(cle('grillesTemplates')) || [];
    let ecraserLeDoublon = false;

    // ✅ AJOUT (6 jan 2026) : Vérification des doublons
    const idActuel = grilleTemplateActuelle?.id || null;
    const isCreation = !grilleTemplateActuelle;
    const isNameChange = grilleTemplateActuelle && grilleTemplateActuelle.nom !== nomGrille;

    if ((isCreation || isNameChange) && typeof verifierEtGererDoublon === 'function') {
        // #967 — un homonyme employé est refusé par la question elle-même.
        // ⚠ Issue 3, notée en mesurant #967 : le nom part au `change`, donc au clic dans
        // la liste ; si ce clic ouvre l'homonyme pendant la question, l'écriture plus bas
        // vise la grille ouverte, ne la trouve plus après le retrait par le nom et refuse
        // (« Elle n'appartient pas au trimestre actif ») : rien n'est écrit, rien ne
        // disparaît, mais le motif dit est faux et le nouveau nom n'est pas posé.
        const resultat = await verifierEtGererDoublon('grille', nomGrille, grilles, idActuel, {
            porteursHomonymes: (homonymes) => compterPorteursHomonymesGrille(homonymes)
        });

        if (resultat === null) {
            // Utilisateur a annulé
            return;
        }

        if (resultat && resultat.action === 'renommer') {
            nomGrille = resultat.nouveauNom;
            document.getElementById('nomGrilleTemplate').value = nomGrille;
        }

        if (resultat && resultat.action === 'ecraser') {
            // Le retrait de l'homonyme est REPORTÉ dans la file, avec l'écriture.
            // #967 : seul un homonyme que rien n'emploie arrive ici.
            ecraserLeDoublon = true;
        }
    }


    let horsTrimestreActif = false;

    // Lot E1 (D0 point 2) : par le témoin commun. Un échec y est dit ; ici, on se tait.
    try {
    await modifierEtAnnoncer(cle('grillesTemplates'), (lues) => {
    let grillesEnFile = lues || [];

    // L'homonyme n'est retiré qu'ici : entre la question et l'écriture, la
    // collection a pu changer.
    if (ecraserLeDoublon) {
        grillesEnFile = grillesEnFile.filter(g => g.nom !== nomGrille);
    }

    if (grilleTemplateActuelle) {
        // Mode édition
        const index = grillesEnFile.findIndex(g => g.id === grilleTemplateActuelle.id);
        if (index === -1) {
            // 🔧 #466/CO-16 (21 août 2026) : la branche absente produisait un
            // « sauvegardée ! » SANS écriture quand la grille éditée n'est pas
            // dans le namespace du trimestre actif (édition à cheval sur une
            // bascule). Refus bruyant, patron de la sentinelle horaire (29 mai).
            horsTrimestreActif = true;
            return undefined;
        }

        // #957 (26 sept. 2026) — L'ÉCRITURE PART DE LA GRILLE EN BASE, pas de
        // `grilleTemplateActuelle`. Cet objet mémoire n'est pas tenu à jour par
        // les écritures partielles (ajouter un critère, les sous-critères, les
        // catégories, la bibliothèque, d'autres modules : 23 écrivains recensés) ;
        // le réécrire entier effaçait ce qu'elles venaient d'écrire — « + Ajouter
        // un critère » puis « Enregistrer » : 5 → 6 → 5, sous « sauvegardée ! ».
        // Ce que ce formulaire possède (nom, description) est posé sur la version
        // en base ; un geste qui change autre chose passe son changement par
        // `appliquer`, exécuté sur cette même version, dans la file.
        let grille = Object.assign({}, grillesEnFile[index], {
            nom: nomGrille,
            description: document.getElementById('descriptionGrille')?.value?.trim() || '',
            dateModification: new Date().toISOString()
        });
        if (typeof appliquer === 'function') appliquer(grille);

        // 🆕 Beta 95.4 : Ajouter contributeur si l'utilisateur actif n'est pas l'auteur
        if (typeof ajouterContributeurSiNecessaire === 'function') {
            grille = ajouterContributeurSiNecessaire(grille);
        }

        grillesEnFile[index] = grille;
        grilleTemplateActuelle = grille;
    } else {
        // Mode création
        // 🆕 Beta 95.3 : Capturer discipline depuis infoCours
        const infoCours = typeof db !== 'undefined' && db.getSync ? db.getSync('infoCours', {}) : {};
        const discipline = infoCours?.discipline || '';

        // Auteur CC = identité de l'utilisateur (Plan 1 §4.4)
        const identiteUtilisateur = obtenirIdentiteCCUtilisateur();

        const nouvelleGrille = {
            id: genererIdUnique('GRILLE_'),
            nom: nomGrille,
            criteres: window.tempCriteres || [],
            // Lot 1 (3 sept. 2026) : le type choisi au menu — seulement s'il l'a été.
            ...(TYPES_GRILLE.includes(window.tempTypeGrille) ? { type: window.tempTypeGrille } : {}),
            discipline: discipline, // 🆕 Beta 95.3
            description: document.getElementById('descriptionGrille')?.value?.trim() || '',
            dateCreation: new Date().toISOString(),
            dateModification: new Date().toISOString(),
            dansBibliotheque: true,  // ✅ AJOUT (8 décembre 2025) - Nouvelle grille dans bibliothèque par défaut
            metadata_cc: {
                auteur_original: identiteUtilisateur,
                date_creation: new Date().toISOString().split('T')[0],
                contributeurs: []
            }
        };
        grillesEnFile.push(nouvelleGrille);
        grilleTemplateActuelle = nouvelleGrille;

        // Nettoyer les critères temporaires
        window.tempCriteres = [];
        window.tempTypeGrille = '';
    }

    return grillesEnFile;
    }, [], { geste: isCreation ? 'Créer la grille' : 'Modifier la grille' });
    } catch (e) {
        return;
    }

    if (horsTrimestreActif) {
        console.warn('[Grilles] Sauvegarde refusée : grille', grilleTemplateActuelle.id, 'absente du trimestre actif', cle('grillesTemplates'));
        notifications.erreur(
            'Impossible d\'enregistrer cette grille',
            'Elle n\'appartient pas au trimestre actif. Bascule sur son trimestre pour la modifier.'
        );
        return;
    }

    window.mesurerGesteSi?.(isCreation, 'Grille créée');

    // Recharger la liste des grilles
    await chargerListeGrillesTemplates();

    // Rafraîchir la nouvelle vue hiérarchique
    await afficherToutesLesGrillesCriteres();

    // ✅ AJOUT (8 décembre 2025) : Rafraîchir la barre latérale
    await afficherListeGrilles();

    // Sélectionner la grille actuelle
    const select = document.getElementById('selectGrilleTemplate');
    if (select && grilleTemplateActuelle) {
        select.value = grilleTemplateActuelle.id;
    }

    // Lot E1 (D3) : en modification, le témoin a dit « Enregistré » ; seul le geste
    // de création a son message.
    if (!silencieux && isCreation) {
        notifications.succes(`Grille «\u00a0${nomGrille}\u00a0» créée.`);
    }

    // #483 (11 oct. 2026) — des pondérations qui ne font pas 100 % : le geste explicite
    // (créer, « Sauvegarder la grille ») le CONFIRME, sans bloquer. L'éditeur montrait déjà
    // le total en couleur ; rien ne le disait au moment d'enregistrer. Même somme que
    // `calculerTotalPonderationCriteres`. Les sauvegardes automatiques se taisent.
    // Relecture de Cowork (11 oct.) : « Supprimer un critère » passe aussi ici, non silencieux,
    // AVEC une modification à appliquer ; il ne doit pas confirmer un total (l'ajout et le
    // changement de pondération se taisent). Le geste explicite, lui, n'en apporte aucune :
    // « Sauvegarder la grille » et sauvegarderGrilleComplete.
    const gesteExplicite = !silencieux && !appliquer;
    const criteresEnregistres = (grilleTemplateActuelle && grilleTemplateActuelle.criteres) || [];
    if (gesteExplicite && criteresEnregistres.length > 0) {
        const etat = etatPonderation(criteresEnregistres);   // #1149, lot 3a : la règle du total et de la chaîne
        // #1104 (décision de Grégoire du 4 nov. 2026, 10 h 22) : garder « % » et cet avertissement, et dire
        // sur quoi la note se calcule — `calculerNote` (evaluation-calcul.js) rapporte à la somme des pondérations.
        // Mots de Grégoire du 4 nov. 2026 (deux phrases, pas de point-virgule).
        if (!etat.reglee) {
            // À 0 (aucune pondération posée), aucune note ne se calcule : la phrase s'arrête au total.
            const base = etat.total > 0 ? '. La note reste sur 100\u00a0: chaque critère pèse en proportion de ce total.' : '.';
            notifications.warning(`Grille enregistrée : ses critères totalisent ${etat.total}\u00a0%, pas 100\u00a0%${base}`);
        }
    }
}

/* ===============================
   FONCTION: SAUVEGARDER NOM GRILLE
   Sauvegarde automatique du nom
   ⚠️ NE PAS RENOMMER - Référencé dans noms_stables.json
   =============================== */

/**
 * Sauvegarde automatique quand le nom change
 * 
 * UTILISÉ PAR:
 * - Input "Nom de la grille" (événement onchange)
 * 
 * FONCTIONNEMENT:
 * Appelle sauvegarderGrilleTemplate(true) en mode silencieux
 */
function sauvegarderNomGrille() {
    if (grilleTemplateActuelle) {
        const ecriture = sauvegarderGrilleTemplate(true);
        const liberer = () => { if (sauvegardeNomGrilleEnCours === ecriture) sauvegardeNomGrilleEnCours = null; };
        sauvegardeNomGrilleEnCours = ecriture;
        ecriture.then(liberer, liberer);
    }
}
// 31 oct. 2026 — voir enregistrerFormulaireGrilleOuverte : le nom part au `change`, donc au clic même.
let sauvegardeNomGrilleEnCours = null;

/* ===============================
   FONCTION: AFFICHER GRILLES CRITÈRES
   Affiche le modal des grilles existantes
   ⚠️ NE PAS RENOMMER - Référencé dans noms_stables.json
   =============================== */

/**
 * Affiche le modal avec toutes les grilles disponibles
 * 
 * UTILISÉ PAR:
 * - Bouton "Voir les grilles existantes"
 * 
 * FONCTIONNEMENT:
 * 1. Charge toutes les grilles
 * 2. Si liste vide : affiche message
 * 3. Sinon : génère le HTML pour chaque grille
 * 4. Affiche le modal
 */
async function afficherGrillesCriteres() {
    const grilles = await db.get(cle('grillesTemplates')) || [];
    const listeDiv = document.getElementById('listeGrilles');

    if (!listeDiv) return;

    if (grilles.length === 0) {
        listeDiv.innerHTML = `
            <div style="padding: 20px; background: var(--bleu-tres-pale); border-radius: 6px; 
                 text-align: center; color: var(--bleu-leger);">
                <p>Aucune grille de critères disponible</p>
                <small>Crée d'abord une grille de critères pour pouvoir la réutiliser</small>
            </div>
        `;
    } else {
        listeDiv.innerHTML = grilles.map(grille => `
            <div class="item-liste" style="background: var(--bleu-tres-pale); padding: 15px; margin-bottom: 15px;">
                <div class="grille-flex-between-mb10">
                    <div>
                        <strong style="color: var(--accent-primaire);">${echapperHtml(grille.nom)}</strong>
                        <small style="color: var(--bleu-leger); margin-left: 10px;">
                            ${new Date(grille.dateCreation).toLocaleDateString()}
                        </small>
                        ${grille.baseSur ? `<br><small class="grille-texte-bleu-leger">(basé sur ${echapperHtml(grille.baseSur)})</small>` : ''}
                    </div>
                    <div class="grille-nowrap">
                        <button class="btn btn-principal" data-action="chargerGrilleEnEdition" data-param="${grille.id}">
                            Charger
                        </button>
                        <button class="btn btn-modifier" data-action="dupliquerGrille" data-param="${grille.id}">
                            Dupliquer
                        </button>
                        <button class="btn btn-supprimer" data-action="supprimerGrille" data-param="${grille.id}">
                            Supprimer
                        </button>
                    </div>
                </div>
                <div style="color: var(--gris-moyen); font-size: var(--taille-controle);">
                    <span class="grille-mr-20">${grille.criteres?.length || 0} critères</span>
                    <span>Pondération totale : ${texteDuTotal(grille.criteres, etatPonderation(grille.criteres).total)}</span>
                </div>
                <details class="u-mt-10">
                    <summary style="cursor: pointer; color: var(--texte-secondaire); font-size: var(--taille-controle);">
                        Voir les critères
                    </summary>
                    <div style="margin-top: 10px; padding: 10px; background: var(--surface-conteneur, #162c36); border-radius: 4px;">
                        ${(grille.criteres || []).map(c => `
                            <div style="margin-bottom: 8px; padding-bottom: 8px; border-bottom: 1px solid var(--bleu-tres-pale);">
                                <strong>${echapperHtml(c.nom)}</strong> (${texteDePonderationDuCritere(c, ponderationEnPoints(grille.criteres))} - ${getTypeCritereLabel(c.type)})
                                ${c.description ? `<br><small style="color: var(--gris-moyen);">${echapperHtml(c.description)}</small>` : ''}
                            </div>
                        `).join('')}
                    </div>
                </details>
            </div>
        `).join('');
    }

    const modal = document.getElementById('modalGrilles');
    if (modal) modal.classList.remove('u-hide');
}

/* ===============================
   ❌ FONCTION: FERMER MODAL GRILLES
   Ferme le modal des grilles
   ⚠️ NE PAS RENOMMER - Référencé dans noms_stables.json
   =============================== */

/**
 * Ferme le modal des grilles existantes
 * 
 * UTILISÉ PAR:
 * - Bouton de fermeture du modal
 * - Clic en dehors du modal
 * 
 * FONCTIONNEMENT:
 * Cache simplement le modal
 */
function fermerModalGrilles() {
    const modal = document.getElementById('modalGrilles');
    if (modal) modal.classList.add('u-hide');
}

/* ===============================
   FONCTION: CHARGER GRILLE EN ÉDITION
   Charge une grille depuis le modal
   ⚠️ NE PAS RENOMMER - Référencé dans noms_stables.json
   =============================== */

/**
 * Charge une grille pour édition depuis le modal
 * 
 * @param {string} grilleId - ID de la grille
 * 
 * UTILISÉ PAR:
 * - Bouton "Utiliser" dans le modal
 * 
 * FONCTIONNEMENT:
 * 1. Trouve la grille
 * 2. Met à jour le select
 * 3. Appelle chargerGrilleTemplate()
 * 4. Ferme le modal
 */
async function chargerGrilleEnEdition(grilleId) {
    const grilles = await db.get(cle('grillesTemplates')) || [];
    const grille = grilles.find(g => g.id === grilleId);

    if (grille) {
        const select = document.getElementById('selectGrilleTemplate');
        if (select) select.value = grilleId;
        await chargerGrilleTemplate();
        fermerModalGrilles();
    }
}

/* ===============================
   FONCTION: SUPPRIMER GRILLE
   Supprime une grille après confirmation
   ⚠️ NE PAS RENOMMER - Référencé dans noms_stables.json
   =============================== */

/**
 * Supprime une grille de critères
 * 
 * @param {string} grilleId - ID de la grille
 * 
 * UTILISÉ PAR:
 * - Bouton "Supprimer" dans le modal
 * 
 * FONCTIONNEMENT:
 * 1. Demande confirmation
 * 2. Filtre la grille de la liste
 * 3. Sauvegarde dans localStorage
 * 4. Rafraîchit le modal
 */
/**
 * #967 — tout ce qui nomme une grille, dans des magasins déjà lus. Pure.
 * Même forme que `compterPorteursEchelleDans` (echelles.js) : la phrase de refus
 * les décrit par `decrirePorteursEchelle`. Les cartouches ne nomment pas leur
 * grille par un champ : elles vivent sous `cartouches_<grilleId>` (#624).
 * @param {string} grilleId
 * @param {{evaluations: Array, productions: Array, pratiques: Array, cartouchesParGrille: Object}} magasins
 */
function compterPorteursGrilleDans(grilleId, magasins) {
    const liste = (x) => Array.isArray(x) ? x : (x ? [x] : []);
    const m = magasins || {};
    const nommeLaGrille = (x) => !!x && x.grilleId === grilleId;
    const nb = {
        evaluations: liste(m.evaluations).filter(nommeLaGrille).length,
        productions: liste(m.productions).filter(nommeLaGrille).length,
        pratiques: liste(m.pratiques).filter(p => !!p && p.configuration && p.configuration.grilleId === grilleId).length,
        cartouches: Array.isArray((m.cartouchesParGrille || {})[grilleId]) ? m.cartouchesParGrille[grilleId].length : 0
    };
    nb.total = nb.evaluations + nb.productions + nb.pratiques + nb.cartouches;
    return nb;
}

/**
 * #967 — les porteurs réunis des homonymes qu'« Écraser » retirerait (trimestre actif).
 * Lecture hors file : elle sert à refuser, jamais de base à une écriture.
 */
async function compterPorteursHomonymesGrille(homonymes) {
    const cartouchesParGrille = {};
    for (const h of (homonymes || [])) {
        if (h && h.id) cartouchesParGrille[h.id] = await db.get(cle(`cartouches_${h.id}`));
    }
    const magasins = {
        evaluations: await db.get(cle('evaluationsSauvegardees')) || [],
        productions: await db.get(cle('productions')) || [],
        pratiques: await db.get(cle('pratiquesConfigurables')) || [],
        cartouchesParGrille
    };
    const nb = { evaluations: 0, productions: 0, pratiques: 0, cartouches: 0, total: 0 };
    (homonymes || []).forEach(h => {
        const n = compterPorteursGrilleDans(h.id, magasins);
        Object.keys(nb).forEach(k => { nb[k] += n[k]; });
    });
    return nb;
}

async function supprimerGrille(grilleId) {
    // #624 — PORTE NUE REFERMEE. Ce chemin supprimait sans vérifier AUCUNE
    // dépendance : les cartouches ancrées sous `cartouches_<grilleId>` devenaient
    // introuvables, sans un mot. Il passe désormais par le chemin unique, qui
    // bloque, nomme les cartouches, et offre de les déplacer.
    await supprimerGrilleAvecPorteDeSortie(grilleId, {
        apres: async () => {

            // Rafraîchir le modal, le select, la vue hiérarchique et la barre
            // latérale. La notification est posée par le chemin unique.
            await afficherGrillesCriteres();
            await chargerListeGrillesTemplates();
            await afficherToutesLesGrillesCriteres();
            await afficherListeGrilles();
        }
    });
}

/* ===============================
   📑 FONCTION: DUPLIQUER GRILLE
   Duplique une grille depuis le modal
   ⚠️ NE PAS RENOMMER - Référencé dans noms_stables.json
   =============================== */

/**
 * Duplique une grille existante
 * 
 * @param {string} grilleId - ID de la grille à dupliquer
 * 
 * UTILISÉ PAR:
 * - Bouton "Dupliquer" dans le modal
 *   ⚠ 19 nov. 2026 (assemblage de la release), mesuré au navigateur : AUCUN ÉCRAN n'atteint ce geste.
 *   Ses deux boutons s'écrivent dans `#listeGrilles`, absent d'index.html, et dans `#vueGrillesCriteres`,
 *   rangé sous un `div.u-hide` (« Conteneurs cachés pour compatibilité »). Seule la console y mène.
 *   Il RÉGÉNÈRE les ids des critères, à l'inverse de la règle du 19 nov. (« Dupliquer » les garde : le
 *   report d'une évaluation qui change de grille et le rattachement des cartouches passent par eux).
 *   Ne pas le rebrancher sans l'aligner sur `dupliquerGrilleDepuisSidebar`.
 *
 * FONCTIONNEMENT:
 * 1. Trouve la grille originale
 * 2. Demande un nouveau nom
 * 3. Crée une copie avec nouveaux IDs
 * 4. Sauvegarde
 * 5. Charge la nouvelle grille
 */
async function dupliquerGrille(grilleId) {
    // ⚠ Lecture hors file : elle sert à proposer un nom de copie. La saisie du nom
    // ci-dessous est la plus longue fenêtre du geste — la collection est relue
    // DANS la file au moment d'écrire.
    const grilles = await db.get(cle('grillesTemplates')) || [];
    const grilleOriginale = grilles.find(g => g.id === grilleId);

    if (!grilleOriginale) {
        notifications.erreur('Grille introuvable');
        return;
    }

    // Fermer le modal
    fermerModalGrilles();

    // Demander le nom de la nouvelle grille
    const nouveauNom = await uiDialogues.demanderSaisie({ titre: 'Dupliquer la grille', message: 'Nom de la nouvelle grille :',
        valeurInitiale: nommerCopie(grilleOriginale.nom, grilles), texteConfirmer: 'Dupliquer' });

    if (!nouveauNom || nouveauNom.trim() === '') {
        return;
    }

    // Auteur de l'utilisateur actif (CC BY) ; sans profil, le mot du point unique (#1079, 2.115)
    const auteurActif = (typeof obtenirProfilAuteurActifSync === 'function'
        ? obtenirProfilAuteurActifSync()?.auteur_original
        : null) || (typeof AUTEUR_SANS_PROFIL === 'string' ? AUTEUR_SANS_PROFIL : 'Inconnu');

    // Créer la nouvelle grille. Elle devient un nouvel original de l'utilisateur,
    // avec trace d'origine `inspireDe` (respect CC BY quel que soit l'auteur source).
    // Si la source était une démo, le nouvel item perd le flag isDemo.
    const nouvelleGrille = {
        id: genererIdUnique('GRILLE_'),
        nom: nouveauNom.trim(),
        // Lot 1 (3 sept. 2026) : le type déclaré suit la copie, comme ceux de ses critères.
        ...(TYPES_GRILLE.includes(grilleOriginale.type) ? { type: grilleOriginale.type } : {}),
        // #1298 (19 nov. 2026) : chaque critère copié EN PROFONDEUR — l'étalement `{ ...c }`
        // partageait ses sous-objets (`descripteurs`…) avec la source, mesuré quand la
        // collection est servie par le cache mémoire de `db` (au-delà de 25 Ki caractères).
        criteres: grilleOriginale.criteres.map(c => ({
            ...JSON.parse(JSON.stringify(c)),
            id: genererIdUnique('CR_')
        })),
        dateCreation: new Date().toISOString(),
        dateModification: new Date().toISOString(),
        auteur: auteurActif,
        isDemo: false,
        // ✅ D5 — provenance COMPLÈTE (`sourceId` compris). Avant, l'objet était
        // construit à la main sur trois clés : deux grilles homonymes rendaient la
        // filiation indécidable.
        inspireDe: BibliothequeUI.forgerInspireDe(grilleOriginale),
        dansBibliotheque: true  // ✅ AJOUT (Beta 95.2) — la copie doit atterrir dans la bibliothèque
    };

    // Sauvegarder
    await modifierEtAnnoncer(cle('grillesTemplates'), (lues) => {
        const liste = lues || [];
        liste.push(nouvelleGrille);
        return liste;
    }, [], { geste: 'Dupliquer la grille' });

    // Charger la nouvelle grille en édition
    grilleTemplateActuelle = nouvelleGrille;
    await chargerListeGrillesTemplates();
    await afficherToutesLesGrillesCriteres();
    // ✅ AJOUT (Beta 95.2) : Rafraîchir la sidebar
    await afficherListeGrilles();
    const select = document.getElementById('selectGrilleTemplate');
    if (select) select.value = nouvelleGrille.id;
    await chargerGrilleTemplate();

    notifications.succes(`Grille "${nouvelleGrille.nom}" créée à partir de "${grilleOriginale.nom}" !`);
}

/* ===============================
   FONCTION: GET TYPE CRITÈRE LABEL
   Retourne le libellé d'un type
   ⚠️ NE PAS RENOMMER - Référencé dans noms_stables.json
   =============================== */

/**
 * Convertit un code de type en libellé lisible
 * 
 * @param {string} type - Code du type
 * @returns {string} - Libellé du type
 * 
 * UTILISÉ PAR:
 * - afficherListeCriteres() pour l'affichage
 * - afficherGrillesCriteres() dans le modal
 * 
 * TYPES DISPONIBLES:
 * - holistique : Holistique (jugement global)
 * - analytique : Analytique (points par élément)
 * - algorithmique : Algorithmique (calcul automatique)
 */
/**
 * La dissection, lot 2a, C2 (verdict de Cowork, 18 oct. 2026) : une grille dont TOUS les critères
 * sont analytiques (`grilleEntierementEnPoints`, #941) compte des POINTS ; son total et sa colonne
 * de pondération le disent, sans « % », et ne se mesurent pas à 100. Affichage seulement : aucun
 * calcul ne change.
 * #1103 (Grégoire, 10 déc. 2026, 16 h à 16 h 53, sur les deux captures) : une grille MIXTE, qui mêle des critères
 * analytiques (en points) à d'autres, s'affiche EN POINTS elle aussi (« Total : 50 points ») ; la pondération de chaque
 * critère holistique ou algorithmique se lit comme ses points. Avant, elle gardait ses « % », un total mesuré à 100 et
 * l'avertissement « pas 100 % ». Affichage de Grilles de critères seulement : `grilleEntierementEnPoints` (la grille
 * qui se note sans échelle, #941) ne change pas, ni aucun calcul.
 */
function ponderationEnPoints(criteres) {
    const liste = criteres || [];
    if (typeof window.grilleEntierementEnPoints === 'function' && window.grilleEntierementEnPoints({ criteres: liste })) return true;
    return liste.some(c => c && c.type === 'analytique');
}

/** « 30 points », « 1 point » ; ou « 30 % », hors d'une grille en points. Validé G. 18 oct. ; l'insécable et la virgule, #1137 (22 oct.). */
function texteDePonderation(n, enPoints) {
    return enPoints ? formaterNombre(n) + (Math.abs(n) >= 2 ? ' points' : ' point') : formaterPourcentage(n);
}

/**
 * La dissection, lot 9 (`CONSIGNE-LOT-2026-10-18-dissection-9-creer-quand-meme.md`) : un critère peut être
 * créé SANS pondération (`null`), à compléter ici. La règle de l'absence est celle de la note
 * (`ponderationAbsente`, evaluation-calcul.js). Textes validés G. 18 oct. 20 h 08.
 */
function critereSansPonderation(c) {
    return typeof window.ponderationAbsente === 'function' && window.ponderationAbsente(c);
}

/** La pondération d'un critère, ou « sans points » / « sans pondération » : jamais « null point » ni « NaN% ». */
function texteDePonderationDuCritere(c, enPoints) {
    if (critereSansPonderation(c)) return enPoints ? 'sans points' : 'sans pondération';
    return texteDePonderation(c.ponderation || 0, enPoints);
}

/** Le total ; en points, suivi du nombre de critères qui n'ont pas encore de points. Le signal part quand tous en ont. */
function texteDuTotal(criteres, total) {
    const enPoints = ponderationEnPoints(criteres);
    const n = enPoints ? (criteres || []).filter(critereSansPonderation).length : 0;
    return texteDePonderation(total, enPoints) + (n ? ' (' + n + (n > 1 ? ' critères sans points)' : ' critère sans points)') : '');
}

/**
 * #1149, lot 3a (24 oct. 2026) — L'ÉTAT DE LA PONDÉRATION : une seule règle pour le total affiché sous
 * les critères et pour l'étape « Pondération » de la chaîne de la grille. Avant, quatre sommes de deux
 * façons et trois façons de colorer le total. La somme est celle de l'avertissement à l'enregistrement
 * (`parseInt` : une pondération décimale enregistrée, 12,5, compte 12). Une grille en points est réglée.
 */
function etatPonderation(criteres) {
    const liste = criteres || [];
    const total = liste.reduce((sum, c) => sum + (parseInt(c && c.ponderation) || 0), 0);
    const enPoints = ponderationEnPoints(liste);
    return {
        total: total,
        enPoints: enPoints,
        reglee: enPoints || total === 100,
        enDessous: !enPoints && total < 100,
        auDessus: !enPoints && total > 100
    };
}

/**
 * La couleur du total : orange sous 100 %, rouge au-dessus, vert à 100 %, aucune en points. Les jetons
 * passent 4,5:1 dans les deux modes ; `.bc-attention` et `.bc-critique` (styles.css) lisent les mêmes.
 */
function couleurDuTotal(etat) {
    if (etat.enPoints) return '';
    if (etat.enDessous) return 'var(--alerte-texte-attention)';
    if (etat.auDessus) return 'var(--etat-erreur-texte)';
    return 'var(--etat-valide-texte)';
}

/** Le total sous les critères (`#totalPonderationAffichage`), puis la chaîne, au même moment. */
function afficherTotalPonderation(criteres) {
    const totalElement = document.getElementById('totalPonderationAffichage');
    if (totalElement) {
        const etat = etatPonderation(criteres);
        totalElement.textContent = texteDuTotal(criteres, etat.total);
        totalElement.style.color = couleurDuTotal(etat);
    }
    rendreChaineGrille(criteres);
}

/**
 * #1149, lot 3a — LES TROIS ÉTAPES DE LA GRILLE (validées par Grégoire, 24 oct., 19 h 04). Fonction pure :
 * les critères (du formulaire en création, du stockage sinon), les productions que l'écran des productions
 * montre, l'identifiant de la grille (aucun en création).
 * « Critères » compte les critères nommés : un critère sans nom n'est pas encore un critère.
 */
function etapesChaineGrille(criteres, productions, grilleId) {
    const nommes = (criteres || []).filter(c => c && String(c.nom == null ? '' : c.nom).trim()).length;
    const etat = etatPonderation(criteres);
    const nbProd = grilleId ? (productions || []).filter(p => p && p.grilleId === grilleId).length : 0;
    return [
        { id: 'criteres', libelle: 'Critères', reglee: nommes > 0,
          info: nommes === 0 ? 'aucun' : nommes + (nommes > 1 ? ' critères' : ' critère') },
        { id: 'ponderation', libelle: 'Pondération', reglee: etat.reglee,
          info: etat.enPoints ? 'en points' : formaterPourcentage(etat.total),
          ton: etat.enDessous ? 'attention' : etat.auDessus ? 'critique' : '' },
        { id: 'production', libelle: 'Production', arrivee: true, reglee: nbProd > 0,
          info: nbProd === 0 ? 'aucune' : nbProd + ' prod.' }
    ];
}

/** Dessine la chaîne en tête de la fiche ; elle paraît et part avec la fiche (`#conteneurEditionGrille`). */
function rendreChaineGrille(criteres) {
    const conteneur = document.getElementById('chaineGrille');
    if (!conteneur || typeof ChaineEtapes === 'undefined') return;
    const grilleId = grilleTemplateActuelle ? grilleTemplateActuelle.id : null;
    // Le compte des productions : la règle du menu des productions (productions-liste.js, #1149 lot 3b).
    const productions = typeof productionsVisiblesPourLaChaine === 'function' ? productionsVisiblesPourLaChaine() : [];
    ChaineEtapes.dessiner(conteneur, etapesChaineGrille(criteres, productions, grilleId),
        { libelle: 'Étapes de la grille', surClic: suivreEtapeDeLaGrille });
}

/** Le clic : « Critères » descend à la liste, « Pondération » au total, « Production » ouvre les productions. */
function suivreEtapeDeLaGrille(idEtape) {
    if (idEtape === 'production') {
        if (typeof afficherSousSection === 'function') afficherSousSection('conception-productions');
        return;
    }
    const cible = document.getElementById(idEtape === 'criteres' ? 'listeCriteres' : 'totalPonderationAffichage');
    if (cible) cible.scrollIntoView({ behavior: 'smooth', block: idEtape === 'criteres' ? 'start' : 'center' });
}

function getTypeCritereLabel(type) {
    const labels = {
        'holistique': 'Holistique',
        'analytique': 'Analytique',
        'algorithmique': 'Algorithmique'
    };
    return labels[type] || type;
}

/* ===============================
   FONCTION: CALCULER TOTAL PONDÉRATION
   Calcule et affiche le total des pondérations
   ⚠️ NE PAS RENOMMER - Référencé dans noms_stables.json
   =============================== */

/**
 * Calcule la pondération totale et met à jour l'affichage
 * 
 * @param {Array} criteres - Liste des critères
 * 
 * UTILISÉ PAR:
 * - afficherListeCriteres() après affichage
 * 
 * FONCTIONNEMENT:
 * 1. Calcule la somme des pondérations
 * 2. Affiche le total
 * 3. Affiche un statut coloré :
 *    - Vert si = 100%
 *    - Orange si < 100%
 *    - Rouge si > 100%
 */
function calculerTotalPonderationCriteres(criteres) {
    const total = etatPonderation(criteres).total;
    const totalSpan = document.getElementById('totalPonderationCriteres');
    const statutSpan = document.getElementById('statutPonderationCriteres');

    if (!totalSpan || !statutSpan) return;

    if (ponderationEnPoints(criteres)) {
        totalSpan.textContent = texteDuTotal(criteres, total);
        totalSpan.style.color = '';
        statutSpan.textContent = '';
        return;
    }

    totalSpan.textContent = formaterPourcentage(total);

    if (total === 100) {
        totalSpan.style.color = 'var(--niveau-attention-minimal)';
        statutSpan.innerHTML = '<span class="grille-texte-minimal"><span class="icone-inline icone-inline--check" aria-hidden="true"></span>Pondération complète</span>';
    } else if (total < 100) {
        totalSpan.style.color = 'var(--niveau-attention-modere)';
        statutSpan.innerHTML = `<span class="grille-texte-modere">${formaterPourcentage(100 - total)} manquant</span>`;   // security-ok: formaterPourcentage ne rend que chiffres, virgule, U+00A0 et « % » (ou '')
    } else {
        totalSpan.style.color = 'var(--niveau-attention-critique)';
        statutSpan.innerHTML = `<span class="grille-texte-critique">${formaterPourcentage(total - 100)} en trop</span>`;   // security-ok: formaterPourcentage ne rend que chiffres, virgule, U+00A0 et « % » (ou '')
    }
}

/* ===============================
   NOUVELLE VUE HIÉRARCHIQUE
   Affichage toutes les grilles avec leurs critères
   =============================== */

/**
 * Affiche toutes les grilles avec leurs critères
 *
 * FONCTIONNEMENT:
 * - Utilise <details> pour sections repliables
 * - Chaque grille montre ses critères
 * - Bouton contextuel pour ajouter un critère à la grille
 * - Affiche totaux de pondération
 */
async function afficherToutesLesGrillesCriteres() {
    const container = document.getElementById('vueGrillesCriteres');
    if (!container) {
        console.error('❌ Conteneur vueGrillesCriteres introuvable');
        return;
    }

    const grilles = await db.get(cle('grillesTemplates')) || [];

    if (grilles.length === 0) {
        container.innerHTML = `
            <div style="padding: 20px; background: var(--bleu-tres-pale); border-radius: 6px; text-align: center;">
                <p class="grille-texte-bleu-leger">Aucune grille définie</p>
                <small>Crée une grille en utilisant le formulaire ci-dessous</small>
            </div>
        `;
        return;
    }

    /**
     * Fonction helper pour générer le HTML d'un critère (format compact optimisé)
     */
    function genererHtmlCritere(critere, grilleId, enPoints) {
        return `
            <div class="item-liste" style="margin-bottom: 8px; padding: 12px 15px;
                 border-left: 4px solid var(--accent-primaire);
                 display: flex; justify-content: space-between; align-items: center;
                 transition: background 0.2s;">
                <div class="grille-flex-1">
                    <div style="font-weight: 600; color: var(--accent-primaire); margin-bottom: 2px;">
                        ${echapperHtml(critere.nom)} (${texteDePonderationDuCritere(critere, enPoints)}) • ${getTypeCritereLabel(critere.type)}${critere.type === 'algorithmique' && critere.formule ? ` • ${echapperHtml(critere.formule)}` : ''}
                    </div>
                    ${critere.description ? `
                        <details class="grille-mt-4">
                            <summary style="cursor: pointer; color: var(--texte-secondaire); font-size: var(--taille-controle); padding: 4px 0;">
                                Voir la description
                            </summary>
                            <div style="margin-top: 8px; padding: 8px; background: var(--bleu-tres-pale);
                                 border-radius: 4px; font-size: var(--taille-controle); color: var(--gris-moyen);">
                                ${echapperHtml(critere.description)}
                            </div>
                        </details>
                    ` : ''}
                </div>
                <div style="white-space: nowrap; margin-left: 15px;">
                    <button class="btn btn-modifier" data-action="modifierCritere" data-param="${critere.id}"
                            style="padding: 4px 10px; font-size: var(--taille-petit); margin-right: 5px;">
                        Modifier
                    </button>
                    <button class="btn btn-supprimer" data-action="supprimerCritere" data-param="${critere.id}"
                            style="padding: 4px 10px; font-size: var(--taille-petit);">
                        Supprimer
                    </button>
                </div>
            </div>
        `;
    }

    /**
     * Fonction helper pour calculer total pondération
     */
    function calculerTotal(criteres) {
        const total = etatPonderation(criteres).total;
        let couleur = '#666';
        let texteStatut = '';

        if (total < 100) {
            couleur = 'var(--niveau-attention-eleve)';
            texteStatut = 'Incomplet';
        } else if (total > 100) {
            couleur = 'var(--niveau-attention-critique)';
            texteStatut = 'Dépasse 100\u00a0%';
        } else {
            couleur = 'var(--texte-vert)';
            texteStatut = 'Complet';
        }

        return { total, couleur, texteStatut };
    }

    // Construire le HTML
    const html = grilles.map(grille => {
        const criteres = grille.criteres || [];
        const enPoints = ponderationEnPoints(criteres);
        const { total, couleur, texteStatut } = enPoints
            ? Object.assign(calculerTotal(criteres), { couleur: 'inherit', texteStatut: '' })
            : calculerTotal(criteres);

        return `
            <details open style="margin-bottom: 20px; border: 2px solid var(--bleu-moyen);
                     border-radius: 8px; background: var(--surface-conteneur, #162c36); overflow: hidden;">
                <summary style="padding: 15px; background: linear-gradient(135deg, var(--accent-primaire) 0%, var(--bleu-moyen) 100%);
                         color: white; font-weight: 600; font-size: var(--taille-titre-carte); cursor: pointer;
                         user-select: none; display: flex; justify-content: space-between; align-items: center;">
                    <span>${echapperHtml(grille.nom)}</span>
                    <span style="font-size: var(--taille-controle); font-weight: normal; opacity: 0.9;">
                        ${criteres.length} critère${criteres.length > 1 ? 's' : ''} ·
                        <span style="color: ${enPoints ? 'inherit' : total === 100 ? 'var(--vert-succes)' : total < 100 ? 'var(--orange-accent)' : 'var(--rouge-erreur)'};">
                            ${texteDuTotal(criteres, total)}
                        </span>
                    </span>
                </summary>
                <div style="padding: 15px;">
                    ${criteres.length > 0 ? `
                        <div class="u-mb-15">
                            ${criteres.map(c => genererHtmlCritere(c, grille.id, enPoints)).join('')}
                        </div>
                        <div style="padding: 10px; background: var(--bleu-tres-pale); border-radius: 4px; margin-bottom: 15px;">
                            <strong>Pondération totale: <span style="color: ${couleur};">${texteDuTotal(criteres, total)}</span></strong>
                            <span style="color: ${couleur}; margin-left: 10px;">${texteStatut}</span>
                        </div>
                    ` : `
                        <p style="color: var(--bleu-leger); font-style: italic; margin-bottom: 15px;">
                            Aucun critère pour cette grille
                        </p>
                    `}

                    <div class="u-flex-gap-10">
                        <button class="btn btn-confirmer" data-action="ajouterCritereAGrille" data-param="${grille.id}">
                            + Ajouter un critère à cette grille
                        </button>
                        <button class="btn btn-modifier" data-action="chargerGrilleTemplate" data-param="${grille.id}">
                            Modifier la grille
                        </button>
                        <button class="btn btn-principal" data-action="dupliquerGrille" data-param="${grille.id}">
                            Dupliquer
                        </button>
                        <button class="btn btn-supprimer" data-action="supprimerGrille" data-param="${grille.id}">
                            Supprimer
                        </button>
                    </div>
                </div>
            </details>
        `;
    }).join('');

    container.innerHTML = html;
}

/**
 * Ajoute un critère à une grille spécifique
 *
 * @param {string} grilleId - ID de la grille
 *
 * FONCTIONNEMENT:
 * 1. Charge la grille dans le select
 * 2. Affiche le formulaire de critère
 * 3. Scroll vers le formulaire
 */
function ajouterCritereAGrille(grilleId) {
    // Charger la grille dans le select
    const select = document.getElementById('selectGrilleTemplate');
    if (select) {
        select.value = grilleId;
        chargerGrilleTemplate();
    }

    // Afficher le formulaire de critère (s'il existe)
    const formCritere = document.getElementById('formAjoutCritere');
    if (formCritere) {
        formCritere.classList.remove('u-hide');
        formCritere.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    // Focus sur le champ nom
    const champNom = document.getElementById('critereNom');
    if (champNom) {
        setTimeout(() => champNom.focus(), 300);
    }
}

/* ===============================
   FONCTION: RETOUR VUE HIÉRARCHIQUE
   Retourne à la vue d'ensemble des grilles
   ⚠️ NE PAS RENOMMER - Référencé dans HTML
   =============================== */

/**
 * Retourne à la vue hiérarchique des grilles
 *
 * UTILISÉ PAR:
 * - Bouton "← Retour à la vue d'ensemble"
 *
 * FONCTIONNEMENT:
 * 1. Cache le conteneur d'édition
 * 2. Réaffiche la vue hiérarchique
 * 3. Rafraîchit la vue hiérarchique
 * 4. Réinitialise le formulaire
 */
function retourVueHierarchique() {
    // Cacher le conteneur d'édition
    const conteneurEdition = document.getElementById('conteneurEditionGrille');
    const vueHierarchique = document.getElementById('vueGrillesCriteres');

    if (conteneurEdition) conteneurEdition.classList.add('u-hide');
    if (vueHierarchique) vueHierarchique.classList.remove('u-hide');

    // Réinitialiser le formulaire
    const formCritere = document.getElementById('formAjoutCritere');
    if (formCritere) formCritere.classList.add('u-hide');

    const select = document.getElementById('selectGrilleTemplate');
    if (select) select.value = '';

    // Réinitialiser l'état global
    grilleTemplateActuelle = null;
    critereEnEdition = null;
    // 🔧 #625 (31 août 2026) : le TAMPON DE CRÉATION aussi, pas seulement le
    // pointeur d'édition. Sans cette ligne, les critères saisis dans une grille
    // abandonnée survivaient à l'abandon et repartaient dans la grille suivante
    // (constat S3 de l'audit du 30 août). `annulerFormEchelle` (echelles.js)
    // nettoyait déjà les siens : c'est ce contraste entre les deux éditeurs qui
    // a révélé l'oubli.
    window.tempCriteres = [];

    // Rafraîchir la vue hiérarchique
    afficherToutesLesGrillesCriteres();

    // Scroll vers la vue hiérarchique
    if (vueHierarchique) {
        vueHierarchique.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
}

/* ===============================
   🚀 FONCTION D'INITIALISATION
   Point d'entrée du module
   ⚠️ NE PAS RENOMMER - Appelée par 99-main.js
   =============================== */

/**
 * Initialise le module Grilles au chargement
 * 
 * APPELÉ PAR:
 * - 99-main.js dans la section des chargements conditionnels
 * 
 * FONCTIONNEMENT:
 * 1. Log de démarrage
 * 2. Charge la liste des grilles dans le select
 * 3. Vérifie si on est sur la sous-section grilles
 * 4. Si oui : initialise l'interface
 * 5. Log de succès
 */

/**
 * Migration des grilles existantes vers le système de bibliothèque
 * ✅ AJOUT (8 décembre 2025) : Support système bibliothèque avec sidebar
 *
 * Ajoute le flag dansBibliotheque: true à toutes les grilles existantes
 * qui n'ont pas encore ce flag (migration une seule fois)
 */
async function migrerGrillesVersBibliotheque() {
    await db.modifier(cle('grillesTemplates'), (lues) => {
        const grilles = lues || [];

        let nbMigrees = 0;
        grilles.forEach(grille => {
            if (grille.dansBibliotheque === undefined) {
                grille.dansBibliotheque = true;
                nbMigrees++;
            }
        });

        // Rien à migrer : le mutateur rend `undefined`, aucune écriture.
        if (nbMigrees === 0) return undefined;
        return grilles;
    }, []);
}

/**
 * Assure la présence de la grille générique dans la bibliothèque
 * Facilite la compréhension du système pour les nouveaux utilisateurs
 */
async function assurerGrilleDeDepart() {
    // 🆕 #358 — Garde anti-resemage du global hérité. Au boot (DOMContentLoaded,
    // AVANT db-ready) avec localStorage saturé (#353), `trimestreActif` n'est pas
    // encore réhydraté → obtenirTrimestreId() est vide → cle('grillesTemplates')
    // retombe sur la clé GLOBALE nue (trimestres.js:307). Semer ici recréerait
    // l'exemple dans le global hérité que #358 retire (re-création à chaque boot →
    // vidage G4 impossible). On ne sème QUE lorsque cle() résout vers une copie
    // namespacée ; la navigation vers la section ré-appelle ce module une fois le
    // trimestre actif établi (navigation.js:223).
    if (cle('grillesTemplates') === 'grillesTemplates') return;

    // Vérifier si elle a été supprimée volontairement : ce test ne dépend pas de
    // la collection, il reste ici. La présence, elle, se vérifie DANS la file.
    if (window.estRessourceSupprimee('GRILLE_GENERIQUE')) return;


    const grilleGenerique = {
        id: 'GRILLE_GENERIQUE',
        // §3 du PLAN-2026-09-01 — « générique (exemple) » disait « ceci ILLUSTRE » à
        // qui avait besoin de lire « ceci SERT ». Le nom porte seul le message :
        // mesuré le 1er septembre, la `description` d'une grille n'est affichée
        // dans AUCUNE liste — elle ne sort que sur les PDF de la grille.
        // ⚠ ET CE NOM VOYAGE JUSQU'À L'ÉLÈVE : `travaux-export-pdf.js` l'imprime
        // sous « Évaluation : … ». Un élève lisait donc le mot « exemple » sur son
        // propre document. C'est la première raison de ce changement, avant même
        // le confort du nouvel enseignant.
        nom: 'Grille de départ',
        // La description s'IMPRIME sur les PDF de la grille (`export-pdf.js`) :
        // elle décrit la grille pour ses lecteurs, elle ne porte pas un message de
        // statut adressé au propriétaire. « Modifie ou duplique selon tes besoins »
        // était une consigne d'interface égarée dans un document.
        description: 'Quatre critères pondérés à parts égales : compréhension, application, analyse, synthèse.',
        // #574/#578 (29 août 2026) : plus d'`echelleId` — l'échelle générique n'est plus
        // semée, et une grille dit les CRITÈRES ; l'échelle se choisit là où on s'en sert.
        criteres: [
            { id: 'CR_COMPREHENSION', code: 'comp', nom: 'Compréhension', ponderation: 25, description: 'Capacité à saisir le sens et les enjeux du sujet', type: 'holistique' },
            { id: 'CR_APPLICATION', code: 'appl', nom: 'Application', ponderation: 25, description: 'Capacité à utiliser les connaissances dans un contexte donné', type: 'holistique' },
            { id: 'CR_ANALYSE', code: 'anal', nom: 'Analyse', ponderation: 25, description: 'Capacité à décomposer et examiner les éléments', type: 'holistique' },
            { id: 'CR_SYNTHESE', code: 'synt', nom: 'Synthèse', ponderation: 25, description: 'Capacité à intégrer et reformuler de manière cohérente', type: 'holistique' }
        ],
        verrouille: false,
        dansBibliotheque: true
    };

    await db.modifier(cle('grillesTemplates'), (lues) => {
        const grilles = lues || [];
        // Semer deux fois est le défaut que la file empêche : la présence est
        // vérifiée à l'instant de l'écriture, pas avant.
        if (grilles.some(g => g.id === 'GRILLE_GENERIQUE')) return undefined;
        grilles.push(grilleGenerique);
        return grilles;
    }, []);
}

async function initialiserModuleGrilles() {

    // En trimestre ARCHIVÉ (lecture seule), ne pas auto-migrer ni réinjecter la grille
    // générique : une simple consultation ne doit pas modifier la copie d'archive
    // (a2025_grillesTemplates = golden master). Lot B1 namespacing — 26 juin 2026.
    if (!(window.estTrimestreArchive && window.estTrimestreArchive())) {
        // ✅ AJOUT (8 décembre 2025) : Migration vers système bibliothèque
        await migrerGrillesVersBibliotheque();

        // ✅ AJOUT (3 janvier 2026) : Assurer présence de la grille générique
        await assurerGrilleDeDepart();
    }

    // Charger la liste des grilles
    await chargerListeGrillesTemplates();

    // Afficher la sidebar avec la liste des grilles (Beta 80.5+)
    if (typeof afficherListeGrilles === 'function') {
        await afficherListeGrilles();
    }

    // Toujours afficher la vue hiérarchique (indépendamment de la section active)
    await afficherToutesLesGrillesCriteres();

    // Pas d'événements globaux à attacher pour l'instant
    // Les événements sont gérés via les attributs onclick dans le HTML

}

/* ===============================
   📌 NOTES D'UTILISATION
   =============================== */

/*
 * DÉPENDANCES DE CE MODULE:
 * - 01-config.js (grilleTemplateActuelle, critereEnEdition)
 * - 02-navigation.js (afficherSection, afficherSousSection)
 * - 14-utilitaires.js (notifications - optionnel)
 * 
 * MODULES QUI DÉPENDENT DE CELUI-CI:
 * - 04-productions.js (peut associer des grilles aux productions)
 * - Modules d'évaluation (utilisent les grilles pour évaluer)
 * 
 * ORDRE DE CHARGEMENT:
 * Ce module DOIT être chargé APRÈS 01-config.js et 02-navigation.js
 * 
 * LOCALSTORAGE UTILISÉ:
 * - 'grillesTemplates' : Array des grilles de critères
 *   Structure: [{ id, nom, criteres: [...], dateCreation, dateModification, baseSur }, ...]
 * - window.tempCriteres : Array temporaire pour nouvelle grille (pas persisté)
 * 
 * FONCTIONS EXPORTÉES (accessibles globalement):
 * - chargerListeGrillesTemplates()
 * - chargerGrilleTemplate()
 * - afficherFormCritere(id)
 * - modifierCritere(id)
 * - supprimerCritere(id)
 * - afficherListeCriteres(criteres, grilleId)
 * - afficherChampFormule()
 * - sauvegarderGrilleTemplate(silencieux)
 * - sauvegarderNomGrille()
 * - afficherGrillesCriteres()
 * - fermerModalGrilles()
 * - chargerGrilleEnEdition(grilleId)
 * - supprimerGrille(grilleId)
 * - dupliquerGrille(grilleId)
 * - getTypeCritereLabel(type)
 * - calculerTotalPonderationCriteres(criteres)
 * - initialiserModuleGrilles()
 * 
 * STRUCTURE D'UN CRITÈRE:
 * {
 *   id: string,
 *   nom: string,
 *   description: string,
 *   ponderation: number,
 *   type: 'holistique' | 'analytique' | 'algorithmique',
 *   formule: string (pour algorithmique),
 *   verrouille: boolean
 * }
 *
 * STRUCTURE D'UNE GRILLE — lot 1 (3 septembre 2026) :
 *   type: 'holistique' | 'analytique' | 'algorithmique' — facultatif, DÉFAUT de ses
 *   critères ; absent sur toute grille d'avant ce lot (rien n'y est écrit). Le badge
 *   de composition ne le lit jamais : il dit ce qui EST, pas ce qui est déclaré.
 *   Retouche du 4 sept. : le MENU montre ce que les données portent (« Non précisé »
 *   = champ absent) ; la déduction se dit en clair sous le menu, jamais par une couleur.
 * 
 * AMÉLIORATIONS FUTURES:
 * - Moderniser les événements (remplacer onclick par addEventListener)
 * - Ajouter validation côté client plus robuste
 * - Permettre le glisser-déposer pour réorganiser les critères
 * - ✅ Export/Import de grilles au format JSON (complété avec licence CC)
 * - Prévisualisation d'une grille avant utilisation
 */

/* ===============================
   EXPORT/IMPORT AVEC LICENCE CC
   =============================== */

/**
 * Exporte les grilles de critères avec métadonnées Creative Commons
 * Les exports incluent uniquement la structure des grilles et critères,
 * JAMAIS les données d'étudiants ou les évaluations
 *
 * FONCTIONNEMENT:
 * 1. Charge toutes les grilles depuis localStorage
 * 2. Ajoute métadonnées CC BY-NC-SA 4.0 (auteur, licence, version)
 * 3. Génère nom de fichier avec watermark CC
 * 4. Télécharge le fichier JSON
 *
 * FORMAT EXPORT:
 * {
 *   metadata: { licence, auteur_original, version, date, ... },
 *   contenu: { grilles: [...] }
 * }
 */
async function exporterGrilles() {
    const toutesGrilles = await db.get(cle('grillesTemplates')) || [];

    // ✅ MODIFIÉ (6 jan 2026) : Utiliser détection heuristique pour filtrer démo + importées
    const grilles = typeof filtrerRessourcesNonDemo === 'function'
        ? filtrerRessourcesNonDemo(toutesGrilles, 'grille')
        : toutesGrilles.filter(g => !g.estDemo && !g.auteurOriginal);
    const nbExclues = toutesGrilles.length - grilles.length;

    if (grilles.length === 0) {
        if (nbExclues > 0) {
            notifications.warning(`Aucune grille personnelle à exporter.`, `${nbExclues} grille(s) exclue(s) car elles proviennent du matériel démo ou d'imports de collègues.`);
        } else {
            notifications.info('Aucune grille à exporter.');
        }
        return;
    }

    // Informer si des grilles ont été exclues
    let infoExclusion = '';
    if (nbExclues > 0) {
        infoExclusion = ` (${nbExclues} exclue(s) : démo/importées)`;
    }

    // NOUVEAU (Beta 91): Demander métadonnées enrichies
    const metaEnrichies = await demanderMetadonneesEnrichies(
        'Grilles de critères',
        `${grilles.length} grille(s)${infoExclusion}`
    );

    if (!metaEnrichies) {
        return;
    }

    // Emballer avec métadonnées CC enrichies
    const donnees = ajouterMetadonnéesCC(
        { grilles: grilles },
        'grilles',
        'Grilles de critères d\'évaluation',
        metaEnrichies
    );

    // Beta 95.3 : Nommage standardisé via helper unifié (horodaté pour éviter écrasement)
    const nomFichier = genererNomFichierExport('grilles', { inclureLicence: true, precisionDate: 'minute' });

    // Télécharger
    const blob = new Blob([JSON.stringify(donnees, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = nomFichier;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    notifications.succes(`${grilles.length} grille(s) exportée(s) avec succès`);
}

/**
 * Importe des grilles depuis un fichier JSON avec gestion CC
 *
 * FONCTIONNEMENT:
 * 1. Lit le fichier JSON sélectionné
 * 2. Vérifie et affiche la licence CC (si présente)
 * 3. Valide la structure des données
 * 4. Fusionne avec grilles existantes
 * 5. Rafraîchit l'interface
 *
 * GESTION LICENCE:
 * - Affiche badge CC si licence présente
 * - Avertit si pas de licence (droit d'auteur classique)
 * - Demande confirmation avant import
 *
 * @param {Event} event - Événement de changement du file input
 */
async function importerGrilles(eventOuEl) {
    var target = eventOuEl.target || eventOuEl;
    const file = target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const donnees = JSON.parse(e.target.result);

            // Stocker temporairement dans une variable globale pour éviter problèmes sérialisation
            window._grillesImportEnAttente = donnees;

            // Vérifier licence CC et afficher badge
            const estCC = verifierLicenceCC(donnees);

            // Défense A : badge CC rendu dans une iframe sandbox isolée.
            // Voir js/securite-apercu-sandbox.js et MODELE-MENACES.md §D-01.
            // La classe `modal-import-grilles` cible la fermeture sans
            // impacter la bibliothèque ouverte en arrière-plan.
            const modal = document.createElement('div');
            modal.classList.add('modal-import-grilles');
            modal.innerHTML = `
                <div class="modal-js-overlay" style="z-index: 10001;">
                    <div class="modal-js-contenu" style="max-width: 600px;">
                        <div data-apercu-cc-slot class="u-mb-15"></div>
                        <p><strong>Veux-tu importer ces grilles ?</strong></p>
                        <div class="u-flex-gap-10" style="margin-top: 15px; justify-content: flex-end;">
                            <button class="btn btn-annuler" data-action="fermerModalImportGrilles">Annuler</button>
                            <button class="btn btn-confirmer" data-action="confirmerEtFermerImportGrilles">Importer</button>
                        </div>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);

            if (estCC && window.ApercuSandbox) {
                const slot = modal.querySelector('[data-apercu-cc-slot]');
                if (slot) {
                    window.ApercuSandbox.afficher(slot, genererBadgeCC(donnees.metadata), {
                        hauteurMin: 120,
                        hauteurMax: 500
                    });
                }
            } else if (!estCC) {
                avertirSansLicence(donnees);
            }

        } catch (error) {
            console.error('Erreur lors de l\'import:', error);
            notifications.erreur('Erreur lors de la lecture du fichier.', error.message);
        }
    };
    reader.readAsText(file);

    // Réinitialiser l'input pour permettre le même fichier
    event.target.value = '';
}

/**
 * Confirme l'import et fusionne les grilles
 * Fonction helper appelée depuis le modal de confirmation
 */
window.confirmerImportGrilles = async function(donnees) {
    try {
        // Extraire le contenu (supporter ancien format direct et nouveau format avec metadata)
        let grillesImportees;
        let metadata = null;

        if (donnees.contenu) {
            // Nouveau format avec CC metadata
            metadata = donnees.metadata;

            if (donnees.contenu.grilles) {
                // Batch export: { metadata, contenu: { grilles: [...] } }
                grillesImportees = donnees.contenu.grilles;
            } else {
                // Individual export: { metadata, contenu: { ...grille... } }
                grillesImportees = [donnees.contenu];
            }
        } else {
            // Ancien format direct
            grillesImportees = donnees.grilles || [donnees];
        }

        if (!Array.isArray(grillesImportees)) {
            throw new Error('Format invalide: grilles doit être un tableau');
        }
        // #467 — un nom reçu n'entre pas brut dans la Bibliothèque (import-export.js).
        grillesImportees = grillesImportees.map(g => window.assainirImportJson(g, 'grille'));

        // ✅ CORRIGÉ (8 janvier 2026) : Ajouter UNIQUEMENT dans bibliothequeGrilles
        // L'utilisateur consulte puis choisit lesquelles ajouter à sa barre latérale
        const CLE_BIBLIOTHEQUE = window.CLE_BIBLIOTHEQUE_GRILLES || 'bibliothequeGrilles';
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
            grillesImportees.forEach(grille => {
                // Préserver les métadonnées CC dans la grille importée
                if (metadata && metadata.licence) {
                    grille.metadata_cc = {
                        auteur_original: metadata.auteur_original,
                        date_creation: metadata.date_creation,
                        licence: metadata.licence,
                        contributeurs: metadata.contributeurs || []
                    };
                }

                if (grille.id) idsImportes.push(grille.id);

                const indexBiblio = bibliotheque.findIndex(g => g.id === grille.id);
                if (indexBiblio >= 0) {
                    bibliotheque[indexBiblio] = { ...grille, dateAjoutBiblio: bibliotheque[indexBiblio].dateAjoutBiblio };
                    nbMisesAJour++;
                } else {
                    bibliotheque.push({ ...grille, dateAjoutBiblio: new Date().toISOString() });
                    nbAjoutees++;
                }
            });

            return bibliotheque;
        }, []);
        if (ecritLotF !== undefined && window.annoncerEcritureUsager) window.annoncerEcritureUsager(CLE_BIBLIOTHEQUE);   // lot F : geste hors témoin (confirmerImportGrilles)

        // Rafraîchir le modal de bibliothèque s'il est ouvert, PUIS conduire l'œil
        // au résultat. Rapport testeur du 8 septembre 2026 : « la bibliothèque
        // n'est pas rafraîchie au moment de l'importation d'une grille ». Elle
        // l'était — la carte arrivait en fin de liste, à 8 548 px sous le bas de
        // la fenêtre, sur une modale que la reconstruction remet en haut.
        // Un rafraîchissement qu'on ne voit pas ne se distingue pas d'une panne.
        // #793 : le geste vit dans `BibliothequeUI.conduireAuxImportes`, pour les cinq familles.
        const ligneMasquee = await BibliothequeUI.conduireAuxImportes(
            'modalBibliothequeGrilles', afficherBibliothequeGrilles, idsImportes, { repliFiltre: true });

        const details = [];
        if (nbAjoutees > 0) details.push(`${nbAjoutees} nouvelle(s) grille(s) ajoutée(s).`);
        if (nbMisesAJour > 0) details.push(`${nbMisesAJour} grille(s) mise(s) à jour.`);
        details.push(ligneMasquee || 'Elles sont dans ta bibliothèque : « Utiliser dans ce trimestre » les ajoute à ce trimestre.');
        notifications.succes('Import réussi', details.join(' '));

    } catch (error) {
        console.error('Erreur lors de l\'import:', error);
        notifications.erreur('Erreur lors de l\'import.', error.message);
    }
};

/* ===============================
   EXPORTS GLOBAUX
   =============================== */

// Exports des nouvelles fonctions hiérarchiques
window.afficherToutesLesGrillesCriteres = afficherToutesLesGrillesCriteres;
window.ajouterCritereAGrille = ajouterCritereAGrille;
window.retourVueHierarchique = retourVueHierarchique;

// Exports des fonctions existantes (pour compatibilité)
window.chargerListeGrillesTemplates = chargerListeGrillesTemplates;
window.chargerGrilleTemplate = chargerGrilleTemplate;
window.afficherFormCritere = afficherFormCritere;
window.modifierCritere = modifierCritere;
window.supprimerCritere = supprimerCritere;
window.afficherListeCriteres = afficherListeCriteres;
window.afficherChampFormule = afficherChampFormule;
window.sauvegarderGrilleTemplate = sauvegarderGrilleTemplate;
// 🆕 #466/CO-16 (21 août 2026) : appelé par changerTrimestreActifV2 — le pointeur
// d'édition ne survit pas à la bascule (sinon : « sauvegardée ! » sans écriture,
// ou édition fantôme d'une grille de l'ancien trimestre).
// 🔧 #625 (31 août 2026) : le TAMPON DE CRÉATION non plus. #466 ne purgeait que le
// pointeur : `grilleTemplateActuelle` devenait nul, `tempCriteres` restait plein, et
// la branche CRÉATION du save (l. ~703, `criteres: window.tempCriteres || []`) était
// donc encore armée. Les critères saisis dans l'ancien trimestre partaient en base
// dans le namespace du NOUVEAU — une écriture inter-trimestre, pas un défaut
// d'affichage. Constat S3 de l'audit du 30 août, angle mort §4.5.
function reinitialiserEditeurGrillesApresBascule() {
    grilleTemplateActuelle = null;
    window.tempCriteres = [];
    // #1079 (2.11, 2.21) : l'éditeur ouvert se ferme aussi. Ses pointeurs vidés, il montrait encore la grille de
    // l'ancien trimestre, que plus rien ne désignait. Même geste que « Fermer » (annulerFormGrille), sans question :
    // le tampon de création est déjà vidé ci-dessus (#625).
    const conteneur = document.getElementById('conteneurEditionGrille');
    if (conteneur && !conteneur.classList.contains('u-hide') && document.getElementById('accueilGrilles')) annulerFormGrille();
}
window.reinitialiserEditeurGrillesApresBascule = reinitialiserEditeurGrillesApresBascule;
window.sauvegarderNomGrille = sauvegarderNomGrille;
window.compterPorteursGrilleDans = compterPorteursGrilleDans;
window.compterPorteursHomonymesGrille = compterPorteursHomonymesGrille;
window.afficherGrillesCriteres = afficherGrillesCriteres;
window.fermerModalGrilles = fermerModalGrilles;
window.chargerGrilleEnEdition = chargerGrilleEnEdition;
window.supprimerGrille = supprimerGrille;
window.verifierUtilisationGrille = verifierUtilisationGrille;
window.deplacerCartouchesVersAutreGrille = deplacerCartouchesVersAutreGrille;
window.supprimerGrilleAvecPorteDeSortie = supprimerGrilleAvecPorteDeSortie;
window.dupliquerGrille = dupliquerGrille;
window.getTypeCritereLabel = getTypeCritereLabel;
window.calculerTotalPonderationCriteres = calculerTotalPonderationCriteres;

// Export/Import avec licence CC
window.exporterGrilles = exporterGrilles;
window.importerGrilles = importerGrilles;
window.initialiserModuleGrilles = initialiserModuleGrilles;
// Exposée pour la sentinelle #358 (garde anti-resemage du global hérité).
window.assurerGrilleDeDepart = assurerGrilleDeDepart;

// ✅ AJOUT (8 décembre 2025) : Exports fonctions bibliothèque
window.afficherBibliothequeGrilles = afficherBibliothequeGrilles;
window.retirerGrilleDeBibliotheque = retirerGrilleDeBibliotheque;
window.fermerModalBibliothequeGrilles = fermerModalBibliothequeGrilles;
window.ajouterGrilleIndividuelle = ajouterGrilleIndividuelle;
// Brique C namespacing — pas 4 : import inter-trimestre de grilles (data-action).
window.listerTrimestresAvecGrilles = listerTrimestresAvecGrilles;
window.afficherGrillesTrimestreModal = afficherGrillesTrimestreModal;
window.importerToutGrillesTrimestreModal = importerToutGrillesTrimestreModal;
window.importerUneGrilleTrimestre = importerUneGrilleTrimestre;
// Primitive de copie inter-trimestre (réutilisable + point de test stable, sans DOM).
window.copierGrilleDepuisTrimestre = copierGrilleDepuisTrimestre;
window.dupliquerGrilleBibliotheque = dupliquerGrilleBibliotheque;
window.dupliquerEtEditerGrille = dupliquerEtEditerGrille;
window.supprimerGrilleDefinitivement = supprimerGrilleDefinitivement;
window.supprimerGrilleDeBibliothequePartagee = supprimerGrilleDeBibliothequePartagee;
window.ajouterMesGrillesALaBibliotheque = ajouterMesGrillesALaBibliotheque;
window.garderGrilleDansBibliotheque = garderGrilleDansBibliotheque;

/* ===============================
   FONCTIONS SIDEBAR (Beta 80.5+)
   Layout 2 colonnes - Stubs minimaux
   =============================== */

/**
 * Génère le badge « Dépistage » si la grille est celle configurée comme
 * référence pour le dépistage SOLO dans ce trimestre (#1195, `lireGrilleDepistageDuTrimestre`).
 * Rendu vide sinon.
 */
function genererBadgeGrilleDepistage(grille) {
    if (!grille || !grille.id) return '';
    // #1195 : le choix du trimestre, par son lecteur unique.
    var refId = (typeof window.lireGrilleDepistageDuTrimestre === 'function')
        ? window.lireGrilleDepistageDuTrimestre().id
        : '';
    if (!refId || grille.id !== refId) return '';
    return '<span class="badge-grille-depistage" title="Grille utilisée pour le dépistage SOLO (configurée dans Suivi › Dépistage)">Dépistage</span>';
}

async function afficherListeGrilles() {
    const grilles = await db.get(cle('grillesTemplates')) || [];
    const emplacement = document.getElementById('selectionGrilles');
    if (!emplacement) return;

    // ✅ AJOUT (8 décembre 2025) : Filtrer uniquement les grilles dans la bibliothèque
    // Beta 99.39 (A.0) : masque les items démo en mode normal
    const grillesDansBibliotheque = BibliothequeUI.filtrerParModeDemo(
        grilles.filter(g => g.dansBibliotheque !== false)
    );

    // #1147 (24 oct. 2026) : la sélection en menu déroulant, le nom seul — les badges (composition,
    // dépistage, nombre de critères) sont partis avec la barre latérale ; la bibliothèque les montre.
    // Lot 3b1 (17 oct.) : l'objet ouvert reste choisi quand la liste se redessine — l'initialisation
    // de la sous-section la redessine 100 ms après une ouverture venue d'un autre onglet (« Apporter mon matériel »).
    const edition = document.getElementById('conteneurEditionGrille');
    MenuSelection.rendre(emplacement, {
        idMenu: 'menuGrilles',
        elements: grillesDansBibliotheque.map(g => ({ id: g.id, nom: g.nom })),
        idOuvert: (grilleTemplateActuelle && edition && !edition.classList.contains('u-hide')) ? grilleTemplateActuelle.id : null,
        libelleAucun: 'Aucune grille ouverte',
        libelleMenu: 'Grille ouverte',
        phraseVide: 'Crée une nouvelle grille ou puise dans la bibliothèque',
        ouvrir: ouvrirGrilleDepuisListe
    });
}

/**
 * #1154 (25 oct. 2026) — LA LIGNE EN CLAIR D'UNE RANGÉE : les types des critères en
 * mots, le nombre de critères, l'auteur quand ce n'est pas l'utilisateur actif.
 * Remplace les badges HOLIS / MIXTE et la ligne « 3 critère(s) • par … • discipline ».
 * Texte brut : la fenêtre l'échappe.
 */
function ligneGrilleBibliotheque(grille, auteurActif) {
    const criteres = (grille && Array.isArray(grille.criteres)) ? grille.criteres.filter(Boolean) : [];
    const parts = [];
    const types = [];
    criteres.forEach(c => { if (TYPES_GRILLE.includes(c.type) && !types.includes(c.type)) types.push(c.type); });
    if (types.length) {
        parts.push(types.map((t, i) => i === 0 ? getTypeCritereLabel(t) : getTypeCritereLabel(t).toLowerCase()).join(' et '));
    }
    parts.push(criteres.length + (criteres.length > 1 ? ' critères' : ' critère'));
    // Le bloc CC d'abord, puis le champ racine (la lecture de l'ancien `formaterAttribution`, retiré au #1159).
    const auteur = (grille.metadata_cc && grille.metadata_cc.auteur_original) || grille.auteur || '';
    if (auteur && auteur !== auteurActif) parts.push('par ' + (window.BibliothequeUI ? window.BibliothequeUI.auteurAffiche(auteur) : auteur));
    return parts.join(' · ');
}

/**
 * #1154 — L'aperçu qu'ouvre le nom d'une rangée : la description, puis les critères et le total.
 * Les pondérations et le total disent les mots de l'éditeur (`texteDePonderationDuCritere`,
 * `texteDuTotal`) ; le total est celui de l'éditeur (`etatPonderation`, la règle unique de #1149).
 */
function apercuGrilleBibliotheque(grille) {
    const criteres = (grille && Array.isArray(grille.criteres)) ? grille.criteres.filter(Boolean) : [];
    const ponderation = etatPonderation(criteres);
    const paragraphes = [grille.description || '', BibliothequeUI.formaterInspireDe(grille)];
    if (!criteres.length) paragraphes.push('Aucun critère.');
    return {
        paragraphes: paragraphes,
        lignes: criteres.map(c => [c.nom || 'Sans nom', c.type ? getTypeCritereLabel(c.type) : '', texteDePonderationDuCritere(c, ponderation.enPoints)]),
        total: criteres.length ? ['Total', texteDuTotal(criteres, ponderation.total)] : null
    };
}

// #1154 (verdict du 25 oct., § 5.2) — la relation entre une grille du trimestre et un exemplaire de
// la bibliothèque (`id`, ou `idOriginal` après « ← Utiliser ») est UNE pour les deux colonnes et la
// question de la suppression ; #1155 l'a montée dans `BibliothequeUI.lieeAExemplaire`, que les
// échelles et les cartouches lisent aussi.

/**
 * Les données de la bibliothèque des grilles. #1154 : des rangées pour la fenêtre en
 * deux colonnes (`BibliothequeUI.creerFenetreDeuxColonnes`), plus aucun HTML.
 */
async function preparerDonneesBibliothequeGrilles() {
    const grilles = await db.get(cle('grillesTemplates')) || [];
    // Beta 99.39 (A.0) : masque les items démo en mode normal
    const grillesDansBibliotheque = BibliothequeUI.filtrerParModeDemo(
        grilles.filter(g => g.dansBibliotheque !== false)
    );
    const toutesBibliotheque = await obtenirToutesLesGrillesBibliotheque();
    const grillesDisponibles = BibliothequeUI.filtrerParModeDemo(toutesBibliotheque);
    // #291 — `reunirSources` évite la fausse collision : la même grille vit
    // légitimement dans la sélection ET dans la Bibliothèque, avec
    // le même `id` (ajouterGrilleALaBibliotheque le conserve).
    const doublonsDetectes = analyserDoublons(
        reunirSources(grillesDansBibliotheque, grillesDisponibles), 'nom');
    // #291 — la puce d'identifiant ne s'affiche que sur une rangée que le bandeau nomme.
    const idsNommes = new Set();
    doublonsDetectes.forEach(groupe => groupe.exemplaires.forEach(ex => idsNommes.add(ex.id)));

    // « Aussi dans ta bibliothèque » : la relation de `BibliothequeUI.lieeAExemplaire`, la même que
    // « Déjà dans ce trimestre » plus bas. Pas `dansBibliotheque`, qui veut dire « dans le menu
    // de l'écran » sur une grille du trimestre.
    // #327 — dossiers de classement (couche par-dessus, range par identité).
    const repsGrilles = (window.repertoiresBibliotheque && typeof window.repertoiresBibliotheque.obtenir === 'function')
        ? window.repertoiresBibliotheque.obtenir('grilles')
        : [];
    const repParGrille = {};
    repsGrilles.forEach(r => (r.itemIds || []).forEach(id => { repParGrille[id] = r.id; }));

    const auteurActif = BibliothequeUI.obtenirAuteurActif();

    const rangeesTrimestre = grillesDansBibliotheque.map(grille => {
        const rangee = {
            id: grille.id,
            nom: BibliothequeUI.formaterTitre(grille.nom || 'Sans titre'),
            ligne: ligneGrilleBibliotheque(grille, auteurActif),
            afficherId: idsNommes.has(grille.id),
            apercu: apercuGrilleBibliotheque(grille),
            dansBibliotheque: toutesBibliotheque.some(ex => BibliothequeUI.lieeAExemplaire(grille, ex)),
            menu: [
                { label: 'Dupliquer', action: 'dupliquerGrilleBibliotheque', param: grille.id, title: 'Créer une copie' },
                { label: 'Exporter pour partager', action: 'partageExport.exporterPourPartager', param: 'grille', param2: grille.id, title: 'Générer un fichier .luciole signé à transmettre (#329)' },
                { separateur: true },
                { label: 'Retirer de ce trimestre', action: 'retirerGrilleDeBibliotheque', param: grille.id, classe: 'btn-supprimer', title: 'La grille quitte le menu de l\'écran ; ses données sont conservées' },
                { label: 'Supprimer définitivement', action: 'supprimerGrilleDefinitivement', param: grille.id, classe: 'btn-supprimer', title: 'Supprimer définitivement' }
            ]
        };
        if (rangee.dansBibliotheque) {
            rangee.etat = 'Aussi dans ta bibliothèque';
        } else {
            rangee.passage = { label: 'Garder dans ma bibliothèque', action: 'garderGrilleDansBibliotheque', param: grille.id, sens: 'versBibliotheque' };
        }
        return rangee;
    });

    // #327 — rangées à plat, chacune avec son dossier ; le menu de la barre filtre.
    const rangeesBibliotheque = grillesDisponibles.map(grille => {
        const dejaPresent = grilles.some(g => BibliothequeUI.lieeAExemplaire(g, grille) && g.dansBibliotheque !== false);
        const repCourant = repParGrille[grille.id] || null;
        const menu = [];
        repsGrilles.forEach(r => {
            if (r.id !== repCourant) {
                menu.push({ label: 'Classer dans : ' + r.nom, action: 'BibliothequeUI.repertoires.classer', param: 'grilles', param2: grille.id, param3: r.id, title: 'Ranger dans ce dossier' });
            }
        });
        if (repCourant) {
            menu.push({ label: 'Retirer du dossier', action: 'BibliothequeUI.repertoires.retirer', param: 'grilles', param2: grille.id, title: 'Sortir du dossier (repasse en non classées)' });
        }
        if (menu.length) menu.push({ separateur: true });
        menu.push({ label: 'Supprimer de ma bibliothèque', action: 'supprimerGrilleDeBibliothequePartagee', param: grille.id, classe: 'btn-supprimer', title: 'Supprimer définitivement de la bibliothèque' });

        const rangee = {
            id: grille.id,
            nom: BibliothequeUI.formaterTitre(grille.nom || 'Sans titre'),
            ligne: ligneGrilleBibliotheque(grille, auteurActif),
            afficherId: idsNommes.has(grille.id),
            marqueHtml: genererBadgeGrilleDepistage(grille),
            dossier: repCourant,
            apercu: apercuGrilleBibliotheque(grille),
            dejaPresent: dejaPresent,
            menu: menu
        };
        if (dejaPresent) {
            rangee.etat = 'Déjà dans ce trimestre';
        } else {
            rangee.passage = { label: 'Utiliser dans ce trimestre', action: 'ajouterGrilleIndividuelle', param: grille.id, sens: 'versTrimestre' };
        }
        return rangee;
    });

    return { rangeesTrimestre, rangeesBibliotheque, doublonsDetectes, repsGrilles, grillesDansBibliotheque };
}

async function afficherBibliothequeGrilles() {
    // #327 — la biblio « grilles » auprès du moteur des dossiers (idempotent) : ses
    // gestes (créer, renommer, classer…) redessinent la fenêtre par ce rappel.
    BibliothequeUI.repertoires.enregistrer('grilles', {
        rafraichir: afficherBibliothequeGrilles
    });

    const data = await preparerDonneesBibliothequeGrilles();

    // #293 — « Masquer ce qui est déjà dans ce trimestre » (même préférence qu'avant).
    const rangeesBibliotheque = BibliothequeUI.filtrerParDejaPresent(data.rangeesBibliotheque);
    const toutesMasquees = data.rangeesBibliotheque.length > 0 && rangeesBibliotheque.length === 0;
    const horsBibliotheque = data.rangeesTrimestre.filter(r => !r.dansBibliotheque).length;

    // Brique C namespacing — pas 4, modèle COPIE. listerTrimestresAvecGrilles() ne
    // retient que les trimestres ayant une COPIE PROPRE de grilles (trimestres archivés).
    const trimestresAvecGrilles = listerTrimestresAvecGrilles();

    BibliothequeUI.creerFenetreDeuxColonnes({
        modalId: 'modalBibliothequeGrilles',
        titre: 'Bibliothèque de grilles de critères',
        menuFichiers: [
            { label: 'Importer des grilles', action: 'ouvrirFilePickerImportGrilles' },
            { label: 'Importer le partage d\'une ou d\'un collègue', action: 'partageImport.ouvrirSelecteurFichier' },
            { separateur: true },
            { label: 'Exporter les grilles de ce trimestre', action: 'exporterGrilles' },
            { note: 'Fichiers .json et .luciole' }
        ],
        champsFichier: [{ id: 'fichier-import-grilles-modal', accept: '.json', onChange: 'importerGrilles' }],
        avantColonnes: BibliothequeUI.renderAvertissementDoublons(data.doublonsDetectes, {
            famille: 'grilles',
            itemsSelection: data.grillesDansBibliotheque,
            mots: { selection: 'Dans ce trimestre', bibliotheque: 'Dans ta bibliothèque', retirer: 'Retirer de ce trimestre (données conservées)' },
            actions: {
                retirer: 'retirerGrilleDeBibliotheque',
                supprimer: 'supprimerGrilleDefinitivement',
                supprimerPartagee: 'supprimerGrilleDeBibliothequePartagee',
                reunir: 'reunirGrilles'   // #291 (1.296 lot A) : offert par la fenêtre « Comparer », deux grilles identiques
            }
        }),
        trimestre: {
            titre: 'Dans ce trimestre',
            phrase: 'Les grilles que le menu de l\'écran te propose pendant ce trimestre. Ce que tu y modifies ne change pas l\'exemplaire de ta bibliothèque.',
            idListe: 'listeGrillesDansBibliotheque',
            rangees: data.rangeesTrimestre,
            vide: 'Aucune grille dans ce trimestre. Prends-en une dans ta bibliothèque, ou crée-la avec « + Nouvelle grille ».',
            boutonEntete: horsBibliotheque >= 2
                ? { label: 'Tout garder dans ma bibliothèque', action: 'ajouterMesGrillesALaBibliotheque' }
                : null,
            importAutreTrimestre: {
                titre: 'Importer depuis un autre trimestre',
                selectId: 'selectTrimestreImportGrilles',
                apercuId: 'previewGrillesTrimestre',
                options: trimestresAvecGrilles.map(t => ({ value: t.id, label: `${t.nom} (${t.nombre} grille${t.nombre > 1 ? 's' : ''})` })),
                actionVoir: 'afficherGrillesTrimestreModal',
                libelleVoir: 'Voir les grilles',
                actionTout: 'importerToutGrillesTrimestreModal',
                tooltipTout: 'import-trimestre-tout-grilles'
            }
        },
        bibliotheque: {
            titre: 'Dans ta bibliothèque',
            // La seconde phrase de l'ébauche (« C'est d'ici que tu peux les partager. ») est retirée : le ⋮ de
            // cette colonne n'a pas de geste de partage aujourd'hui (il est sur la rangée du trimestre), et le
            // lot n'en crée pas. Soumis à Grégoire par la demande de relecture.
            phrase: 'Les grilles que tu gardes pour tous tes trimestres.',
            idListe: 'listeGrillesDisponibles',
            compte: data.rangeesBibliotheque.length,
            rangees: rangeesBibliotheque,
            vide: toutesMasquees
                ? 'Toutes les grilles de ta bibliothèque sont déjà dans ce trimestre.'
                : 'Ta bibliothèque est vide. Garde-y une grille de ce trimestre pour la retrouver plus tard.',
            videFiltre: 'Aucune grille dans ce dossier.',
            dossiers: {
                biblio: 'grilles',
                reps: data.repsGrilles.map(r => ({ id: r.id, nom: r.nom })),
                refreshFn: 'afficherBibliothequeGrilles',
                masquerLibelle: 'Masquer ce qui est déjà dans ce trimestre',
                labelPluriel: 'grilles'
            },
            partages: window.partageSection ? partageSection.rangeesDeuxColonnes('grille') : null
        }
    });
}

/* ===================================================================
   IMPORT INTER-TRIMESTRE DE GRILLES (Brique C namespacing — pas 4)
   Modèle COPIE : une grille d'un trimestre source est DUPLIQUÉE dans le
   trimestre actif (id neuf + trace inspireDe), la source n'est jamais mutée.
   Outils réutilisés (livrés aux pas 2-3) : cleSource() (lecture d'un trimestre
   nommé sans swap) et partageSection.dupliquerGrillePartagee() (copie grille +
   cartouches, lecteur de cartouches injecté). D-C4 statué le 11 oct. 2026 (#656) :
   l'echelleId d'une cartouche copiée se rattache comme à l'import (rattacherEchelle).
   =================================================================== */

/**
 * Liste les trimestres qui possèdent une COPIE PROPRE de grilles, c.-à-d. une clé
 * namespacée <id>_grillesTemplates non vide (cas des trimestres archivés / golden
 * master). Les trimestres vivants partagent le catalogue global partagé : leurs
 * grilles sont déjà visibles dans la bibliothèque, rien à « importer » d'eux.
 * Voie canonique = cleSource() (PAS de scan localStorage).
 * @returns {Array<{id:string, nom:string, nombre:number}>}
 */
function listerTrimestresAvecGrilles() {
    if (typeof obtenirTrimestres !== 'function' || typeof cleSource !== 'function') return [];
    // Garde D-C7 (cadrage §2.3) : la CIBLE d'un import n'est JAMAIS un trimestre
    // archivé. La copie écrit la clé globale nue 'grillesTemplates' (cf. Brique D),
    // or un actif archivé lit cle()='<id>_grillesTemplates' → la copie irait au
    // mauvais endroit (catalogue global, invisible dans l'actif) et polluerait le
    // partagé. Tant que la destination n'est pas namespacée (Brique D), on masque
    // l'import quand l'actif est archivé : aucune source listée → pas de section.
    if (window.estTrimestreArchive && window.estTrimestreArchive()) return [];
    const actif = (typeof obtenirTrimestreId === 'function') ? obtenirTrimestreId() : (window.trimestreActif || '');
    const resultat = [];
    (obtenirTrimestres() || []).forEach(t => {
        if (!t || !t.id || t.id === actif) return;
        const k = cleSource('grillesTemplates', t.id);
        // Pas de copie propre (cleSource rend la clé globale partagée) → déjà dans la biblio.
        if (k === 'grillesTemplates') return;
        const grilles = db.getSync(k, []) || [];
        if (Array.isArray(grilles) && grilles.length > 0) {
            resultat.push({ id: t.id, nom: t.nom || t.id, nombre: grilles.length });
        }
    });
    resultat.sort((a, b) => String(b.id).localeCompare(String(a.id)));
    return resultat;
}

/**
 * Copie une grille d'un trimestre source vers le trimestre ACTIF.
 * Pose la trace de provenance (inspireDe) sur une COPIE de l'objet lu — la grille
 * source en mémoire n'est jamais mutée. Les cartouches liées sont lues par leur clé
 * namespacée du trimestre source (cleSource), puis copiées par dupliquerGrillePartagee.
 * @param {Object} grilleSource - grille telle que lue dans le trimestre source
 * @param {string} srcId - id du trimestre source (ex. 'a2025')
 * @returns {{grille:Object, nbCartouches:number}}
 */
function copierGrilleDepuisTrimestre(grilleSource, srcId) {
    // Trace de provenance : OBJET inspireDe structuré (schéma CC transversal lu par
    // formaterInspireDe / cc-license : {nom, auteur, date, sourceId}) + trimestre
    // source. NB : une STRING brute (grilleSource.id) afficherait « Inspiré de
    // Inconnu par Inconnu » sur la carte (formaterInspireDe lit src.nom/src.auteur).
    const source = Object.assign({}, grilleSource, {
        inspireDe: BibliothequeUI.forgerInspireDe(grilleSource),
        inspireDeTrimestre: srcId
    });
    const lireCartouchesParCle = (g) => db.getSync(cleSource('cartouches_' + g.id, srcId), []) || [];
    // #656 — l'échelle d'une cartouche se reconnaît telle qu'elle est dans le trimestre source.
    const lireEchelleSource = (id) => (db.getSync(cleSource('echellesTemplates', srcId), []) || [])
        .find(e => e && e.id === id) || null;
    return partageSection.dupliquerGrillePartagee(source, lireCartouchesParCle, lireEchelleSource);
}

/** État de la section d'import, à reposer après reconstruction du modal. */
function etatImportGrilles() {
    return BibliothequeUI.capturerImportTrimestre({
        modalId: 'modalBibliothequeGrilles',
        selects: ['selectTrimestreImportGrilles'],
        apercu: 'previewGrillesTrimestre'
    });
}

/**
 * Bouton « Voir les grilles » : affiche, sous le sélecteur, la liste des grilles du
 * trimestre choisi avec un bouton « Importer » par ligne.
 */
function afficherGrillesTrimestreModal() {
    const select = document.getElementById('selectTrimestreImportGrilles');
    const preview = document.getElementById('previewGrillesTrimestre');
    if (!select || !preview) return;

    const srcId = select.value;
    if (!srcId) { preview.classList.add('u-hide'); return; }

    const grilles = db.getSync(cleSource('grillesTemplates', srcId), []) || [];
    if (grilles.length === 0) {
        preview.innerHTML = '<p class="biblio2-phrase">Aucune grille trouvée.</p>';
        preview.classList.remove('u-hide');
        return;
    }

    // #1154 — l'aperçu vit dans la fenêtre en deux colonnes : des classes, aucun style en ligne.
    let html = '<ul class="biblio2-import-liste">';
    grilles.forEach(grille => {
        const nbCriteres = Array.isArray(grille.criteres) ? grille.criteres.length : 0;
        html += `
            <li class="biblio2-import-rangee">
                <div>
                    <strong>${echapperHtml(grille.nom || 'Sans titre')}</strong>
                    <p class="biblio2-rangee-meta">${nbCriteres} critère${nbCriteres > 1 ? 's' : ''}</p>
                </div>
                <button type="button" data-action="importerUneGrilleTrimestre" data-param="${echapperAttribut(srcId)}" data-param2="${echapperAttribut(grille.id)}" class="btn btn-secondaire">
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
 * Bouton « Tout importer » : copie toutes les grilles du trimestre sélectionné dans
 * le trimestre actif.
 */
async function importerToutGrillesTrimestreModal() {
    if (window.estTrimestreArchive && window.estTrimestreArchive()) {
        notifications.warning('Import impossible : le trimestre actif est clos (consultation). Active un trimestre courant pour importer des grilles.');
        return;
    }
    const select = document.getElementById('selectTrimestreImportGrilles');
    if (!select || !select.value) { notifications.warning('Sélectionne d\'abord un trimestre.'); return; }

    const srcId = select.value;
    const nomTrim = (typeof formaterNomTrimestre === 'function') ? formaterNomTrimestre(srcId) : srcId;
    const grilles = db.getSync(cleSource('grillesTemplates', srcId), []) || [];
    if (grilles.length === 0) { notifications.info('Aucune grille à importer dans ce trimestre.'); return; }

    const confirmation = await uiDialogues.confirmerAction({ preformate: true, texteConfirmer: 'Importer', message:
        `Veux-tu importer les ${grilles.length} grille(s) de ${nomTrim} dans ce trimestre ?\n\n` +
        'Chaque grille est COPIÉE (l\'original du trimestre source reste intact).'
    });
    if (!confirmation) return;

    // L'import reconstruit le modal : sans capture/restauration, le trimestre
    // choisi, l'aperçu déplié et le défilement disparaissent avec l'ancien DOM.
    const etatSection = etatImportGrilles();

    let nbGrilles = 0, nbCartouches = 0;
    for (const grille of grilles) {
        const res = copierGrilleDepuisTrimestre(grille, srcId);
        nbGrilles++;
        nbCartouches += res.nbCartouches || 0;
    }

    fermerModalBibliothequeGrilles();
    await afficherListeGrilles();
    await afficherBibliothequeGrilles();
    await BibliothequeUI.restaurerImportTrimestre(etatSection, afficherGrillesTrimestreModal);

    notifications.succes('Import terminé', `${nbGrilles} grille(s) copiée(s)` + (nbCartouches ? ` • ${nbCartouches} cartouche(s)` : '') + '.');
}

/**
 * Bouton « Importer » d'une ligne d'aperçu : copie une seule grille du trimestre source.
 * @param {string} srcId - id du trimestre source
 * @param {string} grilleId - id de la grille dans le trimestre source
 */
async function importerUneGrilleTrimestre(srcId, grilleId) {
    if (window.estTrimestreArchive && window.estTrimestreArchive()) {
        notifications.warning('Import impossible : le trimestre actif est clos (consultation). Active un trimestre courant pour importer des grilles.');
        return;
    }
    const grilles = db.getSync(cleSource('grillesTemplates', srcId), []) || [];
    const grille = grilles.find(g => g.id === grilleId);
    if (!grille) { notifications.erreur('Grille introuvable.'); return; }

    // L'import reconstruit le modal : sans capture/restauration, le trimestre
    // choisi, l'aperçu déplié et le défilement disparaissent avec l'ancien DOM.
    const etatSection = etatImportGrilles();

    const res = copierGrilleDepuisTrimestre(grille, srcId);

    fermerModalBibliothequeGrilles();
    await afficherListeGrilles();
    await afficherBibliothequeGrilles();
    await BibliothequeUI.restaurerImportTrimestre(etatSection, afficherGrillesTrimestreModal);

    const suffixe = res.nbCartouches ? ` (avec ${res.nbCartouches} cartouche${res.nbCartouches > 1 ? 's' : ''})` : '';
    notifications.succes(`« ${grille.nom || 'Grille'} » importée dans ce trimestre${suffixe}.`);
}

/**
 * ✅ AJOUT (8 décembre 2025) : Ajoute une grille individuelle à la bibliothèque
 * @param {string} id - ID de la grille à ajouter
 */
async function ajouterGrilleIndividuelle(id) {
    try {
        // ⚠ La garde d'identité de #476 doit voir la collection telle qu'elle
        // est AU MOMENT DE L'ÉCRITURE : lue hors file, elle laisserait passer un
        // doublon ajouté entre-temps. Tout le geste entre dans la file, et les
        // deux messages sortent APRÈS — la file ne porte que l'écriture.
        let grille = null;
        let nomEnConflit = null;
        let sourceIntrouvable = false;

        const ecritLotF = await db.modifier(cle('grillesTemplates'), async (lues) => {
            let grilles = lues || [];

            // Vérifier si la grille existe déjà (par ID direct ou par idOriginal pour les imports)
            let trouvee = grilles.find(g => g.id === id);
            if (!trouvee) {
                trouvee = grilles.find(g => g.idOriginal === id);
            }

            if (!trouvee) {
                // C'est une grille de la bibliothèque externe, il faut l'importer
                const toutesGrilles = await obtenirToutesLesGrillesBibliotheque();
                const grilleSource = toutesGrilles.find(g => g.id === id);
                if (!grilleSource) {
                    sourceIntrouvable = true;
                    return undefined;
                }

                // Générer un nouvel ID pour éviter les conflits (pattern Productions)
                const nouvelId = genererIdUnique('GRILLE_');
                // #1298 (19 nov. 2026) — copie PROFONDE : la bibliothèque et le trimestre sont deux
                // clés, mais quand `db` les sert par son cache mémoire (au-delà de 25 Ki caractères),
                // l'étalement laissait la copie du trimestre et la grille de la bibliothèque partager
                // `criteres` : modifier l'une modifiait l'autre en mémoire, et la prochaine écriture
                // de la bibliothèque l'enregistrait (mesuré au navigateur).
                trouvee = {
                    ...JSON.parse(JSON.stringify(grilleSource)),
                    id: nouvelId,
                    idOriginal: grilleSource.id,
                    dansBibliotheque: true,
                    dateImport: new Date().toISOString()
                };
                // #476 — garde d'identité au point d'écriture. Les recherches
                // ci-dessus ne couvrent que `id` et `idOriginal` ; un exemplaire
                // arrivé par un paquet collègue porte son ascendance dans
                // `inspireDe`, et passait donc au travers.
                const gardeGrille = ajouterAvecGardeIdentite(grilles, trouvee);
                if (!gardeGrille.ajoute) {
                    nomEnConflit = (gardeGrille.conflit && gardeGrille.conflit.nom) || 'Une grille';
                    return undefined;
                }
                grilles = gardeGrille.liste;
            } else {
                // Grille existante ou déjà importée, simplement la marquer comme dans la bibliothèque
                trouvee.dansBibliotheque = true;
            }

            grille = trouvee;
            return grilles;
        }, []);
        if (ecritLotF !== undefined && window.annoncerEcritureUsager) window.annoncerEcritureUsager(cle('grillesTemplates'));   // lot F : geste hors témoin (ajouterGrilleIndividuelle)

        if (nomEnConflit) {
            notifications.warning(`« ${nomEnConflit} » est déjà dans ce trimestre.`, `Pour en avoir un second exemplaire, utilise « Dupliquer ».`);
            return;
        }
        if (sourceIntrouvable) {
            notifications.erreur('Grille introuvable');
            return;
        }
        if (!grille) return;

        // ⚠ NE PAS ANNONCER UN SUCCÈS SANS L'AVOIR VÉRIFIÉ (patron du 22 août).
        // `db.set` fait un `return;` NU quand une garde refuse l'écriture
        // (js/db.js:449) : la valeur de retour ne distingue pas le refus du
        // succès. On relit donc la collection — c'est la seule preuve qui vaille.
        const verifGrille = await db.get(cle('grillesTemplates')) || [];

        // Rafraîchir modal et sidebar
        fermerModalBibliothequeGrilles();
        await afficherListeGrilles();
        await afficherBibliothequeGrilles();

        if (!verifGrille.some(g => g.id === grille.id)) {
            console.error('[grilles] Écriture non confirmée —', grille.id, 'absente après db.set.');
            notifications.erreur(`« ${grille.nom || 'Grille'} » n'a PAS pu être ajoutée.`, `L'enregistrement a été refusé. Ouvre la console : une ligne « [DB][GARDE] Écriture BLOQUÉE » en donne la raison.`);
            return;
        }

        notifications.succes('Grille ajoutée à ce trimestre !');
    } catch (error) {
        console.error('Erreur lors de l\'ajout:', error);
        notifications.erreur('Erreur lors de l\'ajout de la grille');
    }
}

// #1160 (1.286) — lu par l'enseignant·e après « Retirer de ce trimestre ». Mots PROPOSÉS, calqués sur ceux des
// pratiques (validés le 6 déc. 2026) ; à valider (RAPPORT-2026-12-22-lot-B-ce-qui-reste.md).
const motGrilleRetireeDuTrimestre = (nom) => `La grille « ${nom} » est retirée de ce trimestre. `
    + 'Elle reste dans ta bibliothèque : « Utiliser dans ce trimestre » la ramène.';

/**
 * « Retirer de ce trimestre » (soft delete, 8 déc. 2025).
 * #1160 (1.286, règle approuvée par Grégoire le 22 déc. 2026 : celle des pratiques, #1066) — une grille qui n'existe
 * que dans le trimestre (créée ici, dupliquée, copiée d'un trimestre) n'a pas d'exemplaire dans la bibliothèque ;
 * retirée, plus aucun écran ne la montrait, alors que le geste promet « ses données sont conservées ». Elle est donc
 * d'abord copiée dans la bibliothèque, par l'écriture de « Garder dans ma bibliothèque → », puis retirée. Si la copie
 * échoue, rien n'est retiré et l'écran le dit.
 * Source seulement : une grille retirée ainsi avant la 1.286 reste telle quelle chez les gens.
 * @param {string} id - ID de la grille à retirer
 */
async function retirerGrilleDeBibliotheque(id) {
    // Une grille ouverte avec un nom ou une description non enregistrés : même traitement que « Garder → ».
    await enregistrerFormulaireGrilleOuverte(id);
    const visee = (await db.get(cle('grillesTemplates')) || []).find(g => g && g.id === id);
    if (!visee) return;

    const estGardee = async () => (await obtenirToutesLesGrillesBibliotheque() || [])
        .some(ex => BibliothequeUI.lieeAExemplaire(visee, ex));
    try {
        if (!(await estGardee())) {
            await importerGrillesDansBibliotheque([visee]);
            if (!(await estGardee())) throw new Error('exemplaire absent de la bibliothèque après l\'ajout');
        }
    } catch (error) {
        console.error('Erreur lors de la copie dans la bibliothèque avant le retrait :', error);
        notifications.erreur('La grille n\'a pas pu être copiée dans ta bibliothèque : elle n\'est pas retirée de ce trimestre.');
        return;
    }

    let retiree = false;
    const ecritLotF = await db.modifier(cle('grillesTemplates'), (lues) => {
        const grilles = lues || [];
        const grille = grilles.find(g => g.id === id);
        if (!grille) return undefined;

        // Soft delete : marquer comme non présente dans la bibliothèque
        grille.dansBibliotheque = false;
        retiree = true;
        return grilles;
    }, []);
    if (ecritLotF !== undefined && window.annoncerEcritureUsager) window.annoncerEcritureUsager(cle('grillesTemplates'));   // lot F : geste hors témoin (retirerGrilleDeBibliotheque)

    // Rafraîchir les affichages
    await afficherListeGrilles();
    fermerModalBibliothequeGrilles();
    await afficherBibliothequeGrilles();

    if (retiree) notifications.succes(motGrilleRetireeDuTrimestre(visee.nom || 'sans nom'));
}

/**
 * ✅ AJOUT (28 janvier 2026) : Supprimer définitivement une grille (hard delete)
 * @param {string} id - ID de la grille à supprimer
 */
/**
 * Vérifie si une grille porte des cartouches (dépendance d'ancrage).
 *
 * ⚠ Les cartouches ne vivent pas DANS la grille : elles sont ancrées à part,
 * sous `cartouches_{grilleId}`. Retirer la grille sans toucher à cette clé ne
 * détruit rien — mais plus personne ne peut lire ce qu'elle contient, puisque la
 * barre latérale et la bibliothèque n'énumèrent que les cartouches des grilles
 * PRÉSENTES. C'est le diagnostic du 24 août de Grégoire : « Carte mentale A26 »,
 * « Plan de rédaction A26 » et « Stratégies de lecture A26 » vivantes dans des
 * clés dont la grille avait disparu.
 *
 * ⚠ `Array.isArray` PLUTÔT QUE `|| []`, ET CE N'EST PAS DE LA DÉCORATION. Le
 * `|| []` de l'ancienne garde ne protège que de `null`/`undefined` : sur une
 * valeur BOOLÉENNE, `true || []` rend `true`, `.length` rend `undefined`, et
 * `undefined > 0` est faux — la garde passerait en silence. Or le dépôt porte
 * déjà une clé de ce genre (`migration_cartouches_namespacees_done`, un booléen
 * dans la famille `cartouches_`) qui a fait tomber deux codes différents le
 * 31 août. Ici on lit une clé EXACTE, donc ce piège précis n'est pas atteignable
 * — mais la garde sur le TYPE coûte une ligne et ferme la classe entière.
 *
 * @param {string} grilleId
 * @returns {Promise<{utilisee: boolean, nbCartouches: number, cartouches: Array}>}
 */
async function verifierUtilisationGrille(grilleId) {
    let cartouches = await db.get(cle(`cartouches_${grilleId}`));
    if (!Array.isArray(cartouches)) cartouches = [];

    return {
        utilisee: cartouches.length > 0,
        nbCartouches: cartouches.length,
        cartouches
    };
}

/**
 * Déplace les cartouches d'une grille vers une autre, en REMAPPANT leurs critères.
 *
 * ⚠⚠ POURQUOI CE N'EST PAS LE MÊME GESTE QUE MIGRER UNE ÉVALUATION.
 * Une évaluation ne fait que POINTER son échelle (`ev.echelleId`) : changer le
 * pointeur suffit, et c'est pourquoi `migrerEvaluationsVersNouvelleEchelle` tient
 * en huit lignes. Une cartouche, elle, COPIE les critères de sa grille
 * (`criteres: criteres.map(c => ({id: c.id, nom: c.nom}))`, cartouches.js:465) et
 * indexe TOUS ses commentaires par `critereId_niveauCode`. Déplacée telle quelle,
 * elle reste cohérente avec elle-même mais ne correspond plus à la grille qui
 * l'accueille — on aurait remplacé un orphelinage par un autre, en silence.
 *
 * ⮕ REMÈDE : correspondance par ID PUIS par NOM, le patron que le projet emploie
 * déjà pour reporter les niveaux d'une grille à l'autre (`chargerGrilleSelectionnee`,
 * js/evaluation-chargement.js:705). Les commentaires dont le critère ne trouve
 * AUCUNE correspondance ne sont pas jetés en silence : ils sont RENDUS à l'appelant
 * pour qu'il les nomme. Décision de Grégoire du 31 août 2026.
 *
 * ⚠ Les NIVEAUX ne sont pas remappés, et c'est voulu : ils viennent de l'échelle,
 * pas de la grille. Seule la moitié `critereId` de la clé de commentaire change.
 *
 * @param {string} ancienneGrilleId
 * @param {string} nouvelleGrilleId
 * @returns {Promise<{nbDeplacees: number, orphelins: Array<{cartouche: string, critere: string, nbCommentaires: number}>}>}
 */
async function deplacerCartouchesVersAutreGrille(ancienneGrilleId, nouvelleGrilleId) {
    const grilles = await db.get(cle('grillesTemplates')) || [];
    const nouvelleGrille = grilles.find(g => g.id === nouvelleGrilleId);
    const criteresCible = (nouvelleGrille && nouvelleGrille.criteres) || [];

    let aDeplacer = await db.get(cle(`cartouches_${ancienneGrilleId}`));
    if (!Array.isArray(aDeplacer)) aDeplacer = [];

    const orphelins = [];
    let sansCritere = 0;

    // #1144 (23 oct. 2026) — la correspondance (id, puis nom ; clés de commentaires reconnues par
    // préfixe, jamais découpées) vit dans `cartoucheCorrespondance.remapper`, partagée avec la
    // réparation du stock (`CartouchesDecalees`). Ce geste-ci garde sa règle : un critère sans
    // correspondance part, ses commentaires non vides sont NOMMÉS à l'appelant.
    const remappees = aDeplacer.map(cartouche => {
        const r = window.cartoucheCorrespondance.remapper(cartouche, criteresCible);
        sansCritere += r.sansCritere;
        Object.keys(r.perdus).forEach(nom => {
            orphelins.push({
                cartouche: cartouche.nom || 'sans nom',
                critere: nom,
                nbCommentaires: r.perdus[nom]
            });
        });
        return {
            ...cartouche,
            grilleId: nouvelleGrilleId,
            criteres: r.criteres,
            commentaires: r.commentaires
        };
    });

    // ⚠ LES DEUX ÉCRITURES PASSENT PAR LA FILE, et dans cet ordre : on AJOUTE à la
    // destination avant de vider la source. Si la seconde échoue, les cartouches
    // existent en double — récupérable. L'ordre inverse les ferait disparaître.
    // (Motif de #650 : `db.set` après un dialogue écrase ce qui s'est enregistré
    // pendant. Ici les dialogues sont TOUS passés avant d'arriver ici.)
    await modifierEtAnnoncer(cle(`cartouches_${nouvelleGrilleId}`), (lues) => {
        const existantes = Array.isArray(lues) ? lues : [];
        const idsExistants = new Set(existantes.map(c => c.id));
        const ajouts = remappees.filter(c => !idsExistants.has(c.id));
        if (ajouts.length === 0) return undefined;
        return existantes.concat(ajouts);
    }, [], { geste: 'Supprimer la grille' });

    await modifierEtAnnoncer(cle(`cartouches_${ancienneGrilleId}`), (lues) => {
        if (!Array.isArray(lues) || lues.length === 0) return undefined;
        return [];
    }, [], { geste: 'Supprimer la grille' });

    return { nbDeplacees: remappees.length, orphelins, sansCritere };
}

/* ===============================
   #291 (1.296 lot A) — RÉUNIR DEUX GRILLES IDENTIQUES
   =============================== */

/** Les mots du geste. PROPOSÉS, à valider par Grégoire (consigne du 23 déc. 2026, T4 à T6, et ceux du lot). */
const MOTS_REUNIR = {
    geste: 'Réunir deux grilles',
    titre: 'Réunir ces deux grilles ?',
    confirmer: 'Réunir',
    message: 'Les évaluations et les productions de l\'autre grille passeront sur celle-ci. Aucune note ne change. L\'autre grille reste dans ta bibliothèque : tu pourras la supprimer.',
    compte: (nbEvaluations, nbProductions, idCourt) => `${nbEvaluations} évaluation${nbEvaluations > 1 ? 's' : ''} et ${nbProductions} production${nbProductions > 1 ? 's' : ''} passeront sur la grille #${idCourt}, celle qui porte le plus d'évaluations.`,
    differentes: 'Ces deux grilles sont différentes. Chaque évaluation reste sur la sienne.',
    cartouches: 'Les commentaires de ces deux grilles sont différents. Elles ne peuvent pas être réunies.',
    criteres: 'Les critères de ces deux grilles ne se laissent pas apparier un à un. Elles ne peuvent pas être réunies.',
    citeAilleurs: (ou) => `L'autre grille est citée ailleurs dans ce trimestre (${ou}). Ces deux grilles ne peuvent pas être réunies pour l'instant. Rien n'a été changé.`,
    evaluationOuverte: 'Une évaluation est ouverte avec une de ces grilles. Ferme-la d\'abord, puis reviens les réunir.',
    rienAReunir: 'Aucune évaluation ni production n\'emploie l\'autre grille. Tu peux la supprimer.',
    calculChange: (n) => `Le calcul de la note de ${n} évaluation${n > 1 ? 's' : ''} ne serait plus le même sur la grille gardée. Ces deux grilles ne peuvent pas être réunies. Rien n'a été changé.`,
    change: 'Tes données ont changé pendant le geste. Rien n\'a été réuni : recommence.',
    echec: 'Les grilles n\'ont pas été réunies. Tout est revenu à l\'état d\'avant.',
    echecRetour: 'Les grilles n\'ont été réunies qu\'en partie, et le retour à l\'état d\'avant a échoué. Rouvre ton dernier codex.',
    fait: (nbEvaluations, nbProductions) => `${nbEvaluations} évaluation${nbEvaluations > 1 ? 's' : ''} et ${nbProductions} production${nbProductions > 1 ? 's' : ''} sont passées sur la grille gardée. Aucune note n'a changé. Tu peux supprimer l'autre grille.`
};

/** Toutes les clés du trimestre actif, par leur nom nu : la matière du relevé de `planifierReunion`. */
async function _lireTrimestrePourReunion() {
    const cleGrilles = cle('grillesTemplates');
    const prefixe = cleGrilles.slice(0, cleGrilles.length - 'grillesTemplates'.length);
    if (!prefixe) return null;   // sans trimestre, pas de relevé fiable : le geste refuse
    const noms = new Set([...(await db.keys()), ...db.keysSync()]);
    const donnees = {};
    for (const nom of noms) {
        if (typeof nom !== 'string' || nom.indexOf(prefixe) !== 0) continue;
        donnees[nom.slice(prefixe.length)] = await db.get(nom);
    }
    return donnees;
}

function _planDeReunion(donnees, idA, idB) {
    const grilles = Array.isArray(donnees.grillesTemplates) ? donnees.grillesTemplates : [];
    const dansLeMenu = grilles.filter(g => g && g.dansBibliotheque !== false);
    const a = dansLeMenu.filter(g => g.id === idA);
    const b = dansLeMenu.filter(g => g.id === idB);
    // Un identifiant porté deux fois (collision) ne désigne pas une grille : on ne réunit pas.
    if (a.length !== 1 || b.length !== 1) return { possible: false, refus: [{ code: 'differentes', detail: 'introuvable' }] };
    return window.ComparerExemplaires.planifierReunion({ a: a[0], b: b[0], donnees });
}

function _phraseDuRefus(plan) {
    const codes = plan.refus.map(r => r.code);
    if (codes.includes('differentes')) return MOTS_REUNIR.differentes;
    if (codes.includes('criteres')) return MOTS_REUNIR.criteres;
    if (codes.includes('cartouches')) return MOTS_REUNIR.cartouches;
    const ou = [];
    plan.refus.forEach(r => {
        const mot = r.code === 'cite-ailleurs' ? r.detail : (r.code === 'champ-production' ? 'productions' : 'évaluations') + ', ' + r.detail;
        if (!ou.includes(mot)) ou.push(mot);
    });
    return MOTS_REUNIR.citeAilleurs(ou.slice(0, 3).join(' ; '));
}

/**
 * LA PREUVE, À CHAQUE RÉUNION : pour chaque évaluation que le plan déplace, la note que le calcul actuel lui donne
 * (`noteDuCalculActuel`, la règle de #1080) est la même sur l'autre grille, avant, et sur la grille gardée, après.
 *
 * ⚠ POURQUOI DEUX GRILLES IDENTIQUES PEUVENT CALCULER AUTREMENT (mesuré le 23 déc. 2026 sur la démo). L'identifiant
 * d'un critère porte sa date de naissance (`_naissanceDuCritere`, evaluation-calcul.js), et le calcul s'en sert :
 * un critère que l'évaluation ne porte pas est « ajouté depuis » s'il est né APRÈS elle (il sort du calcul), « sauté »
 * s'il est né AVANT (l'évaluation est incomplète). Les critères d'une copie naissent le jour de la copie : la même
 * évaluation, posée sur l'original ou sur sa copie, peut donc tomber d'un côté ou de l'autre. La note remise
 * (`noteFinale`) ne bouge pas, mais tout ce qui recalcule (rouvrir l'évaluation, #1080) verrait autre chose.
 * Dans ce cas on ne réunit pas.
 *
 * @returns {number} le nombre d'évaluations dont le calcul changerait ; -1 si le calcul n'est pas disponible
 */
function _evaluationsDontLeCalculChangerait(plan, donnees) {
    if (typeof window.noteDuCalculActuel !== 'function' || typeof window.resoudreEchelleEvaluation !== 'function') return -1;
    const resume = (r) => {
        const p = (r && r.portee) || {};
        const noms = (liste) => (Array.isArray(liste) ? liste : []).map(c => [c.nom, c.motif || '', c.ponderation]);
        return JSON.stringify([r.calculable, r.raison, r.pourcentage, r.niveauGlobal, p.ponderationCouverte, p.ponderationGrille,
            p.incomplete, p.nbCriteresAvecNiveau, noms(p.criteresHorsNote), noms(p.criteresNonCouverts)]);
    };
    const avant = Array.isArray(donnees.evaluationsSauvegardees) ? donnees.evaluationsSauvegardees : [];
    const apres = plan.ecritures.evaluationsSauvegardees || [];
    let nb = 0;
    avant.forEach((ev, i) => {
        if (!ev || ev.grilleId !== plan.autreId) return;
        const echelle = window.resoudreEchelleEvaluation(ev.echelleId);
        if (resume(window.noteDuCalculActuel(ev, plan.autre, echelle)) !== resume(window.noteDuCalculActuel(apres[i], plan.gardee, echelle))) nb++;
    });
    return nb;
}

/** Le plan, puis la preuve par le calcul : rend le plan, ou la phrase du refus. */
function _planProuve(donnees, idA, idB) {
    const plan = donnees ? _planDeReunion(donnees, idA, idB) : null;
    if (!plan) return { refus: MOTS_REUNIR.change };
    if (!plan.possible) return { refus: _phraseDuRefus(plan) };
    const nb = _evaluationsDontLeCalculChangerait(plan, donnees);
    if (nb !== 0) return { refus: MOTS_REUNIR.calculChange(Math.max(nb, plan.bilan.evaluations)) };
    return { plan };
}

/** Les refus d'entrée de la réunion : rien à comparer, trimestre clos, évaluation ouverte sur l'une des deux grilles. */
function _reunionRecevable(idA, idB, cleEvaluations) {
    if (!idA || !idB || idA === idB || !window.ComparerExemplaires) return false;
    if (typeof window.refuserSiTrimestreClos === 'function' && window.refuserSiTrimestreClos(cleEvaluations, MOTS_REUNIR.geste)) return false;
    const ouverte = window.evaluationEnCours;
    if (ouverte && (ouverte.grilleId === idA || ouverte.grilleId === idB)) {
        notifications.erreur(MOTS_REUNIR.evaluationOuverte);
        return false;
    }
    return true;
}

/**
 * Les deux écritures de la réunion, tout ou rien : chacune seulement si la collection est encore celle que le plan
 * a lue ; si la seconde est refusée, la première revient à l'état d'avant.
 * @returns {Promise<boolean>} true si tout est écrit
 */
async function _ecrireLaReunion(plan, donnees, cleEvaluations, cleProductions) {
    const pareil = (x, y) => JSON.stringify(x === undefined ? null : x) === JSON.stringify(y === undefined ? null : y);
    const avant = { evaluations: donnees.evaluationsSauvegardees, productions: donnees.productions };
    let evaluationsEcrites = false;
    const ecrire = async (cleEffective, lueParLePlan, neuve) => {
        // `undefined` : la collection a changé depuis le plan, ou une garde de `db` a refusé l'écriture.
        const ecrit = await modifierEtAnnoncer(cleEffective, (lues) => (pareil(lues, lueParLePlan) ? neuve : undefined),
            null, { geste: MOTS_REUNIR.geste, discret: true });
        return ecrit !== undefined;
    };
    try {
        if (plan.ecritures.evaluationsSauvegardees) {
            evaluationsEcrites = await ecrire(cleEvaluations, avant.evaluations, plan.ecritures.evaluationsSauvegardees); // security-ok: la collection relue en stockage, ses évaluations ramenées sur une grille identique — aucune source externe
            if (!evaluationsEcrites) { notifications.erreur(MOTS_REUNIR.change); return false; }
        }
        if (plan.ecritures.productions) {
            const faites = await ecrire(cleProductions, avant.productions, plan.ecritures.productions); // security-ok: la collection relue en stockage, `grilleId` de ses productions ramené sur une grille identique — aucune source externe
            if (!faites) throw new Error('productions non écrites');
        }
    } catch (erreur) {
        // Tout ou rien : les évaluations déjà écrites reviennent à l'état d'avant.
        let revenu = !evaluationsEcrites;
        if (evaluationsEcrites) {
            try {
                revenu = await ecrire(cleEvaluations, plan.ecritures.evaluationsSauvegardees, avant.evaluations); // security-ok: retour à la collection lue avant le geste
            } catch (e) { revenu = false; }
        }
        console.error('[Grilles] Réunion non faite :', erreur && erreur.name);
        notifications.erreur(revenu ? MOTS_REUNIR.echec : MOTS_REUNIR.echecRetour);
        return false;
    }
    return true;
}

/**
 * RÉUNIR DEUX GRILLES IDENTIQUES DU TRIMESTRE ACTIF (décision de Grégoire du 15 oct. 2026).
 *
 * On garde celle qui porte le plus d'évaluations ; les évaluations et les productions de l'autre passent
 * dessus, critère pour critère ; l'autre grille RESTE (c'est l'enseignant qui la supprime). Aucune note ne
 * change : la preuve est dans tests/unit/comparer-exemplaires-291.test.js et
 * tests/integration/reunir-grilles-291.spec.js.
 *
 * Tout le jugement est dans `ComparerExemplaires.planifierReunion` (pur) : ici, on lit, on demande, on écrit.
 *   · refus AVANT toute question : trimestre clos, évaluation ouverte, grilles différentes, cartouches
 *     différentes, citation qu'on ne sait pas traiter, calcul d'une note qui changerait (`_planProuve`) ;
 *   · le plan est REFAIT après les fenêtres (motif de #650 : ce qui s'enregistre pendant un dialogue) ;
 *   · deux écritures au plus (évaluations, puis productions), chacune seulement si la collection est encore
 *     celle que le plan a lue ; si la seconde est refusée, la première revient à l'état d'avant.
 *
 * @param {string} idA
 * @param {string} idB
 * @returns {Promise<boolean>} true si les grilles sont réunies (ou s'il n'y avait rien à déplacer)
 */
async function reunirGrilles(idA, idB) {
    const cleEvaluations = cle('evaluationsSauvegardees');
    const cleProductions = cle('productions');
    if (!_reunionRecevable(idA, idB, cleEvaluations)) return false;

    let donnees = await _lireTrimestrePourReunion();
    let prouve = _planProuve(donnees, idA, idB);
    if (prouve.refus) { notifications.erreur(prouve.refus); return false; }
    let plan = prouve.plan;
    if (plan.bilan.evaluations === 0 && plan.bilan.productions === 0) { notifications.info(MOTS_REUNIR.rienAReunir); return true; }

    if (typeof Codex !== 'undefined' && !(await Codex.proposerAvantSuppression('reunirGrilles'))) return false;
    const accord = await uiDialogues.confirmerAction({
        titre: MOTS_REUNIR.titre,
        message: MOTS_REUNIR.message + ' ' + MOTS_REUNIR.compte(plan.bilan.evaluations, plan.bilan.productions, BibliothequeUI.genererIdCourt(plan.gardeeId)),
        texteConfirmer: MOTS_REUNIR.confirmer
    });
    if (!accord) return false;

    // Les fenêtres sont passées : on relit tout et on refait le plan.
    donnees = await _lireTrimestrePourReunion();
    prouve = _planProuve(donnees, idA, idB);
    if (prouve.refus) { notifications.erreur(prouve.refus); return false; }
    plan = prouve.plan;

    if (!(await _ecrireLaReunion(plan, donnees, cleEvaluations, cleProductions))) return false;

    notifications.succes(MOTS_REUNIR.fait(plan.bilan.evaluations, plan.bilan.productions));
    fermerModalBibliothequeGrilles();
    await afficherListeGrilles();
    await afficherBibliothequeGrilles();
    return true;
}
window.reunirGrilles = reunirGrilles;
window.MOTS_REUNIR = MOTS_REUNIR;

/**
 * LE CHEMIN UNIQUE DE SUPPRESSION D'UNE GRILLE — bloque, NOMME, et offre l'issue.
 *
 * ⚠⚠ POURQUOI UN SEUL CHEMIN. Avant le 31 août 2026, `js/grilles.js` portait
 * QUATRE portes pour le même geste, sous DEUX politiques opposées :
 *   · `supprimerGrille` (:948)              — aucune garde, orphelinage silencieux
 *   · `supprimerGrilleDefinitivement`(:2702)— bloque avec un alert
 *   · `supprimerGrilleDepuisSidebar` (:3876)— bloque (garde ajoutée le 24 août)
 *   · `supprimerGrilleActive` (:3968)       — aucune garde, orphelinage silencieux
 * Trois boutons réels de l'interface menaient aux deux portes nues. Même geste,
 * quatre portes, deux issues — et l'enseignant ne pouvait pas savoir laquelle il
 * actionnait. Ajouter une cinquième copie de la garde aurait été une cinquième
 * chose à faire dériver : elles passent toutes ici.
 *
 * ⚠ #624 : « un blocage sans issue n'est pas une garde ». On bloque, on nomme les
 * référents, et on offre la porte de sortie — comme le fait déjà le chemin des
 * échelles (`supprimerEchelleDepuisSidebar`, js/echelles.js:4309).
 *
 * @param {string} grilleId
 * @param {{apres?: Function, marquerToujours?: boolean}} options
 *        `apres`           — rafraîchissement propre à l'écran appelant.
 *        `marquerToujours` — voir la note sur le tombstone plus bas.
 * @returns {Promise<boolean>} true si la grille a été supprimée.
 */
async function supprimerGrilleAvecPorteDeSortie(grilleId, options = {}) {
    const grilles = await db.get(cle('grillesTemplates')) || [];
    const grille = grilles.find(g => g.id === grilleId);
    if (!grille) return false;

    const nomGrille = grille.nom || 'cette grille';

    // #624 (11 oct. 2026) — UNE GRILLE QUI PORTE DES NOTES NE PART PAS. Ce chemin ne
    // comptait que les cartouches : une grille employée par des évaluations ou des
    // productions, sans cartouche, partait sur un « Supprimer ? » et les laissait sans
    // référence. L'onglet Données bloquait déjà ce cas (`verifierDependancesGrille`,
    // donnees-v2.js) : même règle ici, mêmes mots pour les comptes. Aucune issue n'est
    // offerte : rattacher des évaluations à une autre grille changerait leurs notes.
    // Lecture sous `cle()`, comme la grille elle-même : même trimestre.
    const nbEvaluations = (db.getSync(cle('evaluationsSauvegardees'), []) || []).filter(ev => ev && ev.grilleId === grilleId).length;
    const nbProductions = (db.getSync(cle('productions'), []) || []).filter(p => p && p.grilleId === grilleId).length;
    if (nbEvaluations > 0 || nbProductions > 0) {
        const emplois = [];
        if (nbEvaluations > 0) emplois.push(`Utilisée par ${nbEvaluations} évaluation(s)`);
        if (nbProductions > 0) emplois.push(`Utilisée par ${nbProductions} production(s)`);
        await uiDialogues.informer({ titre: `Impossible de supprimer la grille « ${nomGrille} ».`, preformate: true,
            message: `${emplois.join('\n')}\n\nSans elle, ces notes n'auraient plus de grille.` });
        return false;
    }

    const utilisation = await verifierUtilisationGrille(grilleId);
    // #1154 — lue AVANT le codex, pour les deux questions : rien ne s'intercale entre son appel
    // et la question (sentinelle #1007).
    const phraseBibliotheque = await _phraseExemplaireDeBibliotheque(grille);

    if (utilisation.utilisee) {
        const autresGrilles = grilles.filter(g => g.id !== grilleId);
        const noms = utilisation.cartouches.slice(0, 5).map(c => (c && c.nom) || 'sans nom').join(', ');
        const reste = utilisation.nbCartouches > 5
            ? `, et ${utilisation.nbCartouches - 5} autre(s)`
            : '';

        // ⚠ NOMMER LES RÉFÉRENTS : quoi, combien, et où. Un compte seul ne dit pas
        // à l'enseignant ce qu'il s'apprête à perdre.
        let message = `La grille « ${nomGrille} » porte ${utilisation.nbCartouches} cartouche(s) : ${noms}${reste}.\n\n`;

        if (autresGrilles.length === 0) {
            message += 'Impossible de la supprimer : il n\'existe aucune autre grille vers laquelle déplacer ces cartouches.\n\n';
            message += 'Crée d\'abord une autre grille, ou supprime ces cartouches.';
            // #678 : la fenêtre de l'application ; son titre reprend les mots du refus voisin (#624).
            await uiDialogues.informer({ titre: `Impossible de supprimer la grille « ${nomGrille} ».`, preformate: true, message: message });
            return false;
        }

        message += 'Ces cartouches deviendraient introuvables si la grille partait sans elles.\n\n';
        message += 'Veux-tu les déplacer vers une autre grille ?' + phraseBibliotheque;

        // #1007 : le codex proposé s'il n'est pas à jour, avant la question habituelle.
        if (typeof Codex !== 'undefined' && !(await Codex.proposerAvantSuppression('grille'))) return false;
        if (!(await uiDialogues.confirmerAction({ message: message, preformate: true, texteConfirmer: 'Déplacer' }))) {
            notifications.info('Suppression annulée.', 'Les cartouches sont préservées.');
            return false;
        }

        // #678 (lot A de la 1.301) : la grille d'accueil se COCHE dans une liste ; plus de numéro à taper.
        // Rien n'est présélectionné, et fermer la fenêtre ne déplace rien.
        const choisie = await uiDialogues.demanderChoix({
            message: 'Sélectionne la grille d\'accueil :',
            choix: autresGrilles.map((g, idx) => ({ valeur: String(idx + 1), libelle: `${g.nom} (${(g.criteres || []).length} critère(s))` })),
            texteConfirmer: 'Déplacer'
        });
        const choix = parseInt(choisie, 10);
        if (!choix || choix < 1 || choix > autresGrilles.length) {
            notifications.info('Déplacement annulé.', 'La grille n\'a pas été supprimée.');
            return false;
        }

        const cible = autresGrilles[choix - 1];
        const { nbDeplacees, orphelins, sansCritere } = await deplacerCartouchesVersAutreGrille(grilleId, cible.id);

        // ⚠ DIRE CE QUI N'A PAS SUIVI, PLUTÔT QUE DE LE PERDRE EN SILENCE. Les
        // critères de la cartouche sont mis en correspondance par ID puis par NOM ;
        // ceux qui n'ont aucun équivalent dans la grille d'accueil emportent leurs
        // commentaires. L'enseignant l'apprend ICI, pas en s'en apercevant plus tard.
        if (orphelins.length > 0 || sansCritere > 0) {
            let avis = '';

            if (orphelins.length > 0) {
                const detail = orphelins
                    .map(o => `· « ${o.critere} » (cartouche « ${o.cartouche} ») : ${o.nbCommentaires} commentaire(s)`)
                    .join('\n');
                avis += `Ces critères n'existent pas dans « ${cible.nom} », ni par identifiant ni par nom. `;
                avis += `Leurs commentaires n'ont pas pu suivre :\n\n${detail}\n\n`;
            }

            // ⚠ LIGNE DISTINCTE, PAS FONDUE DANS LA PRÉCÉDENTE. Ces commentaires-là
            // ne sont pas perdus par le déplacement : ils référençaient déjà un
            // critère absent de leur propre cartouche. Ils ont suivi, intacts, mais
            // rien ne les raccroche. Les compter avec les vraies pertes ferait un
            // chiffre juste dans une phrase fausse.
            if (sansCritere > 0) {
                avis += `${sansCritere} commentaire(s) ont été transportés sans critère d'origine : `;
                avis += `ils étaient déjà détachés avant ce déplacement, et le restent.`;
            }

            // #678 : `alert` arrêtait le code ; la suppression attend que la réserve soit lue.
            await uiDialogues.informer({ titre: 'Déplacement effectué, avec une réserve à te signaler.', preformate: true, message: avis.trim() });
        }

        const supprimee = await _retirerGrilleDeLaListe(grilleId, options);
        if (supprimee) {
            if (typeof options.apres === 'function') await options.apres();
            notifications.succes(
                `Grille « ${nomGrille} » supprimée`,
                `${nbDeplacees} cartouche(s) déplacée(s) vers « ${cible.nom} ».`
            );
        }
        return supprimee;
    }

    // #1007 : le codex proposé s'il n'est pas à jour, avant la question habituelle.
    if (typeof Codex !== 'undefined' && !(await Codex.proposerAvantSuppression('grille'))) return false;
    if (!(await uiDialogues.confirmerAction({ message: `Supprimer la grille « ${nomGrille} » ?${phraseBibliotheque}`, preformate: true, texteConfirmer: 'Supprimer', variante: 'danger' }))) return false;

    const supprimee = await _retirerGrilleDeLaListe(grilleId, options);
    if (supprimee) {
        if (typeof options.apres === 'function') await options.apres();
        notifications.succes(`Grille « ${nomGrille} » supprimée`);
    }
    return supprimee;
}

/**
 * #1154 (25 oct. 2026, décision de Grégoire) — L'EXEMPLAIRE DE LA BIBLIOTHÈQUE RESTE, ET LES
 * DEUX QUESTIONS DE LA SUPPRESSION (avec ou sans cartouches) LE DISENT quand il y en a un, selon
 * la relation des deux colonnes (`BibliothequeUI.lieeAExemplaire`). Aucun des quatre appelants de
 * `supprimerGrilleAvecPorteDeSortie` ne le retire : la phrase est vraie par tous les chemins.
 * @returns {Promise<string>} la phrase, précédée d'une ligne vide, ou ''.
 */
async function _phraseExemplaireDeBibliotheque(grille) {
    if (typeof obtenirToutesLesGrillesBibliotheque !== 'function') return '';
    const biblio = await obtenirToutesLesGrillesBibliotheque();
    return biblio.some(ex => BibliothequeUI.lieeAExemplaire(grille, ex)) ? '\n\nSon exemplaire de ta bibliothèque reste.' : '';
}

/**
 * Retrait de la grille de sa collection. ⚠ L'index est recalculé DANS la file :
 * celui d'avant les questions posées à l'enseignant ne vaut plus rien.
 *
 * ⚠ SUR `marquerToujours` — UN BUG LATENT PRÉSERVÉ EXPRÈS, PAS UN OUBLI.
 * `supprimerGrilleActive` appelait `marquerRessourceSupprimee` INCONDITIONNELLEMENT,
 * là où les trois autres chemins ne le font que pour les gabarits codés en dur.
 * Le tombstone ne sert qu'à empêcher les `assurer*()` de réinjecter un gabarit
 * codé en dur : pour tout autre id, il ne fait qu'enfler `ressourcesSupprimees`
 * sans effet. Aligner sans le dire changerait un comportement en silence pendant
 * un lot qui n'a pas ça pour objet ; on préserve, on inscrit, on traite à part.
 */
async function _retirerGrilleDeLaListe(grilleId, options = {}) {
    let supprimee = false;
    await modifierEtAnnoncer(cle('grillesTemplates'), (lues) => {
        const liste = lues || [];
        const i = liste.findIndex(g => g.id === grilleId);
        if (i === -1) return undefined;

        if (options.marquerToujours ||
            (window.IDS_GABARITS_HARDCODES && window.IDS_GABARITS_HARDCODES.includes(grilleId))) {
            window.marquerRessourceSupprimee(grilleId);
        }
        liste.splice(i, 1);
        supprimee = true;
        return liste;
    }, [], { geste: 'Supprimer la grille' });
    return supprimee;
}

async function supprimerGrilleDefinitivement(id) {
    // #624 — CE CHEMIN PORTAIT DEJA UNE GARDE, mais un blocage sans issue n'en est
    // pas une : il refusait en citant le nombre de cartouches et laissait
    // l'enseignant sans autre recours que de les supprimer une a une. Il passe
    // desormais par le chemin unique, qui bloque, NOMME les cartouches, et offre de
    // les deplacer vers une autre grille.
    //
    // #1154 (25 oct. 2026, décision de Grégoire) — L'EXEMPLAIRE DE LA BIBLIOTHÈQUE RESTE. Ce
    // chemin le retirait aussi, sans le dire ; la fenêtre en deux colonnes présente deux
    // exemplaires séparés, et « Utiliser dans ce trimestre » ramène la grille (sous un
    // identifiant neuf qui nomme sa source, `idOriginal` : mesuré au banc #1154).
    // Stock : les grilles déjà supprimées ont perdu le leur ; rien ne se répare.
    await supprimerGrilleAvecPorteDeSortie(id, {
        apres: async () => {
            fermerModalBibliothequeGrilles();
            await afficherListeGrilles();
            await afficherBibliothequeGrilles();
        }
    });
}

/**
 * Supprimer une grille de la Bibliothèque uniquement (Section 2)
 * @param {string} id - ID de la grille à supprimer
 */
async function supprimerGrilleDeBibliothequePartagee(id) {
    const biblio = typeof obtenirToutesLesGrillesBibliotheque === 'function'
        ? await obtenirToutesLesGrillesBibliotheque()
        : [];
    const grille = biblio.find(g => g.id === id);
    if (!grille) return;

    // #1007 : le codex proposé s'il n'est pas à jour, avant la question habituelle.
    if (typeof Codex !== 'undefined' && !(await Codex.proposerAvantSuppression('grilleBibliotheque'))) return;
    if (!(await uiDialogues.confirmerAction({ message: `Supprimer définitivement «${grille.nom || 'Sans titre'}» de la Bibliothèque ?\n\nCette action est irréversible.`, preformate: true, texteConfirmer: 'Supprimer', variante: 'danger' }))) return;

    // #468/CO-25 (21 août 2026) : poser le tombstone AVANT le retrait. Sans lui,
    // un gabarit fourni par défaut revenait au prochain chargement — la
    // suppression semblait marcher, puis se défaisait toute seule.
    if (window.IDS_GABARITS_HARDCODES && window.IDS_GABARITS_HARDCODES.includes(id)) {
        window.marquerRessourceSupprimee(id);
    }

    await retirerGrilleDeLaBibliotheque(id);

    fermerModalBibliothequeGrilles();
    await afficherBibliothequeGrilles();
}

/**
 * Ajouter toutes les grilles locales à la Bibliothèque
 */
async function ajouterMesGrillesALaBibliotheque() {
    try {
        const grilles = await db.get(cle('grillesTemplates')) || [];

        if (grilles.length === 0) {
            notifications.warning('Aucune grille à ajouter.', 'Crée d\'abord des grilles.');
            return;
        }

        if (!(await uiDialogues.confirmerAction({ message: `Veux-tu ajouter tes ${grilles.length} grille(s) à la Bibliothèque ?\n\nElles seront disponibles dans tous tes trimestres et pourront être partagées avec des collègues.`, preformate: true, texteConfirmer: 'Ajouter' }))) return;

        const resultat = await importerGrillesDansBibliotheque(grilles);

        fermerModalBibliothequeGrilles();
        await afficherBibliothequeGrilles();

        if (resultat.ajoutees > 0) {
            notifications.succes(
                `${resultat.ajoutees} grille(s) ajoutée(s) à la bibliothèque !`,
                resultat.existantes > 0 ? `${resultat.existantes} étai(en)t déjà présente(s).` : ''
            );
        } else {
            notifications.info('Toutes tes grilles étaient déjà dans la bibliothèque.');
        }
    } catch (error) {
        console.error('Erreur lors de l\'ajout à la bibliothèque:', error);
        notifications.erreur('Erreur lors de l\'ajout des grilles à la bibliothèque.');
    }
}

/**
 * 31 oct. 2026 — une copie se garde sous le nom affiché. Le `change` du champ part au clic même : cette
 * écriture est attendue, jamais doublée, sinon la question du doublon se pose deux fois (mesuré, la spec
 * les compte). Sur l'iPad, toucher un bouton ne fait pas toujours quitter le champ : sans `change`, on écrit ici.
 */
async function enregistrerFormulaireGrilleOuverte(id) {
    if (sauvegardeNomGrilleEnCours) {
        await sauvegardeNomGrilleEnCours;
        return;
    }
    if (!grilleTemplateActuelle || grilleTemplateActuelle.id !== id) return;
    const nomAffiche = document.getElementById('nomGrilleTemplate')?.value?.trim() || '';
    const descriptionAffichee = document.getElementById('descriptionGrille')?.value?.trim() || '';
    if (nomAffiche !== (grilleTemplateActuelle.nom || '') || descriptionAffichee !== (grilleTemplateActuelle.description || '')) {
        await sauvegarderGrilleTemplate(true);
    }
}

/**
 * #1154 — « Garder dans ma bibliothèque → » : pour UNE grille, ce que « Tout garder dans
 * ma bibliothèque » fait pour toutes — la même écriture (`importerGrillesDansBibliotheque`).
 * Sans la confirmation du geste groupé : il n'ajoute qu'un exemplaire, qui se supprime
 * d'un geste.
 * @param {string} id - ID de la grille du trimestre
 */
async function garderGrilleDansBibliotheque(id) {
    try {
        await enregistrerFormulaireGrilleOuverte(id);
        const grilles = await db.get(cle('grillesTemplates')) || [];
        const grille = grilles.find(g => g.id === id);
        if (!grille) {
            notifications.erreur('Grille introuvable');
            return;
        }

        const resultat = await importerGrillesDansBibliotheque([grille]);

        // 31 oct. 2026 — le même geste part aussi du formulaire d'une copie, en démo : la fenêtre
        // se redessine si elle est ouverte, elle ne s'ouvre pas par-dessus l'édition.
        if (document.getElementById('modalBibliothequeGrilles')) {
            fermerModalBibliothequeGrilles();
            await afficherBibliothequeGrilles();
        }
        if (grilleTemplateActuelle && grilleTemplateActuelle.id === id) await rendreLigneCopieDemoGrille(grille);

        if (resultat.ajoutees > 0) {
            notifications.succes('Grille ajoutée à la bibliothèque !');
        } else {
            notifications.info('Cette grille était déjà dans la bibliothèque.');
        }
    } catch (error) {
        console.error('Erreur lors de l\'ajout à la bibliothèque:', error);
        notifications.erreur('Erreur lors de l\'ajout de la grille à la bibliothèque.');
    }
}

/**
 * ✅ AJOUT (28 janvier 2026) : Dupliquer une grille dans la bibliothèque
 * @param {string} id - ID de la grille à dupliquer
 */
async function dupliquerGrilleBibliotheque(id) {
    // #476 volet 2 — séquence partagée (BibliothequeUI.dupliquerVersBibliotheque).
    await BibliothequeUI.dupliquerVersBibliotheque({
        id: id,
        prefixeId: 'GRILLE_',
        modifierListe: (mutateur) => db.modifier(cle('grillesTemplates'), mutateur, []), // security-ok: la liste écrite est la collection lue en stockage, augmentée d'une copie forgée localement — aucune source externe
        nommerLaCopie: (copie, source, liste) => { copie.nom = nommerCopie(source.nom, liste); },
        // ✅ D5 — aligné sur les trois autres familles : `forgerInspireDe` pose
        // aussi `sourceId`, ce qui rend l'arbre de filiation décidable.
        forgerProvenance: (source) => BibliothequeUI.forgerInspireDe(source),
        siIntrouvable: () => notifications.erreur('Grille introuvable'),
        rafraichirUI: async () => {
            fermerModalBibliothequeGrilles();
            await afficherListeGrilles();
            await afficherBibliothequeGrilles();
        }
    });
}

// #327 — filtrerGrillesParDiscipline retiré : le filtre par discipline n'existe
// plus (incohérent avec l'organisation par dossiers). Remplacé par la zone
// « Mes dossiers » + le groupage par dossier dans afficherBibliothequeGrilles.

/**
 * ✅ AJOUT (8 décembre 2025) : Fermer le modal de bibliothèque
 */
function fermerModalBibliothequeGrilles() {
    BibliothequeUI.fermerModal('modalBibliothequeGrilles');
}

/* ===============================
   LE TYPE DE LA GRILLE — lot 1 (3 septembre 2026)
   =============================== */

/**
 * Le type monte à la grille (consigne du 3 septembre 2026, lot 1). `grille.type`
 * est le DÉFAUT de ses critères ; un critère peut déroger par son propre menu —
 * la politique départementale impose 20 % pour le français, alors que la pratique
 * de Grégoire est ailleurs. « Mixte » n'est pas une valeur : c'est le badge de
 * composition qui le constate, depuis les critères, jamais depuis ce champ.
 *
 * ⚠ Aucune grille d'avant ce lot ne porte `grille.type`, et on n'écrit rien dans
 * ses données : sans type déclaré, un critère neuf est holistique — le
 * comportement d'avant, à l'identique. Tarir n'est pas réparer.
 */
const TYPES_GRILLE = ['holistique', 'analytique', 'algorithmique'];

/** Le type qu'un critère neuf reçoit : celui que la grille déclare, sinon holistique. */
function typeCritereParDefaut(grille) {
    return (grille && TYPES_GRILLE.includes(grille.type)) ? grille.type : 'holistique';
}

/**
 * Lot 4, C.3 (décision de Grégoire, 4 sept. 2026) — UN CRITÈRE ALGORITHMIQUE NEUF NAÎT
 * « SANS PROJECTION ». Le registre ne distingue pas, à la LECTURE, un critère d'avant
 * #668 d'un critère tout neuf (aucun des deux ne porte de champ) : le neuf ÉCRIT donc
 * son choix, à la naissance et au changement de type — la source, jamais le stock. Les
 * critères existants gardent leur modèle. Sans le registre (bancs sans projection),
 * rien n'est écrit.
 * ↻ 21 oct. 2026 (consigne `CONSIGNE-LOT-2026-10-21-critere-algorithmique-etape-0.md`) : au MÊME
 * moment, le critère reçoit la marque des codes (`codesAnnotation.marquerNeuf`) — ses codes seront
 * ses sous-critères, plus les dix du français. Même condition que le gabarit neuf : un critère qui
 * devient algorithmique sans avoir de modèle de projection écrit ; jamais un critère qui en porte un.
 */
function avecProjectionNeuve(critere) {
    const neuf = !!critere && critere.type === 'algorithmique'
        && !(typeof critere.modeleProjection === 'string' && critere.modeleProjection.trim());
    if (typeof window.projectionAlgo !== 'undefined' && typeof window.projectionAlgo.poserDefautNeuf === 'function') {
        window.projectionAlgo.poserDefautNeuf(critere);
    }
    if (neuf && typeof window.codesAnnotation !== 'undefined' && typeof window.codesAnnotation.marquerNeuf === 'function') {
        window.codesAnnotation.marquerNeuf(critere);
    }
    // Étape 2a (22 oct. 2026, retouche de la relecture) : la marque des noms, au même geste et sous la
    // même condition — un critère né à partir d'ici attend ses deux noms ; ceux d'avant lisent « erreur ».
    if (neuf && typeof window.enoncesAlgo !== 'undefined' && typeof window.enoncesAlgo.marquerNomsAttendus === 'function') {
        window.enoncesAlgo.marquerNomsAttendus(critere);
    }
    return critere;
}

/**
 * Coup d'œil de Grégoire, 4 sept. 2026 (retouche c) : UN SEUL bouton de suppression dans
 * l'éditeur de grille — la corbeille en coin (`boutonRetirerBloc`, ui-blocs.js), pour les
 * critères, les sous-critères et les paliers. Le geste ne change pas (ce que chaque
 * suppression fait et dit reste #647 et sœurs) ; seul le rendu change. Sans ui-blocs
 * (bancs qui ne le chargent pas), rien n'est rendu.
 */
function retirerBloc(o) {
    return (typeof window.boutonRetirerBloc === 'function') ? window.boutonRetirerBloc(o) : '';
}

/** Les chevrons d'un bloc (`boutonsReordonnerBloc`, ui-blocs.js) — §8 f : les sous-critères aussi. */
function reordonnerBloc(o) {
    return (typeof window.boutonsReordonnerBloc === 'function') ? window.boutonsReordonnerBloc(o) : '';
}

/** Le défaut de l'écran courant : la grille en édition, ou le choix fait pour la grille en création. */
function typeCritereParDefautEnCours() {
    return typeCritereParDefaut(grilleTemplateActuelle || { type: window.tempTypeGrille });
}

/**
 * #1117 (19 oct. 2026) — LA COMPLEXITÉ SOLO SUIT LE RÉGLAGE. Case décochée (« Activer
 * l'observation de la structure des résultats d'apprentissage », `afficherDescriptionsSOLO`),
 * le menu « Complexité SOLO du critère » n'est pas rendu : un menu dont la seule option utile
 * serait « Aucun » ne sert à rien (Grégoire). Même lecture que les autres lecteurs de la
 * préférence (`!== false`) ; sans `obtenirPreference` (bancs), le menu est montré.
 */
function observationSOLOActive() {
    return typeof obtenirPreference !== 'function' || obtenirPreference('afficherDescriptionsSOLO') !== false;
}

/**
 * Le `niveauSOLO` d'un critère créé à la main. Préférence activée : le défaut du lot 4,
 * volet B — « multistructurel », une fondation, comme le lisent `calculerIPB` et l'export.
 * Désactivée : « aucun » (Grégoire, 19 oct., 22 h 05) — le critère compte dans la note, le
 * dépistage le saute. Seul un critère NEUF le reçoit : masquer le menu n'écrit rien.
 * @param {boolean} soloActive
 * @returns {'multistructurel'|'aucun'}
 */
function niveauSOLOCritereNeuf(soloActive) {
    return soloActive ? 'multistructurel' : 'aucun';
}

/**
 * Le menu « Complexité SOLO du critère », pour les deux éditeurs (création, grille
 * existante) — rien du tout quand l'observation SOLO est désactivée (#1117).
 * @param {Object} critere
 * @param {string} attrs - les attributs `data-*` du `<select>` propres à l'éditeur
 */
function menuComplexiteSOLOCritere(critere, attrs) {
    if (!observationSOLOActive()) return '';
    return `
                <div class="groupe-form">
                    <label style="font-size: var(--taille-controle); color: var(--gris-moyen);" data-tooltip="cn-grille-solo">Complexité SOLO du critère</label>
                    <select class="controle-form"
                            ${attrs} data-champ="niveauSOLO">
                        <option value="aucun" ${critere.niveauSOLO === 'aucun' ? 'selected' : ''}>Aucun</option>
                        <option value="multistructurel" ${(critere.niveauSOLO || 'multistructurel') === 'multistructurel' ? 'selected' : ''}>Multistructurel</option>
                        <option value="relationnel" ${critere.niveauSOLO === 'relationnel' ? 'selected' : ''}>Relationnel</option>
                        <option value="abstrait_etendu" ${critere.niveauSOLO === 'abstrait_etendu' ? 'selected' : ''}>Abstrait étendu</option>
                    </select>
                </div>`;
}

/**
 * Le type déclaré ; sinon celui de ses critères quand ils n'en ont qu'un ; sinon
 * rien (composition mixte, aucun critère, type inconnu). Lecture seule — ce qui
 * est déduit n'est jamais écrit.
 * ↻ Retouche du 4 sept. 2026 (décision de Grégoire) : ne remplit PLUS le menu —
 * un type déduit y passait pour un type déclaré. Elle nourrit la phrase sous le
 * menu (`phrasePrecisionTypeGrille`), et rien d'autre.
 */
function typeGrilleAffiche(grille) {
    if (!grille) return '';
    if (TYPES_GRILLE.includes(grille.type)) return grille.type;
    const types = new Set((grille.criteres || []).map(c => c && c.type).filter(Boolean));
    if (types.size !== 1) return '';
    const seul = [...types][0];
    return TYPES_GRILLE.includes(seul) ? seul : '';
}

function rendreMenuTypeGrille(valeur) {
    const menu = document.getElementById('typeGrille');
    if (menu) menu.value = TYPES_GRILLE.includes(valeur) ? valeur : '';
}

/**
 * La phrase sous le menu — ce que ses critères disent quand la grille ne déclare
 * rien (retouche du 4 sept. 2026). Texte arrêté par Grégoire, à ne pas reformuler.
 * RIEN quand un type est déclaré, quand les types divergent (le badge MIXTE le dit
 * déjà) ou sans critère. ⛔ Pas de couleur pour porter cette information : l'orange
 * veut déjà dire « avertissement », et « déduit » est l'état normal de toute grille
 * d'avant le lot 1.
 */
const ADJECTIFS_TYPE_GRILLE = { holistique: 'holistiques', analytique: 'analytiques', algorithmique: 'algorithmiques' };
function phrasePrecisionTypeGrille(grille) {
    if (!grille || TYPES_GRILLE.includes(grille.type)) return '';
    const deduit = typeGrilleAffiche(grille);
    return deduit ? 'Tes critères sont tous ' + ADJECTIFS_TYPE_GRILLE[deduit] + '.' : '';
}

function rendrePrecisionTypeGrille(grille) {
    const ligne = document.getElementById('precisionTypeGrille');
    if (ligne) ligne.textContent = phrasePrecisionTypeGrille(grille);
    rendreAvisCriteresSansType(grille);   // #703
}

/**
 * #703 (décision de Grégoire, 19 sept. 2026) — L'ÉDITEUR LE DIT ET PROPOSE.
 *
 * LE FAIT (constat C-1 de l'audit du moteur) : le type DÉCLARÉ à la grille n'est lu ni par
 * le calcul ni par la palette, qui ne connaissent que `critere.type`. Passer une grille en
 * « Analytique » ne touche pas ses critères existants (décision du lot 1) : un critère sans
 * type y reste holistique — 24 points saisis ignorés, mesuré — sans que rien ne le dise.
 * ÉCARTÉ par Grégoire : faire suivre le type d'office, qui changerait en silence la façon
 * de noter des évaluations déjà faites cet automne.
 *
 * ⮕ Sous le menu : le compte des critères sans type, et un bouton qui leur applique le type
 * de la grille. RIEN ne change sans ce geste ; un critère qui a DÉJÀ un type n'est jamais
 * touché. Seulement pour une grille enregistrée (en création, les critères suivent déjà le
 * menu — lot 4, C.3) et pour un type qui change le calcul : sous « Holistique », un critère
 * sans type se calcule déjà en holistique, il n'y a rien à dire.
 *
 * ▣ MESURÉ AVANT D'ÉCRIRE (sentinelle #703) : le geste ne recalcule AUCUNE note enregistrée.
 * `noteFinale` est écrite à l'enregistrement ; la portée relue pour le PDF lit un critère
 * analytique sans points par son niveau, comme avant (lot 2), et un critère algorithmique
 * sans mémoire algorithmique par la valeur de son niveau. La phrase le dit donc, avec le
 * compte des évaluations concernées.
 */
function criteresSansType(grille) {
    return ((grille && Array.isArray(grille.criteres)) ? grille.criteres : [])
        .filter(c => c && !TYPES_GRILLE.includes(c.type));
}

const ADJECTIF_TYPE_CRITERE = { analytique: 'analytique', algorithmique: 'algorithmique' };

/** Les mots de l'avis — du texte, posé par `textContent`. `null` quand il n'y a rien à dire. */
function motsAvisCriteresSansType(grille, nbEvaluations) {
    if (!grille || !grille.id || !ADJECTIF_TYPE_CRITERE[grille.type]) return null;
    const n = criteresSansType(grille).length;
    if (n === 0) return null;
    const un = n === 1;
    let phrase = un
        ? 'Un critère de cette grille n\'a pas de type : il se calcule encore en holistique.'
        : `${n} critères de cette grille n\'ont pas de type : ils se calculent encore en holistique.`;
    if (nbEvaluations > 0) {
        phrase += nbEvaluations === 1
            ? (un ? ' L\'évaluation déjà faite avec ce critère garde sa note.' : ' L\'évaluation déjà faite avec ces critères garde sa note.')
            : ` Les ${nbEvaluations} évaluations déjà faites avec ${un ? 'ce critère' : 'ces critères'} gardent leur note.`;
    }
    return { phrase: phrase, bouton: (un ? 'Le passer en ' : 'Les passer en ') + ADJECTIF_TYPE_CRITERE[grille.type] };
}

/** Combien d'évaluations enregistrées de cette grille portent au moins un de ces critères. */
function _compterEvaluationsDesCriteres(grille, criteres) {
    const ids = new Set(criteres.map(c => c.id));
    return (db.getSync(cle('evaluationsSauvegardees'), []) || []).filter(e => e && e.grilleId === grille.id
        && Array.isArray(e.criteres) && e.criteres.some(c => c && ids.has(c.critereId))).length;
}

function rendreAvisCriteresSansType(grille) {
    const avis = document.getElementById('avisTypeCriteresGrille');
    if (!avis) return;
    const sansType = criteresSansType(grille);
    const mots = motsAvisCriteresSansType(grille, sansType.length ? _compterEvaluationsDesCriteres(grille, sansType) : 0);
    avis.classList.toggle('u-hide', !mots);
    // Des constantes et un compte — aucun nom de critère ; échappés quand même (règle 1).
    avis.innerHTML = mots
        ? `<span>${echapperHtml(mots.phrase)}</span><br>`
            + `<button type="button" class="btn btn-secondaire u-mt-5" data-action="appliquerTypeGrilleAuxCriteresSansType">${echapperHtml(mots.bouton)}</button>`
        : '';
}

/** #703 — LE GESTE : le type de la grille va aux critères SANS type, et à eux seuls. */
async function appliquerTypeGrilleAuxCriteresSansType() {
    const grille = grilleTemplateActuelle;
    if (!grille || !ADJECTIF_TYPE_CRITERE[grille.type]) return;
    if (criteresSansType(grille).length === 0) return;
    // #957 : appliqué à la version EN BASE, pas à l'objet mémoire.
    await sauvegarderGrilleTemplate(true, (g) => {
        if (!ADJECTIF_TYPE_CRITERE[g.type]) return;
        criteresSansType(g).forEach(c => {
            c.type = g.type;
            if (c.type === 'algorithmique') avecProjectionNeuve(c);   // lot 4, C.3 — comme un critère qui change de type
        });
    });
    afficherCriteresGrille(grilleTemplateActuelle);
}

async function creerNouvelleGrille() {
    // Lot E1 (D3) : une grille en cours de création ne se perd pas sans question.
    if (window.uiDialogues && !(await window.uiDialogues.quitterCreationSiConfirme('grille'))) return;
    document.getElementById('accueilGrilles').classList.add('u-hide');
    document.getElementById('conteneurEditionGrille').classList.remove('u-hide');

    // Note: Section optionsImportExportGrilles supprimée (Beta 92)
    // Note: Export/Import se font maintenant via la bibliothèque

    // Cacher les boutons Dupliquer et Supprimer (mode création)
    const btnDupliquer = document.getElementById('btnDupliquerGrille');
    const btnSupprimer = document.getElementById('btnSupprimerGrille');
    if (btnDupliquer) btnDupliquer.classList.add('u-hide');
    if (btnSupprimer) btnSupprimer.classList.add('u-hide');
    rendreModeFicheGrille(true);

    // #1042 — un exemple ouvert juste avant a verrouillé ce formulaire : le rouvrir d'abord.
    if (typeof BibliothequeUI !== 'undefined' && BibliothequeUI.quitterModeLectureSeuleDemo) BibliothequeUI.quitterModeLectureSeuleDemo(document.getElementById('conteneurEditionGrille'));
    // Réinitialiser grilleTemplateActuelle
    grilleTemplateActuelle = null;

    // Réinitialiser le formulaire
    document.getElementById('nomGrilleTemplate').value = '';
    document.getElementById('descriptionGrille').value = '';
    // Lot 1 (3 sept. 2026) : le type de la grille en création attend son choix ;
    // sans lui, un critère neuf est holistique, comme avant.
    window.tempTypeGrille = '';
    rendreMenuTypeGrille('');

    // ✅ AJOUT (6 jan 2026) : Vider le panneau métadonnées (mode création)
    const panneauMeta = document.getElementById('panneauMetadonneesGrille');
    if (panneauMeta) panneauMeta.innerHTML = '';

    // Initialiser tempCriteres avec un premier critère vide
    window.tempCriteres = [avecProjectionNeuve({
        id: genererIdUnique('TEMP_CR_'),
        nom: '',
        type: typeCritereParDefautEnCours(),
        ponderation: 0,
        description: ''
    })];

    // Afficher le premier critère avec placeholders
    afficherCriteresTemp();

    // Réinitialiser le total de pondération (et la chaîne de la grille, #1149)
    afficherTotalPonderation(window.tempCriteres);

    // Une grille en création n'est pas encore dans le menu.
    MenuSelection.marquer('menuGrilles', null);

}

/**
 * Affiche les critères temporaires (mode création nouvelle grille)
 * Avec formulaire éditable inline et placeholders orientés rédaction
 */
function afficherCriteresTemp() {
    rendrePrecisionTypeGrille({ type: window.tempTypeGrille, criteres: window.tempCriteres });
    const container = document.getElementById('listeCriteres');
    if (!container) return;
    capturerPlisGabaritAlgo(container);
    const zoneEnCoursTemp = _retenirLaZoneEnCours(container);   // la phrase qu'on vient de toucher survit au redessin

    if (!window.tempCriteres || window.tempCriteres.length === 0) {
        container.innerHTML = '<p style="color: var(--gris-clair); font-style: italic;">Aucun critère défini</p>';
        return;
    }

    // #1259, étape 3 (1.287) : « Évalue l'objectif », sous chaque critère (js/grille-objectifs.js). Lu une fois par rendu.
    const ctxObjectifs = window.GrilleObjectifs ? window.GrilleObjectifs.contexte('temp', window.tempCriteres) : null;
    const html = window.tempCriteres.map((critere, index) => `
        <div class="item-liste" style="position: relative; padding: 15px; background: var(--surface-conteneur, #162c36); border: 1px solid var(--bordure-claire); border-radius: 6px; margin-bottom: 10px;">
            <div class="bloc-coin-outils">
                ${window.boutonsReordonnerBloc({
                    actionHaut: 'deplacerCritereTempHaut', actionBas: 'deplacerCritereTempBas',
                    param: index, premier: index === 0, dernier: index === window.tempCriteres.length - 1,
                    quoi: 'ce critère'
                })}
                ${window.boutonRetirerBloc({
                    action: 'supprimerCritereTemp',
                    param: index,
                    titre: 'Supprimer ce critère'
                })}
            </div>
            <div class="critere-rangee">
                <div class="groupe-form">
                    <label data-tooltip="cn-grille-critere" style="font-size: var(--taille-controle); color: var(--gris-moyen);">Nom du critère <span class="champ-requis u-texte-medium" title="Champ obligatoire">*</span></label>
                    <input type="text"
                           class="controle-form"
                           value="${echapperHtml(critere.nom)}"
                           placeholder="Ex: Rédaction"
                           data-on-change="modifierCritereTempHandler" data-critere-index="${index}" data-champ="nom"
                           style="font-weight: 500;">
                </div>
                <div class="groupe-form">
                    <label data-tooltip="cn-grille-type-critere" style="font-size: var(--taille-controle); color: var(--gris-moyen);">Type
                    </label>
                    <select class="controle-form"
                            data-on-change="modifierTypeCritereTempHandler" data-critere-index="${index}">
                        <option value="holistique" ${critere.type === 'holistique' ? 'selected' : ''}>Holistique</option>
                        <option value="analytique" ${critere.type === 'analytique' ? 'selected' : ''}>Analytique</option>
                        <option value="algorithmique" ${critere.type === 'algorithmique' ? 'selected' : ''}>Algorithmique</option>
                    </select>
                </div>
                <div class="groupe-form">
                    <label style="font-size: var(--taille-controle); color: var(--gris-moyen);">${ponderationEnPoints(window.tempCriteres) ? 'Points' : 'Pond. (%)'}</label>
                    <input type="number"
                           class="controle-form"
                           value="${echapperHtml(critere.ponderation)}"
                           min="0"
                           max="100"
                           data-on-change="modifierPonderationCritereTempHandler" data-critere-index="${index}">
                </div>
                ${menuComplexiteSOLOCritere(critere, `data-on-change="modifierCritereTempHandler" data-critere-index="${index}"`)}
                <div class="groupe-form">
                    <label style="font-size: var(--taille-controle); color: var(--gris-moyen);">Description</label>
                    <input type="text"
                           class="controle-form"
                           value="${echapperHtml(critere.description || '')}"
                           placeholder="Ex: Qualité de la langue, structure du texte..."
                           data-on-change="modifierCritereTempHandler" data-critere-index="${index}" data-champ="description">
                </div>
            </div>
            ${window.GrilleObjectifs ? window.GrilleObjectifs.html(critere, index, ctxObjectifs) : ''}
            ${rendreCartesGabaritAlgo(critere, { mode: "temp", index: index, criteres: window.tempCriteres })}${rendreAttenduCritere(critere, { grilleId: 'temp', index: index, criteres: window.tempCriteres })}
        </div>
    `).join('');

    // Ajouter le bouton pour ajouter un critère (pleine largeur comme échelles)
    container.innerHTML = html + `
        <button class="sidebar-btn-ajouter" data-action="ajouterCritereTemp">
            + Ajouter un critère
        </button>
    `;
    ajusterHauteursAuto(container);
    monterVuesBadges(container, window.tempCriteres);
    if (window.atelierAlgo) window.atelierAlgo.monter(container, window.tempCriteres, { mode: 'temp' });   // #1150 : chaîne et aperçu
    _rendreLaZoneEnCours(container, zoneEnCoursTemp);
}

/**
 * Le texte troué, étape 3 (5 sept. 2026) — après chaque rendu du gabarit, la VUE qui
 * montre les badges dans la phrase se pose par-dessus chaque zone à badges (les deux
 * zones de chaque palier, les énoncés). Le `<textarea>` reste la valeur et le porteur
 * des handlers ; sans composeur disponible, rien ne se passe et l'écran est celui
 * d'avant. Voir `js/composeur-badges.js`.
 * ↻ Étape 2b (22 oct. 2026) : les badges de la phrase portent le nom de leur bloc, celui de la
 * palette (`paletteAlgo.reperesDeZone`, avec les noms du critère de la zone) — `criteres`, la
 * liste dont les `data-critere-index` des zones sont les rangs.
 */
function monterVuesBadges(container, criteres) {
    if (typeof window.composeurBadges === 'undefined' || typeof window.composeurBadges.monterTout !== 'function') return 0;
    const nommer = (typeof window.paletteAlgo !== 'undefined')
        ? (zone) => window.paletteAlgo.reperesDeZone((criteres || [])[parseInt(zone.dataset.critereIndex)], zone.dataset)
        : null;
    return window.composeurBadges.monterTout(container, nommer);
}

/**
 * Modifie un critère temporaire
 */
/**
 * #667 — LE BLOC « NOTE CALCULÉE » DU GABARIT, POUR LES DEUX ÉCRANS DE GRILLE.
 * ↻ Étape 4a du critère algorithmique (27 oct. 2026, ébauche `EBAUCHE-2026-10-26-calculs.html`, qui fait foi) :
 * trois cartes à bouton radio, une par calcul tout fait ; la carte choisie montre son réglage, « Le calcul, en
 * blocs : » (les pastilles), « Sur la copie fictive : … » (rempli par l'atelier, `atelierAlgo`, à chaque
 * changement de la copie) et « Quand une donnée de la copie vaut 0 ». Rien n'est écrit ici à la main : noms,
 * textes, pastilles et menus sortent du registre (`formulesAlgo`), de la même source que le calcul.
 * ↻ Étape 4b (27 oct. 2026) : les calculs composés prennent leur carte après les trois (« Ton calcul. ») ; « Retoucher
 * ce calcul » sur la carte d'un calcul tout fait ; le composeur replié sous les cartes (`composeurCalcul`). Un calcul de
 * la note introuvable : aucune carte choisie, et le gabarit le dit.
 * Zéro handler inline ; tout ce qui porte les noms de l'enseignant·e passe par `esc()`.
 *
 * @param {object} critere - le critère de grille
 * @param {object} ctx - {mode: 'temp'|'grille', index, grilleId}
 * @returns {string} HTML du bloc, ou '' si le critère n'est pas algorithmique
 */
function rendreBlocFormuleAlgo(critere, ctx) {
    if (!critere || critere.type !== 'algorithmique') return '';
    if (typeof window.formulesAlgo === 'undefined' || typeof window.enoncesAlgo === 'undefined') return '';

    const F = window.formulesAlgo;
    const esc = (t) => (typeof echapperHtml === 'function' ? echapperHtml(String(t == null ? '' : t)) : '');
    const f = F.normaliser(critere);
    const cible = ctx.mode === 'temp' ? 'temp' : ctx.grilleId;
    const K = window.composeurCalcul;
    const k = K ? K.cle(cible, critere, ctx.index) : '';
    const r = { F, esc, f, critere, k, K,
        N: window.enoncesAlgo.noms(critere),
        datas: `data-cible="${esc(cible)}" data-critere-index="${ctx.index}"`,
        ident: (x) => esc(_identTableCas(cible, ctx.index, 'calcul-' + x)) };
    // Étape 4b : après les trois calculs tout faits, les calculs que l'enseignant·e a composés (« Ton calcul. »).
    const cartes = F.listerModeles().map(m => _carteCalculNote(r, m))
        .concat(F.calculsPourLaNote(critere).map(c => _carteCalculNote(r, { id: F.PREFIXE_COMPOSE + c.id, nom: c.nom, texte: 'Ton calcul.', parametres: [], compose: c })));
    const message = K ? K.prendreMessage(k) : '';

    return `
            <div class="calc-note">${message ? `
                <p class="calc-message" role="status">${esc(message)}</p>` : ''}
                <h4 class="calc-titre">Le calcul de la note</h4>${f.introuvable ? `
                <p class="calc-legende calc-inconnu">${esc(F.MESSAGES_COMPOSE.introuvable)}</p>` : ''}
                <div class="calc-choix" role="radiogroup" aria-label="Le calcul de la note">${cartes.join('')}
                </div>
                <p class="calc-legende">La note reste entre 0 et la pondération du critère.</p>
                <p class="calc-legende">Une production déjà évaluée garde sa note. Elle ne suit le nouveau calcul que si tu la déverrouilles et la modifies.</p>${f.herite && critere.modeleFormule ? `
                <p class="calc-legende calc-inconnu">Le modèle « ${esc(critere.modeleFormule)} » enregistré dans cette grille est inconnu de cette version. Le modèle historique est appliqué en attendant.</p>` : ''}${K ? K.rendre(critere, ctx) : ''}${_calculsPourLesPhrases(r)}
            </div>`;
}

/**
 * Étape 4c (27 oct. 2026) — « Tes calculs pour les phrases et les tables », sous le composeur (l'ébauche, rendu de l'étape
 * `note`) : pour chacun, son nom, ses pastilles, sa valeur sur la copie fictive (remplie par l'atelier à chaque changement
 * de la copie, `data-calcul-phrases-valeur`), « Modifier » et « Retirer » (confirmé en place, refusé tant qu'une table ou
 * un texte le lit). Rien sans calcul pour les phrases. Le nom est un texte de l'enseignant·e : `esc()`.
 */
function _calculsPourLesPhrases(r) {
    const { F, esc, datas, ident } = r;
    const liste = F.calculsPourLesPhrases(r.critere);
    if (!liste.length) return '';
    const items = liste.map(c => {
        const pastilles = F.blocsDesJetons(r.critere, c.jetons).map(b => b.genre === 'operation'
            ? `<span class="calc-op">${esc(b.texte)}</span>`
            : `<span class="repere-enonce repere-enonce--${b.genre === 'donnee' ? 'remplie' : 'posee'}">${esc(b.texte)}</span>`).join(' ');
        const confirmer = r.K && r.K.retraitDe(r.k) === c.id;
        const q = F.MESSAGES_COMPOSE.confirmerRetrait(c.nom);
        const gestes = confirmer ? `
                        <div class="table-cas-confirmer" role="group" aria-label="${esc(q)}">
                            <p>${esc(q)}</p>
                            <button type="button" class="btn btn-danger btn-tres-compact" id="${ident('retirer-' + c.id)}" data-action="confirmerRetraitCalculAlgo" ${datas} data-calcul="${esc(c.id)}">Retirer</button>
                            <button type="button" class="btn btn-secondaire btn-tres-compact" data-action="annulerRetraitCalculAlgo" ${datas}>Annuler</button>
                        </div>` : `
                        <div class="calc-actions"><button type="button" class="table-cas-lien" data-composeur-geste="modifier" data-valeur="${esc(c.id)}">Modifier</button><button type="button" class="table-cas-lien" id="${ident('retirer-lien-' + c.id)}" data-action="retirerCalculAlgo" ${datas} data-calcul="${esc(c.id)}">Retirer</button></div>`;
        return `
                    <li class="calc-perso-item" data-calcul-phrases="${esc(c.id)}">
                        <strong class="calc-nom">${esc(c.nom)}</strong>
                        <div class="calc-formule calc-formule--ligne" aria-label="Le calcul, en blocs">${pastilles}</div>
                        <p class="calc-legende">Sur la production fictive, il vaudrait <span data-calcul-phrases-valeur="${esc(c.id)}"></span>. Il est dans la palette et dans le menu « Selon » des tables.</p>${gestes}
                    </li>`;
    }).join('');
    return `
                <h4 class="calc-titre">Tes calculs pour les phrases et les tables</h4>
                <ul class="calc-perso">${items}
                </ul>`;
}

/**
 * Une carte de l'étape « Note calculée » (étape 4a ; 4b : les calculs composés). La carte choisie montre son réglage (un
 * calcul composé n'en a pas : ses nombres sont dans ses blocs), ses pastilles, la ligne de la copie fictive, ses choix
 * « vaut 0 » et ses gestes. Une carte de calcul composé non choisie garde « Retirer ce calcul ».
 */
function _carteCalculNote(r, m) {
    const { esc, f, datas, ident } = r;
    const actif = m.id === f.modeleId && !f.introuvable;
    const tete = `
                        <label class="calc-carte-tete">
                            <input type="radio" name="${ident('note')}" id="${ident(m.id)}" value="${esc(m.id)}"${actif ? ' checked' : ''}
                                   data-on-change="choisirCalculNoteAlgo" ${datas}>
                            <span class="calc-nom">${esc(m.nom)}</span>
                        </label>
                        <p class="calc-texte">${esc(m.texte)}</p>`;
    if (!actif) return `
                    <div class="calc-carte">${tete}${m.compose ? _gestesCalculCompose(r, m.compose, false) : ''}
                    </div>`;
    const reglages = m.parametres.map(p => `
                        <div class="groupe-form calc-param">
                            <label for="${ident('param-' + p.cle)}">${esc(p.libelle(r.N))}</label>
                            <input type="number" class="controle-form" id="${ident('param-' + p.cle)}" inputmode="decimal" step="any"
                                   value="${esc(f.params[p.cle])}" min="${esc(p.min)}" max="${esc(p.max)}"
                                   data-on-change="modifierReglageCalculAlgo" ${datas} data-param-cle="${esc(p.cle)}">
                        </div>`).join('');
    const gestes = m.compose ? _gestesCalculCompose(r, m.compose, true) : `
                        <div class="calc-actions"><button type="button" class="table-cas-lien" data-composeur-geste="retoucher" data-valeur="${esc(m.id)}">Retoucher ce calcul</button></div>`;
    return `
                    <div class="calc-carte" data-actif>${tete}${reglages}
                        <p class="calc-legende">Le calcul, en blocs :</p>
                        <div class="calc-formule" aria-label="Le calcul, en blocs"><span class="calc-op">Note =</span> ${_pastillesDuCalcul(r)}</div>
                        <p class="calc-copie" data-calcul-copie><span class="calc-legende">Sur la production fictive : </span><span data-calcul-copie-texte></span></p>${_casZeroDuCalcul(r)}${gestes}
                    </div>`;
}

function _pastillesDuCalcul(r) {
    return r.F.blocs(r.critere).map(b => b.genre === 'operation'
        ? `<span class="calc-op">${r.esc(b.texte)}</span>`
        : `<span class="repere-enonce repere-enonce--${b.genre === 'donnee' ? 'remplie' : 'posee'}">${r.esc(b.texte)}</span>`).join(' ');
}

function _casZeroDuCalcul(r) {
    const { esc, datas, ident } = r;
    const off = r.F.casAOffrir(r.critere);
    const rangees = off.rangees.map(x => `
                            <div class="calc-cas-rangee">
                                <span>Si <span class="repere-enonce repere-enonce--remplie">${esc(x.nom)}</span> vaut 0</span>
                                <select class="controle-form" id="${ident('cas-' + x.donnee)}" aria-label="Si ${esc(x.nom)} vaut 0"
                                        data-on-change="choisirCasZeroAlgo" ${datas} data-donnee="${esc(x.donnee)}">
                                    ${x.choix.map(o => `<option value="${esc(o.valeur)}"${o.valeur === x.actuel ? ' selected' : ''}>${esc(o.libelle)}</option>`).join('')}
                                </select>
                            </div>`).join('');
    return rangees ? `
                        <div class="calc-cas">
                            <p class="calc-cas-titre">Quand une donnée de la production vaut 0</p>${rangees}${off.divise ? `
                            <p class="calc-legende">Une division par une donnée qui vaut 0 n’a pas de résultat : tu dis ce que vaut alors la note.</p>` : ''}
                        </div>` : '';
}

/** « Modifier ce calcul » (la carte choisie) et « Retirer ce calcul », avec sa confirmation en place. */
function _gestesCalculCompose(r, c, actif) {
    const { esc, datas, ident } = r;
    if (r.K && r.K.retraitDe(r.k) === c.id) {
        const q = r.F.MESSAGES_COMPOSE.confirmerRetrait(c.nom);
        return `
                        <div class="table-cas-confirmer" role="group" aria-label="${esc(q)}">
                            <p>${esc(q)}</p>
                            <button type="button" class="btn btn-danger btn-tres-compact" id="${ident('retirer-' + c.id)}" data-action="confirmerRetraitCalculAlgo" ${datas} data-calcul="${esc(c.id)}">Retirer</button>
                            <button type="button" class="btn btn-secondaire btn-tres-compact" data-action="annulerRetraitCalculAlgo" ${datas}>Annuler</button>
                        </div>`;
    }
    return `
                        <div class="calc-actions">${actif ? `<button type="button" class="table-cas-lien" data-composeur-geste="modifier" data-valeur="${esc(c.id)}">Modifier ce calcul</button>` : ''}<button type="button" class="table-cas-lien" id="${ident('retirer-lien-' + c.id)}" data-action="retirerCalculAlgo" ${datas} data-calcul="${esc(c.id)}">Retirer ce calcul</button></div>`;
}

/**
 * #668 — Le bloc PROJECTION du gabarit, sous le même patron que la formule.
 *
 * Deux normes cohabitent sur le même critère, et l'écran doit les tenir
 * distinctes : la formule dit combien de points l'élève perd (norme du COURS,
 * 600 mots en 601-101) ; la projection dit où il se situe face à l'épreuve
 * uniforme (norme FIXE, 900 mots). Le bloc est donc voisin, jamais fondu dans
 * celui de la formule.
 *
 * Rien n'est écrit ici : les textes viennent du registre, comme la formule
 * depuis #667. Zéro handler inline, `esc()` sur tout — les textes de paliers
 * sont saisis par l'enseignant·e.
 */
/**
 * #581 — Le bloc ÉNONCÉS du gabarit, sous le même patron que la formule (#667)
 * et la projection (#668).
 *
 * Ce que ce bloc règle : les PHRASES qu'un critère algorithmique engendre.
 * Elles étaient écrites dans le moteur et nommaient la discipline de leur
 * auteur — « Ta rédaction contient N erreurs de français » sortait pour un
 * critère qui compte des erreurs de calcul, et le PDF remis à l'élève
 * rebaptisait son critère « Français écrit ».
 *
 * ⚠ CES TEXTES SONT LUS PAR DES ÉLÈVES. Chaque zone porte le texte du modèle
 * choisi ; la vider fait TAIRE l'énoncé, elle ne le remet pas au défaut —
 * c'est `normaliser` qui tranche, et la distinction (`''` = choix,
 * `undefined` = absence) est ce qui rend le silence possible.
 *
 * Zéro handler inline, `esc()` sur tout : les textes sont saisis par
 * l'enseignant·e et relus par l'élève.
 */
/**
 * UN énoncé du gabarit : son étiquette, sa zone, son aide.
 * ↻ §8 (5 sept. 2026) — factorisé pour servir PLUSIEURS endroits : « Bilan » rend
 * les deux énoncés que l'élève lit dans son bilan, « Ce que l'élève lit » rend
 * le décompte, avant les paliers, et la liste « Sous-critères » rend « Aucune
 * annotation » sous la case des codes (la carte « Bilan », 1.120 — ce texte ne
 * s'affiche qu'à l'enseignant·e). Même zone, mêmes attributs, mêmes handlers
 * (`modifierTexteEnonce*Handler`, `data-enonce-cle`) : un énoncé s'écrit et se
 * lit exactement comme avant, seul l'endroit où on le compose peut bouger.
 *
 * ↻ Étape 2b (22 oct. 2026) — LA RANGÉE « Poser : » EST PARTIE : les blocs se
 * posent depuis la palette du critère (`rendrePaletteAlgo`), qui sert toutes ses
 * zones. La zone porte son nom (`data-nom-zone`, celui de l'étiquette) : c'est
 * lui que la palette dit quand la zone devient sa cible. La zone reste éditable
 * à la main ; ce qui s'y pose garde ses accolades, le format que le moteur lit.
 *
 * @param {Object} c - une clé de `enoncesAlgo.listerCles()`
 * @param {Object} e - `enoncesAlgo.normaliser(critere)`, les textes en vigueur
 * @param {Object} ctx - { mode: 'temp' | 'grille', index, grilleId }
 * @param {Object} critere - le critère, pour le nom de la zone (le décompte porte ses noms)
 */
function rendreChampEnonceAlgo(c, e, ctx, critere) {
    const esc = (t) => (typeof echapperHtml === 'function' ? echapperHtml(String(t == null ? '' : t)) : '');
    const estTemp = ctx.mode === 'temp';
    const handlerTexte = estTemp ? 'modifierTexteEnonceTempHandler' : 'modifierTexteEnonceGrilleHandler';
    const datasCommunes = estTemp
        ? `data-critere-index="${ctx.index}"`
        : `data-grille-id="${esc(ctx.grilleId)}" data-critere-index="${ctx.index}"`;
    const nom = (typeof window.paletteAlgo !== 'undefined')
        ? window.paletteAlgo.nomDeZone({ enonceCle: c.cle }, critere) : c.libelle;
    // ↻ Lot 3a (ébauche du 26 oct.) : l'aide de l'atelier (qui lit la phrase, et quand), qui la lit (« Toi
    // seul·e » pour « Aucune annotation »), et « Revenir au modèle » — le texte du modèle POUR CE CRITÈRE
    // (`enoncesAlgo.defautEnonce` : le « Quand tout est maîtrisé » d'un critère neuf est le sien).
    const A = window.atelierAlgo ? window.atelierAlgo.TEXTES : null;
    const aide = (A && A.aides[c.cle]) || c.aide;
    const cible = estTemp ? 'temp' : ctx.grilleId;
    const toi = c.cle === 'aucune';
    const publicZone = A ? `<span class="table-cas-public${toi ? ' table-cas-public--toi' : ''}">${esc(toi ? 'Toi seul·e' : A.cas.public)}</span>` : '';
    const revenir = A ? `<button type="button" class="table-cas-lien zone-revenir" data-action="revenirAuModeleEnonce" data-param="${esc(cible)}" data-param2="${ctx.index}" data-param3="${esc(c.cle)}">${esc(A.modele)}</button>` : '';
    return `
                    <div class="groupe-form">
                        <span class="table-cas-zone-tete"><span class="table-cas-zone-nom">${esc(nom)}</span>${publicZone}${revenir}</span>
                        <textarea class="controle-form" rows="2"
                                  data-on-change="${handlerTexte}" ${datasCommunes} data-enonce-cle="${esc(c.cle)}" data-nom-zone="${esc(nom)}"
                                  aria-label="${esc(nom)}" title="${esc(aide)}">${esc(e.enonces[c.cle])}</textarea>
                        <small class="table-cas-petit">${esc(aide)}</small>
                    </div>`;
}

/**
 * « Revenir au modèle » (lot 3a) — la zone reprend le texte du modèle de CE critère : rien n'est écrit pour
 * elle (`appliquerAuCritere` n'écrit que ce qui diffère du défaut), le critère relit le défaut à chaque rendu.
 */
async function revenirAuModeleEnonce(cible, index, cleEnonce) {
    const ecrit = await _modifierCritereCible(cible, index, (c) => {
        if (c.type !== 'algorithmique') return false;
        const e = window.enoncesAlgo.normaliser(c);
        window.enoncesAlgo.appliquerAuCritere(c, e.modeleId,
            _enoncesEditesDepuis(c, cleEnonce, window.enoncesAlgo.defautEnonce(c, cleEnonce)));
    });
    if (ecrit) await _redessinerCible(cible);
}

/**
 * LA PALETTE — le critère algorithmique, étape 2b (22 oct. 2026, consigne du jour de 20 h 51).
 * UNE par critère, sur le côté de son gabarit, collante, comme celle de la dissection ; au-dessus
 * quand la largeur manque (`styles.css`, `.gabarit-algo-atelier`). Elle sert TOUTES les zones du
 * critère : les quatre énoncés et les deux zones de chaque palier. Les blocs, leurs noms en mots et
 * leurs deux groupes viennent de `paletteAlgo.blocs` ; les noms de l'enseignant·e sont ÉCHAPPÉS.
 *
 * Rendue SANS CIBLE : la cible est la zone où est le curseur, sinon la dernière visitée depuis le
 * rendu (`ciblerPaletteAlgo`, au `focusin`) — un rendu n'en a visité aucune. D'ici là, chaque
 * bloc est inactif (`aria-disabled`, il ne pose rien) et une ligne invite à placer le curseur.
 * Le geste : `insererRepereEnonce`, sur le même `data-action` qu'avant.
 *
 * ↻ Retouches de la relecture (22 oct., 21 h 51) — l'aide de chaque bloc est aussi son `title` :
 * c'est elle qu'on lit quand le bloc se réduit à son nom (palette compacte, bloc inactif). Sous le
 * seuil, la palette est rendue en tête du gabarit, puis va au-dessus de sa cible (`placerPaletteAlgo`).
 */
function rendrePaletteAlgo(critere, ctx) {
    if (typeof window.paletteAlgo === 'undefined') return '';
    const esc = (t) => (typeof echapperHtml === 'function' ? echapperHtml(String(t == null ? '' : t)) : '');
    const T = window.paletteAlgo.TEXTES;
    const blocs = window.paletteAlgo.blocs(critere);
    const groupes = ['posee', 'remplie'].map((famille) => {
        const lesBlocs = blocs.filter((b) => b.famille === famille);
        if (!lesBlocs.length) return '';
        return `
                    <div class="palette-algo-groupe" role="group" aria-label="${esc(T.groupes[famille])}">
                        <span class="palette-algo-groupe-nom">${esc(T.groupes[famille])}</span>${lesBlocs.map((b) => `
                        <button type="button" class="palette-algo-bloc palette-algo-bloc--${esc(b.famille)}"
                                data-action="insererRepereEnonce" data-jeton="${esc(b.jeton)}" aria-disabled="true"
                                title="${esc(b.aide + (b.precision ? ' ' + b.precision : ''))}">
                            <span class="palette-algo-bloc-nom">${esc(b.nom)}</span>
                            <span class="palette-algo-bloc-valeur" aria-hidden="true"></span>
                            <span class="palette-algo-bloc-aide">${esc(b.aide)}</span>${b.precision ? `
                            <span class="palette-algo-bloc-precision">${esc(b.precision)}</span>` : ''}
                            <span class="palette-algo-bloc-inactif">${esc(T.inactif)}</span>
                        </button>`).join('')}
                    </div>`;
    }).join('');
    // #1150, lot 4 (maquette du 24 oct.) : l'en-tête dit à quoi servent les blocs et les deux gestes ; sans
    // cible, l'astuce (montrée par la palette compacte, qui cache alors ses blocs).
    return `
                <aside class="palette-algo" data-palette-algo="${esc(ctx.index)}" aria-label="${esc(T.titre)}">
                    <header class="palette-algo-tete">
                        <h3 class="palette-algo-titre"><span class="palette-algo-crayon" aria-hidden="true">✎</span> ${esc(T.titre)}</h3>
                        <p class="palette-algo-but">${esc(T.but)}</p>
                        <ol class="palette-algo-gestes">${T.gestes.map((g, n) => `<li><span class="palette-algo-geste-n" aria-hidden="true">${n + 1}</span><span>${esc(g)}</span></li>`).join('')}</ol>
                        <p class="palette-algo-cible" aria-live="polite">${esc(T.invitation)}</p>
                    </header>
                    <p class="palette-algo-astuce">${esc(T.astuce)}</p>
                    <p class="palette-algo-legende">${esc(T.legende)}</p>${groupes}
                </aside>`;
}

function rendreBlocEnoncesAlgo(critere, ctx) {
    if (!critere || critere.type !== 'algorithmique') return '';
    if (typeof window.enoncesAlgo === 'undefined') return '';

    const esc = (t) => (typeof echapperHtml === 'function' ? echapperHtml(String(t == null ? '' : t)) : '');
    const e = window.enoncesAlgo.normaliser(critere);
    const modeles = window.enoncesAlgo.listerModeles();
    // ↻ §8 (5 sept. 2026, décision de Grégoire : « non pas doublonner, mais fondre les deux en un
    // seul endroit d'écriture ») : le DÉCOMPTE a UN endroit. ↻ La carte « Bilan » (1.120) : « Aucune
    // annotation » ne s'affiche qu'à l'enseignant·e — elle se compose avec les codes
    // (`rendreZoneAucuneAnnotation`), pas ici. Mêmes clés, mêmes handlers : rien ne change dans les données.
    // ↻ #1150, lot 4 (24 oct. 2026) : l'étape « Ce que l'élève lit » de l'atelier porte le décompte ET le bilan
    // — le menu du modèle, puis les trois textes que l'élève lit. Les paliers, leur étape à eux.
    const cles = window.enoncesAlgo.listerCles().filter((c) => c.cle !== 'aucune');

    const estTemp = ctx.mode === 'temp';
    const handlerModele = estTemp ? 'modifierModeleEnoncesTempHandler' : 'modifierModeleEnoncesGrilleHandler';
    const datasCommunes = estTemp
        ? `data-critere-index="${ctx.index}"`
        : `data-grille-id="${esc(ctx.grilleId)}" data-critere-index="${ctx.index}"`;

    const options = modeles.map(m =>
        `<option value="${esc(m.id)}"${m.id === e.modeleId ? ' selected' : ''}>${esc(m.nom)}</option>`
    ).join('');
    const modeleCourant = modeles.find(m => m.id === e.modeleId);

    // Chaque énoncé : étiquette, zone, aide — `rendreChampEnonceAlgo`
    // (le texte troué, étape 1 ; factorisé au §8 du 5 sept. pour la carte
    // « Ce que l'élève lit », qui rend le décompte par le même helper).
    const champs = cles.map((c) => rendreChampEnonceAlgo(c, e, ctx, critere)).join('');

    // Lot 4 (4 sept. 2026) : « Modèle d'OBSERVATION », décision de Grégoire (17 h 50,
    // consigne h) — la rétroaction, c'est la cartouche, sur le travail ; « commentaire »
    // n'entre pas. ↻ La carte « Bilan » (5 sept., point 4) : le menu dit les DEUX choses
    // qu'il fait — le texte de départ des phrases du bilan (ici) ET du décompte (carte
    // « Ce que l'élève lit ») — et une ligne d'aide le dit sous lui, avant ce que le
    // modèle choisi dit de lui-même. La clé sous le menu ne porte aucun de ces mots :
    // rien qui voyage ne change. Sans cadre : la carte « Bilan » le porte.
    return `
            <div>
                <div class="groupe-form">
                    <label style="font-size: var(--taille-controle); color: var(--gris-moyen);">${esc(window.atelierAlgo ? window.atelierAlgo.TEXTES.modelePhrases : 'Modèle des phrases')}</label>
                    <select class="controle-form"
                            data-on-change="${handlerModele}" ${datasCommunes}>
                        ${options}
                    </select>
                    <small class="modele-phrases-aide">Fournit le texte de départ du décompte et des deux phrases du bilan.</small>
                    <small style="font-size: var(--taille-petit); color: var(--gris-clair); display: block; margin-top: 4px;">${esc(modeleCourant ? modeleCourant.description : '')}</small>
                </div>
                <div style="margin-top: 10px;">
                    ${champs}
                </div>
                <small style="font-size: var(--taille-petit); color: var(--gris-clair); display: block; margin-top: 4px;">
                    Un bloc que la phrase n'a pas à remplir disparaît proprement.
                    Une zone laissée VIDE fait taire l'énoncé.
                </small>${e.herite && critere.modeleEnonces ? `
                <small style="font-size: var(--taille-petit); color: var(--orange-accent); display: block; margin-top: 4px;">
                    Le modèle « ${esc(critere.modeleEnonces)} » enregistré dans cette grille est inconnu de cette version. Un modèle par défaut est appliqué en attendant.
                </small>` : ''}
            </div>`;
}

/**
 * Codes par grille, lot 3 (3 septembre 2026) — le GESTE d'activation.
 *
 * Décision de Grégoire : les codes d'annotation d'une grille SONT les
 * sous-critères de son critère algorithmique, et ça s'active par un geste,
 * partout. Sans lui, rien ne change : la palette montre les dix codes de
 * l'écran Annoter › palette, comme avant. Les mots de la case sont les siens
 * (« Utiliser ces sous-critères comme codes d'annotation »).
 *
 * ⚠ ABSENT = REPLI. Le handler n'écrit jamais `false` : décocher RETIRE le
 * champ. Une grille d'avant ce lot et une grille décochée sont la même chose.
 */
/**
 * #1132 (22 oct. 2026) — OÙ VONT LES CODES quand la grille a plusieurs critères algorithmiques : au
 * PREMIER seulement (`enoncesAlgo.critereAlgorithmique`). Rend `{ ailleurs, seul }` : `ailleurs`, la phrase
 * d'un critère qui n'est pas le premier (sa case ne ferait rien, et la note qui l'accompagne serait
 * fausse : elle la remplace) ; `seul`, la phrase ajoutée au premier. Deux chaînes vides sinon.
 */
function destinationDesCodes(critere, criteres) {
    const algos = (window.enoncesAlgo && typeof window.enoncesAlgo.criteresAlgorithmiques === 'function')
        ? window.enoncesAlgo.criteresAlgorithmiques({ criteres: criteres }) : [];
    if (algos.length < 2) return { ailleurs: '', seul: '' };
    if (algos[0] !== critere) {
        const nomPremier = (algos[0].nom || '').trim() || 'sans nom';
        return { ailleurs: 'Les codes posés dans Annoter ne vont pas à ce critère : ils vont tous au premier critère algorithmique de la grille, « '
            + nomPremier + ' ». Pour celui-ci, le nombre se tape à la correction.', seul: '' };
    }
    return { ailleurs: '', seul: ' Il est le seul à les recevoir : cette grille a ' + algos.length
        + ' critères algorithmiques, et les codes posés vont tous au premier.' };
}

function rendreActivationCodes(critere, ctx) {
    if (typeof window.codesAnnotation === 'undefined') return '';
    const esc = (t) => (typeof echapperHtml === 'function' ? echapperHtml(String(t == null ? '' : t)) : '');
    const destination = destinationDesCodes(critere, ctx.criteres);
    if (destination.ailleurs) {
        return `
                        <div class="sous-criteres-codes">
                            <small class="sous-criteres-codes-note">${esc(destination.ailleurs)}</small>
                        </div>`;
    }
    const seulAlesRecevoir = destination.seul;
    const actif = window.codesAnnotation.donneSesCodes(critere);
    const apercu = window.codesAnnotation.apercuCodes(critere);
    const n = apercu.length;
    const sansPoids = (critere.sousCriteres || []).length - n;
    const note = actif
        ? `Sur toute production évaluée avec cette grille, la palette des codes montre ${n === 1 ? 'ce sous-critère' : 'ces ' + n + ' sous-critères'} : le numéro est le code, avec le nom, la couleur et l'observation d'ici.`
        : `Ce critère utilise encore les dix codes de la palette générale ; tu les configures dans Annoter, sous l’engrenage de la palette.`;   // lot 3a (ébauche du 26 oct.)
    const precision = sansPoids > 0
        ? ` Un sous-critère de pondération 0 n'est pas un code posable (${sansPoids === 1 ? 'un ici' : sansPoids + ' ici'}).`
        : '';
    // 21 oct. 2026 — un critère MARQUÉ (né depuis l'étape 0) n'a pas de repli à choisir : ses codes sont ses
    // sous-critères. Pas de case ; la note d'une case cochée, dès qu'il en a un qui se pose.
    if (critere[window.codesAnnotation.MARQUE] === true) {
        return n === 0 ? '' : `
                        <div class="sous-criteres-codes sous-criteres-codes--actif">
                            <small class="sous-criteres-codes-note">${esc(note)}${esc(precision)}${esc(seulAlesRecevoir)}</small>
                        </div>`;
    }
    return `
                        <div class="sous-criteres-codes${actif ? ' sous-criteres-codes--actif' : ''}">
                            <label class="sous-criteres-codes-choix">
                                <input type="checkbox"
                                       data-on-change="modifierCodesDepuisSousCriteresHandler" data-grille-id="${esc(ctx.grilleId)}" data-critere-index="${ctx.index}"
                                       ${actif ? 'checked' : ''}${(n === 0 && !actif) ? ' disabled' : ''}>
                                Utiliser ces sous-critères comme codes d'annotation
                            </label>
                            <small class="sous-criteres-codes-note">${esc(note)}${esc(precision)}${esc(seulAlesRecevoir)}</small>
                            <small class="sous-criteres-codes-palette">Sans cette case, la production utilise la palette générale (Annoter › palette). Cochée, ce sont ces sous-critères qui deviennent les codes de la production.</small>
                        </div>`;
}

/**
 * Consigne du 3 sept. 2026 (16 h) — UNE SEULE FAÇON DE CHOISIR UNE COULEUR. Le
 * champ Couleur d'un sous-critère prend le sélecteur de la palette d'annotation
 * (`travauxOutils.renderPickerCouleur`, #287) : les douze pastilles prédéfinies,
 * plus « Personnalisé… » qui ouvre le sélecteur du système. Une définition, des
 * appels — celui-ci rejoint ceux d'`echelles.js`. Le sélecteur pose l'input caché
 * qui porte `data-on-change` : choisir une pastille passe par le même handler que
 * les autres champs du sous-critère. Une couleur déjà enregistrée hors des douze
 * s'affiche telle quelle : on change le CHOIX, pas ce qui est enregistré.
 */
function rendreCouleurSousCritere(critere, sc, ctx) {
    const couleur = couleurDeSousCritere(critere, sc);
    if (typeof window.travauxOutils === 'undefined' || typeof window.travauxOutils.renderPickerCouleur !== 'function') {
        return `<span class="travaux-retro-couleur" style="background:${echapperHtml(couleur)}" title="Palette d'annotation absente : couleur non modifiable ici"></span>`;
    }
    return window.travauxOutils.renderPickerCouleur(couleur, {
        dataAttrs: {
            'on-change': 'modifierSousCritereHandler',
            'grille-id': ctx.grilleId,
            'critere-index': ctx.index,
            'sc-index': ctx.scIndex,
            'champ': 'couleur'
        }
    });
}

/** La couleur qu'un sous-critère aurait comme code — la sienne, sinon celle des dix par position ; gris s'il ne se pose pas. */
function couleurDeSousCritere(critere, sc) {
    if (typeof window.codesAnnotation === 'undefined' || !sc) return '#888888';
    const code = (sc.code === undefined || sc.code === null) ? '' : String(sc.code).trim();
    const entree = window.codesAnnotation.apercuCodes(critere).find(c => c.code === code);
    return entree ? entree.couleur : '#888888';
}

async function modifierCodesDepuisSousCriteresHandler(el) {
    // #1131 (21 oct. 2026) : `data-grille-id` vaut `temp` en création (`_modifierCritereCible`).
    var cible = el.dataset.grilleId;
    var index = parseInt(el.dataset.critereIndex);
    var actif = !!el.checked;
    var ecrit = await _modifierCritereCible(cible, index, function(critere) {
        if (actif) critere.codesDepuisSousCriteres = true;
        else delete critere.codesDepuisSousCriteres;
    });
    if (ecrit) await _redessinerCible(cible);
}

/**
 * LA TABLE DES PALIERS — l'étape « Cas d'interprétation » de l'atelier, lot 3a de la table de cas
 * (26 oct. 2026, consigne `CONSIGNE-LOT-2026-10-26-critere-algorithmique-table-de-cas-3a.md` ; ébauche validée,
 * `EBAUCHE-2026-10-26-table-de-cas.html`). Elle reprend TOUT ce que faisait la carte des paliers (#668, lots
 * B et 2b) : les cinq réglages de la limite, le seuil de chaque palier, son nom court, son verdict, sa
 * recommandation, son signalement, ajouter et retirer un palier, les collections — disposé en table : une
 * rangée par palier, trois colonnes (Quand · Nom court · L'étudiant·e lit) qui s'empilent quand la place
 * manque (`styles.css`, `.table-cas`).
 *   · « Fixer une limite » / « Retirer la limite » remplacent le menu « Modèle de projection »
 *     (`projectionAlgo.fixerLimite` / `retirerLimite`) ; retirer GARDE ce qui est écrit.
 *   · Les collections se reprennent par l'en-tête (« Reprendre une de tes collections… ») : même geste
 *     (copie, aucun lien).
 *   · Le seuil se règle en POURCENTAGE de la limite ; il s'enregistre comme avant (`ratioMax`).
 *   · La copie fictive (l'atelier) marque la rangée qu'elle atteint et règle la simulation sur un palier
 *     (« Voir ce que l'étudiant·e lirait à ce palier ») : `atelierAlgo`, après chaque rendu.
 * Les mots : `atelierAlgo.TEXTES.cas`. Zéro handler inline, `esc()` sur tout ce que l'enseignant·e écrit ;
 * les zones restent les `<textarea>` d'hier (mêmes `data-palier-index`, `data-champ`, mêmes handlers).
 */
function rendreBlocProjectionAlgo(critere, ctx) {
    if (!critere || critere.type !== 'algorithmique') return '';
    if (typeof window.projectionAlgo === 'undefined' || typeof window.atelierAlgo === 'undefined') return '';

    const esc = (t) => (typeof echapperHtml === 'function' ? echapperHtml(String(t == null ? '' : t)) : '');
    const nb = (v) => (v === undefined || v === null || v === '') ? '' : esc(v);
    const fmt = (v) => (typeof window.formaterNombre === 'function' ? window.formaterNombre(v) : String(v));
    const P = window.projectionAlgo, E = window.enoncesAlgo;
    const T = window.atelierAlgo.TEXTES.cas;
    const p = P.normaliser(critere);
    const N = E.noms(critere);
    const fixee = !!p.modele.projette;

    const estTemp = ctx.mode === 'temp';
    const cible = estTemp ? 'temp' : ctx.grilleId;
    const hParam = estTemp ? 'modifierParamProjectionTempHandler' : 'modifierParamProjectionGrilleHandler';
    const hPalier = estTemp ? 'modifierPalierProjectionTempHandler' : 'modifierPalierProjectionGrilleHandler';
    const datas = estTemp
        ? `data-critere-index="${ctx.index}"`
        : `data-grille-id="${esc(ctx.grilleId)}" data-critere-index="${ctx.index}"`;
    const actionAjout = estTemp ? 'ajouterPalierProjectionTemp' : 'ajouterPalierProjectionGrille';
    const actionRetrait = estTemp ? 'supprimerPalierProjectionTemp' : 'supprimerPalierProjectionGrille';
    const paramsAction = estTemp ? `data-param="${ctx.index}"` : `data-param="${esc(ctx.grilleId)}" data-param2="${ctx.index}"`;
    const paramsCible = `data-param="${esc(cible)}" data-param2="${ctx.index}"`;
    const ident = (x) => `cas-${esc(cible)}-${ctx.index}-${x}`;

    // Lot B (5 sept. 2026) — LES COLLECTIONS DU TRIMESTRE (`collectionsProjection`). Choisir COPIE (décision
    // de Grégoire, 4 sept.) : le critère ne garde aucun lien. ↻ Lot 3a : on les reprend par l'en-tête, la liste
    // et sa corbeille viennent en fin de table, avec « Enregistrer ces paliers sous un nom… ».
    const collections = (typeof window.collectionsProjection !== 'undefined') ? window.collectionsProjection.lister() : [];
    const menuCollections = collections.length ? `
                        <label class="table-cas-selon table-cas-reprendre">
                            <span class="u-lecteur-ecran">${esc(T.reprendreLecteur)}</span>
                            <select class="controle-form" data-on-change="reprendreCollectionProjectionHandler" data-grille-id="${esc(cible)}" data-critere-index="${ctx.index}">
                                <option value="">${esc(T.reprendre)}</option>${collections.map((c) => `
                                <option value="${esc(c.id)}">${esc(c.nom)}</option>`).join('')}
                            </select>
                        </label>` : '';
    const listeCollections = collections.length ? `
                    <div class="collections-section">
                        <h5 class="collections-titre">${esc(T.collections)}</h5>
                        <ul class="collections-liste">${collections.map((c) => `
                            <li class="collection-ligne"><span class="collection-nom">${esc(c.nom)}</span>
                                <button type="button" class="table-cas-lien" data-action="supprimerCollectionProjection" data-param="${esc(c.id)}" data-param2="${esc(cible)}" data-param3="${ctx.index}">${esc(T.supprimerCollection)}</button></li>`).join('')}
                        </ul>
                        <small class="collections-aide">${esc(T.collectionsAide)}</small>
                    </div>` : '';

    const tete = `
                    <div class="table-cas-tete">
                        <h4 class="table-cas-titre" id="${ident('titre')}">${esc(T.titre)}</h4>
                        <span class="table-cas-selon">${esc(T.selon)} <span class="table-cas-repere">${esc(T.repere)}</span></span>${menuCollections}${fixee ? `
                        <button type="button" class="table-cas-lien table-cas-retirer" data-action="retirerLimiteAlgo" ${paramsCible}>${esc(T.retirer)}</button>` : ''}
                    </div>`;

    // Sans limite : rien à régler ; le dire, et le geste qui la fixe. Les collections restent accessibles.
    if (!fixee) {
        return `
                <section class="table-cas" aria-labelledby="${ident('titre')}">${tete}
                    <div class="table-cas-corps">
                        <p class="table-cas-vide">${esc(T.sansLimite)}</p>
                        <button type="button" class="btn btn-secondaire btn-tres-compact table-cas-fixer" data-action="fixerLimiteAlgo" ${paramsCible}>${esc(T.fixer)}</button>${listeCollections}
                    </div>
                </section>${rendreTablesCasAlgo(critere, ctx)}${rendreChoixAppAlgo(critere)}`;
    }

    // Les cinq réglages : les champs du registre, nommés pour CE critère (ses noms, § 3.6).
    const params = {};
    p.modele.parametres.forEach((par) => { params[par.cle] = par; });
    const champ = (cleParam, libelle, exemple, aide) => {
        const par = params[cleParam];
        if (!par) return '';
        const commun = `id="${ident(cleParam)}" data-on-change="${hParam}" ${datas} data-param-cle="${esc(cleParam)}" placeholder="${esc(exemple)}"`;
        const saisie = (par.type === 'texte')
            ? `<input type="text" class="controle-form" value="${esc(p.params[cleParam])}" ${par.max ? `maxlength="${esc(par.max)}"` : ''} ${commun}>`
            : `<input type="number" class="controle-form" inputmode="decimal" value="${nb(p.params[cleParam])}" min="${nb(par.min)}" max="${nb(par.max)}" ${commun}>`;
        return `
                        <div class="groupe-form">
                            <label class="table-cas-etiquette" for="${ident(cleParam)}">${esc(libelle)}</label>
                            ${saisie}${aide ? `
                            <small class="table-cas-petit">${esc(aide)}</small>` : ''}
                        </div>`;
    };
    const complete = P.limiteComplete(critere);
    const seuil = complete ? P.libelleSeuil(critere, N) : '';

    // Un jeton INCONNU de cette version reste dans le texte au rendu — l'étudiant·e le lirait tel quel. La
    // table le DIT sous le palier (carte du 4 sept., §d).
    const ligneInconnus = (pal) => {
        const inconnus = P.jetonsInconnus((pal.texte || '') + ' ' + (pal.texteAide || ''));
        if (!inconnus.length) return '';
        const un = inconnus.length === 1;
        return `
                                <small class="palier-jetons-inconnus">${un ? 'Le badge' : 'Les badges'} ${inconnus.map(j => '« ' + esc(j) + ' »').join(', ')} ${un ? 'est inconnu' : 'sont inconnus'} de cette version de l'application : l'étudiant·e ${un ? 'le lirait tel quel' : 'les lirait tels quels'}.</small>`;
    };
    const aideReco = (aide) => {
        if (/[:—–-]\s*\{service\}/.test(aide || '')) return T.aideReco.apposition;
        if ((aide || '').indexOf('{service}') >= 0) return T.aideReco.service;
        return T.aideReco.toujours;
    };
    const nomZone = (i, champ) => (typeof window.paletteAlgo !== 'undefined')
        ? window.paletteAlgo.nomDeZone({ palierIndex: i, champ: champ }, critere) : '';

    const quand = (pal, i) => {
        if (pal.sansErreur) {
            return `<strong>${esc(T.rienCompte)}</strong><span class="table-cas-petit">0 ${esc(N.erreurs.singulier)}</span>`;
        }
        if (pal.ratioMax === null) {
            const t = p.params.erreursTolerees, l = p.params.motsReference;
            return `<strong>${esc(T.auDela)}</strong>${complete ? `<span class="table-cas-petit">${esc(T.plusDe(
                fmt(t) + ' ' + E.accorder(t, N.erreurs), fmt(l) + ' ' + E.accorder(l, N.mots)))}</span>` : ''}`;
        }
        const k = complete ? P.motsParErreurDuRatio(critere, pal.ratioMax) : null;
        const kArrondi = k === null ? null : Math.round(k * 10) / 10;
        return `<span class="table-cas-borne"><strong>${esc(T.jusqua)}</strong>
                                    <input type="text" inputmode="decimal" class="controle-form table-cas-seuil" id="${ident('seuil-' + i)}"
                                           value="${esc(fmt(P.pourcentDuRatio(pal.ratioMax)))}" aria-label="${esc(T.seuilLecteur)}"
                                           data-on-change="${hPalier}" ${datas} data-palier-index="${i}" data-champ="seuilPourcent">
                                    <span>${esc(T.pctLimite)}</span></span>${kArrondi === null ? '' : `
                                <span class="table-cas-petit">${esc(T.soit(N.erreurs.singulier, fmt(kArrondi), E.accorder(kArrondi, N.mots)))}</span>`}`;
    };

    const rangees = p.paliers.map((pal, i) => {
        const aide = pal.texteAide || '';
        const retirer = estTemp
            ? `data-action="${actionRetrait}" data-param="${ctx.index}" data-param2="${i}"`
            : `data-action="${actionRetrait}" data-param="${esc(ctx.grilleId)}" data-param2="${ctx.index}" data-param3="${i}"`;
        return `
                        <div class="table-cas-rangee" data-palier-rangee="${i}">
                            <div class="table-cas-quand">${quand(pal, i)}</div>
                            <div class="table-cas-nom">
                                <label class="table-cas-nom-etiq" for="${ident('nom-' + i)}">${esc(T.nomCourt)}</label>
                                <input type="text" class="controle-form palier-nom" id="${ident('nom-' + i)}" value="${esc(pal.libelle || pal.cle)}"
                                       aria-label="${esc(T.nomCourtLecteur)}" data-on-change="${hPalier}" ${datas} data-palier-index="${i}" data-champ="libelle">
                            </div>
                            <div class="table-cas-textes">
                                <div class="groupe-form table-cas-zone">
                                    <span class="table-cas-zone-tete"><span class="table-cas-zone-nom">${esc(T.verdict)}</span><span class="table-cas-public">${esc(T.public)}</span></span>
                                    <textarea class="controle-form sous-critere-textarea" rows="2" aria-label="${esc(nomZone(i, 'texte'))}"
                                              data-on-change="${hPalier}" ${datas} data-palier-index="${i}" data-champ="texte" data-nom-zone="${esc(nomZone(i, 'texte'))}">${esc(pal.texte || '')}</textarea>
                                </div>${aide ? '' : `
                                <button type="button" class="table-cas-lien table-cas-ajout-reco" data-action="atelierAlgo.ouvrirRecommandation">${esc(T.ajouterReco)}</button>`}
                                <div class="groupe-form table-cas-zone" data-recommandation${aide ? '' : ' hidden'}>
                                    <span class="table-cas-zone-tete"><span class="table-cas-zone-nom">${esc(T.recommandation)}</span><span class="table-cas-public">${esc(T.public)}</span></span>
                                    <textarea class="controle-form sous-critere-textarea" rows="2" aria-label="${esc(nomZone(i, 'texteAide'))}"
                                              data-on-change="${hPalier}" ${datas} data-palier-index="${i}" data-champ="texteAide" data-nom-zone="${esc(nomZone(i, 'texteAide'))}">${esc(aide)}</textarea>
                                    <small class="table-cas-petit">${esc(aideReco(aide))}</small>
                                </div>${ligneInconnus(pal)}
                                <label class="palier-leve-signalement">
                                    <input type="checkbox" ${pal.leveSignalement ? 'checked' : ''}
                                           data-on-change="${hPalier}" ${datas} data-palier-index="${i}" data-champ="leveSignalement">
                                    <span>${esc(T.signal)} <small>${esc(T.signalPrecision)}</small></span>
                                </label>${pal.leveSignalement ? `
                                <div class="groupe-form palier-niveau-signalement">
                                    <label for="${ident('niveau-signalement-' + i)}">${esc(T.signalNiveau)}</label>
                                    <select id="${ident('niveau-signalement-' + i)}" class="controle-form" data-on-change="${hPalier}" ${datas} data-palier-index="${i}" data-champ="niveauSignalement">
                                        <option value="" ${pal.niveauSignalement ? '' : 'selected'}>${esc(T.signalNiveauAucun)}</option>
                                        <option value="2" ${pal.niveauSignalement === 2 ? 'selected' : ''}>${esc(T.signalNiveau2)}</option>
                                        <option value="3" ${pal.niveauSignalement === 3 ? 'selected' : ''}>${esc(T.signalNiveau3)}</option>
                                    </select>
                                    <small class="table-cas-petit">${esc(T.signalNiveauAide)}</small>
                                </div>` : ''}
                                <div class="table-cas-pied">
                                    <span class="table-cas-ici" data-palier-ici hidden>${esc(T.ici)}</span>
                                    <button type="button" class="table-cas-voir" data-apercu-geste="palier" data-palier="${i}">${esc(T.voir)}</button>
                                    <button type="button" class="table-cas-lien" ${retirer}>${esc(T.retirerPalier)}</button>
                                </div>
                            </div>
                        </div>`;
    }).join('');

    return `
                <section class="table-cas" aria-labelledby="${ident('titre')}">${tete}
                    <div class="table-cas-corps">
                        <p class="table-cas-ou">${esc(T.intro(N))}</p>
                        <div class="table-cas-reglages table-cas-reglages--3">${champ('motsReference', T.longueur(N), T.exemples.longueur)}${champ('erreursTolerees', T.tolerance(N), T.exemples.tolerance)}${champ('nomServiceAide', T.service, T.exemples.service)}
                        </div>
                        <div class="table-cas-reglages table-cas-reglages--2">${champ('libelleSignalement', T.signalement, T.exemples.signalement, T.signalementAide)}${champ('lienServiceAide', T.lien, T.exemples.lien)}
                        </div>
                        <p class="table-cas-petit table-cas-limite">${esc(complete ? T.limite(seuil) : T.incomplete)}</p>
                        <p class="table-cas-petit">${esc(T.independance)}</p>
                        <div class="table-cas-entete" aria-hidden="true">${T.colonnes.map((c) => `<span>${esc(c)}</span>`).join('')}</div>
                        <div class="table-cas-rangees">${rangees}
                        </div>
                        <button type="button" class="table-cas-lien table-cas-ajouter" data-action="${actionAjout}" ${paramsAction}>${esc(T.ajouterPalier)}</button>
                        <div class="table-cas-collections">${rendreSaisieCollectionProjection(critere, ctx)}${listeCollections}
                        </div>
                    </div>
                </section>${rendreTablesCasAlgo(critere, ctx)}${rendreChoixAppAlgo(critere)}`;
}

/**
 * « Ce que l'application choisit sans toi » (lot 3a) — les quatre choix que l'application fait seule, avec
 * leur condition ; « Modifier son texte » ouvre la zone qui l'écrit (`data-vers-zone`, l'atelier), sauf le
 * code le plus fréquent, qui n'a pas de texte. ↻ Lot 3b : sa ligne dit le geste qui lui en donne un (« ajoute
 * une table selon « Le code le plus fréquent » ») — retirée au lot 3a, elle revient avec ce geste.
 */
function rendreChoixAppAlgo(critere) {
    const esc = (t) => (typeof echapperHtml === 'function' ? echapperHtml(String(t == null ? '' : t)) : '');
    const C = window.atelierAlgo.TEXTES.choix;
    const neuf = window.projectionAlgo.estNeuf(critere);
    const item = (titre, texte, zone) => `
                        <div class="choix-app-item"><dt>${esc(titre)}</dt><dd>${esc(texte)}${zone ? ` <button type="button" class="table-cas-lien" data-vers-zone="${esc(zone)}">${esc(C.modifier)}</button>` : ''}</dd></div>`;
    return `
                <div class="choix-app">
                    <h4 class="choix-app-titre">${esc(C.titre)}</h4>
                    <p class="table-cas-petit">${esc(C.intro)}</p>
                    <dl class="choix-app-liste">${item(C.frequent, C.frequentTexte(neuf), '')}${item(C.priorite, C.prioriteTexte, 'enonce:priorite')}${item(C.concentre, C.concentreTexte, 'enonce:concentre')}${item(C.aucune, C.aucuneTexte, 'enonce:aucune')}
                    </dl>
                </div>`;
}

/**
 * LES TABLES DE L'ENSEIGNANT·E — lot 3b de la table de cas (26 oct. 2026, consigne
 * `CONSIGNE-LOT-2026-10-26-critere-algorithmique-table-de-cas-3b.md` ; ébauche validée,
 * `EBAUCHE-2026-10-26-table-de-cas.html`, `tableEnseignant`). Sous la table des paliers, dans leur ordre, puis
 * « + Ajouter une table de cas ». Chacune : « Selon » et son menu (six valeurs, nommées avec les noms du
 * critère ; « La part de la limite » désactivée sans limite fixée), « Retirer cette table », puis ses cas en
 * deux colonnes (Quand · L'étudiant·e lit). Le texte d'un cas est une zone violette comme celles des paliers
 * (`data-table-cas`, `data-cas` : la palette, le composeur, `insererRepereEnonce`). La donnée et ses règles :
 * `tablesCasAlgo` (js/tables-cas-algo.js) ; les mots de la carte : `atelierAlgo.TEXTES.tables`.
 * Les confirmations (retirer une table, changer la valeur d'une table qui porte des textes) vivent en mémoire
 * (`_etatTablesCas`), dans la carte : jamais `confirm()`, rien n'est effacé sans être vu.
 * Zéro handler inline ; tout ce que l'enseignant·e écrit passe par `esc()`.
 */
const _etatTablesCas = {};

function _cleEtatTablesCas(cible, critere, index) {
    return cible + ':' + ((critere && critere.id) || ('critere-' + index));
}

/** L'identifiant d'un champ des tables : le même au rendu et au geste qui y rend le focus. */
function _identTableCas(cible, index, x) {
    return 'tcas-' + cible + '-' + index + '-' + x;
}

function rendreTablesCasAlgo(critere, ctx) {
    if (!critere || critere.type !== 'algorithmique') return '';
    if (typeof window.tablesCasAlgo === 'undefined' || typeof window.atelierAlgo === 'undefined') return '';
    const esc = (t) => (typeof echapperHtml === 'function' ? echapperHtml(String(t == null ? '' : t)) : '');
    const fmt = (v) => (typeof window.formaterNombre === 'function' ? window.formaterNombre(v) : String(v));
    const TC = window.tablesCasAlgo, X = window.atelierAlgo.TEXTES.tables, P = window.projectionAlgo;
    const cible = ctx.mode === 'temp' ? 'temp' : ctx.grilleId;
    const ident = (x) => esc(_identTableCas(cible, ctx.index, x));
    const geste = `data-cible="${esc(cible)}" data-critere-index="${ctx.index}"`;
    const zone = ctx.mode === 'temp' ? `data-critere-index="${ctx.index}"` : `data-grille-id="${esc(ctx.grilleId)}" data-critere-index="${ctx.index}"`;
    const limite = P.limiteFixee(critere);
    const etat = _etatTablesCas[_cleEtatTablesCas(cible, critere, ctx.index)] || {};
    const tables = TC.lire(critere);
    const cap = (t) => t ? t.charAt(0).toUpperCase() + t.slice(1) : t;

    const quand = (t, r, tid) => {
        const u = TC.unite(t.selon, critere).trim();
        if (r.genre === 'max') {
            return `<span class="table-cas-borne"><strong>${esc(X.jusqua)}</strong>
                                    <input type="text" inputmode="decimal" class="controle-form table-cas-seuil" id="${ident(t.id + '-borne-' + r.cle)}"
                                           value="${esc(fmt(r.borne))}" aria-label="${esc(X.borneLecteur)}"
                                           data-on-change="modifierBorneTableCasHandler" ${geste} data-table="${tid}" data-cas="${esc(r.cle)}">${u ? `
                                    <span>${esc(u)}</span>` : ''}</span>
                                <button type="button" class="table-cas-lien" data-action="retirerCasTableAlgo" ${geste} data-table="${tid}" data-cas="${esc(r.cle)}">${esc(X.retirerCas)}</button>`;
        }
        if (r.genre === 'code') return `<strong>${esc(X.code(r.code))}</strong><span class="table-cas-petit">${esc(r.nom)}</span>`;
        if (r.genre === 'aucun') return `<strong>${esc(X.aucunCode)}</strong>`;
        if (r.genre === 'vide') return `<strong>${esc(X.sansValeur)}</strong><span class="table-cas-petit">${esc(TC.TEXTES.raisons[t.selon] || '')}</span>`;
        return `<strong>${esc(cap(TC.libelleCas(t, r.index, critere)))}</strong>`;
    };

    const confirmation = (t, tid) => {
        if (etat.retirer === t.id) {
            return `
                        <div class="table-cas-confirmer" role="group" aria-label="${esc(X.confirmerRetrait)}">
                            <p>${esc(X.confirmerRetrait)}</p>
                            <button type="button" class="btn btn-danger btn-tres-compact" id="${ident(t.id + '-confirmer')}" data-action="confirmerTableCasAlgo" ${geste} data-table="${tid}">${esc(X.retirerConfirme)}</button>
                            <button type="button" class="btn btn-secondaire btn-tres-compact" data-action="annulerTableCasAlgo" ${geste}>${esc(X.annuler)}</button>
                        </div>`;
        }
        if (etat.selon && etat.selon.table === t.id) {
            return `
                        <div class="table-cas-confirmer" role="group" aria-label="${esc(X.confirmerSelon(TC.libelleSelon(etat.selon.valeur, critere)))}">
                            <p>${esc(X.confirmerSelon(TC.libelleSelon(etat.selon.valeur, critere)))}</p>
                            <button type="button" class="btn btn-danger btn-tres-compact" id="${ident(t.id + '-confirmer')}" data-action="confirmerTableCasAlgo" ${geste} data-table="${tid}">${esc(X.changerConfirme)}</button>
                            <button type="button" class="btn btn-secondaire btn-tres-compact" data-action="annulerTableCasAlgo" ${geste}>${esc(X.annuler)}</button>
                        </div>`;
        }
        return '';
    };

    const cartes = tables.map((t) => {
        const tid = esc(t.id);
        // Étape 4c : après les six valeurs, les calculs pour les phrases du critère (« Ton calcul « X » »).
        const options = TC.selonsDuCritere(critere).map((s) => {
            const off = s === 'part' && !limite;
            return `
                                <option value="${esc(s)}"${s === t.selon ? ' selected' : ''}${off ? ' disabled' : ''}>${esc(TC.libelleSelon(s, critere) + (off ? X.aucuneLimite : ''))}</option>`;
        }).join('');
        const rangees = TC.rangees(t, critere).map((r) => {
            const nomZone = TC.nomDeZone(critere, t.id, r.cle);
            return `
                        <div class="table-cas-rangee" data-cas-rangee="${tid}:${esc(r.cle)}">
                            <div class="table-cas-quand">${quand(t, r, tid)}</div>
                            <div class="table-cas-textes">
                                <div class="groupe-form table-cas-zone">
                                    <span class="table-cas-zone-tete"><span class="table-cas-zone-nom">${esc(X.texteCas)}</span><span class="table-cas-public">${esc(X.public)}</span></span>
                                    <textarea class="controle-form sous-critere-textarea" rows="2" id="${ident(t.id + '-texte-' + r.cle)}" aria-label="${esc(nomZone)}" placeholder="${esc(X.vide)}"
                                              data-on-change="modifierTexteTableCasHandler" ${zone} data-table-cas="${tid}" data-cas="${esc(r.cle)}" data-nom-zone="${esc(nomZone)}">${esc(r.texte)}</textarea>
                                </div>
                                <div class="table-cas-pied">
                                    <span class="table-cas-ici" data-cas-ici hidden>${esc(X.ici)}</span>
                                    <button type="button" class="table-cas-voir" data-apercu-geste="cas" data-table="${tid}" data-cas="${esc(r.cle)}">${esc(X.voir)}</button>
                                </div>
                            </div>
                        </div>`;
        }).join('');
        const pied = t.selon === 'code'
            ? `<p class="table-cas-petit">${esc(P.estNeuf(critere) ? X.egaliteNeuf : X.egaliteExistant)}</p>`
            : (t.cas.length < TC.MAX_CAS ? `<button type="button" class="table-cas-lien table-cas-ajouter" data-action="ajouterCasTableAlgo" ${geste} data-table="${tid}">${esc(X.ajouterCas)}</button>` : '');
        return `
                <section class="table-cas table-cas--enseignant" aria-labelledby="${ident(t.id + '-titre')}" data-table-cas-carte="${tid}">
                    <div class="table-cas-tete">
                        <h4 class="table-cas-titre" id="${ident(t.id + '-titre')}">${esc(X.titre)}</h4>
                        <label class="table-cas-selon">${esc(X.selon)}
                            <select class="controle-form" id="${ident(t.id + '-selon')}" data-on-change="changerSelonTableCasHandler" ${geste} data-table="${tid}">${options}
                            </select>
                        </label>
                        <button type="button" class="table-cas-lien table-cas-retirer" data-action="retirerTableCasAlgo" ${geste} data-table="${tid}">${esc(X.retirer)}</button>
                    </div>
                    <div class="table-cas-corps">${confirmation(t, tid)}
                        <p class="table-cas-ou">${esc(X.intro)}</p>
                        <div class="table-cas-entete" aria-hidden="true">${X.colonnes.map((c) => `<span>${esc(c)}</span>`).join('')}</div>
                        <div class="table-cas-rangees">${rangees}
                        </div>
                        ${pied}
                    </div>
                </section>`;
    }).join('');
    const ajouter = tables.length < TC.MAX_TABLES
        ? `
                <button type="button" class="btn btn-secondaire btn-tres-compact table-cas-ajouter-table" data-action="ajouterTableCasAlgo" ${geste}>${esc(X.ajouterTable)}</button>`
        : '';
    return cartes + ajouter;
}

/** Ce qu'un geste des tables désigne : la cible, le critère, la table, le cas. */
function _gesteTableCas(el) {
    const d = (el && el.dataset) || {};
    return { cible: d.cible || d.grilleId || 'temp', index: parseInt(d.critereIndex, 10), table: d.table || d.tableCas, cas: d.cas };
}

/** Un geste qui écrit sur le critère : `muter(c)` rend `false` pour ne rien écrire. Rend le critère écrit, ou null. */
async function _ecrireTableCas(x, muter) {
    return _modifierCritereCible(x.cible, x.index, (c) => {
        if (!c || c.type !== 'algorithmique') return false;
        return muter(c) === false ? false : undefined;
    });
}

/** Le focus revient au champ nommé, après le redessin. */
function _focusTableCas(x, suffixe) {
    const el = document.getElementById(_identTableCas(x.cible, x.index, suffixe));
    if (!el) return;
    try { el.focus({ preventScroll: false }); } catch (e) { /* le champ est là, sans focus */ }
    if (typeof el.scrollIntoView === 'function') el.scrollIntoView({ block: 'center' });
}

function _oublierEtatTablesCas(x) {
    const c = _critereLuCible(x.cible, x.index);
    delete _etatTablesCas[_cleEtatTablesCas(x.cible, c, x.index)];
}

/** « + Ajouter une table de cas » : selon « Le compte des … », vide ; le focus va à son menu « Selon ». */
async function ajouterTableCasAlgo(el) {
    const x = _gesteTableCas(el);
    let id = null;
    const ecrit = await _ecrireTableCas(x, (c) => { id = window.tablesCasAlgo.ajouterTable(c); return id ? undefined : false; });
    if (!ecrit) return;
    await _redessinerCible(x.cible);
    _focusTableCas(x, id + '-selon');
}

/** « Retirer cette table » : vide, elle part ; avec un texte, la carte demande d'abord (règle du 20 sept.). */
async function retirerTableCasAlgo(el) {
    const x = _gesteTableCas(el);
    const c = _critereLuCible(x.cible, x.index);
    const t = window.tablesCasAlgo.lire(c).filter((y) => y.id === x.table)[0];
    if (!t) return;
    if (window.tablesCasAlgo.aDesTextes(t)) {
        _etatTablesCas[_cleEtatTablesCas(x.cible, c, x.index)] = { retirer: t.id };
        await _redessinerCible(x.cible);
        _focusTableCas(x, t.id + '-confirmer');
        return;
    }
    if (await _ecrireTableCas(x, (k) => window.tablesCasAlgo.retirerTable(k, x.table))) {
        _oublierEtatTablesCas(x);
        await _redessinerCible(x.cible);
    }
}

/** Le menu « Selon » : changer de valeur remplace les cas ; une table qui porte un texte le demande d'abord. */
async function changerSelonTableCasHandler(el) {
    const x = _gesteTableCas(el);
    const valeur = el.value;
    const c = _critereLuCible(x.cible, x.index);
    const t = window.tablesCasAlgo.lire(c).filter((y) => y.id === x.table)[0];
    if (!t || t.selon === valeur) return;
    if (window.tablesCasAlgo.aDesTextes(t)) {
        _etatTablesCas[_cleEtatTablesCas(x.cible, c, x.index)] = { selon: { table: t.id, valeur: valeur } };
        await _redessinerCible(x.cible);
        _focusTableCas(x, t.id + '-confirmer');
        return;
    }
    await _ecrireTableCas(x, (k) => window.tablesCasAlgo.changerSelon(k, x.table, valeur));
    await _redessinerCible(x.cible);
    _focusTableCas(x, x.table + '-selon');
}

/** « Retirer » ou « Changer », dans la carte : le geste demandé s'accomplit. */
async function confirmerTableCasAlgo(el) {
    const x = _gesteTableCas(el);
    const c = _critereLuCible(x.cible, x.index);
    const e = _etatTablesCas[_cleEtatTablesCas(x.cible, c, x.index)] || {};
    _oublierEtatTablesCas(x);
    if (e.retirer === x.table) await _ecrireTableCas(x, (k) => window.tablesCasAlgo.retirerTable(k, x.table));
    else if (e.selon && e.selon.table === x.table) await _ecrireTableCas(x, (k) => window.tablesCasAlgo.changerSelon(k, x.table, e.selon.valeur));
    await _redessinerCible(x.cible);
    if (e.selon) _focusTableCas(x, x.table + '-selon');
}

async function annulerTableCasAlgo(el) {
    const x = _gesteTableCas(el);
    _oublierEtatTablesCas(x);
    await _redessinerCible(x.cible);
}

/** « + Ajouter un cas » : une borne au-dessus de la dernière ; le focus va à son champ. */
async function ajouterCasTableAlgo(el) {
    const x = _gesteTableCas(el);
    let rang = null;
    const ecrit = await _ecrireTableCas(x, (k) => {
        if (!window.tablesCasAlgo.ajouterCas(k, x.table)) return false;
        const t = window.tablesCasAlgo.lire(k).filter((y) => y.id === x.table)[0];
        rang = String(t.cas.map((cas) => cas.genre).lastIndexOf('max'));
    });
    if (!ecrit) return;
    await _redessinerCible(x.cible);
    _focusTableCas(x, x.table + '-borne-' + rang);
}

async function retirerCasTableAlgo(el) {
    const x = _gesteTableCas(el);
    if (await _ecrireTableCas(x, (k) => window.tablesCasAlgo.retirerCas(k, x.table, x.cas))) await _redessinerCible(x.cible);
}

/** La borne d'un cas : illisible ou sous 0, refusée, le champ le dit ; rien n'est écrit. */
async function modifierBorneTableCasHandler(el) {
    const x = _gesteTableCas(el);
    const ecrit = await _ecrireTableCas(x, (k) => window.tablesCasAlgo.ecrireBorne(k, x.table, x.cas, el.value));
    if (!ecrit) {
        if (typeof marquerChampRefuse === 'function') marquerChampRefuse(el, window.atelierAlgo.TEXTES.tables.borneRefusee);
        return;
    }
    await _redessinerEnGardantLeFocus(x.cible);
}

/** Le texte d'un cas (la frappe, à la sortie de la zone ; un bloc posé passe par `insererRepereEnonce`). */
async function modifierTexteTableCasHandler(el) {
    const x = _gesteTableCas(el);
    const ecrit = await _ecrireTableCas(x, (k) => window.tablesCasAlgo.ecrireTexte(k, x.table, x.cas, el.value));
    if (ecrit) await _redessinerEnGardantLeFocus(x.cible);
}

/**
 * Lot B (5 sept. 2026) — le geste qui ENREGISTRE les réglages d'un critère sous un nom :
 * un bouton, qui ouvre une section INLINE dans la carte (⛔ pas de `prompt()`, pas de
 * modale) — le nom, « Enregistrer », « Annuler », et le message d'un nom déjà pris. L'état
 * ouvert / fermé et le nom tapé vivent en mémoire (`_etatSaisieCollection`, comme les plis),
 * jamais dans la grille, et survivent aux redessins. Rendu seulement sous un modèle qui
 * projette : « Aucune projection » n'a rien à nommer. En édition comme en création.
 */
const _etatSaisieCollection = {};

function rendreSaisieCollectionProjection(critere, ctx) {
    if (typeof window.collectionsProjection === 'undefined') return '';
    const esc = (t) => (typeof echapperHtml === 'function' ? echapperHtml(String(t == null ? '' : t)) : '');
    const cleCritere = critere.id || ('critere-' + ctx.index);
    const cible = ctx.mode === 'temp' ? 'temp' : ctx.grilleId;
    const params = `data-param="${esc(cible)}" data-param2="${ctx.index}"`;
    const etat = _etatSaisieCollection[cleCritere];
    if (!etat) {
        return `
                <button type="button" class="btn btn-secondaire btn-tres-compact collection-bouton-enregistrer"
                        data-action="ouvrirSaisieCollectionProjection" ${params}>Enregistrer ces paliers sous un nom…</button>`;
    }
    return `
                <div class="collection-saisie">
                    <label class="sous-critere-label-petit" for="collection-nom-${esc(cleCritere)}">Nom de la collection</label>
                    <div class="collection-saisie-rangee">
                        <input type="text" id="collection-nom-${esc(cleCritere)}" class="controle-form" maxlength="80"
                               value="${esc(etat.nom || '')}" placeholder="Ex. : EUF" data-collection-nom="${esc(cleCritere)}">
                        <button type="button" class="btn btn-principal btn-tres-compact" data-action="enregistrerCollectionProjection" ${params}>Enregistrer</button>
                        <button type="button" class="btn btn-secondaire btn-tres-compact" data-action="annulerSaisieCollectionProjection" ${params}>Annuler</button>
                    </div>${etat.message ? `
                    <small class="collection-saisie-message">${esc(etat.message)}</small>` : ''}
                </div>`;
}

/*
 * LES DEUX CIBLES D'UN GESTE SUR UN CRITÈRE — en création (`temp`, `window.tempCriteres`), ou une grille
 * enregistrée (son id). Nées pour les collections ; #1120 (21 oct., consigne
 * `CONSIGNE-LOT-2026-10-21-grille-neuve-sous-criteres-bareme.md`) : le barème et les sous-critères d'un
 * critère non algorithmique les prennent aussi. En création, rien ne s'écrit en base avant « Créer la grille »
 * (décision E1) : le critère temporaire change, et part avec la grille.
 */
/** Le critère visé par un geste : en création (`temp`), ou dans une grille enregistrée. */
async function _critereCible(cible, index) {
    if (cible === 'temp') return (window.tempCriteres || [])[index] || null;
    const grille = await obtenirGrilleParId(cible);
    return (grille && grille.criteres && grille.criteres[index]) || null;
}

async function _redessinerCible(cible) {
    if (cible === 'temp') { afficherCriteresTemp(); return; }
    afficherCriteresGrille(await obtenirGrilleParId(cible));
}

/** Le critère tel qu'il est écrit, lu avant l'attente d'une fenêtre (#1007, lot 2b) : le temporaire, ou celui en base. */
function _critereLuCible(cible, index) {
    return cible === 'temp' ? ((window.tempCriteres || [])[index] || null) : _critereEnBase(cible, index);
}

/**
 * Une écriture sur UN critère de la cible. En création, le critère temporaire change en place ; dans une grille
 * enregistrée, l'écriture est sérialisée (#510). `mutateur(c)` rend `false` pour ne rien écrire. Rend le critère
 * écrit, ou `null`.
 */
async function _modifierCritereCible(cible, index, mutateur) {
    if (cible === 'temp') {
        const c = (window.tempCriteres || [])[index];
        return c && mutateur(c) !== false ? c : null;
    }
    let ecrit = null, grille = null;
    await modifierEtAnnoncer(cle('grillesTemplates'), (lues) => {
        const grilles = lues || [];
        const g = grilles.find(x => x.id === cible);
        const c = g && g.criteres && g.criteres[index];
        if (!c || mutateur(c) === false) return undefined;
        g.dateModification = new Date().toISOString();
        grille = g;
        ecrit = c;
        return grilles;
    }, [], { geste: 'Modifier la grille' });
    if (grille && grilleTemplateActuelle && grilleTemplateActuelle.id === cible) grilleTemplateActuelle = grille;
    return ecrit;
}

async function ouvrirSaisieCollectionProjection(cible, index) {
    const critere = await _critereCible(cible, index);
    if (!critere) return;
    _etatSaisieCollection[critere.id || ('critere-' + index)] = { nom: '', message: '' };
    await _redessinerCible(cible);
}

async function annulerSaisieCollectionProjection(cible, index) {
    const critere = await _critereCible(cible, index);
    if (!critere) return;
    delete _etatSaisieCollection[critere.id || ('critere-' + index)];
    await _redessinerCible(cible);
}

async function enregistrerCollectionProjection(cible, index) {
    const critere = await _critereCible(cible, index);
    if (!critere) return;
    const cleCritere = critere.id || ('critere-' + index);
    const input = document.querySelector('input[data-collection-nom="' + cleCritere + '"]');
    const nom = input ? String(input.value || '') : '';
    if (!nom.trim()) {
        marquerChampRefuse(input, 'Donne un nom à la collection.');
        return;
    }
    const r = await window.collectionsProjection.enregistrer(nom, critere);
    if (!r.ok) {
        _etatSaisieCollection[cleCritere] = {
            nom: nom,
            message: r.raison === 'nom_pris' ? 'Une collection porte déjà ce nom.' : 'Ce modèle n\'a pas de paliers à enregistrer.'
        };
        await _redessinerCible(cible);
        return;
    }
    delete _etatSaisieCollection[cleCritere];
    if (typeof notifications !== 'undefined' && notifications.succes) {
        notifications.succes(`Collection « ${r.collection.nom} » enregistrée.`, window.atelierAlgo ? window.atelierAlgo.TEXTES.cas.collectionEnregistree : '');
    }
    await _redessinerCible(cible);
}

async function supprimerCollectionProjection(id, cible, index) {
    const c = window.collectionsProjection.obtenir(id);
    if (!c) { await _redessinerCible(cible); return; }
    // #1007 : le codex proposé s'il n'est pas à jour, avant la question habituelle.
    if (typeof Codex !== 'undefined' && !(await Codex.proposerAvantSuppression('collection'))) return;
    if (!(await uiDialogues.confirmerAction({ message: `Supprimer la collection « ${c.nom} » ? Les grilles qui l'ont copiée ne changent pas.`, texteConfirmer: 'Supprimer', variante: 'danger' }))) return;
    await window.collectionsProjection.supprimer(id);
    await _redessinerCible(cible);
}

function _direCollectionDisparue() {
    // Lot E1 : `notifications.avertissement` n'existe pas (l'API est succes / erreur /
    // warning / info) ; la garde rendait ce message muet. Branché sur la vraie méthode.
    if (typeof notifications !== 'undefined' && notifications.warning) {
        notifications.warning('Cette collection n\'existe plus.', 'Rien n\'a été changé sur le critère.');
    }
}

/* ===============================
   LOT 4 (4 septembre 2026) — LE GABARIT ALGORITHMIQUE SE RANGE
   =============================== */

/**
 * Les PLIS du gabarit vivent ici — pas dans le DOM, pas dans la grille.
 * ↻ #1150, lot 4 (24 oct. 2026) : les cartes du gabarit sont devenues les étapes de l'atelier (une seule
 * ouverte, `js/atelier-algo.js`, qui garde l'étape ouverte en mémoire) ; restent ici les plis
 * « Observation » des sous-critères.
 *
 * Chaque handler de champ redessine le bloc entier (`afficherCriteresTemp`,
 * `afficherCriteresGrille`) : un pli qui ne vivrait que dans le DOM se refermerait
 * sous les doigts à la première frappe (cadrage « accordéons » du 3 sept., obstacle 2).
 * Avant chaque redessin, `capturerPlisGabaritAlgo` relève l'état des cartes en
 * place ; le rendu le relit par `pliGabaritAlgoFerme`.
 *
 * ⛔ Rien de ceci n'entre dans les données de la grille : un pli d'écran n'est pas
 * une propriété de la grille, il ne voyage ni à l'export ni au partage — il meurt
 * avec la page, et c'est voulu. Les cartes ne portent pas d'`id` non plus :
 * `toggleAccordeonV2` persisterait alors leur état dans `etatsAccordeonsV2`.
 *
 * Clé : `<id du critère>:<section>` ; valeur : `true` = repliée.
 */
const plisGabaritAlgo = {};

function capturerPlisGabaritAlgo(container) {
    if (!container || typeof container.querySelectorAll !== 'function') return;
    const cartes = container.querySelectorAll('.carte.accordeon[data-pli]') || [];
    Array.prototype.forEach.call(cartes, (carte) => {
        const clePli = (carte.dataset && carte.dataset.pli)
            || (typeof carte.getAttribute === 'function' ? carte.getAttribute('data-pli') : '');
        if (!clePli || !carte.classList) return;
        plisGabaritAlgo[clePli] = carte.classList.contains('ferme');
    });
}

function pliGabaritAlgoFerme(clePli, fermeParDefaut) {
    return Object.prototype.hasOwnProperty.call(plisGabaritAlgo, clePli)
        ? plisGabaritAlgo[clePli]
        : fermeParDefaut;
}

/**
 * LES DEUX NOMS — le critère algorithmique, étape 2a (22 oct. 2026, consigne du jour ; décision de
 * Grégoire de 16 h 59 : aucun nom par défaut). En tête du gabarit, avant les sous-critères (qui sont
 * les catégories de ce qu'on compte) : ce que le critère compte et ce à quoi il le rapporte, au
 * singulier et au pluriel. Un critère NEUF (la marque) a ses champs vides, un exemple grisé d'une
 * discipline sans texte, et l'invitation tant qu'une paire manque ; un critère d'avant montre les
 * noms qu'il LIT (« erreur », « mot ») — rien n'est écrit avant un geste sur un champ.
 * Le geste : `modifierNomsCritereAlgoHandler`, qui écrit les QUATRE formes affichées (une paire
 * écrite à moitié se lirait comme absente). En création, la cible `temp` (`_modifierCritereCible`).
 * `esc()` sur tout : ce sont des mots tapés. Textes validés le 22 oct. (TEXTES-2026-10-22-…).
 */
const TEXTES_NOMS_ALGO = {
    // ↻ Lot 3a (ébauche du 26 oct.) : les deux rangées, et les deux exemples — du texte d'aide FIXE, qui ne
    // nomme aucune discipline. « étudiant·e » remplace « élève » dans tout l'atelier.
    erreurs: 'Ce que tu relèves et comptes',
    mots: 'Ce à quoi tu rapportes ce compte',
    exemples: {
        titre: 'Deux exemples',
        colonnes: ['Ce que tu relèves et comptes', 'Ce à quoi tu rapportes ce compte', 'L’étudiant·e lit, par exemple'],
        rangees: [
            ['erreur / erreurs', 'mot / mots', '« Ta production contient 12 erreurs pour 600 mots. »'],
            ['unité manquante / unités manquantes', 'calcul / calculs', '« Ta production contient 3 unités manquantes pour 12 calculs. »']
        ]
    },
    singulier: 'Singulier',
    pluriel: 'Pluriel',
    exemple: {
        erreurs: { singulier: 'Ex. : unité manquante', pluriel: 'Ex. : unités manquantes' },
        mots: { singulier: 'Ex. : calcul', pluriel: 'Ex. : calculs' }
    },
    invitation: 'Nomme ce que tu comptes et ce à quoi tu le rapportes, au singulier et au pluriel : l’étudiant·e lit ces noms dans la phrase du décompte et dans son PDF.',
    aide: 'Ces noms remplacent « erreur » et « mot » dans les champs de l\'évaluation, la phrase du décompte et la ligne du PDF.'
};

function rendreNomsCritereAlgo(critere, ctx) {
    if (!critere || critere.type !== 'algorithmique' || typeof window.enoncesAlgo === 'undefined') return '';
    const E = window.enoncesAlgo;
    const esc = (t) => (typeof echapperHtml === 'function' ? echapperHtml(String(t == null ? '' : t)) : '');
    const grilleId = ctx.mode === 'grille' ? ctx.grilleId : 'temp';
    const saisis = E.nomsSaisis(critere);
    const lus = E.noms(critere);
    const neuf = E.estNeuf(critere);
    const manquants = E.nomsManquants(critere);
    // La valeur d'un champ : la forme écrite ; sans rien d'écrit pour la paire, celle que le critère
    // LIT s'il est d'avant (« erreur »), vide s'il est neuf.
    const valeur = (k, f) => (saisis[k].singulier || saisis[k].pluriel || neuf) ? saisis[k][f] : lus[k][f];
    const champ = (k, f) => `
                            <label class="noms-algo-forme">
                                <span class="sous-critere-label-petit">${esc(TEXTES_NOMS_ALGO[f])}</span>
                                <input type="text" class="controle-form" maxlength="${E.MAX_NOM}"
                                       value="${esc(valeur(k, f))}"
                                       placeholder="${esc(TEXTES_NOMS_ALGO.exemple[k][f])}"
                                       aria-label="${esc(TEXTES_NOMS_ALGO[k] + ', ' + TEXTES_NOMS_ALGO[f].toLowerCase())}"
                                       data-on-change="modifierNomsCritereAlgoHandler" data-grille-id="${esc(grilleId)}" data-critere-index="${ctx.index}"
                                       data-nom-paire="${esc(k)}" data-nom-forme="${esc(f)}">
                            </label>`;
    const rangee = (k) => `
                    <div class="noms-algo-rangee${manquants.includes(k) ? ' noms-algo-rangee--manque' : ''}" data-nom-rangee="${esc(k)}">
                        <span class="noms-algo-libelle">${esc(TEXTES_NOMS_ALGO[k])}</span>
                        <div class="noms-algo-formes">${champ(k, 'singulier')}${champ(k, 'pluriel')}
                        </div>
                    </div>`;
    const X = TEXTES_NOMS_ALGO.exemples;
    const exemples = `
                <div class="noms-algo-exemples">
                    <p class="noms-algo-exemples-titre">${esc(X.titre)}</p>
                    <div class="noms-algo-exemples-defile"><table>
                        <thead><tr>${X.colonnes.map((c) => `<th scope="col">${esc(c)}</th>`).join('')}</tr></thead>
                        <tbody>${X.rangees.map((r) => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td><td class="noms-algo-exemples-phrase">${esc(r[2])}</td></tr>`).join('')}</tbody>
                    </table></div>
                </div>`;
    return `${exemples}
                <div class="noms-algo" data-noms-algo="${esc(grilleId)}:${ctx.index}">
                    ${rangee('erreurs')}
                    ${rangee('mots')}${manquants.length ? `
                    <p class="noms-algo-invitation">${esc(TEXTES_NOMS_ALGO.invitation)}</p>` : ''}
                    <small class="noms-algo-aide">${esc(TEXTES_NOMS_ALGO.aide)}</small>
                </div>`;
}

/**
 * Le geste sur un des quatre champs : les quatre formes AFFICHÉES partent ensemble
 * (`enoncesAlgo.appliquerNoms`) — un critère d'avant écrit alors « erreur / erreurs » à côté du
 * nom changé, ce que la consigne permet (écrire les noms affichés, au geste). Une forme trop
 * longue est refusée : rien n'est écrit, le champ le dit. Puis le gabarit se redessine (les
 * champs de l'évaluation, l'aide de la formule, l'aperçu et l'invitation suivent les noms), et le
 * focus revient au champ des noms où il était.
 */
async function modifierNomsCritereAlgo(cible, critereIndex, saisie) {
    let refuse = null;
    const critere = await _modifierCritereCible(cible, critereIndex, (c) => {
        if (c.type !== 'algorithmique') return false;
        const r = window.enoncesAlgo.appliquerNoms(c, saisie);
        refuse = r.refuse;
        if (refuse) return false;
    });
    return { refuse, critere };
}

function modifierNomsCritereAlgoHandler(el) {
    const bloc = el.closest('[data-noms-algo]');
    if (!bloc) return Promise.resolve();
    const saisie = { erreurs: {}, mots: {} };
    bloc.querySelectorAll('input[data-nom-paire]').forEach((x) => {
        if (saisie[x.dataset.nomPaire]) saisie[x.dataset.nomPaire][x.dataset.nomForme] = x.value;
    });
    const cible = el.dataset.grilleId;
    return modifierNomsCritereAlgo(cible, parseInt(el.dataset.critereIndex), saisie).then(async (r) => {
        marquerChampRefuse(el, r.refuse);
        if (r.refuse || !r.critere) return;
        // Le focus est déjà parti vers le champ suivant (le `change` part au blur) : on le rend après le redessin.
        const actif = document.activeElement;
        const garde = (actif && actif.dataset && actif.dataset.nomPaire)
            ? { index: actif.dataset.critereIndex, paire: actif.dataset.nomPaire, forme: actif.dataset.nomForme } : null;
        await _redessinerCible(cible);
        if (garde) {
            const x = [...document.querySelectorAll('#listeCriteres input[data-nom-paire]')]
                .find((i) => i.dataset.critereIndex === garde.index && i.dataset.nomPaire === garde.paire && i.dataset.nomForme === garde.forme);
            if (x) { x.focus(); const n = x.value.length; try { x.setSelectionRange(n, n); } catch (e) { /* champ sans sélection */ } }
        }
    });
}

/** Le code qu'un sous-critère affiche : le sien, sinon sa position (comme avant ce lot). */
function codeAfficheSousCritere(sc, scIndex) {
    return (sc.code === undefined || sc.code === null || sc.code === '') ? String(scIndex) : String(sc.code);
}

/**
 * Les SOUS-CRITÈRES — en tête du gabarit, tout de suite sous la rangée du critère
 * (décision de Grégoire, 4 sept.) : ils portent la note, on les relit souvent. À
 * plat, pas repliables : la ligne code · nom · pondération est ce que l'enseignant
 * vérifie quand il fait son total.
 * ↻ LOT A (5 sept. 2026, décision de Grégoire du 4, cadrage codes par grille, points 7-8) :
 * UNE SEULE LISTE — le gabarit rendait le même objet deux fois (« Sous-critères »,
 * puis la carte « Codes d'annotation » avec la couleur et le texte, le nom recopié).
 * Une rangée par sous-critère : code · nom · pondération · pastille de couleur ·
 * chevrons · corbeille ; le texte du code — « Observation », UN champ, `sc.retroaction`
 * — sous un pli par rangée, fermé par défaut (règle des cartes : fermé ce qui porte
 * les mots). La case « Utiliser ces sous-critères comme codes d'annotation » en tête
 * de la liste ; couleur et observation n'apparaissent que si elle est cochée. Rien ne
 * change dans les données : mêmes clés, mêmes handlers, même drapeau. Les plis vivent
 * en mémoire (`plisGabaritAlgo`, par `data-pli`), jamais dans la grille.
 * ↻ #1131 (21 oct. 2026) : en création aussi — les gestes prennent la cible `temp` (`_modifierCritereCible`),
 * comme le barème et les sous-critères des autres types ; rien ne s'écrit avant « Créer la grille ».
 * `esc()` sur tout ce qui vient de la grille — le nom d'un sous-critère est saisi.
 */
function rendreSousCriteresAlgo(critere, ctx) {
    const esc = (t) => (typeof echapperHtml === 'function' ? echapperHtml(String(t == null ? '' : t)) : '');
    const grilleId = ctx.mode === 'grille' ? ctx.grilleId : 'temp';
    const index = ctx.index;
    const scs = Array.isArray(critere.sousCriteres) ? critere.sousCriteres : [];
    const datas = (scIndex) => `data-on-change="modifierSousCritereHandler" data-grille-id="${esc(grilleId)}" data-critere-index="${index}" data-sc-index="${scIndex}"`;
    const codesActifs = window.codesAnnotation ? window.codesAnnotation.donneSesCodes(critere) : critere.codesDepuisSousCriteres === true;   // 21 oct. : la marque aussi
    const cleCritere = critere.id || ('critere-' + index);

    const lignes = scs.map((sc, scIndex) => `
                        <div class="sous-critere-item avec-outils">
                            <div class="sous-critere-champs-grid ${codesActifs ? 'sous-critere-champs-grid--note-codes' : 'sous-critere-champs-grid--note'}">
                                <div class="groupe-form">
                                    <label class="sous-critere-label-petit">Code</label>
                                    <input type="text"
                                           class="controle-form sous-critere-input-code"
                                           value="${esc(codeAfficheSousCritere(sc, scIndex))}"
                                           ${datas(scIndex)} data-champ="code">
                                </div>
                                <div class="groupe-form">
                                    <label class="sous-critere-label-petit">Nom</label>
                                    <input type="text"
                                           class="controle-form sous-critere-input-standard"
                                           value="${esc(sc.nom || '')}"
                                           placeholder="Ex: Syntaxe, Ponctuation..."
                                           ${datas(scIndex)} data-champ="nom">
                                </div>
                                <div class="groupe-form">
                                    <label class="sous-critere-label-petit">Pondération</label>
                                    <input type="number"
                                           class="controle-form sous-critere-input-standard"
                                           value="${esc(sc.ponderation !== undefined ? sc.ponderation : 1.0)}"
                                           min="0"
                                           step="0.1"
                                           placeholder="1.0"
                                           ${datas(scIndex)} data-champ="ponderation" data-parse-float
                                           title="Ex: 1.0 pour erreur complète, 0.5 pour demi-point">
                                </div>${codesActifs ? `
                                <div class="groupe-form sous-critere-couleur-groupe">
                                    <label class="sous-critere-label-petit">Couleur</label>
                                    ${rendreCouleurSousCritere(critere, sc, { grilleId: grilleId, index: index, scIndex: scIndex })}
                                </div>` : ''}
                            </div>
                            <div class="bloc-coin-outils">
                                ${reordonnerBloc({
                                    actionHaut: 'deplacerSousCritereHaut', actionBas: 'deplacerSousCritereBas',
                                    param: grilleId, param2: index, param3: scIndex,
                                    premier: scIndex === 0, dernier: scIndex === scs.length - 1, quoi: 'ce sous-critère'
                                })}
                                ${retirerBloc({ action: 'supprimerSousCritere', param: grilleId, param2: index, param3: scIndex, titre: 'Supprimer ce sous-critère' })}
                            </div>${codesActifs ? rendrePliObservationSousCritere(sc, scIndex, { grilleId: grilleId, index: index, cleCritere: cleCritere }) : ''}
                        </div>`).join('');

    const boutonAjouter = (classe) => `
                    <button class="btn btn-ajouter btn-tres-compact ${classe}"
                            data-action="ajouterSousCritere" data-param="${esc(grilleId)}" data-param2="${index}">
                        + Ajouter un sous-critère
                    </button>`;

    return `
                <div class="sous-criteres-conteneur sous-criteres-conteneur--en-tete">
                    <div class="sous-criteres-header">
                        <h4 class="sous-criteres-titre">
                            Sous-critères
                            ${scs.length > 0 ? `<span class="sous-criteres-compteur">(${scs.length})</span>` : ''}
                        </h4>
                        ${scs.length === 0 ? `
                        <button class="btn btn-secondaire btn-tres-compact sous-criteres-btn-defaut"
                                data-action="initialiserSousCriteresParDefaut" data-param="${esc(grilleId)}" data-param2="${index}">
                            Partir de la liste du français écrit (codes 1 à 10)
                        </button>` : ''}
                    </div>
                    ${rendreActivationCodes(critere, { grilleId: grilleId, index: index, criteres: ctx.criteres })}
                    ${scs.length > 0 ? `
                    <div class="sous-criteres-liste-conteneur">
                        ${lignes}
                        ${boutonAjouter('sous-criteres-btn-ajouter-liste')}
                    </div>` : `
                    <p class="sous-criteres-vide-message">
                        Aucun sous-critère pour l'instant : ajoute les tiens, ou pars de la liste du français écrit.
                    </p>
                    ${boutonAjouter('sous-criteres-btn-ajouter-vide')}`}
                    <p class="sous-criteres-info">
                        <span class="icone-inline icone-inline--lightbulb" aria-hidden="true"></span>La pondération dit ce que pèse un code posé : 1 par défaut, 0,5 pour le compter à moitié.
                    </p>
                    ${rendreZoneAucuneAnnotation(critere, ctx)}
                </div>`;
}

/**
 * Lot A (5 sept. 2026) — le texte d'un code, « Observation », sous un PLI par rangée :
 * le composant `.carte.accordeon` de l'application, employé tel quel (bascule
 * `toggleAccordeonV2` par le dispatcher de main.js, état relevé par
 * `capturerPlisGabaritAlgo` avant chaque redessin, relu par `pliGabaritAlgoFerme`),
 * fermé par défaut — ce qui porte les mots. Sans l'habit de carte : `styles.css`,
 * règle scopée `.sous-critere-pli`. UN champ, `sc.retroaction`, le même handler et
 * les mêmes index que le code, le nom et la pondération de sa rangée.
 * ⛔ Le pli ne porte pas d'`id` : rien ne se persiste, il meurt avec la page.
 */
function rendrePliObservationSousCritere(sc, scIndex, ctx) {
    const esc = (t) => (typeof echapperHtml === 'function' ? echapperHtml(String(t == null ? '' : t)) : '');
    const clePli = `${ctx.cleCritere}:sc:${sc.id || ('rang-' + scIndex)}`;
    const ferme = pliGabaritAlgoFerme(clePli, true);
    return `
                            <div class="carte accordeon sous-critere-pli${ferme ? ' ferme' : ''}" data-pli="${esc(clePli)}">
                                <div class="accordeon-header">
                                    <h3 class="sous-critere-pli-titre"><span class="accordeon-chevron">${ferme ? '▶' : '▼'}</span> Observation</h3>
                                </div>
                                <div class="accordeon-contenu">
                                    <div class="groupe-form sous-critere-observation-groupe">
                                        <textarea class="controle-form sous-critere-textarea"
                                                  rows="2"
                                                  placeholder="Ex: La plupart des erreurs concernent la construction syntaxique..."
                                                  aria-label="Observation du code ${esc(codeAfficheSousCritere(sc, scIndex))}"
                                                  data-on-change="modifierSousCritereHandler" data-grille-id="${esc(ctx.grilleId)}" data-critere-index="${ctx.index}" data-sc-index="${scIndex}" data-champ="retroaction">${esc(sc.retroaction || '')}</textarea>
                                    </div>
                                </div>
                            </div>`;
}

/**
 * « Aucune annotation » ne s'affiche qu'à l'enseignant·e, dans le panneau de correction, quand la copie
 * ne porte ni tampon ni erreur (`evaluation-retroaction.js`, clé `aucune`) : elle vit avec les codes
 * (carte « Bilan », 1.120). ↻ #1150, lot 4 (24 oct. 2026) : dans l'étape « Codes » de l'atelier, sous la
 * liste, À PLAT comme dans la maquette — l'étape est déjà le pli. Même helper, même clé `enonces.aucune`,
 * mêmes handlers : rien ne change dans les données.
 */
function rendreZoneAucuneAnnotation(critere, ctx) {
    if (typeof window.enoncesAlgo === 'undefined') return '';
    const cleAucune = window.enoncesAlgo.listerCles().find((c) => c.cle === 'aucune');
    if (!cleAucune) return '';
    return `
                    <div class="sous-criteres-aucune">
                        ${rendreChampEnonceAlgo(cleAucune, window.enoncesAlgo.normaliser(critere), ctx, critere)}
                    </div>`;
}

/**
 * « Apporter mon matériel », lot 3b1 (17 oct. 2026) : ce que l'assistant a écrit dans un critère,
 * EN LECTURE — le texte de chaque niveau (`descripteurs.parNiveau`, nommé par l'échelle
 * `descripteurs.echelleId` du trimestre ; le code seul si elle n'existe plus), puis les
 * sous-critères. Rien pour un critère qui n'en porte pas : son HTML reste celui d'avant.
 * Les sous-critères d'un critère algorithmique ont déjà leur place, éditable (gabarit) : pas ici.
 * Titres de Claude Code (17 oct.) ; « Ce qui est attendu à chaque niveau » gardé tel quel par décision de
 * Grégoire, 18 oct.
 * La dissection, lot 13 (19 oct.) : les réponses se MODIFIENT, à leur place (voir « LES RÉPONSES D'UN
 * CRITÈRE » plus bas) ; les sous-critères restent en lecture. Une réponse au texte vide se montre :
 * c'est celle qu'on vient d'ajouter. `ctx` : { grilleId, index }, ceux des handlers du critère ; #1120 (21 oct.) :
 * `grilleId` vaut `temp` pour une grille en création (`afficherCriteresTemp`), où les mêmes sections se montrent.
 * ↻ 18 nov. 2026 (lot `descripteurs-grille`) : un critère par niveaux montre TOUJOURS sa section « Ce qui est
 * attendu à chaque niveau », une case par niveau, vide par défaut — qu'il soit né de l'assistant, à la main ou
 * d'un import. `ctx.criteres` : les critères de la même grille (l'échelle d'un voisin, règle 2).
 */
function rendreAttenduCritere(critere, ctx) {
    const analytique = !!critere && critere.type === 'analytique';
    // 18 nov. 2026 (lot `descripteurs-grille`) : les descripteurs de niveau se rendent par UN chemin
    // (`rendreDescripteursNiveaux`, plus bas). Sans contexte de handlers, rien à modifier : rien.
    const niveaux = critere && ctx ? rendreDescripteursNiveaux(critere, ctx) : '';
    const bareme = analytique && ctx ? rendreBaremeCritere(critere, ctx) : '';
    // 20 oct. (Grégoire, 13 h 56) : les sous-critères d'un critère non algorithmique se modifient, et leur
    // section se montre même vide, pour créer le premier. Sans contexte de handlers, rien à modifier : rien.
    const sous = critere && critere.type !== 'algorithmique' && ctx ? rendreSousCriteresCritere(critere, ctx) : '';
    if (!bareme && !niveaux && !sous) return '';
    // 21 oct. (Grégoire) : le barème SOUS les sous-critères — critère, ce qu'on observe, ce que ça vaut ; l'ordre du PDF.
    return `
            <div class="grille-attendu">${niveaux}${sous}${bareme}
            </div>`;
}

/*
 * LES DESCRIPTEURS DE NIVEAU D'UN CRITÈRE — 18 nov. 2026, lot `descripteurs-grille` (décision de Grégoire
 * du 18 nov.) : dans la grille elle-même, l'enseignant·e décrit, critère par critère, ce qui est attendu à
 * certains niveaux. Rien n'est fixé ici : chaque niveau de l'échelle a sa case, toutes facultatives.
 *
 * LA FORME, inchangée (celle de l'assistant, lot 3b1, et du partage, `partage-schemas.js`) :
 *   critere.descripteurs = { echelleId, parNiveau: { <code du niveau>: <texte ≤ 5 000> } }
 * Un second lot en tirera une grille d'autoévaluation dans les consignes de l'étudiant·e : il lira les
 * MÊMES champs — les codes de `parNiveau`, nommés par les niveaux de l'échelle `echelleId`.
 *
 * QUELS CRITÈRES : ceux qui se notent par NIVEAUX — holistique et algorithmique (le second rend un niveau
 * de l'échelle par son pourcentage, `niveauDuPourcentage`). Un critère en points (analytique) garde son
 * barème tel quel : seuls les textes qu'il porte déjà, liés à une échelle (assistant d'avant #1125), se
 * montrent et se modifient, comme avant ; aucune case vide, aucun menu.
 *
 * D'OÙ VIENNENT LES NIVEAUX — la grille n'a pas d'échelle à elle. Dans l'ordre :
 *   1. `descripteurs.echelleId` du critère ;
 *   2. sinon, celle d'un autre critère de la même grille (par niveaux) qui en porte une, encore dans le
 *      trimestre : on choisit une fois par grille, les critères suivants la reprennent ;
 *   3. sinon, la première échelle du trimestre (`echellesTemplates`).
 * Ce qui s'affiche est ce qui s'écrit : le premier texte posé, ou le menu changé, inscrit l'échelle
 * montrée dans `descripteurs.echelleId`. Aucune écriture sans geste. Un descripteur écrit ici porte donc
 * TOUJOURS son échelle : il ne peut pas être relu comme un barème (`bareme.estAncien`) si le critère
 * devient analytique.
 *
 * AUCUNE DONNÉE EFFACÉE : une case vidée retire SON texte, jamais les autres ; changer d'échelle ne
 * touche aucun texte. Ceux dont le niveau n'existe pas dans l'échelle montrée restent écrits et se
 * montrent sous « Textes gardés d’une autre échelle », par leur code (le nom vit dans leur échelle),
 * modifiables : revenir à leur échelle les remet à leur place. ⚠ Le partage borne `parNiveau` à
 * 20 clés (`partage-schemas.js`) : il faudrait décrire plus de vingt niveaux distincts, d'échelle en
 * échelle, pour l'atteindre.
 *
 * « POUR VÉRIFIER » — 19 nov. 2026, lot `autoevaluation-consignes` (ébauche validée par Grégoire, 7 h 52 à
 * 8 h 03) : sous les cases de niveaux d'un critère par niveaux, une case facultative, une question que l'élève
 * se pose devant sa copie. Elle vit dans le MÊME objet, déclarée au partage et à l'import :
 *   critere.descripteurs.pourVerifier = <texte ≤ 5 000>
 * Elle ne dépend d'aucune échelle : l'écrire ne pose pas `echelleId` (rien ne s'affiche qu'elle fixerait), et
 * sans `parNiveau` le critère ne peut pas être relu comme un barème. Une case vidée retire sa clé, rien
 * d'autre. Le PDF des consignes l'imprime sous les deux repères (`pageAutoevaluation`, `export-pdf.js`).
 *
 * Textes : proposés par Claude Code le 18 nov. (19 nov. pour « Pour vérifier »), partis tels quels (consigne
 * du lot), corrigeables ici.
 */
const MAX_TEXTE_NIVEAU = 5000;
const TEXTES_DESCRIPTEURS = {
    titre: 'Ce qui est attendu à chaque niveau',
    echelle: 'Niveaux de l’échelle',
    echelleSeule: (nom) => `Niveaux de l’échelle « ${nom} ».`,
    facultatif: 'Facultatif',
    caseAria: (nom) => `Ce qui est attendu au niveau ${nom}`,
    aucuneEchelle: 'Aucune échelle dans ce trimestre : crée-en une dans Conception › Échelles de performance pour décrire ses niveaux.',
    introuvable: 'Échelle introuvable',
    horsTitre: 'Textes gardés d’une autre échelle',
    hors: (nom) => `Leur niveau n’existe pas dans l’échelle « ${nom} ». Ils restent gardés et reprennent leur place si tu reviens à leur échelle ; vide une case pour retirer son texte.`,
    horsIntrouvable: 'L’échelle de ces textes n’est plus dans ce trimestre. Choisis-en une : les textes dont le niveau y existe reprendront leur place.',
    // Le critère en points : la mention d'avant (lot 13, validée G. 19 oct. 19 h 29), inchangée.
    analytique: (nom) => `Les niveaux viennent de ${nom ? `l’échelle « ${nom} »` : 'l’échelle de la grille'} : ici, seul leur texte se modifie.`,
    // « Pour vérifier » (19 nov.) : le nom de la case vient du mandat ; l'aide et l'étiquette, de Claude Code.
    question: 'Pour vérifier',
    questionAide: 'Facultatif : une question que l’élève se pose devant sa production',
    questionAria: 'Pour vérifier : la question que l’élève se pose devant sa production'
};
const REFUS_DESCRIPTEURS = {
    texteLong: 'Un texte de niveau fait 5 000 caractères au plus',
    questionLongue: 'Une question fait 5 000 caractères au plus'
};

const _nomEchelle = (e) => String((e && e.nom) || '').trim() || String((e && e.id) || '');
const _parNiveauDe = (d) => (d && d.parNiveau && typeof d.parNiveau === 'object' && !Array.isArray(d.parNiveau)) ? d.parNiveau : {};
const _codeNiveauValide = (c) => typeof c === 'string' && c !== '' && c !== '__proto__' && c !== 'constructor' && c !== 'prototype';

/** Les niveaux d'une échelle, dans son ordre, un par code (le premier gagne). */
function _niveauxDeLEchelle(echelle) {
    const vus = new Set();
    return ((echelle && Array.isArray(echelle.niveaux)) ? echelle.niveaux : [])
        .filter(n => n && _codeNiveauValide(String(n.code == null ? '' : n.code)) && !vus.has(String(n.code)) && vus.add(String(n.code)));
}

/**
 * L'échelle dont les niveaux s'affichent pour un critère par niveaux (règle 1, 2, 3 ci-dessus). Pure.
 * Rend `{ id, echelle }` : `echelle` vaut `null` quand l'id posé n'est plus dans le trimestre ; `id` vaut
 * `null` quand il n'y a ni id posé, ni échelle dans le trimestre.
 */
function echelleAfficheeDescripteurs(critere, criteres, echelles) {
    const liste = (echelles || []).filter(e => e && e.id);
    const parId = (id) => liste.find(e => e.id === id) || null;
    const posee = critere && critere.descripteurs && critere.descripteurs.echelleId;
    if (posee) return { id: posee, echelle: parId(posee) };
    const voisin = (criteres || []).find(c => c && c !== critere && c.type !== 'analytique'
        && c.descripteurs && c.descripteurs.echelleId && parId(c.descripteurs.echelleId));
    if (voisin) return { id: voisin.descripteurs.echelleId, echelle: parId(voisin.descripteurs.echelleId) };
    return liste.length ? { id: liste[0].id, echelle: liste[0] } : { id: null, echelle: null };
}

/**
 * Le texte d'UN niveau, écrit ou retiré. Pure : rend `{ descripteurs }` (un objet NEUF), `{ inchange: true }`
 * quand rien ne change, ou `{ refuse }` (`null` : rien à dire). Un texte vide retire SA clé, jamais les
 * autres ; l'échelle déjà posée reste, sinon l'échelle montrée (`echelleAffichee`) est inscrite.
 */
function descripteursAvecTexte(descripteurs, echelleAffichee, code, texte) {
    if (!_codeNiveauValide(code)) return { refuse: null };
    const t = String(texte == null ? '' : texte).trim();
    if (t.length > MAX_TEXTE_NIVEAU) return { refuse: REFUS_DESCRIPTEURS.texteLong };
    const d = _descripteursLus(descripteurs);
    const par = Object.assign({}, _parNiveauDe(d));
    if (_texteDeNiveauInchange(par, code, t)) return { inchange: true };
    const echelleId = (d && d.echelleId) || echelleAffichee || null;
    if (!d && !echelleId) return { refuse: null };   // un descripteur neuf naît toujours avec son échelle
    if (t) par[code] = t; else delete par[code];
    return { descripteurs: Object.assign({}, d, echelleId ? { echelleId } : {}, { parNiveau: par }) };
}

const _descripteursLus = (d) => ((d && typeof d === 'object') ? d : null);

/** Vrai quand le geste ne change rien : le même texte, ou une case vide qui l'était déjà. */
function _texteDeNiveauInchange(par, code, t) {
    const present = Object.prototype.hasOwnProperty.call(par, code);
    return t ? (present && par[code] === t) : !present;
}

/** L'échelle des descripteurs, changée. Pure : aucun texte ne part. `{ descripteurs }`, `{ inchange }` ou `{ refuse }`. */
function descripteursAvecEchelle(descripteurs, echelleId) {
    if (typeof echelleId !== 'string' || !echelleId) return { refuse: null };
    const d = _descripteursLus(descripteurs);
    if (d && d.echelleId === echelleId) return { inchange: true };
    return { descripteurs: Object.assign({}, d, { echelleId, parNiveau: Object.assign({}, _parNiveauDe(d)) }) };
}

/**
 * La question « Pour vérifier », écrite ou retirée. Pure : `{ descripteurs }` (un objet NEUF), `{ inchange: true }`
 * ou `{ refuse }`. Vide : SA clé part, rien d'autre (ni `parNiveau`, ni `echelleId`, ni l'objet). Aucune échelle
 * posée par ce geste.
 */
function descripteursAvecQuestion(descripteurs, texte) {
    const t = String(texte == null ? '' : texte).trim();
    if (t.length > MAX_TEXTE_NIVEAU) return { refuse: REFUS_DESCRIPTEURS.questionLongue };
    const d = _descripteursLus(descripteurs);
    const present = !!d && Object.prototype.hasOwnProperty.call(d, 'pourVerifier');
    if (t ? (present && d.pourVerifier === t) : !present) return { inchange: true };
    const neuf = Object.assign({}, d);
    if (t) neuf.pourVerifier = t; else delete neuf.pourVerifier;
    return { descripteurs: neuf };
}

/** La case « Pour vérifier », sous les niveaux : son nom, puis le champ de sa question (échappée). */
function _caseQuestionHtml(d, ctx) {
    const T = TEXTES_DESCRIPTEURS;
    const q = (d && typeof d.pourVerifier === 'string') ? d.pourVerifier : '';
    return `
                <div class="grille-attendu-niveau"><strong>${echapperHtml(T.question)}</strong>
                    <textarea class="controle-form" rows="2" data-hauteur-auto placeholder="${echapperHtml(T.questionAide)}" aria-label="${echapperHtml(T.questionAria)}"
                              data-on-change="modifierQuestionVerificationHandler" ${_attrsCritereDescripteurs(ctx)}>${echapperHtml(q)}</textarea>
                </div>`;
}

/** Le nom d'un niveau tel qu'il se montre : son nom, sinon son code. */
const _nomDuNiveau = (n) => String(n.nom || '').trim() || String(n.code);

/**
 * LES SEUILS DE L'ÉCHELLE SUR LEUR NIVEAU — 19 nov. 2026 (décision de Grégoire, 17 h 20 à 17 h 24 ; consigne
 * `CONSIGNE-LOT-2026-11-19-noms-des-seuils.md`, point 2). La case du niveau qui porte le `seuilSuffisance` de l'échelle
 * montrée dit « Seuil minimal de réussite » à côté du nom ; celle du `seuilMaitrise`, « Seuil de maîtrise ». Les deux
 * sur le même niveau : les deux étiquettes. L'étiquette se LIT : elle ne se règle pas ici (Conception › Échelles).
 * Une échelle sans seuils : aucune étiquette, et la case est celle d'avant, au caractère près.
 * Les mots viennent de l'écran de l'échelle (`REPERES_ECHELLE`, `echelles.js`), une seule source ; sans lui, rien.
 * Les codes se comparent comme l'éditeur d'échelles les écrit (sans casse ni espaces). Pure.
 * @returns {string[]} les étiquettes du niveau, dans l'ordre réussite, maîtrise
 */
function etiquettesSeuilsDuNiveau(echelle, code) {
    const noms = window.REPERES_ECHELLE;
    if (!echelle || !noms) return [];
    const norme = (c) => String(c == null ? '' : c).trim().toUpperCase();
    const cible = norme(code);
    if (!cible) return [];
    return ['seuilSuffisance', 'seuilMaitrise'].filter(champ => norme(echelle[champ]) === cible).map(champ => noms[champ]);
}

/** Le nom d'une case de niveau ; ses étiquettes de seuil à côté, quand le niveau en porte. */
function _nomDeCaseHtml(nom, etiquettes) {
    if (!etiquettes || !etiquettes.length) return `<strong>${echapperHtml(nom)}</strong>`;
    return `<div class="grille-attendu-niveau-entete"><strong>${echapperHtml(nom)}</strong>${etiquettes
        .map(e => `<span class="grille-attendu-seuil">${echapperHtml(e)}</span>`).join('')}</div>`;
}

/** Une case de niveau : son nom (et ses seuils), puis le champ de son texte (échappé), avec les attributs de son geste. */
function _caseDescripteurHtml(par, ctx, code, nom, echelleId, etiquettes) {
    const T = TEXTES_DESCRIPTEURS;
    return `
                    <div class="grille-attendu-niveau">${_nomDeCaseHtml(nom, etiquettes)}
                        <textarea class="controle-form" rows="3" data-hauteur-auto placeholder="${echapperHtml(T.facultatif)}" aria-label="${echapperHtml(T.caseAria(nom))}"
                                  data-on-change="modifierDescripteurNiveauHandler" ${_attrsCritereDescripteurs(ctx)} data-niveau="${echapperHtml(code)}"${echelleId ? ` data-echelle-id="${echapperHtml(echelleId)}"` : ''}>${echapperHtml(String(par[code] == null ? '' : par[code]))}</textarea>
                    </div>`;
}

const _attrsCritereDescripteurs = (ctx) => `data-grille-id="${echapperHtml(ctx.grilleId)}" data-critere-index="${echapperHtml(String(ctx.index))}"`;

function rendreDescripteursNiveaux(critere, ctx) {
    const echelles = (db.getSync(cle('echellesTemplates'), []) || []).filter(e => e && e.id);
    const par = _parNiveauDe(critere.descripteurs);
    if (critere.type === 'analytique') return _descripteursDuCritereEnPoints(critere.descripteurs, par, echelles, ctx);
    const { id, echelle } = echelleAfficheeDescripteurs(critere, ctx.criteres, echelles);
    const niveaux = _niveauxDeLEchelle(echelle);
    const connus = new Set(niveaux.map(n => String(n.code)));
    const hors = Object.keys(par).filter(c => _codeNiveauValide(c) && !connus.has(c));
    const casesHtml = niveaux.map(n => _caseDescripteurHtml(par, ctx, String(n.code), _nomDuNiveau(n), id, etiquettesSeuilsDuNiveau(echelle, n.code))).join('');
    return `
                <h4 class="grille-attendu-titre">${echapperHtml(TEXTES_DESCRIPTEURS.titre)}</h4>${_choixEchelleDescripteurs(echelles, id, echelle, ctx)}${niveaux.length ? `
                <div class="grille-attendu-niveaux">${casesHtml}
                </div>` : ''}${_caseQuestionHtml(critere.descripteurs, ctx)}${_textesGardesHtml(hors, par, echelles, { id, echelle }, ctx)}`;
}

/**
 * Le critère en points : sans échelle, ses textes sont son barème (plus bas) ; liés à une échelle, ils se
 * montrent tels qu'écrits, dans l'ordre de l'échelle puis l'ordre écrit — rien de neuf ici.
 */
function _descripteursDuCritereEnPoints(d, par, echelles, ctx) {
    const codes = (d && d.echelleId) ? Object.keys(par).filter(_codeNiveauValide) : [];
    if (!codes.length) return '';
    const echelle = echelles.find(e => e.id === d.echelleId) || null;
    const niveaux = _niveauxDeLEchelle(echelle);
    const ordre = niveaux.map(n => String(n.code)).filter(c => codes.includes(c)).concat(codes.filter(c => !niveaux.some(n => String(n.code) === c)));
    const nomDe = (c) => { const n = niveaux.find(x => String(x.code) === c); return n ? _nomDuNiveau(n) : c; };
    return `
                <h4 class="grille-attendu-titre">${echapperHtml(TEXTES_DESCRIPTEURS.titre)}</h4>
                <p class="grille-attendu-mention">${echapperHtml(TEXTES_DESCRIPTEURS.analytique(echelle && String(echelle.nom || '').trim()))}</p>
                <div class="grille-attendu-niveaux">${ordre.map(c => _caseDescripteurHtml(par, ctx, c, nomDe(c), null)).join('')}
                </div>`;
}

/** L'échelle montrée : un menu quand il y a à choisir (plusieurs échelles, ou la posée disparue), sinon une ligne. */
function _choixEchelleDescripteurs(echelles, id, echelle, ctx) {
    const T = TEXTES_DESCRIPTEURS;
    const introuvable = !!id && !echelle;
    if (echelles.length > 1 || (introuvable && echelles.length)) {
        const idMenu = `descripteurs-echelle-${String(ctx.grilleId)}-${ctx.index}`;
        const options = (introuvable ? `<option value="" selected disabled>${echapperHtml(T.introuvable)}</option>` : '')
            + echelles.map(e => `<option value="${echapperHtml(e.id)}"${e.id === id ? ' selected' : ''}>${echapperHtml(_nomEchelle(e))}</option>`).join('');
        return `
                <div class="grille-attendu-echelle">
                    <label for="${echapperHtml(idMenu)}">${echapperHtml(T.echelle)}</label>
                    <select class="controle-form" id="${echapperHtml(idMenu)}" data-on-change="changerEchelleDescripteursHandler" ${_attrsCritereDescripteurs(ctx)}>${options}
                    </select>
                </div>`;
    }
    return `
                <p class="grille-attendu-mention">${echapperHtml(echelle ? T.echelleSeule(_nomEchelle(echelle)) : T.aucuneEchelle)}</p>`;
}

/** Les textes dont le niveau n'existe pas dans l'échelle montrée : gardés, par leur code, modifiables. */
function _textesGardesHtml(hors, par, echelles, montree, ctx) {
    if (!hors.length) return '';
    const T = TEXTES_DESCRIPTEURS;
    // Sans aucune échelle dans le trimestre, la ligne du haut le dit déjà : rien à choisir, pas de seconde phrase.
    const mention = montree.echelle ? T.hors(_nomEchelle(montree.echelle)) : (echelles.length ? T.horsIntrouvable : '');
    return `
                <div class="grille-attendu-hors">
                    <h5 class="grille-attendu-hors-titre">${echapperHtml(T.horsTitre)}</h5>${mention ? `
                    <p class="grille-attendu-mention">${echapperHtml(mention)}</p>` : ''}
                    <div class="grille-attendu-niveaux">${hors.map(c => _caseDescripteurHtml(par, ctx, c, c, montree.id)).join('')}
                    </div>
                </div>`;
}

/*
 * LES SOUS-CRITÈRES D'UN CRITÈRE NON ALGORITHMIQUE — 20 oct. 2026 (Grégoire, 13 h 56). Ils se modifient,
 * à leur place : le nom seul se montre ; on ajoute, on retire, on réordonne, par les gestes du gabarit
 * algorithmique (`ajouterSousCritere`, `modifierSousCritere`, `supprimerSousCritere`,
 * `deplacerSousCritereHaut/Bas`), qui écrivent la forme de la dissection (id, code, nom, ponderation 1.0,
 * retroaction). Bornes : celles de l'assistant (`MAX_NOM`, `MAX_SOUS_CRITERES`), pour tout critère.
 * ⚠ Ils ne deviennent pas des codes d'annotation : `codes-annotation.js` ne lit que le critère algorithmique
 * activé (sentinelle `sous-criteres-editables`).
 * Textes de Claude Code, validés G. 20 oct. 14 h 35 : le nom de chaque champ et les deux refus ; le titre et le bouton sont
 * ceux du gabarit algorithmique.
 */
const TEXTES_SOUS_CRITERES = {
    titre: 'Sous-critères',
    ajouter: '+ Ajouter un sous-critère',
    nom: (n) => 'Nom du sous-critère ' + n
};
const REFUS_SOUS_CRITERES = {
    trop: (max) => 'Au plus ' + max + ' sous-critères par critère',
    nomLong: (max) => 'Le nom d’un sous-critère fait ' + max + ' caractères au plus'
};

/** Les bornes de l'assistant, lues chez lui (une seule source) ; sans lui, aucune borne. */
function _bornesSousCriteres() {
    const A = window.materielAssistant;
    return { nom: (A && A.MAX_NOM) || Infinity, nombre: (A && A.MAX_SOUS_CRITERES) || Infinity };
}

/**
 * Le code d'un sous-critère neuf : le plus grand code numérique du critère, plus un ; s'il n'y en a aucun, le rang
 * compté depuis 1.
 * F1 du verdict du 20 oct. : le rang seul (`length`) redonnait, après un retrait, un code déjà porté (0, 1, 2 ; on
 * retire 0 ; on ajoute : « 2 » deux fois) — inerte hors algorithmique, mais le second ne serait pas posable si le
 * critère le devenait (`_depuisSousCriteres` : le premier gagne).
 * Parcours 8 (9 nov. 2026, décision de Cowork) : le premier code commence au numéro 1, comme la liste du français
 * écrit (1 à 10). Avant, il portait 0, que le clavier ne peut pas choisir (la touche 0 sert le code 10,
 * `codes-annotation.js`). Les codes déjà créés ne sont pas renumérotés : un critère qui porte déjà un 0 le garde,
 * et son code suivant prend 1. Vaut pour tout sous-critère : hors algorithmique, le code est inerte.
 */
function codeSousCritereNeuf(scs) {
    const numeros = scs.map(sc => String(sc && sc.code != null ? sc.code : '').trim()).filter(c => /^\d+$/.test(c)).map(Number);
    return String(numeros.length ? Math.max(...numeros) + 1 : scs.length + 1);
}

/** Le refus d'un sous-critère de plus, quand le critère en porte déjà `n` ; sinon `null`. */
function refusAjoutSousCritere(n) {
    const max = _bornesSousCriteres().nombre;
    return n >= max ? REFUS_SOUS_CRITERES.trop(max) : null;
}

/** Le refus d'un nom de sous-critère trop long ; sinon `null`. */
function refusNomSousCritere(nom) {
    const max = _bornesSousCriteres().nom;
    return String(nom == null ? '' : nom).length > max ? REFUS_SOUS_CRITERES.nomLong(max) : null;
}

function rendreSousCriteresCritere(critere, ctx) {
    const scs = Array.isArray(critere.sousCriteres) ? critere.sousCriteres : [];
    const T = TEXTES_SOUS_CRITERES;
    const max = _bornesSousCriteres().nom;
    const lignes = scs.map((sc, i) => `
                    <div class="grille-sous-critere">
                        <input type="text" class="controle-form" value="${echapperHtml((sc && sc.nom) || '')}"${max !== Infinity ? ` maxlength="${max}"` : ''}
                               aria-label="${echapperHtml(T.nom(i + 1))}" data-champ="nom"
                               data-on-change="modifierSousCritereHandler" data-grille-id="${echapperHtml(ctx.grilleId)}" data-critere-index="${ctx.index}" data-sc-index="${i}">
                        <div class="grille-sous-critere-outils">
                            ${reordonnerBloc({
                                actionHaut: 'deplacerSousCritereHaut', actionBas: 'deplacerSousCritereBas',
                                param: ctx.grilleId, param2: ctx.index, param3: i,
                                premier: i === 0, dernier: i === scs.length - 1, quoi: 'ce sous-critère'
                            })}
                            ${retirerBloc({ action: 'supprimerSousCritere', param: ctx.grilleId, param2: ctx.index, param3: i, titre: 'Supprimer ce sous-critère' })}
                        </div>
                    </div>`).join('');
    return `
                <h4 class="grille-attendu-titre">${echapperHtml(T.titre)}</h4>
                <div class="grille-sous-criteres">${lignes}</div>
                <div><button type="button" class="btn btn-secondaire" data-action="ajouterSousCritere" data-param="${echapperHtml(ctx.grilleId)}" data-param2="${ctx.index}">${echapperHtml(T.ajouter)}</button></div>`;
}

/*
 * LES GESTES DES DESCRIPTEURS DE NIVEAU — 18 nov. 2026 (voir « LES DESCRIPTEURS DE NIVEAU D'UN CRITÈRE »
 * plus haut). Ils REMPLACENT ceux du lot 13 (`_modifierReponsesCritere`, `modifierTexteReponseGrilleHandler`),
 * qui ne savaient que modifier un texte déjà écrit, et seulement dans une grille enregistrée. Par la file
 * commune (`_modifierCritereCible`) : en création (`temp`) comme dans une grille enregistrée.
 * ⚠ Aucune évaluation ne lit ces textes : une copie notée garde son niveau.
 * ⚠ Un critère analytique SANS échelle n'est jamais touché ici : ses anciens textes sont son barème
 * (`_modifierBaremeCritere`). Lié à une échelle, son texte se modifie ; son échelle ne change pas (aucun menu).
 */
function _critereAccepteDescripteurs(c, geste) {
    if (!c) return false;
    if (c.type !== 'analytique') return true;
    return geste === 'texte' && !!(c.descripteurs && c.descripteurs.echelleId);
}

async function _modifierDescripteursCritere(cible, index, geste, operation) {
    let resultat = { refuse: null };
    await _modifierCritereCible(cible, index, (c) => {
        if (!_critereAccepteDescripteurs(c, geste)) { resultat = { refuse: null }; return false; }
        resultat = operation(c.descripteurs);
        if (!resultat.descripteurs) return false;
        c.descripteurs = resultat.descripteurs;
        return true;
    });
    return resultat;
}

function modifierDescripteurNiveauHandler(el) {
    const cible = el.dataset.grilleId, index = parseInt(el.dataset.critereIndex, 10);
    return _modifierDescripteursCritere(cible, index, 'texte',
        d => descripteursAvecTexte(d, el.dataset.echelleId || null, el.dataset.niveau, el.value))
        .then(r => marquerChampRefuse(el, r.refuse));
}

/** « Pour vérifier » (19 nov.) : par la même file ; un critère en points n'a pas cette case et n'est jamais touché. */
function modifierQuestionVerificationHandler(el) {
    const cible = el.dataset.grilleId, index = parseInt(el.dataset.critereIndex, 10);
    return _modifierDescripteursCritere(cible, index, 'question', d => descripteursAvecQuestion(d, el.value))
        .then(r => marquerChampRefuse(el, r.refuse));
}

async function changerEchelleDescripteursHandler(el) {
    const cible = el.dataset.grilleId, index = parseInt(el.dataset.critereIndex, 10);
    const id = String(el.value || '');
    // Seule une échelle du trimestre se choisit (le menu n'offre qu'elles ; un DOM périmé ne pose rien d'autre).
    if (!(db.getSync(cle('echellesTemplates'), []) || []).some(e => e && e.id === id)) return;
    const r = await _modifierDescripteursCritere(cible, index, 'echelle', d => descripteursAvecEchelle(d, id));
    if (r.descripteurs) await _redessinerEnGardantLeFocus(cible);
}

/*
 * LE BARÈME D'UN CRITÈRE ANALYTIQUE — #1120, lot 1 (20 oct. 2026), consigne
 * `CONSIGNE-LOT-2026-10-20-bareme-1-editeur.md`. Il REMPLACE les réponses du lot 13 pour les critères
 * analytiques. La lecture, les refus et la conversion sont ceux de `js/bareme.js` (une seule source).
 * Chaque tranche : son nom (facultatif), ses points (un nombre ou deux bornes), son texte.
 * LA CONVERSION : un critère qui porte encore ses réponses les montre lues comme un barème ; sa première
 * modification écrit `bareme` tel qu'affiché et retire `parNiveau` de CE critère, dans la même écriture
 * (`bareme.ecrireSurCritere`). Rien ne se convertit sans geste.
 * UNE TRANCHE NEUVE s'écrit aussitôt, sans points, « à compléter » ; son nom, ses points et son texte au
 * fil de la saisie, comme ceux de toute tranche (C1 du verdict du 20 oct. : « tout enregistré seul »,
 * règle de Grégoire du 19 oct. pour cet éditeur ; l'iPad recharge une page mise en arrière-plan, #1031).
 * Un refus de points refuse les points seuls : le nom et le texte déjà écrits restent.
 * ⚠ Aucun calcul ne lit le barème (invariant 1) : une copie notée garde ses points, quoi qu'on change ici.
 * Textes (D1 à D3) : validé G. 20 oct. 9 h 23 (plans de travail/TEXTES-2026-10-20-bareme.md). Lot 2 : les bulles
 * E1 à E6 (`BULLES_BAREME`, accompagnement-contenu-hover.js) ; l'aide « i » `grille-bareme` du titre est partie le
 * 2 déc. 2026 (l'Aide dit le barème presque mot pour mot).
 */
const TEXTES_BAREME = {
    titre: 'Barème',
    nom: 'Nom',
    points: 'Points',
    texte: 'Texte',
    ajouter: '+ Ajouter une tranche',
    retirer: 'Retirer cette tranche',
    aCompleter: 'à compléter',
    horsBareme: 'hors barème',
    confirmer: 'Es-tu sûr de vouloir retirer cette tranche ?',
    // Complément du 21 oct., texte validé G. 8 h 11 : la seule dépendance d'ordre (les points d'une tranche vont
    // de 0 à la pondération ; à 0, tous sont refusés). Une aide en ligne, qui ne bloque rien.
    pointsDAbord: 'Donne d’abord ses points à ce critère : ceux de ses tranches iront de 0 à ce nombre.'
};

// #1120, lot 2 : la bulle de chaque champ, de « + Ajouter une tranche » et de chaque marque (clés du catalogue).
const BULLES_BAREME = {
    nom: 'bareme-tranche-nom', points: 'bareme-tranche-points', texte: 'bareme-tranche-texte', ajouter: 'bareme-ajouter-tranche',
    [TEXTES_BAREME.aCompleter]: 'bareme-a-completer', [TEXTES_BAREME.horsBareme]: 'bareme-hors-bareme'
};

function rendreBaremeCritere(critere, ctx) {
    const lignes = window.bareme.tranchesDuCritere(critere).map(t => trancheBaremeHtml(t, critere, ctx));
    return `
                <h4 class="grille-attendu-titre">${echapperHtml(TEXTES_BAREME.titre)}</h4>
                <p class="grille-attendu-mention" data-points-d-abord="${echapperHtml(String(ctx.index))}"${_aDesPoints(critere) ? ' hidden' : ''}>${echapperHtml(TEXTES_BAREME.pointsDAbord)}</p>
                <div class="grille-bareme">${lignes.join('')}
                </div>
                <div><button type="button" class="btn btn-secondaire" data-action="ajouterTrancheBareme" data-param="${echapperHtml(ctx.grilleId)}" data-param2="${ctx.index}" data-tooltip="${echapperHtml(BULLES_BAREME.ajouter)}">${echapperHtml(TEXTES_BAREME.ajouter)}</button></div>`;
}

function _aDesPoints(critere) {
    return Number(critere && critere.ponderation) > 0;
}

/**
 * La phrase « Donne d'abord ses points… » suit la pondération sans redessiner la liste (le focus est déjà dans le
 * champ suivant) : appelée par les deux handlers de pondération, en création et en modification.
 */
function suivrePointsDAbord(index, critere) {
    const p = [...document.querySelectorAll('#listeCriteres [data-points-d-abord]')].find(x => x.dataset.pointsDAbord === String(index));
    if (p) p.hidden = _aDesPoints(critere);
}

/** La marque d'une tranche : « à compléter » (sans points), « hors barème » (au-delà de la pondération), ou rien. */
function marqueTranche(t, critere) {
    const B = window.bareme;
    return B.aCompleter(t) ? TEXTES_BAREME.aCompleter : B.horsBareme(t, critere.ponderation) ? TEXTES_BAREME.horsBareme : '';
}

const _idMarqueTranche = (index, id) => `bareme-marque-${index}-${id}`;

/**
 * Une tranche, sur UNE ligne (20 oct., Grégoire, 13 h 56 — le modèle de la rangée du critère) : nom, points,
 * texte, sa marque, la corbeille. Le texte est un champ d'une ligne qui s'agrandit avec son contenu
 * (`ajusterHauteursAuto`), sans rien cacher ; sur l'iPad en long, il passe sous le nom et les points.
 */
function trancheBaremeHtml(t, critere, ctx) {
    const marque = marqueTranche(t, critere);
    const idMarque = _idMarqueTranche(ctx.index, t.id);
    const attrs = `data-grille-id="${echapperHtml(ctx.grilleId)}" data-critere-index="${ctx.index}" data-critere-id="${echapperHtml(critere.id || '')}" data-tranche-id="${echapperHtml(t.id)}" data-on-change="modifierTrancheBaremeHandler"`;
    return `
                    <div class="grille-bareme-tranche" data-tranche-id="${echapperHtml(t.id)}">
                        <label class="grille-bareme-champ grille-bareme-nom">${echapperHtml(TEXTES_BAREME.nom)}
                            <input type="text" class="controle-form" value="${echapperHtml(t.nom)}" data-champ="nom" data-tooltip="${echapperHtml(BULLES_BAREME.nom)}" ${attrs}>
                        </label>
                        <label class="grille-bareme-champ grille-bareme-points">${echapperHtml(TEXTES_BAREME.points)}
                            <input type="text" inputmode="decimal" class="controle-form" value="${echapperHtml(window.bareme.pointsEnTexte(t))}" data-champ="points" data-tooltip="${echapperHtml(BULLES_BAREME.points)}"${marque ? ` aria-describedby="${echapperHtml(idMarque)}"` : ''} ${attrs}>
                        </label>
                        <label class="grille-bareme-champ grille-bareme-texte">${echapperHtml(TEXTES_BAREME.texte)}
                            <textarea class="controle-form" rows="1" data-hauteur-auto data-champ="texte" data-tooltip="${echapperHtml(BULLES_BAREME.texte)}" ${attrs}>${echapperHtml(t.texte)}</textarea>
                        </label>
                        <div class="grille-bareme-marque-cellule">${marque ? `
                            <p class="grille-bareme-marque" id="${echapperHtml(idMarque)}" data-tooltip="${echapperHtml(BULLES_BAREME[marque])}">${echapperHtml(marque)}</p>` : ''}
                        </div>
                        ${retirerBloc({ action: 'retirerTrancheBareme', param: ctx.grilleId, param2: ctx.index, param3: t.id, titre: TEXTES_BAREME.retirer })}
                    </div>`;
}

/*
 * UN CHAMP D'UNE LIGNE QUI S'AGRANDIT AVEC SON CONTENU (20 oct.) — un `textarea[data-hauteur-auto]` prend la
 * hauteur de son texte : au rendu, à la frappe, et quand la liste change de largeur (rotation de l'iPad, panneau
 * rendu caché puis montré : `ResizeObserver`). Hors de la page (largeur nulle), rien n'est touché : le champ
 * garde sa hauteur et défile (`overflow-y: auto`), il ne coupe jamais le texte.
 */
function ajusterHauteurAuto(el) {
    if (!el || !el.clientWidth) return;
    el.style.height = 'auto';
    el.style.height = (el.scrollHeight + el.offsetHeight - el.clientHeight) + 'px';
}

const _hauteurAutoBranchee = new WeakSet();   // un seul jeu d'écouteurs par liste, quel que soit le nombre de rendus

function ajusterHauteursAuto(container) {
    if (!container || typeof container.querySelectorAll !== 'function') return;
    container.querySelectorAll('textarea[data-hauteur-auto]').forEach(ajusterHauteurAuto);
    if (_hauteurAutoBranchee.has(container) || typeof container.addEventListener !== 'function') return;
    _hauteurAutoBranchee.add(container);
    container.addEventListener('input', (e) => {
        if (e.target && e.target.matches && e.target.matches('textarea[data-hauteur-auto]')) ajusterHauteurAuto(e.target);
    });
    if (typeof ResizeObserver === 'function') {
        // ↻ 19 nov. 2026 : l'ajustement attend l'image suivante. Fait dans le rappel, il changeait la hauteur de
        // la liste observée pendant la passe de mesure, et WebKit levait « ResizeObserver loop completed with
        // undelivered notifications » (six rouges de copie-demo-bibliotheque, verdict de la 1.250.0).
        let largeur = container.clientWidth;
        let enAttente = false;
        new ResizeObserver(() => {
            if (enAttente || container.clientWidth === largeur) return;
            enAttente = true;
            requestAnimationFrame(() => {
                enAttente = false;
                largeur = container.clientWidth;
                container.querySelectorAll('textarea[data-hauteur-auto]').forEach(ajusterHauteurAuto);
            });
        }).observe(container);
    }
}

/**
 * Une écriture du barème d'un critère, sur sa cible (`temp` en création, ou l'id d'une grille enregistrée :
 * `_modifierCritereCible`). `operation(tranches, critere)` rend ce que rendent les gestes de `bareme.js` ;
 * sans `tranches`, rien n'est écrit. Le critère visé est relu au moment d'écrire : analytique, et le même
 * (`_memeCritere`, par son identifiant) qu'au moment du geste. Rend `{ resultat, critere }` (le critère écrit, ou null).
 */
async function _modifierBaremeCritere(cible, critereIndex, critereId, operation) {
    let resultat = { refuse: null };
    const critere = await _modifierCritereCible(cible, critereIndex, (c) => {
        if (c.type !== 'analytique' || !_memeCritere(c, critereId ? { id: critereId } : null)) return false;
        resultat = operation(window.bareme.tranchesDuCritere(c), c);
        if (!resultat.tranches) return false;
        window.bareme.ecrireSurCritere(c, resultat.tranches);
    });
    return { resultat, critere };
}

function _dataTranche(el) {
    return { grilleId: el.dataset.grilleId, critereIndex: parseInt(el.dataset.critereIndex), critereId: el.dataset.critereId || '',
        id: el.dataset.trancheId, champ: el.dataset.champ };
}

/**
 * Des points écrits : ils se relisent (« 3 à 4 »), et la marque suit ce que la tranche est devenue (posée
 * quand ses points sont effacés, retirée quand elle en reçoit), sans rendre la liste : le focus est ailleurs.
 */
function _apresEcriturePoints(el, d, c) {
    const bloc = el.closest('.grille-bareme-tranche');
    const t = window.bareme.tranchesDuCritere(c).find(x => x.id === d.id);
    if (!bloc || !t) return;
    el.value = window.bareme.pointsEnTexte(t);
    const texte = marqueTranche(t, c), idMarque = _idMarqueTranche(d.critereIndex, t.id);
    let p = bloc.querySelector('.grille-bareme-marque');
    if (!texte) {
        if (p) p.remove();
        el.removeAttribute('aria-describedby');
        return;
    }
    if (!p) {
        p = document.createElement('p');
        p.className = 'grille-bareme-marque';
        p.id = idMarque;
        bloc.querySelector('.grille-bareme-marque-cellule').append(p);
    }
    p.textContent = texte;
    p.dataset.tooltip = BULLES_BAREME[texte];
    el.setAttribute('aria-describedby', idMarque);
}

/** Un champ d'une tranche : nom, points ou texte. */
function modifierTrancheBaremeHandler(el) {
    const B = window.bareme, d = _dataTranche(el);
    return _modifierBaremeCritere(d.grilleId, d.critereIndex, d.critereId, (tranches, c) => (
        d.champ === 'points' ? B.modifierPoints(tranches, d.id, el.value, c.ponderation)
            : d.champ === 'nom' ? B.modifierNom(tranches, d.id, el.value)
                : B.modifierTexte(tranches, d.id, el.value)))
        .then(({ resultat, critere }) => {
            marquerChampRefuse(el, resultat.refuse);
            if (critere && d.champ === 'points') _apresEcriturePoints(el, d, critere);
        });
}

/** « + Ajouter une tranche » : une tranche neuve, en dernier, écrite aussitôt (« à compléter ») ; le focus sur son nom. */
async function ajouterTrancheBareme(cible, critereIndex) {
    const critereLu = _critereLuCible(cible, critereIndex);
    if (!critereLu || critereLu.type !== 'analytique') return;
    const id = genererIdUnique('TR_');
    const { resultat, critere } = await _modifierBaremeCritere(cible, critereIndex, critereLu.id || '',
        (tranches) => window.bareme.ajouter(tranches, id));
    if (resultat.refuse && window.temoinEnregistrement) {
        window.temoinEnregistrement.nonEnregistre(window.raisonPourTemoin(resultat.refuse), undefined, cle('grillesTemplates'));
    }
    if (!critere) return;
    await _redessinerCible(cible);
    const champ = [...document.querySelectorAll('#listeCriteres [data-champ="nom"][data-tranche-id]')]
        .find(x => x.dataset.critereIndex === String(critereIndex) && x.dataset.trancheId === id);
    if (champ) champ.focus();
}

/** La corbeille d'une tranche : le geste et la confirmation du retrait d'un critère (`supprimerCritereGrille`). */
async function retirerTrancheBareme(cible, critereIndex, trancheId) {
    const critereLu = _critereLuCible(cible, critereIndex);
    if (!critereLu || critereLu.type !== 'analytique') return;
    const id = String(trancheId);
    if (!window.bareme.tranchesDuCritere(critereLu).some(t => t.id === id)) return;
    if (!(await uiDialogues.confirmerAction({ message: TEXTES_BAREME.confirmer, texteConfirmer: 'Retirer', variante: 'danger' }))) return;
    const { critere } = await _modifierBaremeCritere(cible, critereIndex, critereLu.id || '',
        (tranches, c) => (_memeCritere(c, critereLu) ? window.bareme.retirer(tranches, id) : { refuse: null }));
    if (critere) await _redessinerCible(cible);
}

/**
 * #1150, lot 4 (24 oct. 2026, maquette validée par Grégoire) — L'ATELIER DU CRITÈRE : la chaîne des cinq
 * étapes, la palette, une section repliable par étape (une seule ouverte), « Ce que l'élève lira » à
 * droite. La mise en page et les gestes : `js/atelier-algo.js`. Ici, ce que chaque étape contient — les
 * blocs d'hier, déplacés : les noms (« Ce que tu comptes »), les sous-critères (« Codes »), la formule
 * (« Note »), la projection et ses paliers (« Paliers »), le décompte et le bilan (« Ce que l'élève lit »).
 */
function rendreCartesGabaritAlgo(critere, ctx) {
    if (!critere || critere.type !== 'algorithmique' || typeof window.atelierAlgo === 'undefined') return '';
    return window.atelierAlgo.rendre(critere, ctx, {
        palette: rendrePaletteAlgo(critere, ctx),
        compte: rendreNomsCritereAlgo(critere, ctx),
        codes: rendreSousCriteresAlgo(critere, ctx),
        note: rendreBlocFormuleAlgo(critere, ctx),
        paliers: rendreBlocProjectionAlgo(critere, ctx),
        eleve: rendreBlocEnoncesAlgo(critere, ctx)
    });
}

/**
 * La dissection, lot 9b (`CONSIGNE-LOT-2026-10-18-dissection-9b-la-garde.md`, décision de Grégoire, 18 oct.,
 * 18 h 32) : la pondération d'un critère, saisie ou VIDÉE. Vidé, le champ écrit `null` (plus NaN) et pose la
 * marque `ponderationACompleter` : tant qu'elle y est, la note d'une copie affiche « -- » (`calculerPortee`).
 * Un nombre saisi retire la marque. Seuls ce geste et la création de la dissection posent la marque : une
 * grille existante ne la porte pas, et ses notes ne changent pas.
 */
function poserPonderation(critere, valeur) {
    const n = (valeur === '' || valeur == null) ? NaN : Number(valeur);
    if (Number.isFinite(n)) {
        critere.ponderation = n;
        delete critere.ponderationACompleter;
    } else {
        critere.ponderation = null;
        critere.ponderationACompleter = true;
    }
}

function modifierCritereTemp(index, champ, valeur) {
    if (!window.tempCriteres || !window.tempCriteres[index]) return;
    if (champ === 'ponderation') poserPonderation(window.tempCriteres[index], valeur);
    else window.tempCriteres[index][champ] = valeur;
    if (champ === 'type') avecProjectionNeuve(window.tempCriteres[index]);   // lot 4, C.3
    if (champ === 'nom') rendreChaineGrille(window.tempCriteres);   // #1149 : « Critères » compte les critères nommés
}

/**
 * Ajoute un nouveau critère temporaire
 */
function ajouterCritereTemp() {
    if (!window.tempCriteres) window.tempCriteres = [];
    window.tempCriteres.push(avecProjectionNeuve({
        id: genererIdUnique('TEMP_CR_'),
        nom: '',
        type: typeCritereParDefautEnCours(),
        ponderation: 0,
        description: '',
        niveauSOLO: niveauSOLOCritereNeuf(observationSOLOActive())   // #1117
    }));
    afficherCriteresTemp();
    mettreAJourTotalTemp();
}

/**
 * Supprime un critère temporaire
 */
function supprimerCritereTemp(index) {
    if (!window.tempCriteres) return;
    window.tempCriteres.splice(index, 1);
    afficherCriteresTemp();
    mettreAJourTotalTemp();
}

/**
 * Met à jour le total de pondération pour les critères temporaires
 */
function mettreAJourTotalTemp() {
    afficherTotalPonderation(window.tempCriteres);   // #1149, lot 3a : la règle du total et de la chaîne
}

/**
 * Déplace un critère temporaire vers le haut
 */
function deplacerCritereTempHaut(index) {
    if (!window.tempCriteres || index <= 0) return;
    [window.tempCriteres[index - 1], window.tempCriteres[index]] = [window.tempCriteres[index], window.tempCriteres[index - 1]];
    afficherCriteresTemp();
}

/**
 * Déplace un critère temporaire vers le bas
 */
function deplacerCritereTempBas(index) {
    if (!window.tempCriteres) return;
    if (index >= window.tempCriteres.length - 1) return;
    [window.tempCriteres[index], window.tempCriteres[index + 1]] = [window.tempCriteres[index + 1], window.tempCriteres[index]];
    afficherCriteresTemp();
}

/**
 * Déplace un critère de grille vers le haut
 */
async function deplacerCritereGrilleHaut(grilleId, index) {
    if (index <= 0) return;
    let grille = null;
    await modifierEtAnnoncer(cle('grillesTemplates'), (lues) => {
        const grilles = lues || [];
        const g = grilles.find(x => x.id === grilleId);
        if (!g || !g.criteres || !g.criteres[index] || !g.criteres[index - 1]) return undefined;

        [g.criteres[index - 1], g.criteres[index]] = [g.criteres[index], g.criteres[index - 1]];
        g.dateModification = new Date().toISOString();
        grille = g;
        return grilles;
    }, [], { geste: 'Modifier la grille' });
    if (!grille) return;

    // FIX (10 jan 2026) : Synchroniser grilleTemplateActuelle
    if (grilleTemplateActuelle && grilleTemplateActuelle.id === grilleId) {
        grilleTemplateActuelle = grille;
    }

    afficherCriteresGrille(grille);
}

/**
 * §8 f (4 sept. 2026) — DÉPLACER UN SOUS-CRITÈRE, comme un critère. ▣ Mesuré avant
 * d'écrire : le code d'annotation d'un sous-critère est PORTÉ par lui (`sc.code`, écrit à
 * sa naissance ; la palette et le calcul le lisent par `s.code === code`, jamais par le
 * rang) — déplacer ne change pas le sens des tampons déjà posés (`errfr_<code>`). Seul
 * l'ordre d'affichage change, dans la grille ; la carte des codes le suit.
 */
async function _deplacerSousCritere(cible, critereIndex, scIndex, vers) {
    // #1120 (21 oct.) : `cible`, `temp` en création ou l'id d'une grille enregistrée (`_modifierCritereCible`).
    const critere = await _modifierCritereCible(cible, critereIndex, (c) => {
        const scs = c.sousCriteres;
        if (!Array.isArray(scs) || !scs[scIndex] || !scs[scIndex + vers]) return false;
        [scs[scIndex], scs[scIndex + vers]] = [scs[scIndex + vers], scs[scIndex]];
    });
    if (critere) await _redessinerCible(cible);
}
async function deplacerSousCritereHaut(cible, critereIndex, scIndex) { await _deplacerSousCritere(cible, critereIndex, scIndex, -1); }
async function deplacerSousCritereBas(cible, critereIndex, scIndex) { await _deplacerSousCritere(cible, critereIndex, scIndex, 1); }

/**
 * Déplace un critère de grille vers le bas
 */
async function deplacerCritereGrilleBas(grilleId, index) {
    let grille = null;
    await modifierEtAnnoncer(cle('grillesTemplates'), (lues) => {
        const grilles = lues || [];
        const g = grilles.find(x => x.id === grilleId);
        if (!g || !g.criteres) return undefined;
        // Le dernier critère ne descend pas : refus, l'écriture est annulée.
        if (index >= g.criteres.length - 1) return undefined;

        [g.criteres[index], g.criteres[index + 1]] = [g.criteres[index + 1], g.criteres[index]];
        g.dateModification = new Date().toISOString();
        grille = g;
        return grilles;
    }, [], { geste: 'Modifier la grille' });
    if (!grille) return;

    // FIX (10 jan 2026) : Synchroniser grilleTemplateActuelle
    if (grilleTemplateActuelle && grilleTemplateActuelle.id === grilleId) {
        grilleTemplateActuelle = grille;
    }

    afficherCriteresGrille(grille);
}

async function chargerGrillePourModif(id) {
    const grilles = await db.get(cle('grillesTemplates')) || [];
    const grille = grilles.find(g => g.id === id);

    if (!grille) return;

    document.getElementById('accueilGrilles').classList.add('u-hide');
    const conteneur = document.getElementById('conteneurEditionGrille');
    conteneur.classList.remove('u-hide');

    // Note: Export/Import se font maintenant via la bibliothèque

    // Afficher les boutons Dupliquer et Supprimer (mode édition)
    const btnDupliquer = document.getElementById('btnDupliquerGrille');
    const btnSupprimer = document.getElementById('btnSupprimerGrille');
    if (btnDupliquer) btnDupliquer.classList.remove('u-hide');
    if (btnSupprimer) btnSupprimer.classList.remove('u-hide');
    rendreModeFicheGrille(false);

    // Définir la grille actuelle (objet complet, pas juste l'ID)
    grilleTemplateActuelle = grille;

    // Remplir le formulaire
    document.getElementById('nomGrilleTemplate').value = grille.nom || '';
    document.getElementById('descriptionGrille').value = grille.description || '';
    // Lot 1 (3 sept. 2026), retouché le 4 : le menu montre ce que les DONNÉES portent —
    // « Non précisé » quand `grille.type` est absent. La déduction se dit sous le menu
    // (rendue par afficherCriteresGrille, qui suit chaque changement de critère).
    rendreMenuTypeGrille(grille.type);

    // ✅ AJOUT (6 jan 2026) : Afficher le panneau métadonnées
    const panneauMeta = document.getElementById('panneauMetadonneesGrille');
    if (panneauMeta && typeof genererPanneauMetadonnees === 'function') {
        panneauMeta.innerHTML = genererPanneauMetadonnees(grille, 'grille');
    }

    // Afficher les critères
    afficherCriteresGrille(grille);

    // Phase 4.B : mode lecture seule si item démo
    if (typeof BibliothequeUI !== 'undefined' && BibliothequeUI.appliquerModeLectureSeuleDemo) {
        BibliothequeUI.appliquerModeLectureSeuleDemo(conteneur, grille, 'dupliquerEtEditerGrille', 'Dupliquer pour créer ma grille');
        await rendreLigneCopieDemoGrille(grille);
    }

    // Le menu montre la grille ouverte
    definirGrilleActive(id);

}

/** 31 oct. 2026 — en démo, la ligne « Garder dans ma bibliothèque » de la copie ouverte (voir BibliothequeUI). */
async function rendreLigneCopieDemoGrille(grille) {
    BibliothequeUI.proposerGarderCopieDemo(
        document.getElementById('conteneurEditionGrille'), grille, 'garderGrilleDansBibliotheque',
        await obtenirToutesLesGrillesBibliotheque());
}

/**
 * Phase 4.B : fork une grille démo et charge la copie en édition.
 * Déclenché depuis le bandeau du formulaire en lecture seule.
 */
async function dupliquerEtEditerGrille(id) {
    // #476 volet 2 — la séquence vit dans BibliothequeUI.dupliquerEtEditerItem ;
    // il ne reste ici que la plomberie propre aux grilles.
    await BibliothequeUI.dupliquerEtEditerItem({
        id: id,
        prefixeId: 'GRILLE_',
        modifierListe: (mutateur) => db.modifier(cle('grillesTemplates'), mutateur, []), // security-ok: la liste écrite est la collection lue en stockage, augmentée d'une copie forgée localement par forkerItem — aucune source externe
        rafraichirListe: async () => { await afficherListeGrilles(); },
        chargerPourModif: async (idCopie) => { await chargerGrillePourModif(idCopie); },
        champFocus: 'nomGrilleTemplate'
    });
}

function afficherCriteresGrille(grille) {
    rendrePrecisionTypeGrille(grille);
    const container = document.getElementById('listeCriteres');
    if (!container) return;
    capturerPlisGabaritAlgo(container);
    const zoneEnCours = _retenirLaZoneEnCours(container);   // la phrase qu'on vient de toucher survit au redessin

    if (!grille.criteres || grille.criteres.length === 0) {
        container.innerHTML = '<p style="color: var(--gris-clair); font-style: italic;">Aucun critère défini</p>';
        calculerEtAfficherTotalPonderation(grille);   // #1149 : sinon le total et la chaîne gardaient la grille d'avant
        return;
    }

    // #1259, étape 3 (1.287) : « Évalue l'objectif », sous chaque critère (js/grille-objectifs.js). Lu une fois par rendu.
    const ctxObjectifs = window.GrilleObjectifs ? window.GrilleObjectifs.contexte(grille.id, grille.criteres) : null;
    const html = grille.criteres.map((critere, index) => `
        <div class="item-liste" style="position: relative; padding: 15px; background: var(--surface-conteneur, #162c36); border: 1px solid var(--bordure-claire); border-radius: 6px; margin-bottom: 10px;">
            <div class="bloc-coin-outils">
                ${window.boutonsReordonnerBloc({
                    actionHaut: 'deplacerCritereGrilleHaut', actionBas: 'deplacerCritereGrilleBas',
                    param: grille.id,
                    param2: index,
                    premier: index === 0, dernier: index === grille.criteres.length - 1, quoi: 'ce critère'
                })}
                ${window.boutonRetirerBloc({
                    action: 'supprimerCritereGrille',
                    param: grille.id,
                    param2: index,
                    titre: 'Supprimer ce critère'
                })}
            </div>
            <div class="critere-rangee">
                <div class="groupe-form">
                    <label data-tooltip="cn-grille-critere" style="font-size: var(--taille-controle); color: var(--gris-moyen);">Nom du critère <span class="champ-requis u-texte-medium" title="Champ obligatoire">*</span></label>
                    <input type="text"
                           class="controle-form"
                           value="${echapperHtml(critere.nom)}"
                           data-on-change="modifierCritereGrilleHandler" data-grille-id="${grille.id}" data-critere-index="${index}" data-champ="nom"
                           style="font-weight: 500;">
                </div>
                <div class="groupe-form">
                    <label data-tooltip="cn-grille-type-critere" style="font-size: var(--taille-controle); color: var(--gris-moyen);">Type
                    </label>
                    <select class="controle-form"
                            data-on-change="modifierTypeCritereGrilleHandler" data-grille-id="${grille.id}" data-critere-index="${index}">
                        <option value="holistique" ${critere.type === 'holistique' ? 'selected' : ''}>Holistique</option>
                        <option value="analytique" ${critere.type === 'analytique' ? 'selected' : ''}>Analytique</option>
                        <option value="algorithmique" ${critere.type === 'algorithmique' ? 'selected' : ''}>Algorithmique</option>
                    </select>
                </div>
                <div class="groupe-form">
                    <label style="font-size: var(--taille-controle); color: var(--gris-moyen);">${ponderationEnPoints(grille.criteres) ? 'Points' : 'Pond. (%)'}</label>
                    <input type="number"
                           class="controle-form"
                           value="${echapperHtml(critere.ponderation)}"
                           min="0"
                           max="100"
                           data-on-change="modifierCritereGrilleHandler" data-grille-id="${grille.id}" data-critere-index="${index}" data-champ="ponderation" data-parse-int>
                </div>
                ${menuComplexiteSOLOCritere(critere, `data-on-change="modifierCritereGrilleHandler" data-grille-id="${grille.id}" data-critere-index="${index}"`)}
                <div class="groupe-form">
                    <label style="font-size: var(--taille-controle); color: var(--gris-moyen);">Description</label>
                    <input type="text"
                           class="controle-form"
                           value="${echapperHtml(critere.description || '')}"
                           data-on-change="modifierCritereGrilleHandler" data-grille-id="${grille.id}" data-critere-index="${index}" data-champ="description">
                </div>
            </div>
            ${window.GrilleObjectifs ? window.GrilleObjectifs.html(critere, index, ctxObjectifs) : ''}
            ${rendreCartesGabaritAlgo(critere, { mode: "grille", index: index, grilleId: grille.id, criteres: grille.criteres })}${rendreAttenduCritere(critere, { grilleId: grille.id, index: index, criteres: grille.criteres })}
        </div>
    `).join('');

    // Ajouter un bouton pour ajouter un nouveau critère
    const btnAjouterCritere = `
        <button class="btn btn-principal u-mt-10" data-action="ajouterCritereGrille" data-param="${grille.id}">
            + Ajouter un critère
        </button>
    `;

    container.innerHTML = html + btnAjouterCritere;
    ajusterHauteursAuto(container);
    monterVuesBadges(container, grille.criteres);
    if (window.atelierAlgo) window.atelierAlgo.monter(container, grille.criteres, { mode: 'grille', grilleId: grille.id });   // #1150 : chaîne et aperçu
    _rendreLaZoneEnCours(container, zoneEnCours);

    // Calculer et afficher le total de pondération
    calculerEtAfficherTotalPonderation(grille);
}

/**
 * Calcule et affiche le total de pondération des critères
 */
function calculerEtAfficherTotalPonderation(grille) {
    afficherTotalPonderation(grille && grille.criteres);   // #1149, lot 3a : la règle du total et de la chaîne
}

/**
 * Modifie un critère d'une grille
 * @param {string} grilleId - ID de la grille
 * @param {number} critereIndex - Index du critère à modifier
 * @param {string} champ - Nom du champ à modifier
 * @param {any} valeur - Nouvelle valeur
 */
/**
 * Obtient une grille par son ID
 */
async function obtenirGrilleParId(grilleId) {
    const grilles = await db.get(cle('grillesTemplates')) || [];
    return grilles.find(g => g.id === grilleId);
}

/**
 * #516 — CE QUE LA LÉGENDE PROMET, ET QUE LE CODE DOIT TENIR.
 * Le libellé exact est repris de la validation qui vivait dans du code mort :
 * elle disait déjà la bonne chose, personne ne l'exécutait.
 */
const REFUS_NOM_CRITERE = 'Le nom du critère est obligatoire';

async function modifierCritereGrille(grilleId, critereIndex, champ, valeur) {
    // ⚠⚠ #516 (26 août 2026) — L'ASTÉRISQUE PROMETTAIT UN REFUS QUI N'EXISTAIT PAS.
    //
    // La légende de #506 dit : « Champ obligatoire — l'enregistrement est refusé
    // sans lui. » Il ne l'était pas : une grille dont un critère avait un nom
    // VIDE s'enregistrait sans un mot. La « preuve » qu'en donnait la sentinelle
    // vivait dans `sauvegarderCritere()` (retirée, #1052), qui lit `#critereNom` — un id absent
    // d'index.html, dans une fonction sans appelant vivant. Le test gardait du
    // code mort ; la promesse, elle, n'était tenue nulle part.
    //
    // ⚠ ON REFUSE L'ÉCRITURE, ON NE BLOQUE PAS LA FRAPPE. Ces champs
    // s'enregistrent seuls au blur : restaurer l'ancienne valeur dans le champ
    // ferait se re-remplir sous les doigts de quelqu'un qui vide pour retaper.
    // Le nom vide n'atteint donc pas les données, l'écran garde ce qui est tapé,
    // et le champ est marqué pour que l'écart soit VU (cf. le handler).
    if (champ === 'nom' && !String(valeur == null ? '' : valeur).trim()) {
        return { refuse: REFUS_NOM_CRITERE };
    }

    // #510 (25 août 2026) — LA SAISIE QUI NE RESTAIT PAS.
    //
    // Cette fonction lisait la collection entière, y changeait une valeur et la
    // réécrivait entière. Or le `change` d'un champ part au BLUR : quitter un
    // champ pour cliquer dans le suivant lance deux enregistrements coup sur
    // coup, qui lisaient le même instantané — le second réécrivait la grille
    // sans la modification du premier, sans erreur et sans message.
    // `db.modifier` sérialise la séquence entière par clé (cf. db.js).
    //
    // ⚠ Le mutateur rend `undefined` pour ANNULER l'écriture : une grille ou un
    // critère introuvable ne doit pas réécrire la collection telle quelle.
    let grilleModifiee = null;
    await modifierEtAnnoncer(cle('grillesTemplates'), (lues) => {
        const grilles = lues || [];
        const grille = grilles.find(g => g.id === grilleId);
        if (!grille || !grille.criteres || !grille.criteres[critereIndex]) return undefined;

        // Mettre à jour le champ (lot 9b : la pondération, par `poserPonderation`)
        if (champ === 'ponderation') poserPonderation(grille.criteres[critereIndex], valeur);
        else grille.criteres[critereIndex][champ] = valeur;
        if (champ === 'type') avecProjectionNeuve(grille.criteres[critereIndex]);   // lot 4, C.3
        grille.dateModification = new Date().toISOString();
        grilleModifiee = grille;
        return grilles;
    }, [], { geste: 'Modifier la grille' });

    if (!grilleModifiee) return { refuse: null };   // grille ou critère introuvable
    const grille = grilleModifiee;

    // FIX (10 jan 2026) : Synchroniser grilleTemplateActuelle pour éviter l'écrasement
    if (grilleTemplateActuelle && grilleTemplateActuelle.id === grilleId) {
        grilleTemplateActuelle = grille;
    }

    if (champ === 'nom') rendreChaineGrille(grille.criteres);   // #1149 : « Critères » compte les critères nommés

    // Recalculer et afficher la pondération totale
    if (champ === 'ponderation') {
        calculerEtAfficherTotalPonderation(grille);
        suivrePointsDAbord(critereIndex, grille.criteres[critereIndex]);
        if (window.atelierAlgo) window.atelierAlgo.suivre(critereIndex, grille.criteres[critereIndex]);   // #1150 : la chaîne et l'aperçu
    }

    return { ok: true };
}

/* ===============================
   GESTION DES SOUS-CRITÈRES
   =============================== */

/**
 * LA LISTE DU FRANÇAIS ÉCRIT (21 oct. 2026, consigne du lot de mots) : celle de Grégoire, la seule
 * définition du code applicatif. Les sous-critères 1 à 10 du critère « Français écrit » de la grille
 * démo « Grille-5 FR-ALGO-20 H26 » (`pack-demo-10.js`), à l'identique, SANS le code 0 : ses grilles
 * n'en ont plus, « Quand la copie ne porte aucun code » le remplace. Le pack garde sa propre copie :
 * c'est une donnée, comme la grille d'un utilisateur (l'égalité est verrouillée par un banc Vitest).
 * Une grille qui porte déjà des sous-critères les garde : seul ce que crée le bouton change.
 */
const LISTE_FRANCAIS_ECRIT = Object.freeze([
    { id: 'sc_1', code: '1', nom: 'Construction syntaxique ou accord du verbe', ponderation: 1,
      retroaction: 'La plupart des erreurs concernent la construction syntaxique (sujet, prédicat, complément de phrase ou autres compléments) ou l\'accord du verbe (accord avec le sujet, conjugaison, etc.). Il arrive que certaines phrases sont incomplètes ou confuses, ou encore que le lien entre le verbe et son sujet soit erroné. Vérifie que chaque phrase a bien un sujet et un verbe (et parfois un complément) en les identifiant dans l\'interligne. Assure-toi qu\'il n\'y a pas trop de compléments (ce qui pourrait rendre la phrase confuse). Vérifie également la conjugaison et l\'accord des verbes en utilisant des tableaux de conjugaison.' },
    { id: 'sc_2', code: '2', nom: 'Subordonnées employées seules', ponderation: 1,
      retroaction: 'La plupart des erreurs sont causées par des subordonnées employées seules. Elles sont construites comme des compléments qui ne se rattachent à aucun prédicat. Relis la phrase pour vérifier sa clarté et assure-toi que chaque subordonnée est rattachée à une phrase principale par un mot de liaison. On peut parfois aussi ajuster la ponctuation pour y remédier.' },
    { id: 'sc_3', code: '3', nom: 'Ponctuation', ponderation: 1,
      retroaction: 'La plupart des erreurs concernent l\'utilisation de la ponctuation. Elle peut être relative au coordonnant, au complément de phrase, au complément du nom, à l\'organisateur textuel, à une énumération (dont la juxtaposition de phrases) ou encore à une citation. La ponctuation fautive vient embrouiller la structure et la clarté des idées. Vérifie les règles de ponctuation pour les différents types de phrases et de propositions. Certaines conjonctions rendent obligatoire l\'usage de la virgule. Utilise des guides de ponctuation pour vérifier cet usage.' },
    { id: 'sc_4', code: '4', nom: 'Groupe du nom', ponderation: 1,
      retroaction: 'La plupart des erreurs concernent l\'accord en genre et en nombre dans le groupe du nom (déterminant, nom, adjectif). Il devient plus difficile de comprendre le lien entre les mots si ces accords ne sont pas faits. Identifie dans l\'interligne le genre et le nombre du nom, puis assure-toi que tous les éléments du groupe concordent.' },
    { id: 'sc_5', code: '5', nom: 'Accord du pronom ou le lien avec son antécédent', ponderation: 1,
      retroaction: 'La plupart des erreurs concernent l\'accord du pronom ou le lien avec son antécédent. Il devient plus difficile de comprendre l\'objet dont on parle ou ce à quoi on fait référence quand il y a de l\'ambiguïté sur ce plan. Relis ta phrase pour clarifier à quoi ou à qui chaque pronom se réfère. Assure-toi qu\'il n\'y a pas d\'autres noms qui pourraient faire écran entre les deux. Vérifie le lien du pronom avec son antécédent et assure-toi que l\'accord est correct.' },
    { id: 'sc_6', code: '6', nom: 'Accord du participe passé', ponderation: 1,
      retroaction: 'La plupart des erreurs concernent l\'accord du participe passé. Révise les règles d\'accord du participe passé avec avoir (accord avec le COD s\'il est placé avant) et avec être (accord avec le sujet). Identifie ces éléments dans l\'interligne, fais des flèches et vérifie les accords.' },
    { id: 'sc_7', code: '7', nom: 'Mots invariables', ponderation: 1,
      retroaction: 'La plupart des erreurs concernent les mots invariables, plus précisément l\'usage de la préposition, de l\'adverbe ou de la conjonction. L\'orthographe de ces mots ne change jamais. Consulte les listes de mots invariables et l\'usage qu\'on en fait. Vérifie surtout le sens de ces mots, car ils sont parfois confondus les uns avec les autres.' },
    { id: 'sc_8', code: '8', nom: 'Déterminant', ponderation: 1,
      retroaction: 'La plupart des erreurs concernent l\'usage du déterminant. Choisis le déterminant approprié en fonction du nom et du contexte, puis vérifie qu\'il concorde en genre et en nombre avec le nom qu\'il accompagne.' },
    { id: 'sc_9', code: '9', nom: 'Vocabulaire', ponderation: 1,
      retroaction: 'La plupart des erreurs concernent le vocabulaire, c\'est-à-dire le sens d\'un mot ou son utilisation dans un certain contexte. L\'utilisation inexacte d\'une citation entre aussi dans cette catégorie. Utilise systématiquement un dictionnaire pour vérifier le sens des mots. Surtout, méfie-toi des synonymes parce qu\'ils renvoient toujours à un contexte très précis qui n\'est peut-être pas celui dans lequel tu écris. Vérifie tes citations en les relisant attentivement dans l\'oeuvre. Évite les anglicismes (dû à, mettre l\'emphase, canceller).' },
    { id: 'sc_10', code: '10', nom: 'Orthographe d\'usage ou éléments de typographie', ponderation: 1,
      retroaction: 'La plupart des erreurs concernent l\'orthographe d\'usage (lettre, chiffre) ou des éléments de typographie (majuscule, minuscule, soulignement, italique, etc.). Relis ton texte et vérifie systématiquement dans le dictionnaire les mots dont l\'orthographe est incertain. Dans le cas de mots étrangers ou de noms de personnages, relis bien ton oeuvre. N\'oublie pas également que les titres d\'oeuvres ou de chapitres requièrent respectivement l\'italique ou le soulignement (les guillemets fonctionnent aussi).' }
].map(Object.freeze));

/**
 * « Partir de la liste du français écrit (codes 1 à 10) » : pose une copie de la liste sur le critère.
 * @param {string} cible - `temp` en création, ou l'ID de la grille
 * @param {number} critereIndex - Index du critère
 */
async function initialiserSousCriteresParDefaut(cible, critereIndex) {
    // #1131 (21 oct. 2026) : `cible`, `temp` en création ou l'id d'une grille enregistrée (`_modifierCritereCible`).
    const critere = await _modifierCritereCible(cible, critereIndex, (c) => {
        c.sousCriteres = LISTE_FRANCAIS_ECRIT.map((sc) => ({ ...sc }));
        // Étape 2a (22 oct. 2026) : la liste du français écrit remplit aussi les deux noms
        // (« erreur », « mot ») — seulement une paire qui n'est pas déjà nommée : des noms écrits restent.
        if (window.enoncesAlgo && c.type === 'algorithmique') {
            const saisis = window.enoncesAlgo.nomsSaisis(c);
            const fr = window.enoncesAlgo.nomsFrancaisEcrit();
            const aPoser = {};
            Object.keys(fr).forEach((k) => { if (!(saisis[k].singulier && saisis[k].pluriel)) aPoser[k] = fr[k]; });
            if (Object.keys(aPoser).length) window.enoncesAlgo.appliquerNoms(c, aPoser);
        }
    });
    if (critere) await _redessinerCible(cible);
}

/**
 * Ajoute un nouveau sous-critère vide à un critère
 * @param {string} cible - `temp` en création, ou l'ID de la grille (#1120, 21 oct. : `_modifierCritereCible`)
 * @param {number} critereIndex - Index du critère
 */
async function ajouterSousCritere(cible, critereIndex) {
    let refus = null, nouvelIndex = -1;
    const critere = await _modifierCritereCible(cible, critereIndex, (c) => {
        const scs = Array.isArray(c.sousCriteres) ? c.sousCriteres : [];
        // 20 oct. : la borne de l'assistant (`MAX_SOUS_CRITERES`), pour tout critère.
        refus = refusAjoutSousCritere(scs.length);
        if (refus) return false;

        // Générer un ID unique et un code par défaut
        c.sousCriteres = scs;
        nouvelIndex = scs.length;

        scs.push({   // ⚠ ancre lue par materiel-lot3a-roles (F.b)
            id: genererIdUnique('SC_'),
            code: codeSousCritereNeuf(scs),
            nom: '',
            ponderation: 1.0,
            retroaction: ''
        });
    });
    if (refus && window.temoinEnregistrement) {
        window.temoinEnregistrement.nonEnregistre(window.raisonPourTemoin(refus), undefined, cle('grillesTemplates'));
    }
    if (!critere) return;

    // Réafficher la grille ; le focus sur le nom du sous-critère neuf (comme « + Ajouter une tranche »).
    await _redessinerCible(cible);
    const champ = [...document.querySelectorAll('#listeCriteres [data-champ="nom"][data-sc-index]')]
        .find(x => x.dataset.critereIndex === String(critereIndex) && x.dataset.scIndex === String(nouvelIndex));
    if (champ) champ.focus();
}

/**
 * Modifie un champ d'un sous-critère
 * @param {string} grilleId - ID de la grille
 * @param {number} critereIndex - Index du critère
 * @param {number} sousCritereIndex - Index du sous-critère
 * @param {string} champ - Nom du champ à modifier
 * @param {any} valeur - Nouvelle valeur
 */
async function modifierSousCritere(cible, critereIndex, sousCritereIndex, champ, valeur) {
    // 20 oct. : la borne de l'assistant (`MAX_NOM`) ; un nom refusé n'écrit rien.
    const refuse = champ === 'nom' ? refusNomSousCritere(valeur) : null;
    if (refuse) return { refuse };
    // ⚠ C'est LE geste de #510 : le `change` d'un champ de sous-critère part au
    // blur, donc au moment précis où l'on clique dans le champ suivant (sérialisé par `_modifierCritereCible`).
    await _modifierCritereCible(cible, critereIndex, (c) => {
        const sc = c.sousCriteres && c.sousCriteres[sousCritereIndex];
        if (!sc) return false;
        sc[champ] = valeur;
    });
    return { refuse: null };
}

/**
 * Supprime un sous-critère
 * @param {string} grilleId - ID de la grille
 * @param {number} critereIndex - Index du critère
 * @param {number} sousCritereIndex - Index du sous-critère
 */
async function supprimerSousCritere(cible, critereIndex, sousCritereIndex) {
    // #1007, lot 2b : un code de catégorie qu'une évaluation a saisi porte des notes (jamais en création).
    const critereLu = _critereLuCible(cible, critereIndex);
    const sousCritereLu = (critereLu && critereLu.sousCriteres && critereLu.sousCriteres[sousCritereIndex]) || null;
    const porteDesNotes = cible !== 'temp' && !!sousCritereLu && _lignePorteDesNotes({ grilleId: cible, critere: critereLu, sousCritereCode: sousCritereLu.code });
    if (porteDesNotes && typeof Codex !== 'undefined' && !(await Codex.proposerAvantSuppression('sousCritere'))) return;
    if (!(await uiDialogues.confirmerAction({ message: 'Supprimer ce sous-critère ?', texteConfirmer: 'Supprimer', variante: 'danger' }))) return;

    const critere = await _modifierCritereCible(cible, critereIndex, (c) => {
        if (!c.sousCriteres) return false;
        // Relu après l'attente : la ligne a changé de place, rien n'est retiré.
        if (!_memeCritere(c, critereLu)) return false;
        const sc = c.sousCriteres[sousCritereIndex];
        if (sousCritereLu && !(sc && sc.code === sousCritereLu.code)) return false;
        c.sousCriteres.splice(sousCritereIndex, 1);
    });
    if (critere) await _redessinerCible(cible);
}

/**
 * Ajoute un nouveau critère à une grille
 * @param {string} grilleId - ID de la grille
 */
async function ajouterCritereGrille(grilleId) {
    let grille = null;
    await modifierEtAnnoncer(cle('grillesTemplates'), (lues) => {
        const grilles = lues || [];
        const g = grilles.find(x => x.id === grilleId);
        if (!g) return undefined;

        // Initialiser le tableau de critères si nécessaire
        if (!g.criteres) {
            g.criteres = [];
        }

        // Créer un nouveau critère avec des valeurs par défaut
        g.criteres.push(avecProjectionNeuve({
            // ⚠⚠ UN CRITÈRE NAÎT AVEC SON IDENTIFIANT (2 septembre 2026, sonde sur les
            // données de Grégoire). Cet éditeur travaille par INDEX et ne s'en apercevait
            // pas ; l'écran d'évaluation, le PDF et la réouverture d'une copie travaillent
            // par IDENTIFIANT : quatre critères sans `id` y devenaient UN SEUL
            // (`eval_undefined`), le niveau choisi sur l'un était lu sur le premier, la note
            // portait ce seul niveau sur leur poids cumulé, et le PDF imprimait la
            // description du premier sous les quatre. Mesuré sur « Grille-5 FR-ALGO A26 » :
            // 4 critères sur 5 sans identifiant, 27 évaluations d'A26 sur cette grille.
            // L'ancien chemin modal (`sauvegarderCritere`, retiré, #1052) posait déjà l'identifiant ; celui-ci
            // l'oubliait. Tarir n'est pas réparer : les grilles déjà écrites gardent leurs
            // critères sans identifiant — voir `scripts/diagnostic-674-criteres-sans-id.js`.
            id: genererIdUnique('CR_'),
            nom: 'Nouveau critère',
            type: typeCritereParDefaut(g),
            ponderation: 0,
            description: '',
            niveauSOLO: niveauSOLOCritereNeuf(observationSOLOActive())   // #1117
        }));

        grille = g;
        return grilles;
    }, [], { geste: 'Modifier la grille' });
    if (!grille) return;

    // Réafficher la liste des critères (calculera automatiquement le total)
    afficherCriteresGrille(grille);

}

/**
 * Supprime un critère d'une grille
 * @param {string} grilleId - ID de la grille
 * @param {number} critereIndex - Index du critère à supprimer
 */
async function supprimerCritereGrille(grilleId, critereIndex) {
    // #1007, lot 2b : un critère qu'une évaluation emploie porte des notes.
    const critereLu = _critereEnBase(grilleId, critereIndex);
    const porteDesNotes = !!critereLu && _lignePorteDesNotes({ grilleId, critere: critereLu });
    if (porteDesNotes && typeof Codex !== 'undefined' && !(await Codex.proposerAvantSuppression('critere'))) return;
    if (!(await uiDialogues.confirmerAction({ message: 'Es-tu sûr de vouloir supprimer ce critère ?', texteConfirmer: 'Supprimer', variante: 'danger' }))) {
        return;
    }

    let grille = null;
    await modifierEtAnnoncer(cle('grillesTemplates'), (lues) => {
        const grilles = lues || [];
        const g = grilles.find(x => x.id === grilleId);
        if (!g || !g.criteres || !g.criteres[critereIndex]) return undefined;
        // Relu après l'attente : la ligne a changé de place, rien n'est retiré.
        if (!_memeCritere(g.criteres[critereIndex], critereLu)) return undefined;

        // Supprimer le critère
        g.criteres.splice(critereIndex, 1);
        g.dateModification = new Date().toISOString();
        grille = g;
        return grilles;
    }, [], { geste: 'Modifier la grille' });
    if (!grille) return;

    // FIX (10 jan 2026) : Synchroniser grilleTemplateActuelle
    if (grilleTemplateActuelle && grilleTemplateActuelle.id === grilleId) {
        grilleTemplateActuelle = grille;
    }

    // Réafficher la liste des critères (calculera automatiquement le total)
    afficherCriteresGrille(grille);

}

function definirGrilleActive(id) {
    MenuSelection.marquer('menuGrilles', id);
}

async function dupliquerGrilleDepuisSidebar(id) {
    let copieCreee = null;
    await modifierEtAnnoncer(cle('grillesTemplates'), (lues) => {
        const grilles = lues || [];
        const grille = grilles.find(g => g.id === id);

        if (!grille) return undefined;

        // ✅ D1 + D4 + D5 (arbitrage du 24 août) — LA COPIE DEVIENT CELLE DE
        // L'UTILISATEUR. Avant, cette voie se contentait d'étaler la source : elle ne
        // posait ni `auteur`, ni `isDemo`, ni `inspireDe`, et gardait `metadata_cc`.
        // Or `BibliothequeUI.estItemDemo` rend vrai sur `isDemo === true` OU sur
        // l'auteur « Demo Labo Codex » — la copie gardait LES DEUX, et
        // `appliquerModeLectureSeuleDemo` désactivait alors tous ses champs :
        // dupliquer un exemple depuis la barre latérale rendait une copie qu'on ne
        // pouvait toujours pas modifier, soit exactement ce que le geste doit débloquer.
        //
        // ⚠⚠ #1298 (19 nov. 2026) — UNE COPIE PROFONDE, PAS UN ÉTALEMENT. `{ ...grille }`
        // donnait à la copie LE MÊME tableau `criteres` que sa source ; IndexedDB, qui
        // enregistre par clonage structuré, gardait ce partage : réécrire un texte de
        // niveau dans la copie le réécrivait dans la source, encore après rechargement.
        // Les identifiants de critères restent ceux de la source (rien ne les régénère :
        // le suivi rapproche par le nom). Banc : `dupliquer-copie-profonde-1298.spec.js`.
        const copie = {
            ...JSON.parse(JSON.stringify(grille)),
            id: genererIdUnique('GRILLE_'),
            nom: nommerCopie(grille.nom, grilles),
            auteur: BibliothequeUI.obtenirAuteurActif(),
            isDemo: false,
            inspireDe: BibliothequeUI.forgerInspireDe(grille),
            verrouille: false
        };
        delete copie.metadata_cc;
        delete copie.auteurOriginal;
        delete copie.idOriginal;   // #586 : la copie ne répond pas à l'identifiant de sa source

        grilles.push(copie);
        copieCreee = copie;
        return grilles;
    }, [], { geste: 'Dupliquer la grille' });

    if (!copieCreee) return;
    const copie = copieCreee;

    await afficherListeGrilles();
    await chargerGrillePourModif(copie.id);

    notifications.succes('Grille "' + copie.nom + '" dupliquée !');
}

async function supprimerGrilleDepuisSidebar(id) {
    // #624 — LA GARDE D'ORPHELINAGE DU 24 AOUT EST CONSERVEE, ET ELLE A MAINTENANT
    // UNE ISSUE.
    //
    // Les cartouches ne vivent pas DANS la grille : elles sont ancrees a part, sous
    // `cartouches_{grilleId}`. Retirer la grille sans toucher a cette cle ne detruit
    // rien — mais plus personne ne peut lire ce qu'elle contient, la barre laterale
    // et la bibliotheque n'enumerant que les cartouches des grilles PRESENTES.
    // Le diagnostic du 24 aout de Gregoire a retrouve « Carte mentale A26 », « Plan
    // de redaction A26 » et « Strategies de lecture A26 » vivantes dans des cles dont
    // la grille avait disparu de son trimestre.
    //
    // Ce chemin avait recu la garde ce jour-la ; deux des quatre ne l'avaient jamais
    // eue. Les quatre passent maintenant par le meme corps, et le refus s'accompagne
    // d'une porte de sortie — « un blocage sans issue n'est pas une garde » (#624).
    await supprimerGrilleAvecPorteDeSortie(id, {
        apres: async () => {
            await afficherListeGrilles();
            document.getElementById('conteneurEditionGrille').classList.add('u-hide');
            // Note: optionsImportExportGrilles supprime en Beta 92
            document.getElementById('accueilGrilles').classList.remove('u-hide');
        }
    });
}

/**
 * Annule l'édition de grille et retourne à l'accueil
 */
/**
 * Lot E1 (D3) — une grille existante s'enregistre toute seule, champ par champ : son
 * pied ne montre que « Fermer ». Une grille en création montre « Créer la grille » :
 * rien n'est écrit avant ce clic.
 * @param {boolean} enCreation
 */
function rendreModeFicheGrille(enCreation) {
    const btnCreer = document.getElementById('btnCreerGrille');
    if (btnCreer) btnCreer.classList[enCreation ? 'remove' : 'add']('u-hide');
}

/**
 * Lot E1 : « ma fiche est en création et porte une saisie » — lu par la question de
 * sortie et par le `beforeunload` communs (`ui-dialogues.js`).
 */
function grilleEnCreationSaisie() {
    const conteneur = document.getElementById('conteneurEditionGrille');
    if (grilleTemplateActuelle || !conteneur || conteneur.classList.contains('u-hide')) return false;
    const nom = document.getElementById('nomGrilleTemplate')?.value?.trim();
    const description = document.getElementById('descriptionGrille')?.value?.trim();
    // #1120 (21 oct.) : des sous-critères ou des tranches saisis en création sont une saisie, comme un nom.
    const criteres = (window.tempCriteres || []).some(c => (c.nom || '').trim() || (c.description || '').trim()
        || (Array.isArray(c.sousCriteres) && c.sousCriteres.length) || (Array.isArray(c.bareme) && c.bareme.length));
    return !!(nom || description || criteres || window.tempTypeGrille);
}
if (window.uiDialogues) window.uiDialogues.declarerFicheEnCreation('grille', grilleEnCreationSaisie);

/** Lot E1 (D3) : « Fermer » (il n'annulait rien) — avec la question, en création. */
async function fermerFicheGrille() {
    if (window.uiDialogues && !(await window.uiDialogues.quitterCreationSiConfirme('grille'))) return;
    annulerFormGrille();
}

/** Lot E1 : ouvrir une autre grille depuis la liste, sans perdre une création en cours. */
async function ouvrirGrilleDepuisListe(id) {
    if (window.uiDialogues && !(await window.uiDialogues.quitterCreationSiConfirme('grille'))) return;
    await chargerGrillePourModif(id);
}

function annulerFormGrille() {
    document.getElementById('conteneurEditionGrille').classList.add('u-hide');
    // Note: optionsImportExportGrilles supprimé en Beta 92
    document.getElementById('accueilGrilles').classList.remove('u-hide');

    // Réinitialiser la grille actuelle ; le menu revient à « Aucune grille ouverte »
    grilleTemplateActuelle = null;
    MenuSelection.marquer('menuGrilles', null);
}

/**
 * Duplique la grille actuellement en édition
 */
async function dupliquerGrilleActive() {
    if (!grilleTemplateActuelle) {
        notifications.info('Aucune grille en cours d\'édition');
        return;
    }
    // ✅ CORRIGÉ (16 mars 2026) : grilleTemplateActuelle est un objet, pas un ID
    // ✅ D10 (arbitrage du 24 août) : `async` + `await`, aligné sur
    // `dupliquerEchelleActive`. Avant, seule des 22 à être synchrone, elle rendait
    // la main AVANT l'écriture — un appelant qui enchaînait lisait l'état d'avant.
    await dupliquerGrilleDepuisSidebar(grilleTemplateActuelle.id);
}

/**
 * Supprime la grille actuellement en édition
 */
async function supprimerGrilleActive() {
    if (!grilleTemplateActuelle) {
        notifications.info('Aucune grille en cours d\'édition');
        return;
    }

    // #624 — PORTE NUE REFERMEE. Ce chemin — le bouton « Supprimer cette grille » de
    // l'editeur — ne verifiait AUCUNE dependance, alors que son jumeau
    // `dupliquerGrilleActive`, six lignes plus haut, delegue deja au chemin commun.
    //
    // ⚠ `marquerToujours` PRESERVE UN BUG LATENT, IL NE LE CORRIGE PAS. Ce chemin
    // appelait `marquerRessourceSupprimee` INCONDITIONNELLEMENT, la ou les trois
    // autres ne le font que pour les gabarits codes en dur. Le tombstone ne sert qu'a
    // empecher les `assurer*()` de reinjecter un gabarit code en dur : pour tout autre
    // identifiant il ne fait qu'enfler `ressourcesSupprimees`, sans effet. Aligner
    // sans le dire changerait un comportement en silence pendant un lot qui n'a pas
    // ca pour objet — on preserve, on inscrit, on traite a part.
    await supprimerGrilleAvecPorteDeSortie(grilleTemplateActuelle.id, {
        marquerToujours: true,
        apres: async () => {
            annulerFormGrille();
            await afficherListeGrilles();
        }
    });
}

/**
 * Sauvegarde complète de la grille (nom + critères)
 * ✅ CORRIGÉ (6 janv. 2026) : passer par sauvegarderGrilleTemplate directement —
 * sauvegarderNomGrille() ne traite que les grilles déjà existantes.
 */
async function sauvegarderGrilleComplete() {
    // ✅ CORRIGÉ : Appeler sauvegarderGrilleTemplate avec await
    // sauvegarderNomGrille() ne fonctionne que pour les grilles existantes
    await sauvegarderGrilleTemplate(false);

    // Récupérer l'ID APRÈS la sauvegarde (pour nouvelles grilles)
    const idSauvegarde = grilleTemplateActuelle?.id;

    // Recharger la liste pour refléter les changements
    await afficherListeGrilles();

    // Réouvrir la grille en mode édition pour qu'elle reste visible
    if (idSauvegarde && typeof chargerGrillePourModif === 'function') {
        setTimeout(() => {
            chargerGrillePourModif(idSauvegarde);
        }, 100);
    }
}

// Export global
window.afficherListeGrilles = afficherListeGrilles;
window.creerNouvelleGrille = creerNouvelleGrille;
window.afficherCriteresTemp = afficherCriteresTemp;
window.texteDePonderation = texteDePonderation;   // 21 oct. 2026 — lu aussi par l'évaluation (« (30 points) » sur une grille en points)
window.modifierCritereTemp = modifierCritereTemp;
window.ajouterCritereTemp = ajouterCritereTemp;
window.supprimerCritereTemp = supprimerCritereTemp;
window.mettreAJourTotalTemp = mettreAJourTotalTemp;
window.etatPonderation = etatPonderation;   // #1149, lot 3a : la règle du total et de la chaîne
window.etapesChaineGrille = etapesChaineGrille;
window.rendreChaineGrille = rendreChaineGrille;
window.deplacerCritereTempHaut = deplacerCritereTempHaut;
window.deplacerCritereTempBas = deplacerCritereTempBas;
window.deplacerCritereGrilleHaut = deplacerCritereGrilleHaut;
window.deplacerCritereGrilleBas = deplacerCritereGrilleBas;
window.chargerGrillePourModif = chargerGrillePourModif;
window.dupliquerGrilleDepuisSidebar = dupliquerGrilleDepuisSidebar;
window.supprimerGrilleDepuisSidebar = supprimerGrilleDepuisSidebar;
window.annulerFormGrille = annulerFormGrille;
window.fermerFicheGrille = fermerFicheGrille;
window.ouvrirGrilleDepuisListe = ouvrirGrilleDepuisListe;
window.rendreAttenduCritere = rendreAttenduCritere;   // lot 3b1 (17 oct.) : exposé pour les bancs
// 18 nov. 2026 (lot `descripteurs-grille`) : les descripteurs de niveau — les deux gestes, puis les fonctions pures (bancs)
window.modifierDescripteurNiveauHandler = modifierDescripteurNiveauHandler;
window.changerEchelleDescripteursHandler = changerEchelleDescripteursHandler;
window.modifierQuestionVerificationHandler = modifierQuestionVerificationHandler;   // 19 nov. (lot `autoevaluation-consignes`)
window.descripteursNiveaux = {
    avecTexte: descripteursAvecTexte, avecEchelle: descripteursAvecEchelle, echelleAffichee: echelleAfficheeDescripteurs,
    avecQuestion: descripteursAvecQuestion, etiquettesSeuils: etiquettesSeuilsDuNiveau,
    TEXTES: TEXTES_DESCRIPTEURS, REFUS: REFUS_DESCRIPTEURS
};
// #1120, lot 1 (20 oct.) : le barème d'un critère analytique — ses gestes (data-action, data-on-change)
window.modifierTrancheBaremeHandler = modifierTrancheBaremeHandler;
// Le critère algorithmique, étape 2a (22 oct.) : les deux noms — le geste, et la fonction (bancs)
window.modifierNomsCritereAlgoHandler = modifierNomsCritereAlgoHandler;
window.modifierNomsCritereAlgo = modifierNomsCritereAlgo;
window.ajouterTrancheBareme = ajouterTrancheBareme;
window.retirerTrancheBareme = retirerTrancheBareme;
window.dupliquerGrilleActive = dupliquerGrilleActive;
window.supprimerGrilleActive = supprimerGrilleActive;
window.sauvegarderGrilleComplete = sauvegarderGrilleComplete;
/* ===============================
   MIGRATION AUTOMATIQUE
   Convertit les anciennes catégories d'erreurs en sous-critères
   =============================== */

/**
 * Migre automatiquement les anciennes catégories d'erreurs vers les sous-critères
 * Exécuté au chargement du module
 */
async function migrerCategoriesVersSousCriteres() {
    // 🆕 #464/CO-11 (21 août 2026) : garde anti-global-nu (jumelle de celle
    // d'assurerEchelleGenerique). Cette migration s'exécute AU PARSE du script,
    // avant que le trimestre actif soit établi — cle() retomberait alors sur la
    // clé GLOBALE nue que #358 interdit de réécrire. Sans effet aujourd'hui
    // (global vide), mais c'est la famille « code dormant qui se réveille ».
    if (cle('grillesTemplates') === 'grillesTemplates') return;
    await db.modifier(cle('grillesTemplates'), (lues) => {
        const grilles = lues || [];
        let nbMigrations = 0;

        grilles.forEach(grille => {
            if (!grille.criteres) return;

            grille.criteres.forEach(critere => {
                // Détecter l'ancienne structure avec categoriesErreurs
                if (critere.categoriesErreurs && critere.categoriesErreurs.length > 0 && !critere.sousCriteres) {

                    // Convertir chaque catégorie en sous-critère
                    critere.sousCriteres = critere.categoriesErreurs.map(cat => ({
                        id: `sc_${cat.code}`,
                        code: cat.code,
                        nom: cat.nom || `Catégorie ${cat.code}`,
                        ponderation: 1.0, // Par défaut, toutes les anciennes catégories valent 1.0
                        retroaction: cat.retroaction || ''
                    }));

                    // Marquer comme migré (garder l'ancienne structure pour compatibilité temporaire)
                    critere._categoriesmigrees = true;

                    nbMigrations++;
                }
            });
        });

        // Rien migré : le mutateur rend `undefined`, aucune écriture.
        if (nbMigrations === 0) return undefined;
        return grilles;
    }, []);
}

// Exécuter la migration au chargement du module
migrerCategoriesVersSousCriteres();

window.modifierCritereGrille = modifierCritereGrille;
window.marquerChampRefuse = marquerChampRefuse;                             // #516 — le refus se VOIT
window.REFUS_NOM_CRITERE = REFUS_NOM_CRITERE;
window.ajouterCritereGrille = ajouterCritereGrille;
window.supprimerCritereGrille = supprimerCritereGrille;
// Exports des fonctions de gestion des sous-critères
window.initialiserSousCriteresParDefaut = initialiserSousCriteresParDefaut;
window.ajouterSousCritere = ajouterSousCritere;
window.modifierSousCritere = modifierSousCritere;
window.supprimerSousCritere = supprimerSousCritere;
window.deplacerSousCritereHaut = deplacerSousCritereHaut;   // §8 f (4 sept. 2026)
window.deplacerSousCritereBas = deplacerSousCritereBas;

/* ===============================
   WRAPPERS DELEGATION (Phase 5)
   =============================== */

/** Handler délégué pour modifierCritereTemp(index, champ, valeur) */
function modifierCritereTempHandler(el) {
    var index = parseInt(el.dataset.critereIndex);
    var champ = el.dataset.champ;
    var valeur = el.hasAttribute('data-parse-int') ? parseInt(el.value) : el.value;
    modifierCritereTemp(index, champ, valeur);
}

/**
 * #667 — Handlers du bloc « formule » du gabarit.
 *
 * Ils passent tous par `formulesAlgo.appliquerAuCritere`, jamais par une
 * écriture directe de champ : c'est lui qui borne les valeurs, pose les défauts
 * déclarés du modèle et tient à jour le miroir `facteurNormalisation`.
 *
 * Ils re-rendent l'écran parce que changer de modèle change les paramètres à
 * afficher ET le texte de la formule. Le déclencheur est `change` (au blur),
 * pas `input` : personne ne perd le focus en cours de frappe.
 */
/**
 * #668 — Écrit le modèle de projection, ses paramètres et ses paliers sur un
 * critère ENREGISTRÉ, en UNE seule écriture.
 *
 * Même raison qu'au #667 : trois écritures séparées laisseraient, entre deux,
 * une grille dont les paliers ne correspondent pas à leur modèle.
 */
async function modifierProjectionCritereGrille(grilleId, critereIndex, muter) {
    let grilleModifiee = null;
    await modifierEtAnnoncer(cle('grillesTemplates'), (lues) => {
        const grilles = lues || [];
        const grille = grilles.find(g => g.id === grilleId);
        if (!grille || !grille.criteres || !grille.criteres[critereIndex]) return undefined;
        if (muter(grille.criteres[critereIndex]) === false) return undefined;
        grille.dateModification = new Date().toISOString();
        grilleModifiee = grille;
        return grilles;
    }, [], { geste: 'Modifier la grille' });

    if (!grilleModifiee) return null;
    if (grilleTemplateActuelle && grilleTemplateActuelle.id === grilleId) {
        grilleTemplateActuelle = grilleModifiee;
    }
    return grilleModifiee;
}

/**
 * #668 — Les paliers d'un critère MIGRÉ ne sont pas encore écrits : ils vivent
 * dans le registre, par migration à la lecture. Le premier geste d'édition doit
 * donc les matérialiser sur le critère — sinon l'utilisateur modifierait une
 * liste qui n'existe pas, et son geste se perdrait sans un mot.
 *
 * C'est la SEULE écriture que ce chantier provoque sur des données existantes,
 * et elle est déclenchée par un geste explicite, jamais en masse.
 */
function _paliersEditablesDuCritere(critere) {
    const p = window.projectionAlgo.normaliser(critere);
    return p.paliers.map((x) => Object.assign({}, x));
}

function _appliquerPaliers(critere, paliers) {
    const p = window.projectionAlgo.normaliser(critere);
    window.projectionAlgo.appliquerAuCritere(critere, p.modeleId, p.params, paliers);
}

/**
 * Ce qu'un champ de palier vaut, selon sa nature.
 *
 * #790 — les deux handlers lisaient `el.value` sans exception. Une case à cocher
 * y répond « on » quoi qu'il arrive : décocher n'aurait rien décoché. Un seul
 * lecteur pour les deux, plutôt que la même condition écrite deux fois.
 */
function _valeurChampPalier(el) {
    return (el && el.type === 'checkbox') ? !!el.checked : (el ? el.value : '');
}

/** Le refus d'un seuil : en pourcentage (la table du lot 3a), ou en ratio (un champ d'avant). */
function _refusSeuil(el) {
    return (el && el.dataset && el.dataset.champ === 'seuilPourcent' && window.atelierAlgo)
        ? window.atelierAlgo.TEXTES.cas.seuilRefuse : 'Le seuil doit être un nombre supérieur à zéro.';
}

/**
 * Le gabarit se redessine à chaque modification enregistrée (au `change`, quand le champ perd le focus) : le
 * champ où le focus est PARTI se perdrait au redessin. Lot 3a, piège 3 : on le rend, par son `id` (les champs
 * de la table des paliers en portent un), le curseur au bout.
 */
async function _redessinerEnGardantLeFocus(cible) {
    const actif = document.activeElement;
    const id = (actif && actif.id && actif.closest && actif.closest('#listeCriteres')) ? actif.id : '';
    // Étape 4a (piège 6, mesuré sous WebKit le 27 oct.) : le redessin faisait sauter la page de 250 px — le champ
    // rendu par `focus()` était ramené dans la vue après que la liste, réécrite, eut changé de hauteur. La position
    // est gardée, et le focus rendu sans défilement.
    const y = window.scrollY;
    await _redessinerCible(cible);
    if (!id) return;
    const x = document.getElementById(id);
    if (!x) return;
    try { x.focus({ preventScroll: true }); } catch (e) { x.focus(); }
    if (window.scrollY !== y) window.scrollTo(window.scrollX, y);
    if (typeof x.value === 'string') { const n = x.value.length; try { x.setSelectionRange(n, n); } catch (e) { /* champ sans sélection */ } }
}

function _muterPalier(critere, index, champ, valeur) {
    const paliers = _paliersEditablesDuCritere(critere);
    if (!paliers[index]) return false;
    if (champ === 'seuilPourcent') {
        // Lot 3a : le seuil se SAISIT en pourcentage de la limite (virgule ou point, arrondi au dixième) et
        // s'enregistre comme avant, en ratio. ≤ 0 ou illisible : le geste est refusé, rien n'est écrit.
        const r = window.projectionAlgo.ratioDuPourcent(valeur);
        if (r === null) return false;
        paliers[index].ratioMax = r;
    } else if (champ === 'ratioMax') {
        const n = parseFloat(valeur);
        // Un seuil illisible n'est pas « zéro » : on refuse le geste plutôt que
        // de déplacer un palier vers une valeur que personne n'a voulue.
        if (isNaN(n) || n <= 0) return false;
        paliers[index].ratioMax = n;
    } else if (champ === 'leveSignalement') {
        // #790 — le seul champ BOOLÉEN d'un palier. Les deux handlers passent
        // `el.checked` pour lui et `el.value` pour les autres ; le `String(valeur)`
        // de la branche générale en aurait fait la chaîne « false », qui est vraie.
        paliers[index].leveSignalement = (valeur === true || valeur === 'true');
        // Lot 3 des seuils : décocher reprend le niveau. Recocher ne fait pas revenir un choix oublié.
        if (!paliers[index].leveSignalement) delete paliers[index].niveauSignalement;
    } else if (champ === 'niveauSignalement') {
        if (valeur === '2' || valeur === '3') paliers[index].niveauSignalement = Number(valeur);
        else delete paliers[index].niveauSignalement;
    } else {
        paliers[index][champ] = String(valeur);
    }
    _appliquerPaliers(critere, paliers);
    return true;
}

function modifierParamProjectionTempHandler(el) {
    var index = parseInt(el.dataset.critereIndex);
    if (!window.tempCriteres || !window.tempCriteres[index]) return;
    var critere = window.tempCriteres[index];
    var p = window.projectionAlgo.normaliser(critere);
    var params = Object.assign({}, p.params);
    params[el.dataset.paramCle] = el.value;
    window.projectionAlgo.appliquerAuCritere(critere, p.modeleId, params, critere.paliersProjection);
    _redessinerEnGardantLeFocus('temp');
}

function modifierPalierProjectionTempHandler(el) {
    var index = parseInt(el.dataset.critereIndex);
    if (!window.tempCriteres || !window.tempCriteres[index]) return;
    if (_muterPalier(window.tempCriteres[index], parseInt(el.dataset.palierIndex), el.dataset.champ, _valeurChampPalier(el)) === false) {
        if (typeof marquerChampRefuse === 'function') marquerChampRefuse(el, _refusSeuil(el));
        return;
    }
    _redessinerEnGardantLeFocus('temp');
}

/**
 * Lot 3a (26 oct. 2026) — « Fixer une limite » / « Retirer la limite » remplacent le menu « Modèle de
 * projection ». Le registre décide de ce que chacun écrit (`projectionAlgo.fixerLimite`, `retirerLimite`) :
 * retirer GARDE ce qui est écrit, fixer le retrouve ; un critère neuf part de champs vides et des paliers du
 * 25 oct. Mêmes cibles que les autres gestes du critère (`temp`, ou une grille enregistrée).
 */
async function fixerLimiteAlgo(cible, index) {
    const ecrit = await _modifierCritereCible(cible, index, (c) => {
        if (c.type !== 'algorithmique') return false;
        window.projectionAlgo.fixerLimite(c);
    });
    if (ecrit) await _redessinerCible(cible);
}

async function retirerLimiteAlgo(cible, index) {
    const ecrit = await _modifierCritereCible(cible, index, (c) => {
        if (c.type !== 'algorithmique') return false;
        window.projectionAlgo.retirerLimite(c);
    });
    if (ecrit) await _redessinerCible(cible);
}

/**
 * « Reprendre une de tes collections… » (lot 3a ; lot B du 5 sept. pour le geste) : la collection se COPIE
 * dans le critère, paliers et limite compris ; un id disparu entre le rendu et le choix n'écrit rien.
 */
async function reprendreCollectionProjectionHandler(el) {
    const cible = el.dataset.grilleId;
    const index = parseInt(el.dataset.critereIndex);
    const id = el.value;
    if (!id) return;
    const c = window.collectionsProjection.obtenir(id);
    let appliquee = false;
    await _modifierCritereCible(cible, index, (critere) => {
        appliquee = window.collectionsProjection.appliquer(critere, id);
        return appliquee ? undefined : false;
    });
    if (!appliquee) _direCollectionDisparue();
    else if (c && typeof notifications !== 'undefined' && notifications.info) {
        notifications.info(window.atelierAlgo.TEXTES.cas.collectionCopiee(c.nom));
    }
    await _redessinerCible(cible);
}

async function modifierParamProjectionGrilleHandler(el) {
    var grilleId = el.dataset.grilleId;
    var index = parseInt(el.dataset.critereIndex);
    var cleParam = el.dataset.paramCle;
    var valeur = el.value;
    await modifierProjectionCritereGrille(grilleId, index, function(critere) {
        var p = window.projectionAlgo.normaliser(critere);
        var params = Object.assign({}, p.params);
        params[cleParam] = valeur;
        window.projectionAlgo.appliquerAuCritere(critere, p.modeleId, params, critere.paliersProjection);
    });
    await _redessinerEnGardantLeFocus(grilleId);
}

/* ---------------------------------------------------------------------
   #581 — Les énoncés d'un critère algorithmique
   --------------------------------------------------------------------- */

function _enoncesEditesDepuis(critere, cleModifiee, valeur) {
    // ⚠ ON REPART DES TEXTES RENDUS, PAS DE `critere.enonces`. Un critère
    // migré n'a rien d'écrit : ses textes vivent dans le registre. Sans cette
    // lecture, le premier geste d'édition effacerait les trois autres zones.
    var e = window.enoncesAlgo.normaliser(critere);
    var textes = Object.assign({}, e.enonces);
    if (cleModifiee) textes[cleModifiee] = String(valeur);
    return textes;
}

function modifierModeleEnoncesTempHandler(el) {
    var index = parseInt(el.dataset.critereIndex);
    if (!window.tempCriteres || !window.tempCriteres[index]) return;
    // ⚠ CE QUI A ÉTÉ RÉDIGÉ SURVIT — voir `enoncesRediges`. Les zones restées
    // au défaut prennent celui du nouveau modèle ; les phrases écrites à la
    // main restent. Changer de modèle ne détruit donc rien qu'on n'ait voulu.
    var critere = window.tempCriteres[index];
    window.enoncesAlgo.appliquerAuCritere(critere, el.value,
        window.enoncesAlgo.enoncesRediges(critere));
    afficherCriteresTemp();
}

/**
 * Le texte troué, étape 1 (3 septembre 2026) — l'ÉCRITURE d'une zone, sans son
 * rendu. Deux gestes y passent : la frappe (`change`, qui re-rend ensuite,
 * comme tout le gabarit) et la pose d'un repère (`insererRepereEnonce`, qui ne
 * re-rend PAS — le curseur doit survivre au clic, voir là-bas).
 */
function _ecrireTexteEnonceTemp(index, cleEnonce, valeur) {
    if (!window.tempCriteres || !window.tempCriteres[index]) return false;
    var critere = window.tempCriteres[index];
    var e = window.enoncesAlgo.normaliser(critere);
    window.enoncesAlgo.appliquerAuCritere(critere, e.modeleId,
        _enoncesEditesDepuis(critere, cleEnonce, valeur));
    return true;
}

function _ecrireTexteEnonceGrille(grilleId, index, cleEnonce, valeur) {
    return modifierProjectionCritereGrille(grilleId, index, function(critere) {
        var e = window.enoncesAlgo.normaliser(critere);
        window.enoncesAlgo.appliquerAuCritere(critere, e.modeleId,
            _enoncesEditesDepuis(critere, cleEnonce, valeur));
    });
}

function modifierTexteEnonceTempHandler(el) {
    var index = parseInt(el.dataset.critereIndex);
    if (!_ecrireTexteEnonceTemp(index, el.dataset.enonceCle, el.value)) return;
    afficherCriteresTemp();
}

async function modifierModeleEnoncesGrilleHandler(el) {
    var grilleId = el.dataset.grilleId;
    var index = parseInt(el.dataset.critereIndex);
    var valeur = el.value;
    await modifierProjectionCritereGrille(grilleId, index, function(critere) {
        // Même règle que côté temp : la prose rédigée survit au changement.
        window.enoncesAlgo.appliquerAuCritere(critere, valeur,
            window.enoncesAlgo.enoncesRediges(critere));
    });
    // ⚠ obtenirGrilleParId est ASYNC (#466/CO-21) : sans await, le renderer
    // reçoit une Promise et affiche « Aucun critère défini ».
    afficherCriteresGrille(await obtenirGrilleParId(grilleId));
}

async function modifierTexteEnonceGrilleHandler(el) {
    var grilleId = el.dataset.grilleId;
    var index = parseInt(el.dataset.critereIndex);
    await _ecrireTexteEnonceGrille(grilleId, index, el.dataset.enonceCle, el.value);
    afficherCriteresGrille(await obtenirGrilleParId(grilleId));
}

/**
 * Le texte troué, étape 1 — un clic sur un bloc le pose dans sa zone, au
 * curseur. `data-action="insererRepereEnonce"`, sans paramètre : le
 * dispatcher de main.js passe le bouton.
 *
 * ↻ Étape 2b (22 oct. 2026) — LE BOUTON EST UN BLOC DE LA PALETTE DU CRITÈRE, et
 * sa zone est la CIBLE de la palette : celle où est le curseur, sinon la dernière
 * visitée depuis le rendu (`ciblerPaletteAlgo`). Sans cible, rien ne se pose. Un
 * bloc que la zone n'offre pas (`paletteAlgo.reperesDeZone`) ne pose rien non plus :
 * la palette le montre inactif, la pose le refuse quand même.
 *
 * ⚠ LA ZONE N'EST PAS RE-RENDUE, ET C'EST LE POINT. Les autres gestes du
 * gabarit re-rendent tout le bloc après l'écriture ; ici, le rendu détruirait
 * la zone que l'enseignant·e est en train d'écrire, et son curseur avec. La
 * valeur est posée dans la zone, le curseur remis après le bloc, et
 * l'écriture part derrière — même chemin que la frappe, sans le rendu. Le
 * `change` qui suivra, à la sortie de la zone, réécrira la même valeur.
 *
 * ⚠ LE CURSEUR N'A DE SENS QU'UNE FOIS LA ZONE VISITÉE. Une zone fraîchement
 * rendue répond (0, 0) à `selectionStart`, et y poser un bloc le mettrait en
 * tête de phrase. Sans visite depuis le rendu (`data-curseur-vu`, posé au
 * focus et emporté par tout re-rendu), le bloc s'ajoute à la fin.
 */
function insererRepereEnonce(el) {
    if (typeof window.enoncesAlgo === 'undefined' || typeof window.paletteAlgo === 'undefined') return;
    var palette = (el && typeof el.closest === 'function') ? el.closest('.palette-algo') : null;
    var zone = palette ? _zoneCibleDeLaPalette(palette) : null;
    if (!zone) return;
    // La pose est commune (`insererRepere`) ; la palette qu'on lui donne est ce que la zone offre.
    var offerts = window.paletteAlgo.reperesDeZone(_critereDeLaZone(zone), zone.dataset);   // étape 4c : ses calculs
    if (!offerts.some(function(r) { return r.jeton === el.dataset.jeton; })) return;
    var estPalier = zone.dataset.palierIndex !== undefined;

    // Étape 3 (5 sept. 2026) : quand la zone porte une VUE (composeur-badges), le
    // caret vient de la vue, en positions de texte ; le texte reste `zone.value`.
    var vue = _vueBadgesDe(zone);
    var visitee = zone.dataset.curseurVu === '1';
    var debut = visitee ? zone.selectionStart : zone.value.length;
    var fin = visitee ? zone.selectionEnd : zone.value.length;
    if (vue) {
        var c = visitee ? window.composeurBadges.curseur(vue) : null;
        debut = c ? c.debut : zone.value.length;
        fin = c ? c.fin : zone.value.length;
    }
    var r = window.enoncesAlgo.insererRepere(zone.value, debut, fin, el.dataset.jeton, offerts);
    if (!r) return;

    zone.value = r.texte;
    zone.dataset.curseurVu = '1';
    if (vue) {
        // La vue se redessine depuis le texte et replace le caret après le bloc ; ce
        // qu'elle écrira au `focusout` est déjà ce que la donnée porte.
        zone.dataset.composeurEcrit = r.texte;
        try { vue.focus({ preventScroll: true }); } catch (err) { /* rien : le bloc est posé */ }
        window.composeurBadges.ecrire(vue, r.texte, r.curseur);
    } else {
        try {
            zone.focus({ preventScroll: true });
            zone.setSelectionRange(r.curseur, r.curseur);
        } catch (err) {
            // Un moteur sans setSelectionRange sur un textarea : le bloc est
            // posé quand même, seul le curseur n'est pas replacé.
        }
    }

    var index = parseInt(zone.dataset.critereIndex);
    if (zone.dataset.tableCas !== undefined) {
        // Lot 3b : le texte d'un cas, par le même geste que sa frappe (`tablesCasAlgo.ecrireTexte`), sans le rendu.
        var x = _gesteTableCas(zone);
        _ecrireTableCas(x, function(c) { return window.tablesCasAlgo.ecrireTexte(c, x.table, x.cas, r.texte); })
            .then(function(c) { if (c && window.atelierAlgo) window.atelierAlgo.suivre(index, c); })
            .catch(function(err) { console.warn('[tables de cas] le bloc est à l\'écran mais pas enregistré :', err); });
        return;
    }
    if (estPalier) {
        // Même chemin d'écriture que la frappe dans la zone (`_muterPalier`,
        // qui matérialise les paliers d'un critère migré au premier geste),
        // sans le rendu — le curseur doit survivre au clic, comme pour les énoncés.
        var palierIndex = parseInt(zone.dataset.palierIndex);
        var champ = zone.dataset.champ;
        if (zone.dataset.grilleId) {
            modifierProjectionCritereGrille(zone.dataset.grilleId, index, function(critere) {
                return _muterPalier(critere, palierIndex, champ, r.texte);
            }).then(_suivreAtelier(index)).catch(function(err) {
                console.warn('[paliers] le bloc est à l\'écran mais pas enregistré :', err);
            });
        } else if (window.tempCriteres && window.tempCriteres[index]) {
            _muterPalier(window.tempCriteres[index], palierIndex, champ, r.texte);
            _suivreAtelier(index)({ criteres: window.tempCriteres });
        }
        return;
    }
    var cleEnonce = zone.dataset.enonceCle;
    if (zone.dataset.grilleId) {
        _ecrireTexteEnonceGrille(zone.dataset.grilleId, index, cleEnonce, r.texte)
            .then(_suivreAtelier(index))
            .catch(function(err) {
                console.warn('[énoncés] le bloc est à l\'écran mais pas enregistré :', err);
            });
    } else if (_ecrireTexteEnonceTemp(index, cleEnonce, r.texte)) {
        _suivreAtelier(index)({ criteres: window.tempCriteres });
    }
}

/** #1150 — le bloc posé sans redessin : la chaîne et « Ce que l'élève lira » suivent le critère écrit (la grille rendue). */
function _suivreAtelier(index) {
    return function(grille) {
        if (window.atelierAlgo && grille && grille.criteres && grille.criteres[index]) window.atelierAlgo.suivre(index, grille.criteres[index]);
        return grille;
    };
}

/* ===============================
   LA PHRASE QU'ON VIENT DE TOUCHER SURVIT AU REDESSIN (24 déc. 2026, trouvé en cherchant #1365)
   ===============================
   Quitter une phrase modifiée fait partir son `change` : le critère s'écrit, puis se redessine EN ENTIER. La phrase
   qu'on venait de toucher pour continuer était remplacée par une neuve, le curseur retombait sur la page, et ce qu'on
   tapait partait dans le vide : il fallait toucher une seconde fois (mesuré sous WebKit et Chromium, à chaque passage).
   Le redessin retient donc la zone où l'on est (ou celle qu'on vient de toucher, quand le redessin passe AVANT que le
   focus n'y arrive : c'est le cas d'une grille pas encore enregistrée, redessinée dans le `focusout` même), puis lui
   rend le focus, le curseur, et ce qu'on y avait déjà tapé. Rien n'est écrit en base ici : le texte rendu à la zone
   partira par son propre `change`, quand on la quittera. */
var _dernierToucherDeZoneAlgo = null;
if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
    document.addEventListener('pointerdown', function(e) {
        var z = _zoneDeFocus(e.target);
        _dernierToucherDeZoneAlgo = (z && _estZoneAlgo(z)) ? { zone: z, quand: Date.now() } : null;
    }, true);
}

function _zonesAlgoDe(container) {
    return Array.prototype.slice.call(container.querySelectorAll('textarea[data-enonce-cle], textarea[data-palier-index], textarea[data-table-cas]'));
}

/** Ce qui dit qu'une zone d'après le redessin est bien celle d'avant : ses attributs, hors ceux que l'écran pose en chemin. */
function _signatureDeZoneAlgo(zone) {
    var d = Object.assign({}, zone.dataset);
    delete d.composeur; delete d.composeurEcrit; delete d.curseurVu;
    return JSON.stringify(Object.keys(d).sort().map(function(k) { return [k, d[k]]; }));
}

/** Avant le redessin : la zone où est le curseur, sinon celle qu'on vient de toucher (moins d'une seconde). */
function _retenirLaZoneEnCours(container) {
    if (!container || typeof document === 'undefined') return null;
    var zone = _zoneDeFocus(document.activeElement);
    var auFocus = !!(zone && _estZoneAlgo(zone) && container.contains(zone));
    if (!auFocus) {
        var t = _dernierToucherDeZoneAlgo;
        zone = (t && Date.now() - t.quand < 1000 && container.contains(t.zone)) ? t.zone : null;
    }
    if (!zone) return null;
    var vue = _vueBadgesDe(zone);
    var memo = { rang: _zonesAlgoDe(container).indexOf(zone), signature: _signatureDeZoneAlgo(zone), auFocus: auFocus, texte: null, curseur: null };
    if (auFocus && vue) {
        // Seulement ce qui est tapé et PAS ENCORE PARTI. Un texte déjà parti est en base : le rendre remettrait, par-dessus,
        // une version dépassée quand la base a changé autrement que par cette zone (trouvé à l'assemblage de la 1.300.0,
        // banc `critere-algorithmique-tables-de-cas-3b` sous Chromium : le texte d'un cas revenait à sa version d'avant).
        var tape = window.composeurBadges.lire(vue);
        memo.texte = (tape !== (zone.dataset.composeurEcrit || '')) ? tape : null;
        memo.curseur = window.composeurBadges.curseur(vue);
    } else if (auFocus) {
        memo.curseur = { debut: zone.selectionStart, fin: zone.selectionEnd };
    }
    return memo;
}

/** Le curseur (et le texte déjà tapé) revient dans une zone qui vient de reprendre le focus. */
function _rendreCurseurEtTexte(zone, vue, memo) {
    if (!vue) {
        if (memo.curseur && typeof zone.setSelectionRange === 'function') zone.setSelectionRange(memo.curseur.debut, memo.curseur.fin);
        return;
    }
    var fin = memo.curseur ? memo.curseur.fin : null;
    if (memo.texte !== null && memo.texte !== zone.value) {
        window.composeurBadges.ecrire(vue, memo.texte, fin === null ? memo.texte.length : fin);
        zone.value = memo.texte;   // `data-composeur-ecrit` garde la valeur de la base : le `change` partira à la sortie
    } else {
        window.composeurBadges.placerCaret(vue, fin === null ? window.composeurBadges.lire(vue).length : fin);
    }
}

/** Le focus est-il allé ailleurs, à dessein, pendant le redessin ? */
function _focusAlleAilleurs(zone) {
    var actif = document.activeElement;
    return !!(actif && actif !== document.body && document.contains(actif) && _zoneDeFocus(actif) !== zone);
}

/** Après le redessin : le focus, le curseur et le texte déjà tapé reviennent à la zone de même rang, si c'est bien la même. */
function _rendreLaZoneEnCours(container, memo) {
    if (!memo || memo.rang < 0) return;
    var poser = function() {
        var zone = _zonesAlgoDe(container)[memo.rang];
        if (!zone || _signatureDeZoneAlgo(zone) !== memo.signature || _focusAlleAilleurs(zone)) return;
        var vue = _vueBadgesDe(zone);
        var cible = vue || zone;
        if (cible.offsetParent === null) return;   // son étape est repliée : rien à rendre
        try { cible.focus({ preventScroll: true }); } catch (err) { return; }
        _rendreCurseurEtTexte(zone, vue, memo);
        zone.dataset.curseurVu = '1';
    };
    // Touchée mais pas encore au focus : le navigateur finit d'abord son geste (il vise la zone d'avant, retirée).
    if (memo.auFocus) poser(); else setTimeout(poser, 0);
}

/** La vue (composeur-badges) posée sur une zone, s'il y en a une. */
function _vueBadgesDe(zone) {
    return (typeof window.composeurBadges !== 'undefined' && typeof window.composeurBadges.vueDe === 'function')
        ? window.composeurBadges.vueDe(zone) : null;
}

/** Le `<textarea>` qu'un élément focalisé représente : lui-même, ou celui de sa vue (étape 3). */
function _zoneDeFocus(el) {
    if (!el) return null;
    if (el.tagName === 'TEXTAREA') return el;
    if (typeof window.composeurBadges !== 'undefined' && typeof window.composeurBadges.textareaDe === 'function') {
        var vue = (typeof el.closest === 'function') ? el.closest('.composeur-badges') : null;
        if (vue) return window.composeurBadges.textareaDe(vue);
    }
    return null;
}

/** Une zone d'écriture du gabarit algorithmique : un énoncé, l'une des deux zones d'un palier, le texte d'un cas (lot 3b). */
function _estZoneAlgo(zone) {
    return !!(zone && zone.tagName === 'TEXTAREA' && zone.dataset
        && (zone.dataset.enonceCle !== undefined || zone.dataset.palierIndex !== undefined || zone.dataset.tableCas !== undefined));
}

/** La palette du gabarit qui contient une zone, s'il y en a une. */
function _paletteDeZone(zone) {
    var gabarit = (zone && typeof zone.closest === 'function') ? zone.closest('.gabarit-algo') : null;
    return gabarit ? gabarit.querySelector('.palette-algo') : null;
}

/**
 * La cible d'une palette : la zone de SON gabarit où est le curseur, sinon la dernière
 * visitée depuis le rendu (`ciblerPaletteAlgo`), sinon aucune.
 */
/** Étape 4c — le critère d'une zone : celui de son atelier (`atelierAlgo.monter`), pour les blocs de SES calculs. */
function _critereDeLaZone(zone) {
    var atelier = (zone && typeof zone.closest === 'function') ? zone.closest('.gabarit-algo[data-atelier-algo]') : null;
    return (atelier && atelier._critere) || null;
}

function _zoneCibleDeLaPalette(palette) {
    var actif = _zoneDeFocus((typeof document !== 'undefined') ? document.activeElement : null);
    if (_estZoneAlgo(actif) && _paletteDeZone(actif) === palette) return actif;
    var visitee = palette._zoneCible || null;
    return (visitee && _paletteDeZone(visitee) === palette) ? visitee : null;
}

/**
 * Une zone devient la cible de la palette de son critère : la palette la nomme, active les
 * blocs que la zone offre, et montre les autres inactifs, avec leur mention. Touche les
 * attributs de la palette, jamais le gabarit : rien n'est re-rendu, le curseur reste.
 * ↻ Retouches (22 oct., 21 h 51) : un bloc inactif se réduit à son nom (`styles.css`) — sa
 * mention passe dans son `title` ; un groupe sans bloc offert est marqué `data-vide` (la palette
 * compacte le cache) ; puis la palette va où elle doit être (`placerPaletteAlgo`).
 */
function ciblerPaletteAlgo(palette, zone) {
    if (!palette || !zone || typeof window.paletteAlgo === 'undefined') return;
    // Lot 3a (26 oct. 2026) : la zone se mesure AVANT que la palette ne change — ses blocs paraissent (avec leur
    // valeur) et la font grandir là où elle est ; mesurée après, la compensation n'en voyait que le déplacement
    // (la zone touchée sautait de 420 px, iPad portrait, mesuré).
    var repere = _vueBadgesDe(zone) || zone;
    var avant = (typeof repere.getBoundingClientRect === 'function') ? repere.getBoundingClientRect().top : null;
    var T = window.paletteAlgo.TEXTES;
    var offerts = {};
    window.paletteAlgo.reperesDeZone(_critereDeLaZone(zone), zone.dataset).forEach(function(r) { offerts[r.jeton] = true; });
    palette._zoneCible = zone;
    palette.dataset.cible = zone.dataset.nomZone || '';
    var ligne = palette.querySelector('.palette-algo-cible');
    if (ligne) ligne.textContent = T.dans(zone.dataset.nomZone || '');
    palette.querySelectorAll('.palette-algo-bloc').forEach(function(b) {
        if (offerts[b.dataset.jeton]) {
            b.removeAttribute('aria-disabled');
            delete b.dataset.horsZone;
            b.title = _aideDuBloc(b);
        } else {
            b.setAttribute('aria-disabled', 'true');
            b.dataset.horsZone = '1';
            b.title = T.inactif;
        }
    });
    palette.querySelectorAll('.palette-algo-groupe').forEach(function(g) {
        if (g.querySelector('.palette-algo-bloc:not([data-hors-zone])')) delete g.dataset.vide;
        else g.dataset.vide = '1';
    });
    placerPaletteAlgo(palette, zone, avant);
}

/**
 * #1150, lot 4 — la palette n'a plus de cible : l'étape qui portait sa zone s'est fermée. Elle revient à son
 * état rendu (l'invitation, chaque bloc inactif avec son aide) et à sa place, en tête de l'atelier, si elle
 * avait suivi sa zone sous le seuil. Rien n'est re-rendu.
 */
function deciblerPaletteAlgo(palette) {
    if (!palette || typeof window.paletteAlgo === 'undefined') return;
    palette._zoneCible = null;
    delete palette.dataset.cible;
    var ligne = palette.querySelector('.palette-algo-cible');
    if (ligne) ligne.textContent = window.paletteAlgo.TEXTES.invitation;
    palette.querySelectorAll('.palette-algo-bloc').forEach(function(b) {
        b.setAttribute('aria-disabled', 'true');
        delete b.dataset.horsZone;
        b.title = _aideDuBloc(b);
    });
    palette.querySelectorAll('.palette-algo-groupe').forEach(function(g) { delete g.dataset.vide; });
    var atelier = palette.closest('.gabarit-algo') ? palette.closest('.gabarit-algo').querySelector('.gabarit-algo-atelier') : null;
    if (atelier && atelier.firstElementChild !== palette) atelier.insertBefore(palette, atelier.firstElementChild);
}

/** L'aide d'un bloc telle que son `title` la donne : l'aide, puis la précision s'il en a une. */
function _aideDuBloc(b) {
    var texte = function(sel) { var s = b.querySelector(sel); return s ? s.textContent.trim() : ''; };
    return [texte('.palette-algo-bloc-aide'), texte('.palette-algo-bloc-precision')].filter(Boolean).join(' ');
}

/**
 * La palette est-elle COMPACTE ? C'est la requête de conteneur de `styles.css` qui en décide (le
 * gabarit sous 754 px) ; elle le dit par `--palette-algo-compacte` — le seuil n'est écrit qu'une fois.
 */
function _paletteCompacte(palette) {
    if (typeof getComputedStyle !== 'function') return false;
    return getComputedStyle(palette).getPropertyValue('--palette-algo-compacte').trim() === '1';
}

/**
 * Retouche 1 de la relecture (22 oct., 21 h 51) — OÙ EST LA PALETTE. Au-dessus du seuil : à sa
 * place, sur le côté (premier enfant de `.gabarit-algo-atelier`). Sous le seuil : JUSTE AU-DESSUS
 * de la zone qu'on écrit — de la rangée des deux zones d'un palier, du champ d'un énoncé — et elle
 * la suit d'une zone à l'autre. C'est le MÊME élément, déplacé : rien n'est re-rendu, rien ne se
 * duplique, et le focus reste dans la zone (la palette ne le contient jamais).
 *
 * ⚠ LA ZONE DESCEND de la hauteur de la palette quand celle-ci arrive au-dessus d'elle (ou monte,
 * quand elle quitte une zone plus haute). WebKit ne compense pas — mesuré au banc, la zone sautait
 * de la hauteur de la palette ; on rend au défilement l'écart mesuré, pour que la zone reste sous
 * le doigt. Chrome compense de lui-même (ancrage du défilement) : l'écart mesuré après coup y est
 * nul, et rien n'est rendu deux fois (mesuré au banc dans les deux moteurs, 22 oct.).
 */
function placerPaletteAlgo(palette, zone, avantMesure) {
    var ancre = _ancreDeLaPalette(palette, zone);
    var repere = _vueBadgesDe(zone) || zone;
    var mesurable = typeof repere.getBoundingClientRect === 'function';
    var avant = (typeof avantMesure === 'number') ? avantMesure : (mesurable ? repere.getBoundingClientRect().top : null);
    if (ancre && ancre !== palette && palette.nextElementSibling !== ancre) ancre.parentNode.insertBefore(palette, ancre);
    if (!mesurable || avant === null) return;
    // La zone reste sous le doigt : ce que la palette a changé au-dessus d'elle (sa place, sa taille) se compense.
    var ecart = repere.getBoundingClientRect().top - avant;
    if (ecart && typeof window.scrollBy === 'function') window.scrollBy(0, ecart);
}

/**
 * L'élément AVANT lequel la palette doit être (voir `placerPaletteAlgo`) : sous le seuil, la rangée
 * des zones du palier ou le champ de l'énoncé ; au-dessus, le premier enfant de l'atelier.
 */
function _ancreDeLaPalette(palette, zone) {
    if (!palette || !zone || typeof zone.closest !== 'function' || typeof palette.closest !== 'function') return null;
    var gabarit = palette.closest('.gabarit-algo');
    var atelier = gabarit ? gabarit.querySelector('.gabarit-algo-atelier') : null;
    if (!atelier) return null;
    if (!_paletteCompacte(palette)) return atelier.firstElementChild;
    var ancre = zone.closest('.table-cas-rangee') || zone.closest('.groupe-form');   // lot 3a : la rangée du palier
    return (ancre && ancre.parentNode) ? ancre : null;
}

/** Une fenêtre qui change de largeur (l'iPad qu'on tourne) peut faire passer le seuil : chaque palette ciblée se replace. */
function replacerPalettesAlgo() {
    if (typeof document === 'undefined') return;
    document.querySelectorAll('.palette-algo').forEach(function(p) {
        if (p._zoneCible && p._zoneCible.isConnected) placerPaletteAlgo(p, p._zoneCible);
    });
}

if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
    // Le drapeau « zone visitée » — voir `insererRepereEnonce` — et la cible de la palette
    // (`ciblerPaletteAlgo`). Ils tombent avec l'élément à chaque rendu du gabarit, et c'est voulu.
    document.addEventListener('focusin', function(e) {
        var zone = _zoneDeFocus(e.target);
        if (!_estZoneAlgo(zone)) return;
        zone.dataset.curseurVu = '1';
        ciblerPaletteAlgo(_paletteDeZone(zone), zone);
    });
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        window.addEventListener('resize', replacerPalettesAlgo);
    }
    // ⚠ TOUCHER LA PALETTE NE DOIT PAS PRENDRE LE FOCUS. Sinon la zone le perd
    // d'abord, son `change` part, le gabarit se re-rend, et le bloc sous le doigt
    // n'existe plus quand le clic arrive : le premier bloc posé après une frappe
    // se perdait. Annuler `pointerdown` (et `mousedown`, pour les moteurs qui
    // l'émettent encore) laisse le focus — et le curseur — dans la zone ; le clic,
    // lui, part quand même. ↻ Étape 2b : toute la palette, pas seulement ses blocs —
    // un toucher entre deux blocs ou sur un titre de groupe ne vide pas la cible.
    ['pointerdown', 'mousedown'].forEach(function(type) {
        document.addEventListener(type, function(e) {
            var cible = e.target;
            if (!cible || typeof cible.closest !== 'function') return;
            if (cible.closest('.palette-algo')) e.preventDefault();
        });
    });
}

async function modifierPalierProjectionGrilleHandler(el) {
    var grilleId = el.dataset.grilleId;
    var index = parseInt(el.dataset.critereIndex);
    var palierIndex = parseInt(el.dataset.palierIndex);
    var champ = el.dataset.champ;
    var valeur = _valeurChampPalier(el);
    var res = await modifierProjectionCritereGrille(grilleId, index, function(critere) {
        return _muterPalier(critere, palierIndex, champ, valeur);
    });
    if (!res) {
        if (typeof marquerChampRefuse === 'function') marquerChampRefuse(el, _refusSeuil(el));
        return;
    }
    await _redessinerEnGardantLeFocus(grilleId);
}

/** Un palier neuf naît AU-DESSUS du terminal, avec un seuil visible et vide de texte. */
function _palierNeuf(paliers) {
    var avecSeuil = paliers.filter(function(x) { return !x.sansErreur && x.ratioMax !== null; });
    var dernier = avecSeuil.length ? avecSeuil[avecSeuil.length - 1].ratioMax : 0.5;
    return {
        cle: 'palier_' + Date.now().toString(36),
        libelle: 'Nouveau palier',
        ratioMax: Math.round((dernier + 0.1) * 100) / 100,
        texte: '',
        texteAide: ''
    };
}

function ajouterPalierProjectionTemp(index) {
    if (!window.tempCriteres || !window.tempCriteres[index]) return;
    var critere = window.tempCriteres[index];
    var paliers = _paliersEditablesDuCritere(critere);
    paliers.push(_palierNeuf(paliers));
    _appliquerPaliers(critere, paliers);
    afficherCriteresTemp();
}

function supprimerPalierProjectionTemp(index, palierIndex) {
    if (!window.tempCriteres || !window.tempCriteres[index]) return;
    var critere = window.tempCriteres[index];
    var paliers = _paliersEditablesDuCritere(critere);
    if (!paliers[palierIndex]) return;
    paliers.splice(palierIndex, 1);
    _appliquerPaliers(critere, paliers);
    afficherCriteresTemp();
}

async function ajouterPalierProjectionGrille(grilleId, index) {
    await modifierProjectionCritereGrille(grilleId, index, function(critere) {
        var paliers = _paliersEditablesDuCritere(critere);
        paliers.push(_palierNeuf(paliers));
        _appliquerPaliers(critere, paliers);
    });
    afficherCriteresGrille(await obtenirGrilleParId(grilleId));
}

async function supprimerPalierProjectionGrille(grilleId, index, palierIndex) {
    await modifierProjectionCritereGrille(grilleId, index, function(critere) {
        var paliers = _paliersEditablesDuCritere(critere);
        if (!paliers[palierIndex]) return false;
        paliers.splice(palierIndex, 1);
        _appliquerPaliers(critere, paliers);
    });
    afficherCriteresGrille(await obtenirGrilleParId(grilleId));
}

/*
 * Étape 4a (27 oct. 2026) — LES TROIS GESTES DE L'ÉTAPE « NOTE CALCULÉE » : choisir une carte, taper son réglage,
 * choisir dans un menu « Si [donnée] vaut 0 ». Une cible (`temp` en création, sinon la grille), une écriture par
 * `_modifierCritereCible` (la file, #510 : la lecture et la réécriture dans le mutateur), puis le redessin qui rend
 * le focus au champ quitté (lot 3b, piège 6). Changer de carte repart des défauts déclarés du calcul choisi : les
 * réglages de l'autre ne veulent rien dire pour lui ; ses choix « vaut 0 », rangés par calcul, restent.
 */
async function choisirCalculNoteAlgo(el) {
    const x = _gesteTableCas(el);
    const F = window.formulesAlgo;
    const ecrit = await _modifierCritereCible(x.cible, x.index, (c) => {
        if (!c || c.type !== 'algorithmique') return false;
        // Étape 4b : un calcul composé, s'il existe ; `paramsFormule` n'est pas touché.
        if (el.value.indexOf(F.PREFIXE_COMPOSE) === 0) return c.modeleFormule !== el.value && F.choisirCalculCompose(c, el.value) ? undefined : false;
        if (!F.obtenirModele(el.value)) return false;
        if (F.normaliser(c).modeleId === el.value && c.modeleFormule === el.value) return false;
        // Depuis un calcul composé, le réglage écrit revient (`paramsFormule` est resté intact) ; sinon, les défauts.
        const depuisCompose = String(c.modeleFormule || '').indexOf(F.PREFIXE_COMPOSE) === 0;
        F.appliquerAuCritere(c, el.value, depuisCompose ? c.paramsFormule : null);
    });
    if (ecrit) await _redessinerEnGardantLeFocus(x.cible);
}

/*
 * Étape 4b (27 oct. 2026) — GARDER ET RETIRER UN CALCUL COMPOSÉ. Le brouillon vit dans `composeurCalcul` (rien n'est
 * écrit avant « Garder ») ; les règles et les messages sont ceux du registre (`formulesAlgo.garderCalcul`,
 * `retirerCalcul`). Le calcul qui donne la note ne se retire pas ; un autre se retire après confirmation, en place.
 */
async function garderCalculAlgo(el) {
    const x = _gesteTableCas(el);
    const K = window.composeurCalcul, F = window.formulesAlgo;
    const lu = _critereLuCible(x.cible, x.index);
    if (!lu || !K) return;
    const k = K.cle(x.cible, lu, x.index);
    const brouillon = K.brouillonDe(k);
    const refus = F.refusDuBrouillon(lu, brouillon);
    if (refus) { K.refuser(k, refus); return; }
    let message = '';
    const ecrit = await _modifierCritereCible(x.cible, x.index, (c) => {
        if (!c || c.type !== 'algorithmique') return false;
        const res = F.garderCalcul(c, brouillon);
        message = res.message;
        return res.ok ? undefined : false;
    });
    if (!ecrit) { K.refuser(k, message); return; }
    K.fermer(k);
    K.dire(k, message);
    await _redessinerEnGardantLeFocus(x.cible);
}

async function retirerCalculAlgo(el) {
    const x = _gesteTableCas(el);
    const K = window.composeurCalcul;
    const c = _critereLuCible(x.cible, x.index);
    if (!c || !K) return;
    const k = K.cle(x.cible, c, x.index);
    // Le calcul de la note ne se retire pas ; étape 4c : ni un calcul qu'une table ou un texte lit.
    const refus = window.formulesAlgo.refusDuRetrait(c, el.dataset.calcul);
    if (refus) {
        K.dire(k, refus);
    } else {
        K.poserRetrait(k, el.dataset.calcul);
    }
    await _redessinerEnGardantLeFocus(x.cible);
    const confirmer = document.getElementById(_identTableCas(x.cible, x.index, 'calcul-retirer-' + el.dataset.calcul));
    if (confirmer) confirmer.focus({ preventScroll: true });
}

async function confirmerRetraitCalculAlgo(el) {
    const x = _gesteTableCas(el);
    const K = window.composeurCalcul;
    const lu = _critereLuCible(x.cible, x.index);
    if (!lu || !K) return;
    const k = K.cle(x.cible, lu, x.index);
    K.poserRetrait(k, null);
    let message = '';
    await _modifierCritereCible(x.cible, x.index, (c) => {
        if (!c || c.type !== 'algorithmique') return false;
        const res = window.formulesAlgo.retirerCalcul(c, el.dataset.calcul);
        message = res.message;
        return res.ok ? undefined : false;
    });
    if (message) K.dire(k, message);
    await _redessinerCible(x.cible);
}

async function annulerRetraitCalculAlgo(el) {
    const x = _gesteTableCas(el);
    const K = window.composeurCalcul;
    const c = _critereLuCible(x.cible, x.index);
    if (!c || !K) return;
    K.poserRetrait(K.cle(x.cible, c, x.index), null);
    await _redessinerCible(x.cible);
}

async function modifierReglageCalculAlgo(el) {
    const x = _gesteTableCas(el);
    const ecrit = await _modifierCritereCible(x.cible, x.index, (c) => {
        if (!c || c.type !== 'algorithmique') return false;
        const f = window.formulesAlgo.normaliser(c);
        if (f.modele.compose || f.introuvable) return false;   // étape 4b : un calcul composé n'a pas de réglage
        const params = Object.assign({}, f.params);
        params[el.dataset.paramCle] = el.value;
        window.formulesAlgo.appliquerAuCritere(c, f.modeleId, params);
    });
    if (ecrit) await _redessinerEnGardantLeFocus(x.cible);
}

async function choisirCasZeroAlgo(el) {
    const x = _gesteTableCas(el);
    const ecrit = await _modifierCritereCible(x.cible, x.index, (c) => {
        if (!c || c.type !== 'algorithmique') return false;
        return window.formulesAlgo.appliquerCasZero(c, el.dataset.donnee, el.value) ? undefined : false;
    });
    if (ecrit) await _redessinerEnGardantLeFocus(x.cible);
}

/**
 * Le menu « Type de la grille » — lot 1 (3 septembre 2026).
 *
 * Grille en ÉDITION : le choix s'écrit sur la grille par le même chemin que le
 * nom et la description (le vide RETIRE le champ, il n'écrit jamais `''`). Ses
 * critères existants ne bougent pas : ce sont des données, et le badge dit ce
 * qui est. Grille en CRÉATION : le choix attend l'enregistrement, et les
 * critères temporaires qui SUIVAIENT l'ancien défaut suivent le nouveau — ceux
 * qui dérogeaient (un type choisi à la main, différent du défaut) sont gardés.
 */
async function modifierTypeGrilleHandler(el) {
    const valeur = TYPES_GRILLE.includes(el.value) ? el.value : '';
    if (grilleTemplateActuelle) {
        // #957 : posé sur la version EN BASE, pas sur l'objet mémoire.
        await sauvegarderGrilleTemplate(true, (g) => {
            if (valeur) g.type = valeur;
            else delete g.type;
        });
        rendrePrecisionTypeGrille(grilleTemplateActuelle);
        return;
    }
    const ancien = typeCritereParDefautEnCours();
    window.tempTypeGrille = valeur;
    const nouveau = typeCritereParDefautEnCours();
    (window.tempCriteres || []).forEach(c => { if (c && c.type === ancien) { c.type = nouveau; avecProjectionNeuve(c); } });   // lot 4, C.3
    afficherCriteresTemp();
}

/** Handler délégué pour modifierCritereTemp + afficherCriteresTemp (type change) */
function modifierTypeCritereTempHandler(el) {
    var index = parseInt(el.dataset.critereIndex);
    modifierCritereTemp(index, 'type', el.value);
    afficherCriteresTemp();
}

/** Handler délégué pour modifierCritereGrille(grilleId, index, champ, valeur) */
/**
 * #516 — le champ REFUSÉ se voit, et ne le dit qu'une fois.
 *
 * ⚠ La notification n'est émise qu'au PASSAGE en refus. Sans cette garde, vider
 * un champ puis cliquer trois fois ailleurs produirait trois bandeaux pour un
 * seul problème — et le troisième ferait fermer la barre sans la lire.
 */
function marquerChampRefuse(el, raison) {
    if (!el || !el.classList) return;
    if (!raison) { el.classList.remove('champ-refuse'); return; }
    const dejaMarque = el.classList.contains('champ-refuse');
    el.classList.add('champ-refuse');
    // Lot E1 (D3) : un seul message, par le témoin commun — « Non enregistré : ‹raison› ».
    // Avant : un panneau d'erreur à deux phrases, en plus du champ marqué. Le témoin
    // s'efface à la prochaine écriture réussie de la même clé.
    if (!dejaMarque && window.temoinEnregistrement) {
        window.temoinEnregistrement.nonEnregistre(window.raisonPourTemoin(raison), undefined, cle('grillesTemplates'));
    }
}

function modifierCritereGrilleHandler(el) {
    var grilleId = el.dataset.grilleId;
    var index = parseInt(el.dataset.critereIndex);
    var champ = el.dataset.champ;
    var valeur = el.hasAttribute('data-parse-int') ? parseInt(el.value) : el.value;
    Promise.resolve(modifierCritereGrille(grilleId, index, champ, valeur))
        .then(function (resultat) { marquerChampRefuse(el, resultat && resultat.refuse); });
}

/** Handler délégué pour modifierCritereGrille type + refresh */
async function modifierTypeCritereGrilleHandler(el) {
    var grilleId = el.dataset.grilleId;
    var index = parseInt(el.dataset.critereIndex);
    await modifierCritereGrille(grilleId, index, 'type', el.value);
    // 🔧 #466/CO-21 (21 août 2026) : obtenirGrilleParId est ASYNC — le renderer
    // recevait une Promise et affichait « Aucun critère défini » (les données
    // étaient sauves, l'écran mentait ; retour au rechargement seulement).
    afficherCriteresGrille(await obtenirGrilleParId(grilleId));
    // Lot 1 (3 sept. 2026) : le badge de composition de la barre latérale dit ce
    // qui EST — il suit le changement de type sans attendre un rechargement.
    await afficherListeGrilles();
}

/** Handler délégué pour modifierSousCritere(grilleId, critereIndex, scIndex, champ, valeur) */
function modifierSousCritereHandler(el) {
    var grilleId = el.dataset.grilleId;
    var critereIndex = parseInt(el.dataset.critereIndex);
    var scIndex = parseInt(el.dataset.scIndex);
    var champ = el.dataset.champ;
    var valeur = el.hasAttribute('data-parse-float') ? parseFloat(el.value) : el.value;
    return modifierSousCritere(grilleId, critereIndex, scIndex, champ, valeur)
        .then(function (r) { marquerChampRefuse(el, r && r.refuse); });
}

/** Handler délégué pour modifierCritereTemp pondération + mise à jour total */
function modifierPonderationCritereTempHandler(el) {
    var index = parseInt(el.dataset.critereIndex);
    modifierCritereTemp(index, 'ponderation', parseInt(el.value));
    mettreAJourTotalTemp();
    if (window.tempCriteres && window.tempCriteres[index]) {
        suivrePointsDAbord(index, window.tempCriteres[index]);
        if (window.atelierAlgo) window.atelierAlgo.suivre(index, window.tempCriteres[index]);   // #1150 : la chaîne et l'aperçu
    }
}

/** Annuler import grilles */
function fermerModalImportGrilles() {
    // Cibler le wrapper d'import par sa classe dédiée (pas `.modal-js-overlay`,
    // qui matche aussi la bibliothèque ouverte en arrière-plan dont le parent
    // est `<body>` → `.remove()` effacerait toute l'application).
    var wrapper = document.querySelector('.modal-import-grilles');
    if (wrapper) wrapper.remove();
    delete window._grillesImportEnAttente;
}

/** Confirmer import + fermer modal */
function confirmerEtFermerImportGrilles() {
    window.confirmerImportGrilles(window._grillesImportEnAttente);
    fermerModalImportGrilles();
}

/** Ouvrir le file picker pour import grilles */
function ouvrirFilePickerImportGrilles() {
    var input = document.getElementById('fichier-import-grilles-modal');
    if (input) input.click();
}

window.modifierCritereTempHandler = modifierCritereTempHandler;
// #667 — le dispatcher data-on-change résout les handlers par NOM dans window.
// Sans ces quatre lignes, le bloc « formule » du gabarit s'affiche et ne réagit
// à rien, en silence.
window.fixerLimiteAlgo = fixerLimiteAlgo;
window.revenirAuModeleEnonce = revenirAuModeleEnonce;
window.retirerLimiteAlgo = retirerLimiteAlgo;
window.reprendreCollectionProjectionHandler = reprendreCollectionProjectionHandler;
// Lot 3b de la table de cas (26 oct. 2026) : les gestes des tables de l'enseignant·e (data-action, data-on-change).
window.ajouterTableCasAlgo = ajouterTableCasAlgo;
window.retirerTableCasAlgo = retirerTableCasAlgo;
window.confirmerTableCasAlgo = confirmerTableCasAlgo;
window.annulerTableCasAlgo = annulerTableCasAlgo;
window.ajouterCasTableAlgo = ajouterCasTableAlgo;
window.retirerCasTableAlgo = retirerCasTableAlgo;
window.changerSelonTableCasHandler = changerSelonTableCasHandler;
window.modifierBorneTableCasHandler = modifierBorneTableCasHandler;
window.modifierTexteTableCasHandler = modifierTexteTableCasHandler;
window.ouvrirSaisieCollectionProjection = ouvrirSaisieCollectionProjection;         // Lot B (5 sept. 2026)
window.annulerSaisieCollectionProjection = annulerSaisieCollectionProjection;
window.enregistrerCollectionProjection = enregistrerCollectionProjection;
window.supprimerCollectionProjection = supprimerCollectionProjection;
window.modifierParamProjectionTempHandler = modifierParamProjectionTempHandler;
window.modifierPalierProjectionTempHandler = modifierPalierProjectionTempHandler;
window.modifierParamProjectionGrilleHandler = modifierParamProjectionGrilleHandler;
window.modifierPalierProjectionGrilleHandler = modifierPalierProjectionGrilleHandler;
window.modifierModeleEnoncesTempHandler = modifierModeleEnoncesTempHandler;
window.modifierTexteEnonceTempHandler = modifierTexteEnonceTempHandler;
window.modifierModeleEnoncesGrilleHandler = modifierModeleEnoncesGrilleHandler;
window.modifierTexteEnonceGrilleHandler = modifierTexteEnonceGrilleHandler;
window.insererRepereEnonce = insererRepereEnonce;
window.ciblerPaletteAlgo = ciblerPaletteAlgo;
window.deciblerPaletteAlgo = deciblerPaletteAlgo;   // #1150 : l'atelier, quand l'étape de la zone ciblée se ferme
window.modifierCodesDepuisSousCriteresHandler = modifierCodesDepuisSousCriteresHandler;
window.ajouterPalierProjectionTemp = ajouterPalierProjectionTemp;
window.supprimerPalierProjectionTemp = supprimerPalierProjectionTemp;
window.ajouterPalierProjectionGrille = ajouterPalierProjectionGrille;
window.supprimerPalierProjectionGrille = supprimerPalierProjectionGrille;
window.choisirCalculNoteAlgo = choisirCalculNoteAlgo;           // étape 4a : les trois gestes de « Note calculée »
window.modifierReglageCalculAlgo = modifierReglageCalculAlgo;
window.choisirCasZeroAlgo = choisirCasZeroAlgo;
window.garderCalculAlgo = garderCalculAlgo;                     // étape 4b : garder et retirer un calcul composé
window.retirerCalculAlgo = retirerCalculAlgo;
window.confirmerRetraitCalculAlgo = confirmerRetraitCalculAlgo;
window.annulerRetraitCalculAlgo = annulerRetraitCalculAlgo;
window.modifierTypeCritereTempHandler = modifierTypeCritereTempHandler;
window.modifierCritereGrilleHandler = modifierCritereGrilleHandler;
window.modifierTypeCritereGrilleHandler = modifierTypeCritereGrilleHandler;
// Lot 1 (3 sept. 2026) — le menu « Type de la grille » et ses deux lectures.
window.modifierTypeGrilleHandler = modifierTypeGrilleHandler;
window.appliquerTypeGrilleAuxCriteresSansType = appliquerTypeGrilleAuxCriteresSansType;   // #703 — data-action
window.typeCritereParDefaut = typeCritereParDefaut;
window.typeGrilleAffiche = typeGrilleAffiche;
window.rendreCartesGabaritAlgo = rendreCartesGabaritAlgo;   // lot 4 — le gabarit algorithmique, pour les sentinelles
// #1259, étape 3 (1.287) : le pli « Évalue l'objectif » (js/grille-objectifs.js) écrit le lien par les mêmes portes que
// les autres champs d'un critère (écriture sérialisée #510, redessin de la cible, `temp` en création).
window._modifierCritereCible = _modifierCritereCible;
window._redessinerCible = _redessinerCible;
window.obtenirGrilleParId = obtenirGrilleParId;
window.afficherCriteresGrille = afficherCriteresGrille;       // lot 4 — l'écran d'édition, exécuté par les sentinelles (afficherCriteresTemp l'est déjà plus haut)
window.niveauSOLOCritereNeuf = niveauSOLOCritereNeuf;         // #1117 — le défaut d'un critère neuf, éprouvé par sa sentinelle
window.capturerPlisGabaritAlgo = capturerPlisGabaritAlgo;
window.phrasePrecisionTypeGrille = phrasePrecisionTypeGrille;
window.motsAvisCriteresSansType = motsAvisCriteresSansType;   // #703 — les mots, éprouvés par leur sentinelle
window.TYPES_GRILLE = TYPES_GRILLE;
window.modifierSousCritereHandler = modifierSousCritereHandler;
window.modifierPonderationCritereTempHandler = modifierPonderationCritereTempHandler;
window.fermerModalImportGrilles = fermerModalImportGrilles;
window.confirmerEtFermerImportGrilles = confirmerEtFermerImportGrilles;
window.ouvrirFilePickerImportGrilles = ouvrirFilePickerImportGrilles;

// ================================================================
// API SSOT — Point d'écriture centralisé pour `grillesTemplates`
// Tier 6.4 : Les modules externes doivent passer par cette fonction
// au lieu d'écrire directement dans 'grillesTemplates'.
// ================================================================

/**
 * Importe des grilles depuis une source externe (import, primo, démo).
 * Gère la déduplication par ID et le merge avec les grilles existantes.
 *
 * @param {Array} nouvellesGrilles - Grilles à importer
 * @param {Object} [options] - Options d'import
 * @param {boolean} [options.remplacer=false] - Remplacer les grilles existantes avec le même ID
 * @param {boolean} [options.silencieux=false] - Ne pas rafraîchir l'UI
 * @returns {number} nombre de grilles ajoutées/mises à jour
 */
window.importerGrillesExternes = function(nouvellesGrilles, options) {
    if (!nouvellesGrilles || nouvellesGrilles.length === 0) return 0;
    options = options || {};

    var grilles = db.getSync(cle('grillesTemplates'), []);
    var compteur = 0;

    for (var i = 0; i < nouvellesGrilles.length; i++) {
        var grille = nouvellesGrilles[i];
        var index = grilles.findIndex(function(g) { return g.id === grille.id; });

        if (index >= 0) {
            if (options.remplacer) {
                grilles[index] = grille;
                compteur++;
            }
            // sinon: grille existe déjà, on la saute
        } else {
            grilles.push(grille);
            compteur++;
        }
    }

    if (compteur > 0) {
        db.setSync(cle('grillesTemplates'), grilles);

        if (!options.silencieux) {
            if (typeof chargerListeGrillesTemplates === 'function') chargerListeGrillesTemplates();
            if (typeof afficherToutesLesGrillesCriteres === 'function') afficherToutesLesGrillesCriteres();
            if (typeof afficherListeGrilles === 'function') afficherListeGrilles();
        }
    }

    return compteur;
};

})();
