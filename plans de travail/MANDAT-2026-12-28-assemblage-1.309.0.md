# Mandat : verdict WebKit de la 1.309.0 (menu du tableau de notation et lot B de janvier)

Écrit le 28 déc. 2026 (Toronto) par le fil « Assembler les versions 1.309 et 1.310 » (Opus). Réunion, release et Vitest faits dans le nuage.

Mise en ligne : approuvée par Grégoire le 28 déc., 15 h 19 (« j'approuve l'assemblage, les versions et la mise en ligne »), SI le verdict est vert ; un échec inexpliqué arrête tout. Elle se fait depuis le nuage. Nouvelles validées le 28 déc., 15 h 26.

```
Mandat : verdict WebKit de la 1.309.0. Session de Claude Code dans le dossier du dépôt, sur secteur. Règles 17 et 18 de `PROTOCOLE.md`. Aucun nom d'élève réel. Mémoire du Mac : 16 Go ; la garde de mémoire n'est jamais forcée. Tout se joue au premier plan : un demi-morceau, puis le suivant.

Contenu, sur `assemblage/1.309.0-2026-12-28` (sommet : le sha donné au lancement), parti de `origin/main` (le sha donné au lancement : 1.308.0 en ligne et son relais). Demande 329 (tableau de notation : un toucher ouvre un menu) et lot B de janvier, demandes 334, 335, 339, 340 et 343 (petits correctifs, avis des critères voisins, bulles au texte coupé, « Ce que la carte ne relie pas », présences à la réunion de deux codex). Ne refais ni la réunion ni la release.

1. Ouverture : `node -v` (≥ 22.12, sinon arrêt et rapport). `git fetch` ; `origin/main` et le sommet de la branche = les sha du lancement ; `git merge-base --is-ancestor origin/main` ce sommet ; un écart : arrêt, rapport, SAUF si `origin/main` a seulement avancé de documents (`git diff --name-only` du sha donné à `origin/main` ne rend que des `.md`) : continue et note-le. Aucune autre vérification en cours : s'il y en a une, n'arrête rien, dis-le et arrête-toi. Note mémoire libre, secteur, heure du dernier redémarrage. Le Mac doit avoir été redémarré depuis le verdict de la 1.308.0 (fini le 28 déc. à 11 h 37) : sinon, arrêt. Mémoire libre sous 70 % : attends dix minutes, remesure, et arrête-toi en le disant si elle n'est pas remontée. Attends que la charge retombe sous 8. Crée l'arbre `../labo-codex-1.309.0` sur la branche, `npm ci` dans `tests/`. Mets de côté l'état du verdict précédent (`pw-morceaux` devient `pw-morceaux-1.308.0-db60b932f`), rien d'effacé. L'arbre `../labo-codex-1.308.0`, s'il existe encore et qu'il est propre, se retire (`git worktree remove`, jamais `--force`) : la 1.308.0 est en ligne.

2. Vitest entier (depuis `tests/`), vert.

3. Avant le verdict, d'un trait. Bancs neufs : `avis-criteres-voisins-1391`, `codex-fusion-presences-1395`, `tableau-notation-menu-au-toucher-2026-12-28`. Bancs touchés : `planif-corbeille-fixe-1070`, `je-regarde-cibles-2026-11-23`, `tableau-de-notation-1`, `tableau-notation-note-chiffree-2026-12-20`, `vue-simple-modeles-actuels-epingles`, `vue-simple-points`, `vue-simple`. Un rouge : rejoue-le une fois ; encore rouge, et pas à la base des rouges connus POUR LA MÊME INSTRUCTION : ne lance pas le verdict, dis-le, joue les autres bancs du point 3 en reconnaissance, puis applique le point 3 bis.

3 bis. BANC ACCORDÉ EN ROUTE (règle 18, cas 2), autorisé d'avance. Quand le point 3 ou le verdict montre un banc à accorder, décris-le dans ta réponse (essai, instruction, reçu, cause mesurée) et ne modifie rien. Le fil d'assemblage peut pousser un nouveau sommet sur la branche. Refais `git fetch` toutes les dix minutes, au plus une heure. Un nouveau sommet s'accepte sans autre accord SEULEMENT si l'ancien en est l'ancêtre, si `origin/main` n'a pas bougé (hors documents `.md`) et si `git diff --name-only ancien..nouveau` ne rend que des fichiers de `tests/` ou de `plans de travail/`. Avance alors par `git merge --ff-only`, rejoue le banc accordé, puis joue le verdict DE ZÉRO. Tout autre changement, ou rien après une heure : rapport et arrêt.

4. Verdict complet sous WebKit (la commande directe `node verdict-pas-a-pas.mjs <racine> jouer <morceau> 20 <a|b>` pour TOUS les demi-morceaux), sous `caffeinate -i`, une seule suite à la fois, AU PREMIER PLAN, puis `juger`. Le plan compte trois bancs de plus et un de moins (`rapprochement-criteres-1322`, retiré exprès). Vérifie que les bancs du point 3 sont bien dans les morceaux. Aucun commit sur la branche avant le jeton. Mémoire libre sous la garde : attends dix minutes, remesure ; si elle ne remonte pas, pousse le rapport depuis un arbre à part et arrête-toi en le disant. Délégation : règle 18.
   POINTS D'ATTENTION :
   (a) CETTE VERSION NE CHANGE AUCUNE NOTE NI AUCUN NIVEAU. Tout écart de note ou de niveau est un arrêt, jamais un cas 2.
   (b) CETTE VERSION RETIRE DES NOMS : `RapprochementCriteres`, `mesurerAvecRapprochementParLeDebut`, `valeurSuivante` (tableau de notation). Une erreur de page qui en nomme un est un arrêt, jamais un cas 2.
   (c) TABLEAU DE NOTATION. Un toucher qui inscrit, remplace ou retire un résultat sans passer par le menu : arrêt.
   (d) PRÉSENCES. À la réunion de deux codex, une présence perdue ou en double, une compensation d'absence qui remplace la présence de la séance, un verrou perdu : arrêt.
   (e) Compare toujours l'INSTRUCTION qui échoue, pas le titre de l'essai ni son numéro de ligne, et contre la version EN LIGNE.
   (f) Rouges connus : `echecsConnus` et `echecsIntermittents` de scripts/playwright-baseline.json. Le TITRE ne suffit pas : un rouge n'est connu que si l'instruction qui échoue est celle de la base ou du verdict de la 1.308.0 (`plans de travail/RAPPORT-2026-12-28-assemblage-1.308.0.md`, § 0.4 et § 0.5), de la 1.307.0 ou de la 1.305.0. Un autre rouge se rejoue sur `main` (`git worktree add --detach ../labo-codex-base <sha de main donné au lancement>` au besoin, `npm ci` dans `tests/`) avant de conclure (rouge pareil sur main = règle 18 ; vert sur main = arrêt, rapport). Après un rouge neuf, dis-le tout de suite, puis joue le reste en reconnaissance.
   (g) INSTABLES connus : ceux du § 0.5 du rapport de la 1.308.0, plus `bulle-fixe-2026-11-19:28`, `lot-i-bis-la-case-ouvre-un-codex:252`, `hors-ligne-lot-1-stockage-et-copies-depuis:92` (le rappel de sauvegarde couvre le menu), `nous-faisons-evaluer-2026-11-20:37`, `critere-algorithmique-palette:169`, `bareme-3-evaluer:274` (#1349), et quatre mesurés le 28 déc. sous WebKit de Linux en 1.308.0 comme en 1.309.0 : `fiche-composee-2026-12-02:359` (dernière mesure des jetons, 4 à 490 px), `dissection-legende-2026-11-12:186` à 820 × 1180, `descripteurs-niveaux-grille:143` et `:150`, `lot-a-anonymisation-enregistre:273`. Rouge puis vert : note-le. Rouge aux DEUX essais, hors base : rejoue-le seul trois fois pour information, finis les autres demi-morceaux, garde les rapports, N'ÉCRIS PAS de verdict vert et arrête-toi en le disant. Aucun second passage d'un demi-morceau sans l'accord de Grégoire, donné dans ta session.
   (h) `reserve-hors-ligne-lot-a:190` (2a) et `lot-b:336` (3a) se figent 180 s au premier essai sur ce Mac et passent au second ; ils coûtent une quinzaine de points de mémoire. Note-le.
   (i) Sous Safari du Mac, un clic ne donne pas le focus à un bouton. Un banc qui rougit sur `toBeFocused` après un clic est à accorder (point 3 bis), pas un défaut.

5. Rapport `plans de travail/RAPPORT-<date>-assemblage-1.309.0.md` (ouverture, Vitest, bancs du point 3, verdict, mémoire, chaque cas de délégation), poussé après le jeton sur la branche d'assemblage ou, si ta session ne peut pas y pousser, sur la branche `claude/…` de ta session, partie du sommet. Seul ce rapport change.

6. ARRÊT. La mise en ligne se fait depuis le nuage, par le fil d'assemblage, si le verdict est vert. Ne pousse RIEN sur `main`. Ne touche pas aux demandes de fusion. Un arbre de base créé au besoin se retire à la fin (`git worktree remove`, jamais `--force`). L'arbre `../labo-codex-1.309.0` se retire seulement après la mise en ligne.
```

