# Essais automatiques instables : rapport du 29 décembre 2026

Plan : `PLAN-2026-12-28-essais-instables.md` (Bibliothèque du projet). Tout est mesuré dans le nuage, sous le WebKit de Linux, sans reprise. Rien n'a été vu dans Safari ni sur l'iPad.

## État des quatre PR (en brouillon, à partir de la 1.310.0)

| PR | Contenu | État |
|---|---|---|
| 356 | #1364 (clic perdu dans le devis), #1356 (bulle d'aide orpheline) | Codée ; essais neufs rouges sans, 40 verts sur 40 avec |
| 357 | `bulle-fixe`, #1275 (place des bulles de parcours) | Codée ; 30 verts sur 30, 42 fichiers de parcours rejoués |
| 358 | #1351, #1361, #1386, journal pour #1344, #1296, #1357 | Codée ; #1361 non prouvé |
| 359 | #1354, #1284 (pied de page) | Codée selon le choix de Grégoire (« Ce qu'il montre aujourd'hui », 29 déc.) ; cinq essais verts, rouges quand le pied est cassé exprès ; le pied affiché ne change pas |

Les quatre s'assemblent sans conflit. Les trois premières assemblées : 49 essais verts, dont celui des notes de la démo (aucune note ne change). Les PR du tableau blanc n'ont pas d'autre conflit que ceux qu'elles ont déjà avec la 1.310.0.

## Causes établies

- **#1364** : le devis se redessinait entre l'appui et le relâchement, même à contenu identique.
- **#1356** : un défilement survenu avant l'affichage laissait une bulle sans cible.
- **`bulle-fixe`** : sous WebKit, une animation réglée sur un instant avançait avant d'être lue ; le trajet mesuré variait et départageait autrement deux places équivalentes.
- **#1275** : le grand aperçu pesait autant que le champ à remplir ; la bulle couvrait le champ.
- **#1351** : deux courses. La base était lue trop tôt, et la frappe tombait dans un élément sur le point d'être remplacé.
- **#1386** : le relevé jugeait la bulle sous le zoom, où elle reste en place à dessein.

## Pas établi

- **#1361** : l'essai n'a pas rougi ici, et aucune animation ne tournait au moment de la mesure. L'attente ajoutée est sans risque ; l'explication par l'animation reste une hypothèse.
- **#1386, seconde erreur** (1 fois sur 18 le 28 décembre) : pas revue en 12 passages.
- **#1344, #1296, #1357, #1349** : sans cause. Les trois premières donneront un journal au prochain échec.

## À rejouer sur le Mac libre, une fois les PR assemblées

Dix passages sans reprise pour chacun, puis un verdict vert du premier coup avant de fermer une fiche ou de la sortir de la base.

- Corrigées : #1364, #1356, `bulle-fixe`, #1275, #1351, #1361, #1386, #1354, #1284.
- Semblent réglées : #1345, #1352, #1355, #1360.
- Sans cause : #1344, #1296, #1357, #1349.

Sur l'iPad, après l'assemblage : « Découvrir » couché, « Des commentaires » debout, le lien du devis après une modification.

## Vu en chemin, hors lot (à inscrire à l'assemblage)

- `bulle-et-bandeau`, « Ton trimestre » à 820 × 1180 : instable aussi sur `main` (2 rouges sur 8). La page s'arrête à 253 ou à 335 px de défilement ; à 253, la bulle est coupée et son texte défile.
- `je-regarde-cours` (deux tailles) et `nous-faisons-donnees` (quatre essais) : rouges dans le nuage, sur `main` aussi, et absents de la base de Linux.

Le BACKLOG et la base des échecs connus ne sont pas touchés : à cocher après le verdict du Mac. L'essai du pied d'`accueil-epure` a changé de titre : son ancienne entrée de `playwright-baseline.json` est à retirer.

Dans le nuage, si WebKit plante au chargement (« Page crashed », instruction illégale de llvmpipe) : lancer les essais avec `GALLIUM_OVERRIDE_CPU_CAPS=avx`.
