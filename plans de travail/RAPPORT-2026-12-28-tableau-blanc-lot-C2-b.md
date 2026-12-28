# Tableau blanc, lot C2-b : remettre un tableau modèle à un collègue

28 décembre 2026. Branche `lot/tableau-blanc-c2-b`, empilée sur `lot/tableau-blanc-c2-a` (20154dda3). En brouillon : ni assemblage, ni version, ni mise en ligne. Consigne : `CONSIGNE-2026-12-28-lot-C2.md`, § 5 (fichiers du projet).

## 1. Ce qui est fait

- **Exporter** : dans la bibliothèque de tableaux, menu ⋮ d'un modèle, « Exporter pour partager ». Même fenêtre, même signature et même fichier `.luciole` que pour une grille. Les images vont dans `medias/`.
- **Importer** : même fenêtre, « Importer ou exporter », puis « Importer le partage d'une ou d'un collègue ». Tout autre bouton d'import de Luciole accepte aussi le fichier.
- **Où il arrive** : dans la bibliothèque de tableaux, avec « par » et le nom de qui l'a partagé. Pas dans la section « Partagés ».
- La petite vue ne voyage pas, elle est redessinée. Les identifiants locaux des fichiers ne partent pas.

Module neuf : `js/tableau-blanc-partage.js`. Le reste passe par les modules de partage existants.

## 2. Ce qui est vérifié à l'entrée

| Quoi | Comment |
|---|---|
| Contenu | sortes d'objets connues, nombres finis, listes, textes et profondeur bornés, identifiants uniques |
| Images annoncées | JPEG seulement, noms réguliers, exactement celles que le tableau pose |
| Poids | 10 Mo, paquet et images ensemble ; chaque image est lue au plus jusqu'au poids annoncé |
| Octets | empreinte SHA-256 couverte par la signature, début de fichier JPEG, dimensions lues avant le décodage (2 000 px au plus) |
| Ce qui est rangé | l'image **refaite** par le navigateur, jamais le fichier reçu |
| Textes | peints sur le canevas ou posés dans une zone de saisie, jamais en HTML ; gardés tels quels |

Les images sont vérifiées **avant** la fenêtre d'accord. Un refus, une annulation ou un manque de place n'écrit rien.

Prix à payer : l'image refaite est réencodée en JPEG une fois de plus à chaque import (qualité 0,9). La perte n'a pas été mesurée.

## 3. Mesures (Chromium du nuage)

Vingt photos de 1 600 × 1 200 px : fichier de 4,0 Mo ; préparer 88 ms ; signer et télécharger 159 ms ; vérifier à l'import 1,3 s ; ranger 284 ms.

**Version 1.308 qui reçoit ce fichier** : refusé, « Rien n'a été importé », aucune clé écrite. La raison affichée est technique (« valeur « tableau » hors liste »). Cette version est déjà en ligne : sa phrase ne peut pas être changée.

## 4. Preuves

- Vitest entier : 16 991 verts, 1 213 fichiers.
- Banc neuf Vitest : 44 essais. Banc neuf Chromium : 4 essais, dont l'aller-retour entre deux profils vides et trois fichiers retouchés.
- 36 protections retirées une à une : toutes font rougir un essai (quatre ne le faisaient pas au premier passage, une seconde protection les couvrait ; un essai vise maintenant chacune).
- Bancs voisins : 34 fichiers sous Chromium, 303 verts, 12 sautés, 6 rouges. Un seul venait de mes lots : `tableau-blanc-tableau-vide.spec.js:423` (deux largeurs) attendait encore neuf gestes au menu, C2-a en a ajouté trois ; corrigé sur la branche de C2-a, 22 verts sur 22. `copie-demo-bibliotheque-31-oct.spec.js:51` est vert rejoué seul (intermittent sous charge). Les trois autres sont déjà rouges sur la 1.308.0 en ligne sous Chromium, donc étrangers au lot (*inscrits ici, pas corrigés*) : `lot-j0-bis-partage-apres-preparation.spec.js:434`, `tampons-masques-bibliotheque-1216.spec.js:273` et `:325`.
- `validerPackage` passe de 31 à 28 de complexité : retirée de la liste figée.
- **Pas joué** : Safari, l'iPad, la remise du fichier par AirDrop ou courriel.

## 5. Écarts et limites

1. Un tampon ou un symbole créé par la personne vit dans ses réglages : le tableau n'en porte que l'identifiant. Son collègue ne le verra pas. La fenêtre d'export le dit. Le faire voyager serait un autre lot.
2. Un tableau tiré d'un modèle reçu, gardé comme nouveau modèle, garde le nom de l'auteur d'origine **tant que le modèle reçu est encore dans la bibliothèque**. S'il a été supprimé avant, le nom est perdu.
3. Les codes d'erreur portent le numéro de la liste de qui les regarde (règle existante d'Annoter).

## 6. À valider par Grégoire

**Mots neufs**
1. « Ce tableau porte 2 images. Elles partent avec lui : n'y laisse aucune image qui montre un élève ou son nom. »
2. « Assure-toi d'avoir le droit de partager ces images : le fichier est publié sous licence Creative Commons. »
3. « Ce tableau porte un tampon ou un symbole à toi. La personne qui importe le tableau ne le verra pas : seuls ceux de Luciole s'affichent partout. »
4. « Ce tableau pèse (taille) avec ses images. Un fichier de partage fait au plus (limite) : retire des images du tableau, garde-le de nouveau en bibliothèque, puis réessaie. Rien n'a été exporté. »
5. « C'est une copie : ce que tu en fais ne change rien à l'original. Elle entre dans ta bibliothèque de tableaux. »
6. « En démo, rien n'entre dans ta bibliothèque : ce tableau n'a pas été importé. Quitte la démo, puis importe-le de nouveau. »
7. Refus d'une image, par exemple « Une image a été changée après la création du fichier. »

**Décisions prises seul**
8. Un tableau reçu va dans la bibliothèque de tableaux, pas dans « Partagés ».
9. Reçu deux fois de la même personne, il remplace le premier après avertissement. Si le modèle reçu a été remplacé par son propre travail, un nouvel envoi arrive à côté et n'écrase rien.
10. Un modèle tiré du travail d'un collègue continue de dire de qui il vient.
11. Les tampons personnels ne voyagent pas.
12. Un fichier porte au plus 60 images.
