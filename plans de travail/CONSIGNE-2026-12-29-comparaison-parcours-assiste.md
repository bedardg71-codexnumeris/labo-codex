# Consigne de codage : le parcours assisté de la comparaison (deuxième lot)

29 déc. 2026. Écrite par la session de Claude Code du Mac, après l'essai de Grégoire sur ses données réelles.
À relire par Grégoire. **Aucun feu vert de codage n'est donné.** Base : `main` (1.310.0 en ligne).

À lire d'abord : `CONSIGNE-2026-12-28-ecran-comparaison-des-trimestres.md` et
`RAPPORT-2026-12-28-ecran-comparaison-des-trimestres.md` (suppositions S1 à S14).

## 1. Le problème vécu (29 déc., 9 h)

La colonne « Hiver 2026 » rendait 100 % « Sans repère » à tous les critères, alors que les zones et la médiane
s'affichaient. Grégoire n'a pu régler l'écran qu'avec de l'aide.

- **Lu dans le code.** La note est située avec l'échelle du menu (`_relireLaColonne`). Chaque critère est situé avec
  l'échelle inscrite dans l'évaluation (`lireObjetSuivi`, puis `echelleDe(e.echelleId)`). Le menu n'y change rien, et
  l'écran ne le dit pas.
- **Mesuré** dans l'archive du groupe 2 (avril 2026, comptes seulement) : 88 évaluations, 66 sous
  `1767389426695` et 22 sous `ECHELLE_DEMO`, deux échelles sans seuils.
- Dans le menu, elles s'appellent « IDME et niv 0 (restaurée #542) » et « (restaurée #832) », à côté de
  « IDME et niv 0 ». Rien n'indique lesquelles comptent.
- **Confirmé à l'écran** : seuils posés sur ces échelles, l'état des critères s'est rempli.
- `ObjetSuivi` rend déjà la raison d'un « sans repère » (`aucun-niveau`, `echelle-sans-reperes`,
  `code-hors-echelle`, `echelle-introuvable`). `ResumeCohorte` ne la compte pas pour les objets.

## 2. Ce que le lot livre

En haut du mode, les étapes du processus, dans la forme déjà employée ailleurs dans Luciole pour configurer (demande
de Grégoire). Reprendre un composant existant, ne pas en créer un ; dire lequel au rapport. On peut revenir à une
étape faite. Une étape où rien ne manque est marquée faite et ne demande rien.

1. **Quoi comparer.** Des trimestres, ou des groupes d'un même trimestre (déjà possible, mais rien ne le dit). Puis les
   groupes. Les colonnes se placent d'office en ordre chronologique ; l'enseignant·e peut changer l'ordre.
2. **Les seuils.** L'écran nomme les échelles que les évaluations des groupes cochés emploient, avec le nombre
   d'évaluations de chacune, et dit lesquelles n'ont pas de seuils. L'enseignant·e répond une fois. Les seuils sont
   posés sur toutes les échelles employées sans seuils qui ont les mêmes niveaux et les mêmes plages, et l'écran les
   énumère avant de les poser. Une échelle aux niveaux ou aux plages différents est demandée à part.
3. **Les critères ou les cibles.** Les paires de même nom sont proposées ensemble, à confirmer d'un geste ; les signaux
   (description, pondération) restent visibles, et chaque paire se décoche.
4. **Le résultat.** Le tableau actuel. Sous un objet qui a des « Sans repère », la raison et le compte par raison.
   Raison `echelle-sans-reperes` : un lien ramène à l'étape 2.

## 3. Bornes

- Aucune règle de calcul touchée, aucun trimestre modifié. La seule écriture reste `comparaisonTrimestresAjouts`, dans
  sa forme actuelle (seuils par source et par échelle, paires, échelles, notes).
- Des ajouts déjà gardés sont repris tels quels : Grégoire en a.
- Aucun nom ni DA dans le mode.
- Le mode « Des pratiques » ne change pas.
- Hors du lot : les graphiques (lot suivant), le profil de l'élève, la réparation des échelles en double du trimestre.

## 4. Critères de réussite

1. Un trimestre dont les évaluations emploient deux échelles sans seuils, plus une troisième non employée : l'étape 2
   nomme les deux, une réponse suffit, et aucun objet ne reste « sans repère » pour cette raison.
2. Deux échelles employées aux plages différentes : deux réponses demandées, aucune pose d'office.
3. Une évaluation qui cite une échelle absente : la raison est dite, avec le compte.
4. Deux groupes d'un même trimestre, une colonne chacun, par le parcours.
5. Des ajouts gardés avant le lot : le parcours s'ouvre sur le résultat, sans rien redemander.
6. Photo du stockage avant et après : seule la clé des ajouts change.
7. 820 px et 1180 px, clair et sombre : ni débordement ni cible tactile trop petite.

## 5. À trancher par Grégoire

- Le nom du mode : « Des trimestres » cache la comparaison de groupes. Proposition : « Des groupes ».
- Les mots de l'écran, à présenter numérotés au rapport.

## 6. Lots suivants (non commandés)

- **Graphiques de la comparaison.** Vue polaire, une mesure par figure (part qui atteint le seuil minimal ; part en
  force), un axe par critère ou cible, une forme par colonne ; barres empilées alignées sur le seuil minimal pour le
  détail. Axes dans l'ordre du cours, jamais triés. Moins de trois axes : barres seulement. « Sans repère » : axe
  interrompu, jamais zéro. Couleurs doublées d'un libellé, tableau conservé.
- **Profil de l'élève.** Même vue polaire, le niveau retenu de chaque critère ou cible (`lireObjetSuivi`), avec les deux
  seuils en anneaux. À vérifier d'abord : un anneau suppose une échelle commune à tous les axes ; des évaluations sous
  des échelles différentes demandent une autre règle.
