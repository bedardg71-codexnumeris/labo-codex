/**
 * LE BANC D'ÉQUIVALENCE DE LA CUMULATIVE (temps 1 du lot « la cumulative dans le calcul unique », 4 déc. 2026).
 *
 * Ce module porte les ENTRÉES du banc (corpus, élèves, pratiques) et la LECTURE d'un résultat (sa signature). Il ne
 * porte aucune valeur attendue : les valeurs figées vivent dans
 * `tests/fixtures/equivalence-cumulative-2026-12-04/constantes.json`, écrites une fois avec le calcul d'AVANT le lot
 * (`PratiqueSommative.calculerPerformance` et `decrireCalcul`, `PratiqueConfigurable._appliquerVerrousSommatifs`) et
 * jamais recalculées par le code que le banc juge.
 *
 * ⚠ Le harnais monte les modules RÉELS (le bac de la sentinelle du 28 oct. sur la construction de la note) : le
 * registre, la cumulative, la configurable, le gestionnaire, portfolio.js, le profil et l'export des résultats. Une
 * session qui déplace le calcul dans un autre fichier ajoute ce fichier à `MODULES` : c'est permis, changer une entrée
 * ou une constante ne l'est pas.
 *
 * Noms d'élèves : aucun. Les élèves sont des DA fictifs (2000001 à 2000010).
 */
import { monter, storeBase, clone } from './bac-suivi.js';

export const ID_PRATIQUE = 'cum-banc';

/** Les modules du calcul, dans l'ordre de chargement. */
export const MODULES = ['js/interpretation-config.js', 'js/contexte-qualification.js', 'js/gabarits-utils.js', 'js/evaluation-jetons.js',
    'js/entites/production-diagnostique.js', 'js/pratiques/pratique-configurable.js',
    'js/pratiques/pratique-registre.js', 'js/pratiques/pratique-manager.js', 'js/pratiques/pratique-sommative.js',
    'js/pratiques/pratique-pan-standards.js', 'js/pratiques/pratique-pan-specifications.js',
    'js/pratiques/denotation-jugements.js', 'js/portfolio.js', 'js/indices.js', { chemin: 'js/saisie-presences.js', internes: [] },
    'js/profil-etudiant-actions.js', 'js/profil-etudiant-calculs.js', 'js/profil-etudiant-helpers.js', 'js/snapshots.js', 'js/export-resultats-finaux.js'];
const OBJETS_EXPORTES = ['PratiqueManager', 'denotationJugements', 'modalitesEvaluation', 'profilActuelDA', 'etudiantsListeCache', 'PRATIQUE_DEFAUT',
    'SEUILS_PAR_DEFAUT', '__audit', 'ProductionDiagnostique', '_exportResultats'];

const ECHELLE = { id: 'E0', nom: 'IDME banc', seuilMaitrise: 'M', niveaux: [
    { code: 'I', nom: 'Insuffisant', min: 0, max: 64, valeurCalcul: 40 }, { code: 'D', nom: 'En développement', min: 65, max: 74, valeurCalcul: 65 },
    { code: 'M', nom: 'Maîtrisé', min: 75, max: 84, valeurCalcul: 75 }, { code: 'E', nom: 'Étendu', min: 85, max: 100, valeurCalcul: 100 }
] };
const niveauDe = (n) => (n >= 85 ? 'E' : n >= 75 ? 'M' : n >= 65 ? 'D' : 'I');

/* ------------------------------------------------------------------
   LES CORPUS — les productions sont rangées hors de l'ordre des numéros (l'ordre de stockage ne suit rien).
   `P3` s'intitule « Examen » : c'est l'évaluation que les verrous nomment.
   ------------------------------------------------------------------ */

const prod = (id, type, ponderation, extra) => Object.assign({ id, titre: id === 'P3' ? 'Examen' : id, type, coursId: 'GC1' },
    ponderation === undefined ? {} : { ponderation }, extra || {});
const FORMATIVE = prod('F1', 'examen-formatif', 0);
const DIAGNOSTIQUE = prod('D1', 'travail', 5, { diagnostique: true });
const TERMINALE = prod('T', 'terminale', 40);

