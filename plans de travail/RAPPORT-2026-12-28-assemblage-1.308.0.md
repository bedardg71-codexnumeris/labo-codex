# Rapport : verdict WebKit de la 1.308.0 — VERT sur `db60b932f` (jeton écrit)

Mis à jour le 28 déc. 2026, 11 h 45 (heure du Mac), par la session de Claude Code du Mac. Mandat : `plans de travail/MANDAT-2026-12-27-assemblage-1.308.0.md`, dans sa version du sommet `db60b932f`.

**Le verdict est rendu : jeton `db60b932`, code 0.** 2 675 essais en 20 morceaux (40 demi-morceaux, tous joués une seule fois) : 2 630 verts, 26 verts au second essai, 19 rouges, 86 sautés. Les 19 rouges sont connus à la base (`juger` : « nouveaux : [] », « nonJouees : [] »). Aucun rouge neuf.

Rien n'est poussé sur `main` ni sur la branche d'assemblage, aucune fusion, aucune mise en ligne depuis ce Mac. Ce rapport est sur `claude/project-thread-ugevjs`, partie de `50235d036` ; le sommet jugé `db60b932f` n'y est pas fusionné, il est sur la branche d'assemblage, qui n'a reçu aucun commit de cette session.

Ce que je tiens du mandat et de la consigne du fil d'assemblage, pas d'un message de Grégoire reçu dans ma session : l'ajout de la demande 328 à la version, et l'approbation de la mise en ligne.

La partie A, plus bas, garde la trace du premier passage du matin sur `50235d036`, suspendu par la garde de mémoire.

## 0. Second passage, de zéro, sur `db60b932f` (28 déc., 8 h 19 à 11 h 37) : le verdict

### 0.1 Ouverture

| Mesure | Valeur |
|---|---|
| Sommet de `assemblage/1.308.0-2026-12-27` | `db60b932f`, celui du lancement |
| `origin/main` | `b79da0aaa`, celui du lancement, ancêtre du sommet ; `BACKLOG.md` seul depuis `c7073bd46` |
| Écart `50235d036..db60b932f` | `index.html`, `js/init-inline.js`, `js/main.js`, `version.js`, `version.json`, `tests/integration/trimestre-clos-entete-et-bandeau-2026-12-28.spec.js`, le mandat, `BACKLOG.md` |
| Node | 24.18.0 |
| Dernier redémarrage | 28 déc., 8 h 18 min 24 s |
| Mémoire libre | 88 % |
| Compresseur | 37 190 pages stockées, 14 451 occupées (0,2 Go) |
| Charge | 172 au démarrage, attendue jusqu'à 5,5 (8 h 24) |
| Alimentation | secteur |
| Autre vérification en cours | aucune |

Arbre `../labo-codex-1.308.0` avancé par `git merge --ff-only` (build 1228-0735) ; `npm ci` non refait, `tests/package*.json` inchangés. État du passage suspendu rangé sous `pw-morceaux-1.308.0-50235d036`, ses relevés sous `assemblage-1.308.0/passage-1/` ; rien d'effacé.

### 0.2 Vitest

16 780 verts sur 16 780, 1 207 fichiers.

### 0.3 Point 3 : les six bancs du trimestre clos

27 verts sur 27, aucune reprise, aucun sauté. `trimestre-clos-entete-et-bandeau-2026-12-28` (banc neuf), `1140-trimestre-clos-au-clavier`, `clore-definitivement-2026-12-24` : 12 verts. `detruire-dossier-trimestre-clos-2026-12-25`, `portrait-trimestres-clos-2026-12-24`, `bulle-et-bandeau-2026-11-23` : 15 verts. Les six sont dans le plan (590 bancs : 12a, 9a, 3a, 14b, 10b, 9a). Les vingt bancs du matin n'ont pas été rejoués ici ; le verdict les contient.

### 0.4 Les 19 rouges, tous à la base

