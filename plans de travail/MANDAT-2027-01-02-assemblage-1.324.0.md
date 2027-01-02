# Mandat : verdict WebKit de la 1.324.0

Écrit le 2 janv. 2027 (Toronto) par le fil « Assembler la version 1.324 » (Opus). Réunion, release et Vitest faits dans le nuage.

FUSION ET MISE EN LIGNE : APPROUVÉES par Grégoire le 2 janv. 2027, 8 h 50 (Toronto), sur une carte, « Oui, si Safari est vert » ; un échec nouveau arrête tout. Nouvelles validées à 8 h 50 (« Textes validés »). Ligne « Évaluation » validée à 12 h 13 (« oui »). Elles se font par le fil d'assemblage, jamais par ta session.

RECALÉ sur `origin/main` `dafb7e900` (1.323.0 en ligne depuis 11 h 28, build 0102-0724). NE PAS LANCER avant que Grégoire ait redémarré son Mac.

```
Mandat : verdict WebKit de la 1.324.0. Session de Claude Code dans le dossier du dépôt, sur secteur. Règles 17 et 18 de `PROTOCOLE.md`. Aucun nom d'élève réel. La garde de mémoire n'est jamais forcée. Tout se joue au premier plan : un demi-morceau, puis le suivant.

Contenu, sur `assemblage/1.324.0-2027-01-02` (sommet : le sha donné au lancement), qui part de la 1.323.0 : le parcours « Viser le niveau suivant » (451), sixième parcours du panneau, en quatrième place ; la page d'Antilope Vaillante refaite dans le matériel « Deux-Rives » ; `suivreLignes` (`js/parcours-moteur.js`) récrit la bulle sous le zoom au pincement sans la replacer ; `js/evaluation.js` garde à la réouverture le niveau choisi à la main pour un critère algorithmique (454). Ne refais ni la réunion ni la release.

1. Ouverture : comme au point 1 du mandat de la 1.320.0 (`plans de travail/MANDAT-2027-01-01-assemblage-1.320.0.md`), avec les sha de ce lancement, l'arbre `../labo-codex-1.324.0` et un redémarrage du Mac fait depuis le verdict de la 1.323.0. La 1.323.0 doit être dans `origin/main` et le sommet en descendre ; sinon, arrête-toi et dis-le.
   TROUSSEAU : même règle. N'y réponds jamais toi-même.

2. Vitest entier (depuis `tests/`), vert.

3. Avant le verdict, d'un trait, cette liste COURTE : `parcours-niveau-suivant-2027-01-01`, `parcours-fleches-2026-11-10`, `tri-des-parcours-2027-01-01`, `registre-des-parcours-2026-11-09`, `parcours-je-regarde-2026-11-16`, `je-regarde-recevoir-2026-11-17`, `fin-des-parcours-2026-11-20`, `palette-evaluation-compacte` (entier, puis le :304 vingt fois de suite sans reprise : 0 rouge attendu, contre 33 sur 40 en 1.323.0). RIEN D'AUTRE avant le verdict. Un rouge : rejoue-le une fois ; s'il reste rouge, compare l'INSTRUCTION qui échoue contre la 1.323.0 en ligne.

3 bis. BANC ACCORDÉ EN ROUTE : comme au point 3 bis du mandat de la 1.320.0, ajout compris.

4. Verdict complet sous WebKit : même commande et mêmes règles qu'au point 4 du mandat de la 1.320.0. Rouges connus : `scripts/playwright-baseline.json`, et les instructions relevées par le rapport de la 1.323.0.
   POINTS D'ATTENTION :
   (a) AUCUNE NOTE NE CHANGE, sauf le cas du point (f), ni aucun niveau inscrit. Un écart de note est un arrêt.
   (b) « Je regarde » du parcours neuf n'écrit RIEN : un espace changé après lui est un arrêt.
   (c) LE SIXIÈME PARCOURS décale les rangs du panneau : « cibles » est 5, « pratique » est 6. Un banc qui lit les anciens rangs ou « cinq parcours » est à accorder. Un banc de la liste `BANCS_D_AVANT_LE_TRI` rouvre le jeu des dix, où le parcours neuf est fermé : « À venir » s'y montre, ce n'est pas un défaut de l'application livrée.
   (d) LE ZOOM : la bulle change de texte sous le zoom, mais son coin ne bouge pas. Une bulle qui saute est un arrêt.
   (e) Les points (b), (c) et (d) du mandat de la 1.323.0 valent toujours.
   (f) LE NIVEAU CHOISI À LA MAIN (454) : rouvrir une copie non verrouillée garde le niveau choisi par la personne pour un critère algorithmique, et la note avec lui (80 reste 80 ; avant, 82,33). C'est la SEULE note qui peut différer de la 1.323.0. `palette-evaluation-compacte:304`, instable jusque-là, doit être vert. Un niveau vidé à la réouverture, ou une note qui change sans geste, est un ARRÊT. `t3-retirer-les-copies-du-demo:119` : instable, aussi sur la 1.322.0.
   (g) Compare toujours l'INSTRUCTION qui échoue, contre la version EN LIGNE.

5. Rapport `plans de travail/RAPPORT-<date>-assemblage-1.324.0.md`, poussé après le jeton, comme au point 5 du mandat de la 1.320.0.

6. ARRÊT. Ta session ne met rien en ligne et ne fusionne rien. Ne pousse RIEN sur `main`. Ne touche pas aux demandes de fusion.
```

