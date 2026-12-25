/**
 * BANC D'ÉCART — EN POINTS, LES RÉSULTATS RETENUS COMPTENT SELON LEURS POINTS (7 déc. 2026).
 *
 * Décision de Grégoire du 4 déc. 2026, 19 h 01 (`claude/decisions-2026-12-04-fiches-notation.md`, « Retenir les
 * meilleurs résultats en points »). Rapport : `plans de travail/RAPPORT-2026-12-07-points-retenus.md`.
 *
 * Ce banc montre l'écart attendu ET SEULEMENT LUI :
 *   · l'exemple de Grégoire : 10/10 et 24/40 retenus donnaient 80 (parts égales), ils donnent 68 (34 points sur 50) ;
 *   · aucun écart, au bit près, quand les points sont égaux, quand une seule production est retenue, en niveaux, dans
 *     le bloc Obligatoires, dans une cumulative en points, et quand une retenue n'a pas de points lisibles (le repli).
 *   · le tri des « meilleures » ne change jamais (il lit le pourcentage).
 *
 * A : le calcul unique seul (`lireModeleDeuxBlocs`, `calculerNoteDeuxBlocs`). B : le vrai moteur, la pratique bâtie par
 * les fonctions RÉELLES de la vue simple et les résultats inscrits par celles du tableau (patron de
 * `vue-simple-points-vrai-calcul.test.js`). Chaque valeur attendue est calculée À LA MAIN dans le commentaire.
 * Personnes manifestement fictives : Alice Fictive (2000001), Boréal Fictif (2000002).
 * BREAK-TESTS : journal en fin de fichier.
 */
import { describe, it, expect } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';
import { monter, storeBase, clone } from './_helpers/bac-suivi.js';

/* ================================================================ A. LE CALCUL UNIQUE SEUL */
const R = chargerScript('js/pratiques/pratique-registre.js', {
    db: { getSync: (k, d) => (d !== undefined ? d : null), setSync() {} }, cle: (k) => k, obtenirDonneesSelonMode: () => []
});

const prod = (id, numero, ponderation, categorie) => ({ id, titre: id, type: 'travail', numero, ponderation, categorie });
const copie = (productionId, noteFinale) => ({ id: 'E-' + productionId, productionId, noteFinale, verrouillee: true });
/** Une pratique « N meilleures » (ou une autre règle), en points ou non. */
const pool = (n, { points = true, regle = 'meilleurs' } = {}) => Object.assign(
    { portfolio: { methodeSelection: regle, nombreARetenir: n } }, points ? { inscription: 'points' } : {});
function calculer(config, productions, copies, finale = false) {
    return R.calculerNoteDeuxBlocs(R.lireModeleDeuxBlocs(config), {
        copies, productions, idsPool: productions.map(p => p.id), terminalId: null, estFinale: finale
    });
}
const ids = (r) => r.artefactsRetenus.map(e => e.productionId);

// L'exemple de Grégoire : X sur 10 points, Y sur 40, Z sur 20. Alice : 10/10 (100 %), 24/40 (60 %), 10/20 (50 %).
const GREGOIRE = [prod('X', 1, 10), prod('Y', 2, 40), prod('Z', 3, 20)];
const ALICE = [copie('X', 100), copie('Y', 60), copie('Z', 50)];

