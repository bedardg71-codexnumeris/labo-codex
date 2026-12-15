# Rapport du lot B de la 1.276 : Évaluer, la barre Paramètres

15 déc. 2026, session du nuage (Fable). Consigne : `/mnt/project-files/plan-1.276/CONSIGNE-1.276-deux-barres.md` (14 déc.), maquette `MAQUETTE-deux-barres.html`, mode Évaluer.

- Branche : `lot/deux-barres-B-evaluer-2026-12-15`, partie du lot A (`lot/deux-barres-A-annoter-2026-12-15`, commit `d5a7386`, retouches du 15 déc. comprises). PR en brouillon vers la branche du lot A. Aucune fusion, aucune release, aucune mise en ligne.
- Textes neufs : `plans de travail/TEXTES-2026-12-15-deux-barres.md`, D8 à D19, VALIDÉS par Grégoire le 14 déc. à 21 h 38 (Toronto), avec D1 à D7.
- Le lot C (aide et parcours) n'est pas commencé.

## Ce qui est fait

**La barre d'Évaluer.** En Évaluer, avec une copie, la deuxième barre porte, de gauche à droite : « Évaluer ▾ », Verrouiller, « Effacer la saisie », la case « Incomplet », puis une bande de trois boutons à menu, Intégrité, Jeton et Paramètres. Chaque bouton à menu montre son nom en petit et le choix courant dessous (« Recevable », « Aucun », « grille · échelle »), avec le triangle du lot A. La colonne et la palette « Paramètres » n'existent plus dans ce mode.

- Les nœuds sont DÉPLACÉS, pas recréés (`js/travaux-barre-evaluer.js`, `monter` et `demonter`) : `#btnVerrouillerEvaluation`, `#btnEffacerSaisie`, `#caseTravailEnCours`, `#optionsJetons`, les groupes de la grille, de l'échelle, de la cartouche et du statut, le sort d'une copie non recevable et ses notes. Les ids que lisent `evaluation*.js` restent uniques ; le banc le compte. En quittant Évaluer, tout retourne au panneau, à sa place. Le formulaire sans copie garde son panneau « Paramètres » d'avant.
- Intégrité : le menu montre les quatre choix du menu d'origine, lus dedans (rien n'est recopié) ; un toucher écrit dans ce menu, qui porte la règle. Un soupçon ou une non recevable colore le bouton et montre le sort et les notes dans le menu.
- « Effacer la saisie » demande d'abord (fenêtre neuve, textes D8 à D10). « Annuler » garde tout.
- Paramètres : grille, échelle, cartouche, et la correction de l'identité d'une copie. Le menu s'ouvre seul quand une copie n'a pas encore de production.

**La Rétroaction compacte** (nouvelle version dans `VERSIONS_PALETTES`, préférence `paletteRetroactionCompacte`) : onglets minces, Options, Régénérer, Copier et Copier tout en icônes dans l'en-tête, « Un mot pour ton étudiant·e » replié sous une ligne qui l'ouvre.

**« Optimiser l'espace »** (`js/travaux-disposition.js`) : un bouton à icône à côté du zoom, enfoncé quand la disposition est rangée (« Rétablir ma disposition »). Il compacte les palettes du mode affiché et les empile contre un bord : Évaluation et Rétroaction sur 420 pt en Évaluer, Codes et Tampons en Annoter. La copie s'arrête avant elles, et en Évaluer elle prend la largeur qui reste. La disposition d'avant n'est pas écrasée : la rangée s'écrit sous `<id>-geometrie-optimisee`, et « Rétablir » rend les places et les versions. Un mode n'entraîne pas l'autre.

**La préférence « Palettes : à droite / à gauche »** (carte « Outils de saisie », `cotePalettes`) : le côté où « Optimiser » range. À gauche, l'icône se retourne.

**La remise unique des positions d'Évaluer** : les deux palettes d'Évaluer lisent désormais `<id>-geometrie-2`. Une position posée avant la 1.276 est ignorée et laissée telle quelle dans le navigateur (rien n'est effacé chez l'utilisateur).

## Mesures (Chromium, au doigt, 1 180 × 820)

- Barre d'Évaluer : 53 px de haut, une rangée, aucun bouton coupé, cibles de 44 pt (« Effacer la saisie » fait 132 × 40, la hauteur qu'il avait).
- Place libre dans la barre : 258 px avec « Verrouiller », 241 px avec « Déverrouiller ».
- Zone de la copie : 1 170 × 724 px. Sans la palette « Paramètres » (200 pt), la copie libre à gauche de l'Évaluation passe de 272 à 474 pt dans la disposition ordinaire.
- Disposition rangée : palettes sur 420 pt, la copie a 734 pt, sa page s'y ajuste à 694 pt de large.
- Grille de cinq critères, rangée : l'Évaluation compacte fait 374 px et ne défile pas. Grille de huit critères : elle s'arrête à la moitié de la zone (362 px) et défile ; la Rétroaction garde plus de 300 px.
- Portrait 820 × 1 180 : la barre passe sur deux rangées (99 px), rien n'est coupé. Rangées, les palettes prennent 436 des 810 pt : la copie n'a plus que 374 pt.

