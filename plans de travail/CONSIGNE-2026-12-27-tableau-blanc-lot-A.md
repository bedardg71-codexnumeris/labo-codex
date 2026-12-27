# Consigne de codage : tableau blanc, lot A (nom et rangement)

**État** : consigne rédigée à la demande de Grégoire (27 déc. 2026, 13 h 18). **FEU VERT DE CODAGE donné par Grégoire (27 déc., 14 h 02).** Commencer une fois la 1.306 codée, sur son sommet ; le numéro de version reste à choisir avec lui. Codage : Fable. PR en brouillon ; ni fusion, ni release.
**À lire** : `CADRAGE-2026-12-27-tableau-blanc.md`, § 2 à 4. Lu au code sur `main` 3bcb20e (1.304.0) et sur le sommet de la 1.305 (PR 320, 38ff97b). **Relire les fichiers visés après la 1.306.**

## 1. Le but

1. L'outil « Modélisation » (Labo › Animation) s'appelle « Tableau blanc ».
2. Ses documents se rangent par trimestre et par groupe.
3. Les documents et annotations d'avant se retrouvent ensemble, sans perte.

Hors du lot : tableau vide, fonds, déplacement, photos, vidéo, signes, menu des tableaux, sortie PDF, retouche de la barre d'outils.

## 2. Le défaut, mesuré

`fichiersModelisation` n'est pas au registre des trimestres : `cle()` la rend sans préfixe, donc commune à tous les trimestres et à la démo. `annotationsTravaux` est rangée par trimestre.

Mesuré sous Chromium le 27 déc. (`mesure-lot-a.mjs`, données fictives), document annoté à l'automne, hiver actif :

