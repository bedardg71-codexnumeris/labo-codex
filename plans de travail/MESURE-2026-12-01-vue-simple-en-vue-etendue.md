# L'écran de la vue simple en vue étendue : mesure (1er déc. 2026)

**En bref.**
- Le tableau de notation sert déjà les deux vues parce qu'il a été bâti pour se dessiner dans l'endroit qu'on lui donne. L'écran « Ta pratique » de la vue simple, lui, ne sait se dessiner que chez lui : posé tel quel dans la vue étendue, son premier bouton « Régler » ferait sortir de la vue étendue, et il ne se redessinerait pas quand on change de groupe.
- Il faut donc d'abord lui donner le même mécanisme que le tableau, sans rien changer à ce qu'on voit en vue simple. L'onglet vient ensuite.
- Dans un même groupe, les résultats inscrits au tableau et ceux d'une grille comptent ensemble dans la note ; le dépistage, lui, ne lit que les grilles. C'est voulu et annoncé.
- Le « Non reçu » à côté d'une note touche tout résultat inscrit **en points** (depuis la 1.262.0). La cause est trouvée, et la corriger ne demande d'écrire dans les données de personne.
- Presque rien ne se retire : l'onglet recoupe l'assistant et la fiche plus qu'il ne les remplace. Il apporte en revanche deux réglages que la vue étendue n'a pas (inscrire en points ou en niveaux ; le résultat qui compte après une reprise).
- **Je recommande trois lots, dans l'ordre** : réparer le « Non reçu » ; rendre l'écran de la pratique montable ailleurs ; puis l'onglet, qui demande ton autorisation pour deux fichiers protégés (le même geste que le 11 nov. pour le tableau).
- Ce qui t'attend : dire où va l'onglet et ce que l'écran dit quand il est déjà en vue étendue (neuf de ses phrases renvoient « en vue étendue »).

Base : `origin/main` = `a74ed9865` (1.262.0). Lecture seule, aucun banc lancé. Le dépôt de cette session est un clone superficiel : sur `main`, l'historique s'arrête à `a462f8e40` (25 nov.) ; les commits plus anciens cités ici se lisent avec `git log --all`, par les branches qui les portent.
Légende : **mesuré** = lu dans le code, ligne citée ; **supposé** = déduit du code, pas éprouvé ; **non mesuré** = pas vérifié.

---

## 1. Le précédent : le tableau de notation dans les deux vues

### 1.1 La chronologie

| Date | Commit | Ce qu'il fait |
|---|---|---|
| 9 nov., 19 h 33 | `afe94c08e` | Le tableau naît comme « seconde vue » d'Évaluation › Liste, derrière une bascule. Aucune entrée de navigation (le plan l'excluait : `PLAN-2026-11-09-tableau-de-notation.md`, « Où vit le tableau »). |
| 9 nov., 23 h 03 | `4df5ecd36` (lot « Vue simple ») | **Le réemploi** : `tableau-notation.js` reçoit `afficherDans`, `quitterPresentation` et `notesDuGroupe` (+92 lignes). `config.js` et `navigation.js` ne sont pas touchés. |
| 9-10 nov. | `924b550eb`, `3d2d4e62c`, `e3eba8c5e` | Suites des relectures : la sortie de la vue simple redessine le tableau de la Liste ; un geste ne s'annule que là où il a été fait. |
| **11 nov., 8 h 20** | **`e51dc5b85`** | **Le tableau devient une entrée de la sous-navigation d'Évaluation** : tu n'avais pas vu la bascule. Autorisation explicite pour `config.js` et `navigation.js` (7 h 39, « pour ce changement seulement »). Le message du commit : « Vue simple inchangée (afficherDans, son hôte) ». |
| 21-29 nov. | `ff951424e` … `493ec8530` | Cibles, familles, points, reprise à deux résultats, amendements 6 et 7 : tout ce qui est propre à la vue simple entre par la présentation, sans fourche du module. |

### 1.2 Le mécanisme (mesuré)

- **Un module, un état** : `js/tableau-notation.js` expose `window.TableauNotation` ; l'état de présentation est une variable de module, `_presentation` (`tableau-notation.js:79`). Un seul tableau est donc à l'écran à la fois.
- **Un point de montage paramétré** : `_hote()` rend l'hôte de la présentation, sinon `#tableau-notation-hote` (`:748`). C'est la **seule** requête au document entier du module ; tout le reste passe par `hote.querySelector`. Deux hôtes coexistent dans la page sans collision.
- **Deux entrées** : vue étendue, `afficher()` (`:1298-1306`), appelée par l'initialiseur de la sous-section (`navigation.js:314-317`) ; vue simple, `afficherDans(presentation)` (`:1263-1267`), appelée par `_rendreResultats` (`vue-simple.js:2201`). Sortie : `quitterPresentation()` (`:1271-1276`).
- **Le contexte se lit, il ne se devine pas** : `_estAffiche()` = une présentation existe, ou la sous-section `evaluations-tableau` est active (`:73-75`). La vue étendue est le défaut ; la vue simple apporte son hôte et sa présentation.
- **Ce n'est pas un écran identique** : 21 lectures de `_presentation` changent des mots, des gestes et des comportements (« + Production » seulement en vue simple ; reprise à deux résultats seulement en vue simple, `:166-172` ; une copie avec grille s'ouvre en vue étendue et ne fait rien en vue simple, `:1141-1143`). Le précédent est **un module paramétré par une présentation**, pas une copie conforme.