export const CORPUS = {
    // Pondérations inégales, un travail formatif (0), une diagnostique, une terminale à 40.
    BASE: () => [prod('P3', 'examen', 20), prod('P1', 'travail', 10), TERMINALE, prod('P2', 'travail', 15), FORMATIVE,
        prod('P4', 'travail', 15), DIAGNOSTIQUE],
    // Sans terminale.
    SANS_T: () => [prod('P3', 'examen', 20), prod('P1', 'travail', 10), prod('P2', 'travail', 15), FORMATIVE, prod('P4', 'travail', 15), DIAGNOSTIQUE],
    // Pondérations égales partout, terminale comprise.
    EGALES: () => [prod('P3', 'examen', 20), prod('P1', 'travail', 20), prod('T', 'terminale', 20), prod('P2', 'travail', 20), FORMATIVE,
        prod('P4', 'travail', 20), DIAGNOSTIQUE],
    // Pondérations absentes ou mal écrites : champ absent, chaîne vide, null, nombre en chaîne, texte.
    VIDES: () => [prod('P3', 'examen', '25'), prod('P1', 'travail', undefined), prod('T', 'terminale', null), prod('P2', 'travail', ''), FORMATIVE,
        prod('P4', 'travail', 'abc'), DIAGNOSTIQUE],
    // Un cours à artefacts sous une cumulative : conteneur à 60, un artefact sans pondération, un à 0, une facultative.
    ARTEFACTS: () => [prod('PF', 'portfolio', 60), prod('P3', 'examen', 20), prod('P1', 'artefact-portfolio', undefined), TERMINALE,
        prod('P2', 'artefact-portfolio', 0), FORMATIVE, prod('P4', 'travail', 15, { facultatif: true }), DIAGNOSTIQUE],
    // Toutes les pondérations à 0 : la note ne se construit pas.
    TOUT_ZERO: () => [prod('P3', 'examen', 0), prod('P1', 'travail', 0), prod('T', 'terminale', 0), prod('P2', 'travail', 0), FORMATIVE,
        prod('P4', 'travail', 0), DIAGNOSTIQUE]
};

/* ------------------------------------------------------------------
   LES ÉLÈVES — chacun porte un cas. Les copies sont listées dans l'ORDRE DE STOCKAGE voulu.
   [production, note, champs en plus]. Le jour (`j`) fixe la date ; sans `j`, le rang de la copie.
   ------------------------------------------------------------------ */

export const ELEVES = {
    // Toutes les copies, notes distinctes, terminale notée, le formatif et la diagnostique évalués.
    2000001: [['P1', 72], ['P2', 85], ['P3', 64], ['P4', 90], ['F1', 55], ['T', 88], ['D1', 99]],
    // Égalités : trois notes égales, trois dates égales, stockées hors de l'ordre des numéros ; pas de terminale.
    2000002: [['P4', 80, { j: 5 }], ['P2', 80, { j: 5 }], ['P3', 80, { j: 5 }], ['P1', 70, { j: 2 }]],
    // Des manques : P2 sans copie ; P4 « non remis » enregistrée à 0 ; P1 « non reçu » sans note.
    2000003: [['P1', null, { statutRemise: 'non-recu' }], ['P3', 75], ['P4', 0, { statutRemise: 'non-remis' }], ['T', 70]],
    // Non recevables : P1 (plagiat), P4 (IA) et la terminale (plagiat) valent 0.
    2000004: [['P1', 90, { statutIntegrite: 'plagiat' }], ['P2', 77], ['P3', 69], ['P4', 74, { statutIntegrite: 'ia' }],
        ['T', 95, { statutIntegrite: 'plagiat' }]],
    // Reprises : P1 remplacée par une reprise qui compte ; P2 dont la reprise est un brouillon (l'originale compte) ;
    // P3 en brouillon seul ; P4 « travail en cours » ; la terminale doublée d'une copie réconciliée (#360) ;
    // le formatif de portée nulle.
    2000005: [
        ['P1', 50, { id: 'R-o1', remplaceeParId: 'R-r1' }], ['P1', 83, { id: 'R-r1', repriseDeId: 'R-o1' }],
        ['P2', 62, { id: 'R-o2', remplaceeParId: 'R-r2' }], ['P2', 95, { id: 'R-r2', repriseDeId: 'R-o2', verrouillee: false }],
        ['P3', 99, { verrouillee: false }],
        ['P4', 80, { travailEnCours: true }],
        ['F1', 74, { ponderationCouverte: 0 }],
        ['T', 40, { id: 'R-dT', remplaceeParId: 'R-vT', reconcilieParDoublon: true }], ['T', 79, { id: 'R-vT' }]
    ],
    // Peu de copies : une production et le formatif.
    2000006: [['P2', 71], ['F1', 84]],
    // La terminale seule.
    2000007: [['T', 77]],
    // Le formatif et la diagnostique seuls : aucune copie pondérée.
    2000008: [['F1', 95], ['D1', 60]],
    // Une copie dont la production n'existe plus, une copie sans date d'évaluation, un examen sous le seuil des verrous.
    2000009: [['P-disparue', 66], ['P1', 91, { sansDate: true }], ['P3', 58], ['P4', 88]],
    // L'examen juste au seuil des verrous (60), une terminale sous 50, le reste haut.
    2000010: [['P3', 60], ['P1', 96], ['P2', 94], ['P4', 92], ['T', 45]]
};

