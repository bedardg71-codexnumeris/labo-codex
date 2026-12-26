# Rapport : second verdict WebKit de la 1.298.0 sur le Mac (26 déc. 2026, Toronto)

**Verdict NON RENDU : arrêt à 11 demi-morceaux sur 40, par la garde de mémoire.** Aucun rouge neuf. Aucun jeton n'est écrit. Aucun fichier servi, aucun banc n'a été touché. Rien n'est poussé sur `main`.

Trois faits à retenir :

1. Le défaut du premier verdict est corrigé : `je-regarde-cours-2026-11-19` est vert au premier essai, au point 3 et dans le verdict (1b).
2. Sur 629 essais joués dans le verdict, les 6 rouges sont à la base, à la même ligne qu'au verdict de la 1.296.0.
3. La mémoire n'est pas une affaire de version : le banc `je-regarde-lire-ta-classe-2026-11-22`, joué seul sur la 1.296.0, prend 2,1 Go de mémoire compressée que le système ne rend pas (§ 6).

Heures de Toronto partout. Samedi 26 décembre : aucun rouge ne touche une semaine, un calendrier ou une date.

## 1. Ouverture

| Mesure | Valeur |
|---|---|
| Sommet de `assemblage/1.298.0-2026-12-25` | `35727848e4c29ed5d86755d15d663933ee2e250b` (= sha du lancement) |
| `origin/main` | `51aff29daeea70b6dfd87b8ccfc89e6702c6dd5e` (= sha du lancement), ancêtre du sommet |
| Node | 24.18.0 |
| Dernier redémarrage | 26 déc., 4 h 20 min 52 s (après 1 h 20) |
| Secteur | oui |
| Mémoire libre | 89 % |
| Autre vérification en cours | aucune |
| Charge | 131 à 4 h 23 ; sous 8 à 4 h 26 min 53 s |

L'arbre `../labo-codex-1.298.0` est passé de `3edcd87eb` à `35727848e` par avance rapide ; `npm ci` dans `tests/`. L'arbre `../labo-codex-1.296.0` est resté en place (`9a0f28d5f`). L'état du premier verdict est renommé `pw-morceaux-1.298.0-3edcd87e` ; rien n'est effacé.

## 2. Vitest entier

1 165 fichiers, 16 032 essais, tous verts (54 s).

## 3. Bancs du point 3

Les 20 bancs sous WebKit, en trois passages au premier plan (4 h 28 à 4 h 40) : 136 verts, 3 instables, 2 rouges connus, 5 sautés. Aucun rouge neuf.

- `je-regarde-cours-2026-11-19` : vert au premier essai, les deux essais du banc.
- `parcours-5-monter-ton-cours` : vert au premier essai, les quatre essais (point c).
- `cloture-trimestre-1293:97` : vert au premier essai (point d).
- `je-regarde-recevoir-2026-11-17:106`, essai B aux deux tailles : rouge deux fois sur deux, à la base. Ligne de l'échec : `harness/recevoir-modele-de-banc.js:183` (`poserUnBlobReel`, appelé de la ligne 114 du banc), la même qu'aux verdicts de la 1.296.0 et de la 1.294.0 sur ce Mac. **Limite** : sur le Mac, cet essai tombe à la mise en place, avant la première bulle. Il n'atteint jamais le contrôle des flèches retouché pour cette version (point f du mandat). Le Mac ne dit donc rien de cette retouche.
- Instables (rouge puis vert), les trois mêmes qu'au premier verdict, aux mêmes lignes : `palette-retroaction-compacte:240` (ligne 252, attente de 8 s), `seuils-une-source:30` (ligne 47, la liste des fonds lue trop tôt), `parcours-2-ma-classe:236` (ligne 214, le champ du trimestre pas encore à l'écran).

## 4. Verdict : 11 demi-morceaux joués (1a à 6a), 29 à jouer

Outil : `pas.sh` (hors dépôt), un demi-morceau par appel, au premier plan, sous `caffeinate -i`. 561 bancs au découpage. `clore-un-trimestre-devenu-actif` y est bien (morceau 15b, non joué ; vert au point 3).

Lecture des onze rapports, un à un : **629 essais, 602 verts, 8 instables, 6 rouges tous connus, 13 sautés.** (Mon message de 5 h 32 donnait « 572 verts, 11 instables » : c'était une erreur d'addition, corrigée ici.)

### Rouges connus, ligne comparée au verdict de la 1.296.0 sur ce Mac

