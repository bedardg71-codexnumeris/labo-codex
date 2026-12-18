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

---

# Seconde partie : verdict WebKit sur `b28c1c5ff`, de 13 h 54 à 16 h 29 (Toronto)

**En une ligne** : verdict **VERT**, code 0. **2 266 essais en 20 morceaux : 2 219 verts, 25 au second essai, 22 rouges (22 connus), 0 neuf, 67 sautés.** Jeton écrit pour `b28c1c5ff`. Aucun cas de délégation.

## V1. Reprise (13 h 49)

Mac redémarré, sur secteur, mémoire libre 89 %, Chrome, Teams et Drift fermés. `origin/main` = `8a3a152`, sommet de la branche = `b28c1c5ff` (le rapport du balayage, seul ajout à `96ce7823d`). Charge du redémarrage retombée sous 6 à 13 h 54.

## V2. Les 40 demi-morceaux

Un à la fois, au premier plan, sous `caffeinate`, par la commande directe (`node verdict-pas-a-pas.mjs <racine> jouer <k> 20 <a|b>`), gardes vérifiées avant chacun (charge ≤ 6, mémoire libre ≥ 60 %, aucun reste). Aucun demi-morceau coupé, aucune garde refusée. Les trois lourds joués en dernier : 11a (466 s), 18a (360 s, avec `nous-faisons-recevoir`), 16a (313 s, avec `nous-faisons-evaluer`). Le plus long : **8a, 566 s** (code 0).

Mémoire libre : 88 % au départ, entre 80 et 86 % tout du long, un creux à 69 % avant 13b (remonté seul à 80 %), 81 % à la fin.

## V3. Rouges : 22, tous à `echecsConnus`, les mêmes qu'à la 1.280.0

`accueil-epure` (pied de page), `aide-lot-2c-bis-1152`, `demo-deja-ouverte-troisieme-groupe` (2), `groupe-nomme-son-cours-872b`, `je-regarde-commentaires` (2), `je-regarde-lire-ta-classe` (2), `je-regarde-recevoir` (2), `lot-a-anonymisation-enregistre`, `nous-faisons-recevoir` (2), `palette-evaluation-compacte`, `parcours-8-commentaires`, `perspective-coins` (A2), `pied-de-page-et-assistance` (4), `profil-942-lecon-manquee`.

`ortho-parcours-ouvrir-ton-service` à 1180 × 690 (#1357) : **vert** dans son demi-morceau (6b).

## V4. Verts au second essai : 25 (aucun n'est un rouge)

Un seul touche le mécanisme du lot : **`lot-i-bis-la-case-ouvre-un-codex`, essai (4)** « ouvert par la case, le codex ne garde pas le fichier d'un codex ouvert avant par le menu » : vert au second essai au verdict, et 5 / 5 du premier coup au balayage (12 h 2x). Pas rejoué sur `main` : ce n'est pas un rouge. À regarder s'il revient.

Les autres, hors du lot : `entree-demo` (3), `statut-incomplet-travail-en-cours` (2), `aide-exporter-archiver-893`, `carte-aide-materiel` (I4), `comptes-erreurs-stock-1142`, `copie-demo-bibliotheque-31-oct`, `cours-depuis-un-devis`, `critere-algorithmique-dit-vrai`, `evaluer-868-avec-ou-sans-copie`, `exports-2026-12-01`, `grilles-sous-criteres-condense` (intermittent de la base), `je-regarde-donnees`, `palette-evaluation-un-defilement-1214`, `palette-retroaction-compacte`, `par-standards-lots-3-4`, `parcours-5-monter-ton-cours`, `parcours-5-nous-faisons`, `parcours-fleches`, `presences-lot-d-enregistrement`, `registre-longitudinal-915`, `texte-troue-reperes-enonces`. `bulle-largeur-ipad` (second essai au balayage) : vert du premier coup au verdict.

Réparées signalées par le jugement (à la base, vertes ici) : `carte-aide-materiel` I1 à 1180 × 820, `nous-faisons-evaluer` à 1180 × 820.

## V5. Délégation (règle 18)

Aucun cas. Aucun banc retouché, aucun fichier servi changé depuis `96ce7823d`.

## V6. Ce que le verdict ne dit pas

La fenêtre « Ferme cet onglet » n'est ouverte par aucun banc d'intégration : seule la sentinelle Vitest l'éprouve. Elle reste à voir sur un iPad réel.

Relevés : `~/Library/Caches/labo-codex-verdict/assemblage-1.280.1/` (`suite.log`, `rouges-verdict.txt`, `jugement-b28c1c5ff.txt`).

---

# FINAL, 18 déc. 2026, 16 h 40 (Toronto) : verdict WebKit VERT sur `b28c1c5ff`, 1.280.1 sur `main` et en ligne

- **`main`** : avancé en rapide de `8a3a152` à `28167243c` (`git push origin assemblage/1.280.1-2026-12-18:main`, sans force), à 16 h 31. Depuis le sommet jugé `b28c1c5ff`, seul ce rapport a changé.
- **Netlify** : déploiement `6b25a65000d7cd86c913894b`, production, `commit_ref` `28167243c`, prêt à 16 h 32. `version.json` servi par son permalien : `{"build":"1218-1145","beta":"1.280.1"}`. Quatre fichiers servis comparés au commit, identiques : `js/codex.js`, `index.html`, `js/changelog-data.js`, `js/main.js`.
- **Demande n° 170** : GitHub la marque fusionnée (16 h 32). Rien à commenter ni à fermer.
- **Hook pré-push** : Vitest vert ; la sentinelle Playwright a laissé passer sans jeton pour `28167243c` (le jeton est écrit pour `b28c1c5ff`, le commit d'après n'ajoute que ce rapport).
- **Reste** : la fenêtre « Ferme cet onglet » à voir sur un iPad réel (§ V6) ; `lot-i-bis-la-case-ouvre-un-codex` (4) à regarder s'il revient (§ V4).
