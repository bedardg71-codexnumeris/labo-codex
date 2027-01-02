# Rapport : verdict WebKit de la 1.324.0 — 1 rouge, présent aussi en 1.323.0

Écrit le 2 janv. 2027 (Toronto) par la session de Claude Code du Mac. Mandat : `plans de travail/MANDAT-2027-01-02-assemblage-1.324.0.md`.

**Sommet jugé : `7c1eb1f50` (build 0102-1216). 40 demi-morceaux sur 40, 3 204 essais : 3 196 verts, 7 verts au second essai, 1 rouge, 96 sautés.** L'outil rend le code 1 : le jeton écrit dans `../labo-codex-1.324.0` (non versionné) est ROUGE. Aucun verdict vert n'est écrit.

**Le rouge n'est pas propre à la 1.324.0** : rejoué seul 13 fois sur chaque version, il rougit 6 fois ici et 5 fois sur la 1.323.0 en ligne, pour les deux mêmes instructions et les mêmes valeurs (§ 4). Il n'est plus à la base des rouges connus : il en est sorti le 1er janvier.

Aucun écart de note, aucun niveau vidé à la réouverture. Rien n'est poussé sur `main` ni sur la branche d'assemblage, rien n'est fusionné ni mis en ligne.

## 1. Ouverture

| Mesure | Valeur |
|---|---|
| Redémarrage | 2 janv., 12 h 23 min 10 s |
| Secteur, mémoire libre | branché ; 88 % |
| Node, Playwright | 24.18.0 ; 1.66.1 |
| `origin/main` | `dafb7e900` (1.323.0), ancêtre du sommet, inchangé après le jugement |

État du verdict précédent rangé sous `pw-morceaux-1.323.0-b5044139e`. Aucun blocage du trousseau vu.

## 2. Avant le verdict

- **Vitest entier** : 18 209 verts sur 18 209 (1 281 fichiers).
- **`palette-evaluation-compacte:304`**, 20 fois sans reprise : 20 verts, 0 rouge, contre 33 rouges sur 40 en 1.323.0. Joué avant la liste courte, pas après : la garde de charge avait refusé le premier départ de la liste.
- **Liste courte** (8 bancs) : 52 verts, 1 vert au second essai, 0 rouge, 4 sautés. L'essai repris est `parcours-fleches-2026-11-10:315` (§ 5).

## 3. Verdict

De 12 h 38 à 15 h 50, un demi-morceau à la fois, sous `caffeinate`. Au premier plan, sauf le 9b et le 11b, lancés en arrière-plan parce qu'ils pouvaient dépasser la limite de dix minutes de l'outil, sans autre essai à côté. Entre le 14b et le 15a, une pause de cinq minutes pour rejouer le rouge. Garde de mémoire jamais forcée.

