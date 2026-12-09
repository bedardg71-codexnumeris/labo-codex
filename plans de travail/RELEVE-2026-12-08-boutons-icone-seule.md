# Relevé du 8 déc. 2026 : les boutons à icône seule (#1044)

> Lecture seule, `main` à `bf22d44fa`. Méthode : lecture du code (balayage de `index.html` et des gabarits de `js/`, puis vérification à la main de chaque cas douteux). Aucun écran ouvert : ce relevé dit ce que le code **prescrit**, pas ce qui a été vu.
> Principe (Grégoire, 9 oct. 2026) : « un mot est souvent plus explicite qu'une image ».
> La colonne « Mot proposé » reste vide : les mots seront proposés à Grégoire un écran à la fois, par le fil du relevé.

## Total

- **153 entrées** sans mot visible, hors fermetures. Une entrée = un bouton, ou un gabarit répété pour chaque élément d'une liste (les 12 pastilles de couleur comptent pour une).
- **Fermetures de fenêtres : ≈ 53**, en trois familles (tableau à la fin).
- Au moins un tiers est dans une palette ou une barre où la place est comptée (colonne « Place »), surtout dans la palette d'annotation (188 px de large).
- **16 fermetures et 18 autres entrées n'ont ni infobulle ni `aria-label`** : leur sens n'est donné nulle part en mots.

Abréviations : « titre » = attribut `title` (infobulle) ; « aria » = `aria-label` ; « — » = rien.

## Écart avec la consigne

La consigne dit que la carte n'a plus de bouton à icône seule depuis le lot 3 (9 oct., `3fee7383b`). C'était vrai de la barre ce jour-là, mais le lot « Les pages sans doublons » (7 nov. 2026, esquisse 67) a remis **Annuler, Rétablir et Rechercher en icônes seules** (commentaire dans `index.html`, vers la ligne 4293). La carte garde aussi d'autres icônes seules : les panneaux, la barre d'alignement, les commandes d'objectif (tableau Conception › Carte).

## Tri du 9 déc. 2026 : icône, mot, ou à discuter

