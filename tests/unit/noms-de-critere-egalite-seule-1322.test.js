/**
 * #1322 (1.300, lot B, 24 déc. 2026) — POUR LE DÉPISTAGE, DEUX NOMS VALENT LE MÊME CRITÈRE QUAND ILS NE DIFFÈRENT QUE
 * PAR LES MAJUSCULES, LES ACCENTS OU LES ESPACES. Décision de Grégoire du 24 déc. 2026, 8 h 48 (supposition SB2 de la
 * consigne, « Oui, dès la 1.300 »). Avant : un nom répondait aussi à un autre quand l'un COMMENÇAIT par l'autre
 * (« Structure » répondait à « Structure du texte », « Français » à « Français écrit »). La règle des noms du suivi
 * (27 nov. 2026, `cleCritere`) ne tenait déjà que l'égalité : les deux lecteurs qui restaient (l'appariement du
 * dépistage, `trouverCritereDepistage`, et le suivi des fondations, `calculerIPB`) la rejoignent.
 *
 * Données fictives ; vrais modules. L'outil de console `RapprochementCriteres.verifier()` garde l'ancienne règle le
 * temps d'une mesure en lecture seule (`mesurerAvecRapprochementParLeDebut`) : il dit ce que ce lot a changé.
 *
 *   cd tests && npx vitest run unit/noms-de-critere-egalite-seule-1322.test.js
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';
import { chargerPredicatsCopie } from './_helpers/predicats-copie.js';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const clone = (x) => JSON.parse(JSON.stringify(x));
const DA = '2000002';

const E0 = { id: 'E0', nom: 'IDME0', seuilMaitrise: 'M', niveaux: [
    { code: 'I', nom: 'Insuffisant', min: 0, max: 64, valeurCalcul: 40 }, { code: 'D', nom: 'En développement', min: 65, max: 74, valeurCalcul: 65 },
    { code: 'M', nom: 'Maîtrisé', min: 75, max: 84, valeurCalcul: 75 }, { code: 'E', nom: 'Étendu', min: 85, max: 100, valeurCalcul: 100 } ] };
// La grille de dépistage nomme « Structure du texte » et « Français » ; les copies, « Structure » et « Français écrit ».
const GRILLE = { id: 'G1', nom: 'Dépistage', criteres: [
    { id: 'c1', nom: 'Structure du texte', ponderation: 30, niveauSOLO: 'multistructurel' },
    { id: 'c2', nom: 'Français', ponderation: 30, niveauSOLO: 'multistructurel' },
    { id: 'c3', nom: 'Nuance', ponderation: 40, niveauSOLO: 'multistructurel' } ] };
const PRODUCTIONS = ['P1', 'P2', 'P3'].map((id, i) => ({ id, titre: 'Travail ' + (i + 1), type: 'travail', ponderation: 25, dateEcheance: '2026-0' + (2 + i) + '-01' }));
function copie(i, noms, codes) {
    return { id: 'E' + i, etudiantDA: DA, productionId: 'P' + i, noteFinale: 70, niveauFinal: 'D', echelleId: 'E0', grilleId: 'G_COPIE',
        ponderationCouverte: 100, verrouillee: true, dateEvaluation: '2026-0' + (1 + i) + '-01T12:00:00.000Z', retroactionFinale: 'Rétroaction.',
        criteres: noms.map((nom, k) => ({ critereId: 'k' + k, critereNom: nom, niveauSelectionne: codes[k], ponderation: 30 })) };
}
const MODULES = ['js/interpretation-config.js', 'js/profil-etudiant-calculs.js', 'js/profil-etudiant-helpers.js'];
const EXPORTS = (() => { const n = new Set(); for (const f of MODULES) for (const m of readFileSync(path.join(RACINE, f), 'utf8').matchAll(/^\s*window\.([A-Za-z_$][\w$]*)\s*=/gm)) n.add(m[1]); return [...n]; })();

function monter(evaluations) {
    const store = { test_evaluationsSauvegardees: clone(evaluations), test_productions: clone(PRODUCTIONS), test_echellesTemplates: [clone(E0)],
        test_grillesTemplates: [clone(GRILLE)], test_groupeEtudiants: [{ da: DA, nom: 'Absent', prenom: 'Boréal' }] };
    const avant = clone(store);
    const db = { getSync: (k, d) => (k in store ? clone(store[k]) : (d !== undefined ? d : null)), setSync: (k, v) => { store[k] = clone(v); }, get: async () => null, set: async () => {} };
    const cle = (k) => (String(k).startsWith('test_') ? k : 'test_' + k);
    const win = { addEventListener() {}, removeEventListener() {}, obtenirTrimestreId: () => 'test', dateLocaleYMD: () => '2026-05-15' };
    const fwd = (nom) => (...a) => win[nom](...a);
    const globaux = { db, cle, obtenirDonneesSelonMode: (k) => { const kb = String(k).replace(/^test_/, ''); return ('test_' + kb) in store ? clone(store['test_' + kb]) : []; },
        obtenirPreference: (n) => (n === 'grilleReferenceDepistage' ? 'G1' : null), definirPreference() {}, echapperHtml: (s) => String(s == null ? '' : s),
        obtenirTypePratiqueActive: () => 'standards', estEtudiantExclu: () => false, filtrerEtudiantsParMode: (a) => a, estModeeLectureSeule: () => false,
        obtenirEtudiantsCoursActif: () => clone(store.test_groupeEtudiants), calculerTousLesIndices: () => ({ A: 100, C: 100, P: 69, M: 100 }),
        resoudreModeleParId: (type, id) => clone((store['test_' + (type === 'echelle' ? 'echellesTemplates' : 'grillesTemplates')] || []).find(m => m.id === id) || null) };
    for (const nom of EXPORTS) if (!(nom in globaux) && !/^[A-Z]/.test(nom) && nom !== 'SEUILS_PAR_DEFAUT') globaux[nom] = fwd(nom);
    chargerPredicatsCopie(win);
    for (const f of MODULES) chargerScript(f, globaux, win);
    return { win, store, avant };
}

const PAR_LE_DEBUT = [1, 2, 3].map((i) => copie(i, ['Structure', 'Français écrit', 'Nuance'], ['D', 'D', 'M']));
const MEMES_NOMS = [1, 2, 3].map((i) => copie(i, ['  STRUCTURE du  texte', 'francais', 'Nuance'], ['D', 'D', 'M']));

describe('#1322 — l\'appariement du dépistage', () => {
    const { win } = monter([]);
    it('un nom qui ne fait que COMMENCER comme un critère de la grille ne lui répond plus, dans aucun sens', () => {
        expect(win.trouverCritereDepistage('Structure', GRILLE)).toBeNull();                 // la grille dit « Structure du texte »
        expect(win.trouverCritereDepistage('Français écrit', GRILLE)).toBeNull();            // la grille dit « Français »
        expect(win.trouverCritereDepistage('Nuances et précision', GRILLE)).toBeNull();
    });
    it('majuscules, accents et espaces mis à part, le même nom répond toujours', () => {
        expect(win.trouverCritereDepistage('  STRUCTURE du  texte', GRILLE).id).toBe('c1');
        expect(win.trouverCritereDepistage('francais', GRILLE).id).toBe('c2');
        expect(win.trouverCritereDepistage('Nuance', GRILLE).id).toBe('c3');
    });
});

describe('#1322 — le suivi des fondations (IPB) et les moyennes par critère', () => {
    it('des copies aux noms presque pareils ne nourrissent plus les critères de la grille : seul « Nuance » est lu', () => {
        const { win, store, avant } = monter(PAR_LE_DEBUT);
        const ipb = win.calculerIPB(DA);
        expect(ipb.series.map((s) => [s.nom, s.serie, s.lectures])).toEqual([['Structure du texte', 0, 0], ['Français', 0, 0], ['Nuance', 0, 3]]);
        expect([ipb.ipb, ipb.critereBloque]).toEqual([0, null]);
        const moyennes = win.calculerMoyennesCriteres(DA);
        expect(moyennes.structuredutexte).toBeNull();
        expect(moyennes.francais).toBeNull();
        expect(moyennes.nuance).toBeCloseTo(0.75, 5);
        expect(store, 'rien n\'est écrit').toEqual(avant);
    });
    it('les mêmes copies, nommées comme la grille à la casse et aux accents près, sont lues comme avant', () => {
        const ipb = monter(MEMES_NOMS).win.calculerIPB(DA);
        expect(ipb.series.map((s) => [s.nom, s.serie, s.lectures])).toEqual([['Structure du texte', 3, 3], ['Français', 3, 3], ['Nuance', 0, 3]]);
        expect([ipb.ipb, ipb.critereBloque]).toEqual([3, 'Structure du texte']);
    });
});

describe('#1322 — l\'ancienne règle ne sert plus qu\'à la mesure', () => {
    it('`mesurerAvecRapprochementParLeDebut` la remet le temps d\'un calcul, puis la retire, même sur une erreur', () => {
        const { win, store, avant } = monter(PAR_LE_DEBUT);
        const ancienne = win.mesurerAvecRapprochementParLeDebut(() => win.calculerIPB(DA));
        expect([ancienne.ipb, ancienne.critereBloque]).toEqual([3, 'Structure du texte']);   // ce que la 1.299 lisait
        expect(win.calculerIPB(DA).ipb).toBe(0);
        expect(() => win.mesurerAvecRapprochementParLeDebut(() => { throw new Error('banc'); })).toThrow('banc');
        expect(win.trouverCritereDepistage('Structure', GRILLE)).toBeNull();
        expect(store, 'rien n\'est écrit').toEqual(avant);
    });
    it('hors de l\'outil de mesure, aucun module ne la rappelle', () => {
        const js = path.join(RACINE, 'js');
        const fichiers = ['profil-etudiant-calculs.js', 'profil-etudiant-helpers.js', 'interventions.js', 'tableau-bord-apercu.js', 'profil-etudiant-sections-affichage.js'];
        fichiers.forEach((f) => {
            const code = readFileSync(path.join(js, f), 'utf8');
            const appels = code.split('mesurerAvecRapprochementParLeDebut(').length - 1;
            expect(appels, f).toBe(f === 'profil-etudiant-calculs.js' ? 1 : 0);   // sa seule définition
        });
        expect(readFileSync(path.join(js, 'rapprochement-criteres-mesure.js'), 'utf8')).toContain('mesurerAvecRapprochementParLeDebut(');
    });
});
