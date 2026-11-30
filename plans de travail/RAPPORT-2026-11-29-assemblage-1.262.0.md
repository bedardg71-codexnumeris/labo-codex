# Rapport — assemblage de la 1.262.0 (29 novembre 2026, soir)

**EN LIGNE : la 1.262.0 (build `1129-2050`) est sur `main` à `94396bc19` et publiée par Netlify le 29 nov. à 23 h 21 ; verdict WebKit complet du Mac vert sur ce commit, aucune rougeur nouvelle (voir « Seconde reprise », en fin de rapport).**

> Second arrêt, à 20 h 40, levé par la seconde reprise du mandat : ARRÊTÉ : rien n'est en ligne, parce que le verdict WebKit complet du commit de release `5917e6ae3` rend deux essais nouvellement rouges, dont un texte d'écran changé par le lot du calcul (voir « Reprise », en fin de rapport).

> Premier arrêt, à 17 h 45, levé par la reprise du mandat : ARRÊTÉ : rien n'est en ligne, parce qu'un essai de `tests/integration/vue-simple-points.spec.js` est rouge au point 4 a du mandat (il attend 83, l'écran dit 80), et que le mandat interdit d'y changer une attente.

- Branche : `assemblage/1.262.0-2026-11-29`, partie de `origin/main` à `5f8d4b19` (la 1.261.0, vérifié avant de partir).
- Arbre : `../labo-codex-assemblage-1.262` (à part ; l'arbre principal n'a pas été touché).
- `main` : inchangé, rien n'y a été poussé. Aucune release, aucun changelog, aucun verdict complet : l'arrêt est survenu avant le point 5.
- Aucun `--no-verify`, aucun contournement du crochet anti-cache (`LABO_ANTICACHE_SKIP` non utilisé).

## 1. Les commits fusionnés

Les trois têtes ont été vérifiées après `git fetch` : elles sont celles du mandat.

| Ordre | Lot | Tête | Fusion |
|---|---|---|---|
| 1 | L'échelle de départ à 60 % | `35a41bb3` | `bad4d9e52`, sans conflit |
| 2 | La vue simple (trois familles, points, amendements 6 et 7) | `493ec853` | `402771f95`, trois conflits d'essais |
| 3 | Le calcul hybride à deux blocs | `3927957e` | `81ec8401d`, un conflit (`index.html`) |

Des fusions, ni rebase ni squash.

## 2. Les conflits, et comment ils ont été levés

Les quatre conflits sont ceux que le mandat annonçait. Aucun conflit dans `js/`, aucun hors de la liste.

**`tests/integration/harness/vue-simple-modeles-actuels.reference.json`** (échelle × vue simple). L'échelle changeait deux fragments d'un caractère sur la base (la valeur de « D », 65 → 60, aux écrans « pratique » et « resultats » de « Cumulative par niveaux ») ; la vue simple réécrivait presque tous les écrans. Levé par un script : la référence de la vue simple, telle quelle, puis les deux fragments de l'échelle reportés (chacun trouvé exactement une fois). Vérifié : le fichier ne diffère de celui de la vue simple que par ces deux caractères.

**`tests/integration/vue-simple-modeles-actuels-epingles.spec.js`**. Conflit de commentaires seulement : les deux historiques sont gardés, celui de l'échelle puis ceux de la vue simple.

**`tests/integration/vue-simple.spec.js`**. Un seul bloc : l'échelle y changeait la note attendue (`'80'` → `'78'`), la vue simple le nombre de réglages ouverts (`0` → `2`) sans toucher à la note. Les deux attentes portent sur deux lignes différentes et ne se contredisent pas : réunies (`'78'` et `toBe(2)`). Preuve : le fichier réuni joue vert sous WebKit, 61 essais sur 61.

**`index.html`** (à la troisième fusion). Huit lignes en conflit, toutes sur des jetons, aucune sur un commentaire changé des deux côtés. Quatre fichiers changés d'un seul côté gardent le jeton de ce côté. Quatre fichiers changés des deux côtés reçoivent un jeton neuf : `styles.css` → `20261128i`, `js/pratiques-gestion.js` → `20261128h`, `js/wizard-pratique-v2.js` → `20261128f`, `js/tableau-notation.js` → `20261128g`.

**Hors conflit, à dire.** À la deuxième fusion, `index.html` fusionnait seul mais le crochet anti-cache a refusé le commit : trois jetons posés par la vue simple (`styles.css` `…28e`, `pratiques-gestion.js` `…28d`, `wizard-pratique-v2.js` `…28c`) avaient déjà servi un autre contenu dans la branche du calcul (`374a4a8a`). J'ai posé les lettres que le crochet proposait, puis celles ci-dessus à la troisième fusion. Les jetons datés du jour du build devaient venir de `release.mjs`, qui n'a pas été lancé.

**BACKLOG.** Aucun identifiant en double après fusion : `#1335` n'est pris que par l'échelle, et les deux autres lots n'ajoutent aucun identifiant ni ne citent `#1335`. Rien n'a été renuméroté.

## 3. L'essai rouge (point 4 a)

- **Essai** : `tests/integration/vue-simple-points.spec.js:401`, « en niveaux : « L'inscription des résultats » ramène le tableau d'avant ; la reprise garde les deux niveaux ».
- **Message** (ligne 453, deux fois sur deux, l'essai et sa reprise automatique) : `Expected: "83"`, `Received: "80"` sur `#vs-tableau-hote .tn-note-valeur`.
- **Le reste du banc** : 13 verts sur 14.

**Fait.** L'essai inscrit Étendu et Développement et attend `(100 + 65) ÷ 2 = 82,5`, arrondi à 83 : son commentaire le dit. Il n'installe pas d'échelle, il prend celle de départ. Depuis le lot de l'échelle, « D » y vaut 60 : `(100 + 60) ÷ 2 = 80`.

**Fait.** Rejoué sur `402771f95` (échelle et vue simple, sans le calcul) : même rouge, 83 attendu, 80 reçu. Le lot du calcul n'y est pour rien.

**Inférence.** Ce n'est pas un défaut de l'application : c'est une attente de la vue simple écrite avant que l'échelle de départ change, et que la simulation par `git merge-tree` ne pouvait pas voir, puisque les deux lots ne touchent pas la même ligne.

**Les autres bancs du point 4 a sont verts, sans attente changée** : `tests/unit/vue-simple-points-vrai-calcul.test.js` (24 essais ; il sème sa propre échelle, « D » à 65) et `tests/unit/banc-equivalence-calcul-hybride-2026-11-28.test.js` (221 essais).

## 4. Un second rouge, mesuré en chemin : les écrans épinglés sous WebKit

Je ne l'ai pas corrigé, et aucune référence n'a été régénérée. Il aurait arrêté le verdict du point 7 de toute façon.

- **Essais** : `tests/integration/vue-simple-modeles-actuels-epingles.spec.js:86`, les deux modèles (« Cumulative par niveaux », « Par spécifications »), rouges deux fois sur deux.
- **Message** : écran « resultats », l'hôte du tableau est reçu avec ` style="--tn-zone-case: 0px;"`, que la référence ne porte pas.
- **Fait.** C'est le seul écart de cet écran pour les deux modèles : attribut retiré, la chaîne reçue égale la référence. L'attribut est posé par `js/tableau-notation.js:793`, entré avec l'amendement 6 de la vue simple (`8cfa49eac`).
- **Fait.** Les écrans « choix », « pratique » et « note » passent, fragment « D à 60 » de l'écran « pratique » compris. L'écran « accueil » n'a pas été comparé : le banc s'arrête au premier écart.
- **Inférence.** L'écart vient du lot de la vue simple lui-même, pas de l'assemblage ; il n'avait pas été vu parce que ce banc était déjà rouge sous Chromium.

## 5. Les quatre fichiers du point 4 b

Pour les quatre, les zones touchées par les deux lots sont disjointes, et le total fusionné égale la somme des deux lots (lignes ajoutées et retirées). Les trois fichiers JS passent `node --check`.

| Fichier | La vue simple | Le calcul | Ce que j'y ai vu |
|---|---|---|---|
| `js/pratiques-gestion.js` | retire `afficherEssaiPratiqueMat` et son appel (11 lignes) | réécrit la fiche en deux blocs (+244, −422) | Plus aucune référence à la fonction retirée ni à `mat-essai-pratique` dans `js/`, `css/`, `index.html`. |
| `js/wizard-pratique-v2.js` | retire la mention « À l'essai » des cartes (+3, −12) | ajoute 45 lignes vers la ligne 3093 et dans `sauvegarderPratique` | Rien ne se croise ; `_etiquetteEssaiDeLOption` n'a plus d'appelant. |
| `styles.css` | retire `.etiquette-essai` (15 lignes) | ajoute 67 lignes en fin de fichier | La classe retirée n'est plus citée nulle part. |
| `js/tableau-notation.js` | +416, −30 (points, reprise à deux résultats, panneau) | +6, −4, dans `phraseRegleStd` | **Le seul point de contact réel**, voir ci-dessous. |

**Le point de contact.** `phraseRegleStd` lit maintenant la méthode et le nombre à retenir par `window.lireModeleDeuxBlocs` (le calcul), et c'est elle que la vue simple appelle pour dire la règle à l'écran (`js/vue-simple.js:1125`, `js/tableau-notation.js:613`). Une phrase lue en vue simple dépend donc du modèle à deux blocs. `lireModeleDeuxBlocs` est bien exposée (`js/pratiques/pratique-registre.js:1899`), et `vue-simple.spec.js` passe à 61 sur 61 avec elle. Le calcul a aussi retiré la clé `derniers` de la table des phrases : une pratique qui la porterait serait dite « les N meilleures », ce que le commentaire du lot assume (aucune pratique écrite par l'application ne la porte).

## 6. Les comptes

- **Vitest entier**, sur `81ec8401d` : 999 fichiers, 13 376 essais, tous verts (55 s). C'est une mesure d'avant release, pas celle du point 6.
- **Verdict WebKit complet** : non lancé.
- **Passages WebKit ciblés**, sur `81ec8401d` : `vue-simple-points.spec.js` 13 sur 14 ; `vue-simple.spec.js` 61 sur 61 ; `vue-simple-modeles-actuels-epingles.spec.js` 0 sur 2.
- **Essai rejoué** : `vue-simple-points.spec.js:401`, une fois, seul, sur `402771f95`, pour départager les lots. Rouge encore.

## 7. Ce que je n'ai pas pu vérifier

- Tout le reste de la suite sous WebKit (environ 1 600 essais) : premier passage WebKit des trois lots toujours dû.
- L'écran « accueil » des écrans épinglés.
- Le changelog, la release et ses quatre points de vérité : non faits.
- Le run GitHub du dernier push sur `main` (`46206167535`, commit `0e1eb111`, la 1.261.0) est **rouge** au job « Playwright — verdict » (WebKit Linux). Je ne l'ai ni lu en détail ni touché : c'est antérieur à ce mandat.

## 8. Ce que je ferais, sans le faire

Deux décisions, toutes deux à Grégoire ou à la session de la vue simple, parce qu'elles changent une attente ou une référence.

1. **L'essai à 83.** Deux issues : aligner l'attente sur l'échelle de départ (`'80'`, et le commentaire `(100 + 60) ÷ 2 = 80`), ou faire semer par l'essai sa propre échelle comme le fait son jumeau Vitest. La première est la plus courte et suit ce que l'échelle a fait partout ailleurs dans `vue-simple.spec.js`.
2. **Les écrans épinglés.** Trancher si l'attribut `style="--tn-zone-case: 0px;"` sur l'hôte est voulu. S'il l'est, la référence se reprend sous WebKit (`EPINGLER=1`), et l'écran « accueil » se relit du même coup. S'il ne l'est pas, c'est `js/tableau-notation.js:793` qui ne devrait rien poser quand la zone est absente.

Ensuite seulement : reprendre ce mandat au point 4 a, sur cette branche, puis les points 5 à 8. Toute correction après un verdict rouge coûte une passe complète ; mieux vaut lever les deux avant de lancer les deux heures et demie.

---

## Reprise (29 novembre, de 17 h 55 à 20 h 40)

Les deux points du premier arrêt ont été tranchés par Cowork. Les sections 3, 4, 7 et 8 ci-dessus décrivent l'état d'avant la reprise.

### R1. L'essai de la reprise en niveaux : les deux mesures

| Arbre | Résultat de `vue-simple-points.spec.js:401` |
|---|---|
| La vue simple seule (`493ec853`) | vert, à 83 |
| `main` + l'échelle + la vue simple (`402771f95`) | rouge : 83 attendu, 80 lu |

C'est ce que la reprise demandait de mesurer. L'attente est alignée : `'80'`, avec le calcul en commentaire (`(100 + 60) ÷ 2 = 80`) et la mention que la valeur suit l'échelle de départ semée.

**Autres attentes calculées avec « D » à 65 dans les bancs de la vue simple.** Aucune ne passe par hasard : toutes celles qui citent 65 sèment leur propre échelle, et restent vertes sans retouche.

- `tests/unit/vue-simple-points-vrai-calcul.test.js` (l. 26, 285, 306) : échelle du banc, « D » à 65 ; le jumeau Vitest de l'essai, toujours à 83.
- `tests/unit/vue-simple-trois-familles.test.js` (l. 30), `tests/unit/vue-simple.test.js` (l. 382-383, 463-465), `tests/unit/tableau-notation-1.test.js` (l. 22, 38, 63, 180-182) : échelles du banc.
- `tests/integration/vue-simple.spec.js` (l. 853, 1025, 1694) : une échelle à deux niveaux semée par l'essai, dont 65 est un seuil, pas la valeur de « D ».
- Dans `vue-simple-points.spec.js` et `vue-simple-trois-familles.spec.js`, aucun autre essai n'inscrit « D » avec l'échelle de départ.

### R2. La référence épinglée : le diff

Relevé sous WebKit par `EPINGLER=1`, puis seul l'écran « resultats » reporté. Diff du fichier de référence, en entier :

- `STD-n-meilleurs.resultats` : 4 812 → 4 841 caractères, un seul écart, à la position 85 : `class="tableau-notation"` devient `class="tableau-notation" style="--tn-zone-case: 0px;"`.
- `SPE-simple.resultats` : 4 499 → 4 528 caractères, le même écart, à la même position.

Rien d'autre. Les quatre autres écrans du relevé (« choix », « pratique », « note », « accueil ») sont identiques à la référence pour les deux modèles ; l'écran « accueil », non vérifié au premier arrêt, l'est donc maintenant.

### R3. Du point 4 a à la release

- **Point 4 a**, sans autre attente changée : `vue-simple-points.spec.js` 14 sur 14 et les écrans épinglés 2 sur 2 sous WebKit ; les deux bancs Vitest, 245 essais verts. Commit `8825e569f`.
- **Changelog** : entrée `1.262`, `vert`, titre et huit lignes du mandat mot pour mot, typographie du fichier (`&nbsp;` autour des guillemets, devant « : » et « % », apostrophes courbes), sans date.
- **Release** : `node scripts/release.mjs minor` → 1.262.0, build `1129-1804`. Les quatre points de vérité concordent (`version.json`, `version.js`, les deux valeurs de `js/init-inline.js`, `js/main.js`). 50 jetons posés au jour du build. **Un jeton retouché à la main** : le crochet a refusé `js/echelles.js?v=20261129a`, déjà servi par un commit de la branche de l'échelle (`a6ab52ef`) ; j'ai posé `20261129b`, la lettre qu'il proposait. `js/pack-demo-10.js` n'a pas de jeton dans `index.html` : il est chargé par `js/demo-namespace.js` avec son propre jeton.
- **Vitest entier** sur le commit de release `5917e6ae3` : 999 fichiers, 13 376 essais, tous verts. Lancé par `npm run test:unit` et non `npm test`, qui enchaîne Playwright (skill de release).

### R4. Le verdict WebKit complet — ROUGE

`node scripts/verifier-playwright.mjs` sous `caffeinate -i`, de 18 h 07 à 20 h 35, sur `5917e6ae3`. Éveil tenu, aucune veille, secteur, échange au plus haut 808 Mo. Code 1. Le jeton dit : 20 échecs connus de la baseline, 26 specs vertes au second essai, **2 specs nouvellement rouges**. Le script ne rend pas le compte total des essais joués.

**Rouge 1 — un texte d'écran.** `standards-sans-portfolio-lot-3.spec.js:57`, « CHIM-1 · laboratoires et examens pondérés, aucun « Artefact » : la zone dit le texte 1, une seule ligne, sans bouton ». Rejoué une fois, seul : rouge encore, en moins d'une seconde.

- Attendu : « Sans aucun artefact, la note se calcule à partir de toutes tes productions évaluées, quels que soient leur type et leur pondération, sauf les diagnostiques et celles que tu décoches dans ta pratique, sous « Productions qui comptent dans la note ». Une évaluation terminale est facultative. »
- Reçu : « Sans aucun artefact, la note se calcule à partir de tes productions évaluées. Deux sortes de productions n'entrent pas dans la note : les productions diagnostiques, et les productions que tu ranges « Hors de la note » dans ta pratique, sous « Où va chaque production ». Une évaluation terminale est facultative. »
- **Fait.** Le texte neuf entre avec le lot du calcul (`c9218f397`, « textes relus »). L'essai lit son attendu dans `plans de travail/TEXTES-2026-10-29-standards-lot-5.md` (section 8), qu'aucun des trois lots n'a touché, pas plus que le spec.
- **Inférence.** Le lot du calcul a changé une phrase lue à l'écran sans reporter le texte validé du 29 octobre ; jugé sous Chromium, où ce banc n'avait pas été joué.

**Rouge 2 — antérieur aux trois lots.** `palette-evaluation-compacte.spec.js:308`, « la bulle : toucher un nom ouvre sa description, toucher ailleurs ou un autre nom la ferme, jamais deux ». Message : `page.waitForFunction: Test timeout of 30000ms exceeded` à la ligne 314 (la bulle `#tooltip-bulle` ne devient jamais visible après le toucher de « Nuance »). Rejoué une fois, seul : rouge encore.

- **Fait.** Rejoué seul sur `main` (`5f8d4b19`), puis après la première et la deuxième fusion : rouge les trois fois. Aucun des trois lots ne touche un fichier de palette, de bulle ou d'évaluation.
- **Non établi.** Pourquoi il était vert au verdict du Mac de la 1.261.0 hier et rouge ce soir sur le même code. Son voisin du même fichier est vert au second essai ce soir.

**Les 26 vertes au second essai** sont dans le jeton (`scripts/.verdict-playwright.json`, non versionné) et dans le journal `~/Library/Caches/labo-codex-verdict/verdict-1.262.0-5917e6ae.log`. Elles ne bloquent pas.

### R5. Ce que je ferais, sans le faire

1. **CHIM-1 : c'est à Grégoire**, parce que c'est un mot que l'utilisateur lit. Soit la phrase neuve est la bonne : le texte validé (`TEXTES-2026-10-29-standards-lot-5.md`, section 8) se met à jour, et l'essai suit tout seul. Soit l'ancienne tient : c'est `c9218f397` qui se reprend. La phrase neuve cite « Où va chaque production », le nom du bloc livré par ce même lot ; l'ancienne cite « Productions qui comptent dans la note », qui n'existe plus à l'écran (mon inférence, à vérifier dans la fiche).
2. **La palette : un lot à part.** Mesurer d'abord sur le Mac, à froid, si l'essai est rouge sur `main` de façon stable ; s'il l'est, il a sa place dans la baseline ou dans un correctif, pas dans cette release.
3. **Ensuite**, un nouveau verdict complet sur le commit corrigé : un jeton rouge ne se reporte pas. La release 1.262.0 de cette branche garde son numéro tant que rien n'est sur `main` ; son build se reprendra par `release.mjs --build-only`.

### R6. Le run GitHub rouge de la 1.261.0 (noté, non traité)

Run `46206167535`, commit `0e1eb111`, job « Playwright — verdict » (WebKit Linux). Ce n'est pas un essai mais **41 specs nouvellement rouges**, dans 27 fichiers : 2 000 essais joués, 1 911 verts, 34 verts au second essai, 55 rouges, 67 sautés ; 14 échecs connus de la baseline Linux. Le journal du job ne donne que les noms : **les messages n'y sont pas**, ils sont dans les rapports des vingt morceaux, que je n'ai pas ouverts. À noter : les deux essais de `vue-simple-modeles-actuels-epingles.spec.js` y sont, sur le code de `main` d'avant les trois lots.

- aide-lot-2c-bis-1152.spec.js › #1152 lot 2c bis · la recherche trouve le profil, le report et le recalcul des captures dans le Suivi
- carte-aide-materiel-2026-11-13.spec.js › I1 · 1180 × 820 : l’interrupteur, éteint à la première arrivée ; allumé, la carte ; éteint, ni carte ni consigne ; l’état laissé à l’arrivée suivante ; la sortie de la carte l’éteint
- en-tete-epure-2026-11-07.spec.js › une rangée d'onglets qui déborde au bureau défile, avec un fondu au bord
- evaluation-lot-2026-11-27.spec.js › Exporter pour Léa, une seule évaluation prête : la phrase sous le bouton, l'onglet habillé (sombre et clair), puis le PDF
- grilles-sous-criteres-condense.spec.js › iPad › sous-critères · créer le premier, nommer, recharger, réordonner, retirer ; aucun code d’annotation
- groupe-nomme-son-cours-872b.spec.js › #872 B · deux cours portent « 00001 » : deux entrées, liste, ajout, édition, suppression et nouveau groupe par couple
- je-regarde-commentaires-2026-11-22.spec.js › B · 1180 × 820 : les huit bulles de « Je regarde », mot pour mot ; « Français écrit » ; six codes, 300 mots ; le confinement ; « Refaire »
- je-regarde-commentaires-2026-11-22.spec.js › B · 820 × 1180 : les huit bulles de « Je regarde », mot pour mot ; « Français écrit » ; six codes, 300 mots ; le confinement ; « Refaire »
- je-regarde-evaluer-2026-11-18.spec.js › B · 1180 × 820 : le modèle d’« Évaluer une première production », de bout en bout, dans l’ordre du 15 nov. ; le confinement ; la remise à neuf
- je-regarde-lire-ta-classe-2026-11-22.spec.js › B · 1180 × 820 : les huit bulles de « Je regarde », mot pour mot ; Tapir Doux évalué, son plan ; le confinement ; « Refaire »
- je-regarde-lire-ta-classe-2026-11-22.spec.js › B · 820 × 1180 : les huit bulles de « Je regarde », mot pour mot ; Tapir Doux évalué, son plan ; le confinement ; « Refaire »
- je-regarde-recevoir-2026-11-17.spec.js › B · 1180 × 820 : le modèle de « Recevoir », de bout en bout ; l’export ; le confinement des clés et des blobs ; la remise à neuf
- je-regarde-recevoir-2026-11-17.spec.js › B · 820 × 1180 : le modèle de « Recevoir », de bout en bout ; l’export ; le confinement des clés et des blobs ; la remise à neuf
- lot-a-anonymisation-enregistre.spec.js › R5 présences par sous-groupe : après la bascule en anonymisation, la séance garde ses élèves et « Verrouiller la saisie » écrit
- nous-faisons-donnees-2026-11-19.spec.js › la bulle 3, chemin par chemin : partage, téléchargement (le geste se grise), copies manquantes (1180 × 820)
- nous-faisons-donnees-2026-11-19.spec.js › la bulle 3, chemin par chemin : partage, téléchargement (le geste se grise), copies manquantes (820 × 1180)
- nous-faisons-donnees-2026-11-19.spec.js › la fenêtre de choix de bout en bout : la confirmation présente, puis absente à la reprise ; le genre de chaque ligne ; la fin (1180 × 820)
- nous-faisons-donnees-2026-11-19.spec.js › la fenêtre de choix de bout en bout : la confirmation présente, puis absente à la reprise ; le genre de chaque ligne ; la fin (820 × 1180)
- nous-faisons-recevoir-2026-11-19.spec.js › voie des fichiers : la confirmation, présente puis absente à la reprise ; le genre de chaque ligne ; les deux formes de la bulle 4 ; la fin (1180 × 820)
- nous-faisons-recevoir-2026-11-19.spec.js › voie des fichiers : la confirmation, présente puis absente à la reprise ; le genre de chaque ligne ; les deux formes de la bulle 4 ; la fin (820 × 1180)
- par-standards-lots-3-4.spec.js › « CIB » ne s'affiche nulle part : tableau, fenêtre, profil, fiche, Comparateur (menus, maquettes, CSV) ; la pratique par standards se lit « STD »
- par-standards-lots-3-4.spec.js › la fenêtre d'une case : le niveau retenu en clair, et le dernier niveau plus bas dit dans le texte
- par-standards-lots-3-4.spec.js › la fiche de la pratique : le double seuil, éteint au départ ; allumé, son seuil et son plafond ; sans cible terminale, il ne s'allume pas et l'écran dit pourquoi
- par-standards-lots-3-4.spec.js › le profil, section « Cibles » : la note et son récit, puis chaque cible et ses inscriptions ; « Pas encore de note » sans chiffre
- parcours-2-ma-classe-2026-11-09.spec.js › de « Découvrir » à sa propre classe : « Commencer avec ma classe », le Cadre bloc par bloc, « Plus tard » puis « Reprendre », la première saisie, la bande (1180 px)
- parcours-2-ma-classe-2026-11-09.spec.js › la porte de l’accueil commence à la première étape non faite ; avant le premier cours, l’étape 7 le dit, « D’accord » la ferme, « Reprendre » la rouvre
- parcours-2-ma-classe-2026-11-09.spec.js › les formulaires du Cadre : une flèche par champ obligatoire vide, qui part quand il est rempli, et celle du bouton ; à la fin, le bouton seul
- parcours-5-monter-ton-cours-2026-11-09.spec.js › « Monter ton cours » : les sept étapes, la variante ⚠, « Plus tard » et « Reprendre » à l’étape 4 (1180 px)
- parcours-7-lire-ta-classe-2026-11-09.spec.js › les neuf étapes en faisant les gestes, sans grille de dépistage désignée (1180 px, sombre)
- parcours-7-lire-ta-classe-2026-11-09.spec.js › les neuf étapes en faisant les gestes, sans grille de dépistage désignée (820 × 1180, l’iPad debout, sombre)
- parcours-8-commentaires-2026-11-09.spec.js › 820 px : aucun avis ne couvre la bulle, l’orange de la grille restant affiché de l’étape 7 à la fin
- parcours-je-regarde-2026-11-16.spec.js › « Mettre ta classe en place », Je regarde : la bonne section, son nom encadré, la bulle après le défilement, les deux états de « Remplir »
- perspective-coins-2026-11-17.spec.js › A2 · « Perspective » seule laisse la balance automatique ; « Luminosité » la remplace, à l’import comme à l’aperçu ; le badge en mots d’enseignant
- planif-palette-compacte.spec.js › à la souris › le bouton de l'en-tête passe à la version compacte, s'en souvient, et revient ; il ne déplace pas la palette
- pratiques-898-echelle-a-l-adoption.spec.js › #898 · les deux gestes d'adoption demandent l'échelle, et les trois écrans disent la même note
- profil-942-lecon-manquee.spec.js › profil › Engagement, en anonymisation : les mêmes leçons sous les absences ; ni nom, ni DA, ni groupe réels ; plus de « Gr. ? »
- tableau-de-notation-1.spec.js › Tableau de notation · le débordement à 820 px › standards : un bord estompé du côté où il reste des colonnes, qui disparaît au bout ; les flèches amènent la case dans la vue
- tampons-observation-lot-1-regler.spec.js › Tampons d’observation, lot 1 — retouche : le critère voyage toujours › cocher, écrire un critère, décocher, exporter, réimporter dans un espace vide, recocher : le critère est là
- vue-simple-modeles-actuels-epingles.spec.js › « Cumulative par niveaux » : les cinq écrans de la vue simple sont ceux de la 1.252.0
- vue-simple-modeles-actuels-epingles.spec.js › « Par spécifications » : les cinq écrans de la vue simple sont ceux de la 1.252.0
- vue-simple.spec.js › Vue simple · elle ne nomme rien qui n'existe pas › novice : aucun écran atteignable ne porte un mot de la liste (« codex » dans la seule phrase qui l'introduit)

### R7. État laissé

- `main` et `origin/main` : `5f8d4b19`, inchangés. Rien n'est en ligne, Netlify n'a rien reçu.
- Branche `assemblage/1.262.0-2026-11-29` poussée, avec le commit de release `5917e6ae3` et ce rapport. Aucune branche supprimée, aucune demande de fusion fermée.
- Aucun `--no-verify`, aucun contournement de crochet. Aucun essai corrigé ni référence régénérée après le verdict.

---

## Seconde reprise (29 novembre, de 20 h 47 à 23 h 30)

Décidée par Grégoire à 20 h 47 (« on relance »). Son feu vert conditionnel tient, avec une condition changée : l'essai de la bulle de la palette, rouge aussi sur `main`, devient un échec connu. Rien de l'application ne change : le commit `94396bc19` ne touche que le texte validé, la baseline, le BACKLOG et les fichiers du build. Les sections R4, R5 et R7 ci-dessus décrivent l'état d'avant.

### S1. CHIM-1 : le texte validé suit l'écran

Le diff de `plans de travail/TEXTES-2026-10-29-standards-lot-5.md` (section 8), en entier :

```diff
@@ -95,7 +95,9 @@ L'Aide, PAN – Standards (`index.html:~10285`), aujourd'hui : « Sans aucun art
-> Sans aucun artefact, la note se calcule à partir de toutes tes productions évaluées, quels que soient leur type et leur pondération, sauf les diagnostiques et celles que tu décoches dans ta pratique, sous « Productions qui comptent dans la note ». Une évaluation terminale est facultative.
+> Sans aucun artefact, la note se calcule à partir de tes productions évaluées. Deux sortes de productions n'entrent pas dans la note : les productions diagnostiques, et les productions que tu ranges « Hors de la note » dans ta pratique, sous « Où va chaque production ». Une évaluation terminale est facultative.
+
+Provenance de la phrase de l'encadré : récrite et acceptée par Grégoire le 29 nov. 2026 (12 h 32), posée à l'écran par le lot du calcul hybride unique (`c9218f397`) ; elle remplace la phrase du 29 oct. (« …à partir de toutes tes productions évaluées, quels que soient leur type et leur pondération, sauf les diagnostiques et celles que tu décoches dans ta pratique, sous « Productions qui comptent dans la note ». »).

```

Ni `tests/integration/standards-sans-portfolio-lot-3.spec.js` ni `js/productions.js` ne sont touchés. Le spec rejoué seul sous WebKit (`--retries=0`) : 2 sur 2 verts, en 2,2 s.

**Autres textes de ce fichier lus par un essai.** Aucun qui ne s'affiche plus. Un cas à trancher, non touché : la première citation de la section 8, celle de l'Aide, dit encore « …celles que tu décoches dans ta pratique, sous « Productions qui comptent dans la note » ». L'Aide l'affiche toujours (`index.html:10367`) et `tests/unit/sentinelle-standards-sans-portfolio.test.js:977` l'y lit (`citations(8)[0]`) : l'essai est vert parce que l'écran et le texte concordent. Mais la liste que la phrase nomme est partie avec le lot du calcul, remplacée par « Où va chaque production » (ce que disent les commentaires de la même sentinelle, l. 526 et 641). **Issue : inscrire et continuer** ; ce sont des mots que l'utilisateur lit, la phrase revient à Grégoire. Je ne lui ai pas donné d'identifiant au BACKLOG : aucun symptôme vécu, et le mandat demandait une liste au rapport.

### S2. La bulle de la palette : échec connu, fiche #1336

La ligne ajoutée aux `echecsConnus` de `scripts/playwright-baseline.json` (`totalEchecsConnus` : 18 → 19) :

```
"palette-evaluation-compacte.spec.js › La palette Évaluation compacte › la bulle : toucher un nom ouvre sa description, toucher ailleurs ou un autre nom la ferme, jamais deux"
```

Et son motif, en regard (`_note20261129`) : « 29 nov. 2026 (décision de Grégoire, 20 h 47, seconde reprise de l'assemblage 1.262.0) : […] entre aux échecs CONNUS, lui seul. Motif : rouge sur main à 5f8d4b19, rejoué seul trois fois le 29 nov., aucun des trois lots de la 1.262.0 ne touche la palette. Vert au verdict du Mac de la 1.261.0 la veille, sur le même code : à mesurer à froid (#1336). Ni l'essai ni le code de la palette ne sont touchés. Il sort de la liste quand #1336 est levé. »

La fiche du BACKLOG, en tête de « A faire » : **#1336 – La bulle de la palette d'évaluation compacte ne s'ouvre pas au toucher sous WebKit ; vert au verdict de la 1.261.0, rouge le lendemain sur le même code ; à mesurer à froid.** Elle porte l'essai (l. 308, attente de la l. 314), les mesures du 29 nov., ce qui n'est pas établi et ce qu'il reste à faire à froid.

**L'identifiant.** Mesuré sur toutes les branches locales et distantes (`BACKLOG.md` et `SUIVI-BUGS.md`) : le plus haut pris est #1335 (le lot de l'échelle, fusionné ici) ; #1336 n'est nulle part. **Supposé** : #1325 à #1334, libres eux aussi, sont laissés de côté au cas où Cowork les aurait réservés à d'autres sessions, comme il l'a fait pour #1321 à #1324.

### S3. Le build repris

`node scripts/release.mjs --build-only` : la 1.262.0 garde son numéro, le build passe de `1129-1804` à `1129-2050`. Les quatre points de vérité concordent : `version.json` et `version.js` (`{"build":"1129-2050","beta":"1.262.0"}`), les deux valeurs de `js/init-inline.js` (l. 102 et 103), `js/main.js` (l. 23). Jetons anti-cache : les fichiers changés depuis la 1.261.0 avancent d'une lettre (`20261129a` → `20261129b` ; `js/echelles.js`, `b` → `c`) ; le crochet de commit les a acceptés sans retouche à la main, et la sentinelle Vitest des jetons est verte.

**Vitest entier** sur l'arbre du commit `94396bc19` : 999 fichiers, 13 376 essais, tous verts (`npm run test:unit`, 54 s). Rejoué vert par le crochet au push.

### S4. Le verdict WebKit complet — VERT

`node scripts/verifier-playwright.mjs` sous `caffeinate -i`, de 20 h 52 min 53 s à 23 h 19 min 35 s, sur `94396bc19`, lancé une fois la charge retombée à 3,4 après Vitest. Sur secteur, éveil complet tenu, aucune veille, échange au plus haut 808 Mo, pression 1 (293 relevés). **Code 0 : aucune rougeur nouvelle.** Le jeton dit : 18 échecs connus de la baseline, inchangés ; 26 specs vertes au second essai. Le script ne rend pas le compte total des essais joués.

- **Aucun essai rejoué à la main** : rien n'était rouge hors de la baseline.
- **La bulle de la palette a été VERTE AU SECOND ESSAI à ce passage**, rouge au premier. Le script le signale : « 1 spec connue verte au second essai — à passer aux intermittentes, pas à retirer ». Je n'ai rien changé à la baseline après le verdict (le mandat l'interdit, et toute retouche coûterait une passe). L'observation est versée à la fiche #1336 : l'essai est donc intermittent sur ce code, pas rouge de façon stable, ce qui s'accorde avec le vert de la 1.261.0.
- **Les 26 vertes au second essai** sont dans le journal `~/Library/Caches/labo-codex-verdict/verdict-1.262.0-94396bc1.log`. Le passage d'avant en comptait 26 aussi, pas les mêmes : je n'ai pas fait le rapprochement.

### S5. En ligne (points 8 et 10 du mandat d'origine)

- **`main`** : avancé en avance rapide de `5f8d4b19f` à `94396bc19`, poussé à 23 h 20 depuis `../labo-codex-assemblage-1.262` (`HEAD:main`), là où vit le jeton. Le crochet a rejoué Vitest vert et lu le jeton vert. Aucun `--no-verify`.
- **Netlify** : déploiement de production `6b0cf9aebf1af22af7f2e251`, publié le 29 nov. à 23 h 21 min 24 s (30 nov., 04:21:24 UTC), `commit_ref` `94396bc19`. Par son permalien, `version.json` dit 1.262.0, build `1129-2050` ; `index.html`, `styles.css`, `js/main.js`, `js/productions.js`, `js/vue-simple.js` et `js/changelog-data.js` identiques octet pour octet au commit. `https://app.codexnumeris.org` répond 302 (Cloudflare Access) : non contourné, c'est le déploiement courant du projet qui fait foi.
- **GitHub** : run `46352696150` du push, lancé à 23 h 21 min 03 s sur `94396bc19`, en cours à l'écriture de ce rapport. Verdict non lu. Le run de la 1.261.0 (`46206167535`) reste rouge sous WebKit Linux (R6).
- **Aucune branche supprimée**, aucun arbre retiré, aucune demande de fusion fermée.

### S6. Écarts et état laissé

- Le verdict a tourné en tâche de fond de la session, seul processus lancé pendant sa durée : il ne tient pas dans un appel en avant-plan. C'est un écart avec la règle « aucun shell de fond » du 13 nov.
- Ce rapport, l'ajout à la fiche #1336 et l'entrée de `RELAIS.md` partent ensuite dans un commit de documentation, sans verdict propre (aucun chemin observable).
- Reste dû : lire le verdict du run GitHub ; la phrase de l'Aide (S1) ; #1336 à froid, et le passage éventuel de l'essai aux intermittentes ; les portes terrain des trois lots, inchangées par cette reprise.
