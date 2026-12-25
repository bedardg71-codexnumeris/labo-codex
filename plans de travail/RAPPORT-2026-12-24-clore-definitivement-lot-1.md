# Rapport — « Clore définitivement », lot 1 (24 déc. 2026)

Branche `lot/clore-definitivement-2026-12-24`, posée sur `lot/1.293-d-geste-de-cloture-2026-12-23` (PR 241).
Cadrage : `/mnt/project-files/loi-25/CADRAGE-2026-12-24-cloture-definitive-et-archive-anonymisee.md`.
Décisions de Grégoire du 24 déc., 8 h 28 à 8 h 41 : fichier anonymisé offert sans être obligatoire ; copies de
sécurité et corbeille détruites sans exception ; services adaptés et mesure d'aide effacés d'office dès « Clore » ;
rappel discret à l'accueil, sans date imposée. Feu vert de codage : 8 h 41.

## Ce qui est fait

1. **« Clore » efface d'office** `sa` et `caf`. La case cochée d'avance du 23 déc. est retirée ; l'étape 2 dit ce qui
   est effacé, et, si le fichier est refusé, que ces deux renseignements ne seront gardés nulle part. Le fichier
   enregistré est noté au registre du trimestre (`codexDataAnonyme` : son nom, sa date).
2. **« Clore définitivement… »** dans le menu ⋮ d'un trimestre clos, à la place de « Supprimer… ». La même fenêtre,
   en mode définitif : le fichier fait à « Clore » est rappelé (ou un fichier est offert s'il n'y en a pas), ce qui
   est détruit et ce qui ne l'est pas est dit, le nom du trimestre se retape, puis `supprimerTrimestre` détruit.
   Une trace sans nom reste dans `trimestresClosDefinitivement` (clé globale neuve, inscrite au registre des clés
   et à `docs/DATA-OWNERSHIP.md`), lue par la bibliothèque des trimestres.
3. **Le rappel de l'accueil** : une ligne par trimestre clos qui porte encore des noms, avec le bouton du geste.
   Jamais la démo, jamais le trimestre ouvert à l'écran.

## Source ou stock ?

- **Source** : tout trimestre clos à partir de cette version perd `sa` et `caf` à « Clore ».
- **Stock** : les trimestres DÉJÀ clos gardent `sa` et `caf` dans leurs fiches (trouvaille du 23 déc.). Ce lot ne les
  touche pas : écrire dans les données de quelqu'un remonte à Grégoire. Le rappel de l'accueil les nomme, et
  « Clore définitivement » les détruit avec le reste, au geste de la personne.
- **Hors de portée** : les codex déjà enregistrés, les archives et les fichiers exportés portent encore les noms.
  La fenêtre le dit. Un ancien codex rouvert ou fusionné ramènerait le trimestre : voir « Trouvailles ».

## Suppositions de la session (à confirmer)

- **S1.** Un trimestre clos n'offre plus « Supprimer… », seulement « Clore définitivement… ». Motif : « Supprimer… »
  écrit d'abord un codex à part, nominatif (#1007), qui garderait ce que la clôture définitive détruit. « Supprimer… »
  reste offert aux trimestres ouverts.
- **S2.** À la clôture définitive, si un fichier a été enregistré à « Clore », il est rappelé et aucun autre n'est fait
  d'office. Motif : un second fichier donnerait d'autres identifiants aux mêmes élèves (deux fois les mêmes personnes
  dans une mise en commun) et ne porterait plus `sa` ni `caf`. Un bouton permet d'en refaire un quand même.
- **S3.** La confirmation est le nom du trimestre à retaper, comme pour « Supprimer… », plutôt qu'un mot fixe.
- **S4.** Le rappel paraît dès qu'un trimestre est clos, sans délai de grâce, et dit la date de clôture plutôt qu'une
  durée (« depuis le 20 décembre 2031 »).
- **S5.** La trace garde le nom du trimestre, ses dates, le NOMBRE d'élèves et le nom du fichier. Rien d'un élève.
- **S6.** Un trimestre clos que l'on consulte doit être quitté avant d'être clos définitivement (la suppression du
  trimestre actif est refusée par `supprimerTrimestre`).
