# Rapport : l'aperçu des photos dit ce qui est gardé (#1286, 1.290 lot C)

23 déc. 2026, Fable, dans le nuage. Consigne : `CONSIGNE-2026-12-22-dossiers-d-aide.md`, lot C.
Branche `lot/1.290-c-apercu-photos-1286-2026-12-23`, partie de `lot/1.288-b-alertes-678-2026-12-23` (PR 233, ee41131). PR en brouillon ; ni fusion, ni release, ni ligne de Nouvelles.

## Ce qui change à l'écran

Évaluation › Préparer, colonne « Aperçu », sous chaque fichier :

| Fichier | Avant | Maintenant |
|---|---|---|
| Photo seule (2550 × 3300) | 2550 x 3300, 2,4 Mo | 1082 x 1400, (seule : 1400 px max.), environ 221,9 Ko |
| Photo réunie à d'autres | 2550 x 3300, 2,4 Mo | 2550 x 3300, (réuni en un seul PDF), environ 1,3 Mo |
| PDF | inchangé | inchangé |
| Petite photo seule (900 × 1200) | 900 x 1200 | 900 x 1200, sans mention |

Capture : `/mnt/project-files/plan-1.290/apercu-photos-1286-1180.png`.

## Ce qui change au code

- `travauxImport.dimensionsPhotoSeule(w, h)` (neuf, travaux-import.js) : le plafond d'une photo gardée seule. `compresserImageSiNecessaire` l'applique ; son résultat est le même qu'avant (le calcul a été déplacé, pas changé).
- `tailleGardee(image, sort)` (neuf, travaux-ui.js, pure) : « Rés. max. », puis le plafond si la photo reste seule ; le poids.
- `annonceDeLApercu(f)` : les lignes et le poids des trois sites de la colonne.
- Retirés : `calculerDimensionsCibles`, `estimerTailleFichier` (0,3 octet par pixel), et deux variables jamais lues dans la zone centrale.
- `genererEtape2Colonnes` passe de 35 à 34 de complexité : reporté dans `tests/fixtures/cliquets/complexite-fonctions-30.json`.
- L'import n'est pas touché : le plafond de 1400 px reste (Grégoire, 22 déc., 21 h 54).

Source ou stock : source seulement. Rien n'est écrit dans les données ; les copies déjà importées ne changent pas.

## Mesuré (Chromium, 23 déc. 2026)

Vrai import (`_executerImportPipeline`), « Rés. max. » à 250, balance des blancs cochée, les deux photos de `tests/fixtures/perspective-coins` (les mêmes que le matériel de « Recevoir ») :

| Cas | Annoncé | En stock |
|---|---|---|
| Photo seule | 1082 x 1400, environ 221,9 Ko | JPEG 1082 × 1400, 225,8 Ko |
| Deux photos réunies | 2550 x 3300 et 2750 x 3667, environ 1,3 Mo + 1,5 Mo | un PDF, images 2550 × 3300 et 2750 × 3667, 2,8 Mo |
| PDF seul | PDF, 1 page, Lettre, (aucun traitement), 3,0 Ko | les mêmes octets |

Octets par pixel, mesurés à part sur ces deux photos : 0,137 et 0,143 après le plafond (JPEG 0,80) ; de 0,128 à 0,181 au-dessus de 1400 px (JPEG 0,88 ou 0,92) ; 0,216 et 0,282 pour une image de 1000 px réencodée à 0,92. Retenus : 0,15, 0,16 et 0,25.

## Limites

- **Deux photos seulement** ont servi à calibrer le poids. D'où « environ ».
- **Petite image réencodée** : l'image d'essai de 900 × 1200 (un aplat, pas une photo) est annoncée à « environ 263,7 Ko » et pèse 8,2 Ko en stock. Une vraie photo de cette taille serait plus proche ; non mesuré.
- **2550 × 3300 à 250 ppp n'est pas réduite** : au-dessus de 2500 px, « Rés. max. » prend le gabarit 11 × 17 po. C'était déjà ainsi ; hors du lot.
- **Réglages spécifiques** (rognage, rotation) : les dimensions annoncées partent de celles que la file connaît (`largeurOriginale`). Non essayé avec un rognage.
- **WebKit non jugé** : Chromium seulement dans le nuage.

## Essais

- Vitest : 15 417 essais, tous verts après le report de la complexité (9 neufs, `sentinelle-1286-apercu-dit-ce-qui-est-garde`).
- Chromium : `1286-apercu-dit-ce-qui-est-garde.spec.js` (2 essais, vrai import) et `editeur-pages-definition-2026-11-15.spec.js` (9 essais), verts.
- Essais de casse faits : l'aperçu sans le plafond (les deux bancs rougissent) ; le calcul recopié dans l'import (la sentinelle rougit).

## À valider par Grégoire

1. **T1**, mention sous une photo seule réduite par le plafond : « (seule : 1400 px max.) ». Plus long, « (photo seule : 1400 px au plus) » est coupé dans la colonne à 1180 px de large.
2. **T2**, poids estimé : « environ 221,9 Ko ». Le poids d'un PDF, ou d'une image que rien ne réencode, s'écrit sans « environ ».
3. **S1**, une photo réunie garde la mention existante « (réuni en un seul PDF) », sous ses dimensions.
4. **S2**, une photo sous le plafond n'a aucune mention.
5. **S3**, le poids d'une photo réunie est celui de sa page ; le poids du PDF entier n'est pas annoncé.
