# Consigne de codage : traces d'apprentissage, lot B (1.277) : observer et converser hors de « Par standards »

Version 2 (QB1-QB3 réglées), 15 déc. 2026, fil « Écrire la consigne de codage de la 1.277 » (Opus). Pour un fil de codage **Fable** (`claude-fable-5-2`), règle de Grégoire du 10 déc. (codage avec Fable ; cadrage et vérifications avec Opus).
Mesuré en lecture sur `main` = `e16c6c335` (1.275.0). Rien n'est codé.

Sources du cadrage (à lire avant de coder) :
- `/mnt/project-files/plan-1.275/CADRAGE-profil-categorie-suivie.md` (version 2, 14 déc. ; le lot B y porte encore le numéro 1.276, la 1.276 est devenue « deux barres ») ;
- `/mnt/project-files/plan-1.278/CADRAGE-lot-C-objet-suivi.md` (le lot C, 1.278, lira ce que ce lot écrit) ;
- `plans de travail/TEXTES-2026-12-14-traces-apprentissage.md` (textes T1-T15 du lot A, validés le 14 déc.).

## 0. Ce qui est décidé

- Grégoire, 14 déc. : une trace d'apprentissage vient d'une production, d'une conversation ou d'une observation (Davies ; Voisard, triangulation). En cumulative, une trace s'attache au **critère de grille**.
- Grégoire, 14 déc. : « pas de doublon avec Par standards ; même moteur ; toutes les pratiques, cumulative comprise ».
- **Q6** (14 déc., 9 h 13) : Observer propose **tous les critères du cours, reconnus par leur nom, quelle que soit la grille**.
- **Q7** (lot C, pour mémoire) : une trace sans niveau ne pèse pas dans le classement force / en progression / défi.
- Lot C (1.278) : C1 lit, pour un critère, « les niveaux de ses copies + les traces d'observation et de conversation du lot B ». Ce lot doit donc écrire des traces qu'un lecteur pur retrouve **par critère** (clé `cleCritere`).
- Les questions encore ouvertes sont au § 7. Ne pas coder ce qu'elles touchent avant leur réponse.

## 1. Ce que le code fait aujourd'hui (faits mesurés sur e16c6c335)

