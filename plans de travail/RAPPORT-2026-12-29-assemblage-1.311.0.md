# Rapport : verdict WebKit de la 1.311.0 — VERT sur `868f8f81a` (code 0, 40 demi-morceaux sur 40, 13 rouges tous connus)

Écrit le 29 déc. 2026, 14 h 50 (heure du Mac), par la session de Claude Code du Mac. Mandat : `plans de travail/MANDAT-2026-12-29-assemblage-1.311.0.md`.

**Verdict vert, jeton écrit pour `868f8f81a`.** 2 799 essais joués : 2 763 verts, 23 verts au second essai, 13 rouges tous à la base, 95 sautés. **Aucun rouge neuf au verdict, aucun demi-morceau rejoué**, aucun rejeu sur `main` nécessaire.

Le verdict a été précédé d'un arrêt au point 3 sur le premier sommet (`243f4e74b`) : des bancs du tableau blanc n'étaient pas accordés au Mac (§ 3 et § 6). Aucun défaut de Luciole n'a été trouvé.

Rien n'est poussé sur `main` ni sur la branche d'assemblage. Ce rapport est sur `claude/project-thread-rdjhd2`, partie du sommet jugé. À 14 h 45, `origin/main` (`8a9f42e6f`) et le sommet n'avaient pas bougé.

## 1. Ouverture

| Mesure | Valeur |
|---|---|
| Sommet au lancement | `243f4e74b`, celui du lancement |
| Sommet jugé | `868f8f81a`, poussé par le fil d'assemblage à 11 h 44 (point 3 bis) |
| `origin/main` | `8a9f42e6f`, celui du lancement, ancêtre du sommet |
| Node | 24.18.0 |
| Dernier redémarrage | 29 déc., 10 h 53 min 58 s (verdict de la 1.310.0 fini vers 1 h 20) |
| Mémoire libre | 87 % |
| Charge | 7,2 au départ de Vitest (10 h 58) |
| Alimentation | secteur |
| Autre vérification en cours | aucune |

Arbre `../labo-codex-1.311.0` créé, `npm ci` fait. État du verdict précédent rangé sous `pw-morceaux-1.310.0-3a3aff4dc`, son jeton copié dans `assemblage-1.310.0/jeton-final.json` ; rien d'effacé. L'arbre `../labo-codex-1.310.0`, propre, est retiré.

## 2. Vitest

17 130 verts sur 17 130, 1 222 fichiers, 60 s, sur `243f4e74b`. Le sommet jugé n'en diffère que par des bancs de `tests/integration` et le mandat. Vitest n'a pas été rejoué à part sur `868f8f81a` avant le verdict.

## 3. Bancs du point 3

### 3.1 Sur `243f4e74b` (11 h 01 à 11 h 30)

