# Rapport — assemblage de la 1.267.0 (6 déc. 2026)

**Branche** `assemblage/1.267.0-2026-12-06`, partie de `origin/main` (`e874691c2`), arbre `../labo-codex-assemblage-1.267.0`. **Sommet jugé : `6f01e3cff`** (release 1.267.0, build `1206-0338`).

**État à 9 h 40 : EN LIGNE.** Verdict WebKit complet du Mac vert sur `6f01e3cff` (2 131 essais, 19 rouges tous connus, aucun neuf), en deux temps séparés par un redémarrage. `main` poussé en avance rapide à 9 h 29 ; Netlify `6b1571323a2a8aaf2a99dd7e` sert la 1.267.0. Aucun cas de délégation. **Reste** : l'ajout `df47e1a66` du lot des fiches, laissé à la version suivante par décision de Grégoire (§ 10), et les points du § 9.

---

## 1. Attente (étape 0), 3 h 16 à 3 h 36

À 3 h 16, aucune des deux sections « Finition du 6 déc. » n'était sur sa branche. Un `git fetch` toutes les 10 minutes sous `caffeinate -i` : absentes à 3 h 26, présentes à 3 h 36.

| Branche | Sommet de finition |
|---|---|
| `lot/assistant-pratique-2026-12-04` | `ffada8a42` |
| `lot/fiches-notation-2026-12-04` | `3443ef67d` |

Les deux sections lues en entier. **Aucune condition d'arrêt** : aucune note ne bouge, aucun texte reçu par l'étudiant·e ne change, aucune donnée n'est réécrite sans geste, aucun conflit de contenu ne reste ouvert. Les deux cas précis : l'en-tête de la colonne C de la Liste **est corrigé** (la ligne 6 des Nouvelles reste) ; le banc `pratiques-898-echelle-a-l-adoption` **est réparé** et sorti de la base (vert sous WebKit au balayage, § 5).

## 2. Ouverture (étape 1), 3 h 36

- `origin/main` : `e874691c2`, comme attendu ; `version.json` 1.266.1, build `1205-2040`.
- Mac démarré à 3 h 14 min 45 s ; sur secteur (batterie à 80 %, non en charge) ; mémoire libre 90 %.
- Applications ouvertes : Terminal, OneDrive, Little Snitch. Teams, Chrome, Drift et l'application Claude : fermés (seul l'agent de fond de Teams tourne).
- Branche neuve et arbre à part créés ; `tests/node_modules` lié à celui de l'arbre principal, comme aux assemblages précédents.

## 3. Réunion (étape 2)

1. `origin/lot/assistant-pratique-2026-12-04` : fusion sans conflit (`338608712`).
2. `origin/lot/fiches-notation-2026-12-04` : fusion `1768d76a2`, **deux conflits**.
   - **`index.html`, jetons `?v=` seulement** (quatre blocs, neuf lignes). Pour chaque fichier, le contenu réuni a été comparé aux trois côtés : là où il est celui des fiches, le jeton des fiches (`20261205fn6`) ; pour `styles.css` et `js/pratiques/pratique-registre.js`, changés des deux côtés, un jeton neuf. Les commentaires gardés sont ceux des fiches, qui contiennent ceux de l'assistant.
   - **`tests/unit/sentinelle-familles-par-reglages-2026-11-28.test.js`**, une ligne : conflit que le mandat n'annonçait pas. Mécanique, hors du calcul, aucun fichier servi : les deux intentions composées (`telQuAujourdhui(s.repere, duSoir(s, t))` : « tes étudiant·es » de l'assistant, et la phrase du formatif des fiches). Vitest vert ensuite.
- **Zones protégées** (`js/config.js`, `js/navigation.js`, `noms_stables.json`) : diff vide contre `origin/main`.

## 4. Démo, release et Nouvelles (étapes 3 et 4)

- **`js/pack-demo-10.js`** : la seule ligne du nom, « PAN – Spécifications (démo) » → « Par spécifications (démo) ». Rien d'autre dans ce fichier.
  - Deux bancs épinglaient l'ancien nom et suivent (mon propre lot, aucun fichier servi) : `bibliotheque-deux-colonnes-1156.spec.js` (3 places), `retouches-1262-2026-12-01.spec.js` (2 places) ; un commentaire de `sentinelle-ensembles-et-familles-2026-12-03.test.js`. La copie de secours 1.172.0 des fixtures garde l'ancien nom : c'est une archive.
  - **Source ou stock** : la source est tarie. Non mesuré : ce que garde une démo déjà ouverte chez quelqu'un (le banc qui le dirait, `demo-deja-ouverte-troisieme-groupe`, est un rouge connu de la base).
