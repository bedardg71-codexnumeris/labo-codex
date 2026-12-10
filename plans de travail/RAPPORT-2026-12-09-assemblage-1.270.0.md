# Rapport — verdict WebKit et mise en ligne de la 1.270.0 (9 décembre 2026)

**Issue : ARRÊT au balayage large (règle 17). Rien n'est parti.** `main` reste à `178165efd`, la 1.269.0 reste en ligne, le verdict complet n'a pas été lancé, les demandes n° 89, 97, 98, 99 et 100 restent ouvertes.

**Branche** : `assemblage/1.270.0-2026-12-09`, sommet mesuré `7f3bd5032` (ce rapport s'ajoute par-dessus, sans toucher au code). **Base** : `origin/main` à `178165efd`.

Deux motifs d'arrêt, chacun suffisant :

1. **Un rouge hors de la délégation (règle 18, point 3)** : la bulle 10 du parcours « Je regarde… les cibles » (`js/parcours-cibles.js`, ligne 190) dit « sa note s'affiche : 69 % », et la bulle 11 (ligne 199) dit « La carte « Note du cours » donne 68,8 % : le profil garde la décimale que le tableau arrondit ». Depuis la note au dixième partout (#1076, demande n° 98), le tableau des cibles affiche **68,8 %** : la bulle 10 cite un chiffre que l'écran ne montre plus, et la bulle 11 explique un arrondi qui n'existe plus. C'est un fichier servi et des mots que les utilisateurs lisent (règle 13) : ni une retouche de banc, ni à corriger sans le oui de Grégoire.
2. **La garde de mémoire** : le banc `parcours-4-recevoir-et-rendre-2026-11-09` (voie sans fichier, ligne 345) a figé deux fois 5 min ; mémoire libre 78 % → 42 %, compresseur à 3,6 M pages, sans redescente. La garde refuse tout banc suivant ; je ne l'ai pas forcée. Le balayage s'est arrêté à **77 bancs sur 129**.

## 1. Ouverture

| Mesure | Attendu | Mesuré |
|---|---|---|
| `origin/main` | `178165efd` | `178165efd` |
| `origin/assemblage/1.270.0-2026-12-09` | `7f3bd5032` | `7f3bd5032` |
| `main` ancêtre de la branche | oui | oui |
| `version.json` | 1.270.0, build `1209-0706` | 1.270.0, build `1209-0706` |
| Démarrage | Mac redémarré | 7 h 17, démarré depuis 2 min (charge 147, attendue sous 8 avant Vitest), sur secteur, 85 % de mémoire libre |

Applications : Teams, Chrome et Drift fermés (seuls l'agent de Teams et son pilote audio tournent) ; l'application Claude ouverte (session pilotée à distance). Arbre à part : `../labo-codex-1.270.0`, branche locale `assemblage/1.270.0-2026-12-09`, `tests/node_modules` lié à celui de l'arbre principal (verrou identique à `main`).

## 2. Vitest et bancs d'équivalence

Vitest entier depuis `tests/` : **14 014 / 14 014**, 1 042 fichiers, 60 s. Un essai de plus que le compte du nuage (14 013) : sans doute celui de `0ee1ea16c`, ajouté après le compte (inférence, non vérifiée). Banc d'équivalence de la cumulative : **96 cas** verts ; du calcul hybride : **213 cas** verts.

## 3. Balayage large (règle 17) — 77 / 129

129 bancs : 115 dont le nom contient l'un des 26 mots du mandat, plus les 30 bancs `.spec.js` ajoutés ou modifiés par la branche (le 31ᵉ fichier modifié est `harness/vue-simple-modeles-actuels.reference.json`, qui n'est pas un banc), doublons retirés. Joués un à un sous WebKit, sous `caffeinate -i`, gardes de charge (6) et de mémoire (60 %) avant chacun, de 7 h 24 à 8 h 04. **69 verts, 8 rouges.** 52 bancs non joués (ordre alphabétique, à partir de `parcours-5…`). Outils et journaux : `~/Library/Caches/labo-codex-verdict/assemblage-1.270.0/`.

### Trois bancs rouges déjà dans la base

`demo-deja-ouverte-troisieme-groupe-2026-11-23` (deux essais), `groupe-nomme-son-cours-872b` (B), `lot-a-anonymisation-enregistre` (R5).

### Quatre bancs rouges hors base : des attentes restées à l'entier

Chaque valeur reçue, arrondie à l'entier, rend exactement l'attente : la valeur calculée n'a pas changé, seule la précision affichée (#1076) et la note provisoire (demande n° 99) ont changé. Aucun de ces bancs n'est touché par la branche.

| Banc | Essai | Attendu → reçu |
|---|---|---|
| `je-regarde-cibles-2026-11-23` | A, 1180 × 820 et 820 × 1180 | `69 %` → `68,8 %` (ligne 315) |
| `demo-par-standards-2026-11-22` | B, 1180 × 820 et 820 × 1180 | Girafe Lumineuse `78 %` → `77,5 %` (ligne 32) ; à 820, le premier essai a d'abord expiré à la création du cours (`harness/deux-temps-de-banc.js:156`), le second casse sur la note |
| `par-standards-niveau-retenu` | lignes 64 et 130 | `81 %` → `81,3 %` ; `83 %` → `82,5 %` |
| `par-standards-lots-3-4` | ligne 75 | la case de Yan Inventé porte en plus « Provisoire : 75 % sur 1 cible de 3 » (mots acceptés par Grégoire le 8 déc., 21 h 49) |
| | ligne 126 | export : `P: 56` → `P: 56.3` |
| | ligne 148 | `19 %` → `18,8 %` |

Ces quatre-là relèveraient du point 2 de la règle 18 (retouche de banc seule, précédent au dépôt : la branche a déjà régénéré au dixième les constantes d'équivalence et `sentinelle-834`). Je ne les ai pas retouchés : le premier d'entre eux révèle le défaut du motif 1, qui arrête de toute façon, et une retouche aurait changé le sommet pour rien.

### Un banc figé (non jugé)

`parcours-4-recevoir-et-rendre-2026-11-09`, ligne 345 (voie sans fichier, 1180 px) : `page.selectOption` dépasse 300 s, deux fois. C'est le gel décrit au relais de la 1.269.0 (« le gel suit la mémoire accumulée, pas un banc précis ») : non lu comme un défaut, à rejouer seul après redémarrage.

### Essais intermittents (rouges puis verts à la reprise)

Un essai chacun dans `aide-exporter-archiver-893`, `cours-depuis-un-devis`, `evaluation-lot-2026-11-27`, `exports-2026-12-01`, `parcours-1-et-2-2026-11-08` ; deux dans `je-regarde-cours-2026-11-19` ; trois dans `entree-demo-2026-11-30`. Non mesurés sur `main`.

## 4. Verdict

Non lancé.

## 5. Délégation (règle 18)

Aucun cas pris. Les quatre bancs du § 3 auraient pu l'être (point 2) ; je les laisse au correctif pour qu'ils partent avec lui.

## 6. Recommandation, pour la reprise

1. **Pour Grégoire (mots)** : les bulles 10 et 11 de « Je regarde… les cibles ». Une proposition, à valider ou réécrire : bulle 10 « … sa note s'affiche : 68,8 %. … » ; bulle 11 à revoir entièrement, puisque le tableau et la carte du profil disent maintenant le même chiffre (par exemple « La carte « Note du cours » donne aussi 68,8 % : le tableau et le profil disent la même note. »). La sentinelle qui confronte `ParcoursCibles.textes` à la consigne (`CONSIGNE-2026-11-22-parcours-9-je-regarde.md`) devra suivre.
2. **Dans le nuage** : retoucher les quatre bancs du § 3 au dixième, et chercher les autres textes servis qui citent une note entière ou parlent d'« arrondir » (`grep -rn "arrondi" js/parcours-*.js` et les autres parcours de la démo) ; le balayage n'a pas atteint les 52 bancs restants, dont `parcours-5` à `parcours-9`, `vue-simple-*`, `tableau-*` et `suivi-*`, qui pourraient porter le même écart.
3. **Sur le Mac** : redémarrage, puis reprise de ce mandat depuis l'étape 3 sur le nouveau sommet (balayage complet, 129 bancs, avec un redémarrage prévu vers 80 bancs ; puis le verdict, de préférence juste après un redémarrage).

---

## Reprise (9 déc. 2026, 8 h 42 à 9 h 20) — ARRÊT au balayage, rien n'est parti

**Issue : ARRÊT au balayage large.** `main` reste à `178165efd`, la 1.269.0 reste en ligne, le verdict n'a pas été lancé. Deux motifs, chacun suffisant : deux défauts de la demande n° 100 en vue simple, hors de la délégation (règle 18, point 3), et une mémoire libre à 39 % en fin de balayage (étape 4 : sous 70 %, redémarrage avant le verdict).

### R1. Ouverture

| Mesure | Attendu | Mesuré |
|---|---|---|
| `origin/main` | `178165efd` | `178165efd` |
| `origin/assemblage/1.270.0-2026-12-09` | `d393140ce` | `d393140ce` |
| `main` ancêtre de la branche | oui | oui |
| `version.json` | 1.270.0, build `1209-0830` | 1.270.0, build `1209-0830` |
| Démarrage | Mac redémarré | 8 h 42, démarré depuis 2 min (charge 180, attendue sous 6), sur secteur, 87 % libre ; Chrome, Teams et Drift fermés |

Arbre `../labo-codex-1.270.0` avancé en avance rapide de `4553de5ea` à `d393140ce`, propre. Fichiers servis changés depuis `7f3bd5032` : `index.html` (jetons `?v=`, la phrase de l'Aide sur l'export pour Léa), `js/init-inline.js`, `js/main.js`, `js/parcours-cibles.js` (bulles 10 et 11). Parmi les 69 verts du premier passage, aucun ne lit ces textes (recherche dans `tests/integration`) ; `je-regarde-cibles` est rejoué à l'étape 2.

### R2. Les cinq bancs de contrôle, Vitest, équivalence

| Banc | Issue |
|---|---|
| `je-regarde-cibles-2026-11-23` | vert (un essai intermittent : 1180 × 820 a expiré à l'ouverture, ligne 131, puis passé) |
| `demo-par-standards-2026-11-22` | 4 / 4 |
| `par-standards-niveau-retenu` | 3 / 3 |
| `par-standards-lots-3-4` | 7 / 7 |
| `parcours-4-recevoir-et-rendre-2026-11-09`, seul | 4 / 4 en 1,9 min, mémoire 85 % → 85 % (le gel de 8 h 04 était bien la mémoire accumulée) |

Vitest entier : **14 014 / 14 014**, 1 042 fichiers. Équivalence : **96 cas** (cumulative) et **213 cas** (hybride), verts.

### R3. Balayage : les 52 bancs restants

Joués un à un sous WebKit, `caffeinate -i`, gardes de charge et de mémoire, de 8 h 48 à 9 h 16. **45 verts, 7 rouges.** Avec le premier passage : **129 / 129 bancs joués.** Mémoire libre : 85 % → 60 % au 51ᵉ banc ; le dernier, `vue-simple` (6,8 min), l'a portée à **39 %**.

**Deux rouges de la base** : `parcours-8-commentaires-2026-11-09:623` ; `profil-942-lecon-manquee:122`.

**Deux défauts hors délégation (demande n° 100, « À propos » et pied de page)**, dans `vue-simple.spec.js` (deux essais chacun, rouges aux deux) :

1. **Ligne 1377, à 1180 × 820 et 820 × 1180** : « tout ce qui se touche en vue simple mesure 46 px au moins ». Quinze cibles trop petites, les mêmes sur l'accueil vide, le menu et « Sauvegarder » : « À propos » 85,3 × 44, « Envoie tes commentaires » 166,8 × 20,4, un lien « … (s'ouvre dans un nouvel onglet) » 67,5 × 15,4, « Assistance » 90,1 × 44, « Guides pédagogiques » 180,1 × 44. Changement visible du pied de page (`eeab2da91`, « trois métiers en bas, pied réordonné »).
2. **Ligne 1504** : « novice : aucun écran atteignable ne porte un mot de la liste ». L'accueil en vue simple montre, sous « Ce que fait l'application » (`js/accueil.js:136`), « Préparer tes cours, saisir les présences, évaluer les travaux, gérer les notes » : « présence » est un mot interdit de la vue simple, qui n'a pas de présences.

Les deux touchent des mots ou une mise en page que l'utilisateur voit : ni une retouche de banc, ni une imprécision de mesure. Rien n'est retouché.

**Attentes restées à l'entier (relèveraient du point 2 de la règle 18 ; non retouchées, la version s'arrêtant de toute façon)** : chaque valeur reçue, arrondie à l'entier, redonne l'attente.

| Banc | Lignes (essai) | Attendu → reçu |
|---|---|---|
| `vue-simple` | 226 | 88 → 87,5 |
| | 701, 802, 827, 982, 1096, 1137, 1209, 1476, 1584, 1652 | 78 → 78,3 |
| | 760 | 62 → 62,2 |
| | 939 | 103 → 102,5 |
| | 1870 | 92 % → 91,7 % |
| | 2053 | 81 % → 81,3 % |
| `vue-simple-points` | 91, 355, 401 (assertions 144, 395, 428) | 31 → 31,3 ; 88 → 87,5 ; 63 → 62,5 |
| `profil-921-note-de-session-sommative` | 79 (assertion 101) | 74 → 73,9 |
| `profil-922-completion-sommative` | 144, 161 (assertions 150, 171) | 74 % → 73,9 % ; 74 → 73,9 |
| `tableau-de-notation-1` | 129 (assertion 138) | 83 → 82,5 |

**Intermittents (rouges puis verts)** : `parcours-7-lire-ta-classe` (1), `parcours-fleches` (1), `statut-incomplet-travail-en-cours` (2), `t3-retirer-les-copies-du-demo` (1). Non mesurés sur `main` (mémoire sous la garde).

### R4. Verdict

Non lancé.

### R5. Délégation

Aucun cas pris.

### R6. Recommandation

1. **Pour Grégoire** : la phrase « Ce que fait l'application » de l'« À propos » en vue simple (retirer « saisir les présences » en vue simple, ou masquer ce passage en vue simple ; ce sont ses mots) ; et la taille des cibles du pied de page (46 px en vue simple, règle du banc).
2. **Dans le nuage** : les deux défauts ci-dessus, et les attentes au dixième de `vue-simple`, `vue-simple-points`, `profil-921`, `profil-922` et `tableau-de-notation-1`. Les 51 autres bancs de ce passage étant verts, une reprise n'aurait à rejouer que ces bancs, puis le verdict.
3. **Sur le Mac** : redémarrage, puis reprise depuis l'étape 2 sur le nouveau sommet, avec ces cinq bancs, puis le verdict directement après (mémoire au plus haut).

---

## Seconde reprise (9 déc. 2026, 11 h 04 à 14 h 06) — VERDICT ROUGE, rien n'est parti

**Issue : verdict complet ROUGE sur `28deb3add`.** 30 rouges, dont 17 connus de la base et **13 hors base, dans 8 bancs**. Deux de ces bancs sont hors de la délégation (règle 18, point 3) : rien n'est publié. `main` reste à `178165efd`, la 1.269.0 reste en ligne, les demandes n° 89 et 97 à 100 restent ouvertes.

### S1. Ouverture

`origin/main` = `178165efd`, `origin/assemblage/1.270.0-2026-12-09` = `28deb3add` (attendus), `main` ancêtre. `version.json` : 1.270.0, build `1209-0944`. Mac démarré à 11 h 03 (charge 175 à 11 h 04, attendue sous 4), secteur, 87 % libre, Chrome, Teams et Drift fermés. Arbre avancé de `68b52daf7` à `28deb3add`, propre.

### S2. Bancs touchés, Vitest, équivalence

Un à un sous WebKit, tous verts : `vue-simple-points` 14/14, `vue-simple-modeles-actuels-epingles` 2/2, `profil-921` 3/3, `profil-922` 4/4, `tableau-de-notation-1` 22/22, `accueil-epure` 11/11, `accueil-porte-entree-640` 5/5, `en-tete-epure` 8/8, `pied-de-page-et-assistance` 4/4, puis `vue-simple` **61/61** en 2,9 min (joué en dernier ; mémoire 85 % → 85 %). Vitest **14 014 / 14 014** ; équivalence **96** et **213 cas**. Mémoire à 85 % : verdict enchaîné (étape 3).

### S3. Verdict complet sous WebKit

De 11 h 21 à 14 h 06, 40 demi-morceaux, `caffeinate -i`, une suite à la fois, gardes jamais forcées ; mémoire libre entre 82 et 85 % du début à la fin. 8b joué par la commande directe ; 9b et 15a coupés par le chien de garde à 8 min (sans rapport), rejoués par la commande directe (609 s et 307 s). Jeton `28deb3ad`, code 1 : **2 134 essais, 2 072 verts, 32 au second essai, 30 rouges (17 connus), 67 sautés.** Jugement complet : `~/Library/Caches/labo-codex-verdict/assemblage-1.270.0/jugement.txt`.

### S4. Les 13 rouges hors base (8 bancs)

**Hors délégation (point 3), motif de l'arrêt :**

| Banc | Essais | Ce que WebKit mesure |
|---|---|---|
| `je-regarde-evaluer-2026-11-18` | B, 1180 × 820 et 820 × 1180 (deux essais chacun) | « pulsation posée sur `#dissection-palette .dissection-etiquette[data-type="description"]` » : **absent** (`harness/deux-temps-de-banc.js:101`). Le parcours « Évaluer » ne fait plus pulser l'étiquette « Description » dans « Apporter mon matériel ». Inférence : lié à l'étiquette « Conversion » ajoutée par #1277 (`cb6788ae5`, `js/materiel-dissection-lecture.js`), non vérifié. |
| `seuils-une-source` | ligne 30 | Dans la démo, une pastille **P** est maintenant au palier le plus bas (classe `critique`) ; le banc dit qu'aucune fiche de ce pack n'a P sous le premier repère. `A 84 % R`, `C 80 % R`, `P 68 % J` sont toujours là. Cause non mesurée (piste : une valeur au bord du repère que l'arrondi au dixième fait passer de l'autre côté). Ce que l'écran signale aux enseignants change : à mesurer avant de retoucher. |

**Attentes restées à l'ancien état (relèveraient du point 2 ; non retouchées, la version s'arrêtant de toute façon) :**

