# Tableau blanc, lot D-b : la marge à côté d'une vidéo

29 décembre 2026. Branche `lot/tableau-blanc-d-b`, sur D-a (PR 371), où la luciole de C3-b (`79b6cf3`) est réunie. Brouillon : ni assemblage, ni version, ni mise en ligne.
Mandat : consigne du lot D, § 5 ; décision de Grégoire (29 déc., 10 h 24) : « Oui, dans une marge à ouvrir ».

## 1. Ce qui est fait

- Un bouton de plus au bout des commandes de la vidéo : « Ouvrir la marge », puis « Fermer la marge ». Fermée au départ.
- Ouverte, la marge est une bande pâle à droite de l'image, de la même hauteur. Ce qu'on y écrit appartient au marqueur, comme ce qui est écrit sur l'image : visible à son instant, déplacé et agrandi avec la vidéo.
- Un texte neuf s'y replie à la largeur de la bande. Un commentaire glissé de la marge vers l'image (ou l'inverse) change de place ; glissé hors des deux, il quitte la vidéo, comme avant.
- Fermer la marge cache ce qui y est écrit, sans rien effacer. Le marqueur reste et la lecture s'y arrête encore.
- Planche des marqueurs : la marge est à droite de l'image pour chaque marqueur qui y a un commentaire, même si elle est fermée à l'écran. Un marqueur sans commentaire garde son image en pleine largeur.
- Ce qui était déjà écrit à côté d'une vidéo avant l'ouverture reste au tableau : rien n'est relié d'office.

## 2. Choix de code

- Deux champs : `marge: true` sur la vidéo, `enMarge: true` sur ce qui y est écrit. Aucune clé neuve, aucun module neuf ; la géométrie est dans `js/tableau-blanc-contenu.js`, en fonctions pures.
- Ouvrir ou fermer est un geste de l'historique : Annuler le défait. En trimestre clos, la marge s'ouvre pour lire et rien n'est écrit.
- Source ou stock : aucune donnée existante n'est touchée.
- **Une version de Luciole sans la marge** (mesuré sur D-a) montre le commentaire à son instant, à côté de l'image, sans la bande ; elle ne peut pas le cacher en fermant la marge. Rien ne se perd.

## 3. Preuves (Chromium du nuage)

- 9 essais neufs au navigateur (8 pour la marge, 1 pour la planche, relue par pdf.js), 5 au Vitest, dont l'aller-retour d'un tableau partagé avec sa marge.
- Vitest entier : 17 049 verts, 1 rouge, le décompte des icônes (73, il y en a une de plus) ; corrigé, rejoué seul. Bancs du tableau blanc, les dix : 140 verts, 4 sautés (des captures, jouées sur demande).
- 18 protections retirées une à une. Trois passaient inaperçues : un essai resserré, un cas couvert par l'essai unitaire de l'étendue, une ligne en double retirée.
- Captures (1180 px clair, 820 px sombre), planche d'exemple et script : `/mnt/project-files/tableau-blanc/lot-d/`.

**Pas joué** : Safari, iPad, Pencil, un vrai film.

## 4. À valider par Grégoire

Mots :
1. « Ouvrir la marge », « Fermer la marge » (bulle du bouton, une icône seule).
2. L'Aide : « « Ouvrir la marge », dans les commandes de la vidéo, donne à sa droite une place pour tes commentaires : ils vont avec le marqueur, à l'écran comme dans la planche. »

Suppositions :
3. La marge est à droite, de la hauteur de l'image, large des six dixièmes de l'image ; sa largeur ne se règle pas.
4. Une marge par vidéo, ouverte ou fermée pour tous ses marqueurs.
5. Fermer cache les commentaires à l'écran, mais la planche les garde.
6. « Cacher ce qui est écrit » laisse la bande visible, vide ; la planche n'a alors ni l'un ni l'autre.
7. Un commentaire plus long que la marge déborde sous elle, il n'est pas coupé (lu au code, pas essayé).