describe('A1 · l\'écart attendu : l\'exemple de Grégoire', () => {
    it('en points, les 2 meilleures : 10 + 24 = 34 points sur 50 = 68 (avant : (100 + 60) ÷ 2 = 80)', () => {
        const r = calculer(pool(2), GREGOIRE, ALICE);
        expect(ids(r)).toEqual(['X', 'Y']);
        expect(r.moyennePortfolio).toBe(68);
        expect(r.blocs.selection).toMatchObject({ moyenne: 68, repartition: 'ponderation', denominateur: 50 });
        expect(r.blocs.selection.termes.map(t => [t.copie.productionId, t.poids])).toEqual([['X', 10], ['Y', 40]]);
    });
    it('la même pratique en niveaux : 80, à parts égales, comme avant', () => {
        const r = calculer(pool(2, { points: false }), GREGOIRE, ALICE);
        expect(ids(r)).toEqual(['X', 'Y']);
        expect(r.moyennePortfolio).toBe(80);
        expect(r.blocs.selection).toMatchObject({ repartition: 'egales', denominateur: 2 });
    });
    it('le tri ne change pas : il lit le pourcentage, jamais les points (Y, 40 points, reste derrière X, 10 points)', () => {
        const r = calculer(pool(1), GREGOIRE, ALICE);
        expect(ids(r)).toEqual(['X']);
        expect(r.moyennePortfolio).toBe(100);
    });
    it('« les plus récentes », 2 : Z et Y, 24 + 10 = 34 points sur 60 = 56,67 (avant : (60 + 50) ÷ 2 = 55)', () => {
        const r = calculer(pool(2, { regle: 'recents' }), GREGOIRE, ALICE);
        expect(ids(r)).toEqual(['Z', 'Y']);
        // L'ordre des retenues : Z puis Y. (50 × 20 + 60 × 40) ÷ 60 = 3400 ÷ 60.
        expect(r.moyennePortfolio).toBe((50 * 20 + 60 * 40) / 60);
        expect(calculer(pool(2, { regle: 'recents', points: false }), GREGOIRE, ALICE).moyennePortfolio).toBe(55);
    });
});

/* Des notes qui ne tombent pas juste, pour juger « aucun écart » au dernier bit. */
const NOTES_IRREGULIERES = [71.3, 88.9, 64.7, 93.1, 59.9];
const CINQ = (ponderations) => ponderations.map((p, i) => prod('P' + (i + 1), i + 1, p));
const COPIES_CINQ = NOTES_IRREGULIERES.map((n, i) => copie('P' + (i + 1), n));
const REGLES = ['meilleurs', 'recents', 'recents-meilleurs'];

describe('A2 · aucun écart, au bit près, là où la décision ne change rien', () => {
    it('des points tous égaux : la même note qu\'en niveaux, pour chaque règle et chaque N', () => {
        const productions = CINQ([20, 20, 20, 20, 20]);
        for (const regle of REGLES) for (let n = 1; n <= 6; n++) {
            const enPoints = calculer(pool(n, { regle }), productions, COPIES_CINQ);
            const enNiveaux = calculer(pool(n, { regle, points: false }), productions, COPIES_CINQ);
            expect(enPoints.moyennePortfolio, regle + ' N' + n).toBe(enNiveaux.moyennePortfolio);
            expect(ids(enPoints), regle + ' N' + n).toEqual(ids(enNiveaux));
        }
    });
    it('une seule production retenue : la même note, quels que soient les points', () => {
        const productions = CINQ([5, 40, 15, 25, 15]);
        for (const regle of REGLES) {
            const enPoints = calculer(pool(1, { regle }), productions, COPIES_CINQ);
            expect(enPoints.moyennePortfolio, regle).toBe(calculer(pool(1, { regle, points: false }), productions, COPIES_CINQ).moyennePortfolio);
        }
    });
    it('en niveaux, des pondérations inégales ne pèsent pas : la moyenne simple, comme avant', () => {
        const productions = CINQ([5, 40, 15, 25, 15]);
        const r = calculer(pool(3, { points: false }), productions, COPIES_CINQ);
        // Les 3 meilleures : 93,1, 88,9, 71,3. Leur somme dans l'ordre du tri, puis ÷ 3 (l'expression d'avant).
        expect(r.moyennePortfolio).toBe((93.1 + 88.9 + 71.3) / 3);
    });
    it('le tri ne change jamais : les mêmes retenues, dans le même ordre, en points et en niveaux', () => {
        const productions = CINQ([5, 40, 15, 25, 15]);
        for (const regle of REGLES) for (let n = 1; n <= 6; n++) {
            expect(ids(calculer(pool(n, { regle }), productions, COPIES_CINQ)), regle + ' N' + n)
                .toEqual(ids(calculer(pool(n, { regle, points: false }), productions, COPIES_CINQ)));
        }
    });
    it('une retenue sans points lisibles (pondération vide, nulle ou illisible) : le bloc compte à parts égales, comme avant', () => {
        for (const sans of ['', null, undefined, 0, 'abc']) {
            const productions = [prod('X', 1, 10), prod('Y', 2, sans), prod('Z', 3, 20)];
            const r = calculer(pool(2), productions, ALICE);
            expect(r.moyennePortfolio, String(sans)).toBe(80);
            expect(r.blocs.selection.repartition).toBe('egales');
        }
    });
    it('le modèle d\'une pratique en niveaux reste celui d\'avant, au champ près (aucune marque « enPoints »)', () => {
        expect(R.lireModeleDeuxBlocs(pool(3, { points: false })).selection).toEqual({ regle: 'meilleurs', nombreARetenir: 3, poids: 100 });
        expect(R.lireModeleDeuxBlocs(pool(3)).selection).toEqual({ regle: 'meilleurs', nombreARetenir: 3, poids: 100, enPoints: true });
        // « Toutes » : aucun bloc Sélection, rien à marquer.
        expect(R.lireModeleDeuxBlocs(pool(3, { regle: 'tous' })).selection).toBe(null);
    });
    it('la cumulative : son modèle ne porte aucun bloc Sélection ; la note en points ne change pas', () => {
        expect(R.lireModeleCumulatif().selection).toBe(null);
        const r = R.calculerNoteDeuxBlocs(R.lireModeleCumulatif(), {
            copies: ALICE, productions: GREGOIRE, idsPool: [], terminalId: null, estFinale: false
        });
        // (100 × 10 + 60 × 40 + 50 × 20) ÷ 70, dans l'ordre des copies : la règle de la cumulative, inchangée.
        expect(r.moyennePortfolio).toBe((100 * 10 + 60 * 40 + 50 * 20) / 70);
    });
});

