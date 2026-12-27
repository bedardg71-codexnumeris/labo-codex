# Rapport : verdict WebKit de la 1.301.0 sur le Mac (26 et 27 déc. 2026, Toronto)

**Verdict RENDU : VERT (code 0).** Les 40 demi-morceaux sont joués de zéro sur `6cf714c50` : 2 590 essais, 2 538 verts, 31 au second essai, 21 rouges tous comptés connus par `juger`, 80 sautés. Aucun rouge neuf au jugement. Le jeton est écrit avec le code 0. Aucun fichier servi, aucun banc, aucune référence n'a été touché par cette session. Rien n'est poussé sur `main` ni sur la branche d'assemblage ; aucune demande de fusion n'est touchée ; aucune mise en ligne.

Six faits à retenir, dont trois demandent un regard avant la mise en ligne :

1. **Le sommet a changé en cours de route**, par une retouche de banc seule faite dans le nuage (règle 18, cas 2) : de `c783601da` à `6cf714c50`. Le banc neuf `439-guides-manquants` était rouge au point 3 sur le Mac. Le verdict complet porte sur `6cf714c50` ; il n'avait pas commencé sur l'ancien sommet (§ 3).
2. **Un des 21 rouges « connus » porte une instruction NEUVE** : `grilles-sous-criteres-condense:52` (iPad), ligne 89. Son titre est aux intermittentes de la base, mais pour une autre instruction (ligne 87). C'est le point d'attention (b) : le banc attend encore la question du navigateur, passée à une fenêtre de l'application par la demande 275. Le geste ne s'est pas exécuté sans réponse. Banc à accorder, pas un défaut (§ 4.2).
3. **Le demi-morceau 4a a été joué deux fois**, avec l'accord de Grégoire (26 déc., 21 h 35). Au premier passage, `bulle-fixe-2026-11-19:28` (hors base) était rouge aux deux essais ; au second, rouge puis vert. Les deux rapports sont gardés (§ 4.3). Le jugement porte sur le second.
4. `bareme-3-evaluer` « invariant 1 » (#1349) est rouge aux deux essais en 18a. Il est aux intermittentes de la base, même instruction ; au verdict de la 1.300.0 il était vert du premier coup. Ce n'est pas un écart de note : le processus de rendu tombe pendant l'export (§ 4.4).
5. Les cinq bancs neufs sont verts au premier essai dans le verdict (5b, 8a, 10b, 11a, 14a).
6. La mémoire est restée entre 75 et 79 % libre pendant le verdict. Aucun redémarrage.

Heures de Toronto partout. Aucun nom d'élève réel.

## 1. Ouverture (20 h 20)

| Mesure | Valeur |
|---|---|
| Sommet de `assemblage/1.301.0-2026-12-26` au lancement | `c783601da4d6d8d531c6208a6c024207dee061d1` (= sha du lancement) |
| `origin/main` | `16c2cdb093b54953346869817ef1a758979f3a6b` (= sha du lancement), ancêtre du sommet |
| Node | 24.18.0 |
| Dernier redémarrage | 26 déc., 6 h 59 min 21 s (aucun redémarrage demandé) |
| Secteur | oui |
| Mémoire libre | 79 % |
| Autre vérification en cours | aucune |
| Charge | 2,90 |

Arbre `../labo-codex-1.301.0` créé sur la branche locale du même nom, `npm ci` fait dans `tests/`. L'état du verdict de la 1.300.0 est renommé `pw-morceaux-1.300.0-78ae7c184` ; rien n'est effacé. L'arbre `../labo-codex-1.300.0` n'existait plus : la comparaison avec la version en ligne s'appuie sur les rapports gardés de son verdict (`~/Library/Caches/labo-codex-verdict/assemblage-1.300.0/`), pas sur un rejeu.

## 2. Vitest entier : vert

Depuis `tests/`, sur `c783601da` : 1 183 fichiers, 16 330 essais, tous verts, 55 s. Non rejoué sur `6cf714c50` : seul un banc Playwright diffère.

## 3. Bancs du point 3, et le changement de sommet

| Groupe | Sommet | Essais | Verts au premier essai | Rouges |
|---|---|---|---|---|
| Cinq bancs neufs | `c783601da` | 33 | 32 | 1 |
| `439-guides-manquants`, rejoué seul | `c783601da` | 6 | 5 | 1, le même |
| Six voisins (`vue-simple-modeles-actuels-epingles` à `notes-demo-inchangees-1.286-lot-b`) | `c783601da` | 60 | 52 | 0 (8 sautés : captures) |
| `je-regarde-cours-2026-11-19` | `c783601da` | 2 | 2 | 0 |
| `439-guides-manquants`, seul | `6cf714c50` | 6 | 6 | 0 |

**Écart de ma part** : le premier lot (les cinq bancs neufs) est parti alors que la charge était à 23, juste après Vitest, sans attendre qu'elle retombe sous 8. Le rejeu du banc 439 s'est fait à 6, avec le même résultat ; la suite a respecté la garde.

### Le rouge neuf, et la délégation (règle 18, cas 2)

- **L'essai** : `439-guides-manquants.spec.js:40`, « #439 · Conception › Pratiques : "Cadre réglementaire" ouvre le guide, quatre pages, "Terminer" le ferme ». **L'instruction**, ligne 73 : `await expect(bouton).toBeFocused();`, reçu « inactive ».
- **Sur `c783601da`** : rouge aux deux essais dans le lot, puis aux deux essais au rejeu du banc seul. Absent de la base. Sans équivalent en ligne : le banc et le bouton sont neufs. Dit aussitôt (20 h 27) ; voisins joués en reconnaissance ; verdict complet non lancé.
- **Cause, mesurée ici hors dépôt** (WebKit 26.4 de Playwright, page nue, un seul `<button>`) : après un clic, `document.activeElement` vaut `BODY` ; après focus puis Entrée, `BUTTON`. Le guide retient `document.activeElement` à l'ouverture et lui rend le focus à la fermeture (`js/guides-pedagogiques.js:546` et `:669`, hors du diff de la version). Ouvert par un clic sous WebKit de macOS, il n'a donc rien à rendre.
- **Nouveau sommet** `6cf714c50110b37f7462e63317d9f50f823d83f9`, enfant direct de `c783601da`, consigne de Grégoire (20 h 56). Vérifié : `git diff --stat c783601da..6cf714c50` rend un seul fichier, `tests/integration/439-guides-manquants.spec.js` (4 ajouts, 1 retrait : le guide s'ouvre au clavier) ; `origin/main` inchangé, toujours ancêtre. Arbre avancé par `git merge --ff-only`.
- **Preuve courte sur le Mac** : le banc seul, 6 verts sur 6 du premier coup ; puis vert du premier coup dans le verdict (14a).
- **Ce qui reste vrai dans Safari, non tranché ici** : après un clic de souris, le focus ne revient pas au bouton à la fermeture d'un guide. C'est le comportement de tous les guides déjà en ligne, pas un apport de la version.

Les onze autres bancs du point 3 n'ont pas été rejoués sur `6cf714c50` : aucun de leurs fichiers ne change. Le verdict les rejoue tous.

## 4. Verdict : 40 demi-morceaux, de zéro, sur `6cf714c50`

Au premier plan, un à la fois, sous `caffeinate`, de 20 h 58 à 0 h 31. Le plan compte 576 bancs.

### 4.1 Passages

`pas.sh` pour 31 passages ; la commande directe pour 2b, 4a, 4b, 14a, 15a et 16a (comme le mandat le demande), et pour 5b, 7b et 20a après une coupe du chien de garde.

| Demi-morceau | Passage coupé | Passage reçu | Ce qui le rend long |
|---|---|---|---|
| 5b | 485 s (code 8) | directe, 537 s, code 1 | `fiche-complete:153` épuise 120 s au premier essai ; `nous-faisons-evaluer` y est |
| 7b | 484 s (code 8) | directe, 1 142 s, code 1 | `nous-faisons-recevoir` (rouges connus, et un délai de 300 s) |
| 20a | 485 s (code 8) | directe, 541 s, code 0 | `parcours-4-recevoir-et-rendre:345` épuise 300 s au premier essai |

**Constat** : la liste des demi-morceaux longs du mandat (2b, 4a, 4b, 14a, 15a, 16a) est celle du plan de la 1.300.0. Avec 576 bancs, les longs sont 5b, 7b et 20a ; 12b frôle la coupe (477 s). Les six du mandat ont pris de 169 à 387 s. Trois coupes, 24 minutes perdues.

**Écart de forme** : l'outil de la session rend la main après dix minutes. Les passages directs de 5b, 7b et 20a ont fini hors du premier plan de l'outil, sans que rien d'autre soit lancé pendant ce temps ; j'ai attendu la fin de chacun avant le suivant. La garde de mémoire n'a pas été forcée : mon enveloppe refuse sous 60 % libre et au-dessus d'une charge de 6.

`juger` (0 h 31) : **code 0** ; 2 590 essais joués, 2 538 verts, 31 au second essai, 21 rouges (21 comptés connus, 0 neuf), 80 sautés ; aucun banc prévu absent du rapport. La somme de mes lectures des 40 rapports donne 21 rouges et 31 instables.

Les cinq bancs neufs sont dans les morceaux, verts au premier essai : `encadre-epreuve-uniforme-668-lot6` (5b), `1085-labo-neuf-ecarts` (8a), `observations-2026-12-26` (10b), `questions-de-l-application-678` (11a), `439-guides-manquants` (14a).

### 4.2 Le rouge à instruction neuve sous un titre connu : banc à accorder (point d'attention b)

- **L'essai** : `grilles-sous-criteres-condense.spec.js:52` (projet iPad), « sous-critères · créer le premier, nommer, recharger, réordonner, retirer ; aucun code d'annotation », en 1a. Rouge aux deux essais.
- **L'instruction**, ligne 89 : `await expect.poll(async () => (await criteres(page))[1].sousCriteres.map((s) => s.nom)).toEqual(['Situer l'œuvre fictive']);`. Reçu : les deux sous-critères, « Justifier son appréciation » toujours là.
- **Cause, lue au code** : le banc répond par `page.on('dialog', … d.accept())` (ligne 56) et attend `questions = ['Supprimer ce sous-critère ?']` (ligne 90). La demande 275 remplace `confirm('Supprimer ce sous-critère ?')` par `uiDialogues.confirmerAction(…)` (`js/grilles.js:6357`, dans le diff de la version). Personne ne répond à la fenêtre de l'application : rien n'est supprimé.
- **Le geste ne s'est PAS exécuté sans réponse** : le sous-critère est resté. Aucune donnée ne disparaît.
- **Pourquoi `juger` le compte connu** : le titre est dans `echecsIntermittents` (note du 17 nov.). Au verdict de la 1.300.0, il était instable à la ligne 87 (le réordonnancement), une autre instruction. Sous ce titre, la base couvre donc aujourd'hui un rouge qu'elle n'a pas été écrite pour couvrir.
- Dit aussitôt (21 h 00). **Disposition proposée, non prise** : accorder le banc (répondre à la fenêtre de l'application) dans une version suivante. Je ne l'ai pas rejoué avec un banc retouché : je ne modifie aucun banc.

### 4.3 Le demi-morceau 4a, joué deux fois

- **Premier passage** (21 h 22, 311 s, code 1) : `bulle-fixe-2026-11-19.spec.js:28`, « bulle 1 de "Découvrir", 1180 × 620 : une seule place pendant que les points oscillent, la flèche les suit », rouge aux deux essais. **L'instruction**, ligne 57 : `expect(r.couverts, 'aucun point sous la bulle').toBe(0);`. Absent de la base.
- **Rejoué seul trois fois** sur `6cf714c50` : vert du premier coup les trois fois (11,7 s chacun).
- **Sur la version en ligne** : au verdict de la 1.300.0 (`78ae7c184`), le même essai était instable à la même ligne 57, même message. Non rejoué sur `main` : cette trace existe. La version ne touche ni ce banc ni `js/parcours*.js`.
- **Accord de Grégoire** (21 h 35) : mettre le rapport de côté sans l'effacer, rejouer 4a en entier une seule fois, puis juger ; arrêt si l'essai échoue encore aux deux essais ou si un autre rouge neuf paraît.
- **Second passage** (0 h 31, 320 s, code 1) : `bulle-fixe:28` rouge au premier essai, même ligne 57, **vert à la reprise** : instable. Les deux autres rouges de 4a sont les mêmes qu'au premier passage, à la base (§ 4.5). Aucun autre rouge neuf. Le jugement porte sur ce second passage.
- **Les deux rapports sont gardés** dans `~/Library/Caches/labo-codex-verdict/` : le premier sous `assemblage-1.301.0/4a-premier-passage/` (`report-4a.zip`, `morceau-4a/`, `morceau-4a.json`, `morceau-4a.txt`, `entree-4a.json`, `etat-avant.json`) ; le second dans `pw-morceaux/blobs/report-4a.zip`.
- **Ce que ça dit et ne dit pas** : ce soir, dans le demi-morceau, l'essai est rouge trois fois sur quatre (deux passages, essai et reprise) ; seul, vert trois fois sur trois. L'essai tombe dans le demi-morceau, pas seul. Un second passage qui passe à la reprise ne prouve pas l'absence de défaut ; il dit que l'essai se comporte comme sur la 1.300.0.

### 4.4 `bareme-3-evaluer` « invariant 1 » (#1349)

- En 18a, `bareme-3-evaluer.spec.js:274`, rouge aux deux essais. **L'instruction**, ligne 146 : `await page.evaluate(() => window.travauxExportPDF.exporterDossierComplet('DAB3', 'PB3'));`, « Target page, context or browser has been closed ».
- Le banc dit ce qui meurt (sonde du 24 déc.) : **page fermée = false ; processus de rendu tombé = true ; navigateur relié = true**, aux deux essais. C'est la première fois que cette sonde parle sur le Mac.
- Aux intermittentes de la base (note du 5 déc., même instruction, même erreur). Vert du premier coup au verdict de la 1.300.0 ; rouge aux deux essais en 1a du verdict de la 1.266.0.
- **Ce n'est pas un écart de note ni de niveau** (point d'attention a) : l'essai tombe avant toute comparaison de points. Non rejoué seul ni sur `main` : même titre à la base, même instruction.
- **Limite, dite ici** : la version touche le PDF (demande 270, encadré de l'épreuve uniforme). Je n'ai pas mesuré si elle rend cette chute plus fréquente ; un passage ne le dit pas.

### 4.5 Rouges connus, instruction comparée au verdict de la 1.300.0

| Essai | Demi-morceau | Ligne de l'échec (essai, reprise) | Verdict de la 1.300.0 |
|---|---|---|---|
| `grilles-sous-criteres-condense:52` (iPad) | 1a | 89, 89 | **instruction neuve** (§ 4.2) ; instable à 87 |
| `groupe-nomme-son-cours-872b:22` | 4a | 202, 202 | même ligne |
| `profil-942-lecon-manquee:122` | 4a | 212, 212 | même ligne |
| `lot-a-anonymisation-enregistre:416` | 5a | 437, 437 | même ligne |
| `aide-lot-2c-bis-1152:38` | 5b | 52, 52 | même ligne |
| `parcours-8-commentaires-2026-11-09:623` | 5b | 237, 237 | même ligne |
| `je-regarde-commentaires-2026-11-22:79`, 1180 × 820 | 7b | `trois-modeles-de-banc.js:45` puis `deux-temps-de-banc.js:88` | 88, 88 |
| `je-regarde-commentaires-2026-11-22:79`, 820 × 1180 | 7b | `deux-temps-de-banc.js:88` puis `trois-modeles-de-banc.js:45` | 88, 88 |
| `nous-faisons-recevoir-2026-11-19:130`, 1180 × 820 | 7b | `classe-de-banc.js:77`, deux fois | même ligne |
| `nous-faisons-recevoir-2026-11-19:130`, 820 × 1180 | 7b | ligne 175 du banc, puis `classe-de-banc.js:77` | délai de 480 s, puis 77 |
| `je-regarde-lire-ta-classe-2026-11-22:62`, 1180 × 820 | 11b | `deux-temps-de-banc.js:88`, deux fois | 45 puis 88 |
| `je-regarde-lire-ta-classe-2026-11-22:62`, 820 × 1180 | 11b | `trois-modeles-de-banc.js:45` puis `deux-temps-de-banc.js:88` | 45 puis 88 |
| `je-regarde-recevoir-2026-11-17:106`, aux deux tailles | 12b | `recevoir-modele-de-banc.js:183`, deux fois | même ligne |
| `perspective-coins-2026-11-17:81` | 15b | 155, 155 | même ligne |
| `accueil-epure-2026-11-07:228` | 17a | 230, 230 | même ligne |
| `bareme-3-evaluer:274` « invariant 1 » | 18a | 146, 146 | vert du premier coup (§ 4.4) |
| `pied-de-page-et-assistance-2026-11-10:42`, quatre variantes | 18b | 53, 53 | même ligne |

Soit 21 rouges : les 19 du verdict de la 1.300.0, plus `grilles-sous-criteres-condense` et `bareme-3-evaluer`.

Écart de ligne sur un essai à la base : `je-regarde-commentaires` tombe une fois sur deux à `trois-modeles-de-banc.js:45` (délai de 20 s) au lieu de `deux-temps-de-banc.js:88`. Cette ligne 45 est déjà connue pour `je-regarde-lire-ta-classe`, même famille de bancs. Non rejoué sur `main` : même titre à la base, et l'autre essai tombe à l'instruction connue.

### 4.6 Rouges de la base redevenus verts dans ce verdict

Quatre, les mêmes qu'au verdict de la 1.300.0 : `carte-aide-materiel-2026-11-13` I1 à 1180 × 820, `demo-deja-ouverte-troisieme-groupe-2026-11-23` aux deux tailles, `nous-faisons-evaluer-2026-11-20` à 1180 × 820.

## 5. Points d'attention du mandat

- **(a) Notes et niveaux** : aucun banc ne rougit sur un écart de note ou de niveau. `notes-demo-inchangees-1.286-lot-b` vert au premier essai (point 3 et 20a). `bareme-3-evaluer` « invariant 1 » rougit avant toute comparaison (§ 4.4).
- **(b) Questions du navigateur** : un banc rougit pour cette raison, `grilles-sous-criteres-condense:52` (§ 4.2). Aucun geste exécuté sans réponse. Limite : je n'ai pas cherché les bancs qui gardent un `page.on('dialog')` devenu sans objet mais restent verts.
- **(c) Bancs `codex-*`, `presences-*`, `restauration-*`, `trimestre-*`** : aucun rouge. Un instable dans `codex-1281-lot-a-demo-et-ouverture:160` (12a), à la mise en place (`deux-temps-de-banc.js:157`), vert à la reprise.
- **(d)** Les instructions sont comparées, pas les lignes, contre le verdict de la version en ligne (§ 4.5).
- **(e)** #1336 et #1365, sortis de la base : aucun rouge ni instable dans `palette-evaluation-compacte` ni dans `critere-algorithmique-calculs-4c`. Mise en place `deux-temps-de-banc.js:157` (#1344) : sept instables y tombent une fois, verts à la reprise ; aucun n'y rougit deux fois de suite. `evaluation-882-choix-niveau-ecrit-en-base` : vert au premier essai (20b).
- **(f)** Rouges hors base : `439-guides-manquants` (§ 3) et `bulle-fixe` (§ 4.3). Aucun autre.

## 6. Instables (rouge puis vert) : 31

| Essai | Demi-morceau | Ligne de l'échec |
|---|---|---|
| `exports-2026-12-01:58` | 1b | 114 (`window.__liberer is not a function`) |
| `tableau-de-notation-1:575` | 2b | 514 |
| `bulle-fixe-2026-11-19:28` | 4a | 57 (§ 4.3) |
| `fiche-complete-2026-12-02:153` | 5b | délai de l'essai (120 s) |
| `nous-faisons-evaluer-2026-11-20:37`, 820 × 1180 | 5b | `classe-de-banc.js:91` |
| `parcours-8-commentaires-2026-11-09:634` | 5b | 480 |
| `seuils-une-source:30` | 6a | 47 |
| `je-regarde-cibles-2026-11-23:125`, 1180 × 820 | 6b | `deux-temps-de-banc.js:157` |
| `parcours-fleches-2026-11-10:425` | 6b | `releve-bulle.js:216` |
| `palette-evaluation-un-defilement-1214:195` | 7a | 224 |
| `entree-demo-2026-11-30:159`, trois tailles | 7b | 125 |
| `entree-demo-2026-11-30:272` | 7b | 125 |
| `nous-faisons-recevoir-2026-11-19:327`, 820 × 1180 | 7b | délai de l'essai (300 s) |
| `evaluation-lot-2026-11-27:191` | 10a | 185 (`window.__liberer is not a function`) |
| `palette-retroaction-compacte:240` | 10a | 252 |
| `deux-temps-modeles-2026-11-13:24` | 10b | `deux-temps-de-banc.js:157` |
| `hors-ligne-lot-1-codex-plus-recent:179` | 11a | `deux-temps-de-banc.js:157` |
| `hors-ligne-lot-1-codex-plus-recent:236` | 11a | `attendre-application.js:25` (30 s) |
| `deux-temps-modelisation-2026-11-12:293`, `:389` | 11b | `deux-temps-de-banc.js:157` |
| `codex-1281-lot-a-demo-et-ouverture:160` | 12a | `deux-temps-de-banc.js:157` |
| `fin-des-parcours-2026-11-20:100`, 820 × 1180 | 12b | `deux-temps-de-banc.js:157` |
| `temoin-enregistrement-lot-b:462` | 12b | 489 |
| `evaluer-868-avec-ou-sans-copie:212` | 13a | 227 |
| `copie-demo-bibliotheque-31-oct:51` | 13b | 110 |
| `texte-troue-badges-dans-la-phrase:60` | 13b | 139 |
| `registre-longitudinal-915:368` | 16a | 424 |
| `parcours-2-ma-classe-2026-11-09:236` | 19a | 214 |
| `parcours-4-recevoir-et-rendre-2026-11-09:345` | 20a | délai de l'essai (300 s) |

Je n'ai pas comparé chaque instable, un à un, au verdict de la 1.300.0. Ceux que j'y ai reconnus à la même ligne : `seuils-une-source`, `fiche-complete`, `parcours-fleches`, `palette-evaluation-un-defilement-1214`, `entree-demo`, `palette-retroaction-compacte`, `evaluation-lot`, `evaluer-868`, `copie-demo-bibliotheque`, `temoin-enregistrement-lot-b`, `parcours-2-ma-classe`, `bulle-fixe`.

## 7. Mémoire

| Moment | Libre |
|---|---|
| Ouverture (20 h 20) | 79 % |
| Après le point 3 (20 h 28) | 71 % |
| Reprise sur `6cf714c50` (20 h 58) | 79 % |
| 1a à 7a | 77 à 79 % |
| 7b (coupé, puis rejoué) | 78 → 75 % ; le compresseur passe de 1 310 à 1 759 Mo |
| 8a à 20b, puis 4a | 75 à 77 % |
| Après `juger` (0 h 31) | 77 % |

Le creux à 71 % suit le point 3, joué juste après Vitest ; la mémoire était remontée à 79 % trente minutes plus tard, sans rien faire. La garde n'a jamais été approchée pendant le verdict.

## 8. Ce que cette session laisse

- L'arbre `../labo-codex-1.301.0`, sur `6cf714c50`, propre, avec le jeton (`scripts/.verdict-playwright.json`, code 0). À retirer après la mise en ligne (`git worktree remove`, jamais `--force`).
- L'arbre `../labo-codex-rapport-19s99c`, sur la branche `claude/project-thread-19s99c` : ce rapport seul, par-dessus `6cf714c50`.
- Hors dépôt, dans `~/Library/Caches/labo-codex-verdict/` : l'état du verdict (`pw-morceaux/`), les relevés par demi-morceau, les journaux du point 3, le premier rapport de 4a et `juger.log` (`assemblage-1.301.0/`).
- Aucun fichier de l'application, aucun banc, aucune base modifiés. L'arbre principal n'est pas touché.

## 9. Dispositions

| Constat | Disposition |
|---|---|
| `439-guides-manquants:40` rouge sous WebKit de macOS | réglé : banc accordé dans le nuage (`6cf714c50`), vert sur le Mac |
| `grilles-sous-criteres-condense:52` attend la question du navigateur | à inscrire : banc à accorder à la fenêtre de l'application (demande 275) ; la base le couvre par un titre, pas par cette instruction |
| `bulle-fixe:28` rouge deux fois en 4a, vert seul | à inscrire si ça revient : instable hors base, vu aux verdicts des 1.300.0 et 1.301.0 |
| `bareme-3-evaluer` « invariant 1 » : le processus de rendu tombe | à verser à #1349 : la sonde a parlé (page non fermée, rendu tombé, navigateur relié) |
| Demi-morceaux longs du plan à 576 bancs : 5b, 7b, 20a (12b à 477 s) | à porter au prochain mandat, à la place de 2b, 4a, 4b, 14a, 15a, 16a |
| Dans Safari, le focus ne revient pas au bouton après un clic de souris sur un guide | à l'appréciation de Grégoire : comportement déjà en ligne, non mesuré comme une gêne |

**ARRÊT.** La mise en ligne ne se fait pas d'ici.
