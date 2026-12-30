# Rapport d'étape : verdict WebKit de la 1.315.0 — ARRÊT, aucun jeton

Écrit le 30 déc. 2026 (heure du Mac), par la session de Claude Code du Mac. Mandat : `plans de travail/MANDAT-2026-12-30-assemblage-1.315.0.md`.

**Un rouge neuf, qui est un défaut de la 1.315.0 : dans l'éditeur de grilles, le menu « Type » tombe 2,85 px plus bas que les champs Nom et Description (0,80 px dans la version en ligne).** Commit joué : `48a6247d7`. Sept demi-morceaux sur quarante sont joués ; le verdict est arrêté et sera à refaire de zéro après le correctif. Rien n'est fusionné, mis en ligne ni poussé sur `main`.

## 1. Ouverture

| Mesure | Valeur |
|---|---|
| Dernier redémarrage | 30 déc., 14 h 33 min 9 s |
| Node, Playwright | 24.18.0, 1.60.0 |
| Mémoire libre | 88 % |
| Charge avant Vitest | 6,87 |
| Alimentation | secteur |
| Autre vérification en cours | aucune |

`origin/main` (`911a6ae7b`) est l'ancêtre du sommet ; ni l'un ni l'autre n'a bougé. État précédent du verdict rangé, rien d'effacé.

## 2. Vitest

17 507 verts sur 17 507, 1 242 fichiers.

## 3. Bancs du point 3

Quarante-sept bancs : 277 verts au premier essai, 5 au second, 15 sautés, aucun rouge.

- Neuf bancs neufs : 33 verts au premier essai, `moyenne-du-groupe-2026-12-30` compris.
- `bulle-et-bandeau-2026-11-23` : vert au premier essai.
- Au second essai : `entree-demo-2026-11-30:159` en deux formats (ligne 125), `parcours-2-ma-classe-2026-11-09:236` (ligne 214), `seuils-une-source:30` (ligne 47), instructions connues ; `vue-simple:1868`, délai de 30 s à l'ouverture de la page (`page.goto`), cause non mesurée.

## 4. Verdict : sept demi-morceaux sur quarante

| Demi | Durée | Verts / second essai / rouges / sautés | Mémoire libre |
|---|---|---|---|
| 1a | 275 s | 58 / 1 / 0 / 5 | 80 → 76 % |
| 1b | 245 s | 73 / 1 / 0 / 2 | 79 → 79 % |
| 2b | 222 s | 96 / 1 / 0 / 1 | 79 → 78 % |
| 2a | 260 s | 84 / 1 / 0 / 2 | 78 → 77 % |
| 3a | 299 s | 67 / 1 / 0 / 3 | 77 → 76 % |
| 3b | 506 s | 123 / 2 / 1 / 4 | 76 → 72 % |
| 4a | 222 s | 57 / 1 / 0 / 6 | 72 → 65 % |

### 4.1 Le rouge

`grilles-sous-criteres-condense.spec.js:132` (1440 × 900), ligne 138 : 3 px d'écart pour 2 permis, aux deux essais. Rejoué seul : trois rouges sur trois sur `48a6247d7`, trois verts sur trois sur `911a6ae7b`.

Mesure par une sonde hors du dépôt, même grille fictive, 1440 × 900 (haut / hauteur en px, police) :

| Champ | En ligne `911a6ae7b` | 1.315.0 `48a6247d7` | 1.315.0 avec `vertical-align: top` |
|---|---|---|---|
| `#nomGrilleTemplate` | 492,02 / 44, 16 px | 490,83 / 44, 14 px | 488,56 / 44, 14 px |
| `#typeGrille` | 492,82 / 25, 16 px | 493,68 / 22, 14 px | 488,56 / 22, 14 px |
| `#descriptionGrille` | 492,02 / 44, 16 px | 490,83 / 44, 14 px | 488,56 / 44, 14 px |
| **Écart** | **0,80 px** | **2,85 px** | **0 px** |

Règle essayée : `.groupe-form > label + .controle-form { vertical-align: top }`. Son effet sur les autres écrans n'est pas mesuré.

**Cause.** Mesuré : la police passe de 16 à 14 px, l'alignement est sur la ligne de base, et l'écart disparaît quand on aligne par le haut. La police vient du changement de `.controle-form` dans `styles.css`.

**Autre fait, déjà vrai en ligne** : sous le WebKit du Mac, le menu « Type » mesure 25 px de haut, contre 44 px pour ses voisins (22 px en 1.315.0). La règle essayée aligne le haut, pas la hauteur.

### 4.2 Verts au second essai

- Instruction connue : `exports-2026-12-01:58` (114), `grilles-sous-criteres-condense:53` (88), `parcours-2-ma-classe-2026-11-09:236` (214).
- Délai dépassé, essai absent de mes relevés de la 1.303.0 à la 1.314.0 (ceux de la 1.313.0 manquent), cause non mesurée : `texte-troue-paliers-projection:99` (1a), `tableau-blanc-planche:275` (1b, `tableau-blanc-video.js` ligne 64), `grille-nom-critere-large-1126:34` (2b), `source-unique-codes:75` (3a), `vue-simple:1008` (3b).

### 4.3 Points d'attention

Aucun rouge ne touche une note, les données d'avant ou l'anonymisation, dans la partie jouée. Règle 18 : cas 3, donc arrêt ; ce n'est pas un banc à accorder, le point 3 bis ne s'applique pas.

## 5. Mémoire

65 % après le 4a, 67 % dix minutes plus tard, sous le seuil de 70 %. Aucun demi-morceau n'a été lancé ensuite et le reste n'a pas été joué en reconnaissance. À 67 %, j'ai seulement joué l'essai rouge seul (six passages de quelques secondes) et la sonde : la mémoire est restée à 67 %. **Un redémarrage est nécessaire avant le prochain verdict.**

## 6. Suite

1. Correctif de `styles.css` par le fil d'assemblage, et nouveau sommet.
2. Redémarrage du Mac par Grégoire.
3. Verdict de zéro sur le nouveau sommet.

Les arbres `../labo-codex-1.315.0` et `../labo-codex-base` (sur `911a6ae7b`) restent en place pour ce passage.
