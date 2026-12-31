/**
 * SENTINELLE — LOT C DES TRACES D'APPRENTISSAGE (1.278, 16 déc. 2026), C2 ET C3 : L'ONGLET « FORCES ET DÉFIS »,
 * LE DÉPISTAGE RàI ET LE COMPTE DES INTERVENTIONS LISENT LE MÊME OBJET SUIVI.
 *
 * Consigne : plans de travail/CONSIGNE-2026-12-16-traces-lot-C-objet-suivi-1.278.md (bancs B-FD, B-RAI, B-INT).
 * Le lecteur pur (C1) a son banc : sentinelle-traces-lot-c-objet-suivi-1-278.test.js. Ici, les modules RÉELS du profil,
 * montés sur le bac du Suivi, et ce que les écrans en tirent.
 *
 * Décisions de Grégoire tenues ici :
 *   Q7 (14 déc.)   force au seuil de maîtrise ou au-dessus, défi SOUS le seuil minimal de réussite, entre = en progression ;
 *   QC1            le niveau lu est celui de la copie la plus RÉCENTE (pas une moyenne) ;
 *   QC2            le nouveau calcul remplace l'ancien pour tout le monde, mention « À l'essai » ;
 *   QC4            tous les critères du cours par leur nom, sans passer par la grille de référence ;
 *   QC5            sans les deux seuils : « sans repère », jamais un repli sur un pourcentage ;
 *   QD1 (16 déc.)  la fondation en difficulté (palier 3) se lit sur les critères des copies ;
 *   QD2            trois listes à la place des barres, « Sans repère » replié.
 *
 * Banc : un élève, quatre copies, grille Structure et Rigueur (multistructurel), Nuance (relationnel), Méthode (« Aucun »).
 * Échelle 0 / I / D / M / E, seuil minimal de réussite « D », seuil de maîtrise « M ».
 *
 * BREAK-TESTS (16 déc. 2026, chacun rétabli ensuite) :
 *   M1 `_fondsDeLObjetSuivi` sans `evaluationEntreDansLaNote` ni `evaluationNonRecevable` → R4 (brouillon, remplacée, plagiat) rougit ;
 *   M2 `_fondsDeLObjetSuivi` sans `ProductionDiagnostique.filtrerEvaluations` → R4 (diagnostique) rougit ;
 *   M3 `_fondationEnDifficulte` → `return false` → R5 rougit ; → sans le filtre multistructurel → R6 rougit ;
 *   M4 `diagnostiquerForcesChallenges` avec `pourDepistage: false` → R1, R4, R7 et I1 rougissent ;
 *   M5 `_nomHTML` sans `esc(...)` → F2 et F5 rougissent ; `htmlDeLaLecture` sans la mention → F1 rougit ;
 *   M7 `_fondsDeLObjetSuivi` avec `critereDeReference: null` → R10 rougit ;
 *   M6 `mettreAJourCriteresCibles` : `defisParCritere[d.cle]` → `[d.nom]` → I1 rougit.
 *
 *   cd tests && npx vitest run unit/sentinelle-traces-lot-c-depistage-1-278.test.js
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { monter, storeBase, clone, elementDom } from './_helpers/bac-suivi.js';
import { chargerScript } from './_helpers/charger-script.js';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const source = (rel) => readFileSync(path.join(RACINE, rel), 'utf8');
const sansCommentaires = (src) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

const PIEGE = '<img src=x onerror=alert(1)>';
const DA = '2000001';
const DA2 = '2000002';
const ECHELLE = { id: 'E0', nom: 'IDME0 banc', seuilSuffisance: 'D', seuilMaitrise: 'M', niveaux: [
    { code: '0', nom: 'Aucun', min: 0, max: 0, valeurCalcul: 0, couleur: '#999999' },
    { code: 'I', nom: 'Insuffisant', min: 1, max: 64, valeurCalcul: 40, couleur: '#aa0000' },
    { code: 'D', nom: 'En développement', min: 65, max: 74, valeurCalcul: 65, couleur: '#aa8800' },
    { code: 'M', nom: 'Maîtrisé', min: 75, max: 84, valeurCalcul: 75, couleur: '#00aa00' },
    { code: 'E', nom: 'Étendu', min: 85, max: 100, valeurCalcul: 100, couleur: '#0000aa' }
] };
const GRILLE = { id: 'G1', nom: 'Analyse littéraire (banc)', echelleId: 'E0', criteres: [
    { id: 'c1', nom: 'Structure', ponderation: 30, niveauSOLO: 'multistructurel' },
    { id: 'c2', nom: 'Rigueur', ponderation: 30, niveauSOLO: 'multistructurel' },
    { id: 'c3', nom: 'Nuance', ponderation: 20, niveauSOLO: 'relationnel' },
    { id: 'c4', nom: 'Méthode', ponderation: 20, niveauSOLO: 'aucun' }
] };
const PRODUCTIONS = [
    { id: 'P1', titre: 'Analyse 1', type: 'travail', ponderation: 20, dateEcheance: '2026-02-01', echelleId: 'E0', grilleId: 'G1', coursId: 'GC1' },
    { id: 'P2', titre: 'Analyse 2', type: 'travail', ponderation: 20, dateEcheance: '2026-03-01', echelleId: 'E0', grilleId: 'G1', coursId: 'GC1' },
    { id: 'P3', titre: 'Dissertation', type: 'travail', ponderation: 30, dateEcheance: '2026-04-01', echelleId: 'E0', grilleId: 'G1', coursId: 'GC1' },
    { id: 'P4', titre: 'Examen', type: 'examen', ponderation: 30, dateEcheance: '2026-05-01', echelleId: 'E0', grilleId: 'G1', coursId: 'GC1' }
];
const DATE_EVAL = { P1: '2026-02-01T12:00:00.000Z', P2: '2026-03-01T12:00:00.000Z', P3: '2026-04-01T12:00:00.000Z', P4: '2026-05-01T12:00:00.000Z' };
const DATES = ['2026-01-12', '2026-01-19', '2026-01-26', '2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23', '2026-03-02', '2026-03-09', '2026-03-16'];

/** Une copie : `codes` dans l'ordre Structure, Rigueur, Nuance, Méthode. */
function ev(id, prodId, note, codes, extra) {
    return Object.assign({
        id, etudiantDA: DA, productionId: prodId, noteFinale: note, niveauFinal: 'D',
        echelleId: 'E0', grilleId: 'G1', ponderationCouverte: 100, verrouillee: true, coursId: 'GC1', groupe: '01',
        dateEvaluation: DATE_EVAL[prodId], retroactionFinale: 'Rétroaction de banc.', statutIntegrite: 'recevable', statutRemise: 'evalue',
        criteres: GRILLE.criteres.map((c, i) => ({ critereId: c.id, critereNom: c.nom, niveauSelectionne: codes[i], ponderation: c.ponderation }))
    }, extra || {});
}

