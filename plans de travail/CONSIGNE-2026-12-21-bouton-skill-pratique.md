# Consigne : le bouton « Télécharger le skill d'accompagnement » (Conception › Pratiques)

Fil « Constituer une bibliothèque de prompts et de skills » (Opus), 21 déc. 2026. Cadrage : `CADRAGE-2026-12-20-bibliotheque-prompts-et-skills.md` (décisions 12 et 13). **Codage : Fable, PR en brouillon, ni fusion ni mise en ligne.** Version visée : la prochaine, non fixée.

## Ce que Grégoire a décidé

- Le skill « accompagner-pratique-de-notation » (essai réussi le 21 déc. sur le 601-101-MQ) entre dans Luciole d'abord par **un bouton d'exportation**, la bibliothèque viendra plus tard (21 déc., 13 h 59).
- Il travaille **en amont** de l'assistant de pratique (quoi évaluer et pourquoi) ; l'assistant reste en aval (comment calculer).
- **Rien en dur** (21 déc., 14 h 02) : le skill ne suppose aucune échelle (ni IDME ni autre). Le texte de la version 2 respecte déjà cette règle ; le code n'ajoute rien au texte.
- Règles de l'app qui s'appliquent : aucun emoji, seulement les icônes SVG de l'app ; tout mot d'écran neuf est PROPOSÉ jusqu'à sa validation.

## Le texte livré

`plans de travail/SKILL-accompagner-pratique-de-notation-v2.md`, **tel quel, octet pour octet** (frontmatter compris). C'est la version 2 enregistrée par Grégoire dans son compte le 21 déc.

Proposition (à confirmer, voir Q3) : le texte vit dans un module JS (par exemple `js/skills/skill-pratique-notation.js`, une constante exposée sur `window`), pour que le bouton marche hors ligne comme le reste de l'app. Un banc Vitest compare la constante au fichier de `plans de travail/`, octet pour octet, sur le patron de `CONSIGNES_MODELE` (planification-export.js, #963).

## Le geste

1. Dans `#conception-pratiques-notation` (index.html, vers la l. 5358), une zone courte « Préparer ta pratique avec une IA » : un titre, une phrase, le bouton. Emplacement proposé : dans `#accueilPratiques`, sous « Choisis une pratique dans le menu ou crée une nouvelle pratique » (voir Q1).
2. Le bouton télécharge un fichier `accompagner-pratique-de-notation.md` (type `text/markdown;charset=utf-8`), par `FichierSortant.telecharger` (js/fichier-sortant.js). Aucune lecture du stockage, aucune donnée.
3. Un message bref après le clic, par le mécanisme habituel des notifications (pas d'`alert`).

## Mots PROPOSÉS (à valider par Grégoire, un à la fois)

- M1, titre : « Préparer ta pratique avec une IA »
- M2, phrase : « Ce fichier guide l'IA de ton choix : elle t'accompagne, une question à la fois, pour fixer tes cibles, tes critères et ta famille de pratiques. Il ne contient aucune de tes données. L'assistant de pratique prend ensuite le relais pour les réglages. »
- M3, bouton : « Télécharger le skill d'accompagnement »
- M4, message après le clic : « Fichier téléchargé : donne-le à l'IA de ton choix. »

## Questions à Grégoire (avant le codage)

- **Q1, l'emplacement.** Dans l'accueil de Pratiques (visible seulement quand aucune pratique n'est ouverte), ou aussi à côté de « + Nouvelle pratique » (toujours visible) ? Recommandé : l'accueil seulement, pour ne pas charger la rangée.
- **Q2, le format.** Un fichier `.md` seul (se colle dans n'importe quelle IA ; à vérifier : ce que l'import de skills de Claude accepte), ou aussi une archive `.zip` contenant `accompagner-pratique-de-notation/SKILL.md`, forme attendue par plusieurs plateformes de skills (JSZip est déjà dans `libs/`) ? Recommandé : le `.md` seul d'abord, et vérifier l'import de Claude avant d'ajouter le `.zip`.
- **Q3, la source du texte.** Module JS + banc octet pour octet (recommandé), ou fichier statique servi par Netlify et lu au clic (plus simple, mais dépend du réseau) ?

## Preuves attendues dans la PR

- Vitest : le banc d'égalité du texte ; le nom et le type du fichier.
- Playwright Chromium : le bouton est là dans l'accueil de Pratiques, le clic lance un téléchargement dont le contenu égale le fichier de référence. WebKit au verdict du Mac.
- Jetons `?v=` : laissés à l'assemblage, à signaler dans la PR.
- Rapport court dans `plans de travail/`, avec la ligne de Nouvelles proposée.
