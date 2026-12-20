# Cadrage : Luciole en cas de cyberattaque (travailler sans réseau)

19 décembre 2026, Opus. Demandé par Grégoire dans le fil « Vérifier le fonctionnement hors ligne ».
Statut : **cadrage, rien de codé.** À trancher par Grégoire (questions Q1 à Q5 en fin de document).

## Le besoin

Déclencheur : Bloomberg, 18 déc. 2026, « University of Toronto tells staff to plan to work offline during cyberattacks » (article non lu : la page refuse la lecture automatique ; on se fie au titre).

Reformulation retenue : pouvoir corriger, évaluer et consulter ses groupes avec Luciole pendant des jours sans réseau, ou sans pouvoir joindre l'hébergement de l'app.

## Ce qui est établi (code de main a5f8f8c, 1.280.1)

- **Aucun service worker ni manifeste.** ADR-003 (`docs/adr/003-mode-hors-ligne.md`) a écarté la PWA « au démarrage pour rester simple ».
- `index.html` est servi en `max-age=0, must-revalidate`, et `js/`, `css/` en `immutable` pour un an (`netlify.toml`).
- Conséquence : l'app tient hors ligne **tant que l'onglet reste en mémoire**. Tout rechargement redemande `index.html` au serveur. C'est le cas quand Grégoire recharge lui-même, quand l'Économiseur de mémoire de Chrome décharge l'onglet, ou quand iPadOS évince l'onglet en arrière-plan.
- Les données (IndexedDB `MonitoragePedagogique`) restent sur l'appareil. Ce qui manque hors ligne, c'est l'app, pas les données.
- **La copie locale (`file://`) marche** : tout le verdict WebKit (environ 2 266 essais) ouvre `index.html` en `file://` (`tests/playwright.config.js`). Une exception est connue : le décodage HEIC est impossible en `file://` (`js/heic-decodeur.js`, mesuré le 30 août). Le lecteur PDF a un secours par blob (`js/travaux-visionneuse.js`).
- L'app pèse environ 27 Mo (js 21 Mo, libs 3,5 Mo, index.html 1,1 Mo, icônes 0,9 Mo).
- La liste des fichiers de l'app existe déjà : c'est la liste blanche de `scripts/construire-publication.mjs`.
- La CSP autorise un worker de même origine (`worker-src 'self' blob:`).

## Faits documentés sur les navigateurs (sources, pas essayés ici)

- Chrome décharge les onglets inactifs (Économiseur de mémoire) et les recharge au retour. Source : https://developer.chrome.com/blog/memory-and-energy-saver-mode
- Safari sur Mac, app « Ajouter au Dock » : elle « ne partage ni historique, ni cookies, ni données de sites » avec Safari. Source : https://support.apple.com/104996
- iPad, app ajoutée à l'écran d'accueil : elle a son propre stockage, séparé de Safari. Source : WebKit bug 181849.
- WebKit (politique de stockage) : tout est « au mieux » par défaut. `navigator.storage.persist()` peut exclure une origine de l'éviction, et WebKit l'accorde plus volontiers à une app ouverte depuis l'écran d'accueil. Source : https://webkit.org/?p=14403
- **Incertain** : la règle des 7 jours sans visite (WebKit, 2020) s'applique-t-elle encore à Safari en 2026 ? Le billet de 2023 cité ci-dessus n'en parle plus. Non tranché.

## Trois scénarios, pas un

| Scénario | Ce qui tombe | Luciole aujourd'hui |
|---|---|---|
| S1. Campus sans réseau, la maison va bien | Wi-Fi et systèmes de l'établissement | Tient si l'onglet a été ouvert avant et n'est pas rechargé |
| S2. Plus aucun accès Internet pendant des jours | Tout le réseau | Même chose, mais fragile : un rechargement suffit à tout perdre de vue |
| S3. Netlify ou Cloudflare injoignables | L'hébergement de Luciole | Ne se recharge plus, nulle part |

Inférence : une cyberattaque contre un établissement touche ses systèmes (réseau, plateforme de cours), pas l'hébergement de Luciole, qui est ailleurs. S1 est donc le cas le plus probable.

Hors de portée de Luciole : si la plateforme de cours de l'établissement tombe, les copies des élèves ne se téléchargent plus. Luciole n'y peut rien (voir Q5).

## Les formes possibles

