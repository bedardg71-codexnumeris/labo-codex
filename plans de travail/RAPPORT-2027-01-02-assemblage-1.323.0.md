# Rapport : verdict WebKit de la 1.323.0 — VERT

Écrit le 2 janv. 2027 (Toronto) par la session de Claude Code du Mac. Mandat : `plans de travail/MANDAT-2027-01-02-assemblage-1.323.0.md`.

**Sommet jugé : `b5044139e` (build 0102-0724). 40 demi-morceaux sur 40, 3 197 essais : 3 188 verts, 9 verts au second essai, 0 rouge, 96 sautés.** Code 0, jeton vert écrit dans `../labo-codex-1.323.0` (non versionné) ; il ne vaut que pour ce sommet.

**À lire avant la mise en ligne : § 4, un défaut déjà en ligne.** Rouvrir une copie non verrouillée peut changer sa note. La 1.323.0 ne l'aggrave pas et ne le corrige pas.

Rien n'est poussé sur `main` ni sur la branche d'assemblage, rien n'est fusionné ni mis en ligne.

## 1. Ouverture

| Mesure | Valeur |
|---|---|
| Redémarrage | 2 janv., 7 h 45 min 08 s |
| Secteur, mémoire libre | branché ; 89 % |
| Node, Playwright | 24.18.0 ; 1.66.1 |
| `origin/main` | `e712251b5` (1.322.0), ancêtre du sommet, inchangé au jugement |

État du verdict précédent rangé sous `pw-morceaux-1.322.0-cee8d402c`. Aucune demande du trousseau n'a bloqué un essai.

## 2. Avant le verdict

- **Vitest entier** : 18 190 verts sur 18 190 (1 280 fichiers).
- **Parcours 8, « 820 px »**, 20 fois sans reprise : 20 verts sur 20, contre 11 rouges sur 19 en 1.322.0. La sonde à 100 ms tient sur le Mac.
- **Bancs du codex** (question avant de remplacer, 1028, 1011, 1012, I bis, 1025, 1281) : 40 verts sur 40, au premier essai.

## 3. Verdict

De 8 h 03 à 11 h 14, un demi-morceau à la fois, sous `caffeinate`. Au premier plan, sauf le 9b, lancé en arrière-plan parce qu'il pouvait dépasser la limite de dix minutes de l'outil, sans autre essai à côté. Entre le 12a et le 12b, une pause pour le § 4.

| Demi | Fin | Durée | Verts / second essai / rouges / sautés | Mémoire libre |
|---|---|---|---|---|
| 1a | 8 h 05 | 184 s | 64 / 0 / 0 / 1 | 86 → 86 % |
| 1b | 8 h 12 | 406 s | 89 / 1 / 0 / 0 | 86 → 84 % |
| 2a | 8 h 14 | 130 s | 66 / 0 / 0 / 1 | 84 → 84 % |
| 2b | 8 h 22 | 472 s | 133 / 0 / 0 / 5 | 84 → 84 % |
| 3a | 8 h 24 | 118 s | 49 / 0 / 0 / 1 | 84 → 81 % |
| 3b | 8 h 27 | 178 s | 71 / 0 / 0 / 1 | 81 → 76 % |
| 4a | 8 h 31 | 227 s | 76 / 0 / 0 / 1 | 73 → 83 % |
| 4b | 8 h 35 | 230 s | 119 / 0 / 0 / 12 | 83 → 83 % |
| 5a | 8 h 39 | 238 s | 77 / 1 / 0 / 2 | 83 → 83 % |
| 5b | 8 h 42 | 173 s | 53 / 0 / 0 / 1 | 83 → 81 % |
| 6a | 8 h 48 | 337 s | 83 / 0 / 0 / 1 | 81 → 80 % |
| 6b | 8 h 52 | 247 s | 60 / 0 / 0 / 0 | 80 → 80 % |
| 7a | 8 h 59 | 409 s | 101 / 0 / 0 / 2 | 80 → 80 % |
| 7b | 9 h 05 | 374 s | 84 / 1 / 0 / 0 | 80 → 79 % |
| 8a | 9 h 09 | 211 s | 79 / 1 / 0 / 5 | 78 → 78 % |
| 8b | 9 h 14 | 308 s | 54 / 0 / 0 / 0 | 78 → 78 % |
| 9a | 9 h 19 | 310 s | 99 / 0 / 0 / 4 | 78 → 78 % |
| 9b | 9 h 29 | 571 s | 82 / 0 / 0 / 1 | 78 → 77 % |
| 10a | 9 h 35 | 341 s | 92 / 0 / 0 / 1 | 77 → 77 % |
| 10b | 9 h 43 | 500 s | 77 / 0 / 0 / 4 | 77 → 80 % |
| 11a | 9 h 47 | 210 s | 79 / 0 / 0 / 8 | 80 → 80 % |
| 11b | 9 h 54 | 439 s | 86 / 0 / 0 / 6 | 80 → 80 % |
| 12a | 9 h 59 | 288 s | 81 / 1 / 0 / 0 | 80 → 80 % |
| 12b | 10 h 10 | 303 s | 90 / 0 / 0 / 9 | 80 → 81 % |
| 13a | 10 h 14 | 255 s | 83 / 0 / 0 / 4 | 81 → 79 % |
| 13b | 10 h 18 | 227 s | 46 / 0 / 0 / 1 | 79 → 79 % |
| 14a | 10 h 22 | 219 s | 76 / 1 / 0 / 0 | 78 → 78 % |
| 14b | 10 h 28 | 391 s | 103 / 0 / 0 / 1 | 78 → 78 % |
| 15a | 10 h 33 | 253 s | 77 / 0 / 0 / 1 | 78 → 78 % |
| 15b | 10 h 35 | 170 s | 62 / 0 / 0 / 1 | 78 → 78 % |
| 16a | 10 h 41 | 324 s | 117 / 0 / 0 / 0 | 78 → 78 % |
| 16b | 10 h 44 | 197 s | 61 / 0 / 0 / 0 | 78 → 78 % |
| 17a | 10 h 47 | 181 s | 67 / 0 / 0 / 5 | 78 → 78 % |
| 17b | 10 h 49 | 113 s | 44 / 1 / 0 / 2 | 78 → 78 % |
| 18a | 10 h 53 | 241 s | 77 / 0 / 0 / 0 | 79 → 78 % |
| 18b | 10 h 56 | 177 s | 71 / 1 / 0 / 1 | 78 → 79 % |
| 19a | 11 h 01 | 263 s | 96 / 1 / 0 / 8 | 78 → 79 % |
| 19b | 11 h 03 | 156 s | 77 / 0 / 0 / 2 | 79 → 80 % |
| 20a | 11 h 10 | 374 s | 112 / 0 / 0 / 2 | 79 → 80 % |
| 20b | 11 h 13 | 216 s | 75 / 0 / 0 / 2 | 79 → 80 % |

