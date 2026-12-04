# Orthopédagogie, lot 3 : les textes du parcours « Ouvrir ton service d’orthopédagogie » (2 déc. 2026)

**Tous ces textes sont PROPOSÉS.** Seule l'orthopédagogue les lit : aucun ne s'imprime, aucun ne va à un·e élève.
Corrige par le numéro de la bulle et la lettre de la ligne (« 6 c : … »).

Où ils vivent : `js/orthopedagogie/parcours-orthopedagogie.js` (les dix bulles, `ETAPES` ; les deux entrées, `mots()`).
Les libellés de boutons cités entre guillemets ne sont pas recopiés dans ce fichier-là : la bulle les lit à l'écran ou
dans `VueOrthopedagogie.MOTS`, mot pour mot.

Dans chaque bulle : la ligne « lieu » dit où l'on est et à quoi sert la section ; les lignes « note » expliquent, sans
marque ; les lignes « geste » sont les seules marquées. La confirmation paraît en petit au-dessus du titre, et seulement
si le geste vient d'être fait dans ce passage.

**Retouches du 3 déc. 2026**, après ton essai sur l'iPad : les textes changés portent « ↻ 3 déc. » et leur nouvelle
version. Ceux que tu as décidés sont posés mot pour mot (1 c, et les quatre exemples : 6 e, 6 f, 7 d, 8 e). Les bulles
3, 7 et 8 se lisent maintenant en deux temps, comme la 6 : la notion et le bouton qui ouvre le formulaire, puis les
champs. Dans chaque bulle, le geste en gras est celui à faire maintenant.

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
   *sur l'écran qui crée le service, au-dessus de ses trois choses*
D. **Commencer le parcours**  
   *le bouton de C*

## En tête de chaque bulle (textes du moteur, réemployés)

- « Ouvrir ton service d’orthopédagogie · Nous faisons » : le nom du parcours et son temps. Aucun numéro.
- « Tu peux déplacer cette bulle par sa poignée et faire défiler la page pour mieux voir. » : à la première bulle.
- « 3 sur 10 » : le rang. « Plus tard » : la sortie, sauf à la dernière bulle.

## La relecture d'une étape (4 déc., après ton second essai)

Quand on choisit une étape déjà passée dans la liste (« 5 sur 10 »), sa bulle se relit. Trois textes neufs, proposés :

R1. **Revenir à l'étape en cours**  
   *le seul bouton d'une bulle relue ; « Plus tard » reste dessous*
R2. **Tu relis cette étape : rien n'est à refaire.**  
   *la première phrase d'une bulle relue ; la phrase du lieu (« Tu es à l'onglet… ») la suit quand sa section est à l'écran, et s'efface sinon*

Dans une bulle relue : les notes sont les mêmes, chaque geste porte son crochet, « Clique sur « Continuer » » (bulles 1
et 4) n'y est pas, la confirmation (« C'est fait : … ») non plus. Une bulle en deux temps (3, 6, 7, 8) montre ses deux
temps à la suite. Aucun mot des dix bulles ne change.

## Les dix bulles

### 1. Ton service — écran qui crée le service (ou la vue, si le service existe)

- a. objectif : À la fin de ce parcours, tu seras en mesure d'ouvrir le dossier d'un·e élève, d'y inscrire une intervention, une séance et une observation, puis de le relire.
- b. lieu : Tu es à l'écran qui crée ton service d’orthopédagogie.  
  *service déjà créé : « Tu es dans ta vue d’orthopédagogie. » ; plusieurs services : « Tu es à l'écran qui liste tes services. »*
- c. note, **↻ 3 déc. (ton texte)** : Un service réunit les élèves que tu suis. Leurs dossiers y restent d'un trimestre à l'autre.
- d. note, service déjà créé seulement : Le tien existe déjà : le parcours reprend à ce qui reste à faire.
- e. geste : Clique sur « Continuer »
- bouton : Continuer

### 2. Trois choses — écran qui crée le service  **↻ 3 déc. : le titre (il disait « Trois questions »)**

