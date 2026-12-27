# Rapport : verdict WebKit de la 1.303.0 sur le Mac (27 déc. 2026, Toronto)

**Verdict RENDU : VERT (code 0).** Les 40 demi-morceaux sont joués sur `95c55b36b` : 2 618 essais, 2 566 verts, 33 au second essai, 19 rouges tous comptés connus par `juger`, 80 sautés. Aucun rouge neuf, aucun banc prévu absent du rapport. Le jeton est écrit avec le code 0. Aucun fichier servi, aucun banc, aucune base n'a été touché par cette session. Rien n'est poussé sur `main` ni sur la branche d'assemblage ; aucune demande de fusion n'est touchée ; aucune mise en ligne.

Quatre faits à retenir :

1. **Le verdict s'est joué en deux temps, autour d'un redémarrage du Mac.** Dix-neuf demi-morceaux de 1 h 00 à 2 h 24, puis un arrêt sur la mémoire (45 % libre après 10b, coupé) ; Grégoire a redémarré à 3 h 57 ; les 21 autres de 4 h 03 à 5 h 39. Même sommet, même arbre, aucun demi-morceau reçu n'a été rejoué (§ 5).
2. **Les 19 rouges sont ceux du verdict de la 1.300.0**, chacun sur la même instruction. Les deux de plus du verdict de la 1.301.0 sont partis : `grilles-sous-criteres-condense` (banc accordé sur `main`) et `bareme-3-evaluer` « invariant 1 », vert du premier coup.
3. Les sept bancs neufs ou étendus sont verts dans le verdict ; un seul passe à la reprise (`portrait-trimestre-2026-12-24:334`, délai de 30 s, avant le redémarrage).
4. `bulle-fixe-2026-11-19:28` : vert au premier essai. Aucun essai hors base rouge aux deux essais.

Heures de Toronto partout. Aucun nom d'élève réel.

## 1. Ouverture (0 h 52), et reprise (4 h 03)

| Mesure | Ouverture | Reprise |
|---|---|---|
| Sommet de `assemblage/1.303.0-2026-12-26` | `95c55b36bf961b6fc86188ff237f9a68eba747a6` (= sha du lancement) | inchangé |
| `origin/main` | `9c1e23b90caec275000c875ac6b6a5d7e44416ee` (= sha du lancement), ancêtre du sommet | inchangé |
| Node | 24.18.0 | |
| Dernier redémarrage | 26 déc., 6 h 59 | 27 déc., 3 h 57 |
| Secteur | oui | oui |
| Mémoire libre | 80 % | 88 % |
| Autre vérification en cours | aucune | aucune |
| Charge | 2,2 | 4,5 (attendue six minutes après le démarrage) |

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
- `grilles-sous-criteres-condense:53` (iPad), ligne 88 (le réordonnancement) : rouge puis vert. C'est l'instabilité inscrite à la base. La ligne de la suppression, rouge au verdict de la 1.301.0, passe : le banc accordé sur `main` tient sur le Mac.

Le point 3 bis n'a pas servi : aucun banc à accorder.

## 4. Verdict : 40 demi-morceaux sur `95c55b36b`

Au premier plan, un à la fois, sous `caffeinate`. Avant le redémarrage : `pas.sh`, sauf la commande directe pour 2b, 4a, 4b, 5b et 7b. Après : la commande directe pour tous (10b à 20b).

`juger` (5 h 40) : **code 0** ; 2 618 essais joués, 2 566 verts, 33 au second essai, 19 rouges (19 comptés connus, 0 neuf), 80 sautés ; aucun banc prévu absent. La somme de mes lectures des 40 rapports donne 19 rouges et 33 instables.

Les bancs du point 3 dans les morceaux : `cloture-trimestre-1293` (1a), `registre-longitudinal-915` (1b), `portrait-trimestre` (3b), `grilles-sous-criteres-condense` (4a), `portrait-trimestres-clos` et `suivi-longitudinal-lot-c-rappel` (4b), `appreciation-enseignement` (5a), `trimestres-1018` (7a), `detruire-dossier-trimestre-clos` (9b), `codex-1182` (10a), `codex-1186` (13a), `bibliotheque-liste-1159` (14b), `clore-definitivement` (18b), `clore-et-alleger` (19b), `codex-fusion-eleves-par-da-1.299` (20a), `clore-un-trimestre-devenu-actif` (20b). Aucun rouge ; deux instables (§ 4.2).

### 4.1 Rouges : 19, tous à la base, même instruction

