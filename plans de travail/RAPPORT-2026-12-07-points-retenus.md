# Rapport du 7 déc. 2026 : en points, les résultats retenus comptent selon leurs points

Session de Claude Code dans le nuage, branche `lot/points-retenus-2026-12-07`, partie de `origin/main` (`f13567d70`, la 1.267.0). Décision de Grégoire du 4 déc. 2026, 19 h 01 (recommandation acceptée telle quelle). Consigne : `claude/consigne-2026-12-07-resultats-retenus-en-points.md`. Rien n'est parti en ligne : aucun push sur `main`, une demande de fusion en brouillon.

## 1. Mesuré

- Sur `origin/main`, Vitest entier (lancé depuis `tests/`) : 1 022 fichiers, 13 843 essais, tous verts.
- Le calcul unique (`calculerNoteDeuxBlocs`, `js/pratiques/pratique-registre.js`) faisait, à l'étape 4, la moyenne simple des notes retenues du bloc Sélection. Le tri des « meilleures » lit déjà le pourcentage (`_retenirSelonLaRegle`).
- `lireModeleDeuxBlocs` reçoit toujours la `configuration` entière de la pratique (`obtenirConfigPratiqueActive`, l'instance `PratiquePANStandards`, le tableau de notation, le profil). Le champ `inscription` y est donc lisible sans rien changer aux appelants.
- Les lecteurs de la note. Tous passent par le calcul unique : le tableau de notation et la vue simple (`simulerIndices`), la fiche, le profil (`calculerDetailsNoteFinale`), l'export, le PDF (`portfolio.blocs`). Trois lecteurs montraient la décomposition du bloc Sélection à parts égales :
  - `_decrireBlocsDuCalcul` (`js/profil-etudiant-actions.js`) : il écrivait des termes à poids 1 et divisait par le nombre de retenues. La carte de la note et le PDF lisent cette ligne. **Corrigé** : il lit maintenant les termes du calcul.
  - la carte « Méthodologie de calcul » de la section Mobilisation (`js/profil-etudiant-sections-affichage.js`) : elle refaisait sa propre moyenne simple, « Indice P = … ». Trouvée par la relecture croisée. En points, elle aurait dit 80 % là où le calcul dit 68. **Corrigé**, en points seulement.
  - la ligne « Calcul de l'indice P » du panneau des habiletés : elle refait aussi une moyenne simple, mais ne s'écrit que si cette moyenne redonne celle du calcul. En points, elle se tait. Laissée telle quelle (issue 3 : commentée, sans conséquence observable).
- Une production en points sans points lisibles (pondération vide, nulle ou illisible). Aujourd'hui, elle compte à parts égales avec les autres retenues. Ce comportement est gardé : si une seule retenue n'a pas de points lisibles, tout le bloc compte à parts égales, comme avant (banc A2). ⚠ Ce n'est pas la règle de la cumulative, où une pondération vide vaut 1 et une pondération de 0 vaut 0. La note bouge donc d'un coup le jour où l'enseignant·e donne ses points à la production.

## 2. Fait

- `lireModeleDeuxBlocs` marque le bloc Sélection `enPoints: true` quand `configuration.inscription === 'points'`. Sans cette marque, le modèle reste celui d'avant, champ pour champ.
- `_moyenneDuBlocSelection` calcule les points obtenus sur les points possibles des retenues. Concrètement : la somme des pourcentages pondérés par les points, dans l'ordre des retenues, puis une seule division. Deux replis gardent l'expression d'avant, au bit près :
  - des points tous égaux (une seule retenue comprise) ;
  - une retenue sans points lisibles.
- Rien d'autre ne change à l'étape 4 : son ordre d'opérations reste celui que fige le banc.
- `blocs.selection` porte maintenant `repartition`, `termes` et `denominateur`, comme le bloc Obligatoires. `_decrireBlocsDuCalcul` les lit : en points, la ligne dit « (100 % × 10 + 60 % × 40) ÷ 50 = 68 % ».
- La carte « Méthodologie de calcul » dit la moyenne du calcul en points. Hors points, elle garde sa moyenne simple, sans changement.
- La phrase de la vue simple sous les choix de sélection disait le contraire de la règle. Elle est remplacée par un **mot proposé** (section 8).
- Deux commentaires périmés de `js/vue-simple.js` sont mis à jour.
- `index.html` : seuls les jetons `?v=` des quatre fichiers touchés changent (`20261206c`, le jour du build que la sentinelle anti-cache attend).
- Le cliquet de complexité : `genererSectionMobilisationEngagement` passe de 59 à 58, et la liste figée suit.
- Aucune donnée n'est réécrite : la note se recalcule à la lecture.
- Fichiers interdits : aucun n'est touché (`evaluation-jetons.js`, `pratiques-gestion.js`, `vue-simple-donnees.js`, orthopédagogie, `accompagnement*`, `pack-demo-10.js`, zones protégées).

## 3. Le banc d'écart et ses chiffres

Fichier : `tests/unit/banc-ecart-points-retenus-2026-12-07.test.js`, 21 essais. Chaque valeur attendue est calculée à la main.

| Cas | Avant | Après |
|---|---|---|
| Exemple de Grégoire, en points, 2 meilleures : 10/10 et 24/40 | 80 | **68** (34 sur 50) |
| Même pratique, « les plus récentes », 2 : 24/40 et 10/20 | 55 | **56,67** (34 sur 60) |
| Même pratique en niveaux | 80 | 80 |
| Points tous égaux, 3 règles × N de 1 à 6, notes irrégulières | = | = au bit |
| Une seule retenue, points inégaux | = | = au bit |
| Niveaux, pondérations inégales | moyenne simple | moyenne simple |
| Deux blocs en points : le bloc Obligatoires (parts égales, pondération ; provisoire, finale) | = | = au bit ; Sélection 80 → 68 |
| Cumulative en points | 44 sur 70 → 63 | 63 |
| Retenue sans points lisibles (`''`, `null`, `undefined`, `0`, `'abc'`) | 80 | 80 |
| Le tri des retenues, en points et en niveaux | — | identique |
| Vrai moteur (vue simple, tableau) : Alice | 80 | **68** ; carte « Méthodologie » « Indice P = 68 % » |

Le vrai moteur est la partie B du banc : la pratique est bâtie par la vue simple et les résultats inscrits par le tableau. Dans le cas de Boréal, deux retenues à 100 % pèsent 40 et 20 points : la note reste 100, aucun écart.

## 4. Les bancs d'équivalence

- `banc-equivalence-calcul-hybride-2026-11-28` et `banc-equivalence-cumulative-2026-12-04` restent verts, sans retouche. Aucun de leurs cas ne porte `inscription` : aucun ne pouvait rougir.
- Les comptes de la consigne (213 et 96) sont ceux des cas de la matrice. Les fichiers comptent 221 et 109 essais : leurs essais « ce que les constantes établissent » s'ajoutent aux cas.

Deux essais existants attendaient les parts égales. Ils changent, comme la décision le veut :
- `vue-simple-points-vrai-calcul.test.js`, section 3 : 75 → 70 et 35 → 31. Le titre et le journal des break-tests le disent.
- `integration/vue-simple-points.spec.js` : les mêmes deux nombres, et la phrase proposée.

`vue-simple-trois-familles.test.js` (D13) attend maintenant la phrase proposée.

## 5. Essais et break-tests

- Vitest entier, depuis `tests/` : 1 023 fichiers, 13 864 essais, tous verts.
- Sous Chromium (`playwright.chromium.config.js`), un fichier à la fois, tous verts :
  - `vue-simple-points` (14) ;
  - `vue-simple-trois-familles` (9) ;
  - `calcul-hybride-fiche-deux-blocs` ;
  - `profil-r5-lignes-de-calcul-standards` ;
  - `profil-896-obligatoires-brouillon-hybride` ;
  - `fiches-notation-ponderation-vide-2026-12-04` ;
  - `fiche-complete-2026-12-02` ;
  - `profil-etudiant-rendu` ;
  - `profil-921-note-de-session-sommative` ;
  - `profil-871-completion-fraction`.

  Un seul rouge pendant le lot : `vue-simple-points` attendait 75, l'ancienne règle. Il est corrigé (section 4).
- Break-tests : chaque sabotage est défait ensuite et le fichier comparé à sa copie (`cmp`).

| Sabotage | Rouges |
|---|---|
| P1. La marque `enPoints` n'est jamais posée | 12 |
| P2. La moyenne en points redevient simple | 11 |
| P3. Le repli « points égaux » est retiré (toujours la forme pondérée) | 2 (le dernier bit) |
| P4. Le tri pèse une production de 40 points × 40 | 4 |
| P5. La ligne de la carte et du PDF reprend les parts égales | 1 |
| P6. La carte « Méthodologie » refait la moyenne simple | 1 |

## 6. L'assistant de pratique (`js/wizard-pratique-v2.js`)

Mesuré, rien n'a été changé. Dans la branche du cumul, l'assistant offre déjà l'inscription « En points » à côté de « Je retiens les meilleurs » ou « les plus récents ». Aucune condition ne les sépare (`_champsDesReglagesDuCumul`) : la combinaison était offerte avant que la règle existe. **Recommandation** : rien à retirer ni à ajouter, puisque la règle est maintenant celle que la décision du 4 déc. attendait. L'assistant n'affiche aucune phrase sur les parts égales.

## 7. La relecture croisée

Un sous-agent neuf, qui n'avait pas vu le travail, a relu le diff entier contre la consigne. Il a relancé Vitest en entier, tout vert. Ses constats et ce que j'en ai fait :

1. La phrase de la vue simple (« chaque résultat retenu compte autant que les autres, quel que soit le nombre de points ») contredisait la règle. → Remplacée par un mot proposé ; les deux essais qui la figeaient suivent.
2. La carte « Méthodologie de calcul » refaisait sa moyenne simple : elle aurait montré 80 % au lieu de 68. → Corrigée en points, avec un essai (P6).
3. Le PDF de l'élève, pour un hybride à deux blocs en points, change de forme : la ligne du bloc Sélection dit « × points » et divise par leur somme. → C'est un texte que l'élève reçoit : **arrêt nommé**, section 8. La forme existe déjà pour le bloc Obligatoires « selon la pondération », dont le code dit que les mots reviennent à Grégoire. Le PDF ne montre cette ligne qu'en hybride à deux blocs, pas pour la pratique simple de la vue simple.
4. La ligne « Calcul de l'indice P » du panneau se tait en points. → Gardé (section 1).
5. Le repli sans points ne suit pas la règle de la cumulative. → Dit en section 1.
6. Le commentaire de la ligne du total des points était périmé. → Commentaire réécrit. La ligne reste cachée quand la pratique retient : seules les retenues comptent.
7. Les comptes des bancs d'équivalence. → Expliqués en section 4.

## 8. Les mots, et la ligne de Nouvelles

Le texte que lit l'enseignant·e, sous les choix de sélection de la vue simple (« Choisir l'hybride ») :