describe('A3 · les deux blocs en points : le bloc Sélection seul change, le bloc Obligatoires jamais', () => {
    const DEUX = [prod('S1', 1, 10, 'selection'), prod('S2', 2, 40, 'selection'), prod('S3', 3, 20, 'selection'),
        prod('O1', 4, 10, 'obligatoire'), prod('O2', 5, 20, 'obligatoire')];
    const COPIES = [copie('S1', 100), copie('S2', 60), copie('S3', 50), copie('O1', 70), copie('O2', 90)];
    const config = (points, obligatoires = {}) => Object.assign({
        portfolio: { methodeSelection: 'meilleurs', nombreARetenir: 6 },
        categories: { actif: true, selection: { nombreARetenir: 2, ponderation: 60 }, obligatoires: Object.assign({ ponderation: 40 }, obligatoires) }
    }, points ? { inscription: 'points' } : {});
    for (const repartition of ['egales', 'ponderation']) for (const finale of [false, true]) {
        it(`Obligatoires « ${repartition} », notes ${finale ? 'finales' : 'provisoires'} : sa moyenne est la même au bit ; la Sélection passe de 80 à 68`, () => {
            const enPoints = calculer(config(true, { repartition }), DEUX, COPIES, finale);
            const enNiveaux = calculer(config(false, { repartition }), DEUX, COPIES, finale);
            expect(enPoints.blocs.obligatoires.moyenne).toBe(enNiveaux.blocs.obligatoires.moyenne);
            expect(enPoints.blocs.obligatoires.termes.map(t => t.poids)).toEqual(enNiveaux.blocs.obligatoires.termes.map(t => t.poids));
            expect(ids(enPoints)).toEqual(ids(enNiveaux));
            expect(enNiveaux.blocs.selection.moyenne).toBe(80);
            expect(enPoints.blocs.selection.moyenne).toBe(68);
            const obl = enNiveaux.blocs.obligatoires.moyenne;
            expect(enPoints.moyennePortfolio).toBe((68 * 60 + obl * 40) / 100);
        });
    }
});

/* ================================================================ B. LE VRAI MOTEUR */
const DA = { ALICE: '2000001', BOREAL: '2000002' };
const E0 = { id: 'E0', nom: 'Échelle du banc', niveaux: [
    { code: 'I', nom: 'Insuffisant', min: 0, max: 64, valeurCalcul: 40 }, { code: 'D', nom: 'En développement', min: 65, max: 74, valeurCalcul: 65 },
    { code: 'M', nom: 'Maîtrisé', min: 75, max: 84, valeurCalcul: 75 }, { code: 'E', nom: 'Étendu', min: 85, max: 100, valeurCalcul: 100 }] };
