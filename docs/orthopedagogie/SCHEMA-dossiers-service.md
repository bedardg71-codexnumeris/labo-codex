# Le magasin d'un service : `dossiersService` (schéma, version 1)

**Écrit le 2 décembre 2026, avec le lot 1 de l'orthopédagogie.** Ce lot crée un stock qui durera : ce document dit ce
qui s'y range, champ par champ, et ce que le reste de l'application en fait.

- **Clé** : `dossiersService`, **globale** (inscrite à `CLES_GLOBALES`, `js/trimestres.js`), jamais préfixée par un
  trimestre. En démonstration : `demo_dossiersService`, jamais la clé réelle.
- **Propriétaire et seul écrivain** : `js/orthopedagogie/dossiers-service.js` (`window.DossiersService`). Toute
  écriture passe par `modifierEtAnnoncer` (la file de la clé, le témoin « Enregistré »).
- **Lecteurs** : `js/orthopedagogie/vue-orthopedagogie.js` (par `DossiersService`), `js/correction-da.js` (une famille
  de `FAMILLES`), `js/codex.js` (comme toute clé).
- **Aucun élève réel, aucun mot d'un dossier réel dans ce document** : les exemples sont fictifs.

## 1. Les quatre étages

Décision de Grégoire (2 déc. 2026), dans cet ordre :

1. le **dossier** : un par élève, ouvert en permanence ;
2. l'**épisode de service** : un début, une fin, plusieurs possibles dans un dossier ;
3. l'**intervention** : la réponse à un besoin pendant un épisode ;
4. la **séance** : une date et sa description.

Le lot 1 n'offre à l'écran que le dossier et la séance. Un épisode s'ouvre d'office à la date du jour quand le dossier
s'ouvre (et de nouveau si une séance s'inscrit alors que tous les épisodes sont fermés). La liste des interventions
existe dans le schéma et reste vide ; la séance porte un champ `interventionId`, vide.

## 2. La forme

```
dossiersService = {
  format:  'dossiers-service',      // reconnaît le stock ; autre chose : illisible, on n'écrit pas par-dessus
  version: 1,                       // le numéro de version DANS la donnée ; plus grand que celui du code : on n'écrit pas
  services: {
    [coursId]: Service              // un service par cours de nature « service » (clé globale `cours`)
  }
}
```

### Service

| Champ | Type | Sens |
|---|---|---|
| `coursId` | texte | L'identité du cours de nature « service » (clé globale `cours`). |
| `echelleId` | texte | L'échelle **du service** : l'identité d'une entrée de `echelles`. |
| `echelles` | liste d'Échelle | Les échelles du service. Une seule dans ce lot. C'est une **liste** pour qu'un processus puisse un jour nommer la sienne (voir § 4). |
| `ensemble` | Ensemble | Les processus du service, dans la forme d'un ensemble de cibles de « Par standards ». |
| `dossiers` | liste de Dossier | Un par élève. |
| `observations` | liste d'Observation | Tout ce qui a été inscrit sur un processus, tous dossiers confondus. On y **ajoute**, on n'y efface rien. |
| `dateCreation`, `dateModification` | texte ISO | Le premier geste qui a écrit, le dernier. |

