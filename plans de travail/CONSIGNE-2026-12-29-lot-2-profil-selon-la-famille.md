# Consigne : le profil individuel selon la famille de pratique (dépistage, lot 2)

- **État** : consigne écrite le 29 déc. 2026. **Codage PAS approuvé** par Grégoire. Fusion et mise en ligne : PAS approuvées.
- **Cadrage** : https://claude.ai/artifact/JJ82eUh8Mkrt7z2Fc996wr. Mémoire : `/channel_private/profil-revue-par-famille.md`, `/channel_private/depistage-selon-la-pratique.md`.
- **Version visée** : 1.315, avec tous les lots du dépistage.
- **Base** : une branche qui contient le lot 1 (`lot/profil-pages-vides`, PR 381) ET le lot « Corriger les erreurs du profil ». Les trois touchent `profil-etudiant-sections-affichage.js`. Ne pas partir de `main` seul.
- Une PR en brouillon, un commit par point. Lignes lues sur `dcac521` (1.312.0) : refaire les recherches.

## 1. Règles

- La famille donne l'ordre de départ. Aucun onglet n'est retiré, aucun n'est ajouté.
- Luciole donne des constats. Aucune phrase ne suggère une action.
- **Aucune note ne change, aucune donnée enregistrée n'est réécrite.** Le point 5 change la complétion en alternative, donc parfois un niveau RàI (voir § 3).
- Piège : le type `standards` s'affiche « Hybride » ; « Par standards » est le type `cibles`. Une cumulative dont les jetons offrent une reprise s'affiche « Hybride » aussi. Lire la famille par `familleDeduiteDeLaPratiqueActive().cle` (`sommative`, `standards`, `cibles`…), jamais par le type rangé.

## 2. Ce qui change

### 1. Ordre des onglets et onglet ouvert (accepté, 21 h 23)

| Famille | S'ouvre sur | Puis | Ensuite |
|---|---|---|---|
| Cumulative | Productions | ordre actuel | inchangé |
| Hybride | Productions | Développement des habiletés | les autres, dans l'ordre actuel |
| Alternative | Cibles | Développement des habiletés, Traces d'apprentissage, Productions | les autres, dans l'ordre actuel |

- Où : `SECTIONS_PROFIL`, `_sectionsProfilVisibles`, `_resoudreSectionProfil`, `sectionProfilActive` (initialisée à `'productions'`).
- Garder une seule table de définitions ; l'ordre par famille est une liste d'identifiants à part. Un identifiant absent de la liste garde sa place à la suite : aucun onglet ne peut disparaître.
- `sectionProfilActive` part à `null` : tant que rien n'est cliqué, le premier onglet de la famille s'ouvre. Le repli de `_resoudreSectionProfil` devient ce même premier onglet, plus `SECTIONS_PROFIL[0]`.
- Chercher tout ce qui suppose « productions » à l'ouverture : parcours guidés, aide, `tableau-bord-apercu.js`, essais.

### 2. « Forces et défis » avant « Évolution » (décidé au cadrage)

- Où : `genererOngletsDeveloppement` (`profil-etudiant-diagnostics.js`).
- « Forces et défis » est le premier sous-onglet et s'ouvre par défaut. « Critères » devient « Évolution » ; l'identifiant interne `criteres` peut rester.
- Le graphique polaire se dessine alors à l'ouverture : vérifier qu'il l'est dans un panneau visible, et que l'évolution l'est au premier changement de sous-onglet.

### 3. L'évolution à partir de trois (décidé au cadrage)

Aujourd'hui `obtenirDonneesCriteres` (`graphiques-progression.js`) trace tous les noms de critères dès la première évaluation. Elle ne lit ni les objectifs ni les cibles.