## Fait dans le nuage avant ce mandat

- Réunion : demande 451 (`152b8078a`, puis `5873ad598`) par-dessus `assemblage/1.323.0-2027-01-02` (`b5044139e`). Un conflit, dans `index.html` : deux jetons voisins (`parcours-moteur.js`, `assistance.js`), les deux changements gardés. Release : 1.324.0.
- Demande 454 (`53b9ef937`), ajoutée par Grégoire le 2 janv., 11 h 42 (carte), règle « Oui, mon choix reste » (11 h 30).
- Un banc accordé : `parcours-je-regarde-2026-11-16:261` ne juge plus « À venir » (point 4 c).
- Le zoom n'est éprouvé qu'en simulant `visualViewport.scale`. Le vrai pincement est à essayer sur l'iPad.

## Passages du nuage (WebKit de Linux)

- Vitest entier : 18 209 verts (1 281 fichiers).
- Parcours neuf, flèches, tri, registre, pratique, cibles, commentaires, données, cours, classe, `parcours-1-et-2`, 5, 6, 7, 8, `bulle-*` : verts au moins une fois. Chaque rouge est repris ci-dessous.
- Rouges AUSSI sur la 1.323.0 dans ce conteneur : `je-regarde-recevoir:106` aux deux tailles (bulle 2, flèche à 568 px ; bulle qui couvre ses zones) ; `parcours-je-regarde:297` (triangle lu en pleine rotation : 4 rouges sur 6 sur la 1.323.0) ; `parcours-je-regarde:448` (trois positions de défilement au lieu de plus de trois).
- Rouges une fois, quatre passages lancés ensemble, verts rejoués : `parcours-8-commentaires:605` (8 sur 8 ensuite, sur les deux versions), `nous-faisons-evaluer:37`, `fin-des-parcours:58` à 820 px, `parcours-4-recevoir-et-rendre:155` (2 sur 2 ensuite, sur les deux versions). Charge probable, cause non établie.
- `critere-algorithmique-table-de-cas:138` : instable, la base est lue avant la fin de l'écriture (8 rouges sur 48 sur la 1.323.0, 6 sur 48 ici).
- Après l'ajout de la 454 : `palette-evaluation-compacte` 18 sur 18, critères algorithmiques 65 verts et le :138 ci-dessus, évaluation (882, 1142, 1064, 349) 21 sur 21.

## Source et stock

Source seulement : rien n'est écrit dans les données de personne. Une note déjà réécrite par l'ancien défaut ne revient pas. Un niveau choisi à la main égal au niveau calculé ne laisse aucune trace. Le changement de grille en cours d'évaluation n'est pas touché.
