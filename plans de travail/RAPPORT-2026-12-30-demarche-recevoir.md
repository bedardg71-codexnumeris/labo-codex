# « Recevoir les productions » : rapport du lot (30 décembre 2026)

Brouillon pour la 1.317. Ni version, ni fusion, ni mise en ligne approuvées. La branche contient les PR 402, 399 et 396.

## Ce que fait la démarche

Une carte de plus à l'accueil, trois étapes. L'avancement se lit dans la file d'importation, les fichiers rangés et les évaluations.

1. **Les fichiers** : choisir la production, déposer (PDF, photos, ZIP) ou photographier. « Rien à importer » mène droit à l'évaluation (exposé, geste, stage).
2. **Vérifier et classer** : à qui est chaque production, avant l'importation ; ensuite, corriger un nom et voir qui n'a rien remis.
3. **Évaluer** : la liste du groupe, l'écran « Annoter » pour chaque personne, puis le renvoi vers le point dans Suivi › Groupe.

La file, l'importation (doublons, reprises, assemblage des pages) et l'évaluation sont celles de l'application. La démarche n'écrit que son repère, `<trim>_receptionEnChantier`.

## Suppositions à valider

1. La démarche porte sur une production à la fois.
2. Une évaluation est terminée quand elle est verrouillée.
3. La dernière étape se coche quand tout ce qui est reçu est évalué ; ce qui n'est pas reçu ne bloque pas.
4. Annoter, rendre la rétroaction et exporter pour Léa restent hors de la démarche (le parcours assisté les couvre).
5. Réunir des pages, tourner une photo et régler une reprise se font dans l'écran détaillé, avec un retour vers l'étape.
6. En « Par standards », la phrase sur la bande « Performance (P) » n'est pas montrée.

Textes neufs : l'objet `MOTS` de `js/demarche-recevoir.js`.

## Ce qui a changé ailleurs

- `travaux-ui.js` : la confirmation d'importation nomme la production que porte la file, même lancée hors de « Préparer » ; un signal à la fin de l'importation.
- `travaux-import.js` : un signal quand la file change.
- `demarche-cadre.js` : un écran complet peut s'ouvrir par un geste (évaluer une production) ; la chaîne en tête suit aussi Évaluation et Suivi.
- Les bancs « 44 px » de cette démarche et de « Préparer une production » mesurent d'un seul tenant : un redessin entre la liste et la mesure les faisait rougir par moments.

## Essais et limites

- `tests/unit/demarche-recevoir-2026-12-30.test.js`, `tests/integration/demarche-recevoir-2026-12-30.spec.js` (six essais, Chromium).
- `je-regarde-recevoir`, essai C (« les sept évaluations ») : intermittent, et déjà dans la 1.314 (un rouge sur trois passages). Cause non cherchée.
- PAS éprouvés : Safari, l'iPad, l'appareil photo, un vrai ZIP de Léa dans la démarche, une reprise (jeton), le mode anonymisé à l'écran.

## Suite, 30 décembre : le clic pendant un redessin

Le correctif de la 1.316 (`clicFini`) est repris : la file, l'importation et le reclassement attendent la fin d'un appui avant de redessiner l'écran. Éprouvé sous Chromium, pas sous Safari.
