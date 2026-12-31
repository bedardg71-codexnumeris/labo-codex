/**
 * TABLEAU DE NOTATION — l'écran (lot 1, 9 nov. 2026)
 *
 * Plan : `plans de travail/PLAN-2026-11-09-tableau-de-notation.md` ; ébauches `EBAUCHE-2026-11-09-tableau-*.dc.html`.
 * Une seconde vue des MÊMES évaluations, dans sa propre sous-section, Évaluation › Tableau de notation, depuis le
 * 11 nov. 2026 (Grégoire, 7 h 33 : il n'avait pas vu la bascule « Liste | Tableau de notation » du lot 1). Élèves en lignes, productions en colonnes, la note en bout de ligne. On y saisit, au toucher ou au
 * clavier, ce que la pratique demande : un niveau (standards), acceptable ou non (spécifications). Une copie évaluée
 * avec une grille s'y lit et s'ouvre au toucher ; elle ne s'y modifie pas.
 *
 * LA NOTE vient de `simulerIndices` (la source de l'export des résultats) ; « retenue » vient du détail de la note des
 * standards (`details.portfolio.artefactsRetenus`, la terminale) ; les comptes par type et le jugement d'une copie avec
 * grille, de l'instance des spécifications configurée comme la pratique (deux de ses méthodes internes,
 * `_compterTravauxAcceptables` et `_estTravailAcceptable`, lues sans écrire). Aucune règle de note n'est recopiée ici.
 *
 * MOTS DE L'ÉCRAN : VALIDÉS par Grégoire, mot pour mot (9 nov. 2026, 15 h 38 à 15 h 40), réunis dans `MOTS` ; le banc les
 * exige (tests/unit/tableau-notation-1.test.js, bloc F). L'infobulle `valeurChangee` l'a été à 16 h 20, avec son ajout.
 * Données et écriture pure : `tableau-notation-donnees.js`.
 */
