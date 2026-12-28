# Rapport : verdict WebKit de la 1.305.0 — VERT (code 0)

Écrit le 27 déc. 2026, 19 h 55 (heure du Mac), par la session de Claude Code du Mac. Mandat : `plans de travail/MANDAT-2026-12-27-assemblage-1.305.0.md`.

**`juger` rend le code 0 sur le sommet `a7337d4b5` : 2 630 essais en 20 morceaux, 2 580 verts, 31 verts au second essai, 19 rouges (19 connus), 80 sautés, aucun rouge neuf, aucun banc non joué.** Jeton écrit dans `../labo-codex-1.305.0/scripts/.verdict-playwright.json` (fichier ignoré par git). Joué d'un trait, de 15 h 57 à 18 h 51, sans arrêt de la garde de mémoire.

Après le jeton, deux essais rouges puis verts, vus à aucun des verdicts 1.301.0, 1.303.0 et 1.304.0 pour ces instructions, ont été mesurés sur la version en ligne : elle échoue aux mêmes instructions (§ 5). Rien n'est propre à la 1.305.0.

Rien n'est poussé sur `main`, aucune fusion, aucune mise en ligne ; aucun fichier de l'application, aucun banc ni la base des rouges connus n'ont changé. Ce rapport est sur `claude/project-thread-fyd47l`, parti du sommet `a7337d4b5` (la seule branche où cette session peut pousser) ; la branche d'assemblage n'a pas bougé.

## 0. Écarts avec le verdict de la 1.304.0 (`c1054153e`, code 0)

| | 1.304.0 | 1.305.0 |
|---|---|---|
| Essais | 2 629 | 2 630 |
| Verts | 2 575 | 2 580 |
| Instables | 35 | 31 |
| Rouges | 19, tous connus | les mêmes 19 essais |
| Sautés | 80 | 80 |

- Points (a) et (b) du mandat : aucun écart de note ou de niveau ; aucune erreur de page qui nomme une fonction ou un élément retiré. Les « is not a function » et « null is not an object » du § 4 viennent des bancs, aux mêmes lignes qu'à la 1.304.0.
- Point (c) : `bibliotheques-liste-gardent-leur-place-470` vert du premier coup, au point 3 et au verdict (19b). Aucune carte vidée ni note de séance perdue.
- Point (f) : `bulle-fixe-2026-11-19:28` rouge (ligne 57) puis vert. Aucun essai hors base n'est rouge aux deux essais.

## 1. Ouverture

- Node v24.18.0. `origin/main` = `3bcb20e7e`, sommet = `a7337d4b5` : les sha du lancement, inchangés à la fin ; `origin/main` est ancêtre du sommet.
- Aucune autre vérification en cours. Secteur. Dernier redémarrage : 27 déc., 15 h 45. Mémoire libre 88 %. Charge attendue sous 8 (156 au départ, 7 à 15 h 51).
- Arbre `../labo-codex-1.305.0`, branche locale du même nom, `npm ci` fait. L'état du verdict précédent est renommé `pw-morceaux-1.304.0`, rien d'effacé.

## 2. Vitest

1 203 fichiers, 16 692 essais, tous verts (58 s).

## 3. Bancs du point 3

- Banc neuf : 3 verts sur 3.
- Bancs touchés (11) et voisins (2) : 117 verts, 1 sauté, aucun rouge.
- Les 14 bancs sont au plan : 2b, 3b, 5a, 7a, 8a (deux), 10a, 13a, 13b (deux), 15a, 15b, 19a, 19b. Le plan compte 585 bancs.

## 4. Verdict (commande directe, un demi-morceau à la fois)

1b (joué dans le même appel que 1a) et 7b ont dépassé la limite de dix minutes d’un appel et se sont finis en arrière-plan ; rien d'autre n'a été lancé avant leur fin.

### 4.1 Rouges : 19, tous à la base

