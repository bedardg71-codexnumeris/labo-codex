# Inventaire : l'assistant de pratique et la fiche, réponse par réponse (4 déc. 2026)

Branche `lot/assistant-pratique-2026-12-04`, partie de `origin/main` (`d6bdb485d`, 1.265.0). `lot/points-i-2026-12-02`
(`739425d`) ne contenait pas encore `d6bdb485d` aux deux mesures de ce temps 1 : l'inventaire est lu sur `origin/main`, et
les numéros de ligne sont ceux de ce commit.

**Méthode.** Lecture du code : `js/wizard-pratique-v2.js` (les étapes : 165-959 ; la déduction : 2770 ; l'écriture :
2846-3592 ; la relecture : 3728), `js/pratiques-gestion.js` (la fiche), `js/vue-simple.js` et `js/vue-simple-donnees.js`
(les cartes de famille et les écrivains des réglages), `js/pratiques/pratique-registre.js` (la règle de déduction),
`index.html` (les champs `mat-…` de la fiche). Les essais et les parcours assistés : recherche par motifs (§ 5).

**Verdict sur l'arrêt : il ne joue pas** (§ 4). Le temps 2 se code. Deux écarts demandent une décision technique que
j'ai tranchée et que je nomme (§ 4.2) ; un écran existant porte un paramètre que la fiche n'a pas (§ 3, le double verrou).

---

## 1. Les réponses du parcours et le champ que la fiche enregistre

« Fiche » : le champ de Conception › Pratiques et son écrivain. « Écrit » : ce que l'assistant écrira au temps 2.
Une réponse qui ne sert qu'à choisir le chemin n'écrit rien : c'est dit.

### A. L'entrée

| Réponse | Champ de la fiche | Écran actuel remplacé | Ce qui disparaît |
|---|---|---|---|
| « Partir d'un modèle » | aucun (un chemin) | `entree-pratique`, porte `modele` (`wizard-pratique-v2.js:185`) | le texte de la carte (« Choisis un gabarit prêt à l'emploi… ») |
| « Je sais ce que je veux » | aucun (un chemin) | le lien « Je sais déjà ce que je veux » sous la question 1 (`:476`) et l'écran `voie-rapide` (`:228`) | le lien, `wizardV2VoieRapide` (`:1243`), `genererLienAction` (`:1446`), le type de champ `lien-action`, la classe `wizard-v2-radio-card--action` |
| « Décrire ma pratique » | aucun (un chemin) | `entree-pratique`, porte `decrire` (`:190`) | le texte de la carte |
| Titre « Comment veux-tu créer ta pratique de notation ? » | | titre et description de `entree-pratique` (`:174-175`) | la description « Pars d'un modèle existant pour aller vite… » |

### B. « Je sais ce que je veux »

