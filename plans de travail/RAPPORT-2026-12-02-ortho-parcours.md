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

## 7. Retouches du 3 déc. (après l'essai de Grégoire sur l'iPad, aperçu n° 81)

Même branche. Rien dans `main`. Les textes changés sont dans `TEXTES-2026-12-02-ortho-parcours.md`, marqués « ↻ 3 déc. ».

### Point par point

| # | Demande | Fait |
|---|---|---|
| 1 | Bulle 1, la phrase du service | Posée mot pour mot. |
| 2 | Un exemple devant chaque champ libre | Les quatre exemples, mot pour mot, dans la forme « par exemple « … » ». Rien n'est prérempli, aucun texte grisé : l'essai le vérifie sur chaque champ. La remarque reste facultative : « Tu peux écrire une remarque, par exemple « … ». » **Non fait** : le nom du service et la liste d'élèves (bulle 2) n'ont pas d'exemple. Tu en as donné quatre, aucun pour ces deux-là ; je n'en ai pas inventé. |
| 3 | « Trois choses » | Le titre et la première ligne de la bulle 2. |
| 4 | Une bulle qui coupe ou estompe son texte | Plus aucune, aux quatre tailles (voir « Pourquoi l'essai ne l'a pas vu »). |
| 5 | Les flèches sur un libellé ou un texte | Plus aucune, aux quatre tailles. Une flèche qui ne trouve aucun tracé libre **n'est pas tracée** : le contrôle garde son contour orangé. |
| 6 | Le cadre du nom de section | De l'air autour du texte, et 18 px de marge au-dessus de lui quand la page défile. Dans la vue d'orthopédagogie seulement. |
| 7 | Le geste en gras | C'était le comportement voulu du moteur (voir plus bas). Dans ce parcours, le geste en gras est maintenant celui à faire. |
| 8 | Bulle 4 sur les onglets | La bulle évite les deux onglets. Sur un écran haut, où la page ne défile pas, elle se pose au-dessus de l'échelle, à gauche des onglets. |
| 9 | Les dates qui se touchent | Chaque champ de date a sa largeur et ne peut plus déborder de sa case. **Non vérifié** : voir plus bas. |

### Pourquoi l'essai n'avait pas vu la bulle coupée (point 4)

Il mesurait bien le texte qui défile, mais à 1180 × 820 et 1366 × 768 seulement. Le moteur, depuis le 23 nov., limite
une bulle à la plus haute bande où elle ne couvre rien de ce qu'elle évite, et estompe son bas. À 820 px de haut, la
bande suffisait. À 690, elle ne suffit plus : rejoué avant correction, l'essai rougit sur les bulles 6, 7 et 8 à
1180 × 690 et à 1093 × 614.

**Ce que je n'ai pas reproduit** : la coupe de la bulle 4 elle-même. Sous Chromium à 1180 × 690, elle tenait. Ta capture
vient de Chrome sur l'iPad, qui est WebKit : ses lignes sont sans doute plus hautes. Le mécanisme est le même, et il est
éteint pour ce parcours.

### Ce que j'ai touché au moteur (`js/parcours-moteur.js`)

Deux réglages facultatifs d'une étape, en plus des trois du 2 déc. Au total : 44 lignes ajoutées, 2 changées.

- `entiere` : la bulle ne se limite jamais à une bande libre. Faute de place, elle prend, entière, la place qui couvre
  le moins ; le contrôle à cliquer pèse le plus dans ce choix.
- `obstacles` : ce que les flèches de l'étape ne traversent pas. Le moteur essaie ses autres tracés ; si tous croisent,
  la flèche n'est pas tracée.

