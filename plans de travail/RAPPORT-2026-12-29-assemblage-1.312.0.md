# Rapport : verdict WebKit de la 1.312.0 — VERT sur `dcac5219b` (code 0, 40 demi-morceaux sur 40, 13 rouges tous connus)

Écrit le 29 déc. 2026 au soir (heure du Mac), par la session de Claude Code du Mac. Mandat : `plans de travail/MANDAT-2026-12-29-assemblage-1.312.0.md`.

**Verdict vert, jeton écrit pour `dcac5219b`.** 2 836 essais joués : 2 792 verts, 31 verts au second essai, 13 rouges tous à la base et à la même instruction qu'à la 1.311.0, 95 sautés. **Aucun rouge neuf, aucun demi-morceau rejoué, aucun cas de délégation.**

Rien n'est poussé sur `main` ni sur la branche d'assemblage. Ce rapport est sur `claude/project-thread-rqpu56`, partie du sommet jugé. Au jugement, `origin/main` (`b3074b980`) et le sommet n'avaient pas bougé.

## 1. Ouverture

| Mesure | Valeur |
|---|---|
| Sommet jugé | `dcac5219b9dd17bfe3e041fbe75e811378f576b9`, celui du lancement |
| `origin/main` | `b3074b980`, celui du lancement, ancêtre du sommet |
| Node | 24.18.0 |
| Dernier redémarrage | 29 déc., 17 h 00 min 49 s (verdict de la 1.311.0 fini vers 14 h 45) |
| Accord de lancement | Grégoire, dans le fil, 29 déc., 17 h 02 |
| Mémoire libre | 86 % |
| Charge | 126 juste après le démarrage, 7,2 au départ de Vitest (17 h 05) |
| Alimentation | secteur |
| Autre vérification en cours | aucune |

Arbre `../labo-codex-1.312.0` créé, `npm ci` fait. État du verdict précédent rangé sous `pw-morceaux-1.311.0-868f8f81a`, rien d'effacé. L'arbre `../labo-codex-1.311.0`, propre, est retiré ; son jeton était déjà copié à l'identique dans `assemblage-1.311.0/jeton-final.json`.

## 2. Vitest

17 186 verts sur 17 186, 1 225 fichiers, 58 s.

## 3. Bancs du point 3

| Lot | Résultat |
|---|---|
| Trois bancs neufs et deux bancs touchés | 47 verts, 1 au second essai |
| Voisins : `comparateur-*`, `profil-*`, `je-regarde-cibles-2026-11-23` | 62 verts, 1 rouge connu |

Le rouge est `profil-942-lecon-manquee:122`, ligne 212, même instruction qu'à la 1.311.0. Le plan compte 608 bancs, trois de plus qu'à la 1.311.0 ; ceux du point 3 y sont tous.

### 3.1 L'instable : `comparaison-parcours-guide-2026-12-29:158`, ligne 176

L'essai attend que seule la clé `comparaisonTrimestresAjouts` change. Au premier essai, `demo_indicesPatternsRaI` changeait aussi. Le point d'attention (b) demande l'arrêt si une autre clé change ; la cause a donc été mesurée avant de poursuivre.

**Mesure.** Une sonde note chaque passage de `calculerEtStockerPatternsGroupe`, seule fonction qui écrit cette clé dans ce parcours, avec sa pile et l'heure. Trois tours par condition :

| Condition | Clé changée après la préparation du banc | Appelant |
|---|---|---|
| 1.311.0 (`b3074b980`), comparaison jamais ouverte | 3 sur 3, 40 à 53 ms après | `chargerTableauBordApercu` |
| 1.312.0, comparaison jamais ouverte | 3 sur 3, 70 à 75 ms après | `chargerTableauBordApercu` |
| 1.312.0, comparaison ouverte | 3 sur 3, 57 à 86 ms après | `chargerTableauBordApercu` |

