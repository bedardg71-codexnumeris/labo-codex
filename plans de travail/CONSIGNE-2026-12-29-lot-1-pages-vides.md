# Consigne : dépistage selon la pratique, lot 1, les pages vides

Écrite le 29 déc. 2026 (Opus 5.6), fil « Discuter du dépistage et du suivi » (cmsg_01RKzinztM57Dr587zTUePXb8p1TwapdGs3ye7WZoJRayD).

- **Accord de Grégoire** : 29 déc., 19 h 00 (Toronto), « Oui, allons-y » (cmsg_01RKzinztM57Dr587zTUePXb9fG6rLJTxoXeYiro9uCkoX), pour écrire cette consigne et coder ensuite en PR **brouillon**, une fois la 1.312.0 en ligne. Ni fusion ni mise en ligne. **Version visée : 1.315** (Grégoire, 29 déc., 19 h 02, cmsg_01RKzinztM57Dr587zTUePXbWfGPCxAwRctNgEym9JvYBL) ; mise en ligne à approuver.
- **Cadrage qui fait foi** : https://claude.ai/artifact/JJ82eUh8Mkrt7z2Fc996wr. Mémoire : `/channel_private/depistage-selon-la-pratique.md`.
- **Base** : `main` une fois la 1.312.0 en ligne. Lu sur la PR 378 (`dcac521`), qui la prépare. Rien n'a été essayé à l'écran : « lu » veut dire lu au code.
- Une seule PR, petite.

## 1. Le but

Une page sans données nomme les éléments qui la rempliraient et ce qu'ils permettraient de voir. L'enseignant·e décide de les créer ou non.

Le cas de départ, rencontré par Grégoire le 29 déc. : codex fictif, pratique cumulative, deux productions notées en points, aucune grille. Au profil, « Critères » est blanc et « Forces et défis » dit seulement qu'il n'y a aucun critère.

**Principe à ne pas franchir** : Luciole ne prescrit aucune action. Pas d'impératif (« crée une grille », « va dans… »), pas de bouton d'appel à l'action, pas de ton d'alerte. Un constat et une possibilité.

## 2. Ce qui change

### A. Profil › Développement des habiletés › « Critères »
Lu : `_genererGraphiqueCriteresHTML(da)` (js/profil-etudiant-sections-affichage.js) rend `''` quand aucune évaluation ne porte de critère. L'onglet s'ouvre par défaut, donc blanc.
- Rendre à la place le texte V1, V2 ou V5 (§ 3). Ne pas changer le nom de l'onglet ni l'ordre : c'est le lot 2.
- `creerGraphiqueCriteres` ne doit pas être appelée quand il n'y a rien à tracer. Deux appels à garder en tête : celui de la fonction et celui de `changerOngletDeveloppement` (js/profil-etudiant-diagnostics.js, vers la ligne 108).

### B. Profil › « Forces et défis »
Lu : `htmlDeLaLecture` (js/profil-forces-defis.js) affiche la règle de classement, puis `MOTS.sansCritere` ou `MOTS.sansCible`.
- Sans aucun objet : V1 ou V2 remplace ces deux phrases. Ne pas afficher la règle de classement dans ce cas : elle explique un classement qui n'existe pas.
- Des niveaux inscrits, mais tous « sans repère » parce que l'échelle n'a pas ses deux seuils : V3, au-dessus des listes. Condition : au moins un objet a un niveau (`retenu`) et tous ceux qui en ont un portent la raison `echelle-sans-reperes`. C'est le cas du groupe « Par standards » de la démo.
- Le cas « aucun niveau pour l'instant » garde sa phrase (`MOTS.aucuneCopie`).

### C. Au moment de choisir ou de créer une grille
Texte V4, en petit et en gris, toujours visible :
- fiche d'une production, sous la rangée `#champGrille` (index.html). `#noteGrille` existe déjà à cet endroit : elle dit déjà le cas du portfolio et des artefacts (js/productions.js, vers la ligne 2593) ; ajouter une ligne distincte, cachée quand le choix de la grille l'est ;
- éditeur de grille, sous la rangée nom, type et description.

