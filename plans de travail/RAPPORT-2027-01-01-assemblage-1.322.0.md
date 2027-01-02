# Rapport : verdict WebKit de la 1.322.0 — PAS VERT, un rouge ancien hors base

Écrit le 1er janv. 2027 (Toronto) par la session de Claude Code du Mac. Mandat : `plans de travail/MANDAT-2027-01-01-assemblage-1.322.0.md`.

**Sommet jugé : `cee8d402c` (build 0101-1916). 40 demi-morceaux sur 40, 3 195 essais : 3 189 verts, 5 verts au second essai, 1 rouge, 96 sautés.** Jugé à 22 h 55, code 1. Le jeton écrit dans `../labo-codex-1.322.0` (non versionné) est ROUGE ; il ne vaut que pour ce sommet.

Le rouge (`parcours-8-commentaires:629`) est aussi fréquent sur la 1.321.0, en ligne : 11 sur 19 de chaque côté. Aucun rouge propre à la 1.322.0 sur ce sommet.

Rien n'est poussé sur `main` ni sur la branche d'assemblage, rien n'est fusionné ni mis en ligne.

## 1. Ouverture

| Mesure | Valeur |
|---|---|
| Redémarrage | 1er janv., 17 h 03 min 52 s |
| Secteur, mémoire libre | branché ; 88 % |
| Node, Playwright | 24.18.0 ; 1.66.1 (webkit-2413 déjà installé) |
| `origin/main` | `9ad50c4fe`, ancêtre du sommet, inchangé au jugement |

Aucune autre vérification en cours. L'état du verdict précédent est rangé sous `pw-morceaux-1.321.0-c2bdf2dc5`. Aucune demande du trousseau n'a bloqué un essai.

## 2. Trois sommets

| Sommet | Joué | Issue |
|---|---|---|
| `86ad70e4a` | Vitest (18 179 verts), liste courte | Arrêt : défaut grave (§ 3.1) |
| `4b81e29e9` | Vitest (18 180 verts), liste courte (79 verts), 23 demi-morceaux | Un rouge, banc à accorder (§ 3.2) ; 23 demi-morceaux sans autre rouge |
| `cee8d402c` | Vitest (18 180 verts), quatre bancs nommés (20 verts, dont 1 au second essai), 40 demi-morceaux | Ce rapport |

La liste courte entière a été jouée sur `4b81e29e9`, pas rejouée à part sur `cee8d402c` ; ses quinze bancs sont dans les 40 demi-morceaux.

## 3. Ce que le Mac a trouvé avant le sommet final

### 3.1 Une page rechargée n'enregistrait plus rien (corrigé par `4b81e29e9`)

- **Mesuré** sur `86ad70e4a`, WebKit, un seul onglet, page servie par la réserve hors ligne : après un rechargement, `db.setSync` rend `false`, l'état dit « actif », aucun écran. 8 fois sur 8. Sans réserve (http simple, `file://`) : 0 sur 8.
- **Cause, tracée** : WebKit rejette la demande de verrou de l'ancienne page après le départ de la nouvelle ; dans ce vieux code, `window.db` est déjà la base de la nouvelle page.
- **Après le correctif** : 0 sur 8 avec 300 ms entre les rechargements, 0 sur 8 avec 5 s.
- Trouvé par `reserve-hors-ligne-lot-b`, essai 5 (ligne 244) : rouge 5 fois sur 5, vert 3 fois sur 3 sur la 1.321.0.
- **Pas vérifié** : le vrai Safari, ni l'iPad.

### 3.2 `chargeur-apres-la-base-1-294:241` (accordé par `326e4282b`)

Le banc guettait `load` au moment où la base est demandée ; depuis la 1.322, cette demande attend le verrou, parfois après `load`. Reproduit avec un verrou retardé de 800 ms (2 sur 2). Que ce soit arrivé ainsi au demi-morceau 9a est une déduction. Les huit essais du banc sont verts sur `cee8d402c`.

### 3.3 `codex-garde-les-images-des-modeles:20`

Le WebKit d'essai refuse un Blob dans IndexedDB. Banc accordé, vert depuis.

## 4. Verdict

