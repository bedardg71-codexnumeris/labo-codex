# Rapport du lot C des traces d'apprentissage (1.278) : un seul lecteur, l'objet suivi

16 décembre 2026, session Fable dans le nuage. Branche `lot/traces-lot-c-1.278`, partie de `main` `d29f233` (1.277.0). PR en brouillon vers `main`, ni fusion ni release.
Consigne : `plans de travail/CONSIGNE-2026-12-16-traces-lot-C-objet-suivi-1.278.md` (versée sur cette branche). Textes à valider : `plans de travail/TEXTES-2026-12-16-traces-lot-C.md`. Captures : `/mnt/project-files/traces-1.278/`.

## 1. Ce qui est fait

**C1, commit à part : le lecteur pur.** `js/pratiques/objet-suivi.js` (`window.ObjetSuivi` : `situer`, `lire`, `classer`). Il ne lit ni le stockage ni un seuil en pourcentage. Un objet par critère du cours (ou par cible en « Par standards ») : état (`force`, `progression`, `defi`, `sansRepere`), raison, niveau retenu, traces comptées par origine (copies, observations, conversations), dernière trace.

**C2 : l'onglet « Forces et défis ».** `js/profil-forces-defis.js` : trois listes (Forces, En progression, Défis) et « Sans repère » replié, mention « À l'essai », phrase de la règle. Les barres de moyenne par critère et leur message « Configuration requise » sont retirés, avec leurs fonctions (`_genererBarresSRPNF`, `_genererBlocForcesDefisSRPNF`, `_genererBarreCritereSRPNF`, `_genererPointsBarreSRPNFNormal`, `_calculerMoyennesComparativesSRPNF`, `niveauxEtGradientDesEvaluations`, `criteresDeLaGrillePourAffichage`, et le code mort de `genererSectionPerformance` : `diagnostic`, `seuilForce`, `obtenirCouleurBadge`).

