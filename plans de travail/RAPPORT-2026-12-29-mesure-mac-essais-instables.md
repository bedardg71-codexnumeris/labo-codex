# Mesure des essais instables sur le Mac, 29 décembre 2026

Mandat : `plans de travail/mesure-essais-instables-2026-12-29/MANDAT.md` (branche `mesure/essais-instables-2026-12-29`, f72ad00f7). Ce n'est pas un verdict de version : aucun code changé, rien de fusionné, rien mis en ligne.

## Résultat

**Treize fiches sur dix-huit tiennent leurs dix passages sans reprise. Cinq rougissent : #1296 (8 essais sur 20), #1275 (3 sur 10), #1349 (2 sur 10), #1345 (1 sur 10) et bulle-fixe (1 sur 30).** La correction de #1361 est prouvée : 5 rouges sur 5 sur la version en ligne, 10 verts sur 10 sur la branche.

Une fiche à plusieurs essais compte chacun d'eux : bulle-fixe en a 3, #1354 en a 4, #1296 en a 2. « Tenir dix passages » ne prouve pas l'absence d'instabilité : un essai qui rougit une fois sur dix passe dix fois de suite environ une fois sur trois.

| Groupe | Fiche | Verts | Joués | Rouges |
|---|---|---|---|---|
| Corrigées | #1364 | 10 | 10 | 0 |
| Corrigées | #1356 | 10 | 10 | 0 |
| Corrigées | #1356b | 10 | 10 | 0 |
| Corrigées | bulle-fixe | 29 | 30 | **1** |
| Corrigées | #1275 | 7 | 10 | **3** |
| Corrigées | #1351 | 10 | 10 | 0 |
| Corrigées | #1361 | 10 | 10 | 0 |
| Corrigées | #1386 | 10 | 10 | 0 |
| Corrigées | #1354 | 40 | 40 | 0 |
| Corrigées | #1354b | 10 | 10 | 0 |
| Semblent réglées | #1345 | 9 | 10 | **1** |
| Semblent réglées | #1352 | 10 | 10 | 0 |
| Semblent réglées | #1355 | 10 | 10 | 0 |
| Semblent réglées | #1360 | 10 | 10 | 0 |
| Sans cause | #1344 | 10 | 10 | 0 |
| Sans cause | #1296 | 12 | 20 | **8** |
| Sans cause | #1357 | 10 | 10 | 0 |
| Sans cause | #1349 | 8 | 10 | **2** |

Comparaison de #1361 : 0 vert sur 5 sur `origin/main` (8a9f42e6f), 10 verts sur 10 sur la branche.

## Conditions

- macOS 27.2.1 (26B131), Node v24.18.0, Playwright 1.60.0, projet `webkit`, un seul ouvrier, aucune reprise.
- Dernier redémarrage : 28 décembre 2026, 23 h 04. Sur secteur, sous `caffeinate -i`. Aucune autre suite d'essais en cours.
- Joué de 8 h 04 à 8 h 52, une commande à la fois. Arbre de la branche à f72ad00f7, arbre de comparaison à 8a9f42e6f.
- Mémoire libre à l'ouverture : 83 %. Au plus bas : 73 %, juste après la seconde série de #1349, revenue à 81 % une fiche plus tard. La garde à 60 % n'a jamais joué.
- #1344 : deux commandes de cinq passages, comme demandé. Les autres : un passage, puis le reste en une à trois commandes.

