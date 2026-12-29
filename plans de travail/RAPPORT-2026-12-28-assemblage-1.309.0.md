# Rapport : verdict WebKit de la 1.309.0 — VERT sur `c66fa009e` (jeton de code 0), après un second passage de 11a et de 12b accordé par Grégoire

Mis à jour le 28 déc. 2026, 21 h 40 (heure du Mac), par la session de Claude Code du Mac. Mandat : `plans de travail/MANDAT-2026-12-28-assemblage-1.309.0.md`.

**Le verdict est rendu : jeton `c66fa009`, code 0.** 2 682 essais en 20 morceaux (40 demi-morceaux) : 2 629 verts, 33 verts au second essai, 20 rouges, 86 sautés. Les 20 rouges sont connus (`juger` : « nouveaux : [] », « nonJouees : [] »).

**Ce vert repose sur deux seconds passages.** Au premier jugement, 22 rouges, dont 2 hors base : le jeton portait le code 1. Grégoire a accordé de rejouer 11a et 12b une fois chacun et de juger sur ce second passage (« Rejoue 11a et 12b une fois chacun et juge sur ce second passage. », 28 déc., 21 h 29). Les deux essais y sont verts du premier coup. Les 38 autres demi-morceaux n'ont été joués qu'une fois.

Les deux rouges du premier passage, en une ligne chacun :

- `bulle-fixe-2026-11-19:28` (11a), ligne 57 : intermittent, rouge aussi sur `main` (4 fois sur 8, contre 2 sur 8 ici).
- `parcours-5-monter-ton-cours-2026-11-09:216` (12b), lignes 123 puis 178 : la ligne 123 rougit aussi sur `main` ; la ligne 178, non reproduite, s'explique très probablement par le banc, qui double-clique sur un bloc encore en mouvement.

Aucun des deux ne désigne un défaut de cette version. Rien n'est poussé sur `main` ni sur la branche d'assemblage ; aucun banc, aucune base modifiés. La partie A, plus bas, garde la trace de l'ouverture et des six premiers demi-morceaux, avant la garde de mémoire ; ses « Pour reprendre » et « Non fait » sont périmés.

## 0. Le verdict

### 0.1 Reprise

Second redémarrage du Mac à 18 h 15 min 54 s. `origin/main` (`0be15be5a`) et le sommet (`c66fa009e`) inchangés, mémoire libre à 87 %, secteur, aucune autre vérification. Reprise à 4a à 18 h 20 ; 1a à 3b, joués de 16 h 21 à 16 h 58 sur le même sommet, sont gardés. Seuls 11a et 12b ont été joués deux fois (§ 0.2 et 0.3).

### 0.2 Premier rouge hors base : `bulle-fixe-2026-11-19:28` (11a)

« bulle 1 de « Découvrir », 1180 × 620 ». Ligne 57, « aucun point sous la bulle », aux deux essais. Instable nommé au point (g) ; même ligne aux verdicts de la 1.300.0, de la 1.301.0 (rouge aux deux essais au premier passage) et de la 1.305.0.

| Mesure, banc seul, sans reprise | 1.309.0 | `main` (`0be15be5a`) |
|---|---|---|
| 19 h 14, trois essais | 3 verts | non joué |
| 21 h 04, huit essais de chaque côté, en alternant | 2 rouges (ligne 57) | 4 rouges (ligne 57 : 3 ; ligne 56 : 1) |

Ni le banc ni `js/parcours-moteur.js` ne changent dans cette version. **Lecture : règle 18, point 1.**