**Lecture.** Le tableau de bord recalcule les états de la démo après l'entrée. Le banc vient de changer les échelles de la démo : ce recalcul rend donc un autre résultat. Si la photo du stockage est prise avant lui, la clé paraît changée. La comparaison ne l'écrit pas, et la version en ligne fait pareil. Le défaut est dans le banc, pas dans Luciole.

Le même essai a rougi puis verdi au verdict (17b), à la même instruction. **Remède proposé, non appliqué** : attendre ce recalcul avant la première photo.

## 4. Verdict complet

Un demi-morceau à la fois, commande directe, sous `caffeinate -i`, gardes de charge et de mémoire vérifiées avant chacun. Deux appels (4a et 17a) ont dépassé la limite de dix minutes de l'outil, qui les a passés en arrière-plan ; ils ont continué sans coupure, suivis jusqu'à leur fin, sans rien d'autre à côté.

| Demi | Fin | Durée | Verts / second essai / rouges / sautés | Mémoire libre |
|---|---|---|---|---|
| 1a | 17 h 23 | 477 s | 87 / 1 / 0 / 2 | 86 → 84 % |
| 1b | 17 h 27 | 214 s | 74 / 0 / 1 / 5 | 84 → 84 % |
| 2a | 17 h 33 | 384 s | 66 / 1 / 0 / 4 | 84 → 83 % |
| 2b | 17 h 40 | 380 s | 71 / 2 / 1 / 2 | 83 → 84 % |
| 3a | 17 h 44 | 270 s | 70 / 5 / 0 / 6 | 84 → 84 % |
| 3b | 17 h 50 | 331 s | 67 / 1 / 0 / 2 | 84 → 84 % |
| 4a | 18 h 08 | 1051 s | 79 / 0 / 4 / 4 | 84 → 84 % |
| 4b | 18 h 11 | 197 s | 58 / 0 / 1 / 1 | 83 → 84 % |
| 5a | 18 h 15 | 240 s | 81 / 0 / 0 / 0 | 84 → 84 % |
| 5b | 18 h 20 | 283 s | 81 / 1 / 0 / 2 | 83 → 84 % |
| 6a | 18 h 26 | 343 s | 129 / 0 / 0 / 8 | 83 → 83 % |
| 6b | 18 h 29 | 201 s | 81 / 1 / 0 / 1 | 83 → 84 % |
| 7a | 18 h 34 | 327 s | 71 / 4 / 0 / 0 | 83 → 84 % |
| 7b | 18 h 38 | 177 s | 64 / 0 / 0 / 4 | 83 → 83 % |
| 8a | 18 h 43 | 306 s | 68 / 1 / 2 / 6 | 84 → 84 % |
| 8b | 18 h 47 | 233 s | 60 / 4 / 1 / 0 | 83 → 84 % |
| 9a | 18 h 50 | 196 s | 71 / 0 / 2 / 1 | 84 → 84 % |
| 9b | 18 h 54 | 220 s | 69 / 0 / 0 / 4 | 83 → 84 % |
| 10a | 18 h 56 | 163 s | 55 / 0 / 0 / 0 | 84 → 84 % |
| 10b | 18 h 59 | 169 s | 55 / 0 / 0 / 4 | 83 → 83 % |
| 11a | 19 h 03 | 200 s | 66 / 1 / 0 / 10 | 84 → 83 % |
| 11b | 19 h 07 | 233 s | 46 / 1 / 0 / 0 | 83 → 83 % |
| 12a | 19 h 09 | 160 s | 58 / 0 / 0 / 0 | 84 → 84 % |
| 12b | 19 h 12 | 166 s | 57 / 0 / 0 / 0 | 82 → 83 % |
| 13a | 19 h 18 | 361 s | 53 / 1 / 1 / 0 | 84 → 83 % |
| 13b | 19 h 20 | 123 s | 60 / 0 / 0 / 0 | 82 → 82 % |
| 14a | 19 h 25 | 289 s | 65 / 0 / 0 / 0 | 82 → 81 % |
| 14b | 19 h 28 | 194 s | 61 / 0 / 0 / 1 | 82 → 81 % |
| 15a | 19 h 35 | 399 s | 57 / 1 / 0 / 0 | 81 → 82 % |
| 15b | 19 h 39 | 241 s | 85 / 0 / 0 / 1 | 82 → 82 % |
| 16a | 19 h 43 | 224 s | 65 / 0 / 0 / 1 | 82 → 81 % |
| 16b | 19 h 47 | 234 s | 74 / 0 / 0 / 2 | 82 → 81 % |
| 17a | 19 h 54 | 453 s | 91 / 0 / 0 / 1 | 81 → 81 % |
| 17b | 20 h 01 | 378 s | 89 / 3 / 0 / 2 | 81 → 81 % |
| 18a | 20 h 04 | 189 s | 64 / 1 / 0 / 7 | 81 → 82 % |
| 18b | 20 h 09 | 323 s | 64 / 1 / 0 / 1 | 82 → 82 % |
| 19a | 20 h 12 | 166 s | 70 / 0 / 0 / 0 | 82 → 82 % |
| 19b | 20 h 16 | 218 s | 57 / 0 / 0 / 1 | 82 → 82 % |
| 20a | 20 h 18 | 128 s | 87 / 0 / 0 / 5 | 82 → 82 % |
| 20b | 20 h 23 | 279 s | 66 / 1 / 0 / 7 | 82 → 82 % |

