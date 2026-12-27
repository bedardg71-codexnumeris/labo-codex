# Rapport : verdict WebKit de la 1.300.0 sur le Mac (26 déc. 2026, Toronto)

**Verdict RENDU : VERT (code 0).** Les 40 demi-morceaux sont joués de zéro sur `78ae7c184` : 2 557 essais, 2 503 verts, 35 au second essai, 19 rouges tous connus, 80 sautés. Aucun rouge neuf. Le jeton est écrit avec le code 0. Aucun fichier servi, aucun banc, aucune référence n'a été touché par cette session. Rien n'est poussé sur `main` ni sur la branche d'assemblage ; aucune demande de fusion n'est touchée.

Six faits à retenir :

1. **Le sommet a changé en cours de route**, par une retouche de banc seule faite dans le nuage (règle 18, cas 2) : de `873548d1c` à `78ae7c184`. Le verdict complet porte sur `78ae7c184` ; il n'avait pas commencé sur l'ancien sommet (§ 3).
2. Les quatre bancs neufs sont verts au premier essai, joués seuls (point 3) et dans le verdict (7a, 13b, 16a, 20b).
3. Les cinq essais réparés par la demande 276 (#1365, #1336, #1344, #1345, #1349) sont **verts du premier coup**, au point 3 pour ceux qui y sont et dans le verdict pour les cinq (§ 5).
4. Les 19 rouges sont ceux du verdict de la 1.299.0, moins `palette-evaluation-compacte` (#1336, réparé). L'instruction qui échoue est la même pour chacun ; trois harnais ont gagné des lignes (§ 4).
5. Trois passages ont dépassé huit minutes et un quatrième dix : ils sont longs d'eux-mêmes, le découpage ayant changé (571 bancs au lieu de 567).
6. La mémoire est restée entre 77 et 80 % libre du début à la fin.

Heures de Toronto partout. Aucun nom d'élève réel.

## 1. Ouverture (16 h 21)

| Mesure | Valeur |
|---|---|
| Sommet de `assemblage/1.300.0-2026-12-26` au lancement | `873548d1c0b261b59f2f9bed37de8e9cfa5f4bbe` (= sha du lancement) |
| `origin/main` | `63fe673cb6a05944d82dbd9cf758dd301eb00877` (= sha du lancement), ancêtre du sommet |
| Node | 24.18.0 |
| Dernier redémarrage | 26 déc., 6 h 59 min 21 s (aucun redémarrage demandé) |
| Secteur | oui |
| Mémoire libre | 78 % |
| Autre vérification en cours | aucune |
| Charge | 2,32 |

Arbre `../labo-codex-1.300.0` créé sur la branche locale du même nom, `npm ci` fait dans `tests/`. L'état du verdict de la 1.299.0 est renommé `pw-morceaux-1.299.0-5c98a5daf` ; rien n'est effacé. L'arbre `../labo-codex-1.299.0` (`5c98a5daf`) est resté en place et a servi de base de comparaison.

## 2. Vitest entier : vert

Depuis `tests/`, sur `873548d1c` : 1 178 fichiers, 16 241 essais, tous verts, 55 s. Non rejoué sur `78ae7c184` : la consigne du changement de sommet le dit joué vert dans le nuage, et seul un banc Playwright diffère.

## 3. Bancs du point 3, et le changement de sommet

| Groupe | Sommet | Essais | Verts au premier essai | Instables | Rouges |
|---|---|---|---|---|---|
| Quatre bancs neufs | `873548d1c` | 10 | 10 | 0 | 0 |
| Huit voisins (`bareme-3-evaluer` à `profil-867`) | `873548d1c` | 58 | 55 | 0 | 1 (2 sautés : captures) |
| Cinq voisins (`rapprochement-criteres-1322` à `parcours-5`) et `profil-867` rejoué | `873548d1c` | 30 | 30 | 0 | 0 |
| `je-regarde-recevoir` | `873548d1c` | 4 | 2 | 0 | 2, connus |
| `nous-faisons-recevoir` | `873548d1c` | 4 | 2 | 0 | 2, connus |
| `nous-faisons-evaluer` | `873548d1c` | 5 | 5 | 0 | 0 |
| `presences-lot-d-enregistrement`, deux fois | `78ae7c184` | 13 | 13 et 13 | 0 | 0 |

### Le rouge hors base, et la délégation (règle 18, cas 2)

- **L'essai** : `presences-lot-d-enregistrement.spec.js:126`. **L'instruction**, ligne 155 : `expect(a.temoin, 'le témoin a dit « Enregistré »').toBeGreaterThan(0)`, attendu > 0, reçu 0.
- **Sur `873548d1c`** : rouge aux deux essais dans le lot, puis rouge aux deux essais au rejeu du banc seul. Les 12 autres essais du banc verts.
- **Sur la 1.299.0** (`../labo-codex-1.299.0`, `5c98a5daf`) : l'essai joué seul trois fois, rouge aux deux essais les trois fois, même ligne, même valeur. Absent de `scripts/playwright-baseline.json`. Au verdict de la 1.299.0, il était instable à cette même ligne (rouge puis vert).
- Je l'ai dit aussitôt (16 h 29) et j'ai continué les voisins en reconnaissance.
- **Cause, établie dans le nuage par le fil d'assemblage, non par moi** : l'essai lisait le témoin une seule fois, tout de suite ; l'application le montre 9 à 46 ms plus tard (`js/modes.js`, `FENETRE_LOT_MS`, #982). Le banc l'attend maintenant (`expect.poll`).
- **Nouveau sommet** `78ae7c184e771ae34ab3b70a05f3534e885ec95d`, enfant direct de `873548d1c`. Vérifié ici : `git diff --stat 873548d1c..78ae7c184` rend un seul fichier, `tests/integration/presences-lot-d-enregistrement.spec.js` (5 ajouts, 2 retraits) ; `origin/main` inchangé, toujours ancêtre. Arbre avancé par `git merge --ff-only`.
- **Preuve courte sur le Mac** : le banc rejoué seul sur `78ae7c184`, 13 verts sur 13 du premier coup, deux fois de suite ; puis vert du premier coup dans le verdict (5b).
- Aucun demi-morceau n'avait été joué sur l'ancien sommet : rien à mettre de côté.

Les 19 autres bancs du point 3 n'ont pas été rejoués sur `78ae7c184` : aucun de leurs fichiers ne change. Le verdict les rejoue tous.

## 4. Verdict : 40 demi-morceaux, de zéro, sur `78ae7c184`

Au premier plan, un à la fois, sous `caffeinate -i`, de 16 h 47 à 20 h 06. `pas.sh` pour 33 passages ; la commande directe pour 14a, 15a et 16a (comme le mandat le demande), pour 2b et 4a après une coupe du chien de garde, et pour 4b d'emblée.

| Demi-morceau | Passage coupé | Passage reçu | Ce qui le rend long |
|---|---|---|---|
| 2b | 485 s (code 8) | directe, 614 s, code 0 | `fiche-complete:153` épuise 120 s au premier essai ; `nous-faisons-evaluer` y est |
| 4a | 485 s (code 8) | directe, 530 s, code 0 | rien d'instable : 113 essais, long de lui-même |
| 4b | aucun | directe d'emblée, 1 074 s, code 1 | `nous-faisons-recevoir` (rouge connu, dont un délai de 480 s) |
| 16a | aucun | directe, 684 s, code 0 | `parcours-4-recevoir-et-rendre:345` épuise 300 s au premier essai |

**Décision prise seul, dite ici** : 4b joué d'emblée par la commande directe. Le banc `nous-faisons-recevoir` avait pris 8 min 12 s à lui seul au point 3 ; `pas.sh` l'aurait coupé à coup sûr. La garde de mémoire n'a pas été forcée : mon enveloppe refuse de lancer sous 60 % libre, et la mesure était à 78 %.

**Écart de forme, dit ici** : l'outil de la session rend la main après dix minutes. Trois passages directs (2b, 4b, 16a) ont donc fini hors du premier plan de l'outil, sans que rien d'autre soit lancé pendant ce temps ; j'ai attendu la fin de chacun avant le suivant.

`juger` (20 h 07) : **code 0** ; 2 557 essais joués, 2 503 verts, 35 au second essai, 19 rouges (19 connus, 0 neuf), 80 sautés ; aucun banc prévu absent du rapport. La somme de mes lectures des 40 rapports donne les mêmes comptes.

Les quatre bancs neufs sont dans les morceaux : `ecarts-evaluation-1082` (7a), `phrases-critere-curseur-garde` (13b), `notes-changees-2026-12-25` (16a), `variante-retouchee-465` (20b).

### Rouges connus, instruction comparée au verdict de la 1.299.0

| Essai | Demi-morceau | Ligne de l'échec (essai, reprise) | Verdict de la 1.299.0 |
|---|---|---|---|
| `groupe-nomme-son-cours-872b:22` | 1a | 202, 202 | même ligne |
| `parcours-8-commentaires-2026-11-09:623` | 1b | 237, 237 | même ligne |
| `lot-a-anonymisation-enregistre:416` | 2a | 437, 437 | même ligne |
| `aide-lot-2c-bis-1152:38` | 3b | 52, 52 | même ligne |
| `je-regarde-commentaires-2026-11-22:79`, aux deux tailles | 4b | `deux-temps-de-banc.js:88`, deux fois | ligne 87 : même instruction, décalée d'une ligne |
| `nous-faisons-recevoir-2026-11-19:130`, 1180 × 820 | 4b | `classe-de-banc.js:77`, deux fois | ligne 60 : même instruction, décalée |
| `nous-faisons-recevoir-2026-11-19:130`, 820 × 1180 | 4b | délai de l'essai (480 s), puis `classe-de-banc.js:77` | ligne 60, deux fois |
| `je-regarde-lire-ta-classe-2026-11-22:62`, aux deux tailles | 8b | `trois-modeles-de-banc.js:45` puis `deux-temps-de-banc.js:88` | 45 puis 87, et 87, 87 |
| `je-regarde-recevoir-2026-11-17:106`, aux deux tailles | 9b | `recevoir-modele-de-banc.js:183`, deux fois | même ligne |
| `perspective-coins-2026-11-17:81` | 11b | 155, 155 | même ligne |
| `pied-de-page-et-assistance-2026-11-10:42`, quatre variantes | 14b | 53, 53 | même ligne |
| `accueil-epure-2026-11-07:228` | 15a | 230, 230 | même ligne |
| `profil-942-lecon-manquee:122` | 20b | 212, 212 | même ligne |

Lignes décalées, vérifiées sur les deux arbres : `deux-temps-de-banc.js` ligne 87 de la 1.299.0 = ligne 88 de la 1.300.0, et `classe-de-banc.js` ligne 60 = ligne 77 ; dans les deux cas l'instruction est `expect(bulle(page).locator('.parcours-bulle-rang')).toHaveText(n + ' sur ' + total, …)`, caractère pour caractère. La version change ces deux harnais (49 et 53 lignes touchées).

Écarts au premier essai, sur des essais à la base : `nous-faisons-recevoir` à 820 × 1180 épuise son délai de 480 s au lieu de tomber à la ligne connue, puis y tombe à la reprise (au point 3 : la ligne 175 du banc, puis `nous-faisons-evaluer-de-banc.js:373` après cinq minutes). `je-regarde-lire-ta-classe` à 820 × 1180 tombe d'abord à `trois-modeles-de-banc.js:45`, ligne déjà connue pour ce banc. Je ne les ai pas rejoués sur la 1.299.0 : même titre à la base, même instruction à la reprise.

### Rouges de la base redevenus verts dans ce verdict

Cinq : les quatre du verdict de la 1.299.0 (`carte-aide-materiel-2026-11-13` I1 à 1180 × 820, `demo-deja-ouverte-troisieme-groupe-2026-11-23` aux deux tailles, `nous-faisons-evaluer-2026-11-20` à 1180 × 820), et `palette-evaluation-compacte` « la bulle : toucher un nom… » (#1336), rouge au verdict de la 1.299.0.

## 5. Points d'attention du mandat

- **(a) Notes et niveaux** : aucun rouge. `notes-demo-inchangees-1.286-lot-b` vert au premier essai (point 3 et 17a). Aucun écart de note ni de niveau hors des trois cas prévus n'a fait échouer un banc.
- **(b) Fenêtre « Des notes ont changé »** : aucun banc qui ne la cherche pas n'a échoué à cause d'elle. Recherche faite dans le texte complet des erreurs des 40 rapports (messages et piles, hors du banc `notes-changees`) : aucune ne nomme la fenêtre. Limite : un banc qu'elle gênerait sans paraître dans le message d'erreur échapperait à cette recherche ; aucun rouge neuf ne laisse cette place.
- **(c) Bancs `codex-*`, `presences-*`, `restauration-*`, `trimestre-*`** : aucun rouge. Deux instables dans `codex-1281`, tous deux à la mise en place (`deux-temps-de-banc.js:157`), verts à la reprise.
- **(d) Essais réparés par la demande 276** :

| Fiche | Essai | Point 3 | Verdict |
|---|---|---|---|
| #1365 | `critere-algorithmique-calculs-4c:159`, « le poser dans la phrase du décompte… » | vert du premier coup | 1a, vert du premier coup |
| #1336 | `palette-evaluation-compacte:324`, « la bulle : toucher un nom… » | vert du premier coup | 2a, vert du premier coup |
| #1344 | `je-regarde-evaluer-2026-11-18:338`, B, aux deux tailles | non joué (hors de la liste) | 7b, vert du premier coup aux deux tailles |
| #1345 | `nous-faisons-evaluer-2026-11-20:37`, 1180 × 820 | vert du premier coup | 2b, vert du premier coup (820 × 1180 aussi) |
| #1349 | `bareme-3-evaluer:274`, « invariant 1 » | vert du premier coup | 16a, vert du premier coup |

  La base n'est pas modifiée. #1344 se mesurait en boucle (`--repeat-each=5`) : un passage vert ne dit rien de la boucle, que je n'ai pas jouée.
- **(e)** Les instructions sont comparées, pas les lignes (§ 4).
- **(f)** `parcours-5-monter-ton-cours` : ses quatre essais verts au premier essai, au point 3 et en 17a (les lignes 216 et 425 étaient instables au verdict de la 1.299.0).

## 6. Instables (rouge puis vert) : 35

| Essai | Demi-morceau | Ligne de l'échec | Au verdict de la 1.299.0 |
|---|---|---|---|
| `seuils-une-source:30` | 1a | 47 | instable, même ligne |
| `parcours-8-commentaires:634` | 1b | 480 | **absent** |
| `parcours-8-commentaires:857` | 1b | 237 | **absent** |
| `bulle-fixe-2026-11-19:28` | 2a | 57 | **absent** |
| `fiche-complete-2026-12-02:153` | 2b | délai de l'essai (120 s) | instable, pareil |
| `parcours-fleches-2026-11-10:425` | 2b | `releve-bulle.js:216` | instable, même ligne |
| `palette-evaluation-un-defilement-1214:195` | 3a | 224 | instable, même ligne |
| `entree-demo-2026-11-30:159`, trois tailles | 4b | 125 | instable à deux tailles ; 1180 × 820 **absent** |
| `entree-demo-2026-11-30:272` | 4b | 125 | **absent** |
| `critere-algorithmique-palette:169` | 6a | 210 | **absent** (rouge intermittent nommé au mandat) |
| `palette-retroaction-compacte:240` | 6a | 252 | instable, même ligne |
| `evaluation-lot-2026-11-27:191` | 7a | 185 | instable, même ligne |
| `temoin-enregistrement-lot-b:462`, deux variantes | 7b | 489 | instable, une variante |
| `hors-ligne-lot-1-codex-plus-recent:207` | 8a | `deux-temps-de-banc.js:157` | **absent** |
| `deux-temps-modelisation-2026-11-12:293`, `:329`, `:389` | 9b | `deux-temps-de-banc.js:157` | **absents** |
| `codex-1281-lot-a-demo-et-ouverture:264`, `:399` | 10a | `deux-temps-de-banc.js:157` | **absents** (ce banc l'était à `:368`) |
| `evaluer-868-avec-ou-sans-copie:212` | 10a | 227 | instable, même ligne |
| `texte-troue-reperes-enonces:173` | 10b | 196 | instable, même ligne |
| `registre-longitudinal-915:368` | 11a | 413 | instable, ligne 424 (décalage non vérifié) |
| `copie-demo-bibliotheque-31-oct:51` | 11b | 110 | instable, même ligne |
| `carte-aide-materiel-2026-11-13:579` | 12a | `classe-de-banc.js:124` | **absent** |
| `demo-par-standards-2026-11-22:88` | 14a | `deux-temps-de-banc.js:157` | **absent** |
| `parcours-2-ma-classe-2026-11-09:236` | 15a | 214 | instable, même ligne |
| `ortho-parcours-ouvrir-ton-service:200` | 15b | 131 | **absent** |
| `parcours-4-recevoir-et-rendre-2026-11-09:345` | 16a | délai de l'essai (300 s) | **absent** |
| `tableau-de-notation-1:575` | 17a | 514 | instable, même ligne |
| `exports-2026-12-01:58` | 18a | 114 | instable, même ligne |
| `tableau-notation-note-chiffree-2026-12-20:132` | 18a | 148 | instable, même ligne |
| `grilles-sous-criteres-condense:52` | 18b | 87 | instable, même ligne |

**Fait.** 35 instables contre 27 au verdict de la 1.299.0. Seize essais instables, dans onze bancs, n'y étaient pas (en gras). Aucun n'a été rejoué sur la 1.299.0 : l'outil les tolère, et le mandat ne demande la comparaison que pour un rouge.

**Fait, à part.** Huit de ces seize tombent à la même instruction de mise en place, `deux-temps-de-banc.js:157` (la ligne 156 de la 1.299.0 : le cours créé n'est pas encore lu, attendu 1, reçu 0), dans quatre bancs. Au verdict de la 1.299.0, cette ligne faisait deux instables. **Inférence, non établie** : la version change ce harnais, et la hausse peut en venir, ou d'une machine plus lente en soirée ; je n'ai rien mesuré qui départage. Cela vaudrait une mesure à froid avant la 1.301.

**Fait, à part.** `parcours-4-recevoir-et-rendre:345` a épuisé son délai de 300 s au premier essai, puis vert. Ce qui l'a retenu n'est pas connu.

## 7. Mémoire

| Passage | Fin | Durée | Libre avant → après | Compresseur avant → après (Mo) |
|---|---|---|---|---|
| 1a | 16 h 51 | 274 s | 78 → 78 % | 1 266 → 1 351 |
| 1b | 16 h 58 | 360 s | 78 → 78 % | 1 349 → 1 345 |
| 2a | 17 h 02 | 237 s | 78 → 78 % | 1 343 → 1 338 |
| 2b (coupé) | 17 h 10 | 485 s | 77 → 78 % | 1 338 → 1 335 |
| 2b (directe) | 17 h 20 | 615 s | 78 → 78 % | 1 335 → 1 332 |
| 3a | 17 h 26 | 344 s | 78 → 78 % | 1 332 → 1 328 |
| 3b | 17 h 30 | 234 s | 78 → 78 % | 1 328 → 1 322 |
| 4a (coupé) | 17 h 38 | 485 s | 78 → 78 % | 1 322 → 1 320 |
| 4a (directe) | 17 h 47 | 529 s | 78 → 78 % | 1 320 → 1 319 |
| 4b (directe) | 18 h 05 | 1 074 s | 78 → 80 % | 1 319 → 1 344 |
| 5a | 18 h 08 | 127 s | 79 → 79 % | 1 344 → 1 318 |
| 5b | 18 h 11 | 205 s | 79 → 80 % | 1 317 → 1 315 |
| 6a | 18 h 15 | 231 s | 79 → 80 % | 1 315 → 1 311 |
| 6b | 18 h 19 | 228 s | 80 → 80 % | 1 311 → 1 308 |
| 7a | 18 h 22 | 212 s | 79 → 80 % | 1 308 → 1 305 |
| 7b | 18 h 28 | 308 s | 80 → 80 % | 1 305 → 1 307 |
| 8a | 18 h 31 | 182 s | 79 → 80 % | 1 307 → 1 257 |
| 8b | 18 h 36 | 334 s | 79 → 79 % | 1 257 → 1 389 |
| 9a | 18 h 42 | 310 s | 79 → 79 % | 1 388 → 1 385 |
| 9b | 18 h 46 | 248 s | 79 → 79 % | 1 385 → 1 378 |
| 10a | 18 h 50 | 236 s | 79 → 79 % | 1 378 → 1 376 |
| 10b | 18 h 54 | 257 s | 79 → 79 % | 1 375 → 1 373 |
| 11a | 18 h 57 | 124 s | 79 → 79 % | 1 372 → 1 371 |
| 11b | 19 h 03 | 347 s | 78 → 78 % | 1 352 → 1 339 |
| 12a | 19 h 07 | 246 s | 78 → 78 % | 1 339 → 1 326 |
| 12b | 19 h 09 | 107 s | 78 → 78 % | 1 325 → 1 325 |
| 13a | 19 h 11 | 120 s | 78 → 78 % | 1 325 → 1 325 |
| 13b | 19 h 13 | 111 s | 78 → 79 % | 1 325 → 1 324 |
| 14a (directe) | 19 h 18 | 291 s | 79 → 78 % | 1 324 → 1 323 |
| 14b | 19 h 21 | 235 s | 78 → 78 % | 1 323 → 1 323 |
| 15a (directe) | 19 h 25 | 193 s | 80 → 80 % | 1 320 → 1 312 |
| 15b | 19 h 29 | 276 s | 80 → 80 % | 1 312 → 1 306 |
| 16a (directe) | 19 h 41 | 684 s | 79 → 80 % | 1 306 → 1 299 |
| 16b | 19 h 43 | 127 s | 80 → 80 % | 1 299 → 1 297 |
| 17a | 19 h 47 | 202 s | 80 → 79 % | 1 297 → 1 297 |
| 17b | 19 h 48 | 103 s | 79 → 79 % | 1 287 → 1 287 |
| 18a | 19 h 51 | 182 s | 79 → 79 % | 1 287 → 1 287 |
| 18b | 19 h 53 | 63 s | 77 → 78 % | 1 287 → 1 287 |
| 19a | 19 h 56 | 184 s | 78 → 78 % | 1 286 → 1 285 |
| 19b | 19 h 59 | 179 s | 78 → 78 % | 1 285 → 1 285 |
| 20a | 20 h 03 | 252 s | 78 → 78 % | 1 285 → 1 282 |
| 20b | 20 h 05 | 145 s | 78 → 78 % | 1 282 → 1 281 |

**Fait.** La garde (60 %) n'a jamais été approchée ni forcée. Plus forte hausse du compresseur en un passage : 132 Mo (8b, `je-regarde-lire-ta-classe` rouge). Au point 3, un creux à 70 % après `je-regarde-recevoir`, remonté à 80 % au banc suivant ; `nous-faisons-evaluer` joué seul : 80 % avant, 80 % après. Fin : 77 % libre.

## 8. Délégations de la règle 18

- **Cas 2, exercé par le fil d'assemblage** (nuage), pas par cette session : la retouche du banc `presences-lot-d-enregistrement` (§ 3). Cette session a vérifié le périmètre du commit et apporté la preuve sur le Mac.
- **Cas 1** : aucun. La base n'est pas modifiée par cette session.

## 9. Ce qu'il faut pour la suite

- Le verdict est vert sur `78ae7c184` ; la mise en ligne se fait depuis le nuage, par le fil d'assemblage. Je n'ai rien poussé sur `main` ni sur la branche d'assemblage.
- L'état des 40 demi-morceaux est dans `~/Library/Caches/labo-codex-verdict/pw-morceaux` (sha `78ae7c184`) ; le jeton (code 0) est dans `scripts/.verdict-playwright.json` de `../labo-codex-1.300.0` (ignoré de git). Les journaux et la lecture de chaque rapport sont dans `~/Library/Caches/labo-codex-verdict/assemblage-1.300.0/`.
- État mis de côté, intact : `pw-morceaux-1.299.0-5c98a5daf`.
- Arbres en place, propres : `../labo-codex-1.300.0` (`78ae7c184`) et `../labo-codex-1.299.0` (`5c98a5daf`), à retirer seulement après la mise en ligne (`git worktree remove`, jamais `--force`). Ce rapport vit dans un arbre à part, `../labo-codex-rapport-2bz0ru`, sur `claude/project-thread-2bz0ru`.
- La base peut perdre les cinq essais du point (d) : c'est au fil d'assemblage d'en décider.

## 10. Ce que ce rapport ne couvre pas

Vitest sur `78ae7c184` (joué dans le nuage, pas ici) ; les dix-neuf bancs du point 3 rejoués seuls sur `78ae7c184` (le verdict les couvre) ; les instables, non rejoués sur la 1.299.0, dont les seize absents du verdict d'avant et la hausse à `deux-temps-de-banc.js:157` ; ce qui a retenu `parcours-4-recevoir-et-rendre:345` cinq minutes ; la boucle de #1344 ; le décalage de ligne de `registre-longitudinal-915` (413 contre 424) ; et ce que le mandat exclut déjà (Safari lui-même, l'iPad, dont le bandeau vert sur la fenêtre « Des notes ont changé », l'œil humain sur les couleurs, la vraie session Cloudflare Access).
