# Rapport : importer une échelle d'un autre trimestre (1.296, lot B, #479)

23 décembre 2026 (Fable), dans le nuage, données fictives seulement. Consigne : `CONSIGNE-2026-12-23-reunir-et-partager.md` (copie du projet, dossier plan-1.296), lot B.
Branche `lot/1.296-b-echelle-autre-trimestre-479`, partie de `essai/reunion-provisoire-1.288-1.290-parcours` (1101839d). PR en brouillon ; ni fusion, ni release, ni ligne aux Nouvelles.

## Le défaut, reproduit avant de coder

Décor fictif joué sous Chromium sur le code d'avant : un trimestre actif, un autre trimestre avec une échelle sous `<trimestre>_echellesTemplates`, une échelle reçue dans `partage_echelles`.

- `listerTrimestresAvecEchelles()` ne rendait PAS l'autre trimestre : elle cherchait les clés finissant par `_echelles`, que rien n'écrit.
- Elle rendait `partage_echelles` : le menu offrait « P artage (1 échelle) », un faux trimestre.

Le geste ne servait donc plus à rien, et il proposait de verser les échelles reçues dans la bibliothèque sous un nom de trimestre.

## Ce qui est fait

- `js/echelles.js` : le patron des grilles et des pratiques.
  - `listerTrimestresAvecEchelles` lit la liste des trimestres et `cleSource('echellesTemplates', …)` ; rien quand le trimestre actif est clos.
  - `copierEchelleDepuisTrimestre` : copie en profondeur (#1298), identifiant neuf, `inspireDe` (avec l'identifiant de la source), `inspireDeTrimestre` ; sans `idOriginal` ni `metadata_cc` (#586). Niveaux, valeurs, configuration et repères de maîtrise suivent tels quels.
  - Écriture dans le trimestre actif, par la file et par le témoin (`modifierEtAnnoncer`), avec la garde d'identité (`ajouterAvecGardeIdentite`) : un second import ne crée pas de jumelle.
  - Le repli « Importer depuis un autre trimestre » passe du pied de « Dans ta bibliothèque » au pied de « Dans ce trimestre ».
- `js/echelles-bibliotheque.js` : l'ancien chemin est retiré (`listerTrimestresAvecEchelles`, `obtenirEchellesTrimestre`, `formaterNomTrimestreEchelles`, et `migrerEchellesVersBibliotheque(cleSource)`, que rien n'appelait). Aucune donnée n'est effacée.
- `js/accompagnement-contenu-hover.js`, `index.html` : la bulle de « Tout importer » et la phrase d'aide qui situe le repli.

## Source ou stock

Source seulement. L'ancien geste ne trouvait rien : il n'a donc rien écrit qu'il faudrait reprendre. Une clé `<trimestre>_echelles` qui existerait encore chez quelqu'un (aucun code ne l'écrit, aucune n'a été vue) reste où elle est et n'est plus offerte.

## Mesuré

