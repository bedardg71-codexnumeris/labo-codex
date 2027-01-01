# Mandat : verdict WebKit de la 1.319.0

Écrit le 31 déc. 2026 (Toronto) par le fil « Assembler la version 1.319.0 » (Opus). Réunion, release et Vitest faits dans le nuage.

FUSION ET MISE EN LIGNE : approuvées par Grégoire le 31 déc. 2026, 20 h 41 (Toronto), SI SAFARI EST VERT ; un échec inexpliqué arrête tout. Elles se font par le fil d'assemblage, depuis le nuage, jamais par ta session. Nouvelles validées (20 h 40).

```
Mandat : verdict WebKit de la 1.319.0. Session de Claude Code dans le dossier du dépôt, sur secteur. Règles 17 et 18 de `PROTOCOLE.md`. Aucun nom d'élève réel. La garde de mémoire n'est jamais forcée. Tout se joue au premier plan : un demi-morceau, puis le suivant.

Contenu, sur `assemblage/1.319.0-2026-12-31` (sommet : le sha donné au lancement), qui part de `origin/main` `98bcbaf47` (1.318.0 en ligne et ses documents) : tableau blanc, lot E (423, 426, 428, 430, 434) ; démarches « Construire une échelle » (416) et « Planifier un cours » (418), résumé et jetons dans « Construire une note » (417), skill du plan de cours (420), six skills finaux ; accueil : raccourcis (419, 437), « Débuter avec Luciole » (424) ; correctifs #629 (421), #1428 (422), #1429 (432), triangle des bibliothèques (438) ; essais instables (425) ; Playwright 1.66.1 (369). PAS les 433, 435 ni 436. Ne refais ni la réunion ni la release.

1. Ouverture : comme au point 1 du mandat de la 1.316.0 (`plans de travail/MANDAT-2026-12-30-assemblage-1.316.0.md`), avec les sha de ce lancement, l'arbre `../labo-codex-1.319.0` et un redémarrage du Mac fait depuis la dernière longue suite (PR 369, 31 déc., vers 20 h). UN ÉCART AVEC CE MANDAT-LÀ : Playwright est maintenant 1.66.1. Après `npm ci` dans `tests/`, lance `npx playwright install webkit`, puis vérifie que `npx playwright --version` dit 1.66.1. N'efface pas l'ancien WebKit.
   TROUSSEAU : ce WebKit crée une clé « Playwright WebCrypto Master Key ». Grégoire l'a déjà autorisée (31 déc., 19 h 56). Si une demande paraît quand même, ou si les essais du partage se bloquent ensemble, arrête-toi et dis-le ; n'y réponds jamais toi-même.

2. Vitest entier (depuis `tests/`), vert.

3. Avant le verdict, d'un trait, cette liste COURTE de bancs jamais vus sur le Mac : `demarche-debuter-2026-12-31`, `demarche-echelle-2026-12-31`, `planifier-un-cours-2026-12-31`, `note-resume-et-jetons-2026-12-31`, `questions-de-la-pratique-2026-12-31`, `accueil-sans-recents-2026-12-31`, `cartouches-suivent-la-grille-629`, `fond-ne-defile-plus-1428`, `etats-vides-preparer-copies`, puis `tableau-blanc-signes`, `tableau-blanc-palette`, `tableau-blanc-reglages`, `tableau-blanc-etapes`, `tableau-blanc-pieces`. RIEN D'AUTRE avant le verdict. Un rouge : rejoue-le une fois ; encore rouge : ne lance pas le verdict, dis-le, joue le reste de la liste en reconnaissance, puis applique le point 3 bis.

3 bis. BANC ACCORDÉ EN ROUTE : comme au point 3 bis du mandat de la 1.317.0. AJOUT, autorisé d'avance pour cette version : un nouveau sommet qui change aussi un fichier servi s'accepte si l'ancien sommet en est l'ancêtre, si `origin/main` n'a pas bougé (hors documents) et si la fin de ce mandat nomme ce commit et sa raison. Vitest et le verdict repartent alors DE ZÉRO.

4. Verdict complet sous WebKit : même commande et mêmes règles qu'au point 4 du mandat de la 1.316.0. Rouges connus : `scripts/playwright-baseline.json` (2), et les instructions relevées par le rapport de la 1.318.0 (`plans de travail/RAPPORT-2026-12-31-assemblage-1.318.0.md`, § 4.1 et 4.2).
   POINTS D'ATTENTION :
   (a) AUCUNE NOTE NE CHANGE, ni aucun niveau inscrit, dans une classe existante. Un écart de note est un arrêt.
   (b) LES DONNÉES D'AVANT NE CHANGENT PAS à la mise à jour : aucune clé n'est écrite. `echelleEnChantier`, `carteEnChantier` (par trimestre), `signesTableauBlanc`, `signesReglages` et `signesAtelier` (globales) ne naissent que d'un geste.
   (c) CHANGEMENT VOULU : un espace vide s'ouvre sur « Débuter avec Luciole » seule, plus sur « Construire une note ». Un banc qui part d'une première ouverture fait d'abord `commencerParLaNote` (`harness/etapes.js`) ; un banc qui cherche encore « Construire une note » à la première ouverture est à accorder.
   (d) CHANGEMENTS VOULUS de mots : « Tes outils » devient « Tes raccourcis », « Ajouter une carte » devient « Personnaliser ton accueil ».
   (e) CHANGEMENT VOULU : pour créer une pratique dans « Construire une note », on répond aux questions communes (`harness/questions-de-la-pratique.js`).
   (f) CHANGEMENT VOULU : la page ne défile plus derrière une fenêtre ouverte (#1428). Un banc qui défilait derrière une fenêtre est à accorder ; un bouton devenu hors d'atteinte est un arrêt.
   (g) #1349 (plantage du WebKit d'essai, « Target page, context or browser has been closed ») doit avoir DISPARU avec la 1.66.1. Dis-le : la fiche se ferme si aucun n'est vu.
   (h) Menus natifs : tout menu d'une démarche mesure au moins 44 px sous Safari du Mac. Les menus de « Construire une échelle », de « Planifier un cours » et des questions communes n'y ont jamais été vus.
   (i) Le triangle des bibliothèques double ; la rangée garde 44 px. Un écart de hauteur est à relever.
   (j) Compare toujours l'INSTRUCTION qui échoue, contre la version EN LIGNE.

5. Rapport `plans de travail/RAPPORT-<date>-assemblage-1.319.0.md`, poussé après le jeton, comme au point 5 du mandat de la 1.316.0.

6. ARRÊT. Ta session ne met rien en ligne et ne fusionne rien. Ne pousse RIEN sur `main`. Ne touche pas aux demandes de fusion.
```