| Heure | Fiche | Passages | Durée | Mémoire avant → après |
|---|---|---|---|---|
| 08:04 | 1364 | 1 | 3 s | 83 % → 83 % |
| 08:04 | 1356 | 1 | 3 s | 83 % → 83 % |
| 08:04 | 1356b | 1 | 6 s | 83 % → 83 % |
| 08:05 | bulle-fixe | 1 | 33 s | 83 % → 82 % |
| 08:05 | 1275 | 1 | 12 s | 82 % → 82 % |
| 08:06 | 1364 | 9 | 21 s | 82 % → 82 % |
| 08:06 | 1356 | 9 | 23 s | 82 % → 82 % |
| 08:07 | 1356b | 9 | 53 s | 82 % → 84 % |
| 08:07 | 1351 | 1 | 2 s | 84 % → 84 % |
| 08:07 | 1361 | 1 | 3 s | 84 % → 84 % |
| 08:07 | 1386 | 1 | 4 s | 84 % → 84 % |
| 08:07 | 1354 | 1 | 7 s | 84 % → 84 % |
| 08:07 | 1354b | 1 | 2 s | 84 % → 84 % |
| 08:08 | 1351 | 9 | 18 s | 84 % → 84 % |
| 08:08 | 1361 | 9 | 21 s | 84 % → 84 % |
| 08:09 | 1386 | 9 | 30 s | 84 % → 84 % |
| 08:09 | 1354b | 9 | 18 s | 84 % → 84 % |
| 08:10 | 1354 | 9 | 61 s | 84 % → 84 % |
| 08:12 | 1275 | 9 | 102 s | 84 % → 84 % |
| 08:14 | bulle-fixe | 4 | 129 s | 84 % → 84 % |
| 08:16 | bulle-fixe | 5 | 160 s | 84 % → 84 % |
| 08:17 | 1345 | 1 | 25 s | 84 % → 84 % |
| 08:17 | 1352 | 1 | 10 s | 84 % → 84 % |
| 08:17 | 1355 | 1 | 3 s | 84 % → 84 % |
| 08:18 | 1360 | 1 | 33 s | 84 % → 84 % |
| 08:19 | 1296 | 1 | 80 s | 84 % → 84 % |
| 08:19 | 1357 | 1 | 20 s | 84 % → 84 % |
| 08:20 | 1349 | 1 | 15 s | 84 % → 84 % |
| 08:20 | 1355 | 9 | 16 s | 84 % → 84 % |
| 08:22 | 1352 | 9 | 100 s | 85 % → 84 % |
| 08:25 | 1345 | 9 | 230 s | 84 % → 85 % |
| 08:28 | 1360 | 4 | 129 s | 85 % → 85 % |
| 08:30 | 1360 | 5 | 162 s | 85 % → 85 % |
| 08:32 | 1344 | 5 | 105 s | 84 % → 84 % |
| 08:34 | 1349 | 9 | 133 s | 84 % → 76 % |
| 08:36 | 1344 | 5 | 105 s | 73 % → 81 % |
| 08:39 | 1357 | 9 | 176 s | 81 % → 81 % |
| 08:43 | 1296 | 3 | 242 s | 81 % → 84 % |
| 08:47 | 1296 | 3 | 241 s | 84 % → 84 % |
| 08:51 | 1296 | 3 | 229 s | 83 % → 84 % |

## Ce que les rouges montrent

Fait : lu dans les messages ou dans les rapports de plantage. Inférence : mon interprétation, à vérifier.

**#1296.** Le premier rouge n'est pas propre à « capture 25 » : « les sept étapes » a rougi une fois aussi, au même endroit (ligne 126). Fait : dans les huit cas, le bloc n'est pas né (`blocsAvant` 0, `blocsApres` 0), aucun avis n'est affiché, la touche n'est pas inactive, et la bulle (652 à 1172) ne la recouvre pas (73 à 251). Le focus est sur la page quatre fois, sur la bulle du parcours quatre fois. Inférence : le geste sur la touche n'a pas créé de bloc ; ce n'est donc pas un focus perdu après coup.

**#1275.** Deux rouges différents. Passages 6 et 9 : l'avis « Grille enregistrée : ses critères totali… » a couvert la bulle à l'étape « Poser tes codes ». C'est le défaut que la fiche décrit ; la correction ne le ferme donc pas entièrement. Passage 10 : la bulle 5 sur 10 est restée sur « Cas d'interprétation » au lieu de montrer sa seconde forme (« Voici les phrases que l'application écrira… ») ; cause non établie.

**#1349.** Cause trouvée. Fait : ce n'est pas la page qui se ferme, c'est le processus de rendu de WebKit qui plante. macOS a écrit un rapport de plantage à l'heure de chaque rouge (8 h 20 min 04 s et 8 h 34 min 25 s), et les deux piles sont identiques sur leurs 22 premiers niveaux : arrêt `EXC_BREAKPOINT` dans `WebCore::SelectorChecker::matchHasPseudoClass`, appelé pendant le calcul du style d'un `SelectFallbackButtonElement`. Autrement dit : WebKit évalue une règle CSS `:has()` pour le bouton interne d'une liste déroulante (`<select>`). Inférence : un défaut du WebKit de Playwright, réveillé par une de nos règles `:has()`. Non mesuré : quelle règle, et si Safari sur Mac ou iPad plante aussi.