- **S7.** Le rappel paraîtra aussi pour les trimestres réels déjà clos de Grégoire. Rien ne s'y fait sans son geste ;
  l'essai sur une copie de son codex (lot 4 du cadrage) reste à faire avant qu'il s'en serve sur ses vraies données.

## Mots d'écran à valider (F1 à F28)

Ils s'adressent à l'enseignant·e. Le texte actuel de F1 était « 2. Effacer les services adaptés et la mesure d'aide »,
suivi d'une case « Effacer ces deux renseignements des fiches des élèves de ce trimestre » (validés le 23 déc., D-T).

Révisés le 24 déc. vers 9 h 30, après la question de Grégoire (9 h 16 : « ce qui est détruit et ce qui est conservé ») : F7 et F8
disent maintenant ce que le fichier garde, F17 est neuf (refuser le fichier, c'est ne rien garder).

| N° | Où | Texte |
|---|---|---|
| F1 | « Clore », titre de l’étape 2 | 2. Les services adaptés et la mesure d'aide sont effacés |
| F2 | « Clore », étape 2 | Clore efface ces deux renseignements des fiches des élèves de ce trimestre. Ils servent pendant le trimestre ; une fois le trimestre clos, Luciole ne les garde pas. |
| F3 | « Clore », étape 2, si le fichier est refusé | Tu ne gardes pas de fichier anonymisé : ces deux renseignements ne seront gardés nulle part. |
| F4 | Menu ⋮ d’un trimestre clos | Clore définitivement… |
| F5 | Infobulle du menu | Détruire ce trimestre dans Luciole, une fois le délai de révision de notes passé |
| F6 | Titre de la fenêtre | Clore définitivement le trimestre « Automne 2031 » |
| F7 | Première phrase | Clore définitivement détruit ce trimestre dans Luciole : ses élèves, leurs évaluations, leurs présences, leurs productions et leurs copies. Il ne pourra plus être rouvert ni consulté. Ce geste ne se défait pas. Après lui, les résultats du trimestre ne vivent plus que dans le fichier anonymisé de l'étape 1. |
| F8 | Étape 1, ce que le fichier garde | Ce fichier garde les résultats du trimestre, sans nom ni DA : les évaluations avec les niveaux par critère et les notes, les rétroactions, les cibles, les présences, les interventions et les indices de suivi, avec tes grilles, tes échelles et ta pratique de notation. Il ne garde pas les copies des élèves. Chaque élève y porte un identifiant tiré au hasard, que rien ne relie à sa fiche. |
| F9 | Étape 1, si un fichier se prépare maintenant | Les services adaptés et la mesure d'aide ont été effacés quand ce trimestre a été clos : un fichier préparé maintenant ne les porte pas. |
| F10 | Étape 1, fichier déjà fait à « Clore » | Fichier anonymisé enregistré à la clôture, le 20 décembre 2031 : codex-data-anonyme-a2031-2031-12-20.json |
| F11 | Étape 1, sous ce rappel | Vérifie que tu as encore ce fichier. Un nouveau fichier donnerait d'autres identifiants aux mêmes élèves : n'en garde qu'un des deux. |
| F12 | Étape 1, bouton | Préparer un nouveau fichier |
| F13 | Titre de l’étape 2 | 2. Ce qui est détruit, et ce qui ne l'est pas |
| F14 | Étape 2 | Détruit dans Luciole : les fiches des élèves, les évaluations, les rétroactions, les présences, les interventions, les productions et leurs copies, la corbeille et les copies de sécurité de ce trimestre. |
| F15 | Étape 2 | Luciole ne peut pas détruire tes fichiers : les codex déjà enregistrés, les archives et les fichiers exportés de ce trimestre portent encore les noms. Après ce geste, mets ton codex à jour, puis supprime toi-même les anciens fichiers. |
| F16 | Étape 2 | Ne sont pas touchés : les élèves inscrits au suivi d'un trimestre à l'autre et les dossiers des services d'aide. |
| F17 | Étape 2, si le fichier est refusé | Tu ne gardes pas de fichier : après ce geste, il ne restera rien de ce trimestre, ni résultats, ni notes, ni rétroactions. |
| F18 | Étape 2, au-dessus du champ | Pour clore définitivement, retape le nom du trimestre (« Automne 2031 ») : |
| F19 | Bouton | Clore définitivement |
| F20 | Bouton, pendant la destruction | Destruction en cours… |
| F21 | Notification, après | Trimestre « Automne 2031 » clos définitivement. Il ne reste aucun nom de ce trimestre dans Luciole. |
| F22 | Notification, deuxième ligne | Mets ton codex à jour, puis supprime les anciens fichiers de ce trimestre. |
| F23 | Notification, si des fichiers résistent | Des fichiers de ses productions sont restés dans ce navigateur. Réglages › Données › Maintenance les retrouve. |
| F24 | Refus, trimestre non clos | Ce trimestre n'est pas clos. Clos-le d'abord. |
| F25 | Refus, trimestre consulté | Ce trimestre est ouvert à l'écran. Active un autre trimestre d'abord. |
| F26 | Bibliothèque des trimestres, sous le titre | Trimestre clos définitivement : Automne 2031. |
| F27 | Accueil, rappel | Le trimestre « Automne 2031 » est clos depuis le 20 décembre 2031. Il contient encore les noms des élèves. Une fois le délai de révision de notes passé, clos-le définitivement. |
| F28 | Accueil, bouton du rappel | Clore définitivement… |

## Ce qui reste à faire dans ce lot, après validation

- **L'Aide.** « Qu'est-ce que clore un trimestre ? » décrit encore la case à cocher, et « Avant une suppression »
  parle de supprimer un trimestre sans distinguer le trimestre clos. Les deux se réécrivent avec le texte
  `plans de travail/TEXTE-2026-12-24-ce-que-luciole-fait-des-noms.md`, une fois celui-ci validé.
- La ligne des Nouvelles.

## Vérifié

- Vitest, suite complète : 15 467 verts, 1 rouge connu (`sentinelle-anticache-fichiers-modifies`, rouge aussi sur la
  branche de base : les jetons se posent à l'assemblage).
- Bancs neufs : `tests/unit/clore-definitivement-2026-12-24.test.js` (16 essais, dont 5 témoins par mutation) ;
  `tests/integration/clore-definitivement-2026-12-24.spec.js` (3 essais, vraie page, vraie base, vrai
  `supprimerTrimestre` : après le geste, plus un nom du trimestre dans IndexedDB, localStorage ni le cache).
- Bancs existants révisés : `cloture-trimestre.test.js` (19), `cloture-trimestre-1293.spec.js` (4, la case retirée),
  `clore-et-alleger-un-trimestre.spec.js`, `bibliotheque-liste-1159.spec.js`, `sentinelle-1037` (double complété).
- Chromium seulement : 14 essais des specs de la clôture, de la bibliothèque (trimestres) et de #1018, verts ;
  `1007-codex-a-part-avant-suppression.spec.js` vert.
- **Non vu** : Safari, WebKit, iPad ; le reste des bancs Playwright ; le geste sur un vrai trimestre.

## Trouvailles

- **Inscrire et continuer** : un ancien codex (ou un codex d'un autre appareil) rouvert ou fusionné après une clôture
  définitive ramène le trimestre et ses noms. La trace `trimestresClosDefinitivement` permettrait à l'ouverture
  d'un codex de le dire ou de l'écarter. Hors de ce lot ; à décider avec Grégoire (cela touche l'import).
- **Inscrire et continuer** : le registre longitudinal garde les élèves inscrits sous leur nom, sans borne. Décidé
  le 24 déc. (8 h 32 et 8 h 34) : suivi borné par les cours visés, puis anonymisé. Lot à part.
- **À dire à Grégoire** : l'article 73 de la loi s'applique « sous réserve de la Loi sur les archives » ; le
  calendrier de conservation d'un cégep peut exiger de garder certains documents. Et le Règlement sur
  l'anonymisation (A-2.1, r. 0.1) exige une démarche (personne compétente, analyse du risque, registre) que
  l'application ne peut pas faire : le fichier est une technique, pas une anonymisation au sens de la loi.

## Ajout du 24 déc., 10 h 30 : la liste des notes d'un trimestre déjà clos

Feu vert de Grégoire (10 h 22, « Oui »). Un trimestre clos AVANT que « Clore » inscrive les notes livrées n'a pas de `<trimestre>_notesLivrees` : « Clore définitivement » commence alors par la même liste. Un trimestre clos par la fenêtre d'aujourd'hui ne la revoit pas.

- La liste confirmée est rangée tout de suite dans `<trimestre>_notesLivrees` (le portrait de fin de trimestre la lit avant la destruction) et le fichier sans nom la porte.
- Le trimestre est clos : la note retenue n'est PAS écrite. C'est la seule écriture faite dans un trimestre clos, et elle n'a lieu que sur « Confirmer les notes ».
- Une fois confirmée, la liste ne se rouvre plus à une prochaine ouverture de la fenêtre (elle se revoit par « Revoir les notes » tant que la fenêtre est ouverte).

Mots à valider :
- F29. « Ce trimestre a été clos avant que Luciole inscrive les notes finales. Inscris pour chaque élève la note que tu as livrée dans Léa. Chaque champ part de la note que tu avais fixée ou, sinon, de la dernière note que Luciole a calculée. Laisse le champ vide si aucune note n'a été livrée. Le trimestre est clos : cette liste est gardée telle quelle, sans toucher aux notes retenues. »
- F30. Les étapes se décalent quand la liste paraît : « 2. Garder un codex data anonymisé », « 3. Ce qui est détruit, et ce qui ne l'est pas ».

Suppositions à confirmer :
- S8. La liste écrit dans un trimestre clos (la clé `notesLivrees` seulement).
- S9. Une liste confirmée puis une fenêtre annulée : la liste reste inscrite et ne se représente pas.

Vérifié : Vitest complet 15 506 verts plus le rouge connu ; Chromium 7 essais verts (clôture et clôture définitive). Non vu : Safari, iPad, un vrai trimestre.

## Correction du 25 déc., 11 h 06 : une liste confirmée se revoit (S9 remplacée)

Grégoire (11 h 06) : « En S9, en effet, c'est discutable. Peut-on faire autrement ? » S9 est REMPLACÉE :

- S9 (nouvelle). À « Clore définitivement », la liste des notes paraît toujours. Déjà inscrite, elle s'affiche confirmée avec le bouton « Revoir les notes » : elle se corrige tant que le trimestre n'est pas détruit.
- S10. Une liste revue SANS changement laisse valable le fichier sans nom fait à « Clore ». Une liste corrigée le rend périmé : la fenêtre demande d'en refaire un (ou de le refuser).
- F29 (nouvelle). « Inscris pour chaque élève la note que tu as livrée dans Léa, ou corrige celle qui est déjà inscrite. Laisse le champ vide si aucune note n'a été livrée. Le trimestre est clos : cette liste est gardée telle quelle, sans toucher aux notes retenues. Tu peux la revoir tant que le trimestre n'est pas détruit. »
- F30 (nouvelle). À « Clore définitivement », les étapes sont toujours : « 1. Les notes finales », « 2. Garder un codex data anonymisé », « 3. Ce qui est détruit, et ce qui ne l'est pas ».

Vérifié : Vitest complet 15 506 verts plus le rouge connu ; Chromium, clôture et clôture définitive verts. Non vu : Safari, iPad. La demande n° 274 (portrait), empilée sur cette fenêtre, n'a pas été relue ici.

## Validation

**VALIDÉ par Grégoire le 25 déc. 2026, 11 h 18 (« Oui ») : F1 à F30 et S1 à S10, avec S9, S10, F29 et F30 dans leur forme du 25 déc.** Reste à valider à part : le tableau « conservé / détruit » du texte de l'Aide.
