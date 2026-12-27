# Rapport : 1.305, le ménage du code (lot A de janvier)

27 décembre 2026. Consigne : `plans de travail/CONSIGNE-2026-12-27-menage-du-code.md`. Feu vert de codage de Grégoire le 27 décembre, 7 h 45. **Rien n'est fusionné ni en ligne : cinq PR en brouillon, empilées.**

**Dernier relais.** Départ : `main` à `9edeb4e` (1.304.0 en ligne). Branches, dans l'ordre de la pile : `lot/1.305-a-code-sans-appelant`, `lot/1.305-b-import-et-doublons`, `lot/1.305-c-cles-et-routage`, `lot/1.305-d-carte-et-bibliotheques`, `lot/1.305-e-ancien-editeur-de-grilles`. Chaque section ci-dessous est écrite par la PR de son lot.

**Ce qui est établi et ce qui ne l'est pas.** Les recherches de la consigne, faites sur la 1.303.0, ont été refaites sur la 1.304.0. « Sans appelant » veut dire ici : aucune mention du nom, hors commentaires, dans `js/` ni dans les pages HTML, sous aucune forme (identifiant, chaîne, gabarit, `data-action`), ailleurs que dans sa définition, son exposition sur `window` et les fonctions elles-mêmes retirées (les cycles comptés comme morts). La mesure est faite sur l'arbre syntaxique, pas par plage de lignes. Les essais au navigateur sont joués sous Chromium, dans le nuage : WebKit n'y existe pas. **Le verdict Safari du Mac et l'essai sur l'iPad restent à faire à l'assemblage.**

## Lot A. Code sans appelant (#469, #1128, #1368)

### Ce qui est retiré

