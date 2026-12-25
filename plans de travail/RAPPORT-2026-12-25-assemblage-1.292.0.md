# Rapport : verdict WebKit de la 1.292.0

Écrit le 25 déc. 2026 à 9 h (Toronto) par la session de Claude Code du Mac, d'après `plans de travail/MANDAT-2026-12-25-assemblage-1.292.0.md`.

**Jeton vert (code 0) sur `f1dc7277575e6aa2db8d965eec91d65aa4ea3803`.** 2473 essais en 20 morceaux : 2422 verts, 29 au second essai, 22 rouges (22 connus de la base), 80 sautés. Aucun rouge neuf, aucune spec non jouée. Aucun cas de délégation (règle 18) : ni base ni banc modifié.

## 1. Ouverture (24 déc., 23 h 45)

- Node v24.18.0. `origin/main` = `7a89a2cf302646f625637d8f6fea65036c04aff3`, ancêtre du sommet `f1dc72775` de `origin/assemblage/1.292.0-2026-12-25`. Aucun écart.
- Mémoire libre 84 %, secteur, charge 2 à 3,7, redémarrage précédent le 24 déc. à 21 h 43 (23 demi-morceaux de la 1.291 joués depuis). Aucun processus playwright ni vitest. Aucun arbre `../labo-codex-1.291.0*`.
- Arbre `../labo-codex-1.292.0`, branche locale du même nom, `npm ci` fait (Playwright 1.60.0, Vitest 5.1.2). État de la 1.291 gardé : `~/Library/Caches/labo-codex-verdict/pw-morceaux-1.291.0-d7c342494`.

## 2. Vitest

1143 fichiers, 15 657 tests, tous verts, 52 s.

## 3. Réserve hors ligne (23 h 49)

`reserve-hors-ligne-lot-a` (9 essais) et `reserve-hors-ligne-lot-b` (9) : 18 verts au premier essai sous WebKit, 2 min 04, aucun rejeu. « [mesure] réserve de 631 fichiers installée en 258 ms » ; le libellé « (Chromium, localhost) » de cette ligne est écrit en dur dans le banc (lot A, ligne 79), le passage était sous WebKit. Les deux bancs sont au plan du verdict (6a et 7a) et y sont verts au premier essai.

## 4. Verdict complet

Joué en deux temps, sur le même sommet, sans rien rejouer de jugé.

- **24 déc., 23 h 48 à 1 h 02** : 1a à 9a (17 demi-morceaux). La mémoire libre a glissé de 83 % à 62 %, puis 9a (`nous-faisons-recevoir`) l'a fait tomber à 49 % (compresseur de 4,2 à 6,2 Go). Dix minutes d'attente : 50 % ; encore 50 % à 1 h 59. Garde (60 %) jamais forcée : arrêt, rapport d'étape non suivi, aucun commit.
- **25 déc., 7 h 10 à 8 h 54**, après le redémarrage du Mac par Grégoire (7 h 05) : 9b à 20b (23 demi-morceaux), mémoire libre restée entre 82 % et 86 %.
- `4b` a fini en 479 s, une seconde sous le chien de garde. `20a` a été coupé à 8 min sans rapport (passage figé), puis rejoué par la commande directe en 244 s. `19b` (449 s) et `20b` (397 s) joués par la commande directe.

| Demi-morceau | Durée | Code |
|---|---|---|
| 1a | 381 s | 0 |
| 1b | 93 s | 1 |
| 2a | 188 s | 0 |
| 2b | 220 s | 1 |
| 3a | 380 s | 0 |
| 3b | 133 s | 0 |
| 4a | 307 s | 1 |
| 4b | 479 s | 0 |
| 5a | 179 s | 0 |
| 5b | 274 s | 1 |
| 6a | 269 s | 0 |
| 6b | 181 s | 0 |
| 7a | 310 s | 0 |
| 7b | 98 s | 0 |
| 8a | 272 s | 0 |
| 8b | 185 s | 1 |
| 9a | 398 s | 1 |
| 9b | 213 s | 1 |
| 10a | 138 s | 0 |
| 10b | 172 s | 0 |
| 11a | 292 s | 1 |
| 11b | 273 s | 0 |
| 12a | 112 s | 0 |
| 12b | 358 s | 0 |
| 13a | 325 s | 1 |
| 13b | 224 s | 0 |
| 14a | 253 s | 0 |
| 14b | 138 s | 0 |
| 15a | 318 s | 1 |
| 15b | 184 s | 0 |
| 16a | 238 s | 1 |
| 16b | 202 s | 0 |
| 17a | 108 s | 0 |
| 17b | 246 s | 0 |
| 18a | 167 s | 0 |
| 18b | 257 s | 0 |
| 19a | 289 s | 0 |
| 19b | 449 s | 1 |
| 20a | 244 s | 1 |
| 20b | 397 s | 0 |