### 1.3 Ce qui a bien marché, ce qui a demandé des retouches

Bien marché (mesuré) : déplacer l'hôte de la vue étendue le 11 nov. n'a rien coûté à la vue simple (`e51dc5b85`) ; toutes les fonctions ajoutées ensuite sont entrées par la présentation (`b0d37d655`, `f20d8d97a`) ; sous un banc piloté, la vue par défaut reste l'étendue (`vue-simple-donnees.js:50-55`), ce qui a sauvé le banc du tableau (`924b550eb`).

Retouches (mesuré) :
1. **La place.** La bascule n'a pas été vue ; deux jours plus tard, une sous-section, donc les zones protégées (`e51dc5b85`).
2. **« Annuler » entre deux contextes** : il défaisait un geste d'une autre vue ou d'un autre groupe (`e3eba8c5e`), puis l'amendement 7 (`493ec8530`), vécu par toi sur l'iPad.
3. **Le retour à la vue étendue** : `quitterPresentation` réécrite deux fois (`924b550eb`, `e51dc5b85`).
4. **Le focus** posé sur le titre, perdu au rechargement de la Liste (`e51dc5b85`, `_focusActuel`, `:750-758`).
5. **Des régressions de la vue étendue apportées par le lot vue simple** (bandeau d'étape, assiduité d'un service, mode « cours »), corrigées dans `924b550eb`.
Rien dans `Retours des testeurs/SUIVI-BUGS.md` ni dans `BACKLOG.md` sur le tableau ou la vue simple (grep : 0) : le suivi s'est fait dans les rapports et les commits.

**La leçon pour l'onglet** : le réemploi a tenu parce que le tableau a été bâti pour **recevoir** son hôte. Les retouches sont toutes nées aux frontières entre les deux contextes (annuler, revenir, focus). Ce sont elles qu'il faut prévoir.

---

## 2. L'écran de la vue simple, tel qu'il est monté aujourd'hui

### 2.1 Montage (mesuré)

- Cinq **sections de premier niveau** (`index.html:4092-4096`), de `#section-simple-accueil` à `#section-simple-note`, chacune avec un `div#simple-<écran>-contenu.vs-page`, dans le même `main.contenu` que la vue étendue (`index.html:4071-4074`). Le commentaire de `index.html:4089-4090` : « Absentes de configurationsOnglets (config.js, non touché) ».
- Le conteneur est **fixe** : `_conteneur(ecran)` = `document.getElementById('simple-' + ecran + '-contenu')` (`vue-simple.js:565`). Les rendus (`RENDUS`, `:567`) ne prennent aucun hôte. L'API publique (`:2498-2509`) n'a **aucun équivalent d'`afficherDans`**.
- La navigation interne : `aller(ecran)` appelle `afficherSection('simple-' + ecran)` (`:582`).
- La vue : `_poser` pose `body.vue-simple` (`:414`), renomme le bouton Codex en « Sauvegarder » (`:416-418`). La préférence vit hors de `db`, dans `localStorage['laboCodex.vue']` (`vue-simple-donnees.js:18`).
- Le groupe actif : `db.getSync('groupeCoursActif')`, qui doit porter un `id` (`:464-468`). En mode « cours, tous groupes » (`id: null`), l'écran ne voit aucun groupe.
- Le trimestre : seul le trimestre actif est lu (`:454-462`).
- **L'écran visé par la demande** (supposé : « Ta pratique », puisque l'onglet va dans les pratiques) : `_rendrePratique` (`:1461-1471`), avec les familles (`:1256`), l'alternative (`:1276`), l'hybride (`:1320`), la création des cibles (`:1380`), la pratique choisie et ses blocs réglables (`:1491`, `:1504`, `:1454`), la question de mise à jour des résultats (`:1784-1792`).

### 2.2 Ce qu'il écrit, et à qui c'est (mesuré, `docs/DATA-OWNERSHIP.md`)

