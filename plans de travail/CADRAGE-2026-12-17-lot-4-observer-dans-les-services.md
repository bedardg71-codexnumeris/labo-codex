# Cadrage du lot 4 de la 1.280 : Observer dans les services

17 déc. 2026, fil « Proposer le contenu de la 1.280 » (Opus). Lecture du code sur main `51a4fe6f3` (1.279.0), pas à l'écran. Rien n'est codé. LES TROIS QUESTIONS SONT TRANCHÉES : le lot est prêt à coder (Fable) ; S1 et S2 restent des suppositions à rapporter.
Décision d'origine : Grégoire, 15 déc. 2026, 13 h 17 (Toronto), rapport du lot B des traces : « la pratique est inspirée de l'orthopédagogie et doit y être ».

## Faits mesurés
1. **Un service a déjà ses observations, une à la fois.** Dans le dossier d'un·e élève, « Inscrire une observation » ouvre un formulaire (`_formulaireObservationHTML`, `js/orthopedagogie/vue-orthopedagogie.js` ~806) : un processus, un niveau (ou « sans niveau »), les critères du processus, une remarque, une date ou la séance. L'écriture passe par `InscriptionsCibles` avec le magasin du service (`js/orthopedagogie/dossiers-service.js` ~1107-1450), rangée dans `dossiersService`, hors trimestre ; l'origine y est toujours « observation » (~1450).
2. **L'écran Observer** (`js/observation-cibles.js`) fait autre chose : un carrousel du groupe, une personne à la fois, son nom en grand ; la bascule observation / conversation ; les tampons d'observation retenus d'un toucher ; « vu aujourd'hui » ; « Inscrire et passer au suivant ». Il ne pose jamais de niveau. Il sert « Par standards » (cibles) et, depuis la 1.277, les critères du cours (`js/observation-criteres.js`), qui dit en tête : « Dans un service, la porte n'est pas offerte » (supposition du lot B, renversée le 15 déc.).
3. **Le pont existe à moitié** : les processus d'un service ont la forme d'une cible de « Par standards » (`processusDe`) et le magasin du service se donne déjà aux modules de cibles. Observer écrit, lui, « sans magasin » (`InscriptionsCibles.inscrire` sur le trimestre).
4. Un service n'a pas de feuille de présences : « absent aujourd'hui » ne peut rien dire. Le centre d'aide cale l'épisode sur le trimestre (`calerSurTrimestre`) ; les services adaptés non.

## Proposition
- Une porte « Observer » dans la vue du service, au-dessus de la liste des dossiers.
- On choisit un processus du service ; le carrousel fait défiler les élèves suivi·es (question A).
- L'écran est celui d'aujourd'hui : bascule observation / conversation, tampons d'observation, critères du processus, texte bref, aucun niveau (supposition S1 : la règle de l'écran tient ; le niveau reste au formulaire du dossier).
- L'écriture passe par le magasin du service : l'observation va dans le dossier de l'élève, dans l'épisode en cours, avec son origine (observation ou conversation, une nouveauté pour les services).
- Le dossier relit ces observations comme les autres, avec leur origine et leurs tampons (supposition S2 : la trace du dossier montre l'origine en un mot quand c'est une conversation).

## Questions à Grégoire (une à la fois)
- **A. Qui défile** : TRANCHÉ 17 déc. 17 h 32 (Toronto) : tous les dossiers ouverts du service (on peut sauter ou aller à n'importe qui).
- **B. Séance** : TRANCHÉ 17 déc. 17 h 33 (Toronto) : observations sans séance, rattachées à l'épisode en cours, à la date de la passe.
- **C. Élève sans épisode en cours** (services adaptés seulement ; au centre d'aide, l'épisode suit le trimestre) : TRANCHÉ 17 déc. 17 h 33 (Toronto) : le dossier est sauté ; pour l'observer, on rouvre d'abord son suivi.

## Ampleur (inférence)
Un mode de plus dans `observation-cibles.js` (le magasin du service à la place du trimestre), une porte dans `vue-orthopedagogie.js`, la relecture de l'origine dans le dossier. Moyenne à grosse : l'écran sert déjà deux modes et ses bancs sont nombreux. Mots neufs à proposer au codage (titre de la porte, aide, mention « conversation » dans la trace).
