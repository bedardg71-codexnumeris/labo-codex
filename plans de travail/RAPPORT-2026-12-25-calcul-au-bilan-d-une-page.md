# Rapport : le calcul de la note au bilan d'une page (#333, suite)

25 déc. 2026, session du nuage (Fable). Branche `lot/1.298-calcul-au-bilan-2026-12-25`, partie de
`lot/1.298-hauteur-des-controles` (0befb87) : le code du bilan y est le même que sur main (5b31697b0, diff vide sur
`js/export-resultats-finaux.js` et `js/profil-etudiant-actions.js`). Visé : la 1.298.0. Ni fusion, ni release, ni Nouvelles.

## La décision

Grégoire, 25 déc. 2026 : « La phrase est là, mais pas le calcul lui-même. » (14 h 32) ; « Oui pour la note de chaque
production » (14 h 33) ; « Ça convient » sur le modèle. Cela remplace « sans détail par production » (15 oct. 2026). La
page reste unique.

## Ce qui est fait

Sous la phrase de « Comment ta note est construite », un tableau à trois colonnes (Note, Poids, Points) :

- Hybride : une ligne en gras par bloc (sa moyenne, son poids dans la note, ses points), puis la note de chaque
  production comptée ; la production terminale quand elle compte ; la note au bas, sous le titre du bloc de la note.
- Cumulative : une ligne par production comptée, avec son poids et ses points.
- Non remise comptée pour 0 : « Titre (non remise) », 0 %. Écartées de la sélection : absentes.
- Par standards, spécifications, dénotation, note fixée par l'enseignant·e, note absente : la phrase seule.

Les nombres sont lus du calcul (`details.portfolio.blocs`, `terminal`, `plafonnement` ; le récit de la cumulative).
Aucune moyenne n'est refaite. Ce que le bilan calcule lui-même : les points d'une ligne (sa note × son poids) et le
poids réellement employé (le poids du bloc ramené à la part du pool). **Le tableau ne paraît que si l'addition de ses
lignes redonne la note du calcul** ; sinon, la phrase seule.

Trois ajouts aux données du calcul, sans effet sur une note : `productionId` sur les termes du bloc Sélection,
`portfolio.titresDesProductions`, `nonRemise` sur les évaluations comptées du récit de la cumulative.

## Les neuf cas de la consigne

| Cas | Ce que fait le bilan |
|---|---|
| 1. Points arrondis dont la somme n'est pas la note | Une phrase sous le tableau le dit, et seulement dans ce cas. Une addition qui ne redonne pas la note du calcul : pas de tableau. |
| 2. Un seul des deux blocs a des copies | Ce bloc porte tout le poids (ce que le calcul fait) ; l'autre ne paraît pas. |
| 3. Terminale à côté des deux blocs | Les poids des blocs sont ramenés au poids du pool (65 et 35 % de 60 % : 39 et 21 %). Terminale pas encore comptée : les blocs portent tout, une phrase le dit. |
| 4. Note plafonnée | Les blocs gardent note et poids, sans points ; une ligne « Note plafonnée : il te manque N production(s) » porte la note plafonnée, le poids du pool et les points. Échec automatique : « Minimum de productions non atteint : … », 0 %. |
| 5. Bloc à parts inégales (obligatoires « selon la pondération », sélection en points) | Chaque production du bloc porte son poids dans la note et ses points. |
| 6. Hybride à un seul bloc | Le bloc s'appelle « Ton portfolio » ou « Tes productions retenues » (le mot de la phrase) ; 100 % sans terminale. |
| 7. Note retenue | La phrase seule. |
| 8. Dénotation | La phrase seule. |
| 9. Beaucoup de productions | Le tableau rapetisse (de 10 à 6,5 points) ; au-delà (environ 29 lignes avec l'en-tête du banc), les productions sont retirées, les blocs et la note restent, et une phrase le dit. Un titre trop long est coupé (« ... »). |

## Mots lus par l'élève, à valider

Du modèle approuvé : « Note », « Poids », « Points », « Tes productions retenues », « Tes productions obligatoires »,
« (non remise) ». Proposés :

- C1 « Ton portfolio » (en-tête d'un bloc unique fait d'artefacts)
- C2 « Ta production terminale »
- C3 « Note plafonnée : il te manque 1 production » / « … N productions »
- C4 « Minimum de productions non atteint : il te manque N production(s) »
- C5 « Les points sont arrondis au dixième : leur somme peut s'écarter de ta note d'un dixième. »
- C6 « Ta production terminale n'est pas encore comptée. »
- C7 « Le détail par production ne tient pas sur cette page. »
- C8 la dernière ligne reprend le titre du bloc de la note (« Ta note finale », « Ta note provisoire », « Ta note du cours à ce jour »)

## Suppositions

- S1 Les poids affichés sont ceux que le calcul a employés, pas ceux du réglage (cas 2 et 3).
- S2 Une moyenne de bloc et une note s'affichent au dixième, sans zéro final (« 72 % », « 77,5 % ») ; les points, toujours avec un dixième (« 26,0 »).
- S3 Dans un bloc à parts égales, les productions n'ont ni poids ni points (le modèle) ; à parts inégales, elles en ont (cas 5).
- S4 Une copie non recevable gardée à 0 paraît avec 0 %, sans mot de plus.
- S5 Une terminale qui manque aux notes finales compte pour 0 et paraît à 0 %, sans « non remise » : le calcul ne dit pas si elle est non remise ou écartée.
- S6 Une cumulative dont une condition spéciale modifie la note (double verrou) : l'addition ne redonne pas la note, donc la phrase seule.
- S7 Les titres des productions ne sont pas anonymisés en mode anonymisé (comme au profil).

## Vérifié

- Vitest : `bilan-calcul-de-la-note-333-2026-12-25.test.js`, 19 essais (le modèle, un essai par cas, le PDF relu) ; seize
  contre-épreuves (une règle faussée à la fois), chacune fait rougir au moins un essai.
- `bilan-une-page-333-2026-12-23.test.js` mis à jour : il disait « ni détail par production » ; il dit maintenant que
  les comptées y sont et que les écartées n'y sont pas, en citant la décision du 25 déc.
- Navigateur (`bilan-une-page-333.spec.js`, Chromium du nuage) : un essai neuf relit le PDF de chaque élève de la démo.
- Captures (vrai outil PDF, calcul réel, élève fictive) : `/mnt/project-files/bilan-calcul-de-la-note/`.

## Non joué

Safari du Mac, iPad, suite Playwright entière. La démo n'a qu'un Hybride à un bloc avec terminale : les autres cas ne
sont vus au navigateur que par les captures.