| Clé | Ligne de `vue-simple.js` | Propriétaire au registre | La vue simple y est-elle nommée ? |
|---|---|---|---|
| `<trim>_pratiquesConfigurables` | `:1733`, `:1946`, `:1970` | `pratiques.js` (DATA-OWNERSHIP:76) | Non |
| `<trim>_echellesTemplates` | `:1762`, `:1897`, `:1935` | `echelles.js` (:71) | Non |
| `<trim>_evaluationsSauvegardees` | `:1805`, `:1825` | `evaluation-sauvegarde.js` (:41) | Non (`tableau-notation.js` non plus) |
| `<trim>_productions` | `:979`, `:2289`, `:2348`, `:2396` | `productions.js` (:69) | Non |
| `<trim>_groupesCours`, `<trim>_groupeEtudiants`, `cours` | `:754`, `:953` ; `:760`, `:971` ; `:992` | `trimestres.js` (:104) ; `trimestre-v2.js` (:40) ; `cours.js` (:124) | Non |
| `<trim>_ensemblesCibles` | `:1720`, `:1920` | `pratiques/ensembles-cibles.js` (:53) | Oui |
| `groupeCoursActif`, `pratiqueId` | par `PratiqueManager.changerPratiqueActive` et `changerGroupeCoursActifV2` | chemins nommés (:104, :122) | Indirect |
| `localStorage['laboCodex.vue']`, `vueDuFichier` | `:395` ; lu `:436` | **absentes du registre** | |

Les quatre premières lignes sont celles de l'écran « Ta pratique ». Le réemploi n'ajoute aucun écrivain : ce sont les mêmes écritures, faites depuis un autre endroit. Le registre est en retard sur le code depuis le 9 nov. ; c'est une trouvaille (§ 8).

---

## 3. Ce qui casserait si l'écran était posé tel quel dans la vue étendue

Chaque point vient de la lecture du code ; les conséquences marquées « supposé » n'ont pas été jouées au navigateur.

