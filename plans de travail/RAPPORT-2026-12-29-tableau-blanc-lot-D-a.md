# Tableau blanc, lot D-a : exporter un tableau, la planche des marqueurs

29 décembre 2026. Branche `lot/tableau-blanc-d-a`, sur C3-b (`1983105`, PR 365). Brouillon : ni assemblage, ni version, ni mise en ligne.
Mandat : consigne du lot D, sauf son § 5 (D-b), qui attend l'essai iPad de ce lot.

## 1. Ce qui est fait

- « Exporter… », dans le menu des tableaux, pour le tableau ouvert. Inactif quand il est vide, avec sa raison écrite dessous.
- **Le tableau**, en PDF (une page lettre) ou en image (JPEG) : tout, ou ce qui est à l'écran. L'aperçu montré est l'image qui est dans le fichier.
- **La planche des marqueurs**, en PDF, si une vidéo du tableau en porte : à chaque marqueur, l'image arrêtée du film, ce qui y est écrit, son numéro et sa minute ; deux par page. « Image 3 sur 12 », et « Arrêter ». Deux vidéos annotées : aucune n'est présumée. Fichier pas ouvert : « Choisir de nouveau », dans la fenêtre.
- Une image du film impossible à saisir : la planche le dit à sa place, garde ce qui est écrit, et la fenêtre nomme le marqueur.
- « Enregistrer » n'est offert qu'une fois le fichier prêt : feuille de partage sur l'iPad (le fichier seul, sans titre), téléchargement ailleurs. Un partage qui n'aboutit pas laisse « Télécharger ».
- Rien n'est gardé dans Luciole. Permis en trimestre clos et en démo.

## 2. Choix de code

- Un seul dessin, celui du moteur. `js/tableau-blanc-rendu.js` le monte hors de l'écran ; la petite vue des modèles (`dessinerVue`) passe par lui, son dessin à elle est retiré. Un objet ajouté au moteur (le polygone) sera donc dans l'exportation, s'il se dessine dans une de ses couches.
- `js/tableau-blanc-saisie.js` : une seconde balise vidéo. On attend l'arrivée à l'instant, puis que le navigateur dise avoir présenté une image (`requestVideoFrameCallback`), puis deux tours d'écran. Refusée, elle cède à la vidéo du tableau, remise ensuite où elle était.
- `js/tableau-blanc-export.js` fabrique, `js/tableau-blanc-export-ui.js` montre. Aucune bibliothèque neuve, aucune clé neuve.
- Au plus 8 millions de pixels par canevas (la borne de Safari est 16,7), vidés dès le JPEG fait.
- La place à droite de l'image d'un bloc reste libre : la marge de D-b s'y posera.
- **Mode anonymisé** : comme les autres PDF, ce que Luciole sait anonymiser l'est. Ici, c'est le nom de fichier de la vidéo, qui devient « Vidéo ». Le nom du tableau, l'écriture et les images restent tels quels, comme à l'écran ; la fenêtre le dit.
- Source ou stock : rien à réparer, rien n'est écrit.

## 3. Preuves (Chromium du nuage)

