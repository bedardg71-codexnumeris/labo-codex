# Rapport — assemblage de la 1.266.0 (4 déc. 2026, soir)

**Dernier relais (5 déc., 20 h 40) : LA 1.266.0 EST SUR `main` ET EN LIGNE. Verdict WebKit complet du Mac VERT.**

- **`main`** : avance rapide de `d6bdb485d` à `317bdfd1d`, poussé à 20 h 23 sans contourner le crochet.
  1.266.0, build 1205-1226.
- **Netlify** : déploiement `6b14b91991859633cc972dbd`, `commit_ref` `317bdfd1d`, publié à 20 h 24 ; son permalien sert
  `version.json` `{"build":"1205-1226","beta":"1.266.0"}` et sept fichiers identiques au dépôt (§ 11.3).
- **Verdict** sur `317bdfd1d` : 2 103 essais, 2 062 verts, 22 au second essai, 19 rouges tous connus, aucun neuf.
- **Décision de Cowork appliquée** (§ 11.1) : la mesure du banc `liste-1174-corbeille-selection` est arrondie.
- **Délégations de Cowork (17 h 12 et étendue)** : aucune n'a eu à servir pendant ce verdict.
- **Reste** : Safari réel et l'iPad ; les fiches #1349 et #1350 ; la liste privée, toujours non branchée (§ 11.4).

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

## 8. Fin de matinée du 5 déc. : le pointillé de la palette compacte, le balayage, et l'arrêt avant le verdict

Mac sur secteur, `caffeinate -i`, un banc à la fois. Mémoire libre de 75 à 81 %, **sauf un creux à 68 % vers 10 h 10**
(3,2 Go tenus par le compresseur, sans processus propriétaire visible) : le balayage s'est arrêté de lui-même, aucun
banc n'a tourné pendant dix minutes, et la mémoire est revenue seule à 80 %.

### 8.1 Le pointillé de la palette compacte (décision de Cowork, option a, dite à Grégoire)

`6e21451e7` sur `lot/points-i-2026-12-02`, dans `css/accompagnement.css`, à la suite de la règle générale : dans la
palette Évaluation compacte, le nom d'un critère sans bouton (donc sans description, sans bulle) ne reçoit pas le
pointillé. Un critère décrit garde le soulignement de la palette, tel qu'avant le lot ; l'essai et son témoin « Nuance »
ne sont pas modifiés. Jeton de `css/accompagnement.css` : `20261204pl` (proposé par la garde anti-cache).

**Autres repères du même cas : aucun.** Mesuré de deux façons : (1) une sonde dans la page (non commitée) : la règle
générale atteint 106 repères, aucun n'a `pointer-events: none`, aucun n'a une clé sans texte au catalogue ; (2) dans
toutes les feuilles de style, une seule règle retire le toucher à une balise de repère : celle de la palette compacte.
**Limite** : la sonde lit la page à l'ouverture ; les écrans montés plus tard sont couverts par la seconde mesure, pas
par la première.

### 8.2 Preuve

| Mesure | Résultat |
|---|---|
| `palette-evaluation-compacte`, entier, WebKit, `--retries=0`, cinq passages | l'essai visé (« un critère sans description… ») **vert 5 fois sur 5** ; rouge sans la règle |
| Les deux autres essais non verts de ce banc, aux cinq passages | « la bulle : toucher un nom… » : à la base (29 nov.). « la bulle d'aide générale du nom… » : rouge au premier essai, vert à la reprise ; **pareil sur `main`** (2 sur 2, seul), pareil sans la règle |
| Bancs des « i » sur l'assemblage réuni | `icone-i…` 11 verts, `infobulle-au-toucher` 8 verts, `fiche-composee` 7 verts |
| Vitest entier, sur l'assemblage réuni | 1 015 fichiers, 13 641 essais, verts |

