# Rapport : verdict WebKit de la 1.299.0 sur le Mac (26 déc. 2026, Toronto)

**Verdict RENDU : VERT (code 0).** Les 40 demi-morceaux sont joués de zéro sur `5c98a5daf` : 2 545 essais, 2 498 verts, 27 au second essai, 20 rouges tous connus, 80 sautés. Aucun rouge neuf. Le jeton est écrit avec le code 0. Aucun fichier servi, aucun banc, aucune référence n'a été touché. Rien n'est poussé sur `main` ni sur la branche d'assemblage ; aucune demande de fusion n'est touchée.

Cinq faits à retenir :

1. Les six bancs neufs sont verts au premier essai, joués seuls (point 3) et dans le verdict (6b, 10b, 12a, 16a, 17b, 18a).
2. Les 20 rouges sont ceux du troisième verdict de la 1.298.0, un pour un ; la ligne de chacun est comparée (§ 4). Deux écarts de ligne au premier essai, sur deux essais connus, rejoués sur la 1.298.0 : rouges là aussi.
3. Point d'attention (d) : `parcours-5-monter-ton-cours` n'a AUCUN rouge, mais deux de ses essais sont instables dans le verdict (15a), alors que le banc entier était vert au premier essai au point 3. `cloture-trimestre-1293` et `clore-un-trimestre-devenu-actif` : verts au premier essai. Point (e) : `vue-simple-modeles-actuels-epingles` vert au premier essai.
4. Trois demi-morceaux (14a, 15a, 16a) ont été coupés par le chien de garde de `pas.sh` à huit minutes, puis rejoués par la commande directe. Le passage coupé ne laisse aucun rapport : ce qui l'a retenu n'est pas connu pour 14a et 16a (§ 4).
5. La mémoire est restée loin de la garde : 78 % libre à l'ouverture, 80 % à la fin, jamais sous 73 % pendant le verdict.

Heures de Toronto partout. Aucun nom d'élève réel.

## 1. Ouverture (12 h 31)

| Mesure | Valeur |
|---|---|
| Sommet de `assemblage/1.299.0-2026-12-25` | `5c98a5daf1e63c1cff860412a686695b34462151` (= sha du lancement) |
| `origin/main` | `b2dd510de5dd0b6105ef3f6e2a3aa13fdc92bff5` (= sha du lancement), ancêtre du sommet |
| Node | 24.18.0 |
| Dernier redémarrage | 26 déc., 6 h 59 min 21 s (aucun redémarrage exigé au lancement) |
| Secteur | oui |
| Mémoire libre | 78 % |
| Autre vérification en cours | aucune |
| Charge | 2,71 |

Arbre `../labo-codex-1.299.0` créé sur la branche locale du même nom, `npm ci` fait dans `tests/`. L'état du troisième verdict de la 1.298.0 est renommé `pw-morceaux-1.298.0-3371ac0bf` ; rien n'est effacé. Les autres arbres sont restés en place, dont `../labo-codex-1.298.0` (`3371ac0bf`).

## 2. Vitest entier : vert

Depuis `tests/` : 1 171 fichiers, 16 120 essais, tous verts, 54 s.

## 3. Bancs du point 3 (WebKit, reprise permise)

| Groupe | Essais | Verts au premier essai | Instables | Rouges |
|---|---|---|---|---|
| Six bancs neufs | 14 | 14 | 0 | 0 |
| Huit premiers voisins (`codex-1011` à `codex-1184`) | 39 | 39 | 0 | 0 |
| Huit derniers voisins (`codex-1186` à `reserve-hors-ligne-lot-b`) | 43 | 42 | 1 | 0 |

L'instable : `codex-1281-lot-a-demo-et-ouverture:160` (« par le menu »), tombé à la mise en place, `harness/deux-temps-de-banc.js:156` (le cours créé n'est pas encore lu : attendu 1, reçu 0), vert à la reprise. Le banc entier rejoué seul sans reprise : 9 verts sur 9. La ligne 156 est déjà au § 5 du troisième verdict de la 1.298.0, pour d'autres bancs.

