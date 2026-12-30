# RAPPORT — 30 décembre 2026 — la démarche « Construire une grille » (brouillon)

Feu vert de codage : Grégoire, 30 déc. 2026, 11 h 39. Ni version, ni fusion, ni mise en ligne. Branche `lot/demarche-grille-f`,
bâtie sur `assemblage/1.314.0-2026-12-30` (0549e5b34) : la PR vise `main` pour avoir un aperçu, elle contient donc la 1.314 tant
que celle-ci n'est pas fusionnée.

## Ce qui est fait

- Une deuxième démarche dans la banque de « Tes outils ». Trois étapes : « Tes critères », « Ta pondération », « Ta production ».
  Les coches sont celles de la fiche (`etapesChaineGrille`) ; rien de l'avancement n'est enregistré.
- Trois départs côte à côte : « J'ai déjà une grille » (ouvre « Mon matériel », la chaîne en tête ; la grille créée revient à la
  relecture), « J'ai une idée de mes critères » (rien ne s'écrit avant « Créer ma grille »), « Je veux y réfléchir avec une IA »
  (échelle, skill, puis importation directe dans le trimestre).
- Une grille en chantier à la fois, nommée à l'accueil ; associée à une production, la démarche se replie : « ‹grille› est prête ».
- Formule de Grégoire (11 h 47) dans la banque : « Démarches (accomplir une tâche, étape par étape) ».
- Donnée neuve : `<trim>_grilleEnChantier` (docs/DATA-OWNERSHIP.md). Module `js/demarche-grille.js` ; les écritures de grilles
  restent dans `js/grilles.js` (`GrilleParEtapes`).

## L'importation, éprouvée

Un fichier à la forme du skill, avec un critère holistique, un analytique et un algorithmique, entre et se pondère. Balises
retirées, identifiants neufs, type inconnu lu comme holistique, pondération absente « à compléter », nom déjà pris suffixé
(rien n'est remplacé). Des niveaux absents de l'échelle choisie sont nommés ; leurs textes restent dans la fiche.
Une grille qui a un critère analytique se compte en points (règle existante) : sa pondération est donc réglée d'emblée.

## Suppositions, à confirmer

1. Sans trimestre, la démarche mène d'abord à « Coller ma liste » : une grille se range dans un trimestre.
2. Après « Créer ma grille », l'étape 2 s'ouvre ; après une importation ou un collage, l'étape 1, pour la relecture.
3. Deux grilles du même nom sont refusées dans la démarche (la fiche, elle, pose une question).
4. Une production qui emploie déjà une autre grille est montrée, mais ne se change pas d'ici.
5. Pas de sélecteur « Vue concise / Vue détaillée » : un bouton « Voir la fiche détaillée » (et « Décrire les niveaux »). Le
   sélecteur voudrait que l'onglet Conception › Grilles ait lui aussi sa vue concise.
6. Une grille en chantier ne pousse jamais l'agenda vers le bas.
7. Mots neufs, hors de la maquette : ceux de `MOTS` dans `js/demarche-grille.js` (refus, aides, « Ce que chaque critère vaut »).
8. La phrase du skill, commune à Conception › Grilles, dit encore d'importer « dans la bibliothèque de grilles ». Laissée telle quelle.

## Vérifié, et pas vérifié

- Vitest ; bancs Chromium : la démarche (8), les démarches de l'accueil, l'accueil unique, les deux vues (39). Largeurs 1180, 820 et 390.
- Bancs accordés : 1117 (2 → 3 naissances de critère), 522 lot 2c (17 → 19 écritures par la file), barème 1 (un lecteur de plus),
  accueil-demarches (la banque a deux puces). Aucun des quatre bancs réservés à la 1.314 n'est touché.
- PAS éprouvés : Safari, l'iPad, un vrai fichier rendu par une IA, un tableau collé d'un bout à l'autre depuis la démarche.

## Ajout, 30 déc. 2026, 12 h 26 : le type de chaque critère

Demandé par Grégoire. Sous le nom de chaque critère, « Comment l'évalues-tu ? » : holistique (le choix de départ), analytique ou algorithmique. Le choix se fait avant la création de la grille, ou plus tard ; il s'enregistre par `modifierCritereGrille`, comme dans la fiche.

- Un critère algorithmique : à l'étape « Ta pondération », « Régler le calcul » ouvre la fiche détaillée. La démarche ne vérifie pas que ce calcul est réglé.
- Un critère analytique : toute la grille compte en points (règle de la fiche, #1103). La démarche le dit ; l'étape « Ta pondération » est alors cochée sans total de 100 %, comme dans la fiche.
- Textes à valider : les deux notes et le bouton « Régler le calcul » (`MOTS`, js/demarche-grille.js).
- Éprouvé sous Chromium seulement ; Safari et iPad non vus.
