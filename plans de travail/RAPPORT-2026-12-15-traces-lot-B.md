# Rapport — « Traces d'apprentissage », lot B de la 1.277 (15 déc. 2026)

Consigne : `plans de travail/CONSIGNE-2026-12-15-traces-lot-B-observer-criteres-1.277.md` (main 3aa94b7f7).
Branche `lot/traces-lot-b-1.277`, depuis main 3aa94b7 (1.275.0, build 1214-2018). PR en brouillon. Ni fusion, ni release,
ni mise en ligne. Session du nuage (Fable) : rien n'a tourné sur le Mac.

## 1. Ce qui est fait

| Point | Fait | Où |
|-------|------|----|
| B1 | Les critères du cours, par une fonction pure | `js/pratiques/criteres-du-cours.js` |
| B2 | L'écran Observer reçoit un critère à la place d'une cible, sans niveau (QB2) | `js/observation-cibles.js` (mode `criteres`) |
| B3 | La porte « Observer » dans Évaluation (QB1) : en-tête de la Liste et bandeau du Tableau de notation | `js/observation-criteres.js`, `index.html`, `js/liste-evaluations.js`, `js/tableau-notation.js` |
| B4 | Le profil range les traces par critère CHOISI ; un texte seul compte et se lit, avec sa date (QB3), aussi en « Par standards » | `js/traces-apprentissage.js` |
| B5 | Export recherche 1.5 → 1.6 : `hors_copie.par_critere` (comptes seulement, jamais le texte) | `js/trimestres.js` |
| B6 | Trois observations fictives dans la démo (groupe cumulatif `GC_DEMO`) | `js/pack-demo-10.js` |
| B7 | 28 textes, validés en bloc par Grégoire le 15 déc. à 12 h 33 (Toronto) | `plans de travail/TEXTES-2026-12-15-traces-lot-B.md` |

Captures (Chromium, clair et sombre) : `/mnt/project-files/traces-1.277/` — la porte dans la Liste, le choix du critère,
l'écran Observer sur un critère, le profil de DEMO004.

## 2. Les règles retenues

**B1, les critères du cours.**
1. Sources : les critères des grilles que désignent les productions du groupe (`production.grilleId`), plus ceux que
   portent ses évaluations (`evaluation.criteres[].critereNom`).
2. Un critère par clé `cleCritere(nom)` (minuscules, sans accent, sans espace) : « Structure » de deux grilles n'en fait qu'un.
3. Nom affiché : celui de la grille la plus employée ; à défaut de grille, celui de l'évaluation la plus récente.
4. Ordre : celui de la grille la plus employée, puis les autres par nom.

**B4, le rangement au profil.**
- Une observation d'Observer se range sous le critère CHOISI à l'écran, pas sous celui que déclare le tampon.
- Un tampon posé sur une copie reste rangé sous le critère qu'il déclare (lot A, inchangé).
- Un texte seul compte pour une trace (rangée « Notes écrites ») et se lit dans la carte « Ce que tu as écrit », daté.
- En « Par standards », un texte seul compte sous « Sans critère » et se lit sous « Cible : [nom] ».
- Une observation annulée ne compte nulle part.

## 3. Les écarts à la consigne, nommés

1. **Un champ de plus, `cibleNom`.** L'inscription garde le nom du critère au moment d'écrire. Motif : si la grille est
   renommée ou retirée, le profil sait encore dire sous quel critère la note a été prise.
2. **La phrase d'aide du profil (T2, validée le 14 déc.) est reformulée**, de même que la parenthèse du glossaire (T12)
   et la dernière phrase de l'aide du profil (T14). Elles disaient « en Par standards », ce que le lot rend faux. Les
   trois sont au fichier TEXTES (B-T17, B-T24, B-T25), à valider.
3. **`rangerParCritere` est retirée** de `TracesApprentissage` : `calculer` rend désormais `groupes`. Le banc du lot A est
   ajusté en conséquence.
4. **La clé du regroupement passe par `cleCritere`.** Au lot A, deux critères ne différant que par un accent ou une espace
   faisaient deux groupes au profil ; ils n'en font plus qu'un.

Conforme à la consigne (§ 2), rappelé parce que le cadrage disait « magasin neuf » : même clé `inscriptionsCibles`,
pseudo-ensemble `criteres:<groupe-cours>`. Le registre `docs/DATA-OWNERSHIP.md` le dit.

## 4. Les suppositions, à corriger en dix secondes si elles sont fausses

1. **La porte n'est pas offerte dans un service** (centre d'aide, orthopédagogie). Supposé, pas demandé.
   ↻ **Tranché par Grégoire le 15 déc. à 13 h 17 (Toronto)** : la pratique est inspirée de l'orthopédagogie et doit y être.
   La 1.277 reste telle quelle ; un LOT À PART, à cadrer, portera l'écran Observer dans la vue du service, sur les
   processus ou besoins du dossier de l'élève. Motif mesuré : le service range ses observations dans `dossiersService`,
   hors trimestre ; le bouton d'Évaluation écrirait au trimestre, donc hors du dossier.
