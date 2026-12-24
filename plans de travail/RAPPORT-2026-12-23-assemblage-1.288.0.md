# Rapport : verdict WebKit de la 1.288.0

Écrit le 24 déc. 2026, 0 h 35 (Toronto), par la session de Claude Code sur le Mac. Mandat : `plans de travail/MANDAT-2026-12-23-assemblage-1.288.0.md`.

## Résultat

**Jeton : code 0, sur `70183a09059085b447dc97017ca11ff6ea87ac06`.** 2 439 essais en 20 morceaux joués par demies : 2 392 verts, 26 au second essai, 21 rouges (21 à la base, `echecsConnus`), 80 sautés. **Aucun rouge neuf.** Aucun essai non joué. Quatre essais de la base sont verts cette fois (« réparées », liste plus bas).

`origin/main` = `d88272abd` à l'ouverture et à la reprise. Rien n'est poussé sur `main`, aucune demande de fusion n'est touchée, aucun `--force`, aucun `--no-verify`. La garde de mémoire n'a jamais été forcée.

## Déroulement

1. **Ouverture, 20 h 35.** Node v24.18.0. Sommet `c983bdf8e`, ancêtre de `origin/main` vérifié. Les arbres `../labo-codex-1.287.0` et `../labo-codex-1.287.0-rapport` n'existaient plus : rien à retirer. Secteur, mémoire libre 85 %, charge retombée sous 8 à 20 h 38. Arbre `../labo-codex-1.288.0`, `npm ci`. État du verdict de la 1.287 mis de côté (`pw-morceaux-1.287.0-8f95f0335`).
2. **Premier départ sur `c983bdf8e`.** Vitest : 15 486 verts (1 133 fichiers). Verdict : 1a à 4b joués (2a coupé une fois par le chien de garde, passage figé, vert au rejeu en 285 s), aucun rouge hors base. Arrêté à 21 h 17 à la demande du fil d'assemblage (correction du lot A). État mis de côté : `pw-morceaux-1.288.0-c983bdf8e`.
3. **Second départ sur `70183a090`** (avance rapide, 21 h 25), sans redémarrage, mémoire libre 82 %. Vitest : **15 487 verts** (1 133 fichiers). Verdict 1a à 4b : la mémoire libre est tombée à 75 % après 2a, puis à 60 % après 4a (12 points pour ce seul demi-morceau).
4. **Redémarrage du Mac par Grégoire à 22 h 01**, pendant le 5a (coupé, sans rapport, rejoué). Reprise à 22 h 06, mémoire libre 88 %, charge sous 6. 5a à 20b joués d'affilée ; mémoire libre entre 83 et 87 % jusqu'à la fin (84 % au jeton, 0 h 19).
5. Demi-morceaux joués par la commande directe (longs, gardes vérifiées à la main avant) : 3a, 8a, 8b, 9b, 12b, 20b. Aucun n'a dépassé dix minutes ; tout s'est joué au premier plan.

Durées :
1a 250 s · 1b 103 s (code 1) · 2a 320 s · 2b 83 s · 3a 191 s · 3b 210 s · 4a 342 s (code 1) · 4b 205 s · 5a 246 s · 5b 223 s (code 1) · 6a 138 s · 6b 154 s (code 1) · 7a 111 s · 7b 182 s · 8a 458 s (code 1) · 8b 298 s · 9a 194 s · 9b 397 s · 10a 219 s (code 1) · 10b 243 s · 11a 147 s · 11b 223 s · 12a 260 s (code 1) · 12b 439 s · 13a 280 s (code 1) · 13b 212 s · 14a 229 s · 14b 251 s · 15a 242 s (code 1) · 15b 240 s · 16a 103 s · 16b 239 s · 17a 358 s · 17b 304 s · 18a 212 s · 18b 252 s · 19a 223 s · 19b 258 s (code 1) · 20a 243 s (code 1) · 20b 138 s

## Bancs nommés par le mandat et par le fil d'assemblage

