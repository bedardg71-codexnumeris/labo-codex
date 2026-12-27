# Rapport d'étape : verdict WebKit de la 1.304.0, SUSPENDU par la garde de mémoire

Écrit le 27 déc. 2026, 7 h 45 (heure du Mac), par la session de Claude Code du Mac. Mandat : `plans de travail/MANDAT-2026-12-27-assemblage-1.304.0.md`.

**État : 20 demi-morceaux joués sur 40 (1a à 10b), aucun rouge hors base, aucun jeton, aucun verdict.** Après 10b, la mémoire libre est à 54 %, sous la garde de l'outil (60 %) ; dix minutes plus tard, toujours 54 %. Le mandat dit d'arrêter là. La garde n'a pas été forcée. Rien n'est poussé sur `main`, rien sur la branche d'assemblage : ce rapport est sur `claude/project-thread-ldt6j5`, parti du sommet `c1054153e`.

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

## 4. Verdict, moitié jouée (sommet `c1054153e`, commande directe, un demi-morceau à la fois)

1 230 essais lus dans les vingt rapports : 1 165 verts, 14 instables, 8 rouges, 43 sautés. `juger` n'a pas été lancé.

### 4.1 Rouges : 8, tous à la base, même instruction qu'à la 1.303.0

| Essai | Demi-morceau | Ligne de l'échec, deux essais | À la 1.303.0 |
|---|---|---|---|
| `pied-de-page-et-assistance-2026-11-10:42` (820 px et 390 px, sombre et clair : 4 essais) | 3a | 53, 53 | même ligne |
| `aide-lot-2c-bis-1152:38` | 7b | 52, 52 | même ligne |
| `groupe-nomme-son-cours-872b:22` | 9a | 202, 202 | même ligne |
| `lot-a-anonymisation-enregistre:416` | 10a | 437, 437 | même ligne |
| `parcours-8-commentaires-2026-11-09:623` | 10b | 237, 237 | même ligne |

### 4.2 Instables (rouge puis vert) : 14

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

Aucun n'est rouge aux deux essais. Six ne figurent pas au verdict de la 1.303.0, dont quatre sont des délais d'essai : non rejoués, non mesurés sur `main`. Aucun ne touche l'accueil. Points d'attention (a) et (b) du mandat : aucun écart de note ou de niveau, aucune écriture par l'accueil dans ces vingt demi-morceaux.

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
- Aucun processus de Playwright ne reste. Je n'ai arrêté aucun programme.

## 6. Délégation (règle 18)

Aucun cas : pas de rouge hors base, aucun banc retouché, aucune entrée à la base. Aucun second passage d'un demi-morceau.

## 7. Pour reprendre

L'état (`pw-morceaux/etat.json`, sommet `c1054153e`, vingt rapports) survit à un redémarrage, et l'outil reprend à 11a tant que le sommet ne bouge pas. Le compresseur ne redescendant pas, la reprise demande un redémarrage du Mac : c'est le geste de Grégoire. Restent 11a à 20b, environ 1 h 25 d'après les durées de la 1.303.0, puis `juger`.
