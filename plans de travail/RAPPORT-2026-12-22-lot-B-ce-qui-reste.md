# Rapport : lot B de la 1.286, ce qui reste d'un trimestre

22 décembre 2026, 22 h 45 (Toronto). Fil « Coder ce qui reste d'un trimestre » (Fable), dans le nuage.
Consigne : `plan-1.286/CONSIGNE-2026-12-22-fin-de-trimestre.md` (fichiers du projet), lot B, feu vert de Grégoire le 22 déc. à 21 h 38.
Branche `lot/1.286-b-ce-qui-reste-2026-12-22`, partie de `assemblage/1.285.0-2026-12-22` (sommet `278d304`). PR en brouillon : ni fusion, ni release, ni ligne dans `js/changelog-data.js`. Rien n'est coché au BACKLOG.

## 1. Ce qui est fait

**#1195, la grille de dépistage appartient au trimestre.**
- Le choix s'écrit sous une clé du trimestre, `<trim>_grilleDepistage` (`{ grilleId, nom }`), inscrite au registre `CLES_NAMESPACEES`, à `docs/DATA-OWNERSHIP.md`, à la Réserve et aux libellés de la fusion du codex.
- Un seul lecteur (`lireGrilleDepistageDuTrimestre`) et un seul écrivain (`ecrireGrilleDepistageDuTrimestre`), dans `js/profil-etudiant-helpers.js`. Tous les lecteurs de l'ancienne préférence passent par lui : le panneau du Labo, le diagnostic du profil, la pastille des grilles, l'export pour la recherche, la pratique Par standards.
- L'ancienne préférence commune à tous n'est ni effacée ni réécrite. Elle sert encore tant que le trimestre n'a rien choisi ET que sa grille est dans ce trimestre. Si elle désigne une grille d'un AUTRE trimestre, le trimestre ouvert est dit sans grille de dépistage, avec le message et le lien ci-dessous.
- La démo n'écrit rien (comme avant, #829).

**#1160, retirer une grille ou une échelle du trimestre la garde en bibliothèque.** Même règle que les pratiques (4 déc., #1066) : sans exemplaire en bibliothèque, la grille ou l'échelle y est d'abord copiée, on vérifie que l'exemplaire y est, puis seulement on retire. Si la copie échoue, rien n'est retiré et une fenêtre le dit.

**#1292, le cadenas d'« Exporter et archiver ».** Quand un élève a deux évaluations pour la même production, la case montre maintenant le cadenas fermé si l'évaluation que l'export retient est verrouillée (avant : elle lisait la plus récente, souvent le brouillon ouvert).

**#1187, Exploration des pratiques.** « artefacts » devient « productions » aux onze endroits nommés ; la phrase du minimum est celle validée ; les deux phrases de `systeme_reprises` sont retirées.

**#1088.** Les trois phrases validées, mot pour mot.

**Aide.** Une phrase ajoutée à « Configurer la grille de critères pour le dépistage » (T7 ci-dessous). Le parcours « Lire ta classe » reconnaît le nouveau message comme « grille manquante ».

## 2. Fichiers

| Fichier | Changement |
|---|---|
| `js/profil-etudiant-helpers.js` | lecteur, écrivain, diagnostic, lien « Choisir une grille » |
| `js/preferences-v2.js` | le panneau lit et écrit par le trimestre |
| `js/grilles.js`, `js/echelles.js` | #1160 ; pastille de la grille de dépistage |
| `js/trimestres.js` | la clé au registre ; export pour la recherche |
| `js/pratiques/pratique-pan-standards.js` | lit par le lecteur, repli #358 gardé |
| `js/reserve.js`, `js/codex.js`, `docs/DATA-OWNERSHIP.md` | la clé neuve est connue partout où une clé de trimestre doit l'être |
| `js/parcours-lire-ta-classe.js`, `js/profil-etudiant-sections-affichage.js` | le nouveau message et son lien |
| `js/travaux-ui.js` | #1292 |
| `js/pratiques/pratiques-exploration.js`, `js/pratiques/construction-attributs.js` | #1187 |
| `js/profil-etudiant-calculs.js`, `js/guides-pedagogiques.js` | #1088 |
| `index.html` | une phrase de l'Aide |

`js/config.js`, `js/navigation.js`, `noms_stables.json`, `js/changelog-data.js` : non touchés.

## 3. Ce que j'ai supposé

**Les huit suppositions sont gardées telles quelles par Grégoire (23 déc. 2026, 7 h 19, Toronto).**

