# Rapport : verdict WebKit de la 1.279.0 — première partie (ouverture, Vitest, balayage)

Écrit le 17 déc. 2026, 11 h 50 (Toronto), par la session du Mac. Mandat : `plans de travail/MANDAT-2026-12-17-assemblage-1.279.0.md`.

**En une ligne** : Vitest vert ; balayage large joué à 286 bancs sur 289, sans rouge hors base ni hors délégation ; un banc retouché par la règle 18, cas 2 (`tampons-observation-lot-2-observer`, conséquence du lot T) ; la garde de mémoire a arrêté le balayage sur `nous-faisons-recevoir` (45 % libre). Le verdict n'est pas commencé, rien n'est parti sur `main`. **Le Mac doit être redémarré avant le verdict.**

## 1. Ouverture (10 h 02)

- Node `v24.18.0`. `origin/main` = `a1e4b9d`, sommet de `origin/assemblage/1.279.0-2026-12-17` = `53b78b8` : conformes au lancement. `origin/main` est ancêtre du sommet.
- Secteur, batterie à 80 % en charge, 86 % de mémoire libre, Mac redémarré depuis 1 min (charge à 198 : attente de 4 min sous 6 avant Vitest). Chrome, Teams et Drift fermés (seul le pilote audio de Teams tourne).
- Arbres retirés, tous propres, sans `--force` : `../labo-codex-1.278.0`, `1.274.0`, `1.273.0`, `1.272.0`, `1.271.0`, `1.270.0`. Laissés en place : `1.269.0` (branche `essai/accueil-aujourdhui`) et `1.271.1` (branche de correctif), qui ne sont pas des arbres d'assemblage.
- Arbre `../labo-codex-1.279.0`, branche locale du même nom, `npm ci` fait. `version.json` : `{"build":"1217-0952","beta":"1.279.0"}`.

## 2. Vitest (10 h 07)

14 724 / 14 724, 1 095 fichiers, 50,3 s. Les bancs d'équivalence sont verts (`banc-equivalence-cumulative-2026-12-04`, `calculs-4a-equivalence`, et le banc A1 de `pratiques-sans-changer-de-note-2026-12-14`).

## 3. Balayage large (règle 17), sous WebKit, un banc à la fois, de 10 h 10 à 11 h 47

Tout au premier plan, sous `caffeinate -i`, gardes avant chaque banc (charge ≤ 6, mémoire libre ≥ 60 %, aucun reste de Playwright).

**Liste : 289 bancs.**

| Source | Bancs |
|---|---|
| Les 37 noms du mandat | 194 |
| Fichiers de `tests/integration` ajoutés ou modifiés par la branche (11, plus `nom-tampon-bas-ecran` retiré) | tous déjà pris par les noms |
| Bancs à console vide qui restent (écoutent `console`, ne tolèrent pas « Origin null… ») | 89 |
| `parcours-5-nous-faisons` et les cinq `nous-faisons-*` | 6 |

Ordre : les 11 bancs de la branche d'abord, puis les noms, puis la console vide, puis les lourds (`demo-deja-ouverte-troisieme-groupe`, `nous-faisons-*`, `nous-faisons-evaluer` en dernier).

**Joués : 286 / 289**, 86 min de bancs : **1 340 essais verts, 16 verts au second essai, 5 rouges, 28 sautés.** Restent 3 : `nous-faisons-recevoir` (coupé, § 3.5), `nous-faisons-evaluer-ce-qui-existe-1273`, `nous-faisons-evaluer`.

### 3.1 Rouges (5 essais)

| Banc | Essai | Statut |
|---|---|---|
| `aide-lot-2c-bis-1152` | la recherche trouve le profil, le report… | connu de la base |
| `palette-evaluation-compacte` | la bulle : toucher un nom… | connu de la base |
| `profil-942-lecon-manquee` | Engagement, en anonymisation | connu de la base |
| `lot-a-anonymisation-enregistre` | R5 présences par sous-groupe | connu de la base ; même erreur qu'à la 1.278, ligne 437 (10 attendu, 24 reçu), avant tout geste d'enregistrement : sans rapport avec la PR 162 |
| `tampons-observation-lot-2-observer` | renommer puis supprimer un tampon… | **hors base, règle 18 cas 2, voir § 4** |

### 3.2 Les 11 bancs de la branche : tous verts sous WebKit

`978-compter-intervention-pour-absence` 2 / 2, `barre-outils-compacte` 30 / 30, `fiche-composee` 7 / 7, `legende-haut-palettes` 7 / 7, `lot-e3-creer-ou-modifier` 15 / 15, `non-remis-fiche-1353` 2 / 2, `palettes-une-famille` 15 / 15, `tableau-bord-906` 1 / 1, `tampons-jamais-effaces-figes-1-279` 7 / 7, `tampons-masques-bibliotheque-1216` 14 / 14, `tampons-observation-lot-1-regler` 25 / 25.

### 3.3 Points d'attention du mandat

