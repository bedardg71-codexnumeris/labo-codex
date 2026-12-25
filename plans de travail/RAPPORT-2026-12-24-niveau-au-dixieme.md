# Rapport : le niveau s'accorde à la note au dixième (24 déc. 2026)

Branche `lot/niveau-au-dixieme-2026-12-24`, partie de `main` (1.287.0, d88272ab). PR en brouillon. Ni fusion, ni release,
ni Nouvelles. Version à choisir par Grégoire (proposée : la 1.293, « des résultats justes »).

## La décision

Grégoire, 23 déc. 2026, 20 h 26 (« gardons le dixième ») puis 20 h 28 (« oui, ok »), dans le fil « Vérifier la conformité
des calculs » : le niveau d'une note se cherche sur la note au dixième, plus sur l'entier. Le niveau est le plus haut
dont le plancher (`min`) est atteint. Elle remplace l'arrondi à l'entier du 17 sept. 2026 (#701), qui affichait un
niveau réussi devant une note de 59,5 à 59,9, un échec au dixième (#1076).

## Ce qui est codé

- `niveauDuPourcentage` (js/evaluation-calcul.js), la règle unique des trois chemins (niveau global d'une production,
  critère calculé, critère en points) : la note est ramenée au dixième par l'expression d'`arrondirNoteAuDixieme`, puis
  le niveau est le plus haut dont le plancher est atteint. Le repli « niveau le plus proche par le milieu de plage »
  est retiré : il n'a plus de cas.
- `situerPourcentageDansEchelle` (js/profil-etudiant-helpers.js), le niveau atteint au profil et dans les
  interventions : même règle. L'écart noté le 27 oct. (#1152) est fermé. Elle n'appelle plus
  `niveauAuDessusDuPlusHautSeuil` : le plus haut plancher atteint range déjà une note de 110 au plus haut niveau.
- js/pack-demo-10.js : une copie de la démo change de niveau (voir la mesure) ; son niveau et la dernière phrase de sa
  rétroaction suivent, pour que la démo affiche ce que le moteur calcule (#1335).
- Commentaires accordés dans js/echelles.js.

## Ajout du 24 déc. : la « Distribution » du Suivi

Accord de Grégoire, 24 déc. 2026, 6 h 50 (« D'accord pour la règle »), dans le fil « Assembler la version 1.288.0 » :
sa ligne « Distribution » de la performance comptait 23 personnes sur 25.

- `niveauQuiRecoit` (js/echelles.js) applique la même règle : le plus haut niveau dont le plancher est atteint par le
  pourcentage lu au dixième. Avant, le pourcentage brut devait tomber entre `min` et `max` : sur des bornes entières,
  une performance de 74,6 n'était comptée nulle part.
- Un seul appelant, mesuré par grep : `calculerDistributionPerformance` (js/tableau-bord-apercu.js), qui compte les
  personnes par niveau pour l'affichage. Aucune note, aucun indice, aucune écriture ne le lit : aucune note ne bouge.
- `niveauAuDessusDuPlusHautSeuil`, qui n'a plus d'appelant, est retirée.
- Banc neuf (niveau-sans-seuils, R.i) : sur des bornes entières, de 0 à 100 par centième, personne n'est laissé hors
  de la répartition.
- INFÉRENCE, non vérifiée : que ce trou soit la cause des deux personnes manquantes chez Grégoire. Ses données ne sont
  pas lues ici. Autre cause possible du même écart : une performance sous le plus bas plancher de l'échelle, que la
  répartition ne compte toujours pas.

## Mesure sur la démo (données fictives)

Outil jetable (non versionné) : l'ancienne fonction, extraite de `main`, et la nouvelle, jouées côte à côte.

- Balayage de 0 à 100 par centième, avec et sans le niveau « 0 », sur quatre jeux de bornes. Aucune note sans niveau.
  Les seuls changements :
  - échelles de la démo (I 0-64,99 · D 65-74,99 · M 75-84,99 · E 85-100) : 64,5 à 64,94 passe de D à I ; 74,5 à 74,94
    de M à D ; 84,5 à 84,94 de E à M ; avec le niveau « 0 », 0,05 à 0,49 passe de « 0 » à I ;
  - bornes entières (0-59 · 60-74 · 75-89 · 90-100) : 59,5 à 59,94, 74,5 à 74,94, 89,5 à 89,94 descendent d'un niveau ;
  - bornes espacées (0-50 · 60-70 · 75-89 · 90-100) : 50,5 à 59,94 et 73,5 à 74,94 descendent au niveau du bas.
  De ,95 à ,99 rien ne change : la note s'affiche déjà à la borne (59,95 s'affiche 60,0).
- Les 101 évaluations du pack : UN niveau global change. Bernache Fidèle, Artefact 6 : note 74,65 (affichée 74,7),
  niveau M devient D. Ses cinq critères sont M, M, D, M, M.
- Les 20 critères calculés du pack : aucun ne change de niveau. Aucune évaluation en points dans le pack.
- Aucune note ne bouge. Un critère calculé entre dans la note de sa production par son pourcentage exact
  (`porteeDepuisEvaluation`, `_valeurCritereEnCours`), pas par son niveau : la crainte inscrite à la revue (« le niveau
  d'un critère calculé donne sa valeur dans la note ») ne tient pas pour la note de la production.

## La note « Par standards » (cas fictif à la borne)

Mesuré le 24 déc. : deux cibles de même poids, inscrites M et E ; une copie dont le critère calculé « Français écrit »
vaut 74,5 %, enregistré M (avant) puis D (après). La note est 87,5 dans les deux cas. `NoteCibles` ne lit que
l'ensemble de cibles et les inscriptions (les deux seules clés lues, relevées par un espion) : jamais les évaluations.
Le niveau d'une cible est inscrit à la main ; il ne vient pas du niveau d'un critère d'une copie.

Reste lu ailleurs, sans effet sur une note : le niveau ENREGISTRÉ d'un critère calculé (`niveauSelectionne`) nourrit
l'IPB par critère, les moyennes par critère du profil, les forces et défis. Un critère calculé entre 74,5 et 74,9 y
vaudra D au lieu de M une fois la copie rouverte et enregistrée.

## Ce qui n'est PAS joué

- Safari du Mac, iPad, la suite Playwright entière.

## Source et stock

Le lot tarit la source. Le stock reste : une évaluation déjà enregistrée garde son `niveauFinal` et les niveaux de ses
critères jusqu'à ce qu'on la rouvre et l'enregistre. Rien n'est réécrit d'office. A2025 et H2026 ne sont pas touchés.

## Suppositions prises (à confirmer par Grégoire)

1. Sous le plus bas plancher (une échelle qui commence à 40, devant 12) : `niveauDuPourcentage` rend le niveau le plus
   bas, pour ne jamais imprimer « -- » (#702) ; le profil (`situerPourcentageDansEchelle`) ne rend aucun niveau,
   comme avant.
2. Entre deux plages espacées (72 entre « 60-70 » et « 75-89 ») : le niveau du bas, partout. Avant : le plus proche
   pour une copie (74 donnait le niveau du haut), aucun niveau au profil (« hors échelle »).
3. Un niveau sans aucun seuil (ajouté en vue simple) ne reçoit aucune note.
4. Avec le niveau « 0 » (de 0 à 0), une note de 0,1 à 0,4 se lit I ; seule une note de 0,0 donne « 0 ».
5. La copie de la démo est accordée (niveau D, « Le niveau global de cette production est : D. »).

## Trouvailles inscrites, hors lot

- Reprise ciblée plafonnée (`plafondNoteCiblee`) : la note est ramenée au `max` du niveau plafond. Sur des bornes en
  « ,99 », 74,99 s'affiche 75,0 et se lit M alors que le plafond est D. Vrai avant ce lot (l'arrondi à l'entier
  donnait aussi M), inchangé.
- L'étape « Pourcentages » de la fiche d'une échelle signale encore un trou ou un chevauchement. Ils ne laissent plus
  aucune note sans niveau ; l'étape ne juge plus que la saisie.

## Vérifié

- Vitest entier : 15 399 essais verts. Onze fichiers de bancs accordés ; essais neufs dans
  `sentinelle-701-ce-que-l-eleve-lit-apres-le-calcul.test.js` (parité avec `arrondirNoteAuDixieme` de 0 à 100 par
  millième, aucun trou sur trois jeux de bornes, bruit flottant, sous le plus bas plancher, niveau sans seuils,
  niveau « 0 »).
- Chromium, huit fichiers qui touchent la règle : 84 essais verts sur 85. Le rouge (registre-longitudinal-915, R5,
  quatre pixels) est rouge aussi sur `main` sans le lot.
