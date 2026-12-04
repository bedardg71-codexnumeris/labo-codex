# Rapport — la cumulative entre dans le calcul unique à deux blocs (second temps)

**Une note a-t-elle bougé ? Non.** Preuve : le banc d'équivalence de la cumulative (96 cas, dix élèves fictifs chacun, constantes écrites une fois depuis le code d'avant et jamais retouchées) et le banc d'équivalence de l'hybride (213 cas) sont verts sur le calcul unique, au dernier bit.

**Aucun arrêt.** Aucun texte reçu par l'étudiant·e ne change, aucune donnée enregistrée n'est réécrite, rien n'est supprimé, aucun fichier interdit n'est touché.

- **Branche** : `lot/cumulative-calcul-unique-2026-12-04`, **partie de `origin/main` (`d6bdb485d`)**. `lot/points-i-2026-12-02` ne contenait pas ce commit, ni à l'ouverture ni à la seconde mesure faite avant le premier commit : le mandat prévoyait ce repli.
- **Rien en ligne** : pas de fusion vers `main`, ni bump ni changelog. Demande de fusion en brouillon : #84 (https://github.com/bedardg71-codexnumeris/labo-codex/pull/84). Aperçu : https://deploy-preview-84--codexnumeris-051225.netlify.app
- Mandat : décision de Grégoire du 28 nov. 2026. Premier temps : `RAPPORT-2026-11-28-calcul-hybride-unique.md` et `RAPPORT-2026-11-29-calcul-hybride-unique-reprise.md`.

## 1. Ce que le calcul unique fait de la cumulative

La cumulative passe par la même porte que l'hybride : `calculerNoteDeuxBlocs(modele, entrees)` (`js/pratiques/pratique-registre.js`). Son modèle est fixe, rendu par `lireModeleCumulatif()` :

| Réglage du modèle | Valeur | Ce que ça veut dire |
|---|---|---|
| `rangement` | `tout` | toutes les productions du cours vont dans le bloc Obligatoires |
| `selection` | `null` | aucun bloc Sélection : rien n'est retenu ni écarté |
| `obligatoires.repartition` | `ponderation-stricte` | chaque copie au poids de la pondération de sa production, sans repli sur les parts égales |
| `obligatoires.nonRemise` | `ignoree` | une production sans copie reste hors de la moyenne |

Le poids d'une production (`poidsStrictDeLaProduction`) garde la règle E1 du 28 oct. : une pondération de 0 vaut 0 (le formatif reste hors de la note) ; une pondération absente, illisible ou une production introuvable vaut 1.

`PratiqueSommative.calculerDetailsPerformance(da)` donne au calcul les copies de l'élève qui entrent dans la note (la règle unique du registre, inchangée) et les productions du cours, puis rend l'indice et les `termes` : ce que le calcul a additionné, copie par copie, avec son poids. Le récit (`decrireCalcul`) et le verrou de la pratique configurable (`_appliquerVerrousSommatifs`) lisent ces termes.

**Fait établi** : le modèle ne dépend d'aucun réglage enregistré. `lireModeleDeuxBlocs` ne rend jamais la répartition stricte ni le rangement « tout », même si une configuration les écrivait (essai A4).

## 2. Ce qui a été retiré