La charge était montée à 16 après Vitest et la création de l'arbre ; j'ai attendu qu'elle retombe sous 8 avant les voisins. Un creux de mémoire à 67 % juste après les bancs neufs, remonté à 76 % en vingt secondes.

## 4. Verdict : 40 demi-morceaux, de zéro

`pas.sh` (hors dépôt, celui du verdict de la 1.298.0) pour chacun, au premier plan, un à la fois, sous `caffeinate -i`, de 12 h 44 à 16 h 02. Le découpage diffère de celui de la 1.298.0 : 567 bancs au lieu de 561.

Trois passages coupés par le chien de garde (code 8, aucun rapport), rejoués aussitôt par la commande directe, au premier plan :

| Demi-morceau | Passage coupé | Rejoué | Ce que le rejeu montre |
|---|---|---|---|
| 14a | 482 s | 306 s, code 0 | 1 instable (`tableau-de-notation-1:575`) ; rien qui explique huit minutes |
| 15a | 482 s | 594 s, code 1 | `parcours-5:425` a épuisé son délai de 300 s au premier essai : le passage est long de lui-même |
| 16a | 482 s | 213 s, code 0 | aucun instable ; rien qui explique huit minutes |

**Fait.** Pour 14a et 16a, le premier passage a duré au moins 176 s et 269 s de plus que le second, et rien n'en reste. **Inférence, non établie :** un essai a attendu son délai au premier passage et pas au second.

`juger` (16 h 03) : **code 0** ; 2 545 essais joués, 2 498 verts, 27 au second essai, 20 rouges (20 connus, 0 neuf), 80 sautés ; aucun banc prévu absent du rapport. La somme de mes lectures des 40 rapports donne les mêmes comptes (20 rouges, 27 instables).

### Rouges connus, ligne comparée au troisième verdict de la 1.298.0 (§ 4)

| Essai | Demi-morceau | Ligne de l'échec (essai, reprise) | Troisième verdict de la 1.298.0 |
|---|---|---|---|
| `lot-a-anonymisation-enregistre:416` | 1a | 437, 437 | même ligne |
| `nous-faisons-recevoir-2026-11-19:130`, aux deux tailles | 2b | `classe-de-banc.js:60`, deux fois | même ligne |
| `aide-lot-2c-bis-1152:38` | 3b | 52, 52 | même ligne |
| `je-regarde-commentaires-2026-11-22:79`, 1180 × 820 | 3b | `deux-temps-de-banc.js:87`, deux fois | 87 puis `trois-modeles-de-banc.js:45` |
| `je-regarde-commentaires-2026-11-22:79`, 820 × 1180 | 3b | `deux-temps-de-banc.js:87`, deux fois | 156 puis 87 |
| `je-regarde-lire-ta-classe-2026-11-22:62`, 1180 × 820 | 7b | `trois-modeles-de-banc.js:45` puis `deux-temps-de-banc.js:87` | 87, 87 |
| `je-regarde-lire-ta-classe-2026-11-22:62`, 820 × 1180 | 7b | `deux-temps-de-banc.js:87`, deux fois | même ligne |
| `je-regarde-recevoir-2026-11-17:106`, aux deux tailles | 8b | `recevoir-modele-de-banc.js:183`, deux fois | même ligne |
| `perspective-coins-2026-11-17:81` | 9b | 155, 155 | même ligne |
| `pied-de-page-et-assistance-2026-11-10:42`, quatre variantes | 11b | 53, 53 | même ligne |
| `accueil-epure-2026-11-07:228` | 15a | 230, 230 | même ligne |
| `profil-942-lecon-manquee:122` | 17b | 212, 212 | même ligne |
| `parcours-8-commentaires-2026-11-09:623` | 19a | 237, 237 | même ligne |
| `groupe-nomme-son-cours-872b:22` | 20b | 202, 202 | même ligne |
| `palette-evaluation-compacte:309` | 20b | délai de l'essai (30 s), puis 350 | 317, 350 |

Écarts de ligne, tous au premier essai d'un essai à la base :