V4 parle de suivre une évolution : vrai aujourd'hui pour les critères repris. **Pour les objectifs, c'est faux tant que le lot 2 n'est pas fait** (lu : `obtenirDonneesCriteres` ne lit que les noms de critères). D'où V4 limité aux critères repris dans ce lot ; le lot 2 ajoutera les objectifs.

## 3. Les textes

V1, V3 et V4 viennent du cadrage, accepté comme point de départ. V4 y est raccourci pour la raison ci-dessus. V2 et V5 sont neufs. **Tous sont à montrer à Grégoire, d'un coup et numérotés, à la fin du codage.**

| | Quand | Texte |
| --- | --- | --- |
| V1 | Ni critère ni cible, hors « Par standards » | Cette page montre où en est l'étudiant·e par critère ou par cible d'apprentissage. Elle se remplit avec des critères repris d'une production à l'autre ou avec des cibles d'apprentissage. Pour l'instant, ses résultats se lisent dans la note du cours. |
| V2 | « Par standards », aucune cible | Cette page montre où en est l'étudiant·e par cible d'apprentissage. Elle se remplit quand la pratique du groupe a des cibles et que des niveaux y sont inscrits. |
| V3 | Des niveaux, mais une échelle sans ses deux seuils | Les niveaux sont inscrits. Avec un seuil minimal de réussite et un seuil de maîtrise dans l'échelle, cette page pourrait les situer. |
| V4 | Choix ou création d'une grille | Des critères repris d'une production à l'autre permettent de suivre leur évolution. |
| V5 | « Critères », en « Par standards » avec des cibles, mais sans production évaluée par critères | Cette page trace les critères des productions évaluées. Les cibles se lisent dans « Forces et défis ». |

Un seul endroit pour V1, V2 et V5, lu par les deux onglets. Textes échappés, apostrophes et guillemets français, aucun emoji.

La règle « à partir de trois évaluations » n'est **pas** dite dans ce lot : le graphique trace encore dès la première. Elle vient avec le lot 2.

## 4. Hors du lot

Ordre et nom des sous-onglets, seuil de trois, RàI en alternative, constats, moyenne du groupe (lots 2 à 5). Aucun calcul, aucune note, aucune donnée enregistrée ne change. Rapports et PDF : inchangés. Vérifier que `ProfilForcesDefis` et le graphique n'y sont pas repris ; s'ils le sont, le dire avant de toucher.

## 5. Vérification

- Vitest : chaque texte dans son cas et absent des autres ; aucun appel du graphique sans données ; V3 avec une échelle sans seuils, puis avec un seul seuil, puis avec les deux ; mélange de niveaux situés et sans repère (V3 absent). Chaque essai neuf doit rougir sans le changement.
- Bancs qui nomment ces fonctions, à relire : `profil-graphique-polaire-2026-12-29`, `sentinelle-traces-lot-c-depistage-1-278`, `refactor-profil-etudiant`, `legende-criteres-echappee-1321`, `sentinelle-1055-un-diagnostic-se-lit-autrement`.
- Playwright (Chromium et WebKit du nuage) : refaire le cas de Grégoire avec des données fictives ; groupe « Par standards » de la démo ; fiche de production et éditeur de grille.
- Captures à 1180 et 820 px, clair et sombre, dans `/mnt/project-files/depistage/lot-1/`.
- Rouge attendu : la sentinelle de l'anti-cache, jusqu'au changement de version.
- Fiche au BACKLOG : premier numéro libre (#1417 est le dernier vu sur la PR 378 ; à revérifier).
- Données fictives seulement : le dépôt est public. Ne jamais demander à Grégoire d'ouvrir son codex dans un aperçu Netlify sur l'iPad.

## 6. À remettre à Grégoire

La PR en brouillon, deux captures (avant et après le cas de départ), puis V1 à V5 et les suppositions, numérotés, en un seul message.
