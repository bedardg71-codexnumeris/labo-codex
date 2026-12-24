# Le magasin d'un service : `dossiersService` (schéma, version 2)

**Écrit le 2 décembre 2026, avec le lot 1 de l'orthopédagogie ; complété le 3 décembre 2026, avec le lot 2.** Ce
stock durera : ce document dit ce qui s'y range, champ par champ, et ce que le reste de l'application en fait.

**Le schéma est à la version 2 depuis le 2 décembre 2026** (amendement au lot 2, trouvé à l'essai de Grégoire).

- **Ce que le lot 2 remplit** (sans champ neuf) : `episode.fin`, `episode.interventions`, `seance.interventionId`,
  prévus et laissés vides par le lot 1.
- **Ce que la version 2 ajoute** : UN champ, `episodeId`, sur une observation **sans séance**. Voir § 2 bis.
- **La version 1 se lit telle quelle.** Rien n'est réécrit à l'ouverture, aucune migration, aucune observation ancienne
  ne reçoit le champ. Le numéro de version du stock passe à 2 au premier geste qui écrit.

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

Le lot 1 offrait à l'écran le dossier et la séance. **Le lot 2 offre l'épisode et l'intervention.** Un épisode s'ouvre
d'office à la date du jour quand le dossier s'ouvre, et de nouveau si une séance s'inscrit alors qu'aucun épisode n'est
en cours (l'écran l'annonce avant, et le redit après).

**On ne supprime rien** (décision de Grégoire). Un épisode se ferme, une intervention se termine ; les deux se défont
(rouvrir, reprendre). Aucun geste n'efface un épisode, une intervention ni une séance.

## 2. La forme

```
dossiersService = {
  format:  'dossiers-service',      // reconnaît le stock ; autre chose : illisible, on n'écrit pas par-dessus
  version: 2,                       // le numéro de version DANS la donnée ; plus grand que celui du code : on n'écrit pas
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
| `fin` | AAAA-MM-JJ ou `null` | `null` : l'épisode est en cours. Posée par « Fermer l'épisode » (`fermerEpisode`), retirée par « Rouvrir » (`rouvrirEpisode`). |
| `interventions` | liste d'Intervention | Vide tant qu'aucune n'est ajoutée (lot 2). |
| `seances` | liste de Séance | |

Règles de l'épisode (lot 2) :
- **un seul épisode en cours** par dossier : en ouvrir un second, ou en rouvrir un pendant qu'un autre est en cours, est refusé ;
- **fermer** demande une date de fin valide, égale ou postérieure au début, et égale ou postérieure à la dernière séance
  de l'épisode (sinon cette séance sortirait de son épisode) ;
- **rouvrir** retire la fin, et rien d'autre : le dossier redevient exactement celui d'avant la fermeture ;
- fermer un épisode **ne touche pas** ses interventions : une intervention sans fin y reste sans fin.

### Intervention (lot 2)

La réponse à un besoin pendant un épisode. Elle vit dans `episode.interventions`. Quatre champs saisis (supposition de
Cowork, tenue par le lot) : un nom, le besoin, un début, une fin facultative.

| Champ | Type | Sens |
|---|---|---|
| `id` | texte (`INT_…`) | Identité permanente. |
| `nom` | texte (120 au plus) | Obligatoire. |
| `besoin` | texte libre (600 au plus) | Le besoin auquel elle répond. Obligatoire. |
| `debut` | AAAA-MM-JJ | Obligatoire. Aujourd'hui d'office. |
| `fin` | AAAA-MM-JJ ou `null` | Facultative à la création. Posée par « Terminer l'intervention », retirée par « Reprendre ». Jamais avant le début. |
| `horodatage` | texte ISO | Le moment de l'écriture (départage deux interventions du même jour). |

Une intervention s'ajoute à l'épisode **en cours** seulement. Aucun geste ne la retire. Son nom se corrige seulement
par `corrigerNomIntervention` (lot 3, ci-dessous), qui ne touche que ce champ.

### La banque d'interventions (lot 2) : une lecture, pas un stock

`DossiersService.banqueInterventions(service)` rend les **noms** d'interventions déjà employés dans le service, tous
dossiers et tous épisodes confondus, une fois chacun (sans égard à la casse, la première écriture gardée), par ordre
alphabétique. Elle part vide et se remplit par l'usage. **Rien n'est rangé pour elle** : pas de champ, pas de clé.
Aucun besoin n'y entre. Aucune intervention n'est fournie d'avance.

**Lot 3 (7 déc. 2026)** : `usagesBanque(service)` rend, pour chaque nom de la banque, le nombre d'interventions et de
dossiers qui le portent (écran « Interventions »). `corrigerNomIntervention(coursId, ancien, nouveau)` réécrit le
`nom` de **toutes** les interventions qui portent l'ancien nom (sans égard à la casse), dans tous les dossiers et tous
les épisodes, fermés compris. L'identité, le besoin, les dates et les séances rattachées ne changent pas. Une seule
écriture, annulable comme les autres. Refus (`motifsRefusNomIntervention`) : nom vide, ancien nom inconnu
(`INTERVENTION_NOM_INCONNU`), nouveau nom déjà dans la banque (`INTERVENTION_NOM_PRIS`) ; ce dernier refus évite une
fusion qu'aucun geste ne saurait défaire. Changer la casse seule est permis.

### Séance

| Champ | Type | Sens |
|---|---|---|
| `id` | texte (`SEA_…`) | |
| `date` | AAAA-MM-JJ | |
| `description` | texte (2 000 au plus) | Obligatoire. |
| `interventionId` | texte ou `null` | **Facultatif.** `null` : aucune intervention (le départ, et le choix d'office). Sinon l'identité d'une intervention **du même épisode**. Posé à l'inscription, ou après coup (`rattacherSeance`), qui ne change que ce champ de cette séance. |
| `horodatage` | texte ISO | Le moment de l'écriture (départage deux séances du même jour). |
| `modifieeLe` | texte ISO | **Facultatif** (1.290, lot A). Posé par `corrigerSeance` ; absent d'une séance jamais corrigée. |
| `retrait` | `{ horodatage }` | **Facultatif** (1.290, lot A). Posé par `retirerSeance`, enlevé par `reprendreSeance`. Absent : la séance compte. |

### Observation

Une observation est une inscription de « Par standards » (`InscriptionsCibles.construireInscription`), rangée ici avec
deux différences : elle porte **`dossierId`** à la place de `da`, et **`seanceId`**.

| Champ | Type | Sens |
|---|---|---|
| `id` | texte (`INSC_…`) | |
| `type` | `'inscription'` ou `'annulation'` | Une annulation est une entrée de plus ; l'inscription reste. |
| `dossierId` | texte | L'identité du dossier. **Jamais un DA.** |
| `seanceId` | texte ou `null` | La séance où elle a été posée ; `null` : sans séance. (Absent d'une annulation.) |
| `episodeId` | texte ou `null` | **Version 2. Seulement quand `seanceId` est `null`.** L'épisode auquel l'observation appartient, fixé à l'inscription. Absent d'une observation dans une séance (sa séance dit son épisode), d'une annulation, et de toute observation écrite en version 1. |
| `ensembleId`, `cibleId` | texte | L'ensemble du service, le processus. |
| `niveau` | texte ou `null` | Le **code** du niveau ; `null` : une simple remarque. |
| `echelleId` | texte ou `null` | L'échelle sur laquelle le niveau a été posé ; `null` pour une remarque. |
| `date` | AAAA-MM-JJ | **Toujours.** Dans une séance : la date de la séance. Sans séance : celle que l'intervenant·e donne. |
| `horodatage` | texte ISO | Le moment de l'écriture. |
| `origine` | `'observation'` ou `'conversation'` | `'conversation'` : seulement depuis « Observer » dans la vue du service (17 déc. 2026, 1.280). Le formulaire du dossier écrit toujours `'observation'`. |
| `noteBreve` | texte (600 au plus) | La remarque. |
| `criteres` | liste de `{ id, texte, essentiel, respecte }` | L'état des critères du processus au moment de la pose ; `respecte` : `true` ou `null` depuis le formulaire du dossier ; « Observer » (17 déc. 2026, 1.280) pose aussi `false` (« Non respecté »). |
| `tampons` | liste | Vide depuis le formulaire du dossier. Depuis « Observer » (17 déc. 2026, 1.280) : la copie de chaque tampon d'observation retenu (`InscriptionsCibles.construireTampons`), jamais son image. |
| `productionId` | `null` | Sans objet ici. |

Une **annulation** : `{ id, type: 'annulation', inscriptionId, dossierId, ensembleId, cibleId, date, horodatage, raison }`.

Une observation porte au moins un niveau, une remarque, un critère renseigné ou un tampon (`InscriptionsCibles.motifsRefus`).

**« Observer » dans la vue du service (17 déc. 2026, lot 4 de la 1.280)** n'ajoute AUCUN champ et ne change pas la version : il remplit `origine`, `tampons` et `criteres[].respecte` de valeurs que le formulaire du dossier n'écrivait pas. Ses observations sont toujours sans séance (`seanceId: null`, `episodeId` posé) et sans niveau (`niveau: null`).

## 2 bis. La version 2 : l'épisode d'une observation sans séance

**Le défaut de la version 1** (vécu par Grégoire le 2 déc. 2026) : l'épisode d'une observation sans séance se
déduisait de sa date. Une observation inscrite le 2 déc., l'épisode fermé le 2 déc., un nouvel épisode ouvert le
2 déc. : la date tombait dans les deux, et l'observation paraissait dans le nouveau, censé être vide.

**La règle** (décision de Grégoire) : une observation sans séance appartient à l'épisode en cours **au moment où on
l'inscrit**, et n'en change plus.

- **À l'inscription** (`DossiersService.episodeALInscription`) : `episodeId` reçoit l'épisode **en cours** du dossier,
  quelle que soit la date de l'observation. **S'il n'y en a aucun** (le dossier est entre deux épisodes) : l'épisode de
  sa date parmi ceux qui existent à ce moment-là, fixé lui aussi. Ouvrir, fermer ou rouvrir un épisode ensuite ne la
  déplace pas.
- **À la lecture** (`episodeDeLObservation`) : l'épisode nommé ; s'il manque ou s'il est introuvable, celui de la date.
- **Une observation de la version 1** (sans `episodeId`) garde la lecture par date (`episodeDeLaDate`) : un épisode qui
  contient la date, **le plus ancien** s'ils sont deux ; sinon le plus récent qui a commencé à cette date ou avant ;
  sinon le plus ancien. Elle n'est jamais réécrite.
- **Une séance** n'a pas ce défaut et ne change pas : elle est rangée dans son épisode (`episode.seances`), et ses
  observations la suivent.

**Lire une version 2 avec un code de la version 1** : ce code-là la dit « d'une version plus récente », la lit comme
vide et refuse d'écrire. Les lots 1 et 2 partent ensemble : aucun code de la version 1 n'est en ligne.

## 2 ter. Lot 4 : la grille de codes, le relevé d'une copie (10 déc. 2026)

**Version inchangée (2).** Trois champs neufs sur le service, tous facultatifs : absents, ils se lisent vides (et 30
pour le seuil), et aucun n'est écrit avant le premier geste du lot 4. Le code de la 1.270 relit et réécrit le stock
entier sans trier ses champs : il les garde tels quels (vérifié par le banc, C7). Plan :
`plans de travail/PLAN-2026-12-10-ortho-lot-4-codes-sur-une-copie.md`.

| Champ du service | Type | Sens |
|---|---|---|
| `codes` | liste de `{ id (COD_…), code, nom, famille, type? }` | La grille de codes, dans l'ordre posé. `code` : 4 caractères au plus, sans espace, unique sans égard à la casse. `famille` : facultative (`''`). `type` (20 déc. 2026) : `'processus'` pour un processus observé ; **absent** pour une erreur de langue (le champ n'est jamais écrit pour une erreur : une grille d'avant ne change pas). Se lit par `DossiersService.typeDuCode(code)`. |
| `seuilMotsParErreur` | entier, 1 à 1000 | Le seuil du diagnostic, en mots par erreur. Absent : 30. |
| `releves` | liste de Relevé | Les copies relevées, tous dossiers confondus. On y ajoute ; rien ne s'efface. |

**Relevé** : `{ id (REL_…), dossierId, seanceId, episodeId, date, mots, comptes, remarque, horodatage, annulation }`.
- `dossierId` : l'identité du dossier, **jamais un DA**.
- `seanceId` ou `episodeId` : la règle d'une observation (§ 2 bis). Dans une séance, `episodeId` est `null` et `date` est
  celle de la séance ; sans séance, `episodeId` est l'épisode en cours à l'inscription.
- `mots` : entier, 1 ou plus. `comptes` : **chaque code de la grille du moment**, 0 compris,
  `{ codeId, code, nom, famille, nombre }` : lettres, nom et famille sont ceux du moment du relevé ; renommer un code ne
  réécrit aucun relevé. Le **type** du code n'y est PAS rangé (20 déc. 2026) : il se lit dans la grille du moment.
- `annulation` : `null`, ou `{ horodatage }` posé par « Annuler » ; le relevé reste, barré.

**Un code compté** (au moins 1 dans un relevé, annulé compris) ne se retire pas et ne change pas de lettres ; son nom,
son type et sa famille, oui. La règle des niveaux de l'échelle.

**Le diagnostic** (`DossiersService.diagnostic`, lecture pure) : le nombre de mots, le total des erreurs, `motsParErreur`
(mots ÷ erreurs ; `null` sans erreur), le même rapport par code et par famille nommée, et le seuil rendu **à côté, jamais
comparé**. Aucune note, aucun niveau, aucun pourcentage.

**Deux types de codes (20 déc. 2026).** `diagnostic(releve, seuil, codes)` reçoit la grille du service : le total des
erreurs, `motsParErreur`, `parCode` et `parFamille` ne comptent que les **erreurs de langue** ; les **processus
observés** sont rendus à part (`processus : [{ codeId, code, nom, nombre }]`), sans rapport aux mots. Le type se lit dans
la grille **du moment**, par `codeId` : retyper un code relit ses anciennes copies sans réécrire un seul relevé. Un code
absent de la grille se lit comme une erreur. Banc : `tests/unit/ortho-deux-types-de-codes-2026-12-20.test.js`.

**Ce qui voyage** : comme le reste de la clé (§ 5). Le partage et l'export de recherche ne la lisent pas.

## 3. Ce que le dossier affiche

`DossiersService.relireDossier(service, dossierId)` (lecture seule) rend :

- pour chaque processus, le **dernier niveau inscrit** (`NoteCibles.retenirParCible`, règle « recent » : la dernière
  inscription non annulée qui porte un niveau ; la date de la trace, puis le moment de l'écriture) et **toutes ses
  traces datées** ; une remarque sans niveau n'entre pas dans « le dernier niveau » ; annuler la dernière fait revenir
  la précédente ;
- les **épisodes**, du plus récent au plus ancien (lot 2 ; l'épisode en cours d'abord). Chacun rend : ses
  **interventions** (chacune avec ses séances, et chaque séance avec ses observations), ses **séances sans
  intervention**, et ses **observations sans séance**.

**Une observation sans séance n'appartient à aucune intervention.** Elle se lit dans l'épisode qu'elle nomme
(`episodeId`, § 2 bis), à sa date. Chaque observation du dossier se lit ainsi une fois, et une seule. Une séance qui nommerait une intervention introuvable se
lit parmi les séances sans intervention, jamais perdue.

**Le DA provisoire.** Un DA fabriqué par l'application pour un·e élève inscrit·e sans DA (sept chiffres, le premier
est 9 : `_daProvisoire`, `js/rencontres.js`) n'est marqué nulle part dans les données : sa forme est le seul signe
(`DossiersService.daProvisoire`). La vue le dit « DA provisoire », sans montrer le numéro. Rien n'est écrit pour cela.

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
| **Codex, fusionner** | **Depuis la 1.290 (lot B, 23 déc. 2026) : dossier par dossier.** `DossiersService.fusionner(ici, autre, choix)` (fonction pure) réunit les deux stocks par `id`, étage par étage ; `codex.js` l'appelle sur la valeur lue dans la file. Voir § 11. Avant : d'un bloc, « ici » ou « l'autre », et le dossier ajouté sur l'autre appareil se perdait. | `_poserLesDossiers`, `_valeurDesDossiers` (`js/codex.js`) |
| **Réserve (archives)** | **Ne l'emporte pas** : la Réserve travaille par trimestre et par groupe-cours. Décision de Grégoire pour ce lot ; le chemin vers la Réserve est inscrit au BACKLOG. | `js/reserve.js`, `CLES_GLOBALES_INCLUSES` |
| **`supprimerTrimestre`** | **Ne l'atteint pas** : son filtre ne prend que les clés qui portent l'identifiant du trimestre. Les dossiers restent. La liste d'élèves du service dans ce trimestre, elle, part avec lui : les dossiers ouverts restent listés, il n'y a simplement plus d'« élèves sans dossier » venus de ce trimestre. | `js/trimestres.js`, `supprimerTrimestre` |
| **Correction d'un DA** | Une famille de `CorrectionDA.FAMILLES` (`dossiersService`, globale) : l'**attribut `da`** du dossier suit, dans tous les services. Ni l'identité du dossier, ni une séance, ni une observation ne sont touchées. Un dossier qui porte déjà le nouveau DA refuse la correction, comme les autres clés globales. | `js/correction-da.js` ; `DossiersService.corrigerDA` |
| **Anonymisation** | Rien n'est écrit dans le stock. À l'écran, en mode anonymisation, la vue dit « Dossier 1 », « Dossier 2 » (le rang du dossier dans le service) et tait le DA. L'export de recherche anonymisé et l'archive anonymisée ne lisent pas cette clé. ⚠ Le texte des séances et des remarques n'est pas filtré : un prénom écrit dans une remarque s'y lit. | `js/orthopedagogie/vue-orthopedagogie.js` (`nomDuDossier`) |
| **Démonstration** | Tout va à `demo_dossiersService`, qui vit avec les autres clés `demo_*`. La clé réelle n'est ni lue ni écrite. | `DossiersService.cleStock` |
| **Partage (.lcz), import de matériel** | Ne la lisent pas. Un dossier ne voyage jamais par le partage. | |
| **Trimestre clos** | Sans effet : la clé n'appartient à aucun trimestre. | `modifierEtAnnoncer` |

Le lot 2 ne change rien à ce tableau : les épisodes fermés et les interventions voyagent dans la même clé, du même bloc.

## 6. Ce qui n'est PAS dans ce magasin

- Le service lui-même (un cours de nature « service », clé globale `cours`), son groupe-cours et sa liste d'élèves
  (clés du trimestre) : inchangés, créés comme avant par Suivi › Orthopédagogie (`js/rencontres.js`).
- Les rencontres déjà tenues (`<trimestre>_interventions`) : elles restent où elles sont, lisibles en vue étendue. Rien
  n'en est recopié ici.
- Aucune copie d'élève (aucune image), aucun tampon. Les codes d'une copie y sont **comptés** (lot 4, § 2 ter) ; leur pose
  sur l'image de la copie est la suite (4b).

## 7. Garde-fous à l'écriture

- Un stock **illisible** (autre format) ou d'une **version plus récente** refuse toute écriture, avec son motif : on
  n'écrase jamais ce qu'on ne sait pas lire. La lecture, elle, le rend comme vide.
- Aucun semis, aucune migration : la clé n'existe pas tant qu'un geste ne l'écrit pas.
- La version 2 (2 déc. 2026) n'a demandé aucune migration : un champ de plus sur les observations neuves, la version 1 lue telle quelle. Une version qui obligerait à réécrire le stock se décide avec Grégoire : c'est un stock chez les gens.

## 8. Le centre d'aide (lots A, C et D, 10 déc. 2026)

Plan : `plans de travail/PLAN-2026-12-10-centre-d-aide.md`. Rapport : `plans de travail/RAPPORT-2026-12-10-centre-d-aide.md`.

Un service a un **type**. Il ne vit pas dans ce magasin : c'est `cours.typeService` (clé globale `cours`), lu par
`typeServiceDe` (`js/modes.js`, point unique). Seule la valeur `'centre-aide'` s'écrit ; **absent = services adaptés**
(l'orthopédagogie), de sorte qu'aucun service existant n'est réécrit.

La version du stock reste **2**. Quatre champs, tous **facultatifs** ; un stock qui n'en porte aucun se lit comme avant :

| Champ | Où | Qui l'écrit | Ce qu'il dit |
|---|---|---|---|
| `coursEleves` | le service | centre d'aide, Réglages du service › Cours (`enregistrerCoursEleve`) | La courte liste des cours d'où viennent les élèves : `[{ id: 'CRSE_…', nom }]`. On ajoute, on renomme ; rien ne se retire. |
| `trimestreId` | l'épisode | centre d'aide, toute écriture (`calerSurTrimestre`) | Le trimestre sur lequel l'épisode est calé. Au plus un épisode par trimestre et par dossier. |
| `coursEleveId` | l'épisode | centre d'aide, le dossier (`poserCoursEleve`) | Le cours de l'élève ce trimestre-là : une identité de `coursEleves`. Un cours par épisode. |
| `besoinsIds` | l'intervention | **les deux types** (`ajouterIntervention`) | Les processus du service auxquels l'intervention répond : des identités de `ensemble.cibles`. Le champ n'existe que s'il y en a au moins un ; le texte `besoin` peut alors être vide. |

**Le calage sur le trimestre.** Au centre d'aide, la vue passe au magasin un `calage` (`{ trimestreId, finDe }`) à chaque
écriture. Sans calage (les services adaptés), rien ne change. Avec un calage, `calerSurTrimestre` fait, au moment de
l'écriture et jamais à la lecture :

- l'épisode ouvert est de ce trimestre : rien ;
- il ne nomme aucun trimestre (le service est devenu un centre d'aide après coup) : il prend celui-ci ;
- il est d'un autre trimestre : il se ferme (`finCalee` : la fin de ce trimestre-là si elle est connue et passée, sinon
  aujourd'hui ; jamais avant son début ni avant sa dernière séance) ;
- ce trimestre a déjà son épisode, fermé : il se rouvre ; sinon un épisode neuf s'ouvre aujourd'hui.

Un refus n'écrit rien : l'intervention voulue, les besoins et le cours se vérifient **avant** de caler.

**La lecture.** `relireDossier(service, dossierId, trimestreId)` : avec un trimestre, `enCours` désigne l'épisode courant
de ce trimestre (`episodeCourant`), pas « l'épisode sans fin ». L'épisode d'un trimestre quitté, qu'aucune écriture n'a
encore fermé, se lit donc déjà comme un trimestre précédent.

**`supprimerTrimestre`** n'atteint toujours pas cette clé : un épisode garde le `trimestreId` d'un trimestre supprimé. Il
se lit alors comme un trimestre précédent, par ses dates.

## 9. La rencontre ponctuelle, sans dossier (centre d'aide, 14 déc. 2026)

Décisions de Grégoire (11 déc. 2026, 9 h 47 et 12 h 13). Rapport : `plans de travail/RAPPORT-2026-12-14-centre-d-aide-complet.md`.

**Version inchangée (2).** Un champ neuf sur le service, facultatif : absent, il se lit vide ; rien n'est écrit avant
la première rencontre inscrite. Le code de la 1.273 relit et réécrit le stock entier sans trier ses champs : il le garde.

| Champ du service | Type | Sens |
|---|---|---|
| `rencontresPonctuelles` | liste de Rencontre | Les rencontres tenues hors de tout dossier. On y ajoute ; rien ne s'efface. |

**Rencontre** : `{ id (RPO_…), date, trimestreId, nom, coursEleveId, besoinsIds?, intervention, horodatage, annulation }`.
- `trimestreId` : le trimestre actif au moment de l'inscription (le calage) ; sans trimestre actif, rien ne s'écrit.
- `nom` : facultatif (`''` = « sans nom »). Ce n'est **pas** un dossier : aucun dossier n'est ouvert ni touché. Le bilan
  rapproche un nom d'un dossier du service qui porte le même (« Prénom Nom » ou « Nom Prénom », sans égard à la casse).
- `coursEleveId` : une identité de `coursEleves`, ou `null`. `besoinsIds` : la règle de l'intervention (absent s'il n'y
  en a aucun). `intervention` : un nom, comme ceux de la banque ; il n'entre pas dans la banque (`banqueInterventions` ne
  lit que les dossiers) et « Corriger le nom » ne le touche pas.
- `annulation` : `null`, ou `{ horodatage }` posé par « Annuler » ; la rencontre reste, et plus rien ne la compte.

**Ce qui voyage** : comme le reste de la clé (§ 5). ⚠ Le `nom` est écrit en clair, comme le nom d'un dossier.

## 10. Corriger un dossier (1.290, lot A, 23 déc. 2026)

Décision de Grégoire (22 déc. 2026, 21 h 53) : **une séance se corrige sur place ; une séance retirée reste au dossier,
barrée, et peut être reprise.** L'ancien texte n'est pas gardé.

**Deux champs neufs, FACULTATIFS, sur la séance : `modifieeLe` et `retrait`. La version reste 2**, comme pour le lot 4 et
le centre d'aide. ⚠ **Une version de Luciole d'avant la 1.290 garde ces champs** (elle relit et réécrit le stock entier)
**mais COMPTE une séance retirée** : elle ne connaît pas `retrait`. C'est assumé : le cas demande deux appareils dont un
n'est pas à jour, et rien n'y est perdu ; la séance redevient « retirée » dès que l'appareil est à jour.

- **Corriger** (`corrigerSeance`) : la date, la description et l'intervention changent ; `id` et `horodatage` restent.
  La date reste dans son épisode : pas avant son début, pas après sa fin (une séance ne change pas d'épisode). **Les
  observations et les relevés rattachés (`seanceId`) portent la date de la séance : ils la suivent, dans la même
  écriture.** Le « dernier niveau » d'un processus peut donc changer.
- **Retirer, reprendre** (`retirerSeance`, `reprendreSeance`) : seul `retrait` bouge. **Une séance retirée ne compte
  plus, ni ses observations, ni ses relevés**, sans qu'aucun d'eux soit réécrit : ils se lisent barrés avec elle et
  reviennent avec elle.
- **Un seul lecteur des séances qui comptent** : `seancesActives(dossier)` et `seancesActivesDeLEpisode(episode)`. La
  liste des dossiers, la dernière séance d'un épisode (fermeture, calage), le dernier niveau (`relireDossier`), les deux
  bilans, l'accueil et le menu « Séance » d'un relevé passent par lui. Le dossier seul montre la séance barrée
  (`relireDossier` la rend avec `retiree: true`). `codesInscrits` voit toujours ses observations : un niveau inscrit ne
  disparaît pas de l'échelle.
- **Un épisode fermé reste en lecture** : on le rouvre pour corriger, retirer ou reprendre (`EPISODE_EN_LECTURE`).
- **Le besoin d'une intervention** (`corrigerBesoinIntervention`) : `besoin` et `besoinsIds`, avec les refus de l'ajout.
- **Retirer un processus** (`retirerProcessus`) : seulement s'il n'a jamais servi (aucune observation, annulée ou non ;
  aucune intervention ni rencontre ponctuelle qui le nomme). Sinon : refusé, avec le compte. C'est le seul geste du
  magasin qui efface, et il n'efface qu'un processus vide.
- **Le mode anonymisé** : `masqueDesNoms(service, …)` filtre un texte libre À L'AFFICHAGE (description de séance,
  remarque d'observation et de relevé, nom et besoin d'une intervention). Il part des noms et des prénoms des DOSSIERS du
  service et des rencontres nommées, pas de la liste du trimestre actif. **Rien de filtré ne s'écrit** : la vue ferme
  « Corriger » dans ce mode. Limite, dite à l'écran : un surnom ou le nom d'un proche reste lisible.

## 11. Réunir deux stocks, un service sans fiche (1.290, lot B, 23 déc. 2026)

**Version inchangée (2). Aucun champ neuf.** Banc : `tests/unit/dossiers-d-aide-lot-b-reunir-2026-12-23.test.js`.

**La fusion de deux codex** (`DossiersService.fusionner`, pure) :

- un service (`coursId`) seulement dans l'autre codex vient en entier ;
- dossiers, épisodes, interventions, séances, observations, relevés, rencontres ponctuelles, processus, échelles, codes,
  cours des élèves : **union par `id`**. Rien de ce qui n'existe que d'un côté ne se perd ;
- un **retrait** de séance, l'**annulation** d'un relevé ou d'une rencontre d'un côté l'emportent, sans question
  (l'annulation d'une observation est une entrée de plus : elle vient par l'union) ;
- un même élément écrit différemment des deux côtés devient une **différence de son dossier** (`D|coursId|dossierId`) ou
  des **réglages de son service** (`S|coursId` : échelle, processus, codes, seuil, cours des élèves). `codex.js` en fait
  une rangée de la fenêtre de fusion. Sans choix : ici. Le choix ne porte que sur ce qui diffère ;
- les observations et les relevés d'une séance connue des deux côtés reprennent la date retenue pour elle.

**Les pièges.**
1. *Le service créé séparément sur les deux appareils* (deux `ensemble.id`, deux `echelleId`) : l'ensemble et l'échelle
   d'ici restent ceux du service ; `ensembleId` est rebranché dans les observations venues ; deux processus (ou deux
   codes, deux cours d'élèves) **du même nom** n'en font qu'un, sous l'identité d'ici ; l'échelle de l'autre entre dans
   `echelles`, et chaque observation garde la sienne. ⚠ Un niveau posé sur l'échelle de l'autre appareil se lit par son
   code : si les deux échelles n'ont pas les mêmes codes, il se lit comme un code inconnu de l'échelle du service.
2. *Le même élève sous deux dossiers* : même DA **non provisoire**, ils sont réunis sous le dossier d'ici (`dossierId`
   rebranché dans les observations et les relevés). Sinon les deux restent, et la fenêtre le dit s'ils portent le même nom.
3. *Deux épisodes en cours après la réunion* : gardés, et dits. Au centre d'aide, deux épisodes du même `trimestreId`
   n'en font qu'un (le début le plus ancien ; en cours si l'un l'est).
4. L'écriture se calcule sur la valeur **lue dans la file**, jamais sur celle de l'analyse.
5. La même fusion rejouée n'apporte plus rien.

**Un stock illisible ou d'une version plus récente, d'un côté ou de l'autre : aucun mélange.** Celui d'ici reste tel
quel, et la fenêtre le dit. La clé de la démonstration (`demo_dossiersService`) n'entre pas dans la fusion.

**Supprimer un service.** `recenserDependancesCours` (`js/cours.js`) compte les dossiers et les rencontres ponctuelles
du service (`compterDuService`) : la suppression de la fiche est **refusée** tant qu'il y en a. La vue simple garde
aussi la fiche (`_retirerLeCoursSiPlusRienNeLeNomme`).

**Un service déjà sans fiche** (supprimé avant la 1.290) : `servicesSansFiche(stock, idsDesCours)` les trouve. Suivi ›
Services d'aide montre une ligne par service, et un geste, « Remettre ce service », qui crée une fiche de cours **au
même identifiant** (`CoursEntite.creer`, option `idRetrouve`). Rien d'office, et aucun dossier n'est touché. Le type
(centre d'aide ou services adaptés) se devine à ce que seul un centre d'aide écrit.
