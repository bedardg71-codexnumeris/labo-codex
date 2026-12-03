# Orthopédagogie, lot 3 : le parcours « Ouvrir ton service d’orthopédagogie » (2 déc. 2026)

**Branche** : `lot/ortho-3-parcours-2026-12-02`, partie de `main` à 1.264.0. **Rien dans `main`** : ni bump, ni
changelog. Demande de fusion en brouillon, pour l'aperçu.
**Fait** : le parcours, dix bulles, un seul temps « Nous faisons », ses deux entrées, ses deux essais de navigateur.
**Reste** : ta lecture des textes (`TEXTES-2026-12-02-ortho-parcours.md`) et l'essai sur l'iPad (§ 6). Edge sous Windows
n'a pas été essayé (§ 4).

**Changement au moteur des parcours : oui, trois réglages facultatifs, onze lignes** (§ 2). Aucun des neuf parcours ne
les emploie.

## 1. Les étapes et le geste de chacune

Le squelette suit les gestes des rapports du lot 1 (§ 9) et du lot 2 (§ 8), dans leur ordre.

| # | Bulle | Écran | Geste attendu | L'étape est faite quand… |
|---|---|---|---|---|
| 1 | Ton service | trois questions (ou la vue) | « Continuer », dans la bulle | la personne a continué |
| 2 | Trois questions | trois questions | dates, nom, élèves, « Créer mon service d’orthopédagogie » | un service est ouvert dans la vue |
| 3 | Un processus | « Processus et échelle » | « Ajouter un processus », son nom, « Enregistrer le processus » | le service a un processus |
| 4 | L'échelle | « Processus et échelle » | « Continuer », dans la bulle | la personne a continué |
| 5 | Un dossier | « Dossiers » | « Ouvrir le dossier », à la ligne d'un·e élève | un dossier est à l'écran |
| 6 | Une intervention | le dossier | « Ajouter une intervention », nom, besoin, « Ajouter l'intervention » | l'épisode en cours a une intervention |
| 7 | Une séance | le dossier | « Inscrire une séance », menu « Intervention », description, « Inscrire la séance » | l'épisode en cours a une séance |
| 8 | Une observation | le dossier | « Inscrire une observation dans cette séance », processus, niveau, « Inscrire l'observation » | un niveau est inscrit |
| 9 | Les traces | le dossier | « 1 trace », sous le processus | une trace est dépliée |
| 10 | Ton dossier, relu | le dossier | « Terminer » | (fin) |

**Ce qui existe fait l'étape** (la règle du parcours 3 depuis 1.260.0) : chaque condition se lit à l'écran ou dans le
service, jamais dans une mémoire du parcours. Avec un service déjà monté, la bulle 1 dit l'objectif, puis le parcours va
droit à la première étape qui reste. Le parcours n'écrit rien : « Plus tard » le ferme, le relancer reprend à ce qui reste.

Les gestes 10 à 14 du lot 2 (fermer, rouvrir un épisode, terminer une intervention) n'y sont pas : le mandat s'arrête à
relire un dossier.

## 2. Changements au moteur (`js/parcours-moteur.js`)

Trois réglages facultatifs de la définition d'un parcours. Absents, le moteur fait ce qu'il faisait.

- `entree` : la ligne de tête de la bulle dit le texte que donne le parcours (son nom et son temps), sans « Parcours N ».
- `verbe` : dans la phrase de fin « Pour revoir une étape, touche « … » », le mot « touche » est remplacé. La phrase
  d'origine reste écrite telle quelle dans le fichier (une sentinelle l'épingle).
- `sansSuite` : la dernière bulle n'offre aucun parcours suivant.

**Preuve que les neuf parcours n'ont pas bougé.** Vitest entier, depuis `tests/` : 1011 fichiers, 13 554 essais verts,
sentinelles des textes validés comprises. Sous Chromium, les quinze bancs de navigateur des parcours et du panneau, avec ceux des lots 1 et 2 de l'ortho et le neuf :
86 verts, 14 passés d'office, 4 rouges. **Ces quatre rouges existent sur `main` intact**, rejoués dans un arbre à part :
`parcours-1-et-2` (ligne 133), `parcours-2-ma-classe` (ligne 563), `pied-de-page-et-assistance` (820 px, clair et
sombre). Je ne sais pas s'ils sont rouges sous WebKit : ces bancs se jugent d'ordinaire là. *Inscrit plus bas.*

