# RAPPORT — 31 décembre 2026 — la démarche « Planifier un cours » (brouillon, visée 1.319)

Codage en brouillon approuvé par Grégoire le 31 déc., 12 h 15, d'après la maquette ; version 1.319 choisie à 12 h 47. Ni fusion, ni
mise en ligne. Branche `lot/demarche-carte`, posée sur `lot/note-resume-et-jetons` (PR 417), elle-même sur `lot/demarche-echelle` (PR 416).

## Ce qui est fait

- Trois étapes : « Ton point de départ » (avec une IA, une carte reprise, ou des leçons écrites ici), « Relire ta carte » (semaine par
  semaine, points ouverts), « La mettre en service » (une seule carte par cours, remplacement réversible).
- Un fichier est vérifié avant d'entrer. Une reprise est une copie : l'original reste intact.
- Avant de remplacer, l'écran dit ce que la nouvelle carte n'a pas : mémos, productions reliées, notes de séance, critères de grille.
- L'ancienne carte part en bibliothèque avec ses mémos, puis quitte le trimestre. « Revenir à… » la remet telle quelle.
- Donnée neuve : `<trim>_carteEnChantier` (docs/DATA-OWNERSHIP.md). Modules : `js/demarche-carte.js`, `js/carte-par-etapes.js` ; deux gestes
  neufs dans `js/planification-donnees.js` (`retirerCarte`, `reposerCarte`).

## Suppositions, à confirmer

1. Le skill de la carte n'est PAS fourni : son texte n'est pas final. L'écran le dit et sert déjà pour le fichier rendu.
2. Ajout : un cours qui a déjà une carte offre « La relire telle quelle », pour ne pas forcer une nouvelle version.
3. La carte ne naît qu'avec la première leçon titrée et placée. Son nom : cours, trimestre, « version N ». Il se change dans la carte complète.
4. Une leçon écrite ici prend la première séance libre de sa semaine, sinon l'accueil ne la montrerait pas.
5. Une leçon qui a déjà un contenu ne se retire pas ici, seulement dans la carte complète.
6. Un bloc déplacé sur le canevas n'annule pas la relecture ; un titre, une semaine, un objectif ou un lien vers un objectif, oui.
7. Les notes de séance suivent les leçons gardées ; les autres reviennent seulement avec « Revenir à… ». Ce retour s'efface quand une autre
   carte entre en chantier ou à « Préparer une nouvelle version ».
8. Un critère de grille relié à un objectif de l'ancienne carte perd ce lien : à refaire. Aucune note ne change.
9. « Luciole les lit toutes les deux » remplace « Luciole mélange leurs leçons » : l'accueil montre une seule carte, la dernière ouverte.
   La nouvelle carte paraît donc à l'accueil dès son arrivée, avant l'étape 3.
10. Une carte sans cours n'est ni remplacée ni retirée : elle peut servir à un autre cours.

## Vérifié, et pas vérifié

- Vitest complet : 17 733 verts.
- Chromium : le banc de la démarche (1180 et 390 px), ceux de la carte, de la bibliothèque et des démarches voisines.
- PAS éprouvés : Safari, l'iPad, un vrai fichier rendu par une IA.
- L'Aide ne nomme pas encore cette démarche.
