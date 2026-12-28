# Mandat : verdict WebKit de la 1.305.0 (le ménage du code)

Écrit le 27 déc. 2026 (Toronto) par le fil « Assembler la version 1.305.0 » (Opus). Réunion, release et Vitest faits dans le nuage.

Mise en ligne : ⛔ PAS approuvée. Elle attend l'accord de Grégoire. Elle se fait depuis le nuage, pas par la session du Mac. Nouvelles validées par Grégoire le 27 déc., 14 h.

```
Mandat : verdict WebKit de la 1.305.0. Session de Claude Code dans le dossier du dépôt, sur secteur. Règles 17 et 18 de `PROTOCOLE.md`. Aucun nom d'élève réel. Mémoire du Mac : 16 Go ; la garde de mémoire n'est jamais forcée. Tout se joue au premier plan : un demi-morceau, puis le suivant.

Contenu, sur `assemblage/1.305.0-2026-12-27` (sommet : le sha donné au lancement), parti de `origin/main` (le sha donné au lancement : 1.304.0 en ligne et son relais). Demandes 314, 315, 316, 317, 318 et 320 : le ménage du code (code sans appelant, import et doublons, clés et horaire, carte dupliquée ou supprimée avec ses notes de séance, ancien éditeur de grilles). Ne refais ni la réunion ni la release.

1. Ouverture : `node -v` (≥ 22.12, sinon arrêt et rapport). `git fetch` ; `origin/main` et le sommet de la branche = les sha du lancement ; `git merge-base --is-ancestor origin/main` ce sommet ; un écart : arrêt, rapport, SAUF si `origin/main` a seulement avancé de documents (`git diff --name-only` du sha donné à `origin/main` ne rend que des `.md`, documents seulement) : continue et note-le. Aucune autre vérification en cours : s'il y en a une, n'arrête rien, dis-le et arrête-toi. Note mémoire libre, secteur, heure du dernier redémarrage : le Mac doit avoir été redémarré depuis le verdict de la 1.304.0 (10b gonfle la mémoire) ; sinon, dis-le et arrête-toi. Mémoire libre sous 70 % : attends dix minutes, remesure, et arrête-toi en le disant si elle n'est pas remontée. Attends que la charge retombe sous 8. Arbre à part : `git worktree add ../labo-codex-1.305.0 origin/assemblage/1.305.0-2026-12-27`, branche locale du même nom ; `npm ci` dans `tests/`. Mets de côté l'état du verdict précédent (`pw-morceaux` devient `pw-morceaux-1.304.0`).

2. Vitest entier (depuis `tests/`), vert.

3. Avant le verdict, d'un trait. Banc neuf : `bibliotheques-liste-gardent-leur-place-470`. Bancs touchés par la version : `bibliotheque-deux-colonnes-1157`, `carac-476-volet2-duplication`, `confirmations-conception-uniformes`, `dupliquer-copie-profonde-1298-cache`, `ecrans-et-bilan-1259-1261`, `grille-mixte-en-points-1103`, `grilles-suppression-orphelinage`, `objectifs-des-criteres-1259`, `planif-barre-lot3`, `planif-memos-canevas`, `questions-de-l-application-678`. Voisins (import) : `import-bandeaux-612`, `reunir-en-une-copie-1231`. Un rouge : rejoue-le une fois ; encore rouge, et pas à la base des rouges connus POUR LA MÊME INSTRUCTION : ne lance pas le verdict, dis-le, joue les autres bancs du point 3 en reconnaissance, puis applique le point 3 bis.

3 bis. BANC ACCORDÉ EN ROUTE (règle 18, cas 2), autorisé d'avance. Quand le point 3 ou le verdict montre un banc à accorder, décris-le dans ta réponse (essai, instruction, reçu, cause mesurée) et ne modifie rien. Le fil d'assemblage peut pousser un nouveau sommet sur la branche. Refais `git fetch` toutes les dix minutes, au plus une heure. Un nouveau sommet s'accepte sans autre accord SEULEMENT si l'ancien en est l'ancêtre, si `origin/main` n'a pas bougé (hors documents `.md`) et si `git diff --name-only ancien..nouveau` ne rend que des fichiers de `tests/` ou de `plans de travail/`. Avance alors par `git merge --ff-only`, rejoue le banc accordé, puis joue le verdict DE ZÉRO. Tout autre changement, ou rien après une heure : rapport et arrêt.

4. Verdict complet sous WebKit (la commande directe `node verdict-pas-a-pas.mjs <racine> jouer <morceau> 20 <a|b>` pour TOUS les demi-morceaux : le plan compte un banc de plus que la 1.304.0, et 10b, 14b, 13b et 4b y ont pris de 7 à 10 minutes), sous `caffeinate -i`, une seule suite à la fois, AU PREMIER PLAN, puis `juger`. Vérifie que les bancs du point 3 sont bien dans les morceaux. Aucun commit sur la branche avant le jeton. Mémoire libre sous la garde : attends dix minutes, remesure ; si elle ne remonte pas, pousse le rapport depuis un arbre à part et arrête-toi en le disant. Délégation : règle 18.
   POINTS D'ATTENTION :
   (a) CETTE VERSION NE CHANGE AUCUNE NOTE NI AUCUN NIVEAU. Tout écart de note ou de niveau est un arrêt, jamais un cas 2.
   (b) CETTE VERSION RETIRE DU CODE. Une erreur de page du genre « … is not defined », « … is not a function » ou « null is not an object » qui nomme une fonction ou un élément retiré est un arrêt, jamais un cas 2. Les noms retirés : `plans de travail/RAPPORT-2026-12-27-menage-du-code.md`, lots A, B, C et E.
   (c) CARTES D'ALIGNEMENT. Une carte d'origine changée ou vidée par « Dupliquer » ou « Supprimer », des notes de séance perdues ailleurs que dans la carte supprimée : arrêt. Une bibliothèque qui remonte en haut après un geste (`bibliotheques-liste-gardent-leur-place-470`) : à rejouer une fois ; encore rouge : arrêt, c'est ce que cette version devait éprouver sous Safari.
   (d) Compare toujours l'INSTRUCTION qui échoue, pas le titre de l'essai ni son numéro de ligne, et contre la version EN LIGNE.
   (e) Rouges connus : `echecsConnus` et `echecsIntermittents` de scripts/playwright-baseline.json. Le TITRE ne suffit pas : un rouge n'est connu que si l'instruction qui échoue est celle de la base ou du verdict de la 1.304.0. Le tableau des rouges et des instables à la 1.304.0 : `plans de travail/RAPPORT-2026-12-27-assemblage-1.304.0.md`, § 4. Un autre rouge se rejoue sur `main` (aucun arbre de base ne reste : `git worktree add --detach ../labo-codex-1.304.0 9edeb4eda` au besoin, `npm ci` dans `tests/`) avant de conclure (rouge pareil sur main = règle 18 ; vert sur main = arrêt, rapport). Après un rouge neuf, dis-le tout de suite, puis joue le reste en reconnaissance.
   (f) INSTABLES. `bulle-fixe-2026-11-19:28` (ligne 57, hors base) est instable depuis la 1.300.0, cause inconnue. Rouge puis vert : note-le. Rouge aux DEUX essais, lui ou un autre essai hors base : rejoue-le seul trois fois pour information, finis les autres demi-morceaux, garde les rapports, N'ÉCRIS PAS de verdict vert et arrête-toi en le disant. Aucun second passage d'un demi-morceau sans l'accord de Grégoire, donné dans ta session (aucun accord d'une version précédente ne vaut ici).
   (g) #1349 : `bareme-3-evaluer:274` peut rougir deux fois, le processus de rendu tombe pendant l'export ; connu, même instruction (ligne 146). Des instables tombent à `harness/deux-temps-de-banc.js:157` (#1344).
   (h) Sous Safari du Mac, un clic ne donne pas le focus à un bouton. Un banc qui rougit sur `toBeFocused` après un clic est à accorder (point 3 bis), pas un défaut.

5. Rapport `plans de travail/RAPPORT-<date>-assemblage-1.305.0.md` (ouverture, Vitest, bancs du point 3, verdict, mémoire, chaque cas de délégation), poussé sur la branche d'assemblage après le jeton. Seul ce rapport change.

6. ARRÊT. La mise en ligne se fait depuis le nuage, par le fil d'assemblage, si le verdict est vert ET si Grégoire l'a approuvée. Ne pousse RIEN sur `main`. Ne touche pas aux demandes de fusion. Un arbre de base créé au besoin se retire à la fin (`git worktree remove`, jamais `--force`). L'arbre `../labo-codex-1.305.0` se retire (`git worktree remove`, jamais `--force`) seulement après la mise en ligne.
```

