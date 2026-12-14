/**
 * Lot de la nuit du 13 au 14 déc. 2026 (1.274) — « Pratiques : aucune note ne change ».
 * Décisions de Grégoire du 10 déc. 2026 (knowledge/claude/decisions-2026-12-10.md) : #1193, #738, #1203 (#1206 suit).
 *
 * A — #738 : une cumulative choisit, à sa création, ce que vaut un travail non remis dans la NOTE (0, ou hors du calcul).
 *     Sans règle écrite (toutes les pratiques existantes), le non-remis compte 0 comme avant : BANC D'ÉQUIVALENCE.
 * B — #1193 : une pratique par spécifications NEUVE part des seuils de l'échelle de départ ; une existante garde les siens.
 * C — #1203 / #1206 : le minimum de copies (« — » du profil et de la liste) ne vaut qu'en standards (portfolio) ;
 *     la règle est celle du niveau (`noteDuCoursAffichee`). Aucune note ne change.
 *
 *   cd tests && npx vitest run unit/pratiques-sans-changer-de-note-2026-12-14.test.js
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { monter, storeBase, clone } from './_helpers/bac-suivi.js';
import { chargerScript } from './_helpers/charger-script.js';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (f) => readFileSync(path.join(RACINE, f), 'utf8');

const DA = { ALICE: '2000001', BRUNO: '2000002' };
const FIN = '2026-06-30';
const E0 = { id: 'E0', nom: 'IDME0 banc', seuilMaitrise: 'M', niveaux: [
    { code: 'I', nom: 'Insuffisant', min: 0, max: 64, valeurCalcul: 40, couleur: '#aa0000' }, { code: 'D', nom: 'En développement', min: 65, max: 74, valeurCalcul: 65, couleur: '#aa8800' },
    { code: 'M', nom: 'Maîtrisé', min: 75, max: 84, valeurCalcul: 75, couleur: '#00aa00' }, { code: 'E', nom: 'Étendu', min: 85, max: 100, valeurCalcul: 100, couleur: '#0000aa' }
] };
const niveau = (n) => (n >= 85 ? 'E' : n >= 75 ? 'M' : n >= 65 ? 'D' : 'I');
const ev = (da, prodId, note, extra) => Object.assign({
    id: 'EV-' + da + '-' + prodId, etudiantDA: da, productionId: prodId, noteFinale: note, niveauFinal: niveau(note), echelleId: 'E0', ponderationCouverte: 100,
    verrouillee: true, coursId: 'GC1', groupe: '01', dateEvaluation: '2026-05-20T12:00:00.000Z', statutIntegrite: 'recevable', statutRemise: 'evalue', criteres: []
}, extra || {});

const PRODUCTIONS_SOM = [
    { id: 'P1', titre: 'Dissertation', type: 'travail', ponderation: 40, dateEcheance: '2026-02-01', coursId: 'GC1' },
    { id: 'P2', titre: 'Examen', type: 'examen', ponderation: 60, dateEcheance: '2026-03-15', coursId: 'GC1' }
];
/** Alice n'a pas remis la Dissertation (« non-remis », 0 inscrit) ; Bruno a tout remis. */
const COPIES_SOM = [ev(DA.ALICE, 'P1', 0, { statutRemise: 'non-remis' }), ev(DA.ALICE, 'P2', 90), ev(DA.BRUNO, 'P1', 62), ev(DA.BRUNO, 'P2', 71)];
const pratiqueSOM = (regle) => {
    const p = { id: 'som-banc', nom: 'SOM banc', type: 'sommative', calcul_note: { methode: 'moyenne_ponderee' }, dansBibliotheque: true, configuration: { approcheEvaluation: 'sommative' } };
    if (regle) p.configuration.sortNonRemis = regle;
    return p;
};