- **Ce qu'on trace** : le même objet que « Forces et défis ». Critère, ou objectif quand des critères y sont reliés ; en alternative, la cible.
- **Seuil** : au moins trois valeurs lisibles. Pour un critère ou un objectif, trois évaluations. Pour une cible, trois inscriptions qui portent un niveau et ne sont pas annulées.
- **Un objectif dans une même production** prend le niveau le plus bas de ses critères : règle QE1 de `js/pratiques/objet-suivi.js`. La réutiliser, ne pas en écrire une deuxième.
- **Une cible** se lit dans l'historique des inscriptions, pas dans son niveau retenu : avec la règle « meilleur », une baisse récente serait invisible. En abscisse, la date et l'origine (production, observation, conversation).
- **Les autres** (moins de trois) sont nommés sous le graphique, avec leur compte (texte P2). Si aucun n'atteint trois, P1 et P2 remplacent le graphique : aucun canvas, aucun appel à Chart.js.
- Aucune évaluation du tout : les textes V1, V2 et V6 du lot 1 restent. **V5 disparaît** (« Les cibles se lisent dans « Forces et défis » ») : l'évolution lit maintenant les cibles.
- La conversion en pourcentage passe par l'échelle de chaque évaluation, comme aujourd'hui (#752). Une valeur qui ne se convertit pas ne compte pas dans les trois.
- V4 (choix d'une grille) s'étend aux objectifs : texte P3.

### 4. Les phrases qui suggèrent une action sont retirées (accepté, 21 h 24)

- Carte Accompagnement › « Contexte d'apprentissage », trois familles : retirer le paragraphe `alerteContexte.recommandation`, sans le remplacer. Restent la qualification, l'assiduité, la complétion et la phrase qui décrit.
- Où : les quatre `recommandation` de `qualifierContexteApprentissage` (`contexte-qualification.js`) et leur affichage (`profil-etudiant-sections-affichage.js`, ≈ l. 1328).
- **À garder** : les textes d'attente que `determinerAlerteContextuelle` met dans le même champ (`profil-etudiant-calculs.js`, ≈ l. 2450 à 2491). Ils disent ce qui manque, pas quoi faire.
- Le bouton « + Nouvelle intervention » reste.
- `genererSectionMobilisation` porte d'autres phrases du même genre, mais n'a aucun appelant : rien n'en paraît à l'écran. Ne pas y toucher dans ce lot ; le noter au rapport.

### 5. La complétion en alternative (accepté, 21 h 25)

**Règle** : un niveau de cible tiré d'une production vaut une évaluation de cette production.

- L'élève qui a ce niveau a remis la production. La production entre au dénominateur dès qu'un·e élève du groupe a une évaluation OU un tel niveau.
- Condition : inscription non annulée, avec un niveau, d'origine « production », dans l'ensemble de cibles de la pratique active. Une remarque sans niveau, une observation, une conversation ou une trace lue en direct ne comptent pas.
- Alternative seulement. Les productions facultatives et diagnostiques restent exclues.
- Une évaluation enregistrée comme « non remise » ou « non recevable » l'emporte sur le niveau inscrit.
- Où : `calculerDetailsCompletion` de `pratique-configurable.js` (vérifier quelle classe sert vraiment le type `cibles`) ; règle par production dans `pratique-registre.js` (`productionRemiseParEleve`). `snapshots.js` (≈ l. 269) a son propre calcul de C, qui filtre les productions à l'échéance : lui donner la même règle, avec les inscriptions datées au plus tard de la date de la capture.
- Les captures déjà prises gardent leur valeur jusqu'à « Recalculer les captures ».
- Mettre d'accord avec la correction n° 2 du lot précédent (« Niveau inscrit » dans Productions) : les deux écrans doivent nommer les mêmes productions.

### 6. Les mots de la sélection (PROPOSÉ, à valider à l'écran)

« Portfolio » et « maîtrise de standards » s'affichent pour toute sélection de productions. Remplacer par les textes P4 à P8.

- Où : `_genererTexteMethodePerformanceMobilisation` et `_genererTextePerformanceMethodeBloc` (deux tables presque identiques : en faire une seule), carte de la note en mode classique (≈ l. 3115 à 3180).
- Garder « Portfolio » quand le cours a une production de type `portfolio` : le mot vient alors de l'enseignant·e.
- Le PDF et le rapport copié : s'ils reprennent ces mots, le dire avant d'y toucher.

### 7. « Progression par critère » sans critère

Carte RàI, ≈ l. 1211 : ne pas afficher le titre quand la liste est vide. Trois familles.

## 3. À mesurer avant de coder le point 5

La complétion entre dans le classement RàI. Dans le groupe « Par standards » de la démo : complétion et niveau RàI de chaque élève, avant et après. Donner le tableau au rapport. Attendu : des complétions vides ou à 0 % prennent une valeur ; aucune note ne bouge. Si un niveau RàI s'aggrave, l'expliquer un par un.

## 4. Textes de départ (à montrer d'un coup, numérotés, à la fin du codage)

| N° | Où | Texte |
|---|---|---|
| P1 | Évolution, aucun à trois (critères, objectifs) | L'évolution se trace à partir de trois évaluations d'un même critère ou objectif. |
| P1b | Évolution, aucun à trois (cibles) | L'évolution se trace à partir de trois niveaux inscrits à une même cible. |
| P2 | Sous le graphique, ou sous P1 | Structure : 2 sur 3 · Style : 1 sur 3 |
| P3 | Choix ou création d'une grille (remplace V4) | Des critères repris d'une production à l'autre, ou reliés à un même objectif, permettent de suivre leur évolution. |
| P4 | Performance, « meilleurs » | Moyenne des 6 meilleures productions |
| P5 | Performance, « récents » | Moyenne des 6 productions les plus récentes |
| P6 | Performance, « récents parmi les meilleurs » | Moyenne de 6 productions récentes parmi les meilleures |
| P7 | Performance, « tous » | Moyenne de toutes les productions |
| P8 | Carte de la note, titre et formule | Productions retenues (6 meilleures sur 7 évaluées) · (productions retenues à 100 %) · Basée uniquement sur les productions retenues (évaluation terminale non complétée) |

Le nombre et le mot « production » suivent les réglages (`obtenirTermeProduction`, `accordTermeProduction`). Si la moyenne est pondérée, P4 à P7 ne doivent pas laisser croire à une moyenne simple : lire ce que le calcul fait et ajuster.

## 5. Suppositions

- S1. L'onglet cliqué reste ouvert d'un élève à l'autre, même en changeant de groupe. L'ordre de la famille ne joue qu'à la première ouverture ou quand l'onglet mémorisé n'existe pas.
- S2. « Forces et défis » passe en premier dans les trois familles, cumulative comprise. En cumulative sans critère, la page dit V1.
- S3. Le sous-onglet mémorisé avant ce lot est oublié une fois, sinon « Critères » continuerait de s'ouvrir chez ceux qui l'avaient déjà. Le choix suivant est gardé.
- S4. Spécifications et dénotation gardent l'ordre actuel des onglets.
- S5. Le nombre d'onglets et les préférences qui les cachent ne changent pas.

## 6. Hors du lot

RàI qui lit les cibles (lot 3) ; constats (lot 4) ; moyenne du groupe (lot 5) ; groupes de démo (lot 6). La phrase « Suivi régulier en classe » de la description du niveau 1 de la RàI n'a pas été abordée avec Grégoire : la signaler, ne pas la changer.

## 7. Vérification

- Vitest, un essai par point, qui rougit sans le changement. Point 1 : chaque famille, hybride par reprises, onglet masqué par une préférence, aucun onglet perdu. Point 3 : deux puis trois évaluations, objectif nourri par deux critères d'une même production, valeur illisible, inscription annulée, remarque sans niveau. Point 5 : niveau tiré d'une production, d'une observation, d'une conversation ; annulé ; autre ensemble ; « non remis » enregistré ; production facultative ; capture à une date passée.
- Témoin : notes des trois familles identiques avant et après ; complétion et RàI identiques en cumulative et en hybride.
- Playwright, Chromium et WebKit du nuage, 1180 et 820 px, clair et sombre. Captures dans `/mnt/project-files/depistage/lot-2/`.
- La démo n'a pas de groupe cumulatif et l'échelle du groupe « Par standards » n'a pas ses deux seuils : fixtures fictives dans les essais, en attendant le lot 6.
- Données fictives seulement (dépôt public). Aucun emoji. `navigation.js` et `config.js` : ne pas y toucher sans accord. Fiche au BACKLOG au premier numéro libre.
- Non joués par le nuage : iPad, Safari du Mac, données réelles.