**#1345.** Un rouge au dixième passage : à la bulle 9, le contour est resté 139 points trop haut ou trop bas par rapport au champ des points d'un critère, pendant plus de 5 secondes. Cause non établie. La fiche ne peut pas être fermée comme réglée.

**bulle-fixe.** Un rouge sur l'essai 1180 × 620 « une seule place » : un relevé a trouvé un point sous la bulle. Les 29 autres essais sont verts.

**#1361, version en ligne.** Trois rouges sur la rangée de tuiles (1 tuile au lieu de 2), deux sur un écart d'un point en hauteur (1626 contre 1625, 1624 contre 1623).

## Chaque rouge et son message entier

Les messages identiques sont regroupés ; les codes de couleur sont retirés.

### #1296 : passages 1, 5, 7, 8

capture 25 : une leçon neuve tombée sous le « Planificateur » est amenée dans le canevas libre ; aucun halo sur la palette (1180 × 820)

````text
Error: expect(locator).toHaveCount(expected) failed

Locator:  locator('.planif-noeud-titre:focus')
Expected: 1
Received: 0
Timeout:  5000ms

Call log:
  - Expect "toHaveCount" with timeout 5000ms
  - waiting for locator('.planif-noeud-titre:focus')
    14 × locator resolved to 0 elements
       - unexpected value "0"


CE QUE LA PAGE MONTRAIT À L'ÉCHEC
{
  "fenetre": "1180 × 820",
  "defilement": "0 sur 228",
  "focus": "body.mode-normal.tour-guide-actif.aide-contextuelle-active.vue-posee.parcours-actif.parcours-inspecteur-devant",
  "bulle": "652, 92, 1172, 812 : Parcours 5 · Monter ton cours · Nous faisonsTu peux déplacer cette bulle par sa poignée et faire défiler la page pour mi",
  "designe": "button.planif-palette-btn (73, 504, 251, 536)",
  "avis": [],
  "cibles": {
    "#planif-palette .planif-palette-btn[data-type=\"competence\"]": {
      "cadre": "73, 504, 251, 536",
      "valeur": "",
      "inactif": false
    },
    "#planif-zone-travail": {
      "cadre": "50, 415, 1131, 1028",
      "inactif": false
    }
  },
  "enPlus": {
    "blocsAvant": 0,
    "blocsApres": 0
  }
}

  124 |     await toucher(page, touche);
  125 |     // #1296 : parfois aucun titre ne prend le focus, sans cause établie ; l'échec dit si le bloc est né et ce qui couvre la touche.
> 126 |     await avecJournal(page, [touche, '#planif-zone-travail'], () => expect(page.locator('.planif-noeud-titre:focus')).toHaveCount(1),
      |                                                                                                                       ^
  127 |         async () => ({ blocsAvant: avant.length, blocsApres: (await ids(page, type)).length }));
  128 |     if (lent) await ecrireLentement(page, titre, '.planif-noeud-titre');
  129 |     else await page.keyboard.type(titre);
    at passage (labo-codex-mesure/tests/integration/parcours-5-monter-ton-cours-2026-11-09.spec.js:126:119)
    at avecJournal (labo-codex-mesure/tests/integration/harness/journal-d-echec.js:37:22)
    at creer (labo-codex-mesure/tests/integration/parcours-5-monter-ton-cours-2026-11-09.spec.js:126:11)
    at labo-codex-mesure/tests/integration/parcours-5-monter-ton-cours-2026-11-09.spec.js:447:18
````

### #1296 : passages 6, 9, 10

capture 25 : une leçon neuve tombée sous le « Planificateur » est amenée dans le canevas libre ; aucun halo sur la palette (1180 × 820)

````text
Error: expect(locator).toHaveCount(expected) failed

Locator:  locator('.planif-noeud-titre:focus')
Expected: 1
Received: 0
Timeout:  5000ms

Call log:
  - Expect "toHaveCount" with timeout 5000ms
  - waiting for locator('.planif-noeud-titre:focus')
    14 × locator resolved to 0 elements
       - unexpected value "0"