- **A. Pas de place pour un second hôte** (mesuré, `:565`, `:567`, `:2498-2509`). L'écran ne peut se dessiner que dans sa section simple.
- **B. Sa navigation interne quitte la vue étendue** (mesuré). `aller()` appelle `afficherSection('simple-…')`, qui désactive `#section-conception` (`navigation.js:70-72`) et vide la sous-navigation (`navigation.js:444-449`, `sousSectionActive = null`). Or `regler(quoi)` fait `if (_ecran !== 'pratique') aller('pratique')` (`vue-simple.js:1575`), et `_ecran` vaut `'accueil'` au départ (`:373`) : **le premier « Régler » touché sortirait de l'onglet**. Même chose pour « Saisir mes résultats » (`:1522`), « Nouveau groupe » (`:1559`), « Coller ma liste » (`:624`).
- **C. Il ne se redessine pas** (mesuré). `_rafraichir()` = `if (estSimple()) RENDUS[_ecran]()` (`:587`) : en vue étendue, changer de groupe dans l'écran change le groupe actif sans redessiner.
- **D. Deux copies, et la cachée gagne** (mesuré pour les requêtes, supposé pour l'effet). `vue-simple.js` fait **43** requêtes au document entier (contre 1 pour le tableau), sur des identifiants fixes (`vs-regle-nombre`, `:1595` ; `#vs-bloc-<réglage>`, `:1581` ; `vs-cibles-lignes`, `:1912`…) et des groupes radio nommés pour tout le document (`vs-regle`, `vs-inscription`, `:1594-1602`). Rien ne vide une section simple qu'on quitte (`:361-363`, `:603`), et les sections simples précèdent Conception dans `index.html`. Après un passage en vue simple dans la même session de page, `getElementById` rendrait la **copie cachée et périmée** : un réglage enregistré depuis l'onglet lirait les anciennes valeurs (supposé). Aucune collision avec les identifiants de la vue étendue elle-même (grep : aucun `vs-*` ailleurs).
- **E. Un seul état de module** (`_ecran`, `_reglage`, `_brouillon`…, `:373-383`, `:1041-1042`), remis à zéro par `aller` seulement. Un réglage ouvert d'un côté resterait ouvert de l'autre (supposé).
- **F. Le groupe.** En vue étendue, le sélecteur de l'en-tête est visible ; l'écran ajoute le sien dès deux groupes (`:590-605`) : deux sélecteurs. Un changement fait depuis l'en-tête passe par une liste codée en dur où la vue simple n'est pas (`trimestre-v2-orchestre.js:362-439`) : l'écran resterait sur l'ancien groupe (supposé).
- **G. « Annuler ».** `noterGesteLot` marque d'office le geste comme fait en vue simple (`tableau-notation.js:1002-1005`) : une « Mise à jour des résultats » lancée depuis l'onglet ne s'annulerait pas au tableau de la vue étendue (supposé, par `_auMemeLieu`, `:944-952`).
- **H. Des phrases fausses dans ce lieu** (mesuré). Neuf textes de l'écran disent qu'une chose « se règle en vue étendue » : `groupeMotAutres` (`:107`), `ciblesEtendue` (`:190`), `ciblesPoidsRegles` (`:198`), `niveauxCiblesAide` (`:199`), `noteCiblesSeuil` (`:202`), `noteCiblesFinales` (`:203`), `regleAutre` (`:250`), `pratiqueAutre` (`:306`), `tableau.autreFamille` (`:313`). Ils ont été validés par toi.
- **I. Une règle que le calcul ne lit pas** (mesuré par lecture). `_reglable('regle')` ignore `categories.actif` (`vue-simple.js:1476`) : sur une pratique à deux blocs, l'écran offrirait de régler une règle que le moteur ignore (`pratique-registre.js:1189-1203`). Rare en vue simple, courant en vue étendue.
- **J. Si l'écran Classe était réemployé**, `creerClasse` écrirait la préférence « vue simple » (`:837`) : l'appareil démarrerait en vue simple la fois suivante. Raison de ne réemployer que « Ta pratique ».

**Ce qui tient tel quel** (mesuré) : les styles dépendent de la classe `.vs-page`, pas de `body.vue-simple` (`css/vue-simple.css:77-840`) ; les gestes passent par le répartiteur commun `data-action` (`main.js:1336-1382`) ; les écritures passent par des chemins partagés.

---

## 4. La coexistence dans un même groupe-cours

### 4.1 Trois formes de résultat (mesuré)

| Forme | Où | Marque |
|---|---|---|
| Évaluation avec grille | `evaluationsSauvegardees` | `criteres` non vide |
| Résultat inscrit au tableau | la même clé | `sansGrille: true`, `criteres: []`, et `statutRemise: 'evalue'` écrit d'office (`tableau-notation-donnees.js:216-220`). En niveaux : `niveauFinal` = le code. En spécifications : `acceptable`. **En points : `niveauFinal: ''`** (`:172`). |
| Inscription sur une cible (« Par standards ») | `inscriptionsCibles`, une autre clé | une ligne par cible et par élève |

Une case porte l'une **ou** l'autre : le tableau refuse une copie avec grille (`tableau-notation-donnees.js:235`) ; le formulaire, le déverrouillage et le jeton de reprise refusent le sans grille (`evaluation.js:633`, `:1131`, `:2333` ; `evaluation-jetons.js:599`). Un groupe peut donc mêler les deux d'une production à l'autre, ou d'un élève à l'autre.

### 4.2 Ce que le calcul en fait (mesuré)

- **Par niveaux (STD et hybride), spécifications, cumulative en points** : les deux formes sont **mêlées dans la même note**. En STD, une valeur de niveau (M = 75) et un pourcentage calculé d'une grille sont triés ensemble pour « les N meilleures » (`profil-etudiant-actions.js:209-222`, `pratique-pan-standards.js:170-185`). En spécifications, le seuil d'acceptabilité ne s'applique qu'aux copies avec grille (`pratique-pan-specifications.js:806-825`).
- **« Par standards »** : la note ne lit jamais les grilles (`note-cibles.js:7-10`).
- **Le dépistage** (IPB, défi, critères récents, courbes par critère) écarte le sans grille (`profil-etudiant-calculs.js:1010`, `:1052`, `:1585` ; `graphiques-progression.js:2055-2061`) alors que la note le compte. C'est voulu et dit à l'écran (`tableau-notation.js:25`).

### 4.3 Ce qui se contredit à l'écran

**C1. « NON REÇU » à côté d'une note : la cause exacte** (mesuré).
1. Un résultat en points porte `niveauFinal: ''` et pas de champ `acceptable` (`tableau-notation-donnees.js:172`).
2. `copiePorteUneEvaluation` (`pratique-registre.js:1721-1726`) n'admet une copie sans grille que si elle porte `acceptable` ou un `niveauFinal` non vide : elle rend `false`.
3. La Liste en tire `evaluationVide` (`liste-evaluations.js:48-50`, `:1128`) et tombe sur `'non-recu'` (`:130`), tout en affichant la note (`:1644`).

Origine : le prédicat date du 9 nov., quand tout résultat sans grille portait un niveau ou un « acceptable ». Le lot des points (`b0d37d655`, 29 nov.) a créé une troisième sorte sans toucher le prédicat ; le test B4 (`tests/unit/tableau-notation-1.test.js:165-174`) ne couvre pas les points. Mêmes effets ailleurs, par les mêmes lecteurs : le compteur et les filtres de la Liste (`:632`, `:1391-1400`, `:976`), la pastille d'une copie importée (`travaux-ui.js:3110`), le rythme (`rythme.js:295`). Rien dans SUIVI-BUGS, BACKLOG ni RELAIS.
**Source ou stock** : le statut se calcule à l'affichage et rien n'est enregistré : corriger le prédicat répare aussi les résultats déjà inscrits, sans écrire dans les données (supposé : aucun champ stocké n'en dépend, d'après les quatre lecteurs ci-dessus).

**C2. Une reprise de la vue simple se range sous « Jeton de reprise »** (mesuré) : filtre de la Liste (`liste-evaluations.js:1410-1411`), marque au profil (`profil-etudiant-sections-affichage.js:114`), alors qu'aucun jeton n'est dépensé (`evaluation-jetons.js:285-289`).

**C3. La reprise d'un résultat du tableau n'existe qu'en vue simple** (mesuré, `tableau-notation.js:168-171`). Si l'onglet montre le bloc « La reprise » en vue étendue, il promet une reprise que le tableau de la vue étendue n'offre pas.

**C4. Aucune cumulative n'arrive au tableau par la vue étendue** (mesuré) : le tableau exige `inscription: 'points'` (`tableau-notation.js:152`), et rien hors de la vue simple ne le pose (`pratiques-gestion.js` : 0 lecture ; `wizard-pratique-v2.js` : un commentaire, `:3177`). Le message dit pourtant « cumulatives ou hybrides » (`:42`). **C'est précisément ce que l'onglet comblerait.**

**C5. « Consulter » depuis le profil n'ouvre pas le tableau** (mesuré, `profil-etudiant-actions.js:36-116`), contrairement à la Liste (`liste-evaluations.js:2382-2385`).

**C6. Le tableau ne sait pas dire « non remis »** (mesuré) : un 0 inscrit compte comme une remise pour l'indice C (`pratique-registre.js:1660-1669`) ; une case vide n'a pas de copie. Le formulaire, lui, distingue « Non reçu » d'un 0. Question de pédagogie (§ 7).

Non mesuré : le tableau de bord, la carte RàI et le PDF de synthèse d'un groupe mixte, à l'écran.

---

## 5. Ce que l'onglet rendrait redondant

### 5.1 Le constat (mesuré)

L'écran « Ta pratique » couvre trois familles qui mènent à quatre pratiques (cumulative en points, hybride en points, `SPE-simple`, « Par standards »), choisies **et assignées** au groupe actif d'un geste (`vue-simple.js:1909`, `:1947`, `:1966`, `:1972`). Il règle la règle, la reprise, l'inscription, les niveaux (sur une **copie** de l'échelle, propre à la pratique, `:1746-1775`), les types et paliers de spécifications, les cibles (étiquettes et critères). Il ne fait pas : la dénotation, la cumulative sans points, les deux blocs, le double verrou, l'affichage de la note et « Notes finales », le seuil d'acceptabilité, les énoncés et poids des cibles, le détail des jetons, le nom et la licence, dupliquer, supprimer, la bibliothèque.

