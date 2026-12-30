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
        aucunEleve: 'Ce service n\'a encore aucun·e élève. Ajoute-les dans la vue détaillée, sous Cadre.',  // T4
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
        // Détruire un dossier (23 déc. 2026). D1 à D8 : VALIDÉS par Grégoire le 24 déc. 2026, 6 h 43 (Toronto).
        titreDetruire: 'Détruire ce dossier',                                                        // D1
        aideDetruire: 'Tous les épisodes de ce dossier sont fermés. Le détruire efface pour de bon ses séances, ses observations, ses interventions et ses relevés.',   // D2
        boutonDetruire: 'Détruire ce dossier',                                                       // D3
        detruireTitre: (nom) => `Détruire le dossier de ${nom} ?`,                                   // D4
        detruireCompte: (p) => `Ce dossier compte ${p.seances} séance${p.seances > 1 ? 's' : ''}, ${p.observations} observation${p.observations > 1 ? 's' : ''} et ${p.releves} relevé${p.releves > 1 ? 's' : ''}. Tout sera effacé de Luciole, sans retour.`,   // D5
        detruireVieuxCodex: 'Un codex enregistré avant aujourd\'hui contient encore ce dossier. Si tu le réunis à celui-ci, le dossier reste détruit. Si tu l\'ouvres à sa place, le dossier revient.',   // D6
        detruireSaisie: 'Pour confirmer, écris « détruire ».',                                       // D7
        detruireRefusSaisie: 'Écris « détruire » pour confirmer.',                                   // D7
        faitDetruire: 'Dossier détruit.',                                                            // D8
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
        // ===== Centre d'aide, lots C et D (10 déc. 2026). PROPOSÉS, numérotés dans plans de travail/TEXTES-2026-12-10-centre-d-aide.md.
        // Lot D (les deux types) : les processus du service auxquels une intervention répond.
        champBesoinsLies: 'Processus auxquels elle répond (facultatif)',                             // C22
        besoinsLiesLibelle: 'Processus',                                                             // C23
        // Lot C (centre d'aide seulement) : un épisode d'un trimestre passé qu'aucune écriture n'a encore fermé ; les cours des élèves.
        episodePasseSansFin: (debut) => `Depuis le ${debut}`,                                        // C24
        sousCours: 'Cours',                                                                          // C25
        titreCours: 'Cours des élèves',                                                              // C26
        introCours: 'Les cours d\'où viennent tes élèves, par exemple 101, 102 et 103. Dans chaque dossier, tu choisis le cours de l\'élève ce trimestre. Rien ne s\'efface ici.',   // C27
        aucunCours: 'Aucun cours pour l\'instant.',                                                  // C28
        ajouterCours: 'Ajouter un cours',                                                            // C29
        champNomCours: 'Nom du cours',                                                               // C30
        aideNomCours: 'Un nom court suffit.',                                                        // C31
        boutonCours: 'Enregistrer le cours',                                                         // C32
        renommer: 'Renommer',                                                                        // C33
        faitCours: 'Cours enregistré.',                                                              // C34
        champCoursEleve: 'Cours de l\'étudiant·e ce trimestre',                                           // C35
        aucunCoursEleve: 'Non précisé',                                                              // C36
        sansListeCours: `Pour préciser le cours de l'étudiant·e, ajoute tes cours sous « ${NOM_REGLAGES} », à « Cours ».`,   // C37
        faitCoursEleve: (nom) => `Cours de l'étudiant·e : ${nom}.`,                                       // C38
        faitCoursEleveRetire: 'Cours de l\'étudiant·e : non précisé.',                                    // C39
        coursEleveLibelle: 'Cours de l\'étudiant·e',                                                       // C45
        // ===== Lot 4 (10 déc. 2026) : les codes d'une copie et le diagnostic erreurs-mots, sans note. PROPOSÉS, numérotés
        // dans plans de travail/TEXTES-2026-12-10-ortho-lot-4-codes-sur-copie.md (T201 à T212 : les refus, dossiers-service.js).
        sousCodes: 'Codes',                                                                          // T213
        titreCodes: 'Grille de codes',                                                               // T214
        introCodes: 'Les codes que tu poses sur une production, chacun avec son nom. Une erreur de langue entre dans le rapport erreurs-mots ; un processus observé est compté à part. La famille est facultative : elle regroupe des codes dans le diagnostic. Aucun code ne devient une note.',   // T215, récrit le 20 déc. 2026 (deux types de codes)
        aucunCode: 'Aucun code pour l\'instant. Ajoute le premier.',                                  // T216
        champCodeCopie: 'Code',                                                                      // T217
        champNomCode: 'Nom',                                                                         // T218
        champFamille: 'Famille (facultative)',                                                       // T219
        codeRang: (n) => `Code ${n}`,                                                                // T220
        ajouterCode: 'Ajouter un code',                                                              // T221
        champSeuil: 'Seuil du diagnostic',                                                           // T222
        seuilAvant: '1 erreur aux',                                                                  // T223
        seuilApres: 'mots',                                                                          // T224
        aideSeuil: '30 mots d\'office, comme à l\'épreuve uniforme de français. Il se lit à côté du rapport de chaque production.',   // T225
        boutonCodes: 'Enregistrer la grille',                                                        // T226
        faitCodes: 'Grille de codes enregistrée.',                                                   // T227
        // Le relevé d'une copie, dans le dossier
        titreReleves: 'Productions relevées',                                                             // T228
        aucunReleve: 'Aucune production relevée pour l\'instant.',                                         // T229
        releverCopie: 'Relever une production',                                                           // T230
        titreReleve: 'Relever les codes d\'une production',                                                // T231
        champMots: 'Nombre de mots de la production',                                                     // T232
        champSeanceReleve: 'Séance',                                                                 // T233
        aucuneSeanceReleve: 'Aucune séance',                                                         // T234
        champComptes: 'Combien de fois chaque code',                                                 // T235
        champRemarqueReleve: 'Remarque (facultative)',                                               // T236
        boutonReleve: 'Enregistrer le relevé',                                                       // T237
        sansCodesReleve: 'Ta grille de codes est vide. Monte-la d\'abord, puis reviens relever la production.',   // T238
        allerCodes: 'Monter ma grille de codes',                                                     // T239
        faitReleve: 'Production relevée.',                                                                // T240
        faitAnnulationReleve: 'Relevé annulé. Il reste au dossier, barré.',                          // T241
        // Le diagnostic : le rapport erreurs-mots, jamais une note. L'arrondi est à l'unité (à confirmer par Grégoire).
        unErreurAux: (motsParErreur) => { const n = Math.round(motsParErreur); return n <= 1 ? '1 erreur par mot' : `1 erreur aux ${n} mots`; },   // T242
        aucuneErreur: (mots) => `Aucune erreur sur ${mots} mots`,                                    // T243
        seuil: (n) => `Seuil : 1 erreur aux ${n} mots`,                                              // T244
        motsEtErreurs: (mots, erreurs) => `${mots} mots, ${erreurs === 0 ? 'aucune erreur' : erreurs === 1 ? '1 erreur' : `${erreurs} erreurs`}`,   // T245
        parCode: 'Par code',                                                                         // T246
        parFamille: 'Par famille',                                                                   // T247
        foisCode: (n) => (n === 0 ? 'aucune' : n === 1 ? '1 fois' : `${n} fois`),                    // T248
        diagnosticLibelle: 'Rapport erreurs-mots',                                                   // T249
        // Deux types de codes (20 déc. 2026). VALIDÉS (Grégoire, 20 déc. 2026, 10 h 25 à 10 h 28) : T250 à T253, T215 retouché (plans de travail/TEXTES-2026-12-20-ortho-deux-types-de-codes.md ; T254 : un refus, dossiers-service.js)
        typeErreur: 'Erreur de langue',                                                              // T250
        typeProcessus: 'Processus observé',                                                          // T250
        champType: 'Type',                                                                           // T251
        processusObserves: 'Processus observés',                                                     // T252
        erreursDeLangue: 'Erreurs de langue',                                                        // T253
        // ===== « Observer » dans la vue du service (17 déc. 2026, lot 4 de la 1.280). VALIDÉS (Grégoire, 17 déc., 18 h 16) : O1 à O18
        // (plans de travail/TEXTES-2026-12-17-observer-dans-les-services.md).
        observer: 'Observer',                                                                        // O1
        observerAide: 'Passe d\'un dossier à l\'autre pour noter ce que tu vois ou ce qu\'on te dit, sans séance et sans niveau.',   // O2
        observerPersonne: 'Aucun dossier n\'a d\'épisode de service en cours. Ouvre ou rouvre d\'abord un épisode dans le dossier de l\'élève.',   // O3
        origineConversation: 'Conversation',                                                         // O4
        tamponsDeLaTrace: (noms) => `Tampons : ${noms.join(', ')}`,                                  // O5
        critereNonRespecte: (texte) => `${texte} (non respecté)`,                                    // O6
        // ===== Corriger un dossier (1.290, lot A, 23 déc. 2026). PROPOSÉS : A9 à A26 (plans de travail/TEXTES-2026-12-23-dossiers-d-aide-lot-a.md ;
        // A1 à A8 : les refus, dossiers-service.js).
        corriger: 'Corriger',                                                                        // A9
        titreCorrigerSeance: 'Corriger la séance',                                                   // A10
        aideDateSuivie: 'Si tu changes la date, les observations et les relevés de cette séance la suivent.',   // A11
        boutonCorrection: 'Enregistrer la correction',                                               // A12
        faitCorrectionSeance: 'Séance corrigée.',                                                    // A13
        faitCorrectionSeanceSuivie: (n) => (n === 1 ? 'Séance corrigée. 1 inscription a pris la nouvelle date.' : `Séance corrigée. ${n} inscriptions ont pris la nouvelle date.`),   // A14
        retiree: 'Retirée',                                                                          // A15
        reprendreSeance: 'Reprendre la séance',                                                      // A16
        faitRetraitSeance: 'Séance retirée. Elle reste au dossier, barrée, et ne compte plus. Tu peux la reprendre.',   // A17
        faitRepriseSeance: 'Séance reprise. Elle compte de nouveau.',                                // A18
        seanceRetiree: 'Séance retirée',                                                             // A19
        corrigerBesoin: 'Corriger le besoin',                                                        // A20
        titreCorrigerBesoin: (nom) => `Corriger le besoin de « ${nom} »`,                            // A21
        faitBesoin: 'Besoin corrigé.',                                                               // A22
        faitRetraitProcessus: 'Processus retiré.',                                                   // A23
        processusEmploye: (u) => `Ce processus sert déjà (${[u.observations === 1 ? '1 observation' : `${u.observations} observations`,
            u.interventions === 1 ? '1 intervention' : `${u.interventions} interventions`].join(', ')}) : il ne peut pas être retiré.`,   // A24 (le mot de A8)
        anonymeLimite: 'Mode anonymisé : les noms et les prénoms des dossiers sont masqués dans les textes. Un surnom ou le nom d’un proche reste lisible.',   // A25
        anonymeSansCorrection: 'En mode anonymisé, un texte ne se corrige pas : quitte ce mode pour corriger.',   // A26
        nomMasque: 'Nom masqué',                                                                     // R13 (redit ici : le masque des textes le lit aux deux types)
        // Les mots que l'écran Observer (js/observation-cibles.js) prend à la place des siens dans un service.
        motsObserver: Object.freeze({
            intro: 'Choisis un processus. Tu passes ensuite d’un dossier à l’autre : coche ce que tu vois, écris une note brève si tu veux.',   // O7
            cible: 'Le processus',                                                                   // O8
            choisisCible: 'Choisis un processus.',                                                   // O9
            changerCible: 'Changer de processus',                                                    // O10
            toutLeGroupe: (n) => `Tous les dossiers ouverts (${n})`,                                 // O11
            quelques: 'Quelques élèves',                                                             // O12
            choisisQuelquun: 'Garde au moins un·e élève.',                                           // O13
            carrousel: 'Les élèves',                                                                 // O14
            conversationAide: 'Ce que l’élève t’a dit, plutôt que ce que tu l’as vu·e faire.',       // O15
            sansCritere: 'Ce processus n’a pas de critère : écris ce que tu observes.',              // O16
            fin: (vus, n) => `${vus} sur ${n} ${n > 1 ? 'élèves vu·es' : 'élève vu·e'} aujourd’hui pour ce processus. Touche un nom pour revenir à quelqu’un.`,   // O17
            sautes: (n) => (n === 1 ? '1 dossier sans épisode de service en cours ne défile pas : ouvre ou rouvre d’abord son épisode.'
                : `${n} dossiers sans épisode de service en cours ne défilent pas : ouvre ou rouvre d’abord leur épisode.`)   // O18
        })
    });

    /**
     * LES MOTS DU CENTRE D'AIDE (lots A, C et D, 10 déc. 2026) : ceux de la vue, et par-dessus ce qui change. Les processus
     * s'y appellent « besoins » (décision de Grégoire, 10 déc. : chaque service définit sa courte liste de besoins) et
     * l'épisode de service y est le trimestre. PROPOSÉS : C46 à C71 (plans de travail/TEXTES-2026-12-10-centre-d-aide.md).
     */
    const MOTS_CENTRE_AIDE = Object.freeze(Object.assign({}, MOTS, {
        introDossiers: 'Un dossier par étudiant·e. Tu y inscris tes séances et tu y suis chaque besoin.',  // C46 (« étudiant·e », Grégoire, 14 déc. 6 h 02)
        // T4 et T6 redits pour le centre d'aide : « étudiant·e » sur tout l'écran « Dossiers » (Grégoire, 14 déc. 6 h 02).
        aucunEleve: 'Ce service n\'a encore aucun·e étudiant·e. Ajoute-les dans la vue détaillée, sous Cadre.',  // C46b
        titreSansDossier: 'Étudiant·es sans dossier',                                                // C46c
        titreProcessus: 'Besoins',                                                                   // C47
        aucunProcessus: `Aucun besoin pour l'instant. Ajoute-les sous « ${NOM_REGLAGES} », à « Besoins ».`,   // C48
        champProcessus: 'Besoin',                                                                    // C49
        choisirProcessus: 'Choisis un besoin',                                                       // C50
        introProcessus: 'Un besoin est ce que tu suis d\'une séance à l\'autre chez tes élèves. Ses critères sont facultatifs.',   // C51
        ajouterProcessus: 'Ajouter un besoin',                                                       // C52
        champNomProcessus: 'Nom du besoin',                                                          // C53
        boutonProcessus: 'Enregistrer le besoin',                                                    // C54
        faitProcessus: 'Besoin enregistré.',                                                         // C55
        sousProcessus: 'Besoins',                                                                    // C56
        titreEpisodeEnCours: 'Ce trimestre',                                                         // C57
        titreAucunEpisode: 'Rien d\'inscrit ce trimestre',                                           // C58
        aucunEpisodeAide: 'Inscris une séance, une observation ou une intervention : le suivi du trimestre s\'ouvre tout seul. Les trimestres précédents restent lisibles plus bas.',   // C59
        titreFermes: 'Trimestres précédents',                                                        // C60
        episodeFerme: (debut, fin) => `Du ${debut} au ${fin}`,                                       // C61
        faitSeanceEpisode: 'Séance inscrite.',                                                       // C62
        episodeVide: 'Rien d\'inscrit ce trimestre pour l\'instant.',                                // C63
        champBesoinsLies: 'Besoins auxquels elle répond',                                            // C64
        besoinsLiesLibelle: 'Besoins',                                                               // C65
        champBesoin: 'Précision (facultative)',                                                      // C66
        besoinLibelle: 'Précision',                                                                  // C67
        // La rencontre ponctuelle, sans dossier (14 déc. 2026), PROPOSÉS : R1 à R14 (plans de travail/TEXTES-2026-12-14-centre-d-aide-complet.md)
        titreRencontres: 'Rencontres ponctuelles',                                                   // R1
        introRencontres: 'Un·e étudiant·e passe sans être sur ta liste ? Inscris la rencontre ici, sans ouvrir de dossier. Le nom est facultatif : sans nom, la rencontre compte quand même au bilan.',   // R2
        inscrireRencontre: 'Inscrire une rencontre ponctuelle',                                      // R3
        titreFormRencontre: 'Nouvelle rencontre ponctuelle',                                         // R4
        champNomRencontre: 'Nom de l\'étudiant·e (facultatif)',                                      // R5
        champCoursRencontre: 'Cours de l\'étudiant·e',                                               // R6
        champBesoinsRencontre: 'Besoins auxquels elle a répondu',                                    // R7
        champInterventionRencontre: 'Intervention (facultative)',                                    // R8
        boutonRencontre: 'Inscrire la rencontre',                                                    // R9
        faitRencontre: 'Rencontre inscrite.',                                                        // R10
        faitAnnulationRencontre: 'Rencontre annulée : le bilan ne la compte plus.',                  // R11
        sansNomRencontre: 'Sans nom',                                                                // R12
        rencontreDuMois: 'Rencontre ponctuelle',                                                     // D8 (1.290, lot D), PROPOSÉ
        nomMasque: 'Nom masqué',                                                                     // R13
        aucuneRencontre: 'Aucune rencontre ponctuelle ce trimestre.',                                // R14
        // Corriger un dossier (1.290, lot A, 23 déc. 2026), dans les mots du centre d'aide. PROPOSÉS : A27 à A31.
        corrigerBesoin: 'Corriger les besoins',                                                      // A27
        titreCorrigerBesoin: (nom) => `Corriger les besoins de « ${nom} »`,                          // A28
        faitBesoin: 'Besoins corrigés.',                                                             // A29
        faitRetraitProcessus: 'Besoin retiré.',                                                      // A30
        processusEmploye: (u) => `Ce besoin sert déjà (${[u.observations === 1 ? '1 observation' : `${u.observations} observations`,
            u.interventions === 1 ? '1 intervention' : `${u.interventions} interventions`].join(', ')}) : il ne peut pas être retiré.`,   // A31
        // « Observer » au centre d'aide (17 déc. 2026, lot 4 de la 1.280), VALIDÉS (Grégoire, 17 déc., 18 h 16) : O19 à O30. L'épisode y suit le
        // trimestre : aucun dossier n'est sauté tant qu'un trimestre est actif (O3 et O18 ne s'y disent que sans trimestre).
        observerPersonne: 'Aucun trimestre n\'est actif et aucun dossier n\'a de suivi en cours : il n\'y a personne à observer.',   // O19
        motsObserver: Object.freeze(Object.assign({}, MOTS.motsObserver, {
            intro: 'Choisis un besoin. Tu passes ensuite d’un dossier à l’autre : coche ce que tu vois, écris une note brève si tu veux.',   // O20
            cible: 'Le besoin',                                                                      // O21
            choisisCible: 'Choisis un besoin.',                                                      // O22
            changerCible: 'Changer de besoin',                                                       // O23
            quelques: 'Quelques étudiant·es',                                                        // O24
            choisisQuelquun: 'Garde au moins un·e étudiant·e.',                                      // O25
            carrousel: 'Les étudiant·es',                                                            // O26
            conversationAide: 'Ce que l’étudiant·e t’a dit, plutôt que ce que tu l’as vu·e faire.',  // O27
            sansCritere: 'Ce besoin n’a pas de critère : écris ce que tu observes.',                 // O28
            fin: (vus, n) => `${vus} sur ${n} ${n > 1 ? 'étudiant·es vu·es' : 'étudiant·e vu·e'} aujourd’hui pour ce besoin. Touche un nom pour revenir à quelqu’un.`,   // O29
            sautes: (n) => (n === 1 ? '1 dossier sans suivi en cours ne défile pas.' : `${n} dossiers sans suivi en cours ne défilent pas.`)   // O30
        }))
    }));

    /** Les refus du magasin, redits dans les mots du centre d'aide (C68 à C71). Les autres se disent tels quels. */
    function _motifsCentreAide() {
        const m = DS().MOTIFS;
        return new Map([
            [m.SANS_PROCESSUS, 'Choisis un besoin.'],                                               // C68
            [m.PROCESSUS_SANS_NOM, 'Donne un nom au besoin.'],                                      // C69
            [m.PROCESSUS_DOUBLE, 'Un besoin porte déjà ce nom.'],                                   // C70
            [m.INTERVENTION_SANS_BESOIN, 'Coche au moins un besoin, ou écris une précision.']       // C71
        ]);
    }

    /** Les écrans de la vue, par onglet du bandeau. Le centre d'aide (lot C) en a un de plus : « Cours ». */
    const ECRANS_REGLAGES = Object.freeze(['processus', 'echelle', 'codes', 'interventions']);   // ↻ lot 4 (10 déc. 2026) : « Codes » (services adaptés seulement : lot B du centre d'aide)
    const ECRANS_REGLAGES_CENTRE_AIDE = Object.freeze(['processus', 'echelle', 'interventions', 'cours']);

    /** La valeur du menu « Niveau » qui veut dire « aucun niveau » : un choix explicite, jamais le départ du menu. */
    const SANS_NIVEAU = '__remarque';

    let _hote = null;
    let _requetes = null;
    // L'écran 'accueil' (js/orthopedagogie/accueil-ortho.js, 8 déc. 2026) ouvre la vue.
    let _ecran = 'accueil';         // 'accueil' | 'dossiers' | 'dossier' | 'processus' | 'echelle' | 'interventions' | 'cours' (centre d'aide)
    let _semaine = 0;               // la semaine de l'agenda de l'accueil, en semaines depuis la semaine en cours
    // 1.290, lot D : le mois des séances. Rien de cela n'est enregistré : le choix vaut pour la visite.
    let _agenda = 'semaine';        // 'semaine' ou 'mois'
    let _mois = 0;                  // le mois affiché, en mois depuis le mois en cours
    let _jour = null;               // le jour choisi dans le mois (AAAA-MM-JJ), dont la liste paraît dessous
    let _dossierId = null;
    let _formulaire = null;         // null | { type: 'seance' | 'observation' | 'processus' | 'intervention' | 'fermer' | 'ouvrirEpisode' | 'terminer' | 'nom' | 'cours' | 'rencontre' (centre d'aide, sur « Dossiers »), … le brouillon }
    let _motsCourants = MOTS;       // les mots du type du service affiché, relus à chaque rendu (`_suivreType`)
    let _ouverts = new Set();       // les replis ouverts (`data-repli`), relus à l'écran avant chaque rendu : un rendu ne les referme pas
    let _echelleBrouillon = null;   // les lignes de l'échelle en cours de saisie, ou null (celles du service)
    let _codesBrouillon = null;     // lot 4 : les lignes de la grille de codes en cours de saisie ({ lignes, seuil }), ou null (celles du service)
    let _annulation = null;         // l'observation dont on a demandé l'annulation : elle se fait au second geste
    let _message = null;            // { type: 'succes' | 'erreur', texte }
    let _bilanEchec = false;        // lot G : la copie du bilan a échoué, son texte se montre à sélectionner
    let _bilanIndividuelEchec = null;   // lot F : la copie du bilan d'un épisode a échoué : { episodeId, texte }, montré à sélectionner
    let _focus = null;              // l'id à qui rendre le focus après le rendu

    const DS = () => window.DossiersService;

    function esc(t) {
        return (typeof window.echapperHtml === 'function') ? window.echapperHtml(t) : String(t == null ? '' : t)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    /* ------------------------------------------------------------------ Lire */

    function _service() { return (_requetes && typeof _requetes.service === 'function') ? _requetes.service() : null; }

    /* ---------- Le type du service (centre d'aide, 10 déc. 2026) : ses mots, ses écrans, son calage ---------- */

    function _estCentreAide() { const s = _service(); return !!(s && s.typeService === 'centre-aide'); }
    /** Les mots à l'écran : ceux du type du service affiché au dernier rendu. */
    function M() { return _motsCourants; }
    /** Relit le type du service : ses mots. Appelée en tête de tout rendu. */
    function _suivreType() { _motsCourants = _estCentreAide() ? MOTS_CENTRE_AIDE : MOTS; }
    function _ecransReglages() { return _estCentreAide() ? ECRANS_REGLAGES_CENTRE_AIDE : ECRANS_REGLAGES; }
    /**
     * Le calage donné au magasin : au centre d'aide, l'épisode se cale sur le trimestre actif (`DossiersService.
     * calerSurTrimestre`). Null pour les services adaptés, et tant qu'aucun trimestre n'est actif.
     */
    function _calage() {
        const s = _service();
        return (s && s.typeService === 'centre-aide' && s.trimestreId) ? { trimestreId: s.trimestreId, finDe: s.finDuTrimestre } : null;
    }
    function _trimestreCale() { const c = _calage(); return c ? c.trimestreId : null; }
    function _anonyme() { return !!(_requetes && typeof _requetes.anonyme === 'function' && _requetes.anonyme()); }

    /**
     * LE MASQUE DES TEXTES LIBRES en mode anonymisé (1.290, lot A) : une fonction qui remplace, dans un texte de
     * l'intervenant·e, le nom et le prénom de chaque dossier du service par son pseudonyme (`DossiersService.masqueDesNoms`).
     * Hors de ce mode, le texte est rendu tel quel. À L'AFFICHAGE SEULEMENT : rien de ce qu'il rend ne s'écrit (les gestes
     * « Corriger » sont fermés dans ce mode, `_refuserSiAnonyme`).
     */
    function _masqueDe(range) {
        if (!_anonyme()) return (t) => String(t == null ? '' : t);
        return DS().masqueDesNoms(range, { pseudonyme: M().pseudonyme, nomMasque: M().nomMasque, remplacer: window._remplacerPrenomEntier });
    }
    let _masque = (t) => String(t == null ? '' : t);   // le masque du dernier rendu (`construireHTML`)
    /** Un texte libre, tel qu'il se montre : filtré en mode anonymisé. */
    function T(t) { return _masque(t); }

    /** « 2 décembre 2026 », par la seule source des dates en lettres (js/date-en-lettres.js) ; illisible : telle quelle. */
    function dateEnMots(iso) {
        const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso == null ? '' : iso));
        if (!m || typeof window.dateEnLettres !== 'function') return String(iso == null ? '' : iso);
        return window.dateEnLettres(new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))) || String(iso);
    }

    /** Le nom d'un dossier à l'écran ; en anonymisation, son rang parmi les dossiers du service. */
    function nomDuDossier(dossier, rang) {
        if (_anonyme()) return M().pseudonyme(rang);
        const nom = [dossier.prenom, dossier.nom].map(x => String(x || '').trim()).filter(Boolean).join(' ');
        return nom || M().sansNom;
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

    /** L'onglet du bandeau auquel appartient un écran : 'accueil', 'dossiers', 'reglages', ou 'bilan' (centre d'aide, lot G). */
    function ongletDe(ecran) { return ecran === 'accueil' ? 'accueil' : ecran === 'bilan' ? 'bilan' : (ECRANS_REGLAGES.indexOf(ecran) !== -1 || ECRANS_REGLAGES_CENTRE_AIDE.indexOf(ecran) !== -1) ? 'reglages' : 'dossiers'; }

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

    /** « Bilan » (lot G, 11 déc. 2026) : au centre d'aide seulement, et si son module est chargé. */
    function _avecBilan() { return _estCentreAide() && !!window.BilanCentreAide; }
    function _boutonBilan(actif) { return _avecBilan() ? _boutonNav('bilan', window.BilanCentreAide.MOTS.onglet, actif, actif ? 'page' : '') : ''; }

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
            ${_boutonNav('dossiers', M().ongletDossiers, ici && onglet === 'dossiers', ici && onglet === 'dossiers' ? (_ecran === 'dossiers' ? 'page' : 'true') : '')}
            ${_boutonNav('processus', M().ongletReglages, ici && onglet === 'reglages', ici && onglet === 'reglages' ? 'true' : '')}
            ${_boutonBilan(ici && onglet === 'bilan')}</div>`;
    }

    /** La deuxième rangée : sous « Réglages du service » seulement ; sous « Dossiers », rien. Pure. */
    function construireSousNavigationHTML(dansLaVue) {
        if (dansLaVue === false || ongletDe(_ecran) !== 'reglages') return '';
        const mots = { processus: M().sousProcessus, echelle: M().sousEchelle, codes: M().sousCodes, interventions: M().sousInterventions, cours: M().sousCours };
        return _ecransReglages().map(e => _boutonNav(e, mots[e], _ecran === e, _ecran === e ? 'page' : '')).join('');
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
            const n = DS().seancesActives(d).length;
            return `<li class="ortho-ligne">
                <span class="ortho-ligne-nom">${esc(nomDuDossier(d, i + 1))}</span>
                <span class="ortho-ligne-detail">${esc(M().compteSeances(n))}</span>
                <button type="button" class="btn btn-principal" data-action="VueOrthopedagogie.relire" data-param="${esc(d.id)}">${esc(M().relire)}</button>
            </li>`;
        }).join('');
        const aOuvrir = sans.map((e, i) => {
            const nom = anonyme ? M().pseudonyme(dossiers.length + i + 1) : ([e.prenom, e.nom].map(x => String(x || '').trim()).filter(Boolean).join(' ') || M().sansNom);
            return `<li class="ortho-ligne">
                <span class="ortho-ligne-nom">${esc(nom)}</span>
                <button type="button" class="btn" data-action="VueOrthopedagogie.ouvrirDossier" data-param="e${i}">${esc(M().ouvrirDossier)}</button>
            </li>`;
        }).join('');
        const ponctuelles = _rencontresHTML(range);
        // « Observer » (17 déc. 2026, lot 4 de la 1.280) : la porte, au-dessus de la liste, dès qu'un dossier existe.
        const porte = (dossiers.length && window.ObservationCibles) ? `<div class="ortho-observer" id="ortho-porte-observer">
                <button type="button" class="btn btn-secondaire" id="ortho-btn-observer" data-action="VueOrthopedagogie.observer">${esc(M().observer)}</button>
                <span class="ortho-aide">${esc(M().observerAide)}</span></div>` : '';
        if (!dossiers.length && !sans.length) return `<p class="ortho-intro">${esc(M().introDossiers)}</p><p class="ortho-vide">${esc(M().aucunEleve)}</p>${ponctuelles}`;
        return `<p class="ortho-intro">${esc(M().introDossiers)}</p>${porte}
            ${dossiers.length ? `<section class="ortho-bloc" aria-labelledby="ortho-t-ouverts"><h3 id="ortho-t-ouverts" class="ortho-sous-titre">${esc(M().titreOuverts)}</h3><ul class="ortho-liste" id="ortho-dossiers-ouverts">${ouverts}</ul></section>` : ''}
            ${sans.length ? `<section class="ortho-bloc" aria-labelledby="ortho-t-sans"><h3 id="ortho-t-sans" class="ortho-sous-titre">${esc(M().titreSansDossier)}</h3><ul class="ortho-liste" id="ortho-eleves-sans-dossier">${aOuvrir}</ul></section>` : ''}
            ${ponctuelles}`;
    }

    /* ---------- Centre d'aide : les rencontres ponctuelles, sans dossier (14 déc. 2026) ---------- */

    /** Le nom d'une rencontre ponctuelle à l'écran : « Sans nom » ; en anonymisation, « Nom masqué » (aucun rang : elle n'a pas de dossier). */
    function _nomDeRencontre(r) {
        if (String(r.nom || '').trim() === '') return M().sansNomRencontre;
        return _anonyme() ? M().nomMasque : r.nom;
    }

    /** Une rencontre de la liste : sa date, son nom, son cours, son intervention, ses besoins ; « Annuler », puis le second geste. */
    function _rencontreHTML(r, range) {
        const cours = DS().nomDuCoursEleve(range, r.coursEleveId);
        const besoins = DS().besoinsDeLIntervention(range, { besoinsIds: r.besoinsIds }).map(c => c.etiquette);
        const details = [cours ? `${M().coursEleveLibelle} : ${cours}` : '', T(r.intervention || ''), besoins.join(', ')].filter(Boolean).join(' · ');
        const geste = _annulation === r.id
            ? `<span class="ortho-trace-gestes"><button type="button" class="btn btn-secondaire" id="ortho-confirmer-${esc(r.id)}" data-action="VueOrthopedagogie.confirmerAnnulationRencontre" data-param="${esc(r.id)}">${esc(M().confirmerAnnulation)}</button>
                <button type="button" class="btn" data-action="VueOrthopedagogie.garder">${esc(M().garder)}</button></span>`
            : `<span class="ortho-trace-gestes"><button type="button" class="ortho-lien" data-action="VueOrthopedagogie.demanderAnnulation" data-param="${esc(r.id)}">${esc(M().annuler)}</button></span>`;
        return `<li class="ortho-ligne ortho-rencontre" data-rencontre="${esc(r.id)}">
                <span class="ortho-ligne-nom">${esc(dateEnMots(r.date))} · ${esc(_nomDeRencontre(r))}</span>
                ${details ? `<span class="ortho-ligne-detail">${esc(details)}</span>` : ''}${geste}</li>`;
    }

    /**
     * La section des rencontres ponctuelles : au centre d'aide, avec un trimestre actif, seulement. Le formulaire prend la
     * place du bouton quand il est ouvert.
     */
    function _rencontresHTML(range) {
        if (!_estCentreAide() || !_trimestreCale()) return '';
        const liste = DS().rencontresDuTrimestre(range, _trimestreCale());
        const corps = (_formulaire && _formulaire.type === 'rencontre') ? _formulaireRencontreHTML(range)
            : `<div class="ortho-gestes"><button type="button" class="btn" id="ortho-btn-rencontre" data-action="VueOrthopedagogie.ouvrirRencontre">${esc(M().inscrireRencontre)}</button></div>`;
        return `<section class="ortho-bloc" id="ortho-rencontres-ponctuelles" aria-labelledby="ortho-t-rencontres"><h3 id="ortho-t-rencontres" class="ortho-sous-titre" tabindex="-1">${esc(M().titreRencontres)}</h3>
            <p class="ortho-intro">${esc(M().introRencontres)}</p>${corps}
            ${liste.length ? `<ul class="ortho-liste" id="ortho-rencontres">${liste.map(r => _rencontreHTML(r, range)).join('')}</ul>` : `<p class="ortho-vide">${esc(M().aucuneRencontre)}</p>`}</section>`;
    }

    function _formulaireRencontreHTML(range) {
        const f = _formulaire;
        const cours = DS().coursElevesDe(range);
        const menuCours = cours.length ? `<div class="groupe-form"><label for="ortho-rencontre-cours">${esc(M().champCoursRencontre)}</label>
                <select id="ortho-rencontre-cours" class="controle-form ortho-select-court"><option value="">${esc(M().aucunCoursEleve)}</option>
                ${cours.map(c => `<option value="${esc(c.id)}"${c.id === f.coursEleveId ? ' selected' : ''}>${esc(c.nom)}</option>`).join('')}</select></div>` : '';
        const cibles = DS().processusDe(range);
        const coches = new Set(f.besoinsIds || []);
        const besoins = cibles.length ? `<fieldset class="ortho-criteres" id="ortho-rencontre-besoins"><legend>${esc(M().champBesoinsRencontre)}</legend>
            ${cibles.map(c => `<label class="ortho-critere"><input type="checkbox" data-ortho-besoin="${esc(c.id)}"${coches.has(c.id) ? ' checked' : ''}> <span>${esc(c.etiquette)}</span></label>`).join('')}</fieldset>` : '';
        const banque = _banqueMontrable(range);
        return `<div class="ortho-formulaire ortho-formulaire-interne" id="ortho-form-rencontre"><h4 class="ortho-titre-partie" id="ortho-t-form">${esc(M().titreFormRencontre)}</h4>
            <div class="groupe-form"><label for="ortho-rencontre-date">${esc(M().champDate)}</label>
                <input type="date" id="ortho-rencontre-date" class="controle-form ortho-champ-date" value="${esc(f.date)}"></div>
            <div class="groupe-form"><label for="ortho-rencontre-nom">${esc(M().champNomRencontre)}</label>
                <input type="text" id="ortho-rencontre-nom" class="controle-form" autocomplete="off" maxlength="${DS().LONGUEUR_NOM_RENCONTRE}" value="${esc(f.nom)}"></div>
            ${menuCours}${besoins}
            <div class="groupe-form"><label for="ortho-rencontre-intervention">${esc(M().champInterventionRencontre)}</label>
                <input type="text" id="ortho-rencontre-intervention" class="controle-form" autocomplete="off" maxlength="${DS().LONGUEUR_NOM_INTERVENTION}" value="${esc(f.intervention)}"${banque.length ? ' list="ortho-rencontre-banque"' : ''}>
                ${banque.length ? `<datalist id="ortho-rencontre-banque">${banque.map(n => `<option value="${esc(n)}"></option>`).join('')}</datalist>` : ''}</div>
            <div class="ortho-gestes"><button type="button" class="btn btn-principal" data-action="VueOrthopedagogie.inscrireRencontre">${esc(M().boutonRencontre)}</button>
                <button type="button" class="btn" data-action="VueOrthopedagogie.fermerFormulaire">${esc(M().renoncer)}</button></div></div>`;
    }

    /* ---------- L'écran d'un dossier ---------- */

    /** Ce qu'on peut faire d'une trace : rien si elle est annulée (le mot le dit), « Annuler », puis le second geste. */
    function _gesteDeTraceHTML(id, annulee, annulable, retiree) {
        if (annulee) return `<span class="ortho-etiquette-annulee">${esc(M().annulee)}</span>`;
        if (retiree) return `<span class="ortho-etiquette-annulee">${esc(M().seanceRetiree)}</span>`;
        if (_annulation === id) {
            return `<span class="ortho-trace-gestes"><button type="button" class="btn btn-secondaire" id="ortho-confirmer-${esc(id)}" data-action="VueOrthopedagogie.confirmerAnnulation" data-param="${esc(id)}">${esc(M().confirmerAnnulation)}</button>
                <button type="button" class="btn" data-action="VueOrthopedagogie.garder">${esc(M().garder)}</button></span>`;
        }
        return annulable ? `<span class="ortho-trace-gestes"><button type="button" class="ortho-lien" data-action="VueOrthopedagogie.demanderAnnulation" data-param="${esc(id)}">${esc(M().annuler)}</button></span>` : '';
    }

    /**
     * Ce qu'une trace porte depuis « Observer » dans le service (17 déc. 2026, lot 4 de la 1.280), en plus de ce que le
     * formulaire du dossier écrit : ses critères « non respecté » (le formulaire ne coche que des critères respectés),
     * son origine en un mot quand c'est une conversation (S2 ; une observation, la règle d'avant, ne dit rien), et les
     * noms de ses tampons. Une trace d'avant n'a rien de tout cela : elle se rend comme avant.
     */
    function _contenuObserveHTML(i) {
        const IC = window.InscriptionsCibles;
        const criteres = (i.criteres || []).filter(Boolean);
        const respectes = criteres.filter(k => k.respecte === true).map(k => `<li>${esc(k.texte)}</li>`).join('')
            + criteres.filter(k => k.respecte === false).map(k => `<li class="ortho-trace-critere-non">${esc(M().critereNonRespecte(k.texte))}</li>`).join('');
        const origine = IC.lireOrigine(i) === IC.ORIGINES.CONVERSATION ? `<span class="ortho-trace-origine">${esc(M().origineConversation)}</span>` : '';
        const noms = IC.lireTampons(i).map(x => String(x.nom || x.id));
        const tampons = noms.length ? `<p class="ortho-trace-tampons">${esc(M().tamponsDeLaTrace(noms))}</p>` : '';
        return { respectes, origine, tampons };
    }

    /**
     * L'état d'une trace à l'écran. Annulée : barrée. D'une séance RETIRÉE (1.290, lot A ; `t.retiree` dans la liste d'un
     * processus, `o.retiree` dans la séance même, qui le dit déjà) : barrée avec elle, sans geste.
     */
    function _etatDeTrace(t, o) {
        const annulee = !!t.annulation;
        const retiree = !!(t.retiree || o.retiree);
        return { annulee, annulable: !!o.annulable && !retiree, classe: (annulee || retiree) ? ' ortho-trace-annulee' : '', attribut: retiree ? ' data-ortho-retiree="1"' : '' };
    }

    /** Une trace : sa date, son niveau ou « Remarque », ses critères respectés, sa remarque ; annulée, elle est barrée. */
    function _traceHTML(t, echelle, options) {
        const o = options || {};
        const i = t.inscription;
        const IC = window.InscriptionsCibles;
        const niveau = IC.lireNiveau(i.niveau);
        const etat = _etatDeTrace(t, o);
        const { respectes, origine, tampons } = _contenuObserveHTML(i);
        const ou = (o.avecProcessus && t.cible) ? `<span class="ortho-trace-processus">${esc(t.cible.etiquette)}</span>` : '';
        const quand = o.sansDate ? '' : `<span class="ortho-trace-date">${esc(dateEnMots(i.date))}</span>`;
        const seance = (o.avecSeance && t.seance) ? `<span class="ortho-trace-seance">${esc(M().seanceDu(dateEnMots(t.seance.date)))}</span>` : '';
        const geste = _gesteDeTraceHTML(i.id, etat.annulee, etat.annulable, !!t.retiree);
        return `<li class="ortho-trace${etat.classe}" data-observation="${esc(i.id)}"${etat.attribut}>
            <div class="ortho-trace-tete">${quand}${ou}
                <span class="ortho-niveau${niveau === null ? ' ortho-niveau-remarque' : ''}">${esc(niveau === null ? M().remarque : DS().nomDuNiveau(echelle, niveau))}</span>${origine}${seance}${geste}</div>
            ${tampons}${i.noteBreve ? `<p class="ortho-trace-texte">${esc(T(i.noteBreve))}</p>` : ''}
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
        if (!lu.processus.length) return `<p class="ortho-vide">${esc(M().aucunProcessus)}</p>`;
        return '<ul class="ortho-processus" id="ortho-processus">' + lu.processus.map(p => {
            const etat = p.niveau
                ? `<span class="ortho-niveau" data-ortho="dernier-niveau">${esc(p.niveau.nom || p.niveau.code)}</span> <span class="ortho-ligne-detail">${esc(M().le(dateEnMots(p.dernier.date)))}</span>`
                : `<span class="ortho-niveau ortho-niveau-aucun" data-ortho="dernier-niveau">${esc(M().aucunNiveau)}</span>`;
            const traces = p.traces.length
                ? _repliHTML('traces-' + p.cible.id, esc(M().traces(p.traces.length)),
                    `<ul class="ortho-liste-traces">${p.traces.map(t => _traceHTML(t, p.echelle, { avecSeance: true })).join('')}</ul>`, 'ortho-traces') : '';
            return `<li class="ortho-processus-ligne" data-processus="${esc(p.cible.id)}">
                <div class="ortho-processus-tete"><span class="ortho-ligne-nom">${esc(p.cible.etiquette)}</span>
                    <span class="ortho-processus-etat"><span class="ortho-libelle-discret">${esc(M().dernierNiveau)}</span> ${etat}</span></div>
                ${p.motif ? `<p class="ortho-erreur">${esc(p.motif)}</p>` : ''}${traces}
            </li>`;
        }).join('') + '</ul>';
    }

    /* ---------- Un épisode : ses interventions, ses séances, ses observations sans séance ---------- */

    function _listeTracesHTML(observations, service, lecture, retiree) {
        const echelleDe = (o) => DS().echelleDuProcessus(service, o.cible);
        return `<ul class="ortho-liste-traces">${observations.map(o => _traceHTML(o, echelleDe(o), { avecProcessus: true, sansDate: true, annulable: !lecture, retiree })).join('')}</ul>`;
    }

    /** Le menu qui rattache une séance DÉJÀ inscrite à une intervention de son épisode ; rien si l'épisode n'en a pas. */
    function _menuRattacherHTML(seance, interventions) {
        if (!interventions.length) return '';
        const id = 'ortho-rattacher-' + seance.id;
        const options = interventions.map(i => `<option value="${esc(i.id)}"${seance.interventionId === i.id ? ' selected' : ''}>${esc(i.fin ? M().optionTerminee(T(i.nom)) : T(i.nom))}</option>`).join('');
        return `<div class="ortho-rattacher"><label for="${esc(id)}">${esc(M().champIntervention)}</label>
            <select id="${esc(id)}" class="controle-form ortho-select-court" aria-label="${esc(M().interventionDeLaSeance(dateEnMots(seance.date)))}"
                data-on-change="VueOrthopedagogie.rattacherSeance" data-param="${esc(seance.id)}">
                <option value="">${esc(M().aucuneIntervention)}</option>${options}</select></div>`;
    }

    /** Les gestes d'une séance qui compte (1.290, lot A) : « Corriger » (fermé en mode anonymisé), « Retirer », puis le second geste. */
    function _gestesCorrectionSeanceHTML(seance) {
        const cle = 'seance-' + seance.id;
        if (_annulation === cle) {
            return `<span class="ortho-trace-gestes"><button type="button" class="btn btn-secondaire" id="ortho-confirmer-${esc(cle)}" data-action="VueOrthopedagogie.retirerSeance" data-param="${esc(seance.id)}">${esc(M().retirer)}</button>
                <button type="button" class="btn" data-action="VueOrthopedagogie.garder">${esc(M().garder)}</button></span>`;
        }
        return `<button type="button" class="btn" id="ortho-corriger-seance-${esc(seance.id)}" data-action="VueOrthopedagogie.ouvrirCorrectionSeance" data-param="${esc(seance.id)}"${_anonyme() ? ' disabled' : ''}>${esc(M().corriger)}</button>
            <button type="button" class="btn" id="ortho-retirer-seance-${esc(seance.id)}" data-action="VueOrthopedagogie.demanderAnnulation" data-param="${esc(cle)}">${esc(M().retirer)}</button>`;
    }

    /**
     * Une séance : sa date, sa description, ses observations. `o.lecture` : un épisode fermé, sans geste. Une séance
     * RETIRÉE (`x.retiree`, 1.290, lot A) se lit barrée, avec ses observations, et n'offre que « Reprendre la séance ».
     */
    function _seanceHTML(x, service, o) {
        const retiree = !!x.retiree;
        const obs = x.observations.length ? _listeTracesHTML(x.observations, service, o.lecture || retiree, retiree) : `<p class="ortho-vide">${esc(M().aucuneObservationSeance)}</p>`;
        const gestes = o.lecture ? ''
            : retiree ? `<div class="ortho-gestes"><button type="button" class="btn" id="ortho-reprendre-seance-${esc(x.seance.id)}" data-action="VueOrthopedagogie.reprendreSeance" data-param="${esc(x.seance.id)}">${esc(M().reprendreSeance)}</button></div>`
                : `${_menuRattacherHTML(x.seance, o.interventions)}
            <div class="ortho-gestes"><button type="button" class="btn" data-action="VueOrthopedagogie.ouvrirObservation" data-param="${esc(x.seance.id)}">${esc(M().observerDansSeance)}</button>
                ${_gestesCorrectionSeanceHTML(x.seance)}</div>`;
        return `<li class="ortho-journal-entree ortho-journal-seance${retiree ? ' ortho-seance-retiree' : ''}" data-seance="${esc(x.seance.id)}"><h5 class="ortho-journal-titre"><span class="ortho-seance-date">${esc(M().seanceDu(dateEnMots(x.seance.date)))}</span>${retiree ? ` <span class="ortho-etiquette-annulee">${esc(M().retiree)}</span>` : ''}</h5>
            <p class="ortho-seance-description">${esc(T(x.seance.description))}</p>${obs}${gestes}</li>`;
    }

    function _seancesHTML(seances, service, o) {
        return `<ol class="ortho-journal">${seances.map(x => _seanceHTML(x, service, o)).join('')}</ol>`;
    }

    /** Lot D : les processus (« besoins », au centre d'aide) auxquels une intervention répond, par leur nom d'aujourd'hui. */
    function _besoinsLiesHTML(service, intervention) {
        const lies = DS().besoinsDeLIntervention(service, intervention);
        if (!lies.length) return '';
        return `<p class="ortho-besoin ortho-besoins-lies"><span class="ortho-libelle-discret">${esc(M().besoinsLiesLibelle)}</span> ${lies.map(c => `<span class="ortho-niveau ortho-niveau-remarque" data-besoin="${esc(c.id)}">${esc(c.etiquette)}</span>`).join(' ')}</p>`;
    }

    /** Une intervention : son nom, ses dates, le besoin auquel elle répond, ses séances et leurs observations. */
    function _interventionHTML(x, service, o) {
        const i = x.intervention;
        const dates = i.fin ? M().interventionDuAu(dateEnMots(i.debut), dateEnMots(i.fin)) : M().interventionDepuis(dateEnMots(i.debut));
        const seances = x.seances.length ? _seancesHTML(x.seances, service, o) : `<p class="ortho-vide">${esc(M().aucuneSeanceIntervention)}</p>`;
        const geste = o.lecture ? '' : `<div class="ortho-gestes">${i.fin
            ? `<button type="button" class="btn" data-action="VueOrthopedagogie.reprendreIntervention" data-param="${esc(i.id)}">${esc(M().reprendre)}</button>`
            : `<button type="button" class="btn" data-action="VueOrthopedagogie.ouvrirTerminer" data-param="${esc(i.id)}">${esc(M().terminer)}</button>`}
            <button type="button" class="btn" id="ortho-corriger-besoin-${esc(i.id)}" data-action="VueOrthopedagogie.ouvrirCorrectionBesoin" data-param="${esc(i.id)}"${_anonyme() ? ' disabled' : ''}>${esc(M().corrigerBesoin)}</button></div>`;
        return `<li class="ortho-intervention${i.fin ? ' ortho-intervention-terminee' : ''}" data-intervention="${esc(i.id)}">
            <div class="ortho-intervention-tete"><h5 class="ortho-intervention-nom">${esc(T(i.nom))}</h5>
                <span class="ortho-ligne-detail">${esc(dates)}</span>${i.fin ? `<span class="ortho-niveau ortho-niveau-remarque">${esc(M().terminee)}</span>` : ''}</div>
            ${_besoinsLiesHTML(service, i)}${i.besoin ? `<p class="ortho-besoin"><span class="ortho-libelle-discret">${esc(M().besoinLibelle)}</span> ${esc(T(i.besoin))}</p>` : ''}
            ${seances}${geste}</li>`;
    }

    /** Le corps d'un épisode relu : par intervention, puis les séances sans intervention, puis les observations sans séance. */
    function _episodeCorpsHTML(e, service, lecture) {
        const o = { lecture, interventions: e.interventions.map(x => x.intervention) };
        const parties = [];
        if (e.interventions.length) {
            parties.push(`<div class="ortho-partie" data-ortho-partie="interventions"><h4 class="ortho-titre-partie">${esc(M().titreInterventions)}</h4>
                <ul class="ortho-interventions">${e.interventions.map(x => _interventionHTML(x, service, o)).join('')}</ul></div>`);
        }
        if (e.seancesSansIntervention.length) {
            parties.push(`<div class="ortho-partie" data-ortho-partie="seances"><h4 class="ortho-titre-partie">${esc(e.interventions.length ? M().titreSansIntervention : M().titreSeances)}</h4>
                ${_seancesHTML(e.seancesSansIntervention, service, o)}</div>`);
        }
        if (e.observationsSansSeance.length) {
            const echelleDe = (x) => DS().echelleDuProcessus(service, x.cible);
            parties.push(`<div class="ortho-partie" data-ortho-partie="observations"><h4 class="ortho-titre-partie">${esc(M().titreObsSansSeance)}</h4>
                <ul class="ortho-liste-traces">${e.observationsSansSeance.map(x => _traceHTML(x, echelleDe(x), { avecProcessus: true, annulable: !lecture })).join('')}</ul></div>`);
        }
        return parties.length ? parties.join('') : `<p class="ortho-vide">${esc(M().episodeVide)}</p>`;
    }

    /** Les gestes offerts sous l'épisode en cours, ou sans épisode en cours. Cachés tant qu'un formulaire est ouvert. */
    function _gestesEpisodeHTML(enCours, dernierFerme) {
        const seance = `<button type="button" class="btn${(enCours || _estCentreAide()) ? ' btn-principal' : ''}" id="ortho-btn-seance" data-action="VueOrthopedagogie.ouvrirSeance">${esc(M().inscrireSeance)}</button>`;
        const observation = `<button type="button" class="btn" id="ortho-btn-observation" data-action="VueOrthopedagogie.ouvrirObservation">${esc(M().inscrireObservation)}</button>`;
        // Lot 4 (10 déc. 2026) : relever les codes d'une copie (services adaptés seulement).
        const releve = `<button type="button" class="btn" id="ortho-btn-releve" data-action="VueOrthopedagogie.ouvrirReleve">${esc(M().releverCopie)}</button>`;
        // Centre d'aide (lot C) : l'épisode suit le trimestre, sans geste. Ni « Fermer », ni « Ouvrir », ni « Rouvrir » ; et
        // l'intervention s'ajoute même quand rien n'est encore inscrit ce trimestre (l'écriture ouvre son épisode).
        if (_estCentreAide()) {
            return `<div class="ortho-gestes" id="ortho-gestes-dossier">${seance}${observation}
                <button type="button" class="btn" id="ortho-btn-intervention" data-action="VueOrthopedagogie.ouvrirIntervention">${esc(M().ajouterIntervention)}</button></div>`;
        }
        if (enCours) {
            return `<div class="ortho-gestes" id="ortho-gestes-dossier">${seance}${observation}${releve}
                <button type="button" class="btn" id="ortho-btn-intervention" data-action="VueOrthopedagogie.ouvrirIntervention">${esc(M().ajouterIntervention)}</button>
                <button type="button" class="btn" id="ortho-btn-fermer-episode" data-action="VueOrthopedagogie.ouvrirFermer">${esc(M().fermerEpisode)}</button></div>`;
        }
        const rouvrir = dernierFerme ? `<button type="button" class="btn" id="ortho-btn-rouvrir" data-action="VueOrthopedagogie.rouvrirEpisode" data-param="${esc(dernierFerme.episode.id)}">${esc(M().rouvrirDernier(dateEnMots(dernierFerme.episode.fin)))}</button>` : '';
        return `<div class="ortho-gestes" id="ortho-gestes-dossier">
            <button type="button" class="btn btn-principal" id="ortho-btn-ouvrir-episode" data-action="VueOrthopedagogie.ouvrirNouvelEpisode">${esc(M().ouvrirEpisode)}</button>
            ${rouvrir}${seance}${observation}${releve}</div>`;
    }

    /**
     * Centre d'aide (lot C) : le cours de l'élève ce trimestre, choisi dans la courte liste du service ; rien pour les
     * services adaptés. `episode` : celui du trimestre, ou null si rien n'y est encore inscrit (choisir un cours l'ouvre).
     */
    function _coursEleveHTML(service, episode) {
        if (!_estCentreAide()) return '';
        const liste = DS().coursElevesDe(service);
        if (!liste.length) return `<p class="ortho-aide" id="ortho-cours-eleve-aide">${esc(M().sansListeCours)}</p>`;
        const choisi = episode ? String(episode.coursEleveId || '') : '';
        return `<div class="ortho-rattacher" id="ortho-cours-eleve-ligne"><label for="ortho-cours-eleve">${esc(M().champCoursEleve)}</label>
            <select id="ortho-cours-eleve" class="controle-form ortho-select-court" data-on-change="VueOrthopedagogie.poserCoursEleve">
                <option value="">${esc(M().aucunCoursEleve)}</option>
                ${liste.map(c => `<option value="${esc(c.id)}"${c.id === choisi ? ' selected' : ''}>${esc(c.nom)}</option>`).join('')}</select></div>`;
    }

    /** Le bloc du haut : l'épisode en cours (sa date de début, ses gestes, son contenu), ou le mot « aucun épisode en cours ». */
    function _blocEpisodeHTML(lu, service, formulaireHTML) {
        const enCours = lu.episodes.find(e => e.enCours) || null;
        const dernierFerme = lu.episodes.find(e => !e.enCours) || null;
        const gestes = formulaireHTML || _gestesEpisodeHTML(enCours, dernierFerme);
        if (!enCours) {
            return `<section class="ortho-bloc" id="ortho-episode-en-cours" data-ortho-episode="aucun" aria-labelledby="ortho-t-episode">
                <h3 id="ortho-t-episode" class="ortho-sous-titre" tabindex="-1">${esc(M().titreAucunEpisode)}</h3>
                <p class="ortho-intro">${esc(M().aucunEpisodeAide)}</p>${_coursEleveHTML(service, null)}${gestes}</section>`;
        }
        return `<section class="ortho-bloc" id="ortho-episode-en-cours" data-ortho-episode="${esc(enCours.episode.id)}" aria-labelledby="ortho-t-episode">
            <h3 id="ortho-t-episode" class="ortho-sous-titre" tabindex="-1">${esc(M().titreEpisodeEnCours)}</h3>
            <p class="ortho-ligne-detail" id="ortho-episode-depuis">${esc(M().episodeDepuis(dateEnMots(enCours.episode.debut)))}</p>
            ${_coursEleveHTML(service, enCours.episode)}${gestes}${_episodeCorpsHTML(enCours, service, false)}</section>`;
    }

    /**
     * Le titre d'un épisode passé : ses dates. Au centre d'aide, un épisode d'un autre trimestre qu'aucune écriture n'a
     * encore fermé se lit ici sans date de fin, et le cours de l'élève ce trimestre-là suit les dates.
     */
    function _titreEpisodePasse(service, episode) {
        const dates = episode.fin ? M().episodeFerme(dateEnMots(episode.debut), dateEnMots(episode.fin)) : M().episodePasseSansFin(dateEnMots(episode.debut));
        const cours = _estCentreAide() ? DS().nomDuCoursEleve(service, episode.coursEleveId) : '';
        return cours ? `${dates} · ${M().coursEleveLibelle} : ${cours}` : dates;
    }

    /** Les épisodes fermés : repliés, du plus récent au plus ancien, lisibles en entier, sans geste. */
    function _episodesFermesHTML(lu, service) {
        const fermes = lu.episodes.filter(e => !e.enCours);
        if (!fermes.length) return '';
        return `<section class="ortho-bloc" id="ortho-episodes-fermes" aria-labelledby="ortho-t-fermes"><h3 id="ortho-t-fermes" class="ortho-sous-titre">${esc(M().titreFermes)}</h3>
            ${fermes.map(e => _repliHTML('episode-' + e.episode.id, esc(_titreEpisodePasse(service, e.episode)),
                `<div class="ortho-episode-corps">${_boutonBilanIndividuelHTML(e.episode, false)}${_episodeCorpsHTML(e, service, true)}</div>`, 'ortho-episode-ferme')).join('')}</section>`;
    }

    /* ---------- Les formulaires du dossier ---------- */

    /** Un formulaire à une seule date (fermer l'épisode, en ouvrir un, terminer une intervention). */
    function _formulaireDateHTML(p) {
        return `<div class="ortho-formulaire ortho-formulaire-interne" id="${esc(p.id)}"><h4 class="ortho-titre-partie" id="ortho-t-form">${esc(p.titre)}</h4>
            ${p.aide ? `<p class="ortho-aide">${esc(p.aide)}</p>` : ''}
            <div class="groupe-form"><label for="ortho-date-unique">${esc(p.champ)}</label>
                <input type="date" id="ortho-date-unique" class="controle-form ortho-champ-date" value="${esc(_formulaire.date)}"></div>
            <div class="ortho-gestes"><button type="button" class="btn btn-principal" data-action="${esc(p.action)}">${esc(p.bouton)}</button>
                <button type="button" class="btn" data-action="VueOrthopedagogie.fermerFormulaire">${esc(M().renoncer)}</button></div></div>`;
    }

    /**
     * La banque telle qu'elle peut se PROPOSER : en mode anonymisé, un nom que le masque changerait n'est pas offert (le
     * choisir écrirait dans le champ le vrai nom, ou le nom masqué dans le dossier).
     */
    function _banqueMontrable(service) {
        const banque = DS().banqueInterventions(service);
        return _anonyme() ? banque.filter(nom => T(nom) === nom) : banque;
    }

    /** Lot D : les processus du service (les « besoins », au centre d'aide) auxquels une intervention répond, à cocher. */
    function _champBesoinsLiesHTML(service, besoinsIds) {
        const cibles = DS().processusDe(service);
        const coches = new Set(besoinsIds || []);
        return cibles.length ? `<fieldset class="ortho-criteres" id="ortho-intervention-besoins"><legend>${esc(M().champBesoinsLies)}</legend>
            ${cibles.map(c => `<label class="ortho-critere"><input type="checkbox" data-ortho-besoin="${esc(c.id)}"${coches.has(c.id) ? ' checked' : ''}> <span>${esc(c.etiquette)}</span></label>`).join('')}</fieldset>`
            : (_estCentreAide() ? `<p class="ortho-aide" id="ortho-intervention-sans-besoins">${esc(M().aucunProcessus)}</p>` : '');
    }

    /** « Corriger le besoin » d'une intervention (1.290, lot A ; #1343, pt 7) : ses processus rattachés et son texte, rien d'autre. */
    function _formulaireBesoinHTML(service) {
        const f = _formulaire;
        return `<div class="ortho-formulaire ortho-formulaire-interne" id="ortho-form-besoin"><h4 class="ortho-titre-partie" id="ortho-t-form">${esc(M().titreCorrigerBesoin(f.nom))}</h4>
            ${_champBesoinsLiesHTML(service, f.besoinsIds)}
            <div class="groupe-form"><label for="ortho-intervention-besoin">${esc(M().champBesoin)}</label>
                <textarea id="ortho-intervention-besoin" class="controle-form" rows="3" maxlength="${DS().LONGUEUR_BESOIN}">${esc(f.besoin)}</textarea></div>
            <div class="ortho-gestes"><button type="button" class="btn btn-principal" data-action="VueOrthopedagogie.corrigerBesoin">${esc(M().boutonCorrection)}</button>
                <button type="button" class="btn" data-action="VueOrthopedagogie.fermerFormulaire">${esc(M().renoncer)}</button></div></div>`;
    }

    function _formulaireInterventionHTML(service) {
        const f = _formulaire;
        const banque = _banqueMontrable(service);
        const suggestions = banque.length ? `<div class="ortho-banque" id="ortho-banque"><span class="ortho-libelle-discret">${esc(M().banque)}</span>
            ${banque.map((nom) => `<button type="button" class="btn ortho-suggestion" data-action="VueOrthopedagogie.choisirSuggestion" data-param="b${DS().banqueInterventions(service).indexOf(nom)}">${esc(nom)}</button>`).join('')}</div>` : '';
        const lies = _champBesoinsLiesHTML(service, f.besoinsIds);
        return `<div class="ortho-formulaire ortho-formulaire-interne" id="ortho-form-intervention"><h4 class="ortho-titre-partie" id="ortho-t-form">${esc(M().titreIntervention)}</h4>
            <div class="groupe-form"><label for="ortho-intervention-nom">${esc(M().champNomIntervention)}</label>
                <input type="text" id="ortho-intervention-nom" class="controle-form" maxlength="${DS().LONGUEUR_NOM_INTERVENTION}" value="${esc(f.nom)}"></div>
            ${suggestions}
            ${lies}
            <div class="groupe-form"><label for="ortho-intervention-besoin">${esc(M().champBesoin)}</label>
                <textarea id="ortho-intervention-besoin" class="controle-form" rows="3" maxlength="${DS().LONGUEUR_BESOIN}">${esc(f.besoin)}</textarea></div>
            <div class="ortho-dates"><div class="groupe-form"><label for="ortho-intervention-debut">${esc(M().champDebut)}</label>
                    <input type="date" id="ortho-intervention-debut" class="controle-form ortho-champ-date" value="${esc(f.debut)}"></div>
                <div class="groupe-form"><label for="ortho-intervention-fin">${esc(M().champFinFacultative)}</label>
                    <input type="date" id="ortho-intervention-fin" class="controle-form ortho-champ-date" value="${esc(f.fin)}"></div></div>
            <div class="ortho-gestes"><button type="button" class="btn btn-principal" data-action="VueOrthopedagogie.ajouterIntervention">${esc(M().boutonIntervention)}</button>
                <button type="button" class="btn" data-action="VueOrthopedagogie.fermerFormulaire">${esc(M().renoncer)}</button></div></div>`;
    }

    /** Le formulaire ouvert dans le dossier, ou '' : il prend la place des gestes de l'épisode. */
    function _formulaireDuDossierHTML(service, lu) {
        const f = _formulaire;
        if (!f) return '';
        if (f.type === 'seance') return _formulaireSeanceHTML(lu);
        if (f.type === 'observation') return _formulaireObservationHTML(service, lu);
        if (f.type === 'intervention') return _formulaireInterventionHTML(service);
        if (f.type === 'besoin') return _formulaireBesoinHTML(service);
        if (f.type === 'releve') return _formulaireReleveHTML(service, lu);
        if (f.type === 'fermer') return _formulaireDateHTML({ id: 'ortho-form-fermer', titre: M().titreFermer, aide: M().aideFermer, champ: M().champFin, action: 'VueOrthopedagogie.fermerEpisode', bouton: M().fermerEpisode });
        if (f.type === 'ouvrirEpisode') return _formulaireDateHTML({ id: 'ortho-form-ouvrir-episode', titre: M().titreOuvrirEpisode, champ: M().champDebut, action: 'VueOrthopedagogie.ouvrirEpisode', bouton: M().boutonOuvrirEpisode });
        if (f.type === 'terminer') return _formulaireDateHTML({ id: 'ortho-form-terminer', titre: M().titreTerminer(T(f.nom)), aide: M().aideTerminer, champ: M().champFin, action: 'VueOrthopedagogie.terminerIntervention', bouton: M().boutonTerminer });
        return '';
    }

    /** Le formulaire d'une séance : neuve, ou À CORRIGER (`f.seanceId`, 1.290, lot A : le même, prérempli). */
    function _formulaireSeanceHTML(lu) {
        const f = _formulaire;
        const corrige = !!f.seanceId;
        const enCours = lu.episodes.find(e => (corrige ? (e.episode.seances || []).some(x => x && x.id === f.seanceId) : e.enCours)) || null;
        const interventions = enCours ? enCours.interventions.map(x => x.intervention) : [];
        const menu = interventions.length ? `<div class="groupe-form"><label for="ortho-seance-intervention">${esc(M().champIntervention)}</label>
            <select id="ortho-seance-intervention" class="controle-form"><option value="">${esc(M().aucuneIntervention)}</option>
                ${interventions.map(i => `<option value="${esc(i.id)}"${f.interventionId === i.id ? ' selected' : ''}>${esc(i.fin ? M().optionTerminee(T(i.nom)) : T(i.nom))}</option>`).join('')}</select></div>` : '';
        return `<div class="ortho-formulaire ortho-formulaire-interne" id="ortho-form-seance"><h4 id="ortho-t-form" class="ortho-titre-partie">${esc(corrige ? M().titreCorrigerSeance : M().titreSeance)}</h4>
            ${(enCours || _estCentreAide()) ? '' : `<p class="ortho-avis" id="ortho-seance-avis">${esc(M().seanceOuvrira)}</p>`}
            <div class="groupe-form"><label for="ortho-seance-date">${esc(M().champDate)}</label>
                <input type="date" id="ortho-seance-date" class="controle-form ortho-champ-date" value="${esc(f.date)}"${(corrige && f.rattachees) ? ' aria-describedby="ortho-seance-date-aide"' : ''}>
                ${(corrige && f.rattachees) ? `<p class="ortho-aide" id="ortho-seance-date-aide">${esc(M().aideDateSuivie)}</p>` : ''}</div>
            ${menu}
            <div class="groupe-form"><label for="ortho-seance-description">${esc(M().champDescription)}</label>
                <textarea id="ortho-seance-description" class="controle-form" rows="4" maxlength="${DS().LONGUEUR_DESCRIPTION}" aria-describedby="ortho-seance-aide">${esc(f.description)}</textarea>
                <p class="ortho-aide" id="ortho-seance-aide">${esc(M().aideDescription)}</p></div>
            <div class="ortho-gestes"><button type="button" class="btn btn-principal" data-action="${corrige ? 'VueOrthopedagogie.corrigerSeance' : 'VueOrthopedagogie.inscrireSeance'}">${esc(corrige ? M().boutonCorrection : M().boutonSeance)}</button>
                <button type="button" class="btn" data-action="VueOrthopedagogie.fermerFormulaire">${esc(corrige ? M().renoncer : M().fermer)}</button></div></div>`;
    }

    function _formulaireObservationHTML(service, lu) {
        const f = _formulaire;
        const seance = f.seanceId ? (DS().seancesDuDossier(lu.dossier).find(x => x.seance.id === f.seanceId) || {}).seance : null;
        const cibles = lu.processus.map(p => p.cible);
        const cible = cibles.find(c => c.id === f.cibleId) || null;
        const echelle = DS().echelleDuProcessus(service, cible);
        const options = cibles.map(c => `<option value="${esc(c.id)}"${c.id === f.cibleId ? ' selected' : ''}>${esc(c.etiquette)}</option>`).join('');
        const niveaux = ((echelle && echelle.niveaux) || []).map(n => `<option value="${esc(n.code)}"${String(n.code) === String(f.niveau) ? ' selected' : ''}>${esc(n.nom)}</option>`).join('');
        const criteres = (cible && cible.criteres.length) ? `<fieldset class="ortho-criteres"><legend>${esc(M().champCriteres)}</legend>
            ${cible.criteres.map(k => `<label class="ortho-critere"><input type="checkbox" data-ortho-critere="${esc(k.id)}"${f.reponses[k.id] ? ' checked' : ''}> <span>${esc(k.texte)}</span></label>`).join('')}</fieldset>` : '';
        const date = seance ? `<p class="ortho-aide" id="ortho-observation-ou">${esc(M().dansLaSeance(dateEnMots(seance.date)))}</p>`
            : `<p class="ortho-aide" id="ortho-observation-ou">${esc(M().sansSeance)}</p>
               <div class="groupe-form"><label for="ortho-observation-date">${esc(M().champDate)}</label>
                <input type="date" id="ortho-observation-date" class="controle-form ortho-champ-date" value="${esc(f.date)}"></div>`;
        if (!cibles.length) {
            return `<div class="ortho-formulaire ortho-formulaire-interne" id="ortho-form-observation"><h4 class="ortho-titre-partie">${esc(M().titreObservation)}</h4>
                <p class="ortho-vide">${esc(M().aucunProcessus)}</p>
                <div class="ortho-gestes"><button type="button" class="btn btn-principal" data-action="VueOrthopedagogie.aller" data-param="processus">${esc(M().ongletReglages)}</button>
                    <button type="button" class="btn" data-action="VueOrthopedagogie.fermerFormulaire">${esc(M().fermer)}</button></div></div>`;
        }
        return `<div class="ortho-formulaire ortho-formulaire-interne" id="ortho-form-observation"><h4 id="ortho-t-form" class="ortho-titre-partie">${esc(M().titreObservation)}</h4>
            ${date}
            <div class="groupe-form"><label for="ortho-observation-processus">${esc(M().champProcessus)}</label>
                <select id="ortho-observation-processus" class="controle-form" data-on-change="VueOrthopedagogie.choisirProcessus">
                    <option value="">${esc(M().choisirProcessus)}</option>${options}</select></div>
            <div class="groupe-form"><label for="ortho-observation-niveau">${esc(M().champNiveau)}</label>
                <select id="ortho-observation-niveau" class="controle-form"><option value="">${esc(M().choisirNiveau)}</option>${niveaux}
                    <option value="${SANS_NIVEAU}"${f.niveau === SANS_NIVEAU ? ' selected' : ''}>${esc(M().sansNiveau)}</option></select></div>
            ${criteres}
            <div class="groupe-form"><label for="ortho-observation-remarque">${esc(M().champRemarque)}</label>
                <textarea id="ortho-observation-remarque" class="controle-form" rows="3" maxlength="${window.InscriptionsCibles.LONGUEUR_NOTE_BREVE}">${esc(f.noteBreve)}</textarea></div>
            <div class="ortho-gestes"><button type="button" class="btn btn-principal" data-action="VueOrthopedagogie.inscrireObservation">${esc(M().boutonObservation)}</button>
                <button type="button" class="btn" data-action="VueOrthopedagogie.fermerFormulaire">${esc(M().fermer)}</button></div></div>`;
    }

    /** Le DA dans la tête du dossier : tu en anonymisation ; « DA provisoire », sans le numéro, pour un DA fabriqué par l'application. */
    function _daHTML(dossier) {
        if (!dossier.da || _anonyme()) return '';
        return (DS().daProvisoire(dossier.da) ? esc(M().daProvisoire) : esc(M().daLibelle) + ' ' + esc(dossier.da)) + ' · ';
    }

    function _ecranDossierHTML(service, range) {
        const lu = DS().relireDossier(range, _dossierId, _trimestreCale());
        if (!lu) return `<p class="ortho-erreur">${esc(DS().MOTIFS.DOSSIER_INTROUVABLE)}</p>`;
        const d = lu.dossier;
        const rang = range.dossiers.findIndex(x => x.id === d.id) + 1;
        return `<p><button type="button" class="ortho-lien" data-action="VueOrthopedagogie.aller" data-param="dossiers">‹ ${esc(M().retour)}</button></p>
            <section class="ortho-bloc ortho-dossier-tete" aria-labelledby="ortho-t-dossier">
                <h3 id="ortho-t-dossier" class="ortho-nom-dossier" tabindex="-1">${esc(nomDuDossier(d, rang))}</h3>
                <p class="ortho-ligne-detail" id="ortho-dossier-detail">${_daHTML(d)}${esc(M().dossierOuvertLe(dateEnMots(d.dateOuverture)))}</p>
                ${_bilanIndividuelHTML(lu)}
            </section>
            ${_blocEpisodeHTML(lu, range, _formulaireDuDossierHTML(range, lu))}
            <section class="ortho-bloc" aria-labelledby="ortho-t-processus"><h3 id="ortho-t-processus" class="ortho-sous-titre">${esc(M().titreProcessus)}</h3>${_processusHTML(lu)}</section>
            ${_estCentreAide() ? '' : _relevesHTML(range, d.id)}
            ${_episodesFermesHTML(lu, range)}
            ${_detruireHTML(range, d.id)}`;
    }

    /** Détruire un dossier (23 déc. 2026) : offert seulement quand aucun épisode n'est en cours, et hors d'un formulaire. */
    // 25 déc. 2026 (décision de Grégoire, 14 h 58) : le geste reste offert quand le trimestre actif est clos. Un dossier
    // d'aide n'est pas une donnée du trimestre ; `ouvert-au-trimestre-clos` sort son bouton de la garde du mode archive
    // (index.html). Banc au toucher : tests/integration/detruire-dossier-trimestre-clos-2026-12-25.spec.js.
    function _detruireHTML(range, dossierId) {
        if (_formulaire || DS().motifsRefusDestruction(range, dossierId, _calage()).length) return '';
        return `<section class="ortho-bloc" id="ortho-detruire-dossier" aria-labelledby="ortho-t-detruire"><h3 id="ortho-t-detruire" class="ortho-sous-titre">${esc(M().titreDetruire)}</h3>
            <p class="ortho-intro">${esc(M().aideDetruire)}</p>
            <div class="ortho-gestes ouvert-au-trimestre-clos"><button type="button" class="btn btn-supprimer" id="ortho-btn-detruire-dossier" data-action="VueOrthopedagogie.detruireDossier">${esc(M().boutonDetruire)}</button></div></section>`;
    }

    /* ---------- Lot F (14 déc. 2026) : le bilan individuel, à copier-coller ---------- */

    /** Le bouton du bilan d'un épisode. `enCours` : celui de la tête du dossier ; sinon, celui d'un épisode passé. */
    function _boutonBilanIndividuelHTML(episode, enCours) {
        const B = window.BilanIndividuel;
        if (!B) return '';
        const ca = _estCentreAide();
        const mot = enCours ? (ca ? B.MOTS.copierTrimestre : B.MOTS.copierEnCours) : (ca ? B.MOTS.copierTrimestrePasse : B.MOTS.copierEpisode);
        const id = 'ortho-btn-bilan-' + episode.id;
        const secours = (_bilanIndividuelEchec && _bilanIndividuelEchec.episodeId === episode.id) ? `<div class="groupe-form"><label for="ortho-bilan-individuel-texte">${esc(B.MOTS.texteACopier)}</label>
                <textarea id="ortho-bilan-individuel-texte" class="controle-form" rows="12" readonly>${esc(_bilanIndividuelEchec.texte)}</textarea></div>` : '';
        return `<div class="ortho-gestes"><button type="button" class="btn" id="${esc(id)}" data-action="VueOrthopedagogie.copierBilanIndividuel" data-param="${esc(episode.id)}">${esc(mot)}</button></div>${secours}`;
    }

    /** Dans la tête du dossier : le bilan de l'épisode en cours (au centre d'aide : du trimestre) ; rien s'il n'y en a pas. */
    function _bilanIndividuelHTML(lu) {
        const enCours = lu.episodes.find(e => e.enCours);
        return enCours ? _boutonBilanIndividuelHTML(enCours.episode, true) : '';
    }

    /* ---------- Lot 4 (10 déc. 2026) : les codes d'une copie, le relevé, le diagnostic erreurs-mots ---------- */

    /** Le rapport au total d'un diagnostic, en mots : « 1 erreur aux N mots », ou « Aucune erreur sur N mots ». */
    function _rapportEnMots(d) {
        return d.motsParErreur === null ? M().aucuneErreur(d.mots) : M().unErreurAux(d.motsParErreur);
    }

    /** Le geste d'un relevé : « Annuler », puis le second geste ; annulé, le mot le dit. */
    function _gesteDeReleveHTML(id, annule) {
        if (annule) return `<span class="ortho-etiquette-annulee">${esc(M().annulee)}</span>`;
        if (_annulation === id) {
            return `<span class="ortho-trace-gestes"><button type="button" class="btn btn-secondaire" id="ortho-confirmer-${esc(id)}" data-action="VueOrthopedagogie.confirmerAnnulationReleve" data-param="${esc(id)}">${esc(M().confirmerAnnulation)}</button>
                <button type="button" class="btn" data-action="VueOrthopedagogie.garder">${esc(M().garder)}</button></span>`;
        }
        return `<span class="ortho-trace-gestes"><button type="button" class="ortho-lien" data-action="VueOrthopedagogie.demanderAnnulation" data-param="${esc(id)}">${esc(M().annuler)}</button></span>`;
    }

    /**
     * Le détail d'un diagnostic, en UN tableau (les colonnes s'alignent) : par code (chaque code de la grille du moment,
     * 0 compris), puis, s'il y en a, par famille nommée. Le titre du repli dit déjà « Par code » : la légende du tableau
     * est pour le lecteur d'écran. Les processus observés (20 déc. 2026) suivent, comptés SANS rapport aux mots ; rien
     * ne paraît quand la grille n'en a aucun.
     */
    function _detailDiagnosticHTML(d) {
        const ligne = (attr, tete, nom, nombre, rapport) => `<tr ${attr}><th scope="row">${tete}</th><td>${nom}</td><td>${esc(M().foisCode(nombre))}</td><td>${rapport === null ? '' : esc(M().unErreurAux(rapport))}</td></tr>`;
        const codes = d.parCode.map(c => ligne(`data-code-compte="${esc(c.codeId)}"`, `<span class="ortho-code-pastille">${esc(c.code)}</span>`, esc(c.nom), c.nombre, c.motsParErreur)).join('');
        const familles = d.parFamille.map(f => ligne('data-famille-compte', '', esc(f.famille), f.nombre, f.motsParErreur)).join('');
        const processus = (d.processus || []).map(c => `<tr data-processus-compte="${esc(c.codeId)}"><th scope="row"><span class="ortho-code-pastille">${esc(c.code)}</span></th><td>${esc(c.nom)}</td><td>${esc(M().foisCode(c.nombre))}</td><td></td></tr>`).join('');
        return `<table class="ortho-table-codes"><caption class="u-lecteur-ecran">${esc(M().parCode)}</caption><tbody>${codes}</tbody>
            ${familles ? `<tbody class="ortho-table-familles"><tr><th scope="rowgroup" colspan="4" class="ortho-libelle-discret">${esc(M().parFamille)}</th></tr>${familles}</tbody>` : ''}
            ${processus ? `<tbody class="ortho-table-familles ortho-table-processus"><tr><th scope="rowgroup" colspan="4" class="ortho-libelle-discret">${esc(M().processusObserves)}</th></tr>${processus}</tbody>` : ''}</table>`;
    }

    /** « Copies relevées » : les relevés du dossier, du plus récent au plus ancien ; le rapport au total à côté du seuil. */
    function _relevesHTML(range, dossierId) {
        const lus = DS().relevesDuDossier(range, dossierId);
        const corps = lus.length ? `<ol class="ortho-journal" id="ortho-liste-releves">${lus.map(x => {
            const r = x.releve, d = x.diagnostic;
            // Le relevé d'une séance retirée (1.290, lot A) : barré avec elle, sans geste ; il revient avec elle.
            const geste = (x.retire && !x.annule) ? `<span class="ortho-etiquette-annulee">${esc(M().seanceRetiree)}</span>` : _gesteDeReleveHTML(r.id, x.annule);
            return `<li class="ortho-journal-entree ortho-releve${(x.annule || x.retire) ? ' ortho-trace-annulee' : ''}" data-releve="${esc(r.id)}"${x.retire ? ' data-ortho-retiree="1"' : ''}>
                <div class="ortho-trace-tete"><span class="ortho-trace-date">${esc(dateEnMots(r.date))}</span>
                    <span class="ortho-ligne-detail">${esc(M().motsEtErreurs(d.mots, d.erreurs))}</span>${geste}</div>
                <p class="ortho-rapport"><span class="ortho-libelle-discret">${esc(M().diagnosticLibelle)}</span>
                    <strong class="ortho-rapport-total">${esc(_rapportEnMots(d))}</strong>
                    <span class="ortho-rapport-seuil">${esc(M().seuil(d.seuil))}</span></p>
                ${r.remarque ? `<p class="ortho-trace-texte">${esc(T(r.remarque))}</p>` : ''}
                ${_repliHTML('releve-' + r.id, esc(M().parCode), _detailDiagnosticHTML(d), 'ortho-releve-detail')}</li>`;
        }).join('')}</ol>` : `<p class="ortho-vide">${esc(M().aucunReleve)}</p>`;
        return `<section class="ortho-bloc" id="ortho-releves" aria-labelledby="ortho-t-releves"><h3 id="ortho-t-releves" class="ortho-sous-titre">${esc(M().titreReleves)}</h3>${corps}</section>`;
    }

    /** Le formulaire du relevé : la séance (facultative) ou la date, le nombre de mots, le compte de chaque code, une remarque. */
    function _formulaireReleveHTML(range, lu) {
        const f = _formulaire;
        const codes = DS().codesDuService(range);
        if (!codes.length) {
            return `<div class="ortho-formulaire ortho-formulaire-interne" id="ortho-form-releve"><h4 class="ortho-titre-partie" id="ortho-t-form">${esc(M().titreReleve)}</h4>
                <p class="ortho-vide">${esc(M().sansCodesReleve)}</p>
                <div class="ortho-gestes"><button type="button" class="btn btn-principal" data-action="VueOrthopedagogie.aller" data-param="codes">${esc(M().allerCodes)}</button>
                    <button type="button" class="btn" data-action="VueOrthopedagogie.fermerFormulaire">${esc(M().fermer)}</button></div></div>`;
        }
        const seances = DS().seancesActives(lu.dossier).map(x => x.seance).sort((a, b) => String(b.date).localeCompare(String(a.date)));
        const menu = seances.length ? `<div class="groupe-form"><label for="ortho-releve-seance">${esc(M().champSeanceReleve)}</label>
            <select id="ortho-releve-seance" class="controle-form"><option value="">${esc(M().aucuneSeanceReleve)}</option>
                ${seances.map(x => `<option value="${esc(x.id)}"${f.seanceId === x.id ? ' selected' : ''}>${esc(M().seanceDu(dateEnMots(x.date)))}</option>`).join('')}</select></div>` : '';
        const compte = (c) => `<label class="ortho-compte"><span class="ortho-code-pastille">${esc(c.code)}</span> <span class="ortho-compte-nom">${esc(c.nom)}</span>
                <input type="number" class="controle-form ortho-champ-compte" min="0" max="${DS().COMPTE_MAX}" step="1" inputmode="numeric" data-ortho-compte="${esc(c.id)}" value="${esc(f.comptes[c.id] == null ? '' : f.comptes[c.id])}" placeholder="0"></label>`;
        // Deux types (20 déc. 2026) : deux groupes titrés quand la grille porte des erreurs ET des processus ; sinon, la liste d'avant, sans titre.
        const erreurs = codes.filter(c => DS().typeDuCode(c) === DS().TYPE_ERREUR);
        const processus = codes.filter(c => DS().typeDuCode(c) === DS().TYPE_PROCESSUS);
        const groupe = (cle, titre, liste) => `<div class="ortho-comptes-groupe" role="group" aria-labelledby="ortho-t-comptes-${cle}" data-ortho-groupe="${cle}">
                <p class="ortho-libelle-discret" id="ortho-t-comptes-${cle}">${esc(titre)}</p><div class="ortho-comptes-grille">${liste.map(compte).join('')}</div></div>`;
        const deuxTypes = erreurs.length > 0 && processus.length > 0;
        const comptes = deuxTypes ? groupe('erreur', M().erreursDeLangue, erreurs) + groupe('processus', M().processusObserves, processus) : codes.map(compte).join('');
        return `<div class="ortho-formulaire ortho-formulaire-interne" id="ortho-form-releve"><h4 class="ortho-titre-partie" id="ortho-t-form">${esc(M().titreReleve)}</h4>
            ${menu}
            <div class="groupe-form"><label for="ortho-releve-date">${esc(M().champDate)}</label>
                <input type="date" id="ortho-releve-date" class="controle-form ortho-champ-date" value="${esc(f.date)}"></div>
            <div class="groupe-form"><label for="ortho-releve-mots">${esc(M().champMots)}</label>
                <input type="number" id="ortho-releve-mots" class="controle-form ortho-champ-compte" min="1" max="${DS().MOTS_MAX}" step="1" inputmode="numeric" value="${esc(f.mots)}"></div>
            <fieldset class="ortho-comptes${deuxTypes ? ' ortho-comptes-deux' : ''}"><legend>${esc(M().champComptes)}</legend>${comptes}</fieldset>
            <div class="groupe-form"><label for="ortho-releve-remarque">${esc(M().champRemarqueReleve)}</label>
                <textarea id="ortho-releve-remarque" class="controle-form" rows="2" maxlength="${DS().LONGUEUR_REMARQUE_RELEVE}">${esc(f.remarque)}</textarea></div>
            <div class="ortho-gestes"><button type="button" class="btn btn-principal" data-action="VueOrthopedagogie.enregistrerReleve">${esc(M().boutonReleve)}</button>
                <button type="button" class="btn" data-action="VueOrthopedagogie.fermerFormulaire">${esc(M().fermer)}</button></div></div>`;
    }

    /** Les lignes de la grille et le seuil : le brouillon s'il y en a un, sinon ce qui est rangé. */
    function _lignesCodes(range) {
        if (_codesBrouillon) return _codesBrouillon;
        return { lignes: DS().codesDuService(range).map(c => ({ id: c.id, code: c.code, nom: c.nom, famille: c.famille || '', type: DS().typeDuCode(c) })), seuil: String(DS().seuilDuService(range)) };
    }

    /** « Codes » : la grille de codes du service (un code, un nom, un type, une famille facultative) et le seuil du diagnostic. */
    function _ecranCodesHTML(range) {
        const b = _lignesCodes(range);
        const lignes = b.lignes.map((c, i) => `<li class="ortho-niveau-ligne ortho-code-ligne"><span class="ortho-libelle-discret">${esc(M().codeRang(i + 1))}</span>
            <label class="ortho-niveau-champ ortho-niveau-code"><span>${esc(M().champCodeCopie)}</span><input type="text" class="controle-form" data-ortho-code-copie="${i}" data-ortho-id="${esc(c.id || '')}" maxlength="${DS().LONGUEUR_CODE_COPIE}" autocapitalize="characters" spellcheck="false" value="${esc(c.code)}"></label>
            <label class="ortho-niveau-champ ortho-niveau-nom"><span>${esc(M().champNomCode)}</span><input type="text" class="controle-form" data-ortho-nom-code="${i}" maxlength="${DS().LONGUEUR_NOM_CODE}" value="${esc(c.nom)}"></label>
            <label class="ortho-niveau-champ ortho-code-type"><span>${esc(M().champType)}</span><select class="controle-form" data-ortho-type="${i}">
                <option value="${DS().TYPE_ERREUR}"${c.type === DS().TYPE_PROCESSUS ? '' : ' selected'}>${esc(M().typeErreur)}</option>
                <option value="${DS().TYPE_PROCESSUS}"${c.type === DS().TYPE_PROCESSUS ? ' selected' : ''}>${esc(M().typeProcessus)}</option></select></label>
            <label class="ortho-niveau-champ ortho-code-famille"><span>${esc(M().champFamille)}</span><input type="text" class="controle-form" data-ortho-famille="${i}" maxlength="${DS().LONGUEUR_FAMILLE}" value="${esc(c.famille)}"></label>
            <button type="button" class="btn" data-action="VueOrthopedagogie.retirerCode" data-param="c${i}">${esc(M().retirer)}</button></li>`).join('');
        return `<section class="ortho-bloc" aria-labelledby="ortho-t-codes"><h3 id="ortho-t-codes" class="ortho-sous-titre" tabindex="-1">${esc(M().titreCodes)}</h3>
                <p class="ortho-intro">${esc(M().introCodes)}</p>
                ${b.lignes.length ? `<ol class="ortho-echelle" id="ortho-codes">${lignes}</ol>` : `<p class="ortho-vide">${esc(M().aucunCode)}</p>`}
                <div class="ortho-gestes"><button type="button" class="btn" id="ortho-btn-ajouter-code" data-action="VueOrthopedagogie.ajouterCode">${esc(M().ajouterCode)}</button></div>
                <div class="groupe-form ortho-seuil"><label for="ortho-seuil">${esc(M().champSeuil)}</label>
                    <span class="ortho-seuil-ligne"><span>${esc(M().seuilAvant)}</span>
                    <input type="number" id="ortho-seuil" class="controle-form ortho-champ-compte" min="1" max="${DS().SEUIL_MAX}" step="1" inputmode="numeric" value="${esc(b.seuil)}" aria-describedby="ortho-aide-seuil">
                    <span>${esc(M().seuilApres)}</span></span>
                    <p class="ortho-aide" id="ortho-aide-seuil">${esc(M().aideSeuil)}</p></div>
                <div class="ortho-gestes"><button type="button" class="btn btn-principal" data-action="VueOrthopedagogie.enregistrerCodes">${esc(M().boutonCodes)}</button></div></section>`;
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
            <span class="ortho-ligne-detail">${esc(M().compteCriteres(c.criteres.length))}</span>
            <button type="button" class="btn" data-action="VueOrthopedagogie.ouvrirProcessus" data-param="${esc(c.id)}">${esc(M().modifier)}</button>
            ${_annulation === 'processus-' + c.id
                ? `<span class="ortho-trace-gestes"><button type="button" class="btn btn-secondaire" id="ortho-confirmer-processus-${esc(c.id)}" data-action="VueOrthopedagogie.retirerProcessus" data-param="${esc(c.id)}">${esc(M().retirer)}</button>
                    <button type="button" class="btn" data-action="VueOrthopedagogie.garder">${esc(M().garder)}</button></span>`
                : `<button type="button" class="btn" id="ortho-retirer-processus-${esc(c.id)}" data-action="VueOrthopedagogie.demanderAnnulation" data-param="processus-${esc(c.id)}">${esc(M().retirer)}</button>`}</li>`).join('');
        const formulaire = f ? `<div class="ortho-formulaire" id="ortho-form-processus">
            <div class="groupe-form"><label for="ortho-processus-nom">${esc(M().champNomProcessus)}</label>
                <input type="text" id="ortho-processus-nom" class="controle-form" maxlength="${DS().LONGUEUR_ETIQUETTE}" value="${esc(f.etiquette)}"></div>
            <div class="groupe-form"><label for="ortho-processus-criteres">${esc(M().champCriteresProcessus)}</label>
                <textarea id="ortho-processus-criteres" class="controle-form" rows="4">${esc(f.criteres)}</textarea></div>
            <div class="ortho-gestes"><button type="button" class="btn btn-principal" data-action="VueOrthopedagogie.enregistrerProcessus">${esc(M().boutonProcessus)}</button>
                <button type="button" class="btn" data-action="VueOrthopedagogie.fermerFormulaire">${esc(M().fermer)}</button></div></div>`
            : `<div class="ortho-gestes"><button type="button" class="btn btn-principal" id="ortho-btn-processus" data-action="VueOrthopedagogie.ouvrirProcessus">${esc(M().ajouterProcessus)}</button></div>`;
        return `<section class="ortho-bloc" aria-labelledby="ortho-t-proc"><h3 id="ortho-t-proc" class="ortho-sous-titre">${esc(M().titreProcessus)}</h3>
                <p class="ortho-intro">${esc(M().introProcessus)}</p>
                ${cibles.length ? `<ul class="ortho-liste" id="ortho-liste-processus">${liste}</ul>` : ''}${formulaire}</section>`;
    }

    function _ecranEchelleHTML(range) {
        const lignes = _lignesEchelle(range);
        const echelle = lignes.map((n, i) => `<li class="ortho-niveau-ligne"><span class="ortho-libelle-discret">${esc(M().niveauRang(i + 1))}</span>
            <label class="ortho-niveau-champ ortho-niveau-code"><span>${esc(M().champCode)}</span><input type="text" class="controle-form" data-ortho-code="${i}" maxlength="${DS().LONGUEUR_CODE}" value="${esc(n.code)}"></label>
            <label class="ortho-niveau-champ ortho-niveau-nom"><span>${esc(M().champNom)}</span><input type="text" class="controle-form" data-ortho-nom="${i}" maxlength="${DS().LONGUEUR_NOM_NIVEAU}" value="${esc(n.nom)}"></label>
            <button type="button" class="btn" data-action="VueOrthopedagogie.retirerNiveau" data-param="n${i}">${esc(M().retirer)}</button></li>`).join('');
        return `<section class="ortho-bloc" aria-labelledby="ortho-t-ech"><h3 id="ortho-t-ech" class="ortho-sous-titre">${esc(M().titreEchelle)}</h3>
                <p class="ortho-intro">${esc(M().introEchelle)}</p>
                ${range.propose ? `<p class="ortho-aide">${esc(M().echelleProposee)}</p>` : ''}
                <ol class="ortho-echelle" id="ortho-echelle">${echelle}</ol>
                <div class="ortho-gestes"><button type="button" class="btn" data-action="VueOrthopedagogie.ajouterNiveau">${esc(M().ajouterNiveau)}</button>
                    <button type="button" class="btn btn-principal" data-action="VueOrthopedagogie.enregistrerEchelle">${esc(M().boutonEchelle)}</button></div></section>`;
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
                    <div class="groupe-form"><label for="ortho-nom-corrige">${esc(M().champNomCorrige(u.nom))}</label>
                        <input type="text" id="ortho-nom-corrige" class="controle-form" maxlength="${DS().LONGUEUR_NOM_INTERVENTION}" value="${esc(f.nom)}" aria-describedby="ortho-aide-nom"></div>
                    <p class="ortho-aide" id="ortho-aide-nom">${esc(M().aideCorriger)}</p>
                    <div class="ortho-gestes"><button type="button" class="btn btn-principal" data-action="VueOrthopedagogie.enregistrerNom">${esc(M().boutonNom)}</button>
                        <button type="button" class="btn" data-action="VueOrthopedagogie.fermerFormulaire">${esc(M().fermer)}</button></div></div>`
                : `<button type="button" class="btn" id="ortho-corriger-${i}" data-action="VueOrthopedagogie.ouvrirNom" data-param="n${i}"${_anonyme() ? ' disabled' : ''}>${esc(M().corrigerNom)}</button>`;
            return `<li class="ortho-ligne${ouvert ? ' ortho-ligne-ouverte' : ''}" data-intervention-banque="${i}"><span class="ortho-ligne-nom">${esc(T(u.nom))}</span>
                <span class="ortho-ligne-detail">${esc(M().usage(u.interventions, u.dossiers))}</span>${corps}</li>`;
        }).join('');
        return `<section class="ortho-bloc" aria-labelledby="ortho-t-banque"><h3 id="ortho-t-banque" class="ortho-sous-titre" tabindex="-1">${esc(M().sousInterventions)}</h3>
                <p class="ortho-intro">${esc(M().introInterventions)}</p>
                ${usages.length ? `<ul class="ortho-liste" id="ortho-banque">${lignes}</ul>` : `<p class="ortho-vide">${esc(M().aucuneInterventionBanque)}</p>`}</section>`;
    }

    /**
     * « Cours » (centre d'aide, lot C) : la courte liste des cours d'où viennent les élèves. On y ajoute un cours, on y
     * renomme un cours ; rien ne s'y retire (un cours choisi dans un dossier garde son identité).
     */
    function _ecranCoursHTML(range) {
        const liste = DS().coursElevesDe(range);
        const f = (_formulaire && _formulaire.type === 'cours') ? _formulaire : null;
        const formulaire = (id) => `<div class="ortho-formulaire ortho-formulaire-interne" id="ortho-form-cours">
                <div class="groupe-form"><label for="ortho-cours-nom">${esc(M().champNomCours)}</label>
                    <input type="text" id="ortho-cours-nom" class="controle-form" maxlength="${DS().LONGUEUR_COURS_ELEVE}" value="${esc(f.nom)}" aria-describedby="ortho-aide-cours"></div>
                <p class="ortho-aide" id="ortho-aide-cours">${esc(M().aideNomCours)}</p>
                <div class="ortho-gestes"><button type="button" class="btn btn-principal" data-action="VueOrthopedagogie.enregistrerCours">${esc(M().boutonCours)}</button>
                    <button type="button" class="btn" data-action="VueOrthopedagogie.fermerFormulaire">${esc(M().fermer)}</button></div></div>`;
        const lignes = liste.map((c, i) => {
            const ouvert = f && f.id === c.id;
            return `<li class="ortho-ligne${ouvert ? ' ortho-ligne-ouverte' : ''}" data-cours-eleve="${esc(c.id)}"><span class="ortho-ligne-nom">${esc(c.nom)}</span>
                ${ouvert ? formulaire(c.id) : `<button type="button" class="btn" id="ortho-renommer-cours-${i}" data-action="VueOrthopedagogie.ouvrirCours" data-param="${esc(c.id)}">${esc(M().renommer)}</button>`}</li>`;
        }).join('');
        const ajout = (f && !f.id) ? formulaire(null)
            : `<div class="ortho-gestes"><button type="button" class="btn btn-principal" id="ortho-btn-cours" data-action="VueOrthopedagogie.ouvrirCours">${esc(M().ajouterCours)}</button></div>`;
        return `<section class="ortho-bloc" aria-labelledby="ortho-t-cours"><h3 id="ortho-t-cours" class="ortho-sous-titre" tabindex="-1">${esc(M().titreCours)}</h3>
                <p class="ortho-intro">${esc(M().introCours)}</p>
                ${liste.length ? `<ul class="ortho-liste" id="ortho-liste-cours">${lignes}</ul>` : `<p class="ortho-vide">${esc(M().aucunCours)}</p>`}${ajout}</section>`;
    }

    /** Le HTML de la vue pour un service lu (`requetes.service()`), ou le mot « aucun service ». */
    /** Le corps de l'écran courant (`_ecran`, déjà ramené à un écran qui existe par `construireHTML`). */
    function _corpsHTML(service, range) {
        if (_ecran === 'accueil') {
            return window.AccueilOrtho.construire(service, range, { esc, decalage: _semaine, nom: (d) => nomDuDossier(d, range.dossiers.indexOf(d) + 1),
                centreAide: _estCentreAide(), trimestreId: _trimestreCale(), texte: T,
                agenda: _agenda, decalageMois: _mois, jour: _jour, rencontres: _rencontresDuMois(range),
                calendrier: window.AccueilAujourdhui && window.AccueilAujourdhui.contexteCalendrier ? window.AccueilAujourdhui.contexteCalendrier('service') : null,
                salutation: window.AccueilAujourdhui && window.AccueilAujourdhui._salutation ? window.AccueilAujourdhui._salutation(new Date()) : '' });
        }
        const ecrans = { dossier: () => _ecranDossierHTML(service, range), processus: () => _ecranProcessusHTML(range), echelle: () => _ecranEchelleHTML(range), codes: () => _ecranCodesHTML(range),
            interventions: () => _ecranInterventionsHTML(range), cours: () => _ecranCoursHTML(range),
            bilan: () => window.BilanCentreAide.construire(service, range, { esc, echecCopie: _bilanEchec, texte: T }) };
        return (ecrans[_ecran] || (() => _ecranDossiersHTML(service, range)))();
    }

    /** En mode anonymisé, la limite du masque se DIT (principe du 20 déc. 2026 : dire les limites) ; hors de ce mode, rien. */
    function _limiteAnonymeHTML() {
        return _anonyme() ? `<p class="ortho-aide" id="ortho-anonyme-limite">${esc(M().anonymeLimite)}</p>` : '';
    }

    /** `data-ortho-entree` : l'écran d'arrivée du service (l'accueil, ou « Dossiers » tant qu'il n'y en a aucun), qui porte « Vue concise | Vue détaillée ». */
    function _entree(range) {
        return _ecran === 'accueil' || (_ecran === 'dossiers' && !range.dossiers.length) ? 'oui' : '';
    }

    function construireHTML() {
        _suivreType();
        const service = _service();
        if (!service || !service.coursId) return `<div class="ortho-page"><p class="ortho-vide">${esc(M().sansService)}</p></div>`;
        const range = DS().lireService(service.coursId);
        _masque = _masqueDe(range);
        if (_ecran === 'dossier' && !range.dossiers.some(d => d.id === _dossierId)) { _ecran = 'dossiers'; _dossierId = null; _formulaire = null; }
        // L'accueil ouvre la vue ; sans son module, ou tant que le service n'a aucun dossier (l'accueil
        // n'aurait rien à montrer, et c'est dans « Dossiers » qu'on crée le premier), la vue s'ouvre sur « Dossiers ».
        if (_ecran === 'accueil' && (!window.AccueilOrtho || !range.dossiers.length)) _ecran = 'dossiers';
        if (_ecran === 'cours' && !_estCentreAide()) { _ecran = 'processus'; _formulaire = null; }
        if (_ecran === 'bilan' && !_avecBilan()) { _ecran = 'dossiers'; _formulaire = null; }   // « Bilan » n'existe qu'au centre d'aide (lot G)
        if (_ecran === 'codes' && _estCentreAide()) { _ecran = 'processus'; _formulaire = null; }   // « Codes » n'existe qu'aux services adaptés (lot B)   // « Cours » n'existe qu'au centre d'aide
        const corps = _corpsHTML(service, range);
        // `data-ortho-ecran` et `data-ortho-formulaire` : le TYPE d'écran, lu par le journal du rapport « Signaler » (js/rapport-bug.js). Des mots de code, jamais une donnée.
        return `<div class="ortho-page" data-ortho-ecran="${esc(_ecran)}" data-ortho-formulaire="${esc(_formulaire ? _formulaire.type : '')}" data-ortho-entree="${_entree(range)}">${_enteteHTML(service)}${_messageHTML()}${_limiteAnonymeHTML()}${corps}</div>`;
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
        _suivreType();
        const b = (_requetes && typeof _requetes.barres === 'function') ? (_requetes.barres() || {}) : {};
        const avecService = !!(_service() && _service().coursId);
        if (b.haut) {
            b.haut.innerHTML = avecService ? construireNavigationHTML(dansLaVue) : '';   // security-ok: mots fixes de la vue, échappés (`esc`)
            b.haut.setAttribute('aria-label', M().navigation);
        }
        if (b.bas) {
            b.bas.setAttribute('aria-label', M().ongletReglages);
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
    function _direRefus(r) {
        const motif = r && r.motif;
        _dire('erreur', (motif && _estCentreAide() && _motifsCentreAide().get(motif)) || motif || M().echec);
    }

    function aller(ecran) {
        _ecran = ecran === 'accueil' ? 'accueil' : (ecran === 'bilan' && _avecBilan()) ? 'bilan' : _ecransReglages().indexOf(ecran) !== -1 ? ecran : 'dossiers';
        _semaine = 0; _mois = 0; _jour = null; _bilanEchec = false; _bilanIndividuelEchec = null;
        if (_requetes && typeof _requetes.montrer === 'function') _requetes.montrer();
        _dossierId = null; _formulaire = null; _annulation = null; _message = null; _echelleBrouillon = null; _codesBrouillon = null;
        _focus = 'ortho-titre';
        rendre();
        window.scrollTo(0, 0);
    }

    /**
     * « Copier le bilan » (centre d'aide, lot G) : le bilan du trimestre en texte, au presse-papiers. Sans presse-papiers
     * (navigateur qui le refuse), le texte se montre à l'écran, à sélectionner.
     */
    async function copierBilan() {
        const service = _service();
        if (!service || !service.coursId || !service.trimestreId || !_avecBilan()) return;
        const B = window.BilanCentreAide;
        const texte = B.enTexte(B.calculer(DS().lireService(service.coursId), service.trimestreId), { nomService: service.nom, nomTrimestre: service.nomDuTrimestre, texte: _masqueDe(DS().lireService(service.coursId)) });
        let copie = false;
        try {
            if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') { await navigator.clipboard.writeText(texte); copie = true; }
        } catch (e) { copie = false; }
        _bilanEchec = !copie;
        _dire(copie ? 'succes' : 'erreur', copie ? B.MOTS.copie : B.MOTS.echecCopie);
        _focus = copie ? 'ortho-btn-copier-bilan' : 'ortho-bilan-texte';
        rendre();
    }

    /**
     * « Copier le bilan » d'un épisode (lot F, les deux types) : le bilan individuel en texte, au presse-papiers. Sans
     * presse-papiers, le texte se montre sous le bouton, à sélectionner. Rien n'est écrit.
     */
    async function copierBilanIndividuel(episodeId) {
        const service = _service();
        const B = window.BilanIndividuel;
        if (!service || !service.coursId || !_dossierId || !B) return;
        const range = DS().lireService(service.coursId);
        const bilan = B.calculer(range, _dossierId, String(episodeId), _trimestreCale());
        if (!bilan) return;
        const rang = range.dossiers.findIndex(x => x.id === _dossierId) + 1;
        const texte = B.enTexte(bilan, { nom: nomDuDossier(bilan.dossier, rang), nomService: service.nom, date: dateEnMots,
            besoin: M().champProcessus, besoins: M().titreProcessus, texte: _masqueDe(range) });
        let copie = false;
        try {
            if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') { await navigator.clipboard.writeText(texte); copie = true; }
        } catch (e) { copie = false; }
        _bilanIndividuelEchec = copie ? null : { episodeId: String(episodeId), texte };
        _dire(copie ? 'succes' : 'erreur', copie ? B.MOTS.copie : B.MOTS.echecCopie);
        _focus = copie ? 'ortho-btn-bilan-' + String(episodeId) : 'ortho-bilan-individuel-texte';
        // Un bilan d'un épisode passé : son repli reste ouvert (le bouton y est).
        if (!copie) _ouverts.add('episode-' + String(episodeId));
        rendre();
    }

    /* ---------- Centre d'aide : la rencontre ponctuelle (14 déc. 2026) ---------- */

    function ouvrirRencontre() {
        _formulaire = { type: 'rencontre', date: DS().dateDuJour(), nom: '', coursEleveId: '', besoinsIds: [], intervention: '' };
        _message = null; _annulation = null; _focus = 'ortho-rencontre-date';
        rendre();
    }

    async function inscrireRencontre() {
        if (!_formulaire || _formulaire.type !== 'rencontre') return;
        const f = _formulaire;
        f.date = _valeur('ortho-rencontre-date');
        f.nom = _valeur('ortho-rencontre-nom');
        f.coursEleveId = _valeur('ortho-rencontre-cours');
        f.intervention = _valeur('ortho-rencontre-intervention');
        f.besoinsIds = _hote ? Array.from(_hote.querySelectorAll('#ortho-rencontre-besoins input[data-ortho-besoin]')).filter(x => x.checked).map(x => x.getAttribute('data-ortho-besoin')) : [];
        const r = await DS().inscrireRencontrePonctuelle(_coursId(), f, _calage());
        if (!r.ok) { _direRefus(r); _focus = 'ortho-rencontre-date'; rendre(); return; }
        _formulaire = null;
        _dire('succes', M().faitRencontre);
        _focus = 'ortho-t-rencontres';
        rendre();
    }

    async function confirmerAnnulationRencontre(id) {
        const r = await DS().annulerRencontrePonctuelle(_coursId(), String(id));
        _annulation = null;
        if (!r.ok) _direRefus(r); else _dire('succes', M().faitAnnulationRencontre);
        _focus = 'ortho-t-rencontres';
        rendre();
    }

    /** la semaine précédente ou suivante de l'agenda de l'accueil. */
    function semaine(pas) {
        _semaine += Number(pas) < 0 ? -1 : 1;
        rendre();
    }

    /* ---------- 1.290, lot D : le mois des séances (lecture seule) ---------- */

    /**
     * Au centre d'aide, les rencontres ponctuelles NON annulées, dans les mots de l'écran (supposition SD1) : le nom par
     * `_nomDeRencontre` (« Sans nom », ou « Nom masqué » en mode anonymisé), l'intervention filtrée comme tout texte libre.
     */
    function _rencontresDuMois(range) {
        if (!_estCentreAide()) return [];
        return DS().rencontresPonctuellesDe(range).filter(r => r && !r.annulation)
            .map(r => ({ date: r.date, nom: _nomDeRencontre(r), sous: [M().rencontreDuMois, T(r.intervention)].filter(Boolean).join(' · ') }));
    }

    /** « Semaine » ou « Mois » : le choix de l'agenda de l'accueil. Chaque choix repart de la période en cours. */
    function agenda(mode) {
        _agenda = mode === 'mois' ? 'mois' : 'semaine';
        _semaine = 0; _mois = 0; _jour = null;
        rendre();
    }

    /** le mois précédent ou suivant. */
    function mois(pas) {
        _mois += Number(pas) < 0 ? -1 : 1;
        _jour = null;
        rendre();
    }

    /** Un jour du mois qui a des séances : sa liste paraît sous le mois ; le toucher de nouveau la referme. */
    function jourDuMois(iso) {
        const jour = /^\d{4}-\d{2}-\d{2}$/.test(String(iso)) ? String(iso) : null;
        _jour = jour === _jour ? null : jour;
        rendre();
    }

    function relire(dossierId) {
        if (String(dossierId) !== _dossierId) _ouverts = new Set();
        _bilanIndividuelEchec = null;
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
        const r = await DS().ouvrirDossier(service.coursId, eleve, _calage());
        if (!r.ok) { _direRefus(r); rendre(); return; }
        _ecran = 'dossier'; _dossierId = r.dossier.id; _formulaire = null;
        _dire('succes', M().faitDossier);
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
        const r = await DS().inscrireSeance(_coursId(), _dossierId, _formulaire, _calage());
        if (!r.ok) { _direRefus(r); _focus = 'ortho-seance-description'; rendre(); return; }
        _formulaire = null;
        window.mesurerGeste?.('Rencontre de service notée');
        _dire('succes', r.ouvertDOffice ? M().faitSeanceEpisode : M().faitSeance);
        _focus = 'ortho-t-dossier';
        rendre();
    }

    /* ---------- Corriger un dossier (1.290, lot A, 23 déc. 2026) ---------- */

    /**
     * En mode anonymisé, AUCUN TEXTE NE SE CORRIGE : le formulaire montrerait le vrai texte, ou rangerait « Dossier 3 » à
     * la place d'un prénom. Le bouton est fermé ; ce garde-fou vaut pour un geste arrivé autrement.
     */
    function _refuserSiAnonyme(focus) {
        if (!_anonyme()) return false;
        _formulaire = null;
        _dire('erreur', M().anonymeSansCorrection);
        _focus = focus || 'ortho-t-dossier';
        rendre();
        return true;
    }

    /** « Corriger » une séance : le formulaire d'inscription, prérempli. */
    function ouvrirCorrectionSeance(seanceId) {
        if (_refuserSiAnonyme()) return;
        const range = DS().lireService(_coursId());
        const dossier = range ? range.dossiers.find(d => d.id === _dossierId) : null;
        const x = dossier ? DS().seancesDuDossier(dossier).find(y => y.seance.id === String(seanceId)) : null;
        if (!x) return;
        const rattachees = range.observations.filter(o => o && o.type === 'inscription' && o.seanceId === x.seance.id).length
            + DS().relevesDuService(range).filter(v => v.seanceId === x.seance.id).length;
        _formulaire = { type: 'seance', seanceId: x.seance.id, date: x.seance.date, description: x.seance.description, interventionId: x.seance.interventionId || '', rattachees };
        _message = null; _annulation = null; _focus = 'ortho-seance-description';
        rendre();
    }

    async function corrigerSeance() {
        if (!_formulaire || _formulaire.type !== 'seance' || !_formulaire.seanceId) return;
        if (_refuserSiAnonyme()) return;
        const f = _formulaire;
        f.date = _valeur('ortho-seance-date');
        f.description = _valeur('ortho-seance-description');
        f.interventionId = _valeur('ortho-seance-intervention');
        const r = await DS().corrigerSeance(_coursId(), _dossierId, f.seanceId, f, _calage(), dateEnMots);
        if (!r.ok) { _direRefus(r); _focus = 'ortho-seance-description'; rendre(); return; }
        _formulaire = null;
        _dire('succes', r.suivies ? M().faitCorrectionSeanceSuivie(r.suivies) : M().faitCorrectionSeance);
        _focus = 'ortho-t-dossier';
        rendre();
    }

    async function retirerSeance(seanceId) {
        const r = await DS().retirerSeance(_coursId(), _dossierId, String(seanceId), _calage());
        _annulation = null;
        if (!r.ok) _direRefus(r); else _dire('succes', M().faitRetraitSeance);
        _focus = r.ok ? 'ortho-reprendre-seance-' + String(seanceId) : 'ortho-t-dossier';
        rendre();
    }

    async function reprendreSeance(seanceId) {
        const r = await DS().reprendreSeance(_coursId(), _dossierId, String(seanceId), _calage());
        if (!r.ok) _direRefus(r); else _dire('succes', M().faitRepriseSeance);
        _focus = r.ok ? 'ortho-retirer-seance-' + String(seanceId) : 'ortho-t-dossier';
        rendre();
    }

    /** « Corriger le besoin » d'une intervention : ses processus rattachés et son texte. */
    function ouvrirCorrectionBesoin(id) {
        if (_refuserSiAnonyme()) return;
        const intervention = _interventionDuDossier(String(id));
        if (!intervention) return;
        _formulaire = { type: 'besoin', id: intervention.id, nom: intervention.nom, besoin: intervention.besoin || '', besoinsIds: (intervention.besoinsIds || []).slice() };
        _message = null; _annulation = null; _focus = 'ortho-intervention-besoin';
        rendre();
    }

    async function corrigerBesoin() {
        if (!_formulaire || _formulaire.type !== 'besoin') return;
        if (_refuserSiAnonyme()) return;
        const f = _formulaire;
        f.besoin = _valeur('ortho-intervention-besoin');
        f.besoinsIds = Array.from(_hote.querySelectorAll('[data-ortho-besoin]')).filter(c => c.checked).map(c => c.getAttribute('data-ortho-besoin'));
        _conclure(await DS().corrigerBesoinIntervention(_coursId(), _dossierId, f.id, f), M().faitBesoin, 'ortho-intervention-besoin');
    }

    /** « Retirer » un processus jamais employé (second geste) ; employé, le refus dit son compte, dans les mots du type. */
    async function retirerProcessus(id) {
        const r = await DS().retirerProcessus(_coursId(), String(id));
        _annulation = null;
        if (r.ok) _dire('succes', M().faitRetraitProcessus);
        else if (r.usage) _dire('erreur', M().processusEmploye(r.usage));
        else _direRefus(r);
        _focus = 'ortho-btn-processus';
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
        _conclure(r, M().faitFermer);
    }

    async function rouvrirEpisode(episodeId) {
        const r = await DS().rouvrirEpisode(_coursId(), _dossierId, String(episodeId));
        _conclure(r, M().faitRouvrir, 'ortho-t-dossier');
    }

    function ouvrirNouvelEpisode() { _ouvrirDate('ouvrirEpisode'); }

    /** Le mot à écrire pour confirmer une destruction : « détruire », sans égard aux majuscules ni à l'accent. */
    function _saisieDeDestruction(valeur) {
        return String(valeur == null ? '' : valeur).trim().toLocaleLowerCase('fr').normalize('NFD').replace(/[\u0300-\u036f]/g, '') === 'detruire';
    }

    /** Détruire un dossier (23 déc. 2026) : la confirmation forte (un mot à écrire), puis le geste. SANS RETOUR. */
    async function detruireDossier() {
        const range = DS().lireService(_coursId());
        const dossier = range ? range.dossiers.find(d => d.id === _dossierId) : null;
        if (!dossier || !window.uiDialogues) return;
        const refus = DS().motifsRefusDestruction(range, dossier.id, _calage());
        if (refus.length) { _direRefus({ motif: refus[0] }); rendre(); return; }
        // Avant de détruire : l'offre d'un fichier anonymisé (décision de Grégoire, 23 déc. 2026). null : on arrête tout.
        if (window.DossierAnonyme) {
            const service = _service();
            if (await window.DossierAnonyme.offrir(range, dossier, service && service.typeService === 'centre-aide' ? 'centre-aide' : 'services-adaptes') === null) return;
        }
        const rang = range.dossiers.findIndex(x => x.id === dossier.id) + 1;
        const saisie = await window.uiDialogues.demanderSaisie({
            titre: M().detruireTitre(nomDuDossier(dossier, rang)),
            message: M().detruireCompte(DS().ceQueLaDestructionEmporte(range, dossier.id)) + '\n\n' + M().detruireVieuxCodex + '\n\n' + M().detruireSaisie,
            preformate: true, variante: 'danger', texteConfirmer: M().boutonDetruire,
            valider: (v) => (_saisieDeDestruction(v) ? '' : M().detruireRefusSaisie)
        });
        if (saisie === null) return;
        const r = await DS().detruireDossier(_coursId(), dossier.id, _calage());
        if (!r.ok) { _direRefus(r); _focus = 'ortho-t-dossier'; rendre(); return; }
        _ecran = 'dossiers'; _dossierId = null; _formulaire = null; _annulation = null;
        _dire('succes', M().faitDetruire);
        _focus = 'ortho-titre';
        rendre();
    }

    async function ouvrirEpisode() {
        if (!_formulaire || _formulaire.type !== 'ouvrirEpisode') return;
        _formulaire.date = _valeur('ortho-date-unique');
        _conclure(await DS().ouvrirEpisode(_coursId(), _dossierId, _formulaire.date), M().faitOuvrirEpisode);
    }

    /* ---------- Lot 2 : l'intervention ---------- */

    function ouvrirIntervention() {
        _formulaire = { type: 'intervention', nom: '', besoin: '', besoinsIds: [], debut: DS().dateDuJour(), fin: '' };
        _message = null; _annulation = null; _focus = 'ortho-intervention-nom';
        rendre();
    }

    function _lireIntervention() {
        const f = _formulaire;
        f.nom = _valeur('ortho-intervention-nom');
        f.besoin = _valeur('ortho-intervention-besoin');
        f.besoinsIds = Array.from(_hote.querySelectorAll('[data-ortho-besoin]')).filter(c => c.checked).map(c => c.getAttribute('data-ortho-besoin'));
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
        const ajoutee = _conclure(await DS().ajouterIntervention(_coursId(), _dossierId, _formulaire, _calage()), M().faitIntervention, 'ortho-intervention-nom');
        window.mesurerGesteSi?.(ajoutee, 'Intervention ajoutée');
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
        _conclure(await DS().terminerIntervention(_coursId(), _dossierId, _formulaire.id, _formulaire.date), M().faitTerminer);
    }

    async function reprendreIntervention(id) {
        _conclure(await DS().reprendreIntervention(_coursId(), _dossierId, String(id)), M().faitReprendre, 'ortho-t-dossier');
    }

    /** Le menu d'une séance déjà inscrite : la rattacher à une intervention de son épisode, ou la détacher. */
    async function rattacherSeance(seanceId, el) {
        const interventionId = (el && el.value) || null;
        const intervention = interventionId ? _interventionDuDossier(interventionId) : null;
        const r = await DS().rattacherSeance(_coursId(), _dossierId, String(seanceId), interventionId);
        if (!r.ok) _direRefus(r); else _dire('succes', intervention ? M().faitRattacher(_masqueDe(DS().lireService(_coursId()))(intervention.nom)) : M().faitDetacher);
        _formulaire = null;
        _focus = 'ortho-rattacher-' + String(seanceId);
        rendre();
    }

    /* ---------- « Observer » : l'écran d'observation sur les dossiers du service (17 déc. 2026, lot 4 de la 1.280) ---------- */

    /**
     * Ouvre l'écran Observer (js/observation-cibles.js) en mode « service » : un processus du service, puis les dossiers
     * un à un. Décisions de Grégoire (17 déc. 2026) : tous les dossiers ouverts défilent (A) ; les observations se font
     * SANS séance, rangées dans l'épisode en cours à la date de la passe (B) ; un dossier sans épisode en cours est sauté
     * (C). L'écriture passe par le magasin du service : rien ne va au trimestre. Sans processus ou sans personne à
     * observer, la vue le DIT et rien ne s'ouvre.
     * @param {HTMLElement} [geste] - le bouton touché
     * @returns {HTMLElement|null} la fenêtre d'Observer, ou null
     */
    function observer(geste) {
        const service = _service();
        const OC = window.ObservationCibles;
        if (!service || !service.coursId || !OC || !window.InscriptionsCibles) return null;
        _suivreType();
        const range = DS().lireService(service.coursId);
        const refuser = (mot) => { _dire('erreur', mot); _focus = 'ortho-btn-observer'; rendre(); return null; };
        const cibles = DS().processusDe(range);
        if (!cibles.length) return refuser(M().aucunProcessus);
        const calage = _calage();
        const qui = DS().dossiersAObserver(range, calage);
        if (!qui.defilent.length) return refuser(M().observerPersonne);
        // `da` porte l'identité du DOSSIER (la règle du magasin, `versInscription`) ; le nom est celui de la vue, pseudonyme compris.
        const etudiants = qui.defilent.map(d => ({ da: d.id, prenom: '', nom: nomDuDossier(d, range.dossiers.indexOf(d) + 1) }));
        const magasin = DS().magasinObservations(service.coursId, null, calage);
        _message = null; _formulaire = null; _annulation = null;
        const retour = (geste && typeof geste.focus === 'function') ? geste : null;
        return OC.ouvrir({ mode: 'service', ensemble: { id: range.ensemble.id }, cibles, etudiants, inscriptions: magasin.lire(), magasin,
            mots: M().motsObserver, sautes: qui.sautes,
            apresFermeture: (ecrit) => { if (ecrit && _hote) { _focus = 'ortho-btn-observer'; rendre(); } } }, retour);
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
        if (f.cibleId && f.niveau === '') { _dire('erreur', M().niveauRequis); _focus = 'ortho-observation-niveau'; rendre(); return; }
        const service = DS().lireService(_coursId());
        const dossier = service.dossiers.find(d => d.id === _dossierId);
        const seance = (f.seanceId && dossier) ? (DS().seancesDuDossier(dossier).find(x => x.seance.id === f.seanceId) || {}).seance : null;
        const r = await DS().inscrireObservation(_coursId(), { dossierId: _dossierId, cibleId: f.cibleId, niveau: f.niveau === SANS_NIVEAU ? null : f.niveau,
            noteBreve: f.noteBreve, reponses: f.reponses, date: seance ? seance.date : f.date, seanceId: seance ? seance.id : null }, _calage());
        if (!r.ok) { _direRefus(r); _focus = 'ortho-observation-processus'; rendre(); return; }
        _formulaire = null;
        window.mesurerGeste?.('Observation notée');
        _dire('succes', M().faitObservation);
        _focus = 'ortho-t-dossier';
        rendre();
    }

    /* ---------- « Interventions » : corriger un nom ---------- */

    function ouvrirNom(param) {
        if (_refuserSiAnonyme('ortho-t-banque')) return;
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
        _dire('succes', M().faitNom(r.corrigees));
        _focus = 'ortho-t-banque';
        rendre();
    }

    /* ---------- Centre d'aide, lot C : les cours des élèves ---------- */

    /** Le menu du dossier : le cours de l'élève ce trimestre, ou « Non précisé ». Écrit au choix, comme le menu d'une séance. */
    async function poserCoursEleve(el) {
        const id = (el && el.value) || null;
        const r = await DS().poserCoursEleve(_coursId(), _dossierId, id, _calage());
        if (!r.ok) _direRefus(r);
        else _dire('succes', id ? M().faitCoursEleve(DS().nomDuCoursEleve(DS().lireService(_coursId()), id)) : M().faitCoursEleveRetire);
        _focus = 'ortho-cours-eleve';
        rendre();
    }

    /** `id` : le cours à renommer ; absent (ou l'élément cliqué) : un cours neuf. */
    function ouvrirCours(id) {
        const cours = (typeof id === 'string') ? DS().coursElevesDe(DS().lireService(_coursId())).find(c => c.id === id) : null;
        _formulaire = { type: 'cours', id: cours ? cours.id : null, nom: cours ? cours.nom : '' };
        _message = null; _focus = 'ortho-cours-nom';
        rendre();
    }

    async function enregistrerCours() {
        if (!_formulaire || _formulaire.type !== 'cours') return;
        _formulaire.nom = _valeur('ortho-cours-nom');
        const r = await DS().enregistrerCoursEleve(_coursId(), _formulaire);
        if (!r.ok) { _direRefus(r); _focus = 'ortho-cours-nom'; rendre(); return; }
        _formulaire = null;
        _dire('succes', M().faitCours);
        _focus = 'ortho-btn-cours';
        rendre();
    }

    function fermerFormulaire() {
        const nom = (_formulaire && _formulaire.type === 'nom') ? _formulaire : null;
        const cours = !!(_formulaire && _formulaire.type === 'cours');
        const rencontre = !!(_formulaire && _formulaire.type === 'rencontre');
        _formulaire = null; _message = null;
        _focus = _ecran === 'dossier' ? 'ortho-t-episode' : rencontre ? 'ortho-btn-rencontre' : nom ? 'ortho-corriger-' + nom.rang : cours ? 'ortho-btn-cours' : 'ortho-btn-processus';
        rendre();
    }

    function demanderAnnulation(id) { _annulation = String(id); _message = null; _focus = 'ortho-confirmer-' + String(id); rendre(); }
    function garder() { _annulation = null; rendre(); }

    async function confirmerAnnulation(id) {
        const r = await DS().annulerObservation(_coursId(), String(id));
        _annulation = null;
        if (!r.ok) _direRefus(r); else _dire('succes', M().faitAnnulation);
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
        _dire('succes', M().faitProcessus);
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
        _dire('succes', M().faitEchelle);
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
            const type = _hote.querySelector(`[data-ortho-type="${i}"]`);
            lignes.push({ id: c.getAttribute('data-ortho-id') || null, code: c.value, nom: nom ? nom.value : '', famille: famille ? famille.value : '', type: type ? type.value : DS().TYPE_ERREUR });
        });
        const seuil = _hote.querySelector('#ortho-seuil');
        _codesBrouillon = { lignes, seuil: seuil ? seuil.value : String(DS().seuilDuService(DS().lireService(_coursId()))) };
    }

    function ajouterCode() {
        _lireCodes();
        const b = _lignesCodes(DS().lireService(_coursId()));
        _codesBrouillon = { lignes: b.lignes.concat([{ id: null, code: '', nom: '', famille: '', type: DS().TYPE_ERREUR }]), seuil: b.seuil };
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
        _dire('succes', M().faitCodes);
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
        _dire('succes', M().faitReleve);
        _focus = 'ortho-t-releves';
        rendre();
    }

    async function confirmerAnnulationReleve(id) {
        const r = await DS().annulerReleve(_coursId(), String(id));
        _annulation = null;
        if (!r.ok) _direRefus(r); else _dire('succes', M().faitAnnulationReleve);
        _focus = 'ortho-t-releves';
        rendre();
    }

    /* ------------------------------------------------------------------ L'hôte */

    /** La vue montée dans l'hôte donné. Un autre service que le précédent : la vue repart de ses dossiers. */
    function afficherDans(hote, requetes) {
        const avant = _coursId();
        _hote = hote;
        _requetes = requetes || null;
        _suivreType();
        if (_coursId() !== avant) { _ecran = 'accueil'; _semaine = 0; _agenda = 'semaine'; _mois = 0; _jour = null; _dossierId = null; _formulaire = null; _annulation = null; _message = null; _echelleBrouillon = null; _codesBrouillon = null; }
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
        MOTS, MOTS_CENTRE_AIDE, SANS_NIVEAU, ECRANS_REGLAGES, ECRANS_REGLAGES_CENTRE_AIDE, dateEnMots, elevesSansDossier, ongletDe, construireHTML, construireNavigationHTML, construireSousNavigationHTML,
        afficherDans, quitter, rendre, horsDeLaVue,
        aller, semaine, agenda, mois, jourDuMois, relire, ouvrirDossier, observer, ouvrirSeance, inscrireSeance, ouvrirObservation, choisirProcessus, inscrireObservation,
        fermerFormulaire, demanderAnnulation, garder, confirmerAnnulation,
        ouvrirFermer, fermerEpisode, rouvrirEpisode, ouvrirNouvelEpisode, ouvrirEpisode, detruireDossier,
        ouvrirIntervention, choisirSuggestion, ajouterIntervention, ouvrirTerminer, terminerIntervention, reprendreIntervention, rattacherSeance,
        ouvrirProcessus, enregistrerProcessus, ajouterNiveau, retirerNiveau, enregistrerEchelle,
        ouvrirNom, enregistrerNom,
        poserCoursEleve, ouvrirCours, enregistrerCours, copierBilan, copierBilanIndividuel,
        ouvrirRencontre, inscrireRencontre, confirmerAnnulationRencontre,
        ajouterCode, retirerCode, enregistrerCodes, ouvrirReleve, enregistrerReleve, confirmerAnnulationReleve,
        // Corriger un dossier (1.290, lot A)
        ouvrirCorrectionSeance, corrigerSeance, retirerSeance, reprendreSeance, ouvrirCorrectionBesoin, corrigerBesoin, retirerProcessus
    };
})();
