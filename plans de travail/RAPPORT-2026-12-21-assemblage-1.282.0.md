# Rapport : assemblage de la 1.282.0 (balayage et verdict WebKit, étapes 1 à 5)

Écrit le 20 déc. 2026 vers 22 h 55 (Toronto) par la session du Mac, complété le 21 déc. à 11 h 30. Mandat : `plans de travail/MANDAT-2026-12-21-assemblage-1.282.0.md`.

**État : VERDICT WEBKIT VERT sur `3a23ea979`.** 2 291 essais en 20 morceaux : 2 239 verts, 30 au second essai, 22 rouges (22 connus), 67 sautés ; aucun rouge neuf. Trois cas de la règle 18, point 1 (§ 4) ; aucun cas 2, aucun banc retouché, aucun fichier servi changé depuis `360b1e5`. Mise en ligne faite le 21 déc. à 11 h 28 (§ 6). Les § 1 à 3 ci-dessous sont le rapport du balayage du 20 déc., tel que poussé (`35f43187c`).

## 1. Ouverture (21 h 47)

| Mesure | Valeur |
|---|---|
| Node | v24.18.0 |
| `origin/main` | `67cbc6f` (attendu) |
| `origin/assemblage/1.282.0-2026-12-21` | `360b1e5` (sommet de lancement) |
| `origin/main` ancêtre de l'assemblage | oui |
| Secteur | oui (batterie 83 %) |
| Mémoire libre | 89 % à l'ouverture, 86 % au premier banc |
| Charge | 161 une minute après le redémarrage ; sous 6 à 21 h 51, attendue avant tout passage |
| Arbre | `../labo-codex-1.282.0`, branche locale du même nom, `npm ci` fait |

Aucun écart.

## 2. Vitest entier (21 h 51)

1 104 fichiers, **14 857 / 14 857**, 51 s.

## 3. Balayage WebKit (21 h 53 à 22 h 46)

**Liste : 166 bancs.** 122 par les mots du mandat dans le nom, plus 44 qui dépendent d'un fichier du lot sans en porter le mot (recherche dans `tests/integration` de `autocollant`, `travaux-archivage`, `dropzone`, les menus de la liste des évaluations, `setInputFiles`, `dataTransfer`, `travauxImport`, `travauxOutils`, `travauxArchivage`, `emoji`, `PhotoCopie`). Joués un à un, sous `caffeinate -i`, gardes : charge ≤ 6, mémoire libre ≥ 60 %, aucun reste de Playwright.

**Joués : 116 bancs, 52 minutes de bancs. 614 essais verts, 6 rouges, 6 verts au second essai, 14 sautés.**

### Les 6 rouges : tous à `echecsConnus` de la base

| Banc | Essais rouges |
|---|---|
| `je-regarde-recevoir-2026-11-17` | B · 820 × 1180 et B · 1180 × 820 |
| `lot-a-anonymisation-enregistre` | R5, présences par sous-groupe |
| `nous-faisons-recevoir-2026-11-19` | voie des fichiers, 1180 × 820 et 820 × 1180 |
| `palette-evaluation-compacte` | la bulle : toucher un nom ouvre sa description |

Rouges neufs : **0**. Rouges retouchés par la règle 18 : **0**. Aucun rejeu sur `main` n'a été nécessaire.

### Les 6 verts au second essai

| Banc | Essai | Premier essai | Base |
|---|---|---|---|
| `critere-algorithmique-palette` | iPad paysage, la zone ne saute pas | 2,109 px pour 2 | hors base |
| `etats-vides-preparer-copies` | Préparer : le bandeau paraît et part au premier import | délai de 240 s sur la ligne d'autocomplétion de l'étudiant·e ; vert en 11 s au second | hors base |
| `palette-evaluation-compacte` | la bulle d'aide générale du nom | délai de 30 s | intermittent de la base |
| `palette-evaluation-compacte` | la bulle ne dépend pas de la préférence des aides | délai de 30 s | hors base |
| `palette-evaluation-un-defilement-1214` | le geste : la molette | – | hors base |
| `palette-retroaction-compacte` | décocher « Contexte » | – | hors base |

