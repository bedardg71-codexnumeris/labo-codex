# Rapport – le calcul hybride unique, reprise avec les quatre décisions (29 novembre 2026)

**Branche** : `claude/calcul-hybride-quatre-decisions-9kucfr` (le mandat nommait `claude/gallant-cray-cdzxgm` ; cette session cloud ne peut pousser que sa propre branche). Elle part de `main` (`5f8d4b19`, la 1.261.0) et reçoit par fusion les deux commits de `claude/gallant-cray-cdzxgm` (`8f246332`) : c'est la mise à jour sur `main` demandée.
**Fait** : les temps 2, 3 et 4 du calcul unique ; les quatre décisions du 29 nov. dans le calcul, la fiche et l'assistant ; le PDF de l'élève et la carte de la note au profil lisent le calcul unique ; la fiche redessinée d'après la maquette.
**Banc d'équivalence** : vert après la mise à jour sur `main` (221 essais), vert à la fin (221 essais), sans qu'une constante ait changé.
**Pas fait** : la décision en attente sur la pondération 0 (§ 6 : elle changerait des notes existantes, arrêt demandé) ; la refonte des étapes de l'assistant (§ 5) ; le verdict WebKit (aucun WebKit dans ce conteneur : les essais de navigateur ont tourné sous Chromium).
**Pas de fusion vers `main`, pas de bump, pas de changelog** (mandat). Les fichiers `js/vue-simple.js`, `js/vue-simple-donnees.js`, `css/vue-simple.css` et `js/echelles.js` ne sont pas touchés.
**Reste à Grégoire** : les textes à relire (§ 7), cinq suppositions à confirmer (§ 8), les gestes sous Safari et sur l'iPad (§ 11).
**Portes terrain** : `plans de travail/PORTES-TERRAIN-2026-11-29-calcul-hybride-unique.md` (trois portes). L'artefact jumeau est à publier par Cowork.

Le rapport du 28 nov. (`RAPPORT-2026-11-28-calcul-hybride-unique.md`) reste tel quel : il décrit le temps 1 et les arrêts. Celui-ci le continue.

## 1. Le calcul unique (temps 2) et ce qui est retiré (temps 3)

**Où il vit.** `js/pratiques/pratique-registre.js`, deux fonctions pures :

- `lireModeleDeuxBlocs(configuration)` lit une pratique comme un bloc Sélection et un bloc Obligatoires, sans rien écrire.
- `calculerNoteDeuxBlocs(modele, entrees)` rend les copies retenues et la moyenne du pool. La terminale, la conformité et l'agrégation finale restent dans `calculerDetailsNoteFinale`, inchangées.

**Comment chaque mode d'avant s'y lit**, sans écriture :

| Pratique d'avant | Lecture dans le modèle |
|---|---|
| « N meilleures », « N derniers », « N plus récentes », « récentes parmi les meilleures », méthode inconnue | un bloc Sélection seul, sa règle, son nombre |
| « Toutes » | un bloc Obligatoires seul dont la non-remise est ignorée (décision 1) |
| les deux blocs (`categories.actif`) | les deux blocs, la règle « meilleures », la non-remise à 0 |

**Les lecteurs branchés sur le calcul unique** :

| Lecteur | Fichier | Ce qui change |
|---|---|---|
| La note du cours | `js/profil-etudiant-actions.js` (`calculerDetailsNoteFinale`) | appelle le calcul unique ; rend en plus `portfolio.blocs`, ce que le calcul a additionné bloc par bloc |
| L'instance des standards | `js/pratiques/pratique-pan-standards.js` (`calculerPerformance`) | ne refait plus sa sélection |
| La famille (CUM ou HYB) | `js/pratiques/pratique-registre.js` (`_pratiqueRetientDesProductions`) | lit le modèle : un bloc Sélection rend la pratique hybride |
| La carte de la note au profil | `js/profil-etudiant-sections-affichage.js` | ne refait plus la moyenne des deux blocs (lecteur absent de la liste du 28 nov., trouvé à la reprise) |
| Le PDF de l'élève | `js/synthese-retroaction-data.js`, `js/synthese-retroaction-rendu.js` | décision 3, § 4 |
| Les phrases de règle du profil et du tableau de notation | `js/profil-etudiant-sections-affichage.js`, `js/tableau-notation.js` | lisent la méthode et le nombre du modèle ; leurs mots ne changent pas |

**Retiré, sans alias** : `_selectionnerArtefactsHybride` et `_selectionnerArtefactsLegacy` (`js/profil-etudiant-actions.js`) ; `selectionnerArtefactsSelonModalite` (`js/portfolio.js`, aucun appelant) ; la sélection propre de l'instance des standards ; les deux moyennes refaites par la carte du profil et par le PDF. Le nombre à retenir par défaut (4) n'est plus recopié : il vit à un endroit (`NOMBRE_A_RETENIR_PAR_DEFAUT`, registre).

