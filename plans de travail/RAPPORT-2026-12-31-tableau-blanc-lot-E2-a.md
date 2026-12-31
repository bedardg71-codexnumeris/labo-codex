# Tableau blanc, lot E2-a : la palette de signes et l'atelier

31 décembre 2026. Branche `lot/tableau-blanc-e2-a`, sur `lot/tableau-blanc-e1` (PR n° 423). Brouillon : ni assemblage, ni version, ni mise en ligne.
Mandat : consigne du lot E (`CONSIGNE-2026-12-31-lot-E.md`), § 4. Les § 5 à 7 (E2-b à E2-d) suivent, chacun dans sa PR.

## 1. Ce qui est fait

- **La palette de signes.** Sur un tableau, le bouton « Signes » (en haut à droite, à côté de « Cacher ce qui est écrit ») la montre ou la cache. Elle est flottante et se déplace comme les palettes d'Annoter ; elle s'ouvre du côté de la préférence « côté des palettes ». En tête, le menu des collections : Cinéma, Chimie, Physique, Génie mécanique, Biologie, puis celles de l'enseignant·e. Dessous, les catégories, repliables. « Mes signes » et « Schémas » paraissent dans toutes les collections.
- **Toucher un signe le pose** au centre de ce qui est affiché, pris, prêt à déplacer. Annuler le retire. Dans un trimestre clos, rien ne se pose.
- **L'atelier de signes** : le même moteur que le tableau, sur une surface à part qui n'appartient à aucun trimestre. On y entre par « Atelier de signes… » (menu des tableaux, ou pied de la palette). Une bande en haut offre les pièces (Rectangle, Ovale, Triangle, et six lignes : droite, fléchée, tiretée, courbe, double, triple), puis « Grouper », « Dégrouper », « Garder comme signe… », « Garder comme schéma… » et « Quitter l'atelier », qui ramène au tableau d'où l'on vient.
- Une pièce posée se prend, se tourne et s'agrandit comme tout signe. Le stylo et l'outil Texte de la barre servent aussi : un trait du stylo et un texte entrent dans un signe.
- **« Garder comme signe »** demande un nom et une catégorie ; **« Garder comme schéma »** demande un nom. Le signe gardé paraît tout de suite dans la palette, pour tous les tableaux et tous les trimestres.
- **La fenêtre « Signes et catégories »** (pied de la palette) : créer une collection ou une catégorie, nommer, afficher ou cacher, monter, descendre, changer un signe de catégorie, retirer un signe fourni et le remettre, supprimer. Supprimer une catégorie ne perd aucun signe (ils passent à « Mes signes ») ; supprimer une collection ne perd aucune catégorie (elles paraissent partout).
- Une phrase de plus dans l'Aide (Animation, « Un tableau vide »).

**Pas dans ce lot** : les couleurs et les réglages d'une pièce, les poignées, l'accrochage, l'aimant (E2-b) ; les étapes (E2-c) ; emojis, SVG, contour à points, formules, partage de signes (E2-d). Une pièce de l'atelier a donc pour l'instant sa couleur de départ (bleu pâle, trait noir).

## 2. Choix de code

- `js/tableau-blanc-collections.js` : seul point d'accès aux trois clés neuves. Les collections **fournies** ne sont écrites nulle part : elles sont tirées des six tableaux d'exemple (`TableauBlancExemples.collections()`), une seule source. Un intertitre d'un tableau d'exemple devient une catégorie ; ses schémas vont à « Schémas ».
- `js/tableau-blanc-atelier.js` (pur) : les neuf pièces, « Grouper » et « Dégrouper ». Il assemble, il ne dessine pas : `js/tableau-blanc-signes.js` reste le seul lecteur des pièces, et les vignettes de la palette passent par lui.
- `js/tableau-blanc-palette.js` : la palette, la bande de l'atelier, la fenêtre de « Garder ». `js/tableau-blanc-signes-ui.js` : la fenêtre « Signes et catégories ».
- `js/modelisation.js` : l'ouverture d'un tableau est coupée en deux (`ouvrirTableau` lit, `installerLeTableau` monte le moteur), pour que l'atelier monte le même moteur sans fiche ni trimestre. L'atelier s'enregistre sur sa propre clé ; il n'écrit rien dans un trimestre.
- **Rangement : trois clés globales**, inscrites à `CLES_GLOBALES`, à `docs/DATA-OWNERSHIP.md`, au codex et au fichier anonymisé.
  - `signesTableauBlanc` : les signes et schémas gardés, une liste à `id`, le dessin complet dans chaque fiche.
  - `signesReglages` : collections, catégories, ce qui est caché, les signes fournis retirés.
  - `signesAtelier` : la surface de l'atelier.
