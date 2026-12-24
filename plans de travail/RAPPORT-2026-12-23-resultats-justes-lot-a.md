# Rapport – Des résultats justes (lot A de la 1.293)

23 décembre 2026, session du nuage (Fable). Consigne : `CONSIGNE-2026-12-23-clore-un-trimestre.md` (lot A).
Branche `lot/1.293-a-resultats-justes-2026-12-23`, partie de `lot/1.288-a-solo-rai-eteints-2026-12-23` (7db7dea).
Pull request en brouillon. Ni fusion, ni release, ni ligne aux Nouvelles.

**Condition de fusion (#738)** : ce lot ne se fusionne pas avant que Grégoire ait lu, sur ses données d'automne, la
liste des notes qui bougeraient (§ 2).

**⮕ Condition LEVÉE par Grégoire le 23 déc. 2026 (20 h 43, Toronto)** : la lecture de la liste n'est plus requise avant la fusion. L'outil de mesure reste au dépôt, à qui veut voir les cas. Textes T1 à T5 et suppositions S1 à S6 validés le même soir (19 h 41).

## 1. Ce qui est fait

| Fiche | Avant | Maintenant |
|---|---|---|
| #738, le reste | Une copie évaluée puis repassée « Non reçu » gardait sa note au calcul (cumulative sans règle, hybride). | Elle suit ce que la pratique fait d'un travail non remis. L'évaluation reste gardée ; la note revient avec le statut. |
| #1206, le reste | L'Aperçu comptait les élèves « à P calculable » avec un seuil à lui (modalités, sinon 7). | `seuilEvaluationsPourP` lit `minimumDeLaPratiqueActive`, la règle de la fiche Performance et de la liste. |
| #1178 (a) | Sans conteneur « Portfolio », le panneau « Développement des habiletés » n'avait ni règle ni retenues. | Il les dit dès que la note en a. |
| #1178 (b) | « Indice P = » portait la moyenne des retenues, pas l'indice de la carte. | La ligne dit l'indice de la carte ; la moyenne des retenues reste à côté quand elle en diffère. |
| #1178 (c) | L'astérisque de la pondération ne partait qu'en « Par standards ». | Il suit la règle du refus à l'enregistrement (`ponderationExigeePourLeType`). |
| #1366 | L'aperçu PDF d'« Exporter et archiver » se construisait de l'évaluation la plus récente. | Il se construit de celle que l'export retient (`selectionnerEvaluationsLea`). |
| #1086, A.36 | Sans pratique assignée, la synthèse CSV écrivait une cellule vide. | Un tiret long, comme le profil. L'export pour la recherche garde `null`. |

Aucune note ne bouge par #1206, #1178, #1366 ni #1086 : ce sont des affichages. Seule #738 change des notes.

## 2. #738 : ce que chaque famille fait d'un non-remis, et de cette copie

L'état se produit bien à l'écran (banc Playwright, § 4) : une évaluation dont on remet le menu « Remise » à « Non reçu »
puis qu'on enregistre garde ses critères et sa note, et « Enregistrer » la verrouille.

| Famille | Un travail non remis ordinaire | La copie évaluée puis « Non reçu », avant | Après |
|---|---|---|---|
| Cumulative, non-remis à 0 (règle d'office) | compte 0 | comptait la note gardée | compte 0 |
| Cumulative, non-remis écarté | hors du calcul | déjà hors du calcul (14 déc.) | inchangé |
| Hybride | la production manque : au pool, au minimum, à une obligatoire des notes finales, à la terminale | restait au pool et à la terminale avec sa note | manque, comme une production sans copie |
| Par spécifications | aucune copie pour ce travail | déjà non satisfaisante ; mais la SEULE copie d'un·e élève lui donnait le palier d'échec | aucune copie : sans autre copie, pas de note |
| Par standards, Dénotation | sans objet : la note ne lit pas les évaluations | sans objet | sans objet |

Chaque famille avait une réponse claire : aucun arrêt n'a été nécessaire.

**Les notes qui bougent, au cas près** (jeux d'essai fictifs ; « avant » mesuré sur le code de la base, 7db7dea) :

| Cas | Avant | Après |
|---|---|---|
| Cumulative sans règle, Dissertation 87,5 à 40 % et Examen 90 à 60 % | 89 | 54 |
| Même cumulative, non-remis écarté | 90 | 90 |
| Cumulative sans règle, verrou sur la Dissertation (Examen à 100) | 95 | 55 |
| Hybride, un artefact du pool (92) | 84,8 | 81,4 |
| Hybride, la terminale, notes provisoires | 84,8 | 86,7 |
| Hybride, la terminale, notes finales | 84,8 | 52 |
| Hybride à deux blocs, une obligatoire, notes finales | 84,2 | 76,3 |
| Spécifications, une copie parmi d'autres | 60 | 60 |
| Spécifications, la seule copie de l'élève | 50 | pas de note |

La note peut MONTER (terminale provisoire : le pool seul vaut plus que la terminale gardée).

**Un trimestre clos verrait-il ses notes affichées changer ? Oui**, s'il contient de telles copies : la note se recalcule
à chaque lecture. Ce qui a déjà été figé ne bouge pas : les captures hebdomadaires, les exports déjà faits, une note
retenue fixée à la main. Non mesuré sur des données réelles.

**L'outil de mesure** : `scripts/mesure-738-evaluees-puis-non-recu.js`. Ce n'est pas un écran de l'application : la
liste compare la note d'aujourd'hui à celle d'après, elle se lit donc sur la version EN LIGNE, avant le lot. On colle le
fichier à la console, dans le trimestre d'automne, un groupe-cours à la fois. Il n'écrit rien, nomme les élèves par
leur DA, et refuse A2025 et H2026. Résultat dans `window.__mesure738`. Preuve : joué sur le code de la base, son
« après » a rendu, pour les neuf cas ci-dessus, exactement la note que le code du lot calcule.

**Tarir ou réparer** : rien n'est écrit dans les évaluations. Le stock (les copies déjà dans cet état) change de sort à
la lecture, c'est l'objet de la décision ; d'où la mesure avant fusion.

## 3. Suppositions (à confirmer)

- S1. Reprise évaluée puis « Non reçu » : la production manque ; l'originale, remplacée, ne revient pas.
- S2. Une copie « Non reçu » ET non recevable, dans une cumulative qui écarte le non-remis : écartée.
- S3. Seuil de l'Aperçu : sans minimum réglé, 1 ; le défaut de 7 est retiré.
- S4. Le tiret du CSV ne paraît que SANS pratique résolue (aucune, ou introuvable). Avec une pratique dont la note ne
  se construit pas encore, la cellule reste vide.
- S5. L'outil de mesure est un fichier à coller, pas un bouton : une fois le lot en ligne, « avant » n'existe plus.
- S6. Le récit de la cumulative ne prend ses mots neufs que si la note gardée n'est pas 0 (un non-remis inscrit à 0
  garde sa ligne d'avant, tenue par le banc d'équivalence du 4 déc.).

## 4. Textes neufs, à valider

| N° | Écran | Lecteur | Texte |
|---|---|---|---|
| T1 | Profil, récit de la note (cumulative) | enseignant·e | « non remise · comptée 0 · poids 40 % » |
| T2 | Profil, récit de la note (hybride) | enseignant·e | « non remise · hors du calcul » (mots déjà en usage dans la cumulative) |
| T3 | Profil, méthodologie de l'indice P | enseignant·e | « Indice P = 84,8 % — Note du cours à ce jour, pondérée selon la pratique (moyenne des 3 meilleures productions : 86,67 %) » |
| T4 | Même ligne, note non constructible | enseignant·e | « Indice P = — (moyenne des 2 meilleures productions : 72 %) » |
| T5 | Synthèse CSV, sans pratique | enseignant·e | « — » dans « Note finale » et « Note calculée » |

T3 et T4 gardent le tiret long de la phrase d'avant (« Indice P = X — Moyenne des… »).

## 5. Vérification

- **Vitest, suite entière** : 15 500 essais, verts après correction du seul rouge (cliquet des pauses fixes, deux
  pauses de mon banc remplacées par des conditions). Douze essais anciens mis à jour, chacun avec sa note datée : ils
  disaient l'ancienne règle (SOM-C2 : 86 devient 54 ; STD-C2 : 84,8 devient 81,4 ; export sans pratique ; seuil ; deux
  sentinelles de source).
- **Bancs neufs** : `non-recu-evaluee-738-2026-12-23` (29), `resultats-justes-lot-a-affichages-2026-12-23` (14),
  `sentinelle-714` (+3), `sentinelle-par-standards-lots-3-4` (+1), `sentinelle-634` réécrite (12).
- **Playwright** `resultats-justes-lot-a-1.293.spec.js` (2 essais) : verts sous Chromium ET WebKit Linux ; ROUGES tous
  les deux sur le code d'avant (#738 : 89 au lieu de 57 ; #1366 : l'aperçu construit de la plus récente).