| Essai | Demi-morceau | Ligne de l'échec (essai, reprise) | Verdict de la 1.301.0 |
|---|---|---|---|
| `pied-de-page-et-assistance-2026-11-10:42`, quatre variantes | 1a | 53, 53 | même ligne |
| `aide-lot-2c-bis-1152:38` | 5b | 52, 52 | même ligne |
| `groupe-nomme-son-cours-872b:22` | 7a | 202, 202 | même ligne |
| `lot-a-anonymisation-enregistre:416` | 8a | 437, 437 | même ligne |
| `parcours-8-commentaires-2026-11-09:623` | 8b | 237, 237 | même ligne |
| `profil-942-lecon-manquee:122` | 9a | 212, 212 | même ligne |
| `je-regarde-commentaires-2026-11-22:79`, 1180 × 820 | 10b | `deux-temps-de-banc.js:88`, deux fois | 45 puis 88 |
| `je-regarde-commentaires-2026-11-22:79`, 820 × 1180 | 10b | `deux-temps-de-banc.js:88` puis `trois-modeles-de-banc.js:45` | 88 puis 45 |
| `nous-faisons-recevoir-2026-11-19:130`, aux deux tailles | 10b | `classe-de-banc.js:77`, deux fois | même ligne |
| `je-regarde-lire-ta-classe-2026-11-22:62`, aux deux tailles | 14b | `deux-temps-de-banc.js:88`, deux fois | 88, ou 45 puis 88 |
| `je-regarde-recevoir-2026-11-17:106`, 820 × 1180 | 15b | `deux-temps-de-banc.js:157` puis `recevoir-modele-de-banc.js:183` | 183, deux fois |
| `je-regarde-recevoir-2026-11-17:106`, 1180 × 820 | 15b | `recevoir-modele-de-banc.js:183`, deux fois | même ligne |
| `perspective-coins-2026-11-17:81` | 18b | 155, 155 | même ligne |
| `accueil-epure-2026-11-07:228` | 17a | 230, 230 | même ligne |

Un écart de ligne : `je-regarde-recevoir` à 820 × 1180 tombe au premier essai à `deux-temps-de-banc.js:157`, la mise en place de #1344 que le mandat annonce (point g), puis à l'instruction connue à la reprise. Non rejoué sur `main` : même titre à la base, la reprise et l'autre taille tombent à l'instruction connue.

Rouges de la base redevenus verts, comptés par `juger` : `carte-aide-materiel` I1 à 1180 × 820, `demo-deja-ouverte-troisieme-groupe` aux deux tailles, `nous-faisons-evaluer`, les mêmes qu'aux verdicts des 1.300.0 et 1.301.0.

### 4.2 Instables (rouge puis vert) : 33

| Essai | Demi-morceau | Ligne de l'échec | Au verdict de la 1.301.0 |
|---|---|---|---|
| `texte-troue-reperes-enonces:173` | 1a | 196 | pas vu |
| `parcours-2-ma-classe-2026-11-09:236` | 2b | 214 | même ligne |
| `portrait-trimestre-2026-12-24:334` | 3b | délai de l'essai (30 s) | banc neuf |
| `grilles-sous-criteres-condense:53` (iPad) | 4a | 88 | à la base |
| `effacer-luciole-de-cet-appareil:421` | 4b | délai de l'essai (30 s) | pas vu |
| `exports-2026-12-01:58` | 4b | 114 (`window.__liberer is not a function`) | même ligne |
| `trimestre-v2-rendu:19` | 6a | délai de l'essai (30 s) | pas vu |
| `lot4-gabarit-algo-cartes:92` | 6b | 231 | pas vu |
| `tableau-de-notation-1:575` | 8b | 514 | même ligne |
| `parcours-fleches-2026-11-10:425` | 9b | `releve-bulle.js:216` | même ligne |
| `tableau-notation-note-chiffree-2026-12-20:132` | 9b | 148 | pas vu |
| `palette-evaluation-un-defilement-1214:195` | 10a | 224 | même ligne |
| `entree-demo-2026-11-30:159` | 10b | 125 | même ligne |
| `seuils-une-source:30` | 11a | 47 | même ligne |
| `evaluation-lot-2026-11-27:191` | 13a | 185 (`window.__liberer is not a function`) | même ligne |
| `palette-retroaction-compacte:240` | 13a | 252 | même ligne |
| `deux-temps-modeles-2026-11-13:24` | 13b | `deux-temps-de-banc.js:157` | même ligne |
| `codex-1281-lot-a-demo-et-ouverture:160`, `:181`, `:231`, `:264`, `:339`, `:399` | 14a | `deux-temps-de-banc.js:157` | `:160` seul, même ligne |
| `hors-ligne-lot-1-codex-plus-recent:116`, `:179`, `:207` | 14a | `deux-temps-de-banc.js:157` | `:179` seul, même ligne |
| `carte-aide-materiel-2026-11-13:579` | 15a | `classe-de-banc.js:124` | pas vu |
| `copie-demo-bibliotheque-31-oct:51` | 15b | 110 | même ligne |
| `evaluer-868-avec-ou-sans-copie:212` | 16a | 227 | même ligne |
| `ortho-lot-1-dossier-seance-niveau:90` | 16b | 82 | pas vu |
| `demo-par-standards-2026-11-22:88` | 18a | `deux-temps-de-banc.js:157` | pas vu à cet essai |
| `temoin-enregistrement-lot-b:462` | 18b | 489 | même ligne |
| `texte-troue-badges-dans-la-phrase:60` | 19b | 139 | même ligne |

