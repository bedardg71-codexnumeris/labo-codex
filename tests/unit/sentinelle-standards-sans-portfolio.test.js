/**
 * SENTINELLE (28 oct. 2026) — DES STANDARDS SANS PORTFOLIO, LOT 1 : LE POOL SANS ARTEFACTS (LE CALCUL).
 *
 * Chantier de Grégoire (28 oct., 14 h 54) : « La [PAN] standard peut ne pas avoir de portfolio dans d'autres disciplines
 * que la littérature, par exemple en chimie. » Plan : plans de travail/PLAN-2026-10-28-standards-sans-portfolio.md (§ 1,
 * le banc ; § 3, lot 1) ; décisions : DECISIONS-2026-10-28-construction-de-la-note.md (Q1 à Q6, mots neufs 1 et 2,
 * erratum de Q3, mot neuf 3) ; consignes : CONSIGNE-LOT-2026-10-28-standards-sans-portfolio-lot-1.md et sa retouche (R1-R3).
 *
 * VERROUILLÉ ICI :
 *   A. Le pool sans « Artefact » prend les productions quelle que soit leur pondération (avant : les seules non pondérées) ;
 *      une catégorie n'y restreint rien hors hybride (retouche R1). Avec un « Artefact », le pool d'aujourd'hui (GREG-0 à 2).
 *   B. La cause d'une note qui manque (mot neuf 2), au caractère près : une source, trois lecteurs (profil, rapport, export).
 *   C. La formule du récit (mot neuf 1) : une partie absente ne s'écrit pas ; jamais « terminale × 0 % ».
 *   D. Le doublon réconcilié n'est plus dit « remplacée par une reprise » : ni au récit, ni à la tuile du registre ; aux deux
 *      récits (Standards, sommatif), il se dit « en double · comptée une seule fois » (mot neuf 3, retouche R3).
 *   F. Lot 2 (29 oct. 2026) : les lecteurs secondaires (dépistage, panneau « Engagement », « ≥ Min. », export recherche et
 *      profils RLO, « à venir » du PDF) lisent le pool de la note ; GREG-0 à 2 inchangés, CHIM-1, 3, 5 : le pool, ni plus ni moins.
 *   G. Lot 3 (29 oct. 2026) : sans « Artefact », la zone « À vérifier » des Productions dit le texte 1 (TEXTES, lu dans le fichier)
 *      au lieu des règles 3a, 3b et 5 ; la pondération n'est plus exigée en Standards, sauf pour la terminale et le conteneur
 *      (retouche du verdict) ; la définition « Évaluation terminale »
 *      dit le texte 2. Avec des artefacts (GREG), les avertissements d'avant, mot pour mot.
 *   H. Lot 4 (29 oct. 2026) : sans « Artefact » et hors hybride, « Productions qui comptent dans la note » (TEXTES, lus dans le
 *      fichier) ; une production décochée sort de la note et des lecteurs du lot 2 ; GREG ne change pas ; le partage ne l'emporte pas.
 *   I. Lot 5 (29 oct. 2026) : une seule fonction pour la variante des mots ; sans « Artefact » (ou sans aucune production), l'assistant,
 *      la fiche, le récit et `obtenirTermeProduction` disent « productions » (TEXTES, lus dans le fichier) ; GREG garde les siens, 84,8
 *      compris ; `utiliser` et `nombreTotal` ne s'écrivent plus, une pratique qui les porte les garde.
 *
 * Données fictives (Alice, Boréal). Banc : les modules RÉELS (le bac du banc du 28 oct.). Aucune écriture dans `js/`.
 * Stock : rien n'est réécrit ; tout se lit au calcul (les captures déjà prises gardent leur P).
 * BREAK-TESTS : journal en fin de fichier.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { monter, storeBase, clone } from './_helpers/bac-suivi.js';
import { chargerScript } from './_helpers/charger-script.js';
import { tranche } from './_helpers/tranche.js';
import { versProduction } from './_helpers/copie-devient-production.js';   // ↻ 22 déc. 2026 : « copie » devient « production »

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

/** La forme que l'assistant écrit (wizard-pratique-v2.js). */
function std({ methodeSelection = 'meilleurs', nombreARetenir = 3, categories = null } = {}) {
    const portfolio = { utiliser: true, nombreTotal: 6, nombreARetenir, methodeSelection, minimumCompletion: 3 };
    return { id: 'std-banc', nom: 'STD banc', type: 'standards', calcul_note: { methode: 'conversion_niveaux' }, dansBibliotheque: true,
        configuration: Object.assign({ approcheEvaluation: 'par-artefacts', echelleId: 'E0', grilleId: null, portfolio, notesFinales: false },
            categories ? { categories } : {}) };
}
/* Chimie : trois laboratoires, deux examens, pondérés comme le formulaire Productions l'exige hors « Artefact ». */
function prodChimie({ ponderees = true, terminale = false, categories = null } = {}) {
    const l = [
        { id: 'L1', titre: 'Laboratoire 1', type: 'laboratoire', numero: 1, ponderation: 15 },
        { id: 'L2', titre: 'Laboratoire 2', type: 'laboratoire', numero: 2, ponderation: 15 },
        { id: 'L3', titre: 'Laboratoire 3', type: 'laboratoire', numero: 3, ponderation: 15 },
        { id: 'X1', titre: 'Examen 1', type: 'examen', numero: 4, ponderation: 25 },
        { id: 'X2', titre: 'Examen 2', type: terminale ? 'terminale' : 'examen', numero: 5, ponderation: 30 }
    ].map(p => Object.assign(p, { coursId: 'GC1' }, categories ? { categorie: categories[p.id] } : {}));
    if (!ponderees) l.forEach(p => { delete p.ponderation; });
    return l;
}
const NOTES_CHIMIE = { [DA.ALICE]: { L1: 70, L2: 80, L3: 90, X1: 60, X2: 85 }, [DA.BOREAL]: { L1: 55, L2: 65, L3: 75, X1: 80, X2: 70 } };
const COPIES_CHIMIE = [];
for (const da of [DA.ALICE, DA.BOREAL]) for (const [p, n] of Object.entries(NOTES_CHIMIE[da])) COPIES_CHIMIE.push(ev(da, p, n));
/** Les copies d'Alice réduites à `ids` ; celles de Boréal restent (la production est évaluée dans le groupe). */
const seulement = (ids) => COPIES_CHIMIE.filter(c => c.etudiantDA !== DA.ALICE || ids.includes(c.productionId));
const CATEGORIES = { actif: true, selection: { nombreARetenir: 2, ponderation: 65 }, obligatoires: { nombre: 2, ponderation: 35 } };
const CATEGORIES_CHIMIE = { L1: 'selection', L2: 'selection', L3: 'selection', X1: 'obligatoire', X2: 'obligatoire' };

/* La pratique de Grégoire : six artefacts, un conteneur à 60, une terminale à 40 (STD-1 du banc du 28 oct. = 84,8). */
function prodGreg() {
    const l = [{ id: 'PF', titre: 'Portfolio', type: 'portfolio', ponderation: 60, coursId: 'GC1' }];
    ['A1', 'A2', 'A3', 'A4', 'A5', 'A6'].forEach((id, i) => l.push({ id, titre: 'Artefact ' + (i + 1), type: 'artefact-portfolio', numero: i + 1, ponderation: 0, coursId: 'GC1' }));
    l.push({ id: 'T1', titre: 'Analyse finale', type: 'terminale', numero: 7, ponderation: 40, coursId: 'GC1' });
    return l;
}
const NOTES_GREG = { A1: 60, A2: 70, A3: 88, A4: 92, A5: 75, A6: 80, T1: 82 };
const COPIES_GREG = Object.entries(NOTES_GREG).map(([p, n]) => ev(DA.ALICE, p, n));

const MODULES = ['js/interpretation-config.js', 'js/contexte-qualification.js', 'js/entites/production-diagnostique.js', 'js/pratiques/pratique-configurable.js',
    'js/pratiques/pratique-registre.js', 'js/pratiques/pratique-manager.js', 'js/pratiques/pratique-sommative.js',
    'js/pratiques/pratique-pan-standards.js', 'js/pratiques/pratique-pan-specifications.js',
    'js/pratiques/denotation-jugements.js', 'js/portfolio.js', 'js/indices.js', { chemin: 'js/saisie-presences.js', internes: [] },
    'js/profil-etudiant-actions.js', 'js/profil-etudiant-calculs.js', 'js/profil-etudiant-helpers.js', 'js/snapshots.js', 'js/export-resultats-finaux.js'];
const OBJETS_EXPORTES = ['PratiqueManager', 'denotationJugements', 'modalitesEvaluation', 'profilActuelDA', 'etudiantsListeCache', 'PRATIQUE_DEFAUT', 'SEUILS_PAR_DEFAUT', '__audit', 'ProductionDiagnostique', '_exportResultats'];

function banc({ pratique, productions, evaluations, modules = [], prefs = {}, globauxEnPlus = {} }) {
    const store = storeBase();
    store.test_groupeEtudiants = store.test_groupeEtudiants.filter(e => e.da === DA.ALICE || e.da === DA.BOREAL);
    store.test_groupesCours[0].pratiqueId = pratique.id;
    store.test_pratiquesConfigurables = [clone(pratique)];
    store.test_echellesTemplates = [clone(E0)];
    store.test_productions = clone(productions);
    store.test_evaluationsSauvegardees = clone(evaluations);
    store.test_jugementsDenotation = {};
    let win = null;
    const classe = (nom) => function (config) { return new win[nom](config); };
    const b = monter(store, {
        modules: MODULES.concat(modules), objetsExportes: OBJETS_EXPORTES, aujourdhui: '2026-10-28', journal: [], prefs,
        globaux: {
            PratiqueConfigurable: classe('PratiqueConfigurable'), PratiqueSommative: classe('PratiqueSommative'), PratiquePANStandards: classe('PratiquePANStandards'),
            PratiquePanSpecifications: classe('PratiquePanSpecifications'),
            obtenirEcheanceEffective: (production) => ({ date: production.dateEcheance || null, assignee: true }),
            resoudreModeleParId: (type, id) => { const l = store['test_' + (type === 'echelle' ? 'echellesTemplates' : 'grillesTemplates')] || []; return clone(l.find(m => m && m.id === id) || null); },
            obtenirInterventionsEtudiant: () => [], aDesInfosConfidentielles: () => false, ...globauxEnPlus
        }
    });
    win = b.win;
    win.calculerEtStockerIndicesCP();
    return Object.assign(b, { pratiqueId: pratique.id });
}

/** Les quatre chemins de la note (P stocké, Comparateur, profil, export) et ce que chacun dit d'une note qui manque. */
function note(b, da = DA.ALICE) {
    const w = b.win;
    const d = w.calculerDetailsNoteFinale(da);
    const entree = b.store.test_indicesCP[da] && b.store.test_indicesCP[da].actuel;
    const sim = w.simulerIndices(da, b.pratiqueId);
    const ex = w._exportResultats;
    const ligne = ex.construireLignesSynthese([{ da, nom: 'X', prenom: 'Y' }], { pratiqueId: b.pratiqueId, notesFinales: ex.notesFinaliseesDe(b.pratiqueId) },
        (x, id) => w.simulerIndices(x, id))[0];
    return {
        P: entree && entree.noteConstructible !== false ? entree.P : null,
        comparateur: sim && sim.noteConstructible !== false ? sim.P : null,
        profil: typeof d.noteFinale === 'number' ? Math.round(d.noteFinale * 100) / 100 : d.noteFinale,
        erreur: d.erreur,
        cause: w.causeNoteNonConstructible(da),
        export: [ligne[8], ligne[9]],
        formule: d.recit ? d.recit.synthese.formuleTexte : null,
        recit: d.recit ? d.recit.resultats : []
    };
}
const avec = (pratique, productions, evaluations) => note(banc({ pratique, productions, evaluations }));

