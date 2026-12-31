# Rapport : verdict WebKit de la 1.317.0 — VERT (code 0), avec une saisie perdue à regarder avant la mise en ligne

Écrit le 31 déc. 2026 (heure du Mac), par la session de Claude Code du Mac. Mandat : `plans de travail/MANDAT-2026-12-30-assemblage-1.317.0.md`.

**Commit jugé : `966dfd3fc1c602c34c4158d8f2a4515a1926e066`. Code 0, jeton écrit.** 3 013 essais joués dans 634 bancs : 2 979 verts, 21 verts au second essai, 13 rouges, tous connus à la même instruction, et 96 sautés. Aucun rouge neuf, aucun demi-morceau rejoué.

**À lire avant la mise en ligne : § 5.** Dans « Préparer une production », la pondération tapée juste après le choix du type peut s'effacer. Le verdict ne l'arrête pas (l'essai est vert au second essai), mais la faiblesse est dans le code, pas dans l'essai.

Rien n'est poussé sur `main` ni sur la branche d'assemblage, rien n'est fusionné ni mis en ligne. Aucun code n'a été modifié.

## 1. Ouverture

| Mesure | Valeur |
|---|---|
| Dernier redémarrage | 31 déc., 5 h 23 min 4 s (après le verdict de la 1.316.0) |
| Node | 24.18.0 |
| Playwright | 1.60.0 |
| Mémoire libre | 88 % |
| Alimentation | secteur |
| Autre vérification en cours | aucune |

Les sha du lancement ont été vérifiés à l'ouverture et juste avant le jugement : `origin/main` = `f34b2d3c9`, ancêtre du sommet `966dfd3fc`. L'état du verdict précédent est rangé sous `pw-morceaux-1.316.0-0f24db91c` ; rien n'est effacé.

## 2. Vitest

17 657 verts sur 17 657, 1 251 fichiers. `sentinelle-lot-A1-archive-sans-copier` n'a pas rougi.

## 3. Avant le verdict : les bancs du point 3 seulement

- **Les cinq essais d'appui** : verts au premier essai.
- **Les huit bancs neufs** : 51 verts, 1 au second essai (`demarche-production:279`, ligne 298 : § 5).
- **Les cinq bancs accordés** : 30 verts, 1 au second essai (`deux-temps-modelisation:329`, `deux-temps-de-banc.js:160`, instruction connue), 1 sauté. `profil-graphique-polaire` et `moyenne-du-groupe`, accordés depuis la 1.316.0, sont verts au premier essai, ici et dans le verdict.

Mémoire libre après ces bancs : 83 %.

## 4. Verdict

| Demi | Fin | Durée | Verts / second essai / rouges / sautés | Mémoire libre |
|---|---|---|---|---|
| 1a | 05 h 39 | 350 s | 83 / 0 / 0 / 2 | 84 → 85 % |
| 1b | 05 h 42 | 160 s | 55 / 0 / 0 / 1 | 85 → 85 % |
| 2a | 05 h 49 | 387 s | 84 / 0 / 0 / 4 | 85 → 84 % |
| 2b | 05 h 53 | 237 s | 95 / 0 / 0 / 1 | 85 → 85 % |
| 3a | 05 h 57 | 266 s | 87 / 0 / 0 / 2 | 85 → 84 % |
| 3b | 06 h 02 | 277 s | 86 / 0 / 0 / 0 | 85 → 85 % |
| 4a | 06 h 07 | 329 s | 97 / 0 / 0 / 1 | 84 → 85 % |
| 4b | 06 h 10 | 187 s | 57 / 0 / 0 / 0 | 85 → 84 % |
| 5a | 06 h 14 | 227 s | 74 / 0 / 0 / 1 | 84 → 85 % |
| 5b | 06 h 18 | 201 s | 66 / 0 / 0 / 0 | 85 → 85 % |
| 6a | 06 h 21 | 199 s | 59 / 0 / 0 / 0 | 85 → 85 % |
| 6b | 06 h 25 | 252 s | 40 / 0 / 1 / 2 | 85 → 84 % |
| 7a | 06 h 30 | 281 s | 82 / 2 / 0 / 0 | 84 → 84 % |
| 7b | 06 h 34 | 240 s | 89 / 0 / 0 / 10 | 81 → 82 % |
| 8a | 06 h 37 | 153 s | 63 / 0 / 0 / 1 | 83 → 83 % |
| 8b | 06 h 40 | 216 s | 45 / 1 / 0 / 1 | 83 → 83 % |
| 9a | 06 h 44 | 189 s | 50 / 1 / 0 / 9 | 83 → 83 % |
| 9b | 06 h 48 | 248 s | 64 / 0 / 0 / 2 | 83 → 83 % |
| 10a | 06 h 53 | 288 s | 65 / 0 / 0 / 1 | 83 → 83 % |
| 10b | 06 h 55 | 156 s | 67 / 0 / 1 / 0 | 83 → 83 % |
| 11a | 07 h 00 | 246 s | 58 / 1 / 0 / 1 | 83 → 82 % |
| 11b | 07 h 07 | 420 s | 140 / 0 / 1 / 5 | 83 → 83 % |
| 12a | 07 h 10 | 174 s | 64 / 0 / 0 / 0 | 83 → 82 % |
| 12b | 07 h 18 | 496 s | 124 / 0 / 1 / 7 | 82 → 82 % |
| 13a | 07 h 24 | 360 s | 72 / 0 / 0 / 0 | 82 → 82 % |
| 13b | 07 h 31 | 435 s | 70 / 1 / 0 / 4 | 82 → 82 % |
| 14a | 07 h 39 | 455 s | 75 / 0 / 2 / 3 | 82 → 82 % |
| 14b | 07 h 43 | 201 s | 67 / 1 / 0 / 1 | 81 → 81 % |
| 15a | 07 h 58 | 948 s | 52 / 1 / 2 / 5 | 81 → 82 % |
| 15b | 08 h 01 | 161 s | 59 / 0 / 0 / 0 | 82 → 81 % |
| 16a | 08 h 06 | 283 s | 57 / 2 / 0 / 5 | 81 → 81 % |
| 16b | 08 h 10 | 220 s | 94 / 2 / 0 / 10 | 81 → 81 % |
| 17a | 08 h 15 | 313 s | 75 / 2 / 0 / 0 | 81 → 81 % |
| 17b | 08 h 20 | 264 s | 81 / 1 / 1 / 1 | 81 → 81 % |
| 18a | 08 h 26 | 359 s | 81 / 1 / 2 / 0 | 80 → 80 % |
| 18b | 08 h 30 | 254 s | 88 / 2 / 0 / 5 | 80 → 80 % |
| 19a | 08 h 34 | 251 s | 73 / 0 / 2 / 8 | 78 → 80 % |
| 19b | 08 h 39 | 284 s | 111 / 2 / 0 / 1 | 80 → 80 % |
| 20a | 08 h 42 | 180 s | 55 / 0 / 0 / 1 | 79 → 80 % |
| 20b | 08 h 47 | 309 s | 75 / 1 / 0 / 1 | 79 → 80 % |

Tout s'est joué au premier plan, sous `caffeinate`, un demi-morceau à la fois, sauf la fin du 15a : ses 948 s dépassent la limite de dix minutes de l'outil. Il a continué seul jusqu'à sa fin, sans rien à côté.

### 4.1 Les 13 rouges, tous connus à la même instruction

Les mêmes 13 essais qu'aux verdicts de la 1.314.0 et de la 1.316.0.

| Demi | Essai | Instruction |
|---|---|---|
| 6b | `perspective-coins-2026-11-17:81` | L155 |
| 10b | `aide-lot-2c-bis-1152:38` | L52 |
| 11b | `groupe-nomme-son-cours-872b:22` | L202 |
| 12b | `lot-a-anonymisation-enregistre:416` | L437 |
| 14a | `je-regarde-commentaires-2026-11-22:79`, deux formats | `deux-temps-de-banc.js` L89 (« 4 sur 10 » pour « 5 sur 10 ») |
| 15a | `nous-faisons-recevoir-2026-11-19:130`, deux formats | `classe-de-banc.js` L77 (« 2 sur 9 » pour « 3 sur 9 ») ; à 820 × 1180, le premier essai a dépassé son délai de 480 s, comme en 1.308.0, 1.312.0 et 1.316.0 |
| 17b | `profil-942-lecon-manquee:122` | L212 |
| 18a | `je-regarde-lire-ta-classe-2026-11-22:62`, deux formats | `deux-temps-de-banc.js` L89 (même message) |
| 19a | `je-regarde-recevoir-2026-11-17:106`, deux formats | `recevoir-modele-de-banc.js` L183 |

### 4.2 Les 21 verts au second essai

**Dix-sept tombent sur une instruction déjà relevée pour le même essai** : `comparaison-parcours-guide:158` (176), `copie-demo-bibliotheque:51` (110), `demo-par-standards:88` à 820 × 1180, `deux-temps-modelisation:293`, `hors-ligne-lot-1-codex-plus-recent:145` et `:236`, `je-regarde-donnees:84` aux deux formats (tous les six à `deux-temps-de-banc.js:160`), `evaluation-lot:191` (185), `grilles-sous-criteres-condense:53` (88), `palette-evaluation-un-defilement-1214:195` (224), `palette-retroaction-compacte:240` (252), `parcours-2-ma-classe:236` (214), `seuils-une-source:30` (47), `statut-incomplet-travail-en-cours:136` (154), `tableau-de-notation-1:588` (527), `temoin-enregistrement-lot-b:462` (489).

**Deux tombent sur une ligne connue, dans un essai sans relevé antérieur** ; cause non mesurée :
- `fin-des-parcours-2026-11-20:100` à 820 × 1180 (18a), `deux-temps-de-banc.js:160`, la ligne commune aux six ci-dessus.
- `parcours-8-commentaires:857` (15a), ligne 237, « contour posé » : relevée jusqu'ici pour `:623`, sur d'autres champs.

**Deux touchent les démarches neuves** : `demarche-production:279` (14b) et `demarche-grille:306` (13b), § 5 et § 6.

### 4.3 La base

- Cinq entrées sont vertes, les mêmes qu'en 1.316.0 : `carte-aide-materiel` I1, `demo-deja-ouverte-troisieme-groupe` (deux formats), `nous-faisons-evaluer-2026-11-20` à 1180 × 820, `parcours-8-commentaires` à 820 px.
- Cinq ne sont « pas jouées », les mêmes aussi : `accueil-epure-2026-11-07` et les quatre formes de `pied-de-page-et-assistance`.

## 5. « Préparer une production » : une pondération tapée peut s'effacer

**Le fait.** `demarche-production-2026-12-30:279` a raté son premier essai deux fois sur deux passages (point 3, puis 14b), à la ligne 298 : « Étape suivante : tes consignes » n'apparaît pas en 5 s. L'essai venait d'écrire « 15 » ; sur l'instantané du 14b, le champ « Pondération » est VIDE et la production n'existe pas.

**Ce que montre le code.** `typer` (js/demarche-production.js) attend son tour dans la file des écritures, puis redessine toute l'étape et ramène le curseur sur « Type ». Si ce redessin arrive en retard, ce qui a été tapé entre-temps est remplacé par la valeur enregistrée, donc par rien.

**Ce que montre une sonde.** Je retarde la file en simulant un appui sur le menu « Type » dont le lever n'est jamais annoncé ; `clicFini` attend alors jusqu'à 2 s.

| Suite du geste | Résultat, 2 fois sur 2 |
|---|---|
| Clic dans « Pondération », puis « 15 » au clavier | Le champ se redessine sous le clic, le curseur revient sur « Type », les chiffres n'arrivent pas dans le champ. Rien n'est créé. |
| Passage au champ par le clavier, puis « 15 » | La production est créée avec 15 %, mais le champ affiché redevient vide. |
| Témoin, sans retard | 6 fois sur 6, tout est bon. |

**Ce que je ne sais pas.**
- Ce qui a retardé le redessin dans les deux échecs. L'essai seul est vert 10 fois sur 10, et le banc entier rejoué deux fois est vert.
- Si le menu natif du vrai Safari garde le lever du doigt. Le WebKit de Playwright n'ouvre pas ce menu. Si oui, le premier cas arriverait à toute personne qui choisit son type à la souris, puis clique vite sur « Pondération ».

**À vérifier à la main dans Safari, environ une minute** : « Préparer une production », taper un nom, cliquer directement sur le menu « Type », choisir « Travail écrit », cliquer aussitôt dans « Pondération » et taper 15.

**Remède proposé (non appliqué)** : au redessin de `typer`, garder la valeur et le curseur du champ en cours, ou ne redessiner que la partie qui dépend du type. Ce n'est pas un cas 2 de la règle 18 : un fichier servi changerait. Cette démarche n'est pas en ligne : elle naît avec la 1.317.0.

## 6. `demarche-grille:306` : un clic de préparation sans effet

Au 13b, l'essai a dépassé ses 30 s à la ligne 314. Juste avant, un clic simple sur l'étape 1 de la chaîne n'a pas pris : l'écran est resté à l'étape 2. Ce n'est pas l'appui long que l'essai juge. Vert au point 3, vert au second essai, puis vert seul 10 fois sur 10. Cause non établie.

## 7. Points d'attention du mandat

- **Notes et données d'avant (a, b)** : aucun rouge neuf ne s'y rapporte. Pas de mesure à la main en plus des bancs.
- **Menus natifs (c)** : mesurés sous le WebKit du Mac à 1180, 820 et 390 px. Le menu « Jour », les deux heures, « Périodes » et « Local » (étape 2), comme les trois dates (étape 1) : 46 px partout, alignés, sans débordement. Les captures à 820 et à 390 px ont été regardées.
- **Dix parcours et mots changés (d, e)** : `en-tete-epure` et `services-deux-espaces` sont verts.
- **Délégation (règle 18) et point 3 bis** : aucun cas.
- **Pas éprouvés** : le vrai Safari, l'iPad, un vrai ZIP de Léa dans « Recevoir les productions ».

## 8. Mémoire

88 % à l'ouverture, 83 % après le point 3, entre 78 et 85 % pendant tout le verdict, 80 % à la fin, 75 % après les mesures du § 5. Aucun second redémarrage, garde jamais forcée. La liste courte du point 3 a tenu sa promesse.

## 9. Suite

La fusion et la mise en ligne reviennent au fil d'assemblage, et ne sont pas approuvées. L'arbre `../labo-codex-1.317.0`, qui porte le jeton non versionné, est gardé jusqu'à la mise en ligne.
