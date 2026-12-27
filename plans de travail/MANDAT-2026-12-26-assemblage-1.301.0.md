# Mandat : verdict WebKit de la 1.301.0 (le Labo et l'Aide à jour)

Écrit le 26 déc. 2026 (Toronto) par le fil « Assembler la version 1.301.0 » (Opus). Réunion, release et Vitest faits dans le nuage.

Joint le 26 déc., 20 h 20 : `main` `16c2cdb09` (1.300.0 en ligne et son relais), release refaite (build 1226-2013), Vitest vert (16 330). Prêt à lancer ; le fil d'assemblage donne les deux sha (sommet, `origin/main`).

Mise en ligne : acceptée d'avance par Grégoire si Safari est vert (carte, 26 déc. 2026, 17 h 08), pour cette version seulement. Elle se fait depuis le nuage, pas par la session du Mac.

```
Mandat : verdict WebKit de la 1.301.0. Session de Claude Code dans le dossier du dépôt, sur secteur. Règles 17 et 18 de `PROTOCOLE.md`. Aucun nom d'élève réel. Mémoire du Mac : 16 Go ; la garde de mémoire n'est jamais forcée. Tout se joue au premier plan : un demi-morceau, puis le suivant.

Contenu, sur `assemblage/1.301.0-2026-12-26` (sommet : le sha donné au lancement), parti de `origin/main` (le sha donné au lancement : 1.300.0 en ligne). Demandes 264 (Labo, #1085), 266 (deux guides, #439), 267 (séparateur « › », Aide, Icons8, #1189, #1089), 270 (encadré de l'épreuve uniforme dans le PDF, #668), 275 (questions du navigateur, #678), 311 (textes sur la confidentialité et la loi, aucun code), 312 (carte, pastilles, démo, barre de l'Alignement). Ne refais ni la réunion ni la release.

1. Ouverture : `node -v` (≥ 22.12, sinon arrêt et rapport). `git fetch` ; `origin/main` et le sommet de la branche = les sha du lancement ; `git merge-base --is-ancestor origin/main` ce sommet ; un écart : arrêt, rapport. Aucune autre vérification en cours : s'il y en a une, n'arrête rien, dis-le et arrête-toi. Note mémoire libre, secteur, heure du dernier redémarrage. Mémoire libre sous 70 % : attends dix minutes, remesure, et arrête-toi en le disant si elle n'est pas remontée. Attends que la charge retombe sous 8. Arbre à part : `git worktree add ../labo-codex-1.301.0 origin/assemblage/1.301.0-2026-12-26`, branche locale du même nom ; `npm ci` dans `tests/`. Mets de côté l'état du verdict précédent (`pw-morceaux` devient `pw-morceaux-1.300.0`).

2. Vitest entier (depuis `tests/`), vert.

3. Avant le verdict, d'un trait. Bancs neufs : `1085-labo-neuf-ecarts`, `439-guides-manquants`, `encadre-epreuve-uniforme-668-lot6`, `questions-de-l-application-678`, `observations-2026-12-26`. Voisins : `vue-simple-modeles-actuels-epingles`, `bibliotheque-deux-colonnes-1154`, `-1155`, `-1156`, `pages-sans-doublons-2026-11-07`, `notes-demo-inchangees-1.286-lot-b`, `je-regarde-cours-2026-11-19`. Un rouge : rejoue-le une fois ; encore rouge, arrêt et rapport, sauf s'il est à la base des rouges connus.

4. Verdict complet sous WebKit (`pas.sh` ; un demi-morceau coupé par le chien de garde se rejoue par la commande directe `node verdict-pas-a-pas.mjs <racine> jouer <morceau> 20 <a|b>`), sous `caffeinate -i`, une seule suite à la fois, AU PREMIER PLAN, puis `juger`. Vérifie que les cinq bancs neufs sont bien dans les morceaux. Aucun commit sur la branche avant le jeton. Mémoire libre sous la garde : attends dix minutes, remesure ; si elle ne remonte pas, pousse le rapport depuis un arbre à part et arrête-toi en le disant. Délégation : règle 18.
   POINTS D'ATTENTION :
   (a) CETTE VERSION NE CHANGE AUCUNE NOTE NI AUCUN NIVEAU. Tout écart de note ou de niveau est un arrêt, jamais un cas 2.
   (b) Les suppressions, remplacements et copies de grilles, échelles, cartouches et productions passent par les fenêtres de l'application. Un banc qui attend encore une question du navigateur (`page.on('dialog')`) rougit pour cette raison : dis-le, c'est un banc à accorder, pas un défaut. Un geste exécuté SANS réponse, lui, est un arrêt.
   (c) Aucune donnée ne doit disparaître : même règle pour les bancs `codex-*`, `presences-*`, `restauration-*` et `trimestre-*`.
   (d) Compare toujours l'INSTRUCTION qui échoue, pas le titre de l'essai ni son numéro de ligne, et contre la version EN LIGNE.
   (e) `pas.sh` coupe à huit minutes 2b, 4a, 4b, 14a, 15a et 16a : prends d'emblée la commande directe. #1336 et #1365 sont sorties de la base le 26 déc. : un rouge y est neuf. Des instables tombent à la mise en place commune `harness/deux-temps-de-banc.js:157` (#1344) : si un essai y rougit deux fois de suite, rejoue-le seul trois fois et dis-le avant de conclure. `evaluation-882-choix-niveau-ecrit-en-base` a rougi par moments sous Chromium, 1.300.0 comprise.
   (f) Rouges connus : `echecsConnus` et `echecsIntermittents` de scripts/playwright-baseline.json. Un autre rouge se rejoue sur `main` avant de conclure (rouge pareil sur main = règle 18 ; vert sur main = arrêt, rapport). Après un rouge neuf, dis-le tout de suite, puis joue le reste en reconnaissance.

5. Rapport `plans de travail/RAPPORT-<date>-assemblage-1.301.0.md` (ouverture, Vitest, bancs du point 3, verdict, mémoire, chaque cas de délégation), poussé sur la branche d'assemblage après le jeton. Seul ce rapport change.

6. ARRÊT. La mise en ligne se fait depuis le nuage, par le fil d'assemblage, si le verdict est vert. Ne pousse RIEN sur `main`. Ne touche pas aux demandes de fusion. L'arbre `../labo-codex-1.301.0` se retire (`git worktree remove`, jamais `--force`) seulement après la mise en ligne.
```

