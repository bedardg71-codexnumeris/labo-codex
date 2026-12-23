# Rapport : assemblage de la 1.286.0 — ouverture, Vitest, balayage court WebKit

Écrit le 23 déc. 2026 à 8 h 56 (Toronto) par la session du Mac. Mandat : `plans de travail/MANDAT-2026-12-23-assemblage-1.286.0.md`, étapes 1 à 3. Le verdict (étape 4) commence après la poussée de ce rapport.

## En une ligne

Balayage court : 25 bancs sur 25, **aucun rouge, aucun second essai**. Verdict à venir (§ 4).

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
