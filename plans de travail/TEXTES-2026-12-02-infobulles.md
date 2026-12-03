# Textes proposés — lot « points i » (2 décembre 2026)

Branche `lot/points-i-2026-12-02`. **Tous ces textes sont PROPOSÉS : Grégoire les relit sur l'aperçu.**
Rien ici n'a été validé mot pour mot. Les textes vivent dans `js/accompagnement-contenu-hover.js`.

Convention de lecture :

- **Neuve** : l'infobulle n'existait pas. Le texte entier est neuf.
- **Ajout** : le contrôle portait déjà une infobulle (un élément n'en porte qu'une). Le texte déjà en place n'est pas
  retouché ; seule la partie en gras est ajoutée à sa suite.
- **Au doigt** : « toucher » = un toucher bref ouvre la bulle ; « appui long » = le contrôle est un bouton ou un repli,
  son toucher bref reste son geste.

## A. Les vingt fiches devenues infobulles

| N° | Fiche d'origine | Contrôle visé | Forme | Au doigt | Texte |
|---|---|---|---|---|---|
| 1 | `cadre-cours-balises` | Cadre › Trimestre, étiquettes « Pondération » et « Heures d'enseignement » (clé `reglages-cours-ponderation-heures`, descendue de la rangée aux deux étiquettes) | Ajout | toucher | Pondération = théorie–laboratoire–travail personnel, en heures par semaine. (Théorie + labo) × 15 = les heures d'enseignement (présence en classe). Une heure d'enseignement correspond à une période à l'horaire (50 à 55 min selon le collège), pas à 60 minutes d'horloge. En session intensive, c'est ce total d'heures qui reste l'invariant, pas le rythme hebdomadaire. **Exemple : 2-2-3 donne (2 + 2) × 15 = 60 heures. Le nombre proposé se corrige : c'est celui du champ qui fait foi.** |
| 2 | `construction-echelles` | Conception › Échelles, étiquette « Code » de chaque niveau (`cn-echelle-modifier`) | Neuve | toucher | Modifier une échelle déjà utilisée dans des évaluations peut changer des notes déjà calculées : pour essayer d'autres niveaux, crée plutôt une nouvelle échelle. Une échelle à quatre niveaux peut faciliter tes premières évaluations. |
| 3 et 4 | `construction-cartouches` + `retroaction-grille-descriptive` (paire fondue) | Conception › Cartouches, titre de la matrice (`cn-cartouche-matrice`) | Ajout | toucher | Tableau critères × niveaux. Chaque cellule contient un commentaire de rétroaction. L'application assemble automatiquement les commentaires lors de l'évaluation. **Vise de 50 à 75 mots par commentaire, dans tes mots : c'est ce que tes étudiant·es liront. Un bon commentaire est spécifique, actionnable, utile et bienveillant ; évite le « sandwich » (positif, négatif, positif), qui dilue le message.** |
| 5 | `suivi-liste` | Suivi › Étudiant·es, titre « Liste des étudiant·es » (`suivi-liste-cadre`) | Neuve | toucher | Pour ajouter, modifier ou supprimer une personne, va dans le Cadre : cette liste suit ce que tu fais là-bas. |
| 6 | `apc-activite` | Fiche de production, étiquette « Activité d'apprentissage » (`cn-prod-activite`) | Ajout | toucher | Nom de l'activité pédagogique associée à cette production. Clique sur ✏️ pour modifier. **En approche par compétences, une activité évaluée vise un apprentissage lié à la compétence du cours, pas un comportement (participation, présence).** |
| 7 | `apc-grille-individuel` | Fiche de production, étiquette « Grille de critères d'évaluation » (`cn-prod-grille`) | Ajout | toucher | Associe une grille d'évaluation à cette production. Définit les critères utilisés lors de la correction. **En approche par compétences, l'évaluation est généralement individuelle : dans un travail d'équipe, distingue si possible la contribution de chaque personne.** |
| 8 | `objectif-verbes-actifs` | Fiche de production, bloc « Objectif d'apprentissage » (`cn-prod-objectif`) | Ajout | toucher | Transférable et sans terme : la capacité qui servira à l'artefact suivant, au cours suivant, ailleurs. On ne coche pas un objectif atteint — on en observe la progression. Apparaît dans la rétroaction et le dossier PDF. **Formule-le avec un verbe actif et observable (nommer, décrire, analyser, comparer, justifier) plutôt que savoir, comprendre ou connaître.** |
| 9 | `detail-tache-qualite` | Fiche de production, bloc « Détail de la tâche » (`cn-prod-detail-tache`) | Ajout | toucher | Les consignes qui rendent la tâche exécutable : étapes, contraintes, format. N'y exige rien que la description de la tâche n'annonce pas — l'étudiant·e planifie son travail à partir de l'annonce. **Chaque élément annoncé par la tâche y est traité, dans l'ordre du travail réel, une action par étape. Il décrit le travail à faire, pas la capacité visée : « sera capable de… » va dans l'objectif.** |
| 10 | `echelle-plage-notes` (paire avec 11) | Échelle, étiquettes « Min (%) » et « Max (%) » (`cn-echelle-plage`) | Neuve | toucher | La plage dit dans quel niveau tombe un pourcentage : de 75 à 84 %, deux résultats différents reçoivent le même niveau, et c'est voulu. Sa jumelle, la valeur ponctuelle, dit l'inverse : ce que vaut ce niveau quand il faut un chiffre. |
| 11 | `echelle-valeur-ponctuelle` (paire avec 10) | Échelle, étiquette « Valeur ponctuelle » (`cn-echelle-valeur-ponctuelle`) | Ajout | toucher | Ce que vaut ce niveau quand il faut un chiffre (bulletin, note finale). La plage, elle, dit l'inverse : dans quel niveau tombe un pourcentage. Les deux sont obligatoires — le milieu de la plage est un calcul, pas ton jugement. **En pratique alternative, la plage travaille tout le temps et la valeur sert au bulletin ; en cumulative habituelle, la valeur est la note et la plage situe le niveau atteint.** |
| 12 | `grille-niveau-solo` | Grille, étiquette « Complexité SOLO du critère » (`cn-grille-solo`) | Neuve | toucher | La complexité attendue dans la réponse, selon la taxonomie SOLO. Le dépistage surveille les critères multistructurels (les fondations). « Aucun » retire le critère de cette lecture : il compte dans la note comme les autres. |
| 13 | `reserve-types-ressources` | Fenêtre « Ouvrir une archive », titre « Sélectionne ce que tu veux réimporter » (`reserve-ouvrir-selection`) | Neuve | toucher | Cocher un élément coche aussi ce dont il dépend : la grille et l'échelle d'une production, la grille d'une cartouche, l'échelle d'une pratique. La marque « grille manquante » ou « échelle manquante » signale un lien absent de l'archive et de ta bibliothèque : l'élément revient quand même, sans ce lien. |
| 14 | `reserve-copie-double` | Même fenêtre, case « Recopier en double si déjà présent » (`reserve-ouvrir-toggle-copie`) | Ajout | toucher (le texte de la case ; la case elle-même se coche) | Active la recopie des items déjà présents dans ta bibliothèque active : ils recevront un nouvel identifiant et le suffixe « — copie ». **Coche ensemble les éléments liés : la copie d'une production pointera alors vers la copie de sa grille, pas vers la grille que tu as déjà.** |
| 15 | `reglages-reserve` | Réglages › Données, carte Archives : en-têtes « Étud. » et « Fich. » (`reserve-col-compteurs`), « Taille » (`reserve-col-taille`), « Mode » (`reserve-col-mode`), « Vérification » (`reserve-col-verification`), bouton « Retirer » (`reserve-retirer`) | Neuves (5) | toucher (en-têtes) ; appui long (bouton) | **Étud., Fich.** : Le compte au moment de l'archivage. **Taille** : La taille des fichiers de travaux (photos, PDF) seulement, pas celle de l'archive entière. **Mode** : Comment l'archive a été écrite : directement dans ton dossier d'archives, ou en fichier ZIP téléchargé. **Vérification** : « Vérifier » relit l'archive copie par copie ; une archive vérifiée offre « Faire revenir ». **Retirer** : Retire la ligne de cette liste seulement : aucun fichier n'est supprimé sur ton disque. |
| 16 | `fichiers-multiples-familles` | Fenêtre « Plusieurs fichiers par étudiant » : les deux badges de famille et les quatre tags (`doublons-famille-*`, `doublons-tag-*`) | Neuves (6) | toucher | **Reprise via jeton** : Un des fichiers porte le suffixe « _-_Jeton_ » : l'application propose de garder l'original et la reprise. **Plusieurs fichiers** : Aucune suggestion ici : regarde les noms, les dates et les formats avant de décider. **PDF + image** : Formats différents : ce peut être un travail en deux pièces, pas forcément un doublon. **mêmes noms** : Deux fichiers portent le même nom : peut-être une version modifiée, importée de nouveau. **dates proches** : Moins de cinq minutes entre deux imports : souvent un double geste involontaire. **statuts mixtes** : Un fichier annoté côtoie un fichier qui ne l'est pas. |
| 17 | `modal-confidentiel` | Fenêtre « Informations confidentielles », titre (`confidentiel-titre`) | Neuve | toucher | Ces informations restent dans ton navigateur, et le mode anonymisation les masque à l'écran. Ton codex, tes archives et ton codex data les contiennent sans les anonymiser : ne partage pas ces fichiers sans y avoir pensé. Tiens-t'en à ce qui est utile à ta pratique. |
| 18 | `modal-import` | Fenêtre « Importer les données », titre (`import-donnees-titre`) | Neuve | toucher | Mets ton codex à jour avant d'importer : c'est ton filet si l'import écrase des données que tu voulais garder. |
| 19 | `modal-export-preview` | Fenêtre d'aperçu avant écriture (codex, archive, configuration, tampons), titre (`export-apercu-titre`) | Neuve | toucher | Voici ce qui va entrer dans le fichier, avant qu'il soit écrit. Vérifie que les noms et leur nombre sont ceux que tu attends ; devant un nom que tu ne reconnais pas, annule. |
| 20 | `import-autre-trimestre` | Les bibliothèques, repli « Importer depuis un autre trimestre » (`biblio-import-autre-trimestre`) | Neuve | **appui long** (le toucher bref ouvre ou ferme le repli) | Importer crée une copie dans ton trimestre actif : le modèle d'origine reste intact dans le sien. Les cartouches d'une grille sont copiées avec elle. Une pratique copiée garde le lien vers son échelle et sa grille : si elles manquent ici, un message te le dit. |

