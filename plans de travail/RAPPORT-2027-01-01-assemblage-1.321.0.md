# Rapport final : verdict WebKit de la 1.321.0 — VERT

Écrit le 1er janv. 2027 (Toronto) par la session de Claude Code du Mac. Mandat : `plans de travail/MANDAT-2027-01-01-assemblage-1.321.0.md`.

**Sommet jugé : `c2bdf2dc51c228d8428959a2a113b42e65ae9084`. 40 demi-morceaux sur 40, 3 187 essais : 3 179 verts, 8 verts au second essai, 0 rouge, 96 sautés.** Jugé à 15 h 32, code 0. Le jeton est écrit dans `../labo-codex-1.321.0` (non versionné) ; il ne vaut que pour ce sommet.

Rien n'est poussé sur `main` ni sur la branche d'assemblage, rien n'est fusionné ni mis en ligne.

## 1. Ouverture

| Mesure | Valeur |
|---|---|
| Redémarrage | 1er janv., 11 h 57 min 32 s |
| Secteur, mémoire libre | branché ; 87 % |
| Node, Playwright | 24.18.0 ; 1.66.1 (webkit-2413 déjà installé) |
| Version, build | 1.321.0 ; 0101-1218 |
| `origin/main` | `c01507ed7`, ancêtre du sommet, inchangé au jugement |

Aucune autre vérification en cours. L'état du verdict précédent est rangé sous `pw-morceaux-1.320.0-d796b60e9` ; rien n'est effacé. Aucune demande du trousseau n'a bloqué un essai.

**Sommet remplacé (point 3 bis).** Le lancement donnait `930709ebf`. `c2bdf2dc5` l'a remplacé avant le verdict : descendant direct, `origin/main` inchangée, deux fichiers changés (un essai et le mandat). Le verdict entier est joué sur `c2bdf2dc5`.

## 2. Vitest

18 163 verts sur 18 163, 1 277 fichiers, en un seul passage, sur `930709ebf` avant la liste courte, puis sur `c2bdf2dc5` après le jugement.

## 3. Avant le verdict : la liste courte

Les 13 bancs, sur `930709ebf` : 64 verts, 10 sautés (des captures), 1 rouge aux deux essais.

- `appreciation-comparaison-2027-01-01:41`, ligne 61 : `toBeFocused` après un clic de souris, reçu « inactive ». Mesuré trois fois sur trois : après le clic, l'élément actif est BODY ; à la barre d'espace, la case garde le focus après le redessin. Essai à accorder, pas un défaut.
- Accordé par le fil d'assemblage (`c2bdf2dc5`, règle 18, cas 2). Rejoué : 5 verts sur 5.

## 4. Verdict

De 12 h 26 à 15 h 32, un demi-morceau à la fois, sous `caffeinate`. Au premier plan, sauf la fin des 6b, 17a et 18a, passée en arrière-plan à la limite de dix minutes de l'outil, sans autre essai à côté.

