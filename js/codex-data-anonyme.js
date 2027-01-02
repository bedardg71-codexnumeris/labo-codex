/* ===============================
   MODULE : CODEX DATA ANONYMISÉ — le moteur (1.293, lot C, 23 déc. 2026)
   Consigne : plans de travail/CONSIGNE-2026-12-23-clore-un-trimestre.md (lot C)
   Décisions de Grégoire (20 déc. 2026) : cadre de résilience, volet 4.
   Architecture : docs/architecture/ECOSYSTEME-DONNEES.md §3 (codex data)

   Vocation
     Fabrique, à partir des mêmes « lectures » que `js/codex-data.js` ({ meta, donnees, dossier } :
     le contenu d'une archive de groupe-cours), un codex data dont les personnes ne peuvent pas
     être retrouvées : pour comparer des cohortes et des pratiques, jamais pour retrouver quelqu'un.
     MOTEUR SEUL : aucun écran, aucune lecture du stockage, aucune écriture. L'écran qui s'en sert
     est le geste de clôture (lot D).

   Les règles (chacune a son essai dans tests/unit/codex-data-anonyme.test.js)
     1. LISTE BLANCHE. Une clé du trimestre part seulement si `CLES` la nomme ; un champ d'une
        fiche part seulement si le schéma de sa clé le nomme. Tout le reste ne sort pas, et le
        rapport le nomme (`rapport.clesEcartees`, `rapport.champsEcartes`). Jamais une liste de
        champs à retirer : un champ ajouté demain à une fiche ne part pas tant que personne ne
        l'a inscrit ici.
     2. IDENTIFIANT ET SURNOM AU HASARD. Chaque élève reçoit un identifiant et un surnom tirés
        au hasard (`crypto.getRandomValues`), uniques dans le fichier. Rien n'est calculé depuis
        le DA ni depuis le nom. AUCUNE table de correspondance : le lien vit dans la mémoire de
        l'appel (`session._secret`) et n'est ni rendu dans le document, ni enregistré.
     3. LE DA PARTOUT. Un DA connu est remplacé où qu'il soit : valeur, clé d'objet, identifiant
        composé (`<da>_<production>`), texte. Un nombre isolé de sept chiffres, un courriel, un
        lien ou un numéro de téléphone inconnus sont masqués.
     4. LES NOMS DANS LES TEXTES. Noms et prénoms des élèves, de l'enseignant·e, des collègues et
        nom de l'établissement : remplacés mot entier, les plus longs d'abord (même frontière que
        `_remplacerPrenomEntier`, modes.js, #948), sans tenir compte des accents. Ce qui reste
        douteux devient un PASSAGE À RELIRE (`rapport.passages`) : un nom écrit en minuscules (un
        mot courant ?), un nom qui est aussi un mot courant ailleurs dans le fichier, un mot à
        majuscule après une salutation. La protection des textes repose en partie sur cette relecture.
     5. L'ORDRE. Les élèves sont mélangés ; toutes les listes par élève sont rangées dans cet
        ordre tiré au hasard, jamais dans celui de la liste de classe.
     6. CE QUI NE PART PAS, PAR DÉCISION : les copies et leurs fiches (noms de fichiers), le tracé
        à la main des annotations, les informations confidentielles, le programme d'études (#1074),
        les résultats ultérieurs (#1074), les horaires et les locaux, les dossiers des services
        d'aide (ils vivent hors du trimestre : aucune lecture ne les porte, #1341).
     7. LES RÈGLES DE L'EXPORT RECHERCHE (format 1.7) : une production non recevable part avec son
        statut et sans ses niveaux ; chaque évaluation dit si elle est diagnostique ; ce qui porte
        le DA d'une personne absente de la liste du groupe (élève supprimé·e) ne part pas ; les
        échelles gardent leurs deux seuils.
     8. LE SCEAU. `sceller` relit tout le document : il refuse de sceller s'il reste un DA connu,
        ou un nom connu que la relecture n'a pas expressément laissé.

   API (window.CodexDataAnonyme)
     construire(lectures, options) → session { document, rapport }
     appliquerRelecture(session, choix) → session (les textes sont refaits selon les choix)
     controler(session) → { das: [...], noms: [...] } (ce qui resterait à la sortie)
     construireSurPlace(entree, options) → session { donnees, aDetruire, rapport } : réécrire un trimestre clos
       dans Luciole (1.325) ; la relecture et le contrôle s'y appliquent comme à un fichier
     sceller(session) → Promise<codex data> (avec `integrite`, comme tout codex data)

   Dépendances (lues sur `window`, injectables par `options.regles` pour un banc)
     - evaluationNonRecevable (pratiques/pratique-registre.js)
     - ProductionDiagnostique.estDiagnostique (entites/production-diagnostique.js)
   =============================== */

