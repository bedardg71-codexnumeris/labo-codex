# Rapport – Retouches de la 1.262 (pour la mise à jour du jeudi 3 décembre) – 1er déc. 2026

**Branche** : `lot/retouches-1.262-2026-12-01`, partie de `claude/friendly-davinci-l7f3nn` (`c65e83044`, qui touchait déjà `js/pratiques-gestion.js`). Demande de fusion en brouillon : [bedardg71-codexnumeris/labo-codex#76](https://github.com/bedardg71-codexnumeris/labo-codex/pull/76), aperçu `https://deploy-preview-76--codexnumeris-051225.netlify.app`.
**Avant tout** : `620a8107d` (`claude/vigilant-wright-cjtgnz`) repris par cherry-pick, dans un commit à part (`d2c26aedf`) : les trois bancs des archives qui ne rougissent que le premier du mois. Le crochet de poussée n'a pas été contourné.
**Fait** : les trois retouches (§ 1 à 3), leurs bancs (§ 4), les textes proposés, non posés (`plans de travail/TEXTES-2026-12-01-retouches-1.262-proposes.md`), les trois chemins d'essai rejoués sous Chromium (§ 7).
**Pas fait** : le verdict WebKit (aucun WebKit ici) ; l'iPad ; l'aperçu lui-même (§ 8).
**Pas de fusion vers `main`, pas de bump, pas d'entrée aux Nouvelles** (mandat). Fichiers protégés (`js/config.js`, `js/navigation.js`, `noms_stables.json`) : non touchés, aucune retouche ne les demandait. Fichiers des deux autres sessions (démo, exports) : non touchés.
**Reste à Grégoire** : les textes proposés à corriger ; les trois chemins sur l'iPad (§ 7).
**Portes terrain** : aucune. Règle 2 du skill `portes-terrain` : aucun raté n'est irréversible ici (rien n'est écrit dans les données de personne ; les gestes de la démo restent dans la démo).

## 1. Retouche 1 : « Hybride (démo) » s'ouvre avec son type

**La cause, mesurée.** Les deux pratiques de départ du pack (`demo-std-litt`, « Hybride (démo) », et `demo-spe-litt`, « PAN – Spécifications (démo) ») ne rangent leur type que sous `configuration.type`. La troisième (`demo-cib-litt`, « Par standards (démo) ») le porte aussi au premier niveau. `remplirFormulairePratique` (`js/pratiques-gestion.js`) ne lisait que `pratique.type`. Rejoué sous Chromium sur le commit de départ : menu « — Choisir un type — », aucune section de configuration, les deux blocs vides ; la copie pareil.