Aucun des neuf parcours ne les déclare. **Preuve** : Vitest entier, 1011 fichiers, 13 554 essais verts. Bancs de
navigateur des neuf parcours sous Chromium : 82 verts, 14 passés d'office, 9 rouges. Quatre sont ceux déjà rouges sur
`main` (§ 2). Les cinq autres (`parcours-4` ligne 345, `parcours-8` ligne 869, `parcours-fleches` lignes 315 et 425,
`parcours-je-regarde` ligne 297) repassent verts rejoués seuls ; `parcours-8`, le seul resté rouge une seconde fois,
passe trois fois sur trois, avant comme après les deux réglages. Je les tiens pour instables sous la charge du passage
complet, sans l'avoir prouvé autrement.

**Le point 7 n'a pas demandé de toucher au moteur** : le moteur met en gras la
« consigne » d'une étape, que les neuf parcours placent en dernier (règle du 19 nov., « Nous faisons » du parcours 2 :
les autres gestes portent la flèche, sans le gras). Ce parcours désigne lui-même, à chaque passage, le premier geste qui
reste à faire.

**Le cadre du nom de section est celui du moteur, pour tous les parcours** (`parcours-section-actuelle`). Je ne l'ai
changé que sous `#orthopedagogie-hote`. Ce que je vois ailleurs : les titres d'accordéon ont déjà leur marge
(`css/parcours.css`, ligne 101) ; un titre nu, lui, a le cadre collé au texte. Proposition, non faite : la même marge
pour tout titre nu des neuf parcours, après ta lecture d'une capture de chacun.

### Ce que cela coûte

- **Des flèches en moins.** Là où tout tracé croiserait un texte, il n'y a plus de flèche. Vu sur les captures : la
  bulle 3 avant le formulaire, à 1366 × 768, n'a que le contour orangé.
- **Une bulle entière peut couvrir un coin de champ.** À 1093 × 614, les bulles 6 et 8 couvrent le coin droit du champ
  « Besoin » et du champ « Remarque ». Jamais le bouton à cliquer. La poignée la déplace.
- La bulle 4 couvre le bout droit de l'échelle (les boutons « Retirer ») : l'échelle prend toute la largeur.

### Ce que les essais couvrent maintenant

`ortho-parcours-ouvrir-ton-service.spec.js`, Chromium : l'essai de bout en bout à **quatre tailles** (1180 × 820,
1366 × 768, **1180 × 690**, **1093 × 614**) et l'essai du service déjà créé. À chaque bulle et à chaque état d'un
formulaire : dans l'écran, texte ni défilant ni estompé, contrôle désigné libre, aucune flèche sur un texte de la vue,
un seul geste en gras. En plus : les mots neufs, les quatre exemples, les champs vides et sans texte grisé.

Break-test du 4 déc., chaque mutation posée puis retirée : `entiere` éteint (rouge : « estompé », « défile ») ;
flèches gardées malgré les obstacles (rouge : « traverse un texte », quatre bulles) ; le gras rendu au dernier geste
(rouge) ; un exemple retiré (rouge) ; un texte grisé posé dans un champ (rouge) ; « Trois questions » (rouge).

**Toujours hors de portée** : WebKit, donc Chrome et Safari sur l'iPad, et Edge sous Windows. Le point 9 en dépend
entièrement : sous Chromium, les deux dates avaient déjà leur espace (15 et 20 px), je n'ai donc pas vu le défaut. La
correction vise la cause la plus probable (un champ de date qui déborde de sa case sous WebKit). **À regarder sur
l'iPad : « Début » et « Fin », puis « Date de début » et « Date de fin (facultative) ».**

## 8. Retouches du 4 déc. (après le second essai de Grégoire, 3 déc., 23 h 08)

### 1. L'index ne permettait pas de revoir une étape

**Cause, vérifiée dans le code** : c'est bien celle que tu soupçonnais. L'enveloppe « ce qui existe fait l'étape » de
ce parcours sautait à la première étape qui reste, y compris quand l'étape venait d'être choisie dans la liste. Le
moteur ouvrait la bulle demandée, lui demandait si son état était atteint, et l'enveloppe répondait en repartant à
l'étape en cours. Le parcours 3, dont j'ai repris la règle, garde ce cas (`M().enVisite()`) ; je ne l'avais pas repris.

