# Rapport — lot (e) « Fermer la notation » (4 et 5 déc. 2026)

## Relais

- **Branche** : `lot/fermer-la-notation-2026-12-04`, partie de `origin/lot/cumulative-calcul-unique-2026-12-04` (`25bf4b16f`). Poussée ; `main` n'est pas touchée.
- **Demande de fusion en brouillon : #87**, vers `main`. Aperçu Netlify (statut « success » lu sur GitHub) : https://deploy-preview-87--codexnumeris-051225.netlify.app
- **Fait** : l'inventaire des 13 points (`INVENTAIRE-2026-12-04-fermer-la-notation.md`, même dossier) ; cinq points corrigés (3, 4, 6, 9, 12) ; des mots proposés aux points 3, 4, 10 et 12, marqués `MOT PROPOSÉ 2026-12-04` dans le code.
- **Reste à Grégoire** : relire les mots proposés (plus bas) ; trancher les cinq questions de sens d'une note ; récrire les phrases de l'Aide (point 13, mot pour mot dans l'inventaire) ; les gestes sur l'aperçu.
- **Aucun arrêt rencontré** : aucune note ne bouge sur les deux bancs, aucun texte reçu par l'étudiant·e n'est touché, aucune donnée enregistrée n'est réécrite sans geste, aucune suppression.
- **Fichiers interdits** : aucun n'est touché. Deux phrases à récrire y vivent (`js/accompagnement-contenu-terme.js:80` et `:466`) : listées, non touchées.
- **WebKit** non passé (convenu). La suite Chromium entière non plus : seuls les bancs concernés (plus bas).

## Les treize points

Cases : **A** déjà réglé ; **B** technique, corrigé ; **C** mot que lit l'enseignant·e, proposé ; **D** sens d'une note ou mot que lit l'étudiant·e, listé sans y toucher.

| N° | Point | Case | Où | Ce qui est fait | Commit |
|---|---|---|---|---|---|
| 1 | « Hybride (démo) » sans son type | A | `js/pratiques-gestion.js` (`typeEnregistreDeLaPratique`) | Rien : rejoué vert sous Chromium (`retouches-1262-2026-12-01.spec.js`) | — |
| 2 | Menu resté sur « Aucune pratique ouverte » après « Dupliquer » | A | `js/pratiques-gestion.js` (`dupliquerEtEditerPratique`) | Rien : même banc, vert | — |
| 3 | « Utiliser ce bloc » range aussi les productions des autres cours | C | `js/pratiques/fiche-deux-blocs.js` (`annonceSecondBloc`) ; `js/pratiques-gestion.js` (`onBlocActifChangeMat`) | Le rangement reste entier (voulu : à deux blocs, une production non rangée sort de la note). L'annonce dit maintenant que les productions des autres cours sont rangées aussi | `f30a3e5` |
| 4 | Pourcentages de la fiche à deux blocs | B, mots en C | `js/pratiques/fiche-deux-blocs.js` (`partsDesBlocs`, `lignesDEtat`, `phrasesEnClair`) | Deux pourcentages faux corrigés : le cas miroir (Sélection vide, Obligatoires rempli) et un total des poids différent de 100. La fiche lit une seule part par bloc, vérifiée contre le calcul sur 408 cas. La note ne change pas | `2e94714` |
| 5 | « les 7 meilleures évaluations sur 10 » | A | `js/pratiques-bibliotheque.js:177` | Rien | — |
| 6 | Le témoin « Enregistré » recouvre « Ouvrir le tableau » | B | `js/temoin-enregistrement.js` ; `styles.css` | Le témoin choisit sa place parmi trois du bas de l'écran (gauche, droite, centre) : la première qui ne couvre ni bouton, ni lien, ni champ, revue à chaque image pendant ses deux secondes. Rien dessous : il reste à gauche. Le « Non enregistré » ne bouge pas | `6ad5e32` |
| 7 | « NON REÇU » à côté d'une note inscrite | A | `js/pratiques/pratique-registre.js` (`copiePorteUneEvaluation`) | Rien | — |
| 8 | Colonne « Note provisoire » sous « Ta note finale » | C (constat) | `js/vue-simple.js:2494` | Aucun code. Recommandation plus bas | — |
| 9 | « Annuler » du tableau saute par-dessus un geste fait hors des cases | B | `js/tableau-notation.js` (`_empreinteHorsDesCases`, `_gesteAnnulable`) | « Annuler » n'est offert que si productions, pratiques et pratique de chaque groupe-cours sont ce qu'elles étaient au moment du geste | `e47488e` |
| 10 | « (Traditional Grading) », « (Specifications Grading) » | C | `js/pratiques-gestion.js` (`FAMILLES_TAXONOMIQUES`) | Parenthèses retirées ; champ `anglais` et sa lecture retirés | `4d34d07` |
| 11 | Deux emplacements du type d'une pratique | D | voir l'inventaire | Non unifié. Recommandation plus bas | — |
| 12 | Six trouvailles du rapport `fiche-complete` | A, B, C | détail juste dessous | | |
| 13 | Phrases de l'Aide rendues fausses | D | mot pour mot dans l'inventaire | Rien | — |

### Point 12, ligne par ligne

| Trouvaille | Case | Ce qui est fait | Commit |
|---|---|---|---|
| « La pratique de notation est facultative » (`index.html:7262`, `:7322`, `:10266` ; jumelles dans `js/mots-nature.js:54, 56, 77, 79`) | C | **Proposé au rapport seulement**, pas dans le code : trois lignes d'`index.html` de plus pour la réunion avec la 1.266.0, et quatre lignes d'un fichier d'un autre lot | — |
| « La règle de cette pratique se change en vue étendue. » | C | Mot proposé dans le code (`js/vue-simple.js`, `regleAutre`, `pratiqueAutre`) | `f9fd163` |
| Réglage de reprise limité aux reprises du tableau | A | Rien : dit depuis le 2 déc. | — |
| « Consignes transmises » exigée, non dite | C | Mot proposé dans le code (`js/tableau-notation.js`, `aucuneProduction`) | `f9fd163` |
| La lecture seule rouvre tous les champs en se retirant | B | Le verrou des jetons « réglés ailleurs » est extrait et reposé après la lecture seule (`verrouillerJetonsReglesAilleursMat`) | `1d4400a`, `a4d405e` |
| « Supprimer » actif sur l'exemple en lecture seule | B | Le bouton se grise sur l'exemple de la démo ; `supprimerPratiqueMateriel` refuse l'exemple | `1d4400a`, `a4d405e` |

Le commit `a4d405e` corrige deux rouges de Vitest nés de `1d4400a` et de `f9fd163` (un cliquet de complexité, une sentinelle qui compte les marques « PROPOSÉ ») : vus avant le push, jamais poussés rouges.

## Les mots proposés

Tous s'adressent à **l'enseignant·e**. Aucun n'est lu par un·e étudiant·e.

### Fiche d'une pratique (Conception › Pratiques), carte des deux blocs

| Où | Texte actuel | Texte proposé |
|---|---|---|
| Phrase en clair, bloc Sélection vide et bloc Obligatoires rempli | « Les 3 productions du bloc Obligatoires comptent pour 35 %, à parts égales. » (faux : le bloc fait alors toute la note) | « Le bloc Sélection ne contient encore aucune production. Dès que le bloc Sélection contiendra une production, le bloc Sélection comptera pour 65 %. » puis « Les 3 productions du bloc Obligatoires comptent pour toute la note, à parts égales, tant que le bloc Sélection est vide. » |
| Un seul bloc utilisé, vide | (aucune phrase) | « Le bloc Sélection ne contient encore aucune production. » |
| Annonce après « Utiliser ce bloc », quand la pratique sert aussi d'autres cours | (rien n'était dit) | « Les 2 productions des autres cours du trimestre sont aussi rangées dans le bloc Sélection de cette pratique. » ; au singulier : « La production d'un autre cours du trimestre est aussi rangée dans le bloc Sélection de cette pratique. » |