| Essai | Ligne de l'échec | 1.296.0 |
|---|---|---|
| `aide-lot-2c-bis-1152:38` | 52 | à la base (ligne 52 au premier verdict) |
| `je-regarde-lire-ta-classe-2026-11-22:62`, 1180 × 820 | `deux-temps-de-banc.js:87`, deux fois | même ligne |
| `je-regarde-lire-ta-classe-2026-11-22:62`, 820 × 1180 | `trois-modeles-de-banc.js:45` puis `deux-temps-de-banc.js:87` | ligne 87 ; la variante de la ligne 45 au premier essai a été vue au verdict de la 1.294.0 |
| `je-regarde-recevoir-2026-11-17:106`, aux deux tailles | `recevoir-modele-de-banc.js:183`, deux fois | même ligne |
| `perspective-coins-2026-11-17:81` | 155, deux fois | même ligne |

### Instables (rouge puis vert)

| Essai | Ligne de l'échec | Heure |
|---|---|---|
| `bulle-largeur-ipad-2026-11-12:85` (1180 × 820) | `classe-de-banc.js:60` | 4 h 46 |
| `recoupement-horaire-devis-540D:82` | délai de l'essai (30 s) | 4 h 50 |
| `texte-troue-reperes-enonces:173` | 196 | 4 h 53 |
| `bulle-sur-telephone-2026-11-09:129` | délai de l'essai (120 s) | 4 h 54 |
| `evaluation-lot-2026-11-27:191` | 185 | 4 h 57 |
| `palettes-une-famille:67` | délai de l'essai (30 s) | 5 h 05 |
| `registre-longitudinal-915:368` | 424 | 5 h 06 |
| `evaluer-868-avec-ou-sans-copie:212` | 227 | 5 h 21 |

Quatre d'entre eux étaient déjà instables au premier verdict, aux mêmes lignes (`texte-troue`, `evaluation-lot`, `palettes-une-famille`, `registre-longitudinal`). `registre-longitudinal-915:368` est aux intermittents de la base ; je n'ai pas établi l'appartenance des sept autres, et aucun n'a été rejoué sur la 1.296.0. L'outil les tolère (code 0 du demi-morceau).

Aucune délégation de la règle 18 (cas 1 ou 2) n'a été exercée.

## 5. Mémoire

| Passage | Fin | Durée | Libre avant → après | Compresseur avant → après (Mo) |
|---|---|---|---|---|
| point 3, 1er passage | 4 h 32 | 245 s | 86 → 86 % | 376 → 400 |
| point 3, 2e passage | 4 h 34 | 128 s | 86 → 84 % | 400 → 915 |
| point 3, 3e passage | 4 h 40 | 295 s | 84 → 80 % | 915 → 1 524 |
| 1a | 4 h 43 | 201 s | 80 → 80 % | 1 522 → 1 513 |
| 1b | 4 h 46 | 164 s | 80 → 80 % | 1 513 → 1 570 |
| 2a | 4 h 51 | 291 s | 80 → 78 % | 1 570 → 1 897 |
| 2b | 4 h 53 | 131 s | 78 → 77 % | 1 897 → 2 078 |
| 3a | 4 h 59 | 342 s | 77 → 75 % | 2 077 → 2 356 |
| 3b | 5 h 02 | 168 s | 75 → 75 % | 2 355 → 2 461 |
| 4a | 5 h 07 | 289 s | 75 → 74 % | 2 461 → 2 564 |
| 4b | 5 h 12 | 292 s | 74 → **62 %** | 2 564 → **4 442** |
| 5a | 5 h 14 | 104 s | 62 → 63 % | 4 392 → 4 360 |
| 5b | 5 h 19 | 333 s | 63 → 60 % | 4 360 → 4 747 |
| 6a | 5 h 22 | 125 s | 60 → **59 %** | 4 706 → 4 926 |

Après 6a, `pas.sh` a refusé de poursuivre (code 6, garde à 60 %). Dix minutes sans rien lancer : 57 % à 5 h 27, 57 % à 5 h 32. Aucun reste de Playwright ; le plus gros processus tient 368 Mo. La garde n'a pas été forcée.

## 6. Comparaison sur la 1.296.0 : la cause n'est pas la version

Demandée au lancement. Jouée sur `../labo-codex-1.296.0` par la commande Playwright directe, banc par banc, parce que l'outil du verdict efface son état quand il voit un autre sha. Les huit premiers bancs du demi-morceau 4b, dans l'ordre du découpage, mémoire relevée après chacun :

