import { describe, it, expect, beforeAll } from 'vitest';
import { chargerCodex } from './_helpers/charger-codex.js';

// 1.318.1, C3 (31 déc. 2026) : le même cours créé séparément sur le Mac et sur l'iPad porte deux identifiants.
// Réunir les deux codex gardait deux cours « Philosophie », deux groupes 1, et la note d'un élève dans un groupe
// où il n'est pas. `_aRelier` dit ce qui se relie ; `_avecLesIdsDIci` met les identifiants d'ici dans l'autre codex.

let C;
beforeAll(() => {
    C = chargerCodex({ ready: true, init: async () => {}, get: async (k, d = null) => d, set: async () => {}, remove: async () => {},
        flush: async () => {}, keys: async () => [], getSync: (k, d = null) => d, setSync: () => {} }).Codex;
});

const codex = (s, { nom = 'Philosophie', sigle = '340-101', da = '9990001', titre = 'Dissertation 1' } = {}) => ({
    cours: [{ id: 'COURS_' + s, nomCours: nom, codeCours: sigle }],
    h2027_groupesCours: [{ id: 'GC_' + s, coursId: 'COURS_' + s, groupeNum: '1' }],
    h2027_productions: [{ id: 'PROD_' + s, coursId: 'COURS_' + s, titre, type: 'travail' }, { id: 'PROD_' + s + '0', coursId: 'COURS_' + s, titre: 'Propre à ' + s, type: 'travail' }],
    h2027_evaluationsSauvegardees: [{ id: 'EVAL_' + s, etudiantDA: da, productionId: 'PROD_' + s, coursId: 'COURS_' + s, groupeCoursId: 'GC_' + s }],
    ['seancesCompletes_gc_GC_' + s]: { a: 1 }
});
const suspects = (a, b) => [{ trimestre: 'h2027', locaux: ['COURS_' + a], externes: ['COURS_' + b] }];
const relier = (ici, labas) => C._aRelier(ici, labas, suspects('m1', 'i1'));

describe('relier le même cours créé sur deux appareils', () => {
    it('cours, groupe, production du même titre et évaluation unique du même élève', () => {
        const r = relier(codex('m1'), codex('i1', { nom: ' PHILOSOPHIE ', titre: 'dissertation  1' }));
        expect(Object.fromEntries(r.ids)).toEqual({ COURS_i1: 'COURS_m1', GC_i1: 'GC_m1', PROD_i1: 'PROD_m1', EVAL_i1: 'EVAL_m1' });
        expect(r.cours).toEqual(['Philosophie']);
    });
    it('les identifiants changent dans les valeurs et dans les clés, jamais dans un identifiant plus long', () => {
        const labas = codex('i1');
        const d = C._avecLesIdsDIci(labas, relier(codex('m1'), labas).ids);
        expect(d.h2027_productions.map((p) => [p.id, p.coursId])).toEqual([['PROD_m1', 'COURS_m1'], ['PROD_i10', 'COURS_m1']]);
        expect(d.seancesCompletes_gc_GC_m1).toEqual({ a: 1 });
        expect(d.h2027_evaluationsSauvegardees[0]).toMatchObject({ id: 'EVAL_m1', productionId: 'PROD_m1', groupeCoursId: 'GC_m1' });
        expect(labas.cours[0].id, 'la source n’est pas touchée').toBe('COURS_i1');
    });
    it('deux élèves différents gardent chacun leur évaluation', () => {
        expect(relier(codex('m1'), codex('i1', { da: '9990002' })).ids.has('EVAL_i1')).toBe(false);
    });
    it('un autre nom, un autre sigle ou un cours sans nom : rien ne se relie', () => {
        expect(relier(codex('m1'), codex('i1', { nom: 'Littérature' }))).toBeNull();
        expect(relier(codex('m1'), codex('i1', { sigle: '340-102' }))).toBeNull();
        expect(relier(codex('m1', { nom: '', sigle: '' }), codex('i1', { nom: '', sigle: '' }))).toBeNull();
    });
    it('un titre porté par deux productions du même côté ne relie rien', () => {
        const ici = codex('m1');
        ici.h2027_productions.push({ id: 'PROD_double', coursId: 'COURS_m1', titre: 'Dissertation 1', type: 'travail' });
        expect(relier(ici, codex('i1')).ids.has('PROD_i1')).toBe(false);
    });
});
