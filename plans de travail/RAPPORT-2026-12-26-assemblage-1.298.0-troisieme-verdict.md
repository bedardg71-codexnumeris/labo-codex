# Rapport : troisième verdict WebKit de la 1.298.0 sur le Mac (26 déc. 2026, Toronto)

**Verdict RENDU : VERT (code 0).** Les 40 demi-morceaux sont joués de zéro sur `3371ac0bf` : 2 531 essais, 2 481 verts, 30 au second essai, 20 rouges tous connus, 80 sautés. Aucun rouge neuf. Le jeton est écrit avec le code 0. Aucun fichier servi, aucun banc, aucune référence n'a été touché. Rien n'est poussé sur `main` ni sur la branche d'assemblage ; aucune demande de fusion n'est touchée.

Quatre faits à retenir :

1. `vue-simple-modeles-actuels-epingles` (le rouge neuf du second verdict, référence reprise) : 2 verts sur 2 joué seul avant le départ, et vert au premier essai dans le verdict (16b).
2. Les 20 rouges sont à la base ; la ligne de chacun est comparée au second verdict (§ 4). Deux écarts de ligne, sur des essais déjà connus pour varier.
3. `parcours-5-monter-ton-cours`, `cloture-trimestre-1293`, `je-regarde-cours-2026-11-19` et le banc neuf `clore-un-trimestre-devenu-actif` (15b) : verts au premier essai.
4. La mémoire est restée loin de la garde : 78 % libre au départ, 78 % à la fin, jamais sous 73 %. 4b et 5b n'ont rien coûté (§ 6).

Heures de Toronto partout. Samedi 26 décembre : aucun rouge ne touche une semaine, un calendrier ou une date.

## 1. Ouverture (9 h 26)

| Mesure | Valeur |
|---|---|
| Sommet de `assemblage/1.298.0-2026-12-25` | `3371ac0bf756de8e5efe083469ede996bf928062` (= sha du lancement) |
| `origin/main` | `51aff29daeea70b6dfd87b8ccfc89e6702c6dd5e` (= sha du lancement), ancêtre du sommet |
| Node | 24.18.0 |
| Dernier redémarrage | 26 déc., 6 h 59 min 21 s (celui du second verdict ; accepté au lancement) |
| Secteur | oui |
| Mémoire libre | 77 % à 9 h 26, 78 % au départ |
| Compresseur | 1 115 Mo |
| Autre vérification en cours | aucune |
| Charge | 6,97 à 9 h 26 ; 5,83 à 9 h 27 |

L'arbre `../labo-codex-1.298.0` est passé de `35727848e` à `3371ac0bf` par avance rapide, propre avant et après. Quatre fichiers changent entre les deux sommets : le mandat, le rapport du second verdict, le banc `vue-simple-modeles-actuels-epingles.spec.js` et sa référence. `npm ci` n'a pas été refait (aucune dépendance ne change). L'état du second verdict est renommé `pw-morceaux-1.298.0-35727848e` ; rien n'est effacé. Les arbres `../labo-codex-1.296.0` et `../labo-codex-rapport-73oc7b` sont restés en place.

## 2. Vitest entier : non rejoué

Selon le lancement : 16 032 verts sur le même code au second verdict, et le nuage l'a rejoué à la poussée. Je ne l'ai pas joué ici.

## 3. Banc du point 3

Seul `vue-simple-modeles-actuels-epingles` est joué, en entier, WebKit, `--retries=0` (9 h 27) : « Cumulative par niveaux » vert, « Par spécifications » vert. Les autres bancs du point 3 sont passés dans le verdict.

## 4. Verdict : 40 demi-morceaux, de zéro

`pas.sh` (hors dépôt) pour chacun, au premier plan, un à la fois, sous `caffeinate -i`, de 9 h 27 à 12 h 22. Trois par la commande directe d'emblée : 13a (261 s), 17a (191 s) et 18a (813 s). Pour 18a, la limite de dix minutes de mon outil a fait passer la commande en arrière-plan ; rien d'autre n'a tourné avant sa fin.

`juger` (12 h 23) : **code 0** ; 2 531 essais joués, 2 481 verts, 30 au second essai, 20 rouges (20 connus, 0 neuf), 80 sautés ; aucun banc prévu absent du rapport. La somme de mes lectures des 40 rapports donne les mêmes comptes.

### Rouges connus, ligne comparée au second verdict