Les quatre derniers sont tombés après la chute de mémoire (65 % et moins). **`etats-vides-preparer-copies` est le seul qui touche un écran du lot** (« Préparer », PR 182), mémoire à 80 % : il n'a PAS été rejoué, faute de mémoire. À rejouer seul, trois fois, après le redémarrage, avant le verdict ; s'il rougit, une fois sur `main`.

### Points d'attention du mandat

- (a) Menu « Actions », texte de la zone de dépôt, carte d'export : aucun banc n'a rougi là-dessus (`liste-*`, `exporter-des-travaux-une-carte-895`, `export-*`, `import-*` verts).
- (b) `photographier-une-copie` sous WebKit, joué pour la première fois : **6 verts**, 9 s.
- (c) « Autres tampons » : `tampons-jamais-effaces-figes-1-279` 8 verts ; les bancs de bibliothèque et de palette de tampons joués sont verts. `emojis-et-syntheses-papier` : 3 verts.
- (d) Rouges connus : conformes à la base.

### La mémoire

| Heure | Banc | Mémoire libre | Pages au compresseur |
|---|---|---|---|
| 21 h 53 | départ | 86 % | 83 000 |
| 22 h 30 | avant `nous-faisons-recevoir-2026-11-19` | 79 % | 659 000 |
| 22 h 31 | après (264 s) | 65 % | 2 152 000 |
| 22 h 46 | après `tampons-observation-lot-1-regler` (244 s) | 58 % | 2 528 000 |

Rien n'est redescendu en trois minutes sans passage. La garde a refusé le banc suivant à 22 h 49 ; rien n'a été lancé depuis.

### Les 50 bancs NON joués

Six de la liste par nom : `tampons-observation-lot-2-observer`, `tampons-observation-lot-3-production`, `travaux-lecture-brute-autres-cours`, `verrou-palette-annotation-1024`, `visionneuse-anonymisation-garde-la-copie-1122`, `visionneuse-pdf-worker-echec-non-memorise`.

Les 44 de la liste par fichier touché, aucun joué : `aide-lot-2c-1152`, `archivage-non-verrouillees`, `audit-parcours-sommatif-2026-09-24`, `barre-outils-compacte`, `calcul-hybride-fiche-deux-blocs`, `carrousel-apres-remplacement-2026-11-15`, `codes-par-grille-gabarit`, `codes-touche-est-le-numero`, `critere-algorithmique-calculs-4a`, `-4b`, `-4c`, `critere-algorithmique-dit-vrai`, `critere-algorithmique-etape-0`, `critere-algorithmique-mots`, `critere-algorithmique-tables-de-cas-3b`, `editeur-pages-definition-2026-11-15`, `effacer-la-page-confirmation-2026-11-15`, `eleve-supprime-masque-1013`, `erreurs-saisie-manuelle-preservee`, `evaluation-911-relire-sans-copie`, `evaluation-920-naviguer-sans-copie`, `evaluation-926-consulter-enregistrer-grise`, `evaluation-lot-2026-11-27`, `evaluer-un-doigt-ne-ramene-pas-1217`, `groupe-cours-sans-ses-eleves-1038`, `je-regarde-cibles-2026-11-23`, `je-regarde-commentaires-2026-11-22`, `je-regarde-lire-ta-classe-2026-11-22`, `jetons-par-defaut-29-oct`, `jeu-fourni-operations-2026-11-25`, `lot-i-bis-anciens-fichiers-s-ouvrent`, `materiel-devis`, `ortho-lot-3-navigation-et-menu`, `ortho-menu-vue-orthopedagogie`, `pages-sans-emboitement-2026-11-07`, `parcours-8-commentaires-2026-11-09`, `perspective-coins-2026-11-17`, `planif-barre-lot3`, `planif-memos-canevas`, `pratique-std-voyage`, `reunir-en-une-copie-1231`, `source-unique-codes`, `tableau-de-notation-1`, `un-mot-pour-ton-etudiant`.