| Banc | Demi-morceau | Résultat |
|---|---|---|
| `navigateur-trop-ancien-2026-12-23` (neuf) | 8b | 3 verts au premier essai |
| `depistage-dans-suivi-1381` (neuf) | 12a | 5 verts au premier essai, 4 sautés |
| `solo-rai-eteints-1118` (neuf) | 13a | 5 verts au premier essai, 4 sautés |
| `exercice-ordre-fixe-1281` (neuf) | 19b | 3 verts au premier essai |
| `lot-i-bis-anciens-fichiers-s-ouvrent` | – | 3 verts au premier essai |
| `vue-simple-modeles-actuels-epingles` | – | 2 verts au premier essai |
| `je-regarde-cours-2026-11-19` | – | 2 verts au premier essai (aucune mesure sur `main` nécessaire) |
| `je-regarde-evaluer`, `je-regarde-recevoir` | – | `je-regarde-recevoir` : 2 rouges, tous deux à la base ; `je-regarde-evaluer` : vert |
| `presences-lot-d-enregistrement:164` | 1a | vert au premier essai |
| `presences-lot-d-enregistrement:126` | 1a | **second essai** (voir ci-dessous) |

## `presences-lot-d-enregistrement` : la mesure des deux côtés

L'essai de la ligne 164, celui que le mandat nomme, est vert au premier essai. C'est l'essai voisin, ligne 126 (« (b)(a) séance jamais saisie : rien d'écrit ; une absence puis « Suivant » : en base, témoin, les autres présents »), qui passe au second essai, sur `70183a090` comme sur `c983bdf8e`, et il était déjà au second essai dans le verdict de la 1.287.0. Erreur : `le témoin a dit « Enregistré »`, `expect(received).toBeGreaterThan(expected)`, attendu > 0, reçu 0 (ligne 155 du banc). Les assertions sur la base qui précèdent (fiches écrites, autres élèves présents) passent : seul le témoin n'est pas vu.

Mesure après le jeton, WebKit, `--repeat-each 8 --retries 0`, les deux essais ensemble :

| Essai | Branche `70183a090` | `main` `d88272abd` (arbre témoin) |
|---|---|---|
| ligne 126 | 8 rouges sur 8 | 8 rouges sur 8 |
| ligne 164 | 0 rouge sur 8 | 0 rouge sur 8 |

Même taux des deux côtés : ce n'est pas un effet de la 1.288.0. Joué seul et sans second essai, l'essai 126 est rouge à chaque fois ; dans le verdict il passe au rejeu. **Correction d'un rapport d'étape** : j'ai écrit à 21 h 17 que ce banc était « tout vert au premier essai » sur `c983bdf8e` ; c'était faux pour la ligne 126 (mon script de session ne listait les seconds essais que pour les demi-morceaux au code non nul). Le jugement fusionné, lui, les compte tous.

**Cas de délégation (règle 18)** : aucun n'a été exercé. Le jeton est à 0 sans retouche ; je n'ai touché ni la base ni un banc (seul ce rapport change après le jeton). Recommandation, à trancher hors de ce verdict : une fiche pour l'essai 126 (rouge 8 sur 8 en isolation des deux côtés, vert au rejeu), à lire avant de l'inscrire aux intermittentes, puisqu'il porte sur le témoin d'enregistrement des présences.

## Points d'attention du mandat

- (a) Aucun rouge sur une note, un niveau ou un dépistage : les 21 rouges sont tous à la base.
- (b) Aucun banc n'a échoué faute d'une carte du dépistage.
- (c) Voir la section précédente.
- (d) `je-regarde-recevoir` : rouges à la base ; `je-regarde-evaluer` : vert.
- (e) Les quatre bancs neufs sont verts au premier essai.
- (f) Aucun rouge hors base : aucune autre mesure sur `main`.

## Seconds essais (26)

Aucun n'est un rouge. `[base]` : inscrit aux intermittentes de `scripts/playwright-baseline.json`.

