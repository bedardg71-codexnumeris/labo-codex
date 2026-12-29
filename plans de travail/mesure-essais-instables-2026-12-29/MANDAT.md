# Mandat : mesurer les essais instables sur le Mac

Écrit le 29 décembre 2026 par le fil « Corriger les essais automatiques instables ». Grégoire a répondu « Oui, le Mac est libre » à la carte « Lancer la mesure des essais sur ton Mac ? » (29 déc., 7 h 57, Toronto).

But : dire, pour chaque fiche, si l'essai tient dix passages sans reprise dans le WebKit de Playwright sur ce Mac. Ce n'est PAS un verdict de version. Rien n'est mis en ligne.

## Règles

- Aucun changement au code ni aux essais. Aucune fusion. Rien sur `main` ni sur les branches des PR 356 à 359. Ni version, ni base des échecs connus, ni BACKLOG.
- Une seule commande d'essais à la fois, au premier plan, sous `caffeinate -i`, sur secteur.
- Mémoire libre (`memory_pressure | tail -1`) relevée à l'ouverture, puis après chaque fiche. Sous 60 % : attends dix minutes, remesure, et arrête-toi en le disant si elle ne remonte pas. La garde n'est jamais forcée. Un arrêt en route garde ce qui est déjà mesuré.
- Une autre suite d'essais en cours sur le Mac : n'arrête rien, dis-le et arrête-toi.
- Un rouge n'arrête pas la mesure : c'est ce qu'on compte. Garde le message entier.

## Étapes

1. `git fetch origin`. Crée l'arbre `../labo-codex-mesure` sur `origin/mesure/essais-instables-2026-12-29` (`git worktree add --detach`), `node -v` (22.12 ou plus), `npm ci` dans `tests/`. Note l'heure du dernier redémarrage et la mémoire libre. Si le chemin existe déjà, n'y touche pas et prends un autre nom.
2. `node "plans de travail/mesure-essais-instables-2026-12-29/mesurer.mjs" liste` : dix-huit « ok ». Sinon, arrêt et rapport.
3. `… mesurer.mjs jouer <fiche> <passages>`, dix passages en tout par fiche. Les résultats se cumulent. Joue d'abord un passage pour connaître sa durée, puis regroupe les autres pour que chaque commande tienne dans son délai. Ordre :
   - corrigées : 1364, 1356, 1356b, bulle-fixe, 1275, 1351, 1361, 1386, 1354, 1354b ;
   - semblent réglées : 1345, 1352, 1355, 1360 ;
   - sans cause : 1344, 1296, 1357, 1349. Pour ces quatre, un rouge imprime « CE QUE LA PAGE MONTRAIT À L'ÉCHEC » (sauf 1349) : recopie ce bloc entier dans le rapport, c'est le plus précieux. #1344 ne se voit qu'en répétant dans la même commande : joue-le en deux commandes de cinq passages.
4. La comparaison de #1361, que le nuage n'a pas pu faire : un arbre `../labo-codex-mesure-base` sur `origin/main`, `npm ci`, puis cinq passages avec `MESURE_TESTS=<cet arbre>/tests MESURE_SORTIE=<un autre dossier>`. Rouge là et vert sur la branche : la correction est prouvée. Vert des deux côtés : elle ne l'est pas, dis-le.
5. `… mesurer.mjs bilan`, puis le rapport `plans de travail/RAPPORT-2026-12-29-mesure-mac-essais-instables.md` : conditions (redémarrage, mémoire au fil des fiches, version de macOS et de Node), le tableau, chaque rouge avec son message, ce qui n'a pas été joué. Pousse-le seul, sur la branche `claude/…` de ta session ou sur `rapport/mesure-mac-essais-instables-2026-12-29`. Aucun nom d'élève réel.
6. Retire les deux arbres s'ils sont propres (`git worktree remove`, jamais `--force`). Réponds avec le tableau et le nom de la branche.

## Ce que cette mesure ne dit pas

- Deux fiches rougissaient surtout après d'autres essais du même demi-morceau (#1355, #1357) : dix passages seuls ne suffisent pas à les fermer. Le verdict de la prochaine version tranchera.
- Rien sur l'iPad ni sur Safari lui-même.
