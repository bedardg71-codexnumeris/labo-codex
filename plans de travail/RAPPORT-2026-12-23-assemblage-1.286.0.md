# Rapport : assemblage de la 1.286.0 — ouverture, Vitest, balayage court WebKit

Écrit le 23 déc. 2026 à 8 h 56 (Toronto) par la session du Mac. Mandat : `plans de travail/MANDAT-2026-12-23-assemblage-1.286.0.md`, étapes 1 à 3. Le verdict (étape 4) commence après la poussée de ce rapport.

## En une ligne

**Verdict WebKit VERT (23 déc. 2026, 12 h 14) : jeton code 0 sur `cc817c996`, 22 rouges tous à la base, aucun neuf (§ 5).** Balayage court : 25 bancs sur 25, aucun rouge.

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

## 5. Reprise et fin du verdict (9 h 44 à 12 h 14) sur `cc817c996` : VERT, aucun rouge neuf

**Jeton `cc817c996`, code 0.** 2 382 essais en 20 morceaux joués par demies (40 passages, un à la fois, au premier plan) : **2 334 verts, 26 au second essai, 22 rouges, tous à la base (21 à `echecsConnus`, 1 à `echecsIntermittents`), 0 neuf**, 68 sautés, aucun banc non joué. Aucun rouge neuf, donc aucun sur une note, un niveau, un dépistage (point a), une suppression ou un archivage de trimestre (point b).

### Déroulement

- Mac redémarré par Grégoire à 9 h 39, charge sous 6 à 9 h 44, reprise à 4a, les 6 demi-morceaux du § 4 gardés, même sommet. `origin/main` toujours à `080b6e4b0` à la fin.
- **Mémoire libre entre 83 et 89 %** du début à la fin : la chute du § 4 ne s'est pas reproduite. Sa cause reste inconnue.
- **Deux passages coupés à 8 minutes** par le chien de garde, sans rapport : 4b, rejoué par la commande directe (480 s, vert), et 5b, rejoué par `pas.sh` (292 s, vert).

### Point (e), les instables signalés au mandat

Un seul des essais nommés est rouge au verdict : `palette-evaluation-compacte` « jamais deux », avec son voisin « la bulle d'aide générale du nom ». Les deux sont déjà à la base (#1336, #1356). Mesuré après le jeton, cinq fois de chaque côté, sans reprise :

| Essai | assemblage (`cc817c996`) | `origin/main` (`080b6e4b0`) |
|---|---|---|
| « … jamais deux » | 5 rouges sur 5 | 5 sur 5 |
| « la bulle d'aide générale du nom » | 4 sur 5 | 5 sur 5 |
| « la bulle ne dépend pas de la préférence des aides » (vert au verdict) | 0 sur 5 | 1 sur 5 |

Même rouge des deux côtés : les lots n'y sont pour rien. **Aucune inscription à la base, aucune délégation (règle 18).** `parcours-2-ma-classe` est revenu au second essai, sur un autre essai que ceux du mandat (« la porte de l'accueil commence… »).

### Les essais au second essai, et les connus passés au vert

- **26 essais verts au second essai.** Ils ne bloquent pas le verdict et n'ont pas été rejoués sur `main` : je ne sais pas s'ils y sont aussi instables. Liste complète dans `jugement.txt`. `entree-demo` en fait 4, comme au verdict de la 1.285.0.
- **4 rouges connus passés au vert**, les mêmes qu'au verdict de la 1.285.0 : `carte-aide-materiel` I1 (1180 × 820), `demo-deja-ouverte-troisieme-groupe` (deux formats), `nous-faisons-evaluer` « Partir d'un modèle » (1180 × 820). Laissés à la base.

### Après le jeton

Les commits au-dessus de `cc817c996` ne changent que ce rapport. Rien n'est poussé sur `main`, aucune demande de fusion n'est touchée ; la mise en ligne se fait depuis le nuage. Restent en place : l'arbre `../labo-codex-1.286.0` et l'arbre témoin `../labo-codex-1.286.0-temoin-main` (détaché sur `080b6e4b0`, `node_modules` en lien), à retirer après la mise en ligne.

La liste privée des identités est absente de ce Mac (`~/.config/labo-codex/identites-reelles.txt`) : la barrière des commits ne compare pas les noms. Ce rapport ne porte aucun nom d'élève.
