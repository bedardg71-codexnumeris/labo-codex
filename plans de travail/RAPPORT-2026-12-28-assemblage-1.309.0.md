# Rapport : verdict WebKit de la 1.309.0 — SUSPENDU par la garde de mémoire sur `c66fa009e` (6 demi-morceaux sur 40, aucun rouge neuf)

Écrit le 28 déc. 2026, 17 h 10 (heure du Mac), par la session de Claude Code du Mac. Mandat : `plans de travail/MANDAT-2026-12-28-assemblage-1.309.0.md`.

**Aucun verdict n'est rendu, aucun jeton n'est écrit : la 1.309.0 ne peut pas être mise en ligne sur la foi de ce rapport.** Arrêt après 3b : mémoire libre à 58 %, encore à 58 % après dix minutes d'attente. Six demi-morceaux joués : 439 verts, 8 verts au second essai, 4 rouges connus, 6 sautés.

Rien n'est poussé sur `main` ni sur la branche d'assemblage. Ce rapport est sur `claude/project-thread-z234a5`, partie du sommet `c66fa009e`.

## 1. Ouverture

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

## 2. Vitest

16 853 verts sur 16 853, 1 212 fichiers, 58 s.

## 3. Bancs du point 3

Les dix bancs sont dans le plan (592 bancs) ; `rapprochement-criteres-1322` n'y est plus.

| Passage | Bancs | Résultat |
|---|---|---|
| 16 h 16 | les trois bancs neufs | 10 verts, du premier coup |
| 16 h 17 à 16 h 21 | les sept bancs touchés | 104 verts, 10 sautés, 2 verts au second essai |

Les deux instables :

- `tableau-de-notation-1:588`, ligne 527 : `Cannot read properties of null (reading 'x')`, la boîte d'un titre de colonne n'a pas été rendue. Les verdicts de la 1.296.0 à la 1.305.0 relèvent un instable à `:575`, ligne 514. Le banc a changé dans cette version ; je n'ai pas vérifié que c'est la même instruction décalée.
- `tableau-notation-note-chiffree-2026-12-20:134`, ligne 150 : « le cadre défile lui-même ». Même instruction que l'instable de la 1.308.0 (`:132`, ligne 148 de `main`).

## 4. Verdict : six demi-morceaux, puis la garde

Commande directe pour chacun, une seule suite à la fois, au premier plan, garde vérifiée avant chaque départ (charge ≤ 6, mémoire ≥ 60 %, aucun reste).

| Demi | Fin | Durée | Verts / second essai / rouges / sautés | Mémoire libre | Compresseur |
|---|---|---|---|---|---|
| 1a | 16 h 30 | 532 s | 78 / 1 / 2 / 1 | 85 → 73 % | 0,8 → 2,7 Go |
| 1b | 16 h 36 | 341 s | 81 / 4 / 0 / 1 | 73 → 67 % | 2,7 → 3,2 Go |
| 2a | 16 h 44 | 457 s | 98 / 1 / 2 / 1 | 67 → 64 % | 3,2 → 4,2 Go |
| 2b | 16 h 47 | 189 s | 55 / 0 / 0 / 3 | 64 → 64 % | 4,2 → 4,2 Go |
| 3a | 16 h 54 | 404 s | 79 / 1 / 0 / 0 | 64 → 60 % | 4,2 → 4,8 Go |
| 3b | 16 h 58 | 153 s | 48 / 1 / 0 / 0 | 60 → 58 % | 4,8 → 5,1 Go |

### 4.1 Les quatre rouges, tous connus

| Demi | Essai | Instruction | Référence |
|---|---|---|---|
| 1a | `je-regarde-lire-ta-classe-2026-11-22:62` (deux formats) | `deux-temps-de-banc.js:88`, aux deux essais | même ligne au verdict de la 1.307.0 |
| 2a | `je-regarde-recevoir-2026-11-17:106` (deux formats) | `recevoir-modele-de-banc.js:183`, aux deux essais | même ligne aux verdicts de la 1.307.0 et de la 1.308.0 |

### 4.2 Les huit verts au second essai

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

### 4.3 La garde

Relevé minute par minute de 16 h 58 à 17 h 07, aucun navigateur de banc ouvert, charge autour de 2 : 58 % à chaque relevé. Compresseur : 5,06 Go occupés au départ, 5,04 à la fin ; 46 Go de pages stockées. Aucun fichier d'échange.

Ce que la mesure montre et ne montre pas :

- **Fait.** La mémoire a baissé dès 1a (12 points), sans essai figé dans ce demi-morceau. Les figés de `reserve-hors-ligne` n'expliquent donc pas tout.
- **Fait.** Les processus les plus compressés n'en portent qu'une petite part : la machine virtuelle ouverte depuis le démarrage (843 Mo), `mediaanalysisd` (265 Mo), `WindowServer` (169 Mo). Le reste n'est attribué à aucun processus de la liste.
- **Fait.** `mediaanalysisd` (analyse des photos par macOS) était le plus gros programme en mémoire à 16 h 36 (869 Mo).
- **Non établi.** La cause. Au verdict de la 1.308.0, la mémoire était remontée seule de 64 à 82 % pendant 4b ; rien ne dit que ce serait le cas ici, et la garde ne se force pas.

## 5. Points d'attention du mandat

Dans ce qui a été joué : (a) aucun écart de note ni de niveau ; (b) aucune erreur de page nommant un nom retiré ; (c) les bancs du tableau de notation du point 3 sont verts, dont le banc neuf du menu ; (d) `codex-fusion-presences-1395` est vert ; (i) aucun rouge sur `toBeFocused`.

## 6. Délégation (règle 18)

Aucun cas : aucun rouge hors base, aucune retouche de banc.

## 7. Pour reprendre

- État du verdict : `~/Library/Caches/labo-codex-verdict/pw-morceaux/` (sha `c66fa009e`, 6 passages reçus, à jouer : 4a à 20b). Il survit à un redémarrage et se reprend tant que le sommet ne change pas.
- Relevés et scripts : `~/Library/Caches/labo-codex-verdict/assemblage-1.309.0/`.
- Il faut un redémarrage du Mac, puis la reprise à 4a (`suite.sh 4a 4b`). Les 34 demi-morceaux restants ont pris 2 h 36 au verdict de la 1.308.0.
- Si le sommet change, tout repart de zéro.

## 8. Non fait

- 34 demi-morceaux sur 40, `juger`, le jeton.
- Aucun instable rejoué seul, aucun rejeu sur `main`.
- Safari, l'iPad.
