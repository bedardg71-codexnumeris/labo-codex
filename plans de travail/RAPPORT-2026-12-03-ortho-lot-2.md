# Orthopédagogie, lot 2 : l'épisode de service et l'intervention (3 déc. 2026)

**Relais.**
- **Branche** : `lot/ortho-2-episodes-interventions`, partie de `claude/ortho-1-dossier-seance-niveau-ww6trg` (`e619167f`). Pas réunie à `main` : l'assemblage s'en charge.
- **Fait** : dans le dossier d'un·e élève, une personne seule ferme et rouvre un épisode de service, en ouvre un nouveau, crée une intervention qui répond à un besoin, y rattache ses séances (à l'inscription ou après coup), et relit le dossier par épisode et par intervention. Les trois retouches de ton essai du 2 déc. sont faites. Rejoué de bout en bout sous Chromium, à 1180 et à 820 px, en clair et en sombre.
- **↻ Le schéma est passé à la version 2** par l'amendement C (§ 10) : un champ neuf, `episodeId`, sur une observation sans séance. La version 1 se lit telle quelle. Les § 4 et 5, écrits avant, disent encore « version 1 » : le § 10 les corrige.
- **Source ou stock** : la **source** seulement. Aucun stock n'est réécrit, ni à l'ouverture ni ailleurs (§ 4).
- **Rien dans `main`. Ni bump ni changelog.**
- **Je ne me suis arrêté sur aucun des trois points d'arrêt** (§ 5).
- **Reste, hors de ma portée** : le verdict WebKit sur le Mac et l'essai sur l'iPad ; la relecture des 67 textes neufs (`TEXTES-2026-12-03-ortho-lot-2.md`).
- **Fichiers des autres sessions** : aucun de ceux que le mandat nomme. `index.html` : trois jetons `?v=` et leurs notes, rien d'autre.

Légende : **mesuré** = lu dans le code ou obtenu par une commande ; **supposé** = décidé par moi ou par Cowork, à corriger si tu le vois autrement.

---

## 1. Ce que j'ai bâti, et où

Trois fichiers de code, tous du lot 1 : `js/orthopedagogie/dossiers-service.js` (le magasin), `js/orthopedagogie/vue-orthopedagogie.js` (la vue), `css/orthopedagogie.css`. L'hôte, les modules de cibles, `rencontres.js`, `contexte.js` et les zones protégées ne sont pas touchés.

### A. L'épisode de service, à l'écran