- **Mise en place `deux-temps-de-banc.js:157` (#1344)** : onze instables y tombent une fois, dont neuf dans le seul demi-morceau 14a (six essais de `codex-1281-lot-a-demo-et-ouverture`, trois de `hors-ligne-lot-1-codex-plus-recent`). Tous verts à la reprise ; aucun n'y rougit deux fois. Au verdict de la 1.301.0 ils étaient sept sur tout le plan. Ces deux bancs touchent l'ouverture et la fusion d'un codex pendant la démo ; la version touche `js/codex.js`. Je n'ai pas mesuré si elle rend cette mise en place plus fragile : un passage ne le dit pas, et la ligne qui tombe est dans la préparation du banc, avant le geste éprouvé.
- `portrait-trimestre-2026-12-24:334`, banc de la version : délai de 30 s au premier essai, vert à la reprise, vert du premier coup au point 3.
- Trois instables sur un délai de 30 s (3b, 4b, 6a), tous avant le redémarrage, pendant que le compresseur grossissait. Aucun après.

### 4.3 Points d'attention du mandat

- **(a) Notes et niveaux** : aucun banc ne rougit sur un écart de note ou de niveau. `bareme-3-evaluer` (19a) est vert au premier essai, « invariant 1 » compris.
- **(b) Destructions** : `clore-definitivement`, `detruire-dossier-trimestre-clos`, `registre-longitudinal-915`, `portrait-trimestres-clos`, `suivi-longitudinal-lot-c-rappel`, `cloture-trimestre-1293`, `clore-et-alleger-un-trimestre`, `clore-un-trimestre-devenu-actif`, `trimestres-1018` : verts au premier essai dans le verdict. Aucune donnée d'un autre trimestre ne disparaît, aucun geste sans la confirmation tapée, sur ce que ces bancs éprouvent.
- **(c) Trimestre actif clos** : aucun rouge ni instable sur un bouton qui ne reçoit pas le toucher.
- **(d), (e)** : chaque rouge est comparé par son instruction au verdict de la 1.301.0 (§ 4.1). Aucun rouge hors base, donc aucun rejeu sur `main`.
- **(f)** `bulle-fixe-2026-11-19:28` : vert au premier essai (5a).
- **(g)** #1349 : `bareme-3-evaluer:274` vert. #1344 : § 4.2.
- **(h)** Aucun banc ne rougit sur `toBeFocused`.

## 5. Mémoire, l'arrêt et la reprise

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
| **10b, coupé à 8 min, sans rapport** | 2 h 33 | 485 s | **60 → 45 %** | **4 342 → 6 817 Mo** |
| attente de neuf minutes | 2 h 42 | | 45 → 46 % | 6 638 Mo |
| **ARRÊT, rapport d'arrêt (`aadef1b2d`), redémarrage par Grégoire** | 3 h 57 | | 88 % | |
| 10b | 4 h 13 | 623 s | 88 → 85 % | 199 → 727 Mo |
| 11a | 4 h 17 | 233 s | 83 → 84 % | 716 → 714 Mo |
| 11b | 4 h 22 | 267 s | 85 → 85 % | 714 → 714 Mo |
| 12a | 4 h 25 | 216 s | 84 → 85 % | 713 → 712 Mo |
| 12b | 4 h 30 | 262 s | 85 → 85 % | 712 → 694 Mo |
| 13a | 4 h 35 | 294 s | 84 → 85 % | 694 → 692 Mo |
| 13b | 4 h 43 | 489 s | 85 → 85 % | 691 → 686 Mo |
| 14a | 4 h 49 | 353 s | 84 → 85 % | 684 → 678 Mo |
| 14b | 4 h 57 | 494 s | 84 → 85 % | 677 → 717 Mo |
| 15a | 5 h 00 | 151 s | 84 → 85 % | 715 → 703 Mo |
| 15b | 5 h 04 | 253 s | 85 → 84 % | 703 → 697 Mo |
| 16a | 5 h 06 | 137 s | 83 → 84 % | 697 → 696 Mo |
| 16b | 5 h 09 | 138 s | 84 → 84 % | 696 → 694 Mo |
| 17a | 5 h 12 | 218 s | 83 → 84 % | 694 → 694 Mo |
| 17b | 5 h 17 | 263 s | 84 → 84 % | 694 → 690 Mo |
| 18a | 5 h 21 | 247 s | 81 → 84 % | 690 → 688 Mo |
| 18b | 5 h 27 | 333 s | 84 → 84 % | 688 → 686 Mo |
| 19a | 5 h 29 | 167 s | 83 → 84 % | 686 → 686 Mo |
| 19b | 5 h 32 | 135 s | 84 → 84 % | 686 → 685 Mo |
| 20a | 5 h 37 | 323 s | 83 → 84 % | 685 → 683 Mo |
| 20b | 5 h 39 | 94 s | 82 → 84 % | 683 → 683 Mo |
| après `juger` | 5 h 41 | | 84 % | |

- **Avant le redémarrage**, la mémoire baisse d'un à deux points par demi-morceau dès 1b et ne remonte pas entre deux passages. Après 10b : aucun processus de Playwright ne reste, `vm_stat` compte 65 Go rangés dans le compresseur, `top` attribue 75 Go à `kernel_task`, aucun processus de l'utilisateur ne porte cette mémoire. Le Mac tournait depuis le 26 déc., 6 h 59, verdict de la 1.301.0 compris.
- **Après le redémarrage**, le même 10b prend trois points et 530 Mo de compresseur, puis plus rien ne bouge sur vingt demi-morceaux. La chute tenait à l'état du système, pas au banc ni à la version.
- Le premier 10b, coupé par le chien de garde de `pas.sh`, n'a produit aucun rapport et n'a rien inscrit comme reçu : le rejouer n'est pas un second passage.
- **Écart de ma part** : ce premier 10b aurait dû partir par la commande directe. La liste du mandat datait du plan de la 1.301.0 ; à 582 bancs les bancs longs sont passés de 7b à 10b, et je ne l'ai pas vérifié avant de lancer.
- La garde n'a jamais été forcée.

## 6. Délégation (règle 18)

Aucun cas. Aucun rouge hors base, aucun banc à accorder, aucun second passage d'un demi-morceau.

Écart de forme, le même qu'au verdict de la 1.301.0 : l'outil de la session rend la main après dix minutes, donc les passages directs de 2b, 4a, 4b, 5b, 7b et 10b ont tourné hors du premier plan de l'outil. Rien d'autre n'a été lancé pendant ce temps ; j'ai attendu la fin de chacun avant le suivant.

## 7. Ce que cette session laisse

- L'arbre `../labo-codex-1.303.0`, sur `95c55b36b`, propre, avec le jeton (`scripts/.verdict-playwright.json`, code 0). À retirer après la mise en ligne (`git worktree remove`, jamais `--force`).
- L'arbre `../labo-codex-rapport-kvlrsd`, sur la branche `claude/project-thread-kvlrsd` : ce rapport seul, par-dessus `95c55b36b`.
- Hors dépôt, dans `~/Library/Caches/labo-codex-verdict/` : l'état du verdict (`pw-morceaux/`), les relevés par demi-morceau, les journaux du point 3 et de Vitest, `juger.log` (`assemblage-1.303.0/`).
- `../labo-codex-1.301.0` est en place. L'arbre principal n'est pas touché.

## 8. Dispositions

| Constat | Disposition |
|---|---|
| Mémoire en baisse continue après 23 h sans redémarrage et deux verdicts | réglé pour ce verdict par le redémarrage ; à porter au prochain mandat : redémarrer avant un verdict si le précédent s'est joué sur la même session du système |
| Liste des demi-morceaux longs du mandat périmée à 582 bancs | à porter au prochain mandat : la commande directe pour tous, ou une liste tirée du plan du jour. Longs ici : 10b (623 s), 14b (494 s), 13b (489 s), 4b (432 s) |
| Neuf instables à `deux-temps-de-banc.js:157` dans 14a | à verser à #1344 : `codex-1281-lot-a-demo-et-ouverture` et `hors-ligne-lot-1-codex-plus-recent` y tombent en série, verts à la reprise |
| `portrait-trimestre-2026-12-24:334` instable sur un délai de 30 s | rien d'inscrit sur un seul passage, avant le redémarrage |
| Sept instables pas vus au verdict de la 1.301.0 | notés au § 4.2 ; aucun n'est rouge deux fois |

**ARRÊT.** La mise en ligne ne se fait pas d'ici.