CE QUE LA PAGE MONTRAIT À L'ÉCHEC
{
  "fenetre": "1180 × 820",
  "defilement": "0 sur 228",
  "focus": "div#parcours-bulle.parcours-bulle.parcours-bulle--elargie",
  "bulle": "652, 92, 1172, 812 : Parcours 5 · Monter ton cours · Nous faisonsTu peux déplacer cette bulle par sa poignée et faire défiler la page pour mi",
  "designe": "button.planif-palette-btn (73, 504, 251, 536)",
  "avis": [],
  "cibles": {
    "#planif-palette .planif-palette-btn[data-type=\"competence\"]": {
      "cadre": "73, 504, 251, 536",
      "valeur": "",
      "inactif": false
    },
    "#planif-zone-travail": {
      "cadre": "50, 415, 1131, 1028",
      "inactif": false
    }
  },
  "enPlus": {
    "blocsAvant": 0,
    "blocsApres": 0
  }
}

  124 |     await toucher(page, touche);
  125 |     // #1296 : parfois aucun titre ne prend le focus, sans cause établie ; l'échec dit si le bloc est né et ce qui couvre la touche.
> 126 |     await avecJournal(page, [touche, '#planif-zone-travail'], () => expect(page.locator('.planif-noeud-titre:focus')).toHaveCount(1),
      |                                                                                                                       ^
  127 |         async () => ({ blocsAvant: avant.length, blocsApres: (await ids(page, type)).length }));
  128 |     if (lent) await ecrireLentement(page, titre, '.planif-noeud-titre');
  129 |     else await page.keyboard.type(titre);
    at passage (labo-codex-mesure/tests/integration/parcours-5-monter-ton-cours-2026-11-09.spec.js:126:119)
    at avecJournal (labo-codex-mesure/tests/integration/harness/journal-d-echec.js:37:22)
    at creer (labo-codex-mesure/tests/integration/parcours-5-monter-ton-cours-2026-11-09.spec.js:126:11)
    at labo-codex-mesure/tests/integration/parcours-5-monter-ton-cours-2026-11-09.spec.js:447:18
````

### #1296 : passage 10

« Monter ton cours » : les sept étapes, la variante ⚠, « Plus tard » et « Reprendre » à l’étape 4 (1180 px)

````text
Error: expect(locator).toHaveCount(expected) failed

Locator:  locator('.planif-noeud-titre:focus')
Expected: 1
Received: 0
Timeout:  5000ms

Call log:
  - Expect "toHaveCount" with timeout 5000ms
  - waiting for locator('.planif-noeud-titre:focus')
    14 × locator resolved to 0 elements
       - unexpected value "0"


CE QUE LA PAGE MONTRAIT À L'ÉCHEC
{
  "fenetre": "1180 × 900",
  "defilement": "0 sur 228",
  "focus": "div#parcours-bulle.parcours-bulle.parcours-bulle--elargie",
  "bulle": "652, 92, 1172, 870 : Parcours 5 · Monter ton cours · Nous faisonsTu peux déplacer cette bulle par sa poignée et faire défiler la page pour mi",
  "designe": "button.planif-palette-btn (73, 504, 251, 536)",
  "avis": [],
  "cibles": {
    "#planif-palette .planif-palette-btn[data-type=\"competence\"]": {
      "cadre": "73, 504, 251, 536",
      "valeur": "",
      "inactif": false
    },
    "#planif-zone-travail": {
      "cadre": "50, 415, 1131, 1108",
      "inactif": false
    }
  },
  "enPlus": {
    "blocsAvant": 0,
    "blocsApres": 0
  }
}

  124 |     await toucher(page, touche);
  125 |     // #1296 : parfois aucun titre ne prend le focus, sans cause établie ; l'échec dit si le bloc est né et ce qui couvre la touche.
> 126 |     await avecJournal(page, [touche, '#planif-zone-travail'], () => expect(page.locator('.planif-noeud-titre:focus')).toHaveCount(1),
      |                                                                                                                       ^
  127 |         async () => ({ blocsAvant: avant.length, blocsApres: (await ids(page, type)).length }));
  128 |     if (lent) await ecrireLentement(page, titre, '.planif-noeud-titre');
  129 |     else await page.keyboard.type(titre);
    at passage (labo-codex-mesure/tests/integration/parcours-5-monter-ton-cours-2026-11-09.spec.js:126:119)
    at avecJournal (labo-codex-mesure/tests/integration/harness/journal-d-echec.js:37:22)
    at creer (labo-codex-mesure/tests/integration/parcours-5-monter-ton-cours-2026-11-09.spec.js:126:11)
    at labo-codex-mesure/tests/integration/parcours-5-monter-ton-cours-2026-11-09.spec.js:258:18