- **Contre-épreuve** : 18 gardes cassées une à une, source restaurée chaque fois, chacune rougit son banc (B1 à B18 :
  le 0 de la cumulative, le pool et la terminale de l'instance et du profil, les spécifications, le verrou, les deux
  récits, la transformation et le refus de l'outil, le seuil, l'astérisque, la ligne de méthodologie, le panneau,
  l'aperçu, le tiret et sa limite). B2 et B3 restaient verts au premier passage : un essai sur l'instance de la famille
  a été ajouté.

**Ce qui n'a pas été joué** : Safari du Mac et l'iPad ; la suite Playwright entière (seul le banc neuf) ; l'outil de
mesure sur des données réelles ; (a) et (c) de #1178 à l'écran (essais Vitest sur les modules réels) ; le PDF de
l'aperçu lu à l'œil (la page est une image : le banc lit l'évaluation à sa porte, `construireFeedback`).

## 6. Trouvailles, et leur issue

1. **Lecteurs non touchés par #738** : le dépistage sur les trois derniers artefacts, le graphique de progression (il
   ne filtre que « non-remis »), les moyennes par critère lisent encore la copie. *Inscrit* dans la fiche #738.
2. Note du formulaire « Pour une évaluation formative, utilisez 0 % », alors que 0 % est refusé hors hybride et « Par
   standards ». *Non inscrit* : non vécu (règle du 24 août) ; signalé ici.
3. « meilleures » est écrit en dur dans la ligne de méthodologie, quelle que soit la méthode de sélection. *Non
   inscrit* : non vécu ; signalé ici.
4. Dans le banc à l'écran, `simulerIndices(da)` sans pratique nommée rend `null` sur un semis minimal : le banc nomme
   la pratique. *Commenté, sans suite.*
