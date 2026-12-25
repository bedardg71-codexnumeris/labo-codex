# Mandat : verdict WebKit de la 1.296.0 (versions 1.295 et 1.296 ensemble)

Écrit le 25 déc. 2026 (Toronto) par le fil « Assembler les versions 1.295 et 1.296 » (Opus). Réunion, release et Vitest faits dans le nuage. Un seul numéro sort, 1.296.0 : il n'y a pas de 1.295.0.

```
Mandat : verdict WebKit de la 1.296.0. Session de Claude Code dans le dossier du dépôt, sur secteur. Règles 17 et 18 de `PROTOCOLE.md`. Aucun nom d'élève réel. Mémoire du Mac : 16 Go ; la garde de mémoire n'est jamais forcée. Tout se joue au premier plan : un demi-morceau, puis le suivant.

Contenu, sur `assemblage/1.296.0-2026-12-25` (sommet : le sha donné au lancement), parti de `origin/main` = `5b31697b0` (1.294.0 et son relais). Demandes 230, 245, 246, 248, 249, 250, 251 (ouvrir un gros codex par tranches, vignettes refaites à l'affichage, réunir les grilles en double, échelles importées d'un autre trimestre, fichier de partage qui dit ce qu'il est), la règle « Description sans SOLO » de styles.css, et deux branches de documents. Ne refais ni la réunion ni la release.

1. Ouverture : `node -v` (≥ 22.12, sinon arrêt et rapport). `git fetch` ; `origin/main` attendu `5b31697b0` ; sommet de la branche = le sha du lancement ; `git merge-base --is-ancestor origin/main` ce sommet ; un écart : arrêt, rapport. Aucune autre vérification en cours (processus playwright, vitest) : s'il y en a une, n'arrête rien, dis-le et arrête-toi. Dis si l'arbre `../labo-codex-1.294.0` existe encore ; garde-le, il sert au point 5. Note mémoire libre, secteur, heure du dernier redémarrage (il doit suivre 14 h 45 le 25 déc., sinon arrête-toi en le disant). Mémoire libre sous 70 % : attends dix minutes sans rien lancer, remesure, et arrête-toi en le disant si elle n'est pas remontée. Attends que la charge retombe sous 8. Arbre à part : `git worktree add ../labo-codex-1.296.0 origin/assemblage/1.296.0-2026-12-25`, branche locale du même nom ; `npm ci` dans `tests/`. Mets de côté l'état du verdict de la 1.294 (`pw-morceaux` devient `pw-morceaux-1.294.0-e226e0b7d`), sans l'effacer.

2. Vitest entier (depuis `tests/`), vert.

3. Avant le verdict, d'un trait : `1026-vignettes-refaites-a-l-affichage`, `codex-1011-ouvert-sans-espace`, `codex-1012-*`, `codex-1014-codex-complet`, `codex-1182-*`, `codex-1183-*`, `codex-1184-*`, `codex-1186-*`, `reunir-grilles-291`, `import-echelles-inter-trimestre-479`, `partage-fichier-dit-ce-qu-il-est-1296-c`, `cases-de-niveau-largeur-1294`, `base-lisible-avant-les-modules-2026-12-22`, `chargeur-apres-la-base-1-294`, `reserve-hors-ligne-lot-a`, `reserve-hors-ligne-lot-b`. Un rouge : rejoue-le une fois ; encore rouge, arrêt et rapport.

4. Verdict complet sous WebKit (`pas.sh` ; un demi-morceau coupé par le chien de garde se rejoue par la commande directe `node verdict-pas-a-pas.mjs <racine> jouer <morceau> 20 <a|b>`), sous `caffeinate -i`, une seule suite à la fois, AU PREMIER PLAN, puis `juger`. Vérifie que les bancs neufs (1026, 479, 1296-c, 291, 1294) sont bien dans les morceaux. Aucun commit sur la branche avant le jeton. Mémoire libre sous la garde : attends dix minutes, remesure ; si elle ne remonte pas, pousse le rapport depuis un arbre à part et arrête-toi en le disant. Délégation : règle 18.
   POINTS D'ATTENTION :
   (a) Aucune note, aucun niveau, aucun dépistage ne doit bouger. Un rouge là-dessus est un arrêt, jamais un cas 2.
   (b) `js/codex.js` change beaucoup (lecture par tranches). Un rouge sur un banc `codex-*` ou `lot-i*` est un défaut du lot tant que `main` ne dit pas le contraire. `codex-1011` (5) rougit sous WebKit de Linux seulement, faute de `StorageManager` : sur le Mac il doit être VERT.
   (c) `base-lisible-avant-les-modules-2026-12-22` est à la base des rouges connus et a été vert deux fois : dis s'il l'est une troisième. Ne touche pas à la base.
   (d) `je-regarde-recevoir-2026-11-17` : course ancienne du banc, connue de la base.
   (e) Rouges connus : `echecsConnus` et `echecsIntermittents` de scripts/playwright-baseline.json (identique à `main`). Un autre rouge se rejoue sur `main` avant de conclure, en comparant la LIGNE de l'échec et pas seulement le titre (rouge pareil sur main = règle 18 ; vert sur main = arrêt, rapport). Après un rouge neuf, dis-le tout de suite, puis joue le reste en reconnaissance.

5. APRÈS le jeton, mémoire des vignettes (#1026), pour information : son résultat ne retient pas la mise en ligne. Depuis `tests/` de `../labo-codex-1.296.0`, `node mesures/vignettes-394.mjs tout ../../labo-codex-1.294.0 394 webkit` (avant), puis `node mesures/vignettes-394.mjs affichage .. 394 webkit` et `node mesures/vignettes-394.mjs tout .. 394 webkit` (après). Un à la fois. Relève départ, sommet et fin de chacun. Mémoire libre sous 60 % en route : arrête la mesure que tu as lancée et dis-le. Si `../labo-codex-1.294.0` n'existe plus, mesure seulement l'après et dis-le.

6. Rapport `plans de travail/RAPPORT-2026-12-25-assemblage-1.296.0.md` (ouverture, Vitest, bancs du point 3, verdict, mémoire, chaque cas de délégation), poussé sur la branche d'assemblage après le jeton. Pousse-le dès le verdict jugé, avant la mesure du point 5, puis complète-le. Seul ce rapport change : aucun fichier servi, aucun banc.

7. ARRÊT. La mise en ligne se fait depuis le nuage, par le fil d'assemblage. Ne pousse RIEN sur `main`. Ne touche pas aux demandes de fusion. L'arbre `../labo-codex-1.296.0` se retire (`git worktree remove`, jamais `--force`) seulement après la mise en ligne.
```

