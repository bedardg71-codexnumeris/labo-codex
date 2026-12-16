# Textes du lot C des traces (1.278) : VALIDÉS par Grégoire le 16 déc. 2026, 12 h 20 (Toronto)

> « c'est validé », en bloc, sur la liste présentée en un seul lot : C-T1 à C-T26, C-P1, C-A1 à C-A4 et la ligne des Nouvelles. C-P1 et C-A1 à C-A4 sont appliqués (bulle 6 de « Je regarde », `index.html`). C-A5 : rédigé puis validé par Grégoire à 12 h 33 (deux paragraphes de « Configurer la grille de critères pour le dépistage »), appliqué dans `index.html`. Après la décision « voie 2 » (13 h 09) : le réglage est retiré, donc la dernière phrase de C-A5 devient « L'indice de persistance (IPB) lit encore les critères de cette grille : il compare leur score au seuil de maîtrise de ton échelle. », l'Aide de l'IPB dit « sous le seuil de maîtrise de ton échelle », et le bouton devient « Remettre les valeurs par défaut (3 · 10 · 5) ». Ces trois retouches découlent de la décision ; elles n'ont pas été relues une à une. La ligne des Nouvelles attend l'assemblage (`changelog-data.js`).

16 décembre 2026. Branche `lot/traces-lot-c-1.278`. Tous les mots neufs de l'onglet « Forces et défis » vivent dans `MOTS` (`js/profil-forces-defis.js`) : une retouche ici se fait à un seul endroit. Captures : `/mnt/project-files/traces-1.278/`.

Aucun de ces textes n'est lu par un·e étudiant·e : l'onglet est dans le profil, côté enseignant·e.

## 1. L'onglet « Forces et défis » (dans le code, à valider)

| N° | Où | Texte proposé |
|---|---|---|
| C-T1 | Titre, pratiques par critères | Forces et défis parmi les critères |
| C-T2 | Titre, « Par standards » | Forces et défis parmi les cibles |
| C-T3 | Marque à côté du titre | À l’essai |
| C-T4 | Phrase de la règle, critères | Chaque critère est classé par son dernier niveau, lu dans l’échelle de la copie : force au seuil de maîtrise ou au-dessus, défi sous le seuil minimal de réussite, en progression entre les deux. |
| C-T5 | Phrase de la règle, cibles | Chaque cible est classée par son niveau retenu, lu dans l’échelle de la pratique : force au seuil de maîtrise ou au-dessus, défi sous le seuil minimal de réussite, en progression entre les deux. |
| C-T6 | Titre de liste | Forces |
| C-T7 | Titre de liste | En progression |
| C-T8 | Titre de liste | Défis |
| C-T9 | Titre de la liste repliée | Sans repère |
| C-T10 | Liste vide | Rien ici pour l’instant. |
| C-T11 | Colonne | Critère |
| C-T12 | Colonne (« Par standards ») | Cible |
| C-T13 | Colonne | Dernier niveau |
| C-T14 | Colonne (« Par standards ») | Niveau retenu |
| C-T15 | Colonne | Dernière trace |
| C-T16 | Colonne | Traces |
| C-T17 | Colonne de « Sans repère » | Pourquoi |
| C-T18 | Raison | Aucun niveau lu pour l’instant. |
| C-T19 | Raison | L’échelle n’a pas ses deux seuils (seuil minimal de réussite et seuil de maîtrise). |
| C-T20 | Raison | Le niveau inscrit n’existe pas dans l’échelle. |
| C-T21 | Raison | L’échelle est introuvable. |
| C-T22 | Mention à côté d'un critère réglé « Aucun » | (non lu par le dépistage : complexité SOLO « Aucun ») |
| C-T23 | Cours sans critère | Ce cours n’a encore aucun critère : aucune de ses productions n’a de grille. |
| C-T24 | Pratique sans cible | La pratique de ce groupe n’a encore aucune cible. |
| C-T25 | Aucune copie évaluée | Aucun niveau lu pour l’instant : le classement viendra avec la première évaluation. |
| C-T26 | Compte des traces | « 8 copies, 1 observation, 1 conversation » ; « 1 copie » ; « aucune trace » |

Les noms de niveaux affichés (« Maîtrisé », « Incomplet ou insuffisant ») viennent de l'échelle de l'enseignant·e, pas du code.

## 1 bis. Deux bulles de parcours que la nouvelle règle rend fausses : PROPOSÉES, PAS APPLIQUÉES