const MODULES = ['js/interpretation-config.js', 'js/contexte-qualification.js', 'js/pratiques/pratique-configurable.js',
    'js/pratiques/pratique-registre.js', 'js/pratiques/pratique-manager.js', 'js/pratiques/pratique-sommative.js',
    'js/pratiques/pratique-pan-standards.js', 'js/pratiques/pratique-pan-specifications.js',
    'js/pratiques/denotation-jugements.js', 'js/portfolio.js', 'js/indices.js', { chemin: 'js/saisie-presences.js', internes: [] },
    'js/profil-etudiant-actions.js', { chemin: 'js/profil-etudiant-calculs.js', internes: ['_copiesDuDepistage'] },
    'js/profil-etudiant-helpers.js', 'js/snapshots.js'];
const OBJETS_EXPORTES = ['PratiqueManager', 'denotationJugements', 'modalitesEvaluation', 'profilActuelDA', 'etudiantsListeCache', 'PRATIQUE_DEFAUT', 'SEUILS_PAR_DEFAUT', '__audit'];

function banc({ pratique, productions, evaluations, modules = [] }) {
    const store = storeBase();
    store.test_groupeEtudiants = store.test_groupeEtudiants.filter(e => e.da === DA.ALICE || e.da === DA.BRUNO);
    store.test_groupesCours[0].pratiqueId = pratique.id;
    store.test_pratiquesConfigurables = [clone(pratique)];
    store.test_echellesTemplates = [clone(E0)];
    store.test_productions = clone(productions);
    store.test_evaluationsSauvegardees = clone(evaluations);
    store.test_jugementsDenotation = {};
    let win = null;
    const classe = (nom) => function (config) { return new win[nom](config); };
    const b = monter(store, {
        modules: MODULES.concat(modules), objetsExportes: OBJETS_EXPORTES, aujourdhui: '2026-10-28', journal: [],
        globaux: {
            PratiqueConfigurable: classe('PratiqueConfigurable'), PratiqueSommative: classe('PratiqueSommative'), PratiquePANStandards: classe('PratiquePANStandards'),
            obtenirEcheanceEffective: (production) => ({ date: production.dateEcheance || null, assignee: true }),
            resoudreModeleParId: (type, id) => { const l = store['test_' + (type === 'echelle' ? 'echellesTemplates' : 'grillesTemplates')] || []; return clone(l.find(m => m && m.id === id) || null); },
            obtenirInterventionsEtudiant: () => [], aDesInfosConfidentielles: () => false
        }
    });
    win = b.win;
    win.calculerEtStockerIndicesCP();
    return Object.assign(b, { pratique });
}
const chemins = (b, da) => ({
    P: b.store.test_indicesCP[da].actuel.P,
    comparateur: b.win.simulerIndices(da, b.pratique.id).P,
    capture: b.win.calculerIndicesHistoriques(da, FIN).P
});

