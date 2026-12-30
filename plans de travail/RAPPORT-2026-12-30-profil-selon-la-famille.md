# Rapport : le profil selon la famille de pratique (dépistage, lot 2)

30 déc. 2026. Consigne : `CONSIGNE-2026-12-29-lot-2-profil-selon-la-famille.md`. Branche `lot/profil-selon-la-famille`, partie de
`lot/corrections-du-profil` (PR 382, #1419). Version visée : 1.315. Fusion et mise en ligne non approuvées. Fiche #1420.

## Ce qui change

| N° | Famille | Après |
|---|---|---|
| 1 | Par standards | Ordre : Cibles, Développement des habiletés, Traces, Productions ; « Cibles » s'ouvre |
| 1 | Hybride | Ordre : Productions, Développement des habiletés, puis le reste. Cumulative, spécifications et dénotation : ordre inchangé |
| 2 | Toutes | « Forces et défis » en premier ; « Critères » devient « Évolution » |
| 3 | Toutes | L'évolution trace un critère, un objectif ou une cible à partir de trois valeurs lisibles ; les autres sont nommés avec leur compte |
| 4 | Toutes | Carte « Contexte d'apprentissage » : plus de phrase qui suggère une action |
| 5 | Par standards | Complétion : une production dont un niveau est tiré compte comme évaluée, au dénominateur et au numérateur |
| 6 | Hybride | « Portfolio » seulement si le cours a une production de ce type ; « maîtrise de standards » et « niveau terminal » retirés de ces phrases |
| 7 | Toutes | « Progression par critère » sans critère : plus de titre |

Aucune donnée n'est réécrite : tout se calcule à la lecture, il n'y a pas de stock à réparer. Les captures hebdomadaires déjà prises gardent leur
complétion d'avant ; les suivantes portent la nouvelle.

## La complétion et la RàI, « Par standards », démo (dix élèves fictifs)

| Élève | Complétion avant | Complétion après | RàI avant | RàI après |
|---|---|---|---|---|
| 9700001 | — | 0/1, 0 % | En attente | En attente |
| 9700002 à 9700010 | — | 1/1, 100 % | En attente | En attente |

La pastille du contexte passe de « En attente » à « — » pour neuf élèves : la complétion est connue, l'assiduité ne l'est pas. Aucun niveau RàI ne s'aggrave.

## Décisions prises au codage, à confirmer

- Une inscription annulée plus tard ne compte à aucune date passée : l'annulation corrige.
- Une production enregistrée « non remise » ou « non recevable » le reste, même avec un niveau inscrit.
- « Progression par critère » : quand aucune grille n'est lisible, la phrase qui le dit reste, sans le titre.
- Évolution d'une cible : la valeur est celle du niveau dans l'échelle de la pratique, où « Forces et défis » le lit aussi.
- Deux niveaux le même jour, à la même cible, comptent pour deux. Un moment où seules des cibles non tracées ont un niveau n'a pas de colonne.
- Objectif : dans une production, la plus basse des valeurs tracées de ses critères (règle QE1, une seule fonction, `ObjetSuivi.laPlusBasse`).
- En points, le calcul pondère les résultats retenus : la phrase dit « Moyenne pondérée des… ».
- Avec une production « Portfolio », la phrase garde son début : « Performance du portfolio actuel (moyenne des 6 meilleurs artefacts) ».

## Preuves

- Vitest : banc neuf `profil-selon-la-famille-2026-12-30`, seize défauts introduits exprès, seize rouges. Seul rouge de la suite : l'anti-cache,
  attendu jusqu'au changement de version.
- Témoin dans la démo : notes, indices et RàI identiques en hybride et en cumulative ; en « Par standards », notes et RàI identiques, la complétion
  change comme au tableau.
- Navigateur : banc neuf de trois essais, Chromium et WebKit Linux, 1180 et 820 px, clair et sombre. Essais voisins :
  207 joués sous Chromium, 63 sous WebKit Linux. Cinq rouges, tous présents aussi sur la base (`bulle-sur-telephone` 390 px, `lot-a-anonymisation` R5,
  `profil-graphique-polaire` GC_DEMO_STD, `profil-travaux-761` sans réseau, `profil-942` anonymisé sous WebKit). `profil-rangee-1151` suit le nouvel ordre.
- Captures : dossier du projet, `depistage/lot-2/`.

## Vu, inscrit, non corrigé

- Le PDF de l'élève et le bilan disent encore « portfolio » dans la formule du calcul quand le cours a des productions de type « Artefact », même sans
  conteneur. Non touché : la consigne demande de le dire avant.
- En « Par standards », une copie importée et pas encore évaluée ne compte pas comme remise (`FAMILLES_OU_LA_RECEPTION_VAUT_REMISE` n'a pas « CIB »).
- « Suivi régulier en classe » (description du niveau 1 de la RàI) suggère une action. Non abordé avec Grégoire, non changé.
- `genererSectionMobilisation` porte des phrases du même genre, sans aucun appelant : rien n'en paraît à l'écran.

Non essayé : iPad, Safari sur le Mac, données réelles.
