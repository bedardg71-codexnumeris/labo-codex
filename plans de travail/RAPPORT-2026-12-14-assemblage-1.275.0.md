# Rapport : verdict WebKit de la 1.275.0 (14 déc. 2026) — sans la demande n° 140 (décision de Grégoire, 20 h 21)

Mandat : `plans de travail/MANDAT-2026-12-14-assemblage-1.275.0.md`. Feu vert de mise en ligne : oui, si vert. Textes (Nouvelles 1.275, PR 136, PR 141) validés tels quels par Grégoire à 18 h 38, d'après le message du fil d'assemblage : la condition des textes est levée. **Le verdict n'a pas été lancé** : deux rouges hors délégation (§ 3), puis la garde de mémoire (56 % libres).

## 1. Ouverture (18 h 38)

- `node -v` : v24.18.0. `origin/main` = `4d4c36074` (attendu) ; sommet de la branche d'assemblage = `cd5129794` (sha du lancement) ; `merge-base --is-ancestor` réussit.
- Secteur. Mémoire libre 79 %, Mac allumé depuis 4 h. Drift tournait (le mandat le voulait fermé).
- Arbre `../labo-codex-1.275.0` (branche locale du même nom), `npm ci` dans `tests/`.
- Sommet avancé en cours de route : `a88a548f4` (correctif du fil d'assemblage, 18 h 55 environ), puis `90fe7f998` (ma retouche de banc, § 3).

## 2. Vitest (18 h 38)

1083 fichiers, **14 500 / 14 500 verts** en 51 s ; les deux bancs d'équivalence (`banc-equivalence-calcul-hybride`, `banc-equivalence-cumulative`) verts. Journal : `~/Library/Caches/labo-codex-verdict/assemblage-1.275.0/vitest.log`.

## 3. Balayage large, règle 17 : 42 / 168 joués, ARRÊTÉ

Liste : 166 bancs par le nom (les 33 motifs du mandat), plus les deux bancs du diff absents de cette liste ; 168 en tout (`balayage.txt`). Joués un à un sous WebKit et `caffeinate -i`, gardes de charge et de mémoire. Mémoire libre : 79 % → 56 %. Relevé : `balayage.tsv`.

**Sur `cd5129794` — rouges levés par le correctif `a88a548f4` du fil d'assemblage :**

- `1007-propose-codex-2a2`, `annotation-formes-fermees-polygone`, `annotation-tampon-premier-toucher-1209`, `barre-outils-carrousel-palettes` : la console disait « Origin null is not allowed by Access-Control-Allow-Origin » sur `icons/luciole/{avertissement,succes,suivant}.svg`. Ces fichiers étaient chargés comme masques CSS par la chaîne d'étapes (PR 141), et WebKit les refuse en `file://`. Le correctif les écrit en `data:`. Sur `main`, ces bancs sont verts.
- `barres-apercu-axe` : il lisait le fond peint de la bande, que la PR 142 ne peint plus. Retouche du banc par le fil (règle 18).
- Les cinq bancs sont verts sur `a88a548f4`, rejoués un à un.

**Règle 18.2, ma retouche (commit `90fe7f998`)** : dans `bibliotheque-deux-colonnes-1158` (« ⋮ des rangées… »), le menu d'un tampon intégré porte maintenant « Retirer de ma palette ». C'est l'ajout voulu de la PR 136. Le banc attend `['Exporter', 'Retirer de ma palette']` et leurs deux actions. Il est vert sur `main` sans retouche, et 10/10 vert sur la branche après retouche. Précédent : la retouche du banc ortho pour « Copier le bilan », à la 1.274.0.

**ARRÊT, point (b) du mandat (position ou recouvrement, aucun code retouché)** :

1. `chaines-etapes-1149-lot-3b` (essais « Échelles », « Productions » et un troisième) et `chaines-etapes-1149` (« Grilles : un exemple en lecture seule montre sa chaîne, et ses clics descendent ») sont rouges sur la branche, 1 fois sur 1, et verts sur `main`. Un clic sur une étape de la chaîne doit amener sa cible dans la fenêtre (900 px), mais la page ne défile que de 182 à 261 px. Cibles mesurées à top = 1230, 855 (bottom 927) et 1627. Chaque fois, `body` porte `entete-compacte`. Inférence non prouvée : l'en-tête qui se resserre au défilement (PR 140) change la hauteur de la page pendant le défilement vers la cible. La PR 141 n'est pas écartée.
2. `codex-1012-fichier-d-origine` (« (1) annulation ou refus d'avant toute… ») est rouge à l'essai et à la reprise. `#btn-codex` ne se clique pas pendant 15 s : la pile des notifications (« Le codex n'a pas pu être ouvert ») le recouvre. Ce banc était vert aux balayages de la 1.274.0 et d'avant (5/5). Pas rejoué sur `main` ce soir à cause de la garde de mémoire. Lien probable avec l'en-tête resserré (PR 140) : à mesurer.

Les autres bancs déjà joués sont verts ou connus. Les essais au second passage : `aide-exporter-archiver-893`, comme à la 1.274.0. Les rouges de la base : le pied de page d'`accueil-epure` (#1354).

## 4. Verdict : non lancé

## 5. Reprise

1. Le fil d'assemblage corrige les rouges du § 3 dans le code des lots et pousse un nouveau sommet.
2. Redémarrage du Mac. La garde de mémoire a refusé à 56 %, je ne l'ai pas forcée.
3. Sur le nouveau sommet : rejouer les bancs rouges, finir le balayage (126 bancs restent, `balayage.sh` reprend où il s'est arrêté), puis le verdict complet. Si la mémoire ne suffit pas, nouveau redémarrage entre le balayage et le verdict.

## 6. Reprise après le redémarrage de 19 h 46 : arrêtée de nouveau

- Arbre avancé en avance rapide sur `9a1ea1d5c` (correctif du fil d'assemblage : `js/entete-compacte.js` attend la fin d'un défilement automatique ; banc `codex-1012` ferme les avis rouges), puis sur `18649770e` (essai « défilement en douceur » d'`entete-resserree-1239` retiré par le fil). Mémoire libre 87 % au départ.
- Rouges du § 3 rejoués sur `9a1ea1d5c` : `chaines-etapes-1149` 6/6, `chaines-etapes-1149-lot-3b` 9/9, `codex-1012-fichier-d-origine` 5/5.
- L'essai neuf d'`entete-resserree-1239` était rouge 2 fois sur 2. Mesuré : sous WebKit, le `scrollIntoView` en douceur vers un `div` ajouté s'arrête à 1363 px sur `main` (sans en-tête resserré), à 1134 px sur la branche ; la cible demandait environ 2100 px. Le banc ne pouvait pas passer sous WebKit, d'où son retrait par le fil (`18649770e`).
- Balayage : 72 / 168 (mémoire 83 % → 72 %).
  - `demo-deja-ouverte-troisieme-groupe` : rouge, mais à la base (déjà rouge au balayage de la 1.270.0).
  - **ARRÊT, hors délégation** : `demo-par-standards-2026-11-22`, essai « A · 820 × 1180 ». Il est rouge 3 fois sur 3 sur la branche (sur `9a1ea1d5c`, puis deux fois sur `18649770e`, sans reprise), et vert 4/4 sur `main` (`4d4c36074`). À l'étape 8 de la Modélisation (« Trois points sont à l'écart »), la bulle ne trace **aucune flèche** vers les points à l'écart du suivi du groupe (`harness/deux-temps-de-banc.js:457`). À 1180 × 820, l'essai est vert. Pistes non prouvées : la PR 142 (les lucioles, autre rendu des points `.barre-etudiant`) ou la PR 140 (l'en-tête resserré pendant le défilement de la bulle, « amener », sur iPad debout). Le même passage de banc sert aux bancs `parcours-*`, que le balayage n'a pas encore atteints.
- Reprise : correctif du fil, puis rejouer `demo-par-standards-2026-11-22` (et `entete-resserree-1239`), finir le balayage (96 bancs restent), redémarrer si la garde le demande, puis le verdict.

## 7. La 1.275.0 sans la demande n° 140 : balayage fini, 168 / 168

- Décision de Grégoire (carte du fil, 20 h 21) : publier la 1.275.0 SANS la demande n° 140 (en-tête resserré). Sommet `b4cd5aa1a` du fil d'assemblage (revert de la fusion de la PR 140, ligne des Nouvelles retirée, build 1214-2018) ; arbre avancé en avance rapide.
- Rejoués sur `b4cd5aa1a` : `demo-par-standards-2026-11-22` 4/4 (dont A · 820 × 1180), `chaines-etapes-1149` 6/6, `chaines-etapes-1149-lot-3b` 9/9, `codex-1012-fichier-d-origine` 5/5.
- Balayage repris et fini, deux redémarrages du Mac (19 h 46, 20 h 52). `parcours-5-monter-ton-cours` a coûté 10 points de mémoire à lui seul (65 → 55 %, gel connu).
- **Rouges de la base, inchangés** : `demo-deja-ouverte-troisieme-groupe` (deux tailles), `palette-evaluation-compacte` (l. 308 et #1356), `accueil-epure` et `pied-de-page-et-assistance` (#1354), `parcours-8-commentaires`, `profil-942-lecon-manquee`.
- **Retouches de bancs, règle 18** (aucun fichier servi ne change) :
  1. `export-recherche-format-1-4` (commit `1f938436b`) : le format 1.5 de la PR 139, comme le dit le mandat. Le banc attend « 1.5 » et l'absence de `profilsRLO`. 2/2.
  2. `profil-rangee-1151` (commit `347697cff`) : la section « Traces d'apprentissage » de la PR 139 (lot A, voulue) s'insère après « Développement des habiletés ». La liste des sections de la démo la contient. 10/10.
  3. `profil-745-eleve-exclu` (même commit), point (a) du mandat : le P de DEMO015 passe de 68 à 66,4. Le banc lit `calculerTousLesIndices`, donc le moteur lui-même, sur le pack réécrit par la PR 138 (#1335) ; la valeur, au dixième, est celle du moteur. 1/1.
- Aucun rouge hors délégation sur ce sommet. `vue-simple-modeles-actuels-epingles` (point (c), référence prise sous Chromium) est vert sous WebKit sans reprise.

## 8. Verdict complet sous WebKit (14 déc. 22 h 10 au 15 déc. 7 h 20) : trois sommets, bancs périmés retouchés

Le verdict a été repris trois fois, chaque fois de zéro parce que le sommet avait changé. Chaque retouche ci-dessous est un banc seul, relevant de la règle 18 ; aucun fichier servi ne change.

1. **Sur `4a48e05f5`, au 3b** : `fiche-composee-2026-12-02` (essais A, deux tailles, et F). Depuis la PR 141, les caractères ✓ et ! de la chaîne d'étapes restent dans `.bc-check` en `display: none`, sous les icônes de Luciole ; le banc lisait la chaîne par `innerText`. Il les rend visibles le temps de sa lecture. 7/7. Commit `b3a71809e`.
2. **Sur `b3a71809e`, au 6a** : `seuils-une-source` (« sans rien d'enregistré… »). Trois changements voulus par les lots :
   - point (a) du mandat : le P de DEMO015 passe de 68 à 66,4 (pack réécrit par le moteur, PR 138) ;
   - la fiche à 64,9 % de la démo n'existe plus ; le banc vérifie la règle de #1076 sur toutes les pastilles P (sous 65 %, rouge ; sinon, jamais rouge) ;
   - la bande n'est plus peinte (PR 142, précédent : `barres-apercu-axe`, commit `a88a548f4`).

   6/6. Commit `d1ee1e12a`.
3. **Sur `d1ee1e12a`, verdict de reconnaissance (40 / 40, jugé : 2178 essais, 27 rouges dont 24 connus, 29 au second essai)**. Les trois rouges neufs viennent tous du service d'orthopédagogie fictif de la démo (`GC_DEMO_ORTHO`, quatre élèves, un groupe-cours sans horaire, PR 135) :
   - `je-regarde-cibles-2026-11-23` (essai B) : il attend `GC_DEMO_ORTHO` dans `demo_groupesCours`. 3/3.
   - `deux-temps-modelisation-2026-11-12` (deux essais) : quatre élèves et un groupe-cours de plus (34/4 après la Modélisation, 24/3 à la remise à neuf, 26 après l'import de deux élèves). 6/6.
   - Tous deux sont verts sur `main` sans retouche.

Le verdict s'est aussi arrêté deux fois dans la nuit (0 h 38, 4 h 48), sans coupure ni garde : il tournait en arrière-plan de ma session Claude Code, qui s'est fermée sans conversation active. Je le joue maintenant au premier plan. **Leçon pour les prochains verdicts : ne pas laisser un verdict en arrière-plan d'une session qui finit son tour.**

Le verdict final repart de zéro sur le commit qui porte ces deux retouches et ce paragraphe.

## 9. Verdict final et mise en ligne (15 déc., 7 h 20 à 10 h 15)

- **Verdict** sur `cdefca66a`, joué de zéro au premier plan : 40 / 40 demi-morceaux, `juger` code 0. 2178 essais : 2135 verts, 21 au second essai, 22 rouges tous à la base, 0 neuf, 67 sautés. Le 16b a figé une fois et a été coupé à 8 min par la garde ; rejoué en commande directe, il est vert.
- **Main** : avancé en rapide, `4d4c36074..cdefca66a`, sans force.
- **Netlify** : déploiement de production `6b2156938f0fcdceec5f5edc`, `commit_ref` `cdefca66a`, prêt à 10 h 03. Son permalien sert `version.json` = `{"build":"1214-2018","beta":"1.275.0"}`. `index.html`, `styles.css` et `js/changelog-data.js` servis sont identiques à l'arbre.
- **Demandes** : 135, 136, 137, 139, 141, 142, 143 sont MERGED (GitHub les a fermées à l'avance rapide). La 138 visait `lot/demo-service-ortho-2026-12-14` ; sa tête est dans `main`, je la ferme avec un commentaire. **La 140 n'a pas pu rester ouverte** : GitHub l'a marquée MERGED à la même avance rapide, car ses commits sont dans l'historique ; son contenu en est retiré par `b4cd5aa1a`, et `main` ne l'a pas. Pour la reproposer : une nouvelle PR qui annule `b4cd5aa1a` pour les fichiers de la 140.
