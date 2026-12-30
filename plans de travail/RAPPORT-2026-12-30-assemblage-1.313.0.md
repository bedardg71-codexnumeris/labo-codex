# Rapport : verdict WebKit de la 1.313.0 — VERT (code 0)

Écrit le 30 déc. 2026 (heure du Mac), par la session de Claude Code du Mac. Mandat : `plans de travail/MANDAT-2026-12-29-assemblage-1.313.0.md`. Remplace le rapport provisoire `c806240a3`.

**Commit jugé : `e8cf54726474b1ff9d483caf3d81a9d6824f3170`. Code 0, jeton écrit à 7 h 01.** 2 895 essais joués dans 614 bancs : 2 857 verts, 25 verts au second essai, 13 rouges, tous connus à la même instruction, et 96 sautés. Aucun rouge neuf, aucun demi-morceau rejoué.

Le verdict s'est fait en deux temps : 1a à 3b dans la nuit (arrêt par la garde de mémoire, 69 %), 4a à 20b après un redémarrage du Mac par Grégoire. Rien n'est poussé sur `main` ni sur la branche d'assemblage, rien n'est fusionné ni mis en ligne.

## 1. Ouverture

| Mesure | Valeur |
|---|---|
| Dernier redémarrage | 29 déc., 23 h 14 min 25 s |
| Node | 24.18.0 |
| `origin/main` | `9a0da5250`, ancêtre du sommet, inchangé |
| Mémoire libre | 88 % |
| Charge | 117 juste après le démarrage, 7,5 avant l'installation |
| Alimentation | secteur |
| Autre vérification en cours | aucune |

Reprise du 30 déc. : redémarré à 4 h 33 min 37 s, secteur, 87 % de mémoire libre, charge 7,5 au départ du 4a, aucune autre vérification. `origin/main` (`9a0da5250`) et le sommet n'avaient pas bougé, ni à la reprise ni juste avant le jugement.

Arbre `../labo-codex-1.313.0` créé, `npm ci` fait. État précédent rangé sous `pw-morceaux-1.312.0-dcac5219b`. L'arbre `../labo-codex-1.312.0` est gardé : il contient le jeton et une trace d'essai non versionnés.

## 2. Vitest

17 263 verts sur 17 263, 1 229 fichiers, sur `ebafa0c03` puis sur `e8cf54726`.

## 3. Bancs du point 3

| Sommet | Lot | Résultat |
|---|---|---|
| `749523a67` | neufs et touchés | 92 verts, 14 rouges aux deux essais, 10 sautés |
| `749523a67` | voisins | 127 verts, 2 au second essai, 4 sautés |
| `e8cf54726` | neufs et touchés | 105 verts, 1 au second essai, aucun rouge, 10 sautés |

Les bancs voisins n'ont pas été rejoués à part sur `e8cf54726` ; ils sont dans le plan du verdict (614 bancs).

**Les 14 rouges de `749523a67`.**
- Douze sur la couleur du film. Le même film, lu par ce WebKit dans une page vide, sans Luciole, donne la même teinte à une unité près : rouge 247,36,0, bleu 26,34,255, cyan 70,253,255, quand un rouge peint directement donne 255,0,0. L'image est celle du bon instant. Mesuré pour dix ; déduit des seuils pour les deux qui comptent des pixels cyan (`tableau-blanc-export` :169 et :531).
- Un sur le focus (`tableau-blanc-planche:165`, ligne 180), corrigé dans l'application par le fil d'assemblage.
- Un sur la ressemblance à l'écran (`tableau-blanc-export:438`, ligne 474 : 28,2 pour un seuil de 26). Cause non mesurée ici.

Le fil d'assemblage a poussé `e8cf54726` et l'a accepté explicitement pour ce seul sha, car il change aussi l'application.

**Au second essai.** `annotation-texte-zone-entiere-1210:89` (« browserContext.close: Test ended ») ; `tableau-blanc-rangement:285` (`page.goto`, 20 s) ; `tableau-blanc-planche:192` (`page.goto`, 15 s).

**Films WebM (point d).** Les trois films s'ouvrent. Mené à sa durée exacte, `couleurs-12s.webm` montre la bonne dernière image (mesuré hors de Luciole, pas sur la vidéo du tableau).

## 4. Verdict

