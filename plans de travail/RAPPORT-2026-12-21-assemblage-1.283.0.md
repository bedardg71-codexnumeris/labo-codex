# Rapport : assemblage de la 1.283.0 — ouverture, Vitest, balayage WebKit

Écrit le 21 déc. 2026 à 20 h 20 (Toronto) par la session du Mac. Mandat : `plans de travail/MANDAT-2026-12-21-assemblage-1.283.0.md`, étapes 1 à 3. **Le verdict n'est pas joué.**

## En une ligne

Balayage de 82 bancs sous WebKit : **un banc du lot est rouge hors base, `vue-de-captation` (PR 187), et son remède touche un fichier servi : cas 3 de la règle 18, le verdict ne doit pas partir sur ce sommet.** Un autre rouge est réglé en cas 2 (référence épinglée). Mesure (d) : 3 sur 3 et 3 sur 3.

## 1. Ouverture

Premier lancement (19 h 29, sommet `2014698`) arrêté : `origin/main` était passé à `c2a8ac4` (1.282.1, PR 189). Second lancement, 19 h 37 :

- `node -v` : v24.18.0 ;
- `origin/main` = `c2a8ac456`, sommet de la branche = `20082269a` : conformes ; `main` est un ancêtre de la branche ;
- secteur, Mac redémarré à 19 h 29, mémoire libre 86 %, charge 2,9 ;
- arbre `../labo-codex-1.283.0`, branche locale `assemblage/1.283.0-2026-12-21`, `npm ci` fait.

## 2. Vitest

1 108 fichiers, **14 940 / 14 940**, 53 s.

## 3. Balayage (règle 17)

82 bancs joués un à un sous WebKit, sous `caffeinate -i`, gardes de charge (≤ 6) et de mémoire (≥ 60 %) : 78 retenus par leur nom (les 22 mots du mandat, `partage` compris), 4 par les symboles que les lots touchent (`temoin-enregistrement-lot-b`, `1028-archiver-copies`, `import-grilles-inter-trimestre-briqueC`, `je-regarde-cibles-2026-11-23`). 34 minutes de bancs. Mémoire libre : 86 % au départ, 80 % à la fin ; compresseur de 113 k à 566 k pages.

**Compte final : 528 verts, 3 rouges (1 à la base, 2 de `vue-de-captation`), 2 verts au second essai, 10 sautés.**

