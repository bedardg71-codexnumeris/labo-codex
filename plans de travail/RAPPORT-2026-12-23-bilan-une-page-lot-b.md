# Rapport – Le bilan d'une page (lot B de la 1.293, #333 lot 3)

23 décembre 2026, session du nuage (Fable). Consigne : `CONSIGNE-2026-12-23-clore-un-trimestre.md` (lot B).
Branche `lot/1.293-b-bilan-une-page-2026-12-23`, empilée sur `lot/1.293-a-resultats-justes-2026-12-23` (lot A).
Pull request en brouillon. Ni fusion, ni release, ni ligne aux Nouvelles.

**Avant l'assemblage** : Grégoire voit la mise en page (sept PDF d'exemple, § 4) et valide les mots (§ 3).

## 1. Ce qui est fait

Un bouton « Bilans d'une page (PDF) » suit « Exporter la synthèse (CSV) » dans la carte « Résultats finaux » (Suivi du
groupe). Il ouvre la fenêtre du relevé par cible : tout le groupe (un .zip, un PDF par élève) ou un·e élève (un PDF).

Chaque page porte : le titre et le cours ; l'élève, son DA, son groupe, le trimestre ; le nom de la pratique, sans sa
description ; la note ; une phrase qui dit comment elle est construite. Ni détail par production, ni indice A, C ou P.

- **Le PDF et le CSV ne peuvent pas se contredire** : le bilan lit la ligne de la synthèse de l'élève
  (`construireLignesSynthese`, même contexte, même `simulerIndices`). Il n'arrondit ni ne recalcule rien.
- **La note retenue prime**, comme dans le CSV ; la phrase devient « Ta note a été fixée par ton enseignant·e. »
- **« finale » ou non** : la règle du Statut du CSV (`notesFinales`).
- **La phrase suit ce que le calcul a fait** (la famille du récit), pas le nom affiché de la famille.
- **Mode anonymisé** : comme le relevé par cible. La liste lue est celle du mode (noms d'emprunt, au bilan et au nom
  du fichier), et la fenêtre porte le même avis.
- Rien n'est écrit dans les données.