| Demi | Fin | Durée | Verts / second essai / rouges / sautés | Mémoire libre |
|---|---|---|---|---|
| 1a | 0 h 21 | 508 s | 93 / 1 / 0 / 2 | 84 → 83 % |
| 1b | 0 h 26 | 283 s | 74 / 0 / 1 / 5 | 83 → 83 % |
| 2a | 0 h 33 | 387 s | 66 / 1 / 0 / 4 | 83 → 78 % |
| 2b | 0 h 39 | 402 s | 73 / 1 / 1 / 2 | 77 → 75 % |
| 3a | 0 h 45 | 314 s | 76 / 3 / 0 / 6 | 75 → 72 % |
| 3b | 0 h 56 | 608 s | 90 / 2 / 0 / 2 | 72 → 69 % |
| 4a | 4 h 48 | 621 s | 69 / 0 / 4 / 4 | 88 → 85 % |
| 4b | 4 h 52 | 236 s | 75 / 0 / 1 / 1 | 85 → 85 % |
| 5a | 4 h 57 | 287 s | 70 / 1 / 0 / 0 | 85 → 85 % |
| 5b | 5 h 02 | 312 s | 92 / 1 / 0 / 2 | 85 → 85 % |
| 6a | 5 h 06 | 217 s | 74 / 1 / 0 / 0 | 85 → 85 % |
| 6b | 5 h 09 | 197 s | 83 / 1 / 0 / 1 | 85 → 86 % |
| 7a | 5 h 14 | 296 s | 81 / 0 / 0 / 0 | 85 → 86 % |
| 7b | 5 h 18 | 193 s | 71 / 0 / 0 / 4 | 86 → 86 % |
| 8a | 5 h 24 | 364 s | 74 / 1 / 2 / 10 | 86 → 85 % |
| 8b | 5 h 28 | 264 s | 73 / 2 / 1 / 0 | 85 → 85 % |
| 9a | 5 h 31 | 154 s | 56 / 0 / 2 / 0 | 85 → 85 % |
| 9b | 5 h 35 | 229 s | 66 / 1 / 0 / 4 | 85 → 85 % |
| 10a | 5 h 39 | 231 s | 75 / 0 / 0 / 1 | 85 → 84 % |
| 10b | 5 h 42 | 178 s | 53 / 1 / 0 / 4 | 84 → 84 % |
| 11a | 5 h 45 | 217 s | 59 / 0 / 0 / 0 | 84 → 84 % |
| 11b | 5 h 49 | 235 s | 52 / 1 / 0 / 0 | 84 → 85 % |
| 12a | 5 h 55 | 340 s | 128 / 0 / 0 / 4 | 84 → 84 % |
| 12b | 5 h 58 | 187 s | 61 / 0 / 0 / 0 | 84 → 84 % |
| 13a | 6 h 05 | 407 s | 73 / 0 / 1 / 1 | 84 → 84 % |
| 13b | 6 h 07 | 120 s | 57 / 0 / 0 / 0 | 84 → 84 % |
| 14a | 6 h 12 | 293 s | 68 / 0 / 0 / 0 | 84 → 84 % |
| 14b | 6 h 15 | 191 s | 62 / 0 / 0 / 1 | 84 → 84 % |
| 15a | 6 h 21 | 353 s | 62 / 1 / 0 / 0 | 84 → 84 % |
| 15b | 6 h 24 | 194 s | 79 / 0 / 0 / 1 | 84 → 83 % |
| 16a | 6 h 27 | 137 s | 52 / 0 / 0 / 1 | 84 → 84 % |
| 16b | 6 h 31 | 232 s | 75 / 0 / 0 / 2 | 84 → 84 % |
| 17a | 6 h 35 | 230 s | 88 / 0 / 0 / 11 | 84 → 84 % |
| 17b | 6 h 40 | 314 s | 84 / 3 / 0 / 2 | 84 → 84 % |
| 18a | 6 h 43 | 162 s | 53 / 1 / 0 / 7 | 84 → 84 % |
| 18b | 6 h 47 | 285 s | 62 / 0 / 0 / 1 | 84 → 84 % |
| 19a | 6 h 50 | 127 s | 54 / 1 / 0 / 0 | 84 → 84 % |
| 19b | 6 h 54 | 266 s | 58 / 1 / 0 / 1 | 84 → 84 % |
| 20a | 6 h 56 | 115 s | 82 / 0 / 0 / 5 | 84 → 84 % |
| 20b | 7 h 01 | 265 s | 64 / 0 / 0 / 7 | 84 → 84 % |

Le 3b et le 4a ont dépassé la limite de dix minutes de l'outil, qui les a passés en arrière-plan ; chacun a continué jusqu'à sa fin, seul.

### 4.1 Les 13 rouges, tous connus à la même instruction

| Demi | Essai | Instruction | Déjà rouge en |
|---|---|---|---|
| 1b | `groupe-nomme-son-cours-872b:22` | L202 | 1.312.0 |
| 2b | `lot-a-anonymisation-enregistre:416` | L437 | 1.312.0 |
| 4a | `je-regarde-commentaires-2026-11-22:79`, deux formats | `deux-temps-de-banc.js` L89 (bulle « 4 sur 10 » pour « 5 sur 10 ») | 1.311.0, 1.312.0 |
| 4a | `nous-faisons-recevoir-2026-11-19:130`, deux formats | `classe-de-banc.js` L77 (« 2 sur 9 » pour « 3 sur 9 ») ; une fois L175 | L77 : 1.305.0 à 1.312.0 ; L175 : 1.305.0, 1.309.0 |
| 4b | `profil-942-lecon-manquee:122` | L212 | 1.305.0 à 1.312.0 |
| 8a | `je-regarde-lire-ta-classe-2026-11-22:62`, deux formats | L89 (même message) ; une fois `trois-modeles-de-banc.js` L45 | L89 : 1.311.0, 1.312.0 ; L45 : 1.308.0 |
| 8b | `aide-lot-2c-bis-1152:38` | L52 | 1.305.0 à 1.312.0 |
| 9a | `je-regarde-recevoir-2026-11-17:106`, deux formats | `recevoir-modele-de-banc.js` L183 | 1.305.0 à 1.312.0 |
| 13a | `perspective-coins-2026-11-17:81` | L155 | 1.305.0 à 1.312.0 |

