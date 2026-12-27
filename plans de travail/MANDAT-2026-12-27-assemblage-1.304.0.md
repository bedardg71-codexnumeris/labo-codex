# Mandat : verdict WebKit de la 1.304.0 (les cartes de l'accueil suivent le moment du trimestre)

Écrit le 27 déc. 2026 (Toronto) par le fil « Assembler la version 1.304.0 » (Opus). Réunion, release et Vitest faits dans le nuage.

Prêt à lancer : `main` (1.303.0 en ligne depuis le 27 déc., 5 h 55) jointe, release refaite, Vitest vert. Le fil d'assemblage donne les deux sha (sommet, `origin/main`).

Mise en ligne : feu vert de Grégoire (27 déc. 2026, 4 h : « feu vert pour coder et publier »), si Safari est vert. ⛔ Elle attend AUSSI deux validations de Grégoire : les Nouvelles et les mots du lot D (demande 313). S'il change un mot de l'application, le verdict se rejoue. Elle se fait depuis le nuage, pas par la session du Mac.

```
Mandat : verdict WebKit de la 1.304.0. Session de Claude Code dans le dossier du dépôt, sur secteur. Règles 17 et 18 de `PROTOCOLE.md`. Aucun nom d'élève réel. Mémoire du Mac : 16 Go ; la garde de mémoire n'est jamais forcée. Tout se joue au premier plan : un demi-morceau, puis le suivant.

Contenu, sur `assemblage/1.304.0-2026-12-27` (sommet : le sha donné au lancement), parti de `origin/main` (le sha donné au lancement : 1.303.0 en ligne). Demandes 282, 285, 286 et 313 : l'accueil lit le calendrier, les trois cartes de l'enseignement et des services d'aide suivent le moment du trimestre. Ne refais ni la réunion ni la release.

1. Ouverture : `node -v` (≥ 22.12, sinon arrêt et rapport). `git fetch` ; `origin/main` et le sommet de la branche = les sha du lancement ; `git merge-base --is-ancestor origin/main` ce sommet ; un écart : arrêt, rapport, SAUF si `origin/main` a seulement avancé de documents (`git diff --name-only` du sha donné à `origin/main` ne rend que des `.md`, le relais de la 1.303.0) : continue et note-le. Aucune autre vérification en cours : s'il y en a une, n'arrête rien, dis-le et arrête-toi. Note mémoire libre, secteur, heure du dernier redémarrage. Mémoire libre sous 70 % : attends dix minutes, remesure, et arrête-toi en le disant si elle n'est pas remontée. Attends que la charge retombe sous 8. Arbre à part : `git worktree add ../labo-codex-1.304.0 origin/assemblage/1.304.0-2026-12-27`, branche locale du même nom ; `npm ci` dans `tests/`. Mets de côté l'état du verdict précédent (`pw-morceaux` devient `pw-morceaux-1.303.0`).

2. Vitest entier (depuis `tests/`), vert.

3. Avant le verdict, d'un trait. Bancs neufs ou étendus : `accueil-cartes-enseignement-2026-12-25`, `accueil-services-cartes-selon-le-moment`, `anonymisation-accueil-ce-qui-ressort`. Voisins : `accueil-epure-2026-11-07`, `accueil-porte-entree-640`, `anonymisation-vue-ortho-bascule`, `demo-depuis-la-vue-ortho-2026-12-14`, `ortho-lot-3-navigation-et-menu`, `ortho-menu-vue-orthopedagogie`, `suivi-longitudinal-lot-c-rappel-2026-12-26`. Banc accordé à l'assemblage : `fermer-la-notation-temoin-enregistre-2026-12-04`. Un rouge : rejoue-le une fois ; encore rouge, et pas à la base des rouges connus POUR LA MÊME INSTRUCTION : ne lance pas le verdict, dis-le, joue les autres bancs du point 3 en reconnaissance, puis applique le point 3 bis.

3 bis. BANC ACCORDÉ EN ROUTE (règle 18, cas 2), autorisé d'avance. Quand le point 3 ou le verdict montre un banc à accorder, décris-le dans ta réponse (essai, instruction, reçu, cause mesurée) et ne modifie rien. Le fil d'assemblage peut pousser un nouveau sommet sur la branche. Refais `git fetch` toutes les dix minutes, au plus une heure. Un nouveau sommet s'accepte sans autre accord SEULEMENT si l'ancien en est l'ancêtre, si `origin/main` n'a pas bougé (hors documents `.md`) et si `git diff --name-only ancien..nouveau` ne rend que des fichiers de `tests/` ou de `plans de travail/`. Avance alors par `git merge --ff-only`, rejoue le banc accordé, puis joue le verdict DE ZÉRO. Tout autre changement, ou rien après une heure : rapport et arrêt.

4. Verdict complet sous WebKit (la commande directe `node verdict-pas-a-pas.mjs <racine> jouer <morceau> 20 <a|b>` pour TOUS les demi-morceaux : le plan compte deux bancs de plus que la 1.303.0, et 10b, 14b, 13b et 4b y ont pris de 7 à 10 minutes), sous `caffeinate -i`, une seule suite à la fois, AU PREMIER PLAN, puis `juger`. Vérifie que les bancs du point 3 sont bien dans les morceaux. Aucun commit sur la branche avant le jeton. Mémoire libre sous la garde : attends dix minutes, remesure ; si elle ne remonte pas, pousse le rapport depuis un arbre à part et arrête-toi en le disant. Délégation : règle 18.
   POINTS D'ATTENTION :
   (a) CETTE VERSION NE CHANGE AUCUNE NOTE NI AUCUN NIVEAU. Tout écart de note ou de niveau est un arrêt, jamais un cas 2.
   (b) L'accueil est en LECTURE SEULE : une donnée changée parce que l'accueil s'est affiché, un bouton de carte qui clôt, crée ou copie au lieu d'ouvrir un écran : arrêt.
   (c) La démo date de l'automne 2025 : à la date réelle, son accueil est « entre deux trimestres ». Un banc qui lit la troisième carte de l'accueil dans la démo sans poser l'horloge est à accorder (point 3 bis), pas un défaut.
   (d) Compare toujours l'INSTRUCTION qui échoue, pas le titre de l'essai ni son numéro de ligne, et contre la version EN LIGNE.
   (e) Rouges connus : `echecsConnus` et `echecsIntermittents` de scripts/playwright-baseline.json. Le TITRE ne suffit pas : un rouge n'est connu que si l'instruction qui échoue est celle de la base ou du verdict de la 1.303.0. Le tableau des rouges et des instables à la 1.303.0 : `plans de travail/RAPPORT-2026-12-27-assemblage-1.303.0.md`, § 4. Un autre rouge se rejoue sur `main` (l'arbre `../labo-codex-1.303.0` sert de base) avant de conclure (rouge pareil sur main = règle 18 ; vert sur main = arrêt, rapport). Après un rouge neuf, dis-le tout de suite, puis joue le reste en reconnaissance.
   (f) INSTABLES. `bulle-fixe-2026-11-19:28` (ligne 57, hors base) est instable depuis la 1.300.0, cause inconnue. Rouge puis vert : note-le. Rouge aux DEUX essais, lui ou un autre essai hors base : rejoue-le seul trois fois pour information, finis les autres demi-morceaux, garde les rapports, N'ÉCRIS PAS de verdict vert et arrête-toi en le disant. Aucun second passage d'un demi-morceau sans l'accord de Grégoire, donné dans ta session (aucun accord d'une version précédente ne vaut ici).
   (g) #1349 : `bareme-3-evaluer:274` peut rougir deux fois, le processus de rendu tombe pendant l'export ; connu, même instruction (ligne 146). Des instables tombent à `harness/deux-temps-de-banc.js:157` (#1344).
   (h) Sous Safari du Mac, un clic ne donne pas le focus à un bouton. Un banc qui rougit sur `toBeFocused` après un clic est à accorder (point 3 bis), pas un défaut.

5. Rapport `plans de travail/RAPPORT-<date>-assemblage-1.304.0.md` (ouverture, Vitest, bancs du point 3, verdict, mémoire, chaque cas de délégation), poussé sur la branche d'assemblage après le jeton. Seul ce rapport change.

6. ARRÊT. La mise en ligne se fait depuis le nuage, par le fil d'assemblage, si le verdict est vert. Ne pousse RIEN sur `main`. Ne touche pas aux demandes de fusion. Laisse `../labo-codex-1.303.0` en place. L'arbre `../labo-codex-1.304.0` se retire (`git worktree remove`, jamais `--force`) seulement après la mise en ligne.
```

