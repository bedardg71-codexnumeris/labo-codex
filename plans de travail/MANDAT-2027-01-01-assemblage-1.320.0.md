# Mandat : verdict WebKit de la 1.320.0

Écrit le 1er janv. 2027 (Toronto) par le fil « Assembler la version 1.320.0 » (Opus). Réunion, release et Vitest faits dans le nuage.

FUSION ET MISE EN LIGNE : approuvées par Grégoire le 1er janv. 2027, 8 h 24 (Toronto), SI SAFARI EST VERT ; un échec inexpliqué arrête tout. Elles se font par le fil d'assemblage, depuis le nuage, jamais par ta session. Réunion approuvée (7 h 12), Nouvelles validées (7 h 38).

```
Mandat : verdict WebKit de la 1.320.0. Session de Claude Code dans le dossier du dépôt, sur secteur. Règles 17 et 18 de `PROTOCOLE.md`. Aucun nom d'élève réel. La garde de mémoire n'est jamais forcée. Tout se joue au premier plan : un demi-morceau, puis le suivant.

Contenu, sur `assemblage/1.320.0-2027-01-01` (sommet : le sha donné au lancement), qui part de `origin/main` `8d6714799` (1.319.0 en ligne et ses documents) : essais (433, #616) ; une production partagée emporte ses consignes, son échelle et sa cartouche (436, #329) ; tri des parcours, exemples dans les démarches (439) ; cinq textes de l'Aide (440) ; deux retouches de l'accueil (441) : interrupteur « Montrer mes raccourcis récents » au-dessus des cartes, démarches qui tremblent pendant la personnalisation. Ne refais ni la réunion ni la release.

1. Ouverture : comme au point 1 du mandat de la 1.319.0 (`plans de travail/MANDAT-2026-12-31-assemblage-1.319.0.md`), avec les sha de ce lancement, l'arbre `../labo-codex-1.320.0` et un redémarrage du Mac fait depuis la dernière longue suite (verdict de la 1.319.0, 1er janv., vers 2 h). Playwright reste 1.66.1, déjà installé : vérifie la version, sans rien réinstaller d'autre que `npm ci` dans `tests/`.
   TROUSSEAU : même règle qu'à la 1.319.0. N'y réponds jamais toi-même.

2. Vitest entier (depuis `tests/`), vert.

3. Avant le verdict, d'un trait, cette liste COURTE de bancs jamais vus sur le Mac, ou accordés dans le nuage : `tri-des-parcours-2027-01-01`, `partage-production-consignes-329`, `demo-deja-ouverte-troisieme-groupe-2026-11-23`, `vue-simple-modeles-actuels-epingles`, `demarche-echelle-2026-12-31`, `demarche-recevoir-2026-12-30`, `parcours-pratique-2026-12-30`, `assistant-pratique-2026-12-04`, `accueil-sans-recents-2026-12-31`, `accueil-tes-outils-2026-12-27` (surtout l'essai « au doigt », ligne 273 : rouge une fois en Chromium pendant le codage), `accueil-demarches-2026-12-29`. RIEN D'AUTRE avant le verdict. Un rouge : rejoue-le une fois ; encore rouge : ne lance pas le verdict, dis-le, joue le reste de la liste en reconnaissance, puis applique le point 3 bis.

3 bis. BANC ACCORDÉ EN ROUTE : comme au point 3 bis du mandat de la 1.319.0, ajout compris.

4. Verdict complet sous WebKit : même commande et mêmes règles qu'au point 4 du mandat de la 1.319.0. Rouges connus : `scripts/playwright-baseline.json`, et les instructions relevées par le rapport de la 1.319.0 (`plans de travail/RAPPORT-2027-01-01-assemblage-1.319.0.md`, § 4.2).
   POINTS D'ATTENTION :
   (a) AUCUNE NOTE NE CHANGE, ni aucun niveau inscrit, dans une classe existante. Un écart de note est un arrêt.
   (b) LES DONNÉES D'AVANT NE CHANGENT PAS à la mise à jour : aucune clé n'est écrite. Une pratique existante n'est réécrite que là où la personne change une réponse.
   (c) CHANGEMENT VOULU : cinq parcours au panneau, numérotés de 1 à 5. Les bancs des cinq parcours retirés les jouent par `harness/dix-parcours.js` ; un banc qui cherche un parcours retiré est à ajouter à la liste `BANCS_D_AVANT_LE_TRI`.
   (d) CHANGEMENT VOULU : « Recevoir les productions » a une quatrième étape, « Rendre tes rétroactions ».
   (e) CHANGEMENT VOULU : l'assistant de la pratique n'a plus de valeur de départ dans une pratique neuve.
   (f) CHANGEMENT VOULU : l'écran des familles, dans « Construire une note », porte une phrase et un bouton de plus.
   (g) CHANGEMENT VOULU : un fichier partagé porte les consignes, l'échelle et la cartouche choisies.
   (h) CHANGEMENT VOULU : l'interrupteur des raccourcis récents est au-dessus des cartes de « Tes raccourcis », pendant la personnalisation seulement, même quand les récents sont cachés ; les cartes ne bougent pas sous le doigt quand il paraît. Pendant la personnalisation, les démarches de l'accueil tremblent, sauf en mouvement réduit.
   (i) Compare toujours l'INSTRUCTION qui échoue, contre la version EN LIGNE.

5. Rapport `plans de travail/RAPPORT-<date>-assemblage-1.320.0.md`, poussé après le jeton, comme au point 5 du mandat de la 1.319.0.

6. ARRÊT. Ta session ne met rien en ligne et ne fusionne rien. Ne pousse RIEN sur `main`. Ne touche pas aux demandes de fusion.
```

