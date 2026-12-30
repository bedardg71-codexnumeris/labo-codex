# Rapport provisoire : verdict WebKit de la 1.313.0 — NON JUGÉ, arrêté à 6 demi-morceaux sur 40 (mémoire)

Écrit le 30 déc. 2026 vers 1 h 10 (heure du Mac), par la session de Claude Code du Mac. Mandat : `plans de travail/MANDAT-2026-12-29-assemblage-1.313.0.md`.

**Aucun verdict, aucun jeton.** Sur `e8cf54726474b1ff9d483caf3d81a9d6824f3170`, les six premiers demi-morceaux n'ont aucun rouge neuf. La mémoire libre est ensuite passée sous la garde de 70 % (69 %) et n'est pas remontée en dix minutes : arrêt prévu au point 4. Il reste 34 demi-morceaux. Rien n'est poussé sur `main` ni sur la branche d'assemblage, rien n'est fusionné ni mis en ligne.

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

## 4. Verdict, partie jouée

| Demi | Fin | Durée | Verts / second essai / rouges / sautés | Mémoire libre |
|---|---|---|---|---|
| 1a | 0 h 21 | 508 s | 93 / 1 / 0 / 2 | 84 → 83 % |
| 1b | 0 h 26 | 283 s | 74 / 0 / 1 / 5 | 83 → 83 % |
| 2a | 0 h 33 | 387 s | 66 / 1 / 0 / 4 | 83 → 78 % |
| 2b | 0 h 39 | 402 s | 73 / 1 / 1 / 2 | 77 → 75 % |
| 3a | 0 h 45 | 314 s | 76 / 3 / 0 / 6 | 75 → 72 % |
| 3b | 0 h 56 | 608 s | 90 / 2 / 0 / 2 | 72 → 69 % |

Le 3b a dépassé la limite de dix minutes de l'outil, qui l'a passé en arrière-plan ; il a continué jusqu'à sa fin, seul.

**Les deux rouges sont connus, à la même instruction qu'à la 1.312.0** : `groupe-nomme-son-cours-872b:22`, ligne 202 ; `lot-a-anonymisation-enregistre:416`, ligne 437.

**Les huit instables ont tous déjà été vus à la même ligne entre la 1.305.0 et la 1.312.0**, sauf que les délais dépassés n'ont pas de ligne : `fiche-complete-2026-12-02:153` (délai), `nous-faisons-evaluer-2026-11-20:37` (91), `codex-1281-lot-a-demo-et-ouverture:339` (160), `entree-demo-2026-11-30:159` deux fois et `:272` (125), `carte-aide-materiel-2026-11-13:579` (124), `tampons-observation-lot-1-regler:186` (délai).

## 5. Mémoire

- À la 1.312.0, la mémoire libre était à 84 % après le 3b. Ici, 69 %.
- `kernel_task` affiche 26 Go. Aucun processus Playwright ou WebKit ne reste, aucun fichier d'échange n'est utilisé.
- 0 h 56 : 69 %. 1 h 06, après dix minutes sans rien lancer : 69 %.
- Cause non établie. Remède connu sur ce Mac : redémarrer quand la mémoire ne redescend pas d’elle-même.

## 6. Reprise

L'état est gardé dans `~/Library/Caches/labo-codex-verdict/pw-morceaux`. Après un redémarrage du Mac, le verdict peut reprendre au 4a si le sommet n'a pas bougé ; un nouveau sommet le remet à zéro.
