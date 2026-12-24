# Rapport : verdict WebKit de la 1.289.0

Écrit le 24 déc. 2026, 7 h 10 (Toronto), par la session de Claude Code sur le Mac. Mandat : `plans de travail/MANDAT-2026-12-24-assemblage-1.289.0.md`.

## Résultat

**Jeton : code 0, sur `37d526d0187222ed9ae431c1b16b3e70423b0a64`** (1.289.0, build 1224-0348). 2 449 essais en 20 morceaux joués par demies : 2 400 verts, 28 au second essai, 21 rouges (21 à la base, `echecsConnus`), 80 sautés. **Aucun rouge neuf.** Aucun essai non joué. Quatre essais de la base sont verts cette fois (« réparées », liste plus bas).

`origin/main` = `c717eb5b8` à l'ouverture. Rien n'est poussé sur `main`, aucune demande de fusion n'est touchée, aucun `--force`, aucun `--no-verify`. La garde de mémoire n'a jamais été forcée. Aucun commit sur la branche avant le jeton ; seul ce rapport la change après. Aucun cas de délégation (règle 18) : aucun rouge hors base, aucune retouche de banc, aucune mesure sur `main` nécessaire.

## Déroulement

1. **Ouverture, 3 h 51**, trois minutes après le redémarrage du Mac par Grégoire. Node v24.18.0. Sommet `37d526d01` conforme au lancement, `origin/main` = `c717eb5b8`, ancêtre vérifié. Les arbres `../labo-codex-1.288.0` et `../labo-codex-1.288.0-temoin-main` n'existaient plus : rien à retirer. Secteur, mémoire libre 88 %, charge de 42 au redémarrage, retombée sous 8 à 3 h 55. Arbre `../labo-codex-1.289.0` (branche locale `assemblage/1.289.0-2026-12-24`), `npm ci`. État du verdict de la 1.288 mis de côté (`pw-morceaux-1.288.0-70183a090`), non effacé. Aucun balayage court.
2. **Vitest entier, 3 h 55** : **15 562 verts** (1 138 fichiers), 56 s.
3. **Verdict, de 3 h 59 à 7 h 02**, au premier plan, un demi-morceau par appel, sous `caffeinate -i`. Mémoire libre entre 82 et 86 % du début à la fin (82 % au jeton).
4. **Deux coupures du chien de garde (8 min), sans rapport, rejouées par la commande directe** : 5a (figé dans `nous-faisons-evaluer-ce-qui-existe-1273` ; rejeu vert, 254 s, 87 essais) et 6a (figé dans `nous-faisons-recevoir-2026-11-19`, voie des fichiers ; rejeu 337 s, deux rouges, tous deux à la base). Même famille de gels que ceux notés depuis le 8 déc. ; mémoire inchangée (84 %) aux deux coupures.
5. Demi-morceaux joués d'emblée par la commande directe (durée attendue proche de la coupure, gardes vérifiées avant) : 8a, 9b, 10a, 12b, 14b, 17b, 19a. Aucun n'a dépassé dix minutes.

Durées :
1a 248 s (code 1) · 1b 122 s (code 1) · 2a 227 s · 2b 300 s (code 1) · 3a 258 s · 3b 230 s · 4a 240 s · 4b 124 s · 5a 254 s · 5b 221 s (code 1) · 6a 337 s (code 1) · 6b 203 s (code 1) · 7a 238 s · 7b 170 s · 8a 321 s (code 1) · 8b 303 s · 9a 169 s · 9b 395 s · 10a 364 s (code 1) · 10b 214 s · 11a 211 s · 11b 137 s · 12a 267 s (code 1) · 12b 249 s · 13a 263 s (code 1) · 13b 256 s · 14a 173 s · 14b 403 s · 15a 181 s · 15b 211 s · 16a 184 s · 16b 255 s · 17a 230 s (code 1) · 17b 365 s · 18a 198 s · 18b 177 s · 19a 416 s · 19b 261 s · 20a 113 s (code 1) · 20b 231 s

## Points d'attention du mandat

(a) **Notes, niveaux, dépistage : aucun rouge.** Parmi les verts au second essai, deux touchent le tableau de notation (`tableau-de-notation-1`, titre de colonne non tronqué ; `tableau-notation-note-chiffree-2026-12-20`, en-tête qui reste au haut du cadre) : ce sont des mesures de mise en page, déjà au second essai sur la 1.288.0.

(b) et (c) Bancs neufs et bancs changés avec la barre partagée :

| Banc | Résultat |
|---|---|
| `modelisation-jumelle-d-annoter` (neuf) | 5 verts au premier essai |
| `notes-echelle-corrigee-1080` (neuf) | 6 verts au premier essai |
| `annotation-ligne-poignees-apres-trace-943` | 6 verts au premier essai |
| `annotation-texte-clic-edite-889` | 2 verts au premier essai |
| `annotation-texte-zone-entiere-1210` | 7 verts au premier essai |
| `deux-barres-annoter` | 14 verts au premier essai |
| `palette-redim-poignee-773` | 3 verts au premier essai |
| `palettes-drag-rendu` | 1 vert au premier essai |
| `source-unique-codes` | 3 verts au premier essai |