| Demi | Essai | Instruction | Au verdict de la 1.307.0 |
|---|---|---|---|
| 4a | `perspective-coins-2026-11-17:81` | :155 | même ligne |
| 7a | `pied-de-page-et-assistance-2026-11-10:42` (quatre formats) | :53 (#1354) | même ligne |
| 8b | `aide-lot-2c-bis-1152:38` | :52 | même ligne |
| 12a | `groupe-nomme-son-cours-872b:22` | :202 | même ligne |
| 13a | `lot-a-anonymisation-enregistre:416` | :437 | même ligne |
| 14b | `parcours-8-commentaires-2026-11-09:623` | :237 | même ligne |
| 15a | `profil-942-lecon-manquee:122` | :212 | même ligne |
| 15b | `je-regarde-commentaires-2026-11-22:79` (deux formats) | `deux-temps-de-banc.js:88`, deux fois | même ligne |
| 15b | `nous-faisons-recevoir-2026-11-19:130`, 1180 × 820 | `classe-de-banc.js:77`, deux fois | même ligne |
| 15b | `nous-faisons-recevoir-2026-11-19:130`, 820 × 1180 | délai de 480 s épuisé, puis `classe-de-banc.js:77` | :77 ; le délai épuisé au premier essai est relevé au verdict de la 1.300.0 |
| 18a | `accueil-epure-2026-11-07:166` | :168 (#1354) | même ligne |
| 19b | `je-regarde-lire-ta-classe-2026-11-22:62`, 1180 × 820 | `deux-temps-de-banc.js:157` puis `trois-modeles-de-banc.js:45` | :88 deux fois ; voir la nuance |
| 19b | `je-regarde-lire-ta-classe-2026-11-22:62`, 820 × 1180 | `trois-modeles-de-banc.js:45` puis `deux-temps-de-banc.js:88` | :88 deux fois ; 45 puis 88 aux verdicts de la 1.300.0 et de la 1.301.0 |
| 20b | `je-regarde-recevoir-2026-11-17:106` (deux formats) | `recevoir-modele-de-banc.js:183` | même ligne |

**La nuance, dite pour qu'elle se relise.** `je-regarde-lire-ta-classe:62` à 1180 × 820 ne tombe à la ligne 88 à aucun de ses deux essais. Ses deux instructions sont déjà relevées pour ce même essai : `deux-temps-de-banc.js:157` (mise en place, #1344) au verdict de la 1.305.0, `trois-modeles-de-banc.js:45` (délai de 20 s) à ceux de la 1.300.0 et de la 1.301.0. L'essai est à la base sous la « famille A » (le WebKit du banc ne range pas une copie). Je l'ai lu comme connu et je ne l'ai pas rejoué sur `main`. C'est ma lecture, pas une mesure.

`juger` range en « réparées » quatre essais rouges à la base et verts ici, les mêmes qu'au verdict de la 1.307.0 : `carte-aide-materiel-2026-11-13` (I1, 1180 × 820), `demo-deja-ouverte-troisieme-groupe-2026-11-23` (deux formats), `nous-faisons-evaluer-2026-11-20` (1180 × 820).

### 0.5 Les 26 verts au second essai

| Demi | Essai | Premier essai |
|---|---|---|
| 1a | `tampons-observation-lot-2-observer:194` | délai de 30 s ; pareil au passage du matin |
| 1b | `evaluer-868-avec-ou-sans-copie:212` | :227, connu |
| 2a | `reserve-hors-ligne-lot-a:190` | délai de 180 s ; pareil au passage du matin |
| 3a | `reserve-hors-ligne-lot-b:336` | délai de 180 s ; pareil au passage du matin |
| 3b | `standards-sans-portfolio-lot-2:55` | délai de 30 s ; pareil au passage du matin |
| 5a | `temoin-enregistrement-lot-b:462` | :489, connu |
| 6a | `texte-troue-badges-dans-la-phrase:60` | :139, connu |
| 7b | `registre-longitudinal-915:368` | :424 |
| 8b | `parcours-2-ma-classe-2026-11-09:236` | :214, connu |
| 9a | `grilles-sous-criteres-condense:53` | :88, connu |
| 9b | `exports-2026-12-01:58` | :114, connu |
| 10b | `parcours-5-monter-ton-cours-2026-11-09:425` | :123, point (f) |
| 11a | `pages-sans-doublons-2026-11-07:109` | :115 |
| 15b | `entree-demo-2026-11-30:159` (deux formats) | :125, connu |
| 15b | `parcours-fleches-2026-11-10:425` | `releve-bulle.js:216` |
| 16a | `palette-evaluation-un-defilement-1214:195` | :224 |
| 16b | `tableau-notation-note-chiffree-2026-12-20:132` | :148 |
| 17a | `seuils-une-source:30` | :47 |
| 17b | `je-regarde-donnees-2026-11-22:84` | `deux-temps-de-banc.js:157` (#1344) |
| 18a | `evaluation-lot-2026-11-27:191` | :185 |
| 18b | `je-regarde-evaluer-2026-11-18:338` | `deux-temps-de-banc.js:157` (#1344) |
| 19a | `codex-1281-lot-a-demo-et-ouverture:277` | `deux-temps-de-banc.js:192` |
| 19a | `palette-retroaction-compacte:240` | :252, délai de 8 s |
| 19b | `deux-temps-modelisation-2026-11-12:329` | `deux-temps-de-banc.js:157` (#1344) |
| 20b | `copie-demo-bibliotheque-31-oct:51` | :110 |

« Connu » : retrouvé à la même ligne dans les rapports de la 1.305.0 ou de la 1.307.0. Les autres n'ont pas été comparés un à un. Aucun des instables nommés au mandat n'est rouge aux deux essais : `bulle-fixe:28`, `lot-i-bis:252`, `hors-ligne-lot-1:92`, `nous-faisons-evaluer:37`, `critere-algorithmique-palette:169` et `bareme-3-evaluer:274` sont verts au premier essai.

### 0.6 Un fait reproduit deux fois : les essais figés de `reserve-hors-ligne`

Aux deux passages (le matin sur `50235d036`, puis ici sur un Mac tout juste redémarré), `reserve-hors-ligne-lot-a:190` (2a) et `reserve-hors-ligne-lot-b:336` (3a) épuisent leur délai de 180 s au premier essai et sont verts au second. Ce sont les deux demi-morceaux qui coûtent de la mémoire : 4 points, puis 13, avec 2 Go de plus au compresseur. Au verdict de la 1.307.0, juste après le redémarrage de 2 h 33, 2a durait 275 s et 3a 345 s, sans essai figé. Ce n'est donc pas l'état du Mac. Cause non établie : cette version, ou le plan décalé par les trois bancs de plus. Je n'ai rien rejoué pour le départager.

Issue : inscrire et continuer. Je ne l'ai pas inscrit au BACKLOG (seul ce rapport change) ; à inscrire par le fil d'assemblage si Grégoire le veut.

### 0.7 Mémoire et durées

85 % au départ du verdict, creux à 64 % après 4a, 82 % après 4b (le compresseur est passé de 4,3 à 1,2 Go pendant ce demi-morceau, sans intervention), puis 80 à 84 % jusqu'à la fin ; 81 % au jeton. La garde (60 %) n'a pas été atteinte ni forcée.

| Demi | Fin | Durée | Verts / second essai / rouges / sautés | Mémoire libre |
|---|---|---|---|---|
| 1a | 8 h 32 | 180 s | 72 / 1 / 0 / 0 | 85 → 85 % |
| 1b | 8 h 34 | 133 s | 55 / 1 / 0 / 1 | 85 → 85 % |
| 2a | 8 h 42 | 475 s | 80 / 1 / 0 / 0 | 85 → 81 % |
| 2b | 8 h 44 | 140 s | 38 / 0 / 0 / 0 | 81 → 79 % |
| 3a | 8 h 53 | 496 s | 66 / 1 / 0 / 0 | 79 → 66 % |
| 3b | 8 h 59 | 350 s | 66 / 1 / 0 / 1 | 66 → 65 % |
| 4a | 9 h 04 | 305 s | 52 / 0 / 1 / 0 | 65 → 64 % |
| 4b | 9 h 06 | 97 s | 47 / 0 / 0 / 0 | 64 → 82 % |
| 5a | 9 h 09 | 157 s | 58 / 1 / 0 / 0 | 83 → 83 % |
| 5b | 9 h 12 | 177 s | 62 / 0 / 0 / 1 | 82 → 84 % |
| 6a | 9 h 14 | 156 s | 46 / 1 / 0 / 0 | 84 → 83 % |
| 6b | 9 h 17 | 180 s | 60 / 0 / 0 / 0 | 82 → 83 % |
| 7a | 9 h 19 | 113 s | 30 / 0 / 4 / 0 | 83 → 84 % |
| 7b | 9 h 24 | 255 s | 60 / 1 / 0 / 2 | 81 → 81 % |
| 8a | 9 h 27 | 180 s | 56 / 0 / 0 / 1 | 80 → 81 % |
| 8b | 9 h 33 | 392 s | 118 / 1 / 1 / 1 | 80 → 81 % |
| 9a | 9 h 37 | 197 s | 58 / 1 / 0 / 1 | 81 → 81 % |
| 9b | 9 h 42 | 318 s | 59 / 1 / 0 / 0 | 81 → 81 % |
| 10a | 9 h 45 | 149 s | 59 / 0 / 0 / 1 | 80 → 81 % |
| 10b | 9 h 49 | 246 s | 55 / 1 / 0 / 0 | 81 → 81 % |
| 11a | 9 h 53 | 227 s | 47 / 1 / 0 / 5 | 80 → 82 % |
| 11b | 9 h 56 | 195 s | 42 / 0 / 0 / 0 | 81 → 82 % |
| 12a | 10 h 00 | 256 s | 71 / 0 / 1 / 4 | 82 → 82 % |
| 12b | 10 h 03 | 171 s | 62 / 0 / 0 / 6 | 82 → 82 % |
| 13a | 10 h 07 | 193 s | 64 / 0 / 1 / 2 | 82 → 81 % |
| 13b | 10 h 14 | 416 s | 86 / 0 / 0 / 8 | 81 → 81 % |
| 14a | 10 h 17 | 196 s | 64 / 0 / 0 / 0 | 82 → 81 % |
| 14b | 10 h 21 | 215 s | 67 / 0 / 1 / 7 | 82 → 82 % |
| 15a | 10 h 27 | 375 s | 73 / 0 / 1 / 2 | 80 → 81 % |
| 15b | 10 h 45 | 1 082 s | 89 / 3 / 4 / 15 | 81 → 81 % |
| 16a | 10 h 48 | 188 s | 68 / 1 / 0 / 1 | 81 → 80 % |
| 16b | 10 h 52 | 227 s | 59 / 1 / 0 / 1 | 81 → 81 % |
| 17a | 10 h 56 | 223 s | 122 / 1 / 0 / 1 | 81 → 81 % |
| 17b | 10 h 58 | 132 s | 51 / 1 / 0 / 2 | 81 → 81 % |
| 18a | 11 h 02 | 228 s | 72 / 1 / 1 / 11 | 81 → 82 % |
| 18b | 11 h 08 | 335 s | 88 / 1 / 0 / 2 | 82 → 81 % |
| 19a | 11 h 14 | 344 s | 83 / 2 / 0 / 4 | 81 → 82 % |
| 19b | 11 h 23 | 548 s | 80 / 1 / 2 / 2 | 82 → 81 % |
| 20a | 11 h 27 | 221 s | 60 / 0 / 0 / 3 | 81 → 81 % |
| 20b | 11 h 35 | 493 s | 85 / 1 / 2 / 1 | 81 → 81 % |

Deux commandes ont dépassé les dix minutes de l'outil et fini en arrière-plan (3a, enchaîné par erreur derrière 2b dans la même commande ; 15b, 18 minutes à lui seul) : je n'ai rien lancé avant leur fin, une seule suite a tourné à la fois.

### 0.8 Points d'attention du mandat

(a) Aucun écart de note ni de niveau. (b) Aucune erreur de page ne nomme un nom retiré. (c) Tableau blanc : `tableau-blanc-rangement` vert en 13b, aucun document perdu ni mal rangé, aucune carte de l'accueil perdue. (h) Aucun banc à accorder.

### 0.9 Délégation (règle 18)

Aucun cas : aucun rouge hors base, aucune entrée à la base, aucune retouche de banc.

### 0.10 Non fait

- Aucun rejeu sur `main` (aucun rouge neuf ne le demandait).
- Les instables n'ont pas été rejoués seuls, ni tous comparés aux rapports précédents.
- Rien inscrit au BACKLOG pour § 0.6.
- Safari, l'iPad, le Pencil réel.
- L'arbre `../labo-codex-1.308.0` reste en place jusqu'à la mise en ligne ; aucun arbre de base n'a été créé.

## A. Premier passage, sur `50235d036` (28 déc., 5 h 50 à 6 h 51) : suspendu par la garde de mémoire

Aucun verdict rendu à ce passage. Arrêt après 3b : mémoire libre à 58 %, 61 % après dix minutes d'attente, compresseur à 4,6 Go. Six demi-morceaux sans rouge. Les § A.6 et A.7 sont périmés par le § 0.

### A.1 Ouverture (5 h 50)

| Mesure | Valeur |
|---|---|
| Sommet de `assemblage/1.308.0-2026-12-27` | `50235d036`, celui du lancement |
| `origin/main` | `c7073bd46`, celui du lancement, ancêtre du sommet |
| Node | 24.18.0 |
| Mémoire libre | 85 % |
| Compresseur | 134 344 pages stockées, 50 437 occupées (0,8 Go) |
| Charge | 1,87 / 2,07 / 2,38 |
| Dernier redémarrage | 28 déc., 2 h 33 min 21 s |
| Alimentation | secteur |
| Autre vérification en cours | aucune |

Arbre à part `../labo-codex-1.308.0`, branche locale du même nom, `npm ci` fait (build 1228-0019). État du verdict précédent rangé sous `pw-morceaux-1.307.0-57d4efa28`. Entre le redémarrage et cette ouverture, le Mac a joué le verdict complet de la 1.307.0 (2 h 39 à 5 h 36), fini à 81 %.

### A.2 Vitest

16 780 verts sur 16 780, 1 207 fichiers, 55 s.

### A.3 Bancs du point 3, sous WebKit, sur `50235d036`

Les deux bancs neufs et les dix-huit bancs touchés sont verts. Aucun rouge hors base. Les vingt bancs sont dans le plan des morceaux (589 bancs).

| Passage | Bancs | Résultat |
|---|---|---|
| 5 h 53 | `tableau-blanc-rangement`, `onglet-animation-2026-12-27`, `accueil-tes-outils-2026-12-27`, `animation-equipes-1039`, `codex-1014-codex-complet` | 43 verts, 6 sautés, 1 vert au second essai |
| 5 h 55 | `depistage-dans-suivi-1381`, `en-tete-epure-2026-11-07`, `menu-demo-2026-11-16`, `modelisation-annoter-le-document-1380`, `modelisation-jumelle-d-annoter`, `navigation-animation-rythme-1237`, `pages-sans-emboitement-2026-11-07` | 35 verts, 13 sautés |
| 5 h 58 | les six bancs `ortho-*` | 21 verts |
| 5 h 59 | `parcours-1-et-2-2026-11-08`, `vue-simple`, `accueil-epure-2026-11-07` | 74 verts, 7 sautés, 1 vert au second essai, 1 rouge connu |
| 6 h 03 | `tableau-blanc-rangement`, rejoué seul | 15 verts, 4 sautés |
| 6 h 04 | `vue-simple`, rejoué seul | 61 verts |

Trois faits :

- `tableau-blanc-rangement:119` (banc neuf, « `calendrierComplet` resté sans préfixe ») : rouge puis vert. L'instruction qui échoue est l'attente du démarrage de l'application (`harness/attendre-application.js:25`, 30 s dépassées dans `beforeEach`), pas une vérification de document ni de rangement. Le passage partait une minute après Vitest (charge 5,5). Rejoué seul : vert.
- `vue-simple:1876` : rouge puis vert, `page.goto` dépassé à 30 s (`vue-simple.spec.js:52`), avant toute vérification. Rejoué seul : vert.
- `accueil-epure-2026-11-07:166` « pied de page » : rouge aux deux essais à la ligne 168 (`null is not an object`, `.accueil-pied-application` absent). Rouge connu de la base (#1354), même instruction qu'au verdict de la 1.307.0. `en-tete-epure` est vert.

`vue-simple` : seul `vue-simple.spec.js` a été joué ici ; `vue-simple-points`, `vue-simple-trois-familles` et `vue-simple-modeles-actuels-epingles` attendent leurs morceaux (5b, 6b, 4b).

Pendant ces passages, `corespotlightd` (Spotlight) indexait le nouvel arbre (258 % d'un cœur relevé à 6 h 12, retombé à 1 % ensuite). Hypothèse, non mesurée : les deux dépassements de démarrage viennent de là.

### A.4 Verdict : six demi-morceaux, puis la garde

Commande directe pour chacun, au premier plan, garde vérifiée avant chaque départ (charge ≤ 6, mémoire ≥ 60 %, aucun reste).

| Demi | Fin | Durée | Résultat | Mémoire libre | Compresseur |
|---|---|---|---|---|---|
| 1a | 6 h 10 | 180 s | 72 verts, 1 instable | 82 → 82 % | 1,2 → 1,3 Go |
| 1b | 6 h 12 | 145 s | 57 verts, 1 sauté, 1 instable | 83 → 83 % | 1,3 → 1,3 Go |
| 2a | 6 h 20 | 472 s | 80 verts, 1 instable | 83 → 78 % | 1,3 → 2,0 Go |
| 2b | 6 h 23 | 144 s | 37 verts | 78 → 77 % | 2,0 → 2,2 Go |
| 3a | 6 h 31 | 496 s | 66 verts, 1 instable | 77 → 62 % | 2,2 → 4,4 Go |
| 3b | 6 h 40 | 338 s | 64 verts, 1 sauté, 1 instable | 63 → 58 % | 4,4 → 4,8 Go |

Aucun rouge. Cinq essais verts au second essai :

| Demi | Essai | Premier essai |
|---|---|---|
| 1a | `tampons-observation-lot-2-observer:194` | délai de 30 s dépassé |
| 1b | `evaluer-868-avec-ou-sans-copie:212` | ligne 227, instable connu à la même ligne (1.300.0 à 1.307.0) |
| 2a | `reserve-hors-ligne-lot-a:190` | délai de 180 s dépassé |
| 3a | `reserve-hors-ligne-lot-b:336` | délai de 180 s dépassé |
| 3b | `standards-sans-portfolio-lot-2:55` | délai de 30 s dépassé |

Quatre de ces cinq sont des délais dépassés, sans instruction de vérification en cause. Les deux essais figés 180 s (2a, 3a) sont les deux passages qui ont coûté de la mémoire : 5 points, puis 15. Au verdict de la 1.307.0, trois heures plus tôt et juste après le redémarrage, 2a durait 275 s et 3a 345 s, sans perte de mémoire. Je n'ai pas comparé ces instables un à un aux rapports précédents, sauf `evaluer-868`.

**La garde (6 h 40).** 58 % après 3b. Relevé minute par minute, navigateurs fermés, aucun reste : 58-59 % jusqu'à 6 h 46, 61 % de 6 h 47 à 6 h 51 ; compresseur de 4,76 à 4,59 Go ; charge autour de 2. Je lis cela comme « pas remontée » : trois points, alors que 4a seul en coûte une dizaine d'après les mesures des 9 et 10 décembre. Je n'ai pas lancé 4a.

Aucun point d'attention du mandat n'a été touché : aucun écart de note ou de niveau, aucune erreur de page nommant un nom retiré, aucun document du tableau blanc perdu ou mal rangé dans ce qui a été joué.

### A.5 Délégation (règle 18)

Aucun cas : aucun rouge hors base, aucune retouche de banc.

### A.6 Pour reprendre

- État du verdict : `~/Library/Caches/labo-codex-verdict/pw-morceaux/` (sha `50235d036`, 6 passages, à jouer : 4a à 20b). Il survit à un redémarrage.
- Relevés et scripts : `~/Library/Caches/labo-codex-verdict/assemblage-1.308.0/` (`b3-*.log`, `v-*.out`, `morceau-*.txt`, `d.sh`, `p.sh`, `banc.sh`).
- Reprise : `assemblage-1.308.0/d.sh 4 a`, puis les suivants ; `node verdict-pas-a-pas.mjs ../labo-codex-1.308.0 juger 20` à la fin.
- La mémoire ne redescend pas sans redémarrage (mesure de ce matin, et des 4, 8, 9 et 10 décembre). Un redémarrage du Mac, puis la reprise à 4a : 34 demi-morceaux, environ 2 h 30.

### A.7 Non fait

- 34 demi-morceaux sur 40, `juger`, le jeton.
- Les instables n'ont pas été rejoués seuls.
- Safari, l'iPad, le Pencil réel.
