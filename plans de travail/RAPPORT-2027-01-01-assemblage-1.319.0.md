# Rapport d'étape : verdict WebKit de la 1.319.0 — SUSPENDU par la garde de mémoire, aucun rouge

Écrit le 1er janv. 2027, 0 h 20, complété à 0 h 33 (heure du Mac), par la session de Claude Code du Mac. Mandat : `plans de travail/MANDAT-2026-12-31-assemblage-1.319.0.md`.

**Sommet en cours de jugement : `fdbe116a2a788b22c0e139d308e6cd2f1db3ecfd`. 33 demi-morceaux sur 40 joués : 2 685 verts, 6 verts au second essai, 0 rouge, 70 sautés.** Aucun jeton n'est écrit : ce n'est PAS un verdict vert.

Restent 17b, 18a, 18b, 19a, 19b, 20a et 20b. La mémoire libre est à 69 % après le 17a et n'est pas remontée en dix minutes ; la garde est à 70 %. Arrêt, comme à la 1.313.0.

**Pour reprendre** : redémarrage du Mac par Grégoire, puis les sept demi-morceaux qui restent, puis le jugement. L'état des 33 premiers est gardé. **Ne rien pousser sur `assemblage/1.319.0-2026-12-31` d'ici là** : un nouveau sommet remet le verdict à zéro.

Rien n'est poussé sur `main` ni sur la branche d'assemblage, rien n'est fusionné ni mis en ligne.

## 1. Ouverture