- Le dossier montre un bloc **« Épisode de service en cours »** avec sa date de début (« Depuis le … ») et ses quatre gestes : inscrire une séance, inscrire une observation, ajouter une intervention, fermer l'épisode.
- **« Fermer l'épisode »** ouvre un formulaire à une date : celle du jour d'office, modifiable. Refusée si elle précède le début, ou si elle précède une séance de l'épisode (le refus dit la date de cette séance). Rien ne s'efface.
- Sans épisode en cours, le bloc dit **« Aucun épisode de service en cours »** et offre **« Ouvrir un nouvel épisode »** (une date de début, celle du jour d'office) et **« Rouvrir l'épisode fermé le … »**, qui défait la dernière fermeture. Les gestes « Inscrire une séance » et « Inscrire une observation » restent offerts : aucun cul-de-sac.
- **Les épisodes fermés** restent sous « Épisodes fermés », repliés, du plus récent au plus ancien, lisibles en entier (interventions, séances, observations), **sans aucun geste**.
- **L'ouverture d'office du lot 1 est gardée**, et dite à l'écran : le formulaire de séance l'annonce (« Aucun épisode de service n'est en cours. Inscrire cette séance en ouvrira un, à la date d'aujourd'hui. »), et le mot de fin le redit (« Séance inscrite. Un épisode de service s'est ouvert aujourd'hui. »).

### B. L'intervention

- **« Ajouter une intervention »**, dans l'épisode en cours : un nom, le besoin auquel elle répond (texte libre), une date de début (celle du jour d'office), une date de fin facultative.
- **Une séance se rattache à une intervention de son épisode** par un menu, dans « Nouvelle séance » : « Aucune intervention » y est offerte et choisie d'office. Le menu n'apparaît que si l'épisode a au moins une intervention.
- **Une séance déjà inscrite se rattache après coup** : chaque séance de l'épisode en cours porte un menu « Intervention », qui écrit dès qu'on change son choix, et la détache si l'on revient à « Aucune intervention ».
- **Le dossier se relit par intervention** : son nom, ses dates, son besoin, ses séances, et sous chaque séance ses observations. Puis les séances sans intervention, puis les observations sans séance.
- **« Terminer l'intervention »** pose sa date de fin ; **« Reprendre l'intervention »** la retire. Rien ne s'efface.

### C. La banque d'interventions

C'est une **lecture**, pas un stock : `DossiersService.banqueInterventions(service)` rend les noms d'interventions déjà employés dans le service (tous dossiers, tous épisodes), une fois chacun, par ordre alphabétique. Dans « Nouvelle intervention », ces noms sont offerts en boutons sous « Déjà employées dans ce service » ; en toucher un remplit le nom, **pas le besoin**, et garde ce qui est déjà écrit. Elle part vide. Aucune intervention n'est fournie d'avance. Rien n'est rangé pour elle.

### D. Les retouches de ton essai

- **Le triangle.** Tout ce qui se replie dans la vue (« N trace(s) » sous un processus, chaque épisode fermé) porte devant son mot le signe déjà en usage dans l'application : **« ▶ »**, celui des accordéons et de la bibliothèque dans `design-system.html`, qui tourne d'un quart de tour à l'ouverture (il pointe à droite fermé, vers le bas ouvert). Toute la ligne est la cible, haute de 44 px au moins. Un repli ouvert **reste ouvert** après un autre geste (il se refermait à chaque rendu au lot 1).
- **Le menu « Niveau »** part sans choix (« Choisis… »). « Aucun niveau, une simple remarque » reste une option, la dernière, et se choisit exprès. Inscrire sans avoir choisi est refusé (« Choisis un niveau, ou « Aucun niveau, une simple remarque ». »), et ce qui est déjà écrit reste.
- **Le DA provisoire** : tranché, **je le dis et je ne le montre pas**. La tête du dossier écrit « DA provisoire », sans le numéro. Un vrai DA s'affiche comme avant (« DA 2612345 »).

---

## 2. Ce que j'ai supposé

**Les deux suppositions de Cowork, tenues par le lot :**

1. **Quatre champs suffisent à une intervention** : un nom, le besoin, un début, une fin facultative. J'ai ajouté une règle : le nom **et le besoin** sont obligatoires (une intervention « répond à un besoin »).
2. **La banque est la liste des noms déjà employés dans le service**, vide au départ, remplie par l'usage ; choisir une suggestion remplit le nom, pas le besoin. Elle ne demande aucun stock à part.

**Les miennes :**

3. **Un seul épisode en cours par dossier.** En ouvrir un second, ou en rouvrir un pendant qu'un autre est en cours, est refusé.
4. **L'écran offre de rouvrir le dernier épisode fermé seulement**, et seulement quand aucun n'est en cours : c'est « défaire une fermeture faite par erreur ».
5. **Fermer avant la dernière séance de l'épisode est refusé** : cette séance se retrouverait hors de son épisode.
6. **Fermer un épisode ne touche pas ses interventions.** Une intervention sans fin y reste sans fin (affichée « Depuis le … »). Rien n'est écrit d'office.
7. **Une intervention s'ajoute à l'épisode en cours seulement**, et ne se renomme pas. Elle se termine et se reprend.
8. **Un épisode fermé se relit sans aucun geste** (ni menu, ni bouton, ni annulation). Pour y écrire, on le rouvre.
9. **Une observation sans séance se lit dans l'épisode où tombe sa date** : le plus récent qui a commencé à cette date ou avant ; si elle précède tout épisode, le plus ancien. C'est une lecture, rien n'est rangé. Datée d'un intervalle entre deux épisodes, elle paraît dans le précédent.
10. **Le menu d'une séance offre toutes les interventions de son épisode**, les terminées comprises, marquées « (terminée) ».
11. **Rattacher après coup écrit au changement du menu**, sans bouton de confirmation : le geste est léger et se défait par le même menu.
12. **Un DA provisoire se reconnaît à sa forme** (sept chiffres, le premier est 9). La fiche de l'élève ne garde aucune marque de sa fabrication : c'est le seul signe. Un vrai DA de cette forme serait dit « provisoire » (inscrit, #1343).
13. **L'inscription demande un choix de niveau une fois le processus choisi.** Sans processus, c'est « Choisis un processus. » qui parle d'abord.
14. **Les replis ouverts le restent** d'un geste à l'autre, et se referment quand on change de dossier.
15. **L'épisode ouvert d'office commence aujourd'hui**, même si la séance porte une autre date : la règle du lot 1, gardée telle quelle.
16. **Le bloc « Processus » vient après l'épisode en cours**, avant les épisodes fermés : le dernier niveau traverse les épisodes.
17. **Cinq textes du lot 1 sont retirés** (12, 13, 27, 28, 30) : la relecture par épisode remplace le journal à plat. `relireDossier` rend `episodes` à la place de `journal`. Le banc du lot 1 est adapté sur ces points.
18. **Les jetons `?v=`** des trois fichiers passent à `20261129b`, sur la règle déjà suivie au lot 1.

---

## 3. Le DA provisoire : pourquoi le mot, pas le numéro

Mesuré : `js/rencontres.js` fabrique un numéro (`9` suivi de six chiffres tirés de l'horloge) pour un·e élève inscrit·e sans DA, et la fiche rangée ne garde aucune marque (`daProvisoire` n'est porté que le temps de la lecture de la liste). Ce numéro ne veut rien dire pour personne. Le montrer précédé de « DA » le faisait passer pour un vrai. Le montrer suivi de « provisoire » aurait gardé à l'écran un nombre sans usage. Le mot seul dit ce qu'il y a à savoir : cet·te élève n'a pas encore de DA dans l'application.

---

## 4. Source ou stock

**Je touche la source. Je ne touche aucun stock.**

- **Le schéma reste à la version 1.** Le lot remplit trois champs que le lot 1 avait prévus et laissés vides : `episode.fin`, `episode.interventions`, `seance.interventionId`. La forme d'une intervention (`{ id, nom, besoin, debut, fin, horodatage }`) se fixe ici, dans une liste qui était vide partout.
- **Rien n'est écrit à l'ouverture.** Mesuré (essai E0) : un stock tel que le lot 1 l'écrivait se relit par épisode, et le journal des écritures reste vide.
- **Chaque écriture suit un geste**, et ne touche que ce que le geste nomme. Mesuré (essais E2 et E7) : rouvrir un épisode rend le dossier identique à celui d'avant la fermeture ; rattacher une séance ne change que `interventionId` de cette séance, le reste du service étant identique à l'octet.
- **Le stock qui existe** : celui de ton essai du 2 déc. sur l'aperçu du lot 1, et rien chez les gens (le lot 1 n'est pas en ligne). Il se lit tel quel : un dossier, un épisode en cours, des séances sans intervention.
- **La banque et l'épisode d'une observation sans séance sont des lectures.** Aucun champ, aucune clé.

---

## 5. Les trois points d'arrêt du mandat

1. **Une zone protégée ?** Non. `js/config.js`, `js/navigation.js` et `noms_stables.json` ne sont pas touchés (mesuré : `git diff` vide sur les trois ; les empreintes épinglées par `vue-simple.test.js` tiennent).
2. **Rattacher une séance à une intervention oblige-t-il à réécrire des séances déjà inscrites ?** Non. Chaque séance porte `interventionId` depuis le lot 1, vide. Le rattachement pose ce champ sur **une** séance, au geste. Aucune autre n'est lue pour être réécrite.
3. **La relecture par intervention tient-elle avec les observations sans séance ?** Oui. Une observation sans séance n'appartient à aucune intervention, par construction : elle se lit à part, dans son épisode, sous « Observations sans séance », à sa date. Mesuré (essai E8) : chaque observation du dossier se lit une fois, et une seule ; aucune de celles qui paraissent sous une intervention n'est sans séance.

---

## 6. Ce que j'ai inscrit (BACKLOG)

- **#1342**, la suite du chantier : les points 1 (fermer et rouvrir un épisode) et 2 (les interventions et leur banque) sont marqués faits. Restent hors du lot, non commencés : les tampons dans la vue ; les codes sur une copie et le diagnostic ; les indices ; les sous-groupes ; le remplacement d'une orthopédagogue ; la branche des codes en lettres ; et deux ajouts de ton mandat, **une échelle par processus** et **une démo de l'orthopédagogie**.
- **#1341**, la Réserve : inchangé.
- **#1343**, les limites : cinq de plus (une intervention ne se renomme pas ; elle s'ajoute à l'épisode en cours seulement ; fermer un épisode laisse ses interventions sans fin ; l'épisode d'une observation sans séance est une lecture par date ; le DA provisoire se reconnaît à sa forme).

Aucune trouvaille hors de mon lot dans ce passage.

---

## 7. Mesures

- **Vitest** (depuis `tests/`) : **1 002 fichiers, 13 476 essais, tous verts** (lot 1 : 13 446). Banc neuf : `tests/unit/ortho-lot-2-episodes-interventions-2026-12-03.test.js`, 30 essais. Le banc du lot 1 garde ses 36 essais, dont trois adaptés à la relecture par épisode.
- **Playwright, Chromium seulement** : banc neuf `tests/integration/ortho-lot-2-episodes-interventions.spec.js`, **5 essais verts** : le chemin enchaîné à 1180 px en clair, à 820 px en clair, à 1180 px en sombre, à 820 px en sombre, et « ce qui se défait » (rouvrir, terminer et reprendre, l'ouverture d'office, un vrai DA). Le banc du lot 1, adapté : 3 essais verts.
- **Non mesuré** : WebKit, l'iPad.
- **Complexité** : aucune fonction neuve au-dessus de 15 (la sentinelle tient son compte).
- **Sécurité** : le nom et le besoin d'une intervention passent par `echapperHtml` (essai E11, le rendu relu par jsdom) ; aucun gestionnaire en ligne ; aucun `console.log`.

### Break-test

Chaque altération a été faite dans le code, le banc lancé, le rouge constaté, puis défaite.

**Vitest, 30 altérations, toutes vues au premier essai.** L1 fermer avant une séance passe · L2 rouvrir malgré un épisode en cours · L3 ouvrir un second épisode en cours · L4 l'ouverture d'office n'est plus dite · L5 le besoin n'est plus exigé · L6 rattacher à une intervention d'un autre épisode · L7 inscrire une séance sur une intervention d'un autre épisode · L8 les observations sans séance dans tous les épisodes · L9 les épisodes dans l'ordre du stock · L10 la banque avec des doublons · L11 tout DA qui commence par 9 dit provisoire · L12 la version monte à 2 · L13 terminer n'écrit rien · L14 reprendre n'écrit rien · L15 fermer efface les séances · L16 une séance qui nomme une intervention disparue se perd · L17 rattacher réécrit un autre champ de la séance · L18 le triangle devient « ▼ » · L19 un repli ouvert se referme au rendu · L20 inscrire sans choix de niveau passe · L21 le DA provisoire montre son numéro · L22 un épisode fermé porte des gestes · L23 la suggestion remplit aussi le besoin · L24 le nom d'une intervention non échappé · L25 le besoin non échappé · L26 la séance neuve part rattachée · L27 l'avis d'ouverture d'office absent · L28 le menu « Niveau » sans son départ vide · L29 la valeur « aucun niveau » rangée telle quelle · L30 le mot de fin ne dit pas l'épisode ouvert.

**Playwright, Chromium, 12 altérations, toutes vues au premier essai** (sur 5 essais : le nombre de rouges entre parenthèses). Q1 le triangle ne tourne plus à l'ouverture (4) · Q2 le titre d'un repli haut de 28 px (5) · Q3 le menu d'une séance large de 1 400 px (5) · Q4 « Rouvrir » absent quand aucun épisode n'est en cours (5) · Q5 rouvrir efface les interventions (1) · Q6 la banque n'offre rien (4) · Q7 le menu d'une séance ne rattache pas (4) · Q8 la date du jour n'est plus proposée (5) · Q9 l'épisode en cours ne montre pas son contenu (5) · Q10 les épisodes fermés ne s'affichent pas (4) · Q11 inscrire sans choix de niveau passe (4) · Q12 « Nouvelle séance » n'offre pas l'intervention (4).

---

## 8. Gestes pour Grégoire

**Un chemin, sur l'iPad, depuis un espace vide, qui enchaîne le lot 1 et le lot 2. Quinze gestes.** Je l'ai rejoué moi-même de bout en bout sous Chromium avant de l'écrire, à 820 et à 1180 px, en clair et en sombre, drapeau des bancs éteint : c'est le banc `ortho-lot-2-episodes-interventions.spec.js`, mêmes gestes, mêmes mots. Ce que seul l'iPad dira : Safari, le toucher sur les triangles, le clavier, le sélecteur de date.

Élève, besoin, intervention et processus fictifs. L'aperçu s'ouvre sur un espace vide.

| # | Geste | Ce que tu dois voir |
|---|---|---|
| 1 | Ouvre l'aperçu dans Safari, puis menu ☰ › « **Vue d'orthopédagogie** » (sous-titre : « Crée ton service d'orthopédagogie »). | Les trois questions, sous le titre « Vue d'orthopédagogie », avec « Revenir sans créer ». Tu n'es pas passé par la vue étendue. |
| 2 | Dates : 24 août et 18 déc. 2026. Nom : « Aide en français (fictif) ». Élèves : « Zoé Tremblay-Fictif », puis à la ligne « 2612345 ; Inventé ; Yan ». « Créer mon service d'orthopédagogie ». | La vue d'orthopédagogie s'ouvre d'elle-même : deux « Élèves sans dossier ». |
| 3 | « Processus et échelle » › « Ajouter un processus ». Nom : « Réviser son texte ». Critère : « Relit à voix haute ». « Enregistrer le processus ». | Le processus dans la liste, « 1 critère ». |
| 4 | « Dossiers » › sur la ligne de Zoé, « Ouvrir le dossier ». | « **DA provisoire** · Dossier ouvert le … ». Le bloc « **Épisode de service en cours** », « Depuis le … », et ses quatre gestes. |
| 5 | « Ajouter une intervention ». Nom : « Atelier de relecture guidée (fictif) ». Besoin : « Relire son texte sans aide (besoin fictif). ». « Ajouter l'intervention ». | La date de début est celle du jour, la date de fin est vide. Aucune suggestion (la banque est vide). Après : l'intervention sous « Interventions », son besoin, « Aucune séance rattachée pour l'instant. ». |
| 6 | « Inscrire une séance ». Menu « Intervention » : il est sur « Aucune intervention » ; choisis l'atelier. Écris : « Relecture d'un paragraphe écrit la semaine passée. ». « Inscrire la séance ». | La séance paraît **sous l'intervention**. |
| 7 | Dans cette séance, « Inscrire une observation dans cette séance ». Processus : « Réviser son texte ». Coche « Relit à voix haute ». **Laisse « Niveau » sur « Choisis… »** et touche « Inscrire l'observation ». | Refus : « Choisis un niveau, ou « Aucun niveau, une simple remarque ». ». Ta coche est toujours là. |
| 8 | Niveau : « Acquis ». « Inscrire l'observation ». | Sous la séance : « Réviser son texte », « Acquis ». Sous « Processus » : dernier niveau inscrit « Acquis ». |
| 9 | Sous « Processus », touche « **▶ 1 trace** ». | Le triangle pointe vers le bas, la trace s'ouvre : sa date, « Acquis », sa séance, le critère coché. |
| 10 | « Fermer l'épisode ». La date du jour est proposée ; laisse-la. « Fermer l'épisode ». | « Épisode fermé. Il reste au dossier, sous « Épisodes fermés ». ». Le bloc du haut dit « Aucun épisode de service en cours ». La trace ouverte au geste 9 l'est encore. |
| 11 | Sous « Épisodes fermés », touche « **▶ Épisode de service du … au …** ». | L'épisode se déplie : l'intervention, son besoin, sa séance, l'observation. Aucun bouton, aucun menu. |
| 12 | « Ouvrir un nouvel épisode » › « Ouvrir l'épisode ». | « Épisode ouvert. ». De nouveau « Épisode de service en cours », vide. |
| 13 | « Ajouter une intervention ». Sous « Déjà employées dans ce service », touche « Atelier de relecture guidée (fictif) ». Besoin : « Relire un texte plus long (besoin fictif). ». « Ajouter l'intervention ». | Le nom se remplit seul ; le besoin reste vide jusqu'à ce que tu l'écrives. |
| 14 | « Inscrire une séance », sans toucher au menu. Écris : « Première séance du nouvel épisode. ». « Inscrire la séance ». Puis, sur cette séance, menu « Intervention » : choisis l'atelier. | La séance paraît d'abord sous « Séances sans intervention ». Après le menu : « Séance rattachée à « Atelier de relecture guidée (fictif) ». », et elle passe sous l'intervention. |
| 15 | Relis le dossier de haut en bas, puis recharge la page et « Relire le dossier ». | L'épisode en cours et son intervention ; « Processus », dernier niveau « Acquis » ; l'épisode fermé, replié. **Aucune note, aucun pourcentage.** Après le rechargement : le même dossier. |

**↻ Amendement du 2 déc.** : les gestes 1 et 2 passent par le menu ☰ (§ 9). L'ancien chemin reste et mène au même écran : menu ☰ › « Vue étendue », puis, sur l'accueil, « Tu es orthopédagogue ? » › « Commencer ». Les gestes 3 à 15 ne changent pas.

**Trois gestes de plus, hors de la trame**, si une question vient lundi : « Rouvrir l'épisode fermé le … » (offert quand aucun épisode n'est en cours ; il défait la fermeture) ; « Terminer l'intervention » puis « Reprendre l'intervention » ; « Inscrire une séance » quand aucun épisode n'est en cours (l'écran annonce qu'un épisode s'ouvrira).

