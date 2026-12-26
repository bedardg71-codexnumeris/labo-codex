# Mandat : verdict WebKit de la 1.300.0 (évaluer et suivre sans écart)

Écrit le 26 déc. 2026 (Toronto) par le fil « Assembler la version 1.300.0 » (Opus). Réunion, release et Vitest faits dans le nuage. La 1.300 sort seule, sans la 1.301.

⚠ À NE LANCER qu'une fois la 1.299.0 en ligne, `main` jointe à la branche et la release refaite. FAIT le 26 déc., 16 h 20 : `main` à `63fe673cb`, build 1226-1616. Le fil d'assemblage donne alors les deux sha (sommet, `origin/main`).

```
Mandat : verdict WebKit de la 1.300.0. Session de Claude Code dans le dossier du dépôt, sur secteur. Règles 17 et 18 de `PROTOCOLE.md`. Aucun nom d'élève réel. Mémoire du Mac : 16 Go ; la garde de mémoire n'est jamais forcée. Tout se joue au premier plan : un demi-morceau, puis le suivant.

Contenu, sur `assemblage/1.300.0-2026-12-26` (sommet : le sha donné au lancement), parti de `origin/main` (le sha donné au lancement : 1.299.0 en ligne). Demandes 273 (une variante suit ses réglages, #465 et #1347), 272 (repères du dépistage, critères de même nom, #1201 et #1322), 268 (présences et profil), 271 (écarts d'Évaluation, #1082), 276 (essais instables, #1350, curseur d'une phrase #1397), 302 (élèves dont la note change) et 308 (journal des téléchargements). Ne refais ni la réunion ni la release.

1. Ouverture : `node -v` (≥ 22.12, sinon arrêt et rapport). `git fetch` ; `origin/main` et le sommet de la branche = les sha du lancement ; `git merge-base --is-ancestor origin/main` ce sommet ; un écart : arrêt, rapport. Aucune autre vérification en cours (processus playwright, vitest) : s'il y en a une, n'arrête rien, dis-le et arrête-toi. Note mémoire libre, secteur, heure du dernier redémarrage (aucun redémarrage exigé au départ : le verdict de la 1.299.0 a fini à 80 % de mémoire libre ; la garde décide). Mémoire libre sous 70 % : attends dix minutes sans rien lancer, remesure, et arrête-toi en le disant si elle n'est pas remontée. Attends que la charge retombe sous 8. Arbre à part : `git worktree add ../labo-codex-1.300.0 origin/assemblage/1.300.0-2026-12-26`, branche locale du même nom ; `npm ci` dans `tests/`. Mets de côté l'état du verdict de la 1.299 (`pw-morceaux` devient `pw-morceaux-1.299.0-5c98a5daf`), sans l'effacer. Garde l'arbre `../labo-codex-1.299.0` : c'est la base de comparaison.

2. Vitest entier (depuis `tests/`), vert.

3. Avant le verdict, d'un trait. Bancs neufs : `ecarts-evaluation-1082`, `notes-changees-2026-12-25`, `phrases-critere-curseur-garde`, `variante-retouchee-465`. Bancs changés et voisins : `bareme-3-evaluer`, `critere-algorithmique-calculs-4c`, `denotation-sans-cible-1347`, `evaluation-926-consulter-enregistrer-grise`, `palette-evaluation-compacte`, `pratique-restee-en-denotation-2026-12-04`, `presences-lot-d-enregistrement`, `profil-867-confidentiel-enregistrer`, `rapprochement-criteres-1322`, `reserve-hors-ligne-lot-a`, `reserve-hors-ligne-lot-b`, `notes-demo-inchangees-1.286-lot-b`, `parcours-5-monter-ton-cours-2026-11-09`, `je-regarde-recevoir-2026-11-17`, `nous-faisons-evaluer-2026-11-20`, `nous-faisons-recevoir-2026-11-19`. Un rouge : rejoue-le une fois ; encore rouge, arrêt et rapport, sauf s'il est à la base des rouges connus.

4. Verdict complet sous WebKit (`pas.sh` ; un demi-morceau coupé par le chien de garde se rejoue par la commande directe `node verdict-pas-a-pas.mjs <racine> jouer <morceau> 20 <a|b>` ; prends-la d'emblée pour 14a, 15a et 16a, coupés à huit minutes au verdict d'avant), sous `caffeinate -i`, une seule suite à la fois, AU PREMIER PLAN, puis `juger`. Vérifie que les quatre bancs neufs sont bien dans les morceaux. Aucun commit sur la branche avant le jeton. Mémoire libre sous la garde : attends dix minutes, remesure ; si elle ne remonte pas, pousse le rapport depuis un arbre à part et arrête-toi en le disant. Délégation : règle 18.
   POINTS D'ATTENTION :
   (a) CETTE VERSION CHANGE DES RÉSULTATS, mais dans trois cas seulement : la note d'un groupe qui emploie une variante de pratique modifiée après sa création ; le niveau du dépistage d'un groupe qui a des productions en points ; celui d'un groupe dont un critère n'a pas exactement le nom de la grille de dépistage. Tout autre écart de note ou de niveau est un arrêt, jamais un cas 2.
   (b) La fenêtre « Des notes ont changé » ne doit paraître que pour une variante retouchée. Si elle paraît dans un banc qui ne la cherche pas, c'est un arrêt.
   (c) Aucune donnée ne doit disparaître : même règle pour les bancs `codex-*`, `presences-*`, `restauration-*` et `trimestre-*`.
   (d) Essais réparés par la demande 276, à voir VERTS DU PREMIER COUP pour sortir de la base : #1365, #1336, #1344, #1345, #1349. Écris-le pour chacun ; ne modifie pas la base toi-même.
   (e) Compare toujours l'INSTRUCTION qui échoue, pas le titre de l'essai ni son numéro de ligne (des lignes ont été ajoutées dans plusieurs bancs).
   (f) La table des 20 rouges connus, ligne par ligne, est dans `RAPPORT-2026-12-25-assemblage-1.299.0.md`. `parcours-5-monter-ton-cours` (lignes 216 et 425) y était instable, cause non établie. Rouges connus : `echecsConnus` et `echecsIntermittents` de scripts/playwright-baseline.json. Un autre rouge se rejoue sur `main` avant de conclure (rouge pareil sur main = règle 18 ; vert sur main = arrêt, rapport). Après un rouge neuf, dis-le tout de suite, puis joue le reste en reconnaissance.

5. Rapport `plans de travail/RAPPORT-2026-12-26-assemblage-1.300.0.md` (ouverture, Vitest, bancs du point 3, verdict, mémoire, chaque cas de délégation), poussé sur la branche de ta session, depuis un arbre à part (le fil d'assemblage le reprend). Seul ce rapport change : aucun fichier servi, aucun banc.

6. ARRÊT. La mise en ligne se fait depuis le nuage, par le fil d'assemblage. Ne pousse RIEN sur `main`. Ne touche pas aux demandes de fusion. Les arbres `../labo-codex-1.299.0` et `../labo-codex-1.300.0` se retirent (`git worktree remove`, jamais `--force`) seulement après la mise en ligne.
```