| Mesure | Valeur |
|---|---|
| Dernier redémarrage | 31 déc., 20 h 50 min 21 s |
| Secteur, mémoire libre | branché ; 87 % |
| Node, Playwright | 24.18.0 ; 1.66.1 (webkit-2413 installé, l'ancien WebKit gardé) |
| `origin/main` | `98bcbaf47`, ancêtre du sommet, inchangé à 0 h 20 |

Aucune autre vérification en cours. L'état du verdict précédent est rangé sous `pw-morceaux-1.318.0-621472c9e` ; rien n'est effacé. Aucune demande du trousseau n'a bloqué un essai.

## 2. Vitest

18 087 verts sur 18 087, 1 272 fichiers, sur `626ada7d2`, en deux moitiés simultanées. Pas rejoué ici sur `fdbe116a2`, qui ne change qu'un banc WebKit et le mandat.

## 3. Avant le verdict : la liste courte

Les 14 bancs, sur `626ada7d2` : 13 verts au premier essai, 1 rouge aux deux essais.

- `accueil-sans-recents-2026-12-31:47`, ligne 53 : `toBeFocused` après un clic de souris, reçu « inactive ». Mesuré sous WebKit : après un clic, l'élément actif est BODY ; au clavier (Espace), le focus revient sur l'interrupteur. Banc à accorder (point 4 i du mandat de la 1.316.0), pas un défaut.
- Accordé par le fil d'assemblage (`fdbe116a2`, règle 18, cas 2 ; seuls le banc et le mandat changent). Rejoué : 5 verts sur 5.

## 4. Verdict (partiel)

Lancé à 21 h 23, suspendu à 0 h 10. Un demi-morceau à la fois, sous `caffeinate`, au premier plan, sauf la fin du 6b, passée en arrière-plan à la limite de dix minutes de l'outil, sans rien à côté. Le 16b a attendu minuit pour ne pas être à cheval sur deux dates.

| Demi | Fin | Durée | Verts / second essai / rouges / sautés | Mémoire libre |
|---|---|---|---|---|
| 1a | 21 h 27 | 293 s | 88 / 0 / 0 / 1 | 85 → 81 % |
| 1b | 21 h 30 | 173 s | 54 / 0 / 0 / 1 | 81 → 81 % |
| 2a | 21 h 37 | 400 s | 106 / 0 / 0 / 1 | 81 → 84 % |
| 2b | 21 h 43 | 363 s | 75 / 0 / 0 / 0 | 84 → 84 % |
| 3a | 21 h 51 | 441 s | 120 / 0 / 0 / 2 | 84 → 82 % |
| 3b | 21 h 57 | 391 s | 119 / 0 / 0 / 1 | 82 → 83 % |
| 4a | 22 h 04 | 386 s | 99 / 1 / 0 / 7 | 83 → 83 % |
| 4b | 22 h 13 | 524 s | 100 / 0 / 0 / 0 | 83 → 83 % |
| 5a | 22 h 18 | 329 s | 82 / 0 / 0 / 13 | 83 → 82 % |
| 5b | 22 h 25 | 382 s | 66 / 0 / 0 / 0 | 82 → 82 % |
| 6a | 22 h 29 | 261 s | 81 / 0 / 0 / 2 | 82 → 82 % |
| 6b | 22 h 37 | 443 s | 88 / 0 / 0 / 8 | 82 → 82 % |
| 7a | 22 h 39 | 149 s | 63 / 0 / 0 / 0 | 82 → 81 % |
| 7b | 22 h 46 | 410 s | 75 / 1 / 0 / 6 | 81 → 79 % |
| 8a | 22 h 52 | 392 s | 129 / 0 / 0 / 0 | 79 → 78 % |
| 8b | 22 h 59 | 381 s | 85 / 0 / 0 / 6 | 78 → 79 % |
| 9a | 23 h 03 | 220 s | 81 / 0 / 0 / 5 | 79 → 79 % |
| 9b | 23 h 07 | 245 s | 63 / 0 / 0 / 1 | 79 → 79 % |
| 10a | 23 h 10 | 213 s | 70 / 0 / 0 / 0 | 79 → 79 % |
| 10b | 23 h 15 | 271 s | 50 / 1 / 0 / 0 | 79 → 71 % |
| 11a | 23 h 21 | 352 s | 115 / 0 / 0 / 4 | 71 → 72 % |
| 11b | 23 h 23 | 138 s | 53 / 0 / 0 / 1 | 72 → 72 % |
| 12a | 23 h 27 | 214 s | 84 / 0 / 0 / 0 | 72 → 71 % |
| 12b | 23 h 30 | 191 s | 58 / 1 / 0 / 1 | 71 → 71 % |
| 13a | 23 h 36 | 332 s | 113 / 0 / 0 / 1 | 71 → 71 % |
| 13b | 23 h 39 | 210 s | 69 / 1 / 0 / 2 | 71 → 71 % |
| 14a | 23 h 43 | 229 s | 89 / 0 / 0 / 3 | 71 → 71 % |
| 14b | 23 h 47 | 204 s | 64 / 0 / 0 / 1 | 71 → 71 % |
| 15a | 23 h 49 | 152 s | 58 / 0 / 0 / 0 | 71 → 71 % |
| 15b | 23 h 51 | 136 s | 62 / 0 / 0 / 1 | 71 → 71 % |
| 16a | 23 h 57 | 339 s | 86 / 0 / 0 / 1 | 71 → 71 % |
| 16b | 0 h 02 | 152 s | 53 / 0 / 0 / 1 | 71 → 71 % |
| 17a | 0 h 10 | 470 s | 87 / 1 / 0 / 0 | 71 → 69 % |

### 4.1 Rouges

Aucun.

### 4.2 Les 6 verts au second essai

**Cinq à une instruction déjà relevée pour le même essai**, d'après les rapports gardés sur le Mac (1.303.0 à 1.318.0) :
- `comparaison-parcours-guide:158` (ligne 177, l'ancienne 176) : la clé `demo_indicesPatternsRaI` en plus. Vu de la 1.312.0 à la 1.318.0.
- `parcours-8-commentaires:625` (ligne 185) : un avis a couvert la bulle. Vu à la 1.312.0.
- `texte-troue-reperes-enonces:173` (ligne 196). Vu aux 1.303.0, 1.304.0, 1.309.0 et 1.316.0.
- `critere-algorithmique-palette:169`, iPad portrait (ligne 228, l'ancienne 210) : la zone touchée saute de 20 px. Vu aux 1.312.0 et 1.314.0.
- `exports-2026-12-01:58` (ligne 114). Vu dans dix verdicts, de la 1.303.0 à la 1.315.0.

**Un sans relevé antérieur à cette ligne** : `je-regarde-recevoir:106`, B · 1180 × 820 (`deux-temps-de-banc.js:91`) : la bulle est restée à « 9 sur 10 » au lieu de « 10 sur 10 » pendant 10 s. Cause non établie. Le format 820 × 1180, rouge connu de la base, est vert au premier essai.

## 5. Points d'attention du mandat, à ce stade

- **(a) à (f), (h), (i)** : aucun rouge ne s'y rapporte dans les 33 demi-morceaux joués. Pas de mesure à la main en plus des bancs.
- **(g)** #1349 : « Target page, context or browser has been closed » n'apparaît dans aucun rapport des 33 demi-morceaux. À confirmer sur les sept restants avant de fermer la fiche.
- **Date** : 16b et 17a, joués après minuit, sans rouge.

## 6. Mémoire

De 81 à 85 % jusqu'au 7a, 79 % au 10a. Deux baisses nettes : 79 → 71 % au 10b (le demi-morceau de `je-regarde-recevoir`, qui s'est joué deux fois) et 71 → 69 % au 17a. La mémoire compressée est passée d'environ 0,7 à 3,1 Go et n'est pas redescendue navigateurs fermés. Cause non établie. Garde jamais forcée.

Après l'arrêt, sans aucune suite en cours : 70 % à 0 h 20 ; la garde a refusé le 17b à 69 % quelques instants plus tard (rien lancé) ; 70 % de 0 h 23 à 0 h 25, puis 68 %, 62 %, 68 % et 59 % à 0 h 31. Cette dernière baisse ne vient donc pas des essais. Cause non établie.

## 7. Suite

L'arbre `../labo-codex-1.319.0` et l'état du verdict sont gardés. Ce rapport sera remplacé par le rapport final après la reprise.
