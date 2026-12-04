# Rapport — La fiche d'une pratique se compose selon les choix qu'on y fait

**Lot** : `lot/fiche-composee-2026-12-02`, parti de `main` à la 1.264.0. Rien dans `main`, ni bump ni changelog.
**Inventaire (temps 1)** : `plans de travail/INVENTAIRE-2026-12-02-composition-de-la-fiche.md`, commité et poussé avant le code.
**L'arrêt n'a pas joué.** Réserve déjà écrite à l'inventaire (§ 4) : une lecture stricte du troisième cas (« un même réglage
enregistré à deux endroits que la fiche et le calcul ne lisent pas pareil ») se serait arrêtée. J'ai lu ce cas comme visant
les réglages que le lot déplace ou cache ; aucun de ceux-là n'est dans cette situation. Les doubles lectures trouvées
(l'échelle intégrée, l'affichage de la note) sont décrites plus bas et laissées telles quelles, sauf la pastille (point 5).

Fait, vérifié sous Chromium, à 1180 × 820 et à 820 × 1180, au toucher. **Pas vérifié sous Safari ni sur un iPad réel** :
la session n'en a pas. Voir « Gestes pour Grégoire ».

---

## 1. Ce qui a changé, et où

| # | Changement | Où |
|---|---|---|
| 1 | **L'échelle est cachée pour une cumulative**, en points ou avec une grille (sa méthode n'exige aucune échelle, sa note ne se situe dans aucune). Elle restait cachée pour « Par standards » | `compositionFicheMat`, `composerCartesFicheMat` (`js/pratiques-gestion.js`) |
| 2 | **« Structure des évaluations » est cachée pour une cumulative en points** : la carte n'y portait que le renvoi aux pondérations, aucun réglage | idem |
| 3 | **L'étape « Pondération » de la chaîne part pour une cumulative en points** | `etapesChainePratique` (contexte `enPoints`) |
| 4 | **La fiche se recompose au geste** : « En points », la case des jetons, le menu du type. Sans rechargement ; une description saisie et pas encore enregistrée reste dans son champ | `composerInscriptionMat` appelle `composerCartesFicheMat` |
| 5 | **La page ne saute plus** quand un bloc paraît ou part au-dessus de ce qu'on vient de toucher (trouvaille C) : l'écart de hauteur est rendu au défilement | `garderLaPlaceMat`, `noterChampToucheMat` |
| 6 | **Les réglages de toutes les familles sont posés à l'ouverture**, d'après ce que la pratique porte, que leur section paraisse ou non (trouvaille B). Avant, les champs cachés gardaient les restes de la fiche ouverte juste avant, et changer de type les enregistrait | `poserReglagesDesFamillesMat` et ses trois fonctions |
| 7 | **Après un passage à « Hybride », les deux blocs redisent ce que la pratique enregistrée fait**, avec leurs verrous. Avant, la section révélée montrait deux blocs décochés alors que la note comptait tout | `reposerApresChangementDeTypeMat` |
| 8 | **Point 5** : la pastille « Échelle » lit l'échelle comme le calcul (l'échelle intégrée d'abord, puis une référence). « Hybride (démo) » et ses copies ne disent plus « à choisir » | `echelleChoisieDeLaPratique` |
| 9 | **Point 2** : les deux questions de « L'inscription des résultats » prennent le style de la question par standards (graisse 600, sans capitales). Aucun mot changé, aucune classe neuve | `styles.css` (une règle) |

`index.html` : deux jetons anti-cache, rien d'autre. Aucun fichier d'une autre session touché ; aucune zone protégée touchée.

**Ce qui n'a pas changé, délibérément** : l'intérieur de « Construction de la note » reste grisé et non caché (maquette
acceptée le 28 nov.) ; l'affichage de la note et les jetons restent montrés à toutes les formes ; l'échelle reste montrée
pour les spécifications (aucun calcul ne la lit, mais l'Exploration l'affiche) ; la lecture seule de la démo.

### Ce que chaque forme montre (identique à 1180 et à 820 : seule la mise en page change, aucun débordement horizontal)