| Code | Documents affichés | Annotation retrouvée |
|---|---|---|
| `main` actuel | oui | **non** |
| Nom ajouté au registre, appareil déjà en service | **aucun** (la liste reste sous l'ancienne clé, que plus rien ne lit) | non |
| Même ajout, drapeau de rapatriement absent, ou `calendrierComplet` sans préfixe | tous versés à l'hiver | **non**, elle est restée à l'automne |

⛔ **Ajouter le nom au registre ne suffit donc pas** et aggrave le défaut. Il faut une répartition propre à cette liste.

## 3. Le rangement

- Clé `<trimestre>_fichiersModelisation`, inscrite à `CLES_NAMESPACEES` (`js/trimestres.js`). **Garder ce nom** : le codex, les fichiers restés et la démo le reconnaissent déjà avec un préfixe.
- Le groupe est un champ de la fiche, `groupeCoursId`, pas un morceau de la clé. À l'ouverture d'un document, y écrire l'id de `groupeCoursActif`. En mode cours (`modeCours: true`, `id: null`) ou sans groupe : ne rien écrire, le document est commun.
- **Affichés** : les documents du groupe actif et les documents communs. Est commun un document sans groupe, ou dont le groupe n'existe plus dans le trimestre ; sans cette règle, supprimer un groupe rendrait ses documents introuvables. En mode cours : les communs et ceux de tous les groupes du cours.
- Le compteur et les flèches « fichier précédent / suivant » suivent la liste affichée. L'enregistrement écrit toujours la liste **entière** du trimestre, jamais la liste filtrée.
- La liste vit en mémoire dans `modelisation.js`. La relire avant chaque écriture, et quand le groupe ou le trimestre change alors que l'outil est affiché (`_rafraichirVuesContextDependantes`, `js/trimestre-v2-orchestre.js`) ; fermer alors un document qui n'est plus dans la liste. Sinon, celle de l'automne s'écrit sur celle de l'hiver.

## 4. La reprise de l'existant

Une fonction pure calcule le plan, une autre l'écrit. Pour chaque document de l'ancienne liste commune :

1. il va dans **chaque** trimestre dont `annotationsTravaux` porte pour lui un contenu réel (règle de `travauxUI.annotationContientDuContenu`), démo comprise (`demo_`) ;
2. sans annotation : dans le trimestre dont les dates contiennent `dateImport` ;
3. sinon : dans le trimestre réel actif.

Il arrive sans `groupeCoursId`, donc commun : rien ne dit à quel groupe il a servi.

**Règles d'écriture**
- Réunir par `id` ; une fiche déjà en place garde sa version.
- Écrire, vider la file (`db.flush()`), relire chaque copie, puis seulement retirer l'ancienne clé. Un échec laisse tout en place. Modèle : `migrerCartouchesVersNamespace`.
- **Pas de drapeau « fait »** : la présence de l'ancienne clé déclenche la reprise. Un vieux codex ouvert ou fusionné la ramène ; la reprise doit rejouer après `Codex.charger`, après une fusion et au démarrage.
- Sans trimestre réel : ne rien faire. L'ancienne clé est alors la bonne.
- Aucun fichier (blob), aucune annotation ni vignette n'est déplacé ou réécrit.
- Un trimestre clos reçoit ses documents : c'est un rangement, pas un geste de l'usager.

**Les boucles existantes.** `forcerMigration`, `migrerResidusClesNues` et `migrerVersMultiTrimestres` versent tout au trimestre actif : elles doivent sauter cette clé. Attention, `CLES_SANS_RAPATRIEMENT` la retirerait aussi de `travailSansTrimestre`, qui avertit avant d'effacer le travail fait sans trimestre ; elle doit y rester. Il faut donc une exclusion distincte. Ajouter ses mots à `MOTS_DU_TRAVAIL_SANS_TRIMESTRE`.

## 5. Les autres endroits touchés

| Où | Quoi |
|---|---|
| `supprimerFichierModelisation` | Un document peut maintenant être dans deux trimestres sous le même id. Ne retirer le fichier et sa vignette que si aucune autre liste ne le désigne (`Codex.idsReferencesParLesListes`). |
| `js/codex.js`, `LISTES_DU_DEMO` | Ajouter `demo_fichiersModelisation`, sinon un document ouvert en démo n'est plus reconnu comme tel. |
| `js/demo-activation.js`, `LISTES_DES_COPIES_DU_DEMO` | L'ajouter aussi. Le nombre du bouton « Retirer les productions importées » compte les productions seulement ; vérifier ce que devient un document annoté en démo. |
| `js/reserve.js` | Donner une règle au nom, sinon le banc #1021 rougit. Proposé : exclu de l'archive d'un groupe, comme aujourd'hui, avec le motif. |
| `js/codex-data-anonyme.js`, `CLES_LAISSEES` | L'inscrire : les documents ne partent pas. |
| `js/modelisation.js`, badges | `nomFichier` est inséré dans le HTML sans être échappé (lu au code). L'échapper, puisque la fonction est retouchée. |

Un codex écrit par cette version, ouvert dans une version plus ancienne, n'y montrera pas ces documents. À dire au rapport.

## 5 bis. Reprendre un document (approuvé par Grégoire, 27 déc., 14 h 01)

- Un bouton « Reprendre… », à côté de « + Ouvrir », ouvre une fenêtre de Luciole : les documents des autres groupes et des autres trimestres, rangés par trimestre puis par groupe, avec leur vignette. Ceux qui sont déjà affichés n'y sont pas. Aucun autre document : le bouton est inactif, sa bulle dit pourquoi.
- Choisir un document en pose une **copie sans annotations** dans le groupe affiché (commune en mode cours), puis l'ouvre. L'original et ses annotations ne changent pas.
- La copie a un nouvel id `FM_`, son propre fichier et sa vignette. Écrire le fichier d'abord, la fiche ensuite. Fichier absent ou espace insuffisant : le dire, ne rien créer.
- Un trimestre clos peut être la source, jamais la destination. La démo et les vrais trimestres ne se voient pas l'un l'autre.
- Conséquence : chaque reprise ajoute le poids du fichier au codex. La bibliothèque (lot C2) évitera ce doublon.
- Mots proposés : bouton « Reprendre… » ; bulle « Reprendre un document d'un autre groupe ou trimestre, sans ses annotations » ; titre de la fenêtre « Reprendre un document ».

## 6. Les mots

**Changent**, sous réserve de la validation de Grégoire :

| Où | Avant | Après |
|---|---|---|
| Bouton de la rangée (`index.html`, ~8987) | Modélisation | Tableau blanc |
| Aide, titre et renvoi (~11393 et ~11413) | Questions flash, tirage au sort, équipes et modélisation | Questions flash, tirage au sort, équipes et tableau blanc |
| Aide, ligne de l'outil (~11423) | « Modélisation » : « + Ouvrir » charge un document… | « Tableau blanc » : même phrase, puis « Chaque document reste avec le groupe et le trimestre où tu l'as ouvert. » |
| Refus en trimestre clos (`modelisation.js`) | Ouvrir / Supprimer un fichier de modélisation | Ouvrir / Supprimer un document du tableau blanc |
| Compte rendu de fusion (`codex.js`, `MOTS_DES_ELEMENTS`) | production(s) de modélisation | document(s) du tableau blanc |
| Travail sans trimestre (`codex.js`) | (absent) | document(s) du tableau blanc |

L'infobulle `outil-modelisation` ne dit pas le nom : inchangée. Ligne des Nouvelles : à proposer à Grégoire, pas à écrire.

**Ne changent pas** : la Modélisation comme étape de l'enseignement explicite (bloc de la carte, `guides-pedagogiques.js`, glossaire) ; « la Modélisation » des parcours (« Je regarde ») ; les anciennes Nouvelles ; les identifiants, clés et noms de fichiers du code (`data-param="modelisation"`, `modelisation.js`, `model-…`). ⛔ Aucun remplacement global.

## 7. Les preuves

1. Les quatre cas du § 2, rouges avant, verts après : l'annotation d'automne se retrouve à l'automne et l'hiver ne montre pas le document.
2. Document annoté dans deux trimestres : présent dans les deux ; supprimé dans l'un, il s'ouvre encore dans l'autre.
3. Reprise jouée deux fois : même résultat. Relecture qui échoue : l'ancienne clé reste.
4. Codex d'avant, ouvert puis fusionné, sur un appareil déjà repris : rien de perdu, rien en double. Espace sans trimestre : l'avertissement nomme les documents.
5. Deux groupes : un document ouvert dans l'un ne paraît pas dans l'autre ; un document commun paraît dans les deux ; mode cours ; groupe supprimé.
6. Groupe changé pendant qu'un document est ouvert : aucun trait ni aucune liste écrits au mauvais endroit.
7. Trimestre supprimé, trimestre clos, démo ouverte puis quittée.
8. Reprise d'un document : autre groupe, autre trimestre, trimestre clos en source ; original intact, copie sans trait ; supprimer l'un laisse l'autre s'ouvrir ; fichier absent.
9. Annoter inchangé : mêmes bancs avant et après, dont `modelisation-jumelle-d-annoter` et `modelisation-annoter-le-document-1380`.

Bancs à adapter, car ils décrivent l'ancien état : `codex-1014-codex-complet` (il affirme que la clé est commune), `navigation-animation-rythme-1237`, les sentinelles de l'Aide, #1140 et #1021. Dire au rapport chaque attente changée. Vitest entier, Chromium pour les bancs touchés ; le verdict WebKit revient à l'assemblage.

**Essai de Grégoire avant l'assemblage** : sur une copie de son codex, passer à l'hiver, revenir à l'automne, retrouver ses annotations.

## 8. Ce qui reste à décider

1. Le numéro de version.
2. Les mots des § 5 bis et 6, à valider avant l'assemblage.
