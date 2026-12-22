# Consigne : la bibliothèque IA (onglet « Skills IA » de Conception)

Fil « Constituer une bibliothèque de prompts et de skills » (Opus), 21 déc. 2026, 22 h 20 à 22 h 29 (Toronto). Cadrage : `CADRAGE-2026-12-20-bibliotheque-prompts-et-skills.md` (§ 2 et § 5). Visée : **1.284** (contenu-1.284). **Codage : Fable, PR en brouillon, ni fusion ni mise en ligne.**

**Prérequis** : la 1.283 en ligne (elle porte la PR 186 : zone « Préparer ta pratique avec une IA », module `js/skills/skill-pratique-notation.js`, `window.SkillPratiqueNotation`, fixture et empreinte). Partir de `main` après la 1.283. Cette consigne GÉNÉRALISE ce module ; elle ne le duplique pas.

## Décisions de Grégoire (21 déc.)

1. **Même cadre que les autres bibliothèques** (22 h 22) : page de sous-onglet comme Grilles ou Échelles (rangée « Consulter la bibliothèque » + menu de sélection + fiche), fenêtre `BibliothequeUI.creerFenetreDeuxColonnes` (`js/bibliotheque-ui.js`, #1154).
2. **Les deux colonnes** (22 h 26) : à gauche **« Fournis par Luciole »** (à la place de « Dans ce trimestre » : un skill ne dépend pas d'un trimestre), non modifiables ; à droite **« Dans ta bibliothèque »** : les copies et les skills reçus. En v1 : **« Garder une copie »** d'un skill fourni, et **texte modifiable** dans la fiche d'une copie.
3. **Menus de section** (22 h 27) : chaque skill porte sa **section** (Pratique, Échelle, Grille, Cartouche ; fixée pour un fourni, choisie pour une copie ou un reçu). Dans chaque section, la zone « … avec une IA » devient un **menu** des skills de cette section, avec les deux gestes pour celui qui est choisi. Le contenu du menu est réglé par la bibliothèque : case **« Offrir dans la section »** (cochée par défaut) et étoile **« Par défaut »** (une seule par section, présélectionnée dans le menu).
4. **Échange** (22 h 28) : le même **.zip** que pour Claude (dossier `<nom>/SKILL.md`), ou un simple **.md**. « Importer » **montre le texte en entier avant d'accepter** (risque des consignes cachées dans un skill reçu). Si le fichier ne dit pas sa section, Luciole la demande.
5. **Nom de l'onglet** (22 h 29) : **« Skills IA »** ; titre de la fenêtre : « Bibliothèque IA ». Ajout d'un huitième sous-onglet à `configurationsOnglets` (`js/config.js`, zone protégée) **autorisé par Grégoire le 21 déc. à 15 h 27** (« centralisé dans une bibliothèque IA unique sous un onglet de Conception ») ; à consigner au commentaire, comme pour les autres entrées.
6. Le skill de pratique reste offert dans la **vue simple** (écran Pratique de notation) en plus de la vue complète (15 h 27) ; son menu suit la même règle (section Pratique).
7. Règles de l'app : aucun emoji, seulement les icônes SVG ; tout mot neuf est PROPOSÉ jusqu'à validation ; rien en dur (aucune échelle supposée dans les textes ; les skills le respectent déjà).

## Les quatre skills fournis

Textes de référence, copiés du compte de Grégoire le 21 déc. vers 22 h 30, **tels quels, octet pour octet** :

| Section | Fichier | Nom |
|---|---|---|
| Pratique | `SKILL-accompagner-pratique-de-notation-v2.md` | accompagner-pratique-de-notation |
| Échelle | `SKILL-construire-echelle-de-performance.md` | construire-echelle-de-performance |
| Grille | `SKILL-construire-grille-de-criteres.md` | construire-grille-de-criteres |
| Cartouche | `SKILL-construire-cartouche-de-retroaction.md` | construire-cartouche-de-retroaction |

Même patron que la PR 186 : texte dans un module JS, copie en `tests/fixtures/skills/` + empreinte SHA-256, banc d'égalité (le cliquet `sentinelle-ci-paths-ignore` interdit à un test de lire `plans de travail/`). Grégoire les assume comme exemples perfectibles (Q1, 22 h 31).

Chaque fiche dit aussi ce que le skill **reçoit** (le résumé du maillon précédent) et ce qu'il **remet**, et où l'importer :
- Pratique → résumé à saisir à la main (pas d'import encore) ; Pratiques.
- Échelle → JSON ; Conception › Échelles › bibliothèque › Importer.
- Grille → résumé .md + JSON `{grilles:[…]}` ; Conception › Grilles › bibliothèque › « Importer des grilles ».
- Cartouche → .md (lignes `**<critère> (<code>)** : …`) ; dans une cartouche ouverte, « Importer depuis un fichier texte » (#1059 corrigé dans le même lot 1.284).

## Stockage (supposition de Claude, dite à Grégoire, non contredite)

- Fournis : dans le code (module), jamais écrits dans le stockage.
- Copies, reçus, case « Offrir », étoile « Par défaut » : dans le codex, clé globale (hors trimestre), comme les bibliothèques de grilles ; à inscrire dans `docs/DATA-OWNERSHIP.md`. Exportés avec le codex ; jamais dans la démo.
- Un skill fourni peut recevoir l'étoile ou être décoché sans être copié : ces deux réglages se rangent à part, par nom de skill.

## Les gestes

- **Page « Skills IA »** : « Consulter la bibliothèque », menu de sélection (fournis puis les tiens, groupés par section), fiche : nom, section, à quoi il sert (sa `description`), reçoit, remet, où importer, case « Offrir dans la section », étoile « Par défaut », gestes « Pour Claude (.zip) » et « Pour une autre IA (copier le texte) », texte du skill (lecture seule pour un fourni ; champ modifiable pour une copie, enregistrement par le témoin commun « Enregistré »).
- **Fenêtre « Bibliothèque IA »** : colonnes de la décision 2 ; rangées avec « Garder une copie » (fourni → ta bibliothèque), « Exporter (.zip) », « Retirer » (copie ou reçu seulement) ; menu Fichiers : « Importer un skill » (.zip, .md) avec l'aperçu du texte entier et le choix de la section si absente.
- **Menus de section** : Pratiques (accueil de la vue complète, et écran Pratique de la vue simple), Échelles, Grilles, Cartouches. Emplacement à proposer à Grégoire avec captures à 1180 pour Échelles, Grilles, Cartouches (patron : la zone de la PR 186).
- **Validation à l'import** : frontmatter YAML avec `name` et `description` exigés ; refus clair sinon. Texte inséré par `textContent`, jamais en HTML. Taille plafonnée (proposé : 200 Ko). Le .zip est lu par JSZip ; seul `SKILL.md` (ou `skill.md`) du dossier est lu ; tout autre fichier (script, etc.) est **refusé**, conforme à « texte seulement, sans script » (13 nov.).

## Mots PROPOSÉS (à valider par Grégoire, un lot à la fois)

- Onglet : « Skills IA » (validé). Fenêtre : « Bibliothèque IA » (validé).
- Colonnes : « Fournis par Luciole » / « Dans ta bibliothèque » (validés) ; phrases sous les titres à proposer.
- Fiche : « Reçoit », « Remet », « S'importe dans », « Offrir dans la section », « Par défaut ».
- Gestes : « Garder une copie », « Exporter (.zip) », « Importer un skill », « Retirer ».
- Aperçu d'import : titre et phrase à proposer (dire qu'un skill reçu se lit en entier avant d'être accepté).
- Titres des zones de section : sur le patron validé « Préparer ta pratique avec une IA » (échelle, grille, cartouche à proposer).

## Questions à Grégoire avant le codage

- **Q1, TRANCHÉE** (21 déc., 22 h 31) : « Ils sont des exemples perfectibles et je l'assume. » Ces textes partent tels quels ; une version suivante changera ensemble module, fixture et empreinte.
- **Q2, TRANCHÉE** (22 h 32) : case « Offrir » et étoile dans le CODEX (suivent la sauvegarde, tous les appareils).
- **Q3, TRANCHÉE** (22 h 32) : oui, la fiche d'une copie dit « Modifié à partir de : <nom> » ; simple mention (gardée à l'export et à l'import), sans lien qui ferait suivre l'original.

Les mots PROPOSÉS ci-dessus se valident pendant le codage, avec captures à 1180, sur le patron de la PR 186.

## Preuves attendues

- Vitest : égalité des quatre textes (fixtures + empreintes) ; lecture du .zip et du .md (frontmatter exigé, fichier hors SKILL.md refusé, taille) ; règle d'une seule étoile par section ; menu d'une section = skills cochés de cette section.
- Playwright Chromium : onglet présent ; fenêtre à deux colonnes ; garder une copie, la modifier, l'exporter et la réimporter (aperçu, section) ; menu d'une section suit la case et l'étoile. WebKit au verdict du Mac.
- Jetons `?v=` laissés à l'assemblage ; rapport court dans `plans de travail/` avec la ligne de Nouvelles proposée.