- [hors base] `critere-algorithmique-palette.spec.js › iPad paysage › iPad paysage · la palette compacte va juste au-dessus de la zone touchée et la suit, n'y montre que ses blocs (44 px), la zone ne saute pas, un bloc s'y pose au curseur`
- [hors base] `critere-algorithmique-table-de-cas.spec.js › calculs · la chaîne, « Fixer une limite » sur un critère neuf (champs vides, puis les paliers du 25 oct.), retirer puis fixer retrouve tout`
- [hors base] `deux-temps-modelisation-2026-11-12.spec.js › la modélisation de « Mettre ta classe en place », de bout en bout dans la démo, en trois temps ; le confinement, un trimestre réel peuplé au départ ; la fin à trois boutons ; « Refaire » remet la démo à neuf et rejoue les gestes`
- [hors base, déjà au second essai sur la 1.287.0] `entree-demo-2026-11-30.spec.js › iPad Air couché (1180 × 820) : la bulle ; quitter sans toucher, elle revient ; « Explorer seul·e », puis plus rien`
- [hors base, déjà au second essai sur la 1.287.0] `entree-demo-2026-11-30.spec.js › iPad Air en portrait (820 × 1180) : la bulle ; quitter sans toucher, elle revient ; « Explorer seul·e », puis plus rien`
- [hors base, déjà au second essai sur la 1.287.0] `entree-demo-2026-11-30.spec.js › l'aide dans les pages éteinte : la bulle paraît quand même ; Échap et un rechargement ne sont pas des choix`
- [hors base, déjà au second essai sur la 1.287.0] `entree-demo-2026-11-30.spec.js › ordinateur (1440 × 900) : la bulle ; quitter sans toucher, elle revient ; « Explorer seul·e », puis plus rien`
- [hors base, déjà au second essai sur la 1.287.0] `evaluation-lot-2026-11-27.spec.js › Exporter pour Léa, une seule évaluation prête : la phrase sous le bouton, l'onglet habillé (sombre et clair), puis le PDF`
- [hors base, déjà au second essai sur la 1.287.0] `evaluer-868-avec-ou-sans-copie.spec.js › Porte #868 · sans copie, puis avec, puis sans : un seul verrou, une seule sous-barre, chaque fois le bon élève`
- [hors base, déjà au second essai sur la 1.287.0] `exports-2026-12-01.spec.js › A — après l'export d'un seul PDF, la carte « Export Léa » offre de le télécharger sous son nom ; le message s'en va au prochain export`
- [base] `grilles-sous-criteres-condense.spec.js › iPad › sous-critères · créer le premier, nommer, recharger, réordonner, retirer ; aucun code d’annotation`
- [hors base] `lot4-gabarit-algo-cartes.spec.js › lot 4 · C — sous-critères en tête, cartes nommées, et la carte reste où on l'a laissée quand on tape`
- [hors base] `nous-faisons-evaluer-2026-11-20.spec.js › 820 × 1180 · « Partir d’un modèle », « Mon matériel », l’échelle gardée : de la pratique au point qui s’allume, puis la fin`
- [hors base] `ortho-menu-vue-orthopedagogie.spec.js › la ligne « Vue d'orthopédagogie » du menu ☰ › espace vide, vue étendue : la ligne y est aussi, à côté de « Vue simple », et mène aux mêmes trois questions`
- [hors base] `ortho-menu-vue-orthopedagogie.spec.js › retouches D — à 820 px de large › les trois menus tiennent leurs textes ; « Signaler » depuis la vue ; la phrase des trois questions`
- [hors base] `palette-evaluation-compacte.spec.js › La palette Évaluation compacte › la bulle ne dépend pas de la préférence des aides`
- [hors base, déjà au second essai sur la 1.287.0] `palette-evaluation-un-defilement-1214.spec.js › #1214 — la palette Évaluation n’a qu’une barre de défilement › le geste : la molette fait défiler le contenu, jamais la palette ni la page, même arrivée en bas`
- [hors base, déjà au second essai sur la 1.287.0] `palette-retroaction-compacte.spec.js › La palette Rétroaction compacte › décocher « Contexte » change le résumé et régénère comme la case d’aujourd’hui`
- [hors base, déjà au second essai sur la 1.287.0] `parcours-fleches-2026-11-10.spec.js › sous le zoom au pincement, rien ne se replace : la bulle garde sa place et sa forme, la couche garde l’écran d’avant ; à l’échelle 1, la même place`
- [hors base, déjà au second essai sur la 1.287.0] `presences-lot-d-enregistrement.spec.js › (b)(a) séance jamais saisie : rien d’écrit ; une absence puis « Suivant » : en base, témoin, les autres présents`
- [base] `registre-longitudinal-915.spec.js › #915 lot 2 — Suivi longitudinal, 768 px, trimestre actif archivé › R5 · lot 4 — le dossier déplié : lisible, sans débordement, cibles ≥ 44 px, dans les deux modes ; déplier n'écrit rien`
- [hors base, déjà au second essai sur la 1.287.0] `tableau-de-notation-1.spec.js › Tableau de notation · le débordement à 820 px › un titre de colonne ne se tronque jamais : entier dans sa colonne, sur deux lignes s'il est long`
- [hors base, déjà au second essai sur la 1.287.0] `tableau-notation-note-chiffree-2026-12-20.spec.js › Tableau de notation · « Afficher : Niveau | Note chiffrée » › avec un long groupe, l'en-tête des colonnes reste au haut du cadre quand la liste descend, et le nom reste à gauche`
- [hors base] `temoin-enregistrement-lot-b.spec.js › lot B · placement 360 px, clair : aucun bouton des présences ni de la barre d'Annoter sous le témoin`
- [hors base] `temoin-enregistrement-lot-b.spec.js › lot B · placement 768 px, sombre : aucun bouton des présences ni de la barre d'Annoter sous le témoin`
- [hors base, déjà au second essai sur la 1.287.0] `texte-troue-reperes-enonces.spec.js › texte troué · « Aucune annotation » en création : la saisir écrit sur le critère, sans écriture en base`

