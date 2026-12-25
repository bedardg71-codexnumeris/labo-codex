/**
 * Le bac du banc « évaluée puis Non reçu » (#738, le reste ; lot A de la 1.293, 23 déc. 2026).
 * Les modules RÉELS du calcul (bac du Suivi, même montage que la sentinelle de la copie non recevable du 28 oct.), les
 * jeux d'essai des familles, et le fichier de mesure à coller à la console, joué sur le faux `window` du bac.
 * Élèves fictifs : Alice porte la copie évaluée puis repassée « Non reçu » ; Boréal, témoin, a tout remis.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { monter, storeBase, clone, RACINE } from './bac-suivi.js';

export const DA = { ALICE: '2000001', BOREAL: '2000002' };
export const FIN = '2026-06-30';

const E0 = { id: 'E0', nom: 'IDME0 banc', seuilMaitrise: 'M', niveaux: [
    { code: 'I', nom: 'Insuffisant', min: 0, max: 64, valeurCalcul: 40, couleur: '#aa0000' }, { code: 'D', nom: 'En développement', min: 65, max: 74, valeurCalcul: 65, couleur: '#aa8800' },
    { code: 'M', nom: 'Maîtrisé', min: 75, max: 84, valeurCalcul: 75, couleur: '#00aa00' }, { code: 'E', nom: 'Étendu', min: 85, max: 100, valeurCalcul: 100, couleur: '#0000aa' }
] };
const niveau = (n) => (n >= 85 ? 'E' : n >= 75 ? 'M' : n >= 65 ? 'D' : 'I');
export const ev = (da, prodId, note, extra) => Object.assign({
    id: 'EV-' + da + '-' + prodId, etudiantDA: da, productionId: prodId, noteFinale: note, niveauFinal: niveau(note), echelleId: 'E0', ponderationCouverte: 100,
    verrouillee: true, coursId: 'GC1', groupe: '01', dateEvaluation: '2026-05-20T12:00:00.000Z', statutIntegrite: 'recevable', statutRemise: 'evalue', criteres: []
}, extra || {});

/** La copie telle que l'écran l'enregistre : évaluée, verrouillée, note intacte, le menu de remise remis à « Non reçu ». */
export const NON_RECU = { statutRemise: 'non-recu' };
export const marquer = (evaluations, da, prodId, statut = NON_RECU) =>
    evaluations.map(e => (e.etudiantDA === da && e.productionId === prodId ? Object.assign({}, e, statut) : e));
export const retirer = (evaluations, da, prodId) => evaluations.filter(e => !(e.etudiantDA === da && e.productionId === prodId));

/* ------------------------------------------------------------------ Cumulative */
export const PRODUCTIONS_SOM = [
    { id: 'P1', titre: 'Dissertation', type: 'travail', ponderation: 40, dateEcheance: '2026-02-01', coursId: 'GC1' },
    { id: 'P2', titre: 'Examen', type: 'examen', ponderation: 60, dateEcheance: '2026-03-15', coursId: 'GC1' }
];
export const COPIES_SOM = [ev(DA.ALICE, 'P1', 87.5), ev(DA.ALICE, 'P2', 90), ev(DA.BOREAL, 'P1', 62), ev(DA.BOREAL, 'P2', 71)];
export function pratiqueSOM(regle, verrou) {
    const p = { id: 'som-banc', nom: 'SOM banc', type: 'sommative', calcul_note: { methode: 'moyenne_ponderee' }, dansBibliotheque: true, configuration: { approcheEvaluation: 'sommative' } };
    if (regle) p.configuration.sortNonRemis = regle;
    if (verrou) p.calcul_note.conditions_speciales = [{ type: 'double_verrou', condition: { evaluation: 'Dissertation', comparateur: '<', seuil: 60 }, consequence: { action: 'echec', note_max: 55 } }];
    return p;
}