**C3 : le dépistage.** `diagnostiquerForcesChallenges(da)` garde sa forme de retour (`forces`, `defis`, `principaleForce`, `principalDefi`) et gagne `progression` et `sansRepere` ; elle lit l'objet suivi. Ses lecteurs suivent : le pattern et le palier RàI (`determinerNiveauRaiPedagogique`, `_fondationEnDifficulte`), la cible d'intervention (`determinerCibleIntervention`), le compte « en défi » du formulaire d'intervention (`mettreAJourCriteresCibles`), l'outil de rapprochement des critères (#1322). `calculerMoyennesCriteresRecents` et `NB_ARTEFACTS_RECENTS_DEFAUT`, restées sans lecteur, sont retirées.

Ce qui ne change pas (consigne) : l'IPB (suivi des fondations), la « Progression par critère » et le graphique des critères, le bilan avant et après d'une intervention, restent sur les moyennes.

## 2. Les règles retenues (consigne § 3.1 à 3.3)

1. **Niveau retenu d'un critère (QC1)** : celui de la copie la plus récente qui dit un niveau pour ce critère, parmi les copies qui comptent (enregistrées, non remplacées, recevables, hors production diagnostique : le filtre des moyennes par critère). Un critère en points garde son niveau déduit quand l'échelle se résout.
2. **Situer (Q7)** : force au seuil de maîtrise de l'échelle de la copie ou au-dessus ; défi sous le seuil minimal de réussite ; en progression entre les deux.
3. **Un seul repère (§ 3.2, lecture stricte, ma supposition)** : avec le seul seuil de maîtrise, un niveau au seuil ou au-dessus est une force, le reste est « sans repère » ; avec le seul seuil minimal, un niveau dessous est un défi, le reste « sans repère ».
4. **Sans repère (QC5)** : aucune copie, échelle introuvable, niveau hors de l'échelle, échelle sans seuils. Jamais de repli sur un pourcentage.
5. **Tous les critères du cours par leur nom (QC4)** : `CriteresDuCours.lister` (la liste de l'écran Observer). Les observations du lot B sont comptées comme traces ; elles ne portent pas de niveau.
6. **« Par standards »** : l'onglet et le « a un défi » du pattern lisent les cibles au niveau retenu de la pratique (`NoteCibles.lireEleve`) ; la fondation en difficulté du palier 3 se lit sur les critères des copies (QD1).
7. **Ordre** : défis du plus bas niveau au plus haut, forces du plus haut au plus bas, puis la pondération la plus forte, puis le nom.

## 3. Suppositions et écarts, nommés

**Écart à la consigne, décidé en chemin (à confirmer).** La consigne (C1) lisait la complexité SOLO d'un critère dans la grille de la copie. Mesuré par le parcours « Je regarde » : une grille bâtie par l'assistant met « Aucun » partout (#1117), donc aucun critère d'une copie évaluée avec elle n'était plus lu par le dépistage, alors qu'il l'était avant (par le nom, à travers la grille de dépistage). Règle retenue : **quand une grille de dépistage est désignée et porte un critère du même nom, c'est elle qui donne la complexité SOLO et la pondération ; sinon, la grille de la copie.** La grille de dépistage n'est plus une condition (QC4) : un critère qu'elle ne porte pas est lu quand même. Banc R10.

**QD3 (retirer le réglage « Seuil de défi spécifique ») : PAS FAIT, à trancher.** La consigne le supposait sans effet après ce lot. Mesuré : il est encore lu par `calculerIPB` (suivi des fondations, hors lot), par `identifierDefiSpecifique` (lue par l'outil #1322 seulement) et par `pratique-pan-standards.js`. Le retirer changerait l'IPB. Le champ reste donc dans Préférences ; il n'agit plus sur Forces et défis, le pattern, le palier ni les interventions.

Autres suppositions :
- Le rapprochement des noms est exact (`cleCritere` : accents, casse, espaces ignorés). L'ancien rapprochement « qui commence de même » ne vaut plus pour Forces et défis.
- Un critère réglé « Aucun » garde sa ligne dans l'onglet, avec la mention « non lu par le dépistage » ; le dépistage le range en « sans repère » (#740).
- Sous une ligne de réussite simulée (`ligneSimulee`, la sensibilité du réglage), la fondation en défi reste celle de l'échelle des copies ; seule la comparaison de la note à la ligne bouge.
- La mention « À l'essai » fait une exception nommée au banc `sentinelle-par-standards-sans-mention-essai` (décision QC2 du 14 déc.).
- Les styles de l'onglet sont dans `css/traces-apprentissage.css` ; `styles.css` n'est pas touché (les PR 149 à 155 y travaillent). Y restent orphelines : `.critere-barre-gradient`, `.critere-point`, `.legende-idme-*`. À retirer à l'assemblage ou dans un lot de ménage.
- Une bulle de parcours dit maintenant faux sur la démo (C-P1 du fichier TEXTES) : texte validé, non retouché. C-P2 est réglée par la démo (voir plus bas).

## 4. Effet mesuré sur la démo

Mesure dans Chromium sans tête, `main` `d29f233` contre la branche, les trois groupes de la démo (24 personnes).

| Groupe | Pratique | N | Pattern change | Palier change | Cible change |
|---|---|---|---|---|---|
| 601-101 (Hybride) | standards | 10 | 4 | 0 | 6 |
| 601-998 (Par standards) | cibles | 10 | 0 | 0 | 0 |
| Orthopédagogie | aucune | 4 | 0 | 0 | 0 |

Détail du premier groupe :
- DEMO007, DEMO011, DEMO017 : « Défi spécifique » devient « Stable ». DEMO016 : « Difficulté émergente » devient « Stable ». Leur dernier niveau est au seuil minimal ou au-dessus ; l'ancienne moyenne passait sous le seuil de défi.
- DEMO015 : même pattern et même palier (2, « Difficulté persistante ») ; la cible ne nomme plus « Nuance » (quatre critères « en progression », aucun défi).
- DEMO019 : même pattern ; le défi nommé passe de « Plausibilité » à « Français écrit » (son dernier niveau est le plus bas).

**Constat à trancher : la démo « Par standards » montre tout en « Sans repère ».** Son échelle (« Échelle de départ – Par standards », 0 à 4) n'a ni seuil de maîtrise ni seuil minimal de réussite. C'est la règle QC5 appliquée, mais l'onglet y paraît vide. Je n'ai pas touché au pack de la démo : choisir quels niveaux sont les deux seuils est une décision pédagogique.

Temps du calcul pour un groupe de 10 (RàI, cible et diagnostic de chacun) : 37 ms sur `main`, 36 à 44 ms sur la branche ; « Par standards » : 16 ms contre 16 à 24 ms. Les fonds de la lecture sont lus une fois par lot de calculs (`jetonCacheLecture`).

## 5. Vérifications

- **Vitest** (lancé depuis `tests/`) : 14 580 verts, 0 rouge, 1 086 fichiers. Bancs neufs : `sentinelle-traces-lot-c-objet-suivi-1-278` (20 cas, 5 mutations) et `sentinelle-traces-lot-c-depistage-1-278` (17 cas, 9 mutations, toutes rouges puis rétablies).
- **Bancs existants réécrits sur la nouvelle règle** (chacun porte une note « ↻ 1.278 ») : audit-onglet-suivi, carte-rai-defi-echappe-1197, sentinelles 552, 553 (deux), 555 (deux), 1117, lot-A-737, lot-B-739-740, 1228, 730, G2b, 529, 575 (deux), 806, 817, 542-pas4, aide-lot-2d, par-standards-sans-mention-essai, refactor-profil-etudiant. Cliquets abaissés : 467 (100 → 98), 642, 616. Complexité : inchangée à 421.
- **Navigateur** : Chromium seulement (Chrome du conteneur, WebKit absent). Onglet vu en clair et en sombre, cumulative et « Par standards ». Essais Playwright joués sous Chromium : § 5 bis. **Pas de verdict WebKit, pas d'essai iPad** : à l'assemblage.
- Rouges attendus à l'assemblage : la sentinelle anti-cache (deux scripts neufs, jetons posés à la main à `20261216a`).

## 5 bis. Essais de navigateur joués sous Chromium, et UN ROUGE CONNU À TRANCHER

Dix fichiers liés au dépistage, joués avec le Chrome du conteneur (52 essais) : 48 verts, 4 sautés, **1 rouge**. Fichiers : `entete-resserree-1239`, `essai-novice-lot2-moteur`, `evaluation-699`, `je-regarde-lire-ta-classe`, `parcours-1-et-2`, `parcours-7-lire-ta-classe`, `planif-palette-compacte`, `profil-etudiant-chargement`, `reponse-du-groupe`, `tableau-bord-906`. S'y ajoutent, verts : `rapprochement-criteres-1322`, `depistage-542` (deux fichiers), `seuil-defi-suit-la-maitrise`. Le reste de la suite n'a pas été joué.

**Le rouge : `parcours-1-et-2-2026-11-08.spec.js:360`, « les chiffres des étapes 2 à 4 sont ceux du pack démo ».** Le parcours « Découvrir » dit, à l'étape 4, à propos de Loyal (DEMO015) : « Son défi principal : la nuance […] », et montre la ligne « Défi principal » de la carte RàI. Avec la nouvelle règle, Loyal n'a plus de défi : ses quatre critères sont à « D » sur sa dernière copie, le seuil minimal de réussite, donc « en progression ». La ligne « Défi principal » ne se rend plus, la bulle dit faux et ne montre rien. Son palier (2) et son pattern (« Difficulté persistante ») ne changent pas.
**Réglé le 16 déc. (décision de Grégoire, 11 h 25, Toronto : « Changer la copie de Loyal (démo) »).** Dans `js/pack-demo-10.js`, sur la dernière copie de Loyal (Évaluation terminale), Nuance passe de « D » à « I ». Ce seul changement faisait descendre sa note du cours de 66,4 à 63,9, sous le seuil minimal (65) : avec un critère de fondation en défi, Loyal montait au niveau 3, alors que le même parcours le dit « au niveau 2 (préventif) ». Rigueur et Plausibilité y passent donc de « D » à « M » (ses niveaux de l'Artefact 9) : note de la copie 66,5 (D), note du cours 65,3, niveau 2, motif « persistante », défi principal « Nuance ». Commentaires repris des cartouches, note recalculée par le moteur (`demo-notes-du-moteur-1335` vert). Version du pack non montée : une démo déjà installée garde l'ancienne copie jusqu'à « Remettre à neuf ». La phrase du parcours (C-P2) reste telle quelle.

Dans le même esprit, le parcours « Je regarde » : sa fiche d'intervention coche trois critères au lieu de quatre. L'attendu de l'essai est ajusté (vert sous Chromium aux deux tailles), mais la bulle 6 dit encore « les quatre critères » : texte validé, non retouché (C-P1).

## 6. Trouvailles hors lot (inscrire et continuer)

- `js/pratiques/pratique-pan-standards.js` garde ses propres `_calculerMoyennesCriteresRecents` et `_diagnostiquerForcesChallenges(moyennes)` (lecteur dormant, déjà nommé par le lot A du 16 sept.). Non touché.
- `identifierDefiSpecifique` n'a plus qu'un lecteur (l'outil #1322). À retirer avec le réglage si QD3 est confirmé.
- L'Aide décrit encore l'ancienne règle à cinq endroits (C-A1 à C-A5 du fichier TEXTES) : retouches proposées, non appliquées.

## Après le changement de la copie de Loyal (16 déc., midi)

- Vitest : 14 580 verts. Chrome du conteneur : `parcours-1-et-2` (dont la ligne 360), `je-regarde-lire-ta-classe`, `tableau-bord-906`, `parcours-7-lire-ta-classe`, `reponse-du-groupe`, `profil-etudiant-chargement` verts.
- Rouges sous ce Chrome, AUSSI rouges sur main `d29f233` (rejoués dans un arbre de travail) : `je-regarde-commentaires` (les deux tailles, « un point libre sur la production »), `je-regarde-cours` (1180 × 820 ; 820 × 1180 intermittent), `je-regarde-recevoir` (1180 × 820, recouvrement d'une bulle). Ils ne viennent pas du lot ; le verdict WebKit du Mac reste le juge.

## Textes validés (16 déc., 12 h 20, Toronto)

Grégoire a validé en bloc C-T1 à C-T26, C-P1, C-A1 à C-A4 et la ligne des Nouvelles. Appliqués : la bulle 6 de « Je regarde » (`js/parcours-lire-ta-classe.js`) et quatre passages de l'Aide (`index.html`). Bancs mis à jour : `sentinelle-parcours-lire-ta-classe-2026-11-22` (retouche C-P1), `aides-seuil-de-defi-2026-11-27`, `sentinelle-aide-2026-10-28-lot-2c-bis`. Reste : C-A5 (passage de la grille de dépistage, à réécrire avec lui) et la ligne des Nouvelles, pour l'assemblage.

## QD3 faite : le réglage « Seuil de défi spécifique » est retiré (16 déc., 13 h 09, Toronto, « voie 2 »)

**Mesure qui a précédé (démo, 10 élèves avec un IPB).** Au seuil actuel (seuil de maîtrise, 75 %) : 6 « Maîtrise acquise », 2 « Difficulté persistante », 1 « Plateau », 1 « Difficulté récente ». Au seuil minimal de réussite (65 %, « voie 3 ») : 10 « Maîtrise acquise », plus personne de signalé. Grégoire a retenu la voie 2.

**Ce qui change.** Le seuil de défi, que seul l'IPB lit encore, est le seuil de maîtrise de l'échelle (70 % sans seuil de maîtrise). Retirés : le champ de Labo → Observation et son aide, son infobulle, `sauvegarderSeuilDefiV2`, `defiEstUnChoix`, le « 70 » du bouton « Remettre les valeurs par défaut (3 · 10 · 5) ». L'Aide dit « sous le seuil de maîtrise de ton échelle » (IPB) et « il compare leur score au seuil de maîtrise de ton échelle » (grille de dépistage, fin de C-A5).

**Source et stock.** La source est tarie. Le stock reste : chez qui avait tapé une valeur, `defiSpecifique` et `defiSpecifiqueChoisi` demeurent dans `seuilsInterpretation`, non lus ; rien n'est réécrit. Effet pour ces personnes : leur IPB se compare maintenant au seuil de maîtrise de leur échelle, plus à leur valeur. Combien sont-elles : non mesurable d'ici.

**Non touché.** `pratique-pan-standards.js` garde sa lecture de `defiSpecifique` par son propre `_obtenirSeuil` (un ancien diagnostic par moyennes, sans effet relevé à l'écran) : inscrit ici, hors du lot. La vraie suite, à cadrer : faire lire l'objet suivi à l'IPB (il lit encore une moyenne pondérée).

**Essais.** Vitest 14 577 verts sur 14 578 (rouge attendu : sentinelle-825). Chrome : `tableau-bord-906` (phrases relevées à 0,75, le banc ne fixe plus 0,70), `seuils-une-source` et `profil-745` (P de Loyal : 65,3), `parcours-1-et-2`, `profil-871`, `parcours-je-regarde`, `parcours-fleches`, `noms-demo-totems` verts.

