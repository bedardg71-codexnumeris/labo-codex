# Consigne de codage : 1.305, le ménage du code (lot A de janvier)

27 décembre 2026. **Contenu accepté et feu vert de codage donné par Grégoire le 27 décembre (7 h 45), à lancer une fois la 1.304 en ligne. La mise en ligne n'est pas approuvée.**

## 1. En bref

- Les treize fiches du lot A ne pèsent pas pareil. Quatre semblent presque réglées ; trois petits défauts visibles s'y cachent ; #628 est la plus grosse et la plus risquée.
- **Coupe acceptée** : la 1.305 prend le code mort, les petits défauts et la moitié « grilles » de #628. Une 1.306 prend l'autre moitié de #628 (conteneurs cachés des productions et des rétroactions). #766 et le nettoyage des essais (#616) sortent de la version.
- Aucune note ne doit changer. C'est un but, à prouver au codage (§ 6), pas un fait déjà établi.

**Ce qui est établi et ce qui ne l'est pas.** Les mesures viennent d'une lecture du code de la 1.303.0 (`95c55b36b`). Rien n'a été lancé dans un navigateur et aucun essai n'a été joué. « Sans appelant » veut dire : aucune mention trouvée dans `js/` ni dans `index.html`. Les endroits marqués **[à prouver]** sont des inférences.

## 2. Ce que Grégoire a tranché (27 décembre)

1. **Étendre son accord du 10 décembre sur les noms protégés.** ACCORDÉ à 7 h 44 (« Oui, les neuf »). L'accord du 10 décembre ne nomme que `chargerGrilleTemplate`. Huit autres noms de `noms_stables.json` sont morts avec elle ou comme elle :
   - ancien éditeur de grilles : `chargerListeGrillesTemplates`, `chargerGrilleEnEdition`, `dupliquerGrille`, `supprimerGrille`, `fermerModalGrilles`, `afficherGrillesCriteres` ;
   - productions : `gererPortfolio`, `chargerArtefactsDisponibles`.

   Aux conditions du 10 décembre : preuve au navigateur d'abord, sentinelle, rien ne change à l'écran. Un nom dont la preuve échoue reste en place et on le dit à Grégoire.
2. **La coupe en deux versions** (1.305 puis 1.306). ACCEPTÉE par Grégoire le 27 décembre, 7 h 40.
3. **#766 hors de la 1.305.** ACCEPTÉ par Grégoire le 27 décembre, 7 h 40. Elle change la bordure et les marges des champs de saisie dans toute l'application. Le 6 septembre, Grégoire l'avait laissée inscrite, sans lot ; le plan de janvier, accepté le 25 décembre, la remet au lot A. Elle sort donc de la version. Si elle revient, ce sera sur une planche avant/après.

## 3. Ce que l'enseignant·e verra changer

| Où | Avant | Après |
|---|---|---|
| Alignement, « Dupliquer » une carte | la copie perd les notes de séance des leçons | la copie les garde |
| Bibliothèques des trimestres, des cours et des groupes | la fenêtre se ferme, se rouvre et revient en haut après chaque geste | elle garde sa position |
| Import, fenêtre des doublons | bouton « Renommer pour distinguer » | retiré (décision D3, déjà prise) |
| Import, fenêtre des doublons | une reprise créée par le bouton peut être dite « Plusieurs fichiers » | elle est reconnue comme une reprise |

Tout le reste doit être invisible.

⚠ Pour les cartes, le correctif tarit la source : les copies déjà faites ne retrouvent pas leurs notes. Les originaux ne sont pas touchés. Rien n'est réécrit d'office dans les données existantes.

## 4. Les lots de la 1.305

Cinq PR en brouillon, empilées dans cet ordre, du moins au plus risqué. Chacune doit pouvoir être retirée sans défaire les précédentes. Codage : Fable. Assemblage : Opus.

### Lot A. Code sans appelant (#469, #1128, #1368)

**#1128** : retirer `exporterToutesEchellesPDF` (`export-pdf.js:650`, exposée l. 848). Puis fermer la fiche.

