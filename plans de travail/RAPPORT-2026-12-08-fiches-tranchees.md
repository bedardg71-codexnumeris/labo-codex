# Rapport — les fiches tranchées du 8 décembre 2026

Branche `lot/fiches-tranchees-2026-12-08`, partie de `main` à **1.268.0 (bf22d44)** : la 1.269.0 (Luciole) n'est pas
fusionnée sur `main`, ce lot ne la contient donc pas. Demande de fusion **en brouillon** ; aucune release, rien sur
`main`, `js/changelog-data.js` non touché. Une fiche par commit (`git log main..HEAD`).

Consigne : `knowledge/claude/consigne-2026-12-08-fiches-tranchees-matin.md` ; décisions :
`knowledge/claude/decisions-2026-12-08-export-recherche.md`, puis les ajouts de Grégoire relayés pendant la session.

## Preuves d'ensemble

- **Vitest entier** (depuis `tests/`), après les corrections de la relecture : **13 954 essais, tous verts**.
- **Chromium** (indice seulement) : les specs de chaque fiche, vertes. Trois rouges **déjà là sur `main`** (vérifié en
  remettant les fichiers de `main`) : `groupe-nomme-son-cours-872b` étape 6 (« 00003 · sans cours ») ;
  `registre-longitudinal-915` R5 lot 4 (tuile décalée de 2 px) ; `lot-a-anonymisation-enregistre` R5 (10 lignes de
  présences attendues). **WebKit se juge sur le Mac.**
