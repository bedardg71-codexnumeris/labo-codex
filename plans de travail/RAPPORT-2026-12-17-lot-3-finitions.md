# Rapport : lot 3 de la 1.280, les finitions des 1.276 à 1.279

17 déc. 2026, Claude Code (Fable), fil « Coder les finitions (1.280, lot 3) ». Branche `lot/finitions-1.280`, partie de main `51a4fe6f3` (1.279.0). PR en brouillon ; ni fusion ni release. Consigne : `plan-1.280/CONSIGNE-lot-3-finitions.md` (fichiers du projet).

## 1. Ce qui est fait

1. **Supprimer une intervention qui compense des absences** (`js/interventions.js`). Quand l'intervention porte au moins une compensation (`compensationsDeLIntervention`), la question est le texte M1. Sans compensation, la question d'avant, mot pour mot. Les rencontres (services) n'ont pas ce texte : leur question ne change pas.
2. **Le non-remis réglé dans la fiche** (`js/pratiques-gestion.js`, `confirmerSortNonRemisMat`, appelée par `questionsAvantDEcrireMat`). Si la règle cochée diffère de celle que le calcul lit et que la pratique a au moins une évaluation (`inscriptionFigeeMat`, le verrou déjà utilisé par la fiche), la fenêtre M2 s'ouvre. « Annuler » n'écrit rien et recoche la règle enregistrée. Sans évaluation : aucune question. L'assistant ne change pas.
3. **Aide** (`index.html`, entrée « Suivi de l'apprentissage et dépistage SOLO ») : M3 clôt le paragraphe qui explique l'IPB.
4. **Ménage.**
   - `js/pratiques/pratique-pan-standards.js` : MESURÉ, rien à changer dans le calcul. `_obtenirSeuil('defiSpecifique')` passe par `obtenirSeuil`, qui rend déjà `seuilDeDefi()` depuis la 1.278 : le seuil de maîtrise de l'échelle, 70 % à défaut, le même que l'IPB. Aucune valeur enregistrée n'est lue. Seul le commentaire était faux (« seuil configurable ») : corrigé. Aucun affichage ne change.
   - `js/pratiques/pratique-interface.js` retiré (454 lignes de documentation, chargées par rien, pas du JavaScript valide). Les trois bancs qui lui faisaient une exception n'en font plus : `sentinelle-626` (retrait apparié à un témoin : le contrat reste exigé par `enregistrerPratique`, méthode par méthode), `sentinelle-scripts-atteints-et-parsables` (plus aucune exception nommée), `_helpers/complexite.js` (liste vide). Deux skills du dépôt ne le nomment plus.
5. **BACKLOG** : #1353 (PR 161, 1.279.0, 17 déc.), #1239 (1.276.0, 16 déc.), #1146 (PR 141, 1.275.0, 15 déc.), #1335 (df6f65d1, 1.275.0, 15 déc. ; vérifié ancêtre de main) cochés.

## 2. Suppositions de Claude (à corriger au besoin)

- **S1.** Le titre de la fenêtre M2 est « Un travail non remis », le titre du bloc de la fiche. La consigne ne donnait que le message et les boutons ; sans titre, la fenêtre aurait dit « Confirmer ».
- **S2.** « A déjà au moins une évaluation » se lit avec le verrou de la fiche (`VueSimpleDonnees.aDesResultats`) : une évaluation d'un groupe-cours qui porte cette pratique. La question s'ouvre même si aucun travail n'est non remis (le texte M2 reste vrai : aucune note ne bouge alors).
- **S3.** M3 est placée à la fin du paragraphe de l'IPB, après la phrase sur la direction.
- **S4.** Le retrait de `pratique-interface.js` renverse une note du 31 août (« ne pas le supprimer parce qu'il ne se charge pas ») : la consigne le demande, et le contrat vivant est celui du registre.

## 3. Bancs retouchés parce que le code a bougé

- `sentinelle-1007-propose-codex` (P15) : réancrée sur `confirm(questionDeSuppression(interventionId))`.
- `sentinelle-aide-2026-10-28-lot-2c-bis` : la phrase M3 s'ajoute à ce qui est admis (elle dit « sous le seuil de maîtrise »).
- `non-remis-fiche-1353.spec.js` : le changement de règle passe maintenant par la fenêtre M2 (la fixture a des évaluations).

## 4. Essais

- Vitest entier : 1 096 fichiers, 14 727 essais, verts.
- Bancs neufs : `tests/unit/sentinelle-finitions-1.280-lot-3-mots.test.js` (M1 à M3, 3 essais), `tests/integration/finitions-1.280-suppression-intervention.spec.js` (2 essais), `non-remis-fiche-1353.spec.js` (3 essais dont 1 neuf). Verts sous Chromium.
- Contre-épreuve sur main `51a4fe6f3` : la sentinelle des mots rouge trois fois sur trois ; suppression (1) rouge, (2) verte ; 1353 premier essai rouge à « la fenêtre M2 », les deux autres verts.
- Voisins sous Chromium : 1007 (5), 978 (2), copie-non-recevable-1176, par-standards-niveau-retenu, retouches-1262 (13) verts. `fiche-composee-2026-12-02` : 6 verts, « D · la page ne saute pas » rouge, **déjà rouge sur main** sous Chromium (mesuré) : sans lien avec ce lot, non corrigé.
- WebKit et iPad : pas faits (verdict du Mac).

## 5. À l'assemblage

- Jetons de cache : `interventions.js` `20261217b`, `pratiques-gestion.js` `20261217q` (à départager si une autre PR de la 1.280 touche ces lignes d'index.html).
- Source ou stock : aucune donnée n'est écrite ni migrée par ce lot.
