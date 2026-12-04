/**
 * TROUVAILLE F (3 déc. 2026, tranchée par Grégoire : c'est un défaut) — une pratique passée par la dénotation gardait
 * `calcul_note: { methode: 'jugement_global' }` quand la fiche lui rendait un autre type.
 *
 * LA MESURE (4 déc. 2026, jouée ici, partie A) : le calcul suit la MÉTHODE RESTÉE, pas le type affiché. Le registre lit
 * `calcul_note` avant la famille (`methodeDeCalculDeLaPratique`). Une cumulative dont les copies donnent 86 : sans
 * jugement enregistré, aucune note (« non constructible ») ; avec un jugement saisi du temps de la dénotation, la note
 * est ce jugement (59 ici, une cible non atteinte), pas le cumul. La fiche, elle, dit « Cumulative » (sigle CUM).
 *
 * LA SOURCE (partie B) : `rendreLaMethodeALaFamilleMat` retire cette méthode dès que la fiche écrit un autre type.
 * LE STOCK n'est pas réécrit : la partie C reconnaît une pratique déjà dans cet état (`pratiqueResteeEnMethodeDuJugement`),
 * et la fiche le dit en tête (`poserAvertissementMethodeResteeMat`, 4 déc. 2026). Seul le geste « Réparer cette pratique »
 * écrit. L'écran lui-même est joué au navigateur : tests/integration/pratique-restee-en-denotation-2026-12-04.spec.js.
 *
 * BREAK-TESTS (4 déc. 2026, arbre restauré ensuite) : l'appel retiré d'`appliquerFormulaireDansCollection` → B « la
 * fiche l'appelle » rouge ; la condition `typeCanon !== 'denotation'` retirée → B « la dénotation garde sa méthode »
 * rouge ; `delete` retiré → B « la méthode part » et « la note revient » rouges ; `!== 'denotation'` devenu `=== 'denotation'`
 * dans la reconnaissance → C « la règle distingue » rouge ; l'appel de l'avertissement retiré de l'enregistrement → C
 * « l'avertissement se repose » rouge.
 */
import { describe, it, expect } from 'vitest';
import { monter, storeBase, clone, chargerAvecInterne } from './_helpers/bac-suivi.js';
import { suitDansLaFonction, tranche } from './_helpers/tranche.js';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DA = { ALICE: '2000001', BOREAL: '2000002' };

const E0 = { id: 'E0', nom: 'IDME banc', seuilMaitrise: 'M', niveaux: [
    { code: 'I', nom: 'Insuffisant', min: 0, max: 64, valeurCalcul: 40 }, { code: 'D', nom: 'En développement', min: 65, max: 74, valeurCalcul: 65 },
    { code: 'M', nom: 'Maîtrisé', min: 75, max: 84, valeurCalcul: 75 }, { code: 'E', nom: 'Étendu', min: 85, max: 100, valeurCalcul: 100 }
] };
const niveau = (n) => (n >= 85 ? 'E' : n >= 75 ? 'M' : n >= 65 ? 'D' : 'I');
const ev = (da, prodId, note, extra) => Object.assign({
    id: 'EV-' + da + '-' + prodId, etudiantDA: da, productionId: prodId, noteFinale: note, niveauFinal: niveau(note), echelleId: 'E0', ponderationCouverte: 100,
    verrouillee: true, coursId: 'GC1', groupe: '01', dateEvaluation: '2026-05-20T12:00:00.000Z', statutIntegrite: 'recevable', statutRemise: 'evalue', criteres: []
}, extra || {});

const PROD_SOM = [
    { id: 'P1', titre: 'Dissertation', type: 'travail', ponderation: 40, coursId: 'GC1' },
    { id: 'P2', titre: 'Examen', type: 'examen', ponderation: 60, coursId: 'GC1' }
];
const COPIES_SOM = [ev(DA.ALICE, 'P1', 80), ev(DA.ALICE, 'P2', 90), ev(DA.BOREAL, 'P1', 62), ev(DA.BOREAL, 'P2', 71)];
const somConfigurable = (extra) => Object.assign({ id: 'som-banc', nom: 'SOM banc', type: 'sommative', calcul_note: { methode: 'moyenne_ponderee' },
    dansBibliotheque: true, configuration: {} }, extra || {});

