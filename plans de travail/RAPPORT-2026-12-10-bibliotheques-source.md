# Rapport — les bibliothèques gardent leur source (#1163, #1165), nuit du 9 au 10 déc. 2026

Session 6 du plan de la nuit (`/mnt/project-files/nuit-2026-12-09/PLAN-sessions-de-la-nuit.md`), dans le nuage. Décisions de Grégoire du 9 déc. à 18 h 19 (#1163) et 18 h 22 (#1165), consignées dans `decisions-2026-12-09-soir.md`.

**Branche** : `lot/bibliotheques-source-2026-12-09`, partie de `3e79f2d5` (sommet de la 1.270 au lancement), reportée le 10 déc. sur `main` (1.271.0, `21369a0`) à la reprise, sans conflit. La branche d'assemblage `assemblage/1.270.0-2026-12-09` n'est pas touchée. Ni fusion, ni release, ni changelog. Demande de fusion en brouillon. Mac non sollicité.

## Ce qui change

### #1163 — garder une cartouche dans la bibliothèque

- **Le geste** : « Garder dans ma bibliothèque → » sur chaque rangée de « Dans ce trimestre » qu'aucun exemplaire ne lie (`BibliothequeUI.lieeAExemplaire`). Liée : l'état calme « ✓ Aussi dans ta bibliothèque », comme avant. Un geste par rangée, pas de « Tout garder » (patron des pratiques, #1164).
- **Ce que la cartouche emporte** (`garderCartoucheMat`, `js/cartouches-bibliotheque.js`) : sa grille, les échelles que nomment les descripteurs de la grille, et l'échelle de la cartouche. L'exemplaire nomme la grille et l'échelle **de la bibliothèque** : c'est la réponse à la « question de données » de la fiche (une cartouche du trimestre nomme une grille au `id` neuf, inconnue de la bibliothèque).
  - Une grille ou une échelle déjà liée à un exemplaire (par `id`, `idOriginal`, ou une copie emportée qui la nomme dans `inspireDe.sourceId`) n'est pas reversée : la cartouche nomme l'exemplaire existant.
  - Sinon, elle est gardée sous son `id` (« Garder → » conserve l'`id`). En démonstration, sous un `id` neuf, sans marque de démo, et qui nomme sa source (`inspireDe`), comme #1211 pour une production.
- **À l'arrivée** (« ← Utiliser dans ce trimestre », `preparerArriveeCartouche`) : si ce trimestre n'a pas la grille, elle s'y dépose (copie profonde, `id` neuf, `idOriginal`), avec les échelles de ses descripteurs ; l'échelle de la cartouche aussi, et la copie la nomme. Avant : « Importe d'abord la grille associée depuis la bibliothèque de grilles. »
- **Rien n'est réécrit** dans le trimestre de départ (mesuré par l'essai (a)). Source seulement : les cartouches déjà dans la bibliothèque gardent la référence qu'elles avaient.
- **Codex** : `ajouterCartoucheALaBibliotheque` se taisait (#982, « seul appelant : la migration au démarrage », périmé : aucun appelant). Son appelant est maintenant un geste : il annonce « Enregistré ».

### #1165 — une carte d'alignement nomme son exemplaire

- « ← Utiliser » pose `idOriginal` (l'exemplaire) sur l'entrée d'index de la carte ramenée ; « Garder → » le pose sur l'entrée de la carte gardée, après l'écriture de l'exemplaire (`lierCarteAExemplaire`, `js/planification-donnees.js`).
- Les deux colonnes lisent la relation unique : « ✓ Aussi dans ta bibliothèque » / « ✓ Déjà dans ce trimestre », sans passage. Un appel tardif au geste n'écrit pas de doublon (garde dans les deux fonctions).
- La reprise d'un autre trimestre et « Dupliquer » ne posent pas de lien (entrées d'index neuves).
- Les cartes copiées avant ce jour restent sans lien et gardent leurs passages (rien n'est réécrit).

## Ce que j'ai supposé (à corriger en dix secondes si c'est faux)

1. **« L'échelle de celle-ci »** : j'ai fait suivre les deux échelles qu'une cartouche peut nommer : celle des descripteurs de la grille (#1090) et celle de la cartouche (`echelleId`, ses colonnes de niveaux). Sans la seconde, la cartouche arrivait sans ses niveaux.
2. **Côté du lien, #1165** : le nom de l'exemplaire vit sur la carte du trimestre, pas sur l'exemplaire. L'`id` d'une carte (`carte_1`, `carte_2`…) se répète d'un trimestre à l'autre ; posé sur l'exemplaire, il aurait lié celui-ci à la `carte_1` de chaque trimestre. « Garder → » écrit donc ce seul champ dans l'entrée d'index de la carte gardée, au moment du geste ; le contenu de la carte ne change pas.
3. **Grille modifiée depuis son retour** : une grille ramenée de la bibliothèque puis retouchée reste « liée » (c'est la relation unique des trois fenêtres) ; la cartouche gardée nomme alors l'exemplaire d'origine, pas la version retouchée.
4. **Cartouche de démo** : elle-même part telle quelle (seules sa grille et ses échelles perdent la marque de démo), comme la production de #1211.

## Mesuré, lu, non vu

**Mesuré** :
- Vitest complet, après le report sur `main` (1.271.0) : 14 061 verts, 1 rouge attendu : `sentinelle-anticache-fichiers-modifies` (les quatre fichiers modifiés portent `?v=20261210a`, pas le jeton du build 1209-2339). Il se règle par `scripts/release.mjs` à l'assemblage ; aucune release n'est faite sur cette branche. Deux cliquets ajustés, voir plus bas.
- À la reprise (10 déc.), l'essai `cartouches-import-trimestre` (2c) tombait : son banc charge `cartouches.js` sans `cartouches-bibliotheque.js`. `ajouterCartoucheIndividuelle` vérifie maintenant que `preparerArriveeCartouche` existe.
- Essai neuf `tests/unit/bibliotheques-source-1163-1165.test.js` : 11 essais, modules réels. **13 mutations jouées une à une, toutes rouges** : sans la grille renommée, sans l'échelle renommée, sans la recherche d'exemplaire, sans la garde « déjà liée », sans le renommage des échelles des descripteurs à l'arrivée, sans le « déjà dans ce trimestre » de l'arrivée, sans le retrait de `estDemo`, sans l'`idOriginal` de « ← Utiliser », sans `lierCarteAExemplaire`, sans chacune des deux gardes contre le doublon, avec un mot d'état changé ; et, sous Chromium, sans `preparerArriveeCartouche`.
- Chromium (`playwright.chromium.config.js`) : les deux bancs des fenêtres (`bibliotheque-deux-colonnes-1155`, `-1157`), avec deux essais neufs pour #1163 et les essais de #1157 réécrits : 25 verts. Bancs voisins (import et persistance des bibliothèques, copie profonde #1298, rendu de l'import d'un partage, mémos, barres de la Carte) : 61 verts. Rejoués après le report sur `main` : les deux bancs du lot et deux voisins, 47 verts.
- Complexité : aucune fonction neuve au-dessus de 15 (l'arrivée est extraite dans `preparerArriveeCartouche`).

**Non vu** :
- WebKit et Safari (Mac, iPad). Le verdict Playwright complet n'est pas joué : dû avant toute fusion.
- Les captures pour Grégoire (essais `captures pour Grégoire`, sautés dans le nuage).

## Cliquets ajustés (motif écrit dans le fichier)

- `sentinelle-lot-F-gestes-hors-temoin` : `cartouches-bibliotheque.js` 1 → 3 annonces, 1 → 0 silence.
- `bareme-1-editeur` (I.b) : `cartouches-bibliotheque.js` lit `descripteurs.echelleId` pour emporter et déposer l'échelle ; aucun calcul.

## Trouvailles

- **Commenter et oublier** : à l'arrivée, l'échelle de la cartouche se dépose avant que la copie ne soit refusée par la garde d'identité (« est déjà dans ce trimestre ») ; l'échelle reste alors dans le trimestre. Sans conséquence de note, rare.
- **Inscrire, à décider par Grégoire** : quand ni ce trimestre ni la bibliothèque n'ont la grille, l'ancien message reste : « Importe d'abord la grille associée depuis la bibliothèque de grilles. » Il est devenu faux dans ce cas précis (la grille n'est nulle part). Je n'ai pas écrit de nouveau mot.

## Réponses de Grégoire (10 déc., 15 h 59, cartes du fil « Planifier la nuit sur la page de tri »)

- Les deux avis du geste restent tels quels : « Cartouche ajoutée à la bibliothèque ! » et « Cette cartouche était déjà dans la bibliothèque. »
- Quand la grille n'est ni dans ce trimestre ni dans la bibliothèque, le message devient, mot pour mot : « La grille de cette cartouche n'est ni dans ce trimestre ni dans ta bibliothèque. La cartouche ne peut pas être utilisée ici sans elle. » Posé dans `ajouterCartoucheIndividuelle` ; essai 2d de `cartouches-import-trimestre`. La trouvaille « à décider » ci-dessus est donc réglée.
- Supposition 1 confirmée : « Oui, les deux » échelles suivent.
- La 1.272 était déjà assemblée : ce lot vise la 1.273.

## Ce qui attend encore Grégoire

- Le verdict WebKit sur le Mac, à la réunion des branches.