/* ================================================================== A — #738 */
describe('A — #738 : le non-remis d\'une cumulative, 0 ou hors du calcul', () => {
    it('A1 BANC D\'ÉQUIVALENCE — sans règle écrite, le non-remis compte 0 comme avant : (0 × 40 + 90 × 60) / 100 = 54 ; Bruno 67,4', () => {
        const b = banc({ pratique: pratiqueSOM(null), productions: PRODUCTIONS_SOM, evaluations: COPIES_SOM });
        expect(chemins(b, DA.ALICE)).toEqual({ P: 54, comparateur: 54, capture: 54 });
        expect(chemins(b, DA.BRUNO)).toEqual({ P: 67.4, comparateur: 67.4, capture: 67.4 });
    });
    it('A2 règle « zero » écrite : la même note que sans règle', () => {
        const b = banc({ pratique: pratiqueSOM('zero'), productions: PRODUCTIONS_SOM, evaluations: COPIES_SOM });
        expect(chemins(b, DA.ALICE)).toEqual({ P: 54, comparateur: 54, capture: 54 });
    });
    it('A3 règle « ecarter » : le non-remis sort du calcul, 90 × 60 / 60 = 90 ; la copie remise de Bruno ne bouge pas', () => {
        const b = banc({ pratique: pratiqueSOM('ecarter'), productions: PRODUCTIONS_SOM, evaluations: COPIES_SOM });
        expect(chemins(b, DA.ALICE)).toEqual({ P: 90, comparateur: 90, capture: 90 });
        expect(chemins(b, DA.BRUNO)).toEqual({ P: 67.4, comparateur: 67.4, capture: 67.4 });
    });
    it('A4 « ecarter » = exactement la production sans copie (témoin)', () => {
        const sansCopie = banc({ pratique: pratiqueSOM(null), productions: PRODUCTIONS_SOM, evaluations: COPIES_SOM.filter(e => !(e.etudiantDA === DA.ALICE && e.productionId === 'P1')) });
        const ecarte = banc({ pratique: pratiqueSOM('ecarter'), productions: PRODUCTIONS_SOM, evaluations: COPIES_SOM });
        expect(chemins(ecarte, DA.ALICE)).toEqual(chemins(sansCopie, DA.ALICE));
    });
    it('A5 la complétion ne lit pas la règle : le non-remis reste non remis dans les deux cas', () => {
        const c = (regle) => banc({ pratique: pratiqueSOM(regle), productions: PRODUCTIONS_SOM, evaluations: COPIES_SOM }).store.test_indicesCP[DA.ALICE].actuel.C;
        expect(c('ecarter')).toBe(c(null));
    });
    it('A6 le récit nomme le non-remis écarté, sans note ; sans règle, il est compté', () => {
        const recit = (regle) => {
            const b = banc({ pratique: pratiqueSOM(regle), productions: PRODUCTIONS_SOM, evaluations: COPIES_SOM });
            return new b.win.PratiqueConfigurable(b.store.test_pratiquesConfigurables[0]).decrireCalcul(DA.ALICE);
        };
        const ligne = (r) => r.resultats.find(x => x.productionId === 'P1' || x.label === 'Dissertation');
        expect(ligne(recit('ecarter'))).toMatchObject({ sort: 'ecarte', note: null, detail: 'non remise · hors du calcul' });
        expect(ligne(recit(null))).toMatchObject({ sort: 'compte', note: 0 });
    });
    it('A7 le registre : sans règle, « zero » en cumulative ; aucune règle hors cumulative', () => {
        const b = banc({ pratique: pratiqueSOM(null), productions: PRODUCTIONS_SOM, evaluations: COPIES_SOM });
        expect(b.win.sortNonRemisDeLaPratique(null, 'sommative')).toBe('zero');
        expect(b.win.sortNonRemisDeLaPratique({ sortNonRemis: 'ecarter' }, 'sommative')).toBe('ecarter');
        expect(b.win.sortNonRemisDeLaPratique({ sortNonRemis: 'n-importe' }, 'sommative')).toBe('zero');
        for (const f of ['standards', 'specifications', 'denotation', 'cibles']) expect(b.win.sortNonRemisDeLaPratique({ sortNonRemis: 'ecarter' }, f), f).toBeNull();
        // BREAK-TEST (14 déc.) : `nonRemisEcarte` rendu toujours faux → A3 rougit (54 au lieu de 90).
        expect(b.win.nonRemisEcarte({ statutRemise: 'non-remis' }, 'ecarter')).toBe(true);
        expect(b.win.nonRemisEcarte({ statutRemise: 'non-recu' }, 'ecarter')).toBe(true);
        expect(b.win.nonRemisEcarte({ statutRemise: 'non-remis' }, 'zero')).toBe(false);
        expect(b.win.nonRemisEcarte({ statutRemise: 'evalue' }, 'ecarter')).toBe(false);
    });
    it('A8 VERROU (décision du 14 déc., 6 h 01) : un non-remis écarté sur l\'évaluation nommée déclenche le verrou, comme un 0', () => {
        const avecVerrou = (regle) => {
            const p = pratiqueSOM(regle);
            p.calcul_note.conditions_speciales = [{ type: 'double_verrou', condition: { evaluation: 'Dissertation', comparateur: '<', seuil: 60 }, consequence: { action: 'echec', note_max: 55 } }];
            return banc({ pratique: p, productions: PRODUCTIONS_SOM, evaluations: COPIES_SOM });
        };
        // Écarté : la moyenne vaut 90, mais la Dissertation non remise plafonne à 55, sur les trois chemins.
        expect(chemins(avecVerrou('ecarter'), DA.ALICE)).toEqual({ P: 55, comparateur: 55, capture: 55 });
        // Sans règle (0 compté) : 54, déjà sous le plafond ; Bruno (62 à la Dissertation) n'est pas plafonné.
        expect(chemins(avecVerrou(null), DA.ALICE)).toEqual({ P: 54, comparateur: 54, capture: 54 });
        expect(chemins(avecVerrou('ecarter'), DA.BRUNO)).toEqual({ P: 67.4, comparateur: 67.4, capture: 67.4 });
    });
    it('A9 VERROU : une copie comptée de la même production (reprise remise) décide seule, le non-remis écarté ne plafonne pas', () => {
        const p = pratiqueSOM('ecarter');
        p.calcul_note.conditions_speciales = [{ type: 'double_verrou', condition: { evaluation: 'Dissertation', comparateur: '<', seuil: 60 }, consequence: { action: 'echec', note_max: 55 } }];
        const copies = COPIES_SOM.concat([ev(DA.ALICE, 'P1', 80, { id: 'EV-ALICE-P1-bis', dateEvaluation: '2026-05-25T12:00:00.000Z' })]);
        const b = banc({ pratique: p, productions: PRODUCTIONS_SOM, evaluations: copies });
        expect(b.store.test_indicesCP[DA.ALICE].actuel.P).toBeGreaterThan(55);
    });
});

