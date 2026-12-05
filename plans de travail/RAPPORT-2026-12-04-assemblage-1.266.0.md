# Rapport — assemblage de la 1.266.0 (4 déc. 2026, soir)

**Dernier relais (5 déc., 9 h 30) : ARRÊT AVANT LA MISE EN LIGNE, UNE TROISIÈME FOIS. Rien sur `main`, rien publié.**

- **Branche** : `assemblage/1.266.0-2026-12-04`, partie de `origin/main` = `d6bdb485d` (1.265.0, build 1204-0448).
  Release écrite (1.266.0, build 1204-1826), non publiée.
- **Ce qui arrête** (§ 7) : au demi-morceau 9b du verdict complet sur `9f884d785`, un rouge hors base, rouge à l'essai
  et à la reprise : `palette-evaluation-compacte` › « un critère sans description : ni soulignement, ni bouton, ni
  bulle, pas même celle de l'aide générale ». Le nom d'un critère SANS description sort souligné (`underline` reçu,
  `none` attendu). Cause non cherchée, comme le mandat le demande.
- **Ce qui est réglé depuis 21 h 30** : `fiche-composee` D et F (§ 6.2 à 6.4, un geste du banc, corrigé dans le banc) ;
  `bareme-3-evaluer` › invariant 1 inscrit aux intermittentes de la base, fiche #1349 (§ 7, décision de Cowork).
- **Verdict** : 19 demi-morceaux joués sur 40, aucun jeton. Hors ce rouge : 5 rouges, tous à la base ; 6 essais verts
  au second passage.

## 1. Ouverture : écarts entre le mandat et la mesure

| Le mandat dit | Mesuré |
|---|---|
| Mac sur secteur | Sur batterie à l'ouverture (59 %, en décharge). Branché vers 21 h. |
| Mac « vient d'être redémarré » | `kern.boottime` : 4 déc., 6 h 56. Teams et l'application Claude fermés, mémoire libre 80 % : la condition de mémoire tient. |

Le reste concorde : `origin/main` = `d6bdb485d`, sommets `d8ff61ead` et `cf9f58991`, branche d'assemblage neuve.

## 2. Ce qui est réuni

| Geste | Résultat |
|---|---|
| Fusion de `lot/points-i-2026-12-02` (`d8ff61ead`) | `a06ffad0c`, sans conflit |
| Fusion de `lot/barriere-noms-reels-2026-12-04` (`cf9f58991`) | `6f3f55b07`, sans conflit |
| Zones protégées (`js/config.js`, `js/navigation.js`, `noms_stables.json`) | diff vide |
| `scripts/install-hooks.sh` | crochets `pre-commit` et `pre-push` actifs ; liste privée ABSENTE, dite |
| `node scripts/release.mjs minor` | 1.266.0, build 1204-1826, 42 jetons bumpés |
| Entrée 1.266 de `js/changelog-data.js` | titre et six lignes du mandat, mot pour mot, couleur `bleu`, typographie du fichier |
| Garde anti-cache au commit | refus : `styles.css`, `js/pratiques/pratique-registre.js`, `js/wizard-pratique-v2.js` portaient un « b » du jour déjà servi (`3a644044`) ; posés en « c », comme la garde le propose |
| Commit de release | `1b5e8a67a` |
| Vitest entier | 1 015 fichiers, 13 641 essais, tous verts (56 s) |

**Ce que dit le crochet neuf**, à chaque commit de cet assemblage : « Barrière des identités : liste privée absente
[…] — comparaison des noms SAUTÉE. Les autres vérifications tournent. », puis « ✓ Barrière des identités :
0 fichier(s) ajouté(s), noms non comparés. » La liste n'a été ni lue, ni copiée, ni créée (le script d'installation ne
teste que son existence).

## 3. Bancs ciblés sous WebKit, un à la fois, sous `caffeinate -i`

Mémoire libre de 79 à 82 % d'un bout à l'autre ; « Pages stored in compressor » n'a pas monté.

| Banc | Résultat |
|---|---|
| `icone-i-sans-infobulle-du-conteneur-2026-12-04` | 4 rouges sur 11, puis 11 verts après adaptation (§ 3.1) |
| `infobulle-au-toucher-2026-12-02` | 8 verts |
| `aide-*` (9 bancs) | verts ; `aide-exporter-archiver-893` vert au second essai ; `aide-lot-2c-bis-1152` rouge CONNU (base, famille D) |
| `bareme-2-aide`, `bouton-de-bulle-ne-saute-pas`, `bulle-*` (4), `bulles-*` (2) | verts |
| `carte-aide-materiel-2026-11-13` | 8 verts, 1 rouge CONNU (base, essai I1) |
| `dissection-defilement-aide`, `materiel-aide-accompagnement` | verts |
| `fiche-composee-2026-12-02` | 7 verts à ce passage ; voir § 4 |
| `parcours-7-lire-ta-classe`, `ortho-parcours-ouvrir-ton-service` | 8 verts (3 sautés), 5 verts |
| Les 9 autres bancs touchés par les lots | verts |

