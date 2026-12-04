# Rapport — assemblage de la 1.265.0 (4 déc. 2026)

**ÉTAT : À COMPLÉTER AU VERDICT.**

- Branche : `assemblage/1.265.0-2026-12-04`, dans `../labo-codex-assemblage-1.265`.
- Base : `origin/main` = `34011778c` (1.264.0), comme attendu. Les deux sommets étaient aux SHA du mandat (`83c3a56b6`, `811eebbfa`).
- Version sur la branche : 1.265.0, build `1204-0448`.
- `lot/points-i-2026-12-02` n'est PAS réuni (`git merge-base --is-ancestor origin/lot/points-i-2026-12-02 HEAD` : non).

## 1. Ce qui est fait sur la branche

| Commit | Contenu |
|---|---|
| `8341e5606` | fusion de `origin/lot/fiche-composee-2026-12-02` (`83c3a56b6`), sans conflit |
| `80a051ca8` | fusion de `origin/lot/ortho-3-parcours-2026-12-02` (`811eebbfa`), sans conflit |
| `06c17e8a5` | retouche a : les deux textes de l'avertissement, et leurs essais |
| `4d427788f` | retouche b : quatre lignes d'aide, deux jetons, un essai aligné |
| `aceb4c05f` | retouche c : le fichier de cadrage retiré par `git rm` |
| `323ec0a8f` | release 1.265.0 et entrée 1.265 des Nouvelles |
| `51788b71b` | deux sentinelles Vitest alignées sur la retouche b |
| `34bc2b29e` | le banc de la fiche composée réancré pour WebKit |

### Conflits et résolutions

**Aucun conflit**, ni dans `index.html` ni dans les bancs : les deux fusions sont passées seules. `ortho-3` partait de `0646f87c1`, `fiche-composee` de `34011778c` ; leurs lignes de jetons ne se croisaient pas.

Le garde anti-cache du commit a refusé mes jetons au jour (`20261204a`) avant la release : il exige le jour du build. J'ai pris les lettres qu'il proposait (`pratiques-gestion` : `20261202c` ; `hover` : `20261202f` ; `popup` : `20261202i`). La release les a ensuite tous passés à `20261204a` (33 fichiers).

### Vérifications après la réunion

- **Zones protégées** : `git diff origin/main HEAD --stat -- js/config.js js/navigation.js noms_stables.json` ne rend rien. Témoin : la même commande sans chemin rend 58 fichiers après les fusions.
- **Aucun calcul de note touché.** `git diff origin/main HEAD -- js/pratiques/` : quatre fichiers, des textes seulement (« ensemble », les noms de familles) et la fonction `nomDeLaFamille`, qui lit un nom. ⚠ Le rapport du lot disait « `js/pratiques/` intact » : il ne l'est pas, mais rien n'y calcule autrement.
- **Banc d'équivalence des notes** : `tests/unit/banc-equivalence-calcul-hybride-2026-11-28.test.js` et son aide sont identiques à `main` (`git diff origin/main HEAD --stat` sur les deux : rien). 221 essais verts, dont celui qui compte les 213 cas. ⚠ **Écart avec le mandat** : c'est un banc Vitest, pas un banc de navigateur. Il n'a pas de passage WebKit ; il a tourné sous Vitest.
- **Quatre points de vérité** : `version.json`, `version.js`, `js/init-inline.js` (deux replis), `js/main.js` disent 1.265.0 et `1204-0448` ; `version.js?v=12040448` dans `index.html` ; `1202-1506` n'apparaît plus dans ces cinq fichiers.
- **Nouvelles** : entrée 1.265, couleur vert, titre et six lignes du mandat, mot pour mot ; seule la typographie du fichier est appliquée (apostrophes courbes, espaces insécables).
- **Vitest entier** sur `51788b71b`, depuis `tests/` : 1 014 fichiers, 13 622 essais, tous verts. Au premier passage (sur `323ec0a8f`) : 2 rouges, voir § 2.

## 2. Ce que j'ai aligné ou corrigé

**Aucune ligne de code de l'application n'a été corrigée** hors des trois retouches du mandat. Cinq essais ont été alignés.

