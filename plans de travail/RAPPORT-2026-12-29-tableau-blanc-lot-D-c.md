# Tableau blanc, lot D-c : l'aperçu de la planche

29 décembre 2026. Branche `lot/tableau-blanc-d-c`, sur D-b (PR 375). Brouillon : ni assemblage, ni version, ni mise en ligne.
Mandat : Grégoire, 29 déc., 12 h 25 (« avoir un aperçu avant l'exportation qui me permettrait de disposer les informations sur la page […] avec des vignettes dimensionnables »), 12 h 29 (« une vignette par image annotée ») et 12 h 42 (« la maquette est très bien, merci »).
Maquette : `/mnt/project-files/tableau-blanc/lot-d/apercu/`.

## 1. Ce qui est fait

- « Préparer la planche » ouvre maintenant « Aperçu de la planche » : les feuilles à gauche, les réglages à droite, comme dans la maquette.
- On touche une image, puis on tire son coin (sa part de la largeur s'affiche) ou on la glisse (un pointillé montre sa place). Les boutons font les mêmes gestes : « Réduire », « Agrandir », « Avancer », « Reculer », « Retirer de la planche », « Remettre le marqueur 5 ».
- Une, deux ou trois images par rangée ; portrait ou paysage ; « Annuler » défait un geste à la fois.
- Le PDF a exactement les places montrées. Une image qui porte un commentaire dans sa marge vient avec sa marge.
- Au départ : une image par rangée, deux par feuille, comme la planche de D-a.

## 2. Choix de code

- `js/tableau-blanc-planche-plan.js` (neuf, pur) dit où va chaque image ; la fenêtre et le PDF lisent ce même plan. `js/tableau-blanc-planche-ui.js` (neuf) est la fenêtre.
- `exporterPlanche` est remplacée par deux temps : saisir les images (long, une fois), puis les poser (court, à chaque geste). L'ancienne mise en page fixe est retirée.
- Le PDF se refait après chaque geste ; « Enregistrer » s'éteint le temps qu'il soit prêt, car la feuille de partage de l'iPad veut un toucher frais.
- L'aperçu montre des images réduites (1 000 pixels de large), pour la mémoire de l'iPad ; le PDF garde les images entières.
- Rien n'est écrit dans Luciole : ni donnée existante touchée, ni clé neuve.

## 3. Preuves (Chromium du nuage)

- 8 essais neufs au navigateur, 11 au Vitest. Chaque PDF est relu : la place de chaque image, à 1,5 point près de ce qui est montré, sa couleur, son titre et l'ordre ; en portrait, en paysage, après des gestes à la souris. Le doigt est simulé pour le choix et le glissement.
- Vitest entier : 17 066 verts, 1 rouge (des tailles de texte écrites en dur), corrigé et rejoué seul.
- Bancs de l'exportation, de l'aperçu et de la marge verts. Les autres bancs du tableau blanc, verts sur D-b, ne sont pas rejoués : ce lot ne touche que l'exportation.
- 23 protections retirées une à une : toutes font rougir un essai.
- Mesuré : 40 marqueurs d'un film de 12 s, 30 s de préparation, puis 0,1 s pour refaire le PDF après un geste (6 pages, 2,6 Mo). L'iPad n'est pas mesuré.
- Captures (1180 px clair, 820 px sombre), `exemple-planche-disposee.pdf` et script : `/mnt/project-files/tableau-blanc/lot-d/`.

**Pas joué** : Safari, iPad, la vraie feuille de partage, un vrai film.

## 4. À valider par Grégoire

Mots qui ne sont pas dans la maquette :
1. « Rouvrir l'aperçu », dans la fenêtre d'exportation.
2. « Une image pour chacun des 7 marqueurs, avec ce qui y est écrit. Tu les disposes sur la page avant d'enregistrer. »
3. « Fermer », à côté d'« Annuler » ; « Préparation du PDF… ».

Suppositions :
4. La disposition n'est pas gardée : fermer l'aperçu la conserve, fermer la fenêtre d'exportation l'oublie.
5. Après un partage réussi, on revient à la fenêtre d'exportation.
6. Un marqueur garde son numéro, même déplacé.
7. Un nouveau choix d'« Images par rangée » efface les tailles réglées à la main (« Annuler » les ramène).
8. À largeur égale, une image avec sa marge est plus petite que les autres, puisque la marge compte dans la largeur.