**Un nombre qui change, et qui ne s'affiche nulle part.** L'instance des standards avait son propre défaut (3 productions retenues quand la pratique n'en dit rien ; écart E12 du 28 oct.). Elle lit maintenant le défaut du calcul (4). Ce chemin n'est atteint que lorsque le profil dit déjà « non calculable » : aucune note affichée, exportée ou stockée n'en dépend. Le banc `audit-pratique-de-notation-2026-09-05` (cas A2) est mis à jour et le dit.

## 2. Décision 1 – une production non remise, quand tout compte

**Dans le code.** Le bloc Obligatoires porte un réglage, `categories.obligatoires.nonRemise` : `zero` ou `ignoree`.

- Une pratique « Toutes » déjà créée ne porte pas le réglage : elle se lit `ignoree`. Rien n'est écrit, son badge reste CUM, le banc d'équivalence reste vert sans qu'une constante ait changé.
- Les deux blocs d'avant se lisent `zero`, comme avant.
- Le réglage se voit dans la carte Obligatoires : un groupe « Production non remise », deux boutons (« Vaut 0 », « Ignorée »), et la phrase sous le groupe. Une ancienne « Toutes » y affiche « Ignorée ».

**Ce que « neuve » veut dire dans le code, chemin par chemin** :

| Chemin | Ce que la pratique reçoit |
|---|---|
| La fiche : cocher « Utiliser ce bloc » sur la carte Obligatoires d'une pratique qui n'avait pas ce bloc | `zero` (le bouton « Vaut 0 » est coché, on peut choisir « Ignorée ») |
| La fiche : enregistrer une ancienne « Toutes » sans toucher au réglage | `ignoree`, écrit en clair : la même lecture, la même note |
| L'assistant : créer une pratique « Toutes les productions » | `zero` (`reglerLesDeuxBlocsDeLAssistant`, `js/wizard-pratique-v2.js`) |
| L'assistant : passer à « Toutes » une pratique qui retenait | `zero` |
| L'assistant : rouvrir et enregistrer une ancienne « Toutes » | `ignoree`, écrit en clair |
| L'assistant : créer une pratique à deux blocs | `zero` |
| Un modèle fourni (« N meilleures », « N plus récentes », `js/pratiques-bibliotheque.js`) | aucun bloc Obligatoires : le réglage ne s'applique pas |
| Les trois pratiques de la démo (`js/pack-demo-10.js`, non touché) | aucune n'est « Toutes » : le réglage ne s'applique pas |
| « Dupliquer » une pratique | la copie garde ce que l'originale porte ; la copie d'une ancienne « Toutes » reste `ignoree` |
| Un fichier de pratique importé | ce que le fichier porte ; sans réglage, « Toutes » se lit `ignoree` |
| La vue simple, modèle « Cumulative par niveaux » | `ignoree`, par l'absence du réglage (voir ci-dessous) |

**La vue simple** (`js/vue-simple-donnees.js:368`, fichier d'une autre session, non touché). Le modèle « Cumulative par niveaux » écrit `portfolio.methodeSelection = 'tous'` et rien d'autre. Pour qu'une production non remise y vaille 0, il devrait écrire aussi, à côté :

```js
p.configuration.categories = { actif: false, obligatoires: { repartition: 'egales', nonRemise: 'zero' } };
```

Tant que ce n'est pas écrit, une pratique créée par ce modèle ignore la non-remise, notes finales cochées ou non.

**Preuve.** `calcul-deux-blocs-reglages-neufs-2026-11-29`, section C (valeurs calculées à la main : 78 quand la non-remise est ignorée, 65 quand elle vaut 0) ; `audit-pratiques-notation-config-2026-09-16`, quatre essais sur la vraie chaîne de l'assistant au profil (77,32 et 69,9).

## 3. Décision 2 – « selon la pondération »

**Dans le code.** `repartitionSelonPonderationPossible(productionsDuBloc)` (registre) : vrai seulement si le bloc Obligatoires contient au moins une production, si chacune porte une pondération non nulle, et si aucune n'est un artefact. Le calcul et la fiche lisent la même fonction.

- Possible : la moyenne du bloc est pondérée par la pondération de chaque production. En notes finales, une production non remise vaut 0 au poids de sa pondération.
- Pas possible : le bloc compte à parts égales, même si la pratique porte le réglage. Le bouton « Selon la pondération de chaque production » est désactivé, et la carte dit pourquoi en une phrase (§ 7, textes 9 à 11).
- Le formulaire des productions n'est pas touché.

**Le texte de `js/productions.js:368`, non réécrit, devenu faux deux fois.** Il dit : « Sans aucun artefact, la note se calcule à partir de toutes tes productions évaluées, quels que soient leur type et leur pondération, sauf les diagnostiques et celles que tu décoches dans ta pratique, sous « Productions qui comptent dans la note ». Une évaluation terminale est facultative. »

1. « quels que soient […] leur pondération » est faux quand le bloc Obligatoires compte selon la pondération.
2. « celles que tu décoches […] sous « Productions qui comptent dans la note » » nomme une liste qui n'existe plus : le geste vit dans « Où va chaque production », position « Hors de la note ».

## 4. Décision 3 – le PDF de l'élève

**Dans le code.** `construireNoteProvisoire` transmet `portfolio.blocs` au rendu (`note.calcul`), et `renderRangeeNote` écrit la ligne de chaque bloc avec les termes, le diviseur et la moyenne que le calcul unique a additionnés. Les deux modules ne refont plus aucune moyenne. La carte de la note au profil lit la même description.

**Les cinq cas, avant et après** (même harnais sur le vrai calcul, joué sur `5121b3c44` puis sur la branche ; deux blocs 65 / 35, notes finales cochées, Sélection 80 et 70) :

| Cas | Ligne du bloc Obligatoires et ligne finale, AVANT | APRÈS | Note |
|---|---|---|---|
| Témoin | (75 % + 75 %) ÷ 2 = 75 % × 35 % = 26,3 pts · Note finale = 48,8 pts + 26,3 pts = 75 % | identique | 75 |
| Une obligatoire en brouillon | (75 % + 75 %) ÷ 2 = 75 % × 35 % = 26,3 pts · Note finale = 48,8 pts + 26,3 pts = 61,9 % | (75 % + 0 %) ÷ 2 = 37,5 % × 35 % = 13,1 pts · Note finale = 48,8 pts + 13,1 pts = 61,9 % | 61,875 |
| Une obligatoire dont la reprise est en brouillon | (75 % + 95 %) ÷ 2 = 85 % × 35 % = 29,8 pts · Note finale = 48,8 pts + 29,8 pts = 75 % | (75 % + 75 %) ÷ 2 = 75 % × 35 % = 26,3 pts · Note finale = 48,8 pts + 26,3 pts = 75 % | 75 |
| Une obligatoire « travail en cours » | (75 % + 75 %) ÷ 2 = 75 % × 35 % = 26,3 pts · Note finale = 48,8 pts + 26,3 pts = 61,9 % | (75 % + 0 %) ÷ 2 = 37,5 % × 35 % = 13,1 pts · Note finale = 48,8 pts + 13,1 pts = 61,9 % | 61,875 |
| Un examen marqué « obligatoire », hors du pool | (75 % + 75 %) ÷ 2 = 75 % × 35 % = 26,3 pts · Note finale = 48,8 pts + 26,3 pts = 66,3 % | (75 % + 75 % + 0 %) ÷ 3 = 50 % × 35 % = 17,5 pts · Note finale = 48,8 pts + 17,5 pts = 66,3 % | 66,25 |

La ligne du bloc Sélection ne change dans aucun cas : « (80 % + 70 %) ÷ 2 = 75 % × 65 % = 48,8 pts ».

**La preuve qu'aucune note finale ne bouge.** Dans les cinq cas, la moyenne du pool et la note sont les mêmes avant et après, au nombre exact (dernière colonne). La sentinelle `sentinelle-pdf-lit-le-calcul-unique-2026-11-29` les fige et juge que les deux contributions additionnées donnent la note. Le banc d'équivalence fige par ailleurs la note de 213 cas × 8 élèves.

**Tout autre nombre ou mot du PDF qui change** : aucun mot. Aucun autre nombre.

**Ce qui reste, mesuré et non touché** (la décision 3 borne le changement aux nombres de la décomposition) :

1. La LISTE des obligatoires n'a pas changé. Elle montre encore le résultat d'une copie en brouillon (« A4 (M, 75 %) ») alors que la ligne compte 0, et le résultat de la reprise en brouillon (« A4 (M, 95 %) ») alors que la ligne compte l'originale (75). La ligne s'additionne ; la liste au-dessus de la ligne la contredit dans ces deux cas.
2. L'examen marqué « obligatoire » hors du pool n'est pas dans la liste, et la ligne compte son 0 : la ligne montre trois termes sous une liste de deux productions.
3. Quand un seul des deux blocs a une copie, la ligne de ce bloc écrit toujours « × 65 % = … pts », et la ligne finale donne la note sans addition : inchangé.
4. Les contributions sont arrondies à une décimale : « 48,8 pts + 26,3 pts = 75 % » (48,75 + 26,25). Inchangé.

**La ligne « selon la pondération », telle qu'elle sortirait, non figée** (deux obligatoires, pondérations 10 et 30, résultats 50 et 90) :

> Obligatoires (2 productions) (35 %) : O1 (M, 50 %) O2 (M, 90 %) (50 % × 10 + 90 % × 30) ÷ 40 = 80 % × 35 % = 28,0 pts
> Note finale = 48,8 pts + 28,0 pts = 76,8 %

La sentinelle juge seulement que cette ligne s'additionne. Ses mots reviennent à Grégoire. Un PDF déjà remis n'est pas refait.

## 5. Décision 4 – le rangement quand on active le second bloc ; la fiche ; l'assistant

**La fiche** (`index.html`, `styles.css`, `js/pratiques-gestion.js`, et un module neuf pur, `js/pratiques/fiche-deux-blocs.js`). Le bloc « Construction de la note » suit la maquette : les deux cartes côte à côte, empilées sous 900 px de large, puis « Où va chaque production », puis « Ta note, en clair ». Le menu « Mode de sélection », la liste « Productions qui comptent dans la note » et la case « Activer les catégories Sélection / Obligatoires » sont retirés avec leur code. Le minimum de complétion, l'échelle, les jetons et la terminale restent où ils étaient. Ouvrir la fiche n'écrit rien (essai de navigateur 1).

**Le geste « Utiliser ce bloc »**, quand il active le second bloc :

- il écrit le bloc d'origine sur chaque production qui était dans ce bloc et qui ne porte pas de catégorie ;
- il n'écrase rien : une production qui porte déjà une catégorie la garde, qu'elle ait été dans le bloc ou hors de la note ;
- il annonce, par une notification, les productions écrites par leur titre, puis celles qui gardent le bloc qu'elles portaient déjà (§ 7, textes 16 et 17) ;
- il ne supprime rien.

**Deux pratiques du même trimestre qui rangent différemment une même production** (rapporté, non tranché). La catégorie est écrite sur la production, que toutes les pratiques du trimestre partagent ; `productionsExclues` est écrit dans la pratique. Mesuré dans le module :

- Deux pratiques à deux blocs lisent la même catégorie. Ranger une production dans « Obligatoires » depuis la fiche de l'une la range dans « Obligatoires » pour l'autre, sans annonce dans l'autre fiche. La note des élèves du groupe qui suit l'autre pratique change.
- Une pratique à un seul bloc ne lit pas la catégorie : elle n'est pas touchée tant qu'on n'y active pas le second bloc.
- Activer le second bloc dans la pratique B, quand la pratique A a déjà rangé les productions : le geste n'écrit rien sur les productions déjà rangées, et l'annonce dit qu'elles gardent leur bloc. La pratique B reçoit donc le rangement de A, pas celui que sa fiche montrait.
- « Hors de la note », choisi dans une pratique à deux blocs, retire la catégorie de la production : la production sort aussi de la note de toute autre pratique à deux blocs.

**L'assistant** (`js/wizard-pratique-v2.js`). Mesuré : son étape « Configuration du portfolio » offre un menu (N meilleures, Toutes, N derniers, Deux blocs), un nombre et un minimum. Elle ne peut pas reprendre le bloc de la fiche sans refonte (elle n'a ni règle par bloc, ni répartition, ni liste des productions). Elle n'est donc pas redessinée. Elle écrit le même modèle, et depuis ce lot :

- elle n'efface plus les trois réglages des deux blocs qu'elle ne collecte pas (la règle du bloc Sélection à deux blocs, la répartition, la non-remise) quand on rouvre par l'assistant une pratique réglée dans la fiche. Sans cela, la note changeait à la réédition ;
- elle pose la non-remise selon la décision 1 (§ 2).

**Refonte proposée, hors de ce lot** : remplacer le menu de l'étape par les deux cartes de la fiche (le même gabarit et le même module), et renvoyer « Où va chaque production » à la fiche tant que les productions ne sont pas créées.

## 6. La décision en attente depuis le 28 nov. – une production à pondération 0

**Ce que le calcul unique en fait aujourd'hui** (`calcul-deux-blocs-reglages-neufs-2026-11-29`, section E) :

| Bloc | Une production à pondération 0 |
|---|---|
| Sélection | est retenue comme les autres : sa pondération n'est pas lue |
| Obligatoires, à parts égales | compte comme les autres |
| Obligatoires, selon la pondération | sa présence fait compter tout le bloc à parts égales (décision 2) |

**Arrêt : la lire « Hors de la note » changerait des notes existantes. Rien n'est écrit.**

- Avec des artefacts : un artefact n'a pas de pondération propre, et le champ vide s'enregistre 0. Les six artefacts d'un portfolio sortiraient tous de la note.
- Sans artefact : la pondération n'est pas exigée pour une pratique hybride, et un champ laissé vide vaut 0. Le banc d'équivalence fige ce cas : dans les corpus `SANS` et `SANS_T`, deux des six productions du pool portent 0 et comptent dans la note.

Une voie possible, non codée : ne lire « Hors de la note » que pour une production que l'enseignant·e range là par un geste (c'est ce que fait déjà la liste « Où va chaque production »), et ne rien déduire de la pondération.

