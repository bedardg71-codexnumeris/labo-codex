# RAPPORT — Lot de nuit du 13 au 14 déc. 2026 (pour la 1.274) : pratiques, aucune note ne change

> Session cloud (Opus), branche `lot/pratiques-sans-changer-de-note-2026-12-14`, partie de `main` à **1.273.6** (`8c38c00`).
> La consigne nommait 1.273.5 (`79145c0`) : `main` avait avancé d'une version (l'accueil redessiné) avant le départ ; rien de ce lot n'y touche.
> Décisions de Grégoire du 10 déc. 2026 (`knowledge/claude/decisions-2026-12-10.md` du projet) : #1193, #738, #1203 ; #1206 et #1083 (6.100) sans lui.
> Ni fusion ni release. PR en brouillon. Aucune ligne aux Nouvelles.

## Ce qui est fait

| Fiche | Fait | Où |
|---|---|---|
| **#1193** | Une pratique par spécifications **neuve** part des deux seuils de l'échelle de départ ; deux champs de l'assistant (« Configuration de base »), modifiables. Les existantes gardent 60 et 80. | `js/wizard-pratique-v2.js` (`seuilsDeDepartSpecifications`, `poserSeuilsSpecificationsAssistant`, `lireSeuilsSpecificationsAssistant`) |
| **#738** | À la création d'une cumulative, l'assistant demande ce que vaut un travail non remis dans la note : « 0 » ou « hors du calcul ». Règle dans `configuration.sortNonRemis` (patron #1176). Sans règle écrite : 0, comme avant. Complétion inchangée. | `js/pratiques/pratique-registre.js` (`sortNonRemisDeLaPratique`, `nonRemisEcarte`), `pratique-sommative.js`, `pratique-configurable.js`, `wizard-pratique-v2.js` (étape `non-remis-cumulative`) |
| **#1203** | Le minimum de copies (le « — ») ne vaut qu'en standards (portfolio) : une seule règle, celle du niveau (`_minimumDeLaNoteProvisoire`), exposée par `minimumDeLaNoteProvisoire(da)`. | `js/profil-etudiant-calculs.js` |
| **#1206** | La fiche Performance du profil et la liste des étudiant·es lisent cette règle (plus `minimumCompletion \|\| 3`). Les standards sans objet `portfolio` n'ont plus de minimum. | `js/profil-etudiant-sections-affichage.js`, `js/etudiants.js` |
| **#1083 (6.100)** | **Déjà fait** : `genererSectionCompletion` est retirée depuis le 29 oct. (lot 2 des standards sans portfolio) et une sentinelle la tient (`sentinelle-standards-sans-portfolio`). Rien à coder ; la fiche est annotée. | — |

Jetons `?v=20261214p` sur les sept fichiers JS touchés (`index.html`). BACKLOG : seules mes cinq fiches sont annotées (« codé le 14 déc. », non cochées, en attente de fusion).

## Bancs

