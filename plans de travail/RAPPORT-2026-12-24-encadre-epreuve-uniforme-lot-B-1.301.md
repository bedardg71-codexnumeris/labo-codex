# Rapport : l'encadré de l'épreuve uniforme dans le PDF (1.301, lot B)

24 décembre 2026 (Fable), fil « Mettre à jour l'encadré de l'épreuve uniforme ». Fiche #668, lot 6.
Consigne : `CONSIGNE-2026-12-24-labo-et-aide.md`, lot B ; consigne d'origine `CONSIGNE-projection-euf-parametrable.md` § Lot 6 ; mots : `TEXTES-A-RELIRE-2026-10-15.md` § 4.
Base : la branche de la PR 268 (`lot/1.300-d-ecarts-de-suivi-2026-12-24`, aec7549), elle-même sur `essai/reunion-provisoire-1.290-1.293-2026-12-24`, qui n'est pas en ligne.
Branche : `lot/1.301-b-encadre-epreuve-uniforme-2026-12-24`. PR en brouillon ; ni fusion, ni release, ni ligne des Nouvelles.

## Les lots 1 à 5, confirmés avant de coder

« Lu » = lu au code de la base.

| Lot | État | Preuve |
|---|---|---|
| 1, le registre | livré | Lu : `js/evaluation-projection.js` (modèles, paliers en ratio, `calculer`). |
| 2, un seul lieu pour le texte | livré | Lu : `_projectionEUF` (`js/evaluation-calcul.js`) appelle le registre ; `genererRetroactionEUF` n'existe plus. |
| 3 et 3b, le gabarit | livrés | Lu : `js/grilles.js` (« Fixer une limite », paliers repliés, `ratioDuPourcent`). |
| 4, le transport | livré | Fiche (1er sept.) et `sentinelle-668-lot4-669-transport-projection`. |
| 5, les sentinelles | livré | `sentinelle-668-projection-euf-livree-par-le-gabarit`, verte. |

Rien ne manquait : le lot 6 a été codé.

## Ce qui est codé

1. `js/evaluation-projection.js` : `encadre(critere, {erreurs, mots})`. Il passe par le même `calculer` que la phrase du commentaire et rend les nombres, la rangée des paliers (bornes en erreurs sur la longueur de référence) et les phrases. Il ne lit jamais `facteurNormalisation`, ni le texte du commentaire.
2. `js/synthese-retroaction-data.js` : le critère du PDF reçoit `projection`, bâti des mêmes nombres que la ligne compacte (`erreurs` ou `totalErreurs`, et `mots`). Les noms des paliers et la ligne du service passent par l'anonymisation. Une production non recevable n'en a pas.
3. `js/synthese-retroaction-rendu.js` : l'encadré se rend sous le critère, dans le même bloc. La rangée reprend le patron des cases de l'échelle ; le palier de l'élève est encadré d'encre, les autres sont en gris. Aucune couleur de verdict.

Les mots vivent dans le registre et non dans le rendu : la sentinelle #581 interdit au rendu du PDF de nommer une discipline.

Source ou stock : source et stock. L'encadré naît des nombres déjà enregistrés ; une production évaluée avant ce lot le reçoit à son prochain PDF. Rien n'est écrit dans les données.

## La densité, mesurée au rendu

Chromium, les vingt productions de la démo (grille « Français écrit », cinq critères).

- L'encadré fait 97 px sans la ligne du service, 106 à 114 px avec elle.
- Avant : 15 pages sur 20 tenaient dans la hauteur d'une lettre (1 056 px). Après : 1 sur 20. La plus longue passe de 1 121 à 1 235 px.
- La page n'est jamais coupée : le PDF allonge sa page (mécanisme d'avant ce lot, `travaux-export-pdf.js`). À l'impression, une page plus longue est réduite pour tenir sur la feuille.
- Le repli de la consigne d'origine (verdict sur une ligne, cadrage descendu au bilan) ne ramènerait pas la page dans la lettre : la marge libre des pages de la démo va de 2 à 76 px.

Captures : `/mnt/project-files/plan-1.301/lot-b/` (`pdf-encadre-demo.png`, `pdf-encadre-demo-detail.png`, `pdf-encadre-zero-erreur-detail.png`).

Vu en passant : la première production de la démo ne porte pas la phrase « En prévision de l'EUF » dans son commentaire (la cartouche ou un texte personnalisé a pris la place). C'est le constat du 1er sept. ; l'encadré, lui, est là.

## Essais

