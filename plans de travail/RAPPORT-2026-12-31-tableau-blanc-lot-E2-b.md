# Tableau blanc, lot E2-b : régler, accrocher, aligner

31 décembre 2026. Branche `lot/tableau-blanc-e2-b`, sur `lot/tableau-blanc-e2-a` (PR n° 426). Brouillon : ni assemblage, ni version, ni mise en ligne.
Mandat : consigne du lot E (`CONSIGNE-2026-12-31-lot-E.md`), § 5. Les § 6 et 7 (E2-c, E2-d) suivent, chacun dans sa PR.

## 1. Ce qui est fait

- **Les poignées de réglage.** Un signe pris montre, en plus de ses coins et de sa poignée ronde, des poignées **violettes** :
  - **ouvrir** : un faisceau (cadrage, lumière), un angle, une porte. Le faisceau s'ouvre de 2 à 80 degrés et s'allonge ; l'angle s'arrête sur les angles usuels (30, 45, 60, 90, 120, 180) ; la porte va de 0 à 170 degrés.
  - **étirer** : une fenêtre, un mur, une table. On tire un bout, l'autre ne bouge pas.
  - **pivoter** : la tête d'un personnage tourne vers le doigt et s'arrête sur les quarts de tour ; les épaules restent.
- **Une ligne posée seule** (flèche, tiretée, courbe…) ne montre plus de cadre : on la prend par ses deux bouts, et son milieu la courbe. Ramené près du milieu, il la redresse.
- **« Retourner »** (bouton sur le tableau, quand un signe est pris) : sa gauche passe à droite, sur place.
- **Dans l'atelier**, un menu « Poignée » dit quelle poignée portera la pièce prise : Aucune, Pivoter, Étirer. Une pièce qui s'ouvre (angle, faisceau) n'a pas le choix : elle s'ouvre. Deux pièces de plus dans la bande : « Angle » et « Faisceau ».
- **Accrocher.** Un signe déposé sur un signe plus grand s'y accroche : il le suit quand on le déplace, le tourne, l'agrandit ou le retourne. Un bout de ligne déposé sur un signe le suit aussi, l'autre bout reste où il est. Pendant le geste, le support visé se marque en vert. On décroche en tirant ailleurs, ou par « Décrocher » (bouton montré seulement quand ce qui est pris est accroché).
- L'accrochage tient après rechargement, Annuler, « Dupliquer » (la copie suit la copie), « Grouper », « Dégrouper », « Verrouiller » et « Déverrouiller ».
- **L'aimant.** À six pixels d'écran ou moins de l'alignement, ce qu'on déplace se pose sur l'axe du voisin (bord sur bord, milieu sur milieu) et un trait rose le montre. Le bouton « Aimant » l'allume et l'éteint ; l'appareil s'en souvient. Au-dessus d'un support, l'accrochage l'emporte.
- La table des tableaux d'exemple s'étire.
- Une phrase de plus dans l'Aide (Animation, « Un tableau vide »).

**Pas dans ce lot** : les étapes (E2-c) ; emojis, SVG, contour à points, formules, partage de signes (E2-d).

## 2. Choix de code

- `js/tableau-blanc-reglages.js` (neuf, pur, sans écran) : les trois calculs du lot. Où sont les poignées et ce que chacune change ; qui s'accroche à quoi et où va ce qui suit ; l'aimant. Tout y rend des **copies** : un geste ne change jamais un objet posé, et un seul Annuler remet le support et ce qu'il porte.
- **Ce qui s'écrit dans un signe** (rien d'autre n'est ajouté au tableau, aucune clé neuve) :
  - `pg` : `'pivoter'` ou `'etirer'`, sur la pièce ou sur le signe d'un groupe. « Ouvrir » ne s'écrit pas : il tient à la sorte de pièce.
  - `acc` (l'id du support) et `ap` (quatre nombres : la place, l'angle et le sens **dans le repère du support**).
  - pour une ligne seule : `ac1`, `ac2` (le support de chaque bout) et `ab` (les deux places).
