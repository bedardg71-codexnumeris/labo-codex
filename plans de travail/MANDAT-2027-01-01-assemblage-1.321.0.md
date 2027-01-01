# Mandat : verdict WebKit de la 1.321.0

Écrit le 1er janv. 2027 (Toronto) par le fil « Discuter du bilan de fin de trimestre » (Opus). Réunion, release et Vitest faits dans le nuage.

FUSION ET MISE EN LIGNE : feu vert de Grégoire le 1er janv. 2027, 10 h 56 (Toronto), appliqué SI SAFARI EST VERT et APRÈS la 1.320.0 ; un échec inexpliqué arrête tout. Elles se font par le fil d'assemblage, depuis le nuage, jamais par ta session. Nouvelles validées (10 h 55).

```
Mandat : verdict WebKit de la 1.321.0. Session de Claude Code dans le dossier du dépôt, sur secteur. Règles 17 et 18 de `PROTOCOLE.md`. Aucun nom d'élève réel. La garde de mémoire n'est jamais forcée. Tout se joue au premier plan : un demi-morceau, puis le suivant.

Contenu, sur `assemblage/1.321.0-2027-01-01` (sommet : le sha donné au lancement), qui part de la 1.320.0 : bilan, appréciation de l'enseignement (442) ; comparer les appréciations (445) ; « Cheminement » dans Suivi, « Services d'aide » dans le menu (444) ; bouton du thème à gauche du groupe actif, thème « Automatique » (443) ; protections inactives (446) ; PDF.js sans fabrication de code (447). Ne refais ni la réunion ni la release.

1. Ouverture : comme au point 1 du mandat de la 1.320.0 (`plans de travail/MANDAT-2027-01-01-assemblage-1.320.0.md`), avec les sha de ce lancement, l'arbre `../labo-codex-1.321.0` et un redémarrage du Mac fait depuis le verdict de la 1.320.0. La 1.320.0 doit être dans `origin/main` et le sommet en descendre ; sinon, arrête-toi et dis-le.
   TROUSSEAU : même règle. N'y réponds jamais toi-même.

2. Vitest entier (depuis `tests/`), vert.

3. Avant le verdict, d'un trait, cette liste COURTE de bancs jamais vus sur le Mac, ou accordés dans le nuage : `appreciation-comparaison-2027-01-01`, `appreciation-enseignement-2026-12-24`, `theme-automatique-2027-01-01`, `en-tete-epure-2026-11-07`, `onglet-animation-2026-12-27`, `depistage-dans-suivi-1381`, `navigation-animation-rythme-1237`, `registre-longitudinal-915`, `services-deux-espaces-2026-12-30`, `menu-demo-2026-11-16`, `ecarts-evaluation-1082`, `evaluation-882-choix-niveau-ecrit-en-base`, `reparer-image-perdue-1233`. RIEN D'AUTRE avant le verdict. Un rouge : rejoue-le une fois ; encore rouge : ne lance pas le verdict, dis-le, joue le reste de la liste en reconnaissance, puis applique le point 3 bis.

3 bis. BANC ACCORDÉ EN ROUTE : comme au point 3 bis du mandat de la 1.320.0, ajout compris.

4. Verdict complet sous WebKit : même commande et mêmes règles qu'au point 4 du mandat de la 1.320.0. Rouges connus : `scripts/playwright-baseline.json`, et les instructions relevées par le rapport de la 1.320.0.
   POINTS D'ATTENTION :
   (a) AUCUNE NOTE NE CHANGE, ni aucun niveau inscrit, dans une classe existante. Un écart de note est un arrêt.
   (b) LES DONNÉES D'AVANT NE CHANGENT PAS à la mise à jour : aucune clé n'est écrite. `themeAuto` est fausse tant que la personne ne la choisit pas ; la comparaison des appréciations est en lecture seule.
   (c) CHANGEMENT VOULU : « Cheminement » est le dernier sous-onglet de Suivi et n'est plus dans Labo. Son identifiant est `suivi-longitudinal`.
   (d) CHANGEMENT VOULU : hors d'un service, Suivi n'a plus le sous-onglet « Services d'aide » ; on y va par le menu.
   (e) CHANGEMENT VOULU : le thème est un bouton à gauche du groupe actif. Dans un espace de services d'aide seulement, il reste une ligne du menu.
   (f) CHANGEMENT VOULU : au bilan, l'onglet « Parcours » s'appelle « Activités marquantes » ; un onglet « Comparer les appréciations » s'ajoute.
   (g) Un banc qui cherche l'ancienne place d'un de ces éléments est à accorder.
   (h) PR 446 : des gardes `typeof` toujours fausses sont rétablies ou retirées. À surveiller : réouverture d'une évaluation, statut « Annotée » de la liste, Cheminement et services d'aide en mode anonymisé. PR 447 : `isEvalSupported` à faux ; à surveiller : toute copie PDF, à l'écran et à l'export. Une copie PDF qui ne s'affiche plus est un arrêt.
   (i) Compare toujours l'INSTRUCTION qui échoue, contre la version EN LIGNE.

5. Rapport `plans de travail/RAPPORT-<date>-assemblage-1.321.0.md`, poussé après le jeton, comme au point 5 du mandat de la 1.320.0.

6. ARRÊT. Ta session ne met rien en ligne et ne fusionne rien. Ne pousse RIEN sur `main`. Ne touche pas aux demandes de fusion.
```