| Ce qui existe en vue étendue | Sort | Motif (preuve) |
|---|---|---|
| Assistant, étape « Spécifications » (`wizard-pratique-v2.js:755-869`) | **Se retire** (seule candidate nette) | Il ne pose ni types ni forfaits et renvoie à la fiche (`:2316-2320`) ; l'onglet les règle (`vue-simple.js:1216-1254`). Le seuil reste dans la fiche. |
| Assistant, voie rapide et « Partir d'un modèle » | Se recoupe | Mêmes familles, mais l'assistant offre en plus la dénotation, la cumulative avec grilles, les gabarits et les pratiques de la bibliothèque ; il crée **sans** assigner (`:3248-3300`). |
| Assistant, « Décrire ma pratique », double verrou, licence | Reste | Aucun équivalent dans l'écran. |
| Fiche, règle, reprise, niveaux, types et paliers, « Appliquer au cours actif » | Se recoupe | Le même réglage, à deux endroits. Différence de modèle : la fiche choisit une échelle **partagée** du trimestre ; l'écran édite une **copie** propre à la pratique. |
| Fiche, deux blocs, notes finales, double seuil, jetons détaillés, partage | Reste | Rien dans l'écran. |
| Bibliothèque, tous ses gestes | Reste | L'écran en dépend (`MODELES_PRATIQUES_PREDEFINIS`, `vue-simple.js:997-999`). |
| **L'inscription (points ou niveaux) ; « Quel résultat compte après une reprise ? »** | **Ce que l'onglet ajoute** | La fiche ne lit pas `inscription` (0 occurrence). |

### 5.2 Ce qui empêche de retirer davantage (mesuré)

- L'assistant est piloté pas à pas par le parcours « Évaluer » (`parcours-evaluer.js:388-440`, `:508-540`, `:808-825`), lu par Labo › Exploration (`comparateur-pratiques.js:805-813`), appelé par l'accueil (`accueil.js:365-370`), et porté par 44 fichiers de bancs. La fiche : 31 ; la bibliothèque : 17.
- L'écran n'appelle ni l'assistant ni la fiche : le retrait de l'un n'emporte pas l'autre.

### 5.3 Ce que j'en conclus sur « rien ne s'empile »

