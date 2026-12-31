# Tableau blanc, lot E2-c : les étapes d'un schéma

31 décembre 2026. Branche `lot/tableau-blanc-e2-c`, sur `lot/tableau-blanc-e2-b` (PR n° 428). Brouillon : ni assemblage, ni version, ni mise en ligne.
Mandat : consigne du lot E (`CONSIGNE-2026-12-31-lot-E.md`), § 6. Le § 7 (E2-d) suit, dans sa PR.

## 1. Ce qui est fait

- **Dans l'atelier, « + Étape ».** Une étape de plus, pareille à celle qu'on voit, et on y passe. Ce qu'on y déplace, tourne, règle (un faisceau qu'on ouvre, une table qu'on étire) ou cache ne change pas les autres étapes. La couleur, le texte et le nom d'un signe sont les mêmes à toutes les étapes.
- **La barre des étapes** : deux flèches et « Étape 2 de 3 ». Dans l'atelier elle est rangée dans la bande, après « Supprimer l'étape ». Elle ne paraît que s'il y a des étapes.
- **« Supprimer l'étape »** retire celle qu'on voit. À une seule étape restante, la surface n'en garde aucune trace, et ce qui était absent revient.
- **« Cacher à cette étape »** : le signe pris est absent de cette étape, présent aux autres. « Absents : 1 » ouvre la liste des absents ; toucher un nom le remontre, pris.
- Un signe posé à la troisième étape est absent des deux premières (on peut l'y remontrer).
- **Le glissement.** D'une étape à l'autre, ce qui change glisse pendant 0,7 seconde, lentement au départ et à l'arrivée ; ce qui paraît ou disparaît le fait sur place, en fondu. Un angle tourne par le plus court chemin.
- **« Garder comme schéma » emporte les étapes.** Posé sur un tableau, le schéma se joue avec la même barre (« Étape 2 de 3 · Travelling »). Son cadre contient toutes ses étapes : il ne bouge pas quand on en change. L'étape montrée est enregistrée avec le tableau.
- **« Déverrouiller » fige l'étape montrée** : les signes libérés sont là où on les voyait ; ce qui était absent de cette étape n'est pas libéré.
- **« Garder comme signe » et « Grouper »** prennent l'étape qu'on voit, sans les autres.
- Deux exemples de plus : **« Travelling en trois étapes »** (cinéma) et **« Formation de l'eau en trois étapes »** (chimie).
- Une phrase de plus dans l'Aide (Animation, « Un tableau vide »).

**Pas dans ce lot** : emojis, SVG, contour à points, formules, partage de signes (E2-d).

## 2. Choix de code

- **Rien de neuf en base.** Aucune clé, aucune liste. Un schéma à étapes est un signe comme les autres, avec deux nombres (`etapes`, `et` : combien, et laquelle on voit) et, sur chaque pièce, une liste `ne` : ce qui lui est propre à chaque étape (place, angle, taille, réglages, accrochage, absence). Les champs ordinaires de la pièce disent l'étape montrée : une version qui ignore les étapes dessine le schéma tel qu'on l'a laissé.
- **Fichier neuf** : `js/tableau-blanc-etapes.js`, des calculs purs (ajouter, passer, supprimer, cacher, faire le schéma, l'état entre deux étapes). Il rend des copies, jamais l'objet d'origine. Le seul lecteur du format reste `js/tableau-blanc-signes.js`.
- **Changer d'étape est un geste** : Annuler y revient.
- **Le glissement n'est jamais écrit.** Le contenu dit tout de suite l'étape d'arrivée ; le mouvement n'est qu'une peinture par-dessus. C'est ce qui répond à la leçon du 27 déc. : un enregistrement pendant un glissement écrit l'étape d'arrivée et n'arrête rien. L'image et le PDF exportés montrent l'étape affichée, même demandés en plein glissement.
- Un geste commencé pendant un glissement le finit sur-le-champ. Annuler aussi.
- Un fichier reçu : les notes d'étapes sont vérifiées champ par champ (soixante au plus, nombres bornés, aucun champ étranger).
- Sentinelle de complexité tenue à 411 (`refus` et le calcul du glissement scindés).

## 3. Preuves (Chromium du nuage)

- Vitest entier : **17 899 verts** (1 263 fichiers), joué après la dernière retouche.
- Banc neuf des calculs `tests/unit/tableau-blanc-etapes.test.js` : 26 essais. Banc des exemples : 3 essais de plus.
- Banc neuf au navigateur `tests/integration/tableau-blanc-etapes.spec.js` : **13 essais** verts, dont un à 820 px.
- Tous les bancs du tableau blanc et de la modélisation au navigateur : **238 essais, 234 verts, 4 sautés** (ceux qui ne valent que sous WebKit), le banc neuf compris.
- **82 protections retirées une à une, 82 font rougir un essai** (51 aux calculs, 31 au navigateur). Relevé au § 6. Quatre étaient muettes au premier passage aux calculs et trois au navigateur : essais durcis, ou garde redondante retirée (§ 5).
- Mesure, 300 signes de trois pièces et dix étapes : passer d'une étape à l'autre 4,7 ms ; une image du glissement 4,0 ms de calcul ; « Garder comme schéma » 128 ms ; le schéma pèse 320 Ko.
- Captures regardées à 1180 et 820 px : la barre tient, sur un tableau comme dans l'atelier.

**Pas joué** : Safari et WebKit, l'iPad, le doigt, le Pencil ; le thème sombre. Le glissement n'a été vu que par des images arrêtées, pas en mouvement.

## 4. À valider par Grégoire

Mots :

1. Dans la bande de l'atelier : « + Étape », « Supprimer l'étape », « Cacher à cette étape », « Absents : 1 ».
2. Sur la barre : « Étape 2 de 3 » dans l'atelier ; « Étape 2 de 3 · Travelling en trois étapes » sur un tableau. Bulles des flèches : « Étape précédente », « Étape suivante ».
3. Les messages : « Étape 2. Déplace, règle ou cache des signes : l'étape 1 ne change pas. » ; « Aucune étape ajoutée. Pose d'abord au moins un signe : une étape dit où sont les signes. »
4. Les bulles : « Ajouter une étape, pareille à celle-ci, pour y déplacer, régler ou cacher des signes » ; « Le signe pris est absent de cette étape ; il reste aux autres » ; « Les signes absents de cette étape. Touche un nom pour le remontrer. »
5. Les exemples : « Travelling en trois étapes » avec son étiquette « Rencontre » ; « Formation de l'eau en trois étapes », l'intertitre « La même réaction, en trois étapes », la légende du milieu « Les liaisons se défont », et la mention « Prends le schéma, puis joue ses étapes avec les flèches. L'étape du milieu est une image : dans la réalité, les liaisons ne se défont pas toutes d'un coup. »
6. La phrase de l'Aide : « Dans l'atelier, « + Étape » ajoute une étape : ce que tu déplaces à une étape ne change pas les autres. « Garder comme schéma » emporte les étapes ; sur un tableau, deux flèches les font jouer, et les signes glissent de l'une à l'autre. »

Suppositions :

7. Changer d'étape s'annule comme un autre geste. Sur un tableau, l'étape montrée fait partie du tableau : jouer un schéma enregistre le tableau, comme déplacer un signe.
8. Dans un trimestre clos, un schéma reste à l'étape où on l'a laissé : les deux flèches sont éteintes.
9. Sur une surface à étapes, « Garder comme signe » et « Garder comme schéma » ne changent pas la surface : on peut continuer ses étapes. (Sans étapes, rien ne change : les signes pris deviennent le signe gardé, comme en E2-a.)
10. Un trait du stylo ou un texte de la barre est le même à toutes les étapes ; seuls les signes ont une place par étape.
11. Un signe groupé ou dégroupé dans l'atelier devient pareil à toutes les étapes.
12. Un schéma à étapes posé dans l'atelier n'y joue pas ses étapes : il reste tel qu'on le voit, et pris dans un autre schéma il est figé.
13. Soixante étapes au plus.
14. Quand le système demande moins de mouvement (réglage d'accessibilité), l'étape change d'un coup, sans glissement.
15. Sur un tableau qui porte plusieurs schémas à étapes, la barre joue celui qui est pris ; sans rien de pris, le premier.
16. Sur un tableau, la barre est en haut, avec « Signes » et « Aimant ». Dans l'atelier, elle est dans la bande.
17. Le travelling : le chariot, la caméra et un personnage avancent ensemble vers l'autre. L'étiquette « Rencontre » ne paraît qu'à la troisième étape.
18. La formation de l'eau : l'étape du milieu montre toutes les liaisons défaites, ce qui est une image et non le mécanisme. Aucun enseignant de chimie ne l'a relue.

## 5. Trouvailles

- *Corrigé (mon lot)* : la barre des étapes, d'abord posée en bas du tableau, passait sous l'écran à 1180 × 820 et à 820 × 1180. Elle est maintenant en haut.
- *Corrigé (mon lot)* : « Garder comme schéma » sur une surface à étapes remplaçait les signes de la surface par le schéma, et les étapes n'étaient plus modifiables. La surface reste maintenant telle quelle (point 9).
- *Retiré (mon lot)* : trois gardes redondantes que leur retrait ne faisait rougir nulle part.
- *Inscrire et continuer (code d'avant, E2-a)* : dans l'atelier à 820 × 1180, « Signes », « Aimant » et « Cacher ce qui est écrit » sont en bas de la scène, sous l'écran tant qu'on n'a pas fait défiler la page. À regarder sur l'iPad.
- *Inscrire et continuer (code d'avant)* : à 820 px, le groupe de boutons posé sur le tableau va sur deux lignes quand un schéma est pris, et la seconde passe sous la palette ouverte.

## 6. Relevé des protections retirées

Scripts : `retraits-lot-e2-c.py` (calculs) et `retraits-navigateur-lot-e2-c.py`, dans `/mnt/project-files/tableau-blanc/lot-e/`.

Aux calculs (51) : des copies et jamais l'objet d'origine ; pas plus de soixante étapes ; l'étape neuve juste après celle qui est montrée, et on y passe ; un signe posé depuis absent des étapes d'avant ; l'étape quittée notée ; aller dans les bornes, et l'étape déjà montrée ne change rien ; à une seule étape plus de trace ; la suivante montrée après une suppression ; cacher seulement avec des étapes, sur une copie ; remontrer seulement un absent ; un groupe présent partout, et sans trace sur une surface sans étapes ; pas de schéma à étapes sans étapes, ni si les formes diffèrent ; les pièces recalées au milieu de l'étape montrée ; l'absence étape par étape ; le nombre d'étapes et celle qui est montrée ; l'absence portée par la pièce ; le schéma pris joué d'abord ; l'étape montrée dans ses bornes ; l'angle par le plus court chemin ; ce qui paraît le fait sur place ; les deux fondus ; l'allure douce ; l'arrivée bornée ; une copie ; les bouts d'une ligne ; le cadre de toutes les étapes ; un absent ne se touche pas ; une copie à l'étape demandée ; une étape qu'il n'a pas ; l'absence qui s'en va avec la note ; déverrouiller fige, sans les pièces absentes ; les liens des notes d'un schéma dupliqué ; six refus d'un fichier reçu ; six points des deux exemples.

Au navigateur (31) : le glissement lancé, peint en chemin, pas peint deux fois, son cadre à l'arrivée ; un enregistrement ne l'interrompt pas ; un geste commencé le finit ; rien si moins de mouvement ; Annuler le finit ; la barre seulement avec des étapes, ses flèches éteintes aux deux bouts, la surface jouée dans l'atelier ; « Supprimer » et « Cacher » seulement avec des étapes ; « Cacher » éteint sans signe pris ; « Absents » seulement s'il y en a ; un absent ni peint, ni pris par un cadre, et qui quitte ce qui est pris ; un signe remontré est pris ; « Supprimer l'étape » branché ; garder laisse la surface ; un signe gardé sans étapes ; un schéma gardé avec les siennes ; le cadre de toutes les étapes ; le nom du schéma sur la barre ; l'image exportée ; le trimestre clos (flèches et moteur) ; la barre rangée dans la bande, puis revenue sur le tableau.
