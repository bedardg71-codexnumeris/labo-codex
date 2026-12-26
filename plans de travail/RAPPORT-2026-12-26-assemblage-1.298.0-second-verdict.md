# Rapport : second verdict WebKit de la 1.298.0 sur le Mac (26 déc. 2026, Toronto)

**Verdict RENDU : ROUGE (code 1). Un rouge neuf, propre à la version.** Les 40 demi-morceaux sont joués sur `35727848e` : 2 531 essais, 2 481 verts, 29 au second essai, 21 rouges dont 20 connus, 80 sautés. Le jeton est écrit avec le code 1. Aucun fichier servi, aucun banc, aucune référence n'a été touché. Rien n'est poussé sur `main` ni sur la branche d'assemblage.

Quatre faits à retenir :

1. **Le rouge neuf** : `vue-simple-modeles-actuels-epingles:116`, « Par spécifications », ligne 186, écran « resultats ». Seul écart avec l'écran épinglé : `--tn-fixe-gauche` vaut 362,15625 px au lieu de 363,59375 px. Rejoué seul : 3 verts sur 3 sur la 1.296.0, 3 rouges sur 3 sur la 1.298.0 (§ 8). Aucune note, aucun niveau, aucun compte ne bouge.
2. Les 20 autres rouges sont à la base ; la ligne de chacun est comparée au verdict de la 1.296.0 (§ 9).
3. `parcours-5-monter-ton-cours` (quatre essais), `cloture-trimestre-1293:97`, `je-regarde-cours-2026-11-19:158` (les deux tailles) et les cinq essais du banc neuf `clore-un-trimestre-devenu-actif` sont verts au premier essai dans le verdict.
4. Après le redémarrage de 6 h 59, la mémoire est restée plate : 89 → 80 % libre, compresseur de 145 à 1 143 Mo en 29 passages (§ 10). La garde n'a jamais été approchée.

Ce rapport a deux parties. Les § 1 à 6 sont ceux du rapport partiel (4 h 20 à 5 h 37, arrêt à 11 demi-morceaux par la garde de mémoire), laissés tels quels. Les § 7 à 12 sont la reprise (7 h 00 à 9 h 25), de 6b à 20b, puis le jugement.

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

## 4. Verdict, première partie : 11 demi-morceaux joués (1a à 6a)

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

## 7. Reprise : ouverture (7 h 00)

| Mesure | Valeur |
|---|---|
| Sommet de `assemblage/1.298.0-2026-12-25` | `35727848e4c29ed5d86755d15d663933ee2e250b` (= sha attendu) |
| `origin/main` | `51aff29daeea70b6dfd87b8ccfc89e6702c6dd5e` (= sha attendu) |
| Arbre `../labo-codex-1.298.0` | à ce sommet, propre |
| État `pw-morceaux` | sha `35727848e`, onze demi-morceaux (1a à 6a) |
| Dernier redémarrage | 26 déc., 6 h 59 min 21 s (après 5 h 35) |
| Secteur | oui |
| Autre vérification en cours | aucune |
| Charge | 107 à 7 h 00 ; 6,5 à 7 h 03 min 52 s |
| Mémoire libre | 89 % |

Ni Vitest, ni les bancs du point 3, ni les onze demi-morceaux faits n'ont été rejoués.

## 8. Le rouge neuf : `vue-simple-modeles-actuels-epingles:116` (16b, 8 h 29)

**Fait.** « Par spécifications » : les cinq écrans de la vue simple sont ceux de la 1.252.0. Rouge à l'essai et à la reprise, ligne 186 (la comparaison de l'écran « resultats » à la référence épinglée). Sur 4 776 caractères, un seul écart :

```
épinglé : <div class="tn-cadre" style="--tn-fixe-gauche: 363.59375px; --tn-fixe-droite: 152px;">
reçu    : <div class="tn-cadre" style="--tn-fixe-gauche: 362.15625px; --tn-fixe-droite: 152px;">
```

L'essai jumeau du même banc, « Cumulative par niveaux » (556,484375 px épinglés), est vert.

**Rejoué seul**, WebKit, `--retries=0`, de 8 h 29 à 8 h 30 :

| Arbre | Passages | « Par spécifications » | « Cumulative par niveaux » |
|---|---|---|---|
| `../labo-codex-1.296.0` (`9a0f28d5f`) | 3 | 3 verts | 3 verts |
| `../labo-codex-1.298.0` (`35727848e`) | 3 | 3 rouges, même écart | 3 verts |

