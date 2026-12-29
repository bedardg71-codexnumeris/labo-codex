# Consigne de codage : le graphique polaire du profil de l'élève

29 déc. 2026. Grégoire, 10 h 30 : « Continue comme prévu » (en brouillon, dans l'ordre convenu). **Ni version, ni
fusion, ni mise en ligne approuvées.** Base : la branche du graphique de la comparaison, dont ce lot reprend
`js/graphique-polaire.js` ; ne pas commencer avant que ce module soit poussé. PR à part, en brouillon. Opus 5.6.

Esquisse qui fait foi pour l'apparence : https://claude.ai/artifact/YCmeHDitJKSYp2YGriyT6X, première carte.
Avec douze cibles et le choix des rayons et la distance du § 2 : https://claude.ai/artifact/5RjSQNheXkFLqTWy8fwfp1. C'est cet aperçu
qui prime. « Ça fonctionne bien » (Grégoire, 10 h 37).

Les points marqués [S] sont des suppositions : les porter au rapport, numérotées, pour que Grégoire les valide.

## 1. Ce que le lot livre

Dans le profil, onglet « Forces et défis », au-dessus des listes (`js/profil-forces-defis.js`) [S] : un rayon par critère,
objectif ou cible, un seul contour, deux cercles pour les deux seuils.

- **Source unique** : la lecture que l'onglet a déjà (`lireObjetSuivi`), donc le niveau retenu (dernier niveau lu ; en
  cibles, celui de la pratique). Jamais une moyenne : les barres de moyenne de cet onglet ont été retirées en 1.278.
- Sous chaque nom, le niveau retenu. Les listes existantes, inchangées, sont l'équivalent textuel : pas de tableau neuf.
- Ordre des rayons : celui de la lecture, fixe d'un élève à l'autre, jamais trié par état.
- Un critère que le dépistage ne lit pas (#740) garde son rayon, comme il garde sa ligne.

## 2. Des échelles différentes chez un même élève

C'était le point ouvert : un même cercle ne pouvait pas valoir pour deux échelles. Réglé ainsi [S] : **la distance dit la
place du niveau devant les deux seuils de SA PROPRE échelle**, et non une valeur. Les cercles valent donc pour tous.

- Cercle de réussite à 1/2 du rayon, cercle de maîtrise à 3/4, bord à 1.
- Niveaux de l'échelle rangés par `ordonnerNiveauxParPlage` et comptés à partir de 0 ; `s` = place du seuil de réussite,
  `m` = place du seuil de maîtrise, `d` = place du dernier niveau, `r` = place du niveau retenu.
  - En défi (`r < s`) : 1/2 × (r + 1) / (s + 1). Le niveau le plus bas n'est jamais au centre.
  - En progression (`s ≤ r < m`) : 1/2 + 1/4 × (r − s) / (m − s).
  - En force (`r ≥ m`) : 3/4 + 1/4 × (r − m) / (d − m) ; si `d = m`, 3/4.
- L'état ne se recalcule pas : c'est `objet.etat`. Un banc vérifie que la distance tombe toujours dans sa zone.
- Obtenir les places sans changer ce que rend `ObjetSuivi` pour ses autres lecteurs ; aucune règle de calcul touchée.
- La phrase d'aide le dit : « La distance montre la place du niveau devant tes deux seuils, pas une note. »

L'esquisse espaçait les cinq niveaux également ; ici, seuls les niveaux sous la réussite bougent un peu.

## 3. L'axe interrompu et les petits nombres

- `sansRepere` : aucun point, aucun trait vers ses voisins, jamais zéro. Sous le nom, la raison en deux ou trois mots.
- Moins de trois rayons avec un point : pas de graphique, les listes suffisent. Plus de douze rayons : non plus [S].
- Quand l'onglet n'a ni critère ni niveau lu, rien de neuf ne paraît.

## 3 bis. Choisir les rayons

Tranché par Grégoire, 10 h 40 : on compte les traces (« L'idée des traces est bonne »). Trois choix, au-dessus du
graphique : « Toutes » (à l'ouverture ; « Tous » pour des critères), « Avec un niveau », « Avec au moins deux traces ».

- Une trace : production, observation ou conversation, même sans niveau, non annulée : la somme de `objet.traces`.
- Le compte se fait par élève. Une observation ne porte aucune occasion commune au groupe : ne pas en compter.
- Une cible à deux traces sans niveau paraît avec un axe interrompu et « Sans niveau, 3 traces » sous son nom.
- Toujours dire ce qui est caché : « 9 cibles affichées sur 12. 3 sont cachées par ton choix. » Les listes de l'onglet
  montrent toujours tout. Le choix dure le temps de la visite [S].
- Un choix qui laisse moins de trois points : pas de graphique, une phrase le dit et le choix reste offert.
- Douze cibles sont le cas réel de Grégoire cet hiver : douze rayons lisibles à 820 px.
- Pas de tableau à côté du graphique (« redondante », Grégoire, 10 h 40) : il prend toute la largeur.

## 4. Bornes

- Écran de l'enseignant·e seulement : ni rapport, ni PDF, ni document remis à l'élève.
- Un seul élève : aucun contour de groupe ni de moyenne, aucun classement.
- Aucune écriture. Les notes, la RàI et le dépistage ne changent pas.
- Hors du lot : l'évolution dans le temps (l'onglet des critères la montre déjà).

## 5. Critères de réussite

1. Une échelle de cinq niveaux : chaque niveau à la distance attendue.
2. Deux copies sous deux échelles différentes (cinq et quatre niveaux) : deux points au même seuil sont sur le même cercle.
3. Seuils sur un même niveau ; maîtrise au dernier niveau ; réussite au premier niveau : aucune division par zéro.
4. Un critère pas encore évalué, une échelle sans seuils, une échelle à un seul seuil : axe interrompu, raison dite.
5. Deux critères situés, puis treize critères : pas de graphique, listes intactes.
6. Une pratique par cibles ; une par objectifs.
7. Les listes de l'onglet sont identiques à celles d'avant ; stockage inchangé.
8. Le mode anonymisé ne laisse paraître ni nom ni DA ; un critère nommé `<img src=x onerror=…>` s'affiche tel quel.
9. Le rapport de l'élève est identique, octet pour octet.
10. Les trois choix, dont une cible à deux traces sans niveau ; une trace annulée ne compte pas ; le compte des cachées.
11. 820 et 1180 px, clair et sombre : ni débordement, ni étiquette coupée ; `aria-label` qui résume.

Chaque banc neuf vu rouge avant d'être cru. Chromium et WebKit. Au rapport : les mots de l'écran, numérotés, à valider.