Ces deux phrases sont des textes que tu as validés (le banc `sentinelle-parcours-lire-ta-classe-2026-11-22` compare la première à sa consigne). Je ne les ai pas changées. Tant qu'elles restent, elles disent faux sur la démo.

| N° | Où | Texte actuel | Ce qui se passe maintenant | Proposition |
|---|---|---|---|---|
| C-P1 | « Je regarde » (`js/parcours-lire-ta-classe.js`), bulle 6 après « Remplir » | « Critères ciblés » : la fiche cochait les quatre critères ; l'exemple ne garde que la rigueur. On n'agit pas sur tout à la fois. | La fiche coche trois critères (Rigueur, Plausibilité, Nuance, à « I »). Structure, à « D », est « en progression ». | « Critères ciblés » : la fiche cochait les trois critères en défi ; l'exemple ne garde que la rigueur. On n'agit pas sur tout à la fois. Ou : noter Structure à « I » dans l'exemple (décision du 15 nov.). |
| C-P2 | « Découvrir » (`js/parcours-decouvrir.js`), étape 4 | Son défi principal : la nuance, l'un des critères sur lesquels ses productions ont été évaluées (l'application peut le nommer parce qu'elle garde ses résultats d'une production à l'autre) | Loyal (DEMO015) n'a plus de défi : ses quatre critères sont à « D » sur sa dernière copie. La carte RàI ne rend plus la ligne « Défi principal ». | RÉGLÉ le 16 déc. (Grégoire, 11 h 25) : la dernière copie de Loyal est changée dans la démo (Nuance à « I », Rigueur et Plausibilité à « M » pour qu'il reste au niveau 2). La phrase reste telle quelle. |

## 2. Retouches de l'Aide : PROPOSÉES, PAS APPLIQUÉES

L'Aide décrit encore l'ancienne règle (moyenne du critère sous le « Seuil de défi spécifique »). Rien n'est modifié dans `index.html` : la consigne (C6) demande ta validation d'abord. Tant que ces retouches ne sont pas faites, l'Aide dit faux sur ces cinq passages.

| N° | Passage (`index.html`) | Texte actuel | Texte proposé |
|---|---|---|---|
| C-A1 | l. 7355, patterns | **Défi spécifique** : la performance atteint le seuil de maîtrise de ton échelle, mais un critère surveillé reste, en moyenne, sous le seuil de défi. | **Défi spécifique** : la performance atteint le seuil de maîtrise de ton échelle, mais le dernier niveau d'un critère surveillé est sous le seuil minimal de réussite. |
| C-A2 | l. 7356, patterns | **Difficulté émergente** : la performance est sous le seuil de maîtrise et un critère surveillé reste, en moyenne, sous le seuil de défi. | **Difficulté émergente** : la performance est sous le seuil de maîtrise et le dernier niveau d'un critère surveillé est sous le seuil minimal de réussite. |
| C-A3 | l. 10939, profil | […] Un critère est un défi sous le « Seuil de défi spécifique » (au départ, le seuil de maîtrise de ton échelle, réglable dans Labo → Observation). | […] « Forces et défis » (à l'essai) classe chaque critère du cours par son dernier niveau : force au seuil de maîtrise de l'échelle ou au-dessus, défi sous le seuil minimal de réussite, en progression entre les deux. Sans ces deux seuils, le critère est « sans repère ». En « Par standards », ce sont les cibles qui sont classées. |
| C-A4 | l. 11025, RàI | […] un critère est un défi sous le « Seuil de défi spécifique » (au départ, le seuil de maîtrise de ton échelle). | […] un critère est un défi quand son dernier niveau est sous le seuil minimal de réussite de l'échelle. |
| C-A5 | l. 11178, grille de dépistage | Il rapproche chaque critère d'une évaluation d'un critère de cette grille par son nom, égal ou qui commence de même […]. Un critère sous le « Seuil de défi spécifique » […] la pondération ne départage que deux critères de même score. | À réécrire avec toi : la grille de référence ne sert plus à « Forces et défis » ni au défi de la carte RàI (ils lisent tous les critères du cours). Elle sert encore au suivi des fondations (IPB), où le « Seuil de défi spécifique » reste lu. |

## 3. Ligne de Nouvelles PROPOSÉE (pas dans `changelog-data.js`)

> Profil : l'onglet « Forces et défis » change, à l'essai. Il classe chaque critère du cours (chaque cible en « Par standards ») par son dernier niveau : force au seuil de maîtrise, défi sous le seuil minimal de réussite, en progression entre les deux. Le dépistage RàI et le formulaire d'intervention lisent le même classement. Les barres de moyennes par critère sont retirées.
