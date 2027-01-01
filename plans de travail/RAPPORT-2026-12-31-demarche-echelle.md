# RAPPORT — 31 décembre 2026 — la démarche « Construire une échelle » (brouillon)

Codage en brouillon approuvé par Grégoire le 31 déc., 9 h 16, telle que dans la maquette ; ni fusion, ni version, ni mise en
ligne. Branche `lot/demarche-echelle`, posée sur main (1.317.0). Indépendante des PR 411, 412, 413 et 415.

## Ce qui est fait

- Trois étapes : « Tes niveaux », « Tes pourcentages et tes seuils » (« Tes valeurs et tes seuils » en Par standards), « Relire et
  employer ». Trois départs : une copie d'une échelle de Luciole, des niveaux écrits ou collés, une rencontre avec une IA.
- Les échelles de départ sont lues dans le code (`niveauxIdmeDeDepart`, `EnsemblesCibles.echelleDeDepart`), jamais recopiées.
- Hors Par standards, « 0 » n'a pas d'« À partir de » et renvoie à « Intégrité académique » pour un travail entier non recevable.
- L'échelle incomplète reste dans la démarche (#574 : un niveau incomplet n'entre pas en base) ; complète, elle se range dans
  Conception › Échelles de performance et la fiche ouverte la suit. On ne l'emploie qu'une fois complète.
- Rien n'est remplacé ici : une production évaluée (ou munie d'une cartouche) avec une autre échelle, une pratique Par standards
  dont des niveaux sont inscrits. L'échelle elle-même, une fois employée, se lit ici et se change dans sa fiche.
- Donnée neuve : `<trim>_echelleEnChantier` (docs/DATA-OWNERSHIP.md). Modules : `js/demarche-echelle.js`, `js/echelles-par-etapes.js`.

## Suppositions, à confirmer

1. Par standards, le niveau « sans donnée » doit valoir 0 % : la pratique l'exige déjà. « Aucun de mes niveaux ne dit cela »
   se choisit, mais l'échelle ne peut alors pas être adoptée.
2. Le code « 0 » qui vaut 0 est proposé d'office comme niveau « sans donnée ».
3. « Construire une autre échelle », quand l'échelle est incomplète : une question d'abord, puisqu'elle n'est rangée nulle part.
4. La copie de l'IDME garde les descriptions de Luciole (« Préstructurel, unistructurel », « Relationnel »…). Le « 0 », sans
   description, reçoit la phrase de la maquette.
5. Une production qui emploie une autre échelle, sans évaluation ni cartouche, peut en changer ici.
6. Un fichier qui contient plusieurs échelles : la première est prise, et c'est dit. Une échelle importée est toujours une nouvelle échelle.
7. Par standards, les valeurs doivent monter d'un niveau au suivant ; deux niveaux peuvent valoir la même chose.

## Vérifié, et pas vérifié

- Vitest complet (17 688 verts) ; banc Chromium de la démarche (4 essais, joués 4 fois), largeurs 1180 et 390 ; bancs voisins (accueil, grille, cartouche, production : 40).
- PAS éprouvés : Safari, l'iPad, un vrai fichier rendu par une IA, une échelle de plus de cinq niveaux à l'écran.
- L'Aide ne nomme pas encore cette démarche.
