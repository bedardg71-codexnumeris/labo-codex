# Rapport : verdict WebKit de la 1.304.0 — VERT (code 0)

Écrit le 27 déc. 2026, 10 h (heure du Mac), par la session de Claude Code du Mac. Mandat : `plans de travail/MANDAT-2026-12-27-assemblage-1.304.0.md`. Remplace le rapport d'étape de 7 h 45 (`325fe8fa2`).

**`juger` rend le code 0 sur le sommet `c1054153e` : 2 629 essais en 20 morceaux, 2 575 verts, 35 verts au second essai, 19 rouges (19 connus), 80 sautés, aucun rouge neuf, aucun banc non joué.** Jeton écrit dans `../labo-codex-1.304.0/scripts/.verdict-playwright.json` (fichier ignoré par git). Le verdict s'est joué en deux temps : 1a à 10b de 6 h 08 à 7 h 29, arrêt par la garde de mémoire (54 % libre), redémarrage du Mac par Grégoire à 7 h 49, puis 11a à 20b de 8 h 14 à 9 h 52. Sommet et `origin/main` inchangés entre les deux.

Rien n'est poussé sur `main`, aucune fusion, aucune mise en ligne, aucun fichier de l'application, aucun banc ni la base des rouges connus n'ont changé. Ce rapport est sur `claude/project-thread-ldt6j5`, parti du sommet `c1054153e` ; la branche d'assemblage n'a pas bougé.

## 0. Écarts avec le verdict de la 1.303.0 (`95c55b36b`, code 0)

| | 1.303.0 | 1.304.0 |
|---|---|---|
| Essais | 2 618 | 2 629 (deux bancs de plus) |
| Verts | 2 566 | 2 575 |
| Instables | 33 | 35 |
| Rouges | 19, tous connus | 19, tous connus : les mêmes 19 essais |
| Sautés | 80 | 80 |
| Rouges de la base redevenus verts | 4 | les mêmes 4 |

- Rouges : mêmes essais, mêmes instructions, à deux nuances près dans des essais de la base (§ 4.1) : une reprise de `je-regarde-commentaires` à 820 × 1180 tombe à `trois-modeles-de-banc.js:41` (45 à la 1.303.0), et le premier essai de `nous-faisons-recevoir` tombe ligne 175 du banc avant l'instruction connue à la reprise (déjà vu au verdict de la 1.301.0, demi-morceau 7b).
- Instables : 18 essais ne l'étaient pas à la 1.303.0 (§ 4.2), dont 4 sont un essai déjà instable à une autre taille ou dans l'autre thème ; 16 instables de la 1.303.0 sont verts du premier coup ici. Aucun n'est rouge aux deux essais. `bulle-fixe-2026-11-19:28` : rouge puis vert (point f).
- Aucun écart de note ou de niveau, aucune écriture par l'accueil (points a et b). Les trois bancs neufs et le banc accordé `fermer-la-notation-temoin-enregistre` sont verts du premier coup, au point 3 comme au verdict.

## 1. Ouverture

- Node v24.18.0. `origin/main` = `d6cba5c04`, sommet de `assemblage/1.304.0-2026-12-27` = `c1054153e` : les sha du lancement ; `origin/main` est ancêtre du sommet.
- Aucune autre vérification en cours. Secteur. Dernier redémarrage : 27 déc., 3 h 57. Mémoire libre 85 %, charge 2.
- Arbre `../labo-codex-1.304.0`, branche locale du même nom, `npm ci` fait. L'état du verdict précédent est renommé `pw-morceaux-1.303.0` (dans `~/Library/Caches/labo-codex-verdict/`), rien d'effacé. `../labo-codex-1.303.0` en place.

## 2. Vitest

1 196 fichiers, 16 667 essais, tous verts (55 s).

## 3. Bancs du point 3