### 4.1 Les 13 rouges, tous connus à la même instruction

| Demi | Essai | Instruction au second essai | Référence |
|---|---|---|---|
| 1b | `groupe-nomme-son-cours-872b:22` | :202 | 1.311.0 |
| 2b | `lot-a-anonymisation-enregistre:416` | :437 | 1.311.0 |
| 4a | `je-regarde-commentaires-2026-11-22:79` (deux formats) | `deux-temps-de-banc.js:89` | 1.311.0 |
| 4a | `nous-faisons-recevoir-2026-11-19:130` (deux formats) | `classe-de-banc.js:77` | 1.311.0 |
| 4b | `profil-942-lecon-manquee:122` | :212 | 1.311.0 |
| 8a | `je-regarde-lire-ta-classe-2026-11-22:62` (deux formats) | `deux-temps-de-banc.js:89` | 1.311.0 |
| 8b | `aide-lot-2c-bis-1152:38` | :52 | 1.311.0 |
| 9a | `je-regarde-recevoir-2026-11-17:106` (deux formats) | `recevoir-modele-de-banc.js:183` | 1.311.0 |
| 13a | `perspective-coins-2026-11-17:81` | :155 | 1.311.0 |

Trois premiers essais ont échoué ailleurs avant de retomber sur l'instruction connue : `je-regarde-commentaires` et `je-regarde-lire-ta-classe` à 1180 × 820 (`deux-temps-de-banc.js:160`, #1344), et `nous-faisons-recevoir` à 820 × 1180, figé 480 s. Ce gel explique les 1 051 s du 4a.

**Verts et encore à la base** : huit entrées « réparées » au jugement (`carte-aide-materiel` I1, `demo-deja-ouverte-troisieme-groupe` aux deux formats, `nous-faisons-evaluer` à 1180 × 820, les quatre formes de `pied-de-page-et-assistance`), toutes déjà vertes à la 1.311.0. L'entrée d'`accueil-epure-2026-11-07` est dite « non jouée » : son titre a changé, comme à la 1.311.0.

### 4.2 Les 31 verts au second essai

