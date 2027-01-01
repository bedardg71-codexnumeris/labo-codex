# Rapport final : verdict WebKit de la 1.320.0 — VERT

Écrit le 1er janv. 2027 (Toronto) par la session de Claude Code du Mac. Mandat : `plans de travail/MANDAT-2027-01-01-assemblage-1.320.0.md`.

**Sommet jugé : `d796b60e93ee37bff27b3fd707834049b3e00810`. 40 demi-morceaux sur 40, 3 172 essais : 3 165 verts, 7 verts au second essai, 0 rouge, 96 sautés.** Jugé à 11 h 46, code 0. Le jeton est écrit dans `../labo-codex-1.320.0` (non versionné) ; il ne vaut que pour ce sommet.

Rien n'est poussé sur `main` ni sur la branche d'assemblage, rien n'est fusionné ni mis en ligne.

## 1. Ouverture

| Mesure | Valeur |
|---|---|
| Redémarrage | 1er janv., 8 h 25 min 38 s |
| Secteur, mémoire libre | branché ; 88 % |
| Node, Playwright | 24.18.0 ; 1.66.1 (webkit-2413 déjà installé) |
| Version, build | 1.320.0 ; 0101-0810 |
| `origin/main` | `8d6714799`, ancêtre du sommet, inchangé au jugement |

Aucune autre vérification en cours. L'état du verdict précédent est rangé sous `pw-morceaux-1.319.0-fdbe116a2` ; rien n'est effacé. Aucune demande du trousseau n'a bloqué un essai.

**Sommet remplacé (point 3 bis).** Le lancement donnait `684a48e99`. `d796b60e9` l'a remplacé avant le verdict : ancêtre direct, `origin/main` inchangée, deux fichiers changés (`tests/unit/_helpers/tranche.js` et le mandat). Le verdict entier est joué sur `d796b60e9`.

## 2. Vitest

- Sur `684a48e99` : 18 142 verts, 1 274 fichiers, en deux moitiés simultanées.
- Sur `d796b60e9`, deux moitiés simultanées : 18 141 verts, 1 rouge. `sentinelle-1007-propose-codex`, « P12, P13 », délai de 5 s dépassé. Seul, l'essai prend de 1,5 à 1,8 s (trois fois vert).
- Sur `d796b60e9`, en un seul passage, charge retombée sous 6 : **18 142 verts sur 18 142**. C'est ce passage qui compte.

La charge des deux moitiés est la cause probable du rouge, pas établie. L'essai reste sensible à la charge.

## 3. Avant le verdict : la liste courte

