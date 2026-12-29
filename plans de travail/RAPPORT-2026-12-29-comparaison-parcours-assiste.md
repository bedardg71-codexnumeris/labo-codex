# Rapport : le parcours assisté de la comparaison (lot 1)

29 déc. 2026, Claude Code sur le Mac. Consigne : `CONSIGNE-2026-12-29-comparaison-parcours-assiste.md`.
Branche `claude/project-thread-z234a5`, sur `main` (1.310.0). Aucune version, aucune demande de fusion.

**Livré.** Quatre étapes en haut de « Des trimestres » : quoi comparer, les seuils, les critères ou les cibles, le
résultat. **Composant repris** : la frise d'étapes commune (`js/chaine-etapes.js`), celle du Trimestre, des grilles et
des échelles, sans modification.

## 1. Où c'est

- `js/pratiques/resume-cohorte.js` (pur) : échelles employées et leur compte, empreinte (niveaux et plages), raisons des
  « sans repère » par objet.
- `js/comparaison-parcours.js` (neuf, rendu pur) : l'état des étapes et leur HTML.
- `js/comparateur-trimestres.js` : l'état, les gestes, l'ordre des colonnes.
- `styles.css` : `comptri-*`. Les menus du mode prennent le patron de `.rangee-selection-menu` : WebKit ignorait leur
  hauteur (22 px mesurés, y compris dans le tableau d'avant).

## 2. Mesuré

| Quoi | Résultat |
|---|---|
| Vitest entier | 16 925 verts, 1 216 fichiers |
| Banc neuf `comparaison-parcours-assiste-2026-12-29` (WebKit) | 10 essais verts, critères 1 à 7 |
| Bancs voisins (13 fichiers, banc neuf compris, WebKit) | 74 verts, 1 vert au second essai, 10 sautés, aucun rouge |
| Contre-épreuves | 6 défauts posés, 6 rouges, code restauré à l'identique |

L'essai vert au second passage est `depistage-dans-suivi-1381:194` (« captures, 820 px, sombre ») : délai de fermeture du
navigateur. Il n'a pas été joué sur `main` pour comparer.

Contre-épreuves : plages ignorées (critère 2), pose sur la première échelle seulement (1), pas de rangement (étape 3),
paire décochée non retenue (étape 3), raison remplacée (3), équivalence des échelles retirée (5).

Deux bancs du 28 déc. sont ajustés, parce que le tableau est maintenant à la dernière étape : ils touchent « Résultat »
avant de lire. Aucune de leurs attentes sur les nombres ne change.

## 3. Non mesuré

- Les données réelles de Grégoire : aucune lecture, tout est joué dans la démo avec des échelles fictives.
- Safari sur l'iPad réel (la liste native des menus, le toucher).
- La suite WebKit entière : elle appartient au verdict de la version.

## 4. Suppositions

1. « Oui stp » (29 déc., 9 h 30) est lu comme le feu vert de ce lot.
2. **Critère 5, tenu en partie.** Les colonnes ne sont pas gardées après un rechargement : la forme de la clé ne prévoit
   que les seuils, les paires, les échelles et les notes. Il faut donc rechoisir les trimestres ; « Continuer » mène
   ensuite droit au résultat, sans rien redemander. Pendant la visite, l'étape ouverte est retrouvée.
3. Mêmes niveaux = même code ET même nom. Un nom différent demande une réponse à part.
4. Plusieurs échelles employées qui ont mêmes niveaux, mêmes plages et mêmes seuils situent la note au même endroit : la
   plus employée est prise d'office. Sinon l'écran demande laquelle. C'est un ajout à D6.
5. L'étape 2 nomme aussi l'échelle qui situe la note ou les cibles, même si aucune évaluation ne la cite.
6. Le compte porte sur toutes les évaluations du groupe, reprises et remplacées comprises.
7. Une paire décochée est laissée de côté pour la visite seulement : elle est proposée de nouveau après un rechargement.
8. Un élève dont la lecture ne porte pas le critère est compté « aucun niveau noté ».
9. Par « groupes d'un même trimestre », tous les groupes sont cochés d'office, quatre au plus.
10. Les colonnes sans session lisible (la démo) vont à la fin.
11. Le tableau garde ses propres menus (« le tableau actuel »), en double avec les étapes 1 et 2.
12. Cibles tactiles : 44 px dans les étapes ; au moins 32 px dans le tableau, règle des zones denses du 25 déc.

## 5. Les mots de l'écran, à valider

**La frise.** 1. « Quoi comparer » 2. « 2 colonnes » 3. « Seuils » 4. « 3 à poser » 5. « échelle à choisir »
6. « Critères » / « Cibles » / « Critères et cibles » 7. « 4 à confirmer » 8. « Résultat »

**Étape 1.** 9. « Que veux-tu comparer ? » 10. « Des trimestres » 11. « Des groupes d'un même trimestre »
12. « Choisis un trimestre par colonne, puis son groupe. Des groupes du même cours et de la même pratique peuvent être
réunis dans une colonne. » 13. « Colonne 1 » 14. « Le trimestre et ses groupes » 15. « Chaque groupe coché devient une
colonne, quatre au plus. » 16. « Ce trimestre n'a qu'un groupe avec des élèves. » 17. « L'ordre des colonnes »
18. « De la plus ancienne à la plus récente. Tu peux le changer. » 19. « C'est l'ordre des groupes dans le trimestre. Tu
peux le changer. » 20. « C'est l'ordre que tu as choisi. Tu peux le changer. » 21. « Monter » / « Descendre »
22. « Continuer » 23. « Étape précédente »

**Étape 2.** 24. « Les seuils » 25. « Les seuils disent qui est en défi, en progression ou en force. Voici les échelles
que tes évaluations emploient. Ce que tu poses ici sert à la comparaison seulement : le trimestre n'est pas modifié. »
26. « Ces 2 échelles n'ont pas de seuils. Elles ont les mêmes niveaux et les mêmes plages. » 27. « Cette échelle n'a pas
de seuils. » 28. « IDME, Hiver 2026 : 66 évaluations » 29. « situe la note » / « situe les cibles » 30. « Poser ces seuils
sur les 2 échelles » / « Poser ces seuils » 31. « Choisis les deux niveaux avant de poser les seuils. » 32. « Rien à
régler : ces échelles ont leurs seuils. » / « Rien à régler ici. » 33. « Hiver 2026, groupe 2 : quelle échelle situe la
note du cours ? » 34. « Ses évaluations emploient des échelles différentes. Celle-ci sert aux zones de la note, pas aux
critères. » 35. « Échelles qui ont leurs seuils » 36. « Il en manque un : complète-la dans tes échelles. » 37. « Ce qui ne
se règle pas ici » 38. « 3 évaluations citent une échelle introuvable dans ce trimestre. Les critères notés avec elle
restent sans repère. » 39. « 3 évaluations emploient l'échelle de la pratique. Ses seuils se règlent dans la pratique. »

**Étape 3.** 40. « Ces éléments portent le même nom d'une colonne à l'autre, mais Luciole ne peut pas savoir si c'est la
même chose. Décoche ceux qui ne se comparent pas. » 41. « Structure, colonnes 1 et 2 : sa description a changé, sa
pondération a changé » 42. « Aligner 4 éléments cochés » / « N'en aligner aucun » 43. « Rien à confirmer. » 44. « 4 lignes
alignées par toi. Tu peux défaire un alignement dans le résultat. »

**Étape 4.** 45. « Le résultat » 46. « 10 élèves : échelle sans seuils » 47. « Régler les seuils » 48. « 3 élèves : aucun
niveau noté » 49. « 1 élève : niveau absent de l'échelle » 50. « 1 élève : échelle introuvable dans ce trimestre »
51. « 1 élève : raison non précisée »

## 6. À trancher par Grégoire

- Le nom du mode : « Des trimestres » (gardé) ou « Des groupes ».
- Garder ou non les colonnes choisies d'une visite à l'autre (supposition 2) : cela ajoute une famille à la clé des ajouts.
- Les mots ci-dessus.