**Ce que je te demande de regarder en particulier** : le toucher sur les deux triangles ; le sélecteur de date de Safari dans « Fermer l'épisode » et « Nouvelle intervention » ; le menu « Intervention » d'une séance, qui écrit dès qu'on change son choix ; le thème sombre.

---

## 9. Amendement du 2 déc. : l'entrée par le menu ☰, et le rapport « Signaler »

Même branche, deux commits à part. Rien de ce que le § 8 décrit n'est cassé : les bancs des lots 1 et 2 sont rejoués verts après l'amendement (8 essais), et seuls les gestes 1 et 2 changent de forme.

### A. La ligne « Vue d'orthopédagogie » est toujours dans le menu ☰

- **Elle y est toujours**, à côté de « Vue simple » et « Vue étendue », en vue simple comme en vue étendue, avec ou sans service. Sous-titre sans service : « Crée ton service d'orthopédagogie » (ton texte) ; avec : « Tes dossiers et tes séances ».
- **Sans service, elle mène droit aux trois questions**, dessinées par la même fonction que celles de l'accueil et de Suivi (`afficherTroisQuestions`, `js/rencontres.js`), dans un autre conteneur : pas une copie. Créer le service ouvre la vue.
- **Où elles se montrent** (supposé, à dire) : dans l'hôte de la vue d'orthopédagogie, pas dans Suivi. Mesuré : en vue simple, la navigation ramène d'office à ses propres écrans toute page de la vue étendue (`_surSectionEtendue`, `js/vue-simple.js`), et la page de Suivi ne s'y affiche pas. Pour que la ligne mène au même endroit depuis les deux vues, sans changer la vue mémorisée sur l'appareil, les trois questions s'ouvrent sous le titre « Vue d'orthopédagogie », avec un bouton « Revenir sans créer » qui ramène à l'accueil de la vue où l'on était. Rien n'est mémorisé.
- **Avec plusieurs services** (tranché) : si le contexte actif est un service, sa vue s'ouvre. Si le contexte est un cours et que le trimestre a **un** service, il devient le contexte actif et sa vue s'ouvre. S'il en a **plusieurs**, un écran les liste (« Choisis ton service ») : je n'en choisis pas un à ta place.
- **La carte « Tu es orthopédagogue ? » de l'accueil reste**, second chemin vers les mêmes questions. Un champ des trois questions ne se trouve jamais deux fois dans la page (ses identifiants sont lus par la création) : les ouvrir par le menu vide celles de Suivi.
- **Zones protégées** : aucune n'est touchée. `js/vue-simple.js` non plus : la ligne se montre en vue simple par une règle de `css/orthopedagogie.css`, plus précise que celle de `css/vue-simple.css`.
- **Fichiers** : `js/orthopedagogie/hote-orthopedagogie.js`, `js/rencontres.js` (deux lectures exportées), `css/orthopedagogie.css`.
- **Banc** : `tests/integration/ortho-menu-vue-orthopedagogie.spec.js`, 2 essais (espace vide en vue simple › ☰ › la ligne › les trois questions › la vue ouverte, puis le menu dans les deux sens ; la même entrée depuis la vue étendue). `destinationDuMenu` (les quatre cas) est tenue par Vitest (M13). **Non joué au navigateur** : le cas à un service inactif et le cas à plusieurs services, tenus par la fonction pure seulement.