/* ================================================================== Assistant (A et B) */
let store = [];
let echelles = [];
const normMap = { 'pan-standards': 'standards', 'pan-maitrise': 'standards', 'pan-specifications': 'specifications', 'pan-denotation': 'denotation' };
const globaux = {
    db: {
        getSync: (k, def) => {
            if (k === 'pratiquesConfigurables') return store;
            if (k === 'echellesTemplates') return echelles;
            if (k === 'modalitesEvaluation') return {};
            return def !== undefined ? def : null;
        },
        setSync: (k, v) => { if (k === 'pratiquesConfigurables') store = v; }
    },
    cle: (k) => k,
    notifications: { erreur: () => {}, succes: () => {} },
    normaliserIdPratique: (t) => normMap[t] || t,
    genererIdUnique: () => 'id-genere',
    echapperHtml: (s) => String(s == null ? '' : s),
    demanderEchelleAdoption: (...a) => win.demanderEchelleAdoption(...a),
    poserEchelleAdoption: (...a) => win.poserEchelleAdoption(...a),
    uiDialogues: { demanderChoix: async () => { throw new Error('aucune question attendue'); } }
};
const win = chargerScript('js/pratiques/modalites-evaluation.js', globaux);
{
    const registre = chargerScript('js/pratiques/pratique-registre.js', {}, {});
    for (const n of ['lireModeleDeuxBlocs', 'rangementPropreDeLaPratique', 'SORTS_NON_REMIS', 'sortNonRemisDeLaPratique',
        'SORTS_COPIE_NON_RECEVABLE', 'sortCopieNonRecevableDeLaPratique']) win[n] = registre[n];
}
chargerScript('js/wizard-pratique-v2.js', globaux, win);
chargerScript('js/pratiques-bibliotheque.js', globaux, win);

