# Rapport : verdict WebKit de la 1.310.0 — VERT sur `3a3aff4dc` (code 0, 40 demi-morceaux sur 40, 19 rouges tous connus)

Écrit le 29 déc. 2026, 1 h 25 (heure du Mac), par la session de Claude Code du Mac. Mandat : `plans de travail/MANDAT-2026-12-28-assemblage-1.310.0.md`. Remplace le rapport d'arrêt du 28 déc., 22 h 50 (`0c6d5deb2`).

**Verdict vert, jeton écrit pour `3a3aff4dc`.** 2 698 essais joués : 2 654 verts, 25 verts au second essai, 19 rouges tous à la base, 86 sautés. **Aucun rouge neuf, aucun demi-morceau rejoué**, aucun rejeu sur `main` nécessaire.

Le verdict s'est joué en deux temps, sur le même sommet : 1a à 5a avant l'arrêt de la garde de mémoire (28 déc., 22 h 38), 5b à 20b après un redémarrage du Mac par Grégoire (23 h 04).

Rien n'est poussé sur `main` ni sur la branche d'assemblage. Ce rapport est sur `claude/project-thread-z234a5`, où le sommet `3a3aff4dc` est fusionné. À 1 h 18, `origin/main` (`1ae2f7647`) et le sommet n'avaient pas bougé.

## 1. Ouverture

| Mesure | Valeur |
|---|---|
| Sommet de `assemblage/1.310.0-2026-12-28` | `3a3aff4dc`, celui du lancement |
| `origin/main` | `1ae2f7647`, celui du lancement, ancêtre du sommet |
| Node | 24.18.0 |
| Dernier redémarrage | 28 déc., 21 h 41 min 24 s (verdict de la 1.309.0 fini à 21 h 35) |
| Mémoire libre | 86 à 87 % |
| Charge | 6,9 (21 h 48) |
| Alimentation | secteur |
| Autre vérification en cours | aucune |

Arbre `../labo-codex-1.310.0` créé, `npm ci` fait (build 1228-1539). État du verdict précédent rangé sous `pw-morceaux-1.309.0-c66fa009e`, son jeton copié dans `assemblage-1.309.0/jeton-final.json` ; rien d'effacé. L'arbre `../labo-codex-1.309.0`, propre, est retiré.

## 2. Vitest

16 909 verts sur 16 909, 1 215 fichiers, 61 s.

## 3. Bancs du point 3

Neuf bancs joués ensemble (21 h 53 à 21 h 55) : les trois neufs, les trois touchés, les trois `comparateur-*`. **45 verts du premier coup, 9 sautés, aucun rouge, aucun instable.** Tous sont dans le plan (595 bancs).

## 4. Verdict complet