### 3.1 Aligné : le banc de l'icône « i » (`ad6abf77c`) — décision de Grégoire, 4 déc. au soir

Le banc, né sous Chromium, avait quatre essais « au doigt » rouges sous WebKit de bureau. **Fait mesuré** : la cause est
dans le banc. WebKit de bureau refuse `new Touch` (« Illegal constructor ») et ne fabrique pas de clic au toucher d'un
`<span>` (`touchstart`, `touchend`, rien d'autre ; un `<button>` reçoit son clic) ; même mesure sur `main` `d6bdb485d`.
L'appui long pose maintenant ses doigts à la main ; le toucher de l'icône reçoit la suite de souris qu'un iPad fabrique.

**Break-tests sous WebKit** : sans `hoverFermerSiCouverte` au clic, les deux « appui long » rougissent ; avec le code
d'avant la retouche, les deux « s'attarder sur l'icône » rougissent, et eux seuls. **Limite** : WebKit de bureau ne
reproduit pas le défaut vu sur l'iPad (toucher l'icône ouvrait la fenêtre et l'infobulle). Cette correction reste
prouvée sous Chromium, **inférée** pour l'iPad. À voir sur l'iPad le jour où la version sort.

### 3.2 Aligné : le banc du parcours 6 (`14a7e8706`)

Au premier verdict (sur `ad6abf77c`), demi-morceau 6a : deux essais « de bout en bout, fenêtre de choix » de
`parcours-6-donnees-a-l-abri-2026-11-09` rouges, verts sur `main`. **Fait mesuré** : depuis le lot des « i », le banc
ouvre la fiche « Données démo » à la place de la fiche retirée ; son bloc « Conseil » porte une ampoule en masque CSS
(`.icone-inline--lightbulb`) que WebKit refuse en `file://`, avec une ligne de console que la liste des bruits attendus
du banc ne couvrait pas. Fiche et CSS sont ceux de `main`. Le motif est ajouté aux bruits attendus ; 14 verts.

**Trouvaille, signalée et non inscrite** : en `file://` sous WebKit, l'ampoule d'un bloc « Conseil » ne se charge pas
(antérieur aux deux lots ; servi en https, le masque se charge — inféré, non mesuré ce soir). Aucun symptôme vécu.

## 4. Le rouge qui arrêtait à 21 h 30 : `fiche-composee-2026-12-02`, essais D et F

> **Nuit du 4 au 5 déc.** : l'inférence de ce paragraphe est réfutée par la mesure du § 6.2. Les faits restent justes.

Premier verdict (sur `ad6abf77c`) : 12 passages joués (1a à 6b), deux rouges connus de la base
(`profil-942-lecon-manquee`, `pratiques-898-echelle-a-l-adoption`) et les deux de § 3.2. Second départ (sur
`14a7e8706`) : au demi-morceau 1a, **essai D rouge deux fois de suite** (essai et reprise), et
`parcours-1-et-2-2026-11-08` « panneau… » vert au second essai.

| Arbre | Passages du banc entier, seul, sous WebKit | Échecs |
|---|---|---|
| Assemblage (`14a7e8706`) | 10 | 4 : essai D (ligne 351, la case « En points » a bougé de 666 px), dont 2 avec l'essai F (ligne 423, un défilement compté, attendu 0) |
| `main` (`d6bdb485d`) | 8 | 0 |

**Faits** : charge de 3 à 4 et mémoire libre à 80 % dans les deux séries ; le banc n'est pas touché par les lots ; il
garde la correction de la 1.265.0 (« la page ne saute pas quand un bloc paraît ou part au-dessus du champ touché », à
820 px, au toucher). **Inférence** : le code du lot des « i » en est la cause (seul des deux lots à toucher
l'application ; il réécrit le toucher des étiquettes dans `js/accompagnement.js`, et la case « En points » est un
`<input>` dans un `<label>`). **Non mesuré** : le mécanisme, et si le défaut se voit sur l'iPad. L'essai D seul
(`-g`) est passé trois fois sur trois : c'est le banc entier qui le fait paraître.

Pour reprendre : `cd tests && npx playwright test integration/fiche-composee-2026-12-02.spec.js --project=webkit
--retries=0`, une dizaine de fois, sur `lot/points-i-2026-12-02`.

## 5. État laissé

- Aucun jeton de verdict écrit. L'état de l'outil (`~/Library/Caches/labo-codex-verdict/pw-morceaux/`) porte le seul
  demi-morceau 1a de `14a7e8706`.
- `main` intact à `d6bdb485d`. La 1.265.0 reste en ligne.
- Les deux lots hors version (n° 84, n° 85) n'ont pas été touchés.
- Arbre d'assemblage : `../labo-codex-assemblage-1.266`.

## 6. Suite de la nuit du 4 au 5 déc. : le mécanisme, la correction, la preuve

### 6.1 Ouverture

4 déc., 23 h 11 : Mac sur secteur (80 %), mémoire libre 78 %, charge 2,1 ; `caffeinate -i` sur chaque passage, un seul à
la fois. Liste privée non branchée, ni lue, ni créée. **Un creux** : 67 % de mémoire libre relevé vers 23 h 45, à la fin
d'une série de cinq passages ; les plus gros occupants étaient des services du système (analyse des photos, 754 Mo ;
indexation Spotlight, après la création de deux arbres à part). Aucun banc n'a été lancé avant le retour à 76 %, venu
seul en deux minutes ; 78 % ensuite.