| Forme | Cartes | Réglages propres | Chaîne |
|---|---|---|---|
| Cumulative avec une grille | Informations, Structure, Inscription, Jetons | la case « En points » | Méthode · Pondération · Groupe-cours |
| Cumulative en points | Informations, Inscription, Jetons | la case « En points » | Méthode · Groupe-cours |
| … avec jetons de reprise | idem | + « Quel résultat compte après une reprise ? » ; « Évaluation originale » dans les jetons | idem |
| Hybride | Informations, Échelle, Structure, Inscription, Jetons | l'échelle, les deux blocs, le minimum, « En points / En niveaux » | Méthode · Échelle · Groupe-cours |
| Spécifications | Informations, Échelle, Structure, Jetons | l'échelle, le seuil, types et forfaits | Méthode · Groupe-cours |
| Dénotation | Informations, Échelle, Structure, Jetons | l'échelle, les cibles, la suggestion, la grille | Méthode · Groupe-cours |
| Par standards | Informations, Structure, Jetons | le niveau retenu, le double seuil (verrouillé sans cible terminale) ; type verrouillé | Méthode · Groupe-cours |

---

## 2. Source ou stock

| Changement | Source | Stock |
|---|---|---|
| 1 à 5, 8, 9 (ce que l'écran montre) | oui | **aucun effet** : rien n'est écrit, aucun champ ne change de nom, de place ni de valeur. Le champ caché reste dans la page avec sa valeur, et l'enregistrement d'un voisin la récrit telle quelle |
| 6 (les restes) | oui : un changement de type n'écrit plus les réglages d'une autre pratique | **le stock reste.** Une pratique qui a déjà reçu les restes d'une autre fiche (ou perdu sa sélection au retour vers « Hybride ») les garde. Je ne sais pas combien il y en a : la condition est d'avoir ouvert deux fiches de suite puis changé le type de la seconde. Aucune réparation d'office ; rien à proposer sans une mesure sur des données réelles |
| 7 (les deux blocs redits) | oui | aucun effet à l'ouverture. Au premier enregistrement qui suit, la fiche écrit ce qu'elle montre (« tout compte », non-remise ignorée), c'est-à-dire ce que le calcul lisait déjà |

**Aucune note ne bouge** : aucun calcul touché (`js/pratiques/` intact), le banc d'équivalence
(`banc-equivalence-calcul-hybride-2026-11-28`) est vert et non modifié.

**Une cumulative qui n'a jamais réglé de sélection et passe à « Hybride »** reçoit ce que ce geste écrivait depuis une page
fraîche : `methodeSelection: 'tous'`. Je n'ai pas changé ce défaut. Avant le lot, il dépendait de la fiche ouverte juste avant.

---

## 3. Tests

- **Vitest, suite complète, depuis `tests/`** : 1012 fichiers, 13 572 essais, tous verts.
- **Banc unitaire neuf** `tests/unit/fiche-composee-2026-12-02.test.js` (20 essais) : la composition par forme, la chaîne,
  l'échelle lue comme le calcul, l'état des deux blocs à poser.
- **Banc navigateur neuf** `tests/integration/fiche-composee-2026-12-02.spec.js` (6 essais, Chromium, toucher émulé) :
  A la liste exacte des réglages visibles des sept formes, à 1180 × 820 et à 820 × 1180 ; B le chemin vécu ; C les restes ;
  D le saut de page (l'ancrage du navigateur retiré, pour ne juger que le code) ; E la pastille et le style des questions.
- **Break-tests, neuf mutations du code, toutes rouges** : un sans-objet qui reparaît (échelle ; structure ; pondération),
  un utile qui disparaît (l'échelle des spécifications), les restes, le saut, la pastille, les blocs non redits, l'état vierge.
- **Bancs voisins sous Chromium** : 24 fichiers. Seize d'abord (la fiche du lot d'avant, les deux blocs, les
  chaînes, #762, le tableau de notation, la vue simple, la dénotation, les standards, la démo, la reprise) : 163 verts,
  13 sautés (des captures à la demande). Huit ensuite : 40 verts, 1 sauté, **3 rouges**, lus un par un :
  - `pratiques-898-echelle-a-l-adoption` : **rouge aussi sans mes changements** (rejoué sur l'arbre remisé). Trouvaille G.
  - `pratique-std-voyage`, deux essais : rouges dans la passe groupée, **verts rejoués seuls** (10 sur 10). Je ne sais pas
    pourquoi ils ont rougi la première fois ; je n'ai pas cherché plus loin qu'une reprise. À surveiller au verdict de GitHub.

**Deux fichiers de test existants modifiés, à relire** :
1. `sentinelle-phase-D-variante-calcul-434.test.js` : elle cherchait la pose des deux blocs dans `remplirFormulairePratique` ;
   la pose a déménagé dans `poserFamilleHybrideMat`. Même exigence (une hybride sans portfolio voit ses blocs posés), autre adresse.
2. `fixtures/cliquets/complexite-fonctions-30.json` : `remplirFormulairePratique` passe de 44 sous 31 ; le cliquet demande de le reporter.

Aucun autre : le banc du lot d'avant (`fiche-complete-2026-12-02`) est vert sans retouche.

---

## 4. Ce que j'ai supposé

1. L'échelle est sans objet pour une cumulative **avec une grille** aussi. Le mandat ne nommait que la pratique en points.
2. « Sans objet » se juge sur les **cartes**, pas à l'intérieur de « Construction de la note ».
3. Aucun des deux réglages de reprise n'est caché de plus (point 3) : chacun paraît déjà là où un lecteur existe.
4. Garder la place vaut pour tout ce qui bouge après un geste : la carte, l'en-tête (le sigle change de famille), la chaîne.
5. Poser à l'ouverture les cibles qu'une pratique porte encore sans être en dénotation est sûr : seule la dénotation écrit `configuration.objectifs` (mesuré par `grep`).
6. Le jeton anti-cache porte la date du build (`20261202fc1`), comme la sentinelle l'exige, et non la date du jour.

**Limite connue du garde-place** : tout en bas d'une page trop courte pour défiler de l'écart, la compensation est partielle.
Vu une fois, pendant que l'accordéon des jetons glissait encore.

---

## 5. Mots proposés (aucun n'est posé)

| N° | Où | Proposé | Ce qui est à sa place aujourd'hui |
|---|---|---|---|
| 1 | Jetons, sous « Évaluation originale : » (point 3) | « Ce réglage vaut pour les reprises accordées par un jeton, sur une évaluation avec une grille. » | rien ; le pendant existe déjà sous l'autre réglage : « Ce réglage vaut pour les reprises inscrites au tableau. » |
| 2 | Menu « Échelle à utiliser », pratique à échelle intégrée (trouvaille E) | une option « Échelle intégrée à la pratique » | « — Sélectionner une échelle — » |
| 3 | Les noms des familles, une seule liste (point 6) | Cumulative · Hybride · Par spécifications · Dénotation · Par standards | quatre listes : la fiche dit « PAN-Spécifications », « PAN-Dénotation » ; l'assistant « PAN – Spécifications » ; le registre « PAN par spécifications », « PAN par standards » ; la vue simple « Par spécifications » |
| 4 | Carte « Structure », cumulative avec une grille | « Cumulative » | « Évaluations habituelles » |

Sur le n° 3 : mon critère est la liste la plus courte déjà à l'écran (celle de la vue simple) et la cohérence avec ta décision
du 21 nov. de ne pas afficher « PAN » pour la sélection. C'est un biais vers le moins de mots ; la recherche, elle, classe
la dénotation hors des PAN, ce qui plaide dans le même sens pour ce nom-là seulement.

**Point 4, décrit sans rien renommer** : « Modèle cumulatif » avec des jetons de reprise porte le sigle HYB. Le sigle dit la
famille déduite des réglages (voulu depuis le 28 nov.), le nom est celui du modèle. Le désaccord est entre le nom et la
pratique, pas un défaut de lecture. La phrase « Avec des jetons de reprise, ta pratique est hybride… » le dit déjà sous la case.

---

## 6. Trouvailles, et leur issue

| Lettre | Trouvaille | Issue |
|---|---|---|
| A | « Affichage de la note » : la fiche écrit `pratique.affichageNote`, le PDF de rétroaction lit `configuration.affichageNote`. Lu, non joué | 2, inscrite ici |
| B | Les restes d'une autre fiche à un changement de type | 1, **corrigée** (source ; stock assumé, § 2) |
| C | La page saute sous le doigt | 1, **corrigée** |
| D | Passer à « PAN-Dénotation » sans cible n'enregistre rien : le menu dit Dénotation, la pratique garde l'ancien type | 2, inscrite ici |
| E | Échelle intégrée : le menu reste muet, et y choisir écrit un champ que le calcul ne lit pas | 2, inscrite ici ; mot n° 2 |
| **F** | **Une pratique passée par « PAN-Dénotation » garde `calcul_note: { methode: 'jugement_global' }` quand on lui rend un autre type.** Observé : revenue à « Cumulative », sa chaîne dit toujours « Méthode PAN-Dénotation ». La fonction qui le dit (`methodeDeCalculDeLaPratique`) annonce lire comme le calcul. **Je n'ai pas joué de note dessus** : que le calcul suive est une inférence, pas une mesure | 2, inscrite ici. **Elle remonte à toi** : elle touche ce qu'une note fait et des données déjà écrites. Ancienne, hors du chemin d'essai ci-dessous |
| G | `pratiques-898-echelle-a-l-adoption.spec.js` est rouge sur la base du lot (1.264.0), sous Chromium : la fenêtre d'adoption offre une troisième échelle, « Échelle de départ – Par standards », que le banc n'attend pas. Sans rapport avec la fiche | 2, inscrite ici |

Rien n'était entré au `BACKLOG.md` le 2 déc. ↻ 3 déc. : A, D et G y sont (n°s 1346, 1347, 1348) ; E et F sont corrigées (« Retouches du 3 déc. », plus bas).

---

## 7. Gestes pour Grégoire

Un seul chemin, sur iPad, hors démo, depuis un espace vide. Rejoué de bout en bout sous Chromium à 820 × 1180, au toucher
(essai B du banc navigateur). Ce que Chromium ne dit pas : Safari n'ancre pas le défilement, et c'est là que le saut de page se jugera.

1. Espace vide : crée une classe en vue simple (deux noms suffisent), puis passe en vue étendue.
2. Conception › Pratiques › « + Nouvelle pratique » › « Partir d'un modèle » › « Modèle cumulatif » ; ouvre-la par le menu.
   **Attendu** : ni « Échelle de performance », ni sigle en trop ; « Structure des évaluations » et la case « En points ».
3. Touche « En points ». **Attendu** : « Structure des évaluations » part, l'étape « Pondération » aussi, et la case reste sous ton doigt.
4. Ouvre « Système de jetons », coche-le, puis choisis « Le résultat de la reprise ». **Attendu** : la question paraît au-dessus, la case ne bouge pas.
5. Change le type pour « Hybride ». **Attendu** : l'échelle et les deux blocs paraissent ; « Obligatoires » est coché (tout compte).
   Coche « Sélection », inscris 3.
6. Change pour « PAN-Spécifications », inscris 80 au seuil. **Attendu** : les deux blocs et l'inscription partent.
7. Reviens à « Hybride » : **attendu** les deux blocs cochés, 3. Reviens à « Cumulative » : **attendu** « En points » coché,
   « Le résultat de la reprise » choisi. Reviens à « PAN-Spécifications » : **attendu** 80.

Si un « i » de la fiche gêne en chemin : je n'en ai touché aucun, et je n'en ai vu aucun gêner sous Chromium.

---

## Retouches du 3 déc. (après l'essai de Grégoire sur iPad)

Même branche, mêmes règles : aucun calcul touché, aucun champ enregistré renommé, rien écrit d'office chez les gens, banc
d'équivalence vert et non modifié, zones protégées intactes. Rien dans `main`.

⚠ **En tête, parce qu'une note réelle peut être fausse aujourd'hui (point 7).** Une pratique passée par la dénotation dans
la fiche, puis rendue à un autre type, calcule encore comme un jugement. Ses élèves n'ont alors **aucune note** (« — »,
« non constructible »), ou la note d'un jugement saisi du temps de la dénotation. Le défaut est aussi dans `main` (même
écrivain, aucun retrait : lu sur `origin/main`). Détail, reconnaissance et remède plus bas.

### Point 1 — la page qui défile puis revient en touchant « En points » : corrigé (sous Chromium ; WebKit non joué ici)

- **Ce qui distingue les deux cas.** « En points » retirait la carte « Structure des évaluations », qui était AU-DESSUS de
  la case : la page raccourcissait au-dessus du doigt, et le code rendait l'écart au défilement après coup. Chromium
  l'absorbe dans la même image ; WebKit le montre (descente, puis retour). Le changement de type ne retire rien
  au-dessus du menu « Type de pratique » : rien à rendre, donc aucun mouvement. *La première moitié est mesurée (ordre
  des cartes, événements de défilement) ; « WebKit le montre » est ton observation, que je n'ai pas pu rejouer : WebKit
  n'est pas installé dans cet environnement.*
- **Le correctif.** La carte « L'inscription des résultats » passe AVANT ce qu'elle gouverne (ordre : Informations,
  Inscription, Échelle, Structure, Jetons) : ce que la case fait paraître ou partir est sous elle. Pendant un geste, la
  fiche garde sa hauteur (`calerLaHauteurDeLaFicheMat`), sans quoi le navigateur ramenait la page quand elle raccourcissait.
- **La preuve.** Essai D : zéro événement de défilement entre le toucher et l'écriture, ancrage du navigateur retiré
  (comme Safari). `garderLaPlaceMat` reste en filet pour ce qui bouge encore au-dessus (en-tête, chaîne).
- **Ce qui reste à juger par toi** : le même geste sur l'iPad. C'est le seul point que je ne peux pas dire fait.

### Point 2 — la reprise avec les jetons : **ARRÊTÉ sur la mesure, rien n'est déplacé, rien n'est caché**

> ↻ **4 déc. 2026 : dépassé.** Grégoire a accepté de montrer les deux réglages ensemble : voir « Suite des retouches
> (4 déc.) », point A, à la fin de ce rapport. Ce qui suit reste la mesure qui a mené à cette décision.

La question était : une même pratique peut-elle avoir besoin des deux réglages en même temps ? **Oui** (lu au code, ligne
par ligne ; non joué de bout en bout).

- « Quel résultat compte après une reprise ? » (`repriseCompte`) est lu par le tableau de notation de la vue simple, pour
  une reprise **inscrite au tableau** (`js/tableau-notation.js`, `_reglagesDeLInscription` ; `js/tableau-notation-donnees.js`).
- « Évaluation originale » (`reprise.archiverOriginale`) est lu par le jeton de reprise appliqué à une évaluation **faite
  avec une grille** (`js/evaluation-jetons.js`, `appliquerJetonReprise`), qui refuse un résultat saisi sans grille
  (« c'est là que tu changes son résultat, sans reprise »).
- **Le cas.** Une pratique en points (ou hybride) avec des jetons de reprise, dont une production est évaluée avec une
  grille et les autres inscrites au tableau. Le tableau le prévoit : une case évaluée avec une grille y paraît, non
  modifiable (« évaluée avec une grille ; toucher pour l'ouvrir »). Pour cette pratique, la reprise d'une case inscrite
  suit le premier réglage, et la reprise par jeton de la production à grille suit le second. Rien dans la pratique ne dit
  à l'avance laquelle de ses productions aura une grille : c'est décidé production par production.
- **Conséquence.** N'en montrer qu'un « selon que la pratique s'inscrit en points ou s'évalue avec une grille » cacherait
  l'autre à une personne qui en a besoin. J'ai donc tout laissé : la question reste dans « L'inscription des résultats »,
  « Évaluation originale » dans « Système de jetons », et la phrase n° 1 n'est pas posée.
- **Ce qui reste possible sans rien cacher, si tu le veux** : déménager la question sous « Jetons de reprise » et y
  montrer LES DEUX réglages, chacun avec sa phrase (« … inscrites au tableau. » ; « … accordées par un jeton, sur une
  évaluation avec une grille. »). C'est ta décision : elle change ce que ta consigne demandait.

### Point 3 — « Variante : Classique » : retirée

La ligne ne paraît plus quand la variante est « classique ». Les autres variantes que cet écran peut afficher, non touchées :
« Avec verrou d'évaluation » (cumulative avec une règle de double verrou) ; le mot de la sélection, ex. « Par artefacts »
(toute hybride) ; « Ensembles de productions » (toute pratique par spécifications ; elle disait « Forfaits de
spécifications », point 4). Dénotation et « Par standards » : aucune ligne. Cinq libellés de la table n'ont plus
d'émetteur (« Par objectifs pondérés », « Moyenne pondérée des objectifs », « Comptage d'objectifs », « Seuils
critiques », « Holistique ») ; en réédition, une pratique peut porter `progressive`, `plafonnement` ou `portfolio`, sans
libellé : l'écran afficherait alors le mot brut. Non joué : lu.

### Points 4 et 5 — « ensemble », et une seule liste de noms de familles : faits

Le détail, phrase par phrase, avant et après : `plans de travail/TEXTES-2026-12-03-ensembles-et-familles.md` (60 phrases,
mes six suppositions, les listes ci-dessous).

- **Point 4.** Fiche, mot pour mot. Ailleurs : assistant, Aide, glossaire, Comparateur, causes d'une note non calculable
  (profil, Suivi, export des résultats finaux), question avant une suppression. Aucun champ ni clé renommé.
- **Point 5.** Les cinq noms vivent au registre (`nomDeLaFamille`, `js/pratiques/pratique-registre.js`). La fiche
  (bibliothèque, chaîne « Méthode … »), l'assistant, le profil et le Comparateur le LISENT. Limite, dite : le menu « Type
  de pratique » et la prose de l'Aide sont écrits en dur dans `index.html` ; une sentinelle les juge contre le registre.
- **Laissé aux autres sessions** : `js/accompagnement-contenu-hover.js:489` (« forfait », deux fois) et `:316` (« PAN par
  standards », « PAN par spécifications ») ; `js/accompagnement-contenu-popup.js:244` et `:245` (les deux mêmes noms). Les
  parcours et `js/orthopedagogie/` : aucune occurrence.
- **Pratiques fournies, non renommées** : « Hybride (démo) », « PAN – Spécifications (démo) », « Par standards (démo) » ;
  modèles prédéfinis « PAN-Standards (5 niveaux) », « Cumulative habituelle », « PAN-Spécifications (notes fixes) »,
  « PAN-Standards (IDME + SRPNF) », « Cumulative avec remplacement », « PAN-Jugement global ».
- **Laissé dans mes fichiers, et pourquoi** (§ 5 du fichier de textes) : la description du « Modèle simple » (elle voyage
  avec le modèle, figé octet pour octet) ; deux passages du guide pédagogique dont la prose serait à réécrire ; la
  description d'un gabarit de grille ; une description qu'aucun écran ne lit.
- **Observation** : la vue simple et le tableau disent « palier » pour le même objet. Deux mots pour une chose ; non touché.

### Point 6 — les deux autres mots : posés

- **N° 2.** Une pratique à échelle intégrée montre « Échelle intégrée à la pratique » dans le menu « Échelle à utiliser »,
  et le menu est verrouillé : y choisir n'écrit plus `configuration.echelleId`, que le calcul ne lisait pas pour elle. Le
  calcul n'est pas touché. Source seulement : un `echelleId` déjà écrit sans effet chez quelqu'un reste, sans effet.
- **N° 4.** « Cumulative » remplace « Évaluations habituelles ».

### Point 7 — trouvaille F : mesurée, source corrigée, stock non touché

- **La mesure (jouée, `tests/unit/sentinelle-type-rendu-apres-denotation-2026-12-03.test.js`, partie A).** Le calcul suit
  la MÉTHODE RESTÉE, pas le type affiché : le registre lit `calcul_note` avant la famille. Une cumulative dont les copies
  donnent (80 × 40 + 90 × 60) / 100 = 86 : sans jugement enregistré, **aucune note** (profil, Comparateur, export « non
  constructible ») ; avec un jugement saisi du temps de la dénotation (70, une cible non atteinte), **59**, pas 86. La
  fiche, elle, affiche « Cumulative » et le sigle CUM.
- **La source.** `rendreLaMethodeALaFamilleMat` (`js/pratiques-gestion.js`) : à chaque enregistrement de la fiche sous un
  type qui n'est pas la dénotation, la méthode du jugement part ; la méthode redevient celle de la famille. Toute autre
  méthode portée reste. Rien dans `js/pratiques/` n'est touché. Trois break-tests, tous rouges comme attendu.
- **Le stock.** Rien n'est réécrit. **Reconnaître une pratique dans cet état** : `calcul_note.methode === 'jugement_global'`
  alors que son type (`type`, sinon `configuration.type`) n'est pas `denotation`. À l'écran, sans outil : la fiche dit un
  type, sa chaîne dit « Méthode Dénotation », et ses élèves n'ont pas de note.
- **Le remède, par la personne elle-même** : rouvrir la fiche et y toucher un réglage. Depuis ce correctif, tout
  enregistrement de la fiche retire la méthode restée. Aucune note n'est à recalculer à la main : elle se refait au calcul suivant.
- **Qui est exposé** : quiconque a choisi « Dénotation » dans le menu d'une pratique, y a écrit une cible, puis lui a
  rendu un autre type. Je ne sais pas si quelqu'un l'a fait : je n'ai accès à aucun espace réel.

### Trouvailles A, D et G : au `BACKLOG.md`

A → **#1346** ; D → **#1347** ; G → **#1348**. (E est corrigée au point 6, F au point 7.)

### Deux courses corrigées dans le banc de la fiche (essai D), trouvées en le rejouant en boucle

Le défilement du placement de la case était compté comme celui du geste (mesuré : 4 à 7 ms après la pose du compteur,
avant le toucher) ; la case des jetons était mesurée pendant que la page finissait de défiler (un faux saut de 476 px).
Aucune des deux n'était un défaut de la fiche. Rejoué 16 fois : 16 verts.

### Tests

- Vitest : 13 615 essais verts (1 014 fichiers). Neufs : `sentinelle-ensembles-et-familles-2026-12-03` (33 essais, cinq
  break-tests) et `sentinelle-type-rendu-apres-denotation-2026-12-03` (10 essais, trois break-tests). 23 bancs existants
  (17 Vitest, 6 Playwright) et une aide de chargement suivent les nouveaux mots ; le banc d'équivalence du calcul hybride est vert et non modifié.
- Chromium : les bancs de la fiche (essais A à F) trois fois de suite, 36 verts ; bibliothèque, tableau de notation,
  Comparateur, assistant, chaîne des étapes, cause d'une note absente : verts. WebKit : non joué (non installé ici).
- Non rejoué après le point 7 : la suite Playwright entière (454 fichiers). Elle l'a été par morceaux, sur ce que le lot touche.

### Le chemin d'essai sur iPad (un seul ; rejoué sous Chromium à 820 × 1180, au toucher : essai F)

Hors démo, depuis un espace vide.

1. Crée une classe en vue simple (deux noms suffisent), passe en vue étendue, puis Conception › Pratiques › « + Nouvelle
   pratique » › « Partir d'un modèle » › « Modèle cumulatif ». **Attendu** : l'écran « Ta pratique de notation a été
   identifiée comme… » ne dit plus « Variante ». Ouvre la pratique par le menu.
2. Touche « En points ». **Attendu** : la page ne bouge pas du tout ; « Structure des évaluations », sous la case, part.
   **C'est le point à juger sur l'iPad.**
3. Ouvre « Système de jetons » et coche-le. **Attendu** (4 déc.) : rien ne s'ajoute à « L'inscription des résultats » ;
   sous « Jetons de reprise » paraissent « Quel résultat compte après une reprise ? » puis « Évaluation originale »,
   chacun avec sa phrase.
4. Menu « Type de pratique ». **Attendu** : Cumulative, Hybride, Par spécifications, Dénotation, Par standards.
   Choisis « Par spécifications ».
5. **Attendu** : « Ensembles de productions », « Chaque ensemble réunit les productions requises pour obtenir une
   note. », « Aucun ensemble défini ». Touche « + Ajouter un ensemble » : une ligne paraît. La chaîne dit « Méthode Par
   spécifications ». Aucun « forfait » ni « bundle » dans la fiche.
6. Choisis « Dénotation », touche « + Ajouter une cible », écris-en une. **Attendu** : la chaîne dit « Méthode Dénotation ».
7. Choisis « Cumulative ». **Attendu** : la chaîne dit « Méthode Cumulative » (avant ce correctif : « Méthode
   PAN-Dénotation », et plus aucune note). L'ensemble ajouté et la cible écrite ne sont pas effacés.

---

## Suite des retouches (4 déc. 2026)

### A — la reprise chez les jetons (fait)

- « Quel résultat compte après une reprise ? » a quitté « L'inscription des résultats » : elle vit dans « Système de
  jetons », sous « Jetons de reprise », juste avant « Évaluation originale ». Chacun porte sa phrase : « Ce réglage vaut
  pour les reprises inscrites au tableau. » ; « Ce réglage vaut pour les reprises accordées par un jeton, sur une
  évaluation avec une grille. »
- Mêmes champs (`configuration.repriseCompte`, `reprise.archiverOriginale`), mêmes verrous, même condition de la
  question (hybride, ou cumulative en points, avec des reprises offertes). « Évaluation originale » paraît pour toute
  forme qui a des jetons : une évaluation avec une grille est possible production par production. Quand les deux ont un
  sens, les deux paraissent. L'écran de la vue simple n'est pas touché.
- Bancs : `ATTENDU.CPJ` (ordre des réglages visibles), essai du toucher des jetons (rien ne s'ajoute à la carte de
  l'inscription), Vitest C1, C1 bis, C1 ter, D1. Deux casses jouées ensemble (sortie avant la composition ; seconde
  phrase amputée) : C1 ter rouge.

### B — la pratique restée en dénotation

- **Commit reprenable seul sur `main`** : `b50570e46` (bâti sur `origin/main` `34011778c`, fusionné ici par `9d06dd753`).
  Il porte la correction de la source, l'avertissement, le banc Vitest (14 essais) et le banc navigateur ; Vitest complet
  vert sur cet arbre seul. ⚠ Il ne contient pas `nomDeLaFamille` ni le reste du lot, et n'en dépend pas.
- **L'avertissement**, en tête de la fiche (`#mat-avertissement-methode-restee`), d'après la pratique ENREGISTRÉE. Il
  n'écrit rien ; « Réparer cette pratique » enregistre la fiche telle qu'elle est. Deux textes, parce que la mesure au
  navigateur a corrigé mon premier constat :
  - cumulative, par spécifications (et par standards au sens des cibles : **inféré du code, non joué**) — **« Cette
    pratique calcule encore comme une dénotation. »** « Elle a déjà eu le type « Dénotation », puis en a reçu un autre :
    sa note attend toujours ton jugement. Tes étudiant·es n'ont donc pas de note, ou gardent celle d'un ancien jugement,
    quelles que soient leurs évaluations. Touche « Réparer cette pratique » : la note se calculera de nouveau selon le
    type affiché. Rien d'autre ne change, et aucune évaluation n'est modifiée. »
  - hybride — **« Cette pratique garde une trace de la dénotation. »** « Elle a déjà eu le type « Dénotation », puis en a
    reçu un autre. Sa note se calcule bien selon le type affiché, mais le profil de tes étudiant·es offre encore l'onglet
    « Jugement », qui ne sert plus. Touche « Réparer cette pratique » : l'onglet partira. Rien d'autre ne change, et
    aucune évaluation n'est modifiée. »
  - bouton : « Réparer cette pratique ».
- **Ce que le tableau et le profil affichent pour une telle pratique** (joué sous Chromium, élèves fictifs ; écrans NON
  corrigés) :

| Type affiché | Tableau de notation | Profil |
|---|---|---|
| Hybride | Note juste (80, « 3 productions retenues ») | Note juste ; un onglet « Jugement » de trop, sans explication |
| Par spécifications, sans jugement | « – non calculable » : l'absence est dite, sa cause non | La section de la note n'est pas rendue du tout, sans un mot |
| Par spécifications, avec un ancien jugement | « 59 », sans détail ni signe (les copies donnaient le palier à 65) | La section de la note n'est pas rendue ; onglet « Jugement » |
| Cumulative, sans jugement | Le tableau n'est pas offert à cette forme (renvoi à la Liste) | La section de la note n'est pas rendue, sans un mot |
| Cumulative, avec un ancien jugement | idem | « Moyenne pondérée (0 production évaluée) », « Note actuelle = note attribuée par jugement (dénotation) », 59 % : le profil le dit à demi |

  Partout, `causeNonConstructible` est `null` : ni le tableau, ni le profil, ni l'export ne disent pourquoi. **Non joué** :
  cumulative en points au tableau ; type par standards (cibles) ; l'export fichier en main.

