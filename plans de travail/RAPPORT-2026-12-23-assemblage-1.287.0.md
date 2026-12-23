# Rapport : assemblage de la 1.287.0 — ouverture, Vitest, balayage court WebKit

Écrit le 23 déc. 2026 à 16 h 05 (Toronto) par la session du Mac. Mandat : `plans de travail/MANDAT-2026-12-23-assemblage-1.287.0.md`, étapes 1 à 3. Le verdict (étape 4) commence après la poussée de ce rapport.

## En une ligne

Balayage court : 24 bancs sur 24, **2 rouges, tous deux à la base** (`je-regarde-lire-ta-classe`, essai B, famille A), 1 essai vert au second passage déjà vu avant ce lot. Aucun rouge sur une note, un niveau ou un dépistage. Verdict : à venir (§ 4).

## 1. Ouverture

- `node -v` : v24.18.0 ; `origin/main` = `31e955eb9`, sommet = `03e650636` : conformes ; `main` est un ancêtre de la branche ;
- les deux arbres de la 1.286 retirés par `git worktree remove`, sans refus ;
- secteur ; Mac redémarré vers 15 h 38 ; charge à 183 au premier relevé, sous 8 à 15 h 42 ; mémoire libre 90 % ;
- arbre `../labo-codex-1.287.0`, branche locale du même nom, `npm ci` fait ;
- l'état du verdict de la 1.286 (`pw-morceaux`) est mis de côté sous `pw-morceaux-1.286.0-cc817c996`, pas effacé.

## 2. Vitest

1 128 fichiers, **15 393 / 15 393**, 56 s.

## 3. Balayage court sous WebKit (15 h 47 à 16 h 01)

24 bancs (les 23 noms du mandat ; `depistage-542*` en compte deux), un à un, sous `caffeinate -i` : **153 verts, 2 rouges, 1 au second essai, 27 sautés**, 12 minutes.

- **Point (a), les notes** : `notes-demo-inchangees-1.286-lot-b` 1 sur 1 ; `reprise-retiree-verrou-originale-1064` 6 sur 6 ; `depistage-542*` 6 sur 6 ; `solo-suit-le-reglage-1117` 3 sur 3. Aucun rouge.
- **Point (b), le Stylo** : `annotation-epaisseur-trait-pose-1375` 2 sur 2, `annotation-trait-net-et-lisse` 4 sur 4, `annotation-mots-au-stylo-1377` 9 sur 9. Mémoire libre 85 % avant, 84 % après ; aucune page fermée, aucun plantage.
- **Point (c), la Modélisation** : `navigation-animation-rythme-1237` 5 sur 5 (4 sautés : les captures, sans `CAPTURES_1237`). **Écart avec le mandat** : sur le Mac aussi, le WebKit du banc ne range pas de Blob en base depuis `file://` (annotation du banc : « document ouvert : non », relue en rejouant l'essai seul). La branche « vrai document » de ce banc n'a donc jamais joué sous WebKit, ni sous Linux ni ici. `modelisation-annoter-le-document-1380`, qui garde le fichier en mémoire, est vert aux deux finesses (2 sur 2). Le geste de Grégoire (ouvrir un document dans la Modélisation et écrire dessus, dans Safari) reste la seule preuve du rangement réel.
- **Point (d)** : `je-regarde-lire-ta-classe-2026-11-22`, essai B, rouge aux deux tailles (1180 × 820 et 820 × 1180), les deux inscrits à `echecsConnus` (famille A). L'essai A est vert.
- **Point (e)** : aucun rouge hors de la base, donc rien à rejouer sur `main`. Un essai vert au second passage, hors base : `tableau-de-notation-1`, « un titre de colonne ne se tronque jamais » à 820 px (`boundingBox()` rend `null` au premier essai : une course du banc). Déjà vu au balayage de la 1.281.0 (rapport du 20 déc.) et à celui de la 1.284.0 : il ne vient pas de ce lot.
- Mémoire : `je-regarde-lire-ta-classe` l'a fait passer de 82 à 64 % (56 % au creux, lu juste après) ; elle est remontée à 65 % puis 68 %. Garde à 60 %, jamais forcée.
- Les autres sautés : `tableau-de-notation-1` (10), `pages-sans-doublons` (5), `pages-sans-emboitement` (4), `parcours-7-lire-ta-classe` (3), `en-tete-epure` (1).

Écart de méthode : le premier appel du balayage a dépassé dix minutes et l'outil l'a passé en arrière-plan pendant le banc `je-regarde-lire-ta-classe` ; rien d'autre n'a tourné en même temps, et les appels suivants ont été raccourcis.

Ces bancs jouent le WebKit de Playwright sous macOS, pas le vrai Safari : les gestes de Grégoire listés au mandat restent à faire.

Relevés : `~/Library/Caches/labo-codex-verdict/assemblage-1.287.0/`.

## 4. Verdict complet (16 h 03 à 16 h 10) sur `8f95f0335` : SUSPENDU à 1 demi-morceau sur 40

**Pas de verdict, pas de jeton.** La mémoire libre est à 55 %, la garde à 60 % ; elle n'a pas été forcée. Un second redémarrage du Mac est attendu.

| Demi-morceau | Durée | Mémoire libre | Compresseur (Mo) | Résultat |
|---|---|---|---|---|
| 1a | 425 s | 68 → 55 % | 3 372 → 5 456 | 44 verts, 2 rouges connus, 1 au second essai |

- Les 2 rouges de 1a : `nous-faisons-recevoir-2026-11-19`, « voie des fichiers », aux deux tailles : inscrits à `echecsConnus`.
- Le second essai de 1a, hors base : `exports-2026-12-01`, essai A (`window.__liberer is not a function` au premier passage). Déjà vu aux verdicts de la 1.283.0 (12b) et de la 1.284.0 (6b) : il ne vient pas de ce lot.
- La mémoire n'est pas remontée en trois minutes de relevé (55 % de 16 h 10 à 16 h 13 ; 54 Go rangés au compresseur, qui en occupe 5,4). Le balayage en avait déjà laissé 28 Go (banc `je-regarde-lire-ta-classe`).
- Le sommet jugé reste `8f95f0335` ; ce paragraphe est poussé depuis un arbre à part (`../labo-codex-1.287.0-rapport`). La reprise garde 1a et joue les 39 demi-morceaux restants.
- Pour la prochaine fois : jouer le verdict tout de suite après le redémarrage, le balayage court ayant mangé 17 points avant même le premier demi-morceau.
