# Rapport — Clore un trimestre, lots C et D (1.293)

**Date** : 23 décembre 2026 · **Session** : Fable, dans le nuage, données fictives seulement
**Consigne** : `CONSIGNE-2026-12-23-clore-un-trimestre.md`
**Base** : `assemblage/1.287.0-2026-12-23` (31f59b7), sans rien y pousser

> **Validé par Grégoire le 23 déc. 2026, 18 h 06 (Toronto)** : tous les textes et toutes les
> suppositions des deux lots, tels que soumis (« Validés »).

---

## Lot C — le codex data anonymisé

Branche `lot/1.293-c-codex-data-anonymise-2026-12-23`.

### Ce qui est fait

- `js/codex-data-anonyme.js` (neuf) : un moteur pur, sans écran ni stockage.
  `construire(lectures, options)` rend une session ; `appliquerRelecture` y
  porte les choix sur les passages douteux ; `sceller` rend le fichier.
- Le fichier garde la forme d'un codex data (`format`, `version`, `groupes`,
  `bibliotheques`, `integrite`) : le Labo le charge sans rien changer.
- Aucun écran ne l'appelle encore. C'est le lot D qui le branche.
- `docs/architecture/ECOSYSTEME-DONNEES.md` §3 mis à jour.

### Les règles tenues

1. **Liste blanche.** Une clé part seulement si elle est nommée, un champ
   seulement s'il est nommé dans le schéma de sa clé. Le reste est écarté et
   compté dans le rapport de la session, avec son motif.
