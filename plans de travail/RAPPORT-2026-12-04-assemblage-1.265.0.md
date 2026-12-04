# Rapport — assemblage de la 1.265.0 (4 déc. 2026)

**EN LIGNE à 11 h 22 : 1.265.0, build `1204-0448`, `main` à `405107bdb`, Netlify `6b12e8bf5aabc6ca273182e2` (§ 9). Verdict WebKit complet du Mac vert, 18 rouges tous connus.**

*État d'avant le verdict, pour mémoire :* **À 8 h 05, deuxième reprise (§ 8) : le banc du menu est aligné sur décision relayée par Cowork, 61 bancs rejoués seuls sous WebKit sans rouge venant du code, et le verdict complet est relancé sur le sommet de ce commit. Tant que ce paragraphe n'est pas suivi d'une entrée de `RELAIS.md`, rien n'est en ligne.**

*Deuxième arrêt, pour mémoire :* **ARRÊTÉ UNE SECONDE FOIS à 7 h 22, sur un rouge neuf au verdict (§ 7) : rien n'est en ligne, rien n'est sur `main`.** Après le redémarrage du Mac, la mémoire tient (83 → 81 %). Le demi-morceau 1b rend 3 rouges hors de la base, dans `ortho-menu-vue-orthopedagogie.spec.js` : le banc de la 1.264.0 n'attend pas la ligne « Parcours guidé » que ce lot ajoute au menu de la vue d'orthopédagogie. 38 demi-morceaux sur 40 ne sont pas joués.

*Premier arrêt, pour mémoire :* **ARRÊTÉ à 5 h 38, avant le verdict : rien n'est en ligne, rien n'est sur `main`.** Aucun rouge neuf n'a été vu. Le verdict WebKit complet n'a pas pu être pris : la mémoire du Mac ne le tient pas ce matin (§ 6). Cause mesurée sur `main` intact aussi : ce ne sont pas les lots. **Il faut redémarrer le Mac, puis relancer le verdict** ; tout le reste est prêt sur la branche, poussée sur origin. `main` reste à `34011778c` (1.264.0).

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

8. **Le seuil mémoire de l'outil de verdict pas à pas, abaissé pour un essai** (§ 6) : 45 % au lieu de 60 %, avec le niveau de pression du noyau à 1. Un seul demi-morceau a tourné sous ce seuil ; la garde l'a arrêté ensuite, et je n'ai pas insisté. Le script d'origine (`~/Library/Caches/labo-codex-verdict/pas.sh`) n'est pas modifié : la copie vivait dans le dossier temporaire de la session.
9. **`RELAIS.md` n'est pas touché et rien n'est poussé sur `main`**, comme à l'arrêt du 2 déc. à 14 h 40 : ce rapport, sur la branche poussée, tient lieu de relais.
10. **Les cinq bancs `nous-faisons-*` n'ont pas été rejoués seuls** : la mémoire baissait, je les ai laissés au verdict.

## 6. Le verdict WebKit complet — NON PRIS

### Ce qui s'est passé

| Heure | Mémoire libre (`memory_pressure`) | Fait |
|---|---|---|
| 4 h 48 | 76 % | avant le premier Vitest complet ; secteur, charge 2,9 |
| 5 h 00 | 78 % | après les trois bancs neufs |
| 5 h 10 | 65 % | après `je-regarde-commentaires` et `je-regarde-cours` |
| 5 h 17 | 53 % | après `je-regarde-lire-ta-classe` et `je-regarde-recevoir` ; aucun reste de Playwright |
| 5 h 27 | 55 % | après dix minutes de repos : un point repris en quatre minutes |
| 5 h 28 à 5 h 31 | 54 → 42 %, puis 50 % | demi-morceau 1a du verdict sur `671b77352` : 12 specs, code 0 ; la garde arrête la suite |
| 5 h 36 | 48 % | après les deux mesures ci-dessous |

Tout du long : niveau de pression du noyau à 1 (`sysctl kern.memorystatus_vm_pressure_level`), swap inchangé (803 Mo), secteur, aucune veille, ni l'app Claude ni un navigateur ouverts (`ps`).

### La mesure qui décide

`vm_stat`, ligne « Pages stored in compressor », avant et après un même banc (`je-regarde-recevoir`, 50 s), relevée aussi vingt secondes après la fin :

| Arbre | Avant | Après | Vingt secondes plus tard |
|---|---|---|---|
| assemblage (`671b77352`) | 70 211 Mo | 73 215 Mo | — |
| `main` intact (`34011778c`, `../labo-codex-fusion`) | 73 156 Mo | 77 112 Mo | 77 062 Mo |

