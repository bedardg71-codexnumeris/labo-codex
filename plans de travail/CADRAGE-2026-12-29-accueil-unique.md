# Cadrage : un seul accueil, avec « Tes démarches »

29 décembre 2026, complété à 16 h 45 (§ 8). Base lue : `main` b3074b9 (1.311.0). Maquette : https://claude.ai/artifact/WsYcgKG7vmVypnsqqfhJrG

**Rien n'est codé. Aucune version ni mise en ligne n'est choisie.**

Dans ce texte : **[décidé]** = accepté par Grégoire le 29 décembre ; **[mesuré]** = essayé dans Luciole 1.311.0 sous Chromium, avec une classe fictive ; **[lu]** = lu dans le code, pas joué ; **[proposé]** = choix de Claude, à valider.

## 1. Ce que l'on veut

Luciole s'ouvre sur un seul accueil, qui commence léger et que l'enseignant·e compose. La vue simple et la vue complète cessent d'être deux endroits entre lesquels on bascule.

- **[décidé]** Une section « Tes démarches (étape par étape) », au-dessus de « Tes outils ». Une démarche est une suite d'étapes reliées ; un outil est indépendant.
- **[décidé]** Première démarche : « Construire une note ». Quatre étapes : Listes, Ta pratique de notation, Tes résultats, Ta note finale. D'autres démarches viendront ; chacun·e affiche celles qu'il ou elle veut.
- **[décidé]** Les étapes ouvrent les écrans allégés. On passe à l'écran complet, et on en revient, un écran à la fois.
- **[décidé]** La démarche se replie en une rangée quand la liste et la pratique sont réglées et que les dates du trimestre sont posées. L'agenda prend alors le haut.
- **[décidé]** Utilisateurs actuels : voir le § 4.

## 2. Ce que le code permet déjà

- **[mesuré]** Les écrans allégés s'affichent et fonctionnent sous la barre complète, sans la vue simple : liste collée, pratique « Par standards » créée, tableau des résultats affiché, aucune erreur. C'était la principale inconnue.
- **[mesuré]** Le mode anonymisé masque bien le nom dans l'écran allégé des résultats. Les écrans Listes et Note finale restent à vérifier.
- **[lu]** Les écrans allégés et complets écrivent dans les mêmes données. Passer de l'un à l'autre ne convertit rien.
- **[lu]** La chaîne d'étapes, la banque de cartes, le glissement et « Annuler » existent déjà.

## 3. Ce qui manque ou coince

1. **Les dates du trimestre. [mesuré]** Créer sa liste dans l'écran allégé fait naître un trimestre **sans dates**, et aucune des quatre étapes ne les demande. Avec la règle du repli, une nouvelle personne ne verrait donc jamais l'agenda ni la rangée repliée. La maquette ne le montrait pas. **[proposé]** Quand la liste et la pratique sont réglées, une ligne sous les étapes : « Pose les dates de ton trimestre pour voir ton agenda ici. », avec un bouton vers le Cadre. Ce n'est pas une cinquième étape : la note se calcule sans dates.
2. **Le retour forcé en vue simple. [mesuré]** Créer une liste dans l'écran allégé enregistre « vue simple » comme choix de l'appareil : au prochain démarrage, la personne y retournerait. À retirer.
3. **Le rafraîchissement. [lu]** Les écrans allégés ne se redessinent après un geste que si la vue simple est active. À lier à l'écran affiché plutôt qu'à la vue.
4. **La barre du haut. [mesuré]** Aucun onglet n'est marqué quand un écran allégé est ouvert. **[proposé]** « Accueil » reste marqué, puisque la démarche en part.
5. **Les textes. [lu]** Une quinzaine de phrases disent « vue étendue » ou « vue simple » dans les écrans allégés seulement. Elles nomment souvent un réglage sans équivalent allégé : elles deviennent le lien vers l'écran complet.
6. **« Ta note finale » n'a pas d'écran complet à elle. [lu]** Son passage mène au Tableau de notation, où sont les notes et l'exportation.
7. **Les essais. [lu]** 69 fichiers d'essais (34 unitaires, 35 au navigateur) nomment la vue simple. C'est probablement la plus grosse part du travail (inférence).

## 4. Qui voit quoi à la mise à jour

| Situation | Accueil |
|---|---|
| Première ouverture, rien dans Luciole | La démarche ouverte et deux outils, sans agenda |
| Vue complète aujourd'hui | Rien ne bouge. La démarche attend dans la banque |
| Vue simple aujourd'hui | La démarche, au même avancement ; onglets complets en haut |
| Démo | **[proposé]** Comme aujourd'hui ; la démarche est dans la banque |
| Services adaptés, centre d'aide | **[proposé]** Hors de ce chantier ; seul leur retour vers l'accueil est ajusté |

Point délicat **[lu]** : qui utilise la vue complète sans avoir touché à « Tes outils » n'a aucun choix enregistré ; Luciole lui montre les huit cartes de départ. Ces huit cartes ne doivent donc pas changer pour tout le monde. Les deux outils de la première ouverture s'enregistrent comme un vrai choix, à la première ouverture ou au passage depuis la vue simple.

