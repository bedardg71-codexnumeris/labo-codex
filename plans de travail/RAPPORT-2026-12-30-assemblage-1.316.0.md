# Rapport : verdict WebKit commun de la 1.315.0 et de la 1.316.0 — VERT (code 0)

Écrit le 30 déc. 2026 (heure du Mac), par la session de Claude Code du Mac. Mandat : `plans de travail/MANDAT-2026-12-30-assemblage-1.316.0.md`.

**Commit jugé : `0f24db91cee974edf88f0ee6fca8b46628698de4`. Code 0, jeton écrit.** 2 979 essais joués dans 628 bancs : 2 942 verts, 24 verts au second essai, 13 rouges, tous connus à la même instruction, et 96 sautés. Aucun rouge neuf, aucun demi-morceau rejoué.

**À lire avant la mise en ligne : § 5.** Un essai vert au second essai est rouge à chaque fois quand il est joué seul, et vert en ligne. La cause est mesurée : c'est l'essai qui est à accorder, pas l'application.

Rien n'est poussé sur `main` ni sur la branche d'assemblage, rien n'est fusionné ni mis en ligne. Aucun code n'a été modifié.

## 1. Ouverture

| Mesure | Premier passage (`1b6c36b56`) | Verdict (`0f24db91c`) |
|---|---|---|
| Dernier redémarrage | 30 déc., 16 h 06 min 00 s | 30 déc., 18 h 36 min 12 s |
| Node | 24.18.0 | 24.18.0 |
| Mémoire libre | 88 % | 89 % |
| Alimentation | secteur | secteur |
| Autre vérification en cours | aucune | aucune |

`origin/main` (`911a6ae7b`) est ancêtre du sommet et n'a pas bougé : vérifié à l'ouverture, avant le 1a et juste avant le jugement. Playwright 1.60.0. L'état du verdict précédent était déjà rangé sous `pw-morceaux-1.315.0-48a6247d7`.

## 2. Vitest

17 562 verts sur 17 562, 1 244 fichiers, sur les deux sommets.

## 3. Premier passage, sur `1b6c36b56` : un vrai défaut, pas de verdict

Les 58 bancs du point 3 ont été joués.

- **Onze bancs neufs** : 47 verts, 1 au second essai, 3 rouges. `demarche-grille-2026-12-30:289`, ligne 295, à 1180, 820 et 390 px, 9 fois sur 9. Le menu « Échelle » mesurait 22 px et l'accent du « É » était coupé : dans le WebKit du Mac, un menu natif ignore `min-height`.
- **Quarante-sept autres bancs** : 304 verts, 9 au second essai, 0 rouge, 18 sautés.