/** Les copies du banc. `forme` : « points » (des critères en points) ou « niveaux » (un niveau converti). */
function evaluationsDuCas(forme, productions) {
    const ids = productions.map(p => p.id);
    const evaluations = [];
    Object.keys(ELEVES).forEach(da => {
        ELEVES[da].forEach(([pid, note, extra], i) => {
            if (pid !== 'P-disparue' && !ids.includes(pid)) return;   // la production n'est pas dans ce corpus
            const x = Object.assign({}, extra || {});
            const jour = x.j === undefined ? 10 + i : 10 + x.j;
            delete x.j;
            const e = {
                id: 'E' + da + '-' + i, etudiantDA: da, productionId: pid, noteFinale: note,
                verrouillee: true, ponderationCouverte: 100, statutIntegrite: 'recevable', statutRemise: 'evalue',
                remplaceeParId: null, coursId: 'GC1', groupe: '01',
                dateEvaluation: '2026-10-' + String(jour).padStart(2, '0') + 'T12:00:00.000Z'
            };
            if (forme === 'points') {
                Object.assign(e, { niveauFinal: '--', criteres: [{ critereId: 'c1', critereNom: 'Contenu', points: note === null ? 0 : note, pointsMax: 100 }] });
            } else {
                Object.assign(e, { niveauFinal: note === null ? '--' : niveauDe(note), echelleId: 'E0',
                    criteres: [{ critereId: 'c1', critereNom: 'Contenu', niveauSelectionne: note === null ? null : niveauDe(note), ponderation: 100 }] });
            }
            if (x.sansDate) { delete e.dateEvaluation; e.dateCreation = '2026-10-01T08:00:00.000Z'; delete x.sansDate; }
            Object.assign(e, x);
            if (x.id) e.id = da + '-' + x.id;
            if (x.remplaceeParId) e.remplaceeParId = da + '-' + x.remplaceeParId;
            if (x.repriseDeId) e.repriseDeId = da + '-' + x.repriseDeId;
            evaluations.push(e);
        });
    });
    return evaluations;
}

/* ------------------------------------------------------------------
   LES PRATIQUES — toutes de type « sommative ». `null` : aucune entrée de bibliothèque, le pointeur « sommative » nu.
   ------------------------------------------------------------------ */

const verrou = (evaluation, comparateur, seuil, consequence) => ({ type: 'double_verrou', condition: { evaluation, comparateur, seuil }, consequence });
const som = (extra, configuration) => Object.assign({ id: ID_PRATIQUE, nom: 'Cumulative du banc', type: 'sommative',
    calcul_note: { methode: 'moyenne_ponderee' }, dansBibliotheque: true, configuration: configuration || {} }, extra || {});

