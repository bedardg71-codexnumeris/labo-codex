/* ===============================
   MODULE: BILAN RÉFLEXIF — RÉSIDU ORCHESTRATION
   Initialisation, navigation entre vues, hooks afficherSection /
   afficherSousSection, assemblage de l'API publique window.BilanReflexif.

   Sous-modules à charger AVANT (PLAN-MOYEN-TERME §4.1) :
   - bilan-reflexif-data.js   : données de référence
   - bilan-reflexif-core.js   : état, persistance, finders, utilitaires
   - bilan-reflexif-editeur.js : éditeur de questionnaire
   - bilan-reflexif-parcours.js : parcours d'apprentissage
   - bilan-reflexif-reflexion.js : auto-réflexion enseignant
   - bilan-reflexif-import-export-texte.js : import/export texte
   - bilan-reflexif-csv.js    : import CSV des résultats
   - bilan-reflexif-rapport.js : rapport + Chart.js + export PDF

   Refactoring §4.1 terminé : ce résidu ne contient plus que l'orchestration
   et le contrat d'API publique (forwarders vers les sous-modules pour
   préserver les data-action du dispatcher).
   =============================== */

(function() {
'use strict';

// Alias des utilitaires extraits vers bilan-reflexif-core.js. Les call-sites
// internes restent inchangés (toujours `genId()`, etc.). Accès via `BilanReflexifCore`
// bare : en prod, `window.BilanReflexifCore` est créé par core.js (chargé avant)
// et accessible par nom global ; en sandbox de tests, l'identifiant est injecté
// via les paramètres de la Function wrappant le script.
var injecterStyles = BilanReflexifCore.injecterStyles;
var genId = BilanReflexifCore.genId;
var afficherToast = BilanReflexifCore.afficherToast;
var libelleTypeQuestion = BilanReflexifCore.libelleTypeQuestion;
var etat = BilanReflexifCore.etat;
var CLE_QUESTIONNAIRE = BilanReflexifCore.CLE_QUESTIONNAIRE;
var CLE_RESULTATS = BilanReflexifCore.CLE_RESULTATS;
var CLE_PARCOURS = BilanReflexifCore.CLE_PARCOURS;
var CLE_REFLEXION = BilanReflexifCore.CLE_REFLEXION;
var sauvegarderQuestionnaire = BilanReflexifCore.sauvegarderQuestionnaire;
var sauvegarderParcours = BilanReflexifCore.sauvegarderParcours;
var sauvegarderReflexion = BilanReflexifCore.sauvegarderReflexion;
var trouverBloc = BilanReflexifCore.trouverBloc;
var trouverQuestion = BilanReflexifCore.trouverQuestion;
var trouverQuestionPerso = BilanReflexifCore.trouverQuestionPerso;
var rendreAideHTML = BilanReflexifCore.rendreAideHTML;
var toggleAide = BilanReflexifCore.toggleAide;
var tronquer = BilanReflexifCore.tronquer;

/* ===============================
   SECTION 1 : INITIALISATION ET NAVIGATION
   =============================== */

var dejaInitialise = false;

function initialiserBilanReflexif() {
    injecterStyles();

    // Charger le questionnaire existant ou créer le démo
    var qSauve = db.getSync(CLE_QUESTIONNAIRE(), null);
    if (qSauve) {
        etat.questionnaire = qSauve;
    } else {
        etat.questionnaire = BILAN_REFLEXIF_DATA.creerQuestionnaireDemoComplet();
        sauvegarderQuestionnaire({ discret: true });   // ouverture (lot F)
    }

    // Charger le parcours existant ou créer un vide
    var pSauve = db.getSync(CLE_PARCOURS(), null);
    if (pSauve) {
        etat.parcours = pSauve;
        // Migration : ajouter questionsParActivite si absent (parcours créés avant la refonte)
        if (!etat.parcours.questionsParActivite) {
            etat.parcours.questionsParActivite = JSON.parse(JSON.stringify(BILAN_REFLEXIF_DATA.QUESTIONS_PAR_ACTIVITE_DEFAUT));
            sauvegarderParcours({ discret: true });   // migration (lot F)
        }
    } else {
        etat.parcours = BILAN_REFLEXIF_DATA.creerParcoursVide();
        sauvegarderParcours({ discret: true });   // ouverture (lot F)
    }

    // Charger l'auto-réflexion existante ou en créer une
    var rSauve = db.getSync(CLE_REFLEXION(), null);
    if (rSauve) {
        etat.reflexion = rSauve;
    } else {
        etat.reflexion = BILAN_REFLEXIF_DATA.creerAutoReflexionVide(etat.questionnaire, etat.parcours);
        // Lot 3 du portrait (24 déc. 2026) : l'auto-réflexion s'écrit encore dans un trimestre clos, mais par un GESTE.
        // Ouvrir Labo › Bilan n'y écrit rien : la fiche vide reste en mémoire jusqu'à la première réponse.
        if (!(typeof window.estTrimestreArchive === 'function' && window.estTrimestreArchive())) sauvegarderReflexion();
    }

    // Charger les résultats existants
    etat.resultats = db.getSync(CLE_RESULTATS(), null);

    if (!dejaInitialise) {
        dejaInitialise = true;
    }

    // Rendre la vue
    rendreInterface();
    afficherVue(etat.vue);
}

// Lot 3 du portrait (24 déc. 2026). Mots VALIDÉS par Grégoire le 24 déc. 2026, 15 h 18 (P13, P15 de la consigne).
var MOT_CLOS = 'Ce trimestre est clos. Tu peux encore y ajouter l\u2019appréciation des élèves et ton bilan\u00a0; le reste ne change plus.';
var MOT_ARRIVEE = 'Ajoute l\u2019appréciation ici, puis reviens à ton trimestre en cours pour reprendre «\u00a0Clore définitivement\u00a0».';
var arriveePourLAppreciation = null;   // l'id du trimestre ouvert par « Ajouter une appréciation », ou rien

/** Le trimestre ouvert est clos, sans « Permission d'écriture ». */
function estTrimestreClosIci() {
    if (typeof window.estTrimestreArchive !== 'function' || !window.estTrimestreArchive()) return false;
    return !document.body.classList.contains('mode-ecriture-temp');
}

/**
 * « Ajouter une appréciation », depuis la fenêtre « Clore définitivement » : ouvre Labo › Bilan › « Importer les
 * résultats » du trimestre qui vient d'être ouvert en consultation, et dit comment reprendre le geste. La phrase
 * reste tant que ce trimestre est à l'écran (elle sert surtout APRÈS l'import) ; elle part avec lui.
 */
function arriverPourLAppreciation() {
    arriveePourLAppreciation = typeof window.obtenirTrimestreId === 'function' ? window.obtenirTrimestreId() : null;
    etat.vue = 'import';
    if (typeof window.afficherSection === 'function') window.afficherSection('labo');
    if (typeof window.afficherSousSection === 'function') window.afficherSousSection('labo-bilan');
}

function rendreInterface() {
    var conteneur = document.getElementById('bilan-conteneur-principal');
    if (!conteneur) return;

    var hasResultats = !!etat.resultats;
    if (arriveePourLAppreciation && (typeof window.obtenirTrimestreId !== 'function' || window.obtenirTrimestreId() !== arriveePourLAppreciation)) arriveePourLAppreciation = null;
    var arrivee = !!arriveePourLAppreciation && estTrimestreClosIci();

    conteneur.innerHTML = [
        // Lot 3 du portrait (24 déc. 2026) : dans un trimestre clos, dire ce qui s'écrit encore. Textes fixes, sans donnée.
        arrivee ? '<p class="bilan-avis-clos" role="status" data-bilan="arrivee">' + MOT_ARRIVEE + '</p>' : '',
        estTrimestreClosIci() ? '<p class="bilan-avis-clos" data-bilan="clos">' + MOT_CLOS + '</p>' : '',
        '<div class="bilan-nav">',
            '<button class="bilan-nav-btn actif" data-action="BilanReflexif.afficherVue" data-param="editeur">Questionnaire</button>',
            '<button class="bilan-nav-btn" data-action="BilanReflexif.afficherVue" data-param="parcours">Activit\u00e9s marquantes</button>',
            '<button class="bilan-nav-btn" data-action="BilanReflexif.afficherVue" data-param="reflexion">Auto-r\u00e9flexion</button>',
            '<button class="bilan-nav-btn" data-action="BilanReflexif.afficherVue" data-param="import">Importer les r\u00e9sultats</button>',
            '<button class="bilan-nav-btn" data-action="BilanReflexif.afficherVue" data-param="comparaison">Comparer les appr\u00e9ciations</button>',   // 1er janv. 2027
            '<button class="bilan-nav-btn" data-action="BilanReflexif.afficherVue" data-param="rapport"' + (hasResultats ? '' : ' disabled') + '>Rapport d\u2019analyse</button>',
            // Portrait de fin de trimestre, lot 2 (24 déc. 2026) : le portrait du groupe se produit d'ici en tout temps.
            '<button class="bilan-nav-btn" data-action="BilanReflexif.afficherVue" data-param="portrait">Portrait du groupe</button>',
        '</div>',
        '<div id="bilan-vue-editeur" class="bilan-vue"></div>',
        '<div id="bilan-vue-parcours" class="bilan-vue"></div>',
        '<div id="bilan-vue-reflexion" class="bilan-vue ouvert-au-trimestre-clos"></div>',
        '<div id="bilan-vue-import" class="bilan-vue"></div>',
        '<div id="bilan-vue-comparaison" class="bilan-vue ouvert-au-trimestre-clos"></div>',   // lecture seule : rien ne s'y écrit
        '<div id="bilan-vue-rapport" class="bilan-vue"></div>',
        '<div id="bilan-vue-portrait" class="bilan-vue"><div id="portrait-zone" class="ouvert-au-trimestre-clos"></div></div>',
        '<div id="bilan-toast" class="bilan-toast"></div>'
    ].join('');
}

// Le rendu de chaque vue, appelé à son ouverture.
var RENDUS = {
    editeur: function() { BilanReflexifEditeur.rendreEditeur(); },
    parcours: function() { BilanReflexifParcours.rendreParcours(); },
    reflexion: function() { BilanReflexifReflexion.rendreReflexion(); },
    import: function() { BilanReflexifCSV.rendreImport(); },
    comparaison: function() { if (window.AppreciationComparaison) window.AppreciationComparaison.rendre(); },
    rapport: function() { if (etat.resultats) BilanReflexifRapport.rendreRapport(); },
    portrait: function() { if (window.PortraitTrimestreEcran) window.PortraitTrimestreEcran.rendre(); }
};

function afficherVue(nomVue) {
    etat.vue = nomVue;

    // Mettre à jour les boutons nav
    var conteneur = document.getElementById('bilan-conteneur-principal');
    if (!conteneur) return;

    // Fix #278 : remonter au top avant le basculement de vue.
    // Le changement de vue cache la précédente par display:none → scrollHeight
    // chute brutalement → si scrollTop dépasse le nouveau scrollHeight,
    // Safari reset à 0 de manière brutale. Scroller explicitement au top
    // d'abord rend la transition cohérente et stable.
    if (conteneur.scrollIntoView) {
        conteneur.scrollIntoView({ block: 'start', behavior: 'auto' });
    }

    var boutons = conteneur.querySelectorAll('.bilan-nav-btn');
    for (var i = 0; i < boutons.length; i++) {
        var btn = boutons[i];
        var param = btn.getAttribute('data-param');
        btn.classList.toggle('actif', param === nomVue);
    }

    // Mettre à jour le bouton rapport (activer si résultats)
    var btnRapport = conteneur.querySelector('[data-param="rapport"]');
    if (btnRapport) {
        btnRapport.disabled = !etat.resultats;
    }

    // Afficher la bonne vue
    var vues = conteneur.querySelectorAll('.bilan-vue');
    for (var j = 0; j < vues.length; j++) {
        vues[j].classList.remove('visible');
    }
    var vueActive = document.getElementById('bilan-vue-' + nomVue);
    if (vueActive) {
        vueActive.classList.add('visible');
    }

    // Rendre le contenu de la vue
    if (RENDUS[nomVue]) RENDUS[nomVue]();
}



/* ===============================
   SECTION 8 : HOOKS NAVIGATION ET API PUBLIQUE
   =============================== */

// Auto-enregistrement dans la config (résilience si config.js est en cache)
if (window.configurationsOnglets && window.configurationsOnglets['labo']) {
    var _labo = window.configurationsOnglets['labo'];
    var _hasBilan = false;
    for (var _b = 0; _b < _labo.length; _b++) {
        if (_labo[_b].id === 'bilan') { _hasBilan = true; break; }
    }
    if (!_hasBilan) {
        _labo.push({ id: 'bilan', label: 'Bilan' });   // libellé court de l'onglet (en-tête épuré, 7 nov. 2026)
    }
}

// Hook sur afficherSousSection pour initialiser quand on navigue vers bilan
var _originalAfficherSousSection = window.afficherSousSection;
if (typeof _originalAfficherSousSection === 'function') {
    window.afficherSousSection = function(idSousSection) {
        var resultat = _originalAfficherSousSection.apply(this, arguments);
        if (idSousSection === 'labo-bilan') {
            try { initialiserBilanReflexif(); } catch (e) { console.error('[BilanReflexif] Erreur init:', e); }
        }
        return resultat;
    };
}

// Hook sur afficherSection pour nettoyer les graphiques quand on quitte
var _originalAfficherSection = window.afficherSection;
if (typeof _originalAfficherSection === 'function') {
    window.afficherSection = function(nomSection) {
        if (nomSection !== 'labo') {
            try { BilanReflexifRapport.detruireGraphiques(); } catch (e) { console.error('[BilanReflexif] Erreur detruireGraphiques:', e); }
        }
        return _originalAfficherSection.apply(this, arguments);
    };
}

// API publique
window.BilanReflexif = {
    afficherVue: afficherVue,
    arriverPourLAppreciation: arriverPourLAppreciation,
    rendreInterface: rendreInterface,
    // Éditeur Likert — déplacé vers BilanReflexifEditeur (PLAN §4.1.d), forwarders
    modifierTitre: BilanReflexifEditeur.modifierTitre,
    modifierPreambule: BilanReflexifEditeur.modifierPreambule,
    modifierDescriptionBloc: BilanReflexifEditeur.modifierDescriptionBloc,
    toggleBloc: BilanReflexifEditeur.toggleBloc,
    toggleOuverture: BilanReflexifEditeur.toggleOuverture,
    editerQuestion: BilanReflexifEditeur.editerQuestion,
    confirmerEdition: BilanReflexifEditeur.confirmerEdition,
    annulerEdition: BilanReflexifEditeur.annulerEdition,
    validerEditionKeyup: BilanReflexifEditeur.validerEditionKeyup,
    supprimerQuestion: BilanReflexifEditeur.supprimerQuestion,
    deplacerQuestion: BilanReflexifEditeur.deplacerQuestion,
    ajouterQuestionBloc: BilanReflexifEditeur.ajouterQuestionBloc,
    ajouterPerso: BilanReflexifEditeur.ajouterPerso,
    // Édition des nouveaux types de questions (Phase B) — éditeur
    ajouterOption: BilanReflexifEditeur.ajouterOption,
    supprimerOption: BilanReflexifEditeur.supprimerOption,
    deplacerOption: BilanReflexifEditeur.deplacerOption,
    modifierOption: BilanReflexifEditeur.modifierOption,
    toggleAutreChamp: BilanReflexifEditeur.toggleAutreChamp,
    modifierLimite: BilanReflexifEditeur.modifierLimite,
    ajouterEnonce: BilanReflexifEditeur.ajouterEnonce,
    supprimerEnonce: BilanReflexifEditeur.supprimerEnonce,
    deplacerEnonce: BilanReflexifEditeur.deplacerEnonce,
    modifierEnonce: BilanReflexifEditeur.modifierEnonce,
    toggleNA: BilanReflexifEditeur.toggleNA,
    modifierConsigneConditionnelle: BilanReflexifEditeur.modifierConsigneConditionnelle,
    reinitialiserDemo: BilanReflexifEditeur.reinitialiserDemo,
    // Export/Import texte — déplacé vers BilanReflexifTexte (PLAN §4.1.f), forwarders
    exporterTexte: BilanReflexifTexte.exporterTexte,
    ouvrirModaleImport: BilanReflexifTexte.ouvrirModaleImport,
    fermerModaleImport: BilanReflexifTexte.fermerModaleImport,
    appliquerImport: BilanReflexifTexte.appliquerImport,
    telechargerModele: BilanReflexifTexte.telechargerModele,
    copierPromptIA: BilanReflexifTexte.copierPromptIA,
    // Éditeur Parcours — déplacé vers BilanReflexifParcours (PLAN §4.1.e), forwarders
    ajouterActivite: BilanReflexifParcours.ajouterActivite,
    modifierActivite: BilanReflexifParcours.modifierActivite,
    confirmerModifActivite: BilanReflexifParcours.confirmerModifActivite,
    annulerModifActivite: BilanReflexifParcours.annulerModifActivite,
    supprimerActivite: BilanReflexifParcours.supprimerActivite,
    deplacerActivite: BilanReflexifParcours.deplacerActivite,
    importerProductions: BilanReflexifParcours.importerProductions,
    ajouterEmotion: BilanReflexifParcours.ajouterEmotion,
    supprimerEmotion: BilanReflexifParcours.supprimerEmotion,
    toggleTransversale: BilanReflexifParcours.toggleTransversale,
    exporterTexteParcours: BilanReflexifParcours.exporterTexteParcours,
    // Questions par activité — éditeur Parcours
    toggleQuestionParActivite: BilanReflexifParcours.toggleQuestionParActivite,
    editerQuestionQPA: BilanReflexifParcours.editerQuestionQPA,
    confirmerEditionQPA: BilanReflexifParcours.confirmerEditionQPA,
    ajouterQuestionParActivite: BilanReflexifParcours.ajouterQuestionParActivite,
    supprimerQuestionParActivite: BilanReflexifParcours.supprimerQuestionParActivite,
    // Auto-réflexion — déplacé vers BilanReflexifReflexion (PLAN §4.1.e), forwarders
    changerEtatReflexion: BilanReflexifReflexion.changerEtatReflexion,
    toggleBlocReflexion: BilanReflexifReflexion.toggleBlocReflexion,
    toggleQuestionReflexion: BilanReflexifReflexion.toggleQuestionReflexion,
    repondreReflexionLikert: BilanReflexifReflexion.repondreReflexionLikert,
    repondreReflexionOuiNon: BilanReflexifReflexion.repondreReflexionOuiNon,
    ajouterQuestionReflexion: BilanReflexifReflexion.ajouterQuestionReflexion,
    supprimerQuestionReflexion: BilanReflexifReflexion.supprimerQuestionReflexion,
    // Aide — déplacé vers BilanReflexifCore (§4.1.f), forwarder
    toggleAide: BilanReflexifCore.toggleAide,
    // Import CSV — déplacé vers BilanReflexifCSV (§4.1.f), forwarders
    declencherImport: BilanReflexifCSV.declencherImport,
    chargerResultatsDemo: BilanReflexifCSV.chargerResultatsDemo,
    modifierMapping: BilanReflexifCSV.modifierMapping,
    confirmerImport: BilanReflexifCSV.confirmerImport,
    annulerImport: BilanReflexifCSV.annulerImport,
    // Rapport — déplacé vers BilanReflexifRapport (§4.1.g), forwarders
    exporterPDF: BilanReflexifRapport.exporterPDF,
    supprimerResultats: BilanReflexifRapport.supprimerResultats
};

window.initialiserBilanReflexif = initialiserBilanReflexif;

})();
