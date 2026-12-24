# Mandat : verdict WebKit de la 1.289.0

Écrit le 24 déc. 2026 (Toronto) par le fil « Assembler la version 1.289.0 » (Opus). Réunion, release et Vitest faits dans le nuage ; balayage WebKit Linux joué par GitHub et départagé AVANT ce verdict (leçon de la 1.288.0). Le Mac joue le verdict sous WebKit, TOUT DE SUITE après son redémarrage par Grégoire, sans balayage court.

```
Mandat : verdict WebKit de la 1.289.0. Session de Claude Code dans le dossier du dépôt, sur secteur, Chrome, Teams et Drift fermés, Mac redémarré. Règles 17 et 18 de `PROTOCOLE.md`. Aucun nom d'élève réel. Mémoire du Mac : 16 Go ; la garde de mémoire n'est jamais forcée. Tout se joue au premier plan (aucune commande en arrière-plan) : un demi-morceau, puis le suivant.

Contenu, réuni dans le nuage sur `assemblage/1.289.0-2026-12-24` (sommet : le sha donné au lancement), parti de `origin/main` = `c717eb5b8` (1.288.0 et son relais), dans cet ordre :
- PR 228 (5ccaa5f9b) #1096 : les descripteurs d'une grille suivent leur échelle à l'import ;
- PR 240 (d2c0315b2) #1080, #1081 : treize écarts du matériel ;
- PR 242 (f477c4bf6) #1080 (3.114), #1081 (4.45) : les notes d'une échelle corrigée ;
- PR 252 (ebb877b2e) #1383 : le diagnostic n'est plus gardé, ce qui était enregistré est effacé ;
- PR 259 (5929fec43) #1382 : la Modélisation reçoit la barre d'Annoter.
Conflits : BACKLOG.md (#1080 et #1081, les deux ajouts gardés) ; une ligne de script d'index.html. Ne refais ni la réunion ni la release.

1. Ouverture : `node -v` (≥ 22.12, sinon arrêt et rapport). `git fetch` ; `origin/main` attendu `c717eb5b8` ; sommet de `origin/assemblage/1.289.0-2026-12-24` = le sha du lancement ; un écart : arrêt, rapport. `git merge-base --is-ancestor origin/main origin/assemblage/1.289.0-2026-12-24` doit réussir. Retire les arbres de la 1.288, déjà en ligne : `git worktree remove ../labo-codex-1.288.0-temoin-main` puis `git worktree remove ../labo-codex-1.288.0`, JAMAIS `--force` ; un refus : laisse l'arbre et dis-le. Note mémoire libre, secteur, heure ; attends que la charge retombe sous 8. Arbre à part : `git worktree add ../labo-codex-1.289.0 origin/assemblage/1.289.0-2026-12-24`, branche locale du même nom ; `npm ci` dans `tests/`. Mets de côté l'état du verdict de la 1.288 (`pw-morceaux` devient `pw-morceaux-1.288.0-70183a090`), sans l'effacer.

2. Vitest entier (depuis `tests/`), vert.

3. Verdict complet sous WebKit (`pas.sh` ; un demi-morceau coupé par le chien de garde se rejoue par la commande directe `node verdict-pas-a-pas.mjs <racine> jouer <morceau> 20 <a|b>`), sous `caffeinate -i`, une seule suite à la fois, AU PREMIER PLAN. Aucun commit sur la branche avant le jeton. Mémoire libre sous la garde : pousse le rapport depuis un arbre à part (le sommet jugé ne bouge pas), puis arrête-toi en le disant ; la reprise garde les demi-morceaux déjà jugés. Délégation : règle 18.
   POINTS D'ATTENTION :
   (a) Aucune note ne doit changer sans geste : un rouge sur une note, un niveau ou un dépistage est un arrêt, jamais un cas 2 (règle 18).
   (b) Bancs neufs, à nommer dans le rapport : `modelisation-jumelle-d-annoter`, `notes-echelle-corrigee-1080`.
   (c) Bancs changés avec la barre partagée (PR 259) : `annotation-ligne-poignees-apres-trace-943`, `annotation-texte-clic-edite-889`, `annotation-texte-zone-entiere-1210`, `deux-barres-annoter`, `palette-redim-poignee-773`, `palettes-drag-rendu`, `source-unique-codes`. Un rouge ici est un défaut du lot tant que `main` ne dit pas le contraire.
   (d) `presences-lot-d-enregistrement:126` : rouge 8 fois sur 8 joué seul, sur la 1.287.0 comme sur la 1.288.0, vert au rejeu dans la suite ; ne le remesure pas s'il passe au second essai.
   (e) `je-regarde-commentaires-2026-11-22` (B) : intermittent sous Chromium des deux côtés.
   (f) Rouges connus : `echecsConnus` et `echecsIntermittents` de scripts/playwright-baseline.json (identique à `main`). Un autre rouge se rejoue sur `main` avant de conclure (rouge aussi sur main = base ou intermittent, règle 18 ; vert sur main = arrêt, rapport).

4. Rapport `plans de travail/RAPPORT-2026-12-24-assemblage-1.289.0.md` (ouverture, Vitest, verdict, chaque cas de délégation), poussé sur la branche d'assemblage. Seul ce rapport change après le jeton : aucun fichier servi, aucun banc.

5. ARRÊT. La mise en ligne se fait depuis le nuage, par le fil d'assemblage, après lecture du rapport et selon l'accord de Grégoire. Ne pousse RIEN sur `main`. Ne touche pas aux demandes de fusion. L'arbre `../labo-codex-1.289.0` se retire (`git worktree remove`, jamais `--force`) seulement après la mise en ligne.
```

