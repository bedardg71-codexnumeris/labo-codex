# Rapport du 10 déc. 2026 : les jetons et les jugements de dénotation, par trimestre et par cours (#1043)

Branche `lot/1043-jetons-par-trimestre-et-cours`. Partie de `3e79f2d5` (sommet de l'assemblage 1.270), puis rebasée le 10 déc. sur `main` (`21369a0`, la 1.271.0 en ligne) : aucun de ses fichiers n'avait changé entre les deux. Règle de Grégoire du 9 déc., 18 h 10 : « Les jetons ne sont pas transmissibles d'un trimestre à l'autre ou d'un cours à l'autre. » Consigne : `CONSIGNE-1043-jetons-par-trimestre-et-cours.md` (dossier du projet). Rien n'est en ligne, rien au changelog : demande de fusion en brouillon.

Commits : `a94dc98` (le banc rouge d'abord), `50ff931` et `97a6a5b` (en cours, avant et après la pause), `7e325a7` (le lot).

## En bref

- Ce qui s'écrit à partir de ce lot est rangé par trimestre et par cours. Un jugement saisi dans un cours ne paraît plus dans un autre, ni dans un autre trimestre. Un jeton utilisé dans un cours ne compte plus dans un autre.
- L'ancienne liste n'est ni effacée ni réécrite. Elle reste lue tant que rien de neuf n'a été saisi pour le même élève.
- **Conséquence assumée, à trancher par toi** : ce qui a été saisi AVANT le lot reste donc visible dans tout cours et tout trimestre où le même élève rencontre la même pratique. Le lot tarit la source, il ne répare pas le stock.
- Aucun texte d'écran n'est changé.
- Aucune note ne bouge pour les données existantes (mesuré par la lecture ; limite au § Bancs).

## Ce qui a été mesuré avant de coder

- Un jeton de délai ou de reprise n'a pas de compteur : c'est une marque sur une évaluation (`jetonDelaiApplique`, `jetonRepriseApplique`, `jetonRepriseCibleeApplique`). Les évaluations sont déjà rangées par trimestre : le partage entre trimestres n'existait pas pour ces jetons.
- Le compte (`compterJetonsUtilises`, `js/evaluation-jetons.js`) prenait toutes les évaluations du trimestre, sans regarder le cours. C'est là qu'un jeton passait d'un cours à l'autre.
- `jetonsEtudiants` est un magasin dormant : « attribuer » et « retirer » n'ont plus ni bouton ni appelant, et les types personnalisés ne sont jamais rendus par le lecteur. Il était écrit sous le nom nu, donc partagé par tous les trimestres.
- `jugementsDenotation` s'écrivait sous le nom nu de fait (le nom n'était pas au registre des clés du trimestre). Sa forme : `{ [pratique]: { [DA]: saisie } }`.
- La pratique ne suffit pas à séparer les cours : une pratique du trimestre peut servir deux cours.

## La clé retenue (proposée)

`<trimestre>_<nom>_c_<coursId>`, par exemple `a2026_jugementsDenotation_c_COURS123`. Sans cours actif : `<trimestre>_<nom>`.

Ordre de lecture, élève par élève : la clé du cours, puis celle du trimestre, puis l'ancienne liste nue. La première qui porte l'élève l'emporte. L'écriture ne va que dans la clé du cours.

Le cours actif est `infoCours.id`, lu au stockage : c'est la valeur que la sauvegarde pose sur une évaluation (`coursId`) et celle que compare le filtre de cours des lectures.

Supposé : `_c_` comme séparateur (les familles voisines utilisent `_gc_` pour le groupe-cours).

## Ce qui est fait, étape par étape

1. **Registre** (`js/trimestres.js`). Les deux noms entrent dans `CLES_NAMESPACEES`. Une liste neuve, `CLES_SANS_RAPATRIEMENT`, fait sauter ces deux noms par les trois boucles du démarrage (`forcerMigration`, `migrerResidusClesNues`, `migrerVersMultiTrimestres`) : sans elle, l'ancienne liste aurait été déplacée dans le trimestre actif puis effacée.
2. **Jugements** (`js/pratiques/denotation-jugements.js`). Lecture en trois sources, écriture dans la clé du cours. `saisiesDeLaPratique` rend les saisies d'une pratique dans toutes les clés du trimestre (l'éditeur de cibles s'en sert pour savoir si une cible retirée était cochée).
3. **Jetons** (`js/evaluation-jetons.js`). Le compte filtre par cours : celui de l'évaluation sur laquelle on agit, sinon le cours actif. Une évaluation sans `coursId` (d'avant) compte dans chaque cours, comme le fait déjà le filtre de cours des lectures. Le magasin dormant suit la même clé que les jugements.
4. **Réserve** (`js/reserve.js`). L'archive d'un groupe n'emporte que la clé du cours de ce groupe, réduite à ses élèves. Elle accepte l'id du cours ou celui du groupe-cours (voir Trouvailles, 1).
5. **« Corriger le DA »** (`js/correction-da.js`). Les deux familles ne sont plus « globales ». Les clés du trimestre et du cours suivent le nouveau DA. L'entrée de l'ancienne liste n'est pas déplacée : elle est recopiée sous le trimestre au nouveau DA, et l'ancienne reste telle quelle.
6. **Registre des données** (`docs/DATA-OWNERSHIP.md`) : paragraphe #1043.

