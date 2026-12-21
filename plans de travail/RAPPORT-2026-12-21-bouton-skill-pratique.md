# Rapport : « Préparer ta pratique avec une IA » (Conception › Pratiques)

21 déc. 2026. Consigne : `CONSIGNE-2026-12-21-bouton-skill-pratique.md` (reprise ici de la branche `plan/cadrage-bibliotheque-prompts`, 857e9d39c, avec le texte de référence). Branche `lot/bouton-skill-pratique`, partie de `main` (a54904a9b). PR en brouillon : ni fusion ni mise en ligne, version non fixée.

## Ce qui est livré

- Dans l'accueil de Conception › Pratiques (`#accueilPratiques`), sous la phrase d'accueil : la zone `#accueilSkillPratique`, avec le titre, la phrase et les deux boutons validés le 21 déc. à 14 h 08. Elle part avec l'accueil quand une pratique s'ouvre.
- `js/skills/skill-pratique-notation.js` (`window.SkillPratiqueNotation`) : le texte de la version 2, octet pour octet ; « Pour Claude (.zip) » télécharge `accompagner-pratique-de-notation.zip`, qui contient `accompagner-pratique-de-notation/SKILL.md` ; « Pour une autre IA (copier le texte) » met le même texte au presse-papier, avec le repli par `textarea`. Chaque geste dit son mot par `notifications.succes`.
- Le module ne lit aucun stockage. Source ou stock : ni l'un ni l'autre, rien n'est écrit chez l'utilisateur.

## Ajout du 21 déc., 15 h 27 : la vue simple

Décision de Grégoire (fil « Constituer une bibliothèque de prompts et de skills ») : le skill s'offre AUSSI dans la vue simple, écran « Pratique de notation » (« Comment veux-tu construire la note de ton cours ? »), en plus de l'accueil de Pratiques.

- La zone est posée par `_famillesHTML` (js/vue-simple.js), SOUS les trois cartes et la phrase sur la production. Elle ne paraît que sur l'écran des trois familles (groupe sans pratique). Mêmes mots et mêmes gestes : `SkillPratiqueNotation.zoneHTML()` et `MOTS` ; le banc exige que l'accueil de `index.html` et `zoneHTML()` disent la même chose.
- **Emplacement TRANCHÉ par Grégoire (21 déc., 15 h 42) : sous les trois familles.** Les deux places lui ont été présentées (capture `vue-simple-pratique-skill-1180.png`). Mesuré à 1180 × 820 : la zone commence à 880 px, donc sous le bas de l'écran ; il faut défiler pour la voir. L'autre place possible, au-dessus des cartes, la rend visible d'emblée mais descend les trois cartes d'environ 190 px.
- **Phrase gardée telle quelle, VALIDÉ par Grégoire (21 déc., 17 h 25)** : la phrase validée finit par « L'assistant de pratique prend ensuite le relais pour les réglages. » Dans la vue simple, ce qui suit n'est pas l'assistant mais le choix d'une famille sur ce même écran.
- Preuves : Vitest complet, 14 875 essais verts ; Playwright Chromium, un essai de plus (zone sous les cartes, mots, cibles de 44 px, .zip téléchargé) et la spec des trois familles rejouée verte. Jeton `?v=` de `vue-simple.js` non monté, laissé à l'assemblage.

## Écarts par rapport à la consigne

1. **La référence du banc est une copie dans `tests/fixtures/skills/`**, pas le fichier de `plans de travail/`. Ce dossier est dans le `paths-ignore` de la CI et le cliquet `sentinelle-ci-paths-ignore` refuse qu'un test le lise (même raison que #963). La copie est identique au fichier (cmp), et le banc porte l'empreinte SHA-256 du fichier de référence. Si le texte validé change : module, fixture et empreinte changent ensemble.
2. **Le repli de la copie couvre aussi le refus du presse-papier.** Dans le patron `copierPromptIA`, une promesse rejetée ne passe pas par le `catch` ; ici, elle mène au repli. `copierPromptIA` n'est pas touché (hors lot ; inscrit ci-dessous).

## Mots d'échec, VALIDÉS par Grégoire (21 déc., 14 h 33)

- Échec du .zip : « Le fichier n'a pas pu être préparé. »
- Échec de la copie : « Le texte n'a pas pu être copié. »

Ils ne paraissent que si JSZip manque ou si le navigateur refuse toute copie.

## Suppositions

- Boutons en `btn-secondaire`, côte à côte et centrés, hauteur minimale de 44 px ; un filet sépare la zone de la phrase d'accueil. Captures : `accueil-pratiques-sombre-1180.png` et `accueil-pratiques-clair-1180.png` (fichiers du projet, dossier `bibliotheque-skills/`).
- La zone paraît aussi en mode démo et sans trimestre choisi : elle ne dépend d'aucune donnée.

## Preuves

- Vitest, `sentinelle-skill-pratique-notation` (14 essais) : égalité du texte, empreinte, forme du zip, copie et ses replis, aucun accès au stockage dans le code, la zone et ses mots dans `index.html`. Break-tests joués : un octet changé dans le texte (4 rouges), `SKILL.md` à la racine du zip (1 rouge), repli retiré (3 rouges).
- Vitest complet : 1 105 fichiers, 14 875 essais verts (après l'ajout de la vue simple).
- Playwright Chromium, `skill-pratique-notation-2026-12-21.spec.js` (5 essais, joués 4 fois de suite) : la zone et ses mots, cibles de 44 px à 1180 × 820 et 820 × 1180, le .zip téléchargé par le vrai bouton, le presse-papier, aucune écriture dans le stockage (break-test joué), la zone part quand une pratique s'ouvre.
- **Non jugé ici** : WebKit (verdict du Mac). Sous WebKit, l'essai du presse-papier se saute (permission de lecture indisponible au banc) ; le geste y reste à essayer à la main sur iPad.

## À faire avant la fusion

- FAIT (21 déc., 14 h 32) : Grégoire a importé le .zip dans Claude, accepté tel quel avec `SKILL.md` en majuscules.
- Jetons `?v=` : le script neuf a le sien (`20261221a`) ; celui de `styles.css` n'est PAS monté, laissé à l'assemblage.

## Trouvaille inscrite, non corrigée

- `copierPromptIA` (bilan réflexif) : si `navigator.clipboard.writeText` rejette sa promesse, rien ne se copie et rien ne se dit. Hors du lot.

## Nouvelles (ligne PROPOSÉE)

« Conception › Pratiques : un guide à remettre à l'IA de ton choix t'aide à fixer tes cibles, tes critères et ta famille de pratiques, une question à la fois, avant de passer à l'assistant de pratique. Il se télécharge pour Claude ou se copie pour une autre IA, et ne contient aucune de tes données. »
