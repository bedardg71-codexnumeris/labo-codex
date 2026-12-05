# Inventaire — lot (e) « Fermer la notation » (temps 1)

- **Branche** : `lot/fermer-la-notation-2026-12-04`, partie de `origin/lot/cumulative-calcul-unique-2026-12-04` au sommet attendu (`25bf4b16f`, non bougé).
- **Mesuré le 4 déc. 2026** sur cette branche : lecture du code (fichier et ligne), et Chromium pour ce qui est d'écran (noms fictifs, espace vide ou démo). WebKit non passé.
- **Quatre cases** : **A** déjà réglé ; **B** technique (je corrige au temps 2) ; **C** mot que lit l'enseignant·e (je propose, marqué `MOT PROPOSÉ 2026-12-04`) ; **D** sens d'une note ou mot que lit l'étudiant·e (listé, non touché).
- Aucun fichier interdit n'est touché à ce temps. Rien n'est corrigé ici : ce fichier ne fait que mesurer et ranger.

## Les treize points

| N° | Point | Existe encore ? Où | Case | Ce que je ferai |
|---|---|---|---|---|
| 1 | « Hybride (démo) » sans son type ; sa copie aux deux blocs décochés | **Non.** `typeEnregistreDeLaPratique` (`js/pratiques-gestion.js:1548`) lit `type` puis `configuration.type` ; l'écriture au geste garde les deux en phase (`:2650`). Rejoué sous Chromium : `retouches-1262-2026-12-01.spec.js`, 7 verts sur 7, sur les trois pratiques de la démo, démo neuve et démo déjà entrée | A | Rien |
| 2 | Après « Dupliquer pour créer ma pratique », le menu reste sur « Aucune pratique ouverte » | **Non.** `dupliquerEtEditerPratique` redessine le menu avant d'ouvrir la copie (`js/pratiques-gestion.js:1533`, `rafraichirListe`). Essai R2 du même banc, vert dans les deux états de la démo | A | Rien |
| 3 | L'annonce « Les deux blocs sont utilisés » compte tout le trimestre ; « Utiliser ce bloc » range aussi les productions des autres cours | **Le compte : non** (2 déc., `js/pratiques-gestion.js:3866` : l'annonce ne nomme que les productions du cours ouvert). **Le rangement : oui**, et c'est voulu : `planActiverSecondBloc` reçoit `_productionsDuTrimestreMat()` (`:3863`), `rangementDeDepart` (`js/pratiques/fiche-deux-blocs.js:208`). Portée mesurée plus bas | C | Garder le rangement ; proposer une phrase de l'annonce qui le dit |
| 4 | Bloc Obligatoires coché et vide : « Les 0 productions… » et « 9,29 % » | **Les deux phrases : non** (`fiche-deux-blocs.js:323` et `:437`). **Deux pourcentages restent faux**, mesurés contre `calculerNoteDeuxBlocs` (`js/pratiques/pratique-registre.js:1398`), détail plus bas | B, avec des mots en C | Corriger les pourcentages ; proposer les deux phrases du cas miroir |
| 5 | « les 7 meilleures évaluations sur 10 » | **Non.** `js/pratiques-bibliotheque.js:177` : « Garde les 7 meilleures évaluations, valorise la progression ». L'ancienne paire est rangée dans `FORMES_ANTERIEURES_DES_MODELES` (`:231`), donc une copie rangée avant le 2 déc. s'affiche avec la phrase neuve (source et stock) | A | Rien |
| 6 | Le témoin « Enregistré » recouvre « Ouvrir le tableau » | **Oui.** Reproduit sous Chromium à 1180 × 700 (iPad couché, la hauteur que laisse Chrome) : bouton de y = 609 à 655, témoin de y = 652 à 684, mêmes x. À 1180 × 820 et 820 × 1000, non. La marge de `.vs-page` (`css/vue-simple.css:80`, 56 px) ne protège qu'une page défilée jusqu'au bas | B | Corriger (CSS de la vue simple) |
| 7 | « NON REÇU » à côté d'une note inscrite au tableau | **Non.** `copiePorteUneEvaluation` (`js/pratiques/pratique-registre.js:1785`) reconnaît le niveau, le jugement et les points (2 déc., `dfa3505`). Rejoué : un résultat inscrit en vue simple, cumulative puis hybride en points, se lit « ÉVALUÉ · 75 % » dans la Liste | A | Rien |
| 8 | La colonne « Note provisoire » de « Ta note finale » | **Ce n'est pas un reste.** `js/vue-simple.js:2494` : l'en-tête dit « Note finale » si la case « Notes finales » de la pratique est cochée, sinon « Note provisoire » (mots du tableau, `js/tableau-notation.js:32`). La colonne montre la note que le calcul rend aujourd'hui. Mesure : aucun écran de la vue simple n'offre la case « Notes finales » ; l'en-tête y reste donc « Note provisoire » sous le titre « Ta note finale », sauf à cocher la case en vue étendue | C (constat, sans retouche de code) | Décrire au rapport, avec une recommandation |
| 9 | « Annuler » du tableau de la vue étendue saute par-dessus un geste fait hors des cases | **Oui.** La mémoire d'« Annuler » (`_dernierGeste`, `js/tableau-notation.js:87`) survit à la sortie du tableau. Mesuré : un résultat inscrit, un détour par Conception › Productions, retour au tableau : « Annuler » est encore actif. Un seul geste extérieur la vide (`suitesInscriptionMat`, `js/pratiques-gestion.js:2277`) ; ni les productions ni les autres réglages de la fiche ne le font | B | Même réparation que l'amendement 7 |
| 10 | « Cumulative (Traditional Grading) », « Specifications Grading » | **Oui.** `FAMILLES_TAXONOMIQUES` (`js/pratiques-gestion.js:132` et `:137`), composé par `obtenirDescriptionCourtePratique` (`:169`), seul lecteur du nom anglais | C | Proposer, sur le modèle de « Par standards » (21 nov.) |
| 11 | Deux emplacements du type d'une pratique | **Oui**, et deux ORDRES de lecture. Détail plus bas | D | Listé, non unifié : ma mesure dit que ce n'est pas sans risque |
| 12 | Six trouvailles du rapport `fiche-complete` | Détail plus bas | A, B, C selon la ligne | |
| 13 | Phrases de l'Aide rendues fausses | Listées mot pour mot plus bas | D (Grégoire les récrit) | Rien |