- (a) PR 160, légende : aucun banc ne cherche encore le nom du tampon au bas de l'écran. `legende-haut-palettes` 7 / 7, les `palette*` et `barre*` verts hors base.
- (b) PR 159, IPB : les `profil*`, `depist*`, `suivi*`, `seuil*`, `tableau-bord*` sont verts, hors `profil-942` (base). Aucun banc ne lit une valeur d'IPB, un diagnostic ou le champ « Progression des artefacts » périmés.
- (c) PR 162, absence compensée : aucun banc d'intervention ne bute sur la question par participant·e. Aucun banc de présences ne voit une présence facultative effacée. `presences-lot-d-enregistrement` : 1 essai vert au second essai, le même qu'au balayage de la 1.278.
- (d) PR 163, tampons : **les cinq essais rouges sous Chromium sont verts sous WebKit** (`1216` 14 / 14, lot 1 25 / 25). Rien à rejouer sur `main`. Le lot 2, que le lot T n'avait pas joué, porte le seul rouge hors base (§ 4).
- (e) Icônes en masque sous `file://` : aucun rouge « Origin null… » sur les 89 bancs à console vide ni ailleurs.
- (f) `nous-faisons-classe` 5 / 5, `nous-faisons-donnees` 5 / 5, `parcours-5-nous-faisons` 2 / 2. `nous-faisons-recevoir` coupé (§ 3.5). Les deux `nous-faisons-evaluer*` ne sont pas joués.

### 3.4 Verts au second essai (16)

De la base (intermittents) : `palette-evaluation-compacte` (la bulle d'aide générale du nom), `demo-deja-ouverte-troisieme-groupe` (2 formats ; l'un est rouge connu).
Hors base, non rejoués sur `main`, tous déjà vus au second essai à la 1.277 ou à la 1.278 : `entree-demo-2026-11-30` (4), `carte-aide-materiel-2026-11-13` (I4), `aide-exporter-archiver-893`, `palette-evaluation-un-defilement-1214`, `palette-retroaction-compacte`, `presences-lot-d-enregistrement`, `comptes-erreurs-stock-1142`, `evaluer-868-avec-ou-sans-copie`, `temoin-enregistrement-lot-b`, `registre-longitudinal-915` (R5 lot 4, vu au verdict de la 1.277).

### 3.5 Mémoire

86 % au départ, 79 % au 27ᵉ banc, 71 % au 200ᵉ, 67 % au 282ᵉ. `demo-deja-ouverte-troisieme-groupe` : 67 → 60 %. **`nous-faisons-recevoir` : 62 → 45 %**, coupé par le chien de garde à 420 s pendant qu'il rejouait son essai rouge connu de la base (quatre tentatives rouges de « voie des fichiers », une verte de « voie sans fichier »). Banc non inscrit, balayage arrêté, garde non forcée. Aucun processus Playwright ne reste.

## 4. Délégation (règle 18) : un cas 2, aucun fichier servi ne change

| Banc | Cause mesurée | Retouche | Rejeu | Commit |
|---|---|---|---|---|
| `tampons-observation-lot-2-observer`, essai « renommer puis supprimer un tampon ne change pas ce que montre une trace déjà inscrite » | Ligne 264 : après la suppression du tampon, le banc attendait dans l'historique « le nom seul » (0 image) ; il en trouve 1. Le lot T (PR 163) fait qu'un tampon supprimé n'est plus effacé : il sort de la palette (`retire`) et son dessin reste rangé, donc la trace le montre encore. 2 essais sur 2 rouges, même erreur. | L'attente passe de 0 à 1 image, avec la note ↻ du lot T. Le reste de l'essai est inchangé (le nom d'inscription « Tampon fictif 3 », le stock non réécrit, l'annulation). | 17 / 17 | `562a1bf8e` |

- **Précédent** : le lot T a lui-même retouché pour ce motif `tampons-observation-lot-1-regler` et `tampons-masques-bibliotheque-1216` (« ils affirmaient l'effacement que T1 retire », rapport du lot, § bancs). Son rapport liste les voisins joués sous Chromium : lots 1 et 3, pas le lot 2.
- **Non rejoué sur `main`** : le rouge vient de la version par construction. Ce banc était vert au balayage de la 1.278 (17 / 17) et absent des rouges de son verdict, joué sur `a1e4b9d`, qui est `main`.
- **Sens** : la retouche suit le texte validé du lot T (« Tes tampons sortent de ta palette ; ils restent sur les copies où tu les as posés »). **Supposition nommée** : j'ai lu que la trace d'observation, comme la copie, garde le dessin du tampon retiré. Si l'historique devait au contraire montrer le nom seul, c'est le code du lot T qu'il faudrait reprendre, pas ce banc : à dire avant le verdict.

## 5. Mise en ligne

Rien n'est parti. `origin/main` reste à `a1e4b9d` (1.278.0). La branche d'assemblage avance de deux commits (la retouche du banc, ce rapport) : **le sommet change**, le verdict se joue sur le nouveau sommet.

## 6. Reprise (verdict, étape 4)

1. Redémarrer le Mac (secteur ; Chrome, Teams et Drift fermés) ; attendre la charge sous 6.
2. Ne rejouer ni Vitest ni le balayage. Les trois bancs restants (`nous-faisons-recevoir`, rouge connu de la base, et les deux `nous-faisons-evaluer*`, que la branche ne touche pas) passent dans le verdict.
3. Verdict : `LABO_RACINE=../labo-codex-1.279.0`, `pas.sh` un demi-morceau à la fois, au premier plan ; un demi-morceau coupé par le chien de garde se rejoue par `node verdict-pas-a-pas.mjs <racine> jouer <morceau> 20 <a|b>`. Le demi-morceau qui porte `nous-faisons-recevoir` coûte environ 17 points de mémoire : le jouer tard, `nous-faisons-evaluer` en dernier.
4. Base attendue : les 21 rouges de la 1.278.

Relevés hors dépôt : `~/Library/Caches/labo-codex-verdict/assemblage-1.279.0/` (`balayage.tsv`, `balayage.txt`, `journaux/`, `vitest.log`, `lot-2-avant-retouche.log`).
