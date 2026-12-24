# Rapport : plus d'alerte du navigateur dans la Conception et les productions (#678, lot B de la 1.288)

23 déc. 2026. Codage : Fable, dans le nuage. Consigne : `CONSIGNE-2026-12-22-premiers-pas.md` (dossier du projet, `plan-1.288/`), lot B seulement.
Branche `lot/1.288-b-alertes-678-2026-12-23`, partie de `assemblage/1.287.0-2026-12-23` (31f59b70c), sans rien y pousser. PR en brouillon ; ni fusion, ni release, ni ligne dans `js/changelog-data.js`.

**VALIDÉ par Grégoire le 23 déc. 2026, 17 h 28 (Toronto) : « C'est bon »**, en réponse aux seize points soumis d'un seul lot (mots corrigés, titres des six fenêtres, suppositions S-B1 à S-B3, bilan de l'import, fonctions retirées). Ne plus les changer.

## Ce qui est fait

Mesuré sur la base : 123 `alert()` dans six fichiers (cartouches 40, grilles 30, échelles 27, travaux-ui 16, travaux-import 4, productions-import-export 6). Il n'en reste aucun.

| Devenu | Nombre | Quand |
|---|---|---|
| avis rouge (`notifications.erreur`), reste jusqu'à « OK » | 47 | un échec : « introuvable », « Erreur lors de… », « n'a PAS pu être ajoutée » |
| avis orange (`notifications.warning`), reste jusqu'à « OK » | 42 | un refus : il manque un nom, un choix, un trimestre courant |
| avis d'information (`notifications.info`), 3 secondes | 21 | « Aucune … à exporter », « Suppression annulée. » |
| fenêtre de l'application (`uiDialogues.informer`) | 6 | un message qui énumère ou tient en plusieurs paragraphes |
| vert ou orange selon le résultat | 1 | « Import terminé : … » (orange dès qu'un fichier a échoué) |
| partis avec leur fonction retirée | 6 | voir « Fonctions sans appelant » |

Un message en deux paragraphes courts garde ses deux phrases : la première en titre de l'avis, la seconde en détail.

### Là où la suite dépendait de la lecture

`alert` arrêtait le code ; la fenêtre de l'application, non. Le code attend donc sa fermeture (`await`) :

- `supprimerGrilleAvecPorteDeSortie` : les deux refus, et la réserve « Déplacement effectué, avec une réserve à te signaler. », qui se lit AVANT que la grille parte ;
- `supprimerOuRemplacerEchelle` : les deux refus (trimestre clos ; aucune échelle aux mêmes niveaux).

`lancerImport` : son `alert` était la dernière instruction, rien ne dépendait de sa lecture. Le bilan passe par un avis, qui reste à l'écran s'il y a eu une erreur. Écart assumé avec la consigne, qui nommait cette fonction.

## Fonctions sans appelant (point 4 de la consigne)

Confirmé par recherche dans `js/`, `index.html` et les appels par `data-action`.

| Fonction | Sort |
|---|---|
| `importerCommentaires` et sa voisine `annulerImportCommentaires` (cartouches.js) | **retirées** : aucun appelant, et leur zone (`#zoneImportCommentaires`, `#commentairesColles`) n'existe plus dans `index.html` |
| `exporterProductionActive` (productions-import-export.js) | **retirée** : aucun appelant (déjà mesuré le 24 oct.) |
| `exporterCartoucheActive` (cartouches.js) | gardée, alertes converties : la sentinelle 626 la tient comme témoin |
| `appliquerCorrectionIdentite` (travaux-ui.js) | gardée, alerte convertie : aucun bouton ne l'appelle, mais la sentinelle 932 la joue |

Les deux dernières restent sans appelant d'écran : inscrit, pas traité ici.

## Les mots : ce qui a changé

Tous les autres messages sont mot pour mot ceux d'avant.

### Tournures fautives corrigées (à valider par Grégoire)

| Avant | Après | Où |
|---|---|---|
| Veuillez sélectionner une production. | Sélectionne une production. | Export pour Léa, sans production choisie |
| Veuillez sélectionner un·e étudiant·e ou une production. | Sélectionne un·e étudiant·e ou une production. | correction d'identité (sans bouton aujourd'hui) |
| Aucune grille à ajouter. Créez d'abord des grilles. | Aucune grille à ajouter. Crée d'abord des grilles. | « Tout garder dans ma bibliothèque » |
| Aucune échelle à ajouter. Créez d'abord des échelles. | Aucune échelle à ajouter. Crée d'abord des échelles. | idem, échelles |
| Aucune grille en cours d'edition | Aucune grille en cours d'édition | supprimer la grille ouverte |
| Type de fichier non accepte. | Type de fichier non accepté. | réimporter un fichier |
| Le contenu du fichier ne correspond pas a son extension. Reimport refuse. | Le contenu du fichier ne correspond pas à son extension. Réimport refusé. | idem |
| Erreur lors du reimport: … | Erreur lors du réimport : … | idem |
| Aucun document disponible pour la fusion. (Les documents évalués sont exclus.) | même texte, sans les parenthèses : la seconde phrase est le détail de l'avis | éditeur de pages › Fusionner |

### Titres des six fenêtres (à valider par Grégoire)

Une fenêtre de l'application a un titre ; `alert` n'en avait pas. Aucun mot neuf : chaque titre est une phrase du message, sortie du corps.

| Fenêtre | Titre | Corps |
|---|---|---|
| grille employée par des évaluations ou des productions | « Impossible de supprimer la grille « X ». » (le premier paragraphe) | « Utilisée par N évaluation(s) », « Utilisée par N production(s) », « Sans elle, ces notes n'auraient plus de grille. » |
| grille qui porte des cartouches, sans autre grille | « Impossible de supprimer la grille « X ». » (**repris du refus voisin** ; le message d'origine n'avait pas de phrase courte) | le message d'avant, entier : « La grille « X » porte N cartouche(s) : … Impossible de la supprimer : il n'existe aucune autre grille… Crée d'abord une autre grille, ou supprime ces cartouches. » |
| réserve après un déplacement de cartouches | « Déplacement effectué, avec une réserve à te signaler. » (le premier paragraphe) | la suite, inchangée |
| échelle employée, trimestre clos | « Rien n'a été modifié. » (**le dernier paragraphe, monté en titre**) | « Ce trimestre est clos : remplacer l'échelle «X» toucherait …, dont des notes déjà remises. » |
| échelle employée, aucune échelle aux mêmes niveaux | « Rien n'a été modifié. » (idem) | les deux premiers paragraphes, inchangés |
| import d'une cartouche en texte, rien de reconnu | « Aucun commentaire n'a pu être importé. » (la première phrase) | « Vérifie que : - Le fichier est au format Markdown attendu - Les noms de critères correspondent à ceux de la grille sélectionnée » |

### Phrases coupées en titre et détail d'un avis (mots inchangés)

- « Suppression annulée. » / « Les cartouches sont préservées. » ; « Déplacement annulé. » / « La grille n'a pas été supprimée. »
- « Copie impossible : dans la grille choisie, deux critères de cette cartouche tomberaient sur le même critère, et leurs commentaires se mêleraient. » / « L'originale reste telle quelle. Pour cette grille, crée une cartouche avec « + Nouvelle cartouche ». »
- « Le contenu du fichier ne correspond pas à son extension. » / « Réimport refusé. »
- « Erreur lors de la lecture du fichier. » et « Erreur lors de l'import. » : la raison technique passe en détail.
- « « X » est déjà dans ce trimestre. » / « Pour en avoir un second exemplaire, utilise « Dupliquer ». » ; « « X » n'a PAS pu être ajoutée. » / « L'enregistrement a été refusé. … » ; « Aucune … personnelle à exporter. » / « N … exclue(s) car elles proviennent du matériel démo ou d'imports de collègues. »

## Suppositions

- **S-B1.** Rouge pour un échec, orange pour un refus, information (3 s) pour « Aucun·e … à … » en une phrase courte. Deux « Aucun… » plus longs sont en orange pour rester lisibles : « Aucune image à préparer (les PDF ne nécessitent pas de préparation) », « Aucun autre groupe-cours disponible pour le transfert. ».
- **S-B2.** « Rien n'a été modifié. » en titre des deux refus de l'échelle : c'est ce que la personne doit retenir. L'autre choix serait un titre neuf.
- **S-B3.** Corriger les accents du réimport compte comme « tournure fautive ».

## Source ou stock

Source seulement. Ce lot ne lit ni n'écrit aucune donnée d'utilisateur ; aucun stock à réparer.

## Essais

- **Vitest complet : 15 408 verts** (1 129 fichiers ; 15 393 avant, plus les 15 de la sentinelle neuve). Sept bancs réaccordés au nouveau canal, sans affaiblir une assertion : ils lisent les mêmes mots dans l'avis ou la fenêtre, et leur `alert` jette maintenant s'il est appelé (cartouches-import-trimestre, 522 lot 2b, 555 e, 574, 624, 648) ; le compte figé de `contenir-complexite` descend de 420 à 419 (`importerCommentaires` retirée).
- **Sentinelle neuve** `sentinelle-678-conception-et-productions-sans-alert` : aucun `alert(` (nu ou par `window`) dans les six fichiers ; les trois fonctions retirées ne reviennent pas ; les `await` des fenêtres ; les mots corrigés ; deux gestes joués dans grilles.js. Trois retours arrière joués, chacun rend le banc rouge.
- **Chromium (indice, pas verdict)** : 32 fichiers d'essais des gestes touchés, 257 essais. Sept rouges venaient du lot (ils attendaient une fenêtre du navigateur) : réaccordés et verts (`1160-retirer-garde-en-bibliotheque` ×4, `grilles-suppression-orphelinage`, `1028-archiver-copies` l. 481, `carac-476-volet2-duplication`). Le refus sec de la grille est maintenant joué à l'écran : la fenêtre s'ouvre, le geste attend, « Fermer » le termine.
- **Rouges qui ne viennent pas du lot**, rejoués sur la base :
  - `1028-archiver-copies` l. 245 : rouge sur la base aussi (« 188,5 Ko » au lieu de « 193,0 Ko » sous Chromium Linux) ;
  - `carac-476-volet2-duplication` l. 351 : rouge une fois dans la passe groupée, vert trois fois seul ; le banc se dit lui-même sensible à la vitesse ;
  - `je-regarde-evaluer` et `je-regarde-recevoir` (modèles de bout en bout) : **intermittents**. Base : 7 verts sur 8. Branche : 13 verts sur 22, avec trois erreurs différentes (menu de la cartouche vide, géométrie d'une bulle, nombre de flèches). Mesuré pour départager : tous les avis et toutes les fenêtres du navigateur tracés pendant ces deux modèles, essai rouge compris. Résultat : seulement des avis verts de réussite, aucun des avis convertis par ce lot, aucune fenêtre du navigateur. Les endroits changés ne sont donc pas atteints par ces parcours. L'écart de fréquence reste inexpliqué (petits nombres, machine chargée) : **à regarder au balayage de l'assemblage.**
- **Captures**, deux tailles, clair et sombre : dossier du projet, `alertes-678/` (avis rouge, avis orange avec détail, fenêtre du refus de supprimer une grille).
- WebKit et iPad : à l'assemblage.

## Trouvailles, et leur issue

| Trouvaille | Issue |
|---|---|
| 31 `confirm(` et 5 `prompt(` restent dans les six fichiers | inscrit au BACKLOG sous #678 (hors du lot, dit par la consigne) |
| « Veuillez re-déposer le fichier. » (travaux-import.js, erreur levée, pas un `alert`) | inscrit au BACKLOG sous #678 |
| `exporterCartoucheActive` et `appliquerCorrectionIdentite` n'ont aucun bouton | inscrit ici ; des bancs les tiennent |
| les compteurs de la consigne (29 et 26) dataient de la 1.285 : 30 et 27 sur la 1.287 | sans suite |
| tous les avis portent aussi la classe `notification-succes` : un essai qui lit `.notification-succes` lit aussi les rouges | commenté ici, sans conséquence observée |

## Pour l'assemblage

- Si la 1.287 reçoit un correctif, le reprendre dans cette branche.
- BACKLOG.md : une ligne ajoutée sous #678 ; les lots C et D y écrivent peut-être aussi.
- Ne pas cocher #678 : il reste les `confirm(`.