## Conditions de la mise en ligne

Verdict vert. Accord : Grégoire, 26 déc. 2026, 10 h 20 (carte, « Oui, si Safari est vert »), pour cette version seulement. Nouvelles (titre et sept lignes) et phrase de la fenêtre « Des notes ont changé » : VALIDÉES par Grégoire (26 déc., 9 h 13, « Validé »). Un rouge inexpliqué arrête tout.

## Fait dans le nuage

- Réunion sur la 1.299.0 (`a8e65d0a6`), avec la correction des guides de la 1.298.0 (`357278482`) jointe.
- Audit d'intégrité (Chromium, données fictives) : neuf codex, de la 1.154.1 à la 1.287.0, ouverts pareil que sur la 1.299.0. S'ajoute seulement la marque `correction` dans les indices : elle dit sous quelle correction chaque note a été calculée.
- Mise à jour réelle, reçue par « Recharger » : depuis la 1.296.0 (en ligne) et la 1.299.0, sans variante retouchée, aucune note ni aucun niveau ne change et aucune fenêtre ne paraît. Avec une variante retouchée, cinq élèves fictifs sur dix changent et la fenêtre les nomme (Chromium et WebKit de Linux). Rouverte serveur arrêté, sans erreur.
- Balayage WebKit de Linux sur GitHub (passage 51950824792, sur `1050915c4`) : 2 327 verts, 36 rouges, 18 verts à la reprise. Suite Chromium entière sur le même commit : 2 487 verts, 72 rouges dans 44 fichiers. Chaque rouge comparé, par l'instruction qui échoue, à la 1.299.0 et à la 1.296.0 en ligne (rejoué, ou retrouvé dans les balayages des 1.298.0 et 1.299.0).
- Trois rouges étaient propres à la version :
  - `lot-i-bis-anciens-fichiers-s-ouvrent` : la marque `correction` change l'empreinte des indices. L'essai compare maintenant sans elle et vérifie la marque à part.
  - `variante-retouchee-465` : l'essai ouvrait la fiche avant l'arrivée dans la page (#1350). Réparé, 4 sur 4 sous WebKit.
  - `critere-algorithmique-tables-de-cas-3b` : DÉFAUT RÉEL du curseur gardé (demande 276). Après un redessin, le texte affiché dans la phrase pouvait se remettre par-dessus un texte plus récent en base. Corrigé dans `js/grilles.js` : seul ce qui est tapé et pas encore parti revient. Avant, rouge dans la suite, au tri et dans une série de huit sous Chromium ; après, vert 10 fois sur 10.
- Après ces corrections, seize bancs de critères algorithmiques et huit bancs touchés par la version, rejoués sous les deux moteurs : les rouges restants rougissent autant sur les 1.299.0 et 1.296.0 (`lot4-gabarit-algo-cartes`, `texte-troue-badges-dans-la-phrase`, `critere-algorithmique-calculs-4a`, `critere-algorithmique-palette`, `critere-algorithmique-tables-de-cas-3b` 1 fois sur 7 sous WebKit). Les suites entières n'ont pas été rejouées.

## Ce que ce verdict ne couvre pas

Safari lui-même et l'iPad. À regarder sur l'iPad : après une mise à jour, le bandeau vert « Nouvelle version chargée » recouvre une partie de la fenêtre « Des notes ont changé » à 1280 × 720 ; il se ferme et recouvrait déjà d'autres fenêtres.
