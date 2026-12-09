# Rapport — l'export anonymisé pour la recherche, format 1.4 (6 déc. 2026)

**Les quatre fiches sont codées, et #1073 est corrigée. Quatre points restent à trancher par toi (§ 5), dont un écart à la consigne : un lecteur 1.3 qui parcourt `resultats_ulterieurs` sans garde casse.** Rien n'est en ligne : aucun push sur `main`, une demande de fusion en brouillon. Aucun arrêt (aucune note ne bouge, aucun texte d'étudiant·e, aucune donnée enregistrée réécrite, aucun champ nominatif laissé dans l'export). Une suppression au sens strict : l'export ne lit plus trois champs, par décision du 15 oct. (#1074) — c'est la fiche elle-même.

- **Branche** : `lot/export-recherche-2026-12-06`, partie de `origin/main` (`e874691c2`, la 1.266.1). Commits : `87bd43b` (#1073), `aa2ffbc` (les quatre fiches, format 1.4), un rapport provisoire, puis le commit des corrections de la relecture croisée avec ce rapport.
- **Fichiers de code touchés** : `js/trimestres.js`, `js/export-resultats-finaux.js` ; dans `index.html`, deux jetons `?v=` (`20261205b`, le jour du build exigé par le crochet anti-cache). Aucun fichier interdit, aucune zone protégée.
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
- **Fait** : `capturesHebdomadairesExportees` (`js/trimestres.js`) lit la clé du contexte actif, puis celles des groupes-cours du même cours. Une règle pour toutes : seules partent les lignes des élèves que l'export emporte, et une capture qui n'en garde aucune ne part pas. Chaque capture porte `contexte_capture`.
- **Essai** : même banc, bloc #1061 (8 essais) : les captures du contexte actif partent ; celles d'un groupe-cours sans élève exporté ne partent pas ; « Cours (tous groupes) » sous la forme réelle d'`infoCours` ; un même DA dans un autre cours ; une capture sous le cours et une sous le groupe-cours ; un DA sorti de la liste ; l'élève supprimé (#1013) ; une clé absente ou illisible. Break-tests, sur le code final : retour à la clé nue (5 rouges) ; lignes hors liste (4 rouges) ; autre cours lu (3 rouges).
- **Commit** : `aa2ffbc`, puis le commit de la relecture (la règle unique).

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
| `meta.champs_retires`, `meta.champs_ajoutes`, `meta.notes_format` | ajout | `meta.champs_ajoutes` |

`version_format` passe de `1.3` à `1.4`, avec la liste en commentaire au-dessus (`js/trimestres.js`, vers l. 2125), comme les versions d'avant. **Un lecteur du format 1.3 ne casse pas, à une exception près, dite** : un essai le parcourt champ par champ, y compris `e.profil.programme` (lu « absent ») ; un second essai montre qu'un lecteur qui parcourt `resultats_ulterieurs` sans garde lève une erreur (§ 5, point 1). `meta.notes_format` dit en clair, dans le fichier, ce qui change de valeur sans changer de nom. `meta.champs_ajoutes` répond à la réserve de #584 : dans un fichier d'avant 1.4, l'absence des repères ne veut pas dire « aucun repère posé ».

**Source ou stock** (« tarir n'est pas réparer ») : source seulement. Les fichiers déjà remis à des chercheurs gardent le programme, les services adaptés, les résultats ultérieurs et les niveaux des copies non recevables, et n'ont aucune capture. Rien dans l'application ne peut les atteindre.

## 4. Preuves

- **Vitest entier**, depuis `tests/` : voir § 7 (compte final après la relecture).
- **Chromium** : `export-recherche-format-1-4.spec.js` (2 essais, le vrai bouton dans la démo, puis l'espace vide) ; les bancs d'export et d'archivage : voir § 7.
- WebKit n'est pas installé dans ce conteneur : le verdict WebKit se prend sur le Mac.

## 5. La relecture croisée

Un sous-agent neuf, sans mon contexte, a relu le diff entier (`e874691c2..aa2ffbc`) contre le texte du mandat et les entrées du BACKLOG. Onze constats, aucun bloquant. Il a aussi vérifié et trouvé corrects : aucun fichier interdit, `index.html` limité aux jetons, ni `console.*` ni écriture en base, le zéro-dette, les trois sites de #1249, tout `exportData` relu sans champ nominatif.

**Corrigés** :

| Constat | Ce que j'en ai fait |
|---|---|
| 2. Trois changements de valeur n'étaient dits que dans le code | `meta.notes_format` : cinq phrases dans le fichier (essai, break-test) |
| 6. La règle des captures dépendait du mode ; une ligne d'un DA sorti de la liste partait dans le contexte actif, avec un code neuf | une règle unique : seules les lignes des élèves exportés ; commentaire réécrit ; essai, break-test |
| 7. Deux essais de #1061 ne prouvaient pas leur titre (forme d'`infoCours` irréelle ; « autre cours » non discriminant) | forme réelle ; même DA dans deux cours ; capture sous le cours et sous le groupe-cours |
| 8. L'en-tête du banc citait un rapport absent de HEAD | le rapport est commité |
| 9. Commentaire inexact dans #1073 | réécrit |
| 10. Noms cherchés entre guillemets, pause fixe dans le banc Chromium | recherche nue, prénom ajouté ; la pause est devenue une condition (le crochet de push l'avait refusée aussi) |

**À trancher par toi** (laissés, décrits, avec recommandation) :

1. **Écart à la consigne : `resultats_ulterieurs` absent casse un lecteur 1.3 strict.** Le format 1.2 promettait « jamais un champ absent ». Deux demandes du mandat se contredisent ici : « ne contient plus aucun des champs retirés » et « un lecteur 1.3 ne doit pas casser ». J'ai gardé l'absence : une liste vide se lirait « aucun résultat ultérieur » dans une analyse longitudinale, sans bruit ; une erreur fait ouvrir le fichier, où `champs_retires` et `notes_format` le disent. **Recommandation : garder l'absence.** L'inverse tient en une ligne (`resultats_ulterieurs: []`) et un essai à inverser, déjà écrit.
2. **Les repères exportés peuvent contredire ceux que l'application applique.** Pour une échelle de départ restée sans seuils, l'export écrit `null` alors que `pattern` et `rai` des captures ont pu être calculés avec D et M prêtés. C'est dit dans `notes_format`. **Recommandation : laisser** (exporter un seuil que personne n'a posé serait exporter une supposition) ; l'autre voie serait un troisième champ, « seuils appliqués ».
3. **Une capture ancienne peut porter la note d'une copie déclarée non recevable ensuite.** Une capture garde ses valeurs jusqu'à « Recalculer les captures » ; son P peut inclure la copie. #1061 ouvre ce chemin (avant, rien ne partait). Source ou stock : stock, chez l'enseignant·e. Dit dans `notes_format`. **Recommandation : laisser**, et dire à qui exporte de recalculer les captures d'abord ; réécrire les captures d'office est exclu.
4. **Les gestes RLO d'une copie non recevable partent toujours** (`actions`, `ratios_cognitifs`), sans son niveau. Ce ne sont pas des niveaux, mais c'est une observation de la copie ; ta décision du 8 nov. ne le dit pas. **Recommandation : les retirer aussi** (`observe` resterait) ; je ne l'ai pas fait sans toi.

Constat 11 (rien dans le diff pour #1086 et #1076) : conforme, ils sont au § 2.

## 6. Suppositions nommées, trouvailles, textes

**Suppositions** (chacune se corrige en une ligne) :

1. **La note d'une copie non recevable ne part pas** (`null`), parce qu'elle est calculée de ses niveaux ; précédent : `sansNoteNiNiveauxSiNonRecevable` (`js/synthese-retroaction-data.js`). Pas 0 : ce que la pratique en fait se lit dans les indices.
2. **Un « soupçon » ne part pas comme statut** : ce n'est pas une non-recevabilité, et l'exporter serait une donnée neuve qui sort.
3. **`profil` reste, vide**, pour le lecteur 1.3 ; **`resultats_ulterieurs` n'est pas gardé en liste vide** (§ 5, point 1).
4. **Les repères partent tels qu'enregistrés**, sans les seuils prêtés à l'échelle de départ : « une supposition exportée est indiscernable d'une mesure » (commentaire de #542, même fonction).
5. **« Chaque groupe-cours exporté »** : le contexte actif, plus les groupes-cours du même cours. Ce sont les élèves déjà filtrés qui décident des lignes, pas une recopie de la règle « tous groupes ». Conséquence : une ligne de capture d'un DA qui n'est plus dans la liste ne part pas, alors que ses présences et ses évaluations partent encore (code d'avant, non touché ; #1013 ne couvre que les élèves supprimés depuis le 2 oct.).
6. **Le nom `contexte_capture`** plutôt que `id_groupe_cours` : dans la démo, les captures sont rangées sous l'identifiant du COURS (`demo_snapshots_demo-cours`), pas d'un groupe-cours.
7. **Colonne « Cours » du CSV** : le nom du cours, comme dans la démo ; le code seulement s'il n'y a pas de nom.

**Trouvailles** (code étranger au lot ; issue nommée) :

- **Inscrire et continuer** — `contexte.cours` de l'export recherche a le défaut jumeau de #1073 : hors de la démo, `code` reçoit l'identifiant interne du cours et `titre` et `groupe` sont absents (`js/trimestres.js:2165-2167` lit `sigle`, `titre`, `groupe`). Mesuré dans l'espace vide : `{"code":"COURS_…"}`. Non corrigé : ce n'est aucune des quatre fiches, et y mettre le groupe ferait sortir une donnée de plus d'un export anonymisé. Recommandation : `code` et `titre` depuis `codeCours` et `nomCours` (technique) ; le groupe, à toi de dire. Pas d'identifiant pris au BACKLOG cette nuit (d'autres sessions en prennent).
- **Inscrire et continuer** — le bouton « Générer l'export anonymisé » appelle `exporterFormatRecherche` directement : `lancerExportRecherche` et sa fenêtre de résultat (qui dit de garder la table de correspondance en lieu sûr) ne sont appelés par personne. Deux fichiers se téléchargent sans un mot. Non touché : c'est le terrain de #1060 et #591 (hors lot), et `index.html` est limité aux jetons.
- **Commenter et oublier** — `js/presences-rapport.js:190` teste `typeof obtenirContexteCoursActif === 'function'`, toujours faux : `modes.js` est une IIFE qui n'expose pas cette fonction. Je l'ai appris en écrivant #1061 (mon premier jet l'appelait ; l'essai l'a attrapé). Je ne l'ai pas exposée : ce serait réveiller ce code dormant.

**Textes que lit l'enseignant·e** : aucun texte d'interface n'est changé ni proposé (aucun `MOT PROPOSÉ 2026-12-06`). Les textes de Réglages › Données et de l'Aide ne nomment aucun des champs retirés ; ils restent vrais. Les seuls mots neufs sont des noms de champs du fichier JSON, pour les chercheur·es : `non_recevable`, `contexte_capture`, `seuil_minimal_reussite`, `seuil_maitrise`, `champs_retires`, `champs_ajoutes`. Aucune ligne de Nouvelles n'est écrite : elle se décide à l'assemblage.

## 7. Comptes finaux

- **Vitest entier**, depuis `tests/`, sur l'arbre final : 1 018 fichiers, 13 790 tests, tous verts. (Sur `e874691c2` : 1 017 fichiers.)
- **Chromium, bancs du lot** : `export-recherche-format-1-4.spec.js` 2 sur 2 ; `eleve-supprime-masque-1013.spec.js` (il joue l'export recherche) 2 sur 2, sur l'arbre final.
- **Chromium, bancs d'export et d'archivage** (16 fichiers, sur `aa2ffbc`) : 43 verts, 3 rouges. **Les trois sont rouges aussi sur `origin/main`** (rejoués dans un arbre à part) et ne touchent aucun fichier du lot : `1028-archiver-copies.spec.js:245` (attend « 193,0 Ko », lit « 188,5 Ko »), `e1-archiver-trimestre.spec.js:141`, `reserve-1025-ouvrir-archive-par-tranches.spec.js:159`. Non corrigés.
- **Break-tests** : 14 joués, chacun fait rougir au moins un essai ; le code est revenu à l'octet près après chacun.
- Le crochet de commit ne compare pas les noms à la liste privée (elle n'existe pas dans ce conteneur) : tous les noms des essais sont fictifs (`Tremblay-Banc`, `Alpaga`, `DEMO…`).

## 8. Trois gestes pour toi (aperçu, Chrome sur l'iPad, dans la démo)

Chacun a été joué sous Chromium d'abord (`export-recherche-format-1-4.spec.js`, premier essai).

1. **Entre dans la démo, puis Réglages › Données › « Captures et recherche » › « Générer l'export anonymisé ».** Deux fichiers se téléchargent. Attendu : `monitorage_demo_anonyme_<date>.json` et `table_correspondance_demo_PRIVE_<date>.json`.
2. **Ouvre le fichier `…_anonyme_…` et cherche `snapshots_hebdomadaires`.** Attendu : une liste pleine (30 captures dans la démo, 10 élèves chacune) ; avant, `[]`. Plus haut, `version_format` vaut `1.4`.
3. **Dans le même fichier, cherche `programme`, puis `"non_recevable": "plagiat"`.** Attendu : `programme` n'apparaît qu'une fois, dans `champs_retires` ; la copie « plagiat » de la démo porte `criteres` à `{}` et `note_finale` à `null`.

## 9. Reprise du 8 déc. 2026 : tes quatre réponses codées

Tes réponses du 8 déc. (11 h 38 et 11 h 39), toutes « oui » aux recommandations du § 5.

**Remise à jour** : `origin/main` (`bf22d44fa`, la 1.268.0) réuni dans la branche, sans conflit. La 1.269.0 n'était pas encore sur `main` à 16 h 45 (UTC) ; elle touche `index.html` seulement en commun avec ce lot (jetons `?v=` de fichiers différents) : une réunion de plus, le moment venu, devrait passer sans conflit (supposition, non essayée).

**Ce qui a changé** (`js/trimestres.js`) :

1. Point 1 : rien (`resultats_ulterieurs` reste absent).
2. Point 2 : rien dans le calcul ; `notes_format` disait déjà que les repères sont `null` pour une échelle de départ sans seuils (vérifié, phrase inchangée).
3. Point 3 : une phrase de plus dans `notes_format` : les captures gardent leurs valeurs, l'export ne les recalcule pas ; si des copies ont été déclarées non recevables depuis, cliquer « Recalculer les captures » (Réglages › Captures et recherche) avant d'exporter. Aucune réécriture automatique.
4. Point 4 : dans `profilsRLO`, une copie non recevable part avec `actions` et `ratios_cognitifs` à `null` ; seule `observe` reste. Dit aussi dans `notes_format` et dans le commentaire de version.

Jeton : `js/trimestres.js?v=20261208a`.

**Tests**

- Vitest entier, depuis `tests/` : 1 026 fichiers, 13 920 tests, 13 919 verts. Le seul rouge, `sentinelle-anticache-fichiers-modifies`, attend des jetons du jour du build pour `js/trimestres.js` et `js/export-resultats-finaux.js` : il est rouge aussi sans mes changements (fichiers du lot du 6 déc.) et passe au vert à la release (`release.mjs --build-only`).
- Essai neuf : `sentinelle-export-recherche-format-1-4.test.js` › « une copie non recevable part sans ses gestes d'annotation ». Break-test : la garde retirée, il rougit (1 rouge sur 25), code remis à l'octet près.
- Chromium (simple indice ; WebKit se juge sur le Mac) : `export-recherche-format-1-4.spec.js` 2 sur 2, avec un contrôle neuf de la phrase « Recalculer les captures » ; `exports-2026-12-01`, `aide-exporter-archiver-893`, `lot-a2-verifier-archive` verts ; `e1-archiver-trimestre.spec.js:141` rouge, rouge aussi sur `origin/main` (rejoué dans un arbre à part), connu au § 7.
- Aucun nom d'élève réel : les essais gardent leurs noms fictifs (`Tremblay-Banc`…).

**Aperçu Netlify** : non joignable depuis le nuage ; l'adresse se lit sur la demande de fusion (deploy-preview).

**Trois gestes pour toi sur l'aperçu** (Chrome sur l'iPad, dans la démo ; les deux premiers joués sous Chromium par le banc) :

1. Entre dans la démo, puis Réglages › Données › « Captures et recherche » › « Générer l'export anonymisé ». Deux fichiers se téléchargent.
2. Ouvre le fichier qui contient « anonyme » dans son nom et cherche « Recalculer les captures ». Attendu : une phrase qui dit de cliquer ce bouton avant d'exporter si des copies ont été déclarées non recevables depuis.
3. Dans le même fichier, cherche « plagiat ». Attendu : la copie plagiée de la démo n'a ni niveaux ni note (`criteres` vide, `note_finale` à `null`).

## 10. #1060 : la table de correspondance à part (8 déc. 2026)

Ta décision (« Oui », 11 h 50) : la table qui relie chaque code anonyme au vrai DA ne se télécharge plus avec l'export.

**Ce qui a changé**

- `exporterFormatRecherche` (`js/trimestres.js`) ne télécharge plus que le fichier anonyme. La table reste gardée dans l'application sous `tableCorrespondance_<trimestre>` (clé et contenu inchangés ; chaque export la remplace, comme avant).
- Nouveau bouton, Réglages › Données › « Captures et recherche », sous « Générer l'export anonymisé » : « Télécharger la table de correspondance ». Il ouvre une mise en garde ; rien ne part sans « Télécharger ». Sans export préalable, un message le dit.
- La fenêtre de résultat de `lancerExportRecherche` (que rien n'appelle encore, trouvaille du § 6) et l'Aide (« Ce qui sort de l'application ») disent désormais la même chose.
- Pas de chiffrement de la table : non décidé, hors de cette réponse.
- Stock : les tables déjà téléchargées chez les gens restent dans leurs Téléchargements ; rien n'est réécrit.

**Textes que lit l'enseignant·e, `MOT PROPOSÉ 2026-12-08`** (à corriger si tu veux)

- Bouton : « Télécharger la table de correspondance ».
- Mise en garde : « Cette table relie chaque code anonyme au vrai numéro de DA. Garde-la sur ton ordinateur et ne l'envoie jamais avec l'export pour la recherche. » Boutons « Annuler » et « Télécharger ».
- Sans export : « Aucune table de correspondance. Génère d'abord l'export anonymisé : la table de ce trimestre est créée en même temps. »
- Aide, paragraphe de l'export : « … un fichier qui ne porte ni nom ni DA ; chaque DA y devient un code tiré d'une clé secrète. La table de correspondance (« …_PRIVE_… »), qui garde cette clé et le DA de chaque code, reste dans l'application : « Télécharger la table de correspondance » la donne à part. Elle est nominative : ne l'envoie jamais avec l'export. Chaque export tire une nouvelle clé. » (Le fichier TEXTES du 28 oct. reste intact ; la retouche est appliquée dans sa sentinelle.)

**Tests**

- Vitest : quatre essais neufs (`sentinelle-export-recherche-format-1-4`, bloc #1060) : un seul fichier à l'export, table gardée ; « Annuler » ne donne rien ; confirmée, la table part telle que gardée, rien n'est écrit ; sans export, un message et aucun fichier. Trois bancs qui lisaient la table comme second téléchargement la lisent dans la base (`sentinelle-902`, `sentinelle-913`, `eleve-supprime-masque-1013`). Break-tests : téléchargement d'office remis, 41 rouges ; confirmation sautée, 1 rouge ; code remis à l'octet près.
- Vitest entier : 13 924 / 13 925 ; seul rouge, l'anti-cache (§ 9), qui tombe à la release.
- Chromium : `export-recherche-format-1-4.spec.js` joue le vrai bouton (mise en garde, « Annuler », puis « Télécharger ») ; l'horloge de la page est tenue et avancée de 2 s pour prouver qu'aucun second fichier ne suit (break-test : l'ancien téléchargement remis, rouge). `eleve-supprime-masque-1013.spec.js` vert.

**Geste pour toi sur l'aperçu** (en plus des trois du § 9) : après « Générer l'export anonymisé », un seul fichier arrive. Touche « Télécharger la table de correspondance » : la mise en garde s'ouvre ; « Annuler » ne télécharge rien, « Télécharger » donne le fichier `…_PRIVE_…`.

## 11. Gestes joués par Grégoire sur l'aperçu (9 déc. 2026, 17 h 41 à 17 h 46, Chrome sur l'iPad, démo)

Aperçu `deploy-preview-89` (branche réunie à la 1.269.0, `678141f`). Les quatre sont verts : un seul téléchargement à l'export ; le bouton de la table, sa mise en garde (« Annuler » ne donne rien, « Télécharger » donne le fichier `…_PRIVE_…`) ; la phrase « Recalculer les captures » dans le fichier ; la copie « plagiat » sans niveaux ni note. Les textes du § 10 sont acceptés tels quels (« ça convient », 17 h 43) : les marques `MOT PROPOSÉ 2026-12-08` peuvent tomber. Recommandé (9 déc., 17 h 30, sans objection de Grégoire) : le lot part dans la 1.271, pas dans la 1.270 en cours de verdict.
