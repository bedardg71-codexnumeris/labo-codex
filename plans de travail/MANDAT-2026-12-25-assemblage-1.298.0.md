# Mandat : verdict WebKit de la 1.298.0 (versions 1.297 et 1.298 ensemble)

Écrit le 25 déc. 2026 (Toronto) par le fil « Assembler les versions 1.297 et 1.298 » (Opus). Réunion, release et Vitest faits dans le nuage. Un seul numéro sort, 1.298.0 : il n'y a pas de 1.297.0.

La 1.296.0 est en ligne depuis le 25 déc., 19 h 08 (`main` = `1a86dd6e`) ; `main` est jointe et la release refaite (build 1226-0018).

**Second lancement.** Le premier verdict (sommet `3edcd87e`) s'est arrêté à 8 demi-morceaux sur 40 : `je-regarde-cours-2026-11-19:158` rouge et propre à la version (« Leçon » sous le bord de la palette « Nœuds »), puis mémoire sous la garde. Corrigé dans `js/parcours-moteur.js` et `js/parcours-cours.js` : le guide fait défiler la palette et l'Inspecteur jusqu'à ce qu'il faut toucher. Le verdict repart de zéro. Rapport du premier : `RAPPORT-2026-12-25-assemblage-1.298.0-premier-verdict.md`. Les deux sha (sommet, `origin/main`) se donnent au lancement.

**Troisième lancement (26 déc.).** Le second verdict (sommet `35727848e`) est allé au bout, 40 demi-morceaux sur 40, avec un seul rouge neuf : `vue-simple-modeles-actuels-epingles:116`, la largeur de la colonne des noms, 1,4 px de moins par l'effet voulu de l'échelle des tailles. Règle 18, cas 2 : la référence est reprise, aucun fichier servi ne change (rapport du second verdict, « Suite donnée »). Le verdict repart de zéro sur le nouveau sommet ; cet essai doit y être vert. La garde de mémoire tombera sans doute vers 4b ou 5b (`je-regarde-lire-ta-classe`, 2 Go) : l'arrêt est alors normal, les demi-morceaux jugés restent, et la reprise suit un redémarrage du Mac.