- **`node scripts/release.mjs minor`** : 1.267.0, build `1206-0338`. Le script a renouvelé en `20261206a` les jetons des fichiers changés depuis la 1.266.1 (`styles.css` et `pratique-registre.js` en `20261206b`). La garde anti-cache a refusé le commit une fois : `js/etudiants.js?v=20261206a` avait déjà servi un autre contenu (`c43d5e22`, branche des fiches) ; j'ai posé le jeton qu'elle propose, `20261206b`. Sentinelles anti-cache et #825 : vertes.
- **Nouvelles, entrée `1.267`**, couleur `vert` : le titre et les huit lignes du mandat, mot pour mot ; seule la typographie du fichier est appliquée (apostrophes courbes, espaces insécables).
- **Vitest entier, depuis `tests/`** : 1 022 fichiers, 13 843 essais, verts. **Équivalence au chiffre près** : cumulative, 109 essais verts (96 cas) ; hybride, 221 essais verts (213 cas).
- Commit de release : `6f01e3cff`.

## 5. Balayage large (règle 17), 3 h 40 à 4 h 09

**102 bancs**, joués un à un sous WebKit, sous `caffeinate -i`, garde de charge et de mémoire avant chacun : ceux dont le nom porte l'un des dix-sept mots du mandat, plus les bancs ajoutés ou modifiés par les trois lots (17) et les deux retouchés au § 4. 602 essais : 571 verts, 6 verts au second essai, 21 sautés, 4 rouges.

**99 bancs verts ; 3 bancs avec des rouges, tous inscrits à la base :**

