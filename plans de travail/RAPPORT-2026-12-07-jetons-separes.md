# Rapport du 7 déc. 2026 : les jetons de délai séparés des jetons de reprise

Branche `lot/jetons-separes-2026-12-07`, partie de `origin/main` (`f13567d`, la 1.267.0). Décision de Grégoire du 4 déc. 2026, 19 h 05 (recommandation acceptée telle quelle) ; consigne `claude/consigne-2026-12-07-jetons-separes.md`. Rien n'est en ligne : demande de fusion en brouillon.

Commits : `c5a02cd` (partie 1), `8f66a35` (#721), `e8e2688` et `5f6cd5b` (défaut trouvé sous Chromium), `2745995` (deux constats de la relecture croisée).

## En bref

- La vue simple n'offre plus que des reprises, sans maximum. Plus de délai de deux jours offert sans être demandé.
- La fiche a deux champs : « Jetons de délai par étudiant·e » et « Jetons de reprise par étudiant·e ». Vide, la reprise est offerte sans compter.
- Le stock : une pratique déjà créée garde son nombre unique pour les deux, lu comme avant. Rien n'est réécrit sans geste.
- Le PDF dit « Reprise : 2 » quand on ne compte pas. Ligne proposée, elle attend ton oui.
- Aucune note ne bouge : les deux bancs d'équivalence sont verts, et aucun lecteur du calcul ne lit les jetons.
- Partie 2 : l'écriture à la lecture (#721) est tarie. #1043 est **arrêté à la mesure** : plan ci-dessous, aucun code.

## Partie 1, point par point

**1. La vue simple.** Mesuré : `blocRepriseDeclaree` (`js/vue-simple-donnees.js`) écrivait `{ nombre: 1, delaiDuree: 2, … }`, un seul nombre pour le délai et la reprise. Fait : il écrit `nombreDelai: 0` et `nombreReprise: null` (reprise sans maximum). « Offrir » sur un bloc déjà réglé, ancien ou neuf, le rallume tel quel (`_blocRegle`). La pratique reste hybride par ses reprises : le registre lit `reprise.nombre > 0`, et une reprise sans maximum vaut `Infinity`. Essai : `sentinelle-jetons-separes-2026-12-07.test.js` § 1, avec break-test. Commit `c5a02cd`.

**2. La fiche.** Mesuré : un seul champ `#mat-jetons-nombre` (`index.html`), écrit dans `nombre` par `lireBlocJetonsMat` (`js/pratiques-gestion.js`). Fait : deux champs, chacun sous son titre (`#mat-jetons-nombre-delai`, `#mat-jetons-nombre-reprise`), écrits dans `nombreDelai` et `nombreReprise`. 0 vaut 0. Le délai vide vaut 0. La reprise vide vaut « sans compter » (`null`). Un nombre négatif tapé à la main vaut 0. La règle de `blocJetonsAEcrireMat` est gardée et étendue : un bloc **porté** n'est plus récrit par l'enregistrement d'un champ voisin (avant : récrit d'office). Sinon, un bloc d'avant serait passé aux deux nombres sans geste. Le témoin de la fiche est reposé après chaque enregistrement (`reposerInstantaneJetonsMat`). Essais : `sentinelle-jetons-par-defaut-2026-10-29.test.js` (a4) à (a9). Commits `c5a02cd`, `e8e2688`, `2745995`.

**3. Le stock.** Mesuré : la forme plate n'avait qu'un `nombre`, dédoublé à la lecture (`_normaliserConfigJetons`, `js/evaluation-jetons.js`). Fait : le moteur lit `nombreDelai` et `nombreReprise` s'ils existent ; sinon, il lit le `nombre` unique pour les deux, `|| 2` compris (un ancien `nombre: 0` reste 2). Pour un bloc d'avant, la configuration rendue est identique à l'octet : aucune clé neuve, `sansMaximum` n'apparaît que sans maximum. **Assumé** : les pratiques déjà créées par la vue simple portent `{ nombre: 1 }`. Elles gardent un jeton de délai et « Reprise : 2 / 1 » dans le PDF, tant que personne n'y touche. Pour les corriger, il faut un geste : régler les deux champs dans la fiche. Les réécrire d'office est exclu, la décision t'appartient. Essais : § 2 et 3 de la sentinelle neuve (« une pratique ancienne garde son comportement »).

**4. Le PDF.** Mesuré : `construireJetons` (`js/synthese-retroaction-data.js`) et `renderRangeeJetons` (`js/synthese-retroaction-rendu.js`) écrivaient `utilisés / max`. Fait : sans maximum, `max: null`, et la ligne devient « Reprise : 2 », sans « / ». Une reprise comptée garde son « / N ». Il n'y a plus de ligne « Délai » quand aucun délai n'est offert. Essai : § 4, avec le vrai module de données et le vrai rendu. Le break-test rougit si « / » ou « Infinity » reparaît.

