# Rapport — assemblage de la 1.263.0 (2 déc. 2026)

**ARRÊTÉ : rien n'est en ligne, rien n'est poussé.** Le verdict WebKit complet du Mac sur le commit de release `7763a1b2a` rend **15 essais nouvellement rouges**, hors des échecs connus. `main` reste à `a74ed9865` (1.262.0).

- Branche : `assemblage/1.263.0-2026-12-02`, locale seulement, dans `../labo-codex-assemblage-1.263`.
- Base : `origin/main` = `a74ed9865`, comme attendu. Les trois sommets étaient aux SHA du mandat.
- Version sur la branche : 1.263.0, build `1202-1155` (non publiée).

## 1. Ce qui est fait sur la branche

| Commit | Contenu |
|---|---|
| `5c7222e9f` | fusion de `origin/lot/fiche-complete-2026-12-02` (`67de9206`), sans conflit |
| `495c6821e` | fusion de `origin/claude/vigilant-wright-cjtgnz` (`503d7d98`) |
| `df099324d` | fusion de `origin/claude/exports-import-cartouche-gifayr` (`c7c0dd2b`) |
| `267bbfc16` | les six fichiers de `docs/orthopedagogie/` retirés par `git rm` |
| `7763a1b2a` | release 1.263.0 et entrée 1.263 des Nouvelles |

### Conflits et résolutions

- **`index.html`, deuxième fusion** : cinq lignes de jetons. Chaque fichier n'était modifié que d'un côté ; j'ai pris la ligne du côté qui le modifiait. Le garde anti-cache a ensuite refusé `styles.css?v=20261129c` (déjà posé par `2ea719fe` sur un autre contenu) : remplacé.
- **`index.html`, troisième fusion** : `styles.css` et `js/synthese-retroaction-rendu.js` modifiés des deux côtés, jetons neufs ; `js/travaux-archivage.js` pris des exports, `js/synthese-retroaction-data.js` gardé. Le garde a refusé `js/codex.js?v=20261129b` (déjà posé par `e619167f`, branche `claude/ortho-1-…`) : remplacé.
- **Les deux bancs du premier du mois** (`sentinelle-e3-renvoyer-trimestre`, `sentinelle-lot-A2-verifier-archive`) : gardé la réparation de `620a8107d`, fichiers identiques à ce commit. Elle fixe la date au 1er mars 2027 dans les essais concernés : le cas qui rougissait se joue à chaque lancement. La branche des exports ne changeait que ces trois lignes dans ces deux fichiers.
- Aucun autre conflit.

La release (`node scripts/release.mjs minor`) a ensuite donné un jeton `20261202a` aux 36 fichiers touchés depuis la 1.262.0.

### Vérifications après la réunion