| Banc | Ligne | Attendu → reçu | Cause |
|---|---|---|---|
| `golden-master-procedural-L2-0` | 62 | `P: 82` → `81.5` | note au dixième (#1076) |
| `pratiques-898-echelle-a-l-adoption` | 30 | `62` → `61.7` | note au dixième |
| `niveau-sans-seuils` (vue étendue, 5 essais) | 88, 105, 113, 129, 146 | `88` → `87,5` | note au dixième |
| `materiel-dissection-1` | 91 | 17 étiquettes → 18 | « Conversion » ajoutée (#1277, décision de Grégoire du 8 déc., 12 h) |
| `materiel-dissection-sous-total-2026-11-13` | 80 | 17 → 18 | idem |
| `chaines-etapes-1149-lot-3b` | 346 | étape « Méthode » : `info: 'Cumulative'` → « Tous les résultats comptent, chacun à son poids » | la chaîne lit le menu « Calcul de la note » (`f70c0a646`, mots acceptés le 8 déc., 21 h 35) |

**Intermittents (rouges puis verts au second essai, hors base)** : entre autres `aide-exporter-archiver-893`, `texte-troue-reperes-enonces`, `palette-retroaction-compacte`, `temoin-enregistrement-lot-b` (360 et 768 px), `je-regarde-donnees-2026-11-22` (1180 × 820), `nous-faisons-recevoir` (voie sans fichier) ; 32 essais au second essai en tout. Non mesurés sur `main`.

### S5. Délégation

Aucun cas pris : les deux rouges du point 3 arrêtent la version, et retoucher les six autres bancs aurait changé le sommet sans la débloquer.

### S6. Recommandation

1. **Dans le nuage** : (a) le parcours « Évaluer » et l'étiquette « Description » de la dissection depuis « Conversion » ; (b) mesurer la fiche de la démo dont P passe au palier le plus bas, et décider si c'est l'arrondi au dixième qui la fait basculer (si oui, la question du repère, « < 65 » sur une valeur au dixième, peut remonter à Grégoire) ; (c) retoucher les six bancs du tableau du dessous.
2. **Sur le Mac** : redémarrage, puis, sur le nouveau sommet, les huit bancs du § S4 un à un, puis le verdict complet directement (il a tenu à 82-85 % de bout en bout aujourd'hui).

---

## Troisième reprise (9 déc. 2026, 14 h 44 à 15 h 48) — VERDICT SUSPENDU par la garde de mémoire, rien n'est parti

**Issue : verdict suspendu après 6a, aucun rouge hors base jusque-là.** La garde de mémoire a arrêté la suite après le demi-morceau 6a (mémoire libre 62 % → **45 %**) ; je ne l'ai pas forcée. `main` reste à `178165efd`, la 1.269.0 reste en ligne.

**Dernier demi-morceau joué : 6a** (rapport reçu). **Reprise : au demi-morceau 6b**, après redémarrage, sur le **même sommet jugé `5cbfe1f74`** : l'état du verdict (11 passages) est gardé dans `~/Library/Caches/labo-codex-verdict/pw-morceaux/`. Ce rapport est poussé par un commit fait à côté (plomberie git) : l'arbre `../labo-codex-1.270.0` reste sur `5cbfe1f74`, le fichier du rapport y est seulement modifié, pour que la reprise ne remette pas l'état à zéro. Pour la mise en ligne, `main` avancera sur ce commit de rapport (il n'ajoute que ce fichier de `plans de travail/`, que le verdict ne sert pas), ou sur `5cbfe1f74` si on préfère le sommet jugé au chiffre près.

### T1. Ouverture

`origin/main` = `178165efd`, `origin/assemblage/1.270.0-2026-12-09` = `5cbfe1f74` (attendus), `main` ancêtre. `version.json` : 1.270.0, build `1209-1421`. Mac démarré à 14 h 43, secteur, 86 % libre. **Écart** : Google Chrome tournait, rouvert à l'ouverture de session (14 h 44) ; je ne l'ai pas fermé (environ 400 Mo, pas la cause principale de la baisse, voir T3). Arbre avancé de `fb66d6660` à `5cbfe1f74`, propre.

### T2. Bancs, Vitest, équivalence

18 bancs un à un sous WebKit, **tous verts** : les huit retouchés (`je-regarde-evaluer` 3/3, `seuils-une-source` 6/6, `golden-master-procedural-L2-0` 1/1, `pratiques-898` 1/1, `niveau-sans-seuils` 5/5, `materiel-dissection-1` 3/3, `materiel-dissection-sous-total` 3/3, `chaines-etapes-1149-lot-3b` 9/9) et les dix bancs `dissection` / `materiel-dissection-*`. Aucun banc ne porte `parcours-evaluer` dans son nom. Mémoire 87 % → 84 %. Vitest **14 014 / 14 014** ; équivalence **96** et **213 cas**.

### T3. Verdict (1a à 6a)

| Demi-morceau | Durée | Mémoire libre | Compresseur |
|---|---|---|---|
| 1a | 473 s | 86 → 82 % | 701 → 1 302 Mo |
| 1b | 158 s | — | — |
| 2a | 335 s | 80 → 65 % | 1 557 → 4 000 Mo |
| 2b à 5b | 127 à 323 s chacun | 65 → 62 % | ~4 000 → 4 544 Mo |
| 6a | 363 s | **62 → 45 %** | 4 544 → 6 616 Mo |

Ce matin (même sommet de code à deux retouches près), 1a à 6a ont tenu à 84-85 %. La baisse se fait en deux marches, 2a et 6a, comme les gels de la mémoire accumulée déjà décrits au relais (cause non trouvée ; Chrome ouvert en plus).

Rouges de 1a à 6a : **tous connus de la base** (`palette-evaluation-compacte:308`, `je-regarde-commentaires` B ×2, `groupe-nomme-son-cours-872b`, `je-regarde-lire-ta-classe` B ×2). Verts au second essai, hors base : `palette-evaluation-compacte` (bulle d'aide générale), `exports-2026-12-01` (A), `palette-evaluation-un-defilement-1214`, `temoin-enregistrement-lot-b` (360 et 768 px, sombre et clair ; déjà vu au passage de 14 h 06).

### T4. Délégation

Aucun cas.

### T5. Pour la reprise

Redémarrer le Mac, **quitter Chrome** avant de lancer, puis reprendre le verdict au demi-morceau **6b**, sommet `5cbfe1f74` inchangé (`LABO_RACINE=../labo-codex-1.270.0`, `suite-r2.sh` de `~/Library/Caches/labo-codex-verdict/assemblage-1.270.0/`). Ne PAS lancer `pas.sh 1 a` (il remettrait l'état à zéro).

### T6. Reprise du verdict (16 h 48 à 18 h 38) : jeton ROUGE, deux rouges hors base

Mac redémarré à 16 h 47, Chrome fermé, 87 % libre. État gardé (11 passages) : repris à 6b sur `5cbfe1f74`, mémoire stable entre 82 et 86 % jusqu'au bout. 9b coupé par le chien de garde, rejoué par la commande directe. Jeton `5cbfe1f7`, **code 1** : 2 134 essais, 2 081 verts, 33 au second essai, **20 rouges, dont 18 connus**, 67 sautés. Les 13 rouges hors base du passage de 14 h 06 ne reviennent pas. Deux rouges hors base, neufs :

| Essai | Demi-morceau | Erreurs (essai, reprise) |
|---|---|---|
| `texte-troue-badges-dans-la-phrase` › « texte troué 3 » (ligne 60) | 7a | le badge `{projection}` relu en texte brut ; puis `#listeCriteres .palier-jetons-inconnus` absent |
| `evaluation-lot-2026-11-27` › « Optimisation » (ligne 74) | 12b | la bulle à « 3 sur 8 » au lieu de « 4 sur 8 » ; puis un prédicat expiré (« Expected 1, Received 0 ») |

### T7. Délégation, règle 18, point 1 : les deux essais entrent aux intermittentes

Contre-mesure sur `main` (`178165efd`, arbre `../labo-codex-1.269.0`), WebKit, sans reprise sauf mention :

| Essai | Assemblage | `main` |
|---|---|---|
| « texte troué 3 », seul (×4) | 4 verts sur 4 | 4 verts sur 4 |
| « texte troué 3 », dans les douze bancs du 7a (avec reprise) | rouge au premier essai 1 fois sur 1 | rouge au premier essai **2 fois sur 3**, mêmes deux erreurs |
| « Optimisation », seul | 4 verts sur 4 | **1 rouge sur 10**, même prédicat expiré |
| « Optimisation », dans les onze bancs du 12b | vert (1 passage) | vert (1 passage) |

Rouges sur `main` à un taux comparable ; les lots de la 1.270.0 ne touchent ni ces essais ni leur code (le seul changement du fichier `evaluation-lot-2026-11-27.spec.js` est la constante `ATTENTE` d'un autre essai, « Labo Codex » → « Luciole ») ; aucun sens fixé par Grégoire en jeu. Les deux entrent aux intermittentes de `scripts/playwright-baseline.json` (`_note20261209`), avec une fiche chacun au BACKLOG : **#1351** (texte troué 3) et **#1352** (Optimisation). Ce commit change le sommet : verdict repris de zéro (précédent : § Q3 du rapport de la 1.269.0).

Verdict sur le nouveau sommet : voir T8.

### T8. Verdict sur `87243186b` : VERT, et la 1.270.0 en ligne

Lancé de zéro à 19 h 07 (83 % libre). 1a à 3b joués ; 2a a coûté 16 points de mémoire (81 → 65 %), 59 % après 3b. Arrêté avant 4a sur une limite d'usage, état gardé. Mac redémarré à 21 h 03, Chrome fermé, 87 % libre ; repris à 4a à 21 h 07 par `suite-r2.sh`, fini à 23 h 23, mémoire stable entre 83 et 86 %. 9b coupé à 8 min par le chien de garde, rejoué par la commande directe (912 s). Rouges de 1a à 3b et de 9b triés contre la base : tous connus ; verts au second essai hors base (tolérés) : `exports-2026-12-01` (A), `palette-evaluation-un-defilement-1214`, `lot-i-bis-la-case-ouvre-un-codex` (4), `nous-faisons-recevoir` (voie sans fichier).

Jeton `87243186`, **code 0** : 2 134 essais, 2 087 verts, 29 au second essai, **18 rouges, tous connus**, 67 sautés. Les deux essais entrés à T7 ne sont pas rouges.

**Issue : la 1.270.0 est en ligne.** `main` avancé en avance rapide de `178165efd` à `87243186b` (le sommet jugé, bout de la branche inchangé), poussé à 23 h 31 depuis `../labo-codex-1.270.0`, sans `--no-verify`. Netlify : déploiement `6b1a2b06c87bdab9a38371c2`, `commit_ref` `87243186b`, publié à 23 h 31 ; son permalien sert `version.json` 1.270.0, build `1209-1421`, `<title>Luciole</title>` et l'icône au point lumineux (`img/luciole-icone-32.png`, `-16.png`) ; `index.html`, `version.json`, `version.js`, `styles.css`, `js/main.js`, `js/changelog-data.js`, `js/parcours-evaluer.js`, `js/materiel-dissection.js` et les deux icônes identiques octet pour octet à l'arbre.

Demandes : n° 99 et 100 marquées fusionnées par GitHub (4 h 30 UTC). N° 97 et 98 étaient déjà fermées sans fusion (22 h 53 et 23 h 13 UTC) ; leurs sommets sont ancêtres de `main`. **N° 89 reste ouverte** : sa branche a reçu après l'assemblage trois commits (`678141f1c` fusion de la 1.269.0, `c79657bbf` et `7dd07c750`, rapport) qui ne sont pas dans `main` ; je n'y ai pas touché.

`RELAIS.md` : entrée du 9 déc., 23 h 35, sur `main`. Verdict de GitHub (WebKit Linux) : run 48472544145 en cours, non attendu.
