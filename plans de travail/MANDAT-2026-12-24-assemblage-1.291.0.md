# Mandat : verdict WebKit de la 1.291.0

Écrit le 24 déc. 2026 (Toronto) par le fil « Assembler la version 1.291.0 » (Opus). Report, release et Vitest faits dans le nuage. Le balayage WebKit Linux de GitHub se joue EN MÊME TEMPS que ce verdict : le Mac n'a pas à redémarrer, et le fil arrête le verdict si le balayage trouve un défaut propre à la version.

```
Mandat : verdict WebKit de la 1.291.0. Session de Claude Code dans le dossier du dépôt, sur secteur. Règles 17 et 18 de `PROTOCOLE.md`. Aucun nom d'élève réel. Mémoire du Mac : 16 Go ; la garde de mémoire n'est jamais forcée. Tout se joue au premier plan (aucune commande en arrière-plan) : un demi-morceau, puis le suivant.

Contenu, sur `assemblage/1.291.0-2026-12-24` (sommet : le sha donné au lancement), parti de `origin/main` = `274444d7c` (1.290.0, son relais, et les fermetures du BACKLOG) : le seul commit propre de la demande 260 (4f0c98d66, reporté par cherry-pick, sans conflit) : les parcours assistés à jour, une carte d'Aide, et `amenerLeGesteSuivant` de js/parcours-moteur.js, qui garde à l'écran ce que la bulle décrit avec le geste suivant. Ne refais ni le report ni la release.

1. Ouverture : `node -v` (≥ 22.12, sinon arrêt et rapport). `git fetch` ; `origin/main` attendu `274444d7c` ; sommet de `origin/assemblage/1.291.0-2026-12-24` = le sha du lancement ; un écart : arrêt, rapport. `git merge-base --is-ancestor origin/main origin/assemblage/1.291.0-2026-12-24` doit réussir. Vérifie qu'aucune autre vérification ne tourne sur le Mac (processus playwright, vitest) : s'il y en a une, n'arrête rien, dis-le et arrête-toi. Dis si les arbres `../labo-codex-1.290.0` et `../labo-codex-1.290.0-rapport` existent encore ; ne les retire pas. Note mémoire libre, secteur, heure du dernier redémarrage ; mémoire libre sous 70 % : dis-le et arrête-toi (Grégoire redémarrera). Attends que la charge retombe sous 8. Arbre à part : `git worktree add ../labo-codex-1.291.0 origin/assemblage/1.291.0-2026-12-24`, branche locale du même nom ; `npm ci` dans `tests/`. Mets de côté l'état du verdict de la 1.290 (`pw-morceaux` devient `pw-morceaux-1.290.0-e741af7e4`), sans l'effacer.

2. Vitest entier (depuis `tests/`), vert.

3. Avant le verdict, ces bancs seuls, d'un trait : `je-regarde-cours-2026-11-19`, `parcours-je-regarde-2026-11-16`, `nous-faisons-classe-2026-11-19`, `je-regarde-cibles-2026-11-23`, `centre-d-aide-parcours`, `ortho-parcours-ouvrir-ton-service`. Un rouge hors de `echecsConnus` et `echecsIntermittents` (scripts/playwright-baseline.json) : rejoue-le une fois ; encore rouge, arrêt et rapport.

4. Verdict complet sous WebKit (`pas.sh` ; un demi-morceau coupé par le chien de garde se rejoue par la commande directe `node verdict-pas-a-pas.mjs <racine> jouer <morceau> 20 <a|b>`), sous `caffeinate -i`, une seule suite à la fois, AU PREMIER PLAN, puis `juger`. Aucun commit sur la branche avant le jeton. Mémoire libre sous la garde : pousse le rapport depuis un arbre à part (le sommet jugé ne bouge pas), puis arrête-toi en le disant. Délégation : règle 18.
   POINTS D'ATTENTION :
   (a) Aucune note ne doit changer : le lot ne touche aucun calcul. Un rouge sur une note, un niveau ou un dépistage est un arrêt, jamais un cas 2 (règle 18).
   (b) Le défilement du moteur sert dans les dix parcours : tous les `parcours-*`, `je-regarde-*`, `nous-faisons-*`, `fin-des-parcours`, `ortho-parcours-*`, `centre-d-aide-parcours`. Un rouge neuf ici est un défaut du lot tant que `main` ne dit pas le contraire.
   (c) Bancs d'Aide (`aide-*`) : une carte de plus dans Aide › Conception.
   (d) `presences-lot-d-enregistrement:126` : rouge joué seul depuis la 1.287.0, vert au rejeu dans la suite ; ne le remesure pas s'il passe au second essai.
   (e) Rouges connus : `echecsConnus` et `echecsIntermittents` de scripts/playwright-baseline.json (identique à `main`). Un autre rouge se rejoue sur `main` avant de conclure (rouge aussi sur main = base ou intermittent, règle 18 ; vert sur main = arrêt, rapport). Après un rouge neuf, dis-le tout de suite, puis joue le reste en reconnaissance.

5. Rapport `plans de travail/RAPPORT-2026-12-24-assemblage-1.291.0.md` (ouverture, Vitest, verdict, chaque cas de délégation), poussé sur la branche d'assemblage. Seul ce rapport change après le jeton : aucun fichier servi, aucun banc.

6. ARRÊT. La mise en ligne se fait depuis le nuage, par le fil d'assemblage, après lecture du rapport. Ne pousse RIEN sur `main`. Ne touche pas aux demandes de fusion. L'arbre `../labo-codex-1.291.0` se retire (`git worktree remove`, jamais `--force`) seulement après la mise en ligne.
```

## Lancement

Mise en ligne : OUI, si le verdict est vert. Grégoire, 24 déc. 2026, 6 h 56 (Toronto) : « J’approuve d’avance les mises en ligne jusqu’à 1.299 quand safari est vert ». Un rouge inexpliqué arrête tout.

Mots M1 à M20 validés par Grégoire le 23 déc., 21 h 50 ; les quatre points du rapport du lot, le 24 déc., 6 h 45. Nouvelles validées par Grégoire le 24 déc., 15 h 05 (carte).

## Reprise après le premier verdict (24 déc. 2026)

Premier verdict (de5f1daad) : rouge, un seul rouge neuf, `parcours-4-recevoir-et-rendre` ligne 345 (voie sans fichier).

Cause, mesurée dans le nuage (WebKit Linux) : l'étape 1 sur 4 s'ouvre sur la Liste, que la garde `tenu` comptait pour un « état non rempli » ; trois passages lui suffisaient ensuite. Or l'écran de l'évaluation montre environ 200 ms les niveaux de l'évaluation précédente, verrouillée : les étapes 1 et 2 se faisaient seules. Même défaut sur `main` (deux passages sur trois comptés, deux fois sur deux) : une course serrée, que le minutage fait pencher. Aucune note en cause.

Correctif (`js/parcours-recevoir.js`, `tenu`) : hors de l'écran de l'évaluation, la garde ne compte rien ; deux passages à moins de 60 ms (une rafale de défilements) n'en font qu'un. Essais unitaires avec break-test (`sentinelle-1299-garde-etape-6-recevoir`). Bancs `parcours-4` et `nous-faisons-recevoir`, voie sans fichier : ils attendent l'évaluation de l'étudiant·e touché avant de choisir un niveau.

Ordre au Mac : `parcours-4` ligne 345 cinq fois sans second essai, puis `parcours-*`, `nous-faisons-*`, `je-regarde-*`, puis le verdict complet, neuf, sur le nouveau sommet. Un rouge neuf aux premiers bancs : arrêt et rapport avant le verdict complet.