| Demi | Fin | Durée | Verts / second essai / rouges / sautés | Mémoire libre |
|---|---|---|---|---|
| 1a | 12 h 30 | 261 s | 87 / 0 / 0 / 1 | 84 → 84 % |
| 1b | 12 h 34 | 186 s | 68 / 0 / 0 / 2 | 85 → 85 % |
| 2a | 12 h 37 | 223 s | 74 / 0 / 0 / 1 | 85 → 84 % |
| 2b | 12 h 40 | 187 s | 51 / 0 / 0 / 1 | 84 → 85 % |
| 3a | 12 h 45 | 302 s | 87 / 0 / 0 / 1 | 85 → 85 % |
| 3b | 12 h 50 | 266 s | 78 / 0 / 0 / 1 | 84 → 85 % |
| 4a | 12 h 58 | 474 s | 117 / 0 / 0 / 2 | 85 → 84 % |
| 4b | 13 h 06 | 461 s | 124 / 0 / 0 / 0 | 84 → 85 % |
| 5a | 13 h 10 | 255 s | 98 / 1 / 0 / 7 | 84 → 84 % |
| 5b | 13 h 15 | 289 s | 62 / 0 / 0 / 0 | 84 → 83 % |
| 6a | 13 h 22 | 446 s | 93 / 0 / 0 / 5 | 83 → 83 % |
| 6b | 13 h 33 | 611 s | 83 / 0 / 0 / 0 | 82 → 83 % |
| 7a | 13 h 37 | 267 s | 82 / 0 / 0 / 10 | 83 → 83 % |
| 7b | 13 h 43 | 373 s | 77 / 0 / 0 / 4 | 82 → 83 % |
| 8a | 13 h 47 | 223 s | 73 / 0 / 0 / 0 | 82 → 83 % |
| 8b | 13 h 56 | 494 s | 91 / 1 / 0 / 10 | 83 → 83 % |
| 9a | 14 h 01 | 318 s | 102 / 0 / 0 / 0 | 83 → 83 % |
| 9b | 14 h 08 | 398 s | 90 / 0 / 0 / 6 | 83 → 83 % |
| 10a | 14 h 12 | 268 s | 109 / 0 / 0 / 4 | 83 → 82 % |
| 10b | 14 h 16 | 250 s | 41 / 1 / 0 / 0 | 82 → 82 % |
| 11a | 14 h 20 | 185 s | 56 / 0 / 0 / 1 | 82 → 82 % |
| 11b | 14 h 25 | 310 s | 80 / 0 / 0 / 1 | 82 → 82 % |
| 12a | 14 h 29 | 272 s | 78 / 0 / 0 / 0 | 82 → 83 % |
| 12b | 14 h 31 | 113 s | 50 / 0 / 0 / 1 | 82 → 83 % |
| 13a | 14 h 36 | 279 s | 112 / 0 / 0 / 4 | 83 → 82 % |
| 13b | 14 h 39 | 199 s | 54 / 0 / 0 / 1 | 83 → 83 % |
| 14a | 14 h 42 | 152 s | 68 / 1 / 0 / 1 | 83 → 83 % |
| 14b | 14 h 46 | 233 s | 74 / 2 / 0 / 2 | 82 → 82 % |
| 15a | 14 h 50 | 208 s | 73 / 0 / 0 / 0 | 82 → 83 % |
| 15b | 14 h 52 | 128 s | 55 / 0 / 0 / 1 | 80 → 82 % |
| 16a | 14 h 56 | 229 s | 91 / 0 / 0 / 3 | 83 → 83 % |
| 16b | 14 h 59 | 196 s | 76 / 0 / 0 / 1 | 83 → 83 % |
| 17a | 15 h 07 | 458 s | 128 / 0 / 0 / 1 | 83 → 83 % |
| 17b | 15 h 09 | 141 s | 52 / 0 / 0 / 1 | 83 → 81 % |
| 18a | 15 h 18 | 528 s | 108 / 1 / 0 / 0 | 81 → 82 % |
| 18b | 15 h 20 | 152 s | 57 / 0 / 0 / 0 | 82 → 82 % |
| 19a | 15 h 25 | 263 s | 78 / 1 / 0 / 11 | 81 → 82 % |
| 19b | 15 h 27 | 108 s | 60 / 0 / 0 / 1 | 82 → 82 % |
| 20a | 15 h 30 | 185 s | 82 / 0 / 0 / 10 | 82 → 82 % |
| 20b | 15 h 32 | 113 s | 60 / 0 / 0 / 1 | 82 → 82 % |

### 4.1 Rouges

Aucun, donc aucun à comparer à la version en ligne.

### 4.2 Les 8 verts au second essai

**Six à une instruction déjà relevée pour le même essai** sur le Mac :
- `comparaison-parcours-guide:158` (ligne 177) : la clé `demo_indicesPatternsRaI` en plus, comme à la 1.320.0.
- `parcours-8-commentaires:629` (ligne 189) : un avis a couvert la bulle.
- `critere-algorithmique-palette:169`, iPad portrait (ligne 228) : 19,1 px pour 2 admis. Ligne vue à la 1.319.0.
- `texte-troue-reperes-enonces:173` (ligne 196).
- `exports-2026-12-01:58` (ligne 114).
- `bulle-sur-telephone-2026-11-09:400` (ligne 412) : mesuré des deux côtés à la 1.320.0.