Un service qui n'a encore rien écrit n'est rangé nulle part : `DossiersService.lireService` rend alors un service
**proposé** (son échelle de départ, rien d'autre), et le premier geste le range.

### Échelle

| Champ | Type | Sens |
|---|---|---|
| `id` | texte (`ECHS_…`) | Identité permanente. Changer les noms des niveaux ne la change pas. |
| `nom` | texte | « Échelle du service ». |
| `niveaux` | liste de Niveau | Du plus bas au plus haut, dans l'ordre où l'intervenant·e les pose. |
| `dateCreation`, `dateModification` | texte ISO | |

**Niveau** : `{ code, nom, description, min, max, valeurCalcul, couleur }`.
L'intervenant·e ne pose que **`code`** (4 caractères au plus, unique sans égard à la casse) et **`nom`** (60 au plus).
Le reste est **rempli d'office** (`DossiersService.niveauxDOffice`) : `min` et `max` sont des parts égales de 0 à 100
dans l'ordre des lignes (pour trois niveaux : 0 à 33,32 ; 33,33 à 66,66 ; 66,67 à 100), `valeurCalcul` va de 0 à 100
par pas égaux, `couleur` est neutre, `description` est vide (ou celle de l'échelle de départ). Ces champs existent
pour une seule raison : la lecture du dernier niveau passe par `ordonnerNiveauxParPlage`, qui lit l'ordre des niveaux
dans leurs bornes. **Aucun n'est une note, et aucun ne s'affiche.**

Au départ, l'échelle proposée reprend les codes et les noms de l'échelle de départ de « Par standards »
(`EnsemblesCibles.echelleDeDepart`) : 0 Données insuffisantes, 1 En apprentissage, 2 Ça y est presque, 3 Acquis,
4 Avancé. Elle se modifie. Un code **déjà inscrit dans un dossier** ne peut être ni retiré ni changé (ses traces ne se
liraient plus) ; son nom, oui.

### Ensemble et processus

`ensemble = { id (ENSS_…), coursId, cibles: [Processus], dateCreation, dateModification }`, écrit par
`EnsemblesCibles.enregistrer` avec le magasin du service.

**Processus** (la forme d'une cible de « Par standards ») :

| Champ | Type | Sens |
|---|---|---|
| `id` | texte (`PROC_…`) | Identité permanente : renommer le processus ne la change pas. |
| `etiquette` | texte (120 au plus) | Le nom du processus. Unique dans le service, sans égard à la casse. |
| `enonce` | texte | Vide dans ce lot (aucun écran ne le pose). |
| `criteres` | liste de `{ id (CRIT_…), texte, essentiel: false }` | Facultatifs. Un critère dont le texte ne change pas garde son identité. |
| `poids` | nombre | **1 d'office** (exigé par la forme d'une cible ; aucune note ne le lit ici). |
| `terminale` | booléen | `false` d'office. |
| `echelleId` | texte, **facultatif** | Absent dans ce lot. Le jour où il existe, ce processus se lit sur cette échelle-là (voir § 4). |

### Dossier

| Champ | Type | Sens |
|---|---|---|
| `id` | texte (`DOS_…`) | **L'identité du dossier.** Rien d'autre ne le désigne. |
| `da` | texte | Un **attribut** : le DA de l'élève au moment de l'ouverture (un DA provisoire commence par 9). Se corrige sans rien réécrire d'autre. |
| `nom`, `prenom` | texte | Attributs, recopiés de la liste du service au moment de l'ouverture. |
| `dateOuverture` | AAAA-MM-JJ | |
| `episodes` | liste d'Épisode | Au moins un dès l'ouverture. |

### Épisode de service

| Champ | Type | Sens |
|---|---|---|
| `id` | texte (`EPI_…`) | |
| `debut` | AAAA-MM-JJ | |
| `fin` | AAAA-MM-JJ ou `null` | `null` : l'épisode est ouvert. Aucun écran ne le ferme dans ce lot. |
| `interventions` | liste d'Intervention | **Vide dans ce lot.** |
| `seances` | liste de Séance | |

**Intervention** (réservée, aucun écran, aucune entrée dans ce lot) : sa forme sera fixée au lot qui l'offre. Elle
vivra dans `episode.interventions`, portera une identité (`INT_…`), et une séance la désignera par `interventionId`.
Rien dans le stock du lot 1 ne dépend de ses autres champs.

### Séance

| Champ | Type | Sens |
|---|---|---|
| `id` | texte (`SEA_…`) | |
| `date` | AAAA-MM-JJ | |
| `description` | texte (2 000 au plus) | Obligatoire. |
| `interventionId` | texte ou `null` | **Facultatif, `null` dans ce lot.** |
| `horodatage` | texte ISO | Le moment de l'écriture (départage deux séances du même jour). |

### Observation

Une observation est une inscription de « Par standards » (`InscriptionsCibles.construireInscription`), rangée ici avec
deux différences : elle porte **`dossierId`** à la place de `da`, et **`seanceId`**.

| Champ | Type | Sens |
|---|---|---|
| `id` | texte (`INSC_…`) | |
| `type` | `'inscription'` ou `'annulation'` | Une annulation est une entrée de plus ; l'inscription reste. |
| `dossierId` | texte | L'identité du dossier. **Jamais un DA.** |
| `seanceId` | texte ou `null` | La séance où elle a été posée ; `null` : sans séance. (Absent d'une annulation.) |
| `ensembleId`, `cibleId` | texte | L'ensemble du service, le processus. |
| `niveau` | texte ou `null` | Le **code** du niveau ; `null` : une simple remarque. |
| `echelleId` | texte ou `null` | L'échelle sur laquelle le niveau a été posé ; `null` pour une remarque. |
| `date` | AAAA-MM-JJ | **Toujours.** Dans une séance : la date de la séance. Sans séance : celle que l'intervenant·e donne. |
| `horodatage` | texte ISO | Le moment de l'écriture. |
| `origine` | `'observation'` | |
| `noteBreve` | texte (600 au plus) | La remarque. |
| `criteres` | liste de `{ id, texte, essentiel, respecte }` | L'état des critères du processus au moment de la pose ; `respecte` : `true` ou `null` (l'écran de ce lot ne pose pas `false`). |
| `tampons` | liste | Vide dans ce lot. |
| `productionId` | `null` | Sans objet ici. |

Une **annulation** : `{ id, type: 'annulation', inscriptionId, dossierId, ensembleId, cibleId, date, horodatage, raison }`.

Une observation porte au moins un niveau, une remarque ou un critère coché (`InscriptionsCibles.motifsRefus`).

## 3. Ce que le dossier affiche

`DossiersService.relireDossier(service, dossierId)` (lecture seule) rend :

- pour chaque processus, le **dernier niveau inscrit** (`NoteCibles.retenirParCible`, règle « recent » : la dernière
  inscription non annulée qui porte un niveau ; la date de la trace, puis le moment de l'écriture) et **toutes ses
  traces datées** ; une remarque sans niveau n'entre pas dans « le dernier niveau » ; annuler la dernière fait revenir
  la précédente ;
- le **journal**, du plus récent au plus ancien : chaque séance avec ses observations, et chaque observation sans
  séance à sa date.

Aucune note, aucune valeur, aucun pourcentage n'est rendu ni affiché.

## 4. Passer plus tard à une échelle par processus

Le rangement le permet sans réécrire un dossier :

- les échelles sont une **liste** (`service.echelles`), et le service en désigne une (`service.echelleId`) ;
- un processus peut porter `echelleId` : `DossiersService.echelleDuProcessus(service, processus)` est le **seul**
  endroit qui choisit entre l'échelle du processus et celle du service ;
- chaque observation garde `echelleId`, l'échelle de sa pose.

Le jour venu : ajouter une échelle à la liste, poser `echelleId` sur le processus. Les observations déjà écrites ne
bougent pas. Ce qu'il restera à décider ce jour-là : le sort des traces posées sur l'ancienne échelle d'un processus
qui en change.

## 5. Ce que le reste de l'application fait de cette clé

| Qui | Ce qu'il en fait | Mesuré où |
|---|---|---|
| **Codex, enregistrer** | Le fichier emporte toutes les clés, celle-ci comprise (hors `_codex_…`). | `js/codex.js`, `genererCodex` (collecte de `db.keys()`) |
| **Codex, ouvrir** | La clé du fichier **remplace** celle de l'appareil, en entier. Un fichier qui ne la porte pas laisse celle de l'appareil (constat général, déjà inscrit : #1313). | `chargerCodex` |
| **Codex, fusionner** | La valeur est un objet, pas une liste à `id` : la fusion la traite **d'un bloc**. Absente ici : elle vient. Différente des deux côtés : un conflit pour la clé entière, « ici » ou « l'autre » (sans choix : ici). Deux appareils qui ont chacun ajouté un dossier ne se fusionnent donc pas dossier par dossier. | `_analyserFusion`, `_valeurApresFusion` |
| **Réserve (archives)** | **Ne l'emporte pas** : la Réserve travaille par trimestre et par groupe-cours. Décision de Grégoire pour ce lot ; le chemin vers la Réserve est inscrit au BACKLOG. | `js/reserve.js`, `CLES_GLOBALES_INCLUSES` |
| **`supprimerTrimestre`** | **Ne l'atteint pas** : son filtre ne prend que les clés qui portent l'identifiant du trimestre. Les dossiers restent. La liste d'élèves du service dans ce trimestre, elle, part avec lui : les dossiers ouverts restent listés, il n'y a simplement plus d'« élèves sans dossier » venus de ce trimestre. | `js/trimestres.js`, `supprimerTrimestre` |
| **Correction d'un DA** | Une famille de `CorrectionDA.FAMILLES` (`dossiersService`, globale) : l'**attribut `da`** du dossier suit, dans tous les services. Ni l'identité du dossier, ni une séance, ni une observation ne sont touchées. Un dossier qui porte déjà le nouveau DA refuse la correction, comme les autres clés globales. | `js/correction-da.js` ; `DossiersService.corrigerDA` |
| **Anonymisation** | Rien n'est écrit dans le stock. À l'écran, en mode anonymisation, la vue dit « Dossier 1 », « Dossier 2 » (le rang du dossier dans le service) et tait le DA. L'export de recherche anonymisé et l'archive anonymisée ne lisent pas cette clé. ⚠ Le texte des séances et des remarques n'est pas filtré : un prénom écrit dans une remarque s'y lit. | `js/orthopedagogie/vue-orthopedagogie.js` (`nomDuDossier`) |
| **Démonstration** | Tout va à `demo_dossiersService`, qui vit avec les autres clés `demo_*`. La clé réelle n'est ni lue ni écrite. | `DossiersService.cleStock` |
| **Partage (.lcz), import de matériel** | Ne la lisent pas. Un dossier ne voyage jamais par le partage. | |
| **Trimestre clos** | Sans effet : la clé n'appartient à aucun trimestre. | `modifierEtAnnoncer` |

## 6. Ce qui n'est PAS dans ce magasin

- Le service lui-même (un cours de nature « service », clé globale `cours`), son groupe-cours et sa liste d'élèves
  (clés du trimestre) : inchangés, créés comme avant par Suivi › Orthopédagogie (`js/rencontres.js`).
- Les rencontres déjà tenues (`<trimestre>_interventions`) : elles restent où elles sont, lisibles en vue étendue. Rien
  n'en est recopié ici.
- Aucune copie d'élève, aucun code posé sur une copie, aucun tampon.

## 7. Garde-fous à l'écriture

- Un stock **illisible** (autre format) ou d'une **version plus récente** refuse toute écriture, avec son motif : on
  n'écrase jamais ce qu'on ne sait pas lire. La lecture, elle, le rend comme vide.
- Aucun semis, aucune migration : la clé n'existe pas tant qu'un geste ne l'écrit pas.
- Passer à une version 2 demandera une migration explicite, décidée avec Grégoire : c'est un stock chez les gens.
