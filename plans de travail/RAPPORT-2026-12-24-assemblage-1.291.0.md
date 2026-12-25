# Rapport : verdict WebKit de la 1.291.0

24 déc. 2026, Mac de Grégoire, 15 h 05 à 18 h 30 (Toronto). Mandat : `plans de travail/MANDAT-2026-12-24-assemblage-1.291.0.md`.

## En une ligne

**Jeton ROUGE (code 1) sur `de5f1daad`.** Un rouge neuf, propre à la version : `parcours-4-recevoir-et-rendre-2026-11-09.spec.js:345`. Rouge 4 fois sur 4 sur le sommet, vert 3 fois sur 3 sur `origin/main`. Rien n'est à mettre en ligne en l'état (règle 18, cas 3 ; point (b) du mandat).

## 1. Ouverture (sans écart)

| Mesure | Valeur |
|---|---|
| Sommet de `origin/assemblage/1.291.0-2026-12-24` | `de5f1daad29d0ca76a7c95b2464c6601abc32e5e` (attendu) |
| `origin/main` | `274444d7c7f675d5b0c3623fb85d3d089c62a3a0` (attendu), ancêtre du sommet |
| Node | 24.18.0 |
| Autre vérification en cours | aucune (ni playwright ni vitest) |
| Arbres `../labo-codex-1.290.0` et `-rapport` | n'existent plus |
| Mémoire libre, secteur, dernier redémarrage | 79 %, sur secteur, 8 h 19 |
| Arbre | `../labo-codex-1.291.0`, branche locale du même nom, `npm ci` fait |
| État du verdict de la 1.290 | mis de côté : `pw-morceaux-1.290.0-e741af7e4` |

## 2. Vitest

Entier, depuis `tests/` : **15 632 essais verts, 1 142 fichiers**, 55 s.

## 3. Les six bancs de parcours (point 3)

`je-regarde-cours`, `parcours-je-regarde`, `nous-faisons-classe`, `je-regarde-cibles`, `centre-d-aide-parcours`, `ortho-parcours-ouvrir-ton-service` : **19 essais, tous verts au premier essai**, 208 s, mémoire 80 → 79 %.

## 4. Verdict complet

40 demi-morceaux au premier plan, un à la fois, sous `caffeinate -i`. Mémoire libre entre 78 et 82 % du début à la fin ; la garde n'a jamais refusé. 19b (825 s, deux délais de 300 s) et 20b (420 s) joués par la commande directe, gardes vérifiées : ils dépassent le chien de garde de 8 min, comme à la 1.290.0.

`juger 20` : **2 455 essais, 2 407 verts, 25 verts au second essai, 23 rouges (22 à la base, 1 neuf), 80 sautés.** Jeton écrit, code 1.

### Le rouge neuf

`parcours-4-recevoir-et-rendre-2026-11-09.spec.js` › « Recevoir les productions, rendre tes rétroactions », la voie sans fichier : « Rien à importer », « n sur 4 », retenue pour « Reprendre » et « Refaire » (1180 px), ligne 345.

**Faits.**
- Délai de 300 s dépassé à la ligne 366, `page.selectOption('#eval_…', 'D')`, sur le premier critère de la grille (« Clarté »). Le menu est trouvé **désactivé** (`<select disabled>`), puis détaché et recréé, puis invisible jusqu'au délai.
- À l'échec, la bulle affichée est celle de l'étape **3 sur 4**, « Rends tes rétroactions », avec la confirmation « ✓ C'est fait : l'évaluation est verrouillée. », à l'onglet « Exporter ». Le banc, lui, en est encore à l'étape 1 : il n'a ni choisi de niveau ni touché le cadenas.
- Mesures, essai joué seul, sans second essai :

| Arbre | Résultat |
|---|---|
| Sommet `de5f1daad`, dans le verdict (19b) | rouge, rouge (300 s, 306 s) |
| Sommet `de5f1daad`, seul | rouge (301 s), même ligne |
| `origin/main` `274444d7c`, seul | vert, vert, vert (36 s, 37 s, 35 s) |