- Film d'essai fabriqué, une couleur par seconde. À chaque marqueur, la planche relue par pdf.js montre la bonne couleur, le trait et la minute : au début, à la toute fin, et pour deux marqueurs voisins de part et d'autre d'un changement de couleur.
- 16 essais neufs au navigateur, 16 au Vitest. Aussi couverts : l'exportation comparée à l'écran (photo, texte, forme, surligneur, tampon), l'arrêt en chemin, un film lent, un autre fichier, la seconde balise refusée, le partage refusé, la base identique avant et après.
- Vitest entier : 17 046 verts, 1 rouge par délai dépassé (`sentinelle-icones-suivies-git`, machine chargée), vert rejoué seul.
- Bancs voisins du tableau : tous verts. Vidéo, pointeur, tableau vide et bibliothèque rejoués sur la base à jour ; images, objets, partage et rangement joués juste avant les deux retouches de C3-b, pas rejoués depuis. Le compte des gestes du menu est relevé d'un (« Exporter… »).
- 33 protections retirées une à une : toutes font rougir un essai. Trois n'étaient vues par aucun au premier passage ; des essais ont été ajoutés ou resserrés. Une garde du clavier, en double de celle du moteur, a été retirée.
- Mesures (Chromium, rendu logiciel du nuage) : planche de 40 marqueurs d'un film 1920 × 1080, 64 s et 6,3 Mo, 20 pages ; tableau de 3 000 traits, 2 à 7 s, 0,6 à 1,9 Mo. Mémoire du navigateur : au plus 305 Mo de plus pendant la planche. L'iPad n'est pas mesuré.
- Captures à 1180 px (clair) et 820 px (sombre), deux PDF d'exemple et le script : `/mnt/project-files/tableau-blanc/lot-d/`.

**Pas joué** : Safari, iPad, la vraie feuille de partage, un vrai film. Le risque du lot est là : Safari peut dessiner une image noire ou la précédente. L'essai sur l'iPad doit regarder chaque image de la planche.

Limite : page ouverte en `file://`, un tampon image rend le canevas illisible et l'exportation échoue avec son message. Servie en http, comme en ligne, elle marche (essai à l'appui).

## 4. À valider par Grégoire

Mots :
1. « Exporter… », « Exporter le tableau ».
2. « Tout le tableau », « Ce qui est à l'écran », « Planche des marqueurs d'une vidéo », « PDF (une page lettre) », « Image (JPEG) ».
3. Dans la planche : « Planche des marqueurs », « Marqueur 3 · 1:05 ».
4. « Préparer la planche », « Image 3 sur 12 », « Arrêter », « Préparation arrêtée. Rien n'a été enregistré. »
5. « Ce fichier sort de Luciole. Vérifie qu'aucun élève n'est reconnaissable sur les images avant de le partager. »
6. Refus : « Rien à exporter : ce tableau est vide. », « Rien à exporter : ce qui est écrit est caché. », « Le fichier de cette vidéo n'est pas ouvert. Choisis-le de nouveau pour préparer la planche. », « Image du film non saisie », « Le fichier n'a pas pu être préparé. L'appareil manque peut-être de mémoire : ferme d'autres onglets, puis réessaie. », « Le partage n'a pas abouti. « Télécharger » enregistre le fichier autrement. »
7. « Ce qui est écrit est caché à l'écran : il ne sera pas dans le fichier. »
8. « Mode anonymisé : le nom de la vidéo est retiré. Le nom du tableau, ce qui est écrit et les images restent tels quels. »
9. La phrase de l'Aide : « Dans le menu des tableaux, « Exporter… » fait du tableau ouvert un PDF ou une image ; si une vidéo porte des marqueurs, il en fait aussi une planche, avec l'image et ce qui est écrit à chacun. »

Suppositions :

10. (S1) Le PDF d'un tableau tient sur une seule page lettre, même très grand.
11. (S2) Le motif et la couleur du fond y sont, comme à l'écran. Pas dans la planche.
12. (S3) Deux marqueurs par page.
13. (S4) Le pointeur n'est nulle part dans l'exportation. À revoir si sa forme change (discussion ouverte dans le fil du lot C3) : rien ici ne dépend de son dessin.
14. « Cacher ce qui est écrit » vaut aussi pour la planche.
15. Ce qui est écrit à un marqueur et dépasse de la vidéo reste dans le bloc : l'image y est alors un peu plus petite.
16. Un petit tableau est agrandi sur sa page, au plus deux fois.
17. Dixièmes de seconde seulement quand deux marqueurs voisins tombent dans la même seconde.
18. Le nom proposé : « Nom du tableau - 2026-12-29.pdf ».
