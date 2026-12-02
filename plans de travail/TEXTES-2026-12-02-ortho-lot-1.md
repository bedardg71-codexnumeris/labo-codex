# Orthopédagogie, lot 1 : les textes de la vue (2 déc. 2026)

**Tous ces textes sont PROPOSÉS.** Ils sont posés dans le code pour que tu les lises sur l'aperçu, à leur place. Seul·e
l'intervenant·e les lit : aucun ne s'imprime, aucun ne va à un·e élève. Corrige par le numéro (« 17 : … »).

Ce qui est à toi et que j'ai employé tel quel : « dossier », « épisode de service », « intervention », « séance »,
« processus », « besoin ». Jamais « leçon », « rencontre » (pour l'unité), « séquence » ni « juger ». « Intervention » et
« besoin » ne paraissent pas encore à l'écran : ce lot n'offre que le dossier et la séance.

Les mots « Orthopédagogie » et « orthopédagogue » ne sont écrits nulle part dans ce lot : ils viennent du point unique
(`js/mots-nature.js`). Une seule exception, que tu as autorisée : le libellé de `js/config.js`, ligne 80.

Où ils vivent : `js/orthopedagogie/vue-orthopedagogie.js` (`MOTS`, textes 1 à 76, le numéro est en commentaire à droite
de chaque texte), `js/orthopedagogie/hote-orthopedagogie.js` (77 à 82), `js/orthopedagogie/dossiers-service.js`
(`MOTIFS`, 83 à 98), puis cinq textes ailleurs (99 à 104).

Trois points où j'ai hésité, pour que tu saches où regarder d'abord :
- **8, « Relire le dossier »** : le bouton qui ouvre un dossier déjà ouvert. « Ouvrir » était pris par le texte 7.
- **22 et 47, « Remarque »** : le mot du mandat. L'observation sans niveau s'affiche « Remarque ».
- **57, « Aucun niveau ne devient une note. »** : dit une fois, sous l'échelle, pour qui connaît « Par standards ».

### Les deux onglets de la vue

1. Dossiers
2. Processus et échelle

### L’écran « Dossiers »

3. Un dossier par élève. Tu y inscris tes séances et tu y suis chaque processus.
4. Ce service n'a encore aucun·e élève. Ajoute-les dans la vue étendue, sous Cadre.
5. Dossiers ouverts
6. Élèves sans dossier
7. Ouvrir le dossier
8. Relire le dossier
9. Aucune séance · 1 séance · 3 séances  
    *selon le nombre ou la date*

### Le dossier d’un·e élève

10. Tous les dossiers
11. Dossier ouvert le 2 décembre 2026.  
    *selon le nombre ou la date*
12. Épisode de service en cours depuis le 2 décembre 2026.  
    *selon le nombre ou la date*
13. Aucun épisode de service en cours.
14. Inscrire une séance
15. Inscrire une observation
16. Processus
17. Aucun processus pour l'instant. Ajoute-les sous « Processus et échelle ».
18. Dernier niveau inscrit
19. Aucun niveau inscrit
20. le 2 décembre 2026  
    *selon le nombre ou la date*
21. 1 trace · 3 traces  
    *selon le nombre ou la date*
22. Remarque
23. Annulée
24. Annuler
25. Confirmer l'annulation
26. Garder
27. Séances et observations
28. Rien d'inscrit pour l'instant.
29. Séance du 2 décembre 2026  
    *selon le nombre ou la date*
30. Observation du 27 novembre 2026, sans séance  
    *selon le nombre ou la date*
31. Inscrire une observation dans cette séance
32. Aucune observation dans cette séance.

### Le formulaire « Nouvelle séance »

33. Nouvelle séance
34. Date
35. Ce qui s'est fait
36. Quelques mots suffisent.
37. Inscrire la séance
38. Fermer sans inscrire

### Le formulaire « Nouvelle observation »

39. Nouvelle observation
40. Dans la séance du 2 décembre 2026.  
    *selon le nombre ou la date*
41. Sans séance. Elle paraîtra à sa date dans le dossier.
42. Processus
43. Choisis un processus
44. Niveau
45. Aucun niveau, une simple remarque
46. Critères observés
47. Remarque
48. Inscrire l'observation

### « Processus et échelle » : les processus

49. Un processus est ce que tu suis d'une séance à l'autre. Ses critères sont facultatifs.
50. Ajouter un processus
51. Modifier
52. Nom du processus
53. Critères, un par ligne (facultatif)
54. Enregistrer le processus
55. Sans critère · 1 critère · 2 critères  
    *selon le nombre ou la date*

### « Processus et échelle » : l’échelle

56. Échelle du service
57. Une seule échelle pour tout le service. Donne à chaque niveau un code et un nom, du plus bas au plus haut. Aucun niveau ne devient une note.
58. Voici une échelle de départ. Change-la à ta guise, puis enregistre-la.
59. Code
60. Nom
61. Niveau 1  
    *selon le nombre ou la date*
62. Ajouter un niveau
63. Retirer
64. Enregistrer l'échelle

### Ce que l’écran répond

65. Dossier ouvert.
66. Séance inscrite.
67. Observation inscrite.
68. Observation annulée. Elle reste au dossier, barrée.
69. Processus enregistré.
70. Échelle enregistrée.
71. Rien n'a été enregistré. Réessaie.
72. Aucun service n'est actif.

### Divers

73. Dossier 1  
    *selon le nombre ou la date*
74. Élève sans nom
75. Vue étendue
76. DA

### Le menu de l’en-tête et la porte de Suivi (`js/orthopedagogie/hote-orthopedagogie.js`)

77. Vue d’orthopédagogie  
    *la ligne du menu, en vue étendue sur un service ; le nom de la vue suit le point unique (mots-nature.js)*
78. Tes dossiers et tes séances  
    *sous la ligne 77*
79. Toutes les fonctions  
    *sous « Vue étendue » (texte 75), dans le menu de la vue*
80. Tes dossiers sont dans la vue d’orthopédagogie.  
    *Suivi › Orthopédagogie, en vue étendue sur un service : la carte au-dessus des rencontres*
81. Tu y ouvres le dossier d’un·e élève, tu y inscris tes séances et tu y suis chaque processus. Les rencontres déjà tenues restent ici.  
    *sous le texte 80*
82. Ouvrir la vue d’orthopédagogie  
    *le bouton de cette carte*

### Les refus (`js/orthopedagogie/dossiers-service.js`)

83. Les dossiers enregistrés sur cet appareil sont illisibles : rien n'a été écrit, pour ne rien écraser.
84. Ces dossiers viennent d'une version plus récente de l'application : mets-la à jour avant d'écrire.
85. Aucun service n'est actif.
86. Ce dossier est introuvable.
87. Cet·te élève a déjà un dossier.
88. Écris le nom ou le prénom de l'élève.
89. La date n'est pas valide : choisis une date dans le calendrier.
90. Décris la séance en quelques mots.
91. Cette séance est introuvable.
92. Choisis un processus.
93. Donne un nom au processus.
94. Un processus porte déjà ce nom.
95. L'échelle a besoin d'au moins deux niveaux.
96. Chaque niveau a besoin d'un code et d'un nom.
97. Deux niveaux portent le code « 2 » : chaque code doit être unique.  
    *le code du niveau varie*
98. Le niveau « 2 » est déjà inscrit dans un dossier : tu peux changer son nom, pas le retirer ni changer son code.  
    *le code du niveau varie*

### Ailleurs dans l'application

99. un dossier d'orthopédagogie  
    *`js/correction-da.js` : la fin du refus « Ce DA porte déjà … : rien n'a été déplacé. », quand un autre dossier porte déjà le nouveau DA*
100. les dossiers de ton service d’orthopédagogie  
    *`js/codex.js` : le nom de la clé dans la fenêtre de fusion de deux codex ; « service d’orthopédagogie » vient du point unique*
101. Suivi › Orthopédagogie  
    *`js/codex.js` : où trouver ces dossiers, dans la même fenêtre ; aussi le chemin de la carte « Organiser tes rencontres » de l'accueil (`js/accueil.js`), qui disait « Suivi › Rencontres »*
102. Service d’orthopédagogie créé : … Ouvre un dossier pour commencer ; Cadre montre le service tel quel.  
    *`js/rencontres.js` : le mot qui suit la création du service, quand la vue s'est ouverte d'office. En vue étendue, la phrase d'avant reste : « Tes rencontres d'orthopédagogie se tiennent ici ; … »*
103. Orthopédagogie  
    *le titre de la page Suivi › Orthopédagogie (il disait « Rencontres (ortho.) »). Il répète maintenant le nom de son onglet : à toi de dire s'il doit rester visible. Posé par `js/rencontres.js` depuis le point unique*
104. Navigation : Suivi → Orthopédagogie, ou « Tu es orthopédagogue ? » sur la page d'accueil  
    *Aide, « Les rencontres d'un service d'orthopédagogie » : seule la ligne de navigation change (elle disait « Suivi → Rencontres »). Le reste de cette entrée, que tu as validé le 28 oct., n'est pas touché, et le fichier `TEXTES-2026-10-28` non plus*

## Ce que je n'ai PAS touché, et qui parle encore de « rencontres »

- La carte de l'accueil « Organiser tes rencontres » (son titre et sa description).
- La bulle de l'onglet (`nav-suivi-rencontres`) : « Tiens tes rencontres d’orthopédagogie, individuelles ou en sous-groupe… ».
- Le sous-titre de la page de Suivi : « Tiens tes rencontres individuelles ou en sous-groupe… ».
- Le corps de l'entrée d'Aide (deux paragraphes validés le 28 oct.).
- Les trois questions et la liste des rencontres.

Ces textes décrivent ce qui existe encore en vue étendue (les rencontres déjà tenues restent là). Ils ne disent rien des
dossiers. Les réécrire est à toi.
