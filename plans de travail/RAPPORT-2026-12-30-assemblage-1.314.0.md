# Rapport : verdict WebKit de la 1.314.0 — VERT (code 0)

Écrit le 30 déc. 2026 (heure du Mac), par la session de Claude Code du Mac. Mandat : `plans de travail/MANDAT-2026-12-30-assemblage-1.314.0.md`. Remplace le rapport d'étape `3f970b1e8`.

**Commit jugé : `0549e5b3453a5e251f1ef0fa9e64cedd6938f7e9`. Code 0, jeton écrit.** 2 926 essais joués dans 617 bancs : 2 876 verts, 37 verts au second essai, 13 rouges, tous connus à la même instruction, et 96 sautés. Aucun rouge neuf, aucun demi-morceau rejoué.

Le verdict s'est fait en deux temps : 1a à 5b le matin (arrêt par la garde de mémoire, 68 %), 6a à 20b après un redémarrage du Mac par Grégoire. Rien n'est poussé sur `main` ni sur la branche d'assemblage, rien n'est fusionné ni mis en ligne.

## 1. Ouverture

| Mesure | Première partie | Reprise |
|---|---|---|
| Dernier redémarrage | 30 déc., 8 h 46 min 56 s | 30 déc., 10 h 50 min 04 s |
| Node | 24.18.0 | 24.18.0 |
| Mémoire libre | 88 % | 88 % |
| Charge au départ | 6,85 avant l'installation | 5,59 avant le 6a |
| Alimentation | secteur | secteur |
| Autre vérification en cours | aucune | aucune |

`origin/main` (`af0331e28`), ancêtre du sommet, et le sommet n'ont pas bougé : vérifié avant le 1a, à la reprise et juste avant le jugement.

Arbre `../labo-codex-1.314.0` créé, `npm ci` fait. État précédent rangé sous `pw-morceaux-1.313.0-e8cf54726`, rien d'effacé.

## 2. Vitest

17 290 verts sur 17 290, 1 231 fichiers.

## 3. Bancs du point 3

Les cinquante bancs ont été joués : aucun rouge aux deux essais.

| Lot | Verts | Second essai | Sautés |
|---|---|---|---|
| Trois bancs neufs | 39 | 0 | 0 |
| Touchés, 1 à 12 | 62 | 1 | 1 |
| Touchés, 13 à 22 | 38 | 0 | 1 |
| Touchés, 23 à 35 | 48 | 4 | 1 |
| Touchés, 36 à 47 | 121 | 1 | 1 |

**Au second essai.**
- `carte-aide-materiel-2026-11-13:578` (`classe-de-banc.js:124`) : instruction connue.
- Quatre essais où `body` n'a pas la classe `vue-ortho` : `ortho-lot-1-dossier-seance-niveau:88` à 820 px (ligne 80), `ortho-menu-vue-orthopedagogie:116` (ligne 141) et `:183` à 1180 et à 820 px (ligne 213). Même attente déjà vue en 1.303.0, 1.307.0, 1.311.0 et 1.313.0, mais jamais quatre fois dans un même lot. **Au verdict, ces bancs (13a, 17a) sont verts au premier essai.** Cause non mesurée.
- `vue-simple-points:587` : `page.goto`, délai de 30 s. Vert au premier essai au verdict (12a).

## 4. Verdict