Critère retenu avec Grégoire le 9 déc. : **l'icône reste quand c'est une convention établie hors de l'app** (fermer, annuler, rétablir, loupe, corbeille, flèches de page, zoom − et +, outils de dessin, pastilles de couleur, ✓ et ✎ d'édition). **Un mot remplace l'icône quand elle est propre à l'app ou ambiguë.** Le principe du 9 oct. (« un mot est souvent plus explicite qu'une image ») s'applique donc au second groupe seulement : on ne paie pas en place un mot qu'une convention rend déjà.

Les numéros renvoient aux tableaux par écran plus bas. Ce tri est une proposition : Grégoire tranche le groupe « à discuter » et valide les deux autres.

| Groupe | Combien | Entrées |
|---|---|---|
| **Mot** (icône propre à l'app ou ambiguë) | 17 | 3 anonymisation · 12 et 90 versions de palette · 43, 44 réinitialiser (Calendrier) · 46, 47, 80, 81 profil (👤 et pictos) · 49 ✓ « tout le monde présent » · 50 ↻ et 84 ↺ réinitialiser · 63 défaire le regroupement · 114 bibliothèque de tampons · 115, 116 bascules des palettes Codes et Tampons · 131 décharger le codex data |
| **À discuter** | 26 | 13, 14, 62, 91, 118, 120, 123 « − » pour replier (proche du « − » de zoom ou de retrait) · 15–20 barre d'alignement (glyphes des logiciels de dessin) · 27, 145 « × » qui supprime au lieu de fermer · 68 réglages spécifiques · 89, 117, 119 engrenage « Personnaliser » · 94 dupliquer · 109, 110 ← → pour l'épaisseur · 136, 137 ajuster à la largeur ou à la hauteur · 149 poignée ⠿ · 151 bascule de la bulle sur téléphone |
| **Icône gardée** (convention) | 110 | toutes les autres entrées, et toutes les fermetures |

### Décisions de Grégoire sur les 26 « à discuter » (9 déc. 2026, fil du relevé)

| Entrées | Décision |
|---|---|
| 13, 14, 62, 91, 118, 120, 123 : « − » de repli | **Icône gardée.** 62 reçoit infobulle et `aria-label` « Replier la palette ». |
| 15–20 : barre d'alignement de la carte | **Glyphes gardés** (déjà nommés). |
| 27 (mémo), 145 (bilan réflexif) : « × » qui supprime | **Remplacé par la corbeille**, sans mot. Le « × » reste réservé à « fermer ». |
| 89, 117, 119 : engrenage « Personnaliser » | **Gardé**, avec un `aria-label` en plus. |
| 68 : réglages spécifiques (engrenage) | **Gardé**, comme les autres engrenages. |
| 109, 110 : ← → de l'épaisseur | **Remplacés par « − » et « + »**, sans mot. |
| 136, 137 : ajuster à la largeur / hauteur (Modélisation) | **Mots « Largeur » et « Hauteur ».** Les infobulles de cette barre, écrites sans accents, sont à corriger. |
| 94 Dupliquer, 149 poignée ⠿, 151 bascule de la bulle | **Icônes gardées** (conventions). |


### Mots retenus par Grégoire pour le groupe « Mot » (9 déc. 2026)

| Entrées | Décision |
|---|---|
| 3 : anonymisation (en-tête) | **Icône gardée** (choix de Grégoire), avec un `aria-label` en plus. |
| 12, 90 : version de palette (carte, annotation) | Le mot de la version visée : **« Compacte »** ou **« Étendue »**. |
| 43, 44 : réinitialiser (Calendrier › Trimestre) | **« Réinitialiser »** ; l'infobulle garde la phrase complète. |
| 46, 47 : 👤 (Suivi › Groupe) | **« Voir le profil »** |
| 49 : ✓ (Saisie des présences) | **« Tous présents »** |
| 50 : ↻ (Saisie des présences) | **« Tous absents »** |
| 63 : défaire le regroupement (Importer) | **« Séparer »** |
| 81 : profil près du nom (Annoter) | **« Voir le profil »** |
| 80 : profil sur la vignette (Annoter) | **Icône gardée** (place) |
| 84 : ↺ (Annoter) | **« Effacer la saisie »** |
| 114, 115, 116 : bande des palettes | **« Bibliothèque »**, **« Codes »**, **« Tampons »** |
| 131 : croix du bandeau codex data (Labo) | **« Décharger »** |

Décidé aussi (Grégoire, 9 déc., 18 h 05) : donner un nom (`title` et `aria-label`) aux 35 boutons qui n'en ont aucun, dans le même lot que les mots. Ajouter aussi l'`aria-label` à l'anonymisation (3), aux engrenages (89, 117, 119) et la fiche de la palette de préparation (62).

**#1044 est entièrement tranchée.** Le lot à venir : poser les mots, remplacer les × qui suppriment par la corbeille (27, 145), « − » et « + » pour l'épaisseur (109, 110), corriger les infobulles sans accents de Modélisation, et nommer les 35. Les mots ajoutés aux barres étroites (palettes de 188 px, Saisie des présences) sont à vérifier sur iPad.

**Indépendamment du tri, à faire partout : donner un nom aux boutons qui n'en ont aucun.** Il s'agit de 18 entrées (37, 38, 57, 58, 59–61, 62, 69, 70, 81, 129, 130, et 5 interrupteurs de 146) et de 17 fermetures (16 de la famille A, plus `planif-btn-fermer-panneau`). Leur ajouter `title` et `aria-label` ne coûte aucune place.

Limite : « bien compris » se juge ici du point de vue de qui connaît déjà l'app. Un nouveau testeur pourrait buter sur des icônes gardées. Seul un essai à l'écran le dirait.

---

## 1. En-tête (toutes les vues)

| # | Ce que montre le bouton | Titre / aria | Ce qu'il fait | Place | Mot proposé |
|---|---|---|---|---|---|
| 1 | icône thème (`ico-theme`) | titre « Mode clair / sombre » ; aria — | `basculerTheme` | barre d'en-tête, comptée sur téléphone | |
| 2 | icône menu (`ico-menu`) | aria « Menu » ; titre — | ouvre le menu (`chrome-unifie.js`) | idem | |
| 3 | icône anonymisation | titre « Mode normal / anonymisé » ; aria — | `basculerModeAnonymisation` | idem | |

## 2. Vue simple

| # | Écran | Ce que montre le bouton | Titre / aria | Ce qu'il fait | Place | Mot proposé |
|---|---|---|---|---|---|---|
| 4 | Pratique › niveaux | ↑ | aria « {niveauMonter} {nom du niveau} » | `VueSimple.niveauGeste` (monter) | bouton `vs-petit`, dans une rangée | |
| 5 | Pratique › niveaux | ↓ | aria « {niveauDescendre} {nom} » | `VueSimple.niveauGeste` (descendre) | idem | |

## 3. Conception

### Matériel (devis)

| # | Ce que montre le bouton | Titre / aria | Ce qu'il fait | Place | Mot proposé |
|---|---|---|---|---|---|
| 6 | ↑ | aria « Monter l'élément n » | `materielDevis.monter` | | |
| 7 | ↓ | aria « Descendre l'élément n » | `materielDevis.descendre` | | |

### Carte

| # | Ce que montre le bouton | Titre / aria | Ce qu'il fait | Place | Mot proposé |
|---|---|---|---|---|---|
| 8 | icône Annuler (img) | titre « Annuler (⌘Z) » ; aria « Annuler » | annule le dernier geste | barre de la carte (iPad) | |
| 9 | icône Rétablir (img) | titre « Rétablir (⇧⌘Z) » ; aria « Rétablir » | rétablit | idem | |
| 10 | loupe (svg) | titre et aria « Rechercher dans la carte » | ouvre la recherche | idem | |
| 11 | croix d'effacement (img) | titre « Effacer la recherche (Échap) » ; aria « Effacer la recherche » | vide le champ | dans le champ de recherche | |
| 12 | deux pictos de disposition (svg) | titre et aria « Passer à la version compacte » / étendue | `planificationCarte.basculerVersionPaletteNoeuds` | palette des nœuds | |
| 13 | − (panneau des raccourcis) | titre « Replier » ; aria — | replie le panneau | en-tête de panneau | |
| 14 | − (panneau du guide) | titre « Replier le guide » ; aria — | replie le guide | en-tête de panneau | |
| 15–20 | barre d'alignement : 6 glyphes dessinés en CSS | titre et aria « Aligner à gauche », « au centre », « à droite », « en haut », « au milieu », « en bas » | `alignerSelection(mode)` | barre flottante sur la sélection | |
| 21 | ▲ (objectif) | titre et aria « Déplacer cet objectif vers le haut » | monte l'objectif (`data-obj-rang`) | quatre commandes serrées par objectif | |
| 22 | ▼ | « Déplacer cet objectif vers le bas » | descend | idem | |
| 23 | + | « Ajouter un objectif après celui-ci » | ajoute | idem | |
| 24 | − | « Retirer cet objectif » | retire | idem | |
| 25 | ↑ (export personnalisé) | aria « Monter » ; titre — | réordonne un champ | liste de la fenêtre d'export | |
| 26 | ↓ | aria « Descendre » | idem | idem | |
| 27 | × (mémo) | titre et aria « Supprimer » (`TEXTES.supprimer`) | supprime le mémo | coin du mémo | |
| 28–31 | 100 %, 75 %, 50 %, 25 % | — (rubrique « Zoom » du menu « Vue ») | règle le zoom | menu | |

Note : 28 à 31 portent des chiffres, pas d'icône ; ils sont dans un menu titré « Zoom ». Gardés ici parce qu'ils n'ont pas de mot, à trancher.

### Productions, Grille de critères, Échelle (blocs réordonnables)

Gabarits partagés `boutonsReordonnerBloc` et `boutonRetirerBloc` (`js/ui-blocs.js`), appelés par `grilles.js` (8 fois), `echelles.js` (5), `productions.js` (4), `bibliotheque-ui.js` (1).

| # | Ce que montre le bouton | Titre / aria | Ce qu'il fait | Place | Mot proposé |
|---|---|---|---|---|---|
| 32 | flèche haut (img) | titre « Monter » ; aria « Monter {quoi} » | action passée par l'appelant | en marge du bloc | |
| 33 | flèche bas (img) | titre « Descendre » ; aria « Descendre {quoi} » | idem | idem | |
| 34 | corbeille (img), en coin | titre et aria passés par l'appelant | retire le bloc | coin du bloc | |

### Grille › atelier de l'algorithme (critère algorithmique ; écran à confirmer)

| # | Ce que montre le bouton | Titre / aria | Ce qu'il fait | Place | Mot proposé |
|---|---|---|---|---|---|
| 35 | − | aria `A.moins` | recule l'aperçu d'un pas | | |
| 36 | + | aria `A.plus` | avance d'un pas | | |

### Pratiques de notation

| # | Ce que montre le bouton | Titre / aria | Ce qu'il fait | Place | Mot proposé |
|---|---|---|---|---|---|
| 37 | corbeille (img), type de travail | **—** | `supprimerTypeTravailMat` | `btn-tres-compact` | |
| 38 | corbeille (img), forfait | **—** | `supprimerForfaitMat` | idem | |
| 39 | flèche haut (img), éditeur de cibles | titre « Monter » ; aria « Monter » / « Monter la cible » | `EditeurCibles.monter` | | |
| 40 | flèche bas (img) | « Descendre » / « Descendre la cible » | `EditeurCibles.descendre` | | |
| 41 | retirer (img) | « Retirer » / « Retirer la cible » | `EditeurCibles.retirer` | | |
| 42 | retirer (img), critère | « Retirer ce critère » | `EditeurCibles.retirerCritere` | | |

## 4. Calendrier › Trimestre

| # | Ce que montre le bouton | Titre / aria | Ce qu'il fait | Place | Mot proposé |
|---|---|---|---|---|---|
| 43 | icône réinitialiser (img) | titre « Réinitialiser les bornes » ; aria — | `reinitialiserBornesTrimestreV2` | en-tête de bloc | |
| 44 | icône réinitialiser (img) | titre « Réinitialiser les semaines spéciales » | `reinitialiserSemainesSpecialesV2` | idem | |
| 45 | croix (img) dans le formulaire d'événement | titre « Annuler » | `annulerFormEvenementV2` | | |

## 5. Suivi

| # | Écran | Ce que montre le bouton | Titre / aria | Ce qu'il fait | Place | Mot proposé |
|---|---|---|---|---|---|---|
| 46 | Groupe (ACP) | 👤 | titre et aria « Voir le profil de l'étudiant·e sélectionné·e » | `ouvrirProfilEleveACP` | | |
| 47 | Groupe (trajectoires) | 👤 | idem | `ouvrirProfilEleveTrajectoires` | | |
| 48 | Liste | en-tête de colonne « # ↕ » | titre « Cliquer pour trier » | `trierTableauPar('num')` | colonne de 50 px | |
| 49 | Saisie des présences | ✓ | titre et aria « Mettre tout le monde présent » | `tousPresents` | `btn-tres-compact` | |
| 50 | Saisie des présences | ↻ | « Réinitialiser (tout le monde absent) » | `reinitialiserSaisie` | idem | |
| 51 | Profil › rangée de sélection | ‹ | titre et aria « Étudiant·e précédent·e » | `afficherProfilComplet` | | |
| 52 | Profil › rangée de sélection | › | « Étudiant·e suivant·e » | idem | | |
| 53 | Animation › questions | engrenage (svg) | titre « Gérer les questions » ; aria — | `ouvrirModalParamsQuestions` | coin de la carte d'outil | |
| 54 | Animation › tirage | engrenage (svg) | titre « Paramètres du tirage » | `ouvrirModalParamsTirage` | idem | |
| 55 | Animation › fenêtre des questions | corbeille (img), catégorie | titre « Supprimer » | `supprimerCategorie` (2 gabarits) | | |
| 56 | Animation › fenêtre des questions | 🗑️ | titre « Supprimer » | `supprimerQuestion` | | |

## 6. Évaluations

### Importer (préparation et chaîne des fichiers)

| # | Ce que montre le bouton | Titre / aria | Ce qu'il fait | Place | Mot proposé |
|---|---|---|---|---|---|
| 57 | ← | **—** | `travauxPreparation.fichierPrecedent` | barre de préparation | |
| 58 | → | **—** | `travauxPreparation.fichierSuivant` | idem | |
| 59–61 | 50 %, 100 %, 150 % | **—** | zoom de l'aperçu | idem | |
| 62 | − | **—** | `travauxPreparation.togglePalette` | palette de préparation | |
| 63 | défaire (img) | titre « Défaire le regroupement » | `travauxUI.defaireGroupePipeline` | ligne de la chaîne | |
| 64 | case vide | aria « Cocher pour réunir en une production » | `travauxUI.cocherPourReunir` | idem | |
| 65 | flèche haut (img) | titre « Monter » | `monterFichierPipeline` | idem | |
| 66 | flèche bas (img) | titre « Descendre » | `descendreFichierPipeline` | idem | |
| 67 | retirer (img) | titre « Retirer ce fichier » | `retirerFichierPipeline` | idem | |
| 68 | réglages (img) | titre et aria « Réglages spécifiques » | `ouvrirPreparationFichier` | idem | |
| 69 | ◀ aperçu rapide | **—** | `travauxUI.previewPagePrec` | sur l'aperçu | |
| 70 | ▶ aperçu rapide | **—** | `travauxUI.previewPageSuiv` | idem | |
| 71 | flèche haut (img), éditeur de pages | titre « Monter » | `monterPageEditeur` | vignette de page | |
| 72 | flèche bas (img) | titre « Descendre » | `descendrePageEditeur` | idem | |
| 73 | pivoter (img) | titre « Pivoter 90° » | `pivoterPageEditeur` | idem | |

### Annoter (visionneuse, copies, évaluation)

| # | Ce que montre le bouton | Titre / aria | Ce qu'il fait | Place | Mot proposé |
|---|---|---|---|---|---|
| 74 | page précédente (img) | titre et aria « Page précédente » | `travauxVisionneuse.pagePrecedente` | barre de la visionneuse | |
| 75 | page suivante (img) | « Page suivante » | `pageSuivante` | idem | |
| 76 | 100 % | titre « Remettre à 100 % » | `travauxVisionneuse.zoom100` | idem | |
| 77 | plein écran (img) | titre « Plein écran » | `travauxUI.togglePleinEcran` | idem | |
| 78 | 12 pastilles de fond (couleurs) | titre = nom (« Océan », « Nuit »…) | change le fond de la visionneuse (deux gabarits : `index.html` et `travaux-ui.js`) | rangée de pastilles | |
| 79 | corbeille (img) sur la vignette | titre « Déplacer ce fichier à la corbeille » | `supprimerFichierBadge` | coin de vignette | |
| 80 | profil (img) sur la vignette | titre et aria « Voir le profil de l'étudiant·e » | `ouvrirProfilDepuisAnnotation` | idem | |
| 81 | profil (img) près du nom | **—** | `ouvrirProfilDepuisAnnotation` (`travaux-eval-btn-profil`) | barre d'évaluation | |
| 82 | ← | titre et aria « Étudiant·e précédent·e » | `naviguerEtudiantPrecedent` | idem | |
| 83 | → | « Étudiant·e suivant·e » | `naviguerEtudiantSuivant` | idem | |
| 84 | ↺ | titre « Réinitialiser le formulaire en conservant les sélections » | `reinitialiserFormulaire` | `btn-icon-compact` | |
| 85 | retirer (img), jeton de reprise | titre « Retirer le jeton de reprise » | `retirerJetonDepuisSidebar` | barre latérale | |
| 86 | retirer (img), jeton de délai | titre « Retirer le jeton de délai » | idem | idem | |
| 87 | page préc. (img), côte à côte | titre et aria « Page précédente » | `pagePrecedente` | | |
| 88 | page suiv. (img), côte à côte | « Page suivante » | `pageSuivante` | | |

### Annoter › palette d'annotation (version compacte) — place comptée, 188 px

La version étendue pose des tuiles nommées (`_tuileAnnot`) : à vérifier à l'écran qu'elles portent toutes leur nom.

| # | Ce que montre le bouton | Titre / aria | Ce qu'il fait | Place | Mot proposé |
|---|---|---|---|---|---|
| 89 | engrenage (img) | titre « Personnaliser » ; aria — | ouvre les réglages de la palette | barre de titre de la palette | |
| 90 | pictos de version (svg) | titre et aria « version compacte / étendue » | `travauxOutils.basculerVersionPalette` | idem | |
| 91 | − | titre « Réduire la palette » | `togglePaletteReplie` | idem | |
| 92 | Déplacer la page (img) | titre « Déplacer la page [raccourci] » | `setOutilActif('position')` | bande d'outils | |
| 93 | Sélection (img) | titre « Sélection [raccourci] » | `setOutilActif('selection')` | idem | |
| 94 | Dupliquer (img) | titre « Dupliquer la sélection » | `travauxAnnotation.dupliquerSelection` | idem | |
| 95–103 | 9 outils (img) : stylo, surligneur, texte, cercle, rectangle, polygone, flèche, pointillé, ondulé | titre = nom de l'outil [+ raccourci] ; les groupes ont un intertitre (« Outils », « Formes », « Lignes ») | `setOutilActif` | grille de 3 × 3 | |
| 104–107 | extrémités : ←, ↔, →, — | titre « Pointe au début (←) », « Double pointe », « Pointe à la fin », « Aucune pointe » ; intertitre « Extrémités » | `setFlechePointes` | idem | |
| 108 | 12 pastilles de couleur | titre = nom de la couleur | `setCouleurActive` | deux rangées | |
| 109 | ← (épaisseur) | titre « Moins fin » | `decrementerEpaisseur` | | |
| 110 | → (épaisseur) | titre « Plus épais » | `incrementerEpaisseur` | | |
| 111 | Annuler (img) | titre « Annuler (Ctrl+Z) » | `travauxAnnotation.annuler` | bas de la palette | |
| 112 | Supprimer (img) | titre « Supprimer la sélection (Delete) » | `supprimerSelection` | idem | |
| 113 | Rétablir (img) | titre « Rétablir (Ctrl+Y) » | `retablir` | idem | |

### Annoter › autres palettes et bande des palettes

| # | Ce que montre le bouton | Titre / aria | Ce qu'il fait | Place | Mot proposé |
|---|---|---|---|---|---|
| 114 | bibliothèque (img) | titre et aria « Bibliothèque de tampons » | `afficherBibliothequeTampons` | bande soudée de la barre d'outils | |
| 115 | Codes (img) | « Afficher ou masquer la palette Codes » | `togglePaletteErreursFrancais` | idem | |
| 116 | Tampons (img) | « Afficher ou masquer la palette Tampons » | `togglePaletteAutocollants` | idem | |
| 117 | engrenage (img), palette Codes | titre variable (`titreEngrenage`) | `ouvrirEditionRetroErreursFr` | barre de palette | |
| 118 | −, palette Codes | titre « Replier/Déplier » | `togglePaletteErrFrReplie` | idem | |
| 119 | engrenage (img), palette Tampons | titre « Personnaliser » | `ouvrirEditionRetroObservations` | idem | |
| 120 | −, palette Tampons | titre « Replier/Déplier » | `togglePaletteTamponsReplie` | idem | |
| 121 | ?, catégorie SOLO | titre « Guide SOLO » ; aria « Ouvrir le guide SOLO » | `ouvrirGuidePedagogique` | en-tête de catégorie | |
| 122 | pastilles de couleur (palette des tampons ou des codes, à confirmer) | titre = nom de la couleur | `choisirCouleurPalette` | | |
| 123 | −, palette d'évaluation | titre « Replier/Déplier » | `togglePaletteEvalReplie` | barre de palette | |

### Annoter › document de référence

| # | Ce que montre le bouton | Titre / aria | Ce qu'il fait | Place | Mot proposé |
|---|---|---|---|---|---|
| 124 | page précédente (img) | titre et aria « Page précédente » | `travauxReference.pagePrecedente` | barre du panneau | |
| 125 | page suivante (img) | « Page suivante » | `pageSuivante` | idem | |
| 126 | − | « Zoom arrière » | `zoomArriere` | idem | |
| 127 | 100 % | titre « Pleine largeur » | `zoomLargeur` | idem | |
| 128 | + | « Zoom avant » | `zoomAvant` | idem | |

### Exporter

| # | Ce que montre le bouton | Titre / aria | Ce qu'il fait | Place | Mot proposé |
|---|---|---|---|---|---|
| 129 | ◀ aperçu PDF | **—** | `travauxExportPDF.previewPDFPagePrec` | sur l'aperçu | |
| 130 | ▶ aperçu PDF | **—** | `previewPDFPageSuiv` | idem | |

## 7. Labo

| # | Écran | Ce que montre le bouton | Titre / aria | Ce qu'il fait | Place | Mot proposé |
|---|---|---|---|---|---|---|
| 131 | bandeau Codex data | croix (img) | titre « Décharger le codex data » | `LaboCodexData.actionDecharger` | bandeau | |
| 132–135 | Modélisation | page préc./suiv., fichier préc./suiv. (img) | titres « Page precedente », « Page suivante », « Fichier precedent », « Fichier suivant » (sans accents) | visionneuse | barre de visionneuse | |
| 136–137 | Modélisation | ajuster à la largeur / hauteur (img) | titres « Ajuster a la largeur / hauteur » | `zoomPleineLargeur` / `zoomPleineHauteur` | idem | |
| 138 | Modélisation | 100 % | titre « Zoom 100 % » | `zoom100` | idem | |
| 139 | Modélisation | supprimer (img) sur la vignette | titre « Supprimer » | `modelisation.supprimerFichier` | coin de vignette | |
| 140 | Bilan réflexif | ✓ | titre « Confirmer » | `confirmerEdition` (et variantes) | `bilan-btn-mini`, en ligne | |
| 141 | Bilan réflexif | croix (img) | titre « Annuler » | `annulerEdition` (et variantes) | idem | |
| 142 | Bilan réflexif | ✎ | titre « Modifier » | `editerQuestion`, `modifierActivite`… | idem | |
| 143 | Bilan réflexif | corbeille (img) | titre « Supprimer » / « Retirer » | `supprimerQuestion`, `supprimerActivite`, `supprimerEmotion`… | idem | |
| 144 | Bilan réflexif | ↑ / ↓ | titres « Monter », « Descendre » | `deplacerOption`, `deplacerEnonce`, `deplacerQuestion`, `deplacerActivite` | idem | |
| 145 | Bilan réflexif | × | titre « Supprimer » | `supprimerOption`, `supprimerEnonce` | idem | |
| 146 | Bilan réflexif | interrupteur (`bilan-toggle`), 7 gabarits | titre « Activer / Désactiver » pour 2 ; **—** pour 5 | `toggleBloc`, `toggleQuestionReflexion`… | en tête de bloc | |

Note : les × des lignes 145 suppriment ; ils ne ferment rien.

## 8. Réglages et fenêtres du menu

| # | Écran | Ce que montre le bouton | Titre / aria | Ce qu'il fait | Mot proposé |
|---|---|---|---|---|---|
| 147 | Rapports de bug archivés | corbeille (img) | titre « Supprimer » | `supprimerEtRafraichirArchive` | |

## 9. Aide

| # | Ce que montre le bouton | Titre / aria | Ce qu'il fait | Mot proposé |
|---|---|---|---|---|
| 148 | croix d'effacement (img) | titre « Effacer la recherche » | `effacerRechercheAide` | |

## 10. Éléments transversaux (bulles, guides, panneau d'aide)

| # | Ce que montre le bouton | Titre / aria | Ce qu'il fait | Place | Mot proposé |
|---|---|---|---|---|---|
| 149 | ⠿ poignée de la bulle de parcours | aria « Déplacer la bulle » | glisser (souris, doigt, flèches) | tête de bulle | |
| 150 | ← / → pages de la bulle | aria « Page précédente / suivante » | `changerPage` | sous le texte | |
| 151 | bascule de la bulle (téléphone) | `aria-labelledby` = titre de la bulle ; contenu par CSS | `basculerRepli` | tête de bulle, 360 px | |
| 152 | interrupteur « Aide dans les pages » | `role="switch"`, nommé par le texte voisin | `basculerAssistance` | panneau d'aide | |
| 153 | points de page des guides (guide pédagogique et guide de la carte) | titre « Page n » ; aria « Page n : {titre} » (guide pédagogique) | va à la page | pied du guide | |

Note : 152 et l'interrupteur du bilan (146) sont des interrupteurs à côté d'un libellé. Ils ont un mot voisin, pas un mot dedans.

---

## Fermetures de fenêtres (à part)

| Famille | Ce que montre le bouton | Combien | Titre / aria | Où | Mot proposé |
|---|---|---|---|---|---|
| A. `modal-fermer`, croix dessinée (`icon-close-window.svg`) | croix (img) | 36 (12 dans `index.html`, 24 dans `js/`) | variable : « Fermer » en titre ou en aria pour 20 ; **rien pour 16** (6 dans `liste-evaluations.js`, 2 dans `rapport-bug.js`, 2 dans `trimestres.js`, `modal-backup-reminder.js`, `modal-doublon.js`, et dans `index.html` : nouveautés, suppression de ressource, assistant de pratique, aperçu PDF) | fenêtres modales de toute l'application | |
| B. Autres croix dessinées (même image, autre classe) | croix (img) | ≈ 11 | « Fermer » ou plus précis (« Fermer la bibliothèque », « Fermer sans fusionner », « Fermer le guide ») ; panneau de la carte (`planif-btn-fermer-panneau`) **sans rien** | bibliothèques, guides, journal, panneaux de la carte, panneau d'aide, document de référence, côte à côte, bulle de découverte | |
| C. Caractère « × » ou « ✕ » | × | 6 | aria « Fermer » partout | bandeau de mise à jour, flèche didactique, deux bulles d'aide, témoin d'enregistrement, glossaire (✕) | |

---

## Ce que je n'ai pas pu voir

- **Les boutons créés seulement à l'exécution par des écouteurs**, sans `data-action` ni `onclick` dans le gabarit : le balayage cherche `<button`, `role="button"`, `data-action`, `onclick` et `createElement('button')`. Un `div` rendu cliquable par `addEventListener` seul lui échappe.
- **Les contenus posés après coup** : un bouton vide dans le gabarit puis rempli par `textContent` (ex. « Corbeille (n) », l'axe du document de référence, les vues de l'orthopédagogie dans le menu) a été vérifié au cas par cas et écarté ; d'autres ont pu m'échapper.
- **Le résumé des options de rétroaction** (`eval-options-pli`, ▶ suivi d'un résumé rempli à l'exécution) : écarté, à voir à l'écran.
- **Les écrans de démo** et les modèles de démonstration : pas ouverts.
- **La version étendue de la palette d'annotation** : lue dans le code (tuiles nommées), pas vue.
- **Le dossier `js/orthopedagogie/`** : confidentiel, hors sujet, non lu. Seuls les boutons de l'hôte dans `index.html` ont été balayés.
- **Exclus volontairement** : les cases de données (tableau de notation, tableau des cibles, pastilles d'observation, badges du profil, valeurs de barème), qui montrent une donnée (points, date, niveau) et non une icône ; les poignées « ⠿ » non cliquables.
- Les numéros de ligne cités dans les commits ne sont pas repris ici ; chaque ligne nomme sa fonction, plus stable qu'un numéro.