- `je-regarde-lire-ta-classe`, 1180 × 820 : `trois-modeles-de-banc.js:45` puis la ligne connue 87. La ligne 45 est connue pour ce banc (variante 820 × 1180 au second verdict de la 1.298.0).
- `palette-evaluation-compacte:309` : le délai de 30 s au lieu de la ligne 317, puis la ligne connue 350.
- Les deux rejoués une fois sur la 1.298.0 (`../labo-codex-1.298.0`, `3371ac0bf`, 16 h 05) : rouges aux deux essais là aussi. `je-regarde-lire-ta-classe` y tombe à `deux-temps-de-banc.js:156` puis 87 (1180 × 820) et 87, 87 (820 × 1180) : la ligne du premier essai varie donc aussi sur la 1.298.0.
- `je-regarde-commentaires` : 87 aux deux essais et aux deux tailles, sans les variantes 45 et 156 du troisième verdict.

### Rouges de la base redevenus verts dans ce verdict

Les quatre mêmes qu'aux verdicts de la 1.298.0 : `carte-aide-materiel-2026-11-13` I1 (1180 × 820), `demo-deja-ouverte-troisieme-groupe-2026-11-23` aux deux tailles, `nous-faisons-evaluer-2026-11-20` (1180 × 820).

### Points d'attention du mandat

- (a) Notes, niveaux, dépistage : aucun rouge. `notes-demo-inchangees-1.286-lot-b` vert au premier essai (point 3 et 15a).
- (b) Bancs `codex-*`, `restauration-*`, `trimestre-*` : aucun rouge. Deux instables dans `codex-1281`, tous deux à la mise en place du banc (`deux-temps-de-banc.js:156` au point 3, `:163` en 10a), verts à la reprise.
- (c) Géométrie et couleur : aucun rouge hors de la base.
- (d) `parcours-5-monter-ton-cours` : aucun rouge ; deux instables en 15a (voir § 5). `cloture-trimestre-1293` : vert au premier essai.
- (e) `vue-simple-modeles-actuels-epingles` : vert au premier essai.

## 5. Instables (rouge puis vert) : 27

| Essai | Demi-morceau | Ligne de l'échec | Au troisième verdict de la 1.298.0 |
|---|---|---|---|
| `palette-evaluation-un-defilement-1214:195` | 1a | 224 | instable, même ligne |
| `fiche-complete-2026-12-02:153` | 1b | délai de l'essai (120 s) | instable, pareil |
| `je-regarde-cibles-2026-11-23:125`, 1180 × 820 | 2b | `deux-temps-de-banc.js:156` | instable à 820 × 1180, ligne 191 |
| `presences-lot-d-enregistrement:126` | 2b | 155 | instable, même ligne |
| `entree-demo-2026-11-30:159`, 1440 × 900 et 820 × 1180 | 3b | 125 | instable, même ligne |
| `palette-retroaction-compacte:240` | 4a | 252 | instable, même ligne |
| `temoin-enregistrement-lot-b:462` | 4b | 489 | **absent** (instable au second) |
| `texte-troue-badges-dans-la-phrase:60` | 5b | 159 | **absent** |
| `evaluation-lot-2026-11-27:191` | 6a | 185 | instable, même ligne |
| `texte-troue-reperes-enonces:173` | 7b | 196 | **absent** (instable au second) |
| `registre-longitudinal-915:368` | 8a | 424 | **absent** (instable au second) |
| `evaluer-868-avec-ou-sans-copie:212` | 9a | 227 | instable, même ligne |
| `codex-1281-lot-a-demo-et-ouverture:368` | 10a | `deux-temps-de-banc.js:163` | **absent** |
| `par-standards-lots-3-4:175` | 10a | 36 | **absent** |
| `copie-demo-bibliotheque-31-oct:51` | 11b | 110 | instable, même ligne |
| `ortho-menu-vue-orthopedagogie:117` | 11b | 144 | **absent** (instable au second) |
| `parcours-2-ma-classe-2026-11-09:236` | 13a | 214 | instable, même ligne |
| `tableau-de-notation-1:575` | 14a | 514 | instable, même ligne |
| `parcours-5-monter-ton-cours-2026-11-09:216` | 15a | `classe-de-banc.js:60` | **absent** |
| `parcours-5-monter-ton-cours-2026-11-09:425` | 15a | délai de l'essai (300 s) | **absent** |
| `tableau-notation-note-chiffree-2026-12-20:132` | 15a | 148 | instable, même ligne |
| `exports-2026-12-01:58` | 17a | 114 | instable, même ligne |
| `grilles-sous-criteres-condense:52` | 17b | 87 | instable, même ligne |
| `parcours-7-lire-ta-classe-2026-11-09:536` | 18a | 218 | **absent** |
| `seuils-une-source:30` | 18b | 47 | instable, même ligne |
| `parcours-fleches-2026-11-10:425` | 20a | `releve-bulle.js:216` | instable, même ligne |