// Les phrases du mot neuf 2, validées par Grégoire le 28 oct. 2026 à 20 h 13 — recopiées, au caractère près.
const AUCUNE_PRODUCTION = 'Aucune production retenue pour la note n\'est encore évaluée.';
// La phrase d'un pool d'artefacts sans évaluation (9 nov. 2026, 17 h 38 : Grégoire remplace « Aucun artefact du portfolio n'est encore évalué. », validée le 28 oct., par cette phrase, partout).
const AUCUN_ARTEFACT = 'Aucune production n\'est encore évaluée.';
// 20 nov. 2026 : la pratique se nomme « Par sélection de productions ». Les deux phrases se lisent dans le fichier de textes
// validés du renommage (repère M5), plus dans celui du 28 oct.
const RENOMMAGE = versProduction(readFileSync(join(resolve(import.meta.dirname, '..', '..'), 'plans de travail/TEXTES-2026-11-20-selection-de-productions.md'), 'utf8'));
/** Les textes `> …` d'un repère du renommage (V1, A5, M5…), lus dans le fichier. */
const texteRenomme = (repere, fichier = RENOMMAGE) => fichier.split(/^## /m).find(s => s.startsWith(repere + ' ·')).split('\n').filter(l => l.startsWith('> ')).map(l => l.slice(2).trim());
// 21 nov. 2026, 7 h 44 (choix de Grégoire ; les sources ne tranchent pas) : la pratique n'est plus dite « PAN ». L'encadré F4
// se lit dans le fichier du 21 nov., qui remplace pour lui celui du 20 nov.
const SANS_PAN = versProduction(readFileSync(join(resolve(import.meta.dirname, '..', '..'), 'plans de travail/TEXTES-2026-11-21-selection-sans-PAN.md'), 'utf8'));
// ↻ 27 nov. 2026 (trois familles : « Par sélection de productions » s'appelle « Hybride ») : M5, T2 et F4 se lisent dans le
// fichier du 27 nov., qui remplace pour eux ceux du 20 et du 21 nov. (intacts).
const FAMILLES_27 = versProduction(readFileSync(join(resolve(import.meta.dirname, '..', '..'), 'plans de travail/TEXTES-2026-11-27-familles-cum-hyb.md'), 'utf8'));
const TERMINALE_SEULE_PRODUCTIONS = texteRenomme('M5', FAMILLES_27)[0];
const TERMINALE_SEULE_ARTEFACTS = texteRenomme('M5', FAMILLES_27)[1];

/* ================================================================ A. LE POOL */
describe('A · le pool sans « Artefact » prend les productions évaluées, quelle que soit leur pondération', () => {
    it('GREG-0 à GREG-2 : la pratique de Grégoire garde sa note, 84,8 (l\'invariant, décision Q2)', () => {
        expect(avec(std(), prodGreg(), COPIES_GREG)).toMatchObject({ profil: 84.8, P: 84.8, comparateur: 84.8, export: [84.8, 'provisoire'], erreur: null });
        const sansPortfolio = std(); sansPortfolio.configuration.portfolio.utiliser = false;   // GREG-1
        expect(avec(sansPortfolio, prodGreg(), COPIES_GREG).profil).toBe(84.8);
        // GREG-2 : une production pondérée de plus, « obligatoire », et A1 « sélection », hors hybride.
        const g2 = prodGreg().concat([{ id: 'W1', titre: 'Exercice', type: 'travail', numero: 8, ponderation: 10, coursId: 'GC1', categorie: 'obligatoire' }]);
        g2.find(p => p.id === 'A1').categorie = 'selection';
        expect(avec(std(), g2, COPIES_GREG.concat([ev(DA.ALICE, 'W1', 50)])).profil).toBe(84.8);
    });

    it('CHIM-1 laboratoires et examens pondérés, « Tous » : 77 (avant : non constructible, sans cause)', () => {
        expect(avec(std({ methodeSelection: 'tous' }), prodChimie(), COPIES_CHIMIE))
            .toMatchObject({ profil: 77, P: 77, comparateur: 77, export: [77, 'provisoire'], erreur: null });
    });

    it('CHIM-2 et CHIM-5 (les mêmes sans pondération ; plus un test diagnostique) restent 77', () => {
        expect(avec(std({ methodeSelection: 'tous' }), prodChimie({ ponderees: false }), COPIES_CHIMIE).profil).toBe(77);
        const c5 = prodChimie({ ponderees: false }).concat([{ id: 'D0', titre: 'Test diagnostique', type: 'quiz', numero: 0, diagnostique: true, coursId: 'GC1' }]);
        expect(avec(std({ methodeSelection: 'tous' }), c5, COPIES_CHIMIE.concat([ev(DA.ALICE, 'D0', 10)])).profil).toBe(77);
    });

    it('CHIM-3 hybride, labos « sélection » (N = 2), examens « obligatoire », pondérés : 80,63 (avant : non constructible)', () => {
        // (80 + 90) / 2 × 65 + (60 + 85) / 2 × 35, sur 100.
        expect(avec(std({ categories: CATEGORIES }), prodChimie({ categories: CATEGORIES_CHIMIE }), COPIES_CHIMIE))
            .toMatchObject({ profil: 80.63, P: 80.6, comparateur: 80.6 });
    });

    it('CHIM-4 l\'Examen 2 typé terminale (30 %), le reste pondéré : 75 × 70 % + 85 × 30 % = 78 (avant : non constructible ; erratum de Q3)', () => {
        expect(avec(std({ methodeSelection: 'tous' }), prodChimie({ terminale: true }), COPIES_CHIMIE)).toMatchObject({ profil: 78, P: 78, export: [78, 'provisoire'] });
    });

    it('une catégorie restée hors hybride, sans « Artefact » : elle ne restreint rien, toutes les productions sont au pool (77)', () => {
        // Retouche R1 (28 oct. 2026) : une catégorie ne compte qu'en hybride. La catégorie est écrite sur la PRODUCTION et
        // survit au retrait de l'hybride ; au lot 1, elle restreignait le pool à L1 (70).
        for (const ponderees of [true, false]) {
            const p = prodChimie({ ponderees }); p.find(x => x.id === 'L1').categorie = 'selection';
            expect(avec(std({ methodeSelection: 'tous' }), p, COPIES_CHIMIE).profil, ponderees ? 'pondérées' : 'non pondérées').toBe(77);
        }
    });

    it('la marque « obligatoire » d\'une terminale ne fait pas un pool désigné (#339) : les autres productions restent au pool', () => {
        const p = prodChimie({ terminale: true }); p.find(x => x.id === 'X2').categorie = 'obligatoire';
        expect(avec(std({ methodeSelection: 'tous' }), p, COPIES_CHIMIE).profil).toBe(78);
    });
});

/* ================================================================ B. LA CAUSE */
describe('B · une note qui manque dit pourquoi (mot neuf 2), au profil, au rapport et à l\'export', () => {
    const attendu = (phrase) => ({ profil: null, P: null, comparateur: null, erreur: phrase, cause: phrase, export: ['', 'non constructible – ' + phrase] });

    it('CHIM-6 seule l\'Examen 2 (terminale) est évalué : non constructible, la seconde phrase, « productions »', () => {
        expect(avec(std({ methodeSelection: 'tous' }), prodChimie({ terminale: true }), seulement(['X2']))).toMatchObject(attendu(TERMINALE_SEULE_PRODUCTIONS));
    });
    it('CHIM-7 rien d\'évalué : la première phrase, « productions »', () => {
        expect(avec(std({ methodeSelection: 'tous' }), prodChimie(), seulement([]))).toMatchObject(attendu(AUCUNE_PRODUCTION));
    });
    it('GREG-3 aucun artefact évalué : la première phrase, « artefact »', () => {
        expect(avec(std(), prodGreg(), [])).toMatchObject(attendu(AUCUN_ARTEFACT));
    });
    it('GREG-4 seule la terminale : la seconde phrase, « artefacts du portfolio »', () => {
        expect(avec(std(), prodGreg(), COPIES_GREG.filter(c => c.productionId === 'T1'))).toMatchObject(attendu(TERMINALE_SEULE_ARTEFACTS));
    });

    it('une note qui se calcule, ou une erreur de configuration, ne porte pas la phrase', () => {
        expect(avec(std({ methodeSelection: 'tous' }), prodChimie(), COPIES_CHIMIE).cause).toBeNull();
        const sansPoidsTerminale = prodChimie({ terminale: true }); delete sansPoidsTerminale.find(x => x.id === 'X2').ponderation;
        const n = avec(std({ methodeSelection: 'tous' }), sansPoidsTerminale, seulement([]));
        expect(n.erreur).toMatch(/^Pondération manquante/);
        expect(n.cause).toBeNull();
    });

    it('la source unique : la carte du profil, le rapport et l\'export rendent la même chaîne (CHIM-6)', () => {
        const b = banc({ pratique: std({ methodeSelection: 'tous' }), productions: prodChimie({ terminale: true }), evaluations: seulement(['X2']),
            modules: ['js/profil-etudiant-rapport.js', { chemin: 'js/profil-etudiant-sections-affichage.js', internes: ['genererSectionProductions'] }] });
        const carte = b.win.__audit['profil-etudiant-sections-affichage.js'].genererSectionProductions(DA.ALICE);
        expect(carte).toContain('<div class="note-finale-non-evalue">' + b.win.echapperHtml(TERMINALE_SEULE_PRODUCTIONS) + '</div>');
        expect(b.win.genererRapportAPI(DA.ALICE)).toContain('Performance : non constructible (' + TERMINALE_SEULE_PRODUCTIONS + ')');
        expect(note(b).export[1]).toBe('non constructible – ' + TERMINALE_SEULE_PRODUCTIONS);
    });

    it('retouche R2 et R2 bis : une cause propre à l\'étudiant·e garde la carte (son titre) et son bouton, sans note, sans l\'alerte ni son bouton (CHIM-6, GREG-3)', () => {
        const carte = (pratique, productions, evaluations, phrase) => {
            const { win } = banc({ pratique, productions, evaluations,
                modules: [{ chemin: 'js/profil-etudiant-sections-affichage.js', internes: ['genererSectionProductions'] }] });
            return [win.__audit['profil-etudiant-sections-affichage.js'].genererSectionProductions(DA.ALICE), win.echapperHtml(phrase)];
        };
        for (const [cas, [html, phrase]] of [
            ['CHIM-6', carte(std({ methodeSelection: 'tous' }), prodChimie({ terminale: true }), seulement(['X2']), TERMINALE_SEULE_PRODUCTIONS)],
            ['GREG-3', carte(std(), prodGreg(), [], AUCUN_ARTEFACT)]]) {
            expect(html, cas).toContain('Note provisoire de session');
            expect(html, cas).toContain('<div class="note-finale-non-evalue">' + phrase + '</div>');
            expect(html, cas).not.toContain('Note finale non calculable');
            expect(html, cas).toContain('title="Modifier le statut (provisoire / finale) et les pondérations dans les réglages de la pratique">Réglages de la pratique</button>');
            expect(html, cas).not.toContain('corriger ses paramètres');
            expect(html, cas).not.toContain('note-finale-total');
            expect(html, cas).not.toContain('Basée uniquement sur le portfolio');
        }
    });

    it('retouche R2 : une erreur de configuration garde l\'alerte et le bouton des réglages', () => {
        const sansPoidsTerminale = prodChimie({ terminale: true }); delete sansPoidsTerminale.find(x => x.id === 'X2').ponderation;
        const html = banc({ pratique: std({ methodeSelection: 'tous' }), productions: sansPoidsTerminale, evaluations: seulement([]),
            modules: [{ chemin: 'js/profil-etudiant-sections-affichage.js', internes: ['genererSectionProductions'] }] })
            .win.__audit['profil-etudiant-sections-affichage.js'].genererSectionProductions(DA.ALICE);
        expect(html).toContain('<strong>Note finale non calculable.</strong> Pondération manquante');
        expect(html).toContain('Ouvrir les réglages de cette pratique pour corriger ses paramètres');
    });

    it('le panneau « Développement des habiletés » garde sa règle et son « aucun évalué » : la cause n\'est pas une erreur de configuration (GREG-3)', () => {
        const b = banc({ pratique: std(), productions: prodGreg(), evaluations: [],
            modules: [{ chemin: 'js/profil-etudiant-sections-affichage.js', internes: ['_lireNotePourPanneauHabiletes'] }] });
        const lue = b.win.__audit['profil-etudiant-sections-affichage.js']._lireNotePourPanneauHabiletes(DA.ALICE, prodGreg());
        expect(lue).not.toBeNull();
        expect(lue.retenues).toEqual([]);
    });

    it('la phrase n\'est écrite qu\'à un endroit : le registre de la famille Standards', async () => {
        const { readFileSync, readdirSync } = await import('node:fs');
        const path = await import('node:path');
        const racine = path.resolve(import.meta.dirname, '..', '..');
        const fichiers = ['js', 'js/pratiques'].flatMap(d => readdirSync(path.join(racine, d)).filter(f => f.endsWith('.js')).map(f => d + '/' + f));
        const lieux = fichiers.filter(f => readFileSync(path.join(racine, f), 'utf8').includes('ne se calcule pas sur la terminale seule'));
        expect(lieux).toEqual(['js/pratiques/pratique-registre.js']);
    });
});

/* ================================================================ C. LA FORMULE */
describe('C · la formule du récit (mot neuf 1) : une partie absente ne s\'écrit pas', () => {
    it('avec un « Artefact » et une terminale : « portfolio × 60 % + terminale × 40 % » (inchangé)', () => {
        expect(avec(std(), prodGreg(), COPIES_GREG).formule).toBe('portfolio × 60 % + terminale × 40 %');
    });
    it('sans « Artefact », avec une terminale : « productions retenues × 70 % + terminale × 30 % »', () => {
        expect(avec(std({ methodeSelection: 'tous' }), prodChimie({ terminale: true }), COPIES_CHIMIE).formule).toBe('productions retenues × 70 % + terminale × 30 %');
    });
    // Texte 10 du lot 5 (21 h 45) : la même forme qu'avec une terminale, sans le terme absent.
    it('avec un « Artefact », sans terminale : « portfolio × 100 % »', () => {
        const sansTerminale = prodGreg().filter(p => p.type !== 'terminale' && p.type !== 'portfolio');
        expect(avec(std(), sansTerminale, COPIES_GREG).formule).toBe('portfolio × 100\u00a0%');
    });
    it('sans « Artefact » ni terminale : « productions retenues × 100 % » (jamais « terminale × 0 % »)', () => {
        const n = avec(std({ methodeSelection: 'tous' }), prodChimie(), COPIES_CHIMIE);
        expect(n.formule).toBe('productions retenues × 100\u00a0%');
        expect(n.formule).not.toContain('terminale');
    });
});

/* ================================================================ D. LE DOUBLON RÉCONCILIÉ */
describe('D · un doublon réconcilié n\'est pas « remplacée par une reprise »', () => {
    // A2 : une reprise réévaluée (l'originale est remplacée) ; A3 : un doublon note-égale réconcilié (#360).
    const copies = () => COPIES_GREG.map(e => (e.productionId === 'A2' ? Object.assign({}, e, { remplaceeParId: 'R-A2' })
        : e.productionId === 'A3' ? Object.assign({}, e, { id: 'DBL-A3', remplaceeParId: 'EV-' + DA.ALICE + '-A3', reconcilieParDoublon: true }) : e))
        .concat([ev(DA.ALICE, 'A2', 74, { id: 'R-A2', repriseDeId: 'EV-' + DA.ALICE + '-A2' }), ev(DA.ALICE, 'A3', 88)]);

    it('au récit Standards : la reprise garde « remplacée par une reprise », le doublon dit « en double · comptée une seule fois »', () => {
        const n = avec(std(), prodGreg(), copies());
        const sort = (id) => n.recit.filter(r => r.sort === 'remplace' && r.label === id).map(r => r.detail);
        expect(sort('Artefact 2')).toEqual(['remplacée par une reprise']);
        expect(sort('Artefact 3')).toEqual(['en double · comptée une seule fois']);
    });

    it('au récit sommatif : le doublon dit « en double · comptée une seule fois » (mot neuf 3, le même mot qu\'en standards)', () => {
        const som = { id: 'som-banc', nom: 'SOM banc', type: 'sommative', calcul_note: { methode: 'moyenne_ponderee' }, dansBibliotheque: true, configuration: {} };
        const prods = [{ id: 'P1', titre: 'Dissertation', type: 'travail', ponderation: 40, coursId: 'GC1' }, { id: 'P2', titre: 'Examen', type: 'examen', ponderation: 60, coursId: 'GC1' }];
        const copies = [ev(DA.ALICE, 'P1', 80), ev(DA.ALICE, 'P2', 90),
            ev(DA.ALICE, 'P1', 80, { id: 'DBL-P1', remplaceeParId: 'EV-' + DA.ALICE + '-P1', reconcilieParDoublon: true })];
        const b = banc({ pratique: som, productions: prods, evaluations: copies });
        const recit = b.win.simulerIndices(DA.ALICE, b.pratiqueId).recit;
        expect(recit.resultats.filter(r => r.sort === 'remplace' && r.label === 'Dissertation').map(r => r.detail))
            .toEqual(['en double · comptée une seule fois']);
    });

    it('à la tuile du registre longitudinal : ni le doublon ni l\'originale qui compte encore (E4) ne le disent ; la reprise réévaluée, si', () => {
        const store = storeBase();
        Object.keys(store).filter(k => k.startsWith('test_')).forEach(k => delete store[k]);
        const base = { etudiantDA: DA.ALICE, coursId: 'C101', grilleId: 'G1', grilleNom: 'Grille-5', echelleId: 'ECH1', criteres: [], noteFinale: 70, niveauFinal: 'D', verrouillee: true };
        Object.assign(store, {
            trimestres: [{ id: 'a2025', nom: 'Automne 2025', session: 'A', annee: 2025, actif: true, archive: true }],
            cours: [{ id: 'C101', codeCours: '601-101-MQ', nomCours: 'Écriture et littérature' }],
            a2025_groupeEtudiants: [{ da: DA.ALICE, nom: 'Assidu', prenom: 'Alice', groupe: '00001', coursId: 'C101', statut: 'actif' }],
            a2025_evaluationsSauvegardees: [
                Object.assign({}, base, { id: 'O1', productionNom: 'Reprise réévaluée', dateEvaluation: '2025-10-01', remplaceeParId: 'R1' }),
                Object.assign({}, base, { id: 'R1', productionNom: 'Sa reprise', dateEvaluation: '2025-10-02' }),
                Object.assign({}, base, { id: 'O2', productionNom: 'En fenêtre de reprise', dateEvaluation: '2025-10-03', remplaceeParId: 'R2' }),
                Object.assign({}, base, { id: 'R2', productionNom: 'Reprise ouverte', dateEvaluation: '2025-10-04', noteFinale: null, verrouillee: false }),
                Object.assign({}, base, { id: 'D1', productionNom: 'Doublon', dateEvaluation: '2025-10-05', remplaceeParId: 'K1', reconcilieParDoublon: true }),
                Object.assign({}, base, { id: 'K1', productionNom: 'Copie gardée', dateEvaluation: '2025-10-06' }),
                Object.assign({}, base, { id: 'O3', productionNom: 'Reprise absente du dossier', dateEvaluation: '2025-10-07', remplaceeParId: 'AILLEURS' })
            ],
            a2025_grillesTemplates: [{ id: 'G1', nom: 'Grille-5', criteres: [] }],
            a2025_echellesTemplates: [{ id: 'ECH1', nom: 'IDME', niveaux: [{ code: 'D', nom: 'En Développement' }] }]
        });
        const registre = chargerScript('js/pratiques/pratique-registre.js', {}, {});
        const b = monter(store, { modules: ['js/registre-longitudinal.js'], objetsExportes: ['registreLongitudinal'], globaux: {
            cle: (k) => 'a2025_' + k, cleSource: (k, t) => t + '_' + k, obtenirTrimestres: () => clone(store.trimestres),
            calculerEtStockerIndicesCP() {}, calculerTousLesIndices: () => ({}), originaleEstRemplacee: registre.originaleEstRemplacee } });
        return b.win.registreLongitudinal.inscrire(DA.ALICE).then(() => {
            b.win.initialiserRegistreLongitudinal();
            const tous = (el, t, r = []) => { if (t(el)) r.push(el); (el.children || []).forEach(c => tous(c, t, r)); return r; };
            const zone = b.elements['registre-longitudinal-conteneur'].children.find(c => c.id === 'rl-zone-inscrits');
            const contexte = {};
            tous(zone, el => el.className === 'rl-tuile').forEach(t => {
                const entete = t.children[0].children.map(c => c.textContent);
                contexte[entete[0]] = entete.filter(x => x.includes('Grille-5')).join('');
            });
            expect(contexte['Reprise réévaluée']).toBe('Grille-5 · remplacée par une reprise');
            expect(contexte['En fenêtre de reprise']).toBe('Grille-5');
            expect(contexte['Doublon']).toBe('Grille-5');
            // La tuile ne peut pas savoir : la reprise n'est pas dans le dossier. Comme avant.
            expect(contexte['Reprise absente du dossier']).toBe('Grille-5 · remplacée par une reprise');
        });
    });
});

/* ================================================================ E. LA PHRASE DE L'AIDE QUI N'ÉTAIT QUE LUE */
describe('E · l\'Aide, lot 4 (29 oct. 2026) : « Une production retenue non recevable sort du calcul », mesurée hors artefact', () => {
    // Consigne : plans de travail/CONSIGNE-LOT-2026-10-28-aide-lot-4-les-trous.md (§ 1, trou 2) ; la phrase de la réécriture
    // Standards validée le 29 oct. à 5 h 12 était « lue, non mesurée pour une production qui n'est pas un artefact ».
    it('CHIM-1, Laboratoire 1 non recevable (plagiat) : hors du pool, (80 + 90 + 60 + 85) / 4 = 78,75 — pas un 0 (63)', () => {
        const copies = COPIES_CHIMIE.map(c => (c.etudiantDA === DA.ALICE && c.productionId === 'L1' ? Object.assign(clone(c), { statutIntegrite: 'plagiat' }) : c));
        expect(avec(std({ methodeSelection: 'tous' }), prodChimie(), copies)).toMatchObject({ profil: 78.75, P: 78.8, erreur: null });
    });
});

/* ================================================================ F. LES LECTEURS SECONDAIRES LISENT LE MÊME POOL (LOT 2) */
// Consigne : plans de travail/CONSIGNE-LOT-2026-10-29-standards-sans-portfolio-lot-2.md. Six lecteurs choisissaient leurs
// productions eux-mêmes (les seuls « Artefact », ou un repli à eux) ; ils lisent maintenant `obtenirIdsPoolStdDuCorpus`.
// GREG-0 à 2 : chaque lecteur rend ce qu'il rendait avant (valeurs relevées sur l'ancien code, `8ecdcb70`, le 29 oct.).
// CHIM-1, 3 et 5 : chaque lecteur rend les productions du pool, ni plus ni moins ; une diagnostique jamais.
const D0 = { id: 'D0', titre: 'Test diagnostique', type: 'quiz', numero: 0, diagnostique: true, coursId: 'GC1' };
const CAS = {
    'GREG-0': () => ({ pratique: std(), productions: prodGreg(), evaluations: COPIES_GREG }),
    'GREG-1': () => { const s = std(); s.configuration.portfolio.utiliser = false; return { pratique: s, productions: prodGreg(), evaluations: COPIES_GREG }; },
    'GREG-2': () => {
        const g2 = prodGreg().concat([{ id: 'W1', titre: 'Exercice', type: 'travail', numero: 8, ponderation: 10, coursId: 'GC1', categorie: 'obligatoire' }]);
        g2.find(p => p.id === 'A1').categorie = 'selection';
        return { pratique: std(), productions: g2, evaluations: COPIES_GREG.concat([ev(DA.ALICE, 'W1', 50)]) };
    },
    'CHIM-1': () => ({ pratique: std({ methodeSelection: 'tous' }), productions: prodChimie(), evaluations: COPIES_CHIMIE }),
    'CHIM-3': () => ({ pratique: std({ categories: CATEGORIES }), productions: prodChimie({ categories: CATEGORIES_CHIMIE }), evaluations: COPIES_CHIMIE }),
    'CHIM-4': () => ({ pratique: std({ methodeSelection: 'tous' }), productions: prodChimie({ terminale: true }), evaluations: COPIES_CHIMIE }),
    'CHIM-5': () => ({ pratique: std({ methodeSelection: 'tous' }), productions: prodChimie({ ponderees: false }).concat([D0]), evaluations: COPIES_CHIMIE.concat([ev(DA.ALICE, 'D0', 10)]) })
};
/* « partiel » : Alice n'a pas encore remis les deux dernières (ce qui fait une liste « à venir » et des non-remises). */
const PAS_REMIS = { GREG: ['A6', 'T1'], CHIM: ['L3', 'X2'] };

/** Ce que rend chaque lecteur pour Alice, sur les modules réels. */
async function lecteurs(nom, { partiel = false } = {}) {
    const c = CAS[nom]();
    if (partiel) c.evaluations = c.evaluations.filter(e => e.etudiantDA !== DA.ALICE || !PAS_REMIS[nom.slice(0, 4)].includes(e.productionId));
    // ↻ Lot A de la 1.275 (14 déc. 2026) : `profilsRLO` (une entrée par copie) est remplacé par `tracesApprentissage.copies`,
    // numéroté par la même règle. Une catégorie d'observation suffit pour que la section parte ; aucun tampon n'est posé.
    const blobs = [];
    const travauxOutils = { nomsCategoriesObservation: () => [{ id: 'cat-fictive', nom: 'Fictive' }], tamponsDObservation: () => [], tamponSuivi: () => null };
    const b = banc(Object.assign(c, {
        globauxEnPlus: { Blob: function (parts) { blobs.push(parts.join('')); }, URL: { createObjectURL: () => 'blob:banc', revokeObjectURL() {} }, crypto: globalThis.crypto, TextEncoder, travauxOutils },
        modules: [{ chemin: 'js/profil-etudiant-sections-affichage.js', internes: ['genererSectionMobilisationEngagement'] },
            { chemin: 'js/synthese-retroaction-data.js', internes: ['construireNoteProvisoire'] },
            { chemin: 'js/etudiants.js', internes: ['compterEvaluationsPourMinimum'] }, 'js/traces-apprentissage.js', 'js/trimestres.js']
    }));
    Object.assign(b.store, { trimestres: [{ id: 'test', nom: 'Automne banc', session: 'A', annee: 2026, actif: true }],
        cours: [{ id: 'GC1', sigle: '601-101', titre: 'Cours banc', groupe: '01', actif: true }], test_snapshots: { hebdomadaires: [], interventions: [] } });
    const w = b.win;
    const html = w.__audit['profil-etudiant-sections-affichage.js'].genererSectionMobilisationEngagement(DA.ALICE);
    const ids = (classe) => [...html.matchAll(new RegExp('class="' + classe + '[^"]*"[\\s\\S]*?data-param2="([^"]+)"', 'g'))].map(m => m[1]);
    const pdf = w.__audit['synthese-retroaction-data.js'].construireNoteProvisoire(DA.ALICE, false);
    try {
        await w.exporterFormatRecherche({ cleSecrete: 'CLE-DE-BANC-0123456789abcdefghij' });
    } finally { b.restaurerHorloge(); }
    const fichier = JSON.parse(blobs[0]);
    const numeros = {};
    (fichier.tracesApprentissage.copies || []).forEach(x => { numeros[x.id_artefact] = x.numero_artefact; });
    return {
        note: Math.round(w.calculerDetailsNoteFinale(DA.ALICE).noteFinale * 100) / 100,
        depistage: w.obtenirIdsProductionsEvaluables(b.store.test_productions),
        remises: ids('badge-completion-remis'),
        retenues: ids('badge-artefact'),
        minimum: w.__audit['etudiants.js'].compterEvaluationsPourMinimum(b.store.test_productions, b.store.test_evaluationsSauvegardees).get(DA.ALICE) || 0,
        exportArtefacts: fichier.contexte.artefacts.map(a => a.id),
        numerosRLO: numeros,
        aVenir: pdf ? pdf.avenir.map(a => a.titre) : null,
        obligatoires: pdf ? pdf.obligatoires.map(a => a.titre) : null
    };
}
const POOL_CHIMIE = ['L1', 'L2', 'L3', 'X1', 'X2'];
const trie = (l) => l.slice().sort();

describe('F · lot 2 : les lecteurs secondaires lisent le pool de la note', () => {
    it('GREG-0 à GREG-2 : chaque lecteur rend ce qu\'il rendait avant (épinglé sur l\'ancien code)', async () => {
        const ARTEFACTS = ['A1', 'A2', 'A3', 'A4', 'A5', 'A6'];
        for (const nom of ['GREG-0', 'GREG-1', 'GREG-2']) {
            expect(await lecteurs(nom), nom).toEqual({
                note: 84.8, depistage: ARTEFACTS, remises: ARTEFACTS, retenues: ['A4', 'A3', 'A6'], minimum: 6, exportArtefacts: ARTEFACTS,
                numerosRLO: { A1: 1, A2: 2, A3: 3, A4: 4, A5: 5, A6: 6, T1: null, ...(nom === 'GREG-2' ? { W1: null } : {}) },
                aVenir: [], obligatoires: []
            });
            expect(await lecteurs(nom, { partiel: true }), nom + ' partiel').toMatchObject({
                depistage: ARTEFACTS, remises: ['A1', 'A2', 'A3', 'A4', 'A5'], retenues: ['A4', 'A3', 'A5'], minimum: 5, exportArtefacts: ARTEFACTS,
                aVenir: ['Artefact 6'], obligatoires: []
            });
        }
    });

    it('CHIM-1 et CHIM-5 (« Tous ») : chaque lecteur rend le pool, et la note reste 77 (avant : tous vides, 0 au « ≥ Min. »)', async () => {
        for (const nom of ['CHIM-1', 'CHIM-5']) {
            const l = await lecteurs(nom);
            expect(l, nom).toMatchObject({ note: 77, depistage: POOL_CHIMIE, exportArtefacts: POOL_CHIMIE, minimum: 5, aVenir: [], obligatoires: [] });
            expect(trie(l.remises), nom).toEqual(POOL_CHIMIE);
            expect(trie(l.retenues), nom).toEqual(POOL_CHIMIE);
            expect(l.numerosRLO, nom).toEqual({ L1: 1, L2: 2, L3: 3, X1: 4, X2: 5, ...(nom === 'CHIM-5' ? { D0: null } : {}) });
            const p = await lecteurs(nom, { partiel: true });
            expect(p, nom + ' partiel').toMatchObject({ depistage: POOL_CHIMIE, exportArtefacts: POOL_CHIMIE, minimum: 3, aVenir: ['Laboratoire 3', 'Examen 2'] });
            expect(trie(p.remises)).toEqual(['L1', 'L2', 'X1']);
            expect(trie(p.retenues)).toEqual(['L1', 'L2', 'X1']);
        }
    });

    it('CHIM-3 hybride : la note reste 80,63 ; les retenues du panneau sont celles de la note (L2, L3 et les deux obligatoires)', async () => {
        const l = await lecteurs('CHIM-3');
        expect(l).toMatchObject({ note: 80.63, depistage: POOL_CHIMIE, exportArtefacts: POOL_CHIMIE, minimum: 5, obligatoires: ['Examen 1', 'Examen 2'] });
        expect(trie(l.remises)).toEqual(POOL_CHIMIE);
        expect(trie(l.retenues)).toEqual(['L2', 'L3', 'X1', 'X2']);
        expect((await lecteurs('CHIM-3', { partiel: true })).aVenir).toEqual(['Laboratoire 3']);
    });

    it('CHIM-4 : la terminale n\'est ni au pool des lecteurs, ni annoncée « à venir » (avant : « Examen 2 » dans la liste du PDF)', async () => {
        const l = await lecteurs('CHIM-4', { partiel: true });
        const SANS_TERMINALE = ['L1', 'L2', 'L3', 'X1'];
        expect(l).toMatchObject({ depistage: SANS_TERMINALE, exportArtefacts: SANS_TERMINALE, minimum: 3, aVenir: ['Laboratoire 3'] });
    });

    it('ÉCART NOMMÉ : une diagnostique de type « Artefact » sort de l\'export recherche, comme de la note (avant : listée, numérotée 1 au RLO)', async () => {
        // Mesuré le 29 oct. sur l'ancien `trimestres.js` : `artefacts` = A0 à A6, `numero_artefact` A0 = 1, A1 = 2… A6 = 7.
        // Les autres lecteurs l'écartaient déjà (#790, #883, #1055) ; l'export suit leur pool (consigne du lot 2, § 2.1).
        CAS['GREG-D'] = () => {
            const p = prodGreg();
            p.splice(1, 0, { id: 'A0', titre: 'Portrait diagnostique', type: 'artefact-portfolio', numero: 0, diagnostique: true, ponderation: 0, coursId: 'GC1' });
            return { pratique: std(), productions: p, evaluations: COPIES_GREG.concat([ev(DA.ALICE, 'A0', 40)]) };
        };
        const l = await lecteurs('GREG-D');
        expect(l).toMatchObject({ note: 84.8, depistage: ['A1', 'A2', 'A3', 'A4', 'A5', 'A6'], exportArtefacts: ['A1', 'A2', 'A3', 'A4', 'A5', 'A6'], minimum: 6 });
        expect(l.numerosRLO).toMatchObject({ A0: null, A1: 1, A6: 6 });
    });

    it('les fonctions retirées le restent : `calculerPerformanceRecente` et `genererSectionCompletion`', async () => {
        const { readFileSync } = await import('node:fs');
        const path = await import('node:path');
        const racine = path.resolve(import.meta.dirname, '..', '..');
        expect(readFileSync(path.join(racine, 'js/pratiques/pratique-pan-standards.js'), 'utf8')).not.toMatch(/calculerPerformanceRecente\s*\(/);
        expect(readFileSync(path.join(racine, 'js/profil-etudiant-sections-affichage.js'), 'utf8')).not.toMatch(/function genererSectionCompletion\s*\(/);
    });
});

/* ================================================================ G. LES PRODUCTIONS (LOT 3) */
// Consigne : plans de travail/CONSIGNE-LOT-2026-10-29-standards-sans-portfolio-lot-3.md. Les mots : TEXTES-2026-10-29-standards-lot-3.md,
// lus dans le fichier (la source), « % » rendu insécable comme dans l'application (#1137).
async function texteValide(numero) {
    const { readFileSync } = await import('node:fs');
    const path = await import('node:path');
    const lire = (f) => readFileSync(path.join(path.resolve(import.meta.dirname, '..', '..'), f), 'utf8');   // la forme de bareme-2
    const section = lire('plans de travail/TEXTES-2026-10-29-standards-lot-3.md').split(/^## /m).find(s => s.startsWith(numero + '.'));
    const ligne = section.split('\n').find(l => l.startsWith('> '));
    return ligne.slice(2).trim().replace(/ %/g, ' %');
}
/**
 * L'encadré « À vérifier ». ↻ 29 nov. 2026 (calcul hybride unique) : le texte 8 du lot 5 est remplacé par celui que
 * Grégoire a accepté le 29 nov. (la liste « Productions qui comptent dans la note » est partie ; « quelle que soit leur
 * pondération » était devenu faux). Il se lit dans TEXTES-2026-11-29-calcul-hybride-unique.md, section P.
 */
async function encadreDesProductions() {
    const { readFileSync } = await import('node:fs');
    const path = await import('node:path');
    const section = readFileSync(path.join(path.resolve(import.meta.dirname, '..', '..'), 'plans de travail/TEXTES-2026-11-29-calcul-hybride-unique.md'), 'utf8')
        .split(/^## /m).find(s => s.startsWith('P.'));
    return section.split('\n').filter(l => l.startsWith('> '))[0].slice(2).trim();
}
const MODULES_PRODUCTIONS = ['js/note-pourcentage.js', 'js/productions.js'];
const productionsSous = (pratique, productions = []) => banc({ pratique, productions, evaluations: [], modules: MODULES_PRODUCTIONS });
const SOM = { id: 'som-banc', nom: 'SOM banc', type: 'sommative', calcul_note: { methode: 'moyenne_ponderee' }, dansBibliotheque: true, configuration: { type: 'sommative' } };
const avertir = (productions) => productionsSous(std(), productions).win.validerProductionsStd(clone(productions));
const exercice = (id, numero, ponderation) => ({ id, titre: 'Exercice ' + numero, type: 'examen', numero: 10 + numero, ponderation, coursId: 'GC1' });

describe('G · lot 3 : les Productions ne poussent plus vers une terminale', () => {
    it('CHIM sans « Artefact » (pondérés, non pondérés, avec terminale, avec conteneur) : la seule ligne du texte 1, sans bouton', async () => {
        const TEXTE_1 = await encadreDesProductions();
        const avecConteneur = [{ id: 'PF', titre: 'Portfolio', type: 'portfolio', ponderation: 60, coursId: 'GC1' }].concat(prodChimie());
        const cas = { 'CHIM-1': prodChimie(), 'CHIM-2': prodChimie({ ponderees: false }), 'CHIM-4': prodChimie({ terminale: true }), 'CHIM conteneur': avecConteneur };
        for (const [nom, productions] of Object.entries(cas)) {
            // toEqual : ni « n'entre pas dans le calcul SEL » (STD avant le 21 nov. 2026 : le sigle suit le nom), ni « Choisis laquelle… », ni complément, ni productionId (« Typer comme terminale »).
            expect(avertir(productions), nom).toEqual([{ message: TEXTE_1 }]);
        }
    });

    it('mesure du point 2.2 : sans artefact, une terminale sans pondération rend encore la note non constructible — son avertissement reste', async () => {
        const productions = prodChimie({ terminale: true });
        delete productions.find(p => p.id === 'X2').ponderation;
        expect(avertir(productions)).toEqual([
            { message: await encadreDesProductions() },
            { message: 'L\'évaluation terminale « Examen 2 » n\'a pas de pondération : la note finale n\'est pas constructible tant qu\'elle n\'est pas saisie.' }
        ]);
        const n = avec(std({ methodeSelection: 'tous' }), productions, COPIES_CHIMIE);
        expect(n.profil).toBeNull();
        expect(n.erreur).toMatch(/^Pondération manquante \(pondération de l'évaluation terminale\)/);
    });

    it('pondération 0 : s\'enregistre en Standards, sauf la terminale et le conteneur (le calcul lit leur pondération) ; reste refusée en Sommative', () => {
        const REFUS = 'la pondération est requise : plus de 0 %.';
        const sansPoids = (type) => ({ titre: 'Laboratoire 4', type, ponderation: 0 });
        const enStd = productionsSous(std()).win;
        for (const type of ['laboratoire', 'examen', 'artefact-portfolio']) {
            expect(enStd.raisonChampsObligatoiresProduction(sansPoids(type)), type).toBe('');
        }
        // Retouche du verdict (29 oct.) : à 0 %, une terminale ne compterait pour rien ; un conteneur rend « Pondérations nulles ».
        for (const type of ['terminale', 'portfolio']) {
            expect(enStd.raisonChampsObligatoiresProduction(sansPoids(type)), type).toBe(REFUS);
            expect(enStd.raisonChampsObligatoiresProduction({ titre: 'Analyse finale', type, ponderation: 40 }), type + ' à 40 %').toBe('');
        }
        expect(enStd.raisonChampsObligatoiresProduction({ type: 'examen', ponderation: 0 })).toBe('le nom de la production est requis.');
        const enSom = productionsSous(SOM).win;
        expect(enSom.obtenirTypePratiqueActive()).toBe('sommative');
        for (const type of ['laboratoire', 'examen', 'terminale', 'portfolio']) {
            expect(enSom.raisonChampsObligatoiresProduction(sansPoids(type)), type).toBe(REFUS);
        }
        expect(enSom.raisonChampsObligatoiresProduction(sansPoids('artefact-portfolio'))).toBe('');
    });

    it('GREG (avec artefacts) : les avertissements d\'avant, mot pour mot (épinglés sur l\'ancien code)', () => {
        const sans = (ids, plus = []) => prodGreg().filter(p => !ids.includes(p.id)).concat(plus);
        expect(avertir(prodGreg())).toEqual([]);
        expect(avertir(sans([], [exercice('W1', 1, 10)]))).toEqual([
            { message: '« Exercice 1 » porte une pondération (10 %) mais n\'entre pas dans le calcul HYB : seuls le pool d\'artefacts et l\'évaluation terminale comptent.' }   // ↻ 27 nov. 2026 : le sigle HYB
        ]);
        expect(avertir(sans(['PF']))).toEqual([
            { message: 'Aucune production « Portfolio (conteneur) » : le pool d\'artefacts vaut le complément de la terminale, soit 60 % (100 − 40). C\'est permis — vérifie que c\'est voulu.' }
        ]);
        expect(avertir(sans(['T1'], [exercice('W1', 1, 10)]))).toEqual([
            { message: '« Exercice 1 » est pondérée (10 %) mais son type est « Examen » : sans le type « Évaluation terminale », elle n\'entre pas dans le calcul STD.', productionId: 'W1' }
        ]);
        expect(avertir(sans(['T1'], [exercice('W1', 1, 10), exercice('W2', 2, 20)]))).toEqual([
            { message: '2 productions pondérées sans évaluation terminale typée : « Exercice 1 », « Exercice 2 ». Choisis laquelle est l\'évaluation terminale dans son formulaire (type « Évaluation terminale ») — l\'outil ne choisit pas à ta place.' }
        ]);
        const t1SansPoids = prodGreg();
        delete t1SansPoids.find(p => p.id === 'T1').ponderation;
        expect(avertir(t1SansPoids)).toEqual([
            { message: 'L\'évaluation terminale « Analyse finale » n\'a pas de pondération : la note finale n\'est pas constructible tant qu\'elle n\'est pas saisie.' }
        ]);
    });

    it('la définition du type « Évaluation terminale » dit le texte 2 ; celle de l\'« Artefact » tutoie', async () => {
        const b = productionsSous(std());
        const definition = (type) => {
            b.document.getElementById('productionType').value = type;
            b.win.gererChangementTypeProduction();
            return b.document.getElementById('texteDefinitionType').innerHTML;
        };
        // ↻ 21 nov. 2026, 7 h 44 (choix de Grégoire) : « En PAN – Standards, » devient « Par sélection de productions, » ; le
        // texte se lit dans le fichier du 21 nov. (repère T2), qui remplace pour lui le texte 2 du lot 3, resté intact.
        expect(await texteValide(2)).toContain('En PAN – Standards, elle entre dans le calcul');
        expect(definition('terminale')).toBe('<strong>Évaluation terminale :</strong> ' + texteRenomme('T2', FAMILLES_27)[0].replace(/ %/g, '\u00a0%'));   // ↻ 27 nov. 2026
        expect(definition('artefact-portfolio')).toContain('<em>Pour paramétrer la valeur des artefacts, va dans « Structure des évaluations » dans les Pratiques de notation.</em>');
    });
});

/* ================================================================ H. LES PRODUCTIONS QUI COMPTENT (LOT 4) */
// Consigne : plans de travail/CONSIGNE-LOT-2026-10-29-standards-sans-portfolio-lot-4.md. La désignation vit dans la pratique,
// `configuration.productionsExclues` (des ids), lue par le pool (`obtenirArtefactsIdsPoolStd`) — une liste d'exclusions, pas
// une catégorie (R1). Les mots : TEXTES-2026-10-29-standards-lot-4.md, lus dans le fichier.
const exclure = (pratique, ids) => { pratique.configuration.productionsExclues = ids; return pratique; };
const L4 = { id: 'L4', titre: 'Laboratoire 4', type: 'laboratoire', numero: 6, ponderation: 15, coursId: 'GC1' };
CAS['CHIM-1 sans L1'] = () => ({ pratique: exclure(std({ methodeSelection: 'tous' }), ['L1']), productions: prodChimie(), evaluations: COPIES_CHIMIE });
CAS['GREG-0 A4 exclu'] = () => ({ pratique: exclure(std(), ['A4']), productions: prodGreg(), evaluations: COPIES_GREG });
async function texteLot4() {
    const { readFileSync } = await import('node:fs');
    const path = await import('node:path');
    const lire = (f) => readFileSync(path.join(path.resolve(import.meta.dirname, '..', '..'), f), 'utf8');   // la forme de bareme-2
    return lire('plans de travail/TEXTES-2026-10-29-standards-lot-4.md').split('\n').filter(l => l.startsWith('> ') && !l.startsWith('> Proposés')).map(l => l.slice(2).trim());
}
/** Les modules de la fiche à deux blocs (29 nov. 2026), à charger avant l'éditeur de pratiques. */
const MODULES_FICHE = ['js/note-pourcentage.js', 'js/pratiques/fiche-deux-blocs.js'];
/**
 * Le formulaire réel de la pratique (pratiques-gestion.js), ouvert sur la pratique du banc.
 * ↻ 29 nov. 2026 (calcul hybride unique) : la liste « Productions qui comptent dans la note » est partie ; son geste vit
 * dans la liste unique « Où va chaque production ». `etat()` lit cette liste : « ✓ » dans un bloc, « · » hors de la note,
 * « ⊘ » quand la production ne peut pas sortir du bloc, puis le bloc quand la pratique en utilise deux.
 */
async function formulaire(pratique, productions) {
    const b = banc({ pratique, productions, evaluations: [], modules: MODULES_FICHE.concat([{ chemin: 'js/pratiques-gestion.js', internes: [] }]),
        globauxEnPlus: { toggleDisplay: (el, montrer) => { el.style.display = montrer ? '' : 'none'; } } });
    b.win.EditeurCibles = { poser() {}, lire: () => [], motifRefus: () => '' };
    await b.win.chargerPratiquePourModif(pratique.id);
    await new Promise(r => setTimeout(r, 0));
    const etat = async () => {
        b.win.afficherConstructionNoteMat();
        const html = b.document.getElementById('mat-rangement-liste').innerHTML;
        const lignes = html.split('<fieldset').slice(1).map(ligne => {
            const id = ligne.match(/data-prod-id="([^"]+)"/)[1];
            const position = ligne.match(/value="([a-z]+)" checked/)[1];
            const horsOffert = !/value="hors"\s+disabled/.test(ligne) && !/value="hors" checked\s+disabled/.test(ligne);
            return { id, position, horsOffert };
        });
        return {
            cases: lignes.map(l => l.id + (l.position === 'hors' ? '·' : '✓') + (l.position !== 'hors' && !l.horsOffert ? '⊘' : '')),
            positions: Object.fromEntries(lignes.map(l => [l.id, l.position]))
        };
    };
    const blocSeul = () => (b.win.lireModeleDeuxBlocs(b.store.test_pratiquesConfigurables[0].configuration).selection ? 'selection' : 'obligatoires');
    return Object.assign(b, { etat, basculer: (id, compte) => b.win.onRangementChangeMat({ dataset: { prodId: id }, value: compte ? blocSeul() : 'hors' }) });
}

describe('H · lot 4 : les productions qui comptent, choisies à l\'écran', () => {
    it('CHIM-1, L1 exclue : la note la retire, 77 → 78,75, aux quatre chemins ; un id inconnu n\'exclut rien', () => {
        expect(avec(std({ methodeSelection: 'tous' }), prodChimie(), COPIES_CHIMIE)).toMatchObject({ profil: 77, P: 77, comparateur: 77, export: [77, 'provisoire'] });
        // (80 + 90 + 60 + 85) / 4 : sans le Laboratoire 1 (70).
        expect(avec(exclure(std({ methodeSelection: 'tous' }), ['L1']), prodChimie(), COPIES_CHIMIE))
            .toMatchObject({ profil: 78.75, P: 78.8, comparateur: 78.8, export: [78.8, 'provisoire'], erreur: null });
        expect(avec(exclure(std({ methodeSelection: 'tous' }), ['PROD_ailleurs']), prodChimie(), COPIES_CHIMIE).profil).toBe(77);
        // « N meilleurs » (N = 3) : 90, 85, 80 avant comme après — L1 n'était pas retenue ; X2 exclue : 90, 80, 70 = 80.
        expect(avec(std(), prodChimie(), COPIES_CHIMIE).profil).toBe(85);
        expect(avec(exclure(std(), ['X2']), prodChimie(), COPIES_CHIMIE).profil).toBe(80);
    });

    it('le Comparateur lit les exclusions de la pratique DEMANDÉE, pas celles de l\'active', () => {
        const b = banc({ pratique: std({ methodeSelection: 'tous' }), productions: prodChimie(), evaluations: COPIES_CHIMIE });
        const autre = exclure(std({ methodeSelection: 'tous' }), ['L1']); autre.id = 'std-autre';
        b.store.test_pratiquesConfigurables.push(autre);
        expect(Math.round(b.win.calculerDetailsNoteFinale(DA.ALICE).noteFinale * 100) / 100).toBe(77);
        expect(b.win.calculerDetailsNoteFinale(DA.ALICE, 'std-autre').noteFinale).toBe(78.75);
        expect(b.win.simulerIndices(DA.ALICE, 'std-autre').P).toBe(78.8);
    });

    it('chaque lecteur du lot 2 retire L1 (avant : le pool des cinq)', async () => {
        const avant = await lecteurs('CHIM-1');
        expect(avant).toMatchObject({ note: 77, depistage: POOL_CHIMIE, exportArtefacts: POOL_CHIMIE, minimum: 5 });
        const SANS_L1 = ['L2', 'L3', 'X1', 'X2'];
        const l = await lecteurs('CHIM-1 sans L1');
        expect(l).toMatchObject({ note: 78.75, depistage: SANS_L1, exportArtefacts: SANS_L1, minimum: 4, aVenir: [], obligatoires: [] });
        expect(trie(l.remises)).toEqual(SANS_L1);
        expect(trie(l.retenues)).toEqual(SANS_L1);
        expect(l.numerosRLO.L1).toBeNull();
        const p = await lecteurs('CHIM-1 sans L1', { partiel: true });
        expect(p).toMatchObject({ depistage: SANS_L1, minimum: 2, aVenir: ['Laboratoire 3', 'Examen 2'] });
        expect(trie(p.remises)).toEqual(['L2', 'X1']);
    });

    it('une production créée après l\'exclusion compte d\'office : 83', () => {
        // (80 + 90 + 60 + 85 + 100) / 5 : L1 exclue, L4 (neuve, jamais vue par la liste) au pool.
        expect(avec(exclure(std({ methodeSelection: 'tous' }), ['L1']), prodChimie().concat([L4]), COPIES_CHIMIE.concat([ev(DA.ALICE, 'L4', 100)])).profil).toBe(83);
    });

    it('R1 épinglé : une catégorie restée d\'un ancien hybride ne restreint toujours rien, exclusions ou pas', () => {
        const p = prodChimie(); p.find(x => x.id === 'L1').categorie = 'selection';
        expect(avec(std({ methodeSelection: 'tous' }), p, COPIES_CHIMIE).profil).toBe(77);
        // X1 exclue, L1 « sélection » : (70 + 80 + 90 + 85) / 4.
        expect(avec(exclure(std({ methodeSelection: 'tous' }), ['X1']), p, COPIES_CHIMIE).profil).toBe(81.25);
    });

    it('l\'hybride garde ses deux listes : une exclusion restée n\'y change rien (80,63)', () => {
        expect(avec(exclure(std({ categories: CATEGORIES }), ['L2', 'X1']), prodChimie({ categories: CATEGORIES_CHIMIE }), COPIES_CHIMIE).profil).toBe(80.63);
    });

    it('GREG ne change pas (84,8), même avec un artefact dans la liste ; ses lecteurs non plus', async () => {
        expect(avec(exclure(std(), ['A4', 'T1']), prodGreg(), COPIES_GREG)).toMatchObject({ profil: 84.8, P: 84.8, comparateur: 84.8 });
        expect(await lecteurs('GREG-0 A4 exclu')).toMatchObject({ note: 84.8, depistage: ['A1', 'A2', 'A3', 'A4', 'A5', 'A6'], retenues: ['A4', 'A3', 'A6'], minimum: 6 });
    });

    // ↻ 29 nov. 2026 (calcul hybride unique) : les six essais de l'écran jugent la liste unique « Où va chaque production »
    // (maquette acceptée par Grégoire le 28 nov.). Les deux textes du lot 4 ne s'affichent plus ; la règle, elle, ne change
    // pas : `productionsExclues`, écrit au seul geste, la dernière production qui compte refusée, le cours actif seulement.
    it('l\'écran : la liste paraît sans « Artefact », avec les mots de la maquette ; toutes dans le bloc par défaut', async () => {
        const { readFileSync } = await import('node:fs');
        const path = await import('node:path');
        const html = readFileSync(path.join(path.resolve(import.meta.dirname, '..', '..'), 'index.html'), 'utf8');
        const bloc = tranche(html, 'class="deux-blocs-rangement"', 'id="mat-rangement-liste"');
        expect(bloc).toContain('>Où va chaque production</h5>');
        expect(bloc).toContain('>Une production hors de la note ne compte pas. Un travail formatif se range là.</p>');
        expect(html).not.toContain('id="mat-productions-comptees"');
        const f = await formulaire(std({ methodeSelection: 'tous' }), prodChimie({ terminale: true }).concat([D0]));
        // Ni la terminale (X2), ni la diagnostique (D0) : le pool de la note.
        expect((await f.etat()).cases).toEqual(['L1✓', 'L2✓', 'L3✓', 'X1✓']);
    });

    it('l\'écran : « Hors de la note » écrit l\'exclusion dans la pratique, le bloc la retire ; la dernière production refusée', async () => {
        const f = await formulaire(std({ methodeSelection: 'tous' }), prodChimie().slice(0, 2));
        const config = () => f.store.test_pratiquesConfigurables[0].configuration;
        expect(config().productionsExclues).toBeUndefined();   // aucune donnée écrite à l'ouverture
        await f.basculer('L1', false);
        expect(config().productionsExclues).toEqual(['L1']);
        expect((await f.etat()).cases).toEqual(['L1·', 'L2✓⊘']);   // L2, la dernière : ne peut pas sortir
        await f.basculer('L2', false);                            // et refusée si le geste arrive quand même
        expect(config().productionsExclues).toEqual(['L1']);
        await f.basculer('L1', true);
        expect(config().productionsExclues).toBeUndefined();
        expect((await f.etat()).cases).toEqual(['L1✓', 'L2✓']);
    });

    it('l\'écran : pour GREG (des artefacts), aucun artefact ne sort du bloc ; à deux blocs, la position est la catégorie', async () => {
        expect((await (await formulaire(std(), prodGreg())).etat()).cases).toEqual(['A1✓⊘', 'A2✓⊘', 'A3✓⊘', 'A4✓⊘', 'A5✓⊘', 'A6✓⊘']);
        const deux = await (await formulaire(std({ categories: CATEGORIES }), prodChimie({ categories: CATEGORIES_CHIMIE }))).etat();
        const attendu = Object.fromEntries(prodChimie({ categories: CATEGORIES_CHIMIE }).filter(p => p.type !== 'terminale' && p.type !== 'portfolio')
            .map(p => [p.id, p.categorie === 'obligatoire' ? 'obligatoires' : (p.categorie === 'selection' ? 'selection' : 'hors')]));
        expect(deux.positions).toEqual(attendu);
        expect(Object.values(attendu)).toContain('obligatoires');   // témoin : le corpus porte bien les deux blocs
    });

    // Retouche du lot 4 (verdict de Cowork, 29 oct.) : une double préparation — un second cours (GC2) au trimestre. La liste
    // lit la source du calcul (le cours actif, GC1), pas tout le trimestre.
    const AUTRE_COURS = (prod) => Object.assign({ titre: 'Autre cours', numero: 9, ponderation: 20, coursId: 'GC2' }, prod);

    it('double préparation : la liste ne montre que les productions du cours actif', async () => {
        const f = await formulaire(std({ methodeSelection: 'tous' }), prodChimie().concat([AUTRE_COURS({ id: 'M1', type: 'laboratoire' })]));
        expect((await f.etat()).cases).toEqual(['L1✓', 'L2✓', 'L3✓', 'X1✓', 'X2✓']);
    });

    it('double préparation : la dernière production du cours actif reste refusée, même si l\'autre cours en a dans le bloc', async () => {
        const f = await formulaire(std({ methodeSelection: 'tous' }), prodChimie().slice(0, 2).concat([AUTRE_COURS({ id: 'M1', type: 'laboratoire' })]));
        const config = () => f.store.test_pratiquesConfigurables[0].configuration;
        await f.basculer('L1', false);
        expect((await f.etat()).cases).toEqual(['L1·', 'L2✓⊘']);
        await f.basculer('L2', false);
        expect(config().productionsExclues).toEqual(['L1']);
    });

    it('double préparation : un « Artefact » dans l\'autre cours ne verrouille pas la liste', async () => {
        const f = await formulaire(std({ methodeSelection: 'tous' }), prodChimie().concat([AUTRE_COURS({ id: 'Z1', type: 'artefact-portfolio', ponderation: 0 })]));
        expect((await f.etat()).cases).toEqual(['L1✓', 'L2✓', 'L3✓', 'X1✓', 'X2✓']);   // aucune « ⊘ » : le cours actif n'a pas d'artefact
    });

    it('le partage `.lcz` n\'emporte pas la liste ; la pratique de l\'auteur la garde', () => {
        const b = banc({ pratique: exclure(std(), ['L1']), productions: prodChimie(), evaluations: [], modules: ['js/partage-schemas.js', 'js/partage-format.js'] });
        const source = b.store.test_pratiquesConfigurables[0];
        const projection = b.win.partageFormat.projeterEntite(source, 'pratique');
        expect(projection.configuration).not.toHaveProperty('productionsExclues');
        expect(projection.configuration.portfolio.methodeSelection).toBe('meilleurs');
        expect(source.configuration.productionsExclues).toEqual(['L1']);
    });
});

/* ================================================================ I. LOT 5 : L'ASSISTANT ET LES MOTS */

const lireDuDepot = (f) => readFileSync(join(resolve(import.meta.dirname, '..', '..'), f), 'utf8');   // la forme de bareme-2
const LOT_5 = versProduction(lireDuDepot('plans de travail/TEXTES-2026-10-29-standards-lot-5.md'));
const sectionLot5 = (n) => LOT_5.split(/^## /m).find(s => s.startsWith(n + '.'));
/** Les citations `> …` du texte n, lues dans le fichier. */
const citations = (n) => sectionLot5(n).split('\n').filter(l => l.startsWith('> ') && !l.startsWith('> **')).map(l => l.slice(2).trim());
/** La colonne « Sans Artefact » de la table du texte 4, par endroit. */
const nombreRetenu = (ou) => sectionLot5(4).split('\n').find(l => l.startsWith('| ' + ou)).split('|')[3].trim();
// ↻ 27 nov. 2026 : le mode à deux blocs ne dit plus « Hybride » dans la famille « Hybride » (repère D1 du fichier du 27 nov.) ;
// le fichier du lot 5 reste intact.
const HYBRIDE = FAMILLES_27.split(/^## /m).find(s => s.startsWith('D1 ·')).split('\n').find(l => l.startsWith('> ')).slice(2).trim();
const net = (t) => t.replace(/&nbsp;/g, ' ').replace(/ /g, ' ').replace(/<\/?strong>/g, '').replace(/’/g, '\'').replace(/\s+/g, ' ');

const assistant = (pratique, productions) => banc({ pratique, productions, evaluations: [],
    modules: [{ chemin: 'js/pratiques-bibliotheque.js', internes: [] }, { chemin: 'js/wizard-pratique-v2.js', internes: [] }] });
const champ = (etape, id) => etape.champs.find(c => c.id === id);
const REPONSES = { typePratique: 'standards', nom: 'STD neuve', calcNoteFinale: 'niveaux', approcheEvaluation: 'par-artefacts', echelleId: 'E0', grilleId: null,
    modeSelectionPortfolio: 'n_meilleurs', nbArtefactsRetenus: 3, minAvantCalculFormatif: 2 };
// ↻ 4 déc. 2026 (l'assistant repensé, décisions de Grégoire du 29 nov.) : les écrans « Approche d'évaluation » et « Les
// productions qui font la note » ont quitté l'assistant (la règle se demande à « Quels résultats comptent dans la
// note ? », le nombre à retenir porte le mot de la fiche). Leurs mots (textes 1, 2, 5 et la colonne « Assistant » du
// texte 4, le minimum du texte 6) n'ont plus d'écran ; le RÉCAPITULATIF garde les siens, et suit toujours la variante.
function lireAssistant(w) {
    w.wizardState.reponses = { ...REPONSES };
    return {
        ecransPartis: ['approche-evaluation', 'config-portfolio'].filter(id => w.ETAPES_WIZARD[id] === undefined),
        champs: Object.values(w.ETAPES_WIZARD).flatMap(e => (e.champs || []).map(c => c.id)),
        recap: net(w.genererRecapitulatif())
    };
}
/** La fiche de la pratique, ouverte par le vrai geste : les libellés que `poserLesMotsDeLaFicheStd` y pose. */
async function fiche(pratique, productions) {
    const b = banc({ pratique, productions, evaluations: [], modules: MODULES_FICHE.concat([{ chemin: 'js/pratiques-gestion.js', internes: ['appliquerFormulaireDansCollection'] }]),
        globauxEnPlus: { toggleDisplay: (el, montrer) => { el.style.display = montrer ? '' : 'none'; } } });
    b.win.EditeurCibles = { poser() {}, lire: () => [], motifRefus: () => '' };
    const libelles = {};
    const lecture = b.document.querySelector;
    b.document.querySelector = (s) => (/^#mat-portfolio-selection option|^label\[for="mat-portfolio-/.test(s) ? (libelles[s] = libelles[s] || { textContent: '' }) : lecture(s));
    await b.win.chargerPratiquePourModif(pratique.id);
    await new Promise(r => setTimeout(r, 0));
    const texte = (s) => (libelles[s] || {}).textContent;
    return Object.assign(b, {
        // ↻ 29 nov. 2026 : les libellés du menu « Mode de sélection » et du nombre à retenir sont partis avec eux.
        poses: Object.keys(libelles),
        minimum: texte('label[for="mat-portfolio-minimum"]'),
        interne: b.win.__audit['pratiques-gestion.js']
    });
}

describe('I · lot 5 : l\'assistant et les mots', () => {
    it('les douze textes sont bien lus dans le fichier', () => {
        expect(citations(1)).toHaveLength(3);
        expect(citations(3)).toEqual(['N meilleures productions', 'Toutes les productions', 'N dernières productions']);
        expect(citations(6)).toHaveLength(2);
        expect(citations(10)).toEqual(['portfolio × 100 %', 'productions retenues × 100 %']);
    });

    it('CHIM : le récapitulatif dit « productions » ; les deux écrans et les deux champs morts sont partis', () => {
        const a = lireAssistant(assistant(std(), prodChimie()).win);
        expect(a.ecransPartis).toEqual(['approche-evaluation', 'config-portfolio']);
        expect(a.champs).not.toContain('utiliserPortfolio');
        expect(a.champs).not.toContain('nbArtefactsSoumis');
        expect(a.champs).not.toContain('modeSelectionPortfolio');
        expect(a.recap).toContain('Approche : ' + citations(1)[0]);
        expect(a.recap).toContain(nombreRetenu('Récapitulatif') + ' : 3');
        expect(a.recap).toContain('Construction de la note : ' + citations(3)[0]);
        expect(a.recap).not.toMatch(/artefact/i);
    });

    it('GREG : le récapitulatif garde les mots d\'aujourd\'hui', () => {
        const a = lireAssistant(assistant(std(), prodGreg()).win);
        expect(a.recap).toContain('Artefacts retenus : 3');
        expect(a.recap).not.toContain('Artefacts à soumettre');
    });

    it('la fiche de la pratique : les libellés suivent la variante, à l\'ouverture', async () => {
        // ↻ 29 nov. 2026 (calcul hybride unique) : seul le libellé du minimum suit encore la variante dans la fiche ; les
        // deux cartes de « Construction de la note » portent les mots de la maquette, les mêmes dans les deux variantes.
        const chimie = await fiche(std(), prodChimie());
        expect(chimie.minimum).toBe(citations(6)[1]);
        expect(chimie.poses).toEqual(['label[for="mat-portfolio-minimum"]']);
        const greg = await fiche(std(), prodGreg());
        expect(greg.minimum).toBe(citations(6)[0]);
        expect(nombreRetenu('Fiche').length).toBeGreaterThan(0);   // le fichier de textes du lot 5 reste lisible (archive)
    });

    it('un corpus vide : la variante « productions »', () => {
        const w = assistant(std(), []).win;
        expect(w.coursActifFaitDArtefacts()).toBe(false);
        expect(lireAssistant(w).recap).toContain('Approche : ' + citations(1)[0]);
    });

    it('un « Artefact » seulement dans l\'autre cours ne change pas la variante : c\'est le cours actif qui décide', () => {
        const autreCours = prodChimie().concat([{ id: 'AX', titre: 'Artefact d\'ailleurs', type: 'artefact-portfolio', numero: 9, coursId: 'GC-AUTRE' }]);
        expect(banc({ pratique: std(), productions: autreCours, evaluations: [] }).win.coursActifFaitDArtefacts()).toBe(false);
    });

    it('`obtenirTermeProduction` et ses accords suivent la variante', () => {
        const chimie = banc({ pratique: std(), productions: prodChimie(), evaluations: [] }).win;
        expect([chimie.obtenirTermeProduction('singulier'), chimie.obtenirTermeProduction('pluriel'), chimie.obtenirTermeProduction('partitif')]).toEqual(['production', 'productions', 'de production']);
        expect(chimie.accordTermeProduction('retenu', 2)).toBe('retenues');
        const greg = banc({ pratique: std(), productions: prodGreg(), evaluations: [] }).win;
        expect([greg.obtenirTermeProduction('singulier'), greg.obtenirTermeProduction('pluriel'), greg.obtenirTermeProduction('partitif')]).toEqual(['artefact', 'artefacts', 'd\'artefact']);
        expect(greg.accordTermeProduction('retenu', 2)).toBe('retenus');
    });

    it('le récit : les textes du fichier sans terminale ; la forme avec terminale et 84,8 ne bougent pas', () => {
        const [portfolio, productions] = citations(10);
        const sansTerminale = prodGreg().filter(p => p.type !== 'terminale' && p.type !== 'portfolio');
        expect(net(avec(std(), sansTerminale, COPIES_GREG).formule)).toBe(portfolio);
        expect(net(avec(std({ methodeSelection: 'tous' }), prodChimie(), COPIES_CHIMIE).formule)).toBe(productions);
        const greg = avec(std(), prodGreg(), COPIES_GREG);
        expect(net(greg.formule)).toBe('portfolio × 60 % + terminale × 40 %');
        expect(greg.profil).toBe(84.8);
    });

    it('une pratique neuve par l\'assistant n\'écrit ni `utiliser` ni `nombreTotal`', async () => {
        const w = assistant(std(), prodChimie());
        w.win.wizardState.reponses = { ...REPONSES };
        w.win.wizardState.pratiqueId = null;
        w.win.wizardState.modeEdition = false;
        await w.win.creerPratiqueV2();
        const liste = w.store.test_pratiquesConfigurables;
        const portfolio = liste[liste.length - 1].configuration.portfolio;
        expect(portfolio).toMatchObject({ nombreARetenir: 3, minimumCompletion: 2 });
        expect(portfolio).not.toHaveProperty('utiliser');
        expect(portfolio).not.toHaveProperty('nombreTotal');
    });

    it('une pratique qui les porte les garde : par la fiche et par l\'assistant', async () => {
        const f = await fiche(std(), prodGreg());
        const apres = f.interne.appliquerFormulaireDansCollection(clone(f.store.test_pratiquesConfigurables))[0].configuration.portfolio;
        expect(apres).toMatchObject({ utiliser: true, nombreTotal: 6 });
        const w = assistant(std(), prodGreg());
        w.win.wizardState.reponses = { ...REPONSES };
        w.win.wizardState.pratiqueId = 'std-banc';
        w.win.wizardState.modeEdition = true;
        await w.win.creerPratiqueV2();
        expect(w.store.test_pratiquesConfigurables.find(p => p.id === 'std-banc').configuration.portfolio).toMatchObject({ utiliser: true, nombreTotal: 6 });
    });

    it('une pratique qui ne les porte pas ne les gagne pas à l\'enregistrement de la fiche', async () => {
        const sans = std();
        delete sans.configuration.portfolio.utiliser;
        delete sans.configuration.portfolio.nombreTotal;
        const f = await fiche(sans, prodChimie());
        const apres = f.interne.appliquerFormulaireDansCollection(clone(f.store.test_pratiquesConfigurables))[0].configuration.portfolio;
        expect(apres).not.toHaveProperty('utiliser');
        expect(apres).not.toHaveProperty('nombreTotal');
    });

    it('`modalitesEvaluation.termeProduction` n\'est plus lu ; le champ « Total d\'artefacts prévus » a quitté la fiche', () => {
        expect(lireDuDepot('js/profil-etudiant-helpers.js')).not.toContain('termeProduction');
        expect(lireDuDepot('index.html')).not.toContain('mat-portfolio-total');
    });

    it('les textes statiques : la fiche (7), l\'Aide (8, 9, 11, 12), au caractère près sauf l\'insécable', () => {
        const page = net(lireDuDepot('index.html'));
        // ↻ 27 nov. 2026 : dans l'Aide, le mode cité par son libellé s'appelle « Deux blocs (N meilleures + Obligatoires) » (D1).
        const attendus = [texteRenomme('F4', FAMILLES_27)[0], citations(8)[0], ...citations(9), ...citations(11), ...citations(12)]
            .map((t) => t.replace('« Hybride (N meilleures + Obligatoires) »', '« ' + HYBRIDE + ' »'));   // 7 : le repère F4 du renommage (21 nov., sans « PAN »)
        expect(attendus).toHaveLength(7);
        for (const t of attendus) expect(page, t).toContain(net(t));
        for (const ancien of ['Le meilleur résultat est retenu pour chaque standard', 'traces retenues au portfolio', 'C\'est une moyenne de notes', 'Minimum d\'artefacts avant calcul formatif']) {
            expect(page, ancien).not.toContain(ancien);
        }
    });
});

// JOURNAL DES BREAK-TESTS (28 oct. 2026) — copie de référence, mutation, lancement, restauration (empreinte sha256 identique).
//   M1 pratique-registre.js — le repli d'avant (les seules productions non pondérées)          → 6 rouges (CHIM-1, 3, 4 ; l'égarée ;
//      la terminale « obligatoire » ; la note qui se calcule)
//   M2 profil-etudiant-actions.js — `_causeNoteAbsenteStd` rend null                           → 5 rouges (CHIM-6, 7 ; GREG-3, 4 ; source unique)
//   M3 pratique-registre.js — la seconde phrase ne passe plus avant la première                 → 3 rouges (CHIM-6, GREG-4, source unique)
//   M4 profil-etudiant-actions.js — la formule écrit toujours « … + terminale × … »             → 2 rouges (les deux « moyenne … »)
//   M5 profil-etudiant-actions.js — le doublon retourne parmi les « remplacée par une reprise » → 1 rouge (récit)
//   M6 registre-longitudinal.js — la tuile d'avant (tout `remplaceeParId`)                     → 1 rouge (tuile)
//   M7 pratique-registre.js — la catégorie ne désigne plus le pool                              → 1 rouge (l'égarée) [périmé : c'est R1]
//   M8 profil-etudiant-sections-affichage.js — le panneau relit toute `erreur`                  → 1 rouge (panneau)
// RETOUCHE R1-R3 (28 oct. 2026, 24 essais) — même procédure, arbre restauré identique (sha256) :
//   R-M1 pratique-registre.js — la restriction aux catégories remise                           → 1 rouge (la catégorie restée)
//   R-M2 profil-etudiant-actions.js — « doublon note-égale »                                    → 1 rouge (récit Standards)
//   R-M3 pratique-sommative.js — « doublon note-égale · exclu de la moyenne »                   → 1 rouge (récit sommatif)
//   R-M4 profil-etudiant-sections-affichage.js — toute `erreur` rend l'alerte                   → 2 rouges (source unique ; R2 carte)
//   R-M5 [périmé : R2 bis, le bouton de la carte reste quand la cause est propre à l'étudiant·e]
//   R-M6 profil-etudiant-sections-affichage.js — `_totalCarteNote` rend le total, pas la phrase  → 2 rouges (source unique ; R2 carte)
//   Playwright (WebKit) : R-M4 → CHIM-6 et GREG-3 rouges, l'erreur de configuration verte.
// RETOUCHE R2 bis (28 oct. 2026) : `|| details.causeNoteAbsente` remis dans `_boutonReglagesCarteNote`, arbre restauré
//   → Vitest : 1 rouge (R2 carte) ; Playwright (WebKit) : CHIM-6 et GREG-3 rouges (0 bouton au lieu de 1).
// LOT 2 (29 oct. 2026, section F) — même procédure (copie de référence, mutation, `-t "F ·"`, restauration ; sha256 identique) :
//   B1 profil-etudiant-helpers.js — le dépistage rendu aux seuls « Artefact »                  → 3 rouges (CHIM-1/5, CHIM-3, CHIM-4)
//   B2 profil-etudiant-sections-affichage.js — la liste du panneau rendue aux « Artefact »     → 2 rouges (CHIM-1/5, CHIM-3)
//   B3 profil-etudiant-sections-affichage.js — les retenues : sa sélection propre (N meilleurs) → 2 rouges (CHIM-1/5, CHIM-3)
//   B4 etudiants.js — « ≥ Min. » rendu aux « Artefact »                                       → 3 rouges (CHIM-1/5, CHIM-3, CHIM-4)
//   B5 trimestres.js — l'export rendu aux « Artefact »                                         → 3 rouges (CHIM-1/5, CHIM-3, CHIM-4)
//   B6 trimestres.js — l'export sans le filtre des diagnostiques                               → 1 rouge (CHIM-5)
//   B7 synthese-retroaction-data.js — le repli « non-portfolio » remis (terminale comprise)    → 1 rouge (CHIM-4)
//   B8 pratique-registre.js — `obtenirIdsPoolStdDuCorpus` garde la terminale au pool           → 2 rouges (GREG, CHIM-4)
//   GREG-0 à 2 restent verts sous B1 à B7 : chaque lecteur rendait déjà, pour la pratique de Grégoire, ce que rend le pool.
//   Playwright (WebKit, standards-sans-portfolio-lot-2.spec.js) : B2 → CHIM-1 rouge (0 badge au lieu de 3), GREG vert.
// LOT 3 (29 oct. 2026, section G) — même procédure (copie de référence, mutation, `-t "G ·"`, restauration ; sha256 identique) :
//   C1 productions.js — l'ancien `validerProductionsStd`                                       → 2 rouges (CHIM, la mesure 2.2) ;
//      GREG reste vert : ses attentes sont celles de l'ancien code
//   C2 productions.js — l'ancien `raisonChampsObligatoiresProduction`                          → 1 rouge (pondération 0 en Standards)
//   C3 productions.js — les anciennes définitions « Artefact » et « Évaluation terminale »     → 1 rouge (texte 2, tutoiement)
//   Playwright (WebKit, standards-sans-portfolio-lot-3.spec.js) : C1 → CHIM-1 rouge, GREG vert.
// RETOUCHE DU LOT 3 (29 oct. 2026, verdict de Cowork) — même procédure :
//   C4 productions.js — en Standards, plus aucun type n'exige la pondération (le lot 3 avant retouche)  → 1 rouge (terminale à 0 %)
//   C5 productions.js — en Standards, la terminale seule l'exige (le conteneur oublié)                  → 1 rouge (conteneur à 0 %)
// LOT 4 (29 oct. 2026, section H) — même procédure (copie de référence, mutation, lancement, restauration ; sha256 identique) :
//   D1 pratique-registre.js — le pool sans les exclusions                                     → 5 rouges (CHIM 78,75 ; Comparateur ;
//      lecteurs ; production neuve ; R1 avec exclusion) ; GREG vert
//   D2 pratique-registre.js — la désignation réécrite en `categorie: 'selection'`              → 5 rouges (dont la catégorie restée, A et H)
//   D3 profil-etudiant-actions.js — le pool sans la pratique demandée (l'active)               → 1 rouge (Comparateur)
//   D4 pratiques-gestion.js — la dernière case cochée reste active                             → 1 rouge (l'écran)
//   D5 pratiques-gestion.js — le geste décoche la dernière                                     → 1 rouge (l'écran)
//   D6 partage-format.js — la liste part avec la pratique                                      → 1 rouge (partage)
//   D7 pratique-registre.js — les exclusions lues aussi en hybride                             → 1 rouge (hybride 80,63)
// RETOUCHE DU LOT 4 (29 oct. 2026, verdict de Cowork) — même procédure :
//   D8 pratiques-gestion.js — la liste rendue à `db.get(cle('productions'))` (tout le trimestre)  → 3 rouges (les trois de la double préparation)
// LOT 5 (30 oct. 2026, section I) — même procédure (copie de référence, mutation, lancement, restauration ; sha256 identique) :
//   E1 pratique-registre.js — `coursActifFaitDArtefacts` forcée à vrai                         → 5 rouges (CHIM, la fiche, le corpus vide,
//      l'autre cours, le terme) ; les cas GREG restent verts
//   E2 profil-etudiant-actions.js — le récit rendu à « moyenne du … »                          → 3 rouges (C, I)
//   E3 pratiques-gestion.js — le patron de `decouplerPN` retiré pour `nombreTotal` (la fiche)  → 1 rouge (« les garde »)
//   E4 wizard-pratique-v2.js — le même, côté assistant                                         → 1 rouge (« les garde »)
//   E5 pratique-registre.js — la variante lue sur tout le trimestre (`cle('productions')`)     → 5 rouges (H, I : l'autre cours)

/* ====================================================================================================================
   #465, le reste (lot B de janvier, 28 déc. 2026) — LA FICHE RELIT UNE FORME ANCIENNE COMME L'ASSISTANT.
   Une pratique qui ne porte que `.config` (copies d'avant le 21 juin 2026, anciens imports) calcule (#712). Ouverte dans
   la fiche, elle paraissait vide, et le premier champ touché lui posait une `configuration` neuve, lue AVANT `.config` :
   plus d'échelle, plus de règle, plus de note. La fiche lit maintenant `formeCanoniqueDeLaPratique`, et le geste
   d'enregistrer pose cette forme avant d'écrire. Rangé ici pour le banc (la vraie fiche, le vrai moteur).
   ==================================================================================================================== */
describe('#465, le reste : enregistrer la fiche d\'une pratique de forme ancienne garde sa note', () => {
    const ancienne = (options) => {
        const p = std(options);
        return { id: p.id, nom: p.nom, dansBibliotheque: true,
            config: Object.assign({ id: p.id, nom: p.nom, type: 'standards', calcul_note: clone(p.calcul_note) }, clone(p.configuration)) };
    };
    const enregistrerParLaFiche = async (pratique, productions) => {
        const f = await fiche(pratique, productions);
        return f.interne.appliquerFormulaireDansCollection(clone(f.store.test_pratiquesConfigurables))[0];
    };
    for (const [nom, options] of [['3 meilleures', {}], ['toutes', { methodeSelection: 'tous' }], ['2 dernières', { methodeSelection: 'derniers', nombreARetenir: 2 }]]) {
        it(`${nom} : la note d'après est la note d'avant, par les quatre chemins`, async () => {
            const avant = avec(ancienne(options), prodChimie(), COPIES_CHIMIE);
            expect(typeof avant.profil).toBe('number');           // garde : la forme ancienne calcule (#712)
            expect(avant).toEqual(avec(std(options), prodChimie(), COPIES_CHIMIE));   // … comme sa jumelle moderne
            const ecrite = await enregistrerParLaFiche(ancienne(options), prodChimie());
            expect(avec(ecrite, prodChimie(), COPIES_CHIMIE)).toEqual(avant);
            // Boréal aussi : la note de chacun, pas d'un seul.
            expect(note(banc({ pratique: ecrite, productions: prodChimie(), evaluations: COPIES_CHIMIE }), DA.BOREAL))
                .toEqual(note(banc({ pratique: ancienne(options), productions: prodChimie(), evaluations: COPIES_CHIMIE }), DA.BOREAL));
        });
    }
    it('la forme d\'avant reste sous `.config`, intacte ; l\'échelle, la règle et le nombre sont à la racine', async () => {
        const source = ancienne();
        const ecrite = await enregistrerParLaFiche(source, prodChimie());
        expect(ecrite.config).toEqual(source.config);
        expect(ecrite.type).toBe('standards');
        expect(ecrite.configuration.echelleId).toBe('E0');
        expect(ecrite.configuration.portfolio).toMatchObject({ methodeSelection: 'meilleurs', nombreARetenir: 3, utiliser: true, nombreTotal: 6 });
    });
    it('ouvrir la fiche n\'écrit rien : le stock n\'est pas réécrit d\'office', async () => {
        const source = ancienne();
        const f = await fiche(source, prodChimie());
        expect(f.store.test_pratiquesConfigurables[0]).toEqual(source);
    });
    it('une pratique d\'aujourd\'hui s\'enregistre comme avant (aucun `.config` ne lui vient)', async () => {
        const ecrite = await enregistrerParLaFiche(std(), prodChimie());
        expect(ecrite).not.toHaveProperty('config');
        expect(avec(ecrite, prodChimie(), COPIES_CHIMIE)).toEqual(avec(std(), prodChimie(), COPIES_CHIMIE));
    });
});