| Demi | Fin | Durée | Verts / second essai / rouges / sautés | Mémoire libre |
|---|---|---|---|---|
| 1a | 21 h 57 | 144 s | 41 / 1 / 0 / 0 | 85 → 80 % |
| 1b | 22 h 01 | 246 s | 100 / 2 / 0 / 2 | 83 → 85 % |
| 2a | 22 h 04 | 161 s | 70 / 1 / 0 / 0 | 85 → 79 % |
| 2b | 22 h 07 | 190 s | 60 / 1 / 0 / 5 | 79 → 77 % |
| 3a | 22 h 16 | 526 s | 84 / 0 / 2 / 1 | 77 → 65 % |
| 3b | 22 h 22 | 379 s | 85 / 1 / 0 / 4 | 66 → 65 % |
| 4a | 22 h 29 | 385 s | 93 / 1 / 2 / 1 | 65 → 63 % |
| 4b | 22 h 32 | 167 s | 52 / 0 / 0 / 4 | 63 → 61 % |
| 5a | 22 h 38 | 350 s | 68 / 1 / 0 / 0 | 61 → 53 % |
| 5b | 23 h 11 | 159 s | 47 / 1 / 0 / 0 | 89 → 87 % |
| 6a | 23 h 16 | 248 s | 65 / 0 / 0 / 0 | 87 → 86 % |
| 6b | 23 h 17 | 75 s | 32 / 0 / 0 / 0 | 86 → 85 % |
| 7a | 23 h 21 | 222 s | 58 / 0 / 0 / 0 | 86 → 86 % |
| 7b | 23 h 25 | 277 s | 64 / 0 / 0 / 0 | 86 → 86 % |
| 8a | 23 h 30 | 293 s | 53 / 0 / 1 / 0 | 86 → 86 % |
| 8b | 23 h 33 | 152 s | 52 / 0 / 1 / 1 | 86 → 86 % |
| 9a | 23 h 35 | 113 s | 54 / 0 / 0 / 0 | 86 → 86 % |
| 9b | 23 h 39 | 248 s | 80 / 0 / 0 / 1 | 86 → 85 % |
| 10a | 23 h 42 | 206 s | 71 / 0 / 0 / 0 | 86 → 86 % |
| 10b | 23 h 45 | 130 s | 58 / 0 / 0 / 0 | 83 → 86 % |
| 11a | 23 h 48 | 184 s | 39 / 2 / 4 / 0 | 86 → 86 % |
| 11b | 23 h 53 | 302 s | 69 / 0 / 0 / 1 | 85 → 86 % |
| 12a | 23 h 58 | 274 s | 58 / 0 / 0 / 1 | 84 → 86 % |
| 12b | 00 h 00 | 153 s | 40 / 1 / 0 / 1 | 86 → 86 % |
| 13a | 00 h 04 | 234 s | 57 / 1 / 0 / 1 | 86 → 86 % |
| 13b | 00 h 13 | 537 s | 136 / 1 / 0 / 1 | 84 → 85 % |
| 14a | 00 h 16 | 184 s | 64 / 0 / 0 / 1 | 84 → 85 % |
| 14b | 00 h 20 | 234 s | 68 / 0 / 0 / 1 | 85 → 85 % |
| 15a | 00 h 23 | 147 s | 48 / 0 / 0 / 5 | 84 → 84 % |
| 15b | 00 h 27 | 260 s | 68 / 1 / 0 / 1 | 85 → 84 % |
| 16a | 00 h 30 | 190 s | 53 / 0 / 1 / 4 | 83 → 84 % |
| 16b | 00 h 34 | 192 s | 65 / 0 / 0 / 6 | 84 → 85 % |
| 17a | 00 h 37 | 171 s | 74 / 0 / 1 / 2 | 84 → 85 % |
| 17b | 00 h 43 | 382 s | 75 / 0 / 0 / 8 | 85 → 84 % |
| 18a | 00 h 47 | 211 s | 91 / 0 / 1 / 6 | 84 → 84 % |
| 18b | 00 h 51 | 239 s | 71 / 1 / 1 / 8 | 85 → 85 % |
| 19a | 00 h 57 | 366 s | 72 / 0 / 1 / 2 | 85 → 84 % |
| 19b | 01 h 09 | 699 s | 94 / 3 / 4 / 16 | 84 → 85 % |
| 20a | 01 h 14 | 287 s | 68 / 6 / 0 / 1 | 84 → 84 % |
| 20b | 01 h 17 | 222 s | 57 / 0 / 0 / 1 | 84 → 84 % |

### 4.1 Les 19 rouges, tous connus à la même instruction

