/**
 * L'INDICE DE PERSISTANCE DU BLOCAGE (IPB) SE LIT PAR CRITÈRE — décision de Grégoire du 16 déc. 2026 (« règle C »).
 *
 * Avant : une moyenne pondérée des critères de fondation par artefact, comparée au seuil de défi. Maintenant : pour chaque
 * critère de fondation, la série des artefacts consécutifs les plus récents où CE critère n'est pas maîtrisé (niveau sous
 * le seuil de maîtrise de l'échelle de la copie) ; l'IPB est la plus longue série et nomme son critère.
 * Rapport : plans de travail/RAPPORT-2026-12-16-ipb-par-critere.md.
 *
 *   cd tests && npx vitest run unit/sentinelle-ipb-par-critere-2026-12-16.test.js
 *
 * Break-tests (16 déc. 2026), chacun remis ensuite :
 *   BT1 `if (dites[i].maitrise) break;` retiré de `serieDuCritereIPB`            → A2, A4, B1 à B5, B7, C1 rouges
 *   BT2 `.filter(Boolean)` retiré de `serieDuCritereIPB` (un silence rompt)       → A1, A4, B4, B6 rouges
 *   BT3 tri des séries sans `(b.ponderation - a.ponderation)`                     → B2 rouge
 *   BT4 `rang >= lue.rangMaitrise` devenu `rang > lue.rangMaitrise`               → B1 à B5, B7, C1 rouges
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';
import { chargerPredicatsCopie } from './_helpers/predicats-copie.js';   // lot A (16 sept. 2026) : les deux prédicats réels du registre

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const clone = (x) => JSON.parse(JSON.stringify(x));
const r3 = (x) => Math.round(x * 1000) / 1000;
const DA = '2000002';

const E0 = { id: 'E0', nom: 'IDME0', seuilMaitrise: 'M', niveaux: [
    { code: 'I', nom: 'Insuffisant', min: 0, max: 64, valeurCalcul: 40 }, { code: 'D', nom: 'En développement', min: 65, max: 74, valeurCalcul: 65 },
    { code: 'M', nom: 'Maîtrisé', min: 75, max: 84, valeurCalcul: 75 }, { code: 'E', nom: 'Étendu', min: 85, max: 100, valeurCalcul: 100 } ] };
const GRILLE = { id: 'G1', nom: 'Dépistage', criteres: [
    { id: 'c1', nom: 'Structure', ponderation: 30, niveauSOLO: 'multistructurel' },
    { id: 'c2', nom: 'Rigueur', ponderation: 30, niveauSOLO: 'multistructurel' },
    { id: 'c3', nom: 'Nuance', ponderation: 40, niveauSOLO: 'multistructurel' } ] };
const PRODUCTIONS = ['P1', 'P2', 'P3', 'P4'].map((id, i) => ({ id, titre: 'Travail ' + (i + 1), type: 'travail', ponderation: 25, dateEcheance: '2026-0' + (2 + i) + '-01' }));
function ev(id, prodId, note, niveau, codes, date, extra) {
    return Object.assign({ id, etudiantDA: DA, productionId: prodId, noteFinale: note, niveauFinal: niveau, echelleId: 'E0', grilleId: 'G1',
        ponderationCouverte: 100, verrouillee: true, dateEvaluation: date, retroactionFinale: 'Rétroaction.',
        criteres: ['Structure', 'Rigueur', 'Nuance'].map((nom, i) => ({ critereId: 'c' + (i + 1), critereNom: nom, niveauSelectionne: codes[i], ponderation: GRILLE.criteres[i].ponderation })) }, extra || {});
}
const MODULES = ['js/interpretation-config.js', 'js/profil-etudiant-calculs.js', 'js/profil-etudiant-helpers.js', 'js/profil-etudiant-sections-affichage.js'];
const EXPORTS = (() => { const n = new Set(); for (const f of MODULES) for (const m of readFileSync(path.join(RACINE, f), 'utf8').matchAll(/^\s*window\.([A-Za-z_$][\w$]*)\s*=/gm)) n.add(m[1]); return [...n]; })();

function monter(evaluations, { grille = GRILLE, echelles = [E0], fenetre = null } = {}) {
    const store = { test_evaluationsSauvegardees: clone(evaluations), test_productions: clone(PRODUCTIONS), test_echellesTemplates: clone(echelles), test_grillesTemplates: [clone(grille)],
        test_groupeEtudiants: [{ da: DA, nom: 'Absent', prenom: 'Boréal' }] };
    const db = { getSync: (k, d) => (k in store ? clone(store[k]) : (d !== undefined ? d : null)), setSync: (k, v) => { store[k] = clone(v); }, get: async () => null, set: async () => {} };
    const cle = (k) => (String(k).startsWith('test_') ? k : 'test_' + k);
    const win = { addEventListener() {}, removeEventListener() {}, obtenirTrimestreId: () => 'test', dateLocaleYMD: () => '2026-05-15' };
    const fwd = (nom) => (...a) => win[nom](...a);
    const globaux = { db, cle, obtenirDonneesSelonMode: (k) => { const kb = String(k).replace(/^test_/, ''); return ('test_' + kb) in store ? clone(store['test_' + kb]) : []; },
        obtenirPreference: (n) => (n === 'grilleReferenceDepistage' ? 'G1' : null), definirPreference() {}, echapperHtml: (s) => String(s == null ? '' : s),
        obtenirTypePratiqueActive: () => 'sommative', estEtudiantExclu: () => false, filtrerEtudiantsParMode: (a) => a, estModeeLectureSeule: () => false,
        obtenirEtudiantsCoursActif: () => clone(store.test_groupeEtudiants), calculerTousLesIndices: () => ({ A: 100, C: 100, P: 69, M: 100 }),
        resoudreModeleParId: (type, id) => clone((store['test_' + (type === 'echelle' ? 'echellesTemplates' : 'grillesTemplates')] || []).find(m => m.id === id) || null) };
    for (const nom of EXPORTS) if (!(nom in globaux) && !/^[A-Z]/.test(nom) && nom !== 'SEUILS_PAR_DEFAUT') globaux[nom] = fwd(nom);
    chargerPredicatsCopie(win);
    chargerScript('js/interpretation-config.js', globaux, win);
    chargerScript('js/profil-etudiant-calculs.js', globaux, win);
    chargerScript('js/profil-etudiant-helpers.js', globaux, win);
    chargerScript('js/profil-etudiant-sections-affichage.js', globaux, win);
    return win;
}

const quatre = (codes) => codes.map((c, i) => ev('E' + (i + 1), 'P' + (i + 1), 70, 'D', c, '2026-0' + (2 + i) + '-01T12:00:00.000Z'));

describe('A · la série d\'un critère (pure)', () => {
    const { serieDuCritereIPB } = monter([]);
    const L = (rang, maitrise) => ({ rang, maitrise });
    it('A1 aucune lecture : série 0, →', () => {
        expect(serieDuCritereIPB([])).toEqual({ serie: 0, direction: '→', lectures: 0 });
        expect(serieDuCritereIPB([null, null])).toEqual({ serie: 0, direction: '→', lectures: 0 });
    });
    it('A2 la série part de la copie la plus récente et s\'arrête à la première maîtrise', () => {
        expect(serieDuCritereIPB([L(1, false), L(1, false), L(2, true), L(0, false)]).serie).toBe(2);
        expect(serieDuCritereIPB([L(2, true), L(0, false), L(0, false)]).serie).toBe(0);
    });
    it('A3 la direction compare les deux lectures les plus récentes : le niveau monte, descend ou reste', () => {
        expect(serieDuCritereIPB([L(1, false), L(0, false)]).direction).toBe('↗');
        expect(serieDuCritereIPB([L(0, false), L(1, false)]).direction).toBe('↘');
        expect(serieDuCritereIPB([L(1, false), L(1, false)]).direction).toBe('→');
        expect(serieDuCritereIPB([L(1, false)]).direction).toBe('→');
    });
    it('A4 une copie qui ne dit rien du critère ne compte pas et ne rompt pas la série', () => {
        expect(serieDuCritereIPB([L(1, false), null, L(1, false), L(2, true)])).toEqual({ serie: 2, direction: '→', lectures: 3 });
    });
});

describe('B · calculerIPB, par critère', () => {
    it('B1 Nuance « D » sur les trois dernières copies, le reste maîtrisé : IPB 3, Nuance nommé (une moyenne l\'aurait masqué)', () => {
        const ipb = monter(quatre([['M', 'M', 'I'], ['M', 'E', 'D'], ['E', 'M', 'D'], ['M', 'M', 'D']])).calculerIPB(DA);
        expect([ipb.ipb, ipb.direction, ipb.critereBloque]).toEqual([3, '→', 'Nuance']);
        expect(ipb.criteresNonMaitrises).toEqual(['Nuance']);
        expect(ipb.series.map(s => [s.nom, s.serie])).toEqual([['Structure', 0], ['Rigueur', 0], ['Nuance', 3]]);
        expect([ipb.fenetre, ipb.nbArtefacts, ipb.nbCopiesLues]).toEqual([3, 3, 4]);
    });
    it('B2 à série égale, le critère le plus pondéré est nommé ; puis l\'ordre de la grille', () => {
        const ipb = monter(quatre([['M', 'M', 'M'], ['D', 'M', 'D'], ['D', 'M', 'D'], ['D', 'D', 'D']])).calculerIPB(DA);
        expect([ipb.ipb, ipb.critereBloque]).toEqual([3, 'Nuance']);                       // Nuance 40 devant Structure 30
        expect(ipb.criteresNonMaitrises).toEqual(['Nuance', 'Structure', 'Rigueur']);       // 3, 3, puis Rigueur (série 1)
        const egaux = monter(quatre([['M', 'M', 'M'], ['D', 'D', 'M'], ['D', 'D', 'M'], ['D', 'D', 'M']])).calculerIPB(DA);
        expect(egaux.critereBloque).toBe('Structure');                                      // 30 et 30 : l'ordre de la grille
    });
    it('B3 le critère faible change à chaque copie : aucune série ne dépasse 1', () => {
        const ipb = monter(quatre([['M', 'M', 'M'], ['D', 'M', 'M'], ['M', 'D', 'M'], ['M', 'M', 'D']])).calculerIPB(DA);
        expect([ipb.ipb, ipb.critereBloque, ipb.direction]).toEqual([1, 'Nuance', '↘']);
    });
    it('B4 un critère absent d\'une copie : elle ne rompt pas sa série', () => {
        const evals = quatre([['M', 'M', 'M'], ['M', 'M', 'D'], ['M', 'M', 'D'], ['M', 'M', 'D']]);
        evals[2].criteres = evals[2].criteres.filter(c => c.critereNom !== 'Nuance');
        const ipb = monter(evals).calculerIPB(DA);
        expect(ipb.series.find(s => s.nom === 'Nuance')).toMatchObject({ serie: 2, lectures: 2 });
        expect(ipb.ipb).toBe(2);
    });
    it('B5 le niveau au seuil de maîtrise est maîtrisé ; tout maîtrisé : IPB 0, aucun critère nommé, →', () => {
        const ipb = monter(quatre([['D', 'D', 'D'], ['M', 'M', 'M'], ['M', 'M', 'M'], ['M', 'E', 'M']])).calculerIPB(DA);
        expect(ipb).toMatchObject({ ipb: 0, direction: '→', critereBloque: null, criteresNonMaitrises: [] });
    });
    it('B6 une échelle sans seuil de maîtrise ne dit rien : aucune lecture, IPB 0', () => {
        const sans = clone(E0); delete sans.seuilMaitrise;
        const ipb = monter(quatre([['I', 'I', 'I'], ['I', 'I', 'I'], ['I', 'I', 'I'], ['I', 'I', 'I']]), { echelles: [sans] }).calculerIPB(DA);
        expect(ipb.ipb).toBe(0);
        expect(ipb.series.every(s => s.lectures === 0 && s.dernierNiveau === null)).toBe(true);
    });
    it('B7 le niveau inscrit prime sur les points, comme dans « Forces et défis »', () => {
        const evals = quatre([['M', 'M', 'M'], ['M', 'M', 'M'], ['M', 'M', 'M'], ['D', 'M', 'M']]);
        evals[3].criteres[0].points = 29;   // 29/30 en points, mais « D » inscrit
        expect(monter(evals).calculerIPB(DA)).toMatchObject({ ipb: 1, critereBloque: 'Structure' });
    });
});

describe('C · le diagnostic du suivi et ce qui est retiré', () => {
    it('C1 le suivi rend le critère nommé, plus de score ni de seuil', () => {
        const s = monter(quatre([['M', 'M', 'I'], ['M', 'E', 'D'], ['E', 'M', 'D'], ['M', 'M', 'D']])).diagnostiquerSuiviApprentissage(DA);
        expect(s).toMatchObject({ ipb: 3, direction: '→', diagnostic: 'Difficulté persistante', critereBloque: 'Nuance', criteresNonMaitrises: ['Nuance'], nbArtefacts: 3 });
        for (const parti of ['scoreActuel', 'scoresParArtefact', 'historiqueComplet', 'seuil', 'criteresEnDefi']) expect(parti in s, parti).toBe(false);
    });
    it('C2 les anciens calculs par moyenne sont partis du code', () => {
        const calc = readFileSync(path.join(RACINE, 'js/profil-etudiant-calculs.js'), 'utf8');
        expect(calc).not.toMatch(/function _calculerScoreMultiArtefactIPB|function _construireHistoriqueIPB|function _determinerDirectionScoreIPB|function _identifierCriteresEnDefiIPB/);
        const tdb = readFileSync(path.join(RACINE, 'js/tableau-bord-apercu.js'), 'utf8');
        expect(tdb).not.toMatch(/scoresParArtefact|scoreMulti|scoreActuel/);
    });
});