async function produire(reponses, { modeEdition = false, existante = null } = {}) {
    store = existante ? [clone(existante)] : [];
    win.wizardState.reponses = reponses;
    win.wizardState.pratiqueId = existante ? existante.id : 'fixe';
    win.wizardState.modeEdition = modeEdition;
    await win.creerPratiqueV2();
    return store.find(p => p.id === win.wizardState.pratiqueId) || store[0];
}
const REPONSES_SOM = () => ({ typePratique: 'sommative', reglesSommatives: ['aucune'], nom: 'SOM', prenom: '', nomAuteur: '', etablissement: '', discipline: '' });
const REPONSES_SPE = () => ({ typePratique: 'specifications', seuilAcceptabilite: '100', utiliserJetons: false, modeleBundle: 'standard',
    nom: 'SPE', prenom: '', nomAuteur: '', etablissement: '', discipline: '' });

describe('A (assistant) — la question du non-remis, à la création d\'une cumulative', () => {
    it('A8 l\'étape suit la copie non recevable en cumulative, et seulement là', () => {
        expect(win.obtenirEtapeSuivante('copie-non-recevable', { typePratique: 'sommative' })).toBe('non-remis-cumulative');
        expect(win.obtenirEtapeSuivante('copie-non-recevable', { typePratique: 'specifications' })).toBe('infos-base');
        expect(win.obtenirEtapeSuivante('non-remis-cumulative', { typePratique: 'sommative' })).toBe('infos-base');
        const etape = win.ETAPES_WIZARD['non-remis-cumulative'];
        expect(etape.precedent({ typePratique: 'sommative' })).toBe('copie-non-recevable');
        expect(win.ETAPES_WIZARD['infos-base'].precedent({ typePratique: 'sommative' })).toBe('non-remis-cumulative');
        // Aucune réponse cochée d'avance (patron #1176).
        expect(etape.champs[0].default).toBeUndefined();
        expect(etape.champs[0].options.map(o => o.value)).toEqual(['zero', 'ecarter']);
    });
    it('A9 une cumulative neuve écrit la réponse ; sans réponse, rien (elle se lit « zero »)', async () => {
        expect((await produire({ ...REPONSES_SOM(), sortNonRemis: 'ecarter' })).configuration.sortNonRemis).toBe('ecarter');
        expect((await produire({ ...REPONSES_SOM(), sortNonRemis: 'zero' })).configuration.sortNonRemis).toBe('zero');
        expect((await produire(REPONSES_SOM())).configuration.sortNonRemis).toBeUndefined();
    });
    it('A10 rouvrir une cumulative sans règle montre « zero » et ré-enregistrer n\'écrit rien ; la changer l\'écrit', async () => {
        const existante = { id: 'som-x', nom: 'SOM x', type: 'sommative', calcul_note: { methode: 'moyenne_ponderee' }, configuration: {} };
        const lues = win.reponsesDepuisPratique(existante);
        expect(lues.sortNonRemis).toBe('zero');
        expect(lues._sortNonRemisLu).toEqual({ regle: 'zero', ecrite: false });
        const reecrite = await produire({ ...REPONSES_SOM(), sortNonRemis: lues.sortNonRemis, _sortNonRemisLu: lues._sortNonRemisLu }, { modeEdition: true, existante });
        expect(reecrite.configuration.sortNonRemis).toBeUndefined();
        const changee = await produire({ ...REPONSES_SOM(), sortNonRemis: 'ecarter', _sortNonRemisLu: lues._sortNonRemisLu }, { modeEdition: true, existante });
        expect(changee.configuration.sortNonRemis).toBe('ecarter');
    });
    it('A11 une autre famille n\'écrit jamais la règle', async () => {
        expect((await produire({ ...REPONSES_SPE(), sortNonRemis: 'ecarter' })).configuration.sortNonRemis).toBeUndefined();
    });
});

