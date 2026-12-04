# Rapport : lot « points i », réunion avec la 1.265.0 (4 décembre 2026)

**Branche** `lot/points-i-2026-12-02` (demande n° 83). **Sommet poussé** : `bae62bb93` pour le code ; le commit qui
dépose ce rapport le suit et ne change que ce fichier. **Rien dans `main`** : ni bump, ni changelog, ni push.

**Build de l'aperçu** : `1204-0448`, version 1.265.0. C'est celui de `main`, que la fusion apporte : je n'ai pas refait de
build (supposé : un lot ne touche ni à la version ni au build). Conséquence : le bas de page de l'aperçu affiche la même
chose que la version en ligne. Seule l'adresse de l'aperçu les distingue.

**Une note peut-elle changer ? Non.** Trois mesures :

1. Tout ce qui calcule est octet pour octet celui de `main` : `git diff origin/main` rend zéro fichier pour `js/pratiques/`,
   `js/profil-etudiant-actions.js`, `js/portfolio.js`, `js/db.js`, `js/import-export.js`.
2. Les 24 fichiers d'application qui diffèrent de `main` ont été relus ligne par ligne : icônes « i » retirées, attributs
   d'infobulle ajoutés, textes d'aide, la flèche retirée. Aucune écriture en base, aucune lecture de note.
   `js/etudiants.js` perd deux fonctions : elles dessinaient l'icône et la fenêtre d'explication des indices, rien d'autre.
3. Vitest entier, qui porte les bancs du calcul : 13 606 essais verts.

Limite : c'est une mesure du code et des bancs, pas un recalcul sur des données réelles.

**Fait** : `main` réunie par fusion ; la flèche « première pratique de notation » retirée ; les six autres recensées ;
le vocabulaire mesuré. **Reste** : rien de ce relais. Trois textes affichés portent encore « PAN » (section
« Vocabulaire laissé »), ils attendent Grégoire.

---

## Les conflits et leur résolution

Fusion sans rebase (`2237a47ca`). Dix-sept fichiers en conflit. Règle appliquée : la version de `main`, sauf là où le lot
retire une fiche ou une icône.

| Fichier | Blocs | Résolution |
|---|---|---|
| `index.html` | 11 | Trois textes : `main` (« l'ensemble de travaux complétés » sans guillemets, « Ensembles de productions » en titre et dans l'Aide). Huit blocs de jetons `?v=` : voir « Jetons » plus bas. |
| `js/accompagnement-contenu-popup.js` | 1 | **Le lot** : les fiches restent retirées (il en reste une au catalogue, « Données démo »). Les corrections que `main` avait faites à l'intérieur de ces fiches partent avec elles, dont les deux lignes 244 et 245 signalées. |
| `js/wizard-pratique-v2.js` | 7 | `main` partout : les noms de familles lus au registre (`_nomFamille`), « Ensembles de productions », « Configuration – Par spécifications ». |
| `js/pratiques/construction-attributs.js` | 1 | `main` : « Crée tes propres ensembles de productions. » |
| 13 fichiers d'essais (`tests/unit` et `tests/integration`) | 16 | `main` partout. Dans presque tous, les deux côtés attendaient le même texte et ne différaient que par un commentaire. |

Fusionnés sans conflit, puis vérifiés : `js/accompagnement-contenu-hover.js` (les lignes 316 et 489 de `main` s'y lisent
mot pour mot), et neuf fichiers qui sortent identiques à `main` : `accompagnement-contenu-terme.js`, `codex.js`,
`donnees-v2.js`, `guides-pedagogiques.js`, `wizard-pratique-v2.js`, `construction-attributs.js`,
`pratique-pan-specifications.js`, `pratique-registre.js`, `pratiques-exploration.js`. Le cadrage du 11 sept. est absent.
Aucune icône « i » n'est revenue : `main` n'en ajoutait aucune depuis la base (mesuré).

**Un rouge né de la fusion, corrigé.** `tests/unit/sentinelle-comparateur-synthese-recap.test.js` s'est fusionné sans
conflit, mais les deux jeux de retouches du 3 déc. s'y additionnaient : celui du lot transformait le texte avant celui de
`main`, et quatre essais rougissaient. Le fichier reprend la version de `main`.

**Jetons `?v=`.** Contenu identique à `main` : le jeton de `main`. Pour les 23 fichiers que le lot change, leurs jetons du
2 déc. ne passent plus la garde, qui exige le jour du build depuis que `version.json` est celui de `main` : ils reçoivent
un jeton neuf, `20261204pi`, jamais servi. `js/accompagnement.js` passe à `20261204pj` avec le retrait de la flèche.

