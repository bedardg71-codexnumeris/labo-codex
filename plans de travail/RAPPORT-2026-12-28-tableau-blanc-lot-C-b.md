# Rapport : tableau blanc, lot C-b (« Reprendre… » étendu aux tableaux)

28 décembre 2026. Branche `lot/tableau-blanc-c-b`, empilée sur `lot/tableau-blanc-c-a` (PR 337). Brouillon : rien n'est assemblé, aucune version. Consigne : `CONSIGNE-2026-12-28-lot-C.md`, § 6.

## 1. Ce que le lot fait

« Reprendre… » montre aussi les tableaux des autres groupes et des autres trimestres, à part des documents. Le tableau choisi arrive en **copie** dans le groupe affiché et s'ouvre. Une case « Avec ce qui est écrit », cochée ; décochée, seules les images viennent. L'original ne change pas. La copie garde le nom et le fond de l'original et porte `repriseDe`.

## 2. Comment

- **La règle est celle des documents.** `TableauBlancRangement.autresDocuments` reçoit le nom de la liste à lire (`tableauxBlancs`) : les autres groupes du trimestre, puis les autres trimestres ; jamais ce qui est déjà affiché ; la démo et les vrais trimestres ne se voient pas.
- **Les images sont partagées, pas copiées.** D'un autre trimestre, les fiches des images sont inscrites à la liste des images du trimestre d'arrivée, **avant** le contenu et la fiche du tableau. Deux listes désignent alors le même fichier ; il ne part que lorsque plus aucune ne le désigne (la règle du lot C-a, que suivent aussi la recherche des fichiers restés et la suppression d'un trimestre).
- **Un trimestre clos** peut être la source, jamais la destination : le refus vient avant la fenêtre, comme au lot A.
- Fichiers : `js/tableau-blanc-tableaux.js` (`reprendre`, `contenuAReprendre`, `nomDeLaReprise`), `js/tableau-blanc-rangement.js` (une ligne), `js/modelisation.js` (la fenêtre, redécoupée), `styles.css`, `index.html` (jetons, une phrase de l'Aide).

## 3. Source et stock

Rien à réparer : le lot n'écrit que des tableaux neufs. Une version plus ancienne qui ouvre un codex portant un tableau repris le lit comme tout tableau du lot C-a (même limite : elle ne reprend pas les fichiers d'images).

## 4. Preuves

- **Vitest entier** : 16 907 essais ; un rouge au premier passage, causé par le lot (le mot « copie » dans la phrase de l'Aide, que la sentinelle du 22 déc. réserve), corrigé, sentinelle rejouée verte (70 sur 70). Le reste n'a pas été relancé : seule une phrase d'`index.html` a changé depuis.
- **7 essais neufs en Vitest** (`tableau-blanc-images.test.js`, bloc « lot C-b ») : la règle, la case, la copie d'un autre trimestre, l'ordre d'écriture, le sort des fichiers quand l'original puis la copie sont supprimés, le nom déjà pris, l'original disparu.
- **4 essais neufs au navigateur** (Chromium, `tableau-blanc-images.spec.js`) : la fenêtre et ses cibles de 44 px, la copie ouverte avec son image peinte, l'original intact, la page rechargée, la case décochée, les deux parts nommées, le trimestre clos.
- **Bancs du tableau** (images, B1, B2, rangement) sous Chromium : 81 verts, 4 sautés (les mêmes que sur B2).
- **12 protections retirées une à une** (7 en Vitest, 5 au navigateur) : chacune fait rougir un essai. L'une ne mordait pas au premier passage (les tableaux déjà affichés offerts) : un contrôle a été ajouté, elle mord.
- **Captures** : `c-8-reprendre-*.png`, 820 et 1180 px, clair et sombre (`/mnt/project-files/tableau-blanc/lot-c/captures/`).

**Pas joué** : l'iPad, Safari et WebKit ; les bancs du codex et d'Annoter (aucun de leurs fichiers n'est touché) ; la réunion de deux codex dont l'un porte un tableau repris (couverte par la règle commune des listes de fichiers, pas rejouée).

## 5. Trouvailles en chemin

- Aucune dans du code étranger.

## 6. À valider par Grégoire

Les mots :

1. Le titre de la fenêtre : « Reprendre un tableau », ou « Reprendre un document ou un tableau » quand il y a des deux. (« Reprendre un document » reste quand il n'y a que des documents.)
2. Les deux parts : « Documents », « Tableaux ».
3. « Le tableau choisi sera copié ici. Celui d'origine ne change pas. »
4. La case : « Avec ce qui est écrit ».
5. La bulle du bouton quand un tableau est offert : « Reprendre un document ou un tableau d'un autre groupe ou trimestre ».
6. Le refus : « Tableau introuvable » / « Ce tableau n'est plus là : rien n'a été repris. »
7. L'Aide : « Un tableau se reprend de la même façon, avec ou sans ce qui y est écrit : celui d'origine ne change pas. »

Ce que j'ai décidé seul :

8. La copie garde le nom de l'original ; « (copie) » s'ajoute seulement si le trimestre a déjà un tableau de ce nom.
9. Case décochée, ce qui est écrit à côté des images part aussi, pas seulement ce qui est écrit dessus.
10. Les images sont partagées entre l'original et la copie, même d'un trimestre à l'autre : aucun fichier n'est copié.
11. Un tableau repris n'a pas de vignette dans la fenêtre : son nom seulement.
12. La bulle du bouton inactif reste « Aucun document à reprendre… » (mots du lot A), même si elle vaut aussi pour les tableaux.