````

### #1275 : passages 6, 9

820 px : aucun avis ne couvre la bulle, l’orange de la grille restant affiché de l’étape 7 à la fin

````text
Error: aucun avis n’a couvert la bulle

expect(received).toEqual(expected) // deep equality

- Expected  - 1
+ Received  + 3

- Array []
+ Array [
+   "Poser tes codes : Grille enregistrée : ses critères totali",
+ ]

  183 | test.afterEach(async ({ page }) => {
  184 |     const releve = await page.evaluate(() => window.__avisSurLaBulle || []).catch(() => []);
> 185 |     expect(releve, 'aucun avis n’a couvert la bulle').toEqual([]);
      |                                                       ^
  186 | });
  187 |
  188 | const REFUS = 'Commence par « Évaluer une première production » : il te faut une production et sa grille pour automatiser tes commentaires.';
    at labo-codex-mesure/tests/integration/parcours-8-commentaires-2026-11-09.spec.js:185:55
````

### #1275 : passage 10

820 px : aucun avis ne couvre la bulle, l’orange de la grille restant affiché de l’étape 7 à la fin

````text
Error: expect(locator).toContainText(expected) failed

Locator: locator('#parcours-bulle')
Expected substring: "Voici les phrases que l'application écrira à ta place sur chaque production."
Received string:    "C'est fait : la note de ton critère a sa règle.Ce que l'étudiant·e lit5 sur 10⠿Les étapes1. Ta grille (faite)2. Ce que tu comptes (faite)3. Tes codes (faite)4. Ta note (faite)5. Ce que l'étudiant·e lit6. Ta production7. Leurs productions8. Poser tes codes9. Ta rétroaction s'écrit seule10. Et pour tes prochaines productions←1/0→Tu es à l'étape « Cas d'interprétation ». Un compte seul ne dit pas si c'est beaucoup.Tu as peut-être un repère en tête. Ici, il s'appelle une limite et tient en deux nombres : une longueur de référence et la tolérance sur cette longueur, par exemple au plus 4 unités manquantes pour 12 calculs.Avec une limite, l'application situe chaque production dans un palier. L'étudiant·e lit la phrase du palier où tombe sa production.Si tu as un repère, touche « Fixer une limite », écris ses deux nombres, puis réécris les phrases des paliers avec tes motsPas de repère ? Laisse l'étape telle quelle : la phrase du compte suffit.Touche « Continuer »ContinuerPlus tard"
Timeout: 5000ms

Call log:
  - Expect "toContainText" with timeout 5000ms
  - waiting for locator('#parcours-bulle')
    14 × locator resolved to <div role="dialog" tabindex="-1" aria-modal="false" id="parcours-bulle" aria-labelledby="parcours-bulle-titre" class="parcours-bulle parcours-bulle--etroite">…</div>
       - unexpected value "C'est fait : la note de ton critère a sa règle.Ce que l'étudiant·e lit5 sur 10⠿Les étapes1. Ta grille (faite)2. Ce que tu comptes (faite)3. Tes codes (faite)4. Ta note (faite)5. Ce que l'étudiant·e lit6. Ta production7. Leurs productions8. Poser tes codes9. Ta rétroaction s'écrit seule10. Et pour tes prochaines productions←1/0→Tu es à l'étape « Cas d'interprétation ». Un compte seul ne dit pas si c'est beaucoup.Tu as peut-être un repère en tête. Ici, il s'appelle une limite et tient en deux nombres : une longueur de référence et la tolérance sur cette longueur, par exemple au plus 4 unités manquantes pour 12 calculs.Avec une limite, l'application situe chaque production dans un palier. L'étudiant·e lit la phrase du palier où tombe sa production.Si tu as un repère, touche « Fixer une limite », écris ses deux nombres, puis réécris les phrases des paliers avec tes motsPas de repère ? Laisse l'étape telle quelle : la phrase du compte suffit.Touche « Continuer »ContinuerPlus tard"


  478 |     // 22 nov. 2026 : « Tes cas » et « Ce que l'étudiant·e lit » sont les deux formes de la bulle 5 (consigne du 22 nov.,
  479 |     // § 4.2) : « Continuer » change la forme, pas la bulle.