**Cliquet de complexité.** Refait par sa sentinelle sur l'arbre fusionné : vert. Aucun plafond monté. La liste garde le
retrait apporté par `main` (`remplirFormulairePratique`), le compte au-dessus de 15 reste à 431.

## Ce que j'ai tranché seul

- **La branche poussée.** La session a été ouverte sur une branche `claude/…` ; la demande n° 83 suit
  `lot/points-i-2026-12-02`. J'ai poussé sur celle du lot, comme le relais le demande, et rien sur l'autre.
- **Le build n'est pas refait** (voir l'en-tête).
- **Une sentinelle neuve** pour le retrait de la flèche : aucun essai ne la visait. Elle rougit si la flèche revient ou si
  l'une des six autres part. Break-test fait dans les deux sens.
- **Le guide n'est pas retouché**, bien qu'un de ses intertitres porte « PAN-Standards » : son texte est celui de `main`,
  et le bon mot touche au fond (voir « Vocabulaire laissé »).
- **Source et stock, pour la flèche.** La source est tarie. Le stock : un navigateur qui avait fermé cette flèche garde
  une marque « vue » dans son stockage local. Elle ne sert plus à rien et ne gêne rien ; je ne la retire pas.
- **Effet de bord assumé.** Chaque flèche prête aussi son texte comme infobulle de sa cible. « + Nouvelle pratique » perd
  donc cette infobulle avec la flèche.

## Les six flèches qui restent

Toutes partagent trois conditions : l'aide dans les pages est allumée, la flèche n'a jamais été fermée ni sa cible
cliquée, aucun parcours n'est en cours. La colonne « Condition » dit ce qui s'y ajoute. Les états vides sont lus dans le
code, pas vus à l'écran.

| Écran | Condition propre | Texte | Ce qui couvre déjà le geste |
|---|---|---|---|
| Conception › Grilles de critères, sous « + Nouvelle grille » | Aucune grille dans le trimestre | « Clique ici pour créer ta première grille de critères. » | L'état vide de la liste (« Aucune grille dans ce trimestre. Prends-en une dans ta bibliothèque, ou crée-la avec "+ Nouvelle grille". ») et le parcours « Évaluer une première production », étape « Ta grille » |
| Conception › Échelles de performance, sous « + Nouvelle échelle » | Aucune échelle dans le trimestre. Inféré : rare, l'application installe une échelle de départ | « Clique ici pour créer ta première échelle de performance. » | L'état vide de la liste, même phrase pour les échelles, et le même parcours, étape « Ton échelle de performance » |
| Conception › Rétroactions, sous « + Nouvelle cartouche » | Aucune cartouche, pour aucune grille du trimestre | « Clique ici pour créer ta première cartouche de rétroaction. » | L'état vide de la liste et le même parcours, étape « Ta cartouche » |
| Conception › Productions, sous « + Nouvelle production » | Aucune production dans le trimestre | « Clique ici pour créer ta première production étudiante. » | L'état vide de la liste et le même parcours, étape « Ta production » |
| Suivi › saisie des présences, première cellule du tableau | Aucune | « Clique dans une cellule pour saisir des périodes de présence. » | Le parcours « Mettre ta classe en place », qui mène à cet écran. Rien d'autre trouvé |
| Évaluations › Annoter, bouton de la palette Tampons | Aucune | « Tu peux apposer des tampons pour commenter rapidement un travail. » | Le parcours « Recevoir les productions, rendre tes rétroactions », étape « Tes tampons », et le titre du bouton (« Afficher ou masquer la palette Tampons ») |

La flèche retirée avait les mêmes doublures : l'état vide (« Aucune pratique dans ce trimestre… ») et l'étape « Ta pratique
de notation » du parcours « Évaluer une première production ».

## Vocabulaire laissé

