# Rapport : verdict WebKit de la 1.298.0 sur le Mac (25 déc. 2026, Toronto)

**Verdict NON RENDU : arrêt à 8 demi-morceaux sur 40.** Deux motifs, indépendants l'un de l'autre :

1. **Un rouge neuf, vert sur `main`** : `je-regarde-cours-2026-11-19:158`, géométrie de la palette des nœuds (§ 4). Règle 18, cas 3 : rien n'est publié.
2. **La mémoire libre est passée sous la garde** (54 %) après le demi-morceau 4b et n'est pas remontée en dix minutes (§ 5). La garde n'a pas été forcée.

Aucun jeton n'est écrit. Aucun fichier servi, aucun banc n'a été touché. Rien n'est poussé sur `main`.

## 1. Ouverture

| Mesure | Valeur |
|---|---|
| Sommet de `assemblage/1.298.0-2026-12-25` | `3edcd87eb874924e8e4f37a4ed1bf722a36a33ec` (= sha du lancement) |
| `origin/main` | `51aff29daeea70b6dfd87b8ccfc89e6702c6dd5e` (= sha du lancement), ancêtre du sommet |
| Node | 24.18.0 |
| Dernier redémarrage | 25 déc., 22 h 54 (après 19 h 15) |
| Secteur | oui |
| Mémoire libre | 89 % |
| Autre vérification en cours | aucune |
| Charge | 142 à 22 h 55 (redémarrage tout juste fait) ; attendue sous 8, atteinte à 22 h 59 |

Arbre à part `../labo-codex-1.298.0` (branche locale du même nom), `npm ci` dans `tests/`. L'état du verdict de la 1.296.0 est renommé `pw-morceaux-1.296.0-f33e65d86` ; rien n'est effacé. L'arbre `../labo-codex-1.296.0` est resté en place (`9a0f28d5f` ; son écart avec `origin/main` : `BACKLOG.md`, `RELAIS.md`, la base, un test unitaire ; aucun fichier servi).

## 2. Vitest entier

1 165 fichiers, 16 032 essais, tous verts (56 s).

## 3. Bancs du point 3

Les 18 bancs joués sous WebKit, en trois passages au premier plan (23 h 02 à 23 h 12) : 132 essais verts, 0 rouge, 5 sautés par construction (captures, un essai tactile).

- `parcours-5-monter-ton-cours` : vert au premier essai (point c).
- `cloture-trimestre-1293:97` : vert au premier essai (point d).
- Trois essais rouges au premier essai, verts au second, aucun aux intermittents de la base :
  - `palette-retroaction-compacte:240`, ligne 252, attente de 8 s dépassée ;
  - `seuils-une-source:30`, ligne 47 : la liste des fonds lue vide au lieu de trois entrées (lecture trop tôt ; aucune note ni aucun seuil en cause) ;
  - `parcours-2-ma-classe:236`, ligne 214, étape 1 : le champ du trimestre pas encore à l'écran (rouge connu sous WebKit de Linux sur la 1.296.0 aussi, selon le mandat).

Aucun des trois n'a été rejoué sur la 1.296.0 : le verdict s'est arrêté avant.

## 4. Verdict : 8 demi-morceaux joués (1a à 4b), 32 à jouer

Outil : `pas.sh` (hors dépôt), un demi-morceau par appel, au premier plan. `clore-un-trimestre-devenu-actif` est bien au découpage (morceau 15b, non joué). 561 bancs au découpage.

État partiel (fusion en lecture seule des huit rapports) : 452 essais, 443 verts, 5 instables, 4 rouges dont 3 connus, 9 sautés.

### Le rouge neuf : `je-regarde-cours-2026-11-19:158`

« Je regarde » de « Monter ton cours », 1180 × 820. Échec à la **ligne 117**, aux deux essais : `#planif-palette .planif-palette-btn[data-type="lecon"]` attendu « libre », lu « couvert par DIV.planif-palette-memo-zone » pendant les 6 s de l'attente. L'autre essai du banc est vert.

| Version | Quand (Toronto) | Résultat |
|---|---|---|
| 1.298.0 (`3edcd87eb`), dans le verdict (1b) | 23 h 17 et 23 h 18 | rouge, rouge, ligne 117 |
| 1.298.0, rejoué seul | 23 h 24 | rouge, rouge, ligne 117 |
| 1.296.0 (`../labo-codex-1.296.0`, fichiers servis de `main`), rejoué seul | 23 h 26 | vert (les deux essais du banc) |
| 1.296.0, verdict du 25 déc. | – | vert |