**5. L'assistant.** Mesuré : `wizard-pratique-v2.js` écrivait `pratique.jetons.nombre` sous le titre « Jetons de reprise ». C'est technique, donc aligné : il écrit `nombreReprise` et relit `nombreReprise`, sinon l'ancien `nombre`. Son libellé est lu dans la fiche (le champ de la reprise). Le délai n'est pas touché : 0 pour une reprise neuve, l'ancien `nombre` pour un bloc d'avant. Limite : le champ de l'assistant exige au moins 1, il ne sait donc pas dire « sans maximum ». Une reprise sans maximum traversée sans toucher au champ (il montre 1) reste sans maximum. Mais une réponse « 1 » voulue ne se distingue pas du défaut et ne s'écrit pas. **Recommandation** : laisser ainsi, puisque la fiche règle ce cas ; ou ajouter à l'assistant une case « sans compter » (mot neuf, donc ton oui). Essais : `sentinelle-assistant-pratique-2026-12-04.test.js` D bis.

## Partie 2 : #1043 et #721

**#721, tari sans condition** (`8f66a35`). `obtenirStatutJetonsEtudiant` posait `jetonsEtudiants[da] = {}` à chaque lecture (`initialiserJetonsEtudiant`, retirée, sans autre appelant). Ouvrir un profil de la démo écrivait donc la clé globale **hors de la démo**. Le banc du parcours « Lire ta classe » tolérait cette fuite nommément ; il ne la tolère plus. Le stock (des entrées `{}`) reste tel quel. Essai : sentinelle neuve § #721, avec break-test. « Attribuer » un jeton prédéfini écrit encore sans que le compte bouge. Ce geste n'a plus ni bouton ni appelant depuis le 11 sept. : il est laissé tel quel, et son retrait est à décider.

**#1043, ARRÊTÉ à la mesure.** La consigne demandait de s'arrêter si la migration ne pouvait pas se faire en lisant la clé du trimestre puis l'ancienne, sans rien effacer ni réécrire de l'ancienne. Mesuré :
- Pour faire de `jetonsEtudiants` et `jugementsDenotation` des clés du trimestre, il faut les inscrire à `CLES_NAMESPACEES` (`js/trimestres.js`). Or trois boucles du démarrage parcourent ce registre et **effacent la clé nue** (`db.removeSync(nomCle)`) :
  - `migrerResidusClesNues` : une fois, chez qui n'a pas encore son drapeau, par exemple un espace sans trimestre actif ;
  - `forcerMigration` : quand un `calendrierComplet` nu existe ;
  - `migrerVersMultiTrimestres`.
  L'ancienne clé serait effacée, contre la décision du 15 oct.
- La Réserve exige une règle pour chaque nom du registre (`_classerCleTrimestre`, `js/reserve.js`). `jugementsDenotation` est rangée par pratique puis par DA ; aucun filtre en place ne la découpe.
- `js/correction-da.js` les déclare globales (l. 172 et 186).
- `jugementsDenotation` porte la note d'une pratique par dénotation : une lecture mal ordonnée change une note.

**Plan proposé** (non codé) :
1. Dans `trimestres.js`, une liste `CLES_SANS_RAPATRIEMENT` que les trois boucles sautent. Un banc montre que la clé nue survit au démarrage dans les trois cas.
2. Inscrire les deux clés à `CLES_NAMESPACEES`.
3. Lecture : la clé du trimestre, sinon l'ancienne clé. Écriture : dans la clé du trimestre seulement ; à la première écriture, l'ancienne est recopiée puis modifiée, jamais réécrite.
4. Une règle de la Réserve pour chacune : `par-da` pour les jetons, une règle neuve « par pratique puis par DA » pour les jugements.
5. `correction-da.js` passe de `globale: true` à la clé du trimestre, avec repli sur l'ancienne.
6. Un banc de bout en bout : deux trimestres ne partagent plus leurs jetons ni leurs jugements ; l'ancienne clé reste lisible et intacte ; la note par dénotation ne bouge pas.

**Supposition nommée** : l'ancienne clé reste lue en repli. Tant qu'un trimestre n'a rien écrit, il voit donc encore le contenu partagé d'avant, démo comprise. C'est le prix de « rien n'est effacé ». La purge viendra après vérification chez toi.

## Défaut trouvé en chemin et corrigé

Trouvé sous Chromium (`jetons-par-defaut-29-oct.spec.js`) : cocher les jetons, enregistrer, puis décocher. Le décochage revenait à l'état de l'ouverture, ne s'écrivait plus, et le badge restait HYB. La cause était la règle du point 2 (un bloc porté gardé sans geste), née de ce lot. C'est corrigé, avec un banc (a7) et son break-test.

## Preuves

- **Vitest** (depuis `tests/`) : 13 865 verts sur 13 865. Au départ, 13 843 sur 13 843.
- **Bancs d'équivalence** : `banc-equivalence-calcul-hybride-2026-11-28` et `banc-equivalence-cumulative-2026-12-04` sont verts. Aucune note ne bouge.
- **Break-tests** : les essais neufs du lot rougissent sur le code de `main` (30 rouges mesurés). Les essais du stock restent verts sur `main`, ce qui est voulu : ils protègent l'existant.
- **Chromium** : 16 specs lancées (jetons, fiche, vue simple, assistant, archivage, reprise, dénotation, « Lire ta classe »). Toutes vertes sauf une : `e1-archiver-trimestre` (la taille « 188,5 Ko » au lieu de « 193,0 Ko »), **aussi rouge sur `origin/main`** dans ce conteneur. Ce rouge vient de l'environnement, pas du lot.
- **Non lancé** : WebKit, qui se juge sur le Mac.