Hors du moteur : une ligne dans l'hôte de la vue (l'offre sur les trois questions), un bouton et un script dans
`index.html`, quelques règles dans `css/orthopedagogie.css`.

**Trois essais existants retouchés**, parce qu'ils épinglent la liste des lignes du menu ☰ et que le mandat en ajoute
une : `tests/unit/vue-simple.test.js`, `parcours-1-et-2-2026-11-08.spec.js`, `ortho-lot-1-dossier-seance-niveau.spec.js`.
Une ligne chacun, datée.

**Non touchés** (diff vide contre `main`) : `js/config.js`, `js/navigation.js`, `noms_stables.json`,
`js/accompagnement-contenu-popup.js`, `js/accompagnement-contenu-hover.js`, `js/pratiques-gestion.js`.

**La navigation de la vue, refaite la semaine prochaine.** Tous les repères du parcours tiennent dans un seul objet,
`REPERES`, en tête de `js/orthopedagogie/parcours-orthopedagogie.js` : ids, `data-action`, attributs de l'écran. Aucun
nom d'onglet n'est écrit dans une bulle : il est lu à l'écran, ou à défaut dans `VueOrthopedagogie.MOTS`.

## 3. Ce que j'ai supposé

1. **Hors du panneau « Assistance », sans numéro.** Le parcours n'est pas inscrit au registre des neuf.
2. **Rien n'est mémorisé.** Ni « fait », ni « en cours ». La ligne du menu reste offerte après « Terminer ».
3. **Dix bulles, pas sept.** Deux n'ont pas de geste dans l'application : la 1 (l'objectif, que les trois questions
   écrasaient à 1366 × 768) et la 4 (l'échelle, expliquée sans être modifiée). La 9 et la 10 séparent « ouvrir une
   trace » de « relire ».
4. **La bulle change d'onglet d'elle-même** aux étapes 3 et 5, comme le fait le parcours 2. La bulle dit ensuite où l'on
   est.
5. **La bulle 6 se lit en deux temps** : les notions, puis, le formulaire ouvert, les champs. D'un seul tenant, son texte
   défilait aux deux tailles.
6. **Les libellés des deux entrées** (« Parcours guidé », « Commencer le parcours », la phrase de l'offre) sont proposés.
7. **L'offre paraît à chaque passage sur les trois questions**, tant qu'aucun service n'existe.
8. **La ligne du menu est la dernière**, sous « Vue étendue ».
9. **Source ou stock** : rien n'est écrit chez la personne pour le parcours. Ce qu'elle inscrit en le suivant est un vrai
   service, un vrai dossier : le parcours ne joue pas dans un bac à sable.

## 4. Les essais

`tests/integration/ortho-parcours-ouvrir-ton-service.spec.js`, sous Chromium, drapeau des bancs éteint. 3 essais verts.

- **Essai 1, à 1180 × 820 et à 1366 × 768**, depuis un espace vide : les dix bulles. À chacune, et de nouveau quand un
  formulaire s'ouvre sous elle : elle tient dans l'écran, son texte ne défile pas, elle ne recouvre pas le contrôle
  qu'elle désigne. Aussi : « clique sur » et jamais « touche », aucun tiret cadratin, pas de « , et », la confirmation de
  chaque geste, l'objectif au début et à la fin, « Terminer » seul, aucune suite offerte, le parcours absent du panneau.
- **Essai 2, service déjà créé** (processus, dossier, intervention) : lancé du menu, 1 puis 5 puis 7, sans confirmation
  de ce qui n'a pas été fait dans ce passage ; « Plus tard » ; relance ; quitter la vue ferme le parcours.

**Break-test (2 déc.)**, chaque mutation posée dans le code puis retirée :

| Mutation | Résultat |
|---|---|
| `verbe` retiré | rouge (« touche ») |
| `sansSuite` retiré | rouge (une suite est offerte) |
| bulle forcée sur tout l'écran (CSS) | rouge (« recouvre le contrôle qu'elle désigne ») |
| bulle 6 d'un seul tenant | rouge (« le texte de la bulle défile », vu avant la correction) |
| confirmation de l'étape 6 retirée | rouge |
| étape 6 jamais « faite » | rouge (bloqué à « 6 sur 10 ») |
| saut des étapes faites éteint, seul | **vert** : le moteur avance aussi par les étapes déjà atteintes ; les deux mécanismes éteints ensemble, rouge |

**Ce que les essais ne couvrent pas.**
- **Edge sous Windows n'est pas essayable d'ici.** À la place : Chromium, le moteur d'Edge, sous Linux, à 1366 × 768.
  Restent hors de portée les polices de Windows, le zoom d'affichage (125 % est courant sur un portable : l'écran utile
  tombe alors vers 1093 × 614, non essayé) et les barres de défilement classiques.
