# Rapport : 1.299, lot B. Un trimestre n'écrase pas l'autre (#340, #545, #1194)

25 déc. 2026, Fable, dans le nuage. Consigne : `CONSIGNE-2026-12-23-changer-de-trimestre.md` (projet, `plan-1.299/`), lot B et son « Ajout du 24 déc. ».
Base : `essai/reunion-provisoire-1.293-1.296-2026-12-25` (ca2ecff57). Demande de fusion en BROUILLON ; ni fusion, ni release, ni ligne aux Nouvelles. Données fictives seulement.

## Ce qui est établi, ce qui est une protection

| | Statut | Preuve |
|---|---|---|
| Un trimestre qui en écrase un autre (#340) | **Jamais reproduit**, ici non plus | voir « Écarté » |
| Réunir deux codex perd le travail fait avant tout trimestre (constat 1 de l'audit) | **Reproduit, corrigé** | essai navigateur, sentinelle § 1 et § 4 |
| Sept grilles, trois utilisées, le trimestre en montre trois (#1194) | **Reproduit** (état de départ posé par écriture directe), **corrigé** | sonde du 25 déc., sentinelle § 2 |
| Ouvrir un codex verse le travail d'avant tout trimestre dans le trimestre du codex, ou le purge sans le dire | **Reproduit par l'audit, changé** selon la décision du 23 déc. | essai navigateur |
| Garde du trimestre quitté (productions, grilles, échelles) | **Protection**, contre un écrivain qu'on n'a pas trouvé | banc navigateur, sentinelle § 5 |

### #1194, le mécanisme reproduit
Un espace qui porte encore des grilles sous l'ancienne clé commune `grillesTemplates`, sans le drapeau `migration_modeles_namespacees_done` :
1. au démarrage, la migration copie dans chaque trimestre les grilles UTILISÉES, et laisse les autres dans la clé commune, « conservées » ;
2. `grillesTemplates` est au registre des clés par trimestre : la boucle des résidus nus (`forcerMigration`, ou `migrerResidusClesNues`) la prend pour un résidu, trouve la clé du trimestre déjà occupée, et la purge sans copie.

Résultat mesuré sous Chromium : sept grilles, trois utilisées dans le trimestre actif, une dans l'autre. Le trimestre actif en montre trois, les trois sans usage ont disparu. C'est le chiffre de la fiche. **Inférence** : la mesure d'origine (« écritures directes dans un navigateur jetable ») a pu poser cet état ; rien ne prouve que c'était celui-là.

### Écarté pour #340 et #545
- **Piste 2 (clé relue après une attente).** Lu : toutes les écritures des listes de productions, de grilles et d'échelles passent par `db.modifier(cle(...))`, qui lit et écrit la clé calculée à l'appel. Joué : un changement de trimestre pendant que le mutateur attend ne détourne rien (banc, premier essai).
- **Piste 3 (écritures hors de la file).** Lu : il en reste sept (`importerGrillesExternes`, `importerEchellesExternes`, cinq dans `import-export.js`). Chacune lit et écrit dans le même passage synchrone, sans attente entre les deux, et réunit par identité : aucune ne remplace une liste par une autre. Un cliquet (sentinelle § 6) fige ce compte.
- **Ce qui reste possible, non trouvé** : un écran resté ouvert sur le trimestre quitté, qui enregistre après le changement une liste gardée en mémoire. Le changement de trimestre ne recharge pas la page. C'est le cas que la garde couvre.

## Ce qui change dans le code

1. **Les résidus nus ne sont plus purgés quand ils se réunissent** (`js/trimestres.js`, `_verserResiduDansTrimestre`). Clé du trimestre vide : copie (inchangé). Deux listes dont chaque élément porte un `id` : les éléments absents du trimestre y sont ajoutés, un même `id` garde la version du trimestre. Deux objets : le trimestre reste, comme avant.
2. **Les grilles et les échelles sans usage entrent dans le trimestre actif** à la migration (`viderModelesGlobalHerite`), au lieu de rester dans une clé qu'aucun écran ne lit. Sans trimestre réel actif, elles attendent comme avant.
3. **Le drapeau de cette migration suit le codex** (`_drapeauDesModelesSuitLeCodex`, comme #684) : un codex qui porte encore l'ancienne clé commune fait rejouer la migration au démarrage suivant.
4. **Ouvrir un codex** : le travail d'avant tout trimestre (`travailSansTrimestre`, `js/trimestres.js`) est dit AVANT toute écriture ; « Annuler » ne touche à rien ; « Ouvrir quand même » l'efface une fois le codex écrit. Il n'entre plus dans le trimestre du codex.
5. **Réunir deux codex** : ce travail est versé dans le trimestre actif (celui d'ici, sinon celui de l'autre codex) avant les données de l'autre codex ; la fenêtre et le bilan le disent. « Rien n'est effacé : ce qui n'est qu'ici est gardé. » redevient vrai.
6. **La garde du trimestre quitté** (`js/productions-namespace-garde.js`) pour les productions, les grilles et les échelles. Après un changement de trimestre fait dans la page, elle refuse une liste qui, à la fois : reprend celle du trimestre quitté (mêmes identifiants, à un près), apporte au moins un élément que seul ce trimestre avait, et retire tout ce que le trimestre d'arrivée avait en propre. Le refus est dit à l'écran (T4) et noté sur l'appareil (`_refusGardeTrimestres`, les vingt derniers, avec la pile d'appel). Ouvrir ou réunir un codex fait oublier le trimestre quitté.
7. **`db.modifier` rend `undefined` quand une garde refuse** (`js/db.js`) : l'appelant n'annonce plus un succès.

**Source et stock.** Tout ce lot tarit des sources. Rien n'est réparé dans les données en place : une grille déjà purgée ne revient pas.

## Vérifié
- Vitest : entier, 16 021 verts sur 16 021. Sentinelle neuve : `sentinelle-1.299-lot-b-trimestre-n-ecrase-pas` (18 cas). Sentinelle #358 mise à jour (l'orphelin est versé, plus conservé).
- Navigateur, bancs neufs : `codex-travail-sans-trimestre-1.299` (2 essais), `trimestre-change-pendant-ecriture-1.299` (2 essais). Verts sous Chromium et sous WebKit du conteneur (Linux).
- Bancs voisins sous WebKit du conteneur : fusion (#1182, #1186), ouverture par la case, démo et résidus nus (#1289), refus de la garde #340 : verts. Plus large : environ 280 essais de bancs qui touchent les trimestres, le codex ou les grilles ; six rouges sous charge (trois ouvriers), tous verts rejoués seuls. La suite entière n'a pas été jouée.
- Break-tests (le défaut remis, l'essai doit rougir) : cinq, tous rouges comme attendu (réunion des résidus, grilles sans usage, garde, réunion de deux codex, effacement à l'ouverture).
- Captures : `plan-1.299/lot-b-captures/` (projet).

## Non vérifié
- Safari du Mac et l'iPad (le Mac est pris par la vérification de la 1.292).
- La saisie écran par écran sans trimestre : le travail d'ici est écrit par `db.modifier(cle(...))`, là où `cle()` range sans trimestre. Les outils sont tous offerts sans trimestre (vu à l'accueil) ; #1289 l'avait vécu pour une grille.
- Un vrai codex d'avant juin 2026 (aucun dans le banc de l'audit, qui commence à la 1.154.1).

## Limites assumées
- La garde ne compare que des identifiants. Si les deux trimestres portent exactement les mêmes grilles, une liste périmée qui en remplace le CONTENU passe.
- La garde ne retient rien d'un chargement de page à l'autre.
- Une valeur nue qui n'est pas une liste (un réglage) et dont la clé du trimestre est déjà occupée reste perdante, comme avant : le trimestre gagne, la console le dit.
- Entre la création du premier trimestre et le rechargement suivant, le travail d'avant reste invisible (il est versé au démarrage). Inchangé.

## Reprise du 25 déc. (rejeu de l'audit d'intégrité) : les élèves

**Défaut de ce lot, reproduit puis corrigé.** Les fiches d'élèves (formulaire et import, `trimestre-v2-etudiants.js`) portent un DA mais pas d'`id`. Un élève ajouté avant tout trimestre, réuni à un codex dont le trimestre actif avait déjà des élèves, devenait la rangée « groupeEtudiants : 1 élément ici, 3 dans l'autre codex » : « Tout prendre de l'autre codex » le faisait disparaître, « Tout garder d'ici » refusait les élèves de l'autre codex, alors que la fenêtre disait « Rien n'est effacé ». Reproduit par l'écran sous Chromium (essai rouge sur `cdf6212`).

**Correction.** La liste des élèves, et elle seule, se réunit par DA (`CLE_DES_ELEVES`) : les élèves versés rejoignent ceux de l'autre codex (même DA : la fiche de l'autre codex), cette clé n'est plus une rangée, et le résultat tient quel que soit le choix des autres rangées. Même règle au démarrage (`_verserResiduDansTrimestre`) et quand le trimestre actif d'ici a déjà des élèves. Une réunion qui n'a rien d'autre à faire que ce versement n'est plus dite « identique, rien à fusionner » (garde ajoutée, non jouée par un essai : je n'ai pas trouvé de chemin d'écran qui y mène). Aucun texte nouveau.

**Cas mixte (second rejeu de l'audit, sur `19bc436`).** Les fiches nées de la démo portent un `id` EN PLUS du DA ; la première correction les refusait et la rangée revenait. Le DA est maintenant l'identité d'un élève, que la fiche porte un `id` ou non. `rejeu280.mjs` de l'audit rejoué par moi sur le jeu fictif n° 2 : 25 élèves dans h2031 avec « Tout garder d'ici » comme avec « Tout prendre de l'autre codex », stable sur deux rechargements ; a2030 garde ses 24.

**Piège rencontré.** Les présences portent aussi un DA, plusieurs fois le même : une réunion « par DA » de toute liste les aurait amputées (rouge du banc #464, corrigé avant de pousser en limitant la règle à la liste des élèves).

**Essais.** Unitaires : trois cas neufs (21 au total). Par l'écran : un troisième essai dans `codex-travail-sans-trimestre-1.299.spec.js`, qui choisit « Tout prendre de l'autre codex » et attend les quatre élèves, au rechargement aussi. Break-test : sur le code d'avant, l'essai d'écran et le cas unitaire du démarrage rougissent. Vitest entier : 16 024, un rouge (le piège ci-dessus), vert rejoué avec les 64 fichiers voisins. WebKit et Chromium du nuage : bancs de réunion verts.

**Limite inscrite, non corrigée (code étranger à ce lot, #1182).** Mesuré sur `_analyserFusion` : deux codex ordinaires dont la liste d'élèves du même trimestre diffère donnent UNE rangée pour la liste entière, à prendre d'un côté ou de l'autre ; les présences de même. Aucun choix ne réunit les deux listes. Ce n'est pas une perte silencieuse (la rangée montre les deux comptes), mais le nom affiché est technique et l'union n'est pas offerte. Décider d'une réunion par DA pour toute fusion touche ce qu'une suppression d'élève veut dire d'un appareil à l'autre : à Grégoire. Reste aussi : des présences saisies avant tout trimestre versées sur un trimestre qui en a déjà restent une rangée en bloc (chemin d'écran non trouvé).

## Reprise du 25 déc., suite : l'avis d'ouverture ne vaut que sans trimestre

**Défaut de ce lot, trouvé en rejouant un banc voisin que je n'avais pas joué (`codex-1281-lot-a-demo-et-ouverture`, vert sur la base, rouge avec le lot).** L'avis « Tu as du travail fait ici avant d'avoir un trimestre » paraissait aussi quand un trimestre existait déjà ici et qu'une clé sans préfixe traînait (les cartouches d'avant #623, par exemple) ; « Ouvrir quand même » effaçait alors ce reste, que l'ouverture d'un codex n'avait jamais touché (#1313). Sur un espace réel d'ancienne version, cela aurait effacé du stock. **Corrigé** : l'avis et l'effacement ne jouent que si aucun trimestre réel n'existe ici (`_aUnTrimestreReelIci`), ce que disent ses mots. Avec un trimestre, l'ouverture se comporte comme avant le lot. Banc 1281 vert de nouveau (WebKit du nuage), essais du lot verts.

## Trouvailles, inscrites et laissées
- La fenêtre de réunion nomme encore des clés techniques : « « grillesTemplates » (1) et « trimestres » (1) ». Mots à écrire, hors du lot.
- Une installation neuve et un codex écrit par une autre installation neuve diffèrent sur `bibliothequeAlignements` (une rangée « différent des deux côtés » sans différence visible). Hors du lot.

## Croisements
- PR 255 (lot A) : `index.html`, `js/calendrier-changements.js`, `js/trimestre-v2-init.js`, `styles.css`. Aucun fichier commun.
- PR 257 (lots C et D) : `js/import-export.js`, `js/trimestre-v2-liste.js`, le cliquet de complexité, BACKLOG. Aucun fichier commun ; le cliquet de complexité n'est pas touché ici (`chargerCodex` reste à 64). BACKLOG non touché : les fiches se cochent à l'assemblage.

## À valider par Grégoire (un seul lot)

**Textes**
1. Avant d'ouvrir, titre : « Ouvrir ce codex ».
2. Avant d'ouvrir, message : « Tu as du travail fait ici avant d'avoir un trimestre : 1 grille et 1 intervention. Ouvrir ce codex remplace ton espace : ce travail disparaîtra. Pour le garder, annule, puis enregistre-le d'abord dans un codex (menu Codex, « Mettre à jour le codex »). Tu pourras ensuite réunir les deux avec « Fusionner avec un codex ». »
3. Avant d'ouvrir, boutons : « Annuler » et « Ouvrir quand même ».
4. Fenêtre de réunion : « Ce que tu as fait ici avant d'avoir un trimestre (1 grille et 1 intervention) entrera dans Hiver 2031. »
5. Bilan de la réunion : « Ce que tu avais fait ici avant d'avoir un trimestre (1 grille et 1 intervention) est maintenant dans Hiver 2031. »
6. Les mots comptés : grille, échelle, cartouche de rétroaction, production à évaluer, pratique de notation, élève, groupe, évaluation, intervention, présence, fichier de production ; le reste : « d'autres réglages ».
7. Refus (T4 de la consigne), titre « Changement non enregistré » : « Luciole n'a pas enregistré ce changement : il aurait remplacé le contenu d'un autre trimestre. Recharge la page, puis recommence. »

**Suppositions**
8. Le travail d'avant tout trimestre ne compte pas ce que l'application écrit seule (calendrier vide, indices).
9. À la réunion, un même élément des deux côtés garde la version du trimestre ; un élément qui diffère de celui de l'autre codex devient une rangée de la fenêtre, comme le reste.
10. Les grilles et les échelles que rien n'utilise entrent dans le trimestre actif, pas dans la bibliothèque.
11. Hors de l'ouverture d'un codex, un reste de travail sans trimestre trouvé au démarrage se réunit au trimestre actif au lieu d'être purgé.
12. La garde dit son refus à l'écran pour les trois listes ; l'ancienne garde des productions (par le cours) reste muette à l'écran, comme avant.
13. Fiches : #1194 se coche (cause reproduite et corrigée, avec la réserve dite plus haut) ; #340 et #545 restent ouvertes, protégées, tant que l'écrivain n'est pas trouvé. La consigne permettrait de les fermer (« garde étendue et prouvée ») : à trancher.
