/* ===============================
   MODULE: TRAVAUX - OUTILS D'ANNOTATION
   Definitions des outils (stylo, surligneur, texte, formes)
   et palette de couleurs/epaisseurs

   DEPENDANCES:
   - travaux-annotation.js (utilise ces definitions)
   =============================== */

(function() {
    'use strict';

    /* ===============================
       COULEURS
       =============================== */

    const COULEURS = [
        { id: 'rouge',       hex: '#ff0000', nom: 'Rouge' },
        { id: 'orange',      hex: '#ff8c00', nom: 'Orange' },
        { id: 'vert-lime',   hex: '#98d025', nom: 'Vert lime' },
        { id: 'vert',        hex: '#22c55e', nom: 'Vert' },
        { id: 'sarcelle',    hex: '#14b8a6', nom: 'Sarcelle' },
        { id: 'cyan',        hex: '#0ea5e9', nom: 'Cyan' },
        { id: 'bleu',        hex: '#3b82f6', nom: 'Bleu' },
        { id: 'indigo',      hex: '#6366f1', nom: 'Indigo' },
        { id: 'violet',      hex: '#8b5cf6', nom: 'Violet' },
        { id: 'pourpre',     hex: '#6b21a8', nom: 'Pourpre' },
        { id: 'noir',        hex: '#000000', nom: 'Noir' },
        { id: 'blanc',      hex: '#ffffff', nom: 'Blanc' }
    ];

    const COULEUR_DEFAUT = '#3b82f6'; // Bleu

    /**
     * BACKLOG #287 (28 mai 2026) — Picker couleur custom réutilisable.
     * Génère un <details> HTML5 (toggle natif) + popover absolute avec grille
     * des 12 couleurs prédéfinies + bouton « Personnalisé » qui rouvre le
     * picker natif macOS pour les couleurs hors palette. L'<input type="color">
     * d'origine reste présent en hidden : il continue de porter les
     * `data-*` du caller pour la sauvegarde, et reçoit AUSSI à chaque
     * sélection grille un event `input` ET un event `change` dispatchés
     * manuellement — afin de couvrir à la fois les listeners directs
     * `addEventListener('input', ...)` (tampons) ET le dispatcher global
     * `data-on-change` du projet (échelles).
     *
     * @param {string} couleurCourante - hex (#rrggbb)
     * @param {object} opts
     *   - dataAttrs: {key: val} — attributs `data-*` à poser sur l'input hidden
     *   - summaryClass: 'travaux-retro-couleur' (def) | 'travaux-retro-numero' | autre
     *   - summaryContent: contenu HTML du <summary> (numéro p.ex.)
     *   - dataPastilleId: id à exposer en data-pastille-id sur le summary
     *   - inputExtra: chaîne HTML ajoutée à l'input hidden (rare)
     * @returns {string} HTML : <details>...</details><input type="color" hidden>
     */
    var _compteurPickerCouleur = 0;
    function renderPickerCouleur(couleurCourante, opts) {
        opts = opts || {};
        // Essai iPad de Grégoire sur 1.114.0 : « Personnalisé… » ne faisait rien.
        // Il réveillait l'input caché (0 × 0, opacité nulle) par `click()`, que
        // iPadOS peut refuser. Une ÉTIQUETTE liée à l'input, elle, est activée
        // par le navigateur lui-même, au doigt comme à la souris — d'où un id.
        var inputId = 'travaux-couleur-perso-' + (++_compteurPickerCouleur);
        var summaryClass = opts.summaryClass || 'travaux-retro-couleur';
        var summaryContent = opts.summaryContent || '';
        // #467 — catégories et couleurs viennent aussi d'un fichier de tampons importé.
        var couleurHtml = echapperHtml(couleurCourante || '');
        var dataPastilleAttr = opts.dataPastilleId ? ' data-pastille-id="' + echapperHtml(opts.dataPastilleId) + '"' : '';
        var inputDataAttrs = '';
        if (opts.dataAttrs) {
            Object.keys(opts.dataAttrs).forEach(function(key) {
                inputDataAttrs += ' data-' + key + '="' + echapperHtml(opts.dataAttrs[key]) + '"';
            });
        }
        var inputExtra = opts.inputExtra || '';
        var couleurLower = (couleurCourante || '').toLowerCase();
        var grille = COULEURS.map(function(c) {
            var actif = (c.hex.toLowerCase() === couleurLower) ? ' actif' : '';
            return '<button type="button" class="travaux-btn-couleur' + actif + '" '
                 + 'style="background:' + c.hex + '" '
                 + 'data-couleur="' + c.hex + '" '
                 + 'data-action="travauxOutils.choisirCouleurPalette" '
                 + 'title="' + c.nom + '"></button>';
        }).join('');
        return '<details class="travaux-retro-couleur-picker">'
             +   '<summary class="' + summaryClass + '" style="background:' + couleurHtml + ';"' + dataPastilleAttr + ' title="Changer la couleur">' + summaryContent + '</summary>'
             +   '<div class="travaux-retro-couleur-popover">'
             +     '<div class="travaux-retro-couleur-grille">' + grille + '</div>'
             +     '<label class="travaux-btn-couleur-perso" for="' + inputId + '">Personnalisé&hellip;</label>'
             +   '</div>'
             + '</details>'
             + '<input type="color" class="travaux-retro-couleur-input" id="' + inputId + '"'
             +   inputDataAttrs
             +   inputExtra
             +   ' value="' + couleurHtml + '">';
    }

    /**
     * Handler clic sur une couleur de la grille : sync l'input hidden frère
     * + ferme le picker. Dispatch des events `input` ET `change` pour
     * couvrir à la fois les listeners directs (tampons, l. ≈ 2335) ET le
     * dispatcher `data-on-change` du projet (échelles, modifierNiveau*).
     */
    function choisirCouleurPalette(el) {
        if (!el) return;
        var couleur = el.getAttribute('data-couleur');
        if (!couleur) return;
        var details = el.closest('details');
        if (!details) return;
        var input = details.parentNode.querySelector('input[type="color"]');
        if (!input) return;
        input.value = couleur;
        // Essai iPad de Grégoire sur 1.114.0 : « les couleurs ne se sélectionnent
        // pas ». Elles s'écrivaient, mais rien ne repeignait la pastille — seul
        // l'écran de réglage le faisait, par un câblage à lui. C'est l'événement
        // `input` dispatché ci-dessous qui la repeint désormais, pour tous les
        // sélecteurs et les deux chemins (pastille, sélecteur natif) : un seul.
        // Déclencher input + change pour réactiver les sync existants (input :
        // listeners directs tampons ; change : dispatcher data-on-change échelles).
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
        // Fermer le picker
        details.open = false;
    }

    // Toute couleur reçue par l'input d'un sélecteur — pastille cliquée ou
    // sélecteur natif (« Personnalisé… ») — repeint sa pastille (le <summary>)
    // et marque la pastille active. Pour tous les sélecteurs, sans câblage par
    // écran : une définition.
    document.addEventListener('input', function(e) {
        var input = e.target;
        if (!input || !input.matches || !input.matches('input.travaux-retro-couleur-input')) return;
        var details = input.parentNode && input.parentNode.querySelector('details.travaux-retro-couleur-picker');
        if (!details) return;
        var pastille = details.querySelector('summary');
        if (pastille) pastille.style.background = input.value;
        details.querySelectorAll('.travaux-btn-couleur').forEach(function(b) {
            b.classList.toggle('actif', (b.getAttribute('data-couleur') || '').toLowerCase() === String(input.value).toLowerCase());
        });
    }, true);
    const RESOLUTION_REFERENCE = 1000; // Largeur de reference pour normaliser l'epaisseur

    // Flag pour masquer le bouton « Codes d'erreurs » (mode Modelisation)
    let masquerErreursFrancais = false;

    // Mode pointes de fleche : 'fin' | 'debut' | 'double' | 'aucune'.
    // Une nouvelle ligne n'a pas de pointe (31 oct. 2026) ; chaque forme garde celle qu'elle a reçue.
    let flechePointes = 'aucune';

    // Cache des curseurs personnalisés (tampons + codes d'erreur)
    let _curseurCache = {};

    /* ===============================
       OUTILS
       =============================== */

    var ICONS_DIR = 'icons/';

    const OUTILS = {
        position: {
            id: 'position',
            nom: 'D\u00e9placer la page',
            icone: '<img src="' + ICONS_DIR + 'luciole/deplacer.svg" alt="D\u00e9placer la page" class="outil-svg-icon">',
            curseur: 'move',
            type: 'position'
        },
        selection: {
            id: 'selection',
            nom: 'S\u00e9lection',
            icone: '<img src="' + ICONS_DIR + 'luciole/selection.svg" alt="S\u00e9lection" class="outil-svg-icon">',
            curseur: 'grab',
            type: 'selection'
        },
        stylo: {
            id: 'stylo',
            nom: 'Stylo',
            icone: '<img src="' + ICONS_DIR + 'luciole/stylo.svg" alt="Stylo" class="outil-svg-icon">',
            curseur: 'crosshair',
            epaisseurDefaut: 2,
            epaisseurMin: 1,
            epaisseurMax: 8,
            opacite: 1.0,
            composite: 'source-over',
            sensiblePression: true,
            facteurPression: 2.0 // multiplicateur max de l'epaisseur
        },
        surligneur: {
            id: 'surligneur',
            nom: 'Surligneur',
            icone: '<img src="' + ICONS_DIR + 'luciole/surligneur.svg" alt="Surligneur" class="outil-svg-icon">',
            curseur: 'crosshair',
            type: 'surligneur',
            epaisseurDefaut: 20,
            epaisseurMin: 10,
            epaisseurMax: 40,
            opacite: 0.5,
            composite: 'multiply'
        },
        // La gomme (27 déc. 2026, Grégoire) : elle enlève le trait entier du Stylo qu'elle touche, et rien d'autre
        // (`traitToucheParLaGomme`, plus bas ; le geste est dans travaux-annotation.js). Rayon fixe, à l'écran.
        gomme: {
            id: 'gomme',
            nom: 'Gomme',
            icone: '<img src="' + ICONS_DIR + 'luciole/gomme.svg" alt="Gomme" class="outil-svg-icon">',
            curseur: 'crosshair',
            type: 'gomme',
            rayon: 12
        },
        texte: {
            id: 'texte',
            nom: 'Texte',
            icone: '<img src="' + ICONS_DIR + 'luciole/texte.svg" alt="Texte" class="outil-svg-icon">',
            curseur: 'text',
            tailleDefaut: 14,
            tailleMin: 10,
            tailleMax: 32
        },
        cercle: {
            id: 'cercle',
            nom: 'Cercle',
            icone: '<img src="' + ICONS_DIR + 'luciole/cercle.svg" alt="Cercle" class="outil-svg-icon">',
            curseur: 'crosshair',
            type: 'forme',
            epaisseurDefaut: 2,
            remplir: false
        },
        fleche: {
            id: 'fleche',
            nom: 'Ligne',
            icone: '<img src="' + ICONS_DIR + 'luciole/ligne.svg" alt="Ligne" class="outil-svg-icon">',
            curseur: 'crosshair',
            type: 'forme',
            epaisseurDefaut: 2
        },
        rectangle: {
            id: 'rectangle',
            nom: 'Rectangle',
            icone: '<img src="' + ICONS_DIR + 'luciole/rectangle.svg" alt="Rectangle" class="outil-svg-icon">',
            curseur: 'crosshair',
            type: 'forme',
            epaisseurDefaut: 2,
            remplir: false
        },
        // Partie H (31 oct. 2026) : tracé sommet par sommet, voir `poseDunGeste` (travaux-annotation.js).
        polygone: {
            id: 'polygone',
            nom: 'Polygone',
            icone: '<img src="' + ICONS_DIR + 'luciole/polygone.svg" alt="Polygone" class="outil-svg-icon">',
            curseur: 'crosshair',
            type: 'forme',
            epaisseurDefaut: 2,
            remplir: false
        },
        // ligne retiré de la palette — rétrocompatibilité assurée au rendu
        // (les données existantes type:'ligne' sont rendues via normaliserPointes)
        ondule: {
            id: 'ondule',
            nom: 'Vague',
            icone: '<img src="' + ICONS_DIR + 'luciole/vague.svg" alt="Vague" class="outil-svg-icon">',
            curseur: 'crosshair',
            type: 'forme',
            epaisseurDefaut: 2
        },
        pointille: {
            id: 'pointille',
            nom: 'Pointill\u00e9',
            icone: '<img src="' + ICONS_DIR + 'luciole/pointille.svg" alt="Pointill\u00e9" class="outil-svg-icon">',
            curseur: 'crosshair',
            type: 'forme',
            epaisseurDefaut: 2,
            tirets: [6, 4]
        },
        crochet: {
            id: 'crochet',
            nom: 'Crochet',
            icone: '\u2714\uFE0E',
            couleurBouton: '#2e7d32',
            curseur: 'crosshair',
            type: 'symbole',
            taille: 30
        },
        croix: {
            id: 'croix',
            nom: 'Croix',
            icone: '\u2718',
            couleurBouton: '#c62828',
            curseur: 'crosshair',
            type: 'symbole',
            taille: 30
        },
        interrogation: {
            id: 'interrogation',
            nom: 'Interrogation',
            icone: '?',
            couleurBouton: '#e65100',
            curseur: 'crosshair',
            type: 'symbole',
            taille: 30
        },
    };

    // 3 sept. 2026 — LES CODES D'ERREUR SONT GÉNÉRÉS depuis la liste courante
    // (`codesAnnotation`, js/codes-annotation.js) : les dix du repli au chargement,
    // ceux de la grille de la copie dès qu'une copie est ouverte
    // (`_regenererOutilsCodes`). Une seule source pour l'identifiant, le nom et
    // la couleur. Plus d'icône Unicode ①…⑩ : aucun chemin ne la lisait — le
    // curseur, la copie et le PDF DESSINENT le nombre. Sans le module (bancs Node
    // qui ne chargent que ce fichier), aucun code : rien ne casse.
    _regenererOutilsCodes();

    /* ===============================
       AUTOCOLLANTS (Tampons de retroaction)
       =============================== */

    const DOSSIER_AUTOCOLLANTS = 'autocollants/';

    const AUTOCOLLANTS = [
        // JEU FOURNI DU 16 DÉC. 2026 (1.278, décision de Grégoire : « Oui, tout l'export ») : 35 tampons en 4 catégories,
        // repris de son export « tampons-601-101-mq » (noms, dessins, phrases). Dessins de Grégoire Bédard ou repris de
        // SVG Repo, ramenés au format maison (grille de 24, trait 1,2 depuis le 16 déc., `currentColor`). Quatorze viennent
        // de SVG Repo, tracé d'origine conservé (mesuré le 24 déc. 2026) : cinq de Dazzle Line Icons (Dazzle UI, CC BY),
        // trois sous MIT (Vectopus, IconPark), cinq sous SVG Repo License, un de provenance non retrouvée (Confusion).
        // Le détail par fichier est dans LICENSE.md, section « Dessins de tiers ». Les identifiants déjà fournis
        // ne changent pas : une copie déjà tamponnée retrouve son tampon, avec le nouveau dessin. Rien de ceci n'écrit
        // chez personne : ce sont les valeurs lues quand l'utilisateur n'a rien rangé pour cet identifiant.
        // --- Opérations (8) ---
        { id: 'action-reperage',        nom: 'Identification',           fichier: 'operations/identification.svg',    categorie: 'action' },
        { id: 'action-liaison',         nom: 'Relation',                 fichier: 'operations/relation.svg',          categorie: 'action' },
        { id: 'action-ouverture',       nom: 'D\u00e9duction',           fichier: 'operations/deduction.svg',         categorie: 'action' },
        { id: 'action-interpretation',  nom: 'Interpr\u00e9tation',      fichier: 'operations/interpretation.svg',    categorie: 'action' },
        { id: 'action-comparaison',     nom: 'Comparaison',              fichier: 'operations/comparaison.svg',       categorie: 'action' },
        { id: 'action-induction',       nom: 'Induction',                fichier: 'operations/induction.svg',         categorie: 'action' },
        { id: 'action-inference',       nom: 'Inf\u00e9rence',           fichier: 'operations/inference.svg',         categorie: 'action' },
        { id: 'action-integration',     nom: 'Int\u00e9gration',         fichier: 'operations/integration.svg',       categorie: 'action' },
        // --- Analyse (15) ---
        // `action-incertain`, `action-incomplet`, `action-inexact` : identifiants de l'ancienne catégorie « Action », gardés.
        { id: 'obs-approfondir',        nom: 'Approfondir',              fichier: 'analyse/approfondir.svg',          categorie: 'observations' },
        { id: 'obs-attention',          nom: 'Attention',                fichier: 'analyse/attention.svg',            categorie: 'observations' },
        { id: 'obs-confusion',          nom: 'Confusion',                fichier: 'analyse/confusion.svg',            categorie: 'observations' },
        { id: 'obs-hoc',                nom: 'HOC',                      fichier: 'analyse/hoc.svg',                  categorie: 'observations' },
        { id: 'obs-integration',        nom: 'Int\u00e9gration',         fichier: 'analyse/integration.svg',          categorie: 'observations' },
        { id: 'obs-mecanisme',          nom: 'M\u00e9canisme',           fichier: 'analyse/mecanisme.svg',            categorie: 'observations' },
        { id: 'obs-procede',            nom: 'Proc\u00e9d\u00e9',        fichier: 'analyse/procede.svg',              categorie: 'observations' },
        { id: 'obs-relation',           nom: 'Transition',               fichier: 'analyse/transition.svg',           categorie: 'observations' },
        { id: 'obs-repetition',         nom: 'R\u00e9p\u00e9tition',     fichier: 'analyse/repetition.svg',           categorie: 'observations' },
        { id: 'obs-rupture',            nom: 'Rupture',                  fichier: 'analyse/rupture.svg',              categorie: 'observations' },
        { id: 'obs-sans-preuve',        nom: 'Sans preuve',              fichier: 'analyse/sans-preuve.svg',          categorie: 'observations' },
        { id: 'obs-longueur',           nom: 'D\u00e9tour',              fichier: 'analyse/detour.svg',               categorie: 'observations' },
        { id: 'action-incertain',       nom: 'Incertain',                fichier: 'analyse/incertain.svg',            categorie: 'observations' },
        { id: 'action-incomplet',       nom: 'Incomplet',                fichier: 'analyse/incomplet.svg',            categorie: 'observations' },
        { id: 'action-inexact',         nom: 'Inexact',                  fichier: 'analyse/inexact.svg',              categorie: 'observations' },
        // --- Signalement (5) ---
        // `obs-soupcon` garde son identifiant et passe d'« Observations » à « Signalement ».
        { id: 'sig-cible',              nom: 'Cible',                    fichier: 'signalement/cible.svg',            categorie: 'signalement' },
        { id: 'sig-a-reviser',          nom: '\u00c0 r\u00e9viser',      fichier: 'signalement/a-reviser.svg',        categorie: 'signalement' },
        { id: 'obs-soupcon',            nom: 'Soup\u00e7on IA',          fichier: 'signalement/soupcon-ia.svg',       categorie: 'signalement' },
        { id: 'sig-manquant',           nom: 'Manquant',                 fichier: 'signalement/manquant.svg',         categorie: 'signalement' },
        { id: 'sig-photo',              nom: 'Photo',                    fichier: 'signalement/photo.svg',            categorie: 'signalement' },
        // --- Révision (7) ---
        { id: 'rev-revise',             nom: 'R\u00e9vis\u00e9',         fichier: 'revision/revise.svg',              categorie: 'revision' },
        { id: 'rev-non-revise',         nom: 'Non r\u00e9vis\u00e9',     fichier: 'revision/non-revise.svg',          categorie: 'revision' },
        { id: 'rev-objectif',           nom: 'Objectif',                 fichier: 'revision/objectif.svg',            categorie: 'revision' },
        { id: 'rev-refus',              nom: 'Refus',                    fichier: 'revision/refus.svg',               categorie: 'revision' },
        { id: 'rev-correction',         nom: 'Correction',               fichier: 'revision/correction.svg',          categorie: 'revision' },
        { id: 'rev-modification',       nom: 'Modification',             fichier: 'revision/modification.svg',        categorie: 'revision' },
        { id: 'rev-amelioration',       nom: 'Am\u00e9lioration',        fichier: 'revision/amelioration.svg',        categorie: 'revision' },
        // --- Compréhension (4), retirée du jeu fourni le 16 déc. 2026 ---
        // `legacy` : plus offerts dans la palette ni dans la bibliothèque, mais une copie déjà tamponnée les affiche encore.
        { id: 'comp-uni',            nom: 'Unistructurel',   fichier: 'solo/comprehension-uni.svg',         categorie: 'comprehension', legacy: true },
        { id: 'comp-multi',          nom: 'Multistructurel', fichier: 'solo/comprehension-multi.svg',       categorie: 'comprehension', legacy: true },
        { id: 'comp-relationnel',    nom: 'Relationnel',  fichier: 'solo/comprehension-relationnel.svg', categorie: 'comprehension', legacy: true },
        { id: 'comp-etendu',         nom: '\u00c9tendu',       fichier: 'solo/comprehension-etendu.svg',      categorie: 'comprehension', legacy: true },
        // --- Legacy (évaluations antérieures) ---
        { id: 'bien',           nom: 'Bien',             fichier: 'qualit\u00e9 1 bien.png',                    categorie: 'qualite', legacy: true },
        { id: 'tres-bien',      nom: 'Tr\u00e8s bien',   fichier: 'qualit\u00e9 2 tr\u00e8s bien.png',         categorie: 'qualite', legacy: true },
        { id: 'brillant',       nom: 'Original',         fichier: 'qualit\u00e9 3 brillant.png',                categorie: 'qualite', legacy: true },
        { id: 'bon-lien',       nom: 'Bon lien',         fichier: 'bon lien logique.png',                       categorie: 'diagnostic', legacy: true },
        { id: 'manque-lien',    nom: 'Manque de lien',   fichier: 'manque de lien.png',                         categorie: 'diagnostic', legacy: true },
        { id: 'confusion',      nom: 'Confusion',        fichier: 'confusion2.png',                             categorie: 'diagnostic', legacy: true },
        { id: 'repetitif',      nom: 'R\u00e9p\u00e9titif', fichier: 'r\u00e9p\u00e9titif.png',                categorie: 'diagnostic', legacy: true },
        { id: 'preuve-absente', nom: 'Preuve absente',   fichier: 'preuve absente.png',                         categorie: 'diagnostic', legacy: true },
        { id: 'citation',       nom: 'Citation',         fichier: 'int\u00e9gration citation.png',              categorie: 'diagnostic', legacy: true },
        { id: 'approfondir',    nom: 'Approfondir',      fichier: 'approfondir.png',                            categorie: 'diagnostic', legacy: true },
        { id: 'procedes',       nom: 'Proc\u00e9d\u00e9s', fichier: 'identifier les outils (proc\u00e9d\u00e9s).png', categorie: 'diagnostic', legacy: true },
        { id: 'attention',      nom: 'Attention',        fichier: 'attention.png',                              categorie: 'diagnostic', legacy: true },
        // --- Jetons (#240) : tampons texte ROUGE MAJUSCULE, appos\u00e9s en cliquant le mot du
        //     jeton dans le formulaire d'\u00e9valuation. Pas de fichier image : rendus en texte
        //     (cf. dessinerAutocollant). `categorie: 'jeton'` les exclut de la palette tampons
        //     (qui ne rend que action/comprehension/observations + perso). `jetonType` mappe
        //     vers la checkbox \u00e0 cocher automatiquement apr\u00e8s apposition.
        { id: 'jeton-delai',          nom: 'Jeton de d\u00e9lai',          texteTampon: 'JETON DE D\u00c9LAI',          categorie: 'jeton', jetonType: 'delai' },
        { id: 'jeton-reprise',        nom: 'Jeton de reprise',        texteTampon: 'JETON DE REPRISE',        categorie: 'jeton', jetonType: 'reprise' }
        // #563 (29 août 2026) : le tampon « JETON DE REPRISE CIBLÉE » est retiré avec la
        // case qu'il cochait — un tampon qui n'applique plus rien n'a pas à exister.
    ];

    // Map jetonType (delai/reprise/repriseCiblee) -> id d'autocollant texte (#240).
    const TAMPONS_JETON_PAR_TYPE = {
        delai: 'jeton-delai',
        reprise: 'jeton-reprise',
        repriseCiblee: 'jeton-reprise-ciblee'
    };

    // Sauvegarder les valeurs par defaut des autocollants avant toute personnalisation
    const _defautsAutocollants = AUTOCOLLANTS.map(a => ({ ...a }));

    /**
     * Charge les tampons personnalises depuis IDB et les ajoute a AUTOCOLLANTS
     */
    function chargerTamponsPersonnalises() {
        var customs = db.getSync('tamponsPersonnalises', []);
        if (!Array.isArray(customs)) return;
        customs.forEach(function(c) {
            if (!c.id) return;
            var connu = AUTOCOLLANTS.find(function(a) { return a.id === c.id; });
            if (connu) {
                // Lot 2 de la 1.280 : un tampon à soi remis dans la palette sous une autre catégorie (la sienne a disparu,
                // ou il était « retrouvé ») la prend tout de suite, sans attendre le rechargement de la page.
                if (connu.custom && c.categorie) connu.categorie = c.categorie;
                return;
            }
            AUTOCOLLANTS.push({
                id: c.id,
                nom: c.nom || 'Nouveau',
                fichier: '',
                categorie: c.categorie || 'diagnostic',
                custom: true
            });
        });
    }

    /**
     * #1158 — un tampon écrit dans `tamponsPersonnalises` hors de cette fenêtre (« ← Utiliser dans ma
     * palette », js/tampons-bibliotheque.js) n'entrait dans la palette qu'au chargement suivant de la
     * page. Rien n'est écrit ici : la palette relit ce qui l'est déjà.
     */
    function rechargerTamponsPersonnalises() {
        chargerTamponsPersonnalises();
        appliquerPersonnalisations();
        rafraichirPalettesApresPersonnalisation();
    }

    let imagesAutocollants = {};   // Cache { id: HTMLImageElement }
    let promessesAutocollants = {}; // Cache { id: Promise<HTMLImageElement> }
    let autocollantActif = null;   // ID de l'autocollant selectionne (ou null)
    let paletteAutoVisible = false;

    /**
     * Precharge les 12 images autocollants avec suivi onload/onerror
     */
    function prechargerAutocollants() {
        AUTOCOLLANTS.forEach(a => {
            if (!a.fichier) return; // Tampons personnalisés sans fichier image
            const img = new Image();
            const promesse = new Promise((resolve, reject) => {
                img.onload = () => resolve(img);
                img.onerror = () => {
                    console.warn('[Travaux-Outils] Echec chargement autocollant:', a.fichier);
                    reject(new Error('Echec chargement: ' + a.fichier));
                };
            });
            img.src = DOSSIER_AUTOCOLLANTS + a.fichier;
            imagesAutocollants[a.id] = img;
            promessesAutocollants[a.id] = promesse;
        });
    }

    /**
     * Retourne la promesse de chargement d'un autocollant
     * @param {string} id - ID de l'autocollant
     * @returns {Promise<HTMLImageElement>|null}
     */
    function getPromesseAutocollant(id) {
        return promessesAutocollants[id] || null;
    }

    /**
     * Attend le chargement de tous les autocollants references dans les donnees d'une page
     * @param {Object} donneesPage - { stickers: [...] }
     * @returns {Promise<void>}
     */
    async function attendreChargementAutocollants(donneesPage, fige) {
        if (!donneesPage || !donneesPage.stickers || donneesPage.stickers.length === 0) return;

        const promesses = donneesPage.stickers
            .map(stk => {
                const f = _tamponFige(fige, stk.autocollantId);
                if (f) { const c = _imageFigee(f); return c ? c.promesse : null; }
                if (promessesAutocollants[stk.autocollantId]) return promessesAutocollants[stk.autocollantId];
                const reste = _imageDuReste(stk.autocollantId);
                return reste ? reste.promesse : null;
            })
            .filter(Boolean);

        await Promise.allSettled(promesses);
    }

    /**
     * Retourne l'image prechargee d'un autocollant
     * @param {string} id - ID de l'autocollant
     * @param {Object} [fige] - le figé de la copie (`tamponsFiges`) : un tampon qui y figure rend son image figée
     * @returns {HTMLImageElement|null}
     */
    function getImageAutocollant(id, fige) {
        const f = _tamponFige(fige, id);
        if (f) { const c = _imageFigee(f); return c ? c.img : null; }
        if (imagesAutocollants[id]) return imagesAutocollants[id];
        const reste = _imageDuReste(id);
        return reste ? reste.img : null;
    }

    // =========================================================================
    // UN TAMPON POSÉ SANS DÉFINITION SE LIT DANS CE QU'IL RESTE DE LUI (20 déc. 2026)
    // =========================================================================
    // Mesuré dans les données de Grégoire : des tampons à soi posés sur des copies n'ont plus de définition dans
    // `tamponsPersonnalises` (ménage de la bibliothèque), mais leur nom et leur dessin restent dans
    // `personnalisationObservations` et leur catégorie au registre `tamponsRetires`. Ils n'étaient plus peints sur la
    // copie (le dessin ne se chargeait que pour un tampon du catalogue) et se lisaient sous « Autres tampons ».
    // Décision de Grégoire (20 déc. 2026, « oui ») : ils se LISENT dans ce qu'il reste d'eux, sans rien écrire : peints
    // de nouveau, rangés sous leur catégorie d'origine. Ils ne reviennent ni dans la palette ni dans la bibliothèque.

    /** La catégorie gardée au registre pour un tampon à soi (`{ categorie, nomGarde }`), ou null. */
    function _categorieAuRegistre(id) {
        const r = obtenirTamponsRetires()[id];
        if (!r || typeof r.categorie !== 'string' || !r.categorie || r.categorie === CATEGORIE_RETROUVES) return null;
        return { categorie: r.categorie, nomGarde: (typeof r.categorieNom === 'string') ? r.categorieNom : '' };
    }

    /**
     * Ce qu'il reste d'un tampon qui n'est ni fourni ni rangé : `{ nom, categorie, nomCategorie, image, emoji }`, ou
     * null (tampon connu, ou plus rien de lui : ni nom ni dessin). Lecture seule.
     */
    function _resteDUnTampon(id) {
        if (!_texteGarde(id) || _tamponConnu(id)) return null;
        const pers = obtenirPersonnalisationObservations()[id] || {};
        const r = obtenirTamponsRetires()[id] || {};
        const nom = _texteGarde(pers.nom) || _texteGarde(r.nom);
        const dessin = _texteGarde(pers.imageBase64);
        const image = MOTIF_DESSIN_DONNEE.test(dessin) ? dessin : _dessinPerdu1166(id);
        if (!nom && !image) return null;
        const garde = _categorieAuRegistre(id);
        return { nom: nom, categorie: garde ? garde.categorie : 'autres', nomCategorie: garde ? garde.nomGarde : '',
            image: image, emoji: !!pers.emoji };
    }

    /** Un texte lu dans les données, sans ses blancs ; '' pour tout ce qui n'est pas un texte. */
    function _texteGarde(v) { return (typeof v === 'string') ? v.trim() : ''; }

    /** Ce tampon est-il fourni, ou rangé dans `tamponsPersonnalises` ? */
    function _tamponConnu(id) {
        return _defautsAutocollants.some(a => a.id === id) || _tamponsASoiRanges().some(c => c.id === id);
    }

    /** Le dessin qu'il reste d'un tampon sans définition (`{ img, promesse }`, chargé une fois), ou null. */
    function _imageDuReste(id) {
        const reste = _resteDUnTampon(id);
        return (reste && reste.image) ? _imageFigee({ image: reste.image }) : null;
    }

    // =========================================================================
    // TAMPONS FIGÉS À L'EXPORT DU PDF — lot T de la 1.279 (17 déc. 2026)
    // =========================================================================
    // Règle de Grégoire (17 déc. 2026, 4 h 39) : « à l'export du PDF, la copie fige le nom, le dessin et la phrase de
    // chacun de ses tampons » ; une copie verrouillée non exportée suit les réglages du moment. Le figé vit sur la
    // métadonnée de la copie (`fichiersTravaux[].tamponsFiges`, écrit par `travauxStockage.marquerExporte`) :
    //   { date, tampons: { <id>: { nom, phrase, categorie, nomCategorie, image, emoji, teinte, figeLe } } }
    // `image` : le nom du fichier pour un tampon fourni dont le dessin n'est pas repris, la donnée de l'image sinon
    // ('' : aucun dessin). `emoji` : il garde ses couleurs (#1244). `teinte` : la couleur de sa catégorie au moment du
    // figé (un tampon posé sans teinte la lisait au présent).
    // UN SEUL RÉSOLVEUR : un lecteur passe le figé de la copie ; un tampon qui y figure se lit là, les autres dans les
    // réglages du moment. Écran, PDF, synthèse et rétroaction y passent.
    // Ré-export (S4, tranchée le 17 déc. 7 h 20) : un tampon déjà figé garde son figé ; un tampon neuf est figé avec
    // les valeurs du moment.

    /** L'entrée figée d'un tampon dans le figé d'une copie, ou null. */
    function _tamponFige(fige, id) {
        const t = fige && fige.tampons;
        if (!t || typeof t !== 'object' || !Object.prototype.hasOwnProperty.call(t, id)) return null;
        return (t[id] && typeof t[id] === 'object') ? t[id] : null;
    }

    const _imagesFigees = {};   // { src: { img, promesse } } : une image par dessin figé, partagée entre les copies

    /** L'image d'une entrée figée (chargée une fois par dessin), ou null si elle n'a pas de dessin. */
    function _imageFigee(entree) {
        const image = (entree && typeof entree.image === 'string') ? entree.image : '';
        if (!image) return null;
        // Une donnée d'image se lit telle quelle ; sinon c'est un fichier du jeu fourni (« analyse/hoc.svg »), lu dans
        // son dossier et nulle part ailleurs : ni adresse, ni remontée de dossier (le figé voyage par le codex).
        const estDonnee = /^data:image\//.test(image);
        if (!estDonnee && !/^(?!\/)(?!.*\.\.)[A-Za-z0-9_\-./]+$/.test(image)) return null;
        const src = estDonnee ? image : DOSSIER_AUTOCOLLANTS + image;
        if (!_imagesFigees[src]) {
            const img = new Image();
            const promesse = new Promise((resolve, reject) => {
                img.onload = () => resolve(img);
                img.onerror = () => reject(new Error('Echec chargement du dessin figé'));
            });
            promesse.catch(() => {});   // un dessin introuvable ne casse rien : le tampon n'est pas peint
            img.src = src;
            _imagesFigees[src] = { img: img, promesse: promesse };
        }
        return _imagesFigees[src];
    }

    /** La phrase d'un tampon dans les réglages du moment : clé présente → le choix (même vide) ; absente → le défaut. */
    function _phraseDuMoment(id) {
        const enregistres = db.getSync('retroactionsObservations', null);
        if (enregistres && Object.prototype.hasOwnProperty.call(enregistres, id)) {
            return (enregistres[id] == null) ? '' : String(enregistres[id]);
        }
        return RETROACTIONS_OBSERVATIONS_DEFAUT[id] || '';
    }

    /**
     * 22 déc. 2026 (décision de Grégoire, « Oui ») : UN ANCIEN TAMPON SANS PHRASE LIT CELLE DU TAMPON FOURNI QUI PORTE
     * LE MÊME NOM. « Ancien » : un tampon à soi qui n'est plus dans la palette (retiré, retrouvé, ou sans définition).
     * Un tampon de la palette dont la phrase est vide la garde vide (c'est un choix), un fourni aussi. Lecture seule.
     * @param {string} id
     * @param {string} nom - le nom sous lequel le tampon est lu (figé, ou du moment)
     * @param {string} phrase - sa propre phrase (figée, ou du moment)
     */
    function _phraseLue(id, nom, phrase) {
        const propre = (phrase == null) ? '' : String(phrase);
        if (propre.trim() || _tamponASoiEnPalette(id)) return propre;
        const nomCherche = _texteGarde(nom).toLocaleLowerCase('fr');
        if (!nomCherche || _defautsAutocollants.some(a => a.id === id)) return propre;
        const fourni = _defautsAutocollants.find(a => a.categorie !== 'jeton' && _texteGarde(a.nom).toLocaleLowerCase('fr') === nomCherche);
        return fourni ? _phraseDuMoment(fourni.id) : propre;
    }

    /** Ce qu'un tampon est MAINTENANT, sous la forme d'une entrée figée ; null pour un jeton ou un tampon inconnu. */
    function _definitionDuMoment(id) {
        const livre = _defautsAutocollants.find(a => a.id === id);
        if (livre && livre.categorie === 'jeton') return null;
        // La source du tampon : le jeu fourni, sinon sa définition rangée (tampon à soi), sinon ce qu'il reste de lui.
        const source = livre || _sourceDUnTamponASoi(id);
        const pers = obtenirPersonnalisationObservations()[id] || {};
        const nom = pers.nom || source.nom;
        const image = pers.imageBase64 || source.fichier || (livre ? '' : _dessinPerdu1166(id));
        if (!nom && !image) return null;   // plus rien de lui sur ce poste
        const lue = _categorieLueParLEleve(source, id);
        const entree = { nom: nom || id, phrase: _phraseLue(id, nom, _phraseDuMoment(id)), categorie: lue.categorie,
            nomCategorie: _nomDeCategorieDuMoment(lue.categorie, lue.nomGarde), image: image };
        const teinte = obtenirCouleursCategories()[lue.categorie];
        if (pers.emoji) entree.emoji = true;
        else if (teinte) entree.teinte = teinte;
        return entree;
    }

    /** La source d'un tampon qui n'est pas fourni : sa définition rangée, sinon ce qu'il reste de lui (20 déc. 2026). */
    function _sourceDUnTamponASoi(id) {
        return _tamponsASoiRanges().find(c => c.id === id) || _resteDUnTampon(id) || { categorie: 'autres' };
    }

    /**
     * Lot 2 de la 1.280 : la catégorie sous laquelle l'élève lit un tampon. « Retrouvés » est un mot de la bibliothèque,
     * pas de la rétroaction : un tampon « retrouvé » se lit sous la catégorie gardée pour lui au registre (20 déc.
     * 2026), sinon sous « Autres tampons ».
     */
    function _categorieLueParLEleve(source, id) {
        if (source.categorie === CATEGORIE_RETROUVES) return _categorieAuRegistre(id) || { categorie: 'autres', nomGarde: '' };
        return { categorie: source.categorie || 'diagnostic', nomGarde: source.nomCategorie };
    }

    /** Le nom d'une catégorie dans les réglages du moment ; `nomGarde` : celui gardé avec un tampon à soi retiré. */
    function _nomDeCategorieDuMoment(categorie, nomGarde) {
        const aSoi = obtenirCategoriesPerso().find(c => c && c.id === categorie);
        return obtenirNomsCategories()[categorie] || (aSoi && aSoi.nom) || nomGarde || NOMS_CATEGORIES_HORS_REGLAGES[categorie] || categorie;
    }

    /**
     * LE FIGÉ D'UNE COPIE, au moment de son export : pour chaque tampon posé sur `annotation`, l'entrée déjà figée si
     * elle existe (S4 : ce que l'élève a reçu ne change pas), sinon ce que le tampon est maintenant. Un tampon retiré
     * de la copie depuis le figé précédent en sort. Fonction de lecture : rien n'est écrit ici.
     * @param {Object} annotation - l'annotation de la copie (`pages[].stickers[].autocollantId`)
     * @param {Object} [figeExistant] - le figé d'un export précédent
     * @param {string} [date] - ISO ; maintenant par défaut
     * @returns {{date: string, tampons: Object}|null} null quand la copie ne porte aucun tampon à figer
     */
    function figerTamponsDeLaCopie(annotation, figeExistant, date) {
        const ids = [];
        const pages = (annotation && annotation.pages && typeof annotation.pages === 'object') ? annotation.pages : {};
        Object.keys(pages).forEach(p => {
            ((pages[p] && pages[p].stickers) || []).forEach(stk => {
                if (!stk || stk.texteTampon || typeof stk.autocollantId !== 'string') return;   // un jeton s'écrit en lettres
                if (ids.indexOf(stk.autocollantId) === -1) ids.push(stk.autocollantId);
            });
        });
        const maintenant = date || new Date().toISOString();
        const tampons = {};
        ids.forEach(id => {
            const deja = _tamponFige(figeExistant, id);
            if (deja) { tampons[id] = deja; return; }
            const entree = _definitionDuMoment(id);
            if (entree) { entree.figeLe = maintenant; tampons[id] = entree; }
        });
        if (Object.keys(tampons).length === 0) return null;
        return { date: maintenant, tampons: tampons };
    }

    /**
     * Retourne l'objet autocollant du catalogue (ou null). #240 : utilisé par
     * l'annotation pour détecter un tampon texte (`texteTampon`) vs image.
     * @param {string} id - ID de l'autocollant
     * @returns {Object|null}
     */
    function getAutocollant(id) {
        return AUTOCOLLANTS.find(function(a) { return a.id === id; }) || null;
    }

    /**
     * #240 — Active le mode tampon pour le jeton donné (delai/reprise/repriseCiblee).
     * Apposé sur le travail annoté, ce tampon texte coche automatiquement la checkbox
     * du jeton (cf. poserAutocollant dans travaux-annotation.js).
     * @param {string} jetonType - 'delai' | 'reprise' | 'repriseCiblee'
     */
    function activerTamponJeton(jetonType) {
        const id = TAMPONS_JETON_PAR_TYPE[jetonType];
        if (!id) {
            console.warn('[Travaux-Outils] Type de jeton inconnu pour le tampon :', jetonType);
            return;
        }
        setAutocollantActif(id);
    }

    /**
     * Selectionne un autocollant (mode tampon)
     * @param {string} id - ID de l'autocollant
     */
    function setAutocollantActif(id) {
        autocollantActif = id;
        outilActif = 'tampon';

        // #1209 (rapport de Grégoire, 29 oct., iPad) : sans cet événement, le canevas d'annotation restait en
        // `pointer-events: none` après l'outil `position`, et le premier toucher tombait sur le document.
        // `getOutilActif` rend le stylo pour un tampon : c'est ce que les écouteurs doivent voir
        // (canevas actif, page non déplaçable). Le curseur et la tuile suivent, par `rafraichirPalette`.
        window.dispatchEvent(new CustomEvent('travaux-outil-change', {
            detail: { outil: getOutilActif() }
        }));
    }

    function getAutocollantActif() {
        return autocollantActif;
    }

    /**
     * Bascule la palette flottante d'autocollants (coin sup. droit du canvas)
     */
    function togglePaletteAutocollants() {
        let palette = document.getElementById('travaux-palette-tampons');

        if (palette) {
            palette.remove();
            paletteAutoVisible = false;
            majEtatBtnToggle('tampons', false);
            return;
        }

        paletteAutoVisible = true;
        palette = document.createElement('div');
        palette.id = 'travaux-palette-tampons';
        palette.className = 'palette-flottante';

        // Barre de titre
        let html = '<div class="palette-flottante-barre">';
        html += '<div class="palette-barre-gauche">';
        html += '<span class="palette-flottante-titre"><span class="palette-grip" aria-hidden="true" title="Glisser pour déplacer">⠿</span>Tampons</span>';
        html += '<button class="palette-flottante-toggle" data-action="travauxOutils.ouvrirEditionRetroObservations" title="Personnaliser" aria-label="Personnaliser"><img src="' + ICONS_DIR + 'luciole/reglages.svg" alt="" class="outil-svg-icon palette-toggle-icon"></button>';
        html += '</div>';
        html += '<div class="palette-barre-droite">';
        html += htmlBoutonVersion('travaux-palette-tampons');
        html += '<button class="palette-flottante-toggle" data-action="travauxOutils.togglePaletteTamponsReplie" title="Replier/D\u00e9plier">\u2212</button>';
        html += '</div></div>';

        // Contenu (réutilise la fonction partagée). La compacte (consigne du 2 nov. 2026, § 3) ne montre que les icônes :
        // le nom du tampon touché paraît sur des lignes réservées, sous la barre de titre depuis la 1.279 (`.palette-legende`).
        html += '<p class="palette-legende tampons-nom-actif" id="travaux-tampons-nom-actif" aria-live="polite">' + echapperHtml(TEXTE_AUCUN_TAMPON_ACTIF) + '</p>';
        html += '<div class="palette-flottante-contenu" id="travaux-tampons-contenu">';
        html += genererContenuTampons();
        html += '</div>';

        palette.innerHTML = html;

        // Insérer dans le layout annotation — bas à droite, moitié inférieure
        const cadre = _cadre();
        const layout = cadre ? cadre.zone : null;
        if (layout) {
            palette.style.top = 'calc(50% + 6px)';
            palette.style.right = '12px';
            palette.style.left = 'auto';
            palette.style.height = 'calc(50% - 18px)';
            layout.appendChild(palette);
            if (typeof travauxDisposition !== 'undefined') travauxDisposition.noterOuverture(palette);
            configurerDragPalette(palette, layout);
        }
        appliquerVersionPalette('travaux-palette-tampons');
        if (typeof travauxDisposition !== 'undefined') travauxDisposition.reappliquer('annoter');
        _afficherNomTamponActif();
        majEtatBtnToggle('tampons', true);
    }

    /**
     * Replier/deplier la palette tampons
     */
    function togglePaletteTamponsReplie() {
        const palette = document.getElementById('travaux-palette-tampons');
        if (!palette) return;
        palette.classList.toggle('replie');
        var btns = palette.querySelectorAll('.palette-flottante-barre .palette-flottante-toggle');
        var btn = btns[btns.length - 1];
        if (btn) btn.textContent = palette.classList.contains('replie') ? '+' : '\u2212';
    }

    function fermerPaletteAutocollants() {
        paletteAutoVisible = false;
        majEtatBtnToggle('tampons', false);
        const palette = document.getElementById('travaux-palette-tampons');
        if (palette) palette.remove();
    }

    // Charger les tampons personnalises puis precharger
    chargerTamponsPersonnalises();
    prechargerAutocollants();

    /* ===============================
       PALETTE ERREURS DE FRANÇAIS
       =============================== */

    // 3 sept. 2026 — LA LISTE DES CODES VIENT DE `codesAnnotation`
    // (js/codes-annotation.js, chargé avant ce module). La constante des dix
    // codes n'existe plus ici : les dix codes d'hier sont le REPLI du module, et
    // une grille dont le critère algorithmique porte le geste d'activation
    // fournit les siens — ses sous-critères. Ce fichier ne garde que l'ÉCRAN qui
    // règle le repli (noms, couleurs, ordre, textes : quatre clés globales) et
    // la palette.
    //   _codesRepli()     les dix, personnalisés — l'écran de réglage, les défauts
    //   _codesCourants()  ceux de la copie ouverte (sa grille, sinon le repli)
    // `_grilleCourante` est posée à l'ouverture d'une copie (lot 2) et relue quand la
    // grille change (#1213) ; nulle, la palette montre le repli — exactement hier.
    var _grilleCourante = null;
    function _codes() {
        return (typeof window !== 'undefined' && window.codesAnnotation) ? window.codesAnnotation : null;
    }
    function _codesRepli() { var t = _codes(); return t ? t.listeCodes(null) : []; }
    function _codesCourants() { var t = _codes(); return t ? t.listeCodes(_grilleCourante) : []; }

    /**
     * Consigne du 3 sept. 2026 (16 h) — UNE SEULE SOURCE PAR COPIE, ET L'ÉCRAN LE
     * DIT. Règle arrêtée par Grégoire : les paramètres de la palette sont
     * indépendants de la grille ; mais quand une grille algorithmique a coché
     * « Utiliser ces sous-critères comme codes d'annotation », ils sont en
     * LECTURE SEULE, et la source est la grille. La copie ouverte est alors
     * GOUVERNÉE : l'engrenage de la palette porte la phrase ci-dessous et
     * l'écran de réglage qu'il ouvre n'offre qu'elle (coup d'œil de Grégoire :
     * pas de bandeau dans l'espace de travail). ⛔ L'édition du REPLI n'est pas
     * retirée : les dix codes portent les noms courts, couleurs et ordre de
     * Grégoire, et c'est ici la seule façon de les régler.
     */
    function _copieGouvernee() {
        var t = _codes();
        return !!(t && _grilleCourante && t.estActive(_grilleCourante));
    }

    /** La phrase de Grégoire, telle quelle. « X » est le NOM de la grille, jamais un identifiant. */
    function _phraseSourceCodes() {
        var nom = (_grilleCourante && typeof _grilleCourante.nom === 'string') ? _grilleCourante.nom.trim() : '';
        var phrase = 'Les codes de cette production viennent de sa grille « ' + (nom || 'sans nom') + ' ». Pour les modifier, ouvre la grille.';
        // #1132 (22 oct. 2026) : plusieurs critères algorithmiques — les codes ne vont qu'au premier, et on le dit.
        var e = (typeof window !== 'undefined') ? window.enoncesAlgo : null;
        var algos = (e && typeof e.criteresAlgorithmiques === 'function') ? e.criteresAlgorithmiques(_grilleCourante) : [];
        if (algos.length > 1) {
            var premier = (algos[0].nom || '').trim() || 'sans nom';
            phrase += ' Ils vont tous au critère « ' + premier + ' », le premier des ' + algos.length + ' critères algorithmiques de la grille.';
        }
        return phrase;
    }

    /**
     * Étape 2a (22 oct. 2026) — LES DEUX NOMS DU CRITÈRE DE LA COPIE : ce que le total des codes
     * compte (« 3 erreurs », « 3 unités manquantes »). Sans grille, ou sans noms : « erreur ».
     */
    function _texteNomsManquants() {
        var p = window.enoncesAlgo.NOMS_DE_REPLI;   // le repli que l'élève lit : une seule source
        return 'Ton critère algorithmique n’a pas encore ses deux noms : ce que tu comptes, et ce à quoi tu le rapportes. Écris-les dans la grille ; d’ici là, l’étudiant·e lit « '
            + p.erreurs.singulier + ' » et « ' + p.mots.singulier + ' ».';
    }
    function _critereDeLaCopie() {
        var e = (typeof window !== 'undefined') ? window.enoncesAlgo : null;
        return (e && _grilleCourante) ? e.critereAlgorithmique(_grilleCourante) : null;
    }
    function _nomsManquentACopie() {
        var e = (typeof window !== 'undefined') ? window.enoncesAlgo : null;
        var c = _critereDeLaCopie();
        return !!(e && c && e.nomsManquants(c).length);
    }
    function _totalCodesEnMots(total) {
        var e = (typeof window !== 'undefined') ? window.enoncesAlgo : null;
        if (!e) return total + ' erreur' + (total > 1 ? 's' : '');
        return total + ' ' + e.accorder(total, e.noms(_critereDeLaCopie()).erreurs);
    }

    /** Les entrées `errfr_*` d'OUTILS suivent la liste courante — et rien d'autre n'y reste. */
    function _regenererOutilsCodes() {
        Object.keys(OUTILS).forEach(function(k) { if (k.indexOf('errfr_') === 0) delete OUTILS[k]; });
        _codesCourants().forEach(function(t) {
            OUTILS[t.id] = { id: t.id, nom: t.nom, couleurBouton: t.couleur, curseur: 'crosshair', type: 'symbole', taille: 24 };
        });
    }

    /**
     * Lot 2 (3 sept. 2026) — la copie ouverte impose sa grille. Appelé à
     * `travaux-fichier-ouvert` (visionneuse) avec la grille résolue par
     * `codesAnnotation.grilleDeCopie` — copie orpheline, grille sans geste ou
     * introuvable : null, donc le repli — et à `travaux-fichier-ferme` avec null.
     * Régénère les outils, invalide les curseurs (le numéro d'un même code peut
     * changer d'une grille à l'autre), rend la palette et les compteurs. Un code
     * actif que la liste ne connaît plus laisse la place au stylo.
     */
    function _poserGrilleCourante(grille) {
        _adopterGrille(grille);
        rafraichirPalettesApresPersonnalisation();
        mettreAJourCompteursErreurs();
    }

    /** La Modélisation ouvre un document qui n'a pas de grille : la palette Codes revient au repli (1.289). */
    function oublierGrilleCourante() { _poserGrilleCourante(null); }

    function _adopterGrille(grille) {
        _grilleCourante = grille || null;
        _regenererOutilsCodes();
        invaliderCacheCurseurs();
        if (typeof outilActif === 'string' && outilActif.indexOf('errfr_') === 0 && !OUTILS[outilActif]) {
            setOutilActif('stylo');
        }
    }

    /**
     * #1213 (1er nov. 2026) — LA GRILLE A CHANGÉ, LA COPIE RESTE OUVERTE. Posée une seule fois à
     * l'ouverture, la grille de la palette restait celle d'avant le détour par Conception › Grilles,
     * jusqu'au rechargement (rapport de Grégoire : « n'enregistre pas », alors que c'était écrit).
     *
     * ⚠ AFFICHAGE SEUL, c'est pourquoi ce n'est pas `_poserGrilleCourante` :
     *   - `mettreAJourCompteursErreurs` verse le total au champ d'erreurs par un `input`, qui arme
     *     l'enregistrement automatique : préciser un mot de la grille réécrirait l'évaluation ouverte ;
     *   - `rafraichirPalettesApresPersonnalisation` recrée la palette flottante (sa disposition et son
     *     repli repartent de zéro) : ici, seul son contenu change.
     * Les poids relus servent au prochain geste sur la copie, comme après un rechargement.
     * Les codes déjà dessinés reprennent leur numéro ; leur couleur est celle écrite à leur pose.
     */
    function _relireGrilleDeLaCopie() {
        var t = _codes();
        var v = window.travauxVisionneuse;
        var fichier = (v && typeof v.getFichierActuel === 'function') ? v.getFichierActuel() : null;
        if (!t || !fichier) return;
        _adopterGrille(t.grilleDeCopie(fichier));
        var palette = document.getElementById('travaux-palette-erreurs-fr');
        if (palette) {
            var contenu = palette.querySelector('#travaux-errfr-contenu');
            if (contenu) contenu.innerHTML = genererContenuErreursFr();
            var engrenage = palette.querySelector('[data-action="travauxOutils.ouvrirEditionRetroErreursFr"]');
            if (engrenage) engrenage.title = _copieGouvernee() ? _phraseSourceCodes() : 'Personnaliser';
        }
        _afficherCompteursCodes(compterErreursFrancais());
        rafraichirPalette();   // le curseur du code actif, régénéré
        if (typeof travauxAnnotation !== 'undefined') travauxAnnotation.reRendreAnnotations();
    }

    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        window.addEventListener('travaux-fichier-ouvert', function(e) {
            var t = _codes();
            var fichier = (e && e.detail) ? e.detail.fichier : null;
            _poserGrilleCourante(t ? t.grilleDeCopie(fichier) : null);
        });
        window.addEventListener('travaux-fichier-ferme', function() { _poserGrilleCourante(null); });
        window.addEventListener('donnees-enregistrees', function(e) {
            var ecrite = (e && e.detail) ? e.detail.cle : null;
            if (ecrite && typeof window.cle === 'function' && ecrite === window.cle('grillesTemplates')) _relireGrilleDeLaCopie();
        });
    }

    // Valeurs par defaut des symboles (crochet/croix/interrogation)
    const _defautsSymboles = {
        crochet:       { nom: 'Crochet',       couleur: '#2e7d32', icone: '\u2714\uFE0E' },
        croix:         { nom: 'Croix',          couleur: '#c62828', icone: '\u2718' },
        interrogation: { nom: 'Interrogation',  couleur: '#e65100', icone: '?' }
    };

    // Sauvegarder les valeurs par defaut des erreurs FR avant toute personnalisation
    const _defautsNomsErrFr = {};
    const _defautsCouleursErrFr = {};
    (_codes() ? _codes().REPLI_DEFAUT : []).forEach(r => {
        _defautsNomsErrFr[r.id] = r.nom;
        _defautsCouleursErrFr[r.id] = r.couleur;
    });

    /* ===============================
       RETROACTIONS PAR DEFAUT (Observations + Erreurs FR)
       =============================== */

    const RETROACTIONS_OBSERVATIONS_DEFAUT = {
        // Phrases de l'export de Grégoire du 16 déc. 2026 (1.278), mot pour mot.
        // === Opérations ===
        'action-reperage':         "Tu identifies un élément, le nommes correctement et le présente avec exactitude.",
        'action-liaison':          "Tu relies des éléments entre eux (causalité, complémentarité, chronologie, etc.)",
        'action-ouverture':        "Tu appliques une idée générale à un cas particulier du texte.",
        'action-interpretation':   "Tu qualifies l'effet ou le sens que produit un élément.",
        'action-comparaison':      "Tu rapproches deux éléments pour en dégager les ressemblances et les différences.",
        'action-induction':        "Tu tires une idée générale de plusieurs exemples.",
        'action-inference':        "Tu déduis une information implicite à partir d’indices observables et de connaissances antérieures.",
        'action-integration':      "Tu rapproches deux idées en exploitant leur complémentarité.",

        // === Analyse ===
        'obs-approfondir':         "L'idée a un potentiel à développer davantage (tu paraphrases l’extrait ou tu résumes un passage de l’œuvre).",
        'obs-attention':           "L'idée est une généralisation abusive, un jugement de valeur ou un biais.",
        'obs-confusion':           "Plusieurs idées sont entremêlées dans une même explication sans relations explicites.",
        'obs-hoc':                 "L'hypothèse d'objectif de communication (l’intention d’écriture) n'est pas adéquatement identifiée.",
        'obs-integration':         "La preuve n'est pas syntaxiquement ou grammaticalement intégrée dans l'explication.",
        'obs-mecanisme':           "Le mécanisme (la stratégie d’écriture) n'est pas adéquatement identifié ou expliqué.",
        'obs-procede':             "Le procédé littéraire (le moyen appliqué) n'est pas adéquatement identifié ou expliqué.",
        'obs-relation':            "Le lien logique entre les deux idées est explicite.",
        'obs-repetition':          "L'idée est exprimée à plusieurs reprises sans approfondissement.",
        'obs-rupture':             "Des idées distinctes sont juxtaposées sans lien logique explicite entre elles.",
        'obs-sans-preuve':         "L'idée n'est pas soutenue par une preuve ou cette preuve a peu de lien avec l’explication.",
        'obs-longueur':            "La formulation nécessite de la synthèse et de la concision.",
        'action-incertain':        "L'explication ou le raisonnement est ambigu.",
        'action-incomplet':        "L'explication ou le raisonnement est inachevé. L’idée est nommée, mais n’est pas expliquée.",
        'action-inexact':          "L'explication ou le raisonnement comporte une erreur factuelle.",

        // === Signalement ===
        'sig-cible':               "Porter une attention particulière à ce point.",
        'sig-a-reviser':           "Erreur de français à réviser mais non comptabilisée.",
        'obs-soupcon':             "Il y a un soupçon d'utilisation non permise de l'intelligence artificielle.",
        'sig-manquant':            "Cette partie du travail est absente.",
        'sig-photo':               "Mets ton appareil bien parallèle au-dessus de ta feuille quand tu prends une photo stp. Ça facilite ma lecture.",

        // === Révision ===
        'rev-revise':              "La révision linguistique est correcte et adéquatement justifiée.",
        'rev-non-revise':          "La révision linguistique est incorrecte, incomplète et/ou inadéquatement justifiée.",
        'rev-objectif':            "L’objectif de révision est clairement formulé et atteignable.",
        'rev-refus':               "L’objectif de révision n’est pas clairement formulé ou atteignable.",
        'rev-correction':          "La correction est faite.",
        'rev-modification':        "La modification apportée est une amélioration significative.",
        'rev-amelioration':        "L’amélioration apportée est créative et originale.",

        // === Compréhension (niveaux SOLO), retirée du jeu fourni : lue sur les copies déjà tamponnées ===
        'comp-uni':           "Quelques concepts sont identifiés isolément.",
        'comp-multi':         "Les concepts sont multiples mais isolés.",
        'comp-relationnel':   "Les concepts sont multiples et reliés.",
        'comp-etendu':        "Les concepts sont intégrés et étendus à d'autres contextes."
    };

    // 3 sept. 2026 — les rétroactions par défaut des dix codes ont été DÉPLACÉES
    // dans js/codes-annotation.js (`RETROACTIONS_DEFAUT`), texte pour texte.

    /* ===============================
       LECTURE / ECRITURE RETROACTIONS PERSONNALISEES
       (Stockage NON-namespacé — indépendant du semestre)
       =============================== */

    function obtenirRetroactionsObservations() {
        return db.getSync('retroactionsObservations', null) || RETROACTIONS_OBSERVATIONS_DEFAUT;
    }

    function obtenirRetroactionsErreursFr() {
        return db.getSync('retroactionsErreursFr', null) || (_codes() ? _codes().RETROACTIONS_DEFAUT : {});
    }

    function sauvegarderRetroactionsObservations(obj) {
        db.setSync('retroactionsObservations', obj);
    }

    function sauvegarderRetroactionsErreursFr(obj) {
        db.setSync('retroactionsErreursFr', obj);
    }

    /* ===============================
       PERSONNALISATIONS (noms, icones, couleurs)
       Stockage NON-namespacé — indépendant du semestre
       =============================== */

    function obtenirPersonnalisationObservations() {
        return db.getSync('personnalisationObservations', null) || {};
    }

    function sauvegarderPersonnalisationObservations(obj) {
        db.setSync('personnalisationObservations', obj);
    }

    // Noms des categories de tampons
    const NOMS_CATEGORIES_DEFAUT = {
        action: 'Op\u00e9rations',   // 25 nov. 2026 : c'était « Action ». L'identifiant ne change pas ; un nom rangé par l'utilisateur reste.
        comprehension: 'Compr\u00e9hension',   // retirée de la palette le 16 déc. 2026 ; le nom sert aux copies déjà tamponnées
        observations: 'Analyse',                // 16 déc. 2026 : c'était « Observations ». Même règle.
        signalement: 'Signalement',
        revision: 'R\u00e9vision'
    };

    // Les noms rangés par l'utilisateur priment ; une catégorie fournie arrivée APRÈS son dernier enregistrement
    // (Signalement, Révision) prend son nom par défaut au lieu de montrer son identifiant.
    function obtenirNomsCategories() {
        return Object.assign({}, NOMS_CATEGORIES_DEFAUT, db.getSync('nomsCategoriesTampons', null) || {});
    }

    function sauvegarderNomsCategories(obj) {
        db.setSync('nomsCategoriesTampons', obj);
    }

    // Symboles Unicode personnalises (au-dela des 3 built-in)
    function obtenirSymbolesPerso() {
        return db.getSync('symbolesUnicodePerso', null) || [];
    }

    function sauvegarderSymbolesPerso(arr) {
        db.setSync('symbolesUnicodePerso', arr);
    }

    // Categories personnalisees (au-dela des 3 built-in)
    function obtenirCategoriesPerso() {
        return db.getSync('categoriesPerso', null) || [];
    }

    function sauvegarderCategoriesPerso(arr) {
        db.setSync('categoriesPerso', arr);
    }

    // Couleurs des categories
    // Couleurs par défaut des deux catégories fournies le 16 déc. 2026 (celles de l'export de Grégoire).
    // `action` et `observations` n'en ont pas d'office, comme avant ; un réglage de l'utilisateur prime.
    const COULEURS_CATEGORIES_DEFAUT = { signalement: '#ff0000', revision: '#22c55e' };

    function obtenirCouleursCategories() {
        return Object.assign({}, COULEURS_CATEGORIES_DEFAUT, db.getSync('couleursCategories', null) || {});
    }

    function sauvegarderCouleursCategories(obj) {
        db.setSync('couleursCategories', obj);
    }

    /**
     * Retourne la couleur de categorie pour un autocollant donne.
     * @param {string} autocollantId - ID de l'autocollant
     * @returns {string|null} Couleur hex ou null
     */
    function obtenirCouleurCategorieAutocollant(autocollantId) {
        if (tamponGardeSesCouleurs(autocollantId)) return null;   // #1244 : un emoji n'est pas repeint
        var autocollant = AUTOCOLLANTS.find(function(a) { return a.id === autocollantId; });
        // 20 déc. 2026 : un tampon sans définition suit la couleur de la catégorie qu'il reste de lui, si elle existe encore.
        if (!autocollant) autocollant = _resteDUnTampon(autocollantId);
        if (!autocollant) return null;
        var couleurs = obtenirCouleursCategories();
        return couleurs[autocollant.categorie] || null;
    }

    /**
     * #1244 (8 nov. 2026, décision de Grégoire) — UN TAMPON FAIT D'UN EMOJI GARDE SES COULEURS. Les tampons livrés sont
     * des dessins noirs, repeints dans la couleur de leur catégorie (et inversés en mode sombre) ; un emoji est déjà en
     * couleurs : ni teinte, ni inversion. Lu par la palette, la pose, le dessin de la copie, son export et la synthèse.
     * @param {string} autocollantId
     * @returns {boolean}
     */
    function tamponGardeSesCouleurs(autocollantId, fige) {
        var f = _tamponFige(fige, autocollantId);
        if (f) return !!f.emoji;   // lot T (1.279) : copie exportée, le dessin figé dit s'il garde ses couleurs
        var pers = obtenirPersonnalisationObservations()[autocollantId];
        return !!(pers && pers.emoji);
    }

    /**
     * #1244 — LA TEINTE D'UN TAMPON POSÉ, en un seul endroit (la copie à l'écran, la copie exportée) : aucune pour un
     * emoji, même enregistrée sur un tampon posé avant ; sinon celle enregistrée à la pose, ou la couleur de sa catégorie.
     * @param {string} autocollantId
     * @param {string} [teinteEnregistree] - `sticker.tint`
     * @param {Object} [fige] - le figé de la copie : un tampon qui y figure ne suit plus la couleur de sa catégorie
     * @returns {string|null}
     */
    function teinteDuTampon(autocollantId, teinteEnregistree, fige) {
        if (tamponGardeSesCouleurs(autocollantId, fige)) return null;
        var f = _tamponFige(fige, autocollantId);
        if (f) return teinteEnregistree || f.teinte || null;
        return teinteEnregistree || obtenirCouleurCategorieAutocollant(autocollantId);
    }

    /**
     * #1244 — L'IMAGE D'UN EMOJI : l'emoji écrit dans une image PNG carrée, comme si une image avait été importée pour le
     * tampon. Un emoji est un caractère de la police du système, pas un dessin que l'application pourrait reprendre :
     * l'image fige l'apparence qu'il a sur l'appareil où il est saisi, la même ensuite partout, PDF compris.
     * @param {string} emoji
     * @returns {string|null} dataURL PNG, ou null (rien à écrire, ou canevas indisponible)
     */
    function emojiEnImage(emoji) {
        var texte = String(emoji == null ? '' : emoji).trim();
        if (!texte) return null;
        try {
            var cote = 128;
            var canvas = document.createElement('canvas');
            canvas.width = cote;
            canvas.height = cote;
            var ctx = canvas.getContext('2d');
            if (!ctx) return null;
            ctx.font = '100px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
            // Centré à la main : sous WebKit (Safari, l'iPad), `textAlign = 'center'` place mal un emoji fait de plusieurs
            // caractères (❤️, 👍🏽, un drapeau, une famille) : décalé d'une demi-largeur, coupé de moitié. Sa largeur, elle,
            // est juste (mesuré le 8 nov. 2026, contre-vérification de #1244). Au-delà de la case, `maxWidth` le resserre.
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            var largeur = Math.min(ctx.measureText(texte).width || 0, cote);
            ctx.fillText(texte, (cote - largeur) / 2, cote / 2 + 6, cote);
            return canvas.toDataURL('image/png');
        } catch (e) {
            console.warn('[Travaux-Outils] Emoji non converti en image :', e && e.message);
            return null;
        }
    }

    /**
     * #1244 — le champ « ou un emoji » d'une ligne de tampon : il remplace l'image de la ligne par celle de l'emoji. Vidé,
     * il rend à la ligne l'image qu'elle avait avant l'emoji tapé (sans quoi l'image de l'emoji resterait, privée de son
     * drapeau, et serait repeinte).
     */
    function _brancherEmojiTampon(ligne) {
        var champ = ligne.querySelector('input[data-emoji-id]');
        var imgEl = ligne.querySelector('img[data-img-id]');
        if (!champ || !imgEl) return;
        var avant = null;   // l'image de la ligne avant l'emoji tapé
        champ.addEventListener('input', function() {
            var url = emojiEnImage(champ.value);
            if (!url) {
                if (avant) _rendreImageLigne(imgEl, avant);
                avant = null;
                return;
            }
            if (!avant || !imgEl.dataset.emoji) {   // une image choisie entre-temps devient l'image d'avant
                avant = { src: imgEl.getAttribute('src') || '', base64: imgEl.dataset.base64, emoji: imgEl.dataset.emoji, opacite: imgEl.style.opacity };
            }
            imgEl.src = url;
            imgEl.dataset.base64 = url;
            imgEl.dataset.emoji = champ.value.trim();
            imgEl.style.opacity = '1';
        });
    }

    /** #1244 — l'image d'une ligne de tampon, remise comme elle était (attributs absents compris). */
    function _rendreImageLigne(imgEl, etat) {
        imgEl.setAttribute('src', etat.src);
        if (etat.base64 === undefined) delete imgEl.dataset.base64; else imgEl.dataset.base64 = etat.base64;
        if (etat.emoji === undefined) delete imgEl.dataset.emoji; else imgEl.dataset.emoji = etat.emoji;
        imgEl.style.opacity = etat.opacite;
    }

    // 16 déc. 2026 : `comprehension` en sort (ses quatre tampons sont `legacy`), `signalement` et `revision` y entrent.
    var CATEGORIES_BUILTIN = ['action', 'observations', 'signalement', 'revision'];

    function obtenirOrdreCategories() {
        var ordre = db.getSync('ordreCategories', null);
        // Construire la liste complete : built-in + perso
        var tous = CATEGORIES_BUILTIN.slice();
        obtenirCategoriesPerso().forEach(function(c) { tous.push(c.id); });
        if (ordre && Array.isArray(ordre)) {
            var result = ordre.filter(function(id) { return tous.indexOf(id) !== -1; });
            tous.forEach(function(id) { if (result.indexOf(id) === -1) result.push(id); });
            return result;
        }
        return tous;
    }

    function sauvegarderOrdreCategories(arr) {
        db.setSync('ordreCategories', arr);
    }

    // =========================================================================
    // TAMPONS D'OBSERVATION — lot 1, « régler » (24 nov. 2026)
    // =========================================================================
    // Consigne : plans de travail/RAPPORT-2026-11-24-tampons-observation-lot-1.md. Deux données, et rien d'autre :
    //   · `categoriesObservation` (globale, comme `categoriesMasquees`) : la liste des identifiants des catégories que
    //     l'utilisateur dit « d'observation ». ABSENTE, elle vaut « aucune » : aucune catégorie ne l'est d'office, pas
    //     même une catégorie fournie, et rien ne s'écrit chez qui n'a rien réglé. À la fusion de deux codex, c'est une
    //     DONNÉE (elle n'est pas dans `REGLAGES_DE_L_APPAREIL`, codex.js).
    //   · `personnalisationObservations[id].critere` : le critère qu'un tampon déclare, facultatif. Texte libre, rogné,
    //     borné. Une catégorie qui cesse d'être d'observation ne l'efface pas : il n'est plus MONTRÉ, mais il VOYAGE
    //     toujours (retouche du 24 nov., 15 h 35 : décocher, exporter puis réimporter l'effaçait ; aucune donnée ne
    //     se perd sans retour). Le jeu exporté et les cinq gestes de la bibliothèque l'emportent, cochée ou non.
    // Le lot 1 RÈGLE et fait VOYAGER. Le lot 2 (24 nov.) les fait lire par l'écran « Observer » (`tamponsDObservation`) ;
    // la copie : lot suivant.
    const CLE_CATEGORIES_OBSERVATION = 'categoriesObservation';
    const LONGUEUR_MAX_CRITERE_TAMPON = 200;
    // La phrase d'aide : acceptée par Grégoire le 22 nov. 2026, mot pour mot. Les autres mots de ce bloc : acceptés
    // par Grégoire le 24 nov. 2026 à 15 h 31, avec un retrait (la seconde phrase de l'aide des catégories) :
    // plans de travail/TEXTES-2026-11-24-tampons-observation-lot-1.md.
    const AIDE_TAMPON_OBSERVATION = 'Un tampon d’observation nomme ce que tu vois l’étudiant·e faire. La cause, tu la chercheras avec elle ou lui.';
    const MOTS_OBSERVATION = {
        caseCategorie: 'D’observation',
        aideCategories: 'Coche « D’observation » pour une catégorie dont les tampons disent ce que tu vois l’étudiant·e faire.',
        libelleCritere: 'Critère (facultatif)',
        aideCritere: 'Si ce tampon se rapporte à un critère d’une de tes cibles, écris-le ou choisis-le dans la liste. Tu peux laisser vide.',
        annonceCochee: function(nom) { return '« ' + nom + ' » est maintenant une catégorie d’observation. Chacun de ses tampons peut déclarer un critère.'; },
        annonceDecochee: function(nom) { return '« ' + nom + ' » n’est plus une catégorie d’observation. Les critères déjà écrits sont gardés, mais ne sont plus montrés.'; },
        statsImport: function(n) { return ', dont ' + n + (n > 1 ? ' catégories d’observation' : ' catégorie d’observation'); }
    };

    /** Le critère déclaré, dans sa forme rangée : du texte, espaces resserrés, rogné, borné. Tout le reste rend ''. */
    function normaliserCritereTampon(texte) {
        if (typeof texte !== 'string') return '';
        return texte.replace(/\s+/g, ' ').trim().slice(0, LONGUEUR_MAX_CRITERE_TAMPON).trim();
    }

    /**
     * Les catégories d'observation, parmi celles qui existent sur ce poste. L'identifiant d'une catégorie à soi
     * supprimée peut rester dans la liste rangée : il est ignoré ici.
     */
    function _categoriesObservationRangees() {
        var rangees = db.getSync(CLE_CATEGORIES_OBSERVATION, null);
        if (!Array.isArray(rangees)) return [];
        var connues = CATEGORIES_BUILTIN.slice();
        obtenirCategoriesPerso().forEach(function(c) { connues.push(c.id); });
        return rangees.filter(function(id, i) {
            return typeof id === 'string' && connues.indexOf(id) !== -1 && rangees.indexOf(id) === i;
        });
    }

    /**
     * LA DÉMO (25 nov. 2026, décision de Grégoire) : dans la démo seulement, la catégorie fournie « Opérations »
     * (`action`) est une catégorie d'observation, pour que l'écran « Observer » y montre ses six tampons. C'est une
     * LECTURE : rien n'est rangé, donc rien de la démo ne s'écrit hors d'elle et il n'y a rien à défaire à la sortie.
     * Hors de la démo, aucune catégorie n'est cochée d'office. Ce qui VOYAGE (le jeu exporté) lit la liste rangée.
     */
    const CATEGORIE_OBSERVATION_DE_LA_DEMO = 'action';
    function _demoOuverte() { return db.getSync('demo-actif', null) === 'true'; }

    function obtenirCategoriesObservation() {
        var liste = _categoriesObservationRangees();
        if (_demoOuverte() && liste.indexOf(CATEGORIE_OBSERVATION_DE_LA_DEMO) === -1) liste.push(CATEGORIE_OBSERVATION_DE_LA_DEMO);
        return liste;
    }

    /** Range la liste. Rien n'est écrit quand rien n'était rangé et que la liste est vide (personne n'a rien réglé). */
    function sauvegarderCategoriesObservation(liste) {
        var avant = db.getSync(CLE_CATEGORIES_OBSERVATION, null);
        var apres = (Array.isArray(liste) && liste.length > 0) ? liste : null;
        if (JSON.stringify(Array.isArray(avant) ? avant : null) === JSON.stringify(apres) && (apres !== null || avant === null)) return;
        db.setSync(CLE_CATEGORIES_OBSERVATION, apres);
    }

    /** Le critère qu'un tampon déclare, que sa catégorie soit d'observation ou non : c'est ce qui VOYAGE. Sans tampon, ''. */
    function critereDuTampon(id) {
        var tampon = AUTOCOLLANTS.find(function(a) { return a.id === id; });
        if (!tampon) return '';
        var pers = obtenirPersonnalisationObservations()[id];
        return normaliserCritereTampon(pers && pers.critere);
    }

    /** Range le critère qu'un tampon arrive en déclarant (« Utiliser », depuis la bibliothèque). Vide : rien n'est écrit. */
    function declarerCritereTampon(id, critere) {
        var propre = normaliserCritereTampon(critere);
        if (!id || !propre) return;
        var persObj = obtenirPersonnalisationObservations();
        if (!persObj[id]) persObj[id] = {};
        persObj[id].critere = propre;
        sauvegarderPersonnalisationObservations(persObj);
    }

    // =========================================================================
    // LA BIBLIOTHÈQUE QUI MONTRE TOUT — lot 2 de la 1.280 (17 déc. 2026)
    // =========================================================================

    const MOTIF_DESSIN_DONNEE = /^data:image\/(png|jpeg|gif|webp|svg\+xml)[;,]/;

    /**
     * #1166 — range le dessin qu'un tampon de la bibliothèque apporte (« Utiliser dans ma palette ») LÀ OÙ LA PALETTE LE
     * LIT : `personnalisationObservations[id].imageBase64`. Avant, il partait dans `tamponsImages`, que rien ne lisait :
     * le tampon arrivait avec « ? ». Seule une donnée d'image est acceptée ; un dessin déjà rangé n'est pas remplacé.
     */
    function declarerDessinTampon(id, image) {
        if (!id || typeof image !== 'string' || !MOTIF_DESSIN_DONNEE.test(image)) return false;
        var persObj = obtenirPersonnalisationObservations();
        if (persObj[id] && persObj[id].imageBase64) return false;
        if (!persObj[id]) persObj[id] = {};
        persObj[id].imageBase64 = image;
        sauvegarderPersonnalisationObservations(persObj);
        return true;
    }

    /**
     * #1166, le stock — le dessin d'un tampon arrivé par « Utiliser » avant la 1.280 est resté dans `tamponsImages`.
     * Il est LU EN REPLI (palette, copie, figé), sans réécriture : rien ne change dans les données.
     */
    function _dessinPerdu1166(id) {
        var perdus = db.getSync('tamponsImages', null);
        var image = (perdus && typeof perdus === 'object' && Object.prototype.hasOwnProperty.call(perdus, id)) ? perdus[id] : '';
        return (typeof image === 'string' && MOTIF_DESSIN_DONNEE.test(image)) ? image : '';
    }

    // --- Le stock d'avant la 1.279, repris UNE FOIS au premier chargement (décisions de Grégoire, 17 déc. 2026, 15 h 27
    // et 15 h 28) :
    //   2c. « Retrouvés » : un tampon posé sur une copie, sans définition (effacé avant la 1.279), dont il reste un nom
    //       ou un dessin, reçoit une définition dans la catégorie « Retrouvés », retirée de la palette. Sans nom ni
    //       dessin, rien n'est créé.
    //   2d. Une copie exportée avant la 1.279 (marquée exportée, sans figé) fige ses tampons avec ce qu'ils sont ce
    //       jour-là. Sa date est celle de l'export : deux appareils aux mêmes réglages écrivent le même figé, et la
    //       fusion du codex n'y voit pas de conflit.
    // Écriture de la machine (comme `migrerIdsActionsRLO`) : tous les trimestres de la base, clos compris ; jamais dans
    // la démo. Le témoin est propre à l'appareil (clé `_…`). Un second chargement n'écrit rien.
    const CLE_FLAG_STOCK_TAMPONS_1280 = '_migration_tampons_stock_1280';
    const CATEGORIE_RETROUVES = 'retrouves';
    const NOM_CATEGORIE_RETROUVES = 'Retrouv\u00e9s';
    const DATE_FIGE_SANS_DATE_D_EXPORT = '2026-12-17T00:00:00.000Z';   // la veille de la 1.280 : une copie marquée exportée sans date

    /** Les clés de la base dont le nom se termine par `suffixe`, hors démo (`demo_…`). */
    function _clesDeTousLesTrimestres(suffixe) {
        var toutes = (typeof db.keysSync === 'function') ? db.keysSync() : Object.keys(localStorage);
        return toutes.filter(function(c) {
            return typeof c === 'string' && c.indexOf('demo_') !== 0 && c.charAt(0) !== '_'
                && c.length >= suffixe.length && c.lastIndexOf(suffixe) === c.length - suffixe.length
                && (c.length === suffixe.length || c.charAt(c.length - suffixe.length - 1) === '_');
        }).sort();
    }

    /** Les identifiants des tampons posés sur une annotation (un jeton s'écrit en lettres : absent). */
    function _idsDesTamponsPoses(annotation, dans) {
        var pages = (annotation && annotation.pages && typeof annotation.pages === 'object') ? annotation.pages : {};
        Object.keys(pages).forEach(function(p) {
            ((pages[p] && pages[p].stickers) || []).forEach(function(stk) {
                if (!stk || stk.texteTampon || typeof stk.autocollantId !== 'string' || !stk.autocollantId) return;
                dans[stk.autocollantId] = true;
            });
        });
    }

    /**
     * 2c — LECTURE SEULE : les définitions à créer pour les tampons posés sans définition, dont il reste un nom (repris,
     * ou gardé au registre des retirés) ou un dessin. Rend `[{ id, nom, categorie, nomCategorie, retire }]`, par identifiant.
     */
    function tamponsARetrouver() {
        var poses = {};
        _clesDeTousLesTrimestres('annotationsTravaux').forEach(function(cleA) {
            var annotations = db.getSync(cleA, null);
            if (Array.isArray(annotations)) annotations.forEach(function(a) { _idsDesTamponsPoses(a, poses); });
        });
        var connus = {};
        _defautsAutocollants.forEach(function(a) { connus[a.id] = true; });
        _tamponsASoiRanges().forEach(function(c) { connus[c.id] = true; });
        var pers = obtenirPersonnalisationObservations();
        var registre = obtenirTamponsRetires();
        var definitions = [];
        Object.keys(poses).sort().forEach(function(id) {
            if (connus[id]) return;
            var p = pers[id] || {};
            var nom = (typeof p.nom === 'string' && p.nom.trim()) || (registre[id] && typeof registre[id].nom === 'string' && registre[id].nom.trim()) || '';
            var dessin = (typeof p.imageBase64 === 'string' && p.imageBase64) || _dessinPerdu1166(id);
            if (!nom && !dessin) return;   // plus rien de lui : rien n'est créé
            definitions.push({ id: id, nom: nom || 'Sans nom', categorie: CATEGORIE_RETROUVES, nomCategorie: NOM_CATEGORIE_RETROUVES, retire: true });
        });
        return definitions;
    }

    /**
     * 2d — LECTURE SEULE : pour chaque liste de copies de la base, les copies marquées exportées, sans figé, qui portent
     * au moins un tampon lisible ce jour-là, avec le figé à leur écrire. Rend `[{ cle, figes: { <idCopie>: fige } }]`.
     */
    function copiesExporteesAFiger() {
        var plan = [];
        _clesDeTousLesTrimestres('fichiersTravaux').forEach(function(cleF) {
            var fichiers = db.getSync(cleF, null);
            if (!Array.isArray(fichiers)) return;
            var annotations = db.getSync(cleF.slice(0, cleF.length - 'fichiersTravaux'.length) + 'annotationsTravaux', null);
            if (!Array.isArray(annotations)) return;
            var figes = {};
            fichiers.forEach(function(f) {
                if (!f || !f.id || f.tamponsFiges || !(f.dateExport || f.blobStatut === 'exporte')) return;
                var annotation = annotations.find(function(a) { return a && a.fichierId === f.id; });
                var fige = annotation ? figerTamponsDeLaCopie(annotation, null, (typeof f.dateExport === 'string' && f.dateExport) || DATE_FIGE_SANS_DATE_D_EXPORT) : null;
                if (fige) figes[f.id] = fige;
            });
            if (Object.keys(figes).length > 0) plan.push({ cle: cleF, figes: figes });
        });
        return plan;
    }

    /**
     * Reprend le stock, une fois par appareil. Rend `{ retrouves, copiesFigees }`, ou null si rien n'a été tenté (déjà
     * fait, démo).
     */
    function reprendreStockDesTampons() {
        if (db.getSync(CLE_FLAG_STOCK_TAMPONS_1280, false) === true) return null;
        if (typeof estEnModeDemo === 'function' && estEnModeDemo()) return null;   // le témoin est global : la reprise passera hors de la démo
        // 2c d'abord : le figé d'une copie lit la définition retrouvée (son nom).
        var definitions = tamponsARetrouver();
        if (definitions.length > 0) {
            db.setSync('tamponsPersonnalises', _tamponsASoiRanges().concat(definitions));
        }
        var copiesFigees = 0;
        copiesExporteesAFiger().forEach(function(lot) {
            var fichiers = db.getSync(lot.cle, null);
            fichiers.forEach(function(f) {
                if (f && lot.figes[f.id] && !f.tamponsFiges) { f.tamponsFiges = lot.figes[f.id]; copiesFigees++; }
            });
            db.setSync(lot.cle, fichiers);
        });
        db.setSync(CLE_FLAG_STOCK_TAMPONS_1280, true);
        if (definitions.length > 0 && window.notifications && typeof notifications.info === 'function') {
            var n = definitions.length;
            notifications.info(n > 1 ? n + ' tampons retrouv\u00e9s' : 'Un tampon retrouv\u00e9',
                (n > 1 ? 'Ils \u00e9taient pos\u00e9s sur des productions, sans \u00eatre dans tes tampons. Tu les trouves' : 'Il \u00e9tait pos\u00e9 sur des productions, sans \u00eatre dans tes tampons. Tu le trouves')
                + ' dans ta biblioth\u00e8que de tampons, sous \u00ab\u00a0' + NOM_CATEGORIE_RETROUVES + '\u00a0\u00bb.');
        }
        return { retrouves: definitions.length, copiesFigees: copiesFigees };
    }

    /**
     * LOT 2, « OBSERVER » (24 nov. 2026) — les tampons que l'écran « Observer » offre : ceux des catégories d'observation,
     * dans l'ordre de la palette (les catégories, puis leurs tampons), sans les catégories ni les tampons masqués. Chaque
     * entrée est ce qu'une inscription COPIE au moment du geste : `{ id, nom, categorieId, categorieNom, critere, emoji }`.
     * Jamais l'image (elle se cherche par `imageDuTampon`). Sans catégorie d'observation : `[]`.
     * SUPPOSITION NOMMÉE : une catégorie fournie cochée « d'observation » est offerte même si sa préférence (taxonomie
     * SOLO) la retire de la palette d'Annoter : la cocher est un choix explicite.
     */
    function tamponsDObservation() {
        var cats = obtenirCategoriesObservation();
        if (cats.length === 0) return [];
        var catsMasquees = db.getSync('categoriesMasquees', null) || [];
        var elemMasques = _masquesDeLaPalette();
        var nomsCat = obtenirNomsCategories();
        var perso = obtenirCategoriesPerso();
        var persObs = obtenirPersonnalisationObservations();
        var liste = [];
        obtenirOrdreCategories().forEach(function(catId) {
            if (cats.indexOf(catId) === -1 || catsMasquees.indexOf(catId) !== -1) return;
            var aSoi = perso.find(function(c) { return c && c.id === catId; });
            var nomCat = nomsCat[catId] || (aSoi && aSoi.nom) || NOMS_CATEGORIES_DEFAUT[catId] || catId;
            obtenirAutocollantsOrdonnes(catId).forEach(function(a) {
                if (a.legacy || elemMasques.indexOf(a.id) !== -1) return;
                var pers = persObs[a.id] || {};
                liste.push({ id: a.id, nom: a.nom, categorieId: catId, categorieNom: nomCat,
                    critere: normaliserCritereTampon(pers.critere), emoji: (typeof pers.emoji === 'string') ? pers.emoji : '' });
            });
        });
        return liste;
    }

    /**
     * LOT 3, « SUR UNE PRODUCTION » (25 nov. 2026) — un tampon POSÉ sur une production est-il, à cet instant, un tampon
     * d'observation ? Oui si le tampon existe sur ce poste et que sa catégorie est cochée « D'observation » maintenant.
     * Rend alors ce qu'une inscription copierait (la forme de `tamponsDObservation`) ; sinon null. Un tampon posé ne garde
     * que son identifiant : son nom, sa catégorie et son critère sont lus AU PRÉSENT.
     * SUPPOSITION NOMMÉE : un tampon ou une catégorie MASQUÉS (retirés de la palette) restent lus : la trace est déjà sur
     * la production, et la retirer de la palette n'y retire rien (ce qu'« Observer » OFFRE, lui, suit les masques).
     */
    function tamponDObservation(id) {
        var a = AUTOCOLLANTS.find(function(x) { return x.id === id; });
        if (!a || a.legacy || !a.categorie) return null;
        // Un tampon créé puis supprimé reste dans la liste en mémoire jusqu'au rechargement de la page : c'est la liste
        // RANGÉE qui dit s'il existe encore (la trace lue est la même avant et après un rechargement).
        // Lot T (1.279) : un tampon à soi retiré garde sa définition, masquée. Pour les traces, il se lit comme
        // avant ce lot : au registre des retirés, sous son dernier nom (`tamponSuivi`).
        if (a.custom && !_tamponASoiEnPalette(id)) return null;
        if (obtenirCategoriesObservation().indexOf(a.categorie) === -1) return null;
        var aSoi = obtenirCategoriesPerso().find(function(c) { return c && c.id === a.categorie; });
        var nomCat = obtenirNomsCategories()[a.categorie] || (aSoi && aSoi.nom) || NOMS_CATEGORIES_DEFAUT[a.categorie] || a.categorie;
        var pers = obtenirPersonnalisationObservations()[id] || {};
        return { id: a.id, nom: a.nom, categorieId: a.categorie, categorieNom: nomCat,
            critere: normaliserCritereTampon(pers.critere), emoji: (typeof pers.emoji === 'string') ? pers.emoji : '' };
    }

    /**
     * L'image d'un tampon qui existe sur ce poste : `{ src, emoji }` (`emoji` : il garde ses couleurs, #1244), ou null
     * (tampon supprimé, ou sans image). Pour montrer une trace inscrite : le nom vient de l'inscription, l'image d'ici.
     */
    function imageDuTampon(id) {
        var a = AUTOCOLLANTS.find(function(x) { return x.id === id; });
        if (!a) return null;
        var src = imagesAutocollants[id] ? imagesAutocollants[id].src : (a.fichier ? DOSSIER_AUTOCOLLANTS + a.fichier : '');
        return src ? { src: src, emoji: tamponGardeSesCouleurs(id) } : null;
    }

    // =========================================================================
    // TAMPONS RETIRÉS — « Traces d'apprentissage », lot A de la 1.275 (14 déc. 2026)
    // =========================================================================
    // Décision de Grégoire (14 déc. 2026, 9 h 09, Q3 du cadrage) : un tampon supprimé reste compté sous son DERNIER NOM.
    // Un tampon posé ne garde que son identifiant (`autocollantId`) : sans rien de plus, sa trace devenait muette le jour
    // où le tampon quittait `tamponsPersonnalises`. `tamponsRetires` (globale, comme `tamponsPersonnalises`) garde, pour
    // chaque tampon à soi retiré, ce qu'il était au moment du retrait : `{ [id]: { nom, categorie, categorieNom, critere,
    // emoji, retireLe } }`. C'est une DONNÉE (elle voyage avec le codex, hors de REGLAGES_DE_L_APPAREIL), écrite aux
    // trois gestes qui retirent un tampon à soi : enregistrer la fenêtre des tampons, la réinitialiser, importer un jeu
    // (qui remplace). Rien n'y est jamais effacé ; un tampon qui revient (même identifiant) est relu au présent, et son
    // entrée reste sans effet.
    // Les tampons FOURNIS ne se suppriment pas (on les retire de sa palette : ils restent connus) : pas d'entrée.
    // ↻ Lot T de la 1.279 (17 déc. 2026) : un tampon à soi retiré N'EST PLUS EFFACÉ. Sa définition reste dans
    // `tamponsPersonnalises` (avec `nomCategorie`), son dessin et son nom repris dans `personnalisationObservations`,
    // sa phrase dans `retroactionsObservations` ; sa définition porte `retire: true` (il sort de la palette
    // et de la fenêtre des tampons ; la marque voyage avec le codex). Le registre continue d'être écrit aux mêmes gestes : il date le retrait et sert
    // les traces. « Retiré » se lit donc : absent de `tamponsPersonnalises` (stock d'avant ce lot) OU marqué `retire`.
    const CLE_TAMPONS_RETIRES = 'tamponsRetires';

    /** Les tampons à soi rangés (définitions), retirés compris. */
    function _tamponsASoiRanges() {
        var lus = db.getSync('tamponsPersonnalises', null);
        return Array.isArray(lus) ? lus.filter(function(c) { return c && c.id; }) : [];
    }

    /** Lot T : ce tampon à soi est-il rangé ET dans la palette (pas retiré) ? */
    function _tamponASoiEnPalette(id) {
        return _tamponsASoiRanges().some(function(c) { return c.id === id; }) && _idsASoiMasques().indexOf(id) === -1;
    }

    /**
     * Lot T : les identifiants des tampons à soi retirés de la palette. Le retrait est noté SUR la définition
     * (`retire: true`), pas dans `elementsMasques` : cette liste est un réglage de l'appareil, que le codex ne fait pas
     * voyager ; la définition, elle, voyage (décision de Grégoire, 17 déc. 2026 : « réglons ça pour tout le monde »).
     */
    function _idsASoiMasques() {
        return _tamponsASoiRanges().filter(function(c) { return c.retire === true; }).map(function(c) { return c.id; });
    }

    /** Ce que la palette ne montre pas : les fournis masqués sur cet appareil, et les tampons à soi retirés. */
    function _masquesDeLaPalette() {
        return (db.getSync('elementsMasques', null) || []).concat(_idsASoiMasques());
    }

    /**
     * Lot T : après un geste qui remplace tout (Réinitialiser, importer un jeu), ce que les tampons à soi qui sortent
     * de la palette gardent. `avant` : l'état lu AVANT le geste (`_etatDesTamponsASoi`). `idsRevenus` : les tampons que
     * le geste remet dans la palette. Rend les définitions gardées, leurs personnalisations et leurs phrases.
     */
    function _etatDesTamponsASoi() {
        return { ranges: _tamponsASoiRanges(), masques: _idsASoiMasques(), photo: _photographierTamponsASoi(),
            pers: obtenirPersonnalisationObservations(), phrases: db.getSync('retroactionsObservations', null) || {} };
    }
    function _garderTamponsSortants(avant, idsRevenus) {
        var gardes = { definitions: [], pers: {}, phrases: {}, ids: [] };
        avant.ranges.forEach(function(c) {
            if (idsRevenus.indexOf(c.id) !== -1) return;
            gardes.definitions.push(_definitionGardee(c, avant.photo));
            gardes.ids.push(c.id);
            // Le nom repris et le dessin restent ; le critère déclaré part, comme avant ce lot (ces deux gestes vident les
            // réglages d'observation ; le registre des retirés garde le critère pour les traces).
            if (avant.pers[c.id]) { gardes.pers[c.id] = Object.assign({}, avant.pers[c.id]); delete gardes.pers[c.id].critere; }
            if (Object.prototype.hasOwnProperty.call(avant.phrases, c.id)) gardes.phrases[c.id] = avant.phrases[c.id];
        });
        return gardes;
    }

    /** Lot T : la définition d'un tampon à soi qui sort de la palette, gardée avec le nom de sa catégorie d'alors. */
    function _definitionGardee(c, photo) {
        var garde = Object.assign({}, c, { retire: true });
        if (!garde.nomCategorie && photo && photo[c.id] && photo[c.id].categorieNom) garde.nomCategorie = photo[c.id].categorieNom;
        return garde;
    }

    /**
     * 19 déc. 2026 (Grégoire : « je veux pouvoir éliminer les doublons ») : retire UN tampon à soi de la palette, hors de
     * la fenêtre des tampons (la bibliothèque l'appelle). Le même effet que d'y retirer sa rangée puis d'enregistrer :
     * la définition reste, marquée `retire` (lot T) ; dessin, nom et phrase restent ; le registre date le retrait.
     * Rend le nom du tampon, ou null si ce n'est pas un tampon à soi encore dans la palette.
     */
    function retirerTamponASoiDeLaPalette(id) {
        if (!_tamponASoiEnPalette(id)) return null;
        var photo = _photographierTamponsASoi();
        var masquesAvant = _idsASoiMasques();
        var nom = '';
        var customs = _tamponsASoiRanges().map(function(c) {
            if (c.id !== id) return c;
            nom = (photo[id] && photo[id].nom) || c.nom || '';
            return _definitionGardee(c, photo);
        });
        db.setSync('tamponsPersonnalises', customs);
        _retenirTamponsRetires(photo, masquesAvant);
        if (window.annoncerEcritureUsager) window.annoncerEcritureUsager('tamponsPersonnalises');
        rechargerTamponsPersonnalises();
        return nom || id;
    }

    function obtenirTamponsRetires() {
        var lus = db.getSync(CLE_TAMPONS_RETIRES, null);
        return (lus && typeof lus === 'object' && !Array.isArray(lus)) ? lus : {};
    }

    /** Ce que sont les tampons à soi, maintenant : `{ [id]: { nom, categorie, categorieNom, critere, emoji } }`. À prendre
     *  AVANT un geste qui peut en retirer (l'import change les catégories avant les tampons). */
    function _photographierTamponsASoi() {
        var photo = {};
        var nomsCat = obtenirNomsCategories();
        var perso = obtenirCategoriesPerso();
        var persObs = obtenirPersonnalisationObservations();
        (db.getSync('tamponsPersonnalises', null) || []).forEach(function(c) {
            if (!c || !c.id) return;
            var catId = c.categorie || 'diagnostic';
            var aSoi = perso.find(function(x) { return x && x.id === catId; });
            var pers = persObs[c.id] || {};
            var enMemoire = AUTOCOLLANTS.find(function(a) { return a.id === c.id; });
            photo[c.id] = {
                nom: (enMemoire && enMemoire.nom) || c.nom || '',
                categorie: catId,
                categorieNom: nomsCat[catId] || (aSoi && aSoi.nom) || NOMS_CATEGORIES_DEFAUT[catId] || catId,
                critere: normaliserCritereTampon(pers.critere),
                emoji: (typeof pers.emoji === 'string') ? pers.emoji : ''
            };
        });
        return photo;
    }

    /** Après le geste : chaque tampon de la photo qui n'est plus dans la palette (absent de `tamponsPersonnalises`, ou
     *  masqué alors qu'il ne l'était pas : `masquesAvant`) entre au registre. Un tampon déjà retiré n'y est pas redaté. */
    function _retenirTamponsRetires(photo, masquesAvant) {
        var masques = _idsASoiMasques();
        var dejaRetires = masquesAvant || [];
        var restants = new Set(_tamponsASoiRanges().map(function(c) { return c.id; }).filter(function(id) { return masques.indexOf(id) === -1; }));
        dejaRetires.forEach(function(id) { restants.add(id); });
        var registre = obtenirTamponsRetires();
        var ajoutes = 0;
        var maintenant = new Date().toISOString();
        Object.keys(photo || {}).forEach(function(id) {
            if (restants.has(id)) return;
            registre[id] = Object.assign({}, photo[id], { retireLe: maintenant });
            ajoutes++;
        });
        if (ajoutes > 0) db.setSync(CLE_TAMPONS_RETIRES, registre);
    }

    /**
     * UN TAMPON SUIVI (lot A de la 1.275) : un tampon posé, s'il compte comme trace d'apprentissage à cet instant. D'abord
     * au présent (`tamponDObservation`) ; sinon, s'il a été retiré, sous son dernier nom, quand la catégorie où il vivait
     * est encore « d'observation » (marqué `retire: true`). Sinon null. Même forme que `tamponDObservation`.
     * SUPPOSITION NOMMÉE : un tampon d'une catégorie à soi SUPPRIMÉE ne compte plus (sa catégorie n'est plus d'observation).
     */
    function tamponSuivi(id) {
        var present = tamponDObservation(id);
        if (present) return present;
        if (AUTOCOLLANTS.some(function(a) { return a.id === id && !a.custom; })) return null;   // fourni, hors observation
        var r = obtenirTamponsRetires()[id];
        if (!r || !r.categorie || obtenirCategoriesObservation().indexOf(r.categorie) === -1) return null;
        var aSoi = obtenirCategoriesPerso().find(function(c) { return c && c.id === r.categorie; });
        var nomCat = obtenirNomsCategories()[r.categorie] || (aSoi && aSoi.nom) || NOMS_CATEGORIES_DEFAUT[r.categorie] || r.categorieNom || r.categorie;
        return { id: id, nom: r.nom || id, categorieId: r.categorie, categorieNom: nomCat,
            critere: normaliserCritereTampon(r.critere), emoji: (typeof r.emoji === 'string') ? r.emoji : '', retire: true };
    }

    /** Les noms des catégories d'observation, dans l'ordre de la palette (ce que la section du profil nomme). */
    function nomsCategoriesObservation() {
        var cats = obtenirCategoriesObservation();
        var nomsCat = obtenirNomsCategories();
        var perso = obtenirCategoriesPerso();
        return obtenirOrdreCategories().filter(function(id) { return cats.indexOf(id) !== -1; }).map(function(id) {
            var aSoi = perso.find(function(c) { return c && c.id === id; });
            return { id: id, nom: nomsCat[id] || (aSoi && aSoi.nom) || NOMS_CATEGORIES_DEFAUT[id] || id };
        });
    }

    /**
     * La fenêtre des tampons sert à tout le monde : les deux réglages ne s'y montrent que si une pratique par cibles
     * existe. MESURE RETENUE (supposition nommée au rapport) : un ensemble de cibles, avec au moins une cible, dans
     * le trimestre actif. Les textes de leurs critères servent de suggestions au champ du critère.
     */
    function criteresDesCiblesDefinies() {
        var ensembles = (window.EnsemblesCibles && typeof window.EnsemblesCibles.lireTous === 'function') ? window.EnsemblesCibles.lireTous() : [];
        var avecCibles = ensembles.filter(function(e) { return e && Array.isArray(e.cibles) && e.cibles.length > 0; });
        if (avecCibles.length === 0) return null;
        var textes = [];
        avecCibles.forEach(function(e) {
            e.cibles.forEach(function(c) {
                (c && Array.isArray(c.criteres) ? c.criteres : []).forEach(function(k) {
                    var t = normaliserCritereTampon(k && k.texte);
                    if (t && textes.indexOf(t) === -1) textes.push(t);
                });
            });
        });
        return textes;
    }

    function _htmlCaseObservation(catId, cochee) {
        return '<label class="travaux-retro-cat-observation">' +
            '<input type="checkbox" data-cat-observation-id="' + echapperHtml(catId) + '"' + (cochee ? ' checked' : '') + '>' +
            '<span>' + echapperHtml(MOTS_OBSERVATION.caseCategorie) + '</span></label>';
    }

    function _htmlAideObservation(catId, montree) {
        return '<div class="travaux-retro-observation-aide" data-observation-aide="' + echapperHtml(catId) + '"' + (montree ? '' : ' hidden') + '>' +
            '<p>' + echapperHtml(AIDE_TAMPON_OBSERVATION) + '</p>' +
            '<p>' + echapperHtml(MOTS_OBSERVATION.aideCritere) + '</p></div>';
    }

    function _htmlCritereTampon(id, critere, montre) {
        var idChamp = 'travaux-retro-critere-' + id;
        return '<div class="travaux-retro-critere"' + (montre ? '' : ' hidden') + '>' +
            '<label for="' + echapperHtml(idChamp) + '">' + echapperHtml(MOTS_OBSERVATION.libelleCritere) + '</label>' +
            '<input type="text" id="' + echapperHtml(idChamp) + '" class="travaux-retro-critere-input" data-critere-id="' + echapperHtml(id) + '"' +
            ' value="' + echapperHtml(critere) + '" maxlength="' + echapperHtml(String(LONGUEUR_MAX_CRITERE_TAMPON)) + '" list="travaux-retro-criteres-suggeres" autocomplete="off">' +
            '</div>';
    }

    /** La case d'une catégorie vient de changer : son aide et le champ du critère de chacun de ses tampons suivent. */
    function _suivreCaseObservation(modal, caseEl) {
        var catId = caseEl.dataset.catObservationId;
        var montre = caseEl.checked;
        modal.querySelectorAll('[data-observation-aide]').forEach(function(aide) {
            if (aide.dataset.observationAide === catId) aide.hidden = !montre;
        });
        var liste = document.getElementById('travaux-retro-obs-liste-' + catId);
        if (liste && modal.contains(liste)) liste.querySelectorAll('.travaux-retro-critere').forEach(function(bloc) { bloc.hidden = !montre; });
        var annonce = modal.querySelector('#travaux-retro-observation-annonce');
        var champNom = caseEl.closest('[data-cat-row]');
        champNom = champNom ? champNom.querySelector('input[data-cat-id]') : null;
        var nom = (champNom && champNom.value) || catId;
        if (annonce) annonce.textContent = montre ? MOTS_OBSERVATION.annonceCochee(nom) : MOTS_OBSERVATION.annonceDecochee(nom);
    }

    // =========================================================================
    // MIGRATION RLO — IDs `contenu-*` → `action-*` (chantier 4, avril 2026)
    // =========================================================================
    // Renomme les 6 tampons de la catégorie Contenu/méthode pour refléter la
    // terminologie officielle (Repérage, Liaison, Ouverture + les 3 en difficulté).
    // Parcourt toutes les annotations de tous les semestres et réécrit les
    // `autocollantId` stockés. Renomme aussi les personnalisations de catégorie
    // (noms, ordres, couleurs) de `contenu` vers `action`.
    //
    // Idempotente : protégée par le flag `migrationRLO_ids_v1_done`.
    // S'exécute au démarrage après `db-ready` (certaines annotations volumineuses
    // vivent dans memoryCache chargé par syncToLocalStorageCache).

    const CLE_FLAG_MIGRATION_RLO = 'migrationRLO_ids_v1_done';

    const MAP_IDS_RLO = {
        'contenu-exact':     'action-reperage',
        'contenu-bien':      'action-liaison',
        'contenu-tres-bien': 'action-ouverture',
        'contenu-incertain': 'action-incertain',
        'contenu-incomplet': 'action-incomplet',
        'contenu-inexact':   'action-inexact'
    };

    function migrerIdsActionsRLO() {
        try {
            if (db.getSync(CLE_FLAG_MIGRATION_RLO, false) === true) return;

            var stickersMigres = 0;
            var clesAnnotationsMigrees = 0;

            // 1. Annotations : parcourir toutes les clés *annotationsTravaux
            //    (namespacées par semestre : h2026_annotationsTravaux, a2025_..., etc.)
            var clesStockage = new Set(Object.keys(localStorage));
            if (db && db.memoryCache && typeof db.memoryCache.keys === 'function') {
                var iter = db.memoryCache.keys();
                var suivant = iter.next();
                while (!suivant.done) {
                    clesStockage.add(suivant.value);
                    suivant = iter.next();
                }
            }

            clesStockage.forEach(function(cleStockage) {
                if (!cleStockage || cleStockage.indexOf('annotationsTravaux') === -1) return;
                var annotations = db.getSync(cleStockage, null);
                if (!Array.isArray(annotations)) return;

                var modifiee = false;
                annotations.forEach(function(annotation) {
                    if (!annotation || !annotation.pages || typeof annotation.pages !== 'object') return;
                    Object.keys(annotation.pages).forEach(function(numPage) {
                        var page = annotation.pages[numPage];
                        if (!page || !Array.isArray(page.stickers)) return;
                        page.stickers.forEach(function(sticker) {
                            if (sticker && sticker.autocollantId && MAP_IDS_RLO[sticker.autocollantId]) {
                                sticker.autocollantId = MAP_IDS_RLO[sticker.autocollantId];
                                modifiee = true;
                                stickersMigres++;
                            }
                        });
                    });
                });

                if (modifiee) {
                    db.setSync(cleStockage, annotations);
                    clesAnnotationsMigrees++;
                }
            });

            // 2. Noms de catégories personnalisés : renommer la clé `contenu` en `action`
            var noms = db.getSync('nomsCategoriesTampons', null);
            if (noms && typeof noms === 'object' && 'contenu' in noms) {
                if (!('action' in noms)) noms.action = noms.contenu;
                delete noms.contenu;
                db.setSync('nomsCategoriesTampons', noms);
            }

            // 3. Ordre des tampons dans la catégorie : renommer la clé + remapper les IDs
            var ordreCat = db.getSync('ordreAutocollants_contenu', null);
            if (Array.isArray(ordreCat)) {
                var nouvelOrdre = ordreCat.map(function(id) { return MAP_IDS_RLO[id] || id; });
                // Ne pas écraser un ordre déjà défini pour `action` (peu probable mais sûr)
                if (db.getSync('ordreAutocollants_action', null) === null) {
                    db.setSync('ordreAutocollants_action', nouvelOrdre);
                }
                db.removeSync('ordreAutocollants_contenu');
            }

            // 4. Couleurs de catégorie : renommer la clé interne
            var couleurs = db.getSync('couleursCategories', null);
            if (couleurs && typeof couleurs === 'object' && 'contenu' in couleurs) {
                if (!('action' in couleurs)) couleurs.action = couleurs.contenu;
                delete couleurs.contenu;
                db.setSync('couleursCategories', couleurs);
            }

            // 5. Ordre des catégories : remplacer `contenu` par `action` dans la liste
            var ordreCats = db.getSync('ordreCategories', null);
            if (Array.isArray(ordreCats)) {
                var iContenu = ordreCats.indexOf('contenu');
                if (iContenu !== -1) {
                    if (ordreCats.indexOf('action') === -1) {
                        ordreCats[iContenu] = 'action';
                    } else {
                        ordreCats.splice(iContenu, 1);
                    }
                    db.setSync('ordreCategories', ordreCats);
                }
            }

            // 6. Catégories masquées : remplacer `contenu` par `action`
            var catsMasquees = db.getSync('categoriesMasquees', null);
            if (Array.isArray(catsMasquees)) {
                var iCM = catsMasquees.indexOf('contenu');
                if (iCM !== -1) {
                    if (catsMasquees.indexOf('action') === -1) {
                        catsMasquees[iCM] = 'action';
                    } else {
                        catsMasquees.splice(iCM, 1);
                    }
                    db.setSync('categoriesMasquees', catsMasquees);
                }
            }

            // 7. Éléments masqués : remapper les IDs `contenu-*` → `action-*`
            var elemMasques = db.getSync('elementsMasques', null);
            if (Array.isArray(elemMasques)) {
                var elemModifie = false;
                for (var iE = 0; iE < elemMasques.length; iE++) {
                    if (MAP_IDS_RLO[elemMasques[iE]]) {
                        elemMasques[iE] = MAP_IDS_RLO[elemMasques[iE]];
                        elemModifie = true;
                    }
                }
                if (elemModifie) db.setSync('elementsMasques', elemMasques);
            }

            // 8. Raccourcis clavier : renommer les clés `contenu-*` → `action-*`
            var racc = db.getSync('raccourcisAnnotation', null);
            if (racc && typeof racc === 'object') {
                var raccModifie = false;
                Object.keys(MAP_IDS_RLO).forEach(function(ancien) {
                    if (ancien in racc) {
                        var nouveau = MAP_IDS_RLO[ancien];
                        if (!(nouveau in racc)) racc[nouveau] = racc[ancien];
                        delete racc[ancien];
                        raccModifie = true;
                    }
                });
                if (raccModifie) db.setSync('raccourcisAnnotation', racc);
            }

            db.setSync(CLE_FLAG_MIGRATION_RLO, true);
            // Silencieux sur installation vierge (0 sticker à migrer).
            if (stickersMigres > 0 || clesAnnotationsMigrees > 0) {
                console.warn('[travaux-outils] Migration RLO effectuée. Stickers migrés : '
                    + stickersMigres + ' (dans ' + clesAnnotationsMigrees + ' clé(s) d\'annotations)');
            }
        } catch (e) {
            console.error('[travaux-outils] Erreur pendant la migration RLO :', e);
        }
    }

    // Hook de démarrage : attendre que db soit prêt (certaines annotations peuvent
    // vivre uniquement dans memoryCache, chargé par syncToLocalStorageCache).
    //
    // ⚠ #414 (8 août 2026) : la garde était `db.ready` — vrai dès la fin
    // d'`init()`, soit avant que `syncToLocalStorageCache()` ait hydraté
    // `memoryCache`. C'est exactement la condition que le commentaire ci-dessus
    // cherchait à éviter : les annotations volumineuses vivant en IDB seul
    // étaient invisibles, la migration les sautait, et son drapeau
    // `migrationRLO_ids_v1_done` fermait la porte définitivement.
    window.auDbPret(migrerIdsActionsRLO);

    function obtenirOrdreAutocollants(categorie) {
        const key = 'ordreAutocollants_' + categorie;
        const ordre = db.getSync(key, null);
        const ids = AUTOCOLLANTS.filter(function(a) {
            if (a.legacy) return false;
            return a.categorie === categorie;
        }).map(a => a.id);
        if (ordre && Array.isArray(ordre)) {
            // Garder les IDs valides dans l'ordre sauvegarde, ajouter les nouveaux a la fin
            var result = ordre.filter(function(id) { return ids.indexOf(id) !== -1; });
            ids.forEach(function(id) { if (result.indexOf(id) === -1) result.push(id); });
            return result;
        }
        return ids;
    }

    function sauvegarderOrdreAutocollants(categorie, arr) {
        db.setSync('ordreAutocollants_' + categorie, arr);
    }

    function obtenirAutocollantsOrdonnes(categorie) {
        const ordre = obtenirOrdreAutocollants(categorie);
        const map = {};
        AUTOCOLLANTS.forEach(a => { map[a.id] = a; });
        return ordre.map(id => map[id]).filter(Boolean);
    }

    // #760 — Titres des catégories que les réglages ne nomment pas : les anciens
    // tampons (copies annotées avant le catalogue actuel) et un tampon que le
    // catalogue ne connaît plus (tampon personnel supprimé depuis).
    const NOMS_CATEGORIES_HORS_REGLAGES = {
        qualite: 'Qualité',
        diagnostic: 'Diagnostic',
        autres: 'Autres tampons'
    };

    /**
     * #760 (24 sept. 2026) — CE QUE L'ÉLÈVE LIT DES TAMPONS D'UNE COPIE : le seul
     * lecteur. La rétroaction générale (bloc « Observations »), la spécifique et le
     * PDF de synthèse le lisent ; chacun ne garde que sa mise en forme.
     *
     * Les réglages sont relus À CHAQUE APPEL (« les observations reposent sur les
     * paramètres actualisés », Grégoire, 24 sept.) : tampons personnels, noms,
     * textes, catégories personnelles, leurs noms et leur ordre. `AUTOCOLLANTS`
     * n'est pas la source : il n'est rafraîchi qu'au chargement du module et à
     * l'enregistrement du modal, pas après un import.
     *
     * - Un tampon posé n'est jamais tu : ancien tampon, tampon masqué de la palette,
     *   tampon personnel supprimé depuis (catégorie « autres »).
     * - Les jetons ne sont pas des observations : absents.
     * - Texte : clé PRÉSENTE dans l'objet enregistré → le choix de l'utilisateur,
     *   même vide ; clé ABSENTE → le texte par défaut. `obtenirRetroactionsObservations`
     *   rend l'objet enregistré OU les défauts, jamais leur fusion : un objet
     *   enregistré avant l'ajout d'un tampon n'a pas son texte.
     *
     * @param {Object} comptes - { autocollantId: nombre } (ex. `stats.tampons`)
     * @param {Object} [fige] - lot T (1.279) : le figé de la copie (`tamponsFiges`). Un tampon qui y figure est lu là
     *   (nom, phrase, catégorie et son nom) ; les autres, et l'ordre, dans les réglages du moment.
     * @returns {Array<{id: string, nom: string, tampons: Array<{id: string, nom: string, texte: string, nombre: number}>}>}
     *   Catégories dans l'ordre des réglages (puis les catégories hors réglages),
     *   tampons dans l'ordre de leur catégorie ; seules les catégories utilisées.
     */
    /** Lot T : range un tampon figé sous sa catégorie figée (`parCategorie`), et retient le nom figé de celle-ci. */
    function _rangerTamponFige(fg, id, nombre, parCategorie, nomsCategoriesFigees) {
        if (!fg) return false;
        let cat = fg.categorie || 'autres';
        let nomCategorie = fg.nomCategorie;
        if (cat === 'autres') {
            // 20 déc. 2026 : « autres » dans un figé dit que le tampon n'avait plus de définition ce jour-là, pas un
            // choix de l'enseignant. Sa catégorie se relit dans ce qu'il reste de lui ; nom, dessin et phrase restent figés.
            const garde = _categorieAuRegistre(id);
            if (garde && !_defautsAutocollants.some(a => a.id === id)) { cat = garde.categorie; nomCategorie = _nomDeCategorieDuMoment(cat, garde.nomGarde); }
        }
        if (nomCategorie && !nomsCategoriesFigees[cat]) nomsCategoriesFigees[cat] = nomCategorie;
        (parCategorie[cat] = parCategorie[cat] || []).push({
            id: id, nom: fg.nom || id, texte: _phraseLue(id, fg.nom, fg.phrase), nombre: nombre
        });
        return true;
    }

    function observationsDesTampons(comptes, fige) {
        if (!comptes || typeof comptes !== 'object') return [];
        const nomsCategoriesFigees = {};   // le nom figé d'une catégorie (le premier tampon figé qui la nomme)
        const nomsCategoriesGardees = {};  // lot T : le nom de la catégorie d'un tampon à soi retiré, gardé avec lui
        const idsJetons = Object.keys(TAMPONS_JETON_PAR_TYPE).map(k => TAMPONS_JETON_PAR_TYPE[k]);

        // Catalogue courant : le catalogue livré, puis les tampons personnels enregistrés.
        const catalogue = {};
        const rangCatalogue = {};
        _defautsAutocollants.forEach(a => { catalogue[a.id] = { id: a.id, nom: a.nom, categorie: a.categorie }; });
        const customs = db.getSync('tamponsPersonnalises', null);
        (Array.isArray(customs) ? customs : []).forEach(c => {
            if (c && c.id && !catalogue[c.id]) {
                // Lot 2 de la 1.280 : un tampon « retrouvé » reste sous « Autres tampons » dans ce que l'élève lit.
                if (c.categorie === CATEGORIE_RETROUVES) {
                    // 20 déc. 2026 : sous la catégorie gardée pour lui au registre quand il y en a une.
                    const garde = _categorieAuRegistre(c.id);
                    catalogue[c.id] = { id: c.id, nom: c.nom || '', categorie: garde ? garde.categorie : 'autres' };
                    if (garde && garde.nomGarde && !nomsCategoriesGardees[garde.categorie]) nomsCategoriesGardees[garde.categorie] = garde.nomGarde;
                    return;
                }
                catalogue[c.id] = { id: c.id, nom: c.nom || '', categorie: c.categorie || 'diagnostic' };
                if (c.nomCategorie && !nomsCategoriesGardees[catalogue[c.id].categorie]) nomsCategoriesGardees[catalogue[c.id].categorie] = c.nomCategorie;
            }
        });
        Object.keys(catalogue).forEach((id, i) => { rangCatalogue[id] = i; });

        const persObs = obtenirPersonnalisationObservations();
        const texteDe = _phraseDuMoment;

        // Les tampons posés, rangés par catégorie.
        const parCategorie = {};
        Object.keys(comptes).forEach(id => {
            const nombre = Number(comptes[id]) || 0;
            if (nombre <= 0) return;
            const def = catalogue[id];
            if ((def && def.categorie === 'jeton') || idsJetons.indexOf(id) !== -1) return;
            // Lot T (1.279) : copie exportée, le tampon se lit dans son figé.
            if (_rangerTamponFige(_tamponFige(fige, id), id, nombre, parCategorie, nomsCategoriesFigees)) return;
            // 20 déc. 2026 : un tampon sans définition se lit dans ce qu'il reste de lui (nom, catégorie du registre).
            const lu = def || _sourceDUnTamponASoi(id);
            const cat = lu.categorie;
            if (!def && lu.nomCategorie && !nomsCategoriesGardees[cat]) nomsCategoriesGardees[cat] = lu.nomCategorie;
            const nomLu = (persObs[id] && persObs[id].nom) || lu.nom || id;
            (parCategorie[cat] = parCategorie[cat] || []).push({
                id: id,
                nom: nomLu,
                texte: _phraseLue(id, nomLu, texteDe(id)),
                nombre: nombre
            });
        });

        // Ordre des catégories : celui des réglages, puis les autres dans l'ordre du catalogue.
        const ordreCats = obtenirOrdreCategories().slice();
        ['qualite', 'diagnostic'].concat(Object.keys(parCategorie), ['autres']).forEach(cat => {
            if (ordreCats.indexOf(cat) === -1) ordreCats.push(cat);
        });
        const noms = obtenirNomsCategories();
        const catsPerso = obtenirCategoriesPerso();

        const resultat = [];
        ordreCats.forEach(cat => {
            const tampons = parCategorie[cat];
            if (!tampons) return;
            // Ordre des tampons : celui des réglages de la catégorie, puis le catalogue.
            const ordreRegle = db.getSync('ordreAutocollants_' + cat, null);
            const rang = (id) => {
                const r = Array.isArray(ordreRegle) ? ordreRegle.indexOf(id) : -1;
                if (r !== -1) return r;
                return 100000 + (rangCatalogue[id] !== undefined ? rangCatalogue[id] : 100000);
            };
            tampons.sort((a, b) => (rang(a.id) - rang(b.id)) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
            const perso = catsPerso.find(c => c && c.id === cat);
            resultat.push({
                id: cat,
                nom: nomsCategoriesFigees[cat] || noms[cat] || (perso && perso.nom) || NOMS_CATEGORIES_DEFAUT[cat]
                    || nomsCategoriesGardees[cat] || NOMS_CATEGORIES_HORS_REGLAGES[cat] || cat,
                tampons: tampons
            });
        });
        return resultat;
    }

    function obtenirPersonnalisationErreursFr() {
        return db.getSync('personnalisationErreursFr', null) || {};
    }

    function sauvegarderPersonnalisationErreursFr(obj) {
        db.setSync('personnalisationErreursFr', obj);
    }

    // `obtenirOrdreErreursFr` est parti (lot 2) : l'ordre du repli se lit dans
    // `codesAnnotation` (numéro = position), et plus personne ne le lisait ici.
    // `sauvegarderOrdreErreursFr` reste : c'est l'écran de réglage qui l'écrit.

    function sauvegarderOrdreErreursFr(arr) {
        db.setSync('ordreErreursFr', arr);
    }

    /** Les dix du repli, dans l'ordre personnalisé — ce que l'écran de réglage édite. */
    function obtenirCodesOrdonnes() {
        return _codesRepli();
    }

    /* ===============================
       RACCOURCIS CLAVIER ANNOTATION
       =============================== */

    var _raccourcisCache = null;

    /**
     * Retourne le dictionnaire des raccourcis { itemId: touche }.
     * Génère les défauts si la clé n'existe pas encore.
     */
    // Raccourcis par défaut pour les outils/formes (lettres)
    var RACCOURCIS_OUTILS_DEFAUT = {
        position: 'v',     // V = déplacer (View)
        selection: 's',    // S = sélection
        stylo: 'd',        // D = dessiner
        surligneur: 'h',   // H = highlight
        texte: 't',        // T = texte
        gomme: 'e',        // E = effacer (eraser)
        cercle: 'o',       // O = ovale
        rectangle: 'r',    // R = rectangle
        fleche: 'l',       // L = ligne
        pointille: 'p',    // P = pointillé
        ondule: 'w'        // W = wave
    };

    function obtenirRaccourcisAnnotation() {
        if (_raccourcisCache) return _raccourcisCache;
        var stored = db.getSync('raccourcisAnnotation', null);
        if (stored && typeof stored === 'object' && Object.keys(stored).length > 0) {
            // Enrichir avec les raccourcis outils manquants (sans écraser)
            var modifie = false;
            var touchesUtilisees = new Set(Object.values(stored));
            Object.keys(RACCOURCIS_OUTILS_DEFAUT).forEach(function(id) {
                if (!(id in stored)) {
                    var touche = RACCOURCIS_OUTILS_DEFAUT[id];
                    if (!touchesUtilisees.has(touche)) {
                        stored[id] = touche;
                        touchesUtilisees.add(touche);
                        modifie = true;
                    }
                }
            });
            if (modifie) db.setSync('raccourcisAnnotation', stored);
            _raccourcisCache = stored;
            return _raccourcisCache;
        }
        // Générer les défauts : les outils et formes. La touche d'un code suit son numéro (`toucheDuCode`), rien à enregistrer.
        var defauts = {};
        Object.keys(RACCOURCIS_OUTILS_DEFAUT).forEach(function(id) {
            defauts[id] = RACCOURCIS_OUTILS_DEFAUT[id];
        });
        // Ne persister les défauts que si IDB a fini de charger.
        // Sinon les raccourcis personnalisés (en IDB) seraient écrasés
        // avant d'avoir été synchronisés en mémoire.
        //
        // ⚠ #414 (8 août 2026) : cette garde était `db.ready` — et ne faisait
        // donc PAS ce que la phrase ci-dessus annonce. `db.ready` passe à vrai
        // à la fin d'`init()`, soit AVANT `syncToLocalStorageCache()` : sur ce
        // créneau, `stored` est vide (les raccourcis personnalisés ne sont
        // encore qu'en IDB), on tombe dans cette branche « générer les défauts »,
        // et on ÉCRASE les raccourcis de l'utilisateur avec les défauts —
        // exactement l'accident que la garde devait empêcher. Seul
        // `window.dbReady` signifie « les données sont lisibles ».
        //
        // Repli sûr quand la DB n'est pas prête : on renvoie les défauts SANS
        // les persister, et l'invalidation du cache à `db-ready` (plus bas)
        // force un recalcul dès que les vraies valeurs sont hydratées.
        if (window.dbReady) {
            db.setSync('raccourcisAnnotation', defauts);
        }
        _raccourcisCache = defauts;
        return _raccourcisCache;
    }

    /**
     * Assigne une touche à un item (ou null pour supprimer le raccourci).
     */
    function definirRaccourci(itemId, touche) {
        var raccourcis = obtenirRaccourcisAnnotation();
        if (touche) {
            // Retirer la touche d'un éventuel ancien item
            // Les entrées `errfr_*` d'avant ne sont plus lues, et ne sont pas effacées : décision de Grégoire
            // (31 oct. 2026), aucune suppression irréversible de ses données.
            Object.keys(raccourcis).forEach(function(id) {
                if (raccourcis[id] === touche && id.indexOf('errfr_') !== 0) raccourcis[id] = '';
            });
            raccourcis[itemId] = touche;
        } else {
            raccourcis[itemId] = '';
        }
        db.setSync('raccourcisAnnotation', raccourcis);
        if (window.annoncerEcritureUsager) window.annoncerEcritureUsager('raccourcisAnnotation');   // lot F : geste hors témoin (définir un raccourci)
        _raccourcisCache = raccourcis;
    }

    /**
     * Lookup inverse : touche → itemId (ou null).
     */
    function obtenirItemParTouche(touche) {
        // Un chiffre va d'abord au code de ce numéro, même si un autre item (un tampon) avait reçu ce chiffre.
        var t = _codes();
        if (t) {
            var code = _codesCourants().find(function(c) { return t.toucheDuCode(c) === touche; });
            if (code) return code.id;
        }
        var raccourcis = obtenirRaccourcisAnnotation();
        var ids = Object.keys(raccourcis);
        for (var i = 0; i < ids.length; i++) {
            if (ids[i].indexOf('errfr_') !== 0 && raccourcis[ids[i]] === touche) return ids[i];
        }
        return null;
    }

    /**
     * Retourne la touche assignée à un item (ou null).
     */
    function obtenirRaccourciPourItem(itemId) {
        var raccourcis = obtenirRaccourcisAnnotation();
        return raccourcis[itemId] || null;
    }

    /**
     * Détermine le type d'un item par son ID et l'active.
     * @returns {boolean} true si un item a été activé
     */
    function activerItemParId(itemId) {
        if (!itemId) return false;
        // Code erreur français
        if (itemId.startsWith('errfr_') && OUTILS[itemId]) {
            setOutilActif(itemId);
            return true;
        }
        // Tampon (autocollant)
        if (AUTOCOLLANTS.some(function(a) { return a.id === itemId; })) {
            setAutocollantActif(itemId);
            return true;
        }
        // Outil de dessin
        if (OUTILS[itemId]) {
            setOutilActif(itemId);
            return true;
        }
        return false;
    }

    /**
     * Invalide le cache (après réordonnancement des codes, par ex.)
     */
    function invaliderCacheRaccourcis() {
        _raccourcisCache = null;
    }

    // Quand IDB finit de charger, invalider le cache des raccourcis
    // pour que la prochaine lecture récupère les vrais raccourcis
    // (au lieu des défauts temporaires générés avant le chargement IDB)
    //
    // #414 : `once: false` — l'invalidation doit être rejouée à CHAQUE
    // `db-ready`, l'événement étant réémis après un import (les raccourcis
    // importés doivent chasser ceux du cache). Le rattrapage couvre le cas où
    // l'événement est déjà passé : sans lui, le cache gardait les défauts
    // temporaires générés avant l'hydratation d'IDB.
    window.auDbPret(function() {
        _raccourcisCache = null;
    }, { once: false });

    /**
     * Applique les personnalisations (noms, images, couleurs) directement
     * sur les objets AUTOCOLLANTS et OUTILS (les codes d'erreur se lisent dans
     * `codesAnnotation` ; seule leur couleur est recopiée sur l'outil).
     * Appelée au démarrage et après chaque sauvegarde.
     */
    function appliquerPersonnalisations() {
        // --- Observations (autocollants) ---
        const persObs = obtenirPersonnalisationObservations();
        AUTOCOLLANTS.forEach((a, i) => {
            const defaut = _defautsAutocollants[i]; // undefined pour les tampons custom
            const pers = persObs[a.id];
            // Restaurer le nom par défaut puis appliquer la personnalisation
            a.nom = (pers && pers.nom) ? pers.nom : (defaut ? defaut.nom : a.nom);
            // Image personnalisée en base64 (#1166 : pour un tampon à soi sans dessin, celui resté dans `tamponsImages`)
            const dessin = (pers && pers.imageBase64) || (defaut ? '' : _dessinPerdu1166(a.id));
            if (dessin) {
                const img = new Image();
                const promesse = new Promise((resolve, reject) => {
                    img.onload = () => resolve(img);
                    img.onerror = () => reject(new Error('Echec chargement image personnalisée: ' + a.id));
                });
                promesse.catch(() => {});   // un dessin illisible ne casse rien : le tampon n'est pas peint
                img.src = dessin;
                imagesAutocollants[a.id] = img;
                promessesAutocollants[a.id] = promesse;
            } else if (defaut && defaut.fichier) {
                // Restaurer l'image par défaut depuis le fichier
                const img = new Image();
                const promesse = new Promise((resolve, reject) => {
                    img.onload = () => resolve(img);
                    img.onerror = () => reject(new Error('Echec chargement: ' + defaut.fichier));
                });
                img.src = DOSSIER_AUTOCOLLANTS + defaut.fichier;
                imagesAutocollants[a.id] = img;
                promessesAutocollants[a.id] = promesse;
            }
            // Tampons custom sans image : pas d'entrée dans le cache (placeholder gere par le rendu)
        });

        // --- Symboles built-in (crochet / croix / interrogation) ---
        ['crochet', 'croix', 'interrogation'].forEach(function(id) {
            var pers = persObs[id];
            var def = _defautsSymboles[id];
            OUTILS[id].nom = (pers && pers.nom) ? pers.nom : def.nom;
            OUTILS[id].couleurBouton = (pers && pers.couleur) ? pers.couleur : def.couleur;
            OUTILS[id].icone = (pers && pers.icone) ? pers.icone : def.icone;
        });

        // --- Symboles Unicode personnalisés ---
        // Nettoyer les anciens symboles custom de OUTILS
        Object.keys(OUTILS).forEach(function(k) { if (OUTILS[k].customSymbole) delete OUTILS[k]; });
        obtenirSymbolesPerso().forEach(function(s) {
            OUTILS[s.id] = {
                id: s.id,
                nom: s.nom || 'Symbole',
                icone: s.icone || '?',
                couleurBouton: s.couleur || '#888888',
                curseur: 'crosshair',
                type: 'symbole',
                taille: 30,
                customSymbole: true
            };
        });

        // --- Couleur de categorie sur les symboles ---
        var couleursCat = obtenirCouleursCategories();
        if (couleursCat.symboles) {
            ['crochet', 'croix', 'interrogation'].forEach(function(id) {
                OUTILS[id].couleurBouton = couleursCat.symboles;
            });
            obtenirSymbolesPerso().forEach(function(s) {
                if (OUTILS[s.id]) OUTILS[s.id].couleurBouton = couleursCat.symboles;
            });
        }

        // --- Codes d'erreur : les outils suivent la liste courante (repli
        // personnalisé, ou grille de la copie ouverte) — noms et couleurs compris.
        _regenererOutilsCodes();

        // Invalider le cache de curseurs (couleurs/images ont pu changer)
        invaliderCacheCurseurs();
    }

    // Appliquer les personnalisations au démarrage (après prechargerAutocollants)
    try { appliquerPersonnalisations(); } catch (e) { console.error('[Travaux-Outils] Erreur appliquerPersonnalisations:', e); }

    /* ===============================
       CONTENU RÉUTILISABLE DES PALETTES
       (pour ancrage colonne droite ET flottant)
       =============================== */

    /**
     * Génère le HTML interne de la liste des erreurs de français.
     * Utilisé par la colonne droite ancrée ET la palette flottante.
     * @returns {string} HTML de la .travaux-errfr-liste
     */
    function genererContenuErreursFr() {
        // Copie gouvernée par sa grille : la phrase qui le dit vit derrière
        // l'engrenage (voir la barre de titre et `ouvrirEditionRetroErreursFr`),
        // pas ici — coup d'œil de Grégoire : un bandeau prenait trop de place dans
        // l'espace de travail, et le message parle des paramètres que l'engrenage ouvre.
        let html = '<div class="travaux-errfr-liste">';
        const codes = _codesCourants();
        // 21 oct. 2026 (étape 0) — un critère né depuis l'étape 0 sans sous-critère n'a AUCUN code
        // (`codesAnnotation`, la marque) : plus les dix du français. La palette le dit, et où agir.
        if (!codes.length) html += '<p class="travaux-errfr-vide">Aucun code : ajoute des sous-critères à ton critère algorithmique, dans la grille.</p>';
        // Étape 2a (22 oct. 2026) — un critère neuf sans ses deux noms : la palette le dit, et où agir,
        // comme pour les sous-critères. Texte validé le 22 oct. (TEXTES-2026-10-22-noms-critere-algorithmique.md).
        if (_nomsManquentACopie()) html += '<p class="travaux-errfr-vide">' + echapperHtml(_texteNomsManquants()) + '</p>';
        codes.forEach((c) => {
            const actif = outilActif === c.id ? ' actif' : '';
            // `c.id` vient d'un champ libre du gabarit (le code d'un sous-critère) :
            // échappé, règle 1 — même si le module ne laisse passer qu'un jeton sûr.
            html += `<div class="travaux-errfr-item${actif}${_classeLongueurCode(c.numero)}" role="button" tabindex="0" aria-label="${echapperHtml(_libelleCode(c, 0))}" data-action="travauxOutils.setOutilActif" data-param="${echapperHtml(c.id)}" title="${echapperHtml(c.nom)}">`;
            html += `<span class="travaux-errfr-numero" style="background:${echapperHtml(c.couleur)}">${echapperHtml(String(c.numero))}</span>`;
            html += `<span class="travaux-errfr-nom">${echapperHtml(c.nom)}</span>`;
            html += `<span class="travaux-errfr-compteur u-hide" data-erreur="${echapperHtml(c.id)}"></span>`;
            html += '</div>';
        });
        html += '</div>';
        return html;
    }

    // LA FAMILLE DES PALETTES (consigne du 2 nov. 2026, § 1) — Annoter et Évaluer : même en-tête, un seul bouton de
    // version, sur les palettes qui en ont deux (la Rétroaction depuis la 1.276 ; « Paramètres » n'est plus une palette). ↔ et ↕ sont
    // retirés (la poignée du coin élargit ou allonge à la main). Le choix est une préférence, lue ici seulement :
    // les valeurs d'avant le lot (`dispositionPaletteCodes` à 'v' ou 'h', ↕ et ↔) se lisent comme l'étendue, un choix
    // « compacte » est gardé ; rien n'est réécrit tant qu'on ne touche pas au bouton. Défaut : l'étendue.
    const ICONE_VERSION_COMPACTE = '<svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true" fill="currentColor"><rect x="1" y="1" width="6" height="6" rx="1"/><rect x="9" y="1" width="6" height="6" rx="1"/><rect x="1" y="9" width="6" height="6" rx="1"/><rect x="9" y="9" width="6" height="6" rx="1"/></svg>';
    const ICONE_VERSION_ETENDUE = '<svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true" fill="currentColor"><rect x="1" y="1.5" width="4" height="4" rx="1"/><rect x="7" y="2.5" width="8" height="2" rx="1"/><rect x="1" y="10.5" width="4" height="4" rx="1"/><rect x="7" y="11.5" width="8" height="2" rx="1"/></svg>';
    const ID_PALETTE_EVALUATION = 'travaux-palette-eval-droite';
    const VERSIONS_PALETTES = {
        'travaux-palette-flottante': { pref: 'paletteAnnotationCompacte', classe: 'annotation-compacte' },
        'travaux-palette-erreurs-fr': { pref: 'dispositionPaletteCodes', classe: 'codes-compacte' },
        'travaux-palette-tampons': { pref: 'paletteTamponsCompacte', classe: 'tampons-compacte' },
        [ID_PALETTE_EVALUATION]: { pref: 'paletteEvaluationCompacte', classe: 'evaluation-compacte' },
        // 1.276, lot B : la Rétroaction a deux versions, elle aussi (onglets minces, outils dans l'en-tête, « Un mot » plié).
        'travaux-palette-eval-retro': { pref: 'paletteRetroactionCompacte', classe: 'retroaction-compacte' }
    };

    /** La palette s'ouvre-t-elle en compacte ? `true` (Annotation, Tampons, Évaluation) ou 'compacte' (Codes). */
    function estPaletteCompacte(id) {
        const v = VERSIONS_PALETTES[id];
        if (!v || typeof obtenirPreference !== 'function') return false;
        const lu = obtenirPreference(v.pref);
        return lu === true || lu === 'compacte';
    }

    function _texteBoutonVersion(compacte) {
        return compacte ? 'Passer \u00e0 la version \u00e9tendue' : 'Passer \u00e0 la version compacte';
    }

    /** Le bouton de version d'une palette, à poser à droite de l'en-tête, avant « − ». Son `title` dit ce qu'il fera. */
    function htmlBoutonVersion(id) {
        const compacte = estPaletteCompacte(id);
        const texte = _texteBoutonVersion(compacte);
        return '<button class="palette-flottante-toggle palette-bouton-version" data-action="travauxOutils.basculerVersionPalette" data-param="' + echapperHtml(id)
            + '" title="' + echapperHtml(texte) + '" aria-label="' + echapperHtml(texte) + '">' + (compacte ? ICONE_VERSION_ETENDUE : ICONE_VERSION_COMPACTE) + '</button>';
    }

    /** La palette porte la version choisie, et son bouton dit l'autre. Rien n'est écrit. */
    function appliquerVersionPalette(id) {
        const palette = document.getElementById(id);
        const v = VERSIONS_PALETTES[id];
        if (!palette || !v) return;
        const compacte = estPaletteCompacte(id);
        const changee = palette.classList.contains(v.classe) !== compacte;
        palette.classList.toggle(v.classe, compacte);
        const bouton = palette.querySelector(':scope > .palette-flottante-barre .palette-bouton-version');
        if (bouton) {
            const texte = _texteBoutonVersion(compacte);
            bouton.innerHTML = compacte ? ICONE_VERSION_ETENDUE : ICONE_VERSION_COMPACTE; // security-ok: constante, aucune donnée
            bouton.title = texte;
            bouton.setAttribute('aria-label', texte);
        }
        if (id === 'travaux-palette-erreurs-fr') _afficherNomCodeActif();
        if (changee && id === 'travaux-palette-flottante') _regenererContenuAnnotation();
    }

    /** Pose la version d'une palette (compacte ou étendue), retenue en préférence (par navigateur, donc par appareil). */
    function definirVersionPalette(id, compacte) {
        const v = VERSIONS_PALETTES[id];
        if (!v) return;
        const valeur = v.pref === 'dispositionPaletteCodes' ? (compacte ? 'compacte' : 'etendue') : !!compacte;
        if (typeof definirPreference === 'function') definirPreference(v.pref, valeur);
        appliquerVersionPalette(id);
    }

    /** Le geste du bouton : l'autre version. */
    function basculerVersionPalette(id) {
        definirVersionPalette(id, !estPaletteCompacte(id));
    }

    // Mots de l'ébauche validée (1er nov. 2026, 5 h 39).
    const TEXTE_AUCUN_CODE_ACTIF = 'Touche un code\u00a0: son nom para\u00eet ici.';

    /** Le nom du code, pour le lecteur d'écran ; `nb` : combien en sont posés sur la copie. */
    function _libelleCode(c, nb) {
        return 'Code ' + c.numero + ', ' + c.nom + (nb > 0 ? ', ' + nb + (nb > 1 ? ' posés' : ' posé') : '');
    }

    /**
     * La tuile d'un code de la version compacte : une case pour un ou deux caractères (un code libre de sous-critère
     * va jusqu'à 20, `codesAnnotation`). Mesuré à 188 pt : 33 pt la case, soit 3 caractères à 11 pt ; 5 sur deux cases ;
     * au-delà, toute la rangée, qui porte les 20. ↻ 8 déc. 2026 : 6 avant la police Luciole, plus large ; « WWWWWW » ne
     * tenait plus dans deux cases (verdict WebKit de la 1.269.0).
     */
    function _classeLongueurCode(numero) {
        const n = String(numero).length;
        if (n <= 2) return '';
        if (n === 3) return ' errfr-tuile-3';
        return n <= 5 ? ' errfr-tuile-2-cases' : ' errfr-tuile-rangee';
    }

    // LA LÉGENDE EN HAUT DE LA PALETTE (1.279, demande de Grégoire du 16 déc. 2026) : le nom du code ou du tampon touché
    // paraît juste sous la barre de titre, au-dessus des tuiles, dans Codes comme dans Tampons (versions compactes).
    // La ligne est une enfant de la palette, collée (`sticky`) sous la barre, qui l'est déjà : elle reste en vue quand
    // la palette défile, et le haut d'une palette est toujours à l'écran. Remplace la ligne fixée au bas de l'écran de
    // la 1.278 (une enfant de `body`, placée par script), et la ligne de Codes sous sa grille.

    /** Colle la légende sous la barre de titre, dont la hauteur est mesurée (elle diffère entre Codes et Tampons). */
    function _collerLegendeSousLaBarre(zone) {
        const barre = zone.parentElement && zone.parentElement.querySelector('.palette-flottante-barre');
        if (barre && barre.offsetHeight) zone.style.top = barre.offsetHeight + 'px';
    }

    /** Sous la barre de titre de la version compacte : le numéro et le nom du code actif. */
    function _afficherNomCodeActif() {
        const zone = document.getElementById('travaux-errfr-nom-actif');
        if (!zone) return;
        const codes = _codesCourants();
        const c = codes.find((code) => code.id === outilActif);
        zone.hidden = !codes.length;
        zone.textContent = c ? '' : TEXTE_AUCUN_CODE_ACTIF;
        zone.classList.toggle('code-choisi', !!c);
        if (c) {
            const numero = document.createElement('strong');
            numero.textContent = c.numero + '.';
            zone.append(numero, ' ' + c.nom);
        }
        _collerLegendeSousLaBarre(zone);
    }

    const TEXTE_AUCUN_TAMPON_ACTIF = 'Touche un tampon\u00a0: son nom para\u00eet ici.';

    /** Sous la barre de titre (Tampons en compacte) : le nom du tampon touché, repris de sa tuile, posé en texte. */
    function _afficherNomTamponActif() {
        const zone = document.getElementById('travaux-tampons-nom-actif');
        if (!zone) return;
        const tuile = document.querySelector('#travaux-palette-tampons .travaux-autocollant-item.actif .travaux-autocollant-nom');
        zone.textContent = tuile ? tuile.textContent : TEXTE_AUCUN_TAMPON_ACTIF;
        zone.classList.toggle('tampon-choisi', !!tuile);
        _collerLegendeSousLaBarre(zone);
    }

    /**
     * Génère le HTML interne des tampons (symboles + qualité + diagnostic).
     * Utilisé par la colonne droite ancrée ET la palette flottante.
     * @returns {string} HTML des 3 grilles d'autocollants
     */
    function genererContenuTampons() {
        let html = '';
        const nomsCat = obtenirNomsCategories();
        var catsMasquees = db.getSync('categoriesMasquees', null) || [];
        var elemMasques = _masquesDeLaPalette();
        // #1316 (1.275, décision de Grégoire du 14 déc. 2026) : la catégorie `action` (« Opérations ») paraît pour tout
        // le monde. La préférence « Observation des actions » qui la cachait est retirée avec le profil « Gestes
        // cognitifs » ; on retire la catégorie de sa palette comme les autres (masques, PR 136).
// 16 déc. 2026 : la catégorie `comprehension` (tampons SOLO) est retirée du jeu fourni ; la préférence
        // « Taxonomie SOLO » ne règle donc plus rien dans cette palette.

        // Les tuiles d'une catégorie d'images
        function _tuilesImage(categorie) {
            var tuiles = [];
            obtenirAutocollantsOrdonnes(categorie).forEach(function(a) {
                if (elemMasques.indexOf(a.id) !== -1) return;
                var imgSrc = imagesAutocollants[a.id] ? imagesAutocollants[a.id].src : (a.fichier ? DOSSIER_AUTOCOLLANTS + a.fichier : '');
                var actif = (getAutocollantActif() === a.id) ? ' actif' : '';
                var racc = obtenirRaccourciPourItem(a.id);
                var r = '<div class="travaux-autocollant-item' + actif + '" data-action="travauxOutils.setAutocollantActif" data-param="' + echapperHtml(a.id) + '" title="' + echapperHtml(a.nom) + (racc ? ' [' + racc + ']' : '') + '" aria-label="' + echapperHtml(a.nom) + '">';
                if (racc) r += '<span class="raccourci-badge raccourci-badge--coin">' + racc + '</span>';
                if (imgSrc) {
                    r += '<img src="' + echapperHtml(imgSrc) + '" alt="' + echapperHtml(a.nom) + '"' + (tamponGardeSesCouleurs(a.id) ? ' class="tampon-emoji"' : '') + '>';   // #1244
                } else {
                    r += '<span class="travaux-autocollant-sans-image">?</span>';
                }
                tuiles.push(r + '<span class="travaux-autocollant-nom">' + echapperHtml(a.nom) + '</span></div>');
            });
            return tuiles;
        }

        // Les tuiles des symboles : crochet, croix, interrogation, ceux de l'enseignant·e, puis ses images
        function _tuilesSymboles() {
            var tuiles = [];
            function tuile(id) {
                var outil = OUTILS[id];
                var actif = outilActif === id ? ' actif' : '';
                tuiles.push('<div class="travaux-autocollant-item' + actif + '" data-action="travauxOutils.setOutilActif" data-param="' + echapperHtml(id) + '" title="' + echapperHtml(outil.nom) + '" aria-label="' + echapperHtml(outil.nom) + '">'
                    + '<span style="font-size:var(--taille-titre-ecran); color:' + echapperHtml(outil.couleurBouton) + '; font-weight:bold;" aria-hidden="true">' + echapperHtml(outil.icone) + '</span>'
                    + '<span class="travaux-autocollant-nom">' + echapperHtml(outil.nom) + '</span></div>');
            }
            ['crochet', 'croix', 'interrogation'].forEach(function(id) {
                if (elemMasques.indexOf(id) === -1) tuile(id);
            });
            obtenirSymbolesPerso().forEach(function(s) {
                if (OUTILS[s.id]) tuile(s.id);
            });
            return tuiles.concat(_tuilesImage('symboles'));
        }

        // Generer les categories dans l'ordre personnalise
        var couleursCat = obtenirCouleursCategories();
        var repliees = _categoriesTamponsRepliees();
        obtenirOrdreCategories().forEach(function(catId) {
            if (catsMasquees.indexOf(catId) !== -1) return;
            var nomCat = nomsCat[catId] || catId;
            var coulCat = couleursCat[catId];
            var tuiles = catId === 'symboles' ? _tuilesSymboles() : _tuilesImage(catId);
            var repliee = repliees.indexOf(catId) !== -1;
            html += '<section class="tampons-categorie' + (repliee ? ' replie' : '') + '" data-categorie="' + echapperHtml(catId) + '">';
            html += '<div class="travaux-autocollants-label">';
            // Le titre replie ou déplie la catégorie. Le carré de couleur remplace le liseré gauche (Grégoire, 24 oct. :
            // pas de liseré dans l'app). echapperHtml : noms et couleurs sont personnalisables.
            html += '<button class="tampons-categorie-titre" data-action="travauxOutils.basculerCategorieTampons" data-param="' + echapperHtml(catId) + '" aria-expanded="' + (repliee ? 'false' : 'true') + '">';
            html += '<svg class="tampons-categorie-fleche" viewBox="0 0 20 20" aria-hidden="true"><path d="M 7 4 L 13 10 L 7 16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
            if (coulCat) html += '<span class="tampons-categorie-carre" style="background:' + echapperHtml(coulCat) + '"></span>';
            html += '<span class="tampons-categorie-nom">' + echapperHtml(nomCat) + '</span>';
            html += '<span class="tampons-categorie-compte">' + tuiles.length + (tuiles.length > 1 ? ' tampons' : ' tampon') + '</span>';
            html += '</button>';
            html += '</div>';
            html += '<div class="travaux-autocollants-grille">' + tuiles.join('') + '</div>';
            html += '</section>';
        });

        return html;
    }

    /** Les catégories de tampons repliées, sur cet appareil. */
    function _categoriesTamponsRepliees() {
        var repliees = db.getSync('categoriesTamponsRepliees', null);
        return Array.isArray(repliees) ? repliees : [];
    }

    /**
     * Replie ou déplie une catégorie de la palette Tampons, et s'en souvient d'une copie à l'autre. Sur place :
     * re-générer la palette la ferait défiler en haut.
     */
    function basculerCategorieTampons(catId) {
        var repliees = _categoriesTamponsRepliees();
        var repliee = repliees.indexOf(catId) === -1;
        db.setSync('categoriesTamponsRepliees', repliee ? repliees.concat(catId) : repliees.filter(function(c) { return c !== catId; }));
        document.querySelectorAll('.tampons-categorie').forEach(function(section) {
            if (section.dataset.categorie !== catId) return;
            section.classList.toggle('replie', repliee);
            section.querySelector('.tampons-categorie-titre').setAttribute('aria-expanded', repliee ? 'false' : 'true');
        });
    }

    let paletteErrFrVisible = false;

    /**
     * Bascule la palette flottante des erreurs de français
     */
    function togglePaletteErreursFrancais() {
        let palette = document.getElementById('travaux-palette-erreurs-fr');

        if (palette) {
            palette.remove();
            paletteErrFrVisible = false;
            majEtatBtnToggle('codes', false);
            return;
        }

        paletteErrFrVisible = true;
        palette = document.createElement('div');
        palette.id = 'travaux-palette-erreurs-fr';
        palette.className = 'palette-flottante';

        // Barre de titre
        let html = '<div class="palette-flottante-barre">';
        // Copie gouvernée par sa grille : l'engrenage reste (coup d'œil de Grégoire),
        // il porte la phrase et l'écran qu'il ouvre ne montre qu'elle.
        var titreEngrenage = _copieGouvernee() ? _phraseSourceCodes() : 'Personnaliser';
        html += '<div class="palette-barre-gauche">';
        html += '<span class="palette-flottante-titre"><span class="palette-grip" aria-hidden="true" title="Glisser pour déplacer">⠿</span>Codes<span id="travaux-errfr-total-pastille" class="travaux-errfr-total-pastille u-hide"></span></span>';
        html += '<button class="palette-flottante-toggle" data-action="travauxOutils.ouvrirEditionRetroErreursFr" title="' + echapperHtml(titreEngrenage) + '" aria-label="' + echapperHtml(titreEngrenage) + '"><img src="' + ICONS_DIR + 'luciole/reglages.svg" alt="" class="outil-svg-icon palette-toggle-icon"></button>';
        html += '</div>';
        html += '<div class="palette-barre-droite">';
        html += htmlBoutonVersion('travaux-palette-erreurs-fr');
        html += '<button class="palette-flottante-toggle" data-action="travauxOutils.togglePaletteErrFrReplie" title="Replier/D\u00e9plier">\u2212</button>';
        html += '</div></div>';

        // La version compacte ne dit le nom que du code actif : trois lignes réservées sous la barre de titre (1.279),
        // la palette ne bouge pas. Sans code (critère sans sous-critère), `_afficherNomCodeActif` cache la ligne.
        html += '<p class="palette-legende travaux-errfr-nom-actif" id="travaux-errfr-nom-actif" aria-live="polite">' + echapperHtml(TEXTE_AUCUN_CODE_ACTIF) + '</p>';
        // Contenu : liste verticale (réutilise la fonction partagée)
        html += '<div class="palette-flottante-contenu" id="travaux-errfr-contenu">';
        html += genererContenuErreursFr();
        html += '</div>';

        palette.innerHTML = html;

        // Insérer dans le layout annotation — haut à droite, moitié supérieure
        const cadre = _cadre();
        const layout = cadre ? cadre.zone : null;
        if (layout) {
            palette.style.top = '12px';
            palette.style.right = '12px';
            palette.style.left = 'auto';
            palette.style.height = 'calc(50% - 18px)';
            layout.appendChild(palette);
            if (typeof travauxDisposition !== 'undefined') travauxDisposition.noterOuverture(palette);
            configurerDragPalette(palette, layout);
        }
        appliquerVersionPalette('travaux-palette-erreurs-fr');
        if (typeof travauxDisposition !== 'undefined') travauxDisposition.reappliquer('annoter');
        majEtatBtnToggle('codes', true);
    }

    function fermerPaletteErreursFrancais() {
        paletteErrFrVisible = false;
        majEtatBtnToggle('codes', false);
        const palette = document.getElementById('travaux-palette-erreurs-fr');
        if (palette) palette.remove();
    }

    function togglePaletteErrFrReplie() {
        const palette = document.getElementById('travaux-palette-erreurs-fr');
        if (!palette) return;
        palette.classList.toggle('replie');
        var btns = palette.querySelectorAll('.palette-flottante-barre .palette-flottante-toggle');
        var btn = btns[btns.length - 1];
        if (btn) btn.textContent = palette.classList.contains('replie') ? '+' : '\u2212';
    }

    /**
     * Met à jour l'état enfoncé d'un bouton de la bande des palettes
     */
    function majEtatBtnToggle(nom, actif) {
        // Par leur rôle : Annoter et la Modélisation ont chacune leur bande (1.289), une seule est à l'écran.
        document.querySelectorAll('[data-bascule-palette="' + nom + '"]').forEach(function(btn) {
            btn.classList.toggle('actif', actif);
            btn.setAttribute('aria-pressed', actif ? 'true' : 'false');
        });
    }

    /** La visionneuse affichée, celle d'Annoter ou de la Modélisation (`travauxVisionneuse.cadreAffiche`, 1.289). */
    function _cadre() {
        const v = window.travauxVisionneuse;
        return v && typeof v.cadreAffiche === 'function' ? v.cadreAffiche() : null;
    }

    /* ===============================
       ETAT PALETTE
       =============================== */

    let outilActif = 'position';
    // La dernière ligne choisie donne son trait aux formes fermées (partie H). Au départ, plein ; rien n'est mémorisé.
    const TRAIT_DE_LA_LIGNE = { fleche: 'plein', pointille: 'pointille', ondule: 'ondule' };
    const FORMES_FERMEES = ['cercle', 'rectangle', 'polygone'];
    let traitCourant = 'plein';
    // LA DEUXIÈME BARRE D'ANNOTER (1.276, lot A) : Formes et Lignes tiennent chacune dans un bouton, qui montre la
    // dernière choisie. Au départ : le cercle et la droite.
    const FAMILLES_BARRE = { formes: ['cercle', 'rectangle', 'polygone'], lignes: ['fleche', 'pointille', 'ondule'] };
    const dernierDeFamille = { formes: 'cercle', lignes: 'fleche' };
    let couleurActive = COULEUR_DEFAUT;
    let epaisseurActive = OUTILS.stylo.epaisseurDefaut;
    // LE DERNIER TRAIT (1.278, Grégoire, 16 déc. 2026) : la forme, la ligne, l'extrémité, la couleur et l'épaisseur
    // reviennent telles qu'on les a laissées, d'un outil à l'autre et d'une ouverture à l'autre. L'épaisseur se garde
    // par bouton de la barre (stylo, surligneur, formes, lignes) : leurs étendues diffèrent (1 à 8, 10 à 40, 1 à 20).
    // Une préférence, `traitAnnotation` : par navigateur, donc par appareil, comme la barre détachée.
    const PREF_DERNIER_TRAIT = 'traitAnnotation';
    const POINTES_CONNUES = ['fin', 'debut', 'double', 'aucune'];
    const epaisseursGardees = {};
    let dernierTraitRelu = false;

    /** Le bouton de la barre dont l'outil garde l'épaisseur : 'stylo', 'surligneur', 'formes', 'lignes' ; sinon null. */
    function _groupeEpaisseur(id) {
        if (!OUTILS[id] || !OUTILS[id].epaisseurDefaut) return null;
        const famille = Object.keys(FAMILLES_BARRE).find(function(f) { return FAMILLES_BARRE[f].indexOf(id) !== -1; });
        return famille || id;
    }

    /** L'épaisseur d'un outil, ramenée dans son étendue ; null si la valeur n'est pas un nombre. */
    function _epaisseurDansLEtendue(id, val) {
        if (typeof val !== 'number' || !isFinite(val)) return null;
        return Math.max(OUTILS[id].epaisseurMin || 1, Math.min(OUTILS[id].epaisseurMax || 20, val));
    }

    /**
     * Relit le dernier trait, une fois, au premier montage des outils (le stockage est prêt). Chaque valeur est
     * vérifiée : une préférence abîmée ou venue d'ailleurs ne pose ni outil ni couleur inconnus.
     */
    function _relireDernierTrait() {
        if (dernierTraitRelu) return;
        dernierTraitRelu = true;
        const garde = typeof obtenirPreference === 'function' ? obtenirPreference(PREF_DERNIER_TRAIT) : null;
        if (!garde || typeof garde !== 'object') return;
        Object.keys(FAMILLES_BARRE).forEach(function(f) { if (FAMILLES_BARRE[f].indexOf(garde[f]) !== -1) dernierDeFamille[f] = garde[f]; });
        // La ligne gardée donne de nouveau son trait aux formes fermées : ce que le bouton montre est ce qui se trace.
        traitCourant = TRAIT_DE_LA_LIGNE[dernierDeFamille.lignes];
        if (POINTES_CONNUES.indexOf(garde.pointes) !== -1) flechePointes = garde.pointes;
        if (COULEURS.some(function(c) { return c.hex === garde.couleur; })) couleurActive = garde.couleur;
        const epaisseurs = garde.epaisseurs && typeof garde.epaisseurs === 'object' ? garde.epaisseurs : {};
        ['stylo', 'surligneur', 'formes', 'lignes'].forEach(function(g) {
            const ep = _epaisseurDansLEtendue(FAMILLES_BARRE[g] ? FAMILLES_BARRE[g][0] : g, epaisseurs[g]);
            if (ep !== null) epaisseursGardees[g] = ep;
        });
        const groupe = _groupeEpaisseur(outilActif);
        if (groupe && epaisseursGardees[groupe]) epaisseurActive = epaisseursGardees[groupe];
    }

    /** Écrit le dernier trait. Rien avant la première relecture : on n'écrase pas ce qu'on n'a pas encore lu. */
    function _garderDernierTrait() {
        if (!dernierTraitRelu || typeof definirPreference !== 'function') return;
        definirPreference(PREF_DERNIER_TRAIT, { formes: dernierDeFamille.formes, lignes: dernierDeFamille.lignes, pointes: flechePointes,
            couleur: couleurActive, epaisseurs: Object.assign({}, epaisseursGardees) });
    }
    let taillTexteActive = OUTILS.texte.tailleDefaut;

    /* ===============================
       GETTERS / SETTERS
       =============================== */

    function getOutilActif() {
        return OUTILS[outilActif] || OUTILS.stylo;
    }

    function setOutilActif(id) {
        if (OUTILS[id]) {
            outilActif = id;
            autocollantActif = null; // Desactiver le mode tampon
            if (TRAIT_DE_LA_LIGNE[id]) traitCourant = TRAIT_DE_LA_LIGNE[id];
            // La deuxième barre : le bouton Formes ou Lignes garde la dernière choisie, gardée aussi d'une ouverture à l'autre.
            Object.keys(FAMILLES_BARRE).forEach(function(f) { if (FAMILLES_BARRE[f].indexOf(id) !== -1) dernierDeFamille[f] = id; });
            // L'épaisseur laissée à cet outil (ou à sa famille) revient ; à défaut, celle de départ.
            if (OUTILS[id].epaisseurDefaut) {
                epaisseurActive = epaisseursGardees[_groupeEpaisseur(id)] || OUTILS[id].epaisseurDefaut;
            }
            if (FAMILLES_BARRE[_groupeEpaisseur(id)]) _garderDernierTrait(); // une forme ou une ligne : le bouton vient de changer
            // La glissière suit l'outil : son étendue (celle de `setEpaisseurActive` : 1 à 20 pour les formes et les lignes,
            // qui n'en déclarent pas) et sa valeur, maintenant que chaque outil retrouve la sienne.
            const slider = document.querySelector('.travaux-slider-epaisseur');
            if (slider && OUTILS[id].epaisseurDefaut) {
                slider.min = OUTILS[id].epaisseurMin || 1;
                slider.max = OUTILS[id].epaisseurMax || 20;
                slider.value = epaisseurActive;
            }
            // Notifier le changement (la tuile active suit, par `rafraichirPalette`)
            window.dispatchEvent(new CustomEvent('travaux-outil-change', {
                detail: { outil: OUTILS[id] }
            }));
            mettreAJourApercuTrait();
        }
    }

    /** Le trait que recevra une forme fermée, si l'outil actif en est une : 'pointille' ou 'ondule' ; plein = rien. */
    function traitPourFormeFermee(outil) {
        return estFormeFermee(outil.id) && traitCourant !== 'plein' ? traitCourant : null;
    }

    function estFormeFermee(type) {
        return FORMES_FERMEES.indexOf(type) !== -1;
    }

    function getCouleurActive() {
        const outil = getOutilActif();
        if (outil.couleurForce) return outil.couleurForce;
        return couleurActive;
    }

    function setCouleurActive(hex) {
        couleurActive = hex;
        _garderDernierTrait();
        window.dispatchEvent(new CustomEvent('travaux-couleur-change', {
            detail: { couleur: hex }
        }));
        mettreAJourApercuTrait();
    }

    function getEpaisseurActive() {
        return epaisseurActive;
    }

    function setEpaisseurActive(val) {
        const outil = getOutilActif();
        const minEp = outil.epaisseurMin || 1;
        const maxEp = outil.epaisseurMax || 20;
        epaisseurActive = Math.max(minEp, Math.min(maxEp, val));
        // Gardée pour cet outil ; l'outil de position ou de sélection n'a pas d'épaisseur à lui, rien n'est gardé.
        const groupe = _groupeEpaisseur(outilActif);
        if (groupe && epaisseursGardees[groupe] !== epaisseurActive) { epaisseursGardees[groupe] = epaisseurActive; _garderDernierTrait(); }
        // Synchroniser le slider
        const slider = document.getElementById('travaux-slider-epaisseur');
        if (slider) slider.value = epaisseurActive;
        mettreAJourApercuTrait();
        window.dispatchEvent(new CustomEvent('travaux-epaisseur-change', {
            detail: { epaisseur: epaisseurActive }
        }));
    }

    function incrementerEpaisseur() {
        setEpaisseurActive(epaisseurActive + 1);
    }

    function decrementerEpaisseur() {
        setEpaisseurActive(epaisseurActive - 1);
    }

    function getTailleTexte() {
        return taillTexteActive;
    }

    function setTailleTexte(val) {
        taillTexteActive = val;
    }

    /* ===============================
       APERCU DU TRAIT EN TEMPS REEL
       =============================== */

    /** Le petit trait de la rangée Épaisseur : l'épaisseur et la couleur courantes, plafonnées à la hauteur de la rangée. */
    function _styleApercuTrait() {
        const outil = getOutilActif();
        const epaisseur = Math.max(outil.epaisseurMin || 1, Math.min(epaisseurActive, outil.epaisseurMax || 20));
        return 'height:' + Math.min(epaisseur, 14) + 'px;background-color:' + getCouleurActive() + ';opacity:' + (outil.opacite || 1) + ';';
    }

    function mettreAJourApercuTrait() {
        const pxLabel = document.getElementById('travaux-epaisseur-px');
        if (pxLabel) pxLabel.textContent = getEpaisseurReellePixels() + ' px';
        const apercu = document.getElementById('travaux-apercu-trait');
        if (apercu) apercu.style.cssText = _styleApercuTrait();
    }

    /* ===============================
       CURSEUR PERSONNALISE (tampons + codes d'erreur)
       =============================== */

    function genererCurseurTampon(autocollantId) {
        if (_curseurCache['tampon_' + autocollantId]) return _curseurCache['tampon_' + autocollantId];
        const img = imagesAutocollants[autocollantId];
        if (!img || !img.complete || !img.naturalWidth) return 'copy';
        const taille = 32;
        const c = document.createElement('canvas');
        c.width = taille; c.height = taille;
        const ctx = c.getContext('2d');
        // Mode sombre : inverser — sauf un tampon fait d'un emoji, qui garde ses couleurs (#1244, contre-vérification du 8 nov.)
        const estModeSombre = !document.body.classList.contains('mode-clair');
        if (estModeSombre && !tamponGardeSesCouleurs(autocollantId)) ctx.filter = 'invert(1)';
        ctx.drawImage(img, 0, 0, taille, taille);
        const url = 'url(' + c.toDataURL() + ') 16 16, copy';
        _curseurCache['tampon_' + autocollantId] = url;
        return url;
    }

    function genererCurseurErrFr(outilId) {
        if (_curseurCache[outilId]) return _curseurCache[outilId];
        const outil = OUTILS[outilId];
        if (!outil) return 'crosshair';
        // Lot 2 — le numéro vient de la liste de la grille courante (ou du repli :
        // la position dans l'ordre, comme hier).
        const code = _codes() ? _codes().code(_grilleCourante, outilId).numero : outilId.replace('errfr_', '');
        const couleur = outil.couleurBouton || '#888';
        const taille = 32;
        const c = document.createElement('canvas');
        c.width = taille; c.height = taille;
        const ctx = c.getContext('2d');
        // Cercle colore
        ctx.fillStyle = couleur;
        ctx.beginPath();
        ctx.arc(taille / 2, taille / 2, taille / 2 - 1, 0, Math.PI * 2);
        ctx.fill();
        // Numero blanc
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold ' + Math.round(taille * 0.55) + 'px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(code, taille / 2, taille / 2 + 1);
        const url = 'url(' + c.toDataURL() + ') 16 16, crosshair';
        _curseurCache[outilId] = url;
        return url;
    }

    /** Le curseur de la Gomme : un cercle à son rayon, pour voir ce qu'elle touchera (souris ; le Pencil n'en montre pas). */
    function genererCurseurGomme() {
        if (_curseurCache.gomme) return _curseurCache.gomme;
        const rayon = OUTILS.gomme.rayon;
        const taille = 2 * rayon + 4;
        const c = document.createElement('canvas');
        c.width = taille; c.height = taille;
        const ctx = c.getContext('2d');
        // Deux cercles, blanc puis foncé : lisible sur la page comme sur un trait, dans les deux modes.
        ctx.lineWidth = 3; ctx.strokeStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(taille / 2, taille / 2, rayon, 0, Math.PI * 2); ctx.stroke();
        ctx.lineWidth = 1; ctx.strokeStyle = '#333344';
        ctx.beginPath(); ctx.arc(taille / 2, taille / 2, rayon, 0, Math.PI * 2); ctx.stroke();
        _curseurCache.gomme = 'url(' + c.toDataURL() + ') ' + (taille / 2) + ' ' + (taille / 2) + ', crosshair';
        return _curseurCache.gomme;
    }

    function invaliderCacheCurseurs() {
        _curseurCache = {};
    }

    /* ===============================
       COURBE DE PRESSION
       =============================== */

    /**
     * Applique une courbe de pression S (Hermite smoothstep)
     * pour un trait plus naturel
     * @param {number} pression - Pression brute (0-1)
     * @returns {number} Pression ajustee (0-1)
     */
    function courbeDePresson(pression) {
        if (pression <= 0) return 0;
        if (pression >= 1) return 1;
        // Hermite smoothstep: 3x^2 - 2x^3
        return pression * pression * (3 - 2 * pression);
    }

    /**
     * Calcule l'epaisseur d'un trait a un point donne, selon la pression.
     * Ne lit QUE ses arguments : l'outil et l'epaisseur sont ceux DU TRAIT (`trait.tool`, `trait.lineWidth`), jamais
     * ceux de la barre. Avant le 23 dec. 2026 (#1375), la fonction lisait l'outil et l'epaisseur actifs : un trait deja
     * pose changeait d'epaisseur a l'ecran et dans l'export selon ce qui etait choisi ensuite dans la barre.
     * @param {number} pressionBrute - Pression du stylet (0-1) ; absente ou nulle : pas de modulation
     * @param {string} outilId - Outil qui a trace le trait (`stylo`, `surligneur`)
     * @param {number} epaisseur - Epaisseur logique du trait (valeur de la glissiere au moment du trace)
     * @returns {number} Epaisseur logique a ce point
     */
    function calculerEpaisseurPression(pressionBrute, outilId, epaisseur) {
        const outil = OUTILS[outilId] || OUTILS.stylo;
        if (!outil.sensiblePression || !(pressionBrute > 0)) {
            return epaisseur;
        }

        const pressionAjustee = courbeDePresson(pressionBrute);
        const facteur = 0.5 + pressionAjustee * (outil.facteurPression - 0.5);
        return epaisseur * facteur;
    }

    /* ===============================
       TRAIT LISSE (23 dec. 2026)
       =============================== */

    // Les reglages du lissage, ceux de la page d'essai que Gregoire a retenue au Pencil le 23 dec. 2026. Les distances
    // sont en pixels de la page TELLE QU'ELLE ETAIT AFFICHEE AU TRACE (`trait.largeurAuTrace`) : le meme trait donne la
    // meme courbe a tout zoom et dans l'export.
    const LISSAGE = {
        ecartMin: 0.8,   // deux points plus proches que cela n'en font qu'un (tremble du capteur)
        passes: 3,       // passes de moyenne ponderee sur les voisins ; les deux bouts ne bougent pas
        pas: 1.5,        // longueur visee d'un segment de courbe, en pixels de la surface dessinee
        rayonPoint: 0.65 // un point sans mouvement (le point du i) : rayon = epaisseur x 0,65
    };

    // Les mots au Stylo (23 dec. 2026, #1377). Les traits ecrits de suite et proches forment un mot, que l'outil Selection
    // prend d'un toucher. Valeurs retenues par Gregoire au Pencil (page d'essai), FIXES : aucun reglage a l'ecran.
    const MOT_AU_STYLO = {
        espace: 0.5,     // ecart horizontal permis, en part de la hauteur de reference
        vertical: 0.8,   // ecart vertical permis, en part de l'ecart horizontal permis
        pauseMs: 1500,   // pause permise entre la fin d'un trait et le debut du suivant
        hauteurMin: 36   // plancher de la hauteur de reference, en pixels d'ecran (sans lui, « ou » se coupait)
    };

    /**
     * Boite d'une suite de points, dans leurs unites (fractions de page).
     * @param {Array<{x:number, y:number}>} points
     * @returns {{x1:number, y1:number, x2:number, y2:number}|null}
     */
    function boiteDesPoints(points) {
        if (!points || !points.length) return null;
        const b = { x1: Infinity, y1: Infinity, x2: -Infinity, y2: -Infinity };
        for (const p of points) {
            b.x1 = Math.min(b.x1, p.x); b.x2 = Math.max(b.x2, p.x);
            b.y1 = Math.min(b.y1, p.y); b.y2 = Math.max(b.y2, p.y);
        }
        return b;
    }

    /* ===============================
       LA GOMME (27 dec. 2026)
       =============================== */

    /** Distance d'un point au segment [a, b], dans leurs unites. */
    function _distancePointSegment(p, a, b) {
        const dx = b.x - a.x, dy = b.y - a.y;
        const l2 = dx * dx + dy * dy;
        const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2));
        return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
    }

    /** Les segments [a, b] et [c, d] se croisent-ils ? (croisement franc ; les bouts qui se touchent passent par la distance) */
    function _segmentsSeCroisent(a, b, c, d) {
        const cote = (p, q, r) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
        const d1 = cote(a, b, c), d2 = cote(a, b, d), d3 = cote(c, d, a), d4 = cote(c, d, b);
        return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
    }

    /**
     * Distance entre deux segments, dans leurs unites : 0 s'ils se croisent, sinon la plus petite distance d'un bout
     * a l'autre segment. Un segment peut n'etre qu'un point (ses deux bouts confondus). Fonction pure.
     */
    function distanceEntreSegments(a, b, c, d) {
        if (_segmentsSeCroisent(a, b, c, d)) return 0;
        return Math.min(_distancePointSegment(a, c, d), _distancePointSegment(b, c, d),
            _distancePointSegment(c, a, b), _distancePointSegment(d, a, b));
    }

    /**
     * La gomme n'enleve que l'ecriture au Stylo (Gregoire, 27 dec. 2026) : un trait de la page qui n'est pas un ancien
     * trait de surligneur (`tool: 'surligneur'`, d'avant les surlignages en forme). Les traits d'avant le 23 dec. 2026,
     * sans `mot` ni `largeurAuTrace`, en sont.
     */
    function estTraitDeStylo(trait) {
        return !!trait && trait.tool !== 'surligneur' && Array.isArray(trait.points) && trait.points.length > 0;
    }

    /**
     * Le passage de la gomme de `a` a `b` touche-t-il ce trait ? Fonction pure. La mesure se fait en pixels d'ecran,
     * segment contre segment : un geste rapide ne saute pas un trait fin, et un trait d'un seul point (le point du i)
     * compte. `a`, `b` sont en pixels de la page affichee (`w` x `h`) ; les points du trait, en fractions de page.
     * @param {Object} trait - Le trait (`points`)
     * @param {{x:number, y:number}} a - Le point precedent de la gomme (le meme que `b` au premier contact)
     * @param {{x:number, y:number}} b - Le point courant de la gomme
     * @param {number} w - Largeur de la page affichee, en pixels d'ecran
     * @param {number} h - Hauteur de la page affichee, en pixels d'ecran
     * @param {number} portee - Rayon de la gomme plus la demi-epaisseur du trait, en pixels d'ecran
     * @returns {boolean}
     */
    function traitToucheParLaGomme(trait, a, b, w, h, portee) {
        const boite = boiteDesPoints(trait.points);
        if (!boite) return false;
        if (Math.max(a.x, b.x) < boite.x1 * w - portee || Math.min(a.x, b.x) > boite.x2 * w + portee
            || Math.max(a.y, b.y) < boite.y1 * h - portee || Math.min(a.y, b.y) > boite.y2 * h + portee) return false;
        const pts = trait.points;
        let p = { x: pts[0].x * w, y: pts[0].y * h };
        if (pts.length === 1) return distanceEntreSegments(a, b, p, p) <= portee;
        for (let i = 1; i < pts.length; i++) {
            const q = { x: pts[i].x * w, y: pts[i].y * h };
            if (distanceEntreSegments(a, b, p, q) <= portee) return true;
            p = q;
        }
        return false;
    }

    /**
     * Reunit deux boites.
     * @returns {{x1:number, y1:number, x2:number, y2:number}}
     */
    function unirBoites(a, b) {
        return { x1: Math.min(a.x1, b.x1), y1: Math.min(a.y1, b.y1), x2: Math.max(a.x2, b.x2), y2: Math.max(a.y2, b.y2) };
    }

    /**
     * Dit si un trait rejoint le dernier mot ecrit. Fonction pure. Le trait le rejoint si la pause est d'au plus 1,5 s ET
     * si l'ecart horizontal est d'au plus 50 % de la hauteur de reference (vertical : 80 % de cette limite). La hauteur
     * de reference est la plus grande entre le mot, le trait et 36 px. Les boites sont en fractions de page (x et y
     * normalises separement) : la mesure se fait en pixels d'ecran, sur la page affichee de `w` x `h` pixels.
     * @param {{boite:Object, finMs:number}} mot - Le dernier mot : sa boite et la fin de son dernier trait
     * @param {{x1:number, y1:number, x2:number, y2:number}} boite - La boite du trait
     * @param {number} debutMs - Le debut du trait
     * @param {number} w - Largeur de la page affichee, en pixels d'ecran
     * @param {number} h - Hauteur de la page affichee, en pixels d'ecran
     * @returns {boolean}
     */
    function traitRejointLeMot(mot, boite, debutMs, w, h) {
        if (!mot || !mot.boite || !boite || !(w > 0) || !(h > 0)) return false;
        if (debutMs - mot.finMs > MOT_AU_STYLO.pauseMs) return false;
        const m = mot.boite;
        const ecartX = Math.max(0, boite.x1 - m.x2, m.x1 - boite.x2) * w;
        const ecartY = Math.max(0, boite.y1 - m.y2, m.y1 - boite.y2) * h;
        const hauteur = Math.max(MOT_AU_STYLO.hauteurMin, (m.y2 - m.y1) * h, (boite.y2 - boite.y1) * h);
        const limite = MOT_AU_STYLO.espace * hauteur;
        return ecartX <= limite && ecartY <= limite * MOT_AU_STYLO.vertical;
    }

    /**
     * Dit si un trait se dessine lisse. Seuls les traits traces depuis le 23 dec. 2026 portent `largeurAuTrace` : les
     * traits poses avant gardent leur dessin d'origine (segments droits), a l'ecran comme a l'export.
     * @param {Object} trait
     * @returns {boolean}
     */
    function traitEstLisse(trait) {
        return !!trait && trait.largeurAuTrace > 0;
    }

    /**
     * Calcule le dessin d'un trait lisse sur une surface de `w` x `h` pixels. Fonction pure : la meme pour le trait en
     * cours, le redessin de l'ecran et l'export.
     * Le lissage : les points trop rapproches sont fondus, puis chaque point (position et pression) prend trois fois la
     * moyenne ponderee de ses voisins ; la courbe passe par les milieux (Bezier quadratiques), decoupee en petits
     * segments dont l'epaisseur suit la pression.
     * @param {Object} trait - { points: [{x, y, pressure}] en fractions de page, tool, lineWidth, largeurAuTrace }
     * @param {number} w - Largeur de la surface, en pixels
     * @param {number} h - Hauteur de la surface, en pixels
     * @returns {{point: ({x:number, y:number, rayon:number}|null), segments: Array<{x1:number, y1:number, x2:number, y2:number, epaisseur:number}>}}
     *          `epaisseur` et `rayon` sont LOGIQUES (a multiplier par le ratio de resolution de l'appelant).
     */
    function calculerTraceLisse(trait, w, h) {
        if (!trait || !trait.points || !trait.points.length || !(w > 0) || !(h > 0)) return { point: null, segments: [] };
        const ref = trait.largeurAuTrace > 0 ? trait.largeurAuTrace : w;
        const versRefY = ref * h / w;        // la page garde ses proportions
        const versSurface = w / ref;         // pixels au trace -> pixels de la surface
        const large = (pression) => calculerEpaisseurPression(pression, trait.tool, trait.lineWidth);
        const P = trait.points.map((p) => ({ x: p.x * ref, y: p.y * versRefY, p: p.pressure > 0 ? p.pressure : 0 }));
        const q = fondrePointsRapproches(P);

        // Un point sans mouvement : le point du i.
        if (P.length < 2 || q.length < 2) {
            return {
                point: { x: P[0].x * versSurface, y: P[0].y * versSurface, rayon: large(P[0].p) * LISSAGE.rayonPoint },
                segments: []
            };
        }
        return { point: null, segments: courbeParLesMilieux(adoucirPoints(q), versSurface, large) };
    }

    /** Fond les points plus proches que `LISSAGE.ecartMin` ; le dernier point du trait est toujours garde. */
    function fondrePointsRapproches(P) {
        const q = [P[0]];
        for (const p of P) {
            const d = q[q.length - 1];
            if (Math.hypot(p.x - d.x, p.y - d.y) > LISSAGE.ecartMin) q.push(p);
        }
        if (q[q.length - 1] !== P[P.length - 1]) q.push(P[P.length - 1]);
        return q;
    }

    /** Moyenne ponderee des voisins (position et pression), `LISSAGE.passes` fois ; les deux bouts ne bougent pas. */
    function adoucirPoints(q) {
        for (let n = 0; n < LISSAGE.passes; n++) {
            q = q.map((p, i) => {
                const a = q[i - 1], b = q[i + 1];
                return (a && b) ? { x: (a.x + 2 * p.x + b.x) / 4, y: (a.y + 2 * p.y + b.y) / 4, p: (a.p + p.p + b.p) / 3 } : p;
            });
        }
        return q;
    }

    /** La courbe : des Bezier quadratiques de milieu en milieu, decoupees en segments dont l'epaisseur suit la pression. */
    function courbeParLesMilieux(q, versSurface, large) {
        const segments = [];
        let ax = q[0].x * versSurface, ay = q[0].y * versSurface, ae = large(q[0].p);
        const segment = (x, y, e) => {
            segments.push({ x1: ax, y1: ay, x2: x, y2: y, epaisseur: (ae + e) / 2 });
            ax = x; ay = y; ae = e;
        };
        for (let i = 1; i < q.length - 1; i++) {
            const dx = ax, dy = ay, e0 = ae;
            const kx = q[i].x * versSurface, ky = q[i].y * versSurface;
            const ex = (q[i].x + q[i + 1].x) / 2 * versSurface, ey = (q[i].y + q[i + 1].y) / 2 * versSurface;
            const e1 = large((q[i].p + q[i + 1].p) / 2);
            const n = Math.max(2, Math.ceil(Math.hypot(ex - dx, ey - dy) / LISSAGE.pas));
            for (let s = 1; s <= n; s++) {
                const u = s / n, v = 1 - u;
                segment(v * v * dx + 2 * u * v * kx + u * u * ex, v * v * dy + 2 * u * v * ky + u * u * ey, e0 + (e1 - e0) * u);
            }
        }
        const z = q[q.length - 1];
        segment(z.x * versSurface, z.y * versSurface, large(z.p));
        return segments;
    }

    /**
     * Dessine un trait lisse. Le contexte arrive regle par l'appelant (couleur, opacite, composition) ; la fonction pose
     * les bouts ronds et l'epaisseur. Appelee par l'ecran (trait en cours et redessin) et par l'export : un seul dessin.
     * @param {CanvasRenderingContext2D} ctx
     * @param {Object} trait
     * @param {number} w - Largeur de la surface, dans les unites du contexte
     * @param {number} h - Hauteur de la surface, dans les unites du contexte
     * @param {number} ratioResolution - Facteur de l'appelant entre epaisseur logique et unites du contexte
     */
    function dessinerTraitLisse(ctx, trait, w, h, ratioResolution) {
        const trace = calculerTraceLisse(trait, w, h);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        if (trace.point) {
            const rayonMin = w / (trait.largeurAuTrace > 0 ? trait.largeurAuTrace : w); // un pixel au trace
            ctx.fillStyle = ctx.strokeStyle;
            ctx.beginPath();
            ctx.arc(trace.point.x, trace.point.y, Math.max(rayonMin, trace.point.rayon * ratioResolution), 0, Math.PI * 2);
            ctx.fill();
            return;
        }
        for (const s of trace.segments) {
            ctx.lineWidth = s.epaisseur * ratioResolution;
            ctx.beginPath();
            ctx.moveTo(s.x1, s.y1);
            ctx.lineTo(s.x2, s.y2);
            ctx.stroke();
        }
    }

    /* ===============================
       EPAISSEUR RELATIVE A LA RESOLUTION
       =============================== */

    /**
     * Calcule l'epaisseur reelle en pixels ajustee a la resolution de l'image
     * @param {number} epaisseurLogique - Epaisseur logique (valeur du slider)
     * @returns {number} Epaisseur reelle en pixels canvas
     */
    function calculerEpaisseurReelle(epaisseurLogique) {
        const dims = (typeof travauxVisionneuse !== 'undefined' && travauxVisionneuse.getDimensionsOriginales)
            ? travauxVisionneuse.getDimensionsOriginales()
            : null;
        const largeurRef = (dims && dims.w) ? dims.w : RESOLUTION_REFERENCE;
        return epaisseurLogique * (largeurRef / RESOLUTION_REFERENCE);
    }

    /**
     * Retourne l'epaisseur reelle actuelle en pixels (pour affichage)
     * @returns {number}
     */
    function getEpaisseurReellePixels() {
        return Math.round(calculerEpaisseurReelle(epaisseurActive));
    }

    /* ===============================
       GENERATION HTML PALETTE
       =============================== */

    // #467 (relecture de Cowork, 9 oct.) : l'icône des outils et des formes est une balise <img> écrite par
    // l'application (OUTILS) ; aucune personnalisation ni import ne la réécrit (appliquerPersonnalisations ne touche
    // que les trois symboles). Elle part donc telle quelle ; seul le nom, qui reste du texte, est échappé.
    // Le badge va dans le coin : à l'installation, les dix outils ont une lettre, et un badge en ligne
    // élargirait son bloc au-delà des 188 px de la palette.
    function _boutonOutilAnnot(id) {
        const outil = OUTILS[id];
        const actif = outilActif === id ? ' actif' : '';
        const raccourci = obtenirRaccourciPourItem(id);
        return `<button class="travaux-btn-outil${actif}" data-outil="${id}" data-action="travauxOutils.setOutilActif" data-param="${id}" title="${echapperHtml(outil.nom)}${raccourci ? ' [' + raccourci + ']' : ''}">${outil.icone}${raccourci ? '<span class="raccourci-badge raccourci-badge--coin">' + raccourci + '</span>' : ''}</button>`;
    }

    function _groupeOutilsAnnot(titre, ids) {
        return '<div class="annot-groupe"><div class="travaux-palette-label">' + titre + '</div>'
            + '<div class="annot-bloc">' + ids.map(_boutonOutilAnnot).join('') + '</div></div>';
    }

    /** En haut de la palette détachée de la deuxième barre, à la place du verrou (resté dans la barre) : le retour, en mots. */
    function _htmlRattacherBarre() {
        return '<button class="annot-rattacher" id="travaux-btn-rattacher-barre" data-action="travauxOutils.rattacherBarreAnnotation">' + TEXTE_RATTACHER_BARRE + '</button>';
    }

    /** Les douze couleurs ; l'étendue les pose en deux rangées de six (`annot-couleurs-2-rangees`). */
    function _htmlCouleursAnnotation(classe) {
        let html = '<div class="annot-couleurs' + (classe ? ' ' + classe : '') + '">';
        COULEURS.forEach(c => {
            const actif = couleurActive === c.hex ? ' actif' : '';
            html += `<button class="travaux-btn-couleur${actif}" data-couleur="${c.hex}" data-action="travauxOutils.setCouleurActive" data-param="${c.hex}" title="${echapperHtml(c.nom)}" style="background-color: ${c.hex}"></button>`;
        });
        return html + '</div>';
    }

    /** Épaisseur : plus fin (−), glissière, plus épais (+), aperçu du trait, valeur. La même dans les deux versions.
     *  « − » et « + » remplacent ← et → (#1044, Grégoire, 9 déc. 2026) ; « Moins fin » disait l'inverse du geste. */
    function _htmlEpaisseurAnnotation() {
        const outilInit = getOutilActif();
        const minEp = outilInit.epaisseurMin || 1;
        const maxEp = outilInit.epaisseurMax || 20;
        let html = '<div class="annot-epaisseur">';
        html += `<button class="travaux-btn-epaisseur-inc" data-action="travauxOutils.decrementerEpaisseur" title="Plus fin" aria-label="Plus fin">&#x2212;</button>`;
        html += `<input type="range" class="travaux-slider-epaisseur" id="travaux-slider-epaisseur" min="${minEp}" max="${maxEp}" value="${epaisseurActive}" data-on-input="travauxOutils.setEpaisseurActiveFromSlider" aria-label="Épaisseur du trait">`;
        html += `<button class="travaux-btn-epaisseur-inc" data-action="travauxOutils.incrementerEpaisseur" title="Plus épais" aria-label="Plus épais">+</button>`;
        html += '<span class="annot-apercu-trait" aria-hidden="true"><span id="travaux-apercu-trait" style="' + _styleApercuTrait() + '"></span></span>';
        html += '<span id="travaux-epaisseur-px" class="travaux-epaisseur-px">' + getEpaisseurReellePixels() + ' px</span>';
        return html + '</div>';
    }

    // Les quatre extrémités, dessinées (15 déc. 2026) : en caractères, « ↔ » sortait en emoji sur l'iPad, d'une autre main
    // que « ← » et « → » (Grégoire). Même trait pour les quatre, 1,5, dans la couleur du texte.
    const _iconePointes = (traces) => '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h16"/>' + traces + '</svg>';
    const POINTE_GAUCHE = '<path d="M8 8l-4 4 4 4"/>';
    const POINTE_DROITE = '<path d="M16 8l4 4-4 4"/>';
    const MODES_POINTES = [
        { val: 'debut', label: _iconePointes(POINTE_GAUCHE), nom: 'D\u00e9but', titre: 'Pointe au d\u00e9but' },
        { val: 'double', label: _iconePointes(POINTE_GAUCHE + POINTE_DROITE), nom: 'Double', titre: 'Double pointe' },
        { val: 'fin', label: _iconePointes(POINTE_DROITE), nom: 'Fin', titre: 'Pointe \u00e0 la fin' },
        { val: 'aucune', label: _iconePointes(''), nom: 'Aucune', titre: 'Aucune pointe' }
    ];

    /** Le contenu de la version compacte (ébauche validée du 31 oct. 2026, `EBAUCHE-2026-10-31-palette-annotation.dc.html`). */
    function _contenuAnnotationCompacte() {
        let html = _htmlRattacherBarre();

        html += '<div class="annot-bande annot-bande-4">';
        html += _boutonOutilAnnot('position') + _boutonOutilAnnot('selection');
        html += '<button class="travaux-btn-outil" id="travaux-btn-dupliquer" data-action="travauxAnnotation.dupliquerSelection" title="Dupliquer la sélection"><img src="' + ICONS_DIR + 'luciole/copier.svg" alt="Dupliquer" class="outil-svg-icon"></button>';
        html += _boutonOutilAnnot('gomme');
        html += '</div>';

        html += '<hr class="separateur-horizontal">';

        // Outils et formes
        html += '<div class="annot-rangee">';
        html += pointeurOffert
            ? '<div class="annot-groupe"><div class="travaux-palette-label">Outils</div><div class="annot-bloc">'
                + '<button class="' + _classeTrait('stylo') + '"' + _attributsTrait('stylo') + '>' + TRAITS_DU_STYLO.stylo.icone() + '</button>'
                + '<button class="' + _classeTrait('pointeur') + '"' + _attributsTrait('pointeur') + '>' + TRAITS_DU_STYLO.pointeur.icone() + '</button>'
                + _boutonOutilAnnot('surligneur') + _boutonOutilAnnot('texte') + '</div></div>'
            : _groupeOutilsAnnot('Outils', ['stylo', 'surligneur', 'texte']);
        html += _groupeOutilsAnnot('Formes', ['cercle', 'rectangle', 'polygone']);
        html += '</div>';
        html += _htmlDureeDuPointeur();

        // Lignes et extrémités
        html += '<div class="annot-rangee">';
        html += _groupeOutilsAnnot('Lignes', ['fleche', 'pointille', 'ondule']);
        html += '<div class="annot-groupe travaux-options-fleche" id="travaux-options-fleche">';
        html += '<div class="travaux-palette-label">Extrémités</div>';
        html += '<div class="annot-bloc">';
        MODES_POINTES.forEach(m => {
            const act = flechePointes === m.val ? ' actif' : '';
            html += `<button class="travaux-btn-outil${act}" data-pointes="${m.val}" data-action="travauxOutils.setFlechePointes" data-param="${m.val}" title="${m.titre}">${m.label}</button>`;
        });
        html += '</div></div></div>';

        html += '<hr class="separateur-horizontal">';
        html += _htmlCouleursAnnotation('');   // sans intertitre : les pastilles sont explicites
        html += _htmlEpaisseurAnnotation();

        // En bas, comme dans l'étendue (Grégoire, 3 nov. 2026 : en haut, ces boutons s'accrochent au passage) : Annuler,
        // Supprimer, Rétablir, puis « Effacer la page ». Collés au bas de la palette quand elle défile.
        html += '<div class="annot-bas-compacte">';
        html += '<div class="annot-bande">';
        html += '<button id="travaux-btn-undo" class="btn btn-secondaire btn-tres-compact btn-icon-compact" data-action="travauxAnnotation.annuler" disabled title="Annuler (Ctrl+Z)"><img src="' + ICONS_DIR + 'luciole/annuler.svg" alt="Annuler" class="outil-svg-icon"></button>';
        html += '<button id="travaux-btn-supprimer" class="btn btn-secondaire btn-tres-compact btn-icon-compact" data-action="travauxAnnotation.supprimerSelection" disabled title="Supprimer la sélection (Delete)"><img src="' + ICONS_DIR + 'luciole/supprimer.svg" alt="Supprimer" class="outil-svg-icon"></button>';
        html += '<button id="travaux-btn-redo" class="btn btn-secondaire btn-tres-compact btn-icon-compact" data-action="travauxAnnotation.retablir" disabled title="Rétablir (Ctrl+Y)"><img src="' + ICONS_DIR + 'luciole/retablir.svg" alt="Rétablir" class="outil-svg-icon"></button>';
        html += '</div>';
        // Elle n'efface que la page affichée (`effacerPage`), comme son nom le dit désormais.
        html += '<button class="annot-effacer" data-action="travauxAnnotation.effacerPage" title="' + _motsEffacer().bulle + '">' + _motsEffacer().nom + '</button>';
        html += '</div>';
        return html;
    }

    /* LA VERSION ÉTENDUE (consigne du 2 nov. 2026, § 2), au doigt : les tuiles de Tampons — l'icône, le nom dessous, la
       lettre de raccourci en coin. Les MÊMES actions et les mêmes marques d'état que la compacte (`.travaux-btn-outil`,
       `data-outil`, `data-pointes`, `.travaux-btn-couleur`, les ids d'Annuler, Supprimer et Rétablir) : `rafraichirPalette`
       et `travauxAnnotation` les tiennent sans savoir quelle version est affichée. Les noms des tuiles sont les mots de
       la consigne ; la bulle garde le nom de l'outil et sa touche. */
    const NOMS_TUILES_ANNOTATION = {
        position: 'Déplacer', selection: 'Sélection', gomme: 'Gomme', stylo: 'Stylo', surligneur: 'Surligneur', texte: 'Texte',
        cercle: 'Cercle', rectangle: 'Rectangle', polygone: 'Polygone', fleche: 'Droite', pointille: 'Pointillée', ondule: 'Ondulée'
    };

    /** Une tuile : `contenu` (une icône écrite par l'application, jamais une donnée) et son nom, échappé. */
    function _tuileAnnot(attributs, contenu, nom, raccourci) {
        return '<button class="' + attributs.classe + ' annot-tuile"' + attributs.reste + '>'
            + '<span class="annot-tuile-icone">' + contenu + '</span><span class="annot-tuile-nom">' + echapperHtml(nom) + '</span>'
            + (raccourci ? '<span class="raccourci-badge raccourci-badge--coin">' + echapperHtml(raccourci) + '</span>' : '') + '</button>';
    }

    function _tuileOutilAnnot(id) {
        const outil = OUTILS[id];
        const raccourci = obtenirRaccourciPourItem(id);
        const titre = outil.nom + (raccourci ? ' [' + raccourci + ']' : '');
        return _tuileAnnot({ classe: 'travaux-btn-outil' + (outilActif === id ? ' actif' : ''), reste: ' data-outil="' + echapperHtml(id) + '" data-action="travauxOutils.setOutilActif" data-param="' + echapperHtml(id) + '" title="' + echapperHtml(titre) + '"' },
            outil.icone, NOMS_TUILES_ANNOTATION[id] || outil.nom, raccourci);
    }

    function _groupeTuilesAnnot(titre, tuiles, attributs) {
        return '<div class="annot-groupe"' + (attributs || '') + '><div class="travaux-palette-label">' + echapperHtml(titre) + '</div>'
            + '<div class="annot-tuiles annot-tuiles-' + tuiles.length + '">' + tuiles.join('') + '</div></div>';
    }

    // Une page barrée : distincte de la corbeille de « Supprimer », à la couleur d'alerte de sa tuile (currentColor).
    const ICONE_EFFACER_PAGE = '<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 2.5h7l3 3v12H5z"/><path d="M12 2.5v3h3"/><path d="M7.5 9.5l5 5M12.5 9.5l-5 5"/></svg>';

    function _contenuAnnotationEtendue() {
        const icone = (fichier) => '<img src="' + ICONS_DIR + fichier + '" alt="" class="outil-svg-icon">';
        let html = _htmlRattacherBarre();

        html += '<div class="annot-tuiles annot-tuiles-4">' + _tuileOutilAnnot('position') + _tuileOutilAnnot('selection')
            + _tuileAnnot({ classe: 'travaux-btn-outil', reste: ' id="travaux-btn-dupliquer" data-action="travauxAnnotation.dupliquerSelection" title="Dupliquer la sélection"' }, icone('luciole/copier.svg'), 'Dupliquer')
            + _tuileOutilAnnot('gomme') + '</div>';

        html += pointeurOffert
            // Deux rangées de deux : à quatre de front, « Pointeur » et « Surligneur » seraient coupés.
            ? '<div class="annot-groupe"><div class="travaux-palette-label">Outils</div><div class="annot-tuiles annot-tuiles-2">'
                + _tuileTrait('stylo') + _tuileTrait('pointeur') + _tuileOutilAnnot('surligneur') + _tuileOutilAnnot('texte') + '</div></div>' + _htmlDureeDuPointeur()
            : _groupeTuilesAnnot('Outils', ['stylo', 'surligneur', 'texte'].map(_tuileOutilAnnot));
        html += _groupeTuilesAnnot('Formes', ['cercle', 'rectangle', 'polygone'].map(_tuileOutilAnnot));
        html += _groupeTuilesAnnot('Lignes', ['fleche', 'pointille', 'ondule'].map(_tuileOutilAnnot));
        html += _groupeTuilesAnnot('Extrémités', MODES_POINTES.map(m => _tuileAnnot(
            { classe: 'travaux-btn-outil' + (flechePointes === m.val ? ' actif' : ''), reste: ' data-pointes="' + m.val + '" data-action="travauxOutils.setFlechePointes" data-param="' + m.val + '" title="' + echapperHtml(m.titre) + '"' },
            '<span class="annot-tuile-fleche">' + m.label + '</span>', m.nom)), ' class="travaux-options-fleche" id="travaux-options-fleche"');

        html += '<div class="annot-groupe"><div class="travaux-palette-label">Couleurs</div>' + _htmlCouleursAnnotation('annot-couleurs-2-rangees') + '</div>';
        html += '<div class="annot-groupe"><div class="travaux-palette-label">Épaisseur</div>' + _htmlEpaisseurAnnotation() + '</div>';

        // En bas, une seule rangée (Grégoire : en haut, ces boutons s'accrochent au passage). Collée au bas de la palette
        // quand elle défile : Annuler reste visible, quelle que soit la hauteur de la zone. « Effacer la page » en couleur
        // d'alerte ; son comportement ne change pas.
        html += '<div class="annot-tuiles annot-tuiles-4 annot-actions">';
        html += _tuileAnnot({ classe: 'btn-annot-action', reste: ' id="travaux-btn-undo" data-action="travauxAnnotation.annuler" disabled title="Annuler (Ctrl+Z)"' }, icone('luciole/annuler.svg'), 'Annuler');
        html += _tuileAnnot({ classe: 'btn-annot-action', reste: ' id="travaux-btn-supprimer" data-action="travauxAnnotation.supprimerSelection" disabled title="Supprimer la sélection (Delete)"' }, icone('luciole/supprimer.svg'), 'Supprimer');
        html += _tuileAnnot({ classe: 'btn-annot-action', reste: ' id="travaux-btn-redo" data-action="travauxAnnotation.retablir" disabled title="Rétablir (Ctrl+Y)"' }, icone('luciole/retablir.svg'), 'Rétablir');
        html += _tuileAnnot({ classe: 'btn-annot-action annot-tuile-alerte', reste: ' data-action="travauxAnnotation.effacerPage" title="' + _motsEffacer().bulle + '"' }, ICONE_EFFACER_PAGE, _motsEffacer().nom);
        html += '</div>';
        return html;
    }

    /**
     * Genere le HTML de la palette d'outils, dans la version choisie (consigne du 2 nov. 2026 : l'étendue par défaut)
     * @returns {string} HTML
     */
    function genererHTMLPalette() {
        _relireDernierTrait();
        // La palette est la deuxième barre détachée (1.276, lot A), dans Annoter comme dans la Modélisation (1.289) : le
        // verrou reste dans la barre, et son premier bouton est « Rattacher à la barre ».
        const compacte = estPaletteCompacte('travaux-palette-flottante');
        let html = '<div class="palette-flottante' + (compacte ? ' annotation-compacte' : '') + '" id="travaux-palette-flottante" data-detachee="1">';

        // Barre de titre (draggable + toggle)
        html += '<div class="palette-flottante-barre">';
        html += '<div class="palette-barre-gauche">';
        html += '<span class="palette-flottante-titre"><span class="palette-grip" aria-hidden="true" title="Glisser pour déplacer">⠿</span>Annotation</span>';
        html += '<button class="palette-flottante-toggle" id="travaux-btn-reglages-annotation" title="Personnaliser" aria-label="Personnaliser"><img src="' + ICONS_DIR + 'luciole/reglages.svg" alt="" class="outil-svg-icon palette-toggle-icon"></button>';
        html += '</div>';
        html += '<div class="palette-barre-droite">';
        html += htmlBoutonVersion('travaux-palette-flottante');
        html += '<button class="palette-flottante-toggle" id="travaux-palette-toggle" data-action="travauxOutils.togglePaletteReplie" title="Réduire la palette">&#x2212;</button>';
        html += '</div></div>';

        html += '<div class="palette-flottante-contenu">';
        html += compacte ? _contenuAnnotationCompacte() : _contenuAnnotationEtendue();
        html += '</div>'; // fin .palette-flottante-contenu

        html += '</div>'; // fin .palette-flottante

        return html;
    }

    /* ===============================
       LA DEUXIÈME BARRE D'ANNOTER (1.276, lot A)
       =============================== */

    // Sous la barre des copies, les outils de la palette Annotation en une rangée (consigne du 14 déc. 2026, maquette
    // `MAQUETTE-deux-barres`). Les MÊMES actions, ids et marques d'état que la palette (`.travaux-btn-outil`,
    // `data-outil`, `data-pointes`, `.travaux-btn-couleur`, les ids d'Annuler, Supprimer, Rétablir, Dupliquer, de la
    // glissière et de la valeur en px) : `rafraichirPalette` et `travauxAnnotation` les tiennent sans savoir où ils
    // sont. Ils sont dans la barre OU dans la palette détachée, jamais les deux. Le verrou, lui, reste dans la barre.
    const ID_BARRE_ANNOTER = 'travaux-barre2-annoter';
    // Les menus ouverts de la deuxième barre, ceux d'Annoter comme ceux d'Évaluer (`travaux-barre-evaluer.js`, lot B).
    const MENUS_OUVERTS_BARRE = '.annot-barre2 .barre2-pop.ouvert';
    const TEXTE_DETACHER_BARRE = 'D\u00e9tacher la barre en palette';
    const TEXTE_RATTACHER_BARRE = 'Rattacher \u00e0 la barre';
    const TEXTE_BARRE_DETACHEE = 'Outils dans la palette d\u00e9tach\u00e9e';
    const NOMS_FAMILLES_BARRE = { formes: 'Formes', lignes: 'Lignes' };
    const ICONE_DETACHER_BARRE = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="13" height="13" rx="2"/><path d="M12 3h9v9"/><path d="M21 3l-9 9"/></svg>';

    /** La barre est-elle détachée en palette ? Une préférence (par navigateur, donc par appareil) ; attachée par défaut. */
    function estBarreAnnotationDetachee() {
        return typeof obtenirPreference === 'function' && obtenirPreference('barreAnnotationDetachee') === true;
    }

    /** Le verrou de l'évaluation, dans la barre : le même bouton que celui de la palette, caché de la même façon. */
    function _htmlVerrouBarre() {
        return '<span class="barre2-verrou u-hide">'
            + '<button id="travaux-annot-btn-verrou" class="btn btn-principal btn-verrou-evaluation" data-action="basculerVerrouDepuisAnnotation"'
            + ' title="Verrouiller l\u2019\u00e9valuation" aria-label="Verrouiller l\u2019\u00e9valuation"><img src="' + ICONS_DIR + 'luciole/deverrouille.svg" alt="" class="btn-inline-icon"><span>Verrouiller</span></button>'
            + '</span>';
    }

    /** Le titre d'un bouton de famille : son nom, l'outil qu'il reprend et sa touche (« Formes : Cercle [C] »). */
    function _titreFamilleBarre(famille) {
        const id = dernierDeFamille[famille];
        const raccourci = obtenirRaccourciPourItem(id);
        const pointe = famille === 'lignes' && flechePointes !== 'aucune' ? MODES_POINTES.find(function(m) { return m.val === flechePointes; }) : null;
        return NOMS_FAMILLES_BARRE[famille] + '\u00a0: ' + (NOMS_TUILES_ANNOTATION[id] || OUTILS[id].nom)
            + (pointe ? ', ' + pointe.titre.toLowerCase() : '') + (raccourci ? ' [' + raccourci + ']' : '');
    }

    // Le bouton Lignes montre aussi l'extrémité choisie (1.278, Grégoire, 16 déc. 2026 : « ex. : flèche ») : la ligne
    // de `icons/luciole/` redessinée en ligne, ses pointes en plus. Sans pointe, l'icône du fichier reste.
    const TRACES_LIGNES_BARRE = {
        fleche: { tige: 'M5 19L19 5', debut: 'M5 12.5V19h6.5', fin: 'M12.5 5H19v6.5' },
        pointille: { tige: 'M5 19l2.5-2.5M10.75 13.25l2.5-2.5M16.5 7.5L19 5', debut: 'M5 12.5V19h6.5', fin: 'M12.5 5H19v6.5' },
        // Une seule onde entre deux amorces droites : à 20 px, les quatre ondes de `vague.svg` se noyaient dans les pointes.
        ondule: { tige: 'M2.5 12H6c2-5.5 4-5.5 6 0s4 5.5 6 0h3.5', debut: 'M5.5 9L2.5 12l3 3', fin: 'M18.5 9l3 3-3 3' }
    };

    /** Ce que montre un bouton de famille : la dernière forme, ou la dernière ligne avec son extrémité. */
    function _cleMontreeFamille(famille) {
        return dernierDeFamille[famille] + (famille === 'lignes' ? ':' + flechePointes : '');
    }

    /** L'icône d'un bouton de famille. Écrite par l'application seule : aucune donnée n'y entre. */
    function _iconeFamilleBarre(famille) {
        const id = dernierDeFamille[famille];
        const traces = famille === 'lignes' && flechePointes !== 'aucune' ? TRACES_LIGNES_BARRE[id] : null;
        if (!traces) return OUTILS[id].icone;
        const debut = flechePointes === 'debut' || flechePointes === 'double';
        const fin = flechePointes === 'fin' || flechePointes === 'double';
        return '<svg class="outil-svg-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'
            + '<path d="' + traces.tige + '"/>' + (debut ? '<path d="' + traces.debut + '"/>' : '') + (fin ? '<path d="' + traces.fin + '"/>' : '') + '</svg>';
    }

    /** Formes ou Lignes : un bouton qui reprend la dernière choisie, et son menu de trois tuiles nommées. */
    function _htmlFamilleBarre(famille, supplement) {
        const actif = FAMILLES_BARRE[famille].indexOf(outilActif) !== -1;
        const titre = _titreFamilleBarre(famille);
        return '<div class="barre2-ancre">'
            + '<button class="barre2-btn barre2-famille' + (actif ? ' actif' : '') + '" id="travaux-barre2-' + famille + '" data-famille="' + famille + '" data-montre="' + _cleMontreeFamille(famille) + '" data-action="travauxOutils.toucherFamilleBarre" data-param="' + famille + '"'
            + ' aria-haspopup="true" aria-expanded="false" title="' + echapperHtml(titre) + '" aria-label="' + echapperHtml(titre) + '">'
            + '<span class="barre2-famille-icone">' + _iconeFamilleBarre(famille) + '</span><span class="barre2-coin" aria-hidden="true">\u25BE</span></button>'
            + '<div class="barre2-pop" id="travaux-barre2-pop-' + famille + '" data-menu="' + famille + '">'
            + _groupeTuilesAnnot(NOMS_FAMILLES_BARRE[famille], FAMILLES_BARRE[famille].map(_tuileOutilAnnot))
            + (supplement || '') + '</div></div>';
    }

    /**
     * Tableau blanc, lot B (28 déc. 2026) : la barre est-elle montée au-dessus d'un tableau vide ? js/modelisation.js le
     * marque sur la barre (`data-tableau`) avant de la monter. Les outils sont les mêmes ; deux choses changent : le mot
     * du geste qui efface tout, et « Écrire au doigt » au bout de la barre.
     */
    function _surUnTableau() {
        const cadre = _cadre();
        return !!(cadre && cadre.barre && cadre.barre.dataset.tableau);
    }

    /** « Effacer la page » dans Annoter, « Effacer le tableau » sur un tableau vide : le nom du bouton et sa bulle. */
    function _motsEffacer() {
        return _surUnTableau()
            ? { nom: 'Effacer le tableau', bulle: 'Effacer tout ce qui est \u00e9crit sur ce tableau' }
            : { nom: 'Effacer la page', bulle: 'Effacer toutes les annotations de cette page' };
    }

    /**
     * « Écrire au doigt », au bout de la barre d'un tableau vide (rien dans Annoter). Allumé : un doigt seul écrit ;
     * éteint : il déplace le tableau. L'état vient de la barre (`data-doigt`), que js/modelisation.js tient à jour.
     */
    function _htmlEcrireAuDoigt() {
        if (!_surUnTableau()) return '';
        const allume = _cadre().barre.dataset.doigt !== '0';
        return '<button class="barre2-btn barre2-mot" id="model-btn-doigt" data-action="modelisation.basculerEcrireAuDoigt" aria-pressed="' + (allume ? 'true' : 'false') + '" title="Allum\u00e9\u00a0: un doigt seul \u00e9crit. \u00c9teint\u00a0: un doigt seul d\u00e9place le tableau, le stylet \u00e9crit.">\u00c9crire au doigt</button>';
    }

    /**
     * La Gomme de la barre : un bouton qui prend l'outil, et son menu, où loge « Effacer la page » (Grégoire, 27 déc.
     * 2026 : un seul bouton pour les deux). Le geste de Formes et de Lignes : un second toucher ouvre le menu.
     */
    function _htmlGommeBarre() {
        const raccourci = obtenirRaccourciPourItem('gomme');
        const titre = OUTILS.gomme.nom + (raccourci ? ' [' + raccourci + ']' : '');
        return '<div class="barre2-ancre">'
            + '<button class="barre2-btn barre2-famille travaux-btn-outil' + (outilActif === 'gomme' ? ' actif' : '') + '" id="travaux-barre2-gomme" data-outil="gomme" data-action="travauxOutils.toucherGommeBarre"'
            + ' aria-haspopup="true" aria-expanded="false" title="' + echapperHtml(titre) + '" aria-label="' + echapperHtml(titre) + '">'
            + '<span class="barre2-famille-icone">' + OUTILS.gomme.icone + '</span><span class="barre2-coin" aria-hidden="true">\u25BE</span></button>'
            + '<div class="barre2-pop" id="travaux-barre2-pop-gomme" data-menu="gomme">'
            + '<button class="annot-effacer" data-action="travauxAnnotation.effacerPage" title="' + _motsEffacer().bulle + '">' + _motsEffacer().nom + '</button>'
            + '</div></div>';
    }

    /* LE POINTEUR, SOUS LE STYLO (Grégoire, 29 déc. 2026 : « comme le choix des formes sous un seul bouton »). Offert par
       js/modelisation.js quand une vidéo est sur le tableau (`offrirPointeur`) : le bouton du Stylo devient une famille de
       deux traits, avec la durée du pointeur dans son menu. Sans vidéo et dans Annoter, le Stylo est un bouton simple. */
    let pointeurOffert = null;   // null, ou { allume, duree }
    const TRAITS_DU_STYLO = {
        stylo: { nom: 'Stylo', bulle: 'Stylo', icone: () => OUTILS.stylo.icone },
        pointeur: {
            nom: 'Pointeur',
            bulle: 'Pointeur\u00a0: pendant la lecture, il laisse sur la vid\u00e9o un trait qui s\u2019efface, et qui repara\u00eet au m\u00eame moment \u00e0 chaque passage. Vid\u00e9o arr\u00eat\u00e9e, il \u00e9crit comme le Stylo.',
            icone: () => '<svg class="outil-svg-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19.5h.01M6.5 18.5h.01M10 16.5l2.5-2.5"/><circle cx="16.5" cy="8.5" r="4.5"/><circle cx="16.5" cy="8.5" r="1" fill="currentColor"/></svg>'
        }
    };

    function _traitDuStylo() {
        return pointeurOffert && pointeurOffert.allume ? 'pointeur' : 'stylo';
    }

    /** Le bouton du Stylo : son trait et sa touche (« Pointeur [D] »). */
    function _titreStylo() {
        const raccourci = obtenirRaccourciPourItem('stylo');
        return TRAITS_DU_STYLO[_traitDuStylo()].nom + (raccourci ? ' [' + raccourci + ']' : '');
    }

    function _attributsTrait(trait) {
        return ' data-trait-stylo="' + trait + '" data-action="modelisation.choisirTraitDuStylo" data-param="' + trait + '" title="' + TRAITS_DU_STYLO[trait].bulle + '"';
    }

    function _classeTrait(trait) {
        return 'travaux-btn-outil' + (outilActif === 'stylo' && _traitDuStylo() === trait ? ' actif' : '');
    }

    function _tuileTrait(trait) {
        return _tuileAnnot({ classe: _classeTrait(trait), reste: _attributsTrait(trait) }, TRAITS_DU_STYLO[trait].icone(), TRAITS_DU_STYLO[trait].nom);
    }

    /** La durée du trait du pointeur ; rien quand le pointeur n'est pas offert. */
    function _htmlDureeDuPointeur() {
        if (!pointeurOffert) return '';
        return '<select class="travaux-btn-zoom pointeur-duree" id="model-pointeur-duree" data-on-change="modelisation.choisirDureeDuPointeur" aria-label="Dur\u00e9e du trait du pointeur">'
            + window.TableauBlancPointeur.DUREES.map(n => '<option value="' + n + '"' + (n === pointeurOffert.duree ? ' selected' : '') + '>S\u2019efface apr\u00e8s ' + n + '\u00a0s</option>').join('')
            + '</select>';
    }

    /** Le Stylo de la barre : un bouton simple, ou la famille Stylo et Pointeur (le geste de Formes et de la Gomme). */
    function _htmlStyloBarre() {
        if (!pointeurOffert) return _boutonOutilBarre('stylo');
        const titre = _titreStylo();
        return '<div class="barre2-ancre">'
            + '<button class="barre2-btn barre2-famille travaux-btn-outil' + (outilActif === 'stylo' ? ' actif' : '') + '" id="travaux-barre2-stylo" data-outil="stylo" data-montre="' + _traitDuStylo() + '" data-action="travauxOutils.toucherStyloBarre"'
            + ' aria-haspopup="true" aria-expanded="false" title="' + echapperHtml(titre) + '" aria-label="' + echapperHtml(titre) + '">'
            + '<span class="barre2-famille-icone">' + TRAITS_DU_STYLO[_traitDuStylo()].icone() + '</span><span class="barre2-coin" aria-hidden="true">\u25BE</span></button>'
            + '<div class="barre2-pop" id="travaux-barre2-pop-stylo" data-menu="stylo">'
            + '<div class="annot-tuiles annot-tuiles-2">' + _tuileTrait('stylo') + _tuileTrait('pointeur') + '</div>'
            + _htmlDureeDuPointeur() + '</div></div>';
    }

    /**
     * Offre le pointeur sous le Stylo, ou le retire (null).
     * @param {{allume: boolean, duree: number}|null} etat - `allume` : le Stylo trace au pointeur ; `duree` en secondes
     */
    function offrirPointeur(etat) {
        const change = !etat !== !pointeurOffert;
        pointeurOffert = etat;
        if (change) _regenererContenuAnnotation(); else _rafraichirPointeur();
    }

    function _rafraichirPointeur() {
        if (!pointeurOffert) return;
        const trait = _traitDuStylo();
        document.querySelectorAll('[data-trait-stylo]').forEach(function(b) {
            b.classList.toggle('actif', outilActif === 'stylo' && b.dataset.traitStylo === trait);
        });
        const duree = document.getElementById('model-pointeur-duree');
        if (duree) duree.value = String(pointeurOffert.duree);
        const btn = document.getElementById('travaux-barre2-stylo');
        if (!btn || btn.dataset.montre === trait) return;
        btn.querySelector('.barre2-famille-icone').innerHTML = TRAITS_DU_STYLO[trait].icone(); // security-ok: icône écrite par l'application, aucune donnée
        btn.dataset.montre = trait;
        btn.title = _titreStylo();
        btn.setAttribute('aria-label', btn.title);
    }

    /** Un bouton d'action de la barre (Dupliquer, Annuler, Supprimer, Rétablir) : l'icône seule, son nom en bulle. */
    function _boutonActionBarre(id, action, fichier, titre, eteint) {
        return '<button class="barre2-btn' + (id === 'travaux-btn-dupliquer' ? ' travaux-btn-outil' : '') + '" id="' + id + '" data-action="' + action + '"' + (eteint ? ' disabled' : '')
            + ' title="' + echapperHtml(titre) + '" aria-label="' + echapperHtml(titre) + '"><img src="' + ICONS_DIR + fichier + '" alt="" class="outil-svg-icon"></button>';
    }

    /** Une série de boutons de la barre, soudés dans une bande arrondie (le pendant de `.annot-bande-soudee`, en haut). */
    function _bandeBarre(boutons) {
        return '<div class="barre2-bande">' + boutons + '</div>';
    }

    /** Un outil direct de la barre : l'icône, la lettre de raccourci en coin (comme la palette compacte). */
    function _boutonOutilBarre(id) {
        return _boutonOutilAnnot(id).replace('class="travaux-btn-outil', 'class="barre2-btn travaux-btn-outil');
    }

    /**
     * Le contenu de la deuxième barre, à droite du bouton de mode : Verrouiller, puis les outils. Détachée, elle ne
     * garde que Verrouiller et dit où sont les outils.
     */
    function genererHTMLBarreAnnotation() {
        // La Modélisation n'évalue rien : sa barre (`data-sans-evaluation`) n'a pas de verrou.
        const cadre = _cadre();
        let html = cadre && cadre.barre && cadre.barre.dataset.sansEvaluation ? '' : _htmlVerrouBarre();
        if (estBarreAnnotationDetachee()) {
            return html + '<span class="barre2-note" id="travaux-barre2-note">' + TEXTE_BARRE_DETACHEE + '</span>' + _htmlEcrireAuDoigt();
        }
        html += '<div class="barre2-annoter" id="' + ID_BARRE_ANNOTER + '">';
        // Les boutons d'une même série tiennent dans une bande arrondie, comme les pages et le zoom de la barre du haut.
        // L'ordre du 27 déc. 2026 (Grégoire) : ce qui reprend ou défait un geste est à gauche, à côté de la Sélection.
        html += _bandeBarre(_boutonOutilBarre('position') + _boutonOutilBarre('selection')
            + _boutonActionBarre('travaux-btn-dupliquer', 'travauxAnnotation.dupliquerSelection', 'luciole/copier.svg', 'Dupliquer la sélection', false)
            + _boutonActionBarre('travaux-btn-supprimer', 'travauxAnnotation.supprimerSelection', 'luciole/supprimer.svg', 'Supprimer la sélection (Delete)', true)
            + _htmlGommeBarre());
        html += _bandeBarre(_boutonActionBarre('travaux-btn-undo', 'travauxAnnotation.annuler', 'luciole/annuler.svg', 'Annuler (Ctrl+Z)', true)
            + _boutonActionBarre('travaux-btn-redo', 'travauxAnnotation.retablir', 'luciole/retablir.svg', 'Rétablir (Ctrl+Y)', true));
        html += _bandeBarre(_htmlStyloBarre() + _boutonOutilBarre('surligneur') + _boutonOutilBarre('texte'));
        html += _bandeBarre(_htmlFamilleBarre('formes') + _htmlFamilleBarre('lignes', _groupeTuilesAnnot('Extrémités', MODES_POINTES.map(m => _tuileAnnot(
            { classe: 'travaux-btn-outil' + (flechePointes === m.val ? ' actif' : ''), reste: ' data-pointes="' + m.val + '" data-action="travauxOutils.setFlechePointes" data-param="' + m.val + '" title="' + echapperHtml(m.titre) + '"' },
            '<span class="annot-tuile-fleche">' + m.label + '</span>', m.nom)), ' class="travaux-options-fleche" id="travaux-options-fleche"')));
        // Couleur : la pastille de la couleur active ouvre les douze, en deux rangées de six.
        let reglagesTrait = '<div class="barre2-ancre">'
            + '<button class="barre2-btn barre2-menu" id="travaux-barre2-couleur" data-action="travauxOutils.basculerMenuBarre" data-param="couleur" aria-haspopup="true" aria-expanded="false" title="Couleur" aria-label="Couleur">'
            + '<span class="barre2-pastille" id="travaux-barre2-pastille" style="background-color:' + couleurActive + '"></span><span class="barre2-fleche" aria-hidden="true">\u25BE</span></button>'
            + '<div class="barre2-pop" id="travaux-barre2-pop-couleur" data-menu="couleur"><div class="travaux-palette-label">Couleur</div>' + _htmlCouleursAnnotation('annot-couleurs-2-rangees') + '</div></div>';
        // Épaisseur : le trait et sa valeur ouvrent −, la glissière et +.
        const outilInit = getOutilActif();
        reglagesTrait += '<div class="barre2-ancre">'
            + '<button class="barre2-btn barre2-menu barre2-epaisseur" id="travaux-barre2-epaisseur" data-action="travauxOutils.basculerMenuBarre" data-param="epaisseur" aria-haspopup="true" aria-expanded="false" title="Épaisseur" aria-label="Épaisseur">'
            + '<span class="annot-apercu-trait" aria-hidden="true"><span id="travaux-apercu-trait" style="' + _styleApercuTrait() + '"></span></span>'
            + '<span id="travaux-epaisseur-px" class="travaux-epaisseur-px">' + getEpaisseurReellePixels() + ' px</span><span class="barre2-fleche" aria-hidden="true">\u25BE</span></button>'
            + '<div class="barre2-pop" id="travaux-barre2-pop-epaisseur" data-menu="epaisseur"><div class="travaux-palette-label">Épaisseur</div><div class="annot-epaisseur">'
            + '<button class="travaux-btn-epaisseur-inc" data-action="travauxOutils.decrementerEpaisseur" title="Plus fin" aria-label="Plus fin">&#x2212;</button>'
            + `<input type="range" class="travaux-slider-epaisseur" id="travaux-slider-epaisseur" min="${outilInit.epaisseurMin || 1}" max="${outilInit.epaisseurMax || 20}" value="${epaisseurActive}" data-on-input="travauxOutils.setEpaisseurActiveFromSlider" aria-label="Épaisseur du trait">`
            + '<button class="travaux-btn-epaisseur-inc" data-action="travauxOutils.incrementerEpaisseur" title="Plus épais" aria-label="Plus épais">+</button>'
            + '</div></div></div>';
        html += _bandeBarre(reglagesTrait);
        html += '<span class="barre2-libre" id="travaux-barre2-libre" aria-hidden="true"></span>';
        // Les raccourcis des outils (la roue de l'en-tête de la palette) et Détacher, au bout de la barre.
        html += _htmlEcrireAuDoigt();
        html += _bandeBarre('<button class="barre2-btn" id="travaux-btn-reglages-annotation" data-action="travauxOutils.afficherRaccourcis" title="Personnaliser" aria-label="Personnaliser"><img src="' + ICONS_DIR + 'luciole/reglages.svg" alt="" class="outil-svg-icon"></button>'
            + '<button class="barre2-btn" id="travaux-btn-detacher-barre" data-action="travauxOutils.detacherBarreAnnotation" title="' + TEXTE_DETACHER_BARRE + '" aria-label="' + TEXTE_DETACHER_BARRE + '">' + ICONE_DETACHER_BARRE + '</button>');
        return html + '</div>';
    }

    /** Ferme les menus de la barre (tous, ou tous sauf `sauf`). */
    function fermerMenusBarre(sauf) {
        document.querySelectorAll(MENUS_OUVERTS_BARRE).forEach(function(pop) {
            if (pop.dataset.menu === sauf) return;
            pop.classList.remove('ouvert');
            const btn = pop.parentElement.querySelector('.barre2-btn');
            if (btn) btn.setAttribute('aria-expanded', 'false');
        });
    }

    /** Ouvre ou ferme un menu de la barre (formes, lignes, couleur, epaisseur) ; un seul ouvert à la fois. */
    function basculerMenuBarre(nom) {
        const pop = document.getElementById('travaux-barre2-pop-' + nom);
        if (!pop) return;
        fermerMenusBarre(nom);
        const ouvert = pop.classList.toggle('ouvert');
        const btn = pop.parentElement.querySelector('.barre2-btn');
        if (btn) btn.setAttribute('aria-expanded', ouvert ? 'true' : 'false');
        // Le menu ne sort pas de l'écran par la droite (portrait, barre sur deux rangées).
        pop.style.left = '';
        if (ouvert) {
            const depassement = pop.getBoundingClientRect().right - (document.documentElement.clientWidth - 8);
            if (depassement > 0) pop.style.left = (-depassement) + 'px';
        }
    }

    /**
     * Le toucher d'un bouton Formes ou Lignes : le premier reprend la dernière choisie comme outil actif ; un second,
     * quand l'outil est déjà actif, ouvre le menu.
     */
    function toucherFamilleBarre(famille) {
        if (!FAMILLES_BARRE[famille]) return;
        if (FAMILLES_BARRE[famille].indexOf(outilActif) !== -1) { basculerMenuBarre(famille); return; }
        fermerMenusBarre();
        setOutilActif(dernierDeFamille[famille]);
    }

    /** Le toucher de la Gomme : le premier la prend ; un second, quand elle est déjà en main, ouvre son menu. */
    function toucherGommeBarre() {
        if (outilActif === 'gomme') { basculerMenuBarre('gomme'); return; }
        fermerMenusBarre();
        setOutilActif('gomme');
    }

    /** Le toucher du Stylo quand le pointeur est offert : le premier le prend, avec son dernier trait ; un second ouvre son menu. */
    function toucherStyloBarre() {
        if (outilActif === 'stylo') { basculerMenuBarre('stylo'); return; }
        fermerMenusBarre();
        setOutilActif('stylo');
    }

    /** L'état des boutons propres à la barre : la forme et la ligne montrées, la pastille. Appelée par `rafraichirPalette`. */
    function _rafraichirBarreAnnotation() {
        Object.keys(FAMILLES_BARRE).forEach(function(famille) {
            const btn = document.getElementById('travaux-barre2-' + famille);
            if (!btn) return;
            btn.classList.toggle('actif', FAMILLES_BARRE[famille].indexOf(outilActif) !== -1);
            // La ligne qui donne son trait à la forme fermée active reste marquée, comme sa tuile.
            btn.classList.toggle('trait-courant', famille === 'lignes' && estFormeFermee(outilActif));
            const icone = btn.querySelector('.barre2-famille-icone');
            if (icone && btn.dataset.montre !== _cleMontreeFamille(famille)) {
                icone.innerHTML = _iconeFamilleBarre(famille); // security-ok: icône écrite par l'application (OUTILS, TRACES_LIGNES_BARRE), aucune donnée
                btn.dataset.montre = _cleMontreeFamille(famille);
            }
            const titre = _titreFamilleBarre(famille);
            btn.title = titre;
            btn.setAttribute('aria-label', titre);
        });
        _rafraichirPointeur();
        const pastille = document.getElementById('travaux-barre2-pastille');
        if (pastille) pastille.style.backgroundColor = couleurActive;
    }

    /** La place libre de la barre, en px (le rapport et le banc la lisent ; 0 quand la barre passe sur deux rangées). */
    function mesurerPlaceLibreBarre() {
        const libre = document.getElementById('travaux-barre2-libre');
        return libre ? Math.round(libre.getBoundingClientRect().width) : 0;
    }

    /** Remplit la deuxième barre de la visionneuse affichée (rien si elle n'en a pas). Rend la barre, ou null. */
    function monterBarreAnnotation() {
        const cadre = _cadre();
        const barre = cadre ? cadre.barreOutils : null;
        if (!barre) return null;
        barre.innerHTML = genererHTMLBarreAnnotation(); // security-ok: HTML de l'application ; les noms d'outils sont échappés
        if (!barre.dataset.ecoute) {
            barre.dataset.ecoute = '1';
            // Un choix dans un menu le referme (outil, couleur, « Effacer la page ») ; les extrémités et l'épaisseur se règlent menu ouvert.
            barre.addEventListener('click', function(e) {
                if (e.target.closest('.barre2-pop [data-outil], .barre2-pop [data-trait-stylo], .barre2-pop .travaux-btn-couleur, .barre2-pop .annot-effacer')) fermerMenusBarre();
            });
        }
        if (typeof window.mettreAJourVerrouAnnotation === 'function') window.mettreAJourVerrouAnnotation();
        if (window.travauxAnnotation && typeof window.travauxAnnotation.mettreAJourBoutonsHistorique === 'function') {
            window.travauxAnnotation.mettreAJourBoutonsHistorique();
        }
        rafraichirPalette();
        return barre;
    }

    // Un toucher hors d'un menu le referme (la copie comprise : son canevas ne laisse pas toujours passer le `click`).
    document.addEventListener('pointerdown', function(e) {
        if (!document.querySelector(MENUS_OUVERTS_BARRE)) return;
        const ancre = e.target.closest ? e.target.closest('.barre2-ancre') : null;
        if (!ancre) { fermerMenusBarre(); return; }
        const pop = ancre.querySelector('.barre2-pop');
        fermerMenusBarre(pop ? pop.dataset.menu : undefined);
    }, true);

    /** Pose la palette détachée dans la zone de la copie (rien si elle y est déjà). */
    function _poserPaletteDetachee() {
        const cadre = _cadre();
        if (!cadre || cadre.conteneur.querySelector('#travaux-palette-flottante')) return;
        const zoneCanvas = cadre.zone;
        const temp = document.createElement('div');
        temp.innerHTML = genererHTMLPalette();
        const palette = temp.firstElementChild;
        palette.style.top = '12px';
        palette.style.left = '12px';
        zoneCanvas.appendChild(palette);
        configurerDragPalette(palette, zoneCanvas);
        const btnReglages = palette.querySelector('#travaux-btn-reglages-annotation');
        // Clic direct, comme avant : le répartiteur ne traverse pas le calque du canevas.
        if (btnReglages) btnReglages.addEventListener('click', function(e) { e.stopPropagation(); afficherRaccourcis(); });
    }

    /**
     * Monte les outils d'Annoter à leur place : dans la deuxième barre, ou dans la palette détachée (la barre garde
     * alors Verrouiller). Les ids des outils ne vivent qu'à un endroit : l'autre est vidé d'abord.
     */
    function monterOutilsAnnotation() {
        const cadre = _cadre();
        if (!cadre || !cadre.barreOutils) return false;
        _relireDernierTrait();
        const palette = cadre.conteneur.querySelector('#travaux-palette-flottante');
        if (estBarreAnnotationDetachee()) {
            monterBarreAnnotation();
            _poserPaletteDetachee();
        } else {
            if (palette) palette.remove();
            monterBarreAnnotation();
        }
        return true;
    }

    function _changerAttacheBarre(detachee) {
        if (typeof definirPreference === 'function') definirPreference('barreAnnotationDetachee', detachee);
        const palette = document.getElementById('travaux-palette-flottante');
        if (palette) palette.remove();   // elle renaît à neuf si on détache : jamais deux jeux d'ids
        monterOutilsAnnotation();
    }

    /** « Détacher » : la barre redevient la palette flottante, compacte ou étendue au choix. */
    function detacherBarreAnnotation() { _changerAttacheBarre(true); }

    /** « Rattacher à la barre » : la palette disparaît, ses outils reviennent dans la barre. */
    function rattacherBarreAnnotation() { _changerAttacheBarre(false); }

    /**
     * Les trois boutons des palettes, en bande soudée dans la barre d'outils, après le carrousel (partie G de la
     * consigne du 31 oct. 2026 ; ils étaient au bas de la palette d'annotation). Annoter et Modélisation la posent.
     * Un bouton enfoncé montre que sa palette est ouverte (`majEtatBtnToggle`). Codes : une tuile au croisillon ;
     * Tampons : une empreinte, cercle et étoile (#1044, Grégoire, 11 déc. 2026 ; le feu de circulation et le tampon
     * encreur étaient peu explicites, et un mot faisait perdre une étiquette de copie à 1180 pt).
     */
    function genererHTMLBandePalettes(prefixe) {
        // `prefixe` : la Modélisation nomme les siens (« model- ») ; un identifiant ne vit qu'une fois dans la page.
        prefixe = prefixe || '';
        return '<div class="annot-bande-palettes" id="' + (prefixe ? prefixe + 'bande-palettes' : 'annot-bande-palettes') + '">'
            + '<button data-action="tamponsBibliotheque.afficherBibliothequeTampons" title="Bibliothèque de tampons" aria-label="Bibliothèque de tampons"><img src="' + ICONS_DIR + 'luciole/bibliotheque.svg" alt="" class="outil-svg-icon"></button>'
            + '<button id="' + prefixe + 'btn-toggle-codes" data-bascule-palette="codes" data-action="travauxOutils.togglePaletteErreursFrancais" title="Afficher ou masquer la palette Codes" aria-label="Afficher ou masquer la palette Codes" aria-pressed="false"><img src="' + ICONS_DIR + 'luciole/palette-codes.svg" alt="" class="outil-svg-icon"></button>'
            + '<button id="' + prefixe + 'btn-toggle-tampons" data-bascule-palette="tampons" data-action="travauxOutils.togglePaletteAutocollants" title="Afficher ou masquer la palette Tampons" aria-label="Afficher ou masquer la palette Tampons" aria-pressed="false"><img src="' + ICONS_DIR + 'luciole/palette-tampons.svg" alt="" class="outil-svg-icon"></button>'
            + '</div>';
    }

    /**
     * Met a jour visuellement la palette (etats actifs)
     */
    function rafraichirPalette() {
        // Outils
        document.querySelectorAll('.travaux-btn-outil').forEach(btn => {
            if (btn.id === 'travaux-btn-tampons') {
                btn.classList.toggle('actif', outilActif === 'tampon');
            } else {
                btn.classList.toggle('actif', btn.dataset.outil === outilActif);
            }
            // Une forme fermée active : la ligne qui lui donne son trait reste marquée, autrement que l'outil actif.
            btn.classList.toggle('trait-courant', estFormeFermee(outilActif) && TRAIT_DE_LA_LIGNE[btn.dataset.outil] === traitCourant);
        });

        // Couleurs
        document.querySelectorAll('.travaux-btn-couleur').forEach(btn => {
            btn.classList.toggle('actif', btn.dataset.couleur === couleurActive);
        });

        // Erreurs de français — selection visuelle
        const paletteErrFr = document.getElementById('travaux-palette-erreurs-fr');
        if (paletteErrFr) {
            paletteErrFr.querySelectorAll('.travaux-errfr-item').forEach(item => {
                // Lot 2 — les items portent `data-param` (zéro handler inline) ; l'ancien
                // motif `onclick` ne trouvait plus rien, et un code non numérique n'y
                // aurait pas passé.
                item.classList.toggle('actif', item.dataset.param === outilActif);
            });
            _afficherNomCodeActif();
        }

        // Tampons — sélection visuelle. #1209 : les tuiles portent `data-param` depuis le retrait des handlers
        // en ligne ; l'ancien motif `onclick` ne trouvait plus rien, et le tampon choisi n'était jamais surligné.
        const idTuileActive = outilActif === 'tampon' ? autocollantActif : outilActif;
        document.querySelectorAll('#travaux-palette-tampons .travaux-autocollant-item').forEach(item => {
            item.classList.toggle('actif', item.dataset.param === idTuileActive);
        });
        _afficherNomTamponActif();

        _rafraichirBarreAnnotation();

        // Options extrémités : afficher/masquer selon outil actif + maj boutons pointes
        const sectionFleche = document.getElementById('travaux-options-fleche');
        if (sectionFleche) {
            sectionFleche.style.display = '';
            sectionFleche.querySelectorAll('[data-pointes]').forEach(btn => {
                btn.classList.toggle('actif', btn.dataset.pointes === flechePointes);
            });
        }

        // Curseur du canvas (personnalise pour tampons et codes d'erreur)
        const cadreCurseur = _cadre();
        const canvas = cadreCurseur ? cadreCurseur.canvasAnnotation : null;
        if (canvas) {
            if (outilActif === 'tampon' && autocollantActif) {
                canvas.style.cursor = genererCurseurTampon(autocollantActif);
            } else if (outilActif.startsWith('errfr_')) {
                canvas.style.cursor = genererCurseurErrFr(outilActif);
            } else if (outilActif === 'gomme') {
                canvas.style.cursor = genererCurseurGomme();
            } else {
                const outil = getOutilActif();
                canvas.style.cursor = outil.curseur || 'crosshair';
            }
        }
    }

    // Rafraichir la palette quand l'outil ou la couleur change
    window.addEventListener('travaux-outil-change', rafraichirPalette);
    window.addEventListener('travaux-couleur-change', rafraichirPalette);
    window.addEventListener('travaux-fleche-pointes-change', rafraichirPalette);
    // Invalider les curseurs personnalises au changement de theme
    window.addEventListener('themeChanged', function() { invaliderCacheCurseurs(); rafraichirPalette(); });

    /* ===============================
       PALETTE FLOTTANTE — DRAG & TOGGLE
       =============================== */

    /**
     * Configure le drag de la palette flottante par sa barre de titre
     */
    /**
     * Configure le drag d'une palette flottante par sa barre de titre.
     * Fonctionne avec .palette-flottante-barre (nouveau) et .travaux-palette-barre (legacy).
     * @param {HTMLElement} palette - L'élément palette
     * @param {HTMLElement} [conteneur] - Le conteneur de référence (défaut : celui de la palette, sinon la visionneuse affichée)
     */
    /** Z-index courant pour le focus des palettes */
    var _paletteZIndex = 80;

    /**
     * Monte le z-index d'une palette au-dessus des autres (focus)
     */
    function focusPalette(palette) {
        if (!palette) return;
        _paletteZIndex++;
        if (_paletteZIndex > 99) {
            // Plafond atteint : remettre toutes les palettes au z-index de base
            document.querySelectorAll('.palette-flottante, .travaux-palette-flottante').forEach(function(p) {
                p.style.zIndex = 80;
            });
            _paletteZIndex = 81;
        }
        palette.style.zIndex = _paletteZIndex;
    }

    const ID_PALETTE_RETROACTION = 'travaux-palette-eval-retro';

    /**
     * Évaluation se pose contre la Rétroaction RÉELLE (consigne du 1er nov. 2026, § 0 bis) : l'ancien
     * `right = '300px'` présumait une Rétroaction de 280 et laissait 88 px vides, pris à la copie. Une position
     * enregistrée l'emporte. Une Rétroaction déplacée qui ne laisse pas la place : le défaut. À l'ouverture (`travaux-ui`).
     */
    function poserEvaluationContreRetroaction(paletteD, paletteR) {
        if (!paletteD || !paletteR) return;
        try {
            if (localStorage.getItem(cleGeometrie(paletteD.id))) return;
        } catch (e) { /* stockage bloqué : rien d'enregistré à respecter */ }
        const zone = paletteD.offsetParent;
        if (!zone) return;
        const droite = zone.clientWidth - paletteR.offsetLeft + 8;
        if (droite + paletteD.offsetWidth + 12 <= zone.clientWidth) paletteD.style.right = droite + 'px';
    }

    /**
     * LA GÉOMÉTRIE D'UNE PALETTE (position et dimensions), par navigateur. Consigne du 2 nov. 2026 (§ 1, « Stock ») :
     * celle enregistrée avant le lot (`<id>-pos`) est ignorée une fois — chaque palette s'ouvre à ses nouvelles valeurs
     * par défaut, puis ce qu'on pose à la main est gardé comme avant. Motif : ↕ était le seul geste qui rendait une
     * palette à sa géométrie d'ouverture, et il part ; une largeur de 200 enregistrée cacherait la Rétroaction à 360, et
     * une géométrie de bandeau étalerait l'étendue sur la copie. Rien n'est effacé ni réécrit : l'ancienne clé reste
     * telle quelle, plus rien ne la lit.
     */
    const SUFFIXE_GEOMETRIE = '-geometrie';
    // 1.276, lot B — LES PALETTES D'ÉVALUER REPARTENT UNE FOIS DE LEUR DISPOSITION PAR DÉFAUT, sur le même patron : la colonne
    // « Paramètres » a disparu, et une géométrie posée autour d'elle laisserait un trou à gauche. Leur clé change
    // (`-geometrie-2`) ; l'ancienne reste telle quelle, plus rien ne la lit.
    const SUFFIXES_GEOMETRIE_PROPRES = { 'travaux-palette-eval-droite': '-geometrie-2', 'travaux-palette-eval-retro': '-geometrie-2' };

    /**
     * La clé où vit la géométrie d'une palette. Sous « Optimiser l'espace » (`travauxDisposition`), les palettes du mode
     * rangé lisent et écrivent une clé à part : la disposition que l'utilisateur avait avant n'est jamais écrasée, et
     * « Rétablir ma disposition » la retrouve.
     */
    function cleGeometrie(id) {
        const optimisee = typeof travauxDisposition !== 'undefined' && travauxDisposition.estPaletteOptimisee(id);
        return id + (optimisee ? travauxDisposition.SUFFIXE_OPTIMISEE : (SUFFIXES_GEOMETRIE_PROPRES[id] || SUFFIXE_GEOMETRIE));
    }

    /**
     * Sauvegarde la position d'une palette dans localStorage
     */
    function sauvegarderPositionPalette(palette) {
        if (!palette || !palette.id) return;
        try {
            localStorage.setItem(cleGeometrie(palette.id), JSON.stringify({
                left: palette.style.left,
                right: palette.style.right || '',
                top: palette.style.top,
                width: palette.style.width || '',
                height: palette.style.height || ''
            }));
        } catch(e) { /* quota */ }
    }

    /**
     * Restaure la position d'une palette depuis localStorage
     */
    function restaurerPositionPalette(palette) {
        if (!palette || !palette.id) return;
        try {
            const raw = localStorage.getItem(cleGeometrie(palette.id));
            if (!raw) return;
            const pos = JSON.parse(raw);
            if (pos.right && pos.right !== 'auto' && (!pos.left || pos.left === 'auto')) {
                palette.style.right = pos.right;
                palette.style.left = 'auto';
            } else if (pos.left) {
                palette.style.left = pos.left;
                palette.style.right = 'auto';
            }
            if (pos.top) palette.style.top = pos.top;
            if (pos.width) palette.style.width = pos.width;
            if (pos.height) palette.style.height = pos.height;
            // Borner au conteneur : une position sauvegardée dans un autre
            // layout (plein écran, fenêtre plus étroite) peut placer la
            // palette hors zone → palette invisible alors qu'elle existe.
            const cont = palette.offsetParent || palette.parentElement;
            if (cont && cont.clientWidth > 100) {
                const maxLeft = cont.clientWidth - 60;
                const maxTop = cont.clientHeight - 40;
                if (palette.offsetLeft > maxLeft) {
                    palette.style.left = Math.max(0, maxLeft) + 'px';
                    palette.style.right = 'auto';
                }
                if (palette.offsetLeft < 0) {
                    palette.style.left = '0px';
                    palette.style.right = 'auto';
                }
                if (palette.offsetTop > maxTop) palette.style.top = Math.max(0, maxTop) + 'px';
                if (palette.offsetTop < 0) palette.style.top = '0px';
                // Une position enregistrée quand la zone défilait avec la page (avant le 1er nov. 2026) peut la dépasser
                // par le bas. Corrigé à l'affichage ; rien n'est réécrit tant que la palette ne bouge pas.
                const depasse = palette.offsetTop + palette.offsetHeight - (cont.clientHeight - 12);
                if (depasse > 0) palette.style.top = Math.max(12, palette.offsetTop - depasse) + 'px';
            }
        } catch(e) { /* JSON parse error */ }
    }

    /**
     * Pose une poignée de redimensionnement (coin inférieur droit) sur une palette
     * flottante et la fait fonctionner en Pointer Events — #773 (6 sept. 2026).
     *
     * ⚠ POURQUOI UNE POIGNÉE EN JS ET PAS `resize: both` : WebKit sur iPadOS ne
     * rend AUCUNE poignée native de `resize` au toucher — la propriété est lue,
     * rien n'est saisissable. Mesuré par Grégoire sur son iPad le 6 sept. 2026
     * (Safari 26.6, palette Codes : « je ne suis pas capable de saisir le coin
     * inférieur droit »). La limite était déjà nommée au #144 (11 juin) : le
     * glisser avait été porté en Pointer Events, pas le redimensionnement.
     *
     * Même mécanique que le glisser de la barre (ci-dessous) : `pointerdown`,
     * `setPointerCapture`, `touch-action: none` sur la poignée (styles.css,
     * `.palette-poignee-redim`) pour que Safari ne cède pas le geste au défilement.
     * La taille est persistée avec la position (`sauvegarderPositionPalette`), ce
     * que le `resize` natif ne faisait jamais : une palette redimensionnée à la
     * souris reprenait sa taille par défaut au rechargement.
     *
     * Une palette positionnée par `right` grandirait vers la gauche : le bord
     * gauche est figé avant le geste, comme le fait le glisser.
     */
    function configurerPoigneeRedimension(palette, conteneur) {
        if (!palette || palette.querySelector(':scope > .palette-poignee-redim')) return;
        const poignee = document.createElement('div');
        poignee.className = 'palette-poignee-redim';
        poignee.setAttribute('role', 'separator');
        poignee.setAttribute('aria-label', 'Redimensionner la palette');
        poignee.title = 'Glisser pour redimensionner';
        palette.appendChild(poignee);

        // La palette est son propre conteneur de défilement : une poignée absolue
        // part avec le contenu défilé. La ramener au coin VISIBLE à chaque scroll.
        palette.addEventListener('scroll', function() {
            poignee.style.transform = palette.scrollTop ? 'translateY(' + palette.scrollTop + 'px)' : '';
        }, { passive: true });

        poignee.addEventListener('pointerdown', function(e) {
            if (!e.isPrimary) return;
            if (palette.classList.contains('replie')) return;
            e.preventDefault();
            const pointerId = e.pointerId;
            const startX = e.clientX, startY = e.clientY;
            const rect = palette.getBoundingClientRect();
            const startW = rect.width, startH = rect.height;
            const cont = conteneur || palette.offsetParent || (_cadre() || {}).conteneur;
            if (cont) {
                palette.style.left = (rect.left - cont.getBoundingClientRect().left) + 'px';
                palette.style.right = 'auto';
            }
            function onMove(e2) {
                if (e2.pointerId !== pointerId) return;
                // Les planchers CSS (min-width, hauteur de la barre) gardent le dernier mot.
                palette.style.width = Math.max(80, startW + e2.clientX - startX) + 'px';
                palette.style.height = Math.max(48, startH + e2.clientY - startY) + 'px';
            }
            function onUp(e2) {
                if (e2.pointerId !== pointerId) return;
                poignee.removeEventListener('pointermove', onMove);
                poignee.removeEventListener('pointerup', onUp);
                poignee.removeEventListener('pointercancel', onUp);
                sauvegarderPositionPalette(palette);
            }
            poignee.setPointerCapture(pointerId);
            poignee.addEventListener('pointermove', onMove);
            poignee.addEventListener('pointerup', onUp);
            poignee.addEventListener('pointercancel', onUp);
        });
    }

    function configurerDragPalette(palette, conteneur) {
        if (!palette) {
            palette = document.getElementById('travaux-palette-flottante');
        }
        const barre = palette?.querySelector('.palette-flottante-barre') || palette?.querySelector('.travaux-palette-barre');
        if (!barre) return;

        // Restaurer la position persistée
        restaurerPositionPalette(palette);

        // Focus (z-index) au pointerdown sur la palette entière (souris, doigt, stylet)
        palette.addEventListener('pointerdown', function() { focusPalette(palette); });

        // Pointer Events : couvre souris, doigt (iPad) et Apple Pencil avec une
        // seule mécanique. Nécessite touch-action:none sur la barre (styles.css)
        // pour que le geste ne soit pas happé par le défilement natif.
        // ⚠⚠ L'EXEMPTION PORTE SUR `button`, PAS SUR UNE CLASSE — ET C'EST MESURÉ.
        //
        // Avant le 31 août 2026, elle nommait `.palette-flottante-toggle` et
        // `.travaux-palette-toggle`. Le cadenas de la palette Paramètres
        // (`travaux-ui.js`, `#btnVerrouPalette`, retiré le 2 nov. 2026 ; classes `btn btn-compact`) n'en
        // portait aucune : appuyer dessus ne faisait RIEN — pas d'action, pas de
        // message, pas d'erreur. Signalé par Grégoire depuis l'écran Évaluation, où
        // il rendait le déverrouillage d'une évaluation IMPOSSIBLE (#644).
        //
        // ⚠ LA CAUSE N'EST PAS `preventDefault()`, ET C'EST CONTRE-INTUITIF. Mesuré
        // dans WebKit, les deux gestes isolés : `preventDefault()` seul laisse passer
        // le `click` (1/1) ; `setPointerCapture()` seule le supprime (0/1), témoin
        // sans geste à 1/1. C'est la CAPTURE qui mord : elle redirige le `pointerup`
        // vers la barre, `pointerdown` et `pointerup` n'atterrissent plus sur la même
        // cible, et aucun `click` ne se forme. La spec Pointer Events ne tranche pas
        // ce point — le moteur décide, donc on le mesure.
        //
        // ⮕ POURQUOI `button` PLUTÔT QUE D'AJOUTER LA CLASSE AU CADENAS : le défaut
        // n'est pas ce bouton-là, c'est que TOUT bouton posé dans une barre de palette
        // sans la classe magique est avalé en silence. Vérifié avant d'élargir : les
        // 13 éléments qui portent les deux classes exemptées sont TOUS des `<button>`,
        // donc `closest('button')` les subsume sans rien changer pour eux. Le titre et
        // la poignée ne sont pas des boutons : le glisser reste entier.
        // Verrouillé par `tests/integration/palette-barre-boutons-clic-644.spec.js`,
        // qui rougit dans les DEUX sens (clic avalé / glisser mangé).
        barre.addEventListener('pointerdown', function(e) {
            if (e.target.closest('button')) return;
            if (!e.isPrimary) return;
            e.preventDefault();
            const pointerId = e.pointerId;
            const startX = e.clientX, startY = e.clientY;
            const rect = palette.getBoundingClientRect();
            const cont = conteneur || (_cadre() || {}).conteneur;
            const cRect = cont.getBoundingClientRect();
            const startLeft = rect.left - cRect.left;
            const startTop = rect.top - cRect.top;
            // Convertir right → left pour le drag (palettes positionnées avec right)
            palette.style.right = 'auto';
            palette.style.left = startLeft + 'px';
            function onMove(e2) {
                if (e2.pointerId !== pointerId) return;
                palette.style.left = Math.max(0, startLeft + e2.clientX - startX) + 'px';
                palette.style.top = Math.max(0, startTop + e2.clientY - startY) + 'px';
            }
            function onUp(e2) {
                if (e2.pointerId !== pointerId) return;
                barre.removeEventListener('pointermove', onMove);
                barre.removeEventListener('pointerup', onUp);
                barre.removeEventListener('pointercancel', onUp);
                sauvegarderPositionPalette(palette);
            }
            // La capture redirige les pointermove/up vers la barre même quand
            // le pointeur sort de la palette — pas d'écouteurs sur document.
            barre.setPointerCapture(pointerId);
            barre.addEventListener('pointermove', onMove);
            barre.addEventListener('pointerup', onUp);
            barre.addEventListener('pointercancel', onUp);
        });

        // Coin inférieur droit : redimensionnement au doigt, au stylet ou à la souris (#773).
        configurerPoigneeRedimension(palette, conteneur);

        // Double-clic sur la barre : reset taille et position sauvegardée
        // Même exemption qu'au `pointerdown` ci-dessus, et pour la même raison : un
        // double-clic sur un bouton de la barre ne doit pas réinitialiser la palette.
        barre.addEventListener('dblclick', function(e) {
            if (e.target.closest('button')) return;
            palette.style.width = '';
            palette.style.height = '';
            sauvegarderPositionPalette(palette);
        });
    }

    /**
     * Replie / deplie la palette flottante annotation
     */
    function togglePaletteReplie() {
        const palette = document.getElementById('travaux-palette-flottante');
        if (!palette) return;
        palette.classList.toggle('replie');
        // #936 — par son id : la barre porte d'abord la roue (même classe), qu'un
        // querySelector de classe remplaçait par « − » / « + ».
        const btn = document.getElementById('travaux-palette-toggle');
        if (btn) {
            btn.innerHTML = palette.classList.contains('replie') ? '&#x002B;' : '&#x2212;';
        }
    }

    /**
     * Ouvre la modale de configuration des raccourcis outils/formes
     */
    function afficherRaccourcis() {
        var existant = document.getElementById('modal-raccourcis-outils');
        if (existant) existant.remove();

        var outilsIds = ['position', 'selection', 'gomme', 'stylo', 'surligneur', 'texte',
                         'cercle', 'rectangle', 'polygone', 'fleche', 'pointille', 'ondule'];

        var lignes = outilsIds.map(function(id) {
            var outil = OUTILS[id];
            var raccourci = obtenirRaccourciPourItem(id) || '';
            return '<div style="display:flex; align-items:center; gap:8px; margin-bottom:6px;">' +
                '<span style="width:120px; font-size:var(--taille-controle);">' + echapperHtml(outil.nom) + '</span>' +
                '<input type="text" class="travaux-retro-raccourci-input" data-raccourci-id="' + id + '" value="' + echapperHtml(raccourci) + '" maxlength="1" placeholder="\u2328" title="Raccourci clavier (1 touche)" style="width:36px; text-align:center; font-size:var(--taille-controle); padding:4px;">' +
                '</div>';
        }).join('');

        var html = '<div class="modal-overlay actif">' +
            '<div class="modal-contenu" style="max-width:320px; padding:20px;">' +
            '<h3 style="margin:0 0 12px;">Raccourcis outils</h3>' +
            '<p style="font-size:var(--taille-controle); color:var(--texte-secondaire); margin-bottom:12px;">Ctrl+Z : Annuler &middot; Ctrl+Y : R\u00e9tablir &middot; Delete : Supprimer &middot; Echap : Position</p>' +
            lignes +
            '<div style="display:flex; gap:8px; margin-top:12px;">' +
            '<button class="btn btn-principal btn-tres-compact u-flex-1" id="raccourcis-outils-sauver">Enregistrer</button>' +
            '<button class="btn btn-annuler btn-tres-compact" id="raccourcis-outils-fermer">Fermer</button>' +
            '</div></div></div>';

        var modal = document.createElement('div');
        modal.id = 'modal-raccourcis-outils';
        modal.innerHTML = html;
        document.body.appendChild(modal);

        document.getElementById('raccourcis-outils-sauver').addEventListener('click', function() {
            modal.querySelectorAll('input[data-raccourci-id]').forEach(function(inp) {
                var id = inp.dataset.raccourciId;
                var touche = inp.value.trim().toLowerCase();
                if (touche.length === 1) {
                    definirRaccourci(id, touche);
                } else if (touche === '') {
                    definirRaccourci(id, null);
                }
            });
            rafraichirPalettesApresPersonnalisation();
            modal.remove();
            notifications.succes('Raccourcis outils enregistr\u00e9s');
        });

        document.getElementById('raccourcis-outils-fermer').addEventListener('click', function() {
            modal.remove();
        });
    }

    /* ===============================
       COMPTEURS ERREURS DE FRANÇAIS
       =============================== */

    function compterErreursFrancais() {
        const compteurs = {};
        _codesCourants().forEach(t => { compteurs[t.id] = 0; });
        return Object.assign(compteurs, compterCodesAnnotation(travauxAnnotation.getAnnotationCourante()));
    }

    /**
     * Les codes `errfr_*` posés sur UNE annotation, par code. Pure : la mesure du stock (#1142,
     * `comptes-erreurs-stock.js`) compte les codes de chaque copie par la même règle que l'écran.
     */
    function compterCodesAnnotation(annotation) {
        const compteurs = {};
        if (!annotation || !annotation.pages) return compteurs;
        for (const pageKey of Object.keys(annotation.pages)) {
            const page = annotation.pages[pageKey];
            if (!page.shapes) continue;
            for (const forme of page.shapes) {
                // Lot 2 — TOUT code errfr_* compte, connu de la liste courante ou
                // non : un code posé sous une autre grille reste une erreur sur la
                // copie, et il ne disparaît pas du total parce que la palette a changé.
                if (forme.type && typeof forme.type === 'string' && forme.type.indexOf('errfr_') === 0) {
                    compteurs[forme.type] = (compteurs[forme.type] || 0) + 1;
                }
            }
        }
        return compteurs;
    }

    /**
     * 21 oct. 2026 (décision de Grégoire, 8 h 38) — LE POIDS DES CODES POSÉS : chaque code pèse la
     * pondération de son sous-critère (`codesAnnotation`, `poids`) ; 1 en repli et pour un code que
     * la grille ne connaît plus, comme hier. Arrondie au dix-millième (des poids de 0,1 s'additionnent).
     * `grille` : celle de la copie ouverte, par défaut (les bancs la passent).
     * 22 oct. 2026 : la règle vit dans `codesAnnotation.sommePonderee`, que le miroir du gabarit lit aussi.
     */
    function sommePondereeErreurs(compteurs, grille) {
        const t = _codes();
        const g = (grille === undefined) ? _grilleCourante : grille;
        if (t) return t.sommePonderee(g, compteurs);
        return Object.keys(compteurs).reduce((s, id) => s + (compteurs[id] || 0), 0);
    }

    /**
     * Badges et total d'entête : seulement si la palette CODES est ouverte. N'écrit que l'écran.
     * Le total additionne TOUS les codes posés ; les badges ne montrent que ceux que la palette affiche.
     */
    function _afficherCompteursCodes(compteurs) {
        const palette = document.getElementById('travaux-palette-erreurs-fr');
        if (!palette) return;
        const total = Object.keys(compteurs).reduce((somme, id) => somme + (compteurs[id] || 0), 0);
        _codesCourants().forEach(c => {
            const count = compteurs[c.id] || 0;
            const idSur = (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') ? CSS.escape(c.id) : c.id.replace(/["\\]/g, '');
            const badge = palette.querySelector('.travaux-errfr-compteur[data-erreur="' + idSur + '"]');
            if (badge) {
                badge.textContent = count > 0 ? count : '';
                badge.classList.toggle('u-hide', count === 0);
                const tuile = badge.closest('.travaux-errfr-item');
                if (tuile) tuile.setAttribute('aria-label', _libelleCode(c, count));
            }
        });

        // Le total, en pastille numérique dans les deux versions ; les mots (étape 2a) dans sa bulle et pour le lecteur
        // d'écran. Consigne du 2 nov. 2026, § 1 : le compte tient sur une ligne. À 200 px, « (23 erreurs) » à la suite du
        // nom poussait l'engrenage sur le bouton de version (mesuré) ; sous le nom, il faisait deux lignes.
        const pastilleTotal = document.getElementById('travaux-errfr-total-pastille');
        if (pastilleTotal) {
            const mots = total > 0 ? _totalCodesEnMots(total) : '';
            pastilleTotal.textContent = total > 0 ? String(total) : '';
            pastilleTotal.title = mots;
            if (mots) pastilleTotal.setAttribute('aria-label', mots); else pastilleTotal.removeAttribute('aria-label');
            pastilleTotal.classList.toggle('u-hide', total === 0);
        }
    }

    function mettreAJourCompteursErreurs() {
        const compteurs = compterErreursFrancais();
        const total = Object.keys(compteurs).reduce((somme, id) => somme + (compteurs[id] || 0), 0);

        // Bug 2026-10-20 (Grégoire) : la garde de la palette arrêtait TOUTE la fonction, et le
        // champ « Nombre d'erreurs » ne suivait plus les codes quand la palette
        // était fermée — la note partait sur 0 erreur.
        _afficherCompteursCodes(compteurs);

        // Propager le total dans le champ « Nombre d'erreurs » du critère algorithmique
        // UNIQUEMENT s'il y a des tampons d'erreurs (total > 0). Sinon on ne touche
        // pas au champ : sans cette garde, une saisie MANUELLE du nombre d'erreurs
        // (sans tampons) était écrasée par 0 à chaque appel — notamment via
        // `_forcerRecalculAlgorithmiqueAvantSauvegarde` avant la sauvegarde.
        //
        // #700 (16 sept. 2026) — ET JUSQU'À 0 quand le champ contient ENCORE le total que les
        // annotations de CETTE copie y ont écrit : retirer tous les tampons laissait l'ancien compte,
        // et la note se calcule sur ce champ. La mémoire porte la copie parce que le même champ sert
        // à toutes (#671) : un 3 écrit pour une copie ne doit pas effacer le 3 tapé pour une autre.
        // Une valeur tapée, ou écrite par le chargement d'une évaluation, ne correspond pas à la
        // mémoire (ou le champ recréé n'en a plus) : elle reste. Spec `erreurs-700-…`.
        const inputErreurs = document.querySelector('input[id^="eval_erreurs_"]');
        if (!inputErreurs) return;
        const annotation = travauxAnnotation.getAnnotationCourante();
        const fichierId = (annotation && annotation.fichierId) || '';
        // #1142 (23 oct. 2026) — LE COMPTE D'UNE COPIE NE VA QU'À L'ÉVALUATION DE CETTE COPIE. Au passage
        // à la copie suivante, `activerAnnotation` charge SES annotations et appelle cette fonction pendant
        // que l'évaluation en cours est encore la PRÉCÉDENTE : le champ, partagé (#671), recevait le total
        // de la suivante, et l'`input` l'écrivait dans l'évaluation de la précédente (mesuré : 21 copies sur
        // 24 de l'Artefact 4). Pendant la bascule, rien ne s'écrit ; le compteur relancé après le chargement
        // (`afficherPalettesEval`, +2 s) pose le compte quand l'évaluation est la bonne.
        if (typeof window.copieEstCelleDeLEvaluationEnCours === 'function' && !window.copieEstCelleDeLEvaluationEnCours(fichierId)) return;
        // 21 oct. 2026 : le champ reçoit le nombre BRUT, et la somme pondérée qui lui revient
        // (`poserErreursDuChamp`, evaluation-calcul.js) — c'est elle que la formule reçoit.
        const poser = (n, pondere) => {
            if (typeof window.poserErreursDuChamp === 'function') window.poserErreursDuChamp(inputErreurs, n, pondere);
            else inputErreurs.value = n;
        };
        if (total > 0) {
            poser(total, sommePondereeErreurs(compteurs));
            inputErreurs.dataset.totalAnnotations = String(total);
            inputErreurs.dataset.totalAnnotationsFichier = fichierId;
            inputErreurs.dispatchEvent(new Event('input', { bubbles: true }));
        } else if (fichierId
            && inputErreurs.dataset.totalAnnotationsFichier === fichierId
            && inputErreurs.value === inputErreurs.dataset.totalAnnotations) {
            poser(0);
            delete inputErreurs.dataset.totalAnnotations;
            delete inputErreurs.dataset.totalAnnotationsFichier;
            inputErreurs.dispatchEvent(new Event('input', { bubbles: true }));
        }
    }

    window.addEventListener('travaux-annotation-modifiee', mettreAJourCompteursErreurs);

    /* ===============================
       MODALS EDITION RETROACTIONS
       =============================== */

    const DIAG_IDS = ['bon-lien','manque-lien','confusion','repetitif','preuve-absente','citation','approfondir','procedes','attention'];

    function ouvrirEditionRetroObservations() {
        // Supprimer modal existante
        const existant = document.getElementById('modal-retro-observations');
        if (existant) existant.remove();

        // 25 nov. 2026 : une phrase que l'utilisateur n'a jamais rangée (tampon fourni arrivé APRÈS son dernier
        // enregistrement) se lit dans le jeu fourni, comme le fait `observationsDesTampons`. Sans cela, la fenêtre
        // montrait un champ vide pour les trois tampons neufs, et l'enregistrer rangeait ce vide. Une clé présente,
        // même vide, reste le choix de l'utilisateur.
        const retroActuelles = Object.assign({}, obtenirRetroactionsObservations());
        _defautsAutocollants.forEach(function(a) {
            if (!Object.prototype.hasOwnProperty.call(retroActuelles, a.id) && RETROACTIONS_OBSERVATIONS_DEFAUT[a.id]) {
                retroActuelles[a.id] = RETROACTIONS_OBSERVATIONS_DEFAUT[a.id];
            }
        });
        const persObs = obtenirPersonnalisationObservations();
        const nomsCat = obtenirNomsCategories();
        const overlay = document.createElement('div');
        overlay.id = 'modal-retro-observations';
        overlay.className = 'modal-overlay actif';

        let html = '<div class="modal-contenu travaux-retro-modal">';
        html += '<h2 style="margin-top:0">Tampons et r\u00e9troactions</h2>';
        html += '<p style="color:var(--texte-secondaire);font-size:var(--taille-controle);margin-bottom:16px;">Ces textes appara\u00eetront dans la r\u00e9troaction g\u00e9n\u00e9r\u00e9e pour l\'\u00e9tudiant\u00b7e lorsque le tampon correspondant est utilis\u00e9. Clique sur l\'image pour la remplacer. Glissez \u2630 pour r\u00e9ordonner.</p>';

        // Noms des categories editables
        var catsPerso = obtenirCategoriesPerso();
        // Determiner les categories masquees
        var catsMasquees = db.getSync('categoriesMasquees', null) || [];
        // Toutes les categories (built-in + perso), affichees sauf masquees
        var catPersoMap = {};
        catsPerso.forEach(function(c) { catPersoMap[c.id] = c; });
        var ordreCategories = obtenirOrdreCategories();
        var couleursCat = obtenirCouleursCategories();
        // #1216 — ce que la fenêtre montre : l'enregistrement ne doit réécrire que ces catégories-là.
        overlay.dataset.categoriesRendues = JSON.stringify(ordreCategories.filter(function(c) { return catsMasquees.indexOf(c) === -1; }));
        // Lot T (1.279) : les tampons à soi déjà retirés à l'ouverture (masqués) ; l'enregistrement les garde tels quels.
        overlay.dataset.masquesASoi = JSON.stringify(_idsASoiMasques());
        // Tampons d'observation, lot 1 : les deux réglages ne se montrent que si une pratique par cibles existe.
        // Sans elle, la fenêtre est celle d'avant, et l'enregistrement ne touche ni la liste ni les critères.
        var criteresSuggeres = criteresDesCiblesDefinies();
        var observationOfferte = criteresSuggeres !== null;
        var catsObservation = observationOfferte ? obtenirCategoriesObservation() : [];
        if (observationOfferte) overlay.dataset.observationOfferte = '1';

        html += '<div id="travaux-retro-categories" style="margin-bottom:16px; display:flex; flex-direction:column; gap:6px;">';
        ordreCategories.forEach(function(catId) {
            if (catsMasquees.indexOf(catId) !== -1) return;
            var estPerso = !!catPersoMap[catId];
            var coulCat = couleursCat[catId] || '#000000';
            var menuCatHTML = BibliothequeUI.renderMenuActions([
                { label: 'Supprimer la cat\u00e9gorie', action: 'travauxOutils.supprimerCategorieRetroObs', param: catId, classe: 'btn-supprimer', title: 'Supprimer cette cat\u00e9gorie' }
            ], 'cat-' + catId);
            html += '<div class="travaux-retro-cat-draggable" style="display:flex; gap:8px; align-items:center;" data-cat-row="' + echapperHtml(catId) + '"' + (estPerso ? ' data-cat-perso-id="' + echapperHtml(catId) + '"' : '') + ' draggable="true">';
            html += '<span class="travaux-retro-drag-handle" title="Glisser pour r\u00e9ordonner" style="cursor:grab;">\u2630</span>';
            html += renderPickerCouleur(coulCat, { dataAttrs: { 'color-cat-id': catId } });
            html += '<input type="text" class="travaux-retro-nom-input" data-cat-id="' + echapperHtml(catId) + '"' + (estPerso ? ' data-cat-perso-id="' + echapperHtml(catId) + '"' : '') + ' value="' + echapperHtml((nomsCat[catId] || '')) + '">';
            if (observationOfferte) html += _htmlCaseObservation(catId, catsObservation.indexOf(catId) !== -1);
            html += menuCatHTML;
            html += '</div>';
        });
        html += '<button class="btn btn-secondaire" data-action="travauxOutils.ajouterCategorieRetroObs" style="margin-top:4px;font-size:var(--taille-petit);align-self:flex-start;">+ Ajouter une cat\u00e9gorie</button>';
        // #1158 — la phrase de Grégoire (25 oct. 2026, 16 h 47), mot pour mot : les tampons restent
        // communs à tous les trimestres, une catégorie par cours les range.
        html += '<p class="travaux-retro-cat-aide">Tu enseignes plus d\'un cours ? Cr\u00e9e une cat\u00e9gorie par cours pour y ranger ses tampons.</p>';
        if (observationOfferte) {
            html += '<p class="travaux-retro-cat-aide" data-observation-aide-categories>' + echapperHtml(MOTS_OBSERVATION.aideCategories) + '</p>';
            html += '<div id="travaux-retro-observation-annonce" class="u-lecteur-ecran" aria-live="polite"></div>';
            html += '<datalist id="travaux-retro-criteres-suggeres">';
            criteresSuggeres.forEach(function(texte) { html += '<option value="' + echapperHtml(texte) + '"></option>'; });
            html += '</datalist>';
        }
        html += '</div>';

        // Helper pour generer une ligne de tampon (Phase C #267 \u2014 menu \u22ee remplace \ud83d\uddd1)
        function _htmlRowTampon(a, texte, imgSrc) {
            var estCustom = a.custom ? ' data-custom="true"' : '';
            var menuHTML = BibliothequeUI.renderMenuActions([
                // Lot T (1.279), textes validés le 17 déc. : un tampon à soi n'est plus effacé, il sort de la palette.
                a.custom
                    ? { label: 'Retirer de ma palette', action: 'travauxOutils.supprimerTamponRetroObs', param: a.id, classe: 'btn-supprimer', title: 'Retirer ce tampon de ma palette' }
                    : { label: 'Supprimer', action: 'travauxOutils.supprimerTamponRetroObs', param: a.id, classe: 'btn-supprimer', title: 'Supprimer cette ligne' }
            ], 'tampon-' + a.id);
            var raccourci = obtenirRaccourciPourItem(a.id) || '';
            var r = '<div class="travaux-retro-row travaux-retro-draggable" data-obs-id="' + a.id + '"' + estCustom + ' draggable="true">';
            r += '<div class="travaux-retro-row-haut">';
            r += '<span class="travaux-retro-drag-handle" title="Glisser pour r\u00e9ordonner">\u2630</span>';
            r += '<div class="travaux-retro-img-upload" data-obs-id="' + echapperHtml(a.id) + '" title="Cliquer pour changer l\'image">';
            r += '<img src="' + echapperHtml(imgSrc) + '" alt="' + echapperHtml(a.nom) + '" data-img-id="' + echapperHtml(a.id) + '"' + (imgSrc ? '' : ' style="opacity:0.3"') + '>';
            r += '<input type="file" accept="image/*" data-file-id="' + echapperHtml(a.id) + '" hidden>';
            r += '</div>';
            // #1244 : « ou un emoji » (mots validés par Grégoire, 8 nov. 2026)
            var emojiActuel = (persObs[a.id] && persObs[a.id].emoji) || '';
            r += '<input type="text" class="travaux-retro-emoji-input" data-emoji-id="' + echapperHtml(a.id) + '" value="' + echapperHtml(emojiActuel) + '" placeholder="ou un emoji" aria-label="Emoji du tampon" maxlength="16">';
            r += '<input type="text" class="travaux-retro-nom-input" data-nom-id="' + echapperHtml(a.id) + '" value="' + echapperHtml(a.nom) + '"' + (a.custom ? ' placeholder="Nom du tampon"' : '') + '>';
            r += '<input type="text" class="travaux-retro-raccourci-input" data-raccourci-id="' + echapperHtml(a.id) + '" value="' + echapperHtml(raccourci) + '" maxlength="1" placeholder="\u2328" title="Raccourci clavier (1 touche)">';
            r += menuHTML;
            r += '</div>';
            if (observationOfferte) r += _htmlCritereTampon(a.id, normaliserCritereTampon(persObs[a.id] && persObs[a.id].critere), catsObservation.indexOf(a.categorie) !== -1);
            r += '<textarea class="travaux-retro-textarea" data-retro-id="' + echapperHtml(a.id) + '" rows="3">' + echapperHtml(texte) + '</textarea>';
            r += '</div>';
            return r;
        }

        // Helper pour generer une ligne de symbole Unicode (Phase C #267 \u2014 menu \u22ee remplace \ud83d\uddd1)
        function _htmlRowSymbole(id, outil, texte, estCustom) {
            var couleur = outil.couleurBouton;
            var menuHTML = estCustom
                ? BibliothequeUI.renderMenuActions([
                    { label: 'Supprimer', action: 'travauxOutils.supprimerSymboleRetroObs', param: id, classe: 'btn-supprimer', title: 'Supprimer ce symbole' }
                ], 'sym-' + id)
                : '';
            var raccourci = obtenirRaccourciPourItem(id) || '';
            var r = '<div class="travaux-retro-row' + (estCustom ? ' travaux-retro-draggable' : '') + '" data-obs-id="' + id + '"' + (estCustom ? ' data-sym-custom="true" draggable="true"' : '') + '>';
            r += '<div class="travaux-retro-row-haut">';
            if (estCustom) r += '<span class="travaux-retro-drag-handle" title="Glisser pour r\u00e9ordonner">\u2630</span>';
            r += renderPickerCouleur(couleur, { dataAttrs: { 'color-id': id } });
            r += '<input type="text" class="travaux-retro-icone-input" data-icone-id="' + echapperHtml(id) + '" value="' + echapperHtml(outil.icone) + '" title="Caract\u00e8re Unicode" style="color:' + echapperHtml(couleur) + ';">';
            r += '<input type="text" class="travaux-retro-nom-input" data-nom-id="' + echapperHtml(id) + '" value="' + echapperHtml(outil.nom) + '"' + (estCustom ? ' placeholder="Nom du symbole"' : '') + '>';
            r += '<input type="text" class="travaux-retro-raccourci-input" data-raccourci-id="' + echapperHtml(id) + '" value="' + echapperHtml(raccourci) + '" maxlength="1" placeholder="\u2328" title="Raccourci clavier (1 touche)">';
            r += menuHTML;
            r += '</div>';
            r += '<textarea class="travaux-retro-textarea" data-retro-id="' + echapperHtml(id) + '" rows="3">' + echapperHtml(texte) + '</textarea>';
            r += '</div>';
            return r;
        }

        // Determiner les elements masques
        var elemMasques = _masquesDeLaPalette();

        // Generer les sections de toutes les categories dans l'ordre
        ordreCategories.forEach(function(catId) {
            if (catsMasquees.indexOf(catId) !== -1) return;
            var nomCat = nomsCat[catId] || catId;
            html += '<div class="travaux-retro-cat-label" style="font-weight:600; margin:12px 0 6px; color:var(--texte-principal);" data-cat-section="' + echapperHtml(catId) + '">' + echapperHtml(nomCat) + '</div>';
            if (observationOfferte && catId !== 'symboles') html += _htmlAideObservation(catId, catsObservation.indexOf(catId) !== -1);

            if (catId === 'symboles') {
                // Symboles built-in
                html += '<div id="travaux-retro-obs-liste-symboles">';
                ['crochet', 'croix', 'interrogation'].forEach(function(id) {
                    if (elemMasques.indexOf(id) !== -1) return;
                    html += _htmlRowSymbole(id, OUTILS[id], retroActuelles[id] || '', false);
                });
                html += '</div>';
                // Symboles Unicode personnalises
                html += '<div id="travaux-retro-obs-liste-symboles-unicode">';
                var symPerso = obtenirSymbolesPerso();
                symPerso.forEach(function(s) {
                    var outil = OUTILS[s.id] || { nom: s.nom || 'Symbole', icone: s.icone || '?', couleurBouton: s.couleur || '#888888' };
                    html += _htmlRowSymbole(s.id, outil, retroActuelles[s.id] || '', true);
                });
                html += '</div>';
                // Tampons image de la categorie symboles
                html += '<div id="travaux-retro-obs-liste-symboles-custom">';
                obtenirAutocollantsOrdonnes('symboles').forEach(function(a) {
                    if (elemMasques.indexOf(a.id) !== -1) return;
                    var texte = retroActuelles[a.id] || '';
                    var imgSrc = (persObs[a.id] && persObs[a.id].imageBase64) ? persObs[a.id].imageBase64 : (a.fichier ? DOSSIER_AUTOCOLLANTS + a.fichier : '');
                    html += _htmlRowTampon(a, texte, imgSrc);
                });
                html += '</div>';
                html += '<div style="display:flex; gap:8px; margin-top:8px;">';
                html += '<button class="btn btn-secondaire" data-action="travauxOutils.ajouterSymboleRetroObs" style="font-size:var(--taille-petit);">+ Symbole</button>';
                html += '<button class="btn btn-secondaire" data-action="travauxOutils.ajouterTamponRetroObs" data-param="symboles" style="font-size:var(--taille-petit);">+ Tampon image</button>';
                html += '</div>';
            } else {
                // Categorie tampons image (qualite, diagnostic, ou perso)
                html += '<div id="travaux-retro-obs-liste-' + catId + '">';
                obtenirAutocollantsOrdonnes(catId).forEach(function(a) {
                    if (elemMasques.indexOf(a.id) !== -1) return;
                    var texte = retroActuelles[a.id] || '';
                    var imgSrc = (persObs[a.id] && persObs[a.id].imageBase64) ? persObs[a.id].imageBase64 : (a.fichier ? DOSSIER_AUTOCOLLANTS + a.fichier : '');
                    html += _htmlRowTampon(a, texte, imgSrc);
                });
                html += '</div>';
                html += '<button class="btn btn-secondaire" data-action="travauxOutils.ajouterTamponRetroObs" data-param="' + catId + '" style="margin-top:8px;font-size:var(--taille-petit);">+ Ajouter</button>';
            }
        });

        html += '<div style="display:flex; gap:8px; margin:16px 0 8px; border-top:1px solid var(--bordure-claire); padding-top:12px;">';
        html += '<button class="btn btn-secondaire" data-action="travauxOutils.exporterTampons" style="font-size:var(--taille-petit);">Exporter mes tampons</button>';
        html += '<button class="btn btn-secondaire" data-action="travauxOutils.ouvrirFilePickerImportTampons" style="font-size:var(--taille-petit);">Importer des tampons</button>';
        html += '<input type="file" id="fichier-import-tampons" accept=".json" style="display:none;" data-on-change="travauxOutils.importerTampons">';
        html += '</div>';

        html += '<div class="travaux-retro-actions">';
        html += '<button class="btn btn-annuler" data-action="travauxOutils.reinitialiserRetroObservations">R\u00e9initialiser</button>';
        html += '<button class="btn btn-secondaire" data-action="travauxOutils.fermerModalRetroObservations">Annuler</button>';
        html += '<button class="btn btn-principal" data-action="travauxOutils.enregistrerRetroObservations">Enregistrer</button>';
        html += '</div>';
        html += '</div>';

        overlay.innerHTML = html;
        overlay.addEventListener('click', function(e) {
            if (e.target === overlay) overlay.remove();
        });
        document.body.appendChild(overlay);

        // Tampons d'observation : la case d'une catégorie, fournie, à soi ou ajoutée à l'instant.
        if (observationOfferte) {
            overlay.addEventListener('change', function(e) {
                if (e.target && e.target.matches && e.target.matches('input[data-cat-observation-id]')) _suivreCaseObservation(overlay, e.target);
            });
        }

        // Wiring: clic sur l'image → ouvre le file input
        overlay.querySelectorAll('.travaux-retro-img-upload').forEach(function(wrap) {
            var imgEl = wrap.querySelector('img');
            var fileInput = wrap.querySelector('input[type="file"]');
            wrap.addEventListener('click', function(e) {
                if (e.target !== fileInput) fileInput.click();
            });
            fileInput.addEventListener('change', function() {
                var file = fileInput.files[0];
                if (!file) return;
                var reader = new FileReader();
                reader.onload = function(ev) {
                    imgEl.src = ev.target.result;
                    imgEl.dataset.base64 = ev.target.result;
                    imgEl.dataset.emoji = '';   // #1244 : une image choisie remplace l'emoji
                    var champEmoji = wrap.parentNode && wrap.parentNode.querySelector('input[data-emoji-id]');
                    if (champEmoji) champEmoji.value = '';
                };
                reader.readAsDataURL(file);
            });
        });
        overlay.querySelectorAll('.travaux-retro-row').forEach(_brancherEmojiTampon);   // #1244

        // Wiring picker couleur custom (#287) : sync visuel pastille +
        // icône-à-côté quand l'input couleur frère reçoit un changement
        // (clic dans la grille via dispatchEvent, ou picker natif via
        // « Personnalisé »). Le toggle du <details> est géré nativement.
        overlay.querySelectorAll('details.travaux-retro-couleur-picker').forEach(function(details) {
            var summary = details.querySelector('summary');
            var colorInput = details.parentNode.querySelector('input[type="color"]');
            if (!summary || !colorInput) return;
            colorInput.addEventListener('input', function() {
                summary.style.background = colorInput.value;
                var row = details.closest('.travaux-retro-row');
                if (row) {
                    var iconeInput = row.querySelector('.travaux-retro-icone-input');
                    if (iconeInput) iconeInput.style.color = colorInput.value;
                    var numero = row.querySelector('.travaux-retro-numero');
                    if (numero && numero !== summary) numero.style.background = colorInput.value;
                }
            });
        });

        // Wiring: drag-and-drop pour les elements de chaque categorie
        ordreCategories.forEach(function(catId) {
            if (catId === 'symboles') {
                configurerDragRetroObs(overlay.querySelector('#travaux-retro-obs-liste-symboles-unicode'));
                configurerDragRetroObs(overlay.querySelector('#travaux-retro-obs-liste-symboles-custom'));
            } else {
                configurerDragRetroObs(overlay.querySelector('#travaux-retro-obs-liste-' + catId));
            }
        });

        // Wiring: drag-and-drop pour reordonner les categories
        configurerDragCategories(overlay.querySelector('#travaux-retro-categories'));
    }

    function configurerDragCategories(conteneur) {
        if (!conteneur) return;
        var draggedRow = null;
        var SELECTOR = '.travaux-retro-cat-draggable';

        conteneur.addEventListener('dragstart', function(e) {
            var row = e.target.closest(SELECTOR);
            if (!row) return;
            draggedRow = row;
            row.classList.add('travaux-retro-dragging');
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', '');
        });

        conteneur.addEventListener('dragend', function() {
            if (draggedRow) draggedRow.classList.remove('travaux-retro-dragging');
            draggedRow = null;
            conteneur.querySelectorAll('.travaux-retro-drag-over').forEach(function(el) { el.classList.remove('travaux-retro-drag-over'); });
        });

        conteneur.addEventListener('dragover', function(e) {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            var cible = e.target.closest(SELECTOR);
            if (!cible || cible === draggedRow) return;
            conteneur.querySelectorAll('.travaux-retro-drag-over').forEach(function(el) { el.classList.remove('travaux-retro-drag-over'); });
            cible.classList.add('travaux-retro-drag-over');
        });

        conteneur.addEventListener('dragleave', function(e) {
            var cible = e.target.closest(SELECTOR);
            if (cible) cible.classList.remove('travaux-retro-drag-over');
        });

        conteneur.addEventListener('drop', function(e) {
            e.preventDefault();
            var cible = e.target.closest(SELECTOR);
            if (!cible || !draggedRow || cible === draggedRow) return;
            cible.classList.remove('travaux-retro-drag-over');
            var rows = Array.from(conteneur.querySelectorAll(SELECTOR));
            var idxDrag = rows.indexOf(draggedRow);
            var idxCible = rows.indexOf(cible);
            if (idxDrag < idxCible) {
                conteneur.insertBefore(draggedRow, cible.nextSibling);
            } else {
                conteneur.insertBefore(draggedRow, cible);
            }
            // Reordonner les sections du corps de la modale
            var modal = conteneur.closest('.travaux-retro-modal');
            if (!modal) return;
            var actionsDiv = modal.querySelector('.travaux-retro-actions');
            var nouvelOrdre = Array.from(conteneur.querySelectorAll(SELECTOR)).map(function(r) { return r.dataset.catRow; });
            // Collecter les blocs de chaque section (label + contenu jusqu'au prochain label)
            var blocs = {};
            modal.querySelectorAll('[data-cat-section]').forEach(function(label) {
                var catId = label.dataset.catSection;
                var elements = [label];
                var next = label.nextElementSibling;
                while (next && !next.dataset.catSection && !next.classList.contains('travaux-retro-actions')) {
                    elements.push(next);
                    next = next.nextElementSibling;
                }
                blocs[catId] = elements;
            });
            // Re-inserer dans le nouvel ordre
            nouvelOrdre.forEach(function(catId) {
                if (!blocs[catId]) return;
                blocs[catId].forEach(function(el) {
                    actionsDiv.parentNode.insertBefore(el, actionsDiv);
                });
            });
        });
    }

    function configurerDragRetroObs(conteneur) {
        if (!conteneur) return;
        var draggedRow = null;

        conteneur.addEventListener('dragstart', function(e) {
            var row = e.target.closest('.travaux-retro-draggable');
            if (!row) return;
            draggedRow = row;
            row.classList.add('travaux-retro-dragging');
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', '');
        });

        conteneur.addEventListener('dragend', function() {
            if (draggedRow) draggedRow.classList.remove('travaux-retro-dragging');
            draggedRow = null;
            conteneur.querySelectorAll('.travaux-retro-drag-over').forEach(function(el) { el.classList.remove('travaux-retro-drag-over'); });
        });

        conteneur.addEventListener('dragover', function(e) {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            var cible = e.target.closest('.travaux-retro-draggable');
            if (!cible || cible === draggedRow) return;
            conteneur.querySelectorAll('.travaux-retro-drag-over').forEach(function(el) { el.classList.remove('travaux-retro-drag-over'); });
            cible.classList.add('travaux-retro-drag-over');
        });

        conteneur.addEventListener('dragleave', function(e) {
            var cible = e.target.closest('.travaux-retro-draggable');
            if (cible) cible.classList.remove('travaux-retro-drag-over');
        });

        conteneur.addEventListener('drop', function(e) {
            e.preventDefault();
            var cible = e.target.closest('.travaux-retro-draggable');
            if (!cible || !draggedRow || cible === draggedRow) return;
            cible.classList.remove('travaux-retro-drag-over');
            var rows = Array.from(conteneur.querySelectorAll('.travaux-retro-draggable'));
            var idxDrag = rows.indexOf(draggedRow);
            var idxCible = rows.indexOf(cible);
            if (idxDrag < idxCible) {
                conteneur.insertBefore(draggedRow, cible.nextSibling);
            } else {
                conteneur.insertBefore(draggedRow, cible);
            }
        });
    }

    /** Les catégories cochées « D'observation » dans la fenêtre, rangées (appelée par `enregistrerRetroObservations`). */
    function _enregistrerCategoriesObservation(modal) {
        var renduesObs = JSON.parse(modal.dataset.categoriesRendues || '[]');
        var rangeesObs = db.getSync(CLE_CATEGORIES_OBSERVATION, null);
        var catsObs = (Array.isArray(rangeesObs) ? rangeesObs : []).filter(function(id) { return renduesObs.indexOf(id) === -1; });
        // Dans la démo, « Opérations » est d'observation par LECTURE (`obtenirCategoriesObservation`) : sa case est
        // montrée cochée sans que rien soit rangé. L'enregistrement laisse donc cette entrée comme elle était rangée.
        var demoObs = _demoOuverte();
        var actionRangee = demoObs && Array.isArray(rangeesObs) && rangeesObs.indexOf(CATEGORIE_OBSERVATION_DE_LA_DEMO) !== -1;
        if (demoObs) catsObs = catsObs.filter(function(id) { return id !== CATEGORIE_OBSERVATION_DE_LA_DEMO; });
        modal.querySelectorAll('input[data-cat-observation-id]').forEach(function(c) {
            if (demoObs && c.dataset.catObservationId === CATEGORIE_OBSERVATION_DE_LA_DEMO) return;
            if (c.checked && catsObs.indexOf(c.dataset.catObservationId) === -1) catsObs.push(c.dataset.catObservationId);
        });
        if (demoObs && actionRangee) catsObs.push(CATEGORIE_OBSERVATION_DE_LA_DEMO);
        sauvegarderCategoriesObservation(catsObs);
    }

    /**
     * Lot T (1.279), à l'enregistrement de la fenêtre : ajoute à `customs` (les tampons des rangées) la définition de
     * chaque tampon à soi rangé qui n'a plus de rangée, marquée `retire`. Un tampon déjà retiré, que #1216 garde parce
     * que sa catégorie n'est pas montrée, porte déjà sa marque. Rend les identifiants des tampons à soi déjà retirés à
     * l'ouverture de la fenêtre.
     */
    function _garderTamponsSansRangee(modal, customs, photoAvant) {
        var idsEnPalette = customs.map(function(c) { return c.id; });
        _tamponsASoiRanges().forEach(function(c) {
            if (idsEnPalette.indexOf(c.id) === -1) customs.push(_definitionGardee(c, photoAvant));
        });
        return JSON.parse(modal.dataset.masquesASoi || '[]');
    }

    function enregistrerRetroObservations() {
        const modal = document.getElementById('modal-retro-observations');
        if (!modal) return;
        // #1216 — ouverte avant la lecture de la base, la fenêtre montrerait encore les noms par défaut, et ceci
        // les écrirait. Lu, pas mesuré ; aucun cas vécu : le chargement se termine avant qu'on ait pu l'ouvrir.
        // Textes de retroaction
        // Lot T (1.279) : la phrase d'un tampon que la fenêtre ne montre pas (retiré de la palette, catégorie masquée)
        // est gardée. L'objet était reconstruit à partir des seuls champs affichés : la phrase d'un tampon retiré
        // était perdue (un fourni reprenait la phrase fournie, un tampon à soi n'en avait plus).
        const retroObj = Object.assign({}, db.getSync('retroactionsObservations', null));
        modal.querySelectorAll('textarea[data-retro-id]').forEach(function(ta) {
            retroObj[ta.dataset.retroId] = ta.value;
        });
        sauvegarderRetroactionsObservations(retroObj);
        // Personnalisations (noms + images)
        const persObj = obtenirPersonnalisationObservations();
        modal.querySelectorAll('input[data-nom-id]').forEach(function(inp) {
            const id = inp.dataset.nomId;
            if (!persObj[id]) persObj[id] = {};
            persObj[id].nom = inp.value;
        });
        modal.querySelectorAll('img[data-img-id]').forEach(function(img) {
            const id = img.dataset.imgId;
            if (!persObj[id]) persObj[id] = {};
            if (img.dataset.base64) {
                persObj[id].imageBase64 = img.dataset.base64;
            }
            // #1244 : l'image vient d'un emoji (il garde ses couleurs) ; une image choisie ensuite efface ce drapeau.
            if (img.dataset.emoji !== undefined) {
                if (img.dataset.emoji) persObj[id].emoji = img.dataset.emoji;
                else delete persObj[id].emoji;
            }
        });
        // Couleurs des symboles
        modal.querySelectorAll('input[data-color-id]').forEach(function(inp) {
            const id = inp.dataset.colorId;
            if (!persObj[id]) persObj[id] = {};
            persObj[id].couleur = inp.value;
        });
        // Icones des symboles
        modal.querySelectorAll('input[data-icone-id]').forEach(function(inp) {
            const id = inp.dataset.iconeId;
            if (!persObj[id]) persObj[id] = {};
            persObj[id].icone = inp.value;
        });
        // Tampons d'observation : le critère d'un tampon dont la catégorie est cochée. Un champ non montré (catégorie
        // non cochée) n'est pas lu : le critère déjà rangé reste tel quel. Sans les réglages, aucun champ n'existe.
        modal.querySelectorAll('input[data-critere-id]').forEach(function(inp) {
            var bloc = inp.closest('.travaux-retro-critere');
            if (!bloc || bloc.hidden) return;
            var id = inp.dataset.critereId;
            var critere = normaliserCritereTampon(inp.value);
            if (!persObj[id]) persObj[id] = {};
            if (critere) persObj[id].critere = critere;
            else delete persObj[id].critere;
        });
        sauvegarderPersonnalisationObservations(persObj);

        // Symboles Unicode personnalises
        var symbolesPerso = [];
        var listeSymUnicode = modal.querySelector('#travaux-retro-obs-liste-symboles-unicode');
        if (listeSymUnicode) {
            listeSymUnicode.querySelectorAll('.travaux-retro-row[data-sym-custom="true"]').forEach(function(row) {
                var id = row.dataset.obsId;
                var iconeInput = row.querySelector('input[data-icone-id]');
                var nomInput = row.querySelector('input[data-nom-id]');
                var colorInput = row.querySelector('input[data-color-id]');
                symbolesPerso.push({
                    id: id,
                    icone: iconeInput ? iconeInput.value : '?',
                    nom: nomInput ? nomInput.value : 'Symbole',
                    couleur: colorInput ? colorInput.value : '#888888'
                });
            });
        }
        sauvegarderSymbolesPerso(symbolesPerso);

        // Categories personnalisees
        var catsPerso = [];
        modal.querySelectorAll('input[data-cat-perso-id]').forEach(function(inp) {
            catsPerso.push({ id: inp.dataset.catPersoId, nom: inp.value });
        });
        sauvegarderCategoriesPerso(catsPerso);

        // Detecter les categories masquees (built-in absentes du DOM)
        var catsMasquees = db.getSync('categoriesMasquees', null) || [];
        CATEGORIES_BUILTIN.forEach(function(catId) {
            var present = !!modal.querySelector('[data-cat-row="' + catId + '"]');
            var idx = catsMasquees.indexOf(catId);
            if (!present && idx === -1) catsMasquees.push(catId);
            else if (present && idx !== -1) catsMasquees.splice(idx, 1);
        });
        // Categories perso supprimees : deja gerees (absentes de catsPerso)
        db.setSync('categoriesMasquees', catsMasquees.length > 0 ? catsMasquees : null);

        // Tampons d'observation : les catégories cochées. Comme pour #1216, seules les catégories que la fenêtre a
        // montrées sont réécrites ; une catégorie masquée garde ce qu'elle était, une catégorie supprimée ici sort.
        if (modal.dataset.observationOfferte === '1') _enregistrerCategoriesObservation(modal);

        // Detecter les elements masques (symboles/tampons built-in supprimes du DOM)
        // #1216 — sans rien retirer, la liste compte déjà 17 ids : les 14 anciens tampons et jetons, et les 3
        // symboles, que la fenêtre ne montre pas. Sans conséquence observable : ces 17 ne s'affichent nulle part.
        var elemMasques = [];
        var idsBuiltinSymboles = ['crochet', 'croix', 'interrogation'];
        var idsBuiltinAutocollants = _defautsAutocollants.map(function(a) { return a.id; });
        idsBuiltinSymboles.concat(idsBuiltinAutocollants).forEach(function(id) {
            if (!modal.querySelector('[data-obs-id="' + id + '"]')) {
                elemMasques.push(id);
            }
        });
        db.setSync('elementsMasques', elemMasques.length > 0 ? elemMasques : null);

        // Noms des categories (built-in + perso)
        const nomsCat = obtenirNomsCategories();
        modal.querySelectorAll('input[data-cat-id]').forEach(function(inp) {
            nomsCat[inp.dataset.catId] = inp.value;
        });
        sauvegarderNomsCategories(nomsCat);

        // Couleurs des categories
        var couleursCat = {};
        modal.querySelectorAll('input[data-color-cat-id]').forEach(function(inp) {
            couleursCat[inp.dataset.colorCatId] = inp.value;
        });
        sauvegarderCouleursCategories(couleursCat);

        // Raccourcis clavier
        modal.querySelectorAll('input[data-raccourci-id]').forEach(function(inp) {
            var id = inp.dataset.raccourciId;
            var touche = inp.value.trim().toLowerCase();
            if (touche.length === 1) {
                definirRaccourci(id, touche);
            } else if (touche === '') {
                definirRaccourci(id, null);
            }
        });

        // Sauvegarder l'ordre des categories
        var catContainer = modal.querySelector('#travaux-retro-categories');
        if (catContainer) {
            var ordreAct = Array.from(catContainer.querySelectorAll('.travaux-retro-cat-draggable'))
                .map(function(r) { return r.dataset.catRow; });
            sauvegarderOrdreCategories(ordreAct);
        }

        // Collecter les tampons personnalises et l'ordre par categorie
        var catIds = CATEGORIES_BUILTIN.slice();
        catsPerso.forEach(function(c) { catIds.push(c.id); });
        var customs = [];
        catIds.forEach(function(cat) {
            const liste = modal.querySelector('#travaux-retro-obs-liste-' + cat + '-custom') || modal.querySelector('#travaux-retro-obs-liste-' + cat);
            if (liste) {
                const ordre = Array.from(liste.querySelectorAll('.travaux-retro-draggable'))
                    .map(function(row) { return row.dataset.obsId; });
                sauvegarderOrdreAutocollants(cat, ordre);
                // Reperer les tampons custom
                liste.querySelectorAll('.travaux-retro-draggable[data-custom="true"]').forEach(function(row) {
                    var nomInput = row.querySelector('input[data-nom-id]');
                    customs.push({
                        id: row.dataset.obsId,
                        nom: nomInput ? nomInput.value : 'Nouveau',
                        categorie: cat
                    });
                });
            }
        });
        // #1216 — l'enregistrement ne recueille que les rangées rendues : un tampon d'une catégorie que
        // la fenêtre ne montre pas (masquée, ou inconnue de ce poste) en sortait, sans qu'on l'ait retiré.
        var categoriesRendues = JSON.parse(modal.dataset.categoriesRendues || '[]');
        (db.getSync('tamponsPersonnalises', null) || []).forEach(function(c) {
            if (c && c.id && categoriesRendues.indexOf(c.categorie || 'diagnostic') === -1) customs.push(c);
        });
        var photoAvant = _photographierTamponsASoi();   // lot A de la 1.275 : un tampon retiré garde son dernier nom
        // Lot T (1.279) — UN TAMPON SUPPRIMÉ N'EST PLUS EFFACÉ. Un tampon à soi rangé qui n'a plus de rangée (« Supprimer »,
        // ou sa catégorie supprimée) garde sa définition et sort de la palette : son identifiant entre dans
        // `elementsMasques`. Un tampon déjà retiré (masqué, donc sans rangée) reste comme il était.
        var masquesAvantGeste = _garderTamponsSansRangee(modal, customs, photoAvant);
        db.setSync('tamponsPersonnalises', customs);
        _retenirTamponsRetires(photoAvant, masquesAvantGeste);
        // Synchroniser AUTOCOLLANTS avec les customs
        for (var i = AUTOCOLLANTS.length - 1; i >= 0; i--) {
            if (AUTOCOLLANTS[i].custom) AUTOCOLLANTS.splice(i, 1);
        }
        customs.forEach(function(c) {
            AUTOCOLLANTS.push({ id: c.id, nom: c.nom, fichier: '', categorie: c.categorie, custom: true });
        });
        appliquerPersonnalisations();
        rafraichirPalettesApresPersonnalisation();
        modal.remove();
        notifications.succes('Tampons et r\u00e9troactions enregistr\u00e9s');
        if (window.annoncerEcritureUsager) window.annoncerEcritureUsager('tamponsPersonnalises');   // lot F : geste hors témoin (enregistrer les tampons et rétroactions)
    }

    function reinitialiserRetroObservations() {
        if (!confirm('R\u00e9initialiser tous les tampons, cat\u00e9gories, couleurs et r\u00e9troactions ?\n\nTes tampons sortent de ta palette ; ils restent sur les productions o\u00f9 tu les as pos\u00e9s.\n\nTes cat\u00e9gories, tes couleurs, l\u2019ordre de ta palette et tes retouches aux tampons fournis (noms, dessins, phrases) sont effac\u00e9s : cela est irr\u00e9versible. Exporte tes tampons avant si tu veux les conserver.')) return;
        var avantT = _etatDesTamponsASoi();   // lot T (1.279) : avant que les catégories et les réglages partent
        var photoAvant = avantT.photo;   // lot A de la 1.275 : les traces déjà posées gardent leurs noms
        // Nettoyer les ordres des categories perso avant de les supprimer
        obtenirCategoriesPerso().forEach(function(cat) {
            db.setSync('ordreAutocollants_' + cat.id, null);
        });
        db.setSync('retroactionsObservations', null);
        db.setSync('personnalisationObservations', null);
        db.setSync('nomsCategoriesTampons', null);
        db.setSync('ordreAutocollants_symboles', null);
        db.setSync('ordreAutocollants_contenu', null);
        db.setSync('ordreAutocollants_comprehension', null);
        db.setSync('ordreAutocollants_observations', null);
        db.setSync('ordreAutocollants_signalement', null);
        db.setSync('ordreAutocollants_revision', null);
        db.setSync('ordreAutocollants_qualite', null);
        db.setSync('ordreAutocollants_diagnostic', null);
        db.setSync('symbolesUnicodePerso', null);
        db.setSync('categoriesPerso', null);
        db.setSync('categoriesMasquees', null);
        sauvegarderCategoriesObservation([]);   // tampons d'observation : plus aucune catégorie ne l'est (les critères partent avec `personnalisationObservations`)
        db.setSync('elementsMasques', null);
        db.setSync('ordreCategories', null);
        db.setSync('couleursCategories', null);
        // Lot T (1.279) — les tampons à soi sortent de la palette SANS être effacés : définition, nom, dessin et phrase
        // restent en base, pour les copies qui les portent ; leurs identifiants sont masqués.
        var gardesT = _garderTamponsSortants(avantT, []);
        db.setSync('tamponsPersonnalises', gardesT.definitions.length > 0 ? gardesT.definitions : null);
        if (gardesT.ids.length > 0) {
            if (Object.keys(gardesT.pers).length > 0) db.setSync('personnalisationObservations', gardesT.pers);
            if (Object.keys(gardesT.phrases).length > 0) db.setSync('retroactionsObservations', gardesT.phrases);
        }
        _retenirTamponsRetires(photoAvant, avantT.masques);
        if (window.annoncerEcritureUsager) window.annoncerEcritureUsager('tamponsPersonnalises');   // lot F : geste hors témoin (réinitialiser les tampons)
        for (var i = AUTOCOLLANTS.length - 1; i >= 0; i--) {
            if (AUTOCOLLANTS[i].custom) AUTOCOLLANTS.splice(i, 1);
        }
        chargerTamponsPersonnalises();   // lot T : les tampons gardés restent connus (peints sur les copies)
        // Supprimer les symboles custom de OUTILS
        Object.keys(OUTILS).forEach(function(k) { if (OUTILS[k].customSymbole) delete OUTILS[k]; });
        // Restaurer les valeurs par defaut des symboles built-in
        ['crochet', 'croix', 'interrogation'].forEach(function(id) {
            OUTILS[id].nom = _defautsSymboles[id].nom;
            OUTILS[id].couleurBouton = _defautsSymboles[id].couleur;
            OUTILS[id].icone = _defautsSymboles[id].icone;
        });
        appliquerPersonnalisations();
        // Rouvrir le modal pour refleter l'ordre et les valeurs par defaut
        ouvrirEditionRetroObservations();
    }

    /** Le champ du critère d'un tampon ajouté à l'instant : montré si la case de sa catégorie est cochée. */
    function _critereDuTamponAjoute(liste, id, categorie) {
        var modal = liste.closest('#modal-retro-observations');
        if (!modal || modal.dataset.observationOfferte !== '1') return '';
        var cochee = Array.from(modal.querySelectorAll('input[data-cat-observation-id]')).some(function(c) {
            return c.dataset.catObservationId === categorie && c.checked;
        });
        return _htmlCritereTampon(id, '', cochee);
    }

    /**
     * Ajoute un nouveau tampon dans la modale (symboles, qualite ou diagnostic)
     */
    function ajouterTamponRetroObs(categorie) {
        var liste = document.getElementById('travaux-retro-obs-liste-' + categorie + '-custom') || document.getElementById('travaux-retro-obs-liste-' + categorie);
        if (!liste) return;

        var id = 'custom-' + Date.now();
        var div = document.createElement('div');
        div.className = 'travaux-retro-row travaux-retro-draggable';
        div.dataset.obsId = id;
        div.dataset.custom = 'true';
        div.setAttribute('draggable', 'true');

        var menuTamponHTML = BibliothequeUI.renderMenuActions([
            { label: 'Retirer de ma palette', action: 'travauxOutils.supprimerTamponRetroObs', param: id, classe: 'btn-supprimer', title: 'Retirer ce tampon de ma palette' }
        ], 'tampon-' + id);

        div.innerHTML =
            '<div class="travaux-retro-row-haut">' +
                '<span class="travaux-retro-drag-handle" title="Glisser pour r\u00e9ordonner">\u2630</span>' +
                '<div class="travaux-retro-img-upload" data-obs-id="' + id + '" title="Cliquer pour changer l\'image">' +
                    '<img src="" alt="Nouveau" data-img-id="' + id + '" style="opacity:0.3">' +
                    '<input type="file" accept="image/*" data-file-id="' + id + '" hidden>' +
                '</div>' +
                '<input type="text" class="travaux-retro-emoji-input" data-emoji-id="' + echapperHtml(id) + '" value="" placeholder="ou un emoji" aria-label="Emoji du tampon" maxlength="16">' +
                '<input type="text" class="travaux-retro-nom-input" data-nom-id="' + id + '" value="" placeholder="Nom du tampon">' +
                menuTamponHTML +
            '</div>' +
            _critereDuTamponAjoute(liste, id, categorie) +
            '<textarea class="travaux-retro-textarea" data-retro-id="' + id + '" rows="3"></textarea>';

        liste.appendChild(div);

        // Brancher le clic image → file input
        var wrap = div.querySelector('.travaux-retro-img-upload');
        var imgEl = wrap.querySelector('img');
        var fileInput = wrap.querySelector('input[type="file"]');
        wrap.addEventListener('click', function(e) {
            if (e.target !== fileInput) fileInput.click();
        });
        fileInput.addEventListener('change', function() {
            var file = fileInput.files[0];
            if (!file) return;
            var reader = new FileReader();
            reader.onload = function(ev) {
                imgEl.src = ev.target.result;
                imgEl.dataset.base64 = ev.target.result;
                imgEl.dataset.emoji = '';   // #1244 : une image choisie remplace l'emoji
                var champEmoji = div.querySelector('input[data-emoji-id]');
                if (champEmoji) champEmoji.value = '';
                imgEl.style.opacity = '1';
            };
            reader.readAsDataURL(file);
        });
        _brancherEmojiTampon(div);   // #1244

        // Re-configurer le drag pour la liste
        configurerDragRetroObs(liste);

        // Focus sur le champ nom
        var nomInput = div.querySelector('input[data-nom-id]');
        if (nomInput) nomInput.focus();
    }

    /**
     * Supprime un tampon personnalise de la modale
     */
    function supprimerTamponRetroObs(id) {
        var row = document.querySelector('.travaux-retro-draggable[data-obs-id="' + id + '"]');
        var aSoi = !!row && row.dataset.custom === 'true';
        if (row) row.remove();
        // Lot T (1.279), texte validé le 17 déc. : dit au geste, lisible aussi sur iPad (pas d'infobulle au doigt).
        if (aSoi && window.notifications?.info) notifications.info('Un tampon retir\u00e9 reste sur les productions o\u00f9 tu l\u2019as pos\u00e9.');
    }

    /**
     * Ajoute un nouveau symbole Unicode personnalise dans la modale
     */
    function ajouterSymboleRetroObs() {
        var liste = document.getElementById('travaux-retro-obs-liste-symboles-unicode');
        if (!liste) return;

        var id = 'sym-' + Date.now();
        var couleur = '#888888';
        var div = document.createElement('div');
        div.className = 'travaux-retro-row travaux-retro-draggable';
        div.dataset.obsId = id;
        div.dataset.symCustom = 'true';
        div.setAttribute('draggable', 'true');

        var menuSymHTML = BibliothequeUI.renderMenuActions([
            { label: 'Supprimer', action: 'travauxOutils.supprimerSymboleRetroObs', param: id, classe: 'btn-supprimer', title: 'Supprimer ce symbole' }
        ], 'sym-' + id);

        div.innerHTML =
            '<div class="travaux-retro-row-haut">' +
                '<span class="travaux-retro-drag-handle" title="Glisser pour r\u00e9ordonner">\u2630</span>' +
                renderPickerCouleur(couleur, { dataAttrs: { 'color-id': id } }) +
                '<input type="text" class="travaux-retro-icone-input" data-icone-id="' + id + '" value="" placeholder="\u2605" title="Caract\u00e8re Unicode" style="color:' + couleur + ';">' +
                '<input type="text" class="travaux-retro-nom-input" data-nom-id="' + id + '" value="" placeholder="Nom du symbole">' +
                menuSymHTML +
            '</div>' +
            '<textarea class="travaux-retro-textarea" data-retro-id="' + id + '" rows="3"></textarea>';

        liste.appendChild(div);

        // Brancher le picker couleur custom (#287) : sync pastille + icône
        var details = div.querySelector('details.travaux-retro-couleur-picker');
        var summary = details ? details.querySelector('summary') : null;
        var colorInput = div.querySelector('input[type="color"]');
        if (summary && colorInput) {
            colorInput.addEventListener('input', function() {
                summary.style.background = colorInput.value;
                var iconeInput = div.querySelector('.travaux-retro-icone-input');
                if (iconeInput) iconeInput.style.color = colorInput.value;
            });
        }

        // Re-configurer le drag
        configurerDragRetroObs(liste);

        // Focus sur le champ icone
        var iconeInput = div.querySelector('.travaux-retro-icone-input');
        if (iconeInput) iconeInput.focus();
    }

    function supprimerSymboleRetroObs(id) {
        var row = document.querySelector('.travaux-retro-row[data-obs-id="' + id + '"]');
        if (row) row.remove();
    }

    /**
     * Ajoute une nouvelle categorie personnalisee dans la modale
     */
    function ajouterCategorieRetroObs() {
        var id = 'cat-' + Date.now();
        var nom = 'Nouvelle cat\u00e9gorie';

        // Ajouter la ligne dans la zone des noms de categories
        var catContainer = document.getElementById('travaux-retro-categories');
        if (!catContainer) return;
        var modalObs = catContainer.closest('#modal-retro-observations');
        var observationOfferte = !!modalObs && modalObs.dataset.observationOfferte === '1';
        // #1158 — le bouton « + Ajouter une catégorie » lui-même : depuis le ⋮ de chaque rangée (#267),
        // le premier <button> de la zone était celui de la première rangée, et insertBefore échouait.
        var btnAjouter = catContainer.querySelector(':scope > [data-action="travauxOutils.ajouterCategorieRetroObs"]');
        var rowDiv = document.createElement('div');
        rowDiv.className = 'travaux-retro-cat-draggable';
        rowDiv.style.cssText = 'display:flex; gap:8px; align-items:center;';
        rowDiv.dataset.catRow = id;
        rowDiv.dataset.catPersoId = id;
        rowDiv.setAttribute('draggable', 'true');
        var coulDefaut = '#888888';
        var menuNouveauCatHTML = BibliothequeUI.renderMenuActions([
            { label: 'Supprimer la cat\u00e9gorie', action: 'travauxOutils.supprimerCategorieRetroObs', param: id, classe: 'btn-supprimer', title: 'Supprimer cette cat\u00e9gorie' }
        ], 'cat-' + id);
        rowDiv.innerHTML =
            '<span class="travaux-retro-drag-handle" title="Glisser pour r\u00e9ordonner" style="cursor:grab;">\u2630</span>' +
            renderPickerCouleur(coulDefaut, { dataAttrs: { 'color-cat-id': id } }) +
            '<input type="text" class="travaux-retro-nom-input" data-cat-id="' + id + '" data-cat-perso-id="' + id + '" value="' + nom + '">' +
            (observationOfferte ? _htmlCaseObservation(id, false) : '') +
            menuNouveauCatHTML;
        catContainer.insertBefore(rowDiv, btnAjouter);

        // Brancher le picker couleur custom (#287) sur la nouvelle catégorie
        var details = rowDiv.querySelector('details.travaux-retro-couleur-picker');
        var summary = details ? details.querySelector('summary') : null;
        var colorInput = rowDiv.querySelector('input[type="color"]');
        if (summary && colorInput) {
            colorInput.addEventListener('input', function() {
                summary.style.background = colorInput.value;
            });
        }

        // Ajouter la section de tampons dans le corps de la modale
        var modalContenu = catContainer.closest('.travaux-retro-modal');
        var actionsDiv = modalContenu.querySelector('.travaux-retro-actions');
        var catLabel = document.createElement('div');
        catLabel.className = 'travaux-retro-cat-label';
        catLabel.style.cssText = 'font-weight:600; margin:12px 0 6px; color:var(--texte-principal);';
        catLabel.textContent = nom;
        catLabel.dataset.catSection = id;

        var catListe = document.createElement('div');
        catListe.id = 'travaux-retro-obs-liste-' + id;

        var catBtn = document.createElement('button');
        catBtn.className = 'btn btn-secondaire';
        catBtn.style.cssText = 'margin-top:8px;font-size:var(--taille-petit);';
        catBtn.textContent = '+ Ajouter';
        catBtn.onclick = function() { ajouterTamponRetroObs(id); };

        actionsDiv.parentNode.insertBefore(catLabel, actionsDiv);
        if (observationOfferte) catLabel.insertAdjacentHTML('afterend', _htmlAideObservation(id, false));
        actionsDiv.parentNode.insertBefore(catListe, actionsDiv);
        actionsDiv.parentNode.insertBefore(catBtn, actionsDiv);

        // Synchroniser le nom quand on le modifie dans le champ en haut
        var nomInput = rowDiv.querySelector('input[data-cat-id]');
        nomInput.addEventListener('input', function() {
            catLabel.textContent = nomInput.value;
        });

        configurerDragRetroObs(catListe);
        nomInput.focus();
        nomInput.select();
    }

    function supprimerCategorieRetroObs(catId) {
        // Supprimer la ligne de nom en haut
        var row = document.querySelector('[data-cat-row="' + catId + '"]');
        if (row) row.remove();
        // Supprimer la section dans le corps (label + listes + boutons)
        var section = document.querySelector('[data-cat-section="' + catId + '"]');
        if (section) {
            // Collecter tous les elements de cette section (label, listes, boutons)
            // jusqu'au prochain label de categorie ou la zone d'actions
            var next = section.nextElementSibling;
            section.remove();
            while (next && !next.classList.contains('travaux-retro-cat-label') && !next.classList.contains('travaux-retro-actions')) {
                var toRemove = next;
                next = next.nextElementSibling;
                toRemove.remove();
            }
        }
    }

    /* ===============================
       EXPORT / IMPORT TAMPONS (Bibliothèque)
       =============================== */

    /**
     * Une image chargée, en PNG (data URI) ; null si elle ne se lit pas. Toujours une PNG passée par le
     * canevas : une bibliothèque s'exporte et se partage, un SVG y porterait du balisage (Défense O).
     * #1216 — un SVG est vectoriel, et sa taille propre vaut parfois 16 px (`width="1em"`, mesuré dans
     * WebKit et Chrome) : on le dessine à COTE_SVG_PNG au moins, en gardant ses proportions. Sans
     * dimensions du tout, il est carré.
     */
    var COTE_SVG_PNG = 256;
    function imageVersBase64(img) {
        if (!img || !img.complete) return null;
        var estSvg = /^data:image\/svg\+xml/.test(img.src);
        if (!img.naturalWidth && !estSvg) return null;
        var largeur = img.naturalWidth || COTE_SVG_PNG;
        var hauteur = img.naturalHeight || COTE_SVG_PNG;
        if (estSvg && Math.max(largeur, hauteur) < COTE_SVG_PNG) {
            var echelle = COTE_SVG_PNG / Math.max(largeur, hauteur);
            largeur = Math.round(largeur * echelle);
            hauteur = Math.round(hauteur * echelle);
        }
        try {
            var canvas = document.createElement('canvas');
            canvas.width = largeur;
            canvas.height = hauteur;
            canvas.getContext('2d').drawImage(img, 0, 0, largeur, hauteur);
            return canvas.toDataURL('image/png');
        } catch (e) {
            return null;
        }
    }

    /**
     * Exporte tous les tampons actuels (catégories, images, rétroactions, symboles)
     */
    async function exporterTampons() {
        // Sauvegarder d'abord les modifications en cours si la modale est ouverte
        var modal = document.getElementById('modal-retro-observations');
        if (modal) enregistrerRetroObservations();

        var persObs = obtenirPersonnalisationObservations();
        var retroObs = obtenirRetroactionsObservations();
        var couleursCat = obtenirCouleursCategories();
        var nomsCat = obtenirNomsCategories();
        var ordreCategories = obtenirOrdreCategories();
        var catsPerso = obtenirCategoriesPerso();
        var symPerso = obtenirSymbolesPerso();
        var catsMasquees = db.getSync('categoriesMasquees', null) || [];
        var elemMasques = _masquesDeLaPalette();

        // Collecter les tampons image (non-legacy, non-masques)
        var tampons = [];
        AUTOCOLLANTS.forEach(function(a) {
            if (a.legacy) return;
            if (elemMasques.indexOf(a.id) !== -1) return;
            var base64 = null;
            // Image personnalisee en base64
            if (persObs[a.id] && persObs[a.id].imageBase64) {
                base64 = persObs[a.id].imageBase64;
            } else if (imagesAutocollants[a.id]) {
                base64 = imageVersBase64(imagesAutocollants[a.id]);
            }
            tampons.push({
                id: a.id,
                nom: (persObs[a.id] && persObs[a.id].nom) || a.nom,
                categorie: a.categorie,
                imageBase64: base64,
                emoji: (persObs[a.id] && persObs[a.id].emoji) || undefined,   // #1244 : il garde ses couleurs chez qui l'importe
                critere: critereDuTampon(a.id) || undefined,   // tampons d'observation : le critère déclaré, catégorie cochée ou non
                retroaction: _phraseDuMoment(a.id),   // lot T : clé absente → la phrase fournie (un objet rangé peut ne porter que des tampons gardés)
                custom: a.custom || false
            });
        });

        // Collecter les symboles Unicode built-in (non-masques)
        var symbolesBuiltin = [];
        ['crochet', 'croix', 'interrogation'].forEach(function(id) {
            if (elemMasques.indexOf(id) !== -1) return;
            var outil = OUTILS[id];
            symbolesBuiltin.push({
                id: id,
                icone: outil.icone,
                nom: outil.nom,
                couleur: outil.couleurBouton,
                retroaction: _phraseDuMoment(id)
            });
        });

        // Construire les categories
        var categories = [];
        var catsObservation = _categoriesObservationRangees();   // ce qui voyage : la liste rangée, jamais la lecture de la démo
        ordreCategories.forEach(function(catId) {
            if (catsMasquees.indexOf(catId) !== -1) return;
            categories.push({
                id: catId,
                nom: nomsCat[catId] || catId,
                couleur: couleursCat[catId] || null,
                builtin: CATEGORIES_BUILTIN.indexOf(catId) !== -1,
                observation: catsObservation.indexOf(catId) !== -1 || undefined   // présent seulement quand c'est vrai
            });
        });

        var contenu = {
            categories: categories,
            tampons: tampons,
            symbolesBuiltin: symbolesBuiltin,
            symbolesPerso: symPerso
        };

        if (tampons.length === 0 && symPerso.length === 0 && symbolesBuiltin.length === 0) {
            alert('Aucun tampon \u00e0 exporter.');
            return;
        }

        // Demander metadonnees CC
        var metaEnrichies = typeof demanderMetadonneesEnrichies === 'function'
            ? await demanderMetadonneesEnrichies('Tampons', tampons.length + ' tampon(s)')
            : {};
        if (!metaEnrichies) return; // Annule

        var donnees = ajouterMetadonn\u00e9esCC(contenu, 'tampons', 'Tampons', metaEnrichies);
        // Beta 95.3 : Nommage standardisé via helper unifié (horodaté pour éviter écrasement)
        var nomFichier = genererNomFichierExport('tampons', { inclureLicence: true, precisionDate: 'minute' });

        var blob = new Blob([JSON.stringify(donnees, null, 2)], { type: 'application/json' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = nomFichier;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        notifications.succes(tampons.length + ' tampon(s) export\u00e9(s)');
    }

    /**
     * Importe des tampons depuis un fichier JSON
     */
    function importerTampons(eventOuEl) {
        var target = eventOuEl.target || eventOuEl;
        var file = target.files[0];
        if (!file) return;

        var reader = new FileReader();
        reader.onload = function(e) {
            try {
                var donnees = JSON.parse(e.target.result);
                window._tamponsImportEnAttente = donnees;

                var estCC = typeof verifierLicenceCC === 'function' && verifierLicenceCC(donnees);

                var contenu = donnees.contenu || donnees;
                var nbTampons = (contenu.tampons || []).length;
                var nbSymPerso = (contenu.symbolesPerso || []).length;
                var nbCats = (contenu.categories || []).length;

                // Stats p\u00e9dagogiques (chiffres d\u00e9riv\u00e9s des tableaux, s\u00fbrs par construction)
                var stats = nbTampons + ' tampon(s), ' + nbCats + ' cat\u00e9gorie(s)';
                if (nbSymPerso > 0) stats += ', ' + nbSymPerso + ' symbole(s) Unicode';
                var nbCatsObservation = (contenu.categories || []).filter(function(c) { return c && c.observation === true; }).length;
                if (nbCatsObservation > 0) stats += MOTS_OBSERVATION.statsImport(nbCatsObservation);

                // D\u00e9fense A : badge CC rendu dans une iframe sandbox isol\u00e9e.
                // Voir js/securite-apercu-sandbox.js et MODELE-MENACES.md \u00a7D-01.
                // La classe `modal-import-tampons` cible la fermeture sans
                // impacter la biblioth\u00e8que ouverte en arri\u00e8re-plan.
                var modal = document.createElement('div');
                modal.classList.add('modal-import-tampons');
                modal.innerHTML =
                    '<div class="modal-js-overlay" style="z-index: 10001;">' +
                        '<div class="modal-js-contenu" style="max-width: 500px;">' +
                            '<div data-apercu-cc-slot style="margin-bottom:12px;"></div>' +
                            '<p><strong>Importer cette biblioth\u00e8que de tampons ?</strong></p>' +
                            '<p style="color:var(--texte-secondaire);font-size:var(--taille-controle);" data-tampons-stats></p>' +
                            '<p style="color:var(--texte-secondaire);font-size:var(--taille-controle);">Les tampons actuels sortent de ta palette ; ils restent sur les productions o\u00f9 tu les as pos\u00e9s.</p>' +
                            '<div style="display:flex; gap:8px; margin-top:15px; justify-content:flex-end;">' +
                                '<button class="btn btn-secondaire" data-action="travauxOutils.fermerModalImportTampons">Annuler</button>' +
                                '<button class="btn btn-principal" data-action="travauxOutils.confirmerEtFermerImportTampons">Importer</button>' +
                            '</div>' +
                        '</div>' +
                    '</div>';
                document.body.appendChild(modal);

                // textContent : pas d'interpolation HTML pour les stats num\u00e9riques.
                var spanStats = modal.querySelector('[data-tampons-stats]');
                if (spanStats) spanStats.textContent = stats;

                if (estCC && window.ApercuSandbox && typeof genererBadgeCC === 'function') {
                    var slot = modal.querySelector('[data-apercu-cc-slot]');
                    if (slot) {
                        window.ApercuSandbox.afficher(slot, genererBadgeCC(donnees.metadata), {
                            hauteurMin: 120,
                            hauteurMax: 500
                        });
                    }
                }

            } catch (err) {
                console.error('[Tampons] Erreur import:', err);
                alert('Erreur lors de la lecture du fichier.\n' + err.message);
            }
        };
        reader.readAsText(file);
        event.target.value = '';
    }

    /**
     * Confirme l'import et applique les tampons
     */
    function confirmerImportTampons(donnees) {
        try {
            // #467 — noms, catégories et symboles reçus n'entrent pas bruts : toute
            // chaîne du fichier perd ses balises (import-export.js). Aucun schéma ne
            // couvre cette structure ; rien n'est jeté.
            donnees = window.retirerBalisesProfond(donnees);
            var contenu = donnees.contenu || donnees;
            var tamponsImport = contenu.tampons || [];
            var categoriesImport = contenu.categories || [];
            var symBuiltinImport = contenu.symbolesBuiltin || [];
            var symPersoImport = contenu.symbolesPerso || [];

            // 1. Restaurer les categories
            var nomsCat = {};
            var couleursCat = {};
            var catsPerso = [];
            var ordreCategories = [];
            var avantT = _etatDesTamponsASoi();   // lot T (1.279) : avant que les catégories et les réglages changent
            var photoAvant = avantT.photo;   // lot A de la 1.275 : avant que les catégories changent
            var catsObservation = [];   // tampons d'observation : la liste suit le fichier, comme le reste (l'import remplace)
            categoriesImport.forEach(function(cat) {
                nomsCat[cat.id] = cat.nom;
                if (cat.couleur) couleursCat[cat.id] = cat.couleur;
                ordreCategories.push(cat.id);
                if (cat.observation === true && typeof cat.id === 'string' && catsObservation.indexOf(cat.id) === -1) catsObservation.push(cat.id);
                if (!cat.builtin && CATEGORIES_BUILTIN.indexOf(cat.id) === -1) {
                    catsPerso.push({ id: cat.id, nom: cat.nom });
                }
            });
            sauvegarderNomsCategories(nomsCat);
            sauvegarderCouleursCategories(couleursCat);
            sauvegarderCategoriesPerso(catsPerso);
            sauvegarderOrdreCategories(ordreCategories);
            sauvegarderCategoriesObservation(catsObservation);

            // 2. Restaurer les tampons image
            var persObj = {};
            var retroObj = {};
            var customs = [];

            // Supprimer les anciens tampons custom
            for (var i = AUTOCOLLANTS.length - 1; i >= 0; i--) {
                if (AUTOCOLLANTS[i].custom) AUTOCOLLANTS.splice(i, 1);
            }

            tamponsImport.forEach(function(t) {
                // Stocker l'image en base64
                if (t.imageBase64) {
                    if (!persObj[t.id]) persObj[t.id] = {};
                    persObj[t.id].imageBase64 = t.imageBase64;
                    persObj[t.id].nom = t.nom;
                    if (typeof t.emoji === 'string' && t.emoji) persObj[t.id].emoji = t.emoji;   // #1244
                }
                if (t.retroaction) retroObj[t.id] = t.retroaction;
                // Tampons d'observation : le critère entre avec son tampon, que le fichier dise sa catégorie d'observation ou non.
                var critereImporte = normaliserCritereTampon(t.critere);
                if (critereImporte) {
                    if (!persObj[t.id]) persObj[t.id] = {};
                    persObj[t.id].critere = critereImporte;
                }

                // Verifier si c'est un autocollant existant ou custom
                var existant = AUTOCOLLANTS.find(function(a) { return a.id === t.id; });
                if (!existant) {
                    customs.push({ id: t.id, nom: t.nom, categorie: t.categorie });
                    AUTOCOLLANTS.push({ id: t.id, nom: t.nom, fichier: '', categorie: t.categorie, custom: true });
                }
            });
            // Lot T (1.279) — l'import remplace la PALETTE, il n'efface plus de tampon : un tampon à soi que le fichier
            // n'apporte pas garde sa définition, son nom, son dessin et sa phrase, et sort de la palette (masqué).
            var gardesT = _garderTamponsSortants(avantT, customs.map(function(c) { return c.id; }));
            gardesT.definitions.forEach(function(c) {
                customs.push(c);
                AUTOCOLLANTS.push({ id: c.id, nom: c.nom || 'Nouveau', fichier: '', categorie: c.categorie || 'diagnostic', custom: true });
                if (gardesT.pers[c.id]) persObj[c.id] = gardesT.pers[c.id];
                if (Object.prototype.hasOwnProperty.call(gardesT.phrases, c.id)) retroObj[c.id] = gardesT.phrases[c.id];
            });
            db.setSync('tamponsPersonnalises', customs.length > 0 ? customs : null);
            sauvegarderPersonnalisationObservations(persObj);
            sauvegarderRetroactionsObservations(retroObj);

            // 3. Restaurer les symboles Unicode
            // Built-in : stocker les personnalisations
            symBuiltinImport.forEach(function(s) {
                if (!persObj[s.id]) persObj[s.id] = {};
                persObj[s.id].nom = s.nom;
                persObj[s.id].couleur = s.couleur;
                persObj[s.id].icone = s.icone;
                if (s.retroaction) retroObj[s.id] = s.retroaction;
            });
            // Perso
            sauvegarderSymbolesPerso(symPersoImport);

            // Re-sauvegarder avec les symboles
            sauvegarderPersonnalisationObservations(persObj);
            sauvegarderRetroactionsObservations(retroObj);

            // 4. Nettoyer les masques
            db.setSync('categoriesMasquees', null);
            db.setSync('elementsMasques', null);   // lot T : les tampons à soi sortis de la palette portent leur marque `retire`
            _retenirTamponsRetires(photoAvant, avantT.masques);

            // 5. Appliquer et rafraichir
            appliquerPersonnalisations();
            rafraichirPalettesApresPersonnalisation();

            // Rouvrir la modale si elle etait ouverte
            var modalObs = document.getElementById('modal-retro-observations');
            if (modalObs) {
                modalObs.remove();
                ouvrirEditionRetroObservations();
            }

            notifications.succes(tamponsImport.length + ' tampon(s) import\u00e9(s)');
            if (window.annoncerEcritureUsager) window.annoncerEcritureUsager('tamponsPersonnalises');   // lot F : geste hors témoin (importer un fichier de tampons)
        } catch (err) {
            console.error('[Tampons] Erreur confirmerImport:', err);
            alert('Erreur lors de l\u2019import.\n' + err.message);
        }
    }

    function ouvrirEditionRetroErreursFr() {
        const existant = document.getElementById('modal-retro-erreurs-fr');
        if (existant) existant.remove();

        // Copie gouvernée par sa grille : l'écran n'édite pas, il dit où aller.
        if (_copieGouvernee()) {
            const garde = document.createElement('div');
            garde.id = 'modal-retro-erreurs-fr';
            garde.className = 'modal-overlay actif';
            garde.innerHTML = '<div class="modal-contenu travaux-retro-modal">'
                + '<h2 style="margin-top:0">Rétroactions — Codes d\'annotation</h2>'
                + '<p class="travaux-errfr-source">' + echapperHtml(_phraseSourceCodes()) + '</p>'
                + '<div class="travaux-retro-actions"><button class="btn btn-principal" data-action="travauxOutils.fermerModalRetroErreursFr">Fermer</button></div>'
                + '</div>';
            document.body.appendChild(garde);
            return;
        }

        const retroActuelles = obtenirRetroactionsErreursFr();
        const codesOrdonnes = obtenirCodesOrdonnes();
        const overlay = document.createElement('div');
        overlay.id = 'modal-retro-erreurs-fr';
        overlay.className = 'modal-overlay actif';

        let html = '<div class="modal-contenu travaux-retro-modal">';
        // Codes par grille (3 sept. 2026) — mots approuvés par Grégoire : le titre ne
        // dit plus la discipline ; la phrase dit à quoi servent ces dix codes (le
        // repli) depuis qu'une grille peut porter les siens.
        html += '<h2 style="margin-top:0">Rétroactions — Codes d\'annotation</h2>';
        html += '<p style="color:var(--texte-secondaire);font-size:var(--taille-controle);margin-bottom:16px;">Ces dix codes servent à toute production dont la grille ne porte pas ses propres codes (une grille active les siens dans Conception, sous son critère algorithmique). Ces textes apparaîtront dans la rétroaction générée pour l\'étudiant·e lorsque le code correspondant est posé. Clique sur la pastille pour changer sa couleur. Glissez \u2630 pour réordonner.</p>';

        const modeSynthese = obtenirModeSyntheseErrFr();
        html += '<div class="travaux-errfr-reglage">';
        html += '<span class="travaux-errfr-reglage-label">Synth\u00e8se PDF\u00a0:</span>';
        html += '<label><input type="radio" name="errfr-synthese" value="principale"' + (modeSynthese === 'principale' ? ' checked' : '') + ' data-on-change="travauxOutils.changerModeSyntheseErrFr" data-param="principale"> Erreur principale</label>';
        html += '<label><input type="radio" name="errfr-synthese" value="toutes"' + (modeSynthese === 'toutes' ? ' checked' : '') + ' data-on-change="travauxOutils.changerModeSyntheseErrFr" data-param="toutes"> Toutes les erreurs</label>';
        html += '</div>';

        html += '<div id="travaux-retro-errfr-liste">';
        codesOrdonnes.forEach((c, idx) => {
            const texte = retroActuelles[c.id] || '';
            const menuErrHTML = BibliothequeUI.renderMenuActions([
                { label: 'R\u00e9initialiser au d\u00e9faut', action: 'travauxOutils.reinitialiserCodeErrFr', param: c.id, classe: 'btn-secondaire', title: 'Restaurer le nom et la couleur d\u2019origine' }
            ], 'errfr-' + c.id);
            html += '<div class="travaux-retro-row travaux-retro-draggable" data-err-id="' + echapperHtml(c.id) + '" draggable="true">';
            html += '<div class="travaux-retro-row-haut">';
            html += '<span class="travaux-retro-drag-handle" title="Glisser pour r\u00e9ordonner">\u2630</span>';
            html += renderPickerCouleur(c.couleur, {
                dataAttrs: { 'color-id': c.id },
                summaryClass: 'travaux-retro-numero',
                summaryContent: String(idx + 1),
                dataPastilleId: c.id
            });
            html += '<input type="text" class="travaux-retro-nom-input" data-nom-id="' + echapperHtml(c.id) + '" value="' + echapperHtml(c.nom) + '">';
            html += menuErrHTML;
            html += '</div>';
            html += '<textarea class="travaux-retro-textarea" data-retro-id="' + echapperHtml(c.id) + '" rows="3">' + echapperHtml(texte) + '</textarea>';
            html += '</div>';
        });
        html += '</div>';

        html += '<div class="travaux-retro-actions">';
        html += '<button class="btn btn-annuler" data-action="travauxOutils.reinitialiserRetroErreursFr">R\u00e9initialiser</button>';
        html += '<button class="btn btn-secondaire" data-action="travauxOutils.fermerModalRetroErreursFr">Annuler</button>';
        html += '<button class="btn btn-principal" data-action="travauxOutils.enregistrerRetroErreursFr">Enregistrer</button>';
        html += '</div>';
        html += '</div>';

        overlay.innerHTML = html;
        overlay.addEventListener('click', function(e) {
            if (e.target === overlay) overlay.remove();
        });
        document.body.appendChild(overlay);

        // Wiring: drag-and-drop pour réordonner
        configurerDragRetroErrFr(overlay.querySelector('#travaux-retro-errfr-liste'));
    }

    function configurerDragRetroErrFr(conteneur) {
        if (!conteneur) return;
        let draggedRow = null;

        conteneur.addEventListener('dragstart', function(e) {
            const row = e.target.closest('.travaux-retro-draggable');
            if (!row) return;
            draggedRow = row;
            row.classList.add('travaux-retro-dragging');
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', '');
        });

        conteneur.addEventListener('dragend', function() {
            if (draggedRow) draggedRow.classList.remove('travaux-retro-dragging');
            draggedRow = null;
            conteneur.querySelectorAll('.travaux-retro-drag-over').forEach(el => el.classList.remove('travaux-retro-drag-over'));
        });

        conteneur.addEventListener('dragover', function(e) {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            const cible = e.target.closest('.travaux-retro-draggable');
            if (!cible || cible === draggedRow) return;
            conteneur.querySelectorAll('.travaux-retro-drag-over').forEach(el => el.classList.remove('travaux-retro-drag-over'));
            cible.classList.add('travaux-retro-drag-over');
        });

        conteneur.addEventListener('dragleave', function(e) {
            const cible = e.target.closest('.travaux-retro-draggable');
            if (cible) cible.classList.remove('travaux-retro-drag-over');
        });

        conteneur.addEventListener('drop', function(e) {
            e.preventDefault();
            const cible = e.target.closest('.travaux-retro-draggable');
            if (!cible || !draggedRow || cible === draggedRow) return;
            cible.classList.remove('travaux-retro-drag-over');
            // Inserer avant ou après selon la position relative
            const rows = Array.from(conteneur.querySelectorAll('.travaux-retro-draggable'));
            const idxDrag = rows.indexOf(draggedRow);
            const idxCible = rows.indexOf(cible);
            if (idxDrag < idxCible) {
                conteneur.insertBefore(draggedRow, cible.nextSibling);
            } else {
                conteneur.insertBefore(draggedRow, cible);
            }
            // Renuméroter
            renumeroterRetroErrFr(conteneur);
        });
    }

    function renumeroterRetroErrFr(conteneur) {
        const rows = conteneur.querySelectorAll('.travaux-retro-draggable');
        rows.forEach((row, idx) => {
            const pastille = row.querySelector('.travaux-retro-numero');
            if (pastille) pastille.textContent = idx + 1;
        });
    }

    function enregistrerRetroErreursFr() {
        const modal = document.getElementById('modal-retro-erreurs-fr');
        if (!modal) return;
        // Textes de rétroaction
        const retroObj = {};
        modal.querySelectorAll('textarea[data-retro-id]').forEach(ta => {
            retroObj[ta.dataset.retroId] = ta.value;
        });
        sauvegarderRetroactionsErreursFr(retroObj);
        // Personnalisations (noms + couleurs)
        const persObj = obtenirPersonnalisationErreursFr();
        modal.querySelectorAll('input[data-nom-id]').forEach(inp => {
            const id = inp.dataset.nomId;
            if (!persObj[id]) persObj[id] = {};
            persObj[id].nom = inp.value;
        });
        modal.querySelectorAll('input[data-color-id]').forEach(inp => {
            const id = inp.dataset.colorId;
            if (!persObj[id]) persObj[id] = {};
            persObj[id].couleur = inp.value;
        });
        sauvegarderPersonnalisationErreursFr(persObj);
        // Ordre personnalisé
        const liste = modal.querySelector('#travaux-retro-errfr-liste');
        if (liste) {
            const ordre = Array.from(liste.querySelectorAll('.travaux-retro-draggable'))
                .map(row => row.dataset.errId);
            sauvegarderOrdreErreursFr(ordre);
        }
        appliquerPersonnalisations();
        rafraichirPalettesApresPersonnalisation();
        modal.remove();
        notifications.succes('Codes d\u2019erreurs et r\u00e9troactions enregistr\u00e9s');
        if (window.annoncerEcritureUsager) window.annoncerEcritureUsager('retroactionsErreursFr');   // lot F : geste hors témoin (enregistrer les codes d'erreurs)
    }

    function reinitialiserRetroErreursFr() {
        if (!confirm('R\u00e9initialiser tous les codes d\u2019erreurs et r\u00e9troactions ?\n\nCette action est irr\u00e9versible.')) return;
        db.setSync('retroactionsErreursFr', null);
        db.setSync('personnalisationErreursFr', null);
        db.setSync('ordreErreursFr', null);
        if (window.annoncerEcritureUsager) window.annoncerEcritureUsager('retroactionsErreursFr');   // lot F : geste hors témoin (réinitialiser les codes d'erreurs)
        appliquerPersonnalisations();
        // Rouvrir le modal pour refleter l'ordre et les valeurs par defaut
        ouvrirEditionRetroErreursFr();
    }

    /**
     * Phase C #267 \u2014 R\u00e9initialise un seul code d'erreur (nom + couleur) \u00e0
     * sa valeur par d\u00e9faut, dans la modale ouverte. La r\u00e9troaction et le
     * raccourci sont conserv\u00e9s. Persistance au prochain \u00ab Enregistrer \u00bb.
     */
    function reinitialiserCodeErrFr(id) {
        var modal = document.getElementById('modal-retro-erreurs-fr');
        if (!modal) return;
        var nomDef = _defautsNomsErrFr[id];
        var coulDef = _defautsCouleursErrFr[id];
        var nomInput = modal.querySelector('input[data-nom-id="' + id + '"]');
        if (nomInput && nomDef !== undefined) nomInput.value = nomDef;
        var colorInput = modal.querySelector('input[data-color-id="' + id + '"]');
        if (colorInput && coulDef) colorInput.value = coulDef;
        var pastille = modal.querySelector('span[data-pastille-id="' + id + '"]');
        if (pastille && coulDef) pastille.style.background = coulDef;
    }

    /* ===============================
       RAFRAICHIR PALETTES APRES PERSONNALISATION
       =============================== */

    /**
     * Ferme et rouvre les palettes visibles pour refléter les personnalisations.
     * Détecte si les palettes sont ancrées (colonne droite) ou flottantes.
     */
    /**
     * Le contenu de la palette Annotation, régénéré sur place (badges de raccourcis, changement de version) : l'en-tête,
     * son glisser et sa géométrie restent. Le verrou renaît caché, Annuler et Rétablir éteints : on les remet à l'état.
     */
    function _regenererContenuAnnotation() {
        const paletteAnnot = document.getElementById('travaux-palette-flottante');
        const contenu = paletteAnnot ? paletteAnnot.querySelector('.palette-flottante-contenu') : null;
        // Barre attachée : pas de palette, les badges de raccourcis sont dans la barre.
        if (!contenu) { if (document.getElementById(ID_BARRE_ANNOTER)) monterBarreAnnotation(); return; }
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = genererHTMLPalette();
        const nouveauContenu = tempDiv.querySelector('.palette-flottante-contenu');
        if (nouveauContenu) contenu.innerHTML = nouveauContenu.innerHTML;
        if (typeof window.mettreAJourVerrouAnnotation === 'function') window.mettreAJourVerrouAnnotation();
        if (window.travauxAnnotation && typeof window.travauxAnnotation.mettreAJourBoutonsHistorique === 'function') {
            window.travauxAnnotation.mettreAJourBoutonsHistorique();
        }
    }

    function rafraichirPalettesApresPersonnalisation() {
        // Palette Annotation — rafraîchir les boutons outils et formes (badges raccourcis)
        _regenererContenuAnnotation();

        // Palettes ancrées dans la colonne droite — re-rendre le contenu in-place
        const ancreErrFr = document.getElementById('annot-errfr-contenu');
        if (ancreErrFr) {
            ancreErrFr.innerHTML = genererContenuErreursFr();
        }
        const ancreTampons = document.getElementById('annot-tampons-contenu');
        if (ancreTampons) {
            ancreTampons.innerHTML = genererContenuTampons();
        }

        // Fallback flottant (vue côte-à-côte)
        if (!ancreErrFr && document.getElementById('travaux-palette-erreurs-fr')) {
            fermerPaletteErreursFrancais();
            togglePaletteErreursFrancais();
        }
        if (!ancreTampons && document.getElementById('travaux-palette-tampons')) {
            fermerPaletteAutocollants();
            togglePaletteAutocollants();
        }
    }

    /* ===============================
       FLECHE POINTES (4 modes)
       =============================== */

    function getFlechePointes() { return flechePointes; }

    function setFlechePointes(val) {
        if (POINTES_CONNUES.indexOf(val) === -1) val = 'fin';
        flechePointes = val;
        _garderDernierTrait();
        window.dispatchEvent(new CustomEvent('travaux-fleche-pointes-change', { detail: { pointes: flechePointes } }));
    }

    /* ===============================
       EXPORTS GLOBAUX
       =============================== */

    /**
     * Active/desactive le masquage du bouton Codes d'erreurs
     * @param {boolean} val - true pour masquer
     */
    function setMasquerErreursFrancais(val) {
        masquerErreursFrancais = !!val;
    }

    function changerModeSyntheseErrFr(mode) {
        db.setSync('errfrModeSynthese', mode);
        if (window.annoncerEcritureUsager) window.annoncerEcritureUsager('errfrModeSynthese');   // lot F : geste hors témoin (mode de synthèse des erreurs)
    }

    function obtenirModeSyntheseErrFr() {
        return db.getSync('errfrModeSynthese', 'principale');
    }

    /* ===============================
       WRAPPERS DELEGATION (Phase 5)
       =============================== */

    /** Handler slider épaisseur (oninput) */
    function setEpaisseurActiveFromSlider(el) {
        setEpaisseurActive(parseInt(el.value));
    }

    /** Ouvrir file picker import tampons */
    function ouvrirFilePickerImportTampons() {
        var input = document.getElementById('fichier-import-tampons');
        if (input) input.click();
    }

    /** Fermer modal retro observations */
    function fermerModalRetroObservations() {
        var modal = document.getElementById('modal-retro-observations');
        if (modal) modal.remove();
    }

    /** Fermer modal retro erreurs français */
    function fermerModalRetroErreursFr() {
        var modal = document.getElementById('modal-retro-erreurs-fr');
        if (modal) modal.remove();
    }

    /** Fermer modal import tampons */
    function fermerModalImportTampons() {
        // Cibler le wrapper d'import par sa classe dédiée (pas `.modal-js-overlay`,
        // qui matche aussi la bibliothèque ouverte en arrière-plan dont le parent
        // est `<body>` → `.remove()` effacerait toute l'application).
        var wrapper = document.querySelector('.modal-import-tampons');
        if (wrapper) wrapper.remove();
        delete window._tamponsImportEnAttente;
    }

    /** Confirmer import tampons + fermer */
    function confirmerEtFermerImportTampons() {
        confirmerImportTampons(window._tamponsImportEnAttente);
        fermerModalImportTampons();
    }

    // #287 — Auto-fermeture des autres pickers couleur quand un nouveau
    // s'ouvre. Évite plusieurs popovers superposés à l'écran.
    document.addEventListener('toggle', function(e) {
        if (!e.target.matches || !e.target.matches('details.travaux-retro-couleur-picker')) return;
        if (!e.target.open) return;
        document.querySelectorAll('details.travaux-retro-couleur-picker[open]').forEach(function(d) {
            if (d !== e.target) d.open = false;
        });
    }, true);
    // Coup d'œil de Grégoire (3 sept. 2026) : « il n'est pas possible de fermer la
    // palette de couleurs quand je clique à côté ». Un <details> natif ne se
    // referme que par son résumé. ⮕ Tout pointeur posé HORS d'un sélecteur ouvert
    // le referme — souris et doigt, avant tout clic — pour tous les sélecteurs
    // (palette, échelles, sous-critères) : une définition, pas une par écran.
    document.addEventListener('pointerdown', function(e) {
        var ouverts = document.querySelectorAll('details.travaux-retro-couleur-picker[open]');
        if (!ouverts.length) return;
        var cible = e.target;
        ouverts.forEach(function(d) {
            if (!(cible instanceof Node) || !d.contains(cible)) d.open = false;
        });
    }, true);

    window.travauxOutils = {
        // Constantes
        COULEURS: COULEURS,
        OUTILS: OUTILS,
        AUTOCOLLANTS: AUTOCOLLANTS,
        // Getters
        getOutilActif: getOutilActif,
        traitPourFormeFermee: traitPourFormeFermee,
        estFormeFermee: estFormeFermee,
        getCouleurActive: getCouleurActive,
        getEpaisseurActive: getEpaisseurActive,
        getTailleTexte: getTailleTexte,
        getImageAutocollant: getImageAutocollant,
        getAutocollant: getAutocollant,
        getPromesseAutocollant: getPromesseAutocollant,
        attendreChargementAutocollants: attendreChargementAutocollants,
        getAutocollantActif: getAutocollantActif,
        // Setters
        setOutilActif: setOutilActif,
        setCouleurActive: setCouleurActive,
        setEpaisseurActive: setEpaisseurActive,
        setTailleTexte: setTailleTexte,
        setAutocollantActif: setAutocollantActif,
        basculerCategorieTampons: basculerCategorieTampons,
        activerTamponJeton: activerTamponJeton,
        // Pression
        courbeDePresson: courbeDePresson,
        calculerEpaisseurPression: calculerEpaisseurPression,
        traitEstLisse: traitEstLisse,
        calculerTraceLisse: calculerTraceLisse,
        dessinerTraitLisse: dessinerTraitLisse,
        // Mots au Stylo
        boiteDesPoints: boiteDesPoints,
        unirBoites: unirBoites,
        traitRejointLeMot: traitRejointLeMot,
        // Resolution
        calculerEpaisseurReelle: calculerEpaisseurReelle,
        getEpaisseurReellePixels: getEpaisseurReellePixels,
        RESOLUTION_REFERENCE: RESOLUTION_REFERENCE,
        // UI
        genererHTMLPalette: genererHTMLPalette,
        genererHTMLBandePalettes: genererHTMLBandePalettes,
        oublierGrilleCourante: oublierGrilleCourante,
        // La deuxième barre d'Annoter (1.276, lot A)
        monterOutilsAnnotation: monterOutilsAnnotation,
        estBarreAnnotationDetachee: estBarreAnnotationDetachee,
        detacherBarreAnnotation: detacherBarreAnnotation,
        rattacherBarreAnnotation: rattacherBarreAnnotation,
        toucherFamilleBarre: toucherFamilleBarre,
        basculerMenuBarre: basculerMenuBarre,
        fermerMenusBarre: fermerMenusBarre,
        mesurerPlaceLibreBarre: mesurerPlaceLibreBarre,
        rafraichirPalette: rafraichirPalette,
        togglePaletteAutocollants: togglePaletteAutocollants,
        fermerPaletteAutocollants: fermerPaletteAutocollants,
        togglePaletteTamponsReplie: togglePaletteTamponsReplie,
        togglePaletteErreursFrancais: togglePaletteErreursFrancais,
        fermerPaletteErreursFrancais: fermerPaletteErreursFrancais,
        togglePaletteErrFrReplie: togglePaletteErrFrReplie,
        // Palette flottante
        configurerDragPalette: configurerDragPalette,
        restaurerPositionPalette: restaurerPositionPalette,
        sauvegarderPositionPalette: sauvegarderPositionPalette,
        cleGeometrie: cleGeometrie,
        estPaletteCompacte: estPaletteCompacte,
        definirVersionPalette: definirVersionPalette,
        focusPalette: focusPalette,
        togglePaletteReplie: togglePaletteReplie,
        htmlBoutonVersion: htmlBoutonVersion,
        appliquerVersionPalette: appliquerVersionPalette,
        basculerVersionPalette: basculerVersionPalette,
        poserEvaluationContreRetroaction: poserEvaluationContreRetroaction,
        afficherRaccourcis: afficherRaccourcis,
        toucherGommeBarre: toucherGommeBarre,
        toucherStyloBarre: toucherStyloBarre,
        offrirPointeur: offrirPointeur,
        distanceEntreSegments: distanceEntreSegments,
        estTraitDeStylo: estTraitDeStylo,
        traitToucheParLaGomme: traitToucheParLaGomme,
        // Raccourcis clavier annotation
        obtenirRaccourcisAnnotation: obtenirRaccourcisAnnotation,
        definirRaccourci: definirRaccourci,
        obtenirItemParTouche: obtenirItemParTouche,
        obtenirRaccourciPourItem: obtenirRaccourciPourItem,
        activerItemParId: activerItemParId,
        invaliderCacheRaccourcis: invaliderCacheRaccourcis,
        // Contenu réutilisable (colonne droite + flottant)
        genererContenuErreursFr: genererContenuErreursFr,
        genererContenuTampons: genererContenuTampons,
        rafraichirPalettesApresPersonnalisation: rafraichirPalettesApresPersonnalisation,
        // Compteurs erreurs
        compterErreursFrancais: compterErreursFrancais,
        mettreAJourCompteursErreurs: mettreAJourCompteursErreurs,
        compterCodesAnnotation: compterCodesAnnotation,   // #1142 — la mesure du stock
        sommePondereeErreurs: sommePondereeErreurs,   // 21 oct. 2026 — exposée pour les bancs
        totalCodesEnMots: _totalCodesEnMots,          // étape 2a (22 oct.) — exposée pour les bancs
        // Retroactions personnalisées
        obtenirRetroactionsObservations: obtenirRetroactionsObservations,
        obtenirRetroactionsErreursFr: obtenirRetroactionsErreursFr,
        // Lot 2 — la grille de la copie ouverte (null = repli), lue par le dessin et le PDF.
        grilleCourante: function() { return _grilleCourante; },
        ouvrirEditionRetroObservations: ouvrirEditionRetroObservations,
        ouvrirEditionRetroErreursFr: ouvrirEditionRetroErreursFr,
        enregistrerRetroObservations: enregistrerRetroObservations,
        enregistrerRetroErreursFr: enregistrerRetroErreursFr,
        reinitialiserRetroObservations: reinitialiserRetroObservations,
        reinitialiserCodeErrFr: reinitialiserCodeErrFr,
        ajouterTamponRetroObs: ajouterTamponRetroObs,
        supprimerTamponRetroObs: supprimerTamponRetroObs,
        retirerTamponASoiDeLaPalette: retirerTamponASoiDeLaPalette,   // 19 déc. : le retrait d'un tampon à soi depuis la bibliothèque
        ajouterSymboleRetroObs: ajouterSymboleRetroObs,
        supprimerSymboleRetroObs: supprimerSymboleRetroObs,
        ajouterCategorieRetroObs: ajouterCategorieRetroObs,
        supprimerCategorieRetroObs: supprimerCategorieRetroObs,
        exporterTampons: exporterTampons,
        importerTampons: importerTampons,
        confirmerImportTampons: confirmerImportTampons,
        reinitialiserRetroErreursFr: reinitialiserRetroErreursFr,
        // Personnalisations (noms, icônes, couleurs)
        appliquerPersonnalisations: appliquerPersonnalisations,
        obtenirCouleurCategorieAutocollant: obtenirCouleurCategorieAutocollant,
        tamponGardeSesCouleurs: tamponGardeSesCouleurs,   // #1244
        teinteDuTampon: teinteDuTampon,   // #1244
        emojiEnImage: emojiEnImage,   // #1244
        // Epaisseur increments
        incrementerEpaisseur: incrementerEpaisseur,
        decrementerEpaisseur: decrementerEpaisseur,
        // Fleche pointes (4 modes)
        getFlechePointes: getFlechePointes,
        setFlechePointes: setFlechePointes,
        // Contexte Modelisation
        setMasquerErreursFrancais: setMasquerErreursFrancais,
        // Catégories tampons (noms, ordre)
        obtenirNomsCategories: obtenirNomsCategories,
        obtenirCouleursCategories: obtenirCouleursCategories,
        obtenirOrdreCategories: obtenirOrdreCategories,
        // #760 — ce que l'élève lit des tampons d'une copie (seul lecteur)
        observationsDesTampons: observationsDesTampons,
        figerTamponsDeLaCopie: figerTamponsDeLaCopie,   // lot T (1.279) : le figé d'une copie à son export
        // Ordre personnalisé des erreurs FR
        // Mode synthèse erreurs FR (principale / toutes)
        changerModeSyntheseErrFr: changerModeSyntheseErrFr,
        obtenirModeSyntheseErrFr: obtenirModeSyntheseErrFr,
        // Bibliothèque de tampons — accès aux données
        obtenirAutocollants: function() { return AUTOCOLLANTS; },
        rechargerTamponsPersonnalises: rechargerTamponsPersonnalises,
        obtenirImageAutocollant: function(id) { return imagesAutocollants[id] || null; },
        imageVersBase64: imageVersBase64,
        // Tampons d'observation, lot 1 : ce que la bibliothèque de tampons lit et écrit (tampons-bibliotheque.js).
        critereDuTampon: critereDuTampon,
        // Lot 2 : ce que l'écran « Observer » offre, et l'image d'un tampon pour une trace déjà inscrite.
        tamponsDObservation: tamponsDObservation,
        tamponDObservation: tamponDObservation,   // lot 3 : un tampon posé sur une production, lu au présent
        imageDuTampon: imageDuTampon,
        declarerCritereTampon: declarerCritereTampon,
        // Lot A de la 1.275, « Traces d'apprentissage » : un tampon posé qui compte (retiré compris), les catégories suivies.
        tamponSuivi: tamponSuivi,
        obtenirTamponsRetires: obtenirTamponsRetires,
        // Lot 2 de la 1.280 : le dessin d'un tampon venu de la bibliothèque (#1166), et le stock d'avant la 1.279.
        declarerDessinTampon: declarerDessinTampon,
        tamponsARetrouver: tamponsARetrouver,
        copiesExporteesAFiger: copiesExporteesAFiger,
        reprendreStockDesTampons: reprendreStockDesTampons,
        CATEGORIE_RETROUVES: CATEGORIE_RETROUVES,
        NOM_CATEGORIE_RETROUVES: NOM_CATEGORIE_RETROUVES,
        nomsCategoriesObservation: nomsCategoriesObservation,
        // Wrappers delegation (Phase 5)
        setEpaisseurActiveFromSlider: setEpaisseurActiveFromSlider,
        ouvrirFilePickerImportTampons: ouvrirFilePickerImportTampons,
        fermerModalRetroObservations: fermerModalRetroObservations,
        fermerModalRetroErreursFr: fermerModalRetroErreursFr,
        fermerModalImportTampons: fermerModalImportTampons,
        confirmerEtFermerImportTampons: confirmerEtFermerImportTampons,
        // #287 — Picker couleur custom (réutilisable hors travaux-outils)
        renderPickerCouleur: renderPickerCouleur,
        choisirCouleurPalette: choisirCouleurPalette
    };

    // #1216 — `appliquerPersonnalisations` tourne au chargement du module, souvent avant que la base soit
    // lue. Une `personnalisationObservations` lourde (images en base64, plus de 25 Ki) ne vit que dans
    // IndexedDB : les noms revenaient au défaut et les images manquaient, et « Enregistrer » écrivait
    // ensuite ces noms par défaut en base. Rejoué à chaque `db-ready` : un import le réémet.
    window.auDbPret(function() {
        // Lot 2 de la 1.280 : le stock d'avant la 1.279, repris une fois (« Retrouvés », copies exportées figées).
        try { reprendreStockDesTampons(); } catch (e) { console.error('[Travaux-Outils] Erreur reprendreStockDesTampons:', e); }
        try { rechargerTamponsPersonnalises(); } catch (e) { console.error('[Travaux-Outils] Erreur rechargerTamponsPersonnalises:', e); }
    }, { once: false });

})();