**#469**, à retirer après preuve :
- `grilles.js` : `supprimerGrilleDepuisSidebar` (trois bancs la citent) ;
- `cartouches.js` : `obtenirCartouchesGrille`, `lireLigneCommentaire`, `lignesMatriceCartouche`, `ajouterCartoucheAGrille`, `exporterCartoucheActive`, `parserMarkdownCartouche` ;
- `productions.js` : `synchroniserGrilles`, `gererPortfolio` et `chargerArtefactsDisponibles` ;
- `import-export.js:2247` : `previsualiserConfigComplete` **[à prouver]**, car sa fenêtre partage l'id `modalPreviewConfigComplete` avec du code vivant (l. 2568 et 3082) ;
- `cartouches-bibliotheque.js` : `ajouterCartoucheALaBibliotheque` **[à prouver]**, l'analyse la donne atteinte ;
- `horaire.js` : l'ancien formulaire de séances (`afficherFormulaireSeancesDynamique`, `ajouterFormulaireSeance`, `confirmerSeances` et leurs aides, environ 300 lignes) **[à prouver]**. Le seul bouton trouvé vers `ajouterFormulaireSeance` est dessiné par ce formulaire lui-même.

Gardées : `dupliquerEchelle` et `supprimerEchelle` (décisions #476 et #586) ; les trois outils de console (`_sonder574`, `_diagnostiquerEchellesGrilles`, `_sonderEchellesDisciplinaires`), qui servent au diagnostic. Le dire dans la fiche.

**#1368** : retirer `detecterDefis`, `identifierPattern` et `genererCibleIntervention` du contrat (`pratique-registre.js:393-395`) et des quatre pratiques, plus les aides qui ne servaient qu'à elles.
- Piège : `obtenirDonneesProfil` (`pratique-pan-specifications.js`, vers l. 709) appelle `detecterDefis`. Vérifier d'abord qui l'appelle.
- `interpreterNiveau`, `appliquerDoubleVerrou`, `calculerNiveauRai`, `determinerCibleIntervention` : ne retirer que celles dont on prouve qu'elles n'ont plus d'appelant.
- Bancs à relire un à un : `banc-465`, `sentinelle-551`, `-626`, `-824` (exige leur présence), `-871`, `sentinelle-cumulative-classe-selon-l-echelle`, `statut-incomplet-travail-en-cours`, `sentinelle-bug-resolution`, `sentinelle-ssot-pratique-type-L2b1`. Un banc qui protège une règle encore vraie passe par le chemin vivant ; il n'est pas supprimé.

### Lot B. Import et doublons (#615)

- Retirer « Renommer pour distinguer » : bouton (`travaux-ui.js:4914`), `renommerDoublon` (l. 5700), `renommerFichierDansFile` (`travaux-import.js:3146`), règle CSS `.travaux-doublon-renommer`, mentions dans l'Aide s'il y en a.
- `_detecterPattern` (`travaux-doublons-ui.js:113-123`) : lire aussi `estReprise`, en gardant la lecture du suffixe `_-_Jeton_` pour les anciens fichiers. `estReprise` est bien écrit dans la fiche enregistrée (`travaux-stockage.js:392`).
- `lancerImport` (`travaux-ui.js:4009`) et `genererBoutonsActions` : l'élément `.travaux-import-actions` n'est créé nulle part. À prouver au navigateur, puis à retirer. `sentinelle-678` lit le corps de `lancerImport` : déplacer sa garde vers le chemin vivant.
- `livrableAdditionnel` : **garder** le drapeau, il sert pendant l'import (`travaux-import.js:1012, 1038`). Retirer seulement une recopie sans lecteur.
- `docs/DATA-OWNERSHIP.md` : le seuil écrit (200 Ko) n'est plus celui du code (25 Ki).

### Lot C. Clés et routage (#629 en partie, #393)

- **#629, M1** : retirer les deux tests en double contre `CLES_TEMPLATES_ARCHIVES` dans `cle()` et `cleSource()` (`trimestres.js:445, 530`) et garder la constante (diff au § 6.4 du rapport Z1). C'est l'aiguillage de toutes les clés : commit isolé, avec la même liste de clés résolues avant et après, sur un trimestre actif, un archivé et un clos.
- **#629, garde muette** `IDS_GABARITS_HARDCODES` : la rendre lisible (avertissement en console ou commentaire). Aucun changement de comportement.
- **#393** : retirer les lectures de secours de la clé nue `seancesHoraire` (`calendrier-vue.js:188`, `presences-apercu.js:209, 300`, `saisie-presences.js:310, 403, 435, 1421`) en passant par `obtenirSeancesHoraire`. `migrerDonneesSeances` (`horaire.js:500-537`) réécrit encore la clé nue : la faire écrire dans la clé du trimestre, ou la retirer si `migrerResidusClesNues` couvre tous ses cas **[à prouver]**.
- **À garder** : les lectures de `migrations.js:266` et `665`, nécessaires aux anciens codex.

### Lot D. Trois petits défauts visibles (#629 M7, #470)

- **Carte dupliquée** : `dupliquerCarte` (`planification-carte.js:8956`) appelle `copierSeancesLecons` (`planification-donnees.js:615`) avec le trimestre actif comme source, avant de charger la copie. La fonction lit `<carte source>::<leçon>`, écrit `<copie>::<leçon>` et n'écrase rien. Essais : notes et objectifs présents dans la copie, original inchangé, modifier la copie ne touche pas l'original. Remplacer au passage le `prompt()` natif par la fenêtre de l'application.
- **Bibliothèques** (CT-18) : garder le défilement et les sections ouvertes après un geste, dans `trimestre-v2-liste.js:214`, `trimestre-v2-groupes-cours.js:1158, 1191, 1227, 1254` et `cours.js:367, 789`. `bibliotheque-ui.js` sait déjà garder et remettre un défilement (l. 1518-1558) : réemployer ce mécanisme. À vérifier sous WebKit, puis sur l'iPad.

**Laissé de côté, à demander plus tard** : supprimer une carte ne supprime pas ses notes de séance. Elles restent en base, invisibles. Ce qu'une suppression emporte est une décision de Grégoire ; rien ne presse.

### Lot E. L'ancien éditeur de grilles (#628, première moitié)

Un groupe d'environ 440 lignes de `grilles.js` s'appelle lui-même. Une partie de ses boutons s'écrit dans `#listeGrilles`, absent de la page. Les autres s'écrivent dans `#vueGrillesCriteres`, sous un bloc caché (`index.html:4988`). Un commentaire du 19 novembre (l. 937) dit l'avoir vérifié au navigateur pour la duplication.

1. **Prouver d'abord** (condition du 10 décembre) : poser une trace dans chaque fonction, parcourir au navigateur la création, la modification, la duplication, la suppression et l'import d'une grille. Joindre le relevé à la PR. Une trace imprévue arrête le lot.
   - Deux fonctions tourneront, c'est attendu : `chargerListeGrillesTemplates` et `afficherToutesLesGrillesCriteres`, au démarrage et à l'enregistrement. Pour elles, la question est : leur résultat atteint-il l'écran, une donnée ou un état ? `chargerGrilleTemplate` n'est appelée que par des fonctions du groupe (l. 835, 1019, 1399) et par un bouton caché : elle ne devrait jamais tourner.
2. **Retirer** : les sept noms protégés du groupe, puis `afficherToutesLesGrillesCriteres`, `ajouterCritereAGrille`, `retourVueHierarchique`, leurs appels (l. 638, 916, 1013, 1019, 1586, 1594, 7879-7880), les expositions sur `window` et le conteneur `#vueGrillesCriteres`.
3. **Garder** : `sauvegarderGrilleTemplate`, `sauvegarderNomGrille`, `afficherListeCriteres`, `chargerGrillePourModif`, `dupliquerGrilleDepuisSidebar`, `dupliquerGrilleActive`.
4. **`noms_stables.json`** : retirer les neuf lignes accordées (§ 2), y compris les deux du lot A, chacune dans la PR qui retire sa fonction.
5. **Bancs** : `sentinelle-625-etats-edition-purges` (cas passant par `chargerGrilleTemplate`), `grille-mixte-en-points-1103.spec.js:48`, `bareme-grille-neuve-1120`, `critere-algorithmique-etape-0` et `-noms`, ainsi que onze fichiers qui citent `dupliquerGrille`. Même règle qu'au lot A : passer par le chemin vivant.
6. Sentinelle : aucun de ces noms ne revient dans `js/`, `index.html` ni `noms_stables.json`.

Retrait fonction par fonction, commentaire d'en-tête compris, jamais par plage de lignes.

### Fermetures, avec le lot A (documents seulement)

À relire puis fermer, ou à réduire à leur reste réel : **#481**, **#402**, **#805** et **#393** (une fois le lot C fait). Pour #481, vérifier que `event` est bien un paramètre dans `grilles.js:1821`, `cartouches.js:1812` et `echelles.js:898`. Pour #402, il reste une plage de dates à une seule borne ignorée sans le dire (`trimestre.js:276`) : l'inscrire comme reste, sans la corriger ici.

## 5. Ce qui sort de la 1.305

| Fiche | Où elle va | Pourquoi |
|---|---|---|
| #628, seconde moitié | 1.306 | Les conteneurs cachés des rétroactions gardent l'état : `chargerCartouchesRetroaction` y lit la grille choisie. Il faut déplacer cet état avant de retirer le HTML. Côté productions, `afficherTableauProductions` porte aussi un avertissement vivant, à déplacer. |
| #616 | sans version, quand le nuage est libre | Une vingtaine de bancs à reprendre, aucun effet dans l'application. |
| #766 | sans version (§ 2, point 3) | Visible partout. |

Ordre imposé pour la 1.306 : déplacer l'état, rediriger les lectures, retirer le dessin caché, puis le HTML. Consigne à écrire après la 1.305.

## 6. Preuves exigées

- **Avant chaque retrait** : recherche du nom dans `js/`, `index.html`, `data-action`, les chaînes et `window.` ; pour les ensembles, une trace au navigateur.
- **Notes identiques** : dans la démo, toutes les notes et tous les indices, pour chaque pratique, avant et après chaque lot. Un écart arrête le lot.
- **Essais** : Vitest complet depuis `tests/` à chaque PR ; suites Chromium et WebKit entières au sommet de la pile, triées contre la même suite jouée sur la base. Chaque sentinelle neuve doit avoir été vue rouge.
- **Anciens codex** : ouvrir des codex fictifs d'anciennes versions (lots C et E).
- **Données fictives seulement**, aucun nom réel : le dépôt est public.
- **Verdict Safari du Mac**, puis essai sur l'iPad : dupliquer une carte, travailler dans une bibliothèque, traiter un doublon.

## 7. Branche et voisinage avec la 1.304

- **Départ** : `main` une fois la 1.304 en ligne ; à défaut, sa branche d'assemblage. Pas avant, pour ne pas mesurer un code qui bouge. Refaire alors les recherches : les numéros de ligne auront changé.
- **Seuls fichiers communs avec les lots A, B et C de la 1.304** : `index.html` (jetons et balises) et `BACKLOG.md`. Le lot D de la 1.304 reste à comparer, il n'avait pas de branche au moment de la mesure.
- Chaque PR qui touche une balise de script : `node scripts/rendre-les-balises-inertes.mjs`.
- `js/config.js` et `js/navigation.js` ne sont pas touchés.
- Ni fusion, ni numéro, ni mise en ligne sans l'accord de Grégoire.

## 8. À remettre à Grégoire à la fin du codage

Une seule liste numérotée, en mots simples : les changements visibles du § 3, les mots neufs s'il y en a, les suppositions faites en route, puis ce qui a été laissé en place et pourquoi.
