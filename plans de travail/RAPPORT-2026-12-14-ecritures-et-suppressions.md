# Rapport : ce qui s'écrit ou s'efface à tort (#1140, #844, #463)

> Lot 2 de la nuit du 13 au 14 déc. 2026, pour la 1.274. Opus, dans le nuage. Branche
> `lot/ecritures-et-suppressions-2026-12-14`, partie de `main` à `8c38c00` (1.273.6 : le mandat disait 1.273.5,
> `main` avait avancé). PR en brouillon. Ni fusion, ni release, ni ligne aux Nouvelles.
> Décisions suivies : `decisions-2026-12-10.md` (#1140 à 7 h 19, #844 à 7 h 21, #463 à 7 h 24).

## À lire d'abord : le refus du trimestre clos ne marchait pas dans l'application

**Fait mesuré (Chromium, 14 déc.).** Le refus de #1075 (22 oct.), qui protège un trimestre clos dans
`sauvegarderDonneesSelonMode`, `modifierEtAnnoncer` et l'annotation, ne se déclenchait **jamais** dans l'application.
Sa sonde `cle('§')` rendait `'§'` : `cle()` ne namespace qu'une clé inscrite aux registres (trimestres.js), et le
refus concluait « pas de trimestre ». Les bancs Vitest de #1075 passaient parce que leur faux `cle` namespace tout.
Trouvé en éprouvant « Mes notes » au clavier : la note s'écrivait dans le trimestre clos malgré la garde.

**Corrigé dans ce lot** (issue 1 : sans ce correctif, aucun refus de #1140 ne parle) : le préfixe vient maintenant
de `obtenirTrimestreId()` (`_trimestreClosRefuse`, modes.js). Banc neuf qui se conduit comme le vrai `cle`
(sentinelle-1140, section R), break-testé.

**Conséquence à connaître (inférence, non vue à l'écran).** Le refus de #1075 devient réel pour la première fois.
134 appels de `sauvegarderDonneesSelonMode` / `modifierEtAnnoncer` sont désormais refusés dans un trimestre clos,
sauf « Permission d'écriture » cochée. C'est la règle que tu as décidée le 22 oct. ; elle n'avait simplement jamais
agi. Neuf d'entre eux sont des écritures de la machine (`discret: true` : migration-diagnostic ×5, migrations,
indices, ensembles-cibles, horaires) : elles seront refusées **en silence** dans un trimestre clos. À regarder au
verdict WebKit, en ouvrant A2025 ou H2026 : une écriture qui manquerait se verrait là.

## #1140 : les gestes qui écrivaient dans un trimestre clos

Recompte du critère de la fiche (`db.setSync(cle(…))`) : **55** sites (56 le 22 oct. ; le jugement de dénotation
écrit maintenant sous une clé de groupe-cours, #1043).

### Refusés à voix haute (le témoin dit « Non enregistré – ‹geste› : ce trimestre est clos… »)

Le refus est posé **en tête du geste, avant toute écriture ou tout fichier effacé** :

| Geste | Où |
|---|---|
| Importer la configuration, Importer la sélection | import-export.js |
| Réimporter depuis les Archives (grilles, échelles, pratiques, productions, cartouches) | reserve-ouvrir.js |
| Importer les copies, réimporter une copie | travaux-import.js (+ l'écran ne dit plus « Import terminé : 0 ») |
| Copies : supprimer, modifier, réassocier ; corbeille : mettre, restaurer, supprimer définitivement, vider ; annotations | travaux-stockage.js |
| Copies multiples : « Appliquer », livrable additionnel | travaux-doublons-ui.js |
| Ouvrir ou supprimer un fichier de modélisation | modelisation.js |
| Carte : tout geste (`setDonnees` non discret), supprimer un élément, importer une carte | planification-donnees.js, planification-carte.js |
| Appliquer la pratique au cours ; enregistrer, supprimer une pratique | pratiques-gestion.js, pratique-manager.js |
| Modalités d'évaluation (geste) | modalites-evaluation.js |
| Enregistrer le jugement (dénotation) | denotation-jugements.js, denotation-saisie-ui.js |
| « Créer mon service » | rencontres.js |
| **Les 3 bloqués à la souris seulement** : supprimer l'horaire, « Mes notes » du rapport, supprimer une pratique (Réglages › Données) | trimestre-v2-horaires.js, profil-etudiant-rapport.js, donnees-v2.js |

**Laissés passer, choix fait seul :** l'archivage des copies (#1028, « Retirer les copies exportées ») et les
écritures de la machine (`discret`). Les préférences d'affichage (groupe, horaire, recherche, cases du rapport) et
les caches recopiés en changeant de groupe-cours ou de cours (`horaireHebdo`, `seancesHoraire`) ne sont **pas**
refusés : ce sont des gestes de navigation, et les refuser empêcherait de parcourir un trimestre clos. Ta décision
listait les gestes qui changent une donnée ; je l'ai lue ainsi.

**Les 3 au clavier, éprouvés (Chromium, indice ; WebKit au Mac)** :
`tests/integration/1140-trimestre-clos-au-clavier.spec.js`. Pour chacun, la souris n'atteint pas l'élément et le
clavier, si (Entrée, frappe) : l'inférence de la fiche était juste. « Mes notes » est éprouvé de bout en bout (rien
n'est écrit, le témoin le dit). Pour l'horaire et la pratique, la spec prouve que le geste part au clavier ; que le
refus vient avant l'écriture, c'est le banc Vitest (l'horaire ouvert vit dans un `let` du module, hors d'atteinte).

**Limite assumée.** La carte n'a pas de mode lecture seule : un geste refusé (ex. « Nouvelle carte ») change l'écran
sans rien écrire, et le témoin le dit. Refuser à l'entrée de chacun des gestes de la carte dépassait le lot.

### Les 14 écritures sans geste : relevées, pas fermées

| Site | Ce qu'il écrit dans un trimestre clos | Effet |
|---|---|---|
| trimestre.js:93 | `calendrierComplet` = `{}` si les dates manquent | Réparation d'un cache ; rien de neuf |
| horaire.js:605 | `seancesCompletes` = `{}` si le calendrier est vide | Cache |
| trimestre-v2-horaires.js:526 | `horaireSelectionne` = null si orpheline | Préférence d'affichage |
| planification-carte.js:599 | `planification_seances`, migration des objectifs | Idempotente |
| planification-donnees.js (`discret`) | ouverture, réparation silencieuse, migrations | Idempotentes |
| pratiques.js:111, :419 | `pratiquesConfigurables`, deux migrations | Idempotentes, à l'initialisation |
| pratique-manager.js:143, :179 | `pratiquesConfigurables`, migration « bibliothèque » | Idempotentes |
| portfolio.js:41 | `portfoliosEleves`, réparation d'un tableau | Une fois |
| interventions.js:1701 | `interventions` = `[]` si absente | Pose une liste vide |
| demo-activation.js:483 | `cartouches_<id>`, retrait des résidus de démo | Une fois (marque) |
| travaux-stockage.js `migrerBlobStatut` | `fichiersTravaux`, ajoute `blobStatut` | Idempotente |
| **travaux-stockage.js `purgerCorbeilleExpiree`** | **efface pour de bon les copies en corbeille depuis plus de 30 jours, et leurs annotations** | **La seule qui détruit une donnée d'élève.** Ouvrir un vieux trimestre clos vide sa corbeille. |
| modalites-evaluation.js `nettoyerLegacy` | `modalitesEvaluation` | Idempotente |

**Tranché par Grégoire (14 déc., 5 h 58) : épargner.** `purgerCorbeilleExpiree` ne purge plus rien quand le trimestre
actif est clos (`estTrimestreArchive`). Banc : `tests/unit/1140-corbeille-trimestre-clos.test.js`.

## #844 : la suppression d'un cours ou d'un service emporte ses captures vides

`recenserDependancesCours` (cours.js) sépare désormais les captures hebdomadaires **vides** (aucune semaine, aucune
intervention : la structure posée à l'ouverture d'un groupe-cours) de celles qui portent quelque chose. Les vides
partent avec la fiche ; une capture non vide bloque toujours. Une valeur illisible ou une clé inconnue compte comme
une donnée (prudence).

**Ajout fait seul** : les captures rangées sous l'id du **cours** lui-même (`h2026_snapshots_<coursId>`, quand aucun
groupe-cours n'était actif) échappaient au recensement. Elles sont maintenant les siennes : vides, elles partent ;
pleines, elles bloquent (avant, elles restaient orphelines sans bloquer).

**Mots proposés**, une ligne par capture dans la confirmation, à la suite des groupes-cours vides :
> · h2026_snapshots_GC1 : captures hebdomadaires vides (aucune semaine capturée), retirées

Le message montre la clé brute, comme les lignes voisines du même message. Banc : sentinelle-449 (D à D4),
break-testé.

## #463 : les productions supprimées reviennent décochées

**Écart avec la prémisse de la décision (fait).** « Comme grilles, échelles et cartouches » : dans le code, ces
trois familles ne reçoivent la marque **que pour les gabarits fournis** (`IDS_GABARITS_HARDCODES`), pas pour une
ressource créée par toi. Et aucun chemin d'import ne lisait la marque : toutes les cases partaient décochées, et
« tout cocher » cochait tout.

**Ce que fait le lot.** Les trois suppressions d'une production du trimestre posent la marque, après une écriture
réussie. À l'import d'un fichier comme dans Archives › ouvrir, une ressource marquée porte un repère et **« tout
cocher » / « Tout » la saute** ; la cocher elle-même la fait revenir. Les pratiques restent sans marque. Je n'ai pas
étendu la marque aux grilles, échelles et cartouches créées par toi : la décision ne le demandait pas.

**Mots proposés** : « (supprimée dans ce trimestre) » à l'import d'un fichier ; « supprimée dans ce trimestre » dans
Archives › ouvrir (le registre de la ligne voisine « déjà présent »).

**Mesuré, rapporté seulement :**
- « Écraser » (même nom, à l'enregistrement d'une grille, échelle ou cartouche) retire l'homonyme **par son nom** et
  garde l'id neuf. Depuis #967, l'homonyme n'est retiré que si rien ne l'emploie (évaluations, productions,
  pratiques, cartouches comptées) : aucune référence ne pend. Le cas « id gardé » ne se pose donc plus.
- Magasins de cartouches au retrait d'une grille : « Supprimer » d'une grille bloque si des cartouches y sont
  (#624) ; Réglages › Données les efface avec elle (`db.remove`). Seul reste : après « Écraser » une grille sans
  cartouche, une clé `cartouches_<id>` vide (`[]`) peut rester. Sans effet observable (issue 3) : rien inscrit.

## Vérifications

- Vitest entier : **14 398 / 14 398** (nuage, après le dernier changement de fichier).
- Bancs neufs, chacun break-testé : `sentinelle-1140-gestes-trimestre-clos` (S, J, G, R),
  `sentinelle-463-productions-supprimees`, sentinelle-449 (D2 à D4).
- Chromium (indice) : la spec clavier verte ; l'ancienne sonde remise la fait rougir. `archivage-lecture-seule-622`
  vert ; `1028-archiver-copies` : 4/5, le rouge est une taille de PDF (« 188,5 Ko » au lieu de « 193,0 Ko »),
  propre au moteur de Chromium, sans lien avec ce lot.
- Cliquet de complexité : six fonctions figées montent de 1 (`creerMonService` de 2, deux points d'entrée), hausses
  écrites dans `HAUSSES_ASSUMEES` ; le compte au-dessus de 15 reste 426.
- **Non vu** : WebKit, iPad, l'écran réel d'un trimestre clos. Jetons `?v=` laissés à l'assemblage. BACKLOG non
  touché.

## Trouvailles hors du lot (issue 2 : inscrire)

- `supprimerPratiqueMateriel` (pratiques-gestion.js) dit « Pratique supprimée » même quand `modifierEtAnnoncer` a
  refusé (trimestre clos) : le témoin dit le refus, la notification dit le contraire.
- `planification-carte` : pas de lecture seule de la carte d'un trimestre clos (voir plus haut).

## Ce qui reste à Grégoire

1. La purge de la corbeille dans un trimestre clos (question ci-dessus).
2. Les mots : ceux de #844, ceux de #463, et les noms de gestes du témoin (« Importer les copies », « Supprimer
   définitivement », « Écrire dans « Mes notes » »…), tous dans le diff.
3. Au verdict WebKit : ouvrir un trimestre clos et vérifier que rien d'attendu ne manque, maintenant que le refus
   de #1075 agit.


## Décisions de Grégoire avant l'assemblage (14 déc. 2026, 5 h 58-5 h 59, Toronto)

- Corbeille d'un trimestre clos : épargnée (codé).
- Mots de #844, de #463 et noms de gestes du témoin : acceptés tels quels.
