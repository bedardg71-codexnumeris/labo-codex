# Orthopédagogie, lot 3 : les textes du parcours « Ouvrir ton service d’orthopédagogie » (2 déc. 2026)

**Tous ces textes sont PROPOSÉS.** Seule l'orthopédagogue les lit : aucun ne s'imprime, aucun ne va à un·e élève.
Corrige par le numéro de la bulle et la lettre de la ligne (« 6 c : … »).

Où ils vivent : `js/orthopedagogie/parcours-orthopedagogie.js` (les dix bulles, `ETAPES` ; les deux entrées, `mots()`).
Les libellés de boutons cités entre guillemets ne sont pas recopiés dans ce fichier-là : la bulle les lit à l'écran ou
dans `VueOrthopedagogie.MOTS`, mot pour mot.

Dans chaque bulle : la ligne « lieu » dit où l'on est et à quoi sert la section ; les lignes « note » expliquent, sans
marque ; les lignes « geste » sont les seules marquées. La confirmation paraît en petit au-dessus du titre, et seulement
si le geste vient d'être fait dans ce passage.

Trois points où j'ai hésité :
- **Le nom du parcours** : « Ouvrir ton service d’orthopédagogie », celui du mandat. « service d’orthopédagogie » vient
  du point unique (`js/mots-nature.js`).
- **3 b** : « ce que tu suis chez l'élève au fil du temps ». Le texte 49 du lot 1 dit « d'une séance à l'autre », mais la
  séance n'est expliquée qu'à la bulle 7.
- **7 b** : « Une séance est un moment de travail avec l'élève. » J'ai évité « rencontre », que tu réserves.

## Les deux entrées

A. **Parcours guidé**  
   *la ligne du menu ☰, dans la vue d’orthopédagogie seulement*
B. **Ouvrir ton service d’orthopédagogie**  
   *sous la ligne A*
C. **C'est ta première fois ? Un parcours te guide pas à pas, de la création de ton service jusqu'à la relecture d'un dossier.**  
   *sur l'écran des trois questions, au-dessus d'elles*
D. **Commencer le parcours**  
   *le bouton de C*

## En tête de chaque bulle (textes du moteur, réemployés)

- « Ouvrir ton service d’orthopédagogie · Nous faisons » : le nom du parcours et son temps. Aucun numéro.
- « Tu peux déplacer cette bulle par sa poignée et faire défiler la page pour mieux voir. » : à la première bulle.
- « 3 sur 10 » : le rang. « Plus tard » : la sortie, sauf à la dernière bulle.

## Les dix bulles

### 1. Ton service — écran des trois questions (ou la vue, si le service existe)

- a. objectif : À la fin de ce parcours, tu seras en mesure d'ouvrir le dossier d'un·e élève, d'y inscrire une intervention, une séance et une observation, puis de le relire.
- b. lieu : Tu es à l'écran qui crée ton service d’orthopédagogie.  
  *service déjà créé : « Tu es dans ta vue d’orthopédagogie. » ; plusieurs services : « Tu es à l'écran qui liste tes services. »*
- c. note : Un service réunit les élèves que tu suis pendant un trimestre.
- d. note, service déjà créé seulement : Le tien existe déjà : le parcours reprend à ce qui reste à faire.
- e. geste : Clique sur « Continuer »
- bouton : Continuer

### 2. Trois questions — écran des trois questions

- a. lieu : Tu es toujours à l'écran qui crée ton service. Réponds à ses trois questions.
- b. geste : Donne le début et la fin de ton trimestre  
  *absent si l'application connaît déjà le trimestre*
- c. geste : Écris le nom de ton service
- d. geste : Écris tes élèves, une ligne par élève
- e. geste : Clique sur « Créer mon service d’orthopédagogie »
- *plusieurs services, aucun actif : « Tu es à l'écran qui liste tes services. » puis « Clique sur « Ouvrir la vue d’orthopédagogie », à la ligne de ton service »*

### 3. Un processus — onglet « Processus et échelle », section « Processus »

- confirmation : C'est fait : ton service est créé.
- a. lieu : Tu es à l'onglet « Processus et échelle », dans la section « Processus » : c'est là que tu dis ce que tu suivras chez tes élèves.
- b. note : Un processus est ce que tu suis chez l'élève au fil du temps, par exemple « Réviser son texte ».
- c. geste : Clique sur « Ajouter un processus »
- d. geste : Écris le nom du processus
- e. geste : Clique sur « Enregistrer le processus »
- f. note : Les critères peuvent attendre.

### 4. L'échelle — même onglet, section « Échelle du service »

