# Mandat : verdict WebKit de la 1.288.0

Écrit le 23 déc. 2026 (Toronto) par le fil « Assembler la version 1.288.0 » (Opus). Réunion, release et Vitest faits dans le nuage ; balayage WebKit Linux joué par GitHub. Le Mac joue le verdict sous WebKit, TOUT DE SUITE après son redémarrage : aucun balayage court avant (il mangeait la mémoire, leçon de la 1.287.0 ; le verdict joue de toute façon tous les bancs).

```
Mandat : verdict WebKit de la 1.288.0. Session de Claude Code dans le dossier du dépôt, sur secteur, Chrome, Teams et Drift fermés, Mac redémarré. Règles 17 et 18 de `PROTOCOLE.md`. Aucun nom d'élève réel. Mémoire du Mac : 16 Go ; la garde de mémoire n'est jamais forcée. Tout se joue au premier plan (aucune commande en arrière-plan) : un demi-morceau, puis le suivant.

Contenu, réuni dans le nuage sur `assemblage/1.288.0-2026-12-23` (sommet : le sha donné au lancement), parti de `origin/main` = `d88272abd` (1.287.0 et son relais), dans cet ordre :
- PR 223 (6900f05e0) : le compteur de pages compte six fenêtres ;
- PR 224 (cfc425bea) : bandeau « navigateur trop ancien » sur l'accueil ;
- PR 225 (17366649d) #1281 : étiqueter un geste à la fois ;
- PR 226 (59336a814) #1381 : Labo › Observation devient Suivi › Dépistage ;
- PR 233 (2840f1057) #678 : plus d'alerte du navigateur en Conception et dans les productions ;
- PR 238 (7ab9ded81) #1118 : SOLO et RàI éteints au départ.
- corrigé à l'assemblage (#1118) : une ancienne copie de secours ouverte dans une installation neuve garde RàI et SOLO allumés (`js/preferences.js`, `js/import-export.js`, banc `lot-i-bis-anciens-fichiers-s-ouvrent`) ; référence de `vue-simple-modeles-actuels-epingles`, écran « accueil », reprise pour le chemin `suivi|suivi-depistage`.
Seul conflit : deux jetons `?v=` d'index.html. Ne refais ni la réunion ni la release.

1. Ouverture : `node -v` (≥ 22.12, sinon arrêt et rapport). `git fetch` ; `origin/main` attendu `d88272abd` ; sommet de `origin/assemblage/1.288.0-2026-12-23` = le sha du lancement ; un écart : arrêt, rapport. `git merge-base --is-ancestor origin/main origin/assemblage/1.288.0-2026-12-23` doit réussir. Retire les arbres de la 1.287, déjà en ligne : `git worktree remove ../labo-codex-1.287.0-rapport` puis `git worktree remove ../labo-codex-1.287.0`, JAMAIS `--force` ; un refus (fichier modifié, commit local non poussé) : laisse l'arbre et dis-le. Note mémoire libre, secteur, heure ; attends que la charge retombe sous 8. Arbre à part : `git worktree add ../labo-codex-1.288.0 origin/assemblage/1.288.0-2026-12-23`, branche locale du même nom ; `npm ci` dans `tests/`. Mets de côté l'état du verdict de la 1.287 (`pw-morceaux` devient `pw-morceaux-1.287.0-8f95f0335`), sans l'effacer.

2. Vitest entier (depuis `tests/`), vert.

3. Verdict complet sous WebKit (`pas.sh` ; un demi-morceau coupé par le chien de garde se rejoue par la commande directe `node verdict-pas-a-pas.mjs <racine> jouer <morceau> 20 <a|b>`), sous `caffeinate -i`, une seule suite à la fois, AU PREMIER PLAN. Aucun commit sur la branche avant le jeton. Mémoire libre sous la garde : pousse le rapport depuis un arbre à part (le sommet jugé ne bouge pas), puis arrête-toi en le disant ; la reprise garde les demi-morceaux déjà jugés. Délégation : règle 18.
   POINTS D'ATTENTION :
   (a) Aucune note ne doit changer : un rouge sur une note, un niveau ou un dépistage est un arrêt, jamais un cas 2 (règle 18).
   (b) Le lot A éteint SOLO et RàI dans une installation vierge : un banc qui échoue parce qu'une carte du dépistage manque se compare à `main` et se lit avant de conclure ; ne règle pas la case dans le banc toi-même, arrête et rapporte.
   (c) `presences-lot-d-enregistrement:164` : intermittent signalé par le lot A (Chromium : 3 rouges sur 8 sur le lot, 1 sur 8 sur la base). S'il rougit ou passe au second essai, joue-le huit fois sur la branche et huit fois sur `main` (arbre témoin) et donne les deux comptes.
   (d) `je-regarde-evaluer` et `je-regarde-recevoir` : intermittents sous Chromium des deux côtés (lot B) ; un rouge se compare de la même façon.
   (e) Bancs neufs, jamais joués sous WebKit avant GitHub : `depistage-dans-suivi-1381`, `exercice-ordre-fixe-1281`, `navigateur-trop-ancien-2026-12-23`, `solo-rai-eteints-1118`. Dis leur résultat nommément.
   (f) Rouges connus : `echecsConnus` et `echecsIntermittents` de scripts/playwright-baseline.json (identique à `main`). Un autre rouge se rejoue sur `main` avant de conclure (rouge aussi sur main = base ou intermittent, règle 18 ; vert sur main = arrêt, rapport).

4. Rapport `plans de travail/RAPPORT-2026-12-23-assemblage-1.288.0.md` (ouverture, Vitest, verdict, chaque cas de délégation), poussé sur la branche d'assemblage. Seul ce rapport change après le jeton : aucun fichier servi, aucun banc.

5. ARRÊT. La mise en ligne se fait depuis le nuage, par le fil d'assemblage, après lecture du rapport et selon l'accord de Grégoire. Ne pousse RIEN sur `main`. Ne touche pas aux demandes de fusion. L'arbre `../labo-codex-1.288.0` se retire (`git worktree remove`, jamais `--force`) seulement après la mise en ligne.
```