- Au verdict de la 1.290.0 (`e741af7e4`), le même essai avait dépassé le même délai à la même ligne au premier essai, puis vert au second (42 s). Il n'est pas à la base.

**Inférence (non mesurée).** L'évaluation s'ouvre déjà verrouillée, ou le parcours la tient pour verrouillée, avant le geste du banc : le parcours saute à l'étape 3. Le lot touche `js/parcours-moteur.js` (le défilement de `amenerLeGesteSuivant`), `js/parcours-recevoir.js` et `js/parcours-evaluer.js` ; je n'ai pas cherché lequel. Le précédent de la 1.290.0 dit qu'une cause intermittente existait déjà sur `main` ; le lot la rend systématique sur ce Mac (4 sur 4 contre 0 sur 3).

**Ce que ce rouge n'est pas.** Aucune note, aucun niveau, aucun dépistage comparé n'a changé (point (a)) : c'est un geste qui n'aboutit pas, pas une valeur fausse.

**Disposition.** Règle 18, cas 3 : arrêt. Ni la base ni un banc n'ont été retouchés. Recommandation : chercher pourquoi l'évaluation ouverte par « Rien à importer » est verrouillée avant le premier niveau choisi (voie sans fichier, 1180 px), corriger dans le lot, puis rejouer d'abord ce banc et les `parcours-*`, avant un verdict neuf.

### Rouges à la base (22)

21 de `echecsConnus` et 1 de `echecsIntermittents` (`pratique-restee-en-denotation-2026-12-04`, 19b). Les mêmes 22 qu'à la 1.290.0, moins aucun, plus aucun.

### Verts au second essai (25)

Dont, dans le périmètre du point (b) : `je-regarde-cours-2026-11-19` (sept bulles), `parcours-5-monter-ton-cours` (capture 25, déjà instable à la 1.290.0), `parcours-fleches-2026-11-10` (zoom au pincement), `bulle-sur-telephone-2026-11-09`, les quatre `entree-demo-2026-11-30` (déjà instables aux 1.289.0 et 1.290.0). `presences-lot-d-enregistrement` : vert au second essai, non remesuré (point (d)). La liste entière est dans le jeton.

Bancs d'Aide (point (c)) : aucun rouge hors base ; `aide-lot-2c-bis-1152` reste un rouge connu.

## 5. Délégation (règle 18)

Aucun cas 1 ni cas 2 exercé. Un cas 3 : le rouge neuf ci-dessus.

## 6. État laissé sur le Mac

- `../labo-codex-1.291.0` : sommet jugé `de5f1daad`, jeton rouge ; seul ce rapport s'y ajoute.
- `../labo-codex-1.291.0-temoin-main` : arbre témoin détaché sur `274444d7c`, créé pour la mesure. À retirer par `git worktree remove` (sans `--force`) quand il ne sert plus.
- Outil et relevés : `~/Library/Caches/labo-codex-verdict/assemblage-1.291.0/` (jugement, rouges par demi-morceau, journaux `p4-sommet-1`, `p4-main-1` à `3`).
- Rien sur `main`, aucune demande de fusion touchée, aucun processus arrêté.

---

# Second verdict (sommet `d7c342494`), 24 déc. 2026, 19 h à 20 h 45 (Toronto)

## En une ligne

**JETON VERT sur `d7c342494` (code 0), après reprise à 9b une fois le Mac redémarré : voir la section 7.** D'abord suspendu par la garde de mémoire à 17 demi-morceaux sur 40, sans rouge neuf jusque-là. Le correctif de `parcours-4:345` tient (5 verts sur 5). Il faut un redémarrage du Mac pour reprendre ; l'état est gardé et se reprend à 9b tant que le sommet local reste `d7c342494`.

## 1. Ouverture (sans écart)

