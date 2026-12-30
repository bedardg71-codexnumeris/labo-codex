# Consigne – dépistage, lot 5 : la moyenne du groupe et l'onglet « Progression temporelle ACP »

Version visée : 1.315. Écrite le 29 déc. 2026 (Toronto). **Codage PAS approuvé** tant que Grégoire n'a pas donné son feu vert à ce lot. Fusion et mise en ligne pas approuvées. PR brouillon, à part, sur la branche du lot 4 (constats).

## Ce que Grégoire a décidé

- 18 h 28 et 18 h 37 : la moyenne du groupe est offerte ; elle sert de contexte, jamais de déclencheur.
- Éteinte au départ, offerte dans les trois familles (cadrage).
- 22 h 40 (cmsg_01RKzinztM57Dr587zTUePXbH4KfgXrFiZfWtGYsojG4mc) : moyenne dans Accompagnement, carte « Contexte d'apprentissage » ; « Progression temporelle ACP » au bas d'« Engagement ACP », parce qu'elle prend trop de place à part et qu'elle est rarement consultée.
- 22 h 42 (cmsg_01RKzinztM57Dr587zTUePXbLbY1aaRNZJHyhspeGGYd2S) : les deux emplacements. La moyenne **par travail** dans Productions, la moyenne **générale** dans Contexte.

Conséquence retenue par Claude : la ligne « Dernier travail » proposée pour la carte Contexte est abandonnée, puisque Productions la donne pour chaque travail.

## 1. Le réglage

Suivi › Dépistage, dans la carte des outils d'affichage du profil, une case de plus. Préférence neuve dans `js/preferences.js` (`DEFAUTS`), valeur `false`, dans la démo aussi. Rien à migrer. Éteinte : le profil est identique à celui d'avant le lot, au caractère près.

La page Dépistage sera réorganisée par le lot 7 : poser la case, sans rien déplacer.

## 2. La moyenne par travail (Productions)

Où : la cellule « Note » de la liste (`_celluleNoteProfil`, `genererSectionProductions`), sous la note, en petit et en gris. Pas de colonne neuve.

Calcul, pour une production :
- les élèves actifs du même groupe-cours (`estEtudiantExclu` écarte les autres), l'élève affiché compris ;
- pour chacun, la seule évaluation qui compte (même choix qu'à la note : ni remplacée, ni brouillon, ni travail en cours, ni non recevable). Reprendre la règle existante, ne pas la récrire ;
- un travail non remis n'entre pas dans la moyenne ;
- affichée seulement si **au moins la moitié** des élèves actifs ont un résultat qui compte.

Elle ne paraît pas :
- pour une production sans note chiffrée (niveau inscrit à une cible seulement, dénotation) ;
- quand « Masquer les notes par travail (note différée) » est allumé ;
- sous le seuil de la moitié : rien, sans message.

Elle paraît aussi à côté de « Non remis » : on voit alors que les autres l'ont fait. (Supposition S2.)

## 3. La moyenne générale (Accompagnement › Contexte d'apprentissage)

Une ligne de plus sous « Complétion (C) » : la performance de l'élève et celle du groupe.

- La moyenne est **celle de l'en-tête de Suivi › Étudiant·es** (`moyenneP`, `js/etudiants.js`, vers la ligne 896). Sortir ce calcul dans une fonction partagée ; aucun chiffre de l'en-tête ne bouge. Ne pas lire `window._moyennesToutes` : elle dépend de l'ouverture de la liste et de ses filtres.
- La performance de l'élève est celle que le profil montre déjà. En alternative, la note tirée des cibles ; sans note, la ligne ne paraît pas.
- La ligne n'entre dans aucune qualification : ni la pastille de la carte, ni `determinerAlerteContextuelle`, ni la RàI, ni un constat du lot 4.
- État « En attente de données » : rien de plus.

## 4. « Progression temporelle ACP » dans « Engagement ACP »

- Retirer l'entrée `progression` de `SECTIONS_PROFIL` ; son contenu passe au bas de `genererSectionMobilisationEngagement`, dans une section repliable (`genererSectionCollapsible`), **fermée au départ**.
- **Piège** : `genererSectionProgression` crée son graphique par `setTimeout`. Dans une section fermée, Chart.js mesurerait une largeur nulle. Créer le graphique à la première ouverture, le redimensionner aux suivantes. À éprouver dans un navigateur : ouvrir, fermer, rouvrir, changer d'élève.
- La case « Graphiques d'évolution ACP » continue de montrer ou de cacher ce bloc. Comme il vit maintenant dans « Engagement ACP », il disparaît avec cet onglet (supposition S4).
- Quelqu'un dont le profil était ouvert sur l'ancien onglet arrive sur « Engagement ACP », pas sur le premier onglet.
- Mots à suivre : `index.html` (vers 8097 et 8099, 11064, 11112), `js/guides-pedagogiques.js:118`, `js/accompagnement-contenu-hover.js:187`, `tests/integration/profil-rangee-1151.spec.js`. Chercher aussi les parcours et les captures.

## Hors du lot

Médiane, écart-type, rang ; la liste ; les constats ; le PDF et le rapport ; le ménage de Suivi › Dépistage (lot 7).

## Textes à montrer à Grégoire à la fin du codage

- M1 (case) : « Moyenne du groupe »
- M2 (aide) : « Montre la moyenne du groupe à côté du résultat de l'élève, pour situer un résultat. Elle n'entre dans aucun calcul du dépistage. »
- M3 (Productions) : « groupe : 65 % »
- M4 (Contexte) : « **Performance (P) :** 68 % · groupe : 71 % »
- M5 (titre de la section repliée) : « Progression temporelle ACP »
- M6 (étiquettes d'effet) : « Profil › Productions », « Profil › Accompagnement », et pour les graphiques « Profil › Engagement ACP »

## Suppositions à lui dire

- S1 : au moins la moitié des élèves actifs pour montrer une moyenne par travail.
- S2 : la moyenne paraît aussi à côté de « Non remis ».
- S3 : un travail non remis n'abaisse pas la moyenne du travail.
- S4 : sans « Engagement ACP », pas de graphiques de progression.
- S5 : la moyenne générale ne demande aucun minimum d'élèves, comme l'en-tête de la liste.

## Essais

- Case éteinte : profil identique, trois familles.
- Moyenne par travail : moitié juste atteinte, juste en dessous, reprise, brouillon, non recevable, élève exclu, note différée.
- Moyenne générale égale à celle de l'en-tête, liste jamais ouverte et liste filtrée.
- Notes, indices et niveaux RàI inchangés dans la démo.
- Section repliée sous Chromium et WebKit, 1180 px et 820 px.
- Données fictives seulement (dépôt public). Dire ce qui n'est pas joué : iPad, Safari du Mac, données réelles.