## B. La fiche de l'Exploration, réduite à deux infobulles (décision 5)

| N° | Partie de `comparateur-pratiques` | Contrôle visé | Au doigt | Texte |
|---|---|---|---|---|
| 21 | D'où viennent les données | Labo › Exploration, étiquette « Source des données : » (`expl-source`) | toucher (l'étiquette ; le menu garde son geste) | Par défaut, des profils fictifs fabriqués à partir de ton échelle ; tu peux aussi choisir ton groupe actif, et ce sont alors tes vrais résultats. Dans les deux cas, comparer n'écrit rien : tes notes ne changent pas. |
| 22 | Les maquettes | L'étiquette « maquette » d'une pratique dérivée, et le bouton « Dériver une maquette » (`expl-maquette`) | toucher (l'étiquette) ; appui long (le bouton) | Une maquette est une copie d'essai d'une de tes pratiques : change un réglage, compare-la à l'originale, puis adopte-la ou jette-la. Tant que tu ne l'as pas adoptée, elle n'apparaît nulle part ailleurs. |

Ce qui tombe, comme décidé : « Ce que tu vois », l'alerte sur le tiret « non constructible » (le `title` de la case le
dit encore) et le conseil de lecture d'un écart.

## C. L'intégration au parcours 7

| N° | Fiche d'origine | Bulle | Texte ajouté |
|---|---|---|---|
| 23 | `interventions-planification` | « Après l'intervention », dans « Je regarde » et dans « Nous faisons » (`js/parcours-lire-ta-classe.js`), une ligne ajoutée après « Une remontée n'est qu'un signe… » | Selon le bilan : reconduire, ajuster la cible ou référer. Au niveau 3, pense aux services adaptés, à l'aide pédagogique individuelle (API) et aux centres d'aide. |