### Fiche d'une pratique, en-tête

| Où | Texte actuel | Texte proposé |
|---|---|---|
| Description sous le titre, pratique cumulative | « Cumulative (Traditional Grading) - Cumul pondéré de toutes les évaluations, sans reprise » | « Cumulative - Cumul pondéré de toutes les évaluations, sans reprise » |
| Description, pratique par spécifications | « … (Specifications Grading) - Évaluation dichotomique par ensembles » | la même, sans la parenthèse |
| Motif au survol du bouton « Supprimer » grisé, sur l'exemple de la démo | (aucun) | « Un exemple fourni par Labo Codex ne se supprime pas. » |

### Tableau de notation, sans production

| Texte actuel | Texte proposé |
|---|---|
| « Aucune production n’entre dans la note de ta pratique. Crée tes productions dans Conception › Productions. » | Les deux mêmes phrases, puis : « Une production entre au tableau quand la case « Consignes transmises » de cette production est cochée pour ce groupe-cours. » |

### Vue simple, « Ta pratique de notation »

| Où | Texte actuel | Texte proposé |
|---|---|---|
| Sous un réglage que la vue simple n'offre pas (règle, niveaux, paliers) | « La règle de cette pratique se change en vue étendue. » | « Ce réglage de ta pratique ne se change pas dans la vue simple. » |
| Pratique entière non réglable (ancienne forme d'import) | la même phrase | « Les réglages de cette pratique ne se changent pas dans la vue simple. » |

⚠ Ce que cette proposition perd : dans le cas mesuré à ce lot (pratique à deux blocs), la phrase actuelle est vraie et dit où aller. La phrase proposée est vraie partout mais ne dit plus où le réglage se change. L'inventaire note la phrase actuelle fausse pour trois formes d'import ; je n'ai pas remesuré ces trois formes au temps 2. À toi de choisir entre une phrase vraie partout et une phrase utile dans le cas courant.

### Formulaire du groupe-cours et Aide — proposé ici seulement, rien n'est changé

| Où | Texte actuel | Texte proposé |
|---|---|---|
| `index.html:7262` | « … renseigne les 5 éléments obligatoires : trimestre, cours, numéro de groupe, horaire et enseignant·e. La pratique de notation est facultative. » | « … La pratique de notation peut être choisie plus tard : le tableau de notation la demande avant d'inscrire un résultat. » |
| `index.html:7322` | « Renseigne les 5 éléments obligatoires (la pratique de notation est facultative). » | « Renseigne les 5 éléments obligatoires. La pratique de notation peut être choisie plus tard. » |
| `index.html:10266` (Aide) | « … ; la pratique de notation est facultative. » | « … ; la pratique de notation peut être choisie plus tard, et le tableau de notation la demande. » |

### Une phrase acceptée qui ne suit pas la règle d'écriture

La phrase acceptée le 2 déc., gardée telle quelle : « Le bloc Obligatoires ne contient encore aucune production. Dès qu'il en contiendra une, il comptera pour 35 %. » Les pronoms « il » et « en » renvoient à la phrase d'avant. La jumelle que je propose pour le bloc Sélection répète le nom du bloc ; les deux phrases ne sont donc pas symétriques. Je n'ai pas touché à un texte accepté.

## La liste pour Grégoire — le sens d'une note

Rien n'est touché. Chaque recommandation est la mienne, à prendre ou à laisser.

| Constat | Où | Recommandation |
|---|---|---|
| En cumulative, une production sans pondération pèse 1, alors que le tableau la montre hors de la note | `poidsStrictDeLaProduction`, `js/pratiques/pratique-registre.js:1263` | Aligner le calcul sur ce que le tableau montre (hors de la note). Une note bouge chez qui a une production sans pondération : à faire avec une mesure du stock, pas à l'aveugle |
| En hybride, une production à pondération 0 entre dans la sélection | `obtenirArtefactsIdsPoolStd`, `pratique-registre.js:1090` | Laisser : c'est ce qui fait qu'un artefact de portfolio compte. Le dire dans l'Aide (la phrase d'`index.html:10420` dit le contraire) |
| Bloc Sélection en points : 10 points pèsent autant que 40 | `calculerNoteDeuxBlocs`, `pratique-registre.js:1393` | Laisser le calcul (moyenne des pourcentages retenus, cohérente avec « les N meilleures ») et le dire dans la fiche, en une phrase |
| Une reprise inscrite en vue simple compterait comme un jeton utilisé | `js/tableau-notation-donnees.js:321`, lu par `js/evaluation-jetons.js` | Un lot à part : séparer la reprise du tableau du jeton de reprise |
| Point 11 : le type d'une pratique lu dans deux ordres | inventaire, § Point 11 | Mesurer d'abord le stock (combien de pratiques portent deux types différents chez toi), puis choisir « `type` d'abord » partout si ce compte est nul. S'il n'est pas nul, la note de ces pratiques bouge : ta décision |

