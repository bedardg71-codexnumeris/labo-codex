# Rapport : verdict WebKit de la 1.276.0 — ARRÊT au balayage, rien n'est parti

Écrit le 15 déc. 2026 vers 12 h 25 (Toronto) par la session Claude Code du Mac, sur le mandat `MANDAT-2026-12-15-assemblage-1.276.0.md`.

**En une ligne** : Vitest est vert ; le balayage large (règle 17) rend **neuf essais rouges deux fois sur deux, hors base, dans sept bancs**, dont un mesuré vert sur `main` dans la même minute. Aucun ne relève de la règle 18. Le verdict complet n'a pas été lancé, `main` n'a pas bougé, rien n'est publié. Le balayage s'est arrêté à 121 bancs sur 184 sur la garde de mémoire (58 % libres).

## 1. Ouverture

| Mesure | Valeur |
|---|---|
| Node | v24.18.0 |
| `origin/main` | `e16c6c335` (attendu `e16c6c3`) |
| Sommet de `origin/assemblage/1.276.0-2026-12-15` | `29e68ab87` (attendu) |
| `merge-base --is-ancestor` | réussi |
| Secteur | oui, batterie à 80 % |
| Mémoire libre | 88 % à 11 h 19 (Mac redémarré à 11 h 17) |
| Charge | 96 au redémarrage ; attendue sous 6 (11 h 23) avant le premier passage |
| Arbre à part | `../labo-codex-1.276.0`, branche locale du même nom, `npm ci` fait |

## 2. Vitest

14 507 / 14 507, 1 083 fichiers, 58,6 s (11 h 23). Les bancs d'équivalence (`banc-equivalence-cumulative-2026-12-04`, `calculs-4a-equivalence`, `pratiques-sans-changer-de-note-2026-12-14`) sont verts.

## 3. Balayage large (règle 17), sous WebKit, un banc à la fois

Liste : 184 bancs (les noms du mandat, plus les 17 fichiers de `tests/integration` touchés par la branche, tous déjà compris dans les noms). **Joués : 121. Non joués : 63** (de `jetons-par-defaut-29-oct` à la fin de l'ordre alphabétique, dont tous les `nous-faisons-*`, les `palette-*` et les `parcours-*`). Durée cumulée : 49 min. Mémoire libre : 84 % au départ, 58 % à l'arrêt ; `je-regarde-lire-ta-classe` a coûté 11 points à lui seul (72 → 61 %).

Compte des 121 bancs : 108 verts, 13 avec au moins un essai rouge. Par essai : 9 rouges hors base, 8 rouges connus de la base, 9 verts au second essai hors base, 1 vert au second essai connu.

### 3.1 Les neuf rouges hors base (rouges deux fois sur deux)

| n° | Banc › essai | Ce que le banc dit | Sur `main` |
|---|---|---|---|
| 1 | `bareme-3-evaluer` › 700 px · le barème à l'évaluation | Le clic sur la tranche `TR_3` du barème n'aboutit pas en 30 s : la zone de texte `#retroactionFinale1` de la palette `#travaux-palette-eval-retro` (ouverte en haut à droite, 12 px) reçoit le pointeur à la place du bouton | **Vert, mesuré** à 11 h 33 sur `e16c6c335` (4,5 s) |
| 2 | `bulle-et-bandeau-2026-11-23` › « Ton trimestre » à 1180 × 820 | Nombre de flèches : 5 au lieu de 6 | Absent des rouges du verdict de la 1.275.0 |
| 3 | `bulle-et-bandeau-2026-11-23` › « Ton trimestre » à 820 × 1180 | Même erreur | Idem |
| 4 | `bulle-sur-telephone-2026-11-09` › le filet, fenêtre courte | `bulleDefile` vrai au lieu de faux : la bulle défile, alors que seul son texte doit défiler | Idem |
| 5 | `demo-par-standards-2026-11-22` › A · 1180 × 900 | Étape 1 : aucune flèche posée sur `#v2-codeCours` (pointes à 169, 309 et 585 px de la cible) | Idem (rouge en Chromium sur `main` à une autre étape, selon le mandat) |
| 6 | `deux-temps-modelisation-2026-11-12` › la modélisation de « Mettre ta classe en place » | Même erreur, mêmes distances | Idem |
| 7 | `je-regarde-cours-2026-11-19` › sept bulles en trois temps (1180 × 820) | Même erreur (169, 309, 573 px) | Idem |
| 8 | `je-regarde-evaluer-2026-11-18` › B · 820 × 1180 | Premier essai : aucun cours en base après la remise à neuf (0 au lieu de 1) ; second essai : étape 5.8, aucune flèche posée sur `#dissection-constats` | Idem |
| 9 | `icone-i-sans-infobulle-du-conteneur-2026-12-04` › l'icône « i » de note-apprentissage, à la souris | L'infobulle attendue (`#tooltip-bulle.tooltip-visible`) ne paraît pas | Idem |

**Fait** : le rouge n° 1 est mesuré rouge sur la branche et vert sur `main`, dans la même minute, même Mac.
**Inférence** (non mesurée) pour les n° 2 à 9 : aucun ne figure parmi les 22 rouges du verdict complet de la 1.275.0 joué ce matin (jeton `cdefca66`, 2 178 essais, 22 rouges tous connus), donc ils étaient verts sur le contenu de `main`. Je ne les ai pas rejoués sur `main` : la mémoire était déjà à la garde.

### 3.2 Lecture, par point d'attention du mandat

- **Point (b), en-tête resserré** : les n° 2, 3, 5, 6, 7 et la seconde erreur du n° 8 sont des flèches qui manquent ou qui ne touchent pas leur cible, et le n° 4 un défilement de bulle. C'est la famille que le mandat demande d'arrêter sans retouche du code. Trois bancs rendent la même mesure (169, 309, 585 px) à la même étape 1 sur le même champ `#v2-codeCours` : une seule cause est probable (inférence), du côté du calcul de place des flèches (`EnteteCompacte.basDuHaut()` lu par `parcours-moteur.js`).
- **Point (a), boutons déplacés** : le n° 1 n'est pas un bouton cherché à son ancienne place. C'est une palette qui en recouvre une autre à 700 px de large : la géométrie d'Évaluer du lot B (Rétroaction compacte). Hors règle 18.
- **n° 9** : non analysé. Le banc touche les infobulles, pas les lots nommés ; cause à chercher.
- **Point (c)** : `nous-faisons-recevoir` n'a pas été joué (au-delà de l'arrêt).

