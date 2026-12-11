# Rapport : verdict WebKit et mise en ligne de la 1.272.0

Mandat : `plans de travail/MANDAT-2026-12-10-assemblage-1.272.0.md` et sa reprise du 10 déc., 19 h. Session de Claude Code sur le Mac, du 10 déc. 2026, 14 h 28, au 11 déc., 5 h (Toronto).

**Issue : la 1.272.0 est sur `main` et en ligne.** Verdict WebKit complet VERT sur `5e368bea6` (2 163 essais, 2 121 verts, 26 au second essai, 16 rouges tous à la base, 67 sautés). `main` avancé de `4ef52e342` à `5e368bea6` le 11 déc. à 4 h 42, sur l'accord écrit de Grégoire (« oui on pousse », « feu vert pour la mise en ligne », 2 h 14 et 2 h 15). Netlify : déploiement `6b1bc59b42769ba84ad5819d`, build `1210-1849`. Le détail est au § 13 ; les § 1 à 12 gardent le journal des trois passages, dans l'ordre où ils ont eu lieu.

Ce qui a changé en route, par décision de Grégoire : la demande n° 112 (#1044, boutons à icône seule) est retirée et reportée à la 1.273 (régression mesurée, § 9) ; les jetons par groupe-cours et le renommage en « services adaptés » vont à la 1.273 (§ 6 et 7). Une retouche de banc par délégation (règle 18, point 2, § 11).

Relevés et journaux hors dépôt : `~/Library/Caches/labo-codex-verdict/assemblage-1.272.0/`.

## 1. Ouverture

- `node -v` : v24.18.0 (≥ 22.12).
- `origin/main` = `4ef52e34`, sommet de `origin/assemblage/1.272.0-2026-12-10` = `31b6c82c` : conformes. `merge-base --is-ancestor` réussit.
- 14 h 28, sur secteur, mémoire libre 85 %, Mac allumé depuis 5 h. Chrome, Teams et Drift fermés.
- Arbre `../labo-codex-1.272.0`, branche locale `assemblage/1.272.0-2026-12-10`, `npm ci` fait dans `tests/`.

## 2. Vitest et équivalence

Vitest entier depuis `tests/` : **14 277 / 14 277**, 1 065 fichiers, 47 s (même compte que le nuage). Équivalence : cumulative **109 essais**, hybride **221 essais**, verts, avec les constantes réécrites par la demande n° 114.

## 3. Balayage large (règle 17) : 140 bancs joués sur 191, arrêté

Liste : 191 bancs (les 26 mots du mandat, plus les 33 bancs ajoutés ou modifiés par la branche, joués en premier). Un à un, sous `caffeinate -i`, gardes de charge et de mémoire avant chaque banc.

**Aucun rouge neuf sur les 140 bancs joués. Les 33 bancs de la branche sont tous joués.**

Rouges, tous à la base (`scripts/playwright-baseline.json`) :

| Banc | Essai | Statut |
|---|---|---|
| `barre-outils-compacte` | 284, « chronomètre affiché » | connu (nommé au mandat) |
| `palette-evaluation-compacte` | 308 | connu (nommé au mandat) |
| `parcours-8-commentaires` | 623, 820 px, aucun avis ne couvre la bulle | connu (famille E) |
| `demo-deja-ouverte-troisieme-groupe` | 56, 1180 × 900 (820 × 1180 vert au second essai) | connus (famille E) |

`parcours-2-ma-classe` (nommé au mandat comme rouge connu) : 4 verts, 1 sauté.

Verts au second essai, comparés à `main` (`4ef52e342`, arbre `../labo-codex-1.271.1`), sans reprise :

| Banc, essai | Assemblage | `main` | Lecture |
|---|---|---|---|
| `evaluer-868-avec-ou-sans-copie` 210 (banc modifié par la branche, pas cet essai) | fichier entier : 1ᵉʳ essai rouge 4 / 4 ; essai seul : 20 / 20 rouges | 3 / 3 ; 20 / 20 | identique, déjà toléré à la 1.271.0 ; dépend de l'ordre des essais |
| `ortho-menu-vue-orthopedagogie` 112 | 3 rouges sur 42 passages | 3 sur 41 | intermittent sur `main` aussi, taux comparable |

Verts au second essai, **pas encore comparés à `main`** (faute de mémoire), aucun de ces bancs n'est modifié par la branche : `carte-aide-materiel` 576 (deux formats ; déjà vu à la 1.271.0), `entree-demo-2026-11-30` 159 (trois formats ; déjà vu), `palette-retroaction-compacte` 239 (déjà vu), `copie-demo-bibliotheque-31-oct` 51, `critere-algorithmique-palette` 169, `palette-evaluation-compacte` 371, `palette-evaluation-un-defilement-1214` 196, `parcours-5-monter-ton-cours` 425 (à la base), `parcours-4-recevoir-et-rendre` 155 (au passage figé seulement).

Issue de la trouvaille `evaluer-868` 210 (rouge seul 20 / 20 sur `main`) : **inscrire et continuer**, hors du lot ; pas inscrite au BACKLOG dans ce passage (aucun commit avant le verdict).

### Le gel et l'arrêt

- 15 h 30 : `parcours-4-recevoir-et-rendre` figé 6 min au troisième essai, mémoire libre 76 % → 65 %, compresseur à 1,34 M pages. Passage arrêté à la main. Rejoué seul : **4 / 4 verts** en 109 s, 68 % → 68 %.
- 15 h 40 : `parcours-5-monter-ton-cours` (138 s) : 68 % → **60 %**, compresseur à 2,07 M pages, sans redescente.
- À 60 %, la garde de l'outil du verdict est au seuil : arrêt, sans forcer. Même phénomène que les 4, 8 et 10 déc. (le compresseur ne rend la mémoire qu'au redémarrage).

