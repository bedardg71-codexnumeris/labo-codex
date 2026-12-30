# Consigne : les constats, dans la liste et au profil (dépistage, lot 4)

- **État** : consigne écrite le 29 déc. 2026. **Codage PAS approuvé** par Grégoire. Fusion et mise en ligne : PAS approuvées.
- **Maquette** (fait foi pour l'apparence) : https://claude.ai/artifact/QojANQ2KTnqBxCTwFwRWe3 ; source dans `/mnt/project-files/depistage/lot-4/maquette/`.
- **Cadrage** : https://claude.ai/artifact/JJ82eUh8Mkrt7z2Fc996wr. Mémoire : `/channel_private/profil-revue-par-famille.md`.
- **Version visée** : 1.315. **Base** : la branche du lot 3 (la RàI lit les cibles). Une PR en brouillon. Lignes lues sur `dcac521` : refaire les recherches.

## 1. Règles

- Un constat est un fait compté. Aucun adjectif, aucun conseil, aucune couleur de gravité : les symboles ont tous la même couleur.
- Offert à tous, dans toutes les familles, même quand la RàI et SOLO sont éteintes.
- L'élève n'est jamais comparé·e au groupe. Pas de tri ni de total « nombre de constats » : ce serait un classement par gravité.
- **Rien n'est enregistré, aucune note, aucun niveau RàI ne change.** Tout se calcule à la lecture.
- Un constat sans donnée ne paraît pas. Des présences non saisies ne sont pas des absences.

## 2. Les neuf constats (acceptés, 29 déc., 22 h 07, 22 h 21 et 22 h 29)

| Code | Défi | Paraît quand | Nombre affiché |
|---|---|---|---|
| D1 | Travaux non remis | au moins 1 | le compte |
| D2 | Sous le seuil minimal | au moins 2 des 3 derniers résultats | le compte |
| D3 | Dernier résultat plus bas | au moins 5 points sous CHACUN des deux précédents | le résultat |
| D4 | Absences récentes | au moins 2 des 5 dernières séances | le compte |
| D5 | Aucune trace | au moins 3 séances, malgré la présence | le compte de séances |

| Code | Force | Paraît quand | Nombre affiché |
|---|---|---|---|
| F1 | Tous les travaux remis | complétion entière, au moins 1 travail | le compte |
| F2 | Au seuil de maîtrise | au moins 2 des 3 derniers résultats | le compte |
| F3 | Dernier résultat plus haut | au moins 5 points au-dessus de CHACUN des deux précédents | le résultat |
| F4 | Présence récente | présence aux 5 dernières séances | 5 |

Il n'y a pas de contraire à D5 : presque tout le monde l'aurait.

**D'où viennent les faits**
- D1, F1 : `calculerDetailsCompletion` de la pratique, qui porte la liste des productions. En alternative, avec la règle du lot 2.
- Résultats (D2, D3, F2, F3) : les évaluations qui comptent dans la note (`evaluationEntreDansLaNote`), sans la production diagnostique ni les copies non remises ou non recevables, par date. Seuil minimal : `ligneDeReussite()`. Seuil de maîtrise : `reperesPerformance().maitrise` ; sans lui, F2 n'existe pas.
- **En alternative**, les résultats sont les niveaux inscrits, **cible par cible**. D2 est la règle de difficulté persistante du lot 3 : la même fonction, pas une copie. D3 et F3 : au moins un niveau d'écart avec chacun des deux précédents d'une même cible. La phrase nomme la cible. Dans la liste, D3 et F3 affichent le code du niveau ; s'il y a plusieurs cibles, le nombre de cibles.
- D4, F4 : les cinq dernières séances passées dont la présence est saisie pour l'élève. Moins de cinq : ni D4 ni F4.
- D5 : séances passées où l'élève est présent·e, depuis sa dernière trace. Une trace est une copie reçue ou évaluée, une inscription, une observation ou une conversation. Aucun travail dû et aucune trace dans tout le groupe sur la période : D5 se tait, sinon toute la classe l'aurait en début de trimestre.

Une absence en partie (demi-période) ne compte pas comme une absence dans D4 ; elle empêche F4.

## 3. Le code

- Un module neuf (`js/constats.js`), avec une fonction **pure** qui reçoit les données lues et rend `{ defis: [...], forces: [...] }` ; chaque constat porte son code, son nombre et sa phrase. Un seul lecteur pour la liste et le profil.
- Les nombres (1, 2, 3, 5, 5 points…) dans **un seul objet de valeurs de départ**, nommées. Un lot suivant les rendra réglables dans Suivi › Dépistage : ne pas les répéter ailleurs, ne pas ajouter le réglage ici.
- « Fenêtre d'analyse » et « Sensibilité des flèches par critère » existent déjà dans cette page. Ne pas les lire dans ce lot ; le lot de la page dira s'il faut les réunir.
- La classe se lit une fois par rendu (`jetonCacheLecture`, `dansUnLotDeCalculs`), pas une fois par élève.
- Nouveau script : index.html, jeton d'anti-cache, liste de pré-cache s'il y en a une.

## 4. Suivi › Étudiant·es

Où : `js/etudiants.js` (`afficherListeEtudiantsConsultation`, `filtrerEtudiants`, `listeColonneIndexMap`), index.html (`#tableEtudiantsListe`, ≈ l. 7497 à 7660).

- **Bascule « Défis | Forces »**, boutons radio. « Défis » au départ.
- **Boutons de constats** sous la bascule : symbole, nom, nombre d'élèves. Ils servent de légende. Un seul choix à la fois ; « Tout le groupe » le retire. Le filtre s'ajoute aux filtres existants, et « Réinitialiser » l'efface.
- **Filtre choisi** : la liste se trie selon le nombre du constat (le plus grand d'abord ; D3 du plus bas au plus haut résultat). Un clic sur un en-tête reprend la main.
- **Colonne « Constats »** entre RàI et Interv. : symboles et nombres, vide sinon. Case dans « Colonnes : ». Chaque symbole a un nom accessible (« Travaux non remis : 2 »).
- **Colonne « Groupe »** masquée quand la liste affichée ne contient qu'un groupe ; elle revient avec plusieurs. La case « Colonnes : Groupe » garde le dernier mot si l'enseignant·e y touche.
- **RàI** : « 1 » au lieu de « Niveau 1 », dans la liste seulement, avec « Niveau 1 » comme nom accessible.
- **Le gras reste.** « (assiduité) », « (complétion) » et « (performance) » restent : Grégoire en décidera après avoir vu l'écran.
- `nth-child` : les colonnes masquées comptent par leur rang. Insérer une colonne décale `interv` ; les deux lignes d'en-tête (moyennes, corrélations) ont besoin de leur cellule vide.
- Largeur : dans la maquette, la table demande 1 045 px avec « Groupe » masquée avant le changement de la RàI, 1 175 px avec « Groupe ». Viser aucun défilement horizontal à 1180 px avec un seul groupe ; mesurer avec deux groupes et le dire.
- Élèves hors des calculs du groupe (abandon, inactivité) : ligne grisée, aucun constat.

## 5. Le profil

- Une carte **« Constats »** en haut du premier onglet de la famille (Productions en cumulative et en hybride, Cibles en alternative) : le cadrage place les constats en premier en cumulative.
- Les deux côtés ensemble, sous « Défis » et « Forces », en phrases complètes. Un côté vide n'affiche pas son titre. Les deux vides : une phrase dit ce qui les remplirait (K10).
- Toucher une ligne de la liste ouvre le profil, comme aujourd'hui.

## 6. Textes de départ (à montrer d'un coup, numérotés, à la fin du codage)

| N° | Texte |
|---|---|
| K1 | 2 travaux non remis sur 10. |
| K2 | 2 des 3 derniers résultats sous le seuil minimal de réussite. |
| K3 | Dernier résultat : 62. Précédents : 75 et 78. (D3 et F3) |
| K4 | Absences à 2 des 5 dernières séances. |
| K5 | Aucune trace depuis 4 séances, malgré sa présence. |
| K6 | Les 10 travaux sont remis. |
| K7 | 2 des 3 derniers résultats au seuil de maîtrise ou au-dessus. |
| K8 | Présence aux 5 dernières séances. |
| K9 | La rédaction : 2 des 3 derniers niveaux sous le seuil minimal de réussite. · La rédaction : dernier niveau D. Précédents : M et M. |
| K10 | Les constats paraissent avec les premiers résultats, les travaux remis et les présences saisies. |
| K11 | Boutons : Travaux non remis · Sous le seuil minimal · Dernier résultat plus bas · Absences récentes · Aucune trace · Tous les travaux remis · Au seuil de maîtrise · Dernier résultat plus haut · Présence récente |

Dates : la phrase K3 ne dit pas quel travail a donné quel résultat. Ajouter au profil seulement le nom du dernier travail si la place le permet ; le proposer au rapport.

## 7. Suppositions

- S1. « Travail » suit le mot réglé par l'enseignant·e (`obtenirTermeProduction`).
- S2. Une reprise remplace l'original : un seul résultat, à la date de la reprise.
- S3. Le choix « Défis | Forces » se garde pendant la session, comme les colonnes ; il repart à « Défis ».
- S4. Les constats ne vont ni au rapport copié, ni au PDF, ni à l'export de recherche, ni aux captures.
- S5. Avec seulement deux résultats, D2 et F2 peuvent paraître (« 2 des 2 derniers »), D3 et F3 non.
- S6. La vue simple n'a pas les constats dans ce lot.

## 8. Vérification

- Vitest, un essai par constat à sa borne et juste dessous (1 et 0 ; 2 et 1 ; 5 et 4,9 points ; 2 et 1 absences ; 3 et 2 séances), dans les trois familles ; présences non saisies ; brouillon ; non remis ; production facultative et diagnostique ; élève exclu·e ; début de trimestre ; échelle sans seuil de maîtrise.
- Même résultat pour un·e élève dans la liste et au profil.
- Témoin : notes, RàI, moyennes et corrélations de la liste identiques avant et après.
- Playwright, Chromium et WebKit du nuage, 1180 et 820 px, clair et sombre ; clavier et noms accessibles ; mode anonymisé. Temps de rendu de la liste avant et après, sur la classe la plus nombreuse de la démo.
- Captures dans `/mnt/project-files/depistage/lot-4/`. Données fictives seulement (dépôt public). Aucun emoji : symboles SVG de la famille d'icônes de Luciole. `navigation.js` et `config.js` : ne pas y toucher sans accord. Fiche au BACKLOG au premier numéro libre.
- Non joués par le nuage : iPad, Safari du Mac, données réelles.