| Demi | Fin | Durée | Verts / second essai / rouges / sautés | Mémoire libre |
|---|---|---|---|---|
| 1a | 12 h 42 | 260 s | 80 / 0 / 0 / 1 | 83 → 83 % |
| 1b | 12 h 50 | 487 s | 109 / 1 / 0 / 1 | 83 → 83 % |
| 2a | 12 h 52 | 114 s | 58 / 0 / 0 / 1 | 85 → 84 % |
| 2b | 12 h 55 | 155 s | 67 / 0 / 0 / 5 | 84 → 85 % |
| 3a | 12 h 57 | 139 s | 56 / 0 / 0 / 1 | 85 → 84 % |
| 3b | 13 h 05 | 468 s | 138 / 0 / 0 / 1 | 85 → 85 % |
| 4a | 13 h 09 | 223 s | 72 / 0 / 0 / 1 | 85 → 85 % |
| 4b | 13 h 13 | 267 s | 109 / 0 / 0 / 2 | 85 → 85 % |
| 5a | 13 h 17 | 241 s | 83 / 0 / 0 / 2 | 85 → 85 % |
| 5b | 13 h 21 | 190 s | 66 / 0 / 0 / 11 | 85 → 85 % |
| 6a | 13 h 26 | 304 s | 76 / 0 / 0 / 1 | 85 → 85 % |
| 6b | 13 h 30 | 257 s | 62 / 0 / 0 / 0 | 85 → 84 % |
| 7a | 13 h 37 | 392 s | 96 / 0 / 0 / 2 | 85 → 83 % |
| 7b | 13 h 43 | 359 s | 85 / 2 / 0 / 0 | 84 → 85 % |
| 8a | 13 h 46 | 190 s | 68 / 1 / 0 / 5 | 85 → 85 % |
| 8b | 13 h 50 | 221 s | 51 / 0 / 0 / 0 | 85 → 85 % |
| 9a | 13 h 54 | 278 s | 86 / 0 / 0 / 4 | 84 → 84 % |
| 9b | 14 h 04 | 584 s | 73 / 0 / 0 / 1 | 84 → 84 % |
| 10a | 14 h 10 | 320 s | 110 / 0 / 0 / 1 | 84 → 84 % |
| 10b | 14 h 15 | 337 s | 65 / 0 / 0 / 4 | 84 → 84 % |
| 11a | 14 h 19 | 244 s | 73 / 0 / 0 / 0 | 84 → 84 % |
| 11b | 14 h 30 | 619 s | 93 / 0 / 0 / 6 | 84 → 84 % |
| 12a | 14 h 36 | 369 s | 95 / 0 / 0 / 8 | 84 → 84 % |
| 12b | 14 h 41 | 322 s | 89 / 0 / 0 / 5 | 83 → 84 % |
| 13a | 14 h 45 | 190 s | 72 / 0 / 0 / 4 | 84 → 83 % |
| 13b | 14 h 50 | 310 s | 64 / 1 / 0 / 5 | 84 → 83 % |
| 14a | 14 h 54 | 246 s | 71 / 0 / 0 / 0 | 83 → 83 % |
| 14b | 15 h 01 | 418 s | 86 / 0 / 1 / 0 | 83 → 83 % |
| 15a | 15 h 10 | 247 s | 81 / 0 / 0 / 0 | 82 → 81 % |
| 15b | 15 h 13 | 142 s | 71 / 0 / 0 / 2 | 81 → 81 % |
| 16a | 15 h 17 | 268 s | 97 / 0 / 0 / 1 | 81 → 81 % |
| 16b | 15 h 21 | 241 s | 72 / 0 / 0 / 0 | 81 → 81 % |
| 17a | 15 h 26 | 274 s | 96 / 0 / 0 / 1 | 81 → 82 % |
| 17b | 15 h 28 | 136 s | 47 / 1 / 0 / 2 | 81 → 82 % |
| 18a | 15 h 33 | 263 s | 79 / 0 / 0 / 4 | 82 → 82 % |
| 18b | 15 h 36 | 177 s | 65 / 0 / 0 / 1 | 83 → 84 % |
| 19a | 15 h 39 | 228 s | 79 / 0 / 0 / 6 | 83 → 83 % |
| 19b | 15 h 41 | 125 s | 60 / 1 / 0 / 2 | 83 → 83 % |
| 20a | 15 h 47 | 335 s | 112 / 0 / 0 / 3 | 84 → 83 % |
| 20b | 15 h 50 | 182 s | 84 / 0 / 0 / 2 | 79 → 82 % |

### Les 7 verts au second essai

Tous déjà relevés dans des verdicts passés, avec le même message :

- `exports-2026-12-01:58` (ligne 114), `comparaison-parcours-guide-2026-12-29:158` (177), `texte-troue-reperes-enonces:173` (196), `critere-algorithmique-palette:169` (228) : vus en 1.323.0 ;
- `carte-aide-materiel-2026-11-13:578`, aux deux formats (`classe-de-banc.js:141`) : vu en 1.323.0 ;
- `je-regarde-lire-ta-classe-2026-11-22:62`, 1180 × 820 (`deux-temps-de-banc.js:91`, « 9 sur 10 » au lieu de « 10 sur 10 ») : même message de la 1.303.0 à la 1.317.0, aux lignes 88 et 89 du même fichier.