- Vitest, depuis `tests/` : 15 614 verts sur 15 614.
- Chromium : banc neuf `tests/integration/import-echelles-inter-trimestre-479.spec.js`, 6 essais verts ; les 6 rouges sur le code d'avant. Quatre altérations jouées une à une, chacune rougit son essai (`idOriginal` gardé, copie de surface, garde d'identité retirée, garde du trimestre clos retirée).
- Chromium, bancs voisins (deux colonnes #1155 et #1156, doublons #291, duplications #476, partage, dossiers, repères #583) : 91 verts, 1 rouge une fois sur trois dans `bibliotheque-deux-colonnes-1155` (« Tout garder dans ma bibliothèque »), vert seul et vert sans le lot. Tenu pour intermittent, cause non cherchée.
- NON joué : WebKit, Safari, l'iPad. Le geste à la main sur le Mac et l'iPad reste à faire (consigne, § Vérification).

## Sentinelles accordées, à garder à l'assemblage

`sentinelle-522-lot2b` (17 → 18 écritures par la file), `sentinelle-586` (un neuvième site), `sentinelle-enumerations-keysync` (`echelles-bibliotheque.js` n'énumère plus), `sentinelle-textes-relus-15-oct` (les échelles quittent « dans ta bibliothèque »), cliquet `masquages-cle-642.json` (2 → 0), liste blanche de « copie » (`index.html`), `bibliotheque-deux-colonnes-1156.spec.js` (la bulle), `import-preview-inter-trimestre-prod-echelles.spec.js` (décor sous la vraie clé).

## À valider par Grégoire, en un seul lot

### Textes d'écran

| | Où | Texte proposé | Avant |
|---|---|---|---|
| 1 | bulle de « Tout importer » | « Copie toutes les échelles de ce trimestre dans ton trimestre actif. Les originales restent intactes. » | « … dans ta bibliothèque. … » (texte de Grégoire, 25 oct.) |
| 2 | question de « Tout importer » | « Veux-tu importer les 2 échelle(s) de Automne 2026 dans ce trimestre ? Chaque échelle est COPIÉE (l'original du trimestre source reste intact). » | « … dans la Bibliothèque ? » |
| 3 | une échelle importée | « « IDME » importée dans ce trimestre. » | « "IDME" ajoutée à la bibliothèque. » |
| 4 | tout importé | « Import terminé » puis « 1 échelle(s) copiée(s) • 1 déjà dans ce trimestre. » | « … ajoutée(s) • … déjà présente(s). » |
| 5 | échelle déjà là | « « IDME » est déjà dans ce trimestre. » puis « Pour en avoir un second exemplaire, utilise « Dupliquer ». » | « Cette échelle est déjà dans la bibliothèque. » |
| 6 | trimestre actif clos | « Import impossible : le trimestre actif est clos (consultation). Active un trimestre courant pour importer des échelles. » | (aucun) |
| 7 | aide, « Partager tes ressources » | « … au pied de « Dans ce trimestre » pour les grilles, les échelles, les cartouches et les pratiques ; au pied de « Dans ta bibliothèque » pour les productions, où la copie arrive. » | les échelles étaient nommées avec les productions |

Les textes 2 à 6 reprennent mot pour mot ceux des grilles ou de « Utiliser dans ce trimestre », déjà à l'écran. Inchangés : « Importer depuis un autre trimestre », « Voir les échelles », « Tout importer », « Importer », « Aucune échelle trouvée. ».

### Suppositions

- **8.** L'échelle importée arrive dans le TRIMESTRE ACTIF, plus dans la bibliothèque, et le repli passe au pied de « Dans ce trimestre ». La consigne demande le patron des grilles et sa garde du trimestre clos, ce qui suppose cette destination ; elle renverse le texte du 25 oct. (n° 1).
- **9.** La copie garde le nom de l'échelle, sans « (importée) » : comme les grilles. Les pratiques, elles, ajoutent « (importée) ».
- **10.** Un second import est refusé même si la première copie a été retouchée depuis ; l'avis nomme l'exemplaire en place. Le refus porte sur la lignée, jamais sur le nom : une échelle du même nom venue d'ailleurs n'empêche rien.
- **11.** Tout trimestre autre que l'actif qui a des échelles est offert, clos ou non, et toutes ses échelles le sont, y compris celles qu'on avait « retirées de ce trimestre » là-bas.
- **12.** La copie ne répond pas à l'identifiant de sa source (#586). Une grille ou une pratique importée du même trimestre continue donc de désigner l'échelle d'origine, qui se résout encore ; ce geste ne les rebranche pas sur la copie.
- **13.** Les anciennes clés `<trimestre>_echelles`, s'il en reste chez quelqu'un, sont laissées telles quelles et ne sont plus offertes.

## Hors lot, vu en chemin

- Inscrire et continuer : les questions posées par la fenêtre du navigateur (`confirm`) dans « Tout importer » des cinq bibliothèques ; celle des échelles est gardée telle quelle, comme celle des grilles.
- Commenter et oublier : `listerTrimestresAvecGrilles` garde un test « clé globale » qui ne joue plus depuis que les grilles sont rangées par trimestre (#358).