Au second essai : `deux-temps-modelisation:329` et `:389` (`deux-temps-de-banc.js:160`), `entree-demo:272` (125), `grilles-sous-criteres-condense:53` (88), `parcours-2-ma-classe:236` (214), `seuils-une-source:30` (47), instructions déjà relevées ; `moyenne-du-groupe-2026-12-30:41` (53, voir § 4.2) ; `parcours-1-et-2:377` (406, sans doute l'instable cité en `:388` au mandat, non vérifié) ; `accueil-unique-2026-12-30:140` (35) et `vue-simple:1868` (46), page qui ne finit pas de charger dans le délai.

`30b593fd2`, poussé entre-temps, a été écarté par le fil d'assemblage et n'a pas été joué.

## 4. Verdict, de zéro, sur `0f24db91c`

**Avant le verdict**, selon la consigne du fil d'assemblage, sept bancs seulement ont été rejoués ; les autres bancs du point 3 l'avaient été sur `1b6c36b56` et sont tous dans le verdict.

- Menu « Échelle » : 46 px, accent du « É » entier (vu sur la capture).
- `grilles-sous-criteres-condense`, `parcours-5-monter-ton-cours-2026-11-09`, `parcours-5-nous-faisons-2026-11-19` : 8 verts, 1 au second essai (`condense:53`, ligne 88, connue). `condense:132` et les deux `parcours-5` : verts au premier essai.
- `demarche-grille`, `demarche-cartouche`, `moyenne-du-groupe`, `vue-simple` : 74 verts, 1 au second essai (`moyenne-du-groupe:41`).

| Demi | Fin | Durée | Verts / second essai / rouges / sautés | Mémoire libre |
|---|---|---|---|---|
| 1a | 18 h 58 | 374 s | 94 / 2 / 0 / 1 | 85 → 84 % |
| 1b | 19 h 01 | 191 s | 69 / 1 / 0 / 9 | 84 → 84 % |
| 2a | 19 h 06 | 279 s | 74 / 1 / 0 / 3 | 84 → 83 % |
| 2b | 19 h 12 | 380 s | 80 / 1 / 1 / 1 | 83 → 82 % |
| 3a | 19 h 18 | 335 s | 63 / 0 / 0 / 6 | 82 → 83 % |
| 3b | 19 h 22 | 249 s | 78 / 0 / 0 / 1 | 85 → 85 % |
| 4a | 19 h 27 | 264 s | 77 / 1 / 0 / 1 | 85 → 84 % |
| 4b | 19 h 30 | 215 s | 62 / 1 / 0 / 0 | 84 → 85 % |
| 5a | 19 h 33 | 133 s | 53 / 0 / 0 / 1 | 85 → 76 % |
| 5b | 19 h 39 | 391 s | 110 / 1 / 0 / 4 | 75 → 83 % |
| 6a | 19 h 43 | 199 s | 59 / 1 / 0 / 5 | 83 → 83 % |
| 6b | 19 h 47 | 279 s | 74 / 0 / 0 / 3 | 83 → 82 % |
| 7a | 19 h 51 | 238 s | 68 / 0 / 0 / 1 | 82 → 82 % |
| 7b | 19 h 56 | 298 s | 86 / 0 / 0 / 2 | 82 → 82 % |
| 8a | 20 h 01 | 262 s | 69 / 0 / 0 / 0 | 82 → 82 % |
| 8b | 20 h 04 | 214 s | 84 / 0 / 1 / 1 | 82 → 82 % |
| 9a | 20 h 08 | 205 s | 53 / 0 / 0 / 0 | 81 → 82 % |
| 9b | 20 h 12 | 226 s | 54 / 0 / 1 / 7 | 82 → 82 % |
| 10a | 20 h 18 | 379 s | 88 / 1 / 0 / 0 | 82 → 82 % |
| 10b | 20 h 25 | 383 s | 71 / 0 / 1 / 14 | 82 → 82 % |
| 11a | 20 h 31 | 408 s | 59 / 2 / 2 / 4 | 82 → 81 % |
| 11b | 20 h 35 | 207 s | 65 / 0 / 0 / 2 | 81 → 80 % |
| 12a | 20 h 50 | 895 s | 62 / 0 / 2 / 6 | 80 → 80 % |
| 12b | 20 h 54 | 233 s | 83 / 1 / 0 / 0 | 76 → 81 % |
| 13a | 20 h 56 | 129 s | 40 / 0 / 0 / 4 | 80 → 81 % |
| 13b | 21 h 02 | 359 s | 56 / 2 / 1 / 0 | 81 → 81 % |
| 14a | 21 h 08 | 372 s | 85 / 2 / 0 / 0 | 81 → 81 % |
| 14b | 21 h 13 | 281 s | 79 / 1 / 0 / 0 | 81 → 81 % |
| 15a | 21 h 19 | 340 s | 61 / 0 / 2 / 0 | 81 → 81 % |
| 15b | 21 h 25 | 378 s | 98 / 2 / 0 / 4 | 79 → 81 % |
| 16a | 21 h 31 | 320 s | 52 / 0 / 2 / 1 | 81 → 81 % |
| 16b | 21 h 37 | 385 s | 77 / 0 / 0 / 0 | 81 → 81 % |
| 17a | 21 h 41 | 228 s | 65 / 0 / 0 / 0 | 81 → 81 % |
| 17b | 21 h 46 | 270 s | 96 / 2 / 0 / 1 | 81 → 81 % |
| 18a | 21 h 50 | 270 s | 94 / 0 / 0 / 0 | 81 → 81 % |
| 18b | 21 h 56 | 316 s | 100 / 1 / 0 / 4 | 81 → 81 % |
| 19a | 21 h 59 | 215 s | 91 / 0 / 0 / 7 | 81 → 81 % |
| 19b | 22 h 02 | 165 s | 70 / 1 / 0 / 1 | 81 → 81 % |
| 20a | 22 h 06 | 214 s | 67 / 0 / 0 / 1 | 81 → 81 % |
| 20b | 22 h 09 | 185 s | 76 / 0 / 0 / 1 | 81 → 81 % |

Tout s'est joué au premier plan, sauf la fin du 12a : il suivait le 11b dans la même commande, qui a dépassé la limite de dix minutes de l'outil. Il a continué seul jusqu'à sa fin. Au premier passage, la même chose est arrivée au lot des bancs 35 à 42.

### 4.1 Les 13 rouges, tous connus à la même instruction

Les mêmes 13 essais qu'au verdict de la 1.314.0.

| Demi | Essai | Instruction |
|---|---|---|
| 2b | `perspective-coins-2026-11-17:81` | L155 |
| 8b | `groupe-nomme-son-cours-872b:22` | L202 (trois groupes pour deux) |
| 9b | `lot-a-anonymisation-enregistre:416` | L437 (24 pour 10) |
| 10b | `aide-lot-2c-bis-1152:38` | L52 |
| 11a | `je-regarde-commentaires-2026-11-22:79`, deux formats | `deux-temps-de-banc.js` L89 (« 4 sur 10 » pour « 5 sur 10 ») ; une fois, au premier essai, L160 (vue en 1.312.0) |
| 12a | `nous-faisons-recevoir-2026-11-19:130`, deux formats | `classe-de-banc.js` L77 (« 2 sur 9 » pour « 3 sur 9 ») ; à 1180 × 820, le premier essai a dépassé son délai de 480 s, le second tombe sur L77 |
| 13b | `profil-942-lecon-manquee:122` | L212 |
| 15a | `je-regarde-lire-ta-classe-2026-11-22:62`, deux formats | `deux-temps-de-banc.js` L89 (même message) |
| 16a | `je-regarde-recevoir-2026-11-17:106`, deux formats | `recevoir-modele-de-banc.js` L183 |

### 4.2 Les 24 verts au second essai

**Seize tombent sur une instruction déjà relevée** : `codex-1281-lot-a-demo-et-ouverture:339`, `deux-temps-modelisation:293` et `:389`, `hors-ligne-lot-1-codex-plus-recent:145` et `:236` (`deux-temps-de-banc.js:160`, ligne 157 avant la 1.311.0) ; `comparaison-parcours-guide:158` (176), `entree-demo:272` (125), `evaluation-lot:191` (185), `grilles-sous-criteres-condense:53` (88), `palette-evaluation-un-defilement-1214:195` (224), `palette-retroaction-compacte:240` (252), `parcours-2-ma-classe:236` (214), `seuils-une-source:30` (47), `statut-incomplet-travail-en-cours:136` (154), `tableau-notation-note-chiffree:134` (150), `texte-troue-reperes-enonces:173` (196).

**Deux sont expliqués** :
- `moyenne-du-groupe-2026-12-30:41` (13b), délai de 150 s dépassé. Vert au second essai aux trois passages du jour. Cause établie par le fil d'assemblage sous WebKit de Linux, pas par moi : le profil se redessine 100 ms après l'arrivée et ramène à lui. L'essai accordé est prêt de leur côté.
- `profil-graphique-polaire-2026-12-29:91` (17b), ligne 134 : § 5.

**Six sans relevé antérieur, cause non mesurée** :
- Délai dépassé : `palettes-une-famille:117` (1a), `tableau-blanc-objets:401` (1b, chargement de la page, ligne 38), `par-standards-lot-2-inscrire:65` (2a), `grille-critere-ajoute-enregistrer-957:164` (2b), `planif-palette-compacte:246` (18b).
- `statut-incomplet-travail-en-cours:258` (11a), ligne 267 : la pastille n'est pas encore là. Même symptôme qu'à la ligne 154, connue ; ce n'est pas un écart de note.

### 4.3 La base

- Cinq entrées de la base sont vertes : `carte-aide-materiel` I1, `demo-deja-ouverte-troisieme-groupe` (deux formats), `nous-faisons-evaluer-2026-11-20` à 1180 × 820, `parcours-8-commentaires` à 820 px.
- Cinq entrées ne sont « pas jouées » : `accueil-epure-2026-11-07`, « deux moitiés symétriques », comme en 1.314.0, et les quatre formes de `pied-de-page-et-assistance` en vue étendue (l'ancien mot « Assistance », point d du mandat).

## 5. `profil-graphique-polaire:91`, groupe « Par standards » : l'essai est à accorder

**Le fait.** Ligne 134, l'essai exige qu'un clic sur « niveau », dans le graphique du profil, n'écrive rien. La clé `demo_indicesPatternsRaI` change. Joué seul, sans reprise, en alternant : rouge 8 fois sur 8 dans la 1.316.0, vert 8 fois sur 8 en ligne (`911a6ae7b`).

**La cause, mesurée par une sonde qui note chaque écriture de cette clé.**
1. L'essai pose lui-même deux seuils dans l'échelle de la démo, puis ouvre le profil.
2. L'ouverture de Suivi relance le calcul du groupe (`chargerTableauBordApercu`, puis `calculerEtStockerPatternsGroupe`), environ 0,1 s après la photo du stockage prise par l'essai.
3. Ce calcul donne un autre résultat, puisque les seuils ont changé : il est écrit.

| Sonde | Clé changée |
|---|---|
| 1.316.0, avec le clic | oui |
| 1.316.0, SANS le clic | oui, dans les 2,5 s |
| 1.316.0, photo prise 3 s plus tard, avec le clic | non |
| En ligne, avec le clic | non |

Le clic n'écrit donc rien. En ligne, le même calcul se relance au même moment, mais rend « Données insuffisantes » avant comme après : rien à écrire. Dans la 1.316.0, la RàI lit les cibles en « Par standards » : c'est le changement voulu de la 1.315.0 (point a du mandat).

**Les notes.** Pour les dix élèves fictifs du groupe, la performance gardée à côté du niveau RàI est la même dans les deux versions, avant et après les seuils.

**Remède proposé (non appliqué)** : dans l'essai, attendre la fin de ce calcul avant la photo. Tant qu'il n'est pas accordé, il peut rougir aux deux essais à un prochain verdict.

**Une observation, pas un défaut établi** : le premier élève fictif du groupe a une performance de 0 et reçoit « Stable », niveau 1, une fois les seuils posés. Je n'ai pas cherché pourquoi ; c'est à regarder avec le sens voulu de la RàI « Par standards ».

## 6. Points d'attention du mandat

- **Notes, données d'avant, anonymisation (a, b)** : aucun rouge neuf ne s'y rapporte. Hors le § 5, je n'ai pas fait de mesure à la main en plus des bancs.
- **Réserve hors ligne (h)** : aucun essai figé.
- **Focus et rappel de sauvegarde (i, j)** : aucun banc à accorder.
- **Délégation (règle 18) et point 3 bis** : aucun cas pendant le verdict. Les nouveaux sommets touchaient des fichiers servis ; le fil d'assemblage les a donnés comme sommets du lancement.

## 7. Mémoire

- Premier passage : 88 % à l'ouverture, 71 % après les 58 bancs, avec un creux à 67 %. D'où le second redémarrage.
- Verdict : entre 80 et 85 % presque tout du long, trois creux passagers (75 % après le 5a, 76 % avant le 12b, 79 % avant le 15b), 81 % à la fin. Aucun redémarrage nécessaire, garde jamais forcée.

## 8. Suite

La fusion et la mise en ligne reviennent au fil d'assemblage. L'arbre `../labo-codex-1.316.0`, qui porte le jeton non versionné, est gardé jusqu'à la mise en ligne ; `../labo-codex-1.315.0` et `../labo-codex-base` aussi, comme demandé.
