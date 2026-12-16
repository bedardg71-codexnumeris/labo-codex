# Rapport : verdict WebKit de la 1.277.0 — SUSPENDU par la garde de mémoire après le balayage, rien n'est parti

Écrit le 16 déc. 2026, 6 h 35 (Toronto), par la session du Mac. Mandat : `plans de travail/MANDAT-2026-12-16-assemblage-1.277.0.md`.

**En une ligne** : Vitest vert, balayage large 151 / 151 sans rouge dû à la version hors un banc en retard (retouché, règle 18, cas 2), verdict complet entamé (1a vert) puis refusé par la garde de mémoire à 58 %. Reprise après un redémarrage du Mac, sommet inchangé.

## 1. Ouverture (5 h 20)

- Node `v24.18.0`. `origin/main` = `54bf1060f`, sommet de la branche d'assemblage = `de18a13d1` : conformes au mandat. `origin/main` est ancêtre du sommet.
- Secteur, 83 % de batterie en charge, 86 % de mémoire libre, Mac redémarré depuis 3 min (charge à 63 au départ : attente de 5 min avant le premier banc).
- Arbres `../labo-codex-1.276.0` et `../labo-codex-1.275.0` retirés (propres, sans `--force`). Arbre `../labo-codex-1.277.0`, branche locale du même nom, `npm ci` fait.
- Constat : l'extension de Drift (`Drift.appex`) tournait encore vers 5 h 33 (10 % d'un cœur), et `mediaanalysisd` (analyse des photos par macOS après le redémarrage) à 145 %. Rien arrêté par la session.

## 2. Vitest

14 546 / 14 546, 1 084 fichiers, 50,6 s. Les bancs d'équivalence (`banc-equivalence-cumulative-2026-12-04`, `calculs-4a-equivalence`, `pratiques-sans-changer-de-note-2026-12-14`) sont verts.

## 3. Balayage large (règle 17), sous WebKit, un banc à la fois, de 5 h 25 à 6 h 20

151 bancs par les seize noms du mandat ; aucun banc ajouté ni modifié par la branche. 151 / 151 joués, 51 min de bancs : 700 essais verts, 17 verts au second essai, 5 rouges, 28 sautés. `nous-faisons-evaluer` en dernier : 5 / 5 en 2,2 min.

### 3.1 Rouges (5 essais)

| Banc | Essai | Statut |
|---|---|---|
| `aide-lot-2c-bis-1152` | la recherche trouve le profil, le report… | connu de la base |
| `palette-evaluation-compacte` | la bulle : toucher un nom ouvre sa description… | connu de la base |
| `profil-942-lecon-manquee` | Engagement, en anonymisation… | connu de la base |
| `grilles-sous-criteres-condense` | iPad › sous-critères · créer le premier… | intermittent de la base |
| `export-recherche-format-1-4` | démo — « Générer l'export anonymisé »… | **hors base, voir § 5** |

### 3.2 Points d'attention du mandat

- (a) Bouton « Observer » dans l'en-tête de la Liste et le bandeau du Tableau de notation : aucun banc rouge ne compte ces boutons ni ne mesure leur largeur.
- (b) Trois inscriptions de plus dans la démo : aucun banc rouge ne compte les inscriptions ni les traces.
- (c) `nous-faisons-evaluer` vert, sans gel.

### 3.3 Verts au second essai

Intermittents ou connus de la base : `bareme-3-evaluer`, `demo-deja-ouverte-troisieme-groupe`, `palette-evaluation-compacte` (bulle d'aide générale), `tampons-masques-bibliotheque-1216`.
Hors base (13 essais, non rejoués sur `main`, la plupart déjà verts au second essai au verdict de la 1.276) : `entree-demo-2026-11-30` (4), `carte-aide-materiel-2026-11-13` (I4), `critere-algorithmique-calculs-4c`, `critere-algorithmique-dit-vrai`, `evaluation-lot-2026-11-27`, `evaluer-868-avec-ou-sans-copie`, `export-recherche-format-1-4` (#1073), `exports-2026-12-01`, `je-regarde-cibles-2026-11-23`, `t3-retirer-les-copies-du-demo`.

### 3.4 Mémoire pendant le balayage

86 % au départ, 63 % à la fin. Les bancs qui ont coûté plus de deux points : `critere-algorithmique-calculs-4c` (83 → 74), `critere-algorithmique-palette` (79 → 74), `evaluation-920-naviguer-sans-copie` (75 → 67), `demo-deja-ouverte-troisieme-groupe` (82 → 77), `export-recherche-format-1-4` (76 → 71), `evaluation-lot-2026-11-27` (77 → 73). Compresseur : 2,3 M pages à la fin, non rendues.

## 4. Verdict complet (`pas.sh`, 20 morceaux par demies, au premier plan)

Sur le sommet `c5374fdaa` (retouche du § 5), à 6 h 21 : **1a, 13 bancs, code 0, 338 s**, mémoire 60 → 58 %. La garde de l'outil (60 %) refuse la suite : `MÉMOIRE SOUS 60 % — arrêt`. Garde non forcée. 39 demi-morceaux restent.

Ce rapport, une fois commité, déplace le sommet : le 1a se rejoue à la reprise (5 min 40).

## 5. Délégation (règle 18)

**Cas 2, une retouche de banc seule** : `tests/integration/export-recherche-format-1-4.spec.js`, ligne 69, attendait `version_format` = `1.5` ; la 1.277 sert `1.6` (`js/trimestres.js:2224`, contenu déclaré au mandat : export recherche 1.6, `hors_copie.par_critere`). Les sept sentinelles Vitest de ce format disent déjà `1.6` ; le banc Playwright n'avait pas suivi, le nuage n'ayant pas pu jouer Chromium. Précédent : la même ligne, PR 139 (1.4 → 1.5). Aucun fichier servi ne change. Rejoué seul sous WebKit après retouche : 2 / 2 verts. Commit `c5374fdaa`.
Non rejoué sur `main` : `main` sert `1.5` et le banc y attend `1.5`, le rouge vient donc de la version par construction ; c'est le retard du banc, pas un défaut du lot.

Aucun cas 1, aucun cas 3.

## 6. Mise en ligne

Rien n'est parti. `origin/main` reste à `54bf1060f` (1.276.0).

## 7. Reprise

1. Redémarrer le Mac (Chrome, Teams et Drift fermés), attendre que la charge retombe sous 6.
2. Lancer le verdict tout de suite, SANS refaire le balayage (fait, 151 / 151) ni Vitest : `LABO_RACINE=../labo-codex-1.277.0`, `pas.sh 1 a` d'abord (remet l'état à zéro sur le nouveau sommet), puis l'ordre de `~/Library/Caches/labo-codex-verdict/assemblage-1.277.0/ordre.txt` ; 2b, 6b, 8b et 11a par la commande directe (ils dépassent le chien de garde de 8 min).
3. Ne rien commiter sur la branche avant le jeton.
4. Vert : étape 6 du mandat.

Relevés hors dépôt : `~/Library/Caches/labo-codex-verdict/assemblage-1.277.0/` (`balayage.tsv`, `journaux/`, `vitest.log`, `situer.mjs`).