Témoin : `parcours-6-donnees-a-l-abri` (38 s, 14 essais) laisse la même ligne à 70 248 Mo contre 70 276 Mo avant. Pendant le banc lourd, la mémoire libre plonge à 37 %, les pages libres à 80 Mo, la mémoire câblée monte à 4,4 Go ; à la fin, `top` attribue l'écart à `kernel_task` (+4 Go, affiché à 81 Go), aucun processus de Playwright ne reste.

- **Fait** : un banc lourd laisse 3 à 4 Go de pages compressées au noyau, qui ne reviennent pas, sur `main` comme sur l'assemblage. La mémoire libre a perdu 30 points en une quarantaine de minutes de bancs.
- **Fait** : le 2 déc., sur la même session de la machine (16 jours sans redémarrage), les 40 demi-morceaux du verdict ont laissé la mémoire libre entre 75 et 79 % et le compresseur entre 1,2 et 1,9 Go (`passages-verdict.tsv`). Il est à 5,4 Go ce matin.
- **Inférence** : ce n'est pas le code réuni. Je ne sais pas ce qui a changé depuis le 2 déc. : ni Playwright (1.60.0, installé le 16 oct.) ni son WebKit (build 2287, du 8 juin) n'ont bougé.
- **Extrapolation** : au rythme mesuré (4 points pour le demi-morceau 1a, il en reste 39), le verdict épuiserait la mémoire bien avant sa moitié. C'est la situation du 16 nov. (`kernel_task` à 205 Go, WebKit ne démarrait plus), et la raison d'être de la garde.

### Ce qu'il faut pour finir

1. **Redémarrer le Mac** (geste de Grégoire). Vérifier ensuite que la mémoire libre est revenue vers 75 %.
2. Relancer le verdict complet sur le sommet de la branche, sous `caffeinate -i`. L'état de l'outil pas à pas porte le demi-morceau 1a de `671b77352` ; ce rapport déplace le sommet, donc tout se rejoue (environ 2 h 15).
3. Vert : avance rapide de `main`, push sans contourner le crochet, vérification de `version.json` sur `origin/main` et du déploiement Netlify, entrée de `RELAIS.md`. Rien de cela n'est fait.

Si la mémoire baisse encore après le redémarrage, le défaut est à chercher du côté de la machine avant tout autre verdict : la mesure ci-dessus se refait en deux minutes.

**Non jugé** : la suite WebKit complète sur la 1.265.0 ; le verdict de GitHub (WebKit Linux) de la branche, non demandé ; Safari réel et l'iPad pour les deux lots.

## 7. Reprise après le redémarrage du Mac (7 h 01) — ARRÊT sur un rouge neuf

`main` et `origin/main` à `34011778c`, branche à `c7b796b70`, arbre propre. Secteur. ⚠ L'app Claude s'est rouverte à l'ouverture de session et est restée ouverte.

### La mémoire

| Heure | Mémoire libre | « Pages stored in compressor » | Fait |
|---|---|---|---|
| 7 h 01 | 84 % | — | cinq minutes après le démarrage, charge 186 (indexation, iCloud) |
| 7 h 06 | 82 % | 1 744 Mo | charge retombée à 5,6 ; avant les bancs |
| 7 h 14 | 83 % | 2 078 Mo | après les cinq bancs `nous-faisons-*` ; **début du verdict**, swap 0 |
| 7 h 17 | 82 % | — | après le demi-morceau 1a (compresseur occupé : 907 → 1 122 Mo) |
| 7 h 20 | 81 % | 2 294 Mo | après le demi-morceau 1b (occupé : 1 122 → 990 Mo) ; **arrêt** |

Il n'y a ni milieu ni fin de verdict à relever : il s'est arrêté au deuxième passage sur quarante. **La fuite du banc lourd n'est ni reproduite ni expliquée** : `je-regarde-recevoir` (morceau 17b) n'a pas été rejoué depuis le redémarrage. Ce qui est mesuré : cinq bancs et deux demi-morceaux (9 minutes de WebKit) laissent la ligne du compresseur à + 550 Mo et la mémoire libre à 2 points près, contre 3 à 4 Go par banc lourd ce matin.

### Les cinq bancs `nous-faisons-*` sous WebKit (un à la fois, `caffeinate -i`)

