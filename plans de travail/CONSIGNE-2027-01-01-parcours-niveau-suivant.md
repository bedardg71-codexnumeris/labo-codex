# Consigne — le parcours « Viser le niveau suivant » (1.324)

**1er janvier 2027.** Cadrage et textes décidés avec Grégoire le même jour, dans le fil « Revoir les parcours assistés ».
Codé en brouillon sur `lot/parcours-niveau-suivant` : ni fusion ni mise en ligne sans son accord.

## Ce que le parcours développe

Une APPROCHE, par la modélisation puis la pratique guidée : lire, dans une production, où en est la compréhension sur
un critère, puis écrire une rétroaction qui mène vers le niveau suivant.

- La taxonomie SOLO (Biggs et Collis, 1982) est la lunette de l'ENSEIGNANT·E. Les bulles la citent et nomment ses cinq
  niveaux (Grégoire, 19 h 27 : « je ne les ai pas inventés » ; 19 h 30 : l'enseignant·e doit les connaître « pour pouvoir
  modéliser le passage et le pratiquer en pratique guidée et le favoriser en pratique autonome »). L'étudiant·e n'a pas
  à les connaître : aucun mot de niveau SOLO dans la rétroaction, aucune phrase toute faite par niveau.
- L'application ne calcule ni n'affiche le niveau SOLO d'une production dans ce parcours : la personne lit elle-même. Le parcours ne dépend donc ni
  du réglage SOLO ni des niveaux SOLO d'une échelle.
- Un seul critère à la fois. L'application suggère celui qui est au niveau le plus bas ; la personne le garde ou en
  prend un autre.
- La rétroaction tient en trois éléments : où l'étudiant·e en est ; ce qui est attendu de plus ; un geste concret pour
  la prochaine production. C'est la personne qui l'écrit : le parcours guide sans écrire.
- La lecture suit quatre questions, dans l'ordre. La première à laquelle la production ne répond pas encore montre le
  niveau suivant à viser. Quand la production répond aux quatre, la rétroaction nomme ce qui est réussi, sans rien
  imposer de plus ; l'enseignant·e peut y ajouter à la main une question qui invite à aller plus loin.
- Vocabulaire : « niveau suivant », « passer », « saut ». Jamais « pas », jamais « palier ».
- L'exemple est en littérature (« Deux-Rives », les trois productions fictives de la démo). Les explications doivent
  favoriser le transfert vers une autre discipline ; l'abstrait étendu se reconnaît aussi à cette capacité de transfert.

## Les 42 textes, validés par Grégoire le 1er janvier 2027

Un texte par ligne, précédé de son numéro. La sentinelle
`tests/unit/sentinelle-parcours-niveau-suivant-2027-01-01.test.js` confronte ces lignes au code, dans les deux sens.