const MODULES = ['js/interpretation-config.js', 'js/contexte-qualification.js', 'js/pratiques/pratique-configurable.js',
    'js/pratiques/pratique-registre.js', 'js/pratiques/pratique-manager.js', 'js/pratiques/pratique-sommative.js',
    'js/pratiques/pratique-pan-standards.js', 'js/pratiques/pratique-pan-specifications.js', 'js/pratiques/denotation-jugements.js',
    'js/portfolio.js', 'js/indices.js', { chemin: 'js/saisie-presences.js', internes: [] }, 'js/profil-etudiant-actions.js',
    'js/profil-etudiant-calculs.js', 'js/profil-etudiant-helpers.js', 'js/profil-etudiant-rapport.js',
    { chemin: 'js/profil-etudiant-sections-affichage.js', internes: ['genererSectionAccompagnement'] }, 'js/snapshots.js',
    'js/profil-forces-defis.js'];
const OBJETS_EXPORTES = ['PratiqueManager', 'denotationJugements', 'modalitesEvaluation', 'profilActuelDA', 'etudiantsListeCache', 'PRATIQUE_DEFAUT',
    'SEUILS_PAR_DEFAUT', '__audit', 'ProfilForcesDefis'];

/** Les modules réels du profil sur le bac du Suivi (le patron de carte-rai-defi-echappe-1197). */
function banc(evaluations, options) {
    const o = options || {};
    const store = storeBase();
    store.test_groupeEtudiants = store.test_groupeEtudiants.filter(e => e.da === DA || e.da === DA2);
    store.test_groupesCours[0].pratiqueId = 'som-banc';
    store.test_pratiquesConfigurables = [{ id: 'som-banc', nom: 'SOM banc', type: 'sommative', calcul_note: { methode: 'moyenne_ponderee' }, dansBibliotheque: true, configuration: { approcheEvaluation: 'sommative' } }];
    store.test_productions = clone(o.productions || PRODUCTIONS);
    store.test_evaluationsSauvegardees = clone(evaluations);
    store.test_echellesTemplates = [clone(o.echelle || ECHELLE)];
    store.test_grillesTemplates = clone(o.grilles || [o.grille || GRILLE]);
    store.test_presences = [];
    DATES.forEach(d => { [DA, DA2].forEach(da => store.test_presences.push({ da, date: d, periodesPresentes: 2, notes: '', coursId: 'GC1' })); });
    const seances = {}; DATES.forEach((d, i) => { seances[d] = [{ id: 'S-' + d, date: d, nombrePeriodes: 2, numeroSemaine: i + 1, jour: 'Lundi' }]; });
    store.test_seancesCompletes = seances;
    const calendrier = {}; DATES.forEach((d, i) => { calendrier[d] = { statut: 'cours', numeroSemaine: i + 1, jourSemaine: 'Lundi' }; });
    store.test_calendrierComplet = calendrier;

    let win = null;
    const classe = (nom) => function (config) { return new win[nom](config); };
    const b = monter(store, {
        modules: MODULES, objetsExportes: OBJETS_EXPORTES, aujourdhui: '2026-05-15', prefs: { grilleReferenceDepistage: o.sansGrilleDeReference ? null : 'G1' },
        globaux: {
            PratiqueConfigurable: classe('PratiqueConfigurable'), PratiqueSommative: classe('PratiqueSommative'), PratiquePANStandards: classe('PratiquePANStandards'),
            obtenirEcheanceEffective: (production, gcId) => {
                if (production.echeancesParGroupe && gcId) { const e = production.echeancesParGroupe[gcId]; if (e) return { date: e.date || null, assignee: e.assignee !== false }; }
                return { date: production.dateEcheance || null, assignee: true };
            },
            resoudreModeleParId: (type, id) => { const l = store['test_' + (type === 'echelle' ? 'echellesTemplates' : 'grillesTemplates')] || []; return clone(l.find(m => m && m.id === id) || null); },
            obtenirInterventionsEtudiant: () => [], aDesInfosConfidentielles: () => false, obtenirTermeProduction: (c) => (c === 'pluriel' ? 'artefacts' : 'artefact'),
            accordTermeProduction: (m, n) => (m === 'evalue' ? (n > 1 ? 'évalués' : 'évalué') : m)
        }
    });
    win = b.win;
    win.calculerEtSauvegarderIndicesAssiduite();
    win.calculerEtStockerIndicesCP();
    return b;
}

