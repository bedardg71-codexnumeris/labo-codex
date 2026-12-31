# Rapport : verdict WebKit de la 1.318.0 — VERT (code 0)

Écrit le 31 déc. 2026 (heure du Mac), par la session de Claude Code du Mac. Mandat : `plans de travail/MANDAT-2026-12-31-assemblage-1.318.0.md`.

**Commit jugé : `621472c9e902edb8fea55e62f503a3d72932464e`. Code 0, jeton écrit.** 3 038 essais joués dans 643 bancs : 3 028 verts, 9 verts au second essai, 1 rouge connu, et 96 sautés. Aucun rouge neuf, aucun demi-morceau rejoué.

**À savoir avant la mise en ligne** : la ligne 253 de `je-regarde-recevoir` (§ 3.3), rouge une fois avant le verdict, n'est pas revenue ; sa cause n'est pas établie.

Rien n'est poussé sur `main`, rien n'est fusionné ni mis en ligne. Aucun fichier du dépôt n'a été modifié par cette session, sauf ce rapport.

## 1. Ouverture

| Mesure | Premier passage | Reprise |
|---|---|---|
| Dernier redémarrage | 10 h 59 min 54 s | 12 h 20 min 19 s |
| Sommet | `b74a753bd` | `e591140db`, puis `621472c9e` |
| Mémoire libre | 87 % | 90 % |

Node 24.18.0, Playwright 1.60.0, sur secteur, aucune autre vérification en cours. `origin/main` = `7866fd51f`, ancêtre du sommet, vérifié à l'ouverture et juste avant le jugement. L'état du verdict précédent est rangé sous `pw-morceaux-1.317.0-966dfd3fc` ; rien n'est effacé.

## 2. Vitest

17 716 verts sur 17 716, 1 257 fichiers, sur `b74a753bd` avant la liste courte et sur `621472c9e` après le verdict. Joué en deux moitiés simultanées (`--shard`), avec la moitié des ouvriers chacune.

## 3. Avant le verdict : la liste courte

### 3.1 Premier passage (`b74a753bd`)

- `demarche-production` : 11 verts sur 11 au premier essai, pondération comprise.
- Les neuf bancs neufs : 18 verts, 3 au second essai (`configurer-du-debut-a-la-fin`, § 3.2).
- Sept bancs accordés : 59 verts, 1 sauté.
- `je-regarde-recevoir` B : rouge aux deux essais, aux deux formats (§ 3.3). Mémoire tombée de 82 à 61 % sur ce seul banc, 66 % dix minutes plus tard : arrêt, puis second redémarrage par Grégoire.

### 3.2 Le clic perdu sur une étape

Le clic sur l'étape « Évaluer », juste après « Verrouiller », se perdait. `clicFini` attendait 50 ms après un appui ; un second appui commencé dans ce délai n'était pas protégé, et la chaîne se redessinait dessous.

| Version | Clics perdus |
|---|---|
| 1.318.0 (`b74a753bd`) | 4 sur 12 |
| 1.317.0, en ligne | 4 sur 12 |
| 1.318.0 avec 150 ms de pause | 0 sur 12 |

Corrigé par le fil d'assemblage dans `js/demarche-cadre.js` (`e591140db`) : `configurer-du-debut-a-la-fin` est ensuite vert au premier essai, dans la liste courte et dans le verdict, sans pause ajoutée.

### 3.3 `je-regarde-recevoir` B

Jusqu'à la 1.317.0, l'essai s'arrêtait à `recevoir-modele-de-banc.js:183` (fichier refusé en base par le WebKit de Playwright). Le relais des fichiers lève cet arrêt et découvre la suite.