## Choix faits seul (à confirmer)

1. **Ordre de la barre** : la case « Incomplet » passe avant Intégrité (la consigne la mettait entre Intégrité et Jeton), pour que les trois boutons à menu forment une seule bande, comme le dessin demandé le 15 déc. pour la barre d'Annoter. CONFIRMÉ par Grégoire le 14 déc. à 21 h 38.
2. Le menu « Statut de la remise » reste caché, comme aujourd'hui (la maquette le montrait dans Paramètres).
3. Le signal « consignes non transmises » monte en haut de la palette Évaluation.
4. La disposition ordinaire (non rangée) reste côte à côte, comme avant. L'empilement à droite n'arrive qu'avec « Optimiser ».
5. « ⤢ Agrandir la copie », vu sur la maquette, n'est pas codé : la consigne ne le demande pas.
6. Les icônes de l'en-tête de la Rétroaction compacte font 36 × 32 au doigt, sous les 44 pt : l'en-tête d'une palette n'a pas cette hauteur.
7. Changer la préférence du côté n'a d'effet qu'au prochain toucher d'« Optimiser ».
8. Dans la barre, la case dit « Incomplet » ; le panneau du formulaire sans copie garde « Incomplet ; travail en cours ». Le message de la palette Évaluation change (D19).

## Deux défauts trouvés en mesurant, corrigés

- Rangée, la copie à « pleine largeur » glissait sous les palettes : le zoom mesurait toute la zone. Il retranche maintenant la place gardée aux palettes (`_largeurReservee`, `js/travaux-visionneuse.js`).
- Une longue grille poussait la Rétroaction hors de la zone : l'Évaluation compacte suit son contenu. Rangée, elle est plafonnée à la moitié de la zone.

## Essais

- Vitest entier : 14 453 verts sur 14 454. Le rouge, `sentinelle-anticache-fichiers-modifies`, veut des jetons `?v=` au jour du build de `version.json` (14 déc.) ; ceux des lots A et B sont du 15. Il est rouge aussi sur la branche du lot A (vérifié sur `d5a7386`) et se règle à l'assemblage (`release.mjs`), pas dans un lot.
- Banc neuf `tests/integration/deux-barres-evaluer.spec.js` : 11 essais, verts en Chromium, au doigt, sans `page.click` ni `waitForTimeout`. L'essai de la page qui tient dans la largeur restante a été vu rouge avant le correctif (page de 1 130 pt dans 734).
- Bancs adaptés (la palette « Paramètres » n'existe plus, la Rétroaction a deux versions, clé `-geometrie-2`) : `evaluer-868-avec-ou-sans-copie`, `liste-651-annoter-depuis-le-mode-evaluer`, `visionneuse-anonymisation-garde-la-copie-1122`, `verrou-palette-annotation-1024`, `palettes-une-famille`, `palette-evaluation-compacte`, `palette-evaluation-un-defilement-1214`, `palette-retroaction-compacte`, `barre-outils-compacte`, `deux-barres-annoter`, et un essai unitaire (`statut-incomplet-travail-en-cours`).
- Chromium, 566 essais des bancs qui touchent Annoter et Évaluer, puis les rouges rejoués seuls. Restent rouges, tous AUSSI rouges ou instables sur la branche du lot A (rejoués dessus) :
  - `barre-outils-compacte` « trois étiquettes » (déjà rouge sur main, selon le rapport du lot A ; le bouton « Optimiser » lui prend 32 px de plus) ;
  - `palette-evaluation-compacte` « la bulle » (le défilement de la palette ne ferme plus la bulle) ;
  - `palette-retroaction-compacte` « la mesure du rapport » (champ de 393 px en plein écran, 443 attendus : la deuxième barre prend sa hauteur) ;
  - `lot-a-anonymisation-enregistre` R5 ;
  - `critere-algorithmique-dit-vrai` #1131 (instable : 2 rouges sur 3 passages sur le lot A).
- Chromium n'est qu'un indice : le verdict WebKit se joue sur le Mac à l'assemblage.

## Ce qui reste

- Lot C : l'aide (« Panneau Paramètres (gauche) ») et les parcours assistés. Les témoins des parcours visent déjà la palette Évaluation ; leurs phrases n'ont pas bougé.
- Les deux rouges que le lot A a apportés (la bulle, la mesure du rapport) sont à trancher avec lui.
- Sentinelles : aucun cliquet relevé ; `afficherPalettesEval` descend de 39 à 37.
- Source ou stock : la remise des positions n'écrit rien chez l'utilisateur ; les anciennes clés `-geometrie` des deux palettes d'Évaluer restent dans son navigateur, inertes.

## Points ouverts

- Portrait 820 : rangée, la copie n'a que 374 pt. Faut-il un autre rangement en portrait (palettes sous la copie) ?
- L'ordre de la barre (choix 1) et la disposition ordinaire restée côte à côte (choix 4) sont les deux choix qui s'écartent le plus de la maquette.
