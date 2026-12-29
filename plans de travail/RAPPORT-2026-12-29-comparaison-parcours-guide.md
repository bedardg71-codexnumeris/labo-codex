# Rapport : « Préparer la comparaison », le parcours guidé

29 décembre 2026, session du nuage. Consigne : `CONSIGNE-2026-12-29-comparaison-parcours-guide.md` (même dossier).
Branche `lot/comparaison-parcours-guide`, depuis `main` (1.310.0, 8a9f42e). PR en brouillon, sans version.
**Version, fusion et mise en ligne : pas approuvées.**

## 1. Ce qui est fait

| Consigne | État |
|---|---|
| Quatre étapes sous la chaîne commune (`ChaineEtapes`), puis le tableau | Fait |
| 1. Groupes : des trimestres, ou des groupes d'un même trimestre ; rangement chronologique | Fait |
| 2. Seuils : échelles citées nommées avec leur compte, une réponse par lot de mêmes niveaux, reprise, rien d'office | Fait |
| 3. Critères ou cibles : paires cochées ensemble, confirmées d'un geste, signaux, sans vis-à-vis nommés | Fait |
| 4. Vérification : résumé, « Modifier », ce qui restera sans repère avec sa raison et son compte | Fait |
| Tableau : « Préparer la comparaison », la raison et le compte sous un critère sans repère, retour aux seuils | Fait |
| Retiré du tableau : menus de pose des seuils, propositions de paires | Fait (et leurs fonctions, leurs styles) |
| Mode renommé « Des groupes » partout à l'écran | Fait, noms techniques inchangés |