| Instruction | Ce qui est établi | Suite |
|---|---|---|
| L171, 820 × 1180 | La bulle ou le bandeau de la démo couvre « Réglages spécifiques » | Banc accordé ; comparaison faite dans le nuage (Chromium) |
| L355, 1180 × 820 | La page passe derrière l'onglet du PDF et ralentit | Banc accordé (`bringToFront`, 60 s) |
| L413 | Vignettes de 29 417, 25 673 et 26 649 caractères : au-dessus de 25 600, `db.js` (inchangé) les range en base seulement | Banc accordé (`621472c9e`) |
| Bulle de l'étape 4, 820 × 1180 | 239 022 px² couverts pour 205 723 possibles ; mêmes nombres sous WebKit avec le code de la 1.317.0 | Rouge connu |
| L253, 820 × 1180 | La fenêtre « 3 fichier(s) seront importés » absente après 5 s, une fois | Cause non établie ; pas revenue au verdict |

## 4. Verdict

Lancé à 12 h 42, fini à 15 h 52. Un demi-morceau à la fois, sous `caffeinate`, au premier plan, sauf la fin du 1b : ses 826 s dépassent la limite de dix minutes de l'outil. Il a continué seul jusqu'à sa fin, sans rien à côté.

| Demi | Fin | Durée | Verts / second essai / rouges / sautés | Mémoire libre |
|---|---|---|---|---|
| 1a | 12 h 47 | 338 s | 106 / 0 / 0 / 2 | 85 → 85 % |
| 1b | 13 h 01 | 826 s | 59 / 2 / 0 / 5 | 84 → 86 % |
| 2a | 13 h 06 | 280 s | 104 / 1 / 0 / 2 | 86 → 86 % |
| 2b | 13 h 09 | 171 s | 98 / 0 / 0 / 6 | 84 → 84 % |
| 3a | 13 h 14 | 289 s | 90 / 0 / 0 / 2 | 84 → 84 % |
| 3b | 13 h 19 | 286 s | 79 / 0 / 0 / 0 | 84 → 84 % |
| 4a | 13 h 23 | 278 s | 78 / 0 / 0 / 5 | 84 → 84 % |
| 4b | 13 h 28 | 290 s | 71 / 0 / 0 / 1 | 84 → 82 % |
| 5a | 13 h 32 | 202 s | 104 / 1 / 0 / 10 | 82 → 83 % |
| 5b | 13 h 37 | 327 s | 56 / 1 / 1 / 2 | 83 → 82 % |
| 6a | 13 h 42 | 254 s | 74 / 0 / 0 / 0 | 82 → 82 % |
| 6b | 13 h 45 | 193 s | 59 / 0 / 0 / 1 | 82 → 82 % |
| 7a | 13 h 48 | 191 s | 64 / 1 / 0 / 1 | 82 → 82 % |
| 7b | 13 h 52 | 263 s | 52 / 1 / 0 / 1 | 82 → 82 % |
| 8a | 13 h 57 | 245 s | 73 / 0 / 0 / 2 | 82 → 82 % |
| 8b | 13 h 59 | 142 s | 49 / 0 / 0 / 0 | 82 → 82 % |
| 9a | 14 h 02 | 183 s | 52 / 0 / 0 / 0 | 82 → 82 % |
| 9b | 14 h 06 | 207 s | 65 / 0 / 0 / 0 | 82 → 82 % |
| 10a | 14 h 11 | 306 s | 91 / 0 / 0 / 0 | 82 → 83 % |
| 10b | 14 h 12 | 67 s | 33 / 0 / 0 / 0 | 83 → 83 % |
| 11a | 14 h 20 | 462 s | 87 / 0 / 0 / 1 | 83 → 83 % |
| 11b | 14 h 23 | 208 s | 48 / 0 / 0 / 3 | 83 → 83 % |
| 12a | 14 h 26 | 187 s | 62 / 0 / 0 / 0 | 83 → 83 % |
| 12b | 14 h 31 | 235 s | 74 / 0 / 0 / 1 | 83 → 83 % |
| 13a | 14 h 34 | 229 s | 71 / 0 / 0 / 0 | 82 → 83 % |
| 13b | 14 h 37 | 162 s | 67 / 0 / 0 / 1 | 83 → 83 % |
| 14a | 14 h 40 | 173 s | 66 / 0 / 0 / 5 | 83 → 83 % |
| 14b | 14 h 44 | 236 s | 72 / 0 / 0 / 1 | 83 → 83 % |
| 15a | 14 h 49 | 280 s | 68 / 0 / 0 / 1 | 83 → 83 % |
| 15b | 14 h 52 | 207 s | 54 / 0 / 0 / 0 | 83 → 83 % |
| 16a | 14 h 59 | 384 s | 69 / 0 / 0 / 2 | 83 → 83 % |
| 16b | 15 h 02 | 197 s | 86 / 0 / 0 / 8 | 83 → 83 % |
| 17a | 15 h 07 | 288 s | 62 / 0 / 0 / 0 | 83 → 83 % |
| 17b | 15 h 11 | 216 s | 87 / 0 / 0 / 1 | 83 → 83 % |
| 18a | 15 h 15 | 285 s | 97 / 0 / 0 / 4 | 83 → 83 % |
| 18b | 15 h 22 | 375 s | 109 / 0 / 0 / 8 | 83 → 83 % |
| 19a | 15 h 30 | 478 s | 99 / 1 / 0 / 6 | 83 → 83 % |
| 19b | 15 h 38 | 496 s | 105 / 0 / 0 / 5 | 83 → 83 % |
| 20a | 15 h 43 | 306 s | 49 / 0 / 0 / 3 | 82 → 82 % |
| 20b | 15 h 52 | 502 s | 139 / 1 / 0 / 6 | 82 → 84 % |