Erreur du second essai de `lot4-gabarit-algo-cartes` (3a, ligne 91), demandée par le fil d'assemblage : `expect(locator).toHaveAttribute(expected) failed`, sur `#listeCriteres .gabarit-algo[data-critere-id="CR"] .atelier-algo-etape[data-etape="note"]`, attendu `""`, reçu « serializes to the same string ». Vert au premier essai sur `c983bdf8e`, vert au rejeu ici.

## Rouges à la base (21)

- `accueil-epure-2026-11-07.spec.js › pied de page : deux moitiés symétriques autour d'un filet, logos à la même hauteur ; « Nouveautés » ouvre les nouveautés`
- `aide-lot-2c-bis-1152.spec.js › #1152 lot 2c bis · la recherche trouve le profil, le report et le recalcul des captures dans le Suivi`
- `base-lisible-avant-les-modules-2026-12-22.spec.js › aucun module ne lit ni n’écrit la base avant db-ready : espace vide, puis page rechargée`
- `groupe-nomme-son-cours-872b.spec.js › #872 B · deux cours portent « 00001 » : deux entrées, liste, ajout, édition, suppression et nouveau groupe par couple`
- `je-regarde-commentaires-2026-11-22.spec.js › B · 1180 × 820 : les huit bulles de « Je regarde », mot pour mot ; « Français écrit » ; six codes, 300 mots ; le confinement ; « Refaire »`
- `je-regarde-commentaires-2026-11-22.spec.js › B · 820 × 1180 : les huit bulles de « Je regarde », mot pour mot ; « Français écrit » ; six codes, 300 mots ; le confinement ; « Refaire »`
- `je-regarde-lire-ta-classe-2026-11-22.spec.js › B · 1180 × 820 : les huit bulles de « Je regarde », mot pour mot ; Tapir Doux évalué, son plan ; le confinement ; « Refaire »`
- `je-regarde-lire-ta-classe-2026-11-22.spec.js › B · 820 × 1180 : les huit bulles de « Je regarde », mot pour mot ; Tapir Doux évalué, son plan ; le confinement ; « Refaire »`
- `je-regarde-recevoir-2026-11-17.spec.js › B · 1180 × 820 : le modèle de « Recevoir », de bout en bout ; l’export ; le confinement des clés et des blobs ; la remise à neuf`
- `je-regarde-recevoir-2026-11-17.spec.js › B · 820 × 1180 : le modèle de « Recevoir », de bout en bout ; l’export ; le confinement des clés et des blobs ; la remise à neuf`
- `lot-a-anonymisation-enregistre.spec.js › R5 présences par sous-groupe : après la bascule en anonymisation, la séance garde ses élèves et « Verrouiller la saisie » écrit`
- `nous-faisons-recevoir-2026-11-19.spec.js › voie des fichiers : la confirmation, présente puis absente à la reprise ; le genre de chaque ligne ; les deux formes de la bulle 4 ; la fin (1180 × 820)`
- `nous-faisons-recevoir-2026-11-19.spec.js › voie des fichiers : la confirmation, présente puis absente à la reprise ; le genre de chaque ligne ; les deux formes de la bulle 4 ; la fin (820 × 1180)`
- `palette-evaluation-compacte.spec.js › La palette Évaluation compacte › la bulle : toucher un nom ouvre sa description, toucher ailleurs ou un autre nom la ferme, jamais deux`
- `parcours-8-commentaires-2026-11-09.spec.js › 820 px : aucun avis ne couvre la bulle, l’orange de la grille restant affiché de l’étape 7 à la fin`
- `perspective-coins-2026-11-17.spec.js › A2 · « Perspective » seule laisse la balance automatique ; « Luminosité » la remplace, à l’import comme à l’aperçu ; le badge en mots d’enseignant`
- `pied-de-page-et-assistance-2026-11-10.spec.js › pied de page et « Assistance », vue étendue, 390 px, clair`
- `pied-de-page-et-assistance-2026-11-10.spec.js › pied de page et « Assistance », vue étendue, 390 px, sombre`
- `pied-de-page-et-assistance-2026-11-10.spec.js › pied de page et « Assistance », vue étendue, 820 px, clair`
- `pied-de-page-et-assistance-2026-11-10.spec.js › pied de page et « Assistance », vue étendue, 820 px, sombre`
- `profil-942-lecon-manquee.spec.js › profil › Engagement, en anonymisation : les mêmes leçons sous les absences ; ni nom, ni DA, ni groupe réels ; plus de « Gr. ? »`