1. **Observer** (`js/observation-cibles.js`, 536 lignes) ne s'ouvre que depuis le bandeau du tableau des cibles (`js/tableau-cibles.js:273` et `:454`), donc seulement en « Par standards ». `ouvrir(ctx, retour)` (`:382`) exige `ctx.ensemble`, `ctx.cibles` (non vide), `ctx.etudiants`, et lit `ctx.inscriptions`.
2. Une cible y a la forme `{ id, etiquette, criteres: [...] }`. Une cible sans critère donne déjà un écran « texte seul » (`MOTS.sansCritere`, `:66`). Les tampons qui déclarent un critère se placent sur sa rangée (`InscriptionsCibles.rapprocherTampons`, rapprochement par texte contre `cible.criteres`), les autres au-dessus.
3. L'écriture : `saisieObservation` (`:139`) puis `InscriptionsCibles.inscrire([saisie], { geste })` (`:454-466`), **sans magasin** : tout va à la clé par trimestre `inscriptionsCibles`. Une observation n'a jamais de niveau (`niveau: null`), jamais de production, `origine` = `observation` ou `conversation`.
4. `InscriptionsCibles` (`js/pratiques/inscriptions-cibles.js`, 815 lignes) accepte un **magasin** en option depuis le 2 déc. (`:688-761`, `estUnMagasin`, `lireToutes(magasin)`, `inscrire(saisies, { magasin })`, `annuler(id, raison, { magasin })`). L'ortho s'en sert (`js/orthopedagogie/dossiers-service.js:1107-1180`, `magasinObservations`).
5. Les lecteurs de `inscriptionsCibles` qui filtrent par `ensembleId` : `NoteCibles` (`js/pratiques/note-cibles.js:245`, `:405`, `:435`), `historiqueDeLaCase`, `vusALaDate`, `dejaInscritALaDate`, `compterParCible`. Ceux qui la portent telle quelle (liste de clés) : `js/trimestres.js:213`, `js/reserve.js:103`, `js/vue-simple-donnees.js:195`, `js/demo-namespace.js:225`, `js/db.js:2297` (propriétaire), `js/correction-da.js:142` (champ `da`), `js/codex.js:2727` (fusion des listes à `id`).
6. **Profil, lot A** (`js/traces-apprentissage.js`, 271 lignes) : `calculer` compte les tampons des catégories d'observation posés sur les copies, puis ceux des inscriptions d'origine `observation` ou `conversation` **de toute la clé, sans filtre d'ensemble** (`:138-160`). Il ne compte que les tampons : une observation faite seulement d'un texte n'y paraît pas. Le rangement par critère (`rangerParCritere`, `:163`) suit le critère **déclaré par le tampon**, pas un critère choisi.
7. **Clé d'un critère par son nom** : `cleCritere(nom)` (`js/profil-etudiant-helpers.js:892`) : minuscules, sans accents, sans espaces. C'est la règle des moyennes par critère (#529) et du graphique des critères (`criteresDistinctsDesEvaluations`, `:907`, nom montré = celui de la copie la plus récente). Ne pas confondre avec `normaliserNomCritere` de `js/trimestres.js:2755` (espaces en `_`, export) ni avec `_normaliserNomCritere` du dépistage.
8. **Export de recherche** : `construireTracesApprentissage` (`js/trimestres.js:2667`), format 1.5 depuis le lot A, porte `copies` et `hors_copie`.
9. Les tampons offerts à l'écran : `travauxOutils.tamponsDObservation()` (`js/travaux-outils.js:1093`), avec `critere` déclaré (texte libre).
10. Bancs existants à garder verts et à imiter : `tests/unit/sentinelle-observation-par-standards.test.js`, `sentinelle-tampons-observation-lot-2-observer.test.js`, `sentinelle-traces-apprentissage-lot-a-1-275.test.js`.

## 2. Le choix technique retenu : la même clé, un ensemble par groupe-cours

Le cadrage parlait d'« un magasin neuf ». Mesure faite, la consigne retient **la même clé `inscriptionsCibles`**, avec un **pseudo-ensemble par groupe-cours** :
- `ensembleId` = `criteres:<id du groupe-cours>` (préfixe constant, exporté par le module, p. ex. `InscriptionsCibles.ENSEMBLE_CRITERES`) ;
- `cibleId` = `cleCritere(nom du critère)` ;
- le reste de la forme ne change pas (`niveau: null` toujours (QB2), `criteres: []`, `tampons`, `noteBreve`, `origine`).

Pourquoi : la fusion du codex, la Réserve, la correction d'un DA, l'espace de la démo, la suppression d'un trimestre et le lot A du profil la portent déjà ; aucune clé neuve à inscrire à six endroits. `NoteCibles` filtre par l'ensemble de la pratique : un pseudo-ensemble n'entre jamais dans une note « Par standards ». **À vérifier par un banc** (§ 5, B-NC).

Si le codage trouve un lecteur de la clé qui ne filtre pas par ensemble et que ces traces fausseraient (autre que le profil, qui doit les voir), le dire dans le rapport et le corriger par un filtre explicite, pas par une clé neuve.

## 3. Le travail, dans l'ordre

### B1. Les critères du cours (fonction pure, sans écran)
- Une fonction pure (module neuf `js/pratiques/criteres-du-cours.js` ou dans `inscriptions-cibles.js`, au choix du codeur, justifié) : pour un groupe-cours, la liste `{ id: cleCritere(nom), etiquette: nom montré, criteres: [] }` de **tous** ses critères : ceux des grilles des productions du groupe-cours et ceux que portent ses évaluations (`evaluation.criteres[].critereNom`), réunis par `cleCritere`. Nom montré : celui de la source la plus récente, comme `criteresDistinctsDesEvaluations`.
- À mesurer : comment une production désigne sa grille, et quelles productions sont « du groupe-cours » (s'inspirer de ce que lit le tableau de notation). Dire dans le rapport la règle retenue.
- Ordre : celui de la grille la plus employée, puis par nom (proposition ; à dire au rapport).
- Bancs : doublons de casse, d'accents et d'espaces réunis ; « Structure » et « Structure du texte » restent deux ; groupe sans grille → liste vide.

### B2. Observer accepte un « critère » à la place d'une cible
- `ObservationCibles.ouvrir(ctx)` reçoit un contexte de mode critères : `ctx.mode = 'criteres'`, `ctx.ensemble = { id: 'criteres:<groupe>' }`, `ctx.cibles` = la liste de B1. Le mode « Par standards » ne change pas d'un octet à l'écran (banc de non-régression sur ses mots et son HTML).
- En mode critères : l'écran dit « critère » là où il dit « cible » (mots neufs, au fichier TEXTES) ; pas de rangées « Respecté / Non respecté » (un critère de grille n'a pas de sous-critères) ; les tampons qui **déclarent ce critère** (rapprochement par `cleCritere` du critère déclaré contre l'id du critère) passent en tête, les autres suivent.
- Le refus d'une observation vide ne change pas de règle : un tampon ou un texte suffit.
- Le carrousel, « vu aujourd'hui », « absent aujourd'hui », « Régler mes tampons », la date (`dater`) marchent de même.
- Écriture : `InscriptionsCibles.inscrire` sans magasin (même clé, § 2).

### B3. La porte d'entrée hors « Par standards » (QB1 : Évaluation)
- Grégoire (15 déc., 11 h 36, Toronto) : la porte est dans **Évaluation**.
- Lecture retenue : un bouton « Observer » dans l'en-tête d'Évaluation › Liste (`index.html` ~8063, présente dans toutes les pratiques), offert pour toute pratique qui n'est pas « Par standards » ; et, quand le Tableau de notation s'affiche pour la pratique (cumulative en points, hybride, spécifications), le même bouton à son bandeau, comme celui du tableau des cibles. En « Par standards », rien ne change (le bouton du tableau des cibles reste le seul).
- À mesurer : l'endroit exact de l'en-tête de la Liste (iPad, 48 px, vue étendue) ; dire au rapport où il est posé, capture à l'appui.
- Sans critère dans le groupe-cours (aucune grille) : la porte dit pourquoi et où créer une grille, elle ne s'ouvre pas sur un écran vide.

### B4. Le profil montre ces traces critère par critère
- QB3 réglée : une observation faite d'un texte seul paraît, comptée sous son critère, et son texte se lit avec sa date (dépliable ou liste datée sous le critère, au choix du codeur, justifié au rapport). La règle vaut aussi pour les inscriptions « Par standards » de la section (lot A ne montrait que les tampons) ; le profil des cibles (profil-cibles.js) ne change pas.
- Ce qui reste : les traces d'observation et de conversation sur un critère paraissent dans la section « Traces d'apprentissage », sous **le critère choisi à l'écran** (pas sous le critère déclaré par le tampon), à côté des tampons posés sur les copies pour ce critère.
- Règle de rapprochement à écrire et à tester : un tampon posé sur une copie se range sous le critère qu'il déclare (rapproché par `cleCritere`) ; une observation se range sous son `cibleId`.
- Les inscriptions « Par standards » gardent leur rangement actuel (lot A).
- La section se montre dès qu'il y a une catégorie d'observation **ou** une trace d'observation sur un critère (à vérifier avec `estActive`, `:191`).

### B5. Export de recherche
- `hors_copie` porte, pour une trace sur un critère, la clé du critère et son nom (jamais le texte libre de l'enseignant·e si l'export de recherche l'exclut aujourd'hui : mesurer, garder la règle actuelle). Format monté d'une version (1.5 → 1.6), banc d'export à l'appui.

### B6. Démo
- Mesurer si la démo a un groupe-cours en cumulative avec grilles. Si oui : deux ou trois observations fictives sur un critère, datées dans l'histoire de la démo, pour que le profil les montre. Sinon : le dire au rapport, ne rien inventer.

### B7. Textes
- Tous les mots neufs dans `MOTS` (aucun texte en dur), regroupés dans `plans de travail/TEXTES-2026-12-<jour>-traces-lot-B.md`, numérotés B-T1, B-T2…, marqués PROPOSÉS. Tutoiement, guillemets français, « étudiant·e ».

## 4. Hors du lot
- Le lot C (Forces et défis, dépistage sur l'objet suivi) : 1.278.
- La vue simple (sauf si QB1 la demande).
- Les codes de l'ortho comme traces (piste du cadrage, hors des trois lots).
- Aucun changement de note, de niveau retenu ou de pattern RàI.

## 5. Bancs à écrire (Vitest)
- B-CC : critères du cours (B1).
- B-OB : Observer en mode critères : écriture d'une inscription `ensembleId: 'criteres:<g>'`, `cibleId: cleCritere`, `niveau: null` (QB2), origine observation et conversation ; refus de l'observation vide.
- B-NR : Observer en « Par standards » inchangé (HTML et mots).
- B-NC : `NoteCibles` ignore les inscriptions d'un pseudo-ensemble (note et niveau retenu inchangés quand on en ajoute).
- B-PR : profil, rangement par critère choisi ; observation de texte seul comptée et son texte lu avec sa date (QB3), texte échappé ; inscription annulée non comptée.
- B-EX : export 1.6.
- B-DA, B-CX : correction d'un DA et fusion du codex emportent ces inscriptions (déjà vrai par la clé : un banc le prouve).
- Garder verts : toute la suite Vitest ; Chromium comme simple indice pour un parcours qui touche Observer (`parcours-cibles`).

## 6. Pièges connus
- **Sentinelle anti-cache** : chaque fichier touché change son jeton `?v=` ; la sentinelle reste rouge jusqu'à `scripts/release.mjs --build-only` à l'assemblage. Ne pas la « corriger » à la main.
- **Hook pre-push** (sentinelles de release) : il a déjà bloqué un push le 14 déc. Pousser la branche de lot comme les lots précédents l'ont fait ; si le hook bloque, le dire au rapport, ne pas le contourner sans le dire.
- WebKit ne tourne pas dans le nuage : le verdict se fait sur le Mac, au premier plan, à l'assemblage.
- `index.html` et `styles.css` sont touchés par l'assemblage 1.276 en cours (branche `assemblage/1.276.0-2026-12-15`) : partir du `main` le plus récent au moment du codage (1.276.0 si elle est en ligne) et le noter.
- Démo : tout passe par l'espace `demo_` (`js/demo-namespace.js`), jamais la clé réelle.
- Sécurité : tout texte par `echapperHtml` ; aucun handler inline.

## 7. Questions à Grégoire (posées une à la fois, dans cet ordre)
- **QB1** : où l'enseignant·e ouvre Observer hors « Par standards » ? **Réglée** : Évaluation (§ 9).
- **QB2** : une observation sur un critère porte-t-elle un niveau ? **Réglée** : non (§ 9).
- **QB3** : une observation de texte seul paraît-elle au profil ? **Réglée** : oui, avec son texte (§ 9).

Toutes les questions du lot B sont tranchées (15 déc., 11 h 42, Toronto).

## 8. Livrables du fil de codage
- Branche `lot/traces-lot-b-1.277`, PR en **brouillon**, ni fusion ni mise en ligne.
- Rapport `plans de travail/RAPPORT-2026-12-<jour>-traces-lot-B.md` : ce qui est fait, règles retenues (B1 et B4), suppositions nommées, écarts à cette consigne, résultats Vitest.
- Fichier TEXTES (B7). Captures clair et sombre de l'écran Observer en mode critères et du profil, copiées dans `/mnt/project-files/traces-1.277/`.
- Notifier Grégoire seulement s'il est requis (blocage ou question).

## 9. Réponses
- QB1 (15 déc., 11 h 36, Toronto) : **Évaluation** (et non Suivi › Animation, recommandé). Lecture : Liste toujours, Tableau de notation quand il s'affiche (§ B3).
- QB2 (15 déc., 11 h 41, Toronto) : **non, sans niveau**, comme Observer en « Par standards ». L'écran en mode critères n'offre aucun niveau. Au lot C, en cumulative et hybride, seules les copies donnent un niveau ; les observations se lisent sans peser.
- QB3 (15 déc., 11 h 41, Toronto) : **oui, avec son texte** : comptée sous son critère, texte lisible avec sa date, aussi pour les inscriptions « Par standards » de la section.
