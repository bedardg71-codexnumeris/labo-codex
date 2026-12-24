# Ce que le fichier sans nom garde de la pratique, et ce qui lui manque

24 décembre 2026. Relevé fait dans `js/codex-data-anonyme.js` (branche de la PR 262) et comparé au registre des 65 clés d'un trimestre (`js/trimestres.js`). Principe de Grégoire (9 h 21) : on retire ce qui désigne une personne, on garde ce qui retrace la pratique, configurations et paramètres compris.

## 1. Ce qui part déjà

- La pratique de notation en entier : calcul de la note, jetons, échelle, configuration.
- Les grilles (critères, descripteurs), les échelles (niveaux, deux seuils), les cartouches (commentaires par critère et par niveau), les productions (pondération, consignes, règles, cibles), les ensembles de cibles, les objectifs, la grille de dépistage.
- Les réglages du trimestre : note de passage, modalités d'évaluation, cadre du calendrier, journées sans cours, durée d'une période.
- Les questionnaires de bilan et leurs résultats.
- Depuis ce matin : les mots des tampons et des codes POSÉS sur les copies.

## 2. Ce qui manquait et retrace la pratique : CODÉ le 24 déc. (demande de fusion 262, brouillon)

Les quatre ajouts sont dans `bibliotheques` du fichier : `cours`, `tampons`, `codes`, `seuilsInterpretation`. Ils se retirent en quelques lignes si Grégoire n'en veut pas.

- A1 : la palette est lue telle qu'elle est le jour où le fichier se fait (un tampon posé garde, sur la copie, les mots que l'élève a lus). Les jetons n'y sont pas. Ni dessin ni couleur.
- A2 : les codes des réglages communs. Les codes portés par une grille partent déjà avec la grille.
- A3 : les seuils tels qu'ils sont le jour où le fichier se fait (réglage commun, pas un état du trimestre).
- A4 : seulement les cours que les groupes du trimestre nomment, et seulement les champs du devis. Le nom de l'enseignant·e n'est pas remplacé : il ne part pas. Aucun champ d'établissement.

Limite dite : A1 et A3 sont des réglages d'aujourd'hui. Un trimestre clos longtemps après sa fin porte la palette et les seuils du jour de la clôture, pas ceux du trimestre.

| N° | Quoi | Où c'est aujourd'hui | Remarque |
|---|---|---|---|
| A1 | La palette de tampons au complet : noms, phrases, catégories | Réglages communs à tous les trimestres | Aujourd'hui, seuls les tampons posés partent. Un tampon jamais posé est absent. |
| A2 | La liste des codes au complet : numéros, noms, rétroactions, ordre | Dans la grille (déjà partie) ou dans les réglages communs (absents) | Même limite : seuls les codes posés partent quand la grille ne les porte pas. |
| A3 | Les seuils d'interprétation du suivi (assiduité, complétion, performance) | Réglages communs | Sans eux, on ne sait pas à partir de quel seuil un élève était signalé. |
| A4 | La fiche du cours : code, titre, compétences du devis | Bibliothèque des cours | Le fichier ne garde que le sigle. La fiche porte le nom de l'enseignant·e : il serait remplacé par le pseudonyme. |

## 3. À trancher par Grégoire

| N° | Quoi | Pour | Contre |
|---|---|---|---|
| T1 | La planification des séances et la carte d'alignement | C'est le cœur de la pratique : ce qui a été enseigné, dans quel ordre. | Beaucoup de texte libre à relire à la clôture. Ton matériel reste par ailleurs dans ta bibliothèque. |
| T2 | L'horaire, sans les locaux (jour, heure, durée) | Utile pour lire l'assiduité (un cours du vendredi à 16 h). | Avec le sigle et le trimestre, l'horaire désigne un groupe précis du cégep. |
| T3 | Le programme d'études de chaque élève | Permet de comparer les parcours par programme. | Dans un petit groupe, un programme rare désigne quelqu'un. Écarté le 20 déc. (#1074). |
| T4 | Les résultats obtenus dans les cours suivants | C'est l'objet du suivi d'un trimestre à l'autre. | Va avec le lot du suivi longitudinal, pas avec celui-ci. |

## 4. Laissé parce que cela désigne quelqu'un

Le nom, le prénom et le DA ; les copies et leurs noms de fichiers ; le tracé à la main ; les informations confidentielles ; la date d'arrivée ; la trace des élèves désinscrits ; les dossiers des services d'aide ; ton profil, tes collègues et ton établissement (remplacés ou masqués).

## 5. Laissé parce que cela ne dit rien de la pratique

Les réglages d'écran, les préférences d'affichage, les témoins de migration, les copies de travail internes, l'état de la saisie des présences.
