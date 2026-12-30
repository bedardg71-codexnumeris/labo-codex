# Consigne : la RàI lit les cibles en alternative (dépistage, lot 3)

- **État** : consigne écrite le 29 déc. 2026. **Codage PAS approuvé** par Grégoire. Fusion et mise en ligne : PAS approuvées.
- **Cadrage** : https://claude.ai/artifact/JJ82eUh8Mkrt7z2Fc996wr. Mémoire : `/channel_private/profil-revue-par-famille.md`, `/channel_private/depistage-selon-la-pratique.md`.
- **Version visée** : 1.315. **Base** : la branche du lot 2 (profil selon la famille), elle-même sur les corrections du profil et le lot 1.
- Une PR en brouillon, un commit par point. Lignes lues sur `dcac521` (1.312.0) : refaire les recherches.

## 1. Règles

- Alternative = « Par standards » = type `cibles` (`_configurationParStandards()`). Piège : le type `standards` s'affiche « Hybride ».
- **Cumulative et hybride : aucun niveau RàI ne change.** **Aucune note ne change, dans aucune famille.**
- La RàI reste une option de l'enseignant·e. Elle décrit ; elle ne dit pas quoi faire.
- Vocabulaire (Grégoire, 21 h 59) : « cible essentielle », jamais « cible fondamentale ».
- Ne pas employer « bloqué » ni « en retard » ; aucune date où une cible devrait être atteinte.

## 2. La règle en alternative (acceptée par Grégoire, 29 déc.)

**La note lue.** La note du cours tirée des cibles (`NoteCibles.lireEleve`). Si elle est « en attente », la note provisoire (`provisoire.note`), à partir de **trois cibles évaluées**, ou de toutes s'il y en a moins de trois (21 h 37). Avant : pas de note pour la RàI.

**La difficulté persistante sur une cible.** Parmi ses trois dernières inscriptions qui portent un niveau et ne sont pas annulées, au moins deux sont sous le seuil minimal de réussite, à deux dates différentes. On lit l'historique, pas le niveau retenu : avec la règle « meilleur », une baisse récente serait invisible.

| Situation | Niveau |
|---|---|
| Note sous le seuil minimal ET difficulté persistante sur une **cible essentielle** | 3 |
| Note sous le seuil minimal, sans ce qui précède | 2 |
| Difficulté persistante sur une cible, essentielle ou non, note au-dessus du seuil ou pas encore lue | 2 |
| Note au seuil minimal ou au-dessus, aucune difficulté persistante | 1 |
| Ni note lue ni difficulté persistante | En attente |

- Aucune cible cochée « essentielle » : toutes comptent comme essentielles (22 h 00). Même esprit que « sans étiquette SOLO, tous les critères sont de fondation ».
- Le signalement de la production diagnostique et la « Non-participation » gardent leurs règles et leur niveau.

## 3. Ce qui change

### 1. La case « Cible essentielle » (acceptée, 22 h 00)

- `cible.essentielle`, booléen, écrit SEULEMENT quand il est vrai, comme `niveauRetenu` et `jumelleId` : la forme des cibles existantes ne change pas.
- Où : `normaliserCible` (`ensembles-cibles.js`), qui supprime tout champ inconnu ; `editeur-cibles.js` (case à côté de « Cible terminale », lecture ≈ l. 311 à 325).
- Montrer l'étiquette aux mêmes endroits que « terminale » : fiche de la pratique, `tableau-cibles.js`, `profil-cibles.js`, récapitulatif de l'assistant (`wizard-pratique-v2.js`), `construction-attributs.js`.
- Vue simple : ne pas ajouter la case ; la garder intacte à l'enregistrement, comme « terminale » ; ajouter « essentielles » à la phrase `ciblesEtendue`.
- Vérifier la copie d'une pratique, l'export et l'import, la reprise d'un trimestre à l'autre : la case survit.
- Ne pas confondre avec `critere.essentiel`, qui existe déjà et ne change pas.
- Deux cibles jumelées (trimestre et finale) gardent chacune leur case.