Faits : le fichier du banc est identique sur les deux versions ; il n'est ni aux échecs connus ni aux intermittents ; tous les passages précèdent minuit, la date n'est pas en cause. Inférence, non mesurée : l'échelle des tailles et la hauteur des contrôles (demandes 287 à 293 et 295) agrandissent la palette des nœuds, et la zone du mémo recouvre le bouton « leçon » à 1180 × 820. Je n'ai pas mesuré de combien. C'est le point (b) du mandat : rouge de géométrie, vert sur `main`, donc défaut du lot. **Règle 18, cas 3 : arrêt.** Aucune délégation (cas 1 ou 2) n'a été exercée.

### Rouges connus (à la base)

- `aide-lot-2c-bis-1152:38`, ligne 52 ;
- `je-regarde-lire-ta-classe-2026-11-22:62`, ligne 87, à 1180 × 820 et à 820 × 1180.

### Instables (rouge puis vert), heures de Toronto

| Banc | Ligne de l'échec | Heure |
|---|---|---|
| `planif-planificateur-dates:68` | 39 (ouverture de la page > 15 s) | 23 h 23 |
| `texte-troue-reperes-enonces:173` | 196 | 23 h 28 |
| `evaluation-lot-2026-11-27:191` | 185 | 23 h 30 |
| `palettes-une-famille:67` (1180 × 820) | délai de l'essai | 23 h 38 |
| `registre-longitudinal-915:368` | 424 | 23 h 40 |

Cinq instables sur 452 essais ; je n'ai pas vérifié lesquels sont aux intermittents de la base, ni rejoué aucun sur la 1.296.0.

## 5. Mémoire

| Passage | Fin | Durée | Libre avant → après | Compresseur avant → après |
|---|---|---|---|---|
| 1a | 23 h 16 | 201 s | 82 → 81 % | 1 369 → 1 396 Mo |
| 1b | 23 h 19 | 199 s | 81 → 78 % | 1 396 → 1 988 Mo |
| 2a | 23 h 23 | 256 s | 78 → 77 % | 1 988 → 2 052 Mo |
| (trois rejeux de `je-regarde-cours`) | 23 h 26 | – | 77 → 73 % | 2 052 → 2 759 Mo |
| 2b | 23 h 29 | 134 s | 72 → 71 % | 2 759 → 3 036 Mo |
| 3a | 23 h 32 | 222 s | 71 → 70 % | 3 036 → 3 307 Mo |
| 3b | 23 h 35 | 169 s | 69 → 69 % | 3 299 → 3 464 Mo |
| 4a | 23 h 40 | 293 s | 69 → 68 % | 3 464 → 3 590 Mo |
| 4b | 23 h 45 | 281 s | 68 → **54 %** | 3 586 → **5 420 Mo** |

Après 4b, `pas.sh` a refusé de poursuivre (code 6). Attente de dix minutes sans rien lancer : 56 % à 23 h 54, 54 % à 23 h 56. Aucun reste de Playwright ; aucun processus ne porte cette mémoire compressée (le plus gros en tient 225 Mo). Au verdict de la 1.296.0, la mémoire libre était restée à 82-83 % et le compresseur à 630-680 Mo.

Fait : les trois plus fortes hausses du compresseur suivent les passages où un banc « Je regarde » échoue (1b et les rejeux : `je-regarde-cours` ; 4b : `je-regarde-lire-ta-classe`, 150 s). Inférence, non établie : un parcours qui échoue laisse de la mémoire que le système ne rend pas. Autre cause possible, non écartée : le redémarrage datait de vingt minutes et l'indexation du système tournait encore.

## 6. Ce qu'il faut pour reprendre

- Le lot doit d'abord corriger le recouvrement du bouton « leçon » : le sommet changera, donc le verdict repartira de zéro.
- Le Mac doit être redémarré avant un nouveau verdict (la mémoire compressée ne redescend pas).
- L'état partiel reste dans `~/Library/Caches/labo-codex-verdict/pw-morceaux` (sha `3edcd87eb`) ; il se reprend tel quel si le sommet ne change pas.
- Les arbres `../labo-codex-1.298.0` et `../labo-codex-1.296.0` sont en place.

## 7. Ce que ce rapport ne couvre pas

Les 32 demi-morceaux non joués, dont `clore-un-trimestre-devenu-actif` dans le verdict (vert au point 3), et tout ce que le mandat exclut déjà (Safari lui-même, l'iPad, l'œil humain sur les tailles).
