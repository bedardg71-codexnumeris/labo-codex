# Rapport : les descripteurs suivent leur échelle (1.289, lot C, #1096)

23 déc. 2026, Fable, dans le nuage. Consigne : `CONSIGNE-2026-12-22-corriger-son-materiel.md`, lot C seul.
Branche `lot/1.289-c-descripteurs-suivent-echelle-1096`, partie de `assemblage/1.287.0-2026-12-23` (31f59b7) sur accord de Grégoire (coder avant la mise en ligne des versions précédentes). PR en brouillon ; ni fusion, ni release, ni ligne aux Nouvelles.

## Ce qui est fait
- **Import complet** (`executerImportConfigComplete`) : une grille reçue est rebranchée APRÈS la comparaison de contenu (#448). Identique à celle en place : écartée, celle en place n'est pas touchée. Les critères rebranchés sont copiés ; l'objet du fichier n'est pas modifié.
- **Import sélectif** (`executerImportSelectif`) : les grilles passent toujours avant les échelles ; une fois les échelles passées, `rebrancherGrillesArrivees` rebranche les seules grilles arrivées dans ce passage (leurs ids définitifs, `idsArrives`). Aucune écriture si rien n'a bougé.
- **Réouverture d'archive « en double »** (`appliquerReimport`) : `grillesPretes` est rebranché une fois `remapEchelles` rempli. Le message de fin compte ces références (« N référence(s) rebranchée(s) sur les copies », phrase existante).
- Commentaire de `rebrancherReferences` corrigé.
- BACKLOG : #1096 annotée, pas cochée (à cocher à la mise en ligne).

## Second passage du même fichier (demandé par la consigne)
Mesuré avant le lot : à l'import complet, une échelle en collision recevait un id neuf À CHAQUE passage (E1, ECH_1, puis ECH_2…). La grille, elle, ne doublait pas, parce qu'elle n'était jamais rebranchée. Avec le rebranchement seul, la grille aurait doublé au second passage.
Ajout : une échelle reçue en collision, dont le contenu est strictement identique à une échelle déjà là sous un autre id, n'est plus ajoutée ; ce qui la désigne suit celle déjà là. La grille est ensuite comparée aussi après rebranchement. Mesuré sur trois passages : échelles, grilles et cartouches identiques au premier.

## Suppositions à confirmer
- **S1.** Reconnaître une échelle « déjà reçue » à son contenu strictement identique (tout sauf l'id) dépasse la lettre de la consigne. C'est le seul moyen trouvé de tenir « aucun jumeau » au second passage. Effet de bord voulu : les cartouches du second passage ne doublent plus non plus dans ce cas.
- **S2.** Import sélectif : une grille écartée parce qu'une grille de même nom est en place n'est pas rebranchée (elle n'entre pas). Conforme à « ne pas toucher aux grilles en place ».
- **S3.** Import sélectif : quand une échelle de même nom et de mêmes codes est déjà là sous un autre id (#952), la grille arrivée suit cette échelle locale. C'est la table existante ; aucun cas particulier ajouté.

## Trouvé, hors du lot, non corrigé
- À l'import complet, une PRODUCTION reçue dont l'échelle a changé d'id entre en jumelle au second passage du même fichier (comparée avant son rebranchement, étape 4). Vrai avant ce lot. Le banc le fige et dit où ajouter l'assertion le jour où c'est corrigé.
- Même famille : une grille en collision d'id au contenu différent reçoit un id neuf à chaque passage. Vrai avant ce lot.

## Mots
Aucun texte d'écran neuf ni changé.

## Essais
- Banc neuf `tests/unit/import-1096-descripteurs-suivent-echelle.test.js`, 19 essais, par les vrais chemins (DOM et base simulés) : import complet (8), import sélectif (6), réouverture (4), l'échelle affichée par « Ce qui est attendu à chaque niveau » (1). Sans le correctif : 8 rouges (mesuré).
- Vitest complet : 15 412 essais, verts après deux sentinelles mises à jour :
  - `sentinelle-contenir-complexite` : aucune hausse (le rebranchement sélectif vit dans deux fonctions à part) ;
  - `sentinelle-522-lot2c` : `rebrancherGrillesArrivees` nommée dans la liste fermée des écritures directes de grilles (même passage synchrone que `executerImportSelectif`).
  Le dernier passage complet avait 1 rouge (cette sentinelle) ; après sa mise à jour, seuls les bancs touchés ont été rejoués (68 verts).

## Pas joué
- Aucun navigateur : ni Chromium, ni WebKit, ni Safari, ni iPad. Pas de capture (aucun écran ne change de forme ; l'effet se voit dans l'éditeur de grille après un import en collision).
- Pas d'essai sur un vrai fichier de Grégoire.
- Vérification à la main proposée : importer deux fois de suite une configuration dont l'échelle porte le même id qu'une échelle locale différente ; ouvrir la grille reçue ; les textes sont sous les niveaux nommés de l'échelle reçue, et rien n'est en double.