const valeurNumeriqueDuNiveau = (n) => (n && n.valeurCalcul != null && !isNaN(Number(n.valeurCalcul)) ? Number(n.valeurCalcul) : null);
const W = { addEventListener() {} };
chargerScript('js/note-pourcentage.js', {}, W);
const T = chargerScript('js/tableau-notation-donnees.js', {}, Object.assign(W, { valeurNumeriqueDuNiveau })).TableauNotationDonnees;
const V = chargerScript('js/vue-simple-donnees.js', {}, W).VueSimpleDonnees;
const MODELES = chargerScript('js/pratiques-bibliotheque.js', { db: { getSync: (k, d) => (d !== undefined ? d : null) }, cle: (k) => k }).MODELES_PRATIQUES_PREDEFINIS;

// #1203/#1206 (14 déc. 2026) : la fiche Performance lit le minimum de la note provisoire, qui compte les copies par
// `compterEvaluationsPourMinimum` (etudiants.js, chargé avant elle dans index.html).
const MODULES = ['js/etudiants.js', 'js/interpretation-config.js', 'js/contexte-qualification.js', 'js/entites/production-diagnostique.js', 'js/pratiques/pratique-configurable.js',
    'js/pratiques/pratique-registre.js', 'js/pratiques/pratique-manager.js', 'js/pratiques/pratique-sommative.js',
    'js/pratiques/pratique-pan-standards.js', 'js/pratiques/pratique-pan-specifications.js',
    'js/pratiques/denotation-jugements.js', 'js/portfolio.js', 'js/indices.js', { chemin: 'js/saisie-presences.js', internes: [] },
    'js/profil-etudiant-actions.js', 'js/profil-etudiant-calculs.js', 'js/profil-etudiant-helpers.js', 'js/snapshots.js', 'js/export-resultats-finaux.js'];
const OBJETS_EXPORTES = ['PratiqueManager', 'denotationJugements', 'modalitesEvaluation', 'profilActuelDA', 'etudiantsListeCache', 'PRATIQUE_DEFAUT', 'SEUILS_PAR_DEFAUT', '__audit', 'ProductionDiagnostique', '_exportResultats'];

function banc({ pratique, productions, evaluations, modulesEnPlus = [] }) {
    const store = storeBase();
    store.test_groupeEtudiants = store.test_groupeEtudiants.filter(e => e.da === DA.ALICE || e.da === DA.BOREAL);
    store.test_groupesCours[0].pratiqueId = pratique.id;
    store.test_pratiquesConfigurables = [clone(pratique)];
    store.test_echellesTemplates = [clone(E0)];
    store.test_productions = clone(productions);
    store.test_evaluationsSauvegardees = clone(evaluations);
    let win = null;
    const classe = (nom) => function (config) { return new win[nom](config); };
    const b = monter(store, {
        modules: MODULES.concat(modulesEnPlus), objetsExportes: OBJETS_EXPORTES, aujourdhui: '2026-12-07', journal: [],
        globaux: {
            PratiqueConfigurable: classe('PratiqueConfigurable'), PratiqueSommative: classe('PratiqueSommative'), PratiquePANStandards: classe('PratiquePANStandards'),
            PratiquePanSpecifications: classe('PratiquePanSpecifications'),
            obtenirEcheanceEffective: (production) => ({ date: production.dateEcheance || null, assignee: true }),
            resoudreModeleParId: (type, id) => { const l = store['test_' + (type === 'echelle' ? 'echellesTemplates' : 'grillesTemplates')] || []; return clone(l.find(m => m && m.id === id) || null); },
            obtenirInterventionsEtudiant: () => [], aDesInfosConfidentielles: () => false
        }
    });
    win = b.win;
    return Object.assign(b, { pratiqueId: pratique.id });
}
const details = (b, da) => b.win.simulerIndices(da, b.pratiqueId);
const note = (b, da) => { const s = details(b, da); return (s && s.noteConstructible) ? s.P : null; };