## Fait dans le nuage avant ce mandat

- Réunion : conflits dans `css/vue-simple.css` (styles de trois démarches, les deux côtés gardés) et dans cinq bancs (imports ; comptes : 8 écrans de démarche, 9 démarches). Jetons d'index.html fusionnés un par un. Cinq fichiers servis changés sans jeton neuf par leurs branches en ont reçu un (`temoin-enregistrement`, `cartouches`, `grilles`, `bibliotheque-ui`, `accompagnement`).
- Skills : les six textes déclarés définitifs par Grégoire le 31 déc., 20 h 29, sans « (ébauche) ». Celui du plan de cours garde « (ébauche) » et « À l'essai » (20 h 40).
- Vitest entier vert sur `f095c081b` : 18 087.
- Chromium : les 44 bancs touchés, joués ici. 42 verts ; deux rouges connus, propres à Chromium : `bibliotheque-ia:230` (43,9999 px au lieu de 44) et `vue-simple-modeles-actuels-epingles:142` (un soixante-quatrième de pixel).
- WebKit de Linux, suite entière (GitHub, passage 53070087991, sur `f095c081b`) : 3 120 verts. Aucun défaut de l'application trouvé. Chaque rouge est trié :
  - Déjà rouges au passage de la 1.317.0 : `exporter-des-travaux-une-carte-895`, `exports-2026-12-01:58`, `lot-j0-bis:434`, `je-regarde-recevoir:106`, `nettoyage-sans-perte-892`, `notifications-pile-1224:14`, `parcours-je-regarde-2026-11-16:297`, `planif-modele-ia-963:85`, `tampons-observation-lot-1-regler:242` et `:504`.
  - Rouges aussi sur `main` avec Playwright 1.66.1, sous Linux : `tableau-blanc-planche` (film lu blanc ; `:218` rejoué sur `main`), `tableau-blanc-export` (même lecture du film ; `:126` et `:200` rejoués sur `main`), `evaluation-lot-2026-11-27:204` (l'onglet reste à `about:blank`). La suite de la PR 369 était sans rouge sur le Mac avec cette version : un rouge ici, sur le Mac, serait donc NEUF.
  - `codex-de-depart-2026-11-20:51` : le rappel de sauvegarde s'ouvre avant le clic quand la machine est lente. Même rouge sur `main`, un cas ou l'autre selon le passage.
  - Une fois rouge, puis vert à la reprise : `gel-etape-7:37` (9 sur 9 ici), `descripteurs-niveaux-grille:150`, `1085-labo-neuf-ecarts:65` (969 px au lieu de 970), `tableau-blanc-pointeur:238` (film pas encore arrêté après 9 s). Cause non établie.

## Bancs accordés après `f095c081b` (aucun fichier de l'application n'y change, sauf le jeton et un commentaire de `js/changelog-data.js`)

- `e1-archiver-trimestre` et `lot-a2-verifier-archive` : la date « 1er janvier 2027 » est admise. Sans cela, ces deux bancs rougissaient dès minuit, le 1er du mois.
- `planifier-un-cours-2026-12-31:209` : l'essai attend que la carte soit chargée (100 ms après l'affichage) ; il enregistrait une mémoire vide. Aucun geste de l'application n'enregistre à ce moment-là.
- `tableau-blanc-palette:211` : l'essai attend que l'image du signe soit peinte.
- `accueil-sans-recents-2026-12-31:47` (vu sur le Mac, liste courte) : le focus se vérifie après la barre d'espace, plus après un clic de souris, qui ne donne pas le focus à un bouton sous Safari du Mac. Essai seulement.

APRÈS MINUIT : si un banc rougit à cause de la date (1er janvier, année 2027), compare avec `main` au même moment avant de conclure.
