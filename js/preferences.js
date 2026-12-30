/**
 * preferences.js — API centralisée pour les préférences utilisateur
 *
 * Source de vérité unique pour les préférences globales de l'application.
 * Regroupe ce qui était dispersé dans deux emplacements :
 *   - 3 champs de modalitesEvaluation (RàI, SOLO, grille) — « découpler P/N » et
 *     « fenêtre patterns » en faisaient partie jusqu'au #823 (10 sept. 2026) :
 *     retirés, personne ne les lisait (la fenêtre vit dans seuilsInterpretation)
 *   - tout preferencesAffichage (patterns on/off, snapshots, graphiques, chrono, animations,
 *     visite guidée, aide contextuelle, mode clair, tooltips, mode expert, etc.)
 *
 * IMPORTANT : deux objets historiques NE SONT PAS absorbés.
 *
 * 1. `modalitesEvaluation` contient aussi la configuration de la pratique de
 *    notation active (pratique, specifications, parObjectifs, categories, etc.).
 *    Ces champs restent dans modalitesEvaluation — ce ne sont pas des
 *    préférences utilisateur. (La durée de période, ex-champ legacy, vit dans
 *    la clé `dureePeriode` du domaine horaire depuis le Lot 0 #328.)
 *
 * 2. `seuilsInterpretation` contient une structure mixte : quelques seuils
 *    ajustables par l'utilisateur (fragile, acceptable, bon, progression,
 *    risque, défi, et la fenêtre d'analyse `nombreProductionsAnalyse` depuis
 *    #823), mais aussi une hiérarchie de constantes (idme.*, risque.*,
 *    interpretation.*) lues en bloc par plusieurs modules via
 *    chargerSeuilsInterpretation(). Le refondre proprement demande
 *    un chantier dédié — laissé pour plus tard.
 *
 * API publique :
 *   obtenirPreference(cle)              → valeur (ou défaut si non définie)
 *   definirPreference(cle, valeur)      → écrit + notifie les abonnés
 *   abonnerPreference(cle, callback)    → callback(nouvelleValeur) sur changement
 *   desabonnerPreference(cle, callback) → retire l'abonnement
 *   obtenirToutesPreferences()          → copie de l'objet complet
 *   migrerPreferencesV3()               → migration one-shot depuis les 3 anciens objets
 *
 * Le stockage est un détail d'implémentation : une seule clé IDB/localStorage
 * `preferencesUtilisateur`. Les modules consomment l'API, jamais le stockage.
 */