/* ------------------------------------------------------------------ Spécifications */
export const PRODUCTIONS_SPE = [
    { id: 'D1', titre: 'Dissertation 1', type: 'dissertation', dateEcheance: '2026-02-01', coursId: 'GC1' },
    { id: 'X1', titre: 'Examen 1', type: 'examen', dateEcheance: '2026-02-15', coursId: 'GC1' },
    { id: 'D2', titre: 'Dissertation 2', type: 'dissertation', dateEcheance: '2026-03-15', coursId: 'GC1' },
    { id: 'F1', titre: 'Dossier', type: 'dossier', dateEcheance: '2026-04-01', coursId: 'GC1' }
];
export const COPIES_SPE = [ev(DA.ALICE, 'D1', 80), ev(DA.ALICE, 'X1', 90), ev(DA.ALICE, 'D2', 87.5), ev(DA.ALICE, 'F1', 72),
    ev(DA.BOREAL, 'D1', 71)];
export const PRATIQUE_SPE = { id: 'spe-banc', nom: 'SPE banc', type: 'specifications', calcul_note: { methode: 'specifications' }, dansBibliotheque: true,
    configuration: { type: 'specifications',
        typesTravaux: [{ id: 'dissertation', nom: 'Dissertation', seuilAcceptable: 70 }, { id: 'examen', nom: 'Examen', seuilAcceptable: 70 }, { id: 'dossier', nom: 'Dossier', seuilAcceptable: 70 }],
        tableBundles: [
            { noteFixe: 100, label: 'A', requis: { dissertation: 2, examen: 1, dossier: 1 } },
            { noteFixe: 80, label: 'B', requis: { dissertation: 2, examen: 1 } },
            { noteFixe: 60, label: 'C', requis: { dissertation: 1, examen: 1 } },
            { noteFixe: 50, label: 'F', requis: null }
        ] } };

/* ------------------------------------------------------------------ Hybride (`standards`) : six artefacts, une terminale */
const ECHEANCES = { A1: '2026-02-01', A2: '2026-02-15', A3: '2026-03-01', A4: '2026-03-15', A5: '2026-04-01', A6: '2026-04-15', T1: '2026-05-01' };
export const CATEGORIES = { A1: 'selection', A2: 'selection', A3: 'selection', A4: 'selection', A5: 'obligatoire', A6: 'obligatoire' };
export function productionsSTD(categories = null) {
    const l = [{ id: 'PF', titre: 'Portfolio', type: 'portfolio', ponderation: 60, coursId: 'GC1' }];
    ['A1', 'A2', 'A3', 'A4', 'A5', 'A6'].forEach((id, i) => l.push(Object.assign({ id, titre: 'Artefact ' + (i + 1), type: 'artefact-portfolio', numero: i + 1,
        ponderation: 0, dateEcheance: ECHEANCES[id], coursId: 'GC1' }, categories ? { categorie: categories[id] } : {})));
    l.push({ id: 'T1', titre: 'Analyse finale', type: 'terminale', numero: 7, ponderation: 40, dateEcheance: ECHEANCES.T1, coursId: 'GC1' });
    return l;
}
const NOTES_STD = { [DA.ALICE]: { A1: 60, A2: 70, A3: 88, A4: 92, A5: 75, A6: 80, T1: 82 }, [DA.BOREAL]: { A1: 90, A2: 55, A3: 72, A4: 66, A5: 95, A6: 70, T1: 68 } };
export const COPIES_STD = [];
for (const da of [DA.ALICE, DA.BOREAL]) for (const [p, n] of Object.entries(NOTES_STD[da])) COPIES_STD.push(ev(da, p, n));
export function pratiqueSTD({ hybride = false, notesFinales = false, methodeSelection = 'meilleurs', minimumCompletion = 1 } = {}) {
    return { id: 'std-banc', nom: 'STD banc', type: 'standards', calcul_note: { methode: 'conversion_niveaux' }, dansBibliotheque: true,
        configuration: Object.assign({ type: 'standards', approcheEvaluation: 'par-artefacts', echelleId: 'E0', grilleId: 'G1',
            portfolio: { utiliser: true, nombreARetenir: 3, minimumCompletion, methodeSelection, reglesConformite: { actif: false } }, notesFinales },
        hybride ? { categories: { actif: true, selection: { nombreARetenir: 2, ponderation: 65 }, obligatoires: { ponderation: 35 } } } : {}) };
}

