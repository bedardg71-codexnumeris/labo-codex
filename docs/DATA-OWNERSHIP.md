# Registre de propriété des clés de stockage

> **Version** : Beta 99.62 (22 mai 2026, Sprint A)
> **Source** : `scripts/audit-ssot.py` (auto-régénérable) — Livrable 1 du Sprint A
>             + chantiers Cat-B post-merge (21 mai) + cycle AQPC pré-3-juin (22 mai)
> **Audit annuel de référence** : `audit/reports/03-1-ssot.md` (Beta 99.42, 12 mai 2026)
> **Objectif** : documenter qui a le droit d'écrire dans chaque clé pour prévenir
>               les violations SSOT, et tracer la dette résiduelle pour Sprint C.
> **Inventaire régénéré le 11 oct. 2026 (1.198.0, lot 13)** : `scripts/audit-ssot.{json,md}` sont à jour ; les
> 83 clés que ce registre ne déclarait pas sont listées en annexe, sans propriétaire déclaré. Les tables
> ci-dessous n'ont pas été réécrites : leurs listes de contourneurs datent toujours du 22 mai.
> **Note de currency (3 juillet 2026, #363)** : les colonnes NS/G des modèles de
> travail ont été réalignées sur le code post-#358 (`grillesTemplates`,
> `echellesTemplates`, `pratiquesConfigurables` = namespacées). Les listes de
> contourneurs datent de l'audit Beta 99.62 (22 mai) — re-générer via
> `scripts/audit-ssot.py` avant de s'y fier pour un chantier.

---

## Conventions

- **Propriétaire** : le module qui CRÉE et MET À JOUR la donnée canonique. Un seul par clé.
- **Lecteurs** : modules qui lisent via `obtenirDonneesSelonMode()` ou `db.getSync()`.
- **Contourneurs** : modules qui écrivent directement sans passer par le propriétaire.
- **NS** : namespacée par trimestre (via `cle('nomCle')`). **G** : globale.

**Méthode de mise à jour** : `python3 scripts/audit-ssot.py` régénère
`scripts/audit-ssot.{json,md}` à partir du code. Pour chaque clé en violation,
le présent registre déclare l'owner cible et liste les contourneurs comme dette.
Le script ne capture pas les écritures via variable opaque (`const CLE_X = 'foo';
db.setSync(CLE_X, …)`) — ces cas sont marqués « via variable » dans les notes
ci-dessous.

---

## Données étudiantes (critiques)