> MOT PROPOSÉ 2026-12-07, **validé par Grégoire le 7 déc. 2026, 15 h 45** : « Quand tu retiens des résultats, chaque résultat retenu compte selon les points de sa production. »

Grégoire a aussi joué les trois gestes de la section 10 sur l'aperçu (7 déc., 15 h 44) : « Ça fonctionne ».

Il remplace « Quand tu retiens des résultats, chaque résultat retenu compte autant que les autres, quel que soit le nombre de points de sa production. »

**Arrêt nommé, le PDF de l'élève.** Dans un hybride à deux blocs en points, la ligne du bloc Sélection prend la forme déjà employée pour le bloc Obligatoires selon la pondération : « (100 % × 10 + 60 % × 40) ÷ 50 = 68 % × 60 % = 40,8 pts ». Aucun mot neuf, seulement les poids et leur somme. L'autre forme aurait affiché une addition fausse, « (100 % + 60 %) ÷ 2 = 68 % ». Si Grégoire veut une autre forme, elle se change à un seul endroit, `formaterCalcul` (`js/synthese-retroaction-rendu.js`), et vaut alors aussi pour le bloc Obligatoires.

Ligne de Nouvelles proposée, non écrite dans `js/changelog-data.js` :

> MOT PROPOSÉ 2026-12-07 : « Dans une pratique en points qui retient certains résultats, les résultats retenus comptent maintenant selon leurs points : 10 sur 10 et 24 sur 40 donnent 34 sur 50, soit 68 %. Les meilleurs résultats se choisissent toujours selon leur pourcentage. »

