# Rapport — assemblage 1.268.0 (7 décembre 2026)

**Dernier relais (7 déc., 21 h 50) : 1.268.0 SUR `main` ET EN LIGNE.** Reprise après l'arrêt de 17 h 25 (§ 8) : le correctif de la demande n° 92 réuni (`e5880ccff`, build `1207-1742`), le banc de l'arrêt vert deux fois sous WebKit, balayage large sans rouge neuf, verdict WebKit complet du Mac vert (18 rouges, tous connus). `main` avancé de `f13567d70` à `e5880ccff` ; Netlify `6b176f315eb6f0c76b4c059e`. Aucun cas de délégation. Les § 1 à 7 décrivent la passe de 16 h 34, arrêtée ; ils sont gardés tels quels.

## 1. Ouverture

Première session (16 h 25) : arrêtée avant de jouer quoi que ce soit, le Mac n'étant pas redémarré (mémoire libre 51 %, Chrome, Teams et l'application Claude ouverts). Elle avait créé l'arbre à part.

Seconde session (16 h 34), celle de ce rapport :

- `origin/main` = `f13567d70` ; sommet de `origin/assemblage/1.268.0-2026-12-07` = `4f8cd7ce2` ; base commune `f13567d70` (avance rapide possible). Conformes au mandat.
- Arbre `../labo-codex-assemblage-1.268.0`, branche locale `assemblage/1.268.0-2026-12-07`, à `4f8cd7ce2`, à jour avec origin. **Écart unique avec le mandat : l'arbre existait déjà** (première session) ; il n'a pas été recréé.
- `version.json` : 1.268.0, build `1207-1622`.
- Mac redémarré à 16 h 33 min 14 s ; secteur (batterie 82 %) ; mémoire libre 89 %, « Pages stored in compressor » : 0.
- Applications ouvertes : OneDrive, Little Snitch (agent). Chrome, Teams, Drift, l'application Claude : absents.
- Charge de 124 au sortir du redémarrage ; premier passage lancé à 16 h 38, charge 5,5.

## 2. Vitest

- Suite entière, depuis `tests/` : **1 025 fichiers, 13 894 / 13 894**, 56 s (16 h 38). Même compte que dans le nuage.
- Bancs d'équivalence, au chiffre près : cumulative **96 cas** (10 élèves), hybride **213 cas** (8 élèves) ; 330 essais verts. La branche ne modifie ni l'un ni l'autre.

## 3. Balayage large (règle 17)

**98 bancs** de `tests/integration` (sur 463), joués un à un sous WebKit, sous `caffeinate -i`, gardes de charge (6) et de mémoire (60 %) avant chacun : les noms contenant l'un des 21 mots du mandat, plus les 16 bancs ajoutés ou modifiés par la branche. De 16 h 44 à 17 h 23 ; 37 min de jeu. Mémoire libre de 87 % à 69 %.

Essais : 533 verts, 8 verts au second essai, 15 sautés, **7 rouges, sur 5 bancs**.

| Banc | Essais rouges | À la base ? |
|---|---|---|
| `aide-lot-2c-bis-1152` | 1 | connu |
| `carte-aide-materiel-2026-11-13` | 1 (I1, 1180 × 820) | connu |
| `demo-deja-ouverte-troisieme-groupe-2026-11-23` | 2 | connus |
| `je-regarde-lire-ta-classe-2026-11-22` | 2 (B, les deux formats) | connus |
| `ortho-parcours-ouvrir-ton-service` | 1 (« un service déjà créé ») | **hors base** |