- **WebKit et l'iPad** : non essayés ici. 1180 × 820 sous Chromium donne la taille, pas Safari.
- Les variantes « plusieurs services, aucun actif » et « dossier sans épisode en cours » sont écrites, pas jouées au
  navigateur.
- La bulle peut recouvrir un contrôle **qu'elle ne désigne pas** (vu : le bouton « Fermer l'épisode », à l'étape 6, à
  1366 × 768). La personne peut la déplacer par sa poignée.

## 5. Trouvailles

- **Inscrire et continuer** : quatre bancs de navigateur des parcours sont rouges sous Chromium sur `main` (§ 2). Non
  inscrit au BACKLOG : aucun symptôme vécu, et je ne sais pas s'ils le sont sous WebKit. À vérifier au prochain verdict
  du Mac.
- **Commenter et oublier** : `parcours-fleches` (ligne 315) a rougi une fois puis reverdi sans changement.

## 6. Gestes pour Grégoire

**Un chemin, sur l'iPad couché, depuis un espace vide.** Ferme tous les onglets privés de Safari, puis ouvre l'aperçu
dans un onglet privé neuf. Je l'ai rejoué de bout en bout sous Chromium à 1180 × 820 avant de l'écrire : c'est l'essai 1,
mêmes gestes, mêmes mots. Ce que seul l'iPad dira : Safari, le clavier qui monte sous la bulle, la poignée au doigt.

Élèves, besoin, intervention et processus fictifs.

| # | Geste | Ce que tu dois voir |
|---|---|---|
| 1 | Menu ☰ › « Vue d’orthopédagogie ». | Les trois questions, et au-dessus d'elles : « C'est ta première fois ? … » avec « Commencer le parcours ». Aucune bulle ne s'est ouverte seule. |
| 2 | « Commencer le parcours ». | Bulle « Ton service », 1 sur 10 : le nom du parcours, « Nous faisons », l'objectif. |
| 3 | « Continuer ». Dates : 24 août et 18 déc. 2026. Nom : « Aide en français (fictif) ». Élèves : « Zoé Tremblay-Fictif ». | Bulle « Trois questions ». Le bouton « Créer mon service d’orthopédagogie » n'est entouré qu'une fois les élèves écrits. |
| 4 | « Créer mon service d’orthopédagogie ». | La vue s'ouvre sur « Processus et échelle ». Bulle « Un processus », avec « C'est fait : ton service est créé. » en petit au-dessus. |
| 5 | « Ajouter un processus ». Nom : « Réviser son texte ». « Enregistrer le processus ». | Bulle « L'échelle ». |
| 6 | « Continuer ». | La vue revient à « Dossiers ». Bulle « Un dossier ». |
| 7 | « Ouvrir le dossier », à la ligne de Zoé. | Bulle « Une intervention » : deux explications, un geste. |
| 8 | « Ajouter une intervention ». | La bulle change : deux champs à remplir, puis le bouton. |
| 9 | Nom : « Atelier de relecture guidée (fictif) ». Besoin : « Relire son texte sans aide (besoin fictif). ». « Ajouter l'intervention ». | Bulle « Une séance ». |
| 10 | « Inscrire une séance ». Menu « Intervention » : choisis l'atelier. Écris : « Relecture d'un paragraphe écrit la semaine passée. ». « Inscrire la séance ». | Bulle « Une observation ». |
| 11 | « Inscrire une observation dans cette séance ». Processus : « Réviser son texte ». Niveau : « Acquis ». « Inscrire l'observation ». | Bulle « Les traces ». |
| 12 | « 1 trace », sous « Réviser son texte ». | Bulle « Ton dossier, relu » : « Objectif atteint : … », un seul bouton. |
| 13 | « Terminer ». | La bulle part. Le dossier reste tel que tu l'as rempli. |

À regarder en chemin : une bulle qui cache ce qu'elle te demande de cliquer, un texte coupé, une phrase qui nomme une
chose que tu n'as pas encore vue.
