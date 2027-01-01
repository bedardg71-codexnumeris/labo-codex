import { describe, it, expect } from 'vitest';
import { monter, storeBase, clone } from './_helpers/bac-suivi.js';
import { MODULES } from './_helpers/banc-equivalence-cumulative-2026-12-04.js';

// =====================================================================
// SPÉCIFICATIONS NOTÉES AU TABLEAU DE NOTATION : LE FICHIER ANONYMISÉ REDONNE LA NOTE (1er janv. 2027)
// =====================================================================
// Audit des calculs du 1er janv. 2027 (accord de Grégoire, 13 h 00). Le tableau de notation écrit, en spécifications,
// une copie `sansGrille: true` qui porte son jugement dans `acceptable` (booléen). La liste blanche du fichier
// anonymisé gardait `sansGrille` sans `acceptable` : relu du fichier, le groupe n'avait plus aucune production
// acceptable, donc aucune note, et la relecture ne le disait pas.
//   A · la note relue du fichier est celle de l'application (90 et 75, calculées à la main ci-dessous) ;
//   B · une copie non recevable part sans son jugement ; la pratique décide ensuite, comme dans l'application ;
//   C · un fichier fait AVANT (le champ écarté, et nommé dans `champs_ecartes`) se relit sans note, et la relecture
//       le nomme dans `champsEcartesLus`.
// Le fichier est relu dans un SECOND montage, au stockage vide : rien ne peut venir de l'application.
// Le faux stockage des bancs n'a pas la branche « lecture détournée » de js/db.js (`getSync`, étape 0) : elle est
// rejouée ici telle quelle. Élèves fictifs.

const PLUS = ['js/codex-data-anonyme.js', 'js/pratiques/relecture-cohorte.js'].filter((m) => !MODULES.includes(m));
const OBJETS = ['PratiqueManager', 'denotationJugements', 'modalitesEvaluation', 'profilActuelDA', 'etudiantsListeCache', 'PRATIQUE_DEFAUT',
    'SEUILS_PAR_DEFAUT', '__audit', 'ProductionDiagnostique', '_exportResultats'];
const ALIX = '2000001';
const BASILE = '2000002';

// Quatre productions : trois quiz, un travail. Paliers : 90 (3 quiz et 1 travail), 75 (2 quiz et 1 travail), 60 (1 quiz), 40.
const PRODUCTIONS = [1, 2, 3, 4].map((k) => ({ id: 'Q' + k, titre: 'Q' + k, type: k <= 3 ? 'quiz' : 'travail', ponderation: 0, dateEcheance: '2026-10-0' + k, coursId: 'GC1' }));
const PRATIQUE = { id: 'spe', nom: 'Spécifications (banc)', type: 'specifications', calcul_note: { methode: 'specifications' }, dansBibliotheque: true,
    configuration: { type: 'specifications',
        typesTravaux: [{ id: 'quiz', nom: 'Quiz', seuilAcceptable: 70 }, { id: 'travail', nom: 'Travail', seuilAcceptable: 70 }],
        tableBundles: [{ noteFixe: 90, requis: { quiz: 3, travail: 1 } }, { noteFixe: 75, requis: { quiz: 2, travail: 1 } }, { noteFixe: 60, requis: { quiz: 1 } }, { noteFixe: 40, requis: null }] } };
let n = 0;
// La copie telle que le tableau de notation l'écrit (`construireResultatSansGrille`, tableau-notation-donnees.js).
const copie = (da, productionId, acceptable, plus) => Object.assign({ id: 'EV' + (++n), etudiantDA: da, productionId, noteFinale: null, niveauFinal: '', echelleId: null,
    grilleId: null, criteres: [], sansGrille: true, acceptable, statutRemise: 'evalue', statutIntegrite: 'recevable', verrouillee: true, remplaceeParId: null,
    dateEvaluation: '2026-10-1' + (n % 10) + 'T12:00:00.000Z', coursId: 'GC1', groupe: '01' }, plus || {});

function monterBanc({ pratique, productions, evaluations, das }) {
    const store = storeBase();
    store.test_groupeEtudiants = das.map((da) => ({ da, nom: 'Nom' + da, prenom: 'Prenom' + da, groupe: '01', coursId: 'GC1', statut: 'actif' }));
    store.test_groupesCours[0].pratiqueId = pratique ? pratique.id : 'sommative';
    store.test_pratiquesConfigurables = pratique ? [clone(pratique)] : [];
    store.test_echellesTemplates = [];
    store.test_grillesTemplates = [];
    store.test_productions = clone(productions);
    store.test_evaluationsSauvegardees = clone(evaluations);
    store.test_jugementsDenotation = {};
    let win = null;
    const classe = (nom) => function (config) { return new win[nom](config); };
    const b = monter(store, { modules: MODULES.concat(PLUS), objetsExportes: OBJETS, aujourdhui: '2026-12-04', prefs: {},
        globaux: { PratiqueConfigurable: classe('PratiqueConfigurable'), PratiqueSommative: classe('PratiqueSommative'), PratiquePANStandards: classe('PratiquePANStandards'),
            PratiquePanSpecifications: classe('PratiquePanSpecifications'),
            obtenirEcheanceEffective: (production) => ({ date: production.dateEcheance || null, assignee: true }),
            resoudreModeleParId: () => null, obtenirInterventionsEtudiant: () => [], aDesInfosConfidentielles: () => false } });
    win = b.win;
    return b;
}