| Réponse | Champ de la fiche | Écran actuel remplacé | Ce qui disparaît |
|---|---|---|---|
| « Choisir la cumulative » | « Type de pratique » = Cumulative (`index.html:5576`, `type`) ; aucune reprise (`jetons.actif` faux, `index.html:6110`) | `voie-rapide`, carte `moyenne` (`:240`) | les cinq cartes à sigle de `voie-rapide` |
| « Choisir l'hybride » | la famille n'est pas un champ : elle se déduit (`familleDeduiteDeLaPratique`, `pratique-registre.js:283`). Les champs sont ceux du point D : la reprise et la règle, posées à l'écran des réglages | `voie-rapide`, carte `niveaux` (`:241`) | |
| « Choisir l'alternative », puis « Par spécifications » | « Type de pratique » = Par spécifications | `voie-rapide`, carte `acceptable` (`:242`) | |
| …« Par standards » | « Type de pratique » = Par standards (verrouillé dans la fiche : l'option ne s'ouvre qu'en lecture, `index.html:5584`) | `voie-rapide`, carte `cibles` (`:245`) | |
| …« Dénotation » | « Type de pratique » = Dénotation | `voie-rapide`, carte `jugement` (`:243`) | |

Les textes des trois cartes : `VueSimple.MOTS.familles.cartes` (`vue-simple.js:119-141`), exposé (`vue-simple.js:2567`).
Les textes de « Par spécifications » et de « Par standards » : `VueSimple.MOTS.modeles` (`vue-simple.js:162-166`).
Le titre du second écran : `VueSimple.MOTS.alternative.titre`. Son introduction (« La famille alternative offre ici deux
pratiques… ») devient fausse avec trois pratiques : mot proposé au rapport.

### C. « Décrire ma pratique », question 1

| Réponse | Champ de la fiche | Écran actuel remplacé | Ce qui disparaît |
|---|---|---|---|
| « Par cumul » | aucun (un chemin vers D) | `calcul-note-finale`, cartes `moyenne` et `niveaux` (`:440-448`) | les six cartes de `calcul-note-finale` et leur vocabulaire (« Moyenne pondérée », « Niveaux de maîtrise », « Acceptable / Non acceptable avec ensembles », « Note finale posée, pas calculée », « Un niveau pour chaque cible ») |
| « D'après des objectifs et des seuils » | aucun (un chemin vers E) | `calcul-note-finale`, cartes `acceptable`, `jugement`, `cibles` (`:450-466`) | |
| « Je ne suis pas certain·e » | aucun (un chemin vers F) | `calcul-note-finale`, carte `pas-certain` (`:469`) | |

### D. La branche « Par cumul »

| Réponse ou réglage | Champ de la fiche | Écran actuel remplacé | Ce qui disparaît |
|---|---|---|---|
| Q2 « Non, le résultat inscrit est définitif » | `jetons.actif` faux : « Activer le système de jetons » décochée (`index.html:6110` ; lu par `lireBlocJetonsMat`, `pratiques-gestion.js:1760`). En création, c'est déjà ce que l'assistant écrit (`poserJetonsRefusesSiAucunReglage`, `wizard-pratique-v2.js:3286`) | aucun (la question est neuve) | |
| Q2 « Oui, l'étudiant·e peut la reprendre » | le bloc plat `jetons` actif avec au moins un jeton : « Activer le système de jetons » cochée et « Nombre de jetons alloués par étudiant·e » (`index.html:6110`, `:6127`). Écrivain commun : `VueSimpleDonnees.poserReprise` (`vue-simple-donnees.js:537`), qui écrit exactement le bloc de la fiche | `sous-questions-guidees`, question « sort de la reprise » (`:514`) pour le sens ; elle n'écrivait rien | |
| Q3 « Tous les résultats » | type Cumulative : aucun champ (tout compte). Type Hybride : bloc « Sélection » non utilisé, `configuration.portfolio.methodeSelection = 'tous'` (`index.html:5861` ; `fiche-deux-blocs.js:112`) | `config-portfolio`, menu « Construction de la note », option `tous` (`:722`) | le menu à quatre modes |
| Q3 « Les résultats les plus récents » | « Règle » = « Les plus récentes » (`index.html:5867`), `portfolio.methodeSelection` | `config-portfolio`, option `derniers` (`:723`) | |
| Q3 « Les meilleurs résultats » | « Règle » = « Les meilleures » (`index.html:5866`), `portfolio.methodeSelection` | `config-portfolio`, option `n_meilleurs` (`:721`) | |
| Verdict (Cumulative, Hybride) | aucun champ : la famille se déduit des réglages, par la règle du registre (`pratique-registre.js:283`). Le motif de la règle (`tout-compte`, `reprise`, `retenu`, `retenu-et-reprise`) donne la phrase du verdict | le badge et la description du récapitulatif (`TYPE_BADGES`, `:60-77`) restent ; `approche-evaluation` (`:664`), écran d'information à une seule carte, n'a plus d'objet | `approche-evaluation` et ses trois mots (`motsPoolStd().approche`, `approcheDescription`, `approcheInfo`), la bulle `wizard-etape-approche-evaluation` |
| Réglage : l'inscription, « En points » ou « En niveaux » | `configuration.inscription` (`'points'`, ou absent). Fiche : `index.html:5790-5795`, écrit par `ecrireInscriptionEtRepriseMat` (`pratiques-gestion.js:2252`) avec `VueSimpleDonnees.ecrireInscription` (`vue-simple-donnees.js:394`). Mots : `VueSimple.MOTS.inscription` (`vue-simple.js:228`). Verrou : `aDesResultats` (`vue-simple-donnees.js:420`) | aucun (l'assistant ne le demandait pas) | |
| Réglage : sous « Jetons de reprise », le nombre de jetons | `jetons.nombre` (`index.html:6127`) | aucun pour une pratique qui cumule | |
| Réglage : « Nombre à retenir » | `portfolio.nombreARetenir` (`index.html:5872`) | `config-portfolio`, « Nombre d'artefacts retenus » (`:731`) | le mot de l'assistant (`motsPoolStd().retenusAssistant`) |
| Réglage : l'échelle | `configuration.echelleId` (`index.html:5811`), pour le type Hybride seulement (`compositionFicheMat`, `pratiques-gestion.js:2110`) | `echelle-performance` (`:876`) reste tel quel | |
| Réglage : la grille | `configuration.grilleId` | `grille-criteres` (`:922`) reste tel quel | |