Fichiers neufs : `js/comparateur-parcours.js` (l'écran), `js/pratiques/preparation-comparaison.js` (les règles, pures).
Aucune règle de calcul touchée. `js/config.js`, `js/navigation.js` et `noms_stables.json` non modifiés. Le mode « Des
pratiques » rend le même HTML et le même CSV qu'avant (banc du 28 déc., critère 7).

**Ce qui vient du premier codage fait sur le Mac** (branche `claude/project-thread-z234a5`, 14e48d246, d'après une
ébauche de consigne remplacée depuis) : la hauteur des menus sous WebKit, le tri par `trierTrimestresChronologique`, le
retour du focus après un nouveau dessin, la préparation des échelles fictives des bancs. Le reste suit la consigne
approuvée. L'ébauche et son rapport ne sont pas sur cette branche.

## 2. Les mots de l'écran, validés par Grégoire le 29 déc. à 10 h 22

**Étape 1**
1. « Que veux-tu comparer ? Une colonne par trimestre ou par groupe. Des groupes du même cours et de la même pratique peuvent être réunis dans une colonne. »
2. Deux choix : « Des trimestres » (« Par exemple, l'hiver et l'automne ») et « Des groupes d'un même trimestre » (« Par exemple, le groupe 3 et le groupe 5 »).
3. « Les trimestres se placent du plus ancien au plus récent. »

**Étape 2**
4. « Où places-tu la réussite et la maîtrise ? Ces échelles n'ont pas de seuils. Sans eux, l'application ne peut pas dire qui est en défi, en progression ou en force. »
5. Titres des cartes : « 2 échelles qui ont les mêmes niveaux », « Une échelle sans seuils », « Une échelle différente », « Une autre échelle, aux mêmes niveaux ».
6. « À partir de quel niveau est-ce réussi ? » et « À partir de quel niveau est-ce maîtrisé ? »
7. « Reprendre les seuils de l'automne 2025 » ; « Laisser ces 94 évaluations sans repère ».
8. « Ces seuils servent à la comparaison seulement. Ton trimestre et tes notes ne changent pas. »
9. « … n'a qu'un des deux seuils. Une partie restera sans repère. Ça se règle dans l'échelle du trimestre (Conception › Échelles). »
10. « Une échelle citée est introuvable. 45 évaluations. Elles restent sans repère : l'échelle n'est plus dans le trimestre. »

**Étape 3**
11. « Est-ce que ce sont les mêmes critères ? Même nom, mais Luciole ne peut pas savoir si c'est la même chose. Décoche ceux qui n'évaluent plus la même chose. »
12. « Confirmer ces 3 critères » ; « Aucun critère commun » ; « Continuer sans critère commun ».
13. « Ce critère existe seulement ici : hiver 2026. Il s'affichera sans vis-à-vis. » (ou « Cette cible »)

**Étape 4 et tableau**
14. « Ta comparaison est prête », suivi au besoin de « , avec une réserve » ou « , avec des réserves ».
15. « Échelle de la note : « … », la plus citée. Tu peux en changer dans le tableau. »
16. Raisons : « Aucun niveau lu », « L'échelle n'a pas ses deux seuils », « Le niveau noté n'est pas dans l'échelle », « L'échelle citée est introuvable », « Aucune échelle n'est choisie », « La note est plus basse que le premier niveau de l'échelle ».
17. Boutons du tableau : « Préparer la comparaison » et « Régler les seuils ».
18. En haut : « Cet écran montre un écart entre des groupes. »

## 3. Les suppositions, validées par Grégoire le 29 déc. à 10 h 22

19. Les colonnes s'appellent « Colonne 1 », « Colonne 2 », pas « À gauche » et « À droite » comme dans la maquette : l'ordre change au rangement.
20. Chaque colonne garde ses cases à cocher (la réunion de groupes reste possible), là où la maquette montrait un menu.
21. « Laisser sans repère » est offert pour toute échelle, pas seulement pour une échelle différente. Ce choix dure le temps de la visite, comme un critère décoché.
22. Monter la réussite au-dessus de la maîtrise efface la maîtrise, qui se redemande ; la réponse gardée est retirée.
23. Les échelles sont réunies à l'intérieur d'un trimestre. D'un trimestre à l'autre, « Reprendre les seuils » les recopie d'un clic, jamais tout seul.
24. Les comptes portent sur les évaluations qui entrent dans la note : ni remplacées, ni brouillons, ni non recevables, ni diagnostiques.
25. « La plus citée » se compte sur les groupes cochés du trimestre, pas sur le trimestre entier.
26. L'échelle qui situe la note est nommée à l'étape 2 même si aucune évaluation ne la cite.
27. Un clic sur une étape trop loin ouvre la première qui attend une réponse.
28. Avec trois colonnes ou plus, une paire que deux autres entraînent déjà n'est pas demandée.
29. On peut préparer une seule colonne ; les colonnes vides partent en quittant l'étape 1.
30. La chaîne d'étapes reste visible au-dessus du tableau.

## 4. Les groupes gardés d'une visite à l'autre

Ajouté le 29 déc. à 10 h 22, à la demande de Grégoire : cela remplace la phrase de la consigne (§ 3) et S14.

- Où : une famille de plus, `colonnes`, dans `comparaisonTrimestresAjouts`. Même écrivain, aucun trimestre touché ; les
  ajouts déjà gardés ne changent pas.
- Quand : en quittant l'étape « Groupes », puis quand un groupe change au tableau.
- Au retour : le parcours s'ouvre à la première étape, déjà remplie ; « Voir la comparaison » est offert si tout est réglé.
- Un trimestre supprimé, un groupe disparu ou un fichier anonymisé non rechargé est laissé de côté, sans erreur.
- La démo garde les siens à part. Entrer dans la démo ou en sortir remet le parcours à son début.

## 5. Ce qui est mesuré

- **Bancs neufs** : `tests/unit/preparation-comparaison-2026-12-29.test.js` (16 essais) et
  `tests/integration/comparaison-parcours-guide-2026-12-29.spec.js` (15 essais : critères 1 à 9, reprise des seuils, groupes gardés). Bancs du 28 déc. adaptés
  au parcours (11 essais). Les 26 essais de navigateur sont verts sous Chromium et sous WebKit du nuage.
- **Suite unitaire entière** (Vitest, depuis `tests/`), sur l'état livré : 16 929 verts, aucun rouge.
- **Critère 6** : mêmes ajouts gardés, 1.310.0 et cette branche ouvertes tour à tour sur la même démo : résumés des deux
  groupes identiques octet pour octet (comptes par critère, zones, notes,
  seuils). Mesure unique, sans banc versé, faite avant l'ajout des groupes gardés, qui ne touche pas au calcul.
- **Contre-épreuves** : 26 défauts introduits un à un (22 pour les bancs de navigateur, 4 pour l'unitaire), 26 fois rouge ; le
  journal est en fin de chaque banc.
- **Bancs voisins** (`comparateur-*`, 11 essais) rejoués sous Chromium : verts.

## 6. Ce qui n'est pas mesuré

- L'iPad, Safari à la main, des données réelles (la 1.310.0 a été essayée sur l'export de Grégoire, pas ce parcours).
- Trois trimestres réels rangés dans l'ordre : les bancs jouent des fichiers fictifs tirés de la démo.
- Les boutons « Retirer la colonne » et « Retirer ces seuils » DU TABLEAU restent à 32 px de haut, comme en 1.310.0 ; dans
  le parcours, toute cible fait 44 px au moins (mesuré).