Verdicts relus : 1.305.0 et 1.307.0 à 1.312.0.

### 4.2 Les 25 verts au second essai

**Trois n'avaient jamais été vus à cette ligne dans les verdicts relus** ; ils sont verts au second essai, leur cause n'est pas mesurée :
- 5a, `je-regarde-cours-2026-11-19:158`, ligne 54 (titre « Ton idée maîtresse » pour « Ta leçon ») ; le mandat le connaît à la ligne 105.
- 9b, `hors-ligne-lot-1-stockage-et-copies-depuis:40`, `deux-temps-de-banc.js` ligne 195 (trimestre `undefined` pour `a2026`).
- 10b, `demo-depuis-la-vue-ortho-2026-12-14:14`, ligne 29 (la classe `vue-ortho` manque).

**Les 22 autres ont déjà été vus à la même ligne** (un délai dépassé n'a pas de ligne) :
- 1a à 3b, huit : `fiche-complete-2026-12-02:153` (délai), `nous-faisons-evaluer-2026-11-20:37` (91), `codex-1281-lot-a-demo-et-ouverture:339` (160), `entree-demo-2026-11-30:159` deux fois et `:272` (125), `carte-aide-materiel-2026-11-13:579` (124), `tampons-observation-lot-1-regler:186` (délai).
- 5b à 8b, six : `palette-evaluation-un-defilement-1214:195` (224), `je-regarde-donnees-2026-11-22:84` (160), `evaluation-lot-2026-11-27:191` (185), `copie-demo-bibliotheque-31-oct:51` (110), `palette-retroaction-compacte:240` (252), `seuils-une-source:30` (47).
- 11b à 19b, huit : `texte-troue-reperes-enonces:173` (196), `bulle-sur-telephone-2026-11-09:129` (délai), `comparaison-parcours-guide-2026-12-29:158` (176), `exports-2026-12-01:58` (114), `parcours-2-ma-classe-2026-11-09:236` (214), `grilles-sous-criteres-condense:53` (88), `tableau-notation-note-chiffree-2026-12-20:134` (150), `parcours-5-monter-ton-cours-2026-11-09:230` (126).

### 4.3 Points d'attention du mandat

- **Tableau blanc (d bis, d ter, i)** : ses douze bancs `tableau-blanc-*` sont dans le verdict, sans rouge ni second essai. `tableau-blanc-marge:60` est vert, `tableau-blanc-export` a ses 17 essais verts. Les essais sautés le sont surtout parce qu'ils fabriquent des contacts tactiles propres à Chromium : le doigt et le Pencil restent à éprouver sur l'iPad.
- **Notes, données d'avant, anonymisation (a, b, c)** : aucun rouge neuf ne s'y rapporte. Je n'ai pas fait de mesure à la main en plus des bancs.
- **Non mesuré (d bis, pour information)** : ce que montre la vidéo du tableau elle-même, menée à sa durée exacte. Seul le film l'a été, hors de Luciole.
- **Délégation (règle 18)** : aucun cas pendant le verdict. L'accord sur les bancs et l'application au point 3 a été donné par le fil d'assemblage (`e8cf54726`).

### 4.4 La base

- Huit entrées de la base sont vertes : `carte-aide-materiel` I1, `demo-deja-ouverte-troisieme-groupe` (deux formats), `parcours-8-commentaires` à 820 px, `pied-de-page-et-assistance` en vue étendue (quatre formes).
- Une entrée n'est « pas jouée » : `accueil-epure-2026-11-07`, « deux moitiés symétriques ». Son titre n'existe plus dans le banc ; l'essai du pied de page qui s'y trouve (`:168`) est vert.

## 5. Mémoire

- Avant le redémarrage : 84 → 69 % en six demi-morceaux, sans remontée après dix minutes ; `kernel_task` affichait 26 Go. Cause non établie.
- Après : 88 % au départ du 4a, puis entre 83 et 86 % jusqu'à la fin, sans baisse régulière. Aucun banc de 4a à 20b n'est à signaler.
- `kernel_task`, relevé après chaque demi-morceau par `top`, reste à 9 Mo. Ce chiffre n'est sans doute pas comparable aux 26 Go de la nuit ; la mémoire câblée, plus sûre, va de 1,6 à 1,9 Go.

## 6. Suite

La fusion et la mise en ligne reviennent au fil d'assemblage. L'arbre `../labo-codex-1.313.0`, qui porte le jeton non versionné, est gardé jusqu'à la mise en ligne.