- Neufs et banc accordé (`accueil-cartes-enseignement-2026-12-25`, `accueil-services-cartes-selon-le-moment`, `anonymisation-accueil-ce-qui-ressort`, `fermer-la-notation-temoin-enregistre-2026-12-04`) : 17 verts sur 17.
- Voisins (sept bancs) : 24 verts, 6 sautés, 1 rouge : `accueil-epure-2026-11-07:228`, ligne 230 aux deux essais (`.accueil-pied-application` absent). Aux `echecsConnus` de la base (#1354), même instruction qu'au verdict de la 1.303.0. Pas rejoué, verdict lancé.
- Les onze bancs sont au plan : 2a, 3a, 5a, 6b, 9b, 17a, 18a, 19a (deux), 20a, 20b. Le plan compte 584 bancs.

## 4. Verdict (sommet `c1054153e`, commande directe, un demi-morceau à la fois, au premier plan)

Code de `juger` : 0. Journal : `~/Library/Caches/labo-codex-verdict/assemblage-1.304.0/juger.log`.

### 4.1 Rouges : 19, tous à la base

| Essai | Demi-morceau | Ligne de l'échec, deux essais | À la 1.303.0 |
|---|---|---|---|
| `pied-de-page-et-assistance-2026-11-10:42` (820 px et 390 px, sombre et clair : 4 essais) | 3a | 53, 53 | même ligne |
| `aide-lot-2c-bis-1152:38` | 7b | 52, 52 | même ligne |
| `groupe-nomme-son-cours-872b:22` | 9a | 202, 202 | même ligne |
| `lot-a-anonymisation-enregistre:416` | 10a | 437, 437 | même ligne |
| `parcours-8-commentaires-2026-11-09:623` | 10b | 237, 237 | même ligne |
| `profil-942-lecon-manquee:122` | 11a | 212, 212 | même ligne |
| `je-regarde-commentaires-2026-11-22:79`, 1180 × 820 | 12b | `deux-temps-de-banc.js:88`, deux fois | même ligne |
| `je-regarde-commentaires-2026-11-22:79`, 820 × 1180 | 12b | `deux-temps-de-banc.js:88` puis `trois-modeles-de-banc.js:41` (délai d'un clic, 20 s) | 88 puis `trois-modeles-de-banc.js:45` |
| `nous-faisons-recevoir-2026-11-19:130`, aux deux tailles | 12b | 175 du banc (`selectOption` : option absente) puis `classe-de-banc.js:77` | 77 deux fois ; 175 puis 77 au verdict de la 1.301.0 |
| `je-regarde-lire-ta-classe-2026-11-22:62`, aux deux tailles | 16b | `deux-temps-de-banc.js:88`, deux fois | même ligne |
| `je-regarde-recevoir-2026-11-17:106`, 820 × 1180 | 17b | `deux-temps-de-banc.js:157` puis `recevoir-modele-de-banc.js:183` | mêmes lignes |
| `je-regarde-recevoir-2026-11-17:106`, 1180 × 820 | 17b | `recevoir-modele-de-banc.js:183`, deux fois | même ligne |
| `accueil-epure-2026-11-07:228` | 18a | 230, 230 | même ligne |
| `perspective-coins-2026-11-17:81` | 20b | 155, 155 | même ligne |

Aucun rejeu sur `main` : les 19 titres sont à la base et chaque essai tombe, à l'essai ou à la reprise, sur l'instruction de la base ou du verdict de la 1.303.0. Ni `nous-faisons-recevoir` ni les harnais n'ont changé depuis `origin/main`.

### 4.2 Instables (rouge puis vert) : 35

| Essai | Demi-morceau | Ligne de l'échec | Au verdict de la 1.303.0 |
|---|---|---|---|
| `ecrans-et-bilan-1259-1261:158` | 2b | délai de l'essai (30 s) | pas vu |
| `vue-simple:766` | 2b | délai de l'essai (90 s) | pas vu |
| `texte-troue-reperes-enonces:173` | 3a | 196 | même ligne |
| `registre-longitudinal-915:368` | 3b | 424 | pas vu au verdict ; aux intermittentes de la base, même ligne |
| `parcours-2-ma-classe-2026-11-09:236` | 4b | 214 | même ligne |
| `grilles-sous-criteres-condense:53` (iPad) | 6a | 88 | même ligne, à la base |
| `effacer-luciole-de-cet-appareil:421` | 6b | délai de l'essai (30 s) | même délai |
| `exports-2026-12-01:58` | 6b | 114 (`window.__liberer is not a function`) | même ligne |
| `bulle-fixe-2026-11-19:28` | 7a | 56 (« la bulle garde une seule place ») | pas vu ; l'instable annoncé au point (f) du mandat, qui le donne ligne 57 |
| `fiche-complete-2026-12-02:153` | 10b | délai de l'essai (120 s) | pas vu |
| `nous-faisons-evaluer-2026-11-20:37`, 1180 × 820 | 10b | délai de l'essai (300 s) | vert ; titre à la base |
| `nous-faisons-evaluer-2026-11-20:37`, 820 × 1180 | 10b | `classe-de-banc.js:91` | vert ; titre à la base |
| `parcours-8-commentaires-2026-11-09:601` | 10b | 142 | pas vu |
| `tableau-de-notation-1:575` | 10b | 514 | même ligne |
| `parcours-fleches-2026-11-10:425` | 11b | `releve-bulle.js:216` | même ligne |
| `entree-demo-2026-11-30:159`, aux trois tailles | 12b | 125 | même ligne, à 820 × 1180 seulement |
| `entree-demo-2026-11-30:272` | 12b | 125 | pas vu |
| `seuils-une-source:30` | 13a | 47 | même ligne |
| `je-regarde-cours-2026-11-19:158` (820 × 1180) | 13b | 54 | pas vu |
| `evaluation-lot-2026-11-27:191` | 15a | 185 (`window.__liberer is not a function`) | même ligne |
| `palette-retroaction-compacte:240` | 15a | 252 | même ligne |
| `deux-temps-modeles-2026-11-13:24` | 15b | `deux-temps-de-banc.js:157` | même ligne |
| `je-regarde-evaluer-2026-11-18:338` (820 × 1180) | 15b | `deux-temps-de-banc.js:157` | pas vu |
| `codex-1281-lot-a-demo-et-ouverture:339`, `:368` | 16a | `deux-temps-de-banc.js:157` | `:339` même ligne ; `:368` pas vu |
| `hors-ligne-lot-1-codex-plus-recent:145`, `:207` | 16a | `deux-temps-de-banc.js:157` | `:207` même ligne ; `:145` pas vu |
| `carte-aide-materiel-2026-11-13:451` | 17a | `classe-de-banc.js:77` | pas vu |
| `carte-aide-materiel-2026-11-13:579` | 17a | `classe-de-banc.js:124` | même ligne |
| `copie-demo-bibliotheque-31-oct:51` | 17b | 110 | même ligne |
| `evaluer-868-avec-ou-sans-copie:212` | 18a | 227 | même ligne |
| `demo-par-standards-2026-11-22:88` (1180 × 820) | 20a | `deux-temps-de-banc.js:157` | même ligne, à l'autre taille |
| `temoin-enregistrement-lot-b:462` (360 px, clair) | 20b | 489 | même ligne, en sombre |

Aucun n'est rouge aux deux essais. Dix-huit essais ne figurent pas au verdict de la 1.303.0, dont quatre délais d'essai, tous dans la première moitié (mémoire en baisse) : non rejoués, non mesurés sur `main`. Sept instables tombent une fois à la mise en place `deux-temps-de-banc.js:157` (#1344), onze à la 1.303.0. Aucun instable ne touche l'accueil. Points d'attention (a) et (b) du mandat : aucun écart de note ou de niveau, aucune écriture par l'accueil.

## 5. Mémoire

Libre avant → après chaque demi-morceau, et durée :

| | 1a | 1b | 2a | 2b | 3a | 3b | 4a | 4b | 5a | 5b |
|---|---|---|---|---|---|---|---|---|---|---|
| durée (s) | 182 | 164 | 107 | 447 | 184 | 205 | 183 | 231 | 119 | 194 |
| libre (%) | 85→84 | 84→83 | 83→83 | 82→82 | 82→82 | 82→80 | 80→80 | 80→75 | 75→75 | 75→75 |

| | 6a | 6b | 7a | 7b | 8a | 8b | 9a | 9b | 10a | 10b |
|---|---|---|---|---|---|---|---|---|---|---|
| durée (s) | 200 | 431 | 160 | 194 | 254 | 111 | 199 | 196 | 158 | 866 |
| libre (%) | 75→75 | 75→69 | 69→69 | 69→68 | 68→67 | 67→67 | 67→67 | 67→67 | 67→66 | 66→54 |

- Compresseur : 715 Mo avant 1a, 5 539 Mo après 10b (+1 780 Mo dans 10b seul), 5 417 Mo dix minutes plus tard. Il ne redescend pas.
- 10b a duré 866 s (623 s à la 1.303.0) ; `nous-faisons-evaluer` y a pris un délai de 300 s. C'est le banc qui avait déjà figé et coûté de la mémoire le 8 déc.
- Garde non levée après 10b (54 %), encore 54 % dix minutes plus tard, puis à 7 h 40 : arrêt, rapport d'étape, redémarrage par Grégoire à 7 h 49. La garde n'a pas été forcée.

Après le redémarrage (87 % libre, charge 1,8) :

| | 11a | 11b | 12a | 12b | 13a | 13b | 14a | 14b | 15a | 15b |
|---|---|---|---|---|---|---|---|---|---|---|
| durée (s) | 261 | 171 | 378 | 596 | 233 | 313 | 210 | 263 | 302 | 513 |
| libre (%) | 87→87 | 87→86 | 86→86 | 86→85 | 85→85 | 86→86 | 85→86 | 85→85 | 85→85 | 84→85 |

| | 16a | 16b | 17a | 17b | 18a | 18b | 19a | 19b | 20a | 20b |
|---|---|---|---|---|---|---|---|---|---|---|
| durée (s) | 289 | 499 | 177 | 254 | 150 | 124 | 192 | 265 | 257 | 336 |
| libre (%) | 84→85 | 84→84 | 81→84 | 84→84 | 84→83 | 83→84 | 83→83 | 83→82 | 82→83 | 82→83 |

- Compresseur de 196 Mo à 701 Mo sur la seconde moitié ; 83 % libre à la fin. La baisse de la première moitié tient à 4b, 6b et surtout 10b, pas à l'ensemble du plan.
- Temps de jeu : 4 786 s pour 1a à 10b, 5 523 s pour 11a à 20b, soit 2 h 52 (2 h 47 à la 1.303.0).
- Aucun processus de Playwright ne reste. Je n'ai arrêté aucun programme.

## 6. Délégation (règle 18)

Aucun cas : pas de rouge hors base, aucun banc retouché (le point 3 bis n'a pas servi), aucune entrée à la base. Aucun second passage d'un demi-morceau.

## 7. État laissé

- `../labo-codex-1.304.0` sur `c1054153e`, propre, avec le jeton ; à retirer seulement après la mise en ligne. `../labo-codex-1.303.0` en place.
- État du verdict : `~/Library/Caches/labo-codex-verdict/pw-morceaux` (1.304.0) ; celui de la 1.303.0 est dans `pw-morceaux-1.303.0`. Résumés par demi-morceau et journaux : `assemblage-1.304.0/`.
- La mise en ligne reste au fil d'assemblage, depuis le nuage, et attend encore la validation des mots du lot D par Grégoire (les Nouvelles sont validées, 27 déc., 7 h 38). Un mot de l'application changé : le verdict se rejoue.
