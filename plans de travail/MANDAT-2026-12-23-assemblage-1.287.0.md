# Mandat : verdict WebKit de la 1.287.0

Écrit le 23 déc. 2026 (Toronto) par le fil « Assembler la version 1.287.0 » (Opus). Réunion, release, Vitest et balayage WebKit Linux faits dans le nuage ; le Mac joue un balayage court, puis le verdict sous WebKit.

**Le verdict se joue AU PREMIER PLAN de la session, un demi-morceau à la fois, jamais en tâche de fond.** Deux redémarrages du Mac sont à prévoir, faits par Grégoire : avant l'étape 1, puis au moment où la garde de mémoire arrête la suite.

```
Mandat : verdict WebKit de la 1.287.0. Session de Claude Code dans le dossier du dépôt, sur secteur, Chrome, Teams et Drift fermés, Mac redémarré. Règles 17 et 18 de `PROTOCOLE.md`. Aucun nom d'élève réel. Mémoire du Mac : 16 Go ; la garde de mémoire n'est jamais forcée. Tout se joue au premier plan (aucune commande en arrière-plan) : un demi-morceau, puis le suivant.

Contenu, réuni dans le nuage sur `assemblage/1.287.0-2026-12-23` (sommet : le sha donné au lancement), parti de `origin/main` = `31e955eb9` (1.286.0 et son relais), dans cet ordre :
- docs/backlog-relecture-2026-12-23 (4431ceb8f) : BACKLOG seul ;
- PR 214 (b7ac1eea0) #1375, PR 215 (4108b5558) #1376, PR 217 (64985a6a2) #1377 : le Stylo ;
- PR 216 (fc0399bc7) #1064 : la note après une reprise retirée ;
- PR 218 (fdc1dc546) #1084, 7.92 : les rencontres d'un service au calendrier ;
- PR 219 (c0c0379f7) puis PR 221 (c2185fb21), #1259 et #1261 : critère relié à un objectif, bilan d'une intervention ;
- PR 220 (869cf690c) #1237 et #1378 : Animation, Modélisation et Rythme changent d'onglet ;
- PR 222 (0d7b10ace) #1367 : la phrase du minimum ;
- #1380, corrigé à l'assemblage (accord de Grégoire, carte, 14 h 57) : dans la Modélisation, on écrit sur le document.
Conflits : BACKLOG.md (les deux côtés gardés) et deux jetons `?v=` d'index.html. Ne refais ni la réunion ni la release.

1. Ouverture : `node -v` (≥ 22.12, sinon arrêt et rapport). `git fetch` ; `origin/main` attendu `31e955eb9` ; sommet de `origin/assemblage/1.287.0-2026-12-23` = le sha du lancement ; un écart : arrêt, rapport. `git merge-base --is-ancestor origin/main origin/assemblage/1.287.0-2026-12-23` doit réussir. Retire les deux arbres de la 1.286, déjà en ligne : `git worktree remove ../labo-codex-1.286.0-temoin-main` puis `git worktree remove ../labo-codex-1.286.0`, JAMAIS `--force` ; un refus (fichier modifié, commit local non poussé) : laisse l'arbre et dis-le. Le témoin a `node_modules` en lien : retire le lien seul (`rm tests/node_modules`, sans barre oblique) s'il bloque. Note mémoire libre, secteur, heure ; attends que la charge retombe sous 8. Arbre à part : `git worktree add ../labo-codex-1.287.0 origin/assemblage/1.287.0-2026-12-23`, branche locale du même nom ; `npm ci` dans `tests/`.

2. Vitest entier (depuis `tests/`), vert.

3. Balayage court sous WebKit, un à un, sous `caffeinate -i` : `annotation-epaisseur-trait-pose-1375`, `annotation-trait-net-et-lisse`, `annotation-mots-au-stylo-1377`, `annotation-formes-fermees-polygone`, `barre-outils-compacte`, `reprise-retiree-verrou-originale-1064`, `rencontres-au-calendrier-1084`, `objectifs-des-criteres-1259`, `ecrans-et-bilan-1259-1261`, `materiel-devis`, `navigation-animation-rythme-1237`, `modelisation-annoter-le-document-1380`, `animation-equipes-1039`, `pages-sans-doublons-2026-11-07`, `pages-sans-emboitement-2026-11-07`, `en-tete-epure-2026-11-07`, `aide-lot-2d-1152`, `tableau-de-notation-1`, `je-regarde-lire-ta-classe-2026-11-22`, `parcours-7-lire-ta-classe`, `depistage-542*`, `solo-suit-le-reglage-1117`, `notes-demo-inchangees-1.286-lot-b`.
   POINTS D'ATTENTION :
   (a) Aucune note ne doit changer, sauf celle que #1064 rétablit : un rouge de `notes-demo-inchangees-1.286-lot-b`, de `reprise-retiree-verrou-originale-1064`, ou sur une note, un niveau ou un dépistage, est un arrêt, jamais un cas 2 (règle 18).
   (b) Stylo : les canevas d'Annoter sont plus fins (jusqu'à 8 millions de pixels chacun). Note la mémoire libre avant et après ces trois bancs ; une page fermée ou un plantage de WebKit y est un arrêt.
   (c) `navigation-animation-rythme-1237` ouvre un vrai document dans la Modélisation sur le Mac (branche sautée sous WebKit Linux) : jamais jouée sous WebKit avant ici.
   (d) `je-regarde-lire-ta-classe-2026-11-22`, essai B (deux tailles) : rouge connu (famille A), rouge aussi sur `main` sous WebKit Linux ; il ne vient pas du lot A.
   (e) Rouges connus : `echecsConnus` et `echecsIntermittents` de scripts/playwright-baseline.json. Un autre rouge se rejoue sur `main` avant de conclure (rouge aussi sur main = base ou intermittent, règle 18 ; vert sur main = arrêt, rapport).
   Tout vert ou expliqué : ajoute le rapport et passe à l'étape 4 dans la même session, sans redémarrage. Rapport poussé AVANT le verdict, puis plus aucun commit jusqu'au jeton.

4. Verdict complet sous WebKit (`pas.sh` ; un demi-morceau coupé par le chien de garde se rejoue par la commande directe `node verdict-pas-a-pas.mjs <racine> jouer <morceau> 20 <a|b>`), sous `caffeinate -i`, une seule suite à la fois, AU PREMIER PLAN. Mémoire libre sous la garde : pousse le rapport depuis un arbre à part (le sommet jugé ne bouge pas), puis arrête-toi en le disant ; la reprise garde les demi-morceaux déjà jugés. Délégation : règle 18.

5. Rapport `plans de travail/RAPPORT-2026-12-23-assemblage-1.287.0.md` (ouverture, balayage, verdict, chaque cas de délégation), poussé sur la branche d'assemblage. Seul ce rapport change après le jeton : aucun fichier servi, aucun banc.

6. ARRÊT. La mise en ligne se fait depuis le nuage, par le fil d'assemblage, après lecture du rapport et selon l'accord de Grégoire. Ne pousse RIEN sur `main`. Ne touche pas aux demandes de fusion. L'arbre `../labo-codex-1.287.0` se retire (`git worktree remove`, jamais `--force`) seulement après la mise en ligne.
```

