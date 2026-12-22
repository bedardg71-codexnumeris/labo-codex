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

## 4. Reprise : `base-lisible` inscrit à la base, puis second arrêt sur `effacer-luciole-de-cet-appareil`

Consigne du fil d'assemblage (8 h 12) : inscrire `base-lisible-avant-les-modules` à `echecsConnus` sans le sauter, puis reprendre. Fait, commit `60b90966d` (cas 1 de la règle 18, fiche #1363 écrite par le fil d'assemblage).

**`effacer-luciole-de-cet-appareil` : 18 verts, 1 rouge à l'essai et à la reprise.** Le mandat, point (b), en fait un arrêt et jamais un cas 2. Balayage : 5 bancs joués ; `dupliquer-copie-profonde-1298-cache` (#1355) et les autres ne le sont pas.

Le rouge : « 5 · second onglet ouvert avec une écriture en attente : rien ne revient », en `file://` seulement (ligne 327 : le second onglet ne quitte jamais l'application). Le banc n'existe pas sur `main`, la fonction non plus.

| Mesure sous le WebKit de Playwright | `http://localhost` | `file://` |
|---|---|---|
| Essai 5 | vert (balayage, puis 3 sur 3 sans reprise) | rouge 2 sur 2 |
| Un message `BroadcastChannel` arrive à l'autre onglet (`canal.cjs`) | 3 sur 3 | 0 sur 3 |
| Le premier onglet affiche | effacé | **effacé** |
| Ce qui reste environ 3 s plus tard (2 passages) | rien | la base `MonitoragePedagogique` et 2 clés, réécrites par le second onglet |

**Faits.** Sous WebKit, deux onglets ouverts en `file://` ne se parlent pas par `BroadcastChannel`. Le second onglet n'est donc pas prévenu, continue d'écrire, et des données reviennent après que le premier a dit que tout était effacé. Les clés revenues sont celles que le banc écrit toutes les 150 ms. Les huit autres essais en `file://` sont verts, tous ceux en `http` aussi.

**Inférence.** Le site en ligne, en HTTPS, devrait se comporter comme `http`. Le risque touche une Luciole ouverte comme fichier dans Safari, avec deux onglets. Le rapport de la PR 197 connaissait ce comportement (« Sans `BroadcastChannel` »), mais pour de très vieux navigateurs seulement.

**Ce que je ne sais pas.** Ce que fait le vrai Safari (Mac et iPad), en fichier comme en HTTPS ; si quelqu'un ouvre encore Luciole comme fichier.

### Deux voies

1. **Corriger avant la 1.284.0** (fichier servi, dans le nuage). Recommandé : le geste promet que tout est effacé. L'événement `storage` ne suffit pas comme relais, il n'arrive pas non plus en `file://` (`canal.cjs`). Piste non essayée : une clé `localStorage` que chaque onglet relit avant d'écrire, puisque la clé, elle, est vue par l'autre onglet ; ou, en `file://`, une phrase à l'étape 2 qui demande de fermer les autres onglets (texte à valider par Grégoire).
2. **Accepter la limite** en `file://` : essai 5 inscrit à la base, fiche au BACKLOG, 1.284.0 inchangée.

État : `60b90966d` + ce complément. Aucun fichier servi modifié. Mémoire libre 86 %.