### 3.3 Rouges connus de la base (8 essais, rien à faire)

`aide-lot-2c-bis-1152` (1), `demo-deja-ouverte-troisieme-groupe-2026-11-23` (1), `je-regarde-commentaires-2026-11-22` (2), `je-regarde-lire-ta-classe-2026-11-22` (2), `je-regarde-recevoir-2026-11-17` (2).

### 3.4 Verts au second essai, hors base (9 essais, à surveiller, non bloquants seuls)

`entree-demo-2026-11-30` (4 ; trois de ces essais étaient déjà au second essai au verdict de la 1.275.0), `aide-exporter-archiver-893` (1 ; déjà au second essai au balayage de la 1.275), `bouton-de-bulle-ne-saute-pas-2026-11-10` (1), `critere-algorithmique-palette` iPad portrait (1), `evaluation-lot-2026-11-27` (1), `evaluer-868-avec-ou-sans-copie` (1).

## 4. Verdict complet

**Non lancé.** Un rouge du balayage se traite avant le verdict (mandat, § 3) ; aucun des neuf ne relève de la règle 18 (1 : aucun n'est rouge sur `main` ; 2 : aucun n'est une retouche de banc seule, ce sont des positions et des recouvrements dans l'application).

## 5. Délégation (règle 18)

Aucun cas traité. Aucune retouche de banc, aucune entrée à la base, aucun fichier servi modifié.

## 6. Mise en ligne

**Rien n'est parti.** `origin/main` reste à `e16c6c335` (1.275.0). Les demandes n° 144, 145 et 146 restent ouvertes.

## 7. Recommandation

1. Corriger d'abord la famille des flèches (n° 2 à 8) : elle touche les parcours de démonstration aux deux tailles d'iPad, l'endroit même qui a fait retirer la demande n° 140 de la 1.275.0. Le choix entre corriger et retirer une seconde fois l'en-tête resserré revient à Grégoire.
2. Juger le n° 1 : à 700 px, la palette Rétroaction s'ouvre par-dessus le barème. Soit sa place d'ouverture change à cette largeur, soit le banc ouvre le barème autrement ; le second cas touche un sens fixé et remonte aussi.
3. Chercher la cause du n° 9.
4. Au prochain passage : redémarrer le Mac, puis jouer d'abord les 63 bancs restants (les `parcours-*` et `nous-faisons-*` éprouvent le même mécanisme), avant tout verdict.

## 8. Ce que la session a fait sur le Mac

- Arbre `../labo-codex-1.276.0` créé (branche locale `assemblage/1.276.0-2026-12-15`).
- Outils et journaux, hors dépôt : `~/Library/Caches/labo-codex-verdict/assemblage-1.276.0/` (`balayage.tsv`, `journaux/`, `situes.txt`, `situer.mjs`).
- Un écart à la consigne « tout au premier plan » : le sixième appel du balayage a dépassé les dix minutes de l'outil (`je-regarde-commentaires`, 2 min 36, puis `je-regarde-lire-ta-classe`, 2 min 34, en fin d'appel) et a fini en arrière-plan ; je l'ai attendu au premier plan sans rien lancer d'autre. Les résultats sont entiers.

---

# Reprise de 13 h 20 : balayage de zéro sur `efbf12c01`, suspendu par la garde de mémoire à 120 / 184

Écrit vers 14 h 15. Mandat : section « Reprise du 15 déc. vers 13 h 45 ». **Rien n'est parti, le verdict n'est pas lancé.**

## R1. Entre l'arrêt du matin et la reprise (ancien sommet `75c4f5977`, Mac redémarré à 12 h 52)

Décision de la session, dite à Grégoire : jouer les bancs restants du matin avant qu'un nouveau sommet n'arrive. Neuf bancs joués, puis `nous-faisons-evaluer-2026-11-20` (essai « Décrire ma pratique ») a figé deux fois sur deux, coupé à 7 min chaque fois ; mémoire libre 88 → 72 → 46 %. Ce passage a coûté un redémarrage (13 h 18). Deux constats sur l'ancien sommet : `bareme-3-evaluer` à 700 px vert avec `38f080aec` ; `materiel-aide-accompagnement` rouge deux fois sur deux, hors base (une infobulle reste visible, la souris en 0, 0).

