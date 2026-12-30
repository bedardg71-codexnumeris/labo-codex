# Rapport — Tableau blanc, lot C2-a : la bibliothèque de tableaux modèles

28 décembre 2026. Consigne : `/mnt/project-files/tableau-blanc/CONSIGNE-2026-12-28-lot-C2.md`. Branche `lot/tableau-blanc-c2-a`, empilée sur `lot/tableau-blanc-c-b` (PR 344, sommet `5959359`). PR en brouillon ; rien n'est fusionné, aucune version n'est choisie. **Le lot C2-b (export et import `.luciole`) n'est pas commencé** : il attend l'essai de Grégoire sur l'iPad.

## 1. Ce que le lot fait

- **« Garder en bibliothèque »**, dans le menu des tableaux (une icône par rangée) et dans la fenêtre de la bibliothèque. Une fenêtre demande le nom du modèle et porte la case « Avec ce qui est écrit », cochée. C'est une copie : le tableau du groupe ne change pas. Si le tableau porte des images, une phrase rappelle de ne pas garder d'image d'élève.
- **Déjà gardé** : quand le tableau est lié à un modèle, la fenêtre offre « Remplacer le modèle » ou « Garder comme un nouveau modèle ». Rien n'est présélectionné et « Garder » attend le choix.
- **« Utiliser dans ce trimestre »** : un tableau neuf dans le groupe affiché, qui s'ouvre. Il prend le nom du modèle, avec « (2) » si ce nom est déjà pris dans le groupe.
- **La fenêtre « Bibliothèque de tableaux »** s'ouvre du menu des tableaux et de l'écran vide. À gauche, les tableaux que voit le groupe affiché ; à droite, les modèles, le plus récent d'abord, avec leur nom, leur date, leur nombre d'images et une petite vue. Dossiers comme dans les autres bibliothèques. Un modèle se renomme, se classe et se supprime ; il ne se modifie pas sur place.
- **Une source « fournie par Luciole »** est prévue (un modèle `source: 'luciole'` ne se renomme pas, ne se supprime pas, ne se remplace pas). Aucun modèle n'est fourni.

## 2. Comment

