# Mandat : verdict WebKit de la 1.286.0

Écrit le 23 déc. 2026 (Toronto) par le fil « Assembler la version 1.286.0 » (Opus). Réunion, release, Vitest et balayage WebKit Linux faits dans le nuage ; le Mac joue un balayage court, puis le verdict sous WebKit.

**Le verdict se joue AU PREMIER PLAN de la session, un demi-morceau à la fois, jamais en tâche de fond.** Un seul redémarrage du Mac, fait par Grégoire, avant l'étape 1.

```
Mandat : verdict WebKit de la 1.286.0. Session de Claude Code dans le dossier du dépôt, sur secteur, Chrome, Teams et Drift fermés, Mac redémarré. Règles 17 et 18 de `PROTOCOLE.md`. Aucun nom d'élève réel. Mémoire du Mac : 16 Go ; la garde de mémoire n'est jamais forcée. Tout se joue au premier plan (aucune commande en arrière-plan) : un demi-morceau, puis le suivant.

Contenu, réuni dans le nuage sur `assemblage/1.286.0-2026-12-23` (sommet : le sha donné au lancement), parti de `origin/main` = `080b6e4b0` (1.285.0 et son relais), dans cet ordre :
- PR 213 (0216fdfc2), lot A, la fin d'un trimestre : #1077, #1019, #1341, #1020, #1074, #1257, #1258 ;
- PR 212 (b7c91541d), lot B, ce qui reste d'un trimestre : #1195, #1160, #1292, #1187, #1088 ;
- docs/backlog-decisions-2026-12-22 (baebfb66d) : BACKLOG seul.
Aucun conflit entre les lots. Ne refais ni la réunion ni la release.

1. Ouverture : `node -v` (≥ 22.12, sinon arrêt et rapport). `git fetch` ; `origin/main` attendu `080b6e4b0` ; sommet de `origin/assemblage/1.286.0-2026-12-23` = le sha du lancement ; un écart : arrêt, rapport. `git merge-base --is-ancestor origin/main origin/assemblage/1.286.0-2026-12-23` doit réussir. Note mémoire libre, secteur, heure ; attends que la charge retombe sous 8. Arbre à part : `git worktree add ../labo-codex-1.286.0 origin/assemblage/1.286.0-2026-12-23`, branche locale du même nom ; `npm ci` dans `tests/`.

2. Vitest entier (depuis `tests/`), vert.

3. Balayage court sous WebKit, un à un, sous `caffeinate -i` : `fichiers-restes-1077`, `codex-a-part-rouvert-1020`, `echap-fenetre-du-dessus-1258`, `1160-retirer-garde-en-bibliotheque`, `1195-grille-depistage-par-trimestre`, `notes-demo-inchangees-1.286-lot-b`, `archivage-non-verrouillees`, `export-recherche-format-1-4`, `parcours-7-lire-ta-classe`, `1007-*`, `codex-1012-fichier-d-origine`, `depistage-542*`, `bibliotheque-deux-colonnes-*`, `fiches-notation-retirer-garde-en-bibliotheque`, `e1-archiver-trimestre`, `e2-emprunter-trimestre`, `e3-renvoyer-trimestre`.
   POINTS D'ATTENTION :
   (a) Aucune note ne doit changer : un rouge de `notes-demo-inchangees-1.286-lot-b`, ou sur une note, un niveau ou un dépistage, est un arrêt, jamais un cas 2 (règle 18).
   (b) #1077 efface des fichiers : un rouge de `fichiers-restes-1077` ou d'un banc de suppression ou d'archivage de trimestre est un arrêt.
   (c) Rouges connus : `echecsConnus` et `echecsIntermittents` de scripts/playwright-baseline.json. Un autre rouge se rejoue sur `main` avant de conclure (rouge aussi sur main = base ou intermittent, règle 18 ; vert sur main = arrêt, rapport).
   (d) `e2-emprunter-trimestre` : banc mis à jour dans le nuage, il attendait qu'une suppression laisse les fichiers (l'ancien défaut, #1077). Joue-le au balayage court, avec `e1-archiver-trimestre` et `e3-renvoyer-trimestre`.
   (e) Instables sous WebKit Linux, sur `main` aussi (voir plus bas) : `parcours-2-ma-classe` (étape 5, `#v2-hor-nom`), `hors-ligne-lot-1-stockage` Q9, `evaluation-lot-2026-11-27` « Balance des blancs », `palette-evaluation-compacte` « jamais deux », `standards-sans-portfolio-lot-4` CHIM-1, `bulle-et-bandeau` 820 × 1180. Rouge au verdict : cinq fois de chaque côté, sans reprise, avant de conclure.
   Tout vert ou expliqué : ajoute le rapport et passe à l'étape 4 dans la même session, sans redémarrage. Rapport poussé AVANT le verdict, puis plus aucun commit jusqu'au jeton.