## 5. Comment le construire

- **Un registre de démarches.** Chaque démarche déclare son identifiant, son titre, sa phrase, ses étapes et, pour chaque étape : l'écran allégé, l'écran complet, la façon de savoir si elle est faite. Ajouter une démarche plus tard = ajouter une fiche, sans toucher à l'accueil.
- **Une nouvelle donnée, `demarchesAccueil`**, voisine de `outilsAccueil` : les démarches affichées et leur ordre. Elle voyage avec le codex, vaut pour tous les trimestres et n'a qu'un seul module qui l'écrit.
- **Deux sortes de démarches** (ajout du 29 déc., 16 h 40, d'après les idées de Grégoire ; **[proposé]**). « Construire une note » accompagne un groupe tout le trimestre. « Construire une grille » se refait pour chaque grille : elle doit pouvoir recommencer et retenir quelle grille est en chantier. Le registre prévoit les deux dès le lot B ; la première sorte arrive au lot B, la seconde au lot F (§ 8).
- **L'avancement de « Construire une note » ne s'enregistre pas.** Il se calcule à partir des données du groupe actif, comme aujourd'hui. Il change donc quand on change de groupe. « Ta note finale » n'est jamais cochée : rien dans les données ne dit qu'elle est faite.
- **Le repli est automatique**, mais « Voir les étapes » et « Replier » restent offerts. **[proposé]** Ce geste vaut pour la visite en cours et ne s'enregistre pas.
- **Les modules de la vue simple restent.** Leurs écrans servent, et deux modules de la pratique lisent leurs mots. Seuls partent l'accueil simple, sa barre et la bascule du menu.
- **Le menu « Sauvegarder »** de la vue simple disparaît ; tout le monde a le menu « Codex ». **[proposé]** Sa phrase d'explication s'y ajoute.

## 6. Les lots

| Lot | Contenu | Effet visible |
|---|---|---|
| **A** | Les écrans allégés sous la barre complète ; passage allégé/complet et retour ; points 2 à 6 du § 3 | Aucun à lui seul |
| **B** | Section « Tes démarches », registre, banque, repli, ligne des dates | La démarche peut être ajoutée en vue complète |
| **C** | Première ouverture, passage des utilisateurs de la vue simple, retrait de la bascule | Un seul accueil pour tous |
| **D** | Aide, Nouvelles, textes, compteur de pages, rapports de bogue | Les mots suivent |
| **E** | Parcours assisté allégé suivant les quatre étapes de « Construire une note » ; dans la démarche, un bouton « Me guider » lance le parcours de l'étape en cours | Écrit en dernier du premier accueil |
| **F** | Démarche « Construire une grille » (§ 8) | Une deuxième démarche dans la banque |
| **G** | Échelle, cartouche, comparaison, sur le même modèle (§ 8) | La banque se garnit |

**[proposé] Deux mises en ligne pour l'accueil.** D'abord A et B (avec leur part de D) : la vue simple existe encore et personne ne change d'accueil sans l'avoir demandé ; tu ajoutes la démarche au tien et tu l'essaies pour vrai. Ensuite C, le reste de D et E. Les lots F et G suivent, une fois l'accueil unique en place : ils n'en retardent aucun. Coût : une vérification Safari de plus. Gain : le changement qui touche tout le monde arrive après un usage réel.

## 7. Risques à éprouver

- **Ouvrir un codex d'avant** (Mac vers iPad, vue simple ou complète, avec ou sans choix d'outils) : le bon accueil doit paraître. C'est l'essai le plus important du lot C.
- **Un appareil resté à l'ancienne version** qui ouvre un codex récent : il doit l'ouvrir sans perdre le choix des démarches.
- **Le tableau des résultats** est le même composant dans les deux écrans : le quitter proprement à chaque passage.
- **Les essais au navigateur** démarrent d'office en vue complète. Il faut des essais neufs qui partent d'une vraie première ouverture.
- **Largeur** : la chaîne et la rangée repliée à 390, 820 et 1180 px. La maquette n'a été vue que sous Chromium ; Safari et l'iPad restent à faire.
- **Fichiers protégés** (`navigation.js`, `config.js`) : à toucher le moins possible.

## 8. Les démarches suivantes

Idées de Grégoire, 29 décembre, 16 h 40 ; ajoutées au cadrage à sa demande à 16 h 43. La forme ci-dessous est **[proposé]**.

### 8.1 Le modèle : « Construire une grille »

| Étape | Ce que la personne fait | Ce qui existe [lu] |
|---|---|---|
| **1. Préparer** | Choisit un départ : avec une IA, en apportant une grille, ou à partir de zéro | Le skill de grille ; Conception › Apporter mon matériel ; « Composer ma grille » |
| **2. Mettre dans Luciole** | Avec une IA : importe le fichier reçu. Autres départs : la grille est créée sur place, l'étape se coche seule | Importation par la bibliothèque, puis « Utiliser dans ce trimestre » |
| **3. Vérifier** | Relit les critères, la pondération et l'échelle de chacun | La fiche de la grille et sa chaîne d'étapes |
| **4. Utiliser** | Associe la grille à une production | Conception › Productions |