## R2. Ouverture de la reprise

`origin/main` = `3aa94b7f7`, sommet = `efbf12c01`, ancêtre vérifié ; arbre avancé en rapide ; `package-lock.json` inchangé. Mac redémarré à 13 h 18, charge sous 6 à 13 h 23, mémoire libre 89 %, secteur. Vitest : 14 507 / 14 507.

## R3. Balayage de zéro (rien repris du matin)

Ordre alphabétique, sauf `nous-faisons-evaluer-2026-11-20` placé en dernier (décision de la session : s'il fige, il n'emporte pas les bancs suivants). **Joués : 120 / 184** en 50 min, de `1028-archiver-copies` à `je-regarde-lire-ta-classe`. Arrêt sur la garde : `je-regarde-commentaires` (85 → 69 %) puis `je-regarde-lire-ta-classe` (69 → 51 %), tous deux rouges connus de la base, ont pris 34 points à eux deux. Mémoire à l'arrêt : 52 %.

Par essai : **3 rouges hors base**, 7 rouges connus, 8 verts au second essai hors base.

| Rouge du matin | Sur `efbf12c01` |
|---|---|
| n° 1 `bareme-3-evaluer` 700 px | **vert** (banc entier : 10 verts, 1 sauté) |
| n° 2 `bulle-et-bandeau` 1180 × 820 | **vert** |
| n° 3 `bulle-et-bandeau` 820 × 1180 | **rouge**, autre erreur : « la bulle est plafonnée, son texte défile » (vrai au lieu de faux) ; le nombre de flèches passe |
| n° 4 `bulle-sur-telephone` | **vert** |
| n° 5 `demo-par-standards` A · 1180 × 900 | **vert** |
| n° 6 `deux-temps-modelisation` | **vert** |
| n° 7 `je-regarde-cours` 1180 × 820 | **rouge**, même erreur (étape 1, pointes à 169, 309, 585 px de `#v2-codeCours`) |
| n° 8 `je-regarde-evaluer` B · 820 × 1180 | **vert** |
| n° 9 `icone-i-sans-infobulle-du-conteneur` | **rouge**, même erreur |

**Les trois rouges restants n'ont pas été rejoués sur `main`** : la garde de mémoire était déjà franchie, et elle ne se force pas. Le mandat de reprise dit, en Chromium, `je-regarde-cours` rouge aussi sur `main` et `bulle-et-bandeau` 820 × 1180 rouge aussi sans l'en-tête ; sous WebKit, rien n'est mesuré. Aucun des trois ne figurait aux rouges du verdict WebKit de la 1.275.0 de ce matin.

Verts au second essai, hors base : `entree-demo-2026-11-30` (3), `aide-exporter-archiver-893`, `carte-aide-materiel-2026-11-13` (I4, 1180 × 820), `etats-vides-preparer-copies` (253 s, premier essai long), `evaluer-868-avec-ou-sans-copie`.

## R4. Ce qui reste, dans l'ordre proposé après un redémarrage

1. Rejouer sur `main` (arbre `../labo-codex-1.275.0`, `e16c6c335`) les trois rouges du § R3 : trois essais ciblés, moins de deux minutes. C'est ce qui dit si le verdict peut partir.
2. Les 64 bancs restants (`je-regarde-recevoir`, `nous-faisons-*`, `palette-*`, `parcours-*`, etc.).
3. Un autre redémarrage avant le verdict : deux bancs connus rouges suffisent à prendre 34 points.