## Fait dans le nuage avant ce mandat

- Réunion : conflits dans `js/accueil-demarches.js` (bouton replié et bouton « Voir un exemple », les deux gardés) et dans deux bancs (dix démarches en tout).
- Banc neuf `partage-production-consignes-329` : une production partagée d'un espace à l'autre ; rouge avec les fichiers de partage de `main`.
- Chromium : 88 bancs touchés, 490 essais, 11 rouges. Huit donnent les mêmes valeurs sur `main` (`bulle-et-bandeau`, `bulle-sur-telephone`, `en-tete-epure`) ; trois ont été accordés (`vue-simple-modeles-actuels-epingles` ×2, `demarche-echelle`), dont les deux premiers gardent en Chromium l'écart de plateforme déjà vu sur `main`.
- WebKit de Linux, suite entière (GitHub, passage 53137845875, sur `d92c04fb6`, AVANT l'interrupteur) : 3 166 essais, 3 122 verts, 13 verts au second essai, 31 rouges, 96 sautés. 26 rouges étaient déjà là au passage de la 1.319.0 (53070087991). Les cinq neufs :
  - `demo-deja-ouverte-troisieme-groupe` ×2 : banc absent de la liste du harnais à dix parcours ; ajouté, vert.
  - `vue-simple-modeles-actuels-epingles` ×2 : référence à jour de la phrase voulue (f) ; vert.
  - `parcours-je-regarde-2026-11-16:448`, ligne 516 (« la page défile par une transition ») : intermittent sous Linux, joué seul trois fois de chaque côté, rouge 2 fois sur 3 ici et 1 fois sur 3 sur `main`. Trop peu de passages pour comparer les fréquences. L'essai compte les positions vues pendant le défilement ; une machine lente en voit moins (supposé, pas établi). Vert sur le Mac à la 1.319.0 : un rouge répété sur le Mac serait NEUF.

- Après l'ajout des deux retouches de l'accueil (441) et un build neuf : Vitest entier vert, 18 142 ; les huit bancs de l'accueil, 84 verts en Chromium ; sous WebKit de Linux, 82 verts et 2 rouges, accordés ci-dessous, puis verts. La suite WebKit entière n'a PAS été rejouée après cet ajout.

## Bancs accordés, aucun fichier de l'application n'y change

- `demarche-echelle-2026-12-31:56` : l'essai attend que le seuil soit écrit (les écritures passent par une file).
- `vue-simple-modeles-actuels-epingles`, `harness/dix-parcours.js` : voir plus haut.
- `accueil-sans-recents-2026-12-31:37` : l'essai mesurait les cartes avant que l'en-tête se resserre (32 px) ; il attend maintenant l'en-tête resserré. 20 verts sur 20 sous charge ; rouge (94 px) si la compensation du défilement est retirée.
- `tri-des-parcours-2027-01-01:48` : 20 s au lieu de 5 pour la première bulle, le temps que la démonstration se charge. Rouge une fois sous charge, vert seul trois fois sur trois.

## Sommet remplacé après le lancement (point 3 bis)

- `tests/unit/_helpers/tranche.js` : `elementsHtml` (#616) remettait tout index.html en minuscules à chaque `<script>`. L'essai « les cinq zones portent leur description en titre » prenait 4 s dans le nuage, près de la limite de 5 s, et l'a dépassée sur GitHub (PR 441). Une seule mise en minuscules : 136 ms. Aide de Vitest seulement ; aucun fichier servi ni banc de navigateur n'y change.
