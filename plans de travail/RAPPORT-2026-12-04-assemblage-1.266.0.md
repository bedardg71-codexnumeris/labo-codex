# Rapport — assemblage de la 1.266.0 (4 déc. 2026, soir)

**Dernier relais (4 déc., 21 h 30) : ARRÊT AVANT LA MISE EN LIGNE. Rien sur `main`, rien publié.**

- **Branche** : `assemblage/1.266.0-2026-12-04`, partie de `origin/main` = `d6bdb485d` (1.265.0, build 1204-0448).
- **Sommet** : `14a7e8706` plus ce rapport. Release écrite (1.266.0, build 1204-1826), non publiée.
- **Où ça s'arrête** : verdict WebKit complet, demi-morceau 1a du second départ. `fiche-composee-2026-12-02.spec.js`,
  essais D et F, rougissent par intermittence sur l'assemblage et jamais sur `main` (§ 4). Rouge non connu, cause non
  établie : la règle du mandat arrête.
- **Ce qui reste** : trouver pourquoi la page défile au toucher de « En points » depuis que le lot des « i » est réuni
  (§ 4), corriger dans `lot/points-i-2026-12-02`, puis refaire l'assemblage et un verdict complet.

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

## 4. Le rouge qui arrête : `fiche-composee-2026-12-02`, essais D et F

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