## Essais de la base verts cette fois (4)

- `carte-aide-materiel-2026-11-13.spec.js › I1 · 1180 × 820 : l’interrupteur, éteint à la première arrivée ; allumé, la carte ; éteint, ni carte ni consigne ; l’état laissé à l’arrivée suivante ; la sortie de la carte l’éteint`
- `demo-deja-ouverte-troisieme-groupe-2026-11-23.spec.js › 1180 × 900 : une démo d'avant, avec le deuxième groupe de la Modélisation, garde tout et reçoit le troisième groupe`
- `demo-deja-ouverte-troisieme-groupe-2026-11-23.spec.js › 820 × 1180 : une démo d'avant, avec le deuxième groupe de la Modélisation, garde tout et reçoit le troisième groupe`
- `nous-faisons-evaluer-2026-11-20.spec.js › 1180 × 820 · « Partir d’un modèle », « Mon matériel », l’échelle gardée : de la pratique au point qui s’allume, puis la fin`

## Mémoire libre

85 % à l'ouverture (20 h 35) ; 85 % à l'arrêt du premier départ ; 82 % au second départ ; 60 % après 4a ; 88 % après le redémarrage de 22 h 01 ; 84 % au jeton et après la mesure des présences.

## État laissé sur le Mac

- `../labo-codex-1.288.0` : la branche d'assemblage, le jeton dans `scripts/.verdict-playwright.json` (non versionné). À retirer après la mise en ligne seulement.
- `../labo-codex-1.288.0-temoin-main` : arbre témoin de `main` (détaché, `d88272abd`), créé pour la mesure des présences ; à retirer avec l'autre.
- `~/Library/Caches/labo-codex-verdict/` : `pw-morceaux` (ce verdict), `pw-morceaux-1.288.0-c983bdf8e` (premier départ), `assemblage-1.288.0/` (journaux, jugement, copie du jeton).

## Restent hors du verdict

Les gestes de Grégoire sur l'iPad et l'essai d'un vrai navigateur ancien, tels que le mandat les liste. La mise en ligne se fait depuis le nuage ; je n'ai rien poussé sur `main`.