const vsProd = (id, points, numero) => ({ id, titre: id, type: 'autre', description: '', dateEcheance: `2026-11-0${numero}`, coursId: 'GC1', dansBibliotheque: true, numero, ponderation: points });
const PX = vsProd('PX', 10, 1);
const PY = vsProd('PY', 40, 2);
const PZ = vsProd('PZ', 20, 3);
const cumulative = () => V.pratiqueEnPoints(MODELES['SOM-litterature'], { id: 'PRAT_BANC', nom: 'Cumulative', maintenant: '2026-12-07T12:00:00.000Z' });
const hybride = (choix) => { const p = V.pratiqueHybride(Object.assign(cumulative(), { nom: 'Hybride' }), choix); if (p.type === 'standards') p.configuration.echelleId = 'E0'; return p; };
let n = 0;
const contexte = (da, production) => ({
    etudiant: { da, nom: 'Fictif', prenom: da === DA.ALICE ? 'Alice' : 'Boréal', groupe: '01' }, production,
    coursId: 'GC1', groupeCoursId: null, id: 'EVAL_' + (++n), maintenant: new Date('2026-12-01T12:00:00.000Z')
});
function inscrire(evaluations, da, production, points) {
    const sur = T.pointsDeLaProduction(production);
    const r = T.appliquerSaisie(evaluations, { famille: 'SOM', valeur: T.formaterPoints(points), contexte: contexte(da, production), points: { points, sur } });
    return r.evaluations;
}
// Alice : 10/10, 24/40, 10/20. Boréal : 5/10, 40/40, 20/20 (50 %, 100 %, 100 %).
let EV = [];
EV = inscrire(EV, DA.ALICE, PX, 10); EV = inscrire(EV, DA.ALICE, PY, 24); EV = inscrire(EV, DA.ALICE, PZ, 10);
EV = inscrire(EV, DA.BOREAL, PX, 5); EV = inscrire(EV, DA.BOREAL, PY, 40); EV = inscrire(EV, DA.BOREAL, PZ, 20);

