# Contre-épreuve du plantage #1349 sur le Mac, 29 décembre 2026

Fait suite à `RAPPORT-2026-12-29-mesure-mac-essais-instables.md`. Rien n'a changé dans l'application, les essais ou la version de Playwright du dépôt.

## Résultat

**Avec l'outil actuel, 7 rouges sur 30. Avec la version récente, 0 rouge sur 30.** Les sept rouges sont le même plantage du processus de rendu de WebKit. Aucun rouge d'une autre nature. Le fichier entier, joué une fois avec la version récente : 10 verts, 0 rouge, 1 essai sauté (les captures).

Si le taux de l'outil actuel (7 sur 30) valait aussi pour la version récente, trente verts de suite arriveraient environ 3 fois sur 10 000. La comparaison directe des deux séries (test exact de Fisher, bilatéral) donne p = 0,011.

## Versions

| | Actuel | Récent |
|---|---|---|
| Playwright | 1.60.0 | 1.66.1 (installé sans l'enregistrer, arbre jetable) |
| WebKit de Playwright | révision 2287, version 26.4 | révision 2413, version 27.2 |
| Navigateur rangé dans | cache habituel, non modifié | dossier à part, supprimé après la mesure |

macOS 27.2.1 (26B131), Node v24.18.0, sur secteur. Les deux arbres : `origin/mesure/essais-instables-2026-12-29` (f72ad00f7).

Commande, depuis `tests/`, sous `caffeinate -i`, une à la fois :

```text
npx playwright test integration/bareme-3-evaluer.spec.js --project=webkit -g "invariant 1 · mêmes points" --retries=0 --workers=1 --trace off --repeat-each=10 --reporter=list
```

## Séries, dans l'ordre joué

| Outil | Série | Début | Fin | Verts | Rouges | Durée | Mémoire libre |
|---|---|---|---|---|---|---|---|
| actuel | 1 | 10:02:36 | 10:05:04 | 9 | 1 | 148 s | 81 % → 81 % |
| récent | 1 | 10:05:04 | 10:08:24 | 10 | 0 | 199 s | 81 % → 81 % |
| actuel | 2 | 10:08:30 | 10:10:58 | 7 | 3 | 147 s | 81 % → 81 % |
| récent | 2 | 10:10:58 | 10:14:15 | 10 | 0 | 196 s | 81 % → 81 % |
| actuel | 3 | 10:14:19 | 10:16:46 | 7 | 3 | 146 s | 81 % → 81 % |
| récent | 3 | 10:16:46 | 10:20:02 | 10 | 0 | 196 s | 81 % → 81 % |
| récent | fichier entier | 10:20:13 | 10:21:28 | 10 | 0 (1 sauté) | 75 s | 81 % → 81 % |

Un passage dure environ 14 s avec l'outil actuel et 19 s avec la version récente. Cause non cherchée.

## Les rouges

Message, identique les sept fois, toujours au **second** chargement (ligne 290 de l'essai, « sans barème »), jamais au premier (ligne 289) :

```text
Error: page.evaluate: Target page, context or browser has been closed [#1349 : page fermée = false ; processus de rendu tombé = true ; navigateur relié = true]
    at pdf (tests/integration/bareme-3-evaluer.spec.js:146:20)
    at releve (tests/integration/bareme-3-evaluer.spec.js:283:28)
    at tests/integration/bareme-3-evaluer.spec.js:290:18
```

macOS a écrit sept rapports de plantage, un par rouge : `EXC_BREAKPOINT`, `SIGTRAP`, WebKit 625.1.16+. Aucun texte d'assertion dans ces rapports. Aucun rapport de plantage pendant les séries de la version récente.

Dix premiers niveaux de chaque pile (paramètres retirés) :

**10:04:35** (68 niveaux en tout)

```text
0 WebCore  WebCore::SelectorChecker::matchHasPseudoClass + 1032
1 WebCore  WebCore::SelectorChecker::checkOne + 6568
2 WebCore  WebCore::SelectorChecker::matchRecursively + 68
3 WebCore  WebCore::SelectorChecker::matchRecursively + 1208
4 WebCore  WebCore::SelectorChecker::match + 236
5 WebCore  WebCore::Style::ElementRuleCollector::ruleMatches + 868
6 WebCore  WebCore::Style::ElementRuleCollector::collectMatchingRulesForListSlow + 808
7 WebCore  WebCore::Style::ElementRuleCollector::collectMatchingRules + 312
8 WebCore  WebCore::Style::ElementRuleCollector::collectMatchingRules + 80
9 WebCore  WebCore::Style::ElementRuleCollector::matchAllRules + 828
```

**10:08:46** (68 niveaux en tout)

```text
0 WebCore  WebCore::SelectorChecker::matchHasPseudoClass + 1032
1 WebCore  WebCore::SelectorChecker::checkOne + 6568
2 WebCore  WebCore::SelectorChecker::matchRecursively + 68
3 WebCore  WebCore::SelectorChecker::matchRecursively + 1208
4 WebCore  WebCore::SelectorChecker::match + 236
5 WebCore  WebCore::Style::ElementRuleCollector::ruleMatches + 868
6 WebCore  WebCore::Style::ElementRuleCollector::collectMatchingRulesForListSlow + 808
7 WebCore  WebCore::Style::ElementRuleCollector::collectMatchingRules + 312
8 WebCore  WebCore::Style::ElementRuleCollector::collectMatchingRules + 80
9 WebCore  WebCore::Style::ElementRuleCollector::matchAllRules + 828
```

**10:10:14** (73 niveaux en tout)

```text
0 WebCore  WebCore::SelectorChecker::matchHasPseudoClass + 1032
1 WebCore  WebCore::SelectorChecker::checkOne + 6568
2 WebCore  WebCore::SelectorChecker::matchRecursively + 68
3 WebCore  WebCore::SelectorChecker::checkOne + 1436
4 WebCore  WebCore::SelectorChecker::matchRecursively + 68
5 WebCore  WebCore::SelectorChecker::matchRecursively + 1208
6 WebCore  WebCore::SelectorChecker::matchRecursively + 2460
7 WebCore  WebCore::SelectorChecker::matchRecursively + 1720
8 WebCore  WebCore::SelectorChecker::matchRecursively + 1208
9 WebCore  WebCore::SelectorChecker::match + 236
```

**10:10:43** (71 niveaux en tout)

```text
0 WebCore  WebCore::SelectorChecker::matchHasPseudoClass + 1032
1 WebCore  WebCore::SelectorChecker::checkOne + 6568
2 WebCore  WebCore::SelectorChecker::matchRecursively + 68
3 WebCore  WebCore::SelectorChecker::checkOne + 1436
4 WebCore  WebCore::SelectorChecker::matchRecursively + 68
5 WebCore  WebCore::SelectorChecker::matchRecursively + 1208
6 WebCore  WebCore::SelectorChecker::matchRecursively + 2460
7 WebCore  WebCore::SelectorChecker::match + 236
8 WebCore  WebCore::Style::ElementRuleCollector::ruleMatches + 868
9 WebCore  WebCore::Style::ElementRuleCollector::collectMatchingRulesForListSlow + 808
```

**10:15:18** (68 niveaux en tout)

```text
0 WebCore  WebCore::SelectorChecker::matchHasPseudoClass + 1032
1 WebCore  WebCore::SelectorChecker::checkOne + 6568
2 WebCore  WebCore::SelectorChecker::matchRecursively + 68
3 WebCore  WebCore::SelectorChecker::matchRecursively + 1208
4 WebCore  WebCore::SelectorChecker::match + 236
5 WebCore  WebCore::Style::ElementRuleCollector::ruleMatches + 868
6 WebCore  WebCore::Style::ElementRuleCollector::collectMatchingRulesForListSlow + 808
7 WebCore  WebCore::Style::ElementRuleCollector::collectMatchingRules + 312
8 WebCore  WebCore::Style::ElementRuleCollector::collectMatchingRules + 80
9 WebCore  WebCore::Style::ElementRuleCollector::matchAllRules + 828
```

**10:15:47** (71 niveaux en tout)

```text
0 WebCore  WebCore::SelectorChecker::matchHasPseudoClass + 1032
1 WebCore  WebCore::SelectorChecker::checkOne + 6568
2 WebCore  WebCore::SelectorChecker::matchRecursively + 68
3 WebCore  WebCore::SelectorChecker::matchRecursively + 1208
4 WebCore  WebCore::SelectorChecker::matchRecursively + 2460
5 WebCore  WebCore::SelectorChecker::matchRecursively + 1720
6 WebCore  WebCore::SelectorChecker::matchRecursively + 1208
7 WebCore  WebCore::SelectorChecker::match + 236
8 WebCore  WebCore::Style::ElementRuleCollector::ruleMatches + 868
9 WebCore  WebCore::Style::ElementRuleCollector::collectMatchingRulesForListSlow + 808
```

**10:16:31** (68 niveaux en tout)

```text
0 WebCore  WebCore::SelectorChecker::matchHasPseudoClass + 1032
1 WebCore  WebCore::SelectorChecker::checkOne + 6568
2 WebCore  WebCore::SelectorChecker::matchRecursively + 68
3 WebCore  WebCore::SelectorChecker::matchRecursively + 1208
4 WebCore  WebCore::SelectorChecker::match + 236
5 WebCore  WebCore::Style::ElementRuleCollector::ruleMatches + 868
6 WebCore  WebCore::Style::ElementRuleCollector::collectMatchingRulesForListSlow + 808
7 WebCore  WebCore::Style::ElementRuleCollector::collectMatchingRules + 312
8 WebCore  WebCore::Style::ElementRuleCollector::collectMatchingRules + 80
9 WebCore  WebCore::Style::ElementRuleCollector::matchAllRules + 828
```

## Établi

- L'outil actuel plante, la version récente n'a pas planté en 30 passages, ni dans le fichier entier.
- Les sept piles s'arrêtent au même endroit : `SelectorChecker::matchHasPseudoClass` + 1032, soit l'évaluation d'une règle `:has()`.
- Les sept passent par `SelectFallbackButtonElement::resolveCustomStyle` (le bouton interne d'une liste déroulante), pendant le calcul de style que déclenche un `document.close()` appelé par le code de la page.
- Le chemin des sélecteurs diffère d'un plantage à l'autre : quatre chemins différents en sept plantages.

## Inféré

- Le défaut est dans le WebKit de Playwright 1.60, et il est corrigé dans une version plus récente. L'hypothèse du mandat (défaut de WebKit, bugs 314205 et 315197) est compatible avec cette mesure, mais la mesure ne désigne pas le correctif : beaucoup d'autres choses ont changé entre les deux révisions, et je n'ai pas consulté ces bugs.
- Les chemins différents suggèrent que ce n'est pas une seule de nos règles `:has()` qui est en cause.

## Limites

- Un seul Mac, un seul essai répété. Trente verts bornent le taux de la version récente à moins de 10 % environ (confiance de 95 %) ; ils ne prouvent pas zéro.
- Rien n'a été mesuré dans Safari, ni sur Mac ni sur iPad. Un Safari construit sur un WebKit qui porte ce défaut pourrait planter aussi ; ce n'est pas vérifié.
- Le reste de la suite n'a pas été joué avec la version récente : rien ne dit ce qu'un changement de version ferait aux autres essais.