/** La branche « lecture détournée » de js/db.js, que le faux stockage n'a pas. */
function rejouerLaLectureDetournee(b) {
    for (const d of new Set([b.db, b.win.db, b.winModes.db])) {
        if (!d) continue;
        if (d._lectureDetournee === undefined) d._lectureDetournee = null;
        const brut = d.getSync;
        d.getSync = function (k, def = null) {
            if (this._lectureDetournee !== null) { const x = this._lectureDetournee(k, def); if (x) return x.valeur; }
            return brut(k, def);
        };
    }
}

/** L'application, puis le fichier fait d'elle et relu ailleurs. `retoucher` : ce qu'on fait au document avant de le relire. */
function appliquerPuisRelire(evaluations, das, retoucher) {
    const b = monterBanc({ pratique: PRATIQUE, productions: PRODUCTIONS, evaluations, das });
    const application = das.map((da) => { const r = b.win.simulerIndices(da, 'spe'); return r.noteConstructible ? r.P : null; });
    const donnees = {};
    Object.keys(b.store).forEach((k) => { if (k.indexOf('test_') === 0) donnees[k] = clone(b.store[k]); });
    const session = b.win.CodexDataAnonyme.construire([{ dossier: 'x', meta: { uuid: 'u1', trimestre: 'test', cours: '601-101', groupe: '01', date_archive: '2026-12-20T10:00:00.000Z' }, donnees }],
        { pseudonyme: 'Harfang du Nord', personnes: [] });
    const document = clone(session.document);
    b.restaurerHorloge();
    if (retoucher) retoucher(document);
    const ailleurs = monterBanc({ pratique: null, productions: [], evaluations: [], das: [] });
    ailleurs.store.test_pratiquesConfigurables = [];
    rejouerLaLectureDetournee(ailleurs);
    const R = ailleurs.win.RelectureCohorte;
    const relu = R.simulerCohorteDepuisCodexData(document, R.dossiers(document)[0]);
    ailleurs.restaurerHorloge();
    return { application, document, relu, notesRelues: relu.eleves.map((e) => e.note.valeur).sort() };
}
const copiesDuFichier = (document) => Object.values(document.groupes)[0].test_evaluationsSauvegardees;

describe('1er janv. 2027 : spécifications notées au tableau de notation, application et fichier anonymisé', () => {
    // Alix : 3 quiz et 1 travail acceptables, palier 90. Basile : 2 quiz acceptables, 1 non, travail acceptable, palier 75.
    const DEUX = () => [copie(ALIX, 'Q1', true), copie(ALIX, 'Q2', true), copie(ALIX, 'Q3', true), copie(ALIX, 'Q4', true),
        copie(BASILE, 'Q1', true), copie(BASILE, 'Q2', true), copie(BASILE, 'Q3', false), copie(BASILE, 'Q4', true)];

    it('A · la note relue du fichier est celle de l\'application : 90 et 75', () => {
        const r = appliquerPuisRelire(DEUX(), [ALIX, BASILE]);
        expect(r.application).toEqual([90, 75]);
        expect(r.relu.ok).toBe(true);
        expect(r.notesRelues).toEqual([75, 90]);
        // L'ordre des copies n'est pas celui de l'application (anonymisation) : on compte.
        expect(copiesDuFichier(r.document).filter((e) => e.acceptable === true).length).toBe(7);
        expect(copiesDuFichier(r.document).filter((e) => e.acceptable === false).length).toBe(1);
        expect(r.document.metadata.anonymisation.champs_ecartes).not.toContain('evaluationsSauvegardees.acceptable');
        expect(r.relu.champsEcartesLus).toEqual([]);
    });

    it('B · une copie non recevable part sans son jugement, et la note relue reste celle de l\'application', () => {
        // Alix : le troisième quiz est un plagiat. Il ne compte plus parmi les acceptables : 2 quiz et 1 travail, palier 75.
        const evaluations = DEUX();
        evaluations[2].statutIntegrite = 'plagiat';
        const r = appliquerPuisRelire(evaluations, [ALIX, BASILE]);
        expect(r.application).toEqual([75, 75]);
        expect(r.notesRelues).toEqual([75, 75]);
        const plagiat = copiesDuFichier(r.document).find((e) => e.non_recevable === 'plagiat');
        expect(plagiat.acceptable).toBeUndefined();
        expect(plagiat.sansGrille).toBe(true);
    });

    it('C · un fichier fait avant, le jugement écarté : aucune note relue, et la relecture nomme le champ', () => {
        const r = appliquerPuisRelire(DEUX(), [ALIX, BASILE], (document) => {
            copiesDuFichier(document).forEach((e) => { delete e.acceptable; });
            document.metadata.anonymisation.champs_ecartes = (document.metadata.anonymisation.champs_ecartes || []).concat(['evaluationsSauvegardees.acceptable']);
        });
        expect(r.application).toEqual([90, 75]);
        expect(r.notesRelues).toEqual([null, null]);
        expect(r.relu.champsEcartesLus).toEqual(['evaluationsSauvegardees.acceptable']);
    });
});