/* ================================================================== B — #1193 */
const depart = (niveaux, seuils) => Object.assign({ id: 'ECHELLE_IDME_DEPART', nom: 'Échelle de départ', niveaux }, seuils || {});
const NIVEAUX_ANCIENS = [{ code: 'I', min: 0 }, { code: 'D', min: 65 }, { code: 'M', min: 75 }, { code: 'E', min: 85 }];
const NIVEAUX_29_NOV = [{ code: 'I', min: 0 }, { code: 'D', min: 60 }, { code: 'M', min: 75 }, { code: 'E', min: 85 }];

describe('B — #1193 : les seuils d\'une pratique par spécifications neuve partent de l\'échelle', () => {
    it('B1 échelle de départ semée avant le 27 nov. (sans seuils, D à 65) : 65 et 75, lus à D et M', async () => {
        echelles = [depart(NIVEAUX_ANCIENS)];
        expect(win.seuilsDeDepartSpecifications()).toEqual({ reussite: 65, excellence: 75 });
        const p = await produire(REPONSES_SPE());
        expect([p.configuration.seuilReussite, p.configuration.seuilExcellence]).toEqual([65, 75]);
    });
    it('B2 échelle de départ semée depuis le 29 nov. (seuils posés, D à 60) : 60 et 75', async () => {
        echelles = [depart(NIVEAUX_29_NOV, { seuilSuffisance: 'D', seuilMaitrise: 'M' })];
        expect(win.seuilsDeDepartSpecifications()).toEqual({ reussite: 60, excellence: 75 });
    });
    it('B3 ses seuils déplacés par l\'enseignant·e (M → E) : on suit ses seuils', async () => {
        echelles = [depart(NIVEAUX_29_NOV, { seuilSuffisance: 'D', seuilMaitrise: 'E' })];
        expect(win.seuilsDeDepartSpecifications()).toEqual({ reussite: 60, excellence: 85 });
    });
    it('B4 aucune échelle de départ : les défauts du moteur (60 et 80)', async () => {
        echelles = [];
        expect(win.seuilsDeDepartSpecifications()).toEqual({ reussite: 60, excellence: 80 });
    });
    it('B5 modifiables : la réponse de l\'écran l\'emporte', async () => {
        echelles = [depart(NIVEAUX_ANCIENS)];
        const p = await produire({ ...REPONSES_SPE(), seuilReussiteSpe: '70', seuilExcellenceSpe: '90' });
        expect([p.configuration.seuilReussite, p.configuration.seuilExcellence]).toEqual([70, 90]);
    });
    it('B6 une pratique EXISTANTE sans seuils montre ceux que le moteur lui applique (60 et 80), pas ceux de l\'échelle', () => {
        echelles = [depart(NIVEAUX_ANCIENS)];
        const lues = win.reponsesDepuisPratique({ id: 's', type: 'specifications', calcul_note: { methode: 'specifications' }, configuration: { seuilAcceptable: 100 } });
        expect([lues.seuilReussiteSpe, lues.seuilExcellenceSpe]).toEqual([60, 80]);
        const siens = win.reponsesDepuisPratique({ id: 's', type: 'specifications', calcul_note: { methode: 'specifications' }, configuration: { seuilReussite: 55, seuilExcellence: 85 } });
        expect([siens.seuilReussiteSpe, siens.seuilExcellenceSpe]).toEqual([55, 85]);
    });
    it('B7 le moteur n\'a pas changé ses défauts : une pratique existante garde 60 et 80', () => {
        const src = lire('js/pratiques/pratique-pan-specifications.js');
        expect(src).toMatch(/seuilReussite: 60,\s*\n\s*seuilExcellence: 80/);
    });
});

