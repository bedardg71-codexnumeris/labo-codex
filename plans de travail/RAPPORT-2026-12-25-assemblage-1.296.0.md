# Rapport : verdict WebKit de la 1.296.0 (versions 1.295 et 1.296 ensemble)

Écrit le 25 déc. 2026 (Toronto) par la session de Claude Code sur le Mac, d'après `plans de travail/MANDAT-2026-12-25-assemblage-1.296.0.md`. Sommet jugé : `f33e65d862333f7feb501bfdeb27d3d33526e9be`. Heures de Toronto.

**En une ligne : verdict vert (code 0). 2 525 essais joués, 2 484 verts, 21 verts au second passage, 20 rouges, tous à la base, aucun rouge neuf, 80 sautés. Aucun cas de délégation (règle 18).**

## 1. Ouverture (15 h 41 à 15 h 46)

- Node 24.18.0. `origin/main` = `5b31697b0607b166dec7653db3bb05b332c842e5`, sommet de `origin/assemblage/1.296.0-2026-12-25` = `f33e65d86`, `origin/main` ancêtre du sommet : conformes au lancement.
- Aucun processus playwright ni vitest en cours.
- Redémarrage à 15 h 39 le 25 déc. (après 14 h 45). Secteur, batterie à 100 %. Mémoire libre 89 %.
- Charge à 210 au sortir du redémarrage ; attendue sous 8 (6,1 à 15 h 45) avant de rien lancer.
- **Écart : l'arbre `../labo-codex-1.294.0` n'existe plus.** Le point 5 ne mesure donc que l'« après ».
- Arbre à part `../labo-codex-1.296.0`, branche locale `assemblage/1.296.0-2026-12-25` ; `npm ci` dans `tests/`.
- État du verdict de la 1.294 mis de côté : `pw-morceaux-1.294.0-e226e0b7d`, rien effacé.

## 2. Vitest (15 h 46)

Entier, depuis `tests/` : 1 160 fichiers, **16 002 essais verts**, 55 s.

## 3. Bancs d'avant le verdict (15 h 49 à 15 h 55)

Sous WebKit, en deux tranches au premier plan : **89 essais, 89 verts au premier passage**, aucun rejoué.

| Tranche | Bancs | Essais |
|---|---|---|
| 1 | `1026-vignettes-refaites-a-l-affichage`, `codex-1011-ouvert-sans-espace`, `codex-1012-*` (3 fichiers), `codex-1014-codex-complet`, `codex-1182-*`, `codex-1183-*` | 39 verts |
| 2 | `codex-1184-*`, `codex-1186-*`, `reunir-grilles-291`, `import-echelles-inter-trimestre-479`, `partage-fichier-dit-ce-qu-il-est-1296-c`, `cases-de-niveau-largeur-1294`, `base-lisible-avant-les-modules-2026-12-22`, `chargeur-apres-la-base-1-294`, `reserve-hors-ligne-lot-a`, `reserve-hors-ligne-lot-b` | 50 verts |

`codex-1011` (5), ses deux essais : verts sur le Mac, comme attendu.

## 4. Verdict complet (15 h 55 à 18 h 56)

`pas.sh`, un demi-morceau par appel, au premier plan, sous `caffeinate -i`. 560 fichiers de bancs, tous dans le découpage en 20 morceaux. Bancs neufs dans les morceaux : 1026 en 5a, 1294 en 2b, 291 en 7b, 479 en 10a, 1296-c en 20a ; tous verts.

Mémoire libre entre 82 et 86 % d'un bout à l'autre, compresseur entre 611 et 685 Mo, charge entre 1,9 et 5,2. La garde n'a jamais refusé.

**Deux demi-morceaux coupés par le chien de garde à 8 min, rejoués par la commande directe :**

| Demi-morceau | Coupé | Rejoué | Cause |
|---|---|---|---|
| 13a | 17 h 32 (485 s) | code 0, 502 s | le découpage y range maintenant `tampons-observation-lot-1-regler` (244 s ici, 276 s à la 1.294) |
| 17a | 18 h 17 (485 s) | code 1 (rouges connus), 413 s | le découpage y range maintenant `nous-faisons-recevoir-2026-11-19` (259 s ici, 255 s à la 1.294) |

Les durées de chaque banc de ces deux demi-morceaux sont les mêmes qu'au verdict de la 1.294.0, à la seconde près pour la plupart : c'est la composition qui a changé (cinq bancs neufs déplacent le découpage), pas la vitesse de l'application.

### Jugement (18 h 57)

`juger 20` : **code 0**. Jeton écrit pour `f33e65d8` : « 2525 essais en 20 morceaux : 2484 verts, 21 au second essai, 20 rouges (20 connus), 80 sautés ». Rouges neufs : aucun. Bancs non joués : aucun.

### Les 20 rouges, tous à la base (`scripts/playwright-baseline.json`, identique à `main`)

| Banc | Essais | Ligne de l'échec |
|---|---|---|
| `accueil-epure-2026-11-07` (pied de page) | 1 | 230 |
| `aide-lot-2c-bis-1152` | 1 | 52 |
| `groupe-nomme-son-cours-872b` | 1 | 202 |
| `je-regarde-commentaires-2026-11-22` (B, deux tailles) | 2 | 87 |
| `je-regarde-lire-ta-classe-2026-11-22` (B, deux tailles) | 2 | 87 |
| `je-regarde-recevoir-2026-11-17` (B, deux tailles ; la course connue) | 2 | 183 |
| `lot-a-anonymisation-enregistre` (R5) | 1 | 437 |
| `nous-faisons-recevoir-2026-11-19` (voie des fichiers, deux tailles) | 2 | 60 |
| `palette-evaluation-compacte` (la bulle au toucher) | 1 | 324, puis 350 |
| `parcours-8-commentaires-2026-11-09` (820 px) | 1 | 237, puis 142 |
| `perspective-coins-2026-11-17` (A2) | 1 | 155 |
| `pied-de-page-et-assistance-2026-11-10` (quatre variantes) | 4 | 53 |
| `profil-942-lecon-manquee` (anonymisation) | 1 | 212 |