**Fait.** Dix essais instables, dans neuf bancs, ne sont pas au troisième verdict de la 1.298.0 (en gras) ; quatre de ces bancs étaient instables au second. Aucun n'a été rejoué sur la 1.298.0 : l'outil les tolère, et le mandat ne demande la comparaison que pour un rouge. Je n'en tire aucune cause. À l'inverse, douze instables du troisième verdict sont verts au premier essai ici (entre autres `bulle-sur-telephone`, `ortho-lot-1-dossier-seance-niveau`, `hors-ligne-lot-1`, `gel-etape-7`, `cours-depuis-un-devis`, `import-productions-d-un-tenant`, `nous-faisons-recevoir:327`).

**Fait, à part.** `parcours-5-monter-ton-cours` : 0 rouge, mais deux instables en 15a, dont un par épuisement du délai de 300 s. Le mandat l'attend VERT sur le Mac ; il l'est à la reprise dans le verdict, et au premier essai au point 3. L'essai de la ligne 126 (1180 px) n'est ni rouge ni instable.

Aucune délégation de la règle 18 (cas 1 ou 2) n'a été exercée dans ce verdict.

## 6. Mémoire

| Passage | Fin | Durée | Libre avant → après | Compresseur avant → après (Mo) |
|---|---|---|---|---|
| 1a | 12 h 50 | 344 s | 73 → 75 % | 1 850 → 1 792 |
| 1b | 12 h 57 | 409 s | 75 → 75 % | 1 790 → 1 769 |
| 2a | 13 h 02 | 257 s | 75 → 75 % | 1 767 → 1 711 |
| 2b | 13 h 09 | 424 s | 75 → 75 % | 1 710 → 1 731 |
| 3a | 13 h 17 | 462 s | 75 → 75 % | 1 731 → 1 710 |
| 3b | 13 h 22 | 347 s | 75 → 75 % | 1 708 → 1 868 |
| 4a | 13 h 27 | 283 s | 74 → 75 % | 1 866 → 1 857 |
| 4b | 13 h 32 | 270 s | 75 → 75 % | 1 857 → 1 833 |
| 5a | 13 h 36 | 267 s | 75 → 77 % | 1 833 → 1 528 |
| 5b | 13 h 39 | 131 s | 77 → 76 % | 1 528 → 1 527 |
| 6a | 13 h 43 | 237 s | 77 → 77 % | 1 527 → 1 513 |
| 6b | 13 h 46 | 224 s | 77 → 77 % | 1 513 → 1 496 |
| 7a | 13 h 49 | 164 s | 76 → 77 % | 1 496 → 1 495 |
| 7b | 13 h 54 | 316 s | 76 → 77 % | 1 495 → 1 500 |
| 8a | 13 h 58 | 205 s | 77 → 77 % | 1 497 → 1 496 |
| 8b | 14 h 02 | 241 s | 76 → 77 % | 1 496 → 1 493 |
| 9a | 14 h 04 | 141 s | 77 → 77 % | 1 493 → 1 492 |
| 9b | 14 h 09 | 264 s | 77 → 78 % | 1 492 → 1 437 |
| 10a | 14 h 12 | 166 s | 79 → 78 % | 1 436 → 1 406 |
| 10b | 14 h 17 | 294 s | 78 → 78 % | 1 405 → 1 396 |
| 11a | 14 h 20 | 223 s | 79 → 79 % | 1 395 → 1 391 |
| 11b | 14 h 24 | 182 s | 79 → 78 % | 1 391 → 1 388 |
| 12a | 14 h 27 | 175 s | 79 → 79 % | 1 388 → 1 386 |
| 12b | 14 h 29 | 162 s | 79 → 78 % | 1 386 → 1 386 |
| 13a | 14 h 34 | 269 s | 79 → 79 % | 1 385 → 1 365 |
| 13b | 14 h 37 | 207 s | 78 → 79 % | 1 365 → 1 365 |
| 14a (coupé) | 14 h 45 | 485 s | 79 → 79 % | 1 365 → 1 363 |
| 14a (directe) | 14 h 51 | 306 s | 79 → 79 % | 1 363 → 1 361 |
| 14b | 14 h 55 | 276 s | 79 → 79 % | 1 361 → 1 342 |
| 15a (coupé) | 15 h 04 | 485 s | 79 → 79 % | 1 342 → 1 336 |
| 15a (directe) | 15 h 14 | 594 s | 79 → 80 % | 1 336 → 1 211 |
| 15b | 15 h 15 | 96 s | 80 → 80 % | 1 211 → 1 211 |
| 16a (coupé) | 15 h 24 | 485 s | 80 → 80 % | 1 211 → 1 211 |
| 16a (directe) | 15 h 27 | 213 s | 80 → 80 % | 1 211 → 1 211 |
| 16b | 15 h 29 | 112 s | 80 → 80 % | 1 211 → 1 211 |
| 17a | 15 h 33 | 210 s | 80 → 80 % | 1 211 → 1 211 |
| 17b | 15 h 37 | 229 s | 80 → 80 % | 1 211 → 1 205 |
| 18a | 15 h 43 | 400 s | 80 → 80 % | 1 205 → 1 204 |
| 18b | 15 h 45 | 89 s | 80 → 80 % | 1 204 → 1 204 |
| 19a | 15 h 51 | 368 s | 80 → 80 % | 1 204 → 1 203 |
| 19b | 15 h 53 | 81 s | 80 → 80 % | 1 203 → 1 203 |
| 20a | 15 h 58 | 335 s | 80 → 80 % | 1 203 → 1 201 |
| 20b | 16 h 02 | 248 s | 80 → 81 % | 1 200 → 1 188 |

