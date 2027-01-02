# Mandat : verdict WebKit de la 1.323.0

Écrit le 2 janv. 2027 (Toronto) par le fil « Assembler la version 1.323 » (Fable). Réunion, release et Vitest faits dans le nuage.

FUSION ET MISE EN LIGNE : « Je valide les textes et j'approuve la mise en ligne » de Grégoire, le 2 janv. 2027, 7 h 44 (Toronto), en réponse au coordinateur (Nouvelles ; mise en ligne si Safari est vert). Appliqué SI SAFARI EST VERT ; un nouvel échec arrête tout. Elles se font par le fil d'assemblage, depuis le nuage, jamais par ta session. Textes de la demande 452 validés le 2 janv., 7 h 06. Mac redémarré à 7 h 45.

```
Mandat : verdict WebKit de la 1.323.0. Session de Claude Code dans le dossier du dépôt, sur secteur. Règles 17 et 18 de `PROTOCOLE.md`. Aucun nom d'élève réel. La garde de mémoire n'est jamais forcée. Tout se joue au premier plan : un demi-morceau, puis le suivant.

Contenu, sur `assemblage/1.323.0-2027-01-02` (sommet : le sha donné au lancement), qui part de la 1.322.0 en ligne (`e712251b5`) : avant d'ouvrir un codex, `chargerCodex` dit ce que l'ouverture ferait perdre ici et attend « Annuler » ou « Remplacer » (452) ; la sonde de la pile d'avis passe de 200 à 100 ms (`js/utils-notifications.js`), pour le rouge du verdict de la 1.322.0. Ne refais ni la réunion ni la release.

1. Ouverture : comme au point 1 du mandat de la 1.320.0 (`plans de travail/MANDAT-2027-01-01-assemblage-1.320.0.md`), avec les sha de ce lancement, l'arbre `../labo-codex-1.323.0` et un redémarrage du Mac fait depuis le verdict de la 1.322.0. La 1.322.0 doit être dans `origin/main` et le sommet en descendre ; sinon, arrête-toi et dis-le.
   TROUSSEAU : même règle. N'y réponds jamais toi-même.

2. Vitest entier (depuis `tests/`), vert.

3. Avant le verdict, d'un trait, cette liste COURTE : `codex-question-avant-de-remplacer-2027-01-02` ; `parcours-8-commentaires-2026-11-09` (l'essai « 820 px : aucun avis ne couvre la bulle », 20 fois de suite sans reprise : 0 rouge attendu, contre 11 sur 19 en 1.322.0) ; puis les bancs qui ouvrent un codex et que Chromium du nuage ne juge pas, rouges sur la base dans le conteneur : `1028-archiver-copies`, `codex-1011-*`, `codex-1012-fichier-d-origine`, `lot-i-bis-*`, `reserve-1025-*`, et `codex-1281-*`. RIEN D'AUTRE avant le verdict. Un rouge : rejoue-le une fois ; s'il reste rouge, compare l'INSTRUCTION qui échoue contre la 1.322.0 en ligne.

3 bis. BANC ACCORDÉ EN ROUTE : comme au point 3 bis du mandat de la 1.320.0, ajout compris.

4. Verdict complet sous WebKit : même commande et mêmes règles qu'au point 4 du mandat de la 1.320.0. Rouges connus : `scripts/playwright-baseline.json`, et les instructions relevées par le rapport de la 1.322.0.
   POINTS D'ATTENTION :
   (a) AUCUNE NOTE NE CHANGE, ni aucun niveau inscrit. Un écart de note est un arrêt.
   (b) LA QUESTION NEUVE : un banc qui ouvre un codex sur un espace PEUPLÉ sans codex actif, ou dont un trimestre n'est pas dans le fichier, voit maintenant une fenêtre (« Annuler », « Remplacer ») avant toute écriture. Un banc qui attend l'ouverture sans y répondre est à accorder avec `integration/harness/question-avant-de-remplacer.js` : ce n'est pas un défaut. La question posée en rouvrant SON PROPRE codex à jour, elle, est un ARRÊT. Posée deux fois de suite (après « Remplacer » de la garde « Ce fichier ne parle pas des mêmes cours ») : ARRÊT aussi.
   (c) « Annuler » ne doit RIEN écrire : si un banc montre un espace changé après « Annuler », arrêt.
   (d) LA PILE D'AVIS se replace toutes les 100 ms pendant un parcours. Un avis qui clignote ou saute d'un coin à l'autre, ou un banc de parcours plus lent, est à dire.
   (e) Les points (b), (c) et (d) du mandat de la 1.322.0 (un seul onglet, démarrage) valent toujours.
   (f) Compare toujours l'INSTRUCTION qui échoue, contre la version EN LIGNE.

5. Rapport `plans de travail/RAPPORT-<date>-assemblage-1.323.0.md`, poussé après le jeton, comme au point 5 du mandat de la 1.320.0.

6. ARRÊT. Ta session ne met rien en ligne et ne fusionne rien. Ne pousse RIEN sur `main`. Ne touche pas aux demandes de fusion.
```

## Fait dans le nuage avant ce mandat

- Réunion : la correction de la pile d'avis (`4e5e6b2c8`), puis la demande 452 (`3aced7443`) par-dessus `main` `e712251b5`, sans conflit. Release `minor` : 1.323.0.
- Essai rouge du verdict de la 1.322.0 (`parcours-8-commentaires:629`) : REPRODUIT sous WebKit de Linux, 4 rouges sur 18. L'orange « Grille enregistrée » restait plus de 300 ms sur la bulle quand la sonde de la pile (200 ms) tombait juste avant le déplacement de la bulle. Sonde à 100 ms : 20 verts sur 20. Pas éprouvé sur le Mac.
- Le reste (Vitest, Chromium, WebKit de Linux) : voir la section ajoutée à la fin, écrite après les passages.

## Source et stock

Source seulement : rien n'est écrit dans les données de personne. Un espace déjà remplacé par un codex avant cette version ne revient pas.

## Passages du nuage (2 janv., matin)

- Vitest entier : 18 190 verts (1 280 fichiers).
- WebKit de Linux, bancs du codex, des archives et du parcours 8 : passage en cours au lancement du verdict. Un rouge vu, `codex-de-depart-2026-11-20:51` : la fenêtre du rappel de sauvegarde (`#overlay-backup-reminder`) couvre le bouton du parcours. Rouge aussi sur l'arbre de la 1.321.0 dans ce conteneur, le 2 janv. ; vert au verdict de la 1.322.0 le 1er janv. Cause non cherchée : peut tenir à la date. À comparer contre la version en ligne s'il rougit sur le Mac.