## Reprise

L'outillage et l'état sont hors dépôt, dans `~/Library/Caches/labo-codex-verdict/assemblage-1.282.0/` (survit au redémarrage) : `balayage.sh` reprend où il s'est arrêté (`balayage.tsv` garde les 116 lignes, `balayage.txt` la liste, `journaux/` un journal par banc, `bilan.mjs` classe les rouges contre la base).

Après le redémarrage, deux chemins, au choix de Grégoire :

1. finir les 50 bancs et rejouer `etats-vides-preparer-copies` (une vingtaine de minutes selon les durées de la 1.281.0), puis le verdict s'il reste plus de 80 % de mémoire, sinon un redémarrage de plus ;
2. rejouer seulement `etats-vides-preparer-copies` et les 6 bancs restants de la liste par nom, puis le verdict, qui joue de toute façon les 44 autres.

Observation de la session, pas une consigne : le 10 déc. (1.271.0), un balayage suivi du verdict sans redémarrage n'a pas tenu ; `je-regarde-lire-ta-classe` (dans les 44) coûte à lui seul une dizaine de points.

## 4. Suite du balayage et règle 18 (21 déc., après le redémarrage de 3 h 48)

Seconde voie retenue : `etats-vides-preparer-copies` rejoué seul, les 6 bancs restants de la liste par nom, puis le verdict (qui joue les 44 bancs de la liste par fichier).

**Les 6 bancs restants de la liste par nom : tous verts** (`tampons-observation-lot-2-observer` 17, `tampons-observation-lot-3-production` 18, `travaux-lecture-brute-autres-cours` 1, `verrou-palette-annotation-1024` 6, `visionneuse-anonymisation-garde-la-copie-1122` 2, `visionneuse-pdf-worker-echec-non-memorise` 1). Balayage par nom : 122 bancs sur 122.

**Trois cas de la règle 18, point 1** (rouge aussi sur `main` à un taux comparable, aucun fichier du lot, aucun sens fixé par Grégoire). Chacun entre à `echecsIntermittents` de `scripts/playwright-baseline.json` avec sa mesure, et au BACKLOG. Arbre témoin : `origin/main` = `67cbc6ff5`, détaché, mêmes dépendances.

| Fiche | Banc | Où il a rougi | Mesure sur l'assemblage | Mesure sur `main` | Commit |
|---|---|---|---|---|---|
| #1358 | `etats-vides-preparer-copies` (1 essai) | balayage du 20 déc. (vert à la reprise) | seul, sans reprise : 2 rouges sur 3 | seul, sans reprise : 3 rouges sur 3, même erreur (ligne 117, la ligne d'autocomplétion de l'étudiant·e ne paraît pas) | `01b578e18` |
| #1359 | `comptes-erreurs-stock-1142` (4 essais) | 4a du premier départ (un rouge aux deux essais) | seul, 6 passages sans reprise : 17 rouges sur 30 | 14 rouges sur 30, même erreur (des clés du démarrage dans le relevé d'écritures) | `0b1dbab8d` |
| #1360 | `parcours-5-nous-faisons` à 1180 × 820 | 11a du deuxième départ (« 3 sur 8 » pour « 4 sur 8 », puis délai de 300 s) | seul : vert ; après ses deux voisins du 11a, × 2 sans reprise : 2 verts sur 2 | seul : vert ; après ses deux voisins, × 2 : 1 rouge sur 2 (délai de 300 s) | `3a23ea979` |

Le cas #1358 touche un écran du lot (« Préparer ») : c'est sa mesure sur `main`, sans la 1.282.0, qui l'écarte du lot. À dire : #1358 et #1359 étaient verts au verdict de la 1.281.0 le 20 déc. et rougissent le 21 sur `main` sans changement de code ; la cause n'a pas été cherchée (hors du lot), les fiches le notent. Les trois sont passés verts au verdict final.

## 5. Verdict complet sous WebKit (21 déc.)

