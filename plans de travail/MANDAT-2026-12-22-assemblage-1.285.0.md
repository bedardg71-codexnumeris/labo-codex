# Mandat : verdict WebKit de la 1.285.0

Écrit le 22 déc. 2026 (Toronto) par le fil « Assembler la version 1.285.0 » (Opus). Réunion, release, Vitest et balayage WebKit Linux faits dans le nuage ; le Mac joue un balayage court, puis le verdict sous WebKit.

**Le verdict se joue AU PREMIER PLAN de la session, un demi-morceau à la fois, jamais en tâche de fond.** Un seul redémarrage du Mac, fait par Grégoire, avant l'étape 1 : le balayage large de la règle 17 est joué dans le nuage, pas sur le Mac.

```
Mandat : verdict WebKit de la 1.285.0. Session de Claude Code dans le dossier du dépôt, sur secteur, Chrome, Teams et Drift fermés, Mac redémarré. Règles 17 et 18 de `PROTOCOLE.md`. Aucun nom d'élève réel. Mémoire du Mac : 16 Go ; la garde de mémoire n'est jamais forcée. Tout se joue au premier plan (aucune commande en arrière-plan) : un demi-morceau, puis le suivant.

Contenu, réuni dans le nuage sur `assemblage/1.285.0-2026-12-22` (sommet : le sha donné au lancement), parti de `origin/main` = `cbc838bf6` (1.284.0, son relais et la PR 211, BACKLOG seul), dans cet ordre :
- PR 203 (3aee2fb) : l'écran et la carte « Captation » retirés, la carte « Listes » revient ; vue-de-captation.spec.js supprimé ;
- PR 204 (3f21d6d) : `persist()` n'est plus attendu (Firefox) à l'ouverture d'un codex et dans Annoter ;
- PR 205 (105b407) : un ancien tampon sans phrase lit celle du fourni du même nom (PDF de rétroaction) ;
- PR 206 (3fd0f76, puis le banc 07552ff) : « Par standards », règle cible par cible, cibles jumelées, relevé PDF et .zip ;
- PR 209 (bc61393, empilée sur la 206) : note provisoire au profil en « Par standards » ;
- PR 207 (f90fa28) : #1362, description de chaque niveau d'une échelle ;
- PR 208 (56aae49) : #1082 (5.214, 5.220), deux textes du PDF de rétroaction ;
- PR 210 (3f3736c) : skills fournis Pratique et Grille, version 3.
Conflits : balises d'index.html (jetons et commentaires) et une attente du banc accueil-epure (`demarrageTermine` gardé). Ne refais ni la réunion ni la release.

1. Ouverture : `node -v` (≥ 22.12, sinon arrêt et rapport). `git fetch` ; `origin/main` attendu `cbc838bf6` ; sommet de `origin/assemblage/1.285.0-2026-12-22` = le sha du lancement ; un écart : arrêt, rapport. `git merge-base --is-ancestor origin/main origin/assemblage/1.285.0-2026-12-22` doit réussir. Note mémoire libre, secteur, heure ; attends que la charge retombe sous 8. Arbre à part : `git worktree add ../labo-codex-1.285.0 origin/assemblage/1.285.0-2026-12-22`, branche locale du même nom ; `npm ci` dans `tests/`.

2. Vitest entier (depuis `tests/`), vert.

3. Balayage court sous WebKit, un à un, sous `caffeinate -i` : `releve-par-cible-2026-12-22`, `persist-en-attente-ne-retient-rien-2026-12-22`, `echelle-description-niveau-1362`, `bibliotheque-ia-2026-12-22`, `par-standards-*`, `standards-sans-portfolio-*`, `sentinelle-717-editeur-cibles`, `demo-par-standards-2026-11-22`, `modele-par-standards`, `comparateur-par-standards`, `accueil-epure-2026-11-07`, `ce-que-l-eleve-lit-703-705`, `dossier-912-synthese-sans-copie`, `tampons-observation-*`.
   POINTS D'ATTENTION :
   (a) PR 206 touche au CALCUL de la note en « Par standards » : un rouge sur une note, un niveau retenu ou une cible est un arrêt, jamais un cas 2 (règle 18).
   (b) `releve-par-cible` n'a tourné que sous Chromium et WebKit Linux : téléchargement du PDF et du .zip à voir ici pour la première fois sous WebKit macOS.
   (c) Rouges connus : `echecsConnus` et `echecsIntermittents` de scripts/playwright-baseline.json. Un autre rouge se rejoue sur `main` avant de conclure (rouge aussi sur main = base ou intermittent, règle 18 ; vert sur main = arrêt, rapport).
   (d) `parcours-5-monter-ton-cours` (« les sept étapes ») et les autres parcours qui passent par `mettreLeCadreEnPlace` (tests/integration/harness/classe-de-banc.js) rougissent par moments sous WebKit Linux, sur `main` aussi (« 3 sur 8 » au lieu de « 4 sur 8 »). Rouge au verdict : cinq fois de chaque côté, sans reprise, avant de conclure.
   Tout vert ou expliqué : ajoute le rapport et passe à l'étape 4 dans la même session, sans redémarrage. Rapport poussé AVANT le verdict, puis plus aucun commit jusqu'au jeton.

4. Verdict complet sous WebKit (`pas.sh` ; un demi-morceau coupé par le chien de garde se rejoue par la commande directe `node verdict-pas-a-pas.mjs <racine> jouer <morceau> 20 <a|b>`), sous `caffeinate -i`, une seule suite à la fois, AU PREMIER PLAN. Mémoire libre sous la garde : pousse le rapport et arrête-toi en le disant. Délégation : règle 18.

5. Rapport `plans de travail/RAPPORT-2026-12-22-assemblage-1.285.0.md` (ouverture, balayage, verdict, chaque cas de délégation), poussé sur la branche d'assemblage. Seul ce rapport change après le jeton : aucun fichier servi, aucun banc.

6. ARRÊT. La mise en ligne se fait depuis le nuage, par le fil d'assemblage, après lecture du rapport. Ne pousse RIEN sur `main`. Ne touche pas aux demandes de fusion. L'arbre `../labo-codex-1.285.0` se retire (`git worktree remove`, jamais `--force`) seulement après la mise en ligne.
```