Coût des mesures de comparaison (quelque 200 passages d'essais répétés sur deux arbres) : de 81 % à 76 %.

## 4. Reprise, après redémarrage du Mac

1. Attendre que la charge retombe sous 6.
2. Finir le balayage : 51 bancs restants (`balayage.sh` reprend où il s'est arrêté ; chien de garde de 7 min par banc ajouté). Restent surtout les bancs `parcours-*`, `pratique*`, `profil*`, `reserve*`, `standards*`, `suivi*`.
3. Verdict complet, sommet inchangé (`31b6c82c`), `LABO_RACINE=../labo-codex-1.272.0`, en commençant par `pas.sh 1 a` (remise à zéro de l'état).

Question ouverte pour l'ordre : avec 51 bancs de balayage avant le verdict, la mémoire peut manquer de nouveau vers le morceau 4 (mesuré les 9 et 10 déc.). Un second redémarrage entre le balayage et le verdict peut être nécessaire.

## 5. Nouvelles

Titre et huit lignes de la 1.272 soumis à Grégoire le 10 déc. à 15 h 15, tels qu’au sommet `31b6c82c` ; réponse à 15 h 16 : « Tel quel ». Le commentaire de `js/changelog-data.js` (« PROPOSÉS ») n’est pas retouché ici : le fichier est servi et le sommet reste celui du mandat ; à mettre à jour à la consigne de mise en ligne.

## 6. Décision de Grégoire sur #1043 (10 déc., 15 h 19 à 15 h 22)

La 1.272 sort telle quelle : jetons et jugements rangés par trimestre et par cours. **À partir de la 1.273, ils se rangent par groupe-cours** (« plus simple pour les distinguer »). Sur le stock écrit sous la clé par cours, ses mots : « Il ne faut pas s’en faire avec les anciennes données. Il n’y a pas d’ancien utilisateur sauf moi. » Rien n’est changé au sommet `31b6c82c`. À porter au lot de la 1.273 (répond à la question 2 du rapport #1043).

## 7. Intention notée de Grégoire (10 déc., 15 h 24), hors de la 1.272

Ses mots : « Il nous faudra bientôt renommer le service ortho en “services adaptés” et y mettre l’ortho comme une option parmi d’autres services (travail social, psycho ed, etc). » Rien n’est fait ici : à porter à un lot à venir (les noms que liront les utilisateurs remontent à lui).

Précision de Grégoire (15 h 24) : « Ce sera pour la 1.273. »

## 8. Reprise après redémarrage (15 h 45) et arrêt sur limite d’usage (17 h 12)

- Balayage terminé : **191 / 191**, aucun rouge neuf. Cinquième rouge à la base : `profil-942-lecon-manquee` 122 (famille D). Verts au second essai en plus : `parcours-fleches` 425, `tampons-masques-bibliotheque-1216` 211 (bancs non modifiés par la branche, non comparés à `main`).
- Verdict, sommet `31b6c82c`, état gardé dans `~/Library/Caches/labo-codex-verdict/pw-morceaux/` : **20 demi-morceaux joués sur 40 (1a à 10b)**, mémoire libre 82 %. Rouges : tous à la base (1b, 2a, 6b intermittent de la base, 7a, 8b), SAUF un.
- **Rouge hors base au 10a : `barre-outils-compacte` 284, « à 1180 pt, chronomètre affiché »**, rouge deux fois sur deux, au balayage aussi. Le mandat le nomme « rouge connu sur `main`, hors du lot », mais `scripts/playwright-baseline.json` ne le porte pas (grep vide). Pas encore mesuré sur `main` dans ce passage. `juger 20` rendra donc un verdict rouge tel quel. Règle 18, point 1 : s’il est rouge au même taux sur `main`, il entre à la base avec sa fiche, ce qui change le sommet et coûte une passe complète du verdict ; sinon arrêt.
- Reste à jouer : 11a à 20b (17b en direct), puis `juger 20`. Reprise : `assemblage-1.272.0/tour.sh` (un demi-morceau par appel), `direct.sh 17 b`.

## 9. Reprise du 10 déc., 18 h 41 : le rouge du 10a est une régression du lot #1044. ARRÊT (règle 18, point 3)

Ouverture : sommets inchangés (`31b6c82c`, `main` = `4ef52e34`), secteur, 85 % libres, état du verdict intact (20 / 40).

`barre-outils-compacte` 284 (« à 1180 pt, chronomètre affiché : trois étiquettes entières au moins ») :

| Arbre | Fichier entier | Essai seul |
|---|---|---|
| `main` (`4ef52e34`) | 30 / 30 verts | 5 / 5 verts |
| assemblage (`31b6c82c`) | rouge 2 fois sur 2 (balayage, verdict 10a) | 3 / 3 rouges |
| `origin/lot/boutons-icone-seule-2026-12-10` (`18b9bcfb`) seul | – | rouge |

Erreur : à la position 0 de la rangée des fichiers, **2 étiquettes entières au lieu de 3** (`expect(...).toBeGreaterThanOrEqual(3)`, ligne 298). Bissection des réunions (premier parent, arbre temporaire retiré ensuite) : premier commit rouge `d44970b74`, la réunion de `lot/boutons-icone-seule-2026-12-10` (demande n° 112, #1044). Le lot touche `index.html`, `styles.css`, `js/travaux-outils.js`, `js/travaux-preparation.js`, `js/travaux-ui.js`. Lecture (inférence) : les mots ajoutés aux boutons de la barre d’Annoter prennent la largeur d’une étiquette de copie à 1180 pt, chronomètre affiché.

Le mandat nommait cet essai « rouge connu sur `main` » : mesuré, il y est vert. Ce n’est ni un intermittent ni une retouche de banc seule : arrêt, rien n’est publié. Le verdict reste à 20 / 40 sur `31b6c82c` ; toute correction change le sommet et le fait repartir de zéro.

Recommandation : corriger dans le lot #1044 (rendre la place à la rangée des fichiers à 1180 pt), refaire la réunion, rejouer le balayage des bancs de la barre et de la palette, puis le verdict entier. Ou retirer la demande n° 112 de la 1.272 (la ligne 6 des Nouvelles sort avec elle).

## 10. Reprise sur le nouveau sommet `678c8c97` (10 déc., 18 h 52), demande n° 112 retirée

- Ouverture : `origin/assemblage/1.272.0-2026-12-10` = `678c8c97`, `main` = `4ef52e34`, avance rapide de l’arbre, build `1210-1849`, secteur, 82 % libres (Mac allumé depuis 3 h, première moitié de verdict déjà jouée dessus).
- Vitest entier : **14 277 / 14 277** ; équivalence 109 et 221 verts.
- Balayage ciblé : **39 bancs sur 39, aucun rouge neuf**. `barre-outils-compacte` : **30 / 30 verts** (l’essai « à 1180 pt, chronomètre affiché » compris). Seul rouge : `palette-evaluation-compacte` 308, à la base. Verts au second essai : `evaluer-868` 210 (identique sur `main`), `palette-evaluation-un-defilement-1214`, `palette-retroaction-compacte`, `planif-palette-compacte`, `presences-lot-d-enregistrement`.
- Verdict, sommet `678c8c97` : 1a (191 s, 79 → 77 %) et 1b (265 s, **77 → 69 %**, compresseur de 1,9 à 3,3 Go) joués ; 1b : rouge connu `demo-deja-ouverte-troisieme-groupe`. **Suspendu à 2 / 40 à 19 h 15** : la mémoire fond de huit points par demi-morceau, les 38 restants ne tiendront pas au-dessus de la garde de 60 %. Redémarrage demandé ; reprise au 2a, sommet inchangé, état gardé.

## 11. Verdict du sommet `678c8c97` (10 déc., 19 h 32 à 22 h 13, après redémarrage) : rouge sur un seul banc, en retard sur #1176

40 demi-morceaux joués d’une traite, mémoire libre de 88 à 80 %. 2a et 20b coupés par le chien de garde de 8 min (durées normales : 515 s et 650 s) et rejoués par la commande directe ; le zip tronqué du 2a, illisible par `merge-reports`, est mis de côté dans `coupes/`.

Jugement (`juger 20`) : **2 163 essais, 2 112 verts, 32 au second essai, 19 rouges dont 17 connus, 67 sautés**. Deux rouges neufs, le même essai en deux formats : `fiche-composee-2026-12-02` › « A · chaque forme montre exactement ses réglages, au toucher ». Vert sur `main` (7 / 7), rouge sur l’assemblage (2 / 7), de façon franche. Cause : le lot #1176 (demande n° 114) ajoute le réglage `mat-sort-non-recevable` à la fiche de toutes les familles sauf la dénotation et « Par standards » ; la liste attendue du banc ne le portait pas. `barre-outils-compacte` : vert (10a vert).

**Délégation, règle 18, point 2** (retouche de banc seule, aucun fichier servi ne change, aucun sens fixé par Grégoire n’est touché : la liste suit `FAMILLES_SANS_REGLE_NON_RECEVABLE_MAT`) : commit local `5e368bea6`, le réglage entre aux attentes de CG, CP, CPJ, HY et SP, pas de DE ni de ST. Preuve : rouge avant, 7 / 7 deux fois sans reprise après ; Vitest 14 277 / 14 277. Le sommet change : le verdict repart de zéro sur `5e368bea6` (22 h 20).

## 12. Verdict du sommet `5e368bea6` : suspendu à 2 / 40 (10 déc., 22 h 26), redémarrage demandé

1a (192 s, 80 → 81 %) et 1b (261 s, **81 → 72 %**, compresseur de 1,2 à 2,7 Go) joués, verts ou connus. Même signature qu’à 19 h 15 : sur un Mac qui a déjà porté un verdict entier, le 1b coûte neuf points et la suite ne tient pas au-dessus de la garde (mesuré aussi le 9 déc. : 53 % au 4a). Arrêt avant le gel, garde non forcée. État gardé ; reprise au 2a après redémarrage, sommet `5e368bea6` inchangé (commit local, non poussé).

## 13. Verdict VERT sur `5e368bea6` et mise en ligne (11 déc., 2 h 18 à 4 h 50)

- **Verdict** : Mac redémarré à 2 h 13, secteur, 88 % libres. 2a à 20b joués d'une traite, mémoire de 88 à 83 %, aucune garde, aucune coupure (2a, 8b, 16a et 20b par la commande directe : 494, 434, 446 et 648 s). `juger 20` : **code 0, 2 163 essais, 2 121 verts, 26 au second essai, 16 rouges tous connus, 67 sautés ; aucun rouge neuf**. Deux réparés selon la base (`carte-aide-materiel` I1, `nous-faisons-evaluer` 1180), comme aux versions précédentes. Deux rouges intermittents de la base ont paru : `pratique-restee-en-denotation` (au passage du 10 déc.) et `grilles-sous-criteres-condense` (10b).
- **Accords de Grégoire, dans ses mots, reçus dans le fil** : « oui on pousse » (2 h 14, la branche d'assemblage) ; « feu vert pour la mise en ligne » (2 h 15).
- **Poussées**, depuis `../labo-codex-1.272.0`, aucun `--no-verify` : `origin/assemblage/1.272.0-2026-12-10` de `678c8c974` à `5e368bea6` ; puis `origin/main` de `4ef52e342` à `5e368bea6`, en avance rapide (gardes vérifiées juste avant : `main` et le bout de la branche n'avaient pas bougé).
- **Netlify** : déploiement `6b1bc59b42769ba84ad5819d`, `commit_ref` `5e368bea6`, publié le 11 déc. à 4 h 43. Son permalien sert `version.json` 1.272.0, build `1210-1849`. `js/changelog-data.js`, `index.html`, `styles.css`, `js/pratiques-gestion.js` et `js/orthopedagogie/vue-orthopedagogie.js` comparés octet pour octet au sommet. La ligne des boutons est absente des Nouvelles servies.
- **Bandeau du déménagement** : aucun fichier qui le nomme ne change entre la 1.271.1 et la 1.272.0 (`git diff 4ef52e34 5e368bea -G demenagement` : vide) ; il reste masqué (`u-hide`), comme à la 1.271.1.
- **Complexité** (1.271.1 → 1.272.0, `node tests/unit/_helpers/complexite.js`) : au-dessus de 15, 428 → 427 ; somme 10 767 → 10 748 ; au-dessus de 30, 73 → 73 ; fichiers au-dessus de 1 000 lignes, 48 → 50 ; lignes de code 185 872 → 187 248.
- **Non jugé** : Safari réel et l'iPad ; `app.codexnumeris.org` lui-même (derrière Cloudflare Access, non contourné) ; le verdict de GitHub.

### Ce qui reste, inscrit ici faute de fiche (rien corrigé)

1. `barre-outils-compacte` 284 : rouge avec le lot #1044, vert sans lui. À régler dans le lot avant la 1.273 (deux étiquettes de copies au lieu de trois à 1180 pt, chronomètre affiché).
2. `evaluer-868-avec-ou-sans-copie` 210 : rouge 20 fois sur 20 joué seul, sur `main` aussi ; vert au second essai dans son fichier. Dépend de l'ordre des essais.
3. `ortho-menu-vue-orthopedagogie` 112 : intermittent, 3 sur 42 sur l'assemblage, 3 sur 41 sur `main`.
4. Le commentaire de l'entrée 1.272 de `js/changelog-data.js` dit encore « proposés » pour des lignes que Grégoire a validées (« Tel quel », 10 déc.) : à mettre à jour à la prochaine release.
5. Mémoire du Mac : un second verdict sans redémarrage perd neuf points dès le 1b (mesuré deux fois, 19 h 15 et 22 h 26). Un verdict par redémarrage.
6. Demandes GitHub n° 102 à 116, lues le 11 déc. à 4 h 55, aucune fermée à la main : onze dans `main` et affichées « fusionnées » (103, 104, 105, 107, 108, 109, 111, 113, 114, 115, 116) ; la n° 112 affichée « fusionnée » d'office parce que ses commits sont dans l'histoire, alors que `6e7c01c31` en retire le contenu (la 1.273 demandera une demande neuve, qui défait ce retrait) ; les n° 102, 106 et 110, brouillons, ouvertes et hors de `main`.