## Lancement

Mise en ligne : OUI, si le verdict est vert. 23 déc. 2026, 20 h 22 (Toronto), Grégoire, carte du fil d'assemblage : « Oui, si tout est vert ». Un rouge inexpliqué arrête tout.

Nouvelles validées par Grégoire le 23 déc., 20 h 31.

## Restent hors du verdict (gestes de Grégoire)

- iPad : la barre de Suivi à sept onglets en portrait ; l'exercice d'étiquetage au doigt (la carte qui change de hauteur, « Voir la suite de l'exemple » dans le bandeau) ; une suppression de grille employée (la fenêtre de Luciole).
- Aucun vrai navigateur ancien n'a été essayé : le bandeau n'est jugé que par simulation.

## Balayage large, WebKit Linux sur GitHub (23 déc., indice, pas un verdict)

Passage 51481689422 sur 53b2da0c5 : 2 434 essais, 2 358 verts, 21 au second essai, 55 rouges, comparés au passage 51479068357 de `main` (1.287.0, 55 rouges aussi). Sept rouges absents de `main`, départagés dans le nuage :

- `lot-i-bis-anciens-fichiers-s-ouvrent` (.json et .zip) : 2 sur 2 sur la branche, 0 sur 2 sur `main`. **Vrai défaut du lot A, corrigé** (voir le contenu) ; vert ensuite.
- `vue-simple-modeles-actuels-epingles`, « Cumulative par niveaux » : 2 sur 2 contre 0 sur 2. Référence oubliée par le lot D (le lien « Guides pédagogiques ») ; reprise, vert ensuite. « Par spécifications » : rouge des deux côtés sous Linux (une largeur, 363,59 px contre 363,63).
- `codex-de-depart`, « Monter ton cours » et « Mettre tes données à l'abri » : 2 sur 2 des deux côtés (le rappel de copie de secours couvre le bouton).
- `parcours-je-regarde`, « Mettre ta classe en place » : 3 sur 3 des deux côtés.
- `nous-faisons-evaluer` 820 × 1180 : 1 sur 4 sur la branche, 2 sur 4 sur `main`.

Le premier verdict du Mac, lancé à 20 h 33 sur c983bdf8e, a été arrêté pour cette correction ; ses 8 demi-morceaux (aucun rouge hors base) ne valent pas pour le nouveau sommet. Mémoire libre à 85 % à l'arrêt, comme au départ : le second départ se fait sans nouveau redémarrage.