- **Zones protégées** : `git diff origin/main -- js/config.js js/navigation.js noms_stables.json` montre uniquement quatre lignes retirées de `js/navigation.js` (le commentaire « Chantier 4 » et les trois lignes de l'appel de `afficherGuidageDemo`). Rien ailleurs.
- **Empreinte de `js/navigation.js`** dans `tests/unit/vue-simple.test.js` : elle correspondait déjà au fichier réuni (`2a38d8c9…`). Rien à refaire.
- **Quatre points de vérité** : `version.json`, `version.js`, `js/init-inline.js`, `js/main.js` disent 1.263.0 et `1202-1155` ; plus aucune trace de `1129-2050` dans ces fichiers ni dans `index.html`.
- **Nouvelles** : entrée 1.263, couleur vert, titre et huit lignes du mandat, mot pour mot ; seule la typographie du fichier est appliquée (apostrophes courbes, espaces insécables).
- **Vitest entier** sur `7763a1b2a` : 1 008 fichiers, 13 462 essais, tous verts.
- **Audit statique du code ajouté** : aucun `console.log`, `eval`, handler inline ; un `innerHTML` neuf, échappé.

## 2. Le verdict WebKit complet — ROUGE

`node scripts/verifier-playwright.mjs` sous `caffeinate -i`, de 12 h 01 min 18 s à 14 h 40 min 25 s, sur `7763a1b2a`. Secteur, éveil tenu, aucune veille, échange au plus haut 883 Mo, pression 1. **Code 1.** 30 specs vertes au second essai, dont la bulle de la palette d'évaluation compacte (connue). 15 specs nouvellement rouges, rouges deux fois sur deux. Le script ne rend pas le compte total des essais.

Journal : `~/Library/Caches/labo-codex-verdict/verdict-1.263.0-7763a1b2.log`.

### Les quinze rouges, en quatre causes

**A. `retouches-1262-2026-12-01.spec.js` — sept essais (l. 72 ×2, 95 ×2, 112, 128, 139).** Absent de `main`.
Tous échouent dans l'aide commune, à la ligne 33. Attendu : `[data-action="fermerAideContextuelle"]:visible` visible sous 15 s après « Explorer ». Lu : aucun élément. Le commentaire de la ligne 30 dit attendre « l'encart d'entrée » de la démo.

**B. `par-standards-niveau-retenu.spec.js` — un essai (l. 129).** Absent de `main`.
Ligne 140 : clic sur `.primo-popup-fermer:visible`. Lu : l'élément n'est jamais paru, délai de 120 s dépassé.

**C. `fiche-complete-2026-12-02.spec.js` — quatre essais (l. 79, 146, 168, 224).** Absent de `main`.
Lignes 143, 165, 221, 258 : `expect(erreurs).toEqual([])`. Lu : deux erreurs de console, « Origin null is not allowed by Access-Control-Allow-Origin. Status code: 0 » et « Failed to load resource: … ».

**D. Deux specs qui existent sur `main`, où elles sont VERTES** (rejouées seules sur `a74ed9865` le 2 déc. à 14 h 41 et 14 h 43).
- `pages-sans-emboitement-2026-11-07.spec.js`, l. 155, clair et sombre. Ligne 226 : `expect(echecs).toEqual([])`. Lu : des cartes dans une carte sur `conception/conception-pratiques-notation` — `section#mat-carte-bloc-selection.deux-blocs-carte`, `section#mat-carte-bloc-obligatoires`, `section.deux-blocs-rangement` et `section.deux-blocs-carte` (« Ta note, en clair »), toutes dans `div#mat-carte-structure.carte` ; en sombre s'ajoutent les deux `p.deux-blocs-etat`.
- `je-regarde-evaluer-2026-11-18.spec.js`, l. 333 (essai B, 1180 × 820). Ligne 322, étape 10 : la flèche vers le point de l'élève de la démo. Attendu : « posée ». Lu : « pointes à 0 px de la cible ». Rejoué seul sur l'assemblage : rouge encore.

### Lecture des causes

- **Fait** : A et B attendent la fenêtre d'entrée dans la démo ; la branche `vigilant-wright` remplace cette entrée par la bulle « Tu es dans la démo ». Les specs viennent de la branche de la fiche, écrite sans ce changement.
- **Inférence** (non vérifiée par un rejeu sur chaque branche) : A et B sont nés de la réunion, et ce sont les essais qui retardent, pas l'application.
- **Non établi** : C (quelle ressource déclenche l'erreur de console, et si le spec est vert sur sa propre branche) ; D (lequel des lots change l'écran « Pratique de notation » et la flèche de l'étape 10). `js/parcours-evaluer.js` et `js/parcours-moteur.js` sont touchés par `8a342d2ae` et `e2439ad55`, `js/pratiques/fiche-deux-blocs.js` par `0ea1a707c` : des pistes, pas des causes.

Je n'ai rien corrigé : ni essai, ni code, ni baseline.

## 3. Les six fichiers retirés, et qui les cite encore

Retirés (`267bbfc16`) : les deux courriels de l'orthopédagogue (20 août et 11 sept. 2026) et les quatre images. Historique non réécrit. Rien d'autre retiré.

Deux fichiers du dépôt les citent encore, non touchés :

- `plans de travail/_ancienne-CONSIGNE-DU-JOUR-2026-09-12-rencontres-lots-1-2.md`, l. 115 : pointe vers `docs/orthopedagogie/courriel-2026-09-11_fig2`.
- `plans de travail/CADRAGE-2026-09-11-rencontres-l-orthopedagogue-entre-par-suivi.md` : reprend des fragments du texte (l. 56, « des sous-groupes de besoins homogènes » ; aussi « Repérage des erreurs » et « onglets Cours et Groupe »).

Limite : la recherche porte sur une quarantaine de passages mot pour mot. Une paraphrase, dans les autres notes de `docs/orthopedagogie/` par exemple, ne serait pas trouvée ainsi.

## 4. Inscrit, sans y toucher

- Les quinze rouges ci-dessus (section 2).
- La fiche #1340 (chaîne longue dans le PDF de synthèse) est corrigée par la branche des exports mais n'est pas dans les huit lignes validées des Nouvelles.
- Les specs touchées par la réunion portent des `page.click` et des `waitForTimeout` antérieurs (planificateur, parcours 1 et 2) : non nés de la réunion.

## 5. Non vérifié

- Les rouges C et D sur chacune des trois branches prises seules.
- Le verdict de GitHub : rien n'a été poussé, aucun run ne porte ce commit.
- La ligne « complexité » du relais : sans objet tant que la release ne part pas.
- `RELAIS.md` n'est pas mis à jour : le mandat interdit tout push sur rouge. La branche et ce rapport ne vivent que sur ce Mac.

## 6. Pour reprendre

Toute correction périme le jeton : un nouveau verdict complet coûtera environ 2 h 40. Le build se reprendra par `release.mjs --build-only`, la 1.263.0 garde son numéro tant que rien n'est sur `main`. Avant de relancer, mieux vaut lever les quatre causes et rejouer seuls les cinq specs concernés.

---

## Suite du 2 déc., 14 h 47 à 15 h 20 : réparé, réuni, 1.264.0 commitée — ARRÊTÉ de nouveau avant le verdict complet

**Rien n'est poussé, ni la branche ni `main`.** Sommet local : voir `git log`. Arrêt à l'étape 4 du mandat de suite : un rouge au passage ciblé sous WebKit.

### Les quatre familles

| Famille | Cause mesurée | Essai ou code | Commit |
|---|---|---|---|
| a · `retouches-1262` (7), `par-standards-niveau-retenu:140` | La fenêtre d'entrée est remplacée par la bulle « Tu es dans la démo » (supposition vérifiée). Utilitaire neuf `harness/entree-demo-de-banc.js` (`explorerSeul`) : vigilant-wright n'en avait pas, le geste y était écrit en ligne ; `menu-demo` l'emploie aussi. | essai | `3c7384307` |
| b · `fiche-complete` (4) | Une seule requête échoue (sondée par `requestfailed`) : `icons/icons8-process.svg`, masque de `.icone-inline--guide` (`styles.css`), à l'ouverture de l'assistant ; WebKit la refuse sous `file://`. Déjà attendue sous Chromium (`net::ERR_FAILED`). Aucun utilitaire commun n'existe : le motif est ajouté à la liste du banc, comme dans deux autres bancs. | banc | `2dbec9dd6` |
| c · `pages-sans-emboitement:226` | PAS les cartes de fiche-complete : les cadres des deux blocs de « Construction de la note » (1.262.0, déjà en ligne). La sentinelle est verte sur `main` parce que « Hybride (démo) » n'y ouvre pas ses deux blocs ; la retouche R1 les révèle. Cadres retirés, un filet à la place (précédent du 19 nov.) ; aucun mot changé, aucune exception. **Change l'apparence d'une maquette acceptée le 28 nov.** : captures dans `Claude outputs/captures-2026-12-02-deux-blocs-sans-cadre/` (hors dépôt), à relire. | code | `bb7847392` |
| d · `je-regarde-evaluer:322` | Rejoué seul : l. 322 rouge 4 sur 4 sur la branche, jamais sur `main`. PAS la fiche : la flèche est juste (pointe à 5 px du point). Le sélecteur de l'essai prenait les points des trois bandes A, C, P ; vert seulement quand la flèche arrive par-dessous (page défilée de 699 px sur `main`, de 0 px ici). Resserré sur la bande Performance. | essai | `bda83ba54` |

À côté de d, non corrigé, non inscrit : en `--repeat-each`, la mise en place du même essai (`harness/deux-temps-de-banc.js:156`, le cours créé non lu en 5 s) échoue à partir de la 2ᵉ répétition, sur `main` comme ici (3 sur 5 et 2 sur 5). Jamais à la première passe : un artefact de la répétition, pas du verdict.

### La fusion de l'orthopédagogie (`ddc5ff2b8`)

Sommet `1a68a07`, comme attendu. Trois conflits : `index.html` (cinq blocs de jetons ; `note-cibles`, `codex`, `accueil`, touchés des deux côtés, passent à un jeton neuf), `tests/unit/vue-simple.test.js` (les deux empreintes réunies), `BACKLOG.md` (les deux blocs gardés, dernier ID #1343). `js/accueil.js` s'est fusionné seul. Zones protégées relues contre `main` : `js/config.js` une ligne (« Rencontres » → « Orthopédagogie ») ; `js/navigation.js` moins les quatre lignes de `afficherGuidageDemo` ; `noms_stables.json` intact.

### La 1.264.0 (`3132a521a`) et le passage ciblé

`node scripts/release.mjs minor`, build `1202-1506` ; l'entrée des Nouvelles mot pour mot. Vitest entier : 1 011 fichiers, 13 552 essais, verts.

WebKit ciblé : les quinze réparés verts (32 passés, 4 sautés). `menu-demo` rouge 4 sur 4 après la fusion (le menu porte « Vue d'orthopédagogie », toujours offerte depuis `6055e53a7`) : essai en retard, aligné (`a5bc1cc37`), vert. **`ortho-lot-2-episodes-interventions` : 5 rouges sur ses 7 essais** (l. 158 aux quatre écrans, l. 298), tous sur la même mesure, `tientDansLaLargeur` : des menus `<select>` de la vue font 23 px de haut pour 44 attendus (« Choisis un processus », « Choisis… » du niveau, « Aucune intervention »). Cause lue, non corrigée : `css/orthopedagogie.css` leur donne `min-height: 44px`, que le menu natif de WebKit ignore ; ailleurs l'application retire l'apparence native. `ortho-lot-1` et `ortho-menu-vue` : verts.

### Les courriels

Ligne 115 de l'ancienne consigne du 12 sept. : le chemin mort est retiré de la parenthèse, la phrase reste (retirer la ligne entière coupait la phrase en deux). Le CADRAGE n'est pas touché ; ses lignes sont dans la réponse à Grégoire.

#1340 : dans le PDF de synthèse, un commentaire qui porte une longue chaîne sans espace débordait à droite ; corrigé par la branche des exports, absent des Nouvelles.

---

## Verdict WebKit complet du 2 déc., 15 h 21 à 17 h 37, sur `aafd19e2e` : ROUGE, 3 essais neufs — ARRÊTÉ, `main` intact

Avant le verdict : les menus de la vue d'orthopédagogie rattachés au style de menu de l'application (`540efa87f`), passage ciblé vert (22 passés, 4 sautés), Vitest 13 552 verts, #1344 inscrit, captures commitées, branche poussée sur origin.

`node scripts/verifier-playwright.mjs` sous `caffeinate -i`, secteur. **Code 1.** 29 specs vertes au second essai ; la bulle de la palette d'évaluation compacte (connue) verte au second essai ; **3 specs nouvellement rouges** :

1. `parcours-1-et-2-2026-11-08.spec.js:120`, « menu : une seule entrée « Assistance »… » (l. 124) : la liste attendue du menu ne porte pas « Vue d'orthopédagogie ». Rejoué seul : rouge.
2. `vue-simple.spec.js:1620`, « le menu ne porte que « Vue étendue » » (l. 1623) : une ligne visible attendue dans le menu, deux lues. Rejoué seul : rouge.
3. `nous-faisons-evaluer-2026-11-20.spec.js`, 1180 × 820, « Partir d'un modèle »… : rouge deux fois sur deux au verdict, **vert rejoué seul** une fois. Cause non établie.

Les deux premiers sont de la même famille que `menu-demo` : la ligne « Vue d'orthopédagogie », toujours offerte depuis `6055e53a7`, que ces essais ne connaissent pas. Mon recensement du 2 déc. (un `grep` sur les listes `'Vue simple']` et `'Vue étendue']`) ne les avait pas trouvés : ils comptent ou énumèrent le menu autrement. Rien n'est corrigé : la règle du mandat est l'arrêt.

---

## Soir du 2 déc., 18 h 19 à 19 h 40 : le menu recensé, l'intermittent rangé, second verdict

Décision de Grégoire de 18 h 18 : la session finit seule.

**Le menu ☰.** `parcours-1-et-2-2026-11-08.spec.js:120` et `vue-simple.spec.js:1620` alignés sur la ligne « Vue d'orthopédagogie » (dans `vue-simple`, deux listes et le compte des filets). Recensement refait par identifiants (`entete-menu*`, `menu-vue-*`, `menu-demo-*`, `menu-ortho*`, `btn-assistance-menu`), par aides (`ouvrirMenu`, `lignesDuMenu`, les harnais `classe-de-banc` et `deux-temps-de-banc`, qui ouvrent le menu) et par libellés (« Vue étendue », « Vue simple », « Assistance », « Signaler ») : **72 bancs Playwright, 466 essais** ; 18 fichiers Vitest (joués par la suite entière). Les 72 rejoués sous WebKit, sans reprise, en six paquets : 410 verts, 26 sautés, 30 rouges. Des 30 : 13 sont à la base connue ; 1 est mon alignement inachevé de `vue-simple:1620` (deux filets visibles, corrigé) ; les 16 autres (14 lignes), rejoués seuls avec la reprise du verdict : 8 verts, 9 verts au second essai (dont les quatre d'`entree-demo-2026-11-30`), 0 rouge.

**`nous-faisons-evaluer`, 1180 × 820, « Partir d'un modèle ».** Rejoué seul cinq fois : 2 rouges sur 5 sur l'assemblage, 2 sur 5 sur `main`, aux répétitions 1 et 2 des deux côtés. Dans son fichier : 1 rouge sur 3 sur l'assemblage, 0 sur 3 sur `main`. Même échec partout : bulle 9, contour « décalé de 0, 121 » du champ des points d'un critère. Lu comme intermittent présent sur `main` : inscrit #1345, entré aux échecs connus (`_note20261202`). ⚠ L'écart du fichier entier (1 sur 3 contre 0 sur 3) est noté, sur trois passages seulement.