**Second passage de 11a.** Accord de Grégoire dans le projet (« je t'autorise », 28 déc., 20 h 29), en réponse à la question posée après 11a : rejouer le demi-morceau une seule fois et juger sur ce passage. Joué de 21 h 28 à 21 h 31 : 55 verts, 1 vert au second essai (`grilles-sous-criteres-condense:53`, ligne 88, comme au premier passage), aucun rouge, 1 sauté ; mémoire 83 → 82 %. `bulle-fixe:28` y est vert du premier coup. Un passage vert ne prouve pas que l'essai est stable : les huit essais du tableau disent le contraire.

Le premier passage est gardé sous `~/Library/Caches/labo-codex-verdict/assemblage-1.309.0/11a-premier-passage/` (rapport, résumé, état, jugement et jeton d'avant). Les tableaux des § 0.5 et 0.6 donnent 11a et 12b à leur premier passage.

### 0.3 Second rouge hors base : `parcours-5-monter-ton-cours-2026-11-09:216` (12b)

« « Monter ton cours » : les sept étapes… (1180 px) ». Absent de la liste (g), qui nomme seulement `:425` du même banc.

- **Premier essai, ligne 123** : après un toucher sur la palette, aucun titre de bloc n'a le focus.
- **Reprise, ligne 178** (appelée de la ligne 364) : après le double-clic sur la poignée du bloc Évaluation, l'Inspecteur ne s'ouvre pas.

| Banc seul, sans reprise, dix essais de chaque côté, en alternant (19 h 30 à 19 h 46) | 1.309.0 | `main` |
|---|---|---|
| Rouge à la ligne 123 | 2 | 1 |
| Rouge à la ligne 178 | 0 | 0 |

**La ligne 178, ce qui est mesuré.**

1. La trace de la reprise montre le banc qui lit la place de la poignée 64 ms après avoir lâché le bloc, à x = 387, puis double-clique 20 ms plus tard.
2. Un bloc lâché dans une leçon glisse jusqu'à sa place : 67 px vers la gauche en 290 ms. Relevé image par image, deux fois de chaque côté : le même glissement sur `main` et sur la 1.309.0. Le haut de la carte ne bouge pas pendant ce temps.
3. Au repos, l'en-tête du bloc a été balayé par 28 doubles-clics de chaque côté. Les deux cartes sont identiques : tout ouvre l'Inspecteur, sauf à 20 px à droite du centre de la poignée, où la pastille de validation (`planif-badge-validation`) reçoit le double-clic et n'ouvre rien.

**Lecture (inférence).** Entre la lecture de la place et le double-clic, le bloc a glissé d'une quinzaine à une vingtaine de pixels, et le clic est tombé sur la pastille. Le même banc attend d'ailleurs que le contour soit posé avant le double-clic sur l'activité, quelques lignes plus haut, et pas avant celui-ci.

**Ce qui n'est pas prouvé.** L'échec de la ligne 178 n'a pas été reproduit : ni en dix essais, ni avec un clic retardé de 80 ms (deux essais de chaque côté, verts).

**Une hypothèse écartée.** J'avais avancé que le nouveau constat « Ce que la carte ne relie pas » décalait la carte de 57 px sous le clic. Il la décale bien, mais avant le glisser : pendant l'intervalle en cause, rien ne bouge que le bloc.

**Lecture : ligne 123, règle 18, point 1 ; ligne 178, point 2 (banc à accorder).** Remède proposé au banc, sans l'avoir écrit : avant le double-clic de la ligne 363, attendre que la poignée ait deux fois de suite la même place, comme `inspecteurEnPlace` le fait déjà pour l'Inspecteur. Essayé hors dépôt : 2 verts sur 2 de chaque côté, ce qui ne prouve pas le remède puisque l'échec ne se reproduit pas sans lui.

**Second passage de 12b.** Accord de Grégoire (21 h 29, cité en tête). Joué de 21 h 32 à 21 h 35, 211 s : 39 verts, 1 vert au second essai (`:425` du même banc, ligne 123, comme au premier passage), aucun rouge ; mémoire 82 → 75 %. `:216` y est vert du premier coup. Le premier passage est gardé sous `assemblage-1.309.0/12b-premier-passage/`. Ce vert ne répare pas le banc.

### 0.4 Les 20 rouges connus

| Demi | Essai | Instruction | Référence |
|---|---|---|---|
| 1a | `je-regarde-lire-ta-classe-2026-11-22:62` (deux formats) | `deux-temps-de-banc.js:88`, deux fois | 1.307.0 |
| 2a | `je-regarde-recevoir-2026-11-17:106` (deux formats) | `recevoir-modele-de-banc.js:183` | 1.308.0 |
| 6a | `perspective-coins-2026-11-17:81` | :155 | 1.308.0 |
| 8b | `aide-lot-2c-bis-1152:38` | :52 | 1.308.0 |
| 9a | `pied-de-page-et-assistance-2026-11-10:42` (quatre formats) | :53 (#1354) | 1.308.0 |
| 10a | `ortho-parcours-ouvrir-ton-service:200`, 1180 × 690 | :131, « le contrôle que désigne « Une intervention » est hors de l'écran » | base, intermittent #1357, même erreur ; vert à la 1.308.0 |
| 14a | `groupe-nomme-son-cours-872b:22` | :202 | 1.308.0 |
| 15a | `lot-a-anonymisation-enregistre:416` | :437 | 1.308.0 |
| 16b | `parcours-8-commentaires-2026-11-09:623` | :237 | 1.308.0 |
| 17a | `profil-942-lecon-manquee:122` | :212 | 1.308.0 |
| 17b | `je-regarde-commentaires-2026-11-22:79`, 1180 × 820 | `deux-temps-de-banc.js:88`, deux fois | 1.308.0 |
| 17b | `je-regarde-commentaires-2026-11-22:79`, 820 × 1180 | `deux-temps-de-banc.js:88`, puis `trois-modeles-de-banc.js:45` | :88 à la 1.308.0 ; :45 en reprise à la 1.303.0 |
| 17b | `nous-faisons-recevoir-2026-11-19:130`, 1180 × 820 | `classe-de-banc.js:77`, deux fois | 1.308.0 |
| 17b | `nous-faisons-recevoir-2026-11-19:130`, 820 × 1180 | :175 du banc, deux fois | 1.305.0, même format, à l'un des deux essais |
| 18a | `accueil-epure-2026-11-07:166` | :168 (#1354) | 1.308.0 |

`juger` range en « réparées » les quatre mêmes essais qu'à la 1.308.0 : `carte-aide-materiel` (I1), `demo-deja-ouverte-troisieme-groupe` (deux formats), `nous-faisons-evaluer` (1180 × 820).

### 0.5 Les 33 verts au second essai

| Demi | Essai | Premier essai |
|---|---|---|
| 1a | `deux-temps-modelisation-2026-11-12:389` | `deux-temps-de-banc.js:157` |
| 1b | `carte-aide-materiel-2026-11-13:579` | `classe-de-banc.js:124` |
| 1b | `hors-ligne-lot-1-codex-plus-recent:179` | `deux-temps-de-banc.js:157` |
| 1b | `hors-ligne-lot-1-codex-plus-recent:207` | `deux-temps-de-banc.js:157` |
| 1b | `palette-retroaction-compacte:240` | `palette-retroaction-compacte:252` |
| 2a | `copie-demo-bibliotheque-31-oct:51` | `copie-demo-bibliotheque-31-oct:110` |
| 3a | `reserve-hors-ligne-lot-a:234` | délai de l’essai (180 s) |
| 3b | `evaluer-868-avec-ou-sans-copie:212` | `evaluer-868-avec-ou-sans-copie:227` |
| 5b | `demo-par-standards-2026-11-22:88` | `deux-temps-de-banc.js:157` |
| 7a | `temoin-enregistrement-lot-b:462` | `temoin-enregistrement-lot-b:489` |
| 7a | `temoin-enregistrement-lot-b:462` | `temoin-enregistrement-lot-b:489` |
| 8b | `registre-longitudinal-915:368` | `registre-longitudinal-915:424` |
| 10a | `texte-troue-reperes-enonces:173` | `texte-troue-reperes-enonces:196` |
| 10b | `parcours-2-ma-classe-2026-11-09:236` | `parcours-2-ma-classe-2026-11-09:214` |
| 11a | `grilles-sous-criteres-condense:53` | `grilles-sous-criteres-condense:88` |
| 11b | `exports-2026-12-01:58` | `exports-2026-12-01:114` |
| 12b | `parcours-5-monter-ton-cours-2026-11-09:425` | `parcours-5-monter-ton-cours-2026-11-09:123` |
| 13a | `pages-sans-doublons-2026-11-07:109` | `pages-sans-doublons-2026-11-07:115` |
| 13b | `lot4-gabarit-algo-cartes:92` | `lot4-gabarit-algo-cartes:124` |
| 14b | `parcours-6-donnees-a-l-abri-2026-11-09:508` | délai de l’essai (30 s) |
| 15b | `nous-faisons-evaluer-2026-11-20:37` | délai de l’essai (300 s) |
| 16b | `je-regarde-cibles-2026-11-23:125` | `deux-temps-de-banc.js:157` |
| 16b | `tableau-de-notation-1:588` | `tableau-de-notation-1:527` |
| 17b | `entree-demo-2026-11-30:159` | `entree-demo-2026-11-30:125` |
| 17b | `entree-demo-2026-11-30:272` | `entree-demo-2026-11-30:125` |
| 17b | `parcours-fleches-2026-11-10:425` | `releve-bulle.js:216` |
| 18a | `palette-evaluation-un-defilement-1214:195` | `palette-evaluation-un-defilement-1214:224` |
| 18a | `seuils-une-source:30` | `seuils-une-source:47` |
| 18b | `tableau-notation-note-chiffree-2026-12-20:134` | `tableau-notation-note-chiffree-2026-12-20:150` |
| 19b | `je-regarde-donnees-2026-11-22:84` | `deux-temps-de-banc.js:157` |
| 19b | `je-regarde-donnees-2026-11-22:84` | `deux-temps-de-banc.js:157` |
| 20a | `codex-1281-lot-a-demo-et-ouverture:399` | `deux-temps-de-banc.js:157` |
| 20a | `evaluation-lot-2026-11-27:191` | `evaluation-lot-2026-11-27:185` |

Huit tombent à `deux-temps-de-banc.js:157` (mise en place, #1344). Je n'ai pas comparé les 33 un à un aux rapports précédents. `reserve-hors-ligne-lot-a` s'est figé 180 s à `:234`, et non à `:190` comme annoncé au point (h) ; `lot-b:336` est vert du premier coup.

### 0.6 Mémoire et durées

| Demi | Fin | Durée | Verts / second essai / rouges / sautés | Mémoire libre |
|---|---|---|---|---|
| 1a | 16 h 30 | 533 s | 78 / 1 / 2 / 1 | 85 → 73 % |
| 1b | 16 h 36 | 341 s | 81 / 4 / 0 / 1 | 73 → 67 % |
| 2a | 16 h 44 | 457 s | 98 / 1 / 2 / 1 | 67 → 64 % |
| 2b | 16 h 47 | 189 s | 55 / 0 / 0 / 3 | 64 → 64 % |
| 3a | 16 h 54 | 404 s | 79 / 1 / 0 / 0 | 64 → 60 % |
| 3b | 16 h 58 | 153 s | 48 / 1 / 0 / 0 | 60 → 58 % |
| 4a | 18 h 26 | 313 s | 81 / 0 / 0 / 0 | 89 → 86 % |
| 4b | 18 h 28 | 130 s | 35 / 0 / 0 / 1 | 86 → 86 % |
| 5a | 18 h 30 | 134 s | 45 / 0 / 0 / 0 | 86 → 86 % |
| 5b | 18 h 35 | 286 s | 63 / 1 / 0 / 0 | 86 → 86 % |
| 6a | 18 h 40 | 306 s | 53 / 0 / 1 / 0 | 86 → 86 % |
| 6b | 18 h 42 | 107 s | 52 / 0 / 0 / 0 | 85 → 86 % |
| 7a | 18 h 45 | 159 s | 51 / 2 / 0 / 0 | 86 → 86 % |
| 7b | 18 h 48 | 174 s | 54 / 0 / 0 / 1 | 86 → 86 % |
| 8a | 18 h 50 | 140 s | 51 / 0 / 0 / 0 | 86 → 86 % |
| 8b | 18 h 54 | 239 s | 68 / 1 / 1 / 1 | 85 → 86 % |
| 9a | 18 h 56 | 104 s | 29 / 0 / 4 / 0 | 86 → 86 % |
| 9b | 19 h 01 | 295 s | 78 / 0 / 0 / 1 | 86 → 86 % |
| 10a | 19 h 04 | 216 s | 67 / 1 / 1 / 1 | 85 → 86 % |
| 10b | 19 h 10 | 297 s | 96 / 1 / 0 / 1 | 86 → 86 % |
| 11a | 19 h 13 | 215 s | 54 / 1 / 1 / 1 | 85 → 86 % |
| 11b | 19 h 20 | 359 s | 72 / 1 / 0 / 0 | 84 → 86 % |
| 12a | 19 h 25 | 257 s | 62 / 0 / 0 / 1 | 84 → 84 % |
| 12b | 19 h 29 | 264 s | 38 / 1 / 1 / 0 | 85 → 85 % |
| 13a | 19 h 48 | 184 s | 43 / 1 / 0 / 5 | 81 → 84 % |
| 13b | 19 h 52 | 237 s | 56 / 1 / 0 / 1 | 84 → 84 % |
| 14a | 19 h 56 | 215 s | 66 / 0 / 1 / 4 | 83 → 83 % |
| 14b | 19 h 59 | 221 s | 81 / 1 / 0 / 10 | 83 → 82 % |
| 15a | 20 h 02 | 172 s | 75 / 0 / 1 / 2 | 82 → 81 % |
| 15b | 20 h 14 | 718 s | 76 / 1 / 0 / 4 | 81 → 75 % |
| 16a | 20 h 18 | 181 s | 47 / 0 / 0 / 0 | 75 → 81 % |
| 16b | 20 h 22 | 255 s | 82 / 2 / 1 / 17 | 81 → 82 % |
| 17a | 20 h 28 | 391 s | 82 / 0 / 1 / 2 | 81 → 82 % |
| 17b | 20 h 38 | 591 s | 66 / 3 / 4 / 5 | 81 → 81 % |
| 18a | 20 h 42 | 210 s | 106 / 2 / 1 / 7 | 81 → 81 % |
| 18b | 20 h 46 | 220 s | 67 / 1 / 0 / 2 | 81 → 81 % |
| 19a | 20 h 49 | 175 s | 81 / 0 / 0 / 1 | 82 → 82 % |
| 19b | 20 h 53 | 225 s | 60 / 2 / 0 / 2 | 82 → 82 % |
| 20a | 20 h 58 | 301 s | 81 / 2 / 0 / 9 | 81 → 82 % |
| 20b | 21 h 03 | 301 s | 70 / 0 / 0 / 1 | 82 → 82 % |

Après le second redémarrage, la mémoire n'est jamais descendue sous 74 %. Avant, elle était passée de 85 à 58 % en six demi-morceaux. Cause de cet écart non établie. La garde n'a jamais été forcée.

15b a joué détaché (il dépasse les dix minutes de l'outil), seul, et j'ai attendu sa fin.

### 0.7 Points d'attention du mandat

(a) Aucun écart de note ni de niveau. (b) Aucune erreur de page ne nomme un nom retiré. (c) Les bancs du tableau de notation sont verts, dont le banc neuf du menu ; deux essais y sont verts au second essai, sur des mesures de mise en page. (d) `codex-fusion-presences-1395` est vert. (g) Des instables ajoutés à la liste du § 0.5 de la 1.308.0, seul `nous-faisons-evaluer:37` est rouge puis vert ; `bulle-fixe:28` est rouge aux deux essais ; les autres sont verts au premier, dont les quatre mesurés le 28 déc. sous Linux. (i) Aucun rouge sur `toBeFocused`.

### 0.8 Délégation (règle 18)

Rien appliqué : ni entrée à la base, ni retouche de banc. Les lectures du § 0.2 et du § 0.3 sont des propositions.

### 0.9 À inscrire au suivi (non fait par cette session)

- `parcours-5-monter-ton-cours:216`, ligne 178 : accorder le banc (attendre la place stable de la poignée, ligne 363).
- Même banc, ligne 123 (`:216` et `:425`) : le titre du bloc neuf perd ou ne prend pas le focus, sur `main` aussi. Cause non cherchée.
- `bulle-fixe:28` : rouge 4 fois sur 8 sur `main` ; à corriger ou à inscrire aux intermittents.

### 0.10 Non fait

- Aucun troisième passage : 11a et 12b ont été rejoués une seule fois chacun.
- Les 33 instables n'ont pas été rejoués seuls. Rien inscrit au BACKLOG.
- Safari, l'iPad.
- L'arbre de base `../labo-codex-base` est retiré. `../labo-codex-1.309.0` reste en place. Les sondes ont été retirées des arbres ; les journaux et les rapports de 11a et 12b sont dans `~/Library/Caches/labo-codex-verdict/assemblage-1.309.0/`.

## A. Ouverture et six premiers demi-morceaux (16 h 09 à 17 h 10) : suspendus par la garde de mémoire

Écrit le 28 déc. 2026, 17 h 10 (heure du Mac), par la session de Claude Code du Mac. Mandat : `plans de travail/MANDAT-2026-12-28-assemblage-1.309.0.md`.

**Aucun verdict n'est rendu, aucun jeton n'est écrit : la 1.309.0 ne peut pas être mise en ligne sur la foi de ce rapport.** Arrêt après 3b : mémoire libre à 58 %, encore à 58 % après dix minutes d'attente. Six demi-morceaux joués : 439 verts, 8 verts au second essai, 4 rouges connus, 6 sautés.

Rien n'est poussé sur `main` ni sur la branche d'assemblage. Ce rapport est sur `claude/project-thread-z234a5`, partie du sommet `c66fa009e`.

### A.1 Ouverture

| Mesure | Valeur |
|---|---|
| Sommet de `assemblage/1.309.0-2026-12-28` | `c66fa009e`, celui du lancement |
| `origin/main` | `0be15be5a`, celui du lancement, ancêtre du sommet |
| Node | 24.18.0 |
| Dernier redémarrage | 28 déc., 16 h 08 min 25 s |
| Mémoire libre | 85 à 87 % |
| Charge | 97 au démarrage, attendue jusqu'à 7,7 (16 h 13) |
| Alimentation | secteur |
| Autre vérification en cours | aucune |

Arbre `../labo-codex-1.309.0` créé, `npm ci` fait (build 1228-1525). État du verdict précédent rangé sous `pw-morceaux-1.308.0-db60b932f`, rien d'effacé. L'arbre `../labo-codex-1.308.0` n'existait plus.

### A.2 Vitest

16 853 verts sur 16 853, 1 212 fichiers, 58 s.

### A.3 Bancs du point 3

Les dix bancs sont dans le plan (592 bancs) ; `rapprochement-criteres-1322` n'y est plus.

| Passage | Bancs | Résultat |
|---|---|---|
| 16 h 16 | les trois bancs neufs | 10 verts, du premier coup |
| 16 h 17 à 16 h 21 | les sept bancs touchés | 104 verts, 10 sautés, 2 verts au second essai |

Les deux instables :

- `tableau-de-notation-1:588`, ligne 527 : `Cannot read properties of null (reading 'x')`, la boîte d'un titre de colonne n'a pas été rendue. Les verdicts de la 1.296.0 à la 1.305.0 relèvent un instable à `:575`, ligne 514. Le banc a changé dans cette version ; je n'ai pas vérifié que c'est la même instruction décalée.
- `tableau-notation-note-chiffree-2026-12-20:134`, ligne 150 : « le cadre défile lui-même ». Même instruction que l'instable de la 1.308.0 (`:132`, ligne 148 de `main`).

### A.4 Verdict : six demi-morceaux, puis la garde

Commande directe pour chacun, une seule suite à la fois, au premier plan, garde vérifiée avant chaque départ (charge ≤ 6, mémoire ≥ 60 %, aucun reste).

| Demi | Fin | Durée | Verts / second essai / rouges / sautés | Mémoire libre | Compresseur |
|---|---|---|---|---|---|
| 1a | 16 h 30 | 532 s | 78 / 1 / 2 / 1 | 85 → 73 % | 0,8 → 2,7 Go |
| 1b | 16 h 36 | 341 s | 81 / 4 / 0 / 1 | 73 → 67 % | 2,7 → 3,2 Go |
| 2a | 16 h 44 | 457 s | 98 / 1 / 2 / 1 | 67 → 64 % | 3,2 → 4,2 Go |
| 2b | 16 h 47 | 189 s | 55 / 0 / 0 / 3 | 64 → 64 % | 4,2 → 4,2 Go |
| 3a | 16 h 54 | 404 s | 79 / 1 / 0 / 0 | 64 → 60 % | 4,2 → 4,8 Go |
| 3b | 16 h 58 | 153 s | 48 / 1 / 0 / 0 | 60 → 58 % | 4,8 → 5,1 Go |

#### A.4.1 Les quatre rouges, tous connus

| Demi | Essai | Instruction | Référence |
|---|---|---|---|
| 1a | `je-regarde-lire-ta-classe-2026-11-22:62` (deux formats) | `deux-temps-de-banc.js:88`, aux deux essais | même ligne au verdict de la 1.307.0 |
| 2a | `je-regarde-recevoir-2026-11-17:106` (deux formats) | `recevoir-modele-de-banc.js:183`, aux deux essais | même ligne aux verdicts de la 1.307.0 et de la 1.308.0 |

#### A.4.2 Les huit verts au second essai

| Demi | Essai | Premier essai | Déjà relevé |
|---|---|---|---|
| 1a | `deux-temps-modelisation-2026-11-12:389` | `deux-temps-de-banc.js:157` | mise en place, #1344 ; cet essai-là pas retrouvé dans les rapports du 26 au 28 déc. |
| 1b | `carte-aide-materiel-2026-11-13:579` | `classe-de-banc.js:124` | même ligne, 1.300.0, 1.303.0, 1.304.0 |
| 1b | `hors-ligne-lot-1-codex-plus-recent:179` | `deux-temps-de-banc.js:157` | #1344 ; ce banc y tombe souvent, cet essai-là pas retrouvé |
| 1b | `hors-ligne-lot-1-codex-plus-recent:207` | `deux-temps-de-banc.js:157` | même ligne, 1.304.0 |
| 1b | `palette-retroaction-compacte:240` | :252, délai de 8 s | même ligne, 1.303.0 à 1.308.0 |
| 2a | `copie-demo-bibliotheque-31-oct:51` | :110 | même ligne, 1.303.0 à 1.308.0 |
| 3a | `reserve-hors-ligne-lot-a:234` | délai de 180 s | **pas cet essai-là** : le mandat annonce `:190`, vert ici |
| 3b | `evaluer-868-avec-ou-sans-copie:212` | :227 | même ligne, 1.300.0 à 1.308.0 |

#### A.4.3 La garde

Relevé minute par minute de 16 h 58 à 17 h 07, aucun navigateur de banc ouvert, charge autour de 2 : 58 % à chaque relevé. Compresseur : 5,06 Go occupés au départ, 5,04 à la fin ; 46 Go de pages stockées. Aucun fichier d'échange.

Ce que la mesure montre et ne montre pas :

- **Fait.** La mémoire a baissé dès 1a (12 points), sans essai figé dans ce demi-morceau. Les figés de `reserve-hors-ligne` n'expliquent donc pas tout.
- **Fait.** Les processus les plus compressés n'en portent qu'une petite part : la machine virtuelle ouverte depuis le démarrage (843 Mo), `mediaanalysisd` (265 Mo), `WindowServer` (169 Mo). Le reste n'est attribué à aucun processus de la liste.
- **Fait.** `mediaanalysisd` (analyse des photos par macOS) était le plus gros programme en mémoire à 16 h 36 (869 Mo).
- **Non établi.** La cause. Au verdict de la 1.308.0, la mémoire était remontée seule de 64 à 82 % pendant 4b ; rien ne dit que ce serait le cas ici, et la garde ne se force pas.

### A.5 Points d'attention du mandat

Dans ce qui a été joué : (a) aucun écart de note ni de niveau ; (b) aucune erreur de page nommant un nom retiré ; (c) les bancs du tableau de notation du point 3 sont verts, dont le banc neuf du menu ; (d) `codex-fusion-presences-1395` est vert ; (i) aucun rouge sur `toBeFocused`.

### A.6 Délégation (règle 18)

Aucun cas : aucun rouge hors base, aucune retouche de banc.

### A.7 Pour reprendre

- État du verdict : `~/Library/Caches/labo-codex-verdict/pw-morceaux/` (sha `c66fa009e`, 6 passages reçus, à jouer : 4a à 20b). Il survit à un redémarrage et se reprend tant que le sommet ne change pas.
- Relevés et scripts : `~/Library/Caches/labo-codex-verdict/assemblage-1.309.0/`.
- Il faut un redémarrage du Mac, puis la reprise à 4a (`suite.sh 4a 4b`). Les 34 demi-morceaux restants ont pris 2 h 36 au verdict de la 1.308.0.
- Si le sommet change, tout repart de zéro.

### A.8 Non fait

- 34 demi-morceaux sur 40, `juger`, le jeton.
- Aucun instable rejoué seul, aucun rejeu sur `main`.
- Safari, l'iPad.
