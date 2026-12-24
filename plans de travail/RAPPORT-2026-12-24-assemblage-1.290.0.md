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

---

# Suite, 11 h 30 : reconnaissance des 21 demi-morceaux restants (sans jeton)

À la demande du fil d'assemblage, les demi-morceaux 10b à 20b ont été joués sur le même sommet `6c1c0e4fc`, de 9 h 54 à 11 h 26, mêmes règles (premier plan, un demi-morceau par appel, garde de mémoire jamais forcée). **C'est une reconnaissance, pas un verdict : `juger` n'a pas été lancé, aucun jeton n'existe.** Ce qui est écrit plus haut sur « pas encore joués » est remplacé par cette section.

## Bilan des 40 demi-morceaux

2 535 essais : **2 406 verts au premier essai, 26 au second, 23 rouges, 80 sautés.** Des 23 rouges, 22 sont à la base (21 `echecsConnus`, 1 `echecsIntermittents`) et **1 seul est neuf : celui du banc 1286, déjà décrit.** Aucun rouge neuf de plus : aucune mesure sur `main` n'a été nécessaire. Mémoire libre entre 82 et 84 % jusqu'à la fin ; aucune coupure du chien de garde après 7a (17b, long, joué d'emblée par la commande directe : 388 s).

Durées de la suite : 10b 176 s · 11a 306 s (code 1) · 11b 280 s · 12a 156 s · 12b 378 s · 13a 336 s (code 1) · 13b 227 s · 14a 320 s · 14b 113 s · 15a 313 s (code 1) · 15b 263 s · 16a 193 s (code 1) · 16b 276 s · 17a 138 s · 17b 388 s · 18a 163 s · 18b 205 s · 19a 289 s · 19b 246 s (code 1) · 20a 277 s (code 1) · 20b 373 s.

## Rouges à la base, de 10b à 20b (14)

- `je-regarde-commentaires-2026-11-22` › B, 1180 × 820 et 820 × 1180 (11a, `echecsConnus` ; point (e) du mandat)
- `accueil-epure-2026-11-07` › pied de page (13a)
- `perspective-coins-2026-11-17` › A2 (13a)
- `je-regarde-lire-ta-classe-2026-11-22` › B, deux formats (15a)
- `pied-de-page-et-assistance-2026-11-10` › vue étendue, 820 px et 390 px, sombre et clair (15a, quatre essais)
- `je-regarde-recevoir-2026-11-17` › B, deux formats (16a)
- `pratique-restee-en-denotation-2026-12-04` › une pratique restée en méthode du jugement (19b, rouge deux fois, `echecsIntermittents`)
- `profil-942-lecon-manquee` › Engagement, en anonymisation (20a)

## Verts au second essai, de 10b à 20b (12)

À la base : `registre-longitudinal-915` › R5 · lot 4 (11b).

Hors base : `je-regarde-cours-2026-11-19` (12a) ; `tableau-de-notation-1` › un titre de colonne ne se tronque jamais (12b) ; `entree-demo-2026-11-30`, trois essais (13a) ; `tableau-notation-note-chiffree-2026-12-20` › l'en-tête avec un long groupe (13b) ; `je-regarde-evaluer-2026-11-18` › B · 1180 × 820 (14a) ; `evaluation-lot-2026-11-27` › Exporter pour Léa (15b) ; `critere-algorithmique-palette` › iPad paysage (16b) ; `ortho-menu-vue-orthopedagogie` › retouches D, 1180 px (17a) ; `evaluer-868-avec-ou-sans-copie` (18b).

## Points d'attention, au complet

(a) Notes, niveaux, dépistage : **aucun rouge.** Deux verts au second essai touchent le tableau de notation (`tableau-de-notation-1`, `tableau-notation-note-chiffree-2026-12-20`) : des mesures de mise en page, déjà au second essai sur la 1.288.0 et la 1.289.0.

(b) Bancs neufs : `dossiers-d-aide-1-290` 2 verts au premier essai ; `dossiers-d-aide-1-290-reunir` 2 verts au premier essai ; `1286-apercu-dit-ce-qui-est-garde` 1 vert, **1 rouge**.

(c) Bancs voisins, tous verts : `ortho-deux-types-de-codes` 3, `ortho-lot-1-dossier-seance-niveau` 3, `ortho-lot-2-episodes-interventions` 5, `ortho-lot-3-navigation-et-menu` 2, `ortho-lot-4-codes-sur-copie` 4, `ortho-menu-vue-orthopedagogie` 3 et 1 au second essai (les trois menus à 1180 px), `ortho-observer-dans-les-services` 2, `ortho-parcours-ouvrir-ton-service` 5, `centre-d-aide-bilan-collectif` 2, `centre-d-aide-complet` 2, `centre-d-aide-lots-a-c-d` 2, `centre-d-aide-parcours` 1, `anonymisation-vue-ortho-bascule` 1, `rencontres-au-calendrier-1084` 2, `codex-1182-fusion-copie-par-copie` 1, `codex-1183-palette-des-tampons` 2, `codex-1186-fenetre-de-fusion` 2, `editeur-pages-definition-2026-11-15` 9.

(d) `presences-lot-d-enregistrement` : 12 verts, 1 au second essai (ligne 126), non remesuré.

(e) `je-regarde-commentaires-2026-11-22` (B) : rouge aux deux formats, à la base.

## Mesures faites pour la correction du 1286 (WebKit macOS, rien de commité)

Copie de travail du banc, vrai import, octets relus en stock. Coefficient du code entre parenthèses.

| Cas | Photo | Rés. max. | Gardé | Octets | o/px | Annoncé | Gardé / annoncé |
|---|---|---|---|---|---|---|---|
| seule, plafonnée (0,15) | loutre | sans, 250, 300 | 1082 x 1400 | 413 713 | 0,273 | environ 227,2 Ko | 1,78 |
| seule, plafonnée (0,15) | tapir | sans, 300 | 1050 x 1400 | 429 098 | 0,292 | environ 220,5 Ko | 1,90 |
| seule, plafonnée (0,15) | tapir | 250 | 1050 x 1400 | 380 094 | 0,259 | environ 220,5 Ko | 1,68 |
| réunies en PDF (0,16) | loutre + tapir | sans | 2550 x 3300 + 3024 x 4032 | 4 326 172 | 0,210 | environ 1,3 Mo + 2,0 Mo | 1,25 |
| réunies en PDF (0,16) | loutre + tapir | 250 | 2550 x 3300 + 2750 x 3667 | 4 014 745 | 0,217 | environ 1,3 Mo + 1,6 Mo | 1,32 |
| petite, réencodée (0,25) | aplat synthétique du banc | toutes | 900 x 1200 | 21 263 | 0,020 | environ 270,0 Ko | 0,08 |

Le script `tests/mesures/poids-jpeg-1286.mjs` (branche `essai/poids-jpeg-1286`, lancé hors du dépôt) donne, sur ce Mac, en octets par pixel, WebKit puis Chromium : seule à 1400 px, qualité 0,8 : loutre 0,264 / 0,143, tapir 0,267 / 0,137 ; qualité 0,88 : 0,324 / 0,193 et 0,335 / 0,192 ; « Rés. max. » à 3300 px, qualité 0,88 : 0,196 / 0,128 et 0,221 / 0,154 ; qualité 0,92 : 0,199 / 0,141 et 0,228 / 0,186 ; petite à 1200 px, qualité 0,92 : 0,396 / 0,258 et 0,377 / 0,250. Sorties brutes : `~/Library/Caches/labo-codex-verdict/assemblage-1.290.0/`.

## État laissé sur le Mac

Arbres `../labo-codex-1.290.0` (jugé, sur `6c1c0e4fc`, propre) et `../labo-codex-1.290.0-rapport`. État des 40 demi-morceaux dans `~/Library/Caches/labo-codex-verdict/pw-morceaux`. Mémoire libre 84 % à 11 h 27, Mac non redémarré depuis 8 h 19.

---

# Second passage, 14 h 50 : verdict complet sur le sommet corrigé — JETON VERT

Écrit le 24 déc. 2026, 14 h 50 (Toronto). Mandat, section « Reprise, 24 déc. ». Les deux sections plus haut décrivent le premier passage sur `6c1c0e4fc` (arrêt, puis reconnaissance) ; celle-ci est le verdict.

## Résultat

**Jeton : code 0, sur `e741af7e47b33c51ce42e47d344c34c9784e97b3`.** 2 455 essais en 20 morceaux joués par demies : **2 406 verts, 27 au second essai, 22 rouges (22 connus de la base), 80 sautés. Aucun rouge neuf.** Aucun essai non joué. Quatre essais de la base sont verts cette fois (« réparées », plus bas).

`origin/main` = `9ab049341`. Rien n'est poussé sur `main`, aucune demande de fusion n'est touchée, aucun `--force`, aucun `--no-verify`. La garde de mémoire n'a jamais été forcée. Aucun commit sur la branche entre le sommet jugé et le jeton ; seul ce rapport la change après. Aucun cas de délégation (règle 18) : aucun rouge hors base, aucune retouche de banc, aucune mesure sur `main`.

## Déroulement

1. **11 h 30** : sommet `e741af7e4` conforme au lancement, ancêtre vérifié. État des 40 demi-morceaux de `6c1c0e4fc` mis de côté (`pw-morceaux-1.290.0-6c1c0e4fc`), aucun réemployé. Branche locale de `../labo-codex-1.290.0` avancée par `git merge --ff-only`, sans refus. `tests/package-lock.json` inchangé : pas de `npm ci`. Mac non redémarré depuis 8 h 19 ; mémoire libre 82 %.
2. **Banc `1286-apercu-dit-ce-qui-est-garde` seul, 11 h 31** : 2 verts au premier essai, 13 s.
3. **Vitest entier, 11 h 32** : **15 629 verts** (1 142 fichiers), 52 s.
4. **Verdict, de 11 h 33 à 14 h 43**, un demi-morceau par appel, sous `caffeinate -i`. Mémoire libre : 83 % au départ, un creux à 74 % entre 1a et 8b (compresseur de 1,0 à 2,5 Go), remontée d'elle-même à 80 % pendant 9a, puis 80-81 % jusqu'au jeton. Jamais sous la garde.
5. **Deux coupures du chien de garde (8 min), sans rapport, rejouées par la commande directe** : 19b (figé dans `parcours-4-recevoir-et-rendre-2026-11-09` ; rejeu 567 s, deux verts au second essai dans ce banc) et 20b (figé dans `parcours-5-monter-ton-cours-2026-11-09` ; rejeu 686 s, un vert au second essai dans ce banc). Mémoire inchangée aux deux coupures. 17b joué d'emblée par la commande directe (392 s).
6. **Écart à la règle du premier plan, à dire** : le rejeu de 20b a dépassé les dix minutes de l'outil de la session, qui l'a passé en arrière-plan. Rien d'autre n'a été lancé avant sa fin ; aucun autre passage n'a tourné en même temps.

Durées : 1a 230 s · 1b 97 s (code 1) · 2a 237 s · 2b 380 s (code 1) · 3a 274 s · 3b 123 s · 4a 241 s (code 1) · 4b 267 s · 5a 191 s · 5b 270 s (code 1) · 6a 262 s · 6b 205 s (code 1) · 7a 211 s · 7b 103 s · 8a 200 s · 8b 169 s (code 1) · 9a 383 s (code 1) · 9b 212 s (code 1) · 10a 142 s · 10b 177 s · 11a 319 s (code 1) · 11b 276 s · 12a 115 s · 12b 377 s · 13a 372 s (code 1) · 13b 227 s · 14a 298 s · 14b 113 s · 15a 272 s (code 1) · 15b 259 s · 16a 194 s (code 1) · 16b 291 s · 17a 127 s · 17b 392 s · 18a 175 s · 18b 203 s · 19a 292 s · 19b 567 s (après une coupure) · 20a 278 s (code 1) · 20b 686 s (après une coupure).

## Points d'attention du mandat

(a) **Notes, niveaux, dépistage : aucun rouge.** Deux verts au second essai touchent le tableau de notation (`tableau-de-notation-1`, titre de colonne non tronqué ; `tableau-notation-note-chiffree-2026-12-20`, en-tête avec un long groupe) : mesures de mise en page, déjà au second essai sur la 1.288.0, la 1.289.0 et au premier passage.

(b) Bancs neufs : `dossiers-d-aide-1-290` 2 verts au premier essai ; `dossiers-d-aide-1-290-reunir` 2 verts au premier essai ; `1286-apercu-dit-ce-qui-est-garde` **2 verts au premier essai** (rouge au premier passage, corrigé par `171c9a841`).

(c) Bancs voisins, tous verts au premier essai : `ortho-deux-types-de-codes` 3, `ortho-lot-1-dossier-seance-niveau` 3, `ortho-lot-2-episodes-interventions` 5, `ortho-lot-3-navigation-et-menu` 2, `ortho-lot-4-codes-sur-copie` 4, `ortho-menu-vue-orthopedagogie` 4, `ortho-observer-dans-les-services` 2, `ortho-parcours-ouvrir-ton-service` 5, `centre-d-aide-bilan-collectif` 2, `centre-d-aide-complet` 2, `centre-d-aide-lots-a-c-d` 2, `centre-d-aide-parcours` 1, `anonymisation-vue-ortho-bascule` 1, `rencontres-au-calendrier-1084` 2, `codex-1182-fusion-copie-par-copie` 1, `codex-1183-palette-des-tampons` 2, `codex-1186-fenetre-de-fusion` 2, `editeur-pages-definition-2026-11-15` 9.

(d) `presences-lot-d-enregistrement` : 12 verts au premier essai, 1 au second (ligne 126), non remesuré.

(e) `je-regarde-commentaires-2026-11-22` (B) : rouge aux deux formats, à la base.

(f) Aucun rouge hors base : rien à rejouer sur `main`.

## Rouges (22, tous jugés connus)

- `aide-lot-2c-bis-1152` › la recherche trouve le profil, le report et le recalcul des captures dans le Suivi
- `base-lisible-avant-les-modules-2026-12-22` › aucun module ne lit ni n'écrit la base avant db-ready
- `parcours-8-commentaires-2026-11-09` › 820 px : aucun avis ne couvre la bulle
- `palette-evaluation-compacte` › la bulle : toucher un nom ouvre sa description
- `grilles-sous-criteres-condense` › iPad › sous-critères · créer le premier, nommer, recharger, réordonner, retirer (inscrit aux intermittents de la base, rouge deux fois cette fois ; vert au second essai au premier passage)
- `lot-a-anonymisation-enregistre` › R5 présences par sous-groupe
- `nous-faisons-recevoir-2026-11-19` › voie des fichiers, 1180 × 820 et 820 × 1180
- `groupe-nomme-son-cours-872b` › #872 B · deux cours portent « 00001 »
- `je-regarde-commentaires-2026-11-22` › B, 1180 × 820 et 820 × 1180
- `accueil-epure-2026-11-07` › pied de page
- `perspective-coins-2026-11-17` › A2
- `je-regarde-lire-ta-classe-2026-11-22` › B, deux formats
- `pied-de-page-et-assistance-2026-11-10` › vue étendue, 820 px et 390 px, sombre et clair (quatre essais)
- `je-regarde-recevoir-2026-11-17` › B, deux formats
- `profil-942-lecon-manquee` › Engagement, en anonymisation

`pratique-restee-en-denotation-2026-12-04`, rouge au premier passage, est vert au premier essai cette fois.

## Verts au second essai (27)

`accueil-epure-2026-11-07` › « Régler ma pratique » · `carte-aide-materiel-2026-11-13` › I4 · 820 × 1180 · `copie-demo-bibliotheque-31-oct` › le parcours · `critere-algorithmique-palette` › iPad paysage · `deux-temps-modeles-2026-11-13` › « Le refaire avec ma classe » · `entree-demo-2026-11-30` (quatre essais) · `evaluation-lot-2026-11-27` › Exporter pour Léa · `evaluer-868-avec-ou-sans-copie` · `hors-ligne-lot-1-codex-plus-recent` › par la case de Réglages › Données · `import-pratiques-inter-trimestre-briqueC` › Brique C pas 5 · `je-regarde-cibles-2026-11-23` › A · 1180 × 820 · `palette-evaluation-un-defilement-1214` › le geste · `palette-retroaction-compacte` › décocher « Contexte » · `parcours-4-recevoir-et-rendre-2026-11-09` (deux essais) · `parcours-5-monter-ton-cours-2026-11-09` › capture 25 · `parcours-fleches-2026-11-10` › sous le zoom au pincement · `planif-memos-canevas` › sorties · `presences-lot-d-enregistrement` › (b)(a) · `tableau-de-notation-1` › un titre de colonne ne se tronque jamais · `tableau-notation-note-chiffree-2026-12-20` › l'en-tête avec un long groupe · `temoin-enregistrement-lot-b` › placement 768 px, sombre · `texte-troue-reperes-enonces` › « Aucune annotation » en création · `vue-simple` › un geste commun.

## Essais de la base verts cette fois (4, « réparées »)

`carte-aide-materiel-2026-11-13` › I1 · 1180 × 820 ; `demo-deja-ouverte-troisieme-groupe-2026-11-23` › 1180 × 900 et 820 × 1180 ; `nous-faisons-evaluer-2026-11-20` › 1180 × 820 · « Partir d'un modèle ».

## État laissé sur le Mac

Arbre jugé `../labo-codex-1.290.0` sur `e741af7e4`, propre, jeton dans `scripts/.verdict-playwright.json` (copie : `~/Library/Caches/labo-codex-verdict/assemblage-1.290.0/jeton-e741af7e4.json`). Arbre du rapport `../labo-codex-1.290.0-rapport`. Les deux se retirent après la mise en ligne (`git worktree remove`, jamais `--force`). Mémoire libre 80 % à 14 h 44.