| Lot | Résultat |
|---|---|
| `tableau-blanc-images`, `-partage`, `-bibliotheque` | **rouges aux deux essais**, 6 verts seulement |
| Autres bancs neufs et `tableau-blanc-rangement` | 75 verts, 2 au second essai, 13 sautés |
| Treize bancs touchés | 111 verts, 11 sautés |
| Voisins, registre, orthopédagogie, texte troué | 49 verts, 2 au second essai (#1344) |
| `parcours-5-monter-ton-cours`, `parcours-fleches` | 13 verts, 4 sautés |

### 3.2 Les trois causes, toutes dans les bancs

**Les photos.** Le relais `fichiers-en-base-linux.js` ne servait que sous Linux et supposait que le WebKit du Mac garde un Blob en base. Une sonde sans code de Luciole mesure le contraire dans une fenêtre éphémère de Playwright : « Error preparing Blob/File data to be stored in object store ». Le même WebKit, avec un profil permanent, range le fichier. C'est la famille A de la base.

- Relais étendu au Mac : 36 verts sur 36.
- **Vrai rangement, sans relais, dans un profil permanent : 36 verts sur 36.** Mesuré sur une copie jetable de `243f4e74b` ; le code servi est le même à `868f8f81a`. C'est la seule preuve du vrai rangement des photos sous ce WebKit, puisque le verdict passe par le relais. Safari lui-même et l'iPad ne sont pas éprouvés par là.

**`tableau-blanc-objets:549`** (rouge 10 fois sur 15 sans reprise, ligne 568). La touche « End » du banc fait défiler la page jusqu'en bas sur Mac (0 à 108 px, tracé image par image) ; le clic suivant tombe à côté du texte. Curseur posé autrement : 20 verts sur 20.

**`tableau-blanc-tableau-vide:290`** (rouge 11 fois sur 15 sans reprise, ligne 327). Le banc lit la toile avant qu'elle soit repeinte : les 1 478 points sondés sont tous blancs, puis aucun ne l'est 500 ms plus tard. Avec une relecture : 20 verts sur 20. Le trait est plein.

### 3.3 Sur `868f8f81a` (11 h 45 à 11 h 49)

Les cinq bancs accordés, sans reprise : 77 verts, 1 rouge, 9 sautés. Le rouge (`tableau-blanc-partage:95`) est un `page.goto` figé 20 s, avant toute vérification. Rejoué : 15 verts sur 15. Même genre que `planif-menu-vue:466` à la 1.310.0.

Tous les bancs du point 3 sont dans le plan (605 bancs, dix de plus qu'à la 1.310.0).

## 4. Verdict complet

| Demi | Fin | Durée | Verts / second essai / rouges / sautés | Mémoire libre |
|---|---|---|---|---|
| 1a | 11 h 56 | 448 s | 110 / 4 / 0 / 8 | 85 → 81 % |
| 1b | 12 h 01 | 300 s | 74 / 0 / 0 / 3 | 81 → 83 % |
| 2a | 12 h 12 | 647 s | 85 / 0 / 4 / 5 | 83 → 83 % |
| 2b | 12 h 17 | 275 s | 65 / 3 / 1 / 1 | 83 → 83 % |
| 3a | 12 h 23 | 360 s | 123 / 0 / 0 / 8 | 83 → 84 % |
| 3b | 12 h 27 | 214 s | 69 / 2 / 0 / 1 | 83 → 83 % |
| 4a | 12 h 29 | 121 s | 42 / 1 / 0 / 0 | 83 → 83 % |
| 4b | 12 h 33 | 222 s | 80 / 1 / 0 / 1 | 83 → 83 % |
| 5a | 12 h 38 | 328 s | 102 / 2 / 0 / 4 | 83 → 83 % |
| 5b | 12 h 43 | 293 s | 77 / 1 / 0 / 5 | 84 → 82 % |
| 6a | 12 h 50 | 425 s | 91 / 1 / 2 / 3 | 82 → 80 % |
| 6b | 12 h 54 | 225 s | 65 / 1 / 0 / 0 | 80 → 81 % |
| 7a | 12 h 58 | 206 s | 50 / 0 / 2 / 0 | 81 → 81 % |
| 7b | 13 h 00 | 159 s | 58 / 0 / 0 / 7 | 81 → 80 % |
| 8a | 13 h 03 | 179 s | 71 / 1 / 0 / 10 | 81 → 80 % |
| 8b | 13 h 05 | 87 s | 26 / 0 / 1 / 0 | 81 → 80 % |
| 9a | 13 h 07 | 152 s | 48 / 0 / 0 / 0 | 81 → 80 % |
| 9b | 13 h 11 | 219 s | 52 / 0 / 0 / 1 | 79 → 82 % |
| 10a | 13 h 14 | 154 s | 54 / 1 / 0 / 0 | 82 → 82 % |
| 10b | 13 h 18 | 251 s | 79 / 0 / 0 / 0 | 82 → 82 % |
| 11a | 13 h 24 | 337 s | 51 / 0 / 1 / 0 | 82 → 82 % |
| 11b | 13 h 26 | 124 s | 52 / 0 / 0 / 0 | 81 → 82 % |
| 12a | 13 h 30 | 226 s | 68 / 0 / 0 / 0 | 82 → 82 % |
| 12b | 13 h 34 | 243 s | 72 / 0 / 0 / 1 | 81 → 82 % |
| 13a | 13 h 38 | 254 s | 55 / 1 / 0 / 0 | 82 → 82 % |
| 13b | 13 h 40 | 141 s | 57 / 0 / 0 / 0 | 81 → 82 % |
| 14a | 13 h 48 | 452 s | 72 / 0 / 0 / 1 | 82 → 82 % |
| 14b | 13 h 52 | 236 s | 57 / 0 / 0 / 1 | 82 → 82 % |
| 15a | 13 h 57 | 291 s | 86 / 0 / 0 / 1 | 82 → 82 % |
| 15b | 14 h 03 | 376 s | 79 / 1 / 0 / 2 | 81 → 81 % |
| 16a | 14 h 07 | 224 s | 66 / 1 / 0 / 1 | 80 → 81 % |
| 16b | 14 h 11 | 264 s | 66 / 0 / 0 / 1 | 81 → 81 % |
| 17a | 14 h 14 | 151 s | 61 / 0 / 0 / 0 | 81 → 81 % |
| 17b | 14 h 18 | 262 s | 67 / 1 / 0 / 1 | 81 → 81 % |
| 18a | 14 h 20 | 111 s | 62 / 0 / 0 / 11 | 81 → 81 % |
| 18b | 14 h 25 | 286 s | 74 / 0 / 0 / 6 | 81 → 81 % |
| 19a | 14 h 30 | 286 s | 78 / 0 / 1 / 4 | 81 → 81 % |
| 19b | 14 h 34 | 216 s | 58 / 0 / 0 / 1 | 81 → 81 % |
| 20a | 14 h 38 | 293 s | 88 / 1 / 1 / 2 | 81 → 81 % |
| 20b | 14 h 44 | 354 s | 73 / 0 / 0 / 5 | 81 → 82 % |

### 4.1 Les 13 rouges, tous connus à la même instruction

| Demi | Essai | Instruction | Référence |
|---|---|---|---|
| 2a | `je-regarde-commentaires-2026-11-22:79` (deux formats) | `deux-temps-de-banc.js:89` | 1.310.0 (:88) |
| 2a | `nous-faisons-recevoir-2026-11-19:130` (deux formats) | `classe-de-banc.js:77` | 1.310.0 |
| 2b | `profil-942-lecon-manquee:122` | :212 | 1.310.0 |
| 6a | `je-regarde-lire-ta-classe-2026-11-22:62` (deux formats) | `deux-temps-de-banc.js:89` | 1.310.0 (:88) |
| 7a | `je-regarde-recevoir-2026-11-17:106` (deux formats) | `recevoir-modele-de-banc.js:183` | 1.310.0 |
| 8b | `aide-lot-2c-bis-1152:38` | :52 | 1.310.0 |
| 11a | `perspective-coins-2026-11-17:81` | :155 | 1.310.0 |
| 19a | `groupe-nomme-son-cours-872b:22` | :202 | 1.310.0 |
| 20a | `lot-a-anonymisation-enregistre:416` | :437 | 1.310.0 |

`deux-temps-de-banc.js` a gagné une ligne d'import dans cette version : l'ancienne ligne 88 est la 89, l'ancienne 157 (#1344) est la 160. Les instructions sont les mêmes.

**Verts et encore à la base** (« réparées » au jugement) :

- les quatre formes de `pied-de-page-et-assistance-2026-11-10`, dont le banc a été réécrit dans cette version (`300121b1c`, #1354) ;
- `parcours-8-commentaires-2026-11-09:623` ;
- les quatre déjà vus verts à la 1.310.0 : `carte-aide-materiel` I1, `demo-deja-ouverte-troisieme-groupe` (deux formats), `nous-faisons-evaluer` à 1180 × 820.

`juger` dit aussi « non jouée » l'entrée d'`accueil-epure-2026-11-07` : son essai a changé de titre (`:168`), et il est vert. L'entrée de la base est périmée.

### 4.2 Les 23 verts au second essai

**Six à `deux-temps-de-banc.js:160` (#1344)** : `codex-1281-lot-a-demo-et-ouverture:160`, `:231`, `:264` ; `je-regarde-donnees-2026-11-22:84` ; `deux-temps-modelisation-2026-11-12:329`, `:389`.

**Quatre à `entree-demo-2026-11-30`, ligne 125** : `:159` (trois formats) et `:272`. Même instruction qu'à la 1.309.0 ; trois formats dans un même passage, contre deux à la 1.310.0.

**Onze déjà relevés, à la même instruction** : `carte-aide-materiel-2026-11-13:579` (`classe-de-banc.js:124`), `palette-evaluation-un-defilement-1214:195` (:224), `evaluation-lot-2026-11-27:191` (:185), `seuils-une-source:30` (:47), `copie-demo-bibliotheque-31-oct:51` (:110), `palette-retroaction-compacte:240` (:252), `tableau-de-notation-1:588` (:527), `tableau-notation-note-chiffree:134` (:150), `parcours-2-ma-classe:236` (:214), `grilles-sous-criteres-condense:53` (:88), `parcours-5-monter-ton-cours-2026-11-09:439` (:126, #1296 ; `:425` avant cette version).

**Deux que je n'ai pas retrouvés comme instables dans les rapports d'assemblage** :

| Demi | Essai | Premier essai | Lecture |
|---|---|---|---|
| 13a | `ortho-menu-vue-orthopedagogie:186` | :219, `body` sans `vue-ortho` | un autre essai du même banc est intermittent sur la même attente (rapports antérieurs) |
| 20a | `reunir-grilles-291:402` | `attendre-application.js:25`, délai de 30 s | démarrage de la page, non expliqué |

### 4.3 Mémoire

Entre 79 et 85 % du début à la fin, compresseur entre 0,8 et 1,3 Go. La garde n'a jamais été atteinte et aucun second redémarrage n'a été nécessaire, contrairement aux 1.309.0 et 1.310.0. Cause de la différence non établie.

## 5. Points d'attention du mandat

- (a) Aucun écart de note ni de niveau parmi les rouges et les instables.
- (b), (c) Les bancs du tableau blanc (codex rechargé, bibliothèque, partage) sont verts au verdict. Je n'ai pas fait de contrôle à la main au-delà des bancs.
- (d) Aucune mention de `db.js`, `codex.js`, `parcours-moteur.js` ni `reserve-hors-ligne.js` dans les erreurs des 40 rapports.
- (g) L'accord de Grégoire du 29 déc., 10 h 54 (second passage d'un demi-morceau) n'a pas eu à servir : aucun instable n'est rouge aux deux essais.
- (h) `reserve-hors-ligne-lot-a` et `-lot-b` ne se sont pas figés cette fois.
- (i) Aucun rouge sur `toBeFocused`.

## 6. Délégation (règle 18)

Un cas 2, par le point 3 bis : trois retouches de bancs décrites et prouvées par cette session, poussées par le fil d'assemblage (`922e65dc7`, `868f8f81a`). Conditions vérifiées avant d'avancer : ancien sommet ancêtre du nouveau, `origin/main` immobile, seuls `tests/` et `plans de travail/` changés. Avance par `git merge --ff-only`, bancs rejoués, verdict joué de zéro.

## 7. État du Mac

- Jeton : `../labo-codex-1.311.0/scripts/.verdict-playwright.json` (non versionné), sha `868f8f81a`, code 0 ; copie dans `assemblage-1.311.0/jeton-final.json`.
- État et rapports bruts : `~/Library/Caches/labo-codex-verdict/pw-morceaux/`. Relevés, scripts, sonde et profil permanent (`sonde.mjs`, `profil-permanent.js`) : `~/Library/Caches/labo-codex-verdict/assemblage-1.311.0/`.
- `../labo-codex-1.311.0` est gardé jusqu'à la mise en ligne. Aucun arbre de base n'a été créé.

## 8. Non fait

- La mise en ligne : elle se fait depuis le nuage.
- La base des rouges connus n'est pas mise à jour (dix entrées vertes ou périmées, § 4.1).
- Aucune fiche ouverte ni mise à jour.
- Safari lui-même, l'iPad.
