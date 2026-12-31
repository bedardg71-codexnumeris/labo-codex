# RAPPORT — 30 décembre 2026 — la démarche « Préparer une production » (brouillon)

Maquette acceptée par Grégoire à 14 h 21, codage en brouillon seulement. Branche `lot/demarche-production`, posée sur
`lot/demarche-cartouche` : la PR contient donc les PR n° 399 et n° 396. Précisions de Grégoire à 14 h 29 : une production au sens
large, des objectifs cohérents avec la carte d'alignement.

## Ce qui est fait

- Trois étapes : « Ta production », « Tes consignes », « Relire et transmettre ». Trois départs pour les consignes : un texte collé
  que Luciole range (objectif, tâche, détails), l'écriture sur place, une rencontre avec une IA.
- L'étape 1 suit la pratique : pondération là où la fiche l'exige, cibles visées (facultatives) en « Par standards ».
- L'objectif reprend les niveaux cognitifs et les verbes de l'Inspecteur de la carte (`NIVEAUX_COGNITIFS`, `BANQUE_VERBES`, lus et non
  recopiés) et les objectifs des leçons des cartes du cours ; ceux que cette production vérifie viennent en tête.
- Donnée neuve : `<trim>_productionEnChantier` (docs/DATA-OWNERSHIP.md). Modules : `js/demarche-production.js`,
  `js/productions-par-etapes.js` (écritures et lecture des cartes).

## Suppositions, à confirmer

1. La production naît d'elle-même dès que la fiche l'accepterait : nom libre, type et, au besoin, pondération entière de 1 à 100.
2. Tous les types sont offerts sauf le portfolio, qui n'a ni consignes ni échéance. Une production existante ne se reprend pas ici.
3. La carte n'est jamais modifiée. Un objectif repris s'ajoute sur sa ligne ; un verbe touché remplace celui de la banque qui commençait
   le texte. Le niveau choisi sert à trouver un verbe : il n'est pas gardé dans la production.
4. Plusieurs groupes : une date et une case chacun ; la coche suit le groupe actif. Une date hors du trimestre est signalée, sans bloquer.
5. Le PDF ne porte que les consignes ; la grille s'y ajoute depuis la fiche. La date que propose la carte n'est pas reprise.
6. Mots neufs : ceux de `MOTS` dans `js/demarche-production.js` et de la section « Consignes » de `js/skills/skills-ia.js`.

## Vérifié, et pas vérifié

- Vitest en entier ; bancs Chromium de la démarche (8), de l'accueil, de la grille, de la cartouche, des productions, de la bibliothèque IA
  et de la chaîne de la carte ; largeurs 1180, 820 et 390. Les cartes du banc sont simulées à la lecture, pas dessinées sur le canevas.
- PAS éprouvés : Safari, l'iPad, un vrai texte rendu par une IA.
- RESTE : le skill `preparer-consignes-de-production`, écrit dans un autre fil et pas encore validé. D'ici là, sa zone reste cachée.
- Hors du lot : les exemples de la fiche (« Rédiger un texte de 500 mots… ») et du glossaire restent centrés sur l'écrit.

## Suite, 30 décembre : le clic qui suit une saisie

Même défaut que dans la grille et la cartouche (trouvé sous Safari à l'assemblage de la 1.316) : quitter un champ en appuyant sur un bouton redessinait ou déplaçait le bouton pendant l'appui, et le clic se perdait. Reproduit sous Chromium par un appui de 150 ms ; correctif de la 1.316 repris tel quel (`clicFini`, js/demarche-cadre.js) et employé ici. Safari même n'est pas éprouvé pour cette démarche.
