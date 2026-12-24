# Mandat : verdict WebKit de la 1.290.0

Écrit le 24 déc. 2026 (Toronto) par le fil « Assembler la version 1.290.0 » (Opus). Réunion, release et Vitest faits dans le nuage ; balayage WebKit Linux joué par GitHub et départagé AVANT ce verdict. Le Mac joue le verdict sous WebKit, TOUT DE SUITE après son redémarrage par Grégoire, sans balayage court.

```
Mandat : verdict WebKit de la 1.290.0. Session de Claude Code dans le dossier du dépôt, sur secteur, Chrome, Teams et Drift fermés, Mac redémarré. Règles 17 et 18 de `PROTOCOLE.md`. Aucun nom d'élève réel. Mémoire du Mac : 16 Go ; la garde de mémoire n'est jamais forcée. Tout se joue au premier plan (aucune commande en arrière-plan) : un demi-morceau, puis le suivant.

Contenu, réuni dans le nuage sur `assemblage/1.290.0-2026-12-24` (sommet : le sha donné au lancement), parti de `origin/main` = `9ab049341` (1.289.0 et son relais), dans cet ordre, sans aucun conflit :
- PR 229 (ed6fdecc4) #1343 : corriger, retirer et reprendre une séance d'un dossier d'aide ;
- PR 235 (4f83db7a1) #1343 : réunir deux codex dossier par dossier, garder les dossiers d'un service ;
- PR 236 (41589b57d) #1379 : le mois des séances ;
- PR 237 (4a13a7602) #1286 : l'Aperçu de Préparer annonce ce que l'import garde.
Ajouté à l'assemblage : le banc `dossiers-d-aide-1-290-reunir` (le lot B à l'écran). Ne refais ni la réunion ni la release.

1. Ouverture : `node -v` (≥ 22.12, sinon arrêt et rapport). `git fetch` ; `origin/main` attendu `9ab049341` ; sommet de `origin/assemblage/1.290.0-2026-12-24` = le sha du lancement ; un écart : arrêt, rapport. `git merge-base --is-ancestor origin/main origin/assemblage/1.290.0-2026-12-24` doit réussir. Retire l'arbre de la 1.289, déjà en ligne : `git worktree remove ../labo-codex-1.289.0`, JAMAIS `--force` ; un refus ou une absence : laisse et dis-le. Note mémoire libre, secteur, heure ; attends que la charge retombe sous 8. Arbre à part : `git worktree add ../labo-codex-1.290.0 origin/assemblage/1.290.0-2026-12-24`, branche locale du même nom ; `npm ci` dans `tests/`. Mets de côté l'état du verdict de la 1.289 (`pw-morceaux` devient `pw-morceaux-1.289.0-37d526d01`), sans l'effacer.

2. Vitest entier (depuis `tests/`), vert.

3. Verdict complet sous WebKit (`pas.sh` ; un demi-morceau coupé par le chien de garde se rejoue par la commande directe `node verdict-pas-a-pas.mjs <racine> jouer <morceau> 20 <a|b>`), sous `caffeinate -i`, une seule suite à la fois, AU PREMIER PLAN. Aucun commit sur la branche avant le jeton. Mémoire libre sous la garde : pousse le rapport depuis un arbre à part (le sommet jugé ne bouge pas), puis arrête-toi en le disant ; la reprise garde les demi-morceaux déjà jugés. Délégation : règle 18.
   POINTS D'ATTENTION :
   (a) Aucune note ne doit changer sans geste : un rouge sur une note, un niveau ou un dépistage est un arrêt, jamais un cas 2 (règle 18).
   (b) Bancs neufs, à nommer dans le rapport : `dossiers-d-aide-1-290`, `dossiers-d-aide-1-290-reunir`, `1286-apercu-dit-ce-qui-est-garde`.
   (c) Bancs voisins des lots : tous les `ortho-*`, `centre-d-aide-*`, `anonymisation-vue-ortho-bascule`, `rencontres-au-calendrier-1084`, `codex-1182-*`, `codex-1183-*`, `codex-1186-*`, `editeur-pages-definition`. Un rouge ici est un défaut du lot tant que `main` ne dit pas le contraire.
   (d) `presences-lot-d-enregistrement:126` : rouge 8 fois sur 8 joué seul, sur la 1.287.0 comme sur la 1.288.0, vert au rejeu dans la suite ; ne le remesure pas s'il passe au second essai.
   (e) `je-regarde-commentaires-2026-11-22` (B) : intermittent sous Chromium des deux côtés.
   (f) Rouges connus : `echecsConnus` et `echecsIntermittents` de scripts/playwright-baseline.json (identique à `main`). Un autre rouge se rejoue sur `main` avant de conclure (rouge aussi sur main = base ou intermittent, règle 18 ; vert sur main = arrêt, rapport).

4. Rapport `plans de travail/RAPPORT-2026-12-24-assemblage-1.290.0.md` (ouverture, Vitest, verdict, chaque cas de délégation), poussé sur la branche d'assemblage. Seul ce rapport change après le jeton : aucun fichier servi, aucun banc.

5. ARRÊT. La mise en ligne se fait depuis le nuage, par le fil d'assemblage, après lecture du rapport et selon l'accord de Grégoire. Ne pousse RIEN sur `main`. Ne touche pas aux demandes de fusion. L'arbre `../labo-codex-1.290.0` se retire (`git worktree remove`, jamais `--force`) seulement après la mise en ligne.
```