| Essai | Cause | Geste |
|---|---|---|
| `sentinelle-pratique-restee-en-denotation-2026-12-04.test.js` | retouche a | les deux textes attendus mot pour mot (`toBe`) ; « attend toujours » remplacé par « attend ton jugement » dans l'assertion négative de l'hybride |
| `pratique-restee-en-denotation-2026-12-04.spec.js` | retouche a | deux fragments du nouveau texte |
| `sentinelle-familles-par-reglages-2026-11-28.test.js` (R12) | retouche b | la suite de la bulle du type de pratique |
| `sentinelle-sel-sans-pan-2026-11-21.test.js` (G5), `sentinelle-sigles-sel-std-2026-11-21.test.js` | retouche b ; rouges au premier Vitest complet | la bulle attendue sans « PAN » ; G5 garde un garde sur l'ancien texte de la source avant de le remplacer |
| `fiche-composee-2026-12-02.spec.js` | premier passage sous WebKit : 5 rouges sur 7 | voir ci-dessous |

### Le banc de la fiche composée sous WebKit

Les cinq rouges avaient une seule cause : `ouvrirJetons` touchait (`tap()`) l'en-tête de l'accordéon « Système de jetons », et l'accordéon restait fermé. Mesuré par une sonde (copie temporaire du banc, retirée) : sous le WebKit de Playwright, un toucher sur l'en-tête, quel que soit le point (chevron, titre, vide à droite, centre), rend `touchstart` et `touchend` et **aucun clic** ; `click()` l'ouvre. Les touchers du même banc sur des cases et des boutons passent.

Geste : les deux ouvertures de l'accordéon se font par `click()`, motif écrit dans le banc. Les réglages restent touchés. Après réancrage : 7 sur 7.

- ⚠ **Non jugé** : si le toucher de l'en-tête ouvre l'accordéon sur un vrai iPad. L'en-tête porte `cursor: pointer` (mesuré), et les accordéons de l'application sont inchangés par ces lots ; ce n'est pas une preuve. Les autres bancs du dépôt ouvrent les accordéons par `click()`.
- **Instable** : l'essai F (« le chemin des retouches du 3 déc. ») a rougi une fois sur sept à la ligne 423 (un défilement compté après le toucher d'« En points », attendu 0), vert au second essai, puis vert cinq fois de suite rejoué seul. Non modifié.

## 3. Les bancs rejoués sous WebKit avant le verdict

Un banc à la fois, `npx playwright test integration/<banc>`, sous `caffeinate -i`, reprise de la configuration (un second essai).

| Banc | Résultat |
|---|---|
| `ortho-parcours-ouvrir-ton-service` (les quatre tailles) | 5 verts |
| `pratique-restee-en-denotation-2026-12-04` | 1 vert |
| `fiche-composee-2026-12-02` | 7 verts après réancrage (§ 2) |
| `parcours-1-et-2` | 6 verts, 1 vert au second essai (ligne 135, le panneau), 1 passé d'office |
| `parcours-2-ma-classe` | 5 verts, 1 passé d'office |
| `parcours-4-recevoir-et-rendre` | 4 verts |
| `parcours-5-monter-ton-cours` | 3 verts, 1 vert au second essai (ligne 425, capture 25) |
| `parcours-5-nous-faisons` | 2 verts |
| `parcours-6-donnees-a-l-abri` | 14 verts |
| `parcours-7-lire-ta-classe` | 8 verts, 3 passés d'office |
| `parcours-8-commentaires` | 10 verts, 5 passés d'office, **1 rouge connu** (ligne 623, « 820 px : aucun avis ne couvre la bulle », dans la base du Mac) |
| `parcours-fleches` | 8 verts, 1 vert au second essai (ligne 425, le zoom au pincement), 4 passés d'office |
| `parcours-je-regarde` | 3 verts |
| `pied-de-page-et-assistance`, `registre-des-parcours`, `parcours-neuf-saisie-presences`, `parcours-rentree-478` | 4, 1, 1 et 4 verts |
| `je-regarde-cibles`, `-donnees`, `-evaluer` | 3, 2 et 3 verts |
| `je-regarde-cours` | 1 vert, 1 vert au second essai (ligne 158, 820 × 1180) |
| `je-regarde-commentaires`, `-lire-ta-classe`, `-recevoir` | 2 rouges chacun, **les six dans la base du Mac** |

### Ce que donnent sous WebKit les signalements des sessions du nuage (Chromium)

- **Les quatre bancs rouges sur `main` sous Chromium** (`parcours-1-et-2` ligne 133, `parcours-2-ma-classe` ligne 563, `pied-de-page-et-assistance` à 820 px, clair et sombre) : **verts sous WebKit**. Dans `parcours-1-et-2`, l'essai du panneau (ligne 135 sur l'arbre réuni) a passé au second essai.
- **Les cinq essais instables** : `parcours-4` ligne 345, verte ; `parcours-8` ligne 869, verte ; `parcours-fleches` ligne 315, verte, et ligne 425, verte au second essai ; `parcours-je-regarde` ligne 297, verte.