| Fichier | Retiré | Preuve |
|---|---|---|
| `js/export-pdf.js` | `exporterToutesEchellesPDF` et l'entrée `ExportPDF.exporterToutesEchelles` (#1128) | aucune lecture de l'entrée |
| `js/grilles.js` | `supprimerGrilleDepuisSidebar` | aucun bouton, aucune chaîne |
| `js/cartouches.js` | `obtenirCartouchesGrille`, `lireLigneCommentaire`, `ajouterCartoucheAGrille`, `exporterCartoucheActive`, `parserMarkdownCartouche` | `lireLigneCommentaire` n'était appelée que par `parserMarkdownCartouche` |
| `js/productions.js` | `synchroniserGrilles`, `gererPortfolio`, `chargerArtefactsDisponibles` | deux noms protégés, retrait accordé le 27 déc. ; leurs deux lignes sortent de `noms_stables.json` |
| `js/import-export.js` | `previsualiserConfigComplete` | **[à prouver] levé** : la fenêtre `modalPreviewConfigComplete` est dessinée par `afficherModalPreviewConfigComplete` et `afficherModalPreviewLocalStorageBrut`, toutes deux appelées par `previsualiserImport` (vivante, branchée sur `#fichierImport`) ; la fonction retirée n'en était qu'une troisième entrée, sans appelant |
| `js/horaire.js` | l'ancien formulaire de séances : `afficherFormulaireSeancesDynamique`, `genererFormulaireSeance`, `rafraichirFormulairesSeances`, `ajouterFormulaireSeance`, `supprimerFormulaireSeance`, `annulerAjoutSeance`, `confirmerSeances`, `genererOptionsGroupes`, `genererOptionsHeureDebut`, `genererOptionsHeureFin`, `genererOptionsDuree`, `calculerHeureFinPeriodes`, la variable `seancesEnCours` (environ 420 lignes) | **[à prouver] levé** : le groupe ne s'appelle que lui-même ; son seul bouton est dessiné par lui ; l'élément `#formAjoutSeance` qu'il ouvre n'existe pas dans la page (le formulaire vivant est `#v2-formAjoutSeance`, `trimestre-v2-horaires.js`) |
| `js/pratiques/` (#1368) | du contrat (`pratique-registre.js`) et des quatre pratiques : `detecterDefis`, `identifierPattern`, `genererCibleIntervention` ; puis ce qui ne servait qu'à elles : cumulative `_calculerTendance`, `_calculerStatistiques` ; « Par standards » `_calculerMoyennesCriteresRecents`, `_diagnostiquerForcesChallenges`, `_calculerIndicesTroisDerniersArtefacts`, `_identifierPatternActuel`, `_determinerCibleIntervention`, `_lireArtefactsPortfolio`, `_obtenirInterventionConfiguree`, `_obtenirTableConversionNiveaux`, `_convertirNiveauEnScore`, `_obtenirSeuil`, `_obtenirGrilleReference` ; « Par spécifications » `calculerNiveauRai`, `determinerCibleIntervention` (la méthode, pas la fonction du profil), `obtenirDonneesProfil`, `_obtenirDescriptionPalier` ; configurable `interpreterNiveau` | le piège de la consigne : `obtenirDonneesProfil` appelait `detecterDefis`, mais personne ne l'appelait |

Environ 2 300 lignes de `js/` en moins.

### Ce qui reste en place, et pourquoi

- `lignesMatriceCartouche` : **vivante**, appelée par le modèle de cartouche (`composerModeleCartouche`) et par l'export en texte.
- `ajouterCartoucheALaBibliotheque` : **vivante** (le **[à prouver]** de la consigne penchait de ce côté), appelée par `garderCartoucheMat`.
- `appliquerDoubleVerrou` (configurable) : **vivante**, appelée par les verrous de la cumulative.
- `dupliquerEchelle`, `supprimerEchelle` (décisions #476 et #586), et les trois outils de console `_sonder574`, `_diagnostiquerEchellesGrilles`, `_sonderEchellesDisciplinaires` : gardés, comme la consigne le demande.
- Vu en passant, non touché (hors de la liste, sans effet) : `_modalites` de « Par standards » et `niveauVersPourcentage` de la configurable n'avaient déjà aucun appelant avant ce lot.

### La trace au navigateur

Une copie de la 1.304.0 où chaque fonction et méthode de la liste écrit une trace à son entrée (`tracer.mjs`, 68 points, lots A, B et E ensemble) a été ouverte sous Chromium : démarrage, démo, puis les 117 visites de sous-sections (toutes les sections, pour les trois groupes-cours de la démo) et trois profils d'élève par groupe. **Aucune fonction du lot A n'a tourné.** Seules traces vues : `chargerListeGrillesTemplates` et `afficherToutesLesGrillesCriteres` au démarrage (attendues, lot E) et `determinerCibleIntervention`, la fonction vivante du profil (54 fois ; la méthode homonyme de « Par spécifications », elle, jamais).

### Aucune note ne change

Relevé de la démo avant (1.304.0) et après le lot, comparé octet pour octet : pour chaque élève des trois groupes-cours, tous les indices (`calculerTousLesIndices`), le détail entier de la note (`calculerDetailsNoteFinale`), la cible et le niveau RàI du profil, puis la simulation de chacune des six pratiques (`simulerIndices` : standards, sommative, spécifications et les trois pratiques configurées de la démo). **Identique.**

### Les bancs

Règle de la consigne : un banc qui protège une règle encore vraie passe par le chemin vivant ; il n'est pas supprimé. Aucun banc n'est supprimé.

| Banc | Ce qui change |
|---|---|
| `sentinelle-531-modele-cartouche`, `sentinelle-echelle-depart-prestructurel-1152` | les codes viennent de l'échelle et un modèle rempli se relit en entier : par `lireCommentairesTexte`, la lecture unique des deux imports de texte |
| `sentinelle-578`, `sentinelle-593`, `sentinelle-lot4-A` | la cartouche neuve : par `initialiserNouveauCartouche`, que le chemin vivant appelle toujours |
| `grilles-suppression-orphelinage.spec`, `questions-de-l-application-678.spec` | la suppression gardée : par `supprimerGrilleDefinitivement`, porte vivante du même chemin unique |
| `sentinelle-cumulative-classe-selon-l-echelle-2026-12-09` | les deux seuils de l'échelle sont les bornes : par `identifierPatternActuel`, la règle du dépistage, seule lue à l'écran. Break-test rejoué (bornes fixes remises : trois rouges) |
| `statut-incomplet-travail-en-cours` | la copie incomplète mise de côté : par `_compterTravauxAcceptables`, que la note appelle |
| `sentinelle-551`, `-626`, `-824`, `banc-465`, `sentinelle-555`, `sentinelle-lot-A-737…`, `sentinelle-1195`, `sentinelle-522` (lots 2c et 3b), `niveau-sans-seuils`, `sentinelle-t2-codex-sans-le-demo` | les témoins qui exigeaient la présence des fonctions retirées disent maintenant leur absence ; le contrat et les pratiques restent tenus ensemble (essai 4 de 551) |
| `fixtures/cliquets/masquages-cle-642.json` | le cliquet descend d'un cran (« Par standards ») |
| **neuf** : `sentinelle-menage-1.305-lot-a-code-sans-appelant` | aucun des noms ne revient ; le contrat allégé accepte six méthodes et refuse s'il en manque une. **Vue rouge** sur la 1.304.0 (trois essais sur trois) |

### Suppositions faites

1. **Le classement de la cumulative.** `identifierPattern` de la cumulative portait depuis le 9 décembre un rangement en quatre profils, noté « à valider par Grégoire avant fusion ». Aucun écran ne le lisait. Il part avec la méthode ; la règle qu'il appliquait (les deux seuils de l'échelle) reste celle du dépistage, qui est ce que l'écran montre.
2. **Le repli #358 de « Par standards »** (lire l'ancienne préférence de la grille de dépistage) vivait dans une aide qui ne servait qu'aux méthodes retirées. Il part avec elle. Le lecteur du profil (`lireGrilleDepistageDuTrimestre`) n'est pas touché.
3. **Un lecteur sans niveaux.** L'ancien lecteur d'une ligne rendait « rien » sans niveaux ; le lecteur vivant se replie sur I, D, M, E et 0 (#1059). Le banc dit maintenant ce que fait le vivant.

### Fiches relues (documents seulement)

- **#805** : close. Le skill est ancré dans le rapport PAREA et à jour sur les quatre points nommés ; seul le journal du § 12 n'est pas compacté.
- **#481** : réduite à son reste réel. ⚠ La consigne demandait de vérifier que `event` est un paramètre dans `grilles.js:1821`, `cartouches.js` (aujourd'hui l. 1771) et `echelles.js:898`. **Il ne l'est pas** : le paramètre s'appelle `eventOuEl`, et la ligne lit le global `event`. Inscrit comme reste, non corrigé ici.
- **#402** : reste ouverte ; `estDansPlage` (`trimestre.js:276`) ignore toujours une plage à une seule borne.
- **#393** : relue au lot C.

---

## Lot B. Import et doublons (#615)

Branche : `lot/1.305-b-import-et-doublons`, empilée sur le lot A.

### Ce qui est retiré

- **« Renommer pour distinguer »** (décision D3 = A) : le champ et son bouton « Appliquer » dans la fenêtre « Confirmer l'import », `renommerDoublon` (`travaux-ui.js`), `renommerFichierDansFile` (`travaux-import.js`), leurs deux expositions, les règles `.travaux-doublon-renommer` et `.travaux-doublon-feedback`. L'Aide n'en parlait pas (cherché dans `index.html`).
- **L'ancien chemin d'import** : `lancerImport`, `genererBoutonsActions`, le bloc de `rafraichirImportUI` qui cherchait `.travaux-import-actions`, la règle d'apparence de cette classe. Aucun code ne crée cet élément : le bloc ne s'exécutait jamais, donc le bouton qui menait à `lancerImport` n'était jamais dessiné.
- **`ouvrirPreparation`** : son seul bouton était dessiné par `genererBoutonsActions`. Devenue sans appelant par ce lot, elle part avec lui (`ouvrirPreparationFichier`, celle du bouton des réglages, n'est pas touchée).
- **La copie de `livrableAdditionnel`** dans les métadonnées passées au stockage : `travauxStockage` ne la gardait pas, personne ne la lisait. Le drapeau reste, lu aux deux endroits qui évitent de crier au doublon.

### Ce qui est corrigé

- **Une reprise est reconnue à son drapeau.** La carte « Plusieurs fichiers » ne lisait que le suffixe « _-_Jeton_ » du nom ; une reprise créée par le bouton « Jeton de reprise » n'a pas ce suffixe. `_detecterPattern` lit maintenant `estReprise`, et le relevé des cas (`travaux-resolution.js`) transporte le drapeau jusqu'à la carte, ce qu'il ne faisait pas. Le suffixe reste lu.
- **Le bilan de l'import devient orange dès qu'un fichier a échoué (#678).** Cette règle n'existait que sur l'ancien chemin, jamais atteint : le chemin vivant annonçait toujours en vert. La garde de `sentinelle-678` suit le chemin vivant, et le chemin vivant applique enfin la règle.
- **`docs/DATA-OWNERSHIP.md`** : le seuil d'aiguillage vers IndexedDB est 25 Ki caractères (`SEUIL_IDB_FIRST`), pas 200 Ko. Les « < 200 Ko » des lignes du registre sont des tailles estimées de clés, laissées telles quelles. `CLAUDE.md` (ligne « Stockage ») dit encore 200 Ko : inscrit ici, non touché (hors de la consigne).

### La preuve au navigateur

Sur la copie tracée de la 1.304.0, les quatre bancs Chromium qui importent des copies de bout en bout (`import-bandeaux-612`, `reunir-en-une-copie-1231`, `nous-faisons-recevoir`, `parcours-4-recevoir-et-rendre` : 17 essais, tous verts) n'ont fait tourner ni `lancerImport`, ni `genererBoutonsActions`, ni `renommerFichierDansFile`. Le parcours de toutes les sections (lot A) non plus.

### Aucune note ne change

Relevé de la démo comparé octet pour octet à celui de la 1.304.0 : identique.

### Les bancs

| Banc | Ce qui change |
|---|---|
| `sentinelle-678-conception-et-productions-sans-alert` | la garde « orange dès qu'un fichier a échoué » lit `executerImportPipeline` ; le compte des questions de `travaux-ui.js` passe de 6 à 5 (celle de l'ancien chemin) |
| **neuf** : `sentinelle-menage-1.305-lot-b-import-et-doublons` | rien de retiré ne revient ; la carte classe « jeton » sur le drapeau, garde le suffixe, et ne se trompe pas sans l'un ni l'autre ; le relevé transporte le drapeau ; le drapeau `livrableAdditionnel` reste lu ; le bilan orange. **Vue rouge** sur la 1.304.0 (cinq essais sur cinq) |

### Suppositions faites

1. **Le bilan orange est un changement visible**, petit : un import où un fichier échoue se termine par un message orange qui reste jusqu'à « OK », au lieu d'un message vert qui s'efface. Les mots du message ne changent pas.
2. **La phrase d'aide de la fenêtre perd sa fin** : « Pour distinguer les deux fichiers, renomme celui en cours d'import ci-dessus avant de confirmer. » décrivait le champ retiré.
3. **Source, pas stock** : les fichiers déjà renommés par l'ancien champ gardent leur nom ; rien n'est réécrit chez personne.

---

## Lot C. Clés et routage (#629 M1, #393)

Branche : `lot/1.305-c-cles-et-routage`, empilée sur le lot B. Deux commits : l'aiguillage seul, puis le reste.

### L'aiguillage des clés (#629, M1), commit isolé

`cle()` et `cleSource()` testaient chacune, avant le routage général, si la clé était l'un des trois modèles de `CLES_TEMPLATES_ARCHIVES` et si sa copie `<id>_<clé>` existait en base, pour rendre `<id>_<clé>`. Depuis #358, ces trois clés sont dans `CLES_NAMESPACEES` : le routage général rend la même clé, copie ou non. Les deux tests sont retirés ; la constante reste (lue par `purgerCopiesModelesArchive`).

**La preuve.** `cles.mjs` charge le vrai `trimestres.js` et relève ce que rendent `cle` et `cleSource` (vers cinq trimestres source et vers une source vide) pour toutes les clés des trois registres, une famille composée (`cartouches_…`), une clé inconnue et la clé vide ; avec un trimestre actif, archivé, clos, et sans trimestre ; les copies d'archive absentes, présentes, puis vides. **6 972 résolutions, identiques octet pour octet entre la 1.304.0 et le lot.**

### La garde muette `IDS_GABARITS_HARDCODES` (#629)

Un commentaire à la déclaration (`main.js`), aucun changement de comportement : il dit ce qui arrive si la liste manque (la suppression d'un modèle semé redevient réversible, sans un mot) et pourquoi elle ne manque pas aujourd'hui.

### L'horaire sans la clé nue (#393)

- Les **sept lectures de secours** de la clé nue `seancesHoraire` (`calendrier-vue.js`, `presences-apercu.js` × 2, `saisie-presences.js` × 4) appellent `obtenirSeancesHoraire()` directement. Le secours n'était pris que si la fonction n'existait pas ; elle existe toujours (`horaire.js` est chargé par la page, et les mêmes fichiers l'appellent déjà sans garde ailleurs).
- **`migrerDonneesSeances` est retirée**, plutôt que redirigée. Ce que la consigne demandait de prouver :
  1. elle ne lisait et n'écrivait que la clé nue ;
  2. `migrerResidusClesNues` (#464) verse ce résidu dans le trimestre actif au démarrage, puis purge la clé nue : après elle, la fonction ne trouvait plus rien ;
  3. quand le résidu reste (aucun trimestre réel actif), les seuls lecteurs de la clé nue sont les deux migrations de `migrations.js` (lignes 266 et 665, gardées) : la seconde ne lit que `jour`, `heureDebut`, `heureFin`, que la conversion ne touchait pas ; la première recopie la liste telle quelle ;
  4. la conversion (`nom` vers `lettre`, `fin` vers `duree`) n'est requise par aucun lecteur vivant : ils lisent les deux formes (`seance.nom || seance.lettre`, `seance.fin || … calculerHeureFin(debut, duree)`, `mesurerDureeSeance`). Le banc neuf le joue : une séance d'ancien format rend son début, sa fin et son nom.
  La faire écrire dans la clé du trimestre aurait écrit dans des données vivantes ce que personne ne lit ; écartée.
- Les lectures de `migrations.js:266` et `:665` restent, comme demandé. `profil-etudiant-sections-affichage.js:1851` lit la clé **du trimestre** en secours : hors de la liste, non touché.

### Anciens codex

Les quatre bancs Chromium qui ouvrent des fichiers de la 1.172.0 (`lot-i-bis-anciens-fichiers-s-ouvrent`, `lot-i-bis-la-case-ouvre-un-codex`, `codex-1012-ancien-zip-par-la-case`, `restauration-393-nom-different`) : résultat au bas de ce rapport, avec les suites complètes.

### Aucune note ne change

Relevé de la démo comparé octet pour octet à celui de la 1.304.0 : identique.

### Les bancs

| Banc | Ce qui change |
|---|---|
| **neuf** : `sentinelle-menage-1.305-lot-c-aiguillage-des-cles` | la condition du retrait (chaque modèle est une clé du trimestre, jamais globale), le résultat dans les trois états, et l'aiguillage qui ne lit plus la base. **Vue rouge** sur la 1.304.0 (essai 3) ; essai 1 éprouvé à part (une clé déplacée dans les globales le fait rougir) |
| **neuf** : `sentinelle-menage-1.305-lot-c-seances-sans-cle-nue` | plus aucune lecture ni écriture de la clé nue hors les deux migrations ; générer les séances ne la réécrit plus ; l'ancien format se lit sans conversion. **Vue rouge** sur la 1.304.0 (essais 1 et 2) |

### Suppositions faites

1. **Retirer plutôt que rediriger `migrerDonneesSeances`** (voir la preuve ci-dessus). Source, pas stock : un résidu d'ancien format reste où il est, lisible.
2. **Une nuance de calcul, sans cas connu** : la conversion arrondissait la durée d'une séance au dixième d'heure (13 h à 14 h 50 donnait 1,8) ; lue sans conversion, la même séance donne sa durée exacte. Elle ne valait que pour la clé nue, que plus aucun calcul ne lit.

---

## Lot D. La carte dupliquée et les bibliothèques (#629 M7, #470)

Branche : `lot/1.305-d-carte-et-bibliotheques`, empilée sur le lot C.

### La carte dupliquée garde ses notes de séance (#629, M7)

Les notes d'une leçon (Notes, activités de la séance) vivent hors de la carte, sous `<carte>::<leçon>`. « Dupliquer » gardait les ids des leçons et donnait un id de carte neuf : la copie cherchait ses notes là où rien n'était écrit, et s'ouvrait avec des leçons vides. Les objectifs, rangés dans la carte depuis le 6 août, suivaient déjà.

- `planification-donnees.js` : la copie des notes d'un trimestre à l'autre (`copierSeancesLecons`) et celle du même trimestre (`copierSeancesLeconsDuTrimestreActif`, neuve) passent par un seul corps. Lue sous `<carte source>::<leçon>`, écrite sous `<copie>::<leçon>`, sans rien écraser.
- `planification-carte.js` : `dupliquerCarte` l'appelle avant de charger la copie. Si le trimestre est clos, la carte n'est pas enregistrée (#1140) : rien d'autre ne s'écrit et la fonction rend `null`.
- **Le nom se demande dans la fenêtre de l'application** (`uiDialogues.demanderSaisie`), plus dans celle du navigateur. `dupliquerCarte` rend donc une promesse ; son seul appelant (`planification-bibliotheque.js`) l'attend.

**Mots neufs** (écran de l'enseignant·e, aucun mot lu par les élèves) : titre « Dupliquer la carte », libellé « Nom de la copie » (c'était « Nom de la copie : »), bouton « Dupliquer » (c'était « OK »), « Annuler » inchangé. Le nom proposé reste « <nom> (copie) ».

Vu en passant, **inscrit et non touché** : deux autres fenêtres du navigateur restent dans la Carte (« Nom de la nouvelle carte : », « Nouveau nom de la carte : », `planification-carte.js`). Hors de la consigne.

**Laissé de côté, comme la consigne le dit** : supprimer une carte ne supprime pas ses notes de séance. À demander à Grégoire.

### Les bibliothèques gardent leur place (#470, CT-18) : mesuré, déjà tenu

La consigne demandait de garder le défilement et les sections ouvertes après un geste, dans sept endroits de trois fichiers. **Mesuré au navigateur sur la 1.304.0 avant de coder : c'est déjà le cas.** Depuis #1159 (lot 6, 25 oct. 2026), les trois bibliothèques (trimestres, groupes-cours, cours) passent par `BibliothequeUI.creerFenetreListe`, et `BibliothequeUI.fermerModal` retient le défilement, les aperçus dépliés et les groupes ouverts d'une fenêtre que le code ferme pour la redessiner. Les sept endroits ferment et rouvrent par ce chemin.

Aucun code n'est changé. Un banc Chromium neuf le tient pour les trois fenêtres (`bibliotheques-liste-gardent-leur-place-470.spec.js`) : vert sur la 1.304.0, vu rouge en neutralisant la ligne qui retient l'état. **Reste à voir sous WebKit puis sur l'iPad**, comme la consigne le demande : le défilement rendu à une fenêtre redessinée est le genre de chose que Safari peut faire autrement.

Une nuance mesurée, qui n'est pas un défaut : un groupe du bas qui n'existait pas avant le geste (premier « Mettre de côté ») apparaît replié.

### Aucune note ne change

Relevé de la démo comparé octet pour octet à celui de la 1.304.0 : identique.

### Les bancs

| Banc | Ce qui change |
|---|---|
| `sentinelle-memos-canevas` (essai 5) | le harnais offre la fenêtre de l'application à la place de celle du navigateur ; l'essai attend la promesse |
| `planif-barre-lot3.spec`, `planif-memos-canevas.spec`, `bibliotheque-deux-colonnes-1157.spec` | les bancs répondent à la fenêtre de l'application comme une personne (attendre, écrire le nom, confirmer) ; `planif-barre-lot3` vérifie en plus le titre et le nom proposé. 37 essais verts sous Chromium |
| **neuf** : `sentinelle-menage-1.305-lot-d-carte-dupliquee` | notes et objectifs dans la copie, original et autres cartes intacts ; modifier la copie ne touche pas l'original ; les mots de la fenêtre ; rien d'écrit si la question est annulée ou si le trimestre est clos ; deux copies de suite. **Vue rouge** sur la 1.304.0 (cinq essais sur cinq) |
| **neuf** : `bibliotheques-liste-gardent-leur-place-470.spec` | voir ci-dessus |

### Suppositions faites

1. **Les mots de la fenêtre « Dupliquer la carte »** (ci-dessus) : choisis par moi, à valider.
2. **Source, pas stock** : les cartes déjà dupliquées avant ce lot restent sans notes ; rien n'est recopié après coup chez personne. Les notes de l'original, elles, n'ont jamais été perdues.
3. **Une copie de copie** emporte les notes de la copie dont elle part, pas celles de l'original.

## Lot E. L'ancien éditeur de grilles (#628, première moitié)

Branche `lot/1.305-e-ancien-editeur-de-grilles`, sur le lot D.

### La preuve au navigateur, AVANT le retrait

Sept des noms visés étaient au registre des noms protégés ; Grégoire a accordé leur retrait le 27 déc. 2026, « preuve au navigateur d'abord ». La preuve : une copie de la 1.304.0 où chacune des dix fonctions écrit une ligne quand elle tourne, puis 58 essais Chromium des gestes sur les grilles (créer, ouvrir, modifier, ajouter un critère, enregistrer, dupliquer, supprimer, bibliothèque à deux colonnes, garder en bibliothèque, retirer).

| Fonction | Fois vue | Ce qu'elle faisait |
|---|---|---|
| `afficherToutesLesGrillesCriteres` | 96 | écrivait dans `#vueGrillesCriteres`, un conteneur du bloc caché d'`index.html` : jamais vu à l'écran |
| `chargerListeGrillesTemplates` | 96 | écrivait dans `#selectGrilleTemplate`, un `<div>` caché du même bloc : jamais vu à l'écran |
| les huit autres | 0 | rien : aucun écran ne les atteint |

Les deux fonctions qui tournaient ne produisaient donc rien de visible. La recherche de chaque nom (js/, pages HTML, `data-action`, chaînes, `window.`) ne trouve aucun autre appelant.

### Ce qui est retiré

- `js/grilles.js` : `chargerListeGrillesTemplates`, `chargerGrilleTemplate`, `chargerGrilleEnEdition`, `dupliquerGrille`, `supprimerGrille`, `fermerModalGrilles`, `afficherGrillesCriteres`, `afficherToutesLesGrillesCriteres`, `ajouterCritereAGrille`, `retourVueHierarchique`, leurs expositions sur `window`, et leurs appels dans l'enregistrement, l'initialisation et l'import.
- `index.html` : les cinq conteneurs cachés `vueGrillesCriteres`, `selectGrilleTemplate`, `nomGrilleContainer`, `aucuneEvalSelectionnee`, `criteresContainer`.
- `noms_stables.json` : sept lignes (les sept noms accordés pour ce lot ; les deux autres sont partis au lot A).
- `styles.css` : quatre règles que seul ce code employait (`grille-texte-bleu-leger`, `grille-nowrap`, `grille-flex-between-mb10`, `grille-mr-20`).

### Ce qui reste en place, et pourquoi

- **`afficherListeCriteres` et `supprimerCritere`** : la liste compacte de l'ancien éditeur et son bouton « Supprimer ». Depuis ce lot, plus rien n'ouvre cette liste, donc plus rien n'atteint ces deux fonctions. Je ne les retire pas : `afficherListeCriteres` est au registre des noms protégés et n'était pas dans les neuf noms accordés. **À demander à Grégoire** (un dixième nom), pour la 1.306 qui porte la seconde moitié de #628.
- `js/config.js`, lignes 233 et 234 : deux commentaires nomment encore l'ancien éditeur. Fichier protégé, non touché.
- `#formAjoutCritere` et les deux totaux de pondération : lus par le chemin vivant.

### Une trouvaille, sans effet observable

La purge de #625 (les critères saisis puis abandonnés ne reviennent pas dans une grille neuve) vivait dans `retourVueHierarchique`, que rien n'appelait. Le bouton « Fermer » vivant (`annulerFormGrille`) ne purge pas ; c'est `creerNouvelleGrille` qui remet tout à zéro en entrant. Le résultat pour la personne est le même, et `sentinelle-625` le tient désormais par ce chemin (vue rouge en retirant la remise à zéro). Rien de changé dans le code vivant.

### Aucune note ne change

Relevé de la démo comparé octet pour octet à celui de la 1.304.0 : identique.

### Les bancs

| Banc | Ce qui change |
|---|---|
| `sentinelle-625-etats-edition-purges` | les cas qui passaient par l'ancien éditeur passent par « Fermer », « Créer une grille » et l'ouverture d'une grille en modification ; revus rouges un à un |
| `sentinelle-678-conception…` | l'avis « Grille introuvable » se joue par « Garder dans ma bibliothèque » ; `grilles.js` n'a plus de fenêtre de saisie (celle de l'ancienne duplication) |
| `sentinelle-522-lot2c` | 18 écritures par la file → 17 ; la duplication surveillée devient celle de la liste ; deux portes de suppression au lieu de trois |
| `sentinelle-contenir-complexite` | 416 → 415 |
| `sentinelle-467-affichage-echappe` | 123 interpolations nues dans `grilles.js` → 120 |
| `sentinelle-attribution-cc-defaut-342` | `grilles.js` sort de la liste des fichiers qui lisent le mot du « sans profil » : son seul site était l'ancienne duplication |
| `sentinelle-type-grille-lot1` (C.i), `carac-476-volet2-duplication` (un essai), `questions-de-l-application-678` (« NOMMER ») | essais retirés : leur seul sujet était `dupliquerGrille` |
| `grille-mixte-en-points-1103.spec` | lisait « (10 points) » dans la liste compacte de l'ancien éditeur ; lit maintenant le champ « Points » de la fiche vivante |
| `objectifs-des-criteres-1259.spec` (C) | l'ancienne duplication donnait des identifiants neufs aux critères ; la duplication vivante garde ceux de la source, et l'essai le constate |
| `ecrans-et-bilan-1259-1261.spec`, `dupliquer-copie-profonde-1298-cache.spec`, `confirmations-conception-uniformes.spec` | passent par la duplication de la liste ; un appel sans effet retiré |
| quatre harnais (`critere-algorithmique-etape-0`, `-noms`, `bareme-grille-neuve-1120`, `sentinelle-505`) | n'offrent plus les conteneurs retirés |
| **neuf** : `sentinelle-menage-1.305-lot-e-ancien-editeur-de-grilles` | aucun des dix noms ni des cinq identifiants dans `js/`, `index.html`, `noms_stables.json`. **Vue rouge 3 sur 3 sur la 1.304.0.** |

72 essais Chromium verts sur les huit bancs touchés. Vitest entier depuis `tests/` : 1 202 fichiers, 16 686 verts, 2 rouges (les deux compteurs ci-dessus), accordés puis rejoués seuls, verts.

### Suppositions faites

1. **Aucune fenêtre ne demande plus le nom d'une copie de grille.** Celle de l'ancienne `dupliquerGrille` (« Dupliquer la grille ») n'était atteinte par aucun écran ; « Dupliquer » nomme la copie « … (copie) », comme avant.
2. **Les identifiants de critères d'une copie** restent ceux de la source : c'est le comportement de la duplication vivante depuis #1298, pas un changement de ce lot.

## Lot F. Supprimer une carte supprime ses notes de séance

Branche `lot/1.305-f-carte-supprimee-et-ses-notes`, sur le lot E. Ajouté après coup : la consigne laissait la question de côté, Grégoire l'a tranchée le 27 déc. 2026 à 12 h 03 (« oui, on supprime »).

**Le défaut.** Les notes d'une leçon vivent hors de la carte, dans `planification_seances`, sous `<carte>::<leçon>`. Supprimer une carte les laissait en base, où plus aucun écran ne pouvait les montrer ni les retirer.

**Le correctif** (`js/planification-donnees.js`) : `supprimerCarte` retire aussi les entrées de cette carte, par préfixe exact (`carte_1::` ne touche pas `carte_10::`), dans le trimestre actif seulement. Si la suppression est refusée (trimestre clos), rien ne part.

**Rien ne change à l'écran.** La question « Supprimer définitivement la carte … de ce trimestre ? » garde ses mots, et le codex reste proposé avant, comme aujourd'hui.

**Source, pas stock** : les notes des cartes supprimées avant ce lot restent en base. Rien n'est nettoyé d'office chez personne.

**Banc neuf** : `sentinelle-menage-1.305-lot-f-carte-supprimee-et-ses-notes` (quatre essais ; trois vus rouges sans le correctif, le quatrième tient le refus du trimestre clos).

