# Rapport : verdict WebKit de la 1.307.0 — VERT sur `57d4efa28` (jeton écrit)

Mis à jour le 28 déc. 2026, 5 h 40 (heure du Mac), par la session de Claude Code du Mac. Mandat : `plans de travail/MANDAT-2026-12-27-assemblage-1.307.0.md`.

**Le verdict est rendu : jeton `57d4efa2`, code 0.** 2 647 essais en 20 morceaux (40 demi-morceaux, tous joués une seule fois) : 2 604 verts, 24 verts au second essai, 19 rouges, 81 sautés. Les 19 rouges sont connus à la base (`juger` : « nouveaux : [] »). Aucun rouge neuf.

Rien n'est poussé sur `main`, aucune fusion, aucune mise en ligne depuis ce Mac. Ce rapport est sur `claude/project-thread-mh5w1y` (partie d'`adf03d953` ; le sommet jugé `57d4efa28` n'y est pas fusionné, il est sur la branche d'assemblage, qui n'a reçu aucun commit de cette session).

**Réserve levée.** Le correctif de `js/parcours-moteur.js` (sommets `85e28a4eb`, `adf03d953`, `57d4efa28`) était signalé comme ajouté après l'accord de 18 h 18. Grégoire a répondu « Oui, avec le correctif » à la carte de décision le 28 déc. à 2 h 32.

Les § 1 à 8 racontent la nuit d'avant le redémarrage et restent tels quels ; le § 8 (« Non fait ») est périmé par ce § 0, sauf le rejeu à la base, toujours non fait et devenu sans objet (aucun rouge neuf).

## 0. Troisième passage, sur `57d4efa28` (28 déc., 2 h 39 à 5 h 36) : le verdict

**Départ.** Mac redémarré à 2 h 33 (mesuré). Mémoire libre 88 %, compresseur 0,1 Go, secteur, aucune autre vérification. Charge du démarrage attendue jusqu'à 2 h 39. État du second passage rangé sans rien effacer (`pw-morceaux-1.307.0-passage-2-adf03d953`, `assemblage-1.307.0/passage-2/`). `git fetch` : sommet `57d4efa28ff31727de7e8068f003b2c6c3d709a4`, `adf03d953` en est l'ancêtre, écart de deux fichiers (`js/parcours-moteur.js`, `index.html`), `origin/main` inchangée (`81d95a8de`), `merge --ff-only`. Aucun banc joué avant ; Vitest non rejoué (vert sur `e8f685432`, § 2).

**Mémoire.** 88 % au départ, 81 % à la fin ; compresseur de 0,2 à 0,8 Go. La garde n'a jamais approché son seuil. Une pause de 4 minutes avant 10a : la charge est montée à 7,3 (sauvegarde Time Machine et XProtect du système, aucun processus à moi), la garde de charge a refusé le lancement, repris à 4,8.

**2a, la comparaison demandée.** 275 s, mémoire 86 → 86 %, compresseur 597 → 616 Mo. Premier passage : 275 s, 1 point. Les 497 s et 12 points du second passage (sur `adf03d953`, compresseur déjà à 4,6 Go) ne se reproduisent pas : le signal venait de l'état du Mac, pas du correctif.

**Le rouge neuf du premier passage ne revient pas.** 14b, qui porte `nous-faisons-evaluer-ce-qui-existe-1273`, est vert (57 verts, 2 instables connus). `juger` range en « réparées » quatre essais rouges à la base et verts ici : `nous-faisons-evaluer-2026-11-20` (1180 × 820), `demo-deja-ouverte-troisieme-groupe-2026-11-23` (deux formats), `carte-aide-materiel-2026-11-13` I1.

### Les 19 rouges, tous connus à la base

