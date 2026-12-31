# RAPPORT — 31 décembre 2026 — « Construire une note » pose les questions du parcours (brouillon)

Demandé par Grégoire le 31 déc. (12 h 54, « les questions soient les mêmes dans les deux et que les conséquences soient les mêmes
dans les deux » ; 13 h 07, « on ne doit rien coder en dur, évidemment. C'est l'utilisateur qui fait le choix des paramètres »).
Branche `lot/note-resume-et-jetons` (PR 417). Ni fusion, ni version, ni mise en ligne approuvées. Côté parcours : 1.320.

## Ce qui est fait

- `js/questions-pratique.js` : la SOURCE UNIQUE. Questions, choix, bornes, lecture d'une pratique et écriture des réponses, aux champs
  que l'assistant et la fiche emploient. `js/questions-pratique-ecran.js` les dessine dans la démarche.
- Nouvelle pratique : aucune réponse qui change la note n'est choisie d'avance ; « Il te reste à répondre : … » nomme ce qui manque
  et « Créer » attend.
- Questions ajoutées : production non recevable, travail non remis, évaluation à réussir (cumulative en points) ; production acceptable
  et seuils du suivi (Par spécifications) ; échelle, niveau « sans donnée », niveau qui compte et poids des cibles (Par standards) ;
  points ou niveaux et échelle (cumulative et hybride).
- Pratique existante : « Les autres règles de ta note » dit ce que le calcul fait déjà. Seule une réponse changée s'écrit.
- Par standards : échelle réglable tant qu'aucun niveau n'est inscrit ; énoncé, poids et cible terminale réglables avec les cibles.
- Jetons : réglables aussi en Par spécifications ; la durée d'un délai et le résultat qui compte après une reprise ne sont plus proposés.
  Les nouvelles pratiques écrivent leurs jetons dans `pratique.jetons`.
- Le résumé collé passe par les mêmes questions.

## Pour le parcours (1.320)

- L'assistant garde encore ses textes et ses valeurs de départ (100, 60 et 55, jetons 3 et 2). Tant qu'il les garde, un essai exige que
  les textes partagés restent égaux (`tests/unit/questions-pratique-2026-12-31.test.js`). À remplacer par `window.QuestionsPratique`.
- Par spécifications, l'assistant ne demande en fait ni échelle ni grille : la démarche non plus.
- Une note maximale de 0 est écrite telle quelle par la démarche ; l'assistant la remplace par 55 (`|| 55`).

## Vérifié, et pas vérifié

- Vitest : passage complet de 17 719 essais, cinq rouges corrigés puis rejoués verts avec les essais voisins (823 verts).
- Chromium : le banc neuf (quatre essais, dont une note plafonnée puis relevée par le changement de règle) et treize bancs voisins.
  Restent deux rouges connus de `vue-simple-modeles-actuels-epingles` : largeur de colonne et « ⌘Z », la référence étant celle du Mac.
- PAS éprouvés : Safari, l'iPad, un vrai trimestre.
