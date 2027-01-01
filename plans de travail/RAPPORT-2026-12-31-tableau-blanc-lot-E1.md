# Tableau blanc, lot E1 : le signe sur le tableau, six tableaux d'exemple

31 décembre 2026. Branche `lot/tableau-blanc-e1`, sur `main` (1.317.0, `7866fd5`). Brouillon : ni assemblage, ni version, ni mise en ligne.
Mandat : consigne du lot E (`CONSIGNE-2026-12-31-lot-E.md`), § 2 et § 3. Les § 4 à 7 (E2-a à E2-d) suivent, chacun dans sa PR.

## 1. Ce qui est fait

- **Un objet neuf sur le tableau, le signe** : un dessin fait de pièces (formes, lignes, textes, groupes), qui porte tout son dessin en lui. Il se prend par tout son cadre, se déplace, s'agrandit en gardant ses proportions, se tourne par une poignée ronde (crans de 15°), se duplique, se supprime, passe devant ou derrière, s'annule.
- **Un schéma arrive d'un bloc.** « Déverrouiller » libère ses signes d'un niveau ; « Verrouiller » les réunit, à la même place et sous le même nom. Les deux boutons ne paraissent que quand ils servent.
- **Six tableaux d'exemple** dans la fenêtre « Bibliothèque de tableaux », sous l'intertitre « Exemples de Luciole », après les modèles de l'enseignant·e : cinéma, chimie, physique, génie mécanique, circulation sanguine, écosystème. Chacun a sa collection de signes à gauche, un à trois schémas à droite et ses titres en texte ordinaire. « Utiliser dans ce trimestre » en fait une copie ordinaire, ouverte sur « Tout voir ».
- Un exemple ne se renomme pas, ne se supprime pas, ne se remplace pas, ne s'exporte pas. Le groupe se replie (« Replier les exemples », « Montrer les exemples »).
- Permis en démo, refusé en trimestre clos, comme les autres modèles.
- Une phrase de plus dans l'Aide (Animation, « Un tableau vide »).

**Pas dans ce lot** (E2) : la palette, l'atelier, les poignées de réglage (une caméra garde son ouverture de départ), l'accrochage, les étapes. L'étape « les liaisons se défont » de la réaction de l'eau n'est pas présentée : le schéma montre l'avant et l'après.

## 2. Choix de code

- `js/tableau-blanc-signes.js` : seul lecteur des pièces. Géométrie, peinture sur canevas, « Déverrouiller » et « Verrouiller », et ce qu'un fichier reçu doit respecter. Le tableau, la petite vue et l'exportation passent par lui ; l'atelier d'E2 s'en servira.
- `js/tableau-blanc-exemples.js` : les six tableaux, bâtis à la demande à partir de petites fonctions de dessin. **Rien n'est écrit dans la base ni dans le codex** : la bibliothèque réunit ses fiches et les exemples à la lecture seulement. Aucune clé neuve (`docs/DATA-OWNERSHIP.md` inchangé).
- Forme : `{ id, k: 'signe', nom, x, y, a, s, m, pieces }`, documentée en tête de `js/tableau-blanc-contenu.js`. Les champs d'E2-b et d'E2-c sont gardés s'ils sont présents, dans leurs bornes.
- Un signe est du **matériel**, comme une photo : il se peint avec les images, sous l'encre, et « Cacher ce qui est écrit » le laisse.
- Les flèches et les liens des schémas sont des pièces `ligne` (deux bouts, un coude au besoin), la forme que l'accrochage d'E2-b attend.
- Source ou stock : rien à réparer. Aucun tableau existant ne porte de signe.
- Fonctions découpées par sorte de pièce (tables `BOITES` et `PEINTRES`) pour tenir la sentinelle de complexité : aucune fonction neuve au-dessus de 15.

## 3. Preuves (Chromium du nuage)

