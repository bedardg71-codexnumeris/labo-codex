# Rapport : les constats dans la liste et au profil (dépistage, lot 4)

30 déc. 2026. Consigne : `CONSIGNE-2026-12-29-lot-4-constats.md`. Branche `lot/constats`, partie de `lot/rai-lit-les-cibles`
(PR 386, #1421). Version visée : 1.315. Fusion et mise en ligne non approuvées. Fiche #1422.

## Ce qui change

- `js/constats.js` calcule neuf constats (cinq défis, quatre forces) à la lecture ; les nombres de départ sont dans un seul objet,
  `VALEURS_DE_DEPART`. Rien n'est enregistré. Aucune note, aucun indice, aucun niveau RàI ne les lit.
- Suivi › Étudiant·es : bascule « Défis | Forces », un bouton par constat (symbole, nom, nombre d'élèves), un filtre à la fois, tri
  selon le nombre du constat ; colonne « Constats » entre RàI et Interv. ; RàI en « 1 » (nom accessible « Niveau 1 ») ; « Groupe »
  masquée quand la liste ne contient qu'un groupe.
- Profil : carte « Constats » en haut du premier onglet de la famille.
- « Par standards » : les constats 2 et 3 se lisent cible par cible ; le constat 2 est la fonction même de la difficulté persistante.

## Décisions prises au codage, à confirmer

1. Un travail dont l'échéance n'est pas passée n'est pas « non remis ». L'indice C ne change pas.
2. Les boutons suivent le mot du cours (« Artefacts non remis ») ; un seul travail : « 1 production remise sur 1. »
3. Une séance sans fiche de présence pour l'élève ne compte ni comme absence ni comme présence. Les périodes reprises en intervention
   comblent une absence, comme dans l'indice A. Une présence partielle n'est pas une absence, mais écarte « Présence récente ».
4. « Par standards » : le nombre de la liste est le nombre de cibles ; pour le dernier résultat, le niveau quand une seule cible est
   concernée. Les deux dates exigées par la RàI le sont aussi.
5. « Aucune trace » : une trace est une copie reçue ou évaluée, une inscription, une observation ou une conversation. Le constat se tait
   quand le groupe n'a eu ni travail dû ni trace sur la même période.
6. Les productions facultatives évaluées comptent parmi les résultats ; les diagnostiques et les copies non recevables, non.
7. Élève hors des calculs du groupe : pas de carte au profil.
8. Pour que la table tienne à 1180 px : marges des cellules à 6 px, flèches de tri à côté de A, C et P, symboles sur plusieurs lignes au besoin.
9. Le nombre des boutons compte les élèves que gardent les autres filtres.

## Largeur, à 1180 px

Un groupe : aucun défilement, même avec cinq symboles à chaque ligne. Deux groupes et cinq symboles partout (pire cas) : la table
dépasse de 73 px et défile. À 820 px, elle défile comme avant.

## Preuves

- Vitest : banc neuf `constats-2026-12-30` (30 essais). Vingt-huit défauts introduits exprès, vingt-huit rouges (un après l'ajout d'un essai).
  Suite complète : seul rouge attendu, l'anti-cache, jusqu'au changement de version.
- Témoin dans la démo (hybride, « Par standards », cumulative fictive) : notes, indices, niveaux RàI identiques avant et après ; moyennes et
  corrélations de l'en-tête aussi.
- Rendu de la liste, médiane de 25 rendus, Chromium, dix élèves : 22 ms avant, 29 ms après (hybride) ; 9 et 13 ms (« Par standards »).
- Navigateur : banc neuf de quatre essais, Chromium et WebKit Linux ; clavier, noms accessibles, mode anonymisé ; captures à 1180 et 820 px,
  clair et sombre (dossier du projet, `depistage/lot-4/`).
- Bancs voisins mis à jour : « Niveau 3 » devenu « 3 » dans la liste, colonne « Groupe », avis de débordement mesuré à 1000 px.
- `vue-simple-modeles-actuels-epingles` : deux rouges sous Chromium, les mêmes sur la branche du lot 3 ; vert sous WebKit, le moteur du dépôt.

## Proposé, non codé

- Nommer le dernier travail au profil : « Dernier résultat : 62 (Analyse 3). Précédents : 75 et 78. »

Non essayé : iPad, Safari sur le Mac, données réelles.
