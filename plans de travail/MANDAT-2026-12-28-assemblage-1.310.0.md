# Mandat : verdict WebKit de la 1.310.0 (comparaison des trimestres)

Écrit le 28 déc. 2026 (Toronto) par le fil « Assembler les versions 1.309 et 1.310 » (Opus). Réunion, release et Vitest faits dans le nuage.

Mise en ligne : approuvée par Grégoire le 28 déc., 15 h 19 (« j'approuve l'assemblage, les versions et la mise en ligne »), SI le verdict est vert ; un échec inexpliqué arrête tout. Elle se fait depuis le nuage. Nouvelles validées le 28 déc., 15 h 26.

```
Mandat : verdict WebKit de la 1.310.0. Session de Claude Code dans le dossier du dépôt, sur secteur. Règles 17 et 18 de `PROTOCOLE.md`. Aucun nom d'élève réel. Mémoire du Mac : 16 Go ; la garde de mémoire n'est jamais forcée. Tout se joue au premier plan : un demi-morceau, puis le suivant.

Contenu, sur `assemblage/1.310.0-2026-12-28` (sommet : le sha donné au lancement), parti de `origin/main` (le sha donné au lancement : 1.309.0 en ligne et son relais). Comparaison des trimestres, demandes 330, 331, 336, 341 et 342 : le moteur relit une cohorte depuis un fichier, « Exploration » devient « Comparaison », le fichier anonymisé garde la carte et les réglages de la pratique, le mode « Des trimestres » et ses ajouts. Ne refais ni la réunion ni la release.

1. Ouverture : `node -v` (≥ 22.12, sinon arrêt et rapport). `git fetch` ; `origin/main` et le sommet de la branche = les sha du lancement ; `git merge-base --is-ancestor origin/main` ce sommet ; un écart : arrêt, rapport, SAUF si `origin/main` a seulement avancé de documents (`git diff --name-only` du sha donné à `origin/main` ne rend que des `.md`) : continue et note-le. Aucune autre vérification en cours : s'il y en a une, n'arrête rien, dis-le et arrête-toi. Note mémoire libre, secteur, heure du dernier redémarrage. Le Mac doit avoir été redémarré depuis la fin du verdict de la 1.309.0 (heure donnée au lancement) : sinon, arrêt. Mémoire libre sous 70 % : attends dix minutes, remesure, et arrête-toi en le disant si elle n'est pas remontée. Attends que la charge retombe sous 8. Crée l'arbre `../labo-codex-1.310.0` sur la branche, `npm ci` dans `tests/`. Mets de côté l'état du verdict précédent (`pw-morceaux` devient `pw-morceaux-1.309.0-<sommet jugé>`), rien d'effacé. L'arbre `../labo-codex-1.309.0`, s'il existe encore et qu'il est propre, se retire (`git worktree remove`, jamais `--force`) : la 1.309.0 est en ligne.

2. Vitest entier (depuis `tests/`), vert.

3. Avant le verdict, d'un trait. Bancs neufs : `comparaison-des-trimestres-2026-12-28`, `comparaison-des-trimestres-ajouts-2026-12-28`, `relecture-cohorte-depuis-codex-data-2026-12-28`. Bancs touchés : `depistage-dans-suivi-1381`, `en-tete-epure-2026-11-07`, `navigation-animation-rythme-1237`. Bancs voisins : tous les `comparateur-*`. Un rouge : rejoue-le une fois ; encore rouge, et pas à la base des rouges connus POUR LA MÊME INSTRUCTION : ne lance pas le verdict, dis-le, joue les autres bancs du point 3 en reconnaissance, puis applique le point 3 bis.

3 bis. BANC ACCORDÉ EN ROUTE (règle 18, cas 2), autorisé d'avance. Quand le point 3 ou le verdict montre un banc à accorder, décris-le dans ta réponse (essai, instruction, reçu, cause mesurée) et ne modifie rien. Le fil d'assemblage peut pousser un nouveau sommet sur la branche. Refais `git fetch` toutes les dix minutes, au plus une heure. Un nouveau sommet s'accepte sans autre accord SEULEMENT si l'ancien en est l'ancêtre, si `origin/main` n'a pas bougé (hors documents `.md`) et si `git diff --name-only ancien..nouveau` ne rend que des fichiers de `tests/` ou de `plans de travail/`. Avance alors par `git merge --ff-only`, rejoue le banc accordé, puis joue le verdict DE ZÉRO. Tout autre changement, ou rien après une heure : rapport et arrêt.

4. Verdict complet sous WebKit (la commande directe `node verdict-pas-a-pas.mjs <racine> jouer <morceau> 20 <a|b>` pour TOUS les demi-morceaux), sous `caffeinate -i`, une seule suite à la fois, AU PREMIER PLAN, puis `juger`. Le plan compte trois bancs de plus que celui de la 1.309.0. Vérifie que les bancs du point 3 sont bien dans les morceaux. Aucun commit sur la branche avant le jeton. Mémoire libre sous la garde : attends dix minutes, remesure ; si elle ne remonte pas, pousse le rapport depuis un arbre à part et arrête-toi en le disant. Délégation : règle 18.
   POINTS D'ATTENTION :
   (a) CETTE VERSION NE CHANGE AUCUNE NOTE NI AUCUN NIVEAU. Tout écart de note ou de niveau est un arrêt, jamais un cas 2.
   (b) COMPARER N'ÉCRIT DANS AUCUN TRIMESTRE. Une seule clé peut naître ou changer, `comparaisonTrimestresAjouts`. Toute autre clé modifiée par l'écran « Des trimestres » : arrêt.
   (c) AUCUN NOM ni numéro d'élève (données fictives des bancs) dans le mode « Des trimestres » ni dans le fichier anonymisé : un seul qui paraît est un arrêt.
   (d) « Des pratiques » rend ce qu'il rendait. `js/db.js` et `js/modes.js` sont centraux : une erreur de page qui vient de l'un des deux est un arrêt, jamais un cas 2.
   (e) Compare toujours l'INSTRUCTION qui échoue, pas le titre de l'essai ni son numéro de ligne, et contre la version EN LIGNE.
   (f) Rouges connus : `echecsConnus` et `echecsIntermittents` de scripts/playwright-baseline.json. Le TITRE ne suffit pas : un rouge n'est connu que si l'instruction qui échoue est celle de la base ou du verdict de la 1.309.0 (`plans de travail/RAPPORT-2026-12-28-assemblage-1.309.0.md`), de la 1.308.0 (`plans de travail/RAPPORT-2026-12-28-assemblage-1.308.0.md`, § 0.4 et § 0.5), de la 1.307.0 ou de la 1.305.0. Un autre rouge se rejoue sur `main` (`git worktree add --detach ../labo-codex-base <sha de main donné au lancement>` au besoin, `npm ci` dans `tests/`) avant de conclure (rouge pareil sur main = règle 18 ; vert sur main = arrêt, rapport). Après un rouge neuf, dis-le tout de suite, puis joue le reste en reconnaissance.
   (g) INSTABLES connus : ceux du § 0.5 du rapport de la 1.308.0, ceux du § 0.5 du rapport de la 1.309.0 et ses deux rouges levés au second passage (`bulle-fixe-2026-11-19:28`, ligne 57 ; `parcours-5-monter-ton-cours-2026-11-09:216`, maintenant `:226`, lignes 123 et `classe-de-banc.js:91`), plus `bulle-fixe-2026-11-19:28`, `lot-i-bis-la-case-ouvre-un-codex:252`, `hors-ligne-lot-1-stockage-et-copies-depuis:92` (le rappel de sauvegarde couvre le menu), `nous-faisons-evaluer-2026-11-20:37`, `critere-algorithmique-palette:169`, `bareme-3-evaluer:274` (#1349), ceux mesurés le 28 déc. sous WebKit de Linux dans la version d'avant comme dans celle-ci : `critere-algorithmique-palette:169`, `je-regarde-cibles-2026-11-23:125` à 1180 × 820 (ligne 306), `je-regarde-cours-2026-11-19:158` (ligne 105), `parcours-5-monter-ton-cours-2026-11-09:216`, `parcours-1-et-2-2026-11-08:140` (ligne 178, panneau mesuré en plein glissement) et `:388` (clic dans la liste des sections), `registre-longitudinal-915:368` (lignes 413 et 424, un à six pixels) ; et `fiche-composee-2026-12-02:359` (dernière mesure des jetons, 4 à 490 px), `dissection-legende-2026-11-12:186` à 820 × 1180, `descripteurs-niveaux-grille:143` et `:150`, `lot-a-anonymisation-enregistre:273`. Rouge puis vert : note-le. Rouge aux DEUX essais, hors base : rejoue-le seul trois fois pour information, finis les autres demi-morceaux, garde les rapports, N'ÉCRIS PAS de verdict vert et arrête-toi en le disant. Aucun second passage d'un demi-morceau sans l'accord de Grégoire, donné dans ta session.
   (h) `reserve-hors-ligne-lot-a:190` (2a) et `lot-b:336` (3a) se figent 180 s au premier essai sur ce Mac et passent au second ; ils coûtent une quinzaine de points de mémoire. Note-le.
   (i) Sous Safari du Mac, un clic ne donne pas le focus à un bouton. Un banc qui rougit sur `toBeFocused` après un clic est à accorder (point 3 bis), pas un défaut.

5. Rapport `plans de travail/RAPPORT-<date>-assemblage-1.310.0.md` (ouverture, Vitest, bancs du point 3, verdict, mémoire, chaque cas de délégation), poussé après le jeton sur la branche d'assemblage ou, si ta session ne peut pas y pousser, sur la branche `claude/…` de ta session, partie du sommet. Seul ce rapport change.

6. ARRÊT. La mise en ligne se fait depuis le nuage, par le fil d'assemblage, si le verdict est vert. Ne pousse RIEN sur `main`. Ne touche pas aux demandes de fusion. Un arbre de base créé au besoin se retire à la fin (`git worktree remove`, jamais `--force`). L'arbre `../labo-codex-1.310.0` se retire seulement après la mise en ligne.
```