## Conditions de la mise en ligne

Verdict vert. Les Nouvelles (titre et six lignes) sont VALIDÉES par Grégoire (25 déc., 14 h 22 : « Validé »). Accord : Grégoire, 24 déc. 2026, 6 h 56 (Toronto) : « J’approuve d’avance les mises en ligne jusqu’à 1.299 quand safari est vert ». Un rouge inexpliqué arrête tout.

## Fait dans le nuage

- Réunion d'essai `ca2ecff57` jointe à `main` sans conflit. Vitest entier vert (16 002).
- Défaut trouvé et corrigé à l'assemblage : sous WebKit, une section cachée laissait partir une vignette de trop (`_avancerLaRefection`, js/travaux-stockage.js). Le banc 1026 est ensuite vert 12 fois sur 12 sous WebKit.
- Notes de la démo, 1.294.0 contre 1.296.0 : aucun écart (24 personnes, 101 évaluations).
- Mise à jour réelle, Chromium et WebKit de Linux : la 1.294.0 ouverte avec la démo, la 1.296.0 publiée par-dessus, reçue par « Recharger », données identiques (18 clés), puis rouverte serveur arrêté. Sous WebKit, le profil persistant de Playwright n'inscrit pas de service worker (vrai aussi de la 1.294.0) : essai joué dans un contexte ordinaire.
- Balayage WebKit de Linux sur GitHub (passage 51837607217, sur `265d3d898`) : 2 520 essais, 46 rouges. Un seul est absent des balayages de la 1.294.0 et de `main` : `standards-sans-portfolio-lot-4:72`. Rejoué ici, il est rouge à la même ligne (87) sur la 1.294.0 : la fenêtre du rappel de sauvegarde couvre le bouton.
- `codex-1011` (5) sous WebKit de Linux : rouge à la même ligne (301) sur la 1.294.0, faute de `StorageManager`.
- Chromium, bancs du codex : neuf rouges, les mêmes que sur la 1.292.0. `tampons-masques-bibliotheque-1216:273` et `:325` : rouges aux mêmes lignes (265 et 266) sur la 1.294.0. `bibliotheques-menu-1147:71`, rouge une fois sous charge, vert ensuite.

## Ce que ce verdict ne couvre pas

Safari lui-même et l'iPad ; l'ouverture d'un vrai gros codex sur l'iPad ; la vraie session Cloudflare Access ; le retour arrière Netlify vers une version d'avant la 1.292, interdit.