- **S1.** Dans un trimestre clos, on peut encore choisir sa grille de dépistage. Le menu n'y est pas gelé à l'écran, et sans cela un trimestre clos dont l'ancienne grille est ailleurs resterait sans dépistage. L'écriture contourne donc le refus du trimestre clos, exprès.
- **S2.** Source seulement, pas le stock : aucune donnée existante n'est réécrite. Un trimestre garde l'ancienne grille tant qu'on ne choisit rien ; le premier choix fait dans un trimestre ne déplace plus celui des autres.
- **S3.** Ancienne grille « ailleurs » contre « nulle part ». Si la grille de l'ancienne préférence existe dans un autre trimestre ou en bibliothèque : « Aucune grille n'est choisie… ». Si elle n'existe plus nulle part : le message d'avant, « a été supprimée », reste.
- **S4.** Pratique Par standards : le repli de #358 est gardé (si rien n'est choisi dans le trimestre, elle retombe sur l'ancienne préférence, comme avant), pour qu'aucune note ne bouge.
- **S5.** #1187 : un écart sous `systeme_reprises` n'est plus listé du tout dans « Ce que ces réglages changent ». Sans cela, les deux phrases retirées auraient laissé « Réglage modifié. », une ligne pour rien. Aucun calcul ne lit ces réglages.
- **S6.** #1160 vaut aussi pour les grilles et échelles de la démo, comme pour les pratiques.
- **S7.** #1160, stock : une grille déjà retirée avant ce lot, sans exemplaire, reste où elle est (corbeille du trimestre). Rien n'est réparé d'office.
- **S8.** Fusion de deux codex : la clé neuve suit la règle commune (reprise si absente, conflit affiché si les deux diffèrent).

## 4. Textes à valider (codés tels quels)

**Validés par Grégoire le 23 déc. 2026 à 7 h 17 (Toronto), tels quels : T1, T2, T6, T7 ; puis T3, T4, T5 et T8.** T8 est donc CODÉ (23 déc.) : la phrase suit celle du 25 oct. dans l'Aide, et la sentinelle `sentinelle-aide-2026-10-27-lot-2a` tient maintenant les deux. **T9 tranché (7 h 18)** : « Sélection de productions » devient « Productions retenues » (valeur du Comparateur, `construction-attributs.js`) ; par cohérence, la parenthèse de « La famille de la pratique change » dit « (productions retenues, ensembles tout-ou-rien, jugement…) ». La liste blanche ajoutée à la sentinelle des familles est retirée : ce fichier d'essais est revenu à son état de main. **Tous les textes du lot B sont validés.**

- **T1.** Profil, quand le trimestre n'a pas de grille de dépistage : « Aucune grille n'est choisie pour le dépistage dans ce trimestre. Choisis-en une dans Labo › Outils d'observation. »
- **T2.** Le bouton qui suit ce message : « Choisir une grille ».
- **T3.** Après le retrait d'une grille : « La grille « X » est retirée de ce trimestre. Elle reste dans ta bibliothèque : « Utiliser dans ce trimestre » la ramène. »
- **T4.** Même phrase pour une échelle : « L'échelle « X » est retirée de ce trimestre. Elle reste dans ta bibliothèque : « Utiliser dans ce trimestre » la ramène. »
- **T5.** Si la copie échoue : « La grille n'a pas pu être copiée dans ta bibliothèque : elle n'est pas retirée de ce trimestre. » et « L'échelle n'a pas pu être copiée dans ta bibliothèque : elle n'est pas retirée de ce trimestre. »
- **T6.** Fusion de deux codex, nom de la donnée : « la grille choisie pour le dépistage », lieu « Labo › Outils d'observation ».
- **T7.** Aide, « Configurer la grille de critères pour le dépistage », phrase ajoutée : « Il vaut pour le trimestre ouvert : chaque trimestre a sa grille de dépistage. »
- **T8, proposée et NON codée.** L'Aide de « Retirer de ce trimestre » est une phrase validée le 25 oct. et tenue mot pour mot par une sentinelle. Ajout proposé à sa suite : « Une grille, une échelle ou une pratique qui n'y est pas encore y est d'abord copiée. »
- **T9, collision tranchée (voir en tête de section).** La consigne demande « Sélection de productions » (construction-attributs). La sentinelle des familles (27 nov.) interdit ces mots, parce que « Par sélection de productions » est l'ancien nom d'une famille. J'ai codé la consigne et inscrit ces deux lignes exactes à la liste blanche ; le nom de famille reste interdit. Autre formulation possible si le voisinage gêne.