## Fait dans le nuage

- `main` `4b10ce6bc` (1.303.0 en ligne), puis `d6cba5c04` (son relais), jointes : elles n’apportaient que `BACKLOG.md`, `RELAIS.md` et le rapport du verdict ; aucun fichier servi, aucun banc.
- Branche partie de la demande 313, qui porte la 1.303.0 réunie (`95c55b36b`) et les quatre lots ; release 1.304.0 ; Vitest 16 667 verts.
- Mise à jour réelle, reçue par « Recharger », de la 1.303.0 à la 1.304.0, sous Chromium et WebKit de Linux : aucune note ne change, aucune donnée ne disparaît ; rouverte serveur arrêté, sans erreur.
- Ajout de l'assemblage (`css/accueil-aujourdhui.css`) : iPad debout, entre deux trimestres, « l'appréciation » débordait de sa colonne vers le bouton « Importer » ; le bouton passe sous le texte quand le plus long mot ne tient pas. Les neuf autres vues comparées (cinq moments, 820 et 1180 px, WebKit de Linux) sont identiques au pixel.
- Balayage WebKit de Linux sur GitHub (passage 52088472642, sur `574ccde7d`), comparé par instruction à ceux de la 1.303.0, de la 1.301.0 et de la 1.299.0 : sept instructions d'échec neuves.
  - `fermer-la-notation-temoin-enregistre` (`temoin-a-droite`) : propre à la version, rouge 6 fois sur 6 en 1.304.0, vert 6 fois sur 6 en 1.303.0. Mesuré : sans dates de trimestre, l'accueil porte une ligne de plus et le bouton « Importer des travaux » descend de 27 px, sous la place de droite du témoin. L'application fait ce qu'elle doit ; le banc vide maintenant la page dessous (rouge encore si `suivreLaPlaceDuSucces` n'est plus appelé : vérifié).
  - `cloture-trimestre-1293` (« Ce pseudonyme porte un nom du trimestre »), `evaluer-868-avec-ou-sans-copie`, `lot-i-bis-la-case-ouvre-un-codex` (4), `lot4-gabarit-algo-cartes` : même instruction rouge sur la 1.303.0, rejouée ici sur une machine chargée. Le premier est vert 5 fois sur 5 seul : lenteur, cause non mesurée plus loin.
  - `bulle-et-bandeau-2026-11-23` et `bulle-sur-telephone-2026-11-09` : verts à la reprise sur GitHub, verts 3 fois sur 3 seuls.
- Chromium, les 66 bancs qui touchent à l'accueil : 357 verts, 14 rouges. Mêmes instructions que la 1.303.0, le banc accordé ci-dessus mis à part ; `vue-simple-modeles-actuels-epingles` tient à une référence prise sur un Mac (« ⌘Z »). La suite Chromium entière n'a pas été jouée.
- Après ces suites, un seul fichier servi a changé : la règle de style ci-dessus.