Sans trimestre actif (un espace où rien n'est créé), tout se lit et s'écrit sous le nom nu, comme avant le lot. C'est la seule exception à « l'ancienne liste n'est jamais réécrite ». Inféré : sans trimestre il n'y a ni élèves ni écran de saisie, donc aucune donnée réelle à protéger. Deux bancs existants (DEN-2, DEN-3) écrivent dans cet état et sont restés tels quels.

## Source ou stock ?

**Source tarie, stock laissé.** Rien n'est réécrit chez personne. Le stock, ce sont les jugements et les jetons personnalisés écrits sous le nom nu avant le lot.

Ce que voit un deuxième cours, ou un trimestre suivant, tant qu'il n'a rien écrit : l'ancienne saisie, si le même DA y rencontre la même pratique. Cas concret : un élève qui reprend le cours avec la même pratique paraît déjà jugé, cibles cochées, jusqu'à ce que tu ressaisisses. Mesuré au banc Chromium, qui l'affirme en toutes lettres.

Trois règles possibles. Le choix touche ce qu'une note veut dire et tes données : il te revient.

- **A. Laisser ainsi** (l'état du lot). Aucune note d'A2026 ne bouge. Le partage du stock dure jusqu'à la première ressaisie.
- **B. Ne lire l'ancienne liste que dans le trimestre où elle a été écrite.** Chaque saisie porte une date : on la comparerait aux dates du trimestre. Le partage entre trimestres cesse pour le stock. Le partage entre deux cours du même trimestre reste, faute de savoir dans quel cours la saisie a été faite. Inféré : les notes d'A2026 ne bougent pas si les dates de ses saisies tombent dans A2026 ; à mesurer sur tes données avant de coder.
- **C. Ne plus lire l'ancienne liste du tout.** La règle est tenue sans reste, mais toute note par dénotation déjà saisie disparaît de l'écran (la liste reste sur le disque). Contraire à « aucune note ne doit bouger ».

Ma proposition : B, après mesure sur ton trimestre réel. Elle ne vaut que si la mesure confirme l'inférence.

## Textes d'écran

Aucun mot changé. Deux effets visibles sans mot neuf :

- La fenêtre « Corriger le DA » additionne les entrées de chaque clé. Un élève qui a une saisie d'avant et une saisie dans un cours affiche « 2 jugements de dénotation » pour une seule pratique. Relevé par la relecture croisée.
- Le codex n'a pas de libellé pour les clés neuves : là où il liste ses clés, le nom technique paraît. Un libellé serait un mot neuf, donc ton oui.

## Bancs

- Rouge avant le code : `sentinelle-1043-jetons-par-trimestre-et-cours.test.js`, 11 rouges sur 20 sur la 1.270. Précision : une partie des rouges des jetons tenait à des fonctions qui n'existaient pas encore ; les rouges des jugements et du compte étaient des rouges de comportement.
- Vitest, suite complète : 14 078 verts, 1 rouge (un essai de l'audit du 5 sept. qui attendait l'ancienne clé), corrigé puis relancé seul avec les bancs touchés (120 verts). La suite complète n'a pas été relancée après cette dernière retouche d'un banc.
- Chromium, huit fichiers, 15 essais verts : le banc neuf `1043-jetons-par-trimestre-et-cours.spec.js`, `976-corriger-le-da` (adapté), DEN-2, DEN-3, `1007-lignes-notes-2b`, `jetons-par-defaut-29-oct`, `pratique-restee-en-denotation`, `sentinelle-717-editeur-cibles`. Un Chromium vert est un indice, pas un verdict Safari.
- **WebKit, iPad : non vus.** Le Mac n'a pas été sollicité.
- Break-tests de la relecture croisée, tous rouges comme attendu : garde retirée d'une boucle du démarrage (1 rouge), filtre de cours retiré du compte (2), héritage retiré de « Corriger le DA » (12), règle du cours retirée de la Réserve (2).
- Limites : aucun banc ne fait calculer la note par le moteur ; « la note ne bouge pas » est prouvé par `lireJugementDenotation`, que le moteur appelle (`js/pratiques/pratique-configurable.js`, deux sites). Le banc Chromium pose le cours à la main ; le changement de cours par l'écran n'est pas exercé.

## Un défaut trouvé par le banc de bout en bout

La première version lisait le cours par `obtenirContexteCoursActif`. Cette fonction n'est pas exposée sur `window` : dans l'app, le cours n'était jamais vu et tout tombait dans la clé du trimestre. Les bancs Vitest étaient verts parce qu'ils fournissaient la fonction. Le banc Chromium l'a montré ; le cours est maintenant lu au stockage et le faux appui est retiré du banc.

## Relecture croisée

Faite par un sous-agent neuf, en lecture seule, sur le diff et la consigne. Aucun défaut bloquant. Ses constats sont repris ici : le partage du stock (§ Source ou stock), l'exception sans trimestre actif, le compte de la fenêtre « Corriger le DA », les deux limites des bancs, les trouvailles 1 à 3.

## Trouvailles (inscrire et continuer, rien corrigé)

1. `infoCours.id` vaut l'id du groupe-cours par un seul chemin, dormant : `changerCoursDepuisEntete` (`js/contexte.js`) n'a aucun appelant. S'il se réveillait, les saisies changeraient de clé. La Réserve couvre déjà les deux ids.
2. Le garde du retrait d'un groupe (`porteursDeResultats`, `js/vue-simple-donnees.js`) ne reconnaît pas la forme des jugements, rangés par pratique puis par élève. Antérieur au lot : un groupe qui n'a que des jugements peut être retiré, ses jugements restent sans groupe. Rien n'est effacé.
3. Écrire un jugement sans cours actif le range dans la clé du trimestre, lue par tous ses cours. Inféré : la fenêtre est très courte (au changement de trimestre, avant que l'écran rétablisse le cours).
4. L'archive d'un groupe n'emporte pas l'ancienne liste nue. Déjà vrai avant le lot.
5. `js/presences-rapport.js` (vers la ligne 190) appelle aussi `obtenirContexteCoursActif` derrière un `typeof` : ce repli ne s'exécute jamais dans l'app.
6. Le PDF compte les reprises par `jetonRepriseApplique || repriseDeId`, le moteur par `jetonRepriseApplique` seul. Antérieur au lot, non mesuré plus loin.

## À l'assemblage

- `index.html`, `version.js`, `version.json`, `js/init-inline.js`, `js/main.js` ne portent que les jetons anti-cache posés par `release.mjs --build-only` : la release de l'assemblage les reposera.
- `BACKLOG.md` n'est pas touché.

## Ce qui t'attend

1. Le stock d'avant : règle A, B ou C ?
2. La clé `<trimestre>_<nom>_c_<coursId>` : d'accord ?
3. La fenêtre « Corriger le DA » : garder le compte par entrée, ou compter une fois par pratique ?
4. Le magasin dormant des jetons personnalisés (« attribuer », « retirer », sans bouton depuis le 11 sept.) : le retirer ?

---

# Suite du 10 déc. 2026 : par groupe-cours, et la règle B (pour la 1.273)

Branche `lot/1043-jetons-par-groupe-cours`, partie du sommet de `lot/1043-jetons-par-trimestre-et-cours` (`b252ac7`, le lot qui part dans la 1.272). Décisions de Grégoire du 10 déc., 15 h 16 à 15 h 22 : ranger par groupe-cours (« plus simple pour les distinguer »), règle B pour l'ancien stock, et « Il ne faut pas s'en faire avec les anciennes données. Il n'y a pas d'ancien utilisateur sauf moi. » Rien n'est en ligne, rien au changelog : demande de fusion en brouillon. Le Mac et la branche d'assemblage de la 1.272 n'ont pas été touchés.

Cette suite répond aux questions 1 et 2 du rapport ci-dessus. Les questions 3 et 4 restent ouvertes, non tranchées ici.

## En bref

- Ce qui s'écrit est rangé par trimestre et par groupe-cours : `<trimestre>_<nom>_gc_<groupeCoursId>`, le suffixe des familles voisines (`etudiantsSuivis`, `datesVerrouillees`). Sans groupe-cours actif : `<trimestre>_<nom>`.
- Ordre de lecture, élève par élève : le groupe-cours, puis le cours (`_c_`, ce qui aura été écrit pendant la 1.272), puis le trimestre, puis l'ancienne liste. La clé du cours n'est plus jamais écrite.
- Règle B : une saisie de l'ancienne liste n'est lue que dans le trimestre de sa date.
- Le compte des jetons de délai et de reprise se fait dans le groupe-cours de l'évaluation.
- Aucun texte d'écran n'est changé.

## Ce qui a été décidé en codant (à corriger si tu le vois autrement)

1. **Le trimestre d'une date.** Un trimestre court de sa date de début (`cadreCalendrier.dateDebut`) jusqu'au début du trimestre suivant. Raison : une note saisie après la fin des cours, pendant la correction, reste celle de son trimestre. Une date d'avant tous les débuts connus va au plus ancien trimestre.
2. **Un trimestre actif sans date de début ne peut pas juger** : il lit toute l'ancienne liste, comme avant. Choisi pour qu'aucune note ne disparaisse faute de calendrier.
3. **Une saisie sans date n'est pas lue** dès que le trimestre a une date de début. Mesuré dans le code : l'écriture d'un jugement pose toujours une date depuis DEN-2. Non mesuré sur tes données : si une de tes saisies d'A2026 n'avait pas de date, sa note ne paraîtrait plus. Le diagnostic de console `diagnostic-1043-stock-jugements.js` (dossier du projet, lecture seule, jamais lancé) peut le dire.
4. **Les anciens jetons personnalisés** (magasin dormant) : la date d'une entrée est celle de son dernier geste dans `_historique`. Sans geste daté, l'entrée n'est pas lue.
5. **Le compte des délais et des reprises.** Une évaluation porte son groupe-cours (`groupeCoursId`, posé par la sauvegarde). Le compte prend le groupe-cours de l'évaluation sur laquelle on agit, sinon le groupe-cours actif. Une évaluation d'avant, sans groupe-cours, retombe sur la règle du cours (celle de la 1.272). Conséquence à connaître : un élève qui change de groupe dans le même cours repart avec un compte neuf pour les évaluations faites dans son nouveau groupe.
6. **« Corriger le DA »** ne recopie de l'ancienne liste que ce que le trimestre actif en lit (règle B). Les clés `_gc_` suivent en place, comme les clés `_c_`.
7. **Réserve.** La clé `_gc_` du groupe archivé part entière (elle n'appartient qu'à lui). La clé `_c_` continue de partir réduite aux élèves du groupe.

## Source ou stock ?

**Source déplacée, stock laissé.** Rien n'est réécrit ni effacé : ni l'ancienne liste, ni ce que la 1.272 aura écrit sous `_c_`. Ce stock reste lu en repli.

Ce qui reste partagé, assumé :

- Entre deux groupes du même cours et du même trimestre, une saisie de l'ancienne liste ou de la clé du cours reste lue par les deux tant que le groupe n'a rien écrit pour l'élève. On ne sait pas dans quel groupe elle a été faite. Cas concret : il faudrait que le même élève soit dans deux groupes du même cours, avec la même pratique.
- Le stock de la clé du cours (`_c_`) n'a pas de règle de date : il est déjà rangé par trimestre.

## Bancs

- Vitest, suite complète, après la dernière retouche : 14 093 verts sur 14 093 (1 046 fichiers).
- Sentinelle `sentinelle-1043-jetons-par-trimestre-et-cours.test.js` : 33 essais, dont deux sections neuves, F (deux groupes du même cours, stock de la 1.272 lu et jamais écrit) et G (règle B). Le banc pose maintenant un groupe-cours avec chaque cours.
- Break-tests, tous rouges comme attendu puis code rétabli : règle B retirée des jugements (2 rouges), écriture remise dans la clé du cours (5), filtre de groupe-cours retiré du compte (2), règle B retirée des jetons (1).
- `correction-da-976.test.js` (27 verts) : les clés `_gc_` suivent le DA ; un essai neuf sur la règle B. Limite : cet essai fournit au module la réponse des propriétaires (« rien n'est de ce trimestre ») ; il ne monte pas les vrais propriétaires avec lui.
- `sentinelle-1021-archive-groupe…` : la clé `_gc_` du groupe part, celle de l'autre groupe ne part pas.
- Chromium, 15 essais verts sur 9 fichiers : `1043-jetons-par-trimestre-et-cours` (adapté : groupe-cours, deux groupes du même cours, règle B dans l'app chargée), `976-corriger-le-da`, `jetons-par-defaut-29-oct`, `1007-lignes-notes-2b`, DEN-2, DEN-3, `pratique-restee-en-denotation`, `sentinelle-717-editeur-cibles`. Lancés avec une configuration jetable (le dépôt ne déclare que WebKit) et le Chromium déjà installé dans le nuage. Un Chromium vert est un indice, pas un verdict Safari.
- Un rouge utile en chemin : `976-corriger-le-da` plantait un ancien jeton sans date ; sous la règle B, il n'était plus compté dans la démo. Le banc date maintenant ce geste du début du trimestre actif. C'est l'effet du point 4, vu dans l'app.
- **WebKit, iPad : non vus.**
- Limites inchangées : aucun banc ne fait calculer la note par le moteur ; le changement de groupe par l'écran n'est pas exercé (le banc pose `groupeCoursActif` au stockage, là où le code le lit).
- Pas de relecture croisée par un sous-agent cette fois (usage serré).

## Trouvailles (inscrire et continuer, rien corrigé)

7. Le garde du retrait d'un groupe (`_planDuRetrait`, `js/vue-simple.js`) lit ses clés composées par `cle(prefixe + groupe.id)`. Lu dans le code, non mesuré à l'écran : `cle()` ne reconnaît pas un nom composé comme `etudiantsSuivis_gc_<id>` et le rend nu, donc ce garde lirait une clé qui n'existe pas. Pour cette raison, les clés `_gc_` des jugements n'ont pas été ajoutées à `PREFIXES_DU_GROUPE` : elles n'y seraient pas vues. La trouvaille 2 (un groupe qui n'a que des jugements peut être retiré) tient donc toujours.
8. La trouvaille 1 (`infoCours.id` qui vaudrait l'id du groupe-cours par un chemin dormant) ne touche plus l'écriture : elle passe par `groupeCoursActif.id`.

## À l'assemblage de la 1.273

- Cette branche contient les commits du lot de la 1.272. Une fois la 1.272 sur `main`, la rebaser sur `main` ne devrait garder que ses propres commits ; les fichiers de version et les jetons anti-cache sont à reposer par la release.
- Aucune ligne proposée pour les Nouvelles : rien ne change à l'écran.

## Ce qui t'attend encore

3. La fenêtre « Corriger le DA » : garder le compte par entrée, ou compter une fois par pratique ? (Avec une clé de plus par groupe, un élève peut afficher un jugement de plus pour la même pratique.)
4. Le magasin dormant des jetons personnalisés : le retirer ?

---

# Suite du 10 déc. 2026, fin d'après-midi : tes quatre réponses

Tes réponses ont été prises sur des cartes du fil « Planifier la nuit sur la page de tri » (10 déc., 16 h 53 à 16 h 56) et relues là avant de coder. Les quatre questions du rapport sont closes.

1. **La règle du trimestre d'une date** (« Oui, cette règle ») : confirmée, rien à changer. Les points 1 et 3 de « Ce qui a été décidé en codant » tiennent.
2. **La clé par groupe-cours** : décidée le 10 déc. à 15 h 22, codée plus haut.
3. **« Corriger le DA » compte un jugement par pratique** (« Une fois par pratique »). Codé : la fenêtre additionne les pratiques distinctes pour lesquelles l'élève a une saisie, toutes clés du trimestre confondues. Ce qui est déplacé ne change pas : chaque entrée de chaque clé suit le DA. Break-test : sans la règle, deux essais rougissent.
4. **Le magasin dormant des jetons personnalisés** (« Oui, retirer le code »). Retiré de `js/evaluation-jetons.js` : « attribuer », « retirer », le lecteur du magasin et ses clés, la branche des types personnalisés du statut. Les points 4 de la section précédente (date d'un ancien jeton) et la part « jetons » du point 6 n'ont donc plus d'objet.

## Ce que le retrait laisse, assumé

- **Rien n'est effacé ni réécrit.** L'ancienne clé `jetonsEtudiants` et, s'il en existe, les clés `<trimestre>_jetonsEtudiants…` restent sur le disque, sans lecteur.
- Les deux noms restent au registre des trimestres. Sans eux, le démarrage déplacerait l'ancienne clé dans le trimestre actif puis l'effacerait.
- Décidé seul, à corriger si tu le vois autrement : la Réserve et « Corriger le DA » nomment encore ces clés. Ce stock continue donc de voyager avec une archive et de suivre un DA corrigé, comme avant. Les en retirer est possible ; ça change les mots du refus « Ce DA porte déjà des jetons… » et une dizaine d'essais. Inscrit, pas fait.
- Le compte des jetons de délai et de reprise n'est pas touché : il n'a jamais eu de magasin.
- Le rangement des jetons personnalisés par groupe-cours, écrit le même jour, part avec le magasin. Il n'a jamais été en ligne.

## Bancs de cette suite

- Vitest, suite complète : 14 091 verts et 1 rouge sur 14 092 (un essai de `correction-da-976` qui fournissait encore la réponse du propriétaire retiré). Corrigé, puis relancé avec les deux autres bancs touchés : 117 verts. La suite complète n'a pas été relancée après cette retouche d'un banc.
- Le compte d'essais baisse de 14 093 à 14 092 : cinq essais qui attribuaient ou lisaient un jeton personnalisé sont partis avec le magasin, trois essais neufs (section H de la sentinelle) et un essai neuf du compte par pratique sont entrés.
- Chromium, 8 essais verts sur 4 fichiers : `976-corriger-le-da`, `1043-jetons-par-trimestre-et-cours`, `jetons-par-defaut-29-oct`, `je-regarde-lire-ta-classe-2026-11-22`.
- **WebKit, iPad : non vus.**

---

# Suite du 11 déc. 2026 : tes trois réponses du matin

Prises sur des cartes de ce fil, entre 7 h 15 et 7 h 19. Dans cette section, « les Archives » désigne ce que le code appelle encore la Réserve (`js/reserve.js`) : le nom a changé à l'écran, pas dans les fichiers.

1. **Un trimestre actif sans date de début lit tout l'ancien stock** (« Oui, tout lire ») : confirmé, rien à changer.
2. **Le compte des jetons de délai et de reprise se fait par groupe-cours** (« Oui, par groupe-cours ») : confirmé, rien à changer.
3. **Le vieux stock des jetons personnalisés n'est plus nommé** (« Non, ne plus le nommer »). Codé. Ce point remplace le troisième tiret de « Ce que le retrait laisse, assumé », plus haut.

## Ce qui change avec le point 3

- **« Corriger le DA »** ne déplace plus ce stock, ne le compte plus, et ne refuse plus à cause de lui. Le refus « Ce DA porte déjà des jetons… » ne peut plus paraître.
- **Un effet à l'écran, sans mot neuf** : dans la fenêtre « Corriger le DA », sous « Suivent aussi : », la ligne « • N jetons » ne paraît plus.
- **Les Archives** n'emportent plus ces clés avec un groupe. Elles sont classées « exclue », donc aucune archive ne les signale comme une clé sans règle.
- **Rien n'est effacé ni réécrit.** Le stock reste sur le disque sous le DA qu'il porte. Les deux noms restent au registre des trimestres, pour que le démarrage ne déplace ni n'efface l'ancienne clé.
- Assumé : une archive faite avant ce lot contient encore ces clés. À l'import, elles reviennent sur le disque comme avant, sans lecteur. Non mesuré.

## La branche est ramenée sur `main`

La 1.272.0 est en ligne et la demande n° 107 est fusionnée. `main` (`7f465c1`) a été fusionné dans la branche, sans conflit. La demande n° 117 vise maintenant `main`.

## Bancs de cette suite

- Vitest, suite complète, après la fusion de `main` : 14 289 verts sur 14 289 (1 065 fichiers). Limite : lancé avec le Vitest déjà installé dans le nuage ; `main` a monté la version exigée et l'installation n'a pas été refaite.
- `correction-da-976.test.js` : 26 essais. Cinq essais sur la façon dont les jetons suivaient le DA sont remplacés par quatre essais qui montrent que le stock reste octet pour octet. L'échec simulé sur la dénotation est passé de la 17e à la 16e écriture.
- `sentinelle-1021-archive-groupe…` : 17 essais ; aucune clé de jetons ne part, aucune n'est sans règle.
- Chromium, 2 essais verts : `976-corriger-le-da` (la fenêtre sans la ligne des jetons, le stock resté sous l'ancien DA) et `1043-jetons-par-trimestre-et-cours`. Lancés avant la fusion de `main`, pas après.
- **WebKit, iPad : non vus.**

Il ne reste aucune question ouverte sur ce lot.