### 6.2 Le mécanisme (mesuré)

Reproduction sur `lot/points-i-2026-12-02` (`d8ff61ead`), banc entier, seul, WebKit, `--retries=0` : **6 échecs sur 10**.
Puis le banc a été instrumenté, dans l'arbre à part, sans commit : journal de chaque défilement, de chaque appel à
`scrollTo`, `scrollBy`, `scrollIntoView` et `focus` avec sa pile, de la position de la case à chaque image, et journal
de Playwright (`DEBUG=pw:api`).

| Ce qu'on lit dans le journal d'un échec | |
|---|---|
| Le défilement (y de 5 à 669) | arrive **3 ms avant** `touchstart` : il ne vient pas du toucher |
| Appels de l'application à `scrollTo`, `scrollIntoView`, `focus` | **aucun** |
| Journal de Playwright | « element is not stable », « retrying tap action », puis « scrolling into view » : c'est son réessai qui replace la case |
| Pourquoi « not stable » | la case glisse de 2 px en 0,2 s ; l'ancêtre qui bouge est `#mat-carte-inscription`, `transform` en transition vers −2 px : c'est `.carte:hover` (`styles.css`, « CARTES ») |
| Pourquoi la carte est survolée | le dernier clic du banc, sur « Créer », laisse sa souris à (607, 1065) ; la fiche s'ouvre dessous, la carte occupe (20, 1048) à (800, 1213). WebKit refait son survol un peu plus tard |
| Quand ça rougit | quand le toucher arrive ~120 ms après le choix de la pratique au menu (le plus souvent ~335 ms : la carte a alors fini de monter) |

**Sur `main`** (`d6bdb485d`), même géométrie (souris et carte aux mêmes points), et le banc instrumenté y rougit aussi :
2 passages sur 6, même signature, essais D et F. Le 0 sur 8 du § 4 tenait au hasard des délais. **L'essai F instable une
fois sur sept au verdict de la 1.265.0 s'explique donc par la même cause.**

**Ce que ça réfute** : le toucher des étiquettes du lot des « i » n'est pas sur le chemin (la case est un `<input>`,
`hoverOuvreAuToucher` répond non, rien n'est annulé ; la suite d'événements est la suite ordinaire). **Non établi** :
pourquoi le lot fait tomber le toucher plus souvent dans la fenêtre de 0,2 s (6 sur 10 contre 0 sur 8 sans journal) ;
mon **inférence** est un simple déplacement des délais, la page du lot étant plus légère.

**Sur l'iPad** : ce défilement n'existe pas, c'est un geste de Playwright. La fiche tient la place comme en 1.265.0.

### 6.3 La correction (`ae4f9e050`, sur `lot/points-i-2026-12-02`)

Dans `tests/integration/fiche-composee-2026-12-02.spec.js` seulement. Avant le toucher de « En points », les essais D et
F posent la souris du banc sur la carte de la case et attendent qu'elle soit immobile (`sourisSurLaCarteDeLaCase`).
L'essai D pose d'abord le pire cas (souris hors de la fiche) et **garde** l'état juste avant le toucher.

Un premier essai, sortir la souris de la fiche, a été écarté par la mesure : 9 rouges sur 10. Sous WebKit, le toucher
pose lui-même le survol sur la carte, qui se soulève alors après la mesure (2 px).