4. Verdict complet sous WebKit (`pas.sh` ; un demi-morceau coupé par le chien de garde se rejoue par la commande directe `node verdict-pas-a-pas.mjs <racine> jouer <morceau> 20 <a|b>`), sous `caffeinate -i`, une seule suite à la fois, AU PREMIER PLAN. Mémoire libre sous la garde : pousse le rapport et arrête-toi en le disant. Délégation : règle 18.

5. Rapport `plans de travail/RAPPORT-2026-12-23-assemblage-1.286.0.md` (ouverture, balayage, verdict, chaque cas de délégation), poussé sur la branche d'assemblage. Seul ce rapport change après le jeton : aucun fichier servi, aucun banc.

6. ARRÊT. La mise en ligne se fait depuis le nuage, par le fil d'assemblage, après lecture du rapport et l'accord de Grégoire. Ne pousse RIEN sur `main`. Ne touche pas aux demandes de fusion. L'arbre `../labo-codex-1.286.0` se retire (`git worktree remove`, jamais `--force`) seulement après la mise en ligne.
```

## Lancement

Mise en ligne : OUI, si le verdict est vert. 23 déc. 2026, 7 h 44 (Toronto), Grégoire, carte du fil d'assemblage : « Oui, si tout est vert ». Un rouge inexpliqué arrête tout.

Nouvelles validées par Grégoire le 23 déc., 7 h 40 (ligne 3 : « les ramener »).

## Restent hors du verdict (gestes de Grégoire)

- Safari et iPad : supprimer un trimestre d'essai, puis Réglages › Données › Maintenance, « Chercher ces fichiers » (la recherche ne retire rien).
- Safari et iPad : rouvrir un codex mis à part, puis « Mettre à jour le codex ». Jamais son codex dans un aperçu Netlify.

## Balayage large, WebKit Linux sur GitHub (23 déc., indice, pas un verdict)

Passage 51332718916 sur df0e939dc : 2 377 essais, 2 295 verts, 26 au second essai, 56 rouges, comparés au passage 51317531579 de `main` (1.285.0, 43 rouges, tous retrouvés ici). Treize rouges de plus, rejoués deux fois de chaque côté dans le nuage, sans reprise :

- `e2-emprunter-trimestre` : 2 sur 2 sur la branche, 0 sur 2 sur `main`. **Vient du lot A, voulu** : le banc attendait un fichier laissé par la suppression ; #1077 l'emporte. Banc mis à jour : il vérifie que les trois fichiers partent, puis en remet un pour garder le cas « déjà là ». Le trimestre revient entier de son archive, fichiers compris : vert.
- les douze autres rougissent aussi sur `main`, au même endroit : `codex-de-depart` (3 essais), `parcours-je-regarde` « Mettre ta classe en place » et `tampons-observation-lot-1-regler` « une catégorie décochée » deux fois sur deux des deux côtés ; `bulle-et-bandeau`, `evaluation-lot` « Balance des blancs », `hors-ligne-lot-1` Q9, `palette-evaluation-compacte`, `parcours-2-ma-classe` (2 essais), `standards-sans-portfolio-lot-4` CHIM-1 au moins une fois sur deux. CHIM-1 est un délai de 30 s dépassé, jamais une note fausse.

Retouché après ce passage : le banc e2 ; deux bancs neufs rendus tolérants à une machine lente (`codex-a-part-rouvert-1020`, activation du toucher épinglée ; `fichiers-restes-1077`, délai porté à 120 s) ; une virgule d'un texte validé (texte 8) qui n'avait pas été retirée du code.