### A. Service worker (dans l'app en ligne)
Le worker range une copie de l'app dans le cache au premier chargement en ligne. Ensuite, quand l'onglet se recharge sans réseau, c'est lui qui sert l'app.
- Couvre S1 et S2 sur Mac et iPad, dans Safari comme dans Chrome. Couvre S3 tant que le cache existe.
- Les données ne bougent pas : même adresse, même stockage.
- Points délicats :
  1. *Version périmée.* (Stratégie révisée le 20 déc., voir Q6 : cache d'abord.) On a déjà connu les « scripts périmés » de Safari. Stratégie : `index.html` réseau d'abord, cache en secours ; un cache par version, remplacé d'un bloc. Le bandeau de mise à jour (`version.json`) reste tel quel.
  2. *Cloudflare Access.* Quand la session expire, le serveur renvoie la page de connexion. Le worker ne doit jamais la mettre en cache (réponses redirigées ou d'une autre origine refusées). Inférence, à essayer.
  3. *Aperçus Netlify.* Chaque aperçu installerait son propre worker. C'est environ 27 Mo, à comparer aux 0,9 Go d'un codex (règle du 19 déc.).
  4. *Première ouverture.* Il faut ouvrir l'app en ligne une fois après chaque version, avant de partir sans réseau.
- Ampleur : un petit lot de code. Les tests à prévoir : la sentinelle de liste blanche, un essai sur le Mac réseau coupé, un essai sur iPad.

### B. Copie locale (`file://`) : « Luciole sur ton disque »
On télécharge un ZIP de l'app (le dossier `publication/`), puis on ouvre `index.html` depuis le Finder.
- Couvre S1, S2 et S3 sur le Mac, sans aucun serveur. C'est la seule forme qui survit à S3 pour de bon.
- Ne marche pas sur iPad : Safari iPadOS n'ouvre pas une app web depuis Fichiers.
- Stockage séparé (origine `file://`). Il faut y ouvrir un codex, et en refaire un au retour.
- Le HEIC ne se convertit pas. La détection de mise à jour est coupée en `file://` : la copie vieillit sans le dire (à afficher : « version du … »).
- Ampleur : faible. Il faut un lien de téléchargement du ZIP (Nouvelles ou Aide) et une page d'aide « En cas de panne de réseau ».
- Ajout du 20 déc. : sous Chrome et à l'export des tampons fournis, la copie locale a des trous mesurés. Voir « Constats du verdict sous Chrome » plus bas.

### C. App installée (Dock, écran d'accueil, Chrome)
- Sans service worker, elle ne marche pas mieux hors ligne qu'un onglet. Elle est donc un complément de A, pas une solution en soi.
- Dans Safari (Dock sur Mac, écran d'accueil sur iPad), le stockage est séparé : il faut y ouvrir un codex, et on se retrouve avec deux Luciole sur le même appareil. Dans Chrome, l'app installée partage les données du site.
- Avantage possible sur iPad : WebKit accorde plus volontiers le stockage persistant à une app ouverte depuis l'écran d'accueil.
- Il faudrait un manifeste (`manifest.webmanifest`).

### D. App native (Tauri, Electron)
- La plus autonome sur Mac, mais il faut signer et notariser (compte Apple Developer), et la chaîne de build est lourde. ADR-003 a écarté Electron, entre autres parce qu'il ne tourne pas sur iPad.
- Sur iPad, il faudrait une vraie app iOS (App Store ou TestFlight). C'est hors de proportion.
- Non recommandé maintenant.

## Préalable : avertir quand le codex vient d'une version plus récente (ajout du 20 déc.)

Ajouté par Fable le 20 décembre 2026, à la demande de Grégoire, dans le fil « Explorer les pistes d'Obsidian pour Luciole ».

**Établi (main a5f8f8c, 1.280.1, `js/codex.js`).**
- `validerCodex` refuse un codex quand `manifeste.formatVersion > FORMAT_VERSION` (ligne 1541), avec le message « Format trop récent ».
- `FORMAT_VERSION` vaut 1 (ligne 28) et n'a pas changé depuis au moins le 14 mars 2026. Le refus ne s'est donc jamais déclenché.
- `appVersion` est écrit dans le manifeste et seulement affiché (ligne 4215). Rien ne le compare à la version qui ouvre.
- Conséquence : une Luciole ancienne ouvre sans avertissement un codex fait par une version plus récente.

**Non mesuré.** Ce que devient alors la donnée que l'ancienne version ne connaît pas : ignorée sans dommage, ou perdue au prochain enregistrement. Cela dépend sans doute de chaque changement.

**Pourquoi c'est un préalable.** Le cas existe déjà (un onglet d'iPad jamais rechargé). Toute forme de hors-ligne l'allonge : un appareil sans réseau garde sa version pendant des jours, puis reçoit un codex du Mac resté à jour. C'est vrai pour A (service worker), plus encore pour B (copie locale, qui vieillit sans le dire).

**Forme proposée (à discuter).** À l'ouverture d'un codex, comparer `appVersion` du manifeste à la version de l'app. Si le codex est plus récent, avertir avant d'ouvrir : « Ce codex vient d'une version plus récente de Luciole. Mets Luciole à jour avant de l'ouvrir. » Rien n'est refusé d'office, la personne peut ouvrir quand même.

**Lien avec la stratégie de cache de A.** Cet avertissement rend moins risqué de servir le cache d'abord (modèle d'Obsidian : la version installée est la version normale, la mise à jour est annoncée par le bandeau) plutôt que le réseau d'abord. Le choix reste ouvert (Q6). Grégoire précise le 20 déc. que le rythme actuel des versions tient à la phase de développement et ralentira.

**À trancher avec ce point :** Q6 et Q7 ci-dessous.

## Pistes à trancher : protéger les données pendant un long hors-ligne (ajout du 20 déc.)

Ajouté par Fable le 20 décembre 2026, à la demande de Grégoire. Origine : l'idée du « coffre » d'Obsidian (un dossier de données que la personne possède). Elle ne se transpose qu'à moitié : écrire de soi-même dans un dossier choisi n'existe que dans Chrome et Edge (`showDirectoryPicker`, déjà employé par les Archives) ; Safari sur Mac et sur iPad passe par un téléchargement ou la feuille de partage (de mémoire, non revérifié). Le hors-ligne allonge pourtant le temps passé sans codex à jour, d'où ces deux pistes, qui valent sur tous les appareils.

**Établi (main a5f8f8c, 1.280.1).**
- `navigator.storage.persist()` est demandé au démarrage (`js/travaux-stockage.js`, vers la ligne 1395, résultat ignoré) et à l'ouverture d'un codex (`js/codex.js`, lignes 911 à 915, un refus n'est noté qu'en console). La personne ne sait jamais si son stockage est protégé contre l'éviction.
- Le rappel « Mets ton codex à jour » (`js/modal-backup-reminder.js`) suit le calendrier : 14 jours par défaut (7, 14 ou 30 au choix), repoussé par la croix, désactivable. Il ne tient pas compte du travail fait depuis le dernier codex.

**Non mesuré.** Ce que Safari répond réellement à `persist()` sur l'iPad et le Mac de Grégoire, dans un onglet et depuis l'écran d'accueil.

**Piste P1. Dire l'état du stockage.** Afficher quelque part de visible si le navigateur a accordé la protection, et quoi faire sinon.

**Piste P2. Lier le rappel au travail non enregistré.** Rappeler selon ce qui a été fait depuis le dernier codex (copies évaluées, travaux importés) plutôt que selon la date seule.

**Limite connue.** Un codex peut peser près d'un gigaoctet (mesuré le 19 déc.) : un enregistrement automatique à chaque séance serait lourd, surtout sur iPad. Ces pistes informent et rappellent, elles n'enregistrent rien d'office.

**À trancher :** Q8 et Q9 ci-dessous. Rien n'est décidé.

## Constats du verdict sous Chrome qui touchent le hors-ligne (ajout du 20 déc.)

Ajouté par Fable le 20 décembre 2026, à la demande de Grégoire, pour que ce cadrage soit le document unique. Source : le verdict complet joué sous Chromium (main a5f8f8c, 1.280.1 ; Chromium de Playwright sous Linux, app ouverte en `file://`, 2 333 essais) et la lecture de ses 62 rouges. Détail essai par essai : `/mnt/project-files/verdict-chromium/TRI-2026-12-19-verdict-chromium.md` (fichiers du projet, hors dépôt).

**Ce que ce verdict ne dit pas.** Il porte sur Chromium sous Linux, pas sur Chrome sous Windows ou ChromeOS. Il ouvre l'app en copie locale : il ne juge ni l'app servie en ligne, ni un service worker. Les essais remplacent le sélecteur de fichiers de Chrome par une doublure : le vrai sélecteur n'est jugé par aucun essai.

### Sur la forme B (copie locale)

- **Établi : le chargement ne bloque pas.** `index.html` charge 280 scripts classiques, sans module ES ni import dynamique. Sous Chromium en `file://`, 2 175 essais sur 2 333 passent d'emblée. La forme B n'est donc pas réservée à Safari.
- **Établi : l'export annoté d'une copie portant un tampon fourni échoue en `file://`.** Les versions annotées (JPEG, PNG, PDF) ne sont pas produites : « Tainted canvases may not be exported ». L'app garde l'original dans l'archive et nomme l'échec. Servie en `http://localhost`, la même copie s'exporte. Ce n'est pas propre à Chrome : le commentaire de `tests/integration/copie-exportee-annotee-2026-11-25.spec.js` (l. 74-76) dit que l'export échoue aussi en `file://` au banc WebKit, et l'essai le contourne par une image personnalisée. Seuls les tampons fournis au dessin non repris sont en cause (chargés depuis `autocollants/`). Non joué : le bouton d'export du PDF d'une seule copie, qui dessine les tampons de la même façon.
- **Établi : sous Chrome, le curseur du tampon lève une erreur non rattrapée** (`genererCurseurTampon`, `js/travaux-outils.js`, même cause). Le tampon se pose quand même.
- **Établi pour deux icônes, inféré pour les autres : sous Chrome, des icônes en masque CSS ne se dessinent pas.** `styles.css` porte 34 règles `mask-image: url('icons/luciole/….svg')` pour 17 icônes (dont l'œil de la confidentialité, document, image, avertissement, information). Chrome bloque un masque chargé depuis un fichier quand la page vient du disque (console : « blocked by CORS policy », vu pour `confidentialite.svg` et `document.svg`). L'accueil n'en montre aucune.
- **Conséquence pour la forme B.** Avant d'en faire une trousse de secours, deux correctifs : les tampons fournis (tout moteur) et les 17 icônes en masque (Chrome). Piste commune, non étudiée : livrer ces images en `data:` dans la copie locale, comme le fait déjà `js/materiel-copies-deux-rives.js` pour d'autres fichiers.

### Sur la forme A (service worker) et sur l'app en ligne

Le service worker sert l'app comme en ligne : les limites de `file://` ci-dessus ne le concernent pas. Deux constats valent en revanche en ligne sous Chrome, donc avant tout hors-ligne offert à d'autres systèmes :

- **L'aperçu du PDF s'ouvre sur « Consignes » seulement** (établi sous Chromium, inféré en ligne). Depuis une production munie de sa grille mais sans cartouche, au premier usage, Safari ouvre sur « + Évaluation » et Chrome sur « Consignes ». Cause : `js/export-pdf.js` pose `selectCran.value = ''` (l. 3168, correctif de #512), puis `accorderSelecteurCran` (l. 2535) désactive des options avant de lire `select.value` ; Chromium resélectionne alors la première option active. Rien n'est perdu, le menu « Contenu » reste utilisable. Correctif petit, non fait.
- **Une bande de 10 px retire de la largeur utile** (établi par mesure). `html { scrollbar-gutter: stable; }` et `* { scrollbar-width: thin; }` (`styles.css`, l. 991 et 26646) : à 1180 de fenêtre, `body` mesure 1170 sous Chromium, 1180 sous WebKit. Effet vu : dans un parcours, la bulle « Un cours » se place contre le bouton « Créer le cours » et la flèche vers ce bouton manque. Inférence : vaut pour Chrome sous Windows, Linux et ChromeOS (barres classiques), pas sous Mac ni iPad.

### Sur le verdict lui-même

- Le dépôt porte déjà `tests/playwright.chromium.config.js` (#456). Un verdict Chromium complet tient en environ 1 h 20 dans le nuage, à trois ouvriers, sans le Mac. Il exige `LANG=C.UTF-8` : sans réglage de langue, Chromium refuse un fichier dont le chemin porte un accent, et 12 essais rougissent à tort.
- Sur les 62 rouges : 12 venaient de ce réglage, 28 sont des défauts d'essai (écrits pour les mesures et les gestes de WebKit), 8 sont déjà rouges sous WebKit, 13 montrent les comportements réels ci-dessus, 1 n'est pas établi.
- À rejouer après la 1.281, qui change `js/codex.js`.

**À trancher avec ce point :** Q10 ci-dessous.

## Recommandation (à discuter)

0. **Le préalable ci-dessus**, quel que soit le reste.


Deux couches, dans cet ordre :
1. **A, le service worker**, pour la vie de tous les jours et le scénario S1 sur Mac et iPad, sans rien changer aux données.
2. **B, la copie locale sur le Mac**, comme trousse de secours pour S3. Elle s'accompagne d'une consigne simple : garder un codex à jour sur le disque.

C (le manifeste) pourra venir après A, si l'essai iPad montre un gain réel (stockage persistant). D, non.

Critères mobilisés : couverture des trois scénarios, aucune perte ni dispersion des données, coût de code et de vérification, risque de version périmée.

Biais possible de ce cadrage : il part de ce que le code fait déjà (`file://` testé) et favorise donc les solutions légères. Il ne s'appuie sur aucun essai réel hors ligne.

## Questions à Grégoire

- **Q1.** Sur quels appareils dois-tu pouvoir travailler pendant une crise : le Mac, l'iPad, ou les deux ?
  - **Tranché le 20 déc. (Grégoire) : tous les appareils où Luciole tourne**, pas seulement son Mac et son iPad (d'autres personnes l'utiliseront cet hiver sur des appareils inconnus). Conséquence : A (service worker) est la forme principale, seule à valoir partout ; B (copie locale) reste un complément pour ordinateur.
- **Q2.** Le scénario qui t'inquiète : S1 (campus), S2 (aucun réseau) ou S3 (hébergement) ?
  - **Tranché le 20 déc. (Grégoire) : S1, S2 et S3.** La copie locale (B) reste donc dans le lot. Grégoire ajoute une piste pour S3 : héberger Luciole ailleurs que sur Netlify, par exemple sur un petit serveur privé. À cadrer comme forme E : l'app est statique, donc servie telle quelle par n'importe quel serveur ; mais une autre adresse est une autre origine, donc un stockage séparé, à alimenter par un codex (même contrainte que B et que le passage d'adresse de décembre). À préciser : miroir tenu par Grégoire, ou serveur tenu par un établissement.
  - **Précisé le 20 déc. (Grégoire) : le serveur visé est celui d'un établissement qui hébergerait sa propre Luciole** (et non un miroir tenu par Grégoire). Constats de Fable, à discuter : (1) le livrable est le même que pour B, le dossier `publication/` en ZIP, donc B et E se préparent ensemble ; (2) un serveur d'établissement tombe avec l'établissement en S1, donc E répond à S3 et à la souveraineté des données, pas à la cyberattaque du campus ; (3) non mesuré : ce que font le compteur de pages et le bandeau de mise à jour sur une autre adresse, et qui tient l'instance à jour.
- **Q3.** Acceptes-tu une deuxième Luciole séparée (copie locale ou app de l'écran d'accueil), alimentée par un codex ?
  - **Tranché le 20 déc. (Grégoire) : oui.** Ses mots : « Le codex demande une hygiène et une discipline qu'il faut maintenir. Ça fait partie du fonctionnement de Luciole. » La copie locale peut donc reposer sur le va-et-vient par codex. Conséquence relevée par Fable : les pistes P1 et P2 soutiennent cette discipline et gagnent en poids.
- **Q4.** Version visée pour A : la 1.281, ou une version à part ?
  - **Tranché le 20 déc. (Grégoire) : une version à part, en trois lots dans cet ordre.** (1) L'avertissement devant un codex plus récent que l'app. (2) Le service worker, cache d'abord, avec essais réseau coupé sur Mac puis sur iPad. (3) La copie locale à télécharger, avec sa page d'aide. Le chantier vient après la revue du backlog et les chantiers en cours ; Chromium est entré au verdict le 19 déc. au soir. Numéro de version non fixé.
- **Q5.** Les copies des élèves : d'où viennent-elles en temps normal ? Si c'est la plateforme de l'établissement, faut-il prévoir un autre chemin (courriel, clé USB, AirDrop) ? Luciole sait déjà importer depuis Fichiers.
  - **Répondu le 20 déc. (Grégoire).** Aujourd'hui : chaque élève photographie son travail et le dépose sur Léa (plateforme de l'établissement) ; Grégoire télécharge le lot. Quand un élève n'a pas d'appareil, Grégoire prend la photo et l'identifie à la main avec le DA. **Besoin exprimé :** que Luciole permette de prendre les photos elle-même et de les associer à l'élève par une liste et un bouton, avec confirmation du lien entre l'identité et le travail remis, « sans serveur intermédiaire ». **Question ouverte de Grégoire :** le chemin inverse, remettre la copie évaluée à l'élève sans la plateforme (AirDrop sur Apple, mais les autres systèmes ?). Mesuré (main a5f8f8c) : l'app n'a aucune prise de photo directe (ni `capture=` ni `getUserMedia`) ; l'import associe par le DA et connaît un état « Non associé ». Ce besoin dépasse le hors-ligne : à cadrer à part.

- **Q6.** (20 déc.) Le service worker sert-il le réseau d'abord (cadrage initial) ou le cache d'abord, avec la mise à jour annoncée par le bandeau ?
  - **Tranché le 20 déc. (Grégoire) : cache d'abord, mise à jour annoncée par le bandeau.** Cela remplace la stratégie « `index.html` réseau d'abord, cache en secours » du point délicat 1 de la forme A. Un cache par version, remplacé d'un bloc, reste valable.
  - **Effet assumé sur Cloudflare Access.** L'app s'ouvre depuis le cache sans repasser par la page de connexion, même session expirée. Grégoire : « Un jour on ne passera peut-être plus par Access. » Access n'est donc pas une contrainte qui dicte l'architecture. Non vérifié : la durée de session réglée chez Cloudflare, et ce que voit la vérification de `version.json` en arrière-plan quand la session est expirée (elle ne doit jamais mettre en cache la page de connexion).
- **Q7.** (20 déc.) Devant un codex plus récent que l'app : simple avertissement, ou refus d'ouvrir ? Faut-il comparer au patch près, ou seulement à la version mineure ?
  - **Tranché le 20 déc. (Grégoire) : avertissement sans refus.** Un refus laisserait la personne sans ses données sur un appareil hors ligne. La finesse de la comparaison reste ouverte.

- **Q8.** (20 déc.) P1 : veux-tu que Luciole dise l'état du stockage, et où (accueil, réglages, à l'ouverture d'un codex) ? À mesurer d'abord sur tes appareils.
  - **Tranché le 20 déc. (Grégoire) : oui, par un premier pas.** Ajouter une ligne « Stockage protégé : oui ou non » dans l'encadré « Espace de stockage » qui existe déjà (Évaluations › Exporter). Elle sert d'abord de mesure sur les appareils de Grégoire, puis peut rester comme affichage discret. La suite (affichage plus visible, remède proposé en cas de refus) dépend de ce que la mesure montre. Les mots sont à valider par Grégoire. Pas encore codé.
- **Q9.** (20 déc.) P2 : le rappel du codex doit-il suivre le travail non enregistré plutôt que la date ? Si oui, à partir de quel seuil ?
  - **Tranché le 20 déc. (Grégoire) : oui, en plus du rappel au calendrier, qui reste.** Une mention discrète du travail non enregistré (du genre « 12 copies évaluées depuis ton dernier codex ») à un endroit déjà regardé, sans fenêtre de plus. Mesuré (main a5f8f8c) : l'app sait déjà qu'il y a du travail non enregistré et depuis quand (`_etat.modificationsDepuis` et `_etat.derniereSauvegarde`, `js/codex.js`, affichés dans le menu Enregistrer) ; chaque évaluation porte une `dateModification` (`js/evaluation.js`, ligne 1881). Compter les évaluations modifiées depuis le dernier codex paraît donc simple (inférence, non essayé). Emplacement, seuil et mots à valider par Grégoire. Pas encore codé.

- **Q10.** (20 déc.) Les défauts trouvés sous Chrome : où les corriger ? Proposition de Fable, à discuter : l'aperçu du PDF et la bande de 10 px dans une version ordinaire, avant le lot 2 (ils valent en ligne, hors-ligne ou pas) ; les tampons fournis et les icônes en masque dans le lot 3 (ils ne touchent que la copie locale). Non tranché.

## Suite proposée

Une fois Q1 à Q4 tranchées : rédiger la consigne de codage de A (Opus), coder (Fable), essayer réseau coupé sur le Mac, puis sur l'iPad, sur une version déjà en ligne. Pas d'essai d'ouverture de codex dans un aperçu Netlify sur l'iPad (règle du 19 déc.).