- confirmation : C'est fait : ton processus est enregistré.
- a. lieu : Tu es dans la section « Échelle du service » : c'est là que se trouvent les niveaux.
- b. note : Un niveau dit où en est l'élève dans un processus, du plus bas au plus haut.
- c. note : L'application propose une échelle de départ. Tu pourras renommer ses niveaux ici, plus tard.
- d. note : Aucun niveau ne devient une note.
- e. geste : Clique sur « Continuer »
- bouton : Continuer

### 5. Un dossier — onglet « Dossiers », section « Élèves sans dossier »

- a. lieu : Tu es à l'onglet « Dossiers », dans la section « Élèves sans dossier » : c'est là que tu ouvres le dossier d'un·e élève.  
  *tous les élèves ont déjà un dossier : « …dans la section « Dossiers ouverts » : c'est là que tu retrouves chaque dossier. »*
- b. note : Un dossier garde tout ce que tu inscris pour un·e élève.
- c. geste : Clique sur « Ouvrir le dossier », à la ligne d'un·e élève  
  *ou « Relire le dossier », quand aucun·e élève n'est sans dossier*

### 6. Une intervention — le dossier, section « Épisode de service en cours »

- confirmation : C'est fait : le dossier est ouvert.
- a. lieu : Tu es dans le dossier, à la section « Épisode de service en cours » : c'est là que tu inscris ce que tu fais avec l'élève.
- b. note : Un épisode de service est une période où tu suis l'élève. Il s'est ouvert avec le dossier.
- c. note : Une intervention est ce que tu mets en place pour répondre à un besoin de l'élève.
- d. geste : Clique sur « Ajouter une intervention »
- *le formulaire ouvert, les lignes b à d laissent la place à :*
- e. geste : Écris le nom de l'intervention
- f. geste : Écris le besoin auquel elle répond
- g. geste : Clique sur « Ajouter l'intervention »
- *dossier sans épisode en cours : « Un épisode de service est une période où tu suis l'élève. Ce dossier n'en a aucun en cours. », « Clique sur « Ouvrir un nouvel épisode » », « Clique sur « Ouvrir l'épisode » »*

### 7. Une séance — même section

- confirmation : C'est fait : l'intervention est ajoutée.
- a. lieu : Tu es toujours dans la section « Épisode de service en cours ».
- b. note : Une séance est un moment de travail avec l'élève. La date d'aujourd'hui est proposée.
- c. geste : Clique sur « Inscrire une séance »
- d. geste : Choisis ton intervention dans le menu « Intervention »
- e. geste : Écris ce qui s'est fait, en quelques mots
- f. geste : Clique sur « Inscrire la séance »

### 8. Une observation — la séance qui vient d'être inscrite

- confirmation : C'est fait : la séance est inscrite.
- a. lieu : Tu es devant la séance, dans le même épisode de service.
- b. note : Une observation dit ce que tu as vu chez l'élève pendant la séance.
- c. geste : Clique sur « Inscrire une observation dans cette séance »
- d. geste : Choisis un processus
- e. geste : Choisis le niveau que tu observes
- f. geste : Clique sur « Inscrire l'observation »
- g. note : La remarque peut attendre.

### 9. Les traces — le dossier, section « Processus »

- confirmation : C'est fait : l'observation est inscrite.
- a. lieu : Tu es dans la section « Processus » : c'est là que tu lis où en est l'élève.
- b. note : Chaque processus montre le dernier niveau que tu as inscrit.
- c. note : Une trace est une observation gardée au dossier, avec sa date.
- d. geste : Clique sur « 1 trace »

### 10. Ton dossier, relu — le dossier entier

- confirmation : C'est fait : la trace est ouverte.
- a. Objectif atteint : tu es en mesure d'ouvrir le dossier d'un·e élève, d'y inscrire une intervention, une séance et une observation, puis de le relire.
- b. lieu : Tu es dans le dossier de l'élève. Fais défiler la page pour le relire de haut en bas.
- c. note : L'épisode de service montre ton intervention, sa séance et ton observation.
- d. note : Tout ce que tu inscriras s'ajoutera ici, à sa date.
- e. texte du moteur : Pour revoir une étape, clique sur « 10 sur 10 ».
- f. geste : Clique sur « Terminer »
- bouton : Terminer (le seul)

## Ce que ces textes ne respectent pas tout à fait

- **L'objectif (1 a) nomme le dossier, l'intervention, la séance et l'observation avant leur explication.** Chacune est
  expliquée à sa bulle (5, 6, 7, 8). Je n'ai pas trouvé d'objectif qui dise ce qu'on saura faire sans ces mots.
- **4 c, « plus tard »** : la bulle dit qu'on pourra renommer les niveaux, sans le faire faire. C'est une supposition de
  parcours (voir le rapport), pas une étape annoncée.
