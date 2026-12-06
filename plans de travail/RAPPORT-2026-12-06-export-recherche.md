# Rapport — l'export anonymisé pour la recherche, format 1.4 (6 déc. 2026)

**Les quatre fiches sont codées, et #1073 est corrigée.** Rien n'est en ligne : aucun push sur `main`, une demande de fusion en brouillon. Aucun arrêt (aucune note ne bouge, aucun texte d'étudiant·e, aucune donnée enregistrée réécrite, aucun champ nominatif laissé dans l'export). Une suppression au sens strict : l'export ne lit plus trois champs, par décision du 15 oct. (#1074) — c'est la fiche elle-même.

- **Branche** : `lot/export-recherche-2026-12-06`, partie de `origin/main` (`e874691c2`, la 1.266.1). Trois commits : `87bd43b` (#1073), `aa2ffbc` (les quatre fiches, format 1.4), puis le commit de la relecture croisée et de ce rapport.
- **Fichiers de code touchés** : `js/trimestres.js`, `js/export-resultats-finaux.js` ; dans `index.html`, deux jetons `?v=` (`20261205a`, le jour du build exigé par le crochet anti-cache). Aucun fichier interdit, aucune zone protégée.
- **Reste, hors de portée de cette session** : Safari réel et l'iPad ; le verdict WebKit du Mac ; la fusion.

## 1. Par fiche

### #1249 — une copie non recevable ne transmet plus ses niveaux

- **Mesuré** : sur `e874691c2`, `observations.evaluations` (l. 2254 à 2280) recopiait `criteres`, `note_finale` et `niveau_final` de toute copie, sans statut ; `performance_par_critere` (l. 2335) comptait ses niveaux ; `profilsRLO` (l. 2549) portait son `niveau_final`. La règle « non recevable » vit dans `evaluationNonRecevable` (`js/pratiques/pratique-registre.js`, non touché) : `statutIntegrite` vaut `plagiat` ou `ia`.
- **Fait** : chaque évaluation exportée porte `non_recevable` (`null`, `"plagiat"` ou `"ia"`). Pour une copie non recevable : `criteres` vide, `note_finale` et `niveau_final` à `null` ; elle sort de `performance_par_critere` ; même règle dans `profilsRLO`. La copie reste dans la liste. La règle est lue au registre, pas recopiée (`statutNonRecevable`, `js/trimestres.js:1985`).
- **Essai** : `tests/unit/sentinelle-export-recherche-format-1-4.test.js`, bloc #1249 (4 essais). Break-tests, chacun joué seul : la distribution relit la copie (1 rouge) ; la liste garde niveaux et note (1 rouge) ; le statut ne part pas (2 rouges) ; le profil RLO garde le niveau (1 rouge). Sous Chromium, dans la démo : la copie « plagiat » sort avec `criteres: {}` et `note_finale: null`.
- **Commit** : `aa2ffbc`.

### #1074 — le programme, les services adaptés et les résultats ultérieurs ne partent plus

- **Mesuré** : `profil.programme` et `profil.services_adaptes` (l. 2232 à 2238), `resultats_ulterieurs` (l. 2240), nourri par la clé du trimestre et par le registre longitudinal (l. 2001 à 2019). Il n'existe pas de variante nominative de cet export : `exporterFormatRecherche` n'a qu'une option, `cleSecrete`. Les exports nominatifs (Léa, CSV de synthèse, codex) ne sont pas touchés.
- **Fait** : les trois champs ne partent plus. La lecture du registre longitudinal et de la clé `<trim>_resultatsUlterieurs` est retirée de l'export (la clé reste au registre des clés : le stock voyage avec l'archive). `profil` reste, vide. Le retrait est dit dans le fichier : `meta.champs_retires`.
- **Essai** : même banc, bloc #1074 (5 essais) : aucune des clés à aucune profondeur ; aucune des valeurs semées dans le texte ; chaque élève sort avec `id_anonyme`, `statut`, `profil` vide, rien d'autre ; ni DA, ni nom, ni prénom. `sentinelle-913-resultats-ulterieurs.test.js` est réancré : chaque source d'alors (stock, registre, les deux, stock repris) est rejouée et rien n'en sort. Break-tests : programme et services reviennent (3 rouges) ; résultats ultérieurs reviennent (7 rouges). Sous Chromium, dans la démo (chaque élève y a un programme) : aucune des trois clés, aucun programme dans le texte.
- **Commit** : `aa2ffbc`.