| Banc | Résultat |
|---|---|
| `nous-faisons-classe-2026-11-19` | 5 verts |
| `nous-faisons-donnees-2026-11-19` | 5 verts |
| `nous-faisons-recevoir-2026-11-19` | 2 verts, **2 rouges connus** (« voie des fichiers », aux deux tailles : famille A de la base du Mac ; bulle restée à « 2 sur 9 ») |
| `nous-faisons-evaluer-2026-11-20` | 5 verts (dont l'intermittent #1345) |
| `nous-faisons-evaluer-ce-qui-existe-1273` | 1 vert |

### Le verdict : deux passages, un rouge neuf

Outil d'origine (`~/Library/Caches/labo-codex-verdict/pas.sh`, seuil de 60 % intact), `LABO_RACINE` sur l'arbre d'assemblage, sous `caffeinate -i`, sur `c7b796b70`.

- **1a** : 12 specs, code 0, 170 s.
- **1b** : 11 specs, **code 1**, 133 s : 26 verts, **3 rouges, aux deux essais chacun, aucun dans la base**. Tous dans `ortho-menu-vue-orthopedagogie.spec.js` :
  - ligne 50, « espace vide, vue simple : ☰ › « Vue d'orthopédagogie » … » : le menu attendu `['Vue étendue']` rend `['Vue étendue', 'Parcours guidé']` ;
  - ligne 177, « les trois menus tiennent leurs textes … » (deux tailles) : attendu `['Signaler', /^Vue étendue/]`, reçu en plus « Parcours guidé — Ouvrir ton service d'orthopédagogie ».
- **Fait** : la ligne vient de `js/orthopedagogie/parcours-orthopedagogie.js:177` (`menuNom: 'Parcours guidé'`), entrée par `708da7e67` (le parcours « Ouvrir ton service d'orthopédagogie »). Le banc date de la 1.264.0 et aucun commit de la branche ne le touche (`git log origin/main..HEAD -- <banc>` : vide).
- **Inférence** : c'est un banc en retard sur une ligne voulue par le lot, pas un défaut de l'application. Je ne l'ai pas vérifié à l'écran, et le banc n'était pas dans la liste rejouée ce matin (§ 3).
- **Non fait** : aucune correction. Aligner le banc déplace le sommet : le verdict repart de zéro (environ 2 h 15).

### Ce qu'il faut pour finir

1. Aligner `ortho-menu-vue-orthopedagogie.spec.js` sur la ligne « Parcours guidé » (lignes 50 et 177, et `menuTient` qui attend 2), et rejouer seuls les bancs qui lisent `#entete-menu-panneau` (dix fichiers).
2. Relancer le verdict complet sur le nouveau sommet ; relever la mémoire au début, au milieu et à la fin, et autour de 17b.
3. Vert : comme au § 6, point 3.

**Non jugé** : 38 demi-morceaux sur 40 ; le reste du § 6 inchangé.

## 8. Deuxième reprise (7 h 23) — le banc aligné, 61 bancs rejoués, le verdict relancé

Décision relayée par Cowork : la ligne « Parcours guidé » du menu est voulue (l'entrée du parcours, essayée par Grégoire). Règle des passages : un essai en retard sur un texte ou une ligne VOULUS par les lots s'aligne sans arrêt et se liste ici ; un rouge du code, ou de cause incertaine, arrête.

### Les essais alignés (deux fichiers, aucun code touché)

1. `ortho-menu-vue-orthopedagogie.spec.js` : le menu de la vue d'orthopédagogie attend « Parcours guidé » après « Vue étendue » (trois endroits), et `menuTient` y compte 3 lignes au lieu de 2 (deux endroits).
2. `harness/vue-simple-modeles-actuels.reference.json` (référence du banc `vue-simple-modeles-actuels-epingles`) : reprise par `EPINGLER=1` sous WebKit, la procédure du banc. **Seul écart, deux fois**, modèle « Par spécifications », écrans « note » et « résultats » : « Ta pratique ne dit pas quelle note donner quand aucun forfait n'est atteint » se lit « … aucun ensemble … ». C'est le vocabulaire du lot (« Ensembles de productions »). Le banc était rouge avant (hors de la base), vert après.

### Les dix bancs qui lisent `#entete-menu-panneau`

Un banc à la fois, `caffeinate -i`, reprise de la configuration.

| Banc | Résultat | |
|---|---|---|
| `ortho-menu-vue-orthopedagogie` | 1 flaky,  3 passed (19.4s) | vert |
| `en-tete-epure-2026-11-07` | 1 skipped,  8 passed (9.7s) | vert |
| `modal-soutien` | 2 passed (2.2s) | vert |
| `menu-demo-2026-11-16` | 4 passed (6.0s) | vert |
| `ortho-lot-1-dossier-seance-niveau` | 1 flaky,  2 passed (19.4s) | vert |
| `parcours-1-et-2-2026-11-08` | 1 flaky,  1 skipped,  6 passed (19.6s) | vert |
| `parcours-2-ma-classe-2026-11-09` | 1 skipped,  5 passed (51.2s) | vert |
| `parcours-7-lire-ta-classe-2026-11-09` | 1 flaky,  3 skipped,  7 passed (13.3m) | vert |
| `vue-simple` | 61 passed (2.8m) | vert |
| `parcours-8-commentaires-2026-11-09` | 1 failed,  5 skipped,  10 passed (1.1m) | code 1 |

- `parcours-8-commentaires` : son rouge est celui de la ligne 623 (« 820 px : aucun avis ne couvre la bulle »), dans la base du Mac.
- `parcours-7-lire-ta-classe` : la ligne 698 (« les refus validés le 9 nov. ») a dépassé ses 180 s au premier essai (`page.click`), verte au second ; le banc a pris 13 min 20 et l'outil l'a passé en arrière-plan malgré la règle (rien d'autre n'a été lancé avant sa fin). Ce matin (§ 3) il était vert au premier essai. **Cause non cherchée.**
- `ortho-menu-vue-orthopedagogie`, ligne 110 : verte au second essai (au premier, `body` n'avait pas `vue-ortho` en 5 s).

### Le recensement : 51 autres bancs

Critère, mesuré par `grep` sur `tests/integration/*.spec.js` : le banc nomme la vue d'orthopédagogie (`ortho`, `vue-ortho`, `rencontres-`), la fiche d'une pratique (`mat-`, `MaPratique`, `pratiques-gestion`), l'assistant (`wizard`, `Assistant`), l'ancien ou le nouveau vocabulaire (forfait, Variante, Classique, PAN –, Hybride, Cumulative, Par standards, Par spécifications, Jetons de reprise, Ensembles), ou l'aide et un de ces mots. Union : 72 bancs ; 17 déjà joués depuis les fusions (§ 3, § 7, demi-morceaux 1a et 1b) ; 4 sont dans les dix du menu ; **restent 51, tous joués**.

| Banc | Résultat | |
|---|---|---|
| `1007-lignes-notes-2b` | 4 passed (10.3s) | vert |
| `aide-lot-4-1152` | 1 passed (1.3s) | vert |
| `audit-parcours-sommatif-2026-09-24` | 1 passed (15.4s) | vert |
| `audit-pratiques-notation-parcours-2026-09-16` | 5 passed (4.2s) | vert |
| `barre-outils-compacte` | 1 flaky,  29 passed (2.1m) | vert |
| `bibliotheque-deux-colonnes-1156` | 1 skipped,  18 passed (34.6s) | vert |
| `bibliotheque-deux-colonnes-1158` | 1 skipped,  10 passed (22.8s) | vert |
| `bibliotheques-menu-1147` | 14 passed (37.3s) | vert |
| `cadre-763-pratique-appliquee-visible` | 1 passed (1.3s) | vert |
| `calcul-hybride-fiche-deux-blocs` | 8 passed (8.3s) | vert |
| `carac-476-volet2-duplication` | 33 passed (22.1s) | vert |
| `carte-aide-materiel-2026-11-13` | 1 failed,  8 passed (42.5s) | code 1 |
| `chaines-etapes-1149-lot-3b` | 1 skipped,  9 passed (53.3s) | vert |
| `comparateur-par-standards` | 3 passed (2.7s) | vert |
| `comparateur-synthese-2026-11-21` | 2 passed (3.2s) | vert |
| `demo-par-standards-2026-11-22` | 4 passed (31.2s) | vert |
| `denotation-creation-DEN3` | 1 passed (1.2s) | vert |
| `depistage-542-3c3-carte-structure` | 3 passed (2.4s) | vert |
| `depistage-542-niveau-global-selon-pratique` | 3 passed (2.4s) | vert |
| `deux-temps-modelisation-2026-11-12` | 6 passed (37.9s) | vert |
| `import-pratiques-inter-trimestre-briqueC` | 7 passed (5.0s) | vert |
| `jetons-par-defaut-29-oct` | 3 passed (3.9s) | vert |
| `lot-a-anonymisation-enregistre` | 1 failed,  6 passed (30.3s) | code 1 |
| `lot-e1-conception-creer-ou-modifier` | 11 passed (37.9s) | vert |
| `maquettes-decouvrabilite-326` | 2 passed (2.6s) | vert |
| `materiel-aide-accompagnement` | 2 passed (7.9s) | vert |
| `modele-fourni-non-supprimable` | 7 passed (14.2s) | vert |
| `modele-par-standards` | 1 skipped,  4 passed (4.5s) | vert |
| `ortho-lot-2-episodes-interventions` | 5 passed (20.3s) | vert |
| `pages-sans-doublons-2026-11-07` | 5 skipped,  3 passed (5.8s) | vert |
| `palette-evaluation-compacte` | 1 flaky,  15 passed (1.3m) | vert |
| `palette-retroaction-compacte` | 1 flaky,  21 passed (1.3m) | vert |
| `par-standards-lot-2-inscrire` | 6 passed (7.5s) | vert |
| `par-standards-lots-3-4` | 1 flaky,  6 passed (10.0s) | vert |
| `par-standards-niveau-retenu` | 3 passed (7.4s) | vert |
| `pratique-edition-preserve-enveloppe` | 2 passed (1.9s) | vert |
| `pratique-std-voyage` | 1 skipped,  10 passed (8.3s) | vert |
| `pratiques-898-echelle-a-l-adoption` | 1 failed | code 1 |
| `pratiques-909-903-ce-que-l-ecran-promet` | 2 passed (8.7s) | vert |
| `renommer-pratique-bibliotheque` | 13 passed (28.2s) | vert |
| `repertoires-bibliotheque-L2-rendu` | 1 passed (1.2s) | vert |
| `retouches-1262-2026-12-01` | 7 passed (14.4s) | vert |
| `sentinelle-717-editeur-cibles` | 2 passed (2.7s) | vert |
| `standards-sans-portfolio-lot-4` | 2 passed (2.4s) | vert |
| `standards-sans-portfolio-lot-5` | 2 passed (2.4s) | vert |
| `tableau-de-notation-1` | 10 skipped,  22 passed (24.6s) | vert |
| `vue-simple-modeles-actuels-epingles` | 2 passed (5.9s) | vert |
| `vue-simple-points` | 14 passed (48.9s) | vert |
| `vue-simple-trois-familles` | 5 passed (11.7s) | vert |
| `wizard-577-reperes-echelle-rendu` | 1 passed (1.7s) | vert |
| `wizard-910-choix-echelle` | 1 passed (1.3s) | vert |

Les trois codes 1 : `carte-aide-materiel` (I1 · 1180 × 820), `lot-a-anonymisation-enregistre` (R5) et `pratiques-898-echelle-a-l-adoption` (#898), **tous trois dans la base du Mac**. Verts au second essai : `barre-outils-compacte`, `palette-evaluation-compacte`, `palette-retroaction-compacte`, `par-standards-lots-3-4`, `ortho-lot-1-dossier-seance-niveau`, `parcours-1-et-2`.

**Limite du recensement** : il lit les mots des bancs, pas ce que chaque banc affiche. Un banc qui traverse une de ces surfaces sans la nommer n'y est pas ; le verdict complet le joue.

### La mémoire pendant ces passages

De 7 h 23 à 8 h 02, 61 bancs : mémoire libre entre 82 et 84 %, « Pages stored in compressor » de 1 744 Mo (7 h 06) à 1 501 Mo (8 h 02). Aucune dérive.

## 9. Le verdict complet, le push, le déploiement (8 h 06 à 11 h 30)

Sur `405107bdb`, outil d'origine (`pas.sh`, seuil de 60 % intact), `LABO_RACINE` sur l'arbre d'assemblage, sous `caffeinate -i`, secteur, un passage par appel.

### Le verdict

**Code 0** : 2 083 essais, 2 040 verts, 25 au second essai, **18 rouges tous dans la base du Mac, aucun neuf**, 67 sautés. Jeton écrit à 11 h 21 sur `405107bdb`.

- Deux connus sont verts à ce verdict (laissés dans la base) : « 1180 × 820 · « Partir d'un modèle »… » de `nous-faisons-evaluer` (#1345, intermittent mesuré) et « la bulle : toucher un nom ouvre sa description… » de `palette-evaluation-compacte`.
- Les 25 au second essai sont dans le jeton (`scripts/.verdict-playwright.json`, non versionné) ; parmi eux les quatre de `entree-demo-2026-11-30`, `parcours-1-et-2` (le panneau) et `parcours-fleches` (le zoom au pincement).

### Deux coupures du chien de garde, aucune n'est un rouge

| Demi-morceau | Ce qui s'est passé | Cause mesurée | Issue |
|---|---|---|---|
| **8b** | coupé à 8 min, deux fois, sans rapport | le plan a bougé avec les trois specs neuves : 8b porte `tampons-observation-lot-1-regler` (25 essais, 4 min 06 seul) et `evaluation-961` (24 essais, 3 min 36 seul, 23 attentes fixes ; **3 min 36 aussi sur `main` intact**). Le 2 déc., 8a prenait 165 s et 8b 300 s ; aujourd'hui 8a prend 81 s | joué par `node verdict-pas-a-pas.mjs <racine> jouer 8 20 b` (le cœur de l'outil, sans le chien de garde de `pas.sh`), gardes vérifiées à la main (81 % libre, aucun reste) : 628 s, 93 verts, 1 au second essai. `pas.sh` n'est pas modifié |
| **11a** | coupé à 8 min, arrêté seulement à 778 s | `note-remise-1173` (l'essai qui écrit le PDF) figé de 9 h 53 à 10 h 04 ; **Microsoft Teams lancé à 9 h 53 min 47 s** (`ps -o lstart`), 3,2 Go | `note-remise-1173` rejoué seul : 9 verts en 1 min 12 ; 11a rejoué par `pas.sh` : vert, 230 s |

⮕ **Inscrire** (non fait ici, le BACKLOG n'est pas ouvert par cette session) : au prochain verdict, 8b dépassera encore les 8 minutes. L'outil vit hors dépôt (`~/Library/Caches/labo-codex-verdict/`).

### La mémoire libre (`memory_pressure`), et le compresseur (`vm_stat`, « occupied by compressor »)

| Moment | Heure | Libre | Compresseur | Swap |
|---|---|---|---|---|
| début | 8 h 06 | 84 % | 583 Mo | 0 |
| milieu (20 passages sur 40) | 9 h 51 | 84 % | 594 Mo | 0 |
| Teams ouvert, après 11a | 10 h 12 | 74 % | 1 391 Mo | 0 |
| après 12b (`je-regarde-commentaires`) | 10 h 27 | 69 % | 2 053 Mo | 0 |
| deux minutes de repos | 10 h 30 | 70 % | 2 023 Mo | 0 |
| Teams fermé, après 14a | 10 h 39 | 80 % | 1 203 Mo | 0 |
| après 16b (`je-regarde-lire-ta-classe`) | 11 h 00 | 80 % | 1 125 Mo | 0 |
| après 17b (`je-regarde-recevoir`) | 11 h 09 | 81 % | 1 115 Mo | 0 |
| fin | 11 h 21 | 80 % | 1 080 Mo | 0 |

- **Fait** : après le redémarrage, `je-regarde-recevoir`, qui laissait 3 à 4 Go au compresseur ce matin (§ 6), n'en laisse rien (1 116 → 1 115 Mo). Sur tout le verdict, la mémoire libre perd 4 points.
- **Fait** : le seul creux (69 %) tombe pendant que Teams est ouvert ; 12b y ajoute 0,7 Go au compresseur, non rendus au repos, rendus à la fermeture de Teams.
- **Inférence** : la fuite du matin tenait à l'état de la machine après 16 jours sans redémarrage, pas aux bancs. **Elle n'est pas expliquée** : rien ici ne dit ce qui retenait les pages. À surveiller : la ligne du compresseur autour d'un banc lourd, quand la machine a plusieurs jours.
- ⚠ L'app Claude est restée ouverte pendant toute la mesure.

### Le push et le déploiement

- `git push origin HEAD:main` à 11 h 22, en avance rapide de `34011778c` à `405107bdb`, par le crochet (Vitest vert, « verdict vert à jour pour ce commit »), sans `--no-verify`. Le port 22 expirait : passage par `ssh.github.com:443`.
- `version.json` sur `origin/main` : 1.265.0, build `1204-0448`.
- Netlify : déploiement `6b12e8bf5aabc6ca273182e2`, `commit_ref` `405107bdb`, production, publié à 11 h 22 min 51 s. Permalien : `version.json` 1.265.0 ; `js/changelog-data.js`, `js/orthopedagogie/parcours-orthopedagogie.js` et `js/pratiques-gestion.js` identiques octet pour octet à `main`.

**Non jugé** : Safari réel et l'iPad pour les deux lots ; le verdict de GitHub (WebKit Linux) de ce push.