## Lancement

Mise en ligne : OUI, si le verdict est vert. 23 déc. 2026, 14 h 57 (Toronto), Grégoire, carte du fil d'assemblage : « Oui, si tout est vert ». Un rouge inexpliqué arrête tout.

Nouvelles validées par Grégoire le 23 déc., 14 h 46 ; phrase de la Modélisation à 14 h 57.

## Restent hors du verdict (gestes de Grégoire)

- iPad, Pencil, dans Annoter : écrire un mot, le toucher avec Sélection ; changer d'outil et vérifier que le trait garde son épaisseur ; « Optimiser l'espace » sur une production de plusieurs pages (mémoire de Safari non mesurée).
- Labo › Animation › Modélisation : ouvrir un document et écrire dessus.
- Un service : Cadre › Calendrier, toucher un jour de rencontre.

## Balayage large, WebKit Linux sur GitHub (23 déc., indice, pas un verdict)

Passage 51422582494 sur 26e43a64c (avant #1380) : 2 416 essais, 2 341 verts, 22 au second essai, 53 rouges, comparés au passage 51332718916 (1.286.0, 56 rouges). Cinq rouges de plus, rejoués deux fois de chaque côté dans le nuage, sans reprise :

- `solo-suit-le-reglage-1117`, « grille toute Aucun » : 2 sur 2 sur la branche, 0 sur `main`. **Vient du lot B, voulu** : le sous-titre du tableau de bord nomme l'objectif à la place des deux critères qui l'évaluent. Banc mis à jour, vert.
- `temoin-enregistrement-lot-b`, 768 px clair : avertissement « ResizeObserver loop », aucun bouton masqué. Quatre cas joués cinq fois : 9 rouges sur 20 sur la branche, 7 sur 20 sur `main`. Même instabilité des deux côtés.
- `photographier-une-copie`, « sans partage de fichier » : 2 sur 2 des deux côtés.
- `parcours-5-monter-ton-cours` (1180) : 0 sur 2 sur la branche, 1 sur 2 sur `main` ; `perspective-coins` A1 : vert deux fois des deux côtés.

Après ce passage : #1380 (deux sélecteurs de `styles.css`, un banc neuf) et le banc ci-dessus.