Il était vert au verdict de la 1.296.0 sur ce Mac. Il n'est ni aux échecs connus ni aux intermittents de la base.

**Fait.** Entre `origin/main` et le sommet, ni le banc, ni sa référence (`harness/vue-simple-modeles-actuels.reference.json`), ni `js/tableau-notation.js` ne changent. La valeur est la largeur mesurée de la colonne des noms (`.tn-col-eleve`, `getBoundingClientRect().width`), que `_marquerDebordement` (ligne 992) écrit dans le style du cadre.

**Inférence, non mesurée.** L'échelle des tailles de `styles.css` rétrécit cette colonne de 1,4 px dans ce cas ; la référence porte la largeur au pixel. Je n'ai pas cherché la règle en cause, ni pourquoi la variante cumulative garde sa largeur.

**Classement.** Rouge de géométrie (point b du mandat), vert sur `main` : selon le point e, c'est un arrêt. Ce n'est pas le point a : aucune note, aucun niveau, aucun dépistage ne change dans l'écran reçu. La décision (corriger la largeur, ou épingler de nouveau si l'écart est voulu par l'échelle des tailles) n'est pas prise ici : aucune délégation de la règle 18 n'a été exercée.

Le reste (17a à 20b) a été joué en reconnaissance, sans autre rouge neuf.

## 9. Verdict : les 29 demi-morceaux de la reprise

`pas.sh` pour chacun, au premier plan, sous `caffeinate -i`, sauf trois par la commande directe : 13a et 17a d'emblée (coupés par leur composition au verdict de la 1.296.0 ; 294 s et 180 s ici), et 18a après une coupe à 8 minutes (506 s à la commande directe, dont deux rouges connus de 95 s chacun et un délai de 120 s).

`juger` (9 h 25) : **code 1** ; 2 531 essais joués, 2 481 verts, 29 au second essai, 21 rouges (20 connus, 1 neuf), 80 sautés ; aucun banc prévu absent du rapport.

### Rouges connus de la reprise, ligne comparée au verdict de la 1.296.0 sur ce Mac

| Essai | Demi-morceau | Ligne de l'échec (essai, reprise) | 1.296.0 |
|---|---|---|---|
| `pied-de-page-et-assistance-2026-11-10:42`, quatre variantes | 7b | 53, 53 | même ligne |
| `profil-942-lecon-manquee:122` | 13b | 212, 212 | même ligne |
| `accueil-epure-2026-11-07:228` | 14a | 230, 230 | même ligne |
| `parcours-8-commentaires-2026-11-09:623` | 15a | 237, 237 | 237 puis 142 ; même message au premier essai (« contour posé sur… erreursTolerees ») |
| `palette-evaluation-compacte:309` | 16b | **317**, 350 | 324, 350 (329, 350 au verdict de la 1.294.0) |
| `groupe-nomme-son-cours-872b:22` | 17b | 202, 202 | même ligne |
| `lot-a-anonymisation-enregistre:416` | 17b | 437, 437 | même ligne |
| `nous-faisons-recevoir-2026-11-19:130`, aux deux tailles | 18a | `classe-de-banc.js:60`, deux fois | même ligne |
| `je-regarde-commentaires-2026-11-22:79`, 1180 × 820 | 20a | `trois-modeles-de-banc.js:45` puis `deux-temps-de-banc.js:87` | 87, 87 |
| `je-regarde-commentaires-2026-11-22:79`, 820 × 1180 | 20a | `deux-temps-de-banc.js:87`, deux fois | même ligne |

Deux écarts de ligne, que je signale sans les classer autrement :