## D. Les trois textes qui renvoyaient à un « i »

| N° | Où | Avant | Après |
|---|---|---|---|
| 24 | Aide, « Mettre à jour » (`index.html`) | son « i » mène à « Ce que contient le fichier ». | son titre porte une infobulle qui dit quoi y vérifier. |
| 25 | Aide, SOLO (`index.html`) | La théorie : « Ouvrir le guide SOLO », dans l'aide « i » de ce menu. | La théorie : « Ouvrir le guide », à la fiche « SOLO » du « Glossaire du parcours ». |
| 26 | Parcours 6, bulle « Range ton fichier » (`js/parcours-donnees.js`) | Le « i » de l'aperçu te dit ce que contient le fichier. | **NON APPLIQUÉ** (voir ci-dessous). Proposé : retirer la phrase. |

**Le n° 26 n'est pas appliqué.** Le mandat le demandait, mais son correctif dit : « dans les parcours et dans leur
moteur, tu ne touches qu'au texte de la bulle « Après l'intervention » du parcours 7 ». J'ai suivi le correctif, plus
récent et plus strict. Conséquence à connaître : sur cette branche, la bulle « Range ton fichier » nomme un « i » qui
n'existe plus. Et l'infobulle du titre ne peut pas le remplacer pendant le parcours : les infobulles se taisent tant
qu'un parcours joue. La phrase est donc à retirer plutôt qu'à réécrire ; c'est une ligne, à faire par la session qui
tient les parcours ou par moi sur ton mot.