- **Un support absent ne change rien** à ce qu'il portait : si l'on supprime une table, le pion reste où il est et garde son lien ; Annuler remet la table et le pion la suit de nouveau.
- `sur` reste réservé à l'attache aux images (lots C et D). L'accrochage entre signes est une autre relation, d'autres champs.
- Un fichier reçu : `pg` hors des deux valeurs, un id de plus de 80 caractères, une pose qui n'est pas une liste d'au plus quatre nombres sont refusés par le lecteur de signes.
- Corrigé dans mon propre lot E2-a : la phrase de l'Aide annoncée au rapport d'E2-a n'était pas dans le commit. Elle est ajoutée sur la branche d'E2-a (`a298c9dbc`) et reprise ici.

## 3. Preuves (Chromium du nuage)

1. **Banc unitaire entier** : 17 867 essais verts (1 262 fichiers). Neuf : `tableau-blanc-reglages.test.js` (46 essais).
2. **Banc neuf au navigateur** `tests/integration/tableau-blanc-reglages.spec.js` : 13 essais verts. Poignées (faisceau, table, tête, ligne seule, atelier), accrocher (six essais : déposer, tourner et retourner, décrocher, bout de ligne et rechargement, dupliquer, étirer), aimant (trois essais).
3. **Bancs voisins** (tous ceux du tableau blanc et de la modélisation) : 219 essais, 215 verts, 4 sautés, aucun rouge.
4. **Un seul Annuler** remet le support et ce qu'il porte ; le signe réglé reste pris ; l'original n'est jamais changé (jugé au banc unitaire sur chaque calcul).
5. **Fluidité** : 300 signes dont 40 accrochés à une table qu'on déplace. Le calcul ajouté à chaque pas du doigt (aimant, support visé, ceux qui suivent) prend 0,24 ms ; la prise en main, 6 ms. Script : `mesures-lot-e2b.test.js`.
6. **820 px de large** : « Retourner », « Aimant » et le menu « Poignée » tiennent dans la fenêtre (jugé au banc, captures `e2b-tableau-820` et `e2b-atelier-820`).
7. **Protections retirées : 74 sur 74 mordent** (48 au banc unitaire, 26 au navigateur). Neuf ne mordaient pas au premier passage : huit essais durcis, une condition redondante retirée du code. Relevé au § 6.
8. Sentinelles : le plafond de complexité reste à 411 (deux fonctions du lot scindées).

**Pas joué** : Safari, l'iPad, le Pencil. Sur l'iPad, la taille des poignées violettes sous le doigt et la distance de l'aimant sont à éprouver. Pas de capture en thème sombre.

## 4. À valider par Grégoire

Mots :

1. Sur le tableau : « Retourner » (bulle : « Retourner le signe pris : sa gauche passe à droite »), « Décrocher » (bulle : « Ce qui est pris ne suit plus l'objet sur lequel il est posé »), « Aimant » (bulle : « Allumé : ce que tu déplaces s'aligne sur ses voisins. »).
2. Dans l'atelier : les pièces « Angle » et « Faisceau » ; le menu « Poignée » et ses choix « Aucune », « Pivoter », « Étirer », « Ouvrir » (bulle : « La poignée de réglage que porte la pièce prise, une fois groupée dans un signe »).
3. La phrase de l'Aide : « Un signe pris montre des poignées violettes pour le régler : ouvrir un faisceau, étirer une table, pivoter une tête. Déposé sur un signe plus grand, il s'y accroche et le suit ; « Décrocher » le libère. « Retourner » le met en miroir. « Aimant » aligne ce que tu déplaces sur ses voisins. »

Suppositions :

