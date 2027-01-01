# Rapport du lot : tri des parcours (1.320, brouillon)

1er janvier 2027. Branche `lot/tri-des-parcours`, PR 439 en brouillon, empilée sur la PR 418 (1.319). Ni fusion ni mise en
ligne sans l'accord de Grégoire. Décisions du 31 déc. 2026 : cinq parcours restent, cinq quittent la liste et vivent
dans les démarches ou dans l'aide.

## Ce qui est codé

- Panneau : cinq parcours (Découvrir ; Lire ta classe et intervenir ; Suivre ton groupe par cibles ; Monter ton cours ;
  Choisir ta pratique de notation), renumérotés de 1 à 5.
- Démarches : « Voir un exemple » joue, dans la démonstration, l'ancien « Je regarde » (classe, grille, cartouche,
  production, recevoir, commentaires).
- « Recevoir les productions » : quatrième étape, « Rendre tes rétroactions ».
- « Automatiser tes commentaires » : fiche de démarche à deux étapes, qui lance le guide existant.
- Aide, « Mettre tes données à l'abri » : un bouton lance la visite guidée.
- « Construire une note » : l'étape « Ta pratique de notation » mène au parcours « Choisir ta pratique de notation ».
- Assistant de la pratique : lit `js/questions-pratique.js` ; aucune valeur de départ dans une pratique neuve ; ajout de
  « quel résultat compte après une reprise » et des jetons de délai.

## Source et stock

Source tarie, stock intact : une pratique existante est relue telle quelle et n'est réécrite que là où la personne
change une réponse. Les jetons Par spécifications d'avant (`configuration.jetons`) restent où ils sont ; seules les
pratiques neuves écrivent `pratique.jetons`. La démarche « Recevoir » ajoute un champ `rendues` à son repère (écrit
seulement à vrai).

## Textes neufs, à valider

### Démarches et exemples
1. Bouton d'une démarche : « Voir un exemple »
2. Rang d'un exemple dans sa bulle : « Exemple · Mettre ta classe en place » (même forme pour les autres)
3. Refus qui renvoie à un exemple, titre : « Un exemple à voir d'abord » ; boutons « Voir cet exemple », « Ouvrir cette démarche », « Annuler »
4. « Regarde d'abord l'exemple de « Mettre ta classe en place » : celui-ci se joue sur le groupe qui y est monté. »
5. « Regarde d'abord l'exemple de « Préparer une production » : celui-ci reçoit ce qui est remis pour la production qu'on y crée. »
6. « Regarde d'abord l'exemple de « Recevoir les productions » : c'est là qu'on importe la production d'Antilope Vaillante, que cet exemple évalue. »
7. « Regarde d'abord l'exemple de « Recevoir les productions » : c'est là qu'on importe la production de Tapir Doux, que ce parcours évalue. »
8. « Regarde d'abord l'exemple de « Préparer une production » : ce modèle place sa production dans ta carte. »
9. « Commence par la démarche « Préparer une production » : il te faut une production pour la placer dans ta carte. »
10. « Commence par la démarche « Préparer une production » : il te faut une production et sa grille pour automatiser tes commentaires. »

### « Recevoir les productions »
11. Phrase de la démarche : « Range chaque production reçue sous le nom de son étudiant·e, évalue-la, puis rends ta rétroaction. »
12. Étape 4 : « Rendre tes rétroactions » ; « Exporte tes rétroactions en PDF, puis remets-les à tes étudiant·es. » ; boutons « Rendre », puis « Voir l'export »
13. Titre de l'écran : « Rends tes rétroactions »
14. « Seules les évaluations verrouillées partent. Chacun·e reçoit un PDF : sa production annotée et sa synthèse, ou sa synthèse seule s'il n'y a pas de fichier. »
15. « 3 rétroactions prêtes à rendre » (« 1 rétroaction prête à rendre ») ; à l'accueil, une fois fait : « exportées »
16. « Aucune évaluation n'est encore verrouillée. »
17. Bouton « Exporter les rétroactions » ; dessous : « L'écran de l'export s'ouvre, la production déjà choisie. Touche « Exporter pour Léa ». »
18. Après l'export : « [nom de la production] : tes rétroactions sont exportées. »
19. « Dernier geste, hors de l'application : remettre les PDF. Chaque PDF porte dans son nom le nom et le DA de l'étudiant·e. »

### « Automatiser tes commentaires »
20. Phrase : « Règle un critère qui compte ce que tu relèves, puis laisse l'application écrire le commentaire. »
21. Étape 1 : « Ton critère algorithmique » ; « Dans ta grille, règle ce que tu comptes, tes codes et la note. » ; « Commencer », puis « Revoir »
22. Étape 2 : « Une première production » ; « Pose tes codes sur une production : le commentaire s'écrit. » ; « Continuer », puis « Refaire »

### Aide et « Construire une note »
23. Aide : « Pour voir ces gestes un à un, dans la démonstration : [Voir la visite guidée] »
24. « Pour comparer les trois familles avant de choisir, sur une classe fictive : [Voir le parcours « Choisir ta pratique de notation »] »

### Bulles qui nommaient un parcours par son numéro
25. « … commence plutôt par le parcours « Suivre ton groupe par cibles ». » (avant : « le parcours 9, « … » »)
26. « Tu l'as fait dans la démarche « Recevoir les productions » ; les gestes sont les mêmes. » (avant : « au parcours 4 »)
27. « … comme dans l'exemple de « Préparer une production ») » (avant : « comme au parcours 3 »)
28. « … c'est l'objet de la démarche « Recevoir les productions ». » (avant : « du parcours suivant »)

### Assistant de la pratique
29. Refus : « Remplis : Nombre de jetons reprise par étudiant » et « Remplis : Durée du délai accordé (jours) »
30. Aide des seuils Par spécifications, à la suite de la phrase commune : « Il part du seuil de ton échelle. »

Les questions, réponses et aides de l'assistant sont celles de `js/questions-pratique.js`, validées le 31 déc.

## Suppositions

- L'ordre des cinq parcours gardés est leur ancien ordre relatif.
- La chaîne des exemples reste : un exemple qui a besoin d'un autre le dit et offre de le lancer.
- « Automatiser tes commentaires » est une fiche qui lance le guide en bulles d'avant, sans écrans de démarche à elle.
- Dans l'assistant : le champ des jetons de reprise porte les mots de la démarche ; « Non, aucune » passe avant « Oui… »
  (ordre de la source) ; « utiliser des jetons » n'est plus coché d'avance.
- « Rendre tes rétroactions » se coche quand l'export est lancé avec la production de la démarche choisie.

## Limites connues

- L'exemple d'« Évaluer » n'est pas découpé : grille, cartouche et production lancent le même exemple entier.
- Les « Nous faisons » des parcours retirés (classe, évaluer, recevoir, données) ne sont plus atteignables mais restent
  dans le code ; les anciens bancs les jouent par un harnais à dix parcours. *Inscrit* : à retirer dans un lot à part.
- Les bulles des exemples disent encore « ce parcours ».
- Safari et iPad : pas éprouvés.

## Vérifications

- Vitest complet : 1 262 fichiers, 17 828 essais verts.
- Chromium : bancs de l'assistant, des démarches et des parcours touchés verts. Rouges identiques sur la base : bulle-sur-telephone,
  bulle-et-bandeau, en-tete-epure, ortho-lot-3-navigation-et-menu, demarrage-attend-la-base-1363, fiche-composee (essai D).