(d) `presences-lot-d-enregistrement` : 12 verts au premier essai, 1 au second (l'essai de la ligne 126, « (b)(a) séance jamais saisie »), comme sur la 1.287.0 et la 1.288.0. Non remesuré, selon le mandat.

(e) `je-regarde-commentaires-2026-11-22` (B) : rouge aux deux tailles, à la base (`echecsConnus`).

(f) Aucun rouge hors de `echecsConnus` : rien à rejouer sur `main`.

## Les 21 rouges, tous à la base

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

## Les 28 verts au second essai

Vingt-cinq hors de la base des intermittents, dont seize déjà au second essai dans le verdict de la 1.288.0. Aucun ne porte sur un banc neuf ou changé par les lots. Un seul nomme la barre d'Annoter (PR 259) : `temoin-enregistrement-lot-b`, placement à 360 px, sombre. Son premier essai échoue sur une erreur de page (« ResizeObserver loop completed with undelivered notifications »), pas sur le placement ; le banc n'est pas changé par les lots, et l'une ou l'autre de ses variantes (360 ou 768 px, clair ou sombre) est au second essai à chaque verdict depuis la 1.282.0 (jetons gardés), celle-ci même sur la 1.282.0, la 1.285.0 et la 1.287.0. Lu comme la même intermittence, pas comme un effet du lot (ma lecture ; non mesuré sur `main` aujourd'hui, un vert au second essai n'étant pas un rouge).

- [hors base] `audit-pratiques-notation-parcours-2026-09-16.spec.js › Flux E · SPE — le parcours du labo, de « + Nouvelle pratique » à l'export`
- [hors base] `codex-1281-lot-a-demo-et-ouverture.spec.js › #1312, suite · fusionner pendant la démo quitte la démo (décision du 20 déc.) › la fenêtre compare l'espace réel, pas la démo ; la fusion faite, la démo est quittée et rien d'elle n'est écrit`
- [hors base] `copie-demo-bibliotheque-31-oct.spec.js › le parcours : copie en démo, Garder, sortie, nouveau pack, rechargement, Utiliser dans ce trimestre`
- [hors base, déjà au second essai sur la 1.288.0] `critere-algorithmique-palette.spec.js › iPad paysage › iPad paysage · la palette compacte va juste au-dessus de la zone touchée et la suit, n'y montre que ses blocs (44 px), la zone ne saute pas, un bloc s'y pose au curseur`
- [hors base] `critere-algorithmique-palette.spec.js › iPad portrait › iPad portrait · la palette compacte va juste au-dessus de la zone touchée et la suit, n'y montre que ses blocs (44 px), la zone ne saute pas, un bloc s'y pose au curseur`
- [hors base, déjà au second essai sur la 1.288.0] `entree-demo-2026-11-30.spec.js › iPad Air couché (1180 × 820) : la bulle ; quitter sans toucher, elle revient ; « Explorer seul·e », puis plus rien`
- [hors base, déjà au second essai sur la 1.288.0] `entree-demo-2026-11-30.spec.js › iPad Air en portrait (820 × 1180) : la bulle ; quitter sans toucher, elle revient ; « Explorer seul·e », puis plus rien`
- [hors base, déjà au second essai sur la 1.288.0] `entree-demo-2026-11-30.spec.js › l'aide dans les pages éteinte : la bulle paraît quand même ; Échap et un rechargement ne sont pas des choix`
- [hors base, déjà au second essai sur la 1.288.0] `entree-demo-2026-11-30.spec.js › ordinateur (1440 × 900) : la bulle ; quitter sans toucher, elle revient ; « Explorer seul·e », puis plus rien`
- [hors base, déjà au second essai sur la 1.288.0] `evaluation-lot-2026-11-27.spec.js › Exporter pour Léa, une seule évaluation prête : la phrase sous le bouton, l'onglet habillé (sombre et clair), puis le PDF`
- [hors base, déjà au second essai sur la 1.288.0] `evaluer-868-avec-ou-sans-copie.spec.js › Porte #868 · sans copie, puis avec, puis sans : un seul verrou, une seule sous-barre, chaque fois le bon élève`
- [hors base, déjà au second essai sur la 1.288.0] `exports-2026-12-01.spec.js › A — après l'export d'un seul PDF, la carte « Export Léa » offre de le télécharger sous son nom ; le message s'en va au prochain export`
- [hors base] `fin-des-parcours-2026-11-20.spec.js › 820 × 1180 · « Nous faisons » : la fin nomme la suite ; « Voir le parcours 3 » ouvre le panneau devant « Évaluer » et ne lance rien`
- [base, déjà au second essai sur la 1.288.0] `grilles-sous-criteres-condense.spec.js › iPad › sous-critères · créer le premier, nommer, recharger, réordonner, retirer ; aucun code d’annotation`
- [hors base] `hors-ligne-lot-1-codex-plus-recent.spec.js › hors ligne, lot 1 · ouvrir un codex plus récent que l'application › même version, version plus ancienne, version absente ou illisible : aucune fenêtre, l'ouverture va au bout`
- [hors base] `je-regarde-cours-2026-11-19.spec.js › « Je regarde » de « Monter ton cours » : sept bulles en trois temps, la carte du deuxième groupe, rien hors de la démo (820 × 1180)`
- [hors base] `je-regarde-evaluer-2026-11-18.spec.js › B · 820 × 1180 : le modèle d’« Évaluer une première production », de bout en bout, dans l’ordre du 15 nov. ; le confinement ; la remise à neuf`
- [base] `palette-evaluation-compacte.spec.js › La palette Évaluation compacte › la bulle d’aide générale du nom : elle reste en descriptions, et en compacte la description l’emporte`
- [hors base, déjà au second essai sur la 1.288.0] `palette-evaluation-compacte.spec.js › La palette Évaluation compacte › la bulle ne dépend pas de la préférence des aides`
- [hors base, déjà au second essai sur la 1.288.0] `palette-evaluation-un-defilement-1214.spec.js › #1214 — la palette Évaluation n’a qu’une barre de défilement › le geste : la molette fait défiler le contenu, jamais la palette ni la page, même arrivée en bas`
- [hors base, déjà au second essai sur la 1.288.0] `palette-retroaction-compacte.spec.js › La palette Rétroaction compacte › décocher « Contexte » change le résumé et régénère comme la case d’aujourd’hui`
- [hors base, déjà au second essai sur la 1.288.0] `parcours-fleches-2026-11-10.spec.js › sous le zoom au pincement, rien ne se replace : la bulle garde sa place et sa forme, la couche garde l’écran d’avant ; à l’échelle 1, la même place`
- [hors base, déjà au second essai sur la 1.288.0] `presences-lot-d-enregistrement.spec.js › (b)(a) séance jamais saisie : rien d’écrit ; une absence puis « Suivant » : en base, témoin, les autres présents`
- [base, déjà au second essai sur la 1.288.0] `registre-longitudinal-915.spec.js › #915 lot 2 — Suivi longitudinal, 768 px, trimestre actif archivé › R5 · lot 4 — le dossier déplié : lisible, sans débordement, cibles ≥ 44 px, dans les deux modes ; déplier n'écrit rien`
- [hors base, déjà au second essai sur la 1.288.0] `tableau-de-notation-1.spec.js › Tableau de notation · le débordement à 820 px › un titre de colonne ne se tronque jamais : entier dans sa colonne, sur deux lignes s'il est long`
- [hors base, déjà au second essai sur la 1.288.0] `tableau-notation-note-chiffree-2026-12-20.spec.js › Tableau de notation · « Afficher : Niveau | Note chiffrée » › avec un long groupe, l'en-tête des colonnes reste au haut du cadre quand la liste descend, et le nom reste à gauche`
- [hors base] `temoin-enregistrement-lot-b.spec.js › lot B · placement 360 px, sombre : aucun bouton des présences ni de la barre d'Annoter sous le témoin`
- [hors base, déjà au second essai sur la 1.288.0] `texte-troue-reperes-enonces.spec.js › texte troué · « Aucune annotation » en création : la saisir écrit sur le critère, sans écriture en base`

## Réparées (à la base, vertes cette fois)

- `carte-aide-materiel-2026-11-13.spec.js › I1 · 1180 × 820 : l’interrupteur, éteint à la première arrivée ; allumé, la carte ; éteint, ni carte ni consigne ; l’état laissé à l’arrivée suivante ; la sortie de la carte l’éteint`
- `demo-deja-ouverte-troisieme-groupe-2026-11-23.spec.js › 1180 × 900 : une démo d'avant, avec le deuxième groupe de la Modélisation, garde tout et reçoit le troisième groupe`
- `demo-deja-ouverte-troisieme-groupe-2026-11-23.spec.js › 820 × 1180 : une démo d'avant, avec le deuxième groupe de la Modélisation, garde tout et reçoit le troisième groupe`
- `nous-faisons-evaluer-2026-11-20.spec.js › 1180 × 820 · « Partir d’un modèle », « Mon matériel », l’échelle gardée : de la pratique au point qui s’allume, puis la fin`

## Restent hors du verdict (gestes de Grégoire)

- iPad, Pencil : dans Labo › Animation › Modélisation, ouvrir un document, écrire, poser un tampon et un code, changer le fond.
- Une échelle corrigée sur une vraie classe : lire la liste avant de cocher quoi que ce soit.

## Suite

Arrêt ici (étape 5 du mandat). La mise en ligne se fait depuis le nuage, par le fil d'assemblage. L'arbre `../labo-codex-1.289.0` reste en place jusqu'à la mise en ligne. Outils et relevés de la session : `~/Library/Caches/labo-codex-verdict/assemblage-1.289.0/` (jeton copié : `jeton-37d526d01.json`).
