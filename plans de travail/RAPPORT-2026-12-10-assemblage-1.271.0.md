# Rapport — verdict WebKit de la 1.271.0 (10 décembre 2026)

**Issue : verdict SUSPENDU par la garde de mémoire après le demi-morceau 4a. Aucun rouge hors base jusque-là. Rien n'est parti** (consigne du fil d'assemblage reçue à 23 h 51 : même verte, la 1.271.0 ne part pas, les Nouvelles attendent la relecture de Grégoire). `main` reste à `89c7dc920` (1.270.0).

**Sommet jugé : `799780a43`** (`662036236` + une retouche de banc, règle 18 point 2, § 3). Ce rapport est poussé par un commit fait à côté (plomberie git) : l'arbre `../labo-codex-1.271.0` reste sur `799780a43`, pour que la reprise ne remette pas l'état du verdict à zéro.

**Dernier demi-morceau joué : 4a** (rapport reçu). **Reprise : au demi-morceau 4b**, après redémarrage du Mac, sur le même sommet `799780a43`, par `~/Library/Caches/labo-codex-verdict/assemblage-1.271.0/suivant.sh` (un demi-morceau par appel ; 5b, 8b, 9b et 17b refusés par ce script, à jouer par `node verdict-pas-a-pas.mjs <racine> jouer <k> 20 <a|b>`). Ne PAS lancer `pas.sh 1 a` (il remettrait l'état à zéro).

## 1. Ouverture (9 déc., 23 h 51)

| Mesure | Attendu | Mesuré |
|---|---|---|
| `origin/main` | `89c7dc920` | `89c7dc920` |
| `origin/assemblage/1.271.0-2026-12-10` | `662036236` | `662036236` |
| `main` ancêtre de la branche | oui | oui |
| `version.json` | 1.271.0, build `1209-2339` | 1.271.0, build `1209-2339` |
| Mac | — | démarré depuis 2 h 50 (non redémarré), secteur, 86 % libre |

Chrome, Teams et Drift fermés ; l'application Claude ouverte (session pilotée à distance). Arbre à part `../labo-codex-1.271.0`, branche locale du même nom, `tests/node_modules` lié à celui de l'arbre principal (verrou identique à `main`).

## 2. Vitest et équivalence

Vitest entier depuis `tests/` : **14 051 / 14 051**, 1 045 fichiers, 57 s (même compte que le nuage). Équivalence : **96 cas** (cumulative) et **213 cas** (hybride), verts.

## 3. Balayage large (règle 17) — 99 / 99

99 bancs : ceux dont le nom contient l'un des 18 mots du mandat, plus les six bancs modifiés par la branche (`anonymisation-accueil-ce-qui-ressort`, `anonymisation-vue-ortho-bascule`, `codex-1012-ancien-zip-par-la-case`, `en-tete-epure-2026-11-07`, `lot-g-codex-ipad-echec-se-dit`, `parcours-1-et-2-2026-11-08`), doublons retirés. Un à un sous WebKit, `caffeinate -i`, gardes de charge (6) et de mémoire (60 %) avant chacun, de 23 h 57 à 0 h 20. Mémoire 84 % → 77 %. **96 verts, 3 rouges.**

- **Deux rouges de la base** : `lot-a-anonymisation-enregistre` (R5, ligne 416) ; `profil-942-lecon-manquee` (ligne 122, Engagement en anonymisation).
- **Un rouge hors base, retouché (règle 18, point 2)** : `1007-codex-a-part-avant-suppression`, ligne 350 (« X1, feuille de partage (iPad) »), deux essais. Le correctif `641a48bcf` (phrase de l'espace libre de l'iPad, contenu validé de la 1.271) ajoute au message d'échec « Si la feuille de partage est restée vide, vérifie l'espace libre de ton iPad (Réglages › Général › Stockage). » ; le banc attendait l'ancien message. Précédent au dépôt : le même commit a retouché `lot-g-codex-ipad-echec-se-dit` de la même façon. Aucun fichier servi ne change. Preuve : rouge avant (l'ancienne attente contre le nouveau texte), 7 / 7 après. Commit `799780a43`, poussé sur la branche d'assemblage.
- **Intermittents (verts au second essai)** : `aide-exporter-archiver-893`, `exports-2026-12-01`, `grilles-sous-criteres-condense`, `ortho-menu-vue-orthopedagogie`. Comparés à `main` (`89c7dc920`, arbre `../labo-codex-1.270.0`), ×5 sans reprise : `ortho-menu…:181` 10 / 10 sur la branche et 10 / 10 sur `main` ; `grilles-sous-criteres-condense:52` **4 rouges sur 5 sur la branche ET 4 sur 5 sur `main`** (déjà aux intermittentes de la base). Les deux premiers sont des intermittents déjà vus aux rapports précédents.