## Fait dans le nuage

- Branche partie de la release de la 1.309.0 (`c1292710f`), `main` rejointe une fois la 1.309.0 en ligne. Sommet de la demande 342 (`fdb9811d`), qui contient les demandes 330, 331, 336 et 341.
- Vitest : 16 909 essais verts.
- Bancs neufs, WebKit de Linux : 16 verts, aucun rouge.
- Mise à jour réelle, reçue par « Recharger », de la 1.309.0 à la 1.310.0 : sous Chromium et WebKit de Linux : codex fictif, 86 clés identiques ; démo, 77 clés identiques, dix élèves, aucun écart de note ni d'indice. Rouverte serveur arrêté, sans erreur.
- Clé `comparaisonTrimestresAjouts`, WebKit de Linux : sauvegardée dans le codex, reprise à la réunion de deux codex, un conflit se choisit en bloc. La fenêtre de réunion la nomme par son nom technique, comme d'autres clés : non corrigé, à inscrire.
- Non joué : Safari, l'iPad, des données réelles.
- Suite WebKit entière sur GitHub (Linux), passage 52382191986, sur `37b4c792e`, comparée aux cinq passages d'avant. Ce tri ne remplace pas le verdict du Mac. Les rouges non vus dans ces passages, rejoués côte à côte sur la 1.309.0 et la 1.310.0 :

  | Essai | Rouges, 1.309.0 | Rouges, 1.310.0 | Lecture |
  |---|---|---|---|
  | `je-regarde-cours-2026-11-19:158` | 4 sur 6 | 5 sur 6 | instable avant cette version |
  | `je-regarde-cibles-2026-11-23:125` à 1180 × 820 | 2 sur 3 | 2 sur 3 | instable avant cette version |
  | `parcours-5-monter-ton-cours-2026-11-09:216` | 1 sur 3 | 2 sur 3 | instable avant cette version |
  | `critere-algorithmique-palette:169` | 1 sur 6 | 0 sur 6 | instable avant cette version |
  | `parcours-1-et-2-2026-11-08:140` | 2 sur 23 | 6 sur 23 | instable avant cette version ; plus fréquent ici, sur de petits nombres, cause non établie |
  | `parcours-1-et-2-2026-11-08:388` | 1 sur 8 | 2 sur 8 | instable avant cette version |
  | `registre-longitudinal-915:368` | 0 sur 23 | 4 sur 23 | même instruction (ligne 424, un à six pixels) rouge sur GitHub dans la 1.305.0, la 1.307.0, la 1.308.0 et la 1.309.0 : pas neuf |
  | `ortho-deux-types-de-codes:92` à 820 | 0 sur 8 | 0 sur 8 | vu rouge une fois sur GitHub, jamais reproduit : à regarder au verdict |