const noms = (liste) => liste.map(o => o.nom);
/** Quatre copies à la même note ; `derniers` = les codes de la copie la plus récente (P4). */
const quatreCopies = (note, anciens, derniers) => [
    ev('E1', 'P1', note, anciens), ev('E2', 'P2', note, anciens), ev('E3', 'P3', note, anciens), ev('E4', 'P4', note, derniers)
];

/* ===================================================================== B-RAI · le dépistage lit l'objet suivi */
describe('B-RAI · le pattern, la cible et le palier RàI lisent le dernier niveau de chaque critère', () => {
    it('R1 · Structure à « I » sur la dernière copie : c\'est LE défi, la carte RàI le nomme, le pattern n\'est plus « Stable »', () => {
        const b = banc(quatreCopies(72, ['M', 'M', 'M', 'M'], ['I', 'M', 'M', 'M']));
        const d = b.win.diagnostiquerForcesChallenges(DA);
        const rai = b.win.determinerNiveauRaiPedagogique(DA);
        const cible = b.win.determinerCibleIntervention(DA);
        b.restaurerHorloge();
        expect(noms(d.defis)).toEqual(['Structure']);
        expect(d.principalDefi).toMatchObject({ nom: 'Structure', cle: 'structure', etat: 'defi' });
        expect(d.principalDefi.retenu).toMatchObject({ code: 'I', evaluationId: 'E4', source: 'copie' });
        expect(noms(d.forces).sort()).toEqual(['Nuance', 'Rigueur']);
        expect(rai.pattern).not.toBe('Stable');
        expect(JSON.stringify(cible)).toContain('Structure');
    });

    it('R2 · QC1 : le plus récent l\'emporte. Trois « I » puis un « D » : plus de défi, alors que la moyenne (0,46) reste sous 70 %', () => {
        const b = banc(quatreCopies(72, ['I', 'M', 'M', 'M'], ['D', 'M', 'M', 'M']));
        const d = b.win.diagnostiquerForcesChallenges(DA);
        const moyenne = b.win.calculerMoyennesCriteres(DA).structure;
        const rai = b.win.determinerNiveauRaiPedagogique(DA);
        b.restaurerHorloge();
        expect(moyenne, 'témoin : l\'ancienne règle (moyenne sous 0,70) en aurait fait un défi').toBeLessThan(0.70);
        expect(d.defis).toEqual([]);
        expect(noms(d.progression)).toEqual(['Structure']);
        expect(rai.pattern).toBe('Stable');
    });

    it('R3 · QC5 : sans seuil minimal de réussite dans l\'échelle, « I » n\'est pas un défi : sans repère, jamais un repli sur un pourcentage', () => {
        const sansSeuil = Object.assign({}, ECHELLE); delete sansSeuil.seuilSuffisance;
        const b = banc(quatreCopies(72, ['I', 'I', 'I', 'I'], ['I', 'I', 'E', 'I']), { echelle: sansSeuil });
        const d = b.win.diagnostiquerForcesChallenges(DA);
        const rai = b.win.determinerNiveauRaiPedagogique(DA);
        b.restaurerHorloge();
        expect(d.defis).toEqual([]);
        expect(d.progression).toEqual([]);
        // Lecture stricte d'un seul repère (consigne § 3.2) : au seuil de maîtrise ou au-dessus, la force se lit ; dessous, rien ne se dit.
        expect(noms(d.forces)).toEqual(['Nuance']);
        expect(d.sansRepere.map(o => [o.nom, o.raison])).toEqual([['Méthode', 'echelle-sans-reperes'], ['Rigueur', 'echelle-sans-reperes'], ['Structure', 'echelle-sans-reperes']]);
        expect(rai.pattern).toBe('Stable');
    });

    it('R4 · une copie qui ne compte pas n\'est pas une trace : brouillon, remplacée, non recevable, production diagnostique', () => {
        const base = [ev('E1', 'P1', 72, ['M', 'M', 'M', 'M']), ev('E2', 'P2', 72, ['M', 'M', 'M', 'M']), ev('E3', 'P3', 72, ['M', 'M', 'M', 'M'])];
        const variantes = {
            brouillon: { evaluations: base.concat([ev('E4', 'P4', 30, ['I', 'I', 'I', 'I'], { verrouillee: false })]) },
            'non recevable': { evaluations: base.concat([ev('E4', 'P4', 30, ['I', 'I', 'I', 'I'], { statutIntegrite: 'plagiat' })]) },
            'production diagnostique': { evaluations: base.concat([ev('E4', 'P4', 30, ['I', 'I', 'I', 'I'])]),
                productions: PRODUCTIONS.map(p => (p.id === 'P4' ? Object.assign({}, p, { diagnostique: true }) : p)) },
            // L'originale (tout à « I », la plus récente par sa date) est remplacée par sa reprise, plus ancienne par la date.
            remplacee: { evaluations: [base[0], base[1], ev('E4', 'P4', 30, ['I', 'I', 'I', 'I'], { remplaceeParId: 'E3' }), base[2]] }
        };
        for (const [nom, v] of Object.entries(variantes)) {
            const b = banc(v.evaluations, { productions: v.productions });
            const d = b.win.diagnostiquerForcesChallenges(DA);
            const structure = b.win.lireObjetSuivi(DA).objets.find(o => o.nom === 'Structure');
            b.restaurerHorloge();
            expect(d.defis, nom).toEqual([]);
            expect(structure.traces.copies, nom).toBe(3);
            expect(structure.retenu.code, nom).toBe('M');
        }
        // Témoin : la même quatrième copie, enregistrée et recevable, est bien lue.
        const temoin = banc(base.concat([ev('E4', 'P4', 30, ['I', 'I', 'I', 'I'])]));
        const lu = temoin.win.diagnostiquerForcesChallenges(DA);
        temoin.restaurerHorloge();
        expect(noms(lu.defis).sort()).toEqual(['Nuance', 'Rigueur', 'Structure']);
    });

    it('R5 · QD1 : sous la ligne, une fondation (multistructurelle) en défi mène au palier 3', () => {
        const b = banc(quatreCopies(50, ['I', 'M', 'M', 'M'], ['I', 'M', 'M', 'M']));
        const rai = b.win.determinerNiveauRaiPedagogique(DA);
        b.restaurerHorloge();
        expect([rai.niveau, rai.motif]).toEqual([3, 'sous-la-ligne-fondation']);
    });

    it('R6 · sous la ligne, un défi sur un critère relationnel seulement : palier 2, pas 3', () => {
        const b = banc(quatreCopies(50, ['M', 'M', 'I', 'M'], ['M', 'M', 'I', 'M']));
        const d = b.win.diagnostiquerForcesChallenges(DA);
        const rai = b.win.determinerNiveauRaiPedagogique(DA);
        b.restaurerHorloge();
        expect(noms(d.defis)).toEqual(['Nuance']);
        expect([rai.niveau, rai.motif]).toEqual([2, 'sous-la-ligne']);
    });

    it('R7 · #740 : Méthode (« Aucun ») à « I » n\'est ni un défi ni une fondation en difficulté ; l\'onglet garde sa ligne', () => {
        const b = banc(quatreCopies(50, ['M', 'M', 'M', 'I'], ['M', 'M', 'M', 'I']));
        const d = b.win.diagnostiquerForcesChallenges(DA);
        const rai = b.win.determinerNiveauRaiPedagogique(DA);
        const methode = b.win.lireObjetSuivi(DA).objets.find(o => o.nom === 'Méthode');
        b.restaurerHorloge();
        expect(d.defis).toEqual([]);
        expect(noms(d.sansRepere)).toEqual(['Méthode']);
        expect([rai.niveau, rai.motif]).toEqual([2, 'sous-la-ligne']);
        expect(methode).toMatchObject({ etat: 'defi', horsDepistage: true });
    });

    it('R8 · QC4 : le dépistage ne dépend plus de la grille de référence : sans elle, le défi est lu quand même', () => {
        const b = banc(quatreCopies(72, ['M', 'M', 'M', 'M'], ['I', 'M', 'M', 'M']), { sansGrilleDeReference: true });
        const d = b.win.diagnostiquerForcesChallenges(DA);
        b.restaurerHorloge();
        expect(noms(d.defis)).toEqual(['Structure']);
    });

    it('R10 · #1117 : une copie évaluée avec une grille où tout est « Aucun » (assistant) reste lue quand la grille de dépistage porte le critère', () => {
        // Deux grilles aux mêmes noms : G1 (la grille de dépistage, étiquetée) et GA (bâtie par l'assistant : « Aucun » partout).
        const GA = { id: 'GA', nom: 'Grille de l\'assistant (banc)', echelleId: 'E0', criteres: GRILLE.criteres.map((c, i) => Object.assign({}, c, { id: 'a' + i, niveauSOLO: 'aucun' })) };
        const copies = quatreCopies(50, ['I', 'M', 'M', 'M'], ['I', 'M', 'M', 'M']).map(e => Object.assign(e, { grilleId: 'GA' }));
        const monte = (options) => {
            const b = banc(copies, options);
            const d = b.win.diagnostiquerForcesChallenges(DA);
            const rai = b.win.determinerNiveauRaiPedagogique(DA);
            b.restaurerHorloge();
            return { defis: noms(d.defis), solo: d.defis.map(o => o.niveauSOLO), sansRepere: noms(d.sansRepere), rai: [rai.niveau, rai.motif] };
        };
        const productionsGA = PRODUCTIONS.map(p => Object.assign({}, p, { grilleId: 'GA' }));
        // Avec la grille de dépistage : Structure y est multistructurelle, le défi est lu, c'est une fondation (palier 3).
        const avec = monte({ grilles: [GRILLE, GA], productions: productionsGA });
        expect(avec.defis).toEqual(['Structure']);
        expect(avec.solo).toEqual(['multistructurel']);
        expect(avec.rai).toEqual([3, 'sous-la-ligne-fondation']);
        // Sans grille de dépistage désignée : l'étiquette est celle de la grille de la copie, « Aucun » ; le dépistage saute le critère.
        const sans = monte({ grilles: [GA], productions: productionsGA, sansGrilleDeReference: true });
        expect(sans.defis).toEqual([]);
        expect(sans.sansRepere).toContain('Structure');
        expect(sans.rai).toEqual([2, 'sous-la-ligne']);
    });

    it('R9 · une seule lecture pour les trois lecteurs : la carte RàI, la cible et les interventions appellent `diagnostiquerForcesChallenges`', () => {
        const calculs = sansCommentaires(source('js/profil-etudiant-calculs.js'));
        expect(calculs.match(/diagnostiquerForcesChallenges\(da(, \{ mode: 'criteres' \})?\)/g).length).toBeGreaterThanOrEqual(3);
        expect(calculs).not.toMatch(/diagnostiquerForcesChallenges\(moyennes/);
        expect(sansCommentaires(source('js/interventions.js'))).toContain("diagnostiquerForcesChallenges(da, { mode: 'criteres' }).defis");
        // ↻ lot B de janvier (28 déc. 2026, #1391) : l'outil de console qui l'appelait aussi est parti avec son fichier.
        // Le lecteur pur ne lit ni le stockage ni un seuil en pourcentage.
        const pur = sansCommentaires(source('js/pratiques/objet-suivi.js'));
        expect(pur).not.toMatch(/\bdb\.|obtenirDonneesSelonMode|obtenirSeuil|localStorage|document\./);
    });
});

/* ===================================================================== B-FD · l'onglet du profil */
describe('B-FD · l\'onglet « Forces et défis » : trois listes, « Sans repère » replié, mention « À l\'essai »', () => {
    const rendre = (evaluations, options) => {
        const b = banc(evaluations, options);
        const html = b.win.ProfilForcesDefis.html(DA);
        b.restaurerHorloge();
        return html;
    };
    const compteDe = (html, etat) => Number(html.match(new RegExp(`os-liste--${etat}"><h4[^>]*>.*?<span class="os-compte">(\\d+)</span>`))[1]);

    it('F1 · trois listes dans l\'ordre, chacune avec son compte ; le titre porte « À l\'essai » ; la règle est dite', () => {
        const html = rendre(quatreCopies(72, ['M', 'M', 'M', 'M'], ['I', 'D', 'E', 'M']));
        const ordre = ['os-liste--force', 'os-liste--progression', 'os-liste--defi'].map(c => html.indexOf(c));
        expect(ordre.every(i => i > -1)).toBe(true);
        expect(ordre).toEqual(ordre.slice().sort((a, b) => a - b));
        // Méthode (« Aucun ») garde sa ligne dans l'onglet : forces Nuance (E) et Méthode (M), progression Rigueur (D), défi Structure (I).
        expect([compteDe(html, 'force'), compteDe(html, 'progression'), compteDe(html, 'defi')]).toEqual([2, 1, 1]);
        expect(html).toContain('Forces et défis parmi les critères <span class="os-essai">À l’essai</span>');
        expect(html).toContain('défi sous le seuil minimal de réussite');
        expect(html).toContain('<th scope="row">Structure</th><td>Insuffisant</td>');
        expect(html).toContain('4 productions');
        expect(html).toContain('non lu par le dépistage : complexité SOLO « Aucun »');
        expect(html).not.toContain('os-sans-repere');   // rien à replier : tout est situé
        // L'ancien onglet est parti : ni barres, ni message sur la grille de référence.
        expect(html).not.toMatch(/Configuration requise|grille de référence|critere-barre|linear-gradient/);
        expect(html).not.toMatch(/\son[a-z]+=|style="/);   // ni handler ni style inline
    });

    it('F2 · sécurité : le nom d\'un critère (grille importée) est échappé partout', () => {
        const grille = clone(GRILLE); grille.criteres[0].nom = PIEGE;
        const copies = quatreCopies(72, ['I', 'M', 'M', 'M'], ['I', 'M', 'M', 'M']).map(e => { e.criteres[0].critereNom = PIEGE; return e; });
        const html = rendre(copies, { grille });
        expect(html).toContain('&lt;img src=x');
        expect(html).not.toContain('<img');
    });

    it('F3 · QC5 : sans le seuil minimal de réussite, ce qui est sous la maîtrise va sous « Sans repère », replié, avec sa raison', () => {
        const sansSeuil = Object.assign({}, ECHELLE); delete sansSeuil.seuilSuffisance;
        const html = rendre(quatreCopies(72, ['M', 'M', 'M', 'M'], ['I', 'D', 'E', 'M']), { echelle: sansSeuil });
        expect([compteDe(html, 'force'), compteDe(html, 'progression'), compteDe(html, 'defi')]).toEqual([2, 0, 0]);   // « E » et « M » : au seuil de maîtrise ou au-dessus
        expect(html).toMatch(/<details class="os-sans-repere"><summary>Sans repère <span class="os-compte">2<\/span><\/summary>/);
        expect(html).not.toMatch(/<details class="os-sans-repere" open/);
        expect(html).toContain('L’échelle n’a pas ses deux seuils (seuil minimal de réussite et seuil de maîtrise).');
        expect(html).toContain('Rien ici pour l’instant.');
    });

    it('F4 · sans aucune copie : les critères du cours sont listés (grille des productions), une phrase dit pourquoi rien n\'est classé', () => {
        const html = rendre([]);
        expect(html).toContain('Aucun niveau lu pour l’instant : le classement viendra avec la première évaluation.');
        expect(html).toMatch(/<summary>Sans repère <span class="os-compte">4<\/span>/);
        expect(html).toContain('aucune trace');
    });

    it('F5 · en « Par standards » (lecture en mode « cibles ») : « Cible », « Niveau retenu », et le titre des cibles', () => {
        const win = chargerScript('js/profil-forces-defis.js', { echapperHtml: (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;') });
        chargerScript('js/pratiques/objet-suivi.js', {}, win);
        const html = win.ProfilForcesDefis.htmlDeLaLecture({ mode: 'cibles', objets: [
            { id: 'c1', nom: 'Formuler une hypothèse', etat: 'force', raison: null, retenu: { code: 'M', nom: 'Maîtrisé', rang: 3 },
                traces: { copies: 1, observations: 2, conversations: 1 }, derniere: '2026-12-03', niveauSOLO: null, ponderation: 0, horsDepistage: false },
            { id: 'c2', nom: PIEGE, etat: 'sansRepere', raison: 'aucun-niveau', retenu: null,
                traces: { copies: 0, observations: 0, conversations: 0 }, derniere: null, niveauSOLO: null, ponderation: 0, horsDepistage: false }
        ] });
        expect(html).toContain('Forces et défis parmi les cibles');
        expect(html).toContain('<th scope="col">Cible</th><th scope="col">Niveau retenu</th>');
        expect(html).toContain('1 production, 2 observations, 1 conversation');
        expect(html).toContain('Chaque cible est classée par son niveau retenu');
        expect(html).not.toContain('<img');
        // Sans cible du tout : une phrase, pas un tableau vide.
        expect(win.ProfilForcesDefis.htmlDeLaLecture({ mode: 'cibles', objets: [] })).toContain('Elle se remplit quand la pratique du groupe a des cibles');
    });

    it('F6 · le profil appelle le nouvel onglet, et plus rien ne dessine les barres', () => {
        const affichage = sansCommentaires(source('js/profil-etudiant-sections-affichage.js'));
        expect(affichage).toContain('window.ProfilForcesDefis.html(da)');
        expect(affichage).not.toMatch(/_genererBlocForcesDefisSRPNF|_genererBarreCritereSRPNF|_genererBarresSRPNF/);
        expect(sansCommentaires(source('js/profil-etudiant-diagnostics.js'))).not.toMatch(/function _genererBarresSRPNF/);
        expect(source('index.html')).toMatch(/<script src="js\/profil-forces-defis\.js\?v=[0-9a-z]+" type="text\/luciole"><\/script>/);
        // Règle du 16 déc. 2026 : aucun emoji dans l'application, seulement les icônes SVG.
        for (const f of ['js/profil-forces-defis.js', 'js/pratiques/objet-suivi.js']) {
            expect(source(f), f).not.toMatch(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}]/u);
        }
    });
});

/* ===================================================================== B-INT · le formulaire d'intervention */
describe('B-INT · le compte « en défi » du formulaire d\'intervention est celui de l\'objet suivi', () => {
    it('I1 · deux élèves cochés, un seul avec Structure en défi : « 1/2 en défi », case pré-cochée sur un brouillon ; les autres critères restent vides', () => {
        const copies = quatreCopies(72, ['M', 'M', 'M', 'M'], ['I', 'M', 'M', 'I'])
            .concat(quatreCopies(72, ['M', 'M', 'M', 'M'], ['M', 'M', 'M', 'M']).map(e => Object.assign(e, { id: e.id + 'b', etudiantDA: DA2 })));
        const profil = banc(copies);
        const cases = {}; const compteurs = {};
        const checkbox = (nom) => {
            compteurs[nom] = elementDom({ textContent: '' });
            const parent = elementDom(); parent.querySelector = (s) => (s === '.critere-defi-count' ? compteurs[nom] : null);
            cases[nom] = elementDom({ value: nom, checked: false, parentElement: parent });
            return cases[nom];
        };
        const container = elementDom();
        container.querySelectorAll = (s) => (s === '.critere-cible-cb' ? GRILLE.criteres.map(c => checkbox(c.nom)) : []);
        const store = storeBase(); store.test_interventions = [];
        const b = monter(store, {
            modules: [{ chemin: 'js/interventions.js', internes: ['_brouillon'] }],
            globaux: { diagnostiquerForcesChallenges: profil.win.diagnostiquerForcesChallenges,
                obtenirGrilleReferenceDepistage: () => GRILLE, libelleNiveauSOLO: () => '', determinerNiveauRaiPedagogique: () => ({ niveau: 1 }),
                calculerTousLesIndices: () => ({ A: 1, C: 1, P: 0.72 }), calculerProgressionArtefacts: () => null, anonymiserTexteRetroaction: (t) => t },
            elements: { criteresCiblesContainer: container },
            selecteurs: { '#listeEtudiantsIntervention input[type="checkbox"]:checked': [elementDom({ value: DA, checked: true }), elementDom({ value: DA2, checked: true })] }
        });
        b.win.__audit['interventions.js']._brouillon = { id: 'BR' };
        b.win.mettreAJourCriteresCibles('BR');
        profil.restaurerHorloge();
        expect(compteurs['Structure'].textContent).toBe('— 1/2 en défi');
        expect(cases['Structure'].checked).toBe(true);
        expect([compteurs['Rigueur'].textContent, compteurs['Nuance'].textContent]).toEqual(['', '']);
        // Méthode (« Aucun ») est à « I » chez le premier : jamais comptée, jamais proposée (#740).
        expect(compteurs['Méthode'].textContent).toBe('');
        expect(cases['Méthode'].checked).toBe(false);
    });
});
