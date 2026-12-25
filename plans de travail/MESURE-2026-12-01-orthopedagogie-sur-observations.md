# L'orthopédagogie sur le système d'observation : mesure (1er déc. 2026)

**En bref.**
- Le service existe depuis septembre (on le crée par « Rencontres »), mais il n'a ni dossier, ni épisode, ni banque d'interventions : ces trois étages sont à écrire. La séance, elle, a déjà où se poser.
- Le cœur de l'observation de « Par standards » se reprend presque tel quel : inscrire, pour un élève et à une date, un niveau ou une simple remarque, avec ses critères et ses tampons. Ce qui l'**affiche** suppose une classe munie d'une pratique et montre une note : c'est cela qu'il faut adapter.
- « Le dossier affiche le dernier niveau inscrit » existe déjà, sur une branche ouverte cette nuit qui attend son essai au navigateur.
- Le vrai nœud est le trimestre : tout s'y range, et un dossier qui traverse les années n'y tient pas. Je recommande de ranger le service **hors du trimestre**, comme le Suivi longitudinal, et de le décider avant la première observation écrite.
- Poser un code aujourd'hui passe par une grille pondérée, une production, un import et une évaluation qui enregistre une note. Le diagnostic sans note (erreurs sur mots) est à écrire.
- La branche des codes en lettres se réunit sans peine (un seul fichier en conflit, des numéros de version), mais attend ton essai sur le Mac et l'iPad.
- **Premier lot proposé** : une vue d'orthopédagogie où, seule, on ouvre un dossier, inscrit une séance, pose un niveau sur un processus et relit le dossier.
- Ce qui t'attend : le sort des données que l'orthopédagogue a déjà créées chez elle, la Réserve, et le renommage de « Rencontres ».

Base : `origin/main` = `a74ed9865` (1.262.0), lecture seule, aucun banc lancé. Le dépôt de cette session est un clone superficiel (histoire de `main` coupée au 25 nov.) : les chiffres de la branche des codes en lettres (§ 4) ont été pris dans un clone complet fait à part.
**Confidentialité** : aucun mot, code ni besoin du dossier réel ici ; les exemples sont fictifs.
Légende : **mesuré** = lu dans le code ou par une commande, ligne citée ; **supposé** = déduit, pas éprouvé ; **non mesuré** = pas vérifié.

---

## 1. Ce qui existe

### 1.1 Le service (mesuré)