Aucun banc `codex-*` ni `lot-i*` parmi eux.

### Les 21 essais verts au second passage

Quatre sont aux intermittentes de la base : `grilles-sous-criteres-condense:52`, `palette-evaluation-compacte:372`, `texte-troue-badges-dans-la-phrase:60`, `evaluation-lot-2026-11-27:191`.

Dix-sept n'y sont pas. Quatorze des 21 l'étaient déjà au verdict de la 1.294.0 (27 cette fois-là).

| Essai | Aussi à la 1.294.0 |
|---|---|
| `carte-aide-materiel-2026-11-13:579` | oui |
| `copie-demo-bibliotheque-31-oct:51` | oui |
| `entree-demo-2026-11-30:159` (deux tailles) et `:272` | oui (les trois) |
| `evaluer-868-avec-ou-sans-copie:212` | oui |
| `parcours-fleches-2026-11-10:425` | oui |
| `palette-retroaction-compacte:240` | oui |
| `presences-lot-d-enregistrement:126` | oui |
| `seuils-une-source:30` | oui |
| `tableau-notation-note-chiffree-2026-12-20:132` | oui |
| `exports-2026-12-01:58` (`window.__liberer is not a function`, ligne 114) | non |
| `nous-faisons-evaluer-2026-11-20:37` (820 × 1180) | non |
| `palette-evaluation-un-defilement-1214:195` | non |
| `parcours-8-commentaires-2026-11-09:857` | non |
| `tableau-de-notation-1:575` | non |
| `temoin-enregistrement-lot-b:462` | non |

Aucun banc `codex-*` ni `lot-i*` parmi eux. `seuils-une-source:30` touche les seuils du dépistage : vert au second passage ici, et déjà au second passage sur la 1.294.0.

### Cinq essais de la base maintenant verts

`base-lisible-avant-les-modules-2026-12-22`, `carte-aide-materiel-2026-11-13` (I1, 1180 × 820), `demo-deja-ouverte-troisieme-groupe-2026-11-23` (deux tailles), `nous-faisons-evaluer-2026-11-20` (1180 × 820). La base n'a pas été touchée.

## 5. Points d'attention du mandat

- **(a) Notes, niveaux, dépistage** : aucun rouge là-dessus. Un seul essai de ce terrain a hésité, `seuils-une-source:30`, vert au second passage, et il hésitait déjà à la 1.294.0.
- **(b) `js/codex.js`** : tous les bancs `codex-*` et `lot-i*` sont verts au premier passage, au point 3 comme dans le verdict. `codex-1011` (5) est vert sur le Mac.
- **(c) `base-lisible-avant-les-modules-2026-12-22`** : vert au point 3 et vert dans le verdict. C'est la troisième fois de suite dans un verdict. La base n'a pas été touchée.
- **(d) `je-regarde-recevoir-2026-11-17`** : rouge à la ligne 183, les deux tailles, comme à la base.
- **(e) Rouge hors base** : aucun. Rien n'a été rejoué sur `main`.

Délégation (règle 18) : aucun cas 1, aucun cas 2, aucun arrêt.

## 6. Mémoire des vignettes (#1026)

Pour information ; ce résultat ne retient pas la mise en ligne. Mesuré après le jeton, de 19 h 01 à 19 h 02, sous le WebKit de Playwright, sur l'arbre de la 1.296.0, 394 productions fictives, une mesure à la fois. **L'« avant » n'a pas été mesuré : l'arbre `../labo-codex-1.294.0` n'existe plus.** Il n'y a donc pas de comparaison, seulement l'état de la 1.296.0.

Mémoire résidente des processus du WebKit du banc (`ps`), en Mo :

| Mode | Départ | Sommet | Fin (après ramasse-miettes) | Retenu | Durée | Mémoire libre du Mac (minimum) |
|---|---|---|---|---|---|---|
| `affichage` (la grille défilée écran par écran) | 580 | 1 009 | 1 009 | 429 | 14,4 s | 81 % |
| `tout` (`genererMiniaturePDF` 394 fois d'affilée) | 577 | 749 | 751 | 174 | 9,6 s | 82 % |

En mode `affichage`, la mémoire monte par paliers (731 après 66, 935 après 186, 996 après 306) puis plafonne ; les 394 vignettes sont faites, le premier écran rempli en 1,1 s. La garde de 60 % n'a jamais été approchée. Ce que la mesure ne dit pas : le processus graphique de Safari lui-même, ni l'iPad.

## 7. Ce que ce verdict ne couvre pas

Safari lui-même et l'iPad ; l'ouverture d'un vrai gros codex sur l'iPad ; la vraie session Cloudflare Access ; le retour arrière Netlify vers une version d'avant la 1.292.

## 8. État laissé

- Arbre `../labo-codex-1.296.0` gardé jusqu'à la mise en ligne. Seul ce rapport y change.
- État du verdict : `~/Library/Caches/labo-codex-verdict/pw-morceaux` (1.296.0, `f33e65d86`) ; celui de la 1.294 dans `pw-morceaux-1.294.0-e226e0b7d`.
- Rien sur `main`. Aucune demande de fusion touchée.