**Fait.** La garde (60 %) n'a jamais été approchée ni forcée. Aucune marche du compresseur : la plus forte hausse d'un passage est de 160 Mo (3b, `je-regarde-commentaires` rouge). 7b, avec `je-regarde-lire-ta-classe` rouge, a coûté 5 Mo. Après le rejeu des deux rouges sur la 1.298.0 (16 h 05) : 75 % libre, compresseur à 1 415 Mo.

## 7. Ce qu'il faut pour la suite

- Le verdict est vert sur `5c98a5daf` ; la mise en ligne se fait depuis le nuage, par le fil d'assemblage. Je n'ai rien poussé sur `main` ni sur la branche d'assemblage.
- L'état des 40 demi-morceaux et le rapport fusionné sont dans `~/Library/Caches/labo-codex-verdict/pw-morceaux` (sha `5c98a5daf`) ; le jeton (code 0) est dans `scripts/.verdict-playwright.json` de `../labo-codex-1.299.0` (ignoré de git).
- État mis de côté, intact : `pw-morceaux-1.298.0-3371ac0bf`.
- Arbres en place, propres : `../labo-codex-1.299.0` (`5c98a5daf`), à retirer seulement après la mise en ligne (`git worktree remove`, jamais `--force`) ; `../labo-codex-1.298.0` (`3371ac0bf`). Ce rapport vit dans un arbre à part, `../labo-codex-rapport-g2r3t5`, sur `claude/project-thread-g2r3t5`.

## 8. Ce que ce rapport ne couvre pas

Ce qui a retenu 14a et 16a au premier passage ; les instables, non rejoués sur la 1.298.0, dont les dix absents du troisième verdict et les deux de `parcours-5` ; la ligne exacte du premier essai de `palette-evaluation-compacte:309` (un délai, sans ligne) ; la retouche de `je-regarde-recevoir` (flèche à 820 × 1180), que le Mac n'atteint pas (l'essai tombe à la mise en place, ligne 183) ; et ce que le mandat exclut déjà (Safari lui-même, l'iPad, l'œil humain sur les couleurs, la vraie session Cloudflare Access).
