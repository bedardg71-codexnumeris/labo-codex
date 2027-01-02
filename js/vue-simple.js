/**
 * LES ÉCRANS ALLÉGÉS — liste, pratique, résultats, note (nés avec la « vue simple », 9 nov. 2026)
 *
 * Rapports : `plans de travail/RAPPORT-2026-11-09-vue-simple.md`, `RAPPORT-2026-12-30-accueil-unique-lot-c.md`. Fonctions
 * pures : `vue-simple-donnees.js`.
 *
 * Quatre écrans pour passer de résultats non sommatifs à une note chiffrée : les étapes de la démarche « Construire une
 * note » de l'accueil (`accueil-demarches.js`). La vue simple, sa barre et la bascule des vues sont retirées depuis l'accueil
 * unique (30 déc. 2026) ; ses écrans, ses mots et son nom de module restent. Un écran allégé montre moins, il ne range rien
 * à part : classe, pratique, productions et résultats s'écrivent aux clés des écrans complets, par leurs chemins
 * (`creerTrimestre`, `CoursEntite.creer`, `modifierEtAnnoncer`, `PratiqueManager.changerPratiqueActive`, le tableau de
 * notation). Dans les commentaires d'avant cette date, « vue étendue » veut dire ces écrans complets.
 *
 * LA RÈGLE (arrêtée par Grégoire) : un écran allégé ne nomme rien qui n'existe pas dans les données de l'utilisateur.
 *
 * `js/config.js` et `js/navigation.js` (zones protégées) NE SONT PAS TOUCHÉS : quatre sections dans index.html
 * (`#section-simple-*`), que `afficherSection` affiche telles quelles.
 *
 * MOTS : ceux marqués « ARRÊTÉ » sont de Grégoire, mot pour mot. Tous les autres sont PROPOSÉS (Cowork ou Claude Code) et
 * attendent sa validation ; ils sont listés au rapport, un par ligne.
 */
