# Rapport — le fichier anonymisé garde ce que la comparaison lit

28 décembre 2026 · branche `lot/fichier-anonymise-trois-ajouts`, empilée sur `lot/moteur-relit-une-cohorte-d-un-fichier` (PR n° 330, raccordée à `main` 0be15be5a, 1.308.0) · PR en brouillon, sans version.
Consigne : `plans de travail/CONSIGNE-2026-12-28-fichier-anonymise-trois-ajouts.md` (décisions de Grégoire, 28 déc., 11 h 41 à 11 h 43).

Aucune règle de calcul de l'application n'est touchée. Aucun écran, aucun mot à l'écran.

## 1. Ce qui est fait

| Décision | Ce qui change | Où |
|---|---|---|
| 1. Production non recevable | Le fichier ne change pas. La relecture lit le statut et rend à la copie, dans sa lecture en mémoire seulement, de quoi entrer au calcul ; la règle de la pratique décide ensuite, comme dans l'application (0 ou écartée). | `js/pratiques/relecture-cohorte.js`, `_rendreLeurPlaceAuxNonRecevables` |
| 2. Carte d'alignement | `planification_mindmap` part : ses cartes et leur index. Sa fiche de licence (auteur, courriel, site) ne part pas. Les titres et descriptions passent par l'examen des textes. | `js/codex-data-anonyme.js`, `CLES` |
| 3. Réglages de la pratique | Les dix champs partent, ainsi que `pointsAnalytiques` sur l'évaluation. | `FICHE_PRATIQUE`, `FICHE_EVALUATION` |
| Constat 3 | L'ensemble « criteres:<groupe-cours> » d'une inscription suit l'identifiant neutre du groupe-cours. | type `ENSEMBLE` |

### Vérification champ par champ (décision 3)

Les dix champs de la pratique sont de forme libre (objets de réglages). Aucun n'est un champ d'identité. Ils partent sous la règle `V` : chaque chaîne passe par l'examen des textes (un nom connu est remplacé, un passage douteux va à la relecture), chaque clé par celui des DA. Essai : un nom d'enseignante écrit dans `config` ne sort pas. **Aucun champ n'est resté dehors.**
`pointsAnalytiques` : des nombres par critère. Pour une production non recevable ils sont retirés avec les niveaux (ce sont les niveaux, en points).

## 2. Preuves

| Vérification | Résultat |
|---|---|
| L'élève de la démo relu à 63,7 en cumulative | revient à 59,2, la note de l'application |
| Objets suivis de la démo, critères seuls ET objectifs de la carte, observations comprises | identiques à ceux de l'application, élève par élève (seul écart restant : la grille de dépistage que la démo désigne d'office) |
| `champsEcartesLus` sur la démo | vide |
| Le fichier de la démo | ne porte plus `GC_DEMO`, ni l'auteur ni le courriel de la carte |
| Banc de la relecture (5 essais) | vert sous Chromium et sous WebKit du conteneur |
| Banc neuf Vitest `codex-data-anonyme-ce-que-la-comparaison-lit-2026-12-28.test.js` (7 essais, dont 3 contre-épreuves par mutation) | vert |
| Vitest entier | 16 788 verts sur 16 789 ; le rouge est `sentinelle-anticache-fichiers-modifies` (jetons `?v=` laissés à l'assemblage) |
| Bancs du fichier anonymisé sous Chromium (`codex-data-anonyme-1293`, `cloture-trimestre-1293`, `clore-definitivement`) | 11 verts |

**Non joués** : Safari du Mac, iPad, données réelles de Grégoire.

## 3. Format du fichier et fichiers d'avant

- Le format ne change pas de numéro (`version` 1). La version des règles d'anonymisation passe de 1.1 à **1.2** (`metadata.anonymisation.version`).
- Un fichier d'avant se relit toujours : la relecture ne demande aucun des champs neufs. Il se relit avec ses pertes d'avant (pas de carte, réglages écartés, ensemble détaché), et la sortie continue de les nommer (`lecturesAbsentes`, `champsEcartesLus`). La production non recevable, elle, est comptée correctement même dans un fichier d'avant.
- ⚠ Un fichier d'avant porte encore l'identifiant d'origine du groupe-cours dans ses observations. Seuls les fichiers refaits en sont nettoyés (tarir n'est pas réparer).

## 4. Ce que la relecture nomme encore comme absent (démo)

| Clé | Pourquoi elle manque | Effet |
|---|---|---|
| `fichiersTravaux` | les copies ne partent pas (décision) | lue par le calcul de la complétion ; aucun écart de note ni de C mesuré en démo |
| `devisMinisteriels` | réserve de devis de l'appareil, pas du trimestre | aucun écart mesuré : les objectifs de la démo viennent de la carte. Un objectif tiré d'un DEVIS ne se regrouperait pas. Non mesuré. |
| `grilleDepistage` | la démo n'en range aucune (elle la désigne d'office à l'écran) ; un vrai trimestre la range, et elle part | poids et niveau SOLO des critères absents en démo seulement |
| `preferencesUtilisateur` | réglages d'écran de l'appareil | aucun sur les notes |
| `demo-actif` | témoin du mode démo | aucun |

`champsEcartesLus` : vide.

## 5. Suppositions prises (à valider)

1. Six témoins de calcul d'une évaluation partent en plus de `pointsAnalytiques`, parce que le moteur les lit pour décider si une copie compte : `ponderationCouverte`, `travailEnCours`, `verrouAReprendre`, `reconcilieParDoublon`, `sansGrille`, `sortCopieNonRecevable`. Des nombres, des oui/non et un choix entre deux mots ; aucun texte. La démo n'en portait pas, d'où leur absence du premier rapport.
2. La fiche de licence de la carte (auteur, courriel, site) ne part pas.
3. Les textes de la carte sont nettoyés comme une annotation (noms connus remplacés, passages douteux à la relecture), sans la recherche de « Prénom Nom » inconnus : une carte nomme des auteurs et des œuvres, qui seraient tous proposés.
4. Pour une production non recevable, le jugement rendu par la relecture ne montre aucune note, même quand le calcul la compte 0.
5. La version des règles d'anonymisation passe à 1.2 ; le numéro du format reste 1.

## 6. Trouvailles — issue

- `devisMinisteriels` absent du fichier : **inscrire** (un objectif tiré d'un devis). Liste blanche : décision de Grégoire.
- Le lot B de janvier touche aussi la carte d'alignement : ce lot ne modifie aucun fichier de la carte (`planification-*.js`), seulement `codex-data-anonyme.js`, qui la lit telle qu'elle est rangée.
- Jetons `?v=` de `js/codex-data-anonyme.js` et `js/pratiques/relecture-cohorte.js` : à l'assemblage.