(function () {
    'use strict';

    const MOTS = Object.freeze({
        titre: 'Tableau de notation',
        intro: 'Saisis le résultat de chaque production, qu’elle ait été évaluée ici ou ailleurs. La note de chaque étudiant·e se construit dans la dernière colonne, selon les réglages de ta pratique.',
        avis: 'Un résultat saisi ici compte dans la note, mais il n’a pas de critères : il ne donne ni forces, ni défis, ni rétroaction par critère.',
        annuler: 'Annuler',
        // Validée par Grégoire, mot pour mot (9 nov. 2026, 16 h 20) — l'échelle a changé depuis la saisie ; l'infobulle et le lecteur d'écran disent la même phrase.
        valeurChangee: (valeur) => `L’échelle a changé depuis la saisie : ce résultat compte encore pour ${valeur}. Ressaisis le niveau pour prendre la valeur d’aujourd’hui.`,
        exporter: 'Exporter la synthèse (CSV)',   // le bouton de Suivi › Groupe, repris tel quel (consigne)
        reglages: 'Réglages de la pratique',      // le lien du profil (pratiques-gestion.js, `ouvrirReglagesPratique`), repris tel quel
        eleve: 'Étudiant·e',
        noteProvisoire: 'Note provisoire',
        noteFinale: 'Note finale',
        enAttente: 'en attente de résultats',
        // Validée par Grégoire, mot pour mot (9 nov. 2026, 17 h 48) : la ligne de légende du signe « ≠ », quand une case le porte
        // (au doigt sur l'iPad, l'infobulle au survol ne se lit pas).
        legendeValeurChangee: '≠ : l’échelle a changé depuis la saisie. Ressaisis le niveau pour prendre la valeur d’aujourd’hui.',
        nonCalculable: 'non calculable',
        aSaisir: 'à saisir',
        avecGrille: 'évaluée avec une grille ; toucher pour l’ouvrir',
        aucunePratique: 'Ce groupe-cours n’a pas de pratique de notation. Choisis-en une dans Conception › Pratiques : le tableau suivra ses réglages.',
        autreFamille: 'Le tableau de notation sert aux pratiques par niveaux (cumulatives ou hybrides) et par spécifications. Pour la pratique de ce groupe-cours, la Liste reste la vue de tes évaluations.',
        /* UNE CUMULATIVE QUI N'INSCRIT PAS EN POINTS (2 déc. 2026, cas vécu par un testeur). Textes posés par Cowork, à
           relire par Grégoire sur l'aperçu. Le geste n'est dit que s'il est possible : quand le groupe a déjà des résultats,
           l'inscription est figée (le verrou de l'écran simple) et la phrase du geste serait fausse. Les titres entre
           guillemets sont ceux de l'écran simple (`VueSimple.MOTS.inscription`), lus, jamais recopiés. */
        cumulativeSansPoints: 'Le tableau sert aux pratiques dont les résultats s’inscrivent en points ou en niveaux. Dans la pratique de ce groupe-cours, ils viennent de tes évaluations avec une grille : la Liste reste leur vue.',
        cumulativeSansPointsGeste: (enPoints, titre) => `Pour inscrire tes résultats au tableau, ouvre la fiche de la pratique et choisis « ${enPoints} » sous « ${titre} ».`,
        aucunEleve: 'Aucun·e étudiant·e dans ce groupe-cours. Ajoute ta liste dans Cadre › Trimestre pour remplir le tableau.',
        // Validé par Grégoire le 6 déc. 2026, texte inchangé (fermer la notation, point 12 ; mot du 4 déc.) — lu par l'enseignant·e. La troisième phrase est ajoutée :
        // une production n'entre au tableau que si la case « Consignes transmises » est cochée pour le groupe-cours
        // (`_assignee`), et le message ne le disait pas. Les deux premières phrases ne changent pas.
        typeAbsent: 'sans type',
        sansType: (n, noms, types) => `${n > 1 ? 'Ces productions n’entrent' : 'Cette production n’entre'} pas dans la note : ${noms}. Ta pratique compte seulement ces types : ${types}. Change le type de la production, ou ajoute-le à ta pratique.`,
        aucuneProduction: 'Aucune production n’entre dans la note de ta pratique. Crée tes productions dans Conception › Productions. Une production entre au tableau quand la case « Consignes transmises » de cette production est cochée pour ce groupe-cours.',
        sansEchelle: 'Ni tes productions ni ta pratique n’ont d’échelle dont les niveaux portent une valeur : aucun niveau ne peut être saisi.',
        legendeStd: ['Plein : compte dans la note', 'Contour : évaluée, non retenue', 'Pointillé : à saisir', 'Point : évaluée avec une grille'],
        legendeSpe: ['✓ Acceptable', '✗ Non acceptable', 'Pointillé : à saisir', 'Point : évaluée avec une grille'],
        aideStd: 'Touche une case pour choisir le niveau. Au clavier : la lettre du niveau, Retour arrière pour vider, les flèches pour se déplacer.',
        aideSpe: 'Touche une case pour choisir le résultat. Au clavier : A ou N, Retour arrière pour vider, les flèches pour se déplacer.',
        // Le raccourci du poste (Cowork, 9 nov. 2026, 16 h 21) : ⌘Z sur Mac et iPad, Ctrl+Z ailleurs ; le reste de la phrase validée ne bouge pas.
        annulerAuClavier: (raccourci) => `${raccourci} annule le dernier geste.`,
        palierEchec: 'palier d’échec',
        /* EN POINTS, ET LA REPRISE À DEUX RÉSULTATS (29 nov. 2026, lot « la vue simple note aussi en points »). Textes posés
           par Cowork, à relire par Grégoire : `reglePoints`, `horsBornes`, `modifier`, `inscrireReprise`, `deuxResultats`.
           PROPOSÉ par Claude Code, à relire : `aidePoints`, `sansPoints`, `legendeReprise`, `repriseInscrite`, `fermer`, `sur`. */
        reglePoints: 'La note additionne les points de toutes les productions évaluées.',
        horsBornes: (sur) => `Le résultat doit être entre 0 et ${sur}.`,
        modifier: 'Modifier ce résultat',
        // Amendement 6 (29 nov. 2026, textes posés par Cowork, à relire) : une case à deux résultats dit lequel on modifie.
        modifierPremier: 'Modifier le premier résultat',
        modifierReprise: 'Modifier la reprise',
        inscrireReprise: 'Inscrire une reprise',
        deuxResultats: (premier, reprise) => `Premier résultat : ${premier}. Reprise : ${reprise}.`,
        sur: (points, total) => `${points} sur ${total}`,
        aidePoints: 'Touche une case pour écrire le résultat de la production. Au clavier : un chiffre pour écrire, Retour arrière pour vider, les flèches pour se déplacer.',
        sansPoints: 'Cette production n’a pas encore de points. Touche son titre pour lui donner des points.',
        // Validé par Grégoire le 6 déc. 2026, texte inchangé (mot du 4 déc.) (fiches de la notation, point 4, #483) — lu par l'enseignant·e, sous le titre d'une
        // colonne du tableau d'une pratique cumulative. Mention de Grégoire. Le calcul donne le poids de 1 à une
        // production dont la pondération est vide (E1, 28 oct.) ; le tableau la montrait comme hors de la note.
        poidsDeUn: 'compte pour 1 tant que la pondération est vide',
        legendeReprise: '↻ : une reprise est inscrite. Touche la case pour voir les deux résultats.',
        repriseInscrite: 'une reprise est inscrite',
        fermer: 'Fermer',
        /* LE MENU AU TOUCHER (28 déc. 2026, demande de Grégoire : un toucher ne change plus une note ; il ouvre un menu,
           et remplacer ou retirer un résultat qui existe se confirme). Validés par Grégoire le 28 déc. 2026 (9 h 22), avec la
           saisie directe au clavier, les points inchangés et le menu au bas de l'écran :
           `retirerCeResultat`, `remplacerPar`, `retirerQuestion`, `remplacer`, `retirer`, `neRienChanger`. `aideStd` et
           `aideSpe` disent maintenant « choisir » au lieu de « changer ». */
        retirerCeResultat: 'Retirer ce résultat',
        remplacerPar: (avant, apres) => `Remplacer « ${avant} » par « ${apres} » ?`,
        retirerQuestion: (avant) => `Retirer le résultat « ${avant} » ?`,
        remplacer: 'Remplacer',
        retirer: 'Retirer',
        neRienChanger: 'Ne rien changer',
        // LE REÇU D'UN GESTE DU MENU (28 déc. 2026, demande de Grégoire : « Annuler » à proximité du geste). Validés par
        // Grégoire le 28 déc. 2026 (10 h 59) : `recuInscrit`, `recuRemplace`, `recuRetire`. Les noms entre guillemets sont lus
        // dans l'échelle de l'utilisateur (`_motDeLaValeur`) : aucun niveau n'est écrit ici.
        recuInscrit: (apres) => `Résultat inscrit : « ${apres} ».`,
        recuRemplace: (avant, apres) => `« ${avant} » remplacé par « ${apres} ».`,
        recuRetire: (avant) => `Résultat « ${avant} » retiré.`,
        /* NIVEAU OU NOTE CHIFFRÉE (20 déc. 2026). Mots de Grégoire (8 h 57 : « une simple option d'affichage : niveau ou
           note chiffrée » ; 9 h 03 : un niveau est aussi une note, il n'est simplement pas chiffré ; « Afficher : Niveau |
           Note chiffrée » accepté). `noteChiffreeDite` (ce que le lecteur d'écran lit d'une case) est PROPOSÉ. */
        afficher: 'Afficher :',
        afficherNiveau: 'Niveau',
        afficherNoteChiffree: 'Note chiffrée',
        noteChiffreeDite: (niveau, note) => `${niveau}, ${note} sur 100`
    });

    /** Le tableau est-il à l'écran ? Dans la vue simple (sa présentation), ou dans sa sous-section de la vue étendue. */
    function _estAffiche() {
        return !!_presentation || (typeof sousSectionActive !== 'undefined' && sousSectionActive === 'evaluations-tableau');
    }
    /* LA VUE SIMPLE (lot « Vue simple », 9 nov. 2026) : le même tableau, monté dans un autre hôte, avec une présentation
       qui ne nomme rien qui n'existe pas dans les données de l'utilisateur (règle arrêtée par Grégoire). La présentation
       est donnée par `vue-simple.js` (`afficherDans`) ; sans elle, rien ne change : les mots validés restent ceux de `MOTS`. */
    let _presentation = null;
    let _ecoutesCommunes = false;
    let _dernierGeste = null;   // « Annuler » : le dernier geste écrit par le tableau, dans ce trimestre
    let _minuteurIndices = null;
    // En points : la case qu'on écrit (`{ da, production, pour: 'modifier' | 'reprise', initial }`) ; la case dont le panneau
    // est ouvert (`{ da, production, pour }` : le choix « Modifier » / « Inscrire une reprise », puis, en niveaux, le choix
    // du niveau) ; la phrase que l'écran dit après une saisie refusée.
    let _saisie = null;
    let _panneau = null;
    // Le reçu d'un geste du menu (`{ da, production, phrase }`) : ce qui vient d'être écrit, avec « Annuler », au bas de l'écran.
    let _recu = null;
    let _messageSaisie = '';
    const DELAI_INDICES_MS = 1200;

    /* NIVEAU OU NOTE CHIFFRÉE (Grégoire, 20 déc. 2026) : ses notes finales faites, il recopie dans Léa la note chiffrée de
       chaque production. Le tableau n'en montrait que le niveau. La bascule « Afficher : Niveau | Note chiffrée » change ce
       que les cases MONTRENT, rien de ce qu'elles valent : la note chiffrée est celle que la copie porte déjà
       (`noteFinale` : le calcul de la grille, ou la valeur du niveau saisi ici), au dixième (#1076). Pratiques par niveaux
       de la vue étendue seulement : en points, la case montre déjà un nombre ; en spécifications, le résultat n'est pas
       chiffré ; la vue simple garde ses mots. Le choix est une préférence d'interface de l'appareil (hors `db`, hors
       trimestre, du genre de `laboCodex.vue`) ; dans la démo il vaut pour la visite (le confinement de la démo). */
    const CLE_AFFICHAGE = 'laboCodex.tableauNotationAffichage';
    const NIVEAU = 'niveau';
    const NOTE_CHIFFREE = 'chiffree';
    let _affichage = null;   // lu au premier besoin

    function _affichageChoisi() {
        if (_affichage) return _affichage;
        let lu = null;
        try { lu = window.localStorage.getItem(CLE_AFFICHAGE); } catch (e) { /* stockage refusé : le niveau */ }
        _affichage = lu === NOTE_CHIFFREE ? NOTE_CHIFFREE : NIVEAU;
        return _affichage;
    }

    /** La bascule s'offre-t-elle dans ce tableau ? Par niveaux (ni points, ni spécifications), en vue étendue. */
    function _basculeOfferte(ctx) {
        return ctx.famille === 'STD' && !ctx.points && !_presentation;
    }

    function _enNoteChiffree(ctx) {
        return _basculeOfferte(ctx) && _affichageChoisi() === NOTE_CHIFFREE;
    }

    const D = () => window.TableauNotationDonnees;
    const esc = (t) => echapperHtml(t == null ? '' : String(t));

    /* ============================== LE CONTEXTE ============================== */

    function _productionsTriees(liste) {
        const rang = (p) => [Number(p.numero) || 0, String(p.dateEcheance || ''), String(p.titre || '')];
        return liste.slice().sort((a, b) => {
            const x = rang(a), y = rang(b);
            return (x[0] - y[0]) || x[1].localeCompare(y[1]) || x[2].localeCompare(y[2], 'fr');
        });
    }

    /** Assignée au groupe-cours actif (une production propre à un autre groupe n'y est pas). */
    function _assignee(production, gcId) {
        if (typeof obtenirEcheanceEffective !== 'function') return true;
        return obtenirEcheanceEffective(production, gcId).assignee;
    }

    function _productionsStd(productions, config) {
        const terminale = window.identifierProductionTerminale(productions);
        const terminalId = terminale ? terminale.id : null;
        const pool = window.obtenirArtefactsIdsPoolStd(productions, terminalId, config);
        // Vue simple : une production marquée « ne compte pas » (le champ `productionsExclues` de la pratique) RESTE une
        // colonne ; elle est seulement marquée. En vue étendue, rien ne change : elle n'est pas au tableau.
        const avecExclues = (_presentation && _presentation.colonnesQuiNeComptentPas)
            ? window.obtenirArtefactsIdsPoolStd(productions, terminalId, Object.assign({}, config, { productionsExclues: [] })) : pool;
        const hors = new Set(avecExclues.filter(id => !pool.includes(id)));
        return { liste: productions.filter(p => avecExclues.includes(p.id) || p.id === terminalId), terminalId, hors };
    }

    function _productionsSpe(productions, types) {
        return productions.filter(p => types.some(t => window.productionEstDuType(p, t)));
    }

    function _instanceSpe(config) {
        const norme = window.normaliserConfigurationSpecifications(config);
        if (!Array.isArray(norme.typesTravaux) || !Array.isArray(norme.tableBundles)) return null;
        const inst = new window.PratiquePanSpecifications();
        inst.configurerPratique(config);   // traduit lui-même `forfaits` → `tableBundles` (#708)
        return inst;
    }

    function _etudiants() {
        const tous = (typeof obtenirEtudiantsCoursActif === 'function') ? obtenirEtudiantsCoursActif() : [];
        const exclu = (e) => typeof window.estEtudiantExclu === 'function' && window.estEtudiantExclu(e);
        return tous.filter(e => e && e.da && !exclu(e))
            .sort((a, b) => String(a.nom || '').localeCompare(String(b.nom || ''), 'fr') || String(a.prenom || '').localeCompare(String(b.prenom || ''), 'fr'));
    }

    function _contexteDeBase() {
        const designation = (typeof designerPratiqueActive === 'function') ? designerPratiqueActive() : { etat: 'aucune' };
        if (designation.etat !== 'ok') return { etat: 'aucune-pratique' };
        const pratique = window.obtenirPratiqueParId(designation.id);
        const famille = pratique && typeof pratique.obtenirCode === 'function' ? pratique.obtenirCode() : null;
        const cibles = _contexteDesCibles(designation);
        if (cibles) return cibles;
        const donnees = designation.donnees || {};
        const config = (typeof obtenirConfigPratiqueActive === 'function' ? obtenirConfigPratiqueActive() : null) || {};
        // Une pratique cumulative (code SOM) n'a de tableau que si elle est en points ; toute autre garde le message « autre famille ».
        const reglages = _reglagesDeLInscription(donnees, config, famille);
        if (D().FAMILLES_DU_TABLEAU.indexOf(famille) < 0 && !reglages.points) {
            return { etat: 'autre-famille', cumulativeSansPoints: _cumulativeSansPoints(designation, famille) };
        }
        return {
            etat: 'ok', famille, pratiqueId: designation.id, pratiqueNom: donnees.nom || '',
            points: reglages.points, repriseOfferte: reglages.repriseOfferte, repriseCompte: reglages.repriseCompte,
            config,
            echelle: famille === 'STD' ? (_utilisable(window.construireConfigComplete(donnees).echelle) || _echelleParId(ID_ECHELLE_DE_DEPART)) : null
        };
    }

    /**
     * Une cumulative qui a une fiche (une entrée de bibliothèque) et n'inscrit pas en points (2 déc. 2026) : le message le
     * dit, avec le geste pour en sortir tant que l'inscription n'est pas figée (`VueSimpleDonnees.aDesResultats`, le verrou
     * de l'écran simple). null pour toute autre pratique : son message ne change pas.
     * @returns {?{pratiqueId: string, figee: boolean}}
     */
    function _cumulativeSansPoints(designation, famille) {
        const VSD = window.VueSimpleDonnees;
        if (famille !== 'SOM' || !designation.donnees || !VSD) return null;
        const groupes = db.getSync(cle('groupesCours'), []) || [];
        const evaluations = db.getSync(cle('evaluationsSauvegardees'), []) || [];
        return { pratiqueId: designation.id, figee: VSD.aDesResultats(designation.donnees, groupes, evaluations) };
    }

    /**
     * Comment la pratique inscrit un résultat (29 nov. 2026). EN POINTS : elle le dit elle-même (`configuration.inscription`).
     * LA REPRISE À DEUX RÉSULTATS : en vue simple seulement, quand la règle de déduction dit que la pratique offre des
     * reprises (`hybrideParReprises`, registre) ; son réglage dit quel résultat compte ensuite.
     */
    function _reglagesDeLInscription(donnees, config, famille) {
        const c = Object.assign({}, config, donnees.configuration || {});
        const deduite = (_presentation && typeof familleDeduiteDeLaPratiqueActive === 'function') ? familleDeduiteDeLaPratiqueActive() : null;
        return {
            // « En points » ne se lit que pour une pratique qui cumule (2 déc. 2026) : le champ peut rester sur une pratique
            // dont le type a été changé dans la fiche (par spécifications), et son tableau garde alors ses cases d'avant.
            points: c.inscription === 'points' && (famille === 'SOM' || famille === 'STD'),
            repriseOfferte: !!(deduite && deduite.hybrideParReprises),
            repriseCompte: c.repriseCompte === 'reprise' ? 'reprise' : 'meilleur'
        };
    }

    /**
     * « Par standards » (lot 2, 21 nov. 2026) : la famille `cibles` de la désignation (le type rangé, normalisé) ; les cibles
     * en colonnes, dessinées par js/tableau-cibles.js. VUE SIMPLE (21 nov. 2026, à l'essai) : une présentation qui l'accepte
     * (`cibles`) reçoit le tableau des cibles, allégé (`presentation` dans le contexte) ; une présentation qui ne le déclare
     * pas garde le message « autre famille », comme avant. null pour toute autre famille.
     */
    function _contexteDesCibles(designation) {
        if (designation.famille !== 'cibles' || !window.TableauCibles) return null;
        if (_presentation && !_presentation.cibles) return null;
        const donnees = designation.donnees || {};
        return { etat: 'cibles', pratiqueId: designation.id, pratiqueNom: donnees.nom || '', donnees, presentation: _presentation || null };
    }

    /* L'ÉCHELLE RETENUE (consigne du lot, 9 nov. 2026) : celle de la production si elle en a une, sinon celle de la
       pratique, sinon l'échelle de départ du trimestre (`ECHELLE_IDME_DEPART`, celle de l'utilisateur : aucun niveau
       n'est écrit ici). Une échelle sans niveau saisissable ne retient rien : on passe à la suivante. */
    const ID_ECHELLE_DE_DEPART = 'ECHELLE_IDME_DEPART';

    /** La même forme pour les deux gisements (`echellesTemplates` : id, nom ; la pratique : echelle_id, echelle_nom). */
    function _utilisable(echelle) {
        if (!echelle || D().niveauxSaisissables(echelle).length === 0) return null;
        return { id: echelle.id || echelle.echelle_id || null, echelle_nom: echelle.nom || echelle.echelle_nom || '', niveaux: echelle.niveaux };
    }

    function _echelleParId(id) {
        return (id && typeof obtenirEchelleResolue === 'function') ? _utilisable(obtenirEchelleResolue(id)) : null;
    }

    function _echelleDe(ctx, productionId) {
        if (ctx.famille !== 'STD') return null;
        if (!ctx.echelles) ctx.echelles = new Map();
        if (!ctx.echelles.has(productionId)) {
            const production = ctx.productions.find(p => p.id === productionId);
            ctx.echelles.set(productionId, _echelleParId(production && production.echelleId) || ctx.echelle);
        }
        return ctx.echelles.get(productionId);
    }

    function _cycleDe(ctx, productionId) {
        return D().cycleDeLaFamille(ctx.famille, _echelleDe(ctx, productionId));
    }

    /** Les productions assignées au groupe-cours actif, hors diagnostiques (`ProductionDiagnostique`). */
    function _productionsDuGroupe() {
        const gcId = (db.getSync('groupeCoursActif', null) || {}).id || null;
        const brutes = (obtenirDonneesSelonMode('productions') || []).filter(p => p && _assignee(p, gcId));
        return window.ProductionDiagnostique ? window.ProductionDiagnostique.filtrerProductions(brutes) : brutes;
    }

    function _completerProductions(ctx) {
        const productions = _productionsDuGroupe();
        if (ctx.famille === 'STD') {
            const r = _productionsStd(productions, ctx.config);
            ctx.productions = _productionsTriees(r.liste);
            ctx.terminalId = r.terminalId;
            ctx.hors = r.hors;
            return;
        }
        if (ctx.famille === 'SOM') {
            // Cumulative en points : chaque production du groupe est une colonne (un dossier « portfolio » n'en est pas une).
            ctx.productions = _productionsTriees(productions.filter(p => p.type !== 'portfolio'));
            ctx.terminalId = null;
            ctx.hors = new Set();
            ctx.types = [];
            return;
        }
        ctx.speInstance = _instanceSpe(ctx.config);
        ctx.types = ctx.speInstance ? ctx.speInstance.config.typesTravaux : [];
        ctx.bundles = ctx.speInstance ? ctx.speInstance.config.tableBundles : [];
        ctx.productions = _productionsTriees(_productionsSpe(productions, ctx.types));
        ctx.sansType = productions.filter(p => p.type !== 'portfolio' && !ctx.productions.includes(p));
    }

    function construireContexte() {
        const ctx = _contexteDeBase();
        if (ctx.etat === 'cibles') {
            // Les rangées et l'origine d'un niveau (lot 2 « Par standards ») : les mêmes étudiant·es, les productions du groupe
            // (un portfolio conteneur n'est pas une trace : ce sont ses artefacts).
            ctx.etudiants = _etudiants();
            ctx.productions = _productionsTriees(_productionsDuGroupe().filter(p => p.type !== 'portfolio'));
            return ctx;
        }
        if (ctx.etat !== 'ok') return ctx;
        _completerProductions(ctx);
        ctx.etudiants = _etudiants();
        ctx.evaluations = obtenirDonneesSelonMode('evaluationsSauvegardees') || [];
        ctx.echelles = new Map();
        if (ctx.famille === 'STD' && !ctx.points && ctx.productions.length && !ctx.productions.some(p => _cycleDe(ctx, p.id).length > 1)) ctx.etat = 'sans-echelle';
        else if (!ctx.etudiants.length) ctx.etat = 'aucun-eleve';
        else if (!ctx.productions.length) ctx.etat = 'aucune-production';
        return ctx;
    }

    /* ============================== UNE RANGÉE ============================== */

    /** Les productions qui comptent pour cet élève, et sa note : la source de l'export (`simulerIndices`). */
    function _resultatEleve(da, ctx) {
        const r = (typeof simulerIndices === 'function') ? simulerIndices(da, ctx.pratiqueId) : null;
        const constructible = !!(r && r.noteConstructible);
        // #1076 (8 déc. 2026) : la note au dixième (`arrondirNoteAuDixieme`, la règle unique).
        const res = { note: constructible ? arrondirNoteAuDixieme(r.P) : null, cause: r ? r.causeNonConstructible : null, comptent: new Set(), detail: '' };
        const ids = new Set(ctx.productions.map(p => p.id));
        res.aDesCopies = ctx.evaluations.some(e => e && e.etudiantDA === da && ids.has(e.productionId));
        if (ctx.famille === 'STD') _completerStd(res, r && r.details, ctx);
        else if (ctx.famille === 'SOM') _completerSom(res, da, ctx);
        else _completerSpe(res, da, ctx);
        _appliquerNoteRetenue(res, da, constructible ? r.P : null);
        return res;
    }

    /**
     * La note retenue (Grégoire, 8 déc. 2026, 17 h 14) : le tableau prend la note fixée par l'enseignant·e, marquée,
     * la note calculée à côté (dans la case, sous la note). Rien n'est écrit. Mots PROPOSÉS.
     */
    function _appliquerNoteRetenue(res, da, calculee) {
        const etat = window.NoteRetenue ? window.NoteRetenue.pour(da, calculee) : null;
        if (!etat || !etat.retenue) return;
        res.noteCalculee = res.note;
        res.note = etat.note;
        res.retenue = true;
        res.detail = `fixée par toi · calculée : ${res.noteCalculee === null ? '–' : formaterNoteNombre(res.noteCalculee)}`;   // #1076 : 87,6, la virgule
    }

    /** Cumulative en points : compte toute production dont la copie entre dans la note (la règle du registre) et qui a des points. */
    function _completerSom(res, da, ctx) {
        ctx.productions.forEach((p) => {
            const ev = D().copieDeLaCase(ctx.evaluations, da, p.id);
            if (ev && D().pointsDeLaProduction(p) && window.evaluationEntreDansLaNote(ev, ctx.evaluations)) res.comptent.add(p.id);
        });
    }

    function _completerStd(res, details, ctx) {
        if (!details) return;
        const pf = details.portfolio || {};
        (pf.artefactsRetenus || []).forEach(a => res.comptent.add(a.productionId));
        if (details.terminal && details.terminal.present && details.terminal.note != null && ctx.terminalId) res.comptent.add(ctx.terminalId);
        const n = res.comptent.size;
        if (n) res.detail = `${n} ${n > 1 ? 'productions retenues' : 'production retenue'}`;
    }

    function _completerSpe(res, da, ctx) {
        const valides = ctx.evaluations.filter(e => e.etudiantDA === da && window.evaluationCompteEnSpecifications(e));
        valides.forEach(e => res.comptent.add(e.productionId));
        // Les comptes par type : la méthode du moteur (lecture seule, mêmes copies que sa note).
        res.comptes = (ctx.speInstance && valides.length) ? ctx.speInstance._compterTravauxAcceptables(da, valides) : {};
        const palier = (res.note === null) ? null : ctx.bundles.find(b => b.noteFixe === res.note);
        res.detail = palier ? (palier.label || palier.description || (palier.requis ? '' : MOTS.palierEchec)) : '';
    }

    /* ============================== UNE CASE ============================== */

    /** Une couleur d'échelle n'entre dans un attribut `style` que si elle en est une (données importées). */
    function couleurSure(couleur) {
        const c = String(couleur || '').trim();
        return /^(#[0-9a-f]{3,8}|var\(--[a-z0-9-]+\)|rgba?\(\s*[0-9.,\s%]+\))$/i.test(c) ? c : 'var(--accent-primaire)';
    }

    /** Le niveau d'un code : dans l'échelle de la colonne, sinon dans celle que la copie porte (saisie sous une autre échelle). */
    function _niveauDe(valeur, ctx, productionId, echelleIdCopie) {
        const dans = (echelle) => D().niveauxSaisissables(echelle).find(n => n.code === valeur);
        return dans(_echelleDe(ctx, productionId)) || (echelleIdCopie ? dans(_echelleParId(echelleIdCopie)) : undefined);
    }

    function _couleurDeLaValeur(valeur, ctx, productionId, echelleIdCopie) {
        if (ctx.famille === 'SPE') return valeur === D().ACCEPTABLE ? 'var(--niveau-attention-minimal)' : 'var(--niveau-attention-critique)';
        const niveau = _niveauDe(valeur, ctx, productionId, echelleIdCopie);
        return couleurSure(niveau ? niveau.couleur : null);
    }

    function _motDeLaValeur(valeur, ctx, productionId, echelleIdCopie) {
        if (valeur === '') return MOTS.aSaisir;
        const jugement = window.LIBELLES_JUGEMENT_SANS_GRILLE;   // les mots de la Liste (registre)
        if (ctx.famille === 'SPE') return valeur === D().ACCEPTABLE ? jugement.acceptable : jugement.nonAcceptable;
        const niveau = _niveauDe(valeur, ctx, productionId, echelleIdCopie);
        return niveau ? niveau.nom : valeur;
    }

    function _libelleDeLaValeur(valeur, ctx) {
        if (valeur === '') return '+';
        if (ctx.famille === 'SPE') return valeur === D().ACCEPTABLE ? '✓' : '✗';
        return valeur;
    }

    /**
     * L'état d'une case. En spécifications, une copie sans jugement binaire (évaluée avec une grille, ou saisie en niveau
     * sous une pratique devenue « spécifications ») se lit par le jugement du moteur quand elle compte ; sinon (brouillon),
     * elle montre son niveau, en contour (relecture neuve, 9 nov. 2026).
     */
    function _noteChiffreeDe(ev) {
        return (ev && typeof ev.noteFinale === 'number' && isFinite(ev.noteFinale)) ? ev.noteFinale : null;
    }

    function _etatCase(etudiant, production, ctx, resultat) {
        const ev = D().copieDeLaCase(ctx.evaluations, etudiant.da, production.id);
        const compte = resultat.comptent.has(production.id) && !!ev;
        const etat = D().etatDeLaCase(ev, ctx.famille, compte);
        etat.echelleId = ev ? (ev.echelleId || null) : null;
        etat.reprise = !!D().paireDeLaCase(ctx.evaluations, etudiant.da, production.id);
        // La note chiffrée de la copie, telle qu'elle est écrite (jamais recalculée ici) ; null quand elle n'en porte pas.
        etat.noteChiffree = _noteChiffreeDe(ev);
        if (ctx.points) return _etatCaseEnPoints(etat, ev, production, compte);
        // Une copie non recevable (plagiat, IA non autorisée) : ses niveaux ne se lisent nulle part (décision de Grégoire,
        // 28 oct. 2026). La case dit « -- », comme la Liste, et son libellé (registre) ; elle s'ouvre, elle ne se modifie pas.
        const nonRecevable = ev && typeof window.libelleCopieNonRecevable === 'function' ? window.libelleCopieNonRecevable(ev) : null;
        if (nonRecevable) return Object.assign(etat, { valeur: '', forme: 'contour', nonRecevable });
        etat.valeurChangee = _valeurChangee(ev, ctx);
        if (ctx.famille !== 'SPE' || !ev || window.resultatAcceptableSansGrille(ev) !== null || !compte) return etat;
        const type = ctx.types.find(t => window.productionEstDuType(production, t));
        const ok = !!(type && ctx.speInstance && ctx.speInstance._estTravailAcceptable(ev, type));
        etat.valeur = ok ? D().ACCEPTABLE : D().NON_ACCEPTABLE;
        etat.forme = 'plein';
        return etat;
    }

    /** Rien n'est encore décidé pour cette case : ni résultat, ni copie non recevable, ni « non remis ». */
    function _caseEnAttente(etudiant, production, ctx, resultat) {
        const c = _etatCase(etudiant, production, ctx, resultat);
        const ev = D().copieDeLaCase(ctx.evaluations, etudiant.da, production.id);
        return c.valeur === '' && !c.nonRecevable && !(ev && window.evaluationNonRemise(ev));
    }

    /** En points : la case montre les points de la copie, sur les points de la production d'aujourd'hui. */
    function _etatCaseEnPoints(etat, ev, production, compte) {
        etat.sur = D().pointsDeLaProduction(production);
        const points = ev ? D().pointsDeLaCopie(ev, etat.sur) : null;
        etat.valeur = points === null ? '' : D().formaterPoints(points);
        etat.forme = etat.valeur === '' ? 'vide' : (compte ? 'plein' : 'contour');
        const nonRecevable = ev && typeof window.libelleCopieNonRecevable === 'function' ? window.libelleCopieNonRecevable(ev) : null;
        return nonRecevable ? Object.assign(etat, { valeur: '', forme: 'contour', nonRecevable }) : etat;
    }

    /** Ce qu'une case en points dit (lecteur d'écran, infobulle) : « 15 sur 20 », ou « à saisir ». */
    function _motEnPoints(etat) {
        return etat.valeur === '' ? MOTS.aSaisir : MOTS.sur(etat.valeur, etat.sur ? D().formaterPoints(etat.sur) : '–');
    }

    /**
     * L'échelle a changé depuis la saisie (Cowork, 9 nov. 2026 : un signe sur la case, sans rien réécrire) : le niveau
     * d'un résultat sans grille ne vaut plus, dans SON échelle, la note écrite à la saisie. La note du cours lit toujours
     * la valeur écrite ; la réécrire reste le geste de l'enseignant·e (il ressaisit le niveau).
     * @returns {number|null} la valeur écrite, quand elle n'est plus celle du niveau ; null sinon
     */
    function _valeurChangee(ev, ctx) {
        if (ctx.famille !== 'STD' || !ev || ev.sansGrille !== true || typeof ev.noteFinale !== 'number') return null;
        const niveau = D().niveauxSaisissables(_echelleDuResultat(ev, ctx)).find(n => n.code === ev.niveauFinal);   // voir `_echelleDuResultat`
        return (niveau && niveau.valeur !== ev.noteFinale) ? ev.noteFinale : null;
    }

    /**
     * L'échelle à laquelle comparer la valeur écrite d'un résultat : la sienne ; ou, si l'échelle de la pratique en est une
     * COPIE réglée depuis (`origines`, vue simple : une échelle du trimestre n'est jamais modifiée, elle est copiée), cette copie.
     */
    function _echelleDuResultat(ev, ctx) {
        // Une colonne qui a SON échelle garde la sienne : la copie ne concerne que les colonnes qui lisent celle de la pratique.
        const production = (ctx.productions || []).find(p => p.id === ev.productionId);
        if (production && production.echelleId) return _echelleParId(ev.echelleId);
        const actuelle = ctx.echelle && ctx.echelle.id && typeof obtenirEchelleResolue === 'function' ? obtenirEchelleResolue(ctx.echelle.id) : null;
        if (actuelle && Array.isArray(actuelle.origines) && actuelle.origines.indexOf(ev.echelleId) >= 0) return _utilisable(actuelle);
        return _echelleParId(ev.echelleId);
    }

    /** La phrase du signe « échelle modifiée » (infobulle et libellé lu), ou '' quand la valeur écrite est celle du niveau. */
    function _phraseValeurChangee(etat) {
        return (etat.valeurChangee === null || etat.valeurChangee === undefined) ? '' : MOTS.valeurChangee(etat.valeurChangee);
    }

    function _classesDeLaCase(etat, changee) {
        return ['tn-case', 'tn-case--' + etat.forme]
            .concat(etat.modifiable ? [] : ['tn-case--grille'])
            .concat(changee ? ['tn-case--valeur-changee'] : []);
    }

    /** En note chiffrée : le nombre à la place de la lettre, la couleur et la forme du niveau gardées. Une case vide, ou
        une copie sans note chiffrée, dit ce qu'elle disait. */
    function _ditEnNoteChiffree(dit, etat) {
        if (etat.valeur === '' || etat.noteChiffree === null || etat.noteChiffree === undefined) return dit;
        const note = formaterNoteNombre(etat.noteChiffree);
        return Object.assign(dit, { mot: MOTS.noteChiffreeDite(dit.mot, note), libelle: note, classes: ['tn-case--chiffree'] });
    }

    /** Ce qu'une case dit, selon que la pratique inscrit en points ou en niveaux : son mot, son libellé, sa couleur, et la marque d'une reprise inscrite. */
    function _ceQueDitLaCase(etat, ctx, production) {
        const reprise = etat.reprise ? { reprise: `, ${MOTS.repriseInscrite}`, marque: '<span class="tn-case-reprise" aria-hidden="true">↻</span>' } : { reprise: '', marque: '' };
        if (ctx.points) {
            return Object.assign({ mot: _motEnPoints(etat), libelle: etat.valeur === '' ? '+' : etat.valeur, couleur: 'var(--accent-primaire)', classes: ['tn-case--points'] }, reprise);
        }
        const dit = Object.assign({
            mot: _motDeLaValeur(etat.valeur, ctx, production.id, etat.echelleId), libelle: _libelleDeLaValeur(etat.valeur, ctx),
            couleur: _couleurDeLaValeur(etat.valeur, ctx, production.id, etat.echelleId), classes: []
        }, reprise);
        return _enNoteChiffree(ctx) ? _ditEnNoteChiffree(dit, etat) : dit;
    }

    /** Le champ de nombre d'une case en points, à la place de son bouton, tant qu'on y écrit. */
    function _saisieHTML(etudiant, production, etat) {
        const nom = `${etudiant.prenom || ''} ${etudiant.nom || ''}`.trim();
        const sur = etat.sur ? D().formaterPoints(etat.sur) : '';
        const valeur = _saisie.initial !== undefined ? _saisie.initial : _saisie.depart;
        const mot = { reprise: MOTS.inscrireReprise, premiere: MOTS.modifierPremier, laReprise: MOTS.modifierReprise }[_saisie.pour] || MOTS.modifier;
        const aria = `${nom}, ${production.titre || ''}, ${mot} : ${MOTS.horsBornes(sur)}`;
        // LE CLAVIER DES NOMBRES (amendement 6) : `inputmode="decimal"` demande les chiffres et le séparateur décimal ; `pattern`
        // (des chiffres, une virgule ou un point) est le signal que Safari suivait avant de connaître `inputmode` ; correction,
        // majuscules et suggestions sont éteintes : ce champ ne reçoit jamais de mots.
        return `<td class="tn-cellule"><input type="text" inputmode="decimal" pattern="[0-9]*[.,]?[0-9]*" enterkeyhint="done" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" class="tn-saisie" maxlength="5" data-da="${esc(etudiant.da)}" data-production="${esc(production.id)}" value="${esc(valeur)}" aria-label="${esc(aria)}"></td>`;
    }

    /** Cette case est-elle celle qu'on écrit en ce moment (son champ de nombre est ouvert) ? */
    function _enSaisie(ctx, etudiant, production) {
        return !!(ctx.points && _saisie && _saisie.da === etudiant.da && _saisie.production === production.id);
    }

    function _caseHTML(etudiant, production, ctx, resultat) {
        const etat = _etatCase(etudiant, production, ctx, resultat);
        if (_enSaisie(ctx, etudiant, production)) return _saisieHTML(etudiant, production, etat);
        const nom = `${etudiant.prenom || ''} ${etudiant.nom || ''}`.trim();
        const dit = _ceQueDitLaCase(etat, ctx, production);
        const mot = etat.nonRecevable || dit.mot;
        const changee = _phraseValeurChangee(etat);
        const aria = `${nom}, ${production.titre || ''} : ${mot}` + (etat.modifiable ? '' : `, ${_presentation ? MOTS.avecGrille.split(' ;')[0] : MOTS.avecGrille}`) + (changee ? `. ${changee}` : '') + dit.reprise;
        const classes = _classesDeLaCase(etat, changee).concat(dit.classes);
        const bulle = changee ? ` title="${esc(changee)}"` : '';
        const style = etat.valeur ? ` style="--tn-couleur: ${esc(dit.couleur)}"` : '';
        const libelle = etat.nonRecevable ? '--' : dit.libelle;
        const marque = dit.marque;
        const ouvrir = etat.modifiable ? '' : ` data-evaluation="${esc(etat.evaluationId)}"`;
        // Un seul arrêt de Tab pour tout le tableau (la première case) ; les flèches font le reste.
        const tab = (etudiant === ctx.etudiants[0] && production === ctx.productions[0]) ? '0' : '-1';
        return `<td class="tn-cellule"><button type="button" class="${classes.join(' ')}"${style} tabindex="${tab}" data-da="${esc(etudiant.da)}" data-production="${esc(production.id)}"${ouvrir}${bulle} aria-label="${esc(aria)}">${esc(libelle)}${marque}</button></td>`;
    }

    function _noteHTML(resultat) {
        // Sans note : sa cause, comme ailleurs (`simulerIndices.causeNonConstructible`, la phrase du profil et de l'export),
        // écrite dans la case : une bulle seule ne se lit pas sur l'iPad.
        const detail = resultat.note === null
            ? (resultat.cause || (resultat.aDesCopies ? MOTS.nonCalculable : MOTS.enAttente))
            : resultat.detail;
        const note = resultat.note === null ? '–' : formaterNoteNombre(resultat.note);   // #1076 : au dixième, à la française
        return `<td class="tn-note${resultat.retenue ? ' tn-note--retenue' : ''}"><span class="tn-note-valeur">${esc(note)}</span><span class="tn-note-detail">${esc(detail)}</span></td>`;
    }

    function _comptesSpeHTML(resultat, ctx) {
        return ctx.types.map(t => {
            const total = ctx.productions.filter(p => window.productionEstDuType(p, t)).length;
            return `<td class="tn-compte">${(resultat.comptes || {})[t.id] || 0} / ${total}</td>`;
        }).join('');
    }

    function _rangeeHTML(etudiant, ctx) {
        const resultat = _resultatEleve(etudiant.da, ctx);
        const nom = `${etudiant.prenom || ''} ${etudiant.nom || ''}`.trim();
        const cases = ctx.productions.map(p => _caseHTML(etudiant, p, ctx, resultat)).join('');
        const comptes = ctx.famille === 'SPE' ? _comptesSpeHTML(resultat, ctx) : '';
        return `<tr><th scope="row" class="tn-eleve">${esc(nom)}</th>${cases}${comptes}${_noteHTML(resultat)}</tr>`;
    }

    /* ============================== LA NORME, POUR UNE PERSONNE ============================== */

    /**
     * LA NORME DU TABLEAU POUR UN·E SEUL·E ÉTUDIANT·E (11 nov. 2026, décision de Grégoire, 7 h 33 à 7 h 48) : le profil et
     * le PDF montrent les résultats d'une personne avec les MÊMES normes que le tableau. Ils la lisent ici, là où la case du
     * tableau la lit (`_etatCase`, `_couleurDeLaValeur`, `_libelleDeLaValeur`, `_motDeLaValeur`), sans recopier de règle :
     *   forme 'plein'   la production compte dans la note (retenue en standards, compte en spécifications) ;
     *   forme 'contour' évaluée, non retenue ;
     *   forme 'vide'    à saisir ou à venir (pointillé).
     * N'importe quelle production se lit, même hors des colonnes du tableau (un diagnostic) : non retenue, elle est en contour.
     * @returns {null|{famille: string, legende: string[], de: function(Object): {valeur, forme, couleur, libelle, mot, dit, nonRecevable}}}
     *          null hors standards et spécifications : le profil et le PDF gardent alors leur rendu.
     */
    function normeDeLEleve(da) {
        const ctx = construireContexte();
        if (!ctx.famille || ctx.points || ctx.etat === 'sans-echelle') return null;   // en points : le profil et le PDF gardent leur rendu
        const resultat = _resultatEleve(da, ctx);
        const etudiant = { da };
        return {
            famille: ctx.famille,
            legende: (ctx.famille === 'SPE' ? MOTS.legendeSpe : MOTS.legendeStd).slice(0, -1),   // sans « Point : évaluée avec une grille »
            de(production) {
                const etat = _etatCase(etudiant, production, ctx, resultat);
                const mot = etat.nonRecevable || _motDeLaValeur(etat.valeur, ctx, production.id, etat.echelleId);
                // Ce que dit la forme, avec les mots de la légende des standards (« Plein : compte dans la note »…).
                const rang = { plein: 0, contour: 1 }[etat.forme];
                const forme = (ctx.famille === 'STD' && rang !== undefined && !etat.nonRecevable) ? MOTS.legendeStd[rang].split(' : ')[1] : '';
                return {
                    valeur: etat.valeur,
                    forme: etat.forme,
                    // Une valeur hors de l'échelle (« -- », faute de niveau) n'a pas de couleur à elle : null, et le lecteur garde la sienne.
                    couleur: (etat.valeur && (ctx.famille === 'SPE' || _niveauDe(etat.valeur, ctx, production.id, etat.echelleId)))
                        ? _couleurDeLaValeur(etat.valeur, ctx, production.id, etat.echelleId) : null,
                    libelle: etat.nonRecevable ? '--' : (etat.valeur ? _libelleDeLaValeur(etat.valeur, ctx) : ''),
                    mot,
                    dit: forme ? `${mot}, ${forme}` : mot,   // pour le lecteur d'écran et l'infobulle
                    nonRecevable: etat.nonRecevable || null
                };
            }
        };
    }

    /* ============================== L'EN-TÊTE ============================== */

    function _dateCourte(production) {
        const gcId = (db.getSync('groupeCoursActif', null) || {}).id || null;
        const date = (typeof obtenirEcheanceEffective === 'function') ? obtenirEcheanceEffective(production, gcId).date : production.dateEcheance;
        if (!date) return '';
        const d = new Date(String(date).length === 10 ? date + 'T12:00:00' : date);
        return isNaN(d) ? '' : d.toLocaleDateString('fr-CA', { day: 'numeric', month: 'short' });
    }

    function _enteteColonnesHTML(ctx) {
        const autreEchelle = (p) => {
            const e = _echelleDe(ctx, p.id);
            return (e && ctx.echelle && e.id !== ctx.echelle.id) ? `<span class="tn-production-date">${esc(e.echelle_nom)}</span>` : '';
        };
        // Vue simple : le titre d'une colonne est le geste qui la règle (nom, date, type, « compte dans la note », retrait) ;
        // une colonne qui ne compte pas le DIT en toutes lettres (pas seulement par un style).
        const g = _presentation && _presentation.colonne;
        const titre = (p) => {
            const t = esc(p.titre || p.nom || '');
            return g ? `<button type="button" class="tn-production-titre tn-production-regler" data-action="${esc(g.action)}" data-param="${esc(p.id)}" aria-label="${esc(g.libelle(p.titre || p.nom || ''))}">${t}</button>`
                : `<span class="tn-production-titre">${t}</span>`;
        };
        const hors = (p) => (g && ctx.hors && ctx.hors.has(p.id)) ? `<span class="tn-production-hors">${esc(g.motHors)}</span>` : '';
        // En points : sous le nom de la colonne, les points de la production (« /20 »).
        const points = (p) => { const n = ctx.points ? D().pointsDeLaProduction(p) : null; return n ? `<span class="tn-production-points">/${esc(D().formaterPoints(n))}</span>` : ''; };
        // Cumulative : une production dont la pondération est vide compte pour 1 dans la note (la règle du registre).
        const poidsDeUn = (p) => (ctx.famille === 'SOM' && window.ponderationSansValeur(p)) ? `<span class="tn-production-date" data-mention="poids-de-un">${esc(MOTS.poidsDeUn)}</span>` : '';
        const prods = ctx.productions.map(p =>
            `<th scope="col" class="tn-col-production${hors(p) ? ' tn-col-production--hors' : ''}">${titre(p)}${points(p)}${poidsDeUn(p)}<span class="tn-production-date">${esc(_dateCourte(p))}</span>${ctx.points ? '' : autreEchelle(p)}${hors(p)}</th>`).join('');
        const types = ctx.famille === 'SPE' ? ctx.types.map(t => `<th scope="col" class="tn-col-compte">${esc(t.nom || t.id)}</th>`).join('') : '';
        const note = ctx.config && ctx.config.notesFinales === true ? MOTS.noteFinale : MOTS.noteProvisoire;
        return `<thead><tr><th scope="col" class="tn-col-eleve">${esc(MOTS.eleve)}</th>${prods}${types}<th scope="col" class="tn-col-note">${esc(note)}</th></tr></thead>`;
    }

    /** La règle des standards, dite avec les libellés du calcul (mots validés par Grégoire, 9 nov. 2026). */
    function phraseRegleStd(config, avecTerminale) {
        // 29 nov. 2026 : la méthode et le nombre à retenir sont ceux du modèle à deux blocs que le calcul lit.
        const modele = window.lireModeleDeuxBlocs(config || {});
        const n = modele.selection ? Number(modele.selection.nombreARetenir) || 0 : 0;
        const methode = modele.cle;
        // Une méthode inconnue coupe à N dans l'ordre de stockage et se dit ici « les N meilleures » : aucune pratique
        // écrite par l'application n'en porte (trouvaille 6 du rapport du 28 nov. 2026, sans conséquence observable).
        // Retouches de la 1.262 (textes 3.3 et 3.8, tranchés par Cowork le 2 déc. 2026) : à deux blocs, la règle du bloc
        // Sélection dite par sa tournure validée (`FicheDeuxBlocs.sujetDeLaRegle`, sans majuscule), au lieu des
        // « catégories » d'avant ; « parmi » dit « la meilleure moitié », comme la fiche. Sans le module : les mots d'avant.
        const tournure = (regle, nombre) => {
            const F = window.FicheDeuxBlocs;
            if (!F || typeof F.sujetDeLaRegle !== 'function') return null;
            const t = F.sujetDeLaRegle(regle, nombre);
            return t.charAt(0).toLowerCase() + t.slice(1);
        };
        const tournureSelection = (methode === 'hybride' && modele.selection) ? tournure(modele.selection.regle, n) : null;
        const tournureParmi = methode === 'recents-meilleurs' ? tournure('recents-meilleurs', n) : null;
        const phrases = {
            meilleurs: `les ${n} meilleures productions`,
            recents: `les ${n} productions les plus récentes`,
            'recents-meilleurs': tournureParmi ? `${tournureParmi} des productions` : `${n} productions, récentes parmi les meilleures`,
            tous: 'toutes les productions évaluées',
            hybride: tournureSelection
                ? `${tournureSelection} du bloc Sélection et les productions du bloc Obligatoires`
                : 'les catégories de ta pratique'
        };
        const base = phrases[methode] || phrases.meilleurs;
        return `La note retient ${base}${avecTerminale ? ', et la terminale' : ''}.`;
    }

    /** Vue simple : « Régler », à côté des niveaux ou des paliers que le tableau montre (un geste jusqu'à leur réglage). */
    function _reglerRepereHTML() {
        const g = _presentation && _presentation.reglerRepere;
        return g ? `<a href="#" class="tn-reglages" data-prevent data-action="${esc(g.action)}" data-param="${esc(g.param)}">${esc(g.libelle)}</a>` : '';
    }

    function _echelleHTML(ctx) {
        const niveaux = D().niveauxSaisissables(ctx.echelle).map(n =>
            `<span class="tn-niveau" style="--tn-couleur: ${esc(couleurSure(n.couleur))}" title="${esc(n.nom)}"><span class="tn-niveau-code">${esc(n.code)}</span> ${esc(String(n.valeur))}</span>`).join('');
        const nom = ctx.echelle && ctx.echelle.echelle_nom ? `Échelle « ${esc(ctx.echelle.echelle_nom)} » :` : 'Échelle :';
        const regler = _reglerRepereHTML();
        // 26 déc. 2026 : la pratique n'a pas d'échelle à montrer et chaque colonne lit celle de sa production (la démo) ;
        // « Échelle : » restait seul sur sa ligne. Le repère ne s'écrit que s'il a quelque chose à dire.
        if (!niveaux && !regler) return '';
        return `<div class="tn-repere"><span class="tn-repere-titre">${nom}</span>${niveaux}${regler}</div>`;
    }

    function _forfaitsHTML(ctx) {
        const nomType = (id) => { const t = ctx.types.find(x => String(x.id) === String(id)); return t ? (t.nom || id) : id; };
        const paliers = ctx.bundles.slice().sort((a, b) => b.noteFixe - a.noteFixe).map(b => {
            const requis = b.requis ? Object.entries(b.requis).map(([id, n]) => `${nomType(id)} : ${n}`).join(', ') : MOTS.palierEchec;
            const titre = [b.label || b.description, b.noteFixe].filter(x => x !== undefined && x !== null && x !== '').join(' · ');
            return `<span class="tn-forfait"><span class="tn-forfait-titre">${esc(titre)}</span><span class="tn-forfait-requis">${esc(requis)}</span></span>`;
        }).join('');
        return `<div class="tn-repere">${paliers}${_reglerRepereHTML()}</div>`;
    }

    /** La règle de la pratique, dite sous son nom : le cumul des points, la sélection des niveaux, ou les types des spécifications. */
    function _phraseDeLaRegle(ctx) {
        if (ctx.famille === 'SOM') return MOTS.reglePoints;
        if (ctx.famille === 'STD') return phraseRegleStd(ctx.config, !!ctx.terminalId);
        return ctx.types.map(t => `${t.nom || t.id} (${ctx.productions.filter(p => window.productionEstDuType(p, t)).length})`).join(' · ');
    }

    /** « Observer » hors de « Par standards » (lot B des traces, 1.277) : en vue étendue seulement (`p` : la présentation de la vue simple). */
    function _boutonObserverHTML(p) {
        return (!p && window.ObserverCriteres) ? window.ObserverCriteres.boutonHTML('btn-principal') : '';
    }

    /** « Afficher : Niveau | Note chiffrée » : deux boutons, celui du choix est enfoncé (`aria-pressed`). */
    function _basculeAffichageHTML(ctx) {
        if (!_basculeOfferte(ctx)) return '';
        const choisi = _affichageChoisi();
        const bouton = (mode, mot) => `<button type="button" class="tn-affichage-choix" data-action="TableauNotation.afficherEn" data-param="${mode}" aria-pressed="${choisi === mode}">${esc(mot)}</button>`;
        return `<div class="tn-affichage" role="group" aria-labelledby="tn-affichage-titre"><span class="tn-affichage-titre" id="tn-affichage-titre">${esc(MOTS.afficher)}</span>${bouton(NIVEAU, MOTS.afficherNiveau)}${bouton(NOTE_CHIFFREE, MOTS.afficherNoteChiffree)}</div>`;
    }

    function _bandeauHTML(ctx) {
        // Le badge de la FAMILLE. 28 nov. 2026 : celle que les réglages de la pratique active donnent (registre, lecteur
        // unique) ; `ctx.famille` reste le code du TYPE, qui route le tableau.
        const badge = typeof familleDeduiteDeLaPratiqueActive === 'function' ? genererBadgeFamilleDeduiteHTML(familleDeduiteDeLaPratiqueActive()) : '';
        const regle = _phraseDeLaRegle(ctx);
        // Vue simple : « Réglages de la pratique » mène à l'écran Pratique, et « + Production » ajoute une colonne.
        const p = _presentation;
        const reglages = (p && p.reglages) || { action: 'ouvrirReglagesPratique', param: ctx.pratiqueId };
        const g = p && p.gestes && p.gestes['aucune-production'];
        const ajout = g ? `<button type="button" class="btn btn-principal" data-action="${esc(g.action)}">${esc(g.libelle)}</button>` : '';
        // Vue simple (29 nov. 2026) : les boutons secondaires sont neutres (fond clair, bordure) ; un seul bouton plein par écran.
        const secondaire = p ? 'btn-neutre' : 'btn-secondaire';
        // Lot B des traces (15 déc. 2026, 1.277 ; QB1) : « Observer » hors de « Par standards », en vue étendue seulement
        // (la vue simple est hors du lot). Le tableau des cibles garde son propre bouton (tableau-cibles.js).
        const observer = _boutonObserverHTML(p);
        return `<div class="tn-bandeau">
            <div class="tn-pratique">${badge}<span class="tn-pratique-nom">${esc(ctx.pratiqueNom)}</span><span class="tn-regle">${esc(regle + (p && p.complementDeLaRegle ? p.complementDeLaRegle(ctx) : ''))}</span>
                <a href="#" class="tn-reglages" data-prevent data-action="${esc(reglages.action)}" data-param="${esc(reglages.param)}">${esc(reglages.libelle || MOTS.reglages)}</a></div>
            <div class="tn-gestes">${ajout}${observer}${_basculeAffichageHTML(ctx)}<button type="button" class="btn ${secondaire}" id="tn-annuler" data-action="TableauNotation.annuler"${_gesteAnnulable() ? '' : ' disabled'}>${esc(MOTS.annuler)}</button>
            <button type="button" class="btn ${secondaire}" data-action="exporterSyntheseResultatsCSV">${esc(MOTS.exporter)}</button></div>
        </div>
        ${ctx.points ? '' : (ctx.famille === 'STD' ? _echelleHTML(ctx) : _forfaitsHTML(ctx))}${_zoneDeLaCaseHTML(ctx)}`;
    }

    /**
     * LA ZONE DE LA CASE (amendement 6) : le message d'une saisie refusée et le panneau d'une case. Elle est ancrée au bas
     * de l'écran (css/tableau-notation.css) : avec trente étudiant·es, une case touchée n'importe où dans le tableau garde
     * son panneau à l'écran. Vide, elle n'existe pas.
     */
    function _zoneDeLaCaseHTML(ctx) {
        const contenu = _messageSaisieHTML() + (_panneauHTML(ctx) || _recuHTML(ctx));
        return contenu ? `<div class="tn-zone-case">${contenu}</div>` : '';
    }

    /**
     * LE REÇU D'UN GESTE DU MENU (28 déc. 2026) : ce qui vient d'être écrit, et « Annuler » là où le doigt est déjà (le
     * bouton du bandeau est hors de vue dans un long tableau). Il part au geste suivant, ou dès que le geste ne s'annule plus.
     */
    function _recuHTML(ctx) {
        if (!_recu || !_gesteAnnulable()) return '';
        const etudiant = ctx.etudiants.find(e => e.da === _recu.da);
        const production = ctx.productions.find(p => p.id === _recu.production);
        if (!etudiant || !production) return '';
        const titre = `${`${etudiant.prenom || ''} ${etudiant.nom || ''}`.trim()}, ${production.titre || ''}`;
        const bouton = (geste, mot) => `<button type="button" class="btn btn-neutre" data-tn-geste="${esc(geste)}">${esc(mot)}</button>`;
        return `<div class="tn-recu" role="group" aria-label="${esc(titre)}"><p class="tn-panneau-titre">${esc(titre)}</p>
            <p class="tn-panneau-resultats" role="status">${esc(_recu.phrase)}</p>
            <p class="tn-panneau-gestes">${bouton('annuler', MOTS.annuler)}${bouton('fermerRecu', MOTS.fermer)}</p></div>`;
    }

    /** Ce que l'écran dit après une saisie refusée (« Le résultat doit être entre 0 et 20. ») ; rien sinon. */
    function _messageSaisieHTML() {
        return _messageSaisie ? `<p class="tn-message" role="alert">${esc(_messageSaisie)}</p>` : '';
    }

    /** Ce qu'une copie dit dans le panneau : « 12 sur 20 » en points, le nom du niveau sinon. */
    function _resultatEnMots(ev, production, ctx) {
        if (ctx.points) { const sur = D().pointsDeLaProduction(production); return MOTS.sur(D().formaterPoints(D().pointsDeLaCopie(ev, sur)), D().formaterPoints(sur)); }
        return _motDeLaValeur(String(ev.niveauFinal || ''), ctx, production.id, ev.echelleId || null);
    }

    /**
     * LE PANNEAU D'UNE CASE (vue simple, quand la pratique offre la reprise, ou que la case porte déjà ses deux résultats) :
     * les deux résultats, s'il y en a deux ; « Modifier ce résultat » et, tant qu'aucune reprise n'est inscrite, « Inscrire
     * une reprise ». En niveaux, le choix fait, le panneau offre les niveaux de la colonne.
     */
    function _panneauHTML(ctx) {
        if (!_panneau) return '';
        const etudiant = ctx.etudiants.find(e => e.da === _panneau.da);
        const production = ctx.productions.find(p => p.id === _panneau.production);
        if (!etudiant || !production) return '';
        const paire = D().paireDeLaCase(ctx.evaluations, etudiant.da, production.id);
        const titre = `${`${etudiant.prenom || ''} ${etudiant.nom || ''}`.trim()}, ${production.titre || ''}`;
        const deux = paire ? `<p class="tn-panneau-resultats">${esc(MOTS.deuxResultats(_resultatEnMots(paire.premiere, production, ctx), _resultatEnMots(paire.reprise, production, ctx)))}</p>` : '';
        const bouton = (geste, mot, plus) => `<button type="button" class="btn btn-neutre" data-tn-geste="${esc(geste)}"${plus || ''}>${esc(mot)}</button>`;
        let gestes;
        if (_panneau.confirmer !== undefined && !ctx.points) return _confirmationHTML(ctx, production, titre, bouton);
        if (_panneau.pour && !ctx.points) {
            // Les valeurs de la colonne (les niveaux de son échelle, ou acceptable et non acceptable) ; celle que la case
            // porte est marquée. Une case qui porte un seul résultat offre aussi de le retirer.
            gestes = _menuDesValeursHTML(ctx, production, bouton, !paire);
        } else {
            // Deux résultats : chaque bouton dit lequel il modifie (amendement 6). Un seul : « Modifier ce résultat ».
            gestes = paire ? bouton('premiere', MOTS.modifierPremier) + bouton('laReprise', MOTS.modifierReprise)
                : bouton('modifier', MOTS.modifier) + (ctx.repriseOfferte ? bouton('reprise', MOTS.inscrireReprise) : '');
        }
        return `<div class="tn-panneau" role="group" aria-label="${esc(titre)}"><p class="tn-panneau-titre">${esc(titre)}</p>${deux}
            <p class="tn-panneau-gestes">${gestes}${bouton('fermer', MOTS.fermer)}</p></div>`;
    }

    /**
     * La valeur que le geste du panneau remplacerait : celle de la copie visée (le premier résultat, la reprise, ou la
     * seule copie de la case). `null` : rien n'est remplacé (une case vide, ou une reprise à inscrire).
     */
    function _copieVisee(ctx, p) {
        if (p.pour === 'reprise') return null;
        const paire = D().paireDeLaCase(ctx.evaluations, p.da, p.production);
        return (paire ? (p.pour === 'premiere' ? paire.premiere : paire.reprise) : D().copieDeLaCase(ctx.evaluations, p.da, p.production)) || null;
    }

    function _valeurVisee(ctx, p) {
        const copie = _copieVisee(ctx, p);
        const valeur = copie ? D().etatDeLaCase(copie, ctx.famille, false).valeur : '';
        return valeur === '' || valeur == null ? null : String(valeur);
    }

    /** Le menu d'une case : une valeur par bouton, celle de la case marquée, et « Retirer ce résultat » s'il y a lieu. */
    function _menuDesValeursHTML(ctx, production, bouton, seule) {
        const actuelle = _valeurVisee(ctx, _panneau);
        const motDe = (v) => (ctx.famille === 'SPE' ? _motDeLaValeur(v, ctx, production.id) : `${v} ${_motDeLaValeur(v, ctx, production.id)}`);
        const valeurs = _cycleDe(ctx, production.id).filter(v => v !== '')
            .map(v => bouton('niveau', motDe(v), ` data-valeur="${esc(v)}" aria-pressed="${v === actuelle ? 'true' : 'false'}"`)).join('');
        return valeurs + (actuelle !== null && _panneau.pour === 'modifier' && seule ? bouton('vider', MOTS.retirerCeResultat) : '');
    }

    /** Remplacer ou retirer un résultat qui existe se confirme : la question dit ce qui part et ce qui vient. */
    function _confirmationHTML(ctx, production, titre, bouton) {
        // Le résultat qui part se nomme par l'échelle sous laquelle il a été saisi, si la colonne en a changé depuis.
        const copie = _copieVisee(ctx, _panneau);
        const avant = _motDeLaValeur(_valeurVisee(ctx, _panneau) || '', ctx, production.id, (copie && copie.echelleId) || null);
        const retrait = _panneau.confirmer === '';
        const question = retrait ? MOTS.retirerQuestion(avant) : MOTS.remplacerPar(avant, _motDeLaValeur(_panneau.confirmer, ctx, production.id));
        return `<div class="tn-panneau" role="group" aria-label="${esc(titre)}"><p class="tn-panneau-titre">${esc(titre)}</p>
            <p class="tn-panneau-resultats" role="alert">${esc(question)}</p>
            <p class="tn-panneau-gestes">${bouton('confirmer', retrait ? MOTS.retirer : MOTS.remplacer)}${bouton('fermer', MOTS.neRienChanger)}</p></div>`;
    }

    /** Le raccourci que la légende affiche : celui du poste. Le code, lui, accepte ⌘Z et Ctrl+Z partout. */
    function raccourciAnnuler() {
        const nav = (typeof navigator !== 'undefined' && navigator) || {};
        const poste = String(nav.platform || '') + ' ' + String(nav.userAgent || '');
        return /Mac|iPhone|iPad|iPod/i.test(poste) ? '⌘Z' : 'Ctrl+Z';
    }

    /** Une case du tableau montre-t-elle une copie évaluée avec une grille ? (la même règle que la case : `modifiable`) */
    function _aUneCaseAvecGrille(ctx) {
        return ctx.etudiants.some(e => ctx.productions.some(p => {
            const ev = D().copieDeLaCase(ctx.evaluations, e.da, p.id);
            return !!ev && !D().etatDeLaCase(ev, ctx.famille, false).modifiable;
        }));
    }

    /**
     * `avecSigne` : au moins une case porte le signe « ≠ » ; la légende le nomme alors, et seulement alors (en vue
     * étendue comme en vue simple). En vue simple, « Point : évaluée avec une grille » ne paraît que s'il existe une
     * telle case (arrêté par Grégoire). Les deux règles réunies à la fusion de la vue simple (10 nov. 2026).
     */
    function _legendeHTML(ctx, avecSigne, avecReprise) {
        const sansPoint = !!_presentation && !_aUneCaseAvecGrille(ctx);
        const mots = (ctx.famille === 'SPE' ? MOTS.legendeSpe : MOTS.legendeStd).filter((t, i, tous) => !(sansPoint && i === tous.length - 1));
        const items = mots.map(t => `<span class="tn-legende-item">${esc(t)}</span>`).join('');
        const signe = avecSigne ? `<span class="tn-legende-signe">${esc(MOTS.legendeValeurChangee)}</span>` : '';
        const reprise = avecReprise ? `<span class="tn-legende-signe">${esc(MOTS.legendeReprise)}</span>` : '';
        const aide = ctx.points ? MOTS.aidePoints : (ctx.famille === 'SPE' ? MOTS.aideSpe : MOTS.aideStd);
        return `<div class="tn-legende">${items}${signe}${reprise}<span class="tn-legende-aide">${esc(aide + ' ' + MOTS.annulerAuClavier(raccourciAnnuler()))}</span></div>`;
    }

    /* ============================== LE RENDU ============================== */

    const MESSAGES_ETAT = { 'aucune-pratique': 'aucunePratique', 'autre-famille': 'autreFamille', 'aucun-eleve': 'aucunEleve', 'aucune-production': 'aucuneProduction', 'sans-echelle': 'sansEchelle' };

    /** L'état sans tableau. En vue simple : les mots de la vue simple, et le geste qui débloque (« + Production »…). */
    function _etatVideHTML(ctx) {
        const p = _presentation;
        if (ctx.etat === 'autre-famille' && ctx.cumulativeSansPoints) return _cumulativeSansPointsHTML(ctx.cumulativeSansPoints);
        const cleMot = MESSAGES_ETAT[ctx.etat];
        const mot = (p && p.mots && p.mots[cleMot]) || MOTS[cleMot] || '';
        const geste = p && p.gestes && p.gestes[ctx.etat];
        const bouton = geste ? `<p class="tn-etat-geste"><button type="button" class="btn btn-principal" data-action="${esc(geste.action)}"${geste.param ? ` data-param="${esc(geste.param)}"` : ''}>${esc(geste.libelle)}</button></p>` : '';
        return `<p class="tn-etat-vide">${esc(mot)}</p>${bouton}`;
    }

    /** La phrase du geste d'une cumulative sans points, avec les mots de l'écran simple ; vide quand l'inscription est figée. */
    function phraseDuGesteEnPoints(c, modele) {
        const I = (window.VueSimple && window.VueSimple.MOTS && window.VueSimple.MOTS.inscription) || null;
        return (c && !c.figee && I) ? modele(I.points, I.titre) : '';
    }

    /** Une cumulative qui n'inscrit pas en points : la condition, et le geste pour en sortir (en vue étendue, la porte de sa fiche). */
    function _cumulativeSansPointsHTML(c) {
        const p = _presentation;
        const base = (p && p.mots && p.mots.cumulativeSansPoints) || MOTS.cumulativeSansPoints;
        const geste = phraseDuGesteEnPoints(c, (p && p.mots && p.mots.cumulativeSansPointsGeste) || MOTS.cumulativeSansPointsGeste);
        const bouton = (!p && geste) ? `<p class="tn-etat-geste"><button type="button" class="btn btn-principal" data-action="ouvrirReglagesPratique" data-param="${esc(c.pratiqueId)}">${esc(MOTS.reglages)}</button></p>` : '';
        return `<p class="tn-etat-vide">${esc(base + (geste ? ' ' + geste : ''))}</p>${bouton}`;
    }

    /** La phrase sur les critères : en vue simple, seulement si l'utilisateur a une grille (arrêté par Grégoire, 9 nov. 2026). */
    function _avisHTML() {
        if (_presentation && _presentation.aUneGrille && !_presentation.aUneGrille()) return '';
        return `<p class="tn-avis">${esc(MOTS.avis)}</p>`;
    }

    /** Par spécifications : les productions du groupe qui ne sont d'aucun type de la pratique, nommées. Avant (30 déc. 2026), elles manquaient sans un mot. */
    function _sansTypeHTML(ctx) {
        const liste = ctx.sansType || [];
        if (!liste.length) return '';
        const noms = liste.map(p => `« ${p.titre || ''} » (${getTypeLabel(p.type) || MOTS.typeAbsent})`).join(', ');
        const types = ctx.types.map(t => t.nom || t.id).join(', ');
        return `<p class="tn-avis" data-sans-type role="status">${esc(MOTS.sansType(liste.length, noms, types))}</p>`;
    }

    function construireHTML(ctx) {
        if (ctx.etat === 'cibles') return window.TableauCibles.construireHTML(ctx);   // lot 2 « Par standards »
        const tete = `<h3 class="tn-titre" tabindex="-1">${esc(MOTS.titre)}</h3><p class="tn-intro">${esc(MOTS.intro)}</p>`;
        if (ctx.etat !== 'ok') return `${tete}${_sansTypeHTML(ctx)}${_etatVideHTML(ctx)}`;
        const rangees = ctx.etudiants.map(e => _rangeeHTML(e, ctx)).join('');
        // Vue simple : ce que la présentation pose juste au-dessus du tableau, sous les boutons (le total des points).
        // L'en-tête des colonnes colle (Grégoire, 20 déc. 2026 : savoir quelle production on lit en descendant la liste, pour
        // recopier sans erreur d'attribution). Vue étendue seulement : le cadre défile alors lui-même, borné à l'écran
        // (css/tableau-notation.css, `.tn-cadre--entete-collante`). La colonne des noms collait déjà à gauche.
        const avant = (_presentation && _presentation.avantLeTableau) ? _presentation.avantLeTableau(ctx) : '';
        return `${tete}${_bandeauHTML(ctx)}${_avisHTML()}${_sansTypeHTML(ctx)}${avant}
            <div class="tn-cadre${_presentation ? '' : ' tn-cadre--entete-collante'}"><div class="tn-defilement"><table class="tn-tableau">${_enteteColonnesHTML(ctx)}<tbody>${rangees}</tbody></table></div></div>
            ${_legendeHTML(ctx, rangees.indexOf('tn-case--valeur-changee') !== -1, rangees.indexOf('tn-case-reprise') !== -1)}
            <p class="tn-annonce u-lecteur-ecran" aria-live="polite"></p>`;
    }

    function _hote() { return (_presentation && _presentation.hote) || document.getElementById('tableau-notation-hote'); }

    /** La case — ou le titre — qui a le focus, s'il est dans le tableau : un rendu venu d'ailleurs (la Liste rechargée) le
        lui rend. Le titre (11 nov. 2026) : l'ouverture de la sous-section l'y pose, et la Liste rechargée juste après le perdait. */
    function _focusActuel(hote) {
        const actif = document.activeElement;
        if (!actif || !hote.contains(actif)) return null;
        if (actif.classList.contains('tn-titre')) return { titre: true };
        if (!actif.classList.contains('tn-case')) return null;
        return { da: actif.dataset.da, production: actif.dataset.production };
    }

    function rendre(focus) {
        const hote = _hote();
        if (!hote) return;
        const aRendre = focus || _focusActuel(hote);
        // Le défilement survit au rendu : une saisie dans une colonne de droite ne ramène pas le tableau à gauche.
        const avant = hote.querySelector('.tn-defilement');
        const defilement = avant ? avant.scrollLeft : 0;
        const ctx = construireContexte();
        hote.innerHTML = construireHTML(ctx);
        _poserEcoutes(hote);
        if (ctx.etat === 'cibles') window.TableauCibles.apresRendu(hote, ctx);   // ses écoutes, et la case qui reprend le focus
        const zone = hote.querySelector('.tn-defilement');
        if (zone) {
            zone.scrollLeft = defilement;
            zone.addEventListener('scroll', _marquerDebordement, { passive: true });
        }
        _marquerDebordement();
        // Le champ d'une case en points, s'il est ouvert, prend le curseur ; sinon le panneau, s'il vient de s'ouvrir ; sinon la case.
        const champ = hote.querySelector('.tn-saisie');
        const geste = _panneau ? hote.querySelector('.tn-panneau [data-tn-geste]') : null;
        _faireLaPlaceDeLaZone(hote);
        if (champ) _donnerLeCurseurAuChamp(champ);
        else if (geste && _panneau.neuf) { _panneau.neuf = false; geste.focus({ preventScroll: true }); }
        else if (aRendre) _reprendreFocus(hote, aRendre);
    }

    /**
     * La zone de la case est ancrée au bas de l'écran. Le tableau lui fait une marge du bas de sa hauteur (ses dernières
     * rangées se font défiler au-dessus d'elle) ; et si la case dont le panneau parle se trouve dessous, la page monte juste
     * assez pour que la case et le panneau se voient ensemble.
     */
    function _faireLaPlaceDeLaZone(hote) {
        const zone = hote.querySelector('.tn-zone-case');
        hote.style.setProperty('--tn-zone-case', (zone ? Math.ceil(zone.getBoundingClientRect().height) + 8 : 0) + 'px');
        if (!zone || !_panneau || typeof window.scrollBy !== 'function') return;
        const case_ = hote.querySelector(`.tn-case[data-da="${CSS.escape(_panneau.da)}"][data-production="${CSS.escape(_panneau.production)}"]`);
        const couverte = case_ ? case_.getBoundingClientRect().bottom + 8 - zone.getBoundingClientRect().top : 0;
        if (couverte > 0) window.scrollBy(0, couverte);
    }

    /** Le champ d'une case en points prend le curseur. Ouvert par un toucher, son contenu est sélectionné (écrire le
        remplace) ; ouvert par un chiffre tapé sur la case, le curseur se place après ce chiffre (le suivant s'y ajoute). */
    function _donnerLeCurseurAuChamp(champ) {
        champ.focus({ preventScroll: true });
        const tape = !!_saisie && _saisie.initial !== undefined;
        if (tape && typeof champ.setSelectionRange === 'function') champ.setSelectionRange(champ.value.length, champ.value.length);
        else if (typeof champ.select === 'function') champ.select();
    }

    function _reprendreFocus(hote, focus) {
        if (focus.titre) {
            const titre = hote.querySelector('.tn-titre');
            if (titre) titre.focus();
            return;
        }
        const cible = hote.querySelector(`.tn-case[data-da="${CSS.escape(focus.da)}"][data-production="${CSS.escape(focus.production)}"]`);
        if (cible) _donnerLeFocus(cible);
    }

    /** La case qui reçoit le focus devient le seul arrêt de Tab (tabindex itinérant). */
    function _donnerLeFocus(bouton) {
        const hote = _hote();
        if (hote) hote.querySelectorAll('.tn-case[tabindex="0"]').forEach(b => { if (b !== bouton) b.setAttribute('tabindex', '-1'); });
        bouton.setAttribute('tabindex', '0');
        bouton.focus({ preventScroll: true });
        _amenerDansLaVue(bouton);
    }

    /* ============================== LE DÉBORDEMENT (9 nov. 2026, 16 h 18) ==============================
       Quand les colonnes débordent, on doit le comprendre au premier regard : un BORD ESTOMPÉ contre la colonne fixée
       (les noms à gauche, la note à droite), du côté où il reste des colonnes ; il disparaît au bout du défilement.
       Les deux colonnes fixées recouvrent ce qui défile : la bande visible est ce qui reste entre elles. */

    function _bandeVisible(zone) {
        const largeur = (sel) => { const n = zone.querySelector(sel); return n ? n.getBoundingClientRect().width : 0; };
        return { gauche: largeur('.tn-col-eleve'), droite: largeur('.tn-col-note') };
    }

    function _marquerDebordement() {
        const hote = _hote();
        const cadre = hote && hote.querySelector('.tn-cadre');
        const zone = cadre && cadre.querySelector('.tn-defilement');
        if (!zone) return;
        const bande = _bandeVisible(zone);
        const reste = zone.scrollWidth - zone.clientWidth - zone.scrollLeft;
        cadre.style.setProperty('--tn-fixe-gauche', bande.gauche + 'px');
        cadre.style.setProperty('--tn-fixe-droite', bande.droite + 'px');
        cadre.classList.toggle('tn-cadre--reste-a-gauche', zone.scrollLeft > 1);
        cadre.classList.toggle('tn-cadre--reste-a-droite', reste > 1);
    }

    /** La case active entière dans la bande visible (les flèches du clavier font défiler le tableau avec elles). */
    function _amenerDansLaVue(bouton) {
        const zone = bouton.closest('.tn-defilement');
        const cellule = bouton.closest('td');
        if (!zone || !cellule) return;
        const bande = _bandeVisible(zone);
        const z = zone.getBoundingClientRect();
        const c = cellule.getBoundingClientRect();
        const debut = z.left + bande.gauche;
        const fin = z.right - bande.droite;
        if (c.left < debut) zone.scrollLeft -= (debut - c.left);
        else if (c.right > fin) zone.scrollLeft += (c.right - fin);
        _amenerDansLaHauteur(zone, z, c);
        _marquerDebordement();
    }

    /** Quand le cadre défile aussi de haut en bas (l'en-tête collé, 20 déc. 2026) : la case active entière entre l'en-tête
        et le bas du cadre. Sans défilement vertical, rien ne bouge. */
    function _amenerDansLaHauteur(zone, z, c) {
        if (zone.scrollHeight <= zone.clientHeight + 1) return;
        const entete = zone.querySelector('thead');
        const haut = z.top + (entete ? entete.getBoundingClientRect().height : 0);
        const bas = z.top + zone.clientHeight;
        if (c.top < haut) zone.scrollTop -= (haut - c.top);
        else if (c.bottom > bas) zone.scrollTop += (c.bottom - bas);
    }

    /* ============================== LA SAISIE ============================== */

    function _contexteEcriture(da, productionId, ctx) {
        const etudiant = ctx.etudiants.find(e => e.da === da);
        const production = ctx.productions.find(p => p.id === productionId);
        if (!etudiant || !production) return null;
        return {
            etudiant, production,
            coursId: typeof obtenirCoursActifId === 'function' ? obtenirCoursActifId() : null,
            groupeCoursId: (db.getSync('groupeCoursActif', null) || {}).id || null,
            id: window.genererIdUnique('EVAL_'),
            maintenant: new Date()
        };
    }

    /**
     * Écrit la valeur d'une case. Lit le stock BRUT (comme la sauvegarde d'Évaluer : la lecture selon le mode filtre
     * par cours, et réécrire un tableau filtré effacerait les autres), écrit par le témoin commun.
     * @returns {string} l'action ('cree', 'modifie', 'retire', 'inchange', 'refuse', 'echec')
     */
    function ecrireCase(da, productionId, valeur, options) {
        _recu = null;
        const ctx = construireContexte();
        if (ctx.etat !== 'ok') return 'refuse';
        const contexte = _contexteEcriture(da, productionId, ctx);
        if (!contexte) return 'refuse';
        const o = options || {};
        const stock = db.getSync(cle('evaluationsSauvegardees'), []) || [];
        const aDeuxResultats = o.pour === 'reprise' || !!D().paireDeLaCase(stock, da, productionId);
        const r = aDeuxResultats ? _saisieADeuxResultats(stock, ctx, contexte, valeur, o)
            : D().appliquerSaisie(stock, { famille: ctx.famille, valeur, echelle: _echelleDe(ctx, productionId), contexte, points: o.points });
        if (r.action === 'inchange' || r.action === 'refuse') return r.action;
        if (sauvegarderDonneesSelonMode('evaluationsSauvegardees', r.evaluations, { geste: 'Tableau de notation' }) !== true) return 'echec';
        _dernierGeste = Object.assign(_gestePourAnnuler(stock, r, da, productionId, aDeuxResultats), { horsDesCases: _empreinteHorsDesCases() });
        window._moyennesQualifies = null;
        window._moyennesToutes = null;
        _planifierIndices();
        return r.action;
    }

    /**
     * Une case à deux résultats, ou qui en reçoit un second : le premier résultat est gardé ; le réglage de la pratique dit
     * lequel des deux compte. `valeur` vide : la reprise est retirée, la case revient à son premier résultat.
     */
    function _saisieADeuxResultats(stock, ctx, contexte, valeur, o) {
        const da = contexte.etudiant.da, productionId = contexte.production.id;
        const lire = () => (o.points ? D().champsDesPoints(o.points.points, o.points.sur) : D().champsDuResultat(ctx.famille, valeur, _echelleDe(ctx, productionId)));
        const champs = valeur === '' ? null : lire();
        if (valeur !== '' && !champs) return { action: 'refuse' };
        return o.pour === 'reprise'
            ? D().inscrireReprise(stock, { contexte, champs, compte: ctx.repriseCompte })
            : D().modifierReprise(stock, { da, productionId, champs, compte: ctx.repriseCompte, maintenant: contexte.maintenant, lequel: o.pour === 'premiere' ? 'premiere' : 'reprise' });
    }

    /**
     * Le dernier geste, pour « Annuler » : la copie d'avant (une copie, pas l'objet du stock) et ce que le geste a laissé.
     * Une case à deux résultats : toutes ses copies d'avant, et les identifiants de celles que le geste a laissées.
     */
    function _gestePourAnnuler(stock, r, da, productionId, aDeuxResultats) {
        const base = { cleStock: cle('evaluationsSauvegardees'), lieu: _lieu(), da, productionId };
        const duCouple = (liste) => liste.filter(e => e && e.etudiantDA === da && e.productionId === productionId);
        const copie = (x) => JSON.parse(JSON.stringify(x));
        if (aDeuxResultats) return Object.assign(base, { paire: true, avant: copie(duCouple(stock)), apresIds: duCouple(r.evaluations).map(e => e.id) });
        const avant = D().copieDeLaCase(stock, da, productionId);
        return Object.assign(base, { avant: avant ? copie(avant) : null, apresId: r.action === 'retire' ? null : r.evaluation.id });
    }

    /* ============================== ANNULER ============================== */

    /**
     * Où un geste a été fait : la vue, et le groupe-cours actif. Un geste de la VUE SIMPLE ne s'annule que là (relecture
     * neuve, 10 nov. 2026 : sans cela, une case saisie dans un groupe s'annulait depuis le tableau d'un autre, sans que
     * rien ne bouge à l'écran, et ⌘Z en vue étendue défaisait une mise à jour faite en vue simple). Un geste de la vue
     * étendue garde sa règle d'avant le lot : le trimestre seul.
     */
    function _lieu() {
        return { simple: !!_presentation, groupe: (db.getSync('groupeCoursActif', null) || {}).id || null };
    }

    function _auMemeLieu(geste) {
        const ici = _lieu();
        const la = geste.lieu || { simple: false, groupe: null };
        if (la.simple !== ici.simple) return false;
        if (!la.simple) return true;
        // Un lot (la mise à jour des valeurs) vaut pour tous les groupes de la pratique : il s'annule depuis l'un d'eux.
        return geste.lot ? (geste.groupes || []).indexOf(ici.groupe) >= 0 : la.groupe === ici.groupe;
    }

    /**
     * CE QUI S'ÉCRIT HORS DES CASES ET DONT UN RÉSULTAT DÉPEND (fermer la notation, point 9, 4 déc. 2026) : les productions
     * (leurs points, leur nom, une colonne ajoutée ou retirée), les pratiques (leurs réglages) et la pratique que chaque
     * groupe-cours désigne. L'amendement 7 (29 nov.) vidait la mémoire d'« Annuler » aux gestes de la VUE SIMPLE qui
     * écrivent là ; en vue étendue, ces gestes se font dans d'autres écrans (Conception › Productions, la fiche d'une
     * pratique, un import), que le tableau ne voit pas : au retour, « Annuler » restait actif et défaisait le résultat
     * inscrit AVANT, par-dessus eux (mesuré sous Chromium, le 4 déc.). Le geste garde donc l'empreinte de cet état, et
     * ne s'annule que si elle n'a pas changé : aucun écrivain n'a plus à penser au tableau.
     * @returns {string}
     */
    function _empreinteHorsDesCases() {
        return JSON.stringify([db.getSync(cle('productions'), []), db.getSync(cle('pratiquesConfigurables'), []),
            (db.getSync(cle('groupesCours'), []) || []).map(g => g && [g.id, g.pratiqueId])]);
    }

    function _gesteAnnulable() {
        return !!_dernierGeste && _dernierGeste.cleStock === cle('evaluationsSauvegardees') && _auMemeLieu(_dernierGeste)
            && (_dernierGeste.horsDesCases === undefined || _dernierGeste.horsDesCases === _empreinteHorsDesCases());
    }

    /**
     * « Annuler » et ⌘Z (Ctrl+Z hors Mac) : défait le dernier geste fait au tableau, quel qu'il soit (niveau changé, case
     * vidée). Un seul niveau : le geste défait ne se refait pas. Rien ne s'écrit si la case a changé depuis.
     * @returns {string} 'defait', 'refuse', 'echec' ou 'rien'
     */
    function annuler() {
        if (!_gesteAnnulable()) {
            // Un geste d'un autre trimestre est oublié (règle d'avant le lot) ; un geste d'un autre lieu reste, il s'annule là-bas.
            if (_dernierGeste && _dernierGeste.cleStock !== cle('evaluationsSauvegardees')) _dernierGeste = null;
            return 'rien';
        }
        const geste = _dernierGeste;
        _recu = null;
        const stock = db.getSync(cle('evaluationsSauvegardees'), []) || [];
        const r = geste.lot ? _defaireLot(stock, geste.lot) : (geste.paire ? D().defairePaire(stock, geste) : D().defaireSaisie(stock, geste));
        _dernierGeste = null;
        if (r.action === 'defait') {
            if (sauvegarderDonneesSelonMode('evaluationsSauvegardees', r.evaluations, { geste: 'Tableau de notation' }) !== true) return 'echec';
            window._moyennesQualifies = null;
            window._moyennesToutes = null;
            _planifierIndices();
        }
        if (_estAffiche()) {
            rendre(geste.lot ? null : { da: geste.da, production: geste.productionId });
            if (!geste.lot) _annoncerNote(geste.da);
        }
        return r.action;
    }

    /**
     * Défait un LOT : la mise à jour des valeurs après le réglage des niveaux (vue simple, `noterGesteLot`). Chaque résultat
     * reprend la valeur qu'il portait, s'il porte encore celle que le lot lui a donnée ; un résultat changé depuis n'est pas touché.
     */
    function _defaireLot(stock, lot) {
        const parId = new Map(lot.map(x => [x.id, x]));
        let defaits = 0;
        const evaluations = stock.map(e => {
            const x = e && parId.get(e.id);
            if (!x || e.noteFinale !== x.apres || (x.niveau && String(e.niveauFinal) !== x.niveau)) return e;
            defaits++;
            return Object.assign({}, e, { noteFinale: x.avant });
        });
        return defaits ? { action: 'defait', evaluations } : { action: 'rien', evaluations: stock };
    }

    /** Vue simple : un geste qui a écrit plusieurs résultats d'un coup devient le dernier geste, que « Annuler » défait en entier. */
    function noterGesteLot(lot, groupes) {
        _dernierGeste = (lot && lot.length) ? { cleStock: cle('evaluationsSauvegardees'), lieu: { simple: true, groupe: null }, groupes: groupes || [], horsDesCases: _empreinteHorsDesCases(),
            lot: lot.map(x => ({ id: x.id, niveau: x.niveau, avant: x.avant, apres: x.apres })) } : null;
    }

    /**
     * OUBLIE LE DERNIER GESTE (amendement 7, 29 nov. 2026). « Annuler » ne défait que le DERNIER geste du tableau, et n'a
     * qu'un niveau. Un geste qui écrit AILLEURS que dans une case (les points d'une production, son nom, une colonne
     * ajoutée ou retirée, un réglage de la pratique) n'entre pas dans cette mémoire : sans ceci, « Annuler » touché juste
     * après défaisait l'inscription d'AVANT, par-dessus lui — un résultat disparaissait sans qu'on l'ait demandé (vu par
     * Grégoire sur l'iPad, 16 h 39). Ces gestes vident donc la mémoire : « Annuler » est grisé juste après eux.
     */
    function oublierLeDernierGeste() {
        _dernierGeste = null;
        _recu = null;
        const hote = _hote();
        const bouton = hote && hote.querySelector('#tn-annuler');
        if (bouton) bouton.disabled = true;
    }

    /** ⌘Z ou Ctrl+Z, quand le tableau est à l'écran et qu'on n'écrit pas dans un champ (son propre « annuler » passe d'abord). */
    function _surRaccourciAnnuler(e) {
        if (!_estAffiche() || !(e.metaKey || e.ctrlKey) || e.shiftKey || e.altKey || String(e.key).toLowerCase() !== 'z') return;
        const hote = _hote();
        if (!hote || hote.offsetParent === null) return;
        const cible = e.target;
        if (cible && (cible.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(cible.tagName || ''))) return;
        if (!_gesteAnnulable()) return;
        e.preventDefault();
        annuler();
    }

    function _planifierIndices() {
        clearTimeout(_minuteurIndices);
        _minuteurIndices = setTimeout(() => {
            if (typeof calculerEtStockerIndicesCP === 'function') calculerEtStockerIndicesCP();
        }, DELAI_INDICES_MS);
    }

    /** La valeur qu'une touche du clavier a désignée s'inscrit dans la case. */
    function _appliquer(bouton, valeur) {
        const ctx = construireContexte();
        if (ctx.etat !== 'ok') return;
        const focus = { da: bouton.dataset.da, production: bouton.dataset.production };
        ecrireCase(focus.da, focus.production, valeur);
        rendre(focus);
        _annoncerNote(focus.da);
    }

    /** Le lecteur d'écran entend la note qui change (zone `aria-live`). */
    function _annoncerNote(da) {
        const hote = _hote();
        const zone = hote && hote.querySelector('.tn-annonce');
        const case_ = hote && hote.querySelector(`.tn-case[data-da="${CSS.escape(da)}"]`);
        const rangee = case_ && case_.closest('tr');
        if (!zone || !rangee) return;
        const nom = rangee.querySelector('.tn-eleve').textContent;
        zone.textContent = `${nom} : ${rangee.querySelector('.tn-note-valeur').textContent} ${rangee.querySelector('.tn-note-detail').textContent}`.trim();
    }

    /** Ouvre le champ de nombre d'une case en points. Une production sans points ne reçoit pas de résultat : l'écran le dit. */
    function _ouvrirSaisie(da, production, pour, initial) {
        const ctx = construireContexte();
        if (ctx.etat !== 'ok') return;
        const p = ctx.productions.find(x => x.id === production);
        _panneau = null;
        if (!p || !D().pointsDeLaProduction(p)) { _saisie = null; _messageSaisie = MOTS.sansPoints; rendre({ da, production }); return; }
        _messageSaisie = '';
        _saisie = { da, production, pour: pour || 'modifier', initial, depart: _valeurDeDepart(ctx, da, p, pour) };
        rendre(null);
    }

    /** Ce que le champ montre en s'ouvrant : rien pour une reprise à inscrire ; sinon les points de la copie qu'on modifie
        (le premier résultat, la reprise, ou la seule copie de la case). */
    function _valeurDeDepart(ctx, da, production, pour) {
        if (pour === 'reprise') return '';
        const paire = D().paireDeLaCase(ctx.evaluations, da, production.id);
        const copie = paire ? (pour === 'premiere' ? paire.premiere : paire.reprise) : D().copieDeLaCase(ctx.evaluations, da, production.id);
        const points = copie ? D().pointsDeLaCopie(copie, D().pointsDeLaProduction(production)) : null;
        return points === null ? '' : D().formaterPoints(points);
    }

    /**
     * Inscrit ce que le champ d'une case en points porte, et le referme. Hors bornes : rien n'est inscrit, l'écran le dit.
     * Un champ vidé retire le résultat (pour une reprise à inscrire : rien ne se passe).
     */
    function _inscrireLaSaisie(champ) {
        const saisie = _saisie;
        if (!saisie || !champ) return;
        _saisie = null;   // avant tout rendu : le champ qui perd le curseur en étant retiré n'inscrit pas une seconde fois
        const focus = { da: saisie.da, production: saisie.production };
        const ctx = construireContexte();
        const production = ctx.etat === 'ok' ? ctx.productions.find(p => p.id === saisie.production) : null;
        const sur = production ? D().pointsDeLaProduction(production) : null;
        const lu = sur ? D().lireResultatEnPoints(champ.value, sur) : { refus: true };
        _messageSaisie = '';
        if (lu.refus) _messageSaisie = sur ? MOTS.horsBornes(D().formaterPoints(sur)) : MOTS.sansPoints;
        else if (lu.vide) { if (saisie.pour !== 'reprise' && saisie.pour !== 'premiere') ecrireCase(saisie.da, saisie.production, ''); }
        else ecrireCase(saisie.da, saisie.production, D().formaterPoints(lu.points), { pour: saisie.pour, points: { points: lu.points, sur } });
        rendre(focus);
        _annoncerNote(saisie.da);
    }

    function _fermerLaSaisie() {
        if (!_saisie) return;
        const focus = { da: _saisie.da, production: _saisie.production };
        _saisie = null;
        rendre(focus);
    }

    /** La phrase du reçu, lue AVANT l'écriture : ce qui part (nommé par son échelle de saisie) et ce qui vient. */
    function _phraseDuRecu(p, valeur) {
        const ctx = construireContexte();
        const copie = _copieVisee(ctx, p);
        const actuelle = _valeurVisee(ctx, p);
        const avant = actuelle === null ? null : _motDeLaValeur(actuelle, ctx, p.production, (copie && copie.echelleId) || null);
        if (valeur === '') return MOTS.recuRetire(avant || '');
        const apres = _motDeLaValeur(valeur, ctx, p.production);
        return avant === null ? MOTS.recuInscrit(apres) : MOTS.recuRemplace(avant, apres);
    }

    /** Le panneau inscrit la valeur choisie (ou confirmée), se ferme, et la note est annoncée. */
    function _ecrireDuPanneau(p, valeur, focus) {
        const phrase = _phraseDuRecu(p, valeur);
        _panneau = null;
        const action = ecrireCase(p.da, p.production, valeur, { pour: p.pour === 'modifier' ? undefined : p.pour });
        if (action === 'cree' || action === 'modifie' || action === 'retire') _recu = { da: p.da, production: p.production, phrase };
        rendre(focus);
        _annoncerNote(p.da);
    }

    /** Une valeur choisie au menu. Un résultat qui existe ne se remplace ni ne se retire sans confirmation ; le même
        niveau ne change rien ; une case vide s'inscrit tout de suite. */
    function _surChoixDuMenu(p, valeur, ctx, focus) {
        const actuelle = _valeurVisee(ctx, p);
        if (valeur === (actuelle === null ? '' : actuelle)) { _panneau = null; rendre(focus); return; }
        if (actuelle !== null) { _panneau = Object.assign({}, p, { confirmer: valeur, neuf: true }); rendre(focus); return; }
        _ecrireDuPanneau(p, valeur, focus);
    }

    /**
     * Un trimestre clos sans « Permission d'écriture » : les cases ne répondent plus (28 déc. 2026, cas vécu par Grégoire :
     * une case frôlée affichait « Non enregistré », et laissait croire à une note changée). L'écriture reste gardée par
     * js/modes.js ; ici, on ne l'offre simplement pas. Une case évaluée avec une grille s'ouvre toujours : elle se lit.
     */
    function _lectureSeule() {
        if (typeof window.estTrimestreArchive !== 'function' || !window.estTrimestreArchive()) return false;
        return !document.body.classList.contains('mode-ecriture-temp');
    }

    /** Un geste du panneau d'une case : « Modifier ce résultat », « Inscrire une reprise », un niveau, « Fermer ». */
    function _surGesteDuPanneau(bouton) {
        const p = _panneau;
        if (!p) return;
        const geste = bouton.dataset.tnGeste;
        const focus = { da: p.da, production: p.production };
        const ctx = construireContexte();
        if (geste === 'fermer' || ctx.etat !== 'ok' || _lectureSeule()) { _panneau = null; rendre(focus); return; }
        if (geste === 'niveau' || geste === 'vider') { _surChoixDuMenu(p, geste === 'vider' ? '' : bouton.dataset.valeur, ctx, focus); return; }
        if (geste === 'confirmer') {
            if (p.confirmer !== undefined) _ecrireDuPanneau(p, p.confirmer, focus);
            return;
        }
        if (ctx.points) { _ouvrirSaisie(p.da, p.production, geste); return; }
        _panneau = { da: p.da, production: p.production, pour: geste, neuf: true };
        rendre(focus);
    }

    /** Les deux boutons du reçu : « Annuler » défait le geste (la même fonction que le bandeau et ⌘Z), « Fermer » le range. */
    function _surGesteDuRecu(geste) {
        if (geste !== 'annuler' && geste !== 'fermerRecu') return false;
        const focus = _recu ? { da: _recu.da, production: _recu.production } : null;
        if (geste === 'annuler' && !_lectureSeule()) { annuler(); return true; }
        _recu = null;
        rendre(focus);
        return true;
    }

    function _surClic(e) {
        const gestePanneau = e.target.closest('[data-tn-geste]');
        if (gestePanneau && _surGesteDuRecu(gestePanneau.dataset.tnGeste)) return;
        if (gestePanneau) { _surGesteDuPanneau(gestePanneau); return; }
        const bouton = e.target.closest('.tn-case');
        if (!bouton) return;
        if (bouton.dataset.evaluation) {
            if (_presentation) return;   // vue simple : la copie se lit, elle s'ouvre en vue étendue
            if (typeof window.consulterEvaluationDepuisListe === 'function') window.consulterEvaluationDepuisListe(bouton.dataset.evaluation);
            return;
        }
        if (Date.now() < _clicDejaTraite) return;   // ce toucher a déjà ouvert sa case, à la sortie du champ précédent
        _toucherLaCase(bouton.dataset.da, bouton.dataset.production);
    }

    /** Un toucher sur une case qu'on peut écrire : le panneau, le champ de nombre, ou le niveau suivant. */
    function _toucherLaCase(da, production) {
        if (_lectureSeule()) return;
        _recu = null;
        const ctx = construireContexte();
        if (ctx.etat !== 'ok') return;
        // Une case qui porte déjà ses deux résultats, ou un résultat dans une pratique qui offre la reprise : le panneau
        // demande ce qu'on fait. Sans reprise offerte, la case se modifie directement, comme avant.
        const paire = D().paireDeLaCase(ctx.evaluations, da, production);
        if (paire || (ctx.repriseOfferte && D().copieDeLaCase(ctx.evaluations, da, production))) {
            _saisie = null;
            _messageSaisie = '';
            _panneau = { da, production, neuf: true };
            rendre({ da, production });
            return;
        }
        if (ctx.points) { _ouvrirSaisie(da, production, 'modifier'); return; }
        // 28 déc. 2026 : un toucher ne passe plus au niveau suivant (un frôlement changeait une note). Il ouvre le menu
        // des valeurs de la colonne ; une case vide s'inscrit au choix, une case qui porte un résultat demande de confirmer.
        _saisie = null;
        _messageSaisie = '';
        _panneau = { da, production, pour: 'modifier', neuf: true };
        rendre({ da, production });
    }

    /* Un toucher sur une AUTRE case pendant qu'un champ est ouvert : le champ perd le curseur, s'inscrit, et le tableau est
       redessiné avant que le toucher ne devienne un clic — le clic se perdrait (sa case n'est plus dans la page). On note
       donc la case visée dès que le doigt se pose ; la sortie du champ l'ouvre elle-même, et le clic qui suit est ignoré. */
    let _caseVisee = null;
    let _clicDejaTraite = 0;

    function _surPointeur(e) {
        const bouton = _saisie ? e.target.closest('.tn-case') : null;
        _caseVisee = (bouton && !bouton.dataset.evaluation) ? { da: bouton.dataset.da, production: bouton.dataset.production } : null;
    }

    /** Le clavier dans le champ d'une case en points : Entrée inscrit, Échap abandonne, Tab et les flèches haut et bas inscrivent puis passent à la case voisine. */
    function _surToucheDeLaSaisie(e) {
        const champ = e.target;
        const vers = { Tab: e.shiftKey ? [0, -1] : [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key];
        if (e.key === 'Escape') { e.preventDefault(); _fermerLaSaisie(); return; }
        if (e.key !== 'Enter' && !vers) return;
        e.preventDefault();
        const da = champ.dataset.da, production = champ.dataset.production;
        _inscrireLaSaisie(champ);
        const hote = _hote();
        const case_ = hote && hote.querySelector(`.tn-case[data-da="${CSS.escape(da)}"][data-production="${CSS.escape(production)}"]`);
        if (case_ && vers) _deplacer(case_, vers);
    }

    /** Le champ d'une case en points perd le curseur (un toucher ailleurs) : ce qu'il porte s'inscrit. */
    function _surSortieDeLaSaisie(e) {
        if (!_saisie || !e.target || !e.target.classList || !e.target.classList.contains('tn-saisie')) return;
        const visee = _caseVisee;
        _caseVisee = null;
        _inscrireLaSaisie(e.target);
        if (!visee) return;
        _clicDejaTraite = Date.now() + 500;
        _toucherLaCase(visee.da, visee.production);
    }

    const FLECHES = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] };

    function _deplacer(bouton, delta) {
        const cellule = bouton.closest('td');
        const rangee = cellule.parentElement;
        const col = Array.prototype.indexOf.call(rangee.children, cellule);
        const rangees = Array.from(rangee.parentElement.children);
        const cible = rangees[rangees.indexOf(rangee) + delta[0]];
        const td = cible ? cible.children[col + delta[1]] : rangee.children[col + delta[1]];
        const suivant = (cible || !delta[0]) && td ? td.querySelector('.tn-case') : null;
        if (suivant) _donnerLeFocus(suivant);
    }

    function _surTouche(e) {
        if (e.target.classList && e.target.classList.contains('tn-saisie')) { _surToucheDeLaSaisie(e); return; }
        const bouton = e.target.closest('.tn-case');
        if (!bouton || e.metaKey || e.ctrlKey || e.altKey) return;
        if (FLECHES[e.key]) { e.preventDefault(); _deplacer(bouton, FLECHES[e.key]); return; }
        // « Retour arrière » est la touche du tableau (sa légende) sur TOUTES ses cases, même celles qu'il ne vide pas
        // (une case faite avec une grille) : laissée au navigateur, elle ramenait à la page précédente sous WebKit
        // (mesuré le 9 nov. au banc, groupe 3). Safari la désactive par défaut depuis sa version 10 ; d'autres réglages non.
        if (e.key === 'Backspace' || e.key === 'Delete') e.preventDefault();
        if (bouton.dataset.evaluation || _lectureSeule()) return;
        const ctx = construireContexte();
        if (ctx.etat !== 'ok') return;
        if (ctx.points) { _surToucheEnPoints(e, bouton, ctx); return; }
        const valeur = D().valeurParTouche(_cycleDe(ctx, bouton.dataset.production), e.key);
        if (valeur === null) return;
        e.preventDefault();
        _appliquer(bouton, valeur);
    }

    /** En points, sur une case : un chiffre ouvre le champ avec ce chiffre ; Retour arrière vide la case (une case à deux
        résultats, ou dans une pratique qui offre la reprise, s'ouvre d'abord par son panneau : Entrée ou un toucher). */
    function _surToucheEnPoints(e, bouton, ctx) {
        const da = bouton.dataset.da, production = bouton.dataset.production;
        const aPanneau = !!D().paireDeLaCase(ctx.evaluations, da, production) || (ctx.repriseOfferte && !!D().copieDeLaCase(ctx.evaluations, da, production));
        if (/^[0-9]$/.test(e.key) && !aPanneau) { e.preventDefault(); _ouvrirSaisie(da, production, 'modifier', e.key); return; }
        if ((e.key === 'Backspace' || e.key === 'Delete') && !aPanneau) {
            ecrireCase(da, production, '');
            rendre({ da, production });
            _annoncerNote(da);
        }
    }

    function _poserEcoutes(hote) {
        if (hote._tnEcoutes) return;   // l'hôte reste, son contenu se réécrit : une seule paire d'écoutes
        hote._tnEcoutes = true;
        hote.addEventListener('click', _surClic);
        hote.addEventListener('keydown', _surTouche);
        hote.addEventListener('focusout', _surSortieDeLaSaisie);
        hote.addEventListener('pointerdown', _surPointeur, true);
        if (_ecoutesCommunes) return;   // deux hôtes (la sous-section, la vue simple), une seule paire d'écoutes communes
        _ecoutesCommunes = true;
        document.addEventListener('keydown', _surRaccourciAnnuler);
        window.addEventListener('resize', _marquerDebordement);
    }

    /** Vue simple : le tableau monté dans l'hôte donné, avec sa présentation. La sous-section de la vue étendue n'est pas touchée. */
    function afficherDans(presentation) {
        _presentation = presentation;
        _saisie = null; _panneau = null; _recu = null; _messageSaisie = '';
        rendre(null);
    }

    /** Vue simple quittée (autre écran, ou retour à la vue étendue) : l'hôte est vidé ; si la sous-section du tableau est
        celle de la vue étendue, son tableau est redessiné dans son hôte. */
    function quitterPresentation() {
        if (!_presentation) return;
        if (_presentation.hote) _presentation.hote.innerHTML = '';
        _presentation = null;
        if (_estAffiche()) rendre(null);
    }

    /**
     * Les notes du groupe actif, une par élève : la note du tableau (`simulerIndices`, la source de l'export) et ce que
     * dit sa dernière colonne. Pour l'écran « Note finale » de la vue simple : aucune règle n'est recopiée.
     * `manquants` : les cases « à saisir » des productions qui peuvent compter (une colonne écartée du calcul ou sans points n'attend rien).
     * @returns {{etat: string, finales: boolean, manquants: number, lignes: Array<{da, nom, prenom, note: (number|null), detail: string}>}}
     */
    function notesDuGroupe() {
        const ctx = construireContexte();
        // « Par standards » (vue simple, 21 nov. 2026) : les notes du moteur des cibles, par le tableau des cibles.
        if (ctx.etat === 'cibles') return window.TableauCibles.notesDuGroupe(ctx);
        if (ctx.etat !== 'ok' && ctx.etat !== 'aucune-production') return { etat: ctx.etat, finales: false, lignes: [], cumulativeSansPoints: ctx.cumulativeSansPoints || null };
        const attendues = ctx.productions.filter(p => !(ctx.hors && ctx.hors.has(p.id)) && !(ctx.points && !D().pointsDeLaProduction(p)));
        let manquants = 0;
        const lignes = ctx.etudiants.map(e => {
            const r = _resultatEleve(e.da, ctx);
            manquants += attendues.filter(p => _caseEnAttente(e, p, ctx, r)).length;
            const detail = r.note === null ? (r.cause || (r.aDesCopies ? MOTS.nonCalculable : MOTS.enAttente)) : r.detail;
            return { da: e.da, nom: e.nom || '', prenom: e.prenom || '', note: r.note, detail };
        });
        return { etat: ctx.etat, finales: !!(ctx.config && ctx.config.notesFinales === true), manquants, lignes, famille: ctx.famille, pratiqueNom: ctx.pratiqueNom, types: ctx.types || [] };
    }

    /** La sous-section Évaluation › Tableau de notation : son ouverture (navigation.js), et « Consulter » ou « Modifier »
        un résultat saisi sans grille, depuis la Liste. Hors de la sous-section, y aller : son ouverture rappelle cette fonction. */
    function afficher() {
        if (typeof afficherSousSection === 'function' && typeof sousSectionActive !== 'undefined' && sousSectionActive !== 'evaluations-tableau') {
            afficherSousSection('evaluations-tableau');
            return;
        }
        rendre(null);
        const titre = _hote() && _hote().querySelector('.tn-titre');
        if (titre) titre.focus();
    }

    /**
     * Le geste de la bascule (20 déc. 2026). N'écrit que la préférence de l'appareil, jamais une donnée ; dans la démo,
     * rien ne se retient hors de la visite. Le bouton choisi reprend le focus après le rendu.
     * @param {string} mode - 'niveau' ou 'chiffree' ; toute autre valeur vaut 'niveau'
     */
    function afficherEn(mode) {
        const choix = mode === NOTE_CHIFFREE ? NOTE_CHIFFREE : NIVEAU;
        if (choix === _affichageChoisi()) return;
        _affichage = choix;
        if (!(typeof estEnModeDemo === 'function' && estEnModeDemo())) {
            try { window.localStorage.setItem(CLE_AFFICHAGE, choix); } catch (e) { /* stockage refusé : le choix vaut pour la page */ }
        }
        if (!_estAffiche()) return;
        rendre(null);
        const bouton = _hote() && _hote().querySelector(`.tn-affichage-choix[data-param="${choix}"]`);
        if (bouton) bouton.focus({ preventScroll: true });
    }

    /** Appelé quand la Liste se recharge (groupe-cours changé, évaluation enregistrée ailleurs). */
    function rafraichirSiAffiche() {
        if (_estAffiche()) rendre(null);
    }

    window.TableauNotation = {
        afficher,              // la sous-section (navigation.js), « Consulter » et « Modifier » de la Liste
        annuler,               // le bouton « Annuler » ; ⌘Z passe par la même fonction
        afficherEn,            // la bascule « Afficher : Niveau | Note chiffrée » (20 déc. 2026)
        rafraichirSiAffiche,   // initialiserListeEvaluations
        afficherDans,          // vue simple : le tableau dans l'écran « Résultats »
        quitterPresentation,   // vue simple quittée
        notesDuGroupe,         // vue simple : l'écran « Note finale »
        noterGesteLot,         // vue simple : la mise à jour des valeurs, que « Annuler » défait en un geste
        oublierLeDernierGeste, // vue simple : un geste hors des cases (points, colonne, réglage) vide la mémoire d'« Annuler »
        normeDeLEleve,         // le profil et le PDF : la norme du tableau pour une personne (11 nov. 2026)
        MOTS,                  // vue simple : les mots validés, repris tels quels (gelés)
        construireHTML,        // exposés pour le banc (tests/unit/tableau-notation-1.test.js)
        phraseRegleStd, phraseDuGesteEnPoints,
        couleurSure
    };
})();
