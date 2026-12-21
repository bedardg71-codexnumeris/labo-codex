# Rapport : vue de captation, premier temps

21 décembre 2026, 14 h 55 (Toronto). Fil « Coder la vue de captation (premier temps) » (Fable).
Consigne : `plans de travail/CONSIGNE-2026-12-20-vue-de-captation-temps-1.md`, approuvée telle quelle par Grégoire le 20 déc.
Branche `lot/vue-de-captation-temps-1`, partie de main `a54904a9b` (1.282.0). PR en brouillon, ni fusion ni mise en ligne, version non fixée (visée : 1.283).

## 0. Révision du 21 décembre, après l'essai de Grégoire sur l'iPad (15 h 09 à 15 h 22)

Ce qui suit REMPLACE, là où ils divergent, les § 1 à 5 écrits à 14 h 55.

- Essai sur l'aperçu de la PR, en démo : « Ça fonctionne », puis « Oui, ça marche » (passage par « Préparer », S1).
- **Décidé par Grégoire** : la fonction s'appelle « Captation » (ni « vue », ni « En classe ») ; elle ne loge pas dans le menu de l'en-tête (D18 revu) ; une carte « Captation » de « Tes outils », à l'accueil, prend la place de la carte « Listes ».
- **Codé** : la ligne « Vue de captation » est retirée du menu (et ses mots C1, C2) ; `OUTIL_CAPTATION` et `outilsOfferts()` dans `js/accueil-aujourdhui.js` ; `VueCaptation.ouvrir()` ; titre « Captation » ; ligne de retour « Revenir à la captation » ; masque `.ico-acc-image` (copie de `icons/luciole/image.svg`, inscrite à la sentinelle des copies). Les quatre essais qui épinglent le menu de l'en-tête sont revenus à leur état de main.
- **Supposé, à confirmer (S10)** : la carte « Listes » reste tant qu'aucun groupe n'existe, et « Captation » la remplace dès qu'il y en a un. Motif : sans groupe la captation ne s'offre pas, la carte serait morte, et c'est par « Listes » qu'on inscrit le premier groupe. Ensuite, les listes s'atteignent par Cadre › Trimestre.
- **Supposé, à confirmer (S11)** : le dessin de la carte est `image.svg` (aucun dessin neuf ; il n'existe pas d'appareil photo dans `icons/luciole/`).
- **Limite dite (S12)** : on sort de la captation par le menu de l'en-tête, « Vue étendue ». Avec une entrée par une carte, cette sortie est peu découvrable ; rien n'est codé pour y remédier (un mot neuf serait à choisir).
- Mesuré : Vitest, suite entière, 14 885 essais (un rouge à la première passe, la sentinelle #858 des découpes, corrigé dans mon essai neuf en passant par `tranche()`, puis rejoué seul : vert) ; Chromium : `vue-de-captation.spec.js` (2), `menu-demo`, `parcours-1-et-2` verts ; `accueil-epure-2026-11-07.spec.js` : « chaque outil mène où il le dit » rougissait (en démo, « Voir mes listes » n'est plus là), mis à jour (la carte « Listes » est jugée avant la démo) ; son essai du pied de page est rouge, sans lien avec ce lot (pied de page refait en 1.273.3, non vérifié ici sur main).
- Non rejoué après la révision : les break-tests du § 5 et les autres bancs voisins.

## 1. Ce qui est fait (état de 14 h 55)

- Une troisième ligne dans le menu de l'en-tête, « Vue de captation », sous « Vue simple » et « Vue étendue ».
- Un écran « En classe » : le menu du groupe, puis deux gros boutons, « Photographier une production » et « Observer ». Aucun résultat, aucune note, aucun tableau.
- Le groupe se choisit par le chemin du menu de l'en-tête. La photo ouvre la fenêtre de la PR 182, sans argument. « Observer » ouvre l'écran des cibles pour un groupe « Par standards », celui des critères pour les autres.
- Basculer n'écrit rien dans les données : le choix vit dans `localStorage` (`laboCodex.vue`), comme pour les deux autres vues.
- `js/config.js` et `js/navigation.js` ne sont pas touchés.

## 2. Fichiers

| Fichier | Changement |
|---|---|
| `js/vue-captation.js` (neuf) | L'écran, le menu du groupe, les deux gestes, la ligne du menu, le retour. N'écrit dans aucun stockage. |
| `css/vue-captation.css` (neuf) | Ce que la vue masque, le menu de l'en-tête dans la vue, la ligne de retour, la mise en page. |
| `js/vue-simple-donnees.js` | `VUES.CAPTATION` ; la règle du démarrage (`vueAuDemarrage`). |
| `js/vue-simple.js` | `_poser` pose la classe `vue-captation` ; `basculer` accepte la troisième valeur ; `vueCourante` (la marque du fichier). 15 lignes. |
| `js/tableau-cibles.js` | `TableauCibles.observer` : la porte du tableau, sans le tableau derrière. |
| `js/tableau-notation.js` | `construireContexte` exposé (une ligne). |
| `js/travaux-ui.js` | Après une importation, retour à la vue si elle est prise (deux lignes). |
| `index.html` | La ligne du menu, la section, la ligne de retour, les deux fichiers neufs, cinq jetons. |

Conflit attendu avec le lot 1 du hors ligne : les jetons d'`index.html`, peut-être `js/vue-simple.js`.

## 3. Suppositions (à confirmer par Grégoire)

| N° | Supposition | Pourquoi |
|---|---|---|
| S1 | **La photo passe par « Préparer », comme partout.** Après « Terminer », l'écran « Préparer » s'affiche (recadrage, confirmation). Une ligne « Revenir à « En classe » » ramène à la vue ; l'importation confirmée y ramène d'elle-même, groupe gardé. | La consigne demande à la fois « on revient à la vue » et « par les chemins qui existent ». Le chemin qui existe passe par « Préparer » : une photo n'est dans le codex qu'une fois l'importation confirmée. Autre lecture possible : revenir tout de suite à la vue et laisser les photos s'accumuler dans la file (elle survit au rechargement), pour tout confirmer plus tard. À juger en classe. |
| S2 | Le groupe se choisit par `changerGroupeCoursActifV2`, pas par `changerCoursDepuisEntete(id, true)` que la consigne nomme. | Lu au code : le second ne met pas à jour le menu de l'en-tête, que la confirmation de l'importation lit pour nommer le groupe. Inférence : le mauvais groupe aurait pu être nommé. Non mesuré. Le premier est le chemin du menu de l'en-tête lui-même et celui de la vue simple. |
| S3 | La vue est celle de l'enseignant·e : le menu du groupe n'offre pas les services (orthopédagogie, centre d'aide), ni un groupe retiré du menu de l'en-tête. | Consigne, § 5. |
| S4 | La ligne du menu ne se montre que s'il existe au moins un groupe dans le trimestre actif. Elle n'est pas offerte depuis la vue simple, dont le menu garde sa seule ligne. | « Jamais la vue de départ d'un codex qui n'a rien » ; le menu de la vue simple est arrêté par Grégoire (9 nov.). |
| S5 | La page rechargée retrouve la vue de captation, si elle s'offre encore. Sinon, la règle d'avant s'applique. | Un iPad posé en classe qui se recharge ne devrait pas changer d'écran. |
| S6 | Hors de l'écran de la vue (« Préparer », l'Aide, les Réglages ouverts par le menu), l'application retrouve ses barres, et la ligne de retour reste visible. | Aucune impasse : le menu habituel reste tel quel (§ 4.3), et ses lignes mènent ailleurs. |
| S7 | Un codex enregistré depuis la vue de captation porte la marque « étendue ». | D17 : la vue ne voyage pas avec le fichier. |
| S8 | « Par standards », quand il n'y a rien à observer (aucune cible, aucun·e étudiant·e) : une fenêtre dit le mot du tableau des cibles, tel quel, sous le titre « Observer ». | Sur le tableau, le bouton n'existe pas dans ce cas ; ici il existe toujours. Aucun mot neuf. |
| S9 | Aucune icône. Menu du groupe de 56 px de haut, boutons de 88 px. Le nom d'un groupe est celui du menu de l'en-tête. | Un iPad tenu d'une main ; le nom suit ainsi le mode anonymisé et la démo. |

## 4. Mots

| Réf. | Où | Mot | État |
|---|---|---|---|
| C1 | Ligne du menu | « Vue de captation » | RETIRÉ le 21 déc. (plus de ligne au menu) |
| C2 | Sous-ligne | « Photographier et observer en classe » | RETIRÉ le 21 déc. |
| C3 | Titre de l'écran | « Captation » | approuvé le 21 déc. (remplace « En classe ») |
| C4 | Étiquette du menu du groupe | « Groupe » | approuvé |
| C5 | Bouton | « Photographier une production » | approuvé |
| C6 | Bouton | « Observer » | approuvé |
| C7 | Ligne de retour, hors de l'écran | « Revenir à la captation » | approuvé le 21 déc. |
| C8 | Carte de l'accueil : titre, phrase, bouton | « Captation » ; « Photographier une production ou observer, en classe. » ; « Ouvrir la captation » | approuvé le 21 déc. |
| (repris) | Première option du menu, sans groupe choisi | « — Choisir — » | repris de la fenêtre « Photographier une production » |

Les noms de travail (« satellite », « Luciole entière ») ne sont nulle part dans l'app ; un essai le garde.

## 5. Mesures

- Vitest, suite entière : 14 883 essais, 14 882 verts ; le seul rouge était la sentinelle qui épingle les lignes du menu (`vue-simple.test.js`), mise à jour pour la ligne neuve, puis rejouée seule : verte. 23 essais neufs (`tests/unit/vue-de-captation-2026-12-21.test.js`).
- Chromium, banc neuf `tests/integration/vue-de-captation.spec.js`, avec la démo, en 1 024 × 768 et en 390 × 844 : 2 verts. Il juge : la ligne absente sans groupe ; l'entrée par le menu ; rien d'écrit à la bascule (relevé de toutes les clés avant et après) ; l'écran et ses seuls contrôles ; aucun débordement ; 44 px au moins ; « Observer » par critères puis « Par standards » ; la liste d'étudiant·es de la fenêtre photo égale à celle du groupe choisi ; « Préparer », la ligne de retour, le retour après l'importation ; le rechargement ; la sortie par « Vue étendue ».
- Bancs voisins rejoués sous Chromium : `vue-simple.spec.js` (72), `photographier-une-copie.spec.js`, `je-regarde-cibles`, `menu-demo`, `parcours-1-et-2`, `par-standards-niveau-retenu`, `ortho-lot-1`. Trois bancs épinglaient la liste du menu et ont reçu la ligne neuve (`vue-simple.spec.js`, `menu-demo-2026-11-16.spec.js`, `parcours-1-et-2-2026-11-08.spec.js`).
- Rouges sous Chromium qui le sont aussi sur main (mesuré en retirant le lot) : `ortho-lot-3-navigation-et-menu` (2), `ortho-menu-vue-orthopedagogie` (2), `en-tete-epure-2026-11-07` (3). Non touchés.

### Vérification adverse (break-tests, code restauré après chacun)

| Sabotage | Résultat |
|---|---|
| `vueAuDemarrage` rend la captation même quand elle ne s'offre pas | Vitest : 1 rouge |
| Le filtre des services retiré de `groupesOfferts` | Vitest : 4 rouges |
| `porteObserver` inversée | Vitest : 2 rouges |
| `changerGroupe` écrit `groupeCoursActif` lui-même | Vitest : 2 rouges |
| Le retour après l'importation retiré de `travaux-ui.js` | Chromium : 2 rouges |
| La règle CSS de la ligne de retour neutralisée | Chromium : 2 rouges |
| Le réaffichage de la vue quand les données deviennent lisibles retiré de `vue-simple.js` | Chromium : 1 rouge sur 2 (l'autre largeur avait déjà ses groupes au premier passage) |

## 6. Non jugé ici

- L'appareil photo réel de l'iPad et l'usage en classe : essai de Grégoire, sur un petit codex d'essai ou la démo, jamais son codex dans un aperçu Netlify.
- Safari : le verdict WebKit reste celui de l'assemblage, sur le Mac. La feuille de style emploie `:has()`, déjà employé par `css/orthopedagogie.css`.
- Le mode anonymisé dans la vue : la vue reprend les noms du menu de l'en-tête et les fenêtres existantes ; non essayé.

## 7. Trouvaille, hors du lot

- Lu au code, non mesuré : la fenêtre « Photographier une production » offre les productions par `obtenirDonneesSelonMode('productions')`. Si cette liste porte les productions de tous les cours du trimestre, le menu « Production » de la fenêtre les montre toutes, quel que soit le groupe choisi. Issue : **inscrire et continuer** (contenu de la PR 182, non touché ici). À mesurer avant d'en faire une fiche.

## 8. Captures

`/mnt/project-files/photo-copie/vue-de-captation/` : `carte-accueil-1024.png`, `carte-accueil-390.png`, `vue-de-captation-1024.png`, `vue-de-captation-390.png`, `observer-par-standards-1024.png`, `observer-par-standards-390.png`, `photographier-1024.png`, `photographier-390.png`, `preparer-avec-retour-1024.png`, `preparer-avec-retour-390.png`.

## 9. Nouvelles proposées (à valider)

« Pour la classe : à l'accueil, la carte "Captation" réunit sur un seul écran le choix du groupe, "Photographier une production" et "Observer". Pensée pour l'iPad tenu d'une main. À l'essai. »