**Fait.** Une étape choisie dans la liste se relit : sa bulle entière, ses notes, chaque geste coché, rien de désigné,
rien d'exigé, rien d'écrit, aucun formulaire ouvert. Une bulle en deux temps montre ses deux temps à la suite. Sa
première phrase : « Tu relis cette étape : rien n'est à refaire. » Un seul bouton : **« Revenir à l'étape en cours »**
(proposé), au-dessus de « Plus tard ». Toucher l'étape en cours dans la liste y ramène aussi.

L'écran sous la bulle : la vue passe à l'autre onglet pour montrer la section d'une étape relue (de « Dossiers » à
« Processus et échelle », et retour). **Depuis un dossier ouvert, elle ne le quitte pas** : la bulle d'un autre onglet
se lit alors sans sa section et sans sa phrase du lieu.

L'avancée normale et le lancement avec un service déjà créé n'ont pas changé : l'essai du service déjà créé est vert
tel quel.

### 2. Deux boutons « Continuer » dans la bulle 4

**Cause** : en relecture, le moteur ajoute son bouton « Continuer » à ceux de l'étape. Les bulles 1 et 4 portent déjà
le leur. **Fait** : une bulle relue de ce parcours ne montre plus que le retour. L'essai vérifie maintenant, à chaque
bulle, qu'aucun bouton ne paraît deux fois.

### Ce que j'ai touché au moteur

Un réglage facultatif de la définition, `relecture: { retour }`, et un accès en lecture, `visiteDemandee()`. Avec
`relecture`, une étape revue n'offre que le bouton du retour, qui ramène d'un geste à l'étape la plus loin atteinte, et
le moteur ne pose pas sa phrase « Tu revois ce parcours… ». Sans `relecture`, rien ne change. Aucun des neuf parcours
ne le déclare.

### Les neuf autres parcours (lus, non modifiés)

- **Défaut 1 : propre à ce parcours**, d'après la lecture du code. Un seul des neuf saute à la première étape qui reste
  (le parcours 3, `js/parcours-evaluer.js`), et il s'en abstient en visite. Je ne l'ai pas rejoué au navigateur.
- **Défaut 2 : possible ailleurs, non vérifié.** Le moteur ajoute son « Continuer » à toute étape revue dont l'état est
  atteint. Une lecture grossière trouve quatre étapes qui semblent porter à la fois leur « Continuer » et un état
  atteint : trois dans le parcours 8 (`js/parcours-commentaires.js`), une dans le parcours 7
  (`js/parcours-lire-ta-classe.js`). Le découpage que j'ai employé peut se tromper d'étape. *Inscrire et continuer* :
  à rejouer au navigateur avant d'en faire un item ; aucun symptôme vécu là.

### Les essais

L'essai de bout en bout relit maintenant, aux quatre tailles : depuis la bulle 5, la 1, la 3 et la 4, puis revient à
la 5 ; depuis la 10, la 6 (ses deux temps) et la 3 (sans quitter le dossier), puis revient à la 10. À chaque bulle
relue : la phrase de relecture, le nombre de gestes cochés, aucun geste à faire, aucun contrôle désigné, aucun
formulaire ouvert, les boutons « Revenir à l'étape en cours » et « Plus tard » seuls, et le service inchangé octet pour
octet après la relecture.

Break-test du 4 déc. : le saut rétabli en relecture (rouge) ; les boutons du moteur gardés (rouge : « montre un bouton
en double ») ; les gestes non cochés (rouge) ; la relecture qui referme le dossier (rouge) ; un seul temps relu (rouge).

Vitest entier : 1011 fichiers, 13 554 essais verts.
Bancs de navigateur des neuf parcours, sous Chromium : 86 verts, 14 passés d'office, 5 rouges. Quatre sont ceux déjà
rouges sur `main` (§ 2). Le cinquième, `parcours-fleches` ligne 425, est l'un des instables du § 7 : rejoué seul, il
passe trois fois sur trois.