Code : `js/export-resultats-finaux.js` (le bilan), `js/pratiques/releve-cibles.js` (la fenêtre s'ouvre à d'autres
gestes ; cinq fonctions exposées), `index.html` (le bouton), et deux champs de lecture ajoutés au calcul, sans effet sur
une note : `portfolio.avecArtefacts` (détails de l'hybride) et `synthese.palier` (récit des spécifications).

## 2. Trois choses périmées dans les mots du 15 oct., et ce qui en est fait

1. La note est au dixième (#1076) : celle du CSV, telle quelle.
2. La note retenue prime : voir ci-dessus.
3. Les familles ont changé de nom. L'ancienne phrase des « Standards » sert l'Hybride ; « Par standards » a la sienne,
   reprise de la phrase validée le 29 nov. (« La note se construit d'après les niveaux… »).

S'y ajoute une quatrième, trouvée par un cliquet du dépôt : **« note provisoire » est réservée aux pratiques
alternatives** (principe validé le 30 oct.). Les mots du 15 oct. disaient « Ta note provisoire » pour toutes. Une
cumulative non finale dit donc « Ta note du cours à ce jour ».

## 3. Textes, tous à valider

**Lus par l'élève (le PDF)**

| N° | Où | Texte |
|---|---|---|
| B1 | Titre | « Bilan de fin de trimestre – {cours} » |
| B2 | Sous le titre | « {Prénom} {Nom} · DA {da} · Groupe {groupe} · {trimestre} » |
| B3 | Bloc 1, titre | « Comment tu es évalué·e dans ce cours », puis le nom de la pratique |
| B4 | Bloc 2, titre | « Ta note finale » ; non finale : « Ta note provisoire » (pratique alternative) ou « Ta note du cours à ce jour » (cumulative) |
| B5 | Note absente | « Ta note ne peut pas encore être calculée. {La cause que le calcul déclare.} Parles-en à ton enseignant·e. » |
| B6 | Bloc 3, titre | « Comment ta note est construite » |
| B7 | Cumulative | « Ta note est la moyenne pondérée de tes {N} évaluations. » ; une seule : « Ta note est celle de ta seule évaluation comptée. » |
| B8 | Hybride, avec terminale | « Ta note combine ton portfolio ({x} %) et ta production terminale ({y} %). » ; sans « Artefact » : « tes productions retenues » à la place de « ton portfolio » |
| B9 | Hybride, sans terminale | « Ta note vient de ton portfolio. » ou « Ta note vient de tes productions retenues. » |
| B10 | Hybride à deux blocs | « Ta note combine tes productions retenues et tes productions obligatoires. » ; avec terminale : « …tes productions retenues, tes productions obligatoires et ta production terminale. » |
| B11 | Par standards | « Ta note se construit d'après les niveaux que tu as démontrés pour chaque cible du cours. » |
| B12 | Par spécifications | « Ta note est celle du palier « {palier} », le plus haut que tu as atteint. » |
| B13 | Dénotation | « Ta note a été posée par ton enseignant·e, selon les cibles d'apprentissage que tu as atteintes. » |
| B14 | Note retenue | « Ta note a été fixée par ton enseignant·e. » |
| B15 | Sans pratique | « Aucune pratique de notation n'est assignée à ce groupe. » |

**Lus par l'enseignant·e (l'écran)**

| N° | Où | Texte |
|---|---|---|
| B16 | Carte « Résultats finaux » | bouton « Bilans d'une page (PDF) » |
| B17 | Fenêtre, titre | « Bilans de fin de trimestre » |
| B18 | Fenêtre, aide | « Une page par élève, à lui remettre : le nom de la pratique, sa note et la façon dont elle est construite. Les notes sont celles de la synthèse CSV. » |
| B19 | Fenêtre, menu | « Pour » ; « Tout le groupe ({n} élèves, un fichier .zip) » ; puis « Nom, Prénom » |
| B20 | Fenêtre, bouton | « Télécharger » |
| B21 | Fenêtre, annonce | « Préparation des bilans… » ; « {n} bilans téléchargés. » ; « 1 bilan téléchargé. » |
| B22 | Sans élève | « Le groupe-cours actif ne contient aucun·e élève. » |

Repris tels quels du relevé par cible : « Fermer », l'avis du mode anonymisé, le message du PDF indisponible.

## 4. La mise en page à voir

`/mnt/project-files/plan-1.293/exemples-bilan/` (hors dépôt), espace de démonstration, élèves fictifs :

- `bilan-exemple-cumulative.pdf`, `-hybride.pdf`, `-par-specifications.pdf` : notes calculées par la démo ;
- `-par-standards-note-absente.pdf` : la démo n'a aucune cible évaluée, c'est la page sans note (B5) ;
- `-par-standards-note-d-exemple.pdf` et `-denotation-note-d-exemple.pdf` : **la note y est posée à la main** (la démo
  n'a ni niveau inscrit ni pratique de dénotation) ; la mise en page et la phrase sont celles du code ;
- `-note-fixee.pdf` : une note retenue.

## 5. Suppositions (à confirmer)

- SB1. Le bouton est dans la carte « Résultats finaux » du Suivi du groupe seulement, pas à côté des deux autres boutons
  d'export de la synthèse (tableau de notation, tableau des cibles).
- SB2. « Un·e élève » se choisit dans la même fenêtre (un menu), pas depuis le profil.
- SB3. Le titre d'une note non finale dépend de la pratique (B4), d'après le principe du 30 oct.
- SB4. « cumulative » se lit au type rangé du calcul : une cumulative que ses jetons de reprise font afficher
  « Hybride » garde la phrase B7 et « Ta note du cours à ce jour ».
- SB5. La cause d'une note absente est celle du calcul, écrite pour l'enseignant·e (B5). Elle peut être longue : voir
  l'exemple « par standards, note absente ».
- SB6. Une note fixée là où le calcul ne se construit pas est « finale » seulement si « Notes finales » est cochée.
- SB7. Hybride à deux blocs : aucune pourcentage n'est écrit (B10), pour ne pas en afficher un qui ne s'additionne pas.
- SB8. Le palier d'un forfait sans nom se dit par sa note (« palier « 100 % » »).
- SB9. Aucun geste n'est ajouté au compteur d'usage (la liste des gestes est fermée).
- SB10. Le nom du fichier : `bilan-Prenom-Nom.pdf` ; homonymes : un rang, jamais le DA.

## 6. Vérification

- **Vitest, suite entière** : 15 527 verts. Six cliquets du dépôt avaient rougi sur le premier jet et l'ont corrigé :
  une classe sans règle (remplacée par un attribut), une découpe par `indexOf` dans le banc, deux fonctions trop
  complexes (découpées), un geste hors de la liste du compteur (retiré), le sigle interne des cibles écrit dans le
  module (lu au registre), et « note provisoire » (§ 2).
- **Banc** `bilan-une-page-333-2026-12-23` (26 essais), sur les modules réels du calcul : la note et le statut du bilan
  sont ceux de la ligne du CSV, pour la cumulative, l'hybride provisoire et finale, les deux blocs et les
  spécifications, deux élèves chaque fois ; note retenue ; note absente avec et sans cause ; sans pratique. Le PDF est
  un vrai document jsPDF dont le texte est relu : une page, ce qu'il contient, ce qu'il ne contient pas.
- **Playwright** `bilan-une-page-333.spec.js` (2 essais), espace de démonstration : verts sous Chromium ET WebKit
  Linux. Le bouton, la fenêtre, un PDF pour un·e élève, un .zip de dix PDF d'une page, Échap, aucune erreur de page.
- **Contre-épreuve** : 11 gardes cassées une à une, source restaurée, chacune rougit (arrondi propre au bilan, note
  calculée à la place de la retenue, « finale » sans le statut, « provisoire » en cumulative, phrase d'une note fixée,
  0 % pour une note absente, seconde page, description de la pratique, deux blocs, palier, homonymes).

**Ce qui n'a pas été joué** : Safari du Mac et l'iPad ; le mode anonymisé à l'écran (lu au code : même liste, même
avis que le relevé) ; « Par standards » et Dénotation sur de vraies notes (la démo n'en a pas : essais sur la famille
du récit) ; l'impression du PDF.

## 7. Trouvailles, et leur issue

1. La cause que « Par standards » déclare commence par « Pas encore de note : » et tient en deux phrases : dans le
   bilan, elle suit « Ta note ne peut pas encore être calculée. » et se répète un peu. *Non corrigé* : ce sont des mots
   validés ailleurs ; soumis à Grégoire avec B5 (SB5).
2. La démo n'a ni cible évaluée ni pratique de dénotation : aucun exemple réel de ces deux familles. *Non inscrit* :
   non vécu ; signalé.
