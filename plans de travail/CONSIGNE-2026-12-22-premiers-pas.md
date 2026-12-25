# Consigne de codage : des premiers pas plus simples (1.288)

Écrite le 22 déc. 2026 (Opus). Codage : Fable, règle du projet. Contenu approuvé par Grégoire le 22 déc., 21 h 41.
PR en BROUILLON ; ni fusion, ni release, ni ligne dans `js/changelog-data.js`.
**Base : `main` une fois la 1.287.0 en ligne** (#1259 et #1118 touchent les mêmes écrans). Lots B et C : indépendants de la 1.287.
« Lu » = lu dans le code de la branche `assemblage/1.285.0-2026-12-22` (31d5bd904). Rien n'a été joué dans un navigateur. Les numéros de ligne auront bougé.

QF1 est tranchée et les mots de A3 et A5 sont validés : les lots A, B et C sont complets. Le lot D peut être codé ; son lien et son infobulle sont validés ; les phrases d'aide (D3) et celle de A5 sur la case RàI se soumettent après le codage.

| Lot | Fiche | Fichiers principaux |
|---|---|---|
| A. SOLO et RàI éteints au départ | #1118 | preferences.js, preferences-v2.js, codex.js, tableau-bord-apercu.js, profil-etudiant-sections-affichage.js, parcours-lire-ta-classe.js |
| B. Plus d'alerte du navigateur | #678 | cartouches.js, grilles.js, echelles.js, travaux-ui.js, travaux-import.js, productions-import-export.js |
| C. Étiqueter un geste à la fois | #1281 | materiel-aide.js, materiel-dissection.js |
| D. Labo › Observation passe dans Suivi | à inscrire | config.js, navigation.js, mesure-usage.js, index.html, tableau-bord-apercu.js, parcours-lire-ta-classe.js, aides |

**Ordre : D avant A.** Les invitations et l'aide de A nomment la page que D déplace.

Quatre PR. A et B touchent toutes deux `grilles.js` et `echelles.js` seulement si A y change un texte : éviter.

## Lot A. SOLO et RàI éteints au départ (#1118)

### Décidé par Grégoire le 19 oct.
- Les nouveaux défauts valent pour les nouvelles installations seulement.
- À la première ouverture de la nouvelle version, si l'installation a déjà un trimestre et que la préférence n'a jamais été touchée, l'application écrit la valeur d'aujourd'hui (activé). Même règle à l'ouverture d'un codex venu d'une version antérieure.
- Une invitation est une porte vers LE réglage de Labo › Outils d'observation, jamais un second réglage (la page change de place au lot D). RàI : Suivi du groupe. SOLO : profil › Accompagnement.

### A1. Les défauts et le stock
**Lu.** `DEFAUTS` (preferences.js:56 et 61) porte `true` pour les deux. `obtenirPreference` rend le défaut quand la clé est absente.
1. Passer les deux défauts à `false`.
2. Migration à drapeau unique, dans `lancerMigrationAuDemarrage`, APRÈS les deux existantes : s'il existe un trimestre réel (la démo ne compte pas), écrire `true` pour chaque clé ABSENTE. Ne jamais toucher une clé présente, même `false`.
3. ⚠ `enrichirPrefsV3DepuisTrimestres` compare des valeurs à `DEFAUTS` : vérifier ce que le changement de défaut réveille là.
4. Ouvrir un codex dont `manifeste.appVersion` est antérieure à la 1.288, ou illisible : même écriture pour les clés absentes du fichier. Le drapeau voyage avec le codex ; il ne doit pas empêcher ce cas. À la fusion, la valeur locale reste.
5. Une écriture refusée laisse le drapeau non posé, pour réessayer.

**Bancs** : installation vierge ; installation avec trimestre et clés absentes ; avec `false` choisi ; démo seule ; codex ancien sans les clés ; codex 1.288 sans les clés ; deux démarrages de suite.

⚠ Les essais Playwright qui partent d'un stockage vierge comptaient sur RàI et SOLO allumés. Les régler explicitement dans l'essai, sans affaiblir une assertion.
⚠ `sauvegarderPreferencesV2` écrit TOUT le panneau à chaque case touchée, et les deux cases sont `checked` dans index.html. Une case pas encore synchronisée rallumerait donc RàI ou SOLO sans geste. Retirer `checked` et prouver la synchronisation avant toute écriture.

### A2. L'onglet Accompagnement (QF1, TRANCHÉE par Grégoire le 22 déc., 21 h 46)
**Lu.** L'onglet entier dépend de `activerRai` (SECTIONS_PROFIL, profil-etudiant-sections-affichage.js:2380). Il contient aussi les services adaptés, « Confidentiel », l'historique des interventions et « + Nouvelle intervention ». Avec RàI éteint au départ, une nouvelle personne n'aurait rien de cela, et l'invitation SOLO placée là ne serait jamais vue.
**Décidé** : l'onglet reste toujours ; seule la carte RàI disparaît quand RàI est éteint. Effet voulu, à dire au rapport : qui avait éteint RàI retrouve l'onglet. Vérifier que rien d'autre dans l'onglet ne montre un niveau RàI.

### A3. Les deux invitations (mots VALIDÉS par Grégoire le 22 déc., 21 h 47 : ne pas les changer)
- **RàI**, dans la carte « Observation globale des besoins d'intervention » du Suivi du groupe, à la place des barres quand RàI est éteint :
  « Luciole peut repérer les étudiant·es qui auraient besoin d'aide, d'après leur note du cours à ce jour et leurs critères en difficulté. Ce dépistage adapte le modèle de la Réponse à l'intervention (RàI). L'activer ne change aucune note. » Bouton : « Voir le réglage ».
- **SOLO**, dans profil › Accompagnement, à la place de la carte SOLO :
  « Luciole peut décrire comment l'étudiant·e relie ses idées dans ses productions, d'après la taxonomie SOLO. L'activer ajoute un menu à chaque critère de tes grilles. Les critères créés avant portent « Aucun » : le dépistage ne les surveillera plus tant que tu n'auras pas choisi leur niveau. » Boutons : « Voir le réglage », « Voir mes grilles ».
- Lien discret « Ne plus proposer », une préférence par invitation (validé).
- Le bouton passe par `ouvrirOutilsObservation(<id de la case>)`, qui existe.

Pourquoi l'avertissement sur « Aucun » : lu, `estCritereSurveilleParDepistage` ignore l'étiquette quand SOLO est éteint et écarte « aucun » quand SOLO est allumé ; or un critère créé avec SOLO éteint reçoit « aucun » (`niveauSOLOCritereNeuf`). Activer SOLO peut donc faire disparaître des défis.

### A4. La démo
**Lu.** Le « Je regarde » de « Lire ta classe » se joue dans la démo et mène à l'onglet Accompagnement ; il ne vérifie que la démo. Avec RàI éteint, il viserait des éléments absents.
Supposition S1 : dans la démo, RàI et SOLO se lisent allumés tant que la personne n'a rien choisi. Lecture seulement, dans `obtenirPreference` ; rien n'est écrit.
La Pratique guidée, elle, refuse déjà avec une phrase claire (`REFUS_9_NOV.rai`) : ne pas y toucher.

### A5. Les mots qui parlent de SOLO quand SOLO est éteint
RàI allumé et SOLO éteint : la barre garde « (SOLO) » dans son titre (tableau-bord-apercu.js:2516 et 2706), et ses aides (`tdb-patterns`, hover:594 ; popup) parlent de critères multistructurels, alors que tous les critères sont surveillés. **Validé par Grégoire le 22 déc., 21 h 47**, dans ce cas seulement : titre « Structure des apprentissages fondamentaux » ; aide « Progression sur tous les critères de ta grille de dépistage. »
L'Aide dit de la case RàI qu'elle est « cochée au départ » (index.html:11083) : faux après ce lot. Proposé, **à valider** : « éteinte au départ dans une nouvelle installation ». Chercher la même affirmation pour SOLO.
Corriger aussi le commentaire périmé de `pratiques.js` (« pan-standards ») : le code retombe sur « sommative ».

## Lot B. Plus d'alerte du navigateur (#678)

**Compté** (hors commentaires ; « appelée » = le nom paraît ailleurs dans le code, un grep, pas une preuve d'atteinte) :

| Fichier | alert | dans une fonction appelée | sans appelant trouvé |
|---|---|---|---|
| cartouches.js | 40 | 34 | importerCommentaires (4), exporterCartoucheActive (2) |
| grilles.js | 29 | 29 | |
| echelles.js | 26 | 26 | |
| travaux-ui.js | 16 | 15 | appliquerCorrectionIdentite (1) |
| travaux-import.js | 4 | 4 | |
| productions-import-export.js | 6 | 4 | exporterProductionActive (2) |

Même méthode que le parcours 1 (lot 21, sentinelle-678) :
1. Un refus ou un échec court : `notifications` (warning ou erreur). Un message qui énumère ou tient en plusieurs paragraphes : `uiDialogues.informer`, avec `preformate`.
2. Les mots restent, sauf les tournures fautives : « Créez d'abord » et « Veuillez » passent au tutoiement, « trimestre actif » inchangé. Lister chaque phrase changée au rapport.
3. ⚠ `alert` arrête le code, `informer` non. Là où la suite dépend de la lecture (`supprimerGrilleAvecPorteDeSortie`, `lancerImport`, `supprimerOuRemplacerEchelle`), attendre la fermeture.
4. Une fonction sans appelant : la confirmer, puis la retirer, ou la nommer dans la sentinelle avec sa raison.
5. Étendre la sentinelle aux six fichiers. `importerCommentaires` et ses voisines : vérifier d'abord les appels par `data-action`.

**Hors du lot** : les 29 `confirm(` de ces fichiers. Les rendre asynchrones change leurs appelants ; à inscrire comme suite de la fiche.

## Lot C. Étiqueter un geste à la fois (#1281)

Mots et règles **validés** le 14 nov. : `plans de travail/CONSIGNE-2026-11-14-essai-novice.md`, lot 4 f.
**Déjà fait** : « L'exemple est étiqueté » n'apparaît plus trop tôt (materiel-aide.js, `geste`) ; « Voir la suite de l'exemple » existe dans le modèle d'« Évaluer » (parcours-evaluer.js), qui guide déjà dans un ordre fixe. Ne pas toucher à ce modèle.

**Reste**, pour « Étiqueter l'exemple moi-même » (Apporter mon matériel) et la carte « Ta grille, pas à pas » :
1. Une seule consigne à la fois. Les trois pas généraux se lisent une fois, puis se replient derrière « Comment étiqueter ? ».
2. Ordre fixe sur la première section entière : titre, section, critère, élément observable, niveau de performance, descripteur, points, total. Chaque étiquette est grisée une fois posée. Un type absent de la section est sauté.
3. Puis le message validé « La première section est faite », avec « Voir la suite de l'exemple » sur la page. Réutiliser la pose du modèle, ne pas la recopier.
4. Sur la grille de la personne : aucun ordre imposé, seulement la règle 1. `aide()` y suit déjà le premier manque.

Rien ne s'écrit pendant l'exemple. Le vérifier au banc.

## Lot D. Labo › Observation passe à la fin de Suivi (ajout du 23 déc. 2026)

Grégoire, 23 déc., 8 h 36 (Toronto) : « Oui, bonne idée, on le fait dans la 1.288. »

**Tranché, 23 déc., 8 h 37** : le sous-onglet s'appelle « Dépistage ». À la question « est-ce que « Dépistage » te convient […] et m'autorises-tu à toucher `config.js` et `navigation.js` pour ce déplacement aussi ? », Grégoire a répondu : « Oui, bonne idée également, on nomme « dépistage » cet onglet. » L'accord vaut pour ce seul déplacement.

### D1. Le déplacement
- `config.js` : retirer `accompagnement` de `labo`, ajouter une entrée à la fin de `suivi`. Base : la 1.287, où Animation a déjà quitté Suivi. Suivi garde donc sept sous-onglets ; en mesurer la largeur à 820 px.
- L'identifiant d'une page est `<onglet>-<id>` : `labo-accompagnement` change donc forcément. Il devient `suivi-depistage`. Le bloc HTML déménage dans la section Suivi d'`index.html`, contenu inchangé.
- `navigation.js` : la table des infobulles et l'initialisation (`initialiserPreferencesV2`) suivent.
- ⚠ Observation est la PREMIÈRE page de Labo, donc celle qui s'ouvre avec l'onglet. Après le déplacement, c'est la première de la liste restante. L'inscrire au rapport.
- Sur un service, Suivi masque « Interventions » (`_configurationVisible`). La page déplacée y reste visible, comme aujourd'hui dans Labo (supposition S4).

### D2. Ce qui mène à la page (lu)
| Où | Quoi |
|---|---|
| tableau-bord-apercu.js:3666 | `ouvrirOutilsObservation` : le chemin commun des liens « Régler les outils d'observation » et des invitations de A3. Le corriger là suffit pour eux |
| accueil.js:152 | lien « Guides pédagogiques » de l'accueil |
| parcours-lire-ta-classe.js:800 et 970 | l'étape 5 reconnaît la page par son identifiant ; tester le parcours en entier |
| mesure-usage.js:84 | adresse du compteur de pages |

Compteur : `/etendue/labo/observation` devient une adresse sous `/etendue/suivi/`. La série recommence à zéro sous le nouveau nom ; aucun des objectifs listés dans OBJECTIFS-PLAUSIBLE.md ne nomme l'ancienne adresse.

### D3. Les textes qui nomment la page
Trois formes coexistent : « Labo › Observation », « Labo → Observation », « Labo › Outils d'observation ». Toutes deviennent « Suivi › Dépistage », avec « › ». Remplacement mécanique, listé au rapport, dans :
- index.html, 14 lignes au moins, plus celles où « Labo » et le nom sont séparés par une balise ;
- accompagnement-contenu-terme.js (318, 319, 348, 368), guides-pedagogiques.js (127, 209), grilles.js:2012, interventions.js:970, preferences.js:653, profil-etudiant-helpers.js:620, profil-etudiant-sections-affichage.js (911, 1066), parcours-lire-ta-classe.js (50, 51 et les bulles), rapprochement-criteres-mesure.js:105 ;
- les textes du lot B de la 1.286 (branche `lot/1.286-b-ce-qui-reste-2026-12-22`) : l'avis d'une grille de dépistage introuvable et le titre de son bouton.

Ne pas toucher aux Nouvelles déjà publiées (`changelog-data.js`).

Phrases à réécrire, **à valider par Grégoire** :
- infobulles « nav-labo » (elle énumère « observation ») et « nav-suivi » (elle annonce un « laboratoire d'analyse ») ;
- Aide › Labo : le nombre de sous-onglets et la ligne « Observation ». Les cartes « Options configurables : RàI et SOLO » et « Configurer la grille de critères pour le dépistage » passent dans Aide › Suivi.

**Validés par Grégoire le 23 déc., 8 h 42, ne pas les changer** :
- infobulle de la page : « Les réglages du dépistage : la grille suivie, les seuils, SOLO et RàI. » ;
- lien « Régler les outils d'observation » : « Régler le dépistage ». Le parcours « Lire ta classe » cite ce lien : ses bulles suivent.

Titre masqué de la page : « Dépistage ».

Guides-pedagogiques.js:127 dit que l'unité d'affichage (périodes ou heures) se règle sur cette page : je n'en ai pas cherché le contrôle. Le vérifier avant de changer seulement le chemin.

### D4. Essais
- 23 fichiers sous `tests/` nomment la page ou son ancien chemin. Changer l'identifiant et le chemin, jamais l'assertion.
- Banc neuf : la page s'ouvre depuis Suivi ; elle a quitté Labo ; chaque lien de D2 y mène ; un réglage changé s'y enregistre ; aucune mention de l'ancien chemin ne reste dans `js/` et `index.html`, hors Nouvelles et commentaires.
- BACKLOG : inscrire la fiche, aucune n'existe.

## Suppositions, à contredire au besoin
- **S1.** Démo : RàI et SOLO allumés à la lecture (A4).
- **S3.** La pratique de notation : rien à changer, une nouvelle installation n'en a aucune (mesuré le 19 oct.).
- **S4.** Sur un service, la page déplacée reste visible dans Suivi (D1).

## À vérifier par chaque lot
Vitest complet, Chromium des écrans touchés à 1180 × 820 et 820 × 1180, clair et sombre. WebKit et iPad : à l'assemblage. Rapport dans `plans de travail/`, avec les mots à valider.