- Deux modules neufs : `js/tableau-blanc-bibliotheque.js` (le rangement, seul point d'accès aux trois clés) et `js/tableau-blanc-bibliotheque-ui.js` (la fenêtre, par `BibliothequeUI.creerFenetreDeuxColonnes`, et les gestes).
- Trois clés **globales**, inscrites à `CLES_GLOBALES` et à `docs/DATA-OWNERSHIP.md` : `bibliothequeTableaux` (les fiches), `bibliothequeTableau_<id>` (le contenu, lu à la demande : `CLE_A_LA_DEMANDE` de `js/db.js`), `imagesTableauxBibliotheque` (la liste de fichiers, ajoutée à `LISTES_DE_FICHIERS` de `js/codex.js`).
- **Aucun fichier d'image n'est copié.** « Garder » inscrit les fiches des images à la liste de la bibliothèque, puis écrit le contenu, puis la fiche du modèle. « Utiliser » inscrit les fiches à la liste du trimestre d'arrivée, puis le contenu, puis la fiche du tableau. Un échec en route défait ce qui vient d'être inscrit et ne laisse rien à moitié.
- **La petite vue** est dessinée par le moteur du tableau lui-même (un moteur hors de l'écran, sur « Tout voir »), rangée comme un fichier JPEG de 480 × 360 (`TV_…`) que la liste de la bibliothèque désigne. Elle n'est lue qu'à l'ouverture de la fenêtre.
- **Codex** : la règle qui lie une fiche de tableau à son contenu à la réunion de deux codex est généralisée (`LISTES_A_CONTENU`) : un modèle est une seule rangée, fiche et contenu ensemble ; ses images suivent par la liste de fichiers.
- **Libérer un fichier** : `libererImages` de la bibliothèque sort un fichier de sa liste quand plus aucun modèle ne le nomme, puis du magasin seulement si plus aucune liste d'aucun trimestre ne le désigne (la règle du lot C, avec une liste de plus).
- Retouches : `js/tableau-blanc-tableaux.js` (`nomDuTirage`, `inscrireFichesDImages`, champ `modele` de la fiche), `js/tableau-blanc-moteur.js` (`couches()`), `js/tableau-blanc-menu.js`, `js/modelisation.js` (`ouvrirTableauCree`), `js/demo-activation.js`, `js/codex-data-anonyme.js`, `js/trimestres.js`, `styles.css`, `index.html` (jetons `?v=20261228p`).

## 3. Source et stock

Le lot n'écrit que des clés neuves. Aucun tableau existant n'est réécrit : « déjà gardé » se reconnaît par le champ `gardeDe` du modèle ou le champ `modele` d'un tableau tiré, sans rien écrire au trimestre d'origine. Rien à réparer chez personne.

## 4. Ce que deviennent les modèles ailleurs

| Où | Ce qui se passe | Preuve |
|---|---|---|
| Suppression du trimestre d'origine, « Clore définitivement » d'un autre | les photos restent, le modèle utilisé les montre | banc Chromium, premier essai |
| Codex complet | fiches, contenus, images et petites vues partent ; rouverts par l'écran sur un appareil vide | banc Chromium |
| Codex d'un seul trimestre | les modèles partent (règle des autres bibliothèques : les clés globales y sont toujours) | lecture du code, pas d'essai neuf |
| Archive d'un groupe | les modèles ne partent pas (règle des autres bibliothèques) | lecture du code, pas d'essai neuf |
| Fichier anonymisé | rien ne part ; le rapport nomme les trois clés et leur motif | Vitest |
| Démo | « Garder » n'est pas offert et refuse ; « Utiliser » est permis ; « Retirer les productions importées » ne prend pas les fichiers de la bibliothèque | banc Chromium, Vitest |
| Trimestre clos | garder permis, utiliser refusé | banc Chromium |
| « Fichiers restés » | ni l'image ni la petite vue d'un modèle n'y paraissent | Vitest |
| Version plus ancienne (1.308.0 de `main`) qui ouvre un codex du lot | elle garde les trois clés telles quelles, mais **pas les fichiers** (images et petite vue). Réenregistré par elle puis rouvert par le lot : le modèle et son contenu sont là, ses images sont absentes de l'appareil | mesuré, `mesure-version-anterieure-c2.mjs` |

## 5. Preuves

- **Vitest entier : 16 944 verts** (1 212 fichiers). Banc neuf `tests/unit/tableau-blanc-bibliotheque.test.js` (29 essais) et deux essais ajoutés à `codex-data-anonyme.test.js`.
- **Banc neuf Chromium** `tests/integration/tableau-blanc-bibliotheque.spec.js` : 8 essais verts. Le premier est le cas de la consigne : un tableau à deux photos gardé, son trimestre supprimé, un autre clos définitivement, la page rechargée, le modèle utilisé depuis l'écran vide montre ses photos.
- **Protections retirées : 22, toutes font rougir un essai** (14 en Vitest, 8 au navigateur) : la garde de la démo, l'échec défait, l'inscription des images à l'arrivée, la case décochée, les fichiers d'un modèle remplacé, le modèle fourni, la liste de fichiers du codex (Vitest et vraie page), le lien fiche-contenu à la réunion, la lecture à la demande (Vitest et vraie page), les clés globales, la liste relevée au retrait des copies du démo (Vitest et vraie page), le fichier anonymisé, l'ordre fiche-contenu, les autres modèles dans `libererImages`, le refus du trimestre clos, le geste caché en démo, « Garder » sans choix, le tableau enregistré avant d'être gardé. Une première version de l'essai de la démo ne mordait pas (la protection porte sur le retrait des copies du démo, pas sur la sortie de la démo) : l'essai a été corrigé.
- **Bancs voisins, Chromium** (tableau blanc, Modélisation, codex, démo, « Clore définitivement », bibliothèques en deux colonnes, dossiers) : 176 verts, 9 passés, 2 rouges. **Les deux rouges le sont déjà sur le sommet de C-b** (`tableau-blanc-images.spec.js:416` et `:484`, rejoués sur `5959359` dans ce conteneur) : voir § 6.
- **Mesure, 40 modèles** (650 traits, deux images et une vue chacun ; 25,7 Mo de contenus, 5,3 Mo de fichiers ; Chromium du nuage, ramasse-miettes forcé, `mesure-lot-c2-a.mjs`) : démarrage 566 ms contre 585 ms sans modèle (médiane de cinq, l'écart est dans le bruit) ; mémoire 30 Mo contre 30 Mo ; aucun contenu de modèle en mémoire au démarrage ; la fenêtre s'ouvre en 106 ms avec ses 40 vues ; mémoire 31 Mo fenêtre ouverte puis fermée ; « Utiliser » un modèle de 652 objets : 170 ms.
- **Captures** à 820 et 1 180 px, en clair et en sombre : `/mnt/project-files/tableau-blanc/lot-c2/captures/` (écran vide, menu des tableaux, « Garder », « déjà gardé », la fenêtre).
- **Pas joué** : Safari et WebKit, l'iPad, le Pencil. Un vert Chromium est un indice, pas un verdict Safari.

## 6. Trouvailles en chemin

1. **Deux essais de `tableau-blanc-images.spec.js` (lignes 416 et 484) sont rouges sur le sommet de C-b** dans ce conteneur (« l'encre est repeinte, toute » ; « le trait s'allonge comme l'image »). Code étranger au lot. **Issue : inscrire et continuer** ; signalé au fil du cadrage, à remettre au fil de C-b. **Suite (28 déc., 15 h 13)** : le fil de C-b a trouvé une fragilité du banc (lecture du canevas avant la peinture), l'a corrigée (`a93c09f`) ; le sommet de C-b (`bf0cd09`) est fusionné ici et les deux essais sont verts.
2. **Après la réunion de deux codex où le même modèle a été remplacé des deux côtés**, la petite vue du côté qui n'est pas retenu reste désignée par la liste de la bibliothèque (quelques dizaines de Ko, jamais montrée). **Issue : commenter et oublier** tant qu'aucun symptôme n'est vécu.
3. **Le menu des tableaux** passait le nom d'un tableau sur trois lignes avec un quatrième geste par rangée. Mon propre lot : corrigé (menu élargi à 420 px, borné à la largeur de l'écran).
4. À 1 180 px, dans la colonne de droite de la fenêtre, un nom de modèle long passe sur deux lignes à côté du bouton « Utiliser dans ce trimestre ». Rien ne déborde. Laissé tel quel.

## 7. À valider par Grégoire

**Les mots**

1. Les gestes : « Garder en bibliothèque », « Bibliothèque de tableaux… » (menu des tableaux et écran vide), « Utiliser dans ce trimestre ».
2. La fenêtre : « Bibliothèque de tableaux » ; « Dans ce trimestre » · « Les tableaux de ce groupe. En garder un dans ta bibliothèque ne le change pas. » ; « Dans ta bibliothèque » · « Les tableaux modèles que tu gardes pour tous tes groupes et tous tes trimestres. Pour en changer un : utilise-le, travaille-le, puis remplace le modèle. »
3. Les listes vides : « Ta bibliothèque est vide. Garde-y un tableau de ce trimestre pour le retrouver plus tard. » ; « Aucun tableau pour ce groupe. Ouvre un tableau vide avec « + Tableau », ou prends-en un dans ta bibliothèque. »
4. La fenêtre « Garder en bibliothèque » : « Une copie de ce tableau sera rangée dans ta bibliothèque, hors de tout trimestre. Le tableau de ce groupe ne change pas. » ; « Nom du modèle » ; « Avec ce qui est écrit » ; « Garder ».
5. Le rappel : « Ce tableau porte 2 images. Un modèle sert à plusieurs groupes : n'y garde pas d'image qui montre un élève ou son nom. »
6. Déjà gardé : « Ce tableau est déjà lié à un modèle de ta bibliothèque. Remplacer le modèle ne change pas les tableaux déjà tirés de lui. » ; « Remplacer le modèle « … » » ; « Garder comme un nouveau modèle ».
7. Les confirmations : « Tableau gardé » · « « … » est dans ta bibliothèque. » ; « Modèle remplacé » · « « … » est à jour dans ta bibliothèque. Les tableaux déjà tirés de lui n'ont pas changé. »
8. Les refus : « En démo, rien n'entre dans ta bibliothèque : ce tableau n'a pas été gardé. » ; « Espace insuffisant » · « Le modèle n'a pas pu être rangé sur cet appareil : rien n'a été gardé. Libère de l'espace, puis réessaie. » ; « Modèle introuvable » · « Ce modèle n'est plus dans ta bibliothèque : aucun tableau n'a été créé. » ; « Tableau introuvable » · « Ce tableau n'est plus là : rien n'a été gardé. »
9. Supprimer : « Supprimer de ma bibliothèque » ; « Supprimer le modèle « … » ? » · « Il sort de ta bibliothèque pour de bon. Les tableaux déjà tirés de lui restent, avec leurs images. »
10. Les rangées : « Gardé le 28 déc. 2026 · 2 images · déjà dans ce trimestre » ; « gardé en bibliothèque » ; « Fourni par Luciole » ; « Masquer ce qui est déjà dans ce trimestre ».

**Les suppositions de la consigne**

11. S1 : un modèle ne se modifie pas dans la bibliothèque ; on le remplace.
12. S2 : remplacer un modèle ne change aucun tableau déjà tiré de lui.
13. S3 : garder est permis dans un trimestre clos.
14. S4 : les exemples fournis attendent le lot E.

**Ce que j'ai décidé seul**

15. Quand le tableau est déjà lié à un modèle, la fenêtre propose le nom du modèle (pas celui du tableau), pour qu'un remplacement ne le renomme pas sans qu'on le veuille.
16. En démo, « Garder » n'est pas offert ; « Utiliser » un vrai modèle y est permis (le tableau créé est du démo, les fichiers restent ceux de la bibliothèque).
17. Un modèle déjà utilisé dans le trimestre reste offert (il peut servir à plusieurs groupes) ; la rangée le dit, et la case « Masquer… » le cache.
18. Pas de champ de recherche : les autres bibliothèques en deux colonnes n'en ont pas. Les dossiers suffisent pour l'instant.
19. Les modèles partent dans le codex complet et dans le codex d'un seul trimestre ; ils ne partent ni dans l'archive d'un groupe ni dans le fichier anonymisé.
20. Aucune phrase n'est ajoutée à l'Aide (elle ne parle pas encore des tableaux vides).
21. Une version plus ancienne qui ouvre un codex du lot garde les modèles mais pas leurs images (§ 4). Même limite que celle dite au lot C-a.

**L'essai sur l'iPad**, avec un codex **fictif** seulement (`/mnt/project-files/tableau-blanc/lot-b/codex-fictif-essai-tableau-blanc.zip`), jamais le vrai codex dans un aperçu : garder un tableau à photos, le retrouver dans la bibliothèque avec sa petite vue, l'utiliser dans un autre groupe, le remplacer, le supprimer.
