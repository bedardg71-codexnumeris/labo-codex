# Rapport : la gomme d'Annoter (visée 1.307)

27 décembre 2026. Consigne : `plans de travail/CADRAGE-2026-12-27-gomme-dans-annoter.md`. Codage approuvé par Grégoire le 27 décembre à 12 h 49 (Toronto), ordre de la barre accepté à 13 h 01. **Rien n'est fusionné ni en ligne : une PR en brouillon, posée sur le sommet de la 1.306.**

**Dernier relais.** Départ : `lot/1.306-conteneurs-caches` à `0229c87a` (PR 321). Branche : `lot/1.307-gomme-annoter`. Aucun numéro de version, aucune ligne écrite aux Nouvelles (une ligne est proposée plus bas).

**Ce qui est établi et ce qui ne l'est pas.** Établi par exécution sous Chromium, avec des gestes de stylet fabriqués : les sept essais du banc neuf, la barre à 1180 × 820 et 820 × 1180, la Modélisation. **Non joué : WebKit, Safari, l'iPad et le Pencil réel.** Un événement fabriqué ne dit rien de la paume, de la pression ni du `pointercancel` que Safari envoie de lui-même.

## Ce qui est fait

1. **L'outil.** `OUTILS.gomme` (js/travaux-outils.js), touche E par défaut (elle n'écrase pas une touche déjà prise : la règle d'enrichissement existante), une ligne dans la fenêtre « Raccourcis outils ». Le curseur de la souris est un cercle au rayon de la gomme.
2. **Le geste** (js/travaux-annotation.js). La gomme enlève le trait entier du Stylo qu'elle touche. Distance en pixels d'écran, segment contre segment, sur les points coalescés ; un trait d'un seul point compte. Rayon de 12 px, plus la demi-épaisseur du trait. Pencil et souris ; le doigt fait défiler la page. Rien n'est redessiné tant qu'aucun trait ne part.
3. **Seulement le Stylo.** Les formes, les textes, les tampons, les codes et les surlignages ne sont jamais lus par la gomme. Un ancien trait `tool: 'surligneur'` reste ; un ancien trait de stylo (sans `mot` ni `largeurAuTrace`) part.
4. **Annuler.** Un passage, du contact au lever, fait une seule entrée `suppression-multiple` et une seule sauvegarde. Aucun type neuf, aucune donnée neuve. Chaque trait porte son rang d'avant (`rang`) et reprend sa place à l'annulation ; « Supprimer la sélection » n'en porte pas et garde son comportement (retour à la fin de la liste).
5. **Geste interrompu** (`pointercancel`) : les traits reviennent, rien ne s'empile.
6. **La barre**, dans l'ordre accepté : mode, Verrouiller | Position, Sélection, Dupliquer, Supprimer, Gomme | Annuler, Rétablir | Stylo, Surligneur, Texte | Formes, Lignes | Couleur, Épaisseur | Personnaliser, Détacher. Un premier toucher sur Gomme la prend, un second ouvre son menu, où loge « Effacer la page ». Le bouton « Effacer la page » de la rangée est retiré, avec sa règle de style.
7. **La Modélisation** reçoit tout cela sans ligne à elle : elle monte la même barre.
8. **L'Aide**, mode Annoter : « Gomme » ajoutée aux outils, ligne « Effacer » réécrite.
9. **Icône** `icons/luciole/gomme.svg` (24 × 24, trait de 2, arrondi, `currentColor`).

## Mesures (Chromium, au doigt)

| Écran | Barre | Place libre |
|---|---|---|
| 1180 × 820 | une rangée, 53 px | 110 px (30 avant) |
| 820 × 1180 | deux rangées, 101 px (inchangé) | 318 px sur la seconde rangée |

Captures : `/mnt/project-files/gomme-annoter/captures-code/` (hors dépôt).

## Suppositions, à confirmer par Grégoire

- **S1. Palette détachée.** Le cadrage supposait « le même regroupement » que la barre. Je ne l'ai PAS fait en entier : la Gomme rejoint la bande du haut (Déplacer, Sélection, Dupliquer, Gomme), mais Annuler, Supprimer, Rétablir et « Effacer la page » restent en bas. Raison : Grégoire les a fait descendre le 3 novembre (« en haut, ces boutons s'accrochent au passage »). Les deux consignes se contredisent ; j'ai gardé la plus ancienne décision explicite.
- **S2. Rayon.** 12 px plus la demi-épaisseur du trait (0,4 px pour un trait de 2 à la largeur de référence). Sans ce demi-trait, un trait épais se laisserait effleurer sans partir.
- **S3. Raccourci tapé stylet posé.** Changer d'outil au milieu d'un passage le clôt : ce qui est parti reste parti, et s'annule d'un « Annuler ».
- **S4. Le dessin de l'icône**, de ma main, dans les normes des autres.
- **S5. Le curseur en cercle** n'existe qu'à la souris ; le Pencil ne montre rien (pas de survol géré).