`origin/main` `274444d7c`, `origin/assemblage/1.291.0-2026-12-24` `d7c342494` (attendus). Aucun playwright ni vitest en cours. Mémoire libre 80 %, sur secteur, Mac non redémarré depuis 8 h 19. `../labo-codex-1.291.0` avancé par `git merge --ff-only`, arbre propre. État du premier verdict mis de côté : `pw-morceaux-1.291.0-de5f1daad`.

## 2. Vitest

Entier : **15 635 essais verts, 1 142 fichiers.**

## 3. Bancs d'abord, sans second essai

- `parcours-4-recevoir-et-rendre-2026-11-09.spec.js:345`, `--repeat-each=5 --retries=0` : **5 verts sur 5** (175 s en tout). Le banc entier : 4 verts sur 4.
- Les 27 bancs `parcours-*`, `nous-faisons-*`, `je-regarde-*`, `fin-des-parcours`, `ortho-parcours-*`, `centre-d-aide-parcours`, un à la fois, mémoire à 80 % du premier au dernier :
  - 23 bancs verts, ou rouges de leurs seuls `echecsConnus` (9 essais : `je-regarde-commentaires` ×2, `je-regarde-lire-ta-classe` ×2, `je-regarde-recevoir` ×2, `nous-faisons-recevoir` voie des fichiers ×2, `parcours-8-commentaires` à 820 px). `nous-faisons-recevoir`, voie sans fichier : verte.
  - `je-regarde-donnees-2026-11-22:84` : rouge au premier essai dans la préparation du harnais (`harness/deux-temps-de-banc.js:156`, le cours créé n'est pas en base après 5 s, avant tout parcours), **vert au rejeu** (13 s).
  - `parcours-fleches-2026-11-10:425` (« sous le zoom au pincement, rien ne se replace ») : rouge, **rouge au rejeu**. Mesuré seul, `--repeat-each=10 --retries=0` :

| Arbre | Résultat | Écart |
|---|---|---|
| Sommet `d7c342494` | rouge 10 sur 10 | « Évaluer (6 sur 8, 590 × 410) » : bulle couvrant 56 154 px², moindre recouvrement possible 39 314 px² |
| `origin/main` `274444d7c` | rouge 10 sur 10 | le même, aux mêmes nombres |

    Fait : même taux et même écart des deux côtés ; le lot ne touche pas ce banc. Dans la suite, il passait au second essai au premier verdict et à la 1.290.0. Ce n'est pas une régression du lot. Il n'est ni à la base ni au BACKLOG ; je ne l'ai pas inscrit (la fiche est annoncée par le fil d'assemblage).

Arrêt signalé au fil d'assemblage après ce point ; sa consigne : lancer le verdict complet tel quel, sans toucher à la base.

## 4. Verdict complet : suspendu à 17 sur 40

Joués, sur `d7c342494` : 1a à 9a. **Aucun rouge hors base.** Rouges vus, tous de `echecsConnus` (7) : `aide-lot-2c-bis-1152` (1b), `base-lisible-avant-les-modules` (2b), `parcours-8-commentaires` 820 px (4a), `palette-evaluation-compacte` (5b), `lot-a-anonymisation-enregistre` R5 (8b), `nous-faisons-recevoir` voie des fichiers ×2 (9a). Verts au second essai : `copie-demo-bibliotheque-31-oct` (1b), `vue-simple` (2b), `palette-evaluation-compacte` bulle d'aide (5b, intermittent de la base), `rapprochement-criteres-1322` (8b), `carte-aide-materiel` I4 (9a).

Mémoire libre, passage par passage : 80 % avant 1a, 77 % après 2a, 75 % après 3a, 72 % après 4b, 69 % après 6a, 65 % après 7b, stable à 65 % sur 8a et 8b, puis **65 → 52 % pendant 9a** (compresseur de 3,6 à 5,7 Go, 2,7 millions de pages). Quatre minutes plus tard, sans rien lancer : toujours 52 %. La garde de l'outil (60 %) refuse la suite ; je ne l'ai pas forcée.