### B. Le rapport « Signaler » (`js/rapport-bug.js`), pour tous

1. **Le journal garde 100 actions** (il en gardait 20). « Copier le rapport » et « Enregistrer » portent les 100 lignes (mesuré, essai R2).
2. **L'écran affiché entre au journal** : une ligne « écran » quand la vue, la section, la sous-section, ou l'écran de la vue d'orthopédagogie change (dossiers, un dossier, processus et échelle, création du service, et le type du formulaire ouvert). Une fois par changement. **Le point unique** : la page elle-même. La navigation pose « active » sur une section, les vues posent leur classe sur le `<body>`, la vue d'orthopédagogie redessine son hôte : un seul observateur (`MutationObserver`) regarde ces trois endroits. Aucune fonction n'est interceptée (#587) ; le module ne nomme même pas `afficherSection`.
   **Règle #1075** : le type d'écran seulement. Des identifiants de section du code, et pour la vue d'orthopédagogie des mots fixes pris dans une liste fermée. Mesuré (essai R5) : un nom d'élève, un texte saisi ou un identifiant de dossier présents dans la page n'entrent pas ; une suite de cinq chiffres ou plus est masquée.
3. **La fenêtre et le zoom.** **Ce qui y était déjà** : la taille de l'écran et le rapport de pixels (`Écran: 1920x1080 (1.25x)`). **Ajouté** : `Fenêtre: 1180x820 (fenêtre entière 1200x900, zoom tactile 1x)`. Le zoom du navigateur de bureau (Ctrl +) n'a pas de lecture directe : il se lit dans le rapport de pixels de la ligne « Écran » et dans l'écart entre la fenêtre entière et sa zone d'affichage. Le zoom au pincement, lui, se lit (`visualViewport.scale`).
4. **La sentinelle #1280 reste verte** (les clics faits dans la fenêtre du rapport n'entrent pas au journal), et le banc neuf le retient aussi (R7).
5. **« 20 dernières actions »** : aucun texte de la fenêtre ni de l'Aide ne le dit. La bulle du bouton « Signaler » le disait : elle dit 100. Sa dernière phrase est périmée depuis #1075 (voir TEXTES) : non touchée.