> 480 |     await expect(bulle(page)).toContainText("Voici les phrases que l'application écrira à ta place sur chaque production.");
      |                               ^
  481 |     await expect(rang(page)).toHaveText('5 sur 10');
  482 |     // Une grille nouvelle : elle avance quand la grille est créée ; « Continuer » attend, et le dit.
  483 |     await continuerAttend(page, ATTENTE.grille);
    at reglerUneGrilleNeuve (labo-codex-mesure/tests/integration/parcours-8-commentaires-2026-11-09.spec.js:480:31)
    at labo-codex-mesure/tests/integration/parcours-8-commentaires-2026-11-09.spec.js:626:20
````

### #1349 : passages 1, 8

invariant 1 · mêmes points, même note, même évaluation enregistrée, avec et sans barème ; des points hors barème : le chiffre seul

````text
Error: page.evaluate: Target page, context or browser has been closed [#1349 : page fermée = false ; processus de rendu tombé = true ; navigateur relié = true]

  144 |     page.once('crash', () => tombees.add(page));
  145 |     try {
> 146 |         await page.evaluate(() => window.travauxExportPDF.exporterDossierComplet('DAB3', 'PB3'));
      |                    ^
  147 |     } catch (e) {
  148 |         const navigateur = page.context().browser();
  149 |         e.message += ` [#1349 : page fermée = ${page.isClosed()} ; processus de rendu tombé = ${tombees.has(page)} ; navigateur relié = ${navigateur ? navigateur.isConnected() : 'inconnu'}]`;
    at pdf (labo-codex-mesure/tests/integration/bareme-3-evaluer.spec.js:146:20)
    at releve (labo-codex-mesure/tests/integration/bareme-3-evaluer.spec.js:283:28)
    at labo-codex-mesure/tests/integration/bareme-3-evaluer.spec.js:290:18
````

### #1345 : passage 10

1180 × 820 · « Partir d’un modèle », « Mon matériel », l’échelle gardée : de la pratique au point qui s’allume, puis la fin

````text
Error: contour posé sur #eval_pts_CR_1794319200000_8_b4c36a914353

contour posé sur #eval_pts_CR_1794319200000_8_b4c36a914353

expect(received).toBe(expected) // Object.is equality

Expected: "posé"
Received: "décalé de 0, 139"

Call Log:
- Timeout 5000ms exceeded while waiting on the predicate

   at harness/classe-de-banc.js:91

  89 |         const dy = Math.abs((a.top + a.bottom) / 2 - (b.top + b.bottom) / 2);
  90 |         return dx < 3 && dy < 3 ? 'posé' : 'décalé de ' + Math.round(dx) + ', ' + Math.round(dy);
> 91 |     }, [selecteur, idContour]), { message: 'contour posé sur ' + selecteur, timeout: 5000 }).toBe('posé');
     |                                                                                              ^
  92 | }
  93 |
  94 | /**
    at contourSur (labo-codex-mesure/tests/integration/harness/classe-de-banc.js:91:94)
    at bulle9 (labo-codex-mesure/tests/integration/harness/nous-faisons-evaluer-de-banc.js:560:34)
    at leNousFaisonsEntier (labo-codex-mesure/tests/integration/harness/nous-faisons-evaluer-de-banc.js:616:5)
    at labo-codex-mesure/tests/integration/nous-faisons-evaluer-2026-11-20.spec.js:38:13
````

### bulle-fixe : passage 4

bulle 1 de « Découvrir », 1180 × 620 : une seule place pendant que les points oscillent, la flèche les suit

````text
Error: aucun point sous la bulle

expect(received).toBe(expected) // Object.is equality

Expected: 0
Received: 1

  55 |         expect(r.hauteurs, 'les points oscillent pendant le relevé').toBeGreaterThan(10);
  56 |         expect(r.places, 'la bulle garde une seule place').toHaveLength(1);
> 57 |         expect(r.couverts, 'aucun point sous la bulle').toBe(0);
     |                                                         ^
  58 |         expect(r.fleches, 'la flèche suit son point').toBeGreaterThan(1);
  59 |     });
  60 | }
    at labo-codex-mesure/tests/integration/bulle-fixe-2026-11-19.spec.js:57:57
````

### #1361 sur origin/main : passage 1

R5 · lot 4 — le dossier déplié : lisible, sans débordement, cibles ≥ 44 px, dans les deux modes ; déplier n'écrit rien

````text
Error: expect(received).toEqual(expected) // deep equality

- Expected  - 1
+ Received  + 1

  Object {
    "h": 86,
    "l": 280,
    "x": 328,
-   "y": 1626,
+   "y": 1625,
  }

  422 |         expect(apres[0].h).toBeGreaterThan(tuiles[0].h);
  423 |         expect(apres[0].l).toBe(tuiles[0].l);
> 424 |         expect({ x: apres[1].x, y: apres[1].y, l: apres[1].l, h: apres[1].h }).toEqual({ x: tuiles[1].x, y: tuiles[1].y, l: tuiles[1].l, h: tuiles[1].h });
      |                                                                                ^
  425 |         const ouverte = await page.evaluate(() => document.querySelector('#rl-zone-inscrits .rl-tuiles .rl-tuile').innerText);
  426 |         expect(ouverte).toContain('Structure : D — En Développement');
  427 |         expect(ouverte).toContain('Rétroaction');
    at labo-codex-mesure-base/tests/integration/registre-longitudinal-915.spec.js:424:80
````

### #1361 sur origin/main : passages 2, 3, 4

R5 · lot 4 — le dossier déplié : lisible, sans débordement, cibles ≥ 44 px, dans les deux modes ; déplier n'écrit rien

````text
Error: expect(received).toBeGreaterThanOrEqual(expected)

Expected: >= 2
Received:    1

  411 |         // Au moins DEUX tuiles par rangée à 768 px, lues de gauche à droite puis de haut en bas.
  412 |         const rangees = [...new Set(tuiles.map((t) => t.y))].map((y) => tuiles.filter((t) => t.y === y));
> 413 |         expect(rangees[0].length).toBeGreaterThanOrEqual(2);
      |                                   ^
  414 |         expect(rangees.length).toBeLessThan(tuiles.length);
  415 |         for (const rangee of rangees) expect(rangee.map((t) => t.x)).toEqual(rangee.map((t) => t.x).slice().sort((p, q) => p - q));
  416 |         expect(rangees.flat().map((t) => t.nom)).toEqual(tuiles.map((t) => t.nom));
    at labo-codex-mesure-base/tests/integration/registre-longitudinal-915.spec.js:413:35
````

### #1361 sur origin/main : passage 5

R5 · lot 4 — le dossier déplié : lisible, sans débordement, cibles ≥ 44 px, dans les deux modes ; déplier n'écrit rien

````text
Error: expect(received).toEqual(expected) // deep equality

- Expected  - 1
+ Received  + 1

  Object {
    "h": 86,
    "l": 280,
    "x": 328,
-   "y": 1624,
+   "y": 1623,
  }

  422 |         expect(apres[0].h).toBeGreaterThan(tuiles[0].h);
  423 |         expect(apres[0].l).toBe(tuiles[0].l);
> 424 |         expect({ x: apres[1].x, y: apres[1].y, l: apres[1].l, h: apres[1].h }).toEqual({ x: tuiles[1].x, y: tuiles[1].y, l: tuiles[1].l, h: tuiles[1].h });
      |                                                                                ^
  425 |         const ouverte = await page.evaluate(() => document.querySelector('#rl-zone-inscrits .rl-tuiles .rl-tuile').innerText);
  426 |         expect(ouverte).toContain('Structure : D — En Développement');
  427 |         expect(ouverte).toContain('Rétroaction');
    at labo-codex-mesure-base/tests/integration/registre-longitudinal-915.spec.js:424:80
````

## Ce qui n'a pas été joué, et ce que la mesure ne dit pas

- Tout ce que le mandat demande a été joué : 18 fiches, dix passages chacune, et la comparaison de #1361.
- #1355 et #1357 rougissaient surtout après d'autres essais du même demi-morceau : dix verts seuls ne suffisent pas à les fermer.
- #1344 n'a pas rougi en deux séries de cinq : sa cause reste inconnue.
- Rien sur l'iPad ni sur Safari lui-même.