| Clé | NS/G | Propriétaire | Lecteurs principaux | Contourneurs | Taille |
|-----|------|-------------|---------------------|-------------|--------|
| `groupeEtudiants` | NS | `trimestre-v2.js` (via variable, 32 lecteurs) | etudiants, evaluation-*, indices, portfolio, profil-etudiant-*, travaux-*, statistiques | migrations (init), demo-activation | < 200 Ko |
| `evaluationsSauvegardees` | NS | `evaluation-sauvegarde.js` (post-refactor 21 mai) | liste-evaluations, profil-etudiant-*, travaux-resolution, export-pdf (36 lecteurs) | **7 contourneurs : echelles, evaluation-jetons, evaluation-chargement, evaluation, liste-evaluations, migration-diagnostic, travaux-ui** (violation #2 ci-dessous) | ~1.2 Mo (IDB) |
| `presences` | NS | `saisie-presences.js` | indices, profil-etudiant, presences-apercu (7 lecteurs) | — (corrigé Tier 6.4, avril 2026) | < 200 Ko |
| `notesRetenues` | NS | `note-retenue.js` (8 déc. 2026 : la note finale fixée par l'enseignant·e, objet `{ [da]: {note, calculeeAuMoment, date} }`, par le témoin) | profil-etudiant-sections-affichage, tableau-notation, export-resultats-finaux, synthese-retroaction-data | — | < 200 Ko |
| `notesChangees` | NS (**25 déc. 2026** : inscrite à `CLES_NAMESPACEES`, à `db._SSOT_OWNERS`, à `CorrectionDA.FAMILLES`, à la Réserve `CLES_FILTRER_PAR_DA`, au schéma de `codex-data-anonyme.js`, aux libellés de la fusion du codex) | `notes-changees.js` (les notes du cours changées par une correction de Luciole : objet `{ [da]: {avant, maintenant, pratique, correction, date, vu, gardee} }` ; `avant` ou `maintenant` à null : note non constructible de ce côté ; écrite par `db.setSync`, sans témoin, depuis le calcul des indices, `portfolio.js`, AVANT l'écriture d'`indicesCP` ; puis par la fenêtre « Des notes ont changé », `vu` et `gardee`) | notes-changees (la fenêtre) | — (collection neuve ; elle voyage avec le codex ; jamais écrite sans correction déclarée dans `CORRECTIONS`, ni dans la démo, ni dans un trimestre archivé ou remplacé par un plus récent) | < 50 Ko |
| `notesLivrees` | NS | `cloture-trimestre.js` (24 déc. 2026 : la note finale de chaque élève, inscrite à « Clore », objet `{ [da]: {note, retenue} }` ; `note` null = aucune note livrée ; `retenue` = fixée par l'enseignant·e) | codex-data-anonyme.js (fichier sans nom), portrait de fin de trimestre (à venir) ; nommée par `CLES_TRIMESTRE`, la Réserve, `CorrectionDA.FAMILLES`, `vue-simple-donnees.js` | — | < 200 Ko |
| `fichiersTravaux` | NS | `travaux-stockage.js` | travaux-ui, travaux-export-pdf | `migration-diagnostic.js` (rétention IDB) | ~3.8 Mo (IDB) |
| `annotationsTravaux` | NS | `travaux-stockage.js` | travaux-ui, travaux-export-pdf | `modelisation.js` (cas particulier outils) | < 200 Ko |
| `fichiersModelisation` | NS | `modelisation.js` (ouvrir, reprendre, supprimer), `tableau-blanc-rangement.js` (répartition de l’ancienne liste commune) | modelisation, codex (liste de fichiers), fichiers-restes | Tableau blanc, lot A (27 déc. 2026) : les documents du tableau blanc, par trimestre ; `groupeCoursId` sur la fiche (absent : commun). L’ancienne clé nue est répartie puis retirée ; les boucles du démarrage la sautent (`CLES_A_REPARTITION_PROPRE`). Exclue de l’archive d’un groupe et du fichier anonymisé. | < 200 Ko |
| `tableauxBlancs` | NS | `tableau-blanc-tableaux.js` (seul point d’accès : créer, renommer, dupliquer, supprimer, dater) | modelisation (menu des tableaux), codex (réunion : `_lierLesTableaux`), reserve (archive d’un groupe : `_collecterLesTableaux`) | Tableau blanc, lot B (28 déc. 2026) : les FICHES des tableaux vides d’un trimestre, `{ id, nom, fond, dateCreation, dateModification, groupeCoursId? }` (sans groupe : commun). Le contenu de chaque tableau vit dans SA clé, `<trimestre>_tableauBlanc_<id>` (`{ version, objets }`) : fiche et contenu se créent, se suppriment, se réunissent et s’archivent ENSEMBLE. Ni l’une ni l’autre ne part dans le fichier anonymisé (`CLES_LAISSEES`, `PREFIXES_LAISSES`). Sans trimestre, aucun tableau. | une fiche < 300 o ; un contenu : ~0,7 Ko par trait de 60 points (IDB) |
| `tableauBlanc` | NS (nom de famille : seule `tableauBlanc_<id>` est écrite) | `tableau-blanc-tableaux.js` (`enregistrerContenu`, écriture ATTENDUE ; `creer`, `supprimer`) | `tableau-blanc-moteur.js` par `modelisation.js` | voir `tableauxBlancs` | IDB SEUL, à la demande (`CLE_A_LA_DEMANDE`, db.js) : jamais chargée au démarrage, invisible à `getSync`, lue par `await db.get`. Lot B2 : `objets` porte quatre sortes (`k` : `trait`, `forme`, `texte`, `tampon`), lot C `image`, lot C3 `video` (nom, poids, durée et place ; ⛔ jamais le fichier, qui reste sur l’appareil), lot C3-b `pointeur` (un trait éphémère et son minutage, attaché à une vidéo) ; une sorte inconnue est gardée telle quelle, ni dessinée ni prise |
| `imagesTableauBlanc` | NS | `tableau-blanc-tableaux.js` (`inscrireImage` : le fichier AVANT sa fiche ; `libererImages` : sortie de la liste, puis du magasin si plus aucune liste ne désigne le fichier) | modelisation (pose, fermeture et suppression d’un tableau), codex (liste de fichiers : `LISTES_DE_FICHIERS`), demo-activation, fichiers-restes | Tableau blanc, lot C · Les fichiers d’images posées sur les tableaux du trimestre (photos, pages de documents). La fiche d’un tableau (`tableauxBlancs[].images`) dit lesquels son contenu désigne. Ne part ni dans l’archive d’un groupe ni dans le fichier anonymisé
| `_codex_appareil_vuesTableauBlanc` | **Appareil** (localStorage direct ; le préfixe `_codex_` la tient hors du codex et de la réunion) | `modelisation.js` (`ecrireVue`) | `modelisation.js` (`lireVues`) | Tableau blanc, lot B : la place et l’agrandissement de chaque tableau sur CET appareil, `{ '<trimestre>/<id>': { x, y, z } }`, 60 au plus. | < 5 Ko |
| `corbeilleFichiers` | NS | `travaux-stockage.js` | travaux-ui | `migration-diagnostic.js` (rétention) | < 200 Ko |
| `_copiesAuxArchives` | **G** (#1028, 5 oct. 2026 — hors de toute clé `<trimestre>_*` : E3 ne la compare pas, E1 ne l'archive pas ; voyage dans le codex) | `reserve-copies.js` (« Archiver les copies » pose la marque AVANT de retirer les fichiers ; `lever` la retire pour les copies dont le fichier est revenu) | `reserve-copies.js` (`estAuxArchives`, `copiesParties`) ; travaux-visionneuse, travaux-ui (badge, miniatures, fusion, éditeur), travaux-export-pdf, travaux-archivage (bilans « aux archives ») ; codex.js et import-export.js (une copie marquée n'est ni attendue ni « manquante ») ; reserve-trimestre.js et reserve.js (refus d'une nouvelle archive) ; reserve-reglages.js (bouton « Faire revenir » de la ligne du trimestre) | `reserve-renvoyer.js` (E3 lève la marque du trimestre renvoyé) ; `reserve-revenir.js` (« Faire revenir » lève celle des copies revenues, via `lever`) | `{ <trimestre>: { dossier, uuid, date, ids: { <id>: true } } }`. Une copie est « aux archives » si elle est marquée ET que son fichier manque : une copie marquée encore là (geste interrompu) se montre normalement. Les fiches, annotations et évaluations ne sont jamais touchées |
| `<trim>_elevesDesinscrits` | NS (**#1012, 2 oct. 2026**, l'élève désinscrit) | `trimestre-v2-etudiants.js` (`supprimerEtudiantV2`, après le retrait de la fiche — seul « Supprimer » l'écrit ; décrochage, inactivité, réactivation et changement de groupe-cours jamais) | `import-export.js` (`executerImportSelectif` : `dasElevesEcartes` puis `ecarterElevesDesinscrits` sur les cinq familles, avant la fusion) | — | `[{ da, date }]`. Un DA de la trace absent de `groupeEtudiants` n'entre plus par l'import par cases (fiche, copies, évaluations, présences, annotations). Ce qui reste de l'élève dans l'espace n'est pas effacé. Voyage dans le codex et l'export comme toute clé du trimestre ; sans semis. Ouvrir un codex entier la restaure telle qu'elle était ce jour-là |
| `portfoliosEleves` | NS | `portfolio.js` | indices, profil-etudiant-sections-affichage (réflecteur lecture seule) | `profil-etudiant-sections-affichage.js` (écrit aussi — à investiguer, voir §Violations) | < 200 Ko |
| `interventions` | NS | `interventions.js` | evaluation, trimestres | — | < 200 Ko |
| `devisMinisteriels` | **G** (**lot du devis ministériel, 28 nov. 2026** — inscrite à `CLES_GLOBALES` : un devis du ministère ne change pas d'un trimestre à l'autre ; survit à `supprimerTrimestre`, part dans le codex comme toute clé, ABSENTE de la Réserve ; importée par cases depuis le second amendement) | `materiel-devis.js` (seul écrivain, `modifierEtAnnoncer` à deux gestes : « Ranger ce devis », et l'import par cases — `devisImport.importer`, appelé par `import-export.js` pour les cases cochées ; un devis du même code n'est remplacé qu'après comparaison ; aucun geste ne supprime) | `materiel-devis.js` (Conception › Apporter mon matériel : la liste des devis rangés, « Rouvrir ») ; à venir, la création d'un cours | — | `[{ id: 'DEVIS_…', code, enonce, contexte: [texte], elements: [{ texte, criteres: [texte] }], activites: { discipline, ponderation, unites, heures, precisions }, dateCreation, dateModification }]`. Un devis par code. **Aucune fiche de `cours` n'est lue ni écrite** (décision de Grégoire, 28 nov., 8 h 08). Lue par `devisLecture.reserveSure` (formes bornées : la réserve voyage). Sans semis ni migration. **En démonstration** (second amendement, 28 nov.) : lecture et écriture vont à `demo_devisMinisteriels`, jamais à la clé réelle (`cleReserve`) ; elle vit avec les autres clés `demo_*` (hors codex, effacée par « remettre la démo à neuf ») |
| `dossiersService` | **G** (**orthopédagogie, lot 1, 2 déc. 2026**, décision de Grégoire — inscrite à `CLES_GLOBALES` : le magasin d'un service vit HORS trimestre, un dossier par élève traverse les années ; survit à `supprimerTrimestre`, part dans le codex comme toute clé, ABSENTE de la Réserve ; en démonstration, `demo_dossiersService`) | `orthopedagogie/dossiers-service.js` (seul écrivain, `modifierEtAnnoncer` ; gestes : ouvrir un dossier, inscrire une séance, inscrire ou annuler une observation, enregistrer un processus, enregistrer l'échelle ; **lot 2, 3 déc. 2026** : fermer, rouvrir, ouvrir un épisode ; ajouter, terminer, reprendre une intervention ; rattacher une séance à une intervention de son épisode ; `EnsemblesCibles.enregistrer` et `InscriptionsCibles.inscrire` / `annuler` y écrivent PAR le magasin que ce module leur donne, jamais directement ; un stock illisible ou d'une version plus récente refuse l'écriture) ; `correction-da.js` (écrivain transversal : l'attribut `da` d'un dossier, par `DossiersService.corrigerDA`) | `orthopedagogie/vue-orthopedagogie.js` (la vue d'orthopédagogie, par `DossiersService`) | — | `{ format: 'dossiers-service', version: 2, services: { [coursId]: { coursId, echelleId, echelles[{ id, nom, niveaux[{ code, nom, description, min, max, valeurCalcul, couleur }] }], ensemble{ id, coursId, cibles[processus] }, dossiers[{ id, da, nom, prenom, dateOuverture, episodes[{ id, debut, fin, interventions[], seances[{ id, date, description, interventionId, horodatage }] }] }], observations[{ id, type, dossierId, seanceId, episodeId, ensembleId, cibleId, niveau, echelleId, date, horodatage, origine, noteBreve, criteres[], tampons[], productionId }] } } }`. **Schéma champ par champ, et ce qu'en font le codex, la Réserve, `supprimerTrimestre`, la correction d'un DA et l'anonymisation : `docs/orthopedagogie/SCHEMA-dossiers-service.md`.** Le dossier a SON identité (`DOS_…`) ; le DA n'est qu'un attribut ; une observation porte `dossierId`, jamais un DA. **VERSION 2 (amendement du 2 déc. 2026)** : `episodeId` sur une observation SANS séance, l'épisode en cours à son inscription, qu'elle garde ; la version 1 se lit telle quelle (lecture par date pour une observation sans ce champ), rien n'est réécrit à l'ouverture, le numéro passe à 2 au premier geste qui écrit. **Lot 2 (3 déc. 2026)** : le lot remplit `episode.fin`, `episode.interventions[{ id, nom, besoin, debut, fin, horodatage }]` et `seance.interventionId`, prévus par le lot 1 ; la banque d'interventions est une LECTURE (`banqueInterventions` : les noms déjà employés), jamais rangée ; rien ne s'efface (un épisode se ferme et se rouvre, une intervention se termine et se reprend). Sans semis ni migration. Aucune note. Les clés du trimestre (`inscriptionsCibles`, `ensemblesCibles`) ne reçoivent RIEN d'un service **Centre d'aide (lots A, C, D, 10 déc. 2026)** : version inchangée (2), quatre champs facultatifs (`coursEleves`, `episode.trimestreId`, `episode.coursEleveId`, `intervention.besoinsIds`) ; le type du service vit sur la fiche du cours (`cours.typeService`, seule valeur écrite : `'centre-aide'`). Détail : `docs/orthopedagogie/SCHEMA-dossiers-service.md` § 8. |
| `registreLongitudinal` | **G** (**#915, 17 sept. 2026** — inscrite à `CLES_GLOBALES` : un élève traverse les trimestres, sa fiche ne vit dans aucun ; survit à `supprimerTrimestre`, figure dans l'export complet, ABSENTE de la Réserve) | `registre-longitudinal.js` (seul écrivain, `db.set` au GESTE seulement — le rendu et l'ouverture du sous-onglet ne font que lire ; un registre absent ou illisible se lit comme vide, sans semis) | `registre-longitudinal.js` (Suivi › Cheminement, dans Labo jusqu'au 1er janv. 2027) (↻ #1074, 6 déc. 2026 : `exporterFormatRecherche`, dans `trimestres.js`, ne lit plus le registre — l'export anonymisé ne porte plus les résultats ultérieurs) | — | `{ format: 'registre-longitudinal', version: 1, eleves: { [da]: { da, nom, prenom, inscritLe, dossiers[], resultatsUlterieurs[{ cours, trimestre, note, origine? }], reprise913?, regle? } }, regles: { [code du cours d'origine]: { coursVises[], trimestresDAttente } } }` (↻ lot A de la borne, 25 déc. 2026 : `regles` et `eleve.regle`, écrits par `fixerRegle` et `fixerRegleEleve` ; un registre plus ancien n'en a pas, ils se posent au premier geste ; ↻ lot B de la borne, 25 déc. 2026 : `fermerSuivis` efface les fiches des suivis « à fermer » et ajoute à `suivisFermes` une trace SANS NOM `{ le, nombre, fichier }` ; le fichier anonymisé, lui, n'est écrit nulle part dans l'application) ; **lot 3** : `ajouterResultat`, `retirerResultat`, `retirerDuRegistre` (purge les modèles orphelins) — toujours une seule clé écrite ; `reprise913` = le stock de `<trim>_resultatsUlterieurs` a été RECOPIÉ pour ce DA (`origine: 'cadre'`), le registre fait foi ; format DISTINCT de `codex-data` v1 ; `modeles: { grilles: { '<trim>:<id>': copie }, echelles }` rangés UNE fois par trimestre (mesuré le 18 sept. sur le pack démo : 15,5 Ko par dossier sinon) ; **capture en LECTURE SEULE sur les trimestres (lot 2, livré 1.144.0)** : lit par `cleSource(nomCle, trimestreId)`, jamais en changeant le trimestre actif, indices LUS tels que stockés (jamais `calculerEtStockerIndicesCP`), prouvé par sentinelle (une seule écriture, stock identique) et banc WebKit (trimestre actif archivé) |
| `jugementsDenotation` | NS | `pratiques/denotation-jugements.js` (#318, DEN couche 2) | moteur DEN `pratique-configurable.js` (lecture seule au calcul) ; UI de saisie profil (écriture, DEN-2) | — (collection neuve, aucune migration) | < 200 Ko |
| `ensemblesCibles` | NS (**lot 1 « Par standards », 21 nov. 2026** — inscrite à `CLES_NAMESPACEES`, à `db._SSOT_OWNERS`, à la Réserve `CLES_SANS_FILTRE`, à `_estBiblioPartagee` du codex) | `pratiques/ensembles-cibles.js` (`EnsemblesCibles.enregistrer`, appelé par l'assistant de pratique à la création ou à la modification d'une pratique par standards ; et, depuis le 21 nov. 2026, par la vue simple, `vue-simple.js` : les cibles écrites une par ligne, puis leur réglage, chaque cible gardée entière) | `wizard-pratique-v2.js` (réédition) ; `pratiques-gestion.js` (la fiche MONTRE les cibles, sans les éditer) ; `pratiques/note-cibles.js` (lots 3 et 4 : le niveau retenu et la note, lecture seule) | — (collection neuve, aucune migration ; l'ancienne clé nue `objectifsTemplates` reste telle quelle, ni lue ni réécrite) | `[{ id, coursId, cibles: [{ id, etiquette, enonce, criteres: [{ id, texte, essentiel }], poids, terminale }], dateCreation, dateModification }]`. Une pratique la désigne par `configuration.ensembleCiblesId`, avec `echelleId` et `niveauSansDonnee` (un code de l'échelle, qui vaut 0 %) ; lots 3 et 4 : `configuration.doubleSeuil = { actif, seuil, plafond }` (éteint, 60, 55 d'office), écrit par la fiche de la pratique (`pratiques-gestion.js`), gardé par l'assistant à la réédition ; 30 nov. 2026 : `configuration.niveauRetenu` (`'meilleur'` ou `'recent'` ; absent ou inconnu : « meilleur », `NoteCibles.lireRegleRetenu`), écrit SEULEMENT quand l'enseignant·e change la règle, par la fiche (`pratiques-gestion.js`) ou par la vue simple (`vue-simple.js`), gardé par l'assistant à la réédition, emporté avec la pratique. Identités permanentes des cibles et des critères. Aucun DA : pas à `CorrectionDA.FAMILLES`. < 200 Ko |
| `inscriptionsCibles` | NS (**lot 2 « Par standards », 21 nov. 2026** — inscrite à `CLES_NAMESPACEES`, à `db._SSOT_OWNERS`, à `CorrectionDA.FAMILLES` (champ `da`), à la Réserve `CLES_FILTRER_PAR_DA`, aux clés de résultats du retrait d'un groupe (`vue-simple-donnees.js`), aux libellés de la fusion du codex ; la suppression d'un trimestre l'emporte par son préfixe) | `pratiques/inscriptions-cibles.js` (`InscriptionsCibles.inscrire` et `annuler`, appelés par le tableau des cibles, `tableau-cibles.js`, en vue étendue comme en vue simple depuis le 21 nov. 2026) | `tableau-cibles.js` (cases, historique) ; `wizard-pratique-v2.js` et `vue-simple.js` (compte avant le retrait d'une cible, lecture seule ; une seule question, `InscriptionsCibles.questionRetraitCibles`) ; `pratiques/note-cibles.js` (lots 3 et 4, 21 nov. 2026 : le niveau retenu de chaque cible et la note, lecture seule ; aussi par `pratique-configurable.js` et `profil-cibles.js`) | — (collection neuve, aucune migration) | **Une liste où l'on ajoute** : aucune entrée n'est réécrite, déplacée ni retirée. Inscription : `{ id, type: 'inscription', da, ensembleId, cibleId, niveau (code de l'échelle, ou null : AUCUN niveau posé, une « remarque », complément du 21 nov., 9 h 17 ; jamais le niveau « sans donnée »), echelleId (null sans niveau), date ('AAAA-MM-JJ', la trace), horodatage, productionId (ou null : observation, entretien), noteBreve, criteres: [{ id, texte, essentiel, respecte: true | false | null }] }` ; `respecte: null` = non renseigné (l'état d'office). Une inscription sans niveau porte un texte (l'inscription vide est refusée). Annulation (N7) : une entrée de plus, `{ id, type: 'annulation', inscriptionId, da, ensembleId, cibleId, date, horodatage, raison }`. Aucun calcul ne lit les coches. Aucun moteur existant ne lit la clé (cliquet du lot 0). **Lot B des traces, 1.277 (15 déc. 2026)** : hors de « Par standards », l'écran Observer y écrit aussi, sous le pseudo-ensemble `criteres:<id du groupe-cours>` (`InscriptionsCibles.ensembleDesCriteres`), avec `cibleId` = `cleCritere(nom du critère)`, `niveau: null` toujours, et un champ de plus, `cibleNom` (le nom du critère au moment d'écrire) ; écrivain : `observation-criteres.js` par `observation-cibles.js` ; lecteurs : `traces-apprentissage.js` (profil) et `trimestres.js` (export recherche 1.6). < 200 Ko au départ ; passe à IndexedDB par `db.js` au-delà |

### Notes de schéma

- `evaluationsSauvegardees[i].actionsRLO` : `{reperage, liaison, ouverture, incertain, incomplet, inexact, total} | null` — peuplé par `actions-rlo.js` au moment de `sauvegarderEvaluation()` si la préférence `activerActionsRLO` est active. Absent si la préférence est désactivée. `null` explicite si aucune annotation n'est résolue pour l'évaluation.
- `evaluationsSauvegardees` est écrit littéralement dans **8 modules** (audit 22 mai). 5 contourneurs hérités du god module `evaluation.js` pré-refactor (split en `evaluation-chargement` / `evaluation-sauvegarde` / `evaluation-jetons` lors du refactor du 21 mai). Plan Tier 6.6 documenté en violation #2.
- **Écrivain transversal du DA (#976, 8 oct. 2026)** : `js/correction-da.js` (« Corriger le DA… », fiche du Cadre) réécrit EN PLACE le DA d'un·e élève dans toutes les clés du trimestre actif qui le portent (liste et formes : `CorrectionDA.FAMILLES`, inventaire `plans de travail/MESURE-2026-10-08-976-cles-qui-portent-un-DA.md`). Il n'ajoute ni ne retire aucune entrée. Trois familles hors des boucles du registre le suivent aussi (décision de Grégoire, 8 oct. 2026, 14 h 50 ; depuis #1043, les jetons et les jugements sont des clés du trimestre, voir plus bas) : `registreLongitudinal` (`eleves[da]` et son champ `da` ; les copies datées des dossiers gardent le DA de leur capture), `jetonsEtudiants` (une entrée vide sous le nouveau DA est remplacée), `jugementsDenotation` ; un conflit refuse sans rien écrire. Les autres globales qui portent un DA restent. Toute nouvelle clé qui porte un DA s'inscrit à `FAMILLES`, sinon une correction la laisse sous l'ancien DA. **2 déc. 2026 (orthopédagogie, lot 1)** : une quatrième clé globale suit, `dossiersService` (l'attribut `da` de chaque dossier, dans tous les services ; l'identité du dossier, ses séances et ses observations ne bougent pas).
- **#1043 (10 déc. 2026) — `jugementsDenotation` et `jetonsEtudiants` : par trimestre ET par groupe-cours.** Inscrites à `CLES_NAMESPACEES` et à `CLES_SANS_RAPATRIEMENT` (`trimestres.js` : les trois boucles du démarrage ne copient ni n'effacent leur ancienne clé nue). Clé réelle, où l'on ÉCRIT : `<trim>_<nom>_gc_<groupeCoursId>` (le groupe-cours actif, comme `etudiantsSuivis` et `datesVerrouillees` ; décision de Grégoire du 10 déc. 2026) ; `<trim>_<nom>` sans groupe-cours actif. `<trim>_<nom>_c_<coursId>` est le stock écrit pendant la 1.272 : lu, plus jamais écrit. Lecture d'une entrée : la clé du groupe-cours, puis celle du cours, puis celle du trimestre, puis l'ANCIENNE clé nue, qui n'est jamais écrite ni effacée (décision du 15 oct. 2026) et qui n'est lue que dans le trimestre de la date de la saisie (règle B, `regleDuStockAncien` dans `trimestres.js` : un trimestre court de son `cadreCalendrier.dateDebut` jusqu'au début du suivant ; sans date de début au trimestre actif, tout est lu). Propriétaires : `pratiques/denotation-jugements.js` (`cleDuGroupeCours`, `cleDuCours`, `ancienneDuTrimestre`, `saisiesDeLaPratique`) ; `jetonsEtudiants` n'a plus de propriétaire (voir la fin du paragraphe). Nommées par la Réserve (`PREFIXES_PAR_GC` : la clé du groupe archivé part entière ; `PREFIXES_PAR_COURS`, `CLES_PAR_PRATIQUE_PUIS_DA` : la clé du cours du groupe part réduite à ses élèves) et par `CorrectionDA.FAMILLES` (les clés du trimestre suivent en place ; ce que le trimestre lit de l'ancienne clé sous l'ancien DA est recopié dans `<trim>_<nom>`, `heriter`). Le compte des jetons de délai et de reprise n'a pas de magasin : c'est le nombre d'évaluations marquées, compté dans le groupe-cours de l'évaluation (`groupeCoursId`), à défaut dans son cours (`compterJetonsUtilises(da, type, coursId, groupeCoursId)`). `jetonsEtudiants` (NS, `{ [da]: { [jetonId]: nombre, _historique } }`) : les jetons personnalisés. **Magasin retiré le 10 déc. 2026** (décision de Grégoire, « Oui, retirer le code ») : ni écrivain ni lecteur dans `evaluation-jetons.js`. Le stock reste sur le disque, jamais effacé ; les noms restent aux deux registres de `trimestres.js` pour que le démarrage ne le déplace pas. Depuis le 11 déc. 2026 (décision de Grégoire), les Archives (`reserve.js`, classe « exclue ») et `CorrectionDA` ne le nomment plus : il ne voyage pas avec une archive et ne suit pas un DA corrigé.
- `jugementsDenotation` : (avant #1043 : nue de fait, absente de `CLES_NAMESPACEES`, mesuré le 8 oct. 2026 pour #976). `{ [pratiqueId]: { [da]: { ciblesAtteintes: {[objectifId]: boolean}, noteFinale: number, justification: string, date: 'YYYY-MM-DD' } } }`. La note DEN est un **jugement saisi** par l'enseignant, pas un calcul. Le moteur la **lit** seulement (`denotationJugements.lireJugementDenotation`) ; l'écriture est le geste de l'UI de saisie (profil étudiant, DEN-2). Une cible non confirmée plafonne la certification à 59 (RREC), jamais ≥ 60 (garde « cibles atteintes », DEN-B).
- **Portrait de fin de trimestre, lot 1 (24 déc. 2026) — `appreciationEnseignement` : par trimestre ET par groupe-cours.** Propriétaire : `appreciation-enseignement.js` (`lire`, `ecrire`, `retirer`, seuls points d'accès ; l'écran est `appreciation-enseignement-ecran.js` ; `appreciation-comparaison.js` lit celles de plusieurs groupes, tous trimestres confondus, et n'écrit rien). Inscrite à `CLES_NAMESPACEES`. Clé réelle : `<trim>_appreciationEnseignement_gc_<groupeCoursId>`, une par groupe-cours ; le nom seul n'est jamais écrit. Clé neuve, sans ancienne forme ni migration. Contenu AGRÉGÉ, sans DA ni ligne du fichier importé : `{ version: 1, groupeCoursId, dateImport, source, nbBulletins, nbBulletinsSansAvis, echelle: [{ valeur, libelle, sens }], sections: [{ id, titre, questions: [{ numero, texte, comptes: { [valeur]: nombre }, nbSansReponse }] }], commentaires: null | { question, textes: [string], nbRecus, nbEcartes }, forme }` (`sens` : `accord`, `neutre`, `desaccord`, `na`, `aucune` ; `forme` : les choix de l'écran de confirmation, relus au prochain import d'un fichier de même forme, tous trimestres confondus, par `derniereForme` ; depuis le 1er janv. 2027, `forme.horsClassement`, facultatif : les `id` des sections à ne pas classer dans les résultats, écrit par `reglerHorsClassement`). Texte libre : `commentaires.textes` (réponses d'élèves gardées mot pour mot après relecture, un passage masqué y vaut « […] »), le texte des questions, les titres de sections, les libellés et `source` (nom du fichier). Écriture refusée sur un trimestre clos (`refuserSiTrimestreClos`). Nommée par la Réserve (`PREFIXES_PAR_GC` : la clé du groupe archivé part entière). `resultatsBilan` (réponses au questionnaire maison) reste une autre clé, inchangée.
- **Portrait de fin de trimestre, lot 2 (24 déc. 2026) — `portraitGroupe` : par trimestre ET par groupe-cours.** Propriétaire : `portrait-trimestre-production.js` (`lireRetenu`, `ecrireRetenu`, seuls points d'accès ; l'écran est `portrait-trimestre-ecran.js`). Clé `<trimestre>_portraitGroupe_gc_<groupeCoursId>`, forme `{ version: 1, retenu, dateModification }` : le champ « Ce que je retiens de ce groupe », texte libre de l'enseignant·e. Un texte vidé retire la clé. Inscrite à `CLES_NAMESPACEES` (`trimestres.js`), à `PREFIXES_PAR_GC` et à `CLES_EXCLUES_ARCHIVE` (`reserve.js` : l'archive d'un groupe n'emporte que la sienne), et à la liste blanche du codex data anonymisé (`codex-data-anonyme.js`, où le texte passe par le retrait des noms et la relecture ; l'appréciation `appreciationEnseignement_gc_` y est inscrite du même coup, sans `source` ni `forme`). Le portrait lui-même (PDF) n'est rangé nulle part : il se produit de la base, en mémoire, et se télécharge.
- **Portrait de fin de trimestre, lot 3 (24 déc. 2026) — ce qu'un trimestre CLOS laisse encore écrire.** Sans « Permission d'écriture », trois clés seulement : `appreciationEnseignement_gc_<id>`, `autoreflexionBilan`, `portraitGroupe_gc_<id>`. La liste est fermée et vit à UN endroit : `CLES_OUVERTES_AU_TRIMESTRE_CLOS` (`js/modes.js`), lue par `_trimestreClosRefuse`. La classe `.ouvert-au-trimestre-clos` (index.html) dégèle les champs des trois zones de Labo › Bilan ; elle n'ouvre aucune écriture. `questionnaireBilan`, `parcoursBilan` et `resultatsBilan`, qui s'écrivaient par `db.setSync` hors du refus, le demandent maintenant. Les trois clés partent avec le trimestre à « Clore définitivement » (`supprimerTrimestre` retire toute clé `<id>_…`). Bancs : `tests/unit/portrait-trimestres-clos.test.js`, `tests/integration/portrait-trimestres-clos-2026-12-24.spec.js`.

---

## Structure pédagogique (templates)

| Clé | NS/G | Propriétaire | Lecteurs principaux | Contourneurs | Taille |
|-----|------|-------------|---------------------|-------------|--------|
| `productions` | NS | `productions.js` (via variable `cleProductions`, 41 lecteurs) | evaluation-*, travaux-ui, export-pdf | `migrations.js` (init, 1 écriture littérale) | < 200 Ko |
| `grillesTemplates` | NS (**#358, 28 juin 2026** — sortie de `CLES_GLOBALES`, namespacée par trimestre ; global nu vidé au boot, garde anti-resemage 1.25.0) | `grilles.js` | evaluation-*, grilles-bibliotheque, export-pdf (multi-lecteurs) | **6 contourneurs : cartouches, demo-activation, donnees-v2, import-export, spe-specifications, wizard-pratique-v2** (violation #3) | < 200 Ko |
| `echellesTemplates` | NS (**#358, 28 juin 2026** — même régime que `grillesTemplates`) | `echelles.js` | evaluation-*, echelles-bibliotheque | **3 contourneurs : demo-activation, donnees-v2, import-export** (violation #4) | < 200 Ko |
| ~~`niveauxEchelle`~~ | G (nue — jamais passée par `cle()`) | ~~`echelles.js`~~ — **aucun depuis #658 (13 sept. 2026)** | ~~aucun~~ | **ORPHELINE.** Copie « de travail » des niveaux de l'ancien éditeur, dont le tableau rendait dans `#tableauNiveaux`, un conteneur caché d'index.html. Écrite par `chargerEchelleTemplate`, les six gestes de ce tableau et un miroir conditionnel de l'éditeur vivant ; lue par `chargerConfigurationEchelle`. Tout est retiré avec le bloc « Conteneurs cachés pour compatibilité ». Les niveaux vivent dans `echellesTemplates[].niveaux`. **Stock** : au plus une clé par base, restée en place, inerte — l'effacer est un geste sur les données, qui revient à Grégoire. Sentinelle `sentinelle-658` C | < 10 Ko |
| ~~`configEchelle`~~ | G (nue) | ~~`echelles.js`~~ — **aucun depuis #658 (13 sept. 2026)** | ~~aucun~~ | **ORPHELINE.** Dernier écrivain `chargerEchelleTemplate` (sans déclencheur vivant), seul lecteur `chargerConfigurationEchelle` (posait des `.value` sur des `<div>`) : retirés tous deux. L'écriture aplatie à chaque entrée dans la section (#659) était tarie depuis #520. La configuration d'une échelle vit dans `echellesTemplates[].config` (lue par `export-pdf.js`). **Stock** : au plus une clé par base, peut-être aplatie (`seuilReussite: 60`, `typeEchelle` absent) — inerte, non purgée (à Grégoire). Sentinelles `sentinelle-658` C, `sentinelle-520` C | < 1 Ko |
| `collectionsProjection` | NS (`CLES_NAMESPACEES`, **lot B du 5 sept. 2026**) — un jeu NOMMÉ de réglages de projection `{ id, nom, dateCreation, modeleId, params, paliers }`, COPIÉ dans un critère au choix (décision de Grégoire : la copie ; le critère ne garde aucun lien) | `collections-projection.js` (écrit par `db.modifier` seulement) | grilles.js (menu de projection, gabarit) | aucun | < 50 Ko |
| `cartouches_[grilleId]` | NS (verdict **D1** du 21 août 2026, migration au démarrage `main.js`, drapeau `migration_cartouches_namespacees_done` ; corrigé ici le 11 oct. 2026) | `cartouches.js` | evaluation-*, cartouches-bibliotheque | import-export, primo-modal (au cas par cas) | < 100 Ko |
| `pratiquesConfigurables` | NS (namespacée par trimestre depuis le 24 mai 2026, `CLES_NAMESPACEES` ; copie d'archive via `CLES_TEMPLATES_ARCHIVES`) | `pratiques.js` | evaluation-*, wizard-pratique-v2, pratique-* | **4 contourneurs : donnees-v2, import-export, pratique-manager, wizard-pratique-v2** (violation #5) | < 200 Ko |
| `modalitesEvaluation` | NS | **`js/pratiques/modalites-evaluation.js`** (module propriétaire #328 Lot 1 — API `lire()`/`modifier()`/`remplacer()`, seul écrivain de la clé NS) | evaluation-*, pratique-notation-v2, pratiques, profil-etudiant-*, tableau-bord (39 fichiers lecteurs) | Violation #1 **RÉSORBÉE côté écriture** (10 juin 2026) : Lot 0 intrus extraits (horaire, preferences-v2), Lot 1 les 12 écrivains du domaine routés sur le module. **Lot 3 LIVRÉ (11 juin 2026)** : fallbacks de lecture clé nue purgés partout (~57 sites), `pratiques/migration-pratiques.js` supprimé (ids legacy résolus à la volée par `normaliserIdPratique`), seul lecteur clé nue restant = migration namespacing bornée de `main.js` ; champ legacy `dureePeriodeMinutes` purgé des données par `purgerLegacy()` (module, appelé au boot). Sentinelle `tests/unit/sentinelle-ssot-modalites-purge-L3.test.js`. **Lot 2 LIVRÉ** (L2-a/b1 le 11 juin, L2-b2 le 12 juin `e3179c41`, L2-c le 27 juin PR #67 — fin de #328 en 1.22.0) : les champs miroirs (`pratique`, `pratiqueId`, `approcheEvaluation`, `configPAN.jetons`) DÉRIVENT de la pratique active, miroir mort purgé par `purgerLegacy()`. Sentinelle ratchet `tests/unit/sentinelle-ssot-modalites-ecrivains-L0.test.js` + contrat `tests/unit/modalites-evaluation-proprietaire-L1.test.js`. Audit : `Rapports/AUDIT-SSOT-MODALITES-EVALUATION-2026-06-10.md` | < 50 Ko |

---

## Indices (données calculées)

| Clé | NS/G | Propriétaire | Lecteurs principaux | Notes |
|-----|------|-------------|---------------------|-------|
| `indicesCP` | NS | `portfolio.js` (via variable) | indices, evaluation, liste-evaluations, pratique-configurable, tableau-bord-apercu, trimestres (6 lecteurs) | Source unique C/P/E. Calcul via `calculerEtStockerIndicesCP()`. Depuis le 25 déc. 2026, `actuel.correction` : le numéro de la dernière correction de calcul déclarée (`CORRECTIONS`, `notes-changees.js`) au moment du calcul ; absent tant qu'aucune n'est déclarée, et chez toute entrée d'avant |
| `indicesAssiduite` | NS | `indices.js` | indices, evaluation, profil-etudiant-* (7 lecteurs) | Source unique A. Calcul via `calculerEtSauvegarderIndicesAssiduite()` |
| `indicesPatternsRaI` | NS | `profil-etudiant-actions.js` (post-refactor) | profil-etudiant-*, statistiques (2 lecteurs) | Patterns groupe RaI — `calculerEtStockerPatternsGroupe()` |
| ~~`indicesEvaluation`~~ | NS | ~~aucun~~ | ~~aucun~~ | **ORPHELINE** — écritures supprimées Tier 6.2 (3 avril 2026) |

---

## Planification et calendrier

| Clé | NS/G | Propriétaire | Lecteurs principaux | Notes |
|-----|------|-------------|---------------------|-------|
| `calendrierComplet` | NS | `trimestre.js` (12 lecteurs) | calendrier-vue, saisie-presences, productions | Pattern exemplaire : un seul écrivain (ligne 842) |
| `cadreCalendrier` | NS | `trimestre.js` | horaire, productions, snapshots (multi-lecteurs) | `trimestre-v2-init.js` co-écrit pendant l'initialisation (cas particulier init, violation mineure #6). La page de la classe d'une démarche (`vue-simple.js`, 29 déc. 2026) y pose trois dates par `enregistrerDatesTrimestreV2`, sans écrire elle-même |
| `horaireHebdo` | NS | `trimestre-v2-orchestre.js` (cible — était `horaire.js` mais celui-ci est lecteur seul) | calendrier-vue, saisie-presences, organisateur (5 lecteurs) | **4 contourneurs : entites/groupe-cours, trimestre.js (legacy), trimestre-v2-orchestre, `trimestre-v2-horaires.js`** (violation mineure #7 — owner cible à confirmer Sprint C). ⚠ `trimestre-v2-horaires.js` écrit la clé à la sauvegarde ET à la suppression d'un horaire : écrivain non listé jusqu'au 21 août 2026 (constat CT-04). Les trois sites de fusion « entités horaires → horaireHebdo » passent désormais par la source unique `fusionnerSeancesHoraires()` (`js/horaire-fusion.js`). ⚠ **ARBITRAGE TRANCHÉ (Grégoire, 22 août 2026, retour de porte terrain)** : deux écrivains portaient des intentions contradictoires — la fusion veut TOUS les groupes du trimestre, `entites/groupe-cours.js:252` (`synchroniserInfoCours`, fix du 30 mars 2026) réécrit les SEULES séances du groupe actif. **Le groupe actif PRIME** : c'est ce que le calendrier et la saisie des présences doivent montrer. La fusion `CT-04` gouverne donc la sauvegarde d'un horaire, sa suppression et `genererCalendrierComplet` ; la synchro du groupe actif gouverne l'affichage dès qu'un groupe est actif, et écrase volontairement la liste fusionnée. Ne pas « corriger » cet écrasement sans rouvrir la décision 30 déc. 2026 : le même module l'écrit aussi par `creerHoraireDuGroupeV2` (avec `horaires` et le lien `groupesCours[].horaireId`), pour « Mettre ta classe en place » |
| `seancesHoraire` | NS | `horaire.js` (cible) | horaire, trimestre-v2 | **3 écrivains : entites/groupe-cours, horaire, trimestre-v2-orchestre** (violation mineure #8) |
| `dureePeriode` | NS (**réellement namespacée depuis #464/21 août 2026** — la colonne disait NS mais la clé était ABSENTE de CLES_NAMESPACEES : nue de facto, partagée entre trimestres — CT-07 ; résidu migré vers tous les trimestres au boot) | `horaire.js` (`obtenirDureePeriode`/`definirDureePeriode`, seul écrivain) | indices, saisie-presences, etudiants, profil-etudiant-*, trimestre-v2 (tous via `obtenirDureePeriode()`) | Créée au Lot 0 SSOT (10 juin 2026) — extraite de `modalitesEvaluation.dureePeriodeMinutes` (Lot 3, 11 juin 2026 : champ legacy purgé des données au boot par `modalitesEvaluation.purgerLegacy()` ; plus de migration paresseuse). Seed démo : clé `dureePeriode` du pack |
| `journeesSansCours` | NS | `trimestre-v2-init.js` (CRUD du formulaire) | trimestre.js (générateur), calendrier-vue, trimestre-v2 (validations #369) | Fusion #374 (5 août 2026) des ex-clés `evenementsPrevus`+`evenementsImprevus` — migrées au boot par `migrerJourneesSansCours()` (migrations.js, sans flag, idempotente) ; anciens noms acceptés en LECTURE seulement (reserve, import-export) pour les archives pré-fusion |
| `planification_mindmap` | NS | `planification-donnees.js` | planification-carte, planification | Pattern exemplaire (1 écrivain). Contenu d'une carte : `noeuds`, `liens` et, s'il y en a, `memos` (28 nov. 2026 : lus par le canevas seul, écartés de tout fichier remis) |
| `snapshots` | NS | `snapshots.js` (via variable composite `cleSnap`) | trimestres, trimestre | Clé composite : `h2026_snapshots_[coursId]` |
| `groupesCours` | NS | `trimestres.js` (via variable) | organisateur, travaux-ui, modes, calendrier-vue, productions, rythme, tableau-bord-apercu, travaux-import, trimestre-v2 (7 lecteurs) | OK SSOT — écriture via variable `cleGroupesCours` |

---

## Contexte trimestre / groupe-cours (cluster cross-cutting)

| Clé | NS/G | Propriétaire | Lecteurs principaux | Notes |
|-----|------|-------------|---------------------|-------|
| `trimestres` | G | `trimestres.js` (7 écritures littérales) | 18 lecteurs cross-modules | **4 écrivains : demo-activation, migrations, trimestre-v2-init, trimestres** (violation mineure #9 — owner cible OK, contourneurs init/migration justifiables structurellement) |
| `trimestreActif` | G | `trimestres.js` (cible) | trimestre-v2, evaluation-*, productions (7 lecteurs) | **4 écrivains : demo-activation, migrations, trimestre-v2-init, trimestres** (violation mineure #10 — même profil que `trimestres`) |
| `infoCours` | NS | `trimestre-v2-cours.js` (cible) | 33 lecteurs cross-modules | **7 écrivains : contexte, demo-activation, entites/groupe-cours, trimestre-v2-cours, trimestre-v2-etudiants, trimestre-v2-orchestre, trimestres** (violation critique #11 — **non listée en mai**, découverte 22 mai par audit-ssot.py) |
| `<trim>_etudiantsSuivis_gc_<gcId>` | NS (composée par trimestre ET groupe-cours, **#749, 11 sept. 2026** ; famille `etudiantsSuivis` dans `CLES_NAMESPACEES`, clé réelle suffixée comme `snapshots`) | `tableau-bord-apercu.js` (`cleEtudiantsSuivis`, seul écrivain : ajouter / retirer / réinitialiser, plus le semis) | tableau-bord-apercu (Suivi du groupe, au plus cinq élèves) | Filtrée À LA LECTURE (groupe actif, non exclus), jamais purgée en écriture. **Semis** : à la première lecture d'un groupe, la clé NUE `etudiantsSuivis` (stock d'avant) est lue et ses DA du groupe copiés — la nue reste en place, orpheline connue de `diagnostic-353` |
| `<trim>_datesVerrouillees_gc_<gcId>` | NS (composée par trimestre ET groupe-cours, **#749 lot 3, 11 sept. 2026** ; famille `datesVerrouillees` dans `CLES_NAMESPACEES`, clé réelle suffixée comme `snapshots`) | `saisie-presences.js` (`cleDatesVerrouillees`, seul écrivain : le cadenas de la saisie, plus le semis) | saisie-presences (validation d'une date, `estDateVerrouillee`) | **Semis** : à la première lecture d'un groupe-cours, la clé NUE `datesVerrouillees` (stock d'avant : partagée entre tous les groupes et trimestres) est lue et sa liste ENTIÈRE copiée — la nue reste en place, orpheline connue de `diagnostic-353`. Verrouiller sauvegarde d'abord la grille hors du mode (#736, cité) |
| `<trim>_presences_date` / `_presences_groupe` / `_presences_tri` / `_recherchePresences` | NS (**#749 lot 3, 11 sept. 2026** — nues avant) | `saisie-presences.js` (états d'écran : date affichée, sous-groupe, tri, recherche) | saisie-presences seul | Sans semis (un trimestre neuf part à vide) ; hors de l'inventaire Données et de tout export : un état d'écran ne voyage pas. Les nues d'avant sont orphelines (`diagnostic-353`) |
| `presencesSecoursFermeture` | G (nue, `localStorage` seul, jamais par `db` ; **24 déc. 2026**) | `saisie-presences.js` (`_viderALaFermeture` pose, `reprendreSecoursPresences` reprend et retire) | saisie-presences seul | Double de l'écriture des présences faite quand la page se cache ou se décharge : `{ marque, cle, paires: [{ avant, apres }] }`, `cle` étant la clé `presences` du trimestre (ou de la démo) visé. Reprise à l'ouverture suivante, seulement si la base porte encore la fiche d'`avant` ; retirée dès que la base confirme. Contient des DA et des notes de présence. Hors de l'inventaire Données et de tout export ; « Effacer Luciole de cet appareil » l'emporte (`localStorage.clear()`) |
| `<trim>_preferencesRapport` | NS (**lot 4 du cadrage 11, 11 sept. 2026** — nue avant, partagée entre trimestres et élèves) | `profil-etudiant-rapport.js` (`sauvegarderPreferencesRapport`, appelée au geste seulement : `cocherSectionRapport`) | profil-etudiant-rapport seul (`restaurerPreferencesRapport`) | Six cases de forme du rapport du profil (identification, assiduité, complétion, performance, jetons, date). Sans semis ; la nue `preferencesRapport` est orpheline, connue de `diagnostic-353` |
| `<trim>_brouillonDissection` | NS (**la dissection, lot 11, 19 oct. 2026**) | `materiel-dissection.js` (`enregistrer`, à chaque geste de la dissection, par `sauvegarderDonneesSelonMode` : le témoin commun ; `oublierBrouillon`, au seul geste « Coller une autre grille », via `materiel.recommencer`) | `materiel-dissection.js` seul (`reprendre`, à l'ouverture de l'onglet « Apporter mon matériel ») | `{ format: 'dissection-1', doc, liens, coupes, rattachements, nomSaisi, compte, valeurs }` : le document DÉJÀ DISSÉQUÉ (jamais le HTML collé), chaque coupe avec le document d'avant (peut dépasser 200 Ko : `db.js` le route vers IndexedDB). Format lu par `materielDissectionLecture.lireBrouillon` ; illisible, il n'est ni lu ni effacé. Reste après « Créer ma grille ». En démo : `demo_brouillonDissection`. Sans semis ; exclu de l'archive d'un groupe (`reserve.js`, `CLES_EXCLUES_ARCHIVE`). |
| `<trim>_grilleEnChantier` | NS (30 déc. 2026) | `demarche-grille.js` (seul écrivain, par `sauvegarderDonneesSelonMode`, discret : au choix d'un départ, d'une échelle à remettre à l'IA, à la naissance d'une grille et à « Construire une autre grille ») | `demarche-grille.js`, lu par `accueil-demarches.js` (`DemarcheGrille.etapes`, `nomEnChantier`) | `{ version: 1, grilleId, echelleId, depart ('idee', 'ia' ou '') }` : la seule grille que suit la démarche « Construire une grille ». L'avancement n'est PAS ici : il se lit dans la grille et les productions. Un `grilleId` sans grille vaut « aucune ». Sans semis ; exclue de l'archive d'un groupe (`reserve.js`, `CLES_EXCLUES_ARCHIVE`). |
| `<trim>_cartoucheEnChantier` | NS (30 déc. 2026) | `demarche-cartouche.js` (seul écrivain, par `sauvegarderDonneesSelonMode`, discret : au choix d'une production, d'une échelle, d'un nom ou d'un départ, à la naissance d'une cartouche et à « Construire une autre cartouche ») | `demarche-cartouche.js`, lu par `accueil-demarches.js` (`DemarcheCartouche.etapes`) | `{ version: 1, productionId, cartoucheId, nom, echelleId, depart }` : un repère, jamais l'avancement. Hors de l'archive d'un groupe (`reserve.js`). |
| `<trim>_carteEnChantier` | NS (31 déc. 2026) | `demarche-carte.js` (seul écrivain, par `sauvegarderDonneesSelonMode`, discret : au choix d'un départ, à l'arrivée d'une carte, à chaque ligne sans leçon, à « J'ai relu ma carte », au remplacement et à « Préparer une nouvelle version ») | `demarche-carte.js`, lu par `accueil-demarches.js` (`DemarcheCarte.etapes`) | `{ version: 1, parCours: { [coursId]: { carteId, depart, relue, attente, retour } } }` ; `retour` garde l'entrée d'index et les notes de séance de la carte remplacée, son contenu est dans `bibliothequeAlignements`. `carte-par-etapes.js` écrit les cartes par `planificationDonnees` (`planification_mindmap`, `planification_seances`) et la bibliothèque par `ajouterAlignementALaBibliotheque` | < 50 Ko |
| `<trim>_echelleEnChantier` | NS (31 déc. 2026) | `demarche-echelle.js` (seul écrivain, par `sauvegarderDonneesSelonMode`, discret : au choix d'un départ, à chaque champ tant que l'échelle est incomplète, à sa naissance et à « Construire une autre échelle ») | `demarche-echelle.js`, lu par `accueil-demarches.js` (`DemarcheEchelle.etapes`) | `{ version: 1, echelleId, depart, nom, sansDonnee, brouillon, ajouts }` ; `brouillon` (`{ niveaux, seuilSuffisance, seuilMaitrise, depuis }`) tient l'échelle incomplète, que `echellesTemplates` refuse (#574) ; il s'efface quand elle est rangée. `echelles-par-etapes.js` écrit alors `echellesTemplates`, puis, sur un geste, `productions[].echelleId` ou la configuration de la pratique « Par standards » (`pratiquesConfigurables`) | < 20 Ko |
| `<trim>_productionEnChantier` | NS (30 déc. 2026) | `demarche-production.js` (seul écrivain, par `sauvegarderDonneesSelonMode`, discret : aux champs de l'étape 1 tant que la production n'existe pas, à sa naissance, au choix d'un départ et à « Préparer une autre production ») | `demarche-production.js`, lu par `accueil-demarches.js` (`DemarcheProduction.etapes`) | `{ version: 1, productionId, nom, type, ponderation, cibles, depart ('coller', 'ecrire', 'ia' ou '') }` : un repère, pas une donnée du groupe (hors de l'archive d'un groupe). La production, elle, s'écrit dans `<trim>_productions` par `productions-par-etapes.js` |
| `<trim>_receptionEnChantier` | NS (30 déc. 2026) | `demarche-recevoir.js` (seul écrivain, par `sauvegarderDonneesSelonMode`, discret : au choix de la production, à « Rien à importer » et à « Recevoir une autre production ») | `demarche-recevoir.js`, lu par `accueil-demarches.js` (`DemarcheRecevoir.etapes`) | `{ version: 1, productionId, sansFichier }` : un repère, pas une donnée du groupe (hors de l'archive d'un groupe). Les fichiers et les évaluations s'écrivent par leurs modules habituels |
| `<trim>_notesRapport` | NS (**#866, 15 sept. 2026**) | `profil-etudiant-rapport.js` (`enregistrerNotesRapport` au blur, `planifierEnregistrementNotesRapport` à la frappe — au GESTE seulement : le rendu ne fait que lire) | `profil-etudiant-rapport.js` seul (`obtenirNotesRapport`, lu dans le HTML de `genererSectionRapport` et dans `copierRapport`) | Notes libres de l'enseignant dans le rapport du profil, `{ [da]: texte }`. **Données d'élèves** : voyagent dans l'export complet (balayage `db.keys()`), sans semis démo. Une note vidée retire son entrée |
| `<trim>_grilleDepistage` | NS (**#1195, 1.286, 22 déc. 2026**) | `profil-etudiant-helpers.js` (`ecrireGrilleDepistageDuTrimestre`, seul écrivain ; appelé par `preferences-v2.js` au GESTE du sélecteur de Labo › Outils d'observation ; rien en démo) | `profil-etudiant-helpers.js` seul (`lireGrilleDepistageDuTrimestre`) ; le profil, le sélecteur, le badge « Dépistage » des grilles, l'export de recherche et la pratique « Par standards » passent par ce lecteur | La grille de dépistage du trimestre, `{ grilleId, nom }` ; `grilleId: ''` = « aucune », choisie exprès ; `nom` est un libellé (dit par la fusion de deux codex). Sans semis ni migration : absente, le lecteur retombe sur l'ancienne préférence globale `grilleReferenceDepistage` (`preferencesUtilisateur`) SI sa grille est dans ce trimestre. L'ancienne préférence n'est plus écrite ; elle reste chez qui l'a. Permise dans un trimestre clos (réglage de lecture). Voyage avec le codex et l'archive du trimestre, comme toute clé `<trim>_` |
| `<trim>_resultatsUlterieurs` | NS (**#913, 17 sept. 2026**) | **PLUS AUCUN ÉCRIVAIN depuis #915 lot 3 (18 sept. 2026)** — le bloc du Cadre et `resultats-ulterieurs.js` sont retirés ; la saisie vit dans `registreLongitudinal`. La clé reste au registre `CLES_NAMESPACEES` parce que le STOCK écrit du 17 au 18 sept. existe chez les gens : ni réécrit, ni effacé | `registre-longitudinal.js` (`stock913`, par `cleSource` : reprise du stock au premier geste qui écrit pour l'élève, drapeau `reprise913`) (↻ #1074, 6 déc. 2026 : `exporterFormatRecherche` ne lit plus cette clé — l'export anonymisé ne porte plus les résultats ultérieurs, format 1.4) | Résultats obtenus APRÈS le trimestre, saisis à la main : `{ [da]: [{ cours, trimestre, note }] }` ; `cours` et `trimestre` en texte libre, `note` de 0 à 100 à une décimale. Voyage avec l'archive du trimestre. |
| `groupeCoursActif` | G | `trimestre-v2-groupes-cours.js` (cible — post-refactor 17 mai) | 14 lecteurs (evaluation, horaire, travaux-ui, filtrage) | **6 écrivains : contexte, demo-activation, entites/groupe-cours, trimestre-v2-groupes-cours, trimestre-v2-orchestre, trimestres** (violation critique #12 — non documentée en avril) |
| `listeCours` | G | `cours.js` (11 écritures littérales) | 14 lecteurs | **5 écrivains : contexte, cours, demo-activation, migrations, trimestre-v2-cours** (violation critique #13) |
| `cours` | G | `cours.js` (cible) | large usage (lookup cours) | **3 écrivains : demo-activation, migrations, trimestre-v2-cours** (violation mineure héritée, clé legacy `listeCours` = fallback). **Lot « créer un cours à partir d'un devis rangé » (28 nov. 2026)** : champ neuf `devisCode` (le CODE du devis de `devisMinisteriels` dont le cours a été créé ; un code, jamais une copie du devis). Posé à la CRÉATION seulement, par l'écrivain habituel (`sauvegarderCoursV2` → `CoursEntite.creer`) ; une fiche existante ne le lit pas, donc l'enregistrement champ par champ ne le touche pas. `js/cours-devis.js` ne fait que LIRE la réserve et poser des valeurs dans le formulaire |
| `enseignants` | G | `trimestre-v2-enseignants.js` (cible — post-refactor 17 mai) | export-pdf, primo-questions | **4 écrivains : demo-activation, import-export, migrations, trimestre-v2-enseignants** (violation critique #14) |
| `equipesAnimation_<coursId>` | G (composée par groupe-cours, comme `questionsFlash_<coursId>` et `etatTirage`, tous trois de l'Animation ; **#1039, 7 oct. 2026**) | `equipes.js` (`retenirEquipes` écrit, `oublierEquipesRetenues` retire — au GESTE seulement) | `equipes.js` seul | `{ paires: ['da1\|da2', …], formations: n }` : les paires d'élèves des équipes RETENUES, pour ne pas refaire les mêmes. Contient des DA (donnée d'élève). Rien d'écrit tant que l'enseignant ne clique pas « Retenir ces équipes ». Lit `presences` (absents du jour) sans l'écrire |

---

## Configuration et préférences

| Clé | NS/G | Propriétaire | Lecteurs principaux | Notes |
|-----|------|-------------|---------------------|-------|
| `profilEnseignant` | G | `trimestre-v2-enseignants.js` (post-refactor — était `cc-license.js` mais celui-ci est lecteur seul) | export-pdf, bibliothèques, cc-license (5 lecteurs) | Auteur pour métadonnées CC. **Owner corrigé 22 mai** (audit 12 mai → `cc-license.js` était incorrect) |
| `preferencesUtilisateur` | G | `preferences.js` (via variable `CLE_STOCKAGE`) | tous les modules UI via `obtenirPreference`/`definirPreference` | **2 contourneurs littéraux : `accompagnement.js:156` (système d'aide, historique) + `main.js:289` (migration AQPC 22 mai, `migration_decoupler_pn_done` & `migration_rapports_bug_20_done`)** (violation mineure #15). Préférence `dispositionPaletteCodes` (1er nov. 2026) : écrite et lue par `travaux-outils.js` seul ; `'v'` (défaut, ↕, les descriptions), `'h'` (↔) ou `'compacte'`. Préférence `paletteEvaluationCompacte` (1er nov. 2026) : écrite et lue par `travaux-outils.js` seul ; `false` (défaut, les descriptions) ou `true`. Indépendante de celle des Codes, et de ↔ : la version compacte s'applique aussi en bandeau. Préférence `axeCopieReference` (#1229, 4 nov. 2026) : écrite et lue par `travaux-reference.js` seul, au geste de la bascule ; `'pile'` (défaut, l'une sous l'autre) ou `'cote'` (côte à côte). La copie de référence n'écrit rien d'autre. **Préférences orphelines (1er déc. 2026)** : les six drapeaux des jalons de `js/transitions.js`, `transition_num_crois_vue`, `transition_crois_obs_vue`, `transition_obs_comp_vue` et leurs variantes `_demo`, sont retirés avec le module, sur décision de Grégoire. Les valeurs déjà écrites restent dans l'objet de qui les a : plus rien ne les lit ni ne les écrit, et `definirPreference`, qui réécrit l'objet entier, les conserve. Aucune purge (on n'écrit rien chez personne). Préférence `aideDemoVue` (1er déc. 2026) : écrite par `accueil.js` (`choisir`) au toucher d'un des deux boutons de la bulle « Tu es dans la démo », lue par `explorerDonneesDemo` ; tant qu'elle vaut `false`, la bulle revient à chaque entrée. |
| `laboCodex.vue` et `vueDuFichier` | hors `db` (`localStorage`) ; G (dans les codex d'avant) | **plus aucun écrivain** depuis l'accueil unique (30 déc. 2026) | `accueil-demarches.js` (`mettreEnPlace`), par `VueSimpleDonnees.accueilAllege` | La vue choisie sur l'appareil (`'simple'` ou `'etendue'`), et celle d'où un fichier a été enregistré. Lues une fois, pour reconnaître qui vivait dans la vue simple. **Stock assumé** : rien ne les efface, une version précédente les lit encore. |
| `laboCodex.aideMateriel` | hors `db` (`localStorage` direct, hors trimestre, du genre de `laboCodex.vue`) | `materiel-aide.js` (seul écrivain, par deux gestes de la personne : `basculer`, et le lien de sortie de la carte) | `materiel-aide.js` seul | Lot « La carte d'aide dans Apporter mon matériel » (13 nov. 2026) ; règle du 16 nov. 2026 (Grégoire). Préférence d'interface de l'appareil : `{ ouvert: bool }`. L'interrupteur « M'accompagner pour étiqueter ma grille » est **éteint à la première arrivée** ; ensuite `ouvert` garde l'état laissé. Seul un geste de la personne écrit : ni l'arrivée dans la page, ni une grille créée, ni un parcours. **Jamais écrite dans la démo** (le confinement de la démo ; banc `deux-temps-modeles-2026-11-13`). N'entre ni dans le codex ni dans l'empreinte des données. **Stock assumé** (la clé d'avant le 16 nov., `{ grilleCreee, ouvert }`) : `ouvert: false` → éteint ; `ouvert: true` → allumé, y compris quand ce `true` avait été noté à la création d'une grille ; `grilleCreee` seul → éteint. `grilleCreee` n'est plus lu ni écrit ; il quitte la clé au prochain geste de la personne. Rien n'est écrit pour réparer. |
| `laboCodex.tableauNotationAffichage` | hors `db` (`localStorage` direct, hors trimestre, du genre de `laboCodex.vue`) | `tableau-notation.js` (seul écrivain, par un geste de la personne : `afficherEn`, la bascule « Afficher : Niveau \| Note chiffrée ») | `tableau-notation.js` seul | 20 déc. 2026 (Grégoire : recopier dans Léa la note chiffrée de chaque production). Préférence d'interface de l'appareil : la chaîne `'niveau'` ou `'chiffree'` ; absente ou autre → `'niveau'`. Change ce que les cases du tableau MONTRENT (pratiques par niveaux, vue étendue), jamais une donnée. **Jamais écrite dans la démo** (le choix y vaut pour la visite). N'entre ni dans le codex ni dans l'empreinte des données. |
| `planif-fond-canvas` | G | `planification-carte.js` (rubrique « Fond du canevas » du menu « Vue » de la carte d'alignement) | `planification-carte.js` seul (restauration au chargement) | Chaîne : couleur `#rrggbb`, ou `""` pour le défaut du thème. **Globale à dessein** : vaut pour toutes les cartes et tous les trimestres — d'où sa place dans « Vue » et non sous le nom d'une carte (décision de Grégoire, 8 oct. 2026). Inscrite au registre le 8 oct. 2026 (trouvaille du lot 0 du chantier de la carte). |
| `travaux-fond-canvas` | G | `travaux-ui.js` (rubrique « Fond du canevas » du menu « Annoter » / « Évaluer ») | `travaux-ui.js` seul | Même forme que `planif-fond-canvas`, clé distincte : la copie annotée et la carte gardent chacune leur fond. Inscrite au registre le 8 oct. 2026 (même trouvaille). |
| `planif-motif-canvas` | G | `fond-canevas.js` (les motifs, sous « Fond du canevas », du menu « Vue » de la carte d'alignement) | `fond-canevas.js` seul | Chaîne : `vierge`, `ligne`, `quadrille` ou `pointille`. Absente ou inconnue : pointillé (Grégoire, 28 déc. 2026). Réglage de l'appareil à la fusion, comme la couleur. |
| `travaux-motif-canvas` | G | `fond-canevas.js` (les motifs, sous « Fond du canevas », du menu « Fond » du tableau blanc) | `fond-canevas.js` seul | Même forme. Vaut pour le document du tableau blanc ; Annoter n'a pas de motif (Grégoire, 29 déc. 2026) ; un tableau vide garde le sien sur sa fiche (`<trim>_tableauxBlancs`, `fond`). |
| `modeApplication` | G | `modes.js` | tous les modules via `obtenirDonneesSelonMode` | **2 écrivains : demo-activation, modes** (violation mineure héritée — demo-activation force le mode au démarrage). Valeurs : `'normal'` ou `'anonymisation'` |
| `seuilsInterpretation` | G | `interpretation-config.js` (cible) | preferences-v2, profil-etudiant-*, indices | **2 écrivains : interpretation-config, preferences-v2** (violation mineure #16 — découverte 22 mai) |
| `pseudonymeCodexData` | G | `cloture-trimestre.js` (seul écrivain, par un geste de la personne : un codex data anonymisé enregistré à la clôture d'un trimestre) | `cloture-trimestre.js` seul (le champ « Ton pseudonyme dans le fichier » est prérempli) | Chaîne. Le pseudonyme que l'enseignant·e s'est choisi : il remplace son nom dans le codex data anonymisé et reste le même d'un fichier à l'autre. Écrit seulement quand le fichier est confirmé enregistré. Inscrite le 23 déc. 2026 (1.293, lot D). |
| `_anonymisationEnCours` | G | `anonymiser-trimestre.js` (seul écrivain, au geste « Anonymiser et figer ») | `anonymiser-trimestre.js` seul (`reprendre`, au démarrage) | Objet, le temps du geste seulement. Le plan d'écriture d'un trimestre DÉJÀ anonymisé (aucun nom, aucun DA) : `{ trimestre, date, eleves (un nombre), donnees, aDetruire, fichiers }`. Rangé d'un seul geste avant la première écriture, retiré après la dernière ; resté là après une panne, il est rejoué au démarrage. Le registre `trimestres` reçoit alors le champ `anonymise: { date, eleves }`, lu par `trimestres.js`, `modes.js`, `trimestre-v2-liste.js`, `cloture-trimestre.js` et `codex.js`. Le geste retire aussi `tableCorrespondance_<trim>`, `<trim>_mapping_anonymisation`, et, s’ils nomment un·e élève du trimestre, `etatTirage`, `presencesSecoursFermeture` et l’ancienne `mapping_anonymisation`. 2 janv. 2027. |
| `trimestresClosDefinitivement` | G | `cloture-trimestre.js` (seul écrivain, au geste « Clore définitivement ») | `cloture-trimestre.js` (`tracesGardees`), lue par la bibliothèque des trimestres (`trimestre-v2-liste.js`) | Liste. Une trace SANS NOM par trimestre détruit : `{ id, nom (du trimestre), dateFin, closDefinitivementLe, eleves (un nombre), fichier (nom du codex data anonymisé, ou null) }`. Aucun renseignement sur un élève. 24 déc. 2026. |
| `outilsAccueil` | G | `accueil-outils.js` (seul écrivain, par `sauvegarderDonneesSelonMode`, à chaque geste du réglage de « Tes outils » et à « Terminé » ; et une fois, `poserLeDepartAllege`, à la première ouverture ou au passage depuis l'ancienne vue simple ; sinon rien n'est écrit tant qu'on ne change rien) | `accueil-outils.js` (`AccueilOutils.generer`, appelé par `accueil-aujourdhui.js`) | 31 déc. 2026 : `sansRecents: true`, présent seulement quand la personne a éteint « Montrer mes raccourcis récents » (les deux récents ne paraissent plus ; ils continuent d'être notés sur l'appareil). `{ version: 1, cartes: ['conception-carte', …] }` : les cartes choisies de « Tes outils », dans l'ordre ; un identifiant est celui d'un sous-onglet (`<onglet>-<id>` de `configurationsOnglets`). Absente ou illisible : les huit cartes de départ. Une carte dont l'écran n'existe plus est ignorée à l'affichage et reste rangée. Voyage avec le codex ; à la fusion de deux codex, celle de l'appareil reste (`REGLAGES_DE_L_APPAREIL`). Les mêmes cartes en démonstration, sauf le départ allégé jamais retouché (deux cartes) : la démo montre alors les huit. Les deux cartes récentes ne sont PAS ici : `localStorage`, `laboCodex.outilsRecents`, sur l'appareil seulement (un écran y entre après cinq secondes affiché ; jamais en démonstration ni dans un service). 27 déc. 2026. |
| `demarchesAccueil` | G | `accueil-demarches.js` (seul écrivain, par `sauvegarderDonneesSelonMode`, quand on ajoute ou retire une démarche dans la banque de l'accueil ; et une fois, `mettreEnPlace`, à la première ouverture ou au passage depuis l'ancienne vue simple, si la clé est absente) | `accueil-demarches.js` (`AccueilDemarches.generer`, appelé par `accueil-aujourdhui.js` ; `banqueHTML`, par `accueil-outils.js`) | `{ version: 1, cartes: ['construire-une-note'] }` : les démarches affichées à l'accueil, dans l'ordre. 31 déc. 2026 : `debut: ['demo', 'raccourcis', 'aide']`, présent seulement s'il y en a, garde les gestes faits dans « Débuter avec Luciole » (`noterDebut`, appelé par `demarche-debuter.js` ; `basculerHorsAccueil` y ajoute ou retire une démarche à l'étape 2) ; une version précédente qui réécrit la clé le perd, sans autre effet que des coches à refaire. À la toute première ouverture, la démarche posée est `debuter-avec-luciole` ; pour qui vient de l'ancienne vue simple, `construire-une-note`. Absente ou illisible : aucune. Une démarche inconnue de cette version est ignorée à l'affichage et reste rangée. `cartes: []` est un choix (démarche retirée) : il n'est jamais refait. En démonstration, ni lue ni écrite : le choix y vaut pour la visite. L'avancement n'est PAS ici : il se lit dans les données du groupe actif. Voyage avec le codex ; à la fusion de deux codex, celle de l'appareil reste (`REGLAGES_DE_L_APPAREIL`). 29 déc. 2026. |
| `vuesDesEcrans` | G | `vues-ecrans.js` (seul écrivain, par `sauvegarderDonneesSelonMode`, au geste du sélecteur « Vue concise » / « Vue détaillée » ; et une fois, `mettreEnPlace`, avec l'accueil de départ d'une personne nouvelle, si la clé est absente) | `vues-ecrans.js` (`choisie`, `aOuvrir`), appelé par `vue-simple.js` et `depistage-vues.js` (#1424) | `{ version: 1, depart: 'concise', ecrans: { 'calendrier-trimestre': 'detaillee' } }` : la dernière vue choisie de chaque écran qui en a deux ; un identifiant est celui d'un sous-onglet. `depart` absent, ou clé absente : vue détaillée par les onglets. La vue touchée depuis l'étape « Note finale » ne se retient pas. En démonstration, ni lue ni écrite : le choix vaut pour la visite. Voyage avec le codex ; à la fusion de deux codex, celle de l'appareil reste (`REGLAGES_DE_L_APPAREIL`). 30 déc. 2026. |
| `comparaisonTrimestresAjouts` | G | `comparaison-ajouts.js` (seul écrivain, par `sauvegarderDonneesSelonMode`, à chaque ajout fait dans Labo › Comparaison, mode « Des groupes » ; rien n'est écrit tant qu'on ne quitte pas l'étape « Groupes ») | `comparaison-ajouts.js` (`ComparaisonAjouts.lire`, appelé par `comparateur-trimestres.js`) | `{ version: 1, echelles, seuils, notes, paires, colonnes }` : ce que l'enseignant·e ajoute à la comparaison des trimestres (D13, 28 déc. 2026). `echelles['<groupes de la colonne>'] = { echelleId, date }` ; `seuils['<source>|<échelle>'] = { suffisance, maitrise, date }` (codes de niveau, posés sur une échelle qui n'en porte pas) ; `notes['<source>|<axe>'] = { texte, date }` ; `paires['<clé de paire>'] = { date }` ; `colonnes['choix' ou 'demo'] = { facon, liste: [{ source, groupes }], date }` (29 déc. 2026 : les groupes comparés en dernier, repris à la visite suivante ; écrits en quittant l'étape « Groupes », puis quand ils changent au tableau). Une source est `trimestre:<id>` ou `fichier:<sceau>`. **Aucun trimestre n'est modifié** : les seuils posés s'appliquent à une copie en mémoire. Globale (`CLES_GLOBALES`) : survit à `supprimerTrimestre`, et un ajout peut alors nommer un trimestre qui n'existe plus (il reste, sans effet). Voyage avec le codex (sauvegarde et ouverture) ; à la fusion de deux codex, famille « donnée » : présente d'un seul côté, elle est gardée ; différente des deux côtés, le conflit est montré. Aucun nom, aucun DA. |
| `bibliothequeTableaux` | G | `tableau-blanc-bibliotheque.js` (seul point d’accès : `garder`, `renommer`, `supprimer`, `recevoir` pour un fichier `.luciole`) | `tableau-blanc-bibliotheque-ui.js` (fenêtre « Bibliothèque de tableaux »), codex (réunion : `LISTES_A_CONTENU`, un modèle est UNE rangée avec son contenu) | Tableau blanc, lot C2-a (28 déc. 2026) : les FICHES des tableaux modèles, `{ id (TM_…), nom, fond, dateCreation, dateModification, images?, vue?, source ('personnel', 'luciole' ou 'collegue'), gardeDe?, attribution?, inspireDe? }` (les trois derniers cas : modèle reçu d’un fichier, lot C2-b). Hors de tout trimestre : survit à la suppression d’un trimestre. La fiche s’écrit EN DERNIER (après les images et le contenu). En démo, rien n’y entre. Ne part ni dans l’archive d’un groupe ni dans le fichier anonymisé ; part dans le codex. |
| `bibliothequeTableau_<id>` | G (une clé par modèle) | `tableau-blanc-bibliotheque.js` (`garder` et `recevoir`, écriture ATTENDUE ; `supprimer`) | `tableau-blanc-bibliotheque.js` (`lireContenu`, pour « Utiliser dans ce trimestre ») | Le CONTENU d’un tableau modèle, même forme que `tableauBlanc_<id>`. IDB SEUL, à la demande (`CLE_A_LA_DEMANDE`, db.js) : jamais chargée au démarrage, invisible à `getSync`, lue par `await db.get`. |
| `imagesTableauxBibliotheque` | G | `tableau-blanc-bibliotheque.js` (`garder` et `recevoir` : fiches inscrites AVANT le contenu ; `libererImages` : sortie de la liste quand plus aucun modèle ne nomme le fichier, puis du magasin si plus aucune liste ne le désigne) | codex (liste de fichiers : `LISTES_DE_FICHIERS`), demo-activation (`_estListeDeFichiers`), fichiers-restes | Les fichiers que désignent les modèles : les images posées (partagées avec les tableaux des trimestres, jamais copiées) et la petite vue de chaque modèle (`TV_…`, un JPEG). ⛔ Ne jamais reprendre le nom `imagesTableauBlanc` sans préfixe : les boucles du démarrage le verseraient dans le trimestre actif. |
| `signesTableauBlanc` | G | `tableau-blanc-collections.js` (seul point d’accès : `garder`, `renommerSigne`, `rangerSigne`, `deplacerSigne`, `retirerSigne`) | `tableau-blanc-palette.js` (palette de signes, « Garder comme signe », « Garder comme schéma »), `tableau-blanc-signes-ui.js` (fenêtre « Signes et catégories »), codex (réunion signe par signe) | Tableau blanc, lot E2-a (31 déc. 2026) : les signes et schémas que l’enseignant·e garde depuis l’atelier. Liste à `id` : `{ id: 'SG_…', nom, categorie, schema?, signe: { k: 'signe', … }, dateCreation }`, le dessin complet dans la fiche (poids mesuré : rapport du lot). ⛔ Les signes FOURNIS par Luciole n’y sont jamais : ils sont tirés des six tableaux d’exemple (`tableau-blanc-exemples.js`). En démo, rien n’y entre. Ne part pas dans le fichier anonymisé. |
| `signesReglages` | G | `tableau-blanc-collections.js` (seul point d’accès : gestes de collection et de catégorie, `retirerSigne` et `remettreSigne` d’un signe fourni) | `tableau-blanc-palette.js`, `tableau-blanc-signes-ui.js` | Le rangement de la palette : `{ version: 1, collections: [{ id: 'CO_…', nom }], categories: [{ id: 'CT_…', nom, collection }], cachees: [ids de catégories], retires: [ids de signes fournis] }`. Un OBJET : à la réunion de deux codex, d’un bloc. Supprimer une catégorie n’écrit pas dans `signesTableauBlanc` : un signe dont la catégorie n’existe plus paraît dans « Mes signes ». |
| `signesAtelier` | G | `tableau-blanc-collections.js` (`enregistrerAtelier`, appelé par `modelisation.js` à l’enregistrement différé de la surface) | `tableau-blanc-collections.js` (`lireAtelier`, à l’ouverture de l’atelier) | La surface de l’atelier de signes : la forme d’un contenu de tableau (`{ version: 1, objets }`), sans image ni vidéo. Ce qu’on y laisse en chantier. En démo, rien n’y est écrit. |
| `rapportsBugArchives` | G | `rapport-bug.js` | main (audit AQPC seuil 20) | Phase 6.2 AQPC 22 mai : seuil 50 → 20 + migration idempotente |

---

## Bibliothèques (partage entre collègues)

| Clé | NS/G | Propriétaire | Notes |
|-----|------|-------------|-------|
| `bibliothequeGrilles` | G | `grilles-bibliotheque.js` (via variable) | |
| `bibliothequeEchelles` | G | `echelles-bibliotheque.js` (via variable) | |
| `bibliothequeCartouches` | G | `cartouches-bibliotheque.js` (via variable) | |
| `bibliothequeProductions` | G | `donnees-v2.js` (init) + `productions-bibliotheque-ui.js` (CRUD, via variable) | 1 écrivain littéral détecté (init) |
| `bibliothequeAlignements` | G | `planification-bibliotheque.js` (via variable) | |
| `bibliothequePratiques` | G | `main.js` (init pratiques) | Lecteur unique : `tableau-bord-apercu.js` |
| `bibliothequeSkillsIA` | G | `js/skills/skills-ia.js` (`modifierBibliotheque`, seul écrivain, par le témoin commun ; gestes dans `js/skills/bibliotheque-ia.js`) | Bibliothèque IA (22 déc. 2026, 1.284) : les COPIES et les skills REÇUS de l’enseignant·e, `[{ id, nom, description, section, texte, origine: 'copie' ou 'recu', modifieAPartirDe?, dateAjout, dateModification? }]`. Hors trimestre, jamais préfixée ; voyage dans le codex (liste à `id`, fusionnée skill par skill). Les quatre skills FOURNIS vivent dans le code (`js/skills/skills-fournis.js`) et ne sont jamais écrits ici. Du texte seulement, aucune donnée d’élève. Rien dans le pack démo. |
| `reglagesSkillsIA` | G | `js/skills/skills-ia.js` (`modifierReglages`, seul écrivain) | Bibliothèque IA (22 déc. 2026) : `{ nonOfferts: { <clé>: true }, parDefaut: { <section>: <clé> } }`, la case « Offrir dans la section » et l’étoile « Par défaut », par clé de skill (le nom d’un fourni, l’`id` d’un autre). Dans le codex (décision de Grégoire, 21 déc., 22 h 32 : suit la sauvegarde, tous les appareils). |
| `tamponsPersonnalises` | G | `tampons-bibliotheque.js` (cible) | **3 écrivains : reserve-ouvrir, tampons-bibliotheque, travaux-outils** (violation mineure #17). Lot T de la 1.279 : un tampon retiré de la palette garde sa définition, marquée `retire: true` (avec `nomCategorie`) ; la marque voyage avec le codex |
| `tamponsRetires` | G | `travaux-outils.js` | Lot A de la 1.275 (14 déc. 2026) : les tampons à soi supprimés, `{ [id]: { nom, categorie, categorieNom, critere, emoji, retireLe } }`, pour qu’une trace posée garde son dernier nom. Écrit aux trois gestes qui retirent un tampon (enregistrer, réinitialiser, importer) ; jamais effacé. Lu par `tamponSuivi`. |
| `fichiersTravaux[].tamponsFiges` | NS (champ) | `travaux-stockage.js` (`marquerExporte`) | Lot T de la 1.279 (17 déc. 2026) : à l’export du PDF, la copie fige ses tampons, `{ date, tampons: { [id]: { nom, phrase, categorie, nomCategorie, image, emoji, teinte, figeLe } } }`. Calculé par `travauxOutils.figerTamponsDeLaCopie` (un tampon déjà figé garde son figé). Lu par `travauxStockage.obtenirTamponsFiges`, que l’écran, le PDF, la synthèse et la rétroaction passent au résolveur de `travaux-outils.js`. Voyage avec la copie (codex, Réserve). Depuis ce lot aussi : un tampon à soi retiré n’est plus effacé ; sa définition reste dans `tamponsPersonnalises` (avec `nomCategorie`), son dessin dans `personnalisationObservations`, sa phrase dans `retroactionsObservations`, son identifiant entre dans `elementsMasques`. |
| `_migration_tampons_stock_1280` | G (appareil) | `travaux-outils.js` (`reprendreStockDesTampons`) | Lot 2 de la 1.280 (17 déc. 2026) : témoin de la reprise du stock d’avant la 1.279, une fois par appareil, jamais dans la démo. 2c : un tampon posé sur une copie, sans définition, dont il reste un nom ou un dessin, reçoit une définition dans `tamponsPersonnalises` (`categorie: 'retrouves'`, `nomCategorie: 'Retrouvés'`, `retire: true`). 2d : une copie marquée exportée sans `tamponsFiges` reçoit son figé, daté de son export. Tous les trimestres de la base (`*_annotationsTravaux`, `*_fichiersTravaux`), clos compris. |
| `tamponsImages` | G | (plus d’écrivain) | #1166 : écrit par « Utiliser dans ma palette » jusqu’à la 1.279, jamais lu. Depuis le lot 2 de la 1.280, le dessin est rangé dans `personnalisationObservations[id].imageBase64` (`travauxOutils.declarerDessinTampon`) ; ce qui reste ici est lu en repli pour un tampon à soi sans dessin, sans réécriture. |
| `bibliothequeTampons` | G | `tampons-bibliotheque.js` | Depuis le lot 2 de la 1.280 : les imports seulement. La fenêtre lit le catalogue (fournis, `tamponsPersonnalises`) et, d’ici, les entrées que le catalogue ne connaît pas. Une entrée « gardée » avant ce lot reste en base, non lue quand son tampon est au catalogue. |
| `clesConnues` | G | `js/trust-tofu.js` (#329 lot T) | Registre TOFU auteur → clé publique (D3). JAMAIS namespacée (la confiance en une personne ne dépend pas du trimestre). Index par nom normalisé (NFC, casse, espaces). Champ `signaturesWoT` réservé au WoT progressif post-pilote. |
| `partage_packagesImportes` | G | `js/partage-import.js` (#329 lot P3) | Registre des packages .lcz importés : auteur (+ nom normalisé), item principal (id d'origine + id intégré), statut de confiance à l'import, `idsIntegres` par type (le retrait passe par cette IDENTITÉ, jamais par flag). `natureContexte` (#840, 1.296) : le code de la nature du contexte d'origine du fichier ('cours', 'service', 'centre-aide', ou `null`), affiché dans « Partagés » et repris au ré-export. JAMAIS namespacée. |
| `partage_grilles` / `partage_echelles` / `partage_cartouches` / `partage_productions` / `partage_pratiques` | G | `js/partage-import.js` (#329 lot P3) | Entités intégrées depuis des packages de partage, IDs préfixés `PARTAGE_{suffixe d'import}_` (D7), id source dans `inspireDe.idOriginal`. Collections PLATES (les cartouches y portent leur `grilleId` remappé — l'ancrage `cartouches_{grilleId}` reste réservé aux cartouches de l'utilisateur). Lues par `js/partage-section.js` (section « Partagés » des 5 biblios, lot P4), qui n'y écrit JAMAIS — « Dupliquer » copie vers les collections utilisateur. L'import n'écrit JAMAIS dans les collections utilisateur. |

---

## Migrations et flags d'état (init/boot)

Ces clés sont des flags one-shot, lues une fois au démarrage, écrites une fois lors d'une migration. Pattern SSOT-OK acceptable :

| Clé | Owner | Rôle |
|-----|-------|------|
| `migration-cles-globales-done` | `trimestres.js` | Migration namespacing Beta 95 |
| `migration-phase5-done` | `demo-activation.js` | Migration mode démo Phase 5 |
| `migrationBeta96Effectuee` | `migrations.js` | Migration Beta 96 |
| `migrationLegacyEffectuee` | `migrations.js` | Migration data legacy pré-Beta 95 |
| `migrationConfigsSpecifiques` | `pratiques.js` | Migration config v2 pratiques |
| `migrationBibliothequeV2` | `pratique-manager.js` | Migration bibliothèque pratiques |
| `migrationCleProductionsFaite` | `migrations.js` | Migration clé productions |
| `migration_decoupler_pn_done` | `main.js` | Migration AQPC 22 mai : decouplerPR → decouplerPN |
| `migration_rapports_bug_20_done` | `main.js` | Migration AQPC 22 mai : seuil rétention 50 → 20 |
| `migration_onboarding_v6_21_done` | `main.js` | Migration onboarding v6.21 |
| `_migration_fichiers_done` | `db.js` | Migration interne db |
| `_migration_thumbnails_done` | `travaux-stockage.js` | Extraction thumbnails 27 mars 2026 |

---

## Décisions de régime (triage du 21 août 2026)

| Verdict | Décision | État mesuré le 11 oct. 2026 |
|---|---|---|
| **D1** — régime des cartouches | Namespacer par trimestre (seule famille encore globale, partagée réel ↔ démo, orpheline à la suppression de sa grille) | **Exécuté** : `cartouches.js` écrit ``cle(`cartouches_${grilleId}`)`` ; la migration du stock tourne au démarrage (`main.js`, drapeau `migration_cartouches_namespacees_done`) |
| **D2** — huit échelles « collègues » codées en dur | Les retirer du code, vers la bibliothèque et les paquets de partage | **Exécuté** : aucun nom de collègue dans `js/echelles.js` (grep) ; le matériel de collègues passe par `partage_*` (#329) |

Source : `plans de travail/TRIAGE-audits-2026-08-21.md`, lignes D1 et D2 (#471, lot 13).

## Patterns exemplaires (à reproduire)

### 1. `calendrierComplet` — Un seul écrivain
`trimestre.js:842` est le seul module qui écrit dans cette clé. Tous les autres (calendrier-vue, saisie-presences, productions) lisent uniquement. Zéro risque de données incohérentes. 12 lecteurs.

### 2. `indicesAssiduite` — Calcul + stockage centralisé
`indices.js` (`calculerEtSauvegarderIndicesAssiduite()`) est le seul point d'écriture. 7 lecteurs.

### 3. `presences` — Refactorée Tier 6.4
`saisie-presences.js` est le seul écrivain depuis avril 2026 (API `modifierNotesPresence()`, créée pour migrer profil-etudiant.js). `ajouterPresencesIntervention()` est retirée le 23 nov. 2026 avec la case « Reporter les présences… » d'une intervention (#1304) : `interventions.js` n'écrit plus dans `presences` ; les présences `facultatif: true` déjà écrites y restent. **#978 (lot R de la 1.279, 17 déc. 2026)** : la compensation d'une absence par une intervention terminée s'écrit par `ecrireCompensationAbsence()` et se retire par `retirerCompensationAbsence()`, tous deux dans `saisie-presences.js` (fiche `{ date: <séance manquée>, da, periodesPresentes, facultatif: true, coursId, interventionId }`) ; `interventions.js` pose la question et appelle ces deux fonctions, sans écrire lui-même. Une fiche qui porte `interventionId` n'est pas la fiche de l'appel : la saisie d'une séance ne la montre pas et ne la réécrit pas (`estCompensationIntervention`). **#1395 (28 déc. 2026)** : à la réunion de deux codex (`js/codex.js`, `_reunirLesPresences`), les présences se réunissent fiche par fiche. Identité d'une fiche : DA, date et `coursId`, plus `interventionId` pour une compensation. Une fiche d'un seul côté vient ; deux fiches qui se contredisent font une rangée par séance, que l'enseignant·e tranche ; une fiche retirée d'un seul côté revient. Les `datesVerrouillees_gc_<id>` se réunissent : une séance verrouillée d'un côté le reste.

### 4. `interventions` — Owner unique
`interventions.js` seul écrivain. 1 lecteur (evaluation).

### 5. `profilEnseignant` — Owner corrigé 22 mai
`trimestre-v2-enseignants.js:249` est le seul écrivain littéral. Auteur pour CC. 5 lecteurs dont `cc-license.js` (consommateur, pas écrivain — erreur du registre d'avril 2026 corrigée Sprint A).

---

## Violations connues (à corriger)

### Synthèse — 22 mai 2026

| # | Clé | Sévérité | # écrivains | Plan |
|---|-----|----------|---:|------|
| #1 | `modalitesEvaluation` | CRITIQUE | 15 | **Tier 6.5 — Sprint C été 2026** (cf. SESSION.md §3 + PLAN-MOYEN-TERME §1 hors périmètre) |
| #2 | `evaluationsSauvegardees` | HAUTE | 8 | Tier 6.6 — Sprint C : créer API publique `evaluation-sauvegarde.js`, migrer 5 contourneurs hérités du god module pré-refactor |
| #3 | `grillesTemplates` | HAUTE | 7 | API `importerGrillesExternes()` existante — migration des 6 contourneurs (Tier 6.4 en cours) |
| #4 | `echellesTemplates` | HAUTE | 4 | API `importerEchellesExternes()` existante — migration des 3 contourneurs (Tier 6.4) |
| #5 | `pratiquesConfigurables` | HAUTE | 5 | Sprint B/C — examiner si tous les contourneurs sont justifiables ou s'il faut une API publique |
| #6 | `cadreCalendrier` | MINEURE | 2 | Init-only contournement par `trimestre-v2-init.js` — justifiable structurellement |
| #7 | `horaireHebdo` | MINEURE | 4 | Owner cible à confirmer (`trimestre-v2-orchestre.js` post-refactor). Écrivain `trimestre-v2-horaires.js` ajouté au décompte le 21 août 2026 (CT-04) |
| #8 | `seancesHoraire` | MINEURE | 3 | Cluster horaire — Sprint C |
| #9 | `trimestres` | MINEURE | 4 | Init/migration contournements justifiables |
| #10 | `trimestreActif` | MINEURE | 4 | Idem #9 (même cluster) |
| #11 | `infoCours` | **CRITIQUE (nouvelle)** | 7 | **Découverte 22 mai par audit-ssot.py** — non listée en mai. Cluster contexte cours, planifier Sprint C |
| #12 | `groupeCoursActif` | CRITIQUE | 6 | Sprint C — cluster contexte cours/groupe |
| #13 | `listeCours` | CRITIQUE | 5 | Sprint C — clé legacy + clé `cours` actuelle, à consolider |
| #14 | `enseignants` | HAUTE | 4 | Sprint C — migration des contourneurs `demo-activation`, `import-export`, `migrations` |
| #15 | `preferencesUtilisateur` | MINEURE | 2 | `accompagnement.js:156` historique + `main.js:289` migrations AQPC — justifiables (init/migration) mais à confirmer |
| #16 | `seuilsInterpretation` | MINEURE | 2 | Sprint C — clarifier rôle preferences-v2 vs interpretation-config |
| #17 | `tamponsPersonnalises` | MINEURE | 3 | Sprint C — examiner duplication tampons-bibliotheque/travaux-outils |

### Violations résolues

| # | Clé | Sévérité originale | Résolution |
|---|-----|---|---|
| ~~#R1~~ | ~~`presences`~~ | ~~MOYENNE~~ | **CORRIGÉ Tier 6.4** (3 avril 2026) — API `modifierNotesPresence()` + `ajouterPresencesIntervention()` |
| ~~#R2~~ | ~~`calculerTauxCompletion`~~ | ~~MOYENNE~~ | **CORRIGÉ Tier 6.1** (3 avril 2026) — recalcul divergent indice C retiré |
| ~~#R3~~ | ~~`_moyennesQualifies`~~ | ~~FAIBLE~~ | **CORRIGÉ Tier 6.3** (3 avril 2026) — cache jamais invalidé |
| ~~#R4~~ | ~~Notifications dispersées~~ | ~~MOYENNE~~ | **CORRIGÉ Cat-B Track 4 chantier E** (21 mai 2026) — `js/utils-notifications.js` consolidé, ~525 sites migrés, source unique `window.notifications.{succes, erreur, info}`, sentinelle Vitest stricte. Cf. SESSION.md §1bis Track 4 |
| ~~#R5~~ | ~~`window.evaluationEnCours` cross-module~~ | ~~HAUTE~~ | **CORRIGÉ Cat-B Track 4 chantier F** (21 mai 2026) — pivot encapsulé via API `evaluation.demarrerEvaluationDepuisFichier(fichier, opts)` exportée par `evaluation-chargement.js`, sentinelle Vitest verrouille la whitelist d'écrivains (config.js + 7 modules `evaluation*.js`). Cf. SESSION.md §1bis Track 4 |
| ~~#R6~~ | ~~2 accès `localStorage` direct profil-etudiant~~ | ~~MOYENNE~~ | **CORRIGÉ Cat-B Track 4 chantier G** (21 mai 2026) — `profil-etudiant-diagnostics.js` migré vers `db.getSync`/`db.setSync` |
| ~~#R7~~ | ~~Vocabulaire alarmiste `--risque-*`~~ | ~~FAIBLE (UX)~~ | **CORRIGÉ Cat-B Track 4 chantier J + reliquat tokens** (21 mai 2026) — 49 substitutions R → N + 97 tokens CSS `--risque-*` → `--niveau-attention-*` |
| ~~#R8~~ | ~~`decouplerPR`/`indiceR`/`risque` propriété~~ | ~~CRITIQUE (vocabulaire)~~ | **CORRIGÉ AQPC Phase 6.1 reliquat** (22 mai 2026) — refactor R → N, source unique `decouplerPN`/`indiceN`/`niveauAttention`, migration de données idempotente dans `main.js` (`migration_decoupler_pn_done`) |

---

## Opérations destructives globales

À surveiller — chaque `localStorage.clear()` / `db.clear()` doit être encadré par une confirmation UX :

| Fichier:ligne | Opération | Encadrement |
|---|---|---|
| `js/db.js:475` | `localStorage.clear()` | Interne à l'API d'abstraction — utilisé par `db.clear()` |
| `js/import-export.js:1101` | `localStorage.clear()` | Confirmation `'EFFACER'` requise. **Note Sprint B/C : 03-1-ssot zone grise** — doublon avec `db.clear()` ligne 1105 (cf. interprétation A/B audit) |
| `js/import-export.js:1105` | `db.clear()` | Suit immédiatement le `localStorage.clear()` |

---

## Architecture de stockage

```
Petites clés (jusqu'à 25 Ki caractères, `SEUIL_IDB_FIRST`)
  localStorage = source de vérité
  IDB = backup asynchrone

Grosses clés (au-delà de 25 Ki caractères) : fichiersTravaux, evaluationsSauvegardees, et toute clé qui dépasse le seuil
  IDB + memoryCache = source de vérité
  localStorage = cache synchrone (si quota le permet)

Filtrage par cours/mode :
  obtenirDonneesSelonMode('cle')  → lecture filtrée
  sauvegarderDonneesSelonMode('cle', data) → écriture protégée (bloque en anonymisation)

Namespacing par trimestre :
  cle('presences') → 'h2026_presences'
  Liste des clés namespacées : trimestres.js lignes 40-80
```

### Seuil IDB-first (`SEUIL_IDB_FIRST`, #334 D)

Constante **unique** (`js/db.js`, top de l'IIFE, **25 Ki caractères** depuis l'abaissement mesuré dans la table qui la précède ; elle valait 200 Ko avant, et à 200 aucune clé ne basculait), consommée par `set()`,
`setSync()` et `syncToLocalStorageCache()`. Au-delà du seuil, une valeur va
directement dans `memoryCache` + IndexedDB **sans tenter localStorage** — évite
un `QuotaExceededError` systématique sur les grosses clés. `set()` et `setSync()`
sont harmonisés sur ce chemin (15 juin 2026) ; `set()` conserve un filet
`QuotaExceededError` résiduel (estimation sous le seuil mais localStorage saturé
par ailleurs).

### Règle d'éviction `memoryCache` (décision #334 D, 15 juin 2026)

**Pas d'éviction LRU / purge généralisée du `memoryCache` possible.** `getSync()`
ne peut pas réhydrater une clé depuis IndexedDB (lecture IDB asynchrone) : 608
call-sites `getSync` dans ~60 fichiers lisent les grosses clés de façon
synchrone. `memoryCache` est, par conception, le **tiers synchrone** des grosses
clés (`fichiersTravaux`, `evaluationsSauvegardees`…).

> **Invariant** : toute purge de `memoryCache` doit PROUVER qu'aucun `getSync`
> ne lit la clé visée. Seule clé purgée sans risque à ce jour :
> `_codex_snapshot_avant` (lectures exclusivement asynchrones), remplacée depuis
> #334 C par un index de hachés (`codex-snapshot-hash-v1`, format interne de
> `js/codex.js` : `{__format, cles: {clé: sha256(JSON)}}`) — quelques Ko au lieu
> du dataset intégral, donc repassée sous le seuil et sortie du `memoryCache`.
> **#1182 (29 oct. 2026)** : la clé n'est plus ni écrite ni lue — la fusion copie par copie
> n'a pas d'ancêtre. Le stock déjà écrit chez les gens reste (quelques dizaines de Ko, sans lecteur).

---

## Bases IndexedDB annexes (hors db.js)

Stockage qui ne passe PAS par `db.js` ni par sa base `keyvalue` — donc invisible
aux exports/restaurations Codex et au cache localStorage. À n'utiliser que pour
du matériel qui NE DOIT PAS entrer dans ces flux.

| Base | Store | Propriétaire | Contenu | Justification |
|------|-------|-------------|---------|---------------|
| `labo-codex-identite` | `cles` | `js/signature.js` (#329 lot F) | Paire ECDSA P-256 de signature des packages de partage. Clé privée **non extractible** (`CryptoKey`), clé publique + export base64(JWK), date de création. Enregistrement unique `identite-v1`. | Un `CryptoKey` se dégrade silencieusement en `{}` au `JSON.stringify` de la copie localStorage de `db.js` ; et le matériel d'identité ne doit jamais transiter par un export/restauration Codex (écrasement, fausse restauration d'une clé non extractible). Décision Grégoire 10 juin 2026. Perte de la base = nouvelle identité (re-TOFU chez les pairs ; sauvegarde chiffrée = #47, hors lot). |
| `reserve_fsapi` | `handles` | `js/reserve.js` | Lien (`FileSystemDirectoryHandle`) vers le dossier d'archives, enregistrement unique `dossierRacine`. Écrit seulement si la préférence « Mémoriser le dossier entre les sessions » est active (Défense D-03, refusée par défaut). | Un handle ne survit pas au `JSON.stringify` de la copie localStorage de `db.js`. Depuis le 22 déc. 2026, chaque lecture ou écriture ferme sa connexion. |

> **22 déc. 2026** : « Effacer Luciole de cet appareil » supprime ces bases avec `MonitoragePedagogique` et l'ancienne
> `MonitorageFichiers`. La liste fait foi dans `js/effacer-appareil-page.js` (`BASES_A_EFFACER`) ; une base ajoutée
> sans y être inscrite rougit `tests/unit/sentinelle-effacer-appareil-2026-12-22.test.js`.

---

## Annexe — clés vues par l'inventaire du 11 oct. 2026, non déclarées ci-dessus

> Générée le 11 oct. 2026 (lot 13, #471 et volet documentation de #629) par `python3 scripts/audit-ssot.py`.
> **C'est un INVENTAIRE, pas une déclaration de propriétaire** : la colonne « Écrivains » liste les fichiers où
> le script voit une écriture littérale, sans dire lequel devrait être le propriétaire. Déclarer un propriétaire
> se fait clé par clé, dans les tables ci-dessus, quand un chantier touche la clé. Les violations viennent en tête.
> 83 clés sur 137 inventoriées.

| Clé | Statut du script | Écrivains (fichiers) | Lecteurs |
|---|---|---|---|
| `groupeSelectionne` | violation-mineure | `demo-activation.js`, `trimestre-v2-etudiants.js` | 1 |
| `horaireSelectionne` | violation-mineure | `demo-activation.js`, `trimestre-v2-horaires.js` | 1 |
| `horaires` | violation-mineure | `migrations.js`, `trimestre-v2-horaires.js` | 8 |
| `planification_seances` | violation-mineure | `main.js`, `planification-donnees.js` | 2 |
| `cartouches_` | no-literal-writer | — | 2 |
| `chronoEvaluations` | no-literal-writer | — | 2 |
| `coursActif` | no-literal-writer | — | 1 |
| `demo_enseignants` | no-literal-writer | — | 1 |
| `demo_groupesCours` | no-literal-writer | — | 1 |
| `demo_listeCours` | no-literal-writer | — | 1 |
| `demo_modalitesEvaluation` | no-literal-writer | — | 1 |
| `echellePerformanceActive` | no-literal-writer | — | 1 |
| `elevesDesinscrits` | no-literal-writer | — | 1 |
| `flechesDidactiquesActives` | no-literal-writer | — | 1 |
| `horaireActif` | no-literal-writer | — | 1 |
| `indicesAssiduiteDetailles` | no-literal-writer | — | 1 |
| `mapping_anonymisation` | no-literal-writer | — | 1 |
| `planification_seances_archive_pre367` | no-literal-writer | — | 1 |
| `productionsPedagogiques` | no-literal-writer | — | 1 |
| `proto_carte_mentale` | no-literal-writer | — | 1 |
| `resultatsUlterieurs` | no-literal-writer | — | 1 |
| `rythmeColonnesT1` | no-literal-writer | — | 1 |
| `rythmeColonnesT2` | no-literal-writer | — | 1 |
| `trimestresDisponibles` | no-literal-writer | — | 1 |
| `xxx` | no-literal-writer | — | 1 |
| `anonymisation_afficher_da_reel` | ssot-ok | `modes.js` | 1 |
| `autoreflexionBilan` | ssot-ok | `bilan-reflexif-core.js` | 0 |
| `categoriesMasquees` | ssot-ok | `travaux-outils.js` | 1 |
| `categoriesObservation` | ssot-ok | `travaux-outils.js` | 1 |
| `categoriesPerso` | ssot-ok | `travaux-outils.js` | 1 |
| `categoriesTamponsRepliees` | ssot-ok | `travaux-outils.js` | 1 |
| `cc-derniere-description` | ssot-ok | `cc-license.js` | 1 |
| `confidentielEtudiants` | ssot-ok | `profil-etudiant-confidentiel.js` | 1 |
| `corbeilleFichiers_backup_v1` | ssot-ok | `migration-diagnostic.js` | 1 |
| `couleursCategories` | ssot-ok | `travaux-outils.js` | 2 |
| `demo-actif` | ssot-ok | `demo-activation.js` | 4 |
| `demo-etat-precedent` | ssot-ok | `demo-activation.js` | 1 |
| `dernieresSelectionsEvaluation` | ssot-ok | `evaluation.js` | 1 |
| `elementsMasques` | ssot-ok | `travaux-outils.js` | 1 |
| `errfrModeSynthese` | ssot-ok | `travaux-outils.js` | 1 |
| `etatsAccordeonsV2` | ssot-ok | `pratiques.js` | 1 |
| `evaluationsSauvegardees_backup_v1` | ssot-ok | `migration-diagnostic.js` | 1 |
| `fichiersTravaux_backup_v1` | ssot-ok | `migration-diagnostic.js` | 1 |
| `filtresListeEvaluations` | ssot-ok | `liste-evaluations.js` | 1 |
| `fsapi_persistance_handles` | ssot-ok | `db.js` | 2 |
| `mapping_groupes_anonymes` | ssot-ok | `modes.js` | 1 |
| `migrationBeta96Date` | ssot-ok | `migrations.js` | 0 |
| `migration_cartouches_namespacees_done` | ssot-ok | `main.js` | 1 |
| `migration_estEssai_to_estMaquette_done` | ssot-ok | `main.js` | 1 |
| `migration_modalites_namespacees_done` | ssot-ok | `main.js` | 1 |
| `migration_modeles_namespacees_done` | ssot-ok | `main.js` | 1 |
| `migration_planification_seances_done` | ssot-ok | `main.js` | 1 |
| `migration_pratiqueId_to_configurable_id_done` | ssot-ok | `main.js` | 1 |
| `migration_pratiques_namespacees_done` | ssot-ok | `main.js` | 1 |
| `nomsCategoriesTampons` | ssot-ok | `travaux-outils.js` | 1 |
| `notesRapport` | ssot-ok | `profil-etudiant-rapport.js` | 1 |
| `objectifsTemplates` | sans écrivain (21 nov. 2026 : `objectifs.js` retiré avec son écran orphelin ; la clé nue reste telle quelle chez qui l'a, ni lue ni réécrite) | — | 0 |
| `ordreAutocollants_` | ssot-ok | `travaux-outils.js` | 1 |
| `ordreAutocollants_action` | ssot-ok | `travaux-outils.js` | 1 |
| `ordreAutocollants_comprehension` | ssot-ok | `travaux-outils.js` | 0 |
| `ordreAutocollants_contenu` | ssot-ok | `travaux-outils.js` | 1 |
| `ordreAutocollants_diagnostic` | ssot-ok | `travaux-outils.js` | 0 |
| `ordreAutocollants_observations` | ssot-ok | `travaux-outils.js` | 0 |
| `ordreAutocollants_qualite` | ssot-ok | `travaux-outils.js` | 0 |
| `ordreAutocollants_symboles` | ssot-ok | `travaux-outils.js` | 0 |
| `ordreCategories` | ssot-ok | `travaux-outils.js` | 1 |
| `ordreErreursFr` | ssot-ok | `travaux-outils.js` | 0 |
| `personnalisationErreursFr` | ssot-ok | `travaux-outils.js` | 1 |
| `personnalisationObservations` | ssot-ok | `travaux-outils.js` | 1 |
| `pratiqueParDefaut` | ssot-ok | `pratiques.js` | 2 |
| `preferencesRythme` | ssot-ok | `rythme.js` | 1 |
| `presences_date` | ssot-ok | `saisie-presences.js` | 1 |
| `presences_groupe` | ssot-ok | `saisie-presences.js` | 1 |
| `presences_tri` | ssot-ok | `saisie-presences.js` | 1 |
| `profilOngletDeveloppementActif` | plus lue depuis #1420 (30 déc. 2026) | — | 0 |
| `profilSousOngletDeveloppement` | ssot-ok | `profil-etudiant-diagnostics.js` | 0 |
| `raccourcisAnnotation` | ssot-ok | `travaux-outils.js` | 1 |
| `recalculerIndicesCP` | ssot-ok | `main.js` | 1 |
| `recherchePresences` | ssot-ok | `saisie-presences.js` | 1 |
| `ressourcesSupprimees` | ssot-ok | `main.js` | 1 |
| `<trim>_ressourcesSupprimeesTrimestre` | ssot-ok | `main.js` (#683, 15 oct. 2026 : marque de suppression du matériel de départ, par trimestre ; l’ancienne globale reste lue) | 1 |
| `retroactionsErreursFr` | ssot-ok | `travaux-outils.js` | 1 |
| `retroactionsObservations` | ssot-ok | `travaux-outils.js` | 1 |
| `seancesCompletes` | ssot-ok | `horaire.js` | 0 |
| `symbolesUnicodePerso` | ssot-ok | `travaux-outils.js` | 1 |
| `tamponsImages` | ssot-ok | `tampons-bibliotheque.js` | 1 |
| `thumbnail_` | ssot-ok | `travaux-stockage.js` | 1 |

---

## Méthodologie — comment ce registre est mis à jour

1. Lancer `python3 scripts/audit-ssot.py` à la racine du repo.
2. Lire `scripts/audit-ssot.md` (synthèse Markdown) ou `scripts/audit-ssot.json` (données structurées).
3. Pour chaque clé en `violation-critique` ou `violation-mineure` non listée ici, ajouter une entrée dans la table « Violations connues ».
4. Pour chaque clé qui apparaît comme `no-literal-writer`, vérifier manuellement quel module l'écrit via variable (grep `const CLE_X = 'nom-cle'` ou `cle('nom-cle')`) — ces écrivains via variable sont annotés ici par « via variable ».
5. Mettre à jour l'en-tête : Beta courante + date + source.

**Fréquence recommandée** : à chaque cycle de refactoring majeur (god modules, consolidation SSOT, migrations de clés).

---

**Dernière mise à jour** : 11 oct. 2026 (annexe de l'inventaire, lot 13) ; tables déclarées : 22 mai 2026, Sprint A (Beta 99.62, build 0522-0650).
**Prochaine mise à jour prévue** : à la clôture du Sprint B (cartographies 3.2 + 3.3) post-AQPC, puis à la clôture du Sprint C (Tier 6.5 `modalitesEvaluation`) été 2026.