### Rouges : 22, tous à la base

21 à `echecsConnus` : `aide-lot-2c-bis-1152` ; `base-lisible-avant-les-modules-2026-12-22` ; `parcours-8-commentaires` (820 px) ; `palette-evaluation-compacte` (« la bulle ») ; `lot-a-anonymisation-enregistre` R5 ; `nous-faisons-recevoir-2026-11-19` (2) ; `groupe-nomme-son-cours-872b` ; `je-regarde-commentaires-2026-11-22` (2) ; `accueil-epure-2026-11-07` ; `perspective-coins-2026-11-17` A2 ; `je-regarde-lire-ta-classe-2026-11-22` (2) ; `pied-de-page-et-assistance-2026-11-10` (4) ; `je-regarde-recevoir-2026-11-17` (2) ; `profil-942-lecon-manquee`. Un à `echecsIntermittents`, rouge aux deux essais : `pratique-restee-en-denotation-2026-12-04` (19b).

### Verts au second essai : 29 (2 à la base, 27 hors base)

Le jugement les compte comme instables, pas comme rouges ; aucun n'a été remesuré sur `main`.

- `bareme-3-evaluer` : invariant 1 · mêmes points, même note, même évaluation enregistrée, avec et sans barème ; des points hors barè
- `carte-aide-materiel-2026-11-13` : I4 · 820 × 1180 : « Voir un exemple de grille étiquetée », « Étiqueter l’exemple moi-même », la sortie de l’ex
- `critere-algorithmique-palette` : iPad paysage › iPad paysage · la palette compacte va juste au-dessus de la zone touchée et la suit, n'y montre
- `entree-demo-2026-11-30` : iPad Air couché (1180 × 820) : la bulle ; quitter sans toucher, elle revient ; « Explorer seul·e », puis plus 
- `entree-demo-2026-11-30` : iPad Air en portrait (820 × 1180) : la bulle ; quitter sans toucher, elle revient ; « Explorer seul·e », puis 
- `entree-demo-2026-11-30` : l'aide dans les pages éteinte : la bulle paraît quand même ; Échap et un rechargement ne sont pas des choix
- `entree-demo-2026-11-30` : ordinateur (1440 × 900) : la bulle ; quitter sans toucher, elle revient ; « Explorer seul·e », puis plus rien
- `evaluation-lot-2026-11-27` : Exporter pour Léa, une seule évaluation prête : la phrase sous le bouton, l'onglet habillé (sombre et clair), 
- `evaluer-868-avec-ou-sans-copie` : Porte #868 · sans copie, puis avec, puis sans : un seul verrou, une seule sous-barre, chaque fois le bon élève
- `exports-2026-12-01` : A — après l'export d'un seul PDF, la carte « Export Léa » offre de le télécharger sous son nom ; le message s'
- `grilles-sous-criteres-condense` : iPad › sous-critères · créer le premier, nommer, recharger, réordonner, retirer ; aucun code d’annotation
- `hors-ligne-lot-1-codex-plus-recent` : hors ligne, lot 1 · ouvrir un codex plus récent que l'application › par la case de Réglages › Données : la fen
- `hors-ligne-lot-1-stockage-et-copies-depuis` : Q8 · la ligne « Stockage protégé » de l'encadré « Espace de stockage » › protégé : « oui » ; non protégé : « n
- `je-regarde-cibles-2026-11-23` : A · 1180 × 820 : la carte, les douze bulles mot pour mot, ce qu'elles citent de l'écran, le confinement, « Ref
- `lot4-gabarit-algo-cartes` : lot 4 · C — sous-critères en tête, cartes nommées, et la carte reste où on l'a laissée quand on tape
- `nous-faisons-evaluer-2026-11-20` : 1180 × 820 · « Partir d’un modèle », « Mon matériel », l’échelle gardée : de la pratique au point qui s’allume
- `palette-evaluation-un-defilement-1214` : #1214 — la palette Évaluation n’a qu’une barre de défilement › le geste : la molette fait défiler le contenu, 
- `palette-retroaction-compacte` : La palette Rétroaction compacte › décocher « Contexte » change le résumé et régénère comme la case d’aujourd’h
- `parcours-8-commentaires-2026-11-09` : de bout en bout, avec fichier : une grille neuve, deux codes posés, la rétroaction s’écrit seule ; le verrou m
- `parcours-fleches-2026-11-10` : sous le zoom au pincement, rien ne se replace : la bulle garde sa place et sa forme, la couche garde l’écran d
- `planif-memos-canevas` : Mémos du canevas › sorties — ni le fichier exporté (deux chemins), ni le plan, ni la longue-vue ne portent un 
- `presences-lot-d-enregistrement` : (b)(a) séance jamais saisie : rien d’écrit ; une absence puis « Suivant » : en base, témoin, les autres présen
- `reserve-reouverture-cartouches-637` : #953 · grilles et échelles : les deux formes coexistent et divergent, la namespacée l'emporte
- `tableau-de-notation-1` : Tableau de notation · le débordement à 820 px › un titre de colonne ne se tronque jamais : entier dans sa colo
- `tableau-notation-note-chiffree-2026-12-20` : Tableau de notation · « Afficher : Niveau | Note chiffrée » › avec un long groupe, l'en-tête des colonnes rest
- `tampons-observation-lot-3-production` : Tampons d’observation, lot 3 — ce qui ne change pas › hors pratique par cibles : aucune section « Cibles », et
- `temoin-enregistrement-962-986` : #962 · un échec IndexedDB ne se tait jamais › quota sur une grosse clé, puis une écriture qui réussit : « Enre
- `texte-troue-reperes-enonces` : texte troué · « Aucune annotation » en création : la saisir écrit sur le critère, sans écriture en base
- `vue-simple` : Vue simple · « Par standards », à l'essai (mandat du 21 nov. 2026) › le parcours : choisir le modèle, écrire t

