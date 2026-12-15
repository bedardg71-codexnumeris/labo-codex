# Rapport du lot A de la 1.276 : Annoter, la deuxième barre

15 déc. 2026, session du nuage (Fable). Consigne : `/mnt/project-files/plan-1.276/CONSIGNE-1.276-deux-barres.md` (14 déc.), maquette `MAQUETTE-deux-barres.html`.

- Branche : `lot/deux-barres-A-annoter-2026-12-15`, partie de main `4d4c360` (1.274.0). PR en brouillon vers main. Aucune fusion, aucune release, aucune mise en ligne.
- La 1.275 n'était pas sur main au moment de pousser : pas de rebase. Les jetons `?v=` d'`index.html` (cinq lignes) entreront en conflit avec elle, comme prévu.
- Textes neufs : `plans de travail/TEXTES-2026-12-15-deux-barres.md`, D1 à D7, PROPOSÉS.

## Ce qui est fait

Sous la barre des copies, une deuxième barre (`#travaux-barre2`), de gauche à droite, comme la maquette :

1. « Annoter ▾ » : le bouton de mode et son menu entier (Annoter, Évaluer, Copie de référence, Modifier, Fond du canevas) ont quitté la barre du haut. Mêmes ids (`#travaux-btn-actions`, `#travaux-actions-dropdown`).
2. Verrouiller (`#travaux-annot-btn-verrou`, le même bouton, caché tant que la copie n'a pas d'évaluation).
3. Déplacer, Sélection, Dupliquer.
4. Stylo, Surligneur, Texte.
5. Formes, un seul bouton : un toucher reprend la dernière forme choisie, un second (outil déjà actif) ouvre trois tuiles nommées. Le bouton montre l'icône de la dernière choisie.
6. Lignes, même principe ; son menu porte aussi les Extrémités, qui se règlent menu ouvert.
7. Couleur : la pastille de la couleur active ouvre les douze couleurs en deux rangées de six (44 pt chacune).
8. Épaisseur : le trait et sa valeur en px ouvrent −, la glissière et +.
9. Annuler, Supprimer, Rétablir.
10. « Effacer la page », en mot, à la couleur d'alerte.
11. À droite : « Personnaliser » (la roue des raccourcis) et « Détacher ».

« Détacher » rend la palette flottante d'avant (compacte ou étendue, son bouton de version reste). La barre ne garde alors que « Annoter ▾ », Verrouiller et la mention « Outils dans la palette détachée ». Le premier bouton de la palette est « Rattacher à la barre ». Le choix est une préférence, `barreAnnotationDetachee` (fausse par défaut), sur le patron de `paletteAnnotationCompacte` : elle reste à la copie suivante.

Les ids et les classes que `rafraichirPalette` et `travauxAnnotation` retrouvent sont uniques dans le document, en barre ou en palette, jamais les deux (le banc neuf le compte à chaque état). Les raccourcis clavier ne changent pas.

En Évaluer, la barre reste, avec « Évaluer ▾ » seul : ses outils d'Annoter se cachent. Le lot B y mettra les siens.

## Mesures réelles (Chromium, au doigt, 1 180 × 820)

| | main (1.274.0) | lot A |
|---|---|---|
| Barre des copies, hauteur | 43 px | 43 px |
| Deuxième barre, hauteur | (aucune) | 51 px |
| Zone de la copie, hauteur | 777 px | 726 px (−51) |
| Largeur prise à la copie par la palette Annotation | 212 px (200 + 12 de marge) | 0 |
| Carrousel des copies, largeur | 636 px | 712 px (+76, la place du bouton de mode) |
| Place libre dans la deuxième barre | | **61 px** |

