/**
 * #1198 (décision de Grégoire du 8 déc. 2026, 11 h 52) — une échelle qui ne porte que son seuil minimal
 * (« Suffisant à partir de ») et pas de seuil de maîtrise : au-dessus du seuil minimal, la zone de P est
 * `'neutre'` (aucune couleur), comme pour une échelle sans seuil. Sous lui, rien ne change (`'bas'`), et
 * le filtre « P < … » garde le seuil minimal pour borne. Pastille, couleur de la liste et bande de l'Aperçu
 * disent la même chose.
 *
 *   cd tests && npx vitest run unit/seuil-minimal-seul-neutre-1198.test.js
 *
 * Break-test (8 déc. 2026) : avec le `return 'signale'` d'avant dans `zonePerformance`, (a) et (b) sont rouges ;
 * avec la coupe `'signale'` d'avant dans `zonesDeLaBarre`, (c) est rouge.
 */
import { describe, it, expect } from 'vitest';
import { monter, storeBase, echelleAReperes } from './_helpers/bac-suivi.js';

const clone = (x) => JSON.parse(JSON.stringify(x));
const PLAGES = [['I', 0, 49], ['D', 50, 71], ['M', 72, 89], ['E', 90, 100]];

function suivi(echelle) {
    const store = storeBase();
    store.test_echellesTemplates = [clone(echelle)];
    store.test_evaluationsSauvegardees = [{ id: 'C0', etudiantDA: '2000001', productionId: 'P1', noteFinale: 70, verrouillee: true, coursId: 'GC1', groupe: '01', echelleId: echelle.id }];
    const b = monter(store, {
        modules: ['js/contexte-qualification.js', 'js/profil-etudiant-calculs.js', { chemin: 'js/tableau-bord-apercu.js', internes: ['_badgeIndiceSuivi', 'appliquerFiltres', '_filtresActifs', '_tousEtudiantsEnrichis', '_etudiantsPrioritaires'] }],
        globaux: { designerPratiqueActive: () => ({ etat: 'ok', famille: 'standards' }), obtenirTypePratiqueActive: () => 'standards' }
    });
    return { win: b.win, i: b.interne['tableau-bord-apercu.js'] };
}
const seulMinimal = () => { const e = echelleAReperes({ id: 'E_MIN', plages: PLAGES }); delete e.seuilMaitrise; return e; };

describe('#1198 · seuil minimal seul : rien de coloré au-dessus', () => {
    it('(a) la zone : bas sous 50, neutre de 50 à 100', () => {
        const { win } = suivi(seulMinimal());
        const r = win.reperesPerformance();
        expect([r.suffisance, r.maitrise]).toEqual([50, null]);
        expect([49, 50, 71, 95, 100].map((v) => win.zonePerformance(v, r))).toEqual(['bas', 'neutre', 'neutre', 'neutre', 'neutre']);
        expect(win.obtenirCouleurPerformanceSelonEchelle(95, r)).toBe('inherit');
        expect(win.obtenirCouleurPerformanceSelonEchelle(49, r)).toBe('var(--zone-bas-texte)');
    });

    it('(b) la pastille : critique sous le seuil, aucune classe de zone au-dessus', () => {
        const { win, i } = suivi(seulMinimal());
        const r = win.reperesPerformance();
        expect(i._badgeIndiceSuivi('P', 49, null, r)).toContain('prioritaire-indice-critique');
        expect(i._badgeIndiceSuivi('P', 80, null, r)).not.toContain('prioritaire-indice-');
    });

    it('(c) la bande de l\'Aperçu : bas puis neutre, coupée au seuil minimal', () => {
        const { win } = suivi(seulMinimal());
        const r = win.reperesPerformance();
        expect(win.zonesDeLaBarre('P', r).map((z) => [z.de, z.a, z.zone])).toEqual([[0, 0.5, 'bas'], [0.5, 1, 'neutre']]);
    });

    it('(d) le filtre « P < … » garde le seuil minimal pour borne, et le dépistage aussi', () => {
        const { win, i } = suivi(seulMinimal());
        const r = win.reperesPerformance();
        expect(win.borneBassePerformance(r)).toBe(50);
        expect(win.bornesDepistage(r)).toEqual({ bas: 0.5, maitrise: null });
        i._tousEtudiantsEnrichis = [{ da: '1', nom: 'x', P: 49, noteConstructible: true }, { da: '2', nom: 'y', P: 50, noteConstructible: true }];
        i._filtresActifs = ['P'];
        i.appliquerFiltres();
        expect(i._etudiantsPrioritaires.map((e) => e.da)).toEqual(['1']);
    });

    it('(e) avec les deux seuils, rien ne change : le jaune reste entre eux', () => {
        const { win } = suivi(echelleAReperes({ id: 'E_DEUX', plages: PLAGES }));
        const r = win.reperesPerformance();
        expect([50, 71, 72].map((v) => win.zonePerformance(v, r))).toEqual(['signale', 'signale', 'acquis']);
        expect(win.zonesDeLaBarre('P', r)[1].zone).toBe('signale');
    });
});