## Fait dans le nuage

- Branche partie de `lot/1.305-f-carte-supprimee-et-ses-notes` (`38ff97bd0`, les six lots) ; `main` `3bcb20e7e` (relais de la 1.304.0) jointe, sans conflit, un document seulement. Release 1.305.0 (`f275a8622`) ; Vitest 16 692 verts.
- Notes : relevé de la démo (indices, détail de la note, niveau RàI, simulation des six pratiques) identique octet pour octet à celui de la 1.304.0.
- Mise à jour réelle, reçue par « Recharger », de la 1.304.0 à la 1.305.0, sous Chromium et WebKit de Linux : 78 clés avant et après, aucune différente, aucun écart de note ; rouverte serveur arrêté, sans erreur.
- Cartes, par le menu « ⋮ » de la bibliothèque, mêmes navigateurs : la copie reçoit les notes de séance, l'originale garde ses blocs et ses notes ; supprimer la copie retire ses notes et rien d'autre.
- Bibliothèques, cartes, mémos et suppression d'une grille sous WebKit de Linux : 34 verts sur 34.
- Suite Chromium entière : jouée au codage, au sommet du lot E (`83e64f9eb`), triée contre la 1.304.0 (commentaire de la demande 318) ; pas rejouée après le lot F et la release.
- Suite WebKit entière sur GitHub (Linux), passage 52153392691 sur `f275a8622`, comparée à trois passages précédents dont celui de la 1.304.0 (52126902138). Neuf échecs n'étaient dans aucun de ces passages pour la même instruction. Aucun ne s'attribue à cette version. Ce tri ne remplace pas le verdict du Mac.

  | Essai | GitHub | Rejoué seul, 1.305.0 et 1.304.0 | Lecture |
  |---|---|---|---|
  | `lot-f-rappel-et-reserve:68` | rouge deux fois | rouge sur les deux | pas propre à cette version |
  | `parcours-5-monter-ton-cours:216` | rouge deux fois | rouge ou vert sur les deux, selon la charge | instable ; charge = inférence |
  | `import-productions-d-un-tenant:105` (1180 px) | vert au second essai | un rouge sur les deux (1 sur 5 en 1.305.0, 1 sur 3 en 1.304.0) | instable ; voir plus bas |
  | `parcours-5-nous-faisons:84` (1180 × 820) | vert au second essai | vert sur les deux | intermittent déjà à la base (#1360) |
  | `parcours-8-commentaires:601` | vert au second essai | non établi | déjà instable au verdict de la 1.304.0 |
  | `portrait-trimestre:334` | vert au second essai | non rejoué pour cette instruction | le nom scout tiré au hasard (« Harfang Juste 15 ») contient le mot que l'essai cherche : défaut de l'essai |
  | `je-regarde-evaluer:338` (820 × 1180) | vert au second essai | vert sur les deux | instable, cause non établie |
  | `palette-retroaction-compacte:240` | vert au second essai | vert sur les deux | instable, cause non établie |
  | `gel-etape-7:84` (« Refaire ») | vert au second essai | rouge non revu | cause non établie |

- Vu, inscrit et non corrigé : dans `import-productions-d-un-tenant`, un clic sur une case à cocher de l'étape Optimisation n'agit pas (« Réunir » reste éteint), ou deux pages d'une même production changent d'ordre. Hypothèse, non prouvée : la liste se redessine pendant le clic, qui tombe à côté, par exemple sur une flèche voisine. Le code de ces gestes est identique en 1.304.0. À mesurer dans un lot à part.
- Vu, inscrit et non corrigé : `dupliquerCarte` enregistre d'abord la carte à l'écran. Appelée sans que l'écran de l'Alignement ait été ouvert, elle enregistrerait une carte vide sur l'originale. Aucun chemin n'y mène : la bibliothèque ne s'ouvre que de cet écran. C'était déjà vrai en 1.304.0.
- Vu, inscrit et non corrigé : dans la fenêtre « Dupliquer la carte », le champ est collé à son libellé et ne prend pas toute la largeur. C'est la forme commune de `uiDialogues.demanderSaisie`, déjà en ligne pour une dizaine d'autres fenêtres : à corriger pour toutes à la fois, dans une version suivante.

## Essai de Grégoire sur l'iPad, après la mise en ligne

1. « Recharger », puis « 1.305.0 » au bas de la page.
2. Conception › Alignement › « Consulter la bibliothèque », menu « ⋮ » d'une carte qui a des notes de séance, « Dupliquer » : dans la copie, les leçons ont leurs notes.
3. Bibliothèque des cours (ou des trimestres, ou des groupes) : descendre dans la liste, faire un geste ; la liste reste où elle était.
4. Importer deux fichiers pour une même production : la fenêtre du doublon n'offre plus de renommer, et « Jeton de reprise » est reconnu.