## Point 3 — la portée du rangement

- **Une pratique sert-elle plusieurs cours du trimestre ? Oui.** Les pratiques sont rangées par trimestre (`cle('pratiquesConfigurables')`), et chaque groupe-cours en désigne une (`groupesCours[].pratiqueId`, lu par `lirePointeurPratiqueGroupeCours`, `js/modes.js:1942`). Rien n'empêche deux groupes de cours différents de désigner la même.
- **Le rangement écrit-il dans ce qui appartient à un autre cours ? Non.** Il s'écrit dans la pratique seule (`configuration.categories.rangement`, `_ecrireRangementPropreMat`, `js/pratiques-gestion.js:3813`), au geste « Utiliser ce bloc ». Aucune production n'est écrite. Ce n'est donc pas un arrêt.
- **Pourquoi le rangement doit rester entier.** À deux blocs, une production absente du rangement est hors de la note. Une copie limitée au cours ouvert sortirait de la note les productions de l'autre cours qui sert la même pratique.
- **Ce qui manque : un mot.** L'annonce nomme les productions du cours ouvert et ne dit pas que celles des autres cours sont rangées aussi. Proposition au temps 2.

## Point 4 — les pourcentages de la fiche contre le calcul

Le calcul (`calculerNoteDeuxBlocs`) : quand les deux blocs ont chacun une copie, `(moyenne Sélection × poids S + moyenne Obligatoires × poids O) ÷ (poids S + poids O)` ; quand un seul en a, ce bloc fait toute la note.

