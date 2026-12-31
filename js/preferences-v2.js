/**
 * preferences-v2.js
 * Module de gestion de l'onglet Préférences (Beta 95, refactoré Beta 99.16)
 *
 * Gère l'UI des préférences (checkboxes, sliders, dropdowns) :
 * - Outils à exploiter (A-C-P, patterns, RàI, mode comparatif)
 * - Affichage des ressources (SOLO, snapshots, graphiques, détails)
 * - Configuration du dépistage (grille de référence)
 * - Seuils d'interprétation (fragile, acceptable, bon)
 *
 * Source de vérité : API preferences.js (obtenirPreference / definirPreference).
 * Ce module n'écrit JAMAIS dans modalitesEvaluation (SSOT Lot 0).
 */

(function() {
    'use strict';


    // =========================================================================
    // INITIALISATION
    // =========================================================================

    /**
     * Initialise l'onglet Préférences v2
     */
    function initialiserPreferencesV2() {

        // Charger le dropdown des grilles
        chargerDropdownGrillesPreferencesV2();

        // Charger les valeurs depuis le storage
        chargerPreferencesDepuisStorage();

    }

    // =========================================================================
    // DROPDOWN GRILLES
    // =========================================================================

    /**
     * Charge la liste des grilles dans le dropdown de référence
     */
    function chargerDropdownGrillesPreferencesV2() {
        const dropdown = document.getElementById('v2-pref-grille-reference');
        if (!dropdown) return;

        let grilles = [];
        try {
            grilles = db.getSync(cle('grillesTemplates')) || [];
        } catch (e) {
            console.error('[preferences-v2] Erreur lecture grilles:', e);
        }

        // Garder la première option
        dropdown.innerHTML = '<option value="">-- Sélectionner une grille --</option>';

        // Ajouter les grilles
        grilles.forEach(g => {
            if (!g || !g.id) return;
            const option = document.createElement('option');
            option.value = g.id;
            option.textContent = g.nom || g.id;
            dropdown.appendChild(option);
        });
    }

    // =========================================================================
    // CHARGEMENT DEPUIS STORAGE
    // =========================================================================

    /**
     * Charge les préférences depuis le storage via l'API centralisée.
     */
    function chargerPreferencesDepuisStorage() {
        // Outils à exploiter
        const depistageAcp = document.getElementById('v2-pref-depistage-acp');
        if (depistageAcp) {
            depistageAcp.checked = obtenirPreference('depistageAcp') !== false;
        }

        const rai = document.getElementById('v2-pref-rai');
        if (rai) {
            rai.checked = obtenirPreference('activerRai') !== false;
        }

        // Session C (#303) : mode comparatif SOM/PAN retiré (plus de checkbox).

        // Affichage des ressources
        const solo = document.getElementById('v2-pref-solo');
        if (solo) {
            solo.checked = obtenirPreference('afficherDescriptionsSOLO') !== false;
        }

        const moyenneDuGroupe = document.getElementById('v2-pref-moyenne-groupe');   // #1423, défaut false
        if (moyenneDuGroupe) moyenneDuGroupe.checked = obtenirPreference('afficherMoyenneDuGroupe') === true;

        // #321 note différée (défaut false = case décochée)
        const noteDifferee = document.getElementById('v2-pref-note-differee');
        if (noteDifferee) {
            noteDifferee.checked = obtenirPreference('noteDifferee') === true;
        }

        const seuilsVisuels = document.getElementById('v2-pref-seuils-visuels');
        if (seuilsVisuels) {
            seuilsVisuels.checked = obtenirPreference('afficherSeuilsVisuels') !== false;
        }

        const developpementHabiletes = document.getElementById('v2-pref-developpement-habiletes');
        if (developpementHabiletes) {
            developpementHabiletes.checked = obtenirPreference('afficherDeveloppementHabiletes') !== false;
        }

        // 🆕 BETA 96.1 : Animation des points du tableau de bord
        const animationPoints = document.getElementById('v2-pref-animation-points');
        const animationActive = obtenirPreference('animationPoints') !== false;
        if (animationPoints) {
            animationPoints.checked = animationActive;
        }
        // Appliquer immédiatement l'état de l'animation
        appliquerAnimationPoints(animationActive);

        // Métadonnées contextuelles (graphiques)
        const contexteGraphiques = document.getElementById('v2-pref-contexte-graphiques');
        if (contexteGraphiques) {
            contexteGraphiques.checked = obtenirPreference('afficherContexteGraphiques') !== false;
        }

        // #1149, lot 3a : les chaînes d'étapes (la case, puis l'affichage).
        chargerChainesEtapes();
        chargerAxeBarres();
        chargerReponseDuGroupe();

        // Chrono évaluation
        const chronoEval = document.getElementById('v2-pref-chrono-eval');
        if (chronoEval) {
            chronoEval.checked = obtenirPreference('chronoEvaluation') === true;
        }

        chargerCotePalettes();

        // SIS par défaut
        const sisSelect = document.getElementById('v2-pref-sis');
        if (sisSelect) {
            sisSelect.value = obtenirPreference('sisDefaut') || 'lea';
        }

        // Grille de référence
        //
        // ⚠ #806 — L'ÉCRAN NE DOIT PAS MENTIR. `select.value = id` échoue en
        // silence quand aucune option ne porte cet id : le sélecteur retombe sur
        // « — Sélectionner une grille — », et Grégoire lit « je n'ai rien choisi »
        // alors qu'il a bien choisi et que sa préférence est intacte. C'est ce qui
        // le faisait re-sélectionner sa grille « régulièrement ».
        //
        // ⮕ On rend visible ce qui est réellement enregistré, en nommant la cause
        // dans l'option elle-même. Effet de bord voulu : le sélecteur redevient
        // synchronisé, donc `_sauvegarderGrilleReferenceSiFiable` réécrira cette
        // même valeur au lieu de s'abstenir — jamais un `''`.
        const grilleReference = document.getElementById('v2-pref-grille-reference');
        // #1195 (1.286) : le choix se lit PAR TRIMESTRE, par son lecteur unique. Dans un trimestre
        // sans choix à lui (l'ancienne préférence désigne la grille d'un autre trimestre), le
        // sélecteur reste sur « Sélectionner une grille » : c'est vrai, rien n'y est choisi.
        let grilleRefId = window.lireGrilleDepistageDuTrimestre().id;
        // #829 (9 oct. 2026) — EN DÉMO, le sélecteur montre la grille avec laquelle le profil
        // calcule (résolue à la lecture, #749), pas « introuvable dans ce trimestre » : la
        // préférence porte l'id d'une grille du trimestre réel, absente du pack.
        if (_estEnDemo() && typeof diagnostiquerGrilleReferenceDepistage === 'function') {
            const resolue = diagnostiquerGrilleReferenceDepistage().grille;
            if (resolue && resolue.id) grilleRefId = resolue.id;
        }
        if (grilleReference && grilleRefId) {
            const offerte = Array.from(grilleReference.options || []).some(o => o.value === grilleRefId);
            if (!offerte) {
                const fantome = document.createElement('option');
                fantome.value = grilleRefId;
                fantome.textContent = 'Grille enregistrée, introuvable dans ce trimestre';
                fantome.dataset.grilleIntrouvable = 'true';
                grilleReference.appendChild(fantome);
            }
            grilleReference.value = grilleRefId;
        }
        _rendreAvisCriteresVoisins();   // #1391 : sous le sélecteur, les critères voisins de la grille lue

        // Fenêtre d'analyse des patterns.
        // #823 (10 sept. 2026) — LE CHAMP LISAIT UNE PRÉFÉRENCE QUE PERSONNE NE
        // LISAIT. Il écrivait `fenetrePatterns` ; les douze calculs de patterns
        // lisent `seuilsInterpretation.nombreProductionsAnalyse` par
        // `obtenirNombreProductionsPourPatterns`, une clé que rien n'écrivait :
        // la fenêtre valait 3 quoi qu'on tape. Même défaut de branchement que
        // les trois curseurs de #818. Le champ lit et écrit désormais la clé
        // des calculs ; la préférence est retirée, pas migrée — sa valeur n'a
        // jamais eu d'effet, la récupérer changerait des profils sans que
        // personne l'ait demandé (décision Cowork, confirmée par Grégoire).
        // #1424 : elle est l'un des nombres des constats.
        _montrerLesNombres(window.Constats.nombresRegles());
        _direLEcartSelonLaPratique();

        // Seuils d'interprétation — lus directement depuis seuilsInterpretation
        // (objet à structure mixte non migré vers l'API, voir preferences.js)
        const seuils = db.getSync('seuilsInterpretation') || {};

        // #818 suite — les trois curseurs lisent LA branche que les
        // consommateurs lisent, via l'accesseur de la SSOT. Ils lisaient des
        // clés plates que personne d'autre ne regardait : le panneau se
        // relisait lui-même. Pas de repli local ici — `obtenirSeuil` rend
        // toujours une valeur, et un second repli serait une seconde
        // convention (c'est la leçon de #555).
        // ⚠ La table de correspondance nomme la même borne par l'autre côté :
        // « Fragile 70 » (sous 70 c'est fragile) = `acceptable: 0.70`.
        const seuilFragile = document.getElementById('v2-seuil-fragile');
        if (seuilFragile) {
            seuilFragile.value = Math.round(obtenirSeuil('interpretation.acceptable') * 100);
        }

        const seuilAcceptable = document.getElementById('v2-seuil-acceptable');
        if (seuilAcceptable) {
            seuilAcceptable.value = Math.round(obtenirSeuil('interpretation.bon') * 100);
        }

        const seuilBon = document.getElementById('v2-seuil-bon');
        if (seuilBon) {
            seuilBon.value = Math.round(obtenirSeuil('interpretation.excellent') * 100);
        }

        // Seuil de détection — forme du 11 sept. 2026 : un CHAMP chiffré en POINTS (5), là où
        // le calcul lit une FRACTION (0,05). La conversion se fait ici à la lecture et dans
        // `sauvegarderSeuilsV2` à l'écriture — jamais ailleurs. Un champ qui afficherait « 5 »
        // et l'écrirait tel quel poserait 5 là où le calcul attend 0,05 : flèches fausses pour
        // tout le monde. (« Progression des artefacts » retiré à la 1.279, « Seuil de défi » à la 1.278.)
        const seuilRisque = document.getElementById('v2-seuil-risque');
        if (seuilRisque) {
            seuilRisque.value = _fractionEnPoints(seuils.directionRisque, window.SEUILS_PAR_DEFAUT.directionRisque);
        }
        if (window.DepistageVues) window.DepistageVues.suivre();
    }

    // =========================================================================
    // SAUVEGARDE
    // =========================================================================

    /**
     * Écrit la grille de dépistage du trimestre (#1195) — mais SEULEMENT quand le sélecteur est en
     * état de représenter le choix de l'utilisateur (#806).
     *
     * ⚠ LE PIÈGE QU'ELLE FERME : un `<select>` dont l'option n'existe pas rend
     * `''`. Silencieusement. Il n'y a AUCUNE différence, à la lecture de `.value`,
     * entre « l'utilisateur a choisi de ne plus rien désigner » et « le dropdown
     * n'a pas encore été peuplé ». Le premier est un geste, le second un accident,
     * et les traiter pareil coûtait son réglage à Grégoire à répétition.
     *
     * ⮕ Le départage se fait sur les OPTIONS, pas sur la valeur : si la grille
     * actuellement désignée figure dans la liste offerte, alors le sélecteur est
     * synchronisé et son `''` est un vrai retrait. Sinon, on s'abstient.
     */
    function _sauvegarderGrilleReferenceSiFiable() {
        const select = document.getElementById('v2-pref-grille-reference');
        if (!select) return;
        // #829 (9 oct. 2026) — EN DÉMO, RIEN N'EST ÉCRIT : la démo résout sa grille à la
        // lecture (#749). L'écrivain le refuse aussi ; la garde reste ici, dite.
        if (_estEnDemo()) return;
        // Lot E3 : rend le résultat de l'écriture (undefined quand rien n'est écrit).

        // #1195 (1.286) — LE CHOIX S'ÉCRIT DANS LA CLÉ DU TRIMESTRE, par son écrivain unique.
        // `sauvegarderPreferencesV2` passe ici à CHAQUE changement du panneau : on n'écrit
        // que si le sélecteur dit autre chose que ce qui est lu. Une case voisine cochée
        // ne réécrit donc rien (« rien n'est réécrit sans geste »).
        const choisie = select.value || '';
        const actuelle = window.lireGrilleDepistageDuTrimestre().id || '';
        if (choisie === actuelle) return;
        if (choisie) {
            return window.ecrireGrilleDepistageDuTrimestre(choisie);
        }

        // `''` : un geste seulement si le sélecteur offrait la grille actuelle (#806).
        const offerte = Array.from(select.options || []).some(o => o.value === actuelle);
        if (offerte) {
            return window.ecrireGrilleDepistageDuTrimestre('');
        } else {
            console.warn('[preferences-v2] Sélecteur de grille désynchronisé — le choix "'
                + actuelle + '" est CONSERVÉ plutôt qu\'effacé (#806)');
        }
    }

    /** #1391 : l'avis des critères voisins (js/depistage-criteres-voisins.js), en lecture seule. */
    function _rendreAvisCriteresVoisins() {
        if (window.CriteresVoisinsDepistage) window.CriteresVoisinsDepistage.rendre();
    }

    function _estEnDemo() {
        return typeof estEnModeDemo === 'function' && estEnModeDemo();
    }

    // Lot E3 (D0 point 2) : les gestes nommés par le témoin commun.
    const GESTE_PREFERENCES = 'Préférences';
    const GESTE_SEUILS = 'Seuils';

    /**
     * Sauvegarde les préférences via l'API.
     * Lot E3 (D3, D0) : appelée à chaque changement (le bouton « Enregistrer » est parti) ; le témoin
     * commun dit « Enregistré », ou « Non enregistré – Préférences : … » si une écriture a échoué.
     * `definirPreference` écrit ; `ecrireEtAnnoncer` fait parler le témoin après (patron du lot E2).
     * #1118 (1.288, lot A) : RàI et SOLO, éteints au départ, ne s'écrivent QUE par leur propre case. Écrits avec
     * tout le panneau, ils s'allumaient sans geste au premier clic sur une case voisine : une case pas encore
     * synchronisée, ou la démo, où ils se lisent allumés sans être enregistrés.
     * @param {Element} [element] - le contrôle du geste (passé par le répartiteur)
     * @returns {Promise<boolean>}
     */
    async function sauvegarderPreferencesV2(element) {
        const resultats = [];
        const definir = (cle, valeur) => { resultats.push(definirPreference(cle, valeur) !== false); };
        // SSOT Lot 0 : l'écriture des toggles afficherSommatif/afficherAlternatif
        // est retirée — plus aucun lecteur ne les honorait depuis Session C (#303),
        // l'affichage dérive de la pratique active (determinerModeAffichageTableauBord).

        // Préférences utilisateur : via l'API centralisée
        const idDuGeste = element && element.id;
        if (idDuGeste === 'v2-pref-rai') definir('activerRai', element.checked === true);
        if (idDuGeste === 'v2-pref-solo') definir('afficherDescriptionsSOLO', element.checked === true);
        // ⛔ #806 — LE DEUXIÈME CHEMIN QUI EFFAÇAIT LE CHOIX DE GRÉGOIRE.
        // `sauvegarderPreferencesV2` écrit TOUT le panneau à chaque `change` de
        // N'IMPORTE LEQUEL de ses contrôles. Le `|| ''` transformait donc un
        // sélecteur mal synchronisé — dropdown pas encore peuplé, ou grille
        // désignée absente de la liste du trimestre — en un effacement de la
        // préférence, au premier clic sur une case voisine.
        // ⮕ On n'écrit '' que si c'est un GESTE : le dropdown propose bien la
        // grille actuellement désignée, et l'utilisateur a quand même choisi de
        // la retirer. Sinon on ne touche pas à ce qu'il a réglé.
        resultats.push(_sauvegarderGrilleReferenceSiFiable() !== false);
        _rendreAvisCriteresVoisins();   // #1391 : l'avis suit la grille qui vient d'être choisie

        definir('depistageAcp', document.getElementById('v2-pref-depistage-acp')?.checked !== false);
        definir('afficherMoyenneDuGroupe', document.getElementById('v2-pref-moyenne-groupe')?.checked === true);   // #1423
        // #321 note différée : true seulement si la case est cochée (défaut false)
        definir('noteDifferee', document.getElementById('v2-pref-note-differee')?.checked === true);
        definir('afficherSeuilsVisuels', document.getElementById('v2-pref-seuils-visuels')?.checked !== false);
        definir('afficherDeveloppementHabiletes', document.getElementById('v2-pref-developpement-habiletes')?.checked !== false);

        const animationActive = document.getElementById('v2-pref-animation-points')?.checked !== false;
        definir('animationPoints', animationActive);
        appliquerAnimationPoints(animationActive);

        definir('afficherContexteGraphiques', document.getElementById('v2-pref-contexte-graphiques')?.checked !== false);
        const afficherChaines = document.getElementById('v2-pref-chaines-etapes')?.checked !== false;   // #1149, lot 3a
        definir('afficherChainesEtapes', afficherChaines);
        appliquerChainesEtapes(afficherChaines);
        definir('chronoEvaluation', document.getElementById('v2-pref-chrono-eval')?.checked === true);
        definir('cotePalettes', document.getElementById('v2-pref-cote-palettes')?.value === 'gauche' ? 'gauche' : 'droite');
        if (typeof travauxDisposition !== 'undefined') travauxDisposition.rafraichirBouton();
        definir('sisDefaut', document.getElementById('v2-pref-sis')?.value || 'lea');

        // Le toggle `afficherDescriptionsSOLO` (catégorie `comprehension`) régit
        // l'affichage d'une catégorie dans la palette de tampons (`activerActionsRLO`,
        // qui régissait `action`, est retiré au lot A de la 1.275). Rafraîchir la
        // palette si elle est ouverte (no-op si la palette n'est pas rendue — DOM-safe).
        if (typeof travauxOutils !== 'undefined' && travauxOutils.rafraichirPalettesApresPersonnalisation) {
            travauxOutils.rafraichirPalettesApresPersonnalisation();
        }

        const ecrit = resultats.every(Boolean);
        await ecrireEtAnnoncer('preferencesUtilisateur', async () => ecrit, { geste: GESTE_PREFERENCES });
        if (!ecrit && window.temoinEnregistrement) {
            window.temoinEnregistrement.nonEnregistre('le navigateur a refusé l\'écriture.', GESTE_PREFERENCES, 'preferencesUtilisateur');
        }
        return ecrit;
    }

    /**
     * Sauvegarde les seuils d'interprétation — et la fenêtre d'analyse des
     * patterns, qui vit dans le même objet (#823).
     * Écrit directement dans seuilsInterpretation (non migré vers l'API)
     * pour préserver la structure mixte (champs plats + sous-objets idme/risque/interpretation).
     * ⚠ 27 nov. 2026 (fiche 2 du lot « Suivi ») : elle n'écrit plus le seuil de défi. ↻ 1.278 (16 déc. 2026, décision
     * de Grégoire) : plus rien ne l'écrit, le réglage est retiré ; un choix déjà enregistré reste, non lu.
     * @param {Element} [_element] - le champ du geste (passé par le répartiteur, non lu)
     */
    function sauvegarderSeuilsV2(_element) {
        // Lot E3 : la collection lue est COPIÉE avant d'être modifiée (lot E2, R1).
        const seuils = JSON.parse(JSON.stringify(db.getSync('seuilsInterpretation') || {}));

        // Un champ vide retombe sur le défaut, lu à sa source (`SEUILS_PAR_DEFAUT`).
        const defauts = window.SEUILS_PAR_DEFAUT;
        const fragile = parseInt(document.getElementById('v2-seuil-fragile')?.value) || Math.round(defauts.interpretation.acceptable * 100);
        const acceptable = parseInt(document.getElementById('v2-seuil-acceptable')?.value) || Math.round(defauts.interpretation.bon * 100);
        const bon = parseInt(document.getElementById('v2-seuil-bon')?.value) || Math.round(defauts.interpretation.excellent * 100);

        // Validation : fragile < acceptable < bon.
        // Lot E3 (D0, D3) : le refus parle par le témoin — une alerte PUIS « Préférences enregistrées »
        // disaient le contraire l'une de l'autre (inventaire du 26 sept.). Les trois champs reviennent à
        // ce qui est enregistré ; rien n'est écrit, aucun succès.
        if (fragile >= acceptable || acceptable >= bon) {
            _remettreSeuilsInterpretationEnregistres();
            if (window.temoinEnregistrement) {
                window.temoinEnregistrement.nonEnregistre('les seuils doivent aller du plus bas au plus haut (Fragile < Acceptable < Bon).', GESTE_SEUILS, 'seuilsInterpretation');
            }
            return false;
        }

        // #818 suite — ÉCRIRE DANS LA BRANCHE QUE LES CONSOMMATEURS LISENT.
        // Ces trois lignes posaient `fragile`/`acceptable`/`bon` à la racine :
        // aucun calcul ne les lisait, et `fusionnerAvecDefauts` les faisait
        // disparaître de l'objet rendu, puisqu'elles n'existent pas au modèle.
        if (!seuils.interpretation || typeof seuils.interpretation !== 'object') {
            seuils.interpretation = {};
        }
        seuils.interpretation.acceptable = fragile / 100;
        seuils.interpretation.bon = acceptable / 100;
        seuils.interpretation.excellent = bon / 100;
        // Les clés plates ne doivent pas survivre à côté : deux vérités pour un
        // même réglage, c'est le défaut qu'on retire, pas celui qu'on déplace.
        delete seuils.fragile;
        delete seuils.acceptable;
        delete seuils.bon;

        // Fenêtre d'analyse des patterns — #823 : dans la clé que
        // `obtenirNombreProductionsPourPatterns` lit, et nulle part ailleurs.
        _noterLesNombres(seuils);

        // Seuils de détection — les champs sont en POINTS, la clé en FRACTION
        // (voir le chargement). Une valeur vide ou absurde retombe sur le défaut.
        const seuilRisque = document.getElementById('v2-seuil-risque');
        if (seuilRisque) {
            seuils.directionRisque = _pointsEnFraction(seuilRisque.value, defauts.directionRisque);
        }

        // Lot E3 (D0 point 2) : par le témoin commun (clé globale, inscrite à CLES_GLOBALES).
        const resultat = sauvegarderDonneesSelonMode('seuilsInterpretation', seuils, { geste: GESTE_SEUILS });
        rendreExemplesAxeBarres();   // Les exemples de l'axe portent ces seuils.
        return resultat;
    }

    // =========================================================================
    // #1424 (30 déc. 2026) : LES NOMBRES DES CONSTATS, dans des phrases à trous
    // =========================================================================

    /** Le champ de chaque nombre de `Constats.BORNES`. */
    const CHAMPS_DES_NOMBRES = {
        travauxNonRemis: 'v2-constat-travaux',
        resultatsConcernes: 'v2-constat-resultats',
        resultatsRegardes: 'v2-pref-fenetre-patterns',
        ecartEnPoints: 'v2-constat-ecart',
        absences: 'v2-constat-absences',
        seancesRegardees: 'v2-constat-seances',
        seancesSansTrace: 'v2-constat-sans-trace'
    };

    function _montrerLesNombres(nombres) {
        Object.entries(CHAMPS_DES_NOMBRES).forEach(([nom, id]) => {
            const champ = document.getElementById(id);
            if (champ) champ.value = nombres[nom];
        });
        // Le concerné ne dépasse pas le regardé : le champ le sait, les flèches du clavier s'y arrêtent.
        const borner = (nom, max) => { const champ = document.getElementById(CHAMPS_DES_NOMBRES[nom]); if (champ) champ.max = max; };
        borner('resultatsConcernes', nombres.resultatsRegardes);
        borner('absences', nombres.seancesRegardees);
    }

    /** Lit les champs, ramène les nombres dans leurs bornes, les pose dans `seuils` et montre ce qui sera enregistré. */
    function _noterLesNombres(seuils) {
        const saisis = window.Constats.nombresRegles();
        Object.entries(CHAMPS_DES_NOMBRES).forEach(([nom, id]) => {
            const champ = document.getElementById(id);
            if (champ) saisis[nom] = champ.value;
        });
        const nombres = window.Constats.ajuster(saisis);
        seuils.nombreProductionsAnalyse = nombres.resultatsRegardes;
        const choisis = window.Constats.aEnregistrer(nombres);
        if (choisis) seuils.constats = choisis;
        else delete seuils.constats;
        _montrerLesNombres(nombres);
    }

    /** « Par standards » : l'écart du dernier résultat se compte en niveaux, le champ des points n'a rien à régler. */
    function _direLEcartSelonLaPratique() {
        const enPoints = document.getElementById('v2-constat-ecart-en-points');
        const enNiveaux = document.getElementById('v2-constat-ecart-en-niveaux');
        if (!enPoints || !enNiveaux) return;
        enPoints.hidden = window.listeEnParStandards();
        enNiveaux.hidden = !enPoints.hidden;
    }

    /** Lot E3 : les trois seuils d'interprétation reprennent ce qui est enregistré (le chargement le fait pareil). */
    function _remettreSeuilsInterpretationEnregistres() {
        const poser = (id, chemin) => {
            const champ = document.getElementById(id);
            if (champ) champ.value = Math.round(obtenirSeuil(chemin) * 100);
        };
        poser('v2-seuil-fragile', 'interpretation.acceptable');
        poser('v2-seuil-acceptable', 'interpretation.bon');
        poser('v2-seuil-bon', 'interpretation.excellent');
    }

    /** Toute la carte « Les constats » revient au départ : les phrases, la fenêtre et les trois seuils d'assiduité et de complétion. */
    function restaurerConstatsDefautV2() {
        const defauts = window.SEUILS_PAR_DEFAUT.interpretation;
        const poser = (id, valeur) => { const champ = document.getElementById(id); if (champ) champ.value = valeur; };
        poser('v2-seuil-fragile', Math.round(defauts.acceptable * 100));
        poser('v2-seuil-acceptable', Math.round(defauts.bon * 100));
        poser('v2-seuil-bon', Math.round(defauts.excellent * 100));
        _montrerLesNombres(window.Constats.ajuster({}));
        // Lot E3 : le message du geste ne suit qu'une écriture réussie.
        if (sauvegarderSeuilsV2()) notifications.succes('Constats : valeurs par défaut remises');
    }

    /** La sensibilité des flèches par critère a sa propre remise. En points, comme le champ ; la fraction est posée à l'écriture. */
    function restaurerSensibiliteFlechesDefautV2() {
        const seuilRisque = document.getElementById('v2-seuil-risque');
        if (seuilRisque) seuilRisque.value = _fractionEnPoints(window.SEUILS_PAR_DEFAUT.directionRisque);
        if (sauvegarderSeuilsV2()) notifications.succes('Sensibilité des flèches : valeur par défaut remise');
    }

    /**
     * Fraction stockée (0,10) → points affichés (10). Repli sur le défaut quand la
     * clé est absente ou illisible. Point unique de conversion à la lecture.
     */
    function _fractionEnPoints(fraction, defaut) {
        const f = parseFloat(fraction);
        return Math.round((f > 0 ? f : defaut) * 100);
    }

    /**
     * Points tapés (« 10 ») → fraction stockée (0,10). Point unique de conversion
     * à l'écriture. Arrondi à deux décimales : 7 / 100 rend 0.07, pas 0.07000000000000001.
     */
    function _pointsEnFraction(points, defaut) {
        const p = parseInt(points, 10);
        return p > 0 ? Math.round(p) / 100 : defaut;
    }

    // =========================================================================
    // NOTIFICATIONS
    // =========================================================================

    // =========================================================================
    // #1149, LOT 3a (24 oct. 2026) : LES CHAÎNES D'ÉTAPES
    // =========================================================================

    /**
     * La case suit la préférence AVANT toute écriture (#806 : `sauvegarderPreferencesV2` écrit tout le
     * panneau à chaque changement), puis les chaînes s'affichent ou non. Préférence absente : true.
     */
    function chargerChainesEtapes() {
        const afficher = obtenirPreference('afficherChainesEtapes') !== false;
        const caseChaines = document.getElementById('v2-pref-chaines-etapes');
        if (caseChaines) caseChaines.checked = afficher;
        appliquerChainesEtapes(afficher);
    }

    function appliquerChainesEtapes(afficher) {
        if (typeof ChaineEtapes !== 'undefined') ChaineEtapes.afficherToutes(afficher);
    }

    // =========================================================================
    // L'AXE DES BARRES A ET C DE L'APERÇU (30 oct. 2026)
    // =========================================================================

    /** Le choix suit la préférence sans l'écrire : sans geste, rien n'entre dans les réglages enregistrés. */
    /** Le côté où « Optimiser l'espace » range les palettes (1.276, lot B) : à droite par défaut. */
    function chargerCotePalettes() {
        const cotePalettes = document.getElementById('v2-pref-cote-palettes');
        if (cotePalettes) cotePalettes.value = obtenirPreference('cotePalettes') === 'gauche' ? 'gauche' : 'droite';
    }

    function chargerAxeBarres() {
        const mode = obtenirPreference('axeBarresApercu');
        document.querySelectorAll('input[name="v2-axe-barres"]').forEach((choix) => {
            choix.checked = choix.value === mode;
        });
        if (!document.querySelector('input[name="v2-axe-barres"]:checked')) {
            const defaut = document.getElementById('v2-axe-barres-proportionnel');
            if (defaut) defaut.checked = true;
        }
        rendreExemplesAxeBarres();
    }

    /** La petite barre de chaque choix, sur les seuils enregistrés. */
    function rendreExemplesAxeBarres() {
        if (typeof window.genererExempleAxeBarre !== 'function') return;
        document.querySelectorAll('[data-exemple-axe]').forEach((exemple) => {
            exemple.innerHTML = window.genererExempleAxeBarre(exemple.dataset.exempleAxe);
        });
    }

    /**
     * Son propre geste, hors de `sauvegarderPreferencesV2` : celle-ci écrit tout le panneau à chaque
     * changement (#806), et poserait le défaut dans les réglages au premier clic sur une case voisine.
     * @returns {Promise<boolean>}
     */
    async function sauvegarderAxeBarresV2() {
        const choix = document.querySelector('input[name="v2-axe-barres"]:checked');
        if (!choix) return false;
        const ecrit = definirPreference('axeBarresApercu', choix.value) !== false;
        await ecrireEtAnnoncer('preferencesUtilisateur', async () => ecrit, { geste: GESTE_PREFERENCES });
        if (!ecrit && window.temoinEnregistrement) {
            window.temoinEnregistrement.nonEnregistre('le navigateur a refusé l\'écriture.', GESTE_PREFERENCES, 'preferencesUtilisateur');
        }
        return ecrit;
    }

    // =========================================================================
    // LA RÉPONSE DU GROUPE (30 oct. 2026) : les seuils, ce qu'ils donnent, puis le choix d'activer
    // =========================================================================

    const NOM_DE_LA_SOURCE = {
        'sous-la-ligne': 'note du cours à ce jour sous ton seuil',
        'sous-la-ligne-fondation': 'note du cours à ce jour sous ton seuil et critère de fondation en difficulté',
        'sous-la-ligne-cible': 'note du cours à ce jour sous ton seuil et cible en difficulté persistante',   // #1421, « Par standards »
        'persistante': '«\u00a0Difficulté persistante\u00a0», note au-dessus de ton seuil',
        'persistante-avant-la-note': '«\u00a0Difficulté persistante\u00a0», avant la note du cours',
        'diagnostic': 'signalement diagnostique',
        'non-participation': '«\u00a0Non-participation\u00a0»'
    };
    const NOM_DU_NIVEAU = { 1: 'Niveau 1 · Universel', 2: 'Niveau 2 · Préventif', 3: 'Niveau 3 · Intensif' };

    /** Chaque retour au panneau repart des seuils : la répartition ne s'affiche qu'au geste. */
    function chargerReponseDuGroupe() {
        const zone = document.getElementById('v2-seuils-donnent');
        if (zone) {
            zone.hidden = true;
            zone.innerHTML = '';
        }
        const sousTitre = document.getElementById('v2-seuils-donnent-sous-titre');
        if (sousTitre) sousTitre.textContent = 'Pose d\'abord tes seuils, puis clique sur «\u00a0Voir ce que mes seuils donnent\u00a0».';
        const choix = document.getElementById('v2-pref-reponse-groupe');
        if (choix) {
            choix.checked = obtenirPreference('afficherReponseDuGroupe') === true;
            // Déjà activée, elle doit pouvoir s'éteindre sans autre geste.
            choix.disabled = !choix.checked;
        }
    }

    /** Le geste « Voir ce que mes seuils donnent » : aucun calcul à l'ouverture du panneau, aucun seuil proposé. */
    function voirCeQueMesSeuilsDonnentV2() {
        const zone = document.getElementById('v2-seuils-donnent');
        if (!zone || typeof window.ceQueTesSeuilsDonnent !== 'function') return;
        const r = window.ceQueTesSeuilsDonnent();
        const sousTitre = document.getElementById('v2-seuils-donnent-sous-titre');
        if (sousTitre) sousTitre.textContent = window.phraseDuSeuilDuGroupe(r);
        const tuiles = [1, 2, 3].map((n) => `
            <div class="seuils-donnent-niveau">
                <span class="u-texte-petit text-muted">${NOM_DU_NIVEAU[n]}</span>
                <strong class="seuils-donnent-compte">${r.comptes[n]}</strong>
                <span class="u-texte-petit text-muted">${r.classes ? `${formaterPourcentage(Math.round(r.parts[n]))} du groupe` : '—'}</span>
                ${r.signauxSansNote[n] ? `<span class="u-texte-petit text-muted">${r.signauxSansNote[n] > 1 ? `+ ${r.signauxSansNote[n]} signalé·es avant leur note` : '+ 1 signalé·e avant sa note'}</span>` : ''}
            </div>`).join('');
        const sources = [3, 2].flatMap((n) => Object.entries(r.sources[n])
            .map(([motif, compte]) => `<li>Niveau ${n}\u00a0: ${compte}, ${NOM_DE_LA_SOURCE[motif]}</li>`));
        const { haut, bas } = r.sensibilite;
        zone.innerHTML = `
            <div class="seuils-donnent-niveaux">${tuiles}</div>
            ${r.enAttente > 0 ? `<p class="u-texte-petit">${window.phraseHorsDesPourcentages(r.enAttente)}</p>` : ''}
            <div class="u-texte-petit">
                <strong>D'où viennent les niveaux 2 et 3</strong>
                <ul class="seuils-donnent-sources">${sources.join('') || '<li>Aucun.</li>'}</ul>
            </div>
            <p class="u-texte-petit"><strong>Sensibilité de ton seuil.</strong> Si ton seuil était à ${formaterPourcentage(haut.seuil)}, ${haut.dePlus} ${window.pluriel(haut.dePlus, 'étudiant·e de plus serait', 'étudiant·es de plus seraient')} aux niveaux 2 ou 3\u00a0; à ${formaterPourcentage(bas.seuil)}, ${bas.deMoins} de moins.</p>
            <p class="text-muted u-texte-petit">Tu peux changer tes seuils\u00a0: fais-le pour ce qu'ils disent d'un travail suffisant, pas pour obtenir une autre répartition.</p>`;
        zone.hidden = false;
        const choix = document.getElementById('v2-pref-reponse-groupe');
        if (choix) choix.disabled = false;
    }

    /** Son propre geste, comme l'axe des barres : `sauvegarderPreferencesV2` écrirait le défaut au premier clic voisin. */
    async function sauvegarderReponseDuGroupeV2() {
        const choix = document.getElementById('v2-pref-reponse-groupe');
        if (!choix) return false;
        const ecrit = definirPreference('afficherReponseDuGroupe', choix.checked) !== false;
        await ecrireEtAnnoncer('preferencesUtilisateur', async () => ecrit, { geste: GESTE_PREFERENCES });
        if (!ecrit && window.temoinEnregistrement) {
            window.temoinEnregistrement.nonEnregistre('le navigateur a refusé l\'écriture.', GESTE_PREFERENCES, 'preferencesUtilisateur');
        }
        return ecrit;
    }

    // =========================================================================
    // 🆕 BETA 96.1 : ANIMATION DES POINTS DU TABLEAU DE BORD
    // =========================================================================

    /**
     * Active ou désactive l'animation des points dans les barres du tableau de bord
     * @param {boolean} activer - true pour activer, false pour désactiver
     */
    function appliquerAnimationPoints(activer) {
        if (activer) {
            document.body.classList.remove('animation-points-desactivee');
        } else {
            document.body.classList.add('animation-points-desactivee');
        }
    }

    // =========================================================================
    // EXPORTS GLOBAUX
    // =========================================================================

    window.initialiserPreferencesV2 = initialiserPreferencesV2;
    window.sauvegarderPreferencesV2 = sauvegarderPreferencesV2;
    window.sauvegarderSeuilsV2 = sauvegarderSeuilsV2;
    window.sauvegarderAxeBarresV2 = sauvegarderAxeBarresV2;
    window.voirCeQueMesSeuilsDonnentV2 = voirCeQueMesSeuilsDonnentV2;
    window.sauvegarderReponseDuGroupeV2 = sauvegarderReponseDuGroupeV2;
    window.restaurerConstatsDefautV2 = restaurerConstatsDefautV2;
    window.restaurerSensibiliteFlechesDefautV2 = restaurerSensibiliteFlechesDefautV2;
    // 🆕 BETA 96.1 : Animation des points
    window.appliquerAnimationPoints = appliquerAnimationPoints;

    // =========================================================================
    // INITIALISATION AU CHARGEMENT
    // =========================================================================

    // Beta 99.30 : db-ready est dispatché sur window (db.js), pas sur document.
    // Et le flag global est window.dbReady (pas db.isReady). Sans ce fix,
    // initialiserPreferencesV2 n'était jamais appelée au démarrage et la pref
    // animationPoints=false n'était pas appliquée jusqu'à l'ouverture du panneau.
    // #414 (8 août 2026) : site déjà correct, passé au portillon commun sans
    // changement de sémantique. Le commentaire ci-dessus a d'ailleurs documenté
    // dès la Beta 99.30 les DEUX pièges que l'audit a retrouvés ailleurs
    // (cible `document`, drapeau `db.isReady`) — mais dans un commentaire local,
    // que ni `preferences.js` ni `donnees-v2.js` n'ont jamais lu. Un portillon
    // partagé porte la connaissance là où elle s'applique.
    function _initSiPret() {
        window.auDbPret(initialiserPreferencesV2);
    }
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', _initSiPret);
    } else {
        _initSiPret();
    }


})();