| Demi | Fin | Durée | Verts / second essai / rouges / sautés | Mémoire libre |
|---|---|---|---|---|
| 1a | 09 h 22 | 298 s | 65 / 1 / 0 / 1 | 83 → 82 % |
| 1b | 09 h 24 | 128 s | 52 / 1 / 0 / 0 | 82 → 78 % |
| 2a | 09 h 29 | 305 s | 67 / 1 / 0 / 7 | 80 → 79 % |
| 2b | 09 h 32 | 155 s | 89 / 1 / 0 / 6 | 71 → 69 % |
| 3a | 09 h 48 | 379 s | 88 / 1 / 0 / 2 | 80 → 77 % |
| 3b | 09 h 54 | 325 s | 80 / 0 / 1 / 4 | 77 → 77 % |
| 4a | 10 h 02 | 489 s | 65 / 1 / 0 / 4 | 77 → 76 % |
| 4b | 10 h 09 | 423 s | 71 / 3 / 1 / 2 | 76 → 70 % |
| 5a | 10 h 17 | 302 s | 80 / 1 / 0 / 6 | 71 → 69 % |
| 5b | 10 h 37 | 613 s | 88 / 4 / 0 / 2 | 70 → 68 % |
| 6a | 11 h 05 | 636 s | 71 / 0 / 4 / 4 | 88 → 85 % |
| 6b | 11 h 09 | 236 s | 75 / 0 / 1 / 1 | 85 → 86 % |
| 7a | 11 h 15 | 333 s | 66 / 2 / 0 / 0 | 86 → 86 % |
| 7b | 11 h 20 | 322 s | 91 / 2 / 0 / 2 | 85 → 85 % |
| 8a | 11 h 24 | 202 s | 75 / 1 / 0 / 0 | 85 → 85 % |
| 8b | 11 h 28 | 230 s | 82 / 2 / 0 / 1 | 85 → 85 % |
| 9a | 11 h 33 | 320 s | 81 / 2 / 0 / 0 | 84 → 85 % |
| 9b | 11 h 36 | 196 s | 70 / 1 / 0 / 4 | 84 → 85 % |
| 10a | 11 h 42 | 307 s | 76 / 1 / 2 / 10 | 85 → 85 % |
| 10b | 11 h 47 | 306 s | 69 / 6 / 1 / 0 | 83 → 85 % |
| 11a | 11 h 50 | 159 s | 58 / 0 / 2 / 0 | 84 → 85 % |
| 11b | 11 h 53 | 217 s | 67 / 0 / 0 / 4 | 85 → 85 % |
| 12a | 11 h 57 | 243 s | 69 / 0 / 0 / 1 | 83 → 84 % |
| 12b | 12 h 00 | 170 s | 54 / 0 / 0 / 4 | 84 → 84 % |
| 13a | 12 h 04 | 216 s | 55 / 0 / 0 / 0 | 84 → 84 % |
| 13b | 12 h 08 | 232 s | 53 / 0 / 0 / 0 | 84 → 84 % |
| 14a | 12 h 14 | 361 s | 125 / 0 / 0 / 4 | 84 → 84 % |
| 14b | 12 h 17 | 188 s | 61 / 0 / 0 / 0 | 83 → 84 % |
| 15a | 12 h 25 | 450 s | 82 / 0 / 1 / 1 | 84 → 84 % |
| 15b | 12 h 27 | 121 s | 57 / 0 / 0 / 0 | 82 → 82 % |
| 16a | 12 h 32 | 286 s | 64 / 0 / 0 / 0 | 82 → 82 % |
| 16b | 12 h 35 | 192 s | 62 / 0 / 0 / 1 | 82 → 82 % |
| 17a | 12 h 39 | 227 s | 70 / 0 / 0 / 0 | 82 → 82 % |
| 17b | 12 h 42 | 199 s | 79 / 0 / 0 / 1 | 82 → 82 % |
| 18a | 12 h 44 | 139 s | 61 / 0 / 0 / 1 | 82 → 82 % |
| 18b | 12 h 48 | 235 s | 75 / 0 / 0 / 2 | 82 → 82 % |
| 19a | 12 h 52 | 235 s | 88 / 1 / 0 / 17 | 82 → 82 % |
| 19b | 12 h 58 | 315 s | 84 / 3 / 0 / 2 | 81 → 82 % |
| 20a | 13 h 01 | 162 s | 50 / 1 / 0 / 1 | 82 → 82 % |
| 20b | 13 h 05 | 291 s | 61 / 1 / 0 / 1 | 82 → 82 % |

Le 5b et le 6a ont dépassé la limite de dix minutes de l'outil, qui les a passés en arrière-plan ; le 15a aussi, parce qu'il suivait le 14b dans la même commande. Chacun a continué jusqu'à sa fin, seul.

### 4.1 Les 13 rouges, tous connus à la même instruction

Les mêmes 13 essais qu'au verdict de la 1.313.0.

| Demi | Essai | Instruction |
|---|---|---|
| 3b | `groupe-nomme-son-cours-872b:22` | L202 (trois groupes pour deux) |
| 4b | `lot-a-anonymisation-enregistre:416` | L437 (24 pour 10) |
| 6a | `je-regarde-commentaires-2026-11-22:79`, deux formats | `deux-temps-de-banc.js` L89 (« 4 sur 10 » pour « 5 sur 10 ») |
| 6a | `nous-faisons-recevoir-2026-11-19:130`, deux formats | `classe-de-banc.js` L77 (« 2 sur 9 » pour « 3 sur 9 ») |
| 6b | `profil-942-lecon-manquee:122` | L212 |
| 10a | `je-regarde-lire-ta-classe-2026-11-22:62`, deux formats | L89 (même message) ; une fois, au premier essai, `deux-temps-de-banc.js` L160 |
| 10b | `aide-lot-2c-bis-1152:38` | L52 |
| 11a | `je-regarde-recevoir-2026-11-17:106`, deux formats | `recevoir-modele-de-banc.js` L183 |
| 15a | `perspective-coins-2026-11-17:81` | L155 |

