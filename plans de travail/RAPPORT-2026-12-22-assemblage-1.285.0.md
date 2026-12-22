# Rapport : assemblage de la 1.285.0 — ouverture, Vitest, balayage court WebKit

Écrit le 22 déc. 2026 à 18 h 30 (Toronto) par la session du Mac. Mandat : `plans de travail/MANDAT-2026-12-22-assemblage-1.285.0.md`, étapes 1 à 3. Le verdict (étape 4) commence après la poussée de ce rapport.

## En une ligne

Balayage court : 22 bancs sur 22, **aucun rouge neuf** ; un rouge connu, un essai instable qui l'est autant sur `main`.

## 1. Ouverture

- `node -v` : v24.18.0 ; `origin/main` = `cbc838bf6`, sommet = `79a6ecc02` : conformes ; `main` est un ancêtre de la branche ;
- secteur ; Mac redémarré à 18 h 10 ; charge à 160 à 18 h 11, sous 8 à 18 h 14 ; mémoire libre 89 % ;
- arbre `../labo-codex-1.285.0`, branche locale du même nom, `npm ci` fait.

## 2. Vitest

1 117 fichiers, **15 201 / 15 201**, 52 s.

## 3. Balayage court sous WebKit

22 bancs, un à un, au premier plan : **139 verts, 1 rouge, 1 vert au second essai, 8 sautés**, 9 minutes. Mémoire libre entre 84 et 87 %.

- **Point (a), le calcul « Par standards »** : `par-standards-*` (3 bancs, 17 essais), `standards-sans-portfolio-*` (5 bancs, 11 essais), `sentinelle-717`, `modele-par-standards` et `comparateur-par-standards` verts du premier coup. Aucun rouge sur une note, un niveau retenu ou une cible.
- **Point (b), `releve-par-cible`** : 3 sur 3, dans le WebKit de Playwright sous macOS. Ce n'est pas le vrai Safari : l'allure du PDF et le rangement du .zip restent aux gestes de Grégoire.
- `persist-en-attente-ne-retient-rien` : 2 sur 2 ; `echelle-description-niveau-1362` : 1 sur 1.
- **Le rouge** : le pied de page d'`accueil-epure`, à `echecsConnus` (#1354).

### L'essai instable : `demo-par-standards-2026-11-22`, « B · 1180 × 820 »

Rouge à l'essai, vert à la reprise ; absent de la base. Il échoue dans la préparation commune (`harness/deux-temps-de-banc.js:156`) : le cours que le banc vient de créer n'est pas enregistré après 5 s. Rejoué seul, dix fois de chaque côté, sans reprise :

| Arbre | Rouges |
|---|---|
| assemblage (`79a6ecc02`) | 1 sur 10 |
| `origin/main` (`cbc838bf6`) | 2 sur 10 |

Même ligne, même échec des deux côtés : instable déjà sur `main`, aucune note en cause. Je ne l'ai pas inscrit à la base : vert à la reprise, il ne bloque pas, et le commit à juger ne porte que ce rapport en plus. La cause n'est pas cherchée.

## État laissé

- Branche d'assemblage : `79a6ecc02` + ce rapport. Aucun fichier servi ni banc modifié.
- Relevés : `~/Library/Caches/labo-codex-verdict/assemblage-1.285.0/`.
- Arbre témoin `../labo-codex-1.285.0-temoin-main` (détaché sur `cbc838bf6`, `node_modules` en lien), à retirer après l'assemblage.
