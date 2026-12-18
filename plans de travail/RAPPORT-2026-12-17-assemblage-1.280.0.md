# Rapport : verdict WebKit de la 1.280.0 — première partie (ouverture, Vitest, balayage)

17 déc. 2026, de 19 h 24 à 21 h 50 (Toronto). Mandat : `plans de travail/MANDAT-2026-12-17-assemblage-1.280.0.md`, étapes 1 à 3. Arbre `../labo-codex-1.280.0`, branche `assemblage/1.280.0-2026-12-17`, parti du sommet de lancement `e05f11ff7`.

**En une ligne** : Vitest vert ; balayage large joué à 388 bancs sur 391, sans rouge hors base ni hors délégation ; un banc retouché par la règle 18, cas 2 (`tampons-masques-bibliotheque-1216`, essai « a et b », conséquence de la PR 166) ; la garde de mémoire a arrêté le balayage sur `nous-faisons-recevoir` (36 % libre). Le verdict n'est pas commencé, rien n'est parti sur `main`. **Le Mac doit être redémarré avant le verdict.**

## 1. Ouverture (19 h 24)

- Node `v24.18.0`. `origin/main` = `51a4fe6`, sommet de `origin/assemblage/1.280.0-2026-12-17` = `e05f11ff7d` : conformes au lancement. `origin/main` est ancêtre du sommet.
- Secteur, batterie à 78 % en charge, 88 % de mémoire libre, Mac redémarré depuis 1 min (charge à 145 : attente de 4 min sous 6 avant Vitest). Chrome, Teams et Drift fermés (seul le pilote audio de Teams tourne).
- Arbre `../labo-codex-1.279.0` retiré, propre, sans `--force`.
- Arbre `../labo-codex-1.280.0`, branche locale du même nom, `npm ci` fait. `version.json` : `{"build":"1217-1920","beta":"1.280.0"}`.
- Arbre témoin `../labo-codex-1.280.0-temoin-main`, détaché sur `origin/main` (`51a4fe6`), pour rejouer un rouge sur `main`. À retirer après le verdict.

## 2. Vitest (19 h 28)

14 770 / 14 770, 1 098 fichiers, 59 s. Les bancs d'équivalence sont verts (`banc-equivalence-cumulative-2026-12-04` 109, `banc-equivalence-calcul-hybride-2026-11-28` 221, `calculs-4a-equivalence` 46, `pratiques-sans-changer-de-note-2026-12-14` 25).

## 3. Balayage large (règle 17), sous WebKit, un banc à la fois, de 19 h 32 à 21 h 40

Sous `caffeinate -i`, gardes avant chaque banc (charge ≤ 6, mémoire libre ≥ 60 %, aucun reste de Playwright), chien de garde à 420 s par banc.

**Écart de méthode, à dire** : le premier appel (19 h 32) a dépassé les dix minutes de l'outil et a fini en arrière-plan pendant environ trois minutes (le banc `tampons-observation-lot-1-regler`, 254 s). Rien d'autre n'a été lancé avant sa fin ; les appels suivants ont été bornés pour rester au premier plan.

**Liste : 391 bancs.**

| Source | Bancs |
|---|---|
| Fichiers de `tests/integration` ajoutés ou modifiés par la branche | 12 |
| Les 40 noms du mandat (hors les 12) | 217 |
| Bancs à console vide qui restent (écoutent `console` ou `pageerror`, ne tolèrent pas « Origin null… ») | 156 |
| `parcours-5-nous-faisons` et les cinq `nous-faisons-*` | 6 |

Ordre : les 12 bancs de la branche, puis les noms, puis la console vide, puis les lourds (`demo-deja-ouverte-troisieme-groupe`, `parcours-5-nous-faisons`, `nous-faisons-*`, `nous-faisons-evaluer` en dernier).

**Joués : 388 / 391**, 117 min de bancs : **1 751 essais verts, 22 verts au second essai, 12 rouges (11 de la base, 1 retouché), 41 sautés.** Restent 3 : `nous-faisons-recevoir` (coupé, § 3.5), `nous-faisons-evaluer-ce-qui-existe-1273`, `nous-faisons-evaluer`.

### 3.1 Rouges (12 essais)