| Banc (1.296.0) | Durée | Libre | Compresseur (Mo) | Écart |
|---|---|---|---|---|
| `aide-lot-4-1152` | 2 s | 57 % | 4 761 → 4 761 | 0 |
| `bibliotheque-deux-colonnes-1154` | 21 s | 57 % | 4 761 → 4 775 | +14 |
| `centre-d-aide-bilan-collectif` | 6 s | 57 % | 4 775 → 4 775 | 0 |
| `conflit-de-nom-mots-valides` | 11 s | 57 % | 4 775 → 4 775 | 0 |
| `deux-doigts-apres-un-detour-1218` | 23 s | 57 % | 4 775 → 4 774 | −1 |
| `essai-novice-lot1-cadre-2026-11-14` | 9 s | 57 % | 4 774 → 4 774 | 0 |
| `fichiers-restes-1077` | 20 s | 57 % | 4 774 → 4 779 | +5 |
| **`je-regarde-lire-ta-classe-2026-11-22`** | 169 s | 57 → **43 %** | 4 779 → **6 873** | **+2 094** |

Je me suis arrêté là : la mémoire libre était passée sous les 45 % que je m'étais donnés. Les six derniers bancs de 4b et le reste de la tranche ne sont pas joués sur la 1.296.0.

**Fait.** Sur la 1.296.0, ce seul banc prend 2,1 Go de mémoire compressée. Sur la 1.298.0, le demi-morceau 4b qui le contient en a pris 1,9 les deux fois (3 586 → 5 420 au premier lancement, 2 564 → 4 442 au second). Le banc est rouge de la même façon sur les deux versions (rouge connu, famille A).

**Fait tiré du relevé de l'outil** (`passages-verdict.tsv`). La montée du compresseur n'est pas propre à la 1.298.0 :

| Verdict | Compresseur | Suite |
|---|---|---|
| 1.291.0, 24 déc. 19 h 33 | 1 472 → 5 668 Mo à 9a (libre 52 %) | repris à 21 h 52, à 636 Mo |
| 1.292.0, 24 déc. 23 h 54 | 1 076 → 6 212 Mo à 9a (libre 49 %) | repris après le redémarrage de 7 h 05 |
| 1.294.0, 25 déc. 10 h 54 | 917 → 3 635 Mo à 11a | retombé seul à 1 155 Mo |
| 1.296.0, 25 déc. 16 h 00 | 646 → 675 Mo, plat sur 40 passages | – |
| 1.298.0, 25 déc. 23 h 16 | 1 369 → 5 420 Mo à 4b | arrêt |
| 1.298.0, 26 déc. 4 h 43 | 1 513 → 4 926 Mo à 6a | arrêt |

**Ce que j'en conclus.** La version n'est pas la cause : le même banc coûte autant sur la 1.296.0. L'indexation d'après redémarrage ne l'est pas non plus à elle seule : le verdict de la 1.296.0 est parti 21 minutes après un redémarrage et il est resté plat.

**Ce qui reste inexpliqué.** Au verdict de la 1.296.0, le même demi-morceau 4b, avec le même banc rouge aux mêmes lignes et aux mêmes durées, n'a rien coûté (683 → 682 Mo). Je n'ai pas trouvé ce qui distinguait ce passage-là. Une différence, non mesurée comme cause : ce verdict partait d'une mémoire libre de 84 %, les deux de la 1.298.0 de 80 à 82 % après les bancs du point 3, qui contiennent des guides.

**Inférence, non établie.** Les hausses suivent les bancs de guides qui échouent ou qui durent (`je-regarde-recevoir` au point 3 et en 5b, `parcours-2` et `parcours-5` au point 3). Il reste neuf bancs de cette famille dans les 29 demi-morceaux à jouer (12a, 14a, 15a, 16a, 17a deux fois, 18a, 19a, 20a).

## 7. Ce qu'il faut pour reprendre

- **Redémarrer le Mac** : la mémoire libre est à 44 % (5 h 37) et le compresseur à 6,8 Go ; il ne redescend pas.
- L'état des onze demi-morceaux est dans `~/Library/Caches/labo-codex-verdict/pw-morceaux` (sha `35727848e`). L'outil le reprend tel quel si le sommet ne change pas : il reste 6b à 20b.
- Au vu des verdicts de la 1.291.0 et de la 1.292.0, un second redémarrage en cours de route est probable. Ce serait à prévoir plutôt qu'à découvrir.
- Les arbres `../labo-codex-1.298.0` et `../labo-codex-1.296.0` sont en place.

## 8. Ce que ce rapport ne couvre pas

Les 29 demi-morceaux non joués ; la retouche de `je-regarde-recevoir` (flèche à 820 × 1180), que le Mac n'atteint pas ; la cause du coût en mémoire de `je-regarde-lire-ta-classe` ; et ce que le mandat exclut déjà (Safari lui-même, l'iPad, l'œil humain sur les tailles).