### Les 9 verts au second essai

Sept échecs sont déjà relevés dans les verdicts passés, avec le même message :

- `exports-2026-12-01:58` (ligne 114), `comparaison-parcours-guide-2026-12-29:158` (177), `texte-troue-reperes-enonces:173` (196), `appreciation-enseignement-2026-12-24:65` (110) ;
- `bulle-sur-telephone-2026-11-09:400` (412 ; 1.320.0 et 1.321.0), `critere-algorithmique-palette:169` (228 ; 1.319.0 et 1.321.0), `carte-aide-materiel-2026-11-13:578` (`classe-de-banc.js:141` ; lignes 124 et 140 dans des versions antérieures du harnais).

Deux sont absents des verdicts gardés depuis la 1.303.0. Rejoués seuls, sans reprise :

| Essai | 1.323.0 | 1.322.0, en ligne |
|---|---|---|
| `t3-retirer-les-copies-du-demo:119` (ligne 130) | 1 rouge sur 20 | 3 rouges sur 70 |
| `palette-evaluation-compacte:304` (lignes 318, 320, 321) | 33 rouges sur 40 | 34 rouges sur 40 |

- `t3` : le banc attend le panneau, puis le relit ; entre les deux, le panneau a disparu. Cause du retrait non cherchée.
- `palette` : voir § 4. Un dérangement de l'ordre des événements, de quelques dizaines de millisecondes, suffit à le faire basculer. Pourquoi il est si fréquent joué seul aujourd'hui n'est pas établi.

## 4. Défaut ancien : rouvrir une copie peut changer sa note

**Mesuré**, sur la 1.322.0 et la 1.323.0, 2 fois sur 2 pour chaque ligne, même résultat. Grille fictive : quatre critères et un critère algorithmique (2 erreurs, 600 mots, niveau calculé E).

| Geste | Copie non verrouillée | Copie verrouillée |
|---|---|---|
| La personne choisit M à la main pour le critère algorithmique | note 80, M en base | note 80, M en base |
| Elle recharge la page et rouvre la copie, sans rien toucher | menu vidé, **note 82,33 et E écrits en base** en moins de 8 s | menu vidé à l'écran, base intacte (80, M) |

- **Cause, tracée** : à l'ouverture, `_restaurerDonneesAlgorithmiquesModif` (`js/evaluation.js:1662`) relance le calcul 100 ms plus tard ; `calculerNoteAlgorithmiqueSimple` (`js/evaluation-calcul.js:1076`) vide alors le niveau choisi à la main, et l'enregistrement automatique suit.
- **Ancien** : `js/evaluation.js` et `js/evaluation-calcul.js` sont identiques dans les deux versions. Date d'apparition non cherchée.
- **Portée** : un critère algorithmique, un niveau choisi à la main par-dessus le niveau calculé, des comptes d'erreurs et de mots enregistrés, une copie non verrouillée. La note peut monter ou descendre. Le mode avec catégories n'a pas été mesuré.
- **Le banc** choisit ses niveaux dans les 100 ms qui suivent l'ouverture : c'est ce qui le rend instable. Attendre la fin du calcul le rendrait stable, mais cacherait le défaut.
- **Source et stock** : des notes ont pu changer ainsi chez des personnes. Je n'ai lu aucune donnée réelle. Le niveau d'avant n'est plus dans l'évaluation une fois réécrite.

Ce n'est pas l'écart de note que le point (a) du mandat vise (un changement dû à la version) : les deux versions se comportent pareil.

## 5. Points d'attention du mandat

- **(a)** Aucun écart de note entre la 1.322.0 et la 1.323.0 dans les bancs. Le § 4 est commun aux deux.
- **(b)** Aucun banc arrêté par la question neuve ; aucun n'a montré la question en rouvrant son propre codex à jour, ni deux fois de suite.
- **(c)** Aucun banc ne montre une écriture après « Annuler ».
- **(d)** Aucun banc de parcours rouge. Clignotement d'un avis : aucun banc ne le signale ; pas regardé à l'œil.
- **(e)** Aucun écran `#ongletDejaOuvert` inattendu, aucune écriture refusée signalée par les bancs.
- `codex-de-depart-2026-11-20:51`, rouge dans le nuage : vert ici, au premier essai.

## 6. Pas vérifié

Le vrai Safari, l'iPad, la reprise de force d'un onglet endormi. Seul le WebKit d'essai a joué.
