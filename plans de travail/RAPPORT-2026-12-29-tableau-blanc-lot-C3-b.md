# Tableau blanc, lot C3-b : le Pointeur, une luciole

29 décembre 2026. Branche `lot/tableau-blanc-c3-b`, à la suite de C3-a (PR n° 354). Brouillon : ni assemblage, ni version, ni mise en ligne. Version visée : 1.313.0.

## 1. Ce que ça fait

- « Pointeur », sous le bouton du Stylo (un premier toucher prend le dernier des deux, un second ouvre le choix), montre sans écrire : une luciole paraît sous le doigt, le stylet ou la souris, le suit, puis s'éteint quand on lève.
- Partout dans le Tableau blanc : tableau vide, images, pages de PDF, vidéos, documents ouverts avec « + Ouvrir ». Pas sur les copies d'Annoter.
- Sur une vidéo qui joue, son passage est gardé et reparaît au même moment à chaque lecture. Ailleurs, vidéo arrêtée comprise, rien n'est gardé.
- Sa couleur et sa grosseur (10 à 60 px, 24 au départ) se choisissent avec les boutons de la barre. La grosseur est à elle ; la couleur est partagée avec les autres outils.

## 2. Comment on y est arrivé

- 27 déc. : un trait éphémère de quelques secondes, essayé sur la page d'essai. Codé le 29 au matin, comme un bouton à part, puis sous le bouton du Stylo (demande de 10 h 20).
- 10 h 47, Grégoire : le pointeur ne trace pas de ligne, seulement un point, aussi sur les PDF et les images, avec l'aspect d'une luciole du suivi du groupe. Accepté à 10 h 49 : passages gardés sur une vidéo seulement ; perte assumée, un point n'entoure rien.
- Le trait, ses durées et son canevas sont retirés du code.

## 3. Comment c'est fait

- `js/tableau-blanc-pointeur.js` : la luciole est un élément de la page, déplacé par transformation. Le rejeu ne lit pas l'horloge : il ne dépend que de l'instant du film.
- Objet gardé : `{ id, k: 'pointeur', c, e, p: [x, y, ms…], sur, sl, t }`. Aucune clé neuve.
- Un vrai outil de la barre (`OUTILS.pointeur`), offert seulement où la barre est celle du Tableau blanc.
- Stock : les traits éphémères des essais de ce matin (codex fictif) se rejouent en petites lucioles. Aucun n'a été mis en ligne.

## 4. Preuves, sous Chromium

- Banc du Pointeur : 9 essais. Un essai de plus sur un document ouvert, à la souris et au doigt, et au retour dans Annoter.
- Neuf protections retirées une à une : neuf rouges.
- Bancs voisins (tableau, Annoter, palettes) : verts, sauf un rouge déjà présent avant ce changement, aux mêmes chiffres (`annotation-formes-fermees-polygone.spec.js:108`, le cercle pointillé, sous le Chromium du nuage).
- **Pas joué** : Safari, iPad, Pencil, vrai film.

## 5. À valider par Grégoire

1. « Écrire ou montrer », le titre du petit menu.
2. L'Aide : « « Pointeur », sous le bouton du Stylo touché une seconde fois, montre sans écrire : une luciole suit ton doigt ou ton stylet, sur un tableau comme sur un document, et s'éteint quand tu le lèves. Sur une vidéo qui joue, son passage est gardé et reparaît au même moment à chaque lecture ; la Gomme l'enlève pendant qu'elle est allumée. »
3. La luciole garde sa grosseur à l'écran quand on agrandit le tableau.
4. Vidéo arrêtée, le Pointeur ne pose pas de marqueur.
