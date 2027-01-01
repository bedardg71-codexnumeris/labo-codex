# Rapport final : verdict WebKit de la 1.319.0 — VERT

Écrit le 1er janv. 2027 (heure du Mac) par la session de Claude Code du Mac. Remplace le rapport d'étape (`abdaae8b2`). Mandat : `plans de travail/MANDAT-2026-12-31-assemblage-1.319.0.md`.

**Sommet jugé : `fdbe116a2a788b22c0e139d308e6cd2f1db3ecfd`. 40 demi-morceaux sur 40, 3 161 essais : 3 154 verts, 7 verts au second essai, 0 rouge, 96 sautés.** Jugé à 1 h 59, code 0. Le jeton est écrit dans `../labo-codex-1.319.0` (non versionné) ; il ne vaut que pour ce sommet.

Après le jugement, `je-regarde-recevoir`, B · 1180 × 820, rejoué six fois sans reprise : 6 verts sur 6 (§ 5).

Rien n'est poussé sur `main` ni sur la branche d'assemblage, rien n'est fusionné ni mis en ligne.

## 1. Ouverture

| Mesure | Valeur |
|---|---|
| Redémarrages | 31 déc., 20 h 50 min 21 s ; 1er janv., 1 h 34 min 40 s (avant la reprise) |
| Secteur, mémoire libre | branché ; 87 %, puis 88 % à la reprise |
| Node, Playwright | 24.18.0 ; 1.66.1 (webkit-2413 installé, l'ancien WebKit gardé) |
| `origin/main` | `98bcbaf47`, ancêtre du sommet, inchangé au jugement |

Aucune autre vérification en cours. L'état du verdict précédent est rangé sous `pw-morceaux-1.318.0-621472c9e` ; rien n'est effacé. Aucune demande du trousseau n'a bloqué un essai.

## 2. Vitest

18 087 verts sur 18 087, 1 272 fichiers, sur `626ada7d2`, en deux moitiés simultanées. Pas rejoué ici sur `fdbe116a2`, qui ne change qu'un banc WebKit et le mandat.

## 3. Avant le verdict : la liste courte

Les 14 bancs, sur `626ada7d2` : 13 verts au premier essai, 1 rouge aux deux essais.

- `accueil-sans-recents-2026-12-31:47`, ligne 53 : `toBeFocused` après un clic de souris, reçu « inactive ». Mesuré sous WebKit : après un clic, l'élément actif est BODY ; au clavier (Espace), le focus revient sur l'interrupteur. Banc à accorder (point 4 i du mandat de la 1.316.0), pas un défaut.
- Accordé par le fil d'assemblage (`fdbe116a2`, règle 18, cas 2 ; seuls le banc et le mandat changent). Rejoué : 5 verts sur 5.

## 4. Verdict

Lancé à 21 h 23, suspendu à 0 h 10 par la garde de mémoire (69 %, seuil 70 %), repris à 1 h 39 après le redémarrage, sur le même sommet, sans rejouer les 33 premiers. Jugé à 1 h 59. Un demi-morceau à la fois, sous `caffeinate`, au premier plan, sauf la fin du 6b, passée en arrière-plan à la limite de dix minutes de l'outil, sans rien à côté. Le 16b a attendu minuit pour ne pas être à cheval sur deux dates.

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
| 17b | 1 h 41 | 83 s | 36 / 0 / 0 / 0 | 88 → 86 % |
| 18a | 1 h 44 | 217 s | 90 / 0 / 0 / 15 | 85 → 86 % |
| 18b | 1 h 47 | 141 s | 68 / 0 / 0 / 1 | 84 → 84 % |
| 19a | 1 h 50 | 181 s | 69 / 0 / 0 / 6 | 84 → 84 % |
| 19b | 1 h 52 | 136 s | 60 / 1 / 0 / 1 | 84 → 84 % |
| 20a | 1 h 55 | 172 s | 65 / 0 / 0 / 2 | 84 → 84 % |
| 20b | 1 h 59 | 214 s | 81 / 0 / 0 / 1 | 84 → 84 % |

### 4.1 Rouges

Aucun. Deux rouges connus de la base sont verts ici : `je-regarde-recevoir`, B · 820 × 1180, et `nous-faisons-recevoir`, voie des fichiers (1180 × 820).

### 4.2 Les 7 verts au second essai

**Cinq à une instruction déjà relevée pour le même essai**, d'après les rapports gardés sur le Mac (1.303.0 à 1.318.0) :
- `comparaison-parcours-guide:158` (ligne 177, l'ancienne 176) : la clé `demo_indicesPatternsRaI` en plus. Vu de la 1.312.0 à la 1.318.0.
- `parcours-8-commentaires:625` (ligne 185) : un avis a couvert la bulle. Vu à la 1.312.0.
- `texte-troue-reperes-enonces:173` (ligne 196). Vu aux 1.303.0, 1.304.0, 1.309.0 et 1.316.0.
- `critere-algorithmique-palette:169`, iPad portrait (ligne 228, l'ancienne 210) : la zone touchée saute de 20 px. Vu aux 1.312.0 et 1.314.0.
- `exports-2026-12-01:58` (ligne 114). Vu dans dix verdicts, de la 1.303.0 à la 1.315.0.

**Deux sans relevé antérieur à cette ligne** :
- `je-regarde-recevoir:106`, B · 1180 × 820 (`deux-temps-de-banc.js:91`) : la bulle est restée à « 9 sur 10 » au lieu de « 10 sur 10 » pendant 10 s. Cause non établie. Le format 820 × 1180, rouge connu de la base, est vert au premier essai.
- `ortho-observer-dans-les-services:71`, à 1180 px (ligne 58, demi-morceau 19b) : après « créer mon service », `body` n'a pas reçu la classe `vue-ortho` au premier essai. Je n'ai pas trouvé de relevé pour ce banc ; la même attente est déjà relevée dans d'autres bancs de la vue du service (1.311.0, 1.313.0, 1.314.0 notamment). Cause non établie, non rejoué.

## 5. Six passages de `je-regarde-recevoir`, B · 1180 × 820

Après le jugement, sur `fdbe116a2`, un à la fois, `--retries=0`, trace gardée en cas d'échec : **6 verts sur 6**, environ une minute chacun (1 h 59 à 2 h 05). L'échec « 9 sur 10 » n'est pas revenu : aucune trace à garder, et rien à rejouer sur `origin/main`.

Limite : les six passages sont joués seuls, avec l'enregistrement de la trace, à 82-84 % de mémoire libre au départ. Le premier essai du verdict était dans une suite, sans trace. Six verts n'excluent pas un échec rare ; la cause reste non établie.

## 6. Points d'attention du mandat

- **(a) à (f), (h), (i)** : aucun rouge ne s'y rapporte. Pas de mesure à la main en plus des bancs.
- **(g)** #1349 : « Target page, context or browser has been closed » n'apparaît dans aucun rapport des 40 demi-morceaux. Selon le mandat, la fiche peut se fermer.
- **(j)** : aucun rouge, donc aucune comparaison avec la version en ligne.
- **Date** : du 16b au 20b, joués après minuit, sans rouge.

## 7. Mémoire

Avant la suspension : de 81 à 85 % jusqu'au 7a, 79 → 71 % au 10b (le demi-morceau de `je-regarde-recevoir`), 71 → 69 % au 17a. Après l'arrêt, sans aucune suite en cours, elle a varié de 70 à 59 % : cette baisse-là ne vient pas des essais. Après le redémarrage : 84 à 88 % pendant les sept derniers demi-morceaux. Pendant les six passages : 82 %, puis 74 % à la fin du sixième et 76 % quelques minutes après. Cause non établie. Garde jamais forcée.

## 8. Suite

L'arbre `../labo-codex-1.319.0` est gardé jusqu'à la mise en ligne. Tout nouveau sommet demande un nouveau jugement, sauf le cas du point 3 bis du mandat.
