# Consigne : corriger ce que le profil individuel affiche de faux

- **Accord de Grégoire** : 29 déc. 2026, 19 h 16 (Toronto), « Oui, d'accord » (cmsg_01RKzinztM57Dr587zTUePXbPiUUbHtp3N5CRWcwkzmjVP), pour écrire cette consigne ; 21 h 11, « Feu vert » (cmsg_01RKzinztM57Dr587zTUePXbNPqFQbdWa5vhjMTPkfq7TT), pour la **coder en PR brouillon**, une fois la 1.312.0 en ligne, dans la **1.315** avec le lot 1. Fusion et mise en ligne : PAS approuvées.
- **Relevé** : dernière section de https://claude.ai/artifact/JJ82eUh8Mkrt7z2Fc996wr ; textes, captures et essais dans `/mnt/project-files/depistage/revue-profil-2026-12-29/`. Mémoire : `/channel_private/profil-revue-par-famille.md`.
- **Base** : `main` une fois la 1.312.0 en ligne. Lignes lues sur la PR 378 (`dcac521`) ; refaire les recherches.
- Une seule PR, en brouillon, un commit par point. À faire avant les lots 2 et 3 du dépistage.

## 1. Règle

Le profil ne dit jamais le contraire de ce que montre un autre onglet. **Aucune note, aucun indice enregistré, aucune inscription ne change.** Un seul classement RàI change : la fausse « Non-participation » (point 1).

## 2. Les sept corrections

Pratique « Par standards » = type `cibles` dans le code. Piège : le type `standards` s'affiche « Hybride ».

| N° | Famille | Constat (vu dans la démo) | Correction | Où |
|---|---|---|---|---|
| 1 | Alternative | Présences saisies et une seule production évaluée dans le groupe : neuf élèves sur dix en « Non-participation », dont un à 95 % | Au moins une inscription de niveau non annulée, dans l'ensemble de cibles de la pratique, écarte la « Non-participation » : l'élève passe « En attente », avec le texte C1. Sans inscription : inchangé. | `profil-etudiant-calculs.js` : `_seLitEnNonParticipation`, `_descriptionEnAttente`, `_cibleSansCopie` ; `tableau-bord-apercu.js` ≈ l. 3069 : l'alerte nommée a son propre filtre, à aligner |
| 2 | Alternative | « Non remis » pour une production dont un niveau est inscrit à une cible | Texte C2 dans la colonne « Note ». Production sans inscription : inchangée. | `profil-etudiant-sections-affichage.js` : `_construireLigneProductionNonRemise`, `_celluleNoteProfil` ; `estInscritePourLaProduction` (`inscriptions-cibles.js`) |
| 3 | Alternative | Performance « — » (Engagement ACP, Accompagnement) alors que « Cibles » affiche 77,5 % ; « portfolio actuel (4 meilleures…) » | Écrire la note que montre « Cibles », avec le texte C3. Note non constructible : « — ». Affichage seulement. | `genererSectionMobilisationEngagement`, `_genererTexteMethodePerformanceMobilisation`, `genererSectionAccompagnement` |
| 4 | Alternative | Rapport : « Complétion : 0 % (0 remises / 0 productions) », aucune cible | Total de 0 : « Complétion : — ». Sous la note, une ligne par cible avec son niveau retenu (C4). | `profil-etudiant-rapport.js` : `genererRapportAPI` |
| 5 | Hybride | « Calculée sur les 3 meilleurs artefacts » ; la pratique en retient 6 | Lire la méthode et le nombre là où la carte de la note les lit. Cause : `config.nombreARetenir \|\| 3`, lu dans `modalitesEvaluation`. | ≈ l. 1193 ; `_lireNotePourPanneauHabiletes` donne déjà le compte |
| 6 | Hybride, alternative | Jetons « 0 / 2 » : le 2 est fixe | Un compte par sorte, selon la pratique (C5). | `QUOTA_JETONS_AFFICHE_DEFAUT` ; `obtenirStatutJetonsEtudiant` rend `utilises` et `total` par type |
| 7 | Cumulative | « ÷ 93.36000000000001 » | Arrondir l'affichage du diviseur et des poids, avec la virgule. | `_genererNoteSessionSommative` |

**Piège du point 3.** Ne pas modifier `noteDuCoursAffichee` : le classement RàI la lit. La faire répondre en alternative donnerait des niveaux 2 et 3 dès maintenant, ce qui appartient au lot 3.

**Piège du point 6.** Le quota fixe est une question ouverte au BACKLOG (#436). Additionner les sortes donnerait un total qui n'a pas de sens pour l'enseignant·e ; d'où un compte par sorte. Une sorte non offerte ne paraît pas.

## 3. Textes de départ (à valider à l'écran)

| N° | Où | Texte |
|---|---|---|
| C1 | Carte RàI, en attente | Des niveaux sont inscrits aux cibles. La RàI ne les lit pas encore. |
| C2 | Productions, colonne « Note » | Niveau inscrit |
| C3 | Sous la performance | Moyenne pondérée des niveaux retenus aux cibles |
| C4 | Rapport | La lecture analytique : 3 · Acquis |
| C5 | Jetons | Délai : 0 / 2 · Reprise : 0 / 2 · Reprise ciblée : 0 / 2 |

## 4. Suppositions

- S1. Une inscription tirée d'une observation ou d'une conversation écarte aussi la « Non-participation » : l'élève a laissé une trace.
- S2. Au point 2, le niveau lui-même n'est pas répété dans « Productions » : une production peut toucher plusieurs cibles.
- S3. Au point 4, une cible sans niveau s'écrit « en attente », comme dans « Cibles ».

## 5. Hors du lot

- Phrase « il pourrait être pertinent de rencontrer l'étudiant·e » (contraire au principe de ne rien prescrire), ordre et noms des onglets, mots « portfolio » et « maîtrise de standards » en hybride : lot 2.
- Lecture des cibles par la RàI : lot 3. Le texte C1 partira alors.
- Complétion en alternative (« 0 / 0 » dans Engagement ACP) : ce qui compte comme remis y reste à décider.

## 6. Vérification

- Avant de coder, reproduire chaque constat dans la démo ; les deux essais du dossier de la revue servent de départ.
- Vitest : un essai par point, qui rougit sans la correction. Point 1 : inscription annulée, inscription d'un autre ensemble, élève sans inscription, production diagnostique.
- Témoin : notes, indices et niveaux RàI des groupes hybride et cumulatif identiques avant et après ; notes du groupe « Par standards » identiques.
- Playwright (Chromium et WebKit du nuage), captures avant et après dans `/mnt/project-files/depistage/corrections/`.
- Rouge attendu : la sentinelle de l'anti-cache, jusqu'au changement de version.
- Données fictives seulement (dépôt public). Fiche au BACKLOG au premier numéro libre.

## 7. À remettre à Grégoire

La PR en brouillon, les captures, puis C1 à C5 et S1 à S3, numérotés, en un seul message.