- Vitest entier depuis `tests/` : 15 878 essais, 2 rouges à la première passe, tous deux causés par ce lot et corrigés (les mots de l'encadré étaient dans le rendu, sentinelle #581 ; une découpe par `indexOf` dans le banc neuf, sentinelle #858). Rejoués ensuite : ces deux sentinelles, le banc neuf et les 89 fichiers qui touchent les trois modules, 1 707 essais verts. La suite entière n'a pas été rejouée après ces deux corrections.
- Banc neuf `encadre-epreuve-uniforme-668-lot6.test.js` : 19 essais. Cas de la consigne : palier « zéro erreur » (A.g, C.b), sans mots (A.g, B.d), service vide (A.e), lien vide (A.d), norme autre que 30 sur 900 (A.f).
- Break-tests, chacun rejoué puis défait : `encadre` lit `facteurNormalisation` (A.f rouge) ; garde d'arrondi retirée (A.c) ; service à tous les paliers (A.d) ; garde du critère neuf retirée (A.h) ; anonymisation retirée (B.c) ; encadré retiré du rendu (C.a à C.d) ; `projection` gardée sur une production non recevable (B.d). Rejoués après le déplacement des mots vers le registre.
- Chromium : `encadre-epreuve-uniforme-668-lot6.spec.js` (1 vert) ; voisins `critere-algorithmique-etape-0`, `critere-algorithmique-dit-vrai`, `ce-que-l-eleve-lit-703-705`, `copie-non-recevable-note-28-oct` : 13 verts, sur le code final.
- Non joués : le reste de Playwright, WebKit, Safari, iPad, un vrai PDF rasterisé (html2canvas).

## Ce qui se croise avec les autres lots

- `js/synthese-retroaction-rendu.js`, `js/synthese-retroaction-data.js` : `renderCritere` et `construireCriteres`. Le lot D de la 1.300 ne les a pas touchés.
- `js/evaluation-projection.js` : une fonction ajoutée et un export ; rien d'existant n'est modifié.
- `index.html` et les jetons de cache : non touchés (`release.mjs` le fera).
- `BACKLOG.md` : une ligne ajoutée sous #668.

## Suppositions

- **S1.** Titre : « Ta production et l'épreuve uniforme de français ». Le texte du 15 oct. disait « Ta copie » ; la règle du 20 déc. met « production » partout, et le PDF dit déjà « dans ta production ».
- **S2.** Une seule erreur : « 1 erreur a été comptée ». Le texte accepté ne donnait que le pluriel.
- **S3.** Les parenthèses du texte accepté, « (900 à l'épreuve) » et « (30) », étaient des exemples de valeurs et ne s'impriment pas : « un texte de 900 mots en compterait environ 23,1. L'épreuve en tolère 30. »
- **S4.** « Seulement aux paliers Risqué et Échec » se lit dans la grille : le service paraît au palier qui porte une phrase de recommandation. Un·e enseignant·e qui en écrit une à « Bien » le verra aussi là.
- **S5.** La projection reste du côté de la borne où elle se trouve : 9,04 s'affiche « 9,1 » sous « Très bien », jamais « 9 ».
- **S6.** Un critère neuf (né depuis le 26 oct., sans discipline) qui fixe une limite ne reçoit aucun encadré : les mots acceptés nomment l'épreuve de français et seraient faux pour lui.
- **S7.** Une production non recevable, ou sans nombre de mots, n'a pas d'encadré.
- **S8.** L'encadré est sous le critère, sur toute la largeur, et non dans la colonne de droite de la consigne du 1er sept. : le texte du 15 oct. dit « sous le critère qui porte la projection ».

## À valider ou à trancher par Grégoire

> **Validé par Grégoire le 24 déc. 2026, 15 h 05** (« validé », en réponse aux sept points). Points 1 à 6 acquis : l'encadré complet et la page plus longue, le titre, la mesure, la règle du service, le critère neuf sans encadré, S5, S7 et S8. Le point 7 posait un choix entre deux voies : il lui est reposé seul.

1. **La longueur de la page.** L'encadré fait dépasser la hauteur d'une lettre à presque toutes les productions de la démo (voir la mesure). Garder l'encadré complet et la page plus longue (recommandé : la voie (b) le demande, et cinq pages sur vingt dépassaient déjà), ou l'alléger.
2. **S1**, le titre avec « Ta production ».
3. **S2 et S3**, la phrase de la mesure telle qu'elle s'imprime.
4. **S4**, la règle du service.
5. **S6**, le critère neuf sans encadré. Sinon, des mots neutres sont à écrire pour lui (titre et phrase de cadrage).
6. **S5, S7, S8.**
7. **7.37 (#1084)**, toujours ouverte : rayer l'entrée, ou joindre à #668 une grille d'exemple « critères EUF ». Rien n'est codé là-dessus.