| Cas | La fiche dit (`lignesDEtat`, `phrasesEnClair`) | Le calcul fait | Verdict |
|---|---|---|---|
| Deux blocs, Obligatoires vide | Sélection à 100 (« 14,29 % » pour 7 retenues) | Sélection fait toute la note | Juste (réglé le 2 déc.) |
| Deux blocs, **Sélection vide**, Obligatoires rempli | « Chaque production vaut 35 ÷ n % », « comptent pour 35 % » | Obligatoires fait toute la note | **Faux** (cas miroir, `fiche-deux-blocs.js:324` et `:423`) |
| Deux blocs remplis, **total des poids ≠ 100** (rien ne l'empêche : la fiche dit « il manque 15 % » et enregistre) | « 65 ÷ n % » et « pour 65 % » | 65 ÷ 85 de la note | **Faux** (`:323`, `:324`, `:424`) |
| Un seul bloc | 100 | toute la note | Juste |
| Obligatoires « selon la pondération » | « se partagent 35 % » | au poids de chacune dans les 35 | Juste (à total 100) |

La note, elle, est juste dans tous ces cas : seule la fiche est à corriger. Limite connue et gardée : la fiche parle des productions, pas d'un·e étudiant·e (qui n'a encore aucune copie dans un bloc voit l'autre bloc faire toute sa note).

## Point 11 — le type d'une pratique

Deux emplacements : `pratique.type` et `pratique.configuration.type` (plus `pratique.config.type`, forme d'import). Deux ordres de lecture vivent :

| Ordre | Lecteurs |
|---|---|
| `type` d'abord | la fiche (`js/pratiques-gestion.js:1550`, `:2570`, `:2596`) ; l'instance du moteur (`js/pratiques/pratique-configurable.js:97`) ; le nom de la famille (`pratique-registre.js:231`, après `pratiques[0]`) ; `pratiques-exploration.js:338` ; `denotation-jugements.js:48` ; `construction-attributs.js:77` |
| `configuration.type` d'abord | **la désignation de la pratique active, donc la famille qui calcule** (`designerPratiqueActive`, `pratique-registre.js:680`) ; la vue simple (`js/vue-simple-donnees.js:331`, `:427`, `:487`) |
| `config.type` d'abord | `methodeDeLaFamille` (`pratique-registre.js:461`), `construireConfigComplete` (`:563`) |

- Les deux emplacements ne divergent que dans un stock : une pratique née en vue simple ou copiée de la démo (elle porte les deux), dont le type a été changé dans la fiche avant le 1er déc. (depuis, l'écriture au geste les tient en phase, `:2650`).
- **Pourquoi je n'unifie pas.** Pour ce stock, tout ordre unique change quelque chose : « `type` d'abord » fait calculer la note par la famille que la fiche montre (la note bouge) ; « `configuration.type` d'abord » fait montrer par la fiche l'ancien type, contre le dernier choix de l'enseignant·e. Les deux bancs ne portent aucune pratique divergente : ils resteraient verts sans rien prouver. C'est une décision sur le sens d'une note.
- Recommandation au rapport.

## Point 12 — les six trouvailles du rapport `fiche-complete`

| Trouvaille | Existe encore ? Où | Case |
|---|---|---|
| « La pratique de notation est facultative » | **Oui**, trois fois : `index.html:7262`, `:7322` (formulaire du groupe-cours), `:10266` (Aide). Le tableau en réclame une ensuite | C (proposer ; `index.html`, le moins possible) |
| « La règle de cette pratique se change en vue étendue. », fausse pour trois formes d'import | **Oui.** `js/vue-simple.js:252` (`regleAutre`), affichée à `:1528` et `:1559` | C |
| Le réglage de reprise n'agit que sur les reprises du tableau de la vue simple | **Dit depuis le 2 déc.** : « Ce réglage vaut pour les reprises inscrites au tableau. » (`index.html`, `#mat-reprise-compte-portee`), accepté par Grégoire | A |
| « Consignes transmises » exigée pour qu'une production entre au tableau ; le message ne le dit pas | **Oui.** Message `aucuneProduction`, `js/tableau-notation.js:50` : « Aucune production n’entre dans la note de ta pratique. Crée tes productions dans Conception › Productions. » | C |
| La lecture seule de la démo rend TOUS les champs en se retirant | **Oui.** `js/bibliotheque-ui.js:304-307` : `c.disabled = estDemo` sur chaque champ, y compris ceux qu'un autre verrou tenait fermés | B |
| Un bouton « Supprimer » sur l'exemple en lecture seule | **Oui.** `index.html:5551` (`supprimerPratiqueMaterielActive`) : le mode lecture seule ne verrouille que les champs, pas ce bouton | B |

## Point 13 — les phrases de l'Aide, mot pour mot (Grégoire les récrit ; rien n'est touché)

Les `&nbsp;` sont rendus ici par des espaces.

1. **Carte « Hybride » des familles** — `index.html:10385` : « La note vise le niveau atteint pour des cibles d'apprentissage, lu à travers les traces que la pratique retient : les artefacts d'un portfolio ou, sans portfolio, les autres productions. »
   `index.html:10386` : « À régler : l'échelle de niveaux, à choisir avant de créer la pratique ; la « Construction de la note » (les N meilleurs résultats, les N plus récents, tous, ou « Deux blocs (N meilleures + Obligatoires) ») et le nombre de résultats retenus pour la note finale, s'il y a lieu. »
2. **Carte « Hybride » du calcul de la note** — `index.html:10424` : « Si ta pratique compte au moins une production de type « Artefact d'un portfolio », la note se calcule à partir de ces artefacts et de l'« Évaluation terminale », s'il y en a une. Sans aucun artefact, elle se calcule à partir de toutes tes productions évaluées, quels que soient leur type et leur pondération, sauf les diagnostiques et celles que tu décoches dans ta pratique, sous « Productions qui comptent dans la note ». Parmi les productions dont la copie compte, ta pratique en retient selon sa « Construction de la note » : les N meilleures (les preuves de maîtrise les plus fortes), les N dernières (le niveau atteint en fin de parcours), toutes, ou, en « Deux blocs », les N meilleures plus les obligatoires, chacun des deux groupes avec son poids (65 % et 35 % par défaut). L'évaluation terminale pèse sa pondération, et les résultats retenus, en pourcentage, le reste ; sans évaluation terminale, les productions retenues font toute la note. Par exemple, avec 3 artefacts retenus à 92, 88 et 80 (86,67), un portfolio à 60 % et une évaluation terminale à 82, la note est 86,67 × 60 % + 82 × 40 % = 84,8. Ce sont les résultats en pourcentage qui comptent : le niveau d'une copie n'y entre pas. Tant qu'une évaluation terminale prévue ne compte pas, la note est provisoire. En deux blocs, une obligatoire non remise est laissée de côté, puis vaut 0 une fois « Notes finales » cochée. Une production retenue non recevable sort du calcul ; une évaluation terminale non recevable vaut 0. Pendant une reprise, l'originale compte jusqu'à ce que la reprise soit réévaluée et verrouillée. Un jeton de délai ne change rien. Si seule l'évaluation terminale a une note, la note n'est pas calculable. Le minimum d'évaluations « pour un indice P fiable » ne retient pas le calcul de la note : sous ce nombre, le profil affiche « — » pour la performance, et la liste des étudiant·es le signale dans la colonne « ≥ Min. ». »
3. **Carte « Travail NON RECEVABLE (Plagiat ou IA) »** — `index.html:10902` : « Une copie non recevable compte comme non remise dans la complétion (C) ; elle reste dans le total attendu. Dans la note, son sort dépend de ta pratique : »
   `index.html:10904` : « en cumulative, elle vaut 0, sauf si une reprise la remplace ; »
   `index.html:10906` : « en hybride, elle sort du portfolio : la compétence n'est jugée qu'à la reprise. Exceptions : une terminale non recevable vaut 0, et, à deux blocs une fois les notes finales cochées, une obligatoire non recevable aussi, comme une obligatoire non remise ; »
   Voisine, même sujet — `index.html:10896` : « La Liste montre « Non reçu » et « -- » ; le profil, « Non remis ». Le travail reste au total attendu de la complétion (C). La note dépend de ta pratique ; par exemple, en cumulative, il n'y entre pas ; en hybride à deux blocs, une fois les notes finales cochées, une obligatoire non remise vaut 0. »
4. **Glossaire, « Portfolio »** — `js/accompagnement-contenu-terme.js:80` (fichier interdit à ce lot) : « Un portfolio est une production qui regroupe plusieurs artefacts. Ta pratique de notation décide quels artefacts comptent dans la note, d'après ses deux blocs : le bloc « Sélection » retient une partie des artefacts (les meilleurs, les plus récents, ou les plus récents parmi les meilleurs), et le bloc « Obligatoires » les compte tous. Un artefact n'a pas de pondération : c'est le portfolio qui porte la pondération dans la note finale. »
5. **Le récit du profil sous une pratique où tout compte** — `js/profil-etudiant-sections-affichage.js:3685` : « **Toutes les productions** sont retenues pour le calcul de l'indice P (calcul de type cumulatif) »
6. **Glossaire, la phrase sur le formatif** (entrée de la pratique cumulative) — `js/accompagnement-contenu-terme.js:466` (fichier interdit) : « Un travail formatif reçoit une pondération de 0 : il reste hors de la note, et cela ne change pas la famille. » Vraie pour la cumulative seule. Sa voisine de l'Aide, `index.html:10420` : « Une production à pondération 0, comme un artefact de portfolio, n'y entre pas non plus ; une production facultative évaluée, si. »

## À lister sans y toucher — le sens d'une note (décision de Grégoire)

| Constat | Où le calcul le fait |
|---|---|
| En cumulative, une production sans pondération pèse 1, alors que le tableau la montre hors de la note | `poidsStrictDeLaProduction`, `js/pratiques/pratique-registre.js:1263` (champ vide, illisible ou production introuvable : 1) |
| En hybride, une production à pondération 0 entre dans la sélection | `obtenirArtefactsIdsPoolStd`, `pratique-registre.js:1090` : le pool ne lit pas la pondération |
| Dans le bloc Sélection en points, une production de 10 points pèse autant qu'une de 40 | `calculerNoteDeuxBlocs`, `pratique-registre.js:1393` : moyenne simple des pourcentages retenus |
| Une reprise inscrite en vue simple compterait comme un jeton utilisé chez qui évalue aussi avec une grille | la reprise du tableau porte `repriseDeId` (`js/tableau-notation-donnees.js:321`), le champ que lisent les jetons (`js/evaluation-jetons.js`). Séparer jetons de délai et de reprise : un lot à part |
| Point 11 (le type lu dans deux ordres) | voir plus haut |

## Ce que j'ai supposé

- Point 6 : que le recouvrement vu sur l'iPad soit celui que je reproduis à 1180 × 700 (la hauteur réelle de Chrome sur l'iPad n'est pas mesurée ici).
- Point 8 : que la question appelle une explication et une recommandation, pas un changement de mot : « Note provisoire » est un des mots validés du tableau.
- Point 12, « Supprimer » : je ne le règle que dans la fiche d'une pratique. Les autres familles de matériel (grilles, échelles, productions, cartouches) passent par le même mode lecture seule ; non mesurées, hors du lot.