- Banc accordé d'avance : `parcours-5-monter-ton-cours-2026-11-09`, fonction `deuxFois`. Elle attend que la poignée soit posée avant le double-clic (rapport de la 1.309.0, § 0.3, ligne 178). La ligne 123 reste instable, sur la 1.308.0 aussi. Le banc a pris dix lignes : ses essais `:216` et `:425` sont maintenant `:226` et `:435`, la ligne 123 n'a pas bougé, la ligne 178 non plus. Rejoué six fois sous WebKit de Linux : 5 verts, 1 rouge au contour de l'Inspecteur (`classe-de-banc.js:91`), instable en 1.308.0 aussi (5 fois sur 12).

## Essai de Grégoire sur l'iPad, après la mise en ligne

1. « Recharger », puis « 1.310.0 » au bas de la page.
2. Labo › Comparaison : « Des pratiques » rend ce que rendait « Exploration ».
3. « Des trimestres » : deux trimestres côte à côte ; aucun nom n'est affiché.
4. Une échelle sans seuils : les poser dans la comparaison, recharger la page, les retrouver ; l'échelle du trimestre reste sans seuils.
5. Quatre colonnes : le tableau défile de côté, la page ne déborde pas.
6. Charger un fichier anonymisé fait avec cette version : il s'ajoute au menu des trimestres.