## 4. Ce qui reste de l'ancien vocabulaire

Recensé par `git grep -n -i -E "forfait|bundle|PAN[-–— ]+(par |bas|sp[ée]c|stand|d[ée]not|ma[iî]tr)|PAN par"` sur `index.html` et `js/`, réduit aux textes entre guillemets et au texte des balises, hors commentaires. **Rien corrigé au-delà des quatre lignes.** Je n'ai pas vérifié à l'écran lesquelles de ces chaînes s'affichent réellement.

**« forfait », « bundle »** : plus aucun dans un texte d'`index.html` ni dans une chaîne de `js/`, hors des Nouvelles. Il reste des noms de champs, de fonctions et de classes (`configuration.forfaits`, `tableBundles`, `ajouterForfaitMat`, `tn-forfait`) : voulu par le lot, personne ne les lit.

**« PAN-… », « PAN – … »** :

| Lieu | Texte | Nature |
|---|---|---|
| `js/pratiques/pratiques-predefines.js:24, 265, 361, 590` | « PAN-Standards (5 niveaux) », « PAN-Spécifications (notes fixes) », « PAN-Standards (IDME + SRPNF) », « PAN-Jugement global » | noms de pratiques offertes |
| `js/pack-demo-10.js:7448` | « PAN – Spécifications (démo) » | nom d'une pratique de la démo |
| `js/pratiques-bibliotheque.js:69` | « Pour débuter avec PAN – Spécifications » | description |
| `js/gabarits-utils.js:203` | « Gabarit PAN-Standards : Critères alignés sur les objectifs du cours » | description d'un gabarit |
| `js/guides-pedagogiques.js:320` | « PAN-Standards (code STD, aussi appelée Maîtrise) » | titre dans un guide |
| `js/pratiques/pratique-pan-standards.js:94` | « Pratique PAN-Standards (SBG) basée sur les N meilleurs artefacts… » | description de la famille |
| `js/pratiques/pratique-pan-standards.js:579 à 1146` | « [PAN-Standards] … » | messages de console, six lignes |
| `js/accompagnement-contenu-terme.js:508` | « PAN — Pratique Alternative de Notation » | le terme du glossaire lui-même, pas un nom de famille |
| `js/changelog-data.js` | onze lignes d'anciennes Nouvelles | historique ; la ligne 4 de la 1.265 cite « forfait » à dessein |

Les noms de pratiques offertes et de la démo sont des noms que les gens voient, et qui voyagent : les renommer touche le stock de ceux qui les ont déjà adoptées.

## 5. Ce que j'ai tranché seul

1. **Typographie des textes de Grégoire** (avertissement, Nouvelles) : apostrophes courbes et espaces insécables, comme le reste de chaque fichier. Les mots sont ceux du mandat.
2. **Le texte « Cumulative et par spécifications » de l'avertissement vaut pour tout type qui n'est pas l'hybride**, « Par standards » compris : c'était déjà le partage du code (`motsDeLaMethodeRestee`), je ne l'ai pas changé.
3. **Retouche b** : « STD = par standards (…), SPE = par spécifications (contrat) », en minuscules après le sigle, comme « CUM = cumulative » et « HYB = hybride » dans la même phrase ; « Un ensemble dit ce qu'il faut réussir pour obtenir une note. La note finale est celle du plus haut ensemble atteint. » ; dans la fenêtre d'aide, « Par standards (STD) » et « Par spécifications (SPE) ». Quatre lignes changées dans les deux fichiers d'aide, pas une de plus.
4. **Les renvois au fichier de cadrage retiré** (huit fichiers le nomment, dont `RELAIS.md` et `plans de travail/00-CADRAGES-OUVERTS.md`) : laissés. Ils ne citent que son nom.
5. **Les deux commits d'essais après le commit de release** (`51788b71b`, `34bc2b29e`) : le verdict se prend sur le sommet de la branche, pas sur `323ec0a8f`. Le build `1204-0448` n'a pas été repris.
6. **Les bancs rejoués au § 3** : j'ai joué tous les bancs `parcours-*` et `je-regarde-*`, le panneau et le registre, plutôt que neuf bancs choisis.
7. **Trois issues** : le toucher de l'en-tête d'accordéon sous WebKit et l'instabilité de l'essai F sont *inscrits ici et laissés* (issue 2) ; aucune fiche au BACKLOG, faute de symptôme vécu.

## 6. Le verdict WebKit complet

À COMPLÉTER.