**Neuf à `deux-temps-de-banc.js:160` (#1344)** : `codex-1281-lot-a-demo-et-ouverture:160` et `:231` ; `deux-temps-modelisation-2026-11-12:293` et `:329` ; `je-regarde-evaluer-2026-11-18:338` (deux formats) ; `hors-ligne-lot-1-codex-plus-recent:179` et `:236` ; `demo-par-standards-2026-11-22:88`.

**Quatre à `entree-demo-2026-11-30`, ligne 125** : `:159` (trois formats) et `:272`, comme à la 1.311.0.

**Quatorze autres, banc et instruction déjà relevés** : `nous-faisons-evaluer-2026-11-20:37` (`classe-de-banc.js:91`), `critere-algorithmique-palette:169` (:210), `palette-evaluation-un-defilement-1214:195` (:224), `evaluation-lot-2026-11-27:191` (:185), `copie-demo-bibliotheque-31-oct:51` (:110), `palette-retroaction-compacte:240` (:252), `seuils-une-source:30` (:47), `tableau-de-notation-1:588` (:527), `tableau-notation-note-chiffree:134` (:150), `exports-2026-12-01:58` (:114), `parcours-2-ma-classe-2026-11-09:236` (:214), `grilles-sous-criteres-condense:53` (:88), `lot4-gabarit-algo-cartes:92` (:124), `fiche-complete-2026-12-02:153` (délai de 120 s).

**Quatre à signaler** :

| Demi | Essai | Premier essai | Lecture |
|---|---|---|---|
| 17b | `comparaison-parcours-guide-2026-12-29:158` | :176 | banc neuf, cause mesurée (§ 3.1) |
| 3a | `parcours-8-commentaires-2026-11-09:623` | :185, « aucun avis n'a couvert la bulle » | à la base des rouges connus ; je n'ai pas retrouvé cette ligne dans les relevés du Mac de la 1.300.0 à la 1.311.0 |
| 18b | `statut-incomplet-travail-en-cours:136` | :154, pastille « Incomplet » lue avant d'être affichée | pas un écart de note : les vérifications de note d'avant la ligne 154 passent, et tout passe au second essai ; banc déjà nommé instable à la 1.270.0 et à la 1.276.0 |
| 15a | `bulle-sur-telephone-2026-11-09:129` | délai de 120 s dépassé | non retrouvé dans les mêmes relevés ; cause non établie |

### 4.3 Mémoire

Entre 81 et 84 % à la fin de chaque demi-morceau (79 % relevés en plein 17a), compresseur sous 1 Go. La garde n'a jamais été atteinte.

## 5. Points d'attention du mandat

- (a) Aucun écart de note ni de niveau parmi les rouges et les instables.
- (b) Une seule autre clé vue changée, `demo_indicesPatternsRaI`, par le tableau de bord et dans la version en ligne aussi (§ 3.1).
- (c) Les bancs de la comparaison et du graphique du profil sont verts, y compris l'essai en mode anonymisé. Pas de contrôle à la main au-delà des bancs.
- (d) Aucune mention d'`objet-suivi.js` ni de `resume-cohorte.js` dans les 40 rapports.
- (g) Aucun instable n'est rouge aux deux essais ; aucun second passage n'a été demandé.
- (h) `reserve-hors-ligne-lot-a` et `-lot-b` ne figurent ni parmi les rouges ni parmi les instables.
- (i) Aucun rouge sur `toBeFocused`.

## 6. Délégation (règle 18)

Aucun cas. Le point 3 bis n'a pas servi.

## 7. État du Mac

- Jeton : `../labo-codex-1.312.0/scripts/.verdict-playwright.json` (non versionné), sha `dcac5219b`, code 0 ; copie dans `assemblage-1.312.0/jeton-final.json`.
- État et rapports bruts : `~/Library/Caches/labo-codex-verdict/pw-morceaux/`. Relevés, scripts et sonde (`sonde-cle.mjs`) : `~/Library/Caches/labo-codex-verdict/assemblage-1.312.0/`.
- `../labo-codex-1.312.0` est gardé jusqu'à la mise en ligne. L'arbre de base, créé pour la sonde, est retiré.

## 8. Non fait

- La mise en ligne : elle se fait depuis le nuage.
- Le banc `comparaison-parcours-guide-2026-12-29` n'est pas accordé (remède au § 3.1).
- La base des rouges connus n'est pas mise à jour (huit entrées vertes, une périmée).
- Aucune fiche ouverte ni mise à jour.
- Safari lui-même, l'iPad.