```
Mandat : verdict WebKit de la 1.298.0. Session de Claude Code dans le dossier du dépôt, sur secteur. Règles 17 et 18 de `PROTOCOLE.md`. Aucun nom d'élève réel. Mémoire du Mac : 16 Go ; la garde de mémoire n'est jamais forcée. Tout se joue au premier plan : un demi-morceau, puis le suivant.

Contenu, sur `assemblage/1.298.0-2026-12-25` (sommet : le sha donné au lancement), parti de `origin/main` (le sha donné au lancement : 1.296.0 en ligne). Demandes 281, 283, 284 (contrastes, noms des champs), 287 à 293 et 295 (échelle des tailles, hauteur des contrôles), 305 (calcul de la note au bilan d'une page), 306 (Modélisation en plein écran, bouton « + Ouvrir ») et 307 (« Clore » sur un trimestre devenu actif). Ne refais ni la réunion ni la release.

1. Ouverture : `node -v` (≥ 22.12, sinon arrêt et rapport). `git fetch` ; `origin/main` et le sommet de la branche = les sha du lancement ; `git merge-base --is-ancestor origin/main` ce sommet ; un écart : arrêt, rapport. Aucune autre vérification en cours (processus playwright, vitest) : s'il y en a une, n'arrête rien, dis-le et arrête-toi. Note mémoire libre, secteur, heure du dernier redémarrage (il doit suivre la mise en ligne de la 1.296.0, sinon arrête-toi en le disant). Mémoire libre sous 70 % : attends dix minutes sans rien lancer, remesure, et arrête-toi en le disant si elle n'est pas remontée. Attends que la charge retombe sous 8. Arbre à part : `git worktree add ../labo-codex-1.298.0 origin/assemblage/1.298.0-2026-12-25`, branche locale du même nom ; `npm ci` dans `tests/`. L'arbre existe déjà du premier lancement : amène-le au nouveau sommet. Mets de côté l'état partiel du premier verdict (`pw-morceaux` devient `pw-morceaux-1.298.0-3edcd87e`), sans l'effacer.

2. Vitest entier (depuis `tests/`), vert.

3. Avant le verdict, d'un trait : `bilan-une-page-333`, `clore-un-trimestre-devenu-actif`, `modelisation-jumelle-d-annoter`, `barre-outils-compacte`, `palette-retroaction-compacte`, `planif-palette-compacte`, `chaine-carte-1172`, `en-tete-epure-2026-11-07`, `seuils-une-source`, `ce-que-l-eleve-lit-703-705`, `cases-de-niveau-largeur-1294`, `notes-demo-inchangees-1.286-lot-b`, `je-regarde-cours-2026-11-19`, `je-regarde-recevoir-2026-11-17`, `parcours-5-monter-ton-cours-2026-11-09`, `parcours-2-ma-classe-2026-11-09`, `codex-de-depart`, `cloture-trimestre-1293`, `reserve-hors-ligne-lot-a`, `reserve-hors-ligne-lot-b`. Un rouge : rejoue-le une fois ; encore rouge, arrêt et rapport, sauf s'il est à la base des rouges connus.

4. Verdict complet sous WebKit (`pas.sh` ; un demi-morceau coupé par le chien de garde se rejoue par la commande directe `node verdict-pas-a-pas.mjs <racine> jouer <morceau> 20 <a|b>`), sous `caffeinate -i`, une seule suite à la fois, AU PREMIER PLAN, puis `juger`. Vérifie que `clore-un-trimestre-devenu-actif` (banc neuf) est bien dans les morceaux. Aucun commit sur la branche avant le jeton. Mémoire libre sous la garde : attends dix minutes, remesure ; si elle ne remonte pas, pousse le rapport depuis un arbre à part et arrête-toi en le disant. Délégation : règle 18. Au verdict de la 1.296.0, deux demi-morceaux (13a et 17a) ont été coupés à 8 min par leur seule composition ; ce n'est pas un défaut, passe par la commande directe. Si la date change pendant le verdict (nuit, fin de semaine), note l'heure de chaque rouge.
   POINTS D'ATTENTION :
   (a) Aucune note, aucun niveau, aucun dépistage ne doit bouger. Un rouge là-dessus est un arrêt, jamais un cas 2.
   (b) styles.css change partout : tailles de texte, hauteur des boutons, des champs et des menus. Un rouge de géométrie (débordement, chevauchement, élément hors de la fenêtre) est un défaut du lot tant que `main` ne dit pas le contraire, en comparant la LIGNE de l'échec.
   (c) `parcours-5-monter-ton-cours` (1180 px) : intermittent sous WebKit de Linux, sur la 1.296.0 aussi. Une variante n'y a été vue que sur la 1.298.0 : après un toucher dans la palette « Nœuds », le titre du bloc neuf ne reçoit pas le curseur (`.planif-noeud-titre:focus`, ligne 126). Sur le Mac, cet essai doit être VERT ; s'il est rouge à cette ligne, arrêt et rapport.
   (d) `cloture-trimestre-1293:97` : rouge par lenteur sous WebKit de Linux seulement ; sur le Mac il doit être VERT.
   (f) `je-regarde-recevoir-2026-11-17` (B, 820 × 1180) est à la base pour sa course de la ligne 183 (ligne 190 dans le banc retouché). Un échec plus tôt, au contrôle d'une flèche ou d'une zone, n'est PAS ce rouge connu : dis-le. De même pour tout rouge connu : compare la ligne, pas le titre.
   (g) Mémoire : au premier lancement, le compresseur est monté de 1,4 à 5,4 Go en huit passages, vingt minutes après le redémarrage. Relève-le après chaque passage. S'il remonte pareil, arrête à la garde et mesure la même tranche sur `../labo-codex-1.296.0` : c'est ce qui dira si la version en est la cause.
   (e) Rouges connus : `echecsConnus` et `echecsIntermittents` de scripts/playwright-baseline.json (identique à `main`). Un autre rouge se rejoue sur `main` avant de conclure, en comparant la ligne (rouge pareil sur main = règle 18 ; vert sur main = arrêt, rapport). Après un rouge neuf, dis-le tout de suite, puis joue le reste en reconnaissance.

5. Rapport `plans de travail/RAPPORT-2026-12-25-assemblage-1.298.0.md` (ouverture, Vitest, bancs du point 3, verdict, mémoire, chaque cas de délégation), poussé sur la branche d'assemblage après le jeton. Seul ce rapport change : aucun fichier servi, aucun banc.

6. ARRÊT. La mise en ligne se fait depuis le nuage, par le fil d'assemblage. Ne pousse RIEN sur `main`. Ne touche pas aux demandes de fusion. L'arbre `../labo-codex-1.298.0` se retire (`git worktree remove`, jamais `--force`) seulement après la mise en ligne.
```

