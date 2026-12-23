# Rapport : relier un critère à un objectif, lot A de la 1.287 (#1259, étapes 1 et 2)

23 décembre 2026. Branche `lot/1259-lien-critere-objectif`, partie de `main` (1.286.0). PR en brouillon : ni fusion,
ni release, aucune ligne dans `js/changelog-data.js`, rien de coché au BACKLOG.
Consigne : `CONSIGNE-2026-12-22-reperer-et-accompagner.md`, lot A ; plan : `PLAN-1259-v2-2026-12-22.md`.

## Ce qui est fait

**La donnée.** Un critère de grille peut porter `objectifs`, une liste de liens :
`{ source: 'carte', carteId, noeudId, texte }` ou `{ source: 'devis', codeDevis, elementId, texte }`.
Aucun écran ne l'écrit encore (lot B) ; la démo en porte six (voir plus bas).

**La clé suivie.** `OBJ:carte:<carteId>:<noeudId>` ou `OBJ:devis:<CODE>:<elementId>`. Le préfixe en majuscules ne
peut pas sortir de `cleCritere`, donc aucune collision avec un nom de critère.

**Le module neuf**, `js/pratiques/objectifs-des-criteres.js` (`window.ObjectifsDesCriteres`) : il lit les liens,
vérifie qu'ils tiennent encore (carte et bloc présents, type de bloc admis ; devis et élément présents) et rend,
pour une évaluation et un critère, la ou les clés suivies.

**Les lecteurs passés sur la clé suivie** : forces et défis (objet suivi), moyennes du dépistage
(`lireMoyennesSuivies`), IPB et sa série, diagnostic, cible d'intervention, barres et directions du profil.
Les règles codées :

1. Sans lien valide, le critère est suivi par son nom, comme avant.
2. Le lien se lit dans la grille de la production évaluée (`evaluation.grilleId`, sinon la grille de la production),
   par l'identifiant du critère, puis par nom égal. Le rapprochement par début de nom (#1322) n'est pas touché.
3. Deux critères d'une même production reliés au même objectif : le niveau le plus bas (QE1). Entre productions :
   la plus récente.
