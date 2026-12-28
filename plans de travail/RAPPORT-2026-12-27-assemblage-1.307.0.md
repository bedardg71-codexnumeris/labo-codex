# Rapport : verdict WebKit de la 1.307.0 — NON RENDU (arrêt de la garde de mémoire)

Écrit le 28 déc. 2026, 0 h 02 (heure du Mac), par la session de Claude Code du Mac. Mandat : `plans de travail/MANDAT-2026-12-27-assemblage-1.307.0.md`.

**Aucun jeton n'est écrit et `juger` n'a pas été lancé.** Le verdict a été repris de zéro deux fois sur trois sommets successifs ; le dernier passage, sur `adf03d953`, est suspendu après 3 demi-morceaux sur 40, la mémoire libre étant passée sous la garde (58 %) sans remonter en trois attentes. Rien n'a été forcé. Aucun rouge propre à la version n'est établi ; un vrai défaut du moteur des parcours, présent aussi dans la 1.305.0 en ligne, a été trouvé par le premier passage et corrigé dans le nuage.

Rien n'est poussé sur `main`, aucune fusion, aucune mise en ligne. Ce rapport est sur `claude/project-thread-mh5w1y`, parti du sommet `adf03d953` ; la branche d'assemblage n'a reçu aucun commit de cette session.

**Réserve pour Grégoire.** Les sommets `85e28a4eb` puis `adf03d953` changent un fichier de l'application (`js/parcours-moteur.js`, et son jeton dans `index.html`). Le point 3 bis du mandat prévoyait « rapport et arrêt » pour un tel changement ; il a été décidé par le fil d'assemblage et le coordinateur, après l'accord de mise en ligne de 18 h 18. Les essais joués ici sont locaux ; ils ne valent pas approbation de ce correctif.

## 0. La suite proposée

1. Redémarrer le Mac (décision de Grégoire) : le compresseur tient 4,5 Go qu'aucun processus ne détient (§ 6), et ne les rend pas.
2. Juste après le redémarrage, charge retombée, jouer le verdict de zéro sur le sommet du moment, d'un trait, sans banc ciblé avant (les bancs du point 3 et ceux des correctifs sont déjà joués, § 3 et § 5).
3. Ne rejouer aucun banc de parcours seul avant ce verdict : `parcours-5-monter-ton-cours` seul a coûté 18 points de mémoire sur `85e28a4eb` (§ 6).
4. Surveiller 2a au prochain passage : s'il coûte de nouveau plus de dix points sur `adf03d953`, c'est le correctif du moteur qu'il faut regarder, pas la machine.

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
