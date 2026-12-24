# Rapport : les écarts restants de #1080 et de #1081 (1.289, lot B)

23 déc. 2026, Fable, dans le nuage. Consigne : `CONSIGNE-2026-12-22-corriger-son-materiel.md`, lot B seulement.
Branche `lot/1.289-b-ecarts-materiel-1080-1081`, partie de `lot/1.288-b-alertes-678-2026-12-23` (PR n° 233) au lieu de `main` : accord de Grégoire du 23 déc. (coder la 1.289 avant la mise en ligne des versions précédentes). PR en brouillon, empilée sur la PR 233. Ni fusion, ni release, ni ligne dans `js/changelog-data.js`.

## Ce qui est codé (treize entrées)

| Entrée | Ce qui change | Fichier |
|---|---|---|
| 3.17 | Dupliquer une production écrit par `modifierEtAnnoncer` (geste « Dupliquer la production ») : un échec est dit par le témoin, rien n'est redessiné | productions-liste.js |
| 4.5 | Cartouche dont la grille ou l'échelle a disparu : le menu montre « ⚠ grille introuvable (id) » (ou « échelle »), par `poserReferenceSelect` ; enregistrer ne l'efface pas (l'enregistrement lit la cartouche, pas ces menus) | cartouches.js |
| 4.29 | « Fermer » dans la fiche d'une pratique, à côté de « Supprimer » | index.html, pratiques-gestion.js |
| 4.31 | Le refus « aucune cible » est dit par le témoin et y reste jusqu'à la première cible enregistrée | pratiques-gestion.js |
| 4.36 | PDF d'une sommative en « Niveau de performance » : ni moyenne ni note ; chaque production donne son niveau dans son échelle | synthese-retroaction-data.js |
| 4.49 | L'idée est dite inspirée de sa source, sans guillemets de citation, dans l'assistant et dans le guide | wizard-pratique-v2.js, guides-pedagogiques.js |
| 4.111 | Le message des liens passés à « se réactive dans » nomme les liens | planification-carte.js, styles.css |
| 4.115 | Recherche de la carte sur écran tactile : champ de 44 px, croix de 44 × 44 | styles.css |
| 4.142 | Cartes à reprendre : ordre du calendrier, la session la plus récente d'abord (a2026 avant h2026) | planification-donnees.js, trimestre-v2-liste.js |
| 4.154 | Guide de la carte : flèches de 44 px, points de 8 px dans une cible de 22 px, références en italique sous un filet, comme les guides pédagogiques | styles.css |
| 4.169 | Les deux tableaux de la pratique (types de travaux, ensembles) : la corbeille commune, plus de bouton rouge plein | pratiques-gestion.js |
| 4.184 | Import que le menu des dossiers ne montre pas : signalé dans les cinq familles | bibliotheque-ui.js |
| 4.186 | Fenêtre de partage : la liste réelle de ce que le fichier contient, par type et par nom | partage-export.js, styles.css |

## Textes à valider

- **T1 (4.49, assistant, étape de la dénotation).** « Suggestion statistique : un ancrage facultatif calculé à partir des niveaux atteints par cible. L'algorithme propose, le jugement tranche : tu peux toujours t'écarter de cette suggestion. Idée inspirée de Bruno Voisard, « La machine à produire des notes » (Substack, 4 mai 2026). » (phrase de la consigne, telle quelle)
- **T2 (4.49, guide « Choisir en conscience », à la fin du paragraphe « Le jugement professionnel prime »).** « L'idée que l'algorithme propose et que le jugement tranche est inspirée de Bruno Voisard, « La machine à produire des notes » (Substack, 4 mai 2026). »
- **T3 (4.111, message au bas de la carte).** « 2 liens mis à jour, « se réactive dans » : A → B ; C → D. » Au-delà de quatre liens : « … ; et 2 autres. »
- **T4 (4.184, sous « Import réussi »).** « Aucune n'apparaît dans la liste : le menu des dossiers montre « Session passée ». Choisis « Tous les dossiers » pour les voir. »
- **T5 (4.186, fenêtre « Exporter pour partager »).** « Le fichier contient aussi, pour que tout fonctionne chez la personne qui l'importe : » puis une ligne par ressource : « Grille : « Analyse littéraire » », « Échelle : « IDME » », « Cartouche : « … » ». Remplace « Le package embarque aussi N ressource(s) liée(s) (grille, échelle et cartouches associées)… ».
- **T6 (4.31, témoin).** « Non enregistré – Modifier la pratique : ajoute au moins une cible : sans cible, aucune note ne peut dépasser 59. » Les mots du motif sont ceux du 23 sept. ; le témoin les amorce en minuscule, comme ses autres raisons. Deux « : » se suivent.
- **T7 (4.5, menus de la cartouche).** « ⚠ grille introuvable (id) » et « ⚠ échelle introuvable (id) » : les mots déjà en place dans la fiche d'une production. Le « ⚠ » est un caractère, pas une icône : une option de menu ne peut pas porter un dessin.
- **T8 (4.29).** Le bouton « Fermer ».

## Suppositions à confirmer

- **S1 (4.36).** Chaque production montre le NOM de son niveau dans son échelle (« Maîtrisé »), et son code quand l'échelle ne le connaît plus. Le portfolio, lui, montre le code. Les deux blocs ne paraissent jamais sur le même PDF.
- **S2 (4.36).** Une production en points, dans la liste, reste chiffrée (« 62 % ») : elle n'a pas de niveau. Même règle que sa propre copie.
- **S3 (4.36).** Le titre du bloc reste « Note actuelle du cours » et la phrase « Voici les N productions comptées dans ta note », sans chiffre dessous. Ces mots datent du 24 sept. et du 31 oct. ; en niveaux seulement, le titre annonce une note qui n'est pas montrée.
- **S4 (4.111).** Quatre liens nommés au plus, le reste compté ; le message reste de 6 à 12 secondes selon le nombre de liens (3 secondes avant). La console garde la liste entière.
- **S5 (4.184).** Le « dossier replié » de la fiche est devenu le menu des dossiers depuis les fenêtres en deux colonnes. La phrase ne paraît que si ce menu est réglé sur autre chose que « Tous les dossiers ». Les grilles gardent, en dernier recours, leur phrase d'avant (« un filtre d'affichage les masque ici »).
- **S6 (4.154).** Le point actif du guide de la carte prend le bleu des guides pédagogiques (il était gris).
- **S7 (4.29).** « Fermer » ne pose aucune question : une pratique s'enregistre à chaque champ. Il est en haut, à côté de « Dupliquer » et de « Supprimer » (les fiches Grille et Échelle l'ont en bas, avec leurs autres boutons).
- **S8 (4.142).** Avec plusieurs cartes du même cours, le bouton ouvre toujours le choix dans la Bibliothèque ; seul l'ordre change. Il ne désigne pas d'office la plus récente.
- **S9 (4.49).** La sentinelle #690 (aucun nom de personne dans le code) laisse passer la seule ligne qui porte le titre du billet : c'est une référence publiée.
- **S10 (4.31).** La fiche montre toujours « Dénotation » au menu pendant que le témoin refuse (comportement d'avant, non touché).

## Rien à coder (noté au BACKLOG)

- Faits : 3.19, 3.20, 4.22, 3.77, 4.163. Périmés : 4.33, 4.26, 4.178. À relire avant de cocher : 3.66, 3.115. Sans décision : 3.119.
- 4.114 : la croix d'une recherche est une convention (critère du 9 déc.) ; rien à changer. Sa taille tactile est réglée par 4.115.
- 4.53 et 4.183 : **non mesurés**. Lu seulement : l'assistant pose la question de la reprise dans la branche du cumul (`repriseOfferte`), ce qui écrit un bloc de jetons de reprise ; le parcours n'a pas été joué. Restent ouverts.

## Essais

- Vitest : 15 431 verts (1 130 fichiers). Banc neuf `sentinelle-1289-lot-b-ecarts-1080-1081.test.js` (23 essais) ; sept break-tests joués, le banc rougit à chacun.
- Bancs accordés : `sentinelle-717` et `denotation-sans-cible-1347.spec.js` (témoin au lieu de la notification), `sentinelle-941-s1`, `sentinelle-lot-F` (productions-liste 2 → 1), `sentinelle-467` (pratiques-gestion 18 → 16), `sentinelle-690` (S9), cliquet de complexité (`chargerCarte` 38 → 37 ; le compte au-dessus de 15 reste 419), `cartouches-namespacees-par-trimestre-623.spec.js` (T5).
- Chromium (indice seulement) : six fichiers liés au lot, 65 verts, 1 sauté, 1 rouge connu et hors lot (`carac-476-volet2-duplication.spec.js` l. 351, la course déjà notée au lot B de la 1.288).

## Ce qui n'a pas été joué

- WebKit (Safari, iPad) : rien.
- Aucun navigateur pour : le menu « introuvable » de la cartouche (4.5), le PDF en niveaux seulement (4.36), le message des liens (4.111), la recherche et le guide de la carte au doigt (4.115, 4.154), l'ordre des cartes à reprendre (4.142), la phrase du menu des dossiers (4.184), la liste de la fenêtre de partage (4.186, vue seulement par le texte de la fenêtre dans le banc #623). Ces points sont tenus par Vitest.
- Captures (1180 et 820) : seulement la fiche d'une pratique, avec « Fermer » et le témoin du refus. Dossier `captures-lot-b`.

## Source et stock

Aucune donnée enregistrée n'est réécrite. 4.5 ne répare pas une cartouche orpheline : il la montre. 4.142 ne change que l'ordre d'une liste.