**Ce que j'ai constaté sur la troncature de la voie courriel.** L'application ne tronquait rien elle-même. Deux cas, mesurés dans le code puis au banc (R3) :
- **avec le presse-papiers** (le cas ordinaire sur une page servie en HTTPS ; supposé pour Edge, que je n’ai pas essayé) : dès que l'adresse `mailto:` dépasse 1 800 caractères, le rapport **entier** est copié et le courriel dit de le coller. Rien n'est coupé, les 100 actions y sont. Avec 100 lignes, ce sera presque toujours ce cas ;
- **sans presse-papiers** : l'adresse entière était remise telle quelle au logiciel de courriel, qui la coupe **par la fin**. La fin du rapport, ce sont les erreurs et la description, et, dans le journal, les actions les plus **récentes** : c'était l'inverse de ce que tu veux. **Corrigé** : dans ce cas seulement, le corps du courriel ne garde que les 20 actions les plus récentes et le dit (« 20 sur 100, les plus récentes ») ; le rapport archivé reste entier. Limite qui reste : même ainsi raccourci, un rapport peut dépasser ce que le logiciel de courriel accepte, et sa fin (les erreurs, la description) serait alors coupée par lui, comme avant ce lot.

### Mesures et break-test de l'amendement

- **Vitest** : 1 003 fichiers, 13 488 essais, tous verts. Banc neuf : `tests/unit/rapport-bug-cent-actions-et-ecran-2026-12-02.test.js`, 11 essais.
- **Playwright, Chromium** : les trois bancs de l'orthopédagogie, 10 essais verts.
- **Complexité** : `envoyerRapportParCourriel` passait de 15 à 17 ; la coupe est sortie dans `raccourcirSansPressePapiers`, elle est à 14.
- **Break-test, 18 altérations, toutes vues** (deux au second essai). Rapport : S1 le journal revient à 20 · S2 la coupe garde les plus anciennes · S3 une ligne « écran » à chaque rendu · S4 et S5 le type d'écran et de formulaire lus tels quels dans la page · S6 la ligne « Fenêtre » absente · S7 l'hôte de la vue non observé · S8 les sections non observées · S9 le filtre #1280 retiré · S10 le courriel sans presse-papiers non raccourci · S11 les suites de chiffres non masquées. Menu : A1 la ligne absente en vue simple · A2 le menu mène à Suivi au lieu des trois questions · A3 l'écran de création emporté par un suivi du contexte (**0 rouge au premier essai** : le banc ne déclenchait aucun suivi ; il en déclenche un) · A4 le sous-titre « sans service » jamais dit · A5 « Revenir sans créer » bascule en vue étendue · A6 les trois questions en double dans la page (**0 rouge au premier essai** : le banc n'ouvrait pas d'abord celles de Suivi ; il le fait) · A7 un seul service inactif mène aux trois questions.

