# Rapport : verdict WebKit de la 1.290.0 — ARRÊTÉ au demi-morceau 10a

Écrit le 24 déc. 2026, 9 h 55 (Toronto), par la session de Claude Code sur le Mac. Mandat : `plans de travail/MANDAT-2026-12-24-assemblage-1.290.0.md`.

## Résultat

**Aucun jeton.** Verdict arrêté après 19 demi-morceaux sur 40 (1a à 10a), sur `6c1c0e4fc1185477cecae0b3cc5597a9c1b4cee6`, par **un rouge neuf, franc (deux essais sur deux), sur un banc neuf du lot #1286** : cas 3 de la règle 18. Rien n'est à publier.

Essais joués jusqu'à l'arrêt : 1 212, dont 1 152 verts au premier essai, 14 au second essai, 9 rouges (8 à la base, `echecsConnus` ; **1 neuf**), 37 sautés. Restent à jouer : 10b à 20b (21 demi-morceaux).

`origin/main` = `9ab049341` à l'ouverture. Rien n'est poussé sur `main`, aucune demande de fusion n'est touchée, aucun `--force`, aucun `--no-verify`. La garde de mémoire n'a jamais été forcée. Ce rapport est poussé depuis un arbre à part (`../labo-codex-1.290.0-rapport`) : l'arbre jugé `../labo-codex-1.290.0` reste sur `6c1c0e4fc`, et l'état des 19 demi-morceaux est gardé (`~/Library/Caches/labo-codex-verdict/pw-morceaux`).

## Le rouge neuf

`1286-apercu-dit-ce-qui-est-garde.spec.js › #1286 — l’Aperçu annonce ce qui est gardé › photo seule, photos réunies et PDF : la dimension annoncée est celle du fichier en stock (250 ppp)`, ligne 102 :

```
expect(seuleGardee.octets / octets(seule.poids)).toBeLessThan(1.5)
Expected: < 1.5    Received: 1.7782420843419895   (identique aux deux essais)
```

**Faits.** Pour la photo gardée seule (1082 x 1400, les dimensions annoncées et gardées concordent : les assertions des lignes 97 à 101 passent), le fichier en stock pèse 1,78 fois le poids annoncé. L'écran annonce « environ 221,9 Ko » (1082 × 1400 × 0,15 octet par pixel, `tailleGardee`, `js/travaux-ui.js`) ; le fichier gardé sous WebKit macOS pèse environ 395 Ko, soit 0,267 octet par pixel. Le commentaire de `tailleGardee` dit que les coefficients (0,15 / 0,16 / 0,25) ont été mesurés sous Chromium le 23 déc. Le banc était vert sous WebKit Linux dans le nuage (mandat). Le rapport est le même aux deux essais : ce n'est pas une intermittence.

**Inférence.** L'encodeur JPEG de WebKit macOS (qualité 0,80) produit un fichier plus lourd que celui de Chromium et de WebKit Linux pour la même image ; le coefficient unique ne tient pas sur le moteur de Safari. Non vérifié : les assertions suivantes (photos réunies en PDF, lignes 113-114 ; les autres essais du banc à 150 et 300 ppp s'il y en a) n'ont pas été atteintes dans cet essai, et pourraient rougir à la même cause.

**Pourquoi un arrêt et pas un cas 1 ou 2.** Le banc n'existe pas sur `main` (cas 1 exclu). Élargir la tolérance du banc à 1,8 changerait ce que « environ » promet à l'écran sur Safari (un poids annoncé près de deux fois trop bas) : effet visible, et sens du lot #1286 validé par Grégoire le 23 déc. (cas 2 exclu). Point d'attention (b) du mandat : banc neuf.

**Pistes, sans préférence imposée** : (1) coefficients mesurés sous WebKit macOS, ou par moteur ; (2) estimer le poids par un vrai encodage de la vignette plutôt que par un coefficient ; (3) garder le coefficient et élargir la tolérance du banc, si Grégoire accepte qu'« environ » couvre un facteur 2. La troisième touche ce que l'écran promet : elle revient à Grégoire.

## Déroulement