## 9. Suppositions nommées

- « En points » se lit seulement sur `configuration.inscription === 'points'`. Le tableau ajoute une condition de famille (SOM ou STD), mais seule une pratique « standards » atteint `lireModeleDeuxBlocs` pour sa note. La cumulative a son propre modèle, sans bloc Sélection.
- Les points d'une production sont sa pondération plus grande que 0 : la règle de `pointsDeLaProduction`, recopiée dans le registre (`_pointsDuCalcul`). Le registre ne dépend pas du tableau. Une copie de la règle à deux endroits, à réunir si l'un des deux change.
- Le repli « points tous égaux » garde l'expression d'avant pour que la note ne bouge pas au dernier bit. L'écart serait invisible à l'arrondi, mais la consigne demande « aucun écart ».
- Les pratiques hybrides en points qui retiennent déjà des résultats voient leur note bouger à la prochaine lecture. C'est voulu (consigne). Rien n'est écrit dans leurs données.

## 10. Gestes pour Grégoire, sur l'aperçu (Chrome sur l'iPad, dans un espace vide)

Chacun a d'abord été joué sous Chromium (`integration/vue-simple-points.spec.js`, essai « avec sélection »).

1. Vue simple, une classe, « Hybride ». Coche « Je retiens les meilleurs résultats », nombre 2, puis crée la pratique. Lis la phrase proposée sous les choix.
2. Ajoute trois productions de 20, 30 et 50 points. Inscris 20, 15 et 10 pour un·e élève. La note dit **70** (35 points sur 50) ; avant, elle disait 75. Les deux premières cases sont pleines, la troisième est en contour.
3. Dans « Pratique », règle « les plus récents », 2 : la note dit **31** (25 points sur 80) ; avant, elle disait 35.