| Demi | Essai | Instruction | Référence |
|---|---|---|---|
| 3a | `je-regarde-lire-ta-classe-2026-11-22:62` (deux formats) | `deux-temps-de-banc.js:88` | 1.309.0 |
| 4a | `je-regarde-recevoir-2026-11-17:106` (deux formats) | `recevoir-modele-de-banc.js:183` | 1.309.0 |
| 8a | `perspective-coins-2026-11-17:81` | :155 | 1.309.0 |
| 8b | `aide-lot-2c-bis-1152:38` | :52 | 1.309.0 |
| 11a | `pied-de-page-et-assistance-2026-11-10:42` (quatre formes) | :53 (#1354) | 1.309.0 |
| 16a | `groupe-nomme-son-cours-872b:22` | :202 | 1.309.0 |
| 17a | `lot-a-anonymisation-enregistre:416` | :437 | 1.309.0 |
| 18a | `accueil-epure-2026-11-07:166` | :168 (#1354) | 1.309.0 |
| 18b | `parcours-8-commentaires-2026-11-09:623` | :237, mêmes deux contours | 1.309.0 |
| 19a | `profil-942-lecon-manquee:122` | :212 | 1.309.0 |
| 19b | `je-regarde-commentaires-2026-11-22:79` (deux formats) | `deux-temps-de-banc.js:88` ; une fois `trois-modeles-de-banc.js:45` | 1.309.0 |
| 19b | `nous-faisons-recevoir-2026-11-19:130` (deux formats) | `classe-de-banc.js:77` | 1.309.0 |

`ortho-parcours-ouvrir-ton-service:200` (#1357), rouge à la 1.309.0, est passé cette fois.

Quatre essais de la base sont verts (« réparées » au jugement) : `carte-aide-materiel-2026-11-13` I1 à 1180 × 820, `demo-deja-ouverte-troisieme-groupe-2026-11-23` (deux formats), `nous-faisons-evaluer-2026-11-20` à 1180 × 820. Un seul passage vert ne suffit pas à les retirer de la base.

### 4.2 Les 25 verts au second essai

**Dix-neuf déjà relevés** aux rapports 1.305.0 à 1.309.0 : `tableau-notation-note-chiffree:134` (:150), `seuils-une-source:30` (:47), `je-regarde-evaluer:338` (`deux-temps-de-banc.js:157`), `evaluation-lot-2026-11-27:191` (:185), `palette-retroaction-compacte:240` (:252), `copie-demo-bibliotheque-31-oct:51` (:110), `evaluer-868:212` (:227), `bulle-fixe-2026-11-19:28` (:57), `texte-troue-badges-dans-la-phrase:60` (:159), `parcours-2-ma-classe:236` (:214), `grilles-sous-criteres-condense:53` (:88), `exports-2026-12-01:58` (:114), `lot4-gabarit-algo-cartes:92` (:124), `je-regarde-cibles-2026-11-23:125` à 820 × 1180 (`deux-temps-de-banc.js:157`), `entree-demo-2026-11-30:159` (deux formats, :125), `parcours-fleches-2026-11-10:425` (`releve-bulle.js:216`), `codex-1281-lot-a-demo-et-ouverture:277` et `:399` (`deux-temps-de-banc.js:157`).

**Six absents des rapports 1.305.0 et 1.307.0 à 1.309.0** :

| Demi | Essai | Premier essai | Lecture |
|---|---|---|---|
| 1b | `planif-menu-vue:466` | :47, `page.goto` dépassé (15 s) | mise en place, avant toute vérification |
| 5a | `tampons-observation-lot-1-regler:429` | délai de 30 s, sans instruction | non expliqué |
| 20a | `codex-1281-lot-a-demo-et-ouverture:160`, `:181`, `:231`, `:368` | `deux-temps-de-banc.js:157` (#1344) | même instruction que `:277` et `:399`, déjà connus |

`codex-1281-lot-a-demo-et-ouverture` a donc six essais verts au second essai dans ce passage, contre un à la 1.309.0. L'instruction est celle de #1344 ; la cause de cette hausse n'est pas mesurée.

### 4.3 La garde de mémoire (28 déc., 22 h 38)

Mémoire libre à 53 % après 5a, 54 % après dix minutes d'attente sans navigateur ouvert (creux à 45 %) ; compresseur à 5,3 Go. Arrêt, puis redémarrage par Grégoire.

- **Fait.** Avant le redémarrage, 3a (avec `je-regarde-lire-ta-classe`) a coûté 12 points et 5a 8 points. Après, de 5b à 20b, la mémoire est restée entre 83 et 89 % et le compresseur sous 0,7 Go.
- **Fait.** Même déroulé qu'à la 1.309.0 : perte dans les premiers demi-morceaux, stabilité après le second redémarrage.
- **Non établi.** La cause. Le premier redémarrage (21 h 41) n'a pas suffi, le second oui.

## 5. Points d'attention du mandat

- (a) Aucun écart de note ni de niveau parmi les rouges et les instables.
- (b), (c), (d) Les bancs neufs de la comparaison (12b, 13b), de la relecture (11b) et les trois `comparateur-*` (14b, 15b, 16b) sont verts du premier coup, au point 3 et au verdict. Je n'ai pas fait de contrôle à la main au-delà de ces bancs.
- (d) Aucune trace de `db.js` ni de `modes.js` dans les erreurs des 40 rapports bruts.
- (i) Aucun rouge sur `toBeFocused`.

## 6. Délégation (règle 18)

Aucun cas. L'accord de Grégoire du 28 déc., 21 h 49 (« Si un essai déjà instable est rouge deux fois, rejoue son demi-morceau une fois et juge sur ce second passage ») n'a pas eu à servir.

## 7. État du Mac

- Jeton : `../labo-codex-1.310.0/scripts/.verdict-playwright.json` (non versionné), sha `3a3aff4dc`, code 0.
- État et rapports bruts : `~/Library/Caches/labo-codex-verdict/pw-morceaux/`. Relevés et scripts : `~/Library/Caches/labo-codex-verdict/assemblage-1.310.0/`.
- `../labo-codex-1.310.0` est gardé jusqu'à la mise en ligne. Aucun arbre de base n'a été créé.

## 8. Non fait

- La mise en ligne : elle se fait depuis le nuage.
- Aucun instable rejoué seul, aucune fiche ouverte ni mise à jour.
- Safari, l'iPad.
