# Rapport : assemblage de la 1.285.0 — ouverture, Vitest, balayage court WebKit

Écrit le 22 déc. 2026 à 18 h 30 (Toronto) par la session du Mac. Mandat : `plans de travail/MANDAT-2026-12-22-assemblage-1.285.0.md`, étapes 1 à 3. Le verdict (étape 4) commence après la poussée de ce rapport.

## En une ligne

**Verdict WebKit VERT (23 déc. 2026, 6 h 05) : jeton code 0 sur `278d304d1`, 21 rouges tous connus, aucun neuf (§ 6).**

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

- Branche d'assemblage : `79a6ecc02` + ce rapport, deux entrées à `echecsIntermittents` et les fiches #1364 et #1365. Aucun fichier servi ni banc modifié.
- Relevés : `~/Library/Caches/labo-codex-verdict/assemblage-1.285.0/`.
- Arbre témoin `../labo-codex-1.285.0-temoin-main` (détaché sur `cbc838bf6`, `node_modules` en lien), à retirer après l'assemblage.

## 4. Premier verdict complet (18 h 30 à 21 h 11) sur `9aae9c465` : ROUGE, un seul rouge neuf

2 352 essais en 20 morceaux joués par demies (40 passages, un à la fois, au premier plan) : 2 306 verts, 24 au second essai, **22 rouges, dont 21 connus**, 68 sautés, aucun banc non joué. Aucun passage coupé. Mémoire libre entre 83 et 86 % jusqu'à 20a, 78 % au dernier. Jeton `9aae9c465`, code 1. **Aucun rouge sur une note, un niveau retenu ou une cible.** `parcours-5-monter-ton-cours` (point d) : aucun rouge.

Le rouge neuf, demi-morceau 20a, à l'essai et à la reprise : `cours-depuis-un-devis` › « une fiche existante : le lien ouvre son devis… », ligne 207 (`#materiel-devis` reste caché après le clic).

### Délégation, règle 18, point 1

Banc seul, sans reprise, même ligne à chaque rouge :

| Arbre | Rouges |
|---|---|
| assemblage (`9aae9c465`) | 6 sur 20 |
| `origin/main` (`cbc838bf6`) | 7 sur 20 |

Taux comparables ; les lots ne touchent ni le banc, ni `js/cours-devis.js`, ni `js/materiel-devis.js` ; aucun sens fixé par Grégoire en jeu. Le même essai était vert au second essai seulement aux verdicts de la 1.274.0 et de la 1.280.1. Il entre aux intermittentes de la base (`_note20261222b`), fiche **#1364**. **Ce que je ne sais pas** : si une personne peut vivre ce clic sans effet ; la fiche le demande.

`demo-par-standards` (§ 3) est revenu au second essai à 820 × 1180, encore dans la préparation (`deux-temps-de-banc.js:163`).

La base change le sommet, et l'outil refuse de rejuger un autre commit : **le verdict repart de zéro** (précédent : 1.270.0, T7). Suite au § 5.

## 5. Deuxième verdict (21 h 13 à 21 h 49) sur `31d5bd904` : arrêté à 8 demi-morceaux sur 40, un rouge neuf

Demi-morceau 4b, à l'essai et à la reprise : `critere-algorithmique-calculs-4c` › « le poser dans la phrase du décompte… », le banc que le mandat de la 1.284.0 signalait (point e). Vert au premier verdict (§ 4). Aucun autre rouge neuf dans ces 8 demi-morceaux.

### Délégation, règle 18, point 1

Banc seul, sans reprise, séries alternées (10, 30, 30, 80) :

| Arbre | Rouges | Ligne 187 | Ligne 200 |
|---|---|---|---|
| assemblage | 8 sur 150 | 6 | 2 |
| `origin/main` (`cbc838bf6`) | 4 sur 150 | 4 | 0 |

- **Faits.** Rouge aussi sur `main`. L'écart entre 8 et 4 est de l'ordre du hasard à cette taille. La forme de la ligne 200 n'a paru que sur l'assemblage, deux fois sur 150 (et une au verdict).
- **Lecture du code.** Ligne 200, le banc attend l'écriture en base, puis lit l'écran une seule fois ; `changerSelonTableCasHandler` (`js/grilles.js`) écrit, puis redessine. Le banc peut donc lire l'ancien dessin. `js/grilles.js` et `js/tables-cas-algo.js` sont identiques à ceux de `main`.
- **Inférence.** Une course du banc, déjà possible sur `main`, pas un effet des lots. Aucun calcul « Par standards » en jeu.

L'essai entre aux intermittentes (`_note20261222c`), fiche **#1365**. Banc non retouché. Le verdict repart de zéro : suite au § 6.

## 6. Troisième verdict (22 au 23 déc.) sur `278d304d1` : VERT, aucun rouge neuf

**Jeton `278d304d1`, code 0.** 2 352 essais en 20 morceaux joués par demies (40 passages, un à la fois, au premier plan) : **2 308 verts, 23 au second essai, 21 rouges, tous à `echecsConnus`, 0 neuf**, 68 sautés, aucun banc non joué. Aucun rouge sur une note, un niveau retenu ou une cible (point a). `parcours-5-monter-ton-cours` (point d) : aucun rouge.

### Déroulement

- **Arrêt à 22 h 40, à 4 demi-morceaux sur 40** (1a, 1b, 2a, 2b) : la mémoire libre était tombée de 80 à 62 %, pour une garde à 60 %. Garde non forcée.
- **Reprise à 3a le 23 déc. à 3 h 37**, après le redémarrage du Mac par Grégoire, même sommet, les 4 demi-morceaux gardés. Fin à 6 h 04. Mémoire libre entre 82 et 85 % du début à la fin.
- **Deux passages coupés à 8 minutes** par le chien de garde, sans rapport : 2b et 18a. Rejoués par la commande directe : 2b vert (486 s), 18a avec un seul rouge, connu (305 s).

### Les essais inscrits hier, et les instables

- `cours-depuis-un-devis` (#1364) et `critere-algorithmique-calculs-4c` (#1365) : verts du premier coup cette fois. Cela ne les répare pas : leurs taux mesurés sont aux § 4 et 5.
- **23 essais verts au second essai, dont 21 absents de la base.** Ils ne bloquent pas le verdict. `entree-demo` en fait 4, déjà instable sur `main`. Les autres n'ont pas été rejoués sur `main` : je ne sais pas s'ils y sont aussi instables. Liste complète dans `jugement.txt`.
- **4 rouges connus sont passés au vert** : `carte-aide-materiel` I1 (1180 × 820), `demo-deja-ouverte-troisieme-groupe` (deux formats), `nous-faisons-evaluer` « Partir d'un modèle » (1180 × 820). Laissés dans la base : un seul passage vert ne prouve pas une réparation.

### Après le jeton

Le commit de cette section ne change que ce rapport. Le sommet jugé reste `278d304d1`. Rien n'est poussé sur `main` ; l'étape 6 se fait depuis le nuage. Les arbres `../labo-codex-1.285.0` et `../labo-codex-1.285.0-temoin-main` sont encore en place.