| Demi | Banc | Instruction |
|---|---|---|
| 3a | `perspective-coins-2026-11-17:81` | :155 |
| 6a | `pied-de-page-et-assistance-2026-11-10:42` (quatre formats) | :53 (#1354) |
| 8b | `aide-lot-2c-bis-1152:38` | :52 |
| 12a | `groupe-nomme-son-cours-872b:22` | :202 |
| 13a | `lot-a-anonymisation-enregistre:416` | :437 |
| 13b | `parcours-8-commentaires-2026-11-09:623` | :237 |
| 14a | `profil-942-lecon-manquee:122` | :212 |
| 15b | `je-regarde-commentaires-2026-11-22:79` (deux formats) | `deux-temps-de-banc.js:88` |
| 15b | `nous-faisons-recevoir-2026-11-19:130` (deux formats) | `classe-de-banc.js:77` |
| 18a | `accueil-epure-2026-11-07:166` | :168 (pied de page, #1354 ; déjà rouge au point 3) |
| 19b | `je-regarde-lire-ta-classe-2026-11-22:62` (deux formats) | `deux-temps-de-banc.js:88` |
| 20b | `je-regarde-recevoir-2026-11-17:106` (deux formats) | `recevoir-modele-de-banc.js:183` |

Une observation, non mesurée plus loin : les rouges de 15b et 19b disent tous qu'une bulle n'avance pas d'une étape (« 4 sur 10 » attendu « 5 sur 10 », « 2 sur 9 » attendu « 3 sur 9 »). Ils sont rouges à la base aux mêmes instructions, donc hors de cette version ; le correctif du clic perdu ne les a pas rendus verts.

### Les 24 verts au second essai

La liste est celle de `juger` (bloc « instables »). Huit n'ont pas de ligne dans les résumés du verdict de la 1.305.0 : `bareme-3-evaluer:274` (page fermée, famille #1349), `ortho-menu-vue-orthopedagogie:117`, `nous-faisons-classe-2026-11-19:285` (délai d'attente de l'application), `je-regarde-donnees-2026-11-22:84` (820 × 1180), `codex-1281-lot-a-demo-et-ouverture:264`, `deux-temps-modelisation-2026-11-12:293`, `carte-aide-materiel-2026-11-13:579`, `hors-ligne-lot-1-stockage-et-copies-depuis:40`. Quatre d'entre eux tombent sur la même instruction de harnais, `deux-temps-de-banc.js:157`. Aucun n'a été rejoué (aucun second passage d'un demi-morceau jugé).

### Points d'attention du mandat

Aucun écart de note ou de niveau, aucune erreur nommant un nom retiré, rien sur la gomme ni sur « Tes outils » dans les 40 demi-morceaux.

### Durées et mémoire par demi-morceau

| Demi | Fin | Durée (s) | Mémoire libre |
|---|---|---|---|
| 1a | 02:42 | 164 | 87 → 86 % |
| 1b | 02:45 | 153 | 86 → 85 % |
| 2a | 02:49 | 275 | 86 → 86 % |
| 2b | 02:53 | 188 | 86 → 86 % |
| 3a | 02:58 | 345 | 86 → 86 % |
| 3b | 03:04 | 304 | 86 → 86 % |
| 4a | 03:07 | 158 | 86 → 86 % |
| 4b | 03:09 | 109 | 86 → 86 % |
| 5a | 03:10 | 111 | 86 → 86 % |
| 5b | 03:16 | 325 | 86 → 86 % |
| 6a | 03:20 | 217 | 86 → 86 % |
| 6b | 03:23 | 197 | 86 → 86 % |
| 7a | 03:26 | 151 | 86 → 86 % |
| 7b | 03:30 | 255 | 86 → 85 % |
| 8a | 03:33 | 138 | 84 → 85 % |
| 8b | 03:37 | 279 | 86 → 86 % |
| 9a | 03:40 | 170 | 85 → 85 % |
| 9b | 03:46 | 309 | 85 → 85 % |
| 10a | 03:52 | 148 | 83 → 82 % |
| 10b | 03:55 | 183 | 82 → 82 % |
| 11a | 04:00 | 250 | 83 → 82 % |
| 11b | 04:03 | 164 | 83 → 83 % |
| 12a | 04:06 | 208 | 83 → 83 % |
| 12b | 04:10 | 224 | 83 → 83 % |
| 13a | 04:13 | 177 | 83 → 83 % |
| 13b | 04:20 | 395 | 83 → 83 % |
| 14a | 04:24 | 254 | 83 → 83 % |
| 14b | 04:28 | 181 | 83 → 83 % |
| 15a | 04:34 | 393 | 83 → 83 % |
| 15b | 04:45 | 612 | 83 → 82 % |
| 16a | 04:49 | 243 | 82 → 82 % |
| 16b | 04:54 | 297 | 82 → 82 % |
| 17a | 04:58 | 212 | 82 → 82 % |
| 17b | 05:02 | 238 | 82 → 82 % |
| 18a | 05:07 | 303 | 83 → 82 % |
| 18b | 05:16 | 524 | 82 → 82 % |
| 19a | 05:21 | 252 | 83 → 82 % |
| 19b | 05:29 | 490 | 82 → 82 % |
| 20a | 05:32 | 157 | 82 → 82 % |
| 20b | 05:36 | 226 | 80 → 81 % |

### Disposition des constats (ce passage)

- Rouges connus : rien à inscrire, ils sont déjà à la base.
- Huit instables sans précédent à la 1.305.0, dont quatre sur `deux-temps-de-banc.js:157` : *inscrire et continuer* ; je ne l'ai pas inscrit au BACKLOG (aucun symptôme vécu par Grégoire), le fil d'assemblage en dispose.
- Bulles qui n'avancent pas (15b, 19b) : même disposition.
- À faire après la mise en ligne seulement : retirer l'arbre `../labo-codex-1.307.0` (sans `--force`).

## 1. Ouverture (27 déc., 20 h 02)

- Node v24.18.0. Sommet `e8f685432`, conforme au lancement. `origin/main` = `81d95a8de` ; depuis `549c5dd40` (1.305.0 en ligne), seul `RELAIS.md` a changé : écart de documents, permis par le point 1. `549c5dd40` est ancêtre du sommet.
- Aucune autre vérification en cours. Secteur. Dernier redémarrage : 27 déc., 15 h 45. Mémoire libre 82 %, compresseur 1,2 Go.
- Arbre `../labo-codex-1.307.0`, branche locale `assemblage/1.307.0-2026-12-27`, `npm ci` fait. L'état du verdict précédent est renommé `pw-morceaux-1.305.0`, rien d'effacé.

## 2. Vitest

Entier, depuis `tests/`, sur `e8f685432` : 1 205 fichiers, 16 731 essais, tous verts (55 s). Non rejoué sur les sommets suivants (rejoué vert dans le nuage, selon le fil d'assemblage).

## 3. Bancs du point 3 (WebKit du Mac, un à un)

| Banc | Résultat |
|---|---|
| `annotation-gomme` | 7 verts |
| `cartouche-enregistrer-reste-ouverte` | 1 vert |
| `deux-barres-annoter` | 15 verts |
| `lot-f-gestes-hors-temoin` | 3 verts |
| `modelisation-jumelle-d-annoter` | 5 verts |
| `palette-annotation-disposition` | 8 verts, 1 sauté |
| `standards-sans-portfolio-lot-3` | 2 verts |
| `accueil-epure-2026-11-07` | 7 verts, 6 sautés, 1 rouge : « pied de page », `null is not an object` à l'évaluation du pied de page, même instruction qu'au verdict de la 1.305.0 (#1354) |
| `accueil-tes-outils-2026-12-27` | 11 verts, 1 sauté, 1 rouge aux deux essais, rejoué seul une fois : rouge. Banc accordé, ci-dessous |

### Banc accordé en route (règle 18, cas 2 ; point 3 bis)

- Essai : `accueil-tes-outils-2026-12-27.spec.js:353`, « au clavier ». Instruction : ligne 385, après `page.keyboard.press('Tab')`. Reçu « BODY », attendu « conception-carte (pastille) ».
- Cause mesurée : sous WebKit du Mac, comme sous Safari par défaut, Tab ne s'arrête pas sur un bouton ; Option + Tab oui. Sur une page nue (une carte focalisable, un bouton, un champ), Tab mène au champ, Alt+Tab au bouton. La pastille est un `<button>` (`js/accueil-outils.js:264`).
- Précédent au dépôt : `bareme-3-evaluer.spec.js:217`.
- Le fil d'assemblage a poussé `89fafbc47` (un seul fichier, ce banc : `Alt+Tab` sous WebKit). Vérifié (ancêtre, `origin/main` inchangée, un fichier de `tests/`), pris par `git merge --ff-only`, banc rejoué : 12 verts, 1 sauté.

## 4. Premier passage du verdict, sur `89fafbc47` (20 h 16 à 22 h 50) : 30 demi-morceaux sur 40

Joué 1a à 15b, puis arrêté à la demande du fil d'assemblage. État gardé : `~/Library/Caches/labo-codex-verdict/pw-morceaux-1.307.0-passage-1` et `assemblage-1.307.0/passage-1`. Sur ces 30 demi-morceaux : 1 813 verts, 21 verts au second essai, 15 rouges, 54 sautés. 16a à 20b non joués.

Points (a), (b), (c) du mandat : aucun écart de note ou de niveau, aucune erreur de page nommant un nom retiré, rien sur la gomme ni sur « Tes outils ».

### Rouges : 14 connus, 1 neuf

| Essai | Demi-morceau | Instruction | Au verdict de la 1.305.0 |
|---|---|---|---|
| `perspective-coins-2026-11-17:81` | 3a | ligne 155 | même |
| `pied-de-page-et-assistance-2026-11-10:42`, quatre variantes | 6a | ligne 53 | mêmes |
| `aide-lot-2c-bis-1152:38` | 8b | ligne 52, « report » | même |
| `groupe-nomme-son-cours-872b:22` | 12a | ligne 202 | même |
| `lot-a-anonymisation-enregistre:416` | 13a | ligne 437 | même |
| `parcours-8-commentaires-2026-11-09:623` | 13b | ligne 237 | même |
| `profil-942-lecon-manquee:122` | 14a | ligne 212 | même |
| `je-regarde-commentaires-2026-11-22:79`, deux tailles | 15b | `deux-temps-de-banc.js:88`, puis `trois-modeles-de-banc.js:41` et `:45` | mêmes lignes |
| `nous-faisons-recevoir-2026-11-19:130`, deux tailles | 15b | `classe-de-banc.js:77` ; à 820 × 1180, premier essai au délai de 480 s (ligne 162) | 77 connu ; le délai de 480 s vu au verdict de la 1.300.0 |
| **`nous-faisons-evaluer-ce-qui-existe-1273:17`** | 14b | `harness/nous-faisons-evaluer-de-banc.js:373`, délai de 300 s aux DEUX essais | **hors base** |

### Le rouge neuf de 14b

- À l'échec, la page montre la fiche de la grille avec « 1 critère » : le clic sur « + Ajouter un critère » (ligne 377 du harnais) n'a rien ajouté, et le `fill` de la ligne 373 attend le deuxième critère 300 s.
- Même instruction que l'instable connu `parcours-5-monter-ton-cours:425` (rapport de la 1.305.0, § 5 : 1 sur 40, et 1 sur 26 à sa base). Ici un autre essai, rouge deux fois : clause (f) appliquée.
- Rejoué seul trois fois sur `89fafbc47`, sans reprise : 3 verts.
- Second cas au même passage : `nous-faisons-recevoir:327` (15b), même ligne 373, vert à la reprise.
- Cause trouvée dans le nuage par le fil d'assemblage (non mesurée ici) : le moteur des parcours amenait le geste suivant à l'écran entre l'appui et le lâcher, et le clic se perdait. Défaut de l'application, présent aussi dans la 1.305.0.

### Verts au second essai (21)

Déjà vus à la même ligne au verdict de la 1.305.0 : `evaluer-868-avec-ou-sans-copie:212` (l. 227), `temoin-enregistrement-lot-b:462` à 768 px sombre (l. 489), `registre-longitudinal-915:368` (l. 424), `parcours-2-ma-classe:236` (l. 214), `grilles-sous-criteres-condense:53` (l. 88), `exports-2026-12-01:58` (l. 114), `nous-faisons-evaluer-2026-11-20:37` (`classe-de-banc.js:91`), `parcours-fleches-2026-11-10:425` (`releve-bulle.js:216`), `tableau-notation-note-chiffree-2026-12-20:132` (l. 148), `palette-evaluation-un-defilement-1214:195` (l. 224), `entree-demo-2026-11-30:159` aux deux tailles et `:272` (l. 125).

Hors de ceux du verdict de la 1.305.0, non remesurés :

| Essai | Demi-morceau | Instruction |
|---|---|---|
| `temoin-dans-le-flux-1240:160` | 1a | délai de 90 s (revu au second passage, 1a) |
| `temoin-enregistrement-lot-b:462`, 360 px clair et 768 px clair | 3a | ligne 489, celle de la variante déjà instable |
| `texte-troue-reperes-enonces:173` | 6a | ligne 196 |
| `parcours-4-recevoir-et-rendre:345` | 8b | délai de 300 s |
| `en-tete-epure-2026-11-07:177` | 12b | ligne 221 |
| `je-regarde-cibles-2026-11-23:125` | 14b | `deux-temps-de-banc.js:157` (#1344) |
| `nous-faisons-recevoir:327` | 15b | `nous-faisons-evaluer-de-banc.js:373` (le clic perdu) |

`bulle-fixe-2026-11-19:28` (10a) : vert du premier coup à ce passage.

## 5. Les deux sommets suivants

- **`85e28a4eb`** (22 h 50) : `js/parcours-moteur.js`, `index.html`, le harnais `nous-faisons-evaluer-de-banc.js`. Vérifié (ancêtre, `origin/main` inchangée, trois fichiers), pris par avance rapide. Bancs seuls : `nous-faisons-evaluer-ce-qui-existe-1273` 3 verts sur 3 ; `nous-faisons-evaluer-2026-11-20` 5 verts ; `parcours-5-monter-ton-cours` 3 verts et l'instable connu `:425` (ligne 123). Retiré par le fil d'assemblage avant tout demi-morceau : `ortho-parcours-ouvrir-ton-service` rougissait dans le nuage.
- **`adf03d953`** (23 h 22) : `js/parcours-moteur.js`, `index.html`. Vérifié de même, pris par avance rapide. Bancs seuls : `ortho-parcours-ouvrir-ton-service` 5 verts ; `nous-faisons-evaluer-ce-qui-existe-1273` vert ; `parcours-fleches-2026-11-10` 8 verts, 4 sautés, l'instable connu `:425` (`releve-bulle.js:216`).

### Second passage du verdict, sur `adf03d953` (23 h 25 à 23 h 41) : 3 demi-morceaux sur 40

| Demi-morceau | Durée | Résultat | Mémoire libre |
|---|---|---|---|
| 1a | 255 s | 57 verts, 1 instable (`temoin-dans-le-flux-1240:160`, délai de 90 s) | 72 → 69 % |
| 1b | 152 s | 60 verts, 1 sauté, 1 instable (`evaluer-868:212`, l. 227, connu) | 71 → 70 % |
| 2a | 497 s (275 s au premier passage) | 73 verts, 1 instable (`reserve-hors-ligne-lot-b:203`, délai de 180 s, pas vu avant) | 70 → 58 % |

Aucun rouge. État gardé dans `~/Library/Caches/labo-codex-verdict/pw-morceaux` (sha `adf03d953`) : il se reprend tel quel si le sommet ne bouge pas et si la mémoire revient, mais un redémarrage suivi d'un verdict d'un trait est plus sûr.

## 6. Mémoire

| Moment | Mémoire libre | Compresseur |
|---|---|---|
| 20 h 02, départ | 82 % | 1,2 Go |
| 22 h 50, après 30 demi-morceaux | 78 % | 1,2 Go |
| 22 h 57, après `parcours-5-monter-ton-cours` seul (2,3 min) | 61 % | 2,5 Go |
| 23 h 22, avant le second passage | 73 % | 2,4 Go |
| 23 h 41, après 2a | 58 % | 4,6 Go |
| 23 h 51, première attente | 59 % | 4,5 Go |
| 23 h 55, deuxième attente | 60 % | 4,5 Go |
| 23 h 56, deuxième attente (suite) | 60 % | 4,5 Go |
| 0 h 01, troisième attente | 60 % | 4,4 Go |

- Aucun processus de test ne reste ; les plus gros compressés (Claude, WindowServer, Finder) totalisent environ 1 Go. Les 4,5 Go du compresseur ne sont détenus par aucun processus visible : seul un redémarrage les rend (mêmes mesures que les 4, 8 et 10 décembre).
- Le premier passage a tenu 30 demi-morceaux à 78-82 %, `parcours-5` compris (9b : 81 → 80 %). Le même banc joué seul sur `85e28a4eb`, le sommet retiré, a coûté 18 points ; puis 2a, sur `adf03d953`, 12 points et 222 s de plus qu'au premier passage. Cause non cherchée : la machine déjà chargée, ou le correctif du moteur (hypothèses, rien de mesuré).
- Le compresseur perd environ 5 Mo par minute : à ce rythme, le seuil de 70 % n'est pas atteignable cette nuit sans redémarrage.

## 7. Délégation (règle 18)

- Cas 2, une fois : le banc `accueil-tes-outils` accordé (§ 3), par le fil d'assemblage, sommet pris dans les conditions du point 3 bis.
- Hors du point 3 bis, deux fois : les sommets `85e28a4eb` et `adf03d953`, qui changent l'application, pris sur consigne du coordinateur (voir la réserve en tête).
- Aucun cas 1 : rien n'est entré à la base des rouges connus.
- La garde de mémoire n'a pas été forcée ; aucun demi-morceau jugé n'a été rejoué.

## 8. Non fait

- `juger`, le jeton, les demi-morceaux 2b à 20b sur `adf03d953`.
- Le rejeu du rouge de 14b à la base `549c5dd40` : devenu sans objet, la cause étant trouvée ; aucun arbre de base n'a été créé.
- Safari réel, l'iPad, le Pencil.