| Banc | Essai | Statut |
|---|---|---|
| `aide-lot-2c-bis-1152` | la recherche trouve le profil, le report… | connu de la base |
| `palette-evaluation-compacte` | la bulle : toucher un nom… | connu de la base |
| `profil-942-lecon-manquee` | Engagement, en anonymisation | connu de la base |
| `groupe-nomme-son-cours-872b` | #872 B · deux cours portent « 00001 » | connu de la base |
| `lot-a-anonymisation-enregistre` | R5 présences par sous-groupe | connu de la base |
| `pied-de-page-et-assistance` | vue étendue, 820 et 390 px, sombre et clair (4) | connus de la base |
| `demo-deja-ouverte-troisieme-groupe` | 820 × 1180 | connu de la base |
| `grilles-sous-criteres-condense` | iPad · sous-critères · créer le premier… | intermittent de la base (note du 17 nov.) |
| `tampons-masques-bibliotheque-1216` | a et b : « Garder », avec dimensions puis viewBox seul | **hors base, vert sur `main`, règle 18 cas 2, voir § 4** |

### 3.2 Les 12 bancs de la branche

Tous verts sous WebKit, après la retouche du § 4 : `bibliotheque-deux-colonnes-1158` 10 / 10 (1 sauté), `bibliotheque-tampons-montre-tout-1-280` 3 / 3, `finitions-1.280-suppression-intervention` 2 / 2, `lot-f-gestes-hors-temoin` 3 / 3, `non-remis-fiche-1353` 3 / 3, `ortho-observer-dans-les-services` 2 / 2, `position-de-lecture-1.280` 7 / 7, `tampons-bibliotheque-ordre-alphabetique` 2 / 2, `tampons-jamais-effaces-figes-1-279` 7 / 7, `tampons-masques-bibliotheque-1216` 14 / 14 (13 / 14 avant la retouche), `tampons-observation-lot-1-regler` 25 / 25, `trackpad-deux-axes-1.280` 5 / 5.

### 3.3 Points d'attention du mandat

- (a) PR 165, position de lecture : aucun banc ne bute sur la page 1 en haut, le zoom de départ ou un recadrage. Les `annot*`, `evalu*`, `visionn*`, `travaux*`, `copie*`, `zoom*`, `barre*` sont verts hors base. `trackpad-deux-axes-1.280`, jamais joué sous WebKit : **5 / 5 du premier coup**.
- (b) PR 166, tampons : aucun banc ne cherche plus « Garder dans ma bibliothèque », « Tout garder » ni « Aussi dans ta bibliothèque ». Aucun banc ne bute sur « Retrouvés » dans un compte de tampons ou de catégories. Des trois essais rouges sous Chromium sur `main` : « b après un rechargement » et « cocher, écrire un critère » sont **verts sous WebKit** ; « a et b » est le rouge du § 4 (rejoué sur `main` : vert).
- (c) PR 167 : les bancs `1007-*` (proposition du codex avant suppression), `interv*`, `pratique*`, `non-remis*` sont verts ; aucun ne bute sur la question neuve ni sur « Un travail non remis ». `fiche-composee-2026-12-02`, « D · la page ne saute pas » compris : 7 / 7 sous WebKit.
- (d) PR 164 : aucun banc ne cherche « congé » ni le bloc « Gestion des absences ».
- (e) PR 168 : `ortho-observer-dans-les-services` 2 / 2 sous WebKit. `ortho-lot-1-dossier-seance-niveau` (820 px) : un essai vert au second essai, sur l'attente de la classe `vue-ortho` au tout début du chemin, avant tout geste d'Observer (non rejoué sur `main`, § 3.4). **Tampon retiré ou « retrouvé » dans Observer — par lecture du code, pas par un essai au navigateur** (la mémoire ne le permettait plus) : Observer, en service comme en classe, lit une seule liste (`travauxOutils.tamponsDObservation`, `js/observation-cibles.js:205`) ; cette fonction (`js/travaux-outils.js:1423`) écarte les catégories masquées et les tampons masqués de la palette, et ne lit que les catégories cochées « d'observation ». Un tampon retiré n'y entre donc pas. Un « retrouvé » vit dans la catégorie `retrouves`, retirée de la palette : il n'y entre que si cette catégorie est à la fois cochée « d'observation » et remise dans la palette. Inférence tirée de la lecture ; aucun banc ne l'affirme pour « Retrouvés ».
- (f) Icônes en masque sous `file://` : aucun rouge « Origin null… » sur les bancs à console vide ni ailleurs.