Ce que `config-portfolio` demandait et que le parcours ne reprend pas : le minimum d'évaluations (`:744`,
`portfolio.minimumCompletion`, fiche `index.html:5935`) et le mode « Deux blocs » (`:724`, fiche « Utiliser ce bloc »,
`index.html:5889`). Les deux restent dans la fiche. Une pratique qui les porte les garde quand l'assistant la rouvre.

### E. La branche « D'après des objectifs et des seuils »

| Réponse | Champ de la fiche | Écran actuel remplacé | Ce qui disparaît |
|---|---|---|---|
| 1. « Une tâche respecte ses exigences… » | « Type de pratique » = Par spécifications | `calcul-note-finale`, carte `acceptable` | |
| 2. « Je situe l'étudiant·e sur une échelle de niveaux… » | « Type de pratique » = Par standards | `calcul-note-finale`, carte `cibles` | |
| 3. « Je pose moi-même la note à la fin… » | « Type de pratique » = Dénotation | `calcul-note-finale`, carte `jugement` | |
| Après « Par standards », Q3 « Les meilleurs résultats » | `configuration.niveauRetenu` absent ou `'meilleur'` (`pratiques-gestion.js:1924` ; lu par `NoteCibles.lireRegleRetenu`, `note-cibles.js:186`) | aucun (l'assistant ne le demandait pas) | |
| Après « Par standards », Q3 « Les résultats les plus récents » | `configuration.niveauRetenu = 'recent'` | aucun | |

### F. « Je ne suis pas certain·e »

| Réponse | Champ de la fiche | Écran actuel remplacé | Ce qui disparaît |
|---|---|---|---|
| « Combien de points cette production vaut » | aucun (mène à D, Q2) | `sous-questions-guidees` (`:495`) et `departage-pratique` (`:532`) | les deux écrans ; `_SIGNAUX_FAMILLE` (`:119`), `_infererFamilleComportementale` (`:133`), `_etapeApresInference` (`:147`) et leurs deux exports (`:3923-3924`) ; la branche `pas-certain` de `deduireTypePratique` (`:2777`) ; les réponses `uniteCorrection`, `sortReprise`, `departagePratique` |
| « Si cette production atteint le seuil d'un objectif » | aucun (mène à E, Q2) | idem | |

### G. La modification

| Geste | Champ de la fiche | Écran actuel remplacé | Ce qui disparaît |
|---|---|---|---|
| L'ouverture sur le verdict | aucun : la famille est lue par `familleDeduiteDeLaPratique` sur la pratique enregistrée | l'entrée de la modification à `calcul-note-finale` (`:3610`) | |
| « Revenir aux questions » | les réponses sont relues de la pratique (la reprise : `hybrideParReprises` ; la règle : `lireModeleDeuxBlocs`). Une réponse inchangée n'écrit rien | | |

---

## 2. Les écrans actuels

**Restent tels quels** : `choix-modele` (`:201`), `infos-base` (`:388`), `config-specifications` (`:761`), `config-jetons`
(`:792`), `choix-modele-bundles` (`:836`), `config-denotation` (`:264`), `config-cibles` (`:332`), `echelle-cibles` (`:358`),
`echelle-performance` (`:876`), `grille-criteres` (`:922`), `recapitulatif` (`:946`).

**Restent, avec une réserve** : `regles-sommative` (`:557`) et `config-sommative-regles` (`:602`), le double verrou (§ 3).

**Changent** : `entree-pratique` (trois portes, textes du point A).

**N'ont plus d'objet** : `calcul-note-finale` (remplacé par C, D, E), `voie-rapide` (remplacé par B),
`sous-questions-guidees` et `departage-pratique` (remplacés par F), `approche-evaluation` (une carte unique déjà cochée :
la réponse `approcheEvaluation = 'par-artefacts'` reste écrite d'office, comme la relecture le fait déjà, `:3793`),
`config-portfolio` (remplacé par D, Q3 et par les réglages).

**Neufs** : le choix de la famille (B), le choix de la pratique alternative (B), la question 1 (C), les questions 2 et 3
du cumul (D), la question 2 des objectifs (E), la question unique (F), le verdict (D, E, G), les réglages d'une pratique
qui cumule (D), la question 3 pour « Par standards » (E).

---

## 3. Trouvailles (code que ce lot ne remplace pas)

| N° | Constat | Disposition |
|---|---|---|
| 1 | **Le double verrou n'a aucun champ dans la fiche.** `regles-sommative` et `config-sommative-regles` écrivent `reglesSpeciales: ['double_verrou']` et `configuration.conditions_speciales` ; le calcul les applique (`pratique-configurable.js:344`). La fiche ne les montre pas et ne les règle pas. C'est un paramètre de l'assistant seul, antérieur à ce lot | *inscrit* au rapport, pas corrigé : le retirer de l'assistant ôterait le seul écran où une règle appliquée se crée et se modifie ; l'ajouter à la fiche est hors du lot. Les deux écrans restent, pour le type Cumulative. Recommandation au rapport |
| 2 | **Les jetons d'une pratique par spécifications créée par l'assistant** s'écrivent sous `configuration.jetons` (délai et reprise comptés à part, `:2988`), que la fiche ne sait pas modifier : elle affiche « Les jetons de cette pratique ont été réglés à sa création… » (`index.html:6104`) | *inscrit* au rapport. Le mandat garde les écrans des spécifications ; rien n'est changé ici |
| 3 | `choix-modele-bundles` écrit `configuration.modeleBundle`, que la fiche ne montre pas sous ce nom (elle montre les types et les ensembles) | *inscrit* au rapport, même raison |
| 4 | La bulle `wizard-etape-config-portfolio` et celle d'`approche-evaluation` (`accompagnement-contenu-hover.js:480-482`) perdent leur écran | retirées au temps 2 avec leurs écrans (c'est le lot) |

---

## 4. L'arrêt

### 4.1 Les trois cas

1. **Une réponse sans champ dans la fiche : aucune.** Chaque réponse du § 1 qui écrit a son champ, avec sa ligne. Les
   réponses des points A, C et F n'écrivent rien : elles choisissent un chemin.
2. **Le calcul des pratiques déjà créées : inchangé.** Le temps 2 ne touche aucun moteur (`js/pratiques/`), ni la règle de
   déduction, ni la fiche. L'assistant n'écrit que la pratique qu'il crée ou qu'il modifie, à la demande.
3. **Une décision du 29 nov. qui contredirait la fiche : aucune.** Le cas donné en exemple (une cumulative avec reprise)
   ne se présente pas : depuis le 28 nov., la fiche elle-même dit « hybride » dans ce cas (le badge passe à HYB et la
   phrase « Avec des jetons de reprise, ta pratique est hybride… » paraît, `index.html:6117`). L'assistant et la fiche
   lisent la même règle (`familleDeduiteDeLaPratique`).

### 4.2 Deux écarts tranchés, et un écart de mots

- **Le type que l'assistant range.** La fiche a un menu « Type de pratique » ; l'assistant n'en a pas, puisqu'il déduit la
  famille. Une famille peut se ranger sous deux types (une pratique où tout compte se range « Cumulative », ou « Hybride »
  avec le bloc « Sélection » éteint). **Supposé** : pour une pratique NEUVE, « Tous les résultats » range le type
  Cumulative (chaque production compte selon sa pondération, comme le dit la carte de la vue simple) ; « les plus récents »
  ou « les meilleurs » rangent le type Hybride (le seul qui sélectionne). Pour une pratique MODIFIÉE, le type enregistré
  reste, sauf si la réponse à la question 3 l'interdit (une sélection sur un type Cumulative). La vue simple fait un autre
  choix pour « en niveaux » (toujours le type Hybride, à parts égales) : écart nommé au rapport.
- **« En niveaux » pour le type Cumulative.** La fiche n'y montre qu'une case « En points » ; décochée, les résultats
  viennent d'évaluations avec une grille. L'assistant pose la question à deux réponses de la fiche (« En points », « En
  niveaux ») et écrit le même champ : « En niveaux » retire `configuration.inscription`, ce que fait la case décochée.
- **Écart de mots** : sous un verdict « Ta pratique est hybride », la fiche d'une pratique hybride par ses seules reprises
  affiche « Type de pratique : Cumulative » (le menu dit le type, le badge dit la famille). Antérieur au lot ; signalé.

---

## 5. Les essais et les parcours assistés

Relevé par recherche de motifs (`wizardState`, `ETAPES_WIZARD`, les identifiants d'étape, `porteEntree`, `calcNoteFinale`,
« Partir d'un modèle », `wizard-v2-btn-suivant`). Les comptes sont des déclarations, pas des exécutions. Rien n'a été
lancé à ce temps-ci.

### 5.1 Vitest (`tests/unit/`)

**Cassent, parce qu'ils lisent un écran, une route ou une fonction qui part**

| Fichier | Ce qu'il lit | Suite au temps 2 |
|---|---|---|
| `sentinelle-wizard-inference-comportementale.test.js` (12) | `_etapeApresInference`, `_infererFamilleComportementale`, `departage-pratique`, `pas-certain` | retiré avec ce qu'il garde ; remplacé par l'essai de la question unique (F) |
| `sentinelle-wizard-golden-creation-319.test.js` (29) | `entree-pratique` → `calcul-note-finale` ; `voie-rapide` et ses cinq sorties ; `wizardV2VoieRapide` ; `approche-evaluation` → `config-portfolio` ; le compte d'étapes | les blocs de ces écrans réécrits pour les trois portes et le nouveau graphe ; le « golden » de création (réponses posées, `creerPratiqueV2`) reste vrai |
| `sentinelle-wizard-roundtrip-317.test.js` (11) | `ENTREE = 'calcul-note-finale'` | l'entrée de la modification devient le verdict |
| `sentinelle-familles-cum-hyb-2026-11-27.test.js` (11) | libellés de `voie-rapide`, texte du lien, option « Deux blocs » de `config-portfolio` | ces trois lectures retirées |
| `sentinelle-ensembles-et-familles-2026-12-03.test.js` (11), `sentinelle-sigles-sel-std-2026-11-21.test.js` (10), `sentinelle-sel-sans-pan-2026-11-21.test.js` (8) | les cartes de `voie-rapide`, le lien, la carte `cibles` de `calcul-note-finale` | lectures retirées ou portées sur les nouvelles cartes |
| `sentinelle-denotation-materiel-343.test.js` (13) | une tranche du source autour de `id: 'calcul-note-finale'` | portée sur la question 2 des objectifs |
| `sentinelle-textes-relus-15-oct.test.js` (16) | `ETAPES_AVEC_INFOBULLE` = 11 identifiants, la bulle d'`approche-evaluation`, sa route | 9 identifiants ; les deux bulles retirées |
| `sentinelle-standards-sans-portfolio.test.js` (63) | les mots d'`approche-evaluation` et de `config-portfolio` (`:817-833`) | ce bloc retiré avec les écrans |
| `sentinelle-modele-par-standards.test.js` (24) | `config-cibles.precedent` = `calcul-note-finale` | la route du retour change |

**Restent vrais** (ils posent des réponses et appellent `creerPratiqueV2`, `deduireTypePratique` ou
`reponsesDepuisPratique` ; les clés de réponse `calcNoteFinale`, `reglesSommatives`, `approcheEvaluation`,
`modeSelectionPortfolio`, `nbArtefactsRetenus` sont gardées) : `audit-pratiques-notation-config-2026-09-16` (57),
`sentinelle-wizard-denotation-319`, `sentinelle-wizard-exemple-recap-319`, `denotation-creation-DEN3`,
`sentinelle-den-reliquats-343`, `sentinelle-jetons-par-defaut-2026-10-29`, `sentinelle-853-delai-sur-reprise`,
`sentinelle-717-cibles-gardent-leur-identite`, `sentinelle-par-standards-lot-1-cibles`, `-lot-2-inscrire`,
`sentinelle-familles-par-reglages-2026-11-28`, `sentinelle-898-echelle-a-l-adoption`, `sentinelle-comparateur-synthese-recap`,
`sentinelle-lot-n6-reglages-sans-lecteur`, `sentinelle-903-…` et `sentinelle-construction-de-la-note-correctifs-2026-10-28`
(les deux écrans du double verrou restent), `sentinelle-577-…`, `sentinelle-910-…`.

**Cliquets à remesurer** : `complexite-fonctions-30.json` (`creerPratiqueV2`, `reponsesDepuisPratique`),
`classes-sans-regle-679.json`, `masquages-cle-642.json`, le compte de `sentinelle-467-affichage-echappe`
(`js/wizard-pratique-v2.js` : 52).

### 5.2 Playwright (`tests/integration/`)

| Fichier | Ce qu'il traverse | Suite |
|---|---|---|
| `audit-pratiques-notation-parcours-2026-09-16.spec.js` (2) | « Décrire » par les anciens écrans, le lien de la voie rapide pour la dénotation, la réouverture à `calcul-note-finale` puis `config-portfolio` | **casse** : réponses et boucle à réécrire sur le nouveau parcours |
| `audit-parcours-sommatif-2026-09-24.spec.js` (1) | « Décrire », `calcNoteFinale: 'moyenne'`, `reglesSommatives` | **casse** : mêmes raisons |
| `pratiques-909-903-ce-que-l-ecran-promet.spec.js` (2) | #909 : « Partir d'un modèle » (reste vrai). #903 : la modification passe par `regles-sommative` | #903 : reste vrai si la modification d'une cumulative mène encore à `regles-sommative` après le verdict |
| `standards-sans-portfolio-lot-5.spec.js` (2) | `approche-evaluation` et `config-portfolio`, affichés directement | **casse** : écrans retirés |
| `modele-par-standards.spec.js` (6) | le titre de l'entrée « Comment veux-tu créer ta pratique ? » | **casse** pour un mot : le titre devient « Comment veux-tu créer ta pratique de notation ? » |
| `pratiques-898-…`, `fiche-complete-2026-12-02`, `fiche-composee-2026-12-02` | « + Nouvelle pratique », « Partir d'un modèle », « Suivant → », un modèle, « Créer la pratique » | restent vrais (la porte et son nom ne changent pas) |
| `1007-lignes-notes-2b`, `sentinelle-717-editeur-cibles`, `wizard-577-…`, `wizard-910-…`, `pratique-edition-preserve-enveloppe`, `denotation-creation-DEN3`, `lot-e1-…`, `bibliotheques-menu-1147`, `accueil-epure-…`, `chaines-etapes-1149-lot-3b` | ouvrent l'assistant et sautent à une étape qui reste, ou posent des réponses | restent vrais |

WebKit n'est pas installé dans ce conteneur : les passages se feront sous Chromium
(`playwright.chromium.config.js`), fichier par fichier. Le verdict WebKit reste celui du Mac.

### 5.3 Les parcours assistés

**« Évaluer une première production »** (`js/parcours-evaluer.js`) traverse l'assistant, par « + Nouvelle pratique »,
`porteEntree`, `modeleChoisi` et « Suivant → ».

| Lieu | Ce qui reste vrai | Ce qui devient faux |
|---|---|---|
| « Je regarde », étape 1 (`:1416-1436`) et étape 2 | le geste (« Touche « Partir d'un modèle », puis « Suivant → » »), la carte ciblée (`porteEntree`, valeur `modele`), le titre « Choisis un modèle » | les deux lignes qui présentent les portes : elles en nomment deux, l'entrée en a trois |
| « Nous faisons », bulle 1, forme assistant (`:764-771`) | la consigne « Choisis la voie qui te convient, puis touche « Suivant → » » | les deux lignes des portes (deux portes nommées, pas trois) |
| « Nous faisons », bulle 2, voie « décrire » (`:794-805`) | le geste « Réponds à chaque écran, puis touche « Suivant → » » | « comment tu calcules la note finale, si tu appliques des règles particulières » : les questions ne sont plus celles-là. La porte « Je sais ce que je veux » tombe aujourd'hui dans cette forme (`voiePrise`, `:512` : tout ce qui n'est pas « Choisis un modèle ») |
| Bulle 2, voie « modèle » | tout (l'écran des modèles ne change pas) | |

Ces textes sont confrontés mot pour mot à deux consignes versionnées
(`CONSIGNE-2026-11-20-essai-parcours.md`, section D ; `CONSIGNE-LOT-2026-11-18-je-regarde-evaluer.md`, section D) par
`sentinelle-parcours-evaluer-2026-11-09.test.js` et `sentinelle-je-regarde-evaluer-2026-11-18.test.js` : un texte de bulle
changé se change aux deux endroits. Les harnais (`harness/nous-faisons-evaluer-de-banc.js`,
`harness/recevoir-modele-de-banc.js`) servent une quinzaine de fichiers d'essai ; leur voie « modèle » reste vraie, leur
voie « décrire » (`bulle2Decrire` : coche le premier choix de chaque écran) reste jouable mais mène ailleurs.

**« Suivre ton groupe par cibles »** (`js/parcours-cibles.js`) **ne traverse pas l'assistant** : aucune mention de
l'assistant dans le fichier. Il ouvre la fiche de la pratique de la démo. Le mandat le supposait ; mesuré, rien n'y casse.

**L'aide de la fenêtre** (`accompagnement-contenu-popup.js:1607`, « modal-wizard-pratique ») décrit huit étapes qui
n'existent plus depuis longtemps : antérieur au lot, *inscrit* au rapport.