Outil `verdict-pas-a-pas.mjs`, 20 morceaux en demies, un demi-morceau à la fois, au premier plan, sous `caffeinate -i`, gardes : charge ≤ 6, mémoire libre ≥ 60 %, aucun reste. Sans chien de garde (commande directe), les gardes vérifiées avant chaque passage.

| Départ | Sommet | Joué | Fin |
|---|---|---|---|
| 1 | `01b578e18` | 1a à 4a (7) | rouge hors base au 4a : #1359, sommet changé |
| 2 | `0b1dbab8d` | 4b à 8b (9), garde de mémoire à 5 h 30 (44 % après `je-regarde-commentaires`) ; redémarrage à 7 h 17 ; 1a à 4a, 9a à 11a (12) | rouge hors base au 11a : #1360, sommet changé |
| 3 | `3a23ea979` | les 40, les 19 jamais vus d'abord (11b à 20b), puis 1a à 11a ; 8 h 30 à 11 h 22 | **jeton vert** |

**Jeton : `3a23ea97`, code 0 : 2 291 essais en 20 morceaux, 2 239 verts, 30 au second essai, 22 rouges (22 connus), 67 sautés.** Rouges neufs : 0.

Les 22 rouges, tous à `echecsConnus` : `accueil-epure` (pied de page), `aide-lot-2c-bis-1152`, `demo-deja-ouverte-troisieme-groupe` × 2, `groupe-nomme-son-cours-872b`, `je-regarde-commentaires` × 2, `je-regarde-lire-ta-classe` × 2, `je-regarde-recevoir` × 2, `lot-a-anonymisation-enregistre`, `nous-faisons-recevoir` × 2, `palette-evaluation-compacte`, `parcours-8-commentaires`, `perspective-coins`, `pied-de-page-et-assistance` × 4, `profil-942-lecon-manquee`. `pratique-restee-en-denotation` (intermittent) et `ortho-parcours-ouvrir-ton-service` à 1180 × 690 (#1357) : verts cette fois.

Le jugement dit deux essais « réparés » parmi les connus (`carte-aide-materiel` I1 à 1180 × 820, `nous-faisons-evaluer` à 1180 × 820) : laissés à la base, non touchés par cette session.

Mémoire au troisième départ : 85 % à 83 % d'un bout à l'autre, 81 % à la fin. Trois demi-morceaux ont dépassé 8 min (1a 522 s, 13a 551 s, 9a 583 s) et un 16 min (20a, 980 s, `nous-faisons-recevoir`) : des essais figés puis verts à la reprise ou connus.

Points d'attention du mandat au verdict : `photographier-une-copie`, `tampons-jamais-effaces-figes-1-279`, les bancs de liste, d'export, d'import et de tampons sont verts ; aucun cas 2.

## 6. FINAL : mise en ligne (21 déc., 11 h 26 à 11 h 40)

Accord de Grégoire à la session du Mac : « oui, mets en ligne » (fil du projet, 21 déc. 11 h 24).

- `origin/assemblage/1.282.0-2026-12-21` : `35f43187c` → `57115c779`, sans force.
- `origin/main` : `67cbc6ff5` → `3a23ea979` (le commit jugé ; le crochet : « verdict vert à jour pour ce commit »), puis → `57115c779` (le rapport seul ; « sans objet »). Deux avances rapides, sans force.
- Netlify : déploiement de production `6b29539bfafe1a1131148dd7`, `commit_ref` `57115c779`, prêt à 11 h 28. `version.json` servi par son permalien : 1.282.0, build 1220-2141. Six fichiers servis comparés au commit, identiques (`index.html`, `version.js`, `js/photo-copie.js`, `js/travaux-outils.js`, `js/travaux-archivage.js`, `js/liste-evaluations.js`).
- Demandes 182 et 183 : GitHub les marque fusionnées (11 h 27) ; aucun commentaire à ajouter.
- RELAIS écrit sur `main` avec ce FINAL.
- Arbres `../labo-codex-1.282.0-temoin-main` et `../labo-codex-1.282.0` retirés s'ils sont propres (dit au relais du fil).

La section « Reprise » plus haut est périmée : le balayage et le verdict sont finis.