- **Fidélité** : les six tableaux dessinés hors de l'application et comparés à leur planche, image contre image. Écarts vus : les pointes de flèche sont un peu plus grosses que sur les planches ; le reste suit.
- **Forces du plan incliné, par calcul** (essai unitaire) : les trois flèches s'annulent, N = P·cos 30°, f = P·sin 30°, N est perpendiculaire au plan. Engrenages : rayons dans le rapport 1 à 2, cercles primitifs tangents.
- Vitest entier : 17 708 verts (un rouge à la dernière passe, la sentinelle du mot « copie » sur la phrase de l'Aide : phrase reformulée, sentinelle rejouée seule, verte). Dont 23 essais neufs pour le signe et 22 pour les exemples.
- Banc neuf au navigateur, `tableau-blanc-signes.spec.js` : 21 essais. Les six exemples ouverts depuis la bibliothèque, sur un codex vide et sur un codex qui a ses modèles, à 1180 et à 820 px, en clair et en sombre, sans erreur de page.
- Bancs voisins du tableau blanc et de la Modélisation : 197 essais joués, verts. Trois essais anciens supposaient une seule petite vue dans la fenêtre ; ils visent maintenant les modèles de l'enseignant·e.
- **Un exemple jamais utilisé n'ajoute rien** : ouvrir la fenêtre et regarder les six exemples ne change aucune clé (essai). Un exemple utilisé pèse 2,3 Ko de plus dans le codex.
- **Retour à la 1.317.0** : un codex du lot (un exemple utilisé, 14 signes), ouvert par la 1.317.0, où l'on écrit un trait, réenregistré par elle, puis rouvert par le lot : les 14 signes reviennent identiques, octet pour octet, avec le trait. La 1.317.0 ne les dessine pas.
- **Fluidité** (rendu logiciel du nuage, écran 2x) : 3 000 traits et 300 signes (1 409 pièces). Redessin à 100 % : 41 ms contre 24 sans les signes ; un pas de déplacement : 13 ms contre 2. L'iPad n'est pas mesuré.
- **Poids** : les six exemples, de 12 à 26 Ko chacun une fois bâtis ; le fichier qui les décrit est chargé avec l'application, donc présent hors ligne (sentinelle de la réserve verte).
- **Fichier de partage hostile** : sorte inconnue, nombre infini ou trop grand, chemin ou couleur qui n'en est pas un, champ interne, objet glissé dans un champ, texte ou liste sans borne, trop de pièces, pièces trop emboîtées, identifiants en double, tableau trop lourd : tous refusés.
- **Protections retirées une à une** : 36, toutes mordent ; une garde reste sans essai (§ 6).
- Captures des six tableaux (1180 et 820 px, clair et sombre) et de la fenêtre, et le script des mesures : `/mnt/project-files/tableau-blanc/lot-e/`.
- Trouvé en chemin et corrigé (mon lot) : « Verrouiller » perdait le nom d'un signe d'une seule pièce ; « Garder » et un tableau reçu auraient pu écrire sous l'identifiant d'un exemple.

**Pas joué** : Safari, l'iPad, le Pencil, l'exportation PDF d'un tableau à signes sur un vrai appareil (le rendu hors écran est éprouvé sous Chromium), la réunion de deux codex et l'archive d'un groupe avec un tableau à signes (aucun code de ces chemins n'est touché : un signe est un objet du contenu comme un autre).