## Lancement

Mise en ligne : OUI, si le verdict est vert. 24 déc. 2026, 3 h 45 (Toronto), Grégoire, carte du fil d'assemblage : « Oui, si tout est vert ». Un rouge inexpliqué arrête tout.

Nouvelles, mots et suppositions de la PR 259 validés par Grégoire le 24 déc., 3 h 48.

## Restent hors du verdict (gestes de Grégoire)

- iPad, Pencil : dans Labo › Animation › Modélisation, ouvrir un document, écrire, poser un tampon et un code, changer le fond.
- Une échelle corrigée sur une vraie classe : lire la liste avant de cocher quoi que ce soit.

## Balayage large, WebKit Linux sur GitHub (24 déc., indice, pas un verdict)

Passage 51518918997 sur 179dcf118 : 2 444 essais, 2 376 verts, 19 au second essai, 49 rouges, comparés au passage 51517704189 de `main` (1.288.0 : 2 434 essais, 48 rouges). Cinq rouges absents de la liste de `main`, départagés AVANT le verdict ; aucun n'est propre à la 1.289.0 :

- `parcours-4-recevoir-et-rendre`, voie sans fichier (1180 px) : deux échecs sur GitHub à la ligne 366 (menu de niveau « not visible ») ; le passage de `main` a le MÊME échec, à la même ligne, sauvé par son second essai. Rejoué dans le nuage : 5 verts sur 6 sur la branche, 2 sur 3 sur `main`, les rouges tombant dans la mise en place du banc.
- `parcours-5-monter-ton-cours`, « les sept étapes » : 1 rouge sur 2 des deux côtés, même contour absent.
- `tampons-observation-lot-1-regler` (deux essais) : 3 rouges sur 3 chacun, des deux côtés, délai de 30 s dépassé sous Linux.
- `codex-de-depart`, « Monter ton cours » : rouge des deux côtés (le rappel de copie de secours couvre le bouton ; déjà mesuré pour la 1.288.0).

Joués à part dans le nuage (WebKit Linux) : les onze bancs neufs ou changés par les lots, 53 essais verts.