- **Un service est un cours** : un enregistrement de `cours` (clé **globale**) avec `nature: 'service'` (`js/entites/cours-entite.js:34-39`). Le test unique : `estCoursService` et `contexteActifEstService` (`js/modes.js:568-576`), appelés par 13 fichiers.
- **Porte 1, Suivi › Rencontres, « trois questions »** (dates du trimestre s'il n'y en a pas, nom du service, liste d'élèves) : `js/rencontres.js:143-191`. `creerMonService` écrit un trimestre au besoin, le cours-service, les élèves dans `cle('groupeEtudiants')`, un groupe-cours **sans horaire et sans pratique** (`pratiqueId: null`, `rencontres.js:408`), puis l'active (`:310-430`).
- **Porte 2, Cadre › Cours**, menu « Cours ou service » (`index.html:6456` ; `js/trimestre-v2.js:313-314`). L'horaire y est facultatif pour un service (`js/trimestre-v2-groupes-cours.js:290-305`, `:825-829`).
- Un élève sans DA reçoit un **DA provisoire** : `9` suivi de six chiffres tirés de l'horloge (`rencontres.js:208-213`).
- Les mots « Orthopédagogie », « orthopédagogue » ont un point unique (`js/mots-nature.js:55-77`). **Aucun module « orthopédagogie »** dans le code : exclu exprès par le cadrage du 11 sept.

### 1.2 Le sous-onglet « Rencontres » (mesuré)

| Où | Ligne | Rôle |
|---|---|---|
| `js/config.js` (**protégé**) | `:78-80` | `{ id: 'rencontres', label: 'Rencontres' }` |
| `js/navigation.js` (**protégé**) | `:173` (la bulle), `:280-284` (`afficherRencontres`), `:395-405` (sur un service, « Interventions » disparaît), `:465-477` (la barre suit le contexte) | |
| `index.html` | `:8076-8087` (titre « Rencontres (ortho.) », `:8081`) ; l'aide `:11163-11178` | |
| `js/rencontres.js` | `:55-97` | trois états : les trois questions ; la porte vers un service depuis un cours ordinaire (`:107-127`) ; la liste des rencontres |
| `js/accueil.js` | `:156-161`, `:205` | « Tu es orthopédagogue ? » ; la carte « Organiser tes rencontres » |

Une rencontre est une **intervention** (`js/interventions.js`) dite en mots de rencontre : `date, heure, type, titre, description, etudiants, observations, notesIndividuelles, statut, groupeCoursId` (`interventions.js:54-78`), clé `interventions` **par trimestre**, propriétaire `interventions.js` (`docs/DATA-OWNERSHIP.md:49`).

**Renommer en « Orthopédagogie »** touche `config.js:80` (ton autorisation), `index.html:8081` et l'aide, `accueil.js:205`, la bulle (`accompagnement-contenu-hover.js:775`), et des bancs : 24 fichiers contiennent « Rencontres ». L'identifiant `suivi-rencontres` peut rester (absent de `noms_stables.json`).

### 1.3 Ce qui a été écrit avant (mesuré)

- `plans de travail/CADRAGE-2026-09-11-rencontres-l-orthopedagogue-entre-par-suivi.md` : l'entrée par Suivi ; livré en 1.135.0 (#834).
- `docs/orthopedagogie/2026-10-19 Mesure — ce que l'application offre déjà au suivi de l'orthopédagogue.md` : la plus complète (dix écarts).
- BACKLOG : #835 (« taux de repérage ») en attente d'une réponse de l'orthopédagogue ; #836 ouvert ; #838 à toi ; #1112 ouvert dans SUIVI-BUGS (« à cadrer »). Aucun relais sur l'orthopédagogie depuis le 19 oct. (`grep -n -i ortho RELAIS.md`).

---

## 2. Le système d'observation de « Par standards » : quoi récupérer

### 2.1 La chaîne

Une pratique « Par standards » (`pratiquesConfigurables`) est assignée au groupe-cours (`groupesCours[].pratiqueId`). Elle désigne un **ensemble de cibles** (`ensemblesCibles`), une **échelle** (`echellesTemplates`) et un niveau « sans donnée ». Le tableau des cibles et l'écran « Observer » écrivent des **inscriptions** (`inscriptionsCibles`). `NoteCibles` en tire le **niveau retenu**, puis la note. Tout l'affichage passe par `designerPratiqueActive()` (`js/pratiques/pratique-registre.js:659-676`), qui lit la pratique du groupe-cours actif. **Un service naît sans pratique** (`rencontres.js:408`) : aujourd'hui, aucun écran des cibles ne s'y montre.

Supposé, non joué au navigateur : sur un service actif, la vue simple peut déjà créer « Par standards » en un écran (`VueSimple.creerParStandards`, `vue-simple.js:1925`), puis mener au tableau des cibles et à « Observer », colonne « Note » comprise.

### 2.2 Pièce par pièce

**(a)** réemployable telle quelle ; **(b)** après avoir levé une dépendance, nommée ; **(c)** à écrire.

| Pièce | Statut | Dépendance (où elle se lit) | Clés, propriétaire |
|---|---|---|---|
| **L'inscription** (`js/pratiques/inscriptions-cibles.js`) : `da`, `cibleId`, `niveau` ou aucun, `date`, `origine` (production, **observation**, **conversation**), `noteBreve` (600 car.), `criteres`, `tampons` ; on ajoute, on n'efface pas (l'annulation est une entrée de plus) | **(b), presque (a)** | **Le trimestre seulement** : `cle(CLE)` à la lecture (`:687-690`) et à l'écriture (`:703-718`). Aucune production exigée (`productionId: null` admis). L'historique d'une case filtre par `ensembleId` (`:383-399`). | `inscriptionsCibles`, par trimestre ; `pratiques/inscriptions-cibles.js` (DATA-OWNERSHIP:54) |
| **Cibles et critères** (`ensembles-cibles.js`, `editeur-cibles.js`) | **(b)** | **Le trimestre** (`:194`, `:211`) et **la note** : un poids > 0 par cible (`motifsRefusCibles`, `:103`) et un niveau à 0 % (`:33`). La vue simple pose le poids à 1 d'office (`vue-simple-donnees.js:846-848`) : même geste possible. | `ensemblesCibles` ; `pratiques/ensembles-cibles.js` (:53) |
| **Le niveau retenu** (`note-cibles.js`, `retenirParCible`) | **(b)** | **La pratique** : il lit `configuration` (ensemble, échelle, niveau « sans donnée ») et l'échelle du trimestre (`:295-300`). Il retient aujourd'hui **le meilleur**. La note (`calculerNote`) est séparée : `retenirParCible` ne la lit pas. | lit seulement |
| **« Le dernier niveau inscrit »** (branche `claude/friendly-davinci-l7f3nn`) | **(a)** une fois fusionnée | Un champ de la configuration, `niveauRetenu: 'recent'` ; absent = « le meilleur ». Retient la dernière inscription non annulée qui porte un niveau ; une remarque sans niveau n'y entre jamais. | `pratiquesConfigurables` |
| **L'échelle** (`echelles.js`) | **(b)** | **La note** : cinq champs exigés par niveau, dont trois sans objet ici (`CHAMPS_REQUIS_NIVEAU`, `:2997` ; refus `:2700-2704`). L'échelle de départ de « Par standards » est déjà complète (`ensembles-cibles.js:165-188`). | `echellesTemplates` ; `echelles.js` (:71) |
| **Le tableau des cibles** (`tableau-cibles.js`) | **(b)** | **Le groupe-cours et sa pratique** (contexte pris à `tableau-notation.js:141-147`, `:248-255`) et **la note** (colonne « Note », `:57`, `:315`). `completerContexte(base)` (`:187-204`) reçoit déjà élèves et pratique en paramètre : c'est la couture. | lit seulement ; écrit par `InscriptionsCibles` |
| **« Observer »** (`observation-cibles.js`) | **(b)** | **Le contexte du tableau** : `ouvrir(ctx)` refuse sans ensemble, cibles ou élèves (`:382-383`) ; **le groupe**, pour « tout le groupe » et les absents (`:372-376`). Ne lit jamais la note (`:17-24`) : rien à masquer. | écrit `inscriptionsCibles` ; lit `presences` |
| **Les tampons d'observation** (`travaux-outils.js:1093-1116`, `tampons-bibliotheque.js`) | **(a)** | Aucune : ni groupe ni trimestre. Il faut seulement une catégorie cochée « D'observation » (`travaux-outils.js:1034-1058`). Leur bibliothèque peut servir de moule à la banque d'intitulés (supposé). | clés **globales** ; `bibliothequeTampons` absente du registre |
| **Le profil « Cibles »** (`profil-cibles.js`) | **(b)** | **La pratique active** (`:61-70`) ; **la note** : la carte « Note du cours » (`:111`) est à taire. La carte 2 (chaque cible, son niveau retenu, toutes ses traces datées, `:143`) **est** l'affichage du dossier. | lit `groupeEtudiants` du trimestre (`:72-75`) |
| **Le diagnostic d'un texte** (erreurs sur mots, au total et par code, sans note) | **(c)** | Briques : le compte par code d'une annotation (`compterCodesAnnotation`, `travaux-outils.js:3007`, fonction pure). Le nombre de mots vit **dans l'évaluation**, qui enregistre une note d'office (`evaluation-sauvegarde.js:235`). Aucun rapport par code n'est calculé nulle part. | |
| **Dossier, épisode, intervention, banque d'intitulés** | **(c)** | Rien d'équivalent (grep « banque » : cartouches et aide seulement). | |

**Ce qui se dégage** : les données d'observation ne dépendent que du trimestre ; ce sont les **écrans** qui dépendent de la classe, de sa pratique et de la note. Le parcours 9 (`parcours-cibles.js`) est lié à la démo et à des textes figés : hors sujet.

### 2.3 Poser un code aujourd'hui (mesuré)

Un code est un **sous-critère** du premier critère algorithmique de la grille de la production de la copie (`codes-annotation.js:1-30`, `:396-408`), et n'existe que si sa pondération est > 0 (`:223-229`).

| Écran | Ce qu'il exige | Sans objet pour l'orthopédagogue |
|---|---|---|
| Conception › Grilles | grille, critère algorithmique, et par code : code, nom, **pondération**, rétroaction (`grilles.js:6214-6231`) | pondérations, formule, rétroaction |
| Conception › Productions | titre, type, pondération, échéance, **grille**, échelle, cartouche (`productions.js:1880-1930`) | presque tout : la production n'est que le pont copie → grille |
| Évaluations › Préparer | le fichier, le **DA**, la production ; doublons cherchés dans le groupe-cours actif (`travaux-import.js:767`, `:826-833`) | |
| Évaluations › Annoter | poser le code ; taper le nombre de mots ; enregistrer écrit une **note** (`evaluation-sauvegarde.js:235`) | la note, le niveau, la rétroaction |

C'est le constat du 26 nov., retrouvé dans le code : quatre écrans, une vingtaine de champs, dont la moitié porte une note. `comptes-erreurs-stock.js` n'est pas sur ce chemin (outil de console, #1142).

---

## 3. Le nœud du trimestre

### 3.1 Ce qui est préfixé, ce qui ne l'est pas (mesuré)

- `window.cle` (`js/trimestres.js:388-450`) préfixe une clé de `CLES_NAMESPACEES` par le trimestre actif ; une clé de `CLES_GLOBALES` (`:221-247`) reste nue. L'id d'un trimestre est `session + année` (`:521-522`) ; un seul trimestre est actif à la fois.
- **Globales déclarées** : `trimestres`, `cours`, `enseignants`, **`registreLongitudinal`** (#915, « traverse les trimestres par construction », hors de `supprimerTrimestre`), **`devisMinisteriels`** (28 nov.), et quelques autres. Les tampons sont globaux de fait.
- **Lire un autre trimestre sans basculer** : `cleSource(nomCle, trimestreId)` (`trimestres.js:471`), déjà employé par le registre longitudinal et par le voyage des pratiques « Par standards » (`ensembles-cibles.js:291-300`).
- **L'identité d'un élève tient au seul DA** (`registre-longitudinal.js:245-258`). Trois fragilités : le DA provisoire change d'un trimestre à l'autre (`rencontres.js:211` ; le registre le dit : « un DA fabriqué n'est partagé par personne », `:242-244`) ; corriger un DA ne vaut que pour le trimestre actif (`correction-da.js:1-24`, `:158-193`) ; l'anonymisation ne connaît que le trimestre actif (`registre-longitudinal.js:270-275`).
- Le codex emporte **toutes** les clés (`codex.js:481-482`), bien que `docs/architecture/ECOSYSTEME-DONNEES.md:42` le dise limité à un trimestre. La Réserve, elle, travaille par groupe-cours et trimestre (`reserve.js:58-104`) : le registre longitudinal n'y entre pas.

### 3.2 Trois voies

**A. Un « trimestre de service » à durée libre.** Tout marche sans changement de clés. Coûts : l'id `session + année` n'admet pas un trimestre hors H, E, A (`trimestres.js:521-522`) ; le calendrier engendré, les sélecteurs, le tri du registre ; un seul trimestre actif, donc qui tient un service **et** enseigne bascule de trimestre pour changer de métier ; un trimestre jamais fini ne s'archive jamais. **Déplace le problème sans le régler.** Déconseillée.

**B. Un magasin du service, hors trimestre.** Une clé globale neuve, inscrite à `CLES_GLOBALES` comme `registreLongitudinal`, porte dossier > épisodes > interventions > séances, et les observations du service. Les modules de cibles reçoivent un **magasin en paramètre**, dont le défaut reste `cle(CLE)` : rien ne change pour l'enseignant·e. La couture est étroite : un écrivain (`inscriptions-cibles.js:703-718`) et quatre lectures (`ensembles-cibles.js:194`, `inscriptions-cibles.js:687`, `note-cibles.js:295-300`, `tableau-cibles.js:179`). Fichiers : `trimestres.js` (le registre), les modules de cibles, `observation-cibles.js`, `profil-cibles.js`, `correction-da.js` (une famille globale de plus, sur le modèle `:158-193`), `codex.js` (fusion par `id`), `DATA-OWNERSHIP.md`, un module propriétaire neuf. Effets : le codex l'emporte ; **la Réserve non** (comme le registre) ; `supprimerTrimestre` ne l'atteint pas ; le dossier ne voyage jamais par le partage.

**C. Rester par trimestre et réunir à la lecture.** Tout s'écrit comme aujourd'hui ; le dossier est une lecture qui parcourt les trimestres par DA (`cleSource`, sur le modèle `registre-longitudinal.js:216-263`) ; chaque trimestre, un geste « reconduire le service » recopie élèves, cibles et échelle. Peu de fichiers. Mais un épisode à cheval sur deux trimestres est coupé en deux, il faut trois reconductions par an, le service suit le calendrier scolaire qu'il ne suit pas, et le DA provisoire casse la couture.

### 3.3 Recommandation : la voie B, décidée avant la première écriture

**Motif.** Les deux décisions déjà prises (« le service a sa propre période » ; « un dossier par élève, ouvert en permanence ») font du **service**, et non du trimestre, le propriétaire de ces données. A déplace le problème ; C le contourne au prix d'un rituel et d'épisodes coupés. B a deux précédents vivants (registre longitudinal, devis) et une couture petite.
**Conditions.**
1. Trancher **avant** qu'une seule observation d'orthopédagogie soit écrite : le premier magasin qui reçoit une donnée devient un stock à porter (« tarir n'est pas réparer »).
2. Donner au dossier **son propre identifiant**, le DA n'en étant qu'un attribut (choix technique, que je retiens) : un DA provisoire se corrige alors sans réécrire l'histoire.
3. Dire que la Réserve n'emporte pas ce magasin (question 2).
4. Laisser où il est le stock déjà écrit chez l'orthopédagogue (question 1).
**Repli** : si le premier lot devait ne rien changer au rangement, C, en sachant qu'il deviendra un stock à relire par B.

---

## 4. La branche des codes en lettres (`lot/codes-en-lettres-1-lisibles`)

Mesuré dans un clone complet, le clone superficiel donnant de faux chiffres :
- **187 commits de retard sur `main`, 6 d'avance.** Base `5a2bc31be` (24 nov., 1.258.1). Commits : `c1c6d414`, `3dc0cf3c`, `b018478a`, `1341e91a`, `d5c6c95c`, `96a06e38` (24-25 nov.).
- Elle touche 21 fichiers hors images (+1 970 / −66) : `annotation-formes.js`, `codes-annotation.js`, `grilles.js` (le champ Code, quatre caractères au plus), `travaux-annotation.js`, `travaux-outils.js`, `travaux-export-pdf.js`, `synthese-retroaction-rendu.js`, `materiel-dissection-lecture.js`, `styles.css`, `index.html`, des pièces d'essai, quatre bancs.
- **Conflits avec `main`** (`git merge-tree`) : **un seul fichier, `index.html`, trois blocs, tous des numéros de version `?v=`**. Le reste fusionne seul ; même résultat après la branche `friendly-davinci`.
- Son rapport (`plans de travail/RAPPORT-2026-11-24-codes-en-lettres-lot-1.md`, sur la branche) : rien n'a tourné sous WebKit ni sur l'iPad ; tous les codes vivent sous le **premier** critère algorithmique de la grille ; la règle de ce qu'un code peut être est recopiée trois fois (`codes-annotation.js:218`, `tables-cas-algo.js:64`, `materiel-dissection-lecture.js:1171`). Le défaut 1 de son essai est déjà corrigé sur `main` (`b48bd9da`, 1.259.0).

**Ce qu'il reste pour la réunir** : fusionner `main` et résoudre les trois numéros de version ; retirer les pièces d'essai (`departs/ESSAI-codes-en-lettres-lot-1.zip`, sa section de `departs.html`, trois fichiers de bancs d'essai) ; ton verdict WebKit sur le Mac et l'essai iPad ; relire ses textes ; inscrire ses trouvailles au BACKLOG ; la release. Non mesuré : la branche locale `mesure/codes-en-lettres` que nomme RELAIS.md (`:93`), jamais poussée.

---

## 5. Découpage proposé

Deux leçons du document voisin (`MESURE-2026-12-01-vue-simple-en-vue-etendue.md`) valent ici : une vue qui se dessine dans des conteneurs fixes ne se réemploie plus ; et chaque retouche du tableau est née à la frontière entre deux vues. La vue d'orthopédagogie se bâtit donc **dès le départ** sur le modèle du tableau (un hôte reçu, des requêtes rapportées à l'hôte).

### Préalable : fusionner `claude/friendly-davinci-l7f3nn`
Elle porte « le dernier niveau inscrit ». 0 commit de retard, 2 d'avance (`a38e168a7`, `c65e83044`), demande de fusion n° 73 en brouillon. Reste son verdict WebKit et son essai iPad. Hors de ce chantier, mais il en dépend.

### Lot 1 : un dossier, une séance, un niveau
- **À l'écran** : quand le contexte actif est un service, l'application s'ouvre dans la vue d'orthopédagogie (la première fois, on y arrive par « Rencontres », qui crée le service). On y voit la liste des élèves du service ; on ouvre le dossier d'un élève (un épisode s'y ouvre d'office, daté du jour) ; on inscrit une séance (date, description) ; on y pose, sur un processus, un niveau ou une remarque ; on relit le dossier : les séances, et pour chaque processus son **dernier** niveau inscrit et ses traces datées. Un menu ramène à la vue étendue. Exemple fictif : Zoé Tremblay-Fictif, processus « Réviser son texte », niveau posé « En voie d'acquisition » le 3 déc.
- **Fichiers** : un module neuf (la vue et son magasin, propriétaire de la clé globale neuve) ; `index.html` (ses sections et sa barre) ; `trimestres.js` (la clé dans `CLES_GLOBALES`) ; `inscriptions-cibles.js`, `ensembles-cibles.js`, `note-cibles.js` (le magasin en paramètre, défaut inchangé) ; le moment où la vue se pose (`vue-simple.js`, `_poser` et `_vueCalculee`, `:411-438`, ou un point voisin dans `contexte.js`) ; `docs/DATA-OWNERSHIP.md` ; des bancs.
- **Choix techniques que je retiens** : la vue d'orthopédagogie se **déduit** du contexte et ne se mémorise pas (pas de troisième préférence dans `laboCodex.vue`) ; le dossier a son identifiant ; poids 1 d'office pour chaque processus, comme la vue simple ; l'échelle se pose avec deux champs (code et nom), les trois autres remplis d'office (supposé suffisant pour « le dernier niveau », qui n'a pas besoin de l'ordre des niveaux ; à vérifier sur la branche `friendly-davinci`, dont le rapport dit que l'ordre illisible bloque encore la retenue). Le schéma porte les quatre étages dès ce lot : la séance a un champ d'intervention facultatif, rempli au lot 2.
- **Sans toi** : le code, oui. Mais trois réponses doivent précéder la première écriture (questions 1 à 3), et les mots de l'écran sont à toi (question 6).
- **Risque** : moyen. C'est le lot qui crée le stock ; une erreur de rangement s'y paie pour toujours. Les modules de cibles servent les enseignant·es : le magasin en paramètre doit garder leur chemin intact (bancs existants inchangés).

### Lot 2 : épisodes, interventions et leur banque ; tampons
- **À l'écran** : fermer un épisode (date de fin), en ouvrir un autre ; inscrire une intervention dans un épisode, son titre tiré d'une banque que l'intervenant·e garnit ; rattacher une séance à une intervention ; poser des tampons d'observation en même temps qu'un niveau.
- **Fichiers** : le module du lot 1 ; la banque sur le moule de `tampons-bibliotheque.js` (supposé) ; `observation-cibles.js` ou son équivalent dans la vue.
- **Sans toi** : oui pour le code. La banque se remplit par l'orthopédagogue : rien n'y est écrit d'office.
- **Risque** : faible à moyen.

### Lot 3 : le renommage et la porte
- **À l'écran** : le sous-onglet « Rencontres » de Suivi s'appelle « Orthopédagogie ».
- **Fichiers** : `js/config.js:80` (**protégé**), `index.html:8081` et l'aide, `accueil.js:205`, la bulle, 24 fichiers de bancs.
- **Sans toi** : non (zone protégée, mots). Peut rejoindre le lot 1 si tu l'autorises demain.
- **Risque** : faible ; long en bancs.

### Lot 4 : réunir les codes en lettres
- **À l'écran** : les codes de deux à quatre lettres, lisibles partout. § 4 pour le reste à faire.
- **Sans toi** : la fusion et le retrait des pièces d'essai, oui ; le verdict WebKit et l'iPad, non.
- **Risque** : faible (un seul fichier en conflit).

### Lot 5 : le diagnostic d'un texte, sans note
- **À l'écran** : sur une copie déposée dans le dossier, poser des codes, inscrire le nombre de mots, lire le rapport erreurs sur mots, au total et par code, sans aucune note.
- **Fichiers** : une liste de codes qui ne soit pas une grille pondérée ; un nombre de mots porté par la séance ou la copie, pas par l'évaluation ; le calcul, à partir de `compterCodesAnnotation` ; la palette d'annotation (`travaux-annotation.js`, `codes-annotation.js`). L'import d'une copie exige aujourd'hui le groupe-cours actif (`travaux-import.js:826-833`) : à lever pour le dossier.
- **Sans toi** : non pour la liste de codes (ce sont les mots et la didactique de l'orthopédagogue, que tu relaies).
- **Risque** : élevé ; c'est le plus gros. Après le lot 4.

---

## 6. Questions pour Grégoire

1. **Les services et rencontres que l'orthopédagogue a déjà créés chez elle : on les laisse où ils sont, lisibles depuis la vue étendue, sans rien recopier dans le nouveau dossier ?** Recommandation : oui. Motif : c'est un stock réel ; le réécrire relève de toi et d'elle, et il n'est pas nécessaire pour commencer.
2. **Acceptes-tu que le dossier d'orthopédagogie parte avec le codex mais pas avec la Réserve, comme le Suivi longitudinal ?** Recommandation : oui pour le lot 1, avec un chemin vers la Réserve inscrit au BACKLOG. Motif : la Réserve travaille par trimestre, et c'est précisément ce que le service quitte.
3. **Une observation sur un processus se pose-t-elle toujours dans une séance ?** Recommandation : oui, rattachée à la séance du jour. Motif : le dossier se relit alors par séance, et la date de l'observation est celle de la séance.
4. **Une seule échelle pour tous les processus d'un service, ou une par processus ?** Recommandation : une par service, au départ. Motif : c'est le moule de « Par standards » (une échelle par pratique), réemployé tel quel.
5. **Autorises-tu `js/config.js:80` (« Rencontres » devient « Orthopédagogie »), pour ce changement seulement ?** Recommandation : oui, dès le lot 1. Motif : la porte porte alors le nom de ce qu'elle ouvre.
6. **Les mots de la vue (son nom, les quatre étages tels que l'orthopédagogue les lira) : les veux-tu d'elle, de toi, ou proposés puis relus ?** Recommandation : proposés par la session, relus par toi, puis montrés à elle. Motif : ce sont ses mots de métier.
7. **Réunit-on la branche des codes en lettres avant d'ouvrir le diagnostic ?** Recommandation : oui. Motif : le diagnostic par code lit les codes, et la réunion ne coûte qu'un fichier en conflit.
8. **Le dossier `docs/orthopedagogie/` du dépôt contient le texte de deux courriels de l'orthopédagogue, et le dépôt est public. Les y laisses-tu ?** Recommandation : les sortir du dépôt. Motif : ce sont les mots d'une personne réelle, lisibles par tous. (Je n'en ai rien recopié.)

---

## 7. Ce que j'ai supposé

- La vue d'orthopédagogie se déduit du contexte et ne se mémorise pas ; on la quitte par le menu.
- Le dossier a son propre identifiant, le DA en attribut.
- Les deux champs de l'échelle (code, nom) suffisent à « le dernier niveau inscrit » ; à vérifier contre le rapport de la branche `friendly-davinci`.
- La bibliothèque des tampons peut servir de moule à la banque d'intitulés : lu, pas éprouvé.
- Le chemin « vue simple → Par standards → Observer » sur un service n'a pas été joué au navigateur.
- Le nombre de mots d'un texte est inscrit par l'intervenant·e (les copies manuscrites ne se comptent pas).

### Trouvailles en chemin (règle des trois issues)

| Trouvaille | Issue |
|---|---|
| `docs/orthopedagogie/` : les courriels d'une personne réelle dans un dépôt public | remonte à toi (question 8) |
| `docs/orthopedagogie/ORTHO-1-…md` et `ORTHO-2-…md` sont des copies à l'octet des brouillons du 12 sept. (`cmp`) | 3, commenter et oublier |
| `docs/architecture/ECOSYSTEME-DONNEES.md:42` dit le codex limité à un trimestre ; `codex.js:481-482` prend toutes les clés | 2, inscrire et continuer (la voie B s'appuie sur ce point) |
| `bibliothequeTampons` (`tampons-bibliotheque.js:16`) absente de `docs/DATA-OWNERSHIP.md` | 2, inscrire et continuer |
| Le dépôt de travail des sessions du nuage est un clone superficiel : `merge-base` et `rev-list` sur une branche partie avant le 25 nov. y rendent des chiffres faux | à dire aux sessions qui mesurent (pas un défaut du code) |