### 2. Le seuil lu

En alternative, le seuil minimal et le seuil de maîtrise viennent de **l'échelle de la pratique** (`configuration.echelleId`), pas de l'échelle des copies (`_echelleDeLaPerformance`, qui rend « aucune-copie » dans la démo). Sans seuil minimal dans l'échelle : la note de passage, comme ailleurs. Une inscription se compare alors par la valeur de son niveau.

Écrire ce choix à UN endroit, lu par la carte, la liste et l'Aperçu. Mesurer qui d'autre lit `reperesPerformance()` : ses couleurs changeraient en alternative. Si l'effet dépasse la RàI, le dire au rapport avant d'élargir.

### 3. Le classement

- Où : `determinerNiveauRaiPedagogique` et ses pièces (`_lireLesCopiesDuDepistage`, `_seLitEnNonParticipation`, `noteDuCoursAffichee`, `_besoinDesCopies`, `_descriptionEnAttente`), `profil-etudiant-calculs.js`.
- `classerNiveauAuCritere` est pure et peut rester : lui passer la note lue, `persistante` et `fondationEnDifficulte` = persistante sur une cible essentielle.
- **Une seule branche** en tête : en alternative, les pièces viennent des cibles ; ailleurs, le chemin actuel, intact.
- La lecture de la classe se fait une fois par lot (`jetonCacheLecture`), pas une fois par élève.
- Le pattern : « Difficulté persistante » si une cible l'est ; sinon « Difficulté émergente », « Défi spécifique » ou « Stable » selon la règle actuelle, avec la note lue et les défis par cible. La RàI nomme la cible en cause.
- `determinerCibleIntervention` et `_cibleSansCopie` suivent la même lecture : même palier que la carte, et le nom de la cible au lieu du suivi des critères de fondation.

### 4. La « Non-participation »

- Il faut maintenant ni production évaluée ni niveau inscrit. La correction du lot précédent l'écarte déjà ; ici, l'élève reçoit un vrai niveau, donc le texte C1 (« La RàI ne les lit pas encore ») **disparaît**.
- `depistagePeutJugerLaNonParticipation` : en alternative, un niveau de cible tiré d'une production vaut une production évaluée (même règle que la complétion, lot 2). Un travail dû reste exigé.
- Aligner l'alerte nommée de l'Aperçu (`tableau-bord-apercu.js`, ≈ l. 3069), qui a son propre filtre.

### 5. Les écrans qui lisent le niveau

Carte RàI du profil, Suivi › Liste, Aperçu (barres et phrase « hors des pourcentages »), réglage des seuils (« ce que tes seuils donnent », sensibilité à plus ou moins 5), interventions, accueil, parcours « Lire ta classe », captures (`snapshots.js` ≈ l. 718). Tous passent par la même fonction : vérifier qu'aucun ne recompose la règle. Les captures déjà prises ne changent pas.

La RàI ne doit pas s'afficher différemment entre le profil et la liste pour un même élève : un essai le vérifie.

## 4. Mesure déjà faite

`/mnt/project-files/depistage/lot-3/` : `mesure-rai-cibles-demo.txt` et l'essai qui la produit. Simulation, hors du code de l'application, sur les dix élèves fictifs de la démo.

- Aujourd'hui : dix « En attente ». Avec la règle : sept au niveau 1, trois au niveau 2 (notes 55 ; 42,5 ; 53,8 ; ligne à 60, la note de passage, car l'échelle n'a pas de seuil).
- Dès une cible, trois élèves seraient au niveau 2 fin septembre. À partir de trois : tous « En attente » jusqu'au 31 octobre.
- **Non mesuré** : la difficulté persistante et le niveau 3. La démo n'a qu'une inscription par cible. Fixtures fictives dans les essais ; le lot 6 l'ajoutera à la démo.