4. L'accrochage joue **entre signes** seulement. Un trait du stylo, un texte ou une forme de la barre d'Annoter ne s'accrochent pas à un signe (ils gardent leur attache aux images, comme avant).
5. Un signe s'accroche au **plus petit** signe plus grand que lui sous son milieu. Une ligne, un angle, un faisceau, un signe fait de traits à la main ne servent pas de support.
6. Un schéma verrouillé ne montre aucune poignée de réglage et ne s'accroche à rien : on le déverrouille d'abord.
7. Une ligne posée seule n'a plus de coins ni de poignée ronde : ses deux bouts suffisent à la tourner et à l'allonger.
8. Étirer une table ne déplace pas ce qu'elle porte (limite acceptée le 27 déc.) ; le pion garde sa place à l'écran et sa nouvelle place sur la table.
9. Deux signes pris ensemble, l'un accroché à l'autre, restent accrochés quand on les déplace.
10. « Décrocher » est un bouton, en plus de « tirer ailleurs » : utile quand on veut laisser un pion sur une table sans qu'il la suive.
11. L'aimant est une préférence de l'appareil, allumé par défaut. Il ne joue qu'en déplaçant (pas en agrandissant ni en traçant), et seulement sur des voisins visibles et proches (moins de 380 px d'écran). Un trait du stylo n'attire pas et n'est pas attiré.
12. Les couleurs : poignées de réglage violettes, support visé en vert, trait de l'aimant en rose.
13. La table des tableaux d'exemple s'étire ; les autres signes fournis gardent ce que leur sorte donne (faisceau, porte, fenêtre, mur, tête).

## 5. Trouvailles

- Dans mon propre lot E2-a, corrigé (§ 2) : la phrase de l'Aide manquait au commit.
- Inscrit, non traité (déjà aux rapports d'E1 et d'E2-a) : « Tout voir » coupe un peu le bas d'un grand tableau.

## 6. Relevé des protections retirées

Banc unitaire (48) : schéma verrouillé sans poignée ; tête seule sans pivot ; ligne dans un signe seulement si marquée ; pièce au fond d'un groupe ; régler rend une copie ; faisceau borné ; bout opposé fixe ; largeur minimale ; pièce unique à l'origine ; crans du pivot ; pivot d'une pièce en miroir ; crans de l'angle ; courbure qui suit ; milieu qui redresse ; étirer seulement avec une largeur ; poignée du groupe sur le signe ; retourner sur place ; plus grand que lui ; le plus petit support ; ni ce qu'on déplace ni ce qu'il porte ; objet caché ; signe de traits ; schéma verrouillé libre ; angle et faisceau ne portent rien ; déposé dans le vide ; marge du bout en pixels d'écran ; un seul bout jugé ; bout libéré ; suivre rend une copie ; sens du support ; inchangé, le même objet ; chaîne, supports d'abord ; de proche en proche ; raccrocher à la nouvelle pose ; décrocher rend une copie ; six pixels d'écran ; un bord ne vise pas un milieu ; voisins proches ; grouper porte l'accrochage ; grouper porte la poignée du groupe ; hors du groupe, décroché ; libérer rend l'accrochage ; la pièce enveloppée ne le garde pas ; verrouiller le garde ; dupliquer suit les ids neufs ; poignée inconnue refusée ; accrochage borné (pièce, puis signe).

Navigateur (26) : poignées de réglage montrées ; réglage avant un coin ; ligne seule sans coins ; menu « Poignée » selon ce qui est pris ; bouton éteint pour une sorte qui s'ouvre ; accrocher au dépôt ; support visé pendant le geste ; ce qui est accroché passe en main ; ce qui suit bouge avec le support ; tourner ; retourner ; « Retourner » montré ; tiré ailleurs, décroché ; « Décrocher » montré seulement si accroché ; bout de ligne déposé ; bout de ligne visé ; la copie suit la copie ; pris avec son support, il y reste ; étirer ne déplace pas ce qui est porté ; la pose est notée de nouveau ; l'aimant aligne ; il s'éteint ; l'appareil s'en souvient ; le bouton dit son état ; l'accrochage l'emporte ; un trait n'attire pas.

Scripts : `/mnt/project-files/tableau-blanc/lot-e/retraits-lot-e2-b.py` (unitaire) et `retraits-navigateur-lot-e2-b.py`.