1. **Ouverture, 8 h 20**, une minute après le redémarrage du Mac. Node v24.18.0. Sommets conformes (`6c1c0e4fc`, `origin/main` = `9ab049341`), ancêtre vérifié. L'arbre `../labo-codex-1.289.0` n'existait plus : rien à retirer. Secteur, mémoire libre 89 %, charge de 160 au redémarrage, retombée sous 8 à 8 h 25. Arbre `../labo-codex-1.290.0`, branche locale `assemblage/1.290.0-2026-12-24`, `npm ci` dans `tests/`. État du verdict de la 1.289 mis de côté (`pw-morceaux-1.289.0-37d526d01`).
2. **Vitest entier, 8 h 25** : **15 627 verts** (1 142 fichiers), 56 s.
3. **Verdict, de 8 h 29 à 9 h 50**, au premier plan, un demi-morceau par appel, sous `caffeinate -i`. Mémoire libre entre 82 et 85 % du début à l'arrêt.
4. **Une coupure du chien de garde (8 min), sans rapport** : 7a (figé dans `nous-faisons-evaluer-2026-11-20`, même famille de gels que depuis le 8 déc., mémoire inchangée à 83 %). Rejoué par la commande directe : vert, 215 s.

Durées : 1a 231 s · 1b 97 s (code 1) · 2a 232 s · 2b 353 s (code 1) · 3a 278 s · 3b 121 s · 4a 241 s (code 1) · 4b 237 s · 5a 196 s · 5b 279 s (code 1) · 6a 343 s · 6b 207 s · 7a 215 s (après une coupure) · 7b 105 s · 8a 222 s · 8b 171 s (code 1) · 9a 358 s (code 1) · 9b 244 s (code 1) · 10a 137 s (code 1, le rouge neuf).

## Rouges connus (8, tous `echecsConnus`)

- `aide-lot-2c-bis-1152` › la recherche trouve le profil, le report et le recalcul des captures dans le Suivi (1b)
- `base-lisible-avant-les-modules-2026-12-22` › aucun module ne lit ni n'écrit la base avant db-ready (2b)
- `parcours-8-commentaires-2026-11-09` › 820 px : aucun avis ne couvre la bulle (4a)
- `palette-evaluation-compacte` › la bulle : toucher un nom ouvre sa description (5b)
- `lot-a-anonymisation-enregistre` › R5 présences par sous-groupe (8b)
- `nous-faisons-recevoir-2026-11-19` › voie des fichiers, 1180 × 820 et 820 × 1180 (9a, deux essais)
- `groupe-nomme-son-cours-872b` › #872 B · deux cours portent « 00001 » (9b)

## Verts au second essai (14)

À la base (`echecsIntermittents`) : `palette-evaluation-compacte` › la bulle d'aide générale du nom (5b) ; `grilles-sous-criteres-condense` › iPad › sous-critères (6b).

Hors base (aucun n'est rouge ; aucun ne touche une note, un niveau ou un dépistage) : `copie-demo-bibliotheque-31-oct` › le parcours (1b) ; `parcours-fleches-2026-11-10` › sous le zoom au pincement (5a) ; `texte-troue-reperes-enonces` › « Aucune annotation » en création (5a) ; `exports-2026-12-01` › A (6a) ; `lot4-gabarit-algo-cartes` › lot 4 · C (6a) ; `nous-faisons-donnees-2026-11-19` › mesure (b) (6a) ; `presences-lot-d-enregistrement` › (b)(a) séance jamais saisie (6a) ; `palette-evaluation-un-defilement-1214` › le geste (6b) ; `carte-aide-materiel-2026-11-13` › I4, deux formats (9a) ; `palette-retroaction-compacte` › décocher « Contexte », et Spécifique et Bilan longs (9b).

## Points d'attention du mandat

(a) Notes, niveaux, dépistage : aucun rouge jusqu'à 10a.

(b) Bancs neufs : `1286-apercu-dit-ce-qui-est-garde` **rouge** (ci-dessus). `dossiers-d-aide-1-290` et `dossiers-d-aide-1-290-reunir` : pas encore joués (au-delà de 10a).

(c) Bancs voisins : aucun rouge parmi ceux déjà joués ; la plupart restent à jouer.

(d) `presences-lot-d-enregistrement:126` : vert au second essai (6a), non remesuré.

(e) `je-regarde-commentaires-2026-11-22` : pas encore joué.

(f) Aucune mesure sur `main` : le seul rouge hors base est sur un banc absent de `main`.

## Délégation (règle 18)

Aucun cas 1, aucun cas 2. Un cas 3 : l'arrêt ci-dessus.

## Pour la suite

Une correction change le sommet : le verdict repart de zéro sur le nouveau sommet (jouer d'abord 10a, puis 10b à 20b jamais vus, puis 1a à 9b). Le Mac n'a pas été redémarré depuis 8 h 19 et tient à 82 % : un nouveau verdict peut partir sans redémarrage tant que rien d'autre n'y tourne. À la demande, les 21 demi-morceaux restants peuvent aussi être joués sur `6c1c0e4fc` avant toute correction, pour connaître d'avance les autres rouges (environ 1 h 20) : l'état est gardé.