export const PRATIQUES = {
    'codee': () => null,
    'configurable': () => som(),
    // Le clone du gabarit `SOM-simple` (#762) : pas de `calcul_note`, le type dans la configuration.
    'gabarit': () => ({ id: ID_PRATIQUE, nom: 'Modèle cumulatif du banc', dansBibliotheque: true, configuration: { type: 'sommative' } }),
    // La forme d'import `.config` (#712).
    'forme-config': () => ({ id: ID_PRATIQUE, nom: 'Cumulative importée du banc', dansBibliotheque: true,
        config: { id: ID_PRATIQUE, nom: 'Cumulative importée du banc', type: 'sommative', calcul_note: { methode: 'moyenne_ponderee' } } }),
    'finales': () => som({}, { notesFinales: true }),
    // Le verrou tel que l'assistant l'écrit (`configuration.conditions_speciales`), le titre écrit autrement.
    'verrou-assistant': () => som({}, { conditions_speciales: [verrou('  EXAMEN ', '<', 60, { action: 'echec', note_max: 55 })] }),
    'verrou-assistant-finales': () => som({}, { notesFinales: true, conditions_speciales: [verrou('Examen', '<', 60, { action: 'echec', note_max: 55 })] }),
    // Le verrou tel qu'un gabarit le porte (`calcul_note.conditions_speciales`), au seuil compris, qui plafonne.
    'verrou-gabarit': () => som({ calcul_note: { methode: 'moyenne_ponderee',
        conditions_speciales: [verrou('Examen', '<=', 60, { action: 'plafonner', valeur: 50 })] } }),
    // Le double verrou : l'examen et la terminale, chacun son plafond.
    'verrou-double': () => som({}, { conditions_speciales: [verrou('Examen', '<', 60, { action: 'echec', note_max: 55 }),
        verrou('T', '<', 50, { action: 'plafonner', valeur: 45 })] }),
    // Un échec sans plafond écrit, et un plafond de 0 (E10 : lu 55).
    'verrou-sans-plafond': () => som({}, { conditions_speciales: [verrou('Examen', '<', 70, { action: 'echec' }),
        verrou('T', '<', 80, { action: 'echec', note_max: 0 })] }),
    // Des verrous qui ne mordent pas : évaluation inconnue, nom vide, comparateurs « au-dessus », action inconnue, règle d'un autre type.
    'verrou-inerte': () => som({}, { conditions_speciales: [verrou('Examen oral', '<', 100, { action: 'echec', note_max: 10 }),
        verrou('', '<', 100, { action: 'echec', note_max: 10 }), verrou('Examen', '>', 100, { action: 'echec', note_max: 10 }),
        verrou('Examen', '>=', 101, { action: 'plafonner', valeur: 10 }), verrou('Examen', '<', 100, { action: 'autre' }),
        { type: 'plafonnement', condition: { texte: 'Examen non remis' }, consequence: { note_max: 10 } }] }),
    // Un verrou « au-dessus » qui mord : l'examen à 60 ou plus plafonne à 65.
    'verrou-au-dessus': () => som({}, { conditions_speciales: [verrou('Examen', '>=', 60, { action: 'plafonner', valeur: 65 })] }),
    // Des jetons de reprise déclarés : la règle des familles dit « hybride » ; le calcul reste celui du type.
    'jetons-reprise': () => som({ jetons: { actif: true, delai: { nombre: 0 }, reprise: { nombre: 1 }, repriseCiblee: { actif: false } } }),
    'jetons-plat': () => som({ jetons: { nombre: 2, delaiDuree: 2, repriseOriginale: 'archiver' } }),
    // Des jetons de délai seuls : cumulative.
    'jetons-delai': () => som({ jetons: { actif: true, delai: { nombre: 2, dureeJours: 2 }, reprise: { nombre: 0 }, repriseCiblee: { actif: false } } }),
    'jetons-refuses': () => som({ jetons: { actif: false } }),
    // Des productions écartées pour tout le groupe.
    'exclues': () => som({}, { productionsExclues: ['P4', 'F1', 'P-inconnue'] }),
    // Les restes d'une ancienne configuration : sélection, deux blocs, remplacement, plafonnement, portfolio.
    'restes': () => som({ reglesSpeciales: ['remplacement', 'plafonnement'] }, {
        portfolio: { utiliser: true, methodeSelection: 'meilleurs', nombreARetenir: 2, minimumCompletion: 6,
            reglesConformite: { actif: true, plafonds: [{ deficit: 1, seuilMax: 50, niveauCode: 'I', echec: false }] } },
        categories: { actif: true, selection: { nombreARetenir: 2, ponderation: 65 }, obligatoires: { ponderation: 35, nonRemise: 'zero', repartition: 'egales' } },
        reprises: { type: 'remplacement' }, particularites: { doubleVerrou: true } })
};

