# Rapport — L'IPB lu critère par critère (règle C), visé 1.279

16 décembre 2026 · branche `lot/ipb-par-critere`, partie de `lot/traces-lot-c-1.278` (7936a3d, sommet figé de la PR n° 158).
PR en brouillon vers `main`. Ni fusion, ni release, ni mise en ligne.

## 1. La décision

Grégoire, 16 déc. 2026 : « Fais-le » (l'IPB lit le niveau d'un critère plutôt qu'une moyenne pondérée), puis sur la
carte de décision : **règle C, « même critère non maîtrisé »**. Puis : l'IPB part dans la 1.279, par une PR séparée ;
la 1.278 est publiée sans lui.

## 2. La règle, telle que codée

- Pour chaque critère de fondation de la grille de dépistage (`criteresSuiviFondations`), l'IPB compte les artefacts
  consécutifs les plus récents où CE critère reste sous le seuil de maîtrise de l'échelle, dans la fenêtre d'analyse.
- L'IPB de l'élève est la série la plus longue. À égalité : la pondération la plus forte, puis l'ordre de la grille.
- Une copie muette sur le critère (critère absent, sans niveau, échelle sans seuil de maîtrise lisible) ne compte pas
  et ne rompt pas la série.
- Direction : mouvement du niveau du critère retenu entre ses deux dernières lectures (↗, ↘, →) ; « → » quand l'IPB est 0.
- Le tableau IPB × direction → diagnostic (« Difficulté récente », « Plateau », etc.) est INCHANGÉ.

Cœur pur : `serieDuCritereIPB(lectures)` (exporté), dans `js/profil-etudiant-calculs.js`. Retirés : le score pondéré
par artefact, son historique, la direction à l'écart de points, la liste des critères « en défi » de l'IPB.

## 3. Ce que j'ai décidé seul (suppositions nommées)

1. **Le niveau inscrit d'abord, les points en repli.** L'ancien IPB lisait « les points d'abord » (#739). Pour un
   critère, le niveau inscrit est ce que l'enseignant a jugé, et c'est ce que lit « Forces et défis » depuis la 1.278.
2. **Le réglage « Progression des artefacts » est retiré** (Labo › Observation). Son seul lecteur était la direction
   de l'ancien IPB ; le garder aurait laissé à l'écran un champ sans effet. Le bouton devient « Remettre les valeurs
   par défaut (3 · 5) ». Source et stock : la source est tarie ; un choix déjà enregistré reste dans les données, non lu,
   rien n'est écrit chez personne.
3. **L'IPB lit toujours les artefacts seulement**, pas l'évaluation terminale (comme avant).

## 4. Mesure sur la démo (10 élèves avec suivi, seuil de maîtrise 75 %)

| Élève | Avant (moyenne) | Après (règle C) | Critère de la série | Cible affichée après |
|---|---|---|---|---|
| Castor Jovial | 3 → Difficulté persistante | 2 ↘ Difficulté constante | Nuance | Difficulté constante — Nuance |
| Mésange Joyeuse | 2 → Plateau | 2 ↘ Difficulté constante | Nuance | Difficulté constante — Nuance |
| Suricate Loyal | 3 Difficulté persistante | 3 → Difficulté persistante | Nuance (Structure aussi à 3) | Difficulté persistante — Nuance |
| Gazelle Intrépide | 1 Difficulté récente | 1 ↘ Difficulté récente | Rigueur | Difficulté récente — Rigueur |
| Panda Serein | 0 Maîtrise acquise | 1 ↘ Difficulté récente | Structure | Difficulté récente — Structure |
| cinq autres | 0 Maîtrise acquise | 0 Maîtrise acquise | | Maîtrise acquise |

Phrase du bilan du groupe : de « 6 maîtrisent, 1 en plateau, 3 en difficulté (1 récente, 2 persistantes) » à
« 5 maîtrisent, 5 en difficulté (2 récentes, 2 constantes, 1 persistante) ».

## 5. Trouvailles, avec leur issue

| # | Constat | Issue |
|---|---|---|
| a | Les mots du diagnostic (« Difficulté constante », « persistante ») ont été calibrés pour une moyenne ; ils s'appliquent maintenant à UN critère resté sous la maîtrise plusieurs copies de suite. | **TRANCHÉ** (Grégoire, 16 déc., 14 h 41, « oui ») : les mots restent tels quels |
| b | La cible d'intervention nomme encore le premier défi de « Forces et défis » (`diagnostic.principalDefi`), pas le critère de la série de l'IPB. Les deux divergent pour Castor et Gazelle ; Panda a une difficulté sans critère nommé. | **TRANCHÉ** (Grégoire, 16 déc., « Oui ») : avec une série, la cible nomme le critère de l'IPB, avec l'étiquette SOLO que « Forces et défis » lui donne ; sans série (IPB 0), le premier défi comme avant. Codé (second commit). Avant : Castor et Gazelle affichaient « Français écrit », Panda aucun critère. |
| c | Un critère présent seulement sur une copie ancienne de la fenêtre peut porter une série qui date. | Commenté dans le code ; conséquence de « une copie muette ne rompt pas » |
| d | `obtenirSeuil('defiSpecifique')` n'est plus lu que par `identifierDefiSpecifique` et `pratique-pan-standards.js`. | Inscrire et continuer (hors lot) |
| e | Le glossaire disait encore « Défi ≤ 70 % » (faux depuis la voie 2 de la 1.278). | Corrigé ici (texte proposé, §6) |

## 6. Textes proposés (à valider par Grégoire ; appliqués dans la branche pour que l'Aide ne mente pas)

- **I-A1**, Aide › « Suivi de l'apprentissage » : « Il suit chacun de ces critères d'un artefact à l'autre, dans la
  « Fenêtre d'analyse » (3 dernières productions par défaut). L'indice de persistance (IPB) compte les artefacts
  consécutifs les plus récents où un même critère reste sous le seuil de maîtrise de ton échelle. Si plusieurs critères
  sont dans ce cas, il retient la série la plus longue. Un artefact qui n'évalue pas le critère ne compte pas et
  n'interrompt pas la série. La direction compare les deux derniers niveaux de ce critère : ↗ s'il monte, ↘ s'il
  descend, → s'il ne bouge pas. »
- **I-A2**, Aide › grille de dépistage, dernière phrase : « L'indice de persistance (IPB) lit les critères de cette
  grille, un par un : il compare le niveau de chacun au seuil de maîtrise de ton échelle. »
- **I-A3**, glossaire « Seuils de dépistage » : « Valeurs par défaut : Fenêtre d'analyse 3 productions, Sensibilité des
  flèches par critère 5 points (%). »
- **I-T1**, bouton : « Remettre les valeurs par défaut (3 · 5) ».

## 7. Preuves

- Vitest : 14 590 / 14 591. Le seul rouge est `sentinelle-825` (pack de démo touché sans release), hérité du lot C et
  levé par la release de la 1.278 ; à ne pas « réparer » ici.
- Banc neuf `tests/unit/sentinelle-ipb-par-critere-2026-12-16.test.js` (13 essais) ; quatre essais de casse joués, chacun
  rougit les cas annoncés en tête du fichier, source restaurée après chacun.
- Bancs réécrits (notes « ↻ 1.279 ») : 730, 1117, lot-B-739-740, lot-A-737, audit-onglet-suivi, 555-d, 1228,
  contenir-complexite (420), 823, aides-seuil-de-defi, aide lots 2c-bis, 2d, 3, audit-aide-lot-A, seuils-une-source.
- Chrome du conteneur (pas WebKit) : tableau-bord-906 (phrases refaites, scénario C sur DEMO015), seuils-une-source,
  profil-745, profil-871, profil-etudiant-chargement, parcours-1-et-2, reponse-du-groupe : verts.
- **Non vérifié** : WebKit, Safari, iPad ; l'écran Labo › Observation avec un champ de moins n'a pas été regardé à l'œil.

## 8. À l'assemblage de la 1.279

- La branche contient le lot C tant que la 1.278 n'est pas fusionnée : la rebaser sur `main` après la 1.278.
- Jetons `?v=` des scripts touchés (`profil-etudiant-calculs.js`, `tableau-bord-apercu.js`, `rapprochement-criteres-mesure.js`,
  `interpretation-config.js`, `preferences-v2.js`, `accompagnement-contenu-hover.js`, `accompagnement-contenu-terme.js`) :
  posés par la release.
- Ligne des Nouvelles à écrire une fois a et b tranchés.