Réunion dans l'assemblage : `4688a2559`. Un conflit, attendu : le jeton `?v=` de `css/accompagnement.css` dans
`index.html` (vérifié : rien d'autre dans le conflit). Zones protégées : diff vide.

### 8.3 Le balayage avant le verdict, et le rouge qui arrête

Les 89 bancs de `tests/integration` qui répondent à `textDecoration|tooltip|bulle|survol|hover`, un à un, sous WebKit,
sur l'assemblage réuni, avec la reprise ordinaire.

| | |
|---|---|
| Bancs sans rouge | 79 (dont 9 avec un essai vert à la reprise) |
| Bancs avec des rouges tous à la base | 9 : `carte-aide-materiel` (I1), `demo-deja-ouverte-troisieme-groupe` (2), `je-regarde-recevoir` (2), `je-regarde-commentaires` (2), `je-regarde-lire-ta-classe` (2), `nous-faisons-recevoir`, `palette-evaluation-compacte` (1), `parcours-8-commentaires`, `perspective-coins` ; 13 essais en tout, chacun comparé à la base |
| **Banc avec un rouge hors base** | **`palette-retroaction-compacte.spec.js` › La palette Rétroaction compacte › « décocher « Contexte » change le résumé et régénère comme la case d'aujourd'hui »** (ligne 239), rouge à l'essai et à la reprise, deux fois de suite |

**Mesuré (sonde non commitée, même essai, WebKit)** :

| Arbre | Après le toucher du texte de l'étiquette « Contexte » |
|---|---|
| Assemblage | `touchend` sur `LABEL`, **annulé** ; aucun clic ; la case reste cochée. L'essai est rouge aux deux essais |
| `main` (`d6bdb485d`) | `touchend`, `click` sur `LABEL`, `click` et `change` sur `INPUT` : la case se décoche. (L'essai y est rouge au premier essai, vert à la reprise : instabilité antérieure, autre sujet) |

**Cause** : `js/accompagnement.js`, retouche du 3 déc. du lot des « i ». Le toucher bref d'un repère de texte porteur
d'infobulle est annulé (`preventDefault` au relâchement) pour qu'il n'ait « qu'un effet, la bulle ». L'étiquette
`<label data-tooltip>` qui ENVELOPPE une case en est un : toucher la case elle-même coche encore, toucher son texte ne
coche plus. **Inféré, non mesuré** : même effet sur l'iPad (le code a été écrit pour lui).

**Les 14 étiquettes du même cas** (toutes des cases à cocher, aucune radio) : Évaluation, options de la rétroaction
(« Activité », « Objectif », « Tâche », « Adresse », « Contexte ») ; Réglages (« Activer l'observation de la structure
de… », « Développement des habiletés », « Observation des actions », « Activer la collecte des données sur le c… »,
« Graphiques d'évolution ACP », « Indicateurs visuels des seuils », « Appliquer une adaptation du modèle de la… »,
« Ouvrir directement sur le tableau de bord… ») ; boîte à outils, tirage (« Avec remise »). Aucune étiquette `for=`
d'une case n'est concernée (22 étiquettes `for=` à infobulle, toutes vers un menu ou un champ).

**Pourquoi je ne tranche pas seul** : le geste du toucher d'une étiquette a été fixé par Grégoire après son essai sur
l'iPad (3 déc.) et fait partie de ce qu'il a accepté sur l'aperçu n° 83. Les deux repères qu'il a nommés (« Complexité
SOLO du critère », « Source des données : ») ne sont pas des cases : ils ne seraient pas touchés.

**Recommandation, la première** :

1. **L'étiquette qui enveloppe une case à cocher ou un bouton radio garde son geste** : la toucher coche ; son infobulle
   reste à l'appui long, comme pour un bouton ; elle ne porte plus le pointillé (le pointillé dit « touche, une
   infobulle s'ouvre »). Dans le lot : une ligne dans `hoverOuvreAuToucher`, la même exclusion dans la règle du
   pointillé, un essai au doigt. Le banc `palette-retroaction-compacte` reste tel quel.
2. Le toucher d'une telle étiquette ouvre l'infobulle, et il faut toucher la case elle-même pour cocher : le banc
   s'aligne. Je ne le recommande pas : la cible d'une case seule est petite au doigt, et 14 réglages changent de geste.

### 8.4 État laissé

- `lot/points-i-2026-12-02` à `6e21451e7`, poussée. `assemblage/1.266.0-2026-12-04` : la fusion `4688a2559` et ce
  rapport, poussés. `main` intact à `d6bdb485d` ; la 1.265.0 en ligne.
- **Aucun verdict lancé** sur ce sommet : il aurait rougi sur ce banc. `release.mjs --build-only` (build et jetons
  neufs, un fichier servi ayant changé) **reste à faire**, juste avant le verdict, une fois la décision appliquée :
  le faire maintenant aurait posé un build qu'une correction de plus périmerait.
- Aucun jeton de verdict. Liste privée non branchée, ni lue, ni créée.

## 9. Midi du 5 déc. : l'étiquette d'une case garde son geste, second balayage, build neuf, verdict

Mac sur secteur (80 %), `caffeinate -i`, un banc à la fois ; mémoire libre de 78 à 80 %.

### 9.1 La règle (décision de Grégoire, 5 déc., 11 h 34) — `b7729e74d` sur `lot/points-i-2026-12-02`

- `js/accompagnement.js` : `hoverEtiquetteDeCase`. Une étiquette dont le champ (`label.control` : enveloppé ou désigné
  par `for`) est une case à cocher ou un bouton radio n'est plus un repère « au toucher » : son toucher n'est pas annulé,
  la case se coche. Survol et appui long inchangés. Les autres étiquettes gardent la règle du 3 déc.
- `css/accompagnement.css` : la règle du pointillé exclut l'étiquette qui enveloppe une case ou un bouton radio.
  **Limite dite** : une étiquette qui désigne sa case par `for` ne se reconnaît pas en CSS ; l'application n'en a
  aucune à infobulle (22 étiquettes `for` à infobulle, toutes vers un menu ou un champ), et un essai rougit si une
  paraît à l'ouverture de la page.
- **Étiquettes touchées** : les 14 du § 8.3 (cinq options de la rétroaction, huit préférences des Réglages, « Avec
  remise » du tirage), toutes des cases enveloppées. Aucun bouton radio à infobulle aujourd'hui : la règle les couvre
  d'avance. « Complexité SOLO du critère » et « Source des données : » ne sont pas des cases : inchangés.

### 9.2 Preuve

| Mesure | Résultat |
|---|---|
| `infobulle-au-toucher-2026-12-02`, deux essais neufs | toucher les mots de l'étiquette coche la case (enveloppée) et choisit le bouton radio (`for`), sans infobulle ; pas de pointillé sous celle qui enveloppe, pointillé sous une étiquette ordinaire (témoin) ; **l'appui long ouvre l'infobulle** de l'étiquette d'une case (le geste existait : aucun geste neuf). 10 verts |
| Break-test : sans `hoverEtiquetteDeCase` | l'essai du toucher rougit |
| Sonde sur « Contexte » (non commitée) | comme sur `main` : `click` sur `LABEL`, `click` et `change` sur `INPUT`, la case se décoche |
| `palette-retroaction-compacte`, entier, WebKit | **sans la règle : rouge à l'essai et à la reprise** (§ 8.3). Avec la règle : `--retries=0`, cinq passages, l'essai « décocher « Contexte » » tombe encore au PREMIER essai ; avec la reprise ordinaire, trois passages, vert à la reprise (code 0). **C'est l'état de `main`** (§ 8.3 : rouge au premier essai, vert à la reprise) |
| Bancs des « i » sur l'assemblage réuni | `icone-i…` 11 verts, `infobulle-au-toucher` 10 verts, `fiche-composee` 7 verts |
| Vitest entier | lot : 13 606 essais verts ; assemblage : voir § 9.4 |

**« Vert cinq fois » n'est donc pas tenu à la lettre** : l'essai est vert à la reprise, pas au premier essai, et il
l'était déjà ainsi sur `main`. **Trouvaille, signalée et non inscrite** : au premier passage seulement, la case
« Contexte » se décoche puis se retrouve cochée 700 ms plus tard (résumé « tout inclus ») ; au second, elle reste
décochée. Antérieur aux lots, mesuré sur `main` ; cause non cherchée ; aucun symptôme vécu. Au verdict, cet essai
sortira « vert au second essai ».

### 9.3 Second balayage, sur l'assemblage réuni (`cb785d5f9`)

Les 54 bancs du balayage du § 8.3 qui touchent une étiquette, une case ou une infobulle (`label`, `checkbox`,
`.check(`, `tooltip`, `infobulle`), un à un, sous WebKit, reprise ordinaire : **49 sans rouge** (8 avec un essai vert à
la reprise), **5 avec des rouges tous à la base**, **aucun rouge hors base**.

### 9.4 Réunion et build

Fusion `cb785d5f9`. Un conflit, attendu : le jeton `?v=` de `js/accompagnement.js` dans `index.html` (vérifié : rien
d'autre). Zones protégées : diff vide. `node scripts/release.mjs --build-only` : **build 1205-1226**, jetons du jour
(`20261205a`) pour les fichiers du lot ; version 1.266.0 et Nouvelles inchangées.

### 9.5 Verdict et issue

**Issue : ARRÊT. Verdict joué en entier, un rouge hors base, aucun jeton, rien sur `main`, rien publié.**

Verdict complet sur `693f1a120` (5 déc., 12 h 28 à 15 h 26), outil `pas.sh`, seuil d'origine (60 % de mémoire libre,
charge ≤ 6), `LABO_RACINE` sur cet arbre, 8b par `jouer 8 20 b`. Mac sur secteur, `caffeinate -i`, un passage à la fois.

**Mémoire** : 78 à 80 % jusqu'au 9b ; puis une glissade jusqu'à 56 % (13 h 30 à 14 h 45), l'application Claude (avec
sa machine virtuelle), Chrome et Drift ayant été ouverts sur le Mac (5,6 Go). La garde de l'outil a refusé trois
départs sous 60 % ; rien n'a été forcé. Grégoire a quitté ces applications vers 14 h 48 : 79 % ensuite. Les
demi-morceaux 12a à 14b ont été joués entre 59 et 68 % ; aucun rouge hors base n'y est né.

| 40 demi-morceaux sur 40 | |
|---|---|
| Rouges à la base (19 essais, 14 bancs) | aide-lot-2c-bis-1152 (1), carte-aide-materiel-2026-11-13 (1), demo-deja-ouverte-troisieme-groupe-2026-11-23 (2), groupe-nomme-son-cours-872b (1), je-regarde-commentaires-2026-11-22 (2), je-regarde-lire-ta-classe-2026-11-22 (2), je-regarde-recevoir-2026-11-17 (2), lot-a-anonymisation-enregistre (1), nous-faisons-recevoir-2026-11-19 (2), palette-evaluation-compacte (1), parcours-8-commentaires-2026-11-09 (1), perspective-coins-2026-11-17 (1), pratiques-898-echelle-a-l-adoption (1), profil-942-lecon-manquee (1) |
| Verts à la reprise | 32 essais, dont `palette-retroaction-compacte` « décocher « Contexte » » (13b, attendu : § 9.2), `grilles-sous-criteres-condense` iPad (intermittente de la base), `parcours-1-et-2` « panneau… » |
| `bareme-3-evaluer` (1a), `fiche-composee` (1a), `parcours-6` (6a), `icone-i…`, `infobulle-au-toucher` | verts |
| 9b, `palette-evaluation-compacte` « un critère sans description… » | **vert** (rouge au verdict du matin) |
| **Rouge hors base** | **20b : `pratique-restee-en-denotation-2026-12-04.spec.js` › « une pratique restée en méthode du jugement : la fiche le dit, n'écrit rien, et le geste de la personne la répare »** (ligne 57), rouge à l'essai et à la reprise |

**Le message** : `expect(locator('#mat-avertissement-methode-restee')).toBeVisible()` reçoit « hidden » ; à la ligne 80
au premier essai (la seconde ouverture de la pratique restée), à la ligne 69 à la reprise (la première).

**Piste, mesurée** (banc de la 1.265.0, que les lots ne modifient pas) :

| Mesure, WebKit, `--retries=0` | Assemblage (`693f1a120`) | `main` (`d6bdb485d`) |
|---|---|---|
| Le banc seul | 4 verts sur 4 | 4 verts sur 4 |
| Le banc après son voisin du 20b (`par-standards-niveau-retenu`) | vert (1 passage) | — |
| Le banc après les huit bancs qui le précèdent dans le 20b, dans l'ordre | **1 échec sur 4** | **5 échecs sur 6** |

**Fait** : le rouge est antérieur aux deux lots et ne dépend pas d'eux ; il ne paraît que lorsque d'autres bancs ont
tourné avant lui dans le même passage. **Inférence, non mesurée** : un état laissé par un banc précédent (les bancs
partagent le stockage de l'origine `file://`), ou un délai ; lequel des huit, je ne l'ai pas cherché. **Pourquoi il
n'était pas sorti** : au verdict de la 1.265.0 et à celui du matin (arrêté au 9b), il n'avait pas rougi ou n'avait pas
été atteint. Il ne touche aucun sens fixé par Grégoire : c'est une instabilité de banc.

**Décision demandée**, ma recommandation en premier :

1. **Inscrire cet essai aux intermittentes de la base**, avec la mesure ci-dessus et une fiche au BACKLOG pour la cause
   (comme `bareme-3-evaluer`, #1349), puis refaire le verdict complet (~1 h 45, le commit de la base remet l'outil à
   zéro). Recommandé : mesuré sur `main`, étranger aux lots, et il retombera aux verdicts suivants.
2. Chercher d'abord quel banc du 20b le dérange et corriger le banc (durée inconnue), puis verdict.

**État laissé** : aucun jeton ; `juger 20` n'a pas été lancé (il écrirait un jeton rouge). `main` intact à
`d6bdb485d`, la 1.265.0 en ligne. `lot/points-i-2026-12-02` à `b7729e74d`, poussée. Arbres :
`../labo-codex-assemblage-1.266`, `../labo-codex-points-i`. Liste privée non branchée, ni lue, ni créée.

## 10. Sixième relais (5 déc., 16 h à 17 h 45) : l'inscription décidée par Cowork, puis un rouge lié au lot

### 10.1 Ce qui a été fait

- **Inscription** (`42eadac60`) : « une pratique restée en méthode du jugement… » entre aux `echecsIntermittents` de
  `scripts/playwright-baseline.json` (`_note20261205b`, avec la mesure du § 9.5) ; fiche **#1350** en tête de
  « A faire » au BACKLOG, cause non cherchée. Vitest : 13 641 verts. Build 1205-1226 gardé (aucun fichier servi touché).
- **Rejuger sans rejouer : impossible sans contourner l'outil.** `juger` refuse dès que le sommet diffère de celui des
  morceaux (« NON JUGÉ : HEAD a bougé depuis les morceaux »), et `jouer` efface l'état d'un autre commit. Verdict
  complet reparti de zéro, comme autorisé.
- **L'écart sur `palette-retroaction-compacte`** : accepté par Cowork, rien à faire.

### 10.2 Le verdict sur `42eadac60` : arrêt au 1a

Départ 17 h 15, mémoire libre 73 %, aucun départ refusé par la garde. **1a : code 1, un rouge hors base** :
`liste-1174-corbeille-selection.spec.js` › « Porte #1174 · iPad, 820 px au doigt › la barre tient ses trois boutons
sans déborder, chacun de 44 px au moins », rouge à l'essai et à la reprise. Rien d'autre de rouge au 1a
(`bareme-3-evaluer` et `fiche-composee` verts). Les 39 autres demi-morceaux n'ont pas été joués.

**Le message** : `expect(b.h).toBeGreaterThanOrEqual(44)` reçoit `43.999969482421875` (« Réassigner la sélection (3) »
à l'essai, « Mettre à la corbeille (3) » à la reprise), ligne 235.

**Mesures** (WebKit, `--retries=0`) :

| Mesure | `main` (`d6bdb485d`) | Lot des « i » seul (`b7729e74d`) | Assemblage (`42eadac60`) |
|---|---|---|---|
| Le banc entier, seul | 6 verts sur 6 | — | 6 verts sur 6 |
| Le banc après ses six voisins du 1a | 3 verts sur 3 | — | 3 verts sur 3 |
| L'essai iPad seul, 30 passages | **0 rouge** | **7 rouges** | **6 rouges** |
| L'essai iPad seul, la hauteur arrondie au centième (essai non committé, retiré) | — | **0 rouge sur 40** | — |

Au passage, ces mesures ont revu deux rouges déjà connus : `bareme-3-evaluer` invariant 1 (une fois sur chaque arbre,
intermittente de la base) et, sur `main` seulement, `fiche-composee` F (le défaut que le lot corrige, § 6).

**Faits.** Le rouge vient du lot des « i » et non de `main` ; il était vert aux 1a des verdicts précédents (à ce taux,
l'essai et sa reprise tombent ensemble environ une fois sur vingt). Le banc et la barre de sélection ne sont pas
modifiés par les lots. Le lot retire, au-dessus de la liste, le bouton d'aide du titre « Liste des évaluations »
(`index.html`) : tout ce qui suit dans la page change de position verticale. L'écart mesuré est de 0,00003 px.
Le même chiffre est déjà au `RELAIS.md` : `registre-longitudinal-915` « mesurait 43,99997 px pour `min-height: 44px`
sous WebKit ; les quatre mesures de hauteur sont arrondies ».

**Inférence, non mesurée.** La nouvelle position verticale de la barre tombe parfois sur une fraction de pixel où
WebKit rend 44 px avec une erreur de flottant ; pourquoi une fois sur quatre et non toujours, je ne l'ai pas cherché.
Aucune conséquence visible : la cible tactile reste à 44 px.

### 10.3 Pourquoi l'arrêt, et la décision demandée

La délégation de Cowork couvre un rouge « aussi rouge sur `main` à un taux comparable » et étranger aux lots. Celui-ci
est absent de `main` (0 sur 30) et lié au lot : le mandat arrête. Il ne touche aucun sens fixé par Grégoire : c'est la
forme d'une mesure de banc.

1. **Arrondir la mesure du banc** (`liste-1174-corbeille-selection.spec.js`, ligne 198 ou 235), dans le lot des « i »,
   avec le commentaire de `registre-longitudinal-915` ; réunir, puis verdict complet. Recommandé : précédent au dépôt,
   essayé (0 rouge sur 40), aucun code servi touché, donc build gardé.
2. Inscrire l'essai aux intermittentes de la base. Déconseillé : il est vert sur `main`, la cause est connue et le
   remède tient en une ligne.

**Suggestion pour la suite, à Cowork** : étendre la délégation aux retouches de banc de cette nature (mesure de banc
seule, aucun code servi, remède déjà au dépôt, dites au rapport), pour ne pas arrêter une septième fois sur un cas
semblable.

**État laissé** : aucun jeton. `main` intact à `d6bdb485d`, la 1.265.0 en ligne. Assemblage à `42eadac60` plus ce
rapport ; `lot/points-i-2026-12-02` à `b7729e74d`, arbre propre. Liste privée non branchée, ni lue, ni créée.

## 11. Septième relais (5 déc., 17 h 50 à 20 h 40) : la retouche du banc, le verdict vert, la mise en ligne

### 11.1 La retouche décidée par Cowork

`tests/integration/liste-1174-corbeille-selection.spec.js`, ligne 236 : `expect(Math.round(b.h), b.texte)`, avec le
commentaire de `registre-longitudinal-915`. Commit `182ecc6b7` sur `lot/points-i-2026-12-02`, poussé ; réuni dans
l'assemblage (`317bdfd1d`), où seul ce fichier change. Aucun fichier servi touché : build 1205-1226 gardé, aucun jeton
anti-cache neuf.

**Preuve** : l'essai iPad seul, WebKit, sans reprise, trente passages : **0 rouge** avec l'arrondi ; **7 rouges sur
30** sans (§ 10.2, même arbre). Le banc entier : 4 verts sur 4.

### 11.2 Le verdict complet sur `317bdfd1d`

De 18 h 02 à 20 h 21, depuis zéro, outil `pas.sh` au seuil d'origine, un passage à la fois, secteur, `caffeinate -i`.
Mémoire libre : 78 % au départ, 75 à 81 % tout du long, 78 % à la fin ; **aucun départ refusé par la garde**.
Le 8b a été joué par `pas.sh` comme les autres (179 s, vert, sous les 8 minutes du chien de garde) ; la commande à part
prévue au mandat l'a trouvé « déjà jugé, rien rejoué ».

`juger 20` : **code 0. 2 103 essais, 2 062 verts, 22 au second essai, 19 rouges tous connus, aucun neuf, 67 sautés.**
Jeton écrit pour `317bdfd1d`.

- **Rouges connus (19 essais, 14 bancs)** : `aide-lot-2c-bis-1152` (1), `carte-aide-materiel-2026-11-13` (1), `demo-deja-ouverte-troisieme-groupe-2026-11-23` (2), `groupe-nomme-son-cours-872b` (1), `je-regarde-commentaires-2026-11-22` (2), `je-regarde-lire-ta-classe-2026-11-22` (2), `je-regarde-recevoir-2026-11-17` (2), `lot-a-anonymisation-enregistre` (1), `nous-faisons-recevoir-2026-11-19` (2), `palette-evaluation-compacte` (1), `parcours-8-commentaires-2026-11-09` (1), `perspective-coins-2026-11-17` (1), `pratiques-898-echelle-a-l-adoption` (1), `profil-942-lecon-manquee` (1).
- **Verts à ce verdict** : `liste-1174-corbeille-selection`, `pratique-restee-en-denotation` (20b, intermittente depuis
  16 h), `bareme-3-evaluer` et `fiche-composee` (1a), `palette-evaluation-compacte` « un critère sans description ».
- **Au second essai**, entre autres : `palette-retroaction-compacte` « décocher « Contexte » » (écart accepté par
  Cowork), `parcours-1-et-2` « panneau… », `registre-longitudinal-915` R5, `texte-troue-reperes-enonces`.
- **Aucun cas de délégation** : ni rouge à inscrire, ni autre retouche de banc pendant ce verdict.

### 11.3 La mise en ligne

- **Avant le push** : `origin/main` toujours à `d6bdb485d`, avance rapide possible ; zones protégées (`js/config.js`,
  `js/navigation.js`, `noms_stables.json`) : diff vide.
- **Push** : `git push origin HEAD:main` depuis `../labo-codex-assemblage-1.266`, à 20 h 23, `d6bdb485d..317bdfd1d`.
  Aucun `--no-verify` ; le crochet a lu le jeton et lancé Vitest (vert). Port 22 de GitHub : pas d'expiration, le repli
  `ssh.github.com:443` n'a pas servi.
- **Netlify** (projet `codexnumeris-051225`) : déploiement `6b14b91991859633cc972dbd`, `commit_ref`
  `317bdfd1d59e0eb8b1669b71e7342c3606ab04a2`, contexte production, état « ready », publié le 6 déc. à 1 h 24 UTC
  (20 h 24 à Toronto). Par son permalien : `version.json` = `{"build":"1205-1226","beta":"1.266.0"}` ; `version.js`,
  `index.html`, `js/accompagnement.js`, `css/accompagnement.css`, `js/changelog-data.js`, `js/init-inline.js` et
  `js/main.js` identiques au commit, octet pour octet (`cmp`).
- **Non vérifié** : `app.codexnumeris.org` lui-même, derrière Cloudflare Access, que je n'ai pas contourné ; l'adresse de
  branche `main--…netlify.app` y redirige aussi.
- **`RELAIS.md`** : entrée du 5 déc., 20 h 40, en tête, poussée sur `main` avec ce rapport (commit de documentation).

### 11.4 Ce qui reste

- **Non jugé** : Safari réel et l'iPad pour le lot des « i » (dont le geste des étiquettes de case, § 9) ; le verdict
  de GitHub (WebKit Linux) de ce push.
- **Fiches ouvertes par cette release** : #1349 (`bareme-3-evaluer`) et #1350 (`pratique-restee-en-denotation`), toutes
  deux aux intermittentes de la base, causes non cherchées.
- **Trouvailles signalées, non inscrites** (§ 6 à 9) : `.carte:hover` soulève la carte touchée ; l'ampoule « Conseil »
  en `file://` ; `palette-retroaction-compacte`, la case recochée 700 ms après au premier passage.
- **Liste privée** : non branchée, ni lue, ni créée. Le crochet dit toujours « liste privée absente […] comparaison des
  noms SAUTÉE ».
- **Hors version, non touchés** : n° 84, 85, 87, 88.