## Conditions de la mise en ligne

1.300.0 en ligne. Verdict vert. Accord : Grégoire, 26 déc. 2026, 17 h 08 (carte, « Oui, si Safari est vert »), pour cette version seulement. Nouvelles (titre et sept lignes) : VALIDÉES par Grégoire (26 déc., 16 h 41). Un rouge inexpliqué arrête tout. `INFO-ELEVES.md` ne porte pas la phrase sur le retrait des données (demande 310) : elle sort avec la 1.303.

## Fait dans le nuage

- Réunion sur la 1.300.0 (`e4299d2cd`), avec la 1.299.0 finale (`5c98a5daf`, qui contient `main` `b2dd510de`) jointe. Puis la 1.300.0 en ligne (`16c2cdb09`), release refaite.
- Conflits tranchés à la main : `js/echelles.js` (la question de l'import des échelles d'un autre trimestre garde les mots de la 1.296 et prend la fenêtre de la demande 275) ; `js/travaux-ui.js` (mots de #1082, chemin de #1189) ; les plafonds de deux sentinelles (complexité 416 ; tailles en dur dans `js/` 89, à cause de l'encadré du PDF, hors de l'échelle des tailles).
- Ajouts de l'assemblage : six chemins de l'accordéon « Préparer ton matériel avec une IA » et la description d'échelle du pack de la démo passent à « › » (#1189) ; le banc `1085-labo-neuf-ecarts` lit ses cinq champs d'un seul coup.
- Une démo déjà installée garde son tableau de notation vide jusqu'à « Remettre la démo à neuf » (source, pas stock).
- Vitest : 16 330 verts.
- Balayage WebKit de Linux sur GitHub (passage 52001852606, sur `fe217e0bf`) : 2 514 verts, 50 rouges, 21 verts à la reprise. Suite Chromium entière sur le même commit : 2 528 verts, 64 rouges dans 44 fichiers. Chaque rouge comparé, par l'instruction qui échoue, à la 1.300.0 (rejouée sous Chromium) et aux balayages des 1.296.0, 1.298.0, 1.299.0 et 1.300.0. Aucun défaut de l'application. Les suites entières n'ont pas été rejouées après la jonction de `78ae7c184` (un banc et des documents) ; Vitest, oui.
- Deux rouges propres à la version, deux bancs à accorder, corrigés : `import-echelles-inter-trimestre-479` (5) attendait la question du navigateur, passée à la fenêtre de l'application (demande 275) ; `exports-2026-12-01` (D) mesurait la rangée d'un critère du PDF, maintenant sous une enveloppe (demande 270).
- Intermittents vus dans la suite Chromium, machine chargée, verts au rejeu : `deux-barres-evaluer`, `demarrage-attend-la-base-1363`, `palette-evaluation-compacte`, `retroaction-760-759`, `hors-ligne-lot-1-stockage-et-copies-depuis` (la fenêtre de rappel de sauvegarde couvre l'écran). `evaluation-882-choix-niveau-ecrit-en-base` rougit par séries : 3 fois sur 3 sur la 1.301.0 et 0 sur 3 sur la 1.300.0 dans une série, puis 1 sur 6 sur chacune dans la suivante ; cause non trouvée, vert sous WebKit, à regarder au verdict. `tampons-observation-lot-1-regler` dépasse ses 30 s sur les deux.
- Mise à jour réelle, reçue par « Recharger », de la 1.300.0 (`78ae7c184`) à la 1.301.0, sous Chromium et WebKit de Linux, avec et sans variante retouchée : aucune note ni aucun niveau ne change, aucune donnée ne disparaît, aucune fenêtre « Des notes ont changé ». Rouverte serveur arrêté, sans erreur.
- La publication passe de 647 à 560 fichiers : 87 dessins d'Icons8 partis (#1089), plus aucun n'est demandé par l'application. Stock vérifié au code : les 38 identifiants de tampons qui les nommaient avant la 1.278 existent toujours, avec un dessin du projet, et les dessins figés à l'export (depuis la 1.279) n'en nomment aucun.
