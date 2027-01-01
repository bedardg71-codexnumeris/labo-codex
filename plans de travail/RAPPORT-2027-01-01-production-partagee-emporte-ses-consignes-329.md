# Rapport — une production partagée emporte ses consignes (#329)

1er janvier 2027 (31 déc. 2026 au soir, Toronto). Branche `lot/1.320-production-partagee-emporte-ses-consignes-329`, partie de `main` (98bcbaf). Visé pour la 1.320. Brouillon : ni fusion, ni version, ni mise en ligne.

## Le constat, reproduit avant de coder

Le constat venait d'une lecture du code. Il a été reproduit par un essai : une production fictive portant un bloc « Remise du travail », un titre de bloc réécrit, un ordre posé et un détail de la tâche, passée par `partageFormat.construirePackage`, ne gardait dans le fichier que `id`, `titre`, `grilleId`, `description`, `objectif` et `tache`. Cause : `projeterEntite` élague tout champ que `SCHEMA_ENTITE.production` ne déclare pas.

Deux faits que la fiche ne disait pas :

- `detailTache` (le troisième bloc ancré, « Détail de la tâche ») se perdait aussi.
- À la réception, rien ne manquait au code : « Dupliquer vers mes documents » copie la production reçue telle quelle. Le trou était à l'émission seulement.

## Ce qui change

- `js/partage-schemas.js` : `detailTache`, `champsPersonnalises`, `titresBlocs` et `ordreBlocs` déclarés au schéma des productions ; registre `CHAMPS_PRODUCTION_NON_PARTAGES` (chaque champ avec sa raison), sur le patron des échelles.
- `js/partage-format.js` : `allegerConsignes`, qui retire à l'émission ce qui vaut le défaut ; `garderChoixEmportes` (ajout du 1er janvier).
- `js/partage-section.js` : `suivreChoixDeLaProduction` (ajout du 1er janvier).
- `tests/unit/partage-production-consignes-329.test.js` : 28 essais (émission, réception jusqu'à la copie, choix de l'échelle et de la cartouche, fichier d'avant, garde-fous, couture en cliquet).

## Choix techniques (décidés, à dire)

1. **Le format reste `labo-codex-partage-v1`, élargi de champs facultatifs**, comme #583, #667, #668 et #840. Un fichier d'avant ce lot se lit toujours.
2. **Une Luciole plus ancienne refuse un fichier qui porte ces champs** (schéma fermé). Pour ne pas l'imposer à toutes les productions, celle où rien n'a été posé (aucun bloc ajouté, aucun titre réécrit, ordre d'origine, détail vide) part exactement comme avant. Dès qu'un bloc, un titre ou un ordre existe, tout part.
3. **Bornes** : celles de l'import sélectif (20 000 caractères pour le détail et le contenu d'un bloc, 200 pour un titre), 50 blocs au plus. Au-delà, l'export refuse le paquet, comme pour les autres champs.

## Champs jugés du même ordre (liste demandée le 10 déc.)

Partagés en plus des trois nommés : `detailTache`.

Non partagés, inscrits au registre avec leur raison : `activiteApprentissage` (voyage déjà sous `description`), `nom`, `pratiqueId`, `pratiquesCompatibles`, `categorie`, `diagnostique`, `facultatif`, `echeancesParGroupe`, `ciblesRenseignees`, `auteur`, `auteurOriginal`, `dateImport`, `dateAjoutBiblio`, `dateCreation`, `dateModification`, `estDemo`, `isDemo`, `metadata`, `institution`. `coursId` et `dateEcheance` restent interdits, comme avant.

## Ajout du 1er janvier 2027 : le choix de l'échelle et de la cartouche suit

Décision de Grégoire (1er janv. 2027, 1 h 43, Toronto) : la production reçue garde l'échelle et la cartouche choisies.

- `echelleId` et `cartoucheId` sont déclarés au schéma et sortent du registre des champs non partagés (19 champs restants).
- L'échelle choisie part dans le fichier avec la production, sous la même garde que l'échelle des descripteurs d'une grille (#1090). La cartouche choisie part déjà avec la grille.
- Un choix dont le document ne part pas (échelle de la démo, cartouche d'une autre grille) est retiré du fichier : qui reçoit n'hérite jamais d'un identifiant qui ne désigne rien.
- À la réception, les deux choix sont rebranchés comme `grilleId` (règle commune, déjà écrite). À « Dupliquer vers mes documents », la copie désigne l'échelle et la cartouche copiées dans le trimestre ; un choix qui pointerait encore vers les partagés est retiré.
- Conséquence à dire : une production qui a une échelle choisie porte désormais un champ neuf, donc une Luciole plus ancienne refuse son fichier. Le cas « part comme avant » ne vaut plus que pour une production sans échelle ni cartouche choisies et sans bloc posé.

## Source ou stock

Source seulement. Les productions déjà reçues par un collègue sans leurs blocs restent telles quelles ; un nouveau partage depuis la 1.320 les apporte entières. Aucune donnée existante n'est réécrite.

## Essais

- Vitest : suite complète jouée deux fois (17 744 essais à la seconde). Rouges dus à ce lot, tous corrigés puis rejoués verts avec les bancs de partage : cliquets #858 et #642 (premier passage), cliquet de complexité (second passage, `construirePackage` repassée à 15).
- Break-test : sans le premier correctif, 15 des 22 essais rougissent ; sans l'ajout du 1er janvier, 4 des 6 essais X.
- Playwright (Chromium, WebKit) : pas joué. Rien à l'écran ne change.

## Reste

- BACKLOG : l'état à jour de #329 est sur `docs/backlog-fermetures-2026-12-31` ; la fiche se coche à l'assemblage, le pilote avec des collègues restant à part.
- Nouvelles, ligne proposée : « Partager une production : le fichier emporte maintenant toutes ses consignes, y compris les blocs que tu as ajoutés, leurs titres et leur ordre. La personne qui le reçoit doit avoir une Luciole à jour. »