## Mots à valider

- **G1.** Bulle du bouton : « Gomme [e] ». Tuile de la palette étendue : « Gomme ».
- **G2.** Aide, ligne « Outils » : « Gomme » ajoutée après « Sélection ».
- **G3.** Aide, ligne « Effacer » : « "Gomme" enlève, en entier, chaque trait de stylo qu'elle touche, et rien d'autre : les codes, les tampons, les textes, les formes et le surligneur restent. Pour ceux-là : avec "Sélection", touche l'annotation (ou entoure-la), puis la corbeille de la barre. Un second toucher sur "Gomme" offre "Effacer la page", qui retire toutes les annotations de la page, après une question ».
- **G4.** Nouvelles (proposée, non écrite) : « Annoter : la gomme revient. Elle enlève d'un passage les traits écrits au Stylo, sans toucher aux codes, aux tampons ni au reste. Dans la barre, Supprimer, Gomme, Annuler et Rétablir sont maintenant à gauche, près de la Sélection ; "Effacer la page" est dans le menu de la Gomme. »

## Source et stock

Aucune donnée n'est écrite autrement qu'avant. Stock : un raccourci « gomme » resté enregistré chez quelqu'un depuis avant le 20 octobre reprend du service avec sa touche d'alors. Qui a donné la touche E à un autre outil garde son choix : la gomme arrive alors sans touche.

## Essais

- Vitest entier : 16 697 verts sur 1 204 fichiers. Sentinelle #1124 remplacée par `sentinelle-gomme-annoter-2026-12-27.test.js` (la règle pure, l'ordre de la barre, ce que la gomme ne lit pas).
- Banc neuf `annotation-gomme.spec.js` (7 essais). Break-test joué : la règle « sauf le surligneur » retirée et le rang retiré font rougir trois essais, puis remis.
- Bancs réancrés : `deux-barres-annoter.spec.js` (ordre, bandes, un essai neuf pour le menu de la Gomme), `palette-annotation-disposition.spec.js` (onze badges, bande de quatre), `modelisation-jumelle-d-annoter.spec.js` (la gomme dans les deux pages).
- Famille Annoter sous Chromium (41 bancs, 268 essais) : 261 verts, 4 sautés, 3 rouges. Les trois sont rouges aussi sur le sommet de la 1.306, rejoués sans le lot : `annotation-formes-fermees-polygone` (cercle pointillé), `annotation-tampon-premier-toucher-1209`, `barre-outils-compacte` (chronomètre à 1180).
- Compteurs relevés, chacun avec son motif : icônes 68 → 69 ; interpolations nues de travaux-outils.js 97 → 98 ; `annuler` sort de la liste des fonctions au-dessus de 30 (32 → sous 31) ; `onPointerDown` ne monte pas (la branche loge dans `poseDunGeste`).

## Hors du lot, inscrit nulle part

- Effacer une partie d'un trait ; le double toucher du Pencil (cadrage, « Hors du lot »).
- Le rang gardé à l'annulation ne vaut que pour la gomme. L'étendre à « Supprimer la sélection » changerait un comportement que personne n'a signalé.
- Aucune fiche prise au BACKLOG : le lot voisin (tableau blanc) se code en même temps sur le même sommet, et « Dernier ID » serait en collision.

## Portes terrain (Safari, iPad, Pencil)

1. Écrire trois mots au Pencil, passer la gomme sur une lettre : elle part seule, le reste du mot reste.
2. Un passage rapide sur plusieurs traits fins : aucun n'est sauté. Un « Annuler » ramène tout.
3. Traverser un code, un tampon et un surlignage : ils restent.
4. Paume posée pendant qu'on gomme : rien d'autre ne s'efface, la page ne saute pas.
5. Un doigt, gomme en main : la page défile.
6. Second toucher sur Gomme : « Effacer la page » se touche bien au doigt.
7. La même chose dans la Modélisation, et barre détachée.