| Essai | Demi-morceau | Ligne de l'échec (essai, reprise) | Second verdict |
|---|---|---|---|
| `aide-lot-2c-bis-1152:38` | 2b | 52, 52 | même ligne |
| `je-regarde-lire-ta-classe-2026-11-22:62`, 1180 × 820 | 4b | `deux-temps-de-banc.js:87`, deux fois | même ligne |
| `je-regarde-lire-ta-classe-2026-11-22:62`, 820 × 1180 | 4b | `deux-temps-de-banc.js:87`, deux fois | 45 puis 87 |
| `je-regarde-recevoir-2026-11-17:106`, aux deux tailles | 5b | `recevoir-modele-de-banc.js:183`, deux fois | même ligne |
| `perspective-coins-2026-11-17:81` | 5b | 155, 155 | même ligne |
| `pied-de-page-et-assistance-2026-11-10:42`, quatre variantes | 7b | 53, 53 | même ligne |
| `profil-942-lecon-manquee:122` | 13b | 212, 212 | même ligne |
| `accueil-epure-2026-11-07:228` | 14a | 230, 230 | même ligne |
| `parcours-8-commentaires-2026-11-09:623` | 15a | 237, 237 | même ligne |
| `palette-evaluation-compacte:309` | 16b | 317, 350 | 317, 350 |
| `groupe-nomme-son-cours-872b:22` | 17b | 202, 202 | même ligne |
| `lot-a-anonymisation-enregistre:416` | 17b | 437, 437 | même ligne |
| `nous-faisons-recevoir-2026-11-19:130`, aux deux tailles | 18a | `classe-de-banc.js:60`, deux fois | même ligne |
| `je-regarde-commentaires-2026-11-22:79`, 1180 × 820 | 20a | `deux-temps-de-banc.js:87` puis `trois-modeles-de-banc.js:45` | 45 puis 87 |
| `je-regarde-commentaires-2026-11-22:79`, 820 × 1180 | 20a | `deux-temps-de-banc.js:156` puis `deux-temps-de-banc.js:87` | 87, 87 |

Écarts de ligne, signalés sans les classer autrement :

- `je-regarde-commentaires`, 820 × 1180 : le premier essai tombe à `deux-temps-de-banc.js:156` (une égalité attendue), la reprise à la ligne connue 87. Je n'ai pas vu la ligne 156 pour cet essai aux verdicts précédents ; elle est celle de deux instables d'autres bancs (`deux-temps-modelisation` au second verdict, `hors-ligne-lot-1` ici). Non rejoué sur la 1.296.0 : l'essai est à la base.
- `je-regarde-commentaires`, 1180 × 820 : les deux lignes du second verdict (45 et 87), dans l'ordre inverse.
- `parcours-8-commentaires:623` : même ligne 237 aux deux essais ; le message nomme `erreursTolerees` au premier, `motsReference` à la reprise.
- `palette-evaluation-compacte:309` : 317 puis 350, comme au second verdict. Rien de plus à signaler (rejoué dans le nuage).

### Rouges de la base redevenus verts dans ce verdict

Les quatre mêmes qu'au second verdict : `carte-aide-materiel-2026-11-13` I1 (1180 × 820), `demo-deja-ouverte-troisieme-groupe-2026-11-23` aux deux tailles, `nous-faisons-evaluer-2026-11-20` (1180 × 820).

## 5. Instables (rouge puis vert) : 30

| Essai | Demi-morceau | Ligne de l'échec | À la base | Au second verdict |
|---|---|---|---|---|
| `bulle-sur-telephone-2026-11-09:129` | 3a | délai de l'essai (120 s) | non | instable, pareil |
| `evaluation-lot-2026-11-27:191` | 3a | 185 | non | instable, même ligne |
| `ortho-lot-1-dossier-seance-niveau:90`, 1180 px et 820 px | 3b | 82 | non | **absent** |
| `hors-ligne-lot-1-stockage-et-copies-depuis:40` | 5a | `deux-temps-de-banc.js:156` | non | **absent** |
| `evaluer-868-avec-ou-sans-copie:212` | 6a | 227 | non | instable, même ligne |
| `gel-etape-7-2026-11-15:37` | 7b | `classe-de-banc.js:60` | intermittent | absent |
| `copie-demo-bibliotheque-31-oct:51` | 8b | 110 | non | **absent** |
| `parcours-2-ma-classe-2026-11-09:236` | 9a | 214 | non | instable, même ligne |
| `tableau-de-notation-1:575` | 9a | 514 | non | instable, même ligne |
| `tableau-notation-note-chiffree-2026-12-20:132` | 10a | 148 | non | instable, même ligne |
| `carte-aide-materiel-2026-11-13:579` | 11a | `classe-de-banc.js:107` | non | instable, même ligne |
| `seuils-une-source:30` | 13b | 47 | non | instable, même ligne |
| `exports-2026-12-01:58` | 14a | 114 | non | instable, même ligne |
| `cours-depuis-un-devis:188` | 14b | 207 | intermittent | absent |
| `grilles-sous-criteres-condense:52` | 14b | 87 | intermittent | instable, même ligne |
| `parcours-fleches-2026-11-10:425` | 16a | `releve-bulle.js:216` | non | instable, même ligne |
| `palette-evaluation-compacte:372` | 16b | délai de l'essai (30 s) | intermittent | instable (ligne 402) |
| `palette-evaluation-compacte:408` | 16b | délai de l'essai (30 s) | non | **absent** |
| `import-productions-d-un-tenant-2026-11-10:105` | 17a | 163 | non | **absent** |
| `palette-evaluation-un-defilement-1214:195` | 17b | 224 | non | instable, même ligne |
| `fiche-complete-2026-12-02:153` | 18a | délai de l'essai (120 s) | non | instable, pareil |
| `nous-faisons-recevoir-2026-11-19:327` | 18a | délai de l'essai (300 s) | non | **absent** |
| `presences-lot-d-enregistrement:126` | 18a | 155 | non | instable, même ligne |
| `je-regarde-cibles-2026-11-23:125`, 820 × 1180 | 19a | `deux-temps-de-banc.js:191` | non | **absent** |
| `entree-demo-2026-11-30:159`, aux trois tailles | 20a | 125 | non | instable, même ligne (deux tailles) |
| `entree-demo-2026-11-30:272` | 20a | 125 | non | instable, même ligne |
| `palette-retroaction-compacte:240` | 20b | 252 | non | instable, même ligne |

