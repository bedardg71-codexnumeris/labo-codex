# La Modélisation, page jumelle d'Annoter (#1382, 1.289)

23 décembre 2026, au soir. Lot codé dans le nuage sur `assemblage/1.288.0-2026-12-23` (`70183a090`), branche
`lot/modelisation-barre-annoter-2026-12-23`. Pull request en brouillon, ni fusion ni mise en ligne.
Comparaison de départ : `COMPARAISON-2026-12-23-modelisation-annoter.md` (fichiers du projet, dossier `modelisation/`).

## La demande

Grégoire, iPad, 1.287.0 : palette tronquée en haut, Codes et Tampons absentes, pas de couleur de fond ; il veut la
barre d'outils d'Annoter dans cette « page jumelle ».

## Mesuré avant de coder (Chromium, 1180 × 820)

Annoter ouvert, puis la Modélisation : **treize identifiants en double** (les outils de la barre d'Annoter, cachée,
et ceux de la palette de la Modélisation ; les trois boutons de la bande des palettes). Les palettes Codes et Tampons
restaient dans la page d'Annoter, cachée.

## Ce qui est fait

1. **Un seul point d'accès** : `travauxVisionneuse.cadreAffiche()` rend le cadre affiché (conteneur, zone, cadre du
   canevas, barre, canevas d'annotation). Le lisent : Tampons, Codes, la deuxième barre et sa palette détachée, le
   curseur, le glisser (`travaux-outils.js`) ; Texte (`travaux-annotation.js`) ; « Optimiser l'espace »
   (`travaux-disposition.js`) ; le plein écran et le fond (`travaux-ui.js`).
2. **Le cadre de la Modélisation** est rebâti des pièces d'Annoter : barre du haut, deuxième barre (`#model-barre2`,
   montée par `monterOutilsAnnotation`, sans verrou), zone du canevas où les palettes se posent. Son premier bouton,
   « Fond », ouvre les douze pastilles d'Annoter.
3. **Les outils ne vivent que dans la page affichée** : en montant, une page vide la barre de l'autre et ferme ses
   palettes (`_libererAutresCadres`). Zéro identifiant en double dans les deux sens.
4. **Retiré** : la palette flottante non détachée (verrou dans la palette), la branche `conteneurPalette` de
   `activerAnnotation`, les options sans effet de `creerLayoutAnnotation` (`afficherCodes: false`).
5. **Le banc** `modelisation-jumelle-d-annoter.spec.js` : les mêmes gestes dans les deux pages (Codes, Tampons, curseur,
   Texte, fond, plein écran, « Optimiser », « Détacher »), la liste des commandes des deux barres comparée (le verrou
   seul excepté), l'aller-retour entre les pages, la fermeture d'un fichier.

## Suppositions à confirmer

- S1. Les Codes de la Modélisation sont les dix codes de base, jamais ceux d'une grille (un document projeté n'a pas de grille).
- S2. Le fond, la barre détachée et la disposition rangée sont les mêmes réglages que dans Annoter : changer l'un change l'autre.
- S3. Sans fichier ouvert, la deuxième barre est cachée.
- S4. Codes et Tampons s'ouvrent à l'ouverture d'un fichier ; fermées à la main, elles le restent d'un fichier à l'autre, mais se rouvrent après un détour par Annoter.
- S5. En portrait (820 pt), la barre du haut passe sur deux rangées (elle a reçu deux boutons de plus).
- S6. À l'ouverture d'un fichier, palettes rangées, le document prend la largeur libre ; sinon sa hauteur, comme avant.

## Essais

- Vitest : 15 487 verts. Sentinelles ajustées : 467 (NUES 95 → 97), 679 (classe-crochet `travaux-canvas-annotation`),
  aide lot 2d (la phrase), drag des palettes (emplacement).
- Chromium, banc neuf : 5 verts ; break-test joué (`cadreAffiche` ramené au seul cadre d'Annoter : 4 rouges sur 5, le témoin d'Annoter reste vert).
- Chromium, bancs voisins (les 33 fichiers qui touchent palettes, barre, Texte, plein écran, Modélisation ; 371 essais) :
  335 verts au premier passage, 14 sautés, 22 rouges, triés ainsi :
  - 15 venaient de six bancs qui montaient l'ancien cadre à la main (un `#travaux-conteneur-document` nu, ou le contexte
    `conteneurPalette`) : `annotation-texte-clic-edite-889`, `annotation-texte-zone-entiere-1210`,
    `annotation-ligne-poignees-apres-trace-943` (harnais), `palette-redim-poignee-773`, `palettes-drag-rendu`,
    `source-unique-codes`. Adaptés au point d'accès ; verts.
  - 6 sont rouges aussi sur la base `70183a090`, rejouée : cercle pointillé (`annotation-formes-fermees-polygone`),
    `annotation-tampon-premier-toucher-1209` (« Tainted canvases », la formulation de Chromium), « trois étiquettes »
    (`barre-outils-compacte`), la bulle de `palette-evaluation-compacte`, `tampons-masques-bibliotheque-1216` × 2.
  - 1 intermittent : `je-regarde-commentaires-2026-11-22` (B), rouge 1 fois sur 2 sur la base comme sur le lot, à des
    endroits différents (carte du tableau de bord, `#productionCartouche`), vert au troisième passage. Non corrigé.
- L'essai « la Modélisation n'a pas de deuxième barre » de `deux-barres-annoter.spec.js` est retiré : il gardait l'ancien état.
- WebKit et iPad : non joués (le Mac vérifie la 1.288).

## Non couvert

- Le banc ne monte pas de grille à codes dans Annoter pour vérifier S1 de bout en bout ; `oublierGrilleCourante` est appelée à l'ouverture.
- La vue côte à côte d'Annoter n'a pas été rejouée à la main.