**Dans le code, rien ne s'empile** : c'est le même module, réemployé, comme le tableau. **À l'écran, un second chemin s'ajoute** vers les mêmes réglages : la vue étendue aurait deux façons de régler la règle ou les niveaux d'une même pratique. Ce recoupement existe déjà aujourd'hui entre la vue simple et la vue étendue ; l'onglet le rend visible dans une même vue. Le seul retrait net est l'étape « Spécifications » de l'assistant. Retirer de la fiche ce que l'onglet fait toucherait les enseignant·es qui règlent des pratiques à deux blocs ou à échelle partagée : c'est à toi d'en décider (§ 7).

---

## 6. Les zones protégées, et la largeur de l'écran

### 6.1 Les lignes exactes de `js/config.js` et de `js/navigation.js` (mesuré)

**Il n'existe pas de sous-navigation propre aux pratiques** : « Pratiques » est une entrée de celle de Conception (`config.js:66`), et sa page (`index.html:5475-5503`) n'a pas d'onglets à elle. Je mesure ici l'hypothèse la plus proche du précédent : **une entrée de la sous-navigation de Conception, juste après « Pratiques »**.

| Fichier | Lignes | Changement |
|---|---|---|
| `js/config.js` | **66** | `{ id: 'pratiques-notation', label: 'Pratiques' }` est le dernier élément du tableau `'conception'` (`:43-67`) : il prend une virgule. |
| `js/config.js` | **après 66** | Une ligne de commentaire (l'autorisation, avec date et heure) et une entrée `{ id: '<id>', label: '<libellé>' }`. Soit +2 ou 3 lignes, comme `e51dc5b85` (+3). |
| `js/navigation.js` | **après 162** (`TOOLTIPS_SOUS_NAV`, `:149-195`) | `'conception-<id>': 'nav-conception-<id>'`. Facultatif : sans clé, le bouton n'a pas de bulle (`_poserBoutonsSousNav`, `:417`). |
| `js/navigation.js` | **après 245** (`INITIALISATEURS_SOUS_SECTION`, l'entrée des pratiques est `:239-245`) | `'conception-<id>': function () { … }`, qui appelle le montage de l'écran (sur le modèle de `:314-317`). |
| `js/navigation.js` | `_configurationVisible`, `:395-405` | **Seulement si** l'onglet doit disparaître dans un contexte (par exemple sur un service, où il n'y a pas de pratique : `rencontres.js:408` crée le groupe d’un service avec `pratiqueId: null`). Précédent : « Interventions » masqué sur un service (`:401-403`). |

Rien d'autre dans les zones protégées : `afficherSousSection` lit `configurationsOnglets` en entier pour son registre (`navigation.js:521-527`), donc l'identifiant y entre seul.

Hors zones protégées, le même lot touche : `index.html` (la sous-section et son hôte), `js/accompagnement-contenu-hover.js` (le texte de la bulle, près de `:714-715`), et deux bancs figés : `tests/unit/vue-simple.test.js:97-127` (le bloc B fige `configurationsOnglets` mot pour mot **et** les empreintes SHA-256 de `config.js` et `navigation.js`), `tests/unit/sentinelle-en-tete-epure-2026-11-07.test.js` (les libellés).

⚠ **Deux branches touchent les mêmes fichiers** (mesuré) : `claude/vigilant-wright-cjtgnz` retire 4 lignes de `navigation.js` (`:678-681`, le guidage de la démo), ce qui changera l'empreinte que fige le bloc B ; `claude/friendly-davinci-l7f3nn` ajoute à `vue-simple.js` un bloc réglable « Quels résultats comptent dans la note ? » avec un groupe radio de plus (`vs-niveau-retenu`), lu au document entier. Les lots ci-dessous partent après leur fusion.

### 6.2 Mac et iPad (mesuré dans les styles ; rendu non mesuré)

Largeur utile de la vue étendue : `.conteneur` à 95 % (`styles.css:1031-1035`), 100 % sous 1 024 px (`:7607-7611`) ; `.contenu` 30 px de marge, 20 px sous 1 024 px (`:1971-1973`, `:7612-7613`) ; `.section.active` 20 px (`:1992-1996`). L'écran garde son gabarit : `.vs-page`, 1 100 px au plus, centré (`css/vue-simple.css:77-84`). La vue simple et la vue étendue partagent le même `main.contenu` (`index.html:4071-4074`) : **la largeur est la même dans les deux vues**.

- **Mac** (supposé : fenêtre d'au moins 1 280 px). Largeur utile ≈ 0,95 × largeur − 100 px, soit plus de 1 100 px : l'écran a sa largeur de vue simple, centré. Ce qui change, c'est le haut : la vue étendue garde la sous-navigation (48 px, `styles.css:1337`) et la bande du groupe actif (56 px, `:1413`), que la vue simple masque (`css/vue-simple.css:13-14`). Elles défilent avec la page (`styles.css:1041`). La sous-navigation de Conception passe **déjà** sur deux lignes à 1 280 × 720 (RELAIS.md:1719-1722, comportement que tu as accepté) : une huitième entrée l'allonge. Non mesuré à l'écran.
- **iPad Air, à l'horizontale (1 180 px)** : largeur utile ≈ 0,95 × 1 180 − 100 ≈ 1 020 px. Les points de rupture de l'écran sont pris sur la **fenêtre**, pas sur le conteneur (`css/vue-simple.css:343`, `:370`) : à 1 180 px, l'écran se range comme en vue simple, sur 80 px de moins que son maximum.
- **iPad Air, à la verticale (820 px)** : largeur utile = 820 − 80 = 740 px. Sous 1 000 px de fenêtre, les trois familles passent l'une sous l'autre et les étapes sur deux colonnes (`:343-368`) : même rangement qu'en vue simple. Les 104 px des deux bandes pèsent plus ici, la hauteur étant la plus courte.
- Le tableau de notation a déjà été jugé à 820 et 1 180 px dans les deux vues (`captures-2026-11-11-tableau-sous-navigation/`) ; le débordement à 820 px reste un banc rouge sous WebKit Linux (`plans de travail/FILE-DES-CORRECTIFS.md:53`).

---

## 7. Découpage proposé

### Lot 1 : le « Non reçu » des résultats en points
- **À l'écran** : un résultat inscrit en points dit « Évalué » dans la Liste, compte dans « N évalué(s) » et dans le filtre « Évalué », et la pastille de sa copie suit. Pour les résultats déjà inscrits aussi, sans rien réécrire.
- **Fichiers** : `js/pratiques/pratique-registre.js` (`copiePorteUneEvaluation`, `:1721-1726` : admettre une copie sans grille qui porte `pointsInscrits` ou un `noteFinale` numérique) ; un test qui prolonge B4 (`tests/unit/tableau-notation-1.test.js`).
- **Sans toi** : oui. Correction d'affichage, aucune donnée écrite. Issue 1 (« corriger maintenant ») : des enseignant·es l'ont entre les mains depuis la 1.262.0.
- **Risque** : faible. Quatre lecteurs (Liste, `travaux-ui.js`, `rythme.js`, corbeille), tous dans le sens voulu.

### Lot 2 : l'écran « Ta pratique » devient montable ailleurs, sans rien changer en vue simple
- **À l'écran** : rien de neuf, c'est voulu ; la vue simple se comporte comme avant. C'est la condition du lot 3, comme `4df5ecd36` l'a été pour le tableau.
- **Fichiers** : `js/vue-simple.js` seulement.
  - un hôte en paramètre (`_conteneur`, `:565`) et une entrée publique sur le modèle d'`afficherDans` ;
  - les requêtes de l'écran rapportées à l'hôte, comme le tableau (les 43 requêtes au document, § 3 D ; les groupes radio aussi) ;
  - `_rafraichir` qui suit le lieu du montage (`:587`) ;
  - une table de renvois pour les liens qui sortent de l'écran : en vue étendue, « Saisir mes résultats » mène à Évaluation › Tableau de notation, « Coller ma liste » à Cadre › Trimestre (supposé, à confirmer en relecture) ;
  - `regler` qui ne passe plus par `aller` quand l'écran est monté ailleurs (`:1575`) ;
  - le lieu du geste passé à `noterGesteLot` plutôt qu'écrit d'office (`tableau-notation.js:1002-1005`) ;
  - le garde des deux blocs sur `_reglable('regle')` (§ 3 I : la règle offerte que le calcul ignore ; c'est le lot qui la rend courante, donc il la règle).
- **Sans toi** : oui. Aucun mot ne change.
- **Risque** : moyen. `vue-simple.js` fait 2 514 lignes et porte des bancs figés ; il faut partir après la fusion de `claude/friendly-davinci-l7f3nn`, qui y ajoute un bloc et un groupe radio.

### Lot 3 : l'onglet
- **À l'écran** : en vue étendue, Conception › [nouvel onglet] montre la pratique du groupe actif. Sans pratique, on choisit une des trois familles et elle s'applique au groupe ; avec une pratique, on règle ce que l'écran sait régler. « Saisir mes résultats » ouvre le tableau de notation. Un·e enseignant·e qui n'évalue pas dans l'application peut ainsi poser une cumulative en points, une hybride ou des spécifications sans grille, ce qu'elle ne peut pas faire aujourd'hui en vue étendue (C4).
- **Fichiers** : `js/config.js` et `js/navigation.js` (§ 6.1, sur ton autorisation) ; `index.html` ; `js/accompagnement-contenu-hover.js` ; les neuf phrases de `vue-simple.js` (§ 3 H) ; les deux bancs figés.
- **Retrait dans le même lot** : l'étape « Spécifications » de l'assistant (§ 5.1), après relecture du parcours « Évaluer » qui pilote l'assistant.
- **Sans toi** : non. Les zones protégées, le nom de l'onglet, la bulle et les neuf phrases relèvent de toi.
- **Risque** : moyen. Les retouches du précédent sont toutes nées aux frontières des deux contextes ; prévoir les mêmes bancs (« Annuler », retour, focus) dans l'onglet. Le bloc « La reprise » doit suivre ta réponse sur C3 (§ 8, question 6).

---

## 8. Questions pour Grégoire

1. **Où va l'onglet ?** Recommandation : une entrée de la sous-navigation de Conception, juste après « Pratiques ». Motif : le même geste que le tableau le 11 nov., et une bascule interne à la page risque de ne pas être vue, comme la première fois.
2. **Quel écran ?** Recommandation : « Ta pratique » seulement. Motif : la note finale existe déjà en vue étendue ; l'écran Classe écrirait ta préférence de vue (§ 3 J).
3. **Autorises-tu `js/config.js` (ligne 66 et deux ou trois lignes après) et `js/navigation.js` (deux entrées, après 162 et après 245), pour ce changement seulement ?** Recommandation : oui, au lot 3 seulement.
4. **Quel nom pour l'onglet, et quelle bulle ?** Recommandation : un nom court qui dise « appliquer », pour qu'on ne le confonde pas avec « Pratiques ». Les mots sont à toi.
5. **Les neuf phrases qui disent « se règle en vue étendue » : une seconde version pour l'onglet, ou une seule version vraie dans les deux lieux ?** Recommandation : une seule version (« … se règle dans la fiche de la pratique »). Motif : rien à tenir en double.
6. **En vue étendue, le tableau doit-il offrir « Inscrire une reprise » comme en vue simple, et une telle reprise coûte-t-elle un jeton ?** Recommandation : l'offrir, sans jeton, et la sortir du filtre « Jeton de reprise ». Motif : sinon l'onglet promet une reprise que le tableau refuse (C3), et la Liste nomme un jeton qui n'a pas été dépensé (C2).
7. **Un 0 inscrit au tableau compte-t-il comme une remise ?** Recommandation : à trancher avant que l'onglet n'amène plus d'enseignant·es au tableau. Motif : aujourd'hui, un 0 tient lieu de remise pour l'indice C, et une case vide de non-remise (C6).
8. **Acceptes-tu que la vue étendue ait deux chemins vers les mêmes réglages (l'onglet et la fiche), chacun avec ce que l'autre n'a pas ?** Recommandation : oui pour ce chantier, avec le seul retrait net de l'étape « Spécifications » de l'assistant. Motif : retirer de la fiche ce que l'onglet fait priverait les pratiques à deux blocs et à échelle partagée.

---

## 9. Ce que j'ai supposé

- « L'écran de la vue simple » est l'écran « Ta pratique » (`_rendrePratique`), et « nouvel onglet de la sous-navigation des pratiques » veut dire une entrée de la sous-navigation de Conception. Les deux sont à confirmer (questions 1 et 2).
- Les conséquences D, E, F et G du § 3 sont déduites du code et des règles du DOM ; aucune n'a été jouée au navigateur.
- La correction du lot 1 répare aussi le stock, parce que le statut se calcule à l'affichage ; je n'ai pas cherché d'autre lecteur que les quatre nommés.
- Dans le lot 2, les destinations des liens qui sortent de l'écran (tableau de notation, Cadre › Trimestre) sont mon choix technique.
- Mac : une fenêtre d'au moins 1 280 px. Les largeurs de l'iPad sont calculées depuis les styles, pas mesurées à l'écran.
- Les branches `claude/vigilant-wright-cjtgnz` et `claude/friendly-davinci-l7f3nn` fusionnent avant les lots 2 et 3. La branche `correctif/exports-2026-12-01` n'existe pas sur origin ce soir : je ne l'ai pas lue.

### Trouvailles en chemin (règle des trois issues)

| Trouvaille | Issue |
|---|---|
| C1, « Non reçu » des résultats en points | 1, corriger maintenant : c'est le lot 1 |
| C2 à C5 ; § 3 I (la règle des deux blocs) | 2, inscrire et continuer ; § 3 I entre au lot 2 |
| Le registre `docs/DATA-OWNERSHIP.md` ne nomme ni la vue simple ni le tableau comme écrivains de sept clés, ni `laboCodex.vue` ni `vueDuFichier` | 2, inscrire et continuer |
| Supposé : une pratique en points rééditée dans l'assistant garde son type même si sa règle change (`wizard-pratique-v2.js:3496-3525`, `vue-simple-donnees.js:367-370`) | 2, à éprouver avant d'inscrire |
| `vue-simple-donnees.js:474` dit `STD-n-meilleurs` quand le code installe `SOM-litterature` (`vue-simple.js:1288-1290`) | 3, commenter et oublier |