**Fait.** Huit essais instables, dans sept bancs, ne sont ni à la base ni au second verdict (en gras). Aucun n'a été rejoué sur la 1.296.0 : l'outil les tolère, et le mandat ne demande la comparaison que pour un rouge. Je n'en tire aucune cause. À l’inverse, des instables du second verdict sont verts au premier essai ici (entre autres `recoupement-horaire-devis-540D`, `texte-troue-reperes-enonces`, `palettes-une-famille`, `registre-longitudinal-915`, `deux-temps-modelisation`, `ortho-menu-vue-orthopedagogie`, `parcours-6-donnees-a-l-abri`, `fiche-composee`, `temoin-enregistrement-lot-b`).

Aucune délégation de la règle 18 (cas 1 ou 2) n'a été exercée dans ce verdict.

## 6. Mémoire

| Passage | Fin | Durée | Libre avant → après | Compresseur avant → après (Mo) |
|---|---|---|---|---|
| banc du point 3 | 9 h 27 | 7 s | 78 → 78 % | 1 115 → 1 128 |
| 1a | 9 h 31 | 205 s | 78 → 79 % | 1 128 → 1 221 |
| 1b | 9 h 34 | 167 s | 79 → 79 % | 1 220 → 1 242 |
| 2a | 9 h 38 | 241 s | 79 → 79 % | 1 224 → 1 213 |
| 2b | 9 h 40 | 135 s | 79 → 80 % | 1 213 → 1 209 |
| 3a | 9 h 46 | 346 s | 79 → 79 % | 1 209 → 1 207 |
| 3b | 9 h 50 | 193 s | 80 → 80 % | 1 207 → 1 206 |
| 4a | 9 h 54 | 262 s | 79 → 80 % | 1 205 → 1 202 |
| 4b | 9 h 59 | 282 s | 79 → 79 % | 1 201 → 1 285 |
| 5a | 10 h 01 | 118 s | 79 → 79 % | 1 285 → 1 261 |
| 5b | 10 h 06 | 334 s | 79 → 80 % | 1 257 → 1 271 |
| 6a | 10 h 09 | 126 s | 79 → 79 % | 1 270 → 1 268 |
| 6b | 10 h 11 | 128 s | 79 → 79 % | 1 268 → 1 266 |
| 7a | 10 h 13 | 147 s | 80 → 79 % | 1 266 → 1 266 |
| 7b | 10 h 19 | 345 s | 80 → 80 % | 1 266 → 1 264 |
| 8a | 10 h 23 | 198 s | 80 → 79 % | 1 264 → 1 263 |
| 8b | 10 h 25 | 126 s | 80 → 79 % | 1 263 → 1 263 |
| 9a | 10 h 31 | 360 s | 79 → 80 % | 1 262 → 1 254 |
| 9b | 10 h 36 | 282 s | 80 → 79 % | 1 251 → 1 246 |
| 10a | 10 h 39 | 198 s | 81 → **75 %** | 1 196 → 1 528 |
| 10b | 10 h 44 | 278 s | **73** → 76 % | 1 527 → 1 648 |
| 11a | 10 h 49 | 312 s | 76 → 75 % | 1 647 → 1 867 |
| 11b | 10 h 53 | 236 s | 75 → 75 % | 1 867 → 1 776 |
| 12a | 10 h 57 | 263 s | 75 → 78 % | 1 776 → 1 620 |
| 12b | 10 h 59 | 79 s | 77 → 77 % | 1 620 → 1 616 |
| 13a (directe) | 11 h 03 | 261 s | 78 → 79 % | 1 616 → 1 456 |
| 13b | 11 h 07 | 216 s | 78 → 79 % | 1 445 → 1 437 |
| 14a | 11 h 15 | 463 s | 79 → 79 % | 1 437 → 1 465 |
| 14b | 11 h 18 | 180 s | 78 → 79 % | 1 461 → 1 455 |
| 15a | 11 h 23 | 342 s | 79 → 79 % | 1 455 → 1 474 |
| 15b | 11 h 24 | 50 s | 78 → 78 % | 1 472 → 1 471 |
| 16a | 11 h 29 | 306 s | 79 → 79 % | 1 470 → 1 463 |
| 16b | 11 h 34 | 251 s | 78 → 79 % | 1 453 → 1 408 |
| 17a (directe) | 11 h 37 | 191 s | 79 → 79 % | 1 407 → 1 426 |
| 17b | 11 h 42 | 287 s | 78 → 79 % | 1 426 → 1 422 |
| 18a (directe) | 11 h 55 | 813 s | 79 → 76 % | 1 422 → 1 501 |
| 18b | 11 h 57 | 91 s | 78 → 78 % | 1 498 → 1 537 |
| 19a | 12 h 01 | 239 s | 77 → 78 % | 1 532 → 1 545 |
| 19b | 12 h 08 | 382 s | 77 → 78 % | 1 544 → 1 536 |
| 20a | 12 h 14 | 412 s | 77 → 77 % | 1 535 → 1 639 |
| 20b | 12 h 22 | 453 s | 77 → 78 % | 1 638 → 1 635 |