## Conditions de la mise en ligne

Verdict vert. Les Nouvelles (titre et six lignes) sont VALIDÉES par Grégoire (25 déc., 17 h 13 : « Ok pour les nouvelles »). Accord : Grégoire, 24 déc. 2026, 6 h 56 (Toronto) : « J’approuve d’avance les mises en ligne jusqu’à 1.299 quand safari est vert ». Un rouge inexpliqué arrête tout.

## Fait dans le nuage

- Réunion sur la branche de la 1.296.0. Un conflit de styles.css (la règle « Description » sans SOLO, reprise des deux côtés) : une seule copie gardée, celle de la demande 284. Vitest entier vert (16 032).
- Chromium, suite entière jouée AVANT les demandes 305 à 307. Le tri avait manqué deux rouges propres à la version dans les guides, pris pour de la lenteur : `je-regarde-cours` (corrigé) et `je-regarde-recevoir:160` à 820 × 1180 (0 vert sur 8, contre 7 sur 8 sur la 1.296.0 ; le titre « Aperçu » touche la bulle, la flèche n'a plus de place ; banc ajusté). Tous les bancs de guides rejoués ensuite : les rouges restants le sont aux mêmes lignes avant la correction. Après elles, leurs bancs et leurs voisins seulement.
- Notes de la démo : aucune valeur changée. La référence de `notes-demo-inchangees` est relevée pour deux champs ajoutés (`productionId`, `titresDesProductions`). `en-tete-epure` attend 16 px au lieu de 15, voulu par l'échelle des tailles.
- Balayage WebKit de Linux sur GitHub (passage 51847406755, sur `c95ba98c`) : 2 479 verts, 47 rouges, contre 46 pour la 1.296.0. Les absents du balayage de la 1.296.0 : deux corrigés (ci-dessus) ; `codex-de-depart:51`, `parcours-2-ma-classe:236` et `:413` rouges aussi sur la 1.296.0, rejoués ici ; `parcours-5-monter-ton-cours:219`, ci-dessous.
- `parcours-5` et la mise en place de la classe qui le précède : sur les deux versions, l'essai échoue par moments parce que l'étape n'avance pas après un clic pourtant reçu (mesuré : en deux séries, 3 fois sur 12 sur la 1.298.0, 2 fois sur 12 sur la 1.296.0 ; même rythme d'images dans la seconde). La variante du curseur (point c) : vue 2 fois sur 5, puis plus du tout ; hors du parcours, 92 blocs neufs sur 92 ont reçu le curseur, sur chacune des deux versions. Cause non établie.
- Mise à jour réelle, Chromium et WebKit de Linux : la 1.296.0 ouverte avec la démo, la 1.298.0 publiée par-dessus, reçue par « Recharger », données (83 clés) et notes identiques, puis rouverte serveur arrêté.

## Ce que ce verdict ne couvre pas

Safari lui-même et l'iPad ; les tailles et les hauteurs vues par un œil humain ; la vraie session Cloudflare Access ; le retour arrière Netlify vers une version d'avant la 1.292, interdit.