## E. Ce que les textes ne reprennent pas, et pourquoi

Les douze textes que l'audit du 30 nov. dit faux ne sont pas repris : le contrôle de l'horaire par les heures
d'enseignement (C04), la « banque de verbes » (C20), le sort des échelles et productions importées (C23), « garde le
nom » de son échelle (C24, devenu « garde le lien »), la description de l'échelle de départ à quatre niveaux (C25),
l'exemple 75-89 (C27, devenu 75-84), « les codes de ta grille » (C28), les pastilles de couleur et « Réassocier »
(C50-C52), Safari et le Finder dans la carte Archives (C71-C74), la liste des rubriques confidentielles (C80-C82), la
fusion et les formats de l'import (C83-C85), les six types et « référence manquante » (C98-C99), le suffixe « copie »
(C100 : la phrase déjà en place sur la case le dit encore, je ne l'ai pas retouchée).

Ce que j'ai laissé tomber de vrai, pour tenir en trois phrases :

- n° 1 : la définition de l'unité (RREC), la note de terminologie sur « heure-contact ».
- n° 2 : le conseil « quatre niveaux » est gardé tel quel, bien que l'échelle de départ en compte cinq avec
  « 0 – Aucun » : c'est un conseil, pas une description. À toi de dire s'il reste.
- n° 8 : le nom de la taxonomie (Anderson et Krathwohl).
- n° 9 : « ça reste simple » et « comparable d'une production à l'autre ».
- n° 12 : le nom des auteurs (Biggs et Collis) ; le bouton « Ouvrir le guide SOLO », qui reste au glossaire.
- n° 17 : « L'export de ton matériel pédagogique ne contient pas ces informations » et « évite les jugements
  personnels ».
- n° 19 : « signale-le ».
- n° 20 : « (importée) » à la fin du nom d'une pratique, et « Voir les… ».