## 5. Vérifications

- **Vitest, suite entière**, sur le sommet `278d304` plus ce lot : 15 216 verts sur 15 217. Le seul rouge était la sentinelle anti-cache (fichiers changés sans jeton neuf, depuis que la branche porte la release 1.285.0). Levé par `node scripts/release.mjs --build-only` (jetons et build, le numéro reste 1.285.0) ; les fichiers d'essais qui touchent la release, le build et le cache ont été rejoués seuls ensuite, verts. La suite entière n'a pas été relancée après ce dernier geste.
- **WebKit Linux et Chromium**, dix-huit bancs touchés ou voisins : les trois bancs neufs (`1160-retirer-garde-en-bibliotheque`, `1195-grille-depistage-par-trimestre`, `notes-demo-inchangees-1.286-lot-b`), `archivage-non-verrouillees`, `fiches-notation-retirer-garde-en-bibliotheque`, `bibliotheque-deux-colonnes-1154/1155/1156`, `depistage-542` (deux), `export-recherche-format-1-4`, `parcours-7-lire-ta-classe`, `profil-rapport-732`, `solo-suit-le-reglage-1117`, `suivi-filtres-390-1265`, `eleve-supprime-masque-1013`, `reponse-du-groupe`. Tous verts sous WebKit Linux. Sous Chromium : les bancs neufs, l'archivage, 1154 et le parcours 7, verts ; les autres n'y ont pas été rejoués.
- **Un rouge trouvé en route, de mon lot, corrigé** : `parcours-7-lire-ta-classe` vérifiait le choix dans l'ancienne préférence ; il le lit maintenant par le lecteur du trimestre. Le geste lui-même marchait.
- **Aucune note ne change** : `notes-demo-inchangees-1.286-lot-b.spec.js` compare, élève par élève et dans chaque groupe de la démo, les notes à un relevé pris sur la base AVANT le lot (`tests/fixtures/notes-demo-1.286/avant-lot-b.json`, identique sous les deux moteurs). Vert.
- **Break-tests** (mutation posée dans `js/`, banc rouge, mutation retirée, arbre propre) :

| | Mutation | Rouges |
|---|---|---|
| B1 | le lecteur ignore la clé du trimestre | 3 (sentinelle 1195) + 2 (sentinelle 806) |
| B2 | « ailleurs » jamais reconnu | 1 |
| B3 | l'écrivain écrit en démo | 1 |
| B4 | le panneau réécrit sans geste | 1 |
| B5 | la copie de la grille en bibliothèque retirée | 3 |
| B6 | la vérification après copie de l'échelle retirée | 1 |
| B7 | le cadenas lit l'évaluation de la case | 1 |
| B8 | une note finale faussée d'un point | 1 (banc des notes de la démo) |

## 6. Non vérifié

- Safari du Mac et l'iPad : rien n'y a été vu (WebKit Linux seulement).
- Le codex, l'archive d'un trimestre et la suppression d'un trimestre emportent la clé neuve : lu au code (ils balaient toutes les clés ou le registre), couvert par la sentinelle de la Réserve, pas exercé de bout en bout.
- Les autres bancs Playwright (hors des dix-huit) n'ont pas été rejoués : le verdict complet reste celui de l'assemblage.

## 7. Trouvailles, avec leur issue

- **#1292, la question posée par la consigne.** L'aperçu du PDF ouvert depuis la case (`js/travaux-export-pdf.js`) passe par `trouverEvaluationPourFichier`, donc par l'évaluation la plus récente, alors que l'export envoie l'évaluation verrouillée. Dans le cas du doublon, l'aperçu peut donc montrer autre chose que ce qui part. Lu au code, pas reproduit à l'écran. **Issue : à inscrire**, hors du lot.
- **#1187, le point ⚠.** La phrase du minimum s'affiche dès que `portfolio.minimumCompletion` diffère entre deux pratiques, quelle que soit leur famille : la règle n'a pas de garde. Or depuis #1203 le « — » ne vaut qu'en Par standards. Les mots n'ont pas été changés, comme demandé. **Issue : à inscrire**, avec les mots à trancher par Grégoire.
- **Lot A en parallèle** : les deux lots touchent `js/trimestres.js` (ici : une ligne au registre, une ligne dans l'export pour la recherche). Conflit possible à l'assemblage, simple à lever.
