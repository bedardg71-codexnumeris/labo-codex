# Tableau blanc, lot C3-b : le pointeur éphémère

29 décembre 2026. Branche `lot/tableau-blanc-c3-b`, sur C3-a (`590c7548`, PR 354). Brouillon : ni assemblage, ni version, ni mise en ligne.
Départ : quatorze points de C3-a validés (9 h 44) et essai iPad concluant (9 h 48), Grégoire, 29 déc.

## 1. Ce qui est fait

- « Pointeur », dans le menu du bouton du Stylo, dès qu'une vidéo est sur le tableau (voir § « Retouche »). Choisi, le Stylo n'arrête plus une vidéo qui joue : son trait s'efface après 1, 2, 3, 5 ou 10 secondes (3 au départ).
- Le trait est gardé et reparaît au même moment du film. Il suit le film et non l'horloge : pause, saut et retour en arrière le montrent tel qu'il était.
- Vidéo arrêtée, le Stylo écrit et pose un marqueur, comme dans la page d'essai du 27 décembre.
- La barre du temps montre chaque pointeur par une ligne fine.
- La Gomme l'enlève en entier, pendant qu'il est à l'écran. Annuler le remet.
- Il suit la vidéo déplacée, agrandie, copiée, retirée. Il part avec un modèle et un fichier `.luciole`. « Avec ce qui est écrit » décochée le retire.

## 2. Choix de code

- Module neuf `js/tableau-blanc-pointeur.js`. Objet `{ id, k: 'pointeur', c, e, d, p: [x, y, ms…], sur, sl, t }`. Aucune clé neuve.
- **Écart avec la consigne** : elle demandait un outil de plus. C'est un réglage du Stylo, comme « Écrire au doigt » : la couleur et l'épaisseur sont déjà là, et la même main passe du pointeur au marqueur en arrêtant la vidéo.
- Son canevas est à lui : pendant la lecture, l'encre n'est pas redessinée.
- Source ou stock : rien à réparer, l'objet est neuf. Un codex du lot ouvert par C3-a ou avant garde le pointeur sans le montrer (règle des sortes inconnues, déjà couverte par `tableau-blanc-contenu.test.js`). Pas rejoué ici avec une vraie version ancienne. Un fichier `.luciole` qui en porte un est refusé par ces versions.

## 3. Preuves (Chromium du nuage)

- Vitest entier : 17 019 verts, dont 8 neufs.
- Banc neuf au navigateur : 7 essais verts. Bancs voisins du tableau : 106 verts, 4 sautés, 2 rouges corrigés puis rejoués verts. Ces deux-là visaient un canevas par son rang, que la couche du pointeur décale ; ils visent maintenant la couche par son nom.
- 24 protections retirées une à une. 21 ont mordu d'emblée. Deux essais ont été resserrés et mordent depuis. La dernière (« s'efface », condition retirée) ne change rien : la formule donne déjà une largeur nulle ou négative, qui ne se voit pas.
- Pire cas fabriqué : dix secondes de trait à 240 points par seconde, qui durent dix secondes, sur un tableau de 3 000 traits. 40 images en 0,9 s avec le pointeur, 55 sans, au rendu logiciel du nuage. L'iPad n'est pas mesuré. Ce trait pèse 70 Ko dans le tableau.
- Captures à 820 et 1180 px, clair et sombre : `/mnt/project-files/tableau-blanc/lot-c3/captures/c3b-*`.

**Pas joué** : Safari, iPad, Pencil, vrai film.

## 4. À valider par Grégoire

Mots :
1. « Pointeur ».
2. « S'efface après 3 s » (1, 2, 3, 5 ou 10).
3. La bulle : « Allumé : pendant la lecture, le Stylo laisse sur la vidéo un trait qui s'efface, et qui reparaît au même moment à chaque passage. Vidéo arrêtée, il écrit comme d'habitude. »
4. La phrase de l'Aide : « « Pointeur », allumé, change le Stylo pendant la lecture : son trait s'efface après quelques secondes et reparaît au même moment à chaque passage ; la Gomme l'enlève pendant qu'il est à l'écran. »

Suppositions :

5. Le pointeur est un réglage du Stylo, pas un outil à part.
6. Tout pointeur est gardé (la page d'essai permettait de ne pas l'enregistrer).
7. Pendant qu'on pointe, la lecture passe les marqueurs sans s'y arrêter.
8. « Marqueur précédent » et « Marqueur suivant » ne s'arrêtent pas aux pointeurs.
9. La Gomme arrête la vidéo et enlève le trait entier.
10. « Pointeur » est éteint à l'ouverture d'un tableau ; la durée choisie est retenue tant que la page est ouverte, et chaque trait garde la sienne.

## Retouche du 29 décembre, 10 h 20 : le pointeur sous le bouton du Stylo

Points 1 à 10 validés par Grégoire à 10 h 17. Puis, à 10 h 20 : « on pourrait mettre l'option pointeur dans la même icône que le stylo (ex. comme le choix des formes sous un seul bouton) ».

- Le bouton « Pointeur », en haut à droite du tableau, est retiré. Quand une vidéo est sur le tableau, le bouton du Stylo se manie comme Formes : un premier toucher le prend avec son dernier trait, un second ouvre « Stylo », « Pointeur » et la durée. Le bouton montre le trait choisi.
- Sans vidéo et dans Annoter, le Stylo reste un bouton simple. Dans la palette détachée, « Pointeur » est à côté du Stylo.
- Deux textes changent, à valider. La bulle : « Pointeur : pendant la lecture, il laisse sur la vidéo un trait qui s'efface, et qui reparaît au même moment à chaque passage. Vidéo arrêtée, il écrit comme le Stylo. » L'Aide : « « Pointeur », sous le bouton du Stylo touché une seconde fois, sert pendant la lecture : son trait s'efface après quelques secondes et reparaît au même moment à chaque passage ».
- Éprouvé sous Chromium : banc du pointeur, 9 essais (2 neufs) ; 75 essais voisins verts ; cinq protections retirées, cinq rouges. Pas joué : Safari, iPad, Pencil.
