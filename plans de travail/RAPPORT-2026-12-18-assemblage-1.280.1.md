# Rapport : verdict WebKit de la 1.280.1 — première partie (ouverture, Vitest, balayage)

Écrit le 18 déc. 2026 à 12 h 32 (Toronto) par la session du Mac. Mandat : `plans de travail/MANDAT-2026-12-18-assemblage-1.280.1.md`, étapes 1 à 3 seulement.

**En une ligne** : Vitest vert ; balayage joué à 67 bancs sur 67 sous WebKit, sans rouge hors base ; aucun cas de délégation (règle 18) ; aucune retouche, le sommet reste `96ce7823d`. Le verdict n'est pas commencé, rien n'est parti sur `main`. **Arrêt ici : Grégoire redémarre le Mac avant le verdict.**

## 1. Ouverture (12 h 01)

| Point | Attendu | Mesuré |
|---|---|---|
| `node -v` | ≥ 22.12 | v24.18.0 |
| `origin/main` | `8a3a152` | `8a3a152c6` |
| Sommet de `origin/assemblage/1.280.1-2026-12-18` | `96ce7823d` | `96ce7823d` |
| `main` ancêtre de la branche | oui | oui |
| `version.json` | 1.280.1 | 1.280.1, build 1218-1145 |
| Mémoire libre | — | 87 % |
| Chrome, Teams, Drift | fermés | fermés (seul le pilote audio de Teams tourne) |
| Alimentation | secteur | **batterie à 63 % à 12 h 01** ; secteur dès 12 h 02 |

**Écart nommé** : le Mac était sur batterie à l'ouverture. Signalé à Grégoire ; le Mac était branché avant la fin de Vitest (12 h 02). Le balayage n'a commencé qu'à 12 h 07, sur secteur, une fois la charge du redémarrage retombée sous 6.

Arbre à part `../labo-codex-1.280.1`, branche locale `assemblage/1.280.1-2026-12-18` ; `npm ci` dans `tests/`.

## 2. Vitest entier (12 h 01 à 12 h 02)

Depuis `tests/`, sous `caffeinate -i` : **1 099 fichiers, 14 773 essais verts sur 14 773**, 55 s. Même compte que dans le nuage.

## 3. Balayage (règle 17), sous WebKit, un banc à la fois, de 12 h 07 à 12 h 28

Sous `caffeinate -i`, gardes avant chaque banc (charge ≤ 6, mémoire libre ≥ 60 %, aucun reste de Playwright), chien de garde à 420 s par banc. Aucune garde refusée, aucun banc coupé.

Bancs de `tests/integration` dont le nom contient `codex`, `ouvr`, `import`, `charg`, `recharg`, `fusion`, `archive`, `reserve`, `demo`, `parcours-6` ou `ipad` : **67 bancs, 67 joués**.

**247 essais verts, 2 rouges (2 connus), 5 verts au second essai, 1 sauté ; 20 minutes de bancs.**

### 3.1 Rouges : 2, tous deux à la base

`demo-deja-ouverte-troisieme-groupe-2026-11-23`, à 1180 × 900 et à 820 × 1180 : inscrits à `echecsConnus` de `scripts/playwright-baseline.json`, parmi les 22 rouges de la 1.280.0. Non rejoués sur `main` : ce sont des rouges de la base, pas des rouges à départager.

### 3.2 Verts au second essai : 5, hors base

- `entree-demo-2026-11-30` (4 essais) : déjà vus au second essai aux balayages de la 1.277 à la 1.280.
- `bulle-largeur-ipad-2026-11-12`, « L1 · 820 × 1180 · mouse » : au premier essai, le compteur de la bulle dit « 3 sur 8 » quand le banc attend « 4 sur 8 » (15 s) ; vert au second essai. Le banc ne touche ni l'ouverture d'un codex ni `js/codex.js`. À regarder s'il rougit au verdict.

### 3.3 Points d'attention du mandat

- (a) Fenêtre « Ferme cet onglet » : **aucun banc d'intégration ne bute dessus**. Aucun fichier de `tests/integration` ne porte « Ferme cet onglet » ni « Recharger sans fermer » ; seule la sentinelle Vitest `sentinelle-ipad-fermer-onglet-2026-12-18.test.js` les éprouve (verte, § 2). Les bancs qui attendent « Recharger » après une ouverture (`codex-1012-*`, `lot-i-bis-*`) sont verts. La fenêtre neuve n'a donc **pas été vue dans un navigateur** par ce balayage : elle reste à voir sur un iPad réel.
- (b) Ouverture incomplète : `lot-g-codex-ipad-echec-se-dit` 3 / 3, `codex-1011-ouvert-sans-espace` 6 / 6. Inchangée.
- (c) `ortho-parcours-ouvrir-ton-service` : 5 / 5 du premier coup, l'essai à 1180 × 690 (#1357) compris.

### 3.4 Mémoire

86 % au départ, 84 % au 50ᵉ banc, creux à 74 % vers le 61ᵉ, 82 % à la fin. `demo-deja-ouverte-troisieme-groupe` : 84 → 82 %.

## 4. Délégation (règle 18)

Aucun cas. Aucun banc retouché, aucun fichier servi changé.

## 5. Pour la reprise (verdict, étape 4)

1. Mac redémarré, sur secteur, Chrome, Teams et Drift fermés.
2. Sommet : celui de ce rapport sur `assemblage/1.280.1-2026-12-18` (seul ce fichier s'ajoute à `96ce7823d`).
3. Arbre `../labo-codex-1.280.1` déjà prêt (`npm ci` fait).
4. Base attendue : les 22 rouges de la 1.280.0, et `ortho-parcours-ouvrir-ton-service` à 1180 × 690 en intermittent.
5. Relevés de cette session : `~/Library/Caches/labo-codex-verdict/assemblage-1.280.1/` (`balayage.tsv`, `journaux/`, `bilan.mjs`).
