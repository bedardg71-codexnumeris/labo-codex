/**
 * LA VUE D'ORTHOPÉDAGOGIE : lot 1 (2 déc. 2026)
 *
 * Une personne seule y ouvre le dossier d'un·e élève, inscrit une séance, pose un niveau ou une remarque sur un
 * processus, et relit le dossier. AUCUNE NOTE, nulle part.
 *
 * ELLE REÇOIT SON HÔTE, comme le tableau de notation : `afficherDans(hote, requetes)`. Elle ne connaît ni la navigation,
 * ni le contexte actif, ni la liste du trimestre : tout ce qu'elle demande passe par `requetes`, que l'hôte fournit
 * (js/orthopedagogie/hote-orthopedagogie.js) :
 *   requetes.service()        → { coursId, nom, eleves: [{ da, nom, prenom }] } ou null
 *   requetes.anonyme()        → vrai quand l'écran ne doit dire aucun nom
 *   requetes.barres()         → { haut, bas } : les deux rangées de la navigation de la vue, dans le bandeau du haut
 *                                (index.html, #ortho-navigation et #ortho-sous-navigation) ; la vue les remplit
 *   requetes.montrer()        → la section de la vue revient à l'écran (on la quitte pour l'Aide, depuis le menu)
 * Elle n'écrit que par `DossiersService` (js/orthopedagogie/dossiers-service.js), seul écrivain du magasin.
 *
 * Mots de l'écran : PROPOSÉS, numérotés dans plans de travail/TEXTES-2026-12-02-ortho-lot-1.md (le numéro est en
 * commentaire à droite de chaque texte). Tutoiement ; seul·e l'intervenant·e les lit.
 * Sécurité : tout texte de l'intervenant·e passe par `esc` ; aucun gestionnaire en ligne (`data-action`).
 *
 * LA NAVIGATION (lot 3, 7 déc. 2026 ; plans de travail/RAPPORT-2026-12-07-ortho-navigation-et-menu.md) : deux onglets
 * dans le bandeau du haut, « Dossiers » et « Réglages du service », à la manière de la navigation principale de la vue
 * étendue ; sous « Réglages du service », une deuxième rangée, « Processus », « Échelle », « Interventions », à la manière
 * de sa sous-navigation. Les écrans : 'dossiers' et 'dossier' (onglet « Dossiers ») ; 'processus', 'echelle' et
 * 'interventions' (onglet « Réglages du service »). Le nom du second onglet est PROVISOIRE : il vit en UN point,
 * `NOM_REGLAGES`, et tout texte qui le cite le lit là.
 */