- **Banc neuf** `tests/unit/pratiques-sans-changer-de-note-2026-12-14.test.js` (23 essais), modules réels (bac du Suivi) :
  - **Équivalence** (#738) : une cumulative sans règle donne 54 à Alice (non-remis à 0, (0 × 40 + 90 × 60) / 100) et 67,4 à Bruno, par trois chemins (P stocké, Comparateur, capture) ; « zero » écrit donne la même chose ; « ecarter » donne 90, exactement la production sans copie ; la complétion ne bouge pas ; le récit nomme le non-remis écarté.
  - **#1193** : échelle de départ ancienne (D à 65, sans seuils) → 65 et 75 ; semée depuis le 29 nov. (D à 60) → 60 et 75 ; seuils déplacés → les siens ; aucune échelle → 60 et 80 ; une existante rouverte montre 60 et 80 ; le moteur garde ses défauts.
  - **#1203** : cumulative → minimum 0 ; standards à portfolio (minimum 3, une copie) → sous le minimum, et `noteDuCoursAffichee` est nulle aussi ; standards sans `portfolio` → 0.
  - **Break-test** fait : `nonRemisEcarte` forcé à `false` → 4 essais rougissent (A3, A4, A6, A7). Remis en place.
- **Vitest entier : 14 371 verts, 1 074 fichiers** (après les retouches ci-dessous). Playwright non joué (WebKit sur le Mac, plus tard).
- Bancs existants retouchés, chacun avec sa raison écrite dans le fichier :
  - golden #319 (SPE) : le contrat change délibérément, la pratique neuve porte `seuilReussite: 60, seuilExcellence: 80` (aucune échelle dans ce banc) ;
  - sentinelle #555 (d) : `seuilMaitrise` 3 → 5 dans l'assistant (lecture du code de niveau de l'échelle de départ, même sens) ;
  - #749 lot 2 et G2-b : la liste lit maintenant `minimumDeLaNoteProvisoire` (stub dans le bac de la liste ; le test G2-b vise la nouvelle lecture, toujours la pratique active) ;
  - #871 et banc des points retenus : `js/etudiants.js` ajouté aux modules (le compte des copies, `compterEvaluationsPourMinimum`, y vit ; il est chargé avant le profil dans `index.html`) ;
  - cliquet de complexité : deux fonctions **descendent** (`afficherListeEtudiantsConsultation` 40 → 38, `genererSectionMobilisationEngagement` 58 → 56) ; aucune ne monte (les ajouts de l'assistant sont dans des fonctions à part).

## Choix faits seul (suppositions nommées)

1. **#1193, quelle échelle ?** L'échelle de départ de la bibliothèque du trimestre (`ECHELLE_IDME_DEPART`), avec ses seuils posés, ou lue à D et M si elle n'en porte pas (même lecture que `contexte-qualification.js`). **Pas** l'échelle des copies du groupe : l'assistant n'a pas le droit de lire la source de P (banc B4 du 27 nov., `echelle-de-depart-deux-seuils`), et une pratique neuve n'a pas de copies. Conséquence : chez toi, si ton échelle de départ date d'avant le 29 nov., une spécification neuve part de **65 et 75** (tes mots du 10 déc.) ; sur une échelle semée depuis, de **60 et 75** (D à 60 depuis le 29 nov.).
2. **#1193, rouvrir une spécification existante** montre 60 et 80 (ce que le moteur lui applique) ; ré-enregistrer écrit ces deux valeurs telles quelles. Aucune lecture du suivi ne bouge, mais la configuration porte désormais les deux champs.
3. **#1193, ce que ces seuils font** : ni la note ni les paliers. Ils règlent la priorité des travaux manquants et le pattern du moteur des spécifications (« excellence / stable / difficulté »). Le récapitulatif de l'assistant ne les répète pas (le banc #319 du récapitulatif fige son HTML).
4. **#1203, « standards »** : dans le code, `standards` est aujourd'hui la pratique **Hybride** (à portfolio) ; « Par standards » est `cibles`, sans portfolio. La règle du niveau (que la décision demande de suivre) ne pose le minimum qu'en `standards` à portfolio actif. C'est ce que j'ai suivi.
5. **#1203, le compte** : la fiche dit « Minimum N évaluations requises (n/N complétées) » avec le compte du niveau (`compterEvaluationsPourMinimum`), plus le compte des artefacts listés : les deux disaient parfois des nombres différents.
6. **#1206, la liste** : en cumulative, personne n'est plus « sous le minimum » ; la case « ≥ Min. » n'écarte donc plus les élèves à une ou deux copies de la moyenne filtrée. C'est une moyenne de groupe affichée, pas une note d'élève.
7. **#738, seulement la cumulative** (`sommative`), comme la décision. Les pratiques nées d'un modèle ou de la vue simple ne passent pas par la question : elles se lisent « 0 ».
8. **#738, le verrou sommatif** (plafond si une évaluation nommée est sous un seuil) ne voit pas un non-remis écarté : il est hors du calcul, donc hors du verrou aussi. Voir la question 3.

## Textes neufs, à relire par Grégoire avant fusion

**#738, l'étape de l'assistant** (cumulative seulement, sans réponse cochée d'avance) :
- Titre : « Un travail non remis »
- Question : « Quand tu inscris qu'un travail n'a pas été remis, que devient-il dans la note ? »
- Réponse 1 : « Il compte pour 0 » — « Il entre dans la moyenne avec 0. »
- Réponse 2 : « Il sort du calcul » — « Il n'entre pas dans la moyenne, comme un travail pas encore évalué. Il reste non remis dans la complétion. »
- Note : « C'est ta règle pour toute la pratique. Elle se change en rouvrant ta pratique dans l'assistant. »
- Récit du calcul (profil, Comparateur), pour la copie écartée : « non remise · hors du calcul »

**#1193, les deux champs** de « Configuration de base » (spécifications) :
- « Seuil minimal de réussite (%) » — « Sous ce seuil, les travaux qui manquent pour réussir passent en priorité dans le suivi. Il part du seuil de ton échelle. »
- « Seuil de maîtrise (%) » — « Une note à ce seuil ou au-dessus se lit comme une maîtrise dans le suivi. Il part du seuil de ton échelle. »

**#1203, l'Aide** (non modifiée dans `index.html`, proposition) :
- Aujourd'hui : « Tant que l'écran écrit « — » à la place de la note du cours (une pratique qui attend un minimum de résultats), la note ne mène pas au niveau 3 : un début sous ton seuil donne au plus le niveau 2. »
- Proposé : « Tant que l'écran écrit « — » à la place de la note du cours (une pratique hybride qui attend un minimum de productions), la note ne mène pas au niveau 3 : un début sous ton seuil donne au plus le niveau 2. En cumulative, la note paraît dès la première copie. »

## Questions pour Grégoire

1. Les mots ci-dessus (#738, #1193, Aide de #1203) : tels quels, ou à retoucher ?
2. #738 : la règle ne se règle que dans l'assistant. La fiche de la pratique (Conception › Pratiques) a un réglage pour la copie non recevable (#1176) mais pas pour le non-remis. En ajouter un ?
3. #738 : un non-remis « hors du calcul » échappe aussi au verrou sommatif (« la note ne dépasse pas X si l'évaluation nommée est sous Y »). Est-ce voulu, ou un non-remis sur l'évaluation nommée doit-il déclencher le verrou quand même ?

## Trouvailles (trois issues)

- **Inscrire et continuer** : l'Aperçu du groupe attend toujours `minimumCompletion || 7` copies avant de montrer P, quelle que soit la famille (`seuilEvaluationsPourP`, `js/tableau-bord-apercu.js:1826`). C'est un autre minimum (productions du groupe, défaut 7) que celui de #1203 ; je ne l'ai pas aligné. À rapprocher de #1206 si tu veux une seule règle partout.
- **Inscrire et continuer** : `minimumRequis: configPortfolio.minimumCompletion || 7` (`js/profil-etudiant-actions.js:196`) sert au plafond de conformité du portfolio, donc **à la note** : volontairement pas touché (aucune note ne change).
- **Commenter et oublier** : les pratiques prédéfinies et la bibliothèque (`pratiques-bibliotheque.js`, `pratiques-predefines.js`) n'écrivent pas `seuilReussite` ; une spécification née d'un modèle garde donc 60 et 80. Sans conséquence sur la note.

## Ce qui reste

- Relecture des mots par Grégoire (ci-dessus), puis fusion à l'assemblage de la 1.274.
- WebKit sur le Mac (l'assistant : les deux champs, l'étape du non-remis ; le profil en cumulative sous trois copies).
- Stock : rien n'est écrit dans les pratiques existantes ; une cumulative existante n'a pas `sortNonRemis` et se lit 0. Aucune réparation à prévoir.


## Décisions de Grégoire avant l'assemblage (14 déc. 2026, 5 h 59-6 h 01, Toronto)

- Q1 : mots de l'étape « Un travail non remis », des deux champs de seuils et phrase d'Aide de #1203 : acceptés tels quels.
- Q2 : réglage du non-remis dans la fiche de la pratique : plus tard, fiche #1353 inscrite au BACKLOG.
- Q3 : un non-remis écarté sur l'évaluation nommée DÉCLENCHE le verrou sommatif, comme un 0. Codé (`_nonRemisEcartesPourLeVerrou`, pratique-configurable.js) : seulement si aucune copie comptée de la même production n'existe. Bancs A8 et A9 (break-test : A8 rougit sans le branchement).
