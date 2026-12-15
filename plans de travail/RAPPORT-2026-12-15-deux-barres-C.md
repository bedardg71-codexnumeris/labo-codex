# Rapport du lot C de la 1.276 : l'aide et les parcours assistés

15 déc. 2026, session du nuage (Fable). Consigne : `/mnt/project-files/plan-1.276/CONSIGNE-1.276-deux-barres.md` (14 déc.), section « Lot C ».

- Branche : `lot/deux-barres-C-aide-parcours-2026-12-15`, partie du lot B (`lot/deux-barres-B-evaluer-2026-12-15`, sommet `0f5cf42`). PR en brouillon vers la branche du lot B. Aucune fusion, aucune release, aucune mise en ligne.
- Textes : `plans de travail/TEXTES-2026-12-15-deux-barres.md`, D20 à D38, PROPOSÉS, déjà dans le code. Les phrases qu'ils remplacent étaient validées (28 oct., 19 et 22 nov.).

## Le relevé, refait sur la branche du lot B

**Les cibles des parcours.** La consigne en comptait environ 16 sur main. Sur la branche du lot B, aucune ne vise un élément disparu : les lots A et B ont déplacé les nœuds sans changer leurs ids.

| Fichier | Cible | État sur le lot B |
|---|---|---|
| `js/parcours-commentaires.js` (5) | `#travaux-btn-actions` et son menu (l. 767, 779, 785, 1331) ; `#btnVerrouillerEvaluation` (l. 597) | les deux sont dans la deuxième barre, mêmes ids : les flèches y vont |
| `js/parcours-commentaires.js` | `zonesEvaluation` : `travaux-eval-gauche` | ne sert plus que sans fichier, où le panneau existe encore |
| `js/parcours-recevoir.js` (4) | `#travaux-btn-actions`, `#travaux-btn-evaluer` (l. 637-638) ; `#btnVerrouillerEvaluation` ; témoin `travaux-palette-eval-droite` | inchangés, valides |
| `js/parcours-recevoir-modele.js` (3) | outils d'Annoter (lot A : `#travaux-barre2-annoter`) ; titres des palettes Évaluation et Rétroaction | valides |
| `js/parcours-evaluer.js` (1) | `#btnVerrouillerEvaluation` | ce parcours évalue sans fichier : le panneau « Paramètres » y existe encore |
| `js/accompagnement-contenu-hover.js` | bulle `eval-btn-reinitialiser` | le bouton garde son `data-tooltip` dans la barre ; sa phrase était fausse (D34) |

Une cible AJOUTÉE : dans « Recevoir », bulle 6 avec fichiers, la ligne qui parle de « Paramètres » montre maintenant le bouton `#travaux-barre2-parametres` (une flèche y va). Avant, la palette « Paramètres » était à l'écran et se passait de flèche ; un menu fermé, non.

**Les phrases.** 3 phrases de parcours (dans 4 bulles), 14 passages de l'aide (12 réécrits, 2 neufs) et 2 bulles d'aide au survol. Le compte de la consigne (11 phrases de parcours) était fait sur main ; la plupart nomment les palettes « Codes », « Tampons », « Évaluation » et « Rétroaction », qui n'ont pas bougé. Aucune phrase de parcours ne nommait la « palette Annotation ».

## Ce qui est fait