**Inscrire et continuer** (code d'avant le lot) : « Tout voir » coupe légèrement le bas d'un grand tableau. Vu sur les exemples, non traité ici.

## 4. À valider par Grégoire

Mots :

1. Les six noms : « Cinéma : plan de tournage », « Chimie : atomes et molécules », « Physique : forces et plan incliné », « Génie mécanique : transmission », « Biologie : circulation sanguine », « Biologie : écosystème ».
2. « Exemples de Luciole », « Replier les exemples », « Montrer les exemples ».
3. « Déverrouiller », « Verrouiller ».
4. La phrase de l'Aide : « « Bibliothèque de tableaux… » offre six tableaux d'exemple fournis par Luciole (cinéma, chimie, physique, génie mécanique, biologie) : « Utiliser dans ce trimestre » en fait un tableau à toi. Leurs signes se prennent, se tournent et se dupliquent comme une image ; « Déverrouiller » sépare un schéma en ses signes, « Verrouiller » les réunit. »
5. Les titres, les noms des signes et les phrases de chaque tableau : § 5, discipline par discipline.

Suppositions :

6. (S1) Un signe reste visible quand on cache ce qui est écrit, comme une photo.
7. (S2) Les exemples sont toujours ceux de la version de Luciole ; un tableau déjà tiré d'un exemple ne change plus.
8. Un signe se peint sous l'encre : ce qu'on écrit par-dessus reste lisible.
9. Le repli du groupe d'exemples tient le temps de la session ; au rechargement, le groupe est ouvert.
10. Un exemple s'ouvre sur « Tout voir ».
11. Les exemples paraissent dans la liste de la fenêtre comme les autres modèles, sans date.
12. Un signe garde ses couleurs : la couleur de la barre ne le repeint pas.

## 5. Ce qu'un·e enseignant·e de chaque discipline devrait vérifier

⚠ Hors du cinéma, ces contenus ont été dessinés par Claude et aucun·e enseignant·e de ces disciplines ne les a relus.

**Cinéma : plan de tournage** (tiré de la page d'essai éprouvée par Grégoire)
- Signes : Personnage, Caméra, Position, Déplacement, Table, Banquette, Chaise, Fenêtre, Mur, Porte, Lumière dure, Lumière douce, Lampe de décor, Axe des regards, Angle, Interdit.
- Schémas : « Restaurant, trois caméras », « Éclairage en trois points », « Règle du 180° ».
- À vérifier : les positions des trois lumières ; le côté de l'axe où la caméra est interdite.

**Chimie : atomes et molécules**
- Les couleurs des atomes (convention CPK : hydrogène blanc, carbone noir, azote bleu, oxygène rouge, chlore vert, soufre jaune, sodium violet) et leurs tailles relatives, indicatives.
- Les liaisons de chaque molécule : dihydrogène, dioxygène (double), diazote (triple), eau (coudée), dioxyde de carbone (deux doubles, droite), méthane, ammoniac. « Sel de table » est montré comme une paire d'ions, alors que le sel réel est un cristal.
- Phrase : « Les molécules sont dessinées à plat. Le méthane réel, par exemple, est en volume. »
- États de la matière : « Les mêmes particules, rangées autrement. Le liquide est presque aussi dense que le solide : les particules se touchent encore, mais ne sont plus rangées. C'est le gaz qui est beaucoup moins dense. L'eau fait exception (la glace flotte), d'où des particules neutres ici plutôt que des molécules d'eau. »
- Réaction : 2 H₂ + O₂ donne 2 H₂O. « Les atomes restent : quatre hydrogènes et deux oxygènes avant, les mêmes après. »

**Physique : forces et plan incliné**
- Le schéma : un bloc immobile sur un plan à 30°. Poids vers le bas, normale perpendiculaire au plan, frottement le long du plan vers le haut.
- Phrase : « Trois forces s'équilibrent : le poids tire vers le bas, le plan repousse le bloc, le frottement le retient. Les longueurs sont justes pour un angle de 30° : la normale vaut 87 % du poids, le frottement 50 %. Les trois flèches partent du centre du bloc, une simplification courante au tableau. »
- À vérifier : si la simplification (toutes les forces au centre) convient au niveau visé ; les noms « Normale », « Tension », « Frottement ».

**Génie mécanique : transmission**
- Signes : Engrenage (cercle et cercle primitif en trait mixte), Poulie, Courroie, Contact, Pivot, Bâti, Sens horaire, Sens antihoraire, Déplacement, Poulies et courroie, Deux engrenages, Levier.
- Phrase : « La petite roue entraîne la grande. Elles tournent en sens contraires, et la grande tourne deux fois moins vite. Le rapport est juste : 20 dents contre 40, donc deux tours de la petite roue pour un tour de la grande. Les deux cercles en trait mixte se touchent, c'est là que les dents s'engrènent. On ne dessine pas les dents : le cercle en trait mixte les remplace, comme en dessin technique. »
- À vérifier : la convention de dessin (trait mixte pour le cercle primitif), le symbole du pivot et du bâti.

**Biologie : circulation sanguine**
- Le cœur en quatre cases, vu de face (son côté droit à gauche du dessin) ; rouge pour le sang riche en oxygène, bleu pour le sang pauvre.
- Phrases : « L'épaisseur d'un vaisseau dit combien de sang y passe. Le rouge : sang riche en oxygène ; le bleu : sang pauvre en oxygène. » ; « Le sang passe deux fois par le cœur : une fois pour aller aux poumons, une fois pour aller aux organes. Le cœur est vu de face : son côté droit est à gauche du dessin. L'artère pulmonaire est bleue, car une artère est un vaisseau qui quitte le cœur, quelle que soit la couleur du sang. Les deux vaisseaux bleus se croisent sur le dessin : un petit pont blanc les sépare. »
- Boucle de rétroaction (pression artérielle) : « Quand la pression monte, le corps la fait redescendre. Le dernier lien revient au point de départ et ferme la boucle. Le signe « − » dit que l'effet corrige la cause. Avec un « + », l'effet l'amplifierait. »
- À vérifier : l'ordre des quatre boîtes de la boucle et leurs noms ; le trajet de chaque vaisseau.

**Biologie : écosystème**
- Le réseau d'une forêt : neuf êtres vivants, les décomposeurs, le sens des flèches (de celui qui est mangé vers celui qui mange).
- Phrases : « La flèche va de celui qui est mangé vers celui qui mange : elle suit l'énergie. La couleur d'une boîte dit son niveau dans le réseau : producteur, herbivore, carnivore, décomposeur. » ; « Chaque flèche se lit « est mangé par ». Un même animal mange plusieurs choses : les chaînes se croisent et forment un réseau. Les traits tiretés ferment une boucle : les restes de tous les êtres vivants vont aux décomposeurs, qui rendent les minéraux au sol, où les plantes les reprennent. La matière tourne en rond. L'énergie, elle, ne revient pas. »
- Flux d'énergie : « À chaque niveau, la plus grande part de l'énergie sert à vivre et part en chaleur. L'épaisseur des flèches est indicative. La part transmise d'un niveau à l'autre tourne autour de 10 %, avec de grands écarts selon les milieux. À l'échelle, chaque flèche serait dix fois plus mince que la précédente. »
- À vérifier : qui mange qui dans le réseau choisi ; le niveau (couleur) de chaque être vivant.

## 6. Relevé des protections retirées

36 protections retirées une à une : chacune fait rougir au moins un essai.

- **Fichier reçu** (essais unitaires, 21) : trop de pièces ; pièces trop emboîtées ; nombre attendu ; nombre borné ; texte borné ; liste bornée ; objet glissé dans un champ ; clé interne ; trop de champs ; chemin au motif ; couleur au motif ; texte d'une pièce borné ; nom du signe borné ; sorte inconnue ; identifiant de pièce ; ligne sans ses deux bouts ; pièces hors d'un groupe ; identifiant en double ; le partage passe par ces refus ; les pièces pèsent dans le poids du tableau ; nom gardé à la réunion.
- **Bibliothèque et contenu** (essais unitaires, 6) : « Garder » ne remplace qu'un modèle de la base ; un tableau reçu aussi ; un exemple est rendu en copie ; son contenu est lu sans passer par la base ; « Reprendre » sans l'écrit garde les signes ; un signe n'est pas de l'écrit.
- **Au navigateur** (9) : poser refusé au trimestre clos ; dupliquer donne des identifiants neufs ; le repli cache les rangées ; un exemple s'ouvre sur « Tout voir » ; crans de 15° ; le plus haut des signes se prend ; le signe en main se peint ; le signe se peint avec les images ; le rendu hors écran le peint.

Retirées plutôt que laissées sans essai : la borne des nombres répétée dans les champs lus, la longueur du chemin répétée à côté de celle de tout texte, le motif du chemin répété à la peinture.

**Sans essai** : la garde de « Déverrouiller » au trimestre clos. Rien ne se prend dans un trimestre clos, donc aucun geste n'y mène ; elle double celle de ses voisins (supprimer, dupliquer) et reste par cohérence.
