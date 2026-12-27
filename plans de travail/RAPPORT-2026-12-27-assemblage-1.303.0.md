# Rapport : verdict WebKit de la 1.303.0 sur le Mac (27 déc. 2026, Toronto)

**AUCUN VERDICT RENDU. ARRÊT sur la mémoire, à 19 demi-morceaux sur 40.** Le demi-morceau 10b a fait tomber la mémoire libre de 60 à 45 % ; dix minutes plus tard elle était à 46 %. Le mandat (point 4) demande alors l'arrêt et ce rapport. `juger` n'a pas été lancé, aucun jeton n'est écrit, rien n'est mis en ligne.

Ce qui est mesuré avant l'arrêt, sur `95c55b36b` : Vitest vert, les 16 bancs du point 3 sans rouge, et 19 demi-morceaux reçus qui comptent 9 rouges, tous à la base et pour la même instruction qu'au verdict de la 1.301.0. Aucun rouge neuf. Aucun fichier servi, aucun banc, aucune base n'a été touché par cette session.

**Ce que ça dit et ne dit pas** : 21 demi-morceaux ne sont pas joués. L'absence de rouge neuf porte sur la moitié du plan, pas sur la version.

Heures de Toronto partout. Aucun nom d'élève réel.

## 1. Ouverture (0 h 52)

| Mesure | Valeur |
|---|---|
| Sommet de `assemblage/1.303.0-2026-12-26` | `95c55b36bf961b6fc86188ff237f9a68eba747a6` (= sha du lancement) |
| `origin/main` | `9c1e23b90caec275000c875ac6b6a5d7e44416ee` (= sha du lancement), ancêtre du sommet |
| Node | 24.18.0 |
| Dernier redémarrage | 26 déc., 6 h 59 min 21 s |
| Secteur | oui |
| Mémoire libre | 80 % |
| Autre vérification en cours | aucune |
| Charge | 2,2 |

Arbre `../labo-codex-1.303.0` créé sur la branche locale du même nom, `npm ci` fait dans `tests/`. L'état du verdict de la 1.301.0 est renommé `pw-morceaux-1.301.0-6cf714c50` ; rien n'est effacé. Le plan compte 582 bancs ; les 16 bancs du point 3 y sont tous.

## 2. Vitest entier : vert

Depuis `tests/` : 1 190 fichiers, 16 529 essais, tous verts, 55 s.

## 3. Bancs du point 3 : aucun rouge

Joués après que la charge est retombée sous 6, mémoire à 79 %.

| Groupe | Essais | Verts au premier essai | Instables | Rouges |
|---|---|---|---|---|
| Sept bancs neufs ou étendus | 34 | 33 | 1 | 0 |
| Huit voisins et `grilles-sous-criteres-condense` | 37 | 35 (1 sauté) | 1 | 0 |

- `registre-longitudinal-915:368`, ligne 424 (`expect({ x: apres[1].x, … }).toEqual(…)`) : rouge puis vert. Même instruction qu'à l'instable du verdict de la 1.301.0.
- `grilles-sous-criteres-condense:53` (iPad), ligne 88 (le réordonnancement) : rouge puis vert. C'est l'instabilité inscrite à la base. La ligne de la suppression, rouge au verdict de la 1.301.0 parce que le banc attendait la question du navigateur, passe : le banc accordé sur `main` tient sur le Mac.

Le point 3 bis n'a pas servi : aucun banc à accorder.

## 4. Verdict : 19 demi-morceaux reçus, puis l'arrêt

Au premier plan, un à la fois, sous `caffeinate`, de 1 h 00 à 2 h 33. `pas.sh` partout, sauf la commande directe pour 2b, 4a, 4b, 5b et 7b (liste du mandat).

Somme des 19 rapports : 1 095 verts, 12 instables, 9 rouges, 50 sautés.

### 4.1 Rouges : 9, tous à la base, même instruction

| Essai | Demi-morceau | Ligne de l'échec (essai, reprise) | Verdict de la 1.301.0 |
|---|---|---|---|
| `pied-de-page-et-assistance-2026-11-10:42`, quatre variantes | 1a | 53, 53 | même ligne |
| `aide-lot-2c-bis-1152:38` | 5b | 52, 52 | même ligne |
| `groupe-nomme-son-cours-872b:22` | 7a | 202, 202 | même ligne |
| `lot-a-anonymisation-enregistre:416` | 8a | 437, 437 | même ligne |
| `parcours-8-commentaires-2026-11-09:623` | 8b | 237, 237 | même ligne |
| `profil-942-lecon-manquee:122` | 9a | 212, 212 | même ligne |

### 4.2 Instables (rouge puis vert) : 12