Les gestes acceptés sur l'aperçu n° 83 (bulle orange, toucher de « Complexité SOLO du critère » et de « Source des
données : », Suivi › Étudiant·es sans « i », fenêtre « Conseil », pointillé orange, icône « i ») : **aucun fichier de
l'application n'est modifié**, ils ne peuvent pas avoir changé.

### 6.4 La preuve

| Mesure | Résultat |
|---|---|
| Break-test : l'essai D sans l'appel | la garde rougit **5 fois sur 5** (la mesure de la case, elle, 3 fois sur 5 : d'où la garde) |
| Banc entier, seul, WebKit, `--retries=0`, sur le lot | **10 verts sur 10** (6 rouges sur 10 avant) |
| Même banc corrigé posé sur `main` | 5 verts sur 5 |
| Même banc sur l'assemblage réuni | 5 verts sur 5 |
| `infobulle-au-toucher-2026-12-02` | 8 verts, sur le lot et sur l'assemblage |
| `icone-i-sans-infobulle-du-conteneur-2026-12-04` | sur l'assemblage : 11 verts. Sur le lot seul : 7 verts et les 4 rouges de harnais du § 3.1, dont l'adaptation vit sur cette branche-ci (`ad6abf77c`) |
| Vitest entier, sur le lot | 1 014 fichiers, 13 606 essais, verts |

`lot/points-i-2026-12-02` poussée à `ae4f9e050` (jamais `main`).

### 6.5 Réassemblage

Fusion de `ae4f9e050` : `b9b7bbbef`, sans conflit, un seul fichier (le banc). Zones protégées : diff vide.

**Supposition nommée (build et jetons)** : le mandat prévoyait un jeton `?v=` neuf et un build neuf « parce que le code a
changé ». Aucun fichier servi n'a changé depuis 1204-1826, qui n'a jamais été publié : aucun jeton à poser, et le build
reste **1204-1826**. Les Nouvelles du commit de release sont intactes. Hors version comme avant : n° 84, 85, 87, 88.

**Trouvaille, signalée et non inscrite** : au doigt, la carte qu'on touche se soulève de 2 px (`.carte:hover`, que le
toucher pose sous WebKit de bureau ; **inféré** pour l'iPad). Antérieur aux lots, aucun symptôme vécu.

### 6.6 Verdict et issue

**Issue : ARRÊT. Verdict incomplet, aucun jeton, rien sur `main`, rien publié.**

Verdict complet lancé sur `eaa832356` (4 déc., 23 h 54), outil `pas.sh`, seuil mémoire d'origine. Demi-morceau 1a,
le seul joué : 68 verts, 4 sautés, **1 au second essai** (`parcours-1-et-2-2026-11-08`, « panneau… », comme à 21 h), et
**1 rouge hors base : `bareme-3-evaluer` › invariant 1**, rouge à l'essai et à la reprise. `fiche-composee` y est vert.

| Mesure de cette nuit sur `bareme-3-evaluer` | Résultat |
|---|---|
| Erreur | « page.evaluate: Target page, context or browser has been closed », pendant `exporterDossierComplet` |
| Banc entier, seul, sur l'assemblage | 1 échec sur 3 |
| L'essai seul, sur `main` (`d6bdb485d`) | **2 échecs sur 6, même erreur** |
| `RELAIS.md`, relais de la 1.242.0 | « la page WebKit se ferme 1,5 s après le début de `exporterDossierComplet` […] la 1.241.0 fait pareil, 2 échecs sur 8. Ce n'est pas réglé » |

**Fait** : ce rouge est antérieur aux deux lots et ne dépend pas d'eux. **Pourquoi l'arrêt quand même** : le mandat
nomme les rouges connus (la base, et les alignements des § 3.1 et 3.2) ; celui-ci n'y est pas. À ce taux, l'essai et sa
reprise tombent ensemble environ une fois sur neuf, et le demi-morceau est alors rouge.

**Ce qui n'a pas été fait, et pourquoi** : l'outil refuse de rejouer un demi-morceau déjà jugé (voulu : un rouge ne se
rejoue pas jusqu'au vert) ; il n'a pas été contourné. Repartir de zéro sur un sommet neuf pour retenter la chance
revenait au même : écarté.

**Décision qui remonte à Grégoire**, avec ma recommandation en premier :

1. **Inscrire `bareme-3-evaluer` › invariant 1 à la base des rouges connus** (`scripts/playwright-baseline.json`), avec
   la mesure ci-dessus, puis refaire le verdict complet. Recommandé : l'instabilité est mesurée sur `main`, décrite
   depuis la 1.242.0, et elle retombera à d'autres verdicts tant qu'elle n'est pas réglée.
2. Refaire le verdict complet tel quel, en acceptant qu'il puisse retomber sur ce rouge (environ une fois sur neuf).
3. Chercher d'abord pourquoi WebKit ferme la page pendant l'export (chantier à part, durée inconnue).

Pour reprendre après la décision : un commit sur cette branche (la base, ou rien), puis `pas.sh 1 a` avec
`LABO_RACINE` sur cet arbre, et la suite du mandat de 18 h 24.

## 7. Matin du 5 déc. : la base, la fiche #1349, le verdict repris de zéro, et l'arrêt au 9b

**Décision de Cowork (technique, dite à Grégoire)**, option 1 du § 6.6 : `bareme-3-evaluer` › invariant 1 entre à la
base. Fait dans `9f884d785` : l'essai est aux **intermittentes** de `scripts/playwright-baseline.json` (ni rouge ni
vert ne bloque ; `_note20261205` porte la mesure), et la fiche **#1349** est au `BACKLOG.md` pour la cause, non cherchée
(elle n'y était pas). Build 1204-1826 gardé, aucun jeton `?v=` neuf : supposition confirmée par Cowork.

**Verdict complet repris de zéro sur `9f884d785`** (redépart autorisé par Cowork : la base a changé par décision).
Outil `pas.sh`, seuil mémoire d'origine, `LABO_RACINE` sur cet arbre, 8b par `jouer 8 20 b` (178 s). Mac sur secteur
(80 %), `caffeinate -i`, un passage à la fois ; mémoire libre de 72 à 80 %, charge de 2 à 4.

| Demi-morceaux 1a à 10a (19 sur 40) | |
|---|---|
| Rouges à la base | `profil-942-lecon-manquee` (1b), `pratiques-898-echelle-a-l-adoption` (3a), `lot-a-anonymisation-enregistre` R5 (7a), `parcours-8-commentaires` 820 px (8a), `palette-evaluation-compacte` « la bulle : toucher un nom… » (9b) |
| Verts au second essai | `parcours-7-lire-ta-classe` étape 4 → 6, `presences-lot-d-enregistrement` (b)(a) (7a) ; `en-tete-epure` rangée d'onglets (8a) ; `tampons-masques-bibliotheque-1216` (8b) ; `palette-evaluation-compacte` « la bulle d'aide générale du nom » (9b) |
| `fiche-composee` (1a), `bareme-3-evaluer` (1a), `parcours-6` (6a) | verts |
| **Rouge hors base** | **9b : `palette-evaluation-compacte.spec.js` › La palette Évaluation compacte › « un critère sans description : ni soulignement, ni bouton, ni bulle, pas même celle de l'aide générale »** (ligne 352) |

**Le message, tel que le passage le rend** (essai et reprise identiques) : l'objet attendu `{ bouton: 0,
recoitLeToucher: "none", souligne: "none", temoin: "underline dotted" }` reçoit `souligne: "underline"`. Le nom d'un
critère sans description porte donc un soulignement que l'essai interdit.

**Arrêt, sans chercher plus loin**, comme le mandat le dit. Rien de plus n'a été mesuré : ni la cause, ni `main`. Le
banc n'est pas modifié par les lots. **Piste, non mesurée (inférence)** : le lot des « i » ajoute un pointillé orange
sous tout repère de texte porteur d'infobulle (`css/accompagnement.css`, § « Le signe d'un repère… ») ; si le nom d'un
critère porte l'infobulle de l'aide générale, il le reçoit. Si c'est bien cela, la question n'est pas technique : dans
la palette compacte, le soulignement voulait dire « ce critère a une description ». **Elle remonte à Grégoire** :

1. dans la palette compacte, le nom d'un critère sans description ne porte pas le pointillé (le lot s'ajuste, l'essai
   reste) ;
2. le pointillé y est voulu aussi (l'essai s'aligne, et le signe ne distingue plus les critères décrits).

Le demi-morceau 10a, lancé dans le même geste que 9b, est vert ; rien n'a été joué ensuite. Ce banc n'était pas dans
les bancs ciblés du § 3 : il ne porte ni « aide », ni « bulle », ni « infobulle » dans son nom.

**État laissé** : aucun jeton ; l'état de l'outil porte 19 demi-morceaux de `9f884d785` (un commit de plus le remet à
zéro). `main` intact à `d6bdb485d`, la 1.265.0 en ligne. `lot/points-i-2026-12-02` à `ae4f9e050`. Arbres :
`../labo-codex-assemblage-1.266`, `../labo-codex-points-i`.
