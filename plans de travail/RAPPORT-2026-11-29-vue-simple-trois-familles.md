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
