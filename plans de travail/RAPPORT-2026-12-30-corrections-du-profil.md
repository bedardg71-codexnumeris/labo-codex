# Rapport : le profil n'affirme plus ce qui est faux (dépistage selon la pratique, corrections)

30 déc. 2026. Consigne : `CONSIGNE-2026-12-29-corrections-du-profil.md`. Branche `lot/corrections-du-profil`, partie de
`lot/profil-pages-vides` (PR 381, #1418), qui touche le même fichier. Version visée : 1.315. Fusion et mise en ligne non approuvées. Fiche #1419.

## Ce qui change

| N° | Famille | Avant | Après |
|---|---|---|---|
| 1 | Par standards | « Non-participation » pour qui n'a pas de copie évaluée, même avec des niveaux inscrits | « En attente », avec C1 ; de même pour la cible d'intervention et l'alerte de l'Aperçu |
| 2 | Par standards | « Non remis » | « Niveau inscrit » (C2) |
| 3 | Par standards | « — », « portfolio actuel (4 meilleures…) » | La note de l'onglet « Cibles » et sa méthode (C3), dans « Engagement ACP » et « Accompagnement » |
| 4 | Toutes, puis Par standards | « Complétion : 0 % (0 remises / 0 productions) » | « Complétion : — » ; une ligne par cible sous la performance (C4) |
| 5 | Hybride | « Calculée sur les 3 meilleurs artefacts » | Le nombre et la méthode du calcul (6 dans la démo) |
| 6 | Hybride, Par standards | Jetons « 0 / 2 utilisés », quota fixe | Un compte par sorte (C5) |
| 7 | Cumulative | « × 6.67 », « ÷ 93.36000000000001 » | « × 6,67 », « ÷ 93,36 » |

Affichage seulement, sauf le point 1, qui change un classement RàI. `noteDuCoursAffichee`, que le classement lit, n'est pas touchée : aucun
niveau RàI ne se calcule encore à partir des cibles (lot 3). Source ou stock : ces textes se calculent à l'ouverture, il n'y a donc rien à réparer chez les gens.

## Décisions prises au codage, à confirmer

- Le niveau « sans donnée » de la pratique et une remarque sans niveau ne comptent pas comme un niveau inscrit : ils n'écartent pas la « Non-participation ».
- C1 paraît pour toute carte « En attente » d'une personne qui a des niveaux inscrits, pas seulement pour celles qui étaient en « Non-participation ».
- Quand le second seuil plafonne la note, C3 se termine par « , plafonnée par le second seuil ».
- Le bloc « 0 meilleure production » disparaît d'« Engagement ACP » en « Par standards » : la note n'y retient pas de productions.
- La barre des jetons est retirée : elle mesurait une somme de sortes différentes. Une sorte non offerte ne paraît pas, sauf si un jeton en est déjà appliqué.
- Une copie enregistrée exprès « non remis » le reste, même si un niveau est inscrit pour la même production.

## Preuves

- Vitest : banc neuf `profil-corrections-2026-12-30` (22 essais), dix-huit défauts introduits exprès, dix-huit rouges. Deux sentinelles suivent
  (#871 c, le tiret ; #436, le quota retiré) ; le cliquet de #467 baisse de 2. La complexité ne monte pas (411 fonctions au-dessus de 15, comme avant).
- Navigateur : banc neuf de trois essais, verts sous Chromium et WebKit Linux, rouges tous les trois sur le code d'avant ; 1180 et 820 px, aucun débordement.
- Témoin, avant et après, dans la démo (30 élèves fictifs) : notes, indices, niveaux RàI et cibles d'intervention identiques en hybride et en
  cumulative ; en « Par standards », notes, indices et niveaux identiques, seul le texte C1 change.
- Captures avant et après, claires et sombres : dossier du projet, `depistage/corrections/`.

## Vu, inscrit, non corrigé

- « Engagement ACP », en « Par standards » : la fiche Complétion compte comme non remise une production dont le niveau est inscrit. Hors du lot par
  la consigne : ce qui compte comme remis y reste à décider. Le contexte (« travaux manquants très fréquents ») en découle.

Non essayé : iPad, Safari sur le Mac, données réelles.
