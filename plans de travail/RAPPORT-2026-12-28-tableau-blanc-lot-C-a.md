# Rapport : tableau blanc, lot C-a (photos, pages de documents, écriture attachée, « Cacher ce qui est écrit »)

28 décembre 2026. Consigne : `/mnt/project-files/tableau-blanc/CONSIGNE-2026-12-28-lot-C.md`. Branche `lot/tableau-blanc-c-a`, empilée sur `lot/tableau-blanc-b2` (PR 332), dont le sommet du 28 déc. (`9ac80246d`, retours de l'essai iPad et 1.308.0) est fusionné. PR en brouillon ; rien n'est fusionné, aucune version n'est choisie. Le lot C-b (« Reprendre… » pour les tableaux) n'est pas commencé.

Suite du rapport du lot B2 (`RAPPORT-2026-12-28-tableau-blanc-lot-B2.md`). Fichiers fictifs seulement.

## 1. Ce qui change

Sur un tableau ouvert :

- **« + Image »**, dans la barre du haut, ouvre deux gestes : « Photo… » et « Page d'un document… ».
- **Photo** : le sélecteur du système (sur l'iPad, il offre aussi l'appareil photo), plusieurs fichiers à la fois. Chaque photo est vérifiée, réduite à 1 600 px de grand côté et rangée en JPEG. Un fichier qui n'est pas une image est compté et dit ; les autres passent.
- **Page d'un document** : une fenêtre montre les vignettes d'un PDF de l'appareil ou d'un document déjà ouvert dans le tableau blanc. On coche une ou plusieurs pages. Si le document porte des annotations, la case « Avec ses annotations » (cochée d'office) les fond dans l'image. Une page devient une image de 2 000 px de grand côté.
- **Une image posée** arrive au centre de ce qu'on voit, décalée de la précédente, prise, l'outil Sélection en main. Elle se déplace, s'agrandit par ses coins sans se déformer, se duplique, se supprime, et Annuler couvre chaque geste.
- **« Mettre devant », « Mettre derrière »** paraissent sur le tableau quand une image est prise.
- **Ce qui commence sur une image lui est attaché** (trait, surlignage, forme, ligne, texte, code, tampon) : il la suit quand elle bouge et grandit avec elle, épaisseur comprise. Supprimer l'image emporte ce qui est écrit dessus ; Annuler remet tout.
- **« Cacher ce qui est écrit »**, sur le tableau en haut à droite : il ne reste que les images. Écrire, ou un second toucher, remontre tout. L'état ne s'enregistre pas.
- **Un fichier absent de l'appareil** : un cadre gris et les mots « Image absente de cet appareil ». Le tableau s'ouvre quand même.
- **Archiver un groupe** : la fenêtre dit combien de tableaux du groupe portent des images, et qu'elles ne partent pas dans l'archive.
- **Aide** : une phrase de plus sur la ligne du tableau vide (§ 9).

## 2. Comment c'est fait

- `js/tableau-blanc-contenu.js` : une sorte d'objet de plus, `{ id, k: 'image', img, x, y, l, r }` (`img` : l'identifiant du fichier ; `l` : la largeur ; `r` : hauteur sur largeur). Un objet attaché porte `sur` (l'identifiant de l'objet image) et `sl` (la largeur de l'image au moment où il a été écrit). Ses coordonnées se comptent depuis le coin de l'image, dans l'unité du tableau à ce moment-là ; à l'affichage, tout est multiplié par `largeur actuelle / sl`. Conséquence voulue : déplacer ou agrandir une image ne réécrit aucun objet attaché, et un trait garde son allure puisque c'est le même tracé, peint plus grand.
- `js/tableau-blanc-images.js` (neuf) : réduire une image à la pose ; tenir en mémoire seulement les images proches de la fenêtre, décodées à la taille utile.
- `js/tableau-blanc-pose.js` (neuf) : le sélecteur de photos, la fenêtre des pages, les annotations fondues par le dessin partagé avec Annoter (`js/annotation-dessin.js`), sans copie de code.
- `js/tableau-blanc-moteur.js` : une couche de plus, à la taille de l'écran, entre le fond et le surligneur. Elle glisse avec l'encre pendant un déplacement lourd.
- `js/tableau-blanc-objets.js` : la sélection, les poignées, la copie et la suppression connaissent l'image et ce qui lui est attaché.
- `js/tableau-blanc-tableaux.js` : le rangement des fichiers (§ 3).
- `js/modelisation.js`, `js/tableau-blanc-menu.js`, `styles.css`, `index.html` : les boutons, la fenêtre, les mots.

## 3. Le rangement des fichiers : un écart à la consigne, dit ici

La consigne recommandait que seule la fiche du tableau désigne ses fichiers (`images: [ids]`), et que les règles du codex passent par une fonction unique. Elle ajoutait : « Si le relevé montre que ce chemin est plus risqué qu'une liste à part, le dire dans le rapport avant de coder. » Le relevé a montré huit lecteurs de la règle des fichiers désignés (retrait à l'ouverture d'un codex, démo, réunion de deux codex, codex d'un seul trimestre, fichiers restés, suppression d'un trimestre, archive, fichier anonymisé), qui lisent tous une liste de fiches portant un `id` à la racine. Les faire lire un champ imbriqué demandait de retoucher chacun.

**Choix fait (Claude)** : une liste à part par trimestre, `<trimestre>_imagesTableauBlanc`, une fiche par fichier, ajoutée à `LISTES_DE_FICHIERS` de `js/codex.js`. Les huit lecteurs valent sans retouche. La fiche du tableau porte **aussi** `images: [ids]`, tenue à jour à chaque écriture du contenu : elle sert à savoir si un autre tableau du trimestre désigne encore un fichier, pas à le protéger.

Ce que le choix coûte : deux endroits disent qu'un fichier sert (la liste, la fiche). L'ordre des écritures les tient d'accord :

1. À la pose : le fichier, puis sa fiche dans la liste, puis l'objet sur le tableau. Une panne en chemin laisse au pire un fichier désigné par la liste et posé nulle part (une fuite, pas une perte).
2. Au retrait : jamais pendant que le tableau est ouvert (Annuler peut ramener l'image). À la fermeture ou à la suppression d'un tableau, pour les seuls fichiers que ce tableau a désignés pendant qu'il était ouvert : si aucune fiche de tableau du trimestre ne le désigne plus, sa fiche sort de la liste ; si aucune liste d'aucun trimestre ne le désigne plus, le fichier sort du magasin. Dans le doute, il reste.

**Fuite connue, inscrite et pas corrigée** : une image supprimée puis la page fermée sans fermer le tableau (ou un plantage) laisse son fichier rangé et désigné par la liste. Il voyage dans le codex et pèse, mais rien n'est perdu et rien ne s'affiche de faux. Un balayage à l'ouverture le réglerait ; je ne l'ai pas écrit, parce que deux onglets ouverts sur le même trimestre pourraient alors se retirer une image l'un à l'autre.

**Archive d'un groupe** : la liste des images est celle du trimestre (une image peut servir à deux groupes par un tableau copié). Elle ne part pas, comme celle des documents du tableau blanc depuis le lot A. Le tableau archivé part avec sa fiche et son contenu ; ouvert ailleurs, il montre « Image absente de cet appareil ». La fenêtre d'archive le dit avant. **Fichier anonymisé** : aucune image n'y part.

## 4. Source et stock

- **Source** : tout ce que le lot écrit est neuf (une liste par trimestre, un champ `images` sur la fiche d'un tableau, une sorte d'objet, deux champs sur un objet attaché).
- **Stock** : rien à réparer. Les tableaux écrits par B1 et B2 n'ont ni image ni objet attaché, et se lisent comme avant.
- **Une version plus ancienne qui ouvre un codex du lot** (mesuré, `mesure-version-anterieure.mjs`, sur la 1.308.0 en ligne et sur le sommet de B2) : la liste, la fiche et le contenu du tableau sont gardés tels quels, objet image et trait attaché compris. Le **fichier** de l'image, lui, n'est pas repris, parce que l'ancienne version ne connaît pas la liste. Si elle réenregistre le codex et que le lot le rouvre : le tableau est entier, l'image montre « Image absente de cet appareil ». Par lecture du code (pas mesuré) : dans la version de B2, l'image n'est pas dessinée et le trait attaché est peint à la mauvaise place, près du coin du tableau.

## 5. Mémoire et mesures

Chromium du nuage, sans carte graphique, écran simulé à 2 pixels par point. Ce sont des ordres de grandeur ; l'iPad n'est pas mesuré. Script : `/mnt/project-files/tableau-blanc/lot-c/mesure-lot-c-a.mjs`. Photos fictives de 3 000 × 2 250.

| | 5 photos | 30 photos |
|---|---|---|
| Fichiers choisis | 4,1 Mo | 24,5 Mo |
| Les poser (lire, réduire à 1 600 px, ranger) | 1,5 s | 7,7 s |
| Rangé sur l'appareil | 1,5 Mo | 8,9 Mo |
| Rouvrir le tableau | 0,24 s | 0,25 s |
| Vues à 100 % (en grille) : images décodées, mémoire tenue | 4, 29 Mo | 6, 44 Mo |
| « Tout voir » : images décodées, mémoire tenue, un redessin | 5, 31 Mo, 0,2 ms | 30, 55 Mo, 3,5 ms |
| Pire cas, toutes empilées dans la fenêtre : mémoire, un redessin | 21 Mo, 0,2 ms | 124 Mo, 55 ms |
| Déplacer une image, par pas (médiane, pire) | 10 ms, 18 ms | 13 ms, 18 ms |
| Agrandir une image, par pas (médiane, pire) | 9 ms, 17 ms | 7 ms, 25 ms |
| Codex : poids ajouté, temps d'enregistrement | 1,5 Mo, 1,1 s | 8,9 Mo, 1,5 s |

À lire ainsi. Le coût par pas inclut l'attente de l'image d'écran suivante (environ 16 ms au plus) : il dit que le geste tient la cadence, pas combien il coûte. Le **pire cas** est celui d'une pose de 30 photos d'un coup, qui les empile en cascade au même endroit : 124 Mo tenus et 55 ms par redessin tant qu'on ne les a pas écartées. Une fois en grille, six seulement sont décodées à 100 %. Résultats bruts : `/mnt/project-files/tableau-blanc/lot-c/mesures-lot-c-a.txt`.

Le tableau ne tient décodées que les images à moins d'une demi-fenêtre du bord de ce qu'on voit, à l'un de trois paliers (400, 800, 1 200 px) ou à la taille du fichier. Les autres sont libérées à la peinture suivante.

**Lisibilité d'une page de texte** : une page lettre est rangée à 1 545 × 2 000 px. Posée, elle arrive à 60 % de la hauteur de la fenêtre, donc petite ; agrandie à la largeur de la fenêtre et à 200 %, le texte courant de la page fictive se lit net (capture `c-7-page-200-1180-clair.png`). Au-delà, l'image devient floue : c'est la limite des 2 000 px de la consigne.

## 6. Preuves

- **Vitest entier** : 16 900 verts sur 16 900 (1 211 fichiers), après les dernières retouches. Quatre rouges causés par le lot ont été corrigés en route : la constante des listes de fichiers attendue par `fichiers-restes-1077`, l'ordre de `CLES_EXCLUES_ARCHIVE`, quatre fonctions au-dessus de 15 de complexité (redécoupées), une classe CSS sans règle, et trois délais fixes dans le banc neuf.
- **Banc Vitest neuf** `tests/unit/tableau-blanc-images.test.js` : 27 essais (le contenu, l'attache, l'ordre, le rangement, le retrait, les règles du codex, la réunion de deux codex, les calculs de réduction). `sentinelle-1021` : deux essais de plus pour l'archive d'un groupe.
- **Banc neuf au navigateur** `tests/integration/tableau-blanc-images.spec.js` : 20 essais verts sous Chromium, sur la vraie page, la vraie base et le vrai magasin de fichiers. Dont : la page rechargée ; le codex enregistré puis ouvert sur un appareil vide, où le tableau s'ouvre par l'écran et montre l'image ; un tableau copié puis l'original supprimé ; un fichier absent ; un trimestre clos ; plus de place ; un PDF protégé, un faux PDF, une page tournée ; un SVG refusé par ses octets ; un contact de Pencil et de doigt qui tremble.
- **Bancs de B1, de B2 et du rangement** : 57 essais verts (dernier passage des quatre bancs du tableau : 77 verts, 4 sautés, les mêmes que sur B2). Une ligne a changé dans les deux premiers : ils repéraient les couches du tableau par leur rang, et la couche des images s'est glissée entre le fond et le surligneur.
- **21 protections retirées une à une**, chacune fait rougir un essai du banc au navigateur ; sept autres en Vitest, rejouées une à une elles aussi (listées en fin de fichier ; de 1 à 4 essais rouges chacune, 27 verts une fois remises).
- **Bancs du codex, de la démo, de l'archive et de la Modélisation** sous Chromium : 37 fichiers, 146 essais, 131 verts et 15 rouges au premier passage. Treize de ces rouges le sont déjà sur le sommet de B2 (rejoués sur un arbre à part). Les deux autres : `codex-1014:161` comptait les listes de fichiers une à une, mis à jour, vert ; `reserve-hors-ligne-lot-b:336`, intermittent, vert au second passage et déjà noté rouge par le rapport de B2. Les bancs d'Annoter n'ont pas été rejoués : aucun fichier d'Annoter n'est touché.
- **Réunion de deux codex, démo, fichiers restés, suppression d'un trimestre** : prouvés en Vitest par la règle partagée (la liste est une liste de fichiers), pas rejoués au navigateur.

**Pas joué** : l'iPad et le Pencil réels, Safari (WebKit n'existe pas dans le nuage), un vrai fichier HEIC (Chromium n'en décode aucun ; le chemin appelle le même `HeicDecodeur` qu'Annoter), l'appareil photo de l'iPad, une très longue liste de pages (plus de 50), le manque d'espace réel (simulé par un refus du magasin).

## 7. Trouvailles en chemin

1. **Inscrire et continuer** : un toucher qui tremble, avec la Sélection, sur un objet ou une image, le déplace de quelques pixels (B2 : seuil de 4 px avant qu'un appui devienne un glisser). À observer à l'essai iPad ; hors du lot.
2. **Inscrire et continuer** : la fuite de fichiers décrite au § 3.
3. **Corrigé, c'était le lot** : la barre du haut passait sur deux rangées à 1 180 px avec deux boutons de plus (le banc de B1 le refuse). « Cacher ce qui est écrit » est donc posé sur le tableau, en haut à droite, et non dans la barre.

## 8. Captures

`/mnt/project-files/tableau-blanc/lot-c/captures/`, à 820 et 1 180 px, en clair et en sombre (script `captures-lot-c-a.mjs`) : `c-1-menu`, `c-2-fenetre-des-pages`, `c-3-photo-prise`, `c-4-agrandie`, `c-5-ecrit-cache`, `c-6-image-absente`.

## 9. À valider par Grégoire

Les mots :

1. Le bouton « + Image », et ses deux gestes « Photo… » et « Page d'un document… ».
2. La fenêtre : « Poser des pages d'un document » ; « Choisis un document, puis les pages à poser. Chaque page devient une image : on ne peut plus y sélectionner le texte. » ; « Un PDF de cet appareil… » ; « Documents du tableau blanc » ; « Avec ses annotations » ; « Poser 1 page », « Poser 3 pages » ; « Lecture du document… », « Préparation des pages… ».
3. « Cacher ce qui est écrit », « Mettre devant », « Mettre derrière », « Image absente de cet appareil ».
4. Les refus : « Image non posée » / « Un fichier n'a pas pu être lu comme une image : il n'a pas été posé. » ; « Espace insuffisant » / « L'image n'a pas pu être rangée sur cet appareil : elle n'a pas été posée. Libère de l'espace, puis réessaie. » ; « Ce PDF est protégé par un mot de passe : Luciole ne peut pas l'ouvrir. » ; « Ce document n'a pas pu être lu. » ; « Le fichier de ce document n'est plus sur cet appareil. »
5. La fenêtre d'archive d'un groupe : « 2 tableaux de ce groupe portent des images : elles ne partent pas dans l'archive. Elles restent sur cet appareil et dans le codex. »
6. L'Aide : « « + Image » y pose une photo ou des pages d'un document ; ce que tu écris sur une image la suit, et « Cacher ce qui est écrit » ne laisse voir que les images. »

Les suppositions de la consigne :

7. S1 : ce qui commence sur une image lui est attaché et la suit.
8. S2 : une page posée est une image ; ses annotations y sont fondues si la case est cochée.
9. S3 : photos et pages sont réduites à la pose ; l'original n'est pas gardé.
10. S4 : supprimer une image supprime ce qui est écrit dessus.
11. S5 : un tableau rouvert montre toujours ce qui est écrit.

Les décisions prises seul :

12. « Cacher ce qui est écrit » est sur le tableau, en haut à droite, pas dans la barre du haut (elle débordait à 1 180 px).
13. « Avec ses annotations » est cochée d'office, et ne paraît que si le document en porte.
14. Une image arrive au plus à 60 % de la largeur et de la hauteur de la fenêtre ; une page debout arrive donc petite.
15. Un toucher prend ce qui est écrit avant l'image qui est dessous ; écrit caché, il ne prend que les images.
16. « Mettre devant » et « Mettre derrière » ordonnent les images entre elles ; l'écriture reste toujours au-dessus de toutes les images.
17. Les images d'un tableau ne partent pas dans l'archive d'un groupe (§ 3) ; elles partent dans le codex.
18. Un trait qui commence hors d'une image et la traverse reste libre : seul le point de départ décide.
19. Dupliquer une image copie aussi ce qui est écrit dessus, et ne copie pas le fichier.
20. Un fichier d'image n'est retiré de l'appareil qu'à la fermeture ou à la suppression du tableau, jamais pendant qu'il est ouvert.

## 10. Fichiers

Neufs : `js/tableau-blanc-images.js`, `js/tableau-blanc-pose.js`, `tests/unit/tableau-blanc-images.test.js`, `tests/integration/tableau-blanc-images.spec.js`, `tests/fixtures/tableau-blanc-images/` (deux photos, une petite image, deux PDF, un faux, et `fabriquer.py` qui les refait).

Retouchés : `js/tableau-blanc-contenu.js`, `-tableaux.js`, `-moteur.js`, `-objets.js`, `-menu.js`, `js/modelisation.js`, `js/codex.js` (la liste et son libellé), `js/demo-activation.js`, `js/trimestres.js` (registre), `js/reserve.js`, `js/codex-data-anonyme.js`, `styles.css`, `index.html`, `docs/DATA-OWNERSHIP.md`, et quatre bancs (`fichiers-restes-1077`, `sentinelle-1021`, les bancs de B1 et de B2 pour le rang des couches).