## 4. Le rouge : `je-regarde-recevoir-2026-11-17:106`, B · 820 × 1180 (14b)

Rouge aux deux essais, pour deux instructions différentes :

- premier essai, `deux-temps-de-banc.js:91` : la bulle reste à « 9 sur 10 » au lieu de « 10 sur 10 » pendant 10 s ;
- second essai, `releve-bulle.js:218`, étape 4 « Importe-les » : la bulle couvre 239 022, alors que le moindre recouvrement possible est 205 723. C'est la seule erreur de cet essai, qui va jusqu'au bout.

Rejoué seul, sans reprise (3 passages, puis 10, par version) :

| Instruction | 1.324.0 | 1.323.0, en ligne |
|---|---|---|
| `releve-bulle.js:218` (239 022 contre 205 723) | 5 sur 13 | 3 sur 13 |
| `deux-temps-de-banc.js:91` (« 9 sur 10 ») | 1 sur 13 | 2 sur 13 |
| Total des rouges | 6 sur 13 | 5 sur 13 |

- **Antécédents** : la première instruction du tableau est le rouge relevé par le rapport de la 1.318.0, aux mêmes valeurs ; la seconde est relevée par ceux de la 1.319.0 et de la 1.320.0, au format 1180 × 820.
- **Base** : l'essai est sorti de `scripts/playwright-baseline.json` le 1er janv. 2027, parce qu'il était vert au verdict de la 1.319.0. Il est donc intermittent, pas réparé.
- **Cause** : non établie, pour aucune des deux instructions.

## 5. `parcours-fleches-2026-11-10:315`, la poignée de la bulle

Vert au verdict (12b), instable seul, à la même instruction (ligne 346) sur les deux versions :

| Forme | 1.324.0 | 1.323.0 |
|---|---|---|
| Déplacement de −140, −245 au lieu de −150, −220 | 37 sur 60 | 44 sur 90 |
| La bulle n'a pas bougé (0, 0) | 4 sur 60 | 5 sur 90 |
| Total des rouges | 41 sur 60 | 49 sur 90 |

Les deux formes existent en 1.323.0. La fréquence est un peu plus haute ici (68 % contre 54 %) ; ces passages varient trop d'une série à l'autre (de 40 à 64 % sur la seule 1.323.0) pour en conclure quelque chose. Cause non cherchée.

## 6. Points d'attention du mandat

- **(a), (f)** Aucun écart de note. Les deux essais neufs de `palette-evaluation-compacte` sont verts : à la réouverture, le menu garde M et la note reste 80, à l'écran et en base ; saisir un autre nombre d'erreurs rend la main au calcul.
- **(b)** `parcours-niveau-suivant-2027-01-01` est vert, dans la liste courte et au verdict (15b).
- **(c)** Aucun banc rouge à cause du sixième parcours.
- **(d)** Aucun banc ne montre une bulle qui saute sous le zoom ; il n'y est que simulé.
- **(e)** Aucun banc rouge à cause de la question avant de remplacer un codex, ni d'un avis sur une bulle.
- `t3-retirer-les-copies-du-demo:119` : vert au premier essai.

## 7. À trancher

Le mandat dit qu'un rouge aux deux essais, hors base, interdit un verdict vert ; il dit aussi qu'un rouge relevé par un rapport passé pour la même instruction est connu. La règle 18, cas 1, permet d'inscrire aux intermittentes un rouge aussi fréquent sur `main`. Je n'ai rien inscrit : la base n'est pas modifiée, et la mise en ligne reste à décider par le fil d'assemblage et Grégoire.

## 8. Pas vérifié

Le vrai Safari, l'iPad, le vrai pincement. Seul le WebKit d'essai a joué.
