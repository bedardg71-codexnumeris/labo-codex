# Mandat : verdict WebKit de la 1.307.0 (1.306 et 1.307 réunies)

Écrit le 27 déc. 2026 (Toronto) par le fil « Assembler les versions 1.306 et 1.307 » (Opus). Réunion, release et Vitest faits dans le nuage.

Mise en ligne : approuvée par Grégoire le 27 déc., 18 h 18, pour cette version seulement et SI le verdict est vert ; un échec inexpliqué arrête tout. Elle se fait depuis le nuage, pas par la session du Mac. Nouvelles validées par Grégoire le 27 déc., 16 h 39. La 1.305.0 est en ligne depuis 19 h 58 et `main` est jointe à cette branche (deux documents seulement : la release n'a pas à être refaite). Travail de nuit demandé par Grégoire à 19 h 26, Claude seul ouvert, sans redémarrage du Mac.

```
Mandat : verdict WebKit de la 1.307.0. Session de Claude Code dans le dossier du dépôt, sur secteur. Règles 17 et 18 de `PROTOCOLE.md`. Aucun nom d'élève réel. Mémoire du Mac : 16 Go ; la garde de mémoire n'est jamais forcée. Tout se joue au premier plan : un demi-morceau, puis le suivant.

Contenu, sur `assemblage/1.307.0-2026-12-27` (sommet : le sha donné au lancement), parti de `origin/main` (le sha donné au lancement : 1.305.0 en ligne et son relais). Demandes 321, 323 et 319 : la suite du ménage (blocs cachés des productions, des rétroactions et des grilles), la gomme d'Annoter et le nouvel ordre de sa barre (la Modélisation la partage), les cartes à composer de « Tes outils ». Ne refais ni la réunion ni la release.

1. Ouverture : `node -v` (≥ 22.12, sinon arrêt et rapport). `git fetch` ; `origin/main` et le sommet de la branche = les sha du lancement ; `git merge-base --is-ancestor origin/main` ce sommet ; un écart : arrêt, rapport, SAUF si `origin/main` a seulement avancé de documents (`git diff --name-only` du sha donné à `origin/main` ne rend que des `.md`, documents seulement) : continue et note-le. Aucune autre vérification en cours : s'il y en a une, n'arrête rien, dis-le et arrête-toi. Note mémoire libre, secteur, heure du dernier redémarrage. Aucun redémarrage n'est requis (Grégoire, 27 déc., 19 h 26) : le seuil de mémoire suffit. Mémoire libre sous 70 % : attends dix minutes, remesure, et arrête-toi en le disant si elle n'est pas remontée. Attends que la charge retombe sous 8. Arbre à part : `git worktree add ../labo-codex-1.307.0 origin/assemblage/1.307.0-2026-12-27`, branche locale du même nom ; `npm ci` dans `tests/`. Mets de côté l'état du verdict précédent (`pw-morceaux` devient `pw-morceaux-1.305.0`).

2. Vitest entier (depuis `tests/`), vert.

3. Avant le verdict, d'un trait. Bancs neufs : `accueil-tes-outils-2026-12-27`, `annotation-gomme`. Bancs touchés par la version : `accueil-epure-2026-11-07`, `cartouche-enregistrer-reste-ouverte`, `deux-barres-annoter`, `lot-f-gestes-hors-temoin`, `modelisation-jumelle-d-annoter`, `palette-annotation-disposition`, `standards-sans-portfolio-lot-3`. (`accueil-epure`, « pied de page », est rouge à la base, #1354.) Un rouge : rejoue-le une fois ; encore rouge, et pas à la base des rouges connus POUR LA MÊME INSTRUCTION : ne lance pas le verdict, dis-le, joue les autres bancs du point 3 en reconnaissance, puis applique le point 3 bis.

3 bis. BANC ACCORDÉ EN ROUTE (règle 18, cas 2), autorisé d'avance. Quand le point 3 ou le verdict montre un banc à accorder, décris-le dans ta réponse (essai, instruction, reçu, cause mesurée) et ne modifie rien. Le fil d'assemblage peut pousser un nouveau sommet sur la branche. Refais `git fetch` toutes les dix minutes, au plus une heure. Un nouveau sommet s'accepte sans autre accord SEULEMENT si l'ancien en est l'ancêtre, si `origin/main` n'a pas bougé (hors documents `.md`) et si `git diff --name-only ancien..nouveau` ne rend que des fichiers de `tests/` ou de `plans de travail/`. Avance alors par `git merge --ff-only`, rejoue le banc accordé, puis joue le verdict DE ZÉRO. Tout autre changement, ou rien après une heure : rapport et arrêt.

4. Verdict complet sous WebKit (la commande directe `node verdict-pas-a-pas.mjs <racine> jouer <morceau> 20 <a|b>` pour TOUS les demi-morceaux : le plan compte deux bancs de plus que la 1.305.0, et 10b, 14b, 13b et 4b y ont pris de 7 à 10 minutes), sous `caffeinate -i`, une seule suite à la fois, AU PREMIER PLAN, puis `juger`. Vérifie que les bancs du point 3 sont bien dans les morceaux. Aucun commit sur la branche avant le jeton. Mémoire libre sous la garde : attends dix minutes, remesure ; si elle ne remonte pas, pousse le rapport depuis un arbre à part et arrête-toi en le disant. Délégation : règle 18.
   POINTS D'ATTENTION :
   (a) CETTE VERSION NE CHANGE AUCUNE NOTE NI AUCUN NIVEAU. Tout écart de note ou de niveau est un arrêt, jamais un cas 2.
   (b) CETTE VERSION RETIRE DU CODE. Une erreur de page du genre « … is not defined », « … is not a function » ou « null is not an object » qui nomme une fonction ou un élément retiré est un arrêt, jamais un cas 2. Les noms retirés : `plans de travail/RAPPORT-2026-12-27-suite-du-menage.md`, « Ce qui est retiré » et « Les cinq derniers noms ».
   (c) GOMME ET « TES OUTILS ». Un code, un tampon, un texte, une forme ou un surlignage effacé par la gomme, un trait qui ne revient pas par « Annuler », une carte perdue ou rangée sans geste : arrêt.
   (d) Compare toujours l'INSTRUCTION qui échoue, pas le titre de l'essai ni son numéro de ligne, et contre la version EN LIGNE.
   (e) Rouges connus : `echecsConnus` et `echecsIntermittents` de scripts/playwright-baseline.json. Le TITRE ne suffit pas : un rouge n'est connu que si l'instruction qui échoue est celle de la base ou du verdict de la 1.305.0 (ou de la 1.304.0 : `plans de travail/RAPPORT-2026-12-27-assemblage-1.304.0.md`, § 4). Le tableau de la 1.305.0 : `plans de travail/RAPPORT-2026-12-27-assemblage-1.305.0.md`, § 4 et § 5. Un autre rouge se rejoue sur `main` (aucun arbre de base ne reste : `git worktree add --detach ../labo-codex-base <sha de la 1.305.0 en ligne, donné au lancement>` au besoin, `npm ci` dans `tests/`) avant de conclure (rouge pareil sur main = règle 18 ; vert sur main = arrêt, rapport). Après un rouge neuf, dis-le tout de suite, puis joue le reste en reconnaissance.
   (f) INSTABLES. `bulle-fixe-2026-11-19:28` (ligne 57, hors base) est instable depuis la 1.300.0, cause inconnue. `parcours-5-monter-ton-cours:425` (ligne 123, ou `nous-faisons-evaluer-de-banc.js:373`) et `lot-i-bis-la-case-ouvre-un-codex:252` (ligne 286) sont instables dans la 1.304.0 comme dans la 1.305.0, mesurés : rouge puis vert aux mêmes instructions, note-le sans le remesurer. Rouge puis vert : note-le. Rouge aux DEUX essais, lui ou un autre essai hors base : rejoue-le seul trois fois pour information, finis les autres demi-morceaux, garde les rapports, N'ÉCRIS PAS de verdict vert et arrête-toi en le disant. Aucun second passage d'un demi-morceau sans l'accord de Grégoire, donné dans ta session (aucun accord d'une version précédente ne vaut ici).
   (g) #1349 : `bareme-3-evaluer:274` peut rougir deux fois, le processus de rendu tombe pendant l'export ; connu, même instruction (ligne 146). Des instables tombent à `harness/deux-temps-de-banc.js:157` (#1344).
   (h) Sous Safari du Mac, un clic ne donne pas le focus à un bouton. Un banc qui rougit sur `toBeFocused` après un clic est à accorder (point 3 bis), pas un défaut.

5. Rapport `plans de travail/RAPPORT-<date>-assemblage-1.307.0.md` (ouverture, Vitest, bancs du point 3, verdict, mémoire, chaque cas de délégation), poussé après le jeton sur la branche d'assemblage ou, si ta session ne peut pas y pousser, sur la branche `claude/…` de ta session, partie du sommet. Seul ce rapport change.

6. ARRÊT. La mise en ligne se fait depuis le nuage, par le fil d'assemblage, si le verdict est vert ET si Grégoire l'a approuvée. Ne pousse RIEN sur `main`. Ne touche pas aux demandes de fusion. Un arbre de base créé au besoin se retire à la fin (`git worktree remove`, jamais `--force`). L'arbre `../labo-codex-1.307.0` se retire (`git worktree remove`, jamais `--force`) seulement après la mise en ligne.
```

## Fait dans le nuage

- Branche partie de `assemblage/1.305.0-2026-12-27` (`a7337d4b5`) ; demandes 321 (`9a6e5a0d`), 323 (`4b6bb119`), 319 (`80c842e7`) jointes dans cet ordre. Conflits : `index.html` seulement, sur les jetons de cache et un commentaire. Ajout de la réunion : une ligne `// security-ok` motivée dans `js/accueil-outils.js` (le crochet la demandait ; `dedansHTML` échappe déjà le titre et la description). Release 1.307.0 (`597ade7da`) ; Vitest 16 731 verts.
- Mise à jour réelle, reçue par « Recharger », de la 1.305.0 à la 1.307.0, sous Chromium et WebKit de Linux : 78 clés avant et après, aucune différente ; dix élèves de la démo, aucun écart de note ; les huit cartes de départ à l'accueil, rien d'écrit ; rouverte serveur arrêté, sans erreur.
- Les neuf bancs du point 3, sous Chromium et WebKit de Linux : verts, sauf le pied de page d'`accueil-epure` (à la base, #1354).
- `accueil-tes-outils`, « à la souris » : instable sous WebKit chargé (6 rouges sur 14). Cause mesurée : l'essai lit la place de la carte juste après un défilement ; un instant plus tard la page remonte de 32 px, et l'appui tombe à côté. L'essai attend maintenant que la page soit posée : 16 verts sur 16 sous la même charge. L'application n'a pas changé. L'en-tête qui se resserre est la cause probable du décalage (inférence).
- Non joué : Safari, l'iPad, le Pencil réel.
- Suite WebKit entière sur GitHub (Linux), passage 52175397275 sur `597ade7da`, comparée à ceux de la 1.305.0 (52153392691) et de la 1.304.0 (52126902138). 64 essais rouges ou repris ; quatorze n'étaient dans aucun des deux passages pour la même instruction. Aucun ne montre un défaut de l'application. Ce tri ne remplace pas le verdict du Mac.

  | Essai | GitHub | Mesure | Lecture |
  |---|---|---|---|
  | `chaines-etapes-1149-lot-3b:285`, `position-de-lecture-1.280:222` | rouges deux fois | une seule clé change : `laboCodex.outilsRecents` | effet voulu de « Récent » (l'écran s'inscrit après cinq secondes) ; essais accordés |
  | `copie-de-reference-1229:401` | vert au second essai | même clé | même cause, accordé |
  | `parcours-4-recevoir-et-rendre:404` (ligne 373 du harnais) | vert au second essai | 1.305.0 : 3 rouges sur 11 ; 1.307.0 : 1 sur 11 à cette ligne, plus 1 à la ligne 77 du banc | instable, pas propre à cette version |
  | `parcours-7-lire-ta-classe:498` | vert au second essai | 1.305.0 : 2 sur 11 ; 1.307.0 : 1 sur 11 | instable, pas propre à cette version |
  | `parcours-2-ma-classe:540` | vert au second essai | 1 sur 3 des deux côtés | idem |
  | `parcours-je-regarde:448` | vert au second essai | ligne 516 : 2 sur 3 des deux côtés | idem |
  | `texte-troue-badges-dans-la-phrase:60` | vert au second essai | 2 sur 3 des deux côtés | idem |
  | `grilles-sous-criteres-condense:53`, `copie-demo-bibliotheque-31-oct:51`, `je-regarde-cours:158` | verts au second essai | non rejoués | instables au verdict du Mac de la 1.304.0, même ligne |
  | `codex-1012-avertissement:323`, `tampons-observation-lot-3-production:241` | verts au second essai | 3 verts sur 3 des deux côtés | cause non établie |

- Essais accordés : `laboCodex.outilsRecents` est mise de côté dans les treize bancs ou harnais qui comparent tout le stockage (dix seulement par précaution). L'essai neuf `accueil-tes-outils` vérifie déjà que cette clé ne part pas dans le codex et ne s'écrit pas dans la démo.
  Rejoués sous WebKit de Linux après l'accord : onze bancs, 146 verts, 3 sautés, 1 rouge, celui de `planif-modele-ia-963:85` (ligne 141), déjà rouge sur GitHub en 1.304.0 et en 1.305.0 pour la même instruction. Le passage de `parcours-2-ma-classe` accordé n'est pas rejoué.

## Essai de Grégoire sur l'iPad, après la mise en ligne

1. « Recharger », puis « 1.307.0 » au bas de la page.
2. Accueil : garder le doigt sur une carte de « Tes outils », la glisser, en ajouter une de la banque, « Terminé ». Un balayage rapide sur les cartes fait défiler la page.
3. Annoter, au Pencil : écrire trois mots, passer la gomme sur une lettre (elle part seule), « Annuler ». Paume posée, rien d'autre ne s'efface. Un doigt fait défiler.
4. Second toucher sur la Gomme : « Effacer la page ». La même barre dans la Modélisation.