**Constat de méthode** (fait, deux fois aujourd'hui) : un balayage de 184 bancs ne tient pas d'un redémarrage à l'autre, il s'arrête autour du 120ᵉ sur les bancs `je-regarde-*`. Jouer ces bancs lourds en fin de balayage, ou les sortir de la liste quand ils sont déjà rouges à la base, est une décision qui revient à Cowork et à Grégoire.

---

# Passe de 15 h 45 : sommet `04a83d160`, balayage suspendu par la garde de mémoire à 140 / 184 — cinq rouges hors base, rien n'est parti

Écrit vers 16 h 35. Mac redémarré à 15 h 40 (après la rencontre Teams de Grégoire), charge sous 6 à 15 h 45, mémoire 87 %.

## P1. Les trois rouges d'`efbf12c01` rejoués sur `main` (14 h 25, WebKit, arbre `../labo-codex-1.275.0`, `e16c6c335`)

| Essai | Sur `main` |
|---|---|
| `bulle-et-bandeau` « Ton trimestre » 820 × 1180 | vert (5,0 s) |
| `icone-i-sans-infobulle-du-conteneur` (5 essais joués) | verts |
| `je-regarde-cours` 1180 × 820 | vert (23,8 s) ; le 820 × 1180 vert au second essai |

Les trois venaient donc de la version.

## P2. Sur `04a83d160` (correctif `7caf21f` : rien ne colle pendant un parcours guidé)

Vitest : 14 507 / 14 507. Rejoués d'abord, parmi les 120 bancs déjà joués, les 32 dont le nom contient `parcours`, `nous-faisons`, `je-regarde`, `deux-temps`, `demo`, `bulle`, `assistance`, `entete` ou `icone-i` ; les 88 autres résultats viennent de la passe sur `efbf12c01` (le correctif ne touche que la page pendant un parcours). Puis la suite de la liste. **Faits : 140 / 184.** Arrêt sur la garde : `nous-faisons-recevoir` (85 → 65 %, rouge connu de la base aux deux tailles), puis `palette-retroaction-compacte` (64 → 56 %).

**Tous les rouges de parcours du matin sont verts** : `bulle-et-bandeau` aux deux tailles, `bulle-sur-telephone`, `demo-par-standards`, `deux-temps-modelisation`, `je-regarde-cours`, `je-regarde-evaluer`. `bareme-3-evaluer` aussi.

### Les cinq rouges hors base (deux fois sur deux)

| n° | Banc › essai | Mesure |
|---|---|---|
| 1 | `icone-i-sans-infobulle-du-conteneur` › s'attarder sur l'icône… ; sur le texte du titre, si | voir P3 (A) |
| 2 | `materiel-aide-accompagnement` › les bulles, y compris celles de la palette (ligne 83) | voir P3 (B) |
| 3 | `palette-retroaction-compacte` › les largeurs : Évaluation à 316 contre la Rétroaction ouverte à 360 | `copie` : 484 reçus, 474 attendus |
| 4 | `palette-retroaction-compacte` › Évaluation suit une Rétroaction élargie par la poignée | `copie` : 584 reçus, 574 attendus |
| 5 | `palette-retroaction-compacte` › « Copier tout » descend au pied… et copie les trois sections | la copie n'arrive pas en 30 s (`window.__copies.length === 1`, ligne 338) |

Les n° 3 à 5 sont joués pour la première fois aujourd'hui sous WebKit (le banc est au-delà des deux arrêts précédents) : je ne sais pas s'ils précèdent le correctif `38f080aec` (largeur de la Rétroaction à `100% - 348px`). L'écart de 10 px exact aux n° 3 et 4 le rend probable (inférence). Non rejoués sur `main` : le banc est né avec le lot B.

`palette-evaluation-compacte` : 2 rouges, connus de la base.

## P3. Les deux bancs d'infobulles : mesure sous WebKit (`mesure2.mjs`, `mesure3.mjs`, dossier du verdict hors dépôt)

Sous (0, 0) et (5, 5), dans les deux bancs : `header.entete`, sans `[data-tooltip]` ; y amener la souris ferme une bulle ouverte en 200 ms. Le point neutre n'est donc pas la cause, et l'en-tête ne couvre pas l'élément survolé (l'élément au centre de son rectangle est bien lui). **Aucune retouche de banc n'a été faite.**

**(A) `icone-i`, 1180 × 820.** `titre.hover()` fait défiler la page à y = 636 ; `mouseover` du titre à (313, 199). 160 ms plus tard, `body` prend `entete-compacte`, y passe à 668 et le titre monte de 34 px (son rectangle passe de 188-211 à 154-177 px) sous la souris immobile : `mouseout` du titre, `mouseover` de `#carte-indicateurs-apprentissage`, la minuterie de 400 ms est désarmée, aucune bulle. Le resserrement de l'en-tête déplace la page après le survol.

**(B) `materiel-aide`, 1280 × 720.** Après le clic sur « Couper » de la palette, la bulle reste visible avec le texte de « Rattacher », et survit au retour de la souris en (0, 0), trois secondes et plus. Sur `main`, même geste : bulle cachée 6 ms après le clic. Différences mesurées : sur la branche, y = 216 avec `entete-compacte`, « Couper » à 544-613 px ; sur `main`, y = 435, « Couper » à 325-394 px. `js/accompagnement.js` est identique à `main`. Cause non établie.

## P4. Délégation, mise en ligne

Aucun cas de règle 18 traité. Verdict non lancé. `origin/main` = `3aa94b7f7`, inchangé. Demandes n° 144 à 146 ouvertes.

## P5. Ce qui reste

44 bancs non joués (de `palette-tampons-categories` à la fin, dont les `parcours-*`, `tampons-*`, `visionneuse-*`, puis `je-regarde-commentaires`, `je-regarde-lire-ta-classe` et `nous-faisons-evaluer` placés en dernier). Un redémarrage avant de les jouer.

---

# Passe de 16 h 37 : sommet `cde3f2f05`, balayage à 183 / 184 — deux rouges hors base, verdict non lancé, rien n'est parti

Écrit vers 17 h 30, sur la consigne de Grégoire (16 h 32). Mac redémarré à 16 h 32, charge sous 6 à 16 h 37, mémoire 85 %. Vitest : 14 507 / 14 507.

## Q1. Les cinq rouges rejoués d'abord

| Essai | Sur `cde3f2f05` |
|---|---|
| `palette-retroaction-compacte` › les largeurs | **vert** (banc retouché dans le nuage, `cde3f2f05`) |
| `palette-retroaction-compacte` › Évaluation suit une Rétroaction élargie | **vert** |
| `palette-retroaction-compacte` › « Copier tout » | rouge deux fois sur deux au premier passage (16 h 41), **vert au second essai** au passage du balayage (16 h 47) |
| `icone-i-sans-infobulle-du-conteneur` › s'attarder… sur le texte du titre, si | **rouge**, deux passages, deux fois sur deux |
| `materiel-aide-accompagnement` › les bulles… (ligne 83) | **rouge**, deux passages, deux fois sur deux |

## Q2. « Copier tout » : la mesure demandée (WebKit, 1180 × 820, au doigt)