## Relecture croisée

Un sous-agent neuf a relu le diff entier contre la consigne. Ses constats :
1. **Corrigé** (`2745995`) : sur un bloc d'avant qui porte `delaiActif` ou `repriseActif`, le décochage se perdait encore. Le témoin ignore maintenant ces clés. Banc (a8).
2. **Dit ici** : un deuxième texte lu par l'étudiant·e change. Le titre « Jetons utilisés : N / M » du bilan de la rétroaction (`js/evaluation-retroaction.js`) devient « Jetons utilisés : N » sans maximum. Avant le lot, il aurait affiché « / Infinity ». Il est marqué `MOT PROPOSÉ 2026-12-07` et attend ton oui, comme la ligne du PDF.
3. **Dit ici** : « 2 / 1 » survit dans le stock (point 3). Il existe aussi une cause qui ne vient pas du lot : le PDF compte `jetonRepriseApplique || repriseDeId`, le moteur seulement `jetonRepriseApplique`. **Inscrire et continuer.**
4. **Inscrire et continuer** : l'écran d'évaluation montre encore la case « Délai » (0/0) quand aucun délai n'est offert. La cocher est refusé (« Plus de jetons de délai disponibles (0/0 utilisés) »). Le moteur est juste. La cacher demande de garder visible un délai déjà accordé : à mesurer, hors lot.
5. **Assumé** : `obtenirTousTypesJetons` lit 0 comme 0 (avant : `|| 2`). Une forme imbriquée en stock avec `nombre: 0` affiche « /0 » au lieu de « /2 » dans l'infobulle de l'enseignant·e. Le moteur refusait déjà.
6. **Corrigé** : un nombre négatif dans le champ de la reprise donnait « sans compter ». Il vaut maintenant 0. Banc (a9).
7. **Dit au point 5** : la limite de l'assistant.
8. **Remarque** : l'essai (a7) appelle le repos du témoin lui-même. L'appel dans l'enregistrement est couvert par la spec Chromium `jetons-par-defaut-29-oct`, verte.

## Hors consigne, nommé

- `index.html` : en plus des jetons `?v=`, la fiche (les deux champs) et la carte d'Aide « Jetons de reprise », qui citait l'ancien libellé. Le point 2 les rendait nécessaires.
- `js/correction-da.js` : un commentaire seulement, qui nommait la fonction retirée.
- Rien n'est touché dans `js/pratiques/pratique-registre.js`, l'orthopédagogie, `js/accompagnement*.js` ni `js/pack-demo-10.js`.

## Textes proposés (MOT PROPOSÉ 2026-12-07)

**Lus par l'étudiant·e :**
- PDF, bloc « Jetons utilisés », sans maximum : « Reprise : 2 » (au lieu de « Reprise : 2 / 1 »).
- Bilan de la rétroaction, sans maximum : « Jetons utilisés : 2 » (au lieu de « Jetons utilisés : 2 / 1 »).

**Écrans de l'enseignant·e :**
- Fiche : « Jetons de délai par étudiant·e : » et « Jetons de reprise par étudiant·e : ».
- Phrase sous le champ de la reprise : « Laisse vide pour offrir les reprises sans les compter. »
- Carte d'Aide « Jetons de reprise » : « … puis le plafond de chaque type, « Jetons de délai par étudiant·e » et « Jetons de reprise par étudiant·e » (2 par défaut). … font refaire une évaluation complète (laissé vide, leur nombre n'est pas compté), … ».

**Ligne de Nouvelles proposée** (non écrite) : « Les jetons de délai et les jetons de reprise ont maintenant chacun leur nombre dans la fiche de la pratique. Une reprise offerte en vue simple n'ajoute plus de jeton de délai, et le PDF dit le nombre de reprises faites, sans maximum quand tu ne les comptes pas. »

## Trois gestes pour toi, sur l'aperçu (Chrome sur l'iPad, dans un espace vide)

Je les ai joués d'abord sous Chromium, à 1180 × 820 : les trois ont rendu ce qui est décrit.

1. En vue simple, crée une classe, puis « Choisir l'hybride », coche la reprise, « Créer ». Ouvre ensuite la pratique dans la fiche (vue étendue, Conception › Pratiques), carte « Système de jetons ». Tu dois voir « Activer » coché, le délai à 0 et la reprise vide, avec la phrase « Laisse vide pour offrir les reprises sans les compter. »
2. Dans la même fiche, mets le délai à 1 et la reprise à 3. Ferme la fiche, puis rouvre-la : les deux nombres sont restés.
3. Décoche « Activer le système de jetons » : le badge passe à CUM. Recoche : il revient à HYB.
