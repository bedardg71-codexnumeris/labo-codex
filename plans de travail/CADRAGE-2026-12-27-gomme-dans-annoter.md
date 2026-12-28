# Une gomme dans Annoter : cadrage (27 déc. 2026)

État : cadrage APPROUVÉ, sert de consigne. Codage approuvé par Grégoire le 27 déc. (12 h 49), pour la 1.307, à lancer après la 1.306, PR en brouillon. Mise en ligne PAS approuvée.
Lu et mesuré sur main 3bcb20e (1.304.0). Numéros de ligne à relire au codage : la 1.305 et la 1.306 passent avant.

## Demande
Grégoire, 27 déc. : « La gomme aurait sa place dans la page "annoter" maintenant que le trait au stylo est plus fluide. » Usage confirmé : effacer vite plusieurs petits traits d'écriture manuscrite.

## Faits établis
1. **Annoter a déjà eu une gomme.** Retirée le 20 oct. 2026 à sa demande (#1124, annoncé dans les Nouvelles) : elle n'effaçait plus que le surligneur depuis le 21 février, pas le stylo. Une sentinelle (`sentinelle-1124-gomme-retiree.test.js`) interdit son retour : à remplacer, en citant la décision du 27 déc.
2. **Depuis la 1.287, Sélection prend le mot entier** (champ `mot`, #1377). Reprendre une seule lettre oblige à passer par le rectangle de sélection. La gomme comble ce manque.
3. **Annuler et Rétablir savent déjà** traiter une suppression groupée (`suppression-multiple`, js/travaux-annotation.js). Aucun type neuf, aucune donnée neuve : codex, export PDF et anciennes productions ne changent pas.
4. **La barre n'a pas la place.** Mesuré sous Chromium, au doigt :

| Écran | Place libre | Avec un bouton de plus (45 px) |
|---|---|---|
| 1180 × 820 (iPad Air, paysage) | 30 px | deux rangées, 48 px de moins pour la production |
| 820 × 1180 (portrait) | déjà deux rangées | inchangé |
| 1366 × 1024 | 216 px | une rangée |

5. La détection de Sélection (`trouverAnnotationAuPoint`) ne convient pas telle quelle : elle compare aux points du trait et non aux segments, avec un seuil de 2 % de la page (environ 20 px à l'horizontale, davantage à la verticale), qui grandit avec le zoom.

## Comportement proposé
1. La gomme enlève **le trait entier** qu'elle touche, comme dans la page d'essai du tableau blanc. Une lettre en trois traits part en trois contacts, ou d'un seul passage. Un mot écrit en cursive sans lever le stylet part d'un coup.
2. Les traits disparaissent pendant le geste. Un passage = **un seul « Annuler »**.
3. **DÉCIDÉ (Grégoire, 27 déc. 12 h 48) : elle n'efface que l'écriture au Stylo.** Les codes, tampons, textes, formes et surlignages restent, même traversés. Raison : un code effacé par mégarde change le compte des erreurs, donc possiblement la note.
4. Pencil et souris seulement. Le doigt continue de faire défiler la page, comme avec le Stylo.
5. Rayon fixe de 12 px à l'écran (valeur de la page d'essai), quel que soit le zoom. Aucun réglage.
6. La gomme reste active jusqu'à ce qu'on reprenne un autre outil. Raccourci : E, comme avant.
7. La Modélisation la reçoit aussi : elle monte la même barre.

## Place des boutons
**DÉCIDÉ (Grégoire, 27 déc. 12 h 48)** : un seul bouton « Gomme », qui absorbe « Effacer la page ». Un premier toucher prend la gomme, un second ouvre un menu avec « Effacer la page » (geste de Formes et Lignes).

**DEMANDÉ (Grégoire, 27 déc. 12 h 49)** : « les outils de la gomme, de l'option annuler, reprendre, effacer la page ou effacer la sélection ne devrait pas être situé à droite dans la toolbar, mais à gauche, à côté des outils de sélection. »

**DÉCIDÉ (Grégoire, 27 déc. 13 h 01, « l'ordre de la barre convient. j'accepte les remplacements »)**, image `barre-proposee-1180.png`, de gauche à droite :
1. mode, Verrouiller ;
2. Position, Sélection, Dupliquer, Supprimer la sélection, Gomme ▾ ;
3. Annuler, Rétablir ;
4. Stylo, Surligneur, Texte ;
5. Formes, Lignes ;
6. Couleur, Épaisseur ;
7. au bout à droite, Personnaliser et Détacher (inchangés).

La corbeille quitte donc sa place entre Annuler et Rétablir (partie C du 31 oct.) : la sentinelle #1124 et `deux-barres-annoter.spec.js` se réancrent sur cet ordre.

Mesuré en déplaçant les vrais boutons dans la page, sous Chromium, au doigt :

| Écran | Avant | Après |
|---|---|---|
| 1180 × 820 | une rangée, 30 px libres | une rangée, 110 px libres |
| 820 × 1180 | 101 px de haut | 101 px de haut |
| 1366 × 1024 | une rangée, 216 px libres | une rangée, 296 px libres |

Non vu : Safari et l'iPad. La Modélisation suit, puisqu'elle monte la même barre. La palette détachée reprend le même regroupement (supposition). Le tableau blanc, qui imite cette barre, prendra le même ordre.

## Hors du lot
- Effacer une partie d'un trait : il faudrait le couper en deux et refaire son lissage. À reprendre si l'usage le demande.
- Double toucher du Pencil pour passer à la gomme : non vérifié dans Safari ; ne pas le promettre.

## Pour le codage
- js/travaux-outils.js : `OUTILS.gomme`, `RACCOURCIS_OUTILS_DEFAUT` (ne pas écraser une touche déjà prise), `NOMS_TUILES_ANNOTATION`, `afficherRaccourcis`, et les trois listes d'outils (palette compacte, tuiles, barre).
- js/travaux-annotation.js : une branche dans `onPointerDown`, `onPointerMove`, `onPointerUp`, sortie dans des fonctions à part (cliquet de complexité). Distance en pixels d'écran, segment contre segment, sur les points coalescés, pour qu'un geste rapide ne saute pas un trait fin ; un trait d'un seul point (point du i) compte aussi.
- Ne redessiner que si un trait part. Une seule sauvegarde et une seule entrée d'annulation, au lever du stylet. Geste interrompu (`pointercancel`) : les traits reviennent. Garder l'ordre des traits à l'annulation (aujourd'hui, ils reviennent à la fin de la liste).
- Les anciens traits du Stylo (sans `mot` ni `largeurAuTrace`) s'effacent aussi ; les anciens traits `tool: 'surligneur'` suivent la règle du surligneur.
- Icône neuve `icons/luciole/gomme.svg`, de la même main que les autres ; aucun emoji.
- Aide : la ligne « Effacer » du mode Annoter. Relire les parcours assistés qui montrent la barre ou « Effacer la page ». Une ligne de Nouvelles, à soumettre.

## Essais
Un trait, plusieurs traits d'un passage, un geste rapide, le point du i, une lettre d'un mot ; un code, un tampon, un texte et un surlignage traversés ; Annuler puis Rétablir ; zoom ; doigt qui défile ; geste interrompu ; Modélisation ; barre détachée ; barre à 1180 et 820. Bancs à réancrer : `deux-barres-annoter.spec.js` (ordre et nombre des boutons), sentinelle #1124. Puis WebKit sur le Mac et le Pencil sur l'iPad.
