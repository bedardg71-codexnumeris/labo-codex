# Rapport : le graphique polaire de la comparaison

29 décembre 2026, session du nuage. Consigne : `CONSIGNE-2026-12-29-graphique-polaire-comparaison.md` (même dossier).
Branche `lot/comparaison-graphique-polaire`, empilée sur `lot/comparaison-parcours-guide` (PR 367). PR en brouillon.
Version visée : 1.312.0, avec le parcours et le graphique du profil (Grégoire, 29 déc., 10 h 52).
**Fusion et mise en ligne : pas approuvées.**

## 1. Ce qui est fait

| Consigne | État |
|---|---|
| Un rayon par critère ou cible, un contour par groupe, entre l'avis d'écart de seuils et le tableau | Fait |
| Deux mesures : « Atteignent la réussite », « En force » | Fait |
| Axe interrompu, jamais zéro, avec sa raison ; « Régler les seuils » quand c'est ce qui manque | Fait |
| Barres sous trois rayons ou au-dessus de douze | Fait |
| Nombres à côté, écart avec deux groupes, deux phrases dessous | Fait |
| § 2 bis : trois choix de rayons, ce qui est caché est toujours dit | Fait |

Fichiers neufs : `js/graphique-polaire.js` (le dessin, pur, repris par le profil) et `js/comparateur-graphique.js` (la
carte). `ResumeCohorte` compte en plus, par objet, les élèves avec un niveau et ceux qui ont au moins deux traces. Aucune
règle de calcul touchée, aucune écriture. `js/config.js`, `js/navigation.js` et `noms_stables.json` non modifiés.

## 2. Les mots de l'écran, validés par Grégoire le 29 déc. à 12 h 30

1. Titre : « Vue d'ensemble ».
2. « Un rayon par cible. Plus le point est loin du centre, plus il y a d'élèves dans cette situation. » (ou « critère » ; pour les barres : « Plus la barre est longue, plus il y a d'élèves dans cette situation. »)
3. « Mesure » : « Atteignent la réussite », « En force ».
4. « Cibles » : « Toutes », « Avec un niveau », « Avec au moins deux traces » (« Critères » : « Tous »).
5. « 9 cibles affichées sur 12. 3 sont cachées par ton choix. » ; « Aucune cible affichée sur 12. »
6. Sous un nombre : « 25 élèves », ou « 24 élèves sur 25 » s'il en manque ; colonne « Écart, en points ».
7. À la place d'un nombre : « Aucun élève situé », « Moins de la moitié des élèves situés : 10 sur 25 », « L'échelle n'a pas ses deux seuils », « Sans vis-à-vis ».
8. « Dans un groupe de 25 élèves, une seule personne vaut environ 4 points de pourcentage. »
9. « L'écart se constate entre des groupes ; il ne prouve pas l'effet d'une pratique. »
10. « Ici, la part se compte sur les élèves situés. Dans le tableau plus bas, elle se compte sur tout le groupe. »
11. « Là où il manque un point, ce n'est pas un zéro : la raison est avec les nombres. »
12. « Sans vis-à-vis, donc sans rayon : « Créativité » (groupe et trimestre). »
13. « Aucune cible commune : il n'y a rien à superposer. » ; « Pas assez d'élèves situés pour dessiner un graphique. »

## 3. Les suppositions, validées par Grégoire le 29 déc. à 12 h 30

De la consigne :
14. La mesure et le choix des rayons durent le temps de la visite.
15. La part se compte sur les élèves situés, pas sur tout le groupe.
16. Un axe s'interrompt quand moins de la moitié des élèves sont situés. La moitié juste suffit.
17. Plus de douze rayons : des barres.
18. Un rayon répond au choix si au moins la moitié des élèves de **chaque** groupe y répondent.

De ce codage :
19. Une seule copie lue dans une échelle sans ses deux seuils interrompt l'axe de son critère (lecture stricte de la consigne).
20. L'écart est celui des pourcentages affichés, arrondis, pour que la soustraction tombe juste à l'œil.
21. La phrase 9 ne paraît qu'à partir de deux groupes.
22. Avec trois ou quatre groupes, un critère absent de l'un d'eux garde son rayon sous « Tous », et se cache sous les deux autres choix.
23. À valeurs égales, les points s'emboîtent (le premier groupe a le plus grand), pour qu'aucun n'en cache un autre.

## 4. Preuves

- Vitest entier : 16 948 essais verts, 1 217 fichiers.
- 14 essais de navigateur neufs, verts sous Chromium et WebKit du nuage. Bancs voisins (comparaison, comparateur) : 37 verts sous Chromium, 26 sous WebKit pour la comparaison.
- 26 défauts introduits exprès, 26 fois rouge (journal dans le banc unitaire).
- À 820 et 1180 px, clair et sombre, douze cibles et quatre groupes : aucune étiquette coupée ou superposée, texte d'au moins 12 px, boutons de 44 px.
- **Non joués** : iPad, Safari à la main, données réelles. Les cas à deux groupes et plus reposent sur des comptes fictifs posés au sortir du comptage.