Refaire le tableau avec le vrai code et le mettre au rapport.

## 5. Textes de départ (à montrer d'un coup, numérotés, à la fin du codage)

| N° | Où | Texte |
|---|---|---|
| R1 | Case de l'éditeur | Cible essentielle |
| R2 | Aide de la case | La RàI atteint le niveau 3 quand la note est sous le seuil minimal de réussite et qu'une cible essentielle est en difficulté persistante. Sans cible cochée, toutes comptent. |
| R3 | Niveau 3 | Note du cours à ce jour sous le seuil minimal de réussite, avec une difficulté persistante sur une cible essentielle : La rédaction. |
| R4 | Niveau 2, persistante | Note du cours à ce jour au seuil minimal de réussite ou au-dessus. La rédaction : deux des trois derniers niveaux sous ce seuil. |
| R5 | Niveau 2, avant la note | La rédaction : deux des trois derniers niveaux sous le seuil minimal de réussite. La note se lit à partir de trois cibles évaluées. |
| R6 | En attente, avec des niveaux | La RàI lit la note à partir de trois cibles évaluées : 2 sur 3. |
| R7 | En attente, sans rien | Aucun niveau inscrit aux cibles. |
| R8 | Non-participation | Présent·e en classe, mais aucune production remise et aucun niveau inscrit aux cibles. |
| R9 | Niveau 3, aucune cible cochée | Comme R3, sans le mot « essentielle ». |

Si la note lue est provisoire, le dire à côté (« note provisoire, 4 cibles sur 5 »), avec les mots de l'onglet « Cibles ».

## 6. Suppositions

- S1. Une observation ou une conversation qui porte un niveau compte comme une production : c'est une inscription. Une remarque sans niveau ne compte pas.
- S2. Deux inscriptions le même jour sont un seul moment.
- S3. Avec seulement deux niveaux inscrits, tous deux sous le seuil à deux dates, la difficulté est persistante (« deux des trois derniers » est déjà atteint).
- S4. En alternative, la note d'une production évaluée par grille n'entre plus dans la RàI : seules les cibles comptent, comme pour la note du cours. Un élève qui n'a que de telles évaluations est « En attente », pas en « Non-participation ».
- S5. Une cible au niveau « sans donnée » inscrit n'est ni évaluée ni sous le seuil, comme pour la note.
- S6. L'étiquette « Difficulté persistante » reste, à revoir à l'usage.
- S7. Avec un second seuil allumé, la RàI lit la note déjà plafonnée, celle que l'écran montre.

## 7. Hors du lot

Constats (lot 4), moyenne du groupe (lot 5), groupes de démo (lot 6). Le suivi par critères de fondation (IPB) garde ses règles dans les autres familles. La phrase « Suivi régulier en classe » du niveau 1 n'a pas été abordée avec Grégoire : la signaler, ne pas la changer.

## 8. Vérification

- Vitest, un essai par ligne du tableau du § 2, qui rougit sans le changement ; puis : deux cibles évaluées, trois, un ensemble de deux cibles ; persistante sur une cible non essentielle ; aucune cible cochée ; inscription annulée ; même jour ; autre ensemble ; règle « meilleur » avec baisse récente ; échelle sans seuil ; double seuil.
- Témoin : niveau, motif et pattern de chaque élève, identiques avant et après en cumulative et en hybride ; notes identiques partout.
- Aller-retour d'une cible essentielle : éditeur, vue simple, export, import, copie.
- Playwright, Chromium et WebKit du nuage. Captures dans `/mnt/project-files/depistage/lot-3/`.
- Données fictives seulement (dépôt public). Aucun emoji. `navigation.js` et `config.js` : ne pas y toucher sans accord. Fiche au BACKLOG au premier numéro libre.
- Non joués par le nuage : iPad, Safari du Mac, données réelles.