**Point 8, « Note provisoire » sous « Ta note finale »** : ce n'est pas un reste. L'en-tête dit « Note finale » seulement quand la case « Notes finales » de la pratique est cochée, et aucun écran de la vue simple n'offre cette case. Recommandation : soit offrir la case en vue simple, soit renommer le titre de l'écran. Les deux sont des mots et un geste que lit l'enseignant·e : ta décision.

**Hors du lot, inscrit ici** : le menu ⋮ d'une rangée (Conception › Pratiques) offre encore « Supprimer définitivement » sur l'exemple de la démo. Les autres familles de matériel (grilles, échelles, productions, cartouches) passent par le même mode lecture seule et n'ont pas été mesurées.

## Source ou stock

Aucune correction de ce lot n'écrit dans une donnée enregistrée. Les points 3, 4, 6, 9, 10 et 12 changent ce que l'écran montre ou permet ; le stock n'est pas concerné.

## Essais

- **Vitest entier** (depuis `tests/`), au sommet `a4d405e` : **1 018 fichiers, 13 765 essais, tous verts**. Branche de départ : 1 016 fichiers, 13 746 verts. Aucun rouge.
- **Banc d'équivalence de l'hybride** : 221 essais verts (les 213 cas et leurs garde-fous). **Banc de la cumulative** : 109 essais verts (les 96 cas et leurs garde-fous). Au chiffre près : aucune constante n'a été touchée.
- **Essais ajoutés** : `tests/unit/fermer-la-notation-point-4-2026-12-04.test.js` (11) ; `tests/unit/fermer-la-notation-point-3-2026-12-04.test.js` (8) ; trois bancs Chromium : `fermer-la-notation-annuler-vue-etendue` (3), `fermer-la-notation-temoin-enregistre` (5), `fermer-la-notation-fiche-lecture-seule` (2).
- **Break-tests joués**, au journal de chaque fichier : 4 (point 4), 2 (point 3), 2 (point 9), 2 (point 6), 3 (point 12). Chacun a rougi, puis la source a été restaurée.
- **Bancs Chromium rejoués verts** : les trois ci-dessus, `retouches-1262-2026-12-01`, `fiche-complete-2026-12-02`, `jetons-par-defaut-29-oct`, `codex-temoin-dit-vrai-lot-f`, `lot-f-gestes-hors-temoin`, `presences-lot-d-enregistrement`.
- **Non passés** : la suite Chromium entière et WebKit. Les rouges connus de la branche de départ (`vue-simple-modeles-actuels-epingles`, deux rouges de plateforme) n'ont donc pas été rejoués ici.
- **Essais existants mis à jour** (un mot a changé, pas un calcul) : `textes-retouches-1262-2026-12-02.test.js`, `retouches-1262-2026-12-01.spec.js`, `fiche-complete-2026-12-02.spec.js`, les deux sentinelles des familles, `tableau-notation-1.test.js` (F3).