Validés en deux temps : les 34 textes d'origine à 18 h 05 ; puis, après son essai de l'aperçu (19 h 13 à 19 h 38), le
champ nommé (texte 40), la référence à Biggs et Collis, trois citations de leur livre (passages choisis par lui, vérifiés au
texte anglais, traduits par Claude) et les cinq niveaux nommés, le rappel de la
question en tête de chaque diagnostic, et la bulle d'Antilope Vaillante scindée en deux. La première bulle est scindée
aussi (choix de Claude : son texte ne tenait plus à l'écran).

### Au panneau

[1] Viser le niveau suivant
[2] De la lecture d'une production à une rétroaction qui dit quoi faire ensuite.
[3] À la fin de ce parcours, tu seras en mesure de voir où se situe un résultat en fonction de sa structure, puis de préparer une rétroaction qui aidera l'étudiant·e à passer au niveau suivant.
[4] Objectif atteint : tu es en mesure de voir où se situe un résultat en fonction de sa structure, puis de préparer une rétroaction qui aidera l'étudiant·e à passer au niveau suivant.

### « Je regarde », neuf bulles

Bulle M1 « Une lunette pour toi »
[5] Dans la démo, tu relis trois productions de ton deuxième groupe. Pas de souci, tes données restent intactes.
[6] Quand tu évalues, tu sais déjà si un critère est réussi. Ici, tu t'exerces à repérer le niveau de compréhension que montre une production.
[7] Biggs et Collis le disent ainsi : « C'est sur la question d'aider à spécifier “à quel niveau de qualité” que la taxonomie SOLO peut être utile. » (1982, p. 164)

Bulle M2 « La taxonomie SOLO »
[8] Cette lecture ne vient pas de Luciole : c'est la taxonomie SOLO de Biggs et Collis (Evaluating the Quality of Learning, 1982). Elle « peut être appliquée pour évaluer la qualité de l'apprentissage dans une grande variété de situations scolaires et universitaires, dans la plupart des matières » (p. xi).
[9] Elle décrit cinq niveaux de compréhension : préstructurel, unistructurel, multistructurel, relationnel, abstrait étendu.
[10] Ces mots sont pour toi. L'étudiant·e n'a pas à les connaître, et aucun n'est requis dans ta rétroaction. Par contre, même sans les nommer, tu peux très bien définir les niveaux d'une échelle de performance d'après cette taxonomie.
[11] L'exemple est en littérature, mais les niveaux ne décrivent pas une discipline : ils décrivent ce qu'une réponse fait de ses éléments. Un calcul, un diagnostic ou une étude de cas se lisent avec les mêmes questions.

Bulle M3 « Quatre questions, dans l'ordre »
[12] La réponse est-elle pertinente ? Sinon : préstructurel.
[13] Combien d'éléments justes sont reconnus ? Un seul ou quelques-uns : unistructurel. Plusieurs : multistructurel.
[14] Ces éléments sont-ils reliés : comparés, regroupés, pesés ? Si oui : relationnel.
[15] La réflexion dépasse-t-elle ce qui est donné, au point de valoir ailleurs ? Si oui : abstrait étendu.
[16] La première question à laquelle la production ne répond pas encore montre le niveau suivant à viser.
[17] Tu évalues une réponse, pas une personne : le niveau SOLO ne vise pas « un trait stable de l'individu », mais « la qualité d'une réponse spécifique à un stade donné de son apprentissage » (p. 186).

Bulle M4 « Tapir Doux : quelques éléments »
[18] Deuxième question : combien d'éléments justes sont reconnus ?
[19] Sept notes : « elle est vieille », « contraste ? ». Elles sont justes, mais peu nombreuses. D'autres éléments comparables ne sont pas vus.
[20] Quelques éléments isolés : le niveau est unistructurel. Pour passer au niveau suivant : en relever d'autres.

Bulle M5 « Loutre Enjouée : des éléments côte à côte »
[21] Troisième question : ces éléments sont-ils reliés ?
[22] Une vingtaine d'éléments, bien nommés : « motif : novembre x6 », « durée : 12 ans ».
[23] Ils sont énumérés l'un après l'autre. Les pièces du puzzle sont là, sans l'image d'ensemble.
[24] Plusieurs éléments, sans lien entre eux : le niveau est multistructurel. Pour passer au niveau suivant : les relier.

Bulle M6 « Antilope Vaillante : des éléments reliés »
[25] Troisième question : ces éléments sont-ils reliés ?
[26] Oui : deux éléments rapprochés donnent une idée, « 2011 + 12 ans : le calendrier s'est arrêté au départ de Bébert ». Le niveau est relationnel.

Bulle M7 « Antilope Vaillante : une note qui va plus loin »
[27] Quatrième question : la réflexion dépasse-t-elle ce qui est donné ?
[28] Une note va plus loin : « Elle ment mais c'est aussi vrai. Elle arrange un peu la vie pour vivre avec la mort. » Elle ne parle plus seulement du texte.
[29] C'est l'amorce de l'abstrait étendu : une idée qui vaut hors du texte et peut se transférer ailleurs. Ce saut est un peu plus rare. Il est parfois lié à la maturité de l'étudiant·e. Tu peux l'encourager, mais il ne faut pas le forcer.

Bulle M8 « La rétroaction de Loutre Enjouée »
[30] Trois phrases : où elle en est, ce qui est attendu de plus, un geste pour la prochaine production. Elles s'écrivent dans les mots du critère.
[31] Regarde l'exemple se remplir : touche « Remplir »
[32] Tu as relevé beaucoup d'éléments justes et tu les nommes bien : le motif de novembre, les bottes, les paires. Pour l'instant, ils sont placés l'un après l'autre. Dans ta prochaine analyse, choisis-en deux et écris ce que leur rapprochement fait voir.

Bulle M9 « Quand tout y est »
[33] Quand la production répond aux quatre questions, ta rétroaction nomme ce qui est réussi, sans rien imposer de plus.
[34] Tu peux y ajouter une question qui invite à aller plus loin. Par exemple : « On dirait que le personnage a mis sa vie en scène, tu ne trouves pas ? Pourquoi faire ? »

### « Nous faisons », cinq bulles

Bulle P1 « Une production évaluée »
[35] Ouvre l'évaluation d'une production que tu as déjà évaluée.
[36] Évalue d'abord une production : ce parcours part d'une évaluation faite.

Bulle P2 « Le critère à travailler »
[37] L'application te propose le critère au niveau le plus bas : [nom du critère].
[38] C'est une suggestion. Garde-le, ou prends celui qui aidera le plus cet·te étudiant·e.

Bulle P3 « Lis la production »
[39] La production sous les yeux, réponds pour toi aux quatre questions, dans l'ordre.

(Suivent, dans cette bulle, les quatre questions et la phrase qui les suit, textes 12 à 16.)

Bulle P4 « Écris ta rétroaction »
[40] Dans « Un mot pour ton étudiant·e », écris trois phrases : où elle ou il en est, ce qui est attendu de plus, un geste concret pour la prochaine production.
[41] Écris dans les mots de ton critère et de ta discipline. Les noms des niveaux restent pour toi.

Bulle P5 « Viser le niveau suivant »
[42] Ta rétroaction partira avec le PDF. Tu peux la retoucher tant que l'évaluation n'est pas verrouillée.

Le texte 36 est le refus de « Nous faisons » quand aucune évaluation n'est faite. Le texte 32 est la rétroaction modèle,
écrite pour Loutre Enjouée sur le critère « Nuance ».

## Ce que Claude a tranché en codant (à confirmer ou à corriger)

1. **« Je regarde » montre les trois pages dans une liseuse**, posée par-dessus la page, en lecture seule. Motif : dans
   la démo, ces trois productions ne sont reçues et évaluées qu'après trois autres exemples ; piloter les vrais écrans
   d'évaluation pour les trois aurait lié ce parcours à cette chaîne. Le modèle n'écrit donc RIEN, ni dans la démo ni
   ailleurs : « Remplir » pose la rétroaction modèle dans la liseuse seulement.
2. **Le champ désigné à la bulle P4 est « Un mot pour ton étudiant·e »**, pas la rétroaction générée. Mesuré en codant :
   la rétroaction générée, une fois réécrite à la main, ne va pas sur le PDF (l'application le dit elle-même) ; « Un mot
   pour ton étudiant·e » est le seul champ écrit à la main qui s'y imprime. Le cadrage nommait l'autre champ, par erreur
   de Claude. Le texte 40 nomme donc ce champ (Grégoire, 1er janv. 2027, 19 h 13 : « Oui, nommer ce champ »).
3. **Le critère suggéré** : celui dont le niveau est le plus bas dans l'échelle de l'évaluation ouverte ; à égalité, le
   premier de la grille. Sans niveau lisible, la phrase 29 ne paraît pas.
4. **La bulle P1 attend** que la personne ouvre elle-même une évaluation (elle avance seule) ; refermée en route, le
   parcours y revient.
5. **Place au panneau** : quatrième, après « Lire ta classe et intervenir ». Grand écran seulement.
6. Les bulles ne recueillent aucune réponse aux quatre questions.
7. Le titre de la bulle P5 est le titre du parcours ; le titre de la liseuse (« … · production sur « Deux-Rives » »),
   l'étiquette « Rétroaction · critère « Nuance » » et « La rétroaction s'écrira ici. » sont hors des textes numérotés :
   validés par Grégoire le 1er janv. 2027, 19 h 14. Les titres des bulles M2, « La taxonomie SOLO », et M7, « Antilope Vaillante : une
   note qui va plus loin », sont de Claude : validés par Grégoire le 1er janv. 2027, 20 h 17.
8. **Sous le zoom** (2 janv. 2027, trouvé sur la 1.322) : « Remplir » agissait, mais la bulle ne changeait qu'au retour
   à la taille normale. Corrigé dans le moteur (`suivreLignes`, `js/parcours-moteur.js`) : la bulle se récrit sur place,
   sans se replacer. Limite assumée : récrite plus longue sous le zoom, elle peut dépasser le bas de l'écran jusqu'au
   retour à l'échelle 1, où la sonde la replace. Zoom simulé dans les bancs ; le pincement réel se juge sur l'iPad.

## La page d'Antilope Vaillante

Refaite par la fabrique (`plans de travail/materiel-2026-11-17-copies-deux-rives/fabrique/`), avec UNE note de plus, en
marge de « — C'est à mon homme. Y est parti au bois. », dans les mots de Grégoire : « Elle ment mais c'est aussi vrai.
Elle arrange un peu la vie pour vivre avec la mort. » Le texte imprimé ne bouge pas. Les exemples « Recevoir les
productions » et « Rendre tes rétroactions » lisent la même page.

## Limites connues

- Aucun exemple de réponse non pertinente (première question) : les trois productions y répondent toutes.
- Le dernier niveau n'est montré que par une note, pas par une production entière (voulu : « rare au collégial »).
- Jugé sous Chromium dans le nuage. Safari et l'iPad restent dus.
