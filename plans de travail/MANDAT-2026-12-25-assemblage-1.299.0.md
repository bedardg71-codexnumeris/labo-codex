# Mandat : verdict WebKit de la 1.299.0 (versions 1.299 et 1.302 ensemble)

Écrit le 25 déc. 2026 (Toronto) par le fil « Assembler les versions 1.299 et 1.302 » (Opus). Réunion, release et Vitest faits dans le nuage. Un seul numéro sort, 1.299.0 : le contenu prévu pour la 1.302 y est.

⚠ À NE LANCER qu'une fois la 1.298.0 en ligne, `main` jointe à la branche et la release refaite. Le fil d'assemblage donne alors les deux sha (sommet, `origin/main`).

```
Mandat : verdict WebKit de la 1.299.0. Session de Claude Code dans le dossier du dépôt, sur secteur. Règles 17 et 18 de `PROTOCOLE.md`. Aucun nom d'élève réel. Mémoire du Mac : 16 Go ; la garde de mémoire n'est jamais forcée. Tout se joue au premier plan : un demi-morceau, puis le suivant.

Contenu, sur `assemblage/1.299.0-2026-12-25` (sommet : le sha donné au lancement), parti de `origin/main` (le sha donné au lancement : 1.298.0 en ligne). Demandes 255 (signaler ce qu'un calendrier changé déplace, #378), 257 (listes d'élèves avec en-tête, restauration de son propre fichier), 280 (un trimestre n'écrase pas l'autre, travail fait avant tout trimestre), 294 (élèves réunis par leur DA), 298 à 301 (apparence : variables, règles en double, classes sans règle). Ne refais ni la réunion ni la release.

1. Ouverture : `node -v` (≥ 22.12, sinon arrêt et rapport). `git fetch` ; `origin/main` et le sommet de la branche = les sha du lancement ; `git merge-base --is-ancestor origin/main` ce sommet ; un écart : arrêt, rapport. Aucune autre vérification en cours (processus playwright, vitest) : s'il y en a une, n'arrête rien, dis-le et arrête-toi. Note mémoire libre, secteur, heure du dernier redémarrage (aucun redémarrage exigé au départ : le verdict de la 1.298.0 a fini à 78 % de mémoire libre ; la garde décide). Mémoire libre sous 70 % : attends dix minutes sans rien lancer, remesure, et arrête-toi en le disant si elle n'est pas remontée. Attends que la charge retombe sous 8. Arbre à part : `git worktree add ../labo-codex-1.299.0 origin/assemblage/1.299.0-2026-12-25`, branche locale du même nom ; `npm ci` dans `tests/`. Mets de côté l'état du verdict de la 1.298 (`pw-morceaux` devient `pw-morceaux-1.298.0-3371ac0bf`), sans l'effacer.

2. Vitest entier (depuis `tests/`), vert.

3. Avant le verdict, d'un trait. Bancs neufs : `378-nouveau-calendrier`, `codex-fusion-eleves-par-da-1.299`, `codex-travail-sans-trimestre-1.299`, `liste-etudiants-entete-1079`, `restauration-393-nom-different`, `trimestre-change-pendant-ecriture-1.299`. Voisins : `codex-1011-ouvert-sans-espace`, `codex-1012-ancien-zip-par-la-case`, `codex-1012-avertissement`, `codex-1012-fichier-d-origine`, `codex-1014-codex-complet`, `codex-1182-fusion-copie-par-copie`, `codex-1183-palette-des-tampons`, `codex-1184-copies-aux-archives`, `codex-1186-fenetre-de-fusion`, `codex-1281-lot-a-demo-et-ouverture`, `notes-demo-inchangees-1.286-lot-b`, `cloture-trimestre-1293`, `clore-un-trimestre-devenu-actif`, `parcours-5-monter-ton-cours-2026-11-09`, `reserve-hors-ligne-lot-a`, `reserve-hors-ligne-lot-b`. Un rouge : rejoue-le une fois ; encore rouge, arrêt et rapport, sauf s'il est à la base des rouges connus.

4. Verdict complet sous WebKit (`pas.sh` ; un demi-morceau coupé par le chien de garde se rejoue par la commande directe `node verdict-pas-a-pas.mjs <racine> jouer <morceau> 20 <a|b>`), sous `caffeinate -i`, une seule suite à la fois, AU PREMIER PLAN, puis `juger`. Vérifie que les six bancs neufs (premier groupe du point 3) sont bien dans les morceaux. Aucun commit sur la branche avant le jeton. Mémoire libre sous la garde : attends dix minutes, remesure ; si elle ne remonte pas, pousse le rapport depuis un arbre à part et arrête-toi en le disant. Délégation : règle 18.
   POINTS D'ATTENTION :
   (a) Aucune note, aucun niveau, aucun dépistage ne doit bouger. Un rouge là-dessus est un arrêt, jamais un cas 2.
   (b) Aucune donnée ne doit disparaître en ouvrant, en réunissant ou en restaurant un codex : un rouge des bancs `codex-*`, `restauration-*` ou `trimestre-*` est un arrêt tant que `main` ne dit pas le contraire, en comparant la LIGNE de l'échec.
   (c) styles.css change (couleurs, règles déplacées) : même règle pour un rouge de géométrie ou de couleur.
   (d) `parcours-5-monter-ton-cours` (1180 px, ligne 126) et `cloture-trimestre-1293:97` : rouges par moments sous WebKit de Linux ; sur le Mac ils doivent être VERTS.
   (e) `vue-simple-modeles-actuels-epingles:116` compare des largeurs au pixel ; sa référence a été reprise dans la 1.298.0. Il doit être VERT.
   (f) La table des rouges connus, ligne par ligne, est au § 4 de `RAPPORT-2026-12-26-assemblage-1.298.0-troisieme-verdict.md` : compare chaque rouge à SA ligne. Rouges connus : `echecsConnus` et `echecsIntermittents` de scripts/playwright-baseline.json (identique à `main`). Un autre rouge se rejoue sur `main` avant de conclure (rouge pareil sur main = règle 18 ; vert sur main = arrêt, rapport). Après un rouge neuf, dis-le tout de suite, puis joue le reste en reconnaissance.

5. Rapport `plans de travail/RAPPORT-2026-12-25-assemblage-1.299.0.md` (ouverture, Vitest, bancs du point 3, verdict, mémoire, chaque cas de délégation), poussé sur la branche de ta session, depuis un arbre à part (le fil d'assemblage le reprend). Seul ce rapport change : aucun fichier servi, aucun banc.

6. ARRÊT. La mise en ligne se fait depuis le nuage, par le fil d'assemblage. Ne pousse RIEN sur `main`. Ne touche pas aux demandes de fusion. L'arbre `../labo-codex-1.299.0` se retire (`git worktree remove`, jamais `--force`) seulement après la mise en ligne.
```