- La somme et la division de `PratiqueSommative.calculerPerformance` (l'ancien calcul).
- `PratiqueSommative._ponderationDe` : la règle du poids vit au registre, à un seul endroit.
- Dans le récit : le second filtrage des copies et la relecture des pondérations (un miroir du calcul).
- Dans le verrou : la relecture du stock et son propre filtrage des copies (un second miroir).

**Ce qui reste, et pourquoi** : le verrou lui-même reste à la pratique configurable, comme la conformité des standards reste à l'appelant de l'hybride. Le calcul rend la moyenne, la pratique la plafonne.

**Les lecteurs** (profil, tableau de notation, PDF de synthèse) : mesuré, ils lisent la note par `simulerIndices` et le récit par `decrireCalcul`. Les deux sont figés au bit près par le banc. Aucun n'a été modifié et aucun de leurs textes ne change.

## 3. Source ou stock

**Ni l'un ni l'autre n'est écrit.** Le lot change la façon de lire, au moment du calcul. Aucune pratique, production ou évaluation enregistrée n'est touchée, et aucune migration n'existe. L'indice stocké (`indicesCP`) est recalculé comme avant et porte le même chiffre (champ `stocke` du banc).

## 4. Les essais

| Essai | Résultat |
|---|---|
| Vitest entier, depuis `tests/` | 13 746 verts sur 13 746 (1 016 fichiers) |
| Banc d'équivalence de la cumulative | 109 essais verts, dont les 96 cas |
| Banc d'équivalence de l'hybride | 221 essais verts, dont les 213 cas |
| Essai neuf du lot (`cumulative-calcul-unique-2026-12-04.test.js`) | 15 verts |
| Chromium (`--trace off`) | 17 bancs, 169 essais : 156 verts, 2 rouges de plateforme, 11 sautés (captures d'écran sur demande). Détail plus bas |

**Chromium, le détail.** Les quatre bancs nommés au mandat sont verts : `vue-simple` (61 sur 61), `vue-simple-points`, `calcul-hybride-fiche-deux-blocs`, `tableau-de-notation-1`. S'y ajoutent treize bancs qui affichent une note cumulative (profil, Comparateur, synthèse, export, copie non recevable).

- **Deux rouges, de plateforme** : `vue-simple-modeles-actuels-epingles` compare l'écran à une référence épinglée sur le Mac. Les seuls écarts mesurés sont une largeur en pixels et « Ctrl+Z » au lieu de « ⌘Z ». Aucune note n'y diffère. Inférence, non mesurée ici : il serait rouge de la même façon sur `main` sous ce Chromium.
- **Un essai a suivi** : `profil-921`, troisième essai. Il simule un moteur qui diverge en remplaçant `calculerPerformance` ; la note se lit maintenant par `calculerDetailsPerformance`, et l'essai remplace celle-ci. Ce qu'il éprouve ne change pas (la ligne de calcul se tait quand elle ne retrouve pas la note du moteur).

**Break-tests** : le banc d'équivalence avait ses 13 retouches au temps 1 (toutes rouges, sur le code d'avant). Sur le code neuf, 12 retouches de plus, journal en fin de l'essai neuf : toutes font rougir au moins un banc. Deux sont rouges d'un seul côté, et c'est attendu :

- « le modèle compte la non-remise » : seul l'essai neuf rougit. La cumulative appelle le calcul en notes provisoires, donc ce réglage n'y est jamais lu.
- « × 0,01 au lieu de ÷ 100 » : seul le banc d'équivalence rougit (28 cas), au dernier bit.

Deux essais existants ont suivi le déplacement, sans changer ce qu'ils éprouvent : une sentinelle qui lisait la ligne de somme dans l'ancien fichier, et un harnais qui montait la cumulative sans le registre.

**Limite à dire** : Chromium n'est pas Safari. Le verdict WebKit du Mac n'a pas été pris ici.

## 5. Ce que j'ai supposé

1. **« Derrière la même porte »** = la même fonction `calculerNoteDeuxBlocs`. La cumulative a son propre lecteur de modèle (`lireModeleCumulatif`) plutôt qu'une branche dans `lireModeleDeuxBlocs` : ce dernier lit une configuration, et la cumulative n'en lit aucune.
2. **Les notes finales ne s'y lisent pas** (`estFinale: false`), parce que la cumulative d'avant ignorait une production sans copie, cochées ou non. C'est la décision 3 du mandat (« sans reprise », stricte) lue avec la décision 2 (la note ne bouge pas).
3. **La note passe encore par l'indice** (÷ 100, puis × 100 dans le récit). C'est une contrainte du bit près, pas un choix : le retirer bouge 28 cas au dernier chiffre.
4. **Les jetons de cache** des trois scripts retouchés ont été changés dans `index.html` (`?v=20261204…`). Sans cela, un navigateur qui garde l'ancien registre et reçoit la cumulative neuve n'aurait plus de note cumulative du tout. Ce n'est pas un bump de version.
5. Les temps 2 et 3 sont dans le même commit : la somme ne pouvait pas rester à côté du calcul unique sans être du code mort. La preuve d'équivalence précède le retrait dans les faits (bancs verts avant le commit), pas dans l'historique.

## 6. Une retouche faite puis défaite, et une trouvaille

J'avais fait suivre le récit par la marque « plein / contour » du tableau de notation. Mesuré sous le vrai moteur : une reprise encore en brouillon s'affichait alors « compte », alors que c'est l'originale qui compte. **Retouche défaite** : `js/tableau-notation.js` est identique à `main`.

**Trouvaille, nommée et laissée** (issue 3, sans commentaire au code faute d'y toucher) : pour une production sans pondération, la note compte la copie au poids 1 alors que le tableau la marque en contour. L'écart existait avant le lot. Pas d'entrée au BACKLOG : aucun symptôme vécu.

## 7. Ce que le lot rend possible, sans l'offrir à l'écran

Mesuré dans l'essai neuf (section D), non promis :

- **Possible dans le calcul** : une cumulative où un travail non remis vaut 0 une fois les notes finales cochées. Le calcul le fait si le modèle dit `nonRemise: 'zero'` (68 en provisoire, 34 en finale sur l'exemple). Aucune pratique ne peut le porter aujourd'hui.
- **Pas encore possible** : « en points, retenir certains résultats ». Le rangement « tout » ne nourrit aucun bloc Sélection.
- **Mesure qui nuance** : en rangeant par catégorie, les deux blocs se combinent déjà, mais la Sélection fait une moyenne simple. Une production de 10 points y pèse autant qu'une de 40. Une sélection « en points » demanderait donc une décision pédagogique (que veut dire retenir, quand les poids diffèrent ?) avant toute ligne de code.

## Gestes pour Grégoire

Sur l'aperçu, Chrome sur iPad, **espace vide ou démo, jamais tes vraies données**. Comparer avec l'app en ligne (1.265.0) ouverte dans un second onglet, sur la même démo.

1. Charge la démo, choisis un groupe en pratique cumulative, ouvre le profil d'un·e étudiant·e : la note de session et la ligne de calcul sont-elles les mêmes dans les deux onglets ?
2. Même groupe, tableau de notation : la dernière colonne (la note) est-elle la même pour chaque rangée ?
3. Même étudiant·e, PDF de synthèse : la note et son récit sont-ils les mêmes ?

Un seul écart sur l'un des trois = le lot ne part pas.