4. Un critère relié à deux objectifs compte dans chacun.
5. Un objectif est « fondation » si un de ses critères l'est dans la grille de dépistage.
6. Le choix « Aucun » (#740) ne nourrit pas le dépistage, relié ou non.
7. Les observations restent sous la clé du critère.

**Le devis.** Chaque élément de compétence reçoit un identifiant stable, tiré de son texte (`EL_<empreinte>`),
posé à l'écriture seulement (`ranger`, `donnerLesIds`), jamais à la lecture. `memeContenu` l'ignore : deux devis
de même texte restent égaux.

**Le lien survit à une correction du devis (ajout du 23 déc. ; accord de Grégoire).** Voir la section
« Correction : le lien et le texte du devis », plus bas.

**Le partage.** Le schéma fermé de la grille déclare `objectifs` ; seuls les liens vers un devis voyagent. Un lien
vers une carte est retiré à la projection : la carte ne part pas avec la grille.

**La démo.** « Rigueur » et « Plausibilité » sont reliés, dans les trois grilles, à l'idée maîtresse « Mettre en
œuvre une posture analytique » de la carte de la démo.

## Ce qui a été mesuré

- **Vitest complet : 15 301 verts sur 15 301** (1 121 fichiers), démo modifiée comprise.
- **Banc neuf** `tests/unit/sentinelle-1259-objectifs-des-criteres.test.js` : 33 essais. Six break-tests joués,
  chacun rougit les essais prévus (journal dans l'en-tête du fichier).
- **Témoin de la démo, AVANT l'ajout des liens**, sous Chromium : 34 lectures par élève (forces et défis, IPB,
  suivi, moyennes, barres, directions, palier, cible, indices, note), 24 élèves, sur `main` puis sur la branche.
  Seul écart : le champ neuf `cleBloquee`. Aucune note, aucun indice, aucun palier ne bouge.
- **Après l'ajout des liens** : aucune note ni indice ne change ; aucun palier ni IPB ne change de valeur. Ce qui
  change à l'écran : la ligne de l'objectif remplace « Rigueur » et « Plausibilité » dans les forces et défis et
  les barres, et pour l'élève DEMO019 la cible nomme l'objectif au lieu de « Rigueur ».
- **Banc d'intégration neuf** `tests/integration/objectifs-des-criteres-1259.spec.js` (Chromium) : la démo, un
  espace sans aucun lien, la duplication d'une grille (#1298). 3 verts.
- **Bancs touchés sous Chromium** (dépistage, profil, suivi, parcours « Lire ta classe », registre, bilan) :
  75 verts sur 80, 3 sautés, 2 rouges. Les deux rouges (`profil-travaux-761`, `registre-longitudinal-915` R5)
  sont rouges aussi sur `main` sous Chromium : hérités, pas de ce lot.

## Suppositions (décidées seul, à corriger au besoin)

- **SA1.** La pondération d'un objectif est la plus haute de ses critères.
- **Lien à moitié rompu.** Un critère relié à deux objectifs dont un a disparu suit celui qui reste ; s'il n'en
  reste aucun, il revient à son nom.
- **IPB sans grille de dépistage.** Si des objectifs « fondation » existent, l'IPB se calcule sur eux.
- **Lecture partielle.** Quand un seul des critères d'un objectif est exclu du dépistage (« Aucun »), l'objectif
  garde sa lecture complète pour les forces et défis et une lecture réduite pour le dépistage.
- **Interventions.** L'instantané, le bilan et l'objectif suggéré d'une intervention lisent encore par nom
  (`{ parNom: true }`) : c'est le lot B qui les change. Le compte « en défi » suit déjà les objectifs.
- **Identifiants du devis.** Tirés du texte au premier rangement, puis fixes : deux éléments de même texte dans un
  devis reçoivent un suffixe. (Ce rapport disait ici qu'un texte corrigé rompt le lien : c'était inexact pour une
  correction sur la feuille, vrai pour un devis recollé ou reçu. Corrigé, voir plus bas.)
- **Choix de démo.** Rigueur et Plausibilité, dans les trois grilles et non une seule : relier une seule grille
  mêlait la lecture par nom et par objectif, et faisait apparaître un IPB à deux élèves qui n'en avaient pas.

## Correction : le lien et le texte du devis (23 déc. 2026, second commit)

**Reproduit d'abord**, sur le code du premier commit :

| Geste | Avant | Maintenant |
|---|---|---|
| Rouvrir le devis rangé et corriger un texte sur la feuille | le lien tenait déjà | tient |
| Recoller le devis corrigé et remplacer l'ancien | **rompu** | tient |
| Accepter le devis corrigé d'un·e collègue à la place du sien | **rompu** | tient |
| Feuille ouverte avant que le premier lien pose les identifiants, puis rangée | **rompu** si le texte avait changé | tient, à une coquille près |
| Grille reçue, quand le devis d'ici n'a pas les mêmes identifiants, ou n'en a pas | **rompu** | tient si le libellé du lien est celui de l'élément |

**Deux règles.**

1. `devis-lecture.js`, `reprendreLesIds`, appelée par `ranger` : un devis qui prend la place d'un autre reprend les
   identifiants de ses éléments. Un élément se reconnaît à son identifiant, sinon au même texte (accents, casse,
   ponctuation et marque du pluriel ignorés), sinon au même texte à une coquille près : mêmes mots, dont deux au plus
   diffèrent d'une seule lettre. Dans le doute, rien n'est repris : le lien est rompu et visible, plutôt que de suivre
   un autre objectif. Un identifiant laissé par un élément disparu n'est pas donné à un élément neuf dans ce rangement.
2. `objectifs-des-criteres.js` : un élément introuvable par son identifiant se cherche par le libellé gardé dans le
   lien, s'il n'en désigne qu'un. La clé suivie est celle de l'élément trouvé.

Rien n'est écrit à la lecture. Aucun écran, aucun mot neuf.

**Partage, fusion, comparaison.** `memeContenu` ignore toujours les identifiants. La fusion de deux codex compare les
devis champ par champ : un devis d'avant et le même devis avec identifiants s'y présentent comme un choix à faire, alors
que leurs textes sont égaux. Lu dans `codex.js`, non joué ; sans perte, car le libellé retrouve l'élément.

**Ce qui rompt encore le lien** : un devis recollé où l'élément a été reformulé (des mots ajoutés, retirés ou changés) ;
une grille partagée dont le lien a été posé sur un libellé fautif, corrigé ensuite, quand l'autre a le bon texte. Le
critère est alors suivi par son nom. À l'inverse, réécrire un élément sur la feuille pour en faire un tout autre objectif
garde le lien.

**Mesuré.** Banc Vitest du lot : 38 essais (5 neufs : R8, D6 à D9), sept mutations, chacune rougit l'essai prévu. Chromium :
19 verts sur 19 (`objectifs-des-criteres-1259`, avec un essai D neuf qui joue le recollage puis la correction sur la
feuille ; `materiel-devis` ; `cours-depuis-un-devis`). Vitest complet : 15 304 verts sur 15 306 ; les deux rouges
sont les garde-fous de publication décrits plus bas. WebKit et l'iPad : non joués.

**Un rouge d'intégration du premier commit, corrigé.** `materiel-devis.spec.js` comparait un élément rangé champ pour
champ, sans `id` ; ce banc n'était pas dans la liste jouée. L'attente porte maintenant l'identifiant.

**Les deux rouges Vitest du lot A** sont des garde-fous de publication, pas des défauts : `sentinelle-825` (le pack de
démo a changé sans release) et `sentinelle-anticache-fichiers-modifies` (les fichiers changés gardent leur `?v=`). Ils se
comparent au dernier commit de release : ils ne rougissent qu'une fois le lot commité, et `release.mjs` les règle à
l'assemblage. Rien à corriger ici ; les « 15 301 verts » ci-dessus sont d'avant le commit (inférence).

**Ce que le lot B doit reprendre.**

- Fusionner cette branche dans la sienne ; aucun changement de signature.
- Dans la grille, la case d'un élément est cochée si `objectifDuLien(lien).cle` est la clé de l'élément. Comparer
  `lien.elementId` ou `cleObjectif(lien)` laisserait décochée une case dont le lien est retrouvé par son libellé, et la
  recocher ajouterait un second lien. Décocher doit retirer tous les liens qui mènent à cet élément.
- Au geste de lien, ranger dans `texte` le libellé du jour : il sert maintenant à retrouver l'élément.
- Jouer `materiel-devis.spec.js` avec ses bancs.

## Textes à valider par Grégoire

Aucun mot d'écran neuf dans ce lot. Deux choses se lisent tout de même :

- Le libellé d'un objectif à l'écran est son titre dans la carte (ou le texte de l'élément du devis), tel quel.
- Dans la démo, le profil et la cible affichent maintenant « Mettre en œuvre une posture analytique » là où ils
  affichaient « Rigueur » et « Plausibilité ». Les parcours qui nomment ces critères décrivent la grille et
  l'évaluation, pas le profil : lus, aucun n'a été modifié. À vérifier à l'œil dans « Lire ta classe ».

## Non vérifié

- WebKit, Safari et l'iPad : rien n'y a été joué (indisponibles dans le conteneur).
- Les chemins bibliothèque, codex, fusion, archive et retour de trimestre : la grille y voyage entière et le lien
  est un champ ordinaire du critère, mais aucun essai ne le joue. Seuls la duplication et le partage sont éprouvés.
- Une grille reçue par partage avec un lien vers un devis absent chez le destinataire : couvert par la règle 1 en
  Vitest, pas dans l'application.
- La suite Playwright complète n'a pas été jouée, seulement les bancs listés.

## Trouvailles, et ce qu'elles deviennent

- Le sous-titre du tableau de bord (`tableau-bord-apercu.js`, « critères suivis ») nomme encore les critères de la
  grille de dépistage, pas les objectifs. **Inscrire et continuer** : écran, donc lot B.
- `identifierDefiSpecifique` n'a plus qu'un appelant, l'outil de mesure #1322. Non modifiée. **Commenter et
  oublier**, à revoir avec #1322.

## Repères pour le lot B

- `ObjectifsDesCriteres.creer({ grilles, productions, cartes, devis, cleDe })` rend `suivis(evaluation, entree)`,
  `suivisDuCritere`, `liensRompus`, `objectifDuLien` ; `listerSuivis` donne les lignes à afficher.
- `correspondanceObjectifsDesCriteres()` (cache par lot, `null` sans aucun lien) et `lireMoyennesSuivies(da,
  options)` rendent `{ moyennes, objectifs, remplaces }`.
- Au geste de lien vers un devis : appeler `devisLecture.donnerLesIds(reserve, code)` avant d'écrire le lien.
- Un objet suivi relié porte `objectif` et `criteres: [{ cle, nom, niveau, etat, retenu, horsDepistage }]` : de
  quoi montrer les critères sous l'objectif.
- `_resultatIPB` rend `cleBloquee` ; `determinerCibleIntervention` s'en sert.
- Retirer `MOYENNES_PAR_NOM` d'`interventions.js` quand l'instantané et le bilan passent à l'objectif.
- La planification exporte `lireCartes()`.