## 7. Les textes à relire

**Repris de la maquette, mot pour mot** (jugés par `fiche-deux-blocs-2026-11-29`, section F, et par l'essai de navigateur) : le titre et le sous-titre du bloc ; les sous-titres des deux cartes ; « Utiliser ce bloc » ; « Règle », « Les meilleures », « Les plus récentes », « Les plus récentes parmi les meilleures » et sa phrase ; « Nombre à retenir », « Poids du bloc (%) » ; « Répartition », « À parts égales », « Selon la pondération de chaque production » ; les deux lignes d'état ; « Une obligatoire non remise vaut 0 une fois les notes finales cochées. » ; « Total des deux blocs : 100 %. » ; le titre, le sous-titre et les trois positions de la liste ; les trois phrases de « Ta note, en clair ».

**Écrits dans ce lot, à relire** :

| n° | Où | Texte |
|---|---|---|
| 1 | Carte Obligatoires, libellé du réglage | « Production non remise » |
| 2 | ses deux boutons | « Vaut 0 » · « Ignorée » |
| 3 | sous le réglage, bouton « Ignorée » | « Une production non remise est ignorée, même une fois les notes finales cochées. » |
| 4 | Ligne d'état, bloc vide | « Aucune production dans ce bloc. » |
| 5 | Ligne d'état, une production | « 1 production dans ce bloc. Chaque production vaut 35 % de la note. » |
| 6 | Ligne d'état, selon la pondération | « 2 productions dans ce bloc. Les productions du bloc Obligatoires se partagent 35 % de la note selon la pondération de chacune. » |
| 7 | Total hors de 100 (les mots d'avant le lot) | « Total : 90 % (il manque 10 %) » · « Total : 110 % (dépasse de 10 %) » |
| 8 | Liste, cours sans production | « Aucune production dans ce cours pour le moment. » |
| 9 | Carte Obligatoires, pondération non offerte, une production sans pondération | « Le bloc Obligatoires compte à parts égales, parce qu'au moins une production du bloc Obligatoires n'a pas de pondération. » |
| 10 | même endroit, des artefacts | « Le bloc Obligatoires compte à parts égales, parce qu'un artefact n'a pas de pondération propre. » |
| 11 | même endroit, bloc vide | « Le bloc Obligatoires compte à parts égales tant qu'aucune production n'est rangée dans le bloc Obligatoires. » |
| 12 | Sous le titre de la liste, un seul bloc et des artefacts | « Avec des artefacts, chaque artefact compte dans le bloc utilisé. Pour sortir un artefact de la note, utilise les deux blocs. » |
| 13 | « Ta note, en clair », les plus récentes | « Les 4 plus récentes des 6 productions du bloc Sélection comptent pour 65 %. » |
| 14 | parmi les meilleures | « Les 4 plus récentes parmi la meilleure moitié des 6 productions du bloc Sélection comptent pour 65 %. » |
| 15 | selon la pondération | « Les 2 productions du bloc Obligatoires comptent pour 35 %, selon la pondération de chacune. » |
| 15 bis | un seul bloc | « Les 4 meilleures des 6 productions du bloc Sélection comptent pour toute la note. » · « Les 6 productions du bloc Obligatoires comptent pour toute la note, à parts égales. » |
| 15 ter | un seul nombre à retenir ; une seule production | « La meilleure des 6 productions du bloc Sélection compte pour 65 %. » · « La plus récente des 6 productions du bloc Sélection compte pour 65 %. » · « La production du bloc Sélection compte pour 65 %. » · « La production du bloc Obligatoires compte pour 35 %. » |
| 16 | Annonce, second bloc activé (titre, puis détail) | « Les deux blocs sont utilisés » · « 4 productions rangées dans le bloc Sélection : « Analyse 1 », « Analyse 2 », « Analyse 3 » et « Analyse 4 ». » |
| 17 | même annonce, productions non écrasées | « 1 production garde le bloc qu'elle portait déjà : « Dissertation » (Obligatoires). » |
| 18 | Annonce, un seul bloc gardé, sans artefact | « Seul le bloc Sélection est utilisé » · « 2 productions passent hors de la note : « Dissertation de mi-session » et « Exposé oral ». » |
| 19 | même annonce, avec des artefacts | « Avec des artefacts, chaque artefact compte dans le bloc utilisé. 2 productions entrent dans le bloc Sélection : « A2 » et « A3 ». » |

Sans terminale, la phrase « L'évaluation terminale compte à part, selon sa pondération. » est omise.

**Devenus faux ou incomplets, non réécrits** (ils reviennent à Grégoire) :

| Où | Ce qui ne tient plus |
|---|---|
| `js/productions.js:368` | § 3 |
| `js/accompagnement-contenu-terme.js:80`, entrée « portfolio » du glossaire | nomme le « Mode de sélection » et l'option « Deux blocs (N meilleures + Obligatoires) » de la fiche |
| L'aide ouverte par l'icône « i » du bloc (`categories-selection-obligatoires`) | décrit la case « Activer les catégories » ; l'icône est gardée à côté du titre du bloc |
| Aide, carte « Travail NON RECEVABLE » | « à deux blocs une fois les notes finales cochées, une obligatoire non recevable aussi [vaut 0], comme une obligatoire non remise » : vrai seulement quand le réglage dit « Vaut 0 » |
| `index.html` vers 10335 et 10373 (Aide) | décrivent la « Construction de la note » d'avant |
| Le récit du profil sous une pratique où tout compte | « retenue dans la sélection » et « écartée · hors des N retenues » : les mots d'avant, gardés pour que le banc reste vert ; ils parlent de « sélection » dans un bloc Obligatoires seul |
| Phrases de règle du profil et du tableau de notation, à deux blocs | « les N meilleures du bloc Sélection » : faux quand la règle du bloc Sélection est « Les plus récentes » ou « Les plus récentes parmi les meilleures » |
| PDF, hors deux blocs | « Voici les N meilleures productions que tu as réalisées » sous « récentes » et sous « Toutes » (trouvaille 2 du 28 nov., inchangée) |
| L'assistant | l'option « Deux blocs (N meilleures + Obligatoires) » et son aide |

Les textes validés du lot 4 (« Productions qui comptent dans la note », « Toutes, par défaut. Décoche celles qui ne doivent pas compter. ») et du lot 5 (les libellés du menu et du nombre dans la fiche) ne s'affichent plus : la maquette les remplace. Leurs fichiers de textes restent dans le dépôt.

## 8. Ce que j'ai supposé

1. **Le réglage de la non-remise se CHOISIT** (deux boutons), il ne fait pas que se voir. La décision 1 dit « le réglage se voit dans la carte » et demande « le libellé du réglage ».
2. **La part affichée dans une ligne d'état est le poids du bloc divisé par le nombre de productions qui comptent**, comme l'exemple de la maquette (65 ÷ 4 = 16,25). Avec une terminale, ce n'est pas la part de la note du cours : c'est la part de ce que les deux blocs réunissent. La maquette écrit pourtant « de la note ».
3. **Ne garder qu'un bloc** (décocher « Utiliser ce bloc ») n'était pas décrit par la décision 4. J'ai fait le chemin inverse : sans artefact, les productions des autres positions sont écartées de la pratique (`productionsExclues`) et l'annonce les nomme ; avec des artefacts, les productions écartées n'agissent pas, tous les artefacts entrent dans le bloc gardé et l'annonce le dit. Aucune catégorie n'est retirée des productions.
4. **Le seul bloc utilisé ne se décoche pas** (sa case est désactivée) : une pratique sans aucun bloc n'a pas de note.
5. **Avec des artefacts et un seul bloc, aucun artefact ne peut sortir de la note** : c'est le calcul d'avant (les productions écartées y sont sans effet, cas figé par le banc). La liste le montre et le texte 12 le dit.

## 9. Source ou stock

**Source et stock, par la lecture.** Le calcul change de forme et rend les mêmes notes : chaque pratique déjà écrite chez les gens se lit dans le modèle sans réécriture. Preuve : le banc d'équivalence.

**Ce qui s'écrit, et quand** :

- Ouvrir la fiche n'écrit rien.
- Un geste dans la fiche (comme avant le lot, tout réglage changé enregistre la pratique) écrit `portfolio` et `categories`. Les trois réglages neufs y entrent avec la valeur LUE : une ancienne « Toutes » s'écrit `ignoree`, d'anciens deux blocs s'écrivent `zero` et « meilleurs ». La note ne bouge pas.
- « Utiliser ce bloc » écrit une catégorie sur des productions (§ 5), ou des productions écartées dans la pratique.
- Changer la position d'une production écrit sa catégorie (deux blocs) ou les productions écartées (un bloc).

**Trois différences de l'enregistrement de la fiche, à assumer** :

1. Une pratique « N derniers » (`derniers`, le mot de l'ancien menu) s'enregistre maintenant `recents`, le mot que le calcul lisait déjà. Même note. L'assistant relit les deux mots.
2. Une pratique « récentes parmi les meilleures » avait un défaut d'avant le lot : l'ancien menu ne l'offrait pas, et le premier réglage changé dans la fiche écrivait « meilleurs ». Elle a maintenant son bouton et s'enregistre telle quelle.
3. Les règles de conformité (`portfolio.reglesConformite`) n'ont aucun champ dans la fiche. Avant le lot, enregistrer la fiche les effaçait sans le dire. Elles restent maintenant.

**Stock non réparé, non compté** : une pratique qui ne porterait que le drapeau `portfolio.hybride` (trouvaille 5 du 28 nov.) s'affichait à deux blocs dans l'ancienne fiche et se calculait en « N meilleures ». La fiche lit maintenant le modèle du calcul : elle montre un bloc Sélection seul, ce que la note fait.

## 10. Les bancs et les break-tests

| Banc | Essais | Ce qu'il juge |
|---|---|---|
| `banc-equivalence-calcul-hybride-2026-11-28` (temps 1, inchangé) | 221 | chaque mode d'avant rend la même note et les mêmes retenues, au dernier bit |
| `calcul-deux-blocs-reglages-neufs-2026-11-29` | 20 | les trois réglages neufs, la famille, la pondération 0 ; valeurs à la main |
| `sentinelle-pdf-lit-le-calcul-unique-2026-11-29` | 17 | le PDF sur le vrai calcul : la note d'avant, la ligne qui s'additionne |
| `fiche-deux-blocs-2026-11-29` | 43 | ce que la fiche lit et écrit, le rangement, la décision 4, les textes |
| `audit-pratiques-notation-config-2026-09-16` (quatre essais ajoutés) | 63 | l'assistant garde les réglages des deux blocs ; décision 1 de bout en bout |
| `calcul-hybride-fiche-deux-blocs.spec.js` (navigateur) | 5 | l'écran : rien écrit à l'ouverture, décision 4, la règle et la position changent la note du profil, décisions 1 et 2 |

**Suite Vitest complète, à la fin** : 994 fichiers, 13 223 essais, tous verts. **Essais de navigateur du lot, sous Chromium** : 9 sur 9 (les cinq neufs, les quatre des lots 4 et 5 adaptés). La suite Playwright entière n'a pas été jouée : elle demande WebKit. Les 26 fichiers d'essais qui ouvrent la fiche d'une pratique ont été joués sous Chromium : 133 verts sur 137 ; les quatre rouges (`accueil-epure-2026-11-07` : 254, `pages-sans-emboitement-2026-11-07` : 102 en sombre et en clair, `pratiques-898-echelle-a-l-adoption`) sont déjà rouges sur `main` (`5f8d4b19`) sous Chromium, rejoués là pour le vérifier. Ils sont à juger sous WebKit, pas ici.

**Break-tests** (une mutation, le rouge, la source restaurée) :

| Mutation du calcul unique | Banc d'équivalence |
|---|---|
| Dénominateur des obligatoires : les copies remises, même en notes finales | 27 rouges |
| Récentes parmi les meilleures : 60 % | 19 |
| « Toutes » lu avec la non-remise à 0 | 11 |
| La même moyenne des deux blocs, autre ordre d'opérations | 41 |
| La terminale « obligatoire » remise au dénominateur | 2 |
| Règle inconnue traitée comme « meilleures » | 19 |
| « Toutes » coupé à N | 28 |
| Deux blocs : la Sélection prend aussi les productions sans catégorie | 34 |

| Mutation | Banc des réglages neufs (le banc d'équivalence reste vert : ces réglages n'existaient pas) |
|---|---|
| La règle du bloc Sélection ignorée à deux blocs | 2 rouges |
| Selon la pondération : la non-remise absente du dénominateur | 1 |
| Selon la pondération offert avec des artefacts | 3 |
| La répartition lue, jamais appliquée | 3 |
| La non-remise à 0 d'une pratique où tout compte ignorée | 2 |
| « Ignorée » sans effet à deux blocs | 1 |
| La meilleure moitié prise sur tout le pool, pas sur le bloc | 1 |

| Mutation | Sentinelle du PDF |
|---|---|
| La ligne n'écrit plus l'obligatoire absente que le calcul compte | 3 rouges |
| L'obligatoire absente n'est plus décrite parmi les termes | 3 |
| Le module de données ne transmet plus les blocs | 12 |

| Mutation | Banc de la fiche (et les sentinelles #339 et « standards sans portfolio ») |
|---|---|
| La fiche montre « vaut 0 » pour une ancienne « Toutes » | 2 rouges |
| Le geste « Utiliser ce bloc » écrase une catégorie déjà portée | 4 |
| Le geste range aussi une production écartée | 3 |
| Les réglages d'un bloc non utilisé s'écrivent | 1 |
| La terminale entre dans la liste | 4 |
| La dernière production qui compte peut sortir du bloc | 3 |
| La règle du bloc Sélection ne s'écrit pas à deux blocs | 1 |
| L'enregistrement efface les règles de conformité | 1 |

| Mutation de l'assistant | `audit-pratiques-notation-config-2026-09-16` |
|---|---|
| « Vaut 0 » posé sur une ancienne « Toutes » | 2 rouges |
| Une pratique neuve « Toutes » ne reçoit pas le réglage | 2 |
| La réédition efface la règle du bloc Sélection | 1 |
| La réédition efface la répartition | 1 |

| Mutation de l'écran | Essais de navigateur (Chromium) |
|---|---|
| Le geste n'écrit plus le rangement | 1 rouge sur 5 |
| L'écriture touche les catégories des autres productions | 1 |
| Ouvrir la fiche enregistre la pratique | 2 |

**Bancs d'avant réécrits parce que leur objet est retiré** (chacun porte la date et le motif) : `sentinelle-816` (la copie de `portfolio.js`, maintenant sur le calcul unique, mêmes cas), `sentinelle-722`, `sentinelle-339-ecran-categories`, `sentinelle-468` (S1), `sentinelle-phase-D-434`, `sentinelle-standards-sans-portfolio` (six essais de l'écran, un des mots), `sentinelle-aide-2026-10-28-lot-3`, `sentinelle-familles-cum-hyb`, les deux essais de navigateur des lots 4 et 5. Aucun n'est neutralisé. Cliquets abaissés : la complexité (431 fonctions au-dessus de 15, contre 433), les interpolations nues, deux variables CSS fantômes qui ne servaient qu'à l'ancien écran.

## 11. Ce qui n'a pas été joué, et les gestes à faire

**Pas joué sous WebKit.** Ce conteneur n'a que Chromium. Les cinq essais de navigateur neufs et les quatre adaptés passent sous Chromium ; le verdict WebKit se prend sur le Mac (`node scripts/verifier-playwright.mjs`). **Pas vu sur un iPad** : les cartes empilées ont été regardées à 768 px de large sous Chromium seulement. **Pas vu en mode sombre.**

**Sous Safari, sur le Mac** :

1. Avant de passer sur cette version, ouvre le profil d'un·e élève d'une pratique à deux blocs. Note sa note du cours au centième et la liste de ses productions retenues. Fais de même pour un·e élève d'une pratique « Toutes » dont les notes finales sont cochées, si tu en as une.
2. Passe sur cette version et rouvre les mêmes profils. La note et les productions retenues doivent être les mêmes. Le nom de l'élève ne s'écrit nulle part.
3. Ouvre Conception › Pratiques de notation et choisis ta pratique à deux blocs. Sans rien toucher, regarde le bloc « Construction de la note » : les deux cases « Utiliser ce bloc » cochées, « Les meilleures », ton nombre, tes deux poids, « Vaut 0 », et chaque production à sa place dans « Où va chaque production ».
4. Sur une COPIE d'une pratique « N meilleures » (bouton « Dupliquer »), coche « Utiliser ce bloc » dans la carte Obligatoires. Lis la notification : elle doit nommer les productions rangées dans le bloc Sélection. Vérifie la liste.
5. Exporte le PDF d'un·e élève d'une pratique à deux blocs : la ligne « Note … = … pts + … pts = … % » doit donner la même note qu'au profil.

**Sur l'iPad** : ouvre la même fiche. Les deux cartes doivent s'empiler en portrait, et chaque bouton doit se toucher du doigt sans viser.

## 12. Trouvailles hors lot, et leur issue

| # | Trouvaille | Issue |
|---|---|---|
| 1 | La liste des obligatoires du PDF montre le résultat d'un brouillon et d'une reprise en brouillon, que la ligne ne compte pas (§ 4) | 2, inscrire : texte reçu par l'élève, à trancher par Grégoire |
| 2 | L'enregistrement de la fiche effaçait `portfolio.reglesConformite` | corrigé : je réécrivais cette fonction (§ 9) |
| 3 | L'ancien menu de la fiche n'offrait pas « récentes parmi les meilleures » et la réécrivait « meilleurs » | disparaît avec le menu (§ 9) |
| 4 | L'assistant reconstruit `portfolio` à neuf : rouvrir par l'assistant une pratique qui porte `reglesConformite` les efface | 2, inscrire (non mesuré sur un stock réel) |
| 5 | Les variables CSS `--orange-principal` et `--rouge-principal` n'étaient définies nulle part ; elles ne servaient qu'à l'ancien écran des catégories | parties avec lui |
| 6 | Une méthode inconnue se dit « les N meilleures » au tableau de notation | 3, commentée dans `js/tableau-notation.js` |
| 7 | Trouvailles 3, 5 et 7 du 28 nov. (cases des catégories sur tout le trimestre ; drapeau `portfolio.hybride` ; le défaut 4 recopié) | disparaissent avec le lot |
| 8 | Trouvaille 4 du 28 nov. (l'assistant lit `modalitesEvaluation.utiliserCategories`) | inchangée : 2, inscrire |

## 13. Les deux lots suivants

- **La pratique par standards** (le meilleur niveau, le plus récent, une composition). Le calcul unique ne la rend pas plus difficile : `_retenirSelonLaRegle` est une fonction à part, qui reçoit des copies, une règle et un nombre. Elle trie sur une note ; trier sur un niveau demandera de lui passer la valeur à comparer.
- **La cumulative en points.** Deux points à connaître. Un bloc Obligatoires seul « selon la pondération » est déjà une moyenne pondérée de tout le pool, mais le pool exclut la terminale, que ce calcul agrège à part ; la cumulative, elle, pondère toutes ses évaluations ensemble. Et la condition de la décision 2 (chaque production porte une pondération non nulle, sinon parts égales) ne convient pas telle quelle à une cumulative, où `pratique-sommative.js` donne le poids 1 à une production à pondération 0.

## 14. Fichiers du lot

Application : `js/pratiques/pratique-registre.js`, `js/pratiques/fiche-deux-blocs.js` (neuf), `js/pratiques/pratique-pan-standards.js`, `js/profil-etudiant-actions.js`, `js/profil-etudiant-sections-affichage.js`, `js/portfolio.js`, `js/synthese-retroaction-data.js`, `js/synthese-retroaction-rendu.js`, `js/tableau-notation.js`, `js/pratiques-gestion.js`, `js/wizard-pratique-v2.js`, `js/init-inline.js`, `index.html`, `styles.css`.

Bancs neufs : `tests/unit/calcul-deux-blocs-reglages-neufs-2026-11-29.test.js`, `tests/unit/sentinelle-pdf-lit-le-calcul-unique-2026-11-29.test.js`, `tests/unit/fiche-deux-blocs-2026-11-29.test.js`, `tests/integration/calcul-hybride-fiche-deux-blocs.spec.js`, et deux aides (`tests/unit/_helpers/pdf-sur-le-vrai-calcul.js`, `tests/unit/_helpers/fiche-deux-blocs-de-banc.js`).

---

# Amendement du 29 novembre (après lecture du rapport) – deux mesures, rien de codé

**Reçu et classé** : la pondération 0 ne déduit rien (§ 6 confirmé, rien à écrire) ; la non-remise se choisit (supposition 1) ; ne garder qu'un bloc et le seul bloc qui ne se décoche pas (suppositions 3 et 4) sont acceptées. Les suppositions 2 et 5 et les textes du § 7 attendent leur relecture : non touchés. **Aucun fichier de l'application ni aucun banc n'est modifié par cet amendement.**

## 15. Le rangement partagé entre deux pratiques (point 3)

### a) Où la catégorie d'une production est écrite, et qui la lit

La catégorie est le champ `categorie` de la production (`selection`, `obligatoire`, ou rien), dans `productions`, par trimestre. Les mêmes productions servent à toutes les pratiques du trimestre.

**Écrivains**

| Où | Quand |
|---|---|
| `js/pratiques-gestion.js`, `onRangementChangeMat` | une position change dans « Où va chaque production », les deux blocs utilisés |
| `js/pratiques-gestion.js`, `_ecrireBlocSurProductionsMat` | « Utiliser ce bloc » active le second bloc (décision 4) |
| `js/productions.js` (vers 2157) | enregistrer une production : la catégorie qu'elle portait est recopiée, jamais changée |
| `js/productions-import-export.js`, `sauvegarderMigrationCategories` | un ancien assistant de migration ; aucun appelant ne l'ouvre (`afficherAssistantMigrationCategories` n'est appelée nulle part) |

**Lecteurs**

| Lecteur | Où | Ce qu'il en fait |
|---|---|---|
| Le calcul | `js/pratiques/pratique-registre.js`, `_rangerDansLesDeuxBlocs` | range les copies dans les deux blocs ; compte les obligatoires |
| La fiche | `js/pratiques/fiche-deux-blocs.js`, `rangerLesProductions`, `planActiverSecondBloc` | la position de chaque production ; ce que le geste écrit |
| Le récit du profil | `js/profil-etudiant-actions.js`, `_estObligatoireHybride` | « obligatoire · comptée » |
| La carte de la note au profil | `js/profil-etudiant-sections-affichage.js` (trois endroits) | les deux colonnes ; la liste des obligatoires |
| Le panneau « Développement des habiletés » | même fichier, `_lireNotePourPanneauHabiletes` | le compte des obligatoires |
| Le PDF de l'élève | `js/synthese-retroaction-data.js` (quatre endroits) | les deux colonnes ; les obligatoires ; les productions à venir |
| Le tableau de notation | aucun | sa phrase de règle lit la pratique, pas les productions |
| La vue simple | aucun | `js/vue-simple.js` lit seulement que la pratique utilise deux blocs |
| La démo | aucun | aucune production de `js/pack-demo-10.js` ne porte de catégorie |

**Ce qui voyage**

| Voie | La catégorie |
|---|---|
| Le Codex (sauvegarde, restauration) | voyage : les productions y sont entières |
| « Exporter les productions » (JSON) | voyage, avec la production |
| Le partage `.lcz` d'une production | ne voyage pas : le schéma de `js/partage-schemas.js` ne la nomme pas |
| Le partage `.lcz` d'une pratique | sans objet aujourd'hui : la pratique ne porte pas le rangement |

**Quand le silence se produit vraiment.** Il faut deux pratiques à deux blocs dont les groupes-cours lisent les mêmes productions, donc le même cours. Une pratique à deux blocs qui existe sans être appliquée à un groupe ne change la note de personne. Une pratique à un seul bloc ne lit pas la catégorie. Je n'ai pas compté combien d'installations sont dans ce cas : ce stock vit chez les gens.

### b) Ce que deviendrait une installation existante, si le rangement appartenait à la pratique

**La forme.** Un champ de plus dans la pratique, par exemple `configuration.categories.rangement`, qui associe l'identifiant d'une production à son bloc : `{ "P1": "selection", "P5": "obligatoire" }`. Une production absente de ce rangement est hors de la note.

**Une lecture de repli suffit ; aucune écriture à l'ouverture n'est nécessaire.**

- Une pratique à deux blocs qui porte son rangement le lit.
- Une pratique à deux blocs qui n'en porte pas lit la catégorie de la production, comme aujourd'hui.
- Une pratique à deux blocs déjà réglée n'a pas de rangement : elle lit donc exactement ce qu'elle lisait. Même note, au nombre exact, sans réécriture.

**L'écriture arrive au premier geste dans la fiche, et elle doit être entière.** Le premier changement de position dans une pratique sans rangement doit copier dans la pratique le bloc de TOUTES les productions du cours, tel que la fiche le montrait, puis appliquer le changement. Une copie partielle ferait sortir de la note les productions non copiées. Après ce geste, la pratique ne lit plus la catégorie des productions.

**Ce que cela change pour la décision 4.** « Utiliser ce bloc » n'écrirait plus rien sur les productions : il écrirait le rangement dans la pratique seule. La question « que faire d'une production qui porte déjà une catégorie » disparaît, et avec elle la porte terrain 3 (une écriture dans des données partagées).

**Ce qui reste comme stock.** La catégorie déjà écrite sur les productions n'est plus écrite par personne, et reste lue par les pratiques qui n'ont pas encore leur rangement. Rien ne la retire. Deux magasins coexistent donc tant qu'il existe une pratique sans rangement : c'est le contraire de la consigne du 28 nov. (« n'ouvre pas un second magasin »), et c'est le prix de « aucune réécriture à l'ouverture ».

**Trois règles à poser avec ce champ** : le partage `.lcz` d'une pratique ne l'emporte pas (comme les productions écartées, dont les identifiants ne veulent rien dire ailleurs) ; « Dupliquer » le copie ; une production créée après le rangement est hors de la note jusqu'à ce qu'on la range (c'est déjà le cas à deux blocs).

### c) Ce que le banc d'équivalence dirait

Il resterait vert sans qu'une constante change : aucune de ses 213 pratiques ne porte le champ neuf, et toutes passeraient par le repli. Il ne jugerait donc PAS le rangement propre à la pratique. Il faudrait un banc neuf, avec trois preuves : une pratique qui porte son rangement ignore la catégorie des productions ; deux pratiques rangent différemment la même production et chacune garde sa note ; le premier geste copie le rangement entier et la note ne bouge pas à cet instant.

### d) Ce qui serait touché, et ce qui me paraît risqué

**Fichiers de l'application : sept.** `js/pratiques/pratique-registre.js` (une fonction qui dit le bloc d'une production pour une pratique, et que tous les lecteurs appellent), `js/pratiques/fiche-deux-blocs.js`, `js/pratiques-gestion.js`, `js/profil-etudiant-actions.js`, `js/profil-etudiant-sections-affichage.js`, `js/synthese-retroaction-data.js`, `js/partage-schemas.js`. Plus `index.html` pour les jetons anti-cache.

**Bancs : un neuf, six à retoucher.** `fiche-deux-blocs-2026-11-29` (la section de la décision 4 est à réécrire), `calcul-hybride-fiche-deux-blocs.spec.js` (essais 2 et 3), `sentinelle-standards-sans-portfolio` (un essai), `sentinelle-pdf-lit-le-calcul-unique-2026-11-29` et `sentinelle-339-ecran-categories-sans-terminale` (un cas chacun avec le rangement propre), la sentinelle du partage. Quinze fichiers de bancs posent une catégorie sur une production : ils restent valides, ils éprouvent le repli.

**Les risques, du plus lourd au plus léger** :

1. **Cinq lecteurs d'affichage lisent aujourd'hui la catégorie de la production directement** (récit, carte, panneau, PDF). En oublier un donnerait une carte ou un PDF qui range autrement que la note. Parade : aucun ne lit plus la catégorie ; tous passent par la fonction du registre, et une sentinelle interdit `.categorie === 'obligatoire'` hors du registre.
2. **La copie au premier geste.** Si elle ne prend que le cours actif et que la pratique sert deux cours, les productions de l'autre cours sortiraient de la note de cette pratique. La copie doit prendre toutes les productions du trimestre qui portent une catégorie.
3. **Le PDF et le profil lisent la pratique ACTIVE du groupe**, pas celle de la fiche ouverte. C'est déjà vrai, et c'est ce qu'il faut ; le banc neuf doit le prouver avec deux groupes.
4. **Les deux magasins** (ci-dessus) : une pratique jamais rouverte lit indéfiniment l'ancien.

### e) Une voie plus courte

Garder la catégorie sur la production, et le dire. Dans la fiche d'une pratique à deux blocs, sous le titre « Où va chaque production », une phrase nomme les autres pratiques du trimestre qui utilisent les deux blocs, et l'annonce de la décision 4 les nomme aussi. Un fichier et demi (`js/pratiques/fiche-deux-blocs.js`, `js/pratiques-gestion.js`), un banc, un texte à faire choisir par Grégoire.

**Ce que cette voie ne fait pas** : le geste change toujours la note de l'autre groupe. L'enseignant·e le sait au moment du geste, dans la fiche où le geste se fait ; rien ne le dit dans l'autre fiche, ni au profil des élèves de l'autre groupe.

### Recommandation

**La voie b (le rangement dans la pratique, avec la lecture de repli).** Mes critères : le refus de Grégoire porte sur une note qui change sans qu'on le sache, et seule la voie b retire la cause ; la voie e la signale. La voie b supprime aussi la seule écriture du lot dans des données partagées.

| Voie | Ce qu'elle coûte | Ce qu'elle laisse |
|---|---|---|
| b · le rangement dans la pratique | un lot à part : sept fichiers, un banc neuf, six bancs retouchés, un verdict WebKit | deux magasins tant qu'une pratique n'a pas été rouverte |
| e · la catégorie reste, la fiche l'annonce | quelques heures : deux fichiers, un banc, un texte à valider | le couplage entier ; une note peut encore changer dans un autre groupe |

Une réserve sur ma propre recommandation : j'ai écrit le code que la voie b défait en partie (la décision 4 d'aujourd'hui), et je n'ai aucune mesure du nombre d'installations réellement exposées. Si ce nombre est nul chez les testeurs de la cohorte 1, la voie e suffit jusqu'à ce qu'un cas se présente.

**Si la voie b est retenue, une décision revient à Grégoire** : la copie au premier geste se fait-elle en silence, ou la fiche l'annonce-t-elle (« Cette pratique a maintenant son propre rangement ») ?

## 16. La liste du PDF de l'élève (point 4)

**Le principe retenu** : la liste ne montre que ce que le calcul compte ; un résultat en brouillon n'y paraît pas.

**D'où part la proposition.** La liste des obligatoires affiche aujourd'hui, pour chaque production du bloc, la première copie non remplacée qui porte un résultat, qu'elle soit comptée ou non. La liste proposée lirait les mêmes termes que la ligne (`portfolio.blocs`) : une production que le calcul compte avec son résultat montre ce résultat ; une production que le calcul compte à 0, ou qu'il ignore, ne montre aucun résultat.

**Deux mots existent déjà dans le PDF** : « (non remis) » pour une obligatoire sans résultat, et, en notes provisoires, « (échéance : …) » après le titre. **Les mots entre crochets ci-dessous sont à choisir par Grégoire** ; j'en propose, je n'en retiens aucun.

Le corpus : Sélection A1 (80) et A2 (70) ; Obligatoires A3 (75) et A4. La ligne du bloc Sélection ne change dans aucun cas : « A1 (M, 80 %) A2 (M, 70 %) · (80 % + 70 %) ÷ 2 = 75 % × 65 % = 48,8 pts ».

### Cas 1 · Témoin (A4 évaluée, 75)

Avant et après, identiques, notes finales cochées :

> Obligatoires (2 productions) (35 %) : A3 (M, 75 %) A4 (M, 75 %)
> (75 % + 75 %) ÷ 2 = 75 % × 35 % = 26,3 pts
> Note finale = 48,8 pts + 26,3 pts = 75 %

### Cas 2 · La copie de A4 est en brouillon (évaluation non verrouillée)

| | Notes finales cochées | Notes provisoires |
|---|---|---|
| Avant, liste | A3 (M, 75 %) A4 (M, 75 %) | A3 (M, 75 %) A4 (M, 75 %) |
| Avant, ligne | (75 % + 0 %) ÷ 2 = 37,5 % × 35 % = 13,1 pts | (75 %) ÷ 1 = 75 % × 35 % = 26,3 pts |
| Après, liste | A3 (M, 75 %) A4 ([mots à choisir]) | A3 (M, 75 %) A4 ([mots à choisir]) |
| Après, ligne | inchangée | inchangée |
| Note | 61,9 % | 75 % |

Mots possibles pour A4 : « (évaluation en cours) » ; « (pas encore évaluée) » ; ou le mot existant « (non remis) », qui serait faux ici puisque la copie est remise.

⚠ À voir avant de choisir : en notes finales, ce brouillon vaut 0 et l'élève lirait « 0 % » dans la ligne pour une copie remise. Au profil, l'enseignant·e lit déjà « évaluation non verrouillée, non comptée ». Le PDF pourrait ne pas être le bon endroit pour l'apprendre : la question de fond est peut-être d'empêcher ou de signaler l'export tant qu'une obligatoire est en brouillon, notes finales cochées. Je ne tranche pas.

### Cas 3 · A4 évaluée (75), sa reprise est en brouillon (95)

| | Notes finales cochées | Notes provisoires |
|---|---|---|
| Avant, liste | A3 (M, 75 %) A4 (M, 95 %) | A3 (M, 75 %) A4 (M, 95 %) |
| Avant, ligne | (75 % + 75 %) ÷ 2 = 75 % × 35 % = 26,3 pts | la même |
| Après, liste | A3 (M, 75 %) A4 (M, 75 %) | A3 (M, 75 %) A4 (M, 75 %) |
| Après, ligne | inchangée | inchangée |
| Note | 75 % | 75 % |

Aucun mot neuf n'est nécessaire : la liste montre le résultat de la copie originale, celui que le calcul compte. Mot facultatif, à choisir : rien, ou « A4 (M, 75 % ; reprise en cours) ».

### Cas 4 · La copie de A4 porte le statut « Incomplet ; travail en cours »

| | Notes finales cochées | Notes provisoires |
|---|---|---|
| Avant, liste | A3 (M, 75 %) A4 (M, 75 %) | A3 (M, 75 %) A4 (M, 75 %) |
| Avant, ligne | (75 % + 0 %) ÷ 2 = 37,5 % × 35 % = 13,1 pts | (75 %) ÷ 1 = 75 % × 35 % = 26,3 pts |
| Après, liste | A3 (M, 75 %) A4 ([mots à choisir]) | A3 (M, 75 %) A4 ([mots à choisir]) |
| Après, ligne | inchangée | inchangée |
| Note | 61,9 % | 75 % |

Mots possibles : « (travail en cours) » ; « (incomplet ; travail en cours) », le libellé du menu de l'évaluation. Même remarque qu'au cas 2 sur le 0 en notes finales.

### Cas 5 · Un examen X1 marqué « obligatoire », hors du pool (le cours a des artefacts), évalué 80

| | Notes finales cochées | Notes provisoires |
|---|---|---|
| Avant, liste | A3 (M, 75 %) A4 (M, 75 %) | A3 (M, 75 %) A4 (M, 75 %) |
| Avant, ligne | (75 % + 75 % + 0 %) ÷ 3 = 50 % × 35 % = 17,5 pts | (75 % + 75 %) ÷ 2 = 75 % × 35 % = 26,3 pts |
| Après, liste | A3 (M, 75 %) A4 (M, 75 %) X1 ([mots à choisir]) | A3 (M, 75 %) A4 (M, 75 %) |
| Après, ligne | inchangée | inchangée |
| Note | 66,3 % | 75 % |

En notes provisoires, le calcul ne compte pas X1 : la liste proposée ne le montre pas. En notes finales, le calcul le compte à 0 alors que sa copie est évaluée à 80.

⚠ Je ne propose pas de mots pour ce cas, et je recommande de ne pas en chercher. Aucun mot ne serait vrai pour l'élève : la production est remise, évaluée, et vaut 0 à cause d'un réglage de la pratique (une marque « obligatoire » sur une production que le pool ne contient pas). C'est le cas `ART_OBL_HORS`, figé par le banc d'équivalence parce que c'est la note d'aujourd'hui. Depuis ce lot, la fiche montre cette production dans « Où va chaque production » et permet de la sortir du bloc. La décision qui revient à Grégoire est en amont du PDF : ce 0 est-il voulu ? S'il ne l'est pas, le corriger change une note existante, et c'est un arrêt à lever par lui.

### Cas voisin, pour mémoire · A4 jamais remise

Avant et après, identiques : « A4 (non remis) ». Notes finales : (75 % + 0 %) ÷ 2, note 61,9 %. Notes provisoires : (75 %) ÷ 1, note 75 %.

### Ce que la proposition coûterait à coder, une fois les mots choisis

Deux fichiers (`js/synthese-retroaction-data.js` pour la liste, la sentinelle du PDF pour la figer), et le même changement dans la carte de la note au profil, qui porte déjà ses propres mots pour le brouillon (« évaluation non verrouillée, non comptée »). La note ne bouge dans aucun cas : seule la liste change.