### Points d'attention du mandat

- **(a) Notes** : aucun rouge sur une note, un niveau ou un dépistage. `bareme-3-evaluer` « invariant 1 » est vert au second essai ; son premier essai a échoué sur « Target page, context or browser has been closed » (ligne 139 du banc), pas sur une valeur de note. Ce banc est déjà nommé intermittent sur `main` au motif de la règle 18.
- **(b) Bandeau, rechargement, « Effacer Luciole », « Espace de stockage », publication** : aucun rouge. Un instable à signaler : `hors-ligne-lot-1-stockage-et-copies-depuis`, Q8, ligne « Stockage protégé » de l'encadré « Espace de stockage », vert au second essai ; le premier essai attendait 1 et a reçu 0 dans `harness/deux-temps-de-banc.js:156`. Non remesuré sur `main` (le mandat ne le demande que pour un rouge) : à regarder par le fil d'assemblage s'il veut plus qu'un second essai vert sur ce banc.
- **(c) Aide** : seul rouge, `aide-lot-2c-bis-1152`, connu.
- **(d)** `parcours-fleches-2026-11-10` (zoom au pincement) et `presences-lot-d-enregistrement` : verts au second essai, comptés instables, non remesurés.
- **(e)** Aucun rouge hors base : rien rejoué sur `main`.

Réparées selon le jugement (à la base, vertes ici) : `carte-aide-materiel-2026-11-13` I1 (1180 × 820) et `demo-deja-ouverte-troisieme-groupe-2026-11-23` (deux tailles). La base n'a pas été touchée.

## 5. Ce que ce rapport change

Ce fichier seul. Aucun fichier servi, aucun banc, aucune base. Rien poussé sur `main`, aucune demande de fusion touchée. L'arbre `../labo-codex-1.292.0` reste en place jusqu'à la mise en ligne. Relevés et scripts de session : `~/Library/Caches/labo-codex-verdict/assemblage-1.292.0/`.
