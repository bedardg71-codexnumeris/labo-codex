# Fiche — Note provisoire dans « Par standards »

8 déc. 2026. Origine : retour d'un testeur (1.267.0, vue simple) qui veut voir la note projetée d'un élève en cours de trimestre.

## Ce qui bloque aujourd'hui (mesuré sur main, bf22d44)

- `js/pratiques/note-cibles.js`, règle 9 (`_lignesDeLaNote`, `calculerNote`) : tant qu'une cible est sans donnée, état « En attente », cibles nommées, aucune note. C'est F7 de `plans de travail/CONCEPTION-2026-11-20-pratique-par-standards.md` (choix de Grégoire, 20 nov., sans source).
- Inscrire le niveau « sans donnée » ne débloque pas (règle 11). « Notes finales » cochée : une cible sans donnée vaut 0 %.
- Les autres pratiques affichent déjà une « Note provisoire » (`tableau-notation.js`, `vue-simple.js` `_rendreNote`).

## Décisions de Grégoire (8 déc. 2026, 21 h 48 à 21 h 50)

1. F7 reste : « En attente » et les cibles nommées ne bougent pas.
2. On ajoute à côté une note provisoire : moyenne pondérée des seules cibles qui ont un niveau retenu.
3. Écrans de l'enseignant seulement : écran Note de la vue simple et tableau des cibles. Ni export CSV ni rétroaction de l'élève pour l'instant.
4. Mots, en plus pâle sous « En attente » : « Provisoire : 72 % sur 3 cibles de 5 ».
5. Double seuil allumé : la provisoire est plafonnée (55 %) si la moyenne pondérée des cibles terminales déjà évaluées est sous le seuil. Aucune terminale évaluée : pas de plafond.

## Hors de la fiche

- Aucune cible évaluée : pas de ligne provisoire (confirmé par Grégoire, 21 h 51).
- « Notes finales » cochée : rien ne change (la note finale existe déjà).
- Arrondi : celui de la note actuelle de la pratique.

## Livré (branche lot/note-provisoire-standards, pour l'assemblage de la 1.270)

- `js/pratiques/note-cibles.js` : règle 16, `_noteProvisoire` ; `calculerNote` rend `provisoire` en attente (null ailleurs). `note` reste null : F7 intacte, tous les lecteurs existants (export, rétroaction, profil, indice P) inchangés.
- `js/tableau-cibles.js` : la ligne pâle sous « En attente » (tableau des cibles), lue au lecteur d'écran ; `notesDuGroupe` porte `provisoire`.
- `js/vue-simple.js` : l'écran Note la montre sous le détail « En attente ».
- Mots ajoutés par Claude Code, à relire : le singulier (« sur 1 cible de 5 ») et « , plafonnée » sous le double seuil.
- Hors du lot, inscrit : le profil de l'élève (vue étendue) dit encore « Pas encore de note. » sans provisoire ; la légende du tableau des cibles (« Tant qu'une cible est sans donnée, pas de note ») ne parle pas de la provisoire.
- Banc : R16 dans `tests/unit/sentinelle-par-standards-lots-3-4.test.js` (9 tests) ; break-test (provisoire forcée à null) : 6 rouges. Vitest complet : 1025 fichiers, 13 903 tests verts.