### #1061 — les captures hebdomadaires partent

- **Mesuré** : l'export lisait `cle('snapshots')` (l. 1988) ; le seul écrivain range sous `cle('snapshots') + '_' + obtenirIdContexteActif()` (`cleSnapshots`, `js/snapshots.js:87-93`). Dans la démo, sous Chromium, sur le code corrigé : 30 captures exportées, 10 élèves chacune ; avant, 0.
- **Fait** : `capturesHebdomadairesExportees` (`js/trimestres.js:2002`) lit la clé du contexte actif, entière ; puis celles des autres groupes-cours du même cours, dont elle ne garde que les lignes des élèves exportés (une capture qui n'en garde aucune ne part pas). Chaque capture porte `contexte_capture`.
- **Essai** : même banc, bloc #1061 (5 essais) : les captures du contexte actif partent ; celles d'un groupe-cours non exporté ne partent pas et son élève ne reçoit aucun code ; « Cours (tous groupes) » ; l'élève supprimé (#1013) ; une clé absente ou illisible. Break-tests : retour à la clé nue (3 rouges) ; fuite des lignes d'un groupe non exporté (3 rouges).
- **Commit** : `aa2ffbc`.

### #584 — les deux repères partent

- **Mesuré** : les repères vivent sur l'ÉCHELLE du trimestre, en codes de niveau : `seuilSuffisance` (« Seuil minimal de réussite », `js/echelles.js:2772`) et `seuilMaitrise`. Deux autres lectures existent et ne sont pas exportées sous ces noms : les seuils PRÊTÉS (D et M) à une échelle de départ restée sans seuils, pour les écrans de l'enseignant·e seulement (`js/contexte-qualification.js:214`) ; et `seuilReussite` d'une pratique par spécifications, un pourcentage de la note du cours.
- **Fait** : chaque échelle de `contexte.echelles` porte `seuil_minimal_reussite` et `seuil_maitrise` (le code, ou `null`). Rien n'est retiré.
- **Essai** : même banc, bloc #584 (3 essais). Break-tests : les repères ne partent pas (2 rouges) ; des seuils prêtés à l'échelle de départ (1 rouge). Dans la démo : deux échelles à `D` / `M`, une à `null` / `null`.
- **Commit** : `aa2ffbc`. Un seul commit pour les quatre fiches : `version_format` 1.4 est un seul changement de format, et les quatre touchent la même fonction.

## 2. Les trois fiches mesurées

- **#1073 — corrigée** (`87bd43b`). Reproduit sous Chromium dans un espace vide (classe de banc) : `2390001,Alpaga,Alix,,,a2026,…`. Cause : la fiche de cours d'aujourd'hui range son nom sous `nomCours` et n'a pas de numéro de groupe ; `_collecterContexteActif` lisait `nom`, `titre`, `cours` et `groupe`. Dans la démo, les deux colonnes étaient remplies (sa fiche porte `titre` et `groupe`), ce qui a pu masquer le défaut. Fait : le contexte lit `nomCours` d'abord (l'ordre de `export-pdf.js`), le code en dernier repli ; chaque ligne retombe sur le groupe de la fiche de l'élève. Technique, aucune note ne change (essai). Essais : `export-resultats-finaux-333.test.js` (3 essais, break-test : 2 rouges) ; `export-recherche-format-1-4.spec.js`, second essai (Chromium, espace vide).
- **#1086 (A.36) — mesurée, non changée, recommandation : ne rien changer.** Sans pratique assignée, le CSV écrit une cellule vide et « non constructible » dans la colonne Statut (`js/export-resultats-finaux.js:97`) ; l'export recherche écrit `null`, et `calculs.unites` dit pourquoi. Ce sont des fichiers de données : un tiret dans une colonne numérique casserait R, pandas ou un tableur, et la règle #394 (« un P non constructible n'est pas un 0 ») est tenue. L'écran et le fichier ne disent pas la même chose avec les mêmes signes, mais ils disent la même chose. Si tu veux un tiret dans le CSV, c'est un choix sur ce que Léa accepte : il te revient.
- **#1076 — mesurée, conforme, rien à changer.** Le fichier destiné à Léa arrondit à l'entier (`note = r.P`, l. 101 ; en-tête « Note finale (arrondie à l'entier) » ; `sentinelle-723`, verte). Dans la démo : 65, 77, 86. ⚠ L'entrée #1076 du `BACKLOG.md` (l. 850) dit encore « au dixième partout » ; ta décision de 14 h 57 le 15 oct. (l. 10051) dit l'entier. Je n'ai pas réécrit l'entrée : le reste de #1076 (profil, PDF) n'est pas dans ce lot.

## 3. Le format 1.4

| Changement | Nature | Où c'est dit |
|---|---|---|
| `observations.etudiants[].profil.programme`, `.profil.services_adaptes`, `.resultats_ulterieurs` | **retrait** | `meta.champs_retires`, commentaire de version |
| `observations.evaluations[].non_recevable` ; `profilsRLO[].non_recevable` | ajout | `meta.champs_ajoutes`, commentaire |
| copie non recevable : `criteres` vide, `note_finale` et `niveau_final` à `null` | changement de valeur, clés inchangées | commentaire |
| `calculs.snapshots_hebdomadaires` n'est plus vide ; `[].contexte_capture` | correctif et ajout | `meta.champs_ajoutes`, commentaire |
| `contexte.echelles[].seuil_minimal_reussite`, `.seuil_maitrise` | ajout | `meta.champs_ajoutes`, commentaire |
| `meta.champs_retires`, `meta.champs_ajoutes` | ajout | — |

`version_format` passe de `1.3` à `1.4`, avec la liste en commentaire au-dessus (`js/trimestres.js`, vers l. 2125), comme les versions d'avant. **Un lecteur du format 1.3 ne casse pas** : un essai le parcourt champ par champ, y compris `e.profil.programme` (lu « absent »). `meta.champs_ajoutes` répond à la réserve de #584 : dans un fichier d'avant 1.4, l'absence des repères ne veut pas dire « aucun repère posé ».

**Source ou stock** (« tarir n'est pas réparer ») : source seulement. Les fichiers déjà remis à des chercheurs gardent le programme, les services adaptés, les résultats ultérieurs et les niveaux des copies non recevables, et n'ont aucune capture. Rien dans l'application ne peut les atteindre.

## 4. Preuves

- **Vitest entier**, depuis `tests/` : voir § 7 (compte final après la relecture).
- **Chromium** : `export-recherche-format-1-4.spec.js` (2 essais, le vrai bouton dans la démo, puis l'espace vide) ; les bancs d'export et d'archivage : voir § 7.
- WebKit n'est pas installé dans ce conteneur : le verdict WebKit se prend sur le Mac.

## 5. La relecture croisée

À COMPLÉTER

## 6. Suppositions nommées, trouvailles, textes

**Suppositions** (chacune se corrige en une ligne) :

1. **La note d'une copie non recevable ne part pas** (`null`), parce qu'elle est calculée de ses niveaux ; précédent : `sansNoteNiNiveauxSiNonRecevable` (`js/synthese-retroaction-data.js`). Pas 0 : ce que la pratique en fait se lit dans les indices.
2. **Un « soupçon » ne part pas comme statut** : ce n'est pas une non-recevabilité, et l'exporter serait une donnée neuve qui sort.
3. **`profil` reste, vide**, pour le lecteur 1.3 ; **`resultats_ulterieurs` n'est pas gardé en liste vide** : une liste vide se lirait « aucun résultat », pas « non exporté ».
4. **Les repères partent tels qu'enregistrés**, sans les seuils prêtés à l'échelle de départ : « une supposition exportée est indiscernable d'une mesure » (commentaire de #542, même fonction).
5. **« Chaque groupe-cours exporté »** : le contexte actif, plus les groupes-cours du même cours dont des élèves partent. Ce sont les élèves déjà filtrés qui décident, pas une recopie de la règle « tous groupes ».
6. **Le nom `contexte_capture`** plutôt que `id_groupe_cours` : dans la démo, les captures sont rangées sous l'identifiant du COURS (`demo_snapshots_demo-cours`), pas d'un groupe-cours.
7. **Colonne « Cours » du CSV** : le nom du cours, comme dans la démo ; le code seulement s'il n'y a pas de nom.

**Trouvailles** (code étranger au lot ; issue nommée) :

- **Inscrire et continuer** — `contexte.cours` de l'export recherche a le défaut jumeau de #1073 : hors de la démo, `code` reçoit l'identifiant interne du cours et `titre` et `groupe` sont absents (`js/trimestres.js:2165-2167` lit `sigle`, `titre`, `groupe`). Mesuré dans l'espace vide : `{"code":"COURS_…"}`. Non corrigé : ce n'est aucune des quatre fiches, et y mettre le groupe ferait sortir une donnée de plus d'un export anonymisé. Recommandation : `code` et `titre` depuis `codeCours` et `nomCours` (technique) ; le groupe, à toi de dire. Pas d'identifiant pris au BACKLOG cette nuit (d'autres sessions en prennent).
- **Inscrire et continuer** — le bouton « Générer l'export anonymisé » appelle `exporterFormatRecherche` directement : `lancerExportRecherche` et sa fenêtre de résultat (qui dit de garder la table de correspondance en lieu sûr) ne sont appelés par personne. Deux fichiers se téléchargent sans un mot. Non touché : c'est le terrain de #1060 et #591 (hors lot), et `index.html` est limité aux jetons.
- **Commenter et oublier** — `js/presences-rapport.js:190` teste `typeof obtenirContexteCoursActif === 'function'`, toujours faux : `modes.js` est une IIFE qui n'expose pas cette fonction. Je l'ai appris en écrivant #1061 (mon premier jet l'appelait ; l'essai l'a attrapé). Je ne l'ai pas exposée : ce serait réveiller ce code dormant.

**Textes que lit l'enseignant·e** : aucun texte d'interface n'est changé ni proposé (aucun `MOT PROPOSÉ 2026-12-06`). Les textes de Réglages › Données et de l'Aide ne nomment aucun des champs retirés ; ils restent vrais. Les seuls mots neufs sont des noms de champs du fichier JSON, pour les chercheur·es : `non_recevable`, `contexte_capture`, `seuil_minimal_reussite`, `seuil_maitrise`, `champs_retires`, `champs_ajoutes`. Aucune ligne de Nouvelles n'est écrite : elle se décide à l'assemblage.

## 7. Comptes finaux

À COMPLÉTER

## 8. Trois gestes pour toi (aperçu, Chrome sur l'iPad, dans la démo)

Chacun a été joué sous Chromium d'abord (`export-recherche-format-1-4.spec.js`, premier essai).

1. **Entre dans la démo, puis Réglages › Données › « Captures et recherche » › « Générer l'export anonymisé ».** Deux fichiers se téléchargent. Attendu : `monitorage_demo_anonyme_<date>.json` et `table_correspondance_demo_PRIVE_<date>.json`.
2. **Ouvre le fichier `…_anonyme_…` et cherche `snapshots_hebdomadaires`.** Attendu : une liste pleine (30 captures dans la démo, 10 élèves chacune) ; avant, `[]`. Plus haut, `version_format` vaut `1.4`.
3. **Dans le même fichier, cherche `programme`, puis `plagiat`.** Attendu : `programme` n'apparaît qu'une fois, dans `champs_retires` ; `plagiat` apparaît une fois, sur une copie dont `criteres` est `{}` et `note_finale` est `null`.
