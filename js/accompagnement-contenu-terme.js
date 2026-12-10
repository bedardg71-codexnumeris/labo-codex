/**
 * accompagnement-contenu-terme.js
 * Catalogue de contenu pour le mode `terme` (glossaire — 74 termes).
 * Source : docs/refonte-textes/glossaire-bloc6.md (19 avril 2026) ; le glossaire statique de l'Aide y est versé
 * le 28 oct. 2026 (#1152, lot 3) : le seul glossaire, celui que « En savoir plus » ouvre.
 *
 * Les chemins « Voir : » disent l'onglet, puis le sous-onglet, avec les libellés de js/config.js.
 *
 * Structure d'un terme : { cle, terme, categorie, etape, definition, voir }
 * Étapes : numerisation | croisement | observation | competence | transversal | interface
 *
 * Pousse les entrées dans CATALOGUE_ACCOMPAGNEMENT sous la clé
 * `terme-<cle>` via window.accompagnement.ajouterEntrees(). DOIT être
 * chargé APRÈS js/accompagnement.js.
 */
(function() {
'use strict';

const GLOSSAIRE = {

    'trimestre': {
        cle: 'trimestre',
        terme: 'Trimestre',
        categorie: 'Réglages',
        etape: 'numerisation',
        definition: 'Période qui structure le calendrier de ton cours, posée par trois dates obligatoires : « Début du trimestre », « Fin des cours réguliers » et « Fin du trimestre ». Tu y ajoutes les journées sans cours et leurs reprises. L\'application génère automatiquement les séances à partir de ces informations et de ton horaire.',
        voir: 'Cadre › Trimestre'
    },

    'cours': {
        cle: 'cours',
        terme: 'Cours',
        categorie: 'Réglages',
        etape: 'numerisation',
        definition: 'Le cours tel qu\'il apparaît dans ton plan de cours. Le code suit le format 000-000-XX (discipline-cours-lettres). C\'est le groupe-cours, pas le cours, qui est actif : un seul à la fois. Tu peux dupliquer un cours : son formulaire s\'ouvre rempli, et « Créer la copie » l\'enregistre.',
        voir: 'Cadre › Trimestre'
    },

    'groupe-d-etudiant-es': {
        cle: 'groupe-d-etudiant-es',
        terme: 'Groupe d\'étudiant·es',
        categorie: 'Réglages',
        etape: 'numerisation',
        definition: 'La liste de tes étudiant·es pour un cours donné. Tu peux les ajouter individuellement ou importer une liste depuis un tableur ou le système de gestion institutionnel. Cette liste est la référence unique utilisée partout dans l\'application.',
        voir: 'Cadre › Trimestre'
    },

    'horaire': {
        cle: 'horaire',
        terme: 'Horaire',
        categorie: 'Réglages',
        etape: 'numerisation',
        definition: 'Tes séances de cours dans la semaine : pour chacune, le jour, les heures et le nombre de périodes. L\'horaire, combiné au trimestre, génère automatiquement le calendrier de tes séances.',
        voir: 'Cadre › Trimestre'
    },

    'groupe-cours': {
        cle: 'groupe-cours',
        terme: 'Groupe-cours',
        categorie: 'Réglages',
        etape: 'numerisation',
        definition: 'L\'assemblage qui relie ton trimestre, ton cours, ton groupe d\'étudiant·es, ton horaire et ta pratique de notation. C\'est lui qui détermine ce que tu vois partout dans l\'application. Il assemble les éléments obligatoires que l\'écran nomme (pour un cours : trimestre, cours, numéro de groupe, horaire et enseignant·e) ; la pratique de notation est facultative.',
        voir: 'Cadre › Trimestre'
    },

    'production': {
        cle: 'production',
        terme: 'Production',
        categorie: 'Structure',
        etape: 'numerisation',
        definition: 'Une occasion pour tes étudiant·es de mettre en pratique ce qu\'ils et elles apprennent — un exercice, un travail, un examen. Chaque production a une pondération et une échéance. L\'ensemble des productions totalise 100\u00a0% de la note finale. Dans la Carte d\'alignement, les productions sont d\'abord des mises en pratique liées aux objectifs d\'apprentissage.',
        voir: 'Conception › Productions'
    },

    'portfolio': {
        cle: 'portfolio',
        terme: 'Portfolio',
        categorie: 'Structure',
        etape: 'numerisation',
        definition: 'Un portfolio est une production qui regroupe plusieurs artefacts. Ta pratique de notation décide quels artefacts comptent dans la note, d\'après ses deux blocs : le bloc « Sélection » retient une partie des artefacts (les meilleurs, les plus récents, ou les plus récents parmi les meilleurs), et le bloc « Obligatoires » les compte tous. Un artefact n\'a pas de pondération : c\'est le portfolio qui porte la pondération dans la note finale.',
        voir: 'Conception › Productions · Conception › Pratiques'
    },

    'artefact': {
        cle: 'artefact',
        terme: 'Artefact',
        categorie: 'Structure',
        etape: 'numerisation',
        definition: 'Une pièce individuelle à l\'intérieur d\'un portfolio — un travail, un exercice, une démonstration. Plusieurs artefacts composent un portfolio, et la pratique de notation décide lesquels comptent pour la note finale, selon la modalité de sélection que tu as réglée.',
        voir: 'Conception › Productions'
    },

    'grille-de-criteres': {
        cle: 'grille-de-criteres',
        terme: 'Grille de critères',
        categorie: 'Structure',
        etape: 'numerisation',
        definition: 'L\'outil qui définit comment tu évalues une production. Tu nommes tes critères, tu choisis leur type (holistique, analytique ou algorithmique) et tu répartis les pondérations pour totaliser 100\u00a0%. C\'est le même principe qu\'une grille papier, mais réutilisable d\'une production à l\'autre.',
        voir: 'Conception › Grilles'
    },

    'type-de-critere': {
        cle: 'type-de-critere',
        terme: 'Type de critère',
        categorie: 'Structure',
        etape: 'numerisation',
        // A4, validé G. 20 oct. 2026, 9 h 23 : ce que fait l'application (un niveau, ou des points que décrit un barème).
        definition: 'La méthode d’évaluation d’un critère dans une grille. Trois types sont disponibles : holistique (tu attribues un niveau de l’échelle de performance), analytique (tu attribues des points, que son barème décrit) et algorithmique (une formule calcule la note à partir de ce que tu comptes sur la copie).',
        voir: 'Conception › Grilles'
    },

    'echelle-de-performance': {
        cle: 'echelle-de-performance',
        terme: 'Échelle de performance',
        categorie: 'Structure',
        etape: 'numerisation',
        // A3, validé G. 20 oct. 2026, 9 h 23 (plans de travail/TEXTES-2026-10-20-bareme.md) : les critères holistiques seuls.
        // B4, validé G. 22 nov. 2026 : « 0 – Aucun » en tête (l'Échelle de départ ne sème plus « PS – Préstructurel »).
        definition: 'Les niveaux que tu attribues aux critères holistiques lors de l’évaluation ; une seule échelle par évaluation. L’« Échelle de départ (IDME) » que l’application installe a cinq niveaux : « 0 – Aucun » en tête, puis Incomplet, Développement, Maîtrise, Étendu. Tu configures les seuils, les valeurs ponctuelles et les couleurs selon ton jugement professionnel.',
        voir: 'Conception › Échelles'
    },

    // Les six étiquettes d'« Apporter mon matériel » : définitions de la section « Apporter une grille que
    // tu as déjà » de l'onglet Aide (D4, validées par Grégoire le 19 oct. 2026, 19 h 01), mot pour mot —
    // un banc les compare. « Niveau (de performance) » ne se confond pas avec « Niveau RàI ».
    'critere': {
        cle: 'critere',
        terme: 'Critère',
        categorie: 'Structure',
        etape: 'numerisation',
        definition: 'Ce qui est attendu ; la question que tu te poses devant la copie.',
        voir: 'Conception › Grilles'
    },

    'element-observable': {
        cle: 'element-observable',
        terme: 'Élément observable',
        categorie: 'Structure',
        etape: 'numerisation',
        definition: 'Ce que tu regardes dans toutes les copies pour juger d’un critère. On dit aussi sous-critère.',
        voir: 'Conception › Grilles'
    },

    'descripteur': {
        cle: 'descripteur',
        terme: 'Descripteur',
        categorie: 'Structure',
        etape: 'numerisation',
        definition: 'Ce que tu observes dans une copie, à un niveau donné ; une réponse possible à la question du critère. Une seule vaut pour une copie.',
        voir: 'Conception › Grilles'
    },

    'niveau-de-performance': {
        cle: 'niveau-de-performance',
        terme: 'Niveau (de performance)',
        categorie: 'Structure',
        etape: 'numerisation',
        definition: 'Le nom d’un stade de qualité du travail observé, par exemple « Sommaire » ou « Efficace ».',
        voir: 'Conception › Échelles'
    },

    'points': {
        cle: 'points',
        terme: 'Points',
        categorie: 'Structure',
        etape: 'numerisation',
        definition: 'Ce que vaut une réponse, en chiffres.',
        voir: 'Conception › Grilles'
    },

    // #1120, lot 2 (20 oct. 2026) : A1 et A2, validés G. 20 oct. 9 h 23 (plans de travail/TEXTES-2026-10-20-bareme.md),
    // la source unique des deux définitions.
    'bareme': {
        cle: 'bareme',
        terme: 'Barème',
        categorie: 'Structure',
        etape: 'numerisation',
        definition: 'Pour un critère noté en points, ce que valent ces points : une suite de tranches, chacune avec ses points et ce qu’on attend d’une copie qui les obtient. Chaque critère analytique a son propre barème.',
        voir: 'Conception › Grilles'
    },

    'tranche': {
        cle: 'tranche',
        terme: 'Tranche',
        categorie: 'Structure',
        etape: 'numerisation',
        definition: 'Une partie d’un barème : des points (un nombre, comme 2, ou deux bornes, comme 3 à 4), ce qu’on attend d’une copie qui les obtient et, si tu veux, un nom, comme « Partiel ».',
        voir: 'Conception › Grilles'
    },

    'ponderation': {
        cle: 'ponderation',
        terme: 'Pondération',
        categorie: 'Structure',
        etape: 'numerisation',
        // #1152, lot 3 : la première phrase (19 oct.) reste mot pour mot ; le second sens vient du glossaire statique.
        definition: 'Le poids d’un critère dans la grille. Pour une production, c’est son poids dans la note finale : les artefacts d’un portfolio n’en ont pas, c’est le portfolio qui le porte.',
        voir: 'Conception › Grilles · Conception › Productions'
    },

    'cartouche-de-retroaction': {
        cle: 'cartouche-de-retroaction',
        terme: 'Cartouche de rétroaction',
        categorie: 'Structure',
        etape: 'numerisation',
        definition: 'Matrice de commentaires généraux automatiques que tu prépares une fois : un commentaire par combinaison critère × niveau de performance. Lors de l\'évaluation, l\'application assemble automatiquement une rétroaction personnalisée à partir de ces commentaires.',
        voir: 'Conception › Cartouches'
    },

    'pratique-de-notation': {
        cle: 'pratique-de-notation',
        terme: 'Pratique de notation',
        categorie: 'Structure',
        etape: 'numerisation',
        definition: 'Ta recette complète pour construire la note. Cinq pratiques sont disponibles : cumulative (CUM), hybride (HYB), par standards (STD), par spécifications (SPE) et dénotation (DEN). La pratique détermine comment les résultats de tes évaluations se transforment en note finale. Tu peux toujours la changer.',
        voir: 'Conception › Pratiques'
    },

    'evaluation': {
        cle: 'evaluation',
        terme: 'Évaluation',
        categorie: 'Évaluations',
        etape: 'croisement',
        definition: 'Le geste de juger chaque critère d\'une grille pour une production donnée et un·e étudiant·e donné·e, selon son type : un niveau de l\'échelle pour un critère holistique, des points pour un critère analytique ; un critère algorithmique se calcule à partir de ce que tu comptes sur la copie. La rétroaction se construit au fur et à mesure.',
        voir: 'Évaluation › Annoter'
    },

    'retroaction': {
        cle: 'retroaction',
        terme: 'Rétroaction',
        categorie: 'Évaluations',
        etape: 'croisement',
        definition: 'Le commentaire personnalisé que l\'application assemble automatiquement à partir des cartouches. Chaque critère évalué contribue un fragment de texte ; l\'ensemble forme un retour structuré que tu peux copier, exporter ou transmettre à l\'étudiant·e.',
        voir: 'Évaluation › Annoter'
    },

    'jeton': {
        cle: 'jeton',
        terme: 'Jeton',
        categorie: 'Évaluations',
        etape: 'croisement',
        definition: 'Une occasion supplémentaire offerte à l\'étudiant·e de démontrer sa compétence ou son habileté. Deux types : Délai (temps supplémentaire selon une entente convenue) et Reprise (nouvelle tentative complète — le résultat remplace le précédent). Les jetons favorisent la motivation intrinsèque et l\'apprentissage profond plutôt que la simple amélioration d\'une note.',
        voir: 'Conception › Pratiques · Évaluation › Annoter'
    },

    'tampon-estampe': {
        cle: 'tampon-estampe',
        terme: 'Tampon / Estampe',
        categorie: 'Travaux',
        etape: 'croisement',
        definition: 'Marques visuelles que tu apposes sur les copies importées pour annoter le travail de l\'étudiant·e. Ils permettent d\'identifier des éléments précis (erreurs, réussites, points d\'attention) directement sur le document, comme tu le ferais avec un stylo sur une copie papier.',
        voir: 'Évaluation › Annoter'
    },

    'presence-assiduite-saisie': {
        cle: 'presence-assiduite-saisie',
        terme: 'Présence / Assiduité (saisie)',
        categorie: 'Présences',
        etape: 'croisement',
        definition: 'La saisie des présences et absences pour chaque séance. Les séances sont générées automatiquement à partir du calendrier et de l\'horaire. Cette donnée alimente l\'indice A (Assiduité) du tableau de bord.',
        voir: 'Suivi › Présences'
    },

    'indice-a-assiduite': {
        cle: 'indice-a-assiduite',
        guide: 'acp',
        terme: 'Indice A — Assiduité',
        categorie: 'Tableau de bord',
        etape: 'observation',
        definition: 'Mesure l\'exposition de l\'étudiant·e aux situations d\'apprentissage : sa présence en classe, sa disponibilité à recevoir l\'enseignement. Ce n\'est pas un jugement sur la qualité de sa participation — c\'est le constat qu\'il ou elle était là, exposé·e au contenu. Un·e étudiant·e absent·e ne peut pas apprendre ce qui a été enseigné ce jour-là, quelle que soit sa compétence. A, ce sont les périodes où l\'étudiant·e était présent·e, divisées par les périodes offertes, sur les seules séances saisies : une séance à laquelle tu n\'as pas touché s\'affiche « Séance non saisie » et n\'entre pas dans A ; tant qu\'aucune séance ne compte, A est inconnue.',
        voir: 'Suivi › Groupe'
    },

    'indice-c-completion': {
        cle: 'indice-c-completion',
        guide: 'acp',
        terme: 'Indice C — Complétion',
        categorie: 'Tableau de bord',
        etape: 'observation',
        definition: 'Mesure la régularité de la mise en pratique : l\'étudiant·e remet-il ou elle ses productions ? Ce n\'est pas la qualité du travail qui est observée ici, mais le fait qu\'il ou elle s\'exerce. La complétion reflète l\'engagement dans le processus d\'apprentissage — un·e étudiant·e qui ne remet rien ne se pratique pas, indépendamment de son potentiel.',
        voir: 'Suivi › Groupe'
    },

    'indice-p-performance': {
        cle: 'indice-p-performance',
        guide: 'acp',
        terme: 'Indice P — Performance',
        categorie: 'Tableau de bord',
        etape: 'observation',
        definition: 'Mesure la compétence démontrée au moment T : le résultat obtenu aux évaluations, exprimé en chiffre ou en lettre selon la pratique de notation. C\'est une photographie, pas un pronostic. Un P faible avec un C élevé signale un·e étudiant·e qui fournit l\'effort sans obtenir les résultats — c\'est un signal pour intervenir et regarder plus précisément sur quel critère ou habileté se situe la difficulté.',
        voir: 'Suivi › Groupe'
    },

    'indices-a-c-p-ensemble': {
        cle: 'indices-a-c-p-ensemble',
        terme: 'Indices A-C-P (ensemble)',
        categorie: 'Tableau de bord',
        etape: 'observation',
        definition: 'Les trois indices résument le contexte d\'apprentissage observé de chaque étudiant·e. Ensemble, ils forment un portrait : A dit «est-ce que l\'étudiant·e est exposé·e à l\'apprentissage ?», C dit «est-ce qu\'il ou elle se pratique ?», P dit «est-ce que ça se traduit en compétence ?». Les zones de couleur aident à repérer rapidement qui a besoin d\'attention. Cette lecture est subjective : elle est relative non seulement aux traces que laisse l\'étudiant·e, mais aussi à la lecture qu\'en fait l\'enseignant·e.',
        voir: 'Suivi › Groupe'
    },

    'pattern-d-apprentissage': {
        cle: 'pattern-d-apprentissage',
        guide: 'rai',
        terme: 'Pattern d\'apprentissage',
        categorie: 'Tableau de bord',
        etape: 'observation',
        definition: 'Un signal récurrent dans la mobilisation observée d\'un·e étudiant·e — par exemple, une tendance à la baisse de complétion, une performance stable malgré des absences, ou un désengagement progressif. Les patterns aident à repérer des dynamiques qui ne seraient pas visibles sur une seule évaluation.',
        voir: 'Suivi › Groupe · Suivi › Étudiant·es'
    },

    'zone-de-couleur': {
        cle: 'zone-de-couleur',
        terme: 'Zone de couleur',
        categorie: 'Tableau de bord',
        etape: 'observation',
        definition: 'Les paliers qui traduisent A et C en mots et en couleurs : la liste des étudiant·es, les pastilles de « Détails », le contexte du profil et les barres de l’Aperçu. Trois seuils découpent quatre paliers. Ils se règlent dans Labo > Observation > Micro-données ACP > Seuils d’interprétation. P, lui, se lit dans les seuils de l’échelle.',
        voir: 'Suivi › Étudiant·es · Labo › Observation'
    },

    'rai-reponse-a-l-intervention': {
        cle: 'rai-reponse-a-l-intervention',
        guide: 'rai',
        terme: 'RàI — Réponse à l\'Intervention',
        categorie: 'Tableau de bord',
        etape: 'observation',
        definition: 'Modèle de soutien en trois niveaux, du plus large au plus ciblé. Niveau 1 (universel) : les pratiques pédagogiques pour tout le groupe. Niveau 2 (préventif) : interventions ciblées pour les étudiant·es montrant des difficultés émergentes. Niveau 3 (intensif) : accompagnement individualisé pour les difficultés persistantes. Le tableau de bord identifie les signaux ; c\'est l\'enseignant·e qui décide de l\'intervention.',
        voir: 'Suivi › Interventions'
    },

    'niveau-rai': {
        cle: 'niveau-rai',
        guide: 'rai',
        terme: 'Niveau RàI',
        categorie: 'Tableau de bord',
        etape: 'observation',
        definition: 'Le niveau de soutien attribué à un·e étudiant·e selon les signaux du tableau de bord. Niveau 1 : aucune intervention spécifique nécessaire. Niveau 2 : note du cours à ce jour sous le seuil minimal de réussite (celui de l’échelle, la note de passage sans ce seuil), ou « Difficulté persistante » — intervention préventive recommandée. Niveau 3 : sous ce seuil avec une difficulté sur un critère de fondation, ou « Non-participation » — accompagnement intensif recommandé. Tant que la note du cours ne s’affiche pas, un signalement diagnostique fixe le niveau que son palier porte. Quand la moyenne du groupe, pour la note du cours à ce jour, est sous ce seuil, une phrase vise l’enseignement universel. Le pattern des derniers artefacts (3 par défaut) nomme le besoin. Quand l’observation SOLO est activée, le pattern lit tous les critères de la grille du dépistage, sauf ceux marqués « Aucun » ; sinon, tous. L’indice de persistance (IPB) nomme la cible de l’intervention ; il ne fixe pas le niveau.',
        voir: 'Suivi › Interventions'
    },

    'seuils-de-depistage': {
        cle: 'seuils-de-depistage',
        terme: 'Seuils de dépistage',
        categorie: 'Réglages',
        etape: 'observation',
        definition: 'Les valeurs qui déterminent les couleurs et les alertes dans le tableau de bord. Valeurs par défaut : Progression 10 points (%), Sensibilité des flèches par critère 5 points (%), Défi ≤70\u00a0%. Toute modification s\'applique immédiatement à tous les calculs — diagnostics RàI, patterns et recommandations.',
        voir: 'Labo › Observation'
    },

    'idme': {
        cle: 'idme',
        guide: 'solo',
        terme: 'IDME',
        categorie: 'Structure / Tableau de bord',
        etape: 'observation',
        definition: 'Quatre niveaux de performance alignés sur la taxonomie SOLO : Incomplet, Développement, Maîtrise, Étendu. Ces niveaux servent de référence dans les échelles, les grilles et les cartouches. Ils décrivent la qualité de la démonstration de compétence à un moment donné.',
        voir: 'Conception › Échelles'
    },

    'solo': {
        cle: 'solo',
        guide: 'solo',
        terme: 'SOLO',
        categorie: 'Cadre théorique',
        etape: 'observation',
        definition: 'Structure of Observed Learning Outcomes, développée par Biggs and Collis (1982). Taxonomie qui décrit la complexité croissante des réponses d\'apprentissage : préstructurel, unistructurel, multistructurel, relationnel, abstrait étendu. Dans Luciole, la taxonomie SOLO fonde les niveaux IDME et le dépistage des actions cognitives.',
        voir: 'Labo › Observation'
    },

    'aco-actions-cognitives-observees': {
        cle: 'aco-actions-cognitives-observees',
        terme: 'ACO — Actions Cognitives Observées',
        categorie: 'Tableau de bord / Travaux',
        etape: 'observation',
        definition: 'Trois actions cognitives observables que tu peux repérer sur les copies de tes étudiant·es à l\'aide de tampons ou estampes : Repérage (identifier un élément), Liaison (relier des éléments entre eux) et Ouverture (transférer, généraliser, critiquer). Les résultats alimentent le profil ACO et l\'export de recherche. Cette mesure est subjective — elle dépend des traces que laisse l\'étudiant·e et de la lecture qu\'en fait l\'enseignant·e. La dynamique ressemble à une mycorrhization : des connexions cognitives invisibles se forment en profondeur, et ce n\'est que plus tard qu\'on voit l\'émergence des fruits à la surface.',
        voir: 'Évaluation › Annoter · Suivi › Profils'
    },

    'rlo-reperage-liaison-ouverture': {
        cle: 'rlo-reperage-liaison-ouverture',
        terme: 'RLO — Repérage, Liaison, Ouverture',
        categorie: 'Cadre théorique',
        etape: 'observation',
        definition: 'Les trois actions cognitives qui composent l\'ACO. Le Repérage consiste à identifier un élément pertinent. La Liaison consiste à relier des éléments entre eux (comparer, organiser, expliquer les relations). L\'Ouverture consiste à aller au-delà du donné (transférer, généraliser, émettre des hypothèses, critiquer). Ces trois actions correspondent aux niveaux de complexité croissante de la taxonomie SOLO.',
        voir: 'Évaluation › Annoter'
    },

    'profil-aco': {
        cle: 'profil-aco',
        terme: 'Profil ACO',
        categorie: 'Tableau de bord',
        etape: 'observation',
        definition: 'Le portrait des actions cognitives observées chez un·e étudiant·e, construit à partir des annotations RLO sur ses copies. Le profil ACO montre la répartition entre repérage, liaison et ouverture — il rend visible le type de pensée que l\'étudiant·e mobilise, pas seulement le résultat obtenu. C\'est un outil d\'observation, pas une note.',
        voir: 'Suivi › Profils'
    },

    'engagement-cognitif': {
        cle: 'engagement-cognitif',
        terme: 'Engagement cognitif',
        categorie: 'Cadre théorique',
        etape: 'observation',
        definition: 'La qualité de la mobilisation intellectuelle de l\'étudiant·e — pas seulement sa présence ou sa participation visible. L\'engagement cognitif est difficile à mesurer directement : on l\'observe à travers les questions posées, les réponses aux sollicitations (tirage au sort, questions flash) et surtout les traces écrites (annotations RLO). Les évaluations en sont le proxy le plus proche, mais elles restent ponctuelles. Cette mesure est fondamentalement subjective.',
        voir: 'Suivi › Profils'
    },

    'alignement-pedagogique': {
        cle: 'alignement-pedagogique',
        terme: 'Alignement pédagogique',
        categorie: 'Planification',
        etape: 'competence',
        definition: 'Le lien de cohérence entre ce que tu vises (compétence, connaissances), comment tu l\'enseignes (activités, soutien) et comment tu le vérifies (évaluations). La carte mentale de Luciole rend ces liens visibles et signale les incohérences — un objectif sans production liée, une connaissance sans évaluation prévue. Ces alertes sont des pistes de réflexion, pas des erreurs à corriger.',
        voir: 'Conception › Alignement'
    },

    'carte-mentale': {
        cle: 'carte-mentale',
        terme: 'Carte mentale',
        categorie: 'Planification',
        etape: 'competence',
        definition: 'L\'outil visuel interactif qui représente l\'alignement pédagogique de ton cours. Tu y places des nœuds (compétence, connaissances, activités, évaluations) et tu les relies pour rendre visibles les connexions. La compétence du devis ministériel ou du plan-cadre est un bon point de départ.',
        voir: 'Conception › Alignement'
    },

    'noeud': {
        cle: 'noeud',
        terme: 'Nœud',
        categorie: 'Planification',
        etape: 'competence',
        definition: 'Un élément cognitif dans la carte mentale : compétence, connaissance, activité d\'apprentissage, évaluation, soutien, etc. Chaque nœud peut être relié à d\'autres pour matérialiser l\'alignement pédagogique.',
        voir: 'Conception › Alignement'
    },

    'sequence': {
        cle: 'sequence',
        terme: 'Séquence',
        categorie: 'Planification',
        etape: 'competence',
        definition: 'Un regroupement de leçons qui poursuivent les mêmes idées maîtresses. La séquence est un regroupement LOGIQUE, pas une case du calendrier : c\'est chaque leçon qui porte sa semaine. Une séquence peut en contenir une autre.',
        voir: 'Conception › Alignement'
    },

    'lecon': {
        cle: 'lecon',
        terme: 'Leçon',
        categorie: 'Planification',
        etape: 'competence',
        definition: 'Un bloc pédagogique à l\'intérieur d\'une séquence, porteur de ses objectifs et de sa semaine. Une leçon peut s\'étaler sur plusieurs séances. Elle accueille des connaissances, des activités et des évaluations — dont, si tu le veux, les cinq blocs d\'enseignement explicite.',
        voir: 'Conception › Alignement'
    },

    'enseignement-explicite-5-phases': {
        cle: 'enseignement-explicite-5-phases',
        terme: 'Enseignement explicite (5 phases)',
        categorie: 'Planification',
        etape: 'competence',
        definition: 'Structure pédagogique en cinq étapes pour organiser une leçon : Ouverture (capter l\'attention, justifier l\'objectif, vérifier les préalables), Modélisation (démontrer), Pratique guidée (accompagner), Pratique autonome (laisser faire seul·e), Clôture (synthétiser). Les cinq blocs sont dans la palette de la carte, dans leur propre zone — ce sont des activités à part entière, et rien ne t\'oblige à les utiliser.',
        voir: 'Conception › Alignement'
    },

    'som-sommative': {
        cle: 'som-sommative',
        terme: 'CUM — Cumulative',
        categorie: 'Pratiques de notation',
        etape: 'transversal',
        // Validé par Grégoire le 6 déc. 2026, texte inchangé (mot du 4 déc.) (fiches de la notation, point 4, #483 ; posé le 6 déc.) : les deux phrases du formatif, « Dans une pratique
        // cumulative… entre dans la note. ». Avant : « Un travail formatif reçoit une pondération de 0 : il reste hors de la note, et cela ne
        // change pas la famille. »
        definition: 'Pratique de notation habituelle, souvent appelée sommative ou traditionnelle : la note est le cumul pondéré des résultats. Toutes les évaluations sommatives comptent, celles du début autant que celles de la fin, chacune selon sa pondération, et aucune note n\'est révisée. Dans une pratique cumulative, un travail formatif reçoit une pondération de 0 : ce travail reste hors de la note et la pratique reste cumulative. Dans une pratique hybride, la pondération ne décide pas : c\'est le bloc où la production est rangée qui décide si la production entre dans la note. Dès qu\'une reprise est offerte, la pratique devient hybride.',
        voir: 'Conception › Pratiques'
    },

    'hyb-hybride': {
        cle: 'hyb-hybride',
        terme: 'HYB — Hybride',
        categorie: 'Pratiques de notation',
        etape: 'transversal',
        definition: 'Pratique de notation où la note se construit encore par cumul, en points ou en niveaux de performance, mais où une note peut être révisée en cours d\'apprentissage. Retenir les meilleures productions ou les plus récentes, ou offrir des jetons de reprise : un seul de ces moyens suffit. D\'autres productions peuvent rester obligatoires et compter toutes.',
        voir: 'Conception › Pratiques'
    },

    'std-pan-par-standards': {
        cle: 'std-pan-par-standards',
        terme: 'STD — Par standards',
        categorie: 'Pratiques de notation',
        etape: 'transversal',
        definition: 'Pratique alternative de notation qui donne un niveau par cible d\'apprentissage du cours. La note se construit d\'après les niveaux que l\'étudiant·e a démontrés pour chaque cible. L\'étudiant·e progresse en montrant sa maîtrise, pas en accumulant des points.',
        voir: 'Conception › Pratiques'
    },

    'spe-pan-par-specifications': {
        cle: 'spe-pan-par-specifications',
        terme: 'SPE — Par spécifications',
        categorie: 'Pratiques de notation',
        etape: 'transversal',
        definition: 'Pratique alternative de notation qui fonctionne par contrat : chaque production est réussie ou non selon des critères prédéfinis. C\'est l\'ensemble des cibles atteintes qui détermine la note finale, pas une moyenne.',
        voir: 'Conception › Pratiques'
    },

    'den-denotation': {
        cle: 'den-denotation',
        terme: 'DEN — Dénotation',
        categorie: 'Pratiques de notation',
        etape: 'transversal',
        definition: 'Pratique de réduction ou d\'élimination de la notation (PRÉN) qui retire la note chiffrée des travaux en cours de route au profit d\'une rétroaction qualitative appuyée sur des cibles et des critères explicites (grille, échelle). La note certificative (selon le Règlement sur le régime des études collégiales, RREC : 60 réussite / 59 échec) est posée par jugement à la fin — jamais « pas de note ».',
        voir: 'Conception › Pratiques'
    },

    'pan-pratique-alternative-de-notation': {
        cle: 'pan-pratique-alternative-de-notation',
        terme: 'PAN — Pratique Alternative de Notation',
        categorie: 'Pratiques de notation',
        etape: 'transversal',
        definition: 'Terme qui désigne les pratiques Standards (STD) et Spécifications (SPE). La Dénotation (DEN) est une PRÉN ; l\'application lui donne aussi le badge « PAN » par commodité. Dans le contexte PAN, les productions sont d\'abord des occasions d\'apprentissage et de mise en pratique, pas des épreuves évaluatives. Dans une PAN, on fixe des cibles d\'apprentissage et on juge le degré de maîtrise de chacune à partir des niveaux de performance observés : la compétence ne s\'établit jamais par un cumul de points. Les jetons de reprise y sont possibles aussi.',
        voir: 'Conception › Pratiques'
    },

    'mode-assistance-icones': {
        cle: 'mode-assistance-icones',
        // Lot « Les deux parcours », partie 1 : terme et définition validés par Grégoire le 9 nov. 2026 à 9 h 11 (Cowork), mot pour mot.
        terme: 'Aide dans les pages',
        categorie: 'Préférences',
        etape: 'interface',
        definition: 'Les info-bulles, l’aide à l’écran et les flèches. Elle s’active ou se coupe dans le panneau « Assistance » du menu. Elle est indépendante des parcours.',
        voir: 'En-tête › Menu › Assistance'
    },

    'parcours-guide-tour': {
        cle: 'parcours-guide-tour',
        // Lot « Les deux parcours », partie 1 : terme, définition et chemin validés par Grégoire le 9 nov. 2026 à 9 h 11 (Cowork), mot pour mot.
        terme: 'Parcours assisté',
        categorie: 'Aide',
        etape: 'interface',
        definition: 'Un parcours où tu fais les gestes toi-même, accompagné·e pas à pas : d’abord sur une classe de démonstration, puis avec ta propre classe. Tu peux le quitter à tout moment et le reprendre à la même étape depuis le panneau « Assistance » du menu.',
        voir: 'En-tête › Menu › Assistance'
    },

    'bilan-reflexif': {
        cle: 'bilan-reflexif',
        terme: 'Bilan réflexif',
        categorie: 'Réglages',
        etape: 'interface',
        definition: 'Un outil du Labo pour recueillir l’expérience vécue : un questionnaire que tu distribues à tes étudiant·es, l’import de leurs réponses, un rapport d’analyse (score moyen sur 4, signaux forts), et ton auto-réflexion d’enseignant·e. C\'est un outil de pratique réflexive, pas un formulaire obligatoire.',
        voir: 'Labo › Bilan'
    },

    // Bloc 2 des textes relus (15 oct. 2026, #364 T4) : ex-« Namespacing (préfixe trimestre) ».
    'trimestres-separes': {
        cle: 'trimestres-separes',
        terme: 'Trimestres séparés',
        categorie: 'Réglages',
        etape: 'interface',
        definition: 'Chaque trimestre garde ses propres grilles, pratiques et évaluations. Ce que tu changes cet automne ne touche pas l’hiver dernier. Pour reprendre un modèle d’un autre trimestre, importe-le par « Importer depuis un autre trimestre », dans la fenêtre de sa bibliothèque : l’application en crée une copie dans ton trimestre actif, et l’original reste intact là où il était.',
        voir: 'Conception › Productions, Grilles, Échelles, Cartouches, Pratiques'
    },

    // Bloc 1 des textes relus (15 oct. 2026, #364 T3) : le Comparateur et ses maquettes.
    'comparateur-pratiques': {
        cle: 'comparateur-pratiques',
        terme: 'Exploration des pratiques',
        categorie: 'Pratiques de notation',
        etape: 'transversal',
        definition: 'Un écran du Labo qui montre, côte à côte, la note que deux ou trois pratiques donneraient aux mêmes parcours d’étudiant·es. Il sert à choisir ou à ajuster une pratique avant de l’adopter. Il ne modifie aucune note.',
        voir: 'Labo › Exploration'
    },

    'maquette-pratique': {
        cle: 'maquette-pratique',
        terme: 'Maquette (de pratique)',
        categorie: 'Pratiques de notation',
        etape: 'transversal',
        definition: 'Une copie d’essai d’une de tes pratiques, faite pour être comparée. Elle reste dans l’Exploration : tu ne peux pas l’appliquer à un groupe tant que tu ne l’as pas adoptée. Une maquette dont tu ne te sers pas depuis 30 jours porte la mention « dormant ».',
        voir: 'Labo › Exploration'
    },

    'deriver-maquette': {
        cle: 'deriver-maquette',
        terme: 'Dériver une maquette',
        categorie: 'Pratiques de notation',
        etape: 'transversal',
        definition: 'Créer une maquette à partir d’une de tes pratiques. La pratique d’origine n’est pas modifiée. On dérive d’une pratique, jamais d’une autre maquette.',
        voir: 'Labo › Exploration'
    },

    // #1152, lot 3 (28 oct. 2026) : ce que le glossaire statique de l'Aide avait d'unique et de juste, remesuré au code,
    // et les mots tranchés du plan de la refonte. Le sous-critère : D5 de l'audit du 24 oct., une seule définition
    // (l'élément observable du 19 oct., le sens algorithmique des 21-22 oct.).
    'sous-critere': {
        cle: 'sous-critere',
        terme: 'Sous-critère',
        categorie: 'Structure',
        etape: 'numerisation',
        definition: 'Un élément observable : ce que tu regardes dans toutes les copies pour juger d’un critère. Dans un critère algorithmique, les sous-critères sont les catégories de ce que tu comptes. Chaque sous-critère porte un code, un nom, une pondération (ce que pèse un code posé : 1 par défaut, 0,5 pour le compter à moitié) et une observation, que l\'étudiant·e lit. Le calcul reçoit la somme pondérée des codes posés. « Partir de la liste du français écrit » en crée dix d\'un coup. Ils se règlent à l’étape « Codes utilisés » du critère.',
        voir: 'Conception › Grilles'
    },

    'observation-sous-critere': {
        cle: 'observation-sous-critere',
        terme: 'Observation (d’un sous-critère)',
        categorie: 'Structure',
        etape: 'numerisation',
        definition: 'Dans un critère algorithmique, le texte d’un sous-critère que l’étudiant·e lit à propos de ce code.',
        voir: 'Conception › Grilles'
    },

    'srpnf': {
        cle: 'srpnf',
        // Validé par Grégoire le 28 oct. 2026, 14 h 15 (« on garde »), mot pour mot (#1152, lot 3) : sa grille de référence, une grille d'exemple.
        terme: 'SRPNF',
        categorie: 'Structure',
        etape: 'numerisation',
        definition: 'Les initiales des critères des grilles de la démonstration : Structure, Rigueur, Plausibilité, Nuance et Français écrit. Une grille d’exemple, et non une structure du logiciel. Toute grille de critères fonctionne de la même façon, quel que soit ton nombre de critères et ta discipline.',
        voir: 'Conception › Grilles'
    },

    'notes-finalisees': {
        cle: 'notes-finalisees',
        terme: 'Notes finales',
        categorie: 'Pratiques de notation',
        etape: 'transversal',
        definition: 'Une case de la pratique de notation, à cocher quand les notes sont arrêtées. Les PDF de rétroaction titrent alors « Note finale », à la place de « Note actuelle du cours » (pratique cumulative) ou de « Note provisoire » (pratique alternative), et ne listent plus les « Artefacts à venir ». En mode « Deux blocs », une production obligatoire non remise compte alors pour zéro ; avant, elle est laissée de côté. En standards, une terminale non remise ou écartée compte alors pour zéro.',
        voir: 'Conception › Pratiques'
    },

    'verrouillage': {
        cle: 'verrouillage',
        terme: 'Verrouillage',
        categorie: 'Évaluations',
        etape: 'croisement',
        definition: 'Une copie évaluée ne compte dans la note qu’une fois verrouillée : « Verrouiller », en haut de Paramètres et de la palette Annotation. Verrouillée, elle montre la note remise ; pour la corriger, déverrouille-la. Une copie « Non verrouillée » ne compte pas encore. Dans la saisie des présences, « Verrouiller la saisie » fige une séance.',
        voir: 'Évaluation › Annoter · Suivi › Présences'
    },

    'reassigner': {
        cle: 'reassigner',
        terme: 'Réassigner',
        categorie: 'Évaluations',
        etape: 'croisement',
        definition: 'Changer l’étudiant·e, la production ou l’évaluation d’une copie. « Réassigner », dans le menu « Actions » d’une rangée de la Liste, ouvre les « Propriétés du fichier » ; « Réassigner la sélection » le fait pour plusieurs copies.',
        voir: 'Évaluation › Liste'
    },

    'journee-sans-cours': {
        cle: 'journee-sans-cours',
        terme: 'Journée sans cours',
        categorie: 'Réglages',
        etape: 'numerisation',
        definition: 'Un jour où le cours n’a pas lieu, déclaré dans « Journées sans cours » avec sa nature : Institutionnel, Férié ou Personnel. Un jour institutionnel ou férié ne compte pas dans la numérotation des semaines ; un jour personnel, si. Sauf pour un jour personnel, tu peux y déclarer la reprise, par « Horaire de reprise » et « Date de reprise » : une reprise ne se fait pas toute seule.',
        voir: 'Cadre › Trimestre'
    },

    'trimestre-clos': {
        cle: 'trimestre-clos',
        terme: 'Trimestre clos',
        categorie: 'Réglages',
        etape: 'numerisation',
        definition: 'Un trimestre terminé, figé en lecture seule ; clore ne libère aucun espace. On le clôt dans la bibliothèque des trimestres (⋮ › « Clore ») ; il passe alors dans le repli « Clos (n) », et « Rouvrir » le rend de nouveau modifiable. Le trimestre actif ne se clôt pas.',
        voir: 'Cadre › Trimestre'
    },

    'archive': {
        cle: 'archive',
        // Qualifié : le nom seul se soulignerait dans le chemin « Archives_LaboCodex/ » (aide reserve-versement, mesuré le 28 oct.).
        terme: 'Archive (d’un groupe-cours ou d’un trimestre)',
        categorie: 'Données',
        etape: 'interface',
        definition: 'Un fichier, hors de l’application, qui garde un groupe-cours ou un trimestre clos : « Archiver… », dans le menu Codex, pour un groupe-cours ; ⋮ › « Archiver le trimestre… », dans la bibliothèque des trimestres, pour un trimestre clos. Une fois l’archive vérifiée, ce qu’elle garde peut quitter l’application (« Archiver les copies… », « Renvoyer aux archives… »), puis revenir par « Faire revenir ».',
        voir: 'Réglages › Données'
    },

    'faire-revenir': {
        cle: 'faire-revenir',
        terme: 'Faire revenir',
        categorie: 'Données',
        etape: 'interface',
        definition: 'Ramener dans l’application ce qu’une archive vérifiée garde. Pour l’archive d’un groupe-cours, ses copies reviennent sous leurs fiches ; rien n’est remplacé ni effacé. Un trimestre renvoyé aux archives revient tel qu’il a été archivé, clos ; les autres trimestres, les cours et les réglages ne sont pas touchés.',
        voir: 'Réglages › Données'
    },

    'codex': {
        cle: 'codex',
        // Qualifié : le nom seul se soulignerait dans « Labo Codex » et « codex data » (aides contextuelles, mesuré le 28 oct.).
        terme: 'Codex (le fichier)',
        categorie: 'Données',
        etape: 'interface',
        definition: 'Ton codex est un fichier .zip qui rassemble tes données et les fichiers des travaux. Il ne change qu’à « Mettre à jour le codex », dans le menu Codex, en haut de l’écran. C’est lui qui te rend tes données si le navigateur les perd, et qui les porte d’un appareil à l’autre.',
        voir: 'En-tête › Codex'
    },

    'stockage-local': {
        cle: 'stockage-local',
        terme: 'Stockage local',
        categorie: 'Données',
        etape: 'interface',
        definition: 'Ce que tu fais s’enregistre dans ton navigateur, sur cet appareil : rien n’est envoyé ailleurs. En navigation privée, si tu nettoies les données du navigateur, ou si tu changes de navigateur ou d’appareil, ces données ne suivent pas : c’est ton codex qui te les rend.',
        voir: 'Réglages › Données'
    },

    'anonymisation': {
        cle: 'anonymisation',
        terme: 'Anonymisation',
        categorie: 'Interface',
        etape: 'interface',
        // MOT ACCEPTÉ 2026-12-08, 21 h 33 (noms scouts) : la phrase sur les noms ; avant « Élève 1 », « Élève 2 »…
        definition: 'Le mode anonymisé : chaque élève porte un nom scout, un animal suivi d’une qualité (« Marmotte Tenace »), et les groupes deviennent « Gr. A », « Gr. B »… (un insecte dans l’en-tête : « Groupe Abeille »). Tu travailles normalement : tout s’enregistre dans tes vraies données. Le bouton au masque, à droite du groupe actif, l’active et le coupe.',
        voir: 'En-tête › Groupe › Anonymisation'
    },

    'donnees-demo': {
        cle: 'donnees-demo',
        terme: 'Données démo',
        categorie: 'Interface',
        etape: 'interface',
        definition: 'Le bouton « Explorer », dans « À propos » de la page d’accueil : un cours fictif déjà configuré, à part de tes vraies données.',
        voir: 'Accueil'
    }

};

// Chaque terme { cle, terme, categorie, etape, definition, voir } devient
// une entrée { terme: {...} } dans CATALOGUE_ACCOMPAGNEMENT sous la clé
// `terme-<cle>` pour éviter tout conflit avec d'autres modes.
const entrees = {};
for (const cle in GLOSSAIRE) {
    if (Object.prototype.hasOwnProperty.call(GLOSSAIRE, cle)) {
        entrees['terme-' + cle] = { terme: GLOSSAIRE[cle] };
    }
}
window.accompagnement.ajouterEntrees(entrees);

})();