Les 11 bancs, sur `684a48e99` : 71 verts au premier essai, 1 sauté (les captures de l'accueil), 0 rouge. L'essai « au doigt » de `accueil-tes-outils-2026-12-27:273` est vert au premier essai. Non rejoués à part sur `d796b60e9` ; le verdict les contient tous.

## 4. Verdict

De 8 h 41 à 11 h 46, un demi-morceau à la fois, sous `caffeinate`, sans suspension. Au premier plan, sauf la fin des 5b, 7b et 17a, passée en arrière-plan à la limite de dix minutes de l'outil, sans autre essai à côté. Le 5b a duré 609 s, sans reprise.

| Demi | Fin | Durée | Verts / second essai / rouges / sautés | Mémoire libre |
|---|---|---|---|---|
| 1a | 8 h 46 | 265 s | 81 / 0 / 0 / 1 | 87 → 87 % |
| 1b | 8 h 49 | 183 s | 53 / 0 / 0 / 1 | 87 → 87 % |
| 2a | 8 h 54 | 311 s | 93 / 0 / 0 / 1 | 87 → 85 % |
| 2b | 8 h 58 | 252 s | 69 / 0 / 0 / 0 | 85 → 85 % |
| 3a | 9 h 06 | 464 s | 115 / 0 / 0 / 2 | 85 → 85 % |
| 3b | 9 h 13 | 410 s | 119 / 0 / 0 / 1 | 85 → 85 % |
| 4a | 9 h 18 | 317 s | 103 / 1 / 0 / 7 | 85 → 82 % |
| 4b | 9 h 24 | 355 s | 79 / 0 / 0 / 0 | 82 → 81 % |
| 5a | 9 h 31 | 365 s | 80 / 0 / 0 / 5 | 82 → 83 % |
| 5b | 9 h 41 | 609 s | 83 / 0 / 0 / 0 | 84 → 84 % |
| 6a | 9 h 47 | 363 s | 94 / 0 / 0 / 10 | 84 → 84 % |
| 6b | 9 h 53 | 371 s | 77 / 0 / 0 / 4 | 84 → 84 % |
| 7a | 9 h 56 | 155 s | 68 / 0 / 0 / 0 | 84 → 83 % |
| 7b | 10 h 04 | 488 s | 91 / 1 / 0 / 10 | 83 → 81 % |
| 8a | 10 h 10 | 327 s | 104 / 0 / 0 / 0 | 81 → 80 % |
| 8b | 10 h 16 | 399 s | 90 / 0 / 0 / 6 | 80 → 80 % |
| 9a | 10 h 21 | 266 s | 105 / 0 / 0 / 4 | 80 → 79 % |
| 9b | 10 h 24 | 190 s | 42 / 0 / 0 / 0 | 79 → 79 % |
| 10a | 10 h 27 | 193 s | 59 / 0 / 0 / 1 | 80 → 80 % |
| 10b | 10 h 33 | 352 s | 79 / 1 / 0 / 1 | 80 → 72 % |
| 11a | 10 h 37 | 246 s | 79 / 0 / 0 / 0 | 72 → 73 % |
| 11b | 10 h 39 | 113 s | 50 / 0 / 0 / 1 | 73 → 73 % |
| 12a | 10 h 44 | 287 s | 110 / 0 / 0 / 4 | 73 → 72 % |
| 12b | 10 h 48 | 198 s | 54 / 0 / 0 / 1 | 72 → 72 % |
| 13a | 10 h 51 | 187 s | 74 / 0 / 0 / 1 | 72 → 72 % |
| 13b | 10 h 54 | 209 s | 71 / 2 / 0 / 2 | 72 → 72 % |
| 14a | 10 h 57 | 168 s | 69 / 0 / 0 / 0 | 72 → 72 % |
| 14b | 11 h 00 | 164 s | 56 / 0 / 0 / 1 | 72 → 72 % |
| 15a | 11 h 07 | 431 s | 139 / 0 / 0 / 3 | 72 → 72 % |
| 15b | 11 h 10 | 154 s | 64 / 0 / 0 / 1 | 72 → 72 % |
| 16a | 11 h 15 | 290 s | 79 / 0 / 0 / 1 | 72 → 72 % |
| 16b | 11 h 18 | 175 s | 67 / 0 / 0 / 1 | 72 → 72 % |
| 17a | 11 h 26 | 479 s | 94 / 1 / 0 / 0 | 72 → 71 % |
| 17b | 11 h 28 | 104 s | 38 / 0 / 0 / 0 | 71 → 71 % |
| 18a | 11 h 32 | 265 s | 82 / 1 / 0 / 5 | 71 → 71 % |
| 18b | 11 h 34 | 131 s | 68 / 0 / 0 / 1 | 71 → 71 % |
| 19a | 11 h 37 | 193 s | 84 / 0 / 0 / 16 | 71 → 71 % |
| 19b | 11 h 40 | 131 s | 60 / 0 / 0 / 1 | 71 → 71 % |
| 20a | 11 h 43 | 181 s | 67 / 0 / 0 / 2 | 71 → 71 % |
| 20b | 11 h 46 | 191 s | 76 / 0 / 0 / 1 | 71 → 71 % |

### 4.1 Rouges

Aucun, donc aucun à comparer à la version en ligne.

### 4.2 Les 7 verts au second essai

**Six à une instruction déjà relevée pour le même essai** sur le Mac :
- `comparaison-parcours-guide:158` (ligne 177) : la clé `demo_indicesPatternsRaI` en plus.
- `parcours-8-commentaires:629` (ligne 189, l'ancienne 185) : un avis a couvert la bulle.
- `je-regarde-recevoir:106`, B · 1180 × 820 (`deux-temps-de-banc.js:91`) : « 9 sur 10 » au lieu de « 10 sur 10 » pendant 10 s. Vu à la 1.319.0, donc deux verdicts de suite ; cause non établie.
- `critere-algorithmique-palette:169`, iPad paysage (ligne 210) : 2,28 px pour 2 admis. Vu aux 1.312.0 et 1.314.0.
- `texte-troue-reperes-enonces:173` (ligne 196).
- `exports-2026-12-01:58` (ligne 114).

**Un absent des verdicts gardés sur le Mac depuis la 1.303.0, mais ancien** :
- `bulle-sur-telephone-2026-11-09:400`, « le refus suit la largeur » (ligne 412) : « Element is outside of the viewport » au clic forcé sur « Commencer ». Trois rapports de novembre le disent déjà intermittent.

Comme cette version change le panneau des parcours, je l'ai mesuré après le jugement, seul, sans reprise, 52 fois de chaque côté (12, puis 40) :

| Version | Rouges | Verts |
|---|---|---|
| 1.320.0 (`d796b60e9`) | 10 | 42 |
| 1.319.0 (`fdbe116a2`, le code en ligne) | 7 | 45 |

Les 17 rouges portent la même instruction et le même message. L'instabilité existait donc avant ; l'écart entre 10 et 7 est trop petit pour conclure à une hausse. Cause non établie.

## 5. Points d'attention du mandat

- **(a) à (h)** : aucun rouge ne s'y rapporte. Pas de mesure à la main en plus des bancs.
- **(i)** : aucun rouge. L'instruction des sept reprises est comparée aux relevés antérieurs, et celle de `bulle-sur-telephone` au code en ligne.
- « Target page, context or browser has been closed » (#1349) n'apparaît dans aucun rapport des 40 demi-morceaux.

## 6. Mémoire

87 % au départ, 80 % avant le 10b, 72 % après (le demi-morceau de `je-regarde-recevoir`, comme à la 1.319.0), puis de 71 à 73 % jusqu'à la fin. Une lecture à 69 % pendant le 17a, 71 % à sa fin. Garde (70 % au départ et à la fin de chaque demi-morceau) jamais forcée ni atteinte.

## 7. Suite

L'arbre `../labo-codex-1.320.0` est gardé jusqu'à la mise en ligne. Tout nouveau sommet demande un nouveau jugement, sauf le cas du point 3 bis du mandat.