- Les outils occupent 872 px, le bouton de mode 96 px, « Verrouiller » 123 px. « Déverrouiller », plus long, n'a pas été mesuré : il prend sur les 61 px libres.
- La maquette annonçait environ 80 pt libres : l'écart vient de « Personnaliser » (44 px), que la maquette n'avait pas. Sans lui, il resterait 105 px.
- Toutes les cibles font au moins 44 × 44 au doigt, sauf « Effacer la page », à 40 de haut comme dans la maquette. À la souris, les cibles sont réglées à 36 px (non mesuré à l'écran).
- Hauteur de la zone de la copie : mesurée sur main, sans recopier les valeurs de la PR 140 (#1239), qui change la hauteur sous l'en-tête. À remesurer après l'assemblage de la 1.275.

## Choix faits seul

1. **« Personnaliser » dans la barre.** La roue des raccourcis vivait dans l'en-tête de la palette ; sans palette, elle n'avait plus de porte. Je l'ai mise au bout de la barre, à gauche de « Détacher ». Elle coûte 44 px.
2. **« Détacher » reste une icône seule**, comme dans la maquette, avec son `title` et son `aria-label`. Le critère du 9 déc. (#1044) voudrait un mot, puisqu'aucune convention n'existe hors de l'app : le mot « Détacher » demande environ 80 px, et il en reste 61. À trancher par Grégoire : icône, ou mot en retirant autre chose.
3. **« Rattacher à la barre » est en mots**, premier bouton de la palette détachée, à la place qu'occupait le verrou. Une icône dans l'en-tête était illisible à cette taille.
4. **Le verrou reste dans la barre quand les outils sont détachés** (la consigne le dit). La palette détachée ne le porte donc plus.
5. **En Évaluer, la barre ne montre que le bouton de mode** dans ce lot, sans Verrouiller : le panneau Paramètres porte encore le sien, et un second serait un doublon jusqu'au lot B.
6. **Portrait (820 pt)** : en attendant la décision, la barre passe sur deux rangées (97 px de haut), sans rien couper ; le mode et Verrouiller restent à gauche. Un défilement horizontal aurait rogné les menus. Voir « Ce qui reste ouvert ».
7. **Modélisation** : elle garde la palette flottante telle quelle, verrou compris, comme proposé. `creerLayoutAnnotation` choisit selon le cadre : la visionneuse d'Annoter a la deuxième barre, la Modélisation et la vue côte à côte ne l'ont pas.
8. **Parcours « Recevoir », bulle 7** : sa flèche visait le titre de la palette Annotation, qui n'existe plus quand la barre est attachée. Elle vise maintenant les outils de la deuxième barre (ou la palette, si elle est détachée). Aucune phrase n'est changée : c'est l'affaire du lot C. Sans ce geste, le banc `je-regarde-recevoir` rougissait.
9. **La dernière forme et la dernière ligne choisies ne sont pas mémorisées** au-delà de la session (cercle et droite au départ), comme l'outil actif aujourd'hui.

## Bancs

Vitest entier : 14 448 sur 14 448. Deux sentinelles relevées, avec leur raison écrite : `sentinelle-467` (17 interpolations de constantes du code dans `travaux-outils.js`, aucune donnée ; l'icône du bouton de famille admise comme celle des outils). `creerLayoutAnnotation` est découpée en deux fonctions pour ne pas monter au-dessus de 15.

Banc neuf `deux-barres-annoter.spec.js`, neuf essais, au doigt, à 1 180 × 820 : la barre attachée (ordre, une rangée, aucun bouton coupé, 44 pt, ids uniques), Formes, Lignes et Extrémités, Couleur et Épaisseur, Détacher puis Rattacher, les raccourcis, le mode Évaluer, la Modélisation, le portrait. Vérifié qu'il peut rougir : trois comportements cassés exprès (la dernière choisie, la fermeture du menu, le détachement) font rougir cinq essais.

Bancs adaptés : `harness/banc-copie-annotation.js` (option `barreDetachee`), `palette-annotation-disposition`, `palettes-une-famille`, `palettes-entetes-meme-ordre` (ils jugent la palette, donc ils l'ouvrent détachée), `verrou-palette-annotation-1024` (le verrou dans la barre), `liste-651-annoter-depuis-le-mode-evaluer`, `annotation-formes-fermees-polygone`, `je-regarde-recevoir-2026-11-17`.

En Chromium (un indice, pas le verdict), les 19 fichiers qui touchent les éléments déplacés : 136 essais verts, 3 rouges. Les trois le sont aussi sur main `4d4c360` en Chromium, mesuré :

- `barre-outils-compacte` « à 1180 pt, chronomètre affiché : trois étiquettes entières » ;
- `annotation-formes-fermees-polygone` « un cercle pointillé a moins de pixels que le plein » (1 969 contre un seuil de 1 935, valeurs identiques sur main) ;
- `nous-faisons-recevoir` « voie des fichiers » : intermittent (rouge dans le passage groupé, vert rejoué seul sur la branche, rouge rejoué seul sur main).

⚠ Le verdict WebKit reste à jouer sur le Mac à l'assemblage. `barre-outils-compacte` est le banc sensible : la barre du haut a perdu le bouton de mode (76 px rendus au carrousel), ce qui va dans le bon sens, mais ses seuils de largeur n'ont pas été jugés sous WebKit.

## Ce qui reste

- **Lot B et lot C** : non commencés, comme demandé.
- **Aide et parcours** : les phrases qui nomment la « palette Annotation » et sa place « à gauche » sont encore dans l'app (lot C). D'ici là, l'aide décrit l'écran d'avant.
- **Stock** : rien n'est écrit chez l'utilisateur tant qu'il ne touche pas « Détacher ». La géométrie enregistrée de la palette Annotation (`-geometrie`) reste en place et resservira si la barre est détachée.
- **Modélisation ouverte après Annoter** : la palette de la Modélisation et la barre d'Annoter (cachée avec sa section) portent les mêmes ids, comme le faisaient déjà la palette d'Annoter et celle de la Modélisation avant ce lot. Pas de changement, pas mesuré plus loin. Issue : inscrire et continuer, si Grégoire le vit.

## Ce qui reste ouvert, sans trancher

- **Portrait (820 pt)** : il manque environ 300 px pour une seule rangée (872 px d'outils pour 573 disponibles). Trois issues : les deux rangées d'aujourd'hui (97 px pris à la copie), un défilement de la barre (à condition de sortir les menus de la barre, sinon ils sont rognés), ou la barre détachée par défaut en portrait (la copie perd alors 212 px de large, comme avant).
- **« Détacher » en icône ou en mot** (choix 2).
- **« Personnaliser » dans la barre** (choix 1) : à garder là, ou à ranger dans le menu « Annoter ▾ ».

Captures : `/mnt/project-files/plan-1.276/lot-A/` (barre à 1 180, menus Lignes et Couleur, barre détachée, portrait).

## Retouches du 15 déc. (soir, après l'essai de Grégoire sur l'iPad)

- **Le triangle des boutons à choix** (« à peine visible ») : dessiné en CSS, 10 × 6 px, pleine opacité, à la place du caractère « ▾ » de 9 px. Il vaut pour « Annoter », Formes, Lignes, Couleur, et Épaisseur qui n'en avait pas (supposition : il ouvre un choix, il porte donc le même signe). Le caractère reste dans le HTML à taille nulle : le libellé se lit toujours « Annoter ▾ ».
- **Les bandes arrondies** (« comme dans la barre du haut ») : six bandes soudées remplacent les filets de séparation (Déplacer · Sélection · Dupliquer ; Stylo · Surligneur · Texte ; Formes · Lignes ; Couleur · Épaisseur ; Annuler · Supprimer · Rétablir ; Personnaliser · Détacher). « Verrouiller » et « Effacer la page » restent seuls. Le liseré est une ombre : les boutons gardent 44 pt, la barre sa hauteur.
- Mesures : Vitest 14 448 / 14 448 (sentinelle 467 : 93 → 94, `boutons` de `_bandeBarre`). Chromium, 12 fichiers qui touchent la barre : banc de la barre 11 / 11 (deux essais neufs) ; rouges restants = les trois déjà rouges sur main (« trois étiquettes », « cercle pointillé », « voie des fichiers », ce dernier rejoué sans la retouche : même rouge). WebKit : pas joué.
- **Les extrémités dessinées** (« Double » sortait en emoji sur l'iPad, malgré son sélecteur U+FE0E) : Début, Double, Fin et Aucune sont quatre dessins du même trait (1,5, couleur du texte), dans le menu Lignes de la barre et dans les deux versions de la palette détachée. Les bulles perdent leur flèche entre parenthèses. Sentinelles : `sentinelle-fleches-en-texte` (témoin déplacé vers les Nouvelles, essai neuf : plus de flèche en caractère dans `MODES_POINTES`), 467 : 94 → 95. Vitest 14 449 / 14 449 ; banc de la barre 12 / 12, `palettes-une-famille` et `palette-annotation-disposition` verts (Chromium). **Pas vu sur un iPad** : c'est là que le défaut paraissait.
- **Deux bancs d'Évaluer que je n'avais pas joués** (signalés par le lot B) : `palette-retroaction-compacte` « la mesure du rapport » était rouge à cause du lot A. Le champ de la rétroaction perd 51 px en hauteur (446 → 395 à 1 180 px), exactement la hauteur de la deuxième barre : c'est le prix de la barre, pas un défaut. Le plancher du banc descend de 443 à 392, avec la mesure en commentaire. Les autres rouges de ces deux fichiers sont déjà rouges sur main `4d4c360` en Chromium (« la bulle », « les largeurs », « Évaluation suit une Rétroaction élargie ») ou verts rejoués seuls (« un niveau choisi », « décocher Contexte »).