**Fait.** La garde (60 %) n'a jamais été approchée ni forcée. 4b, avec `je-regarde-lire-ta-classe` rouge aux mêmes lignes, a coûté 84 Mo de compresseur ; il en avait coûté 1 878 au second verdict et 1 834 au premier.

**Fait.** La seule marche (1 196 → 1 867 Mo, de 10a à 11a, mémoire libre à 73 % au plus bas) coïncide avec Google Chrome ouvert sur le Mac : à 10 h 44, un de ses processus tenait 550 Mo, et `mediaanalysisd` un processeur entier. Le compresseur est retombé à 1 456 Mo à 13a.

**Inférence, non établie.** La marche tient à l'usage du Mac pendant ces passages plutôt qu'aux bancs joués. Le coût de 4b reste inexpliqué d'un verdict à l'autre : ce lancement partait à 9 h 27, deux heures et demie après le redémarrage, compresseur à 1,1 Go, et n'a rien montré.

Les petites marches du second verdict sur les guides rouges se retrouvent à une échelle voisine : +79 Mo à 18a (`nous-faisons-recevoir`), +104 Mo à 20a (`je-regarde-commentaires`).

## 7. Ce qu'il faut pour la suite

- Le verdict est vert sur `3371ac0bf` ; la mise en ligne se fait depuis le nuage, par le fil d'assemblage. Je n'ai rien poussé sur `main` ni sur la branche d'assemblage.
- L'état des 40 demi-morceaux et le rapport fusionné sont dans `~/Library/Caches/labo-codex-verdict/pw-morceaux` (sha `3371ac0bf`) ; le jeton (code 0) est dans `scripts/.verdict-playwright.json` de `../labo-codex-1.298.0` (ignoré de git).
- États mis de côté, intacts : `pw-morceaux-1.298.0-3edcd87e`, `pw-morceaux-1.298.0-35727848e`.
- Arbres en place, propres : `../labo-codex-1.298.0` (`3371ac0bf`), `../labo-codex-1.296.0`, `../labo-codex-rapport-73oc7b`. Ce rapport vit dans un arbre à part, `../labo-codex-rapport-drnedy`, sur `claude/project-thread-drnedy`.

## 8. Ce que ce rapport ne couvre pas

Vitest, non rejoué ici ; les instables, non rejoués sur la 1.296.0, dont les huit absents du second verdict ; la variante de la ligne 156 pour `je-regarde-commentaires` ; la retouche de `je-regarde-recevoir` (flèche à 820 × 1180), que le Mac n'atteint pas (l'essai tombe à la mise en place, ligne 183) ; la cause du coût en mémoire de 4b aux deux premiers verdicts ; et ce que le mandat exclut déjà (Safari lui-même, l'iPad, l'œil humain sur les tailles, la vraie session Cloudflare Access).
