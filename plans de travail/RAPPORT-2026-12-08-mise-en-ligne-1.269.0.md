# Rapport — verdict WebKit et mise en ligne de la 1.269.0 (8 décembre 2026)

**Issue : ARRÊT au balayage large (règle 17). Rien n'est parti.** `main` reste à `bf22d44fa`, la 1.268.0 reste en ligne, le verdict complet n'a pas été lancé, la demande n° 95 reste ouverte.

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
