# Consigne de codage : « Préparer la comparaison », le parcours guidé

29 déc. 2026. **Codage approuvé par Grégoire le 29 déc., 9 h 41.** Version et mise en ligne : pas approuvées. Base : `main` (1.310.0).

Remplace l'ébauche `CONSIGNE-2026-12-29-comparaison-parcours-assiste.md` (branche `claude/project-thread-z234a5`).

À lire d'abord : `CONSIGNE-2026-12-28-ecran-comparaison-des-trimestres.md` et son rapport (S1 à S14).
Maquette qui fait foi pour l'apparence et les mots : https://claude.ai/artifact/3VPV4isoLXkh6zY7zNa7Jn
(données fictives ; Grégoire l'a trouvée « intéressante et pédagogique » et a demandé la chaîne d'étapes en haut).

## 1. Le problème vécu (29 déc., 9 h)

Une colonne rendait tous ses critères « Sans repère » alors que ses zones et sa médiane s'affichaient. Grégoire n'a pu
régler l'écran qu'avec de l'aide. Il veut qu'un·e enseignant·e y arrive sans aide.

Cause, lue au code et confirmée à l'écran : la note se situe dans l'échelle du menu (`_relireLaColonne`) ; chaque critère
se situe dans l'échelle que cite l'évaluation (`ObjetSuivi`, règle 2). Deux échelles citées n'avaient pas de seuils, et
rien ne le disait ni ne les nommait.

## 2. Ce que le lot livre

En haut du mode, la chaîne d'étapes de Luciole (`window.ChaineEtapes`, `js/chaine-etapes.js`), sans nouveau composant :
Groupes, Seuils, Critères, Vérification (l'arrivée). Une étape réglée est cochée et reste ouverte aux changements.
« Retour » et « Continuer » suffisent à parcourir les étapes : la chaîne peut être masquée dans les Préférences.

1. **Groupes.** « Que veux-tu comparer ? » : des trimestres, ou des groupes d'un même trimestre. Les colonnes se rangent
   du trimestre le plus ancien au plus récent ; une source dont le trimestre ne se lit pas va à la fin. Tout ce que
   l'écran permet aujourd'hui reste possible ici : quatre colonnes au plus, groupes réunis dans une colonne (D4),
   fichier anonymisé.
2. **Seuils.** Pour chaque trimestre, l'écran nomme les échelles que citent les évaluations des groupes cochés, avec
   leur nombre d'évaluations. En mode cibles, il prend l'échelle de la pratique.
   - Les échelles sans seuils qui ont les mêmes niveaux sont réunies : une seule réponse les règle toutes. « Mêmes
     niveaux » : `memesNiveaux` (`js/pratiques/ensembles-cibles.js`, codes, noms, valeurs et plages).
   - Une échelle différente est demandée à part, ou laissée sans repère d'un geste.
   - Aucun seuil n'est proposé d'office. Un bouton reprend ceux d'une autre colonne si les niveaux sont les mêmes.
   - Une échelle qui ne porte qu'un des deux seuils ne se complète pas ici (`avecSeuilsPoses` ne touche que celles qui
     n'en portent aucun) : le dire, et dire que cela se règle dans l'échelle du trimestre.
   - La note prend l'échelle déjà choisie ou désignée ; sinon la plus citée du trimestre, dite à la vérification. Le
     menu actuel reste dans le tableau pour en changer.
3. **Critères** (ou cibles). Les paires proposées par `ResumeCohorte.aligner` sont cochées ensemble et confirmées d'un
   geste, avec leurs signaux (description, pondération). Celles que l'enseignant·e décoche ne sont pas gardées : elles
   seront proposées de nouveau à la visite suivante, sans bloquer. Un critère sans vis-à-vis est nommé.
4. **Vérification.** Un résumé, chaque ligne avec « Modifier ». Ce qui restera « sans repère » est annoncé avec sa
   raison et son compte. « Voir la comparaison » ouvre le tableau actuel.

Dans le tableau : un bouton « Préparer la comparaison » ; et, sous un critère qui a des « Sans repère », la raison et le
compte par raison (`aucun-niveau`, `echelle-sans-reperes`, `code-hors-echelle`, `echelle-introuvable`). `ResumeCohorte`
doit donc les compter pour les objets, comme il le fait déjà pour les zones. Pour `echelle-sans-reperes`, un bouton
ramène à l'étape 2.

**À retirer du tableau** (le lot remplace, il n'empile pas) : les menus de pose des seuils et les propositions de
paires. Y restent : les marques « Ajouté après coup », « Retirer ces seuils » et « Défaire ».

## 3. Bornes

- Aucune règle de calcul touchée, aucun trimestre modifié. Seule écriture : `comparaisonTrimestresAjouts`, dans sa forme
  actuelle. Les seuils restent gardés par source et par échelle : répondre une fois écrit une entrée par échelle.
- Les ajouts déjà gardés servent tels quels : Grégoire en a. Les étapes qu'ils règlent sont cochées et « Voir la
  comparaison » est offert tout de suite. Les groupes cochés, eux, ne sont pas gardés d'une visite à l'autre
  (comportement actuel, S14) : l'étape 1 se refait.
- Aucun nom ni DA dans le mode. Le mode « Des pratiques » ne change pas. Zones protégées intouchées.
- Hors du lot : les graphiques, le profil de l'élève, les échelles en double du trimestre.

## 4. Critères de réussite

1. Deux échelles citées sans seuils, mêmes niveaux, plus une troisième non citée : les deux sont nommées, la troisième
   non ; une réponse suffit ; aucun critère ne reste « sans repère » pour cette raison.
2. Deux échelles citées aux niveaux différents : deux réponses, aucune pose d'office.
3. Une échelle citée mais absente, et une échelle à un seul seuil : chacune est dite, avec son compte.
4. Deux groupes d'un même trimestre, une colonne chacun ; puis trois colonnes.
5. Une pratique par cibles.
6. Des ajouts gardés avant le lot : rien n'est redemandé, les nombres du tableau sont les mêmes qu'avant.
7. Stockage avant et après : seule la clé des ajouts change.
8. Chaîne d'étapes masquée : le parcours se fait quand même.
9. 820 et 1180 px, clair et sombre : ni débordement, ni cible tactile sous 44 px ; clavier et focus au titre de l'étape.

Chaque banc neuf doit avoir été vu rouge avant d'être cru. Chromium et WebKit.

## 5. Tranché par Grégoire (29 déc., 9 h 41)

Le mode « Des trimestres » s'appelle désormais « Des groupes », partout où l'écran le nomme. Les noms techniques
(`comparaisonTrimestresAjouts`, `comptri-*`, noms de fichiers) ne changent pas : des ajouts sont déjà gardés.

## 6. Lots suivants, dans l'ordre convenu le 29 déc. (non commandés)

Esquisse : https://claude.ai/artifact/YCmeHDitJKSYp2YGriyT6X (« visuellement efficace », Grégoire).

1. **Graphique de la comparaison.** Vue polaire, une mesure à la fois (atteignent la réussite ; en force), un contour
   par colonne, sans surface remplie, ordre des critères fixe, contour interrompu par un « sans repère ». Pas de vue
   polaire sous trois critères. Le tableau reste.
2. **Profil de l'élève.** Le niveau retenu par critère, les deux seuils en cercles. À régler d'abord : des évaluations
   sous des échelles différentes n'ont pas les mêmes cercles.
