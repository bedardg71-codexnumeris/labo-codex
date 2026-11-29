# Rapport — assemblage de la 1.262.0 (29 novembre 2026, soir)

**ARRÊTÉ : rien n'est en ligne, parce qu'un essai de `tests/integration/vue-simple-points.spec.js` est rouge au point 4 a du mandat (il attend 83, l'écran dit 80), et que le mandat interdit d'y changer une attente.**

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