- **Aide** (`index.html`, cartes « La bibliothèque », « Annoter et évaluer un travail », « Utiliser les jetons », « Copies non remises… ») : D20 à D33. L'encadré « Mode Évaluer — 3 panneaux » devient « une barre, deux palettes », avec une ligne pour le formulaire sans copie, qui garde ses trois panneaux.
- **Bulles au survol** : D34 (« Effacer la saisie » dit ce qu'il vide, et la question) et D35.
- **Parcours** : D36 (« Automatiser tes commentaires », les deux temps), D37 et D38 (« Recevoir », « Nous faisons », voie des fichiers). Les voies sans fichier ne changent pas.
- **Sentinelles des mots** (`sentinelle-parcours-commentaires-2026-11-22`, `sentinelle-parcours-recevoir-2026-11-09`) : elles exigent les mots des consignes de novembre. Elles portent maintenant les retouches D36 à D38 (`tests/unit/_helpers/textes-2026-12-15-deux-barres.js`), recopiées du tableau des textes et non lues dedans (`plans de travail/**` est ignoré par la CI, `sentinelle-ci-paths-ignore` l'interdit) : une phrase de parcours changée sans y être portée rougit, et une retouche qui ne trouve pas sa ligne aussi. Vues rouges avant (5 essais), vertes après.
- Jetons `?v=20261215d` : les trois parcours touchés et `accompagnement-contenu-hover.js`.

## Choix faits seul (à confirmer)

1. **« la deuxième barre »** dans l'aide, **« la barre »** dans les bulles des parcours. Ce mot n'est écrit nulle part à l'écran.
2. L'aide corrige en passant trois mots périmés du même encadré : « Actions ▾ » (le bouton dit « Annoter ▾ »), « Ligne, Pointillé, Vague » (les tuiles disent « Droite, Pointillée, Ondulée ») et l'absence du polygone.
3. Deux lignes neuves dans l'aide : « Détacher » (D25) et « Sans copie » (D29).
4. « touche « Annoter ▾ », en haut de la production » reste tel quel : la barre est au-dessus de la production.
5. Dans le modèle de « Recevoir », « La palette « Évaluation » reprend ce que porte la production : sa grille, son échelle et sa cartouche » reste : la palette montre bien les critères, les niveaux et la rétroaction.

## Trouvailles, inscrites sans les corriger

- `'eval-page'` (`accompagnement-contenu-hover.js`, « Sélectionne les paramètres à gauche… ») : aucune bulle ne la porte (`grep data-tooltip`), phrase laissée.
- Le `title` d'« Effacer la saisie » (`index.html`, « Réinitialiser le formulaire en conservant les sélections ») date d'avant le lot B et double la bulle D34 : laissé.
- `docs/refonte-textes/infobulles-T5` et `T6` citent les anciennes bulles : documents d'archive, laissés.

## Essais

- Vitest entier, après le rebase sur `0f5cf42` : 14 453 verts sur 14 455. Les deux rouges sont connus et ne viennent pas de ce lot : `sentinelle-anticache-fichiers-modifies` (jetons du 15, build du 14 ; pour l'assemblage) et `sentinelle-858` (un `indexOf` dans `sentinelle-fleches-en-texte.test.js`, retouche du lot A, signalé au lot A).
- Chromium, au doigt selon chaque banc : `parcours-8-commentaires-2026-11-09`, `je-regarde-recevoir-2026-11-17`, `je-regarde-commentaires-2026-11-22` verts. `nous-faisons-recevoir-2026-11-19`, voie des fichiers : INTERMITTENT, avec ou sans ce lot (branche du lot B seule : 1 rouge sur 3 passages ; avec le lot C : 2 sur 3, puis vert), toujours au même endroit, le passage de la bulle 6 à la 7 après le choix des deux niveaux. Le rapport du lot A le notait déjà intermittent. Quand il passe, il passe avec les phrases D37 et D38 et la flèche neuve vers « Paramètres ».
- Le verdict WebKit se joue sur le Mac à l'assemblage.

## Collisions

- **PR 140 (#1239, en-tête resserré, revenue dans la 1.276)** : ce lot ne touche ni `styles.css` ni la hauteur sous l'en-tête. Collision de fichier : `index.html` seulement (jetons `?v=`). Deux points à regarder à l'assemblage : (1) le correctif des bulles de la PR 140 et la flèche neuve de D37 visent la même zone haute de l'écran : rejouer `nous-faisons-recevoir` à 820 de large ; (2) si la PR 140 retouche l'aide de l'en-tête, pas de recouvrement mesuré avec les cartes d'aide de ce lot.
- **1.275 sur main** : `index.html` (jetons), et l'aide si la PR 139 (traces d'apprentissage) a touché « La bibliothèque » (D20 est dans ce paragraphe des tampons).

## Source ou stock

Rien n'est écrit chez l'utilisateur : des phrases et une flèche.

## Ce qui reste

- La validation de D20 à D38 par Grégoire (page « Textes à valider »).
- L'intermittence de `nous-faisons-recevoir` (voie des fichiers, bulle 6 vers 7), à inscrire si le Mac la voit aussi.