### 3.4 Verts au second essai (22)

De la base : `bareme-3-evaluer` (invariant 1, intermittent), `demo-deja-ouverte-troisieme-groupe` (1180 × 900, connu).

Hors base, déjà vus au second essai aux balayages de la 1.277, de la 1.278 ou de la 1.279 : `entree-demo-2026-11-30` (4), `carte-aide-materiel-2026-11-13` (I4), `aide-exporter-archiver-893`, `palette-evaluation-un-defilement-1214`, `palette-retroaction-compacte`, `presences-lot-d-enregistrement`, `comptes-erreurs-stock-1142`, `evaluer-868-avec-ou-sans-copie`, `temoin-enregistrement-lot-b`, `registre-longitudinal-915` (R5 lot 4).

Hors base, **vus pour la première fois ce soir, non rejoués sur `main`** (ce ne sont pas des rouges ; le jugement du verdict ne les compte pas comme des échecs, mais il les rejouera) :

| Banc | Essai | Premier essai |
|---|---|---|
| `critere-algorithmique-palette` | iPad portrait · la palette compacte… | 43,99976 px pour 44 (imprécision de mesure, précédent `liste-1174`) |
| `critere-algorithmique-dit-vrai` | #1131 · un critère algorithmique en création… | non lu |
| `etats-vides-preparer-copies` | Préparer : sans copie, le bandeau… | essai figé 240 s sur un `mousedown` de l'autocomplétion (253 s au total) |
| `exports-2026-12-01` | A — après l'export d'un seul PDF… | `window.__liberer` pas encore posé |
| `ortho-lot-1-dossier-seance-niveau` | 820 px · le chemin entier | classe `vue-ortho` pas encore posée |
| `palette-evaluation-compacte` | la bulle ne dépend pas de la préférence des aides | non lu |
| `parcours-7-lire-ta-classe` | les neuf étapes, sans grille de dépistage (1180 px, sombre) | non lu |

### 3.5 Mémoire

84 % au départ, 79 % au 50ᵉ banc, 68 % au 150ᵉ (après `evaluation-961`, 214 s, 74 → 69 %), remontée seule à 80 % au 200ᵉ, 82 % au 300ᵉ, 74 % au 350ᵉ, 70 % au 388ᵉ. `demo-deja-ouverte-troisieme-groupe` : 74 → 69 %. **`nous-faisons-recevoir` : 70 → 36 %**, coupé par le chien de garde à 420 s (pages au compresseur : 1,15 M → 2,49 M). Même coupure qu'au balayage de la 1.279 ce matin (62 → 45 %). Banc non inscrit, balayage arrêté, garde non forcée. Aucun processus Playwright ne reste. 38 % dix minutes après, sans redescente.

## 4. Délégation (règle 18) : un cas 2, aucun fichier servi ne change

**`tampons-masques-bibliotheque-1216`, « a et b : « Garder », avec dimensions puis viewBox seul »** — commit `cfd1f53c1`, un seul fichier : `tests/integration/tampons-masques-bibliotheque-1216.spec.js`.

