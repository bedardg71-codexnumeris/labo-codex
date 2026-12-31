# Rapport : la RàI lit les cibles en « Par standards » (dépistage, lot 3)

30 déc. 2026. Consigne : `CONSIGNE-2026-12-29-lot-3-rai-lit-les-cibles.md`. Branche `lot/rai-lit-les-cibles`, partie de
`lot/profil-selon-la-famille` (PR 385, #1420). Version visée : 1.315. Fusion et mise en ligne non approuvées. Fiche #1421.

## Ce qui change (« Par standards » seulement)

| N° | Après |
|---|---|
| 1 | Une cible peut être cochée « Cible essentielle ». La marque suit l'éditeur, la vue simple, l'export, l'import et la copie |
| 2 | La RàI lit les seuils de l'échelle de la pratique (`reperesDeLaRai`), non ceux des copies. Sans seuil : la note de passage |
| 3 | La note lue est celle des cibles ; en attente, la note provisoire à partir de trois cibles évaluées |
| 4 | Difficulté persistante : au moins deux des trois derniers niveaux d'une cible sous le seuil, à deux dates |
| 5 | Niveau 3 : note sous le seuil et difficulté persistante sur une cible essentielle (sans cible cochée, toutes comptent) |
| 6 | Non-participation : aucune production remise et aucun niveau inscrit |
| 7 | La carte, la cible d'intervention, la liste, les filtres et le réglage des seuils lisent la même fonction |

Aucune note ne change, aucune donnée n'est réécrite : tout se calcule à la lecture. Hybride et cumulative : rien ne change.

## La démo, dix élèves fictifs

Une inscription par cible, donc aucune difficulté persistante ; l'échelle n'a pas de seuil, la ligne est 60. Avant : dix « En attente ».

| Élève | Note lue | Niveau RàI | Profil |
|---|---|---|---|
| 9700001 | 66,7, provisoire, 4 cibles de 5 | 1 | Défi spécifique (La rédaction) |
| 9700002, 9700003, 9700009 | 77,5 ; 95 ; 81,3 | 1 | Stable |
| 9700005, 9700007, 9700008 | 65 ; 71,3 ; 66,3 | 1 | Défi spécifique |
| 9700004, 9700006, 9700010 | 55 ; 42,5 ; 53,8 | 2 | Difficulté émergente |

## Décisions prises au codage, à confirmer

- Deux niveaux seulement, tous deux sous le seuil : « les deux derniers niveaux » ; trois sur trois : « les trois derniers niveaux ».
- Une difficulté persistante est nommée aussi au niveau 2, quand la cible n'est pas essentielle.
- Une note sous le seuil n'est jamais « Stable » : elle est « Difficulté émergente » et la cible la plus basse est nommée.
- Une note non calculable affiche son motif au lieu du compte des cibles.
- La liste montre le profil d'apprentissage avec le niveau, même sans présences saisies, comme la carte.
- La carte d'accueil des notes à regarder ne voit que les notes définitives ; la note provisoire n'est lue que par la RàI.
- L'aide ne paraît qu'une fois, au-dessus de la liste des cibles.
- Trois textes d'aide disent la règle en une phrase.

## Preuves

- Vitest : banc neuf `rai-lit-les-cibles-2026-12-30`. Quatorze défauts introduits exprès : treize rouges (un après l'ajout d'un essai) ; le
  quatorzième retire une garde sans effet possible, le moteur ne rendant pas de note provisoire quand la note est définitive.
- Témoin dans la démo : hybride et cumulative, notes, niveaux, profils et motifs identiques avant et après.
- Navigateur : banc neuf de deux essais, Chromium et WebKit Linux, 1180 et 820 px, clair et sombre (difficulté persistante et niveau 3 joués avec
  des inscriptions fictives). Voisins : 150 verts sous Chromium, 99 sous WebKit Linux.
- Captures : dossier du projet, `depistage/lot-3/`.

## Vu, inscrit, non corrigé

- Les couleurs de P (liste, Aperçu) lisent encore l'échelle des copies. En « Par standards », une note peut donc être colorée comme basse alors que la
  RàI, qui lit l'échelle de la pratique, dit niveau 1. L'élargissement est à décider avec Grégoire.
- « Suivi régulier en classe » (niveau 1) suggère une action. Non changé.
- La carte SOLO dit « Aucune évaluation retenue » en « Par standards », même avec des niveaux aux cibles.

Non essayé : iPad, Safari sur le Mac, données réelles.