| Banc | Résultat | Lecture |
|---|---|---|
| `vue-de-captation` (2 essais : 1024 × 768 et 390 × 844) | rouge 2 fois sur 2 | **hors base, cas 3** (ci-dessous) |
| `vue-simple-modeles-actuels-epingles` (2 essais) | rouge, puis vert après retouche | **cas 2**, fait (ci-dessous) |
| `accueil-epure-2026-11-07` › pied de page | rouge | à `echecsConnus` de la base (#1354) |
| `ortho-parcours-ouvrir-ton-service` › dix bulles (1180 × 690) | vert au second essai | à `echecsIntermittents` de la base |
| `temoin-enregistrement-lot-b` › placement 768 px, clair | vert au second essai | hors base, voir ci-dessous |

### Cas 3 — `vue-de-captation.spec.js:114` : le menu du groupe fait 25 px de haut sous WebKit

Message : « hauteurs : 25, 88, 88 », pour un minimum de 44. Les deux boutons font 88 px ; le menu `#vc-select-groupe` (`.vc-select`, `min-height: 56px` dans `css/vue-captation.css`) reste à 25 px. Le banc est neuf et n'avait tourné que sous Chromium ; il n'existe pas sur `main`, donc aucun rejeu sur `main` possible.

Précédent au dépôt : `planif-barre-lot3.spec.js:412` (« Le select natif ignore `min-height` sous WebKit, 21 px mesurés »), réglé à l'époque dans le style. Le remède change un fichier servi : **je n'y ai pas touché.** Recommandation : retirer l'apparence native du menu (`appearance: none` et son chevron, comme aux autres menus de `styles.css`) pour que la hauteur soit respectée, puis rejouer ce banc sous WebKit. Ce que je ne sais pas : la hauteur réelle sur l'iPad de Grégoire (Safari d'iOS dessine ses menus autrement que le WebKit de bureau de Playwright).

### Cas 2 — `vue-simple-modeles-actuels-epingles` : la référence épinglée de l'écran « choix »

Point (c) du mandat. Différence mesurée entre l'ancienne référence et l'écran rendu, aux deux modèles : le seul ajout de la zone `.accueil-skill-ia--vue-simple` (« Préparer ta pratique avec une IA », PR 186) à l'écran « choix » ; les quatre autres écrans sont identiques. Référence reprise par `EPINGLER=1`, précédent `4bbc7213f`. Aucun fichier servi. Commit `36ce7b4b9` ; le banc rejoué est vert (2 sur 2).

### `temoin-enregistrement-lot-b` : une erreur de page au premier essai

Essai « placement 768 px, clair » : `pageerror: ResizeObserver loop completed with undelivered notifications.` au premier essai, vert au second. L'écran en cause (présences, barre d'Annoter) n'est touché par aucun lot ; pas rejoué sur `main` puisqu'il n'est pas rouge. Aucun banc du dépôt ne tolère ce message et la base ne le connaît pas : à surveiller au verdict, où il deviendrait un cas 1 s'il rougissait deux fois.

### Points d'attention du mandat

- (a) Carte « Listes » remplacée par « Captation » : aucun banc ne rougit pour cette cause.
- (b) Fenêtre de version : aucun banc du balayage n'ouvre un codex plus récent que la 1.283.0 (aucun `appVersion` trouvé dans les bancs hors du lot). Les deux bancs `hors-ligne-lot-1-*` sont verts sous WebKit (6 et 2 essais).
- (b) **Réponse réelle de `persisted()` sous WebKit** (WebKit 26.4 de Playwright, sans double) : `navigator.storage.persisted` existe et répond **`false`**, en `file://` comme en `http://localhost`. L'app affiche donc « Stockage protégé : non, le navigateur peut effacer ces données s'il manque de place. ». Ce n'est pas la mesure sur le Safari du Mac ni sur l'iPad de Grégoire.
- (c) Presse-papier : 1 essai sauté dans `skill-pratique-notation` (voulu). Seul le banc épinglé ci-dessus lisait l'écran mot pour mot.
- (d) **Mesure sans reprise (`--retries=0`), trois passages chacun :** `etats-vides-preparer-copies` 3 verts sur 3 (8,9 s, 12,2 s, 9,4 s) ; `comptes-erreurs-stock-1142` 3 verts sur 3 (5 essais chaque fois, 3,9 s). Avec le passage du balayage : 4 sur 4 chacun. Rien retiré de `echecsIntermittents`.
- (e) Aucun rouge n'appelait un rejeu sur `main`.

## État laissé

- Branche d'assemblage : `2008226` + `36ce7b4b9` (référence épinglée) + ce rapport.
- Relevés et journaux : `~/Library/Caches/labo-codex-verdict/assemblage-1.283.0/` (`balayage.tsv`, `journaux/`, `mesure-d.txt`, `persisted.cjs`).
- L'arbre `../labo-codex-1.283.0` reste en place pour le verdict.

## Suite

Le verdict attend le remède de `vue-de-captation` (fichier servi, hors de ma délégation) et un redémarrage du Mac. Après le remède : rejouer `vue-de-captation` sous WebKit, plus les bancs qui dépendent du fichier retouché, avant de lancer `pas.sh 1 a`.

## 4. Reprise de 20 h 21 : rejeu de `vue-de-captation` sur `bc145a4` (correctif `2196d2c`)

Arbre avancé en rapide sur `bc145a40b` ; `origin/main` inchangé (`c2a8ac456`). Charge 3,7, mémoire libre 80 % avant et après.

**La hauteur est réglée.** Mesure directe sous WebKit 26.4 (démo, vue de captation ouverte), `#vc-select-groupe` :

| Taille | Thème | Hauteur du menu | Apparence | Boutons |
|---|---|---|---|---|
| 1024 × 768 | sombre | 56 px | `none`, chevron présent | 88, 88 |
| 390 × 844 | sombre | 56 px | `none`, chevron présent | 88, 88 |
| 1024 × 768 | clair | 56 px | `none`, chevron présent, fond blanc | 88, 88 |

La ligne 114 du banc ne rougit plus, à aucun passage.

**Mais le banc reste rouge, plus loin, à la ligne 187** (que la ligne 114 cachait). Sans reprise (`--retries=0`) :

- les deux passages demandés : **1 rouge et 1 vert au premier, 2 verts au second** ;
- six passages de plus pour le taux : au total **6 passages rouges sur 8**, 6 essais rouges sur 16, toujours à la ligne 187 (`fichiersTravaux` attendu à 1, reçu 0), à l'une ou l'autre taille.

**Cause, mesurée** par une copie instrumentée du banc (non suivie, retirée après) : sous le WebKit de Playwright en `file://`, l'écriture d'un Blob en IndexedDB est refusée **8 fois sur 8** (`[DB] Erreur storeBlob … UnknownError: Error preparing Blob/File data to be stored in object store`), et l'app dit « Import terminé : 0 fichier importé, 1 erreur ». Le fichier reste dans la file d'attente. Le banc ne passe que lorsqu'il lit le compte pendant l'instant où la fiche est inscrite avant d'être retirée (lu 1 aussitôt, 0 deux secondes plus tard). Autrement dit : sous WebKit, ce passage du banc est vert par hasard, et rouge le reste du temps.

**Lecture.** Ce n'est pas un défaut de la vue de captation : c'est la limite connue du WebKit de Playwright, déjà contournée au dépôt par `magasinDeCopiesDuBanc` (`parcours-4-recevoir-et-rendre-2026-11-09.spec.js`, repris dans `etats-vides-preparer-copies.spec.js` et `codex-1281-lot-a-demo-et-ouverture.spec.js`). Remède proposé, de banc seul (cas 2 de la règle 18, précédent au dépôt, aucun fichier servi) : brancher ce magasin dans `vue-de-captation.spec.js` avant l'ouverture de la démo. La consigne de cette reprise disait « rouge : rapport et arrêt » : **je ne l'ai pas fait.** À noter aussi : sous Chromium ce passage est vert (le Blob s'écrit) ; ce que fait Safari sur le Mac et l'iPad de Grégoire en HTTPS n'est pas mesuré ici.

**État.** Sommet `bc145a4` + ce complément. Verdict non joué. Journaux : `journaux/captation-apres-*.log`, `captation-apres.txt`, `hauteur.cjs`.

## 5. Reprise de 20 h 26 : la retouche du banc `vue-de-captation` (règle 18, cas 2)

Commit `b477a45ca`, un seul fichier : `tests/integration/vue-de-captation.spec.js` (31 lignes ajoutées, aucune retirée). `magasinDeCopiesDuBanc` y est repris à l'identique d'`etats-vides-preparer-copies.spec.js` et appelé dans `ouvrirLaDemo`, avant l'ouverture de l'espace. Sous Chromium la fonction sort aussitôt (non rejoué sous Chromium ici). Aucun fichier servi.

| Mesure, sous WebKit, sans reprise | Résultat |
|---|---|
| Avec le magasin, quatre passages | **4 verts sur 4** (8 essais verts) |
| Ce que dit l'app, avec le magasin | « Import terminé : 1 fichier importé, 0 erreur » ; compte à 1 encore deux secondes plus tard ; file d'attente vidée |
| Contre-épreuve, appel retiré, quatre passages | 2 passages rouges sur 4 (3 essais rouges sur 8), ligne du compte, puis appel remis |

Le banc juge maintenant une importation qui réussit, au lieu de lire un compte de passage. Mémoire libre : 80 %.

**État pour le verdict : PAS PRÊT.** Mesuré au moment du push (20 h 31) : `origin/main` est passé de `c2a8ac4` à `1557c2fa0` (PR 191 fusionnée à 20 h 21, release 1.282.2 : « l'avis de doublon ne vise plus la paire trimestre et bibliothèque » ; `js/identite-item.js`, `js/cartouches.js`, les quatre points de version, deux bancs `bibliotheque-deux-colonnes-1154` et `-1155`, `RELAIS.md`). `main` n'est plus un ancêtre de la branche d'assemblage : l'avance rapide de l'étape 6 serait refusée, et un verdict joué sur ce sommet jugerait un code qui ne serait pas celui mis en ligne. Il faut une nouvelle réunion avec `main` dans le nuage (version et jetons), puis sur le Mac un court rejeu sous WebKit des bancs que la 1.282.2 touche (`bibliotheque-deux-colonnes-1154`, `-1155`, et les bancs de doublons et de cartouches), avant le redémarrage et le verdict. À surveiller au verdict : `temoin-enregistrement-lot-b` (§ 3).

## 6. Reprise de 20 h 33 : rejeu après la réunion de la 1.282.2 (sommet `a6a3e25`)

Arbre avancé en rapide sur `a6a3e250e` (réunion de `main` `1557c2f`, build 1221-2029) ; `origin/main` = `1557c2fa0`, ancêtre vérifié. Charge 1,8, mémoire libre 79 % avant et après.

Sous WebKit, un à un, **sans reprise** (`--retries=0`), les bancs dont le nom contient `bibliotheque-deux-colonnes`, `doublon`, `cartouche`, `identite` : **24 bancs, 124 essais verts, 0 rouge, 10 sautés, 5 minutes. Aucun rouge, aucun cas de la règle 18.** Les deux bancs que la 1.282.2 retouche, `bibliotheque-deux-colonnes-1154` (10 verts) et `-1155` (17 verts), sont verts. Relevé : `balayage2.tsv`, journaux `journaux/r2-*.log`.

Non rejoués sur ce sommet : les 82 bancs du § 3 (joués sur `2008226`) et `vue-de-captation` (joué sur `905b055`) ; la réunion de la 1.282.2 ne touche aucun de leurs fichiers hors des quatre points de version et des jetons. Le verdict complet les rejoue tous.

**État pour le verdict : PRÊT.** Le § 5 disait « pas prêt » ; ce n'est plus le cas. Sommet de lancement : le commit de ce complément (le rapport seul s'ajoute à `a6a3e25`). **Le Mac est prêt à redémarrer pour le verdict.** À surveiller : `temoin-enregistrement-lot-b` (§ 3).