- **Fait** : rouge deux fois sur deux sur la branche (`TypeError: Cannot read properties of null (reading 'image')`, ligne 281 : la rangée « Mécanisme » de la colonne bibliothèque est introuvable). Rejoué une fois sur `main` (`51a4fe6`) : vert.
- **Cause mesurée** : le lot 2 (PR 166) a récrit l'aide `garder` du banc, qui lit maintenant le fichier exporté au lieu de passer par « Garder dans ma bibliothèque », et qui n'ouvre donc plus la fenêtre de la bibliothèque. La dernière assertion de l'essai lit une rangée de cette fenêtre, restée fermée. Le lot n'a pas pu le voir : sous Chromium, cet essai est rouge plus haut, sur `main` aussi, et n'atteint jamais cette ligne.
- **Preuve que l'application rend ce que l'essai attend** : banc de diagnostic temporaire (retiré, jamais commité). Fenêtre fermée : aucune rangée. Fenêtre ouverte : les quatre tampons (« Créé avec dimensions », « Créé viewBox seul », « Mécanisme », « Procédé ») paraissent dans les deux colonnes, chacun avec son aperçu `data:image/png`, jamais le fichier par défaut.
- **Retouche** : l'essai ouvre lui-même la bibliothèque (`afficherBibliothequeTampons()`) avant de lire la rangée, et affirme d'abord que la rangée existe. **Précédent au dépôt** : l'essai « Dans ta palette » du même fichier ouvre la fenêtre de la même façon avant `apercuDeLaRangee`.
- **Après** : le banc entier 14 / 14 sous WebKit.
- **Sens** : aucun sens fixé par Grégoire n'est touché ; l'assertion (l'aperçu de la colonne bibliothèque montre la PNG du tampon) est gardée telle quelle. C'est le cas prévu au point (b) du mandat : la disparition de « Garder » est la seule cause.

## 5. Mise en ligne

Rien n'est parti. `origin/main` reste à `51a4fe6`. Le verdict (étape 4) n'est pas commencé.

## 6. Reprise (verdict, étape 4)

1. **Redémarrer le Mac**, secteur, Chrome, Teams et Drift fermés ; attendre la charge sous 6 (environ 4 min).
2. `git fetch` ; le sommet de `origin/assemblage/1.280.0-2026-12-17` est celui de ce rapport (donné au fil). L'arbre `../labo-codex-1.280.0` est en place, `npm ci` fait.
3. Verdict : `LABO_RACINE=../labo-codex-1.280.0`, un demi-morceau à la fois, au premier plan, par la commande directe (`node verdict-pas-a-pas.mjs <racine> jouer <morceau> 20 <a|b>`) pour les demi-morceaux longs. Celui qui porte `nous-faisons-recevoir` coûte de 17 à 34 points de mémoire selon l'heure : le jouer tard, `nous-faisons-evaluer` en dernier. Les trois bancs non joués au balayage (`nous-faisons-recevoir`, `nous-faisons-evaluer-ce-qui-existe-1273`, `nous-faisons-evaluer`) seront jugés là.
4. Base attendue : les 22 rouges de la 1.279. Les sept verts au second essai neufs du § 3.4 sont à regarder s'ils rougissent.
5. Outils et relevés de cette session : `~/Library/Caches/labo-codex-verdict/assemblage-1.280.0/` (`balayage.tsv`, `journaux/`, `1216-avant-retouche.log`, `main-1216-a-et-b.log`, `bilan.mjs`).
6. Après le verdict : retirer `../labo-codex-1.280.0-temoin-main`.

---

# SECONDE PARTIE, 17 déc. 2026, de 21 h 49 à 23 h 05 (Toronto) : verdict ARRÊTÉ à 12 demi-morceaux sur 40, un rouge hors base et hors délégation. Rien n'est parti.

**En une ligne** : au demi-morceau 6b, `ortho-parcours-ouvrir-ton-service` (1180 × 690) est rouge deux fois sur deux, hors base ; le même demi-morceau rejoué une fois sur `main` le rend vert ; rejoué sur la branche hors de l'outil du verdict, il est vert aussi. Règle 18, cas 3 : arrêt. `origin/main` reste à `51a4fe6`, rien n'est en ligne.

## V1. Reprise (21 h 49)

Mac redémarré (charge à 206, 4 min d'attente sous 6), secteur, 89 % de mémoire libre, Node `v24.18.0`. `origin/main` = `51a4fe6`, `origin/assemblage/1.280.0-2026-12-17` = `84bebe23d` = HEAD de l'arbre : conformes.

## V2. Verdict sous WebKit, de 21 h 54 à 22 h 38 : 12 demi-morceaux reçus (1a à 6b)

Un à la fois, au premier plan, sous `caffeinate -i`, par la commande directe, gardes vérifiées avant chacun. Mémoire libre de 89 à 83 %.

| Demi-morceau | Durée | Résultat |
|---|---|---|
| 1a, 1b, 2a, 2b, 3b, 4a, 4b, 5a | 141 à 288 s | verts |
| 3a | 152 s | 1 rouge connu (`lot-a-anonymisation-enregistre`, R5) ; 1 second essai intermittent de la base (`texte-troue-badges-dans-la-phrase`) |
| 5b | 211 s | 1 rouge connu (`profil-942-lecon-manquee`) |
| 6a | 278 s | 1 rouge connu (`groupe-nomme-son-cours-872b`) |
| 6b | 393 s | 2 rouges connus (`je-regarde-commentaires`, les deux formats) ; **1 rouge hors base** (ci-dessous) |

## V3. Le rouge : `ortho-parcours-ouvrir-ton-service`, « Parcours de l'orthopédagogie — 1180 × 690 (iPad couché, barres du navigateur) › depuis un espace vide : dix bulles… »

- **Erreur, la même aux deux essais** : `le contrôle que désigne « Une intervention » est hors de l'écran` (ligne 131, appelée de la ligne 287 : après le clic sur « Ajouter une intervention », le contrôle que la bulle 6 entoure n'est pas dans l'écran de 690 px de haut).
- **Pas à la base** (`scripts/playwright-baseline.json` ne porte aucune clé de ce banc).
- **Mesures** (toutes sous WebKit, ce soir) :

| Où | Comment | Résultat de cet essai |
|---|---|---|
| Branche, balayage (20 h 39) | le banc seul | vert (5 / 5 au banc) |
| Branche, verdict 6b (22 h 35) | dans le demi-morceau | **rouge, 2 essais sur 2** |
| Branche (22 h 41) | l'essai seul, trois fois, sans second essai | vert 3 / 3 |
| `main` (`51a4fe6`), le rejeu que le mandat demande | les 12 bancs de 6b, même ordre | **vert** |
| Branche (22 h 55) | les 12 bancs de 6b, même ordre, hors de l'outil du verdict | vert |

- **Lecture** — fait : l'essai est rouge une fois sur quatre passages de la branche, vert au seul passage de `main`. Inférence : c'est un rouge intermittent, pas un rouge franc ; un seul passage vert sur `main` ne dit pas que `main` en est exempt. Aucun rapport d'assemblage antérieur ne note cette erreur-là sur ce banc (les rouges du 7 et du 8 déc. portaient sur d'autres lignes et d'autres formats).
- **Ce que la branche change près de là** : la PR 168 touche `js/orthopedagogie/vue-orthopedagogie.js` (+108), `js/orthopedagogie/dossiers-service.js` et `css/orthopedagogie.css` (+32), et son lot n'a joué que Chromium à 1180 et 820 px. Je n'ai pas établi de lien de cause : c'est une proximité, pas une preuve.
- **Règle 18** : cas 1 non (pas mesuré rouge sur `main`), cas 2 non (aucune retouche de banc dont la cause soit établie), donc **cas 3 : arrêt**. Le demi-morceau 6b est jugé rouge par l'outil, qui refuse de le rejouer ; je ne l'ai pas contourné. Les deux rejeux de 6b sont des passages Playwright ordinaires, hors de l'état du verdict.

## V4. État laissé

- État du verdict : sommet `84bebe23d`, 12 passages reçus sur 40, dans `~/Library/Caches/labo-codex-verdict/pw-morceaux/`. Un jugement sur ce sommet serait rouge.
- Les sept verts au second essai neufs du § 3.4 : deux sont dans les demi-morceaux joués. `critere-algorithmique-palette` (3b) est de nouveau vert au second essai ; `exports-2026-12-01` (4b) est vert du premier coup. Les cinq autres (10a, 12b, 19b, 20a) n'ont pas été joués. Autres verts au second essai hors base dans 1a à 6b : `carte-aide-materiel-2026-11-13` (I4, 1a, déjà vu), `ortho-menu-vue-orthopedagogie` (retouches D, 1180 px, 4b) et `pratique-std-voyage` (5a), ces deux-là neufs.
- Mémoire : 83 % à la fin de 6b, 78 % après le rejeu sur `main`, **64 %** après le rejeu sur la branche (`je-regarde-commentaires` pèse). Un redémarrage est à prévoir avant toute reprise.
- Arbre témoin `../labo-codex-1.280.0-temoin-main` laissé en place (il sert encore).
- Journaux : `~/Library/Caches/labo-codex-verdict/assemblage-1.280.0/` (`main-6b.log`, `branche-6b.log`, `ortho-parcours-branche.log`, `tmp-6b/r.json`).

## V5. Recommandation (la décision revient à Grégoire)

Deux voies, la première d'abord parce qu'elle se mesure :

1. **Mesurer le taux des deux côtés** (Mac redémarré) : l'essai à 1180 × 690 dans son demi-morceau, par exemple cinq passages de `je-regarde-commentaires` + `ortho-parcours-ouvrir-ton-service` sur la branche, puis cinq sur `main`. Rouge sur `main` à un taux comparable : cas 1, l'essai entre aux intermittentes de la base avec sa mesure et une fiche au BACKLOG, le sommet change et le verdict repart de zéro. Jamais rouge sur `main` et de nouveau rouge sur la branche : c'est un effet de la 1.280, voie 2.
2. **Lire la cause** dans la PR 168 : ce qui, à 690 px de haut, peut laisser « Ajouter une intervention » ou le formulaire « Nouvelle intervention » sous le bas de l'écran quand la bulle 6 le désigne. Correctif dans le lot, puis verdict de zéro.

Dans les deux cas le verdict complet est à refaire : comptez environ 2 h 45 après un redémarrage.

---

# REPRISE du 18 déc. 2026, 2 h 20 (Toronto) : mesure du rouge de 6b, puis verdict depuis le début

## R1. Ouverture

Mac redémarré (charge à 199, attente sous 6), secteur, 88 % de mémoire libre, Node `v24.18.0`. `origin/main` = `51a4fe6`, `origin/assemblage/1.280.0-2026-12-17` = `c107012ad` : conformes.

## R2. Mesure de `ortho-parcours-ouvrir-ton-service` (1180 × 690), de 2 h 24 à 3 h 02

Les douze bancs du demi-morceau 6b, dans l'ordre et par la commande de l'outil du verdict (`caffeinate -d -i -s npx playwright test <12 filtres>`, rapport en liste au lieu du blob), en alternant la branche et `main` (`51a4fe6`, arbre témoin). **Écart nommé** : je n'ai pas lancé `verdict-pas-a-pas.mjs jouer 6 20 b` lui-même. Sur `main`, son plan range d'autres bancs en 6b (cinq bancs de moins au dépôt), et il aurait remis l'état du verdict à zéro à chaque alternance ; la même liste jouée par la même commande mesure la même chose.

| Passage | Branche | `main` |
|---|---|---|
| 1 | vert (2 h 30) | vert (2 h 36) |
| 2 | vert (2 h 43) | vert (2 h 49) |
| 3 | vert (2 h 55) | **rouge au premier essai, vert à la reprise** (3 h 02) |

L'erreur sur `main` est la même, mot pour mot : « le contrôle que désigne « Une intervention » est hors de l'écran ». Mesure arrêtée là, à trois passages de chaque côté au lieu de cinq : le critère (« `main` rougit au moins une fois ») était atteint, et chaque passage de plus coûtait six minutes et de la mémoire avant un verdict de près de trois heures.

**Taux, tous passages confondus, dans le demi-morceau** : branche 1 sur 5 (rouge aux deux essais, le 17 déc.), `main` 1 sur 4 (rouge au premier essai seulement). Seul, l'essai est vert 4 fois sur 4 sur la branche.

**Conclusion** — fait : `main` rend le même rouge sans aucun fichier de la 1.280. Règle 18, **cas 1** : l'essai entre aux intermittentes de la base (`scripts/playwright-baseline.json`, `_note20261218`) et au BACKLOG (**#1357**). Réserve : sur `main` la reprise a suffi, sur la branche les deux essais étaient rouges ; avec un passage rouge de chaque côté, on ne peut pas dire que les taux diffèrent.

## R3. Verdict complet sous WebKit sur `cd23140b4`, de 3 h 07 à 5 h 46

40 demi-morceaux sur 40, un à la fois, au premier plan, sous `caffeinate`, par la commande directe, gardes vérifiées avant chacun. Aucun demi-morceau coupé ; le plus long, 11a, 467 s. Mémoire libre à 82-84 % du début à la fin. Les trois lourds joués en dernier (11a, 18a avec `nous-faisons-recevoir` 380 s, 16a avec `nous-faisons-evaluer` 349 s).

---

# FINAL, 18 déc. 2026, 5 h 55 (Toronto) : verdict WebKit VERT sur `cd23140b4`, 1.280.0 sur `main` et en ligne

## F1. Jugement de l'outil

Code 0. **2 266 essais en 20 morceaux : 2 219 verts, 25 au second essai, 22 rouges (22 connus), 0 neuf, 67 sautés.** Jeton écrit pour `cd23140b4`.

Rouges (22, tous à `echecsConnus`, les mêmes qu'à la 1.279) : `accueil-epure` (pied de page), `aide-lot-2c-bis-1152`, `demo-deja-ouverte-troisieme-groupe` (2), `groupe-nomme-son-cours-872b`, `je-regarde-commentaires` (2), `je-regarde-lire-ta-classe` (2), `je-regarde-recevoir` (2), `lot-a-anonymisation-enregistre`, `nous-faisons-recevoir` (2), `palette-evaluation-compacte`, `parcours-8-commentaires`, `perspective-coins`, `pied-de-page-et-assistance` (4), `profil-942-lecon-manquee`.

`ortho-parcours-ouvrir-ton-service` (#1357) : vert du premier coup au demi-morceau 6b, cette fois.

## F2. Verts au second essai (25)

De la base : `grilles-sous-criteres-condense`, `palette-evaluation-compacte` (la bulle d'aide générale du nom), `texte-troue-badges-dans-la-phrase`.

Hors base, non rejoués sur `main` ; le jugement ne les compte pas comme des échecs : `aide-exporter-archiver-893`, `carte-aide-materiel-2026-11-13` (I4, les deux formats), `comptes-erreurs-stock-1142` (2), `copie-demo-bibliotheque-31-oct`, `critere-algorithmique-dit-vrai`, `entree-demo-2026-11-30` (4), `etats-vides-preparer-copies`, `evaluation-lot-2026-11-27` (« Exporter pour Léa, une seule évaluation prête » ; ce n'est pas l'essai « Balance des blancs » de la base), `evaluer-868-avec-ou-sans-copie`, `exports-2026-12-01`, `nous-faisons-evaluer-2026-11-20` (1180 × 820, « Partir d'un modèle »), `palette-evaluation-un-defilement-1214`, `palette-retroaction-compacte`, `parcours-fleches-2026-11-10`, `presences-lot-d-enregistrement`, `registre-longitudinal-915`, `texte-troue-reperes-enonces`.

Des sept neufs du § 3.4 : `critere-algorithmique-dit-vrai`, `etats-vides-preparer-copies` et `exports-2026-12-01` repassent au second essai ; `critere-algorithmique-palette`, `ortho-lot-1-dossier-seance-niveau`, `palette-evaluation-compacte` (« la bulle ne dépend pas… ») et `parcours-7-lire-ta-classe` sont verts du premier coup.

## F3. Mise en ligne (5 h 48)

- `git push origin assemblage/1.280.0-2026-12-17:main`, en rapide, sans force : `51a4fe6f3..cd23140b4`.
- Netlify : déploiement `6b250f7f2ee57c31d236ca6d`, production, `commit_ref` `cd23140b4`, prêt à 5 h 48. `version.json` servi par son permalien : `{"build":"1217-1920","beta":"1.280.0"}`. Six fichiers servis comparés au commit, identiques : `js/changelog-data.js`, `js/travaux-visionneuse.js`, `js/tampons-bibliotheque.js`, `js/observation-cibles.js`, `js/interventions.js`, `index.html`.
- Demandes 164 à 168 : GitHub les marque toutes fusionnées ; rien à commenter ni à fermer.

## F4. Ce qui reste

- **#1357** : à regarder sur iPad couché avant tout correctif.
- Observer et les tampons retirés ou « retrouvés » : lecture du code seulement (§ 3.3 e).
- Arbre témoin `../labo-codex-1.280.0-temoin-main` retiré. L'arbre `../labo-codex-1.280.0` reste, à retirer à la prochaine ouverture.