## Les lignes d'`index.html` touchées

Six lignes, des jetons `?v=` seulement (avec le début de leur commentaire). Aucun texte, aucune structure.

| Ligne | Jeton |
|---|---|
| 20 | `styles.css?v=20261204b` |
| 11786 | `js/temoin-enregistrement.js?v=20261204a` |
| 11833 | `js/pratiques-gestion.js?v=20261204f` |
| 11911 | `js/pratiques/fiche-deux-blocs.js?v=20261204d` |
| 12032 | `js/tableau-notation.js?v=20261204d` |
| 12107 | `js/vue-simple.js?v=20261204a` |

## Six gestes sur l'aperçu

Dans Chrome sur l'iPad, sur l'aperçu de la demande #87. Dans la démo ou un espace vide, jamais sur tes données.

1. **Espace vide, vue simple, iPad couché.** Crée une classe de deux noms fictifs, puis une pratique hybride. Sur « Ta pratique de notation », règle la reprise et enregistre. ⮕ « Enregistré » ne couvre ni « Ouvrir le tableau » ni un bouton « Régler ».
2. **Démo, Conception › Pratiques.** Ouvre un exemple de la démo. ⮕ « Supprimer » est grisé ; « Dupliquer » ne l'est pas. La description d'une pratique cumulative ne porte plus de parenthèse anglaise.
3. **Démo, même écran.** Duplique la pratique hybride et ouvre la copie. Coche le second bloc (« Utiliser ce bloc »). ⮕ L'annonce nomme les productions du cours ouvert et, s'il y en a, dit que celles des autres cours sont rangées aussi.
4. **Même copie.** Range toutes les productions dans le bloc Obligatoires, pour vider le bloc Sélection. ⮕ La phrase en clair dit que le bloc Obligatoires compte pour toute la note tant que le bloc Sélection est vide ; relis les mots proposés.
5. **Démo, tableau de notation en vue étendue.** Inscris un résultat dans une case, va dans Conception › Productions, change la pondération d'une production, reviens au tableau. ⮕ « Annuler » n'est plus offert. Sans ce détour, il l'est.
6. **Espace vide, vue étendue.** Un groupe-cours avec une pratique et aucune production, puis le tableau. ⮕ Le message se termine par la phrase sur « Consignes transmises ».

⚠ Supposé : que la hauteur de fenêtre de Chrome sur ton iPad soit proche de 1180 × 700, où j'ai reproduit le recouvrement du geste 1. Le geste 5 suppose que le tableau de la démo accepte une inscription en vue étendue ; s'il ne l'accepte pas, fais-le dans un espace vide.
