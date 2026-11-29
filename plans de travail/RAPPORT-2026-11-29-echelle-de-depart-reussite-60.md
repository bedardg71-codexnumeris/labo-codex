# Rapport : l'échelle de départ place la réussite à 60 % (29 novembre 2026)

Branche `claude/echelle-depart-60-pourcent-6dl9zf`, partie de `main` à `5f8d4b19` (la 1.261.0). **Aucune fusion vers `main`, aucun bump, rien au changelog.** Demande de fusion ouverte en brouillon.

**Fait** : la source sème « I » de 0 à 59,99 % et « D » de 60 à 74,99 % (valeur 60) ; le texte des deux seuils paraît en tête du bloc « Seuils de réussite et de maîtrise » ; le tableau de l'Aide dit les valeurs semées ; bancs Vitest et Playwright écrits, break-tests joués.

**Reste** : le regard sous Safari et sur l'iPad (section 10) ; le verdict WebKit du Mac avant toute fusion (rien n'a été joué sous WebKit, et 1 484 essais n'ont pas été joués du tout, section 8) ; trois décisions de Grégoire (section 11).

**Aucun des quatre arrêts du mandat n'a été rencontré** (section 6).

**↻ Amendement du 29 nov., état final.** Grégoire a tranché les trois décisions de la section 11. Les points 1 et 2 sont faits (la note d'en-tête des échelles, le second paragraphe du bloc des seuils). **Le point 3 est clos par la voie C : la démo reste à 65 dans ce lot, `js/pack-demo-10.js` n'est pas touché.** La décision de passer la démo à 60 est annulée par Grégoire sur la mesure de la section 12.3 : la recalculer aurait changé 55 notes pour une raison qui n'est pas le seuil. Les deux échelles de la démo portent leurs propres noms ; ce ne sont pas l'échelle de départ que l'Aide décrit. La mesure est inscrite au BACKLOG sous **#1335**. **Le lot est complet avec les points 1 et 2.** Le verdict WebKit du Mac reste dû avant toute mise en ligne.

**↻ Second amendement du 29 nov. (regard de Grégoire sur l'iPad, 13 h 14 à 13 h 31).** A, fait : une seule icône et une seule fenêtre d'aide sur l'écran des échelles, « Les échelles de performance » (section 13). B, mesuré sans coder : les neuf échelles qui paraissent sans trimestre sont du stock resté dans le navigateur, aucun fichier d'aujourd'hui ne les porte (section 14, avec ma recommandation). Une décision attend Grégoire en 14.6.

## 1. Mesure a : les lecteurs de `niveauxDefaut` à l'exécution

**Un seul : le semis.** Fait mesuré (`grep` sur tout `js/`, puis banc L1 qui le verrouille) : deux lignes de code nomment la constante, toutes deux dans `js/echelles.js` : sa déclaration, et `niveaux: JSON.parse(JSON.stringify(niveauxDefaut))` dans `assurerEchelleIdmeDeDepart`. Cette fonction n'écrit rien si le trimestre porte déjà `ECHELLE_IDME_DEPART`, ni si la personne l'a supprimée.

| Fichier nommé au mandat | Ce que la mesure rend |
|---|---|
| `js/echelles.js` | Semis seulement. Le commentaire du semis parlait d'« une douzaine de lecteurs » : il n'en reste qu'un. |
| `js/cartouches.js` | Aucune lecture. La seule mention est un commentaire : le repli `niveauxDefaut` y a été supprimé par #573 (27 août). |
| `js/import-export.js` | Aucune lecture. Deux mentions en commentaire (la sentinelle de transport, l'étiquette SOLO). |

Aucun lecteur ne sert de repli pour une personne déjà installée : ni conversion d'un pourcentage en niveau, ni valeur d'un niveau, ni cartouche, ni import d'une ancienne copie. Les lecteurs des seuils (`reperesPerformance`, `js/contexte-qualification.js`) lisent la borne « Min » du niveau **dans l'échelle enregistrée**, jamais dans la constante.

Deux replis IDME écrits en dur existent ailleurs, sans bornes ni valeurs (codes et noms seulement) : `js/evaluation-chargement.js:1385` (quatre niveaux I, D, M, E quand aucune échelle n'est trouvée) et `js/cartouches.js:183` (les colonnes de la « Cartouche de départ » semée). Le changement ne les touche pas.

## 2. Mesure b : les échelles nées d'une copie, les modèles fournis

| Échelle | D'où viennent ses niveaux | Après ce lot |
|---|---|---|
| « Mes niveaux » (pratique par standards, vue simple) | Copie de l'échelle de départ **du trimestre** (`_naitreEchelle`, `js/vue-simple.js` ; `echelleReglee`, `js/vue-simple-donnees.js`) | Suit le stock : 60 dans un trimestre semé après ce lot, 65 dans un trimestre semé avant. Une « Mes niveaux » déjà née garde 65. |
| « Échelle de départ – Par standards » (`js/pratiques/ensembles-cibles.js:167`) | Ses propres niveaux : 0, 25, 50, 75, 100 %, bornes à mi-chemin (« Acquis » de 62,5 à 87,49) | Ne bouge pas. Aucun 65, aucun 60. |
| Formulaire « Nouvelle échelle » (`js/echelles.js:1683`) | Quatre niveaux vides : 0-59, 60-74, 75-89, 90-100 | Ne bouge pas. Plaçait déjà la frontière à 60. |
| Pratiques prédéfinies (`js/pratiques/pratiques-predefines.js:373` et `:602`) | Leur propre IDME : valeurs 50, 70, 80, sans bornes | Ne bouge pas. |
| Démo (`js/pack-demo-10.js`) : « IDME et niv 0 », « IDME 4 niv » | Leurs propres niveaux, à 65 | Ne bouge pas (section 4). |

## 3. Mesure c : les seuils écrits en dur qui ne lisent pas l'échelle

**La cible nommée au mandat n'existe plus.** `js/profil-etudiant-helpers.js` vers 1073 ne porte plus qu'un commentaire : `interpreterPerformance` et ses quatre seuils (0,85 / 0,75 / 0,65 / 0,40) ont été supprimés (#542, lot 3). `js/contexte-qualification.js` ne porte aucun seuil de performance en dur : il lit l'échelle enregistrée et `NOTE_DE_PASSAGE`.

Ce qui reste, relevé par `grep`. Rien n'a été changé.

| Fichier | Valeur | Ce qu'elle décide |
|---|---|---|
| `js/interpretation-config.js:57` | `NOTE_DE_PASSAGE = 0.60` | La note de passage du collégial, source unique. L'application disait donc déjà 60 ici pendant que l'échelle semée disait 65 ; les deux concordent maintenant (banc S2). |
| `js/interpretation-config.js:44` | `defiSpecifique: 0.70` | Seuil sous lequel un critère est un défi, quand l'échelle n'a pas de seuil de maîtrise. Réglable. |
| `js/profil-etudiant-sections-affichage.js:3980` | 0,60 et 0,50 | Couleur de la pastille d'un critère (jaune, orange, rouge). |
| `js/synthese-retroaction-data.js:1692` | `SEUIL_POINTS_PRIORITE = 60` | Copies en points : sous 60 % des points, le critère est une priorité dans la synthèse **remise à l'élève**. |
| `js/pratiques/pratique-sommative.js:399`, `:408` | note < 60 | Pratique sommative : repère les évaluations échouées. |
| `js/pratiques/pratique-sommative.js:507` à `:527` | P < 0,60 ; A ≥ 0,75 avec C ou P < 0,65 ; P ≥ 0,80 ; P ≥ 0,85 | Pratique sommative : le « pattern » de l'étudiant·e. Le 0,65 joue ici le rôle d'un seuil de fragilité. |
| `js/pratiques/pratique-pan-specifications.js:167` | `seuilReussite: 60` | Spécifications : valeur de départ d'une configuration. |
| `js/pratiques/pratique-pan-specifications.js:654` | engagement ≥ 0,65 | Spécifications : palier d'engagement (n'est pas une note). |
| `js/pratiques/note-cibles.js:46` | `seuil: 60, plafond: 55` | Double seuil des cibles (inactif par défaut). |
| `js/pratiques/pratiques-predefines.js:107`, `:200`, `:215` | 60 | Pratiques prédéfinies : seuil de réussite, plafonnement à 55. |
| `js/pratiques/pratiques-predefines.js:241` | `va_bien: 75, difficulte: 65, grande_difficulte: 55` | Seuils d'interprétation d'une pratique prédéfinie (PAN-Standards). **Le seul 65 vivant** qui sépare « difficulté » du reste. D'autres pratiques prédéfinies portent 60 (`:337`, `:567`) ou 85 (`:451`). |
| `js/pratiques-bibliotheque.js:77` | `seuilAcceptable: 75` | Modèle « spécifications » de la bibliothèque. |
| `js/bilan-reflexif-rapport.js:216` | ≥ 60 % | Une réponse est dominante dans le rapport du bilan réflexif (n'est pas une note). |
| `js/tableau-bord-apercu.js:3366`, `:3376` | 0,75 et 0,65 | Dans un bloc **en commentaire** (`determinerPattern`) : code mort, sans effet. |

Le dépistage (`contexte-qualification.js`, `interpretation-config.js`) lit ses paliers d'assiduité et de complétion dans des réglages (0,95 / 0,90 / 0,85), et la performance dans l'échelle enregistrée.

## 4. Mesure d : la démo (non touchée)

**Ses échelles.** « IDME et niv 0 » (78 évaluations) et « IDME 4 niv » (23 évaluations) : « I » de 0 à 64,99 (valeur 40), « D » de 65 à 74,99 (valeur 65), « M » 75 (75), « E » 85 (100) ; seuils sur D et M ; `seuilReussite: 60` dans leur configuration. Pratique : portfolio, les 6 artefacts les plus récents.

**Limite de la mesure, à lire avant les chiffres.** Le portrait de groupe n'a pas été rejoué dans le moteur de l'application : ce qui suit est un recalcul hors moteur sur les notes enregistrées du pack. Un recalcul simple (valeur du niveau × pondération) ne retrouve que 77 des 100 notes enregistrées à 0,6 point près ; les 23 autres viennent d'ailleurs (non élucidé). Les chiffres par élève sont donc une **estimation**.

**Ce qu'un passage à 60 % changerait, en deux effets distincts.**

1. *Les bornes.* 6 évaluations sur 101 ont une note enregistrée entre 60 et 64,99 : elles liraient « D » au lieu de « I ». Elles appartiennent à 5 élèves.
2. *La valeur de « D ».* 60 évaluations sur 101 portent au moins un critère à « D » : recalculées, elles baissent (de 5 points × le poids des critères à « D »). Les notes enregistrées ne bougent que si elles sont recalculées.

**Par élève, sur les 6 artefacts les plus récents (estimation).**

| Élève (fictif) | Aujourd'hui | Avec « D » à 60 | Changement de niveau |
|---|---|---|---|
| Vigogne Fière | 82,5 (M) | 81,8 (M) | non |
| Gazelle Intrépide | 74,5 (D) | 73,6 (D) | non |
| Castor Jovial | 54,1 (I) | 52,3 (I) | non |
| Suricate Loyal | 66,0 (D) | 63,0 (D) | non, mais seulement parce que « D » commence à 60 |
| Condor Courageux | 72,4 (D) | 71,9 (D) | non |
| Panda Serein | 81,5 (M) | 80,8 (M) | non |
| Mésange Joyeuse | 76,0 (M) | 75,2 (M) | non, à 0,2 point de la frontière |
| Bernache Fidèle | 90,2 (E) | 90,1 (E) | non |
| Hérisson Chaleureux | 79,3 (M) | 77,8 (M) | non |
| Grue Gracieuse | 75,2 (M) | 73,5 (D) | **oui : passe sous le seuil de maîtrise** |

**En bref (estimation)** : aucun élève ne change de côté par rapport à la réussite (un seul reste sous 60, avant comme après) ; **un élève** passe de « M » à « D » ; toutes les notes baissent, de 0,1 à 3 points. Le paradoxe à garder en tête : abaisser le seuil de réussite fait *baisser* les notes de la démo, parce que la valeur de « D » descend avec sa borne.

## 5. Ce qui est changé

**`js/echelles.js`**
- `niveauxDefaut` : « I » `max` 59,99 (64,99 avant), valeur 40 inchangée ; « D » `min` 60 et `valeurCalcul` 60 (65 et 65 avant). « 0 », « M », « E », les noms, les couleurs, les paliers SOLO, le nom de l'échelle et ses deux seuils (D et M) ne bougent pas.
- Le commentaire d'en-tête de la constante reçoit l'entrée du 29 nov. ; le commentaire du semis ne dit plus « 65 % ; aucun niveau ne commence à 60 ».
- `TEXTE_SEUILS_ECHELLE` (neuf) et son paragraphe dans `blocReperesEchelle`.

**`index.html`**
- Aide › « SOLO et l'échelle de départ (IDME) » : le tableau dit « I » 0 à 59,99 %, « D » 60 à 74,99 %, valeur 60. *Supposition nommée* : ce tableau décrit ce que l'application installe ; il devenait faux pour toute nouvelle personne. Une personne déjà installée y lira 60 alors que son échelle dit 65 (section 7).
- Le jeton anti-cache de `js/echelles.js` passe à `20261128b` : la sentinelle `sentinelle-anticache-fichiers-modifies` exige un jeton changé depuis la release précédente et daté du jour du build (28 nov.) ; la prochaine release le remontera.

**Où paraît le nom « Échelle de départ (IDME) »** (rapporté, non changé) : `js/echelles.js:421` (le semis) ; `js/main.js:203` (le renommage de l'ancien nom) ; `js/parcours-evaluer.js:789`, `:895`, `:896` (le parcours « Évaluer ») ; `js/accompagnement-contenu-terme.js:119` (le glossaire) ; `index.html:10084`, `:10617`, `:10657` (l'Aide). Non mesuré : si le nom d'une échelle s'imprime sur un document remis à l'élève.

### L'emplacement du texte

**Mesure.** Les deux seuils se règlent à deux endroits, et un seul producteur les dessine : `blocReperesEchelle` (`js/echelles.js`).
1. Conception › Échelles de performance, sous les niveaux de l'échelle ouverte : le bloc « Seuils de réussite et de maîtrise » (échelle enregistrée comme échelle neuve).
2. L'assistant de pratique, à l'étape des seuils de l'échelle choisie (`genererReperesEchelle`, `js/wizard-pratique-v2.js`), qui appelle le même bloc.

**Emplacement retenu** : premier paragraphe de ce bloc, sous le titre, au-dessus du paragraphe qui s'y trouvait déjà et des deux menus. **Pourquoi** : c'est le seul endroit où la personne a les deux menus sous les yeux au moment de lire ; le bloc portait déjà un paragraphe de même classe, donc rien n'est redessiné ; et le texte paraît d'office aux deux endroits. Mot pour mot, non reformulé (banc T1).

**À regarder** : le bloc porte maintenant deux paragraphes. Le second, plus ancien, dit « où commence l'apprentissage suffisant, et où il est acquis » : même objet, autres mots que le texte neuf (« seuil minimal de réussite », « seuil de maîtrise »). Je ne l'ai pas touché (section 11).

**Nuance** : le texte dit « 75 % est une valeur de départ ». Il paraît aussi sur une échelle dont le seuil de maîtrise n'est pas à 75 % (une échelle de la personne, la démo, « Par standards » où « Acquis » commence à 62,5).

## 6. Les arrêts du mandat

| Arrêt | Rencontré ? | Preuve |
|---|---|---|
| Changer `niveauxDefaut` change une note, un niveau, une cartouche ou un PDF d'une installation existante (repli à l'exécution) | Non | Mesure a ; banc L1 ; bancs K1, K2 ; essai Playwright « déjà installée à 65 ». |
| Une échelle déjà semée serait réécrite ou relue autrement | Non | K1 (identique après deux démarrages) ; K2 (l'enseignant·e y lit toujours 65 et 75) ; l'essai Playwright (60 % et 64 % y donnent toujours « I »). |
| Un texte ou un PDF reçu par l'élève change | Non | Le texte neuf vit dans un bloc de réglage ; banc T4 (aucun producteur de document d'élève ne le nomme). |
| Le changement touche la démo | Non | `js/pack-demo-10.js` intact (`git diff --stat`). |

**Deux bancs du 27 nov. ont rougi sur une « installation existante », et ce n'était pas un arrêt.** B1 et C3 d'`echelle-de-depart-deux-seuils-2026-11-27.test.js` fabriquaient leur « échelle déjà installée » en semant avec la source d'aujourd'hui puis en retirant les seuils : leur stock suivait donc la source. Corrigé dans le banc (`ancienne()` écrit maintenant 64,99, 65 et 65 en toutes lettres) ; **les attentes de B1 et C3 n'ont pas été touchées** : elles lisent toujours 65 et 75. C'est le banc qui confondait source et stock, pas le code.

## 7. Source ou stock

**Source seulement.** Seule une échelle de départ semée après ce lot porte 60. Une échelle de départ déjà installée garde « D » à 65 %, **même si la personne ne l'a jamais modifiée** ; ses copies (« Mes niveaux ») aussi. Rien n'est réécrit chez personne, aucune note déjà calculée ne change.

Conséquences assumées :
- deux personnes de la même cohorte, installées avant et après ce lot, n'ont pas la même échelle de départ ;
- un nouveau trimestre créé par une personne déjà installée reçoit une échelle neuve à 60 (le semis est par trimestre), pendant que son trimestre en cours garde 65 ;
- l'Aide dit 60 à tout le monde.

**Ce qu'une personne déjà installée ferait à la main pour passer à 60.** Conception › Échelles de performance › ouvrir « Échelle de départ (IDME) », puis :
1. niveau « I – Incomplet » : « Max (%) » à 59,99 ;
2. niveau « D – Développement » : « Min (%) » à 60 et « Valeur ponctuelle » à 60.

Si elle a une échelle « Mes niveaux » (vue simple), le même geste se refait dans le réglage de ses niveaux. ⚠ Ce geste n'est pas neutre pour des résultats déjà saisis : les productions évaluées ensuite avec un critère à « D » compteront 60 au lieu de 65. Non mesuré ici : ce que deviennent, en vue étendue, les notes déjà enregistrées après ce changement de valeur (la vue simple, elle, pose la question « Mettre à jour ? »).

## 8. Bancs

**Vitest** (`cd tests && npm run test:unit`) : 991 fichiers, 12 930 essais verts.

Banc neuf, `tests/unit/echelle-de-depart-reussite-60-2026-11-29.test.js`, 13 essais : S (la source), K (le stock), L (un seul lecteur), T (le texte), A (l'Aide).

Bancs réécrits parce qu'ils figeaient 65 pour l'échelle **semée** (installation neuve, attendu) :

| Banc | Ce qui change |
|---|---|
| `sentinelle-echelle-idme-de-depart-valeurs-1152.test.js` | 40 / 60 / 75 / 100 ; bornes 59,99 et 60. Son second essai (un trimestre aux anciennes valeurs les garde) est intact. |
| `sentinelle-echelle-de-depart-aucun-1-22-nov.test.js` (1.1) | « I » jusqu'à 59,99 ; « D » dès 60, valeur 60. |
| `echelle-de-depart-deux-seuils-2026-11-27.test.js` (A) | « D commence à 60 ». Et la fabrique `ancienne()` (section 6). |
| `noms-des-seuils.test.js` (N.b) | Le bloc a deux paragraphes ; l'ancien, mot pour mot, est le second. |

**Aucun banc Vitest de note n'a changé.**

**Playwright.** Essai neuf, `tests/integration/echelle-de-depart-reussite-60-2026-11-29.spec.js`, 5 essais (trimestre neuf ; stock à 65 intact après deux démarrages ; le texte à l'écran en paysage, en portrait et sur téléphone, sans débordement, réglage encore fonctionnel).

⚠ **Rien n'a été joué sous WebKit** : WebKit n'est pas installé dans ce conteneur. Tout ce qui suit a été joué sous **Chromium** (`playwright.chromium.config.js`), qui n'est pas Safari : un indice, pas un verdict. Le verdict du Mac reste dû avant toute fusion.

**Essais réécrits parce qu'ils figeaient 65 pour un trimestre neuf (installation neuve, attendu).** Aucun ne représente une installation existante.

| Essai | Ce qui change | Une note change ? |
|---|---|---|
| `echelle-de-depart-aucun-2026-11-22.spec.js` | Bornes 59,99 et 60, valeur 60 ; 59 % donne « I », 60 % donne « D ». | Non |
| `niveau-sans-seuils.spec.js` | Le PDF de l'échelle (document de l'enseignant·e) imprime « 0 % - 59,99 % » et « 60 % - 74,99 % ». | Non |
| `vue-simple.spec.js` | **La note d'Ada passe de 80 à 78** (E 100, M 75, D 60 : 235 / 3 = 78,3), à six endroits ; après ressaisie de « M » à 90, 83 au lieu de 85 ; les niveaux réglés disent 59,99 et 60. L'essai « Mettre à jour » changeait « D » de 65 à 60 : « D » valant déjà 60, il le change de 60 à 50 (note 80, par (100 + 90 + 50) / 3). | **Oui, installation neuve** |
| `harness/vue-simple-modeles-actuels.reference.json` | Deux fragments de « Cumulative par niveaux » : la valeur de « D », 65 devient 60 (écran « pratique », écran « resultats »). | Non (une valeur de niveau affichée) |

⚠ `vue-simple.spec.js` et la référence épinglée touchent la vue simple, où une autre session travaille : risque de conflit à la fusion, sur des lignes d'attente seulement. Aucun fichier d'application de la vue simple n'est touché.

**Passage ciblé sous Chromium** : les 99 fichiers d'essais qui nomment l'échelle de départ, IDME ou la vue simple, soit 589 essais. Résultat : 550 verts, 22 sautés, 17 échecs. Chaque fichier en échec a été rejoué sur `main` (`5f8d4b19`) sous le même Chromium.

| Échecs | Sur `main` | Verdict |
|---|---|---|
| `echelle-de-depart-aucun` (1) | vert | **Du lot.** Réécrit, vert depuis. |
| `vue-simple-modeles-actuels-epingles` (2) | rouge aussi, sur l'écran « resultats » | **En partie du lot** : sur la branche, « Cumulative par niveaux » rougissait plus tôt, sur l'écran « pratique » (la valeur 65). Référence retouchée ; l'essai rougit maintenant comme sur `main`. Le fragment de l'écran « resultats » n'a pas pu être prouvé ici. |
| `autoevaluation-consignes` (4), `bareme-3-evaluer` (2), `barre-outils-compacte` (2), `critere-algorithmique-calculs-4a` (1), `pratiques-898-echelle-a-l-adoption` (1), `registre-longitudinal-915` (1), `lot-a-anonymisation-enregistre:402` (1) | rouges aussi, mêmes essais | **Pas du lot.** Écarts de Chromium ou déjà présents sur `main`. |
| `comptes-erreurs-stock-1142:115` (1), `lot-a-anonymisation-enregistre:129` (1) | verts | **Instabilité de charge** : rejoués seuls sur la branche, verts. |

`vue-simple.spec.js` et `niveau-sans-seuils.spec.js` ont été joués après leur réécriture : verts (68 essais avec `echelle-de-depart-aucun`).

**Ce qui n'a pas été joué.** Les 1 484 autres essais de la suite (ceux qui ne nomment ni l'échelle de départ, ni IDME, ni la vue simple) : un premier passage complet avançait trop lentement et a été arrêté. *Inférence, non mesure* : un essai qui dépend de la valeur semée de « D » sans nommer l'échelle de départ échapperait à ce filtre. Le verdict complet du Mac le dira.

**Vitest, à la fin** : 991 fichiers, 12 930 essais verts (joué avant la réécriture des essais Playwright, qui ne touche aucun fichier lu par Vitest hors `tests/integration/`).

## 9. Preuve du break-test

Banc `echelle-de-depart-reussite-60-2026-11-29.test.js`, source modifiée puis restaurée à chaque fois (13 verts au retour).

| Cassure posée dans `js/echelles.js` | Essais qui rougissent |
|---|---|
| « D » recommence à 65 (borne et valeur), « I » jusqu'à 64,99 | S1, S2, S4 |
| Seule la valeur de « D » revient à 65 (borne à 60) | S1, S2 |
| Le paragraphe du texte retiré du bloc | T1, T2, T3 |
| Un mot du texte changé (« modifier » pour « changer ») | T1, T2 |
| Le semis réécrit une échelle de départ déjà là | K1, L2 |
| Un second lecteur de `niveauxDefaut` (une fonction de repli) | L1 |

**Au navigateur (Chromium), dans une copie de travail à part** : « D » remis à 65 et « I » à 64,99 dans `js/echelles.js`. Trois essais rougissent : « un trimestre neuf » de l'essai neuf, « le semis d'un trimestre neuf » d'`echelle-de-depart-aucun`, et « le PDF de l'échelle » de `niveau-sans-seuils`. L'essai « déjà installée à 65 » et les trois essais du texte restent verts, comme attendu : ils ne dépendent pas de la source.

## 10. Les gestes à faire sur l'iPad, dans l'aperçu

Aucune machine d'ici ne répond pour Safari : ces gestes sont dus.

1. **Partir d'un espace vide** (navigation privée, ou un nouveau trimestre). Aller dans Conception › Échelles de performance et ouvrir « Échelle de départ (IDME) ». *Attendu* : « Incomplet » va de 0 à 59,99 ; « Développement » va de 60 à 74,99 et sa valeur ponctuelle est 60 ; « Maîtrise » 75, « Étendu » 85.
2. **Descendre sous les niveaux**, au bloc « Seuils de réussite et de maîtrise ». *Attendu* : le texte qui commence par « Le seuil minimal de réussite est de 60 % pour tous les cours. » se lit en entier, au-dessus des deux menus ; rien ne dépasse à droite, en tenant l'iPad en long puis en haut.
3. **Changer le seuil de maîtrise** dans son menu, puis le remettre sur « M · Maîtrise ». *Attendu* : le texte reste en place après chaque choix.
4. **Ouvrir l'assistant de pratique** jusqu'à l'étape des seuils de l'échelle. *Attendu* : le même texte, au même endroit du bloc.
5. **Ouvrir l'Aide**, carte « SOLO et l'échelle de départ (IDME) ». *Attendu* : le tableau dit 0 à 59,99 % et 60 à 74,99 %, valeur 60.
6. **Revenir à ton trimestre réel** et ouvrir ton « Échelle de départ (IDME) ». *Attendu* : elle dit toujours 65, rien n'a bougé.

## 11. Trouvailles hors lot, et leur issue

| Trouvaille | Issue |
|---|---|
| `index.html:5163`, la note de l'en-tête de Conception › Échelles : « Incomplet (< 65 %), Développement (65-74 %) […] utilisée dans la pratique hybride ». Elle présente l'IDME de Grégoire à 65 comme l'échelle de l'application, ce que ce lot défait. Ce sont des mots que l'enseignant·e lit, et les réécrire dépasse un changement de chiffres. | **2. Inscrire et continuer.** Non changée ; à décider par Grégoire (ci-dessous). |
| Le second paragraphe du bloc des seuils (« apprentissage suffisant », « acquis ») ne parle pas avec les mots du texte neuf. | **2. Inscrire et continuer.** À décider par Grégoire. |
| `js/pratiques/pratiques-predefines.js:241` : `difficulte: 65`, le seul 65 vivant relevé en mesure c. | **2. Inscrire et continuer.** Rapporté, non changé (consigne du mandat). |
| Le commentaire du semis disait « une douzaine de lecteurs » de `niveauxDefaut` ; il n'y en a qu'un. | **3. Commenter et oublier.** L'entrée du 29 nov. de l'en-tête le dit ; le banc L1 le verrouille. |
| `js/tableau-bord-apercu.js:3360` : `determinerPattern`, un bloc entier en commentaire. | **3. Commenter et oublier.** Sans effet. |
| Sous Chromium, 12 essais échouent déjà sur `main` dans 7 fichiers (détail en section 8). Non mesuré : s'ils échouent aussi sous WebKit. | **2. Inscrire et continuer.** Sans lien avec ce lot ; à confronter au verdict du Mac. |

**Trois décisions qui revenaient à Grégoire** (↻ toutes tranchées le 29 nov. : la démo reste à 65, voie C ; les deux textes sont réécrits, section 12) :
1. la démo : la passer à 60, ou la laisser à 65 (chiffres en section 4) ;
2. la note de `index.html:5163` : la réécrire, et avec quels mots ;
3. le second paragraphe du bloc des seuils : le garder, le fondre dans le texte neuf, ou le retirer.

## 12. Amendement du 29 nov. : les trois décisions de Grégoire

**En bref** : les points 1 et 2 sont faits. **Le point 3 (la démo à 60) est arrêté avant toute écriture dans le pack**, par l'arrêt prévu à l'amendement : le vrai moteur ne retrouve pas les notes enregistrées du pack, même avec les échelles actuelles à 65.

**↻ Suite, même jour : le point 3 est clos par la voie C.** La démo reste à 65 ; aucune des voies A, B et D n'est retenue ; la mesure est inscrite au BACKLOG sous #1335.

### 12.1 La note d'en-tête de Conception › Échelles de performance (fait)

`index.html`, carte `note-echelle` : tout le texte après « Note : » est remplacé par le texte accepté, au mot près, avec une espace insécable devant chaque « % » et devant le « : » qui suit « SOLO ». Le « Note : » en gras n'est pas touché. La carte ne dit plus ni « 65 », ni « IDME », ni « pratique hybride ». Banc A2.

### 12.2 Le second paragraphe du bloc des seuils (fait)

`blocReperesEchelle` (`js/echelles.js`) : le second paragraphe devient le texte accepté, au mot près ; il reste sous le texte des deux seuils. `TEXTE_SEUILS_ECHELLE` ne bouge pas. Bancs T5 et N.b.

### 12.3 La démo à 60 : ARRÊT, le pack n'est pas touché

**Ce qui a été mesuré.** Les 101 évaluations du pack ont été recalculées par les vrais modules de l'application, chargés tels quels : `porteeDepuisEvaluation` (`js/evaluation-calcul.js`) pour savoir quels critères comptent et avec quelle valeur, `valeurNumeriqueDuNiveau` (`js/echelles.js`) pour la valeur d'un niveau, la somme pondérée et le plafond d'une reprise ciblée comme dans `calculerNote`, puis `niveauDuPourcentage` pour le niveau. Le calcul a d'abord été fait avec les échelles du pack telles qu'elles sont, à 65, pour vérifier que le moteur retrouve les notes enregistrées.

| Avec les échelles actuelles du pack (65) | Évaluations |
|---|---|
| Le moteur rend la note enregistrée (à 0,05 près) | 46 |
| Le moteur rend la note enregistrée seulement une fois arrondie à l'entier | 2 |
| Le moteur rend une autre note | 53 |

Pour ces 53 évaluations, l'écart médian est de 1,8 point et l'écart maximal de 11,3 points. Pour 6 évaluations, le niveau enregistré n'est pas celui que le moteur rend.

**Les 23 notes de mon premier recalcul sont maintenant expliquées en partie, et le constat s'est élargi.** Trois causes mesurées :

1. **Les grilles du pack ont changé après les évaluations.** 63 évaluations sur 101 portent, critère par critère, d'autres pondérations que celles de leur grille dans le pack. Exemple : une évaluation enregistrée avec Structure 15, Rigueur 20, Plausibilité 10, Nuance 25, Français écrit 30 et quatre « M » plus un « E » porte 82,5 ; la grille du pack dit aujourd'hui 20, 20, 15, 25, 20 (modifiée le 21 janv. 2026), et le moteur, qui lit la grille, rend 80. Mon premier recalcul lisait les pondérations enregistrées sur l'évaluation, d'où ses 77 notes retrouvées ; le moteur lit la grille, d'où ses 46.
2. **Des notes enregistrées ne suivent ni l'une ni l'autre des deux lectures.** Exemple : deux évaluations de la même élève fictive, mêmes niveaux et mêmes pondérations (« D » 20, « I » 30, « D » 15, « I » 35), portent 50 et 60 ; le moteur rend 48,75 pour les deux. Hypothèse, non vérifiée : des notes écrites sous d'anciennes valeurs d'échelle, ou ajustées à la main dans les données réelles d'A2025 dont le pack est tiré.
3. **Le critère de français calculé** : pour les productions évaluées avec la grille « FR-ALGO », le moteur lit le pourcentage enregistré du critère, mais avec la pondération actuelle de la grille (20 au lieu de 30).

**Pourquoi c'est un arrêt, et pas un détail.** L'amendement demande que les notes du pack « restent celles que l'application calcule avec ces échelles ». Elles ne le sont pas aujourd'hui, à 65. Recalculer le pack par le moteur changerait donc 55 notes pour des raisons étrangères au passage à 60. Ne rien recalculer laisserait des notes qui ne sont pas celles du moteur, comme aujourd'hui.

**À savoir aussi (fait mesuré)** : 98 évaluations sur 101 sont verrouillées dans le pack. Pour une copie verrouillée, l'application affiche la note remise et ne la recalcule pas (#1173).

**Ce que le moteur rendrait, pour information, en passant ses propres résultats de 65 à 60** : 59 évaluations changent de note, 5 changent de niveau. Le tableau par élève demandé (la note et le niveau avant et après) n'est pas donné : « avant » n'a pas de valeur unique tant que les notes enregistrées et les notes du moteur diffèrent.

**Les voies possibles, telles que posées à Grégoire (il a retenu la voie C).**

| Voie | Ce qu'elle fait | Ce qu'elle coûte |
|---|---|---|
| A. Les niveaux seulement | Les deux échelles passent à 60 ; aucune note enregistrée n'est réécrite. | 6 évaluations ont une note enregistrée entre 60 et 64,99 avec le niveau « I » inscrit : niveau inscrit et échelle se contrediraient. Les notes restent étrangères au moteur, comme aujourd'hui. |
| B. Tout recalculer par le moteur | Chaque note et chaque niveau du pack devient celui du moteur, à 60. | 55 notes changent pour une autre raison que 60, jusqu'à 11,3 points : le portrait de la démo n'est plus celui des données d'origine. Les pondérations enregistrées sur chaque évaluation resteraient celles d'avant janvier. |
| C. Laisser la démo à 65 | Rien ne change. | La démo dit 65 quand l'Aide dit 60 : le motif de la décision n'est pas servi. |
| D. Recalculer seulement l'effet de 60 | Chaque note enregistrée reçoit l'écart que le moteur mesure entre 65 et 60, et son niveau est relu sur la nouvelle échelle. | Ce n'est pas « le vrai moteur » au sens de l'amendement : c'est un ajustement posé sur des notes historiques. |

### 12.4 Bancs touchés par l'amendement

| Banc | Ce qui change | Installation |
|---|---|---|
| `tests/unit/noms-des-seuils.test.js` (N.b) | Le second paragraphe, mot pour mot, est le texte neuf. | Ni neuve ni existante : un texte d'écran. |
| `tests/unit/echelle-de-depart-reussite-60-2026-11-29.test.js` | Deux essais neufs : T5 (le second paragraphe) et A2 (la note d'en-tête). 15 essais en tout. | Idem. |

| `tests/unit/sentinelle-sel-sans-pan-2026-11-21.test.js` (C) | Un endroit retiré de sa liste : la carte « Note » des échelles, où la sentinelle lisait le nom d'une pratique dans « est utilisée dans la pratique … ». Le texte accepté ne nomme plus aucune pratique ; le banc A2 juge la carte mot pour mot. | Idem. |

Aucun banc d'une installation existante ne change. Aucun banc de la démo n'est touché, puisque le pack ne l'est pas.

**Break-test** : « moins de 60 % » remis à « moins de 65 % » dans `index.html`, et « n'en voit qu'un » changé en « n'en compte qu'un » dans `js/echelles.js` : A2, T5 et N.b rougissent ; sources restaurées, vert.

**Jeton anti-cache** : `js/echelles.js` passe à `20261128c`. `index.html` ne porte pas de jeton pour lui-même. `js/pack-demo-10.js` n'est pas modifié.

### 12.5 Ce qui n'a pas pu être vérifié

- Rien sous WebKit, comme pour le reste du lot.
- La note d'en-tête à l'écran : jugée dans le code source par le banc A2, non regardée dans un navigateur (la carte s'ouvre par l'icône d'information à côté du titre « Échelles de performance »).
- Le portrait de groupe de la démo tel que l'écran le rend (les six artefacts les plus récents, par la pratique) : non rejoué. La mesure de 12.3 porte sur chaque évaluation, pas sur la note de fin de trimestre.
- La cause exacte des notes de la cause 2 : une hypothèse seulement.

### 12.6 Gestes à ajouter sur l'iPad

7. Dans Conception › Échelles de performance, toucher l'icône d'information à côté du titre. *Attendu* : la note commence par « Une échelle de performance définit les niveaux que tu attribues quand tu évalues un critère. » et dit « moins de 60 % ».
8. Sous les niveaux d'une échelle, au bloc « Seuils de réussite et de maîtrise ». *Attendu* : sous le texte des deux seuils, le paragraphe « L'application se sert de ces deux seuils pour choisir les critères qu'elle présente à l'étudiant·e comme des priorités. […] ».

## 13. Second amendement (regard de Grégoire sur l'iPad, 29 nov., 13 h 14 à 13 h 31) : A, une seule fenêtre d'aide

**Fait.** L'écran Conception › Échelles de performance n'a plus qu'une icône « i », qui ouvre une seule fenêtre titrée « Les échelles de performance », avec les trois textes acceptés, au mot près et dans l'ordre : le texte, l'encadré d'avertissement, l'encadré de conseil.

**Ce qui est retiré, et d'où.**

| Retiré | Fichier, clé |
|---|---|
| La seconde icône « i » de l'en-tête (celle qui ouvrait la note dans une fenêtre titrée « Conseil ») | `index.html`, `<span class="primo-aide" data-target="note-echelle">` |
| La carte « Note » de l'écran. Son texte, sans « Note : », est le premier texte de la fenêtre. | `index.html`, `<div id="note-echelle">` |
| Le titre « Configurer les échelles de performance » | `js/accompagnement-contenu-popup.js`, clé `construction-echelles`, `titre` |
| Le texte d'ouverture (« Les échelles définissent les niveaux de performance utilisés dans tes grilles. […] ») | même clé, section 1 |
| La liste « Échelles prédéfinies disponibles » (« 4 niveaux », « Pourcentage (5 niveaux) », « Lettres (5 niveaux) », « Personnalisée ») | même clé, section 2 |
| L'ancien avertissement (« peut affecter les notes existantes ») et l'ancien conseil, avec son exemple « insuffisant, en développement, maîtrisé, exemplaire » : remplacés par les textes acceptés | même clé, sections 3 et 4 |
| La « Note optionnelle » sur la taxonomie SOLO | même clé, section 5 |

La clé `construction-echelles` est gardée : c'est elle que l'icône ouvre.

**Qui d'autre ouvrait cette aide (mesuré).** Aucun autre bouton : `data-aide="construction-echelles"` ne paraît qu'une fois dans `index.html`, et aucun parcours assisté ne la désigne. Dix autres fenêtres d'aide y renvoient par leur pied « Voir aussi » (dont « Apporter mon matériel », « Grilles de critères », « Plage de notes », « Valeur ponctuelle », l'aide du barème) : elles affichent le titre de l'aide, donc elles disent maintenant « Les échelles de performance ». **L'arrêt prévu n'est pas rencontré** : rien n'est cassé, un lien change de nom.

**Deux choses décidées par moi, à corriger si tu les vois autrement.**
- Le pied « Voir aussi » de la fenêtre (Cartouches de rétroaction, Grilles de critères, Pratiques de notation) est **gardé**. Ta consigne liste le contenu sans le nommer ; je l'ai lu comme une navigation, pas comme un texte de l'ancienne aide.
- Dans la fenêtre, « échelle de performance », « critère » et « SOLO » paraissent soulignés : le lexique de l'application lie ces mots d'office. Les mots du texte ne changent pas.

**Les petites icônes à côté des champs, non touchées.** Leurs textes :
- « Min (%) » ouvre « Plage de notes (niveau) » (`echelle-plage-notes`) : « La plage répond à une question : « ce pourcentage, c'est quel niveau ? » Quand tu évalues avec une grille, l'application calcule un résultat chiffré ; la plage dit dans quel niveau il tombe. C'est elle qui permet à ton étudiant·e de recevoir « Maîtrise » plutôt qu'un 84 % : le chiffre existe, il reste en coulisse. » Suit un exemple, « Maîtrise, de 75 % à 89 % ».
- « Valeur ponctuelle » porte une bulle (`cn-echelle-valeur-ponctuelle`) : « Ce que vaut ce niveau quand il faut un chiffre (bulletin, note finale). La plage, elle, dit l'inverse : dans quel niveau tombe un pourcentage. Les deux sont obligatoires — le milieu de la plage est un calcul, pas ton jugement. » La fenêtre « Valeur ponctuelle » (`echelle-valeur-ponctuelle`) commence par : « La valeur ponctuelle répond à la question inverse de la plage : « ce niveau, ça vaut combien ? » […] », avec l'exemple « Maîtrise vaut… 80 ? 82 ? 85 ? ».

*Trouvaille, issue 2 (inscrire et continuer, non inscrite au BACKLOG faute de symptôme vécu)* : ces deux aides prennent en exemple une « Maîtrise » de 75 à 89 %, alors que l'échelle de départ dit 75 à 84,99 %.

**Bancs.**

| Banc | Ce qui change |
|---|---|
| `tests/unit/echelle-de-depart-reussite-60-2026-11-29.test.js` | A2 réécrit (le titre et les trois textes de la fenêtre, mot pour mot ; rien de l'ancienne aide ; les trois « Voir aussi » existent) ; A3 neuf (une seule icône dans l'en-tête, plus de carte « Note »). 16 essais. |
| `tests/integration/echelle-de-depart-reussite-60-2026-11-29.spec.js` | Un essai neuf : une seule icône, la fenêtre s'ouvre, les trois textes dans l'ordre. 6 essais. |
| `tests/unit/bareme-2-pieces-d-aide.test.js` (B6) et `tests/integration/bareme-2-aide.spec.js` | Le « Voir aussi » de l'aide du barème nomme l'aide des échelles par son nouveau titre. Le fichier des textes validés le 20 oct. n'est pas réécrit. |

Vitest : entièrement vert. Playwright sous Chromium : l'essai du lot et `bareme-2-aide` verts (9 essais).

**Jetons anti-cache** : `js/accompagnement-contenu-popup.js` passe à `20261128c`. `index.html` n'a pas de jeton pour lui-même.

**Ce que je n'ai pas pu voir à l'écran.** Rien sous Safari ni sur l'iPad. Sous Chromium, à 820 × 1 180 : une seule icône à droite du titre, la fenêtre s'ouvre avec son titre, le texte, l'encadré rouge, l'encadré vert et le pied « Voir aussi ». Non regardé : le mode clair, le paysage, le téléphone.

## 14. Second amendement : B, les neuf échelles qui paraissent sans trimestre (mesure, aucun code)

> ⚠ **Corrigée par la section 15.** Cette section concluait à « un ancien stock resté dans le navigateur » sans avoir rejoué le chemin de Grégoire, et supposait à tort que l'adresse de l'aperçu pouvait porter un vieux stock sans le vérifier. Ses mesures restent justes ; sa conclusion (14, « En bref », et l'inférence de 14.1) n'était pas prouvée. La section 15 dit ce qui est maintenant mesuré, et ce qui ne l'est toujours pas.

**En bref.** Ces échelles ne viennent d'aucun fichier de l'application d'aujourd'hui : c'est du **stock**, resté dans le navigateur où tu as regardé. Elles paraissent sans trimestre parce que l'écran lit alors une ancienne clé commune à tous les trimestres. Dans un espace réellement vide, rien de tout cela ne paraît (mesuré).

### 14.1 D'où elles viennent, et pourquoi seulement sans trimestre

- **Fait mesuré** : aucun fichier servi au navigateur ne porte ces neuf échelles. Les noms « Échelle générique (exemple) », « Seuils: 75/65/55 » et les huit disciplines ne se trouvent que dans des commentaires, dans `BACKLOG.md` et dans d'anciens plans.
- **Fait lu au dépôt** : l'application les a semées autrefois. Les huit échelles disciplinaires ont cessé d'être semées par trimestre le 21 août 2026 (#464, décision D2 : `assurerEchellesPersonnalisees` retirée, versement unique dans la bibliothèque), et leur source a été tarie le 1er sept. 2026. Les commentaires de `js/echelles-bibliotheque.js` le disent en toutes lettres : « Il tarit la SOURCE […]. Il ne touche AUCUNE donnée déjà en place. » L'« Échelle générique (exemple) » et les gabarits d'échelle ont été retirés par #574 (livré en 1.199.0, le 11 oct. 2026).
- **Non mesuré** : les commits exacts. L'historique disponible dans ce conteneur ne remonte qu'au 25 nov. (143 commits).
- **Pourquoi sans trimestre (fait lu au code)** : `cle('echellesTemplates')` (`js/trimestres.js:388`) rend `a2026_echellesTemplates` quand un trimestre est actif, et le nom nu `echellesTemplates` quand aucun ne l'est. Sans trimestre, l'écran lit donc l'ancienne clé commune, là où vivent ces échelles.
- **Inférence** : l'espace que tu as regardé n'était pas vide au sens du stockage. Il portait cette ancienne clé, sans doute laissée par une version d'avant septembre à la même adresse.
- **Contre-mesure** : dans un navigateur neuf, sans trimestre, le menu des échelles est vide et aucune clé `echellesTemplates` ni `bibliothequeEchelles` n'existe.

### 14.2 En ligne aujourd'hui, et sur quels écrans

- **`main`** : même comportement que cette branche, puisque le lot ne touche ni `cle()`, ni les écrans de liste. Sur `main`, ces échelles paraissent donc chez toute personne dont le navigateur porte l'ancienne clé et qui n'a aucun trimestre actif ; elles ne paraissent chez aucune personne arrivée après septembre.
- **Mesuré par simulation** (trois échelles posées dans la clé nue, aucun trimestre) : le menu de Conception › Échelles les offre toutes. Les menus des écrans Grilles et Productions ne les montraient pas, écran ouvert sans fiche.
- **Non mesuré à l'écran** : le menu d'échelle d'une grille ouverte, celui d'une production ouverte, l'assistant de pratique, la vue simple. *Inférence* : chacun lit `cle('echellesTemplates')`, donc la même clé nue sans trimestre.

### 14.3 Ce qu'un geste écrit, sans trimestre (mesuré par simulation)

| Geste | Ce qui est écrit |
|---|---|
| Ouvrir une de ces échelles | Rien. |
| Poser un seuil dans le bloc des seuils | Le seuil est écrit sur l'échelle, **dans la clé nue** `echellesTemplates`. |
| Modifier une borne | La borne est écrite, dans la même clé nue. |
| « Garder dans ma bibliothèque » | Non mesuré. |

La personne modifie donc des données qui n'appartiennent à aucun trimestre.

**Un écart avec ce que tu as vu, que je n'explique pas.** Dans ma simulation, créer un trimestre (posé directement dans le stockage, puis rechargement) a **déplacé** les échelles nues dans ce trimestre : son menu offrait alors les anciennes échelles et l'échelle de départ. Toi, tu n'as vu que l'« Échelle de départ (IDME) ». Je n'ai pas rejoué la création par le formulaire, et l'état exact du stockage de ton iPad m'est inconnu.

### 14.4 Grilles, cartouches, productions, pratiques

- **Mesuré** : dans un navigateur neuf sans trimestre, les écrans Grilles et Productions n'offrent rien. La clé `bibliothequeGrilles` existe et porte trois modèles de grille que l'application sème encore (« [Multi] Grille analytique », « [SPE] Checklist de spécifications », « [STD] Grille par objectifs ») : ceux-là sont voulus par le code d'aujourd'hui.
- **Inférence** : le mécanisme est le même pour toute collection rangée par trimestre. Un navigateur qui porterait d'anciennes clés nues `grillesTemplates`, `productions` ou `pratiquesConfigurables` les montrerait sans trimestre. Je n'ai pas mesuré si le tien en porte.

### 14.5 Les trois échelles de la bibliothèque

« IDME - 4 niveaux », « Standards de maîtrise » et « Acceptable / Non acceptable » sont d'anciens gabarits d'échelle. Ils vivent dans la clé `bibliothequeEchelles`, commune à tous les trimestres. **Le code d'aujourd'hui ne les sème plus** (`js/gabarits-utils.js:154`, « #574 : plus de gabarit d'échelle semé ») : ils ne sont donc pas voulus pour une nouvelle personne, et ils sont du stock chez toi. Deux de leurs identifiants (`GABARIT_ECHELLE_IDME`, `GABARIT_ECHELLE_STD_MASTERY`) restent dans `IDS_GABARITS_HARDCODES` (`js/main.js`).

### 14.6 Ce que je recommande

**D'abord une mesure sur ton iPad, avant tout code** : savoir quelles anciennes clés ce navigateur porte. C'est ce qui dira si le cas existe ailleurs que chez toi. Si c'est l'adresse de l'aperçu qui garde un vieux stock, aucun·e testeur·euse arrivé·e en septembre n'est touché·e.

| Voie | Ce qu'elle change | Pour une installation existante |
|---|---|---|
| **1. Ne rien offrir tant qu'aucun trimestre n'existe** (ma recommandation) | Sans trimestre actif, les écrans de Conception n'offrent ni liste ni fiche, et disent qu'il faut d'abord un trimestre. | Rien n'est effacé. La personne sans trimestre ne voit plus l'ancien stock et ne peut plus y écrire. Avec un trimestre, rien ne change. |
| 2. Retirer ces échelles du stock | L'ancienne clé nue et les anciens gabarits de la bibliothèque sont supprimés. | **Écrit dans les données des gens** : exclu d'office, c'est ta décision. Une personne peut avoir gardé ou modifié l'une de ces échelles. |
| 3. Ne rien faire | Le cas reste, là où le vieux stock existe. | Aucun changement. |

La voie 1 traite la cause (un écran qui lit hors de tout trimestre) sans toucher aux données, et elle ferme aussi l'écriture dans la clé nue (14.3). Elle demande un lot à part : elle touche plusieurs écrans. Les trois gabarits de la bibliothèque (14.5) sont une question distincte, puisque la bibliothèque est commune par construction.

## 15. Les neuf échelles sans trimestre : le chemin de Grégoire rejoué (corrige la section 14)

**En bref.** Je ne reproduis pas ce que Grégoire a vu. En suivant son chemin dans un navigateur neuf, aucune échelle n'est écrite et le menu est vide. Aucun fichier publié de cette branche ne contient ces neuf échelles. Je ne conclus donc pas. Une piste est documentée dans le dépôt (l'adresse de l'aperçu n° 69 a déjà servi), et un geste de deux minutes sur l'iPad la confirme ou l'écarte.

### 15.1 Ce que la section 14 avait de faux

Elle affirmait que l'espace regardé « portait un ancien stock » : c'était une inférence présentée comme une explication, sans avoir rejoué le chemin réel. Elle n'avait pas non plus vu que mon banc n'arrivait pas par la vue simple (15.2). Ce qui reste juste : aucun fichier servi ne porte ces échelles ; sans trimestre, l'écran lit la clé commune `echellesTemplates` ; un geste sans trimestre y écrit.

### 15.2 a) Le chemin rejoué, et ce qui diffère

**Ce que j'ai fait.** Chromium, profil neuf, stockage vide, les fichiers de la branche à `e6fb8a8c` ouverts tels quels, en 820 × 1 180. Toute écriture d'une clé d'échelles était tracée avec sa pile d'appels. Puis, par de vrais clics : l'arrivée, le menu ☰, « Vue étendue », Conception, Échelles.

**Un biais de mon premier essai, corrigé.** Sous un navigateur piloté, l'application arrive en vue étendue : `_vueCalculee` (`js/vue-simple.js`) lit `navigator.webdriver`. Un vrai nouveau venu arrive sur l'accueil de la vue simple, comme Grégoire. J'ai donc fait répondre « non piloté » au navigateur : l'application est alors arrivée sur l'accueil de la vue simple. C'est le seul réglage posé ; aucun mode, aucune donnée.

**Résultat, étape par étape.**

| Étape | Clés d'échelles écrites | Ce que l'écran offre |
|---|---|---|
| 1. Arrivée (accueil de la vue simple) | Aucune hors démo. La démo range ses trois échelles dans `demo_echellesTemplates`, son espace à elle. | — |
| 2. ☰, « Vue étendue » | Aucune. | Accueil de la vue étendue. |
| 3. Conception › Échelles, sélecteur à « -- Sélectionne un trimestre -- » | Aucune. | « Crée une nouvelle échelle ou puise dans la bibliothèque » : aucun menu d'échelles. |
| 4. « Consulter la bibliothèque » | — | **Non atteint** : mon script n'a pas trouvé le bouton cliquable à cette étape, et je n'ai pas relancé. |

À la fin de l'étape 3, ni `echellesTemplates` ni `bibliothequeEchelles` n'existent. Les seules collections présentes : `bibliothequeGrilles` (trois modèles de grille) et `bibliothequeAlignements` (un alignement de démonstration).

**Ce qui diffère de sa visite, et que je ne peux pas lever d'ici.**
- Le navigateur : Chromium sur Linux, pas Safari sur l'iPad.
- L'adresse : les fichiers du dépôt ouverts localement, pas l'aperçu Netlify. Le réseau de ce conteneur refuse l'hôte de l'aperçu ; je n'ai donc pas pu vérifier que l'aperçu sert bien ces fichiers-là.
- Le commit : j'ai joué `e6fb8a8c` ; à 13 h 14, l'aperçu servait un commit antérieur de la même branche (au plus `ec5d2562`). Aucun commit de la branche ne touche au semis des échelles hors `niveauxDefaut`.

### 15.3 b) Qui écrit ces échelles

**Dans le code de la branche : personne, mesuré de deux façons.**
- *Par la trace* : pendant tout le chemin, deux fonctions seulement ont touché une clé d'échelles. `migrerEchellesVersBibliotheque` (`js/echelles.js`, appelée par `initialiserModuleEchelles` au démarrage puis à l'ouverture de Conception) lit `echellesTemplates` et n'écrit rien quand la clé est vide. `peuplerNamespace` (`js/demo-namespace.js`) écrit `demo_echellesTemplates`.
- *Par le contenu* : j'ai cherché les noms (« Chimie organique », « générique (exemple) », « Philosophie 101 », « Standards de maîtrise », « Acceptable / Non acceptable ») dans tout ce que Netlify publie (`scripts/construire-publication.mjs` : `index.html`, `styles.css`, `version.js`, `version.json`, `departs.html`, et les dossiers `js`, `css`, `icons`, `libs`, `img`, `autocollants`, `departs`), fichiers binaires compris, et dans les trois codex de départ (`departs/*.zip`, ouverts). Ils n'y paraissent que dans des commentaires et dans le journal des nouveautés, qui annonce leur retrait. Aucun objet d'échelle.

Le code ne peut donc pas avoir fabriqué ces échelles pendant la visite : leur contenu n'est dans aucun fichier servi.

### 15.4 Une piste, sans conclure : l'adresse de l'aperçu n° 69 a déjà servi

- **Fait lu au dépôt** : une demande de fusion n° 69 a existé avant celle-ci. `plans de travail/_archives/PROTOCOLE-358-migration-live.md`, préparé le 28 juin 2026, dit : « ouvrir/mettre à jour la PR #69 ». D'autres documents nomment les PR #70 et #71 (mi-août) et l'aperçu `deploy-preview-82--codexnumeris-051225.netlify.app` (5 sept.). Les numéros ont donc recommencé depuis, et l'adresse `deploy-preview-69--codexnumeris-051225.netlify.app` est la même que celle de l'aperçu de cette ancienne PR.
- **Fait lu au dépôt** : en juin 2026, l'application semait l'« Échelle générique (exemple) », les huit échelles disciplinaires et les gabarits d'échelle de la bibliothèque. C'est exactement ce que Grégoire a vu.
- **Ce que je ne sais pas** : si cet iPad a ouvert l'aperçu de l'ancienne PR #69, ni si Safari garderait ce stockage cinq mois. Je ne peux pas le mesurer d'ici.

Si cette piste est la bonne, l'adresse n'était neuve qu'en apparence. Si elle est fausse, il reste une cause que je n'ai pas trouvée, et qui serait propre à Safari ou à l'aperçu déployé.

### 15.5 c) Sur `main`, pour un nouveau venu

Mesuré sur la branche seulement, dont le code de semis est celui de `main` à une constante près (`niveauxDefaut`). Par le même chemin, un nouveau venu ne reçoit aucune échelle avant de créer un trimestre. *Inférence* pour `main` et pour la production : même résultat. Non mesuré sous Safari.

### 15.6 d) Grilles, cartouches, productions, pratiques

Par le même chemin, dans un profil neuf : aucune clé `grillesTemplates`, `productions`, `pratiquesConfigurables` ni `cartouches_*` n'est écrite hors de l'espace de la démo. Sont écrites, et voulues par le code d'aujourd'hui : `bibliothequeGrilles` (« [Multi] Grille analytique », « [SPE] Checklist de spécifications », « [STD] Grille par objectifs ») et `bibliothequeAlignements` (« Écriture et littérature (démo) »).

### 15.7 e) Pourquoi créer un trimestre n'a laissé que l'échelle de départ

Non reproduit, donc une lecture du code seulement. `migrerResidusClesNues` (`js/trimestres.js`) verse les anciennes clés communes dans le trimestre actif **une seule fois** : le drapeau `migration_residus_cles_nues_done` l'arrête ensuite. Dans un stockage qui a déjà fait ce versement, les échelles restées dans la clé commune ne sont plus déplacées : le trimestre neuf ne reçoit que l'échelle de départ, et la clé commune reste lisible dès qu'aucun trimestre n'est actif. Ce comportement suppose un stockage qui porte déjà ses drapeaux de migration, ce qu'un stockage neuf n'a pas. Il va dans le sens de la piste 15.4, sans la prouver. Dans ma simulation de la section 14, j'avais posé ce drapeau et les échelles ont quand même été déplacées : un autre chemin de migration, que je n'ai pas identifié, les a prises.

### 15.8 Ce que Grégoire peut regarder sur l'iPad pour trancher

1. **Ouvrir l'aperçu dans un onglet de navigation privée** et refaire le même chemin. *Si les neuf échelles ne paraissent pas* : elles venaient du stockage gardé à cette adresse (piste 15.4). *Si elles paraissent* : l'application les écrit bel et bien sous Safari, et ma mesure sous Chromium ne vaut pas pour l'iPad.
2. **Réglages › Safari › Avancé › Données de sites** : chercher `netlify.app`. Une entrée pour l'adresse de l'aperçu, d'un poids notable, avant toute visite du jour, dirait la même chose.
3. **Ouvrir l'aperçu d'une autre demande de fusion récente** (par exemple n° 68) et refaire le chemin : une adresse au numéro différent, pour comparer.

### 15.9 f) Ma recommandation, revue

**Je retire la recommandation de 14.6 tant que le geste 1 n'est pas fait.** Elle reposait sur une cause que je n'avais pas prouvée.

- Si la navigation privée ne montre rien : aucun nouveau venu n'est touché, en ligne non plus. Le seul fait qui reste est qu'un écran de Conception lit et écrit hors de tout trimestre quand une ancienne clé commune existe. La voie « ne rien offrir tant qu'aucun trimestre n'existe » redevient ma recommandation, comme un lot à part et sans urgence. Rien n'est effacé chez personne.
- Si la navigation privée montre les neuf échelles : c'est un défaut vivant, qui contredit le seuil de 60 % pour toute nouvelle personne. Il passerait devant le reste, et il faudrait d'abord trouver ce qui les écrit sous Safari, ce que je n'ai pas su faire d'ici.
