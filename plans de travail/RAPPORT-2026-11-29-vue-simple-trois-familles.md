# RAPPORT — La vue simple présente les trois familles de pratiques (29 nov. 2026)

**Dernier relais.** Branche `claude/trois-familles-vue-simple-sa5an9`, partie de `main` à `5f8d4b19` (la 1.261.0).
Consigne de Cowork du 29 nov. (8 h 58), amendements de 9 h 16 (texte 11, texte 6 bis) et de 9 h 22 (texte 29), réponses
de Grégoire à l'arrêt de la mesure b (9 h 58, relayées à 10 h 00). **Fait** : l'écran des familles, l'écran de
l'alternative, l'écran de l'hybride, les deux lignes qui disent la famille déduite, les bancs. **Pas fait, par
consigne** : fusion vers `main`, bump, changelog. **Verdict WebKit** : aucun (session du nuage, Chromium seulement).
**Reste à Grégoire** : relire les deux textes que j'ai posés (§ 4), la ligne « Modèle » (§ 5), les six trouvailles
(§ 9), et faire les gestes du § 10 sur l'iPad.

Fichiers d'application touchés : `js/vue-simple.js`, `js/vue-simple-donnees.js`, `css/vue-simple.css`, et **trois
jetons anti-cache dans `index.html`** (accord de Grégoire, 29 nov., 10 h 50, pour ces trois lignes seulement) : le
hook pre-commit #547 et la sentinelle anti-cache refusent un fichier modifié servi sous son ancienne adresse. Valeurs :
`css/vue-simple.css?v=20261128a`, `js/vue-simple-donnees.js?v=20261128b`, `js/vue-simple.js?v=20261128c`. Elles sont
datées du 28 et non du 29 : la sentinelle exige le jour du build (`version.json`, `1128-1351`), et `version.json` n'est
pas touché. Rien d'autre ne change dans `index.html` : l'onglet lit son mot dans `MOTS.nav.pratique` (`data-vs-mot`).

---

## 1. Les mesures prises avant d'écrire

### a. Quand l'écran « Pratique » montrait les trois cartes de modèle

Un seul état : **un groupe actif qui n'a pas de pratique** (`_famille(groupe) === null`, donc `groupe.pratiqueId` vide),
hors du champ des cibles de « Par standards ». On y arrive de deux façons : le groupe n'a jamais choisi, ou « Changer de
modèle » vient de lui retirer sa pratique (offert tant que le groupe n'a aucune production). L'écran des familles
remplace les cartes dans cet état, et seulement là. Sans groupe, avec une pratique d'une autre famille, ou avec une
pratique choisie, l'écran montre ce qu'il montrait.

### b. Le nom de la pratique installée — l'arrêt, puis les réponses

Mesuré : `choisirModele` donnait à la pratique le titre de la carte choisie. « Choisir l'hybride » aurait donc installé
une pratique nommée « Cumulative par niveaux ». **Arrêt rapporté**, levé par les réponses de 9 h 58 :

| Bouton | Nom de la pratique (`pratique.nom`) | Où ce nom se lit |
|---|---|---|
| « Choisir la cumulative » | « Cumulative par niveaux » | ligne « Modèle » du réglage, liste des pratiques et bibliothèque de la vue étendue |
| « Choisir l'hybride » | « Hybride par niveaux » | les mêmes endroits |
| « Choisir les spécifications » | « Par spécifications » (inchangé) | les mêmes endroits |
| « Choisir ce modèle » (par standards) | « Par standards » (inchangé) | les mêmes endroits |

« Par niveaux » ne paraît pas à l'écran des familles : les deux noms vivent dans `MOTS.nomsParNiveaux`, hors des textes
de l'écran. Les deux pratiques gardent le même modèle d'origine (`inspireDe.sourceId : 'STD-n-meilleurs'`).

### c. Réinscrire un résultat sur une production déjà notée (rien de changé)

Le premier résultat est **remplacé en place**. `appliquerSaisie` (`js/tableau-notation-donnees.js`) retrouve la copie de
la case et réécrit ses champs dans la même évaluation (même identifiant), avec une `dateModification`. Le premier
résultat n'est ni gardé à côté, ni tracé : aucune copie archivée, aucun `remplaceeParId`. Seul « Annuler », pour le
dernier geste du tableau, le rend. Vider la case retire l'évaluation. Une copie évaluée avec une grille (vue étendue)
n'est pas modifiable depuis le tableau.

⮕ Conséquence pour l'écran de l'hybride : « J'offre une possibilité de reprise » déclare une reprise, mais la vue
simple ne garde aucune trace du résultat d'avant la reprise. Ce n'est pas changé ; c'est dit ici pour la relecture.

### d. Parcours assistés et bancs qui visaient les cartes de modèle ou les anciens mots

**Parcours assistés : aucun.** Aucune bulle ne vise la vue simple (`grep` de `VueSimple`, `simple-pratique`,
`vs-etape`, `section-simple` dans `js/parcours*.js` et `js/assist*.js` : zéro résultat). « Ta pratique de notation », à
l'étape 1 du parcours 3, est une bulle de la vue étendue : elle n'est pas touchée et ne contredit rien.

**Bancs retouchés** (chacun porte un commentaire « ↻ 29 nov. 2026 » qui dit pourquoi) :

| Banc | Ce qui visait l'ancien écran | Retouche |
|---|---|---|
| `tests/integration/vue-simple.spec.js` | l'aide `choisirLeModele`, 3 clics sur « Par standards », 4 comptes de 3 cartes, le double clic, l'onglet « Pratique », l'état de l'accueil, le texte de la carte 2 | le chemin passe par la famille ; l'onglet, l'état et le texte sont ceux du 29 nov. |
| `tests/integration/niveau-sans-seuils.spec.js` | un clic sur la carte du modèle par niveaux | « Choisir la cumulative » |
| `tests/integration/par-standards-a-l-essai.spec.js` | trois cartes, dont celle de « Par standards » | deux cartes, après « Choisir l'alternative » |
| `tests/integration/vue-simple-modeles-actuels-epingles.spec.js` et sa référence | les cinq écrans épinglés | voir § 7 : trois écrans reportés, deux identiques |
| `tests/unit/sentinelle-par-standards-vue-simple.test.js` (V2) | les deux cartes « d'avant, mot pour mot » | les deux cartes de la famille alternative |
| `tests/unit/sentinelle-familles-cum-hyb-2026-11-27.test.js` (B) | le titre de la carte et le texte de la carte 2 | le nom rangé (`nomsParNiveaux`) ; l'ancien texte a quitté le fichier |
| `tests/unit/sentinelle-renommage-selection-productions.test.js` | V1 (carte 2), V3 et V4 (titre et bouton de la carte du modèle) | V1 remplacé ; V3 lu au nom rangé ; V4 parti avec la carte |
| `tests/unit/sentinelle-familles-par-reglages-2026-11-28.test.js` (D, E) | V1 et V7 lus à leur source ; « aucun écran ne compare la famille déduite » | V1 et V7 partis le 29 nov. ; **une comparaison déclarée**, voir § 6 |

Les fichiers de textes validés des 20, 21, 22, 27 et 28 nov. ne sont pas modifiés.

**Aucun banc de note n'a été retouché** : tous sont verts tels quels.

### e. La largeur de la barre avec « Pratique de notation » (Chromium)

| Largeur | Avant (« Pratique ») | Après (« Pratique de notation ») |
|---|---|---|
| 1180 px | barre de 420 px, une rangée | barre de 506 px, une rangée, 88 px libres avant « Sauvegarder » |
| 820 px | barre de 380 px, une rangée | barre de 466 px, une rangée ; **6 px** mesurés entre « Note finale » et « Sauvegarder » ; côté logo, l'écart est du même ordre à la capture (non mesuré) |
| 390 px (téléphone) | la barre passe sur une seconde rangée et défile de côté : 380 px de boutons pour 348 px visibles, « Note finale » coupé | même rangée, **466 px de boutons pour 348 px visibles** : « Résultats » est coupé et « Note finale » est hors de l'écran tant qu'on ne fait pas défiler la barre |

À 820 px la barre tient, sans marge. Sur un téléphone, deux onglets ne se voient plus sans défiler ; avant le lot, un
seul était coupé. Rien n'est corrigé : la barre vit dans `styles.css` et `index.html`, hors du lot. Voir § 9, trouvaille 5.

### f. Les trois textes qui nomment les modèles (laissés tels quels)

| Texte | Mots | Contredit-il l'écran neuf ? |
|---|---|---|
| `groupeMotAutres` | « Un groupe dont la pratique n'est ni par standards, ni par spécifications, ni par niveaux (cumulative ou hybride) se suit en vue étendue. » | **Oui, dans un cas.** Il paraît sous le sélecteur de groupe quand un groupe du trimestre a une pratique d'une autre famille. Le sélecteur est aussi à l'écran des familles : « par niveaux » peut donc s'y lire, contre la règle (d). |
| `pratiqueAutre` | « La pratique de ce groupe n'est ni par standards, ni par spécifications, ni par niveaux (cumulative ou hybride) : elle se règle en vue étendue. » | Non : il ne paraît qu'à la place de l'écran des familles, jamais avec lui. Il parle de « par niveaux », un mot que l'écran des familles ne dit pas. |
| `tableau.autreFamille` | « Le tableau sert aux pratiques par standards, par spécifications et par niveaux (cumulatives ou hybrides). La pratique de ce groupe se suit en vue étendue. » | Non : écrans Résultats et Note finale. |

---

## 2. Ce que fait chaque bouton, et ce qu'il écrit

| Geste | Écrit | Détail |
|---|---|---|
| « Choisir la cumulative » | une échelle (« Mes niveaux »), une pratique, l'assignation au groupe | **exactement ce que le modèle installait avant le lot** : `methodeSelection : 'tous'`, `jetons : { actif : false }`, nom « Cumulative par niveaux ». Le banc compare la pratique écrite, champ pour champ, à celle d'avant. |
| « Choisir l'hybride » | **rien** | ouvre l'écran de l'hybride |
| « Choisir l'alternative » | **rien** | ouvre l'écran des deux pratiques |
| « Revenir aux trois familles de pratiques » | **rien** | le brouillon de l'hybride est abandonné |
| « Créer ma pratique hybride » | une échelle, une pratique, l'assignation | le même modèle, nom « Hybride par niveaux », la sélection choisie ; si la case est cochée, la reprise déclarée |
| « Choisir les spécifications », « Choisir ce modèle » | ce qu'ils écrivaient | chemins inchangés |

**La sélection de l'hybride** : « Tous les résultats comptent » → `tous` ; « les plus récents » → `recents` ; « les
meilleurs » → `meilleurs`, avec le nombre du champ « Nombre de productions retenues » (départ : 7, le nombre du modèle).

**La reprise déclarée** (`blocRepriseDeclaree`, `js/vue-simple-donnees.js`) :

```js
configuration.jetons = { actif: true, delai: { nombre: 0 }, reprise: { nombre: 1, maxParProduction: 1, archiverOriginale: true }, repriseCiblee: { actif: false } }
```

**J'ai décidé seul de la forme et de la place de ce bloc ; voici ce que j'ai supposé.** La consigne demande « UN jeton
de reprise par étudiant·e, aucun jeton de délai ». Le bloc plat que le formulaire de la vue étendue écrit
(`lireBlocJetonsMat`) n'a qu'un seul nombre, qui sert au délai ET à la reprise : il ne sait pas dire « une reprise,
aucun délai ». J'ai donc écrit la forme imbriquée, à la place que le moteur lit en premier (`configuration.jetons`,
celle de l'assistant). Le refus de jetons hérité du modèle (`jetons : { actif : false }`) est retiré de cette pratique
pour qu'elle ne porte qu'une déclaration. Deux conséquences (la première lue dans le code, non jouée à l'écran ; la
seconde mesurée dans le navigateur) :

1. **Dans la fiche de la vue étendue, les champs des jetons de cette pratique sont inactifs**, avec la phrase existante
   « Les jetons de cette pratique ont été réglés à sa création : ce formulaire ne peut pas les modifier. » C'est le
   comportement existant pour tout bloc posé dans `configuration.jetons`. L'autre place possible (`pratique.jetons`,
   modifiable dans la fiche) aurait fait pire : au premier enregistrement d'un champ voisin, la fiche aurait réécrit le
   bloc à plat avec 2 jetons de délai et 2 de reprise, sans le dire.
2. Voir § 9, trouvaille 1 : un lecteur de la vue étendue lit « 0 jeton de délai » comme « 2 ».

**La règle de déduction n'est pas touchée.** Résultats lus par elle sur ce que chaque choix écrit :

| Choix à l'écran de l'hybride | Motif déduit | Famille |
|---|---|---|
| ni reprise ni sélection | tout compte | Cumulative → **création refusée**, texte 36 |
| reprise seule | reprise | Hybride |
| les plus récents, ou les meilleurs, sans reprise | retenu | Hybride |
| les plus récents, ou les meilleurs, avec reprise | retenu et reprise | Hybride |

**Le garde-fou du texte 36 ne porte pas de seconde règle** : l'écran bâtit la pratique que « Créer » écrirait, la
donne à `familleDeduiteDeLaPratique`, et montre la phrase quand la réponse n'est pas « Hybride ».

**La pratique libre** (réponse 1). `_pratiqueLibreDuModele` reprend une pratique née du même modèle qu'aucun groupe
n'emploie. Réglé ainsi, **sans jamais écrire dans une pratique existante** :
- « Choisir la cumulative » ne reprend qu'une pratique libre que la règle de déduction lit « Cumulative » ;
- « Créer ma pratique hybride » ne reprend qu'une pratique libre lue « Hybride » ET qui porte exactement la sélection,
  le nombre et la reprise choisis ; sinon une pratique neuve naît.
Conséquence assumée : quelqu'un qui change plusieurs fois de modèle avec des réglages différents accumule des pratiques
libres « Hybride par niveaux » au trimestre (elles se voient dans la bibliothèque de la vue étendue).

---

## 3. Les 37 textes posés

Tous sont dans `MOTS` (`js/vue-simple.js`), épinglés mot pour mot par `tests/unit/vue-simple-trois-familles.test.js`
(F). Apostrophe courbe partout.

⚠ **Typographie, un écart à la consigne.** La consigne demande des « espaces insécables devant "?" et ":" comme
ailleurs dans vue-simple.js ». Mesuré : le fichier n'en a aucune devant « ? » ni « : » ; sa seule espace insécable est
devant « % ». J'ai suivi le fichier : espaces ordinaires devant « ? » et « : », insécable devant « % » (texte 6 bis).