describe('B · le vrai moteur : la pratique née de la vue simple, les résultats inscrits au tableau', () => {
    it('l\'hybride en points, « les meilleurs », 2 : Alice 68 (avant 80) ; Boréal 40 + 20 = 60 sur 60 = 100 (aucun écart : 100 et 100)', () => {
        const pratique = hybride({ reprise: false, methode: 'meilleurs', nombre: '2' });
        expect(pratique.configuration).toMatchObject({ type: 'standards', inscription: 'points' });
        const b = banc({ pratique, productions: [PX, PY, PZ], evaluations: EV });
        expect(note(b, DA.ALICE)).toBe(68);
        expect(details(b, DA.ALICE).details.portfolio.artefactsRetenus.map(r => r.productionId)).toEqual(['PX', 'PY']);
        expect(note(b, DA.BOREAL)).toBe(100);
    });
    it('la ligne du calcul (carte de la note, PDF) lit les termes du calcul : 100 % × 10 + 60 % × 40, divisés par 50 = 68', () => {
        const b = banc({ pratique: hybride({ reprise: false, methode: 'meilleurs', nombre: '2' }), productions: [PX, PY, PZ], evaluations: EV });
        const sel = b.win.calculerDetailsNoteFinale(DA.ALICE, b.pratiqueId).portfolio.blocs.selection;
        expect(sel).toMatchObject({ repartition: 'ponderation', diviseur: 50, moyenne: 68 });
        expect(sel.termes).toEqual([{ productionId: 'PX', note: 100, poids: 10 }, { productionId: 'PY', note: 60, poids: 40 }]);   // `productionId` : 25 déc. 2026, le bilan d'une page nomme chaque retenue
        const somme = sel.termes.reduce((s, t) => s + t.note * t.poids, 0);
        expect(somme / sel.diviseur).toBe(sel.moyenne);
    });
    it('la carte « Méthodologie de calcul » du profil dit la moyenne du calcul : « Indice P = 68 % », et non 80 %', () => {
        const pratique = hybride({ reprise: false, methode: 'meilleurs', nombre: '2' });
        const b = banc({ pratique, productions: [PX, PY, PZ], evaluations: EV,
            modulesEnPlus: [{ chemin: 'js/profil-etudiant-sections-affichage.js', internes: ['genererSectionMobilisationEngagement'] }, 'js/trimestres.js'] });
        Object.assign(b.store, { trimestres: [{ id: 'test', nom: 'Automne banc', session: 'A', annee: 2026, actif: true }],
            cours: [{ id: 'GC1', sigle: '601-101', titre: 'Cours banc', groupe: '01', actif: true }], test_snapshots: { hebdomadaires: [], interventions: [] } });
        const html = b.win.__audit['profil-etudiant-sections-affichage.js'].genererSectionMobilisationEngagement(DA.ALICE);
        const ligne = (html.match(/Indice P = [^<]*/) || [''])[0];
        expect(ligne).toMatch(/^Indice P = 68\s?%/);
        // En niveaux, la même carte garde la moyenne simple d'avant : 80 %.
        const niveaux = hybride({ reprise: false, methode: 'meilleurs', nombre: '2' });
        V.ecrireInscription(niveaux.configuration, 'niveaux');
        const b2 = banc({ pratique: niveaux, productions: [PX, PY, PZ], evaluations: EV,
            modulesEnPlus: [{ chemin: 'js/profil-etudiant-sections-affichage.js', internes: ['genererSectionMobilisationEngagement'] }, 'js/trimestres.js'] });
        Object.assign(b2.store, { trimestres: b.store.trimestres, cours: b.store.cours, test_snapshots: b.store.test_snapshots });
        const html2 = b2.win.__audit['profil-etudiant-sections-affichage.js'].genererSectionMobilisationEngagement(DA.ALICE);
        expect((html2.match(/Indice P = [^<]*/) || [''])[0]).toMatch(/^Indice P = 80\s?%/);
    });
    it('la même pratique, l\'inscription remise en niveaux (le champ retiré) : 80, la note d\'avant', () => {
        const pratique = hybride({ reprise: false, methode: 'meilleurs', nombre: '2' });
        V.ecrireInscription(pratique.configuration, 'niveaux');
        expect(pratique.configuration.inscription).toBeUndefined();
        expect(note(banc({ pratique, productions: [PX, PY, PZ], evaluations: EV }), DA.ALICE)).toBe(80);
    });
    it('des points égaux (20, 20, 20) : la note d\'avant, (100 + 60) ÷ 2 = 80', () => {
        const egales = [PX, PY, PZ].map(p => Object.assign({}, p, { ponderation: 20 }));
        const b = banc({ pratique: hybride({ reprise: false, methode: 'meilleurs', nombre: '2' }), productions: egales, evaluations: EV });
        expect(note(b, DA.ALICE)).toBe(80);
        expect(b.win.calculerDetailsNoteFinale(DA.ALICE, b.pratiqueId).portfolio.blocs.selection.repartition).toBe('egales');
    });
    it('la cumulative en points : 10 + 24 + 10 = 44 points sur 70 → 62,9 au dixième (↻ #1076 ; la règle d\'avant, inchangée)', () => {
        const b = banc({ pratique: cumulative(), productions: [PX, PY, PZ], evaluations: EV });
        expect(note(b, DA.ALICE)).toBe(Math.round(44 / 70 * 1000) / 10);
    });
});

/*
 * JOURNAL DES BREAK-TESTS (7 déc. 2026, session cloud, Vitest ; chaque sabotage défait ensuite, `git diff` vide sur le
 * fichier saboté). Le tableau est au rapport.
 *   P1. `_marquerEnPoints` ne marque jamais (la décision n'est pas appliquée) : 12 rouges (ce banc et la section 3 de
 *       `vue-simple-points-vrai-calcul`).
 *   P2. La moyenne en points redevient la moyenne simple (parts égales) : 11 rouges.
 *   P3. Le repli « points tous égaux » retiré (toujours la forme pondérée) : 2 rouges (A2 : le dernier bit change).
 *   P4. Le tri des « meilleures » pèse une production de 40 points × 40 : 4 rouges.
 *   P5. La carte reprend ses termes à parts égales (`poids: 1`, diviseur = nombre de retenues) : 1 rouge.
 *   P6. La carte « Méthodologie de calcul » refait la moyenne simple (après la relecture croisée) : 1 rouge.
 */