Copie temporaire du banc, instrumentée, jouée puis retirée (rien n'est resté au dépôt).

- Le bouton `.eval-retro-pied .btn-copier-tout` est à 835-865 px, sous la fenêtre de 820 px ; la palette `#travaux-palette-eval-retro` (position `absolute`) va de 255 à 955 px ; le document fait 1 012 px, défilement maximal 192 px.
- `scrollIntoView({ block: 'nearest' })` du banc amène la page à y = 45 : bouton à 790-820, point du toucher (1097, 805), et `elementFromPoint` y rend bien le bouton.
- **De 15 à 35 ms plus tard, la page est à y = 192 sans aucun appel de l'application** : `window.scrollTo`, `scrollBy`, `scroll`, `Element.scrollIntoView`, `focus` et le setter `scrollTop` étaient enveloppés, zéro appel. Un simple `window.scrollTo(0, 45)` finit lui aussi à 192 en 35 ms environ. `overflow-anchor` : `auto` sur `html` et `body`.
- Toucher raté (1 essai instrumenté sur 2) : `pointerdown` et `touchstart` → `div.palette-flottante-contenu`, `click` → `#travaux-canvas-container` ; le bouton est alors à 643-673 px. **Aucun `click` n'atteint `.btn-copier-tout`.**
- Toucher réussi (quand il part avant le second mouvement) : toute la suite d'événements arrive sur le bouton, la copie est faite. Un `.click()` direct copie aussi.

**Le banc n'a pas été retouché.** Le geste rate, mais parce que la page file seule de 45 à 192 px après un défilement : ce mouvement se voit à l'écran, ce n'est pas une imprécision de mesure sans effet visible (règle 18, cas 2). La retouche possible, si le mouvement est jugé sans conséquence : dans `toucher`, attendre deux images de suite au même `scrollY` avant de lire le rectangle.

## Q3. Les deux bancs d'infobulles, remesurés sur `cde3f2f05`

Inchangés, mêmes chiffres qu'au § P3. (A) `icone-i` : y = 636 au survol, puis `entete-compacte`, y = 668, le titre passe de 188-211 à 154-177 px sous la souris immobile ; le correctif `c4dd79619` ne change pas cette mesure. (B) `materiel-aide` : la bulle de « Rattacher » reste visible après le clic sur « Couper » (y = 216, `entete-compacte`) et survit à la souris en (0, 0).

**Lecture** (inférence) : les trois rouges ont un point commun, la page qui bouge seule juste après un défilement (636 → 668, 45 → 192). Une seule cause est possible.

## Q4. Balayage : 183 / 184

Les 44 bancs restants joués, plus les trois bancs du § Q1. Non joué : `nous-faisons-evaluer-2026-11-20`, placé en dernier ; la garde de mémoire l'a refusé (52 % après `je-regarde-commentaires`, 83 → 64 %, et `je-regarde-lire-ta-classe`, 64 → 52 %).

Sur les 183 bancs (88 résultats d'`efbf12c01`, hors parcours ; le reste de `04a83d160` et `cde3f2f05`) : **2 essais rouges hors base** (§ Q1), 15 rouges connus de la base, 20 verts au second essai hors base.

Rouges connus joués dans cette passe : `parcours-8-commentaires` (1), `pied-de-page-et-assistance-2026-11-10` (4, #1354), `je-regarde-commentaires` (2), `je-regarde-lire-ta-classe` (2).

## Q5. Verdict, délégation, mise en ligne

Verdict complet **non lancé** : deux rouges hors base, verts sur `main` (mesurés à 12 h 57 et 14 h 25), qui ne relèvent pas de la règle 18. Aucun cas de délégation traité. `origin/main` = `3aa94b7f7`, inchangé. Demandes n° 144 à 146 ouvertes.

---

# Expérience de 17 h 20 : qui fait bouger la page après un défilement (consigne de Grégoire, rien n'est corrigé)

WebKit, Mac, mémoire libre 54 % (stable pendant toute l'expérience). Code de `cde3f2f05` (arbre à `d71938e36`, le rapport seul en plus) ; `51a1e304f` dans un arbre détaché `../labo-codex-1.276.0-sans-entete`. Scripts hors dépôt : `poser-mesure.py`, `mesure-icone.mjs` (dossier du verdict).

## E1. Scène de « Copier tout » : `ouvrir()` du banc, 1180 × 820, au doigt, puis `window.scrollTo(0, 45)`, `scrollY` à chaque image pendant 400 ms (25 images)

| Condition | `overflow-x` html/body | `overflow-anchor` | En-tête | Essai 1 | Essai 2 |
|---|---|---|---|---|---|
| (a) `cde3f2f05` | clip / clip | auto | relative | 45 à 13 ms, **192 à 39 ms** | 45 à 11 ms, **192 à 38 ms** |
| (b) `51a1e304f`, sans l'en-tête resserré | hidden / hidden | auto | sticky | 45, reste à 45 | 45, reste à 45 |
| (c) `cde3f2f05` + `overflow-anchor: none` | clip / clip | none | relative | 45, reste à 45 | 45, reste à 45 |
| (d) `cde3f2f05` + `overflow-x: hidden !important` | hidden / hidden | auto | relative | 45 à 11 ms, **192 à 25 ms** | 45 à 1 ms, **192 à 20 ms** |

Dans les quatre conditions : document de 1 012 px, défilement maximal 192 px, `entete-compacte` absent, hauteur du document inchangée après.

## E2. `icone-i` : la suite de gestes du banc (horloge tenue, survol de l'icône, 800 ms d'horloge, survol du titre), 1180 × 820

Au survol du titre, la page va chaque fois à y = 636, titre à 188 px. Ensuite :

| Condition | Essai 1 | Essai 2 |
|---|---|---|
| (a) `cde3f2f05` | à 180 ms : `entete-compacte`, **y = 668, titre à 154 px**, le titre perd la souris, **pas de bulle** | à 150 ms : `entete-compacte`, y reste 636, titre à 186 px, **bulle visible** |
| (c) + `overflow-anchor: none` | `entete-compacte` à 150 ms, y reste 636, titre à 186 px, **bulle visible** | idem (180 ms), **bulle visible** |
| (d) + `overflow-x: hidden !important` | à 180 ms : **y = 668, titre à 154 px**, **pas de bulle** ; l'en-tête ne colle plus (son bas à −552 px) | idem, **pas de bulle** |

## E3. Ce que ça dit

**Faits** : le second mouvement (45 → 192 ; 636 → 668) disparaît avec `overflow-anchor: none`, quatre essais sur quatre, et n'existe pas sur `51a1e304f`. `overflow-x: hidden` ne l'empêche pas et défait le collage de l'en-tête. En (a), le saut d'`icone-i` n'arrive qu'une fois sur deux dans cette expérience ; au banc il a été rouge deux fois sur deux, à chaque passage.
**Inférence** : c'est l'ancrage du défilement de WebKit qui pousse la page, et il s'est mis à agir quand `overflow-x` est passé de `hidden` à `clip` avec l'en-tête resserré. Sur la scène de « Copier tout », l'en-tête n'est ni collant ni resserré quand la page file : la règle de `c4dd79619` (« ce qui colle n'est jamais l'ancre ») ne peut pas la couvrir.
**Non mesuré** : `materiel-aide` dans ces conditions.

---

# Passe de 17 h 39 : sommet `968e3e94c` — verdict lancé, ARRÊTÉ sur un rouge hors base (`planif-menu-vue`, « glisser »), rien n'est parti

Écrit vers 18 h 45, sur la consigne de Grégoire (17 h 35). Mac redémarré à 17 h 34, charge sous 6 à 17 h 39, mémoire 88 %. Vitest : 14 507 / 14 507.

## V1. Les bancs demandés, sur `968e3e94c` (correctif `8102a0cdb` : aucun ancrage du défilement sur la page)

| Banc | Résultat |
|---|---|
| `icone-i-sans-infobulle-du-conteneur` | **vert**, 6 / 6 |
| `palette-retroaction-compacte` (« Copier tout ») | **vert** (21 verts ; « décocher Contexte » vert au second essai) |
| `nous-faisons-evaluer-2026-11-20`, seul | **vert**, 5 / 5 en 132 s, mémoire 86 → 88 % |
| `materiel-aide-accompagnement` | premier passage (17 h 41) : **rouge deux fois sur deux**, ligne 61, le premier survol (« Mène à Grilles… ») n'ouvre pas sa bulle. Rejoué ensuite 8 fois : 8 verts. Sur `main` : 7 / 7. Le défaut du clic sur « Couper » est réglé (mesuré : la bulle se ferme 4 ms après le clic, comme sur `main`). |

Supposition de la session, dite à Grégoire à 17 h 55 : le premier rouge de `materiel-aide` est un accident de passage (sept minutes après le redémarrage), et « c'est vert » est rempli. Le balayage est alors complet : **184 / 184**. L'arbre `../labo-codex-1.276.0-sans-entete` est retiré.

## V2. Verdict complet (`pas.sh`, 20 morceaux par demies, au premier plan), lancé à 17 h 47

| Demi-morceau | Durée | Mémoire | Résultat |
|---|---|---|---|
| 1a | 346 s | 88 → 84 % | vert |
| 1b | 235 s | 86 → 84 % | vert |
| 2a | 349 s | 84 → 84 % | 1 rouge connu de la base (`groupe-nomme-son-cours-872b`) |
| 2b | coupé à 8 min par le chien de garde | 84 → 65 % | sans rapport ; contient `je-regarde-commentaires` (19 points de mémoire) et `planif-menu-vue` |
| 3a, 3b, 4a, 4b, 5a | 118 à 308 s | 65 → 62 % | rouges connus seulement |
| 5b | 318 s | 62 → **51 %** | rouges connus seulement ; **la garde arrête la suite** |

Neuf demi-morceaux reçus sur 40 : 5 rouges connus de la base, **aucun rouge hors base**, 9 verts au second essai hors base (`un-mot-pour-ton-etudiant`, `exports-2026-12-01`, `presences-lot-d-enregistrement`, `parcours-fleches-2026-11-10`, `palette-evaluation-compacte`, `copie-demo-bibliotheque-31-oct`, `palette-evaluation-un-defilement-1214`, `planif-palette-compacte`, `tampons-masques-bibliotheque-1216`). Après la découverte du § V3, le verdict a continué comme relevé des rouges, les demi-morceaux gourmands en mémoire gardés pour la fin (6b, 7b, 8a, 8b, 9a, 11a, 16b, 2b). Restent 30 demi-morceaux et le 2b.

## V3. Le rouge hors base : `planif-menu-vue` › raccourci « glisser » (Alignement)

Le banc tournait quand le 2b a été coupé. Joué seul : 93 s, 19 essais verts, **« glisser » rouge deux fois sur deux**. Ligne 307 : après `glisserParLaPrise(page, 'mv_l', 120, 0)`, le cadre de la leçon n'a pas bougé (`x` = 498, attendu plus de 558). La première moitié de l'essai (un bloc seul, `mv_c`) passe.

| Sommet | « glisser » |
|---|---|
| `main` (`e16c6c335`) | vert 3 / 3 |
| `51a1e304f` (lots A à C, sans l'en-tête resserré) | vert 2 / 2 |
| `cde3f2f05` (avant le correctif de l'ancrage) | rouge 2 / 2 |
| `968e3e94c` | rouge 3 / 3, plus 2 / 2 au passage du banc entier |

**Fait** : le rouge arrive entre `51a1e304f` et `cde3f2f05`, donc avec l'en-tête resserré et ses correctifs, pas avec `8102a0cdb`. **Inférence, non mesurée** : le banc amène la leçon en haut de la fenêtre (`teleporter(page, 'mv_l', 300, 10)`, « le haut de la zone en haut de la fenêtre ») ; les bandes collées couvriraient alors la prise. Aucune retouche : point d'attention (b) du mandat.

**Le balayage ne pouvait pas le voir** : les bancs `planif-*` ne portent aucun des noms de la liste du mandat (seuls `planif-barre-lot3`, `planif-palette-compacte` et `planif-pastille-evaluation-965` y entraient, par `barre`, `palette`, `evalu`).

## V4. Délégation, mise en ligne

Aucun cas de règle 18 traité, aucun banc retouché. **Rien n'est parti** : `origin/main` = `3aa94b7f7`. Demandes n° 144 à 146 ouvertes. Ce rapport, une fois commité, change le sommet : l'état du verdict de `968e3e94c` ne se reprend pas, ce qui est sans perte puisqu'un correctif est dû.

## V5. Pour le prochain passage

1. Ajouter `planif` aux noms du balayage (règle 17) pour cette version.
2. Le 2b dépasse le chien de garde de 8 min (`je-regarde-commentaires` 170 s, `planif-menu-vue` 93 s, dix autres bancs) : le jouer par la commande directe.
3. Un verdict complet ne tient pas d'un redémarrage à l'autre aujourd'hui : de 88 % à 51 % en dix demi-morceaux, dont 19 points pour le seul 2b et 11 pour le 5b.

---

# Passe de 18 h 50 : sommet `a62490192` — verdict complet JOUÉ, code 1 : un rouge hors base dû à la version (`chaines-etapes-1149-lot-3b`), un autre aussi rouge sur `main` ; rien n'est parti

Écrit à 21 h 35, sur la consigne de Grégoire (18 h 49 : « lance le verdict sur a62490192, en ligne si vert »). Mac redémarré, charge sous 6 à 18 h 57, mémoire 86 %. Vitest : 14 507 / 14 507.

## W1. Le verdict (`pas.sh` et commande directe, 20 morceaux par demies, de 18 h 57 à 21 h 31)

40 demi-morceaux reçus sur 40, **sans redémarrage** : la mémoire est restée entre 83 et 86 % du début à la fin (contre 88 → 51 % à la passe précédente ; écart non expliqué). Jugement : **code 1** — 2 205 essais, 2 154 verts, 26 verts au second essai, **25 rouges dont 23 connus de la base**, 67 sautés. Deux « réparées » (connues rouges, vertes ici) : `carte-aide-materiel-2026-11-13` I1 et `nous-faisons-evaluer` 1180 × 820.

`planif-menu-vue` et `materiel-aide-accompagnement` : verts. Écart au « tout au premier plan » : le 11a (636 s) a dépassé les 600 s d'un appel et a fini hors de l'appel ; attendu sans rien lancer d'autre, mémoire stable.

## W2. Rouge hors base nº 1, dû à la version : `chaines-etapes-1149-lot-3b` › « Pratiques : sommative… », ligne 359

Rouge 2 / 2 au verdict, 2 / 2 rejoué seul ; **vert sur `main`**. Après un clic sur l'étape « Groupe-cours » de la chaîne d'une pratique, le bouton « Appliquer au cours actif » doit tenir à l'écran (fenêtre de 900 px).

| | `scrollY` | bouton (haut – bas) | en-tête resserré |
|---|---|---|---|
| `main` | 1007 (le bas du document, 1907 − 900) | 843 – 880 | absent |
| `a62490192` | 975 | 875 – **912** | actif, `basDuHaut()` = 156 |

**Fait** : la page s'arrête 32 px plus tôt, les 12 derniers pixels du bouton passent sous le bord. **Inférence, non lue dans le code** : le défilement vers l'étape réserve désormais la place des bandes collées. Ce n'est pas un banc qui se trompe (le bouton est réellement coupé) : règle 18 cas 3, aucune retouche.

## W3. Rouge hors base nº 2, aussi rouge sur `main` : `tampons-masques-bibliotheque-1216` › « un tampon de catégorie masquée ou inconnue ne sort pas à l'enregistrement », ligne 234

Rouge 2 / 2 au verdict (vert au second essai à la passe précédente). Rejoué 4 fois : **branche 4 rouges, `main` 3 rouges sur 4**, même échec (`custom-cache` et `custom-visible` restent à côté de `custom-inconnu`). Règle 18 cas 1 : il relève de la base, comme intermittent. Non inscrit par la session : l'inscription change le sommet et le rouge du § W2 retient de toute façon la mise en ligne.

## W4. Verts au second essai, hors base (26, dont 3 intermittents de la base)

`exports-2026-12-01`, `presences-lot-d-enregistrement`, `je-regarde-cours-2026-11-19`, `parcours-fleches-2026-11-10`, `copie-demo-bibliotheque-31-oct`, `entree-demo-2026-11-30` (3), `evaluer-868-avec-ou-sans-copie`, `texte-troue-reperes-enonces`, `lot4-gabarit-algo-cartes`, `critere-algorithmique-dit-vrai`, `ortho-menu-vue-orthopedagogie` (2), `statut-incomplet-travail-en-cours`, `parcours-5-monter-ton-cours-2026-11-09`, `palette-evaluation-un-defilement-1214`, `planif-palette-compacte`, `palette-retroaction-compacte` (« décocher Contexte »), `etats-vides-preparer-copies`, `materiel-dissection-2b`, `registre-longitudinal-915`, `aide-exporter-archiver-893`, `evaluation-lot-2026-11-27`. Aucun n'a été rejoué sur `main`.

## W5. État

**Rien n'est parti** : `origin/main` = `3aa94b7f7`. Aucun banc retouché, aucune inscription à la base. Demandes n° 144 à 146 ouvertes. Pour la prochaine passe : régler le § W2 (code ou banc, à trancher), inscrire le § W3 à la base ; le verdict se rejoue alors de zéro (2 h 35 ce soir).

---

# Passe de 21 h 45 : après `82d34c770` (le défilement ne remonte plus de 32 px), verdict complet relancé de zéro

- `82d34c770` reçu du nuage pendant l'écriture du § W. Rejoués sur `163da356a` : `chaines-etapes-1149-lot-3b`, `icone-i`, `planif-menu-vue` : **49 verts sur 49**. Le § W2 est réglé.
- § W3, règle 18 cas 1 : « un tampon de catégorie masquée ou inconnue ne sort pas à l'enregistrement » inscrit aux intermittentes de `scripts/playwright-baseline.json` (`_note20261215`), dans le commit de ce paragraphe. Vitest après l'inscription : 14 507 / 14 507.
- Le verdict complet se rejoue sur le sommet de ce commit. La mise en ligne n'est pas faite par la session sans un mot de Grégoire : son feu vert de 18 h 49 nommait `a62490192`.

---

# FINAL, 16 déc., 0 h 35 : verdict complet VERT sur `052e8ef40`, la 1.276.0 est sur `main` et en ligne

## Z1. Verdict (de 21 h 42 à 0 h 20, 40 demi-morceaux sur 40, sans redémarrage)

Jugement : **code 0** — 2 205 essais, 2 159 verts, 23 verts au second essai, 23 rouges **tous connus de la base**, 0 nouveau, 67 sautés. Mémoire : 85 % au départ, 71 % au plus bas (12b), remontée seule à 81 % au 13a, 79 % à la fin. Vitest avant le verdict : 14 507 / 14 507.

Écart au « tout au premier plan » : le 11a (620 s) a de nouveau fini hors de son appel ; attendu sans rien lancer d'autre.

Verts au second essai (23) : `aide-exporter-archiver-893`, `carte-aide-materiel-2026-11-13` (I4), `comptes-erreurs-stock-1142`, `copie-demo-bibliotheque-31-oct`, `descripteurs-niveaux-grille`, `entree-demo-2026-11-30` (4), `etats-vides-preparer-copies`, `evaluation-lot-2026-11-27`, `evaluer-868-avec-ou-sans-copie`, `exports-2026-12-01`, `palette-evaluation-un-defilement-1214`, `parcours-5-monter-ton-cours-2026-11-09` (capture 25), `parcours-fleches-2026-11-10`, `presences-lot-d-enregistrement`, `registre-longitudinal-915`, `statut-incomplet-travail-en-cours`, `tampons-masques-bibliotheque-1216`, `texte-troue-reperes-enonces`, `un-mot-pour-ton-etudiant`, `vue-simple`. Aucun n'a été rejoué sur `main`.

## Z2. Délégation (règle 18)

- Cas 1, par la session : `tampons-masques-bibliotheque-1216` aux intermittentes (§ W3).
- Cas 2, dans le nuage : les largeurs de `palette-retroaction-compacte`, quatre bancs `planif-*`.
- Cas 3, deux arrêts : `planif-menu-vue` « glisser » (§ V3) et `chaines-etapes-1149-lot-3b` (§ W2), le second réglé dans le code par `82d34c770`.

## Z3. Mise en ligne

Feu vert de Grégoire sur `052e8ef40`. `git push origin HEAD:main` : `3aa94b7f7..052e8ef40`, avance rapide. Netlify : déploiement `6b221f2fd1cc4467d79c7b7e`, production, `commit_ref` `052e8ef40`, prêt à 0 h 19. `version.json` servi au permalien : `{"build":"1215-2037","beta":"1.276.0"}`. Comparés au commit, identiques : `version.json`, `version.js`, `index.html`, `styles.css`, `js/entete-compacte.js`, `js/changelog-data.js`, `js/main.js`.
