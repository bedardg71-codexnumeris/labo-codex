# Rapport : l'accueil unique, lot C

30 décembre 2026. Branche `lot/accueil-demarches-c`, empilée sur `lot/accueil-demarches-a-b` (PR 379). PR 380 : elle vise `main` pour avoir son aperçu et contient donc aussi les lots A et B. Cadrage : `CADRAGE-2026-12-29-accueil-unique.md`. Feu vert de codage de Grégoire le 29 déc., 19 h 00.
En brouillon : ni version, ni Nouvelles, ni mise en ligne.

## Ce qui est fait

- **Première ouverture.** L'accueil habituel, avec la démarche « Construire une note » ouverte et deux outils (Annoter, Présences), sous la barre complète.
- **Passage.** Qui vivait dans la vue simple reçoit la démarche, au même avancement (lu dans ses données), et les deux mêmes outils. Rien d'autre n'est écrit. Qui vivait dans la vue étendue garde son accueil, et rien n'y est écrit.
- **Retrait.** La bascule entre les deux vues, la barre et l'accueil de la vue simple, la marque posée dans le fichier à l'enregistrement. Les quatre écrans allégés restent : ce sont les étapes.
- `laboCodex.vue` et `vueDuFichier` ne sont plus que lues. Rien ne les efface : une version précédente, sur un autre appareil, les lit encore.
- Un codex d'avant, ouvert sur un appareil neuf, donne l'accueil de la personne à qui il est.

## Source et stock

L'accueil de départ s'écrit une fois, comme un vrai choix (`demarchesAccueil`, `outilsAccueil`). Un choix déjà rangé, même vide, n'est jamais repris. À l'ouverture d'un codex qui n'en porte pas, seul l'accueil posé d'office sur l'appareil s'en va ; un accueil composé à la main reste.

## Choix pris en codant, à valider

1. La phrase « Tes données restent dans ce navigateur… » va dans le menu Codex, seulement tant qu'aucun codex n'est ouvert (écart avec le point 14 du cadrage).
2. La démonstration garde son accueil de huit cartes ; ce qu'on y change vaut pour la visite.
3. « Par où commencer ? » reste au bas de l'accueil, aussi à la première ouverture.
4. L'Assistance et les infobulles, masquées dans la vue simple, sont maintenant là pour les nouvelles personnes.
5. La ligne « Vue étendue » du menu des services adaptés garde son nom (hors chantier).

## Défauts trouvés par les bancs et corrigés dans le lot

- « Créer ma classe » ne faisait plus rien : une fonction retirée avec la bascule servait encore.
- Un codex d'avant enregistré depuis la vue étendue, ouvert sur un appareil neuf, gardait l'accueil de départ de l'appareil.

## Preuves

- Vitest : 17 146 essais ; un seul rouge (complexité de `chargerCodex`), corrigé, puis rejoué avec les essais voisins (794 verts).
- `tests/integration/accueil-unique-2026-12-30.spec.js` : 12 essais neufs (Chromium). Deux contre-épreuves, chacune rouge là où il faut.
- Le banc des écrans allégés et une quarantaine de bancs voisins, adaptés, sous Chromium. Les rouges qui restent sont les mêmes sur la branche précédente, dans le même conteneur : `bulle-et-bandeau`, `codex-1012-avertissement`, `codex-1012-fichier-d-origine`, `en-tete-epure`, `fiche-composee` D, `lot-j0-bis` « réel », `ortho-lot-3` (une ressource du réseau refusée).
- Essais RETIRÉS, leur objet n'existant plus : bascule, barre et accueil de la vue simple, marque du fichier, masque du `<head>`.

## Retouche après l'essai de Grégoire (29 déc. 2026, 21 h 11 à 21 h 15)

À l'étape « Note finale », il s'attendait à ce que la note provisoire devienne finale. Rien n'y menait : seule la case « Notes finales » des réglages complets le fait, et l'étape montrait un triangle d'alerte permanent. Sa décision (« A ») : un bouton dans l'étape.

- « Rendre les notes finales » coche la case de la pratique (`configuration.notesFinales`) ; « Rouvrir les notes » la décoche. L'étape se coche. Avant, un cercle vide remplace le triangle (`ton: 'neutre'`, chaine-etapes.js).
- Le bouton est plein quand tous les résultats sont inscrits. Avant, il reste offert en contour, avec « Résultats encore à saisir : N. » : un travail jamais remis n'aura pas de résultat, et le geste serait sinon hors d'atteinte. À VALIDER.
- Si plusieurs groupes ont la même pratique, une phrase le dit. À VALIDER : ces trois textes.
- Éprouvé ensuite dans les autres pratiques (Chromium, données fictives) : hybride avec reprise et par spécifications, les notes ne bougent pas ; hybride avec sélection et par standards, ce qui manque vaut 0, puis attend de nouveau quand on rouvre. Deux défauts corrigés : le bouton paraissait même sans aucune note calculée, et un « non remis » comptait comme un résultat à saisir.
- Effets de la case, inchangés : le mot « finale » sur les rétroactions ; en hybride avec une sélection de productions, une terminale sans résultat vaut 0 (pas en hybride avec reprise seulement) ; par standards, une cible sans niveau vaut 0.

## Essais proposés à Grégoire (dans l'aperçu, espace vide ou codex fictif, jamais son vrai codex)

1. Ouvrir l'aperçu de la PR 380 : la démarche est ouverte, deux outils dessous.
2. Retirer la démarche par le bouton de « Tes outils », recharger : elle ne revient pas.
3. Le passage : dans l'aperçu de la PR 379, choisir la vue simple, créer une classe fictive, enregistrer le codex ; l'ouvrir dans l'aperçu de la PR 380. Les étapes faites sont cochées.

## Non éprouvé

Safari et iPad ; un vrai codex ; un codex réellement enregistré par une version précédente (les essais en refabriquent l'état) ; la suite Chromium entière (seuls les bancs touchés ont été joués) ; un lecteur d'écran.