**Où la forme correcte se décide, et pourquoi là : à la lecture de la fiche.** Deux formes vivent chez les gens et y resteront : celle du pack (le type sous `configuration` seulement), dans toute démo déjà entrée et dans toute copie qui en a été faite, puisqu'une démo installée n'est jamais réécrite ; et celle de tout le reste (le type au premier niveau : l'assistant, la fiche, les modèles fournis). Le moteur les lit déjà toutes deux, dans un ordre unique (`PratiqueConfigurable._typeFamille` : `type`, puis `configuration.type`). La fiche était le lecteur qui n'en lisait qu'une. Corriger le pack seul aurait laissé fausses toutes les démos déjà entrées ; c'est la lecture qui ne laisse plus deux formes donner deux écrans. D'où deux gestes :

- **Lecture** (`js/pratiques-gestion.js`, `typeEnregistreDeLaPratique`) : la fiche lit le type dans l'ordre du moteur. Elle sert le menu, la description, les sections de configuration et le verrou « Par standards » (`estParStandardsMat`).
- **Écriture, au geste** (`appliquerFormulaireDansCollection`) : quand on change le type dans la fiche d'une pratique qui porte `configuration.type`, celui-ci suit. Avant, la copie d'une démo passée à « PAN-Spécifications » gardait `configuration.type: 'standards'`, que la désignation de la pratique active lit en premier (`designerPratiqueActive`, `js/pratiques/pratique-registre.js:669`, lu dans le code) : deux familles pour une pratique. L'essai de la spec vérifie que `configuration.type` suit maintenant le menu.

**Le pack n'est pas touché, et c'est voulu.** Un premier essai lui donnait `type` au premier niveau : la sentinelle #825 l'a refusé (`js/pack-demo-10.js` est servi sous le jeton du build, il ne change pas sans release), et le mandat exclut le bump. Ce changement n'apporterait d'ailleurs rien à l'écran : la lecture couvre les deux formes. S'il se fait un jour, ce sera à une release ; l'essai « démo déjà entrée » de la spec garde alors l'ancienne forme à l'épreuve.

**Les deux autres pratiques de la démo, vérifiées** : « PAN – Spécifications (démo) » s'ouvre maintenant sur « PAN-Spécifications » (même défaut, même correctif) ; « Par standards (démo) » s'ouvrait déjà juste. Ce qui reste faux dans la fiche de la première est hors de cette retouche (trouvailles 1 et 2, § 6).

**Source ou stock : les deux, par la lecture, sans rien écrire.**

- *Une démo déjà entrée chez quelqu'un* : rien n'y est réécrit. Ses deux pratiques s'ouvrent justes par la lecture neuve : essai « une démo déjà entrée » de la spec, qui vérifie aussi que l'ouverture n'écrit rien.
- *Une copie déjà faite* (dans la démo, ou gardée dans la bibliothèque) : même forme, même lecture, ouverte juste. Elle prend `type` au premier geste de son auteur·e dans la fiche (c'est déjà ainsi que la fiche écrit), et `configuration.type` suit dès lors.
- Rien à proposer pour ce stock : la lecture le couvre, et l'écriture au geste le range.

**Ce que j'ai supposé.** Que « Hybride (démo) » doive montrer « Sélection » coché, « Les meilleures », 6, et « Obligatoires » non coché : c'est ce que sa configuration dit (`portfolio`, aucun bloc `categories`), lu par `FicheDeuxBlocs.etatDepuisConfiguration`. Que la version du pack reste 21.3 (décision du 22 nov., que je n'ai pas rouverte).

## 2. Retouche 2 : après « Dupliquer pour créer ma pratique », la copie est dans le menu

**La cause, mesurée.** `dupliquerEtEditerPratique` rafraîchissait l'ancienne barre latérale (`afficherListePratiquesSidebar`, `js/pratiques.js`), dont le conteneur `#listePratiquesSidebar` n'est plus dans la page depuis #1147. Le menu « Pratique ouverte » ne recevait donc pas la copie ; `MenuSelection.marquer` ne trouvait pas d'option et le menu tombait sur « Aucune pratique ouverte ».

**Le correctif** (`js/pratiques-gestion.js`, `dupliquerEtEditerPratique`) : le rafraîchissement redessine le menu (`afficherListePratiquesMateriel`), puis la copie s'ouvre et le menu la marque.

**Source ou stock** : source seulement, aucune donnée en jeu.

**Ce que j'ai supposé** : que les autres familles (grilles, échelles, productions, cartouches) n'aient pas le même défaut. Non mesuré : hors de la retouche.

## 3. Retouche 3 : « Notes finalisées » devient « Notes finales »

Le mot affiché seulement. **Inchangés** : la clé de stockage `configuration.notesFinales`, l'id du champ `mat-notes-finales`, la clé du glossaire `notes-finalisees`, la clé de ligne du Comparateur `notesFinalisees`, la fonction `notesFinaliseesDe` de l'export.

**Source ou stock** : source seulement. Le réglage enregistré chez les gens ne change ni de nom ni de valeur.

**Endroits changés**, à l'écran :

| # | Où | Fichier |
|---|---|---|
| 1 | La case de la fiche de la pratique, sous « Affichage de la note dans la rétroaction » | `index.html:5752` |
| 2 | La fiche d'une pratique « Par standards », bloc « La note du cours » : « Quand « Notes finales » est cochée… » | `index.html:6017` |
| 3 | L'Aide, « Comment ta pratique construit la note », paragraphe « Hybride » : « … puis vaut 0 une fois « Notes finales » cochée. » | `index.html:10371` |
| 4 | Le glossaire : le terme | `js/accompagnement-contenu-terme.js:615` |
| 5 | Le Comparateur, ligne « Par standards » | `js/pratiques/construction-attributs.js:590` |
| 6 | La légende du tableau des cibles | `js/tableau-cibles.js:63` |
| 7 | La vue simple, la note des cibles | `js/vue-simple.js:205` |
| 8 | Le profil « Par standards » : l'aide des cibles en attente, et « 0 % (sans donnée, notes finales) » | `js/profil-cibles.js:31` et `:40` |

Dans le code, les commentaires qui nomment la case (`js/pratiques-gestion.js`, `js/export-resultats-finaux.js` ×3, `js/pratiques/note-cibles.js`, `js/vue-simple.js` ×2). Dans les bancs, les titres et les attendus qui la nomment (18 fichiers, dont deux attendus de navigateur : la ligne du Comparateur et la légende du tableau des cibles) ; le banc des textes de l'Aide (#1152 lot 4) applique la retouche datée à son texte validé, sans toucher le fichier TEXTES d'origine.

**Aucune bulle de parcours ni aucun guide ne nommait la case** (cherché dans `js/parcours-*.js`, `js/guides-pedagogiques.js`, `js/accompagnement-contenu-popup.js`, `js/accompagnement-contenu-hover.js`, `docs/guide`, `docs/utilisateur`).

**Où « finalisé » reste**, et pourquoi :

| Où | Pourquoi |
|---|---|
| `js/changelog-data.js:603` (« tant que « Notes finalisées » n'est pas cochée ») | Les Nouvelles d'une version passée : la case s'appelait ainsi. Mandat : ni Nouvelles ni bump. **C'est le seul texte affiché qui nomme encore la case** ; le banc neuf le garde nommément. |
| `js/changelog-data.js:503` (« avant que tes notes soient finalisées ») | Les mêmes Nouvelles ; un état, pas la case. |
| `js/pack-demo-10.js:10149`, un commentaire (« ni « Notes finalisées », ni cible terminale ») | Nomme la case, mais le pack ne change pas sans release (sentinelle #825) ; rien d'affiché. Le banc neuf le garde nommément. |
| `js/accompagnement-contenu-popup.js:145` (« verrouiller les productions une fois finalisées ») | Des productions, pas la case (et le fichier de la session de la démo). |
| `js/travaux-visionneuse.js:199`, `js/reserve.js:1155`, `js/codex.js:696` et `:1116`, `js/export-pdf.js` (`finaliserDocument`), `js/wizard-pratique-v2.js` (`finaliserCreationPratique`), `js/travaux-annotation.js` | Un verbe ou un identifiant : finir une mise en page, un document, une création. |
| `notes-finalisees`, `notesFinalisees`, `notesFinaliseesDe` | Des identifiants (mandat : aucun identifiant renommé). |
| Les titres de bancs en minuscules (« notes non finalisées », « sommative finalisée »…) et le banc « verrouillées une fois finalisées » (`sentinelle-aide-2026-10-28-lot-5`) | Un état décrit, ou une autre phrase ; rien n'est affiché. |
| `plans de travail/`, `OU-EN-EST-ON.md`, `Plan Accompagnement/` (« Spec finalisée ») | Des documents datés, ou une autre chose. |

**Ce que j'ai supposé.** Que « notes finalisées » en minuscules au profil (`profil-cibles.js:40`) nomme l'état de la case et suive le nom : « 0 % (sans donnée, notes finales) ». Une conséquence mesurée du glossaire : le terme « Notes finales » est souligné là où l'Aide contextuelle le rencontre (`enrichirTermesGlossaire`, au pluriel exact). Aucune fenêtre d'aide ne contient aujourd'hui « notes finales » au pluriel ; « note finale » au singulier n'est pas touché.

## 4. Les bancs, les break-tests et les suites

- `tests/unit/retouches-1262-2026-12-01.test.js` (10 essais). Break-tests faits, un correctif défait à la fois : R1 (la lecture réduite à `pratique.type`) → 2 rouges ; R2 (le rafraîchissement rendu à la barre latérale) → 1 rouge ; R3 (la case remise à « Notes finalisées ») → 2 rouges. Remis : verts.
- `tests/integration/retouches-1262-2026-12-01.spec.js` (6 essais, Chromium). Sur le commit de départ (`c65e83044` + le cherry-pick) : 6 rouges sur 6. L'écriture au geste seule défaite : l'essai qui la juge rougit.
- **Vitest complet** : vert sur `d769611bb` (1 001 fichiers, 13 414 essais). Trois bancs anciens ont demandé leur mise à jour : le cliquet de complexité (`remplirFormulairePratique` 45 → 44, une baisse), la sentinelle de canonisation (la nouvelle ligne de lecture), le banc des textes de l'Aide (la retouche datée). Deux sentinelles ont refusé mon premier état, à juste titre, et je l'ai refait avant de pousser : #825 (le pack ne change pas sans release : je l'ai rendu intact) et l'anti-cache (un jeton doit porter le jour du build, le 29 nov. : `20261129…`, pas `20261201…`).
- **Playwright, Chromium** : la spec neuve et les spécs voisines (duplication #476, Comparateur « Par standards », lots 3-4, niveau retenu, correctifs du 28 oct., bibliothèques en deux colonnes) : 74 passés. WebKit : non jugé ici. La baseline (`scripts/playwright-baseline.json`) ne se réécrit que depuis une passe WebKit du Mac.

## 5. Textes proposés

`plans de travail/TEXTES-2026-12-01-retouches-1.262-proposes.md` : quatre cas, chacun avec le texte actuel, l'endroit, ce qui le rend faux et une proposition numérotée. Rien n'est posé. Pour le cas 2, la cause est vérifiée (la liste de l'annonce couvre tous les cours du trimestre) et la proposition est un changement de code, pas de texte. Les phrases du PDF, lues par les étudiant·es, sont marquées 📄 (3.1, 3.2, 3.7).

## 6. Trouvailles hors lot et leur issue

| # | Trouvaille | Issue |
|---|---|---|
| 1 | « Hybride (démo) » montre « Échelle à choisir » et un menu d'échelle vide. Elle porte son échelle embarquée (`echelle`, I/D/M/E à 50, 65, 80 et 95), sans `configuration.echelleId` ; la fiche ne lit que l'identifiant. Le calcul, lui, lit l'échelle embarquée. Le symptôme est celui que décrit le mandat (« l'échelle est vide ») ; il survit à la retouche. Ses copies aussi. | **Inscrite** (ici). Le geste demande une décision : donner à la démo une échelle de la collection (laquelle ? les valeurs diffèrent de l'échelle de départ du pack) ou apprendre à la fiche une échelle embarquée. |
| 2 | « PAN – Spécifications (démo) » s'ouvre maintenant sur son type, mais ses forfaits ne paraissent pas (« Aucun forfait défini » : la démo les range sous `tableBundles`, la fiche ne lit que `forfaits`), et son seuil montre 100 (la démo le range par type de travail, à 70). Le moteur, lui, lit les deux formes (#708). | **Inscrite**. |
| 3 | Le geste « Utiliser ce bloc » (activer le second bloc) écrit dans le rangement de la pratique les productions des AUTRES cours du trimestre (`planActiverSecondBloc` reçoit `_productionsDuTrimestreMat`). Dans la démo : les deux productions du groupe « Par standards ». C'est aussi la cause du cas 2 des textes. | **Inscrite**. Non mesuré : l'effet de ce rangement sur la note quand la même pratique sert aussi l'autre cours. |
| 4 | `afficherListePratiquesSidebar` (`js/pratiques.js`) ne dessine plus rien (son conteneur n'est plus dans la page) ; deux appels y restent (`js/pratiques.js:149` et `:490`). | **Inscrite** : code mort d'un autre module, sans conséquence observable depuis la retouche 2. |
| 5 | L'assistant en modification (« Méthode » de la chaîne, « Modifier ») lit le seul `type` : déjà inscrit au rapport du 21 nov. (commentaire de `syntheseConfigurationDePratique`, `js/wizard-pratique-v2.js`). Les copies d'une démo neuve portent maintenant `type` ; reste le stock. | Déjà inscrite (21 nov.), non remesurée. |

Aucune n'entre au BACKLOG depuis cette session : le fichier est partagé par trois sessions ce soir, et la règle du 24 août (symptôme vécu) demande que Cowork tranche pour 2, 3 et 4. La 1 a un symptôme vécu (le 29 nov.).

## 7. Gestes pour Grégoire

Rejoués par moi de bout en bout, dans l'ordre, sous Chromium (1180 × 820, tactile), dans un espace vide comme l'est l'aperçu sur l'iPad, sans le drapeau d'automatisation (l'application s'ouvre alors en vue simple, comme chez toi). Rien de tes vraies données : tout se passe dans la démo. Les trois chemins se suivent ; le deuxième part de la fin du premier.

**Chemin 1 (retouche 1) : « Hybride (démo) » s'ouvre avec son type**

1. Ouvre l'aperçu. Il s'ouvre en vue simple, sur « La notation alternative, simplifiée ».
2. Touche ☰ (en haut à droite), puis « Vue étendue ».
3. Sur l'accueil, dans la carte de la démo, touche « Explorer ». La fenêtre « Données démo » s'ouvre : ferme-la par ×.
4. En haut, touche « Conception », puis « Pratiques ». Le menu dit « Aucune pratique ouverte ».
5. Dans ce menu, choisis « Hybride (démo) (active) ». Attendu : « Type de pratique » dit « Hybride ».
6. Descends jusqu'à « Construction de la note ». Attendu : carte « Sélection », « Utiliser ce bloc » coché, « Les meilleures » choisi, « Nombre à retenir » à 6, et la ligne « 9 productions dans ce bloc. Chaque production retenue vaut 16,67 % de la note, sans compter l'évaluation terminale. » ; carte « Obligatoires », « Utiliser ce bloc » non coché. Tout est grisé : c'est la lecture seule de la démo.
7. Remonte ; dans le menu, choisis « PAN – Spécifications (démo) ». Attendu : « Type de pratique » dit « PAN-Spécifications ».
8. Choisis « Par standards (démo) ». Attendu : « Par standards ».

**Chemin 2 (retouche 2) : la copie dans le menu, sans recharger**

1. Dans le menu, choisis de nouveau « Hybride (démo) (active) ».
2. Dans le bandeau « Exemple fourni par Labo Codex (lecture seule) », touche « Dupliquer pour créer ma pratique ».
3. Attendu, sans recharger : le menu du haut dit « Hybride (démo) (copie) », et le titre de la fiche aussi.
4. Attendu : « Type de pratique » dit « Hybride » ; à « Construction de la note », la carte « Sélection » coché, « Les meilleures », 6 ; la carte « Obligatoires » non cochée, mais cochable cette fois (la copie est à toi).

**Chemin 3 (retouche 3) : « Notes finales »**

1. Dans la fiche de la copie, descends jusqu'à « Affichage de la note dans la rétroaction ».
2. Attendu : la case dessous s'appelle « Notes finales », et elle est cochée (comme dans « Hybride (démo) »).

Ce que l'iPad seul peut dire : le menu natif de Safari pour « Pratique ouverte », la taille des cases au doigt, et le défilement jusqu'à « Construction de la note ». Le cas d'une démo déjà entrée sur ton iPad ne se joue pas sur l'aperçu (il part d'un espace vide) : il est jugé par la spec, et tu le verras en ligne après la mise à jour.

## 8. Ce qui n'a pas été joué

WebKit et Safari (aucun WebKit ici) ; l'iPad ; l'URL de l'aperçu elle-même (les chemins ont été rejoués sur le même commit, en local). Les autres familles de « Dupliquer pour créer ma… » (hors retouche 2). L'assistant en modification sur une copie d'une démo déjà entrée (trouvaille 5).

## 9. Commits du lot

| Commit | Objet |
|---|---|
| `d2c26aedf` | cherry-pick de `620a8107d` : les trois bancs du premier du mois |
| `56b1a8aec` | retouche 1 : le type de « Hybride (démo) » (lecture, écriture au geste) |
| `3e8947d8e` | retouche 2 : le menu après « Dupliquer pour créer ma pratique » |
| `4e3a4d3aa` | retouche 3 : « Notes finales » |
| `d769611bb` | les bancs du lot (unitaire et navigateur) |
| (ce commit) | le rapport et les textes proposés |

Jetons anti-cache neufs, au jour du build courant (`1129-2050`) comme l'exige la sentinelle anti-cache : `js/pratiques-gestion.js` (`20261129r`, `s`, puis `t`, un par commit qui le touche) ; `20261129r` pour `note-cibles.js`, `construction-attributs.js`, `tableau-cibles.js`, `profil-cibles.js`, `accompagnement-contenu-terme.js`, `export-resultats-finaux.js` et `vue-simple.js`. Aucun de ces jetons n'avait servi, sur aucune branche (vérifié dans tout l'historique d'`index.html`). La release les rebumpera. Le pack (`js/pack-demo-10.js`) n'est pas touché.