| N° | Où | Texte |
|---|---|---|
| 1 | onglet | Pratique de notation |
| 2 | accueil, carte 2, titre | Ta pratique de notation |
| 3 | accueil, carte 2, texte | Choisis comment ta note se construit : par cumul, par objectifs et seuils, ou entre les deux. Tu règles ensuite le modèle retenu. |
| 4 | accueil, carte 2, bouton | Choisir ma pratique |
| 5 | familles, titre | Comment veux-tu construire la note de ton cours ? |
| 6 | familles, phrase | Il existe trois familles de pratiques, donc trois façons de construire une note. Choisis la famille qui dit ce que ta note doit certifier. |
| 6 bis | familles, ligne du seuil | Dans les trois familles, la note finale est chiffrée, et le cours est réussi à partir de 60 %. |
| 7 | carte 1, étiquette et titre | Cumulative · Tu cumules tous les résultats |
| 8 | carte 1, accroche | C'est la notation habituelle. Chaque production donne des points, et tous ces points s'additionnent. |
| 9 | carte 1, « Ce qui compte » | Tous les résultats du trimestre, du premier au dernier, chacun selon sa pondération. |
| 10 | carte 1, « Reprise » | Aucune. Une fois inscrit, le résultat d'une production est définitif. |
| 11 | carte 1, « La note » (amendé) | Elle s'obtient par cumul de tous les résultats. |
| 12 | carte 1, bouton | Choisir la cumulative |
| 13 | carte 2, étiquette et titre | Hybride · Tu cumules, mais un résultat peut être repris |
| 14 | carte 2, accroche | Entre les deux. Tu cumules encore des points, mais le résultat d'une production n'est pas définitif. |
| 15 | carte 2, « Ce qui compte » | Tous les résultats, ou seulement ceux que ta règle retient : les plus récents, ou les meilleurs. |
| 16 | carte 2, « Reprise » | Au moins une possibilité. Après ta rétroaction, l'étudiant·e peut reprendre un travail et améliorer son résultat. |
| 17 | carte 2, « La note » | Elle s'obtient encore par cumul. Ta règle est la même pour tout le groupe, mais elle ne retient pas les mêmes résultats pour chacun. |
| 18 | carte 2, bouton | Choisir l'hybride |
| 19 | carte 3, étiquette et titre | Alternative · Tu fixes des objectifs et des seuils |
| 20 | carte 3, accroche | C'est l'inverse du cumul. Tu ne comptes plus des points : tu observes ce que l'étudiant·e démontre pour chaque objectif. |
| 21 | carte 3, « Ce qui compte » | Ce qui est démontré pour chaque objectif, peu importe le moment du trimestre où cela arrive. |
| 22 | carte 3, « Reprise » | Plusieurs possibilités. L'étudiant·e peut reprendre jusqu'à ce que le seuil soit atteint. |
| 23 | carte 3, « La note » | Elle ne s'obtient pas par cumul. Elle se construit d'après les seuils que l'étudiant·e a atteints. |
| 24 | carte 3, bouton | Choisir l'alternative |
| 25 | sous les trois cartes | Dans l'application, une production est tout ce que l'étudiant·e fait pour apprendre et que tu évalues : une rédaction, un calcul, une mesure sur le terrain, une manipulation en laboratoire ou une œuvre. |
| 26 | alternative, titre | Quelle pratique alternative veux-tu ? |
| 27 | alternative, phrase | La famille alternative offre ici deux pratiques. Les deux pratiques fixent des seuils, mais elles n'observent pas la même chose. |
| 28 | « Par spécifications » | Tu décris des tâches et les exigences de chaque tâche. Une tâche est acceptable quand elle respecte toutes ses exigences. Sinon, la tâche n'est pas encore acceptable. La note dépend du nombre de tâches acceptables, et l'étudiant·e peut choisir ses tâches d'après la note visée. |
| 29 | « Par standards » (amendé) | Tu écris les cibles d'apprentissage de ton cours. Pour chaque cible, tu situes l'étudiant·e sur une échelle de niveaux, de part et d'autre du seuil minimal de réussite. La note se construit d'après les niveaux que l'étudiant·e a démontrés pour chaque cible. |
| 30 | hybride, titre | Comment un résultat peut-il être révisé ? |
| 31 | hybride, phrase | Dans une pratique hybride, la note s'obtient encore par cumul, mais le résultat d'une production n'est pas définitif. Indique ce que tu offres à tes étudiant·es. |
| 32 | la case, et dessous | J'offre une possibilité de reprise · Après ta rétroaction, l'étudiant·e peut reprendre une production et améliorer son résultat. |
| 33 | choix 1 | Tous les résultats comptent |
| 34 | choix 2, et dessous | Je retiens les résultats les plus récents · Les premières productions servent à apprendre. Seules les dernières productions comptent dans la note. |
| 35 | choix 3, et dessous | Je retiens les meilleurs résultats · Pour chaque étudiant·e, seuls ses meilleurs résultats comptent dans la note. |
| 36 | case vide et choix 1 | Sans reprise et sans sélection, ta pratique est cumulative. |

Les intitulés fixes des trois lignes : « Ce qui compte », « Reprise », « La note ». Le champ du nombre, pour 34 et 35,
porte le mot existant « Nombre de productions retenues » (`regleNombre`). Les boutons de l'écran de l'alternative
gardent leurs mots : « Choisir les spécifications », « Choisir ce modèle ». La mention « À l'essai » de « Par
standards » vient de la même constante qu'avant.

**Vérifié** : « 60 » ne paraît dans aucune des trois cartes ; il paraît une fois, à la ligne du texte 6 bis. Le mot
« niveau » ne paraît dans aucun texte de l'écran des familles (sentinelle, et lecture de l'écran rendu).

**Textes retirés** (ils n'ont plus d'écran) : `pratiqueIntro` (« Choisis un modèle. Tu régleras ensuite la règle qui
construit la note. »), et la carte du modèle par niveaux (son texte « Chaque production reçoit un niveau… » et son
bouton « Choisir ce modèle »).

---

## 4. Les textes que j'ai posés moi-même — À RELIRE

| Où | Texte | Pourquoi ces mots |
|---|---|---|
| écran de l'hybride, le bouton qui crée | **Créer ma pratique hybride** | Le bouton nomme ce qu'il crée. « Créer ma pratique », le mot du bouton de « Par standards », aurait été plus court ; j'ai ajouté « hybride » pour suivre la règle (a). |
| écrans de l'alternative et de l'hybride, le retour | **Revenir aux trois familles de pratiques** | Le bouton nomme l'écran où il mène. |

Aucun autre texte neuf. La légende du groupe de choix, lue par les lecteurs d'écran seulement, reprend le texte 30.

---

## 5. La ligne « Modèle » et l'état de la carte 2 (réponse 2)

Les deux lisent la famille déduite par `familleDeduiteDeLaPratique` (le nom que rend le registre : « Cumulative » ou
« Hybride »), pour une pratique par niveaux. « Par spécifications » et « Par standards » montrent ce qu'elles
montraient. `familleDeLaPratique` de `js/vue-simple-donnees.js` n'est pas touchée : elle lit toujours le type, pour le
routage des écrans.

**Comment la ligne se lit** (le libellé « Modèle » n'a pas changé) :

| Pratique | Ligne « Modèle » | État de la carte 2 |
|---|---|---|
| née de « Choisir la cumulative » | Modèle Cumulative · Cumulative par niveaux | Cumulative |
| née de « Créer ma pratique hybride » | Modèle Hybride · Hybride par niveaux | Hybride |
| « Par spécifications » | Modèle Par spécifications | Par spécifications |
| « Par standards » | Modèle Par standards | Par standards |

⮕ À relire par Grégoire : le libellé « Modèle » est suivi d'un nom de FAMILLE, puis d'un nom de pratique.

### Ce que verra une personne déjà installée — avant, après

Rien n'est renommé, rien n'est écrit chez elle. Seules des lectures changent.

| Ce qu'elle a | Avant | Après |
|---|---|---|
| l'onglet | Pratique | Pratique de notation |
| l'accueil, carte 2 | « Ta pratique », « Choisis un modèle : … », « Choisir un modèle » | textes 2, 3 et 4 |
| pratique nommée « Cumulative par niveaux », règle « toutes » | Modèle Cumulative par niveaux ; état : Cumulative par niveaux | Modèle Cumulative · Cumulative par niveaux ; état : Cumulative |
| pratique nommée « Cumulative par niveaux », règle « N meilleures » ou « N dernières » | Modèle Cumulative par niveaux ; état : Cumulative par niveaux | **Modèle Hybride · Cumulative par niveaux** ; état : **Hybride** (voulu, réponse de 9 h 58) |
| pratique d'avant le 28 nov., nommée « Hybride », « Par sélection de productions » ou « Par standards » (type par niveaux), règle « toutes » | Modèle Cumulative par niveaux · *son nom* ; état : Cumulative par niveaux | Modèle Cumulative · *son nom* ; état : Cumulative |
| la même, règle « N meilleures » ou « N dernières », ou des jetons de reprise réglés en vue étendue | Modèle Cumulative par niveaux · *son nom* ; état : Cumulative par niveaux | Modèle Hybride · *son nom* ; état : Hybride |
| pratique « Par spécifications » ou « Par standards » (cibles) | inchangé | inchangé |
| groupe sans pratique, écran Pratique | trois cartes de modèle | l'écran des familles |
| groupe sans pratique, écrans Résultats et Note finale | bouton « Choisir un modèle » | bouton **« Choisir ma pratique »** (voir § 9, trouvaille 3) |
| badge, nom et note en vue étendue ; PDF et relevé de l'élève | — | **rien ne change** |

---

## 6. Une comparaison déclarée dans une sentinelle du 28 nov.

`sentinelle-familles-par-reglages-2026-11-28.test.js` (D) interdit à tout écran de comparer la famille déduite « pour
router, filtrer ou calculer ». Deux demandes de ce lot exigent de la lire : le garde-fou du texte 36, et la réponse 1
(« Choisir l'hybride ne doit pas réemployer une pratique libre que la règle de déduction lit Cumulative, ni
l'inverse »). J'ai mis **une seule comparaison, à une seule place** (`_familleQuiCumule`, `js/vue-simple.js`), et je
l'ai **déclarée** dans la sentinelle (le compte attendu passe de zéro à un, pour ce fichier, avec la ligne exacte
épinglée) plutôt que de la tourner pour échapper au motif. Elle sert à deux gardes de création ; elle ne route aucun
écran et ne calcule rien. ⮕ À confirmer par Cowork : c'est une sentinelle d'un autre lot.

---

## 7. Les bancs

**Vitest** (`cd tests && npx vitest run`) : **991 fichiers, 12 944 essais, tous verts.**

Banc neuf, `tests/unit/vue-simple-trois-familles.test.js` (27 essais). Il monte le VRAI écran, ses fonctions pures, le
vrai registre et le vrai lecteur des jetons, sur un magasin qui compte chaque écriture :
A. ce que chaque bouton installe (modèle, nom, sélection, bloc de jetons) et la famille déduite ensuite, cinq
combinaisons de l'hybride ; B. le garde-fou du texte 36 ; C. revenir sans créer n'écrit rien (magasin comparé octet
pour octet) ; D. la pratique libre, dans les deux sens ; E. la ligne « Modèle », pratiques neuves et déjà installées ;
F. les 37 textes, la sentinelle « niveau », « 60 » hors des cartes.

**Playwright, sous Chromium seulement** (`-c playwright.chromium.config.js`) :
- banc neuf `tests/integration/vue-simple-trois-familles.spec.js` : **5 sur 5** (la case et le choix activent le
  bouton ; le retour n'écrit rien ; trois cartes côte à côte à 1180 px, empilées à 820 px et à 390 px ; aucun
  débordement ; cibles de 44 px au moins ; la barre sur une rangée) ;
- les cinq bancs existants de la vue simple, base et tête : **voir § 7 bis**.

**Les écrans épinglés** (`vue-simple-modeles-actuels-epingles.spec.js`). La référence est WebKit et ne se reprend pas
ici. Sous Chromium, j'ai relevé la base (`5f8d4b19`) et la tête, puis reporté les seuls écarts :
- écran « choix » : en entier (c'est l'écran des familles) ;
- écran « pratique » du modèle par niveaux : un fragment, la ligne « Modèle » ; celui des spécifications : identique ;
- écran « accueil » : le titre, le texte et le bouton de la carte 2, et l'état « Cumulative » ;
- **écrans « note » et « resultats » des deux modèles : identiques sur la base et sur la tête.**
Après report, la référence WebKit et le relevé Chromium de la tête sont égaux pour les trois écrans changés.

### 7 bis. Les cinq bancs existants, base et tête (Chromium)

`vue-simple.spec.js`, `niveau-sans-seuils.spec.js`, `par-standards-a-l-essai.spec.js`,
`vue-simple-modeles-actuels-epingles.spec.js`, `menu-demo-2026-11-16.spec.js` : 75 essais.

| Arbre | Verts | Rouges |
|---|---|---|
| base (`5f8d4b19`, bancs d'origine) | 73 | 2 : les deux essais des écrans épinglés |
| tête (bancs retouchés) | 72, puis 73 | 3, puis 2 : les deux mêmes, et un essai que j'ai corrigé puis rejoué vert |

- **Les deux essais des écrans épinglés sont rouges sur la base comme sur la tête** : leur référence est WebKit, et
  l'écran « resultats » y diffère sous Chromium avant mon lot (c'est écrit au journal du banc depuis le 22 nov.). Leur
  verdict est celui du Mac. Ce que j'ai pu établir ici est au-dessus : relevés Chromium de la base et de la tête
  comparés écran par écran.
- **Le troisième rouge était une attente fausse de ma retouche**, pas un défaut de l'écran. Dans « le parcours d'un
  nouvel arrivant », la règle est réglée sur « N meilleures » avant le retour à l'accueil : l'état de la carte 2 est
  donc « Hybride », pas « Cumulative ». C'est le cas voulu par la réponse 2 (une pratique nommée « Cumulative par
  niveaux » qui retient les meilleures se lit « Hybride »). Attente corrigée, essai rejoué seul : vert.

### Ce qui n'a pas pu être joué sous WebKit

**Tout.** Le conteneur n'a pas WebKit. Aucun essai Playwright de ce lot n'a de verdict Safari ni iPad : les 5 essais
neufs, les bancs retouchés et la référence épinglée attendent le Mac. Les risques propres à Safari que je n'ai pas pu
voir : la hauteur des trois cartes côte à côte (grille CSS), l'alignement des explications sous les choix, la case à
cocher et les boutons radio au doigt, et la barre à 820 px (6 px de marge mesurés sous Chromium : une police rendue un
peu plus large la ferait toucher le logo ou « Sauvegarder »).

---

## 8. La preuve des break-tests