De 19 h 50 à 22 h 55, un demi-morceau à la fois, sous `caffeinate`, dans l'ordre joué : d'abord ceux que la reconnaissance n'avait pas vus. Au premier plan, sauf la fin du 9b, passée en arrière-plan à la limite de dix minutes de l'outil, sans autre essai à côté.

| Demi | Fin | Durée | Verts / second essai / rouges / sautés | Mémoire libre |
|---|---|---|---|---|
| 12b | 19 h 53 | 196 s | 41 / 0 / 0 / 0 | 81 → 80 % |
| 13a | 19 h 56 | 206 s | 70 / 0 / 0 / 0 | 80 → 79 % |
| 13b | 20 h 01 | 301 s | 80 / 0 / 0 / 2 | 79 → 79 % |
| 14a | 20 h 06 | 272 s | 91 / 0 / 0 / 1 | 79 → 79 % |
| 14b | 20 h 11 | 287 s | 92 / 0 / 0 / 1 | 79 → 79 % |
| 15a | 20 h 16 | 297 s | 104 / 0 / 0 / 0 | 79 → 80 % |
| 15b | 20 h 19 | 165 s | 47 / 0 / 0 / 0 | 80 → 79 % |
| 16a | 20 h 21 | 164 s | 66 / 0 / 0 / 5 | 78 → 80 % |
| 16b | 20 h 24 | 148 s | 53 / 1 / 0 / 2 | 80 → 80 % |
| 17a | 20 h 27 | 193 s | 72 / 0 / 0 / 0 | 80 → 79 % |
| 17b | 20 h 29 | 136 s | 59 / 1 / 0 / 1 | 80 → 79 % |
| 18a | 20 h 34 | 283 s | 94 / 0 / 0 / 2 | 80 → 80 % |
| 18b | 20 h 37 | 165 s | 79 / 0 / 0 / 1 | 80 → 79 % |
| 19a | 20 h 44 | 397 s | 112 / 0 / 0 / 8 | 80 → 80 % |
| 19b | 20 h 47 | 219 s | 67 / 0 / 0 / 2 | 80 → 80 % |
| 20a | 20 h 54 | 412 s | 97 / 1 / 0 / 0 | 80 → 81 % |
| 20b | 20 h 56 | 119 s | 56 / 0 / 0 / 1 | 81 → 81 % |
| 1a | 21 h 00 | 189 s | 82 / 0 / 0 / 1 | 81 → 80 % |
| 1b | 21 h 08 | 513 s | 135 / 1 / 0 / 5 | 81 → 82 % |
| 2a | 21 h 10 | 115 s | 50 / 0 / 0 / 1 | 82 → 81 % |
| 2b | 21 h 13 | 179 s | 61 / 0 / 0 / 0 | 81 → 82 % |
| 3a | 21 h 17 | 222 s | 76 / 0 / 0 / 1 | 82 → 82 % |
| 3b | 21 h 20 | 169 s | 91 / 0 / 0 / 13 | 82 → 82 % |
| 4a | 21 h 23 | 208 s | 67 / 0 / 0 / 1 | 82 → 81 % |
| 4b | 21 h 28 | 258 s | 94 / 0 / 0 / 1 | 82 → 81 % |
| 5a | 21 h 33 | 306 s | 89 / 0 / 0 / 2 | 81 → 81 % |
| 5b | 21 h 37 | 245 s | 66 / 0 / 0 / 0 | 81 → 82 % |
| 6a | 21 h 45 | 497 s | 111 / 0 / 0 / 2 | 81 → 82 % |
| 6b | 21 h 50 | 281 s | 70 / 0 / 0 / 0 | 81 → 82 % |
| 7a | 21 h 54 | 214 s | 80 / 1 / 0 / 6 | 82 → 81 % |
| 7b | 22 h 00 | 395 s | 67 / 0 / 0 / 0 | 82 → 82 % |
| 8a | 22 h 05 | 287 s | 86 / 0 / 0 / 4 | 81 → 82 % |
| 8b | 22 h 13 | 442 s | 69 / 0 / 0 / 0 | 82 → 81 % |
| 9a | 22 h 18 | 337 s | 90 / 0 / 0 / 1 | 81 → 81 % |
| 9b | 22 h 29 | 636 s | 90 / 0 / 0 / 5 | 81 → 81 % |
| 10a | 22 h 33 | 247 s | 94 / 0 / 0 / 8 | 81 → 81 % |
| 10b | 22 h 41 | 457 s | 86 / 0 / 1 / 6 | 81 → 81 % |
| 11a | 22 h 46 | 280 s | 89 / 0 / 0 / 0 | 81 → 81 % |
| 11b | 22 h 51 | 301 s | 89 / 0 / 0 / 9 | 81 → 81 % |
| 12a | 22 h 55 | 262 s | 77 / 0 / 0 / 4 | 81 → 80 % |

