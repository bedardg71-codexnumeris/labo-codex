# Rapport : verdict WebKit de la 1.281.0 — première partie (ouverture, Vitest, balayage)

Écrit le 20 déc. 2026 à 12 h 30 (Toronto) par la session du Mac. Mandat : `plans de travail/MANDAT-2026-12-20-assemblage-1.281.0.md`, étapes 1 à 3 seulement.

**En une ligne** : Vitest vert ; balayage joué à 175 bancs sur 175 sous WebKit ; 5 essais rouges, dont 3 de la base et 2 neufs dans le banc du lot A (#1313), levés par une retouche du banc seul (règle 18, cas 2) ; aucun fichier servi ne change. Le verdict n'est pas commencé, rien n'est parti sur `main`. **Arrêt ici, pour deux raisons : Grégoire redémarre le Mac avant le verdict, et la mémoire libre est à 53 %, sous la garde (60 %).**

## 1. Ouverture (11 h 04)

| Point | Attendu | Mesuré |
|---|---|---|
| `node -v` | ≥ 22.12 | v24.18.0 |
| `origin/main` | `a5f8f8c` | `a5f8f8c4c` |
| Sommet de `origin/assemblage/1.281.0-2026-12-20` | `8e0a92c` | `8e0a92c9e` |
| `main` ancêtre de la branche | oui | oui |
| `version.json` | 1.281.0 | 1.281.0, build 1220-1036 |
| Mémoire libre | — | 88 % |
| Alimentation | secteur | secteur (batterie à 83 %) |
| Chrome, Teams | fermés | fermés (seul le pilote audio de Teams tourne) |
| Drift | fermé | **`Drift.appex` tourne (7 % d'un cœur à 11 h 11)** : c'est une extension du système, pas une application que j'ai lancée ; je ne l'ai pas arrêtée |

Le Mac sortait du redémarrage : charge à 150 à 11 h 04, retombée sous 6 à 11 h 11. Le balayage n'a commencé qu'à ce moment.

Arbre à part `../labo-codex-1.281.0`, branche locale `assemblage/1.281.0-2026-12-20` ; `npm ci` dans `tests/`.

## 2. Vitest entier (11 h 04 à 11 h 05)

Depuis `tests/`, sous `caffeinate -i` : **1 102 fichiers, 14 822 essais verts sur 14 822**, 52 s. Même compte que dans le nuage.

## 3. Balayage (règle 17), sous WebKit, un banc à la fois, de 11 h 11 à 12 h 17

Au premier plan, sous `caffeinate -i`, gardes avant chaque banc (charge ≤ 6, mémoire libre ≥ 60 %, aucun reste de Playwright), chien de garde à 420 s par banc. Aucune garde refusée pendant le tour, aucun banc coupé.

Bancs de `tests/integration` dont le nom contient l'un des 23 mots du mandat : **175 bancs sur 508, 175 joués**.

**875 essais verts, 5 rouges (3 de la base, 2 neufs), 15 verts au second essai, 38 sautés ; 64 minutes de bancs.**

### 3.1 Rouges de la base : 3

Tous trois inscrits à `echecsConnus` de `scripts/playwright-baseline.json`, parmi les 22 rouges de la 1.280.1. Non rejoués sur `main` : ce sont des rouges de la base, pas des rouges à départager.

- `lot-a-anonymisation-enregistre`, « R5 présences par sous-groupe » ;
- `palette-evaluation-compacte`, « la bulle : toucher un nom ouvre sa description » ;
- `parcours-8-commentaires-2026-11-09`, « 820 px : aucun avis ne couvre la bulle ».

`demo-deja-ouverte-troisieme-groupe` (rouge de la base) : vert à 1180 × 900, vert au second essai à 820 × 1180.

### 3.2 Rouges neufs : 2, dans le banc du lot A — retouche du banc seul (§ 4)

`codex-1281-lot-a-demo-et-ouverture`, les deux essais de #1313 (« un second fichier par-dessus un premier » et « ouverture incomplète ») : rouges deux fois sur deux, sur la même ligne, **avant tout geste de l'application** : `Error: IndexedDB transaction error` au premier `travauxStockage.stockerBlob` de la mise en place du banc. Ce banc est neuf (PR 179) : il n'existe pas sur `main`, rien à y rejouer. Son en-tête disait lui-même « ce que ce banc ne juge pas : WebKit, dû au verdict du Mac ».

### 3.3 Verts au second essai : 15

Dans le banc du lot A (neuf) :

- **les trois essais de #1312 qui comparent un relevé d'avant** (« annuler à la garde laisse la démo intacte », « la fenêtre compare l'espace réel », « annuler à la fenêtre des choix ») : rouges au premier essai et verts au second, **aux deux passages** (balayage, puis rejeu du § 4). La cause est la même les six fois : `demo_indicesPatternsRaI` (un indice calculé de la démo) s'écrit après que `releveStable` a jugé le relevé stable ; le banc voit donc « quelque chose a bougé ». Aucun autre écart. C'est le banc qui mesure trop tôt, pas la démo qui change à l'annulation. **Pas retouché** : la garde de mémoire était tombée, je ne pouvais plus prouver un remède. Voir § 5, point 4.

Dans les bancs que les lots touchent :

- `tableau-notation-note-chiffree-2026-12-20` (neuf, PR 176), « avec un long groupe, l'en-tête des colonnes reste au haut du cadre » : au premier essai, « trente personnes : le cadre défile lui-même » rend faux ; vert au second.
- `tableau-de-notation-1`, « un titre de colonne ne se tronque jamais » à 820 px : vert au second essai. La PR 176 touche `tableau-notation.css`. Pas vu aux balayages précédents (ce banc n'y était pas).

Déjà vus aux versions d'avant, hors des lots : `entree-demo-2026-11-30` (4), `aide-exporter-archiver-893`, `palette-evaluation-un-defilement-1214`, `palette-retroaction-compacte`, `parcours-fleches-2026-11-10` (zoom au pincement), `demo-deja-ouverte-troisieme-groupe` (820 × 1180, base).

`ortho-parcours-ouvrir-ton-service` : vert au second essai à **1093 × 614** (« le contrôle que désigne "Une intervention" est hors de l'écran »). L'intermittent inscrit à la base (#1357) est celui de 1180 × 690, vert du premier coup cette fois. Même essai, même symptôme, autre taille d'écran.

### 3.4 Points d'attention du mandat

- (a) PR 179, la démo quittée d'office : aucun banc ancien ne rougit pour avoir attendu la démo intacte après une ouverture ou une fusion. `menu-demo`, `demo-par-standards`, `demo-depuis-la-vue-ortho`, `t3-retirer-les-copies-du-demo`, `copie-demo-bibliotheque-31-oct`, les `codex-1012-*`, `codex-1186-fenetre-de-fusion`, `codex-1182-fusion-copie-par-copie` : verts du premier coup. Aucun cas 2 de ce chef.
- (b) PR 181, le départ de flèche reculé : `bulle-fixe-2026-11-19` 2 / 2, `bulle-et-bandeau-2026-11-23` 9 / 9, comme sur `main`. `parcours-fleches` : 8 verts, 1 au second essai (zoom au pincement, déjà vu), aucune géométrie de flèche à retoucher.
- (c) PR 176, le cadre du tableau qui défile lui-même : aucun banc rouge pour avoir fait défiler la fenêtre. Deux verts au second essai (§ 3.3).
- (d) PR 177, noms scouts : `noms-demo-totems-29-oct`, les trois `anonymisation-*`, `import-anonymisation-1221`, `visionneuse-anonymisation-garde-la-copie-1122` : verts du premier coup. Aucun banc n'attendait un nom scout précis. Le rouge de `lot-a-anonymisation-enregistre` est celui de la base.
- (e) Rouges connus : § 3.1.

### 3.5 Mémoire

85 % au départ, 84 % au 50ᵉ banc, 73 → 70 % après le banc du lot A et `demo-deja-ouverte`, 67 % vers le 125ᵉ, 61 % après `parcours-8-commentaires`, 60 % à la fin du tour (creux à 56 % juste après `tableau-notation-note-chiffree`). **Après le rejeu complet du banc du lot A (§ 4) : 53 %, et elle n'est pas remontée en une minute, sans aucun reste de Playwright.** La garde n'a pas été forcée : plus aucun banc n'a été lancé.

## 4. Délégation (règle 18) : un cas 2

**Banc retouché** : `tests/integration/codex-1281-lot-a-demo-et-ouverture.spec.js`, lui seul. Aucun fichier servi ne change.

- **Le remède** : sous WebKit seulement, les images des deux essais de #1313 vivent dans le sessionStorage (`magasinDeCopiesDuBanc`), au lieu du vrai magasin IndexedDB que le WebKit éphémère de Playwright refuse. Le chemin `travauxStockage` et la purge de `js/codex.js` restent les vrais.
- **Le précédent** : la fonction est celle de `parcours-4-recevoir-et-rendre-2026-11-09.spec.js`, déjà recopiée à l'identique dans `etats-vides-preparer-copies.spec.js` ; 28 autres bancs du dépôt portent la même note (« WebKit éphémère refuse un Blob dans IndexedDB »).
- **Aucun sens fixé par Grégoire n'est touché** : les attentes des essais sont inchangées, seul l'endroit où le banc range ses images change. L'en-tête du banc dit ce qu'il ne juge plus : le vrai magasin de Safari et de l'iPad.
- **La preuve** : les deux essais de #1313 verts (2 / 2, 12 s). **Épreuve de casse** : avec un `deleteBlob` du magasin qui ne retire rien, l'essai « un second fichier par-dessus un premier » rougit sur « l'image que rien ne cite est retirée » (`FT_residu` reste) ; remis en place, il reverdit. Le magasin du banc est donc bien celui que la purge interroge.
- **Rejeu du banc entier** après la retouche : 0 rouge, 5 verts, 4 verts au second essai (les trois de #1312 du § 3.3, et « ouverture incomplète » dont le premier essai a buté dans le harnais commun, `peuplerUnTrimestreReel`, sur la création du cours en 5 s : rien à voir avec le magasin).

## 5. Pour la reprise (verdict, étape 4)

1. Mac redémarré, sur secteur, Chrome, Teams et Drift fermés.
2. Sommet : celui de ce rapport sur `assemblage/1.281.0-2026-12-20` (ce fichier et le banc retouché s'ajoutent à `8e0a92c`).
3. Arbre `../labo-codex-1.281.0` déjà prêt (`npm ci` fait).
4. **Le risque du verdict, nommé** : les trois essais de #1312 passent au second essai, mais leur premier essai rougit à tous les coups. Si un second essai rougit aussi, le verdict s'arrête sur un banc neuf. Le remède probable est dans le banc seul (attendre que `demo_indicesPatternsRaI` soit écrit avant de prendre le relevé d'avant) : c'est une inférence, pas une mesure ; à prouver par un passage du banc, mémoire revenue, avant ou au début du verdict.
5. Base attendue : les 22 rouges de la 1.280.1, `ortho-parcours-ouvrir-ton-service` en intermittent (à 1180 × 690 à la base ; vu à 1093 × 614 ici).
6. Relevés de cette session : `~/Library/Caches/labo-codex-verdict/assemblage-1.281.0/` (`balayage.tsv`, `journaux/`, `bilan.mjs`).

---

# Seconde partie : verdict WebKit sur `ca6ada598`, de 14 h 15 à 17 h 00 (Toronto)

**En une ligne** : verdict **vert**, code 0 : 2 284 essais en 20 morceaux joués par demies, 2 229 verts, 32 au second essai, 23 rouges (23 connus), 67 sautés, aucun rouge neuf. Trois retouches de bancs seuls (règle 18, cas 2), aucun fichier servi changé depuis la release. Le verdict a été repris de zéro une fois, sur un sommet changé par une retouche.

## V1. Reprise (12 h 35)

Mac redémarré, sur secteur, mémoire libre à 90 %, sommet `f21951c17` conforme, `origin/main` à `a5f8f8c4c`. Charge à 199 à la sortie du redémarrage, sous 6 à 12 h 39. `Drift.appex` tourne toujours (extension du système, pas arrêtée).

## V2. Avant le verdict : les trois essais de #1312 durcis (cas 2, sommet `36fa9374f`)

`codex-1281-lot-a-demo-et-ouverture.spec.js`, `releveStable` : le banc attend que `demo_indicesPatternsRaI` soit écrit avant de juger le relevé stable. Cause mesurée : l'aperçu du tableau de bord écrit cet indice après que deux relevés à 500 ms se sont trouvés égaux.

- **Preuve** : banc entier rejoué, les trois essais de #1312 verts au premier essai (ils rougissaient au premier essai aux deux passages d'avant).
- **Épreuve de casse** : l'attente retirée, « annuler à la garde laisse la démo intacte » rougit sur `demo_indicesPatternsRaI : ∅ → …` ; remise, il reverdit.
- **Reste, nommé** : dans ce banc, un essai bute parfois au premier essai dans le harnais commun (`peuplerUnTrimestreReel`, la création du cours n'arrive pas en 5 s), puis verdit. Vu trois fois (« ouverture incomplète » deux fois, « annuler à la garde » au verdict). Pas un rouge ; pas retouché.

## V3. Premier passage, sur `36fa9374f`, de 12 h 43 à 14 h 11 : arrêté au 21ᵉ demi-morceau

21 demi-morceaux joués sur 40 ; 13 rouges, tous à `echecsConnus`. Puis, en 11b, **un rouge hors base** : `emojis-et-syntheses-papier.spec.js`, « #1244 · un emoji devient un tampon », assertion « sa vignette garde ses couleurs », rouge aux deux essais.

**Cause, lue au code puis prouvée** : la PR 172 peint le dessin de la légende à 256 px de grand côté (`tamponEnDataURL`, `js/synthese-retroaction-data.js`), c'est son objet. Le banc comparait encore la vignette à un témoin peint à sa taille propre. La PR 172 n'a retouché aucun banc. Ce banc n'était pas dans le balayage : son nom ne porte aucun des 23 mots.

**Retouche du banc seul (cas 2, sommet `ca6ada598`)** : le témoin sans teinte est peint à 256 px de grand côté, comme le produit. Banc rejoué : 3 / 3 verts. La vignette de la synthèse est donc, octet pour octet, le dessin non repeint à la nouvelle taille : les couleurs sont gardées, seul le témoin du banc était périmé. L'épreuve de casse est le rouge lui-même (témoin à l'ancienne taille : rouge deux fois sur deux).

**Ce que j'ai décidé seul, dit à Grégoire à 14 h 15** : classer ce rouge en cas 2, par analogie avec les points (a) à (d) du mandat (un banc qui attendait l'état d'avant un changement voulu). Le mandat ne nomme pas ce cas pour la PR 172. **Pas rejoué sur `main`** : la cause est dans un fichier du lot, il y serait vert ; le rejouer n'aurait rien départagé. Aucune objection reçue avant la fin du verdict.

Le sommet ayant changé, l'outil du verdict est reparti de zéro (permis par la règle 18). Son refus n'a pas été contourné.

## V4. Le verdict, sur `ca6ada598` : 40 demi-morceaux

Un à la fois, sous `caffeinate`, gardes vérifiées avant chacun (charge ≤ 6, mémoire libre ≥ 60 %, aucun reste). Ordre : d'abord les 19 demi-morceaux que le premier passage n'avait pas vus, puis les 21 autres. Aucune garde refusée, aucun demi-morceau coupé. 9 617 s de bancs ; les plus longs : 1a (644 s), 10a (577 s), 13a (539 s).

**Écart nommé** : deux demi-morceaux ont dépassé les 10 minutes qu'un appel de la session peut durer (9a au premier passage, 637 s ; 1a au second, 644 s). L'appel les a détachés au lieu de les couper ; ils ont fini seuls, code 0, et je n'ai rien lancé d'autre avant leur fin. Ce n'est pas le « premier plan » strict du mandat.

Mémoire libre : 85 % au départ, 82 % à mi-course, 72 à 74 % à la fin.

## V5. Rouges : 23, tous connus

`accueil-epure` (pied de page), `aide-lot-2c-bis-1152`, `demo-deja-ouverte-troisieme-groupe` (2), `groupe-nomme-son-cours-872b`, `je-regarde-commentaires` (2), `je-regarde-lire-ta-classe` (2), `je-regarde-recevoir` (2), `lot-a-anonymisation-enregistre`, `nous-faisons-recevoir` (2), `palette-evaluation-compacte`, `parcours-8-commentaires`, `perspective-coins` (A2), `pied-de-page-et-assistance` (4), `profil-942-lecon-manquee` : 22, à `echecsConnus`.

`pratique-restee-en-denotation-2026-12-04` : rouge aux deux essais, inscrit aux **intermittents de la base** (verte au premier passage, à 12 h 5x).

L'outil signale deux essais de la base **verts cette fois** (`reparees`) : `carte-aide-materiel` I1 à 1180 × 820, `nous-faisons-evaluer` à 1180 × 820. Je n'ai pas touché à la base : un passage vert ne dit pas qu'ils sont réparés.

## V6. Verts au second essai : 32 (aucun n'est un rouge)

Dans les bancs des lots : `codex-1281-lot-a-demo-et-ouverture`, « annuler à la garde » (le harnais, § V2) ; `lot-i-bis-la-case-ouvre-un-codex` (4), déjà vu au verdict de la 1.280.1 ; `palette-evaluation-un-defilement-1214`, `palette-retroaction-compacte`, `parcours-fleches` (zoom au pincement), déjà vus. Les deux bancs du tableau de notation, verts au second essai au balayage, sont **verts du premier coup** au verdict ; `ortho-parcours-ouvrir-ton-service` aussi, à toutes les tailles.

Les autres : `entree-demo` (4), `temoin-enregistrement-lot-b` (3), `carte-aide-materiel` I4 (2), `ortho-menu-vue-orthopedagogie` (2), `parcours-5-monter-ton-cours` (2), `aide-exporter-archiver-893`, `bareme-3-evaluer` (intermittent de la base), `grilles-sous-criteres-condense` (intermittent de la base), `comptes-erreurs-stock-1142`, `copie-demo-bibliotheque-31-oct`, `cours-actif-hors-bibliotheque-916`, `etats-vides-preparer-copies`, `evaluation-lot-2026-11-27`, `evaluer-868-avec-ou-sans-copie`, `exports-2026-12-01`, `palette-evaluation-compacte` (préférence des aides), `presences-lot-d-enregistrement`, `registre-longitudinal-915`, `texte-troue-reperes-enonces`.

## V7. Délégation (règle 18) : trois cas 2, aucun cas 1, aucun cas 3

| Banc | Retouche | Preuve | Sommet |
|---|---|---|---|
| `codex-1281-lot-a-demo-et-ouverture` (#1313) | magasin de copies du parcours 4, sous WebKit | 2 / 2 verts ; casse : `deleteBlob` inerte → rouge | `f21951c17` |
| `codex-1281-lot-a-demo-et-ouverture` (#1312) | le relevé attend l'indice de la démo | 3 verts au premier essai ; casse : attente retirée → rouge | `36fa9374f` |
| `emojis-et-syntheses-papier` (#1244) | témoin peint à 256 px, comme la PR 172 | 3 / 3 verts ; casse : le rouge du premier passage | `ca6ada598` |

Aucun fichier servi ne change : `git diff 8e0a92c ca6ada598 --stat` ne porte que ces deux bancs et ce rapport.

## V8. Ce que le verdict ne dit pas

- **Le pari de la PR 172** (le dessin minuscule dans le PDF exporté sur iPad) n'est jugé par aucun banc : le défaut n'a été vu que sur un iPad réel. À voir sur l'iPad.
- **« Ferme cet onglet » au toucher à côté** (iPad) : jugé par Vitest seulement, comme à la 1.280.1.
- **Le vrai magasin de copies de Safari** n'est pas celui des deux essais de #1313 (sessionStorage au banc) : la purge d'office retire bien ce que le banc lui présente, mais IndexedDB de Safari n'est pas éprouvé ici.
- Les essais du harnais `peuplerUnTrimestreReel` qui butent au premier essai (§ V2) : à regarder s'ils rougissent un jour aux deux essais.

---

# FINAL, 20 déc. 2026, 17 h 10 (Toronto) : verdict WebKit VERT sur `ca6ada598`, 1.281.0 sur `main` et en ligne

- **Verdict** : code 0 ; 2 284 essais, 2 229 verts, 32 au second essai, 23 rouges tous connus (22 à `echecsConnus`, 1 aux intermittents de la base), 0 neuf, 67 sautés. Trois retouches de bancs seuls (règle 18, cas 2 ; § V7).
- **`main`** : avancé en rapide de `a5f8f8c4c` à `7c1f27e67` (17 h 03), jamais de force ; puis ce FINAL, le BACKLOG et le RELAIS.
- **En ligne** : Netlify `6b2850c4898477eb30fbc4e5`, production, `commit_ref` `7c1f27e67`, publié à 17 h 04 ; `version.json` servi : 1.281.0 (build 1220-1036) ; cinq fichiers servis comparés au commit, identiques (`js/codex.js`, `js/synthese-retroaction-data.js`, `js/tableau-notation.js`, `index.html`, `js/changelog-data.js`). `app.codexnumeris.org` est derrière Cloudflare Access : lu par le permalien du déploiement.
- **BACKLOG** : #1312, #1313, #1314 et #1308 cochés (PR 179).
- **Reste** : § V8 (le pari de la PR 172 et « Ferme cet onglet » à voir sur un iPad réel) ; le classement du rouge #1244 en cas 2, décidé seul et dit à Grégoire à 14 h 15 (§ V3) : à corriger s'il le lit autrement.