## 4. Verdict sous WebKit (1a à 4a, de 0 h 24 à 0 h 55)

| Demi-morceau | Durée | Mémoire libre | Compresseur |
|---|---|---|---|
| 1a | 269 s | 77 → 76 % | 1 986 → 2 334 Mo |
| 1b | 285 s | 76 → 72 % | 2 334 → 3 046 Mo |
| 2a | 188 s | 72 → 70 % | 3 044 → 3 354 Mo |
| 2b | 189 s | 70 → 66 % | 3 304 → 3 831 Mo |
| 3a | 396 s | 66 → 65 % | 3 825 → 4 024 Mo |
| 3b | 129 s | 65 → 65 % | 4 020 → 3 992 Mo |
| 4a | 365 s | **65 → 51 %** | 3 991 → 6 070 Mo |

La garde de `pas.sh` arrête la suite sous 60 % ; je ne l'ai pas forcée. 4a (`je-regarde-lire-ta-classe`) coûte encore 14 points à lui seul, comme au relais de la 1.269.0. Le verdict a commencé sans redémarrage, après le balayage (77 %) : le relais disait déjà qu'il ne tient d'un bout à l'autre que juste après un redémarrage.

**Rouges de 1a à 4a : tous connus de la base** (`parcours-8-commentaires` 820 px, `palette-evaluation-compacte` la bulle, `je-regarde-commentaires` B ×2). **Verts au second essai, hors base** (tolérés) : `planif-menu-vue` (couleur de fond), `parcours-7-lire-ta-classe` (étape 4 → 6, 1180 sombre), `presences-lot-d-enregistrement` (b)(a), `tampons-masques-bibliotheque-1216`, `parcours-8-commentaires` (étape 8 sautée), `parcours-fleches` (zoom au pincement), `exports-2026-12-01` (A), `palette-evaluation-un-defilement-1214` ; `grilles-sous-criteres-condense` (intermittent de la base). Plusieurs déjà vus aux verdicts de la 1.270.0.

## 5. Délégation (règle 18)

Un cas, point 2 : la retouche du banc `1007-codex-a-part-avant-suppression` (§ 3).

## 6. Pour la reprise

1. Redémarrer le Mac, laisser la charge retomber sous 6, Chrome fermé.
2. Reprendre au **4b** sur `799780a43` (arbre `../labo-codex-1.271.0`, inchangé) par `suivant.sh`, puis `juger 20`. Le balayage et Vitest sont faits sur ce sommet : ne pas les rejouer.
3. Mise en ligne : NON, même au jeton vert, tant que Grégoire n'a pas relu les Nouvelles de la 1.271 (consigne du 9 déc., 23 h 51). Au jeton vert, `main` pourra avancer sur ce commit de rapport (il n'ajoute que ce fichier de `plans de travail/`), ou sur `799780a43`.

Outils et journaux : `~/Library/Caches/labo-codex-verdict/assemblage-1.271.0/` (balayage.tsv, journaux/, rouges.mjs, suivant.sh, copie de passages-verdict.tsv).