Neuf sabotages, joués un à un sur le code, chacun défait ensuite (les deux fichiers comparés octet pour octet à leur
copie d'avant). Banc : `tests/unit/vue-simple-trois-familles.test.js`.

| Sabotage | Essais rouges |
|---|---|
| **S1. « Créer ma pratique hybride » ne pose ni sélection ni reprise : la pratique installée est lue « Cumulative »** (le break-test de la consigne) | **11** : les cinq cas de A (`expected { cle: 'sommative', … } to match { cle: 'standards', nom: 'Hybride' }`), la reprise lue par le moteur, B, D (3), E |
| S2. le garde-fou du texte 36 ne lit plus la règle de déduction | 2 (B : la phrase et le bouton ; « Créer » écrit) |
| S3. « Créer ma pratique hybride » ne filtre plus la pratique libre | 2 (D) |
| S4. « Choisir la cumulative » ne filtre plus la pratique libre | 1 (D) |
| S5. le mot « niveau » dans une carte de famille | 2 (F : le texte, la sentinelle) |
| S6. le choix d'une famille écrit avant « Créer » | 6 (A, B, C × 3, D) |
| S7. la ligne « Modèle » relit le titre par type | 2 (E) |
| S8. l'ancien texte 11 (« 60 % » dans la carte « Cumulative ») | 2 (F) |
| S9. la reprise déclarée offre aussi un jeton de délai | 4 (A) |

Après restauration : 27 sur 27.

---

## 9. Source ou stock, les arrêts, les trouvailles

### Source ou stock

**Source seulement.** Le lot change ce que les boutons écrivent pour une pratique NEUVE (le nom « Hybride par
niveaux », la sélection, la reprise déclarée) et deux lectures (la ligne « Modèle », l'état de la carte 2).
**Le stock n'est pas touché** : aucune pratique existante n'est renommée, réécrite ni réassignée ; aucune migration.
Ce qui reste dans le stock et que j'assume : les pratiques déjà installées gardent leur nom (« Cumulative par
niveaux », « Hybride », « Par sélection de productions », « Par standards »), même quand la ligne dit une autre
famille devant ce nom.

### Les arrêts de la consigne

| Arrêt | Rencontré ? |
|---|---|
| « Choisir l'hybride » installerait « Cumulative par niveaux » (mesure b) | **Oui**, rapporté avant toute écriture, levé à 9 h 58 |
| déclarer une reprise change une note calculée | Non. Les 12 944 essais sont verts sans retouche d'un banc de note ; les jetons n'entrent dans aucun calcul tant qu'aucun n'est accordé, et la vue simple n'en accorde pas. |
| un texte reçu par l'élève montre la famille, ou change | Non pour l'existant. **À savoir** : pour une pratique NEUVE créée avec la case cochée, la rétroaction de l'élève produite en vue étendue (`construireJetons`, `js/synthese-retroaction-data.js`) montrera la ligne « Reprise », 1 jeton, parce que la pratique le déclare. C'est l'effet demandé de « déclarer » ; aucune ligne « Délai » ne sort (0 jeton). La famille n'y paraît pas. |
| une pratique déjà créée change de badge ou de nom du seul fait du lot | Non. Ni badge ni nom. Deux LIGNES de la vue simple changent de mots (§ 5), ce que la réponse 2 demande. |
| l'écran des familles ne peut pas remplacer les cartes sans toucher au réglage | Rencontré avec la mesure b (la ligne « Modèle »), tranché par la réponse 2. Le reste du réglage n'est pas touché. |
| réemployer une pratique libre demanderait d'écrire dans une pratique existante | Non : filtrée, jamais réécrite (§ 2). |

### Les trouvailles, chacune avec son issue

1. **Un lecteur de la vue étendue lit « 0 jeton de délai » comme « 2 ».** `obtenirTousTypesJetons`
   (`js/evaluation-jetons.js:946`, `config.delai?.nombre || 2`) rend « Jeton de délai, 2 » pour la reprise déclarée,
   alors que la garde d'application (`:319`) et la rétroaction de l'élève lisent bien 0. Mesuré dans le navigateur. Effet
   attendu : le panneau des jetons du formulaire d'évaluation, en vue étendue, liste un jeton de délai qu'on ne peut pas
   appliquer. Code étranger, hors de mes fichiers. **Issue 2, inscrire et continuer.** Je ne l'ai pas inscrit au BACKLOG :
   aucun symptôme vécu par Grégoire. À inscrire si la reprise déclarée est gardée telle quelle.
2. **`groupeMotAutres` peut dire « par niveaux » à l'écran des familles** (mesure f). Texte accepté le 22 nov., que la
   consigne dit de laisser. **Issue 2** : à réécrire par Grégoire.
3. **Le bouton « Choisir un modèle » des écrans Résultats et Note finale devient « Choisir ma pratique ».** Ces deux
   boutons (groupe sans pratique) lisent le mot de la carte 2 (`MOTS.cartes[1].lien`), que le texte 4 change. La
   consigne dit que ces écrans ne bougent pas. J'ai gardé la source unique : un bouton « Choisir un modèle » qui mène à
   l'écran des familles aurait été faux. **Décidé, dit ici.** À côté, la phrase `tableau.aucunePratique` dit encore
   « Choisis un modèle : le tableau suivra sa règle. » : non réécrite. **Issue 2.**
4. **Des mots du réglage parlent encore de « modèle »** : « Changer de modèle », « Ce groupe a déjà des productions ou
   des résultats : son modèle ne change plus. Pour essayer un autre modèle, crée un groupe d'essai. », « Pour essayer un
   modèle sans toucher à tes groupes… », et le libellé « Modèle » lui-même. « Changer de modèle » ramène maintenant à
   l'écran des familles. La consigne dit de ne pas toucher au réglage. **Issue 2.**
5. **Sur un téléphone, « Note finale » sort de l'écran** dans la barre (mesure e). La barre vit hors du lot.
   **Issue 2.**
6. **Mes premières classes CSS sans règle** (`vs-famille`, `vs-familles`, `vs-hybride-cumulative`) ont fait rougir la
   sentinelle #679. C'était mon lot, pas une trouvaille : retirées.

### Les textes de la vue simple qui disent « meilleur niveau » pour la pratique par standards (amendement de 9 h 22)

| Écran | Texte actuel | Source | Dans ce lot |
|---|---|---|---|
| Pratique, carte « Par standards » | « … la note vient du meilleur niveau démontré pour chaque cible. » | `js/vue-simple.js`, `modeles` | **remplacé** par le texte 29 amendé |
| Pratique, réglage d'une pratique par standards, bloc « Tes niveaux » | « Pour chaque cible, le niveau retenu est le meilleur que l'étudiant·e a démontré. Ces niveaux se règlent en vue étendue. » | `js/vue-simple.js`, `niveauxCiblesAide` | reste |
| Résultats, légende du tableau des cibles | « Une case montre le niveau retenu : le meilleur niveau inscrit, qui ne redescend pas. Le petit nombre dit combien d'inscriptions elle porte. » | `js/tableau-cibles.js`, `legende` | reste (hors des fichiers du lot) |
| Résultats, historique d'une case | « Le dernier niveau inscrit, … est plus bas : le niveau retenu ne redescend pas. » | `js/tableau-cibles.js`, `dernierPlusBas` | reste ; la même règle, sans le mot « meilleur » |

Je n'ai fouillé que `js/vue-simple.js` et `js/tableau-cibles.js`, et je n'ai pas vérifié à l'écran que la légende du
tableau des cibles s'affiche bien en vue simple.

---

## 10. Les gestes à faire sur l'iPad, dans l'aperçu

Dans une fenêtre de navigation privée (application vide : elle s'ouvre en vue simple).

1. Sur l'accueil, lis la carte 2 : « Ta pratique de notation », son texte, le bouton « Choisir ma pratique ».
2. Touche « Coller ma liste », colle deux lignes (« 9990001, Albatros, Ada », « 9990002, Baobab, Boréal »), touche
   « Créer ma classe ».
3. Touche l'onglet « Pratique de notation ». **iPad couché** : les trois cartes sont côte à côte, leurs trois boutons
   alignés en bas, les trois étiquettes de la même couleur. **iPad debout** : les trois cartes sont l'une sous l'autre.
   Dans les deux sens, regarde la barre du haut : aucun onglet ne touche le logo ni « Sauvegarder ».
4. Touche « Choisir l'alternative ». Deux cartes ; « Par standards » porte « À l'essai ». Touche « Revenir aux trois
   familles de pratiques ».
5. Touche « Choisir l'hybride ». La phrase « Sans reprise et sans sélection, ta pratique est cumulative. » se lit, et le
   bouton « Créer ma pratique hybride » est gris.
6. Touche « Je retiens les meilleurs résultats » : le champ « Nombre de productions retenues » paraît, la phrase part,
   le bouton devient actif. Retouche « Tous les résultats comptent » : la phrase revient, le bouton redevient gris.
7. Coche « J'offre une possibilité de reprise » : le bouton devient actif. Vérifie que la case et les trois choix se
   touchent facilement au doigt, et que chaque explication reste sous son choix.
8. Choisis « Je retiens les meilleurs résultats », écris 3, touche « Créer ma pratique hybride ». La ligne se lit
   « Modèle Hybride · Hybride par niveaux ». Retourne à l'accueil : la carte 2 dit « Hybride ».
9. Ouvre le menu, passe en « Vue étendue », va à Conception › Pratiques de notation : la pratique s'appelle « Hybride
   par niveaux », son badge dit HYB. Ouvre sa fiche et regarde la section des jetons : ses champs sont gris, avec la
   phrase « Les jetons de cette pratique ont été réglés à sa création… ». Dis si c'est acceptable.
10. Reviens en vue simple, onglet « Pratique de notation », touche « Changer de modèle » : tu reviens aux trois
    familles. Touche « Choisir la cumulative » : la pratique s'installe d'un geste, la ligne se lit « Modèle Cumulative ·
    Cumulative par niveaux ».
11. Sur un téléphone, si tu en as un sous la main : la barre du haut défile de côté, et « Note finale » ne se voit qu'en
    la faisant défiler.

---

# AMENDEMENT 4 — après l'essai de Grégoire sur l'iPad (29 nov. 2026, 11 h 02 à 11 h 33)

**Relais.** Même branche, demande de fusion n° 70, toujours en brouillon : ce lot n'ira pas en ligne seul (la cumulative
devra noter en points, autre lot, pas commencé ici). **Fait** : les 14 points de l'amendement. **Vitest** : 12 952 sur
12 952. **Verdict WebKit** : aucun. ⚠ Les sections 2, 3, 4 et 5 plus haut décrivent l'état d'AVANT l'amendement pour les
noms des pratiques, la forme de la reprise, le libellé « Modèle » et le bouton de « Par standards » : ce qui suit les
remplace sur ces points.

## A4-1. Ce qui a changé, lettre par lettre

**A. Écran de l'alternative**
1. Le bouton de la carte « Par standards » : « Choisir les standards ». Rien d'autre sur cet écran.

**B. Écran de l'hybride**
2. Le champ « Nombre de productions retenues » arrive vide. « Créer ma pratique hybride » reste gris tant que la
   sélection choisie (« les plus récents », « les meilleurs ») n'a pas un entier de 1 à 99 dans son champ. Refusés,
   mesuré : le champ vide, « 0 », « -1 », « 2,5 », « 100 », des lettres. Avec « Tous les résultats comptent », aucun
   nombre n'est demandé. La phrase « Sans reprise et sans sélection, ta pratique est cumulative. » ne paraît PAS quand
   il ne manque que le nombre : le bouton est gris sans phrase. **Supposé** : la borne haute de 99, celle du champ de la
   règle au réglage.
3. « Revenir aux trois familles de pratiques » est un bouton neutre sur cet écran (`btn-neutre` du design system : fond
   clair, bordure). Un filet sépare la case de la reprise des trois choix. Le champ du nombre paraît juste sous le choix
   sélectionné et suit ce choix ; le nombre déjà écrit est gardé quand on passe d'un choix à l'autre. À l'écran de
   l'alternative, ce même bouton n'a pas changé (écran dit conforme).

**C. Noms des pratiques neuves**
4. « Choisir la cumulative » crée une pratique nommée « Cumulative » ; l'écran de l'hybride, une pratique nommée
   « Hybride ». Aucune pratique existante n'est renommée. **Une conséquence hors des écrans nommés** : à l'écran
   Résultats, le nom à côté du badge se lit « CUM Cumulative » (avant : « CUM Cumulative par niveaux »), parce que le
   tableau affiche le nom de la pratique. Seul fragment changé de cet écran, mesuré.

**D. Écran de réglage**
5. Titre : « Ta pratique de notation ». Le champ des cibles de « Par standards », avant la création, porte le même
   titre (c'est le même mot dans le code).
6. Première ligne : « Famille Cumulative », « Famille Hybride », « Famille Par spécifications », « Famille Par
   standards ». Le nom de la pratique ne suit que s'il diffère : « Famille Hybride · Cumulative » (une cumulative à qui
   on a offert la reprise), « Famille Hybride · Cumulative par niveaux » (une pratique d'avant).
7. Bouton : « Changer de famille ».
8. Voir A4-2.
9. Bloc « La reprise », entre « La règle qui construit la note » et « Tes niveaux », avec « Régler ». L'état lu vient
   de la règle de déduction (`hybrideParReprises`), pas d'une seconde lecture. « Régler » montre la case « J'offre une
   possibilité de reprise » et son explication (les mots de l'écran de l'hybride), puis « Enregistrer » et « Annuler ».
   Mesuré : une cumulative à qui on offre la reprise se lit « Famille Hybride · Cumulative » ; la reprise retirée, elle
   se relit « Famille Cumulative ». Une hybride qui retient les meilleurs reste « Hybride » sans reprise. Retirer
   n'écrit que `actif: false` dans le bloc de jetons, dont les autres valeurs sont gardées : aucun résultat, aucune
   reprise déjà faite n'est touché. Le bloc paraît pour toute pratique par niveaux de la vue simple.
10. La phrase sous le titre « Tes niveaux », en lecture comme au réglage.

**E. La reprise, vue depuis la fiche** — voir A4-4.

**F. Accueil**
12. Dernière phrase de la carte 2 : « Tu règles ensuite la pratique que tu as choisie. »
13. Une coche remplace le numéro de chaque étape faite. Un seul bouton plein : celui de la première étape non faite ;
    les trois autres sont secondaires. Aucun bouton n'est grisé.
14. Carte 1 : « Voir ma classe » une fois la classe créée. Carte 2 : « Régler ma pratique » une fois la pratique
    choisie. Cartes 3 et 4 : voir A4-3.

## A4-2. Les phrases de la vue simple qui disent encore « modèle » (point 8) — non changées

| Texte | Écran | Fichier, ligne |
|---|---|---|
| « Toutes ces personnes sont déjà inscrites ce trimestre : le groupe n'a pas été créé. Pour essayer un modèle, utilise « Créer un groupe d'essai ». » | Classe, à la création d'un autre groupe | `js/vue-simple.js:85` (`groupeAucunNouveau`) |
| « Pour essayer un modèle sans toucher à tes groupes : un groupe de quatre personnes fictives, rien à coller. » | Classe, « Nouveau groupe » | `js/vue-simple.js:90` (`groupeEssaiAide`) |
| « Ce groupe a déjà des productions ou des résultats : son modèle ne change plus. Pour essayer un autre modèle, crée un groupe d'essai. » | Pratique de notation, réglage, quand « Changer de famille » n'est plus offert | `js/vue-simple.js:275` (`pratiqueFigee`) |
| « Ce groupe n'a pas encore de pratique. Choisis un modèle : le tableau suivra sa règle. » | Résultats et Note finale, groupe sans pratique | `js/vue-simple.js:282` (`tableau.aucunePratique`) |

Fouillé : `js/vue-simple.js`, `js/tableau-notation.js`, `js/tableau-cibles.js`, `js/tableau-notation-donnees.js`
(aucune occurrence dans les trois derniers). Le texte 3 de la carte 2 ne dit plus « modèle ».

## A4-3. Les mots des cartes 3 et 4, et ce qui dit qu'une étape est faite

| Carte | Bouton, étape à faire | Bouton, étape faite | Ce qui dit « faite » |
|---|---|---|---|
| 1. Ta classe | Coller ma liste | **Voir ma classe** | le groupe actif a au moins un·e étudiant·e |
| 2. Ta pratique de notation | Choisir ma pratique | **Régler ma pratique** | le groupe actif a une pratique |
| 3. Tes résultats | Ouvrir le tableau | Ouvrir le tableau (inchangé) | au moins un résultat est inscrit pour un·e étudiant·e du groupe, au tableau ou sur une cible |
| 4. Ta note finale | Voir les notes | Voir les notes (inchangé) | **rien : cette étape n'est jamais cochée** |

**Décidé seul, à confirmer** : je n'ai trouvé aucune trace qui dise que la note finale est « faite » (l'export en CSV
ne laisse rien). Plutôt que d'inventer un critère, la carte 4 garde son numéro. Quand les trois premières étapes sont
faites, son bouton devient le bouton plein.

**À savoir** : sous Chromium, le bouton plein (marine foncé) et les boutons secondaires (bleu moyen) se distinguent
peu. Ce sont les deux couleurs du design system ; je n'en ai pas inventé une troisième.

## A4-4. E — la forme de la reprise, avant et après, et ce que la fiche affiche

**Avant** (ce que l'aperçu 70 écrivait, refusé) :
```js
configuration.jetons = { actif: true, delai: { nombre: 0 }, reprise: { nombre: 1, maxParProduction: 1, archiverOriginale: true }, repriseCiblee: { actif: false } }
```
**Après** : le bloc plat de la fiche, à sa place (`pratique.jetons`), et rien dans `configuration.jetons` :
```js
jetons = { actif: true, nombre: 1, delaiDuree: 2, delaiSurReprise: false, repriseOriginale: 'archiver', cibleeActif: true, cibleePlafond: '' }
```
**D'où vient cette forme.** Je ne l'ai pas déduite du code : je l'ai MESURÉE dans le navigateur (Chromium). Une
cumulative créée en vue simple, ouverte dans la fiche de la vue étendue, « Activer » coché, 1 jeton, enregistrée par la
fiche : le bloc écrit par la fiche est celui-ci, champ pour champ. Le code de la fiche et celui des jetons ne sont pas
touchés : **l'arrêt n'a pas eu à jouer**.

**Ce que la fiche affiche maintenant** (lu par `configJetonsResolueDeLaPratique`, que la fiche interroge) : la case
cochée, 1 jeton alloué, 2 jours de délai, l'original archivé. La pratique ne porte rien dans `configuration.jetons` :
la phrase « Les jetons de cette pratique ont été réglés à sa création… » ne paraît plus et les champs sont modifiables.
⚠ Je n'ai pas rouvert la fiche à l'écran après le changement : c'est une lecture du moteur, à confirmer au geste 9 du § 10.

⚠⚠ **Ce que cette forme emporte, et que la consigne du matin excluait.** Le bloc de la fiche n'a qu'UN nombre, qui
vaut pour le délai ET pour la reprise. Une reprise déclarée en vue simple donne donc aussi **un jeton de délai** (2
jours), et la **reprise ciblée** y est active, comme dans toute fiche où l'on vient de cocher « Activer ». La consigne
de 8 h 58 demandait « aucun jeton de délai » ; l'amendement 4 demande la forme exacte de la fiche. Les deux ne tiennent
pas ensemble sans modifier le code des jetons. J'ai suivi l'amendement, le plus récent. Conséquence pour l'élève : sa
rétroaction, produite en vue étendue, montrera « Délai » (1), « Reprise » (1) et la reprise ciblée.
⮕ **À trancher par Grégoire** : c'est une question de pédagogie, pas de code.

**Les pratiques créées par l'aperçu 70** (elles portent l'ancienne forme, dans `configuration.jetons`) : **rien n'est
réécrit**. Leur bloc « La reprise » dit ce que la règle de déduction en lit (« Tu offres une possibilité de
reprise… »), mais n'offre PAS « Régler » : le moteur lit `configuration.jetons` avant le bloc plat, et écrire à côté ne
changerait rien. Ces pratiques restent donc non réglables, en vue simple comme dans la fiche. Elles n'existent que
dans le navigateur où l'aperçu a été essayé. ⮕ Le plus simple : essayer le nouvel aperçu dans une fenêtre privée
neuve. Je n'ai posé ni verrou ni texte pour ce cas.

**« Régler » la reprise, ce qu'il écrit.** Offrir : un bloc déjà réglé en vue étendue (il porte un nombre) est rallumé
tel quel, ses valeurs gardées ; sinon le bloc ci-dessus. Retirer : `actif: false`, les autres valeurs gardées, comme
quand la fiche décoche « Activer ». ⚠ « Retirer la reprise » éteint donc aussi les jetons de délai de cette pratique :
le bloc n'a qu'un interrupteur.

## A4-5. Les textes que j'ai posés moi-même — À RELIRE

| Où | Texte | Pourquoi |
|---|---|---|
| réglage, après « Enregistrer » de « La reprise » | **Reprise enregistrée.** | chaque réglage dit qu'il est enregistré (« Règle enregistrée. », « Niveaux enregistrés. ») |
| accueil, lu par un lecteur d'écran à la place de la coche (invisible à l'écran) | **Étape faite** | sans mot, la coche ne dit rien à qui n'y voit pas |