**Deux à une instruction absente des verdicts gardés sur le Mac depuis la 1.303.0** : voir § 5.

## 5. Rejeux après le jugement, comparés à la 1.320.0

Sans reprise, un passage à la fois. Le code en ligne est celui de `d796b60e9` (`../labo-codex-1.320.0`).

### 5.1 `appreciation-enseignement-2026-12-24:65` (ligne 110)

L'essai corrige le texte d'une question, puis enregistre ; au premier essai, c'est le texte d'origine qui a été enregistré.

| Passage | 1.321.0 | 1.320.0 |
|---|---|---|
| Essai tel quel | 0 rouge sur 40 | 0 rouge sur 40 |
| Redessin provoqué entre la saisie et l'événement `change` | 5 rouges sur 5 | 5 rouges sur 5 |

- **Mesuré** : un redessin à cet instant donne la même instruction rouge et la même valeur (« J'ai remis mes travaux à temps »), sous WebKit, dans les deux versions. La copie de l'essai est restée hors du dépôt.
- **Lu dans le code** : `js/navigation.js` lance `setTimeout(initialiserBilanReflexif, 100)` à l'arrivée dans Labo › Bilan, dans les deux versions. L'essai n'attend pas ce redessin (piste du fil d'assemblage).
- **Inféré, pas prouvé** : c'est ce minuteur qui a fait échouer l'essai pendant le verdict. L'échec n'est pas revenu de lui-même en 80 passages.
- **Portée** : le mécanisme est antérieur à cette version. Ce redessin part une seule fois, 100 ms après l'arrivée. Remède proposé : que l'essai attende ce redessin avant de déposer son fichier.

### 5.2 `je-regarde-lire-ta-classe-2026-11-22:62`, B · 1180 × 820 (`trois-modeles-de-banc.js:41`)

La fenêtre « Oui, importer » n'a pas paru en 20 s après l'appui sur « Importer ».

| Version | Passages | Rouges | Instruction du rouge |
|---|---|---|---|
| 1.321.0 | 7 | 1 | ligne 120, « le point de Tapir Doux, le plus bas du groupe » |
| 1.320.0 | 7 | 1 | `deux-temps-de-banc.js:91`, rang de la bulle |

- **L'instruction du verdict (ligne 41) n'est revenue d'aucun côté.** Cause non établie, et sept passages sont trop peu pour comparer des fréquences.
- L'état de la page gardé au moment de l'échec montre la file, le bouton « Importer » et l'étape 4 du parcours, sans fenêtre ouverte. Dans `travaux-ui.js`, `travaux-import.js` et `travaux-stockage.js`, cette version ne change que l'option `isEvalSupported: false` de la lecture des PDF ; l'essai importe des photos. Aucun lien trouvé avec le lot.
- **Le rouge de la ligne 120 s'explique par le hasard du dessin** : `tableau-bord-apercu.js` (ligne 2295) décale chaque point de ± 3 % au hasard, et l'essai exige que 45 % soit à gauche de tous les autres. La note lue juste avant, 45 %, est bonne. Fichier inchangé dans cette version. Explication lue dans le code, pas provoquée.
- Série arrêtée à sept passages : la mémoire libre était à 68 %, sous la garde.

## 6. Points d'attention du mandat

- **(a) à (h)** : aucun rouge ne s'y rapporte. Pas de mesure à la main en plus des bancs.
- **(i)** : aucun rouge. L'instruction des huit reprises est comparée aux relevés antérieurs.
- `reparer-image-perdue-1233` et `evaluation-882`, rouges en Chromium dans le nuage, sont verts au premier essai.
- « Target page, context or browser has been closed » (#1349) n'apparaît dans aucun rapport des 40 demi-morceaux.

## 7. Mémoire

84 % au premier demi-morceau, 82 % au dernier, sans chute pendant le verdict. Une lecture à 80 % au départ du 15b. Garde (70 %) ni forcée ni atteinte pendant le verdict ; 68 % après les rejeux du § 5.2, qui ont été arrêtés là.

## 8. Suite

L'arbre `../labo-codex-1.321.0` est gardé jusqu'à la mise en ligne. Tout nouveau sommet demande un nouveau jugement, sauf le cas du point 3 bis du mandat.