---

## 10. Amendement C : une observation sans séance garde l'épisode de son inscription (2 déc.)

**Vécu par toi à 13 h 57** : une observation sans séance inscrite le 2 déc. dans l'épisode 1 ; l'épisode fermé le 2 déc. ; un nouvel épisode ouvert le 2 déc. Le nouvel épisode, censé être vide, montrait cette observation.

**Ta cause supposée est la bonne** (mesuré). Je rangeais une observation sans séance dans l'épisode où tombe sa date, « le plus récent qui a commencé à cette date ou avant » (ma supposition 9, § 2) : le 2 déc. tombait dans les deux épisodes, et le plus récent l'emportait. C'était un défaut de mon lot.

**Corrigé selon ta décision.** Une observation sans séance appartient à l'épisode en cours au moment où on l'inscrit, et n'en change plus.

- **Le schéma n'avait pas de champ pour le dire : il passe à la version 2.** Un champ neuf, `episodeId`, sur une observation sans séance. La version monte dans la donnée (`version: 2`).
- **La version 1 se lit sans rien réécrire.** Rien n'est écrit à l'ouverture. Une observation déjà inscrite ne reçoit jamais le champ : elle garde la lecture par date, avec ton départage, la date commune à deux épisodes va **au plus ancien**. Le numéro de version du stock passe à 2 au premier geste qui écrit, et ce geste ne touche aucune observation ancienne (mesuré, essai E0).
- **Source et stock** : la **source** (ce qui s'écrit désormais) et la **lecture** du stock ancien. Aucun stock n'est réécrit. Ton essai de 13 h 57 se relit donc juste sans que tu refasses rien : l'observation retourne dans l'épisode 1.
- **Si aucun épisode n'est en cours à l'inscription** (le dossier est entre deux épisodes) : l'observation reçoit l'épisode de sa date parmi ceux qui existent à ce moment-là, et le garde. Ouvrir un épisode ensuite ne la déplace pas. Supposé, à corriger si tu le vois autrement : l'autre choix était de refuser l'inscription, ce qui aurait fait un cul-de-sac.
- **Si un épisode est en cours et que la date est ailleurs** (une observation datée d'avant son début) : elle appartient quand même à l'épisode en cours, comme tu l'as décidé. La date reste la sienne et s'affiche.
- **La séance** : vérifié, elle n'a pas ce défaut. Elle est rangée dans son épisode (`episode.seances`), et ses observations la suivent (elles ne portent pas `episodeId`). Mesuré (essai E12) : une séance et son observation du premier épisode ne paraissent pas dans le suivant.
- **Ce qui disparaît** : la limite 10 de #1343 est marquée corrigée au BACKLOG.

**Un risque à connaître.** Un code resté à la version 1 qui lirait un stock de la version 2 le dirait « d'une version plus récente », le montrerait vide et refuserait d'écrire. Les lots 1 et 2 partent ensemble, donc aucun code de la version 1 n'est en ligne ; l'aperçu n° 79 (lot 1 seul) a son propre espace.

**Bancs.**
- Vitest : `ortho-lot-2-episodes-interventions-2026-12-03.test.js`, bloc E12 (cinq essais, dont « le chemin de Grégoire »), E0 complété (un stock de la version 1 reçoit le numéro 2 sans qu'une observation ancienne soit réécrite), E8 mis à jour. Cinq essais qui épinglaient « version 1 » ou l'ancienne règle par date sont mis à jour, dans mes deux bancs.
- Playwright, Chromium : ton chemin est rejoué dans `ortho-lot-2-episodes-interventions.spec.js` (une observation sans séance, fermer le jour même, ouvrir le jour même : le nouvel épisode dit « Rien d'inscrit dans cet épisode pour l'instant. », et l'observation se lit dans l'épisode fermé). Les 10 essais des trois bancs de l'orthopédagogie sont verts.
- **Break-test, 11 altérations, toutes vues au premier essai** : C1 l'épisode n'est plus posé à l'inscription (Vitest 5 rouges, Playwright 1) · C2 la lecture ignore l'épisode nommé · C3 la date commune ne va plus au plus ancien · C4 l'inscription suit la date au lieu de l'épisode en cours · C5 le numéro de version ne monte pas à l'écriture · C6 une observation dans une séance reçoit aussi le champ · C7 sans épisode en cours, aucun épisode n'est fixé · C8 la version reste 1 · C9 de deux épisodes qui contiennent la date, le plus récent · C10 la relecture montre l'observation dans les deux épisodes (Playwright).

---

## 11. Retouches D, vues à ton essai de 14 h 18 à 14 h 21 (2 déc.)

1. **Le sous-titre du menu ☰ débordait.** Mesuré : le menu fait 210 px et ses mots tiennent sur une ligne ; « Crée ton service d'orthopédagogie » en sortait, aux deux largeurs (1180 et 820 px), pas seulement sur l'iPad couché. Corrigé : les deux lignes de la vue laissent leur texte passer à la ligne (le sous-titre tient sur deux lignes, le menu garde sa largeur). Vérifié dans les trois menus (vue simple, vue étendue, vue d'orthopédagogie), aux deux largeurs.
2. **« Signaler » est dans le menu de la vue d'orthopédagogie**, au-dessus de « Vue étendue » : la même ligne, la même fenêtre que partout, sans sortir de la vue. **« Aide » n'y est pas** : ce n'est pas la même ligne de code, elle ouvre une section de la vue étendue, dont la navigation est masquée dans la vue (on y resterait sans chemin de retour visible). Vérifié depuis la vue : le journal du rapport note « vue d'orthopédagogie › dossiers » puis « › processus et échelle », le clic qui ouvre la fenêtre y est, aucun clic fait dans la fenêtre n'y entre (#1280), et aucun nom d'élève.
3. **La phrase des trois questions**, quand on y arrive par « Vue d'orthopédagogie » : « Pour ouvrir tes dossiers, l'application a besoin de trois choses. Elle crée ensuite ton service d'orthopédagogie. » (texte de Cowork, n° 176). Par l'accueil ou par Suivi, la phrase d'avant reste. « 3. Tes élèves » n'est pas touché.

**Fichiers** : `css/orthopedagogie.css`, `js/rencontres.js`. Aucune zone protégée.
**Banc** : `tests/integration/ortho-menu-vue-orthopedagogie.spec.js`, deux essais de plus (1180 et 820 px). **Break-test, 5 altérations** : D1 le texte du menu sur une ligne (**0 rouge au premier essai** : je mesurais la boîte du texte, pas le texte ; corrigé, 2 rouges) · D2 « Signaler » masqué dans la vue (2) · D2b une règle de masquage sans effet propre (0 : elle était redondante, je l'ai retirée) · D3 la phrase d'avant par le menu (2) · D4 « Aide » montrée dans la vue (2).