Verts au second essai, non examinés (ils ne sont pas rouges) : `carte-aide-materiel` I4 820 × 1180 ; `en-tete-epure-2026-11-07` (la rangée d'onglets qui déborde) ; `entree-demo-2026-11-30` (4 essais) ; `palette-retroaction-compacte` (décocher « Contexte ») ; `parcours-1-et-2-2026-11-08` (le panneau). Aucun de ces bancs n'a d'entrée à la base, sauf `carte-aide-materiel`. Le verdict complet, quand il sera joué, dira s'ils se répètent.

### Le rouge hors base

`ortho-parcours-ouvrir-ton-service.spec.js`, « un service déjà créé › lancé du menu de la vue… », à 1366 × 768. Rouge aux deux essais (délai de 120 s), à la ligne 434 : `#menu-ortho-etendue` ne reçoit pas le clic, la bulle du parcours « intercepts pointer events ». Cette ligne du banc est la même que sur `main`.

Mesures, à l'étape 8 du parcours (« Une observation »), le menu ouvert :

| | Bulle (gauche, haut, droite, bas) | Menu ouvert | Essai |
|---|---|---|---|
| `main` (`f13567d70`) | 978, 92, 1358, 400 | 580 à 790 en x ; « Vue étendue » à 587, 122, 783, 174 | vert (8 s) |
| Branche (`4f8cd7ce2`) | 978, 92, 1358, 400 | 1129 à 1325 en x, 78 à 319 en y ; « Vue étendue » à 1129, 267, 1325, 319 | rouge, 2 fois |

- **Fait** : la bulle est au même endroit des deux côtés ; c'est le menu qui a changé de place. Sur la branche, le bouton du menu est à droite (x 1286 à 1332) et son panneau s'ouvre entièrement sous la bulle, qui passe devant lui et prend les clics. Les z-index calculés disent pourtant menu 10 000, bulle 9 002 : l'en-tête forme sans doute son propre contexte d'empilement (inférence, non vérifiée dans le CSS).
- **Fait** : la capture le montre – du menu ouvert, on ne voit qu'un liseré au-dessus de la bulle. Aucune de ses lignes (Assistance, Aide, Signaler, Soutenir, Vue étendue) n'est atteignable tant que la bulle est là.
- **Inférence** : c'est l'effet de la demande n° 92 (la navigation et le menu de la vue d'orthopédagogie déplacés dans l'en-tête). Le rapport du lot dit que ce banc a été joué sous Chromium seulement, à 1180 et à 820 px ; cet essai est à 1366 px.
- Portée : mesuré à 1366 × 768 seulement, à l'étape 8. Les autres étapes et les autres largeurs n'ont pas été mesurées.

## 4. Verdict WebKit — non joué

Le balayage a rendu un rouge qui arrête (§ 6). Aucun demi-morceau n'a été lancé ; l'état de l'outil du verdict est resté celui de la 1.267.0.

## 5. Issue

**Rien n'est parti.** `main` = `f13567d70`, `version.json` en ligne inchangé, aucun push sur `main`, aucun déploiement. Les demandes n° 90 à 93 restent ouvertes. `RELAIS.md` n'a pas été touché (il vit sur `main`).

## 6. Cas de délégation (règle 18)

- **Cas 1 (rouge aussi rouge sur `main`)** : aucun cas neuf. Les six essais rouges des quatre premiers bancs sont déjà des rouges connus de la base ; rien n'y a été ajouté.
- **Cas 2 (retouche de banc seule)** : aucun.
- **Cas 3 (tout autre rouge arrête)** : `ortho-parcours-ouvrir-ton-service`. Vert sur `main`, rouge deux fois sur la branche, dans un banc et sur des fichiers servis de la demande n° 92, avec un effet visible à l'écran. Ni le cas 1 ni le cas 2 ne s'appliquent.

### Recommandation

Corriger dans le lot de la demande n° 92, pas dans le banc : le banc dit vrai. Deux remèdes possibles, à choisir par la session du lot :

1. le menu de l'en-tête passe devant la bulle du parcours quand il est ouvert (empilement) ;
2. la bulle s'écarte, ou se replie, à l'ouverture du menu.

Le premier est le plus étroit (mon avis, à faire relire). Dans les deux cas, ajouter au banc un essai qui ouvre le menu pendant une bulle aux largeurs du parcours, et le jouer **sous WebKit** avant la réunion suivante. Le sommet changera : la release 1.268.0 (build `1207-1622`) sera à reprendre selon la procédure, et le balayage et le verdict repartent de zéro.

## 7. Traces

Hors dépôt, dans `~/Library/Caches/labo-codex-verdict/assemblage-1.268.0/` : `balayage.txt` (les 98 bancs), `balayage.tsv` (code, heure, durée, mémoire, résultat de chacun), `out-<banc>.log`, `vitest.log`, `equivalence.log`, `classer.mjs` (comparaison des rouges à la base), `balayage.sh`, `bulle-couvre-menu-1366x768.png` (la capture).

Deux copies temporaires du banc (`zz-mesure-tmp.spec.js`) ont servi aux mesures du § 3, dans l'arbre d'assemblage et dans celui de la 1.267.0 (à `f13567d70`) ; retirées aussitôt, les deux arbres sont propres.

## 8. Reprise (7 déc., 18 h 03 à 21 h 50)

Mandat de reprise après le correctif du lot de la demande n° 92 (`cf429ba39` + `de7da8a56` : dans la vue d'orthopédagogie, tant que le panneau du menu est ouvert, l'en-tête passe à z-index 9003, devant la bulle à 9002 ; une règle dans `css/orthopedagogie.css`). Ni la réunion ni la release n'ont été refaites ici.

### 8.1 Ouverture

- `git fetch` : `origin/assemblage/1.268.0-2026-12-07` = `e5880ccff`, `origin/main` = `f13567d70`. Conformes au mandat, aucun écart.
- Arbre `../labo-codex-assemblage-1.268.0` : avance rapide de `981f3912e` à `e5880ccff` (4 commits), arbre propre. `version.json` : 1.268.0, build `1207-1742`.
- 18 h 03, Mac allumé depuis 1 h 30 (redémarré à 16 h 33), secteur (batterie 80 %), mémoire libre 80 %, charge 1,6. Applications ouvertes : OneDrive, Siri. Chrome, Teams, Drift et l'application Claude : absents.

### 8.2 Le banc de l'arrêt, puis Vitest

- `ortho-parcours-ouvrir-ton-service` seul, sous WebKit, deux fois (18 h 03 et 18 h 05) : **5 verts sur 5 les deux fois**, sans second essai.
- Vitest entier, depuis `tests/` (18 h 06) : **1 025 fichiers, 13 894 / 13 894**, 54 s. Même compte que dans le nuage.
- Bancs d'équivalence : cumulative **96 cas** (10 élèves), hybride **213 cas** (8 élèves), 330 essais verts. Les deux fichiers sont identiques à ceux de `main`.

### 8.3 Balayage large (règle 17), repris de zéro

La liste reconstruite sur le nouveau sommet (les 21 mots, plus les 16 bancs ajoutés ou modifiés par la branche) est identique à celle de 17 h : **98 bancs** sur 463. Un à un sous WebKit, sous `caffeinate -i`, gardes de charge (6) et de mémoire (60 %). De 18 h 08 à 18 h 40 ; 31 min de jeu. Mémoire libre de 81 % à 68 % au plus bas, revenue à 80 % à la fin.

Essais : 535 verts, 7 verts au second essai, 15 sautés, **6 rouges sur 4 bancs, tous connus de la base** : `aide-lot-2c-bis-1152` (1), `carte-aide-materiel-2026-11-13` (I1, 1180 × 820), `demo-deja-ouverte-troisieme-groupe-2026-11-23` (2), `je-regarde-lire-ta-classe-2026-11-22` (B, les deux formats). Ce sont les mêmes qu'à 17 h, moins le rouge de l'arrêt : `ortho-parcours-ouvrir-ton-service` est vert.

Verts au second essai, comparés à `main` avant le verdict, comme le mandat le demandait :

| Banc | Branche, 17 h | Branche, 18 h | `main` (`f13567d70`), 2 passages |
|---|---|---|---|
| `entree-demo-2026-11-30` | 4 au second essai | 4 | 4, puis 4 |
| `palette-retroaction-compacte` | 1 | 1 | 1, puis 1 |
| `parcours-1-et-2-2026-11-08` | 1 | 1 | 1, puis 1 |
| `aide-exporter-archiver-893` | vert | 1 | vert, puis 1 |
| `carte-aide-materiel` I4, `en-tete-epure-2026-11-07` | 1 chacun | verts | non rejoués |

- **Fait** : les trois premiers repassent au second essai à chaque passage, sur `main` comme sur la branche, avec les mêmes essais. Ce comportement ne vient pas de la branche.
- **Fait** : aucun n'est rouge (ils passent à la reprise) ; la règle 18, cas 1, vise un rouge hors base. Rien n'a donc été ajouté aux intermittentes de la base.
- **Inférence** : un premier essai qui échoue à tout coup n'est pas un hasard de charge ; ces trois bancs ont sans doute un défaut d'ordre au premier lancement (non cherché, hors du mandat). Issue : inscrire et continuer, si Grégoire le veut au BACKLOG ; rien n'a été inscrit d'office.

### 8.4 Verdict WebKit complet

Sur `e5880ccff`, de 18 h 45 à 21 h 43, 40 demi-morceaux, un à la fois, sous `caffeinate -i` ; 150 min de jeu. **Code 0. 2 133 essais : 2 086 verts, 29 au second essai, 18 rouges, tous connus de la base, aucun neuf ; 67 sautés.** Jeton écrit pour `e5880ccff`.

- **Mémoire** : libre de 81 % à 79 % sur tout le verdict, compresseur de 1 052 à 948 Mo. La garde (60 %) n'a jamais refusé ; aucun redémarrage.
- **Le chien de garde (8 min) a coupé trois demi-morceaux**, mémoire et charge normales à chaque fois, rejoués par la commande directe (`node verdict-pas-a-pas.mjs <racine> jouer <k> 20 <a|b>`), gardes relevées à la main avant et après : 5b (582 s, plus long que le chien de garde), 11a (272 s au rejeu : le premier passage s'était figé), 17b (489 s). 8b par la commande directe d'emblée : 416 s, vert.
- **Rouges, par banc** (18, tous à `echecsConnus`) : `aide-lot-2c-bis-1152`, `carte-aide-materiel` I1, `demo-deja-ouverte-troisieme-groupe` (2), `groupe-nomme-son-cours-872b`, `je-regarde-commentaires` (2), `je-regarde-lire-ta-classe` (2), `je-regarde-recevoir` (2), `lot-a-anonymisation-enregistre` R5, `nous-faisons-recevoir` (2), `palette-evaluation-compacte`, `parcours-8-commentaires` (820 px), `perspective-coins` A2, `profil-942-lecon-manquee`.
- **Verts au second essai** : 29 (25 à la 1.267.0). Un vert à la reprise ne bloque pas ; la liste est dans le jeton (`instables`).

### 8.5 Issue

**La 1.268.0 est partie.**

- `main` : avance rapide de `f13567d70` à `e5880ccff`, poussée le 7 déc. à 21 h 45 depuis cet arbre (`git push origin HEAD:main`). Aucun `--no-verify` ; le crochet a rejoué Vitest ; port 22 sans expiration.
- Netlify : déploiement `6b176f315eb6f0c76b4c059e`, `commit_ref` `e5880ccff`, publié à 21 h 45. Son permalien sert `version.json` 1.268.0, build `1207-1742` ; six fichiers comparés octet pour octet, identiques (`version.js`, `js/main.js`, `js/init-inline.js`, `css/orthopedagogie.css`, `js/changelog-data.js`, `index.html`).
- GitHub marque les demandes n° 90, 91, 92 et 93 comme fusionnées (21 h 45).
- Verdict de GitHub (WebKit Linux) : run 47973335977 en cours à la clôture, non attendu.

### 8.6 Cas de délégation (règle 18)

- **Cas 1** : aucun. Aucun rouge hors base, ni au balayage ni au verdict ; la base n'a pas bougé.
- **Cas 2** : aucun. Aucun banc retouché.
- **Cas 3** : aucun dans cette reprise. Celui de 17 h 25 (§ 6) est levé par le correctif du lot, vérifié deux fois sous WebKit avant tout le reste.

### 8.7 Non jugé

Safari réel et l'iPad ; `app.codexnumeris.org` lui-même (derrière Cloudflare Access, non contourné). Le correctif de l'empilement est mesuré à 1366 × 768 par le banc ; les autres largeurs ne le sont que par les essais existants du banc.

### 8.8 Traces

Dans `~/Library/Caches/labo-codex-verdict/assemblage-1.268.0/` : la passe de 17 h rangée dans `passe-1-4f8cd7ce2/` ; pour la reprise, `ortho-arret-1.log` et `-2.log`, `vitest.log`, `equivalence.log`, `balayage.tsv`, `out-<banc>.log`, `main-<banc>-<n>.log` (la comparaison à `main`), `rouges.log` (les rouges du verdict classés contre la base), `vr.sh`. Relevés des demi-morceaux : `../passages-verdict.tsv`.