## Lancement

Mise en ligne : OUI, si le verdict est vert. 22 déc. 2026, 14 h 45 (Toronto), Grégoire : « oui aux trois. lance l'assemblage, vert feu pour la mise en ligne ». Le feu vert est lu comme valant pour un verdict vert ; un rouge inexpliqué arrête tout.

Nouvelles validées (22 déc., 15 h 02). Mots du relevé lus par l’élève approuvés (15 h 11), dont « atteint ou dépassé au moins deux fois » (15 h 19). Aucun mot n’attend plus.

## Restent hors du verdict (gestes de Grégoire)

- Allure du PDF du relevé dans Aperçu et à l'impression ; où Safari range le .zip et s'il s'ouvre.
- Relevé (PDF et .zip) sur l'iPad ; phrase des tampons dans le PDF sur l'iPad, une fois la version en ligne. Jamais son codex dans un aperçu Netlify.
- Firefox réel : où paraît la demande de stockage, si elle revient à chaque visite.

## Balayage large, WebKit Linux sur GitHub (22 déc., indice, pas un verdict)

Passage 51155853091 sur 7c1c271aa : 2 347 essais, 2 269 verts, 19 au second essai, 59 rouges, comparés au passage 51145373661 de `main` (1.284.0). Douze rouges absents de celui de `main`, rejoués des deux côtés dans le nuage, sans reprise :
- rouges aussi sur `main` : `codex-de-depart` (2), `grilles-sous-criteres-condense`, `lot4-gabarit-algo-cartes`, `parcours-2-ma-classe` (3), `par-standards-lots-3-4` (la fenêtre d'une case, la fiche) ;
- `par-standards-lots-3-4`, la note provisoire au profil (essai neuf, PR 209) : même cause que ses voisins, le rappel de sauvegarde ouvert par-dessus le clic sur une machine lente. Banc corrigé (rappels éteints), aucun fichier servi changé ;
- `evaluation-lot-2026-11-27`, « Balance des blancs » : vert au rejeu ;
- `parcours-5-monter-ton-cours` : 3 rouges sur 4 sur la branche (GitHub compris), 1 sur 6 sur `main`, même échec (« 3 sur 8 ») à la même étape commune du harnais, la mise en place du Cadre. Aucun fichier des lots ne touche ce Cadre. Course du banc (inférence) ; voir (d).