(function() {
'use strict';

var FORMAT = 'codex-data';
var VERSION_SCHEMA = 1;
// La version des règles d'anonymisation, écrite dans le fichier : un lecteur sait quelles règles ont fait ce qu'il lit.
var VERSION_ANONYMISATION = '1.3';   // 1.3 (1er janv. 2027) : le jugement « acceptable ou non » d'un résultat sans grille part · 1.2 (28 déc. 2026) : la carte d'alignement, les réglages de la pratique et les témoins de calcul d'une évaluation partent ; l'identifiant du groupe-cours est remplacé dans l'ensemble « criteres: » · 1.1 (24 déc. 2026) : le surnom porte un nombre de 10 à 99

var MASQUES = {
    courriel: '[courriel retiré]',
    lien: '[lien retiré]',
    numero: '[numéro retiré]',
    eleve: '[élève]',
    collegue: '[collègue]',
    etablissement: '[établissement]',
    retire: '[retiré]'
};

/* ===============================
   LES SURNOMS — validés par Grégoire le 23 déc. 2026, 18 h 06 (avec les masques, la méthode et les limites du fichier)
   ===============================
   Un animal d'ici, une qualité ÉPICÈNE (aucun accord à faire) et, depuis le 24 déc. 2026 (décision de Grégoire), un
   nombre de 10 à 99 : « Loutre Patiente 47 ». Aucun rapport avec le nom de
   l'élève : ce n'est pas le nom scout du mode anonymisé, qui garde les initiales.
*/
var ANIMAUX = [
    'Loutre', 'Hermine', 'Belette', 'Marmotte', 'Hérisson', 'Castor', 'Lièvre', 'Renard', 'Blaireau', 'Écureuil',
    'Chevreuil', 'Caribou', 'Orignal', 'Lynx', 'Carcajou', 'Raton', 'Mésange', 'Sittelle', 'Hirondelle', 'Alouette',
    'Bécasse', 'Sarcelle', 'Huard', 'Harfang', 'Chouette', 'Hibou', 'Buse', 'Faucon', 'Épervier', 'Balbuzard',
    'Héron', 'Butor', 'Grive', 'Merle', 'Geai', 'Roitelet', 'Paruline', 'Bruant', 'Pluvier', 'Macareux',
    'Cormoran', 'Goéland', 'Sterne', 'Tortue', 'Salamandre', 'Rainette', 'Truite', 'Saumon', 'Esturgeon', 'Achigan',
    'Brochet', 'Béluga', 'Marsouin', 'Phoque', 'Narval', 'Rorqual', 'Tamia', 'Campagnol', 'Vison', 'Martre',
    'Pékan', 'Wapiti', 'Bison', 'Couguar', 'Coyote', 'Mouflon', 'Lagopède', 'Tétras', 'Gélinotte', 'Cardinal'
];
var QUALITES = [
    'Tenace', 'Sage', 'Agile', 'Fidèle', 'Habile', 'Calme', 'Sincère', 'Solide', 'Fiable', 'Aimable',
    'Honnête', 'Modeste', 'Sensible', 'Tranquille', 'Lucide', 'Intrépide', 'Brave', 'Leste', 'Robuste', 'Souple',
    'Stoïque', 'Paisible', 'Affable', 'Alerte', 'Authentique', 'Énergique', 'Dynamique', 'Sympathique', 'Optimiste', 'Altruiste',
    'Autonome', 'Serviable', 'Admirable', 'Infatigable', 'Digne', 'Juste', 'Noble', 'Sobre', 'Vivace', 'Perspicace',
    'Efficace', 'Rapide', 'Timide', 'Candide', 'Placide', 'Pacifique', 'Magnifique', 'Héroïque', 'Méthodique', 'Pragmatique'
];

/* ===============================
   LA LISTE BLANCHE
   ===============================
   Un champ : `V` (la valeur part, nettoyée : chaque chaîne passe par l'examen des textes, chaque
   clé d'objet par celui des DA), ou un nœud typé :
     DA        le DA de l'élève de la fiche → son identifiant au hasard (fiche écartée s'il est inconnu)
     DAS       une liste de DA → identifiants (les inconnus retirés), rangés dans l'ordre tiré
     PAR_DA    { [da]: … } → { [identifiant]: … }, dans l'ordre tiré ; `de` : le schéma de la valeur
     SURNOM    le surnom de l'élève de la fiche (`part` : 'complet', 'animal' ou 'qualite' ; la qualité porte le nombre)
     GROUPE    le numéro du groupe → sa lettre tirée au hasard
     GC        l'identifiant d'un groupe-cours → son identifiant neutre
     AUTEUR    l'auteur d'un matériel → le pseudonyme de l'enseignant·e
     LISTE     une liste de fiches ; `de` : le schéma d'une fiche ; `parEleve` : fiches rangées dans l'ordre tiré
     OBJET     une fiche ; `champs` : ses champs permis
*/
var V = { type: 'valeur' };
var TEXTE_DE_GROUPE = { type: 'texte-de-groupe' };   // un texte écrit pour tout un sous-groupe : relu D'OFFICE (26 déc. 2026)
var DA = { type: 'da' };
var DAS = { type: 'das' };
var GROUPE = { type: 'groupe' };
var GC = { type: 'gc' };
var ENSEMBLE = { type: 'ensemble' };   // l'ensemble d'une inscription : « criteres:<groupe-cours> » porte un groupe-cours, remplacé (28 déc. 2026)
var AUTEUR = { type: 'auteur' };
function SURNOM(part) { return { type: 'surnom', part: part }; }
function OBJET(champs) { return { type: 'objet', champs: champs }; }
function LISTE(de, parEleve) { return { type: 'liste', de: de, parEleve: !!parEleve }; }
function PAR_DA(de) { return { type: 'parDA', de: de || V }; }

var FICHE_ELEVE = OBJET({
    da: DA,
    // Le surnom tient dans les deux champs que lisent les écrans du Labo, et dans un champ à lui.
    prenom: SURNOM('animal'),
    nom: SURNOM('qualite'),
    surnom: SURNOM('complet'),
    groupe: GROUPE,
    statut: V,
    // Services adaptés et mesure d'aide partent (décision du 20 déc.) ; le programme non (#1074, SC2).
    sa: V,
    caf: V,
    coursId: V
});

var FICHE_EVALUATION = OBJET({
    id: V, etudiantDA: DA, etudiantNom: SURNOM('complet'), groupe: GROUPE, coursId: V,
    productionId: V, productionNom: V, grilleId: V, grilleNom: V, echelleId: V, cartoucheId: V,
    dateEvaluation: V, heureEvaluation: V, dateCreation: V, dateModification: V, heureModification: V,
    statutRemise: V, criteres: V, noteFinale: V, niveauFinal: V, retroactionFinale: V,
    verrouillee: V, verrouille: V, dateVerrouillage: V,
    remplaceeParId: V, dateRemplacement: V, archivee: V, dateArchivage: V,
    statutIntegrite: V, notesIntegrite: V, donneesAlgorithmiques: V,
    repriseDeId: V, jetonRepriseApplique: V, dateApplicationJetonReprise: V,
    repriseDeIdCiblee: V, critereRepriseCiblee: V, jetonRepriseCibleeApplique: V,
    dateApplicationJetonRepriseCiblee: V, plafondNoteCiblee: V,
    jetonDelaiApplique: V, delaiAccorde: V, dateApplicationJetonDelai: V,
    // 28 déc. 2026 (décision de Grégoire, 11 h 43 : le fichier garde ce que la comparaison lit). Les points bruts d'un
    // critère analytique, et les témoins que le calcul de la note lit sur une évaluation (pratique-registre.js,
    // `_copieCompteParElleMeme`, `valeurCopieNonRecevable`, `originaleEstRemplacee`) : des nombres, des booléens et un
    // choix entre deux mots (« zero », « ecarter »). Aucun texte libre.
    pointsAnalytiques: V, ponderationCouverte: V, travailEnCours: V, verrouAReprendre: V,
    reconcilieParDoublon: V, sansGrille: V, sortCopieNonRecevable: V,
    // 1er janv. 2027 (audit des calculs, accord de Grégoire à 13 h 00). Le jugement d'un résultat sans grille en
    // spécifications (tableau de notation, 9 nov. 2026 : `sansGrille` et `acceptable`, un booléen). `sansGrille` partait
    // seul : relu du fichier, un groupe noté au tableau n'avait aucune production acceptable, donc aucune note
    // (90 et 75 dans l'application, mesuré). Une copie non recevable part sans lui (`_preparerEvaluations`).
    acceptable: V
});

var FICHE_PRESENCE = OBJET({
    date: V, da: DA, statut: V, heures: V, duree: V, periodesPresentes: V,
    justifie: V, facultatif: V, coursId: V, interventionId: V, notes: V
});

var FICHE_INTERVENTION = OBJET({
    id: V, date: V, heure: V, type: V, niveauRai: V, titre: V, description: V,
    etudiants: DAS, analyse: V, observations: V, notesIndividuelles: PAR_DA(V),
    statut: V, groupeCoursId: GC, dateCreation: V, dateModification: V,
    objectifVise: V, criteresCibles: V, objectifsCibles: V,
    snapshotAvant: PAR_DA(V), snapshotApres: PAR_DA(V)
});

var FICHE_INSCRIPTION = OBJET({
    id: V, type: V, da: DA, ensembleId: ENSEMBLE, cibleId: V, cibleNom: V, niveau: V, echelleId: V,
    date: V, horodatage: V, productionId: V, origine: V, noteBreve: V, criteres: V, tampons: V,
    annule: V, inscriptionId: V, raison: V
});

// Une capture hebdomadaire : la ligne d'un·e élève porte son nom en clair (`nom`), qui ne part pas.
var CAPTURES = OBJET({
    hebdomadaires: LISTE(OBJET({
        id: V, dateSeance: V, numeroSemaine: V, numSemaine: V, dateDebut: V, dateFin: V, timestamp: V,
        groupe: V,
        etudiants: LISTE(OBJET({
            da: DA, A: V, A_cumulatif: V, A_ponctuel: V, C: V, P: V, E: V, pattern: V, rai: V
        }), true)
    })),
    interventions: LISTE(OBJET({
        id: V, date: V, type: V, titre: V, etudiantsDA: DAS, avant: PAR_DA(V), apres: PAR_DA(V)
    })),
    metadata: V
});

var FICHE_GROUPE_COURS = OBJET({
    id: GC, coursId: V, groupeNum: GROUPE, pratiqueId: V, actif: V, trimestreId: V, dateCreation: V
});

var FICHE_PRODUCTION = OBJET({
    id: V, titre: V, description: V, type: V, numero: V, code: V, categorie: V, ponderation: V,
    objectif: V, tache: V, detailTache: V, activiteApprentissage: V,
    grilleId: V, echelleId: V, cartoucheId: V, regles: V, modeCalcul: V,
    dateEcheance: V, coursId: V, ciblesRenseignees: V, verrouille: V, dansBibliotheque: V,
    diagnostique: V, ordreBlocs: V, titresBlocs: V, champsPersonnalises: V
});

var FICHE_GRILLE = OBJET({
    id: V, nom: V, description: V, criteres: V, type: V, baseSur: V, pratiquesCompatibles: V,
    dateCreation: V, dateModification: V, dansBibliotheque: V, verrouille: V, estDemo: V
});
var FICHE_ECHELLE = OBJET({
    id: V, nom: V, description: V, niveaux: V, config: V, seuilSuffisance: V, seuilMaitrise: V,
    dateCreation: V, dateModification: V, dansBibliotheque: V, verrouille: V, estDemo: V
});
var FICHE_PRATIQUE = OBJET({
    id: V, nom: V, description: V, type: V, auteur: AUTEUR, calcul_note: V, jetons: V, echelle: V,
    configuration: V, dateCreation: V, dateModification: V, dansBibliotheque: V,
    // 28 déc. 2026 (décision de Grégoire, 11 h 43) : les réglages que le moteur lit quand ils existent
    // (`construireConfigComplete`, `_champEcrit`, pratique-registre.js). Chaque chaîne y passe par l'examen des textes,
    // comme toute valeur permise : un nom connu y est remplacé, un passage douteux va à la relecture.
    config: V, reglesSpeciales: V, structure_evaluations: V, systeme_reprises: V, gestion_criteres: V,
    seuils: V, portfolio: V, objectifs: V, variante: V, nbEvaluationsPrevues: V
});
var FICHE_CARTOUCHE = OBJET({
    id: V, grilleId: V, nom: V, contexte: V, criteres: V, niveaux: V, commentaires: V,
    pratiquesCompatibles: V, verrouille: V, dansBibliotheque: V
});
// 24 déc. 2026 (principe de Grégoire : le fichier est la mémoire de la pratique) — la fiche du cours est une
// description ministérielle : ses champs seulement. Un champ d'avant (enseignant·e, session, horaire) ne part pas.
var FICHE_COURS = OBJET({
    id: V, nature: V, typeService: V, codeCours: V, nomCours: V, discipline: V, numeroCompetence: V,
    competence: V, elementsCompetence: V, heuresContact: V, ponderation: V, devisCode: V
});
// La palette de tampons et la liste des codes, AU COMPLET (un tampon ou un code jamais posé y est aussi).
var FICHE_TAMPON = OBJET({ id: V, nom: V, phrase: V, categorie: V });
var FICHE_CODE = OBJET({ id: V, numero: V, nom: V, retroaction: V });
var FICHE_ENSEMBLE_CIBLES = OBJET({
    id: V, coursId: V, nom: V, cibles: V, dateCreation: V, dateModification: V
});

/**
 * Les clés du trimestre qui partent, par leur nom SANS le préfixe du trimestre.
 * `prefixe: true` : une famille composée (`snapshots_<groupe-cours>`) ; le suffixe est un groupe-cours, remplacé.
 */
var CLES = [
    { nom: 'groupeEtudiants', schema: LISTE(FICHE_ELEVE, true) },
    { nom: 'groupesCours', schema: LISTE(FICHE_GROUPE_COURS) },
    { nom: 'evaluationsSauvegardees', schema: LISTE(FICHE_EVALUATION, true) },
    { nom: 'presences', schema: LISTE(FICHE_PRESENCE, true) },
    { nom: 'interventions', schema: LISTE(FICHE_INTERVENTION) },
    { nom: 'inscriptionsCibles', schema: LISTE(FICHE_INSCRIPTION, true) },
    { nom: 'chronoEvaluations', schema: LISTE(OBJET({ etudiantDA: DA, productionId: V, productionNom: V, activite: V, dureeMs: V, date: V, groupeCoursId: GC }), true) },
    { nom: 'indicesCP', schema: PAR_DA(V), restes: ['dateCalcul'] },
    { nom: 'indicesPatternsRaI', schema: PAR_DA(V), restes: ['dateCalcul'] },
    { nom: 'indicesAssiduite', schema: OBJET({ sommatif: PAR_DA(V), formatif: PAR_DA(V), dateCalcul: V }) },
    { nom: 'portfoliosEleves', schema: PAR_DA(V) },
    { nom: 'notesRapport', schema: PAR_DA(V) },
    { nom: 'notesRetenues', schema: PAR_DA(OBJET({ note: V, calculeeAuMoment: V, date: V })) },
    // 24 déc. 2026 : la note finale de chaque élève, inscrite à « Clore » (`retenue` : fixée par l'enseignant·e, pas la calculée).
    { nom: 'notesLivrees', schema: PAR_DA(OBJET({ note: V, retenue: V })) },
    // 25 déc. 2026 : les notes changées par une correction de Luciole (js/notes-changees.js) ; des nombres, un id de pratique, une version.
    { nom: 'notesChangees', schema: PAR_DA(OBJET({ avant: V, maintenant: V, pratique: V, correction: V, date: V, vu: V, gardee: V })) },
    { nom: 'objectifsAssignes', schema: PAR_DA(V) },
    { nom: 'jugementsDenotation', schema: { type: 'parPratique', de: PAR_DA(V) } },
    { nom: 'jugementsDenotation_gc_', prefixe: true, schema: { type: 'parPratique', de: PAR_DA(V) } },
    { nom: 'jugementsDenotation_c_', prefixe: true, suffixeTelQuel: true, schema: { type: 'parPratique', de: PAR_DA(V) } },
    { nom: 'snapshots_', prefixe: true, schema: CAPTURES },
    // Les annotations : une forme à elles (`_annotations`) : le texte tapé, les tampons et les codes avec leurs mots.
    { nom: 'annotationsTravaux', special: 'annotations' },
    // Le cours et la pratique : aucun élève.
    { nom: 'productions', schema: LISTE(FICHE_PRODUCTION) },
    { nom: 'modalitesEvaluation', schema: V },
    { nom: 'ensemblesCibles', schema: LISTE(FICHE_ENSEMBLE_CIBLES) },
    // 28 déc. 2026 (décision de Grégoire, 11 h 42) : la carte d'alignement part. Ses cartes et leur index seulement :
    // la fiche de licence (`metadata_cc` : auteur, courriel, site) ne part pas. Titres et descriptions des blocs passent
    // par l'examen des textes, comme le texte d'une annotation.
    { nom: 'planification_mindmap', schema: OBJET({ index: V, cartes: V }) },
    { nom: 'objectifs', schema: V },
    { nom: 'grilleDepistage', schema: V },
    { nom: 'noteDePassage', schema: V },
    { nom: 'cadreCalendrier', schema: V },
    { nom: 'journeesSansCours', schema: V },
    { nom: 'dureePeriode', schema: V },
    { nom: 'questionnaireBilan', schema: V },
    { nom: 'resultatsBilan', schema: V },
    { nom: 'parcoursBilan', schema: V },
    { nom: 'autoreflexionBilan', schema: V },
    // Portrait de fin de trimestre, lot 2 (24 déc. 2026) : l'appréciation de l'enseignement d'un groupe-cours (des comptes
    // par question et les commentaires gardés à la relecture ; aucun DA, aucun numéro de bulletin). Ses textes passent par le
    // nettoyage des noms. Le nom du fichier importé (`source`) et les choix de l'écran d'import (`forme`) ne partent pas.
    { nom: 'appreciationEnseignement_gc_', prefixe: true, tiers: true, schema: OBJET({
        version: V, groupeCoursId: GC, dateImport: V, nbBulletins: V, nbBulletinsSansAvis: V, echelle: V, sections: V, commentaires: V
    }) },
    // « Ce que je retiens de ce groupe » : quelques lignes de l'enseignant·e, par groupe-cours. Texte nettoyé.
    { nom: 'portraitGroupe_gc_', prefixe: true, tiers: true, schema: OBJET({ version: V, retenu: V, dateModification: V }) }
];

/** Les clés qu'on sait nommer et qu'on laisse EXPRÈS (le rapport dit pourquoi) ; toute autre clé est « inconnue ». */
var CLES_LAISSEES = {
    fichiersTravaux: 'les fiches des copies portent des noms de fichiers ; les copies ne partent pas',
    corbeilleFichiers: 'les copies ne partent pas',
    fichiersModelisation: 'les documents du tableau blanc portent des noms de fichiers ; ils ne partent pas',
    // Tableau blanc, lot B (28 déc. 2026) : ni le nom d'un tableau, ni ce qu'on y a écrit à la main ne peuvent être
    // relus par une machine pour en retirer un nom d'élève. Rien ne part ; le contenu : voir PREFIXES_LAISSES.
    tableauxBlancs: 'les tableaux du tableau blanc portent des noms et de l\'écriture à la main ; ils ne partent pas',
    // Lot C (28 déc. 2026) : une photo ou une page de document peut montrer un nom, un visage, une copie. Aucune ne part.
    imagesTableauBlanc: 'les images posées sur les tableaux du tableau blanc ne partent pas',
    // Lot C2 (28 déc. 2026) : la bibliothèque de tableaux modèles. Mêmes raisons : rien ne part, ni nom, ni image.
    bibliothequeTableaux: 'les tableaux modèles portent des noms et de l\'écriture à la main ; ils ne partent pas',
    imagesTableauxBibliotheque: 'les images des tableaux modèles ne partent pas',
    // Lot E2-a (31 déc. 2026) : les signes de l'enseignant·e. Un signe porte un nom et peut porter du texte et de
    // l'écriture à la main, qu'aucune machine ne relit pour en retirer un nom d'élève. Rien ne part.
    signesTableauBlanc: 'les signes du tableau blanc portent des noms, du texte et de l\'écriture à la main ; ils ne partent pas',
    signesReglages: 'le rangement de la palette de signes porte des noms de catégories ; il ne part pas',
    signesAtelier: 'la surface de l\'atelier de signes porte du texte et de l\'écriture à la main ; elle ne part pas',
    confidentielEtudiants: 'les informations confidentielles ne partent pas',
    resultatsUlterieurs: 'les résultats ultérieurs ne partent pas (#1074)',
    elevesDesinscrits: 'la trace des élèves supprimés ne part pas',
    etudiantsSuivis: 'forme d\'avant le rangement par groupe-cours',
    snapshots: 'forme d\'avant le rangement par groupe-cours',
    horaires: 'les horaires portent des locaux',
    horaireHebdo: 'les horaires portent des locaux',
    seancesHoraire: 'les horaires portent des locaux',
    horaireSelectionne: 'les horaires portent des locaux',
    calendrierComplet: 'se recalcule du cadre du calendrier',
    seances: 'la planification des séances ne part pas dans cette version',
    seancesCompletes: 'la planification des séances ne part pas dans cette version',
    planification_seances: 'la planification des séances ne part pas dans cette version',
    productionsPedagogiques: 'clé en extinction',
    collectionsProjection: 'réglages d\'écran',
    preferencesUtilisateur: 'réglages d\'écran',
    preferencesRapport: 'réglages d\'écran',
    ressourcesSupprimeesTrimestre: 'état du matériel de départ',
    indicesEvaluation: 'clé sans écrivain',
    evenementsPrevus: 'forme d\'avant la fusion des journées sans cours',
    evenementsImprevus: 'forme d\'avant la fusion des journées sans cours',
    // Les bibliothèques partent dans `bibliotheques`, pas dans le groupe (comme tout codex data).
    grillesTemplates: null, echellesTemplates: null, pratiquesConfigurables: null, productionsTemplates: null,
    // Globales d'une archive : elles servent à connaître les noms à remplacer, elles ne partent pas.
    listeCours: 'clé globale : le nom de l\'enseignant·e',
    cours: null,   // 24 déc. 2026 : les fiches des cours de ces groupes partent dans `bibliotheques.cours`
    enseignants: 'clé globale : les collègues',
    profilEnseignant: 'clé globale : le profil de l\'enseignant·e',
    trimestres: 'clé globale',
    infoCours: 'clé globale',
    modalitesEvaluationGlobale: null,
    dossiersService: 'les dossiers des services d\'aide ne partent pas (#1341)'
};
var PREFIXES_LAISSES = {
    datesVerrouillees: 'état de la saisie des présences',
    etudiantsSuivis_gc_: 'état d\'écran (les élèves épinglés au suivi du groupe)',
    migration: 'témoin de migration',
    jetonsEtudiants: 'stock sans lecteur (#1043)',
    tableauBlanc_: 'le contenu d\'un tableau du tableau blanc (écriture à la main) ne part pas',
    bibliothequeTableau_: 'le contenu d\'un tableau modèle (écriture à la main) ne part pas'
};

/* ===============================
   LE HASARD
   =============================== */

/** Un entier au hasard dans [0, n[, sans biais (rejet). `source(n)` : un tirage injecté par un banc. */
function _tirer(n, source) {
    if (typeof source === 'function') return source(n);
    var limite = Math.floor(0x100000000 / n) * n;
    var t = new Uint32Array(1);
    do { crypto.getRandomValues(t); } while (t[0] >= limite);
    return t[0] % n;
}

function _melanger(liste, source) {
    var copie = liste.slice();
    for (var i = copie.length - 1; i > 0; i--) {
        var j = _tirer(i + 1, source);
        var t = copie[i]; copie[i] = copie[j]; copie[j] = t;
    }
    return copie;
}

// Des lettres seulement (ni I ni O) : un identifiant ne ressemble jamais à un DA.
var ALPHABET_ID = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
function _identifiantAuHasard(prefixe, pris, source) {
    for (;;) {
        var id = prefixe;
        for (var i = 0; i < 8; i++) id += ALPHABET_ID.charAt(_tirer(ALPHABET_ID.length, source));
        if (!pris[id]) { pris[id] = true; return id; }
    }
}

/* ===============================
   LES TEXTES
   =============================== */

/** Minuscules sans accents, MÊME LONGUEUR que l'entrée (un indice du texte normalisé vaut pour le texte). */
function _normaliser(texte) {
    var sortie = '';
    for (var i = 0; i < texte.length; i++) {
        var c = texte.charAt(i);
        var base = c.normalize('NFD').charAt(0).toLowerCase();
        sortie += (base.length === 1) ? base : c;
    }
    return sortie;
}

var LETTRE_OU_CHIFFRE = /[\p{L}\p{N}_]/u;
function _frontiere(texte, debut, fin) {
    var avant = debut > 0 ? texte.charAt(debut - 1) : '';
    var apres = fin < texte.length ? texte.charAt(fin) : '';
    return !(avant && LETTRE_OU_CHIFFRE.test(avant)) && !(apres && LETTRE_OU_CHIFFRE.test(apres));
}

function _estMajuscule(c) {
    return !!c && c !== c.toLowerCase();
}

var PARTICULES = { de: 1, du: 1, des: 1, la: 1, le: 1, les: 1, van: 1, von: 1, der: 1, den: 1, st: 1, ste: 1, et: 1, el: 1, al: 1, di: 1, da: 1 };

/**
 * Les mots à chercher pour une personne : le nom complet dans les deux ordres, le prénom, le nom, et
 * chaque partie d'un nom composé (« Marie-Ève », « Tremblay Gagnon ») d'au moins trois lettres.
 */
function _termesDePersonne(prenom, nom) {
    var termes = {};
    var p = String(prenom || '').trim();
    var n = String(nom || '').trim();
    function ajouter(t) {
        var norme = _normaliser(String(t || '').trim().replace(/\s+/g, ' '));
        if (norme.length >= 2 && !PARTICULES[norme]) termes[norme] = true;
    }
    if (p && n) { ajouter(p + ' ' + n); ajouter(n + ' ' + p); ajouter(n + ', ' + p); }
    ajouter(p); ajouter(n);
    [p, n].forEach(function(entier) {
        entier.split(/[\s\-'’]+/).forEach(function(partie) { if (partie.length >= 3) ajouter(partie); });
    });
    return Object.keys(termes);
}

var MOTIFS_MASQUES = [
    { re: /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, masque: 'courriel' },
    // `horsSurPlace` : ce masque ne vaut que pour le fichier (voir `construireSurPlace`).
    { re: /(?:https?:\/\/|www\.)[^\s<>"')\]]+/g, masque: 'lien', horsSurPlace: true },
    { re: /(?<![\p{L}\p{N}_-])\(?\d{3}\)?[ .-]\d{3}[ .-]\d{4}(?![\p{L}\p{N}_-])/gu, masque: 'numero' },
    { re: /(?<![\p{L}\p{N}_-])\d{7}(?![\p{L}\p{N}_-])/gu, masque: 'numero', horsSurPlace: true }
];
// Un mot à majuscule après une salutation ou une civilité : peut-être quelqu'un que les listes ne connaissent pas.
var SALUTATION = /(?:^|[^\p{L}])(?:Bonjour|Bonsoir|Salut|All[oô]|Cher|Chère|Bravo|Merci|Félicitations|Monsieur|Madame|M\.|Mme|Mlle)[ \u00A0]+(\p{Lu}[\p{L}'’-]+)/gu;

/** Une trouvaille tient si elle ne chevauche aucune autre : la première posée gagne (DA, puis masques, puis noms). */
function _poser(trouvailles, t) {
    if (t.fin <= t.debut) return;
    if (trouvailles.some(function(x) { return t.debut < x.fin && t.fin > x.debut; })) return;
    trouvailles.push(t);
}

/** 1. Les DA connus, où qu'ils soient (un identifiant composé compris) : jamais collés à un autre chiffre ou une lettre. */
function _chercherDA(texte, ctx, trouvailles) {
    var s = ctx.secret;
    if (!s.reDA) return;
    s.reDA.lastIndex = 0;
    var m;
    while ((m = s.reDA.exec(texte)) !== null) {
        var eleve = s.parDA[m[0]];
        _poser(trouvailles, { debut: m.index, fin: m.index + m[0].length, type: 'da', remplace: eleve ? eleve.id : MASQUES.numero });
    }
}

/** 2. Courriels, liens, téléphones, nombres isolés de sept chiffres. */
function _chercherMasques(texte, trouvailles, ctx) {
    MOTIFS_MASQUES.forEach(function(motif) {
        if (motif.horsSurPlace && ctx && ctx.surPlace) return;
        motif.re.lastIndex = 0;
        var m;
        while ((m = motif.re.exec(texte)) !== null) {
            _poser(trouvailles, { debut: m.index, fin: m.index + m[0].length, type: 'masque', masque: motif.masque, remplace: MASQUES[motif.masque] });
        }
    });
}

/** Les endroits où un terme (déjà normalisé) est écrit en mot entier dans le texte. */
function _positionsDuTerme(texte, norme, terme) {
    var positions = [];
    var depuis = 0;
    for (;;) {
        var pos = norme.indexOf(terme, depuis);
        if (pos === -1) return positions;
        depuis = pos + 1;
        if (_frontiere(texte, pos, pos + terme.length)) positions.push(pos);
    }
}

/** 3. Les noms connus, les plus longs d'abord, sans tenir compte des accents ni de la casse. */
function _chercherNoms(texte, ctx, daDeLaFiche, trouvailles) {
    var termes = ctx.secret.termes;
    var norme = null;
    for (var i = 0; i < termes.length; i++) {
        var terme = termes[i];
        if (terme.norme.length > texte.length) continue;
        if (norme === null) norme = _normaliser(texte);
        _positionsDuTerme(texte, norme, terme.norme).forEach(function(pos) {
            var majuscule = _estMajuscule(texte.charAt(pos));
            // Un nom court écrit en minuscules (« roy », « marc ») : un mot, pas une personne.
            if (!majuscule && terme.norme.length < 4) return;
            _poser(trouvailles, {
                debut: pos, fin: pos + terme.norme.length, type: 'nom', terme: terme.norme, casse: majuscule ? 'maj' : 'min',
                remplace: _remplacementDuTerme(terme, ctx, daDeLaFiche)
            });
        });
    }
}

/** 4. Un mot à majuscule après une salutation, que rien n'a reconnu. */
function _chercherSalutations(texte, trouvailles) {
    SALUTATION.lastIndex = 0;
    var m;
    while ((m = SALUTATION.exec(texte)) !== null) {
        var debut = m.index + m[0].length - m[1].length;
        _poser(trouvailles, { debut: debut, fin: debut + m[1].length, type: 'inconnu', casse: 'maj', remplace: null });
    }
}

/**
 * 5. (25 déc. 2026, décision de Grégoire, 12 h 23) — une suite « Prénom Nom » que rien n'a reconnue : peut-être un
 * TIERS (ni élève du trimestre, ni enseignant·e), que les listes ne peuvent pas connaître. Cherchée seulement dans les
 * textes d'une règle marquée `tiers` (les commentaires d'élèves de l'appréciation, « Ce que je retiens de ce groupe ») :
 * ce sont des textes où n'importe qui peut être nommé. Laissée telle quelle par défaut et PROPOSÉE à la relecture :
 * un auteur ou un personnage (« Gabrielle Roy ») y ressemble, c'est à la personne de trancher.
 * Le mot d'une salutation en tête (« Merci Zacharie Ouellet ») n'en fait pas partie.
 */
var SUITE_DE_NOMS = /\p{Lu}[\p{L}'’-]*(?:[ \u00A0]+\p{Lu}[\p{L}'’-]*)+/gu;
var MOT_DE_SALUTATION = /^(?:Bonjour|Bonsoir|Salut|All[oô]|Cher|Chère|Bravo|Merci|Félicitations|Monsieur|Madame|M\.|Mme|Mlle)$/u;

function _chercherTiers(texte, trouvailles) {
    SUITE_DE_NOMS.lastIndex = 0;
    var m;
    while ((m = SUITE_DE_NOMS.exec(texte)) !== null) {
        var debut = m.index;
        // Une lettre juste avant : le milieu d'un mot (« McDonald »), pas un début de nom.
        if (debut > 0 && /\p{L}/u.test(texte.charAt(debut - 1))) continue;
        var premier = m[0].split(/[ \u00A0]+/)[0];
        if (MOT_DE_SALUTATION.test(premier)) {
            debut += m[0].indexOf(premier) + premier.length;
            while (/[ \u00A0]/.test(texte.charAt(debut))) debut++;
        }
        var suite = texte.substring(debut, m.index + m[0].length);
        if (!/[ \u00A0]/.test(suite)) continue;   // un seul mot reste : la salutation s'en charge
        _poser(trouvailles, { debut: debut, fin: m.index + m[0].length, type: 'tiers', casse: 'maj', remplace: null });
    }
}

function _memeNomQuiSeSuit(a, b, entre) {
    return a.type === 'nom' && b.type === 'nom' && a.casse === 'maj' && b.casse === 'maj' &&
        a.remplace === b.remplace && /^[\s\-,'’]*$/.test(entre);
}

/** Deux parties d'un même nom qui se suivent (« Rose Latulipe » pour « Rose Latulipe-Gagnon ») : un seul remplacement. */
function _fusionnerLesParties(texte, trouvailles) {
    for (var j = trouvailles.length - 1; j > 0; j--) {
        var a = trouvailles[j - 1];
        var b = trouvailles[j];
        if (!_memeNomQuiSeSuit(a, b, texte.substring(a.fin, b.debut))) continue;
        a.fin = b.fin;
        a.termes = (a.termes || [a.terme]).concat(b.termes || [b.terme]);
        trouvailles.splice(j, 1);
    }
}

/**
 * Examine un texte. Rend null s'il n'y a rien à y faire ; sinon ses morceaux : des bouts de texte gardés tels
 * quels (chaînes) et des TROUVAILLES { original, remplace, type, terme, casse }.
 */
function _examinerTexte(texte, ctx, daDeLaFiche, tiers) {
    var trouvailles = [];
    _chercherDA(texte, ctx, trouvailles);
    _chercherMasques(texte, trouvailles, ctx);
    _chercherNoms(texte, ctx, daDeLaFiche, trouvailles);
    // Les tiers AVANT les salutations : « Merci Zacharie Ouellet » se relit en entier, pas « Zacharie » seul.
    if (tiers) _chercherTiers(texte, trouvailles);
    _chercherSalutations(texte, trouvailles);
    if (trouvailles.length === 0) return null;
    trouvailles.sort(function(a, b) { return a.debut - b.debut; });
    _fusionnerLesParties(texte, trouvailles);

    var morceaux = [];
    var curseur = 0;
    trouvailles.forEach(function(t) {
        if (t.debut > curseur) morceaux.push(texte.substring(curseur, t.debut));
        t.original = texte.substring(t.debut, t.fin);
        morceaux.push(t);
        curseur = t.fin;
    });
    if (curseur < texte.length) morceaux.push(texte.substring(curseur));
    return morceaux;
}

function _remplacementDuTerme(terme, ctx, daDeLaFiche) {
    if (terme.type === 'enseignant') return ctx.pseudonyme;
    if (terme.type === 'collegue') return MASQUES.collegue;
    if (terme.type === 'etablissement') return MASQUES.etablissement;
    if (terme.type === 'autre-eleve') return MASQUES.eleve;
    // Un prénom porté par deux élèves : celui de la fiche s'il en est, sinon on ne choisit pas.
    var das = terme.das;
    var da = (daDeLaFiche && das.indexOf(daDeLaFiche) !== -1) ? daDeLaFiche : (das.length === 1 ? das[0] : null);
    return da ? ctx.secret.parDA[da].surnom : MASQUES.eleve;
}

/** Le choix par défaut d'une trouvaille : 'remplace', ou 'original' (un mot laissé tel quel, à relire). */
function _choixParDefaut(t) {
    if (t.type === 'da' || t.type === 'masque') return 'remplace';
    if (t.type === 'inconnu' || t.type === 'tiers') return 'original';
    return t.casse === 'maj' ? 'remplace' : 'original';
}

function _rendreTexte(morceaux) {
    return morceaux.map(function(m) {
        if (typeof m === 'string') return m;
        var choix = m.choix || _choixParDefaut(m);
        if (choix === 'original') return m.original;
        if (choix === 'masque' || m.remplace === null || m.remplace === undefined) return MASQUES.retire;
        return m.remplace;
    }).join('');
}

/* ===============================
   LE NETTOYAGE D'UNE VALEUR
   =============================== */

/** Nettoie une chaîne et l'inscrit au registre des textes si elle porte une trouvaille de nom. */
function _nettoyerChaine(texte, ctx, lieu, parent, cleParent) {
    var morceaux = _examinerTexte(texte, ctx, lieu.da, ctx.tiers === true);
    if (!morceaux) return texte;
    var aRelire = false;
    morceaux.forEach(function(m) {
        if (typeof m === 'string') return;
        if (m.type === 'da') ctx.rapport.comptes.dasRemplaces++;
        else if (m.type === 'masque') ctx.rapport.comptes.masques[m.masque]++;
        else aRelire = true;
    });
    if (aRelire) ctx.textes.push({ parent: parent, cle: cleParent, morceaux: morceaux, chemin: lieu.chemin, dossier: lieu.dossier, original: texte, da: lieu.da || null });
    return _rendreTexte(morceaux);
}

/*
 * UN TEXTE ÉCRIT POUR TOUT UN SOUS-GROUPE (26 déc. 2026, décision de Grégoire sur le point 19 du lot B des suivis :
 * « il faut trouver une solution à la perte de données »). Il part dans le fichier, sous deux protections :
 *   1. les noms connus y sont remplacés comme partout ;
 *   2. il passe D'OFFICE à la relecture, EN ENTIER (gardé par défaut, retirable), et chaque mot à majuscule en cours de
 *      phrase y est proposé comme un nom possible (gardé par défaut, retirable).
 * LIMITE DITE : le nom d'une personne que les listes ne connaissent plus n'est pas repéré par la machine s'il ouvre
 * une phrase ; c'est la relecture du texte entier qui l'attrape.
 */
var MOT_A_MAJUSCULE = /\p{Lu}\p{Ll}[\p{L}'’-]*/gu;
var FIN_DE_PHRASE = /(?:^|[.!?…:;»«"“”(\n\r])[\s\u00A0–—-]*$/u;

/** Coupe un bout de texte gardé tel quel autour de ses mots à majuscule en cours de phrase. `avant` : ce qui précède. */
function _proposerLesMajuscules(bout, avant) {
    var sortie = [];
    var curseur = 0;
    var m;
    MOT_A_MAJUSCULE.lastIndex = 0;
    while ((m = MOT_A_MAJUSCULE.exec(bout)) !== null) {
        var precede = avant + bout.substring(0, m.index);
        if (m[0].length < 3 || FIN_DE_PHRASE.test(precede) || /\p{L}$/u.test(precede)) continue;
        if (m.index > curseur) sortie.push(bout.substring(curseur, m.index));
        sortie.push({ type: 'inconnu', casse: 'maj', remplace: null, original: m[0] });
        curseur = m.index + m[0].length;
    }
    if (curseur < bout.length) sortie.push(bout.substring(curseur));
    return sortie;
}

function _nettoyerTexteDeGroupe(texte, ctx, lieu, parent, cleParent) {
    if (typeof texte !== 'string') return ECARTE;
    if (texte.trim() === '') return texte;
    var morceaux = [];
    var avant = '';
    (_examinerTexte(texte, ctx, lieu.da) || [texte]).forEach(function(m) {
        if (typeof m !== 'string') {
            if (m.type === 'da') ctx.rapport.comptes.dasRemplaces++;
            else if (m.type === 'masque') ctx.rapport.comptes.masques[m.masque]++;
            morceaux.push(m);
            avant += m.original;
            return;
        }
        _proposerLesMajuscules(m, avant).forEach(function(x) { morceaux.push(x); });
        avant += m;
    });
    ctx.textes.push({ parent: parent, cle: cleParent, morceaux: morceaux, chemin: lieu.chemin, dossier: lieu.dossier, original: texte, groupe: true });
    return _rendreTexte(morceaux);
}

/** Une clé d'objet : seul le DA y est cherché (une clé n'est pas un texte libre). */
function _nettoyerCle(cleObjet, ctx) {
    var s = ctx.secret;
    if (s.parDA[cleObjet]) { ctx.rapport.comptes.dasRemplaces++; return s.parDA[cleObjet].id; }
    if (!s.reDA) return cleObjet;
    s.reDA.lastIndex = 0;
    return cleObjet.replace(s.reDA, function(da) {
        ctx.rapport.comptes.dasRemplaces++;
        return s.parDA[da] ? s.parDA[da].id : MASQUES.numero;
    });
}

/** Une valeur permise, de forme libre : chaque chaîne est examinée, chaque clé d'objet aussi. */
function _nettoyerValeur(valeur, ctx, lieu, parent, cleParent) {
    if (valeur === null || valeur === undefined) return valeur;
    if (typeof valeur === 'string') return _nettoyerChaine(valeur, ctx, lieu, parent, cleParent);
    if (typeof valeur === 'boolean') return valeur;
    if (typeof valeur === 'number') {
        // Un DA rangé comme un nombre (une liste d'élèves dans une valeur de forme libre).
        var eleve = ctx.secret.parDA[String(valeur)];
        if (eleve) { ctx.rapport.comptes.dasRemplaces++; return eleve.id; }
        return ctx.secret.das.indexOf(String(valeur)) !== -1 ? MASQUES.numero : valeur;
    }
    if (Array.isArray(valeur)) {
        var liste = [];
        valeur.forEach(function(v, i) { liste[i] = _nettoyerValeur(v, ctx, lieu, liste, i); });
        return liste;
    }
    if (typeof valeur === 'object') {
        var objet = {};
        Object.keys(valeur).forEach(function(k) {
            var cleNette = _nettoyerCle(k, ctx);
            objet[cleNette] = _nettoyerValeur(valeur[k], ctx, lieu, objet, cleNette);
        });
        return objet;
    }
    return undefined;   // une fonction, un symbole : rien qui se sérialise
}

var ECARTE = {};   // la marque d'une fiche qui ne part pas (DA inconnu)
var PREFIXE_ENSEMBLE_CRITERES = 'criteres:';   // celui de js/pratiques/inscriptions-cibles.js (`ENSEMBLE_CRITERES`)

function _rang(ctx, da) {
    var e = ctx.secret.parDA[String(da)];
    return e ? e.rang : Number.MAX_SAFE_INTEGER;
}

/** Le DA de la fiche : `undefined` si son schéma n'en prévoit pas, '' si la fiche devrait en porter un et n'en porte pas. */
function _daDeLaFiche(fiche, champs) {
    var nom = Object.keys(champs).filter(function(k) { return champs[k] === DA; })[0];
    if (!nom) return undefined;
    if (fiche[nom] === undefined || fiche[nom] === null) return '';
    return String(fiche[nom]).trim();
}

/** Les fiches d'une liste par élève, rangées dans l'ordre tiré. Tri stable : l'ordre d'origine tient entre les fiches d'un·e même élève. */
function _rangerParEleve(fiches, schemaFiche, ctx) {
    if (schemaFiche.type !== 'objet') return fiches;
    var champDA = Object.keys(schemaFiche.champs).filter(function(k) { return schemaFiche.champs[k] === DA; })[0];
    if (!champDA) return fiches;
    var s = ctx.secret;
    var rangDeLId = {};
    Object.keys(s.parDA).forEach(function(da) { rangDeLId[s.parDA[da].id] = s.parDA[da].rang; });
    return fiches.map(function(f, i) { return { f: f, i: i }; })
        .sort(function(a, b) { return (rangDeLId[a.f[champDA]] - rangDeLId[b.f[champDA]]) || (a.i - b.i); })
        .map(function(x) { return x.f; });
}

function _estUnObjet(valeur) {
    return !!valeur && typeof valeur === 'object' && !Array.isArray(valeur);
}

/** Un traitement par type de nœud : (schema, valeur, ctx, lieu, parent, cleParent) → la valeur qui part, ou ECARTE. */
var TRAITEMENTS = {
    valeur: function(schema, valeur, ctx, lieu, parent, cleParent) {
        return _nettoyerValeur(valeur, ctx, lieu, parent, cleParent);
    },
    'texte-de-groupe': function(schema, valeur, ctx, lieu, parent, cleParent) {
        return _nettoyerTexteDeGroupe(valeur, ctx, lieu, parent, cleParent);
    },
    da: function(schema, valeur, ctx) {
        var brut = (valeur === null || valeur === undefined) ? '' : valeur;
        var e = ctx.secret.parDA[String(brut).trim()];
        return e ? e.id : ECARTE;
    },
    das: function(schema, valeur, ctx) {
        if (!Array.isArray(valeur)) return [];
        return valeur.map(function(da) { return ctx.secret.parDA[String(da).trim()]; })
            .filter(Boolean)
            .sort(function(a, b) { return a.rang - b.rang; })
            .map(function(e) { return e.id; });
    },
    parDA: function(schema, valeur, ctx, lieu) {
        var s = ctx.secret;
        var sortie = {};
        if (!_estUnObjet(valeur)) return sortie;
        var restes = schema.restes || [];
        Object.keys(valeur)
            .filter(function(da) {
                if (s.parDA[da.trim()]) return true;
                if (restes.indexOf(da) === -1) ctx.rapport.comptes.fichesSansEleve++;
                return false;
            })
            .sort(function(a, b) { return _rang(ctx, a.trim()) - _rang(ctx, b.trim()); })
            .forEach(function(da) {
                var e = s.parDA[da.trim()];
                var ici = { chemin: lieu.chemin, dossier: lieu.dossier, da: da.trim() };
                var v = _appliquer(schema.de, valeur[da], ctx, ici, sortie, e.id);
                if (v !== ECARTE) sortie[e.id] = v;
            });
        return sortie;
    },
    parPratique: function(schema, valeur, ctx, lieu) {
        var parPratique = {};
        if (!_estUnObjet(valeur)) return parPratique;
        Object.keys(valeur).forEach(function(pratiqueId) {
            var cleNette = _nettoyerCle(pratiqueId, ctx);
            parPratique[cleNette] = _appliquer(schema.de, valeur[pratiqueId], ctx, lieu, parPratique, cleNette);
        });
        return parPratique;
    },
    surnom: function(schema, valeur, ctx, lieu) {
        var eleve = lieu.da ? ctx.secret.parDA[lieu.da] : null;
        if (!eleve) return MASQUES.eleve;
        if (schema.part === 'animal') return eleve.animal;
        // La qualité porte le nombre : `prenom + ' ' + nom` redonne le surnom complet sur les écrans du Labo.
        return schema.part === 'qualite' ? eleve.qualite + ' ' + eleve.numero : eleve.surnom;
    },
    // Sur place (2 janv. 2027), le numéro du groupe et l'identifiant du groupe-cours RESTENT : l'horaire, les séances et
    // le groupe ouvert à l'écran en dépendent, et le trimestre garde de toute façon son nom dans l'application.
    groupe: function(schema, valeur, ctx, lieu, parent, cleParent) {
        return ctx.surPlace ? _nettoyerValeur(valeur, ctx, lieu, parent, cleParent) : _lettreDuGroupe(ctx, valeur);
    },
    gc: function(schema, valeur, ctx, lieu, parent, cleParent) {
        return ctx.surPlace ? _nettoyerValeur(valeur, ctx, lieu, parent, cleParent) : _idNeutreDuGroupeCours(ctx, valeur);
    },
    ensemble: function(schema, valeur, ctx, lieu, parent, cleParent) {
        if (!ctx.surPlace && typeof valeur === 'string' && valeur.indexOf(PREFIXE_ENSEMBLE_CRITERES) === 0) {
            return PREFIXE_ENSEMBLE_CRITERES + _idNeutreDuGroupeCours(ctx, valeur.substring(PREFIXE_ENSEMBLE_CRITERES.length));
        }
        return _nettoyerValeur(valeur, ctx, lieu, parent, cleParent);
    },
    auteur: function(schema, valeur, ctx, lieu, parent, cleParent) {
        return ctx.surPlace ? _nettoyerValeur(valeur, ctx, lieu, parent, cleParent) : ctx.pseudonyme;
    },
    liste: function(schema, valeur, ctx, lieu) {
        if (!Array.isArray(valeur)) return [];
        var fiches = [];
        valeur.forEach(function(fiche) {
            var v = _appliquer(schema.de, fiche, ctx, lieu, fiches, fiches.length);
            if (v === ECARTE) { ctx.rapport.comptes.fichesSansEleve++; return; }
            if (v !== undefined) fiches.push(v);
        });
        return schema.parEleve ? _rangerParEleve(fiches, schema.de, ctx) : fiches;
    },
    objet: function(schema, valeur, ctx, lieu) {
        if (!_estUnObjet(valeur)) return undefined;
        var da = _daDeLaFiche(valeur, schema.champs);
        var ici = lieu;
        if (da !== undefined) {
            if (!ctx.secret.parDA[da]) return ECARTE;
            ici = { chemin: lieu.chemin, dossier: lieu.dossier, da: da };
        }
        var fiche = {};
        Object.keys(valeur).forEach(function(champ) {
            var regle = schema.champs[champ];
            // Sur place, une fiche qui n'est celle d'AUCUN élève (un groupe-cours, une production, une grille) garde ses
            // autres champs, nettoyés comme toute valeur : l'application en dépend (l'horaire du groupe-cours, mesuré à
            // l'essai du 2 janv. 2027). La fiche d'un·e élève reste en liste blanche stricte.
            if (!regle && ctx.surPlace && da === undefined && !lieu.da) regle = V;
            if (!regle) { _noterChampEcarte(ctx, lieu.chemin + '.' + champ); return; }
            var v = _appliquer(regle, valeur[champ], ctx, { chemin: ici.chemin + '.' + champ, dossier: ici.dossier, da: ici.da }, fiche, champ);
            if (v !== ECARTE && v !== undefined) fiche[champ] = v;
        });
        _poserLesSurnoms(schema, fiche, ctx, ici);
        return fiche;
    }
};

/** Un champ calculé (le surnom) part même si la fiche d'origine ne le portait pas. */
function _poserLesSurnoms(schema, fiche, ctx, ici) {
    if (!ici.da) return;
    Object.keys(schema.champs).forEach(function(champ) {
        if (schema.champs[champ].type !== 'surnom' || fiche[champ] !== undefined) return;
        fiche[champ] = TRAITEMENTS.surnom(schema.champs[champ], null, ctx, ici);
    });
}

function _appliquer(schema, valeur, ctx, lieu, parent, cleParent) {
    var traitement = TRAITEMENTS[schema.type];
    if (!traitement) throw new Error('Schéma inconnu : ' + schema.type);
    return traitement(schema, valeur, ctx, lieu, parent, cleParent);
}

function _noterChampEcarte(ctx, chemin) {
    ctx.rapport._champs[chemin] = (ctx.rapport._champs[chemin] || 0) + 1;
}

function _normaliserGroupe(g) {
    return String(g === null || g === undefined ? '' : g).trim().replace(/^0+(?=\d)/, '');
}

function _lettreDuGroupe(ctx, numero) {
    var n = _normaliserGroupe(numero);
    if (n === '') return '';
    var lettres = ctx.secret.lettres;
    if (!lettres[n]) {
        // Un groupe que les lectures ne nommaient pas (une fiche d'élève orpheline) : la lettre suivante.
        lettres[n] = _lettreDeRang(Object.keys(lettres).length);
    }
    return lettres[n];
}

function _lettreDeRang(i) {
    var alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    return i < 26 ? alphabet.charAt(i) : alphabet.charAt(Math.floor(i / 26) - 1) + alphabet.charAt(i % 26);
}

function _idNeutreDuGroupeCours(ctx, id) {
    if (id === null || id === undefined || id === '') return id;
    var gcs = ctx.secret.groupesCours;
    var k = String(id);
    if (!gcs[k]) gcs[k] = 'GC-' + (Object.keys(gcs).length + 1);
    return gcs[k];
}

/* ===============================
   LES ANNOTATIONS
   ===============================
   Partent : le texte tapé sur la copie, les tampons posés et les codes posés, AVEC LEURS MOTS (décision de
   Grégoire, 24 déc. 2026, 9 h 19 : « les annotations, les codes et les tampons marqués par l'enseignant.
   Pas nécessairement les dessins, mais au moins le texte qui y correspond »).
     - un tampon : son identifiant, son nom, sa phrase et le nom de sa catégorie, tels que l'élève les a
       lus (le figé de la copie exportée d'abord, sinon les réglages du moment) ;
     - un code : son identifiant, son numéro, son nom et sa rétroaction, selon la grille de la copie.
   Ces mots viennent de l'enseignant·e : ils passent par le même nettoyage des noms que tout autre texte.
   Le tracé à la main, les formes, les dessins, les positions et l'identifiant du fichier ne partent pas.

   LES LECTEURS. Ce moteur ne sait pas ce qu'un tampon ou un code veut dire : il le demande aux deux lecteurs
   de l'application (`travauxOutils.figerTamponsDeLaCopie`, `codesAnnotation.code`), ou à ceux qu'un banc lui
   passe (`options.annotations`). Sans lecteur, l'identifiant part seul, comme avant.
*/
var PREFIXE_CODE = 'errfr_';   // celui de js/codes-annotation.js : il vit dans les annotations déjà posées

function _lecteursDAnnotation(options) {
    var passes = (options && options.annotations) || {};
    var T = window.travauxOutils;
    var C = window.codesAnnotation;
    var tampons = passes.tampons;
    if (!tampons && T && typeof T.figerTamponsDeLaCopie === 'function') {
        tampons = function(annotation, fige) {
            var f = T.figerTamponsDeLaCopie(annotation, fige);
            return (f && f.tampons) || {};
        };
    }
    var code = passes.code || ((C && typeof C.code === 'function') ? C.code : null);
    return { tampons: tampons || null, code: code };
}

function _ficheParId(liste, id) {
    return (Array.isArray(liste) ? liste : []).filter(function(x) { return x && x.id === id; })[0] || null;
}

/**
 * La grille d'une copie annotée, lue dans le trimestre qu'on anonymise : celle de l'évaluation de cette
 * production pour cet·te élève, sinon celle de la production. `null` : le code se lira en repli.
 */
function _grilleDeLAnnotation(a, g) {
    var d = g.donnees || {};
    var evaluations = Array.isArray(d[g.prefixe + 'evaluationsSauvegardees']) ? d[g.prefixe + 'evaluationsSauvegardees'] : [];
    var grilleId = '';
    evaluations.forEach(function(ev) {
        if (ev && ev.grilleId && ev.productionId === a.productionId && String(ev.etudiantDA || '').trim() === String(a.etudiantDA || '').trim()) grilleId = ev.grilleId;
    });
    if (!grilleId) grilleId = (_ficheParId(d[g.prefixe + 'productions'], a.productionId) || {}).grilleId || '';
    if (!grilleId) return null;
    return _ficheParId(d[g.prefixe + 'grillesTemplates'], grilleId) || _ficheParId(d.grillesTemplates, grilleId);
}

/** Pose `source[champ]` dans `objet`, nettoyé, quand c'est un texte non vide. */
function _poserMot(objet, champ, source, ctx, ici) {
    var texte = source ? source[champ] : null;
    if (typeof texte === 'string' && texte.trim() !== '') objet[champ] = _nettoyerChaine(texte, ctx, ici, objet, champ);
}

function _tamponsDeLaPage(page, mots, ctx, ici) {
    var tampons = [];
    (Array.isArray(page.stickers) ? page.stickers : []).forEach(function(k) {
        if (!k || typeof k !== 'object') return;
        var tampon = {};
        if (k.autocollantId !== undefined) tampon.autocollantId = _nettoyerValeur(k.autocollantId, ctx, ici, tampon, 'autocollantId');
        if (typeof k.texteTampon === 'string') tampon.texteTampon = _nettoyerChaine(k.texteTampon, ctx, ici, tampon, 'texteTampon');
        if (k.jetonType !== undefined) tampon.jetonType = _nettoyerValeur(k.jetonType, ctx, ici, tampon, 'jetonType');
        var lu = mots[k.autocollantId];
        if (lu && typeof lu === 'object') {
            _poserMot(tampon, 'nom', lu, ctx, ici);
            _poserMot(tampon, 'phrase', lu, ctx, ici);
            if (typeof lu.nomCategorie === 'string' && lu.nomCategorie.trim() !== '') tampon.categorie = _nettoyerChaine(lu.nomCategorie, ctx, ici, tampon, 'categorie');
        }
        if (Object.keys(tampon).length > 0) tampons.push(tampon);
    });
    return tampons;
}

function _codesDeLaPage(page, grille, ctx, ici) {
    var codes = [];
    (Array.isArray(page.shapes) ? page.shapes : []).forEach(function(f) {
        if (!f || typeof f.type !== 'string' || f.type.indexOf(PREFIXE_CODE) !== 0) return;
        var code = {};
        code.id = _nettoyerValeur(f.type, ctx, ici, code, 'id');
        var lu = ctx.lecteurs.code ? ctx.lecteurs.code(grille, f.type) : null;
        if (lu && typeof lu === 'object') {
            if (lu.numero !== undefined && lu.numero !== null) code.numero = _nettoyerValeur(String(lu.numero), ctx, ici, code, 'numero');
            _poserMot(code, 'nom', lu, ctx, ici);
            _poserMot(code, 'retroaction', lu, ctx, ici);
        }
        codes.push(code);
    });
    return codes;
}

function _textesDeLaPage(page, ctx, ici) {
    var textes = [];
    (Array.isArray(page.textAnnotations) ? page.textAnnotations : []).forEach(function(t) {
        if (t && typeof t.text === 'string' && t.text !== '') {
            textes.push(_nettoyerChaine(t.text, ctx, { chemin: ici.chemin + '.textes', dossier: ici.dossier, da: ici.da }, textes, textes.length));
        }
    });
    return textes;
}

function _annotations(valeur, ctx, lieu, g) {
    if (!Array.isArray(valeur)) return [];
    var s = ctx.secret;
    var sortie = [];
    var fichiers = (g.donnees || {})[g.prefixe + 'fichiersTravaux'];
    valeur.forEach(function(a) {
        if (!a || typeof a !== 'object') return;
        var e = s.parDA[String(a.etudiantDA || '').trim()];
        if (!e) { ctx.rapport.comptes.fichesSansEleve++; return; }
        var ici = { chemin: lieu.chemin, dossier: lieu.dossier, da: String(a.etudiantDA).trim() };
        var fiche = { etudiantDA: e.id, pages: {} };
        fiche.productionId = _nettoyerValeur(a.productionId || '', ctx, ici, fiche, 'productionId');
        if (a.dateCreation) fiche.dateCreation = _nettoyerValeur(a.dateCreation, ctx, ici, fiche, 'dateCreation');
        if (a.dateModification) fiche.dateModification = _nettoyerValeur(a.dateModification, ctx, ici, fiche, 'dateModification');
        // Les mots des tampons de CETTE copie : son figé d'abord (ce que l'élève a reçu), sinon les réglages du moment.
        var copie = _ficheParId(fichiers, a.fichierId);
        var mots = (ctx.lecteurs.tampons && ctx.lecteurs.tampons(a, copie ? copie.tamponsFiges : null)) || {};
        var grille = _grilleDeLAnnotation(a, g);
        var pages = (a.pages && typeof a.pages === 'object') ? a.pages : {};
        Object.keys(pages).forEach(function(p) {
            var page = pages[p] || {};
            var textes = _textesDeLaPage(page, ctx, ici);
            var tampons = _tamponsDeLaPage(page, mots, ctx, { chemin: ici.chemin + '.tampons', dossier: ici.dossier, da: ici.da });
            var codes = _codesDeLaPage(page, grille, ctx, { chemin: ici.chemin + '.codes', dossier: ici.dossier, da: ici.da });
            if (textes.length > 0 || tampons.length > 0 || codes.length > 0) {
                fiche.pages[String(parseInt(p, 10) || 0)] = { textes: textes, tampons: tampons, codes: codes };
            }
        });
        sortie.push({ fiche: fiche, rang: e.rang });
    });
    return sortie.sort(function(a, b) { return a.rang - b.rang; }).map(function(x) { return x.fiche; });
}

/* ===============================
   LES RÈGLES DE L'EXPORT RECHERCHE (format 1.7)
   =============================== */

function _regles(options) {
    var r = (options && options.regles) || {};
    var nonRecevable = r.evaluationNonRecevable || window.evaluationNonRecevable;
    var diag = r.estDiagnostique || (window.ProductionDiagnostique && window.ProductionDiagnostique.estDiagnostique);
    if (typeof nonRecevable !== 'function' || typeof diag !== 'function') {
        throw new Error('Règles de l\'export absentes (evaluationNonRecevable, ProductionDiagnostique)');
    }
    return { evaluationNonRecevable: nonRecevable, estDiagnostique: diag };
}

/**
 * Avant le nettoyage : une production non recevable part avec son statut et SANS ses niveaux (comme à l'export
 * recherche, #1249) ; chaque évaluation dit si elle est diagnostique (#1074 : true, false, ou null si la production
 * n'existe plus). Rend des copies ; rien n'est écrit dans la lecture.
 */
function _preparerEvaluations(evaluations, productions, regles) {
    if (!Array.isArray(evaluations)) return evaluations;
    return evaluations.map(function(ev) {
        if (!ev || typeof ev !== 'object') return ev;
        var copie = Object.assign({}, ev);
        var production = (Array.isArray(productions) ? productions : []).filter(function(p) { return p && p.id === ev.productionId; })[0];
        copie.diagnostique = production ? !!regles.estDiagnostique(production) : null;
        if (regles.evaluationNonRecevable(ev)) {
            copie.non_recevable = ev.statutIntegrite;
            copie.criteres = [];
            copie.noteFinale = null;
            copie.niveauFinal = null;
            delete copie.donneesAlgorithmiques;
            delete copie.pointsAnalytiques;   // les points bruts SONT les niveaux
            delete copie.acceptable;          // le jugement sans grille est son niveau (1er janv. 2027)
        } else {
            copie.non_recevable = null;
        }
        return copie;
    });
}
FICHE_EVALUATION.champs.diagnostique = V;
FICHE_EVALUATION.champs.non_recevable = V;

/* ===============================
   LA CONSTRUCTION
   =============================== */

function _regleDeLaCle(nomCourt) {
    for (var i = 0; i < CLES.length; i++) {
        var c = CLES[i];
        if (c.prefixe ? nomCourt.indexOf(c.nom) === 0 : nomCourt === c.nom) return c;
    }
    return null;
}

function _motifLaisse(nomCourt) {
    if (Object.prototype.hasOwnProperty.call(CLES_LAISSEES, nomCourt)) return CLES_LAISSEES[nomCourt] || '';
    if (/_backup_v\d+$/.test(nomCourt)) return 'sauvegarde figée d\'une migration';
    if (nomCourt.indexOf('cartouches_') === 0) return '';
    var p = Object.keys(PREFIXES_LAISSES).filter(function(x) { return nomCourt.indexOf(x) === 0; })[0];
    return p ? PREFIXES_LAISSES[p] : undefined;
}

function _echapper(t) { return String(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

/** Tout ce que l'appel doit savoir pour remplacer, et qui ne sort jamais : les DA, les noms, le lien vers les surnoms. */
function _preparerSecret(lectures, options, source) {
    var secret = { parDA: {}, termes: [], reDA: null, lettres: {}, groupesCours: {} };
    var eleves = [];
    var vus = {};
    var groupes = {};
    lectures.forEach(function(l) {
        var t = (l.meta && l.meta.trimestre) || '';
        var liste = (l.donnees || {})[t + '_groupeEtudiants'];
        (Array.isArray(liste) ? liste : []).forEach(function(e) {
            if (!e || e.da === undefined || e.da === null) return;
            var da = String(e.da).trim();
            if (da === '' || vus[da]) return;
            vus[da] = true;
            eleves.push({ da: da, prenom: e.prenom || '', nom: e.nom || '' });
        });
        if (l.meta && l.meta.groupe !== undefined && l.meta.groupe !== null) groupes[_normaliserGroupe(l.meta.groupe)] = true;
    });

    // Les noms à remplacer : élèves, enseignant·e, collègues, établissement (lus dans les globales des lectures et les options).
    var termes = {};
    function inscrire(norme, type, da) {
        if (!termes[norme]) termes[norme] = { norme: norme, type: type, das: [] };
        if (type === 'enseignant' && termes[norme].type === 'collegue') termes[norme].type = 'enseignant';
        // Une personne du personnel qui porte le prénom d'un·e élève : le remplacement de l'élève prime (un surnom).
        if (type === 'eleve') { termes[norme].type = 'eleve'; if (termes[norme].das.indexOf(da) === -1) termes[norme].das.push(da); }
    }
    eleves.forEach(function(e) { _termesDePersonne(e.prenom, e.nom).forEach(function(t) { inscrire(t, 'eleve', e.da); }); });
    var personnes = (options.personnes || []).slice();
    lectures.forEach(function(l) {
        var d = l.donnees || {};
        var profil = d.profilEnseignant;
        if (profil && typeof profil === 'object') {
            personnes.push({ prenom: profil.prenom, nom: profil.nom, role: 'enseignant' });
            if (profil.institution) personnes.push({ etablissement: profil.institution });
        }
        (Array.isArray(d.enseignants) ? d.enseignants : []).forEach(function(c) {
            if (c && typeof c === 'object') personnes.push({ prenom: c.prenom, nom: c.nom, role: 'collegue' });
        });
        (Array.isArray(d.listeCours) ? d.listeCours : []).forEach(function(c) {
            if (c && typeof c.enseignant === 'string' && c.enseignant.trim()) personnes.push({ nom: c.enseignant, role: 'enseignant' });
        });
    });
    var termesEnseignant = [];
    personnes.forEach(function(p) {
        if (!p) return;
        if (p.etablissement) {
            var ne = _normaliser(String(p.etablissement).trim().replace(/\s+/g, ' '));
            if (ne.length >= 4) inscrire(ne, 'etablissement');
            return;
        }
        // 'eleve' (25 déc. 2026, le fichier des suivis) : un·e élève connu·e de l'appelant et ABSENT·E du fichier. Son nom
        // devient « [élève] » : aucun surnom, puisque rien dans le fichier ne lui correspond.
        var type = p.role === 'enseignant' ? 'enseignant' : (p.role === 'eleve' ? 'autre-eleve' : 'collegue');
        _termesDePersonne(p.prenom, p.nom).forEach(function(t) {
            inscrire(t, type);
            if (type === 'enseignant') termesEnseignant.push(t);
        });
    });

    // Identifiants, surnoms et ordre : tirés au hasard. Un surnom ne porte jamais un mot qui est aussi un nom connu.
    var animaux = ANIMAUX.filter(function(a) { return !termes[_normaliser(a)]; });
    var qualites = QUALITES.filter(function(q) { return !termes[_normaliser(q)]; });
    if (eleves.length > animaux.length * qualites.length) throw new Error('Trop d\'élèves pour les surnoms disponibles');
    var idsPris = {};
    var surnomsPris = {};
    _melanger(eleves, source).forEach(function(e, rang) {
        var animal, qualite;
        do {
            animal = animaux[_tirer(animaux.length, source)];
            qualite = qualites[_tirer(qualites.length, source)];
        } while (surnomsPris[animal + ' ' + qualite]);
        surnomsPris[animal + ' ' + qualite] = true;
        var numero = 10 + _tirer(90, source);
        secret.parDA[e.da] = {
            id: _identifiantAuHasard('E-', idsPris, source), rang: rang,
            // Le nombre (24 déc. 2026, décision de Grégoire) : de 10 à 99, tiré au hasard lui aussi. Dans un fichier, deux
            // élèves n'ont jamais le même animal et la même qualité ; le nombre sert quand on RÉUNIT des fichiers, où
            // « Loutre Patiente » reviendrait pour des personnes différentes. L'identité reste l'identifiant, jamais le surnom.
            animal: animal, qualite: qualite, numero: numero, surnom: animal + ' ' + qualite + ' ' + numero
        };
    });

    // Les DA à chercher partout : ceux des élèves, et ceux des élèves supprimés (masqués, sans identifiant).
    var das = Object.keys(secret.parDA);
    lectures.forEach(function(l) {
        var t = (l.meta && l.meta.trimestre) || '';
        var retires = (l.donnees || {})[t + '_elevesDesinscrits'];
        (Array.isArray(retires) ? retires : []).forEach(function(r) {
            var da = r && r.da !== undefined && r.da !== null ? String(r.da).trim() : '';
            if (da !== '' && das.indexOf(da) === -1) das.push(da);
        });
    });
    (options.dasAMasquer || []).forEach(function(da) { if (das.indexOf(String(da)) === -1) das.push(String(da)); });
    das.sort(function(a, b) { return b.length - a.length; });
    if (das.length > 0) {
        secret.reDA = new RegExp('(?<![\\p{L}\\p{N}])(?:' + das.map(_echapper).join('|') + ')(?![\\p{L}\\p{N}])', 'gu');
    }
    secret.das = das;
    secret.termes = Object.keys(termes).map(function(k) { return termes[k]; })
        .sort(function(a, b) { return b.norme.length - a.norme.length; });
    secret.termesEnseignant = termesEnseignant;

    // Les lettres des groupes, tirées au hasard.
    _melanger(Object.keys(groupes), source).forEach(function(n, i) { secret.lettres[n] = _lettreDeRang(i); });
    return secret;
}

function _validerPseudonyme(pseudonyme, secret) {
    var p = String(pseudonyme || '').trim();
    if (p.length < 2) throw new Error('Pseudonyme manquant');
    var norme = _normaliser(p);
    var trahi = secret.termes.filter(function(t) {
        if (t.norme.length < 3) return false;
        var pos = norme.indexOf(t.norme);
        return pos !== -1 && _frontiere(norme, pos, pos + t.norme.length);
    })[0];
    if (trahi) {
        var e = new Error('Le pseudonyme porte un nom connu');
        e.code = 'pseudonyme-identifiant';
        throw e;
    }
    return p;
}

/** Une clé d'une lecture : elle part nettoyée si la liste blanche la nomme ; sinon elle est dite au rapport. */
function _traiterCle(cleComplete, donnees, g, ctx) {
    var valeur = donnees[cleComplete];
    if (valeur === null || valeur === undefined) return;
    var nomCourt = cleComplete.indexOf(g.prefixe) === 0 ? cleComplete.substring(g.prefixe.length) : null;
    var regle = nomCourt !== null ? _regleDeLaCle(nomCourt) : null;
    if (!regle) { _direCleEcartee(nomCourt !== null ? nomCourt : cleComplete, g.clesEcartees); return; }
    var lieu = { chemin: regle.nom + (regle.prefixe ? '…' : ''), dossier: g.dossier, da: null };
    var cleSortie = (regle.prefixe && !regle.suffixeTelQuel)
        ? g.prefixe + regle.nom + _idNeutreDuGroupeCours(ctx, nomCourt.substring(regle.nom.length))
        : _nettoyerCle(cleComplete, ctx);
    // `tiers` : les textes de cette règle peuvent nommer n'importe qui (voir `_chercherTiers`). Le moteur est synchrone.
    ctx.tiers = regle.tiers === true;
    var nette = _nettoyerSelonLaRegle(regle, valeur, g, ctx, lieu, cleSortie);
    // Rabattue par précaution : la clé suivante la repose de toute façon, et rien n'a montré un cas où ce qui suit
    // les clés (bibliothèques, description) en hériterait. Sans banc, donc.
    ctx.tiers = false;
    if (nette === ECARTE || nette === undefined) return;
    g.groupe[cleSortie] = nette;
    g.clesParties[regle.nom] = true;
}

function _direCleEcartee(nom, clesEcartees) {
    // Tableau blanc, lot B : le contenu de chaque tableau a sa clé ; elles sont dites d'UNE ligne, sans leurs identifiants.
    if (nom.indexOf('tableauBlanc_') === 0) nom = 'tableauBlanc_\u2026';
    if (nom.indexOf('bibliothequeTableau_') === 0) nom = 'bibliothequeTableau_\u2026';
    var motif = _motifLaisse(nom);
    if (motif === '') return;   // rangée ailleurs dans le fichier (les bibliothèques)
    clesEcartees[nom] = (motif === undefined) ? 'clé inconnue de la liste blanche' : motif;
}

function _nettoyerSelonLaRegle(regle, valeur, g, ctx, lieu, cleSortie) {
    if (regle.special === 'annotations') return _annotations(valeur, ctx, lieu, g);
    var source = (regle.nom === 'evaluationsSauvegardees') ? _preparerEvaluations(valeur, g.productions, g.regles) : valeur;
    return _appliquer(regle.schema, source, ctx, lieu, g.groupe, cleSortie);
}

/**
 * Construit le codex data anonymisé, SANS son sceau.
 * @param {Array<{meta, donnees, dossier}>} lectures - une par groupe-cours (la forme que lit `js/codex-data.js`)
 * @param {Object} options
 * @param {string} options.pseudonyme - le pseudonyme que l'enseignant·e s'est choisi (obligatoire)
 * @param {Array} [options.personnes] - d'autres noms à remplacer : { prenom, nom, role: 'enseignant'|'collegue' } ou { etablissement }
 * @param {Array<string>} [options.dasAMasquer] - d'autres DA à masquer (élèves supprimés d'un autre trimestre…)
 * @param {Object} [options.resultats] - { [dossier]: { [da]: résultat } } : les résultats finals, calculés par l'appelant
 * @param {string} [options.description]
 * @param {Object} [options.regles] - pour un banc : { evaluationNonRecevable, estDiagnostique }
 * @param {Object} [options.reglages] - les réglages communs, lus par l'appelant : { tampons: [{ id, nom, phrase, categorie }], codes: [{ id, numero, nom, retroaction }], seuilsInterpretation }
 * @param {Object} [options.annotations] - pour un banc : { tampons(annotation, fige) → { [id]: { nom, phrase, nomCategorie } }, code(grille, id) → { numero, nom, retroaction } }
 * @param {Function} [options.hasard] - pour un banc : (n) → entier dans [0, n[
 * @returns {{document: Object, rapport: Object}} la session (elle porte aussi, en mémoire seulement, ce qui sert à relire et à sceller)
 */
function construire(lectures, options) {
    options = options || {};
    if (!Array.isArray(lectures) || lectures.length === 0) throw new Error('Aucune lecture à anonymiser');
    var regles = _regles(options);
    var source = options.hasard;
    var secret = _preparerSecret(lectures, options, source);
    var rapport = {
        clesParties: [], clesEcartees: [], champsEcartes: [], passages: [], _champs: {},
        comptes: {
            eleves: Object.keys(secret.parDA).length, groupes: lectures.length, dasRemplaces: 0, fichesSansEleve: 0,
            masques: { courriel: 0, lien: 0, numero: 0 }
        }
    };
    var ctx = {
        secret: secret, rapport: rapport, textes: [],
        pseudonyme: _validerPseudonyme(options.pseudonyme, secret),
        lecteurs: _lecteursDAnnotation(options)
    };

    var groupes = {};
    var archivesMeta = [];
    var clesEcartees = {};
    var clesParties = {};
    // L'ordre des groupes dans le fichier suit leur lettre, pas l'ordre des lectures.
    var ordonnees = lectures.map(function(l) {
        if (!l || !l.meta || !l.meta.trimestre) throw new Error('Lecture invalide (meta ou trimestre manquant)');
        return { l: l, lettre: _lettreDuGroupe(ctx, l.meta.groupe) || '?' };
    }).sort(function(a, b) { return a.lettre < b.lettre ? -1 : (a.lettre > b.lettre ? 1 : 0); });

    ordonnees.forEach(function(o, rangLecture) {
        var l = o.l;
        var trimestre = l.meta.trimestre;
        var prefixe = trimestre + '_';
        var dossier = trimestre + '-' + String(l.meta.cours || 'cours').replace(/[^\p{L}\p{N}-]+/gu, '-') + '-gr' + (o.lettre === '?' ? (rangLecture + 1) : o.lettre);
        if (groupes[dossier]) throw new Error('Groupe en double : ' + dossier);
        var donnees = l.donnees || {};
        var groupe = {};
        var productions = donnees[prefixe + 'productions'];

        Object.keys(donnees).sort().forEach(function(cleComplete) {
            _traiterCle(cleComplete, donnees, { prefixe: prefixe, dossier: dossier, groupe: groupe, donnees: donnees, productions: productions, regles: regles, clesEcartees: clesEcartees, clesParties: clesParties }, ctx);
        });

        // Les résultats finals du groupe, calculés par l'appelant (le geste de clôture) : par élève, rangés dans l'ordre tiré.
        var resultats = options.resultats && options.resultats[l.dossier];
        if (resultats && typeof resultats === 'object') {
            groupe[prefixe + 'resultatsFinaux'] = _appliquer(PAR_DA(V), resultats, ctx, { chemin: 'resultatsFinaux', dossier: dossier, da: null }, groupe, prefixe + 'resultatsFinaux');
            clesParties.resultatsFinaux = true;
        }

        // Les métadonnées en DERNIER, comme dans tout codex data. Ni uuid, ni date d'archive : rien qui relie à une archive nominative.
        groupes[dossier] = Object.assign(groupe, {
            uuid: null, trimestre: trimestre, cours: l.meta.cours || null, groupe: o.lettre === '?' ? null : o.lettre, date_archive: null
        });
        archivesMeta.push({ uuid: null, dossier: dossier, date_archive: null });
    });

    var bibliotheques = _bibliotheques(lectures, ctx, options.reglages);
    var jour = new Date().toISOString().split('T')[0];

    rapport.clesParties = Object.keys(clesParties).sort();
    rapport.clesEcartees = Object.keys(clesEcartees).sort().map(function(k) { return { cle: k, motif: clesEcartees[k] }; });
    rapport.champsEcartes = Object.keys(rapport._champs).sort().map(function(k) { return { champ: k, fois: rapport._champs[k] }; });
    delete rapport._champs;

    var document = {
        format: FORMAT,
        version: VERSION_SCHEMA,
        metadata: {
            auteur: ctx.pseudonyme,
            // Le jour seulement : l'heure exacte de l'extraction rapprocherait le fichier d'une archive faite au même moment.
            date_extraction: jour,
            archives: archivesMeta,
            anonymise: true,
            anonymisation: {
                version: VERSION_ANONYMISATION,
                methode: 'Liste blanche de champs. Identifiant et surnom de chaque élève tirés au hasard, sans lien avec le DA ni le nom ; aucune table de correspondance. Noms connus remplacés dans les textes, puis relecture des passages douteux par l\'enseignant·e avant de sceller.',
                limites: [
                    'Les textes libres ont été relus par une personne : un nom que les listes ne connaissaient pas peut y rester.',
                    'Dans un petit groupe, une combinaison rare (services adaptés, mesure d\'aide, absences, statut) peut désigner quelqu\'un pour qui connaît le groupe.',
                    'Les dates et les heures des évaluations sont celles d\'origine.'
                ],
                ne_part_pas: [
                    'nom, prénom et DA des élèves', 'programme d\'études', 'date d\'arrivée', 'informations confidentielles',
                    'copies, fiches des copies et tracé à la main des annotations', 'résultats ultérieurs',
                    'dossiers des services d\'aide', 'horaires et locaux', 'planification des séances',
                    'nom, courriel et établissement de l\'enseignant·e'
                ],
                // Un nom de clé peut être composé d'un DA : il est nettoyé comme une clé.
                cles_ecartees: rapport.clesEcartees.map(function(c) { return _nettoyerCle(c.cle, ctx); }),
                champs_ecartes: rapport.champsEcartes.map(function(c) { return _nettoyerCle(c.champ, ctx); }),
                regles_export_recherche: 'Une production non recevable (non_recevable : « plagiat » ou « ia ») part sans ses niveaux : criteres vide, noteFinale et niveauFinal à null. diagnostique : true, false, ou null quand la production n\'existe plus.'
            },
            application_version: (typeof window.VERSION_MAJEURE === 'string') ? window.VERSION_MAJEURE : 'inconnue',
            description: ''
        },
        groupes: groupes,
        bibliotheques: bibliotheques
    };

    document.metadata.description = _nettoyerChaine(
        String(options.description || ('Codex data anonymisé, ' + archivesMeta.length + ' groupe' + (archivesMeta.length > 1 ? 's' : '') + '.')),
        ctx, { chemin: 'description', dossier: null, da: null }, document.metadata, 'description');

    var session = { document: document, rapport: rapport };
    // Hors du document et hors de toute sérialisation : ce qui sert à relire et à contrôler, puis s'oublie.
    Object.defineProperty(session, '_secret', { value: { secret: secret, textes: ctx.textes, pseudonyme: ctx.pseudonyme }, enumerable: false });
    _dresserPassages(session);
    return session;
}

/** Les fiches des cours que les groupes de ces lectures nomment (et aucune autre de la bibliothèque des cours). */
function _coursDesLectures(lectures) {
    var voulus = {};
    var fiches = {};
    lectures.forEach(function(l) {
        var d = l.donnees || {};
        var gcs = d[l.meta.trimestre + '_groupesCours'];
        (Array.isArray(gcs) ? gcs : []).forEach(function(gc) { if (gc && gc.coursId) voulus[gc.coursId] = true; });
        (Array.isArray(d.cours) ? d.cours : []).forEach(function(c) { if (c && c.id && !fiches[c.id]) fiches[c.id] = c; });
    });
    return Object.keys(voulus).sort().filter(function(id) { return !!fiches[id]; }).map(function(id) { return fiches[id]; });
}

/**
 * Les réglages communs à tous les trimestres, fournis par l'appelant (`options.reglages`) : la palette de tampons,
 * la liste des codes, les seuils d'interprétation. Le moteur ne les lit pas lui-même : il nettoie ce qu'on lui passe.
 */
function _poserReglages(biblio, reglages, ctx) {
    function lieu(nom) { return { chemin: 'bibliotheques.' + nom, dossier: null, da: null }; }
    if (Array.isArray(reglages.tampons)) biblio.tampons = _appliquer(LISTE(FICHE_TAMPON), reglages.tampons, ctx, lieu('tampons'), biblio, 'tampons');
    if (Array.isArray(reglages.codes)) biblio.codes = _appliquer(LISTE(FICHE_CODE), reglages.codes, ctx, lieu('codes'), biblio, 'codes');
    if (reglages.seuilsInterpretation && typeof reglages.seuilsInterpretation === 'object') {
        biblio.seuilsInterpretation = _appliquer(V, reglages.seuilsInterpretation, ctx, lieu('seuilsInterpretation'), biblio, 'seuilsInterpretation');
    }
}

/** Les bibliothèques : grilles, échelles, pratiques, cartouches, lues dans la lecture la plus récente (comme `js/codex-data.js`). */
function _bibliotheques(lectures, ctx, reglages) {
    var biblio = { grilles: [], echelles: [], productions: [], pratiques: [], cartouches: {} };
    var l = lectures[lectures.length - 1];
    var d = l.donnees || {};
    var prefixe = l.meta.trimestre + '_';
    function lire(nom) { return Array.isArray(d[prefixe + nom]) ? d[prefixe + nom] : (Array.isArray(d[nom]) ? d[nom] : []); }
    function lieu(nom) { return { chemin: 'bibliotheques.' + nom, dossier: null, da: null }; }
    biblio.grilles = _appliquer(LISTE(FICHE_GRILLE), lire('grillesTemplates'), ctx, lieu('grilles'), biblio, 'grilles');
    biblio.echelles = _appliquer(LISTE(FICHE_ECHELLE), lire('echellesTemplates'), ctx, lieu('echelles'), biblio, 'echelles');
    biblio.pratiques = _appliquer(LISTE(FICHE_PRATIQUE), lire('pratiquesConfigurables'), ctx, lieu('pratiques'), biblio, 'pratiques');
    biblio.cours = _appliquer(LISTE(FICHE_COURS), _coursDesLectures(lectures), ctx, lieu('cours'), biblio, 'cours');
    _poserReglages(biblio, reglages || {}, ctx);
    Object.keys(d).sort().forEach(function(k) {
        var nom = k.indexOf(prefixe) === 0 ? k.substring(prefixe.length) : k;
        if (nom.indexOf('cartouches_') !== 0 || !Array.isArray(d[k])) return;
        var grilleId = _nettoyerCle(nom.substring('cartouches_'.length), ctx);
        biblio.cartouches[grilleId] = _appliquer(LISTE(FICHE_CARTOUCHE), d[k], ctx, lieu('cartouches'), biblio.cartouches, grilleId);
    });
    return biblio;
}

/* ===============================
   ANONYMISER SUR PLACE (1.325, 2 janv. 2027)
   ===============================
   Cadrage : plans de travail/CADRAGE-2027-01-02-anonymiser-et-figer.md (décisions de Grégoire des 28 et 30 déc. 2026 et
   du 2 janv. 2027). Le même moteur, pour RÉÉCRIRE un trimestre clos dans Luciole au lieu d'en tirer un fichier : les noms
   et les DA sont détruits, les données restent dans la forme que l'application lit.

   Ce qui change par rapport au fichier :
     - le trimestre ENTIER d'un coup (une seule lecture, tous ses groupes) ; rien n'est réuni après coup ;
     - le numéro du groupe et l'identifiant du groupe-cours RESTENT (l'horaire et les séances en dépendent) ;
     - une clé que la liste blanche ne nomme pas RESTE, nettoyée comme toute valeur (DA remplacés, noms connus
       remplacés) : l'horaire, les séances, les bibliothèques du trimestre. Le fichier les écartait ; ici, les perdre
       casserait l'écran. Le rapport les nomme (`clesGardees`, `clesInconnues`) ;
     - une liste courte de clés est DÉTRUITE (`DETRUITES_SUR_PLACE`) : la corbeille des productions déposées, les
       informations confidentielles, la trace des élèves supprimés, les sauvegardes de migration ;
     - la fiche d'une production déposée est RÉDUITE à ce qui relie (`_fichesReduitesSurPlace`) : son fichier part, les
       tampons, les codes et la remise restent lisibles ;
     - la fiche d'un·e élève et toute fiche qui porte son DA restent en liste blanche stricte ; une fiche qui n'est celle
       d'aucun élève garde ses autres champs, nettoyés ;
     - une évaluation garde ses niveaux même non recevable (les règles de l'export recherche ne s'appliquent pas :
       l'application recalcule la note avec ce qu'elle lit) ;
     - une annotation garde la forme que l'application lit, réduite à ses mots : texte tapé, tampons posés, codes posés.
       Le tracé à la main, les formes et les positions sont détruits ;
     - les noms de l'enseignant·e, des collègues et de l'établissement ne sont PAS cherchés : ils restent dans
       l'application de toute façon. Aucun pseudonyme ;
     - les liens et les nombres isolés de sept chiffres restent (une consigne garde son lien) ; courriels et numéros de
       téléphone sont masqués ;
     - un nom connu remplacé dans un texte qui n'est celui d'aucun·e élève est toujours proposé à la relecture.
   Rien n'est lu ni écrit ici : l'appelant (`js/anonymiser-trimestre.js`) lit le trimestre, puis écrit `session.donnees`
   et retire `session.aDetruire`.
*/
var DETRUITES_SUR_PLACE = {
    corbeilleFichiers: 'la corbeille des productions déposées',
    confidentielEtudiants: 'les informations confidentielles',
    elevesDesinscrits: 'la trace des élèves supprimés porte leur nom',
    // 1.325, assemblage : les noms scouts de l'affichage anonymisé reprennent les INITIALES du vrai nom (modes.js,
    // `nomScout`), et ont pu être vus à l'écran. La table se refait d'elle-même, sur les surnoms.
    mapping_anonymisation: 'les noms scouts sont tirés des initiales du vrai nom'
};
// Ce qu'une évaluation garde EN PLUS sur place, parce que l'application le relit : son groupe-cours (le compte des
// jetons s'y fait, #1043), les réglages d'affichage de la rétroaction et le témoin d'une rétroaction réécrite (#961).
// Aucun texte d'élève.
var CHAMPS_EN_PLUS_SUR_PLACE = { evaluationsSauvegardees: { groupeCoursId: GC, optionsAffichage: V, retroactionReecrite: V } };

function _sortSurPlace(nomCourt) {
    if (Object.prototype.hasOwnProperty.call(DETRUITES_SUR_PLACE, nomCourt) || /_backup_v\d+$/.test(nomCourt)) return 'detruire';
    return _regleDeLaCle(nomCourt) ? 'schema' : 'garder';
}

/** Le schéma d'une clé, avec ce qu'elle garde en plus sur place. */
function _schemaSurPlace(regle) {
    var plus = CHAMPS_EN_PLUS_SUR_PLACE[regle.nom];
    if (!plus || regle.schema.type !== 'liste' || regle.schema.de.type !== 'objet') return regle.schema;
    return LISTE(OBJET(Object.assign({}, regle.schema.de.champs, plus)), regle.schema.parEleve);
}

/** Une annotation, dans la forme que l'application lit, réduite à ses mots. Sans élève connu : écartée. */
function _annotationsSurPlace(valeur, ctx, lieu) {
    if (!Array.isArray(valeur)) return [];
    var s = ctx.secret;
    var sortie = [];
    valeur.forEach(function(a) {
        if (!a || typeof a !== 'object') return;
        var da = String(a.etudiantDA === null || a.etudiantDA === undefined ? '' : a.etudiantDA).trim();
        var e = s.parDA[da];
        if (!e) { ctx.rapport.comptes.fichesSansEleve++; return; }
        var ici = { chemin: lieu.chemin, dossier: null, da: da };
        var fiche = { etudiantDA: e.id, pages: {} };
        ['id', 'fichierId', 'productionId', 'groupeCoursId', 'dateCreation', 'dateModification'].forEach(function(champ) {
            if (a[champ] !== undefined && a[champ] !== null) fiche[champ] = _nettoyerValeur(a[champ], ctx, ici, fiche, champ);
        });
        var pages = (a.pages && typeof a.pages === 'object') ? a.pages : {};
        Object.keys(pages).forEach(function(p) {
            var page = pages[p] || {};
            var nette = {};
            var textes = [];
            (Array.isArray(page.textAnnotations) ? page.textAnnotations : []).forEach(function(t) {
                if (!t || typeof t.text !== 'string' || t.text === '') return;
                var texte = { text: '' };
                texte.text = _nettoyerChaine(t.text, ctx, { chemin: ici.chemin + '.textes', dossier: null, da: da }, texte, 'text');
                textes.push(texte);
            });
            var tampons = [];
            (Array.isArray(page.stickers) ? page.stickers : []).forEach(function(k) {
                if (!k || typeof k !== 'object') return;
                var tampon = {};
                // `id` (« STK_<instant> ») : le moment de la pose, que « Traces d'apprentissage » lit pour ranger par jour.
                ['id', 'autocollantId', 'texteTampon', 'jetonType'].forEach(function(champ) {
                    if (k[champ] !== undefined && k[champ] !== null) tampon[champ] = _nettoyerValeur(k[champ], ctx, { chemin: ici.chemin + '.tampons', dossier: null, da: da }, tampon, champ);
                });
                if (Object.keys(tampon).length > 0) tampons.push(tampon);
            });
            var codes = [];
            (Array.isArray(page.shapes) ? page.shapes : []).forEach(function(f) {
                if (f && typeof f.type === 'string' && f.type.indexOf(PREFIXE_CODE) === 0) codes.push({ type: f.type });
            });
            if (textes.length > 0) nette.textAnnotations = textes;
            if (tampons.length > 0) nette.stickers = tampons;
            if (codes.length > 0) nette.shapes = codes;
            if (Object.keys(nette).length > 0) fiche.pages[p] = nette;
        });
        sortie.push({ fiche: fiche, rang: e.rang });
    });
    return sortie.sort(function(a, b) { return a.rang - b.rang; }).map(function(x) { return x.fiche; });
}

/**
 * 2 janv. 2027 (décision de Grégoire, 8 h 57 : « tampons, codes et autres traces » restent visibles) — LA FICHE RÉDUITE
 * D'UNE PRODUCTION DÉPOSÉE. Le fichier de la production est détruit, son nom aussi ; il reste de sa fiche ce qui relie :
 * l'élève (sous son identifiant), la production, le groupe-cours et la date du dépôt. Trois lecteurs en ont besoin :
 * « Traces d'apprentissage » (les tampons se retrouvent par cette fiche), les pratiques où recevoir une production vaut
 * remise (`lireCopiesRecues` : sans la fiche, la note changerait) et les constats. `blobStatut: 'manquant'` : l'état que
 * l'application connaît déjà pour une production sans son fichier. Une fiche sans élève du trimestre ou sans production
 * ne relie rien : elle part.
 */
var CHAMPS_FICHE_REDUITE = ['id', 'productionId', 'groupeCoursId', 'dateImport'];
function _fichesReduitesSurPlace(valeur, ctx) {
    if (!Array.isArray(valeur)) return [];
    var sortie = [];
    valeur.forEach(function(f) {
        if (!f || typeof f !== 'object' || !f.productionId) return;
        var e = ctx.secret.parDA[String(f.etudiantDA === null || f.etudiantDA === undefined ? '' : f.etudiantDA).trim()];
        if (!e) { ctx.rapport.comptes.fichesSansEleve++; return; }
        var fiche = { etudiantDA: e.id, blobStatut: 'manquant' };
        CHAMPS_FICHE_REDUITE.forEach(function(champ) {
            if (f[champ] !== undefined && f[champ] !== null) fiche[champ] = _nettoyerValeur(f[champ], ctx, { chemin: 'fichiersTravaux', dossier: null, da: null }, fiche, champ);
        });
        sortie.push({ fiche: fiche, rang: e.rang });
    });
    return sortie.sort(function(a, b) { return a.rang - b.rang; }).map(function(x) { return x.fiche; });
}

/** La valeur d'une clé telle qu'elle sera réécrite : par sa règle quand elle en a une, nettoyée en entier sinon. */
function _valeurSurPlace(regle, nomCourt, valeur, ctx, sortie, cleSortie) {
    var lieu = { chemin: regle ? regle.nom + (regle.prefixe ? '…' : '') : nomCourt, dossier: null, da: null };
    if (nomCourt === 'fichiersTravaux') return _fichesReduitesSurPlace(valeur, ctx);
    if (!regle) return _nettoyerValeur(valeur, ctx, lieu, sortie, cleSortie);
    ctx.tiers = regle.tiers === true;
    var nette = regle.special === 'annotations' ? _annotationsSurPlace(valeur, ctx, lieu)
        : _appliquer(_schemaSurPlace(regle), valeur, ctx, lieu, sortie, cleSortie);
    ctx.tiers = false;
    // Ce qui, dans un objet par élève, n'est pas un·e élève (la date du calcul) reste : l'application le relit.
    if (Array.isArray(regle.restes) && _estUnObjet(nette) && _estUnObjet(valeur)) {
        regle.restes.forEach(function(k) { if (valeur[k] !== undefined) nette[k] = _nettoyerValeur(valeur[k], ctx, lieu, nette, k); });
    }
    return nette;
}

/**
 * Prépare la réécriture d'un trimestre sur place, SANS rien écrire.
 * @param {{trimestre: string, donnees: Object}} entree - `donnees` : toutes les clés du trimestre (`<trimestre>_…`) et,
 *        au besoin, des clés hors préfixe qui lui appartiennent (les séances d'un groupe-cours) ; chacune reste sous son nom
 * @param {Object} [options]
 * @param {Array} [options.personnes] - d'autres élèves à masquer : { prenom, nom, role: 'eleve' }
 * @param {Array<string>} [options.dasAMasquer]
 * @param {Array<string>} [options.aDetruire] - des clés de `donnees` à retirer en entier (celles qui vivent hors du préfixe)
 * @param {Function} [options.hasard] - pour un banc : (n) → entier dans [0, n[
 * @returns {{surPlace: true, trimestre: string, donnees: Object, aDetruire: string[], rapport: Object}} la session ;
 *          `donnees` : ce qui s'écrit, clé par clé ; `aDetruire` : les clés à retirer. La relecture (`appliquerRelecture`)
 *          et le contrôle (`controler`) s'y appliquent comme à un fichier.
 */
function construireSurPlace(entree, options) {
    options = options || {};
    if (!entree || !entree.trimestre || !entree.donnees || typeof entree.donnees !== 'object') throw new Error('Trimestre à anonymiser illisible');
    var trimestre = String(entree.trimestre);
    var prefixe = trimestre + '_';
    var source = options.hasard;
    var lecture = { meta: { trimestre: trimestre }, donnees: entree.donnees };
    // Les seules personnes cherchées : les élèves (et ceux qu'on passe en plus). Voir l'en-tête de cette section.
    var personnes = (options.personnes || []).filter(function(p) { return p && p.role === 'eleve'; });
    var secret = _preparerSecret([{ meta: lecture.meta, donnees: _sansLesGlobales(entree.donnees) }], { personnes: personnes, dasAMasquer: options.dasAMasquer }, source);
    var rapport = {
        clesReecrites: [], clesGardees: [], clesInconnues: [], clesDetruites: [], champsEcartes: [], passages: [], _champs: {},
        comptes: { eleves: Object.keys(secret.parDA).length, groupes: 0, dasRemplaces: 0, fichesSansEleve: 0, masques: { courriel: 0, lien: 0, numero: 0 } }
    };
    var ctx = { secret: secret, rapport: rapport, textes: [], pseudonyme: null, lecteurs: { tampons: null, code: null }, surPlace: true };
    var sortie = {};
    var aDetruire = [];
    Object.keys(entree.donnees).sort().forEach(function(cleComplete) {
        var valeur = entree.donnees[cleComplete];
        if (valeur === null || valeur === undefined) return;
        var nomCourt = cleComplete.indexOf(prefixe) === 0 ? cleComplete.substring(prefixe.length) : cleComplete;
        var sort = cleComplete.indexOf(prefixe) === 0 ? _sortSurPlace(nomCourt) : 'garder';
        if ((options.aDetruire || []).indexOf(cleComplete) !== -1) sort = 'detruire';
        if (sort === 'detruire') { aDetruire.push(cleComplete); rapport.clesDetruites.push(nomCourt); return; }
        // Une clé composée d'un DA change de nom : l'ancienne est retirée.
        var cleSortie = _nettoyerCle(cleComplete, ctx);
        if (cleSortie !== cleComplete) aDetruire.push(cleComplete);
        var regle = sort === 'schema' ? _regleDeLaCle(nomCourt) : null;
        var nette = _valeurSurPlace(regle, nomCourt, valeur, ctx, sortie, cleSortie);
        if (nette === ECARTE || nette === undefined) { aDetruire.push(cleComplete); rapport.clesDetruites.push(nomCourt); return; }
        sortie[cleSortie] = nette;
        if (regle) rapport.clesReecrites.push(nomCourt);
        else if (_motifLaisse(nomCourt) !== undefined || cleComplete.indexOf(prefixe) !== 0) rapport.clesGardees.push(nomCourt);
        else rapport.clesInconnues.push(nomCourt);
    });
    var groupes = sortie[prefixe + 'groupesCours'];
    rapport.comptes.groupes = Array.isArray(groupes) ? groupes.length : 0;
    rapport.champsEcartes = Object.keys(rapport._champs).sort().map(function(k) { return { champ: k, fois: rapport._champs[k] }; });
    delete rapport._champs;

    var session = { surPlace: true, trimestre: trimestre, donnees: sortie, aDetruire: aDetruire, rapport: rapport };
    Object.defineProperty(session, '_secret', { value: { secret: secret, textes: ctx.textes, pseudonyme: null }, enumerable: false });
    _dresserPassages(session);
    return session;
}

/** Les globales qu'une archive porte (`profilEnseignant`, `enseignants`, `listeCours`) ne nomment personne à chercher sur place. */
function _sansLesGlobales(donnees) {
    var d = {};
    Object.keys(donnees).forEach(function(k) { if (k !== 'profilEnseignant' && k !== 'enseignants' && k !== 'listeCours') d[k] = donnees[k]; });
    return d;
}

/* ===============================
   LA RELECTURE
   =============================== */

var MOTIFS = {
    minuscule: 'minuscule',       // un nom connu écrit en minuscules : laissé, peut-être un mot courant
    motCourant: 'mot-courant',    // un nom connu remplacé, qui est aussi écrit en minuscules ailleurs : peut-être pas une personne
    inconnu: 'nom-possible',      // un mot à majuscule après une salutation, que les listes ne connaissent pas
    tiers: 'tiers-possible',      // une suite « Prénom Nom » inconnue, dans un texte où n'importe qui peut être nommé
    texteDeGroupe: 'texte-de-groupe',  // un texte écrit pour tout un sous-groupe, montré EN ENTIER (fichier des suivis)
    materiel: 'materiel'          // sur place : un nom connu, remplacé dans un texte qui n'est celui d'aucun·e élève (une consigne, une grille)
};

/** Pourquoi un morceau de texte se relit (ou `null` : il ne se relit pas). */
function _motifDuMorceau(m, courant, materielSurPlace) {
    if (m.type === 'tiers') return MOTIFS.tiers;
    if (m.type === 'inconnu') return MOTIFS.inconnu;
    if (m.casse === 'min') return MOTIFS.minuscule;
    if (courant) return MOTIFS.motCourant;
    // Sur place, le matériel de l'enseignant·e est réécrit pour de bon : un nom remplacé dans une consigne ou une
    // grille (« Rose Latulipe », la légende) se relit toujours, au lieu d'être remplacé sans le dire.
    return materielSurPlace && m.type === 'nom' ? MOTIFS.materiel : null;
}

/**
 * Dresse `rapport.passages` : ce que l'enseignant·e relit. Les textes déjà nettoyés tiennent dans le document par
 * (parent, clé) ; une liste triée après coup a pu déplacer une fiche, jamais le texte dans sa fiche.
 */
function _dresserPassages(session) {
    var textes = session._secret.textes;
    var enMinuscules = {};
    textes.forEach(function(t) {
        t.morceaux.forEach(function(m) { if (typeof m !== 'string' && m.type === 'nom' && m.casse === 'min') enMinuscules[m.terme] = true; });
    });
    var estCourant = function(m) { return (m.termes || [m.terme]).some(function(terme) { return enMinuscules[terme]; }); };
    var passages = [];
    textes.forEach(function(t, iTexte) {
        if (t.groupe) {
            // Le texte entier d'abord : tel qu'il partirait. `mot` porte le texte ; « masque » le retire en entier.
            t.passage = 'p' + (passages.length + 1);
            passages.push({
                id: t.passage, motif: MOTIFS.texteDeGroupe, mot: _rendreTexte(t.morceaux), chemin: t.chemin, dossier: t.dossier,
                avant: '', apres: '', propose: null, choix: 'original', entier: true, _texte: iTexte
            });
        }
        t.morceaux.forEach(function(m, iMorceau) {
            if (typeof m === 'string' || (m.type !== 'nom' && m.type !== 'inconnu' && m.type !== 'tiers')) return;
            var motif = _motifDuMorceau(m, estCourant(m), session.surPlace === true && !t.da);
            if (!motif) return;
            var avant = t.morceaux.slice(0, iMorceau).map(function(x) { return typeof x === 'string' ? x : x.original; }).join('');
            var apres = t.morceaux.slice(iMorceau + 1).map(function(x) { return typeof x === 'string' ? x : x.original; }).join('');
            m.passage = 'p' + (passages.length + 1);
            passages.push({
                id: m.passage, motif: motif, mot: m.original, chemin: t.chemin, dossier: t.dossier,
                avant: avant.length > 80 ? '…' + avant.substring(avant.length - 80) : avant,
                apres: apres.length > 80 ? apres.substring(0, 80) + '…' : apres,
                propose: m.remplace === undefined ? null : m.remplace,
                choix: _choixParDefaut(m),
                _texte: iTexte
            });
        });
    });
    session.rapport.passages = passages;
}

/**
 * Applique les choix de la relecture : { [idDuPassage]: 'original' | 'remplace' | 'masque' }.
 * 'original' : le mot d'origine reste ; 'remplace' : le remplacement proposé (ou « [retiré] » s'il n'y en a pas) ;
 * 'masque' : « [retiré] ». Les textes concernés sont refaits dans le document.
 */
function appliquerRelecture(session, choix) {
    if (!session || !session._secret) throw new Error('Session inconnue');
    choix = choix || {};
    var parId = {};
    session.rapport.passages.forEach(function(p) { parId[p.id] = p; });
    Object.keys(choix).forEach(function(id) {
        if (!parId[id]) throw new Error('Passage inconnu : ' + id);
        if (['original', 'remplace', 'masque'].indexOf(choix[id]) === -1) throw new Error('Choix inconnu : ' + choix[id]);
        parId[id].choix = choix[id];
    });
    session._secret.textes.forEach(function(t) {
        var touche = false;
        if (t.passage) { t.retire = parId[t.passage].choix === 'masque'; touche = true; }
        t.morceaux.forEach(function(m) {
            if (typeof m !== 'string' && m.passage) { m.choix = parId[m.passage].choix; touche = true; }
        });
        if (touche) _ecrireTexte(t);
    });
    return session;
}

function _ecrireTexte(t) {
    if (!t.parent) return;
    // Dans une liste que le tri par élève n'a pas touchée (une liste de textes), l'indice tient ; ailleurs la clé est un champ.
    t.parent[t.cle] = t.retire ? MASQUES.retire : _rendreTexte(t.morceaux);
}

/* ===============================
   LE CONTRÔLE ET LE SCEAU
   =============================== */

function _parcourirChaines(valeur, visite) {
    if (typeof valeur === 'string') { visite(valeur); return; }
    if (typeof valeur === 'number') { if (Number.isInteger(valeur)) visite(String(valeur)); return; }
    if (Array.isArray(valeur)) { valeur.forEach(function(v) { _parcourirChaines(v, visite); }); return; }
    if (valeur && typeof valeur === 'object') {
        Object.keys(valeur).forEach(function(k) { visite(k); _parcourirChaines(valeur[k], visite); });
    }
}

/**
 * Relit TOUT le document tel qu'il sortirait. Rend ce qui ne devrait pas y être :
 *   das  : les DA connus encore présents (toujours une faute) ;
 *   noms : les noms connus écrits avec une majuscule que la relecture n'a pas expressément laissés.
 */
function controler(session) {
    if (!session || !session._secret) throw new Error('Session inconnue');
    var s = session._secret.secret;
    var ctx = { secret: s, pseudonyme: session._secret.pseudonyme, surPlace: session.surPlace === true };
    var das = {};
    var noms = {};
    // Ce que la relecture a laissé exprès, mot par mot.
    var laisses = {};
    session._secret.textes.forEach(function(t) {
        t.morceaux.forEach(function(m) {
            if (typeof m === 'string' || m.type !== 'nom' || m.casse !== 'maj') return;
            if ((m.choix || _choixParDefaut(m)) !== 'original') return;
            (m.termes || [m.terme]).forEach(function(terme) { laisses[terme] = (laisses[terme] || 0) + 1; });
        });
    });
    // Les phrases fixes du module (la méthode, les limites) ne sont pas des données : elles ne sont pas relues.
    var doc = session.document;
    // Sur place : tout ce qui sera écrit dans le trimestre, noms de clés compris.
    var aRelire = session.surPlace ? session.donnees : {
        format: doc.format, groupes: doc.groupes, bibliotheques: doc.bibliotheques, dossier_aide: doc.dossier_aide,
        suivis: doc.suivis, modeles: doc.modeles,   // le fichier des suivis (25 déc. 2026)
        metadata: Object.assign({}, doc.metadata, {
            anonymisation: { cles_ecartees: doc.metadata.anonymisation.cles_ecartees, champs_ecartes: doc.metadata.anonymisation.champs_ecartes }
        })
    };
    _parcourirChaines(aRelire, function(chaine) {
        var morceaux = _examinerTexte(chaine, ctx, null);
        if (!morceaux) return;
        morceaux.forEach(function(m) {
            if (typeof m === 'string') return;
            if (m.type === 'da') das[m.original] = (das[m.original] || 0) + 1;
            if (m.type === 'nom' && m.casse === 'maj') (m.termes || [m.terme]).forEach(function(terme) { noms[terme] = (noms[terme] || 0) + 1; });
        });
    });
    var nomsEnTrop = [];
    Object.keys(noms).forEach(function(terme) {
        var reste = noms[terme] - (laisses[terme] || 0);
        if (reste > 0) nomsEnTrop.push({ terme: terme, fois: reste });
    });
    return { das: Object.keys(das).length, noms: nomsEnTrop };
}

async function _sha256(texte) {
    var hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texte));
    return Array.prototype.map.call(new Uint8Array(hash), function(b) { return (b < 16 ? '0' : '') + b.toString(16); }).join('');
}

/**
 * Scelle : contrôle, puis pose l'empreinte comme pour tout codex data (`CodexData.verifierIntegrite` la relit).
 * Refuse (erreur `code: 'fuite'`) s'il reste un DA connu ou un nom connu non relu. Rend le document scellé.
 */
async function sceller(session) {
    var bilan = controler(session);
    if (bilan.das > 0 || bilan.noms.length > 0) {
        var e = new Error('Le fichier porte encore ' + (bilan.das > 0 ? 'un DA' : 'un nom') + ' : il n\'est pas scellé.');
        e.code = 'fuite';
        e.bilan = bilan;
        throw e;
    }
    var doc = session.document;
    delete doc.integrite;
    doc.metadata.anonymisation.passages_relus = session.rapport.passages.length;
    var json = JSON.stringify(doc, null, 2);
    doc.integrite = {
        contenu_sha256: await _sha256(json),
        algorithme: 'SHA-256',
        date_calcul: doc.metadata.date_extraction,
        note: 'Hash calculé sur la sérialisation JSON (indent 2) du document avant ajout de ce champ.'
    };
    return doc;
}

/* ===============================
   LE FICHIER D'UN DOSSIER D'AIDE (23 déc. 2026)
   ===============================
   Décisions de Grégoire, 23 déc. 2026 (revue de la Loi 25, constat 2) : avant de DÉTRUIRE un dossier d'aide, offrir
   d'en garder un fichier anonymisé, UN PAR DOSSIER, et y GARDER LES DATES RÉELLES (pour lire l'achalandage).
   Mêmes règles que le codex data : liste blanche écrite à la main ci-dessous, identifiant et surnom au hasard, aucune
   table de correspondance, textes examinés puis relus, sceau qui refuse un DA ou un nom resté.
   Aucun identifiant du stock ne sort (`DOS_`, `EPI_`, `SEA_`, `INT_`, `INSC_`, `REL_`) : une trace nominative ailleurs
   (une réserve, un vieux codex) ne se rapproche pas du fichier par eux. Les liens internes sont des RANGS.
   Ne partent pas : nom, prénom, DA, nom du service, cours de l'élève, critères cochés, tampons, raisons d'annulation,
   ce qui a été annulé ou retiré.
*/
var FORMAT_DOSSIER = 'dossier-aide-anonyme';
var TYPES_SERVICE = ['services-adaptes', 'centre-aide'];

function _liste(v) { return Array.isArray(v) ? v : []; }
function _jour(v) { return (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) ? v : null; }

/** Pose `objet[champ]` : le texte nettoyé, inscrit à la relecture s'il porte un nom douteux. */
function _poserTexte(objet, champ, texte, ctx, chemin) {
    objet[champ] = (typeof texte === 'string' && texte !== '') ? _nettoyerChaine(texte, ctx, { chemin: chemin, dossier: null, da: ctx.daDuDossier }, objet, champ) : '';
}

function _episodeDuDossier(ep, rangEpisode, rangs, ctx) {
    var chemin = 'episodes[' + rangEpisode + ']';
    var sortie = { rang: rangEpisode + 1, debut: _jour(ep.debut), fin: _jour(ep.fin), trimestre: typeof ep.trimestreId === 'string' ? ep.trimestreId : null, interventions: [], seances: [] };
    _liste(ep.interventions).forEach(function(i, n) {
        if (!i) return;
        var fiche = { rang: n + 1, debut: _jour(i.debut), fin: _jour(i.fin) };
        _poserTexte(fiche, 'nom', i.nom, ctx, chemin + '.interventions.nom');
        _poserTexte(fiche, 'besoin', i.besoin, ctx, chemin + '.interventions.besoin');
        rangs.interventions[String(i.id)] = n + 1;
        sortie.interventions.push(fiche);
    });
    _liste(ep.seances).forEach(function(se) {
        if (!se || se.retrait) return;   // une séance retirée ne compte plus : elle ne part pas
        var fiche = { rang: sortie.seances.length + 1, date: _jour(se.date), intervention: rangs.interventions[String(se.interventionId)] || null };
        _poserTexte(fiche, 'description', se.description, ctx, chemin + '.seances.description');
        rangs.seances[String(se.id)] = { episode: rangEpisode + 1, seance: fiche.rang };
        sortie.seances.push(fiche);
    });
    rangs.episodes[String(ep.id)] = rangEpisode + 1;
    return sortie;
}

/**
 * Le fichier anonymisé d'UN dossier d'aide. MOTEUR SEUL : rien n'est lu au stockage, rien n'est écrit.
 * @param {{dossier:Object, observations?:Array, releves?:Array, processus?:Array<{id, etiquette}>, typeService?:string}} entree
 *   `observations` et `releves` : ceux du service ; seuls ceux du dossier sont pris.
 * @param {{pseudonyme:string, personnes?:Array, profilEnseignant?:Object, enseignants?:Array, hasard?:Function}} options
 * @returns session { document, rapport } : la même que `construire` (relecture, contrôle, sceau).
 */
function construireDossier(entree, options) {
    options = options || {};
    var d = entree && entree.dossier;
    if (!d || !d.id) throw new Error('Aucun dossier à anonymiser');
    var da = (d.da === undefined || d.da === null) ? '' : String(d.da).trim();
    // Un dossier sans DA : un DA de travail, jamais écrit, pour que le nom reçoive quand même son surnom.
    var daDeTravail = da !== '' ? da : '\u0000dossier';
    var lecture = { meta: { trimestre: 'dossier' }, donnees: {
        dossier_groupeEtudiants: [{ da: daDeTravail, prenom: d.prenom || '', nom: d.nom || '' }],
        profilEnseignant: options.profilEnseignant, enseignants: options.enseignants
    } };
    var secret = _preparerSecret([lecture], options, options.hasard);
    var rapport = {
        clesParties: [], clesEcartees: [], champsEcartes: [], passages: [],
        comptes: { eleves: 1, groupes: 0, dasRemplaces: 0, fichesSansEleve: 0, masques: { courriel: 0, lien: 0, numero: 0 } }
    };
    var ctx = { secret: secret, rapport: rapport, textes: [], pseudonyme: _validerPseudonyme(options.pseudonyme, secret), daDuDossier: daDeTravail };
    var eleve = secret.parDA[daDeTravail];
    var rangs = { episodes: {}, interventions: {}, seances: {} };
    var processus = {};
    _liste(entree.processus).forEach(function(p) { if (p && p.id) processus[String(p.id)] = String(p.etiquette || ''); });

    var sortie = {
        id: eleve.id, surnom: eleve.surnom,
        type_service: TYPES_SERVICE.indexOf(entree.typeService) !== -1 ? entree.typeService : null,
        date_ouverture: _jour(d.dateOuverture),
        episodes: [], observations: [], releves: []
    };
    _liste(d.episodes).slice().sort(function(a, b) { return String(a && a.debut) < String(b && b.debut) ? -1 : 1; })
        .forEach(function(ep, i) { if (ep) sortie.episodes.push(_episodeDuDossier(ep, i, rangs, ctx)); });

    // Les observations du dossier : celles qu'une annulation vise ne partent pas, les annulations non plus.
    var siennes = _liste(entree.observations).filter(function(o) { return o && String(o.dossierId) === String(d.id); });
    var annulees = {};
    siennes.forEach(function(o) { if (o.type === 'annulation' && o.inscriptionId) annulees[String(o.inscriptionId)] = true; });
    siennes.forEach(function(o) {
        if (o.type === 'annulation' || annulees[String(o.id)]) return;
        var ou = o.seanceId ? rangs.seances[String(o.seanceId)] : null;
        if (o.seanceId && !ou) return;   // posée dans une séance retirée : elle ne se lit plus au dossier
        var fiche = {
            date: _jour(o.date), episode: ou ? ou.episode : (rangs.episodes[String(o.episodeId)] || null), seance: ou ? ou.seance : null,
            niveau: (typeof o.niveau === 'string' || typeof o.niveau === 'number') ? String(o.niveau) : null,
            origine: o.origine === 'conversation' ? 'conversation' : 'observation'
        };
        _poserTexte(fiche, 'processus', processus[String(o.cibleId)] || '', ctx, 'observations.processus');
        _poserTexte(fiche, 'remarque', o.noteBreve, ctx, 'observations.remarque');
        sortie.observations.push(fiche);
    });

    _liste(entree.releves).forEach(function(r) {
        if (!r || String(r.dossierId) !== String(d.id) || r.annulation) return;
        var ou = r.seanceId ? rangs.seances[String(r.seanceId)] : null;
        if (r.seanceId && !ou) return;
        var fiche = {
            date: _jour(r.date), episode: ou ? ou.episode : (rangs.episodes[String(r.episodeId)] || null), seance: ou ? ou.seance : null,
            mots: Number.isFinite(r.mots) ? r.mots : null, comptes: []
        };
        _liste(r.comptes).forEach(function(c) {
            if (!c) return;
            var compte = { nombre: Number.isFinite(c.nombre) ? c.nombre : 0 };
            _poserTexte(compte, 'code', String(c.code || ''), ctx, 'releves.comptes.code');
            _poserTexte(compte, 'nom', String(c.nom || ''), ctx, 'releves.comptes.nom');
            _poserTexte(compte, 'famille', String(c.famille || ''), ctx, 'releves.comptes.famille');
            fiche.comptes.push(compte);
        });
        _poserTexte(fiche, 'remarque', r.remarque, ctx, 'releves.remarque');
        sortie.releves.push(fiche);
    });

    var document = {
        format: FORMAT_DOSSIER,
        version: 1,
        metadata: {
            auteur: ctx.pseudonyme,
            date_extraction: new Date().toISOString().split('T')[0],
            anonymise: true,
            anonymisation: {
                version: VERSION_ANONYMISATION,
                methode: 'Liste blanche de champs. Identifiant et surnom tirés au hasard, sans lien avec le DA ni le nom ; aucune table de correspondance. Noms connus remplacés dans les textes, puis relecture des passages douteux par une personne.',
                limites: [
                    'Ce fichier raconte le suivi d\'UNE personne : quelqu\'un qui la connaît peut la reconnaître à son parcours, même sans son nom.',
                    'Les textes libres ont été relus par une personne : un nom que les listes ne connaissaient pas peut y rester.',
                    'Les dates sont celles d\'origine.'
                ],
                ne_part_pas: [
                    'nom, prénom et DA', 'nom du service et de l\'établissement', 'cours de l\'élève', 'critères cochés et tampons',
                    'ce qui a été annulé ou retiré', 'identifiants du dossier dans l\'application', 'nom et courriel de l\'intervenant·e'
                ],
                cles_ecartees: [], champs_ecartes: []
            },
            application_version: (typeof window.VERSION_MAJEURE === 'string') ? window.VERSION_MAJEURE : 'inconnue'
        },
        dossier_aide: sortie
    };
    var session = { document: document, rapport: rapport };
    Object.defineProperty(session, '_secret', { value: { secret: secret, textes: ctx.textes, pseudonyme: ctx.pseudonyme }, enumerable: false });
    _dresserPassages(session);
    return session;
}

/**
 * Le nom, dans `document.groupes`, du groupe d'une lecture (`meta` : { trimestre, cours, groupe }) : sa lettre est
 * tirée au hasard, seul l'appel qui a construit la session la connaît. `null` si la session ne porte pas ce groupe.
 * Pour le portrait de fin de trimestre, qui lit UN groupe d'un fichier préparé pour tout le trimestre.
 */
function dossierDuGroupe(session, meta) {
    if (!session || !session._secret || !meta) throw new Error('Session inconnue');
    var lettre = session._secret.secret.lettres[_normaliserGroupe(meta.groupe)];
    if (!lettre) return null;
    var dossier = meta.trimestre + '-' + String(meta.cours || 'cours').replace(/[^\p{L}\p{N}-]+/gu, '-') + '-gr' + lettre;
    return session.document.groupes[dossier] ? dossier : null;
}

/* ===============================
   LE FICHIER DES SUIVIS LONGITUDINAUX (25 déc. 2026, lot B du suivi borné)
   ===============================
   Décisions de Grégoire (24 déc. 8 h 32 ; 25 déc. 13 h 50 à 13 h 54) : quand un suivi est à fermer, il est ANONYMISÉ dans
   un fichier à part, UN FICHIER PAR GESTE de fermeture, qui réunit les suivis fermés ce jour-là. Un même individu y couvre
   plusieurs trimestres sous UN code, tiré au hasard pour CE fichier : ce n'est pas celui du fichier de son trimestre, et
   rien ne relie les deux.
   Par suivi : la copie de son dossier d'origine (évaluations, présences, interventions, captures, indices, portfolio),
   puis, pour chaque cours visé, les notes obtenues, ou rien.
   Ne partent pas : nom, prénom, DA, programme, groupe d'origine, date d'inscription au suivi.
   Des interventions, les textes écrits pour tout un sous-groupe (description, observations) PARTENT depuis le 26 déc.
   2026 (décision de Grégoire), relus d'office : voir `_nettoyerTexteDeGroupe`. Ils peuvent nommer d'autres élèves que
   le moteur ne connaît plus une fois leur trimestre détruit : c'est la relecture qui les attrape.
*/
var FORMAT_SUIVIS = 'suivis-longitudinaux-anonymes';

var FICHE_INTERVENTION_DU_SUIVI = OBJET({
    date: V, type: V, niveauRai: V, titre: V, statut: V, objectifVise: V, criteresCibles: V, objectifsCibles: V,
    notesIndividuelles: PAR_DA(V),
    // 26 déc. 2026 : les textes du sous-groupe partent, relus d'office ; `analyse` ne porte que des comptes.
    description: TEXTE_DE_GROUPE, observations: TEXTE_DE_GROUPE, analyse: V
});
var CAPTURE_HEBDO_DU_SUIVI = OBJET({
    da: DA, dateSeance: V, numSemaine: V, A: V, A_cumulatif: V, A_ponctuel: V, C: V, P: V, E: V, pattern: V, rai: V
});
var CAPTURE_INTERVENTION_DU_SUIVI = OBJET({ date: V, type: V, titre: V, avant: V, apres: V });
var INDICES_DU_SUIVI = OBJET({ cp: V, assiduite: V, patternsRaI: V });

function _cleDeCours(texte) { return String(texte === null || texte === undefined ? '' : texte).replace(/\s+/g, '').toUpperCase(); }

/** Un dossier d'origine (un trimestre-cours) d'un suivi. `ici` : le lieu, qui porte le DA de l'élève. */
function _dossierDuSuivi(d, ctx, ici, regles) {
    function lieu(nom) { return { chemin: ici.chemin + '.' + nom, dossier: null, da: ici.da }; }
    var sortie = { trimestre: typeof d.trimestre === 'string' ? d.trimestre : null, statut: (typeof d.statut === 'string' || typeof d.statut === 'boolean') ? d.statut : null };
    sortie.cours_code = _nettoyerChaine(String(d.coursCode || ''), ctx, lieu('cours_code'), sortie, 'cours_code');
    sortie.cours_nom = _nettoyerChaine(String(d.coursNom || ''), ctx, lieu('cours_nom'), sortie, 'cours_nom');
    sortie.evaluations = _appliquer(LISTE(FICHE_EVALUATION), _preparerEvaluations(_liste(d.evaluations), [], regles), ctx, lieu('evaluations'), sortie, 'evaluations');
    sortie.presences = _appliquer(LISTE(FICHE_PRESENCE), _liste(d.presences), ctx, lieu('presences'), sortie, 'presences');
    sortie.interventions = _appliquer(LISTE(FICHE_INTERVENTION_DU_SUIVI), _liste(d.interventions), ctx, lieu('interventions'), sortie, 'interventions');
    var captures = d.snapshots || {};
    sortie.captures = {};
    sortie.captures.hebdomadaires = _appliquer(LISTE(CAPTURE_HEBDO_DU_SUIVI), _liste(captures.hebdomadaires), ctx, lieu('captures.hebdomadaires'), sortie.captures, 'hebdomadaires');
    sortie.captures.interventions = _appliquer(LISTE(CAPTURE_INTERVENTION_DU_SUIVI), _liste(captures.interventions), ctx, lieu('captures.interventions'), sortie.captures, 'interventions');
    sortie.indices = _appliquer(INDICES_DU_SUIVI, d.indices || {}, ctx, lieu('indices'), sortie, 'indices') || {};
    sortie.portfolio = _nettoyerValeur(d.portfolio === undefined ? null : d.portfolio, ctx, lieu('portfolio'), sortie, 'portfolio');
    return sortie;
}

/** Les notes obtenues ensuite : rangées sous chaque cours visé ; un cours visé resté vide porte une liste vide. */
function _resultatsDuSuivi(suivi, sortie, ctx, ici) {
    function fiche(r, parent, avecCours) {
        var f = { note: Number.isFinite(r.note) ? r.note : null };
        f.trimestre = _nettoyerChaine(String(r.trimestre || ''), ctx, { chemin: ici.chemin + '.resultats.trimestre', dossier: null, da: ici.da }, f, 'trimestre');
        if (avecCours) f.cours = _nettoyerChaine(String(r.cours || ''), ctx, { chemin: ici.chemin + '.resultats.cours', dossier: null, da: ici.da }, f, 'cours');
        parent.push(f);
    }
    var resultats = _liste(suivi.resultats).filter(function(r) { return r && typeof r === 'object'; });
    var pris = {};
    sortie.cours_vises = [];
    _liste(suivi.coursVises).forEach(function(c) {
        var vise = { resultats: [] };
        vise.cours = _nettoyerChaine(String(c || ''), ctx, { chemin: ici.chemin + '.cours_vises.cours', dossier: null, da: ici.da }, vise, 'cours');
        resultats.forEach(function(r, i) { if (_cleDeCours(r.cours) === _cleDeCours(c)) { pris[i] = true; fiche(r, vise.resultats, false); } });
        sortie.cours_vises.push(vise);
    });
    sortie.autres_resultats = [];
    resultats.forEach(function(r, i) { if (!pris[i]) fiche(r, sortie.autres_resultats, true); });
}

/** Les grilles et les échelles que les dossiers de ces suivis nomment, une fois chacune, avec leur trimestre. */
function _modelesDesSuivis(suivis, modeles, ctx) {
    var sortie = { grilles: [], echelles: [] };
    [['grilles', 'grillesIds', FICHE_GRILLE], ['echelles', 'echellesIds', FICHE_ECHELLE]].forEach(function(sorte) {
        var source = (modeles && _estUnObjet(modeles[sorte[0]])) ? modeles[sorte[0]] : {};
        var vus = {};
        suivis.forEach(function(s) {
            _liste(s.eleve.dossiers).forEach(function(d) {
                _liste(d && d[sorte[1]]).forEach(function(id) {
                    var repere = d.trimestre + ':' + id;
                    if (vus[repere] || !_estUnObjet(source[repere])) return;
                    vus[repere] = true;
                    var nette = _appliquer(sorte[2], source[repere], ctx, { chemin: 'modeles.' + sorte[0], dossier: null, da: null }, sortie[sorte[0]], sortie[sorte[0]].length);
                    if (nette && nette !== ECARTE) { nette.trimestre = d.trimestre; sortie[sorte[0]].push(nette); }
                });
            });
        });
    });
    return sortie;
}

/**
 * Le fichier anonymisé des suivis fermés d'un même geste. MOTEUR SEUL : rien n'est lu au stockage, rien n'est écrit.
 * @param {{suivis: Array<{eleve:Object, coursVises:string[], resultats:Array, motif:'complet'|'delai'}>, modeles?:Object}} entree
 *   `eleve` : la fiche du registre (da, nom, prenom, dossiers) ; `resultats` : ceux que l'écran montre ; `modeles` : ceux du registre.
 * @param {{pseudonyme:string, autresEleves?:Array<{da, prenom, nom}>, personnes?:Array, profilEnseignant?:Object, enseignants?:Array, regles?:Object, hasard?:Function}} options
 *   `autresEleves` : les élèves que l'appelant connaît et qui ne sont PAS dans le fichier ; leur nom devient « [élève] », leur DA est masqué.
 * @returns session { document, rapport } : la même que `construire` (relecture, contrôle, sceau).
 */
function construireSuivis(entree, options) {
    options = options || {};
    var suivis = _liste(entree && entree.suivis).filter(function(s) { return s && s.eleve && s.eleve.da !== undefined && s.eleve.da !== null && String(s.eleve.da).trim() !== ''; });
    if (suivis.length === 0) throw new Error('Aucun suivi à anonymiser');
    var regles = _regles(options);
    var dedans = {};
    suivis.forEach(function(s) { dedans[String(s.eleve.da).trim()] = true; });
    var autres = _liste(options.autresEleves).filter(function(e) { return e && !dedans[String(e.da).trim()]; });
    var lecture = { meta: { trimestre: 'suivis' }, donnees: {
        suivis_groupeEtudiants: suivis.map(function(s) { return { da: s.eleve.da, prenom: s.eleve.prenom || '', nom: s.eleve.nom || '' }; }),
        profilEnseignant: options.profilEnseignant, enseignants: options.enseignants
    } };
    var secret = _preparerSecret([lecture], {
        personnes: _liste(options.personnes).concat(autres.map(function(e) { return { prenom: e.prenom, nom: e.nom, role: 'eleve' }; })),
        dasAMasquer: autres.map(function(e) { return String(e.da).trim(); }).filter(Boolean)
    }, options.hasard);
    var rapport = {
        clesParties: [], clesEcartees: [], champsEcartes: [], passages: [], _champs: {},
        comptes: { eleves: suivis.length, groupes: 0, dasRemplaces: 0, fichesSansEleve: 0, masques: { courriel: 0, lien: 0, numero: 0 } }
    };
    var ctx = { secret: secret, rapport: rapport, textes: [], pseudonyme: _validerPseudonyme(options.pseudonyme, secret) };

    // L'ordre du fichier est l'ordre tiré, jamais celui du registre (alphabétique).
    var sortis = suivis.slice().sort(function(a, b) { return _rang(ctx, String(a.eleve.da).trim()) - _rang(ctx, String(b.eleve.da).trim()); })
        .map(function(s, n) {
            var da = String(s.eleve.da).trim();
            var e = secret.parDA[da];
            var ici = { chemin: 'suivis[' + n + ']', da: da };
            var sortie = { id: e.id, surnom: e.surnom, ferme: s.motif === 'delai' ? 'delai' : 'complet', dossiers: [] };
            _liste(s.eleve.dossiers).slice()
                .sort(function(a, b) { return String(a && a.trimestre) < String(b && b.trimestre) ? -1 : (String(a && a.trimestre) > String(b && b.trimestre) ? 1 : 0); })
                .forEach(function(d, i) { if (_estUnObjet(d)) sortie.dossiers.push(_dossierDuSuivi(d, ctx, { chemin: ici.chemin + '.dossiers[' + i + ']', da: da }, regles)); });
            _resultatsDuSuivi(s, sortie, ctx, ici);
            return sortie;
        });
    var modeles = _modelesDesSuivis(suivis, entree.modeles, ctx);

    rapport.champsEcartes = Object.keys(rapport._champs).sort().map(function(k) { return { champ: k.replace(/\[\d+\]/g, ''), fois: rapport._champs[k] }; });
    delete rapport._champs;
    var champs = {};
    rapport.champsEcartes.forEach(function(c) { champs[_nettoyerCle(c.champ, ctx)] = true; });

    var document = {
        format: FORMAT_SUIVIS,
        version: 1,
        metadata: {
            auteur: ctx.pseudonyme,
            date_extraction: new Date().toISOString().split('T')[0],
            anonymise: true,
            anonymisation: {
                version: VERSION_ANONYMISATION,
                methode: 'Liste blanche de champs. Identifiant et surnom tirés au hasard pour ce fichier, sans lien avec le DA, le nom ni un autre fichier ; aucune table de correspondance. Noms connus remplacés dans les textes, puis relecture des passages douteux par une personne.',
                limites: [
                    'Chaque suivi raconte le parcours d\'UNE personne sur plusieurs trimestres : quelqu\'un qui la connaît peut la reconnaître à ce parcours, même sans son nom, surtout si le fichier compte peu de suivis.',
                    'Les textes libres ont été relus par une personne : un nom que les listes ne connaissaient pas peut y rester.',
                    'Les textes d\'une intervention écrits pour tout un sous-groupe ont été relus en entier par une personne : le nom d\'un·e élève que Luciole ne connaissait plus peut y rester.',
                    'Les dates, les trimestres et les codes de cours sont ceux d\'origine.'
                ],
                ne_part_pas: [
                    'nom, prénom et DA', 'programme d\'études', 'groupe d\'origine', 'date d\'inscription au suivi',
                    'copies et fichiers remis',
                    'nom, courriel et établissement de l\'enseignant·e'
                ],
                cles_ecartees: [], champs_ecartes: Object.keys(champs).sort()
            },
            application_version: (typeof window.VERSION_MAJEURE === 'string') ? window.VERSION_MAJEURE : 'inconnue'
        },
        suivis: sortis,
        modeles: modeles
    };
    var session = { document: document, rapport: rapport };
    Object.defineProperty(session, '_secret', { value: { secret: secret, textes: ctx.textes, pseudonyme: ctx.pseudonyme }, enumerable: false });
    _dresserPassages(session);
    return session;
}

window.CodexDataAnonyme = {
    VERSION_ANONYMISATION: VERSION_ANONYMISATION,
    MASQUES: MASQUES,
    MOTIFS: MOTIFS,
    construire: construire,
    construireSurPlace: construireSurPlace,   // réécrire un trimestre clos dans Luciole (1.325, 2 janv. 2027)
    clesDetruitesSurPlace: function() { return Object.keys(DETRUITES_SUR_PLACE); },
    construireDossier: construireDossier,   // le fichier d'UN dossier d'aide (23 déc. 2026)
    FORMAT_DOSSIER: FORMAT_DOSSIER,
    construireSuivis: construireSuivis,     // le fichier des suivis longitudinaux fermés d'un même geste (25 déc. 2026)
    FORMAT_SUIVIS: FORMAT_SUIVIS,
    appliquerRelecture: appliquerRelecture,
    controler: controler,
    sceller: sceller,
    dossierDuGroupe: dossierDuGroupe,
    // Pour les bancs et pour le rapport : la liste blanche telle qu'elle est.
    clesPermises: function() { return CLES.map(function(c) { return c.nom; }); },
    surnomsPossibles: function() { return { animaux: ANIMAUX.slice(), qualites: QUALITES.slice(), nombres: 90 }; }
};

})();