La ligne 160 de `deux-temps-de-banc.js` est une instruction connue (#1344), mais elle n'avait pas été relevée pour `je-regarde-lire-ta-classe` ; l'essai de reprise tombe sur L89, connue.

### 4.2 Les 37 verts au second essai

**Huit essais dont je n'ai pas retrouvé l'échec dans les relevés de la 1.303.0 à la 1.313.0.** Verts à la reprise, cause non mesurée :
- Délai de 30 s dépassé, sans instruction : `triptyque-seme-produit-une-note:78` (1a), `position-de-lecture-1.280:86` (2a, dans son `beforeEach`), `dupliquer-copie-profonde-1298-cache:121` (2b), `parcours-6-donnees-a-l-abri-2026-11-09:543` (3a), `tampons-observation-lot-1-regler:278` (5b), `echap-fenetre-du-dessus-1258:72` (8b, dans son `beforeEach`).
- `critere-algorithmique-table-de-cas:86` (7b), ligne 116 : la phrase de la limite n'est pas encore écrite après la saisie de la tolérance.
- `profil-graphique-polaire-2026-12-29:91` (9b), ligne 110 : le style du trait est lu vide au lieu de « none » ; les points du graphique, vérifiés juste avant, sont bons.

**Un essai déjà aux intermittents de la base** : `pratique-restee-en-denotation-2026-12-04:63` (4a, délai de 60 s).

**Les 28 autres tombent sur une instruction déjà relevée** :
- 1b à 5b, huit : `tableau-notation-note-chiffree-2026-12-20:134` (150), `codex-1281-lot-a-demo-et-ouverture:160`, `:181` et `:399` (`deux-temps-de-banc.js:160`), `entree-demo-2026-11-30:159` (125), `carte-aide-materiel-2026-11-13:578` (`classe-de-banc.js:124`), `critere-algorithmique-palette:169` en portrait et en paysage (210).
- 7a à 9a, sept : `je-regarde-cours-2026-11-19:158`, deux formats (54), `palette-evaluation-un-defilement-1214:195` (224), `je-regarde-donnees-2026-11-22:84` (`deux-temps-de-banc.js:160`), `evaluation-lot-2026-11-27:191` (185), `deux-temps-modelisation-2026-11-12:329` et `:389` (`deux-temps-de-banc.js:160`).
- 10a et 10b, sept : `copie-demo-bibliotheque-31-oct:51` (110), `hors-ligne-lot-1-codex-plus-recent:145`, `:160`, `:179` et `:236` (`deux-temps-de-banc.js:160`), `palette-retroaction-compacte:240` (252), `seuils-une-source:30` (47).
- 19a à 20b, six : `tableau-de-notation-1:588` (527), `comparaison-parcours-guide-2026-12-29:158` (176), `exports-2026-12-01:58` (114), `parcours-2-ma-classe-2026-11-09:236` (214), `grilles-sous-criteres-condense:53` (88), `statut-incomplet-travail-en-cours:136` (154, vu en 1.312.0 : la pastille « Incomplet » n'est pas encore active ; ce n'est pas un écart de note).

La ligne 160 de `deux-temps-de-banc.js` était la ligne 157 avant la 1.311.0.

### 4.3 Points d'attention du mandat

- **Les trois bancs à regarder** : aucun rouge. `codex-de-depart-2026-11-20` et `planif-modele-ia-963` (9b) sont verts au premier essai ; `tampons-observation-lot-1-regler` (5b) a un essai vert au second essai. Aucune comparaison à la 1.313.0 n'a été nécessaire.
- **Notes, données d'avant, anonymisation (a, b, c)** : aucun rouge neuf ne s'y rapporte. Je n'ai pas fait de mesure à la main en plus des bancs.
- **Focus et rappel de sauvegarde (i, j)** : aucun banc à accorder.
- **Délégation (règle 18)** : aucun cas. Le point 3 bis n'a pas servi.

### 4.4 La base

- Neuf entrées de la base sont vertes : `carte-aide-materiel` I1, `demo-deja-ouverte-troisieme-groupe` (deux formats), `nous-faisons-evaluer-2026-11-20` à 1180 × 820, `parcours-8-commentaires` à 820 px, `pied-de-page-et-assistance` en vue étendue (quatre formes).
- Une entrée n'est « pas jouée » : `accueil-epure-2026-11-07`, « deux moitiés symétriques », comme à la 1.313.0.

## 5. Mémoire

- Avant le second redémarrage : 83 % au 1a, puis 69 % après le 2b (remontée à 80 % en deux minutes), 69 % après le 5a (70 % après dix minutes, soit le seuil sans être dessous : 5b joué), 68 % après le 5b, sans remontée après dix minutes. Arrêt. `kernel_task` affichait 21 Go à 10 h 17. Cause non établie.
- Après : entre 81 et 88 % du 6a au 20b, sans baisse marquée.

## 6. Garde des processus

Avant le 13a, mon script d'aide a refusé de partir : il comptait comme une suite en cours une boucle d'attente d'une autre session Claude, dont la commande contient le texte « playwright test ». Aucune suite ne tournait. J'ai fait ignorer ces lignes de commande à ma copie du script, hors du dépôt. La garde de mémoire n'a pas été touchée ni forcée, et l'autre session n'a pas été arrêtée.

## 7. Suite

La fusion et la mise en ligne reviennent au fil d'assemblage. L'arbre `../labo-codex-1.314.0`, qui porte le jeton non versionné, est gardé jusqu'à la mise en ligne.