Faits de comparaison : le premier verdict, parti à 79 % à 15 h, a tenu entre 78 et 82 % sur ses 40 passages. Celui-ci est parti à 80 % après le premier verdict, le balayage des 27 bancs et 29 essais de mesure. Inférence : la mémoire compressée accumulée depuis le redémarrage de 8 h 19 ne se rend plus (même constat que les 4, 8 et 10 décembre) ; 9a porte `nous-faisons-recevoir`, déjà vu figer dans cet état.

## 5. Pour reprendre

1. Redémarrer le Mac (geste de Grégoire).
2. Attendre que la charge retombe, puis, dans `~/Library/Caches/labo-codex-verdict/assemblage-1.291.0/` : `./tour.sh` reprend à 9b ; 19b et 20b par `./direct.sh` ; puis `juger 20`.
3. Ne pas avancer `../labo-codex-1.291.0` avant le jeton : il doit rester sur `d7c342494`. Ce rapport est poussé depuis un arbre à part (`../labo-codex-1.291.0-rapport`), le sommet jugé ne bouge pas.

## 6. État laissé sur le Mac

- `../labo-codex-1.291.0` : `d7c342494`, propre, 17 demi-morceaux jugés dans `pw-morceaux`.
- `../labo-codex-1.291.0-rapport` : arbre à part pour ce rapport.
- `../labo-codex-1.291.0-temoin-main` : témoin sur `274444d7c`, laissé comme demandé.
- Rien sur `main`, aucune demande de fusion touchée, aucun processus arrêté, base et bancs intacts.

## 7. Reprise après redémarrage et jugement (24 déc., 21 h 43 à 23 h 30)

Mac redémarré par Grégoire à 21 h 43. À la reprise : aucun playwright ni vitest, `../labo-codex-1.291.0` propre sur `d7c342494`, 17 passages gardés, aucun demi-morceau coupé (9b n'avait pas commencé). Attente que la charge du démarrage retombe (201 → 4,8 en cinq minutes), mémoire libre 87 %.

Joués, un à la fois, sous `caffeinate -i` : 9b à 19a par `tour.sh`, 19b et 20b par `direct.sh`. Mémoire libre entre 82 et 85 % du premier au dernier passage, compresseur sous 0,8 Go : la garde n'a plus rien refusé.

**`juger 20` : jeton écrit, `d7c34249`, code 0.** 2 455 essais en 20 morceaux : **2 406 verts, 28 au second essai, 21 rouges, tous connus de la base, 80 sautés.** Aucun rouge neuf.

Rouges de la reprise, tous de `echecsConnus` : `groupe-nomme-son-cours-872b` (9b), `je-regarde-commentaires` ×2 (11a), `accueil-epure` pied de page et `perspective-coins` A2 (13a), `pied-de-page-et-assistance` ×4 et `je-regarde-lire-ta-classe` ×2 (15a), `je-regarde-recevoir` ×2 (16a), `profil-942-lecon-manquee` (20a).

`parcours-fleches-2026-11-10:425` : **vert au second essai dans la suite**, donc instable et non rouge, comme au premier verdict et à la 1.290.0. Toujours ni à la base ni au BACKLOG ; non inscrit par moi.

Verts au second essai hors base relevés à la reprise, à verser au suivi des instables : `palette-retroaction-compacte` « décocher Contexte » (9b), `entree-demo-2026-11-30` ×4 (13a : ordinateur, iPad portrait, iPad couché, aide éteinte), `parcours-5-monter-ton-cours` « sans production, le refus » (20b). Fait : les quatre essais d'`entree-demo` ont rougi au premier essai dans le même passage ; je n'en ai pas mesuré la cause.

État laissé : `../labo-codex-1.291.0` sur `d7c342494`, propre, 40 demi-morceaux et le jeton dans `pw-morceaux` ; les deux autres arbres inchangés. Rien sur `main`, aucune demande de fusion touchée, aucun processus arrêté, base et bancs intacts, garde jamais forcée.