/** La matrice : une liste de cas { nom, corpus, forme, pratique }. */
export function matrice() {
    const cas = [];
    const ajouter = (corpus, forme, pratique) => cas.push({ nom: [corpus, forme, pratique].join(' · '), corpus, forme, pratique });
    ['points', 'niveaux'].forEach(forme => {
        Object.keys(PRATIQUES).forEach(pratique => ajouter('BASE', forme, pratique));
        ['SANS_T', 'EGALES', 'VIDES', 'ARTEFACTS', 'TOUT_ZERO'].forEach(corpus =>
            ['codee', 'configurable', 'finales', 'verrou-double', 'jetons-reprise', 'exclues'].forEach(pratique => ajouter(corpus, forme, pratique)));
    });
    return cas;
}

/* ------------------------------------------------------------------
   LE HARNAIS ET LA SIGNATURE
   ------------------------------------------------------------------ */

/** Monte la chaîne du calcul sur un cas, et fait la passe d'indices ; rend le bac. */
export function monterLeCas(cas) {
    const pratique = PRATIQUES[cas.pratique]();
    const productions = CORPUS[cas.corpus]();
    const store = storeBase();
    store.test_groupeEtudiants = Object.keys(ELEVES).map(da => ({ da, nom: 'Nom' + da, prenom: 'Prenom' + da, groupe: '01', coursId: 'GC1', statut: 'actif' }));
    store.test_groupesCours[0].pratiqueId = pratique ? pratique.id : 'sommative';
    store.test_pratiquesConfigurables = pratique ? [clone(pratique)] : [];
    store.test_echellesTemplates = [clone(ECHELLE)];
    store.test_productions = clone(productions.map(p => JSON.parse(JSON.stringify(p))));
    store.test_evaluationsSauvegardees = clone(evaluationsDuCas(cas.forme, productions));
    store.test_jugementsDenotation = {};
    let win = null;
    const classe = (nom) => function (config) { return new win[nom](config); };
    const b = monter(store, {
        modules: MODULES, objetsExportes: OBJETS_EXPORTES, aujourdhui: '2026-12-04',
        globaux: {
            PratiqueConfigurable: classe('PratiqueConfigurable'), PratiqueSommative: classe('PratiqueSommative'), PratiquePANStandards: classe('PratiquePANStandards'),
            PratiquePanSpecifications: classe('PratiquePanSpecifications'),
            obtenirEcheanceEffective: (production) => ({ date: production.dateEcheance || null, assignee: true }),
            resoudreModeleParId: (type, id) => { const l = store['test_' + (type === 'echelle' ? 'echellesTemplates' : 'grillesTemplates')] || []; return clone(l.find(m => m && m.id === id) || null); },
            obtenirInterventionsEtudiant: () => [], aDesInfosConfidentielles: () => false
        }
    });
    win = b.win;
    win.calculerEtStockerIndicesCP();
    return Object.assign(b, { pratiqueId: pratique ? pratique.id : 'sommative', pratiqueDonnees: pratique });
}

const ABREGE_SORT = { compte: 'c', ecarte: 'e', remplace: 'r' };
const texte = (v) => (v === null || v === undefined ? '' : String(v));

