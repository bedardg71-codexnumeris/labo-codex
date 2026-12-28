# Rapport d'étape : verdict WebKit de la 1.308.0 — SUSPENDU par la garde de mémoire, 6 demi-morceaux sur 40, aucun rouge

Écrit le 28 déc. 2026, 6 h 55 (heure du Mac), par la session de Claude Code du Mac. Mandat : `plans de travail/MANDAT-2026-12-27-assemblage-1.308.0.md`.

**Aucun verdict n'est rendu, aucun jeton n'est écrit.** Le verdict s'est arrêté après 3b : la mémoire libre est passée sous la garde de 60 % (58 %), et dix minutes d'attente ne l'ont ramenée qu'à 61 %, le compresseur gardant 4,6 Go. Les six demi-morceaux joués (1a à 3b) sont sans rouge. L'état est gardé sur `50235d036` : il reprend à 4a, sans rien rejouer, tant que le sommet ne bouge pas.

Rien n'est poussé sur `main`, aucune fusion, aucune mise en ligne. Ce rapport est sur `claude/project-thread-ugevjs`, partie du sommet `50235d036` ; la branche d'assemblage n'a reçu aucun commit de cette session.

## 1. Ouverture (5 h 50)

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

## 2. Vitest

16 780 verts sur 16 780, 1 207 fichiers, 55 s.

## 3. Bancs du point 3, sous WebKit, sur `50235d036`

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

## 4. Verdict : six demi-morceaux, puis la garde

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

## 5. Délégation (règle 18)

Aucun cas : aucun rouge hors base, aucune retouche de banc.

## 6. Pour reprendre

- État du verdict : `~/Library/Caches/labo-codex-verdict/pw-morceaux/` (sha `50235d036`, 6 passages, à jouer : 4a à 20b). Il survit à un redémarrage.
- Relevés et scripts : `~/Library/Caches/labo-codex-verdict/assemblage-1.308.0/` (`b3-*.log`, `v-*.out`, `morceau-*.txt`, `d.sh`, `p.sh`, `banc.sh`).
- Reprise : `assemblage-1.308.0/d.sh 4 a`, puis les suivants ; `node verdict-pas-a-pas.mjs ../labo-codex-1.308.0 juger 20` à la fin.
- La mémoire ne redescend pas sans redémarrage (mesure de ce matin, et des 4, 8, 9 et 10 décembre). Un redémarrage du Mac, puis la reprise à 4a : 34 demi-morceaux, environ 2 h 30.

## 7. Non fait

- 34 demi-morceaux sur 40, `juger`, le jeton.
- Les instables n'ont pas été rejoués seuls.
- Safari, l'iPad, le Pencil réel.
