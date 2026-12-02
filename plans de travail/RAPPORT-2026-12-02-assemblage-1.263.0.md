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