- **Relecture croisée** par un regard neuf (sous-agent, lecture seule) : quatre affichages de P restés à l'entier ou
  avec un point (Comparateur ×2, survol de la distribution P du Suivi, infobulle du graphique de l'élève) et un risque
  de faux positifs des noms scouts (animaux d'usage courant). Les cinq sont **corrigés** (commit 7e4b80b) : c'était ce
  lot qui n'était pas fini. Ses remarques sont plus bas, chacune avec son issue.

## Fiche par fiche

| Fiche | Mesuré | Fait et prouvé | Banc (rouge sous mutation) |
|---|---|---|---|
| #1200 | — | Coche : 60 % pour tout le monde ; commentaire de `SEUIL_POINTS_PRIORITE` | aucun code |
| #430, #428 | — | Coches : le nettoyage est gardé | aucun code |
| #1053 | — | Coche : fermée telle quelle, `navigation.js` intouché | aucun code |
| #1297 | texte d'origine | « Copiée de ton tableur... » | `zone-de-collage-tableur-1297` |
| #1198 | sans seuil de maîtrise, tout était coloré au-dessus du seuil minimal | zone neutre | `seuil-minimal-seul-neutre-1198` |
| #1052 | **4 fonctions mortes, pas 5** : `basculerVerrouillageCritere` était déjà partie (28 oct.) | retirées avec leurs lignes de `noms_stables.json` (accord de Grégoire) | `sentinelle-1052-quatre-noms-morts-retires` |
| #1168 | titre « --- Langue --- » figé | titre = nom du critère algorithmique ; **repli** sans nom : « Erreurs annotées », le libellé déjà au PDF (aucun mot neuf) | `sentinelle-764…`, `mesure-ce-que-l-eleve-lit…` |
| #1133 | le PDF lisait `erreurs` seulement | lit aussi `totalErreurs` ; `_calculerScoreAlgoCategories` intouché ; rien réécrit | `ligne-des-erreurs-mode-categories-1133`, spec réécrite |
| #1211 | 10 productions sur 11 du pack nomment une grille du pack | la production gardée emporte une copie de sa grille. **Restes** : `estDemo` d'une échelle gardée seule ; « Inspiré de … par Inconnu » ; les exemplaires déjà gardés gardent leur grille morte (stock, non réparé) | `production-demo-emporte-sa-grille-1211` |
| #579 | « Dupliquer » et « Dériver » figent l'échelle | option « Suivre si rien ne change ». **Limite** : une copie existante cesse de suivre si l'on retouche ensuite les niveaux | bancs #579 |
| #1110 | refus pour la grille seule | refus aussi pour cartouche et production, phrase acceptée | `partage-grille-emportee-a-completer-1110` |
| #1346 | le PDF lisait `configuration.affichageNote`, que personne n'écrit | une lecture, `affichageNoteDeLaPratique` : la racine gagne, puis `configuration`, puis `config`. Qui n'a jamais touché le choix garde « complet » | `pdf-lit-l-affichage-de-la-fiche-1346` |
| #1277 | **aucun affichage « sur 80 » n'existe** | étiquette « Conversion », jamais dans les totaux, la base suit la grille (`conversionSur`, ne voyage pas au partage). **Non construit** : l'affichage « sur 80 », il demande un écran neuf | `materiel-dissection-sous-total…` (a-d) |
| #1170 | voir la fiche au BACKLOG | « Changer de cours » ; **garde d'arrêt** : un·e élève avec évaluations ou présences garde son cours | `changer-de-cours-1170` (unit + spec) |
| #1298 | — | résultat iPad ajouté à la fiche (aucune copie liée sur 138) ; **non cochée** : le Mac reste dû | — |
| Insectes | voir plus bas | l'en-tête nomme le groupe par un insecte | `groupe-anonyme-nom-d-insecte` |
| Note retenue | aucune saisie manuelle n'existait | voir plus bas | `note-retenue` (unit + spec), `tableau-notation-1` F1b |
| #1076 | une seule fonction arrondissait à l'entier (`arrondirIndiceSurCent`) | voir plus bas | `sentinelle-demies-indice-p-monte`, `sentinelle-723-export-note-arrondie-au-dixieme` |
| Noms scouts | « Élève N » partout | voir plus bas | `noms-scouts-eleves` (5 mutations) |

### La note retenue (Grégoire, 17 h 12 à 17 h 16)

Rangée à part (`notesRetenues`, par élève et trimestre), elle n'écrase jamais le calcul. Profil : un champ « Note
retenue » sous la note calculée ; en gras avec « fixée par toi », la calculée à côté, plus pâle ; une alerte si le
calcul change ensuite ; champ vidé = retour au calcul. Le tableau de notation et l'export la prennent, marquée, la
calculée à côté. Le PDF de l'élève la montre **à la place** de la calculée, sans la calculée ni la marque. La clé est
inscrite partout où vivent les autres clés par élève (trimestres, Réserve, correction de DA, codex, `DATA-OWNERSHIP.md`).

**Remarque de la relecture, inscrite ici** : un·e élève dont la note n'est **pas constructible** mais qui a une note
retenue sort à l'export avec la note retenue sous « Note finale » et « non constructible » sous « Statut ». Les deux
colonnes se contredisent ; laquelle doit l'emporter est à toi.

### #1076 : la note au dixième (« au dixième partout, maintenant », 17 h 11)

Une seule règle, `arrondirNoteAuDixieme` : au dixième, **la demie monte** (57,25 → 57,3 ; 78,45 → 78,5), le flottant
ramené au millionième d'abord (57,35 → 57,4). P au dixième partout : profil, liste, tableau de notation, tableau des
cibles, captures, Comparateur, Suivi, graphique de l'élève, export. **C reste entier.** Le niveau (#701) garde sa règle.
Le cas 59,5 à 59,9 reste un échec, sauf si tu fixes la note (note retenue).

- **Hypothèse** : le fichier pour Léa écrit la note avec un **point** décimal (59.5), comme tout nombre du CSV. Si Léa
  veut une virgule, c'est une ligne à changer.
- 69 essais de 22 bancs figeaient la note à l'entier : chacun vérifié (même note, arrondie au dixième au lieu de l'entier).
  Les constantes d'équivalence ont été régénérées : 1 566 valeurs, chacune vérifiée égale à p au dixième.
- **Remarque de la relecture, inscrite ici et laissée** : `snapshots.js` arrondit encore à l'entier la **moyenne P du
  groupe** (`moyenneP`), une statistique et non la note d'un·e élève.

### Mode anonymisé : les groupes en insectes, les élèves en noms scouts

**Insectes (12 h 10)** : « Groupe Abeille », « Groupe Libellule », « Groupe Coccinelle », « Groupe Grillon », puis la
suite (MOT PROPOSÉ) : Fourmi, Papillon, Luciole, Cigale, Bourdon, Sauterelle, Mante, Scarabée, Criquet, Guêpe, Phasme,
Puceron ; au-delà, « Groupe masqué ». Dans l'en-tête seulement. **Mesuré, encore en numéro ou en « Gr. A »** : listes
d'élèves (`anonymiserGroupe`), horaire (1350, 1381), aperçu (749), profil (3290), évaluation (123), rapport de présences
(587), Cadre (`trimestre-v2-etudiants` 501, 1127 ; `trimestre-v2-groupes-cours` 1071), travaux (7837), entités (133),
PDF (`export-pdf` 2115), export des résultats (159), export de la planification (423), captures (1291), vue simple
(558), rythme (312, 1062, 1272).

**Noms scouts (17 h 43-17 h 44)** : Mia Testeuse devient « Marmotte Tenace ». Choix techniques que j'ai faits, à toi
de les corriger s'ils ne vont pas :
1. deux élèves de même initiale reçoivent deux animaux différents (Marmotte, puis Mésange) ; quand une initiale est
   épuisée, l'animal libre suivant dans l'alphabet ;
2. **aucun insecte** (les groupes en portent), **aucun animal des fables** (renard, loup, corbeau, albatros…) et, après
   la relecture, **aucun animal d'usage courant** (élan, kiwi, caribou, raton, saumon, tigre). Raison : à
   l'enregistrement, tout animal du mapping écrit avec la majuscule est rendu au vrai prénom, comme l'était « Élève 12 ».
   Un texte réel qui écrirait « le Toucan » le recevrait aussi si un·e élève est Toucan : le risque est réduit, pas nul ;
3. qualités **épicènes** (elles s'accordent à tout animal) ; W n'a pas de qualité, d'où le repli « Sage » ;
4. le tableau des noms d'affichage est refait une fois au format scout ; il ne touche ni la liste ni les évaluations.

Le sélecteur d'élève de l'évaluation, qui disait « Élève 1, 2… » dans son propre ordre, porte maintenant le nom scout.
Restent sur « Élève N », par un autre mécanisme : la Réserve (`reserve-ouvrir.js` 846) et le registre longitudinal.

## Mots proposés le 8 déc. : tous acceptés tels quels (Grégoire, 21 h 32 à 21 h 35)

Les marques « MOT PROPOSÉ » du code sont devenues « MOT ACCEPTÉ » ou « acceptés tels quels ».


- **#1170** : bouton « Changer de cours » ; menu « Cours d'arrivée » ; case « Choisir » ; confirmation « N élèves passent
  de <A> à <B>. » (mots de la décision), puis « K élèves coché·es gardent leur cours : des évaluations ou des présences
  sont déjà inscrites à leur nom. » ; messages « Coche d'abord les élèves qui changent de cours. », « Choisis le cours
  d'arrivée. », « Aucun·e élève ne change de cours : … », « Les élèves coché·es sont déjà dans ce cours. »
- **#1277** : étiquette « Conversion », aide « Le total ramené sur une autre base (par ex. « Résultat sur 80 ») ».
- **Note retenue** : « Note retenue » ; « <note> fixée par toi · note calculée : <note> » ; « Note que tu fixes, sur 100
  (vide : la note calculée compte) » ; « La note calculée a changé depuis que tu as fixé cette note (elle était de
  <note>). » ; au tableau « fixée par toi · calculée : <note> » ; colonnes d'export « Note fixée par toi » (oui / vide)
  et « Note calculée ».
- **#1076** : en-tête d'export « Note finale (arrondie au dixième) ».
- **Insectes** : la suite de la liste (plus haut) et « Groupe masqué ».
- **Noms scouts** : les listes `ANIMAUX_SCOUTS` et `QUALITES_SCOUTES` de `js/modes.js` ; le repli « Sage » ; l'aide
  « chaque élève porte un nom scout, un animal suivi d'une qualité (« Marmotte Tenace ») » et l'infobulle de l'en-tête.

## Le menu « Calcul de la note » (accepté à 21 h 34, codé)

Ce qui lit ces mots : les options de `#mat-pratique-type` (`index.html` ~5568) ; `libelleDeLaMethode`
(`pratiques-gestion.js` 1553), qui recopie le texte de l'option dans l'étape « Méthode » de la chaîne de la fiche ;
l'infobulle `cn-pratique-type` (sigles CUM, HYB, STD, SPE, DEN) ; la note « Conseil » `note-pratiques` ; les essais
`retouches-1262` (« Hybride » lu au menu) et `fiche-composee-2026-12-02` (l. 459 : les options **doivent égaler**
`nomDeLaFamille`, les noms des badges). Changer les mots du menu défait cette parité voulue : l'essai est à réécrire, et
la chaîne de la fiche dira le calcul (ce qui est le but).

Proposition :
- étiquette : « Calcul de la note » (au lieu de « Type de pratique ») ;
- `sommative` : « Tous les résultats comptent, chacun à son poids » ;
- `standards` (hybride) : « Une sélection de résultats compte, avec les obligatoires » ;
- `specifications` : « Le nombre de tâches acceptables fixe la note » ;
- `denotation` : « Tu fixes la note à la fin, d'après les cibles atteintes » ;
- `cibles` : « Un niveau par cible fixe la note ».

## Les 13 icônes « i » de l'ancienne forme (« Toutes, telles quelles », 21 h 35, codées)

| Écran | Texte (début, exact) | Recommandation | Motif |
|---|---|---|---|
| Conception › Productions (`note-productions`) | « Les productions représentent l'ensemble des travaux… » | retirée | doublon du glossaire, entrée « Production » |
| Conception › Grilles (`note-grilles`) | « Les grilles de critères définissent les aspects… » | retirée | doublon du glossaire, « Grille de critères » |
| Conception › Cartouches (`note-retroactions`) | « Les rétroactions seront générées automatiquement… » | retirée | doublon du glossaire, « Cartouche de rétroaction » ; le futur « seront » est périmé |
| Conception › Pratiques (`note-pratiques`) | « Une pratique de notation définit comment les notes sont calculées… CUM… DEN… » | transférée en infobulle | texte validé le 2 déc. ; l'infobulle `cn-pratique-type` dit déjà les sigles, en plus court : les fondre |
| Suivi › Groupe, indicateurs (`note-indicateurs`) | texte calculé : l'explication A-C-P (`genererExplicationCalculIndices`) et les courbes de Gauss | transférée en infobulle | la même explication est au profil ; l'en-tête de la Liste la résume |
| Suivi › Groupe, apprentissage (`note-apprentissage`) | « Profils d'apprentissage : l'application classe chaque étudiant·e… » | intégrée au parcours assisté | texte validé le 4 déc. ; trop long pour une bulle ; sa place est l'étape du Suivi |
| Suivi › Groupe, trajectoires (`note-trajectoires`) | « Trajectoires par production : chaque ligne représente… » | transférée en infobulle, découpée | une légende de graphique : une bulle par réglage (mesure, médiane, sans jetons) |
| Labo › Études, corrélations (`note-corr-long`) | « Lecture du graphique Corrélations (r)… » | transférée en infobulle | légende ; l'infobulle `labo-correlations-longitudinales` existe déjà, à compléter |
| Labo › Études, jetons (`note-impact-jetons`) | « Lecture du graphique P avec jetons… » | transférée en infobulle | légende courte |
| Profil › Rapport (`conseil-rapport`) | « Le rapport est généré à la demande… copie-le avant de quitter l'écran. » | transférée en infobulle | une phrase d'usage ; l'infobulle `profil-rapport` existe |
| Profil › Engagement (`details-calculs-mobilisation`) | « Méthodologie de calcul » (A, C, P de l'élève, calculés) | gardée telle quelle **ou** infobulle : à toi | ce sont des chiffres de l'élève, pas un conseil : aucune des trois issues ne va sans perte |
| Profil › Habiletés (`details-calculs-performance`) | « Méthodologie de calcul… Pratique de notation active… » | idem | idem |
| Profil › Accompagnement (`details-calculs-accompagnement`) | « À propos de cette section… En attente de données… » | retirée | doublon de l'infobulle `profil-accompagnement` ; l'état « en attente » est dit dans la section |

## Les décisions du soir, codées (commits après 6cd4f62)

- **Export pour Léa** : le point décimal est gardé (59.5) ; un·e élève non constructible qui a une note retenue porte le
  Statut « fixée par toi » (`_statutAvecRetenue`, js/export-resultats-finaux.js ; essai note-retenue (c), rouge sous
  mutation).
- **Menu « Calcul de la note »** : étiquette et cinq options telles que proposées. L'étape « Méthode » de la chaîne de la
  fiche lit le menu : elle dit donc le calcul. Le nom de la famille reste au badge (`nomDeLaFamille`). Aucune donnée
  enregistrée ne change (les `value` sont les mêmes). Essais réécrits : sentinelle-ensembles-et-familles (les options ne
  sont plus les noms de famille), canonisation, familles-cum-hyb, renommage, specs fiche-composee et retouches-1262.
- **Les 13 icônes**, ce qui est fait :
  - retirées : Productions, Grilles, Cartouches (les quatre titres de Conception, devenus sans contrôle, sont masqués en
    entier, comme les autres pages) ; la carte « À propos » de l'Accompagnement (`aide: null`) ;
  - fondues en infobulle : Pratiques → `cn-pratique-type`, sur « Calcul de la note » (les lignes validées du 2 déc., sans
    balises ; la bulle des sigles qu'elles remplacent part) ; indicateurs du Suivi → `tdb-observer` (la phrase des courbes
    de Gauss, sans chiffre, et un renvoi à « Méthodologie de calcul » du profil, **mots neufs**) ; corrélations →
    `labo-correlations-longitudinales`, posée aussi sur le titre ; jetons → `tdb-impact-jetons` ; rapport →
    `profil-rapport` (l'en-tête vide qui ne portait que le « i » part aussi) ;
  - découpée : Trajectoires, cinq bulles (titre, Mesure, Étudiant·e en relief, Médiane, Sans jetons ; le `title` de
    « Sans jetons » part, la bulle le remplace) ;
  - gardées : les deux « Méthodologie de calcul » du profil ;
  - **suspendue : « Profils d'apprentissage »** (`note-apprentissage`). Le parcours 7 ne passe pas par la carte des
    besoins d'intervention : l'y intégrer, c'est écrire une étape neuve de parcours, ce qui dépasse « telle quelle ».
    L'icône reste : décision de Grégoire (8 déc., 17 h 20), « Garder l'icône ».
- **Une erreur corrigée en chemin** : l'ancienne bulle des corrélations disait « ■ = séance avec dépôt » ; le graphique
  dessine un cercle vide (js/correlations-longitudinales.js). La bulle dit maintenant ce que dit la note : « Cercles vides ○ ».
- **Code parti avec la note A-C-P du Suivi** : `mettreAJourNoteIndicateurs`, `genererExplicationCalculIndices` et
  `_nomFamillePratiqueActive` (plus aucun lecteur) ; leur essai sentinelle-note-indicateurs-acp-310 est retiré. Nouvel
  essai : `tests/unit/icones-i-tranchees-2026-12-08.test.js`, rouge sous deux mutations (une bulle retirée de son repère,
  l'« i » de l'Accompagnement rétabli).

## Ce que Grégoire vérifie sur l'aperçu

Fait le 8 déc. au soir : la note au dixième (virgule au profil ; le Suivi et le Comparateur sans décimale, accepté tel
quel) ; le mode anonymisé (Groupe Abeille, noms scouts). Laissés pour sa vraie classe, faute de données dans l'aperçu :
la note retenue, l'export pour Léa, l'adresse « Bonjour Marmotte ! » (couverte par les bancs), « Changer de cours ».


1. **Note au dixième** : ouvre le profil d'un·e élève ; la note du cours a une décimale (ex. 87,6 %). Même chiffre au
   tableau de notation, au Comparateur et au survol d'une bulle du Suivi.
2. **Note retenue** : dans ce profil, tape 60 sous « Note retenue » ; elle passe en gras avec « fixée par toi », la
   calculée à côté. Au tableau de notation, la case dit « fixée par toi · calculée : … ». Vide le champ : la calculée
   revient.
3. **Export pour Léa** : Exporter les résultats ; la colonne dit « Note finale (arrondie au dixième) », puis deux
   colonnes au bout. Ouvre-le dans Léa (ou dis si Léa veut une virgule).
4. **Mode anonymisé** (le masque de l'en-tête) : le groupe s'appelle « Groupe Abeille » ; chaque élève porte un nom
   scout (« Marmotte Tenace »). Ouvre une évaluation, coche « Adresse » : « Bonjour Marmotte ! ». Reviens au mode
   normal : la rétroaction dit le vrai prénom.
5. **Changer de cours** : Cadre › Groupe d'étudiant·es, coche deux élèves sans évaluation, choisis le cours d'arrivée,
   « Changer de cours » ; la question dit combien passent de quel cours à quel autre.
6. **Sur le Mac** : la vérification de #1298 (Réglages › Données › Maintenance) ; le verdict WebKit.