## Conditions de la mise en ligne

Verdict vert. Accord : Grégoire, 25 déc. 2026, 17 h 03 (« Oui feu vert »), pour cette version réunie seulement. Nouvelles (titre et six lignes) : VALIDÉES par Grégoire (25 déc., 18 h, « Validé »). Un rouge inexpliqué arrête tout.

## Fait dans le nuage

- Réunion sur la branche de la 1.298.0 (`bac0bb7d`, puis `3edcd87eb`, puis `3371ac0bf`). Vitest entier vert (GitHub et avant l'envoi).
- Notes de la démo : 24 personnes, 101 évaluations, aucun écart avec la 1.298.0.
- Audit d'intégrité (Chromium, données fictives) : neuf codex, de la 1.154.1 à la 1.287.0, ouverts pareil sur les deux versions, dates à part. Travail d'avant tout trimestre : « Annuler » ne touche à rien, « Ouvrir quand même » l'efface après l'avoir dit, la réunion le garde. Volets `clore` et `detruire` non rejoués.
- Apparence : 19 écrans, clair et sombre, comparés point par point à 1180 px. Seule différence relevée : la couleur du message « Le tableau dépasse l'écran », voulue par la demande 298.
- Mise à jour réelle, Chromium et WebKit de Linux : la 1.298.0 (build 1225-1547) avec la démo, la 1.299.0 publiée par-dessus, reçue par « Recharger » : 76 clés identiques, 24 personnes sans écart de note, d'indice ni de diagnostic, puis rouverte serveur arrêté. Aucune erreur de page.
- Balayage WebKit de Linux sur GitHub, joué DEUX fois sur `b6a6e5fb9` (passages 51856499876 et 51862555881) : 60 puis 49 rouges, contre 47 pour la 1.298.0. Aucun n'est propre à la version. Ceux qui reviennent deux fois sans être au balayage de la 1.298.0 (`codex-de-depart:51`, `parcours-je-regarde:448`) rougissent aussi sur la 1.298.0, rejoués ici. Beaucoup des autres viennent de la fenêtre de rappel de sauvegarde, qui paraît 1,5 s après l'ouverture et couvre l'écran quand la machine est lente ; elle est aussi dans le balayage de la 1.298.0.
- `bulle-et-bandeau:96` (820 × 1180) : la bulle mesurée au même endroit avec le même débordement (69 px) dans les deux versions. La page de Cadre › Trimestre est plus haute de 33 px, à cause de la chaîne d'étapes sur deux lignes, voulue par la demande 301.
- Suite Chromium entière sur `b6a6e5fb9` : chaque rouge rejoué sur les deux versions. Aucun n'est propre à la version. `critere-algorithmique-calculs-4c:187` rougit par moments sur les deux : l'essai écrit dans un champ que l'écran vient de redessiner (tracé ; aucun enregistrement refusé).
- Ensuite seulement : la 1.298.0 finale (`3edcd87eb`) et la 1.296.0 en ligne jointes, release refaite (build 1225-1919), Vitest entier vert (16 120), les six bancs neufs rejoués. Les suites entières n'ont pas été rejouées après cette réunion, qui n'apporte au code que les Nouvelles et les numéros de version.

- LIMITE DU TRI ci-dessus : la comparaison s'est faite avec la 1.298.0 seulement. Deux rouges des guides (`je-regarde-cours:117`, `je-regarde-recevoir:160`) étaient des défauts de la 1.298.0, trouvés par Safari et corrigés depuis (`js/parcours-moteur.js`, `js/parcours-cours.js`), repris ici le 26 déc. Sur le Mac, un rouge se compare à `main` et par la LIGNE de l'échec, jamais par son titre.
- Troisième balayage WebKit de Linux, sur `29f34da0b` (1.298.0 corrigée jointe ; passage 51961814537) : 46 rouges, autant que la 1.298.0 (51902187770) et que la 1.296.0 en ligne (51837607217). Comparés par la LIGNE aux deux : aucun propre à la version. Ceux que le balayage de la 1.296.0 n'avait pas (`codex-de-depart:51`, `exporter-des-travaux-une-carte-895`, `tampons-observation-lot-1-regler:242`) rougissent aussi sur elle, aux mêmes lignes, rejoués ici.
- `je-regarde-recevoir`, essais « B » : NON JUGÉS dans le nuage, sur aucune version (WebKit de Linux n'enregistre pas le blob témoin, ligne 114). Sur le Mac ils sont ROUGES et à la base, à `recevoir-modele-de-banc.js:183` (rapport du troisième verdict de la 1.298.0, § 4) : même ligne = connu ; une autre ligne se rejoue sur `main`.

## Ce que ce verdict ne couvre pas

Safari lui-même et l'iPad ; les couleurs vues par un œil humain ; la vraie session Cloudflare Access ; le retour arrière Netlify vers une version d'avant la 1.292, interdit.
