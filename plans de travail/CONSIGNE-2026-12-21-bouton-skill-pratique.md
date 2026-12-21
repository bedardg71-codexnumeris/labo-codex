# Consigne : le bouton « Télécharger le skill d'accompagnement » (Conception › Pratiques)

Fil « Constituer une bibliothèque de prompts et de skills » (Opus), 21 déc. 2026. Cadrage : `CADRAGE-2026-12-20-bibliotheque-prompts-et-skills.md` (décisions 12 et 13). **Codage : Fable, PR en brouillon, ni fusion ni mise en ligne.** Version visée : la prochaine, non fixée.

## Ce que Grégoire a décidé

- Le skill « accompagner-pratique-de-notation » (essai réussi le 21 déc. sur le 601-101-MQ) entre dans Luciole d'abord par **un bouton d'exportation**, la bibliothèque viendra plus tard (21 déc., 13 h 59).
- Il travaille **en amont** de l'assistant de pratique (quoi évaluer et pourquoi) ; l'assistant reste en aval (comment calculer).
- **Rien en dur** (21 déc., 14 h 02) : le skill ne suppose aucune échelle (ni IDME ni autre). Le texte de la version 2 respecte déjà cette règle ; le code n'ajoute rien au texte.
- Règles de l'app qui s'appliquent : aucun emoji, seulement les icônes SVG de l'app ; tout mot d'écran neuf est PROPOSÉ jusqu'à sa validation.

## Le texte livré

`plans de travail/SKILL-accompagner-pratique-de-notation-v2.md`, **tel quel, octet pour octet** (frontmatter compris). C'est la version 2 enregistrée par Grégoire dans son compte le 21 déc.

Le texte vit dans un module JS (par exemple `js/skills/skill-pratique-notation.js`, une constante exposée sur `window`), pour que le bouton marche hors ligne comme le reste de l'app. Un banc Vitest compare la constante au fichier de `plans de travail/`, octet pour octet, sur le patron de `CONSIGNES_MODELE` (planification-export.js, #963).

## Le geste (TRANCHÉ par Grégoire le 21 déc., 14 h 07-14 h 08)

1. Dans `#conception-pratiques-notation` (index.html, vers la l. 5358), dans `#accueilPratiques`, sous « Choisis une pratique dans le menu ou crée une nouvelle pratique » : une zone courte avec un titre, une phrase et deux boutons (Q1 : l'accueil seulement, pas la rangée du haut).
2. **« Pour Claude (.zip) »** télécharge `accompagner-pratique-de-notation.zip`, construit avec JSZip (`libs/jszip.min.js`), qui contient le DOSSIER `accompagner-pratique-de-notation/` et dedans `SKILL.md` (le texte de référence). C'est la forme que demande l'aide de Claude (https://support.claude.com/en/articles/12512198-how-to-create-custom-skills : le zip contient le dossier du skill, de même nom que lui, pas les fichiers à sa racine). Téléchargement par `FichierSortant.telecharger` (js/fichier-sortant.js).
3. **« Pour une autre IA (copier le texte) »** copie le même texte dans le presse-papier (patron : `copierPromptIA`, js/bilan-reflexif-import-export-texte.js, repli par `textarea` compris).
4. Un message bref après chaque geste, par le mécanisme habituel des notifications (pas d'`alert`).
5. Aucune lecture du stockage, aucune donnée de l'enseignant·e dans le fichier ni dans le texte copié.
6. Source du texte (Q3, réglée par Claude, réversible) : un module JS (par exemple `js/skills/skill-pratique-notation.js`, constante sur `window`) ; banc Vitest d'égalité, octet pour octet, avec `plans de travail/SKILL-accompagner-pratique-de-notation-v2.md`.

## Mots VALIDÉS par Grégoire (21 déc., 14 h 08, « Excellent »)

- Titre : « Préparer ta pratique avec une IA »
- Phrase : « Ce guide t'accompagne avec l'IA de ton choix : une question à la fois, elle t'aide à fixer tes cibles, tes critères et ta famille de pratiques. Il ne contient aucune de tes données. L'assistant de pratique prend ensuite le relais pour les réglages. »
- Boutons : « Pour Claude (.zip) » et « Pour une autre IA (copier le texte) »
- Message après le .zip : « Fichier téléchargé : importe-le dans tes skills de Claude. »
- Message après la copie : « Texte copié : colle-le au début d'une conversation avec ton IA. »

## À vérifier avant la fusion

- Grégoire importe le .zip produit dans ses skills de Claude (nom du fichier `SKILL.md` ou `skill.md` : l'aide écrit les deux formes ; garder `SKILL.md` sauf refus à l'import).

## Preuves attendues dans la PR

- Vitest : le banc d’égalité du texte ; la structure du zip (dossier, nom du fichier).
- Playwright Chromium : le bouton est là dans l'accueil de Pratiques, le .zip contient `accompagner-pratique-de-notation/SKILL.md` égal au fichier de référence ; la copie met ce même texte dans le presse-papier. WebKit au verdict du Mac.
- Jetons `?v=` : laissés à l'assemblage, à signaler dans la PR.
- Rapport court dans `plans de travail/`, avec la ligne de Nouvelles proposée.
