# Rapport : assemblage de la 1.284.0 — ouverture, Vitest, balayage WebKit ARRÊTÉ au premier banc

Écrit le 22 déc. 2026 à 8 h 15 (Toronto) par la session du Mac. Mandat : `plans de travail/MANDAT-2026-12-22-assemblage-1.284.0.md`, étapes 1 à 3. **Balayage incomplet (4 bancs sur 151), verdict non joué, rien en ligne.**

## En une ligne

`base-lisible-avant-les-modules` (PR 198) est rouge sous WebKit : arrêt demandé par le mandat, point (c). **Il est rouge aussi sur `main` (1.283.0), 3 fois sur 3 de chaque côté : ce n'est pas une régression de la 1.284.0.** L'invariant qu'il tient, vrai sous Chromium, ne l'est pas sous WebKit.

## 1. Ouverture

- `node -v` : v24.18.0 ; `origin/main` = `7781fa755`, sommet = `5672a5027` : conformes ; `main` est un ancêtre de la branche ;
- secteur ; Mac redémarré à 7 h 59 ; charge à 73 à 8 h 01, retombée à 5 à 8 h 05 ; mémoire libre 88 % ;
- arbre `../labo-codex-1.284.0`, branche locale du même nom, `npm ci` fait.

## 2. Vitest

1 115 fichiers, **15 129 / 15 129**, 52 s.

## 3. Balayage (règle 17) : 4 bancs joués sur 151

151 bancs retenus : 60 touchés par l'assemblage et 119 par leur nom, doublons retirés ; les cinq bancs neufs d'abord.

| Banc | Résultat |
|---|---|
| `base-lisible-avant-les-modules-2026-12-22` | **rouge, à l'essai et à la reprise** |
| `bibliotheque-ia-2026-12-22` | 12 verts, 1 sauté |
| `cartouche-import-texte-1059` | 2 verts |
| `cartouche-import-texte-bibliotheque` | 4 verts |

`effacer-luciole-de-cet-appareil` **n'a pas été joué** (il était le suivant). Mémoire libre : 84 %.

### Le rouge : cas 3 de la règle 18 (arrêt)

Ligne 58, espace vide : 346 appels à `db` avant `db-ready`, là où le banc n'attend que son témoin. L'essai du rechargement n'est pas atteint. Banc joué trois fois de chaque côté, sans reprise (copié dans un arbre témoin de `main`, où il n'existe pas) :

| Arbre | Rouges | Lignes reçues en trop |
|---|---|---|
| assemblage (`5672a5027`) | 3 sur 3 | 346 |
| `origin/main` (`7781fa755`) | 3 sur 3 | 319 |

Les appels de `js/skills/bibliotheque-ia.js` (PR 196) sont de ceux que l'assemblage ajoute : 27 lectures, aucune écriture.

Mesure directe sous le WebKit de Playwright (`base-webkit.cjs`), deux passages par adresse :

| Situation | DOMContentLoaded | `db-ready` | Appels avant (assemblage / main) | Écritures avant |
|---|---|---|---|---|
| Espace vide, `file://` et `http://localhost` | 282 à 315 ms | 382 à 427 ms | 346 / 319 | 32 |
| Rechargé | 171 à 214 ms | 201 à 257 ms | 293 (53 une fois) / 266 à 268 | 2 (aucune une fois) |

**Faits.** Sous WebKit, les scripts finissent de se charger avant que la base réponde, sur `main` comme sur l'assemblage. Le commentaire du banc (« AUCUN appel ne part avant `db-ready` ») a été mesuré sous Chromium seulement ; le rapport de la PR 198 disait WebKit non joué. Au rechargement, les deux écritures précoces sont `modifier(grillesTemplates)` et `modifier(echellesTemplates)`, dans un espace vide de grilles.

**Inférence.** La PR 198 a montré, avec `defer`, qu'une lecture trop précoce pouvait faire remplacer une bibliothèque de grilles par ses gabarits, et que `dupliquer-copie-profonde-1298-cache` en rougissait par intermittence. Ce même banc est aux intermittentes WebKit depuis le 14 déc. (#1355, « cause non cherchée »). Les deux pourraient avoir la même cause.

**Ce que je ne sais pas.** Si une donnée réelle a déjà été touchée ainsi dans Safari ; ce que font le Safari du Mac et celui de l'iPad en HTTPS ; ce que deviennent ces deux écritures quand l'espace contient des grilles.

### Recommandation

1. Pour la 1.284.0 : ne pas la retenir pour ce rouge, puisque `main` se comporte de même. Faire du banc un essai Chromium (sauté sous WebKit, motif écrit), ou l'inscrire à `echecsConnus` avec une fiche. Aucun fichier servi ne change. Je ne l'ai pas fait : le mandat demande l'arrêt.
2. À part : une fiche « sous Safari, des modules lisent et écrivent avant que la base soit lisible », à commencer par une mesure du rechargement avec des grilles et #1355.

## État laissé

- Branche d'assemblage : `5672a5027` + ce rapport. Aucun code ni banc modifié.
- Relevés : `~/Library/Caches/labo-codex-verdict/assemblage-1.284.0/` (`balayage.txt`, `balayage.tsv`, `journaux/`, `base-webkit.cjs`, `base-webkit.txt`). Le balayage reprend où il s'est arrêté avec `balayage.sh`.
- Arbre témoin `../labo-codex-1.284.0-temoin-main` (détaché sur `7781fa755`, `node_modules` en lien, copie non suivie du banc), à retirer après l'assemblage.
- Suite : décision sur le banc, puis 147 bancs restants, puis redémarrage, puis verdict.