| Banc | Rouges | À la base |
|---|---|---|
| `demo-deja-ouverte-troisieme-groupe-2026-11-23` | 2 | échecs connus (famille E) |
| `lot-a-anonymisation-enregistre` | 1 (« R5 présences par sous-groupe ») | échec connu (famille D) |
| `pratique-restee-en-denotation-2026-12-04` | 1 | intermittent (#1350) ; rejoué seul sans reprise : 1 rouge, 3 verts |

Ce que les finitions demandaient de constater sur le Mac :
- `pratiques-898-echelle-a-l-adoption` : **vert sous WebKit**. Son retrait de la base tient.
- `bibliotheque-deux-colonnes-1156` : 18 verts, 1 sauté ; l'intermittence vue sous Chromium n'a pas paru.
- `pratique-std-voyage` : 10 verts ; l'effet de charge supposé par la finition est cohérent avec ce vert.
- `assistant-pratique-2026-12-04` : 9 sur 9.

Mémoire libre : 87 % au début, 80 % à la fin.

## 6. Verdict complet sous WebKit, premier temps : suspendu à 10 sur 40

Sur `6f01e3cff`, par `pas.sh`, un demi-morceau par appel, `LABO_RACINE` sur l'arbre d'assemblage.

| Demi-morceau | Fin | Durée | Mémoire libre | Compresseur | Résultat |
|---|---|---|---|---|---|
| 1a | 4 h 14 | 274 s | 80 → 76 % | 1 626 → 2 184 Mo | vert |
| 1b | 4 h 16 | 123 s | 76 → 76 % | → 2 240 Mo | vert |
| 2a | 4 h 19 | 132 s | 75 → 74 % | → 2 247 Mo | vert |
| 2b | 4 h 21 | 125 s | 74 → 74 % | → 2 246 Mo | vert |
| 3a | 4 h 23 | 151 s | 74 → 74 % | → 2 281 Mo | vert |
| 3b | 4 h 30 | 370 s | 74 → 68 % | → 2 692 Mo | 1 rouge connu, 1 connu vert au second essai |
| 4a | 4 h 37 | 401 s | 64 → 59 % | → 4 364 Mo | 2 rouges connus ; arrêt de la garde |
| 4b | 4 h 44 | 177 s | 60 → 60 % | → 4 302 Mo | vert |
| 5a | 4 h 47 | 185 s | 60 → 60 % | → 4 354 Mo | 2 rouges connus |
| 5b | 4 h 52 | 319 s | 60 → 53 % | → 5 499 Mo | 2 rouges connus ; arrêt de la garde |

- **Rouges : 7, tous aux échecs connus de la base** (`perspective-coins` A2 ; `je-regarde-lire-ta-classe` B, deux tailles ; `je-regarde-recevoir` B, deux tailles ; `nous-faisons-recevoir`, voie des fichiers, deux tailles).
- **Verts au second essai, hors base : 2** (`texte-troue-reperes-enonces`, « Aucune annotation » en création ; `lot-i-bis-anciens-fichiers-s-ouvrent`, le `.json` sans les copies). Aucun des deux ne touche un fichier des lots. Un vert à la reprise ne bloque pas le verdict ; je le dis parce qu'ils ne sont pas aux intermittentes.
- **La mémoire.** Après 4a (59 %), huit relevés en 4 minutes sans rien lancer : 60 %, stable. La garde laissait partir à 60 % : 4b et 5a joués, puis 5b a rendu 53 %. Six relevés de plus en 3 minutes : 53 %, stable. Aucun processus ne tient cette mémoire (`top` : `kernel_task` à 98 Go affichés, aucun reste de Playwright ni de WebKit). Ce sont les demi-morceaux des parcours « Je regarde » et « Nous faisons » qui coûtent (3b, 4a, 5b : 5 à 7 points chacun), ce que la mesure du 4 déc. disait déjà. Fait : le 5 déc., le même verdict tenait de 77 à 84 % et le compresseur finissait à 727 Mo. Cause : non trouvée.
- **Je n'ai pas abaissé le seuil ni contourné `pas.sh`.**

## 7. Reprise après redémarrage

L'état du verdict et les dix rapports vivent dans `~/Library/Caches/labo-codex-verdict/pw-morceaux/` et survivent au redémarrage ; ils se reprennent tant que le sommet reste `6f01e3cff` et que l'arbre n'a aucun fichier observable modifié. Les relevés du balayage et mes trois scripts sont dans `~/Library/Caches/labo-codex-verdict/assemblage-1.267.0/` (`v.sh` joue ce qui reste et s'arrête avant 8b ; `rouges.mjs <nom>` compare les rouges d'un demi-morceau à la base).

1. Redémarrer le Mac ; secteur ; Teams, Chrome, Drift et l'application Claude fermés.
2. `git -C ../labo-codex-assemblage-1.267.0 rev-parse --short=9 HEAD` rend `6f01e3cff` ; `origin/main` est toujours `e874691c2` (sinon l'avance rapide ne tient plus).
3. Reprendre à **6a** ; 8b par la commande directe ; puis `juger 20`.
4. Vert : étape 7 du mandat (push en avance rapide, Netlify, `RELAIS.md` avec la ligne « complexité », ce rapport commité).

⚠ Les demi-morceaux lourds qui restent (dont 18a) coûteront aussi : si la mémoire retombe sous 60 % après un redémarrage, il en faudra un second en cours de verdict. Le même sommet se reprend.

## 8. Cas de délégation (règle 18)

**Aucun à ce stade.** Aucun rouge hors base, aucune entrée ajoutée à la base, aucun banc retouché pour un rouge. Les deux bancs modifiés au § 4 suivent le nom de la démo que le mandat change : ce n'est pas un cas de délégation.

## 9. Points laissés par les finitions, et trouvailles

| Point | Source | Issue |
|---|---|---|
| Le menu « Type de pratique » dit « Cumulative » sous un badge « HYB » | assistant, point 3 | décision de Grégoire attendue sur les mots ; rien touché ; non bloquant |
| Les deux phrases du formatif au glossaire, « CUM — Cumulative », marquées `MOT PROPOSÉ`, pas encore relues par Grégoire | fiches, point 3 | elles partent avec la 1.267.0 si le verdict est vert ; texte lu par l'enseignant·e, pas par l'étudiant·e ; à accepter ou corriger (geste 2 de la finition) |
| La moyenne C compte pour 0 l'étudiant·e dont la cellule montre un tiret ; l'infobulle dit encore « les 0 % comptent » | fiches, point 1 | laissé par la finition, recommandé jusqu'à la fin de l'automne ; décision de Grégoire |
| Démo : le Tableau de notation dit « Ni tes productions ni ta pratique n'ont d'échelle » (aussi sur `main`) | fiches, point 5 a | décrit, non inscrit au BACKLOG par la finition ; à inscrire |
| Bibliothèque : deux modèles fournis hors de la démo, cinq dans la démo | fiches, point 5 b | décrit, non inscrit ; à trancher par Grégoire |
| Trois jetons renouvelés sur des fichiers hors lot ; `js/wizard-pratique-v2.js` aussi | les deux finitions | sans objet désormais : la release a renouvelé les jetons |
| Le plancher de 44 px posé sur les quatre boutons du pied de l'assistant, pas sur « Suivant → » seul | assistant, supposition 1 | gardé tel quel |
| **La liste privée des identités est absente de ce Mac** (`~/.config/labo-codex/identites-reelles.txt`) : la barrière dit « noms non comparés » à chaque commit | trouvaille de cette session | inscrire et continuer ; ni ici ni dans le nuage les noms ajoutés par les lots n'ont été comparés à la liste. La sentinelle des deux noms retirés (24 oct.) est verte. À rebrancher par Grégoire (`docs/securite/BARRIERE-IDENTITES.md`) |
| La fuite de mémoire des bancs de parcours sous WebKit | trouvaille répétée (4 déc.) | inscrire : elle a coûté ce verdict |

## 10. Reprise après redémarrage, et issue (session du 6 déc., 7 h 05 à 9 h 40)

**Décision de Grégoire (6 déc., 7 h 03)** : la 1.267.0 part telle qu'assemblée, au sommet `6f01e3cff`. L'ajout posé à 3 h 40 sur `lot/fiches-notation-2026-12-04` (`df47e1a66` : la phrase du bloc Obligatoires, `regleAutre` dans la vue simple, les marques « validé »), arrivé après la réunion, **n'est pas dans cette version** : ni réuni ni lu ici. Il part dans la suivante.

**Ouverture, 7 h 05.** Sommet `6f01e3cff`, `origin/main` `e874691c2`, état du verdict intact (10 passages, à jouer dès 6a). Mac démarré à 7 h 04 min 40 s, sur secteur (80 %), mémoire libre 89 %, compresseur 66 Mo. Applications : Terminal, OneDrive, Siri AI ; Teams, Chrome, Drift et l'application Claude fermés (seul le pilote audio de Teams tourne). La charge du démarrage (144) est retombée sous 6 à 7 h 09 ; rien lancé avant.

**Second temps du verdict, 7 h 10 à 9 h 27**, même outil, sous `caffeinate -i`, un demi-morceau à la fois.

| Demi-morceau | Fin | Durée | Mémoire libre | Compresseur | Résultat |
|---|---|---|---|---|---|
| 6a | 7 h 11 | 79 s | 89 → 88 % | 66 → 139 Mo | vert |
| 6b | 7 h 12 | 100 s | 88 → 89 % | → 145 Mo | vert |
| 7a | 7 h 16 | 191 s | 89 → 89 % | → 145 Mo | 1 rouge, intermittent de la base (#1350) |
| 7b | 7 h 20 | 235 s | 89 → 89 % | → 142 Mo | vert |
| 8a | 7 h 22 | 112 s | 89 → 89 % | → 155 Mo | vert |
| 8b | 7 h 28 | 390 s | 89 → 89 % | → 153 Mo | 1 rouge connu ; commande directe |
| 9a | 7 h 30 | 109 s | 89 → 88 % | → 189 Mo | vert |
| 9b | 7 h 32 | 104 s | 88 → 88 % | → 188 Mo | vert |
| 10a | 7 h 40 | 485 s | 88 → 88 % | → 236 Mo | coupé à 8 min, sans rapport |
| 10a | 7 h 45 | 264 s | 88 → 89 % | → 236 Mo | vert ; commande directe |
| 10b | 7 h 49 | 165 s | 88 → 88 % | → 235 Mo | vert |
| 11a | 7 h 54 | 282 s | 88 → 88 % | → 235 Mo | vert |
| 11b | 7 h 56 | 157 s | 88 → 88 % | → 241 Mo | vert |
| 12a | 8 h 01 | 247 s | 88 → 88 % | → 239 Mo | vert |
| 12b | 8 h 03 | 122 s | 88 → 88 % | → 239 Mo | vert |
| 13a | 8 h 06 | 163 s | 87 → 88 % | → 235 Mo | vert |
| 13b | 8 h 09 | 176 s | 87 → 87 % | → 234 Mo | 1 rouge connu |
| 14a | 8 h 14 | 304 s | 87 → 86 % | → 259 Mo | 3 rouges connus |
| 14b | 8 h 18 | 260 s | 86 → 87 % | → 259 Mo | vert |
| 15a | 8 h 23 | 277 s | 87 → 87 % | → 259 Mo | 2 rouges connus |
| 15b | 8 h 27 | 236 s | 87 → 87 % | → 259 Mo | vert |
| 16a | 8 h 29 | 80 s | 87 → 87 % | → 259 Mo | vert |
| 16b | 8 h 36 | 456 s | 87 → 87 % | → 258 Mo | 1 rouge connu (#1336) |
| 17a | 9 h 02 | 378 s | 86 → 85 % | 438 → 438 Mo | vert |
| 17b | 9 h 05 | 178 s | 86 → 85 % | → 436 Mo | vert |
| 18a | 9 h 08 | 200 s | 86 → 84 % | → 586 Mo | vert |
| 18b | 9 h 10 | 112 s | 84 → 84 % | → 583 Mo | vert |
| 19a | 9 h 14 | 184 s | 84 → 84 % | → 583 Mo | vert |
| 19b | 9 h 16 | 137 s | 84 → 84 % | → 580 Mo | vert |
| 20a | 9 h 21 | 294 s | 84 → 84 % | → 567 Mo | 1 rouge connu |
| 20b | 9 h 27 | 340 s | 85 → 84 % | → 666 Mo | code 1, rouges à la base (jugement) |

- **La mémoire** : de 89 à 84 % sur trente demi-morceaux, la garde n'a rien refusé. Les demi-morceaux qui avaient coûté 5 à 7 points au premier temps n'ont pas d'équivalent ici ; 18a, annoncé lourd, a coûté 2 points. Fait : le même code, sur la même machine, a perdu 27 points avant le redémarrage et 5 après. Cause : toujours non trouvée.
- **10a coupé par le chien de garde** (485 s, sans rapport), rejoué par la commande directe : 264 s, code 0. Ses quatre essais d'`entree-demo-2026-11-30` sont verts au second essai seulement, même erreur (la bulle absente au premier essai) ; ce banc n'était instable à aucun des deux jetons précédents que j'ai pu lire. Rejoué seul deux fois, sans reprise : 5 sur 5. Non systématique ; un vert à la reprise ne bloque pas.
- **16b, une fausse alerte de mon propre outil** (8 h 37 à 8 h 56). `rouges.mjs` a dit « hors base » le rouge de `palette-evaluation-compacte` (« la bulle : toucher un nom… jamais deux »). Mesuré : rouge 10 fois sur 10 seul sur l'assemblage, 5 sur 5 seul sur `main` (`e874691c2`, arbre `../labo-codex-assemblage-1.266.1`), et le banc entier rouge 3 fois sur 3 sur chacun des deux arbres. Puis lu à la base : **il y est, aux échecs connus, depuis le 29 nov. (#1336, décision de Grégoire)**. Le script comparait sans le nom du bloc `describe` ; corrigé (outil hors dépôt), et les 32 demi-morceaux joués repassés. Ce n'est pas un cas de délégation : rien n'est entré à la base, aucun banc n'est touché. Ce que la mesure apprend en passant : cet essai est rouge à tout coup sur `main`, pas par intermittence.
- **Jugement, 9 h 28** (`juger 20`) : code 0, jeton écrit sur `6f01e3cff`. 2 131 essais, 2 087 verts, 25 au second essai, **19 rouges, tous à la base, aucun neuf**, 67 sautés, aucun banc non joué. La correction du § 6 qui s'ensuit : le compte de « 2 verts au second essai hors base » du premier temps valait pour ce que le script savait lire ; le jugement en compte 25 sur l'ensemble, aucun aux intermittentes.

**Étape 7 du mandat.**
- **Push**, 9 h 28 à 9 h 29 : `git push origin HEAD:main` depuis cet arbre, avance rapide `e874691c2` → `6f01e3cff`, crochet passé (Vitest), aucun `--no-verify`, port 22.
- **Netlify** : déploiement `6b1571323a2a8aaf2a99dd7e`, `commit_ref` `6f01e3cff`, publié à 9 h 29. Son permalien sert `version.json` `{"build":"1206-0338","beta":"1.267.0"}` ; neuf fichiers identiques octet pour octet (`index.html`, `styles.css`, `js/pack-demo-10.js`, `js/changelog-data.js`, `js/wizard-pratique-v2.js`, `js/pratiques/pratique-registre.js`, `js/pratiques/fiche-deux-blocs.js`, `js/etudiants.js`, `js/tableau-notation.js`). `app.codexnumeris.org` lui-même, derrière Cloudflare Access : non contourné, non vu.
- **`RELAIS.md`** : entrée du 6 déc., 9 h 40, avec la ligne « complexité » (mesurée sur les deux arbres : lignes des fichiers de plus de 1 000 lignes +356, somme des complexités au-dessus de 15 : −1, le reste inchangé). Commit `234fa3163`.
- **Verdict de GitHub** (WebKit Linux) de ce push : run 47661103875, en cours à la clôture ; ceux des trois versions précédentes sont rouges. Non cherché.

**Cas de délégation (règle 18) : aucun**, sur l'ensemble des deux temps.

**Ce que j'ai supposé.** Le « mandat » que cite ce rapport n'est pas un fichier du dépôt : j'ai suivi le point 7 tel que le texte de reprise le résume. Le relais et ce rapport partent en deux commits, comme le texte de reprise le demande (le précédent de la 1.266.1 les joignait).

