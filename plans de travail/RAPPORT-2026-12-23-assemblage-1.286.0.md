# Rapport : assemblage de la 1.286.0 — ouverture, Vitest, balayage court WebKit

Écrit le 23 déc. 2026 à 8 h 56 (Toronto) par la session du Mac. Mandat : `plans de travail/MANDAT-2026-12-23-assemblage-1.286.0.md`, étapes 1 à 3. Le verdict (étape 4) commence après la poussée de ce rapport.

## En une ligne

Balayage court : 25 bancs sur 25, **aucun rouge, aucun second essai**. **Verdict suspendu à 9 h 36, à 6 demi-morceaux sur 40, mémoire libre sous la garde (§ 4)** : aucun rouge neuf jusque-là, aucun jeton.

## 1. Ouverture

- `node -v` : v24.18.0 ; `origin/main` = `080b6e4b0`, sommet = `3731ba95c` : conformes ; `main` est un ancêtre de la branche ;
- secteur ; Mac redémarré à 8 h 39 ; charge à 160 au premier relevé, sous 8 à 8 h 43 ; mémoire libre 89 % ;
- arbre `../labo-codex-1.286.0`, branche locale du même nom, `npm ci` fait.

## 2. Vitest

1 120 fichiers, **15 266 / 15 266**, 52 s.

## 3. Balayage court sous WebKit

25 bancs, un à un, au premier plan, sous `caffeinate -i` : **145 verts, 0 rouge, 0 au second essai, 8 sautés**, 8 minutes. Mémoire libre entre 74 et 86 %, 83 % à la fin.

- **Point (a), les notes** : `notes-demo-inchangees-1.286-lot-b` 1 sur 1 ; `depistage-542*` (2 bancs) 6 sur 6 ; `1195-grille-depistage-par-trimestre` 5 sur 5.
- **Point (b), l'effacement de fichiers** : `fichiers-restes-1077` 9 sur 9, `archivage-non-verrouillees` 4 sur 4.
- **Point (d)** : `e1-archiver-trimestre` 1 sur 1, `e2-emprunter-trimestre` 1 sur 1, `e3-renvoyer-trimestre` 2 sur 2.
- **Point (c)** : sans objet, aucun rouge à rejouer sur `main`.
- Les 8 sautés : un par banc `bibliotheque-deux-colonnes-*` (5) et 3 dans `parcours-7-lire-ta-classe`.

Ces bancs jouent le WebKit de Playwright sous macOS, pas le vrai Safari : les gestes de Grégoire listés au mandat restent à faire.

Relevés : `~/Library/Caches/labo-codex-verdict/assemblage-1.286.0/`.

## 4. Verdict complet (8 h 58 à 9 h 36) sur `cc817c996` : SUSPENDU à 6 demi-morceaux sur 40

**Pas de verdict, pas de jeton.** La mémoire libre est à 59 %, la garde à 60 % ; elle n'a pas été forcée.

| Demi-morceau | Durée | Mémoire libre | Compresseur (Mo) | Résultat |
|---|---|---|---|---|
| 1a | 196 s | 85 → 85 % | 822 → 852 | vert |
| 1b | 208 s | 85 → 85 % | 852 → 891 | vert |
| 2a | 348 s | 85 → 69 % | 890 → 3470 | 2 rouges, connus |
| 2b | 316 s | 69 → 67 % | 3446 → 3835 | vert |
| 3a | 224 s | 67 → 61 % | 3834 → 4630 | vert |
| 3b | 447 s | 60 → 60 % | 4629 → 4773 | vert |
| 4a | 485 s | 60 → 59 % | 4764 → 4879 | coupé à 8 minutes, sans rapport : à rejouer |

- **Les deux rouges de 2a** : `je-regarde-commentaires-2026-11-22`, « B · 1180 × 820 » et « B · 820 × 1180 », tous deux à `echecsConnus`. Aucun rouge sur une note, un niveau, un dépistage, une suppression ou un archivage.
- **Faits sur la mémoire.** La chute principale (16 points) a eu lieu pendant 2a. Une minute après l'arrêt, le compresseur n'avait rien rendu, aucun navigateur de Playwright ne restait, et aucun processus en vie n'expliquait ses 4,8 Go (le plus gros en tenait 145 Mo). Pression du noyau restée à 1, aucun fichier d'échange.
- **Même allure que le 22 déc. au soir** (1.285.0, § 6 de son rapport) : là aussi le Mac avait redémarré avant le balayage, et la mémoire était tombée pendant les premiers demi-morceaux. La cause n'est pas trouvée ; rien ne dit que la 1.286.0 y soit pour quelque chose, et je ne l'ai pas mesuré sur `main`.

### Pour reprendre

1. Redémarrage du Mac par Grégoire, puis charge sous 6.
2. Dans `../labo-codex-1.286.0`, **ne rien tirer ni commiter avant le jeton** : la branche locale reste à `cc817c996`, le sommet jugé. Le présent commit a été fait dans un arbre à part, au-dessus de ce sommet, et ne change que ce rapport.
3. `~/Library/Caches/labo-codex-verdict/assemblage-1.286.0/suite.sh` : il reprend à 4a et garde les 6 demi-morceaux déjà jugés. Si 4a est encore coupé, le jouer par `direct.sh 4 a`.
4. Après le jeton : avance rapide de la branche locale sur `origin`, puis le verdict au rapport.