2. **Le groupe-cours** est celui de `groupeCoursActif` (la règle des jetons, #1043), à défaut le cours actif. Le profil et
   l'export lisent les observations de TOUS les groupes-cours du cours actif. Le lot C (C1) devra lire de la même façon.
3. **La carte « Ce que tu as écrit » est toujours dépliée**, sous le tableau du trimestre.
   ↻ **Tranché par Grégoire le 15 déc. à 13 h 19 (Toronto) : repliable.** Fait : un `<details>` natif, sans script, le
   nombre de notes au titre. Dépliée d'office (supposé : QB3 veut le texte lisible).
4. **Sans catégorie d'observation**, la section du profil se montre quand même dès qu'une observation existe, et l'export
   émet `hors_copie` sans la liste des tampons.
5. **Le bouton « Observer » du Tableau de notation** ne paraît qu'en vue étendue, avec les autres gestes du bandeau.
6. **Le bouton de la Liste fait 48 px de haut** (cible tactile iPad) : il est plus haut que « Réinitialiser », juste dessous.
   À juger sur la capture.
   ↻ **Tranché par Grégoire le 15 déc. à 13 h 46 (Toronto) : à la taille des autres boutons.** Fait : la règle de 48 px
   et sa classe sont retirées.

## 5. Source et stock

- **Par standards** : rien ne change. Le HTML de l'écran Observer y est identique octet pour octet à celui de main
  (banc B-NR, cinq empreintes prises sur le fichier d'avant le lot).
- **Stock** : aucune donnée existante n'est réécrite. Les inscriptions de « Par standards » déjà écrites sont lues telles
  quelles ; leurs textes seuls paraissent maintenant au profil (QB3).
- **Démo** : les trois observations entrent dans une démo NEUVE (ou remise à neuf). Une démo déjà ouverte ne les reçoit
  pas : assumé, aucune écriture d'office.

## 6. Vérifications

- **Vitest complet, deux fois après les dernières retouches** : 1 084 fichiers, 14 536 essais, tous verts (139 s).
  Banc du lot : `tests/unit/sentinelle-traces-lot-b-observer-criteres-1-277.test.js`, 32 essais (B-CC, B-OB, B-NR, B-NC,
  B-PR, B-EX, B-DA, B-CX).
- ⚠ **Un rouge ATTENDU depuis le commit** (mesuré le 15 déc. à 13 h 22, après coup) : `sentinelle-825-ouverture-immuable`,
  « pack-demo-10.js et heic-worker.js sont ceux de la dernière release ». Le lot touche `js/pack-demo-10.js` (B6) et ne
  fait pas de release : le banc compare les COMMITS à la dernière release, il était donc vert tant que rien n'était
  commité (les 14 536 verts ci-dessus), et rouge depuis (14 535 sur 14 536). Il se lève à l'assemblage, par la release
  de la 1.277. Non contourné, non « réparé » à la main. Dans ce clone du nuage, aucun hook pre-push n'est installé : le
  push est passé sans jugement.
- **En chemin**, la première passe complète a rendu cinq rouges, tous corrigés : la démo déjà ouverte (49 inscriptions
  attendues, 52), trois variables nommées `cle` (#642), une classe CSS sans règle (#679), le cliquet de complexité (423
  pour 422, ramené à 421 par un découpage).
- **Bancs d'autres lots retouchés** (pas créés ici), chacun avec une note ↻ : lot A des traces, #902, #913, #1152,
  export 1.4 (version 1.6), démo Par standards (52), démo déjà ouverte, cliquet de complexité (421).
- **Chromium, à la main** : la démo, la porte, le choix du critère, l'écran, le profil, clair et sombre. C'est un indice,
  pas un verdict Safari. **Aucun essai Playwright n'est ajouté** et aucun verdict WebKit n'est joué : il se fait sur le
  Mac, à l'assemblage.
- **Non vérifié** : l'iPad (hauteur de l'écran Observer, défilement de la carte des notes) ; le bouton du Tableau de
  notation n'a pas de capture.

### Journal des essais de casse

Première série (en cours de codage) : neuf mutations, huit attrapées. La neuvième (la règle du nom en B1) ne l'était pas :
elle touchait une branche morte, retirée depuis.

Seconde série, rejouée sur l'état final, contre le banc du lot et celui du lot A (58 essais) :

| Mutation | Résultat |
|----------|----------|
| Préfixe du pseudo-ensemble changé (`criteres:` → `crit:`) | 12 rouges |
| Porte offerte aussi en « Par standards » | 1 rouge |
| Mot « Notes écrites » changé | 1 rouge |
| Version du format reculée à 1.5 | 2 rouges |
| Mode « critères » jamais reconnu | 6 rouges |

## 7. Trouvailles, et leur issue

1. **Inscrire et continuer** — `porteursDeResultats` (`js/vue-simple.js`, vers la ligne 647) compte toute inscription d'un
   groupe sans regarder l'ensemble : une observation sur un critère marquerait l'étape « résultats » de la vue simple comme
   faite. C'est déjà vrai des observations de « Par standards ». Non touché ; à inscrire si Grégoire le vit.
2. **Commenter et oublier** — `js/pack-demo-10.js` est chargé à la demande : son jeton anti-cache dans `index.html` n'a pas
   bougé, la release le re-jetonne.

## 8. Ce qui attend Grégoire

- ~~Valider les textes B-T1 à B-T28~~ : validés en bloc le 15 déc. à 12 h 33 (Toronto).
- Dire si les suppositions 1, 3 et 6 tiennent.
- Rien d'autre : l'assemblage de la 1.277 reprendra la PR, avec le verdict WebKit sur le Mac.