### 4.1 Le rouge

`parcours-8-commentaires-2026-11-09:629`, « 820 px : aucun avis ne couvre la bulle… », ligne 189, rouge aux deux essais du 10b.

| Version | Essai seul, sans reprise, en alternance |
|---|---|
| 1.322.0 (`cee8d402c`) | 11 rouges sur 19 |
| 1.321.0 (`c2bdf2dc5`) | 11 rouges sur 19 |

- Même instruction partout. Déjà vert au second essai seulement, à cette ligne, à la 1.320.0 et à la 1.321.0.
- Son titre figure dans `_familles20261126` de `scripts/playwright-baseline.json`, une note d'histoire, mais plus dans les listes que le juge lit : il compte donc comme hors base. Pendant le verdict, j'ai d'abord dit à tort qu'il était à la base.
- Cas 1 de la règle 18 : il peut entrer aux intermittentes, avec cette mesure et une fiche. C'est au fil d'assemblage de le faire ; je n'ai pas touché à la base.

### 4.2 Les 5 verts au second essai

- `comparaison-parcours-guide:158` (ligne 177), `exports-2026-12-01:58` (ligne 114), `texte-troue-reperes-enonces:173` (ligne 196) : instructions relevées au rapport de la 1.321.0.
- `reunir-en-une-copie-1231:275` (ligne 299, la page passée à la pipette reste teintée) : absente des verdicts gardés depuis la 1.303.0. Rejouée seule en alternance : 4 rouges sur 26 sur la 1.322.0, 2 sur 26 sur la 1.321.0, même instruction et même valeur. Instable des deux côtés ; cause non cherchée.
- `dissection-legende-2026-11-12:237`, 1180 × 820 (ligne 262, un nom sous une pastille) : absente des verdicts gardés depuis la 1.303.0. Rejouée seule : 0 rouge sur 8 de chaque côté. L'échec n'est pas revenu ; cause non établie.

`appreciation-enseignement-2026-12-24:65` (ligne 110), vert au second essai dans les quatre bancs nommés, est vert au premier essai dans le verdict ; instruction relevée à la 1.321.0.

## 5. Points d'attention du mandat

- **(a), (e) à (h)** : aucun rouge ne s'y rapporte. Pas de mesure à la main en plus des bancs.
- **(b)** : aucun rouge dans un banc à deux pages.
- **(c)** : `un-seul-onglet-2027-01-01` vert (2 essais). La reprise de force après 2 secondes (`steal`) d'un onglet endormi n'est jouée par aucun essai de ce banc : à essayer à la main sur iPad, comme le mandat le prévoit.
- **(d)** : aucun rouge de démarrage. La durée du démarrage n'a pas été mesurée à part.
- **(i)** : fait, §§ 3 et 4.
- « Target page, context or browser has been closed » (#1349) n'apparaît dans aucun résumé des 40 demi-morceaux.

## 6. Mémoire

81 % au premier demi-morceau, 80 % au dernier, 78 % au plus bas. Garde (70 %) ni forcée ni atteinte.

## 7. Suite

Le verdict n'est pas vert, donc la condition « si Safari est vert » n'est pas remplie telle quelle. Les arbres `../labo-codex-1.322.0` et `../labo-codex-1.321.0` sont gardés. Les scripts des mesures sont hors du dépôt, dans `~/Library/Caches/labo-codex-verdict/assemblage-1.322.0/diagnostic/`. Tout nouveau sommet, même pour la base des rouges connus, demande un nouveau jugement.
