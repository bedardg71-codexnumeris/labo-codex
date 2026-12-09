# Rapport — verdict WebKit et mise en ligne de la 1.269.0 (8 décembre 2026)

**Issue finale (quatrième reprise, 9 déc. 2026, 6 h 14) : LA 1.269.0 EST EN LIGNE**, `main` avancé à `5f9029638` (§ Q). Ci-dessous, l'issue du premier passage, conservée telle quelle.

**Issue du premier passage : ARRÊT au balayage large (règle 17). Rien n'est parti.** `main` reste à `bf22d44fa`, la 1.268.0 reste en ligne, le verdict complet n'a pas été lancé, la demande n° 95 reste ouverte.

**Branche** : `essai/accueil-aujourdhui`, sommet jugé `b3f94ead6` (ce rapport s'ajoute par-dessus, sans toucher au code). **Base** : `origin/main` à `bf22d44fa`.

**Fait** : ouverture, Vitest, bancs d'équivalence, balayage large de 66 bancs sous WebKit, contre-mesure sur `main` des sept bancs rouges hors base, mesures de position des deux bancs surveillés.
**Reste** : corriger dans le nuage les sept bancs du § 3, puis reprendre ce mandat depuis l'étape 3 sur le nouveau sommet.

Motif de l'arrêt : WebKit confirme rouges les deux bancs de bulles que le mandat nommait (`fin-des-parcours-2026-11-20:100` et `ortho-parcours-ouvrir-ton-service:200`), et le mandat dit que ce n'est pas un rouge connu de la base. Cinq autres bancs sont rouges hors base, tous verts sur `main` sous WebKit. Aucun ne relève de la règle 18 : aucun n'est rouge sur `main` (point 1), et chacun traduit un changement visible de mise en page, pas une imprécision de mesure (point 2).

## 1. Ouverture

| Mesure | Attendu | Mesuré |
|---|---|---|
| `origin/main` | `bf22d44fa` | `bf22d44fa` |
| `origin/essai/accueil-aujourdhui` | `b3f94ead6` | `b3f94ead6` |
| `main` ancêtre de la branche | oui | oui |
| `version.json` de la branche | 1.269.0 | 1.269.0, build `1208-1047` |
| Démarrage | — | 11 h 26, sur secteur, 70 % de mémoire libre (80 % une fois Chrome et l'application Claude fermés) |

Deux écarts avec le mandat, sans effet sur l'issue :

- le Mac n'avait pas été redémarré ce matin : `uptime` rendait 18 h 54 de marche à 11 h 26 (dernier démarrage le 7 décembre vers 16 h 30) ;
- la demande n° 95 porte encore le titre « ESSAI (ne pas fusionner) : accueil « Aujourd'hui » ». Elle est ouverte et fusionnable ; le titre contredit le mandat, à corriger avant la reprise.

Applications ouvertes au premier banc Playwright : Terminal, Safari, Calendrier, OneDrive, Little Snitch. Chrome et l'application Claude tournaient à 11 h 26 et étaient fermés à 11 h 28. Teams et Drift fermés.

Arbre à part : `../labo-codex-1.269.0`, branche locale `essai/accueil-aujourdhui`, `tests/node_modules` lié à celui de l'arbre principal (verrou identique).

## 2. Vitest et bancs d'équivalence

Vitest entier depuis `tests/` : **13 899 / 13 899**, 1 025 fichiers, 56 s. Banc d'équivalence de la cumulative : **96 cas** verts ; du calcul hybride : **213 cas** verts.

## 3. Balayage large (règle 17)

66 bancs joués un à un sous WebKit, sous `caffeinate -i`, gardes de charge (6) et de mémoire (60 %) avant chacun : les 66 fichiers de `tests/integration` dont le nom contient l'un des dix-huit mots du mandat ; les sept bancs modifiés par la branche en font tous partie. De 11 h 29 à 12 h 06. **56 verts, 10 rouges.** Mémoire libre : 80 % au départ, 62 % à la fin.

### Trois bancs rouges déjà dans la base

| Banc | Essai | Remarque |
|---|---|---|
| `demo-deja-ouverte-troisieme-groupe-2026-11-23` | 1180 × 900 et 820 × 1180 | À 820, l'essai casse maintenant à l'étape 7 (même cause que ci-dessous) avant d'atteindre son rouge connu |
| `palette-evaluation-compacte` | ligne 308 | Inchangé |
| `parcours-8-commentaires-2026-11-09` | ligne 623 | Inchangé |

### Sept bancs rouges HORS base, tous verts sur `main` (`bf22d44fa`) sous WebKit

Contre-mesure prise le même jour sur l'arbre `../labo-codex-assemblage-1.268.0`, même machine, mêmes gardes : les sept bancs y passent.

| Banc | Essai | Ce que WebKit mesure sur la branche |
|---|---|---|
| `fin-des-parcours-2026-11-20` | ligne 100, 820 × 1180 | Étape 7 : flèches à 375 et 292 px de la cible, deux fois sur deux |
| `demo-par-standards-2026-11-22` | A, 820 × 1180 | Même étape 7, mêmes 375 et 292 px |
| `ortho-parcours-ouvrir-ton-service` | ligne 200, 1093 × 614 | La bulle « Une intervention » recouvre son contrôle sur 539 px² ; une flèche traverse « Ajouter une intervention » |
| `en-tete-epure-2026-11-07` | ligne 101, 820 px | La navigation commence à 126 px ; le logo finit à 125 px ; l'écart exigé de 16 px tombe à 1 px |
| `pied-de-page-et-assistance-2026-11-10` | ligne 41, 820 px, sombre et clair | La version et « Nouveautés » ne sont plus sur la même ligne : 26 px d'écart vertical |
| `palette-retroaction-compacte` | ligne 175 | À 200 px de large, les trois mots tiennent sur deux rangées au lieu d'une |
| `vue-simple-modeles-actuels-epingles` | ligne 90, « Cumulative par niveaux » et « Par spécifications » | Écran des résultats : un seul écart dans le HTML épinglé, `--tn-fixe-gauche` passe de 568,125 px à 556,484 px |

Le mandat annonçait `en-tete-epure` (29, 101, 127), `parcours-1-et-2:135`, `pied-de-page:41` et `vue-simple-modeles-actuels-epingles:90` comme rouges sous Chromium et aussi rouges sur `main` dans le nuage. Sous WebKit sur le Mac : `main` est vert sur les quatre ; sur la branche, `en-tete-epure` n'est rouge qu'à la ligne 101, `parcours-1-et-2:135` est intermittent (rouge au premier essai, vert à la reprise), `pied-de-page:41` et `vue-simple-modeles-actuels-epingles:90` sont rouges.

### Essais intermittents (rouges puis verts à la reprise)

Un essai chacun dans `bulle-largeur-ipad` (ligne 85, 1180 × 820, souris), `critere-algorithmique-palette`, `palette-evaluation-un-defilement-1214`, `parcours-1-et-2`, `parcours-4`, `parcours-5-monter-ton-cours`, `parcours-fleches`, `planif-palette-compacte`, `t3-retirer-les-copies-du-demo`, `palette-evaluation-compacte` (ligne 407), `palette-retroaction-compacte` (ligne 239, intermittent sur `main` aussi) ; deux dans `entree-demo-2026-11-30`. Non mesurés sur `main`, sauf le dernier nommé : à relire au verdict de la reprise.

## 4. Mesures des deux bancs surveillés

Prises par une instrumentation provisoire des bancs, écrite puis retirée dans les deux arbres (`git status` propre, sommets inchangés). Coordonnées en px, dans la fenêtre : gauche, haut, droite, bas.

### Étape 7 des présences, 820 × 1180

| | `main` | Branche |
|---|---|---|
| Police de la bulle | système (`-apple-system`) | Luciole, 16 px |
| Bulle | 432, 822, 812, 1131 (380 × 309) | 432, 800, 812, 1130 (380 × 330) |
| Les trois cases (colonne « Présence ») | 316 à 420 de large, 720 à 891 de haut | 326 à 432 de large, 724 à 910 de haut |
| Espace entre les cases et la bulle | 12 px | 0 px |
| Flèches tracées | 3, dont une de la bulle (432, 897) vers les cases (403, 897) | 2 ; celle des cases n'existe plus |
| Colonnes du tableau | DA 100, Prénom 75, Nom 100, Présence 103, Notes 200 | DA 99, Prénom 80, Nom 106, Présence 105, Notes 189 |

Lecture (inférence) : Luciole élargit « Prénom » et « Nom » de 11 px au total ; la colonne « Présence » glisse d'autant vers la droite et vient toucher le bord gauche de la bulle. Sans espace entre les deux, le moteur ne trace plus la flèche. Le tableau lui-même garde sa largeur (41 à 779).

### Bulle « Une intervention », 1093 × 614

| | `main` | Branche |
|---|---|---|
| Bulle | 705, 8, 1085, 369 | 705, 8, 1085, 369 |
| Contrôle désigné (« Ajouter une intervention ») | 446 à 643, 305 à 351 (197 px de large) | 486 à 710, 305 à 351 (224 px de large) |
| Recouvrement | 0 | 539 px² |

Lecture (inférence) : la bulle ne bouge pas ; le bouton s'élargit de 27 px et se décale de 40 px vers la droite, son bord droit (710) dépasse le bord gauche de la bulle (705). Le nuage mesurait 506 px sous Chromium. Les 25 autres poses de bulle de ce parcours ne recouvrent rien sur la branche.

## 5. Verdict, mise en ligne, délégation

Verdict complet : **non lancé** (un rouge du balayage se traite avant, règle 17). Avance rapide de `main`, push, Netlify, `RELAIS.md` sur `main` : **non faits**. Aucun cas de délégation (règle 18) n'a été exercé ; rien n'est entré à la base.

`RELAIS.md` n'a pas été poussé sur `main` : un commit sur `main` casserait l'avance rapide de la branche, que le mandat veut garder. Ce rapport, sur la branche, tient lieu de relais.

## 6. Pour la reprise

Journaux des 66 bancs, relevés et mesures brutes, hors dépôt et à l'abri d'un redémarrage : `~/Library/Caches/labo-codex-verdict/assemblage-1.269.0/` (`balayage.tsv`, `journaux/`, `temoin/`, `mesures-*.jsonl`, `ortho-*.jsonl`). Le script `balayage.sh` du même dossier rejoue la liste, un banc à la fois, avec les gardes.

La mémoire libre a perdu 18 points pendant le balayage (80 % à 62 %) et la garde du verdict refuse sous 60 % : un redémarrage du Mac est à prévoir avant la reprise.

---

# Reprise (8 décembre, 12 h 55 à 13 h 15) — sommet `8e190c366`

**Issue : ARRÊT à l'étape 2 (référence épinglée). Rien n'est parti.** `main` reste à `bf22d44fa`, la 1.268.0 reste en ligne, la demande n° 95 reste ouverte. Vitest, balayage large et verdict : non lancés. Aucun cas de délégation exercé, rien n'est entré à la base.

Motif : la référence de `vue-simple-modeles-actuels-epingles`, reprise sous WebKit, change ailleurs que dans `--tn-fixe-gauche`. Le mandat dit : tout autre écart, arrêt. La référence n'est donc ni commitée ni poussée.

## R1. Ouverture

| Mesure | Attendu | Mesuré |
|---|---|---|
| `origin/main` | `bf22d44fa` | `bf22d44fa` |
| `origin/essai/accueil-aujourdhui` | `8e190c366` | `8e190c366` |
| `main` ancêtre de la branche | oui | oui |
| `version.json` | 1.269.0, build `1208-1229` | 1.269.0, build `1208-1229` |
| Arbre `../labo-codex-1.269.0` | avance rapide, propre | avancé de `ed8f5d8da` à `8e190c366`, propre |

Mac redémarré à 12 h 51, sur secteur, 85 % de mémoire libre. Charge à 12,9 à 12 h 55 (suites du démarrage), retombée sous 6 avant le premier banc (12 h 57). L'application Claude est ouverte : cette session y tourne. Les autres applications ouvertes n'ont pas pu être relevées (accès à System Events refusé) ; OneDrive et Little Snitch tournent en arrière-plan.

## R2. Les six bancs corrigés, sous WebKit, deux fois chacun

Un à un, sous `caffeinate -i`, gardes de charge (6) et de mémoire (60 %). **Douze passages, douze verts** (code 0). Mémoire libre : 85 % avant, 84 % après.

| Banc | Passage 1 | Passage 2 |
|---|---|---|
| `fin-des-parcours-2026-11-20` | 4 verts | 3 verts, 1 au second essai (ligne 58, 1180 × 820 : la bulle lit « 3 sur 8 » quand le banc attend « 4 sur 8 », verte à la reprise) |
| `demo-par-standards-2026-11-22` | 4 verts | 4 verts |
| `ortho-parcours-ouvrir-ton-service` | 5 verts | 5 verts |
| `en-tete-epure-2026-11-07` | 8 verts, 1 sauté | 8 verts, 1 sauté |
| `pied-de-page-et-assistance-2026-11-10` | 4 verts | 4 verts |
| `palette-retroaction-compacte` | 21 verts, 1 au second essai (ligne 239) | 21 verts, 1 au second essai (ligne 239) |

Les essais nommés au § 3 de ce matin (lignes 100, A à 820, 200, 101, 41, 175) passent tous au premier essai, deux fois sur deux. La ligne 239 de `palette-retroaction-compacte` était déjà intermittente sur `main` ce matin. La ligne 58 de `fin-des-parcours` n'a pas été mesurée sur `main` : un essai sur deux, à comparer à `main` avant le verdict (règle 18, point 1).

## R3. La référence épinglée : deux écarts, pas un

Reprise par `EPINGLER=1 npx playwright test integration/vue-simple-modeles-actuels-epingles.spec.js` sur le code de la branche, sans `INDEX_HTML`. Diff : quatre lignes, dans quatre écrans.

| Modèle | Écran | Écart |
|---|---|---|
| Cumulative par niveaux | résultats | `--tn-fixe-gauche` : 568,125 px → 556,484375 px. Rien d'autre. |
| Par spécifications | résultats | `--tn-fixe-gauche` : 368,796875 px → 363,59375 px. Rien d'autre. |
| Cumulative par niveaux | **accueil** | Carte 1 : le titre « Ta classe » devient « Listes », le bouton « Voir ma classe » devient « Voir mes listes ». Sous les quatre cartes, le paragraphe « Tes données restent chez toi. » laisse place à la carte « À propos » en quatre colonnes (« Ce que fait cet outil », « Le jugement humain », « Un outil indépendant », « Tes données restent chez toi »). |
| Par spécifications | **accueil** | Le même. |

Les écrans « choix », « pratique » et « note » des deux modèles sont identiques.

**Correction du § 3 de ce matin.** J'y écrivais « un seul écart dans le HTML épinglé ». C'était faux : le banc compare les écrans dans l'ordre choix, pratique, note, résultats, accueil, et s'arrête au premier qui diffère. « Résultats » rougissait le premier et cachait « accueil ». La reprise complète de la référence montre les deux.

Lecture (inférence) : l'écart de l'accueil est le contenu annoncé de la version (« À propos » en quatre colonnes, « Listes » en vue simple), entré par `fe27467bc`. Il ne vient pas de la police. Je ne l'ai pas tranché : le mandat ne permet que `--tn-fixe-gauche`, et ces deux libellés sont des mots que les enseignants lisent.

État laissé : la référence au dépôt est intacte, l'arbre est propre, le sommet reste `8e190c366`. La référence reprise et son diff sont hors dépôt : `~/Library/Caches/labo-codex-verdict/assemblage-1.269.0/reprise/` (`reference-reprise-webkit-8e190c366.json`, `reference-reprise.diff`, `six.tsv`, `journaux/`).

## R4. Pour repartir

Une décision suffit : l'écart de l'écran « accueil » est-il voulu ? Si oui, la suite reprend à la fin de l'étape 2 (référence commitée avec les deux écarts nommés au commentaire de tête, banc rejoué, push), puis étapes 3 à 6 sans changement. La mémoire libre est à 86 % : pas de redémarrage à prévoir.

---

# Seconde reprise (8 décembre, 14 h 40 à 18 h 30) — sommet `52bb0497e`

**Issue : ARRÊT, verdict complet ROUGE (règle 18.3). Rien n'est parti.** `main` reste à `bf22d44fa`, la 1.268.0 reste en ligne, la demande n° 95 reste ouverte. Jeton écrit sur `52bb0497e`, code 1 : 2 133 essais en 20 morceaux, 2 079 verts, 27 au second essai, 27 rouges dont 18 connus et **9 nouveaux**, 67 sautés ; une réparée (`nous-faisons-evaluer-2026-11-20`, 1180 × 820).

**Fait** : `parcours-4` départagé, fin du balayage large (73 bancs sur 73), intermittents comparés à `main`, verdict complet en 40 demi-morceaux, les cinq bancs rouges mesurés sur `main`, une retouche de banc (règle 18.2).
**Reste** : corriger les six rouges du § S3 qui tiennent au nouveau look (quatre bancs), puis reprendre depuis le balayage large sur le nouveau sommet, en y ajoutant ces quatre bancs.

## S1. `parcours-4`, le balayage, les intermittents

Mac redémarré à 14 h 40 (mémoire libre 90 %, compresseur à 0). `parcours-4-recevoir-et-rendre` : 4 sur 4 deux fois sur la branche (111 s, 110 s) et une fois sur `main` (112 s). Le rouge de 13 h 48 ne s'est pas reproduit ; lecture retenue (inférence) : la machine saturée.

Balayage large terminé : 73 sur 73. Codes non nuls : `demo-deja-ouverte-troisieme-groupe`, `palette-evaluation-compacte:308`, `parcours-8-commentaires:623`, tous à la base, et `parcours-4` (ci-dessus). Aucun rouge hors base.

Neuf bancs au second essai. Six le sont à l'identique sur `main` (relevés de la 1.268.0 : `entree-demo`, `palette-retroaction-compacte:239`, `parcours-1-et-2:135`, `presences-lot-d:126`, `parcours-fleches:425`, `palette-evaluation-un-defilement-1214:196`) ; `parcours-5:425` l'est une fois sur deux sur `main` aujourd'hui ; `ortho-lot-1` est vert deux fois de chaque côté ; `t3:119` est vert trois fois de suite sur la branche (une course du banc, ligne 130, fichier que la branche ne touche pas).

**Un figement à part** : `parcours-5:216` a attendu 300 s sur `#listeCriteres [data-critere-index="1"][data-champ="nom"]`, mémoire libre 87 % → 70 % pendant l'essai (compresseur : 1,65 M de pages). Le même figement, sur le même champ, figure au verdict de la 1.268.0 sur `main` (`nous-faisons-recevoir:130`, 7 déc.). Il ne vient donc pas de la branche ; sa cause n'est pas trouvée. Au verdict, `parcours-5` a passé sans figer (12a, 303 s).

## S2. Le verdict complet

40 demi-morceaux, mémoire libre de 86 % à 84 % du début à la fin. Coupés par le chien de garde à 8 min puis joués par la commande directe : 9b (702 s, `dissection-ipad` y attend 300 s), 12a (303 s au rejeu). Joués d'emblée par la commande directe : 5b (329 s), 17b (466 s).

## S3. Les neuf rouges nouveaux : tous verts sur `main`

Chacun des cinq bancs a été rejoué sur `main` (`bf22d44fa`), sans reprise : vert.

| Banc | Essai | Mesure sur la branche | Lecture |
|---|---|---|---|
| `seuils-une-source` | :112, contraste de la pastille sous le seuil | mode clair : 4,11:1 pour 4,5 (fond 208, 193, 175 ; `main` : 218, 215, 210 et 5,05:1). Mode sombre : 6,25:1 (`main` : 4,87) | le fond sous la pastille est plus sombre en mode clair ; le texte orange brûlé n'a pas changé |
| `barre-outils-compacte` | :284, à 1180 pt, chronomètre affiché | 2 étiquettes entières pour 3 attendues | les étiquettes sont plus larges |
| `barre-outils-compacte` | :479, un code au numéro long | « WWWWWW » coupé (`clip`) dans sa tuile | idem |
| `carte-aide-materiel-2026-11-13` | I2, 820 × 1180 | « le morceau : caché, aucune flèche ne l'a pour cible (pointes à 51 px) » | mise en page de l'étiquetage |
| `dissection-ipad-2026-11-12` | P4 · P5 · P6, 820 × 1180 | même message, sur le tableau | même cause probable que la ligne précédente |
| `dissection-ipad-2026-11-12` | P4 · P5 · P6, 1180 × 820 | délai de 300 s, sans message | à lire après correction du précédent |
| `jeu-fourni-operations-2026-11-25` | trois essais | quatre 404 : `/fonts/luciole/Luciole-*.woff2` | le petit serveur du banc ne servait pas `fonts/` ; **retouché** (§ S4) |

Les lectures de la dernière colonne sont des inférences, sauf la première et la dernière, mesurées. Aucun de ces rouges ne relève de la règle 18.1 (aucun n'est rouge sur `main`). Les six premiers traduisent un changement visible : règle 18.3, arrêt.

Ces quatre bancs n'étaient pas dans la liste du balayage large : à y ajouter.

## S4. Retouche de banc (règle 18.2)

`jeu-fourni-operations-2026-11-25.spec.js` : `'fonts/'` ajouté à `DOSSIERS_SERVIS`, la liste des dossiers que sert le serveur du banc. Aucun fichier servi ne change ; précédent : `scripts/construire-publication.mjs` a reçu `'fonts'` dans ce même lot. Preuve : 5 sur 5 sous WebKit après la retouche (3 rouges avant). L'autre banc qui porte une liste `DOSSIERS_SERVIS` (`visionneuse-pdf-worker-echec-non-memorise`) est vert au verdict : laissé tel quel.

## S5. Pour repartir

Relevés hors dépôt : `~/Library/Caches/labo-codex-verdict/assemblage-1.269.0/` (`reprise/balayage.tsv`, `reprise/journaux/`, `juger-52bb0497e.txt`, `rouges.mjs`, `tour.sh`, `repere.sh`). Mémoire libre à 72 % après les mesures sur `main` : pas de redémarrage à prévoir pour un balayage, à relever avant un verdict.

Décision qui remonte à Grégoire : aucune pour l'instant. Les corrections du § S3 sont du réglage de mise en page et de contraste ; si l'une demandait de changer l'orange brûlé lui-même (fixé le 30 octobre), elle lui reviendrait.

---

# Troisième reprise (8 décembre, 18 h 33 à 18 h 55) — sommet `97e1f63ab`

**Issue : ARRÊT à l'étape 2 (un banc corrigé reste rouge). Rien n'est parti.** `main` reste à `bf22d44fa`, la 1.268.0 reste en ligne, la demande n° 95 reste ouverte. Vitest, balayage large et verdict : non lancés. Aucun cas de délégation exercé, rien n'est entré à la base. Grégoire a demandé à 18 h 45 de finir l'étape en cours puis d'arrêter : le second passage des quatre bancs et `jeu-fourni-operations` n'ont pas été joués.

## T1. Ouverture

| Mesure | Attendu | Mesuré |
|---|---|---|
| `origin/main` | `bf22d44fa` | `bf22d44fa` |
| `origin/essai/accueil-aujourdhui` | `97e1f63ab` | `97e1f63ab` |
| `main` ancêtre de la branche | oui | oui |
| `version.json` | 1.269.0, build `1208-1821` | 1.269.0, build `1208-1821` |
| Arbre `../labo-codex-1.269.0` | avance rapide, propre | avancé de `e50e4ad5c` à `97e1f63ab`, propre |

Mac redémarré à 18 h 31, sur secteur, 88 % de mémoire libre. Charge à 44 à 18 h 34 (suites du démarrage), à 5,8 à 18 h 37, avant le premier banc. Applications relevées par `ps` : Terminal, OneDrive, Little Snitch ; ni Chrome, ni Teams, ni Drift, ni l'application Claude.

## T2. Les quatre bancs, premier passage sous WebKit

Un à un, sous `caffeinate -i`, gardes de charge (6) et de mémoire (60 %). Mémoire libre : 88 % avant, 83 % après.

| Banc | Résultat | Lecture |
|---|---|---|
| `seuils-une-source` | 6 verts sur 6 (8 s) | l'essai :112 passe |
| `barre-outils-compacte` | 30 verts sur 30 (93 s) | les essais :284 et :479 passent |
| `carte-aide-materiel-2026-11-13` | 8 verts, 1 rouge : I1 à 1180 × 820 | ce rouge est **à la base** (`scripts/playwright-baseline.json`, lignes 7 et 46) et figurait déjà aux échecs connus du verdict de `52bb0497e` ; l'essai corrigé, I2 à 820 × 1180, passe |
| `dissection-ipad-2026-11-12` | 6 verts, **1 rouge hors base : P4 · P5 · P6 à 1180 × 820**, deux essais sur deux (706 s) | l'essai à 820 × 1180 passe ; celui à 1180 × 820 expire à 300 s |

## T3. Le rouge de `dissection-ipad`, P4 · P5 · P6 à 1180 × 820

Mesuré (journal de Playwright, les deux essais identiques) : le clic sur `#materiel-dissection [data-action="materielDissection.collerAutre"]` (« Quitter l'exemple ») n'aboutit jamais. Le bouton est visible, actif et stable ; après défilement, `#parcours-bulle` intercepte le pointeur, 560 tentatives de suite jusqu'au délai de 300 s. La bulle en place est « Ta grille, pas à pas », dont le texte dit : « Regarde chaque étiquette, puis la grille lue en dessous ; touche ensuite « Quitter l'exemple ». »

Lecture (inférence, positions non mesurées) : à 1180 × 820, la bulle recouvre le bouton qu'elle demande de toucher. Le verdict de `52bb0497e` notait ce même essai « délai de 300 s, sans message, à lire après correction du précédent » : la retouche du harnais (`flecheVersMorceau`) a levé le rouge à 820 × 1180 et laisse voir celui-ci. Vert sur `main` (mesuré à la seconde reprise, § S3).

Ce rouge ne relève ni de la règle 18.1 (vert sur `main`) ni de la règle 18.2 (une bulle qui couvre son bouton se voit à l'écran) : règle 18.3, arrêt. Les coordonnées de la bulle et du bouton restent à relever : la trace du second essai est dans `tests/test-results/` de l'arbre à part (non suivie).

## T4. Pour repartir

À corriger dans le nuage : le placement de la bulle « Ta grille, pas à pas » à 1180 × 820 dans l'exemple étiqueté, avec Luciole. Puis reprendre ce mandat à l'étape 2 sur le nouveau sommet (les quatre bancs deux fois, `jeu-fourni-operations` une fois).

Relevés hors dépôt : `~/Library/Caches/labo-codex-verdict/assemblage-1.269.0/troisieme/` (`quatre.tsv`, `journaux/`).

---

## Q. Quatrième reprise (8 déc., 19 h 06, au 9 déc., 6 h 14) : VERT, EN LIGNE

**Issue : la 1.269.0 est en ligne.** `main` avancé en avance rapide de `bf22d44fa` à `5f9029638`, poussé le 9 déc. à 6 h 14 depuis `../labo-codex-1.269.0` (`git push origin HEAD:main`, sans `--no-verify`). Demande n° 95 marquée fusionnée par GitHub (11 h 14 UTC). Netlify : déploiement `6b19381c901670925946c838`, `commit_ref` `5f9029638`, publié à 6 h 14 ; son permalien sert `version.json` 1.269.0, build `1208-1821`, et l'en-tête porte le logo Luciole (`img/luciole-logo-sur-sombre.svg`) ; `index.html`, `styles.css`, `js/main.js`, `js/changelog-data.js`, `version.js`, `version.json` et le logo identiques octet pour octet à l'arbre.

### Q1. Ouverture et étapes 2 à 4

Sommet jugé d'abord `8dce40a16`, `origin/main` `bf22d44fa`, inchangés à chaque ouverture. Étape 2 : neuf passages verts (`dissection-ipad`, `carte-aide-materiel` — I1 passe —, `seuils-une-source`, `barre-outils-compacte`, deux fois chacun ; `jeu-fourni-operations` une fois). Étape 3 : Vitest 13 899 / 13 899 (1 025 fichiers), équivalences cumulative et hybride vertes.

Étape 4, balayage large : **102 / 102 bancs**, sur trois ouvertures (deux arrêts par la garde de mémoire, 19 h 50 et 20 h 28, Mac redémarré chaque fois). Rouges, tous dans la base : `demo-deja-ouverte-troisieme-groupe`, `nous-faisons-recevoir` (voie des fichiers), `palette-evaluation-compacte:308`, `parcours-8-commentaires:623`. Intermittents verts au second essai : `palette-evaluation-compacte:371`, `palette-evaluation-un-defilement-1214`, `palette-retroaction-compacte`, `parcours-1-et-2`, `parcours-5-monter-ton-cours`, `nous-faisons-recevoir:325`, `parcours-fleches`, `presences-lot-d-enregistrement`. Le gel d'un essai (5,0 min, compresseur à ~2,7 M pages sans redescente) a touché `nous-faisons-evaluer` puis `nous-faisons-recevoir:325` : il suit la mémoire accumulée, pas un banc (joué seul après redémarrage, `nous-faisons-evaluer` passe 5 / 5 en 2,2 min).

### Q2. Verdict complet sur `8dce40a16`

Joué de 20 h 59 à 0 h 05, avec un arrêt de la garde de mémoire après 4b (21 h 30, 63 → 52 %) et un redémarrage ; de 5a à 20b, mémoire stable entre 83 et 85 %. 5b et 11a coupés à 8 min par le chien de garde, verts rejoués en direct ; 8b en direct. Jeton **code 1** : 2 133 essais, 2 086 verts, 28 au second essai, 19 rouges dont 18 connus, 67 sautés.

**Seul rouge hors base : `seuils-une-source:117`** (1b), la pastille en orange brûlé à 4,12 puis 4,37:1 (deux essais, deux valeurs). Seul, le banc passe 4 / 4.

### Q3. Délégation, règle 18 point 2 : retouche de banc (`5f9029638`)

Cause mesurée par une sonde (WebKit) : basculer `mode-clair` lance la transition de fond de `.etudiant-suivi-item` (0,2 s). Pendant celle-ci, `getComputedStyle` rend le fond en `oklab(…)`, que `MESURER_CONTRASTE` lit comme des octets ; 480 ms plus tard, `color(srgb …)`, bien lu. Sous la charge du verdict, la mesure tombait dans la fenêtre. Remède : `basculer()` attend la fin des transitions CSS avant de mesurer (précédents au dépôt : `presences-lot-d-enregistrement`, `fiche-composee`). **Aucun fichier servi ne change** ; seuils, couleurs et 4,5:1 inchangés. Preuve courte : 24 / 24 à quatre ouvriers avec le remède. Le commit a changé le sommet : verdict repris de zéro.

### Q4. Verdict complet sur `5f9029638` : VERT

Relancé à 0 h 12 (après un refus de la garde de charge à 14,5 : `mediaanalysisd` et le crochet de push), arrêté par la garde de mémoire après 4a (0 h 42, 80 → 53 % : relancé sans redémarrage, juste après le banc à quatre ouvriers) ; Mac redémarré, repris à 4b à 4 h 09 (89 %), fini à 6 h 13, mémoire stable entre 81 et 86 %. 13a coupé à 8 min, vert rejoué en direct ; 8b en direct. 1b vert : `seuils-une-source` passe.

Jeton **code 0** : 2 133 essais, 2 084 verts, 32 au second essai, **17 rouges, tous connus**, 67 sautés. Verts au second essai hors base (instables, tolérés par le juge) : notamment `texte-troue-reperes-enonces`, `comptes-erreurs-stock-1142` (deux), `presences-lot-d-enregistrement`, `palette-evaluation-compacte` (bulle d'aide générale), `exports-2026-12-01` ; cause non cherchée, rien d'inscrit.

### Q5. Ce qui n'est pas jugé

Le verdict de GitHub (WebKit Linux) : run 48289378252 en cours à la clôture, non attendu. Safari réel et l'iPad. `app.codexnumeris.org` lui-même (derrière Cloudflare Access, non contourné).

Relevés hors dépôt : `~/Library/Caches/labo-codex-verdict/assemblage-1.269.0/quatrieme/` (`verdict.log`, `balayage.tsv`, `jeton-8dce40a16.json`, `etat-8dce40a16.json`, `ETAPE-19h50.md`) ; passages : `~/Library/Caches/labo-codex-verdict/passages-verdict.tsv`.