| Essai | Demi-morceau | Ligne de l'échec | Au verdict de la 1.301.0 |
|---|---|---|---|
| `texte-troue-reperes-enonces:173` | 1a | 196 | pas vu |
| `parcours-2-ma-classe-2026-11-09:236` | 2b | 214 | instable, même ligne |
| `portrait-trimestre-2026-12-24:334` | 3b | délai de l'essai (30 s) | banc neuf |
| `grilles-sous-criteres-condense:53` (iPad) | 4a | 88 | à la base (ligne 87 du banc d'avant) |
| `effacer-luciole-de-cet-appareil:421` | 4b | délai de l'essai (30 s) | pas vu |
| `exports-2026-12-01:58` | 4b | 114 (`window.__liberer is not a function`) | instable, même ligne |
| `trimestre-v2-rendu:19` | 6a | délai de l'essai (30 s) | pas vu |
| `lot4-gabarit-algo-cartes:92` | 6b | 231 | pas vu |
| `tableau-de-notation-1:575` | 8b | 514 | instable, même ligne |
| `parcours-fleches-2026-11-10:425` | 9b | `releve-bulle.js:216` | instable, même ligne |
| `tableau-notation-note-chiffree-2026-12-20:132` | 9b | 148 | pas vu |
| `palette-evaluation-un-defilement-1214:195` | 10a | 224 | instable, même ligne |

`portrait-trimestre-2026-12-24:334` est un banc de la version : il épuise ses 30 s au premier essai et passe à la reprise. Il était vert du premier coup au point 3. Un passage ne dit pas si c'est la machine chargée ou le banc.

Trois des instables neufs tombent sur un délai de 30 s, tous après que le compresseur a commencé à grossir (§ 5). Je n'ai pas mesuré le lien.

### 4.3 Points d'attention du mandat, sur ce qui est joué

- **(a) Notes et niveaux** : aucun banc ne rougit sur un écart de note ou de niveau. `bareme-3-evaluer` (19a) n'est pas joué.
- **(b) Destructions** : `registre-longitudinal-915` (1b), `portrait-trimestres-clos` et `suivi-longitudinal-lot-c-rappel` (4b), `detruire-dossier-trimestre-clos` (9b), `trimestres-1018-clore-pas-sur-l-actif` (7a), `cloture-trimestre-1293` (1a) : verts au premier essai. `clore-definitivement-2026-12-24` (18b) n'est pas joué dans le verdict ; il est vert au point 3.
- **(c) Trimestre actif clos** : aucun bouton qui ne reçoit pas le toucher, sur ce qui est joué.
- **(f)** `bulle-fixe-2026-11-19:28` : vert au premier essai (5a). Aucun essai hors base rouge aux deux essais.
- **(g)** `bareme-3-evaluer:274` : non joué.

## 5. Mémoire : la cause de l'arrêt

| Demi-morceau | Fin | Durée | Libre avant → après | Compresseur avant → après |
|---|---|---|---|---|
| 1a | 1 h 04 | 228 s | 78 → 78 % | 1 662 → 1 704 Mo |
| 1b | 1 h 07 | 202 s | 78 → 76 % | 1 704 → 2 109 Mo |
| 2a | 1 h 10 | 165 s | 76 → 76 % | 2 108 → 2 097 Mo |
| 2b | 1 h 14 | 231 s | 76 → 73 % | |
| 3a | 1 h 17 | 127 s | 73 → 73 % | 2 573 → 2 592 Mo |
| 3b | 1 h 20 | 228 s | 73 → 73 % | 2 592 → 2 619 Mo |
| 4a | 1 h 24 | 198 s | 73 → 73 % | |
| 4b | 1 h 31 | 432 s | 72 → 70 % | |
| 5a | 1 h 34 | 153 s | 70 → 70 % | 3 052 → 3 138 Mo |
| 5b | 1 h 37 | 193 s | 70 → 70 % | |
| 6a | 1 h 42 | 302 s | 70 → 67 % | 3 053 → 3 258 Mo |
| 6b | 1 h 44 | 119 s | 69 → 69 % | 3 257 → 3 248 Mo |
| 7a | 1 h 47 | 191 s | 69 → 65 % | 3 234 → 3 439 Mo |
| 7b | 1 h 51 | 199 s | 66 → 64 % | |
| 8a | 1 h 54 | 175 s | 64 → 62 % | 3 495 → 3 751 Mo |
| 8b | 2 h 00 | 374 s | 62 → 64 % | 3 745 → 3 835 Mo |
| 9a | 2 h 05 | 254 s | 64 → 64 % | 3 824 → 3 890 Mo |
| 9b | 2 h 08 | 176 s | 64 → 59 % | 3 889 → 4 101 Mo |
| attente de dix minutes | 2 h 16 | | 59 → 62 % | 4 037 Mo |
| 10a | 2 h 24 | 377 s | 62 → 60 % | 4 027 → 4 376 Mo |
| **10b, coupé à 8 min** | 2 h 33 | 485 s | **60 → 45 %** | **4 342 → 6 817 Mo** |
| attente de neuf minutes | 2 h 42 | | 45 → 46 % | 6 638 Mo |

- Au verdict de la 1.301.0, la mémoire était restée entre 75 et 79 % d'un bout à l'autre. Ici elle descend d'un ou deux points par demi-morceau dès 1b, et ne remonte pas entre deux passages.
- Après 10b : aucun processus de Playwright ne reste ; `vm_stat` compte 65 Go rangés dans le compresseur, `top` attribue 75 Go à `kernel_task`. Aucun processus de l'utilisateur ne porte cette mémoire (le plus gros en tient 840 Mo). Elle ne se rend pas en attendant.
- 10b contient `nous-faisons-recevoir-2026-11-19` et `je-regarde-commentaires-2026-11-22`, les deux bancs qui faisaient durer l'ancien 7b 1 142 s. Le chien de garde de `pas.sh` l'a coupé à 8 min : pas de rapport, rien d'inscrit comme reçu.
- **Écart de ma part** : 10b aurait dû partir par la commande directe. La liste du mandat (2b, 4a, 4b, 5b, 7b, 12b, 14a, 15a, 16a, 20a) est celle du plan de la 1.301.0 ; à 582 bancs le découpage a glissé et les bancs longs sont passés de 7b à 10b. Je ne l'ai pas vérifié avant de lancer. La coupe n'explique pas la chute : la mémoire tombait pendant le passage.
- La garde n'a jamais été forcée. Le passage 10a est parti à 62 %, 10b à 60 %, tous deux au-dessus du seuil de l'outil (60 %).
- Le Mac n'a pas été redémarré depuis le 26 déc., 6 h 59 : le verdict de la 1.301.0 et celui-ci se sont joués sur la même session du système.

## 6. Délégation (règle 18)

Aucun cas. Aucun rouge hors base, aucun banc à accorder, aucun second passage d'un demi-morceau.

Écart de forme, le même qu'au verdict de la 1.301.0 : l'outil de la session rend la main après dix minutes, donc les passages directs (2b, 4a, 4b, 5b, 7b) ont tourné hors du premier plan de l'outil. Rien d'autre n'a été lancé pendant ce temps ; j'ai attendu la fin de chacun avant le suivant.

## 7. Ce que cette session laisse, et comment reprendre

- L'arbre `../labo-codex-1.303.0`, sur `95c55b36b`, propre, sans jeton.
- L'état du verdict dans `~/Library/Caches/labo-codex-verdict/pw-morceaux/` : 19 rapports reçus sur `95c55b36b`. L'outil reprend sur le même sommet sans rien rejouer de ce qui est reçu ; il reste 10b, puis 11a à 20b.
- Les relevés par demi-morceau, les journaux du point 3 et de Vitest dans `~/Library/Caches/labo-codex-verdict/assemblage-1.303.0/`.
- L'arbre `../labo-codex-rapport-kvlrsd`, sur la branche `claude/project-thread-kvlrsd` : ce rapport seul, par-dessus `95c55b36b`.
- `../labo-codex-1.301.0` est en place. L'arbre principal n'est pas touché.

**Pour reprendre** : redémarrer le Mac (c'est le geste de Grégoire, je ne le fais pas), vérifier que la mémoire libre est revenue au-dessus de 70 %, puis relancer une session avec le même mandat et le même sommet. Elle reprend à 10b par la commande directe. Les bancs longs de ce plan, vus jusqu'ici : 4b (432 s), 8b (374 s), 10a (377 s), 10b (plus de 480 s).

## 8. Dispositions

| Constat | Disposition |
|---|---|
| La mémoire baisse d'un à deux points par demi-morceau et ne remonte pas ; 10b en prend quinze | arrêt, selon le point 4 du mandat ; redémarrage à l'appréciation de Grégoire |
| 10b coupé par le chien de garde | à rejouer par la commande directe à la reprise ; ce n'est pas un second passage, aucun rapport n'a été reçu |
| Liste des demi-morceaux longs du mandat périmée à 582 bancs | à porter au prochain mandat : la tirer du plan du jour, pas du verdict précédent |
| `portrait-trimestre-2026-12-24:334` instable sur un délai de 30 s | à regarder à la reprise s'il revient ; rien d'inscrit sur un seul passage |
| Cinq instables pas vus au verdict de la 1.301.0 | notés au § 4.2 ; aucun n'est rouge deux fois |

**ARRÊT.** Aucun verdict vert n'est écrit. La mise en ligne ne se fait pas d'ici.
