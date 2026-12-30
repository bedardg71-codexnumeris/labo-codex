# Rapport : les pages vides du profil (dépistage selon la pratique, lot 1)

30 déc. 2026. Consigne : `CONSIGNE-2026-12-29-lot-1-pages-vides.md`. Branche `lot/profil-pages-vides`, partie de `main` (9a0da52, 1.312.0 en
ligne). Version visée : 1.315. Fusion et mise en ligne non approuvées. Fiche #1418.

## Ce qui change

- **Profil › Développement des habiletés › « Critères »** : sans évaluation par critères, l'onglet était blanc. Il dit V1, V2, V5 ou V6.
- **« Forces et défis »** : sans critère ni cible, V1 ou V2 remplace les deux anciennes phrases, et la règle de classement ne paraît plus.
  Des niveaux inscrits dans une échelle sans repère de seuil : V3, au-dessus des listes.
- **Fiche d'une production et éditeur de grille** : V4, en petit et en gris. Cachée pour un portfolio, qui n'a pas de grille.

Affichage seulement : aucun calcul, aucune note, aucune donnée enregistrée. Les rapports et le PDF ne reprennent ni le module
`ProfilForcesDefis` ni le graphique (vérifié au code). Les textes V1, V2, V3, V5 et V6 vivent dans `js/profil-forces-defis.js`, que les deux onglets lisent.

## Les textes (validés par Grégoire, 29 déc., 21 h 02)

- **V1**, ni critère ni cible : « Cette page montre où en est l'étudiant·e par critère ou par cible d'apprentissage. Elle se remplit avec des critères repris d'une production à l'autre ou avec des cibles d'apprentissage. Pour l'instant, ses résultats se lisent dans la note du cours. »
- **V2**, « Par standards » sans cible : « Cette page montre où en est l'étudiant·e par cible d'apprentissage. Elle se remplit quand la pratique du groupe a des cibles et que des niveaux y sont inscrits. »
- **V3**, des niveaux que l'échelle ne situe pas : « Les niveaux sont inscrits. Avec un seuil minimal de réussite et un seuil de maîtrise dans l'échelle, cette page pourrait les situer. »
- **V4**, choix ou création d'une grille : « Des critères repris d'une production à l'autre permettent de suivre leur évolution. »
- **V5**, « Critères » en « Par standards », des cibles mais aucune production évaluée par critères : « Cette page trace les critères des productions évaluées. Les cibles se lisent dans « Forces et défis ». »
- **V6** (ajouté au codage), « Critères » quand le cours a des critères mais que l'étudiant·e n'a aucune évaluation par critères : « Cette page trace les critères des productions évaluées. Elle se remplit avec une première évaluation par critères. »

## Suppositions (validées par Grégoire, 29 déc., 21 h 02)

- **S1.** V6 n'était pas dans la consigne : sans lui, l'onglet restait blanc en début de trimestre, ou aurait dit V1, qui aurait été faux.
- **S2.** V3 paraît aussi quand l'échelle n'a qu'un seul seuil, si aucun des niveaux lus ne peut être situé. Dès qu'un seul l'est, V3 se tait.
- **S3.** Le titre « Forces et défis parmi les critères » reste au-dessus de V1 et de V2.
- **S4.** V4 s'affiche dans toutes les pratiques, « Par standards » compris.

## Preuves

- Vitest : banc neuf `profil-pages-vides-2026-12-30` (14 essais), huit défauts introduits exprès, huit rouges. Suite entière : 17 200 essais verts,
  sentinelle de l'anti-cache comprise. Un ancien essai suit le nouveau texte V2 (`sentinelle-traces-lot-c-depistage-1-278`, F5).
- Navigateur : banc neuf de quatre essais, verts sous Chromium et WebKit Linux. Le cas de départ est refait avec des données fictives ; 1180 et 820 px, aucun débordement.
- Captures en clair et en sombre : dossier du projet, `depistage/lot-1/`.

**Trouvaille hors du lot, non corrigée** : `profil-graphique-polaire-2026-12-29.spec.js`, essai GC_DEMO_STD, est intermittent sous WebKit Linux
(4 rouges sur 8 sur `main`, 2 sur 8 sur cette branche) : `strokeDasharray` y est lu vide. Cause non établie ; à surveiller au verdict.

Non essayé : iPad, Safari sur le Mac, données réelles.
