# Cadrage : « Anonymiser et figer » (visé pour la 1.325)

2 janvier 2027. Cadrage APPROUVÉ par Grégoire à 7 h 58 (Toronto), avec les sept suppositions ; codage en brouillon autorisé, mise en ligne à approuver à part. Il remplace celui du 28 décembre, qui garde le détail de la lecture du code.

## En bref

Un trimestre déjà clos perd ses noms et ses productions, pour de bon. Il reste dans Luciole et s'ouvre comme avant : chaque élève y porte un surnom tiré au hasard, avec ses notes, ses évaluations et tes commentaires. Plus rien n'y change, sauf ton bilan et l'appréciation des élèves.

## Décidé par Grégoire

| Sujet | Décision | Date |
|---|---|---|
| But | Détruire le nom, garder les données ; aucun retour possible au nom | 28 déc. |
| Place du geste | S'ajoute à « Clore définitivement », qui existe toujours | 28 déc. |
| Productions | Disparaissent, un message le dit ; évaluations, commentaires, résultats et critères restent | 28 et 30 déc. |
| Services adaptés, mesure d'aide | Restent dans le trimestre anonymisé ; « Clore » ne les efface plus (fait à la 1.322) | 28 déc. |
| Écriture | Figé pour de bon. Seuls le bilan et l'appréciation s'écrivent encore, sans nettoyage des noms qu'on y mettrait | 2 janv. |
| Cégep (#591) | On n'attend pas sa réponse. La fenêtre rappelle, avant le geste, de vérifier combien de temps le cégep exige de garder les noms | 2 janv. |
| Ses trimestres | Automne 2025 seulement, après vérification des données et un essai sur une copie du codex. Hiver 2026 reste clos, avec ses noms | 2 janv. |
| Sortie pour tableur ou recherche | Chantier à part (1.326) | 30 déc. |
| Moment | Avant le webinaire de l'AQPC | 30 déc. |

## Approuvé avec ce cadrage (sept choix de Claude)

1. Le geste ne s'offre que sur un trimestre déjà clos, et demande de retaper le nom du trimestre, comme « Clore définitivement ».
2. La planification et la carte d'alignement restent. Leurs textes passent au nettoyage des noms.
3. « Rouvrir » et « Permission d'écriture » disparaissent pour ce trimestre.
4. Les passages douteux sont relus avant le geste, avec la fenêtre de relecture qui existe déjà.
5. Le fichier anonymisé est proposé à la même étape, sans être imposé.
6. Disparaissent aussi : informations confidentielles, tracés à la main sur les productions, corbeille, copies de sécurité du trimestre.
7. Fusionner ou ouvrir un ancien codex ne doit pas ramener les noms sans le dire. Une fusion laisse le trimestre anonymisé intact ; l'ouverture d'un codex d'avant le geste avertit, parce qu'elle remplace tout.

## Limites que la fenêtre et l'Aide diront

- Anonymisé ne veut pas dire sans risque : dans un petit groupe, une combinaison rare ou un commentaire peut suffire à reconnaître quelqu'un.
- Les anciens codex, les archives et les fichiers exportés gardent les noms. Luciole ne peut pas les effacer.
- Le suivi d'un élève d'un trimestre à l'autre garde son nom ; ses notes pourraient se recouper avec celles du trimestre anonymisé.
- Le mot « anonymisé », au sens du règlement québécois, n'a été validé par personne.

## Avant de figer l'automne 2025 : vérifier les données

Une erreur figée ne se répare plus. Aucune réparation sans l'accord de Grégoire sur la liste trouvée. Ces vérifications se font sur le Mac, quand il est libre ; elles ne retardent pas le codage.

| Fiche | À vérifier | Outil |
|---|---|---|
| #453 | Productions dont la grille ou l'échelle s'affiche « Aucune » (signalé à l'hiver 2026 ; le relevé du 11 août couvrait aussi l'automne 2025) | `scripts/diagnostic-453-references-productions.js`, lecture seule |
| #1142 | Compte d'erreurs venu d'une autre production (Artefact 4, constaté le 23 oct. 2026). Les notes se contredisent sur ce qui est déjà réparé | `ComptesErreurs.verifier()`, lecture seule |
| #342 | Mauvais auteur inscrit sur du matériel | À écrire |
| #1298 | Grilles dupliquées encore liées | Réglages › Données › Maintenance, sur le Mac (iPad : rien trouvé le 8 déc.) |

## Ordre du travail

1. Essai de faisabilité sur la démo, avec Fable : anonymiser un trimestre fictif, ouvrir chaque écran, relever ce qui casse. Ce point n'est PAS mesuré : que les écrans s'ouvrent tels quels est une inférence. Si l'essai montre un gros obstacle, on revient à Grégoire avant d'aller plus loin.
2. Codage avec Fable, en brouillon.
3. Textes de la fenêtre et de l'Aide, soumis d'un coup à Grégoire.
4. Assemblage et vérification Safari avec Opus. Mise en ligne à approuver à part.
5. Essai de Grégoire sur une copie de son codex, puis l'automne 2025.

## Repères pour le codage (lus dans main e712251, non essayés)

- `js/codex-data-anonyme.js` : `construire`, `appliquerRelecture`, `controler` ; fiches de même forme que celles du trimestre, surnoms dans `prenom` et `nom`. Il écarte horaires, locaux et séances : à garder sur place.
- `js/cloture-trimestre.js` : fenêtre, mode `definitif`, rappel de l'accueil (`trimestresARappeler` ne doit plus dire qu'un trimestre anonymisé porte des noms).
- `js/modes.js` : `CLES_OUVERTES_AU_TRIMESTRE_CLOS` contient déjà l'appréciation, l'autoréflexion et « Ce que je retiens de ce groupe » ; `_trimestreClosRefuse` est levé par `mode-ecriture-temp`.
- `js/trimestres.js` : `desarchiverTrimestre`, `basculerModeEcritureTemp`, `supprimerTrimestre` (liste de ce qu'un trimestre possède, fichiers compris).
- `js/reserve-trimestre.js` : inventaire des fichiers d'un trimestre, dont les images du tableau blanc, et des séances `seancesCompletes_gc_<id>`, hors du préfixe du trimestre.
- #591 : annoter la fiche au BACKLOG ; elle reste ouverte pour la pseudonymisation réversible, seule visée par le courriel du 15 octobre.
