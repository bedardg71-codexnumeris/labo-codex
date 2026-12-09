/**
 * #1170 (Grégoire, 8 déc. 2026, 11 h 57, « Oui ») — « CHANGER DE COURS » dans Cadre › Groupe d'étudiant·es.
 *
 * Aucun geste ne déplaçait un·e élève d'un cours à l'autre (#872 B, #887). Le geste écrit le `coursId` des fiches
 * cochées, et rien d'autre, par le témoin commun, après une confirmation « N élèves passent de <A> à <B> ».
 * Garde d'arrêt de la consigne : un·e élève qui a déjà des évaluations ou des présences garde son cours.
 * Un DA par trimestre : la fiche change de cours, jamais ne se double.
 *
 * Mesure : les fonctions RÉELLES du module (`planChangerDeCoursV2`, `changerDeCoursV2`) sur un faux document.
 *   cd tests && npx vitest run unit/changer-de-cours-1170.test.js
 *
 * Break-tests (8 déc. 2026) : retirer la garde des traces rend (b) et (d) rouges ; écrire la fiche entière du
 * cours visé (au lieu du seul `coursId`) ou toutes les fiches rend (a) rouge ; sans `confirm` respecté, (c) rouge.
 */
import { describe, it, expect } from 'vitest';
import { monter, storeBase, elementDom } from './_helpers/bac-suivi.js';

const MODULE = [{ chemin: 'js/trimestre-v2-etudiants.js', internes: [] }];
const COURS = [
    { id: 'GC1', codeCours: '601-101', nomCours: 'Écriture et littérature' },
    { id: 'GC2', codeCours: '601-102', nomCours: 'Littérature et imaginaire' }
];
const store2 = () => Object.assign(storeBase(), { cours: JSON.parse(JSON.stringify(COURS)) });
const cases = (das) => das.map(da => elementDom({ dataset: { da }, checked: true }));
function banc(store, das, cible, opts = {}) {
    const b = monter(store, Object.assign({ modules: MODULE, selecteurs: { '#v2-listeEtudiants .v2-case-etudiant:checked': cases(das) } }, opts));
    b.elements['v2-coursCibleChangement'] = elementDom({ value: cible });
    return b;
}

describe('#1170 · Changer de cours', () => {
    it('(a) les fiches cochées passent au cours choisi ; seul `coursId` change ; la phrase dit combien, de quel cours à quel autre', async () => {
        const store = store2();
        const avant = JSON.parse(JSON.stringify(store.test_groupeEtudiants));
        const b = banc(store, ['2000001', '2000002'], 'GC2');
        await b.win.changerDeCoursV2();
        expect(b.confirmations).toEqual(['2 élèves passent de 601-101 Écriture et littérature à 601-102 Littérature et imaginaire.']);
        const apres = store.test_groupeEtudiants;
        expect(apres).toHaveLength(4);   // un DA par trimestre : rien ne se double
        expect(apres.map(e => e.coursId)).toEqual(['GC2', 'GC2', 'GC1', 'GC2']);
        apres.forEach((e, i) => expect({ ...e, coursId: avant[i].coursId }).toEqual(avant[i]));
        expect(b.notifs.at(-1)).toMatchObject({ type: 'succes', t: '2 élèves passent de 601-101 Écriture et littérature à 601-102 Littérature et imaginaire.' });
    });

    it('(b) garde d\'arrêt : un·e élève avec une évaluation ou une présence garde son cours, et la question le dit', async () => {
        const store = store2();
        store.test_evaluationsSauvegardees = [{ id: 'E1', etudiantDA: '2000001', productionId: 'P1' }];
        store.test_presences = [{ date: '2026-09-01', da: '2000002', coursId: 'GC1' }];
        const b = banc(store, ['2000001', '2000002', '2000003'], 'GC2');
        await b.win.changerDeCoursV2();
        expect(b.confirmations[0]).toBe('1 élève passe de 601-101 Écriture et littérature à 601-102 Littérature et imaginaire.\n\n'
            + '2 élèves coché·es gardent leur cours : des évaluations ou des présences sont déjà inscrites à leur nom.');
        expect(store.test_groupeEtudiants.map(e => e.coursId)).toEqual(['GC1', 'GC1', 'GC2', 'GC2']);
        expect(store.test_evaluationsSauvegardees).toEqual([{ id: 'E1', etudiantDA: '2000001', productionId: 'P1' }]);
        expect(store.test_presences).toEqual([{ date: '2026-09-01', da: '2000002', coursId: 'GC1' }]);
    });

    it('(c) rien ne bouge sans le geste confirmé', async () => {
        const store = store2();
        const avant = JSON.stringify(store.test_groupeEtudiants);
        const b = banc(store, ['2000001'], 'GC2', { confirmer: false });
        await b.win.changerDeCoursV2();
        expect(b.confirmations).toHaveLength(1);
        expect(JSON.stringify(store.test_groupeEtudiants)).toBe(avant);
    });

    it('(d) le plan, pur : déjà là, avec traces, à déplacer, et les cours de départ', () => {
        const b = banc(store2(), [], 'GC2');
        const plan = b.win.planChangerDeCoursV2(
            [{ da: '1', coursId: 'GC1' }, { da: '2', coursId: 'GC2' }, { da: '3', coursId: '' }, { da: '4', coursId: 'GC1' }, { da: '5', coursId: 'GC1' }],
            ['1', '2', '3', '4'], 'GC2', [{ etudiantDA: '4' }], [{ da: '9' }]);
        expect(plan).toEqual({ aDeplacer: ['1', '3'], dejaLa: ['2'], avecTraces: ['4'], depuis: [{ coursId: 'GC1', n: 1 }, { coursId: '', n: 1 }] });
    });

    it('(e) sans case cochée ou sans cours d\'arrivée offert, rien n\'est écrit', async () => {
        const store = store2();
        const avant = JSON.stringify(store.test_groupeEtudiants);
        const b1 = banc(store, [], 'GC2');
        await b1.win.changerDeCoursV2();
        const b2 = banc(store, ['2000001'], 'INCONNU');
        await b2.win.changerDeCoursV2();
        expect(JSON.stringify(store.test_groupeEtudiants)).toBe(avant);
        expect(b1.confirmations.concat(b2.confirmations)).toEqual([]);
    });
});