- `palette-evaluation-compacte:309` (#1336) : la reprise tombe à la ligne 350 aux trois verdicts ; le premier essai tombe à une ligne différente à chacun (317 ici : la bulle n'est pas lue après le toucher ; 324 ; 329). Le banc est identique sur `main`. Je ne l'ai pas rejoué sur la 1.296.0.
- `je-regarde-commentaires`, 1180 × 820 : le premier essai tombe à `trois-modeles-de-banc.js:45` (délai de 20 s), variante déjà vue pour `je-regarde-lire-ta-classe` aux verdicts de la 1.294.0 et de ce matin ; la reprise tombe à la ligne connue.

Avec les 6 rouges de la première partie (§ 4), cela fait les 20 rouges connus.

### Rouges de la base redevenus verts dans ce verdict

`carte-aide-materiel-2026-11-13` I1 (1180 × 820), `demo-deja-ouverte-troisieme-groupe-2026-11-23` aux deux tailles, `nous-faisons-evaluer-2026-11-20` (1180 × 820).

### Instables de la reprise (rouge puis vert)

| Essai | Demi-morceau | Ligne de l'échec | Au verdict de la 1.296.0 |
|---|---|---|---|
| `deux-temps-modelisation-2026-11-12:153` | 6b | `deux-temps-de-banc.js:156` | absent |
| `ortho-menu-vue-orthopedagogie:186` | 7b | 219 | absent |
| `parcours-2-ma-classe-2026-11-09:236` | 9a | 214 | absent (instable au point 3, même ligne) |
| `tableau-de-notation-1:575` | 9a | 514 | instable, même ligne |
| `tableau-notation-note-chiffree-2026-12-20:132` | 10a | 148 | instable, même ligne |
| `carte-aide-materiel-2026-11-13:579` | 11a | `classe-de-banc.js:107` | instable, même ligne |
| `parcours-6-donnees-a-l-abri-2026-11-09:508` | 13a | délai de l'essai (30 s) | absent |
| `seuils-une-source:30` | 13b | 47 | instable, même ligne |
| `exports-2026-12-01:58` | 14a | 114 | instable, même ligne |
| `grilles-sous-criteres-condense:52` | 14b | 87 | instable, même ligne |
| `parcours-fleches-2026-11-10:425` | 16a | `releve-bulle.js:216` | instable, même ligne |
| `palette-evaluation-compacte:372` | 16b | 402 | instable (ligne non relevée) |
| `palette-evaluation-un-defilement-1214:195` | 17b | 224 | instable, même ligne |
| `fiche-complete-2026-12-02:153` | 18a | délai de l'essai (120 s) | absent |
| `presences-lot-d-enregistrement:126` | 18a | 155 | instable, même ligne |
| `fiche-composee-2026-12-02:359` | 19a | `attendre-application.js:25` (30 s) | absent |
| `temoin-enregistrement-lot-b:462` | 19a | 489 | instable, même ligne |
| `entree-demo-2026-11-30:159`, 1440 × 900 et 820 × 1180 | 20a | 125 | instable, même ligne (1440 × 900 et 1180 × 820) |
| `entree-demo-2026-11-30:272` | 20a | 125 | instable, même ligne |
| `palette-retroaction-compacte:240` | 20b | 252 | instable, même ligne |

Six de ces instables n'étaient pas au verdict de la 1.296.0. Aucun n'a été rejoué sur la 1.296.0 : l'outil les tolère, et le mandat ne demande la comparaison que pour un rouge.

## 10. Mémoire de la reprise

| Passage | Fin | Durée | Libre avant → après | Compresseur avant → après (Mo) |
|---|---|---|---|---|
| 6b | 7 h 06 | 143 s | 89 → 87 % | 145 → 474 |
| 7a | 7 h 09 | 146 s | 85 → 87 % | 465 → 463 |
| 7b | 7 h 14 | 329 s | 87 → 87 % | 463 → 449 |
| 8a | 7 h 18 | 198 s | 85 → 85 % | 434 → 473 |
| 8b | 7 h 20 | 116 s | 85 → 85 % | 473 → 521 |
| 9a | 7 h 26 | 359 s | 85 → 85 % | 520 → 547 |
| 9b | 7 h 31 | 283 s | 85 → 84 % | 547 → 533 |
| 10a | 7 h 34 | 197 s | 85 → 84 % | 533 → 557 |
| 10b | 7 h 39 | 276 s | 84 → 84 % | 557 → 554 |
| 11a | 7 h 44 | 309 s | 84 → 84 % | 554 → 625 |
| 11b | 7 h 48 | 234 s | 84 → 84 % | 624 → 623 |
| 12a | 7 h 52 | 262 s | 84 → 84 % | 623 → 617 |
| 12b | 7 h 54 | 79 s | 84 → 84 % | 617 → 616 |
| 13a (directe) | 7 h 59 | 294 s | 84 → 84 % | 616 → 616 |
| 13b | 8 h 03 | 216 s | 84 → 84 % | 616 → 612 |
| 14a | 8 h 10 | 465 s | 84 → 84 % | 611 → 658 |
| 14b | 8 h 13 | 174 s | 83 → 83 % | 658 → 658 |
| 15a | 8 h 19 | 335 s | 83 → 83 % | 658 → 657 |
| 15b | 8 h 20 | 51 s | 83 → 83 % | 657 → 634 |
| 16a | 8 h 25 | 309 s | 83 → 83 % | 634 → 633 |
| 16b | 8 h 29 | 202 s | 83 → 82 % | 633 → 632 |
| (le banc du rouge neuf, six fois) | 8 h 30 | 40 s | 82 → 83 % | 632 → 625 |
| 17a (directe) | 8 h 33 | 180 s | 83 → 83 % | 625 → 625 |
| 17b | 8 h 38 | 289 s | 83 → 83 % | 625 → 623 |
| 18a (coupé à 8 min) | 8 h 46 | 484 s | 83 → 81 % | 623 → 929 |
| 18a (directe) | 8 h 55 | 506 s | 81 → 81 % | 929 → 925 |
| 18b | 8 h 56 | 88 s | 81 → 81 % | 909 → 909 |
| 19a | 9 h 01 | 265 s | 81 → 81 % | 909 → 905 |
| 19b | 9 h 07 | 384 s | 81 → 81 % | 905 → 902 |
| 20a | 9 h 15 | 439 s | 81 → 80 % | 902 → 1 146 |
| 20b | 9 h 23 | 456 s | 80 → 80 % | 1 146 → 1 143 |

**Fait.** Les deux seules marches du compresseur (+306 Mo au 18a coupé, +244 Mo au 20a) tombent sur les demi-morceaux qui portent un guide rouge connu (`nous-faisons-recevoir`, `je-regarde-commentaires`). C'est le sens de l'inférence du § 6, à une échelle dix fois moindre que ce matin (+1 878 Mo au 4b).

**Ce qui reste inexpliqué.** La même version, le même Mac, deux heures plus tôt : 1 513 → 4 926 Mo en onze passages. Cette reprise : 145 → 1 143 Mo en vingt-neuf. La différence observable entre les deux lancements : celui de 4 h 43 suivait Vitest et les bancs du point 3 (compresseur déjà à 1,5 Go au départ), celui de 7 h 06 partait à 145 Mo, sept minutes après le redémarrage. Je n'en tire pas de cause.

## 11. Ce qu'il faut pour la suite

- Une décision sur le rouge neuf (§ 8) : il arrête la mise en ligne tant qu'il n'est pas expliqué. Une correction change le sommet, donc l'état du verdict repart de zéro.
- L'état des 40 demi-morceaux et le rapport fusionné sont dans `~/Library/Caches/labo-codex-verdict/pw-morceaux` (sha `35727848e`) ; le jeton (code 1) est dans `scripts/.verdict-playwright.json` de `../labo-codex-1.298.0` (ignoré de git).
- Les arbres `../labo-codex-1.298.0` et `../labo-codex-1.296.0` sont en place, propres.

## 12. Ce que ce rapport ne couvre pas

La cause exacte de l'écart de 1,4 px ; les instables, non rejoués sur la 1.296.0 ; la retouche de `je-regarde-recevoir` (flèche à 820 × 1180), que le Mac n'atteint pas ; la cause du coût en mémoire des guides rouges ; et ce que le mandat exclut déjà (Safari lui-même, l'iPad, l'œil humain sur les tailles).

---

## Suite donnée (26 déc. 2026, nuage)

**Le rouge neuf : règle 18, cas 2.** Mesuré sous WebKit de Linux : 363,625 px sur la 1.296.0, 362,15625 px sur la 1.298.0 ; en remettant la seule feuille `css/tableau-notation.css` de la 1.296.0 sur la 1.298.0, la largeur revient à 363,625 px. La cause est donc l'échelle des tailles de texte, voulue par le lot. Précédent : la même valeur reprise le 8 déc. 2026 (police de la 1.269.0). La référence est reprise à la main (`040c19001`), une seule valeur ; aucun fichier servi ne change. L'essai est vert sous WebKit de Linux.

**`palette-evaluation-compacte:309`** : rejoué 6 fois sur chaque version sous WebKit de Linux, 6 rouges sur 6 des deux côtés, tous à la ligne 350. L'arrêt du premier essai à la ligne 317 n'est pas reproduit ; la ligne du premier essai variait déjà d'une version à l'autre (329, puis 324).

**Troisième verdict** : de zéro, sur le sommet qui porte cette retouche.