## Fait dans le nuage avant ce mandat

- Réunion : un seul conflit, le jeton de `js/init-inline.js` dans index.html.
- Vitest entier : 18 158 verts ; `sentinelle-icones-suivies-git` a dépassé son délai sous charge, vert seul.
- Chromium : 49 bancs (touchés et voisins). Trois listes d'onglets accordées (`en-tete-epure:160`, `depistage-dans-suivi-1381`, `navigation-animation-rythme-1237`). Rouges restants, avec les mêmes valeurs sur la branche 1.320.0 : `en-tete-epure` :29, :104 et :130, `vue-simple-modeles-actuels-epingles` ×2. Rouges déjà vus sur `main` dans ce conteneur : `dossiers-d-aide-1-290-reunir`, `ortho-lot-3` ×2, `ortho-menu-vue` ×2.
- WebKit de Linux, suite entière (GitHub, passage 53161424888, sur `796193dfa`) : 3 181 essais, 3 150 verts, 5 verts au second essai, 26 rouges, 96 sautés. Vingt-quatre rouges étaient déjà là au passage de la 1.320.0 (53137845875). Les deux autres :
  - `en-tete-epure:29` : la liste des onglets de Suivi, à la ligne 87, n'avait pas « Cheminement ». Accordée. En Chromium, l'essai échoue plus tôt (gouttière de défilement) ; rejoué en laissant passer ces mesures, la ligne 87 est verte. Pas rejoué sous WebKit.
  - `fiche-composee-2026-12-02:360` (D, ligne 406) : intermittent connu, vert au second essai à la 1.320.0. Rejoué quatre fois de chaque côté en Chromium : 3 rouges sur 4 ici et 3 sur 4 sur la branche 1.320.0, même valeur (469 px). Vert sur le Mac jusqu'ici : un rouge répété sur le Mac se compare à la 1.320.0 avant de conclure.

## Ajout des PR 446 et 447 (accord de Grégoire sur une carte, 1er janv., 12 h 18)

- Sommets réunis : `2b18da4db` (446) et `b3d4e5bf0` (447), sans conflit ; build neuf. La suite WebKit de Linux n'a PAS été rejouée après cet ajout.
- Vitest sur la réunion : tout vert, sauf `sentinelle-icones-suivies-git`, délai dépassé quand deux moitiés tournent ensemble, vert seul.
- Chromium, 19 bancs (évaluation, PDF, anonymisation, bilan, thème) : trois rouges, aucun dû aux deux PR.
  - `evaluation-882:40` : 2 rouges sur 3 ici, 2 sur 3 SANS la PR 446, même instruction (ligne 127). Intermittent sous charge.
  - `profil-travaux-761:48` : ressource bloquée par le réseau du conteneur, rouge aussi sans les deux PR.
  - `reparer-image-perdue-1233:103` : le message du navigateur n'a pas la même forme sous Chromium. Attendu vert sous WebKit, pas vérifié (dit par le fil de la PR 447).

## Sommet remplacé après le lancement (point 3 bis)

- `appreciation-comparaison-2027-01-01:41` (vu sur le Mac, liste courte, sur `930709ebf`) : la case se décoche à la barre d'espace, plus à la souris, avant la vérification du focus. Un clic ne donne pas le focus à une case sous Safari du Mac ; au clavier, le focus reste après le redessin (mesuré sur le Mac, trois fois sur trois). Essai seulement : aucun fichier servi ne change.