/* ------------------------------------------------------------------ Le bac */
const MODULES = ['js/interpretation-config.js', 'js/contexte-qualification.js', 'js/pratiques/pratique-configurable.js',
    'js/pratiques/pratique-registre.js', 'js/pratiques/pratique-manager.js', 'js/pratiques/pratique-sommative.js',
    'js/pratiques/pratique-pan-standards.js', 'js/pratiques/pratique-pan-specifications.js',
    'js/pratiques/denotation-jugements.js', 'js/portfolio.js', 'js/indices.js', { chemin: 'js/saisie-presences.js', internes: [] },
    'js/profil-etudiant-actions.js', 'js/profil-etudiant-calculs.js', 'js/profil-etudiant-helpers.js', 'js/snapshots.js'];
const OBJETS_EXPORTES = ['PratiqueManager', 'denotationJugements', 'modalitesEvaluation', 'profilActuelDA', 'etudiantsListeCache', 'PRATIQUE_DEFAUT', 'SEUILS_PAR_DEFAUT', '__audit'];

export function banc({ pratique, productions, evaluations }) {
    const store = storeBase();
    store.test_groupeEtudiants = store.test_groupeEtudiants.filter(e => e.da === DA.ALICE || e.da === DA.BOREAL);
    store.test_groupesCours[0].pratiqueId = pratique.id;
    store.test_pratiquesConfigurables = [clone(pratique)];
    store.test_echellesTemplates = [clone(E0)];
    store.test_productions = clone(productions);
    store.test_evaluationsSauvegardees = clone(evaluations);
    store.test_jugementsDenotation = {};
    const journal = [];
    let win = null;
    const classe = (nom) => function (config) { return new win[nom](config); };
    const b = monter(store, {
        modules: MODULES, objetsExportes: OBJETS_EXPORTES, aujourdhui: '2026-10-28', journal,
        globaux: {
            PratiqueConfigurable: classe('PratiqueConfigurable'), PratiqueSommative: classe('PratiqueSommative'), PratiquePANStandards: classe('PratiquePANStandards'),
            obtenirEcheanceEffective: (production) => ({ date: production.dateEcheance || null, assignee: true }),
            resoudreModeleParId: (type, id) => { const l = store['test_' + (type === 'echelle' ? 'echellesTemplates' : 'grillesTemplates')] || []; return clone(l.find(m => m && m.id === id) || null); },
            obtenirInterventionsEtudiant: () => [], aDesInfosConfidentielles: () => false
        }
    });
    win = b.win;
    win.calculerEtStockerIndicesCP();
    return Object.assign(b, { journal, pratique });
}

/** Les quatre chemins de la note, pour un·e élève : P stocké, Comparateur et export (`simulerIndices`), captures, profil (hybride). */
export function chemins(b, da) {
    const sim = b.win.simulerIndices(da, b.pratique.id);
    const profil = b.win.calculerDetailsNoteFinale(da);
    const stocke = b.store.test_indicesCP[da];
    return {
        P: stocke ? stocke.actuel.P : null,
        constructible: sim.noteConstructible !== false,
        comparateur: sim.noteConstructible === false ? null : sim.P,
        capture: b.win.calculerIndicesHistoriques(da, FIN).P,
        profil: (profil && typeof profil.noteFinale === 'number') ? Math.round(profil.noteFinale * 100) / 100 : null
    };
}
export const recitDe = (b, da) => b.win.simulerIndices(da, b.pratique.id).recit;

/** Joue le fichier de mesure (à coller à la console) sur le `window` du bac ; rend ce qu'il range dans `__mesure738`. */
export function jouerLaMesure(b, trimestreId) {
    const source = readFileSync(path.join(RACINE, 'scripts', 'mesure-738-evaluees-puis-non-recu.js'), 'utf8');
    const fenetre = trimestreId ? Object.assign(Object.create(b.win), { obtenirTrimestreId: () => trimestreId }) : b.win;
    const muet = { warn() {}, table() {}, error() {} };
    // eslint-disable-next-line no-new-func
    new Function('window', 'console', source)(fenetre, muet);
    return fenetre.__mesure738;
}
