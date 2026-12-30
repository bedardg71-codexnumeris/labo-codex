# Tableau blanc, lot C3-a : une vidéo de l'appareil posée sur le tableau (28 décembre 2026)

Branche `lot/tableau-blanc-c3-a`, sur C2-b (`5188b5a4f`, PR n° 352). Brouillon : ni assemblage, ni numéro de version, ni mise en ligne.
**Arrêt ici** pour l'essai de Grégoire sur l'iPad. Le pointeur éphémère (C3-b) n'est pas commencé.

⚠ La pile ne contient NI la PR n° 348 (fond pointillé) NI la PR n° 350 (correctifs du bloc de texte). À réunir à l'assemblage.

## 1. Ce qui est livré

- « + Média › Vidéo… » pose une vidéo de l'appareil (rien du web, choix de Grégoire). Elle se déplace, s'agrandit, se duplique et se supprime comme une image.
- Écrire dessus (trait, forme, texte, tampon) l'arrête et lie ce qu'on écrit à cet instant : c'est un marqueur. Il ne se voit que vidéo arrêtée là.
- Sous la vidéo : Lire ou Arrêter, marqueur précédent, barre du temps aimantée avec ses repères, marqueur suivant, temps, son.
- La lecture s'arrête à chaque marqueur, sauf si « Cacher ce qui est écrit » est allumé. Une seule vidéo joue à la fois ; page cachée, elles s'arrêtent.
- Après un rechargement, le cadre montre le nom du fichier et le nombre de marqueurs, avec « Choisir de nouveau ». Un autre fichier avertit avant d'être pris.

## 2. Où vont les données

Le fichier reste sur l'appareil : ni base, ni magasin, ni codex. Le tableau garde le nom, le poids, la durée, la place et ce qui est écrit.
⚠ **Le nom du fichier est gardé et voyage** (codex, fichier de partage). S'il nomme un élève, il le nomme là aussi ; l'export d'un modèle le rappelle.
Source et stock : une sorte d'objet NEUVE, aucun contenu existant à réparer.

Politique de contenu : `media-src 'self' blob:` ajouté, rien d'autre. Une vidéo d'un autre domaine est refusée (essai au navigateur).

## 3. Preuves (Chromium du nuage)

- Vitest entier : 17 008 verts. Une première passe avait 1 rouge du lot (un nom de variable), corrigé.
- ⚠ Le premier envoi est parti SANS les crochets du dépôt : ils n'étaient pas installés dans la copie du nuage. Installés ensuite ; la barrière des identités et Vitest ont jugé la suite.
- Banc neuf `tableau-blanc-video.spec.js` : 13 essais ; `tableau-blanc-video.test.js` : 14.
- Bancs voisins (tableau, partage, politique de contenu, mode hors ligne) : verts, 4 sautés par leur propre condition, et 1 rouge par intermittence, étranger au lot : `reserve-hors-ligne-lot-b:336` (relevé avant la fin d'un ménage, machine chargée), vert deux fois sur deux rejoué seul, sur ce lot comme sur C2-b.
- 24 protections retirées une à une font chacune rougir un essai. Deux ne mordaient pas d'abord (l'arrêt au marqueur, la page cachée : la vidéo finissait par s'arrêter seule) ; les essais ont été resserrés.

Mesures (`mesures-lot-c3-a.txt`) :

| Mesure | Résultat |
|---|---|
| Écart de `currentTime` après 25 allers-retours | au pire 0,001 ms |
| Fichier de 1,51 Go | ouvert en 210 ms ; Chromium entier +250 Mo environ, revenu au point de départ une fois le tableau fermé |
| Codex d'un tableau à une vidéo et un trait | 5,9 Ko, aucun fichier vidéo dedans |
| Ce codex ouvert puis réenregistré par C2-b, et par la 1.308.0 | contenu identique au retour |

**Pas joué** : Safari, iPad, Pencil, un vrai film, un fichier iCloud. L'écart d'instant sous Safari reste inconnu ; l'application retient l'instant demandé pour s'en protéger, mais ce n'est pas mesuré.

## 4. Limites connues

- Une page ne peut pas rouvrir seule un fichier : il faut le choisir de nouveau après chaque rechargement (une fois pour toutes les copies de la même vidéo).
- La petite vue d'un modèle montre le cadre, pas une image du film.
- Les formats lus sont ceux du navigateur ; un fichier illisible est refusé avec un mot.

- La barrière des identités ne connaît pas l'extension `.webm` : une vidéo de ce format ajoutée hors de `tests/fixtures/` passerait. Trouvaille inscrite ici, pas corrigée (hors du lot).

## 5. À valider par Grégoire

Mots :
1. « + Image » devient « + Média », avec « Vidéo… ».
2. « Choisir de nouveau ».
3. « Marqueur précédent », « Marqueur suivant », « Lire la vidéo », « Arrêter la vidéo », « Couper le son », « Remettre le son » (bulles des icônes).
4. « Ce n'est pas le même fichier » / « Le tableau attend « … ». Tu as choisi « … ». Si le film n'est pas le même, ce qui est écrit dessus ne tombera pas aux bons moments. » / « Utiliser ce fichier ».
5. « Vidéo non posée » / « Ce navigateur ne sait pas lire ce fichier vidéo. Essaie un fichier MP4 (H.264). » ; au second choix : « Vidéo non ouverte » / « … Rien n'a changé sur le tableau. »
6. « Fichier de la vidéo à choisir » / « Pour écrire sur cette vidéo, touche d'abord « Choisir de nouveau » : ce que tu écris se lie à un instant du film. »
7. Le rappel à l'export d'un modèle (la vidéo ne part pas, son nom part) et la phrase de l'Aide.

Suppositions :

8. Aucune image du film n'est gardée.
9. Écrire arrête la vidéo.
10. La lecture s'arrête à chaque marqueur, sauf écrit caché.
11. Une seule vidéo joue à la fois.

Décisions prises en route :

12. Sans son fichier, on n'écrit pas sur la vidéo.
13. Un autre fichier accepté remplace le nom sur toutes les copies de cette vidéo dans le tableau (Annuler le défait).
14. Le fichier choisi est retenu tant que la page reste ouverte.
