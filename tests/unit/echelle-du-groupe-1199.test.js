/**
 * #1199 (10 déc. 2026) — « L'échelle du groupe est celle du cours ». `_echelleDeLaPerformance`
 * (contexte-qualification.js) lisait les copies du COURS actif (`obtenirDonneesSelonMode` filtre par coursId,
 * et `infoCours.id` est l'id du cours, trimestre-v2-orchestre.js) : deux groupes-cours d'un même cours aux
 * échelles différentes donnaient « echelles-divergentes », et tout P retombait à la note de passage.
 * Les copies lues sont maintenant celles des élèves du groupe actif (`obtenirEtudiantsCoursActif`, qui garde
 * le mode « cours », tous groupes fusionnés). Vrais modules : modes.js, contexte-qualification.js.
 *
 *   cd tests && npx vitest run unit/echelle-du-groupe-1199.test.js
 */
import { describe, it, expect } from 'vitest';
import { monter, storeBase, echelleAReperes, clone } from './_helpers/bac-suivi.js';

const E1 = echelleAReperes({ id: 'E_G01' });
const E2 = echelleAReperes({ id: 'E_G02', plages: [['I', 0, 59], ['D', 60, 69], ['M', 70, 84], ['E', 85, 100]] });
const copie = (id, da, echelle, groupe) => ({ id, etudiantDA: da, productionId: 'P_BANC', echelleId: echelle.id,
    noteFinale: 70, verrouillee: true, coursId: 'COURS', groupe });

function banc({ modeCours = false } = {}) {
    const store = storeBase();
    // Un même cours, deux groupes-cours : infoCours.id est l'id du COURS, comme à l'activation réelle.
    store.infoCours = { id: 'COURS', nom: 'Cours banc', groupe: modeCours ? null : '01', _modeCours: modeCours, _groupeCoursId: 'GC1' };
    store.test_groupeEtudiants = store.test_groupeEtudiants.map((e) => Object.assign({}, e, { coursId: 'COURS' }));
    store.test_echellesTemplates = [E1, E2];
    store.test_evaluationsSauvegardees = [
        copie('C1', '2000001', E1, '01'), copie('C2', '2000002', E1, '01'),
        copie('C4', '2000004', E2, '02')
    ];
    const avant = clone(store);
    const b = monter(store, {
        modules: ['js/contexte-qualification.js'],
        globaux: {
            designerPratiqueActive: () => ({ etat: 'ok', famille: 'standards' }),
            obtenirEchelleResolue: (id) => clone([E1, E2].find((e) => e.id === id) || null),
            evaluationEntreDansLaNote: () => true,
            formaterPourcentage: (v) => v + ' %'
        }
    });
    return { b, store, avant };
}

describe('#1199 — l’échelle de la performance est celle des copies du groupe actif', () => {
    it('groupe 01 actif : l’échelle de ses copies, sans divergence avec le groupe 02', () => {
        const { b, store, avant } = banc();
        const r = b.win.reperesPerformance();
        expect(r.raison).toBeNull();
        expect(r.echelle && r.echelle.id).toBe('E_G01');
        expect([r.suffisance, r.maitrise]).toEqual([65, 75]);
        expect(store).toEqual(avant);   // rien n'est écrit
    });
    it('mode « cours » (tous groupes fusionnés) : les deux échelles se voient, la divergence reste dite', () => {
        const { b } = banc({ modeCours: true });
        const r = b.win.reperesPerformance();
        expect(r.echelle).toBeNull();
        expect(r.raison).toBe('echelles-divergentes');
    });
});