### 4.1 Le rouge connu

`je-regarde-recevoir-2026-11-17:106`, B · 820 × 1180 (5b), aux deux essais : `releve-bulle.js:218`, étape 4, 239 022 contre 205 723. C'est le seul échec de l'essai. Le format 1180 × 820 est vert jusqu'au bout, confinement des données compris.

### 4.2 Les 9 verts au second essai

**Six à une instruction déjà relevée pour le même essai** :
- `bareme-3-evaluer:274` (ligne 146) : plantage du WebKit de Playwright, #1349.
- `carte-aide-materiel:578` I4, 820 × 1180 (`classe-de-banc.js:140`, la ligne 124 d'avant le lot).
- `comparaison-parcours-guide:158` (176).
- `entree-demo:159` (125).
- `tableau-de-notation-1:588` (527).
- `tableau-notation-note-chiffree:134` (150).

**Un dont le premier essai dépasse 480 s**, comme aux 1.308.0, 1.312.0, 1.316.0 et 1.317.0 : `nous-faisons-recevoir:130`. Cette fois à 1180 × 820 ; à la 1.317.0, c'était à 820 × 1180.

**Deux sans relevé antérieur pour cet essai**, causes non établies :
- `parcours-8-commentaires:591` (ligne 480) : la bulle est restée à « 5 sur 10 ». Ligne relevée à la 1.305.0 pour un autre essai du fichier. Rejoué seul : 3 verts sur 3.
- `tableau-blanc-rangement:337` : l'application n'a pas fini de démarrer en 30 s (`attendre-application.js:25`), avant tout geste. Rejoué seul : 10 verts sur 10.

### 4.3 La base : 19 échecs connus, un par un

| Essai | Résultat |
|---|---|
| `carte-aide-materiel` I1, 1180 × 820 | vert |
| `demo-deja-ouverte-troisieme-groupe`, 1180 × 900 | vert |
| `demo-deja-ouverte-troisieme-groupe`, 820 × 1180 | vert |
| `je-regarde-commentaires` B, 1180 × 820 | vert |
| `je-regarde-commentaires` B, 820 × 1180 | vert |
| `je-regarde-lire-ta-classe` B, 1180 × 820 | vert |
| `je-regarde-lire-ta-classe` B, 820 × 1180 | vert |
| `je-regarde-recevoir` B, 1180 × 820 | vert |
| `je-regarde-recevoir` B, 820 × 1180 | **rouge**, `releve-bulle.js:218` |
| `nous-faisons-evaluer`, « Partir d'un modèle », 1180 × 820 | vert |
| `nous-faisons-recevoir`, voie des fichiers, 1180 × 820 | vert au second essai |
| `nous-faisons-recevoir`, voie des fichiers, 820 × 1180 | vert |
| `parcours-8-commentaires`, 820 px | vert |
| `perspective-coins` A2 | vert |
| `pied-de-page-et-assistance`, quatre formes | pas jouées sous ce titre : l'essai s'appelle maintenant « Parcours assistés », et ses quatre formes sont vertes |
| `accueil-epure`, « pied de page : deux moitiés… » | pas joué : ce titre n'existe plus |

Douze sont donc verts au premier essai et peuvent sortir de la base ; les cinq titres périmés aussi. Restent `je-regarde-recevoir` B à 820 × 1180 et, par prudence, `nous-faisons-recevoir` à 1180 × 820.

## 5. Points d'attention du mandat

- **(a) à (d), (h), (k)** : aucun rouge ne s'y rapporte. Pas de mesure à la main en plus des bancs.
- **(e)** : les quatre bancs sortis de la base sont verts au premier essai : `aide-lot-2c-bis`, `groupe-nomme-son-cours`, `lot-a-anonymisation-enregistre`, `profil-942`. Le reste au § 4.3.
- **(f)** : `constats` « au clavier », vert au premier essai. #1345 (`nous-faisons-evaluer`), #1352 (`evaluation-lot`) et #1357 (`ortho-parcours-ouvrir-ton-service`) : verts au premier essai.
- **(g)** : `demarche-grille:306` et `reserve-hors-ligne-lot-b:336`, verts au premier essai.
- **(i)** : « Créer le cours » (#1344), aucun échec, même au premier essai.
- **(j)** : aucun menu bloqué ; l'essai « un niveau choisi aussitôt la grille affichée » est vert au premier essai.
- **(m)** : `configurer-du-debut-a-la-fin`, 5 verts sur 5 au premier essai, et l'essai neuf « un deuxième appui » aussi.
- **(n)** : lignes 171 et 355, plus d'échec ; bulle de l'étape 4 au § 4.1.
- **Délégation (règle 18) et point 3 bis** : bancs accordés par le fil d'assemblage dans `e591140db` et `621472c9e`. `e591140db` change aussi un fichier servi, `js/demarche-cadre.js` ; il a été pris sur consigne écrite du fil, et le verdict est parti de zéro après.
- **Pas éprouvés** : le vrai Safari, l'iPad, l'aller-retour entre le Mac et l'iPad.

## 6. Mémoire

De 82 à 86 % pendant tout le verdict, 84 % à la fin. Garde jamais forcée.

## 7. Suite

La fusion et la mise en ligne reviennent au fil d'assemblage. L'arbre `../labo-codex-1.318.0`, qui porte le jeton non versionné, est gardé jusqu'à la mise en ligne.

## Ajout du fil d'assemblage : la ligne 253, expliquée

31 déc. 2026, après le verdict. Mesuré sous Chromium, dans le nuage ; PAS reproduit sous Safari.

- Après le choix de la production, l'écran « Préparer » se redessine : pendant 0,2 à 0,8 s, le bouton « Importer » est remplacé et saute de 316 px, deux fois, et la bulle le couvre quelques dizaines de millisecondes. Six passages sur six.
- Un appui commencé avant ce redessin et levé après se perd : la fenêtre n'apparaît pas. Le clic suivant l'ouvre. Obtenu une fois avec la 1.318.0 et une fois avec la 1.317.0 (deux autres passages de la sonde ont échoué avant d'arriver là, ils ne comptent pas).
- Donc : cause très probable de l'échec vu une fois ; déjà en ligne avec la 1.317.0 ; aucune donnée touchée. À corriger dans une version suivante (ne pas remplacer le bouton pendant l'appui).