(function() {
    'use strict';

    // =========================================================================
    // CONSTANTES
    // =========================================================================

    const CLE_STOCKAGE = 'preferencesUtilisateur';
    const CLE_FLAG_MIGRATION = 'migrationPrefs_v3_done';

    /**
     * Valeurs par défaut pour chaque préférence.
     * Utilisées si la clé n'existe pas dans le stockage.
     */
    const DEFAUTS = {
        // --- Observation ---
        // #1118 (1.288, lot A ; décision de Grégoire du 19 oct. 2026) : SOLO et RàI sont ÉTEINTS au départ, dans une
        // nouvelle installation seulement. Qui avait déjà un trimestre garde ce qu'il voyait : `migrerDefautsEteints1118`
        // écrit `true` chez lui, une fois, pour chaque clé absente. Dans la démo, une clé absente se lit allumée
        // (`obtenirPreference`), sans rien écrire.
        afficherDescriptionsSOLO: false,
        // `activerActionsRLO` (« Observation des actions ») : retirée au lot A de la 1.275 (14 déc. 2026) avec le profil
        // « Gestes cognitifs ». Une valeur déjà rangée chez quelqu'un reste en place, sans lecteur.

        // --- Dépistage (RàI) ---
        activerRai: false,   // #1118 : voir `afficherDescriptionsSOLO`
        grilleReferenceDepistage: '',
        // #1118 : « Ne plus proposer », une préférence par invitation (Suivi du groupe pour RàI, profil ›
        // Accompagnement pour SOLO). Écrites au toucher du lien seulement, par `nePlusProposerOutil`.
        invitationRaiMasquee: false,
        invitationSoloMasquee: false,

        // --- Affichage ---
        depistageAcp: true,
        afficherGraphiques: true,
        // #1423 (30 déc. 2026) : la moyenne du groupe au profil, éteinte au départ, dans la démo aussi. Absente, elle vaut le défaut.
        afficherMoyenneDuGroupe: false,
        afficherSeuilsVisuels: true,
        // L'axe des barres A et C de l'Aperçu (30 oct. 2026) : 'proportionnel' ou 'deuxSegments'.
        // Préférence neuve : absente, elle vaut le défaut ; écrite seulement au geste (`sauvegarderAxeBarresV2`).
        axeBarresApercu: 'proportionnel',
        // La réponse du groupe (30 oct. 2026) : éteinte au départ. Absente, elle vaut le défaut ; écrite seulement au geste.
        afficherReponseDuGroupe: false,
        afficherDeveloppementHabiletes: true,
        afficherContexteGraphiques: true,
        // #1149, lot 3a (24 oct. 2026) : les chaînes d'étapes en tête des outils (Trimestre, Grilles…).
        // Préférence neuve : absente, elle vaut true ; rien à migrer.
        afficherChainesEtapes: true,
        animationPoints: true,
        // Luciole (8 déc. 2026) : les traits de lucioles de l'en-tête.
        // Les valeurs sont les choix de Grégoire ; Réglages › Préférences › Expérience visuelle les règle.
        // Lu et écrit par main.js seul (objet complet, complété par ces défauts à la lecture).
        luciolesEntete: { actives: true, traversee: true, irregulier: true, profondeur: true, trainee: false, nombre: 3, vitesse: 60,
            allumage: 1.2, extinction: 2, longueur: 100, irregularite: 15, effetProfondeur: 60, intensite: 30, effacement: 4, pointe: true },
        chronoEvaluation: false,
        // La version des palettes qui en ont deux (consigne du 2 nov. 2026, § 1 ; lues par `travauxOutils.estPaletteCompacte`).
        // Codes : 'compacte' ou 'etendue' ; 'v' et 'h', écrites par ↕ et ↔ avant le lot, se lisent comme l'étendue.
        dispositionPaletteCodes: 'etendue',
        paletteEvaluationCompacte: false,
        paletteAnnotationCompacte: false,
        paletteTamponsCompacte: false,
        // La deuxième barre d'Annoter (1.276, lot A) : attachée par défaut ; `true` la détache en palette flottante.
        // Écrite par « Détacher » et « Rattacher à la barre », lue par `travauxOutils.estBarreAnnotationDetachee`.
        barreAnnotationDetachee: false,
        // Le dernier trait d'Annoter (1.278) : { formes, lignes, pointes, couleur, epaisseurs } ; `null` tant que rien n'a
        // été choisi. Écrit et relu par `travaux-outils.js` seul (`_garderDernierTrait`, `_relireDernierTrait`).
        traitAnnotation: null,
        // 1.276, lot B : la Rétroaction a deux versions ; le côté où « Optimiser l'espace » range les palettes
        // ('droite' par défaut, 'gauche' ; carte « Outils de saisie », lue par `travauxDisposition`).
        paletteRetroactionCompacte: false,
        cotePalettes: 'droite',
        // #1229 (4 nov. 2026) : l'axe de la copie de référence, 'pile' (l'une sous l'autre, défaut) ou 'cote' (côte à côte).
        // Écrite et lue par `travaux-reference.js` seul, au geste de la bascule.
        axeCopieReference: 'pile',
        // #321 — « note différée » (couche 1 PRÉN) : masque les notes PAR TRAVAIL
        // pour que la rétroaction passe d'abord. N'altère aucun calcul ni la note
        // finale de session. Défaut false = notes visibles (comportement actuel).
        noteDifferee: false,
        sisDefaut: 'lea',
        modeExpert: false,
        modeClair: true,
        accompagnementActif: true,
        banniereAccueilRepliee: false,
        // L'entrée dans la démo est réglée. Jusqu'au 30 nov. 2026 : la fenêtre « Données démo » a été vue (Lot 3,
        // 7 nov.). Depuis le 1er déc. 2026 (Grégoire, 13 h 04) : un des deux boutons de la bulle « Tu es dans la démo »
        // a été touché ; tant qu'elle vaut false, la bulle revient à chaque entrée par « Explorer ». Écrit par
        // accueil.js (`choisir`), au toucher seulement ; qui la porte déjà ne revoit pas la bulle.
        aideDemoVue: false,
        // #485 (21 août 2026) — Grille imprimable des présences : colonnes à
        // inclure et portée (groupe actif ou tous les groupes-cours). Lu et
        // écrit uniquement par presences-rapport.js, cloné à la lecture.
        rapportPresencesOptions: {
            da: false,
            sousGroupe: false,
            programme: true,
            nomProgramme: false,
            sa: true,
            portee: 'actif',
            notation: 'crochet'
        },

        // (`planifReserveDisposition`, la réserve « Non planifié » à gauche de
        // la grille, est retirée le 8 oct. 2026 — lot 2 du chantier de la
        // carte. Une valeur déjà enregistrée reste dans le stockage : plus rien
        // ne la lit, et `definirPreference` réécrit le stockage ENTIER, ce qui
        // la conserve.)

        // Affichage des deux palettes flottantes du module Alignement
        // (7 août 2026) : elles se commandent depuis la barre d'outils de la
        // carte. Visibles par défaut — masquer est un geste de l'enseignant qui
        // veut tout l'écran, pas un état dans lequel on le fait démarrer.
        // Remplace l'ancien « repli » porté par les palettes elles-mêmes : un
        // seul mécanisme, et il survit au rechargement.
        planifPaletteNoeudsVisible: true,
        planifPalettePlanificateurVisible: true,

        // #444 (10 août 2026) — familles REPLIÉES de la palette Nœuds, par
        // `data-zone`. Tableau des zones fermées : vide = tout ouvert, qui est
        // le comportement d'avant. Motif : les 18 pastilles en 6 familles
        // dépassent la hauteur de l'écran iPad ; replier ce dont on ne se sert
        // pas dans la séance rend la palette utilisable au doigt.
        planifPaletteFamillesRepliees: [],

        // (Les six drapeaux des jalons de js/transitions.js, `transition_num_crois_vue`, `transition_crois_obs_vue`,
        // `transition_obs_comp_vue` et leurs variantes `_demo`, sont retirés le 1er déc. 2026 avec le module, sur
        // décision de Grégoire. Une valeur déjà enregistrée reste dans le stockage : plus rien ne la lit, et
        // `definirPreference` réécrit le stockage ENTIER, ce qui la conserve. docs/DATA-OWNERSHIP.md les nomme.)

        // L'état des parcours du panneau « Assistance » (js/assistance.js, lot « Les deux
        // parcours », 8 nov. 2026) : { <id>: { etat: 'a-faire'|'en-cours'|'fait', etape } }.
        // Il remplace tourGuide_etape / _complete / _etapes_vues (la visite en sept étapes,
        // retirée) : celles déjà écrites restent dans le stockage, rien ne les lit plus.
        parcoursAssistance: {},
        // (`parcoursNotationAlternative`, le chemin de l'ancien neuvième parcours, n'a plus de défaut depuis le 23 nov.
        // 2026 : ce parcours est remplacé par « Suivre ton groupe par cibles ». Une valeur déjà écrite reste dans le
        // stockage ; rien ne la lit plus.)

        // Le repère du troisième parcours, « Évaluer une première production » (js/parcours-evaluer.js,
        // 9 nov. 2026), pour « Reprendre » : ce qui existait à « Commencer » (grillesAvant, productionsAvant,
        // pratiquesAvant, pratiqueAppliqueeAvant), puis ce qu'il a vu naître (grilleId, productionId,
        // evaluationId, pratiqueId, cartoucheId). Des identifiants, rien des données de la personne.
        parcoursEvaluer: {},

        // La voie et le repère du quatrième parcours, « Recevoir les productions, rendre tes rétroactions »
        // (js/parcours-recevoir.js, 9 nov. 2026) : { voie: 'fichiers'|'sans-fichier', fichiersAvant, verrousAvant,
        // fichierId, productionId } — la production ouverte à l'étape 3, que « Reprendre » rouvre aux étapes 4 à 7.
        // Des identifiants, rien des données de la personne.
        parcoursRecevoir: {},

        // Le repère du cinquième parcours, « Monter ton cours » (js/parcours-cours.js, 9 nov. 2026) :
        // { leconId, noeudsAvant } — la leçon que l'étape 3 a vue naître, pour « Reprendre », et les blocs déjà posés à
        // « Commencer » ou « Refaire », qui ne font pas avancer les étapes. Des identifiants, rien de la carte.
        parcoursMonter: {},

        // Le chemin du huitième parcours, « Automatiser tes commentaires » (js/parcours-commentaires.js,
        // 9 nov. 2026), pour « Reprendre » : { chemin: [clés d'étapes], grilleId, saute7, saute8,
        // sansFichier, verrousAvant }. Rien des données de la personne : ce que le parcours a vu d'elles.
        parcoursCommentaires: {},

        // Export du plan — niveau « Personnalisé » (#431, 8 août 2026).
        // ⚠ REMPLACÉE par exportGabarits (#416 lot H, 12 août 2026). Elle
        // subsiste ici le temps que la migration la lise ; elle est effacée
        // (mise à null) dès qu'un gabarit en a été tiré, et la clé partira
        // quand plus aucun codex en circulation ne pourra la porter.
        // Forme : { contenus: {…8 drapeaux}, ordre: [ids de sections] }.
        exportPlanPersonnalise: null,

        // Gabarits d'export nommés (#416 lot H, 12 août 2026).
        // [] = aucun gabarit propre ; les gabarits GÉNÉRIQUES ne vivent pas ici,
        // ils sont dans le code (on ne persiste pas ce qu'on n'édite pas).
        // Forme : [{ id, nom, granularite, colonnes: [ids], renommages: {} }]
        exportGabarits: []
    };

    // #1118 : les deux préférences éteintes au départ depuis la 1.288 (allumées avant).
    const CLES_ETEINTES_AU_DEPART = ['activerRai', 'afficherDescriptionsSOLO'];

    /**
     * #1118, supposition S1 de la consigne : dans la démo, RàI et SOLO se lisent ALLUMÉS tant que la personne n'a
     * rien choisi (le « Je regarde » de « Lire ta classe » s'y joue et mène à ce qu'ils montrent). Lecture seule :
     * rien n'est écrit, et la sortie de la démo rend le défaut éteint.
     */
    function allumeeParLaDemo(nom) {
        if (CLES_ETEINTES_AU_DEPART.indexOf(nom) === -1) return false;
        try {
            return typeof window.estEnModeDemo === 'function' && window.estEnModeDemo() === true;
        } catch (e) {
            return false;
        }
    }

    /** La valeur lue quand le stockage ne porte pas la clé. */
    function valeurSansChoix(nom) {
        return allumeeParLaDemo(nom) ? true : DEFAUTS[nom];
    }

    // Abonnés : { cle: [callback, callback, ...] }
    const abonnes = {};

    // =========================================================================
    // API DE LECTURE / ÉCRITURE
    // =========================================================================

    /**
     * Obtient la valeur d'une préférence.
     * Retourne le défaut si la clé n'est pas définie dans le stockage.
     * @param {string} cle - Nom canonique de la préférence
     * @returns {*} Valeur stockée ou défaut
     */
    function obtenirPreference(cle) {
        if (!(cle in DEFAUTS)) {
            console.warn('[preferences] Clé inconnue :', cle);
        }
        const prefs = lireStockage();
        return cle in prefs ? prefs[cle] : valeurSansChoix(cle);
    }

    /**
     * Définit la valeur d'une préférence et notifie les abonnés.
     * @param {string} cle - Nom canonique de la préférence
     * @param {*} valeur - Nouvelle valeur
     */
    function definirPreference(cle, valeur) {
        if (!(cle in DEFAUTS)) {
            console.warn('[preferences] Écriture clé inconnue :', cle);
        }
        const prefs = lireStockage();
        const ancienne = prefs[cle];
        prefs[cle] = valeur;
        // Lot E3 (D0 point 2, 28 sept. 2026) : le résultat de l'écriture remonte, pour que la page
        // qui écrit (Réglages) le dise par le témoin commun. Rien d'autre ne change.
        const ecrit = ecrireStockage(prefs);
        if (ancienne !== valeur) {
            notifierAbonnes(cle, valeur);
        }
        return ecrit;
    }

    /**
     * Retourne une copie de toutes les préférences (valeurs stockées + défauts).
     * @returns {Object}
     */
    function obtenirToutesPreferences() {
        const prefs = lireStockage();
        const complet = {};
        for (const k in DEFAUTS) {
            complet[k] = k in prefs ? prefs[k] : valeurSansChoix(k);
        }
        return complet;
    }

    // =========================================================================
    // ABONNEMENTS (pattern observer)
    // =========================================================================

    /**
     * S'abonne aux changements d'une préférence.
     * Le callback reçoit la nouvelle valeur.
     * @param {string} cle
     * @param {Function} callback
     */
    function abonnerPreference(cle, callback) {
        if (typeof callback !== 'function') return;
        if (!abonnes[cle]) abonnes[cle] = [];
        abonnes[cle].push(callback);
    }

    /**
     * Retire un abonnement.
     * @param {string} cle
     * @param {Function} callback
     */
    function desabonnerPreference(cle, callback) {
        if (!abonnes[cle]) return;
        abonnes[cle] = abonnes[cle].filter(cb => cb !== callback);
    }

    function notifierAbonnes(cle, valeur) {
        if (!abonnes[cle]) return;
        for (const cb of abonnes[cle]) {
            try {
                cb(valeur);
            } catch (e) {
                console.error('[preferences] Erreur dans abonné pour', cle, e);
            }
        }
    }

    // =========================================================================
    // STOCKAGE (interne)
    // =========================================================================

    function lireStockage() {
        try {
            return db.getSync(CLE_STOCKAGE, {}) || {};
        } catch (e) {
            console.error('[preferences] Erreur lecture stockage :', e);
            return {};
        }
    }

    /** @returns {boolean} false si l'écriture a été refusée (garde #340) ou a levé. */
    function ecrireStockage(prefs) {
        try {
            return db.setSync(CLE_STOCKAGE, prefs) !== false;
        } catch (e) {
            console.error('[preferences] Erreur écriture stockage :', e);
            return false;
        }
    }

    // =========================================================================
    // MIGRATION V3 — Fusion des 3 anciens objets
    // =========================================================================

    /**
     * Table de correspondance : anciens emplacements → noms canoniques.
     * Chaque entrée décrit où lire la valeur dans l'ancien système.
     */
    const MIGRATION_MAP = [
        // Depuis modalitesEvaluation — UNIQUEMENT les 3 champs qui sont des préférences
        // utilisateur. Le reste (pratique, specifications, parObjectifs, categories)
        // reste dans modalitesEvaluation car ce sont des paramètres de la pratique
        // active, pas des préférences utilisateur. NB SSOT Lot 0 (10 juin 2026) :
        // dureePeriodeMinutes a déménagé dans la clé `dureePeriode` (domaine horaire)
        // et les toggles afficherSommatif/afficherAlternatif ne sont plus écrits.
        { source: 'modalitesEvaluation', champ: 'afficherDescriptionsSOLO', cible: 'afficherDescriptionsSOLO' },
        { source: 'modalitesEvaluation', champ: 'activerRai',               cible: 'activerRai' },
        { source: 'modalitesEvaluation', champ: 'grilleReferenceDepistage', cible: 'grilleReferenceDepistage' },
        // `decouplerPN` et `fenetrePatterns` figuraient ici jusqu'au #823 :
        // retirés avec les contrôles, ils ne sont plus ni migrés ni purgés.

        // Depuis preferencesAffichage
        { source: 'preferencesAffichage', champ: 'depistageAcp',                cible: 'depistageAcp' },
        { source: 'preferencesAffichage', champ: 'afficherGraphiques',          cible: 'afficherGraphiques' },
        { source: 'preferencesAffichage', champ: 'afficherSeuilsVisuels',       cible: 'afficherSeuilsVisuels' },
        { source: 'preferencesAffichage', champ: 'afficherContexteGraphiques',  cible: 'afficherContexteGraphiques' },
        { source: 'preferencesAffichage', champ: 'animationPoints',             cible: 'animationPoints' },
        { source: 'preferencesAffichage', champ: 'chronoEvaluation',            cible: 'chronoEvaluation' },
        { source: 'preferencesAffichage', champ: 'sisDefaut',                   cible: 'sisDefaut' },
        { source: 'preferencesAffichage', champ: 'modeExpert',                  cible: 'modeExpert' },
        { source: 'preferencesAffichage', champ: 'modeClair',                   cible: 'modeClair' }
        // tourGuide, aideContextuelle, tooltips : retirés au profit de
        // `accompagnementActif` (pref unique — chantier 20 avril 2026).

        // seuilsInterpretation NON migré : structure mixte (plats + imbriqués)
        // consommée en bloc par chargerSeuilsInterpretation(). Voir en-tête.
    ];

    /**
     * Migre les 3 anciens objets vers `preferencesUtilisateur`.
     * Idempotente : protégée par le flag `migrationPrefs_v3_done`.
     *
     * Nettoie aussi les emplacements legacy (3 champs dans modalitesEvaluation,
     * clé preferencesAffichage entière) une fois la migration confirmée. Le
     * nettoyage s'exécute à chaque démarrage — idempotent et robuste face aux
     * réintroductions par import ou sortie de démo.
     *
     * @returns {Object} Rapport de migration { effectuee, champsMigres, erreurs }
     */
    function migrerPreferencesV3() {
        const rapport = { effectuee: false, champsMigres: 0, erreurs: [] };

        try {
            if (db.getSync(CLE_FLAG_MIGRATION, false) !== true) {
                // Lire les 3 anciennes sources
                // ⚠⚠ #419 (8 août 2026) — ASYMÉTRIE LECTURE/PURGE, corrigée ici.
                //
                // `modalitesEvaluation` est NAMESPACÉE PAR TRIMESTRE (registre
                // `CLES_NAMESPACEES`, trimestres.js) : les vraies données vivent
                // dans `a2025_modalitesEvaluation`, `h2026_modalitesEvaluation`…
                // Cette migration lisait pourtant la clé BRUTE `modalitesEvaluation`,
                // qui n'existe pas — elle ne voyait donc JAMAIS rien à migrer —
                // pendant que `nettoyerLegacy()` purgeait, lui, à travers le module
                // propriétaire, c'est-à-dire la clé namespacée du trimestre ACTIF.
                //
                // Une migration qui efface une clé qu'elle n'a jamais lue. Chez un
                // utilisateur dont le trimestre actif porte ces champs, ils
                // étaient supprimés sans jamais atteindre le magasin V3.
                //
                // Constat du 8 août : Grégoire n'a été épargné que par un hasard —
                // son trimestre actif (A2026) n'a aucune clé `modalitesEvaluation`,
                // donc la purge n'a rien trouvé. Ses valeurs réelles survivaient
                // dans a2024/a2025/h2026.
                //
                // ⮕ On lit désormais PAR LE MÊME CHEMIN qu'on purge : le module
                // propriétaire (SSOT #328 Lot 1). Repli sur la clé brute si le
                // module n'est pas chargé, pour ne pas dépendre d'un ordre de script.
                const sources = {
                    modalitesEvaluation: lireModalitesLegacy(),
                    preferencesAffichage: safeGet('preferencesAffichage'),
                    seuilsInterpretation: safeGet('seuilsInterpretation')
                };

                // Partir de l'objet existant (peut être vide ou partiel)
                const prefs = lireStockage();

                for (const entree of MIGRATION_MAP) {
                    const source = sources[entree.source];
                    if (!source || !(entree.champ in source)) continue;

                    const valeur = source[entree.champ];
                    // Ne pas écraser une valeur déjà migrée (migration idempotente par design,
                    // mais aussi : si l'utilisateur a modifié après une migration partielle)
                    //
                    // ⚠ #419 (8 août 2026) — « déjà migrée » ne peut PAS se réduire à
                    // « la clé existe ». Constat terrain le jour où cette migration a
                    // enfin tourné (#414) : le magasin V3 contenait
                    // `grilleReferenceDepistage: ''`. La clé était présente, donc la
                    // copie était sautée — puis `nettoyerLegacy()` purgeait la source.
                    // Une valeur legacy réelle aurait été écartée ET effacée, en
                    // silence, alors que le magasin d'arrivée n'avait qu'un espace
                    // réservé vide.
                    //
                    // Un espace réservé n'est pas un choix de l'utilisateur : `''`,
                    // `null` et `undefined` sont traités comme ABSENTS, et la valeur
                    // legacy l'emporte. Un `false` ou un `0`, eux, sont de vrais choix
                    // et restent protégés — d'où le test explicite plutôt qu'un
                    // simple test de véracité, qui les aurait écrasés.
                    const dejaRenseigne = (entree.cible in prefs)
                        && prefs[entree.cible] !== ''
                        && prefs[entree.cible] !== null
                        && prefs[entree.cible] !== undefined;
                    if (dejaRenseigne) continue;

                    // Symétrie : ne pas remplacer un espace réservé vide par un autre.
                    if (valeur === '' || valeur === null || valeur === undefined) continue;

                    prefs[entree.cible] = valeur;
                    rapport.champsMigres++;
                }

                ecrireStockage(prefs);
                db.setSync(CLE_FLAG_MIGRATION, true);
                rapport.effectuee = true;

                console.warn('[preferences] Migration V3 effectuée. Champs migrés :', rapport.champsMigres);
            }

            // Nettoyage des emplacements legacy — ne s'exécute qu'après migration confirmée
            // (les anciennes sources ne sont plus nécessaires). Idempotent.
            nettoyerLegacy();
        } catch (e) {
            rapport.erreurs.push(e.message);
            console.error('[preferences] Erreur pendant la migration V3 :', e);
        }

        return rapport;
    }

    // #429 (8 août 2026) — ENRICHISSEMENT : la migration V3 ne lisait que le
    // trimestre ACTIF. `lireModalitesLegacy()` passe par le module propriétaire,
    // donc par la clé namespacée du trimestre actif — si CELUI-CI n'a pas de
    // `modalitesEvaluation` (cas réel : A2026 chez Grégoire, créé après le
    // 16 avril), la migration ne trouve RIEN et pose les DÉFAUTS, pendant que
    // les vraies valeurs dorment dans a2024/a2025/h2026. Constaté au premier
    // contrôle terrain : grille de dépistage vide, et la fenêtre de patterns
    // 4 → 3 (préférence retirée depuis, #823 : elle n'était lue par personne).
    //
    // Ce correctif balaie TOUS les trimestres (du plus récent au plus ancien,
    // par dateCreation) et adopte, pour chaque champ resté à sa valeur PAR
    // DÉFAUT, la première valeur trouvée qui en diffère. LECTURE SEULE des clés
    // de trimestre — aucune purge : c'est l'asymétrie lecture/purge qui a fait
    // #419, on ne la recrée pas dans le correctif de son propre dégât.
    //
    // ONE-SHOT (drapeau propre) : sans drapeau, un utilisateur qui REMET un
    // champ à son défaut (vider la grille de référence, par exemple) le verrait
    // se re-remplir à chaque démarrage depuis un vieux trimestre.
    const CLE_FLAG_ENRICHISSEMENT = 'migrationPrefs_v3_enrichie_trimestres';

    // #1118 (1.288) : l'enrichissement compare chaque champ à « son défaut ». Ce sont les défauts DE SA NAISSANCE
    // (8 août 2026) qu'il lit, figés ici, et non `DEFAUTS` : avec RàI et SOLO passés à `false`, il aurait pris un
    // `false` CHOISI pour un champ resté au défaut et l'aurait remplacé par le `true` d'un vieux trimestre, et il
    // n'aurait plus recueilli un `false` légué. Son comportement ne change donc pas.
    const DEFAUTS_AU_429 = { afficherDescriptionsSOLO: true, activerRai: true, grilleReferenceDepistage: '' };

    function enrichirPrefsV3DepuisTrimestres() {
        const rapport = { effectuee: false, champsRecuperes: 0, erreurs: [] };
        try {
            if (db.getSync(CLE_FLAG_ENRICHISSEMENT, false) === true) return rapport;

            const champs = MIGRATION_MAP.filter(m => m.source === 'modalitesEvaluation');
            const trimestres = db.getSync('trimestres', []) || [];
            const tries = Array.isArray(trimestres)
                ? trimestres.slice().sort(function(a, b) {
                    return String((b && b.dateCreation) || '').localeCompare(String((a && a.dateCreation) || ''));
                })
                : [];

            const prefs = lireStockage();
            let modifie = false;

            champs.forEach(function(entree) {
                const courante = entree.cible in prefs ? prefs[entree.cible] : undefined;
                const estDefaut = courante === undefined || courante === DEFAUTS_AU_429[entree.cible];
                if (!estDefaut) return; // valeur posée (migration ou main) : intouchable

                for (let i = 0; i < tries.length; i++) {
                    const t = tries[i];
                    if (!t || !t.id) continue;
                    const mod = safeGet(t.id + '_modalitesEvaluation');
                    if (entree.champ in mod && mod[entree.champ] !== undefined &&
                        mod[entree.champ] !== DEFAUTS_AU_429[entree.cible]) {
                        prefs[entree.cible] = mod[entree.champ];
                        rapport.champsRecuperes++;
                        modifie = true;
                        break;
                    }
                }
            });

            if (modifie) {
                ecrireStockage(prefs);
                console.warn('[preferences] Enrichissement V3 depuis les trimestres :', rapport.champsRecuperes, 'champ(s) récupéré(s)');
            }
            db.setSync(CLE_FLAG_ENRICHISSEMENT, true);
            rapport.effectuee = true;
        } catch (e) {
            rapport.erreurs.push(e.message);
            console.error('[preferences] Erreur pendant l\'enrichissement V3 :', e);
        }
        return rapport;
    }

    // =========================================================================
    // #1118 (1.288, lot A) — SOLO ET RàI ÉTEINTS AU DÉPART : CE QUI ÉTAIT ALLUMÉ LE RESTE
    // =========================================================================
    //
    // Décision de Grégoire (19 oct. 2026) : les nouveaux défauts valent pour les nouvelles installations seulement.
    // Une installation qui a déjà un trimestre RÉEL (celui de la démo ne compte pas) voyait RàI et SOLO allumés par
    // le défaut, sans que rien ne soit écrit. Pour qu'elle les garde, on écrit `true` pour chaque clé ABSENTE, une
    // fois. Une clé présente n'est jamais touchée, même `false` : c'est un choix.
    //
    // Source ET stock : le défaut change (source) ; cette écriture est le seul geste sur le stock, et elle ne fait
    // qu'inscrire ce que la personne voyait déjà.
    //
    // Drapeau propre, posé même quand rien n'est écrit (installation neuve) : sans lui, la personne qui crée son
    // premier trimestre verrait RàI et SOLO s'allumer au démarrage suivant. Une écriture refusée laisse le drapeau
    // non posé, pour réessayer au prochain démarrage.
    const CLE_FLAG_DEFAUTS_ETEINTS = 'migrationPrefs_1118_defauts_eteints';

    /** Un trimestre réel : pas celui de la démo. @param {*} trimestres - la valeur de la clé `trimestres` */
    function aUnTrimestreReel(trimestres) {
        return Array.isArray(trimestres) && trimestres.some(function (t) {
            return !!(t && t.id && t.id !== 'demo' && t.isDemo !== true && t.estDemo !== true);
        });
    }

    /**
     * Pose `true` pour chaque préférence éteinte au départ que `prefs` ne porte pas. Fonction pure sur l'objet
     * reçu, qu'elle modifie ; lue aussi par l'ouverture d'un codex d'avant la 1.288 (js/codex.js).
     * @param {Object} prefs - le contenu de `preferencesUtilisateur`
     * @returns {string[]} les clés posées
     */
    function garderAllumeCeQuiLEtait(prefs) {
        const posees = [];
        CLES_ETEINTES_AU_DEPART.forEach(function (nom) {
            if (nom in prefs) return;
            prefs[nom] = true;
            posees.push(nom);
        });
        return posees;
    }

    /**
     * La même règle, écrite dans les préférences d'ici : si `trimestres` porte un trimestre réel, les préférences
     * absentes sont posées à `true`. Appelée par la migration du démarrage et par l'ouverture d'un ancien fichier de
     * sauvegarde (js/import-export.js), forcément d'avant la 1.288 (on n'en fabrique plus depuis la 1.173).
     * @param {Array} trimestres
     * @returns {string[]|null} les clés posées ; `null` si l'écriture est refusée
     */
    function garderAllumePourUnTrimestreDAvant(trimestres) {
        if (!aUnTrimestreReel(trimestres)) return [];
        const prefs = lireStockage();
        const posees = garderAllumeCeQuiLEtait(prefs);
        if (posees.length > 0 && !ecrireStockage(prefs)) return null;
        return posees;
    }

    /** @returns {{effectuee: boolean, clesPosees: string[], erreurs: string[]}} */
    function migrerDefautsEteints1118() {
        const rapport = { effectuee: false, clesPosees: [], erreurs: [] };
        try {
            if (db.getSync(CLE_FLAG_DEFAUTS_ETEINTS, false) === true) return rapport;

            const posees = garderAllumePourUnTrimestreDAvant(db.getSync('trimestres', []));
            if (posees === null) {
                rapport.erreurs.push('écriture refusée');
                return rapport;   // drapeau non posé : on réessaiera
            }
            if (posees.length > 0) {
                rapport.clesPosees = posees;
                console.warn('[preferences] #1118 : ' + posees.join(', ') + ' gardée(s) allumée(s) (installation d\'avant la 1.288)');
            }
            if (db.setSync(CLE_FLAG_DEFAUTS_ETEINTS, true) === false) {
                rapport.erreurs.push('drapeau refusé');
                return rapport;
            }
            rapport.effectuee = true;
        } catch (e) {
            rapport.erreurs.push(e.message);
            console.error('[preferences] Erreur pendant la migration #1118 :', e);
        }
        return rapport;
    }

    /**
     * Supprime les emplacements legacy que la migration a absorbés :
     *   - les 3 champs de modalitesEvaluation qui sont devenus des préférences ;
     *   - la clé preferencesAffichage dans son ensemble.
     * Idempotent : aucune écriture si rien à nettoyer, pas d'effet si la clé
     * n'existe pas. Appelée à chaque démarrage (après garantie que la migration
     * a eu lieu) pour résister aux réintroductions (import de données anciennes,
     * restauration post-démo).
     */
    // Une valeur est « mise à l'abri » quand le magasin V3 en porte une VRAIE
    // (ni absente, ni espace réservé vide). C'est la seule condition qui rend
    // la suppression de la source légitime. Un `false` ou un `0` comptent :
    // ce sont des choix.
    function estRecueilli(cible, prefs) {
        return (cible in prefs)
            && prefs[cible] !== ''
            && prefs[cible] !== null
            && prefs[cible] !== undefined;
    }

    function nettoyerLegacy() {
        // ⚠ #419 : dérivé de MIGRATION_MAP au lieu d'être recopié à la main.
        // Une seconde liste en dur aurait pu diverger de la carte de migration
        // — et purger un champ que la migration ne recueille pas.
        const CHAMPS_LEGACY_MODALITES = MIGRATION_MAP
            .filter(function (e) { return e.source === 'modalitesEvaluation'; });

        try {
            const prefs = lireStockage();

            // ⚠⚠ #419 — ON NE PURGE QUE CE QUI EST DÉJÀ À L'ABRI.
            //
            // `nettoyerLegacy()` tourne à CHAQUE démarrage, y compris longtemps
            // après que le drapeau de migration a été posé — et il purge le
            // trimestre ACTIF. Un utilisateur qui change de trimestre des mois
            // plus tard voyait donc les champs de ce trimestre-là
            // supprimés alors que la migration, déjà marquée « faite », ne
            // repasserait jamais les recueillir. La purge devançait la mise à
            // l'abri au lieu de la suivre.
            const modalites = lireModalitesLegacy();
            if (modalites && typeof modalites === 'object') {
                const aPurger = CHAMPS_LEGACY_MODALITES.filter(function (e) {
                    return (e.champ in modalites) && estRecueilli(e.cible, prefs);
                });
                if (aPurger.length > 0) {
                    // Écriture via le module propriétaire (SSOT #328 Lot 1)
                    window.modalitesEvaluation.modifier(function (m) {
                        for (const e of aPurger) {
                            delete m[e.champ];
                        }
                    }, { discret: true });   // migration (lot F)
                }
            }

            // Même règle pour la clé entière : elle ne disparaît que lorsque
            // TOUT ce qu'elle porte encore d'utile est recueilli. Sinon on la
            // laisse en place — une clé legacy qui traîne coûte quelques
            // octets, une préférence effacée ne se retrouve pas.
            const affichage = safeGet('preferencesAffichage');
            const resteAMigrer = MIGRATION_MAP.some(function (e) {
                return e.source === 'preferencesAffichage'
                    && (e.champ in affichage)
                    && !estRecueilli(e.cible, prefs);
            });
            if (!resteAMigrer) {
                db.removeSync('preferencesAffichage'); // no-op si déjà absente
            }
        } catch (e) {
            console.error('[preferences] Erreur pendant le nettoyage legacy :', e);
        }
    }

    // Lecture du legacy `modalitesEvaluation` par le MÊME chemin que la purge
    // (#419). Le module propriétaire applique le namespace du trimestre actif ;
    // la clé brute ne sert que de repli si le module n'est pas encore chargé.
    function lireModalitesLegacy() {
        try {
            if (window.modalitesEvaluation && typeof window.modalitesEvaluation.lire === 'function') {
                return window.modalitesEvaluation.lire() || {};
            }
        } catch (e) {
            console.warn('[preferences] Lecture du legacy modalitesEvaluation impossible :', e);
        }
        return safeGet('modalitesEvaluation');
    }

    function safeGet(cle) {
        try {
            return db.getSync(cle, {}) || {};
        } catch (e) {
            return {};
        }
    }

    // =========================================================================
    // INTROSPECTION (utile pour debug et validation)
    // =========================================================================

    function obtenirDefauts() {
        return Object.assign({}, DEFAUTS);
    }

    function listerClesConnues() {
        return Object.keys(DEFAUTS);
    }

    // =========================================================================
    // EXPORTS GLOBAUX
    // =========================================================================

    window.obtenirPreference = obtenirPreference;
    window.definirPreference = definirPreference;
    window.obtenirToutesPreferences = obtenirToutesPreferences;
    window.abonnerPreference = abonnerPreference;
    window.desabonnerPreference = desabonnerPreference;
    window.migrerPreferencesV3 = migrerPreferencesV3;
    window.enrichirPrefsV3DepuisTrimestres = enrichirPrefsV3DepuisTrimestres;
    window.migrerDefautsEteints1118 = migrerDefautsEteints1118;
    window.garderAllumeCeQuiLEtait = garderAllumeCeQuiLEtait;
    window.garderAllumePourUnTrimestreDAvant = garderAllumePourUnTrimestreDAvant;
    window.aUnTrimestreReel = aUnTrimestreReel;
    window.obtenirDefautsPreferences = obtenirDefauts;
    window.listerClesPreferencesConnues = listerClesConnues;

    // #321 — helpers « note différée » (couche 1 PRÉN). noteDiffereeActive() est
    // consulté par les écrans qui affichent une note PAR TRAVAIL ; badgeNoteDifferee()
    // fournit le repère HTML statique (CSP-safe) qui remplace la note masquée.
    function noteDiffereeActive() {
        return obtenirPreference('noteDifferee') === true;
    }
    // #1085, 8.30 (24 déc. 2026) : le repère MÈNE au réglage (Suivi › Dépistage, la case elle-même), au lieu de
    // seulement le nommer dans une infobulle que l'iPad ne montre pas. `repereSeul` garde le <span> inerte là où
    // le repère vit déjà dans un élément cliquable (les pastilles de production du profil, qui ouvrent la copie).
    function badgeNoteDifferee(options) {
        var titre = 'Note différée : la rétroaction passe d\'abord. Réglage dans Suivi › Dépistage.';
        if (options && options.repereSeul === true) {
            return '<span class="badge-note-differee" title="' + titre + '">note différée</span>';
        }
        return '<button type="button" class="badge-note-differee badge-note-differee-lien" data-action="ouvrirOutilsObservation" data-param="v2-pref-note-differee" title="' + titre + '">note différée</button>';
    }
    window.noteDiffereeActive = noteDiffereeActive;
    window.badgeNoteDifferee = badgeNoteDifferee;

    // =========================================================================
    // AUTO-INITIALISATION : migration au démarrage
    // =========================================================================

    // ⚠⚠ #414 (8 août 2026) — CETTE MIGRATION N'A JAMAIS TOURNÉ.
    //
    // Deux défauts de naissance, présents depuis son écriture (16 avril 2026,
    // « Chantier RLO 1.2 — Branchement preferences.js »), et qui se couvraient
    // l'un l'autre :
    //   • la garde testait `db.isReady`, une propriété qui N'EXISTE PAS sur
    //     `db` (le drapeau d'instance est `db.ready`, le drapeau global
    //     `window.dbReady`) → toujours fausse, donc jamais d'exécution directe ;
    //   • le repli écoutait sur `document`, alors que `db.js` émet sur `window`
    //     et l'a TOUJOURS fait (vérifié sur l'historique complet). Un événement
    //     émis sur `window` ne descend pas vers `document` : écouteur mort-né.
    //
    // Aucun autre appelant : `migrerPreferencesV3` n'avait donc aucun chemin
    // d'exécution. Conséquence silencieuse — `obtenirPreference()` lit
    // UNIQUEMENT le magasin V3, sans repli sur le legacy : toute préférence
    // restée dans `modalitesEvaluation` / `preferencesAffichage` était ignorée
    // au profit de `DEFAUTS`.
    //
    // Réveil audité avant branchement (règle « code dormant » du CLAUDE.md),
    // car la migration purge le legacy via `nettoyerLegacy()` :
    //   • `preferencesAffichage` — clé supprimée en entier : ZÉRO lecteur
    //     ailleurs dans le code, la purge est sans effet de bord ;
    //   • les champs retirés de `modalitesEvaluation` — aucune lecture
    //     qualifiée (`modalites.activerRai` etc.). ⚠ `portfolio.decouplerPN`
    //     (config de pratique, champ imbriqué distinct de la préférence retirée
    //     au #823) n'a jamais été dans la table : `nettoyerLegacy` n'y touche pas.
    // La migration n'écrase jamais une valeur déjà présente en V3
    // (`if (entree.cible in prefs) continue`) : elle ne fait que combler les
    // trous. Et si l'écriture V3 échoue, `nettoyerLegacy()` n'est pas atteint —
    // l'ordre est déjà fail-safe.
    function lancerMigrationAuDemarrage() {
        window.auDbPret(function() {
            migrerPreferencesV3();
            // #429 : l'enrichissement vient APRÈS — il ne comble que ce que la
            // migration a laissé au défaut, jamais ce qu'elle a posé.
            enrichirPrefsV3DepuisTrimestres();
            // #1118 : en DERNIER, pour ne jamais devancer une valeur léguée que les deux autres recueillent.
            migrerDefautsEteints1118();
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', lancerMigrationAuDemarrage);
    } else {
        lancerMigrationAuDemarrage();
    }

})();
