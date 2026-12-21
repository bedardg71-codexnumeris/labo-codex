# Rapport : assemblage de la 1.282.0 (balayage WebKit, étapes 1 à 3)

Écrit le 20 déc. 2026 vers 22 h 55 (Toronto) par la session du Mac. Mandat : `plans de travail/MANDAT-2026-12-21-assemblage-1.282.0.md`. Le verdict (étape 4) n'est pas commencé.

**État : balayage ARRÊTÉ par la garde de mémoire à 116 bancs sur 166.** Mémoire libre à 58 % (garde à 60 %, jamais forcée). Aucun rouge hors base. Aucun banc retouché (règle 18 : aucun cas). Sommet inchangé : `360b1e5`, plus le commit de ce rapport.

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