## Fait dans le nuage

- Branche partie de `main` (`0be15be5a`, 1.308.0 et son relais). Demandes 329 (`8a4b1d07a`), 334 (`ddde97f80`), 335 (`047042755`), 339 (`a5419f6c0`), 340 (`ae328c884`) et 343 (`a4494bd71`), jointes sans conflit. Release `c1292710f`, build 1228-1525. Jetons de `styles.css` et de `js/codex.js` posés à `20261228c` : la lettre `b` a déjà servi sur une branche du tableau blanc.
- Vitest : 16 853 essais verts (au crochet, après la release).
- Bancs neufs et touchés, WebKit de Linux : 145 verts, aucun rouge (dont `vue-simple-modeles-actuels-epingles`, référence retouchée à la main par la demande 329).
- Mise à jour réelle, reçue par « Recharger », de la 1.308.0 à la 1.309.0, sous Chromium et WebKit de Linux : codex fictif, 86 clés identiques ; démo, 77 clés identiques, dix élèves, aucun écart de note ni d'indice. Rouverte serveur arrêté, sans erreur.
- Non joué : Safari, l'iPad.
- Suite WebKit entière sur GitHub (Linux), passage 52379257908, sur `c1292710f`, comparée aux passages de la 1.308.0 (52231243509, 52208358024), de la 1.307.0 (52230481219, 52175397275) et de la 1.305.0 (52153392691). Ce tri ne remplace pas le verdict du Mac. Les rouges non vus dans ces cinq passages, rejoués ici côte à côte :

  | Essai | Rejoué, 1.308.0 | Rejoué, 1.309.0 | Lecture |
  |---|---|---|---|
  | `planif-corbeille-fixe-1070:34` | vert 2 sur 2 | rouge 2 sur 2 | **banc accordé**. Le constat sous la chaîne (#425 D) prend 57 px à la zone de travail ; le haut du bloc que le banc saisit passe 14 px au-dessus de la zone. Le banc saisit maintenant la partie visible du bloc : 3 sur 3 des deux côtés, et rouge quand on remet le défaut de #1070. L'application n'est pas en cause. |
  | `fiche-composee-2026-12-02:359` | rouge 2 sur 8 | rouge 6 sur 8 | instable avant cette version, même instruction ; plus fréquent ici, sur de petits nombres, cause non établie. À regarder au verdict. |
  | `dissection-legende-2026-11-12:186` | rouge 1 sur 2 | rouge 1 sur 2 | instable avant cette version |
  | `descripteurs-niveaux-grille:143` et `:150` | rouge 1 sur 6 | rouge 2 sur 6 | instable avant cette version |
  | `lot-a-anonymisation-enregistre:273` | rouge 1 sur 3 | rouge 1 sur 3 | instable avant cette version |

## Essai de Grégoire sur l'iPad, après la mise en ligne

1. « Recharger », puis « 1.309.0 » au bas de la page.
2. Tableau de notation : toucher une case vide, choisir un niveau ; toucher la même case, en choisir un autre et confirmer ; « Annuler » au bas de l'écran.
3. Trimestre clos : toucher une case ne fait rien.
4. Carte d'alignement : « Ce que la carte ne relie pas », « Voir », puis toucher un bloc nommé : l'Inspecteur s'ouvre sur lui.
5. Suivi › Dépistage : un avis paraît seulement si un nom de critère ressemble à celui de la grille sans être le même.
6. Réunir deux codex, sur des données fictives seulement.
