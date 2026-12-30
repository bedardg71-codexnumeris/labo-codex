# Rapport : le graphique polaire du profil de l'élève

29 déc. 2026. Consigne : `CONSIGNE-2026-12-29-graphique-polaire-profil.md`. Branche `lot/profil-graphique-polaire`, empilée sur
`lot/comparaison-graphique-polaire` (6314754ca). Version prévue : 1.312.0 (Grégoire, 29 déc., 10 h 52). Fusion et mise en ligne
non approuvées.

## Ce qui est fait

Profil, onglet « Forces et défis » : au-dessus des listes, un rayon par critère, objectif ou cible, un contour, deux cercles
pour les deux seuils, et trois choix de rayons. Les listes ne changent pas.

- `js/profil-graphique-polaire.js` (neuf) : la distance, le choix des rayons, la carte. Aucune écriture.
- `js/pratiques/objet-suivi.js` : sur demande (`avecPlaces`), la place du niveau et celle des seuils. Sans la demande, la
  lecture est celle d'avant : le dépistage, la RàI et la comparaison ne voient rien de neuf.
- `js/graphique-polaire.js` : repris tel quel.

## À savoir

**Sans les deux seuils dans l'échelle, aucun graphique ne paraît.** C'est le cas du groupe « Par standards » de la démo : son
échelle n'a pas de seuils, ses cibles sont « sans repère ». Rien n'a été changé dans la démo (hors du lot).

## Les mots de l’écran (validés par Grégoire, 29 déc., 12 h 30)

1. « Un rayon par cible. La distance montre la place du niveau devant tes deux seuils, pas une note. » (ou « par critère »,
   « par critère ou objectif »)
2. « Toutes » ou « Tous », « Avec un niveau », « Avec au moins deux traces »
3. « 9 cibles affichées sur 12. 3 sont cachées par ton choix. »
4. « Seuil de réussite », « Seuil de maîtrise »
5. Sous un nom sans point : « Pas encore évaluée », « Sans niveau, 3 traces », « Échelle sans ses deux seuils », « Niveau
   absent de l'échelle », « Échelle introuvable »
6. « Là où il manque un point, ce n'est pas un zéro : la raison est sous le nom. »
7. « Il faut au moins trois cibles avec un niveau pour dessiner le graphique. Les listes plus bas montrent tout. », précédé de
   « 1 cible retenue sur 4. 3 sont cachées par ton choix. »
8. « Au-delà de douze cibles, le graphique ne se lit plus. Choisis-en moins, ou lis les listes plus bas. »
9. Lu par un lecteur d'écran : « Forces et défis, 12 cibles : 5 en force, 3 en progression, 2 en défi, 2 sans point. Les
   niveaux sont dans les listes qui suivent. »

## Les suppositions (validées par Grégoire, 29 déc., 12 h 30)

10. Le graphique est au-dessus des listes, sous la phrase qui explique le classement.
11. La distance : réussite à la moitié du rayon, maîtrise aux trois quarts, dernier niveau au bord, dans l'échelle propre à
    chaque critère.
12. Une échelle à un seul seuil interrompt l'axe, même quand la liste classe le critère en force ou en défi.
13. Plus de douze rayons : pas de graphique. Si un des trois choix ramène à douze ou moins, les choix restent offerts avec la
    phrase 8 ; sinon rien ne paraît.
14. Le choix des rayons vaut pour la visite et suit d'un profil à l'autre ; il revient à « Toutes » au rechargement.
15. Un nom de plus de deux lignes est coupé dans le dessin ; la liste le donne en entier.

## Preuves

- Banc neuf en Vitest : 14 essais ; treize défauts introduits exprès, treize rouges.
- Banc neuf de navigateur : 8 essais, verts sous Chromium et WebKit Linux ; quatre défauts introduits exprès, quatre rouges.
  820 et 1180 px, clair et sombre, douze cibles : aucun chevauchement, aucun débordement, aucun nom coupé.
- Dans la démo, avec et sans le graphique : listes identiques, rapport de l'élève identique, stockage inchangé au clic.
- Suite Vitest entière : 16 965 essais, un rouge attendu : la sentinelle de l'anti-cache compare les `?v=` à la date de la dernière
  version (1.310.0, 28 déc.). La branche de base l'a déjà ; il se règle au changement de version. Un autre essai (icônes suivies
  par git) a dépassé son délai quand trois passes tournaient ensemble ; rejoué seul, il est vert.

Non essayé : iPad, Safari sur le Mac, données réelles.
