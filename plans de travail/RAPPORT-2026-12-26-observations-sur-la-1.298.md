# Rapport : quatre observations de Grégoire sur la 1.298.0

26 déc. 2026. Branche `lot/1.301-carte-pastilles-demo`, partie de main `b2dd510de`. Visé pour la 1.301 (choix du coordinateur, à confirmer). Ni version montée ni Nouvelles : les mots attendent Grégoire.

Les quatre défauts sont antérieurs à la 1.298.0 (mesurés identiques sur la 1.296.0 par le fil d'assemblage).

## 1. Titres des blocs de la carte en gras

`.planif-noeud-titre` demandait 600 ; la police Luciole n'a que 400 et 700, donc 600 se rendait en 700. Passé à 400. Le type du bloc (en-tête) reste en gras.

Non touché : 346 autres règles de `styles.css` demandent 500 ou 600 et se rendent donc en 400 ou en 700. Ce n'est pas inscrit au BACKLOG : aucun autre endroit n'a été signalé.

## 2. Texte des pastilles

`.travaux-badge-pill` était un élément en ligne : son fond suivait la boîte du texte, où les capitales de Luciole montent jusqu'au bord (l'accent de « ÉVALUÉ » en sortait). Elle devient un bloc en ligne, interligne de 1, marges de 5 px en haut et 2 px en bas. Hauteur : 18 px au lieu de 16. `.badge-type-pratique` (« HYB ») : 2 px en haut, 0 en bas, même hauteur.

Vérifié à l'œil sur les neuf états (captures avant et après). Les autres pastilles en capitales de l'application n'ont pas été passées une à une.

## 3. Tableau de notation vide dans la démo

Aucune production du pack ne nommait son échelle, et l'échelle de la pratique « Hybride (démo) » n'a aucun niveau saisissable. Chaque production évaluée reçoit `echelleId`, celle de ses évaluations :

- Artefacts 1, 2, 4, 6, 7 et Évaluation terminale : « IDME et niv 0 » ;
- Artefacts 8 et 9 : « IDME 4 niv » ;
- Artefacts 3 et 5 : leurs évaluations en portent deux (8 et 1 ; 9 et 2). **Supposition** : la majoritaire, « IDME et niv 0 ».

Aucune évaluation n'est réécrite. Les deux échelles donnent la même valeur aux niveaux I, D, M, E. Aucune note ne bouge : `notes-demo-inchangees-1.286-lot-b.spec.js` vert sous WebKit, référence intacte.

En plus : le repère « Échelle : » du tableau restait seul sur sa ligne quand la pratique n'a pas d'échelle à montrer ; il ne s'écrit plus vide (`js/tableau-notation.js`).

**Source, pas stock.** La version du pack n'est pas montée (convention du fichier) : une démo déjà installée garde ses productions sans échelle, donc le tableau vide, jusqu'à « Remettre la démo à neuf ». À décider par Grégoire : laisser ainsi, monter la version du pack (réécrit la démo de chacun), ou compléter les productions d'une démo installée sans rien réécrire d'autre.

Non touché : le portfolio conteneur et les deux productions du groupe « Par standards » n'ont pas d'échelle ; aucune production de la démo n'a de cartouche (« Cartouche aucune » dans la chaîne d'étapes).

## 4. « Actions » recouvre le menu de la carte

À 1180 px la rangée a 1057 px ; il lui en faut 1148 au doigt (icônes de 44 px) et 1092 à la souris, nom de la carte déjà réduit à 150 px. Le menu sortait de sa bande et passait sous « Actions » : 75 px au doigt, 19 px à la souris.

Corrigé : la rangée unique ne s'impose plus qu'à partir de 1280 px (doigt) ou 1220 px (souris). En dessous, la rangée de droite descend, comme sur l'iPad debout, et le nom de la carte se lit en entier. **Coût : 50 px de hauteur sur l'iPad couché.** C'est un écart avec l'esquisse 67 (« une seule rangée au-dessus de 1000 px ») ; le banc du 7 nov. qui jugeait la rangée unique à 1180 px est retouché. L'autre voie, garder une rangée à 1180 px, demande de retirer environ 90 px : par exemple « Consulter la bibliothèque » réduit à « Bibliothèque », des mots qui reviennent à Grégoire.

## Preuves

- Vitest entier : 16 036 verts (dont le nouveau `demo-productions-nomment-leur-echelle.test.js`, 4 essais).
- `observations-2026-12-26.spec.js` : 17 verts sous WebKit de Linux ; sans le lot, 9 rouges (essai de rupture fait).
- Bancs voisins sous WebKit de Linux : barre et carte, tableau de notation, vue simple épinglée, bibliothèques, chaînes d'étapes, fiche de production : verts. `bibliotheque-deux-colonnes-1156` retouché (l'aperçu d'« Artefact 1 » nomme maintenant son échelle).
- Rouges vus, tous déjà dans la référence des rouges connus : `je-regarde-recevoir` (les deux tailles), `parcours-8-commentaires` à 820 px.
- **Non tranché ici** : `je-regarde-cours-2026-11-19` (« Monter ton cours ») est instable sous WebKit de Linux, avec et sans le lot (sans les retouches de style : 5 rouges sur 14 passages ; avec : 9 sur 16). L'écart n'est pas concluant. À juger au verdict Safari du Mac.
- Safari du Mac et iPad : non joués.

Captures : `/mnt/project-files/observations-1.298/`.