const MODULES = ['js/interpretation-config.js', 'js/contexte-qualification.js', 'js/entites/production-diagnostique.js', 'js/pratiques/pratique-configurable.js',
    'js/pratiques/pratique-registre.js', 'js/pratiques/pratique-manager.js', 'js/pratiques/pratique-sommative.js',
    'js/pratiques/pratique-pan-standards.js', 'js/pratiques/pratique-pan-specifications.js',
    'js/pratiques/denotation-jugements.js', 'js/portfolio.js', 'js/indices.js', { chemin: 'js/saisie-presences.js', internes: [] },
    'js/profil-etudiant-actions.js', 'js/profil-etudiant-calculs.js', 'js/profil-etudiant-helpers.js', 'js/snapshots.js', 'js/export-resultats-finaux.js'];
const OBJETS_EXPORTES = ['PratiqueManager', 'denotationJugements', 'modalitesEvaluation', 'profilActuelDA', 'etudiantsListeCache', 'PRATIQUE_DEFAUT', 'SEUILS_PAR_DEFAUT', '__audit', 'ProductionDiagnostique', '_exportResultats'];

function banc({ pratique, productions, evaluations, jugements = {}, pratiqueId = null }) {
    const store = storeBase();
    store.test_groupeEtudiants = store.test_groupeEtudiants.filter(e => e.da === DA.ALICE || e.da === DA.BOREAL);
    store.test_groupesCours[0].pratiqueId = pratiqueId || pratique.id;
    store.test_pratiquesConfigurables = pratique ? [clone(pratique)] : [];
    store.test_echellesTemplates = [clone(E0)];
    store.test_productions = clone(productions);
    store.test_evaluationsSauvegardees = clone(evaluations);
    store.test_jugementsDenotation = clone(jugements);
    const journal = [];
    let win = null;
    const classe = (nom) => function (config) { return new win[nom](config); };
    const b = monter(store, {
        modules: MODULES, objetsExportes: OBJETS_EXPORTES, aujourdhui: '2026-10-28', journal,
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
    return Object.assign(b, { journal, pratiqueId: pratiqueId || pratique.id });
}
/** Les chemins de la note pour un élève. `profil` : la note du profil (standards), à deux décimales, non arrondie à l'entier. */
function note(b, da = DA.ALICE) {
    const sim = b.win.simulerIndices(da, b.pratiqueId);
    const d = b.win.calculerDetailsNoteFinale(da);
    const entree = b.store.test_indicesCP[da] && b.store.test_indicesCP[da].actuel;
    const ex = b.win._exportResultats;
    const ligne = ex
        ? ex.construireLignesSynthese([{ da, nom: 'X', prenom: 'Y' }], { pratiqueId: b.pratiqueId, notesFinales: ex.notesFinaliseesDe(b.pratiqueId) },
            (x, id) => b.win.simulerIndices(x, id))[0] : null;   // E7 : la case, lue comme l'export la lit
    return {
        P: entree ? (entree.noteConstructible === false ? null : entree.P) : null,
        comparateur: sim && sim.noteConstructible !== false ? sim.P : null,
        profil: d && typeof d.noteFinale === 'number' ? Math.round(d.noteFinale * 100) / 100 : null,
        export: ligne ? [ligne[8], ligne[9]] : null
    };
}


/** L'état laissé par la fiche avant le correctif : le type rendu, la méthode du jugement restée, les cibles encore là. */
const etatF = (type) => ({ id: 'f-banc', nom: 'Passée par la dénotation', type, calcul_note: { methode: 'jugement_global' }, dansBibliotheque: true,
    configuration: { type, modeDEN: 'eliminee', objectifs: [{ id: 'c1', nom: 'Lire' }, { id: 'c2', nom: 'Écrire' }], suggestion: { methode: 'mode' } } });
const JUGEMENT = { 'f-banc': { [DA.ALICE]: { ciblesAtteintes: ['c1'], noteFinale: 70, justification: 'Banc', date: '2026-05-01' } } };
const noteDe = (pratique, jugements) => note(banc({ pratique, productions: PROD_SOM, evaluations: COPIES_SOM, jugements }));

function fiche() {
    const win = { addEventListener() {}, removeEventListener() {} };
    chargerAvecInterne('js/pratiques-gestion.js', { db: { getSync: (k, d) => d, setSync: () => true }, cle: (k) => k, echapperHtml: (x) => String(x),
        document: { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener() {} } },
    win, ['rendreLaMethodeALaFamilleMat', 'pratiqueResteeEnMethodeDuJugement', 'MOTS_METHODE_RESTEE', 'motsDeLaMethodeRestee']);
    return win.__audit['pratiques-gestion.js'];
}
const F = fiche();

describe('A · la mesure : le calcul suit la méthode restée, pas le type affiché', () => {
    it('une cumulative saine : (80 × 40 + 90 × 60) / 100 = 86', () => {
        expect(noteDe(Object.assign(etatF('sommative'), { calcul_note: undefined }))).toMatchObject({ P: 86, comparateur: 86, export: [86, 'provisoire'] });
    });
    it('la même, restée en méthode « jugement » : aucune note, alors que la fiche dit « Cumulative »', () => {
        const b = banc({ pratique: etatF('sommative'), productions: PROD_SOM, evaluations: COPIES_SOM });
        expect(b.win.methodeDeCalculDeLaPratique(b.store.test_pratiquesConfigurables[0])).toBe('jugement_global');
        expect(b.win.familleDeduiteDeLaPratique(b.store.test_pratiquesConfigurables[0]).sigle).toBe('CUM');
        expect(note(b)).toMatchObject({ P: null, comparateur: null, export: ['', 'non constructible'] });
    });
    it('… et avec un jugement saisi du temps de la dénotation, la note est ce jugement, pas le cumul', () => {
        expect(noteDe(etatF('sommative'), JUGEMENT)).toMatchObject({ P: 59, comparateur: 59, export: [59, 'provisoire'] });
    });
});

describe('B · la source : un type rendu ne garde plus la méthode du jugement', () => {
    it('la méthode part pour chacun des quatre autres types', () => {
        for (const type of ['sommative', 'standards', 'specifications', 'cibles', 'pan-specifications']) {
            const p = etatF(type);
            F.rendreLaMethodeALaFamilleMat(p, type === 'pan-specifications' ? 'specifications' : type);
            expect(p.calcul_note, type).toBeUndefined();
        }
    });
    it('la dénotation garde sa méthode ; un type vide ne retire rien', () => {
        const den = etatF('denotation');
        F.rendreLaMethodeALaFamilleMat(den, 'denotation');
        expect(den.calcul_note).toEqual({ methode: 'jugement_global' });
        const sansType = etatF('');
        F.rendreLaMethodeALaFamilleMat(sansType, '');
        expect(sansType.calcul_note).toEqual({ methode: 'jugement_global' });
    });
    it('toute autre méthode portée reste (un modèle, l\'assistant)', () => {
        for (const methode of ['moyenne_ponderee', 'conversion_niveaux', 'specifications', 'niveaux_par_cible']) {
            const p = Object.assign(etatF('sommative'), { calcul_note: { methode, autre: 1 } });
            F.rendreLaMethodeALaFamilleMat(p, 'sommative');
            expect(p.calcul_note).toEqual({ methode, autre: 1 });
        }
        expect(() => F.rendreLaMethodeALaFamilleMat({}, 'sommative')).not.toThrow();
        expect(() => F.rendreLaMethodeALaFamilleMat(null, 'sommative')).not.toThrow();
    });
    it('la fiche l\'appelle à chaque enregistrement, une fois le type lu', () => {
        const source = readFileSync(path.join(racine, 'js/pratiques-gestion.js'), 'utf8');
        expect(suitDansLaFonction(source, 'function appliquerFormulaireDansCollection(lues) {', 'const typeCanon = ',
            'rendreLaMethodeALaFamilleMat(configurations[index], typeCanon);')).toBe(true);
    });
    it('la note revient : 86, avec ou sans jugement resté en base', () => {
        const p = etatF('sommative');
        F.rendreLaMethodeALaFamilleMat(p, 'sommative');
        expect(noteDe(p)).toMatchObject({ P: 86, comparateur: 86, export: [86, 'provisoire'] });
        expect(noteDe(p, JUGEMENT)).toMatchObject({ P: 86, comparateur: 86 });
    });
});

describe('C · le stock : la fiche reconnaît une pratique déjà dans cet état, et ne la réécrit pas d\'elle-même', () => {
    const SOURCE = readFileSync(path.join(racine, 'js/pratiques-gestion.js'), 'utf8');
    it('la règle distingue l\'état resté d\'une dénotation et d\'une pratique saine', () => {
        const dansLEtat = F.pratiqueResteeEnMethodeDuJugement;
        expect(dansLEtat(etatF('sommative'))).toBe(true);
        expect(dansLEtat(etatF('specifications'))).toBe(true);
        expect(dansLEtat({ calcul_note: { methode: 'jugement_global' }, configuration: { type: 'standards' } })).toBe(true);   // le type sous `configuration` (la démo, ses copies)
        expect(dansLEtat(etatF('denotation'))).toBe(false);
        expect(dansLEtat(Object.assign(etatF('sommative'), { calcul_note: { methode: 'moyenne_ponderee' } }))).toBe(false);
        expect(dansLEtat(Object.assign(etatF('sommative'), { calcul_note: undefined }))).toBe(false);
        expect(dansLEtat({ calcul_note: { methode: 'jugement_global' } })).toBe(false);   // sans type : non jugée
        expect(dansLEtat(null)).toBe(false);
    });
    it('une pratique réparée n\'est plus reconnue', () => {
        const p = etatF('sommative');
        F.rendreLaMethodeALaFamilleMat(p, 'sommative');
        expect(F.pratiqueResteeEnMethodeDuJugement(p)).toBe(false);
    });
    it('l\'avertissement se pose à l\'ouverture de la fiche et se repose après chaque enregistrement', () => {
        expect(suitDansLaFonction(SOURCE, 'async function chargerPratiquePourModif(pratiqueId) {', 'rendreChainePratique();', 'poserAvertissementMethodeResteeMat();')).toBe(true);
        expect(suitDansLaFonction(SOURCE, 'async function sauvegarderConfigPratiqueMat() {', 'await modifierEtAnnoncer(cle(\'pratiquesConfigurables\'), appliquerFormulaireDansCollection',
            'poserAvertissementMethodeResteeMat();')).toBe(true);
    });
    it('rien ne réécrit le stock : le correctif n\'est appelé que par l\'enregistrement, et l\'avertissement n\'écrit pas', () => {
        expect(SOURCE.split('rendreLaMethodeALaFamilleMat(').length - 1).toBe(2);   // sa définition, et son seul appel
        const corps = tranche(SOURCE, 'function poserAvertissementMethodeResteeMat() {', '\n}\n', { longueurMin: 200 });
        expect(corps).not.toMatch(/setSync|modifierEtAnnoncer|db\.modifier|sauvegarder/);
        expect(suitDansLaFonction(SOURCE, 'function reparerMethodeResteeMat() {', 'return sauvegarderConfigPratiqueMat();')).toBe(true);
    });
    it('les mots décidés par Grégoire le 4 déc., mot pour mot ; aucun tiret long, aucune donnée de la personne', () => {
        const M = F.MOTS_METHODE_RESTEE;
        expect(M.titre).toBe('Cette pratique calcule encore comme une dénotation.');
        expect(M.bouton).toBe('Réparer cette pratique');
        expect(M.texte).toBe('Elle a déjà eu le type «\u00a0Dénotation\u00a0», puis en a reçu un autre. Depuis, sa note attend ton jugement au lieu de se calculer\u00a0: tes étudiant·es n’ont pas de note, ou gardent celle d’un ancien jugement. Touche «\u00a0Réparer cette pratique\u00a0»\u00a0: la note se calculera selon le type affiché. Aucune évaluation n’est modifiée.');
        expect(M.texteHybride).toBe('Sa note est juste, mais le profil de tes étudiant·es montre encore un onglet «\u00a0Jugement\u00a0» qui ne sert plus. Touche «\u00a0Réparer cette pratique\u00a0»\u00a0: l’onglet partira. Aucune évaluation n’est modifiée.');
        expect(M.titre + M.texte + M.bouton + M.titreHybride + M.texteHybride).not.toMatch(/—|\$\{/);
    });
    it('en type hybride la note reste juste (mesuré au navigateur) : la fiche ne dit pas « pas de note », elle nomme l\'onglet « Jugement »', () => {
        const M = F.MOTS_METHODE_RESTEE;
        const hybride = F.motsDeLaMethodeRestee(etatF('standards'));
        expect(hybride.titre).toBe('Cette pratique garde une trace de la dénotation.');
        expect(hybride.texte).toBe(M.texteHybride);
        expect(hybride.texte).toContain('Sa note est juste');
        expect(hybride.texte).not.toMatch(/pas de note|attend ton jugement/);
        expect(hybride.bouton).toBe('Réparer cette pratique');
        for (const type of ['sommative', 'specifications', 'cibles']) {
            expect(F.motsDeLaMethodeRestee(etatF(type)).titre, type).toBe(M.titre);
            expect(F.motsDeLaMethodeRestee(etatF(type)).texte, type).toBe(M.texte);
        }
        expect(SOURCE).toContain('const mots = motsDeLaMethodeRestee(enregistree);');
    });
});
