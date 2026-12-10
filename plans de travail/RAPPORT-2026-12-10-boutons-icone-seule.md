# Rapport du 10 déc. 2026 : les boutons à icône seule (#1044)

> Branche `lot/boutons-icone-seule-2026-12-10`, partie de `main` à `21369a0` (1.271.0). Codée dans la nuit du 9 au 10 sur la 1.270, mise en pause à la demande de Grégoire, reportée sur la 1.271.0 le 10 à 9 h (Toronto). Aucune fusion, rien au changelog, demande de fusion en brouillon.
> Décisions appliquées : celles du relevé `RELEVE-2026-12-08-boutons-icone-seule.md` (branche `mesure/boutons-icone-seule-2026-12-08`), tranchées par Grégoire le 9 déc.

## Ce qui est fait

| Entrées du relevé | Avant | Après | Fichier |
|---|---|---|---|
| 12 (carte), 90 (palettes d'annotation) | deux pictos de disposition | **« Compacte »** ou **« Étendue »**, le mot de la version où l'on va ; l'infobulle garde la phrase | `index.html`, `js/travaux-outils.js` |
| 43, 44 (Calendrier › Trimestre) | croix | **« Réinitialiser »** ; infobulle inchangée | `index.html` |
| 46, 47 (Suivi › Groupe) | 👤 | **« Voir le profil »** | `index.html` |
| 49, 50 (Saisie des présences) | ✓ et ↻ | **« Tous présents »**, **« Tous absents »** | `index.html`, `js/saisie-presences.js` |
| 63 (Importer) | corbeille | **« Séparer »** | `js/travaux-ui.js` |
| 81 (Annoter, près du nom) | profil | **« Voir le profil »** | `index.html` |
| 84 (Annoter) | ↺ | **« Effacer la saisie »**, sur sa propre ligne sous « Verrouiller » (voir plus bas) | `index.html` |
| 114–116 (bande des palettes, Annoter et Modélisation) | trois icônes | **« Bibliothèque »**, **« Codes »**, **« Tampons »** | `js/travaux-outils.js` |
| 131 (Labo, bandeau du codex data) | croix | **« Décharger »** | `index.html` |
| 136, 137 (Modélisation) | deux icônes | **« Largeur »**, **« Hauteur »** ; les infobulles de la barre prennent leurs accents (132–137) | `js/modelisation.js` |
| 27 (mémo), 145 (bilan réflexif) | × qui supprime | **corbeille**, sans mot | `js/planification-memos.js`, `js/bilan-reflexif-editeur.js` |
| 109, 110 (épaisseur du trait) | ← → | **− et +** | `js/travaux-outils.js` |
| 3, 62, 89, 117, 119 | sans `aria-label` | `aria-label` ajouté ; 62 reçoit « Replier la palette » | `index.html`, `js/travaux-outils.js`, `js/travaux-preparation.js` |
| Les 35 sans nom | rien | `title` et `aria-label` (liste ci-dessous) | 13 fichiers |

Les 35 noms posés : « Fermer » (17 fermetures, dont le panneau de la carte) ; « Supprimer ce type de travail », « Supprimer cet ensemble » (Pratiques ; « ensemble » et non « forfait », règle du 3 déc.) ; « Fichier précédent » et « Fichier suivant » (préparation) ; « Zoom 50 % », « Zoom 100 % », « Zoom 150 % » ; « Page précédente » et « Page suivante » (aperçu rapide de l'import, aperçu du PDF) ; « Activer » ou « Désactiver » (les interrupteurs du bilan réflexif : il y en avait 6 sans nom, pas 5).

## Ce que j'ai décidé seul (à corriger en dix secondes si besoin)

- **« Effacer la saisie » passe sur sa propre ligne.** À côté de « Déverrouiller », dans une palette de 200 px, les deux mots ne tenaient pas : « Déverrouiller » passait sur deux lignes.
- **L'en-tête de la palette Codes resserre ses écarts** (poignée, engrenage, bouton de version) pour que « Compacte » ne touche pas l'engrenage. Il manquait 8 px en étendue et 3 en compacte. La palette garde sa largeur : l'élargir de 12 px cassait d'autres bancs (Tampons, géométrie enregistrée).
- **« 3 pér. » quitte le bouton « Tous présents »** : le nombre de périodes reste dans l'infobulle.
- **La corbeille du mémo est dessinée en CSS** (masque), pas en `<img>`, pour que le mémo ne porte aucune balise que son texte pourrait imiter (banc des mémos).
- **Le « − » de la palette de préparation** dit « Replier la palette », puis « Déplier la palette » une fois repliée.

## Bancs

- Vitest : 1045 fichiers, 14 051 tests verts. Trois sentinelles suivent le lot : #467 (73 interpolations nues dans `travaux-outils.js` au lieu de 76), #783 (le gabarit des présences porte les mots), contenir-complexité (`nomBascule` extraite dans `bilan-reflexif-reflexion.js`).
- Chromium : les 14 fichiers de bancs qui touchent ces boutons. Les bancs de la bande des palettes (largeur 32 px par bouton, bande sous 105 px) attendent maintenant les mots, et une bande sous 230 px (216 mesurés). Le banc #868 attend « Effacer la saisie » sous le verrou.
- Rouges aussi sur `main` sous Chromium, hors du lot : `barre-outils-compacte` « à 1180 pt, chronomètre affiché » (barre de 1170), `palette-evaluation-compacte` lignes 288 et 308. Un vert Chromium n'est pas un verdict Safari : le verdict WebKit reste à jouer sur le Mac.

## Trouvailles en chemin

- Le bouton « − » de l'épaisseur s'appelait « Moins fin » alors qu'il amincit le trait. **Corrigé maintenant** en « Plus fin » (même geste, nom juste) : à confirmer par Grégoire.
- La barre de zoom de la préparation porte un bouton « Fit » (anglais), `js/travaux-preparation.js`. **Inscrire et continuer** : hors du lot, son mot revient à Grégoire.

## Ce qui attend Grégoire

- « Plus fin » au lieu de « Moins fin » : d'accord ?
- Les mots ajoutés aux palettes de 188-200 px, à la bande des palettes et à la Saisie des présences : à regarder sur l'iPad.
- « Fit » dans la préparation : quel mot ?
