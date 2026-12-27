# Cadrage et consigne : les cartes de l'accueil, selon le moment du trimestre

Écrit le 25 déc. 2026 dans le fil « Retravailler les cartes de la semaine à l'accueil ».

- **Demande de Grégoire** (25 déc., 7 h 46) : des cartes qui tiennent compte du moment, pour « accompagner l'utilisateur et lui donner l'information dont il a besoin pour agir ou prendre des décisions dans la semaine ».
- **Maquette approuvée** pour l'enseignement (7 h 54), puis pour les deux services (8 h) : https://claude.ai/artifact/81UUjkwoq3jH5fs5BrjSAb ; source `/mnt/project-files/accueil-cartes-semaine/maquette-1/index.html`. Elle fait foi pour la disposition et les mots, sauf ce que la section « Ce que le code change à la maquette » corrige.
- **Feu vert de codage : DONNÉ par Grégoire le 25 déc., 8 h 13 (carte), pour la version 1.304.** Lots A, B et C maintenant ; lot D après la 1.303. D1 et D2 sont tranchées (§ 5).
- Codage avec Fable, une PR en brouillon par lot. Ni fusion ni mise en ligne.

Lu au code sur `essai/reunion-provisoire-1.293-1.296-2026-12-25` (`ca2ecff57`). Ce qui a été mesuré ou reproduit le dit ; le reste est lu ou inféré.

## 1. Ce que le code change à la maquette