## Reprise, 24 déc., après la correction de #1286 : ce qui change au mandat

Premier passage sur 6c1c0e4fc : un seul rouge neuf, `1286-apercu-dit-ce-qui-est-garde` (poids annoncé trop bas dans Safari). Corrigé (171c9a841) : `OCTETS_PAR_PIXEL` et `octetsParPixelIci` dans js/travaux-ui.js, tolérances du banc resserrées (0,75 à 1,3). Le verdict repart de zéro sur le sommet donné au lancement.

- Étape 1 : garde `../labo-codex-1.290.0` ; avance sa branche locale au nouveau sommet par `git merge --ff-only` (jamais de reset ; un refus : arrêt, rapport). `npm ci` seulement si tests/package-lock.json a changé. L'état des 40 demi-morceaux de 6c1c0e4fc se met de côté (`pw-morceaux-1.290.0-6c1c0e4fc`), sans l'effacer : aucun n'est réemployé.
- Avant le verdict : le banc `1286-apercu-dit-ce-qui-est-garde` seul. Rouge : arrêt immédiat, avec les octets gardés et annoncés.
- Étapes 2 à 5 : inchangées. Le rapport existant se complète.

## Lancement

Mise en ligne : OUI, si le verdict est vert. Grégoire, 24 déc. 2026, 6 h 56 (Toronto) : « J’approuve d’avance les mises en ligne jusqu’à 1.299 quand safari est vert ». Un rouge inexpliqué arrête tout.

Suppositions et textes des quatre lots validés par Grégoire le 23 déc. (18 h 03 et 18 h 06). Nouvelles validées par Grégoire le 24 déc., 7 h 40.

## Vu à l'assemblage, code d'avant, pas corrigé

- Fenêtre de fusion : une rangée « metadata », « snapshots_GC_… » paraît quand les deux appareils ont chacun créé les captures hebdomadaires vides d'un même groupe ; elle demande un choix sans portée.
- Refus de supprimer un cours : sans code de cours (un service), le titre montre l'identifiant interne, et le texte dit « dis-le-moi en session ».

## Balayage large, WebKit Linux sur GitHub (24 déc., indice, pas un verdict)

Passage 51583040208 sur 13c24a971 : 2 448 essais, 2 375 verts, 21 au second essai, 52 rouges, comparés au passage 51581362388 de `main` (1.289.0 : 2 444 essais, 46 rouges). Neuf rouges absents de la liste de `main`, départagés AVANT le verdict en les rejouant dans le nuage sur la branche et sur `main` (1.289.0), sans second essai. Les neuf rougissent aussi sur `main`, à la même cause ; aucun n'est propre à la 1.290.0 :

- `codex-de-depart` (« Monter ton cours », « Recevoir les productions »), `hors-ligne-lot-1-stockage-et-copies-depuis` (Q9), `standards-sans-portfolio-lot-4` (CHIM-1) : le rappel de copie de secours (`#overlay-backup-reminder`) couvre le bouton. Q9 passe parfois, des deux côtés ; la cause de CHIM-1 est lue sur GitHub, son échec sur `main` est à la même ligne.
- `tampons-observation-lot-1-regler` (deux essais) : délai de 30 s dépassé.
- `parcours-je-regarde` (« Mettre ta classe en place ») : trop peu de positions relevées pendant le défilement.
- `annotation-formes-fermees-polygone:130` et `planif-modele-ia-963:85` : même assertion rouge des deux côtés.

Joués à part dans le nuage (WebKit Linux) : les trois bancs neufs, 6 essais verts.
