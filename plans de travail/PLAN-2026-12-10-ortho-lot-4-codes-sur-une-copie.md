# Orthopédagogie, lot 4 : les codes d'une copie et le diagnostic erreurs-mots, sans note (plan, 10 déc. 2026)

Session 7 de la nuit du 9 au 10 déc. 2026 (plan accepté par Grégoire à 19 h 06). Fiche : BACKLOG #1342, point 4.
Décision de Grégoire (9 déc., 18 h 17) : « la suite à commencer est le point 4 : les codes posés sur une copie et le
diagnostic erreurs sur mots, sans note ». Branche `lot/ortho-4-codes-sur-copie-2026-12-10`, partie de `3e79f2d5` (sommet
de la 1.270 ; les lots 1, 2, 3 et le parcours de l'orthopédagogie y sont, mesuré par `git merge-base --is-ancestor`).
Sans fusion, demande de fusion en brouillon.

## Ce qui est déjà décidé (et d'où)

- Le diagnostic se limite au rapport erreurs-mots, au total et par code, **sans note ni niveau** (24 nov., 13 h 45).
- Le seuil de départ est d'une erreur aux 30 mots, comme à l'épreuve uniforme ; il est réglable, rien en dur (24 nov.,
  13 h 43 ; plan du 24 nov., lot 2).
- Les codes ont au plus 4 caractères ; ils ne sont pas réservés à l'orthopédagogue (24 nov., 17 h 46).
- « Une grille de codes qui se calcule elle-même serait déjà une nette avancée » (l'orthopédagogue, rapporté le 24 nov.).
- On ne supprime rien dans un dossier (2 déc.).

## La lecture retenue (décidée par la session, à corriger en dix secondes si elle est fausse)

**Le lot se fait en deux moitiés.** Cette nuit, la moitié qui ne dépend pas de l'image : la grille de codes du service,
le relevé d'une copie (le compte de chaque code et le nombre de mots) et son diagnostic. La pose des codes **sur
l'image** de la copie est la moitié suivante (« 4b »).

Pourquoi : la pose sur l'image vit dans les outils de la copie de l'enseignement (`js/travaux-*.js`, 30 000 lignes), qui
rattachent une copie à une production et à un trimestre (`fichier.productionId`, clés préfixées) ; le dossier
d'orthopédagogie vit hors trimestre (`dossiersService`) et n'a pas de production. Les réunir est un chantier à mesurer,
pas une soirée. Le relevé de cette nuit est la forme où la pose sur l'image versera ses comptes : 4b n'aura rien à
refaire en aval.

## Ce que l'orthopédagogue pourra faire

1. **Monter sa grille de codes** (Réglages du service › Codes) : un code (4 caractères au plus, unique sans égard à la
   casse), son nom, une famille facultative ; et le seuil, « 1 erreur aux 30 mots » d'office.
2. **Relever les codes d'une copie** dans le dossier d'un·e élève : la date, une séance de l'épisode en cours
   (facultative), le nombre de mots, le compte de chaque code, une remarque facultative.
3. **Lire le diagnostic** : au total (« 1 erreur aux N mots »), à côté du seuil ; puis par famille et par code.
   Aucune note, aucun niveau, aucun pourcentage.
4. **Relire ses relevés** dans le dossier, du plus récent au plus ancien : une ligne par copie, ce qui donne déjà le
   suivi d'une copie à l'autre (le tableau dédié reste le lot suivant du plan du 24 nov.).

Un relevé ne se modifie pas ; il s'annule (il reste, barré), comme une observation.

## Le rangement (additif, sans migration)

Dans le service de `dossiersService` : `codes` (liste) et `seuilMotsParErreur` (30 d'office, absent = 30) ; `releves`
(liste), chacun rattaché à un dossier par son identité, jamais par un DA, avec l'épisode ou la séance, comme une
observation. Chaque relevé garde, pour chaque code compté, son code et son nom **au moment du relevé**. Un code déjà
compté dans un relevé ne se retire pas et ne change pas de lettres ; son nom et sa famille, oui (même règle que les
niveaux de l'échelle).

**Version du stock : reste 2.** Les champs sont neufs et le code de la 1.270 les garde tels quels (il relit et réécrit
le stock entier, sans trier les champs) : rien n'oblige une version 3, qui empêcherait un appareil resté à la 1.270
d'écrire. À vérifier par un test (un stock avec relevés traverse un geste du lot 2 sans rien perdre).

## Tests

Vitest d'abord rouge (`tests/unit/ortho-lot-4-codes-sur-copie-2026-12-10.test.js`) : la grille et ses refus, le
relevé et ses refus, le calcul du diagnostic à la main sur deux copies de longueurs différentes, l'annulation, la
traversée d'un geste ancien, la vue (échappement, aucune note). Puis un banc Chromium du chemin enchaîné.

## Ce qui reviendra à Grégoire

Les mots de l'écran (page TEXTES à part) ; la règle d'arrondi du « 1 erreur aux N mots » ; ce que l'écran fait quand le
nombre de mots manque (refusé, dans ce lot) ; s'il veut un mot à côté du seuil (« atteint », « pas encore ») ou les deux
nombres seuls (ce lot : les deux nombres seuls) ; l'ordre de 4b et du tableau de suivi.