Les deux textes du matin tiennent : « Créer ma pratique hybride », « Revenir aux trois familles de pratiques ».

## A4-6. Source ou stock

**Source seulement**, comme le matin. Les noms, la forme de la reprise, le nombre vide ne valent que pour une pratique
NEUVE. Les lectures qui changent pour tout le monde : le titre et la première ligne du réglage, « Changer de
famille », le bloc « La reprise », la phrase sous « Tes niveaux », l'accueil. **Stock assumé** : les pratiques nommées
« Cumulative par niveaux » ou « Hybride par niveaux » gardent leur nom ; celles de l'aperçu 70 gardent leur ancienne
forme de reprise. La seule écriture nouvelle dans une pratique existante est un GESTE de l'enseignant·e (« Régler » la
reprise, puis « Enregistrer »).

## A4-7. Les tests

**Vitest : 991 fichiers, 12 952 essais, tous verts.** Le banc du lot passe de 27 à 35 essais (section G) : le nombre
vide et les valeurs refusées ; le champ sous le choix, le filet, le bouton neutre ; la forme exacte de la reprise ;
« La reprise » au réglage (offrir, retirer, la famille qui suit, rien d'autre ne bouge dans la pratique) ; un bloc
déjà réglé en vue étendue rallumé sans perdre ses valeurs ; des jetons réglés ailleurs, non réglables ici et jamais
réécrits ; le titre, « Changer de famille », la phrase des niveaux ; l'accueil aux quatre états d'avancement.

**Break-tests de l'amendement** (sept sabotages, chacun défait, fichiers comparés à leur copie) :

| Sabotage | Essais rouges |
|---|---|
| T1. la reprise n'a plus la forme de la fiche (2 jetons au lieu de 1) | 6 |
| T2. « Créer » n'attend plus le nombre de la sélection | 1 |
| T3. retirer la reprise efface les valeurs du bloc | 2 |
| T4. la reprise se règle même quand les jetons sont réglés ailleurs | 1 |
| T5. le bouton plein de l'accueil ne suit plus l'avancement | 1 |
| T6. « La reprise » ne lit plus la règle de déduction | 1 |
| T7. le champ du nombre arrive rempli | **0 d'abord** : mon banc écrivait dans le champ avant de le lire et masquait le départ. Banc corrigé (le champ n'existe pas tant que l'écran ne l'a pas dessiné), rejoué : 1 rouge |

**Deux défauts de mon propre code, attrapés par des sentinelles existantes et corrigés** : un sélecteur bâti avec une
valeur lue à l'écran (lint de sécurité F.16) ; une lecture directe de la clé des inscriptions de cibles, qui doit
passer par son module (sentinelle « Par standards », V5).