| Essai | Demi-morceau | Ligne de l'échec, deux essais | À la 1.304.0 |
|---|---|---|---|
| `perspective-coins-2026-11-17:81` | 1a | 155, 155 | même ligne |
| `pied-de-page-et-assistance-2026-11-10:42` (820 px et 390 px, sombre et clair : 4 essais) | 4a | 53, 53 | même ligne |
| `aide-lot-2c-bis-1152:38` | 7b | 52, 52 | même ligne |
| `groupe-nomme-son-cours-872b:22` | 10a | 202, 202 | même ligne |
| `lot-a-anonymisation-enregistre:416` | 11a | 437, 437 | même ligne |
| `parcours-8-commentaires-2026-11-09:623` | 11b | 237, 237 | même ligne, mêmes sélecteurs |
| `profil-942-lecon-manquee:122` | 12a | 212, 212 | même ligne |
| `je-regarde-commentaires-2026-11-22:79`, 1180 × 820 | 13b | `deux-temps-de-banc.js:88`, deux fois | même ligne |
| `je-regarde-commentaires-2026-11-22:79`, 820 × 1180 | 13b | `trois-modeles-de-banc.js:45` puis `deux-temps-de-banc.js:88` | 88 puis `trois-modeles-de-banc.js:41` ; 45 à la 1.303.0 |
| `nous-faisons-recevoir-2026-11-19:130`, 1180 × 820 | 13b | 175 du banc puis `classe-de-banc.js:77` | mêmes lignes |
| `nous-faisons-recevoir-2026-11-19:130`, 820 × 1180 | 13b | `classe-de-banc.js:77` puis 175 du banc | mêmes lignes, ordre inverse |
| `je-regarde-lire-ta-classe-2026-11-22:62`, 1180 × 820 | 17b | `deux-temps-de-banc.js:157` puis `:88` | 88, 88 (157 : mise en place, #1344) |
| `je-regarde-lire-ta-classe-2026-11-22:62`, 820 × 1180 | 17b | `deux-temps-de-banc.js:88`, deux fois | même ligne |
| `accueil-epure-2026-11-07:228` | 18a | 230, 230 | même ligne |
| `je-regarde-recevoir-2026-11-17:106`, 820 × 1180 | 18b | `deux-temps-de-banc.js:157` puis `recevoir-modele-de-banc.js:183` | mêmes lignes |
| `je-regarde-recevoir-2026-11-17:106`, 1180 × 820 | 18b | `recevoir-modele-de-banc.js:183`, deux fois | même ligne |

Quatre rouges de la base sont verts ou instables ici (`reparees` de `juger`) : `carte-aide-materiel` I1 à 1180 × 820, `demo-deja-ouverte-troisieme-groupe` aux deux tailles, `nous-faisons-evaluer` à 1180 × 820.

### 4.2 Instables (rouge puis vert) : 31

« Vu » : même essai, même taille, même instruction, instable à l'un des verdicts 1.301.0, 1.303.0 ou 1.304.0.

| Essai | Demi-morceau | Ligne de l'échec | Vu |
|---|---|---|---|
| `temoin-enregistrement-lot-b:462` (360 px, sombre) | 1a | 489 | 1.303.0 |
| `temoin-enregistrement-lot-b:462` (768 px, sombre) | 1a | 489 | non ; même ligne à 360 px |
| `texte-troue-badges-dans-la-phrase:60` | 2a | 139 | 1.301.0, 1.303.0 |
| `lot-i-bis-la-case-ouvre-un-codex:252` | 3b | 286 | non ; mesuré, § 5 |
| `registre-longitudinal-915:368` | 4b | 424 | 1.301.0, 1.304.0 |
| `parcours-2-ma-classe-2026-11-09:236` | 5b | 214 | les trois |
| `grilles-sous-criteres-condense:53` (iPad) | 7a | 88 | 1.303.0, 1.304.0 |
| `exports-2026-12-01:58` | 7b | 114 | les trois |
| `parcours-5-monter-ton-cours-2026-11-09:425` | 7b | délai de 300 s à `nous-faisons-evaluer-de-banc.js:373` | non dans cet essai ; mesuré, § 5 |
| `bulle-fixe-2026-11-19:28` (1180 × 620) | 8a | 57 | 1.301.0 |
| `lot4-gabarit-algo-cartes:92` | 9b | 231 | 1.303.0 |
| `nous-faisons-evaluer-2026-11-20:37` (820 × 1180) | 11b | `classe-de-banc.js:91` | 1.301.0, 1.304.0 |
| `parcours-8-commentaires-2026-11-09:634` | 11b | 480 | 1.301.0 |
| `tableau-de-notation-1:575` | 11b | 514 | les trois |
| `je-regarde-cibles-2026-11-23:125` (1180 × 820) | 12b | `deux-temps-de-banc.js:157` | 1.301.0 |
| `parcours-fleches-2026-11-10:425` | 12b | `releve-bulle.js:216` | les trois |
| `tableau-notation-note-chiffree-2026-12-20:132` | 12b | 148 | 1.303.0 |
| `palette-evaluation-un-defilement-1214:195` | 13a | 224 | 1.301.0, 1.303.0 |
| `entree-demo-2026-11-30:159` (1440 × 900 et 820 × 1180) et `:272` | 13b | 125 | 1.301.0, 1.304.0 |
| `seuils-une-source:30` | 14a | 47 | les trois |
| `je-regarde-donnees-2026-11-22:84` (1180 × 820) | 15b | `deux-temps-de-banc.js:157` | non ; mise en place, #1344 |
| `critere-algorithmique-tables-de-cas-3b:82` | 16a | 148 | non ; voir plus bas |
| `evaluation-lot-2026-11-27:191` | 16a | 185 | les trois |
| `palette-retroaction-compacte:240` | 16a | 252 | les trois |
| `je-regarde-evaluer-2026-11-18:338` (820 × 1180) | 16b | `deux-temps-de-banc.js:157` | 1.304.0 |
| `je-regarde-evaluer-2026-11-18:338` (1180 × 820) | 16b | `deux-temps-de-banc.js:157` | non ; mise en place, #1344 |
| `hors-ligne-lot-1-codex-plus-recent:160` | 17a | `deux-temps-de-banc.js:157` | non ; mise en place, #1344 |
| `copie-demo-bibliotheque-31-oct:51` | 18b | 110 | les trois |
| `evaluer-868-avec-ou-sans-copie:212` | 19a | 227 | les trois |

`critere-algorithmique-tables-de-cas-3b:82` : la base porte la borne neuve (5,5), le libellé lu à l'écran est encore l'ancien (« Au-delà de 4 »). Le banc lit le libellé sans attendre. Aucune note en jeu. Rejoué seul trois fois : trois verts. Pas mesuré sur `main`.

## 5. Deux instables mesurés sur la version en ligne

Essais joués seuls, sans reprise, après le jeton. Base : `9edeb4eda` (1.304.0), arbre à part, retiré ensuite.

| Essai | Instruction | 1.304.0 | 1.305.0 |
|---|---|---|---|
| `parcours-5-monter-ton-cours:425` | 123 (le bloc « Compétence » n'est pas créé) | 5 sur 40 | 5 sur 26 |
| le même | `nous-faisons-evaluer-de-banc.js:373` (le deuxième critère ne paraît pas) | 1 sur 40 | 1 sur 26 |
| `lot-i-bis-la-case-ouvre-un-codex:252` | 286 (« Annuler » trouvé mais pas visible) | 8 sur 36 | 5 sur 39 |

- **Alerte levée.** À 19 h 20, `parcours-5` comptait 4 échecs sur 21 en 1.305.0 et 0 sur 18 en 1.304.0 ; j'ai demandé de retenir la mise en ligne. Vingt-deux essais de plus sur la 1.304.0 ont rendu 6 échecs, aux deux mêmes instructions. L'écart initial tenait à la taille de l'échantillon.
- L'instruction 373 figure aussi dans les rapports gardés de la 1.300.0, de la 1.301.0 et de la 1.304.0, par d'autres bancs qui passent par le même harnais.
- Le code des deux boutons en cause (`ajouterCritereTemp`, `creerNoeud`) est identique dans les deux versions.
- Cause probable, non prouvée, pour la ligne 123 : le banc lit la position du bouton une fois, puis clique ; le guide amène au même moment le bouton à l'écran, et le clic tombe à côté. À mesurer dans un lot à part, avec la question qui compte : une personne peut-elle perdre un clic de la même façon ?
- À inscrire au BACKLOG par le fil d'assemblage ; aucune entrée ajoutée à la base des rouges connus (aucun de ces essais n'est rouge aux deux essais du verdict).

## 6. Mémoire

Libre avant → après chaque demi-morceau, et durée :

| | 1a | 1b | 2a | 2b | 3a | 3b | 4a | 4b | 5a | 5b |
|---|---|---|---|---|---|---|---|---|---|---|
| durée (s) | 401 | 289 | 139 | 109 | 107 | 347 | 212 | 198 | 154 | 253 |
| libre (%) | 86→85 | 85→84 | 85→83 | 84→85 | 85→85 | 85→85 | 85→84 | 85→85 | 84→85 | 84→84 |

| | 6a | 6b | 7a | 7b | 8a | 8b | 9a | 9b | 10a | 10b |
|---|---|---|---|---|---|---|---|---|---|---|
| durée (s) | 155 | 267 | 171 | 631 | 171 | 183 | 247 | 109 | 202 | 241 |
| libre (%) | 85→84 | 85→85 | 84→85 | 85→85 | 84→83 | 84→84 | 84→83 | 84→84 | 84→83 | 84→84 |

| | 11a | 11b | 12a | 12b | 13a | 13b | 14a | 14b | 15a | 15b |
|---|---|---|---|---|---|---|---|---|---|---|
| durée (s) | 176 | 418 | 248 | 222 | 384 | 559 | 249 | 316 | 208 | 223 |
| libre (%) | 84→84 | 84→84 | 84→83 | 84→84 | 84→84 | 84→84 | 84→84 | 84→84 | 84→84 | 84→84 |

| | 16a | 16b | 17a | 17b | 18a | 18b | 19a | 19b | 20a | 20b |
|---|---|---|---|---|---|---|---|---|---|---|
| durée (s) | 297 | 561 | 251 | 451 | 153 | 236 | 137 | 109 | 199 | 265 |
| libre (%) | 84→84 | 84→84 | 84→84 | 83→83 | 82→83 | 83→83 | 83→83 | 83→83 | 83→83 | 83→83 |

- Compresseur : 547 Mo avant 1a, 798 Mo après 20b (5 539 Mo après 10b à la 1.304.0). La baisse de la 1.304.0 ne s'est pas reproduite.
- Temps de jeu : 10 248 s, soit 2 h 51 (2 h 52 à la 1.304.0). 7b doit 300 s au délai de `parcours-5`.
- Aucun processus de Playwright ne reste. Je n'ai arrêté aucun programme.

## 7. Délégation (règle 18)

Aucun cas : pas de rouge hors base, aucun banc retouché (le point 3 bis n'a pas servi), aucune entrée à la base. Aucun second passage d'un demi-morceau. Les rejeux du § 5 sont des essais seuls, pour information.

## 8. État laissé

- `../labo-codex-1.305.0` sur `a7337d4b5`, propre, avec le jeton ; à retirer seulement après la mise en ligne. L'arbre de base `../labo-codex-1.304.0` est retiré. `../labo-codex-rapport-fyd47l` porte ce rapport.
- État du verdict : `~/Library/Caches/labo-codex-verdict/pw-morceaux` (1.305.0) ; celui de la 1.304.0 est dans `pw-morceaux-1.304.0`. Résumés, journaux et rejeux : `assemblage-1.305.0/`.
- La mise en ligne revient au fil d'assemblage, depuis le nuage.