- Les trois départs sont côte à côte, sans ordre de préférence. L'IA reste hors de Luciole et n'est jamais obligatoire.
- **« Apporter une grille » veut dire coller un tableau** copié de Word ou de Pages, puis l'étiqueter. Une photo ou un PDF numérisé ne se lisent pas aujourd'hui ; les lire serait un autre chantier.
- **L'échelle d'abord.** Le fichier remis par l'IA ne contient pas l'échelle : elle doit déjà exister. L'étape 1 le dit et mène à l'échelle si le trimestre n'en a pas.
- **Où l'importation coince.** Le chemin actuel passe par quatre gestes dans la bibliothèque. La démarche ouvre directement l'importation, puis la grille reçue. L'importation n'a été essayée qu'avec des critères holistiques : à éprouver avec les autres types avant de coder.

### 8.2 Une démarche qui recommence

- Elle retient la grille en chantier (son identifiant seulement) dans une donnée du trimestre. Les coches se calculent sur cette grille ; « Préparer » se coche quand la grille existe.
- Associée à une production, elle offre « Construire une autre grille ».
- Une grille supprimée en cours de route ramène la démarche à l'étape 1.
- Une seule grille en chantier à la fois. Les autres se retrouvent dans Conception › Grilles, comme aujourd'hui.

### 8.3 Les autres

| Démarche | Ce qui est prêt [lu] | Ce qui manque | Lot |
|---|---|---|---|
| Construire une échelle | Skill, importation, chaîne d'étapes | Rien de particulier : même modèle | G |
| Construire une cartouche | Skill, importation d'un texte dans une cartouche ouverte | La grille doit exister d'abord | G |
| Comparer des groupes ou des trimestres | Quatre étapes déjà codées pour la 1.312 (Groupes, Seuils, Critères, Vérification) | Une carte d'accueil qui y mène | G |
| Construire une pratique de notation | Skill, assistant de pratique | L'importation : le résumé se saisit à la main | Plus tard |
| Construire les consignes d'une production | Le formulaire de la production | Le skill et l'importation | Plus tard |

« Construire une pratique » recoupe la deuxième étape de « Construire une note ». À démêler avant de la cadrer : la première s'adresse à qui veut concevoir sa pratique, la seconde à qui choisit un modèle.

## 9. Hors du chantier

Évaluer un premier travail et terminer un trimestre (idées gardées) ; démarches créées par l'enseignant·e ; lecture d'une photo ou d'un PDF de grille ; accueil des services ; changement des écrans complets eux-mêmes.

## 10. À valider

**Les mots**

1. « Tes démarches (étape par étape) »
2. « Construire une note » et « Quatre étapes, de ta liste d'étudiant·es à ta note finale. »
3. « Voir tous les réglages » et « Revenir à l'essentiel »
4. « Voir les étapes » et « Replier »
5. « + Ajouter un outil »
6. « Pose les dates de ton trimestre pour voir ton agenda ici. »
7. « étape » pour les cartes d'une démarche ; « parcours » seulement pour l'Assistance

**Les suppositions**

8. Outils de la première ouverture : Annoter et Présences.
9. La ligne des dates n'est pas une cinquième étape.
10. L'avancement suit le groupe actif.
11. « Accueil » reste marqué dans les écrans allégés.
12. Déplier ou replier à la main ne s'enregistre pas.
13. La démo garde son accueil actuel.
14. Le menu « Codex » pour tous, avec la phrase d'explication de « Sauvegarder ».
15. Deux mises en ligne : A et B d'abord, C ensuite.

**Les démarches suivantes**

16. Le titre « Construire une grille » et les étapes « Préparer », « Mettre dans Luciole », « Vérifier », « Utiliser ».
17. Les trois départs : « Avec une IA », « Apporter ma grille », « Partir de zéro ».
18. Une seule grille en chantier à la fois.
19. L'ordre : la grille d'abord ; ensuite l'échelle, la cartouche et la comparaison ; la pratique et les consignes plus tard.
20. Ces démarches arrivent après l'accueil unique, sans le retarder.

## 11. Démarche et parcours assisté

**[décidé]** par Grégoire le 29 décembre à 17 h 03. Une **démarche** dit quoi faire et où l'on en est : elle reste à l'accueil et ses coches viennent des données. Un **parcours assisté** montre comment faire : il guide d'un geste à l'autre dans les écrans, puis se termine. Les deux mots restent. Le bouton « Me guider », dans la démarche, lance le parcours assisté de l'étape en cours (lot E). Risque connu : « étape par étape » peut aussi évoquer un parcours assisté ; à vérifier auprès d'une personne novice.