- a. lieu, **↻ 3 déc.** : Tu es toujours à l'écran qui crée ton service. Donne les trois choses qu'il demande.  
  *l'écran dit : « l'application a besoin de trois choses »*
- b. geste : Donne le début et la fin de ton trimestre  
  *absent si l'application connaît déjà le trimestre*
- c. geste : Écris le nom de ton service
- d. geste : Écris tes élèves, une ligne par élève
- e. geste : Clique sur « Créer mon service d’orthopédagogie »
- *plusieurs services, aucun actif : « Tu es à l'écran qui liste tes services. » puis « Clique sur « Ouvrir la vue d’orthopédagogie », à la ligne du service à ouvrir »*
- *c et d sont des champs libres sans exemple : tu en as donné quatre, aucun pour ces deux-là, et je n'en ai pas inventé.*

### 3. Un processus — onglet « Processus et échelle », section « Processus »

- confirmation : C'est fait : ton service est créé.
- a. lieu : Tu es à l'onglet « Processus et échelle », dans la section « Processus » : c'est là que tu dis ce que tu suivras chez tes élèves.
- b. note : Un processus est ce que tu suis chez l'élève au fil du temps, par exemple « Réviser son texte ».
- c. geste : Clique sur « Ajouter un processus »
- *le formulaire ouvert, les lignes b et c laissent la place à :*
- d. geste, **↻ 3 déc.** : Écris le nom du processus, par exemple « Réviser son texte »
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
- *le formulaire ouvert, les lignes a à d laissent la place à :*
- a'. lieu, **↻ 3 déc.** : Tu es dans le formulaire « Nouvelle intervention ».
- e. geste, **↻ 3 déc. (ton exemple)** : Écris le nom de l'intervention, par exemple « Relecture ciblée des accords »
- f. geste, **↻ 3 déc. (ton exemple)** : Écris le besoin auquel elle répond, par exemple « Repérer ses erreurs d'accord sans aide »
- g. geste : Clique sur « Ajouter l'intervention »
- *dossier sans épisode en cours : « Un épisode de service est une période où tu suis l'élève. Ce dossier n'en a aucun en cours. », « Clique sur « Ouvrir un nouvel épisode » », « Clique sur « Ouvrir l'épisode » »*

### 7. Une séance — même section

- confirmation : C'est fait : l'intervention est ajoutée.
- a. lieu : Tu es toujours dans la section « Épisode de service en cours ».
- b. note, **↻ 3 déc.** : Une séance est un moment de travail avec l'élève.
- c. geste : Clique sur « Inscrire une séance »
- *le formulaire ouvert, les lignes a à c laissent la place à :*
- a'. lieu, **↻ 3 déc.** : Tu es dans le formulaire « Nouvelle séance ».
- b'. note, **↻ 3 déc.** : La date d'aujourd'hui est proposée.
- d. geste : Choisis ton intervention dans le menu « Intervention »
- e. geste, **↻ 3 déc. (ton exemple)** : Écris ce qui s'est fait, par exemple « Appliquer des stratégies de relecture ciblée sur un paragraphe »  
  *« en quelques mots » est parti : l'écran le dit déjà sous le champ (« Quelques mots suffisent. »)*
- f. geste : Clique sur « Inscrire la séance »

### 8. Une observation — la séance qui vient d'être inscrite

- confirmation : C'est fait : la séance est inscrite.
- a. lieu : Tu es devant la séance, dans le même épisode de service.
- b. note : Une observation dit ce que tu as vu chez l'élève pendant la séance.
- c. geste : Clique sur « Inscrire une observation dans cette séance »
- *le formulaire ouvert, les lignes a à c laissent la place à :*
- a'. lieu, **↻ 3 déc.** : Tu es dans le formulaire « Nouvelle observation ».
- d. geste : Choisis un processus
- e. geste : Choisis le niveau que tu observes
- f. note, **↻ 3 déc. (ton exemple)** : Tu peux écrire une remarque, par exemple « Identifie mieux les verbes ».  
  *elle remplace « La remarque peut attendre. » ; la remarque reste facultative, la ligne n'est pas un geste*
- g. geste : Clique sur « Inscrire l'observation »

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