/* ================================================================== C — #1203 / #1206 */
const PRODUCTIONS_STD = [
    { id: 'PF', titre: 'Portfolio', type: 'portfolio', ponderation: 100, coursId: 'GC1' },
    { id: 'A1', titre: 'Artefact 1', type: 'artefact-portfolio', numero: 1, ponderation: 0, dateEcheance: '2026-02-01', coursId: 'GC1' },
    { id: 'A2', titre: 'Artefact 2', type: 'artefact-portfolio', numero: 2, ponderation: 0, dateEcheance: '2026-03-01', coursId: 'GC1' }
];
const pratiqueSTD = (portfolio) => ({ id: 'std-banc', nom: 'STD banc', type: 'standards', calcul_note: { methode: 'conversion_niveaux' }, dansBibliotheque: true,
    configuration: Object.assign({ type: 'standards', approcheEvaluation: 'par-artefacts', echelleId: 'E0', grilleId: 'G1' }, portfolio ? { portfolio } : {}) });

describe('C — #1203 / #1206 : le minimum de copies ne vaut qu\'en standards (portfolio)', () => {
    it('C1 cumulative : minimum 0, jamais « sous le minimum » (la note dès la première copie)', () => {
        const b = banc({ pratique: pratiqueSOM(null), productions: PRODUCTIONS_SOM, evaluations: [ev(DA.ALICE, 'P2', 90)] });
        expect(b.win.minimumDeLaNoteProvisoire(DA.ALICE)).toEqual({ compte: 0, minimum: 0, sousLeMinimum: false });
    });
    it('C2 standards à portfolio (minimum 3) : 1 copie, sous le minimum ; la note affichée est absente aussi (même règle)', () => {
        const b = banc({ pratique: pratiqueSTD({ utiliser: true, nombreARetenir: 3, minimumCompletion: 3, methodeSelection: 'meilleurs' }),
            productions: PRODUCTIONS_STD, evaluations: [ev(DA.ALICE, 'A1', 80)], modules: ['js/etudiants.js'] });   // le compte : `compterEvaluationsPourMinimum`
        const m = b.win.minimumDeLaNoteProvisoire(DA.ALICE);
        expect(m.minimum).toBe(3);
        expect(m.sousLeMinimum).toBe(true);
        expect(b.win.noteDuCoursAffichee(DA.ALICE, b.win.calculerTousLesIndices(DA.ALICE))).toBeNull();
    });
    it('C3 standards sans objet `portfolio` : minimum 0 (la fiche disait 3 avant)', () => {
        const b = banc({ pratique: pratiqueSTD(null), productions: PRODUCTIONS_STD, evaluations: [ev(DA.ALICE, 'A1', 80)] });
        expect(b.win.minimumDeLaNoteProvisoire(DA.ALICE).minimum).toBe(0);
    });
    it('C4 les deux écrans du « — » lisent la règle partagée, plus `minimumCompletion || 3`', () => {
        const fiche = lire('js/profil-etudiant-sections-affichage.js');
        expect(fiche).toMatch(/const noteProvisoire = window\.minimumDeLaNoteProvisoire\(da\);/);
        expect(fiche).toMatch(/const performanceInsuffisante = nbRemis > 0 && noteProvisoire\.sousLeMinimum;/);
        expect(fiche).not.toMatch(/configPortfolio\.minimumCompletion \|\| 3/);
        const liste = lire('js/etudiants.js');
        expect(liste).toMatch(/window\.minimumDeLaNoteProvisoire\(null\)\.minimum/);
        expect(liste).not.toMatch(/configPortfolioTab\.minimumCompletion \|\| 3/);
    });
});

/* ================================================================== #1083 (6.100) */
describe('#1083 (6.100) — genererSectionCompletion reste retirée', () => {
    it('aucune définition ni appel dans js/', () => {
        expect(lire('js/profil-etudiant-sections-affichage.js')).not.toMatch(/function genererSectionCompletion\s*\(/);
        expect(lire('js/profil-etudiant-sections-affichage.js')).not.toMatch(/genererSectionCompletion\s*\(/);
    });
});
