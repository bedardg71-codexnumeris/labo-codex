# Rapport d'étape : verdict WebKit de la 1.314.0 — SUSPENDU par la garde de mémoire, PAS de verdict

Écrit le 30 déc. 2026 (heure du Mac), par la session de Claude Code du Mac. Mandat : `plans de travail/MANDAT-2026-12-30-assemblage-1.314.0.md`. Ce rapport est provisoire : le rapport final le remplacera.

**Commit joué : `0549e5b3453a5e251f1ef0fa9e64cedd6938f7e9`. Dix demi-morceaux sur 40 joués (1a à 5b) : 745 essais verts, 14 verts au second essai, 2 rouges connus à la même instruction, 34 sautés. Aucun rouge neuf. Aucun jeton écrit.**

Reste à jouer : 6a à 20b, puis `juger`. L'état du verdict est gardé hors du dépôt et se reprend après un redémarrage, tant que le sommet de la branche d'assemblage ne bouge pas.

## 1. Ouverture

| Mesure | Valeur |
|---|---|
| Dernier redémarrage | 30 déc., 8 h 46 min 56 s |
| Node | 24.18.0 |
| `origin/main` | `af0331e28`, ancêtre du sommet, inchangé avant le 1a |
| Mémoire libre | 88 % |
| Charge | 149 au démarrage, 6,85 avant l'installation |
| Alimentation | secteur |
| Autre vérification en cours | aucune |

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
- `carte-aide-materiel-2026-11-13:578` (`classe-de-banc.js:124`) : même instruction de la 1.303.0 à la 1.313.0.
- Quatre essais où `body` n'a pas la classe `vue-ortho` : `ortho-lot-1-dossier-seance-niveau:88` à 820 px (ligne 80), `ortho-menu-vue-orthopedagogie:116` (ligne 141) et `:183` à 1180 et à 820 px (ligne 213). Même attente déjà vue en 1.303.0, 1.307.0, 1.311.0 et 1.313.0, mais jamais quatre fois dans un même lot. Cause non mesurée. Ces bancs repassent en 13a et 17a.
- `vue-simple-points:587` : `page.goto`, délai de 30 s.

## 4. Verdict, première partie

| Demi | Fin | Durée | Verts / second essai / rouges / sautés | Mémoire libre |
|---|---|---|---|---|
| 1a | 9 h 22 | 298 s | 65 / 1 / 0 / 1 | 83 → 82 % |
| 1b | 9 h 24 | 128 s | 52 / 1 / 0 / 0 | 82 → 78 % |
| 2a | 9 h 29 | 305 s | 67 / 1 / 0 / 7 | 80 → 79 % |
| 2b | 9 h 32 | 155 s | 89 / 1 / 0 / 6 | 71 → 69 % |
| 3a | 9 h 48 | 379 s | 88 / 1 / 0 / 2 | 80 → 77 % |
| 3b | 9 h 54 | 325 s | 80 / 0 / 1 / 4 | 77 → 77 % |
| 4a | 10 h 02 | 489 s | 65 / 1 / 0 / 4 | 77 → 76 % |
| 4b | 10 h 09 | 423 s | 71 / 3 / 1 / 2 | 76 → 70 % |
| 5a | 10 h 17 | 302 s | 80 / 1 / 0 / 6 | 71 → 69 % |
| 5b | 10 h 37 | 612 s | 88 / 4 / 0 / 2 | 70 → 68 % |

Le 5b a dépassé la limite de dix minutes de l'outil, qui l'a passé en arrière-plan ; il a continué seul jusqu'à sa fin.

### 4.1 Les deux rouges, connus à la même instruction

| Demi | Essai | Instruction | Déjà rouge en |
|---|---|---|---|
| 3b | `groupe-nomme-son-cours-872b:22` | L202 | 1.312.0, 1.313.0 |
| 4b | `lot-a-anonymisation-enregistre:416` | L437 | 1.312.0, 1.313.0 |

### 4.2 Les 14 verts au second essai

- **Même instruction déjà vue** : `tableau-notation-note-chiffree-2026-12-20:134` (150), `codex-1281-lot-a-demo-et-ouverture:160` (`deux-temps-de-banc.js:160`), `:181` et `:399` (même instruction, vue à la ligne 157 du même fichier avant la 1.311.0), `entree-demo-2026-11-30:159` (125), `carte-aide-materiel-2026-11-13:578` (`classe-de-banc.js:124`), `critere-algorithmique-palette:169` en portrait et en paysage (210).
- **Délai dépassé, sans instruction, essai déjà aux intermittents de la base** : `pratique-restee-en-denotation-2026-12-04:63` (60 s).
- **Délai de 30 s dépassé, essai non retrouvé dans les rapports relus** : `triptyque-seme-produit-une-note:78`, `position-de-lecture-1.280:86` (dans son `beforeEach`), `dupliquer-copie-profonde-1298-cache:121`, `parcours-6-donnees-a-l-abri-2026-11-09:543`, `tampons-observation-lot-1-regler:278`. Cause non mesurée ; tous verts à la reprise.

### 4.3 Les trois bancs à regarder

- `tampons-observation-lot-1-regler` (5b) : aucun rouge, un essai vert au second essai (délai de 30 s).
- `codex-de-depart-2026-11-20` et `planif-modele-ia-963` : en 9b, pas encore joués.

## 5. Mémoire

- Première pause après le 2b (69 %) : 80 % deux minutes plus tard, reprise.
- Deuxième pause après le 5a (69 %) : 70 % après dix minutes, soit le seuil sans être dessous ; le 5b a été joué.
- Troisième pause après le 5b : 68 % à 10 h 37, encore 68 % à 10 h 47. Arrêt, comme le mandat le demande.
- `kernel_task` affichait 21 Go à 10 h 17 (26 Go la nuit du 1.313.0). Les données tenues par le compresseur sont passées à 25,9 Go après le 5b. Cause non établie.

## 6. Pour reprendre

1. Redémarrer le Mac.
2. Ne rien pousser sur `assemblage/1.314.0-2026-12-30` : un nouveau sommet ferait repartir le verdict de zéro.
3. Reprendre au 6a, puis juger.

Aucun cas de délégation (règle 18). Rien n'est poussé sur `main` ni sur la branche d'assemblage, rien n'est fusionné ni mis en ligne.
