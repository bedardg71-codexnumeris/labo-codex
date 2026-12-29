# Rapport : verdict WebKit de la 1.310.0 — SUSPENDU par la garde de mémoire sur `3a3aff4dc` (9 demi-morceaux sur 40, aucun rouge neuf)

Écrit le 28 déc. 2026, 22 h 50 (heure du Mac), par la session de Claude Code du Mac. Mandat : `plans de travail/MANDAT-2026-12-28-assemblage-1.310.0.md`.

**Aucun verdict n'est rendu, aucun jeton n'est écrit.** Arrêt après 5a : mémoire libre à 53 %, 54 % après dix minutes d'attente. Neuf demi-morceaux joués : 653 verts, 8 verts au second essai, 4 rouges connus, 17 sautés.

Rien n'est poussé sur `main` ni sur la branche d'assemblage. Ce rapport est sur `claude/project-thread-z234a5`, où le sommet `3a3aff4dc` est fusionné.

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

## 4. Verdict : neuf demi-morceaux, puis la garde

| Demi | Fin | Durée | Verts / second essai / rouges / sautés | Mémoire libre | Compresseur |
|---|---|---|---|---|---|
| 1a | 21 h 57 | 145 s | 41 / 1 / 0 / 0 | 85 → 80 % | 0,8 → 0,8 Go |
| 1b | 22 h 01 | 246 s | 100 / 2 / 0 / 2 | 83 → 85 % | 0,8 → 0,8 Go |
| 2a | 22 h 04 | 161 s | 70 / 1 / 0 / 0 | 85 → 79 % | 0,8 → 1,7 Go |
| 2b | 22 h 07 | 190 s | 60 / 1 / 0 / 5 | 79 → 77 % | 1,7 → 1,9 Go |
| 3a | 22 h 16 | 527 s | 84 / 0 / 2 / 1 | 77 → 65 % | 1,9 → 3,8 Go |
| 3b | 22 h 22 | 378 s | 85 / 1 / 0 / 4 | 66 → 65 % | 3,8 → 3,9 Go |
| 4a | 22 h 29 | 385 s | 93 / 1 / 2 / 1 | 65 → 63 % | 3,9 → 4,2 Go |
| 4b | 22 h 32 | 167 s | 52 / 0 / 0 / 4 | 63 → 61 % | 4,2 → 4,3 Go |
| 5a | 22 h 38 | 350 s | 68 / 1 / 0 / 0 | 61 → 53 % | 4,3 → 5,5 Go |

### 4.1 Les quatre rouges, tous connus

| Demi | Essai | Instruction | Référence |
|---|---|---|---|
| 3a | `je-regarde-lire-ta-classe-2026-11-22:62` (deux formats) | `deux-temps-de-banc.js:88`, deux fois | 1.309.0, même ligne |
| 4a | `je-regarde-recevoir-2026-11-17:106` (deux formats) | `recevoir-modele-de-banc.js:183`, deux fois | 1.309.0, même ligne |

### 4.2 Les huit verts au second essai

| Demi | Essai | Premier essai | § 0.5 de la 1.309.0 ou de la 1.308.0 |
|---|---|---|---|
| 1a | `tableau-notation-note-chiffree-2026-12-20:134` | :150 | même ligne |
| 1b | `planif-menu-vue:466` | :47, `page.goto` dépassé (15 s) | **absent** ; mise en place, avant toute vérification |
| 1b | `seuils-une-source:30` | :47 | même ligne |
| 2a | `je-regarde-evaluer-2026-11-18:338` | `deux-temps-de-banc.js:157` (#1344) | même ligne (1.308.0) |
| 2b | `evaluation-lot-2026-11-27:191` | :185 | même ligne |
| 3b | `palette-retroaction-compacte:240` | :252, délai de 8 s | même ligne |
| 4a | `copie-demo-bibliotheque-31-oct:51` | :110 | même ligne |
| 5a | `tampons-observation-lot-1-regler:429` | délai de 30 s | **absent** |

### 4.3 La garde

Relevé minute par minute de 22 h 38 à 22 h 47, aucun navigateur de banc ouvert : 53 à 55 %, avec un creux à 45 % à 22 h 39 ; compresseur de 5,46 à 5,32 Go ; 52 Go de pages stockées.

- **Fait.** Les deux plus grosses pertes sont 3a (12 points, 1,9 Go) et 5a (8 points, 1,2 Go). 3a porte `je-regarde-lire-ta-classe`, rouge connu qui épuise ses délais. Au premier passage de la 1.309.0, le demi-morceau qui le portait (1a) avait coûté lui aussi 12 points et 1,8 Go.
- **Fait.** Les processus visibles n'en portent qu'une petite part (`WindowServer` 200 Mo, l'application Claude 115 et 61 Mo).
- **Non établi.** La cause. Deux passages du même banc avec la même perte ne prouvent pas qu'il en est la source : il partage son demi-morceau avec quatorze autres.

## 5. Points d'attention du mandat

Dans ce qui a été joué : (a) aucun écart de note ni de niveau ; (b) et (c) les bancs neufs de la comparaison sont verts au point 3 ; (d) aucune erreur de page venue de `js/db.js` ou de `js/modes.js` ; (i) aucun rouge sur `toBeFocused`.

## 6. Délégation (règle 18)

Aucun cas.

## 7. Pour reprendre

- État du verdict : `~/Library/Caches/labo-codex-verdict/pw-morceaux/` (sha `3a3aff4dc`, 9 passages reçus, à jouer : 5b à 20b). Il survit à un redémarrage et se reprend tant que le sommet ne change pas.
- Relevés et scripts : `~/Library/Caches/labo-codex-verdict/assemblage-1.310.0/`.
- Redémarrage du Mac, puis reprise à 5b : 31 demi-morceaux, environ 2 h 30 d'après la 1.309.0.

## 8. Non fait

- 31 demi-morceaux sur 40, `juger`, le jeton.
- Aucun instable rejoué seul, aucun rejeu sur `main`.
- Safari, l'iPad.