/**
 * La signature d'UN·E élève : ce que le banc fige. La note en nombres exacts à chaque point où elle se lit (l'indice P
 * de la pratique, le récit, le Comparateur et l'export, l'indice stocké), les productions comptées dans leur ordre, le
 * récit entier (production, sort, note, pondération, part, niveau, en points, date, phrase), la formule, le plafond.
 */
export function signature(b, da) {
    const win = b.win;
    const instance = win.obtenirPratiqueParId(b.pratiqueId);
    const sim = win.simulerIndices(da, b.pratiqueId);
    const stocke = b.store.test_indicesCP && b.store.test_indicesCP[da] && b.store.test_indicesCP[da].actuel;
    const recit = sim ? sim.recit : null;
    const ex = win._exportResultats;
    const ligne = ex.construireLignesSynthese([{ da, nom: 'X', prenom: 'Y' }],
        { pratiqueId: b.pratiqueId, notesFinales: ex.notesFinaliseesDe(b.pratiqueId) }, (x, id) => win.simulerIndices(x, id))[0];
    const details = win.calculerDetailsNoteFinale(da);
    return {
        p: instance ? instance.calculerPerformance(da) : 'SANS INSTANCE',
        comparateur: sim ? [sim.P, sim.noteFinale, sim.noteConstructible, sim.causeNonConstructible || null, sim.C] : null,
        stocke: stocke ? [stocke.P, stocke.noteConstructible === undefined ? null : stocke.noteConstructible, stocke.C, stocke.pratique] : null,
        recitNote: recit ? recit.synthese.noteFinale : null,
        formule: recit ? recit.synthese.formuleTexte : null,
        plafond: recit ? recit.synthese.plafonnement : null,
        entete: recit ? [recit.famille, recit.pratiqueNom] : null,
        comptees: recit ? recit.resultats.filter(r => r.sort === 'compte').map(r => r.productionId || r.label) : null,
        recit: recit ? recit.resultats.map(r => [r.label, ABREGE_SORT[r.sort] || r.sort, texte(r.note), texte(r.ponderation), texte(r.poids),
            texte(r.niveau), r.enPoints ? 'pts' : 'niv', texte(r.date).slice(0, 10), r.detail].join('|')) : null,
        export: [ligne[8], ligne[9], ligne[10]],
        profil: details === null || details === undefined ? null : [details.noteFinale, details.erreur || null]
    };
}

/** Ce que le cas dit de la pratique, une fois : la clé de méthode, le code de l'instance, la famille déduite. */
export function signatureDeLaPratique(b) {
    const win = b.win;
    const instance = win.obtenirPratiqueParId(b.pratiqueId);
    const famille = win.familleDeduiteParId(b.pratiqueId);
    return {
        methodeCle: b.pratiqueDonnees ? win.methodeDeCalculDeLaPratique(b.pratiqueDonnees) : null,
        code: instance && typeof instance.obtenirCode === 'function' ? instance.obtenirCode() : null,
        famille: famille ? [famille.type, famille.cle, famille.sigle, famille.motif] : null
    };
}

/** L'ordre des champs d'une signature compacte (le fichier de constantes la range ainsi). */
export const CHAMPS_COMPACTS = ['p', 'comparateur', 'stocke', 'recitNote', 'formule', 'plafond', 'entete', 'comptees', 'recit', 'export', 'profil'];

/** La signature compacte : un tableau dans l'ordre de `CHAMPS_COMPACTS`. */
export function compacter(sig) {
    return CHAMPS_COMPACTS.map(champ => sig[champ]);
}

/** Les signatures d'un cas : `{ pratique, eleves: { da: signature compacte } }`. */
export function signaturesDuCas(cas) {
    const b = monterLeCas(cas);
    try {
        const eleves = {};
        Object.keys(ELEVES).forEach(da => { eleves[da] = compacter(signature(b, da)); });
        return { pratique: signatureDeLaPratique(b), eleves };
    } finally {
        b.restaurerHorloge();
    }
}