- **Une seule clé pour tous les signes, pas une par signe.** Mesuré : un signe pèse de 0,1 à 4,7 Ko (médiane 0,4 Ko) ; 300 signes gardés font 280 Ko, et la palette se calcule en 8 ms. `db.js` range déjà hors du stockage rapide une clé de plus de 200 Ko. Borne : 2 000 signes.

## 3. Preuves (Chromium du nuage)

1. **Banc unitaire entier** : 17 759 essais verts (1 255 fichiers). Neufs : `tableau-blanc-collections.test.js` (27), `tableau-blanc-atelier.test.js` (10), deux essais au fichier anonymisé.
2. **Banc neuf au navigateur** `tests/integration/tableau-blanc-palette.spec.js` : 12 essais verts. Palette (ouverture, collections, pose, côté, 820 px, « Optimiser l'espace », trimestre clos), atelier (surface à part, grouper, dégrouper, trait du stylo, garder comme signe, garder comme schéma, retour, rechargement, démo), fenêtre « Signes et catégories » (trois essais).
3. **Bancs voisins** (tableau blanc, modélisation, deux temps, disposition) : 224 essais joués, 217 verts, 5 sautés, 2 rouges. Les 2 rouges comptaient les gestes du menu des tableaux (13 attendus, 14 avec « Atelier de signes… ») : attendu mis à jour, rejoués seuls, verts.
4. **Même dessin partout** : un signe gardé puis posé sur un tableau a les mêmes pièces que sa fiche, avant et après rechargement.
5. **Codex** : l'atelier n'écrit qu'une clé, `signesAtelier` ; les clés du trimestre sont identiques avant et après. Regarder la palette n'écrit rien.
6. **Réunion de deux codex** : un signe seulement dans l'autre codex vient ; le même signe changé des deux côtés donne une différence à trancher ; le rangement et la surface se réunissent d'un bloc.
7. **Fichier anonymisé** : ni signe, ni catégorie, ni surface n'y sont ; le rapport nomme les trois clés et leur motif.
8. **Démo** : palette et atelier s'ouvrent ; « Garder » dit le refus ; aucune clé `signes…` n'est écrite.
9. **Protections retirées : 46 sur 46 mordent** (27 au banc unitaire, 19 au navigateur). Relevé au § 6.
10. Captures à 1180 et 820 px : `/mnt/project-files/tableau-blanc/lot-e/captures/` (fichiers `e2a-…`).

**Pas joué** : Safari, l'iPad, le Pencil. Un texte de la barre groupé dans un signe est jugé au banc unitaire seulement, pas au navigateur. Le thème sombre n'a pas de capture dans ce lot (les vignettes sont sur fond blanc dans les deux thèmes, par choix : point 13).

## 4. À valider par Grégoire

Mots :

1. Le bouton « Signes », sa bulle « Montrer ou cacher la palette de signes », le titre « Signes » de la palette.
2. Dans la palette : « Mes signes », « Schémas », « Aucun signe ici pour l'instant. », « Les signes que tu gardes dans l'atelier paraissent ici. », « Signes et catégories… », « Atelier de signes… » (bulle : « Créer ses propres signes à partir de pièces simples »).
3. La bande de l'atelier : « Atelier de signes », « Rectangle », « Ovale », « Triangle », « Ligne » (« Ligne », « Flèche », « Ligne tiretée », « Ligne courbe », « Ligne double », « Ligne triple »), « Grouper », « Dégrouper », « Garder comme signe… », « Garder comme schéma… », « Quitter l'atelier ».
4. La fenêtre de « Garder » : « Ce qui est pris devient un seul signe, rangé dans ta palette pour tous tes tableaux. » ; « Ce qui est pris devient un schéma : une disposition de signes qu'on pose d'un bloc, puis qu'on peut déverrouiller. » ; « Nom », « Catégorie », « Donne un nom à ce signe. ».
5. Les messages : « Signe gardé » et « Schéma gardé » (« « … » est maintenant dans ta palette. ») ; « Rien à garder » (« Prends d'abord, avec l'outil Sélection, ce qui doit former le signe. » ; « Un signe se fait de pièces, de traits du stylo et de textes. Ce qui est pris n'en contient pas. ») ; en démo : « En démonstration, l'atelier ne garde rien. Quitte la démonstration pour garder tes signes. ».
6. La fenêtre « Signes et catégories » : sa phrase d'en-tête, « Fournie par Luciole », « Afficher dans la palette », « Paraît dans », « Dans toutes les collections », « Monter », « Descendre », « Renommer », « Supprimer », « Retirer de la palette », « Remettre », « Signes retirés de la palette », « Nouvelle collection… », « Nouvelle catégorie… », et ses trois confirmations (signe, catégorie, collection).
7. La phrase de l'Aide : « Sur un tableau, « Signes » ouvre la palette de signes : choisis une collection, puis touche un signe pour le poser. « Atelier de signes… » ouvre une surface à part où tu assembles tes propres signes à partir de pièces simples ; « Garder comme signe » les range dans ta palette, pour tous tes tableaux. « Signes et catégories… » sert à ranger la palette. »
8. Dans la fenêtre de réunion de deux codex : « tes signes du tableau blanc », « le rangement de ta palette de signes », « ce que tu as laissé dans l'atelier de signes ».

Suppositions :

9. La palette est fermée à l'ouverture d'un tableau (S3 de la consigne) ; elle est ouverte à l'entrée dans l'atelier. La collection choisie et les catégories repliées sont retenues par l'appareil, pas par le codex.
10. Le bouton « Signes » est posé sur le tableau, pas dans la barre du haut : celle-ci n'a plus de place à 1180 px.
11. L'atelier prend la place du tableau à l'écran ; « Quitter l'atelier » y ramène. Il n'y a qu'une surface d'atelier, gardée d'une fois à l'autre. Comme elle n'est d'aucun trimestre, on peut y travailler même quand le trimestre affiché est clos.
12. Dans un signe entrent les pièces, les traits du stylo et les textes. Le surligneur, les formes et les tampons de la barre d'Annoter, les images n'y entrent pas : ils restent sur la surface, à côté.
13. Les vignettes de la palette sont sur fond blanc, en clair comme en sombre : un signe porte ses propres couleurs, celles qu'il aura sur le tableau.
14. « Garder » réunit aussi, sur la surface, ce qui était pris. Annuler la fenêtre ne change rien.
15. Retoucher un signe déjà gardé : on le pose dans l'atelier, on le dégroupe, on le modifie, on le garde sous un nom, puis on supprime l'ancien. Il n'y a pas de « Remplacer » dans ce lot.
16. Supprimer un signe de sa palette ne touche pas ceux déjà posés sur des tableaux. C'est le seul geste sans retour de la fenêtre ; il est confirmé.
17. Avec « Optimiser l'espace », la palette de signes reste flottante : elle n'est pas rangée contre le bord avec les deux autres.
18. En démonstration, on peut poser des signes et essayer l'atelier ; rien n'est gardé (ni signe, ni rangement, ni surface).
19. À la réunion de deux codex, les signes se réunissent un à un ; le rangement de la palette et la surface de l'atelier se prennent d'un bloc, d'un côté ou de l'autre.

## 5. Trouvailles

- Dans mon propre lot E1, corrigé ici : le lecteur des signes garde la boîte d'une pièce déjà mesurée ; « Grouper » rebâtit donc ses pièces au lieu de les déplacer après mesure. Un essai le garde.
- Inscrit, non traité (déjà au rapport d'E1) : « Tout voir » coupe un peu le bas d'un grand tableau.

## 6. Relevé des protections retirées

Banc unitaire (27) : en démo aucun signe gardé, aucun rangement, surface pas écrite ; signe abîmé refusé ; signe ramené à l'origine ; copie à la garde ; palette pleine ; signes d'une catégorie supprimée à « Mes signes » ; signe fourni retiré caché ; catégorie cachée hors palette ; catégories d'une collection supprimée partout ; schéma qui reste aux schémas ; surligneur, trait attaché et texte attaché hors d'un signe ; ligne de texte vide ignorée ; dégrouper sans trace ; pièce seule sans rien à libérer ; boîte mesurée sur brouillon ; schéma qui porte `bloc` ; pièce neuve copiée ; clé globale ; clé nommée au fichier anonymisé ; liste à `id` du codex ; nom au codex.

Navigateur (19) : palette fermée à chaque ouverture ; côté de la préférence ; trimestre clos ; écriture de l'atelier sur sa surface ; « + Média » absent de l'atelier ; retour au tableau ; boutons selon ce qui est pris ; grouper en un geste ; dégrouper qui laisse pris ; nom exigé ; annuler ne change rien ; palette redessinée après « Garder » ; schéma gardé avec `bloc` ; « Garder » refusé en démo ; palette redessinée par la fenêtre ; fenêtre ouverte sur la collection affichée ; suppression d'un signe confirmée ; suppression d'une catégorie confirmée ; collection neuve choisie.

Scripts : `/mnt/project-files/tableau-blanc/lot-e/retraits-lot-e2-a.py` (unitaire) et `retraits-navigateur-lot-e2-a.py`.
