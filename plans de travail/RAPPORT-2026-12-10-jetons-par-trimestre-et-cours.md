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