(function () {
    'use strict';

    /** Le nom PROVISOIRE du second onglet (lot 3, 7 déc. 2026 : « Réglages du service ») : changer ici suffit. */
    const NOM_REGLAGES = 'Réglages du service';                                                      // T2

    const MOTS = Object.freeze({
        ongletDossiers: 'Dossiers',                                                                  // T1
        ongletReglages: NOM_REGLAGES,                                                                // T2
        introDossiers: 'Un dossier par élève. Tu y inscris tes séances et tu y suis chaque processus.',   // T3
        aucunEleve: 'Ce service n\'a encore aucun·e élève. Ajoute-les dans la vue étendue, sous Cadre.',  // T4
        titreOuverts: 'Dossiers ouverts',                                                            // T5
        titreSansDossier: 'Élèves sans dossier',                                                     // T6
        ouvrirDossier: 'Ouvrir le dossier',                                                          // T7
        relire: 'Relire le dossier',                                                                 // T8
        compteSeances: (n) => (n === 0 ? 'Aucune séance' : n === 1 ? '1 séance' : `${n} séances`),   // T9
        retour: 'Tous les dossiers',                                                                 // T10
        dossierOuvertLe: (date) => `Dossier ouvert le ${date}.`,                                     // T11
        inscrireSeance: 'Inscrire une séance',                                                       // T14
        inscrireObservation: 'Inscrire une observation',                                             // T15
        titreProcessus: 'Processus',                                                                 // T16
        aucunProcessus: `Aucun processus pour l'instant. Ajoute-les sous « ${NOM_REGLAGES} », à « Processus ».`,   // T17
        dernierNiveau: 'Dernier niveau inscrit',                                                     // T18
        aucunNiveau: 'Aucun niveau inscrit',                                                         // T19
        le: (date) => `le ${date}`,                                                                  // T20
        traces: (n) => (n === 1 ? '1 trace' : `${n} traces`),                                        // T21
        remarque: 'Remarque',                                                                        // T22
        annulee: 'Annulée',                                                                          // T23
        annuler: 'Annuler',                                                                          // T24
        confirmerAnnulation: 'Confirmer l\'annulation',                                              // T25
        garder: 'Garder',                                                                            // T26
        seanceDu: (date) => `Séance du ${date}`,                                                     // T29
        observerDansSeance: 'Inscrire une observation dans cette séance',                            // T31
        // T12, T13, T27, T28 et T30 sont RETIRÉS au lot 2 (3 déc. 2026) : la relecture par épisode les remplace (T105 et suivants).
        aucuneObservationSeance: 'Aucune observation dans cette séance.',                            // T32
        // Le formulaire de la séance
        titreSeance: 'Nouvelle séance',                                                              // T33
        champDate: 'Date',                                                                           // T34
        champDescription: 'Ce qui s\'est fait',                                                      // T35
        aideDescription: 'Quelques mots suffisent.',                                                 // T36
        boutonSeance: 'Inscrire la séance',                                                          // T37
        fermer: 'Fermer sans inscrire',                                                              // T38
        // Le formulaire de l'observation
        titreObservation: 'Nouvelle observation',                                                    // T39
        dansLaSeance: (date) => `Dans la séance du ${date}.`,                                        // T40
        sansSeance: 'Sans séance. Elle paraîtra à sa date dans le dossier.',                         // T41
        champProcessus: 'Processus',                                                                 // T42
        choisirProcessus: 'Choisis un processus',                                                    // T43
        champNiveau: 'Niveau',                                                                       // T44
        sansNiveau: 'Aucun niveau, une simple remarque',                                             // T45
        champCriteres: 'Critères observés',                                                          // T46
        champRemarque: 'Remarque',                                                                   // T47
        boutonObservation: 'Inscrire l\'observation',                                                // T48
        // Processus et échelle
        introProcessus: 'Un processus est ce que tu suis d\'une séance à l\'autre. Ses critères sont facultatifs.',   // T49
        ajouterProcessus: 'Ajouter un processus',                                                    // T50
        modifier: 'Modifier',                                                                        // T51
        champNomProcessus: 'Nom du processus',                                                       // T52
        champCriteresProcessus: 'Critères, un par ligne (facultatif)',                               // T53
        boutonProcessus: 'Enregistrer le processus',                                                 // T54
        compteCriteres: (n) => (n === 0 ? 'Sans critère' : n === 1 ? '1 critère' : `${n} critères`),   // T55
        titreEchelle: 'Échelle du service',                                                          // T56
        introEchelle: 'Une seule échelle pour tout le service. Donne à chaque niveau un code et un nom, du plus bas au plus haut. Aucun niveau ne devient une note.',   // T57
        echelleProposee: 'Voici une échelle de départ. Change-la à ta guise, puis enregistre-la.',   // T58
        champCode: 'Code',                                                                           // T59
        champNom: 'Nom',                                                                             // T60
        niveauRang: (n) => `Niveau ${n}`,                                                            // T61
        ajouterNiveau: 'Ajouter un niveau',                                                          // T62
        retirer: 'Retirer',                                                                          // T63
        boutonEchelle: 'Enregistrer l\'échelle',                                                     // T64
        // Ce que l'écran répond
        faitDossier: 'Dossier ouvert.',                                                              // T65
        faitSeance: 'Séance inscrite.',                                                              // T66
        faitObservation: 'Observation inscrite.',                                                    // T67
        faitAnnulation: 'Observation annulée. Elle reste au dossier, barrée.',                       // T68
        faitProcessus: 'Processus enregistré.',                                                      // T69
        faitEchelle: 'Échelle enregistrée.',                                                         // T70
        echec: 'Rien n\'a été enregistré. Réessaie.',                                                // T71
        sansService: 'Aucun service n\'est actif.',                                                  // T72
        pseudonyme: (n) => `Dossier ${n}`,                                                           // T73
        sansNom: 'Élève sans nom',                                                                   // T74
        daLibelle: 'DA',                                                                             // T76
        // ===== Lot 2 (3 déc. 2026) : l'épisode de service, l'intervention, les retouches. PROPOSÉS, numérotés à la suite
        // dans plans de travail/TEXTES-2026-12-03-ortho-lot-2.md.
        titreEpisodeEnCours: 'Épisode de service en cours',                                          // T105
        episodeDepuis: (date) => `Depuis le ${date}.`,                                               // T106
        titreAucunEpisode: 'Aucun épisode de service en cours',                                      // T107
        aucunEpisodeAide: 'Ouvre un nouvel épisode quand le service reprend. Les épisodes fermés restent lisibles plus bas.',   // T108
        fermerEpisode: 'Fermer l\'épisode',                                                          // T109
        titreFermer: 'Fermer l\'épisode de service',                                                 // T110
        champFin: 'Date de fin',                                                                     // T111
        aideFermer: 'Rien ne s\'efface. L\'épisode reste au dossier, replié, et tu pourras le rouvrir.',   // T112
        renoncer: 'Ne rien changer',                                                                 // T113
        ouvrirEpisode: 'Ouvrir un nouvel épisode',                                                   // T114
        titreOuvrirEpisode: 'Nouvel épisode de service',                                             // T115
        champDebut: 'Date de début',                                                                 // T116
        boutonOuvrirEpisode: 'Ouvrir l\'épisode',                                                    // T117
        rouvrirDernier: (date) => `Rouvrir l'épisode fermé le ${date}`,                              // T118
        titreFermes: 'Épisodes fermés',                                                              // T119
        episodeFerme: (debut, fin) => `Épisode de service du ${debut} au ${fin}`,                    // T120
        seanceOuvrira: 'Aucun épisode de service n\'est en cours. Inscrire cette séance en ouvrira un, à la date d\'aujourd\'hui.',   // T121
        faitSeanceEpisode: 'Séance inscrite. Un épisode de service s\'est ouvert aujourd\'hui.',     // T122
        faitFermer: 'Épisode fermé. Il reste au dossier, sous « Épisodes fermés ».',                 // T123
        faitRouvrir: 'Épisode rouvert.',                                                             // T124
        faitOuvrirEpisode: 'Épisode ouvert.',                                                        // T125
        episodeVide: 'Rien d\'inscrit dans cet épisode pour l\'instant.',                            // T126
        titreSeances: 'Séances',                                                                     // T127
        titreSansIntervention: 'Séances sans intervention',                                          // T128
        titreObsSansSeance: 'Observations sans séance',                                              // T129
        // L'intervention
        titreInterventions: 'Interventions',                                                         // T130
        ajouterIntervention: 'Ajouter une intervention',                                             // T131
        titreIntervention: 'Nouvelle intervention',                                                  // T132
        champNomIntervention: 'Nom de l\'intervention',                                              // T133
        banque: 'Déjà employées dans ce service',                                                    // T134
        champBesoin: 'Besoin auquel elle répond',                                                    // T135
        champFinFacultative: 'Date de fin (facultative)',                                            // T136
        boutonIntervention: 'Ajouter l\'intervention',                                               // T137
        besoinLibelle: 'Besoin',                                                                     // T138
        interventionDepuis: (date) => `Depuis le ${date}`,                                           // T139
        interventionDuAu: (debut, fin) => `Du ${debut} au ${fin}`,                                   // T140
        terminee: 'Terminée',                                                                        // T141
        terminer: 'Terminer l\'intervention',                                                        // T142
        titreTerminer: (nom) => `Terminer « ${nom} »`,                                               // T143
        aideTerminer: 'Rien ne s\'efface. L\'intervention et ses séances restent au dossier, et tu pourras la reprendre.',   // T144
        boutonTerminer: 'Terminer',                                                                  // T145
        reprendre: 'Reprendre l\'intervention',                                                      // T146
        aucuneSeanceIntervention: 'Aucune séance rattachée pour l\'instant.',                        // T147
        champIntervention: 'Intervention',                                                           // T148
        aucuneIntervention: 'Aucune intervention',                                                   // T149
        interventionDeLaSeance: (date) => `Intervention de la séance du ${date}`,                    // T150
        optionTerminee: (nom) => `${nom} (terminée)`,                                                // T151
        faitIntervention: 'Intervention ajoutée.',                                                   // T152
        faitTerminer: 'Intervention terminée. Elle reste au dossier.',                               // T153
        faitReprendre: 'Intervention reprise.',                                                      // T154
        faitRattacher: (nom) => `Séance rattachée à « ${nom} ».`,                                    // T155
        faitDetacher: 'Séance détachée de son intervention.',                                        // T156
        // Les retouches de l'essai du 2 déc.
        choisirNiveau: 'Choisis…',                                                                   // T157
        niveauRequis: 'Choisis un niveau, ou « Aucun niveau, une simple remarque ».',                // T158
        daProvisoire: 'DA provisoire',                                                               // T159
        // ===== Lot 3 (7 déc. 2026) : la navigation et l'écran « Interventions ». PROPOSÉS, numérotés à la suite
        // dans plans de travail/TEXTES-2026-12-07-ortho-navigation-et-menu.md.
        navigation: 'Navigation de la vue',                                                          // T178
        sousProcessus: 'Processus',                                                                  // T179
        sousEchelle: 'Échelle',                                                                      // T180
        sousInterventions: 'Interventions',                                                          // T181
        introInterventions: 'Les interventions déjà employées dans ce service, une fois chacune. Tu y corriges un nom. Rien ne s\'efface ici.',   // T182
        aucuneInterventionBanque: 'Aucune intervention pour l\'instant. Tu en ajoutes une dans le dossier d\'un·e élève.',   // T183
        usage: (interventions, dossiers) => `${interventions === 1 ? '1 intervention' : `${interventions} interventions`}, ${dossiers === 1 ? '1 dossier' : `${dossiers} dossiers`}`,   // T184
        corrigerNom: 'Corriger le nom',                                                              // T185
        champNomCorrige: (nom) => `Nouveau nom pour « ${nom} »`,                                     // T186
        aideCorriger: 'Le nom change dans chaque dossier où il paraît, épisodes fermés compris. Le besoin, les dates et les séances ne changent pas.',   // T187
        boutonNom: 'Enregistrer le nom',                                                             // T188
        faitNom: (n) => (n === 1 ? 'Nom corrigé dans 1 intervention.' : `Nom corrigé dans ${n} interventions.`),   // T189
        // ===== Lot 4 (10 déc. 2026) : les codes d'une copie et le diagnostic erreurs-mots, sans note. PROPOSÉS, numérotés
        // dans plans de travail/TEXTES-2026-12-10-ortho-lot-4-codes-sur-copie.md (T201 à T212 : les refus, dossiers-service.js).
        sousCodes: 'Codes',                                                                          // T213
        titreCodes: 'Grille de codes',                                                               // T214
        introCodes: 'Les codes que tu poses sur une copie, chacun avec son nom. La famille est facultative : elle regroupe des codes dans le diagnostic. Aucun code ne devient une note.',   // T215
        aucunCode: 'Aucun code pour l\'instant. Ajoute le premier.',                                  // T216
        champCodeCopie: 'Code',                                                                      // T217
        champNomCode: 'Nom',                                                                         // T218
        champFamille: 'Famille (facultative)',                                                       // T219
        codeRang: (n) => `Code ${n}`,                                                                // T220
        ajouterCode: 'Ajouter un code',                                                              // T221
        champSeuil: 'Seuil du diagnostic',                                                           // T222
        seuilAvant: '1 erreur aux',                                                                  // T223
        seuilApres: 'mots',                                                                          // T224
        aideSeuil: '30 mots d\'office, comme à l\'épreuve uniforme de français. Il se lit à côté du rapport de chaque copie.',   // T225
        boutonCodes: 'Enregistrer la grille',                                                        // T226
        faitCodes: 'Grille de codes enregistrée.',                                                   // T227
        // Le relevé d'une copie, dans le dossier
        titreReleves: 'Copies relevées',                                                             // T228
        aucunReleve: 'Aucune copie relevée pour l\'instant.',                                         // T229
        releverCopie: 'Relever une copie',                                                           // T230
        titreReleve: 'Relever les codes d\'une copie',                                                // T231
        champMots: 'Nombre de mots de la copie',                                                     // T232
        champSeanceReleve: 'Séance',                                                                 // T233
        aucuneSeanceReleve: 'Aucune séance',                                                         // T234
        champComptes: 'Combien de fois chaque code',                                                 // T235
        champRemarqueReleve: 'Remarque (facultative)',                                               // T236
        boutonReleve: 'Enregistrer le relevé',                                                       // T237
        sansCodesReleve: 'Ta grille de codes est vide. Monte-la d\'abord, puis reviens relever la copie.',   // T238
        allerCodes: 'Monter ma grille de codes',                                                     // T239
        faitReleve: 'Copie relevée.',                                                                // T240
        faitAnnulationReleve: 'Relevé annulé. Il reste au dossier, barré.',                          // T241
        // Le diagnostic : le rapport erreurs-mots, jamais une note. L'arrondi est à l'unité (à confirmer par Grégoire).
        unErreurAux: (motsParErreur) => { const n = Math.round(motsParErreur); return n <= 1 ? '1 erreur par mot' : `1 erreur aux ${n} mots`; },   // T242
        aucuneErreur: (mots) => `Aucune erreur sur ${mots} mots`,                                    // T243
        seuil: (n) => `Seuil : 1 erreur aux ${n} mots`,                                              // T244
        motsEtErreurs: (mots, erreurs) => `${mots} mots, ${erreurs === 0 ? 'aucune erreur' : erreurs === 1 ? '1 erreur' : `${erreurs} erreurs`}`,   // T245
        parCode: 'Par code',                                                                         // T246
        parFamille: 'Par famille',                                                                   // T247
        foisCode: (n) => (n === 0 ? 'aucune' : n === 1 ? '1 fois' : `${n} fois`),                    // T248
        diagnosticLibelle: 'Rapport erreurs-mots'                                                    // T249
    });

    /** Les écrans de la vue, par onglet du bandeau. */
    const ECRANS_REGLAGES = Object.freeze(['processus', 'echelle', 'codes', 'interventions']);   // ↻ lot 4 (10 déc. 2026) : « Codes »

    /** La valeur du menu « Niveau » qui veut dire « aucun niveau » : un choix explicite, jamais le départ du menu. */
    const SANS_NIVEAU = '__remarque';

    let _hote = null;
    let _requetes = null;
    // L'écran 'accueil' (js/orthopedagogie/accueil-ortho.js, 8 déc. 2026) ouvre la vue.
    let _ecran = 'accueil';         // 'accueil' | 'dossiers' | 'dossier' | 'processus' | 'echelle' | 'interventions'
    let _semaine = 0;               // la semaine de l'agenda de l'accueil, en semaines depuis la semaine en cours
    let _dossierId = null;
    let _formulaire = null;         // null | { type: 'seance' | 'observation' | 'processus' | 'intervention' | 'fermer' | 'ouvrirEpisode' | 'terminer' | 'nom', … le brouillon }
    let _ouverts = new Set();       // les replis ouverts (`data-repli`), relus à l'écran avant chaque rendu : un rendu ne les referme pas
    let _echelleBrouillon = null;   // les lignes de l'échelle en cours de saisie, ou null (celles du service)
    let _codesBrouillon = null;     // lot 4 : les lignes de la grille de codes en cours de saisie ({ lignes, seuil }), ou null (celles du service)
    let _annulation = null;         // l'observation dont on a demandé l'annulation : elle se fait au second geste
    let _message = null;            // { type: 'succes' | 'erreur', texte }
    let _focus = null;              // l'id à qui rendre le focus après le rendu

    const DS = () => window.DossiersService;

    function esc(t) {
        return (typeof window.echapperHtml === 'function') ? window.echapperHtml(t) : String(t == null ? '' : t)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    /* ------------------------------------------------------------------ Lire */

    function _service() { return (_requetes && typeof _requetes.service === 'function') ? _requetes.service() : null; }
    function _anonyme() { return !!(_requetes && typeof _requetes.anonyme === 'function' && _requetes.anonyme()); }

    /** « 2 décembre 2026 », par la seule source des dates en lettres (js/date-en-lettres.js) ; illisible : telle quelle. */
    function dateEnMots(iso) {
        const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso == null ? '' : iso));
        if (!m || typeof window.dateEnLettres !== 'function') return String(iso == null ? '' : iso);
        return window.dateEnLettres(new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))) || String(iso);
    }

    /** Le nom d'un dossier à l'écran ; en anonymisation, son rang parmi les dossiers du service. */
    function nomDuDossier(dossier, rang) {
        if (_anonyme()) return MOTS.pseudonyme(rang);
        const nom = [dossier.prenom, dossier.nom].map(x => String(x || '').trim()).filter(Boolean).join(' ');
        return nom || MOTS.sansNom;
    }

    /** Les élèves du service qui n'ont pas de dossier (par DA ; sans DA, par nom et prénom). */
    function elevesSansDossier(eleves, dossiers) {
        const das = new Set(dossiers.map(d => String(d.da || '')).filter(Boolean));
        const noms = new Set(dossiers.map(d => (String(d.nom || '') + '|' + String(d.prenom || '')).toLocaleLowerCase('fr')));
        return (Array.isArray(eleves) ? eleves : []).filter(e => e && (String(e.da || '') !== ''
            ? !das.has(String(e.da)) : !noms.has((String(e.nom || '') + '|' + String(e.prenom || '')).toLocaleLowerCase('fr'))));
    }

    /* ------------------------------------------------------------------ Le rendu */

    function _messageHTML() {
        if (!_message) return '<div class="ortho-annonce" role="status" aria-live="polite"></div>';
        const classe = _message.type === 'erreur' ? 'ortho-erreur' : 'ortho-succes';
        return `<div class="ortho-annonce" role="status" aria-live="polite"><p class="${classe}">${esc(_message.texte)}</p></div>`;
    }

    /** L'onglet du bandeau auquel appartient un écran : 'dossiers' ou 'reglages'. */
    function ongletDe(ecran) { return ecran === 'accueil' ? 'accueil' : ECRANS_REGLAGES.indexOf(ecran) !== -1 ? 'reglages' : 'dossiers'; }

    /**
     * Un bouton d'une rangée. `actif` : l'onglet de l'écran affiché. `aria-current` : « page » sur l'écran même ; « true »
     * sur « Dossiers » quand un dossier est ouvert (on est DANS cet onglet, sur une page à lui).
     */
    function _boutonNav(ecran, mot, actif, courant) {
        return `<button type="button" data-action="VueOrthopedagogie.aller" data-param="${esc(ecran)}"${actif ? ' class="actif"' : ''}${courant ? ` aria-current="${courant}"` : ''}>${esc(mot)}</button>`;
    }

    /** « Accueil » paraît dès que le service a un dossier : avant, il n'aurait rien à montrer (la vue s'ouvre sur « Dossiers »). */
    function _avecAccueil() {
        const service = _service();
        if (!window.AccueilOrtho || !service || !service.coursId || !DS()) return false;
        return DS().lireService(service.coursId).dossiers.length > 0;
    }

    /**
     * La rangée du haut, dans le bandeau : « Accueil » (dès le premier dossier), « Dossiers », « Réglages du service ». Hors de la section de la vue (l'Aide,
     * ouverte par le menu), aucun onglet n'est actif : chacun y ramène. Pure (lit l'état de la vue).
     * @param {boolean} [dansLaVue] - la section de la vue est à l'écran (défaut : oui)
     */
    function construireNavigationHTML(dansLaVue) {
        const ici = dansLaVue !== false;
        const onglet = ongletDe(_ecran);
        const avecAccueil = _avecAccueil();
        return `<div class="navigation-boutons">
            ${avecAccueil ? _boutonNav('accueil', 'Accueil', ici && onglet === 'accueil', ici && onglet === 'accueil' ? 'page' : '') : ''}
            ${_boutonNav('dossiers', MOTS.ongletDossiers, ici && onglet === 'dossiers', ici && onglet === 'dossiers' ? (_ecran === 'dossiers' ? 'page' : 'true') : '')}
            ${_boutonNav('processus', MOTS.ongletReglages, ici && onglet === 'reglages', ici && onglet === 'reglages' ? 'true' : '')}</div>`;
    }

    /** La deuxième rangée : sous « Réglages du service » seulement ; sous « Dossiers », rien. Pure. */
    function construireSousNavigationHTML(dansLaVue) {
        if (dansLaVue === false || ongletDe(_ecran) !== 'reglages') return '';
        const mots = { processus: MOTS.sousProcessus, echelle: MOTS.sousEchelle, codes: MOTS.sousCodes, interventions: MOTS.sousInterventions };
        return ECRANS_REGLAGES.map(e => _boutonNav(e, mots[e], _ecran === e, _ecran === e ? 'page' : '')).join('');
    }

    function _enteteHTML(service) {
        return `<header class="ortho-entete"><h2 class="ortho-titre" id="ortho-titre" tabindex="-1">${esc(service.nom)}</h2></header>`;
    }

    /* ---------- L'écran des dossiers ---------- */

    function _ecranDossiersHTML(service, range) {
        const dossiers = range.dossiers;
        const sans = elevesSansDossier(service.eleves, dossiers);
        const anonyme = _anonyme();
        const ouverts = dossiers.map((d, i) => {
            const n = DS().seancesDuDossier(d).length;
            return `<li class="ortho-ligne">
                <span class="ortho-ligne-nom">${esc(nomDuDossier(d, i + 1))}</span>
                <span class="ortho-ligne-detail">${esc(MOTS.compteSeances(n))}</span>
                <button type="button" class="btn btn-principal" data-action="VueOrthopedagogie.relire" data-param="${esc(d.id)}">${esc(MOTS.relire)}</button>
            </li>`;
        }).join('');
        const aOuvrir = sans.map((e, i) => {
            const nom = anonyme ? MOTS.pseudonyme(dossiers.length + i + 1) : ([e.prenom, e.nom].map(x => String(x || '').trim()).filter(Boolean).join(' ') || MOTS.sansNom);
            return `<li class="ortho-ligne">
                <span class="ortho-ligne-nom">${esc(nom)}</span>
                <button type="button" class="btn" data-action="VueOrthopedagogie.ouvrirDossier" data-param="e${i}">${esc(MOTS.ouvrirDossier)}</button>
            </li>`;
        }).join('');
        if (!dossiers.length && !sans.length) return `<p class="ortho-intro">${esc(MOTS.introDossiers)}</p><p class="ortho-vide">${esc(MOTS.aucunEleve)}</p>`;
        return `<p class="ortho-intro">${esc(MOTS.introDossiers)}</p>
            ${dossiers.length ? `<section class="ortho-bloc" aria-labelledby="ortho-t-ouverts"><h3 id="ortho-t-ouverts" class="ortho-sous-titre">${esc(MOTS.titreOuverts)}</h3><ul class="ortho-liste" id="ortho-dossiers-ouverts">${ouverts}</ul></section>` : ''}
            ${sans.length ? `<section class="ortho-bloc" aria-labelledby="ortho-t-sans"><h3 id="ortho-t-sans" class="ortho-sous-titre">${esc(MOTS.titreSansDossier)}</h3><ul class="ortho-liste" id="ortho-eleves-sans-dossier">${aOuvrir}</ul></section>` : ''}`;
    }

    /* ---------- L'écran d'un dossier ---------- */

    /** Ce qu'on peut faire d'une trace : rien si elle est annulée (le mot le dit), « Annuler », puis le second geste. */
    function _gesteDeTraceHTML(id, annulee, annulable) {
        if (annulee) return `<span class="ortho-etiquette-annulee">${esc(MOTS.annulee)}</span>`;
        if (_annulation === id) {
            return `<span class="ortho-trace-gestes"><button type="button" class="btn btn-secondaire" id="ortho-confirmer-${esc(id)}" data-action="VueOrthopedagogie.confirmerAnnulation" data-param="${esc(id)}">${esc(MOTS.confirmerAnnulation)}</button>
                <button type="button" class="btn" data-action="VueOrthopedagogie.garder">${esc(MOTS.garder)}</button></span>`;
        }
        return annulable ? `<span class="ortho-trace-gestes"><button type="button" class="ortho-lien" data-action="VueOrthopedagogie.demanderAnnulation" data-param="${esc(id)}">${esc(MOTS.annuler)}</button></span>` : '';
    }

    /** Une trace : sa date, son niveau ou « Remarque », ses critères respectés, sa remarque ; annulée, elle est barrée. */
    function _traceHTML(t, echelle, options) {
        const o = options || {};
        const i = t.inscription;
        const IC = window.InscriptionsCibles;
        const niveau = IC.lireNiveau(i.niveau);
        const annulee = !!t.annulation;
        const respectes = (i.criteres || []).filter(k => k && k.respecte === true).map(k => `<li>${esc(k.texte)}</li>`).join('');
        const ou = (o.avecProcessus && t.cible) ? `<span class="ortho-trace-processus">${esc(t.cible.etiquette)}</span>` : '';
        const quand = o.sansDate ? '' : `<span class="ortho-trace-date">${esc(dateEnMots(i.date))}</span>`;
        const seance = (o.avecSeance && t.seance) ? `<span class="ortho-trace-seance">${esc(MOTS.seanceDu(dateEnMots(t.seance.date)))}</span>` : '';
        const geste = _gesteDeTraceHTML(i.id, annulee, o.annulable);
        return `<li class="ortho-trace${annulee ? ' ortho-trace-annulee' : ''}" data-observation="${esc(i.id)}">
            <div class="ortho-trace-tete">${quand}${ou}
                <span class="ortho-niveau${niveau === null ? ' ortho-niveau-remarque' : ''}">${esc(niveau === null ? MOTS.remarque : DS().nomDuNiveau(echelle, niveau))}</span>${seance}${geste}</div>
            ${i.noteBreve ? `<p class="ortho-trace-texte">${esc(i.noteBreve)}</p>` : ''}
            ${respectes ? `<ul class="ortho-trace-criteres">${respectes}</ul>` : ''}
        </li>`;
    }

    /**
     * Ce qui se replie dans la vue : un <details>, et devant son mot le triangle de l'application (« ▶ », celui des
     * accordéons et de la bibliothèque dans design-system.html), qui pointe à droite fermé et vers le bas ouvert.
     * `titreHTML` et `corpsHTML` sont déjà échappés par l'appelant.
     */
    function _repliHTML(id, titreHTML, corpsHTML, classe) {
        return `<details class="ortho-repli${classe ? ' ' + classe : ''}" data-repli="${esc(id)}"${_ouverts.has(id) ? ' open' : ''}>
            <summary class="ortho-repli-titre"><span class="ortho-chevron" aria-hidden="true">▶</span><span>${titreHTML}</span></summary>
            ${corpsHTML}</details>`;
    }

    function _processusHTML(lu) {
        if (!lu.processus.length) return `<p class="ortho-vide">${esc(MOTS.aucunProcessus)}</p>`;
        return '<ul class="ortho-processus" id="ortho-processus">' + lu.processus.map(p => {
            const etat = p.niveau
                ? `<span class="ortho-niveau" data-ortho="dernier-niveau">${esc(p.niveau.nom || p.niveau.code)}</span> <span class="ortho-ligne-detail">${esc(MOTS.le(dateEnMots(p.dernier.date)))}</span>`
                : `<span class="ortho-niveau ortho-niveau-aucun" data-ortho="dernier-niveau">${esc(MOTS.aucunNiveau)}</span>`;
            const traces = p.traces.length
                ? _repliHTML('traces-' + p.cible.id, esc(MOTS.traces(p.traces.length)),
                    `<ul class="ortho-liste-traces">${p.traces.map(t => _traceHTML(t, p.echelle, { avecSeance: true })).join('')}</ul>`, 'ortho-traces') : '';
            return `<li class="ortho-processus-ligne" data-processus="${esc(p.cible.id)}">
                <div class="ortho-processus-tete"><span class="ortho-ligne-nom">${esc(p.cible.etiquette)}</span>
                    <span class="ortho-processus-etat"><span class="ortho-libelle-discret">${esc(MOTS.dernierNiveau)}</span> ${etat}</span></div>
                ${p.motif ? `<p class="ortho-erreur">${esc(p.motif)}</p>` : ''}${traces}
            </li>`;
        }).join('') + '</ul>';
    }

    /* ---------- Un épisode : ses interventions, ses séances, ses observations sans séance ---------- */

    function _listeTracesHTML(observations, service, lecture) {
        const echelleDe = (o) => DS().echelleDuProcessus(service, o.cible);
        return `<ul class="ortho-liste-traces">${observations.map(o => _traceHTML(o, echelleDe(o), { avecProcessus: true, sansDate: true, annulable: !lecture })).join('')}</ul>`;
    }

    /** Le menu qui rattache une séance DÉJÀ inscrite à une intervention de son épisode ; rien si l'épisode n'en a pas. */
    function _menuRattacherHTML(seance, interventions) {
        if (!interventions.length) return '';
        const id = 'ortho-rattacher-' + seance.id;
        const options = interventions.map(i => `<option value="${esc(i.id)}"${seance.interventionId === i.id ? ' selected' : ''}>${esc(i.fin ? MOTS.optionTerminee(i.nom) : i.nom)}</option>`).join('');
        return `<div class="ortho-rattacher"><label for="${esc(id)}">${esc(MOTS.champIntervention)}</label>
            <select id="${esc(id)}" class="controle-form ortho-select-court" aria-label="${esc(MOTS.interventionDeLaSeance(dateEnMots(seance.date)))}"
                data-on-change="VueOrthopedagogie.rattacherSeance" data-param="${esc(seance.id)}">
                <option value="">${esc(MOTS.aucuneIntervention)}</option>${options}</select></div>`;
    }

    /** Une séance : sa date, sa description, ses observations. `o.lecture` : un épisode fermé, sans geste. */
    function _seanceHTML(x, service, o) {
        const obs = x.observations.length ? _listeTracesHTML(x.observations, service, o.lecture) : `<p class="ortho-vide">${esc(MOTS.aucuneObservationSeance)}</p>`;
        const gestes = o.lecture ? '' : `${_menuRattacherHTML(x.seance, o.interventions)}
            <div class="ortho-gestes"><button type="button" class="btn" data-action="VueOrthopedagogie.ouvrirObservation" data-param="${esc(x.seance.id)}">${esc(MOTS.observerDansSeance)}</button></div>`;
        return `<li class="ortho-journal-entree ortho-journal-seance" data-seance="${esc(x.seance.id)}"><h5 class="ortho-journal-titre">${esc(MOTS.seanceDu(dateEnMots(x.seance.date)))}</h5>
            <p class="ortho-seance-description">${esc(x.seance.description)}</p>${obs}${gestes}</li>`;
    }

    function _seancesHTML(seances, service, o) {
        return `<ol class="ortho-journal">${seances.map(x => _seanceHTML(x, service, o)).join('')}</ol>`;
    }

    /** Une intervention : son nom, ses dates, le besoin auquel elle répond, ses séances et leurs observations. */
    function _interventionHTML(x, service, o) {
        const i = x.intervention;
        const dates = i.fin ? MOTS.interventionDuAu(dateEnMots(i.debut), dateEnMots(i.fin)) : MOTS.interventionDepuis(dateEnMots(i.debut));
        const seances = x.seances.length ? _seancesHTML(x.seances, service, o) : `<p class="ortho-vide">${esc(MOTS.aucuneSeanceIntervention)}</p>`;
        const geste = o.lecture ? '' : `<div class="ortho-gestes">${i.fin
            ? `<button type="button" class="btn" data-action="VueOrthopedagogie.reprendreIntervention" data-param="${esc(i.id)}">${esc(MOTS.reprendre)}</button>`
            : `<button type="button" class="btn" data-action="VueOrthopedagogie.ouvrirTerminer" data-param="${esc(i.id)}">${esc(MOTS.terminer)}</button>`}</div>`;
        return `<li class="ortho-intervention${i.fin ? ' ortho-intervention-terminee' : ''}" data-intervention="${esc(i.id)}">
            <div class="ortho-intervention-tete"><h5 class="ortho-intervention-nom">${esc(i.nom)}</h5>
                <span class="ortho-ligne-detail">${esc(dates)}</span>${i.fin ? `<span class="ortho-niveau ortho-niveau-remarque">${esc(MOTS.terminee)}</span>` : ''}</div>
            <p class="ortho-besoin"><span class="ortho-libelle-discret">${esc(MOTS.besoinLibelle)}</span> ${esc(i.besoin)}</p>
            ${seances}${geste}</li>`;
    }

    /** Le corps d'un épisode relu : par intervention, puis les séances sans intervention, puis les observations sans séance. */
    function _episodeCorpsHTML(e, service, lecture) {
        const o = { lecture, interventions: e.interventions.map(x => x.intervention) };
        const parties = [];
        if (e.interventions.length) {
            parties.push(`<div class="ortho-partie" data-ortho-partie="interventions"><h4 class="ortho-titre-partie">${esc(MOTS.titreInterventions)}</h4>
                <ul class="ortho-interventions">${e.interventions.map(x => _interventionHTML(x, service, o)).join('')}</ul></div>`);
        }
        if (e.seancesSansIntervention.length) {
            parties.push(`<div class="ortho-partie" data-ortho-partie="seances"><h4 class="ortho-titre-partie">${esc(e.interventions.length ? MOTS.titreSansIntervention : MOTS.titreSeances)}</h4>
                ${_seancesHTML(e.seancesSansIntervention, service, o)}</div>`);
        }
        if (e.observationsSansSeance.length) {
            const echelleDe = (x) => DS().echelleDuProcessus(service, x.cible);
            parties.push(`<div class="ortho-partie" data-ortho-partie="observations"><h4 class="ortho-titre-partie">${esc(MOTS.titreObsSansSeance)}</h4>
                <ul class="ortho-liste-traces">${e.observationsSansSeance.map(x => _traceHTML(x, echelleDe(x), { avecProcessus: true, annulable: !lecture })).join('')}</ul></div>`);
        }
        return parties.length ? parties.join('') : `<p class="ortho-vide">${esc(MOTS.episodeVide)}</p>`;
    }

    /** Les gestes offerts sous l'épisode en cours, ou sans épisode en cours. Cachés tant qu'un formulaire est ouvert. */
    function _gestesEpisodeHTML(enCours, dernierFerme) {
        const seance = `<button type="button" class="btn${enCours ? ' btn-principal' : ''}" id="ortho-btn-seance" data-action="VueOrthopedagogie.ouvrirSeance">${esc(MOTS.inscrireSeance)}</button>`;
        const observation = `<button type="button" class="btn" id="ortho-btn-observation" data-action="VueOrthopedagogie.ouvrirObservation">${esc(MOTS.inscrireObservation)}</button>`;
        // Lot 4 (10 déc. 2026) : relever les codes d'une copie.
        const releve = `<button type="button" class="btn" id="ortho-btn-releve" data-action="VueOrthopedagogie.ouvrirReleve">${esc(MOTS.releverCopie)}</button>`;
        if (enCours) {
            return `<div class="ortho-gestes" id="ortho-gestes-dossier">${seance}${observation}${releve}
                <button type="button" class="btn" id="ortho-btn-intervention" data-action="VueOrthopedagogie.ouvrirIntervention">${esc(MOTS.ajouterIntervention)}</button>
                <button type="button" class="btn" id="ortho-btn-fermer-episode" data-action="VueOrthopedagogie.ouvrirFermer">${esc(MOTS.fermerEpisode)}</button></div>`;
        }
        const rouvrir = dernierFerme ? `<button type="button" class="btn" id="ortho-btn-rouvrir" data-action="VueOrthopedagogie.rouvrirEpisode" data-param="${esc(dernierFerme.episode.id)}">${esc(MOTS.rouvrirDernier(dateEnMots(dernierFerme.episode.fin)))}</button>` : '';
        return `<div class="ortho-gestes" id="ortho-gestes-dossier">
            <button type="button" class="btn btn-principal" id="ortho-btn-ouvrir-episode" data-action="VueOrthopedagogie.ouvrirNouvelEpisode">${esc(MOTS.ouvrirEpisode)}</button>
            ${rouvrir}${seance}${observation}${releve}</div>`;
    }

    /** Le bloc du haut : l'épisode en cours (sa date de début, ses gestes, son contenu), ou le mot « aucun épisode en cours ». */
    function _blocEpisodeHTML(lu, service, formulaireHTML) {
        const enCours = lu.episodes.find(e => e.enCours) || null;
        const dernierFerme = lu.episodes.find(e => !e.enCours) || null;
        const gestes = formulaireHTML || _gestesEpisodeHTML(enCours, dernierFerme);
        if (!enCours) {
            return `<section class="ortho-bloc" id="ortho-episode-en-cours" data-ortho-episode="aucun" aria-labelledby="ortho-t-episode">
                <h3 id="ortho-t-episode" class="ortho-sous-titre" tabindex="-1">${esc(MOTS.titreAucunEpisode)}</h3>
                <p class="ortho-intro">${esc(MOTS.aucunEpisodeAide)}</p>${gestes}</section>`;
        }
        return `<section class="ortho-bloc" id="ortho-episode-en-cours" data-ortho-episode="${esc(enCours.episode.id)}" aria-labelledby="ortho-t-episode">
            <h3 id="ortho-t-episode" class="ortho-sous-titre" tabindex="-1">${esc(MOTS.titreEpisodeEnCours)}</h3>
            <p class="ortho-ligne-detail" id="ortho-episode-depuis">${esc(MOTS.episodeDepuis(dateEnMots(enCours.episode.debut)))}</p>
            ${gestes}${_episodeCorpsHTML(enCours, service, false)}</section>`;
    }

    /** Les épisodes fermés : repliés, du plus récent au plus ancien, lisibles en entier, sans geste. */
    function _episodesFermesHTML(lu, service) {
        const fermes = lu.episodes.filter(e => !e.enCours);
        if (!fermes.length) return '';
        return `<section class="ortho-bloc" id="ortho-episodes-fermes" aria-labelledby="ortho-t-fermes"><h3 id="ortho-t-fermes" class="ortho-sous-titre">${esc(MOTS.titreFermes)}</h3>
            ${fermes.map(e => _repliHTML('episode-' + e.episode.id, esc(MOTS.episodeFerme(dateEnMots(e.episode.debut), dateEnMots(e.episode.fin))),
                `<div class="ortho-episode-corps">${_episodeCorpsHTML(e, service, true)}</div>`, 'ortho-episode-ferme')).join('')}</section>`;
    }

    /* ---------- Les formulaires du dossier ---------- */

    /** Un formulaire à une seule date (fermer l'épisode, en ouvrir un, terminer une intervention). */
    function _formulaireDateHTML(p) {
        return `<div class="ortho-formulaire ortho-formulaire-interne" id="${esc(p.id)}"><h4 class="ortho-titre-partie" id="ortho-t-form">${esc(p.titre)}</h4>
            ${p.aide ? `<p class="ortho-aide">${esc(p.aide)}</p>` : ''}
            <div class="groupe-form"><label for="ortho-date-unique">${esc(p.champ)}</label>
                <input type="date" id="ortho-date-unique" class="controle-form ortho-champ-date" value="${esc(_formulaire.date)}"></div>
            <div class="ortho-gestes"><button type="button" class="btn btn-principal" data-action="${esc(p.action)}">${esc(p.bouton)}</button>
                <button type="button" class="btn" data-action="VueOrthopedagogie.fermerFormulaire">${esc(MOTS.renoncer)}</button></div></div>`;
    }

    function _formulaireInterventionHTML(service) {
        const f = _formulaire;
        const banque = DS().banqueInterventions(service);
        const suggestions = banque.length ? `<div class="ortho-banque" id="ortho-banque"><span class="ortho-libelle-discret">${esc(MOTS.banque)}</span>
            ${banque.map((nom, i) => `<button type="button" class="btn ortho-suggestion" data-action="VueOrthopedagogie.choisirSuggestion" data-param="b${i}">${esc(nom)}</button>`).join('')}</div>` : '';
        return `<div class="ortho-formulaire ortho-formulaire-interne" id="ortho-form-intervention"><h4 class="ortho-titre-partie" id="ortho-t-form">${esc(MOTS.titreIntervention)}</h4>
            <div class="groupe-form"><label for="ortho-intervention-nom">${esc(MOTS.champNomIntervention)}</label>
                <input type="text" id="ortho-intervention-nom" class="controle-form" maxlength="${DS().LONGUEUR_NOM_INTERVENTION}" value="${esc(f.nom)}"></div>
            ${suggestions}
            <div class="groupe-form"><label for="ortho-intervention-besoin">${esc(MOTS.champBesoin)}</label>
                <textarea id="ortho-intervention-besoin" class="controle-form" rows="3" maxlength="${DS().LONGUEUR_BESOIN}">${esc(f.besoin)}</textarea></div>
            <div class="ortho-dates"><div class="groupe-form"><label for="ortho-intervention-debut">${esc(MOTS.champDebut)}</label>
                    <input type="date" id="ortho-intervention-debut" class="controle-form ortho-champ-date" value="${esc(f.debut)}"></div>
                <div class="groupe-form"><label for="ortho-intervention-fin">${esc(MOTS.champFinFacultative)}</label>
                    <input type="date" id="ortho-intervention-fin" class="controle-form ortho-champ-date" value="${esc(f.fin)}"></div></div>
            <div class="ortho-gestes"><button type="button" class="btn btn-principal" data-action="VueOrthopedagogie.ajouterIntervention">${esc(MOTS.boutonIntervention)}</button>
                <button type="button" class="btn" data-action="VueOrthopedagogie.fermerFormulaire">${esc(MOTS.renoncer)}</button></div></div>`;
    }

    /** Le formulaire ouvert dans le dossier, ou '' : il prend la place des gestes de l'épisode. */
    function _formulaireDuDossierHTML(service, lu) {
        const f = _formulaire;
        if (!f) return '';
        if (f.type === 'seance') return _formulaireSeanceHTML(lu);
        if (f.type === 'observation') return _formulaireObservationHTML(service, lu);
        if (f.type === 'intervention') return _formulaireInterventionHTML(service);
        if (f.type === 'releve') return _formulaireReleveHTML(service, lu);
        if (f.type === 'fermer') return _formulaireDateHTML({ id: 'ortho-form-fermer', titre: MOTS.titreFermer, aide: MOTS.aideFermer, champ: MOTS.champFin, action: 'VueOrthopedagogie.fermerEpisode', bouton: MOTS.fermerEpisode });
        if (f.type === 'ouvrirEpisode') return _formulaireDateHTML({ id: 'ortho-form-ouvrir-episode', titre: MOTS.titreOuvrirEpisode, champ: MOTS.champDebut, action: 'VueOrthopedagogie.ouvrirEpisode', bouton: MOTS.boutonOuvrirEpisode });
        if (f.type === 'terminer') return _formulaireDateHTML({ id: 'ortho-form-terminer', titre: MOTS.titreTerminer(f.nom), aide: MOTS.aideTerminer, champ: MOTS.champFin, action: 'VueOrthopedagogie.terminerIntervention', bouton: MOTS.boutonTerminer });
        return '';
    }

    function _formulaireSeanceHTML(lu) {
        const f = _formulaire;
        const enCours = lu.episodes.find(e => e.enCours) || null;
        const interventions = enCours ? enCours.interventions.map(x => x.intervention) : [];
        const menu = interventions.length ? `<div class="groupe-form"><label for="ortho-seance-intervention">${esc(MOTS.champIntervention)}</label>
            <select id="ortho-seance-intervention" class="controle-form"><option value="">${esc(MOTS.aucuneIntervention)}</option>
                ${interventions.map(i => `<option value="${esc(i.id)}"${f.interventionId === i.id ? ' selected' : ''}>${esc(i.fin ? MOTS.optionTerminee(i.nom) : i.nom)}</option>`).join('')}</select></div>` : '';
        return `<div class="ortho-formulaire ortho-formulaire-interne" id="ortho-form-seance"><h4 id="ortho-t-form" class="ortho-titre-partie">${esc(MOTS.titreSeance)}</h4>
            ${enCours ? '' : `<p class="ortho-avis" id="ortho-seance-avis">${esc(MOTS.seanceOuvrira)}</p>`}
            <div class="groupe-form"><label for="ortho-seance-date">${esc(MOTS.champDate)}</label>
                <input type="date" id="ortho-seance-date" class="controle-form ortho-champ-date" value="${esc(f.date)}"></div>
            ${menu}
            <div class="groupe-form"><label for="ortho-seance-description">${esc(MOTS.champDescription)}</label>
                <textarea id="ortho-seance-description" class="controle-form" rows="4" maxlength="${DS().LONGUEUR_DESCRIPTION}" aria-describedby="ortho-seance-aide">${esc(f.description)}</textarea>
                <p class="ortho-aide" id="ortho-seance-aide">${esc(MOTS.aideDescription)}</p></div>
            <div class="ortho-gestes"><button type="button" class="btn btn-principal" data-action="VueOrthopedagogie.inscrireSeance">${esc(MOTS.boutonSeance)}</button>
                <button type="button" class="btn" data-action="VueOrthopedagogie.fermerFormulaire">${esc(MOTS.fermer)}</button></div></div>`;
    }

    function _formulaireObservationHTML(service, lu) {
        const f = _formulaire;
        const seance = f.seanceId ? (DS().seancesDuDossier(lu.dossier).find(x => x.seance.id === f.seanceId) || {}).seance : null;
        const cibles = lu.processus.map(p => p.cible);
        const cible = cibles.find(c => c.id === f.cibleId) || null;
        const echelle = DS().echelleDuProcessus(service, cible);
        const options = cibles.map(c => `<option value="${esc(c.id)}"${c.id === f.cibleId ? ' selected' : ''}>${esc(c.etiquette)}</option>`).join('');
        const niveaux = ((echelle && echelle.niveaux) || []).map(n => `<option value="${esc(n.code)}"${String(n.code) === String(f.niveau) ? ' selected' : ''}>${esc(n.nom)}</option>`).join('');
        const criteres = (cible && cible.criteres.length) ? `<fieldset class="ortho-criteres"><legend>${esc(MOTS.champCriteres)}</legend>
            ${cible.criteres.map(k => `<label class="ortho-critere"><input type="checkbox" data-ortho-critere="${esc(k.id)}"${f.reponses[k.id] ? ' checked' : ''}> <span>${esc(k.texte)}</span></label>`).join('')}</fieldset>` : '';
        const date = seance ? `<p class="ortho-aide" id="ortho-observation-ou">${esc(MOTS.dansLaSeance(dateEnMots(seance.date)))}</p>`
            : `<p class="ortho-aide" id="ortho-observation-ou">${esc(MOTS.sansSeance)}</p>
               <div class="groupe-form"><label for="ortho-observation-date">${esc(MOTS.champDate)}</label>
                <input type="date" id="ortho-observation-date" class="controle-form ortho-champ-date" value="${esc(f.date)}"></div>`;
        if (!cibles.length) {
            return `<div class="ortho-formulaire ortho-formulaire-interne" id="ortho-form-observation"><h4 class="ortho-titre-partie">${esc(MOTS.titreObservation)}</h4>
                <p class="ortho-vide">${esc(MOTS.aucunProcessus)}</p>
                <div class="ortho-gestes"><button type="button" class="btn btn-principal" data-action="VueOrthopedagogie.aller" data-param="processus">${esc(MOTS.ongletReglages)}</button>
                    <button type="button" class="btn" data-action="VueOrthopedagogie.fermerFormulaire">${esc(MOTS.fermer)}</button></div></div>`;
        }
        return `<div class="ortho-formulaire ortho-formulaire-interne" id="ortho-form-observation"><h4 id="ortho-t-form" class="ortho-titre-partie">${esc(MOTS.titreObservation)}</h4>
            ${date}
            <div class="groupe-form"><label for="ortho-observation-processus">${esc(MOTS.champProcessus)}</label>
                <select id="ortho-observation-processus" class="controle-form" data-on-change="VueOrthopedagogie.choisirProcessus">
                    <option value="">${esc(MOTS.choisirProcessus)}</option>${options}</select></div>
            <div class="groupe-form"><label for="ortho-observation-niveau">${esc(MOTS.champNiveau)}</label>
                <select id="ortho-observation-niveau" class="controle-form"><option value="">${esc(MOTS.choisirNiveau)}</option>${niveaux}
                    <option value="${SANS_NIVEAU}"${f.niveau === SANS_NIVEAU ? ' selected' : ''}>${esc(MOTS.sansNiveau)}</option></select></div>
            ${criteres}
            <div class="groupe-form"><label for="ortho-observation-remarque">${esc(MOTS.champRemarque)}</label>
                <textarea id="ortho-observation-remarque" class="controle-form" rows="3" maxlength="${window.InscriptionsCibles.LONGUEUR_NOTE_BREVE}">${esc(f.noteBreve)}</textarea></div>
            <div class="ortho-gestes"><button type="button" class="btn btn-principal" data-action="VueOrthopedagogie.inscrireObservation">${esc(MOTS.boutonObservation)}</button>
                <button type="button" class="btn" data-action="VueOrthopedagogie.fermerFormulaire">${esc(MOTS.fermer)}</button></div></div>`;
    }

    /** Le DA dans la tête du dossier : tu en anonymisation ; « DA provisoire », sans le numéro, pour un DA fabriqué par l'application. */
    function _daHTML(dossier) {
        if (!dossier.da || _anonyme()) return '';
        return (DS().daProvisoire(dossier.da) ? esc(MOTS.daProvisoire) : esc(MOTS.daLibelle) + ' ' + esc(dossier.da)) + ' · ';
    }

    function _ecranDossierHTML(service, range) {
        const lu = DS().relireDossier(range, _dossierId);
        if (!lu) return `<p class="ortho-erreur">${esc(DS().MOTIFS.DOSSIER_INTROUVABLE)}</p>`;
        const d = lu.dossier;
        const rang = range.dossiers.findIndex(x => x.id === d.id) + 1;
        return `<p><button type="button" class="ortho-lien" data-action="VueOrthopedagogie.aller" data-param="dossiers">‹ ${esc(MOTS.retour)}</button></p>
            <section class="ortho-bloc ortho-dossier-tete" aria-labelledby="ortho-t-dossier">
                <h3 id="ortho-t-dossier" class="ortho-nom-dossier" tabindex="-1">${esc(nomDuDossier(d, rang))}</h3>
                <p class="ortho-ligne-detail" id="ortho-dossier-detail">${_daHTML(d)}${esc(MOTS.dossierOuvertLe(dateEnMots(d.dateOuverture)))}</p>
            </section>
            ${_blocEpisodeHTML(lu, range, _formulaireDuDossierHTML(range, lu))}
            <section class="ortho-bloc" aria-labelledby="ortho-t-processus"><h3 id="ortho-t-processus" class="ortho-sous-titre">${esc(MOTS.titreProcessus)}</h3>${_processusHTML(lu)}</section>
            ${_relevesHTML(range, d.id)}
            ${_episodesFermesHTML(lu, range)}`;
    }

    /* ---------- Lot 4 (10 déc. 2026) : les codes d'une copie, le relevé, le diagnostic erreurs-mots ---------- */

    /** Le rapport au total d'un diagnostic, en mots : « 1 erreur aux N mots », ou « Aucune erreur sur N mots ». */
    function _rapportEnMots(d) {
        return d.motsParErreur === null ? MOTS.aucuneErreur(d.mots) : MOTS.unErreurAux(d.motsParErreur);
    }

    /** Le geste d'un relevé : « Annuler », puis le second geste ; annulé, le mot le dit. */
    function _gesteDeReleveHTML(id, annule) {
        if (annule) return `<span class="ortho-etiquette-annulee">${esc(MOTS.annulee)}</span>`;
        if (_annulation === id) {
            return `<span class="ortho-trace-gestes"><button type="button" class="btn btn-secondaire" id="ortho-confirmer-${esc(id)}" data-action="VueOrthopedagogie.confirmerAnnulationReleve" data-param="${esc(id)}">${esc(MOTS.confirmerAnnulation)}</button>
                <button type="button" class="btn" data-action="VueOrthopedagogie.garder">${esc(MOTS.garder)}</button></span>`;
        }
        return `<span class="ortho-trace-gestes"><button type="button" class="ortho-lien" data-action="VueOrthopedagogie.demanderAnnulation" data-param="${esc(id)}">${esc(MOTS.annuler)}</button></span>`;
    }

    /**
     * Le détail d'un diagnostic, en UN tableau (les colonnes s'alignent) : par code (chaque code de la grille du moment,
     * 0 compris), puis, s'il y en a, par famille nommée. Le titre du repli dit déjà « Par code » : la légende du tableau
     * est pour le lecteur d'écran.
     */
    function _detailDiagnosticHTML(d) {
        const ligne = (attr, tete, nom, nombre, rapport) => `<tr ${attr}><th scope="row">${tete}</th><td>${nom}</td><td>${esc(MOTS.foisCode(nombre))}</td><td>${rapport === null ? '' : esc(MOTS.unErreurAux(rapport))}</td></tr>`;
        const codes = d.parCode.map(c => ligne(`data-code-compte="${esc(c.codeId)}"`, `<span class="ortho-code-pastille">${esc(c.code)}</span>`, esc(c.nom), c.nombre, c.motsParErreur)).join('');
        const familles = d.parFamille.map(f => ligne('data-famille-compte', '', esc(f.famille), f.nombre, f.motsParErreur)).join('');
        return `<table class="ortho-table-codes"><caption class="u-lecteur-ecran">${esc(MOTS.parCode)}</caption><tbody>${codes}</tbody>
            ${familles ? `<tbody class="ortho-table-familles"><tr><th scope="rowgroup" colspan="4" class="ortho-libelle-discret">${esc(MOTS.parFamille)}</th></tr>${familles}</tbody>` : ''}</table>`;
    }

    /** « Copies relevées » : les relevés du dossier, du plus récent au plus ancien ; le rapport au total à côté du seuil. */
    function _relevesHTML(range, dossierId) {
        const lus = DS().relevesDuDossier(range, dossierId);
        const corps = lus.length ? `<ol class="ortho-journal" id="ortho-liste-releves">${lus.map(x => {
            const r = x.releve, d = x.diagnostic;
            return `<li class="ortho-journal-entree ortho-releve${x.annule ? ' ortho-trace-annulee' : ''}" data-releve="${esc(r.id)}">
                <div class="ortho-trace-tete"><span class="ortho-trace-date">${esc(dateEnMots(r.date))}</span>
                    <span class="ortho-ligne-detail">${esc(MOTS.motsEtErreurs(d.mots, d.erreurs))}</span>${_gesteDeReleveHTML(r.id, x.annule)}</div>
                <p class="ortho-rapport"><span class="ortho-libelle-discret">${esc(MOTS.diagnosticLibelle)}</span>
                    <strong class="ortho-rapport-total">${esc(_rapportEnMots(d))}</strong>
                    <span class="ortho-rapport-seuil">${esc(MOTS.seuil(d.seuil))}</span></p>
                ${r.remarque ? `<p class="ortho-trace-texte">${esc(r.remarque)}</p>` : ''}
                ${_repliHTML('releve-' + r.id, esc(MOTS.parCode), _detailDiagnosticHTML(d), 'ortho-releve-detail')}</li>`;
        }).join('')}</ol>` : `<p class="ortho-vide">${esc(MOTS.aucunReleve)}</p>`;
        return `<section class="ortho-bloc" id="ortho-releves" aria-labelledby="ortho-t-releves"><h3 id="ortho-t-releves" class="ortho-sous-titre">${esc(MOTS.titreReleves)}</h3>${corps}</section>`;
    }

    /** Le formulaire du relevé : la séance (facultative) ou la date, le nombre de mots, le compte de chaque code, une remarque. */
    function _formulaireReleveHTML(range, lu) {
        const f = _formulaire;
        const codes = DS().codesDuService(range);
        if (!codes.length) {
            return `<div class="ortho-formulaire ortho-formulaire-interne" id="ortho-form-releve"><h4 class="ortho-titre-partie" id="ortho-t-form">${esc(MOTS.titreReleve)}</h4>
                <p class="ortho-vide">${esc(MOTS.sansCodesReleve)}</p>
                <div class="ortho-gestes"><button type="button" class="btn btn-principal" data-action="VueOrthopedagogie.aller" data-param="codes">${esc(MOTS.allerCodes)}</button>
                    <button type="button" class="btn" data-action="VueOrthopedagogie.fermerFormulaire">${esc(MOTS.fermer)}</button></div></div>`;
        }
        const seances = DS().seancesDuDossier(lu.dossier).map(x => x.seance).sort((a, b) => String(b.date).localeCompare(String(a.date)));
        const menu = seances.length ? `<div class="groupe-form"><label for="ortho-releve-seance">${esc(MOTS.champSeanceReleve)}</label>
            <select id="ortho-releve-seance" class="controle-form"><option value="">${esc(MOTS.aucuneSeanceReleve)}</option>
                ${seances.map(x => `<option value="${esc(x.id)}"${f.seanceId === x.id ? ' selected' : ''}>${esc(MOTS.seanceDu(dateEnMots(x.date)))}</option>`).join('')}</select></div>` : '';
        const comptes = codes.map(c => `<label class="ortho-compte"><span class="ortho-code-pastille">${esc(c.code)}</span> <span class="ortho-compte-nom">${esc(c.nom)}</span>
                <input type="number" class="controle-form ortho-champ-compte" min="0" max="${DS().COMPTE_MAX}" step="1" inputmode="numeric" data-ortho-compte="${esc(c.id)}" value="${esc(f.comptes[c.id] == null ? '' : f.comptes[c.id])}" placeholder="0"></label>`).join('');
        return `<div class="ortho-formulaire ortho-formulaire-interne" id="ortho-form-releve"><h4 class="ortho-titre-partie" id="ortho-t-form">${esc(MOTS.titreReleve)}</h4>
            ${menu}
            <div class="groupe-form"><label for="ortho-releve-date">${esc(MOTS.champDate)}</label>
                <input type="date" id="ortho-releve-date" class="controle-form ortho-champ-date" value="${esc(f.date)}"></div>
            <div class="groupe-form"><label for="ortho-releve-mots">${esc(MOTS.champMots)}</label>
                <input type="number" id="ortho-releve-mots" class="controle-form ortho-champ-compte" min="1" max="${DS().MOTS_MAX}" step="1" inputmode="numeric" value="${esc(f.mots)}"></div>
            <fieldset class="ortho-comptes"><legend>${esc(MOTS.champComptes)}</legend>${comptes}</fieldset>
            <div class="groupe-form"><label for="ortho-releve-remarque">${esc(MOTS.champRemarqueReleve)}</label>
                <textarea id="ortho-releve-remarque" class="controle-form" rows="2" maxlength="${DS().LONGUEUR_REMARQUE_RELEVE}">${esc(f.remarque)}</textarea></div>
            <div class="ortho-gestes"><button type="button" class="btn btn-principal" data-action="VueOrthopedagogie.enregistrerReleve">${esc(MOTS.boutonReleve)}</button>
                <button type="button" class="btn" data-action="VueOrthopedagogie.fermerFormulaire">${esc(MOTS.fermer)}</button></div></div>`;
    }

    /** Les lignes de la grille et le seuil : le brouillon s'il y en a un, sinon ce qui est rangé. */
    function _lignesCodes(range) {
        if (_codesBrouillon) return _codesBrouillon;
        return { lignes: DS().codesDuService(range).map(c => ({ id: c.id, code: c.code, nom: c.nom, famille: c.famille || '' })), seuil: String(DS().seuilDuService(range)) };
    }

    /** « Codes » : la grille de codes du service (un code, un nom, une famille facultative) et le seuil du diagnostic. */
    function _ecranCodesHTML(range) {
        const b = _lignesCodes(range);
        const lignes = b.lignes.map((c, i) => `<li class="ortho-niveau-ligne ortho-code-ligne"><span class="ortho-libelle-discret">${esc(MOTS.codeRang(i + 1))}</span>
            <label class="ortho-niveau-champ ortho-niveau-code"><span>${esc(MOTS.champCodeCopie)}</span><input type="text" class="controle-form" data-ortho-code-copie="${i}" data-ortho-id="${esc(c.id || '')}" maxlength="${DS().LONGUEUR_CODE_COPIE}" autocapitalize="characters" spellcheck="false" value="${esc(c.code)}"></label>
            <label class="ortho-niveau-champ ortho-niveau-nom"><span>${esc(MOTS.champNomCode)}</span><input type="text" class="controle-form" data-ortho-nom-code="${i}" maxlength="${DS().LONGUEUR_NOM_CODE}" value="${esc(c.nom)}"></label>
            <label class="ortho-niveau-champ ortho-code-famille"><span>${esc(MOTS.champFamille)}</span><input type="text" class="controle-form" data-ortho-famille="${i}" maxlength="${DS().LONGUEUR_FAMILLE}" value="${esc(c.famille)}"></label>
            <button type="button" class="btn" data-action="VueOrthopedagogie.retirerCode" data-param="c${i}">${esc(MOTS.retirer)}</button></li>`).join('');
        return `<section class="ortho-bloc" aria-labelledby="ortho-t-codes"><h3 id="ortho-t-codes" class="ortho-sous-titre" tabindex="-1">${esc(MOTS.titreCodes)}</h3>
                <p class="ortho-intro">${esc(MOTS.introCodes)}</p>
                ${b.lignes.length ? `<ol class="ortho-echelle" id="ortho-codes">${lignes}</ol>` : `<p class="ortho-vide">${esc(MOTS.aucunCode)}</p>`}
                <div class="ortho-gestes"><button type="button" class="btn" id="ortho-btn-ajouter-code" data-action="VueOrthopedagogie.ajouterCode">${esc(MOTS.ajouterCode)}</button></div>
                <div class="groupe-form ortho-seuil"><label for="ortho-seuil">${esc(MOTS.champSeuil)}</label>
                    <span class="ortho-seuil-ligne"><span>${esc(MOTS.seuilAvant)}</span>
                    <input type="number" id="ortho-seuil" class="controle-form ortho-champ-compte" min="1" max="${DS().SEUIL_MAX}" step="1" inputmode="numeric" value="${esc(b.seuil)}" aria-describedby="ortho-aide-seuil">
                    <span>${esc(MOTS.seuilApres)}</span></span>
                    <p class="ortho-aide" id="ortho-aide-seuil">${esc(MOTS.aideSeuil)}</p></div>
                <div class="ortho-gestes"><button type="button" class="btn btn-principal" data-action="VueOrthopedagogie.enregistrerCodes">${esc(MOTS.boutonCodes)}</button></div></section>`;
    }

    /* ---------- Les trois écrans de « Réglages du service » : « Processus », « Échelle », « Interventions » ---------- */

    function _lignesEchelle(range) {
        if (_echelleBrouillon) return _echelleBrouillon;
        const echelle = DS().echelleDuService(range);
        return ((echelle && echelle.niveaux) || []).map(n => ({ code: n.code, nom: n.nom }));
    }

    function _ecranProcessusHTML(range) {
        const cibles = DS().processusDe(range);
        const f = (_formulaire && _formulaire.type === 'processus') ? _formulaire : null;
        const liste = cibles.map(c => `<li class="ortho-ligne" data-processus="${esc(c.id)}"><span class="ortho-ligne-nom">${esc(c.etiquette)}</span>
            <span class="ortho-ligne-detail">${esc(MOTS.compteCriteres(c.criteres.length))}</span>
            <button type="button" class="btn" data-action="VueOrthopedagogie.ouvrirProcessus" data-param="${esc(c.id)}">${esc(MOTS.modifier)}</button></li>`).join('');
        const formulaire = f ? `<div class="ortho-formulaire" id="ortho-form-processus">
            <div class="groupe-form"><label for="ortho-processus-nom">${esc(MOTS.champNomProcessus)}</label>
                <input type="text" id="ortho-processus-nom" class="controle-form" maxlength="${DS().LONGUEUR_ETIQUETTE}" value="${esc(f.etiquette)}"></div>
            <div class="groupe-form"><label for="ortho-processus-criteres">${esc(MOTS.champCriteresProcessus)}</label>
                <textarea id="ortho-processus-criteres" class="controle-form" rows="4">${esc(f.criteres)}</textarea></div>
            <div class="ortho-gestes"><button type="button" class="btn btn-principal" data-action="VueOrthopedagogie.enregistrerProcessus">${esc(MOTS.boutonProcessus)}</button>
                <button type="button" class="btn" data-action="VueOrthopedagogie.fermerFormulaire">${esc(MOTS.fermer)}</button></div></div>`
            : `<div class="ortho-gestes"><button type="button" class="btn btn-principal" id="ortho-btn-processus" data-action="VueOrthopedagogie.ouvrirProcessus">${esc(MOTS.ajouterProcessus)}</button></div>`;
        return `<section class="ortho-bloc" aria-labelledby="ortho-t-proc"><h3 id="ortho-t-proc" class="ortho-sous-titre">${esc(MOTS.titreProcessus)}</h3>
                <p class="ortho-intro">${esc(MOTS.introProcessus)}</p>
                ${cibles.length ? `<ul class="ortho-liste" id="ortho-liste-processus">${liste}</ul>` : ''}${formulaire}</section>`;
    }

    function _ecranEchelleHTML(range) {
        const lignes = _lignesEchelle(range);
        const echelle = lignes.map((n, i) => `<li class="ortho-niveau-ligne"><span class="ortho-libelle-discret">${esc(MOTS.niveauRang(i + 1))}</span>
            <label class="ortho-niveau-champ ortho-niveau-code"><span>${esc(MOTS.champCode)}</span><input type="text" class="controle-form" data-ortho-code="${i}" maxlength="${DS().LONGUEUR_CODE}" value="${esc(n.code)}"></label>
            <label class="ortho-niveau-champ ortho-niveau-nom"><span>${esc(MOTS.champNom)}</span><input type="text" class="controle-form" data-ortho-nom="${i}" maxlength="${DS().LONGUEUR_NOM_NIVEAU}" value="${esc(n.nom)}"></label>
            <button type="button" class="btn" data-action="VueOrthopedagogie.retirerNiveau" data-param="n${i}">${esc(MOTS.retirer)}</button></li>`).join('');
        return `<section class="ortho-bloc" aria-labelledby="ortho-t-ech"><h3 id="ortho-t-ech" class="ortho-sous-titre">${esc(MOTS.titreEchelle)}</h3>
                <p class="ortho-intro">${esc(MOTS.introEchelle)}</p>
                ${range.propose ? `<p class="ortho-aide">${esc(MOTS.echelleProposee)}</p>` : ''}
                <ol class="ortho-echelle" id="ortho-echelle">${echelle}</ol>
                <div class="ortho-gestes"><button type="button" class="btn" data-action="VueOrthopedagogie.ajouterNiveau">${esc(MOTS.ajouterNiveau)}</button>
                    <button type="button" class="btn btn-principal" data-action="VueOrthopedagogie.enregistrerEchelle">${esc(MOTS.boutonEchelle)}</button></div></section>`;
    }

    /**
     * « Interventions » : la banque du service, telle qu'elle est rangée (une LECTURE des dossiers, js/orthopedagogie/
     * dossiers-service.js, `usagesBanque`). Un nom s'y corrige ; rien ne s'y retire. Le formulaire s'ouvre à sa ligne.
     */
    function _ecranInterventionsHTML(range) {
        const usages = DS().usagesBanque(range);
        const f = (_formulaire && _formulaire.type === 'nom') ? _formulaire : null;
        const lignes = usages.map((u, i) => {
            const ouvert = f && f.rang === i;
            const corps = ouvert ? `<div class="ortho-formulaire ortho-formulaire-interne" id="ortho-form-nom">
                    <div class="groupe-form"><label for="ortho-nom-corrige">${esc(MOTS.champNomCorrige(u.nom))}</label>
                        <input type="text" id="ortho-nom-corrige" class="controle-form" maxlength="${DS().LONGUEUR_NOM_INTERVENTION}" value="${esc(f.nom)}" aria-describedby="ortho-aide-nom"></div>
                    <p class="ortho-aide" id="ortho-aide-nom">${esc(MOTS.aideCorriger)}</p>
                    <div class="ortho-gestes"><button type="button" class="btn btn-principal" data-action="VueOrthopedagogie.enregistrerNom">${esc(MOTS.boutonNom)}</button>
                        <button type="button" class="btn" data-action="VueOrthopedagogie.fermerFormulaire">${esc(MOTS.fermer)}</button></div></div>`
                : `<button type="button" class="btn" id="ortho-corriger-${i}" data-action="VueOrthopedagogie.ouvrirNom" data-param="n${i}">${esc(MOTS.corrigerNom)}</button>`;
            return `<li class="ortho-ligne${ouvert ? ' ortho-ligne-ouverte' : ''}" data-intervention-banque="${i}"><span class="ortho-ligne-nom">${esc(u.nom)}</span>
                <span class="ortho-ligne-detail">${esc(MOTS.usage(u.interventions, u.dossiers))}</span>${corps}</li>`;
        }).join('');
        return `<section class="ortho-bloc" aria-labelledby="ortho-t-banque"><h3 id="ortho-t-banque" class="ortho-sous-titre" tabindex="-1">${esc(MOTS.sousInterventions)}</h3>
                <p class="ortho-intro">${esc(MOTS.introInterventions)}</p>
                ${usages.length ? `<ul class="ortho-liste" id="ortho-banque">${lignes}</ul>` : `<p class="ortho-vide">${esc(MOTS.aucuneInterventionBanque)}</p>`}</section>`;
    }

    /** Le HTML de la vue pour un service lu (`requetes.service()`), ou le mot « aucun service ». */
    function construireHTML() {
        const service = _service();
        if (!service || !service.coursId) return `<div class="ortho-page"><p class="ortho-vide">${esc(MOTS.sansService)}</p></div>`;
        const range = DS().lireService(service.coursId);
        if (_ecran === 'dossier' && !range.dossiers.some(d => d.id === _dossierId)) { _ecran = 'dossiers'; _dossierId = null; _formulaire = null; }
        // L'accueil ouvre la vue ; sans son module, ou tant que le service n'a aucun dossier (l'accueil
        // n'aurait rien à montrer, et c'est dans « Dossiers » qu'on crée le premier), la vue s'ouvre sur « Dossiers ».
        if (_ecran === 'accueil' && (!window.AccueilOrtho || !range.dossiers.length)) _ecran = 'dossiers';
        const corps = _ecran === 'accueil' ? window.AccueilOrtho.construire(service, range, { esc, decalage: _semaine, nom: (d) => nomDuDossier(d, range.dossiers.indexOf(d) + 1) })
            : _ecran === 'dossier' ? _ecranDossierHTML(service, range)
            : _ecran === 'processus' ? _ecranProcessusHTML(range)
            : _ecran === 'echelle' ? _ecranEchelleHTML(range)
            : _ecran === 'codes' ? _ecranCodesHTML(range)
            : _ecran === 'interventions' ? _ecranInterventionsHTML(range)
            : _ecranDossiersHTML(service, range);
        // `data-ortho-ecran` et `data-ortho-formulaire` : le TYPE d'écran, lu par le journal du rapport « Signaler » (js/rapport-bug.js). Des mots de code, jamais une donnée.
        return `<div class="ortho-page" data-ortho-ecran="${esc(_ecran)}" data-ortho-formulaire="${esc(_formulaire ? _formulaire.type : '')}">${_enteteHTML(service)}${_messageHTML()}${corps}</div>`;
    }

    function rendre() {
        if (!_hote) return;
        // Les replis que la personne a ouverts restent ouverts : leur état se lit à l'écran, juste avant de redessiner.
        const replis = (typeof _hote.querySelectorAll === 'function') ? Array.from(_hote.querySelectorAll('details[data-repli]')) : [];
        replis.forEach(r => { if (r.open) _ouverts.add(r.getAttribute('data-repli')); else _ouverts.delete(r.getAttribute('data-repli')); });
        _hote.innerHTML = construireHTML();   // security-ok: `construireHTML` échappe tout texte de l'intervenant·e (`esc`)
        _rendreBarres(true);
        const cible = _focus ? _hote.querySelector('#' + (window.CSS && CSS.escape ? CSS.escape(_focus) : _focus)) : null;
        _focus = null;
        if (cible && typeof cible.focus === 'function') cible.focus({ preventScroll: false });
    }

    /** Les deux rangées du bandeau (fournies par l'hôte). `dansLaVue` : faux quand l'Aide est à l'écran à la place de la vue. */
    function _rendreBarres(dansLaVue) {
        const b = (_requetes && typeof _requetes.barres === 'function') ? (_requetes.barres() || {}) : {};
        const avecService = !!(_service() && _service().coursId);
        if (b.haut) {
            b.haut.innerHTML = avecService ? construireNavigationHTML(dansLaVue) : '';   // security-ok: mots fixes de la vue, échappés (`esc`)
            b.haut.setAttribute('aria-label', MOTS.navigation);
        }
        if (b.bas) {
            b.bas.setAttribute('aria-label', MOTS.ongletReglages);
            const html = avecService ? construireSousNavigationHTML(dansLaVue) : '';
            b.bas.innerHTML = html;   // security-ok: mots fixes de la vue, échappés (`esc`)
            b.bas.hidden = html === '';
        }
    }

    /** L'hôte a quitté la section de la vue (l'Aide) : les onglets restent, aucun n'est actif. */
    function horsDeLaVue() { _rendreBarres(false); }

    /* ------------------------------------------------------------------ Les gestes */

    function _dire(type, texte) { _message = { type, texte }; }
    function _coursId() { const s = _service(); return s ? s.coursId : null; }
    function _valeur(id) { const el = _hote && _hote.querySelector('#' + id); return el ? el.value : ''; }

    /** Le résultat d'une écriture : son motif s'il y en a un, sinon le mot commun de l'échec. */
    function _direRefus(r) { _dire('erreur', (r && r.motif) || MOTS.echec); }

    function aller(ecran) {
        _ecran = ecran === 'accueil' ? 'accueil' : ECRANS_REGLAGES.indexOf(ecran) !== -1 ? ecran : 'dossiers';
        _semaine = 0;
        if (_requetes && typeof _requetes.montrer === 'function') _requetes.montrer();
        _dossierId = null; _formulaire = null; _annulation = null; _message = null; _echelleBrouillon = null; _codesBrouillon = null;
        _focus = 'ortho-titre';
        rendre();
        window.scrollTo(0, 0);
    }

    /** la semaine précédente ou suivante de l'agenda de l'accueil. */
    function semaine(pas) {
        _semaine += Number(pas) < 0 ? -1 : 1;
        rendre();
    }

    function relire(dossierId) {
        if (String(dossierId) !== _dossierId) _ouverts = new Set();
        _ecran = 'dossier'; _dossierId = String(dossierId); _formulaire = null; _annulation = null; _message = null;
        _focus = 'ortho-t-dossier';
        rendre();
        window.scrollTo(0, 0);
    }

    async function ouvrirDossier(param) {
        const service = _service();
        if (!service) return;
        const range = DS().lireService(service.coursId);
        const eleve = elevesSansDossier(service.eleves, range.dossiers)[Number(String(param).slice(1))];
        if (!eleve) return;
        const r = await DS().ouvrirDossier(service.coursId, eleve);
        if (!r.ok) { _direRefus(r); rendre(); return; }
        _ecran = 'dossier'; _dossierId = r.dossier.id; _formulaire = null;
        _dire('succes', MOTS.faitDossier);
        _focus = 'ortho-t-dossier';
        rendre();
        window.scrollTo(0, 0);
    }

    function ouvrirSeance() {
        _formulaire = { type: 'seance', date: DS().dateDuJour(), description: '', interventionId: '' };
        _message = null; _annulation = null; _focus = 'ortho-seance-description';
        rendre();
    }

    async function inscrireSeance() {
        if (!_formulaire || _formulaire.type !== 'seance') return;
        _formulaire.date = _valeur('ortho-seance-date');
        _formulaire.description = _valeur('ortho-seance-description');
        _formulaire.interventionId = _valeur('ortho-seance-intervention');
        const r = await DS().inscrireSeance(_coursId(), _dossierId, _formulaire);
        if (!r.ok) { _direRefus(r); _focus = 'ortho-seance-description'; rendre(); return; }
        _formulaire = null;
        _dire('succes', r.ouvertDOffice ? MOTS.faitSeanceEpisode : MOTS.faitSeance);
        _focus = 'ortho-t-dossier';
        rendre();
    }

    /* ---------- Lot 2 : l'épisode de service ---------- */

    /** Ouvre un formulaire à une date (aujourd'hui d'office, modifiable). */
    function _ouvrirDate(type, extra) {
        _formulaire = Object.assign({ type, date: DS().dateDuJour() }, extra || {});
        _message = null; _annulation = null; _focus = 'ortho-date-unique';
        rendre();
    }

    /** Après un geste d'épisode ou d'intervention : son refus dans le formulaire resté ouvert, ou son mot et le dossier. */
    function _conclure(r, mot, focusSiRefus) {
        if (!r.ok) { _direRefus(r); _focus = focusSiRefus || 'ortho-date-unique'; rendre(); return false; }
        _formulaire = null;
        _dire('succes', mot);
        _focus = 'ortho-t-dossier';
        rendre();
        return true;
    }

    function _episodeEnCours() {
        const range = DS().lireService(_coursId());
        const dossier = range ? range.dossiers.find(d => d.id === _dossierId) : null;
        return dossier ? DS().episodeOuvert(dossier) : null;
    }

    function ouvrirFermer() {
        const episode = _episodeEnCours();
        if (episode) _ouvrirDate('fermer', { episodeId: episode.id });
    }

    async function fermerEpisode() {
        if (!_formulaire || _formulaire.type !== 'fermer') return;
        _formulaire.date = _valeur('ortho-date-unique');
        const id = _formulaire.episodeId;
        const r = await DS().fermerEpisode(_coursId(), _dossierId, id, _formulaire.date, dateEnMots);
        _conclure(r, MOTS.faitFermer);
    }

    async function rouvrirEpisode(episodeId) {
        const r = await DS().rouvrirEpisode(_coursId(), _dossierId, String(episodeId));
        _conclure(r, MOTS.faitRouvrir, 'ortho-t-dossier');
    }

    function ouvrirNouvelEpisode() { _ouvrirDate('ouvrirEpisode'); }

    async function ouvrirEpisode() {
        if (!_formulaire || _formulaire.type !== 'ouvrirEpisode') return;
        _formulaire.date = _valeur('ortho-date-unique');
        _conclure(await DS().ouvrirEpisode(_coursId(), _dossierId, _formulaire.date), MOTS.faitOuvrirEpisode);
    }

    /* ---------- Lot 2 : l'intervention ---------- */

    function ouvrirIntervention() {
        _formulaire = { type: 'intervention', nom: '', besoin: '', debut: DS().dateDuJour(), fin: '' };
        _message = null; _annulation = null; _focus = 'ortho-intervention-nom';
        rendre();
    }

    function _lireIntervention() {
        const f = _formulaire;
        f.nom = _valeur('ortho-intervention-nom');
        f.besoin = _valeur('ortho-intervention-besoin');
        f.debut = _valeur('ortho-intervention-debut');
        f.fin = _valeur('ortho-intervention-fin');
    }

    /** Une suggestion de la banque : elle remplit le NOM, pas le besoin. Ce qui est déjà écrit reste. */
    function choisirSuggestion(param) {
        if (!_formulaire || _formulaire.type !== 'intervention') return;
        _lireIntervention();
        const nom = DS().banqueInterventions(DS().lireService(_coursId()))[Number(String(param).slice(1))];
        if (nom) _formulaire.nom = nom;
        _focus = 'ortho-intervention-besoin';
        rendre();
    }

    async function ajouterIntervention() {
        if (!_formulaire || _formulaire.type !== 'intervention') return;
        _lireIntervention();
        _conclure(await DS().ajouterIntervention(_coursId(), _dossierId, _formulaire), MOTS.faitIntervention, 'ortho-intervention-nom');
    }

    function _interventionDuDossier(id) {
        const range = DS().lireService(_coursId());
        const dossier = range ? range.dossiers.find(d => d.id === _dossierId) : null;
        const x = dossier ? DS().interventionsDuDossier(dossier).find(y => y.intervention.id === id) : null;
        return x ? x.intervention : null;
    }

    function ouvrirTerminer(id) {
        const intervention = _interventionDuDossier(String(id));
        if (intervention) _ouvrirDate('terminer', { id: intervention.id, nom: intervention.nom });
    }

    async function terminerIntervention() {
        if (!_formulaire || _formulaire.type !== 'terminer') return;
        _formulaire.date = _valeur('ortho-date-unique');
        _conclure(await DS().terminerIntervention(_coursId(), _dossierId, _formulaire.id, _formulaire.date), MOTS.faitTerminer);
    }

    async function reprendreIntervention(id) {
        _conclure(await DS().reprendreIntervention(_coursId(), _dossierId, String(id)), MOTS.faitReprendre, 'ortho-t-dossier');
    }

    /** Le menu d'une séance déjà inscrite : la rattacher à une intervention de son épisode, ou la détacher. */
    async function rattacherSeance(seanceId, el) {
        const interventionId = (el && el.value) || null;
        const intervention = interventionId ? _interventionDuDossier(interventionId) : null;
        const r = await DS().rattacherSeance(_coursId(), _dossierId, String(seanceId), interventionId);
        if (!r.ok) _direRefus(r); else _dire('succes', intervention ? MOTS.faitRattacher(intervention.nom) : MOTS.faitDetacher);
        _formulaire = null;
        _focus = 'ortho-rattacher-' + String(seanceId);
        rendre();
    }

    /** `seanceId` : la séance où l'observation se range ; absent (ou l'élément cliqué) : sans séance. */
    function ouvrirObservation(seanceId) {
        const id = (typeof seanceId === 'string' && seanceId) ? seanceId : null;
        _formulaire = { type: 'observation', seanceId: id, cibleId: '', niveau: '', noteBreve: '', reponses: {}, date: DS().dateDuJour() };   // `niveau` vide : aucun choix encore
        _message = null; _annulation = null; _focus = 'ortho-observation-processus';
        rendre();
    }

    /** Ce que le formulaire de l'observation porte à l'écran, recopié dans le brouillon. */
    function _lireObservation() {
        const f = _formulaire;
        f.cibleId = _valeur('ortho-observation-processus');
        f.niveau = _valeur('ortho-observation-niveau');
        f.noteBreve = _valeur('ortho-observation-remarque');
        if (!f.seanceId) f.date = _valeur('ortho-observation-date');
        f.reponses = {};
        _hote.querySelectorAll('[data-ortho-critere]').forEach(c => { if (c.checked) f.reponses[c.getAttribute('data-ortho-critere')] = true; });
    }

    /** Le processus change : ses critères se montrent ; ce qui est déjà écrit reste. */
    function choisirProcessus() {
        if (!_formulaire || _formulaire.type !== 'observation') return;
        _lireObservation();
        _formulaire.reponses = {};
        _focus = 'ortho-observation-processus';
        rendre();
    }

    async function inscrireObservation() {
        if (!_formulaire || _formulaire.type !== 'observation') return;
        _lireObservation();
        const f = _formulaire;
        // Le menu « Niveau » part sans choix : inscrire demande un niveau, ou « Aucun niveau, une simple remarque », dit exprès.
        if (f.cibleId && f.niveau === '') { _dire('erreur', MOTS.niveauRequis); _focus = 'ortho-observation-niveau'; rendre(); return; }
        const service = DS().lireService(_coursId());
        const dossier = service.dossiers.find(d => d.id === _dossierId);
        const seance = (f.seanceId && dossier) ? (DS().seancesDuDossier(dossier).find(x => x.seance.id === f.seanceId) || {}).seance : null;
        const r = await DS().inscrireObservation(_coursId(), { dossierId: _dossierId, cibleId: f.cibleId, niveau: f.niveau === SANS_NIVEAU ? null : f.niveau,
            noteBreve: f.noteBreve, reponses: f.reponses, date: seance ? seance.date : f.date, seanceId: seance ? seance.id : null });
        if (!r.ok) { _direRefus(r); _focus = 'ortho-observation-processus'; rendre(); return; }
        _formulaire = null;
        _dire('succes', MOTS.faitObservation);
        _focus = 'ortho-t-dossier';
        rendre();
    }

    /* ---------- « Interventions » : corriger un nom ---------- */

    function ouvrirNom(param) {
        const rang = Number(String(param).slice(1));
        const u = DS().usagesBanque(DS().lireService(_coursId()))[rang];
        if (!u) return;
        _formulaire = { type: 'nom', rang, ancien: u.nom, nom: u.nom };
        _message = null;
        _focus = 'ortho-nom-corrige';
        rendre();
    }

    async function enregistrerNom() {
        const f = (_formulaire && _formulaire.type === 'nom') ? _formulaire : null;
        if (!f) return;
        f.nom = _valeur('ortho-nom-corrige');
        const r = await DS().corrigerNomIntervention(_coursId(), f.ancien, f.nom);
        if (!r.ok) { _direRefus(r); _focus = 'ortho-nom-corrige'; rendre(); return; }
        _formulaire = null;
        _dire('succes', MOTS.faitNom(r.corrigees));
        _focus = 'ortho-t-banque';
        rendre();
    }

    function fermerFormulaire() {
        const nom = (_formulaire && _formulaire.type === 'nom') ? _formulaire : null;
        _formulaire = null; _message = null;
        _focus = _ecran === 'dossier' ? 'ortho-t-episode' : nom ? 'ortho-corriger-' + nom.rang : 'ortho-btn-processus';
        rendre();
    }

    function demanderAnnulation(id) { _annulation = String(id); _message = null; _focus = 'ortho-confirmer-' + String(id); rendre(); }
    function garder() { _annulation = null; rendre(); }

    async function confirmerAnnulation(id) {
        const r = await DS().annulerObservation(_coursId(), String(id));
        _annulation = null;
        if (!r.ok) _direRefus(r); else _dire('succes', MOTS.faitAnnulation);
        _focus = 'ortho-t-dossier';
        rendre();
    }

    /** `id` : le processus à modifier ; absent (ou l'élément cliqué) : un processus neuf. */
    function ouvrirProcessus(id) {
        const range = DS().lireService(_coursId());
        const cible = (typeof id === 'string') ? DS().processusDe(range).find(c => c.id === id) : null;
        _formulaire = { type: 'processus', id: cible ? cible.id : null, etiquette: cible ? cible.etiquette : '', criteres: cible ? cible.criteres.map(k => k.texte).join('\n') : '' };
        _message = null; _focus = 'ortho-processus-nom';
        rendre();
    }

    async function enregistrerProcessus() {
        if (!_formulaire || _formulaire.type !== 'processus') return;
        _formulaire.etiquette = _valeur('ortho-processus-nom');
        _formulaire.criteres = _valeur('ortho-processus-criteres');
        const r = await DS().enregistrerProcessus(_coursId(), _formulaire);
        if (!r.ok) { _direRefus(r); _focus = 'ortho-processus-nom'; rendre(); return; }
        _formulaire = null;
        _dire('succes', MOTS.faitProcessus);
        _focus = 'ortho-btn-processus';
        rendre();
    }

    /** Les lignes de l'échelle telles qu'elles sont à l'écran, gardées en brouillon (rien n'est écrit). */
    function _lireEchelle() {
        if (!_hote || _ecran !== 'echelle') return;
        const codes = _hote.querySelectorAll('[data-ortho-code]');
        if (!codes.length) return;
        const lignes = [];
        codes.forEach((c, i) => {
            const nom = _hote.querySelector(`[data-ortho-nom="${i}"]`);
            lignes.push({ code: c.value, nom: nom ? nom.value : '' });
        });
        const range = DS().lireService(_coursId());
        const rangees = ((DS().echelleDuService(range) || {}).niveaux || []).map(n => ({ code: n.code, nom: n.nom }));
        if (_echelleBrouillon || JSON.stringify(lignes) !== JSON.stringify(rangees)) _echelleBrouillon = lignes;
    }

    function ajouterNiveau() {
        _lireEchelle();
        const lignes = _lignesEchelle(DS().lireService(_coursId())).slice();
        lignes.push({ code: '', nom: '' });
        _echelleBrouillon = lignes;
        _message = null;
        rendre();
        const dernier = _hote.querySelector(`[data-ortho-code="${lignes.length - 1}"]`);
        if (dernier) dernier.focus();
    }

    function retirerNiveau(param) {
        _lireEchelle();
        const lignes = _lignesEchelle(DS().lireService(_coursId())).slice();
        lignes.splice(Number(String(param).slice(1)), 1);
        _echelleBrouillon = lignes;
        _message = null;
        rendre();
    }

    async function enregistrerEchelle() {
        _lireEchelle();
        const lignes = _lignesEchelle(DS().lireService(_coursId()));
        const r = await DS().enregistrerEchelle(_coursId(), lignes);
        if (!r.ok) { _direRefus(r); rendre(); return; }
        _echelleBrouillon = null;
        _dire('succes', MOTS.faitEchelle);
        _focus = 'ortho-titre';
        rendre();
    }

    /* ---------- Lot 4 (10 déc. 2026) : la grille de codes, le relevé d'une copie ---------- */

    /** Les lignes de la grille et le seuil tels qu'ils sont à l'écran, gardés en brouillon (rien n'est écrit). */
    function _lireCodes() {
        if (!_hote || _ecran !== 'codes') return;
        const champs = _hote.querySelectorAll('[data-ortho-code-copie]');
        const lignes = [];
        champs.forEach((c, i) => {
            const nom = _hote.querySelector(`[data-ortho-nom-code="${i}"]`);
            const famille = _hote.querySelector(`[data-ortho-famille="${i}"]`);
            lignes.push({ id: c.getAttribute('data-ortho-id') || null, code: c.value, nom: nom ? nom.value : '', famille: famille ? famille.value : '' });
        });
        const seuil = _hote.querySelector('#ortho-seuil');
        _codesBrouillon = { lignes, seuil: seuil ? seuil.value : String(DS().seuilDuService(DS().lireService(_coursId()))) };
    }

    function ajouterCode() {
        _lireCodes();
        const b = _lignesCodes(DS().lireService(_coursId()));
        _codesBrouillon = { lignes: b.lignes.concat([{ id: null, code: '', nom: '', famille: '' }]), seuil: b.seuil };
        _message = null;
        rendre();
        const dernier = _hote.querySelector(`[data-ortho-code-copie="${_codesBrouillon.lignes.length - 1}"]`);
        if (dernier) dernier.focus();
    }

    function retirerCode(param) {
        _lireCodes();
        const b = _lignesCodes(DS().lireService(_coursId()));
        const lignes = b.lignes.slice();
        lignes.splice(Number(String(param).slice(1)), 1);
        _codesBrouillon = { lignes, seuil: b.seuil };
        _message = null;
        _focus = 'ortho-btn-ajouter-code';
        rendre();
    }

    async function enregistrerCodes() {
        _lireCodes();
        const b = _lignesCodes(DS().lireService(_coursId()));
        const r = await DS().enregistrerCodes(_coursId(), b.lignes, b.seuil);
        if (!r.ok) { _direRefus(r); _focus = 'ortho-t-codes'; rendre(); return; }
        _codesBrouillon = null;
        _dire('succes', MOTS.faitCodes);
        _focus = 'ortho-t-codes';
        rendre();
    }

    function ouvrirReleve() {
        _formulaire = { type: 'releve', date: DS().dateDuJour(), seanceId: '', mots: '', comptes: {}, remarque: '' };
        _message = null; _annulation = null; _focus = 'ortho-releve-mots';
        rendre();
    }

    function _lireReleve() {
        const f = _formulaire;
        f.seanceId = _valeur('ortho-releve-seance');
        f.date = _valeur('ortho-releve-date');
        f.mots = _valeur('ortho-releve-mots');
        f.remarque = _valeur('ortho-releve-remarque');
        f.comptes = {};
        if (_hote) _hote.querySelectorAll('[data-ortho-compte]').forEach(el => { f.comptes[el.getAttribute('data-ortho-compte')] = el.value; });
    }

    async function enregistrerReleve() {
        if (!_formulaire || _formulaire.type !== 'releve') return;
        _lireReleve();
        const f = _formulaire;
        const r = await DS().releverCopie(_coursId(), { dossierId: _dossierId, seanceId: f.seanceId || null, date: f.date, mots: f.mots, comptes: f.comptes, remarque: f.remarque });
        if (!r.ok) { _direRefus(r); _focus = 'ortho-releve-mots'; rendre(); return; }
        _formulaire = null;
        _ouverts.add('releve-' + r.releve.id);   // le détail du relevé neuf s'ouvre : c'est lui qu'on vient lire
        _dire('succes', MOTS.faitReleve);
        _focus = 'ortho-t-releves';
        rendre();
    }

    async function confirmerAnnulationReleve(id) {
        const r = await DS().annulerReleve(_coursId(), String(id));
        _annulation = null;
        if (!r.ok) _direRefus(r); else _dire('succes', MOTS.faitAnnulationReleve);
        _focus = 'ortho-t-releves';
        rendre();
    }

    /* ------------------------------------------------------------------ L'hôte */

    /** La vue montée dans l'hôte donné. Un autre service que le précédent : la vue repart de ses dossiers. */
    function afficherDans(hote, requetes) {
        const avant = _coursId();
        _hote = hote;
        _requetes = requetes || null;
        if (_coursId() !== avant) { _ecran = 'accueil'; _semaine = 0; _dossierId = null; _formulaire = null; _annulation = null; _message = null; _echelleBrouillon = null; _codesBrouillon = null; }
        rendre();
    }

    /** L'hôte est quitté : il est vidé. L'écran où l'on était est gardé pour le retour (rien n'est mémorisé hors de la page). */
    function quitter() {
        if (_hote) _hote.innerHTML = '';   // security-ok: chaîne vide
        const b = (_requetes && typeof _requetes.barres === 'function') ? (_requetes.barres() || {}) : {};
        if (b.haut) b.haut.innerHTML = '';   // security-ok: chaîne vide
        if (b.bas) { b.bas.innerHTML = ''; b.bas.hidden = true; }   // security-ok: chaîne vide
        _hote = null; _ouverts = new Set();
        _formulaire = null; _annulation = null; _message = null; _echelleBrouillon = null; _codesBrouillon = null;
    }

    window.VueOrthopedagogie = {
        MOTS, SANS_NIVEAU, ECRANS_REGLAGES, dateEnMots, elevesSansDossier, ongletDe, construireHTML, construireNavigationHTML, construireSousNavigationHTML,
        afficherDans, quitter, rendre, horsDeLaVue,
        aller, semaine, relire, ouvrirDossier, ouvrirSeance, inscrireSeance, ouvrirObservation, choisirProcessus, inscrireObservation,
        fermerFormulaire, demanderAnnulation, garder, confirmerAnnulation,
        ouvrirFermer, fermerEpisode, rouvrirEpisode, ouvrirNouvelEpisode, ouvrirEpisode,
        ouvrirIntervention, choisirSuggestion, ajouterIntervention, ouvrirTerminer, terminerIntervention, reprendreIntervention, rattacherSeance,
        ouvrirProcessus, enregistrerProcessus, ajouterNiveau, retirerNiveau, enregistrerEchelle,
        ouvrirNom, enregistrerNom,
        ajouterCode, retirerCode, enregistrerCodes, ouvrirReleve, enregistrerReleve, confirmerAnnulationReleve
    };
})();