**Sentinelles d'autres lots retouchées** (commentaire « ↻ amendement 4 » sur place) : `familles-cum-hyb` (les noms),
`familles-par-reglages` (V3, « Cumulative par niveaux », parti), `renommage-selection-productions` (V3 parti ;
« Choisir les standards » revient, sur la carte de « Par standards », alors que cette sentinelle l'interdisait depuis
le 20 nov. pour l'ancien modèle).

**Playwright, Chromium seulement** : le banc du lot, 5 sur 5, étendu aux gestes de l'amendement ; les six bancs de la
vue simple ensemble, **78 sur 80**. Les deux rouges sont les écrans épinglés, rouges aussi sur `main` sous Chromium
(référence WebKit). Leur référence a reçu les écarts de l'amendement, mesurés entre la tête d'avant et celle d'après :
écrans « pratique » et « accueil » des deux modèles en entier, un fragment de l'écran « resultats » du modèle par
niveaux (le nom « Cumulative »), écrans « choix » et « note » identiques.

## A4-8. Ce que je n'ai pas pu vérifier

- **Rien sous WebKit, ni Safari ni iPad.** En particulier : le filet, le champ du nombre sous le choix, le bouton
  neutre, les coches de l'accueil, et le retour du curseur sur le choix après que l'écran de l'hybride se redessine.
- **La fiche de la vue étendue, à l'écran, après le changement de forme** (A4-4) : lue par le moteur, pas regardée.
- **Le contraste des coches et du bouton neutre en mode sombre** : non regardé.
- **L'écran de l'hybride se redessine à chaque case ou choix touché.** Sous Chromium, le curseur revient sur le choix
  et le nombre écrit est gardé. Sur l'iPad, si l'écran saute ou si le clavier se referme, c'est là qu'il faut regarder.

## A4-9. Les gestes à refaire sur l'iPad (ils remplacent les gestes 5 à 10 du § 10)

Dans une fenêtre privée NEUVE (les pratiques de l'essai précédent gardent leur ancienne forme).

1. Accueil, application vide : quatre numéros, « Coller ma liste » est le seul bouton plein.
2. Crée la classe. Accueil : une coche sur la carte 1, « Voir ma classe » ; « Choisir ma pratique » est le bouton plein.
3. « Pratique de notation », « Choisir l'alternative » : le bouton de « Par standards » dit « Choisir les standards ».
   Reviens aux trois familles.
4. « Choisir l'hybride ». Regarde le filet sous la case, et le bouton « Revenir aux trois familles de pratiques »,
   plus léger que « Créer ma pratique hybride ».
5. Touche « Je retiens les meilleurs résultats » : le champ du nombre paraît juste dessous, vide, et le bouton reste
   gris. Écris 0 : gris. Écris 3 : actif. Touche « Je retiens les résultats les plus récents » : le champ se déplace
   sous ce choix et garde 3.
6. Coche la reprise, touche « Créer ma pratique hybride ». Le titre dit « Ta pratique de notation », la ligne « Famille
   Hybride ». Trois blocs : la règle, « La reprise », « Tes niveaux » avec sa phrase.
7. Dans « La reprise », touche « Régler », décoche, « Enregistrer » : « Tu n'offres pas de possibilité de reprise. »
   La ligne dit encore « Famille Hybride » (la règle retient les meilleurs).
8. Accueil : deux coches, « Régler ma pratique », « Ouvrir le tableau » en bouton plein.
9. Vue étendue, Conception › Pratiques de notation, la pratique « Hybride », sa fiche, « Système de jetons » : après
   avoir recoché la reprise en vue simple, la case est cochée, le nombre de jetons dit 1, les champs se modifient, et la
   phrase « réglés à sa création » n'y est plus. **C'est le geste que je n'ai pas pu faire.**
10. Vue simple, « Changer de famille », « Choisir la cumulative » : « Famille Cumulative ». Dans « La reprise »,
    « Régler », coche, « Enregistrer » : la ligne devient « Famille Hybride · Cumulative ».

---

# AMENDEMENT 5 — après le second essai de Grégoire sur l'iPad (29 nov. 2026, 12 h 53 à 13 h 08)

**Relais.** Même branche, demande de fusion n° 70, toujours en brouillon. L'amendement 4 est dit conforme et n'est pas
touché. **Fait** : A (la mention « À l'essai » retirée partout), B (le nom suit la famille), C (quatre phrases), D (les
boutons neutres). **Vitest** : 12 955 sur 12 955. **Verdict WebKit** : aucun. Réponses reçues et appliquées sans rien
changer : le jeton de délai qui vient avec la reprise est accepté dans cet aperçu seulement ; la carte 4 jamais cochée
est confirmée ; « Reprise enregistrée. », « Étape faite » et la borne de 99 sont acceptés.

## A5-A. La mention « À l'essai » de « Par standards » est retirée partout

**Décidé seul, à confirmer par Cowork** : j'ai retiré le MÉCANISME entier, pas seulement éteint sa constante. La
décision du 21 nov. avait prévu un interrupteur (`A_L_ESSAI`) ; l'éteindre aurait laissé du code qui ne dessine plus
rien (la constante, le mot, l'étiquette, sa place dans la fiche, deux styles). La règle du projet demande de retirer ce
qu'on remplace. Cela sort des trois fichiers de la vue simple, ce que la lettre A demande (« en vue simple comme en vue
étendue »).

### Liste 1 — les endroits retirés (lignes au commit `48e947196`, avant le retrait)

| Écran | Ce qui portait la mention | Fichier, ligne |
|---|---|---|
| Vue simple, écran de l'alternative, carte « Par standards » | la marque `essai: true` de la carte | `js/vue-simple.js:174` |
| le même | le paragraphe « À l'essai » sous le titre de la carte | `js/vue-simple.js:1191-1192` |
| le même | son style | `css/vue-simple.css:263` (`.vs-etape-essai`) |
| Vue étendue, assistant de création, « Comment la note finale se construit-elle ? », carte « Par standards » | la marque `essai: true` | `js/wizard-pratique-v2.js:239` |
| Vue étendue, assistant, « Un niveau pour chaque cible d'apprentissage (Par standards) » | la marque `essai: true` | `js/wizard-pratique-v2.js:459` |
| Vue étendue, assistant, « Choisis un modèle », carte « Modèle par standards » | la marque `essai: true` | `js/wizard-pratique-v2.js:1005` |
| les trois cartes de l'assistant | l'étiquette dessinée à la suite du titre | `js/wizard-pratique-v2.js:1820-1821` et `:1846` |
| Vue étendue, Conception › Pratiques de notation, en-tête de la fiche d'une pratique « Par standards » | l'étiquette et sa place | `js/pratiques-gestion.js:1483` et `:1945-1949` ; `index.html:5532` (`#mat-essai-pratique`) |
| Vue étendue, fenêtre « Observer » (observation par cibles), à côté du titre | l'étiquette | `js/observation-cibles.js:176-177` |
| partout en vue étendue | le style de l'étiquette | `styles.css:4633` (`.etiquette-essai`) |
| la source commune | la constante, le mot « À l'essai », `estALEssai`, `etiquetteEssaiHTML` | `js/pratiques/ensembles-cibles.js:500-520` |

⚠ **Un quatrième endroit que la décision du 21 nov. ne nommait pas** : la fenêtre « Observer ». Le commentaire de la
constante parlait de « trois endroits » ; il y en avait quatre. Retiré avec les autres.

### Liste 2 — la prose qui dit « Par standards » à l'essai (NON récrite, pour Grégoire)

| Où | Texte |
|---|---|
| Nouvelles, entrée 1.253 (`js/changelog-data.js:141`), titre | « Une nouvelle pratique à l'essai : « Par standards » » |
| la même entrée, son paragraphe (`:143`) | « … Des enseignant·es qui notent ainsi la mettent à l'épreuve ces jours-ci : elle peut encore changer. Tes pratiques actuelles et tes notes ne changent pas. » |

Cherché dans tous les scripts, `index.html` et les deux feuilles de style : aucune autre phrase (ni l'Aide, ni le
glossaire) ne dit que « Par standards » est à l'essai. **Non touchée**, parce qu'elle parle d'autre chose : l'entrée
1.258 des Nouvelles (`js/changelog-data.js:86`), qui dit des PARCOURS qu'ils sont à l'essai. Restent aussi, sans effet
à l'écran : des commentaires de code qui datent le travail (« 21 nov. 2026, à l'essai »).

### Bancs

- **Retirés avec la mention** (leur propre journal l'annonçait) : `tests/unit/sentinelle-par-standards-a-l-essai.test.js`
  et `tests/integration/par-standards-a-l-essai.spec.js`.
- **Posée à leur place** : `tests/unit/sentinelle-par-standards-sans-mention-essai.test.js` (4 essais) — le mécanisme
  est parti de tous les scripts, d'`index.html` et des deux feuilles de style ; le mot ne s'écrit plus hors des
  Nouvelles ; les cartes n'ont plus de marque.
- **Mises à jour, en le disant sur place** : `sentinelle-modele-par-standards` (M3), `sentinelle-observation-par-standards`
  (I), `sentinelle-par-standards-vue-simple` (V2), `modele-par-standards.spec.js`, `vue-simple.spec.js`.

## A5-B. Le nom suit la famille quand c'est l'application qui l'a posé

1. Au réglage, « Enregistrer » la reprise ou la règle peut changer la famille déduite. Si la pratique porte exactement
   « Cumulative » ou « Hybride », son nom devient celui de sa nouvelle famille, dans la même écriture que le réglage.
   La ligne se lit alors « Famille Hybride » ou « Famille Cumulative », sans second nom.
2. Tout autre nom reste. Éprouvé : un nom écrit par la personne, « Cumulative par niveaux », « Hybride par niveaux »,
   et deux noms presque pareils (« cumulative » sans majuscule, « Cumulative » suivi d'une espace). Rien n'est renommé
   à l'ouverture d'un écran ni par un autre geste (les colonnes, les niveaux).
3. Le message : « Reprise enregistrée. Ta pratique est maintenant hybride. », « Reprise enregistrée. Ta pratique est
   maintenant cumulative. », et la même seconde phrase après « Règle enregistrée. ». Sans changement de famille, le
   message d'avant. ⚠ Le message dit la nouvelle famille même quand le nom n'est PAS changé (un nom écrit par la
   personne) : la famille, elle, a bien changé.

**Supposé, à confirmer** : une pratique d'avant ce lot qui s'appelle exactement « Hybride » (le titre du modèle du 27
au 28 nov.) suit la même règle. C'est aussi un nom posé par l'application, et la consigne dit « exactement le nom posé
par l'application, "Cumulative" ou "Hybride" ». Chez quelqu'un qui en a une, le nom ne change que s'il fait lui-même
le geste qui change la famille.

**La seule comparaison de la vue simple sur la famille déduite** (déclarée le matin dans la sentinelle du 28 nov.)
sert maintenant à un troisième usage : savoir si la famille a changé. Toujours une seule ligne, à une seule place.

### B4 — pourquoi « Choisir la cumulative » a donné « Cumulative par niveaux » à l'essai

L'hypothèse de Cowork est la bonne lecture du code ; je ne peux pas voir le navigateur de Grégoire, c'est donc une
inférence, pas une mesure. « Choisir la cumulative » **reprend** une pratique au lieu d'en créer une quand le trimestre
en contient une qui remplit ces quatre conditions à la fois (`_pratiqueLibreDuModele`) :
- elle est née du modèle par niveaux (`inspireDe.sourceId` vaut `STD-n-meilleurs`) ;
- elle est dans la bibliothèque du trimestre ;
- aucun groupe ne l'emploie (elle a été laissée par « Changer de famille ») ;
- la règle de déduction la lit « Cumulative ».

Son NOM n'entre pas dans le choix. La cumulative créée le matin, nommée « Cumulative par niveaux » et laissée libre,
remplit les quatre conditions : elle a été reprise telle quelle, avec son nom. Rien n'y a été écrit.

« Créer ma pratique hybride » reprend de la même façon une pratique libre lue « Hybride », mais seulement si elle
porte exactement la sélection, le nombre et la reprise choisis à l'écran. ⮕ Pour voir les noms neufs à l'essai : une
fenêtre privée neuve.

## A5-C. Les quatre phrases

Posées mot pour mot, apostrophe courbe, aux quatre places de la liste A4-2 (`groupeAucunNouveau`, `groupeEssaiAide`,
`pratiqueFigee`, `tableau.aucunePratique`). Plus aucune phrase de la vue simple ne dit « modèle ». Les mots « modèle »
qui restent dans `js/vue-simple.js` sont des noms de code et des commentaires.

## A5-D. Des boutons secondaires plus légers

Passés au bouton neutre du design system (`btn-neutre`) : les trois boutons secondaires de l'accueil ; « Revenir aux
trois familles de pratiques », à l'écran de l'alternative comme à celui de l'hybride ; « Changer de famille » ;
« Annuler » d'un réglage. « Régler » n'a pas changé.

**Non changés, parce que la liste ne les nomme pas** (dis si tu les veux aussi) : « Annuler » du champ des cibles de
« Par standards », « Annuler » du formulaire d'une production et de la création d'un groupe, « Nouveau groupe »,
« Retirer ce groupe », « Créer un groupe d'essai », « Garder les anciennes valeurs », les boutons « + Niveau »,
« + Type », « + Palier », « Retirer ». Sur un même écran, un « Annuler » neutre (un réglage) peut donc côtoyer des
boutons bleus (« + Niveau », « Retirer »).

**Ce que je vois, en clair et en sombre** (Chromium, 820 px, captures regardées, couleurs mesurées) :

| | Mode clair | Mode sombre |
|---|---|---|
| bouton neutre | fond transparent sur la carte blanche, texte gris foncé, bordure grise | fond transparent sur la carte bleu nuit, texte gris clair, bordure gris-bleu |
| bordure du neutre contre la carte | 5,9 pour 1 | 5,2 pour 1 |
| bouton plein contre la carte | 13,6 pour 1 (marine sur blanc) | **1,4 pour 1** (sarcelle foncé sur bleu nuit) |
| coche d'une étape faite | blanc sur bleu, 6,4 pour 1 | bleu nuit sur sarcelle clair, 5,3 pour 1 |

En clair, le bouton plein saute aux yeux et les neutres s'effacent : l'effet demandé. **En sombre, le bouton plein se
détache peu de sa carte** (son fond est à peine plus clair qu'elle) ; ce qui le distingue des neutres est qu'il est
rempli et eux seulement bordés. C'est la couleur du bouton principal du thème sombre, partout dans l'application : je
n'y ai pas touché. En sombre aussi, les boutons « Régler » (inchangés) sont remplis de la même sarcelle que le bouton
plein : sur l'écran de réglage, « Régler », « Enregistrer » et « Ouvrir le tableau » se ressemblent.

## A5-E. Les textes à relire

| Texte | Posé par | Où |
|---|---|---|
| « Ta pratique est maintenant hybride. » | Cowork | après « Reprise enregistrée. » ou « Règle enregistrée. » |
| « Ta pratique est maintenant cumulative. » | Cowork | les mêmes places |

Aucun texte neuf de ma main dans cet amendement.

## A5-F. Les tests

**Vitest : 12 955 essais, tous verts** (991 fichiers : un banc unitaire retiré, un posé). Le banc du lot passe de 35 à 43
essais (section H) : la reprise et la règle qui renomment et le disent ; la famille inchangée ; cinq noms qui ne
bougent pas ; un nom d'avant le lot ; rien n'est renommé hors du geste ; les quatre phrases ; les boutons neutres.

**Break-tests de l'amendement** (sept sabotages, défaits, fichiers comparés à leur copie) :

| Sabotage | Essais rouges |
|---|---|
| U1. le nom posé par l'application ne suit plus la famille | 4 |
| U2. tout nom est renommé, même celui écrit par la personne | 1 |
| U3. le message ne dit plus la nouvelle famille | 3 |
| U4. la marque « essai » revient sur la carte de la vue simple | 2 |
| U5. l'étiquette revient dans la fenêtre « Observer » | 4 |
| U6. un bouton secondaire de l'accueil redevient bleu | 1 |
| U7. une des quatre phrases redit « modèle » | 1 |

**Playwright, Chromium seulement** : six bancs (la vue simple, les trois familles, le niveau sans seuils, le menu de la
démo, le modèle par standards de l'assistant, les écrans épinglés), **79 sur 81**. Les deux rouges sont les écrans
épinglés (référence WebKit, rouges aussi sur `main` sous Chromium). Deux essais attendaient « Règle enregistrée. » seul
là où la règle fait maintenant passer la pratique en hybride : ajustés, rejoués verts. La référence épinglée a reçu les
écarts de l'amendement (écrans « pratique » et « accueil » ; « choix », « note » et « resultats » identiques).

**`index.html`** : sept jetons anti-cache neufs, un par fichier modifié (`css/vue-simple.css`, `styles.css`,
`js/vue-simple.js`, `js/pratiques-gestion.js`, `js/wizard-pratique-v2.js`, `js/pratiques/ensembles-cibles.js`,
`js/observation-cibles.js`), et la place de l'étiquette retirée de l'en-tête de la fiche (liste 1). `version.json`
n'est pas touché.

## A5-G. Ce que je n'ai pas pu vérifier

- **Rien sous WebKit, ni Safari ni iPad**, pour tout l'amendement.
- **La vue étendue sans la mention, à l'écran** : l'assistant est couvert par un banc Playwright (Chromium) ; la fiche
  d'une pratique « Par standards » et la fenêtre « Observer » ne le sont que par Vitest. Je ne les ai pas regardées.
- **Le navigateur de Grégoire** (B4) : inférence.
- **Le mode sombre sur l'iPad** : mesuré sous Chromium seulement.
- **Les bancs Playwright hors de ces six** : non joués. Un banc qui lirait l'étiquette « À l'essai » ailleurs rougirait
  sur le Mac ; je n'en ai trouvé aucun autre par `grep`.

## A5-H. Les gestes à refaire

**Sur l'iPad**, dans une fenêtre privée neuve :
1. Accueil : après la classe, « Voir ma classe » et les deux autres boutons secondaires sont clairs et bordés ; un seul
   bouton est plein.
2. « Pratique de notation », « Choisir l'alternative » : la carte « Par standards » n'a plus de mention « À l'essai » ;
   « Revenir aux trois familles de pratiques » est clair et bordé.
3. « Choisir la cumulative ». La ligne dit « Famille Cumulative ». Dans « La reprise », « Régler » : « Annuler » est
   clair et bordé. Coche, « Enregistrer » : le message dit « Reprise enregistrée. Ta pratique est maintenant
   hybride. », la ligne dit « Famille Hybride », sans second nom.
4. « Régler » la reprise, décoche, « Enregistrer » : « … maintenant cumulative. », « Famille Cumulative ».
5. « Régler » la règle, « N meilleures productions », 3, « Enregistrer » : « Règle enregistrée. Ta pratique est
   maintenant hybride. ». Refais-le avec 2 : « Règle enregistrée. », sans seconde phrase.
6. Ajoute une production au tableau, reviens à « Pratique de notation » : la phrase dit « sa pratique de notation ne
   change plus de famille. Pour essayer une autre famille, crée un groupe d'essai. »
7. « Nouveau groupe » : sous la liste, « Pour essayer une pratique de notation sans toucher à tes groupes… ».
8. Vue étendue, Conception › Pratiques de notation : la pratique s'appelle « Hybride ». Lance l'assistant de création
   jusqu'à « Choisis un modèle » : « Modèle par standards » n'a plus de mention. Si tu as une pratique « Par
   standards », ouvre sa fiche et la fenêtre « Observer » : plus de mention.
9. Passe en mode sombre et refais les gestes 1 à 3 : dis si le bouton plein se distingue assez des boutons bordés.

**Sur un téléphone** :
10. L'accueil : les quatre cartes l'une sous l'autre, un seul bouton plein.
11. L'écran des familles, puis « Choisir l'hybride » : le champ du nombre reste sous son choix, les deux boutons du bas
    tiennent dans la largeur.
12. La barre du haut : « Note finale » ne se voit qu'en la faisant défiler (trouvaille 5 du matin, non corrigée).

---

# LOT POINTS — la vue simple note aussi en points (29 nov. 2026)

**Relais.** Même branche, demande de fusion n° 70, toujours en brouillon : pas de fusion, pas de bump, rien au
changelog. **Fait** : les lettres A à E et G ; F est mesuré, pas codé. **Aucun arrêt rencontré.** **Vitest** : 12 987
sur 12 987. **Chromium** : 83 essais sur six bancs de la vue simple (82 verts au dernier passage d'ensemble, le dernier ajusté puis
rejoué vert), 22 sur 22 sur le tableau de la vue étendue.
**Verdict WebKit** : aucun. Fichiers d'application touchés : `js/vue-simple.js`, `js/vue-simple-donnees.js`,
`js/tableau-notation.js`, `js/tableau-notation-donnees.js`, `css/tableau-notation.css`, et cinq jetons anti-cache
d'`index.html`. **Aucun des fichiers interdits n'est touché** (registre, fiche, profil, synthèse,
assistant, fiche à deux blocs, échelles, pack de démo).

## P-1. La mesure de Cowork, vérifiée

| Ce que Cowork a lu | Vérifié |
|---|---|
| le tableau refuse toute famille hors STD et SPE | oui (`FAMILLES_DU_TABLEAU`, `_contexteDeBase`) |
| une case fait défiler un cycle, elle ne reçoit pas de nombre | oui (`valeurSuivante`, `valeurParTouche`) |
| `productionLegere` n'a pas de pondération | oui |
| le moteur cumulatif lit `noteFinale` en pourcentage et la pondération de la production | oui (`calculerPerformance`, `_ponderationDe`) ; une pondération absente pèse 1, une pondération de 0 pèse 0 |
| un résultat du tableau naît « sans grille », sans reprise ; `copieDeLaCase` montre la copie qui n'est pas remplacée | oui |

**Mesuré en plus, dans le navigateur, avant de coder** (des résultats semés à la main, les deux moteurs appelés tels
quels) : le moteur cumulatif rend 59 pour 15 sur 20, 24 sur 30 et 20 sur 50, puis 74 quand la troisième copie est
remplacée par une reprise à 35 sur 50 ; le moteur par niveaux, donné les mêmes copies en pourcentage et « les 2
meilleurs », rend 77,5. **Les deux moteurs lisent des résultats en points sans être modifiés.**

## P-2. Quel moteur rend quel cas (point 14) — pas d'arrêt

| Cas | Moteur existant | Type de la pratique |
|---|---|---|
| cumulative en points | le cumulatif (`js/pratiques/pratique-sommative.js`) | `sommative` |
| hybride en points, « Tous les résultats comptent » | le cumulatif : chaque production pèse ses points | `sommative` |
| hybride en points, « les plus récents » ou « les meilleurs » | le par niveaux (`js/pratiques/pratique-pan-standards.js`) : il trie les pourcentages et fait la moyenne des retenus, à parts égales | `standards` |
| hybride en niveaux | le par niveaux, comme avant ce lot | `standards` |

⚠ **Ce que ce choix emporte, décidé seul et à confirmer.** Aucun moteur ne rend les DEUX cas de l'hybride en points.
Le TYPE d'une pratique en points suit donc sa règle : quand on règle « La règle qui construit la note » de « tout
compte » à une sélection, la pratique passe du moteur cumulatif au moteur par niveaux, et l'inverse. Rien d'autre ne
bouge dans la pratique (son identité, son nom sauf la règle de l'amendement 5, ses jetons, ses résultats). La famille
que l'écran dit ne dépend pas du type : elle se déduit toujours des réglages. Le lot « calcul hybride unique à deux
blocs », mené ailleurs, rendra peut-être ce passage inutile ; je n'ai rien préparé pour lui.

**Une pratique en points le dit dans sa configuration** : `configuration.inscription === 'points'`. Sans cette marque,
rien ne change : une pratique par niveaux reste par niveaux, et une pratique cumulative née en vue étendue reste
« autre » pour la vue simple (elle se suit en vue étendue).

## P-3. Ce que chaque lettre fait

**A. Une production porte des points**
1. En points, le formulaire d'une production a un champ « Points », obligatoire : un entier de 1 à 100. Il écrit la
   pondération de la production. L'en-tête de la colonne montre le nom et « /20 ».
2. Au-dessus du tableau : « Total des productions : 80 points sur 100. », suivi de « Il manque 20 points pour arriver à
   100. » ou de « Le total dépasse 100 de 10 points. » La ligne ne bloque rien.
3. Changer les points d'une production qui a des résultats : le formulaire dit « Cette production a déjà des résultats.
   Chaque résultat gardera la même proportion des points. » **Sans risque, et aucune copie n'est réécrite** : la copie
   porte un pourcentage, donc la même proportion des points d'aujourd'hui. Mesuré : 15 sur 20 se lit 22,5 sur 30. Un
   résultat qui ne tombe pas juste se montre à une décimale (12,5 sur 20 se lit 18,8 sur 30 ; la copie porte 62,5 %).

**B. Une case reçoit un nombre**
4. Toucher une case ouvre un champ de nombre (clavier décimal de l'iPad, texte de 16 px pour que la page ne s'agrandisse
   pas). De 0 aux points de la production, une décimale au plus, la virgule ou le point. « Entrée » ou quitter le champ
   inscrit. Un champ vidé retire le résultat. Hors bornes : « Le résultat doit être entre 0 et 20. », rien n'est inscrit.
5. « Annuler » et ⌘Z défont une inscription de points. Au clavier : un chiffre sur une case ouvre le champ avec ce
   chiffre ; Tab et Maj+Tab inscrivent et passent à la case voisine ; les flèches haut et bas aussi ; Échap abandonne ;
   Retour arrière sur une case la vide ; les flèches passent d'une case à l'autre.
6. La copie porte le pourcentage dans `noteFinale`, et les points tels qu'écrits dans `pointsInscrits` (sur `pointsSur`).

**C. La cumulative est en points**
7. « Choisir la cumulative » installe une pratique née du modèle cumulatif fourni : type `sommative`, badge CUM, nom
   « Cumulative ». Le réglage montre « La règle qui construit la note » (« La note additionne les points de toutes les
   productions évaluées. ») et « La reprise ». Il ne montre ni « Tes niveaux » ni « L'inscription des résultats ».
8. Elle ne reprend jamais une ancienne cumulative par niveaux laissée libre : les pratiques libres se cherchent parmi
   celles nées du modèle cumulatif, et il faut qu'elles soient en points.
9. La note provisoire est celle du moteur. L'écran « Note finale » et l'export fonctionnent (P-6).

**D. L'hybride part en points, et peut passer aux niveaux**
10. « Créer ma pratique hybride » installe une hybride en points. Le réglage a un bloc « L'inscription des résultats » :
    « Comment inscris-tu le résultat d'une production ? », « En points », « En niveaux ». En niveaux, « Tes niveaux »
    paraît et le tableau redevient celui d'avant (mesuré : l'écran Résultats d'une pratique par niveaux est identique à
    celui d'avant le lot, aux deux boutons neutres près).
11. Dès qu'un résultat est inscrit dans un groupe qui a cette pratique : « Ce groupe a déjà des résultats : la façon
    d'inscrire un résultat ne change plus. », et « Régler » n'est plus offert.
12. La règle de 13 h 44 : voir P-2.
13. L'écran de l'hybride dit la phrase des parts égales, sous les trois choix.

**Décidé seul** : le bloc « L'inscription des résultats » paraît aussi pour une pratique par niveaux qui n'est plus
hybride (une hybride en niveaux dont on a retiré la reprise). Sans lui, elle ne pourrait plus revenir aux points.

**E. La reprise garde les deux résultats**
15. Quand la pratique offre la reprise, toucher une case qui porte un résultat ouvre un panneau au-dessus du tableau :
    « Modifier ce résultat », « Inscrire une reprise », « Fermer ». Sans reprise offerte, la case s'écrit directement.
16. « Inscrire une reprise » garde le premier résultat et ajoute une seconde copie (P-5). Une reprise par production et
    par étudiant·e. La case montre le résultat qui compte et la marque « ↻ ». Toucher la case montre les deux :
    « Premier résultat : 12 sur 20. Reprise : 16 sur 20. »
17. Dans « La reprise » : « Quel résultat compte après une reprise ? », « Le meilleur des deux résultats » (au départ),
    « Le résultat de la reprise ». Changer ce réglage marque de nouveau les cases à deux résultats ; aucune copie n'est
    créée ni retirée.
18. La même reprise vaut en niveaux : le panneau offre alors les niveaux de la colonne.
19. « Annuler » défait une reprise inscrite et rend la case à son premier résultat. Retirer la reprise de la pratique
    ne retire aucun résultat ni aucune reprise inscrite : les cases à deux résultats gardent leur marque et leur panneau.

**L'arrêt de E n'a pas joué.** Garder deux copies ne change la note d'aucune pratique existante : seules des cases de
la vue simple, dans une pratique qui offre la reprise, en reçoivent. En vue étendue, le tableau n'ouvre pas ce panneau.
Une copie déjà évaluée n'est pas touchée.

**G. L'accueil et les boutons**
21. Carte 3 : le texte posé.
22. Les boutons secondaires de la vue simple sont neutres, y compris « Annuler » et « Exporter la synthèse (CSV) » du
    tableau quand il est montré en vue simple. **Deux écarts à la consigne, assumés** : « Régler » garde son bleu
    (l'amendement 5 disait qu'il ne change pas, et ce lot ne le nomme pas) ; et « un seul bouton plein par écran » n'est
    pas tenu partout — au réglage, « Enregistrer » est plein pendant qu'« Ouvrir le tableau » l'est aussi. Dis si tu
    veux les deux alignés.

## P-4. La note, calculée à la main, rendue par les vrais moteurs

Le banc `tests/unit/vue-simple-points-vrai-calcul.test.js` bâtit les pratiques par les fonctions de la vue simple,
inscrit les résultats par celles du tableau, et lit la note par `simulerIndices`. Le moteur rend la note arrondie à
l'entier.

| Cas | Résultats d'Alice Fictive | À la main | Moteur |
|---|---|---|---|
| cumulative en points | 15 sur 20, 24 sur 30, 20 sur 50 | 59 sur 100 | 59 |
| la même, une seule production évaluée (Boréal Fictif) | 10 sur 20 | 10 sur 20 → 50 | 50 |
| la même, une décimale | 12,5 sur 20, 24 sur 30 | 36,5 sur 50 → 73 | 73 |
| la même, P1 passée de 20 à 30 points | 22,5 + 24 + 20 sur 110 | 60,45 | 60 |
| hybride en points, sans sélection, reprises de P3 (35) et de P2 (12), **le meilleur des deux** | 15, 24, 35 | 74 sur 100 | 74 |
| la même, **le résultat de la reprise** | 15, 12, 35 | 62 sur 100 | 62 |
| hybride en points, **les 2 meilleurs** | 20 sur 20, 15 sur 30, 10 sur 50 | (100 + 50) ÷ 2 = 75 ; le poids des points aurait donné 70 | 75 |
| la même, **les 2 plus récents** | les mêmes | (50 + 20) ÷ 2 = 35 | 35 |
| la même, réglée sur « Tous les résultats comptent » | les mêmes | 45 sur 100 | 45 |
| hybride en niveaux, deux reprises, **le meilleur des deux** | Étendu, Étendu | 100 | 100 |
| la même, **le résultat de la reprise** | Étendu, En développement | (100 + 65) ÷ 2 = 82,5 | 83 |

## P-5. Ce qu'une copie porte

**Une inscription en points** (15 sur 20) — les champs d'un résultat du tableau, plus les points :
```js
{ sansGrille: true, grilleId: null, criteres: [], statutRemise: 'evalue', verrouillee: true,
  niveauFinal: '', echelleId: null, noteFinale: 75, pointsInscrits: 15, pointsSur: 20 }
```
**Une reprise** — une seconde copie de même forme, qui nomme la première (`repriseDeId`). Celle des deux qui ne compte
pas porte `remplaceeParId` ; l'autre ne le porte pas. C'est le mécanisme des copies remplacées des jetons de reprise :
tous les calculs écartent déjà une copie remplacée dont la remplaçante compte.
```js
// le meilleur des deux, la reprise est meilleure
{ id: 'A', noteFinale: 40, pointsInscrits: 20, pointsSur: 50, remplaceeParId: 'B' }
{ id: 'B', noteFinale: 70, pointsInscrits: 35, pointsSur: 50, repriseDeId: 'A' }
// le meilleur des deux, la reprise est moins bonne : c'est elle qui est marquée
{ id: 'C', noteFinale: 80, pointsInscrits: 24, pointsSur: 30 }
{ id: 'D', noteFinale: 40, pointsInscrits: 12, pointsSur: 30, repriseDeId: 'C', remplaceeParId: 'C' }
```
À égalité, la reprise compte. Le réglage vit dans la pratique : `configuration.repriseCompte: 'reprise'`, absent pour
« le meilleur des deux ».

⚠ **À savoir.** Une reprise inscrite au tableau porte `repriseDeId`. La rétroaction de l'élève, en vue étendue, compte
les jetons de reprise utilisés par ce champ : elle comptera donc chaque reprise du tableau. La vue simple permet une
reprise par production, la pratique déclare UN jeton : avec deux reprises, la rétroaction dirait « 2 utilisés sur 1 ».
Je n'ai pas touché à ce code (fichier interdit). C'est le même sujet que la mesure F.

## P-6. L'export CSV (point 9)

« Exporter la synthèse (CSV) », au tableau et à l'écran « Note finale », produit une ligne par étudiant·e, onze
colonnes : DA, Nom, Prénom, Groupe, Cours, Trimestre, Pratique (code), Pratique (nom), Note finale (arrondie à
l'entier), Statut, Non comptées. Pour une cumulative en points : le code « SOM », le nom « Cumulative », la note du
moteur arrondie à l'entier (59), le statut « provisoire » tant que « Notes finalisées » n'est pas cochée en vue
étendue. **L'export ne contient pas les points de chaque production** : il n'a que la note. Pour une hybride en points
qui retient, le code est « STD ».

## P-7. La mesure F — séparer les jetons de délai des jetons de reprise (non codé)

**Où les deux nombres sont liés aujourd'hui.**
- La fiche n'a qu'UN champ, « jetons alloués » (`index.html:6114`, `#mat-jetons-nombre`). Elle l'écrit dans le bloc plat
  (`lireBlocJetonsMat`, `js/pratiques-gestion.js:1686`, champ `nombre`) et le remplit avec le nombre de jetons de délai
  (`:1621`).
- Le code des jetons le dédouble à la lecture (`_normaliserConfigJetons`, `js/evaluation-jetons.js:87` et `:90`) : le
  même `nombre` devient `delai.nombre` et `reprise.nombre`.
- La forme imbriquée (l'assistant, `configuration.jetons`) porte déjà deux nombres séparés.

**Ce qu'il faudrait toucher.**
1. La fiche (`index.html`, `js/pratiques-gestion.js`) : deux champs au lieu d'un, écrits dans le bloc plat sous deux
   noms (par exemple `nombreDelai`, `nombreReprise`).
2. Le code des jetons (`js/evaluation-jetons.js:87-90`) : lire ces deux noms, et retomber sur `nombre` quand ils
   manquent.
3. **Le zéro.** Quatre lectures remplacent 0 par 2 (`|| 2`) : les deux de la ligne 87-90, et `obtenirTousTypesJetons`
   (`:946` pour le délai, `:954` pour la reprise). Sans les corriger, « aucun jeton de délai » se lirait « 2 ». Les
   autres lecteurs lisent déjà 0 correctement : la disponibilité (`:319`, `:321`), la rétroaction de l'élève
   (`js/synthese-retroaction-data.js:1319-1327`), la règle de déduction (`js/pratiques/pratique-registre.js:255`).
4. La vue simple : `blocRepriseDeclaree` écrirait alors 1 reprise et 0 délai.

**Ce que devient une pratique existante** : rien, si la lecture retombe sur `nombre`. Son bloc n'a qu'un nombre ; il
continue de valoir pour les deux. Aucune réécriture. La fiche afficherait le même nombre dans ses deux champs.

**Les autres lecteurs à relire avec ce changement** : `js/evaluation-sauvegarde.js:304`, `js/evaluation-jetons.js:436`
et `:610` (les messages « Plus de jetons… »), `js/evaluation-retroaction.js:1403`,
`js/profil-etudiant-sections-affichage.js:268`, `js/pratiques/construction-attributs.js:145`.

## P-8. Les textes à relire, avec leur écran

**Posés par Cowork**

| Texte | Écran |
|---|---|
| « Points » | Résultats, formulaire d'une production |
| « Total des productions : 80 points sur 100. » · « Il manque 20 points pour arriver à 100. » · « Le total dépasse 100 de 10 points. » | Résultats, au-dessus du tableau |
| « Cette production a déjà des résultats. Chaque résultat gardera la même proportion des points. » | Résultats, formulaire d'une production |
| « Le résultat doit être entre 0 et 20. » | Résultats, sous le bandeau du tableau |
| « La note additionne les points de toutes les productions évaluées. » | Pratique de notation (la règle) ; Résultats (bandeau du tableau) |
| « L'inscription des résultats » · « Comment inscris-tu le résultat d'une production ? » · « En points » · « En niveaux » | Pratique de notation |
| « Ce groupe a déjà des résultats : la façon d'inscrire un résultat ne change plus. » | Pratique de notation |
| « Quand tu retiens des résultats, chaque résultat retenu compte autant que les autres, quel que soit le nombre de points de sa production. » | écran de l'hybride |
| « Modifier ce résultat » · « Inscrire une reprise » | Résultats, panneau d'une case |
| « Premier résultat : 12 sur 20. Reprise : 16 sur 20. » | Résultats, panneau d'une case |
| « Quel résultat compte après une reprise ? » · « Le meilleur des deux résultats » · « Le résultat de la reprise » | Pratique de notation, « La reprise » |
| « Inscris le résultat de chaque production dans un tableau : tes étudiant·es en lignes, tes productions ou tes cibles en colonnes. » | Accueil, carte 3 |

Le pluriel suit le nombre (« 1 point », « 20 points »). En niveaux, la phrase des deux résultats nomme les niveaux :
« Premier résultat : Étendu. Reprise : Développement. »

**Posés par Claude Code, faute de texte dans la consigne**

| Texte | Écran | Pourquoi |
|---|---|---|
| « Donne à la production un nombre de points : un entier de 1 à 100. » | Résultats, formulaire d'une production | le champ « Points » est obligatoire : il faut dire pourquoi rien ne s'enregistre |
| « Inscription des résultats enregistrée. » | Pratique de notation | chaque réglage dit qu'il est enregistré |
| « Touche une case pour écrire le résultat de la production. Au clavier : un chiffre pour écrire, Retour arrière pour vider, les flèches pour se déplacer. » | Résultats, sous le tableau | la phrase d'avant parlait de niveaux |
| « Cette production n'a pas encore de points. Touche son titre pour lui donner des points. » | Résultats | une production créée en niveaux, dans une pratique revenue aux points, n'a pas de points |
| « ↻ : une reprise est inscrite. Touche la case pour voir les deux résultats. » | Résultats, légende | la marque doit se lire sans survol |
| « une reprise est inscrite » | Résultats, lu par un lecteur d'écran sur la case | la marque ne dit rien à qui n'y voit pas |
| « 15 sur 20 » (la forme) | Résultats, lu par un lecteur d'écran sur la case, et dans le panneau | reprise de la forme de la phrase de Cowork |
| « Fermer » | Résultats, panneau d'une case | le panneau doit pouvoir se refermer sans rien faire |

## P-9. Source ou stock

**Source seulement.** Une pratique NEUVE naît en points ; ses productions portent des points ; ses copies portent un
pourcentage et les points écrits. **Le stock n'est pas touché** : aucune pratique, aucune production, aucune copie
existante n'est réécrite par le lot.
- Une pratique par niveaux créée avant ce lot (par l'aperçu ou en ligne) reste par niveaux : son tableau, ses
  résultats et sa note ne changent pas. Elle gagne le bloc « L'inscription des résultats », figé si elle a des résultats.
- Une cumulative par niveaux laissée libre n'est plus reprise par « Choisir la cumulative » : elle reste dans la
  bibliothèque du trimestre.
- **Trois écritures nouvelles dans des données existantes, toutes sur un geste** : « Régler » la règle d'une pratique
  en points (son type suit) ; « Régler » l'inscription ; « Régler » « Quel résultat compte après une reprise ? », qui
  marque de nouveau les cases à deux résultats des groupes qui ont cette pratique.

## P-10. Les tests

**Vitest : 992 fichiers, 12 987 essais, tous verts.** Aucun banc de note d'une pratique existante n'a été retouché.
- Neuf : `vue-simple-points-vrai-calcul.test.js`, 23 essais sur les moteurs réels (P-4).
- Étendu : `vue-simple-trois-familles.test.js`, de 43 à 52 essais (section I : le réglage d'une pratique en points).
- Mis à jour, en le disant sur place : `tableau-notation-1.test.js` (F3 : le tableau porte de nouveau des mots
  proposés, réunis sous une marque) ; `sentinelle-renommage-selection-productions.test.js` (la vue simple n'installe
  plus le modèle par niveaux).

**Break-tests du banc du vrai calcul** (huit sabotages, défaits, fichiers comparés à leur copie) :

| Sabotage | Essais rouges |
|---|---|
| V1. la copie ne porte plus le pourcentage | 13 |
| V2. « le meilleur des deux » fait toujours compter la reprise | 4 |
| V3. une sélection en points garde le moteur cumulatif | 3 |
| V4. la pratique née ne dit pas qu'elle est en points | 4 |
| V5. une case accepte un résultat au-dessus des points de la production | 1 |
| V6. toute pratique cumulative entre en vue simple | 1 |
| V7. changer « quel résultat compte » ne marque plus les paires | 2 |
| V8. inscrire une reprise écrase le premier résultat | 6 |

**Trois gardes existantes ont attrapé mon propre code, corrigé avant de pousser** : la complexité (six fonctions
passées au-dessus de 15 : huit extractions, le compte du dépôt est revenu à 433) ; les nombres à la française (une
virgule posée hors du module commun : le tableau passe maintenant par `formaterNoteNombre`) ; deux classes CSS sans
règle. **Un vrai défaut trouvé par le banc navigateur** : un chiffre tapé sur une case ouvrait le champ, mais le
chiffre suivant le remplaçait ; corrigé (le curseur se place après le chiffre).

**Playwright, Chromium seulement.**
- Neuf : `vue-simple-points.spec.js`, 4 essais (la cumulative de bout en bout, les deux hybrides en points, l'hybride
  en niveaux), tous verts.
- Les six bancs de la vue simple ensemble : **82 sur 83** au dernier passage d'ensemble ; le rouge était une attente
  de mon banc (le bloc « La reprise » porte maintenant deux lignes), ajustée, l'essai rejoué seul : vert. Je n'ai pas
  rejoué l'ensemble après cet ajustement. Les écrans épinglés à part : 2 rouges sur 2, comme sur
  `main` sous Chromium (référence WebKit) ; leur référence a reçu les écarts du lot.
- `tableau-de-notation-1.spec.js` (le tableau de la vue étendue) : 22 sur 22.
- **Les bancs qui éprouvent le tableau des niveaux y arrivent maintenant par trois gestes de plus** (une hybride avec
  reprise, « En niveaux », la reprise retirée) : c'est le seul chemin que l'écran offre vers une pratique par niveaux où
  tout compte. Un essai comptait « aucun réglage ouvert de la liste à la note » : il en compte maintenant deux, et le
  dit ; le chemin sans aucun réglage est celui de la cumulative en points.

## P-11. Ce que je n'ai pas pu vérifier

- **Rien sous WebKit, ni Safari ni iPad.** Le plus incertain : le champ de nombre d'une case. Sur l'iPad, je ne sais
  pas si le clavier décimal s'ouvre bien au toucher, si la page saute quand le tableau se redessine, ni si toucher une
  autre case pendant qu'un champ est ouvert se comporte comme sous Chromium (j'ai écrit ce cas pour un écran tactile,
  mais ne l'ai éprouvé qu'à la souris).
- **Le tableau de la vue étendue pour une pratique en points.** Il accepte maintenant ces pratiques et y reçoit des
  nombres, mais sans le panneau de la reprise. Couvert par aucun essai : je ne l'ai pas regardé.
- **La fiche de la vue étendue pour une pratique dont le type a suivi la règle** (cumulatif, puis par niveaux) : non
  regardée. La fiche n'offre peut-être pas les mêmes champs selon le type.
- **Le profil et le PDF de l'élève pour une pratique en points.** J'ai fait rendre « rien » à la norme du tableau pour
  ces pratiques, pour que le profil garde son rendu ; ce rendu, avec des résultats en points, je ne l'ai pas vu. ⚠ Une
  hybride en points qui retient est de type par niveaux, avec des copies sans niveau : ce que le PDF en montre est à
  regarder avant toute mise en ligne.
- **Le mode sombre** pour le champ de nombre, le panneau et le message hors bornes.
- **Un téléphone** : le tableau en points n'a été joué qu'à 1180 px.
- **Les bancs Playwright hors de ces sept** : non joués.

## P-12. Les gestes à faire, dans l'ordre

**Sur l'iPad**, fenêtre privée neuve.
1. Accueil : la carte 3 dit « Inscris le résultat de chaque production… ».
2. Crée la classe, puis « Pratique de notation », « Choisir la cumulative ». Le réglage montre deux blocs : la règle
   (« La note additionne les points… ») et « La reprise ». Pas de niveaux.
3. « Ouvrir le tableau », « + Production » : le champ « Points ». Laisse-le vide et touche « Ajouter » : le formulaire
   le refuse. Écris 20, ajoute. Ajoute une seconde production de 30 points.
4. Regarde : « /20 » et « /30 » sous les titres ; la ligne « Total des productions : 50 points sur 100. Il manque 50
   points… ».
5. Touche une case : **le clavier des nombres s'ouvre-t-il, sans que la page s'agrandisse ?** Écris 15, touche
   « OK » ou une autre case. Écris 12,5 dans une autre. Écris 31 dans une case de la production de 30 : « Le résultat
   doit être entre 0 et 30. », rien n'est inscrit.
6. **Pendant qu'un champ est ouvert, touche une autre case** : le premier résultat s'inscrit et l'autre case s'ouvre.
7. « Annuler » : le dernier résultat part. Vide un champ : le résultat est retiré.
8. Touche le titre de la première production, change ses points de 20 à 30 : la phrase « Chaque résultat gardera la
   même proportion… », puis 15 devient 22,5.
9. « Note finale » : la note de chaque personne. « Exporter la synthèse (CSV) ».
10. « Pratique de notation », « La reprise », « Régler », coche, « Enregistrer » : « Famille Hybride », et deux blocs de
    plus à lire (« Quel résultat compte… », « L'inscription des résultats », figée puisqu'il y a des résultats).
11. Au tableau, touche une case qui a un résultat : le panneau, « Modifier ce résultat », « Inscrire une reprise ».
    Inscris une reprise meilleure, puis une reprise moins bonne sur une autre case. Les deux cases portent « ↻ » ; la
    seconde montre encore son premier résultat. Touche-la : « Premier résultat : … Reprise : … ».
12. « La reprise », « Régler », « Le résultat de la reprise », « Enregistrer » : au tableau, la seconde case montre
    maintenant sa reprise, et la note a baissé.
13. « Nouveau groupe », « Créer un groupe d'essai », « Choisir l'hybride », coche la reprise, crée. Dans
    « L'inscription des résultats », « Régler », « En niveaux » : « Tes niveaux » paraît. Au tableau, une production
    ne demande plus de points ; inscris un niveau, touche la case de nouveau, « Inscrire une reprise », choisis un niveau.
14. Autre groupe d'essai, « Choisir l'hybride », « Je retiens les meilleurs résultats », 2. Trois productions de 20, 30
    et 50 points ; inscris 20, 15 et 10 : la note est 75, la troisième case est en contour.
15. Vue étendue : ouvre la fiche d'une de ces pratiques, le tableau de notation, le profil d'une personne. Dis ce qui
    te paraît faux.

**Sur un téléphone.**
16. Le tableau en points avec trois productions : il défile de côté, le champ de nombre reste dans l'écran.
17. Le panneau d'une case : ses trois boutons tiennent dans la largeur.

---

# AMENDEMENT 6 — après l'essai du lot des points sur l'iPad (29 nov. 2026, 15 h 00 à 15 h 25)

**Relais.** Même branche, demande de fusion n° 70, toujours en brouillon. Ce que l'essai a dit conforme n'est pas
touché. Reçus : le point 14 est accepté en attendant le calcul hybride unique ; mes huit textes sont acceptés. **Fait** :
les cinq points. **Vitest** : 12 988 sur 12 988. **Chromium** : 108 essais verts sur huit bancs ; les deux rouges sont
les écrans épinglés (référence WebKit). **Verdict WebKit** : aucun. Fichiers d'application touchés :
`js/tableau-notation.js`, `js/tableau-notation-donnees.js`, `js/vue-simple.js`, `css/tableau-notation.css`, et quatre
jetons d'`index.html`.

## A6-1. La ligne du total

Elle est maintenant DANS le tableau, juste au-dessus de la grille, sous la rangée des boutons (« + Production »,
« Annuler », « Exporter la synthèse (CSV) »). Elle n'est plus avant le titre « Tableau de notation ».

Elle ne paraît que pour une pratique en points OÙ TOUT COMPTE. Quand la pratique retient une sélection (« les plus
récents », « les meilleurs »), elle ne paraît pas. Mesuré dans le navigateur, sur une même pratique dont on change la
règle : 2 meilleurs, pas de ligne ; « Tous les résultats comptent », « Total des productions : 100 points sur 100. » ;
2 plus récents, plus de ligne.

## A6-2. Le clavier des nombres

**Ce que le champ portait** au commit `b0d37d655` : `type="text" inputmode="decimal" autocomplete="off" maxlength="5"`.
La demande de saisie décimale y était donc déjà.

**Ce que je pose en plus** :

| Attribut | Pourquoi |
|---|---|
| `pattern="[0-9]*[.,]?[0-9]*"` | le signal que Safari suivait pour le clavier des chiffres avant de connaître `inputmode` |
| `enterkeyhint="done"` | la touche d'entrée dit « OK » : elle inscrit le résultat |
| `autocorrect="off"`, `autocapitalize="off"`, `spellcheck="false"` | ce champ ne reçoit jamais de mots : ni correction, ni majuscule, ni suggestion |

Le type reste `text` et le texte fait 16 px (la page ne s'agrandit pas à l'ouverture).

**Ce que je ne peux pas vérifier sans iPad, et ce que je ne sais pas.** Je ne sais pas pourquoi l'iPad a montré le
clavier complet alors que le champ demandait déjà la saisie décimale ; je ne peux donc pas promettre que ces ajouts
suffisent. Deux choses à regarder à l'essai :
- sur un iPad, il n'existe pas de petit pavé de chiffres comme sur un téléphone : la saisie décimale ouvre le clavier
  de pleine largeur, placé sur son plan des chiffres. Si c'est ce que tu as vu (les chiffres en haut, pas les lettres),
  c'est le comportement attendu d'iPadOS, et je ne peux pas le changer ;
- si le clavier s'ouvre encore sur les LETTRES, la voie qui reste est `type="number"`. Je ne l'ai pas prise : selon la
  langue du navigateur, ce type refuse la virgule ou le point, et il ajoute des flèches. C'est une décision à prendre
  avec un iPad en main.

## A6-3. « Modifier ce résultat » quand il y a deux résultats

**Ce que le bouton modifiait** : la reprise, toujours. Et il avait un défaut que je n'avais pas vu : le champ s'ouvrait
sur le résultat que la case MONTRE (celui qui compte), pas sur celui de la reprise. Avec « le meilleur des deux » et
une reprise moins bonne, on voyait 24 dans le champ alors qu'on modifiait la reprise, qui valait 12.

**Maintenant.** Une case à deux résultats offre « Modifier le premier résultat » et « Modifier la reprise ». Le champ
s'ouvre sur le résultat qu'on modifie. L'autre résultat n'est pas touché ; la marque de celui qui compte suit. En
niveaux, les deux mêmes boutons, puis les niveaux de la colonne. Une case à un seul résultat garde « Modifier ce
résultat ».

**Deux choix, décidés seul** :
- vider le champ de « Modifier le premier résultat » ne retire rien : un premier résultat ne se retire pas tant que sa
  reprise est là. Vider le champ de « Modifier la reprise » retire la reprise, comme avant ;
- au clavier, en niveaux, la lettre d'un niveau tapée sur une case à deux résultats modifie la reprise, comme avant.

## A6-4. La phrase de « Tes niveaux »

« Dans cette pratique, tu inscris le résultat d'une production en choisissant un niveau. Chaque niveau vaut un nombre
de points, et ce sont ces points qui se cumulent. »

## A6-5. Le panneau d'une case, sur un vrai groupe

**Comment.** Le panneau n'est plus dans le fil de la page au-dessus du tableau : il est ANCRÉ AU BAS DE L'ÉCRAN, juste
au-dessus du témoin « Enregistré ». Il se voit donc où qu'on soit dans le tableau, sans que la page saute. Si la case
touchée se trouve là où le panneau s'ouvre, la page monte de ce qu'il faut pour que la case reste visible au-dessus de
lui. Tant qu'il est ouvert, le tableau reçoit une marge du bas de sa hauteur : la dernière rangée se fait défiler
au-dessus de lui. Le message d'une saisie refusée (« Le résultat doit être entre 0 et 30. ») est au même endroit, pour
la même raison : avec trente personnes, il s'affichait lui aussi hors de l'écran.

**Ce que j'ai essayé d'abord, et qui ne tient pas** : garder le panneau en haut, collé sous l'en-tête. Mesuré avec
trente personnes : à 1 640 px de défilement, le panneau était à 1 296 px au-dessus de l'écran. Dans la vue simple,
l'en-tête de l'application lui-même ne reste pas en vue quand la page défile.

**Éprouvé avec trente personnes fictives** (« Personne Fictif01 » à « Personne Fictif30 »), une hybride avec reprise,
deux productions, sur la dernière rangée, la quinzième et la première :

| Écran | Rangée 30 : la case, puis le panneau (px depuis le haut) | Le panneau et la case se voient ensemble |
|---|---|---|
| 1180 × 820 | case 604 à 650, panneau 672 à 768 | oui, aux trois rangées |
| 820 × 1180 | case 964 à 1010, panneau 1032 à 1128 | oui, aux trois rangées |
| 390 × 844 | case 558 à 604, panneau 644 à 792 | oui, aux trois rangées |

⚠ **Deux limites.** Sur un téléphone, les trois boutons du panneau passent sur deux lignes : il fait 148 px de haut au
lieu de 96. Et je n'ai pas éprouvé le panneau avec le clavier de l'iPad ouvert : il ne devrait pas l'être (le panneau
n'a que des boutons, le champ de nombre s'ouvre ensuite dans la case), mais je ne l'ai pas vu.

## A6-6. Les textes à relire

| Texte | Posé par | Écran |
|---|---|---|
| « Modifier le premier résultat » | Cowork | Résultats, panneau d'une case à deux résultats |
| « Modifier la reprise » | Cowork | le même |
| « Dans cette pratique, tu inscris le résultat d'une production en choisissant un niveau. Chaque niveau vaut un nombre de points, et ce sont ces points qui se cumulent. » | Grégoire | Pratique de notation, « Tes niveaux » |

Aucun texte neuf de ma main.

## A6-7. Les tests

**Vitest : 12 988 essais, tous verts.** Le banc du vrai calcul gagne un essai (« Modifier le premier résultat » et
« Modifier la reprise », notes à la main : 62 et 77). Une garde existante a attrapé mon code avant le push : une
variable CSS posée par le script sans valeur de départ dans la feuille de style ; définie.

**Playwright, Chromium seulement** : `vue-simple-points.spec.js` passe de 4 à 7 essais (les trois essais à trente
personnes), tous verts. Huit bancs ensemble (la vue simple, les trois familles, les points, le niveau sans seuils, le
menu de la démo, le modèle par standards, le tableau de la vue étendue, les écrans épinglés) : **108 verts, 2 rouges**,
les écrans épinglés. Leur référence a reçu un fragment : la phrase de « Tes niveaux ».

**Break-tests** (cinq sabotages, défaits, fichiers comparés à leur copie) :

| Sabotage | Essais rouges |
|---|---|
| W1. la zone de la case n'est plus ancrée à l'écran | 3 (les trois essais à trente personnes) |
| W2. « Modifier le premier résultat » modifie la reprise | 1 |
| W3. la ligne du total paraît même quand la pratique retient | 1 |
| W4. le champ s'ouvre sur le résultat que la case montre, pas sur celui qu'on modifie | 1 |
| W5. le champ ne demande plus la saisie décimale | 1 |

## A6-8. Ce que je n'ai pas pu vérifier

- **Rien sous Safari ni sur l'iPad.** Le clavier (A6-2) est le point que je ne peux pas trancher d'ici.
- **Le panneau ancré au bas de l'écran sur un iPad** : la zone sûre du bas de l'écran est prise en compte dans la
  feuille de style, mais je ne l'ai pas vue sur un appareil.
- **Le mode sombre** du panneau et du message.
- **Le tableau de la vue étendue pour une pratique en points** : le message et le panneau y sont aussi ancrés au bas
  de l'écran ; non regardé.

## A6-9. Les gestes que Grégoire n'a pas encore faits (liste à jour)

**Sur l'iPad.**
1. **Le clavier.** Touche une case d'une pratique en points : le clavier s'ouvre-t-il sur les chiffres ? Dis si tu vois
   les chiffres ou les lettres.
2. **Le total.** Cumulative en points, deux productions : la ligne se lit sous les boutons, juste au-dessus du tableau.
   Hybride aux 2 meilleurs : pas de ligne.
3. **Deux résultats.** Une case qui porte « ↻ » : « Modifier le premier résultat » ouvre le champ sur le premier
   résultat, « Modifier la reprise » sur celui de la reprise.
4. **Trente personnes.** Colle une liste de trente lignes, crée une hybride avec reprise, inscris un résultat sur la
   dernière personne, retouche sa case : le panneau paraît en bas de l'écran, la case reste visible au-dessus.
5. **Changer les points d'une production déjà notée** : touche son titre, passe de 20 à 30 : la phrase « Chaque
   résultat gardera la même proportion… », puis 15 se lit 22,5.
6. **« Annuler »** : après une inscription, après un champ vidé, après une reprise inscrite (la case revient à son
   premier résultat).
7. **« Note finale »** et **« Exporter la synthèse (CSV) »** pour une cumulative en points : la note de chaque
   personne ; le fichier porte la note arrondie, pas les points de chaque production.
8. **La vue étendue, pour une pratique en points** (rien de cela n'a été regardé) :
   - la fiche, dans Conception › Pratiques de notation, pour une cumulative en points, puis pour une hybride qui
     retient (le moteur par niveaux) ;
   - le tableau de notation de la vue étendue ;
   - le profil d'une personne ;
   - le PDF de l'élève — celui d'une hybride en points qui retient est le plus incertain : ses copies portent un
     pourcentage et aucun niveau.
9. **Le mode sombre** : le champ de nombre, le panneau, le message.

**Sur un téléphone.**
10. Le tableau en points avec trois productions : il défile de côté, le champ de nombre reste dans l'écran.
11. Le panneau d'une case : ses boutons passent sur deux lignes ; la case reste visible au-dessus.
12. La barre du haut : « Note finale » ne se voit qu'en la faisant défiler (non corrigé).

---

# AMENDEMENT 7 — « Annuler » après un changement de points (29 nov. 2026, soir)

## A7-1. La mesure

**Mesuré, dans le code et à l'écran (Chromium) : c'est bien ce qui se passe.** « Annuler » ne garde en mémoire qu'un
seul geste, le dernier fait dans une case du tableau (`_dernierGeste`, `js/tableau-notation.js`). Changer les points
d'une production écrit ailleurs (`enregistrerColonne`, `js/vue-simple.js`) et n'entre pas dans cette mémoire. Après
les trois gestes de Grégoire, « Annuler » défaisait donc l'inscription du 17 : la case revenait à « + », la copie
était retirée, les points restaient à 60.

## A7-2. Ce qui change

- `js/tableau-notation.js` : une fonction neuve, `oublierLeDernierGeste`, vide la mémoire et grise le bouton.
- `js/vue-simple.js` : chaque geste de la vue simple qui écrit hors des cases l'appelle après une écriture réussie.
- Le changement de points n'entre pas dans la mémoire d'« Annuler », comme demandé.
- Aucun texte neuf, aucun texte modifié. Aucune donnée touchée : la réparation retire une possibilité, elle n'écrit rien.

**Source ou stock :** source seulement. Un résultat déjà retiré par ce saut avant la réparation n'est pas rétabli ;
il se réinscrit dans la case.

## A7-3. Les autres gestes examinés

Même montage pour chacun : une personne, deux productions, 17 inscrit, puis le geste, puis « Annuler ».

| Geste | « Annuler » AVANT la réparation | APRÈS |
|---|---|---|
| Changer les points d'une production | actif ; retire le 17 | grisé ; la case garde son résultat |
| Renommer une production | actif ; retire le 17 | grisé |
| Changer la date d'une production | actif ; retire le 17 | grisé |
| Ajouter une production | actif ; retire le 17 | grisé |
| Retirer une colonne vide | actif ; retire le 17 | grisé |
| Changer la règle par « Régler » | actif ; retire le 17 | grisé |
| Offrir la reprise par « Régler » | actif ; retire le 17 | grisé |
| Aller à un autre écran et revenir (rien n'est écrit) | actif ; retire le 17 | **inchangé** : actif, retire le 17 |

Les sept premiers exposaient au même saut : ils reçoivent la même réparation. Le huitième n'écrit rien : « Annuler »
y défait bien le dernier geste fait, je l'ai laissé.

**Ce que j'ai décidé seul.** L'oubli est posé au point commun où la vue simple écrit la pratique (`_ecrirePratique`),
pas geste par geste : tout réglage qui écrit la pratique grise donc « Annuler », y compris ceux que je n'ai pas
rejoués un à un (les niveaux, l'inscription en points ou en niveaux). Un réglage qui n'écrit rien ne le grise pas.

## A7-4. Les essais

`tests/integration/vue-simple-points.spec.js`, sept essais neufs (Chromium) :
- les trois gestes de Grégoire : la case garde 20, le total dit 109, « Annuler » est grisé ; le bouton forcé et le
  raccourci clavier ne retirent rien ; une inscription neuve se défait ensuite comme avant ;
- cinq essais, un par geste : renommer, ajouter, retirer une colonne vide, la règle, la reprise ;
- un essai qui tient l'autre bord : sans geste hors des cases, « Annuler » défait toujours la dernière inscription,
  même après un détour par un autre écran.

**Sabotage.** `_oublierLeGesteDuTableau` rendue muette : les six premiers essais rougissent sur « Annuler est grisé »,
le septième reste vert. Fichier restauré, vérifié octet pour octet.

**Bancs.** Vitest entier : 992 fichiers, 12 988 essais, verts. Playwright sous Chromium, les quatre bancs de la vue
simple : 85 essais verts. Aucun essai existant ne dépendait de l'ancien comportement.

## A7-5. Ce que je n'ai pas pu vérifier

- **Safari et l'iPad** : tout est mesuré sous Chromium. Le geste à refaire sur l'iPad est celui de 16 h 39.
- **Le changement de date** : mesuré à la sonde (grisé), sans essai gardé à part ; il passe par le même
  `enregistrerColonne` que le nom et les points.
- **La vue étendue** : son tableau de notation a le même « Annuler » à un seul geste. Je n'ai pas examiné quels gestes
  de la vue étendue écrivent hors des cases. Inscrire et continuer, si Grégoire le veut : hors de cet amendement.