2. **Identifiant et surnom tirés au hasard** (`crypto.getRandomValues`) : `E-`
   suivi de huit lettres, et un surnom « Animal Qualité ». Ni hachage du DA
   (l'export recherche fait cela : non repris), ni rang dans la liste.
3. **Aucune table de correspondance.** Elle vit le temps de la session, dans
   une propriété non énumérable, et n'est écrite nulle part. Deux fichiers
   tirés du même trimestre ne se relient pas entre eux.
4. **Le DA est remplacé partout** : valeur, clé d'objet, identifiant composé,
   nombre, texte libre. L'ordre des élèves est mélangé.
5. **Textes libres** : noms d'élèves, de l'enseignant·e, des collègues et de
   l'établissement remplacés mot entier, sans égard aux accents ; courriels,
   liens et téléphones masqués. Un passage douteux va à la relecture.
6. **Garde finale** : `sceller` refuse le fichier s'il y reste un DA ou un nom
   que l'enseignant·e n'a pas laissé exprès.

### Ce qui est vérifié, et comment

| Quoi | Résultat |
|---|---|
| Banc unitaire neuf (`tests/unit/codex-data-anonyme.test.js`) | 32 essais verts |
| Suite Vitest complète, rejouée après les corrections | 15 429 verts, aucun rouge |
| Essai navigateur neuf, Chromium | vert |
| Essai navigateur neuf, WebKit Linux | vert |

Les témoins du banc unitaire mutent la source (une règle retirée fait rougir
l'essai qui la garde). Une première passe de la suite complète rendait cinq
rouges, décrits plus bas ; la passe finale est verte.

**Non vérifié** : Safari du Mac, iPad, bancs Playwright existants. Le lot C
n'ajoute qu'un script chargé et ne touche aucun écran : le risque est faible,
mais il n'est pas mesuré.

### Les cinq rouges de la suite complète, et leur sort

- `promesse-anonymisation-2026-11-30` : cette sentinelle interdisait les mots
  « codex data anonymisé » tant que rien ne l'était. **Révisée** : le fichier
  qui anonymise est nommé dans une liste d'exemption, et un essai neuf exige
  qu'il écrive `anonymise: true`, jamais `false`.
- `sentinelle-555-d-seuil-maitrise` : un emploi de `seuilMaitrise` de plus,
  inscrit à la liste des emplois connus (le champ est copié, pas interprété).
- Complexité : `_appliquer` à 35. Découpée, maximum 12 dans le fichier.
- Mot réservé « copie de secours » dans un commentaire : reformulé.

### Décisions prises seul

- Moteur de remplacement propre au module au lieu d'appeler celui du mode
  anonymisé (`modes.js`) : même frontière de mot, mais sans le mapping de
  l'écran, qui garde les initiales.
- `da` porte l'identifiant, `prenom` et `nom` portent le surnom : le Labo
  affiche le fichier sans retouche.
- Un sous-arbre de forme libre (réglages d'une pratique) est nettoyé chaîne
  par chaîne plutôt que champ par champ.
- La planification et les horaires ne partent pas dans cette version.
- Aucune fiche inscrite au BACKLOG : le numéro s'attribue à l'assemblage.
- Les jetons `?v=` ne sont pas refaits (`release.mjs` s'en charge).

### Trouvailles

Aucune hors du lot.

### Suppositions à confirmer

- **SC1** — aucun dossier des services d'aide ne part dans le codex data.
- **SC2** — le programme d'études d'un élève n'y part pas.
- **SC3** (neuve) — les informations confidentielles (`confidentielEtudiants`)
  et la date d'arrivée n'y partent pas non plus.
- **SC4** (neuve) — les dates et heures des évaluations restent celles
  d'origine. La limite est écrite dans le fichier.

### Textes à valider (lot C)

Lecteur : la personne qui ouvre le fichier (chercheur·e, collègue), sauf
mention contraire.

- **C-T1 — masques posés dans les textes** : « [élève] », « [collègue] »,
  « [établissement] », « [courriel retiré] », « [lien retiré] »,
  « [numéro retiré] », « [retiré] ».
- **C-T2 — méthode** (`metadata.anonymisation.methode`) : « Liste blanche de
  champs. Identifiant et surnom de chaque élève tirés au hasard, sans lien
  avec le DA ni le nom ; aucune table de correspondance. Noms connus
  remplacés dans les textes, puis relecture des passages douteux par
  l'enseignant·e avant de sceller. »
- **C-T3 — limites** (`metadata.anonymisation.limites`) :
  - « Les textes libres ont été relus par une personne : un nom que les
    listes ne connaissaient pas peut y rester. »
  - « Dans un petit groupe, une combinaison rare (services adaptés, mesure
    d'aide, absences, statut) peut désigner quelqu'un pour qui connaît le
    groupe. »
  - « Les dates et les heures des évaluations sont celles d'origine. »
- **C-T4 — ce qui ne part pas** (`ne_part_pas`) : « nom, prénom et DA des
  élèves », « programme d'études », « date d'arrivée », « informations
  confidentielles », « copies, fiches des copies et tracé à la main des
  annotations », « résultats ultérieurs », « dossiers des services d'aide »,
  « horaires et locaux », « planification des séances », « nom, courriel et
  établissement de l'enseignant·e ».
- **C-T5 — surnoms** : 70 animaux et 50 qualités épicènes, listés dans
  `js/codex-data-anonyme.js` sous « LES SURNOMS ». Exemples : « Loutre
  Tenace », « Harfang Lucide ». Aucun rapport avec le nom de l'élève, à la
  différence du nom scout de l'écran.

---

## Lot D — le geste de clôture

Branche `lot/1.293-d-geste-de-cloture-2026-12-23`, empilée sur le lot C.

### Ce qui est fait

- `js/cloture-trimestre.js` (neuf) : « Clore » ouvre une fenêtre en trois
  étapes au lieu d'une confirmation à une question. L'ancienne confirmation
  est retirée.
  1. **Garder un codex data anonymisé** : pseudonyme, « Préparer le
     fichier », relecture des passages douteux, « Enregistrer le fichier »,
     puis la question « Il y est / Il n'y est pas » déjà connue du codex. Ou
     « Ne pas garder de fichier », exprès.
  2. **Effacer les services adaptés et la mesure d'aide** (`sa`, `caf`),
     coché d'avance. La case et « Clore » restent éteints tant que l'étape 1
     n'est ni réussie ni refusée exprès.
  3. **Clore.**
- `js/reserve.js` : `Reserve.lireGroupeCoursEnBase(trimestre, groupeCoursId)`
  rend un groupe-cours d'un trimestre NOMMÉ dans la forme d'une archive lue.
  Elle réemploie la collecte des archives (même tri des clés par groupe).
- Carte d'Aide « Qu'est-ce que clore un trimestre ? » réécrite.
- Clé globale neuve `pseudonymeCodexData`, inscrite à `DATA-OWNERSHIP.md`.

### Le piège du trimestre actif, et les notes

On clôt toujours un trimestre qu'on a quitté. Le module ne lit rien par
`cle()` ni par un calcul : tout passe par `<id>_…`. Un essai le garde avec
deux trimestres aux élèves différents, et son témoin (la lecture remise sur le
trimestre actif) met bien les élèves de l'autre trimestre dans le fichier.

**`simulerIndices(da, pratiqueId, donnees)` ne suffit pas.** Mesuré dans le
code : le contexte de simulation n'injecte que `evaluationsSauvegardees` et
`productions` (`_CLES_SIMULABLES`, `js/modes.js`). La pratique
(`obtenirPratiqueParId`), les échelles, les grilles et le groupe se lisent
dans le trimestre ACTIF. Une note recalculée à la clôture mêlerait donc les
copies d'un trimestre aux règles d'un autre.

Comme le dit la consigne, je me suis arrêté là pour les notes : **aucune note
n'est recalculée**. Le fichier porte ce que le trimestre a enregistré quand il
était ouvert : `indicesCP` (C et P de chaque élève), `notesRetenues`, et la
note de chaque évaluation. Les calculs de notes ne sont pas touchés.

**Ce que je propose** (à trancher, voir SD2) : garder cela pour la 1.293.
L'autre voie, faire accepter un trimestre nommé au moteur de calcul, touche
les calculs de notes : elle appartient à un autre lot.

### Rien à moitié

- Rien n'est écrit dans le trimestre avant « Clore ». « Annuler » et Échap
  ferment sans trace. Un fichier déjà enregistré reste dans les
  Téléchargements : il est hors de Luciole.
- Le pseudonyme n'est gardé qu'après « Il y est ».
- « Clore » efface puis clôt. Si la clôture est refusée (cartouches non
  migrées), les fiches sont remises comme elles étaient.

### Source ou stock

L'effacement touche le **stock** d'un seul endroit : les fiches du trimestre
qu'on clôt. Il ne touche pas, et l'écran le dit : les codex et les archives
déjà enregistrés, les dossiers des services d'aide. Il ne touche pas non plus
les trimestres déjà clos avant cette version : rien n'y est effacé d'office.

### Ce qui est vérifié, et comment

| Quoi | Résultat |
|---|---|
| Banc unitaire neuf (`tests/unit/cloture-trimestre.test.js`) | 18 essais verts, dont 4 témoins par mutation |
| Suite Vitest complète | 15 451 verts, aucun rouge |
| Essai navigateur neuf (`cloture-trimestre-1293.spec.js`), Chromium | 5 verts |
| Le même, WebKit Linux | 5 verts |
| Bancs existants de la clôture, Chromium (`1018`, `1140`, `bibliotheque-liste-1159`, `clore-et-alleger-un-trimestre`) | verts |

L'essai navigateur relit le fichier téléchargé octet pour octet : trois élèves
du trimestre clos, aucun DA ni nom des deux trimestres, les services adaptés
gardés dans le fichier et effacés des fiches, l'actif intact, l'empreinte
reconnue par le lecteur des codex data.

**Trouvé par l'essai navigateur** : la fenêtre s'ouvrait SOUS la bibliothèque
des trimestres (ordre d'empilement). Corrigé avant le commit.

**Non vérifié** : Safari du Mac, iPad, le reste des bancs Playwright, les deux
thèmes à l'œil (une seule capture, thème clair, largeur iPad). À voir à la
main sur iPad : l'enregistrement du fichier (Safari y ouvre parfois un JSON
au lieu de l'enregistrer), et la liste des passages quand elle est longue.

### Bancs existants révisés

- `sentinelle-1037` : les quatre essais de l'ancienne confirmation de
  « Clore » remplacés par quatre essais du nouveau câblage.
- `sentinelle-1002-mots-clos` : la carte d'Aide peut nommer « les archives
  déjà enregistrées » ; le refus de clôture se lit dans la fenêtre.
- `promesse-anonymisation` : l'écran de clôture et sa carte d'Aide peuvent
  parler du codex data anonymisé, à condition de passer par le moteur.
- `clore-et-alleger-un-trimestre.spec.js` : réancré sur la nouvelle fenêtre.

### Décisions prises seul

- Une seule fenêtre à trois étapes, plutôt que trois fenêtres à la suite.
- L'effacement vide `sa` et `caf` (chaîne vide), il ne retire pas les champs.
- Un trimestre sans élève ne produit pas de fichier : l'écran le dit, et
  « Ne pas garder de fichier » permet de clore.
- La taille du fichier se dit par le formateur commun (`TailleFichier`).
- Les jetons `?v=` ne sont pas refaits (`release.mjs` s'en charge).

### Trouvailles

- **Inscrire et continuer** : les trimestres déjà clos gardent `sa` et `caf`.
  Les effacer demanderait un geste à part, sur des données réelles : à
  décider par Grégoire, pas dans ce lot.
- **Commenter et oublier** : aucune.

### Suppositions à confirmer

- **SD1** — l'effacement ne touche pas les dossiers des services d'aide.
- **SD2** (neuve) — le fichier fait à la clôture porte les indices et les
  notes ENREGISTRÉS, sans recalcul.
- **SD3** (neuve) — l'effacement ne vaut que pour le trimestre qu'on clôt ;
  les trimestres déjà clos ne sont pas touchés.
- **SD4** (neuve) — le pseudonyme est gardé dans Luciole (il voyage avec le
  codex) et repris au prochain fichier.
- **SD5** (neuve) — la notification de réussite passe de `Trimestre "X" clos.`
  aux guillemets français : « Trimestre « X » clos. »

### Textes à valider (lot D)

Lecteur : l'enseignant·e, dans la fenêtre de clôture, sauf mention contraire.
Tous vivent dans la table `MOTS` de `js/cloture-trimestre.js`.

- **D-T1 — titre** : « Clore le trimestre « Automne 2031 » »
- **D-T2 — sous le titre** : « Un trimestre clos passe en lecture seule. Tu
  peux le rouvrir par le bouton « Rouvrir ». »
- **D-T3 — titre de l'étape 1** : « 1. Garder un codex data anonymisé »
- **D-T4 — sous ce titre** : « Un fichier pour la recherche : les
  évaluations, les rétroactions et les indices du trimestre, sans nom ni DA.
  Chaque élève y porte un identifiant tiré au hasard, que rien ne relie à sa
  fiche. Le fichier garde les services adaptés et la mesure d'aide. »
- **D-T5 — champ** : « Ton pseudonyme dans le fichier » ; dessous : « Il
  remplace ton nom partout. Garde le même d'un trimestre à l'autre pour que
  tes fichiers se suivent. »
- **D-T6 — boutons de l'étape 1** : « Préparer le fichier » (pendant le
  travail : « Préparation du fichier… ») ; « Ne pas garder de fichier ».
- **D-T7 — bilan** : « Fichier prêt : 3 élèves, 2 groupes. »
- **D-T8 — relecture** : « 2 passages à relire » (ou « 1 passage à relire ») ;
  dessous : « Dans les textes, ces mots sont peut-être des noms. Pour chacun,
  dis ce qu'il devient dans le fichier. » Sans passage : « Aucun passage
  douteux dans les textes. »
- **D-T9 — pourquoi un mot est douteux** :
  - « Ce mot est aussi le nom de quelqu'un du groupe. Écrit sans majuscule,
    il est laissé. »
  - « Ce nom est remplacé, mais il s'écrit ailleurs comme un mot courant. »
  - « Ce mot suit une salutation : c'est peut-être le nom de quelqu'un. »
- **D-T10 — choix pour un mot** : « Laisser « rose » » ; « Remplacer par
  « Loutre Pragmatique » » ; « Retirer le mot ».
- **D-T11 — limite, avant d'enregistrer** : « Anonymisé ne veut pas dire sans
  risque : un texte peut désigner quelqu'un sans le nommer, et dans un petit
  groupe une combinaison rare peut suffire à le reconnaître. Relis le fichier
  avant de le partager. »
- **D-T12 — bouton** : « Enregistrer le fichier »
- **D-T13 — état de l'étape 1** : « Fichier enregistré :
  codex-data-anonyme-a2031-2026-12-23.json » ; ou « Aucun fichier gardé :
  c'est ton choix. » avec le bouton « Préparer un fichier quand même ».
- **D-T14 — titre de l'étape 2** : « 2. Effacer les services adaptés et la
  mesure d'aide »
- **D-T15 — case** : « Effacer ces deux renseignements des fiches des élèves
  de ce trimestre »
- **D-T16 — sous la case (les limites)** : « Les codex et les archives déjà
  enregistrés gardent ces renseignements. Les dossiers des services d'aide ne
  sont pas touchés. Rouvrir le trimestre ne ramène pas ce qui est effacé. »
- **D-T17 — tant que l'étape 1 n'est pas décidée** : « Décide d'abord du
  fichier : il garde ces renseignements, il doit donc être fait avant. »
- **D-T18 — boutons du bas** : « Annuler » ; « Clore ».
- **D-T19 — notifications de réussite** : « Trimestre « Automne 2031 »
  clos. » ; avec effacement : « Trimestre « Automne 2031 » clos. Services
  adaptés et mesure d'aide effacés de 2 fiches. »
- **D-T20 — refus du pseudonyme** : « Écris un pseudonyme d'au moins deux
  lettres. » ; « Ce pseudonyme porte un nom du trimestre (le tien, celui
  d'un·e collègue ou d'un·e élève). Choisis-en un autre. »
- **D-T21 — trimestre sans élève** : « Ce trimestre n'a aucun élève : il n'y a
  pas de fichier à préparer. »
- **D-T22 — fichier refusé par la garde finale** : « Le fichier n'est pas
  enregistré : il porte encore un nom ou un DA. Revois les passages laissés
  tels quels. »
- **D-T23 — panne** : « Le fichier n'a pas pu être préparé. Rien n'est changé
  dans le trimestre. »
- **D-T24 — après « Il n'y est pas »** : « Le fichier n'est pas compté comme
  enregistré. Tu peux l'enregistrer de nouveau. »
- **D-T25 — carte d'Aide « Qu'est-ce que clore un trimestre ? »** (lecteur :
  l'enseignant·e, dans l'Aide). Le premier paragraphe validé le 4 oct. reste
  mot pour mot. « Comment clore » perd « , puis confirme ». Ajouts :
  - « La fenêtre propose trois étapes, dans cet ordre : »
  - « Garder un codex data anonymisé. Un fichier pour la recherche : les
    évaluations, les rétroactions et les indices du trimestre, sans nom ni
    DA. Tu choisis un pseudonyme, tu relis les mots qui sont peut-être des
    noms, puis tu enregistres le fichier. Tu peux aussi ne pas en garder. »
  - « Effacer les services adaptés et la mesure d'aide des fiches des élèves
    de ce trimestre. La case est cochée d'avance ; tu peux la décocher. »
  - « Clore. Rien n'est changé dans le trimestre avant ce bouton :
    « Annuler » le laisse comme il était. »
  - « Ce que l'effacement ne touche pas : les codex et les archives déjà
    enregistrés gardent ces renseignements, et les dossiers des services
    d'aide restent tels quels. Rouvrir le trimestre ne ramène pas ce qui est
    effacé. »
  - « Anonymisé ne veut pas dire sans risque. Un texte peut désigner
    quelqu'un sans le nommer, et dans un petit groupe une combinaison rare
    peut suffire à le reconnaître. Relis le fichier avant de le partager. »