Mesure : « forfait », « bundle », « PAN-… » et « PAN – … » cherchés hors commentaires dans les 33 fichiers d'application que
le lot touche. 105 occurrences, toutes relues. 102 sont des identifiants que personne ne lit (clés, noms de fonctions,
identifiants d'éléments). Aucun « forfait » ni « bundle » ne reste dans un texte affiché.

Trois textes affichés portent encore « PAN ». Aucun n'est un nom de famille accolé comme « PAN – Spécifications », sauf le
premier. Laissés, à ta décision :

- `js/guides-pedagogiques.js`, intertitre « PAN-Standards (code STD, aussi appelée Maîtrise) ». Le passage décrit
  l'ancienne famille ; le remplacer par un seul mot ne suffirait pas.
- `js/guides-pedagogiques.js`, intertitre « Les PAN – renouveler la note » : le sigle expliqué, pas une famille.
- `js/accompagnement-contenu-terme.js`, entrée de glossaire « PAN — Pratique Alternative de Notation ».

Laissés comme le relais le demande, listés seulement :

- Pratiques offertes (`js/pratiques/pratiques-predefines.js`) : « PAN-Standards (5 niveaux) », « PAN-Spécifications (notes
  fixes) », « PAN-Standards (IDME + SRPNF) », « PAN-Jugement global ».
- Pratique de la démo (`js/pack-demo-10.js`) : « PAN – Spécifications (démo) ».
- Titre du guide : « Modalités d'évaluation (PAN et sommative) ».
- Le gabarit : aucun nom en « PAN » trouvé dans `js/pratiques-bibliotheque.js` hors commentaires. Sa description dit
  maintenant « Pour débuter avec la pratique Par spécifications ». Si tu pensais à un autre gabarit, dis-le.

## Essais

**Vitest entier** : 1 014 fichiers, 13 606 essais, tous verts (rejoué par le crochet au moment de pousser).

**Chromium**, 38 fichiers (aide, bulles, infobulles, parcours, plus les trois bancs nommés) : 149 verts, 14 passés par
construction, 14 rouges. WebKit n'est pas passé : le conteneur ne l'a pas.

- `fiche-composee-2026-12-02` : vert. `ortho-parcours-ouvrir-ton-service` : vert.
- **Treize rouges aussi rouges sur `main`**, rejoués sur `main` (`d6bdb485d`) dans les mêmes conditions :
  `pratique-restee-en-denotation-2026-12-04` ligne 57 (un élément attendu n'est pas visible) ;
  `bulle-et-bandeau-2026-11-23` ligne 193, quatre fois ; `bulles-au-doigt-540` lignes 107, 118 et 136 ;
  `carte-aide-materiel-2026-11-13` ligne 218 ; `aide-lot-2c-bis-1152` ligne 38 ; `bulle-sur-telephone-2026-11-09`
  ligne 129 ; `parcours-1-et-2-2026-11-08` ligne 135 ; `parcours-2-ma-classe-2026-11-09` ligne 563.
- **Un rouge instable, pas neuf** : `parcours-8-commentaires-2026-11-09` ligne 623, rouge une fois dans le passage à
  trois navigateurs de front, vert deux fois de suite lancé seul. Je l'attribue à la charge ; c'est une inférence.

Le crochet de poussée n'a rien refusé : Vitest vert, aucun verdict WebKit local, poussée laissée passer. Rien contourné.
Zones protégées : non touchées.

## Gestes pour Grégoire

Sur l'aperçu n° 83, dans Chrome sur l'iPad. Les gestes 1 et 2 se font avant d'ouvrir la démo.

1. **Conception › Pratiques de notation, aperçu vide.** Tu dois voir la liste vide et « + Nouvelle pratique », sans
   aucune flèche ni phrase « Clique ici pour créer ta première pratique de notation. ».
2. **Conception › Grilles, « + Nouvelle grille » (ajoute un critère si l'étiquette n'y est pas encore), puis touche une
   fois l'étiquette « Complexité SOLO du critère ».** Tu dois voir la bulle s'ouvrir sans cadre bleu autour du mot. Regarde si le clavier monte et s'il referme la bulle, et si
   la page remonte. Touche ailleurs : la bulle se ferme.
3. **Ouvre la démo, puis Labo › Exploration, touche une fois « Source des données : ».** Tu dois voir la bulle, et le
   menu voisin rester fermé.
4. **Suivi › Étudiant·es, puis Suivi › Groupe.** Sur la liste des étudiant·es, aucune icône « i ». Sur le groupe, touche
   un « i » de note « Conseil », puis son X : la fenêtre tient dans l'écran et se ferme au premier toucher, iPad couché
   comme debout.
5. **Le panneau des parcours, « Lire ta classe et intervenir », « Je regarde », jusqu'à la bulle 7 sur 8, « Après
   l'intervention ».** Tu dois y lire la phrase sur le niveau 3 : les services adaptés, l'aide pédagogique individuelle
   et les centres d'aide.
6. **Conception › Pratiques de notation, ouvre une pratique par spécifications.** Tu dois lire « ensemble » partout où
   tu lisais « forfait », et le pointillé sous les mots qui portent une infobulle, jamais sous un bouton ni un menu.

Les trois paires de captures du pointillé (1180 px, clair et sombre) : `plans de travail/captures-2026-12-03-pointille/`,
fichiers `echelle-ouverte`, `production-ouverte` et `fiche-pratique`. Elles datent d'avant la fusion ; je ne les ai pas
refaites.