1. **On ne peut pas clore un trimestre actif** (`archiverTrimestre`, js/trimestres.js ; encore vrai sur la branche du portrait, 1.303). La maquette met « Clore le trimestre » avant « Créer le trimestre ». L'ordre réel : bilan et appréciation, créer puis activer l'hiver, clore l'automne. La ligne « Clore » n'apparaît donc que lorsqu'un autre trimestre est actif ; avant, elle dit pourquoi elle attend (E19).
2. **Une fois l'hiver activé, l'accueil lit l'hiver.** Le trimestre à terminer se cherche alors dans la liste des trimestres : non clos, fin passée. Sans cela, « Pour terminer l'automne » disparaîtrait dès l'activation.
3. **« Niveau en baisse » d'un travail à l'autre n'est pas une mesure sûre** : deux productions différentes n'ont ni la même grille ni la même exigence. Remplacé, en enseignement, par un fait daté : un résultat récent sous le seuil minimal de réussite (`ligneDeReussite`, js/contexte-qualification.js), le seuil que l'enseignant·e a posé.
4. **Le défaut de l'échéance par groupe est REPRODUIT** (démo, Chromium, 25 déc.) : avec la même date passée, un travail non remis est signalé si la date est commune, et ne l'est jamais si elle est posée par groupe (« Rien de particulier pour l'instant »). Cause : `echeance()` rend l'objet `{date, assignee}` au lieu de la date. Il touche l'app actuelle.
5. **« Aucune séance depuis »** existe déjà dans les services (21 jours). « À la dernière séance », les dossiers à compléter et le chemin parcouru se lisent dans les données existantes. « Noter ce que tu retiens » n'existe pas : rien n'est prévu pour ranger ce texte. Voir D2.
6. **Une séance de service n'a pas d'heure**, et rien n'empêche d'en inscrire une à une date future (lu : aucun refus dans `motifsRefusSeance`). L'usage réel n'est pas connu.

**Coût mesuré** (démo, 10 élèves, 101 évaluations, Chromium) : l'accueil actuel se construit en 2 ms ; indices et notes, 1 ms chacun ; la cible d'intervention de tout le groupe, 47 ms, et 238 ms avec un processeur ralenti quatre fois. La cible est donc écartée de l'accueil : trop chère pour un grand groupe, et elle suit la RàI, éteinte par défaut. La règle « à surveiller » du § 3 ne s'en sert pas.

## 2. Le moment du trimestre (commun aux trois services)

Module neuf et pur, `js/accueil-moment.js` : reçoit la date, le cadre du calendrier, les jours, les séances de la semaine et la liste des trimestres ; rend le moment et ses dates. Il n'écrit rien et ne lit pas `db` lui-même.

| Moment | Quand |
|---|---|
| `cours` | De `dateDebut` à `finCours`, une semaine où il y a au moins un jour de cours ou de reprise, et aujourd'hui n'est pas un congé |
| `sans-cours` | Entre ces dates, un jour de congé, ou une semaine sans aucun jour de cours |
| `fin` | De `finCours` (exclu) à `remiseNotes` en enseignement, à `finTrimestre` dans les services |
| `entre` | Après cette date, ou avant `dateDebut` du trimestre actif |
| `inconnu` | Aucune date saisie : les cartes d'aujourd'hui, inchangées, et une ligne qui invite à poser les dates (E1) |

- Sans `remiseNotes` : `finTrimestre`. Sans `finTrimestre` : `finCours`. Aucune date n'est devinée.
- Si les notes livrées sont déjà rangées (`<trim>_notesLivrees`, 1.303), le moment passe à `entre` sans attendre la date.
- **Samedi et dimanche** : l'agenda et les cartes regardent la semaine qui vient. Aujourd'hui, ils montrent celle qui finit.
- **Le trimestre suivant** : le plus proche dont `<id>_cadreCalendrier.dateDebut` est à venir. S'il n'existe pas, pas de compte de jours.
- **Le trimestre à terminer** : l'actif s'il est fini ; sinon le plus récent non clos dont la fin est passée.
- Le calendrier s'arrête à `finTrimestre` : Noël n'est nommé que si le congé est saisi dans les dates du trimestre. Aucune liste de fériés n'est inscrite dans le code (chaque établissement a la sienne).
- L'accueil peut lire le calendrier avec `obtenirInfosJour` ; pour un trimestre non actif, lire sa clé directement. Ne jamais lancer `genererCalendrierComplet` : il écrit.

## 3. Règles

1. **Lecture seule.** L'accueil n'écrit rien, ne recalcule aucune note et n'allume aucun outil éteint.
2. **« À surveiller cette semaine »** : seulement des faits datés des sept derniers jours, chacun dit tel quel. (a) absences aux deux derniers cours saisis, le dernier datant de sept jours ou moins ; (b) travail non remis, échéance passée depuis sept jours ou moins ; (c) copie évaluée depuis sept jours ou moins, `noteFinale` sous le seuil minimal de réussite, sans les diagnostiques ni les copies remplacées par une reprise. Une copie sans note reste muette. Fonctionne avec la RàI et SOLO éteints.
3. **Un·e élève = une ligne**, même avec deux faits. Trois lignes au plus, puis « et N autres ». Ordre : plus d'un fait d'abord, puis le plus récent.
4. Jamais le mot « difficulté » ni un pronostic : l'écran dit ce qui s'est passé, l'enseignant·e juge.
5. **Une carte vide le dit** en une phrase ; elle ne disparaît pas et n'invente rien.
6. Échéances lues par `obtenirEcheanceEffective` (js/productions.js), en écartant le repli sur la date commune quand des dates par groupe existent sans entrée pour ce groupe (lecture stricte du calendrier).
7. **Mode anonymisé** : tout nom passe par le chemin déjà utilisé par ces cartes ; dans les services, `o.nom` et `o.texte`.
8. Un seul groupe-cours, l'actif (D1).
9. Services : `seancesActives` reste le seul lecteur des séances. « Étudiant·e » et « besoin » au centre d'aide ; « élève » et « processus » dans les services adaptés. Ni note ni bilan collectif dans les services adaptés.
10. Aucun emoji. Aucune variable CSS hors palette. Tailles, hauteurs et contrastes : ceux des 1.297 et 1.298, relire ces deux consignes avant de toucher `css/accueil-aujourdhui.css`.
11. Le dépôt est public : données fictives seulement, aucun nom réel dans un essai ou une capture.

## 4. Les lots

### Lot A (intermédiaire) : le moment, l'agenda, l'échéance
- `js/accueil-moment.js` et ses essais unitaires : chaque moment, les bornes (premier et dernier jours), la fin de semaine, les dates absentes, un trimestre suivant présent ou absent, l'hiver activé avec l'automne non clos.
- Corriger `echeance()` ; essai qui rougit sur le code d'aujourd'hui (date commune et date par groupe, même résultat). Fiche au BACKLOG, numéro à prendre au moment du codage.
- Agenda des trois services : congés et journées particulières nommés, « Semaine sans cours », échéances de la semaine (enseignement seulement), samedi et dimanche.

### Lot B (laborieux) : l'enseignement, trois premiers moments. Empilé sur A
- `cours` : au programme (`leconDeLaSeance`), « Tes productions » (s'en vient cette semaine ; à évaluer, avec le temps), « À surveiller ».
- `sans-cours` : date de retour, productions, les deux prochaines leçons.
- **Corriger d'abord `leconDeLaSeance`** (ajouté le 25 déc., 8 h 25). Quand deux cartes d'alignement du même cours sont dans le trimestre, elle prend la première de l'index, donc l'ancienne version, même si la nouvelle est active. Reproduit dans la démo par le fil du skill de planification (main `7a89a2c`, Chromium) ; relu au code sur la base. Règle : la carte `index.active` si elle est de ce cours ; sinon, la plus récente de ce cours (`dateCreation`, à défaut la dernière de l'index). `index.active` est la dernière carte ouverte, tous cours confondus : elle peut être celle d'un autre cours, d'où la seconde règle. Essai qui rougit sur le code d'aujourd'hui, avec trois cas : nouvelle carte active, ancienne carte rouverte, carte active d'un autre cours. Fiche au BACKLOG. `carteDuModele` (js/parcours-cours.js) lit de la même façon, mais pour un parcours dans la démo : ne pas y toucher, le dire dans la fiche.
- `fin` : jours restants ; temps total et temps par jour ; « Notes à regarder avant la remise ». Temps par jour = temps total ÷ jours restants, aujourd'hui compris, arrondi aux 5 minutes ; muet si une production n'a pas de temps connu ou s'il reste zéro jour.
- « Notes à regarder » : non remis de tout le trimestre, et note du cours à trois points ou moins du seuil, de part et d'autre. La note retenue prime si elle existe ; aucune ligne si la note ne s'affiche pas ailleurs (`noteDuCoursAffichee` rend `null`).

### Lot C (laborieux) : les deux services, trois premiers moments. Empilé sur A, indépendant de B
- `js/orthopedagogie/accueil-ortho.js` : cartes par moment et par type de service, salutation (même fonction que l'enseignement).
- `cours` : s'il y a une séance aujourd'hui, elle et « À la dernière séance » ; sinon la dernière séance et « Inscrire une séance ». « À relancer » : aucune séance depuis 21 jours, même niveau aux trois dernières observations d'un même besoin (centre), niveau plus bas à la dernière observation d'un même processus (services adaptés). Ici la comparaison tient : même processus, même échelle.
- `sans-cours` : dossiers à compléter ; « Pour le retour » = séances inscrites d'avance, ou, s'il n'y en a aucune, les dossiers à relancer.
- `fin` : centre, ce qui manque au bilan collectif et ses chiffres, lus par `BilanCentreAide.calculer`, jamais recomptés ; services adaptés, épisodes ouverts et chemin parcouru (premier et dernier niveau inscrits).

### Lot D (intermédiaire) : entre deux trimestres, les trois services. Empilé sur B et C
- **Attend la 1.303** (appréciation, écrans ouverts au trimestre clos) et la 1.293 (fenêtre « Clore »).
- Enseignement : bilan (Labo › Bilan), appréciation, créer l'hiver, clore l'automne ; productions, pratique. Un geste fait se marque « Fait » quand une donnée le prouve (réflexion non vide, appréciation rangée, trimestre clos) ; les autres n'ont pas de marque.
- Services : bilans à copier, trimestre à créer, listes à revoir, suivis à reprendre.
- Les boutons ouvrent l'écran concerné ; aucun ne clôt, ne crée ni ne copie depuis l'accueil.

**Ordre** : A ; puis B et C en parallèle ; D après la 1.303.

**Vérification de chaque lot** : Vitest des fichiers touchés, puis la suite une fois ; Playwright des accueils existants (`accueil-epure`, `accueil-porte-entree-640`, `anonymisation-accueil-ce-qui-ressort`, et les essais ortho de l'accueil) ; captures à 1180 et 820 px, clair et sombre, de chaque moment. La démo est à l'automne 2025 : régler l'horloge du navigateur au 29 oct. 2025 (`cours`), au 14 oct. 2025 (`sans-cours`), au 17 déc. 2025 (`fin`) et au 5 janv. 2026 (`entre`). Le centre d'aide n'a pas de démo : jeu fictif dans les essais. Safari et l'iPad restent à voir par Grégoire, jamais son codex dans un aperçu Netlify.

## 5. Tranché par Grégoire

- **D1. TRANCHÉE par Grégoire le 25 déc., 8 h 31 (carte) : le groupe actif, pour la 1.304.** « Tous mes groupes » se traitera à part, plus tard.
- **D2. TRANCHÉE par Grégoire le 25 déc., 8 h 33 (carte) : « Noter ce que tu retiens » est RETIRÉ de la 1.304** dans les deux services. La maquette le montre encore : ne pas le coder. Idée à inscrire au BACKLOG, sans version.

## 6. Suppositions à confirmer (après le codage, en une fois)

- S1. « Cette semaine » = les sept derniers jours pour ce qui s'est passé, du lundi au vendredi pour ce qui s'en vient.
- S2. La fin de semaine, l'accueil regarde la semaine suivante.
- S3. « Tout près du seuil » = trois points ou moins, au-dessus comme au-dessous.
- S4. Un résultat sous le seuil minimal de réussite suffit pour figurer dans « À surveiller ».
- S5. Le temps par jour compte tous les jours, fins de semaine comprises.
- S6. Avant l'activation de l'hiver, « Clore l'automne » reste affichée, sans bouton, avec sa raison.
- S7. Dans les services, sans séance inscrite d'avance, « Pour le retour » montre les dossiers à relancer.
- S8. Sans dates de trimestre, les cartes d'aujourd'hui restent.
- S9. Avec deux cartes d'alignement du même cours, l'accueil suit la carte ouverte en dernier ; si c'est celle d'un autre cours, la plus récente de ce cours.

## 7. Textes à valider (après le codage, en une fois)

Les mots de la maquette, approuvée en général mais pas mot à mot. Entre crochets : ce qui varie.

**Communs**
- E1. « Pose les dates de ton trimestre pour que ces cartes suivent le calendrier. » (neuf)
- E2. « Semaine sans cours » · « Semaine d'examens » · « Entre [l'automne] et [l'hiver] »
- E3. « Congé : [Action de grâce]. » (la maquette dit « Congé de l'Action de grâce » ; l'app ne peut pas accorder un motif saisi librement)
- E4. « Tes cours reprennent [lundi 19 octobre, à 13 h]. » ; services : « Les cours reprennent [lundi 19 octobre]. »
- E5. « Il reste [6 jours] avant la remise des notes, le [mardi 22 décembre]. » ; services : « … avant la fin du trimestre, le … »
- E6. « [L'hiver] commence dans [26 jours], le [mercredi 20 janvier]. »

**Enseignement**
- E7. « Au programme » · « Séance [18] sur [30]. Objectif : [objectif] » · « Rien n'est encore prévu »
- E8. « Tes productions » · « S'en vient » · « À remettre [vendredi 30 octobre] » · « À évaluer » · « Environ [1h39] d'évaluation »
- E9. « À surveiller cette semaine » · « Absences aux deux derniers cours » · « [Artefact 4] non remis, attendu [lundi] »
- E10. « [Artefact 4] : résultat sous le seuil minimal de réussite » (neuf, remplace « Niveau en baisse »)
- E11. « Rien de particulier dans les sept derniers jours. » (neuf)
- E12. « Pour le retour » · « Leçon du [lundi 19] »
- E13. « Ce qu'il reste à évaluer » · « Soit environ [1h10] par jour d'ici la remise. »
- E14. « Notes à regarder avant la remise » · « [59,6 %], tout près du seuil de réussite » · « Voir mes résultats »
- E15. « Ton trimestre [d'automne] est terminé. » · « Pour terminer [l'automne] » · « Pour préparer [l'hiver] »
- E16. « Faire ton bilan » : « Ce qui a bien été, ce qui a moins bien été »
- E17. « Ajouter l'appréciation » : « Les réponses de tes élèves sur ton enseignement »
- E18. « Clore le trimestre » : « À faire en dernier »
- E19. « Clore le trimestre » : « Possible une fois [l'hiver] créé et activé » (neuf)
- E20. « Créer le trimestre » : « Dates, congés, horaire et groupes » · « Revoir tes productions » : « Celles à garder, à changer ou à retirer » · « Revoir ta pratique » : « La façon dont la note se construit »

**Centre d'aide**
- C1. « Interventions en cours » · « À relancer cette semaine » · « Aucune séance depuis le [5 octobre] » · « Même niveau aux trois dernières observations »
- C2. « Dossiers à compléter » · « [3] dossiers sans cours » · « [2] interventions sans besoin »
- C3. « Pour le retour » · « Séance inscrite [lundi 19 octobre] »
- C4. « Avant de faire ton bilan » · « [5] interventions sans fin » : « Terminées, ou à reprendre ? »
- C5. « Ton trimestre en chiffres » · « [52] étudiant·es différent·es » · « Besoin le plus fréquent » · « Voir le bilan collectif »
- C6. « Copier le bilan collectif » · « Copier les bilans individuels » · « Revoir les cours et les besoins » · « Étudiant·es à revoir »

**Services adaptés**
- A1. « À la dernière séance » · « [5]e séance de l'épisode » · « Processus « [Réviser] » : niveau en baisse »
- A2. « [2] dossiers sans intervention » · « [1] intervention sans séance » · « Prochaine séance inscrite : [élève], [date] »
- A3. « Épisodes à fermer ou à poursuivre » · « Ouvert le [14 septembre] · [9] séances »
- A4. « Le chemin parcouru » · « « [Comprendre la consigne] » : de [1] à [3] » · « sans changement »
- A5. « Copier les bilans d'épisode » · « [7] épisodes se poursuivent » · « Revoir tes processus » · « Revoir tes codes »

## 8. Branches et croisements

- **Base** : la réunion provisoire `ca2ecff57`, ou l'assemblage le plus récent au moment du codage. Les accueils y sont identiques à la 1.292.
- 1.297 et 1.298 réécrivent des feuilles de style ; 1.302 aussi. Garder le CSS neuf au minimum et le regrouper en un seul endroit.
- 1.299 lot A et 1.300 lot B ne touchent aucun fichier d'accueil ni de calendrier (vérifié sur leurs branches) ; la 1.300 lot B modifie `contexte-qualification.js`, d'où vient le seuil : relire `ligneDeReussite` à la réunion.
- Le format des données ne change pas : aucune clé neuve.