(function () {
    'use strict';

    const D = () => window.VueSimpleDonnees;
    const esc = (t) => echapperHtml(t == null ? '' : String(t));

    const MOTS = Object.freeze({
        // ARRÊTÉ par Grégoire, mot pour mot (9 nov. 2026)
        // DÉMARCHE « Construire une note » (accueil unique, lots A et B) : VALIDÉS par Grégoire le 29 déc. 2026, 16 h 58.
        // Retouches demandées par Grégoire après son premier essai (29 déc. 2026, 18 h 09 et 18 h 12) ; mots PROPOSÉS.
        etapeSuivante: 'Étape suivante :',
        dates: {
            titre: 'Les dates de ton trimestre',
            champs: { dateDebut: 'Début du trimestre', finCours: 'Fin des cours réguliers', finTrimestre: 'Fin du trimestre' },
            aide: 'Elles servent à montrer ton agenda à l’accueil. Elles valent pour tous tes groupes de ce trimestre.',
            manque: 'Il faut les trois dates pour montrer ton agenda.',
            ordre: 'Ces dates ne se suivent pas : le début, puis la fin des cours, puis la fin du trimestre.',
            enregistrees: 'Dates enregistrées.',
            echec: 'Les dates n’ont pas pu être enregistrées.'
        },
        classeTexteAvecDates: 'Pose les dates de ton trimestre et colle ta liste d’étudiant·es : DA, nom, prénom.',
        // ARRÊTÉ par Grégoire (9 nov. 2026, 19 h 35) : « étudiant·e », « étudiant·es » partout en vue simple, jamais « élève » ;
        // le texte de la carte 4, mot pour mot.
        sousTitreAccueil: 'Quatre étapes, de ta liste d’étudiant·es à ta note finale.',
        // Cartes 2 et 3 : ACCEPTÉES par Grégoire, mot pour mot (22 nov. 2026, 9 h 12) — « Par standards » trouvable en vue simple.
        cartes: [
            // `lienFait` (amendement 4, 29 nov. 2026, mots de Grégoire) : le mot du bouton une fois l'étape faite.
            // ↻ (8 déc. 2026) : « Listes » à la place de « Ta classe », comme l'outil de la
            // vue étendue (Grégoire, 8 déc., 5 h 39) ; l'écran ne change pas.
            { ecran: 'classe', titre: 'Listes', texte: 'Colle ta liste d’étudiant·es : DA, nom, prénom.', lien: 'Coller ma liste', lienFait: 'Voir mes listes' },
            // ↻ 29 nov. 2026 (trois familles) : la carte 2, ACCEPTÉE par Grégoire, mot pour mot (textes 2, 3 et 4).
            { ecran: 'pratique', titre: 'Ta pratique de notation', texte: 'Choisis comment ta note se construit : par cumul, par objectifs et seuils, ou entre les deux. Tu règles ensuite la pratique que tu as choisie.', lien: 'Choisir ma pratique', lienFait: 'Régler ma pratique' },
            { ecran: 'resultats', titre: 'Tes résultats', texte: 'Inscris le résultat de chaque production dans un tableau : tes étudiant·es en lignes, tes productions ou tes cibles en colonnes.', lien: 'Ouvrir le tableau' },   // ↻ lot « points » (29 nov. 2026), texte posé par Cowork
            { ecran: 'note', titre: 'Ta note finale', texte: 'Vois la note de chaque étudiant·e et exporte-les en CSV, prêtes pour ton relevé.', lien: 'Voir les notes' }
        ],
        // PROPOSÉ par Claude Code (9 nov. 2026) ; « élève » remplacé par « étudiant·e » sur décision de Grégoire
        // ↻ 29 nov. 2026 : « Pratique de notation » (texte 1, accepté par Grégoire).
        nav: { accueil: 'Accueil', classe: 'Listes', pratique: 'Pratique de notation', resultats: 'Résultats', note: 'Note finale' },
        // #1146 (14 déc. 2026) : le nom de la chaîne de l'accueil, pour le lecteur d'écran. PROPOSÉ par Claude Code.
        chaineAccueil: 'Étapes de ta note',
        // — Classe
        classeTitre: 'Ta classe',
        classeIntro: 'Colle ta liste d’étudiant·es, une ligne par étudiant·e : DA, nom, prénom.',
        classeExemple: '1234567, Tremblay, Alice',
        classeNomCours: 'Nom du cours (facultatif)',
        classeNomCoursDefaut: 'Mon cours',
        classeListe: 'Ta liste',
        classeCreer: 'Créer ma classe',
        classeAjouterTitre: 'Ajouter des étudiant·es',
        classeAjouter: 'Ajouter à ma classe',
        classeColonnes: ['DA', 'Nom', 'Prénom'],
        classeCompte: (n) => `${n} étudiant·e${n > 1 ? 's' : ''}`,
        // VALIDÉES par Grégoire, mot pour mot (9 nov. 2026, 20 h 49) : deux tournures, à la place des accords empilés.
        classeAucunLu: 'Aucune ligne lue. Une ligne par étudiant·e : DA, nom, prénom.',
        classeRefusees: (n) => `${n} ligne${n > 1 ? 's' : ''} non lue${n > 1 ? 's' : ''} :`,
        // PROPOSÉ par Claude Code (10 nov. 2026, liste de Léa) : la cause dite une fois, un exemple, ce qui marche ; les
        // lignes mises de côté parce que leur statut dit « Inactif ». Tournures sans accord empilé (« ligne », « personne »).
        classeCause: (n, raison) => `${n} ligne${n > 1 ? 's' : ''} : ${raison}.`,
        classeCauseExemple: 'Par exemple :',
        classeCeQuiMarche: 'Ce qui marche : une ligne par étudiant·e, « 1234567, Tremblay, Alice », ou ta liste de Léa collée telle quelle.',
        // Décidés par Grégoire (10 nov. 2026, 13 h 26), PROPOSÉS et corrigeables : plusieurs groupes, et le retrait d'un groupe vide.
        groupeNouveau: 'Nouveau groupe',
        groupeRetirer: 'Retirer ce groupe',
        groupeRetirerQuestion: (nom, n) => `Retirer « ${nom} »${n ? ` et ${n > 1 ? `ses ${n} étudiant·es` : 'son étudiant·e'}` : ''} ? Ce groupe ne porte aucun résultat.`,
        groupePorteResultats: 'Ce groupe porte des résultats : il ne se retire pas ici.',
        groupeRetire: 'Groupe retiré.',
        // PROPOSÉ par Claude Code (10 nov. 2026) : la même personne ne s'inscrit qu'une fois par trimestre (règle de la vue étendue).
        // ↻ 22 nov. 2026, 9 h 54 : la sortie nommée (proposée par Claude Code, acceptée par Grégoire). Le bouton est interpolé
        // (`groupeEssai`) pour ne jamais en diverger.
        groupeAucunNouveau: (essai) => `Toutes ces personnes sont déjà inscrites ce trimestre : le groupe n’a pas été créé. Pour essayer une pratique de notation, utilise « ${essai} ».`,   // ↻ amendement 5 (29 nov. 2026, accepté par Grégoire)
        // « Créer un groupe d'essai » : ACCEPTÉ par Grégoire (22 nov. 2026, 9 h 39). Le nom du cours, l'aide et l'avis :
        // proposés par Claude Code, ACCEPTÉS par Grégoire (22 nov. 2026, 9 h 54).
        groupeEssai: 'Créer un groupe d’essai',
        groupeEssaiNom: 'Cours d’essai',
        groupeEssaiAide: 'Pour essayer une pratique de notation sans toucher à tes groupes : un groupe de quatre personnes fictives, rien à coller.',
        groupeEssaiCree: (n) => `Groupe d’essai créé, avec ${n} personnes fictives.`,
        // PROPOSÉ : la cause de l'import de la vue étendue (« Déjà inscrit… ce trimestre », validée le 19 sept. 2026), tournée
        // sans accord, comme tous les mots de la vue simple (décision de Grégoire du 9 nov., 20 h 49).
        dejaInscrit: 'déjà dans un groupe de ce trimestre',
        classeInactifs: (n) => `${n} personne${n > 1 ? 's' : ''} de ta liste ${n > 1 ? 'ont' : 'a'} le statut « Inactif » : mise${n > 1 ? 's' : ''} de côté.`,
        classeCreee: (n) => `Classe créée : ${n} étudiant·e${n > 1 ? 's' : ''}.`,
        classeAjoutes: (n, deja) => `${n} étudiant·e${n > 1 ? 's' : ''} de plus dans ta classe.` + (deja ? ` ${deja} y ${deja > 1 ? 'étaient' : 'était'} déjà.` : ''),
        classeEnDemo: 'La démonstration est ouverte. Quitte-la pour créer ta classe.',
        classeEchec: 'La classe n’a pas pu être créée.',
        // — le groupe
        groupe: 'Groupe',
        groupeChoisir: 'Choisis un groupe',
        groupeAutrePratique: 'autre pratique',
        // ↻ 22 nov. 2026 : groupeMotAutres, pratiqueAutre et tableau.autreFamille nomment les trois modèles (proposés par
        // Claude Code, acceptés par Grégoire le 22 nov. ; TEXTES-2026-11-22-vue-simple-porte-par-standards.md, V2, V5, V6).
        groupeMotAutres: 'Un groupe dont la pratique n’est ni par standards, ni par spécifications, ni par niveaux (cumulative ou hybride) se suit dans la vue détaillée.',
        sansClasse: 'Commence par ta classe : colle ta liste d’étudiant·es.',
        sansClasseLien: 'Coller ma liste',
        // — Pratique
        // ACCEPTÉ par Grégoire (2 janv. 2027, 12 h 56) : la pratique se prépare avant d'avoir la liste ; le nom du cours suffit.
        pratiqueSansGroupe: 'Ta pratique s’applique à un cours. Donne d’abord le nom de ton cours ; ta liste d’étudiant·es viendra plus tard.',
        pratiqueTitre: 'Ta pratique de notation',   // ↻ amendement 4 (29 nov. 2026)
        /* LES TROIS FAMILLES (29 nov. 2026). Textes ACCEPTÉS par Grégoire, mot pour mot (8 h 04 à 8 h 55 ; amendements de
           9 h 16 et de 9 h 22) : ne pas les reformuler. Règle d'écriture de Grégoire (29 nov., à l'essai) : chaque phrase nomme
           ce dont elle parle ; on cumule des POINTS, une production obtient un RÉSULTAT, la NOTE sort à la fin ; le mot
           « niveau » ne paraît pas à l'écran des familles (sentinelle : tests/unit/vue-simple-trois-familles.test.js). */
        familles: {
            titre: 'Comment veux-tu construire la note de ton cours ?',
            intro: 'Il existe trois familles de pratiques, donc trois façons de construire une note. Choisis la famille qui dit ce que ta note doit certifier.',
            seuil: 'Dans les trois familles, la note finale est chiffrée, et le cours est réussi à partir de 60\u00a0%.',
            intitules: ['Ce qui compte', 'Reprise', 'La note'],
            cartes: [
                { cle: 'cumulative', etiquette: 'Cumulative', titre: 'Tu cumules tous les résultats',
                    accroche: 'C’est la notation habituelle. Chaque production donne des points, et tous ces points s’additionnent.',
                    lignes: ['Tous les résultats du trimestre, du premier au dernier, chacun selon sa pondération.',
                        'Aucune. Une fois inscrit, le résultat d’une production est définitif.',
                        'Elle s’obtient par cumul de tous les résultats.'],
                    lien: 'Choisir la cumulative' },
                { cle: 'hybride', etiquette: 'Hybride', titre: 'Tu cumules, mais un résultat peut être repris',
                    accroche: 'Entre les deux. Tu cumules encore des points, mais le résultat d’une production n’est pas définitif.',
                    lignes: ['Tous les résultats, ou seulement ceux que ta règle retient : les plus récents, ou les meilleurs.',
                        'Au moins une possibilité. Après ta rétroaction, l’étudiant·e peut reprendre un travail et améliorer son résultat.',
                        'Elle s’obtient encore par cumul. Ta règle est la même pour tout le groupe, mais elle ne retient pas les mêmes résultats pour chacun.'],
                    lien: 'Choisir l’hybride' },
                { cle: 'alternative', etiquette: 'Alternative', titre: 'Tu fixes des objectifs et des seuils',
                    accroche: 'C’est l’inverse du cumul. Tu ne comptes plus des points : tu observes ce que l’étudiant·e démontre pour chaque objectif.',
                    lignes: ['Ce qui est démontré pour chaque objectif, peu importe le moment du trimestre où cela arrive.',
                        'Plusieurs possibilités. L’étudiant·e peut reprendre jusqu’à ce que le seuil soit atteint.',
                        'Elle ne s’obtient pas par cumul. Elle se construit d’après les seuils que l’étudiant·e a atteints.'],
                    lien: 'Choisir l’alternative' }
            ],
            production: 'Dans l’application, une production est tout ce que l’étudiant·e fait pour apprendre et que tu évalues : une rédaction, un calcul, une mesure sur le terrain, une manipulation en laboratoire ou une œuvre.',
            // PROPOSÉ par Claude Code (29 nov. 2026), à relire : le geste qui ramène des écrans « alternative » et « hybride » à l'écran des familles.
            retour: 'Revenir aux trois familles de pratiques',
            // 1.320 (Grégoire, 31 déc. 2026, 19 h 10) : cette étape mène au parcours « Choisir ta pratique de notation ». Mots validés par Grégoire, 31 déc. 2026, 20 h 49.
            parcours: 'Pour comparer les trois familles avant de choisir, sur une classe fictive :',
            parcoursLien: 'Voir le parcours « Choisir ta pratique de notation »'
        },
        // Après « Choisir l'alternative » (textes 26 et 27) ; les deux cartes sont `modeles`, plus bas.
        alternative: {
            titre: 'Quelle pratique alternative veux-tu ?',
            intro: 'La famille alternative offre ici deux pratiques. Les deux pratiques fixent des seuils, mais elles n’observent pas la même chose.',
            // 31 déc. 2026 (Grégoire, 13 h 09, sur une carte) : la dénotation reste dans le parcours ; la démarche dit où. PROPOSÉ.
            denotation: 'Une troisième pratique, la dénotation, se crée dans le parcours « Choisir ta pratique de notation » : tu y poses toi-même la note.'
        },
        // Après « Choisir l'hybride » (textes 30 à 36). Le nombre retenu se demande avec `regleNombre`.
        hybride: {
            titre: 'Comment un résultat peut-il être révisé ?',
            intro: 'Dans une pratique hybride, la note s’obtient encore par cumul, mais le résultat d’une production n’est pas définitif. Indique ce que tu offres à tes étudiant·es.',
            reprise: 'J’offre une possibilité de reprise',
            repriseAide: 'Après ta rétroaction, l’étudiant·e peut reprendre une production et améliorer son résultat.',
            selections: [
                { methode: 'tous', mot: 'Tous les résultats comptent' },
                { methode: 'recents', mot: 'Je retiens les résultats les plus récents', aide: 'Les premières productions servent à apprendre. Seules les dernières productions comptent dans la note.' },
                { methode: 'meilleurs', mot: 'Je retiens les meilleurs résultats', aide: 'Pour chaque étudiant·e, seuls ses meilleurs résultats comptent dans la note.' }
            ],
            cumulative: 'Sans reprise et sans sélection, ta pratique est cumulative.',
            // Lot « points » (29 nov. 2026 ; texte posé par Cowork) : sous les choix de sélection. ↻ 7 déc. 2026, décision de
            // Grégoire du 4 déc. (les résultats retenus comptent selon leurs points) : texte validé par Grégoire le 7 déc. 2026, 15 h 45. Avant :
            // « …chaque résultat retenu compte autant que les autres, quel que soit le nombre de points de sa production. »
            partsEgales: 'Quand tu retiens des résultats, chaque résultat retenu compte selon les points de sa production.',
            // PROPOSÉ par Claude Code (29 nov. 2026), à relire : le bouton qui crée la pratique hybride.
            creer: 'Créer ma pratique hybride'
        },
        // LES QUESTIONS COMMUNES (31 déc. 2026, js/questions-pratique.js) : PROPOSÉ, sauf le titre (celui de l'assistant).
        reglages: {
            titre: 'Les réglages de ta pratique',
            intro: 'Aucune réponse n’est choisie d’avance : chacune change ta note. Tu pourras les modifier ensuite.',
            introSuivi: 'Aucune réponse qui change ta note n’est choisie d’avance. Les deux seuils du suivi viennent de ton échelle. Tu pourras tout modifier ensuite.',
            types: 'Luciole te donnera deux types de productions et deux paliers comme exemple. Règle-les ensuite selon ton cours.',
            creer: 'Créer ma pratique',
            autres: 'Les autres règles de ta note',
            enregistres: 'Règles enregistrées.',
            echelleEnregistree: 'Échelle enregistrée.'
        },
        // Le NOM de la pratique installée par chacun des deux boutons qui installent le modèle par niveaux : « Cumulative »,
        // « Hybride » (décision de Grégoire après l'essai sur l'iPad, 29 nov. 2026, amendement 4 ; avant : « Cumulative par
        // niveaux », « Hybride par niveaux »). Une pratique déjà installée garde son nom : rien n'est réécrit.
        nomsQuiCumulent: { cumulative: 'Cumulative', hybride: 'Hybride' },
        // Les deux pratiques de la famille alternative (textes 28 et 29 ; le 29 amendé à 9 h 22). Leurs boutons gardent leurs mots.
        modeles: [
            { famille: 'specifications', modele: 'SPE-simple', titre: 'Par spécifications', texte: 'Tu décris des tâches et les exigences de chaque tâche. Une tâche est acceptable quand elle respecte toutes ses exigences. Sinon, la tâche n’est pas encore acceptable. La note dépend du nombre de tâches acceptables, et l’étudiant·e peut choisir ses tâches d’après la note visée.', lien: 'Choisir les spécifications' },
            // « Par standards » : la famille se reconnaît à son type (`cibles`), jamais à son nom. La mention « À l'essai » est
            // retirée partout (décision de Grégoire, 29 nov. 2026, amendement 5 ; elle annule celle du 21 nov.).
            { famille: 'cibles', modele: 'par-standards', titre: 'Par standards', texte: 'Tu écris les cibles d’apprentissage de ton cours. Pour chaque cible, tu situes l’étudiant·e sur une échelle de niveaux, de part et d’autre du seuil minimal de réussite. La note se construit d’après les niveaux que l’étudiant·e a démontrés pour chaque cible.', lien: 'Choisir les standards' }
        ],
        // — « Par standards » (21 nov. 2026, à l'essai) : mots PROPOSÉS
        ciblesTitre: 'Tes cibles',
        ciblesIntro: 'Écris les cibles de ton cours, une par ligne : ce que tes étudiant·es doivent pouvoir faire. Tu pourras en ajouter, en renommer ou en retirer ensuite.',
        ciblesChamp: 'Tes cibles, une par ligne',
        ciblesExemple: 'Analyser un texte\nStructurer un propos\nRédiger une dissertation',
        ciblesCreer: 'Créer ma pratique',
        ciblesAnnuler: 'Annuler',
        cibleNom: 'Cible',
        cibleAjouter: '+ Cible',
        cibleRetirer: 'Retirer',
        ciblesEnregistrees: 'Cibles enregistrées.',
        ciblesAucune: 'Ta pratique n’a pas encore de cible.',
        // ↻ 31 déc. 2026 : l'énoncé, le poids et « Cible terminale » se règlent ici, comme dans l'assistant.
        ciblesEtendue: 'Les cibles essentielles se règlent dans la vue détaillée.',
        cibleEnonce: 'Énoncé (facultatif)',
        ciblePoids: 'Poids',
        cibleTerminale: 'Cible terminale',
        cibleTerminaleAide: 'Les cibles terminales sont celles que vise le second seuil, dans la vue détaillée. Sans ce seuil, elles ne changent pas la note.',
        ciblePoidsLu: (poids) => `Poids : ${poids}`,
        // Les critères d'une cible (22 nov. 2026, décision de Grégoire, 9 h 14) : les textes ACCEPTÉS du lot 1 (21 nov. ;
        // TEXTES-2026-11-20-par-standards-lot-1.md, B3, B15, B17, B18, B19), les mêmes qu'en vue étendue (editeur-cibles.js).
        criteresChamp: 'Critères, un par ligne',
        critereEssentiel: 'Critère essentiel',
        critereAjouter: '+ Ajouter un critère',
        critereRetirer: 'Retirer ce critère',
        criteresAide: 'Les critères essentiels sont ceux sans lesquels une cible n’est pas acquise.',
        // 30 nov. 2026 : la phrase « Pour chaque cible, le niveau retenu est le meilleur que l’étudiant·e a démontré. » est retirée :
        // la règle est un réglage, que le bloc « Quels résultats comptent dans la note ? » dit (`NoteCibles.TEXTES_REGLE`).
        niveauxCiblesAide: 'Les noms et les valeurs de ces niveaux se règlent dans la vue détaillée.',
        niveauxCiblesFigee: 'Des niveaux sont déjà inscrits : l’échelle ne change plus ici.',
        noteCiblesTitre: 'La note',
        noteCibles: 'La moyenne des niveaux retenus de tes cibles. Tant qu’une cible n’a aucun niveau, la note attend : les cibles en attente sont nommées.',
        noteCiblesSeuil: 'Un second seuil, réglé dans la vue détaillée, peut plafonner la note.',
        noteCiblesFinales: 'Notes finales (vue détaillée) : une cible sans niveau compte pour 0\u00a0%.',
        pratiqueModele: 'Famille',   // ↻ amendement 4 (29 nov. 2026) ; avant : « Modèle »
        // LA REPRISE, au réglage (amendement 4, textes de Grégoire). `enregistree` : PROPOSÉ par Claude Code, à relire.
        // ↻ 31 déc. 2026 (maquette acceptée par Grégoire, 12 h 15) : « La reprise » devient « Jetons », avec les délais.
        reprise: {
            titre: 'Jetons',
            aide: 'Facultatif. Un jeton est une permission que l’étudiant·e utilise au moment de son choix.',
            aucun: 'Aucun jeton.',
            delai: (n, jours) => `${n} jeton${n > 1 ? 's' : ''} de délai par étudiant·e, ${jours} jour${jours > 1 ? 's' : ''} chacun.`,
            comptee: (n) => `${n} jeton${n > 1 ? 's' : ''} de reprise par étudiant·e.`,
            offerte: 'Reprises permises, sans les compter.',
            delaiTitre: 'Jetons de délai', delaiAide: 'Prolonger l’échéance d’une remise. Ils ne changent aucune note.',
            parEtudiant: 'Par étudiant·e', delaiVide: 'Laisse vide pour ne pas en offrir.', duree: 'Durée d’un délai, en jours',
            repriseTitre: 'Jetons de reprise', repriseVide: 'Laisse vide pour offrir les reprises sans les compter.',
            standardsTitre: 'Reprises', standards: 'Tes étudiant·es peuvent démontrer une cible de nouveau. Prévois ces occasions dans ton trimestre.',
            deviendra: {
                hybride: ['Ta pratique deviendra hybride.', 'Avec des reprises, un résultat peut être révisé.'],
                cumulative: ['Ta pratique deviendra cumulative.', 'Sans reprise et sans sélection, chaque résultat est définitif.']
            },
            ailleurs: 'D’autres réglages, comme un délai sur une reprise, se trouvent dans la vue détaillée.',
            surReprise: 'Permettre un délai sur une reprise',   // le mot de l'assistant
            surRepriseLu: 'Un délai peut servir sur une reprise.',
            enregistree: 'Jetons enregistrés.'
        },
        // Après un réglage qui change la FAMILLE déduite (amendement 5, 29 nov. 2026 ; textes posés par Cowork, à relire) : la
        // phrase suit « Jetons enregistrés. » ou « Règle enregistrée. ».
        familleMaintenant: { hybride: 'Ta pratique est maintenant hybride.', cumulative: 'Ta pratique est maintenant cumulative.' },
        /* EN POINTS (29 nov. 2026, lot « la vue simple note aussi en points »). Textes posés par Cowork, à relire par
           Grégoire à l'écran ; ceux marqués PROPOSÉ sont de Claude Code. */
        points: {
            champ: 'Points',
            // PROPOSÉ : ce que le formulaire d'une production dit quand le champ « Points » n'a pas un entier de 1 à 100.
            refus: 'Donne à la production un nombre de points : un entier de 1 à 100.',
            proportion: 'Cette production a déjà des résultats. Chaque résultat gardera la même proportion des points.',
            total: (n) => `Total des productions : ${n} point${n > 1 ? 's' : ''} sur 100.`,
            manque: (n) => `Il manque ${n} point${n > 1 ? 's' : ''} pour arriver à 100.`,
            depasse: (n) => `Le total dépasse 100 de ${n} point${n > 1 ? 's' : ''}.`
        },
        inscription: {
            titre: 'L’inscription des résultats',
            question: 'Comment inscris-tu le résultat d’une production ?',
            points: 'En points',
            niveaux: 'En niveaux',
            figee: 'Ce groupe a déjà des résultats : la façon d’inscrire un résultat ne change plus.',
            // PROPOSÉ : après « Enregistrer ».
            enregistree: 'Inscription des résultats enregistrée.'
        },
        repriseCompte: {
            question: 'Quel résultat compte après une reprise ?',
            meilleur: 'Le meilleur des deux résultats',
            reprise: 'Le résultat de la reprise'
        },
        // Sous le titre « Tes niveaux », pour une pratique qui cumule (amendement 4, texte de Grégoire).
        niveauxPoints: 'Dans cette pratique, tu inscris le résultat d’une production en choisissant un niveau. Chaque niveau vaut un nombre de points, et ce sont ces points qui se cumulent.',
        pratiqueRegle: 'La règle qui construit la note',
        // LE GESTE (règle validée par Grégoire, 9 nov. 2026, 19 h 44) : tout ce qui entre dans la note a une valeur de départ
        // et se règle, à un geste, près de la valeur ; rien ne se règle avant d'avoir une note. Mot proposé par Cowork.
        regler: 'Régler',
        reglerEnregistrer: 'Enregistrer',
        reglerAnnuler: 'Annuler',
        regleNombre: 'Nombre de productions retenues',
        regleEnregistree: 'Règle enregistrée.',
        // Validé par Grégoire le 6 déc. 2026 (3 h 10), lus par l'enseignant·e. `regleAutre` REVIENT à la phrase d'avant le lot « fermer la
        // notation » (le mot proposé le 4 déc., « Ce réglage de ta pratique ne se change pas dans la vue simple. », n'est pas retenu).
        // `pratiqueAutre` garde la phrase proposée le 4 déc., validée telle quelle.
        regleAutre: 'La règle de cette pratique se change dans la vue détaillée.',
        pratiqueAutre: 'Les réglages de cette pratique ne se changent pas dans cet écran.',
        // — les niveaux (standards)
        niveauxTitre: 'Tes niveaux',
        // VALIDÉE par Grégoire, mot pour mot (9 nov. 2026, 20 h 55) : plus de « sur 100 », un niveau peut valoir davantage.
        niveauxAide: 'Chaque niveau a une lettre, un nom et une valeur. La note se construit avec ces valeurs.',
        niveauColonnes: ['Lettre', 'Nom', 'Valeur'],
        niveauAjouter: '+ Niveau',
        niveauRetirer: 'Retirer',
        niveauMonter: 'Monter',
        niveauDescendre: 'Descendre',
        niveauxEnregistres: 'Niveaux enregistrés.',
        niveauxAucun: 'Cette pratique n’a pas encore de niveaux.',
        // — les types et les paliers (spécifications)
        typesTitre: 'Tes types de productions',
        typesAide: 'Chaque production de ton tableau est d’un type. Les paliers comptent les productions acceptables de chaque type.',
        typeNom: 'Nom du type',
        typeAjouter: '+ Type',
        typeRetirer: 'Retirer',
        typesEnregistres: 'Types enregistrés.',
        paliersTitre: 'Tes paliers',
        paliersNom: 'Palier',
        paliersNote: 'Note',
        paliersAide: 'Pour chaque palier, sa note et le nombre de productions acceptables qu’il faut, par type. Un palier sans exigence est le plancher.',
        palierAjouter: '+ Palier',
        palierRetirer: 'Retirer',
        paliersEnregistres: 'Paliers enregistrés.',
        palierSansExigence: 'aucune exigence',
        refus: {
            minimumNiveaux: () => 'Il faut au moins deux niveaux.',
            niveauUtilise: (r) => `Le niveau « ${r.nom} » est inscrit dans ${r.n} résultat${r.n > 1 ? 's' : ''} du tableau : il ne se retire pas. Aucun résultat n’a été effacé.`,
            lettreUtilisee: (r) => `La lettre « ${r.nom} » est inscrite dans ${r.n} résultat${r.n > 1 ? 's' : ''} du tableau : elle ne se change pas. Aucun résultat n’a été effacé.`,
            niveauIncomplet: () => 'Chaque niveau a une lettre et un nom.',
            valeurNiveau: () => 'Chaque niveau a une valeur : un nombre, zéro ou plus.',
            lettreEnDouble: () => 'Deux niveaux portent la même lettre.',
            minimumTypes: () => 'Il faut au moins un type.',
            typeUtilise: (r) => `${r.n} production${r.n > 1 ? 's' : ''} de ton tableau ${r.n > 1 ? 'sont' : 'est'} du type « ${r.nom} » : il ne se retire pas. Aucune production n’a été touchée.`,
            typeSansNom: () => 'Chaque type a un nom.',
            typeEnDouble: () => 'Deux types portent le même nom.',
            minimumPaliers: () => 'Il faut au moins un palier.',
            palierSansNom: () => 'Chaque palier a un nom.',
            notePalier: () => 'Chaque palier a une note : un nombre, zéro ou plus.',
            deuxPlanchers: () => 'Un seul palier peut n’avoir aucune exigence : c’est le plancher.',
            plancherTropHaut: (r) => `« ${r.nom} » n’a aucune exigence : c’est le plancher, sa note doit être la plus basse.`,
            // VALIDÉ par Grégoire, mot pour mot (9 nov. 2026, 21 h 42) : un nom qui RATTACHERAIT au type des productions qui portent déjà ce nom.
            typeDejaPorte: (r) => `Des productions de ton tableau portent déjà le type « ${r.nom} ». Choisis un autre nom.`,
            // PROPOSÉ (le second cas, que la phrase validée ne couvre pas) : renommer DÉTACHERAIT du type les productions qui tiennent à lui par son nom.
            typeNomGarde: (r) => `Des productions de ton tableau portent le type « ${r.nom} ». Ce nom ne se change pas ici.`,
            // « Par standards » (21 nov. 2026) : PROPOSÉS
            aucuneCible: () => 'Écris au moins une cible.',
            cibleSansEtiquette: () => 'Chaque ligne nomme une cible : une ligne est vide.',
            cibleEnDouble: () => 'Deux cibles portent le même nom.',
            nombreDeJetons: () => 'Écris un nombre entier de jetons, de 0 à 20, ou laisse le champ vide.',
            nombreRetenu: () => 'Écris le nombre de productions retenues : un entier de 1 à 99.',
            repriseCompte: () => 'Choisis le résultat qui compte après une reprise.',
            poidsDeCible: () => 'Chaque cible a un poids : un nombre plus grand que zéro.',
            questionSansReponse: () => window.QuestionsPratiqueEcran.manque(),
            dureeDuDelai: () => 'Écris la durée d’un délai : un nombre entier de jours, de 1 à 60.'
        },
        pratiqueChanger: 'Changer de famille',   // ↻ amendement 4 (29 nov. 2026) ; avant : « Changer de modèle »
        // ACCEPTÉ par Grégoire, mot pour mot (22 nov. 2026, 9 h 12 ; ↻ 9 h 54, « des productions ou des résultats ») : là où « Changer de modèle » ne s'offre plus parce que le
        // groupe a des productions (par standards : des niveaux inscrits). Le bouton qui suit reprend `groupeNouveau`.
        pratiqueFigee: 'Ce groupe a déjà des productions ou des résultats : sa pratique de notation ne change plus de famille. Pour essayer une autre famille, crée un groupe d’essai.',   // ↻ amendement 5
        pratiqueAutre: 'La pratique de ce groupe n’est ni par standards, ni par spécifications, ni par niveaux (cumulative ou hybride) : elle se règle dans la vue détaillée.',
        /* UNE CUMULATIVE QUI N'INSCRIT PAS EN POINTS (2 déc. 2026, cas vécu par un testeur : les deux vues se renvoyaient l'une
           à l'autre). Textes posés par Cowork, à relire par Grégoire. Le geste n'est dit que s'il est possible (l'inscription
           n'est pas figée) ; ses deux titres entre guillemets sont `inscription.points` et `inscription.titre`, lus ici. */
        pratiqueSansPoints: 'Dans la pratique de ce groupe, les résultats viennent d’évaluations avec une grille : elle se suit dans la vue détaillée.',
        pratiqueSansPointsGeste: (enPoints, titre) => `Pour inscrire tes résultats ici, ouvre sa fiche dans la vue détaillée et choisis « ${enPoints} » sous « ${titre} ».`,
        pratiqueSuite: 'Ouvrir le tableau',
        pratiqueCreee: 'Ta pratique est créée.',
        pratiqueEchec: 'La pratique n’a pas pu être enregistrée.',
        reglePartagee: (n) => `Ce réglage vaut pour les ${n} groupes qui ont cette pratique.`,
        // — Résultats (le tableau garde ses mots validés ; ceux-ci remplacent les messages qui nomment la vue étendue)
        tableau: {
            aucunePratique: 'Ce groupe n’a pas encore de pratique de notation. Choisis d’abord ta pratique : le tableau suivra sa règle.',   // ↻ amendement 5
            autreFamille: 'Le tableau sert aux pratiques par standards, par spécifications et par niveaux (cumulatives ou hybrides). La pratique de ce groupe se suit dans la vue détaillée.',
            aucunEleve: 'Ce groupe n’a pas encore d’étudiant·es. Colle ta liste pour remplir le tableau.',
            aucuneProduction: 'Ton tableau n’a pas encore de colonne. Ajoute ta première production : un nom et une date.'
        },
        plusProduction: '+ Production',
        productionNom: 'Nom de la production',
        productionDate: 'Date',
        productionType: 'Type',
        productionAjouter: 'Ajouter',
        productionAnnuler: 'Annuler',
        productionSansNom: 'Donne un nom à la production.',
        // — une colonne du tableau (PROPOSÉ, 10 nov. 2026)
        colonneRegler: (titre) => `Régler la colonne « ${titre} »`,
        colonneCompte: 'Compte dans la note',
        colonneHors: 'ne compte pas',
        colonneEnregistrer: 'Enregistrer',
        colonneRetirer: 'Retirer la colonne',
        colonneCombien: (n, m) => ` ${n} production${n > 1 ? 's' : ''} sur ${m} compte${n > 1 ? 'nt' : ''}.`,
        colonnePleine: (r) => `Cette colonne porte ${[r.evaluations ? `${r.evaluations} résultat${r.evaluations > 1 ? 's' : ''}` : '', r.copies ? `${r.copies} fichier${r.copies > 1 ? 's' : ''}` : ''].filter(Boolean).join(' et ')} : elle ne se retire pas. Rien n’a été effacé.`,
        colonneMarquerHors: 'La marquer « ne compte pas »',
        colonneRetirerQuestion: (titre) => `Retirer la colonne « ${titre} » ? Elle ne porte aucun résultat.`,
        colonneRetirerOui: 'Retirer',
        // — la mise à jour des valeurs (question PROPOSÉE par Cowork, 9 nov. 2026, 20 h 49)
        majQuestion: (n) => `${n} résultat${n > 1 ? 's ont été saisis' : ' a été saisi'} avec les anciennes valeurs. ${n > 1 ? 'Les' : 'Le'} mettre à jour ?`,
        majGroupes: (g) => `Ils sont dans les ${g} groupes qui ont cette pratique.`,
        majOui: 'Mettre à jour',
        majNon: 'Garder les anciennes valeurs',
        majFaite: (n) => `${n} résultat${n > 1 ? 's' : ''} mis à jour. « Annuler », au tableau, ${n > 1 ? 'les' : 'le'} remet comme avant.`,
        // — Note finale
        noteTitre: 'Ta note finale',
        noteIntro: 'La note de chaque étudiant·e, construite par la règle de ta pratique à partir des résultats du tableau.',
        noteColonnes: ['Étudiant·e', 'Note'],
        // LE STATUT DES NOTES (Grégoire, 29 déc. 2026, 21 h 15 : un bouton dans l'étape, pas un passage automatique). Le nom du
        // premier bouton est celui qu'il a lu ; les autres mots sont PROPOSÉS.
        notesRendreFinales: 'Rendre les notes finales',
        notesRouvrir: 'Rouvrir les notes',
        notesManquants: (n) => `Résultats encore à saisir : ${n}.`,
        notesPlusieursGroupes: (n) => `Ce choix vaut pour les ${n} groupes qui ont cette pratique.`,
        noteSansEleve: 'Aucune note à montrer : ce groupe n’a pas encore d’étudiant·es.',
    });

    /**
     * Le seul point d'écriture de HTML de ce module. Chaque chaîne reçue est bâtie par les fonctions `…HTML` et les rendus
     * ci-dessous, où TOUTE valeur interpolée passe par `esc` (= `echapperHtml`, config.js) : noms d'élèves, de cours, de
     * productions, de pratiques, lignes collées. Aucun handler inline : des `data-action` (dispatcher de main.js).
     */
    function _ecrire(noeud, html) {
        if (!noeud) return;
        noeud.innerHTML = html;
        if (noeud === _conteneur(_ecran)) _encadrer(noeud);
        else if (noeud.id === 'vs-production-hote') _poserLaSuite();
    }

    const _demoOuverte = () => typeof estEnModeDemo === 'function' && estEnModeDemo();
    let _enCours = false;   // un geste d'écriture à la fois : un double clic ne crée pas deux cours, deux pratiques, deux colonnes

    /** Enveloppe un geste d'écriture : ignoré tant que le précédent n'a pas fini. */
    function _unALaFois(geste) {
        return async function () {
            if (_enCours) return;
            _enCours = true;
            try { await geste.apply(null, arguments); } finally { _enCours = false; }
        };
    }
    let _ecran = 'classe';
    let _formulaireProduction = false;
    let _colonne = null;       // la colonne (production) que le formulaire règle ; null : « + Production »
    let _retraitDemande = null;   // la colonne dont on a demandé le retrait : il se fait au second geste
    let _nouveauGroupe = false;   // « Nouveau groupe » : l'écran Classe montre le formulaire de création, même avec un groupe actif
    let _retraitGroupe = null;    // le groupe dont on a demandé le retrait : il se fait au second geste
    let _miseAJour = null;     // la question posée après un réglage de niveaux : { lot, groupes }
    let _creationCibles = false;   // « Par standards » choisi : l'écran Pratique montre le champ des cibles, une par ligne
    let _etapeFamille = null;      // 'cumulative' | 'hybride' | 'alternative' | 'specifications' : la famille choisie, tant qu'aucune pratique n'est créée ; null : l'écran des familles
    let _hybride = null;           // ce que l'écran de l'hybride montre : { reprise, methode, nombre } ; rien n'est écrit avant « Créer »

    /* ============================== LE CONTEXTE (lecture seule) ============================== */

    function _trimestreActif() {
        const t = (db.getSync('trimestres', []) || []).find((x) => x && x.actif);
        return t || null;
    }

    function _groupes() {
        if (!_trimestreActif()) return [];
        return (db.getSync(cle('groupesCours'), []) || []).filter((g) => g && g.id);
    }

    function _groupeActif() {
        const actif = db.getSync('groupeCoursActif', null);
        if (!actif || !actif.id) return null;
        return _groupes().find((g) => g.id === actif.id) || null;
    }

    function _cours(id) {
        return (db.getSync('cours', []) || []).find((c) => c && c.id === id) || null;
    }

    function _pratiques() {
        return (db.getSync(cle('pratiquesConfigurables'), []) || []).filter((p) => p && p.id);
    }

    function _pratiqueDuGroupe(groupe) {
        if (!groupe || !groupe.pratiqueId) return null;
        return _pratiques().find((p) => p.id === groupe.pratiqueId) || null;
    }

    /** 'standards', 'specifications', 'cibles', 'autre' (une autre famille, ou introuvable), ou null (aucune pratique).
     *  La famille se lit au TYPE de la pratique, jamais à son nom (`familleDeLaPratique`, 21 nov. 2026). */
    function _famille(groupe) {
        if (!groupe || !groupe.pratiqueId) return null;
        return D().familleDeLaPratique(_pratiqueDuGroupe(groupe));
    }

    /** La famille DÉDUITE des réglages d'une pratique : la règle du registre (`familleDeduiteDeLaPratique`, 28 nov. 2026), la
     *  seule ; la vue simple n'en écrit pas une seconde. null si rien ne se lit. */
    function _familleDeduite(pratique) {
        return (pratique && typeof window.familleDeduiteDeLaPratique === 'function') ? window.familleDeduiteDeLaPratique(pratique) : null;
    }

    /**
     * 'cumulative' ou 'hybride' pour une pratique qui cumule, null pour toute autre : ce que la règle de déduction en dit
     * (la clé de la famille qu'elle rend). LA SEULE comparaison de la vue simple sur la famille déduite ; elle sert à deux
     * gardes de création (le garde-fou de l'écran de l'hybride ; la reprise d'une pratique libre par le bouton de sa
     * famille), jamais à router un écran ni à calculer. Sentinelle : sentinelle-familles-par-reglages-2026-11-28, D.
     */
    function _familleQuiCumule(pratique) {
        const famille = _familleDeduite(pratique);
        if (!famille) return null;
        return famille.cle === 'sommative' ? 'cumulative' : (famille.cle === 'standards' ? 'hybride' : null);
    }

    /**
     * LE NOM SUIT LA FAMILLE QUAND C'EST L'APPLICATION QUI L'A POSÉ (décision de Grégoire, 29 nov. 2026, amendement 5). Un
     * réglage fait ICI (la reprise, la règle) peut changer la famille déduite. La pratique qui porte exactement un nom posé
     * par l'application, « Cumulative » ou « Hybride », prend alors le nom de sa nouvelle famille. Tout autre nom reste : un
     * nom écrit par la personne, et les anciens noms qui finissent par « par niveaux ». Rien n'est renommé hors
     * de ce geste. @returns {{pratique: Object, devenue: ?string}} `devenue` : 'cumulative' | 'hybride' si la famille a changé
     */
    function _suivreLaFamille(avant, apres) {
        const familleAvant = _familleQuiCumule(avant);
        const familleApres = _familleQuiCumule(apres);
        if (!familleAvant || !familleApres || familleAvant === familleApres) return { pratique: apres, devenue: null };
        const N = MOTS.nomsQuiCumulent;
        const poseParLApplication = apres.nom === N.cumulative || apres.nom === N.hybride;
        return { pratique: poseParLApplication ? Object.assign({}, apres, { nom: N[familleApres] }) : apres, devenue: familleApres };
    }

    /** Écrit une pratique réglée ici (la reprise, la règle) ; son nom suit sa famille (`_suivreLaFamille`), et le message le dit. */
    async function _ecrireReglageQuiPeutChangerLaFamille(pratique, reglee, mot, geste) {
        const r = _suivreLaFamille(pratique, reglee);
        const ecrit = !!(await _ecrirePratique(r.pratique, geste));
        return { mot: r.devenue ? `${mot} ${MOTS.familleMaintenant[r.devenue]}` : mot, ecrit };
    }

    /**
     * Ce que la ligne « Modèle » du réglage et l'état de la carte 2 de l'accueil disent d'une pratique (décision de Grégoire,
     * 29 nov. 2026, 9 h 58). Une pratique par niveaux : sa famille DÉDUITE, « Cumulative » ou « Hybride » (les mots du
     * registre) — elle reste vraie si une sélection ou une reprise s'ajoute plus tard. « Par spécifications » et « Par
     * standards » : le titre de leur modèle, comme avant.
     */
    function _nomDeFamille(pratique, famille) {
        if (famille === D().FAMILLES.STD) return (_familleDeduite(pratique) || {}).nom || '';
        return (MOTS.modeles.find((m) => m.famille === famille) || {}).titre || '';
    }

    function _nomGroupe(groupe) {
        const cours = _cours(groupe.coursId);
        const nomCours = cours ? (cours.nomCours || cours.codeCours || '') : '';
        return [nomCours, `${MOTS.groupe.toLowerCase()} ${groupe.groupeNum || ''}`.trim()].filter(Boolean).join(' · ');
    }

    function _eleves() {
        const tous = (typeof obtenirEtudiantsCoursActif === 'function') ? (obtenirEtudiantsCoursActif() || []) : [];
        return tous.filter((e) => e && e.da)
            .sort((a, b) => String(a.nom || '').localeCompare(String(b.nom || ''), 'fr') || String(a.prenom || '').localeCompare(String(b.prenom || ''), 'fr'));
    }

    function _productionsDuCours(coursId) {
        // Une production d'avant le rattachement au cours n'a pas de `coursId` : le tableau la montre, elle compte donc ici aussi.
        return (db.getSync(cle('productions'), []) || []).filter((p) => p && (!p.coursId || p.coursId === coursId));
    }

    function _aUneGrille() {
        return D().aUneGrille(db.getSync(cle('grillesTemplates'), []) || []);
    }

    /* ============================== LA NAVIGATION ============================== */

    function _conteneur(ecran) { return document.getElementById('simple-' + ecran + '-contenu'); }

    const RENDUS = { classe: _rendreClasse, pratique: _rendrePratique, resultats: _rendreResultats, note: _rendreNote };

    /** Ouvre une étape dans la dernière vue choisie pour elle, la concise d'abord ; 'accueil' (ou un écran inconnu) ramène à l'accueil. */
    function aller(ecran) {
        // « Note finale » s'ouvre toujours en vue concise : son écran détaillé est celui des résultats, sans le geste qui rend les notes finales.
        if (ecran !== 'note' && COMPLETS[ecran] && _vues() && _vues().choisie(_idComplet(ecran)) === 'detaillee') { _ouvrirLaDetaillee(ecran, true); return; }
        _ouvrirLaConcise(ecran);
    }

    /** L'écran allégé d'une étape, quelle que soit la vue choisie : un geste vise un champ qui n'est que là. */
    function _ouvrirLaConcise(ecran) {
        const etape = D().ECRANS.indexOf(ecran) >= 0;
        _quitterLOnglet();
        if (_ecran === 'resultats' && ecran !== 'resultats' && window.TableauNotation) window.TableauNotation.quitterPresentation();
        if (etape) _ecran = ecran;
        _oublierLesGestes();
        _oublierLePassage();
        if (typeof afficherSection === 'function') afficherSection(etape ? 'simple-' + ecran : 'accueil');
        if (etape) RENDUS[ecran]();
        document.querySelectorAll('.navigation-principale button[data-onglet="accueil"]').forEach((b) => b.classList.add('actif'));
        window.scrollTo(0, 0);
    }

    /** Le résumé collé est celui du groupe à l'écran : il ne suit ni un autre écran, ni un autre groupe. */
    function _quitterLeResume() { if (window.ResumePratique) window.ResumePratique.fermer(); }

    /** Un écran s'ouvre : aucun formulaire ni aucune question du précédent ne le suit. */
    function _oublierLesGestes() {
        _formulaireProduction = false;
        _colonne = null;
        _miseAJour = null;
        _nouveauGroupe = false;
        _retraitGroupe = null;
        _creationCibles = false;
        _etapeFamille = null;
        _quitterLeResume();
        _fermerReglage();
    }

    /** L'écran allégé `_ecran` est-il à l'écran ? */
    function _montre() {
        if (_onglet) return _alEcran(_onglet);
        const section = document.getElementById('section-simple-' + _ecran);
        return !!section && section.classList.contains('active');
    }

    function _rafraichir() { if (_montre()) RENDUS[_ecran](); }

    /** L'en-tête a changé de groupe, ou de mode (anonymisé, `modeChanged`) : l'étape affichée suit. Pas pendant un geste d'ici, qui redessine à sa fin. */
    function suivreLEntete() { if (!_enCours) _rafraichir(); }

    /* ---------- La chaîne des étapes, et le passage entre la vue concise et la vue détaillée ---------- */

    /** L'écran complet de chaque étape. « Note finale » n'en a pas à elle : ses notes et son export sont au Tableau de notation. */
    const COMPLETS = Object.freeze({
        classe: ['calendrier', 'trimestre'], pratique: ['conception', 'pratiques-notation'],
        resultats: ['evaluations', 'tableau'], note: ['evaluations', 'tableau']
    });
    let _passage = null;   // { ecran, cible, atteinte } : la vue détaillée ouverte depuis une étape, qui garde la chaîne
    let _onglet = null;    // la sous-section où la vue concise est posée, quand on y est entré par un onglet ; null : dans la démarche

    const _vues = () => window.VuesEcrans;
    const _idComplet = (ecran) => (COMPLETS[ecran] || []).join('-');
    const _ecranDe = (id) => Object.keys(COMPLETS).find((e) => _idComplet(e) === id) || '';   // le Tableau de notation : « Tes résultats »
    const _alEcran = (id) => {
        const n = document.getElementById(id);
        return !!n && n.classList.contains('active') && !!n.closest('.section.active');
    };
    /** Un service (centre d'aide, services adaptés) n'a ni pratique ni note : ses écrans restent uniques. */
    const _aDeuxVues = () => !!_vues() && !(typeof contexteActifEstService === 'function' && contexteActifEstService());

    /** La tête d'un écran à deux vues : la chaîne quand on suit la démarche, puis le sélecteur, à la même place dans les deux. */
    function _teteDesVues(vue, etape) {
        const tete = document.createElement('div');
        tete.className = 'vc-tete';
        if (etape) {
            const nav = document.createElement('nav');
            nav.className = 'vs-chaine vs-chaine--ecran';
            tete.append(nav);
            _dessinerChaine(nav, _etapesFaites(), _etatDesCartes(), etape);
        }
        const place = document.createElement('div');
        if (_aDeuxVues() && _onglet !== HOTE_CLASSE) _ecrire(place, _vues().selecteurHTML(vue, 'VueSimple.choisirVue'));
        tete.append(place);
        return tete;
    }

    /** Ce qui entoure un écran allégé : sa tête et, dans la démarche, « Étape suivante ». */
    function _encadrer(hote) {
        const tete = _teteDesVues('concise', _onglet ? '' : _ecran);
        hote.prepend(tete);
        if (_onglet) return;
        const suite = document.createElement('p');
        suite.className = 'vs-gestes vs-suite';
        tete.after(suite);
        _poserLaSuite();
    }

    /**
     * « Étape suivante », sous la chaîne, toujours à la même place : le seul bouton plein de l'écran. Elle attend que l'étape
     * soit faite, et s'efface tant qu'un formulaire ou une question a déjà son bouton plein. « Tes résultats » se remplit tout
     * le trimestre : la suite y est toujours offerte, pleine dès qu'un résultat est inscrit.
     */
    function _poserLaSuite() {
        const hote = _conteneur(_ecran);
        const place = hote && hote.querySelector('.vs-suite');
        if (!place) return;
        place.replaceChildren();
        const suivante = MOTS.cartes[MOTS.cartes.findIndex((c) => c.ecran === _ecran) + 1];
        const faite = !!_etapesFaites()[_ecran];
        const occupe = !!hote.querySelector('.btn-principal:not(details *):not(.tableau-notation *)');
        if (!suivante || occupe || !(faite || (_ecran === 'resultats' && _groupeActif()))) return;
        const nom = suivante.titre.charAt(0).toLowerCase() + suivante.titre.slice(1);
        _ecrire(place, `<button type="button" class="btn ${faite ? 'btn-principal' : 'btn-neutre'}" data-action="VueSimple.aller" data-param="${esc(suivante.ecran)}">${esc(MOTS.etapeSuivante)} ${esc(nom)}</button>`);
    }

    /* ---------- Les dates du trimestre, sur la page de la classe : le Cadre, allégé ---------- */

    const CHAMPS_DATES = Object.keys(MOTS.dates.champs);

    /** Le bloc des dates. `creation` : il fait partie du formulaire de la classe, « Créer ma classe » l'enregistre. */
    function _datesHTML(creation) {
        const M = MOTS.dates;
        const cadre = (_trimestreActif() && db.getSync(cle('cadreCalendrier'), null)) || {};
        const geste = creation ? '' : ' data-on-change="VueSimple.dateChangee"';
        const champs = CHAMPS_DATES.map((c) => `<div class="groupe-form"><label for="vs-date-${c}">${esc(M.champs[c])}</label>
                <input type="date" id="vs-date-${c}" class="controle-form" value="${esc(cadre[c] || '')}"${geste}></div>`).join('');
        const titre = creation ? `<p class="vs-libelle">${esc(M.titre)}</p>` : `<h3 class="vs-sous-titre">${esc(M.titre)}</h3>`;
        const corps = `${titre}<div class="vs-dates-champs">${champs}</div><p class="vs-note">${esc(M.aide)}</p><div id="vs-dates-retour"></div>`;
        return creation ? `<div class="vs-dates">${corps}</div>` : `<div class="vs-bloc vs-dates">${corps}</div>`;
    }

    /** Les trois dates telles qu'elles sont à l'écran ; null si le bloc n'y est pas. */
    function _datesSaisies() {
        if (!document.getElementById('vs-date-dateDebut')) return null;
        return Object.fromEntries(CHAMPS_DATES.map((c) => [c, document.getElementById('vs-date-' + c).value || '']));
    }

    const _datesEnDesordre = (dates) => {
        const posees = CHAMPS_DATES.map((c) => dates[c]).filter(Boolean);
        return posees.some((d, i) => i > 0 && d < posees[i - 1]);
    };

    function _direDesDates(mot, erreur) {
        _ecrire(document.getElementById('vs-dates-retour'), `<p class="${erreur ? 'vs-erreur' : 'vs-note'}" role="${erreur ? 'alert' : 'status'}">${esc(mot)}</p>`);
    }

    /** La phrase et la chaîne poussent les boutons : elles attendent la fin de l'appui qui a quitté le champ, sinon le clic se perd. */
    async function _direApresLeClic(mot, erreur) {
        const retour = document.getElementById('vs-dates-retour');
        await window.DemarcheCadre.clicFini();
        if (!retour || !retour.isConnected) return;   // le clic a redessiné l'écran
        _direDesDates(mot, erreur);
        if (_onglet === HOTE_CLASSE) window.DemarcheClasse.suivreLaChaine();   // l'écriture des dates est discrète : elle ne s'annonce pas
    }

    /** Une date change : elle s'enregistre, comme au Cadre. Dans le désordre, rien ne s'écrit et l'écran le dit. */
    function dateChangee() {
        const dates = _datesSaisies();
        if (!dates) return;
        const M = MOTS.dates;
        if (_datesEnDesordre(dates)) { _direApresLeClic(M.ordre, true); return; }
        if (!window.enregistrerDatesTrimestreV2(dates)) { _direApresLeClic(M.echec, true); return; }
        _direApresLeClic(CHAMPS_DATES.every((c) => dates[c]) ? M.enregistrees : M.manque);
    }

    /** « Poser les dates », à l'accueil : la page de la classe, le premier champ vide sous le doigt. */
    function poserLesDates() {
        _ouvrirLaConcise('classe');
        const vide = CHAMPS_DATES.map((c) => document.getElementById('vs-date-' + c)).find((n) => n && !n.value);
        if (!vide) return;
        vide.focus({ preventScroll: true });
        vide.scrollIntoView({ block: 'center' });
    }

    /** Le sélecteur a été touché : la vue change sur place et se retient. Depuis « Note finale », le choix ne vaut que pour cette fois. */
    function choisirVue(vue) {
        const concise = vue === 'concise';
        const id = _passage || _onglet || _montre() ? '' : ((document.querySelector('.section.active .sous-section.active') || {}).id || '');
        const ecran = _passage ? _passage.ecran : (_ecranDe(id) || _ecran);
        const dansLaDemarche = !!_passage || (!_onglet && !id);
        if (ecran !== 'note') _vues().choisir(_idComplet(ecran), vue);
        if (!concise) _ouvrirLaDetaillee(ecran, dansLaDemarche);
        else if (dansLaDemarche) _ouvrirLaConcise(ecran);
        else _poserDansLOnglet(ecran);
        window.scrollTo(0, 0);
        const touche = [...document.querySelectorAll('.vc-choix[aria-pressed="true"]')].find((b) => b.offsetParent !== null);
        if (touche) touche.focus({ preventScroll: true });
    }

    /** La vue détaillée d'une étape ; pour la pratique, la fiche de celle du groupe. `dansLaDemarche` : la chaîne l'y suit. */
    function _ouvrirLaDetaillee(ecran, dansLaDemarche) {
        const complet = COMPLETS[ecran];
        _quitterLOnglet();
        if (window.TableauNotation) window.TableauNotation.quitterPresentation();
        _oublierLePassage();
        _ecran = ecran;
        if (dansLaDemarche) _passage = { ecran, cible: complet.join('-'), atteinte: false };
        const pratique = ecran === 'pratique' && _groupeActif() ? _pratiqueDuGroupe(_groupeActif()) : null;
        naviguerVers(complet[0], complet[1]);
        // L'arrivée dans la page des pratiques remet sa liste après 100 ms (navigation.js) : la fiche s'ouvre ensuite, si l'on y est encore.
        if (pratique && typeof window.chargerPratiquePourModif === 'function') setTimeout(() => { if (_alEcran(_idComplet('pratique')) && !_onglet) window.chargerPratiquePourModif(pratique.id); }, 150);
        window.scrollTo(0, 0);
    }

    /** La vue concise, à la place du contenu détaillé de l'onglet : la barre et les sous-onglets restent là. */
    function _poserDansLOnglet(ecran, id = _idComplet(ecran)) {
        const cible = document.getElementById(id);
        const contenu = _conteneur(ecran);
        if (!cible || !contenu) return;
        _quitterLOnglet();
        _oublierLePassage();
        _oublierLesGestes();
        _ecran = ecran;
        _onglet = id;
        const hote = document.createElement('div');
        hote.className = 'section-vue-simple vc-hote';
        hote.append(contenu);
        cible.append(hote);
        cible.classList.add('vc-concise');
        if (ecran === 'resultats') document.getElementById('tableau-notation-hote').replaceChildren();   // un seul tableau à la fois
        RENDUS[ecran]();
    }

    /** « Ta classe » dans l'écran d'une autre démarche (« Mettre ta classe en place », js/demarche-classe.js) : le même écran, les mêmes gestes. */
    const HOTE_CLASSE = 'demarche-classe-liste';
    function poserLaClasse() { _poserDansLOnglet('classe', HOTE_CLASSE); }
    function rendreLaClasse() { if (_onglet === HOTE_CLASSE) _quitterLOnglet(); }

    /** La vue concise quitte l'onglet : son contenu retourne dans sa section, l'écran détaillé reparaît. */
    function _quitterLOnglet() {
        if (!_onglet) return;
        const cible = document.getElementById(_onglet);
        _onglet = null;
        if (_ecran === 'resultats' && window.TableauNotation) window.TableauNotation.quitterPresentation();
        cible.classList.remove('vc-concise');
        document.getElementById('section-simple-' + _ecran).append(_conteneur(_ecran));
        cible.querySelector('.vc-hote').remove();
    }

    function _oublierLePassage() {
        _passage = null;
        // Ses écrans à lui : Suivi › Dépistage pose sa propre tête (js/depistage-vues.js).
        Object.keys(COMPLETS).forEach((e) => document.querySelectorAll(`#${_idComplet(e)} > .vc-tete`).forEach((n) => n.remove()));
    }

    /** La personne vient-elle de toucher un onglet, un sous-onglet ou une carte de « Tes outils » ? (Une carte met 100 ms à ouvrir.) */
    const ENTREES = '.navigation-principale button, .sous-navigation button, #entete-sections-liste button, .auj-to-carte';
    let _entree = null;   // { vise, quand } : l'écran ou l'onglet que ce toucher vise ; tout autre toucher l'oublie
    function _noterLEntree(e) {
        const n = e.target && e.target.closest ? e.target.closest(ENTREES) : null;
        const carte = n && n.closest('.auj-to-case');
        const vise = n && ((carte && carte.dataset.id) || n.dataset.sousOnglet || n.dataset.onglet || n.dataset.param);
        _entree = vise ? { vise, quand: Date.now() } : null;
    }
    const _parUnOnglet = (id) => !!_entree && (id + '-').startsWith(_entree.vise + '-') && Date.now() - _entree.quand < 600
        && !document.body.classList.contains('parcours-actif');

    /**
     * Une sous-section s'affiche. Par un onglet : la dernière vue choisie. Par tout autre chemin (un parcours, un lien vers un
     * réglage) : la vue détaillée, où se trouve ce que ce chemin vise. Le sélecteur y est dans tous les cas.
     */
    function _suivreLaNavigation(id) {
        const ecran = _ecranDe(id);
        const parOnglet = _parUnOnglet(id);
        if (_passage && _passage.atteinte && (id !== _passage.cible || parOnglet)) _oublierLePassage();
        if (_onglet === id && _alEcran(id)) return;   // l'écran se redessine sur place
        _quitterLOnglet();
        if (!ecran || !_aDeuxVues()) { if (!_passage) _oublierLePassage(); return; }
        if (parOnglet && _vues().aOuvrir(id) === 'concise') _poserDansLOnglet(ecran);
        else _coifferLaDetaillee(id);
    }

    /** La vue détaillée reçoit sa tête ; la chaîne aussi, si c'est une étape qui l'a ouverte. */
    function _coifferLaDetaillee(id) {
        const suivi = _passage && _passage.cible === id ? _passage : null;
        if (suivi) suivi.atteinte = true;
        const cible = document.getElementById(id);
        cible.querySelectorAll(':scope > .vc-tete').forEach((n) => n.remove());
        cible.prepend(_teteDesVues('detaillee', suivi ? suivi.ecran : ''));
    }

    /** Une section plate (l'accueil, une étape) s'ouvre sans annoncer de sous-section : l'onglet quitté se remet en place. */
    function _rendreLOngletEnQuittant() {
        if (typeof MutationObserver !== 'function') return;
        const guet = new MutationObserver(() => { if (_onglet && !_alEcran(_onglet)) _quitterLOnglet(); });
        ['calendrier', 'conception', 'evaluations', 'demarche-classe'].map((s) => document.getElementById('section-' + s)).filter(Boolean)
            .forEach((n) => guet.observe(n, { attributes: true, attributeFilter: ['class'] }));
    }

    /** Le tableau des résultats est le même composant dans les deux écrans : l'étape quittée, par quelque chemin que ce soit, le rend. */
    function _rendreLeTableauEnQuittant() {
        const section = document.getElementById('section-simple-resultats');
        if (!section || typeof MutationObserver !== 'function') return;
        new MutationObserver(() => {
            if (!section.classList.contains('active') && window.TableauNotation) window.TableauNotation.quitterPresentation();
        }).observe(section, { attributes: true, attributeFilter: ['class'] });
    }

    /** Le sélecteur de groupe : seulement s'il y a plus d'un groupe, ou aucun d'actif (décidé par Cowork). */
    function _selecteurGroupeHTML() {
        const groupes = _groupes();
        const actif = _groupeActif();
        if (groupes.length < 2 && actif) return '';
        if (!groupes.length) return '';
        const options = groupes.map((g) => {
            const autre = _famille(g) === 'autre';
            const nom = _nomGroupe(g) + (autre ? ` (${MOTS.groupeAutrePratique})` : '');
            return `<option value="${esc(g.id)}"${actif && actif.id === g.id ? ' selected' : ''}>${esc(nom)}</option>`;
        }).join('');
        const vide = actif ? '' : `<option value="" selected>${esc(MOTS.groupeChoisir)}</option>`;
        const mot = groupes.some((g) => _famille(g) === 'autre') ? `<p class="vs-note">${esc(MOTS.groupeMotAutres)}</p>` : '';
        const id = 'vs-select-groupe-' + _ecran;   // un sélecteur par écran : les autres sections restent dans le document
        return `<div class="vs-groupe"><label for="${esc(id)}">${esc(MOTS.groupe)}</label>
            <select id="${esc(id)}" class="controle-form vs-select" data-on-change="VueSimple.changerGroupe">${vide}${options}</select></div>${mot}`;
    }

    async function changerGroupe(el) {
        const id = el && el.value;
        if (!id || typeof changerGroupeCoursActifV2 !== 'function') return;
        _fermerReglage();   // le réglage ouvert est celui de la pratique de l'AUTRE groupe : il ne suit pas
        _miseAJour = null;  // ni la question de mise à jour, ni le formulaire d'une colonne
        _colonne = null;
        _formulaireProduction = false;
        _nouveauGroupe = false;
        _retraitGroupe = null;
        _creationCibles = false;
        _etapeFamille = null;
        _quitterLeResume();
        await changerGroupeCoursActifV2(id);
        _rafraichir();
    }

    function _sansClasseHTML() {
        return `<p class="vs-etat">${esc(MOTS.sansClasse)}</p>
            <p><button type="button" class="btn btn-principal" data-action="VueSimple.aller" data-param="classe">${esc(MOTS.sansClasseLien)}</button></p>`;
    }

    /* ============================== L'AVANCEMENT DES ÉTAPES ============================== */

    /** Les étapes FAITES (amendement 4) : une classe avec au moins un·e étudiant·e ; une pratique choisie ; au
     *  moins un résultat inscrit pour un·e étudiant·e du groupe (au tableau ou sur une cible). « Ta note finale » : les
     *  notes sont rendues finales, la case « Notes finales » de la pratique (29 déc. 2026 ; avant : jamais faite). */
    function _etapesFaites() {
        const groupe = _groupeActif();
        if (!groupe) return {};
        const eleves = _eleves();
        // Les inscriptions sur des cibles se lisent par leur module (`InscriptionsCibles`), jamais à leur clé.
        const magasins = { evaluationsSauvegardees: db.getSync(cle('evaluationsSauvegardees'), null), inscriptions: window.InscriptionsCibles ? window.InscriptionsCibles.lireToutes() : null };
        const porteurs = D().porteursDeResultats(magasins, eleves.map((e) => e.da), []);
        const pratique = _pratiqueDuGroupe(groupe);
        const resultats = Object.keys(porteurs).length > 0;
        return { classe: eleves.length > 0, pratique: !!pratique, resultats, note: resultats && _notesFinales(pratique) };
    }

    const _notesFinales = (pratique) => !!(pratique && pratique.configuration && pratique.configuration.notesFinales === true);

    function _etatDesCartes() {
        const groupe = _groupeActif();
        if (!groupe) return {};
        const n = _eleves().length;
        const pratique = _pratiqueDuGroupe(groupe);
        const famille = _famille(groupe);
        return {
            classe: n ? MOTS.classeCompte(n) : '',
            pratique: pratique ? (_nomDeFamille(pratique, famille) || pratique.nom || '') : ''
        };
    }

    /** Les quatre étapes et leur avancement, pour la démarche « Construire une note » de l'accueil (js/accueil-demarches.js). */
    function etapes() {
        const faites = _etapesFaites();
        const etats = _etatDesCartes();
        return MOTS.cartes.map((c) => ({
            id: c.ecran, titre: c.titre, texte: c.ecran === 'classe' ? MOTS.classeTexteAvecDates : c.texte, etat: etats[c.ecran] || '', faite: !!faites[c.ecran],
            lien: (faites[c.ecran] && c.lienFait) || c.lien
        }));
    }

    /** #1146 : la chaîne des quatre étapes. « Note finale » est l'arrivée ; elle n'est jamais réglée (aucune
     *  trace ne dit qu'elle est faite, amendement 4). Le clic ouvre l'écran de l'étape, comme le bouton de sa carte. */
    function _dessinerChaine(nav, faites, etats, ici) {
        if (!nav || !window.ChaineEtapes) return;
        const maillons = MOTS.cartes.map((c, i) => ({
            id: c.ecran,
            libelle: MOTS.nav[c.ecran],
            info: etats[c.ecran] || '',
            reglee: !!faites[c.ecran],
            ton: c.ecran === 'note' ? 'neutre' : '',   // l'enseignant·e arrête ses notes quand elle ou il veut : rien à signaler
            ouverte: c.ecran === ici,
            arrivee: i === MOTS.cartes.length - 1
        }));
        window.ChaineEtapes.dessiner(nav, maillons, { libelle: MOTS.chaineAccueil, surClic: (ecran) => aller(ecran) });
    }

    /* ============================== CLASSE ============================== */

    function _refuseesHTML(refusees) {
        if (!refusees.length) return '';
        const lignes = refusees.map((r) => `<li><span class="vs-ligne-refusee">${esc(r.ligne)}</span> : ${esc(r.raison)}</li>`).join('');
        return `<div class="vs-refusees" role="status"><p>${esc(MOTS.classeRefusees(refusees.length))}</p><ul>${lignes}</ul></div>`;
    }

    /** Aucune ligne lue : chaque cause UNE fois, avec son nombre et une ligne en exemple, puis ce qui marche. */
    function _causesHTML(refusees) {
        const causes = D().refusParCause(refusees).map((c) => `<li>${esc(MOTS.classeCause(c.nombre, c.raison))}
            ${esc(MOTS.classeCauseExemple)} <span class="vs-ligne-refusee">${esc(c.exemple)}</span></li>`).join('');
        return `<div class="vs-refusees" role="status">${causes ? `<ul>${causes}</ul>` : ''}<p>${esc(MOTS.classeCeQuiMarche)}</p></div>`;
    }

    /** Les lignes mises de côté parce que leur statut dit « Inactif » : nommées, pour qu'aucune ne disparaisse sans le dire. */
    function _inactifsHTML(inactifs) {
        if (!inactifs || !inactifs.length) return '';
        const noms = inactifs.map((f) => `<li>${esc(f.nom)} ${esc(f.prenom)} <span class="vs-ligne-refusee">${esc(f.da)}</span></li>`).join('');
        return `<div class="vs-refusees" data-vs-liste="inactifs" role="status"><p>${esc(MOTS.classeInactifs(inactifs.length))}</p><ul>${noms}</ul></div>`;
    }

    function _champListeHTML(creation) {
        const nomCours = creation ? window.DemarcheCadre.champDuCoursHTML('vs-nom-cours', MOTS.classeNomCours) : '';
        return `${nomCours}${creation ? _datesHTML(true) : ''}<div class="groupe-form"><label for="vs-liste">${esc(MOTS.classeListe)}</label>
                <textarea id="vs-liste" class="controle-form vs-liste" rows="${creation ? 10 : 5}" placeholder="${esc(MOTS.classeExemple)}" spellcheck="false"></textarea></div>
            <div id="vs-classe-retour"></div>
            <p><button type="button" class="btn ${creation ? 'btn-principal' : 'btn-neutre'}" data-action="VueSimple.creerClasse">${esc(creation ? MOTS.classeCreer : MOTS.classeAjouter)}</button></p>`;
    }

    function _rendreClasse(retourHTML) {
        const hote = _conteneur('classe');
        if (!hote) return;
        const groupe = _groupeActif();
        const eleves = groupe ? _eleves() : [];
        const tete = `<h2 class="vs-titre">${esc(MOTS.classeTitre)}</h2>`;
        if (!groupe && _groupes().length) {
            _ecrire(hote, `${tete}${_selecteurGroupeHTML()}`);
            return;
        }
        if (!groupe || _nouveauGroupe) {
            const annuler = groupe ? `<p><button type="button" class="btn btn-neutre" data-action="VueSimple.annulerNouveauGroupe">${esc(MOTS.productionAnnuler)}</button></p>` : '';
            _ecrire(hote, `${tete}${retourHTML || ''}<p class="vs-intro">${esc(MOTS.classeIntro)}</p><div class="vs-bloc">${_champListeHTML(true)}${groupe ? _groupeEssaiHTML() : ''}${annuler}</div>`);
            return;
        }
        const rangees = eleves.map((e) => `<tr><td>${esc(e.da)}</td><td>${esc(e.nom)}</td><td>${esc(e.prenom)}</td></tr>`).join('');
        const colonnes = MOTS.classeColonnes.map((c) => `<th scope="col">${esc(c)}</th>`).join('');
        _ecrire(hote, `${tete}${_selecteurGroupeHTML()}
            <p class="vs-intro">${esc(_nomGroupe(groupe))} · ${esc(MOTS.classeCompte(eleves.length))}</p>
            ${retourHTML || ''}${_datesHTML(false)}${_gestesDuGroupeHTML(groupe)}
            <div class="vs-cadre-table"><table class="vs-table"><thead><tr>${colonnes}</tr></thead><tbody>${rangees}</tbody></table></div>
            <details class="vs-bloc vs-ajout"${eleves.length ? '' : ' open'}><summary>${esc(MOTS.classeAjouterTitre)}</summary>${_champListeHTML(false)}</details>`);
    }

    /** Le trimestre actif, ou celui qu'on a choisi, ou celui de la date de début (à défaut, du jour), créé en coulisse sans horaire et sans congé. */
    function _assurerTrimestre(dateDebut, choisi) {
        const actif = _trimestreActif();
        if (actif) return actif;
        const t = (choisi && D().trimestresOfferts(new Date()).find((x) => x.id === choisi)) || D().trimestreDeLaDate(dateDebut ? new Date(dateDebut + 'T12:00:00') : new Date());
        const existant = (db.getSync('trimestres', []) || []).find((x) => x && x.id === t.id);
        if (!existant && typeof creerTrimestre === 'function') creerTrimestre(t.session, t.annee, true);
        if (typeof changerTrimestreActif === 'function') changerTrimestreActif(t.id);
        return _trimestreActif();
    }

    /** Un nom donné d'office (« Mon cours 2 », « Cours d'essai ») ne dit pas de quel cours il s'agit. */
    const _nomDOffice = (nom) => [MOTS.classeNomCoursDefaut, MOTS.groupeEssaiNom].includes(String(nom || '').replace(/ \d+$/, ''));

    /** @param {string} [coursId] - un cours déjà dans la banque, choisi au menu ; sinon, le cours de ce nom, ou un cours neuf */
    async function _creerGroupe(trimestre, nomCours, coursId) {
        // Un cours déjà nommé ainsi reçoit un groupe de plus (30 déc. 2026) : avant, deux groupes d'un même cours donnaient deux
        // cours homonymes, tous deux « gr. 1 », et chaque production était à créer deux fois.
        const nom = nomCours || MOTS.classeNomCoursDefaut;
        const cours = coursId ? _cours(coursId)
            : (!_nomDOffice(nom) && D().coursDuNom(nom, db.getSync('cours', []) || [])) || await CoursEntite.creer({ nature: 'cours', nomCours: nom });
        if (!cours) return null;
        const enseignants = db.getSync('enseignants', []) || [];
        const gc = D().groupeCoursLeger({
            id: window.genererIdUnique('GC_'), trimestre, cours, groupeNum: D().numeroDuProchainGroupe(cours.id, _groupes()),
            enseignantId: (enseignants[0] && enseignants[0].id) || 'profil', maintenant: new Date().toISOString()
        });
        const ecrit = await window.modifierEtAnnoncer(cle('groupesCours'), (lus) => (lus || []).concat([gc]), [], { geste: MOTS.classeCreer });
        return ecrit ? gc : null;
    }

    async function _inscrire(fiches, groupe) {
        let ajoutes = 0, deja = 0, lu = false;
        await window.modifierEtAnnoncer(cle('groupeEtudiants'), (lus) => {
            lu = true;   // une écriture refusée (trimestre clos) n'appelle pas ce mutateur : ce n'est pas « 0 élève ajouté »
            const etudiants = (lus || []).slice();
            const presents = new Set(etudiants.map((e) => e && String(e.da)));
            ajoutes = 0; deja = 0;
            fiches.forEach((f) => {
                if (presents.has(f.da)) { deja++; return; }
                presents.add(f.da);
                etudiants.push(Object.assign(D().ficheEleve(f, groupe.coursId), { groupe: groupe.groupeNum || D().GROUPE_SIMPLE }));
                ajoutes++;
            });
            return ajoutes ? etudiants : undefined;
        }, [], { geste: MOTS.classeCreer });
        return { ajoutes, deja, ecrit: lu };
    }

    /** Ce que la liste collée ne permet pas de faire : le message à montrer, ou null. */
    function _refusDeLaListe(lecture) {
        if (!lecture.fiches.length) return `<p class="vs-erreur" role="alert">${esc(MOTS.classeAucunLu)}</p>${_causesHTML(lecture.refusees)}${_inactifsHTML(lecture.inactifs)}`;
        if (_demoOuverte()) return `<p class="vs-erreur" role="alert">${esc(MOTS.classeEnDemo)}</p>`;
        return null;
    }

    /** Le groupe né en coulisse : trimestre, cours, groupe ; il devient le groupe actif, avec l'échelle de départ du trimestre. */
    async function _naitreGroupe({ nom, coursId, trimestreId }, dateDebut) {
        const trimestre = _assurerTrimestre(dateDebut, trimestreId);
        const groupe = trimestre ? await _creerGroupe(trimestre, nom, coursId) : null;
        if (!groupe) throw new Error('groupe non créé');
        return groupe;
    }

    /** Un groupe né du nom de son cours, ou d'un cours déjà connu (`saisi` : `DemarcheCadre.coursSaisi`), sans liste : les démarches qui n'ont pas besoin d'étudiant·es commencent ainsi (js/demarche-cadre.js). */
    async function creerLeCours(saisi) {
        if (_demoOuverte()) return false;
        try {
            await _activerGroupeNe(await _naitreGroupe(saisi));
            return true;
        } catch (e) {
            console.error('[Vue simple] cours non créé :', e);
            return false;
        }
    }

    async function _activerGroupeNe(groupe) {
        if (typeof changerGroupeCoursActifV2 === 'function') await changerGroupeCoursActifV2(groupe.id);
        // L'échelle de départ du trimestre (celle que sème la vue étendue) : les standards en ont besoin.
        if (typeof window.assurerEchelleIdmeDeDepart === 'function') await window.assurerEchelleIdmeDeDepart();
        if (typeof peuplerDropdownGroupeCoursActif !== 'function') return;
        try { await peuplerDropdownGroupeCoursActif(); } catch (e) { console.warn('[Vue simple] en-tête non rafraîchi :', e); }
    }

    /** Les personnes de la liste déjà inscrites ce trimestre, dans un autre groupe : nommées, jamais déplacées ni doublées. */
    function _dejaInscrits(fiches) {
        const presents = new Set((_trimestreActif() ? (db.getSync(cle('groupeEtudiants'), []) || []) : []).map((e) => e && String(e.da)));
        return fiches.filter((f) => presents.has(f.da)).map((f) => ({ ligne: `${f.nom} ${f.prenom} ${f.da}`, raison: MOTS.dejaInscrit }));
    }

    /** Le nom de cours d'un groupe créé sans nom : « Mon cours », puis « Mon cours 2 »… (deux groupes ne portent pas le même nom). */
    function _nomCoursParDefaut() {
        return D().nomCoursParDefaut(MOTS.classeNomCoursDefaut, _groupes().map((g) => (_cours(g.coursId) || {}).nomCours));
    }

    /** Le cours choisi au menu ou le nom tapé ; à défaut, pour un groupe qui naît, « Mon cours », « Mon cours 2 »… */
    function _coursDuFormulaire(actif) {
        const saisi = window.DemarcheCadre.coursSaisi('vs-nom-cours');
        return saisi.coursId || saisi.nom || actif ? saisi : { coursId: '', nom: _nomCoursParDefaut() };
    }

    /**
     * « Créer ma classe », « Nouveau groupe » et « Ajouter à ma classe » : la liste collée devient des étudiant·es ; trimestre,
     * cours et groupe naissent en coulisse. Une personne déjà inscrite ce trimestre (dans un autre groupe) n'est ni déplacée
     * ni doublée : la règle de l'import de la vue étendue (`_jugerLignesImportV2`, « Déjà inscrit·e ce trimestre »).
     */
    async function creerClasse() {
        const zone = document.getElementById('vs-liste');
        const retour = document.getElementById('vs-classe-retour');
        const dire = (html) => { if (retour) _ecrire(retour, html); };
        const lecture = D().analyserListeCollee(zone ? zone.value : '');
        const refus = _refusDeLaListe(lecture);
        if (refus) { dire(refus); if (zone) zone.focus(); return; }
        const actif = _nouveauGroupe ? null : _groupeActif();
        const deja = actif ? [] : _dejaInscrits(lecture.fiches);
        if (deja.length === lecture.fiches.length) {
            dire(`<p class="vs-erreur" role="alert">${esc(MOTS.groupeAucunNouveau(MOTS.groupeEssai))}</p>${_refuseesHTML(deja)}`);
            return;
        }
        const dates = actif ? null : _datesSaisies();
        if (dates && _datesEnDesordre(dates)) { _direDesDates(MOTS.dates.ordre, true); return; }
        const saisi = _coursDuFormulaire(actif);
        try {
            const groupe = actif || await _naitreGroupe(saisi, dates && dates.dateDebut);
            if (dates && CHAMPS_DATES.some((c) => dates[c])) window.enregistrerDatesTrimestreV2(dates);
            const r = await _inscrire(lecture.fiches, groupe);
            if (!r.ecrit) throw new Error('élèves non inscrits');
            if (!actif) await _activerGroupeNe(groupe);
            _nouveauGroupe = false;
            const mot = actif ? MOTS.classeAjoutes(r.ajoutes, r.deja) : MOTS.classeCreee(r.ajoutes);
            _rendreClasse(`<p class="vs-succes" role="status">${esc(mot)}</p>${_refuseesHTML(lecture.refusees.concat(deja))}${_inactifsHTML(lecture.inactifs)}`);
        } catch (e) {
            console.error('[Vue simple] classe non créée :', e);
            dire(`<p class="vs-erreur" role="alert">${esc(MOTS.classeEchec)}</p>`);
        }
    }

    /* ---------- PLUSIEURS GROUPES : en créer un autre, retirer un groupe vide ---------- */

    /** « Créer un groupe d'essai », à côté de la liste, quand on crée un AUTRE groupe ; jamais pendant la démonstration. */
    function _groupeEssaiHTML() {
        if (_demoOuverte()) return '';
        return `<div data-vs-classe="essai"><p class="vs-note">${esc(MOTS.groupeEssaiAide)}</p>
            <p><button type="button" class="btn btn-neutre" data-action="VueSimple.creerGroupeEssai">${esc(MOTS.groupeEssai)}</button></p></div>`;
    }

    /**
     * Un groupe d'essai : un cours neuf (« Cours d'essai », puis « Cours d'essai 2 »…), son groupe, quatre personnes
     * fictives (`elevesDEssai` : des DA à lettres, une série libre ce trimestre). Par les chemins de « Nouveau groupe » :
     * rien d'un groupe existant n'est lu pour écrire, sauf les DA pris, pour ne pas les heurter. Il se retire comme tout groupe.
     */
    async function creerGroupeEssai() {
        if (_demoOuverte() || !_groupeActif()) return;
        const retour = document.getElementById('vs-classe-retour');
        try {
            const trimestre = _assurerTrimestre();
            const pris = trimestre ? (db.getSync(cle('groupeEtudiants'), []) || []).map((e) => e && e.da) : [];
            const fiches = D().elevesDEssai(pris);
            const nom = D().nomCoursParDefaut(MOTS.groupeEssaiNom, _groupes().map((g) => (_cours(g.coursId) || {}).nomCours));
            const groupe = await _naitreGroupe({ nom });
            const r = await _inscrire(fiches, groupe);
            if (!r.ecrit || r.ajoutes !== fiches.length) throw new Error('personnes fictives non inscrites');
            await _activerGroupeNe(groupe);
            _nouveauGroupe = false;
            _rendreClasse(`<p class="vs-succes" role="status">${esc(MOTS.groupeEssaiCree(r.ajoutes))}</p>`);
        } catch (e) {
            console.error('[Vue simple] groupe d’essai non créé :', e);
            if (retour) _ecrire(retour, `<p class="vs-erreur" role="alert">${esc(MOTS.classeEchec)}</p>`);
        }
    }

    /** « Nouveau groupe » : à l'écran Classe, ou depuis « Ta pratique » quand le modèle ne change plus (`_modeleFigeHTML`). */
    function nouveauGroupe() {
        if (_ecran !== 'classe') _ouvrirLaConcise('classe');   // l'ouverture referme tout formulaire : le drapeau se pose après
        _nouveauGroupe = true; _retraitGroupe = null; _rendreClasse();
    }
    function annulerNouveauGroupe() { _nouveauGroupe = false; _rendreClasse(); }
    function annulerRetraitGroupe() { _retraitGroupe = null; _rendreClasse(); }

    function _nonVide(v) {
        if (v == null || v === '') return false;
        if (Array.isArray(v)) return v.length > 0;
        return typeof v !== 'object' || Object.keys(v).length > 0;
    }

    /** Le cours de ce groupe sert-il à un AUTRE groupe-cours, dans ce trimestre ou un autre ? Alors ni lui ni ses productions ne partent. */
    function _coursServiAilleurs(groupe) {
        return (db.getSync('trimestres', []) || []).some((t) => t && t.id
            && (db.getSync(t.id + '_groupesCours', []) || []).some((g) => g && g.id !== groupe.id && g.coursId === groupe.coursId));
    }

    /**
     * Ce que le retrait d'un groupe emporterait, et ce qui s'y oppose ; relu à chaque geste et à l'instant de l'écriture.
     * S'y opposent : tout résultat, présence, copie, annotation, intervention… qui nomme un de ses étudiant·es, ou une
     * production de son cours quand ce cours partirait avec lui ; les clés composées du groupe (captures, suivis, dates).
     */
    function _planDuRetrait(groupe) {
        const cours = _cours(groupe.coursId);
        const service = !!(cours && cours.nature === 'service');
        const eleves = D().elevesDuGroupe(groupe, db.getSync(cle('groupeEtudiants'), []) || [], { service });
        const coursPart = !_coursServiAilleurs(groupe);
        const productions = coursPart ? (db.getSync(cle('productions'), []) || []).filter((p) => p && p.coursId === groupe.coursId) : [];
        const magasins = {};
        D().CLES_DE_RESULTATS.forEach((k) => { magasins[k] = db.getSync(cle(k), null); });
        const porteurs = D().porteursDeResultats(magasins, eleves.map((e) => e.da), productions.map((p) => p.id));
        D().PREFIXES_DU_GROUPE.forEach((prefixe) => { if (_nonVide(db.getSync(cle(prefixe + groupe.id), null))) porteurs[prefixe] = 1; });
        return { service, eleves, coursPart, productions, porteurs, porte: Object.keys(porteurs).length > 0 };
    }

    /** « Nouveau groupe », et « Retirer ce groupe » seulement s'il ne porte aucun résultat ; sinon, la ligne qui dit pourquoi. */
    function _gestesDuGroupeHTML(groupe) {
        if (_demoOuverte()) return '';
        const nouveau = `<button type="button" class="btn btn-neutre" data-action="VueSimple.nouveauGroupe">${esc(MOTS.groupeNouveau)}</button>`;
        if (_planDuRetrait(groupe).porte) return `<p class="vs-gestes">${nouveau}</p><p class="vs-note" data-vs-groupe="porte-resultats">${esc(MOTS.groupePorteResultats)}</p>`;
        return `<p class="vs-gestes">${nouveau}<button type="button" class="btn btn-neutre" data-action="VueSimple.retirerGroupe">${esc(MOTS.groupeRetirer)}</button></p>`;
    }

    function _questionRetraitHTML(groupe, plan) {
        return `<div class="vs-question" role="alertdialog"><p>${esc(MOTS.groupeRetirerQuestion(_nomGroupe(groupe), plan.eleves.length))}</p>
            <p class="vs-gestes"><button type="button" class="btn btn-principal" data-action="VueSimple.retirerGroupe">${esc(MOTS.colonneRetirerOui)}</button>
                <button type="button" class="btn btn-neutre" data-action="VueSimple.annulerRetraitGroupe">${esc(MOTS.productionAnnuler)}</button></p></div>`;
    }

    /**
     * « Retirer ce groupe » : SEULEMENT s'il ne porte aucun résultat (`_planDuRetrait`), au second geste, la garde relue à
     * l'instant de l'écriture. Part : le groupe-cours, ses étudiant·es ; et, si son cours ne sert à aucun autre groupe-cours,
     * les colonnes vides de ce cours et la fiche du cours (si plus rien ne la nomme : `recenserDependancesCours`, cours.js).
     * Reste : sa pratique (libre, reprise au prochain choix du même modèle), son échelle, l'horaire. Rien qui porte un
     * résultat n'est jamais effacé (limite de Grégoire, 20 sept. 2026).
     */
    async function retirerGroupe() {
        const groupe = _groupeActif();
        if (!groupe || _demoOuverte()) return;
        const refus = `<p class="vs-erreur" role="alert">${esc(MOTS.groupePorteResultats)}</p>`;
        if (_planDuRetrait(groupe).porte) { _retraitGroupe = null; _rendreClasse(refus); return; }
        if (_retraitGroupe !== groupe.id) { _retraitGroupe = groupe.id; _rendreClasse(_questionRetraitHTML(groupe, _planDuRetrait(groupe))); return; }
        _retraitGroupe = null;
        let plan = null;
        const ecrit = await window.modifierEtAnnoncer(cle('groupesCours'), (lus) => {
            plan = _planDuRetrait(groupe);
            if (plan.porte) return undefined;
            return (lus || []).filter((g) => !g || g.id !== groupe.id);
        }, [], { geste: MOTS.groupeRetirer });
        if (!ecrit) { _rendreClasse(plan && plan.porte ? refus : `<p class="vs-erreur" role="alert">${esc(MOTS.classeEchec)}</p>`); return; }
        await _retirerCeQuiPendait(groupe, plan);
        const reste = _groupes();
        if (typeof changerGroupeCoursActifV2 === 'function') await changerGroupeCoursActifV2(reste.length ? reste[0].id : null);
        if (typeof peuplerDropdownGroupeCoursActif === 'function') {
            try { await peuplerDropdownGroupeCoursActif(); } catch (e) { console.warn('[Vue simple] en-tête non rafraîchi :', e); }
        }
        _rendreClasse(`<p class="vs-succes" role="status">${esc(MOTS.groupeRetire)}</p>`);
    }

    /** Après le groupe-cours : ses étudiant·es ; puis, si son cours part avec lui, ses colonnes vides et sa fiche. */
    async function _retirerCeQuiPendait(groupe, plan) {
        if (plan.eleves.length) {
            await window.modifierEtAnnoncer(cle('groupeEtudiants'), (lus) => {
                const partent = new Set(D().elevesDuGroupe(groupe, lus || [], { service: plan.service }));
                return partent.size ? (lus || []).filter((e) => !partent.has(e)) : undefined;
            }, [], { geste: MOTS.groupeRetirer });
        }
        if (!plan.coursPart) return;
        const ids = plan.productions.map((p) => p.id);
        if (ids.length) {
            await window.modifierEtAnnoncer(cle('productions'), (lues) => {
                if (window.compterEmploisProduction(ids).total > 0) return undefined;   // une colonne pleine reste, avec son cours
                return (lues || []).filter((p) => !p || ids.indexOf(p.id) < 0);
            }, [], { geste: MOTS.groupeRetirer });
        }
        await _retirerLeCoursSiPlusRienNeLeNomme(groupe.coursId);
    }

    /** La fiche du cours né en coulisse part seulement si plus aucune clé ne la nomme (le recensement de la vue étendue). */
    async function _retirerLeCoursSiPlusRienNeLeNomme(coursId) {
        if (typeof recenserDependancesCours !== 'function') return;   // dans le doute, le cours reste
        const recensement = await recenserDependancesCours(coursId);
        if (!recensement.fiches.length || recensement.refs.length) return;
        // 1.290, lot B : un service qui a des dossiers d'aide ou des rencontres garde sa fiche (ils n'auraient plus d'écran).
        if (recensement.dossiersAide && (recensement.dossiersAide.dossiers || recensement.dossiersAide.rencontres)) return;
        await window.modifierEtAnnoncer('cours', (lus) => (lus || []).filter((c) => !c || c.id !== coursId), [], { geste: MOTS.groupeRetirer });
    }

    /* ============================== PRATIQUE ============================== */

    function _modele(id) {
        return (typeof MODELES_PRATIQUES_PREDEFINIS !== 'undefined' && MODELES_PRATIQUES_PREDEFINIS[id]) || null;
    }

    /** L'échelle de départ proposée : celle que l'application sème dans le trimestre, sinon la première qui porte des niveaux. */
    function _echelleDeDepart() {
        const echelles = (db.getSync(cle('echellesTemplates'), []) || []).filter((e) => e && Array.isArray(e.niveaux) && e.niveaux.length);
        return echelles.find((e) => e.id === 'ECHELLE_IDME_DEPART') || echelles[0] || null;
    }

    /**
     * L'échelle que la pratique lit, résolue COMME LE CALCUL la résout (`construireConfigComplete`, registre) : une échelle
     * embarquée dans la pratique passe avant tout ; sinon celle que désigne `configuration.echelleId`, par son identifiant
     * ou par son identifiant d'origine (une échelle importée d'un autre trimestre).
     * @returns {{echelle: ?Object, reglable: boolean}} `reglable` : faux pour une échelle embarquée ou introuvable — la
     *          régler ici écrirait à côté de ce que le calcul lit ; elle se règle en vue étendue.
     */
    function _echelleLue(pratique) {
        const embarquee = pratique && (pratique.echelle || (pratique.config && pratique.config.echelle));
        if (embarquee && !embarquee.introuvable) return { echelle: { niveaux: embarquee.niveaux || [] }, reglable: false };
        const id = pratique && pratique.configuration && pratique.configuration.echelleId;
        if (!id) return { echelle: null, reglable: true };   // aucune échelle encore : le départ proposé, copié au premier réglage
        const echelle = (typeof resoudreModeleParId === 'function') ? resoudreModeleParId('echelle', id)
            : ((db.getSync(cle('echellesTemplates'), []) || []).find((e) => e && (e.id === id || e.idOriginal === id)) || null);
        return { echelle, reglable: !!echelle };
    }

    function _echelleDeLaPratique(pratique) { return _echelleLue(pratique).echelle; }

    /** L'échelle est-elle lue par une AUTRE pratique du trimestre, ou par une production ? (elle n'est alors pas à cette pratique seule) */
    function _echelleLueAilleurs(echelle, pratique) {
        if (!echelle) return false;
        const autres = _pratiques().some((p) => p.id !== pratique.id && p.configuration && p.configuration.echelleId === echelle.id);
        return autres || (db.getSync(cle('productions'), []) || []).some((p) => p && p.echelleId === echelle.id);
    }

    /** Les mots de la règle des standards : ceux de l'assistant et de la fiche (registre, validés le 29 oct. 2026). */
    function _motsRegleStd() {
        const m = (typeof window.motsPoolStd === 'function' && window.motsPoolStd(false)) || {};
        return { meilleurs: m.modeMeilleurs || 'N meilleures productions', recents: m.modeDerniers || 'N dernières productions', tous: m.modeTous || 'Toutes les productions' };
    }

    /* ---------- LE RÉGLAGE : un brouillon, ouvert par « Régler », écrit par « Enregistrer » ---------- */

    let _reglage = null;     // 'regle' | 'niveaux' | 'types' | 'paliers' : le seul réglage ouvert, ou null
    let _brouillon = null;   // ce que le réglage ouvert montre ; rien n'est écrit avant « Enregistrer »

    function _fermerReglage() { _reglage = null; _brouillon = null; }

    /** L'échelle et celles d'où elle a été copiée au réglage (`origines`). */
    function _idsDeLEchelle(echelle) {
        return echelle ? [echelle.id].concat(Array.isArray(echelle.origines) ? echelle.origines : []) : [];
    }

    /** Les productions qui ont LEUR échelle : leurs résultats suivent la leur, pas celle de la pratique. */
    function _colonnesAEchellePropre() {
        return (db.getSync(cle('productions'), []) || []).filter((p) => p && p.echelleId).map((p) => p.id);
    }

    /** Le nombre de résultats du trimestre qui portent cette lettre dans cette échelle (les copies remplacées ne comptent pas). */
    function _compterResultats(echelle) {
        const evaluations = db.getSync(cle('evaluationsSauvegardees'), []) || [];
        // Les résultats saisis AVANT la copie d'une échelle portent encore l'identifiant d'une de ses origines ; ceux d'une
        // colonne qui a SON échelle ne sont pas ceux de la pratique.
        const ids = _idsDeLEchelle(echelle);
        const propres = _colonnesAEchellePropre();
        return (lettre) => evaluations.filter((e) => e && !e.remplaceeParId && ids.indexOf(e.echelleId) >= 0 && propres.indexOf(e.productionId) < 0 && String(e.niveauFinal) === String(lettre)).length;
    }

    /** Le nombre de productions de ce type, dans les cours des groupes qui ont cette pratique. */
    function _compterProductions(pratique) {
        const cours = new Set(_groupes().filter((g) => g.pratiqueId === pratique.id).map((g) => g.coursId));
        const productions = (db.getSync(cle('productions'), []) || []).filter((p) => p && (!p.coursId || cours.has(p.coursId)));
        // Le type ENREGISTRÉ, pas celui du brouillon : un nom changé dans le champ ne fait pas disparaître ses productions du compte.
        const enregistres = (pratique.configuration.typesTravaux || []);
        return (type) => {
            const t = enregistres.find((x) => String(x.id) === String(type.id)) || type;
            return productions.filter((p) => window.productionEstDuType(p, t)).length;
        };
    }

    /** Pour chaque type, les productions qui s'y rattachent (par l'identifiant, ou par le NOM : `productionEstDuType`). */
    function _rattachements(pratique, types) {
        const cours = new Set(_groupes().filter((g) => g.pratiqueId === pratique.id).map((g) => g.coursId));
        const productions = (db.getSync(cle('productions'), []) || []).filter((p) => p && (!p.coursId || cours.has(p.coursId)));
        const carte = {};
        types.forEach((t) => { carte[String(t.id)] = productions.filter((p) => window.productionEstDuType(p, t)).map((p) => p.id).sort().join(','); });
        return carte;
    }

    /**
     * Un nom de type rattache aussi des productions (celles de la vue étendue, dont le type porte ce nom). Renommer ne doit
     * ni en détacher ni en attacher : la note changerait sans qu'on l'ait dit. @returns {?Object} le refus, ou null
     */
    function _refusDesNomsDeTypes(pratique, b) {
        const avant = _rattachements(pratique, pratique.configuration.typesTravaux || []);
        const apres = _rattachements(pratique, b.types.map((t) => ({ id: t.id, nom: String(t.nom).trim() })));
        const ids = (carte, t) => (carte[String(t.id)] || '').split(',').filter(Boolean);
        const enregistre = (t) => (pratique.configuration.typesTravaux || []).find((x) => String(x.id) === String(t.id)) || {};
        // Détacher : des productions tenaient à ce type par son ANCIEN nom. Rattacher : d'autres portent déjà le NOUVEAU.
        const detache = b.types.find((t) => ids(avant, t).some((id) => ids(apres, t).indexOf(id) < 0));
        if (detache) return { refus: 'typeNomGarde', nom: enregistre(detache).nom || '' };
        const rattache = b.types.find((t) => ids(apres, t).some((id) => ids(avant, t).indexOf(id) < 0));
        return rattache ? { refus: 'typeDejaPorte', nom: String(rattache.nom).trim() } : null;
    }

    function _boutonRegler(quoi) {
        return `<button type="button" class="btn btn-neutre vs-regler" data-action="VueSimple.regler" data-param="${esc(quoi)}">${esc(MOTS.regler)}</button>`;
    }

    function _gestesDuReglageHTML() {
        return `<div id="vs-reglage-retour"></div>
            <p class="vs-gestes"><button type="button" class="btn btn-principal" data-action="VueSimple.enregistrerReglage">${esc(MOTS.reglerEnregistrer)}</button>
                <button type="button" class="btn btn-neutre" data-action="VueSimple.annulerReglage">${esc(MOTS.reglerAnnuler)}</button></p>`;
    }

    /** Un bloc de la pratique : son titre, sa valeur lue et « Régler » à côté ; ou, ouvert, son réglage. */
    function _blocHTML(quoi, titre, lectureHTML, reglageHTML, reglable) {
        const ouvert = _reglage === quoi;
        const tete = `<div class="vs-bloc-tete"><h3 class="vs-sous-titre">${esc(titre)}</h3>${(!ouvert && reglable) ? _boutonRegler(quoi) : ''}</div>`;
        return `<div class="vs-bloc" id="vs-bloc-${esc(quoi)}">${tete}${ouvert ? reglageHTML() + _gestesDuReglageHTML() : lectureHTML}</div>`;
    }

    /* ---------- la règle des standards ---------- */

    function _regleLueHTML(pratique) {
        // Une pratique en points où tout compte suit le moteur cumulatif : sa règle se dit avec ses mots.
        const T = window.TableauNotation;
        const phrase = !T ? '' : (pratique.type === 'sommative' ? T.MOTS.reglePoints : T.phraseRegleStd(pratique.configuration, false));
        const autre = _nonReglableHTML(pratique, 'regle');
        const groupe = _groupeActif();
        const colonnes = groupe ? _productionsDuCours(groupe.coursId).filter((x) => x.type !== 'portfolio' && x.type !== 'terminale') : [];
        return `<p class="vs-valeur">${esc(phrase + (groupe ? _combienComptent(groupe, colonnes) : ''))}</p>${autre}`;
    }

    function _regleReglageHTML() {
        const mots = _motsRegleStd();
        const choix = D().REGLES_STD.map((m) => `<label class="vs-choix"><input type="radio" name="vs-regle" value="${esc(m)}"${_brouillon.methode === m ? ' checked' : ''}> ${esc(mots[m])}</label>`).join('');
        return `<fieldset class="vs-regle"><legend class="u-lecteur-ecran">${esc(MOTS.pratiqueRegle)}</legend>${choix}</fieldset>
            <div class="groupe-form vs-nombre"><label for="vs-regle-nombre">${esc(MOTS.regleNombre)}</label>
                <input type="number" id="vs-regle-nombre" class="controle-form" min="1" max="99" value="${esc(String(_brouillon.nombre || ''))}"></div>`;
    }

    /* ---------- la reprise (amendement 4, 29 nov. 2026) ---------- */

    /** La pratique offre-t-elle des reprises ? Ce que la règle de déduction en dit (`hybrideParReprises`), sans seconde lecture. */
    function _repriseOfferte(pratique) {
        const famille = _familleDeduite(pratique);
        return !!(famille && famille.hybrideParReprises);
    }

    /** Les jetons que le moteur résout pour cette pratique, quelle que soit leur forme rangée. */
    function _configJetons(pratique) {
        return typeof window.configJetonsResolueDeLaPratique === 'function' ? window.configJetonsResolueDeLaPratique(pratique) : null;
    }

    /** Une pratique qui cumule lit sa reprise dans sa famille déduite ; « Par standards », dans ses jetons mêmes. */
    function _jetonsDeLaPratique(pratique) {
        const config = _configJetons(pratique);
        const famille = D().familleDeLaPratique(pratique);
        const parCibles = famille === D().FAMILLES.CIBLES, parTaches = famille === D().FAMILLES.SPE;
        const offerte = (parCibles || parTaches) ? !!(config && config.actif && config.reprise.nombre > 0) : _repriseOfferte(pratique);
        return Object.assign(D().jetonsAuBrouillon(config, offerte), { offerte, parCibles, parTaches });
    }

    function _repriseLueHTML(pratique) {
        const J = MOTS.reprise, R = MOTS.repriseCompte;
        const j = _jetonsDeLaPratique(pratique);
        const lignes = [j.delai ? J.delai(Number(j.delai), Number(j.duree)) : '', j.offerte ? (Number(j.nombre) > 0 ? J.comptee(Number(j.nombre)) : J.offerte) : '', j.delai && j.offerte && j.surReprise ? J.surRepriseLu : ''].filter(Boolean);
        // Offerte : le second réglage se lit aussi (« Quel résultat compte après une reprise ? »).
        const compte = j.offerte && !j.parCibles && !j.parTaches ? `<p class="vs-valeur"><span class="vs-libelle">${esc(R.question)}</span> ${esc(R[D().repriseCompte(pratique)])}</p>` : '';
        const standards = j.parCibles ? `<p class="vs-note">${esc(J.standards)}</p>` : (j.parTaches ? _nonReglableHTML(pratique, 'reprise') : '');
        return (lignes.length ? lignes : [J.aucun]).map((l) => `<p class="vs-valeur">${esc(l)}</p>`).join('') + compte + standards;
    }

    /** Un champ de texte : un champ de nombre rend « vide » pour « 2,5 », et vide veut dire « sans compter ». */
    const _champJetonHTML = (id, libelle, aide, valeur) => `<div class="groupe-form vs-nombre vs-jeton"><label for="${id}">${esc(libelle)}</label>
                <input type="text" id="${id}" class="controle-form" maxlength="4" inputmode="numeric" autocomplete="off" value="${esc(valeur)}"${aide ? ` aria-describedby="${id}-aide"` : ''}>
                ${aide ? `<p class="vs-note" id="${id}-aide">${esc(aide)}</p>` : ''}</div>`;

    /** Ce que la pratique deviendrait avec ces jetons, dit avant d'enregistrer. */
    function _deviendraHTML() {
        const pratique = _pratiqueDuGroupe(_groupeActif());
        const reglee = pratique ? D().poserJetons(pratique, _brouillon.jetons, _configJetons(pratique)) : null;
        const devenue = reglee ? _suivreLaFamille(pratique, reglee).devenue : null;
        const mots = devenue ? MOTS.reprise.deviendra[devenue] : null;
        return mots ? `<p class="vs-note vs-deviendra" role="status"><strong>${esc(mots[0])}</strong> ${esc(mots[1])}</p>` : '';
    }

    function _reprisesReglageHTML(j) {
        const R = MOTS.repriseCompte, J = MOTS.reprise;
        const choix = ['meilleur', 'reprise'].map((c) => `<label class="vs-choix"><input type="radio" name="vs-reprise-compte" value="${esc(c)}"${_brouillon.repriseCompte === c ? ' checked' : ''}> ${esc(R[c])}</label>`).join('');
        return `<h4 class="vs-jetons-titre">${esc(J.repriseTitre)}</h4>
            <label class="vs-choix"><input type="checkbox" id="vs-reprise-offerte" data-on-change="VueSimple.jetonsChange"${j.reprise ? ' checked' : ''}> ${esc(MOTS.hybride.reprise)}</label>
            <p class="vs-note vs-sous-choix">${esc(MOTS.hybride.repriseAide)}</p>
            ${j.reprise ? _champJetonHTML('vs-jetons-reprise', J.parEtudiant, J.repriseVide, j.nombre) : ''}
            ${j.parTaches ? (j.reprise ? `<label class="vs-choix"><input type="checkbox" id="vs-jetons-sur-reprise"${j.surReprise ? ' checked' : ''}> ${esc(J.surReprise)}</label>` : '')
                : `${j.reprise ? `<fieldset class="vs-regle"><legend class="vs-libelle">${esc(R.question)}</legend>${choix}</fieldset>` : ''}${_deviendraHTML()}`}`;
    }

    function _repriseReglageHTML() {
        const J = MOTS.reprise;
        const j = _brouillon.jetons;
        const rappel = window.ResumePratique ? window.ResumePratique.rappelHTML(_brouillon.pratiqueId) : '';
        return `<p class="vs-note">${esc(J.aide)}</p>${rappel}
            <h4 class="vs-jetons-titre">${esc(J.delaiTitre)}</h4><p class="vs-note">${esc(J.delaiAide)}</p>
            <div class="vs-jetons-duo">${_champJetonHTML('vs-jetons-delai', J.parEtudiant, J.delaiVide, j.delai)}${_champJetonHTML('vs-jetons-duree', J.duree, '', j.duree)}</div>
            ${j.parCibles ? `<h4 class="vs-jetons-titre">${esc(J.standardsTitre)}</h4><p class="vs-note">${esc(J.standards)}</p>` : _reprisesReglageHTML(j)}
            ${j.parTaches ? '' : `<p class="vs-note">${esc(J.ailleurs)}</p>`}`;
    }

    /** Les champs des jetons, reportés au brouillon. Un champ absent (la reprise non cochée) garde ce qu'il valait. */
    function _lireLesJetons(b) {
        const valeur = (id, avant) => { const n = document.getElementById(id); return n ? n.value : avant; };
        const compte = document.querySelector('input[name="vs-reprise-compte"]:checked');
        const j = b.jetons;
        const lus = { delai: valeur('vs-jetons-delai', j.delai), duree: valeur('vs-jetons-duree', j.duree), nombre: valeur('vs-jetons-reprise', j.nombre) };
        if (!j.parCibles) lus.reprise = !!(document.getElementById('vs-reprise-offerte') || {}).checked;
        const surReprise = document.getElementById('vs-jetons-sur-reprise');
        if (surReprise) lus.surReprise = surReprise.checked;
        return Object.assign({}, b, { jetons: Object.assign({}, j, lus), repriseCompte: compte ? compte.value : b.repriseCompte });
    }

    /** « J'offre une possibilité de reprise » cochée ou décochée : ses réglages paraissent ou se retirent. */
    function jetonsChange() {
        if (_reglage !== 'reprise' || !_brouillon) return;
        _brouillon = _lireLesJetons(_brouillon);
        _rendrePratique();
        const champ = document.getElementById('vs-reprise-offerte');
        if (champ) champ.focus();
    }

    /** Enregistrer les jetons : aucun résultat ni aucune reprise déjà inscrite n'est retiré. Si « Quel résultat compte » change, les cases
     *  qui portent déjà deux résultats sont marquées de nouveau (leurs deux résultats restent). */
    async function _enregistrerLesJetons(pratique, b) {
        const j = b.jetons;
        const seule = j.parCibles || j.parTaches;   // la reprise n'y règle que ses jetons
        const refus = D().refusDesJetons(j) || (!seule && j.reprise && !b.repriseCompte ? { refus: 'repriseCompte' } : null);
        if (refus) return { refus };
        const posee = D().poserJetons(pratique, Object.assign({}, j, j.parCibles ? { reprise: undefined } : {}), _configJetons(pratique));
        const reglee = seule || !j.reprise ? posee : D().poserRepriseCompte(posee, b.repriseCompte);
        const r = await _ecrireReglageQuiPeutChangerLaFamille(pratique, reglee, MOTS.reprise.enregistree, MOTS.reprise.titre);
        if (r.ecrit && !seule && D().repriseCompte(reglee) !== D().repriseCompte(pratique)) _remarquerLesReprises(pratique, D().repriseCompte(reglee));
        return r;
    }

    /* ---------- l'inscription des résultats : en points, ou en niveaux (lot « points », 29 nov. 2026) ---------- */

    /** Les résultats (copies) des groupes qui ont cette pratique : par leur groupe, sinon par leur cours. */
    function _estDeLaPratique(pratique) { return D().estDeLaPratique(pratique, _groupes()); }

    function _aDesResultats(pratique) {
        return (db.getSync(cle('evaluationsSauvegardees'), []) || []).some(_estDeLaPratique(pratique));
    }

    function _inscriptionLueHTML(pratique) {
        const I = MOTS.inscription;
        const figee = _aDesResultats(pratique) ? `<p class="vs-note">${esc(I.figee)}</p>` : '';
        return `<p class="vs-valeur">${esc(D().enPoints(pratique) ? I.points : I.niveaux)}</p>${figee}`;
    }

    function _inscriptionReglageHTML() {
        const I = MOTS.inscription;
        const choix = ['points', 'niveaux'].map((c) => `<label class="vs-choix"><input type="radio" name="vs-inscription" value="${esc(c)}"${_brouillon.inscription === c ? ' checked' : ''}> ${esc(I[c])}</label>`).join('');
        return `<fieldset class="vs-regle"><legend class="vs-libelle">${esc(I.question)}</legend>${choix}</fieldset>`;
    }

    /* ---------- les niveaux ---------- */

    function _niveauxLusHTML(echelle) {
        const niveaux = (echelle && echelle.niveaux) || [];
        if (!niveaux.length) return `<p class="vs-note">${esc(MOTS.niveauxAucun)}</p>`;
        const puces = niveaux.map((n) => `<span class="vs-niveau"><strong>${esc(n.code)}</strong> ${esc(n.nom || '')} <span class="vs-niveau-valeur">${esc(String(n.valeurCalcul != null ? n.valeurCalcul : ''))}</span></span>`).join('');
        return `<p class="vs-niveaux">${puces}</p>`;
    }

    function _niveauxReglageHTML() {
        const dernier = _brouillon.niveaux.length - 1;
        const rangees = _brouillon.niveaux.map((n, i) => `<tr class="vs-niveau-rangee">
                <td><input type="text" class="controle-form vs-n-code" maxlength="3" value="${esc(n.code)}" aria-label="${esc(MOTS.niveauColonnes[0] + ' ' + (i + 1))}"></td>
                <td><input type="text" class="controle-form vs-n-nom" maxlength="40" value="${esc(n.nom)}" aria-label="${esc(MOTS.niveauColonnes[1] + ' ' + (i + 1))}"></td>
                <td><input type="number" class="controle-form vs-n-valeur" min="0" step="any" value="${esc(String(n.valeur))}" aria-label="${esc(MOTS.niveauColonnes[2] + ' ' + (i + 1))}"></td>
                <td class="vs-rangee-gestes">
                    <button type="button" class="btn btn-neutre vs-petit" data-action="VueSimple.niveauGeste" data-param="monter" data-param2="${i}"${i === 0 ? ' disabled' : ''} aria-label="${esc(MOTS.niveauMonter + ' ' + (n.nom || n.code))}">↑</button>
                    <button type="button" class="btn btn-neutre vs-petit" data-action="VueSimple.niveauGeste" data-param="descendre" data-param2="${i}"${i === dernier ? ' disabled' : ''} aria-label="${esc(MOTS.niveauDescendre + ' ' + (n.nom || n.code))}">↓</button>
                    <button type="button" class="btn btn-neutre vs-petit" data-action="VueSimple.niveauGeste" data-param="retirer" data-param2="${i}">${esc(MOTS.niveauRetirer)}</button></td></tr>`).join('');
        const tetes = MOTS.niveauColonnes.map((c) => `<th scope="col">${esc(c)}</th>`).join('');
        return `<p class="vs-note">${esc(MOTS.niveauxAide)}</p>
            <div class="vs-cadre-table"><table class="vs-table vs-reglage"><thead><tr>${tetes}<th scope="col"></th></tr></thead><tbody>${rangees}</tbody></table></div>
            <p class="vs-gestes"><button type="button" class="btn btn-neutre" data-action="VueSimple.niveauGeste" data-param="ajouter">${esc(MOTS.niveauAjouter)}</button></p>`;
    }

    /* ---------- les types et les paliers ---------- */

    function _typesLusHTML(pratique) {
        const types = (pratique.configuration.typesTravaux || []).map((t) => `<span class="vs-niveau"><strong>${esc(t.nom || t.id)}</strong></span>`).join('');
        return `<p class="vs-niveaux">${types}</p>`;
    }

    function _typesReglageHTML() {
        const rangees = _brouillon.types.map((t, i) => `<tr><td><input type="text" class="controle-form vs-type-nom" maxlength="40" value="${esc(t.nom)}" aria-label="${esc(MOTS.typeNom + ' ' + (i + 1))}"></td>
                <td class="vs-rangee-gestes"><button type="button" class="btn btn-neutre vs-petit" data-action="VueSimple.typeGeste" data-param="retirer" data-param2="${i}">${esc(MOTS.typeRetirer)}</button></td></tr>`).join('');
        return `<p class="vs-note">${esc(MOTS.typesAide)}</p>
            <div class="vs-cadre-table"><table class="vs-table vs-reglage"><thead><tr><th scope="col">${esc(MOTS.typeNom)}</th><th scope="col"></th></tr></thead><tbody>${rangees}</tbody></table></div>
            <p class="vs-gestes"><button type="button" class="btn btn-neutre" data-action="VueSimple.typeGeste" data-param="ajouter">${esc(MOTS.typeAjouter)}</button></p>`;
    }

    function _paliersLusHTML(pratique) {
        const c = pratique.configuration || {};
        const nomType = (id) => { const t = (c.typesTravaux || []).find((x) => String(x.id) === String(id)); return t ? (t.nom || id) : id; };
        const lignes = (c.forfaits || []).slice().sort((a, b) => b.note - a.note).map((f) => {
            const exigences = Object.keys(f.travaux || {}).filter((id) => f.travaux[id] > 0).map((id) => `${nomType(id)} : ${f.travaux[id]}`).join(', ');
            return `<li><strong>${esc(f.lettre || '')}</strong> <span class="vs-niveau-valeur">${esc(String(f.note))}</span> · ${esc(exigences || MOTS.palierSansExigence)}</li>`;
        }).join('');
        return `<ul class="vs-paliers-lus">${lignes}</ul>`;
    }

    function _paliersReglageHTML() {
        const types = _brouillon.types;
        const tetes = types.map((t) => `<th scope="col">${esc(t.nom || t.id)}</th>`).join('');
        const rangees = _brouillon.paliers.map((f, i) => {
            const cases = types.map((t) => `<td><input type="number" class="controle-form vs-palier-nombre" min="0" max="99" data-type="${esc(t.id)}" value="${esc(String((f.travaux || {})[t.id] || 0))}" aria-label="${esc((f.lettre || '') + ', ' + (t.nom || t.id))}"></td>`).join('');
            return `<tr class="vs-palier-rangee"><td><input type="text" class="controle-form vs-palier-nom" maxlength="40" value="${esc(f.lettre)}" aria-label="${esc(MOTS.paliersNom + ' ' + (i + 1))}"></td>
                <td><input type="number" class="controle-form vs-palier-note" min="0" step="any" value="${esc(String(f.note))}" aria-label="${esc((f.lettre || '') + ', ' + MOTS.paliersNote)}"></td>${cases}
                <td class="vs-rangee-gestes"><button type="button" class="btn btn-neutre vs-petit" data-action="VueSimple.palierGeste" data-param="retirer" data-param2="${i}">${esc(MOTS.palierRetirer)}</button></td></tr>`;
        }).join('');
        return `<p class="vs-note">${esc(MOTS.paliersAide)}</p>
            <div class="vs-cadre-table"><table class="vs-table vs-reglage vs-paliers"><thead><tr><th scope="col">${esc(MOTS.paliersNom)}</th><th scope="col">${esc(MOTS.paliersNote)}</th>${tetes}<th scope="col"></th></tr></thead><tbody>${rangees}</tbody></table></div>
            <p class="vs-gestes"><button type="button" class="btn btn-neutre" data-action="VueSimple.palierGeste" data-param="ajouter">${esc(MOTS.palierAjouter)}</button></p>`;
    }

    /* ---------- l'écran ---------- */

    /** L'écran des familles (29 nov. 2026) : trois cartes, une étiquette de la même couleur pour les trois, trois lignes à intitulé fixe. */
    /** Le parcours « Choisir ta pratique de notation », offert sous les trois familles : le panneau s'ouvre devant lui, rien n'est lancé. */
    function _versLeParcoursHTML() {
        const A = window.Assistance;
        if (!A || typeof A.voirParcours !== 'function' || !A.estOuvert('pratique')) return '';
        return `<p class="vs-note vs-familles-parcours">${esc(MOTS.familles.parcours)} <button type="button" class="btn btn-neutre" data-action="Assistance.voirParcours" data-param="pratique">${esc(MOTS.familles.parcoursLien)}</button></p>`;
    }

    function _famillesHTML() {
        const F = MOTS.familles;
        const cartes = F.cartes.map((c) => `<li class="vs-etape" data-vs-famille="${esc(c.cle)}">
                <p class="vs-famille-etiquette">${esc(c.etiquette)}</p>
                <h3 class="vs-etape-titre">${esc(c.titre)}</h3>
                <p class="vs-etape-texte">${esc(c.accroche)}</p>
                <dl class="vs-famille-lignes">${c.lignes.map((l, i) => `<div><dt>${esc(F.intitules[i])}</dt><dd>${esc(l)}</dd></div>`).join('')}</dl>
                <button type="button" class="btn btn-principal vs-etape-lien" data-action="VueSimple.choisirFamille" data-param="${esc(c.cle)}">${esc(c.lien)}</button>
            </li>`).join('');
        return `<p class="vs-intro">${esc(F.intro)}</p><p class="vs-intro vs-familles-seuil">${esc(F.seuil)}</p>
            <ul class="vs-etapes vs-etapes--trois">${cartes}</ul>
            <p class="vs-note vs-familles-production">${esc(F.production)}</p>${_versLeParcoursHTML()}${_skillPratiqueHTML()}${window.ResumePratique ? window.ResumePratique.offreHTML() : ''}`;
    }

    /** 21 déc. 2026 (Grégoire, 15 h 27) : le skill d'accompagnement s'offre aussi ici, sous les trois familles, en amont du
     *  choix. Même zone que dans l'accueil de Conception › Pratiques : la section « Pratique » de la bibliothèque IA
     *  (js/skills/bibliotheque-ia.js, 22 déc. 2026), avec son menu quand elle offre plusieurs skills. */
    function _skillPratiqueHTML() {
        const B = window.BibliothequeIA;
        return B && typeof B.zoneHTML === 'function' ? B.zoneHTML('pratique') : '';
    }

    /** Un bouton NEUTRE du design system (fond clair, bordure), plus léger que le bouton plein (amendements 4 et 5). */
    function _retourFamillesHTML() {
        return `<button type="button" class="btn btn-neutre" data-action="VueSimple.retourFamilles">${esc(MOTS.familles.retour)}</button>`;
    }

    /** Après « Choisir l'alternative » : les deux pratiques de la famille, chacune avec son bouton d'avant. */
    function _choixModeleHTML() {
        const cartes = MOTS.modeles.map((m) => `<li class="vs-etape">
                <h3 class="vs-etape-titre">${esc(m.titre)}</h3>
                <p class="vs-etape-texte">${esc(m.texte)}</p>
                <button type="button" class="btn btn-principal vs-etape-lien" data-action="VueSimple.choisirModele" data-param="${esc(m.modele)}">${esc(m.lien)}</button>
            </li>`).join('');
        return `<p class="vs-intro">${esc(MOTS.alternative.intro)}</p><ul class="vs-etapes vs-etapes--deux">${cartes}</ul>
            <p class="vs-note">${esc(MOTS.alternative.denotation)}</p>
            <p class="vs-gestes">${_retourFamillesHTML()}</p>`;
    }

    /* ---------- l'hybride : une reprise, une sélection (29 nov. 2026) ---------- */

    // Lot « points » (29 nov. 2026) : la cumulative et l'hybride naissent EN POINTS, du modèle cumulatif fourni. Une ancienne
    // pratique par niveaux laissée libre (née de `STD-n-meilleurs`) n'est donc jamais reprise par ces deux boutons.
    const MODELE_CUMULATIF = 'SOM-litterature';

    /** La pratique que « Créer » écrirait avec ces choix, sans rien écrire (`id` et dates à poser par l'appelant). */
    function _pratiqueHybrideDe(choix, identite) {
        const modele = _modele(MODELE_CUMULATIF);
        if (!modele) return null;
        const base = D().pratiqueEnPoints(modele, Object.assign({ nom: MOTS.nomsQuiCumulent.hybride, id: 'apercu', maintenant: '' }, identite || {}));
        return D().pratiqueHybride(base, choix);
    }

    /** Sans reprise et sans sélection, la pratique serait cumulative : c'est la RÈGLE DE DÉDUCTION qui le dit, lue sur la
     *  pratique que « Créer » écrirait. Dans le doute (rien ne se déduit), le bouton reste inactif. */
    function _hybrideSeraitCumulative() {
        return _familleQuiCumule(_pratiqueHybrideDe(_hybride)) !== 'hybride';
    }

    /** Avec ces choix, la pratique serait-elle hybride ? (l'écran du résumé collé) */
    const seraitHybride = (choix) => _familleQuiCumule(_pratiqueHybrideDe(choix)) === 'hybride';

    /** Une sélection (« les plus récents », « les meilleurs ») attend son nombre : un entier d'au moins 1 (amendement 4). */
    function _hybrideSansNombre() {
        return _hybride.methode !== 'tous' && !D().nombreRetenuValide(_hybride.nombre);
    }

    /** « Créer » attend : une pratique qui serait hybride, le nombre de la sélection choisie et chaque réponse commune. */
    function _hybrideIncreable() { return _hybrideSeraitCumulative() || _hybrideSansNombre() || !QE().pretes(); }

    /* ---------- les questions communes à la démarche et au parcours (31 déc. 2026 ; js/questions-pratique.js) ---------- */

    const QP = () => window.QuestionsPratique;
    const QE = () => window.QuestionsPratiqueEcran;

    /** Ce que l'écran de l'hybride montre lui-même, dans les mots du catalogue. */
    const _reponsesDeLHybride = (h) => ({ repriseOfferte: h.reprise ? 'oui' : 'non', resultatsQuiComptent: h.methode, nbArtefactsRetenus: h.nombre });
    const _hoteHybride = () => ({ reponses: _reponsesDeLHybride(_hybride) });
    const _hoteCibles = () => ({ cibles: D().etiquettesDepuisLignes((document.getElementById('vs-cibles-lignes') || { value: _lignesDesCibles }).value) });

    /** Un écran à questions s'ouvre : les réponses repartent de rien, sauf les deux seuils du suivi, proposés d'après
     *  l'échelle de la personne (ils ne changent pas la note). */
    function _ouvrirLesQuestions(famille, hote, reponses) {
        const seuils = famille === 'specifications' && typeof window.seuilsDeDepartSpecifications === 'function' ? window.seuilsDeDepartSpecifications() : null;
        QE().commencer(famille, hote, Object.assign(seuils ? { seuilReussiteSpe: String(seuils.reussite), seuilExcellenceSpe: String(seuils.excellence) } : {}, reponses));
    }

    /** Une réponse a changé : les champs que l'hôte montre sont notés, puis l'écran se redessine. */
    function noterEtRedessiner() {
        if (window.ResumePratique && window.ResumePratique.ouvert()) window.ResumePratique.noter();
        _lireHybride();
        _noterLesLignes();
        _rendrePratique();
    }

    /** Le bouton « Créer » de l'écran ouvert suit ce qui manque. */
    function suivreLeBouton() {
        const resume = window.ResumePratique && window.ResumePratique.ouvert();
        const bouton = document.getElementById(resume ? 'vs-resume-creer' : (_etapeFamille === 'hybride' ? 'vs-hybride-creer' : 'vs-reglages-creer'));
        if (bouton) bouton.disabled = resume ? window.ResumePratique.increable() : (_etapeFamille === 'hybride' ? _hybrideIncreable() : !QE().pretes());
    }

    /** La cumulative et « Par spécifications » : leurs questions, puis « Créer ma pratique ». */
    function _reglagesHTML(famille, retourHTML) {
        const R = MOTS.reglages;
        return `<p class="vs-intro">${esc(famille === 'specifications' ? R.introSuivi : R.intro)}</p><div class="vs-bloc" id="vs-bloc-reglages">${QE().html()}
                ${famille === 'specifications' ? `<p class="vs-note">${esc(R.types)}</p>` : ''}<div id="vs-reglage-retour">${retourHTML || ''}</div>
                <p class="vs-gestes"><button type="button" class="btn btn-principal" id="vs-reglages-creer" data-action="VueSimple.creerAvecLesReponses"${QE().pretes() ? '' : ' disabled'}>${esc(R.creer)}</button>
                    ${_retourFamillesHTML()}</p></div>`;
    }

    /** « Créer ma pratique » : rien ne s'écrit tant qu'une réponse manque. */
    async function creerAvecLesReponses() {
        const groupe = _groupeActif();
        const famille = _etapeFamille;
        if (!groupe || _famille(groupe) !== null || (famille !== 'cumulative' && famille !== 'specifications')) return;
        QE().noter();
        if (!QE().pretes()) { _rendrePratique(); return; }
        try {
            await _naitreAvec(famille, QE().reponses());
            _pratiqueNee();
        } catch (e) { _pratiqueNonNee('pratique non créée', e); }
    }

    /** Une pratique neuve, avec ses réponses. L'échelle « de départ » n'est pas désignée : elle naît avec la pratique (`_avecEchelle`). */
    function _naitreAvec(famille, r) {
        if (famille === 'specifications') return _installer(MODELE_SPECIFICATIONS, { nom: _titreDuModele(MODELE_SPECIFICATIONS), ajuster: (p) => QP().poser(p, r) });
        const choix = { reprise: r.repriseOfferte === 'oui', methode: r.resultatsQuiComptent || 'tous', nombre: r.nbArtefactsRetenus };
        return _installer(MODELE_CUMULATIF, { nom: MOTS.nomsQuiCumulent[famille], enPoints: true, ajuster: (p) => _avecLesReponsesDuCumul(famille === 'hybride' ? D().pratiqueHybride(p, choix) : p, r) });
    }

    function _avecLesReponsesDuCumul(pratique, r) {
        const p = QP().poser(D().poserInscription(r.repriseCompte ? D().poserRepriseCompte(pratique, r.repriseCompte) : pratique, r.inscription), r);
        if (r.echelleId && r.echelleId !== QE().DEPART) p.configuration.echelleId = r.echelleId;
        return p;
    }

    /** Le champ du nombre : juste sous le choix sélectionné ; vide au départ (amendement 4). */
    function _hybrideNombreHTML() {
        return `<div class="groupe-form vs-nombre vs-sous-choix" id="vs-hybride-nombre-bloc"><label for="vs-hybride-nombre">${esc(MOTS.regleNombre)}</label>
                    <input type="number" id="vs-hybride-nombre" class="controle-form" min="1" max="99" step="1" inputmode="numeric" data-on-input="VueSimple.hybrideNombre" value="${esc(String(_hybride.nombre == null ? '' : _hybride.nombre))}"></div>`;
    }

    function _hybrideHTML(retourHTML) {
        const H = MOTS.hybride;
        const cumulative = _hybrideSeraitCumulative();
        const choix = H.selections.map((x) => `<label class="vs-choix"><input type="radio" name="vs-hybride-selection" value="${esc(x.methode)}" data-on-change="VueSimple.hybrideChange"${_hybride.methode === x.methode ? ' checked' : ''}> ${esc(x.mot)}</label>`
            + (x.aide ? `<p class="vs-note vs-sous-choix">${esc(x.aide)}</p>` : '')
            + ((x.methode !== 'tous' && _hybride.methode === x.methode) ? _hybrideNombreHTML() : '')).join('');
        return `<p class="vs-intro">${esc(H.intro)}</p>
            <div class="vs-bloc" id="vs-bloc-hybride">
                <label class="vs-choix"><input type="checkbox" id="vs-hybride-reprise" data-on-change="VueSimple.hybrideChange"${_hybride.reprise ? ' checked' : ''}> ${esc(H.reprise)}</label>
                <p class="vs-note vs-sous-choix">${esc(H.repriseAide)}</p>
                <hr class="vs-filet">
                <fieldset class="vs-regle vs-hybride-selections"><legend class="u-lecteur-ecran">${esc(H.titre)}</legend>${choix}</fieldset>
                <p class="vs-note">${esc(H.partsEgales)}</p>
                ${QE().html()}
                <p class="vs-note${cumulative ? '' : ' u-hide'}" id="vs-hybride-cumulative" role="status">${esc(H.cumulative)}</p>
                <div id="vs-reglage-retour">${retourHTML || ''}</div>
                <p class="vs-gestes"><button type="button" class="btn btn-principal" id="vs-hybride-creer" data-action="VueSimple.creerHybride"${_hybrideIncreable() ? ' disabled' : ''}>${esc(H.creer)}</button>
                    ${_retourFamillesHTML()}</p></div>`;
    }

    /** Ce que les champs de l'écran de l'hybride disent, reporté dans `_hybride` (rien n'est écrit). */
    function _lireHybride() {
        const case_ = document.getElementById('vs-hybride-reprise');
        const coche = document.querySelector('input[name="vs-hybride-selection"]:checked');
        const nombre = document.getElementById('vs-hybride-nombre');
        if (!case_ || !_hybride) return;
        _hybride = { reprise: case_.checked, methode: coche ? coche.value : _hybride.methode, nombre: nombre ? nombre.value : _hybride.nombre };
    }

    /** La case ou le choix a bougé : l'écran se redessine (le champ du nombre suit le choix sélectionné, la phrase « ta
     *  pratique est cumulative » et le bouton suivent), et le curseur revient où il était. */
    function hybrideChange(el) {
        if (_etapeFamille !== 'hybride' || !_hybride) return;
        QE().noter();
        _lireHybride();
        _rendrePratique();
        const champ = (el && el.id === 'vs-hybride-reprise') ? document.getElementById('vs-hybride-reprise')
            : Array.from(document.querySelectorAll('input[name="vs-hybride-selection"]')).find((x) => x.value === _hybride.methode);
        if (champ && typeof champ.focus === 'function') champ.focus();
    }

    /** Le nombre s'écrit : seul le bouton suit (l'écran n'est pas redessiné, la frappe continue). */
    function hybrideNombre() {
        if (_etapeFamille !== 'hybride' || !_hybride) return;
        _lireHybride();
        QE().suivre();
    }

    /** Ce que l'écran « Pratique » montre à un groupe SANS pratique : les familles ; puis, la famille choisie, ses pratiques
     *  (alternative) ou ses réglages (hybride) ; ou le champ des cibles (« Par standards »). Rien de ceci n'écrit. */
    function _sansPratiqueHTML(retourHTML) {
        const tete = (titre) => `<h2 class="vs-titre">${esc(titre)}</h2>${_selecteurGroupeHTML()}`;
        if (window.ResumePratique && window.ResumePratique.ouvert()) return tete(window.ResumePratique.titre()) + (retourHTML || '') + window.ResumePratique.html();
        if (_creationCibles) return tete(MOTS.pratiqueTitre) + _creationCiblesHTML(retourHTML);
        if (_etapeFamille === 'alternative') return tete(MOTS.alternative.titre) + (retourHTML || '') + _choixModeleHTML();
        if (_etapeFamille === 'hybride' && _hybride) return tete(MOTS.hybride.titre) + _hybrideHTML(retourHTML);
        if (_etapeFamille === 'cumulative' || _etapeFamille === 'specifications') return tete(MOTS.reglages.titre) + _reglagesHTML(_etapeFamille, retourHTML);
        return tete(MOTS.familles.titre) + (retourHTML || '') + _famillesHTML();
    }

    /* ---------- « Par standards » (21 nov. 2026, à l'essai) ---------- */

    let _lignesDesCibles = '';   // ce que le champ des cibles dit, gardé quand une question redessine l'écran

    function _noterLesLignes() {
        const champ = document.getElementById('vs-cibles-lignes');
        if (champ) _lignesDesCibles = champ.value;
    }

    /** Les cibles ont changé : un champ de poids paraît pour chacune, si les poids diffèrent. */
    function ciblesChange() {
        if (!_creationCibles) return;
        QE().noter();
        _noterLesLignes();
        if (QE().reponses().poidsEgaux === 'non') _rendrePratique();
    }

    /** Le modèle « Par standards » choisi : ses cibles s'écrivent une par ligne, puis « Créer ma pratique ». */
    function _creationCiblesHTML(retourHTML) {
        return `<div class="vs-bloc" id="vs-bloc-creation-cibles"><h3 class="vs-sous-titre">${esc(MOTS.ciblesTitre)}</h3>
            <p class="vs-note">${esc(MOTS.ciblesIntro)}</p>
            <div class="groupe-form"><label for="vs-cibles-lignes">${esc(MOTS.ciblesChamp)}</label>
                <textarea id="vs-cibles-lignes" class="controle-form vs-liste vs-cibles-lignes" rows="6" placeholder="${esc(MOTS.ciblesExemple)}" spellcheck="true" data-on-change="VueSimple.ciblesChange">${esc(_lignesDesCibles)}</textarea></div>
            ${QE().html()}
            <div id="vs-reglage-retour">${retourHTML || ''}</div>
            <p class="vs-gestes"><button type="button" class="btn btn-principal" id="vs-reglages-creer" data-action="VueSimple.creerParStandards"${QE().pretes() ? '' : ' disabled'}>${esc(MOTS.ciblesCreer)}</button>
                <button type="button" class="btn btn-neutre" data-action="VueSimple.annulerCreationCibles">${esc(MOTS.ciblesAnnuler)}</button></p></div>`;
    }

    /** Un mot du tableau des cibles en vue simple (`TableauCibles.MOTS.simple`) : une seule source pour un même texte. */
    function _motDuTableau(cleMot) {
        return (window.TableauCibles && window.TableauCibles.MOTS.simple[cleMot]) || '';
    }

    /** L'ensemble de cibles que la pratique désigne (lecture seule), ou null. */
    function _ensembleDeLaPratique(pratique) {
        const id = pratique && pratique.configuration && pratique.configuration.ensembleCiblesId;
        return (id && window.EnsemblesCibles) ? window.EnsemblesCibles.lireParId(id) : null;
    }

    /** Les critères d'une cible, lus : leur texte, « Critère essentiel » pour ceux qui le sont. Rien s'il n'y en a pas. */
    function _criteresLusHTML(cible) {
        if (!cible.criteres.length) return '';
        const lignes = cible.criteres.map((k) => `<li>${esc(k.texte)}${k.essentiel ? ` <span class="cibles-fiche-essentiel">${esc(MOTS.critereEssentiel)}</span>` : ''}</li>`).join('');
        return `<ul class="vs-criteres-lus">${lignes}</ul>`;
    }

    /** L'énoncé d'une cible, son poids s'il n'est pas celui de toutes, « Cible terminale ». Rien s'il n'y en a pas. */
    function _detailDeLaCibleHTML(c, egaux) {
        const reperes = [egaux ? '' : MOTS.ciblePoidsLu(formaterNombre(c.poids)), c.terminale ? MOTS.cibleTerminale : ''].filter(Boolean).join(' · ');
        return [c.enonce, reperes].filter(Boolean).map((t) => `<p class="vs-note">${esc(t)}</p>`).join('');
    }

    /** L'énoncé, le poids et « Cible terminale » d'une cible, au réglage (31 déc. 2026 : comme dans l'assistant). */
    function _champsDeLaCibleHTML(c, i) {
        return `<div class="vs-cible-champs"><div class="groupe-form vs-q-champ"><label for="vs-cible-enonce-${i}">${esc(MOTS.cibleEnonce)}</label><textarea id="vs-cible-enonce-${i}" class="controle-form" data-champ="enonce" rows="2">${esc(c.enonce)}</textarea></div>
            <div class="groupe-form vs-q-champ"><label for="vs-cible-poids-${i}">${esc(MOTS.ciblePoids)}</label><input type="text" id="vs-cible-poids-${i}" class="controle-form vs-q-nombre" data-champ="poids" inputmode="decimal" maxlength="6" autocomplete="off" value="${esc(c.poids)}"></div>
            <label class="vs-choix"><input type="checkbox" data-champ="terminale"${c.terminale ? ' checked' : ''}> ${esc(MOTS.cibleTerminale)}</label></div>`;
    }

    /** Les cibles, lues : chacune avec ses critères (ceux de la vue étendue compris) et, si elles se règlent ici,
     *  « + Ajouter un critère », qui ouvre le réglage des cibles sur une ligne de critère neuve. */
    function _ciblesLuesHTML(pratique) {
        const ensemble = _ensembleDeLaPratique(pratique);
        if (!ensemble) return `<p class="vs-note">${esc(_motDuTableau('introuvable'))}</p>`;
        const cibles = window.EnsemblesCibles.normaliserCibles(ensemble.cibles);
        const reglable = _reglable(pratique, 'cibles');
        const egaux = D().poidsEgaux(cibles);
        const lignes = cibles.map((c, i) => `<li class="vs-cible-lue" data-cible-id="${esc(c.id)}"><div class="vs-cible-lue-tete"><strong>${esc(c.etiquette)}</strong>`
            + (reglable ? `<button type="button" class="btn btn-neutre vs-petit" data-action="VueSimple.ajouterCritere" data-param="${i}">${esc(MOTS.critereAjouter)}</button>` : '')
            + `</div>${_detailDeLaCibleHTML(c, egaux)}${_criteresLusHTML(c)}</li>`).join('');
        return (cibles.length ? `<ul class="vs-paliers-lus vs-cibles-lues">${lignes}</ul>` : `<p class="vs-note">${esc(MOTS.ciblesAucune)}</p>`)
            + `<p class="vs-note">${esc(MOTS.ciblesEtendue)}</p>`;
    }

    /** Les critères d'une cible au réglage : une ligne par critère (texte, « Critère essentiel », « Retirer ce critère »),
     *  puis « + Ajouter un critère ». */
    function _criteresReglageHTML(c, i) {
        const id = `vs-criteres-${i}`;
        const lignes = (c.criteres || []).map((k, j) => `<li class="vs-critere">
                <input type="text" class="controle-form vs-critere-texte" maxlength="200" value="${esc(k.texte)}" aria-labelledby="${id}">
                <label class="vs-critere-essentiel"><input type="checkbox" class="vs-critere-essentiel-case"${k.essentiel ? ' checked' : ''}><span>${esc(MOTS.critereEssentiel)}</span></label>
                <button type="button" class="btn btn-neutre vs-petit" data-action="VueSimple.critereGeste" data-param="retirer" data-param2="${i}" data-param3="${j}">${esc(MOTS.critereRetirer)}</button></li>`).join('');
        const liste = lignes ? `<span class="vs-libelle" id="${id}">${esc(MOTS.criteresChamp)}</span><ul class="vs-criteres-liste">${lignes}</ul>` : '';
        return `<div class="vs-criteres" data-cible="${i}">${liste}
                <button type="button" class="btn btn-neutre vs-petit" data-action="VueSimple.critereGeste" data-param="ajouter" data-param2="${i}">${esc(MOTS.critereAjouter)}</button></div>`;
    }

    function _ciblesReglageHTML() {
        const rangees = _brouillon.cibles.map((c, i) => `<tr><td><input type="text" class="controle-form vs-cible-nom" maxlength="80" value="${esc(c.etiquette)}" aria-label="${esc(MOTS.cibleNom + ' ' + (i + 1))}"></td>
                <td class="vs-rangee-gestes"><button type="button" class="btn btn-neutre vs-petit" data-action="VueSimple.cibleGeste" data-param="retirer" data-param2="${i}">${esc(MOTS.cibleRetirer)}</button></td></tr>
            <tr class="vs-cible-criteres"><td colspan="2">${_champsDeLaCibleHTML(c, i)}${_criteresReglageHTML(c, i)}</td></tr>`).join('');
        return `<p class="vs-note">${esc(MOTS.ciblesIntro)}</p><p class="vs-note">${esc(MOTS.criteresAide)}</p><p class="vs-note">${esc(MOTS.cibleTerminaleAide)}</p>
            <div class="vs-cadre-table"><table class="vs-table vs-reglage"><thead><tr><th scope="col">${esc(MOTS.cibleNom)}</th><th scope="col"></th></tr></thead><tbody>${rangees}</tbody></table></div>
            <p class="vs-gestes"><button type="button" class="btn btn-neutre" data-action="VueSimple.cibleGeste" data-param="ajouter">${esc(MOTS.cibleAjouter)}</button></p>`;
    }

    /** La note : comment elle se fait ; le second seuil et « Notes finales » réglés en vue étendue, s'ils le sont. */
    function _noteCiblesHTML(pratique) {
        const c = pratique.configuration || {};
        const seuil = (c.doubleSeuil && c.doubleSeuil.actif === true) ? `<p class="vs-note">${esc(MOTS.noteCiblesSeuil)}</p>` : '';
        const finales = c.notesFinales === true ? `<p class="vs-note">${esc(MOTS.noteCiblesFinales)}</p>` : '';
        return `<div class="vs-bloc" id="vs-bloc-note"><div class="vs-bloc-tete"><h3 class="vs-sous-titre">${esc(MOTS.noteCiblesTitre)}</h3></div>
            <p class="vs-valeur">${esc(MOTS.noteCibles)}</p>${seuil}${finales}</div>`;
    }

    /* ---------- la règle du niveau retenu (30 nov. 2026) : « Quels résultats comptent dans la note ? » ---------- */

    /** La règle lue : la réponse choisie et sa description (mots de `NoteCibles.TEXTES_REGLE`, acceptés le 30 nov.). */
    function _retenuLuHTML(pratique) {
        const NC = window.NoteCibles;
        const c = NC.TEXTES_REGLE.choix[NC.lireRegleRetenu(pratique.configuration)];
        // 22 déc. 2026 : la règle de la pratique n'est pas seule quand une cible porte la sienne ou a une jumelle.
        const E = window.EnsemblesCibles;
        const ensemble = (E && pratique.configuration) ? E.lireParId(pratique.configuration.ensembleCiblesId) : null;
        const exceptions = NC.phraseDesExceptions ? NC.phraseDesExceptions(ensemble && ensemble.cibles) : '';
        return `<p class="vs-valeur">${esc(c.libelle)}</p><p class="vs-note">${esc(c.description)}</p>${exceptions ? `<p class="vs-note">${esc(exceptions)}</p>` : ''}`;
    }

    function _retenuReglageHTML() {
        const NC = window.NoteCibles;
        const T = NC.TEXTES_REGLE;
        const choix = [NC.REGLES_RETENU.MEILLEUR, NC.REGLES_RETENU.RECENT].map((v) => `<label class="vs-choix"><input type="radio" name="vs-niveau-retenu" value="${esc(v)}"${_brouillon.niveauRetenu === v ? ' checked' : ''}> ${esc(T.choix[v].libelle)}</label>
            <p class="vs-note vs-sous-choix">${esc(T.choix[v].description)}</p>`).join('');
        return `<fieldset class="vs-regle"><legend class="u-lecteur-ecran">${esc(T.question)}</legend>${choix}</fieldset>`;
    }

    function _blocsCibHTML(pratique) {
        const echelle = _echelleDeLaPratique(pratique);
        return _blocHTML('cibles', MOTS.ciblesTitre, _ciblesLuesHTML(pratique), _ciblesReglageHTML, _reglable(pratique, 'cibles'))
            + _blocHTML('echelle', MOTS.niveauxTitre, _niveauxLusHTML(echelle) + `<p class="vs-note">${esc(MOTS.niveauxCiblesAide)}${_aDesInscriptions(pratique) ? ` ${esc(MOTS.niveauxCiblesFigee)}` : ''}</p>`, () => QE().html(), _reglable(pratique, 'echelle'))
            + (window.NoteCibles ? _blocHTML('retenu', window.NoteCibles.TEXTES_REGLE.question, _retenuLuHTML(pratique), _retenuReglageHTML, _reglable(pratique, 'retenu')) : '')
            + _noteCiblesHTML(pratique)
            + _blocHTML('reprise', MOTS.reprise.titre, _repriseLueHTML(pratique), _repriseReglageHTML, _reglable(pratique, 'reprise'));
    }

    /** Aucun groupe encore : le nom du cours suffit pour préparer sa pratique, la liste viendra dans ce même groupe. */
    function _pratiqueSansGroupeHTML() {
        const C = window.DemarcheCadre;
        return `<p class="vs-intro">${esc(MOTS.pratiqueSansGroupe)}</p><div class="vs-bloc">${C.champDuCoursHTML('vs-pratique-cours')}${C.champDuTrimestreHTML('vs-pratique-cours')}
            <div id="vs-pratique-cours-retour"></div><p class="vs-gestes"><button type="button" class="btn btn-principal" data-action="VueSimple.nommerLeCoursDeLaPratique">${esc(C.MOTS.continuer)}</button></p></div>`;
    }

    async function nommerLeCoursDeLaPratique() {
        const M = window.DemarcheCadre.MOTS;
        const saisi = window.DemarcheCadre.coursSaisi('vs-pratique-cours');
        const refuser = (mot) => _ecrire(document.getElementById('vs-pratique-cours-retour'), `<p class="vs-erreur" role="alert">${esc(mot)}</p>`);
        if (!saisi.nom && !saisi.coursId) { refuser(M.coursVide); document.getElementById('vs-pratique-cours').focus(); return; }
        if (!(await creerLeCours(saisi))) { refuser(M.coursEchec); return; }
        _rendrePratique();
        window.scrollTo(0, 0);
    }

    function _rendrePratique(retourHTML) {
        const hote = _conteneur('pratique');
        if (!hote) return;
        const tete = `<h2 class="vs-titre">${esc(MOTS.pratiqueTitre)}</h2>${_selecteurGroupeHTML()}`;
        const groupe = _groupeActif();
        if (!groupe) { _ecrire(hote, tete + (_groupes().length ? '' : _pratiqueSansGroupeHTML())); return; }
        const famille = _famille(groupe);
        if (famille === null) { _ecrire(hote, _sansPratiqueHTML(retourHTML)); return; }
        if (famille === 'autre') { _ecrire(hote, `${tete}<p class="vs-etat">${esc(_motPratiqueAutre(groupe))}</p>`); return; }
        _ecrire(hote, tete + _pratiqueChoisieHTML(groupe, famille, retourHTML));
    }

    /** Ce que l'écran dit d'une pratique qui ne se suit pas ici. Une cumulative qui n'inscrit pas en points (et qui a une
     *  fiche) : la condition, et le geste pour en sortir tant que l'inscription n'est pas figée. Toute autre : le texte d'avant. */
    function _motPratiqueAutre(groupe) {
        const pratique = _pratiqueDuGroupe(groupe);
        if (!pratique || !D().cumulativeSansPoints(pratique)) return MOTS.pratiqueAutre;
        const I = MOTS.inscription;
        return MOTS.pratiqueSansPoints + (_aDesResultats(pratique) ? '' : ' ' + MOTS.pratiqueSansPointsGeste(I.points, I.titre));
    }

    /** La règle se règle ICI quand ce réglage écrit ce que le calcul lit. Deux blocs (`categories.actif`) : le calcul lit la
     *  règle du bloc Sélection (`categories.selection.regle`), pas celle du portfolio que ce réglage écrirait (mesure du
     *  1er déc. 2026, § 3 I) ; elle se change alors dans la fiche. */
    function _regleReglable(pratique) {
        const categories = pratique.configuration.categories;
        return D().regleStd(pratique).methode !== 'autre' && !(categories && categories.actif);
    }

    const _estDe = (pratique, ...familles) => familles.some((f) => D().FAMILLES[f] === D().familleDeLaPratique(pratique));
    const _REGLABLES = {
        regles: (p) => _estDe(p, 'STD', 'SPE'),
        echelle: (p) => _estDe(p, 'CIBLES') && !_aDesInscriptions(p),
        cibles: (p) => _estDe(p, 'CIBLES') && !!_ensembleDeLaPratique(p),
        retenu: (p) => _estDe(p, 'CIBLES') && !!window.NoteCibles
    };

    /** Ce qui se règle ICI : faux quand le réglage écrirait à côté de ce que le calcul lit (formes de la vue étendue). */
    function _reglable(pratique, quoi) {
        if (!pratique || !pratique.configuration) return false;
        if (quoi === 'regle') return _regleReglable(pratique);
        // La reprise s'écrit dans le bloc plat que la fiche de la vue étendue lit ; des jetons réglés ailleurs passent avant lui.
        if (quoi === 'reprise') return _estDe(pratique, 'STD', 'CIBLES', 'SPE') && !D().jetonsReglesAilleurs(pratique);
        // La façon d'inscrire un résultat ne change plus dès qu'un résultat est inscrit dans un groupe qui a cette pratique.
        if (quoi === 'inscription') return _estDe(pratique, 'STD') && !_aDesResultats(pratique);
        if (quoi === 'niveaux') return _echelleLue(pratique).reglable;
        // Les questions communes (31 déc. 2026), et ce qui n'existe qu'en Par standards : l'échelle tant que rien n'est inscrit, les
        // cibles, la règle du niveau retenu (30 nov. 2026, un réglage que le calcul lit, `NoteCibles`).
        if (_REGLABLES[quoi]) return _REGLABLES[quoi](pratique);
        // Types et paliers : le calcul lit `tableBundles` avant `forfaits` ; une pratique sous cette forme se règle en vue étendue.
        return Array.isArray(pratique.configuration.forfaits) && !Array.isArray(pratique.configuration.tableBundles);
    }

    function _nonReglableHTML(pratique, quoi) {
        return _reglable(pratique, quoi) ? '' : `<p class="vs-note">${esc(MOTS.regleAutre)}</p>`;
    }

    function _blocsStdHTML(pratique) {
        const echelle = _echelleDeLaPratique(pratique) || _echelleDeDepart();
        const points = `<p class="vs-note">${esc(MOTS.niveauxPoints)}</p>`;
        // ↻ 31 déc. 2026 : « L'inscription des résultats » paraît aussi pour la cumulative, qui la demande à sa création ;
        // « Tes niveaux » ne paraît que pour une pratique qui inscrit en niveaux.
        const enPoints = D().enPoints(pratique);
        return _blocHTML('regle', MOTS.pratiqueRegle, _regleLueHTML(pratique), _regleReglageHTML, _reglable(pratique, 'regle'))
            + _blocHTML('reprise', MOTS.reprise.titre, _repriseLueHTML(pratique), _repriseReglageHTML, _reglable(pratique, 'reprise'))
            + _blocReglesHTML(pratique)
            + _blocHTML('inscription', MOTS.inscription.titre, _inscriptionLueHTML(pratique), _inscriptionReglageHTML, _reglable(pratique, 'inscription'))
            + (enPoints ? '' : _blocHTML('niveaux', MOTS.niveauxTitre, points + _niveauxLusHTML(echelle) + _nonReglableHTML(pratique, 'niveaux'), () => points + _niveauxReglageHTML(), _reglable(pratique, 'niveaux')));
    }

    /* ---------- « Les autres règles de ta note » : les questions communes, dans une pratique existante (31 déc. 2026) ---------- */

    const _typeDuCalcul = (pratique) => (D().familleDeLaPratique(pratique) === D().FAMILLES.SPE ? 'specifications' : (String(pratique.configuration.type || pratique.type) === 'sommative' ? 'sommative' : 'standards'));

    /** Les clés que ce réglage montre : celles du type, moins ce que la pratique porte sous une forme que la démarche n'écrit pas. */
    function _clesDesRegles(pratique, type) {
        const parType = (pratique.configuration.typesTravaux || []).some((t) => t && typeof t.seuilAcceptable === 'number');
        return (r) => QP().reglesDuType(type, r).concat(type === 'standards' && (db.getSync(cle('grillesTemplates'), []) || []).length ? ['grilleId'] : [])
            .filter((c) => (c !== 'seuilAcceptabilite' || !parType) && (!/^(?:evaluationAReussir|nomEvalVerrouillee|seuilVerrou|plafondVerrou)$/.test(c) || QP().verrouReglable(pratique)));
    }

    function _blocReglesHTML(pratique) {
        const type = _typeDuCalcul(pratique), r = QP().lire(pratique, type);
        return _blocHTML('regles', MOTS.reglages.autres, QE().lectureHTML(_clesDesRegles(pratique, type)(r), r, type), () => QE().html(), true);
    }

    /** Une réponse inchangée n'écrit rien ; les autres vont aux champs que l'assistant et la fiche écrivent. */
    async function _enregistrerLesRegles(pratique, b) {
        if (!QE().pretes()) return { refus: { refus: 'questionSansReponse' } };
        const r = QE().reponses(), changees = {};
        Object.keys(r).forEach((k) => { if (String(r[k]) !== String(b.ouverture[k] == null ? '' : b.ouverture[k])) changees[k] = r[k]; });
        if (!Object.keys(changees).length) return { inchange: true };
        const verrou = Object.keys(changees).some((k) => /Verrou|AReussir/i.test(k));   // l'évaluation à réussir s'écrit en entier
        const aPoser = verrou ? Object.assign({}, r, changees) : changees;
        if (verrou) Object.keys(aPoser).forEach((k) => { if (!/Verrou|AReussir/i.test(k) && changees[k] === undefined) delete aPoser[k]; });
        return { mot: MOTS.reglages.enregistres, ecrit: !!(await _ecrirePratique(QP().poser(pratique, aPoser), MOTS.reglages.autres)) };
    }

    /** L'échelle d'une pratique par standards, tant qu'aucun niveau n'y est inscrit. */
    async function _enregistrerLEchelle(pratique) {
        if (_aDesInscriptions(pratique)) return { ecrit: false };
        if (!QE().pretes()) return { refus: { refus: 'questionSansReponse' } };
        const r = QE().reponses();
        let id = r.echelleId;
        if (id === QE().DEPART) {
            const echelle = window.EnsemblesCibles.echelleDeDepart(window.genererIdUnique('ECH_'));
            if (!(await window.modifierEtAnnoncer(cle('echellesTemplates'), (lues) => (lues || []).concat([echelle]), [], { geste: MOTS.niveauxTitre }))) return { ecrit: false };
            id = echelle.id;
        }
        const reglee = QP().poser(pratique, { niveauSansDonnee: r.niveauSansDonnee });
        reglee.configuration.echelleId = id;
        return { mot: MOTS.reglages.echelleEnregistree, ecrit: !!(await _ecrirePratique(reglee, MOTS.niveauxTitre)) };
    }

    /** Les questions d'un réglage s'ouvrent sur ce que la pratique fait déjà. */
    function _ouvrirLesQuestionsDuReglage(pratique, quoi) {
        const type = quoi === 'echelle' ? 'cibles' : _typeDuCalcul(pratique);
        const ouverture = QP().lire(pratique, type);
        QE().regler(type, quoi === 'echelle' ? (r) => ['echelleId'].concat(r.echelleId ? ['niveauSansDonnee'] : []) : _clesDesRegles(pratique, type), ouverture);
        return { pratiqueId: pratique.id, ouverture };
    }

    function _blocsSpeHTML(pratique) {
        return _blocReglesHTML(pratique) + _blocHTML('reprise', MOTS.reprise.titre, _repriseLueHTML(pratique), _repriseReglageHTML, _reglable(pratique, 'reprise'))
            + _blocHTML('paliers', MOTS.paliersTitre, _paliersLusHTML(pratique) + _nonReglableHTML(pratique, 'paliers'), _paliersReglageHTML, _reglable(pratique, 'paliers'))
            + _blocHTML('types', MOTS.typesTitre, _typesLusHTML(pratique), _typesReglageHTML, _reglable(pratique, 'types'));
    }

    /** La pratique du groupe : son modèle, puis chaque valeur qui entre dans la note, lue, avec « Régler » à côté. */
    function _pratiqueChoisieHTML(groupe, famille, retourHTML) {
        const pratique = _pratiqueDuGroupe(groupe);
        const std = famille === D().FAMILLES.STD;
        const cib = famille === D().FAMILLES.CIBLES;   // « Par standards » (21 nov. 2026, à l'essai)
        // 29 nov. 2026 : pour une pratique par niveaux, la famille DÉDUITE de ses réglages, puis son nom s'il en diffère.
        const nomFamille = _nomDeFamille(pratique, famille);
        const noms = [nomFamille, pratique.nom].filter((x, i, t) => x && t.indexOf(x) === i).join(' · ');
        // Une pratique importée sous l'ancienne forme (`.config`) se lit en vue étendue, elle ne se règle pas ici.
        const reglable = !!pratique.configuration;
        const blocs = !reglable ? `<p class="vs-note">${esc(MOTS.pratiqueAutre)}</p>` : (cib ? _blocsCibHTML(pratique) : (std ? _blocsStdHTML(pratique) : _blocsSpeHTML(pratique)));
        return `<p class="vs-intro"><span class="vs-libelle">${esc(MOTS.pratiqueModele)}</span> ${esc(noms)}</p>${_modeleFigeHTML(groupe)}
            <div id="vs-pratique-retour">${retourHTML || ''}${_questionMiseAJourHTML()}</div>${reglable ? _reglePartageeHTML(pratique) : ''}${blocs}
            <p class="vs-gestes">${_changerModeleHTML(groupe)}</p>`;
    }

    /** Un réglage est celui de la PRATIQUE : si d'autres groupes l'ont aussi, l'écran le dit avant qu'on l'enregistre. */
    function _reglePartageeHTML(pratique) {
        const n = _groupes().filter((g) => g.pratiqueId === pratique.id).length;
        return n > 1 ? `<p class="vs-note">${esc(MOTS.reglePartagee(n))}</p>` : '';
    }

    /** « Par standards » : le groupe porte-t-il déjà des inscriptions sur les cibles de sa pratique ? */
    function _aDesInscriptions(pratique) {
        const ensemble = _ensembleDeLaPratique(pratique);
        if (!ensemble || !window.InscriptionsCibles) return false;
        return window.InscriptionsCibles.lireToutes().some((e) => e && e.ensembleId === ensemble.id);
    }

    /** Le modèle se change tant que le groupe n'a aucune production, ou aucun résultat si son cours sert aussi à un autre groupe (par standards : aucune inscription sur ses cibles). */
    function _modeleChangeable(groupe) {
        const pratique = _pratiqueDuGroupe(groupe);
        if (pratique && D().familleDeLaPratique(pratique) === D().FAMILLES.CIBLES) return !_aDesInscriptions(pratique);
        // Un cours partagé par deux groupes (30 déc. 2026) : les productions de l'autre n'empêchent pas ce groupe-ci de se raviser.
        return !_productionsDuCours(groupe.coursId).length || (_coursServiAilleurs(groupe) && !_planDuRetrait(groupe).porte);
    }

    /** « Changer de modèle » : offert tant que le modèle se change (`_modeleChangeable`). */
    function _changerModeleHTML(groupe) {
        if (!_modeleChangeable(groupe)) return '';
        return `<button type="button" class="btn btn-neutre" data-action="VueSimple.changerModele">${esc(MOTS.pratiqueChanger)}</button>`;
    }

    /**
     * Le pendant de `_changerModeleHTML` : là où le modèle ne se change plus, la phrase qui le dit et la porte vers un groupe
     * d'essai (« Nouveau groupe », qui mène à l'écran Classe, formulaire ouvert). Le bouton manque pendant la démonstration,
     * comme à l'écran Classe (`_gestesDuGroupeHTML`) : la création y est refusée.
     */
    function _modeleFigeHTML(groupe) {
        if (_modeleChangeable(groupe)) return '';
        const bouton = _demoOuverte() ? ''
            : `<p class="vs-gestes"><button type="button" class="btn btn-neutre" data-action="VueSimple.nouveauGroupe">${esc(MOTS.groupeNouveau)}</button></p>`;
        return `<div class="vs-bloc" data-vs-pratique="figee"><p class="vs-note">${esc(MOTS.pratiqueFigee)}</p>${bouton}</div>`;
    }

    function _apresEcriturePratique() {
        if (window.invaliderCachePratique) window.invaliderCachePratique();
        if (typeof window.calculerEtStockerIndicesCP === 'function') window.calculerEtStockerIndicesCP();
    }

    /* ---------- les gestes du réglage ---------- */

    /** « Régler », depuis l'écran Pratique ou depuis le tableau : ouvre CE réglage, sur l'écran Pratique. */
    function regler(quoi) {
        const groupe = _groupeActif();
        const pratique = _pratiqueDuGroupe(groupe);
        if (['regle', 'reprise', 'inscription', 'niveaux', 'types', 'paliers', 'cibles', 'retenu', 'regles', 'echelle'].indexOf(quoi) < 0 || !_reglable(pratique, quoi)) { _ouvrirLaConcise('pratique'); return; }
        if (_ecran !== 'pratique') _ouvrirLaConcise('pratique');
        _reglage = quoi;
        _brouillon = (quoi === 'regles' || quoi === 'echelle') ? _ouvrirLesQuestionsDuReglage(pratique, quoi)
            : quoi === 'retenu' ? { pratiqueId: pratique.id, niveauRetenu: window.NoteCibles.lireRegleRetenu(pratique.configuration) }
            : quoi === 'cibles'
            ? Object.assign(D().brouillonDesCibles(window.EnsemblesCibles.normaliserCibles(_ensembleDeLaPratique(pratique).cibles)), { pratiqueId: pratique.id })
            : Object.assign(D().brouillonDeLaPratique(pratique, _echelleDeLaPratique(pratique) || _echelleDeDepart()), { jetons: _jetonsDeLaPratique(pratique), repriseCompte: _jetonsDeLaPratique(pratique).offerte ? D().repriseCompte(pratique) : '', inscription: D().enPoints(pratique) ? 'points' : 'niveaux' });
        _rendrePratique();
        const bloc = document.getElementById('vs-bloc-' + quoi);
        const champ = bloc && bloc.querySelector('input');
        if (champ) champ.focus();
        if (bloc && typeof bloc.scrollIntoView === 'function') bloc.scrollIntoView({ block: 'nearest' });
    }

    function annulerReglage() { _fermerReglage(); _rendrePratique(); }

    /** Ce que les champs du réglage ouvert disent, reporté dans le brouillon (avant un geste, avant d'enregistrer). */
    function _lireLeReglage() {
        const b = _brouillon;
        const valeurs = (selecteur) => Array.from(document.querySelectorAll('#vs-bloc-' + _reglage + ' ' + selecteur)).map((el) => el.value);
        if (_reglage === 'regle') {
            const coche = document.querySelector('input[name="vs-regle"]:checked');
            return Object.assign({}, b, { methode: coche ? coche.value : b.methode, nombre: (document.getElementById('vs-regle-nombre') || {}).value });
        }
        if (_reglage === 'regles' || _reglage === 'echelle') { QE().noter(); return b; }
        if (_reglage === 'reprise') return _lireLesJetons(b);
        if (_reglage === 'retenu') {
            const coche = document.querySelector('input[name="vs-niveau-retenu"]:checked');
            return Object.assign({}, b, { niveauRetenu: coche ? coche.value : b.niveauRetenu });
        }
        if (_reglage === 'inscription') {
            const coche = document.querySelector('input[name="vs-inscription"]:checked');
            return Object.assign({}, b, { inscription: coche ? coche.value : b.inscription });
        }
        if (_reglage === 'niveaux') {
            const codes = valeurs('.vs-n-code'), noms = valeurs('.vs-n-nom'), vals = valeurs('.vs-n-valeur');
            return Object.assign({}, b, { niveaux: b.niveaux.map((n, i) => Object.assign({}, n, { code: codes[i], nom: noms[i], valeur: vals[i] })) });
        }
        if (_reglage === 'cibles') {
            const noms = valeurs('.vs-cible-nom');
            const enonces = valeurs('[data-champ="enonce"]'), poids = valeurs('[data-champ="poids"]');
            const terminales = Array.from(document.querySelectorAll('#vs-bloc-cibles [data-champ="terminale"]')).map((el) => el.checked);
            const blocs = document.querySelectorAll('#vs-bloc-cibles .vs-criteres');
            const criteresLus = (c, i) => {
                const lignes = blocs[i] ? Array.from(blocs[i].querySelectorAll('.vs-critere')) : [];
                return (c.criteres || []).map((k, j) => (lignes[j] ? Object.assign({}, k, {
                    texte: lignes[j].querySelector('.vs-critere-texte').value,
                    essentiel: lignes[j].querySelector('.vs-critere-essentiel-case').checked
                }) : k));
            };
            return Object.assign({}, b, { cibles: b.cibles.map((c, i) => Object.assign({}, c, { etiquette: noms[i], enonce: enonces[i], poids: poids[i], terminale: terminales[i], criteres: criteresLus(c, i) })) });
        }
        if (_reglage === 'types') {
            const noms = valeurs('.vs-type-nom');
            return Object.assign({}, b, { types: b.types.map((t, i) => Object.assign({}, t, { nom: noms[i] })) });
        }
        const rangees = Array.from(document.querySelectorAll('#vs-bloc-paliers .vs-palier-rangee'));
        return Object.assign({}, b, { paliers: b.paliers.map((p, i) => {
            const travaux = {};
            rangees[i].querySelectorAll('.vs-palier-nombre').forEach((el) => { travaux[el.dataset.type] = el.value; });
            return Object.assign({}, p, { lettre: rangees[i].querySelector('.vs-palier-nom').value, note: rangees[i].querySelector('.vs-palier-note').value, travaux });
        }) });
    }

    function _direRefus(refus) {
        const dire = MOTS.refus[refus.refus];
        _ecrire(document.getElementById('vs-reglage-retour'), `<p class="vs-erreur" role="alert">${esc(dire ? dire(refus) : '')}</p>`);
    }

    /** Applique un geste au brouillon : il rend un brouillon neuf, ou un refus que l'écran dit (rien n'est effacé, rien n'est écrit). */
    function _geste(resultat) {
        if (resultat && resultat.refus) { _direRefus(resultat); return; }
        _brouillon = resultat;
        _rendrePratique();
    }

    function niveauGeste(quoi, index) {
        if (_reglage !== 'niveaux') return;
        const b = _lireLeReglage();
        const pratique = _pratiqueDuGroupe(_groupeActif());
        _brouillon = b;
        if (quoi === 'ajouter') _geste(D().gestes.niveauAjouter(b));
        else if (quoi === 'monter') _geste(D().gestes.niveauDeplacer(b, index, -1));
        else if (quoi === 'descendre') _geste(D().gestes.niveauDeplacer(b, index, 1));
        else if (quoi === 'retirer') _geste(D().gestes.niveauRetirer(b, index, _compterResultats(_echelleDeLaPratique(pratique))));
    }

    function typeGeste(quoi, index) {
        if (_reglage !== 'types') return;
        const b = _lireLeReglage();
        _brouillon = b;
        if (quoi === 'ajouter') _geste(D().gestes.typeAjouter(b));
        else if (quoi === 'retirer') _geste(D().gestes.typeRetirer(b, index, _compterProductions(_pratiqueDuGroupe(_groupeActif()))));
    }

    function cibleGeste(quoi, index) {
        if (_reglage !== 'cibles') return;
        const b = _lireLeReglage();
        _brouillon = b;
        if (quoi === 'ajouter') {
            _geste(D().gestesCibles.ajouter(b, window.EditeurCibles ? window.EditeurCibles.nouvelId() : window.genererIdUnique('cible_')));
            const champs = document.querySelectorAll('#vs-bloc-cibles .vs-cible-nom');
            if (champs.length) champs[champs.length - 1].focus();
        } else if (quoi === 'retirer') _geste(D().gestesCibles.retirer(b, Number(index)));
    }

    function _idCritere() {
        return (window.EditeurCibles && window.EditeurCibles.nouvelIdCritere) ? window.EditeurCibles.nouvelIdCritere() : window.genererIdUnique('critere_');
    }

    /** Une ligne de critère neuve sous la cible `index`, le curseur dedans. */
    function _ajouterLigneCritere(b, index) {
        _geste(D().gestesCibles.critereAjouter(b, index, _idCritere()));
        const bloc = document.querySelectorAll('#vs-bloc-cibles .vs-criteres')[index];
        const champs = bloc ? bloc.querySelectorAll('.vs-critere-texte') : [];
        if (champs.length) champs[champs.length - 1].focus();
    }

    /** Au réglage des cibles : « + Ajouter un critère » (sous une cible), « Retirer ce critère ». */
    function critereGeste(quoi, index, rang) {
        if (_reglage !== 'cibles') return;
        const b = _lireLeReglage();
        _brouillon = b;
        if (quoi === 'ajouter') _ajouterLigneCritere(b, Number(index));
        else if (quoi === 'retirer') _geste(D().gestesCibles.critereRetirer(b, Number(index), Number(rang)));
    }

    /** Depuis les cibles lues : « + Ajouter un critère » ouvre le réglage des cibles, une ligne de critère neuve sous celle-ci. */
    function ajouterCritere(index) {
        regler('cibles');
        if (_reglage === 'cibles') _ajouterLigneCritere(_brouillon, Number(index));
    }

    /**
     * Les cibles réglées (« Par standards ») : la question de l'assistant avant de retirer une cible qui porte des
     * inscriptions (rien ne s'efface), puis l'ensemble réécrit par son seul écrivain (`EnsemblesCibles.enregistrer`), chaque
     * cible gardée ENTIÈRE (ce que la vue étendue y a réglé), une cible neuve avec le poids de l'assistant.
     */
    async function _enregistrerCibles(pratique, b) {
        const refus = D().refusDesCibles(b.cibles.map((c) => c.etiquette)) || D().refusDesPoids(b.cibles);
        if (refus) return { refus };
        const ensemble = _ensembleDeLaPratique(pratique);
        const nouvelles = D().ciblesReglees(ensemble.cibles, b);
        const IC = window.InscriptionsCibles;
        const q = IC.questionRetraitCibles(IC.ciblesRetireesInscrites(IC.lireToutes(), ensemble.id, ensemble.cibles, nouvelles));
        if (q) {
            const oui = (window.uiDialogues && typeof window.uiDialogues.confirmerAction === 'function')
                ? await window.uiDialogues.confirmerAction({ titre: q.titre, message: q.message, preformate: true, texteConfirmer: q.texteConfirmer, variante: 'danger', classe: 'ui-dialogue--tactile' })
                : window.confirm(q.message);
            if (!oui) return { ecrit: false, renonce: true };
        }
        const ecrit = await window.EnsemblesCibles.enregistrer({ id: ensemble.id, coursId: ensemble.coursId, cibles: nouvelles }, { geste: MOTS.ciblesTitre });
        return { mot: MOTS.ciblesEnregistrees, ecrit: !!ecrit };
    }

    function palierGeste(quoi, index) {
        if (_reglage !== 'paliers') return;
        const b = _lireLeReglage();
        _brouillon = b;
        if (quoi === 'ajouter') _geste(D().gestes.palierAjouter(b));
        else if (quoi === 'retirer') _geste(D().gestes.palierRetirer(b, index));
    }

    async function _ecrirePratique(nouvelle, geste) {
        const ecrit = await window.modifierEtAnnoncer(cle('pratiquesConfigurables'), (lues) => (lues || []).map((p) => (p && p.id === nouvelle.id) ? nouvelle : p), [], { geste });
        if (ecrit) _oublierLeGesteDuTableau();
        return ecrit;
    }

    /**
     * Un geste qui écrit hors des cases du tableau (les points ou le nom d'une production, une colonne ajoutée ou retirée,
     * un réglage de la pratique) vide la mémoire d'« Annuler » (amendement 7, 29 nov. 2026) : « Annuler » ne défait que le
     * dernier geste du tableau, et, touché après un tel geste, il défaisait l'inscription d'avant, par-dessus lui.
     */
    function _oublierLeGesteDuTableau() {
        if (window.TableauNotation && window.TableauNotation.oublierLeDernierGeste) window.TableauNotation.oublierLeDernierGeste();
    }

    /**
     * Les niveaux réglés. L'échelle APPARTIENT à la pratique : née avec elle, elle est réécrite ; sinon (pratique de la vue
     * étendue qui lit une échelle du trimestre), elle est COPIÉE et la pratique lit la copie — l'échelle du trimestre, que
     * d'autres pratiques, des productions ou des grilles peuvent lire, n'est jamais modifiée.
     * Les résultats déjà saisis ne sont pas touchés : ils gardent la valeur écrite à la saisie (règle du tableau).
     */
    async function _enregistrerNiveaux(pratique, b) {
        const echelle = _echelleDeLaPratique(pratique);
        const refus = D().refusDesNiveaux(b, _compterResultats(echelle));
        if (refus) return { refus };
        if (!D().niveauxChanges(echelle, b.niveaux)) return { ecrit: true };
        // Sans échelle encore, le départ proposé sert de base : ses couleurs suivent les niveaux gardés.
        const base = echelle || _echelleDeDepart();
        const r = D().echelleReglee(base, pratique, b.niveaux, { idNeuf: window.genererIdUnique('ECH_'), maintenant: new Date().toISOString(),
            lueAilleurs: !echelle || _echelleLueAilleurs(echelle, pratique) });
        const ecrit = await window.modifierEtAnnoncer(cle('echellesTemplates'), (lues) => {
            const liste = (lues || []).filter((e) => e && e.id !== r.echelle.id);
            return liste.concat([r.echelle]);
        }, [], { geste: MOTS.niveauxTitre });
        if (!ecrit) return { ecrit: false };
        if (r.copiee) {
            const nouvelle = JSON.parse(JSON.stringify(pratique));
            nouvelle.configuration.echelleId = r.echelle.id;
            if (!(await _ecrirePratique(nouvelle, MOTS.niveauxTitre))) return { ecrit: false };
        }
        return { ecrit: true, lot: _lotAMettreAJour(pratique, r.echelle) };
    }

    /** Les résultats saisis au tableau avec une ancienne valeur, dans TOUS les groupes qui ont cette pratique. */
    function _lotAMettreAJour(pratique, echelle) {
        const groupes = _groupes().filter((g) => g.pratiqueId === pratique.id);
        return D().resultatsAMettreAJour(db.getSync(cle('evaluationsSauvegardees'), []) || [], {
            idsEchelle: _idsDeLEchelle(echelle), niveaux: echelle.niveaux, colonnesAEchellePropre: _colonnesAEchellePropre(),
            groupes: groupes.map((g) => g.id), cours: groupes.map((g) => g.coursId)
        });
    }

    function _questionMiseAJourHTML() {
        if (!_miseAJour) return '';
        const plusieurs = _miseAJour.groupes > 1 ? ` ${MOTS.majGroupes(_miseAJour.groupes)}` : '';
        return `<div class="vs-question" role="alertdialog" aria-labelledby="vs-question-texte">
            <p id="vs-question-texte">${esc(MOTS.majQuestion(_miseAJour.lot.length) + plusieurs)}</p>
            <p class="vs-gestes"><button type="button" class="btn btn-principal" data-action="VueSimple.mettreAJour">${esc(MOTS.majOui)}</button>
                <button type="button" class="btn btn-neutre" data-action="VueSimple.garderValeurs">${esc(MOTS.majNon)}</button></p></div>`;
    }

    /**
     * « Mettre à jour » : chaque résultat du lot prend la valeur d'aujourd'hui de son niveau. Rien d'autre n'est écrit : le
     * niveau inscrit reste, aucun résultat n'est créé ni effacé, aucune copie évaluée avec une grille n'est touchée. Le lot
     * devient le dernier geste du tableau : « Annuler » le défait en entier.
     */
    async function mettreAJour() {
        if (!_miseAJour) return;
        const lot = _miseAJour.lot;
        const groupesDuLot = _miseAJour.idsGroupes || [];
        const stock = db.getSync(cle('evaluationsSauvegardees'), []) || [];
        const apres = D().appliquerMiseAJour(stock, lot);
        const n = apres.filter((e, i) => e !== stock[i]).length;   // ce qui est réellement écrit (un résultat changé depuis le compte est épargné)
        const ecrit = sauvegarderDonneesSelonMode('evaluationsSauvegardees', apres, { geste: MOTS.majOui }) === true;
        _miseAJour = null;
        if (ecrit) {
            if (window.TableauNotation) window.TableauNotation.noterGesteLot(lot, groupesDuLot);
            window._moyennesQualifies = null;
            window._moyennesToutes = null;
            _apresEcriturePratique();
        }
        _rendrePratique(ecrit ? `<p class="vs-succes" role="status">${esc(MOTS.majFaite(n))}</p>` : `<p class="vs-erreur" role="alert">${esc(MOTS.pratiqueEchec)}</p>`);
    }

    /** « Garder les anciennes valeurs » : l'état d'aujourd'hui (le signe « ≠ » sur ces cases, ressaisir pour prendre la valeur). */
    function garderValeurs() { _miseAJour = null; _rendrePratique(); }

    /** Le réglage « Quel résultat compte après une reprise ? » a changé : les cases à deux résultats des groupes qui ont
     *  cette pratique sont marquées de nouveau. Aucune copie n'est créée ni retirée. */
    function remarquerLesReprises(pratique, compte) { _remarquerLesReprises(pratique, compte); _apresEcriturePratique(); _oublierLeGesteDuTableau(); }

    function _remarquerLesReprises(pratique, compte) {
        const stock = db.getSync(cle('evaluationsSauvegardees'), []) || [];
        const r = window.TableauNotationDonnees.remarquerLesPaires(stock, _estDeLaPratique(pratique), compte);
        if (!r.paires) return;
        if (sauvegarderDonneesSelonMode('evaluationsSauvegardees', r.evaluations, { geste: MOTS.reprise.titre }) !== true) return;
        window._moyennesQualifies = null;
        window._moyennesToutes = null;
    }

    /**
     * La règle du niveau retenu (30 nov. 2026). Inchangée : rien n'est écrit (une pratique qui ne porte pas le réglage reste
     * sans lui). Changée : la question de la fiche (`confirmerChangementRegleRetenu`, le compte par le calcul) ; « Garder la
     * règle actuelle » n'écrit rien et laisse le réglage ouvert.
     */
    async function _enregistrerRegleRetenu(pratique, b) {
        const NC = window.NoteCibles;
        if (b.niveauRetenu === NC.lireRegleRetenu(pratique.configuration)) return { inchange: true };
        const ok = typeof window.confirmerChangementRegleRetenu === 'function'
            ? await window.confirmerChangementRegleRetenu(pratique.configuration, b.niveauRetenu, { classe: 'ui-dialogue--tactile' }) : true;
        if (!ok) return { renonce: true };
        const reglee = Object.assign({}, pratique, { configuration: Object.assign({}, pratique.configuration, { niveauRetenu: b.niveauRetenu }) });
        return { mot: MOTS.regleEnregistree, ecrit: !!(await _ecrirePratique(reglee, MOTS.regleEnregistree)) };
    }

    /** Les réglages qui ont leur propre écrivain. */
    const _ENREGISTRER = { regles: _enregistrerLesRegles, echelle: _enregistrerLEchelle, retenu: _enregistrerRegleRetenu, cibles: _enregistrerCibles, reprise: _enregistrerLesJetons };

    async function _enregistrerLeReglage(pratique, b) {
        if (_ENREGISTRER[_reglage]) return _ENREGISTRER[_reglage](pratique, b);
        if (_reglage === 'niveaux') return Object.assign({ mot: MOTS.niveauxEnregistres }, await _enregistrerNiveaux(pratique, b));
        if (_reglage === 'inscription') {
            if (_aDesResultats(pratique)) return { ecrit: false };
            const reglee = await _avecEchelle(D().poserInscription(pratique, b.inscription));
            return _ecrireReglageQuiPeutChangerLaFamille(pratique, reglee, MOTS.inscription.enregistree, MOTS.inscription.titre);
        }
        if (_reglage === 'regle') {
            // En points, le type que le calcul suit dépend de la règle (cumulatif quand tout compte, par niveaux quand
            // elle retient : les résultats retenus y comptent selon leurs points depuis le 7 déc. 2026) ; en niveaux, rien ne change.
            if (b.methode !== 'tous' && !D().nombreRetenuValide(b.nombre)) return { refus: { refus: 'nombreRetenu' } };
            const regle = { methode: b.methode, nombre: b.nombre };
            const reglee = await _avecEchelle(D().enPoints(pratique) ? D().poserRegleEnPoints(pratique, regle) : D().poserRegleStd(pratique, regle));
            return _ecrireReglageQuiPeutChangerLaFamille(pratique, reglee, MOTS.regleEnregistree, MOTS.pratiqueRegle);
        }
        const refus = D().refusDesSpecifications(b) || _refusDesNomsDeTypes(pratique, b);
        if (refus) return { refus };
        const mot = _reglage === 'types' ? MOTS.typesEnregistres : MOTS.paliersEnregistres;
        return { mot, ecrit: !!(await _ecrirePratique(D().poserSpecifications(pratique, b), mot)) };
    }

    /** « Enregistrer » du réglage ouvert : ce réglage-là s'écrit, les autres valeurs de la pratique ne bougent pas. */
    async function enregistrerReglage() {
        const pratique = _pratiqueDuGroupe(_groupeActif());
        if (!pratique || !_reglage || !_brouillon) return;
        // Le brouillon est celui d'UNE pratique : il ne s'écrit jamais dans une autre (groupe changé, modèle changé).
        if (_brouillon.pratiqueId !== pratique.id || !_reglable(pratique, _reglage)) { _fermerReglage(); _rendrePratique(); return; }
        _brouillon = _lireLeReglage();
        const r = await _enregistrerLeReglage(pratique, _brouillon);
        if (r.refus) { _direRefus(r.refus); return; }
        if (r.renonce) { _rendrePratique(); return; }   // « Par standards » : la question du retrait, refusée — rien n'est écrit, le réglage reste ouvert
        if (r.inchange) { _fermerReglage(); _rendrePratique(); return; }   // la règle du niveau retenu, inchangée : rien n'est écrit
        if (r.ecrit) { _apresEcriturePratique(); _fermerReglage(); _oublierLeGesteDuTableau(); }   // un réglage des niveaux n'écrit pas toujours la pratique
        const groupesDeLaPratique = _groupes().filter((g) => g.pratiqueId === pratique.id).map((g) => g.id);
        _miseAJour = (r.ecrit && r.lot && r.lot.length) ? { lot: r.lot, groupes: groupesDeLaPratique.length, idsGroupes: groupesDeLaPratique } : null;
        _rendrePratique(r.ecrit ? `<p class="vs-succes" role="status">${esc(r.mot)}</p>` : `<p class="vs-erreur" role="alert">${esc(MOTS.pratiqueEchec)}</p>`);
    }

    /* ---------- le modèle ---------- */

    /** Une pratique déjà installée de ce modèle, qu'aucun groupe n'emploie (laissée par « Changer de modèle ») : on la reprend. */
    /** `convient` (29 nov. 2026) : deux boutons installent le modèle par niveaux ; chacun ne reprend qu'une pratique libre que
     *  la règle de déduction lit de SA famille. Rien n'est écrit dans la pratique reprise. */
    function _pratiqueLibreDuModele(idModele, convient) {
        const prises = new Set(_groupes().map((g) => g.pratiqueId).filter(Boolean));
        return _pratiques().find((p) => p.inspireDe && p.inspireDe.sourceId === idModele && p.dansBibliotheque !== false && !prises.has(p.id)
            && (!convient || convient(p))) || null;
    }

    /**
     * L'échelle qui naît avec une pratique par standards : une copie de l'échelle de départ, à elle (« Mes niveaux »). Ses
     * niveaux sont un départ proposé, que l'enseignant·e règle ; aucune autre pratique ne la lit.
     */
    async function _naitreEchelle(pratique) {
        if (typeof window.assurerEchelleIdmeDeDepart === 'function') await window.assurerEchelleIdmeDeDepart();
        const depart = _echelleDeDepart();
        if (!depart) return null;
        const niveaux = D().brouillonDeLaPratique(pratique, depart).niveaux;
        const r = D().echelleReglee(depart, pratique, niveaux, { idNeuf: window.genererIdUnique('ECH_'), maintenant: new Date().toISOString(), naissance: true });
        const ecrit = await window.modifierEtAnnoncer(cle('echellesTemplates'), (lues) => (lues || []).concat([r.echelle]), [], { geste: MOTS.pratiqueTitre });
        return ecrit ? r.echelle : null;
    }

    const MODELE_PAR_STANDARDS = 'par-standards';

    /**
     * « Par standards » (21 nov. 2026, à l'essai) : une pratique déjà née de ce modèle, qu'aucun groupe n'emploie (laissée
     * par « Changer de modèle »), est reprise telle quelle ; sinon, l'écran demande les cibles, une par ligne.
     */
    async function _choisirParStandards(groupe) {
        const libre = _pratiqueLibreDuModele(MODELE_PAR_STANDARDS);
        if (libre) { await window.PratiqueManager.changerPratiqueActive(libre.id); _etapeFamille = null; _rendrePratique(); return; }
        _creationCibles = true;
        _lignesDesCibles = '';
        _ouvrirLesQuestions('standards', _hoteCibles);
        _rendrePratique();
        const champ = document.getElementById('vs-cibles-lignes');
        if (champ) champ.focus();
    }

    function annulerCreationCibles() { _creationCibles = false; _rendrePratique(); }

    /**
     * « Créer ma pratique » : les chemins de l'assistant, dans son ordre — l'échelle de départ (cinq niveaux, celle de
     * l'assistant), l'ensemble de cibles (`EnsemblesCibles.enregistrer`, son seul écrivain), puis la pratique, de la forme que
     * l'assistant écrit (famille `cibles`, méthode `niveaux_par_cible`, le niveau « sans donnée » de l'échelle de départ ; ni
     * double seuil, ni « Notes finales »), assignée au groupe actif. Chaque ligne devient une cible : poids égaux, aucun
     * critère, aucune cible terminale, énoncé vide.
     */
    async function creerParStandards() {
        const groupe = _groupeActif();
        if (!groupe || _famille(groupe) !== null || !window.EnsemblesCibles) return;
        QE().noter();
        _noterLesLignes();
        const etiquettes = D().etiquettesDepuisLignes(_lignesDesCibles);
        const refus = D().refusDesCibles(etiquettes) || (QE().pretes() ? null : { refus: 'questionSansReponse' });
        if (refus) { _direRefus(refus); return; }
        try {
            await _naitreParStandards(groupe, D().ciblesNeuves(etiquettes, _idDeCible), QE().reponses());
            _pratiqueNee();
        } catch (e) { _pratiqueNonNee('pratique par standards non créée', e); }
    }

    const _idDeCible = () => (window.EditeurCibles ? window.EditeurCibles.nouvelId() : window.genererIdUnique('cible_'));

    /** Les poids écrits, ou un poids égal pour toutes. */
    const _avecLesPoids = (cibles, r) => cibles.map((c, i) => Object.assign({}, c, { poids: r.poidsEgaux === 'non' ? D().poidsLu(r.poidsCibles[i]) : 1 }));

    /** @param {Object} r - les réponses : une échelle déjà à elle ou à lui (`echelleId`), ou celle de départ, qui naît alors. */
    async function _naitreParStandards(groupe, ciblesSansPoids, r) {
        const cibles = _avecLesPoids(ciblesSansPoids, r);
        const echelleChoisie = r.echelleId === QE().DEPART ? null : { id: r.echelleId };
        const EC = window.EnsemblesCibles;
        const maintenant = new Date().toISOString();
        const echelle = echelleChoisie || EC.echelleDeDepart(window.genererIdUnique('ECH_'));
        if (!echelleChoisie && !(await window.modifierEtAnnoncer(cle('echellesTemplates'), (lues) => (lues || []).concat([echelle]), [], { geste: MOTS.pratiqueTitre }))) throw new Error('échelle non écrite');
        const ensembleId = window.genererIdUnique('ENSC_');
        if (!(await EC.enregistrer({ id: ensembleId, coursId: groupe.coursId || null, cibles }, { geste: MOTS.ciblesTitre }))) throw new Error('cibles non écrites');
        const titre = (MOTS.modeles.find((m) => m.modele === MODELE_PAR_STANDARDS) || {}).titre;
        const pratique = QP().poser({
            id: window.genererIdUnique('PRAT_'), nom: titre, description: '', type: D().FAMILLES.CIBLES, pratiques: ['CIB'],
            inspireDe: { sourceId: MODELE_PAR_STANDARDS, nom: titre }, dansBibliotheque: true, dateAjout: maintenant, dateCreation: maintenant,
            calcul_note: { methode: 'niveaux_par_cible' },
            configuration: { type: D().FAMILLES.CIBLES, ensembleCiblesId: ensembleId, echelleId: echelle.id }
        }, { niveauSansDonnee: r.niveauSansDonnee, niveauRetenuCibles: r.niveauRetenuCibles });
        if (!(await window.modifierEtAnnoncer(cle('pratiquesConfigurables'), (lues) => (lues || []).concat([pratique]), [], { geste: MOTS.pratiqueTitre }))) throw new Error('pratique non écrite');
        await window.PratiqueManager.changerPratiqueActive(pratique.id);
    }

    /** La pratique vient de naître : l'écran la montre. */
    function _pratiqueNee(retourHTML) {
        _creationCibles = false;
        _etapeFamille = null;
        _hybride = null;
        _apresEcriturePratique();
        _rendrePratique(retourHTML);
    }

    function _pratiqueNonNee(quoi, e) {
        console.error(`[Vue simple] ${quoi} :`, e);
        _rendrePratique(`<p class="vs-erreur" role="alert">${esc(MOTS.pratiqueEchec)}</p>`);
    }

    /**
     * La pratique que le résumé collé décrit, une fois confirmée (js/pratique-resume.js, 31 déc. 2026). Toujours une pratique NEUVE ou
     * exactement pareille : les mêmes chemins que les boutons des familles.
     * @param {{famille: string, cibles: ?Array, reponses: Object}} lu @returns {Promise<?string>} l'identifiant, ou null
     */
    async function creerDepuisResume(lu) {
        const groupe = _groupeActif();
        if (!groupe || _famille(groupe) !== null) return null;
        try {
            if (lu.famille === 'standards') await _naitreParStandards(groupe, lu.cibles.map((c) => Object.assign(D().cibleSimple(_idDeCible(), c.etiquette, 1), { enonce: c.enonce || '', criteres: c.criteres.map((texte) => ({ id: _idDeCible(), texte, essentiel: false })) })), lu.reponses);
            else await _naitreAvec(lu.famille, lu.reponses);
        } catch (e) { _pratiqueNonNee('pratique non créée depuis le résumé', e); return null; }
        const nee = _pratiqueDuGroupe(_groupeActif());
        _pratiqueNee(`<p class="vs-succes" role="status">${esc(MOTS.pratiqueCreee)}</p>`);
        return nee ? nee.id : null;
    }

    /**
     * Installe un modèle existant dans le trimestre et l'assigne au groupe actif (les chemins de la vue étendue).
     * Une pratique libre n'est reprise que si elle porte exactement ces réponses : rien n'y est écrit.
     * @param {{nom: string, enPoints: ?boolean, ajuster: function(Object): Object}} quoi - le nom de la pratique et ses réponses,
     *        posées sur la pratique neuve avant de l'écrire
     */
    async function _installer(idModele, quoi) {
        const modele = _modele(idModele);
        const identite = { nom: quoi.nom, id: window.genererIdUnique('PRAT_'), maintenant: new Date().toISOString() };
        const neuve = quoi.enPoints ? D().pratiqueEnPoints(modele, identite) : D().pratiqueDepuisModele(modele, Object.assign({ echelleId: null }, identite));
        const reglee = quoi.ajuster(neuve);
        const libre = _pratiqueLibreDuModele(idModele, (p) => D().memesReponses(p, reglee));
        if (libre) { await window.PratiqueManager.changerPratiqueActive(libre.id); return; }
        const pratique = await _avecEchelle(reglee);
        const ecrit = await window.modifierEtAnnoncer(cle('pratiquesConfigurables'), (lues) => (lues || []).concat([pratique]), [], { geste: MOTS.pratiqueTitre });
        if (!ecrit) throw new Error('pratique non écrite');
        await window.PratiqueManager.changerPratiqueActive(pratique.id);
    }

    /** Le moteur par niveaux lit une échelle : une pratique de ce type qui n'en désigne aucune reçoit la sienne (« Mes
     *  niveaux », née de l'échelle de départ). Une pratique cumulative n'en a pas besoin. Rend la pratique reçue. */
    async function _avecEchelle(pratique) {
        if (pratique.type !== D().FAMILLES.STD || pratique.configuration.echelleId) return pratique;
        const echelle = await _naitreEchelle(pratique);
        pratique.configuration.echelleId = echelle ? echelle.id : null;
        return pratique;
    }

    const MODELE_SPECIFICATIONS = 'SPE-simple';
    const _titreDuModele = (id) => (MOTS.modeles.find((m) => m.modele === id) || {}).titre;

    /** « Choisir la cumulative », « Choisir les spécifications », « Choisir ce modèle » (par standards). */
    async function choisirModele(idModele) {
        const groupe = _groupeActif();
        if (idModele === MODELE_PAR_STANDARDS) { if (groupe && _famille(groupe) === null) { _fermerReglage(); await _choisirParStandards(groupe); } return; }
        const modele = _modele(idModele);
        if (!groupe || !modele || _famille(groupe) !== null) return;
        _ouvrirLesReglages(idModele === MODELE_CUMULATIF ? 'cumulative' : 'specifications');
    }

    /** Les questions de la famille choisie ; rien n'est écrit avant « Créer ma pratique ». */
    function _ouvrirLesReglages(famille) {
        _fermerReglage();
        _etapeFamille = famille;
        _ouvrirLesQuestions(famille);
        _rendrePratique();
        window.scrollTo(0, 0);
    }

    /**
     * Le choix d'une FAMILLE (29 nov. 2026). La cumulative ouvre ses questions (31 déc. 2026).
     * L'alternative et l'hybride ouvrent leur écran ; rien n'est écrit avant qu'une pratique soit choisie ou créée.
     */
    async function choisirFamille(cleFamille) {
        const groupe = _groupeActif();
        if (!groupe || _famille(groupe) !== null) return;
        if (cleFamille === 'cumulative') { await choisirModele(MODELE_CUMULATIF); return; }
        if (cleFamille !== 'alternative' && cleFamille !== 'hybride') return;
        _creationCibles = false;
        _etapeFamille = cleFamille;
        // Le départ de l'hybride : ni reprise ni sélection (l'écran le dit, et le bouton attend) ; le nombre est vide (amendement 4).
        // ↻ 31 déc. 2026 : aucune des trois sélections n'est choisie d'avance (Grégoire, 13 h 07).
        _hybride = cleFamille === 'hybride' ? { reprise: false, methode: '', nombre: '' } : null;
        if (_hybride) _ouvrirLesQuestions('hybride', _hoteHybride);
        _rendrePratique();
        window.scrollTo(0, 0);
    }

    /** Des écrans « alternative » et « hybride », retour à l'écran des familles. N'écrit rien. */
    function retourFamilles() {
        _etapeFamille = null;
        _hybride = null;
        _creationCibles = false;
        _rendrePratique();
        window.scrollTo(0, 0);
    }

    /**
     * « Créer ma pratique hybride » : le modèle par niveaux, nommé « Hybride par niveaux », avec la sélection choisie et, si
     * la case est cochée, une reprise déclarée (`blocRepriseDeclaree`). Refusé tant que la règle de déduction lirait la
     * pratique « Cumulative ». Une pratique libre n'est reprise que si elle est hybride et porte exactement ces réglages.
     */
    async function creerHybride() {
        const groupe = _groupeActif();
        if (!groupe || _famille(groupe) !== null || _etapeFamille !== 'hybride' || !_hybride || !_modele(MODELE_CUMULATIF)) return;
        QE().noter();
        _lireHybride();
        if (_hybrideIncreable()) { hybrideChange(); return; }
        try {
            await _naitreAvec('hybride', QE().reponses());
            _pratiqueNee();
        } catch (e) { _pratiqueNonNee('pratique hybride non créée', e); }
    }

    /** « Changer de modèle » (offert tant que le groupe n'a aucune production) : le groupe redevient sans pratique ; la pratique reste au trimestre. */
    async function changerModele() {
        const groupe = _groupeActif();
        if (!groupe || !_modeleChangeable(groupe)) return;
        _fermerReglage();
        _etapeFamille = null;
        try {
            await window.PratiqueManager.changerPratiqueActive(null);
        } catch (e) { console.error('[Vue simple] modèle non changé :', e); }
        _rendrePratique();
    }

    /* ============================== RÉSULTATS ============================== */

    function _typesSpe(groupe) {
        const p = _pratiqueDuGroupe(groupe);
        return (_famille(groupe) === D().FAMILLES.SPE && p && p.configuration && p.configuration.typesTravaux) || [];
    }

    /** La marque « compte dans la note » : offerte quand le calcul la lit (standards, sans catégories, sans productions de type artefact). */
    function _marqueOfferte(groupe, production) {
        const p = _pratiqueDuGroupe(groupe);
        if (_famille(groupe) !== D().FAMILLES.STD || !p || !p.configuration) return false;
        if (p.type === 'sommative') return false;   // le moteur cumulatif ne lit pas la liste des exclusions : la marque n'y ferait rien
        // Une production terminale (ou le dossier « portfolio ») compte à part, hors de la liste des exclusions : la marque n'y ferait rien.
        if (production && (production.type === 'terminale' || production.type === 'portfolio')) return false;
        if (p.configuration.categories && p.configuration.categories.actif) return false;
        return !_productionsDuCours(groupe.coursId).some((x) => x.type === 'artefact-portfolio');
    }

    function _exclues(groupe) {
        const p = _pratiqueDuGroupe(groupe);
        return new Set((p && p.configuration && Array.isArray(p.configuration.productionsExclues)) ? p.configuration.productionsExclues : []);
    }

    /** « N productions sur M comptent. » : dit seulement quand une colonne ne compte pas. `colonnes` : les productions du tableau. */
    function _combienComptent(groupe, colonnes) {
        if (!_marqueOfferte(groupe)) return '';
        const exclues = _exclues(groupe);
        const hors = colonnes.filter((c) => exclues.has(c.id)).length;
        return hors ? MOTS.colonneCombien(colonnes.length - hors, colonnes.length) : '';
    }

    /** Le type de la pratique auquel la production se rattache aujourd'hui (par son identifiant, ou par son nom). */
    function _typeActuel(production, types) {
        return (types.find((t) => window.productionEstDuType(production, t)) || {}).id;
    }

    /** Une production dont la date dépend du groupe (réglée en vue étendue) : sa date ne se règle pas ici, elle n'est pas touchée. */
    function _dateParGroupe(production) {
        return !!production && !!production.echeancesParGroupe && Object.keys(production.echeancesParGroupe).length > 0;
    }

    function _champTypeHTML(types, choisi) {
        // En spécifications, une production n'est une colonne que si elle a un type de la pratique : avec plus d'un type, il se choisit.
        if (types.length < 2) return '';
        const options = types.map((t) => `<option value="${esc(t.id)}"${String(t.id) === String(choisi) ? ' selected' : ''}>${esc(t.nom || t.id)}</option>`).join('');
        return `<div class="groupe-form"><label for="vs-production-type">${esc(MOTS.productionType)}</label>
                <select id="vs-production-type" class="controle-form">${options}</select></div>`;
    }

    /** Le formulaire du tableau : « + Production » (une colonne neuve), ou le réglage d'UNE colonne (`_colonne`). */
    function _formulaireProductionHTML(groupe) {
        if (!_formulaireProduction) return '';
        const p = _colonne ? _productionsDuCours(groupe.coursId).find((x) => String(x.id) === _colonne) : null;
        if (_colonne && !p) return '';
        const types = _typesSpe(groupe);
        const type = _champTypeHTML(types, p ? _typeActuel(p, types) : null);
        const compte = (p && _marqueOfferte(groupe, p)) ? `<label class="vs-choix vs-colonne-compte"><input type="checkbox" id="vs-colonne-compte"${_exclues(groupe).has(p.id) ? '' : ' checked'}> ${esc(MOTS.colonneCompte)}</label>` : '';
        const { points, proportion } = _champDesPointsHTML(groupe, p);
        const gestes = p
            ? `<button type="button" class="btn btn-principal" data-action="VueSimple.enregistrerColonne">${esc(MOTS.colonneEnregistrer)}</button>
                <button type="button" class="btn btn-neutre" data-action="VueSimple.fermerProduction">${esc(MOTS.productionAnnuler)}</button>
                <button type="button" class="btn btn-neutre" data-action="VueSimple.retirerColonne">${esc(MOTS.colonneRetirer)}</button>`
            : `<button type="button" class="btn btn-principal" data-action="VueSimple.ajouterProduction">${esc(MOTS.productionAjouter)}</button>
                <button type="button" class="btn btn-neutre" data-action="VueSimple.fermerProduction">${esc(MOTS.productionAnnuler)}</button>`;
        return `<div class="vs-bloc vs-production" id="vs-production-formulaire">
            <div class="vs-production-champs">
                <div class="groupe-form vs-production-nom"><label for="vs-production-nom">${esc(MOTS.productionNom)}</label>
                    <input type="text" id="vs-production-nom" class="controle-form" maxlength="120" autocomplete="off" value="${esc(p ? (p.titre || '') : '')}"></div>
                ${_dateParGroupe(p) ? '' : `<div class="groupe-form"><label for="vs-production-date">${esc(MOTS.productionDate)}</label>
                    <input type="date" id="vs-production-date" class="controle-form" value="${esc(p ? String(p.dateEcheance || '').slice(0, 10) : '')}"></div>`}${points}${type}
            </div>${proportion}${compte}
            <div id="vs-production-retour"></div>
            <p class="vs-gestes">${gestes}</p></div>`;
    }

    /**
     * En points : le champ « Points » d'une production (la pondération que le calcul lit), obligatoire ; et, pour une
     * production qui a déjà des résultats, la phrase qui dit que chaque résultat garde sa proportion. Vide hors des points.
     */
    function _champDesPointsHTML(groupe, p) {
        if (!D().enPoints(_pratiqueDuGroupe(groupe))) return { points: '', proportion: '' };
        const actuels = p ? window.TableauNotationDonnees.pointsDeLaProduction(p) : null;
        const points = `<div class="groupe-form"><label for="vs-production-points">${esc(MOTS.points.champ)}</label>
                    <input type="text" inputmode="numeric" id="vs-production-points" class="controle-form" maxlength="3" autocomplete="off" value="${esc(actuels ? String(actuels) : '')}"></div>`;
        const aDesResultats = !!p && window.compterEmploisProduction(p.id).evaluations > 0;
        return { points, proportion: aDesResultats ? `<p class="vs-note">${esc(MOTS.points.proportion)}</p>` : '' };
    }

    function _presentationDuTableau(hote) {
        const famille = _famille(_groupeActif());
        // « Par standards » (21 nov. 2026, à l'essai) : le tableau des cibles en vue simple — une case par étudiant·e et par
        // cible ; ses cibles se règlent à l'écran Pratique.
        if (famille === D().FAMILLES.CIBLES) {
            return {
                hote, cibles: true,
                mots: { aucunEleve: MOTS.tableau.aucunEleve },
                reglages: { action: 'VueSimple.regler', param: 'cibles', libelle: MOTS.regler },
                gestes: { 'aucun-eleve': { libelle: MOTS.cartes[0].lien, action: 'VueSimple.aller', param: 'classe' } }
            };
        }
        return {
            hote,
            // Une cumulative sans points : le tableau dit la même phrase que l'écran Pratique, par ces deux mots.
            mots: Object.assign({}, MOTS.tableau, { cumulativeSansPoints: MOTS.pratiqueSansPoints, cumulativeSansPointsGeste: (enPoints, titre) => MOTS.pratiqueSansPointsGeste(enPoints, titre) }),
            aUneGrille: _aUneGrille,
            // Chaque valeur du tableau qui entre dans la note est à un geste de son réglage : la phrase de la règle, les niveaux
            // (standards), les types et les paliers (spécifications).
            reglages: { action: 'VueSimple.regler', param: famille === D().FAMILLES.SPE ? 'types' : 'regle', libelle: MOTS.regler },
            reglerRepere: { action: 'VueSimple.regler', param: famille === D().FAMILLES.SPE ? 'paliers' : 'niveaux', libelle: MOTS.regler },
            // Chaque colonne se règle depuis son titre ; une colonne qui ne compte pas reste au tableau et le dit ; la phrase
            // de la règle dit combien comptent.
            colonne: { action: 'VueSimple.ouvrirColonne', libelle: MOTS.colonneRegler, motHors: MOTS.colonneHors },
            colonnesQuiNeComptentPas: _marqueOfferte(_groupeActif()),
            avantLeTableau: () => _totalDesPointsHTML(_groupeActif()),
            complementDeLaRegle: (ctx) => _combienComptent(_groupeActif(), (ctx.productions || []).filter((x) => x.id !== ctx.terminalId)),
            gestes: {
                'aucune-pratique': { libelle: MOTS.cartes[1].lien, action: 'VueSimple.aller', param: 'pratique' },
                'aucun-eleve': { libelle: MOTS.cartes[0].lien, action: 'VueSimple.aller', param: 'classe' },
                'aucune-production': { libelle: MOTS.plusProduction, action: 'VueSimple.ouvrirProduction' }
            }
        };
    }

    function _rendreResultats() {
        const hote = _conteneur('resultats');
        if (!hote) return;
        const groupe = _groupeActif();
        if (!groupe) {
            if (window.TableauNotation) window.TableauNotation.quitterPresentation();
            _ecrire(hote, `<h2 class="vs-titre">${esc(MOTS.cartes[2].titre)}</h2>${_selecteurGroupeHTML()}${_groupes().length ? '' : _sansClasseHTML()}`);
            return;
        }
        _ecrire(hote, `${_selecteurGroupeHTML()}<div id="vs-production-hote">${_formulaireProductionHTML(groupe)}</div><div id="vs-tableau-hote" class="tableau-notation"></div>`);
        if (window.TableauNotation) window.TableauNotation.afficherDans(_presentationDuTableau(document.getElementById('vs-tableau-hote')));
        if (_formulaireProduction) { const nom = document.getElementById('vs-production-nom'); if (nom) nom.focus(); }
        _suivreLesResultats();
    }

    /** Un résultat inscrit ou retiré redessine le tableau seul ; la chaîne et « Étape suivante » le suivent. */
    function _suivreLesResultats() {
        const tableau = document.getElementById('vs-tableau-hote');
        if (!tableau || typeof MutationObserver !== 'function') return;
        new MutationObserver(() => {
            const nav = tableau.isConnected && _ecran === 'resultats' && _montre() ? _conteneur('resultats').querySelector('.vs-chaine--ecran') : null;
            if (!nav) return;
            _dessinerChaine(nav, _etapesFaites(), _etatDesCartes(), _ecran);
            _poserLaSuite();
        }).observe(tableau, { childList: true, subtree: true });
    }

    /**
     * En points, QUAND TOUT COMPTE : le total des points des productions du tableau, et ce qui manque ou dépasse pour arriver
     * à 100. La ligne ne bloque rien. Elle ne paraît pas quand la pratique retient une sélection (amendement 6) : seules
     * les retenues comptent (selon leurs points, depuis le 7 déc. 2026), et « 100 points sur 100 » y serait trompeur. Le tableau
     * la pose juste au-dessus de lui, sous ses boutons (`avantLeTableau`).
     */
    function _totalDesPointsHTML(groupe) {
        const pratique = _pratiqueDuGroupe(groupe);
        if (!D().enPoints(pratique) || D().regleStd(pratique).methode !== 'tous') return '';
        const exclues = _exclues(groupe);
        const colonnes = _productionsDuCours(groupe.coursId).filter((p) => p.type !== 'portfolio' && !exclues.has(p.id));
        if (!colonnes.length) return '';
        const total = D().totalDesPoints(colonnes);
        const ecart = total === 100 ? '' : ` ${total < 100 ? MOTS.points.manque(100 - total) : MOTS.points.depasse(total - 100)}`;
        return `<p class="vs-note" id="vs-total-points" role="status">${esc(MOTS.points.total(total) + ecart)}</p>`;
    }

    function ouvrirProduction() {
        _colonne = null;
        _ouvrirFormulaire();
    }

    /** Le titre d'une colonne, au tableau : ouvre le réglage de CETTE colonne (nom, date, type, « compte dans la note », retrait). */
    function ouvrirColonne(productionId) {
        _colonne = String(productionId);
        _ouvrirFormulaire();
    }

    function _ouvrirFormulaire() {
        _retraitDemande = null;
        _formulaireProduction = true;
        const hote = document.getElementById('vs-production-hote');
        if (!hote) { _rendreResultats(); return; }
        _ecrire(hote, _formulaireProductionHTML(_groupeActif()));
        const nom = document.getElementById('vs-production-nom');
        if (nom) nom.focus();
    }

    function fermerProduction() {
        _formulaireProduction = false;
        _colonne = null;
        _retraitDemande = null;
        const hote = document.getElementById('vs-production-hote');
        if (hote) _ecrire(hote, '');
    }

    /**
     * Le type de la production née de « + Production ». En spécifications : le type choisi (ou le seul type). En standards :
     * « autre », sauf si le cours a déjà des artefacts de portfolio — seuls les artefacts entrent alors dans la note
     * (`obtenirArtefactsIdsPoolStd`), et une production d'un autre type ne serait pas une colonne.
     */
    function _typeDeLaProduction(groupe, existantes) {
        const types = _typesSpe(groupe);
        if (types.length) {
            const choisi = (document.getElementById('vs-production-type') || {}).value;
            const t = types.find((x) => String(x.id) === String(choisi)) || types[0];
            return t.id;
        }
        return existantes.some((p) => p.type === 'artefact-portfolio') ? 'artefact-portfolio' : 'autre';
    }

    /** « + Production » : un nom et une date ; elle devient une colonne du tableau. */
    async function ajouterProduction() {
        const groupe = _groupeActif();
        const champ = document.getElementById('vs-production-nom');
        const titre = ((champ || {}).value || '').trim();
        const retour = document.getElementById('vs-production-retour');
        if (!groupe) return;
        if (!titre) {
            if (retour) _ecrire(retour, `<p class="vs-erreur" role="alert">${esc(MOTS.productionSansNom)}</p>`);
            if (champ) champ.focus();
            return;
        }
        const points = _pointsDuFormulaire(groupe);
        if (points.refus) return;
        const existantes = _productionsDuCours(groupe.coursId);
        const production = D().productionLegere({
            id: window.genererIdUnique('PROD_'), titre, date: (document.getElementById('vs-production-date') || {}).value || '',
            coursId: groupe.coursId, type: _typeDeLaProduction(groupe, existantes), maintenant: new Date().toISOString()
        });
        // Le rang : « les plus récentes » se lit sur le numéro de la production (`creerComparateurRecenceStd`) ; la colonne
        // neuve prend le suivant, donc l'ordre des colonnes est celui de leur création.
        production.numero = existantes.reduce((max, p) => Math.max(max, D().rangDeProduction(p)), 0) + 1;
        if (points.valeur) production.ponderation = points.valeur;   // en points : la pondération que le calcul lit
        const ecrit = await window.modifierEtAnnoncer(cle('productions'), (lues) => (lues || []).concat([production]), [], { geste: MOTS.plusProduction });
        if (!ecrit) return;
        _oublierLeGesteDuTableau();
        _formulaireProduction = false;
        _rendreResultats();   // la colonne neuve paraît ; le témoin commun dit « Enregistré »
    }

    function _direAuFormulaire(html) { _ecrire(document.getElementById('vs-production-retour'), html); }

    /** Les points écrits dans le formulaire d'une production. Hors d'une pratique en points : rien à lire. Un champ qui ne
     *  porte pas un entier de 1 à 100 : le formulaire le dit, et rien n'est écrit (`refus`). */
    function _pointsDuFormulaire(groupe) {
        if (!D().enPoints(_pratiqueDuGroupe(groupe))) return {};
        const champ = document.getElementById('vs-production-points');
        const valeur = window.TableauNotationDonnees.lirePointsDeProduction((champ || {}).value);
        if (valeur !== null) return { valeur };
        _direAuFormulaire(`<p class="vs-erreur" role="alert">${esc(MOTS.points.refus)}</p>`);
        if (champ) champ.focus();
        return { refus: true };
    }

    /** La colonne qu'on règle, son groupe et sa pratique ; null si elle n'est plus là. */
    function _colonneOuverte() {
        const groupe = _groupeActif();
        const production = groupe && _colonne ? _productionsDuCours(groupe.coursId).find((x) => String(x.id) === _colonne) : null;
        return production ? { groupe, production, pratique: _pratiqueDuGroupe(groupe) } : null;
    }

    async function _ecrireCompte(c, compte) {
        const nouvelle = D().poserCompte(c.pratique, c.production.id, compte);
        if (JSON.stringify(nouvelle) === JSON.stringify(c.pratique)) return true;
        const ecrit = await _ecrirePratique(nouvelle, MOTS.colonneCompte);
        if (ecrit) _apresEcriturePratique();
        return !!ecrit;
    }

    /** Le type choisi au formulaire d'une colonne, s'il a été CHANGÉ : une production rattachée à son type par son nom
     *  (vue étendue) garde le sien. `undefined` : rien à écrire. */
    function _typeChange(c) {
        const champType = document.getElementById('vs-production-type');
        const types = _typesSpe(c.groupe);
        const choisi = champType ? (types.find((t) => String(t.id) === String(champType.value)) || {}).id : undefined;
        return (choisi !== undefined && String(choisi) !== String(_typeActuel(c.production, types))) ? choisi : undefined;
    }

    /** « Enregistrer » d'une colonne : son nom, sa date, son type, et si elle compte dans la note. Ses résultats ne sont pas touchés. */
    async function enregistrerColonne() {
        const c = _colonneOuverte();
        if (!c) { fermerProduction(); return; }
        const titre = ((document.getElementById('vs-production-nom') || {}).value || '').trim();
        if (!titre) { _direAuFormulaire(`<p class="vs-erreur" role="alert">${esc(MOTS.productionSansNom)}</p>`); return; }
        const type = _typeChange(c);
        const champDate = document.getElementById('vs-production-date');
        const points = _pointsDuFormulaire(c.groupe);
        if (points.refus) return;
        const modifiee = D().colonneModifiee(c.production, { titre, date: champDate ? (champDate.value || '') : undefined, type, maintenant: new Date().toISOString() });
        // En points : les points de la production. Ses résultats ne sont pas touchés : chacun porte un pourcentage, donc la
        // même proportion des points d'aujourd'hui (15 sur 20 se lit 22,5 sur 30).
        if (points.valeur) modifiee.ponderation = points.valeur;
        const ecrit = await window.modifierEtAnnoncer(cle('productions'), (lues) => (lues || []).map((p) => (p && p.id === modifiee.id) ? modifiee : p), [], { geste: MOTS.colonneEnregistrer });
        if (!ecrit) return;
        _oublierLeGesteDuTableau();
        const marque = document.getElementById('vs-colonne-compte');
        if (marque && _marqueOfferte(c.groupe, c.production) && !(await _ecrireCompte(c, marque.checked))) return;
        fermerProduction();
        _rendreResultats();
    }

    /**
     * Ce que porte une colonne : ses résultats et ses évaluations, ses fichiers (`compterEmploisProduction`, la garde de la vue
     * étendue), et les fichiers de la CORBEILLE, qu'on peut encore restaurer avec leur production (relecture neuve, 10 nov. 2026).
     */
    function _emploisDeLaColonne(id) {
        const nb = window.compterEmploisProduction(id);
        const corbeille = (db.getSync(cle('corbeilleFichiers'), []) || []).filter((f) => f && f.productionId === id).length;
        return { evaluations: nb.evaluations, copies: nb.copies + corbeille, total: nb.total + corbeille };
    }

    /** Dit qu'une colonne pleine ne se retire pas, et propose « ne compte pas ». @returns {boolean} vrai si elle est pleine */
    function _direColonnePleine(c) {
        const emplois = _emploisDeLaColonne(c.production.id);
        if (emplois.total === 0) return false;
        const proposer = (_marqueOfferte(c.groupe, c.production) && !_exclues(c.groupe).has(c.production.id))
            ? `<p class="vs-gestes"><button type="button" class="btn btn-neutre" data-action="VueSimple.colonneNeComptePas">${esc(MOTS.colonneMarquerHors)}</button></p>` : '';
        _direAuFormulaire(`<p class="vs-erreur" role="alert">${esc(MOTS.colonnePleine(emplois))}</p>${proposer}`);
        return true;
    }

    /**
     * « Retirer la colonne » : SEULEMENT si elle est vide — aucun résultat, aucune évaluation, aucun fichier, dans aucun
     * groupe (`compterEmploisProduction`, la garde de la vue étendue). Rien n'est jamais effacé qui porte une donnée (limite
     * de Grégoire du 20 sept. 2026) : pleine, la colonne reste, et l'écran propose de la marquer « ne compte pas ».
     */
    async function retirerColonne() {
        const c = _colonneOuverte();
        if (!c) { fermerProduction(); return; }
        if (_direColonnePleine(c)) return;
        // Vide, la colonne se retire après un second geste : elle peut porter des réglages de la vue étendue qu'on ne voit pas ici.
        if (_retraitDemande !== c.production.id) {
            _retraitDemande = c.production.id;
            _direAuFormulaire(`<div class="vs-question" role="alertdialog"><p>${esc(MOTS.colonneRetirerQuestion(c.production.titre || ''))}</p>
                <p class="vs-gestes"><button type="button" class="btn btn-principal" data-action="VueSimple.retirerColonne">${esc(MOTS.colonneRetirerOui)}</button>
                    <button type="button" class="btn btn-neutre" data-action="VueSimple.fermerProduction">${esc(MOTS.productionAnnuler)}</button></p></div>`);
            return;
        }
        _retraitDemande = null;
        const id = c.production.id;
        const ecrit = await window.modifierEtAnnoncer(cle('productions'), (lues) => {
            // La garde se relit À L'INSTANT DE L'ÉCRITURE : un résultat saisi entre le clic et ici garde sa colonne.
            if (_emploisDeLaColonne(id).total > 0) return undefined;
            return (lues || []).filter((p) => !p || p.id !== id);
        }, [], { geste: MOTS.colonneRetirer });
        if (!ecrit) { _direColonnePleine(c); return; }   // refusé à l'instant de l'écriture : l'écran dit pourquoi
        _oublierLeGesteDuTableau();
        if (c.pratique && c.pratique.configuration && _exclues(c.groupe).has(id)) await _ecrireCompte(c, true);   // l'exclusion d'une colonne partie ne reste pas
        fermerProduction();
        _rendreResultats();
    }

    /** Proposé au refus d'un retrait : la colonne pleine reste, et ne compte plus dans la note. */
    async function colonneNeComptePas() {
        const c = _colonneOuverte();
        if (!c || !_marqueOfferte(c.groupe, c.production)) return;
        if (!(await _ecrireCompte(c, false))) return;
        fermerProduction();
        _rendreResultats();
    }

    /* ============================== NOTE FINALE ============================== */

    /** La note de l'écran « Note finale », écrite comme au tableau : au dixième, virgule décimale (#1076 ; assemblage 1.270.0,
     *  l'écran écrivait « 77.5 » pendant que le tableau écrivait « 77,5 »). */
    function _noteAffichee(note) {
        if (note === null || note === undefined) return '–';
        if (typeof note === 'number' && typeof window.formaterNoteNombre === 'function') return window.formaterNoteNombre(note);
        return String(note);
    }

    function _rendreNote() {
        const hote = _conteneur('note');
        if (!hote) return;
        const tete = `<h2 class="vs-titre">${esc(MOTS.noteTitre)}</h2>${_selecteurGroupeHTML()}`;
        const groupe = _groupeActif();
        if (!groupe) { _ecrire(hote, tete + (_groupes().length ? '' : _sansClasseHTML())); return; }
        const r = window.TableauNotation ? window.TableauNotation.notesDuGroupe() : { etat: 'aucune-pratique', lignes: [] };
        const T = window.TableauNotation ? window.TableauNotation.MOTS : {};
        const sansNote = r.etat === 'cibles' ? (r.videEtat ? _noteCiblesVideHTML(r.videEtat) : null) : _noteSansTableauHTML(r, T);
        if (sansNote !== null) { _ecrire(hote, tete + sansNote); return; }
        const enteteNote = r.finales ? T.noteFinale : T.noteProvisoire;
        const statut = _statutDesNotes(groupe, r);
        const rangees = r.lignes.map((l) => `<tr><th scope="row">${esc(`${l.prenom} ${l.nom}`.trim())}</th>
            <td class="vs-note-valeur">${esc(_noteAffichee(l.note))}</td><td class="vs-note-detail">${esc(l.detail)}${l.provisoire ? `<span class="vs-note-provisoire">${esc(l.provisoire)}</span>` : ''}</td></tr>`).join('');
        _ecrire(hote, `${tete}<p class="vs-intro">${esc(MOTS.noteIntro)}</p>
            <p class="vs-gestes">${statut.bouton}<button type="button" class="btn ${statut.plein ? 'btn-neutre' : 'btn-principal'}" data-action="exporterSyntheseResultatsCSV">${esc(T.exporter)}</button>
                <button type="button" class="btn btn-neutre" data-action="VueSimple.aller" data-param="resultats">${esc(MOTS.cartes[2].lien)}</button></p>${statut.phrase}
            <div class="vs-cadre-table"><table class="vs-table vs-notes"><thead><tr><th scope="col">${esc(MOTS.noteColonnes[0])}</th><th scope="col">${esc(enteteNote)}</th><th scope="col"><span class="u-lecteur-ecran">Détail</span></th></tr></thead>
                <tbody>${rangees}</tbody></table></div>`);
    }

    /**
     * Le geste qui arrête les notes, et celui qui le défait. Plein quand tous les résultats sont inscrits ; avant, il reste
     * offert (un travail jamais remis n'aura pas de résultat) et la phrase dit combien il en manque. Sans aucune note : rien.
     */
    function _statutDesNotes(groupe, r) {
        const pratique = _pratiqueDuGroupe(groupe);
        const chiffrees = r.lignes.filter((l) => l.note !== null || l.provisoire).length;   // aucune note calculée : rien à arrêter
        if (!pratique || !_etapesFaites().resultats || (!chiffrees && !r.finales)) return { bouton: '', phrase: '', plein: false };
        const plein = !r.finales && !r.manquants && r.lignes.every((l) => l.note !== null);
        const partages = _groupes().filter((g) => (_pratiqueDuGroupe(g) || {}).id === pratique.id).length;
        const phrases = [!r.finales && r.manquants ? MOTS.notesManquants(r.manquants) : '', partages > 1 ? MOTS.notesPlusieursGroupes(partages) : ''].filter(Boolean);
        return {
            plein,
            bouton: `<button type="button" class="btn ${plein ? 'btn-principal' : 'btn-neutre'}" data-action="VueSimple.arreterLesNotes" data-param="${r.finales ? 'provisoires' : 'finales'}">${esc(r.finales ? MOTS.notesRouvrir : MOTS.notesRendreFinales)}</button>
                `,
            phrase: phrases.length ? `<p class="vs-note">${esc(phrases.join(' '))}</p>` : ''
        };
    }

    /** La case « Notes finales » de la pratique du groupe (`configuration.notesFinales`), celle des réglages complets. */
    async function arreterLesNotes(quoi) {
        const groupe = _groupeActif();
        const pratique = groupe && _pratiqueDuGroupe(groupe);
        if (!pratique) return;
        const finales = quoi === 'finales';
        const reglee = Object.assign({}, pratique, { configuration: Object.assign({}, pratique.configuration, { notesFinales: finales }) });
        await _ecrirePratique(reglee, finales ? MOTS.notesRendreFinales : MOTS.notesRouvrir);
        _rendreNote();
        const bouton = document.querySelector('#simple-note-contenu [data-action="VueSimple.arreterLesNotes"]');
        if (bouton) bouton.focus({ preventScroll: true });
    }

    /** L'écran Note sans tableau (aucune pratique, autre famille, aucun·e étudiant·e, sans échelle) ; null si les notes se lisent. */
    function _noteSansTableauHTML(r, T) {
        if (r.etat === 'ok' || r.etat === 'aucune-production') return null;
        const cleMot = { 'aucune-pratique': 'aucunePratique', 'autre-famille': 'autreFamille', 'aucun-eleve': 'aucunEleve', 'sans-echelle': 'sansEchelle' }[r.etat];
        const sansPoints = r.etat === 'autre-famille' && r.cumulativeSansPoints;
        const gesteEnPoints = sansPoints ? window.TableauNotation.phraseDuGesteEnPoints(r.cumulativeSansPoints, MOTS.pratiqueSansPointsGeste) : '';
        const mot = sansPoints ? MOTS.pratiqueSansPoints + (gesteEnPoints ? ' ' + gesteEnPoints : '')
            : (cleMot === 'aucunEleve' ? MOTS.noteSansEleve : (MOTS.tableau[cleMot] || T[cleMot] || ''));
        const geste = r.etat === 'aucune-pratique' ? `<p><button type="button" class="btn btn-principal" data-action="VueSimple.aller" data-param="pratique">${esc(MOTS.cartes[1].lien)}</button></p>`
            : (r.etat === 'aucun-eleve' ? `<p><button type="button" class="btn btn-principal" data-action="VueSimple.aller" data-param="classe">${esc(MOTS.cartes[0].lien)}</button></p>` : '');
        return `<p class="vs-etat">${esc(mot)}</p>${geste}`;
    }

    /** « Par standards » : l'écran Note quand le tableau des cibles est vide — il dit pourquoi, et le geste qui le remplit. */
    function _noteCiblesVideHTML(videEtat) {
        const bouton = (libelle, action, param) => `<p><button type="button" class="btn btn-principal" data-action="${esc(action)}" data-param="${esc(param)}">${esc(libelle)}</button></p>`;
        if (videEtat === 'aucun-eleve') return `<p class="vs-etat">${esc(MOTS.noteSansEleve)}</p>${bouton(MOTS.cartes[0].lien, 'VueSimple.aller', 'classe')}`;
        if (videEtat === 'aucune-cible') return `<p class="vs-etat">${esc(_motDuTableau('aucuneCible'))}</p>${bouton(_motDuTableau('aucuneCibleLien'), 'VueSimple.regler', 'cibles')}`;
        return `<p class="vs-etat">${esc(_motDuTableau(videEtat === 'sans-echelle' ? 'sansEchelle' : 'introuvable'))}</p>`;
    }

    /* ============================== LE DÉMARRAGE ============================== */

    function _poserLesMots() {
        document.querySelectorAll('[data-vs-mot]').forEach((n) => {
            const mot = n.getAttribute('data-vs-mot').split('.').reduce((o, k) => (o ? o[k] : undefined), MOTS);
            if (typeof mot === 'string') n.textContent = mot;
        });
    }

    function _surSectionAffichee(e) { _suivreLaNavigation(e && e.detail ? e.detail.idSousSection : ''); }

    function _initialiser() {
        _poserLesMots();
        window.addEventListener('sectionAffichee', _surSectionAffichee);
        window.addEventListener('modeChanged', suivreLEntete);
        document.addEventListener('click', _noterLEntree, true);
        _rendreLeTableauEnQuittant();
        _rendreLOngletEnQuittant();
    }

    window.VueSimple = {
        MOTS, aller, etapes, creerLeCours, nomDOffice: _nomDOffice, nommerLeCoursDeLaPratique: _unALaFois(nommerLeCoursDeLaPratique), poserLaClasse, rendreLaClasse, choisirVue, suivreLEntete, dateChangee, poserLesDates,
        changerGroupe, creerClasse: _unALaFois(creerClasse),
        nouveauGroupe, annulerNouveauGroupe, creerGroupeEssai: _unALaFois(creerGroupeEssai), annulerRetraitGroupe, retirerGroupe: _unALaFois(retirerGroupe), choisirModele: _unALaFois(choisirModele),
        choisirFamille: _unALaFois(choisirFamille), retourFamilles, creerAvecLesReponses: _unALaFois(creerAvecLesReponses), ouvrirLesQuestions: _ouvrirLesQuestions, noterEtRedessiner, suivreLeBouton, ciblesChange, hybrideChange, hybrideNombre, jetonsChange, creerDepuisResume, seraitHybride, redessinerLaPratique: () => _rendrePratique(), creerHybride: _unALaFois(creerHybride),   // les trois familles (29 nov. 2026)
        changerModele: _unALaFois(changerModele), enregistrerReglage: _unALaFois(enregistrerReglage),
        regler, annulerReglage, niveauGeste, typeGeste, palierGeste,
        cibleGeste, critereGeste, ajouterCritere, creerParStandards: _unALaFois(creerParStandards), annulerCreationCibles,   // « Par standards » (21 nov. 2026)
        ouvrirProduction, fermerProduction, ajouterProduction: _unALaFois(ajouterProduction),
        ouvrirColonne, enregistrerColonne: _unALaFois(enregistrerColonne), retirerColonne: _unALaFois(retirerColonne), colonneNeComptePas: _unALaFois(colonneNeComptePas),
        mettreAJour: _unALaFois(mettreAJour), garderValeurs, arreterLesNotes: _unALaFois(arreterLesNotes),
        // La fiche de la vue étendue règle aussi « Quel résultat compte après une reprise ? » (2 déc. 2026) : la suite de ce
        // réglage (les cases à deux résultats marquées de nouveau) reste ici, une seule fois.
        remarquerLesReprises
    };

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', _initialiser);
    else _initialiser();
})();
