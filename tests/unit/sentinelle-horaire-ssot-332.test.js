import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

// #332 — obtenirSeancesHoraire : la SSOT `groupesCours[].horaireId` fait foi.
//
// Bug d'origine (constat 2, 10 juin 2026) : la fonction lisait d'abord la
// COPIE `groupeCoursActif.horaireId` (pointeur dénormalisé) et la SSOT
// seulement en fallback. Toute désync copie/SSOT servait silencieusement le
// mauvais horaire — cas réel : cache seancesCompletes du GC 00008 régénéré
// « Lun-Jeu » malgré l'intention Mar-Jeu. Ces tests reproduisent la désync et
// verrouillent la priorité inversée (cf. feedback-fix-perdu-refactoring-
// extraction : tout fix défensif critique doit être verrouillé par test).

const SEANCES_COPIE = [{ jour: 'lundi' }, { jour: 'jeudi' }];   // l'horaire périmé
const SEANCES_SSOT = [{ jour: 'mardi' }, { jour: 'jeudi' }];    // l'horaire voulu

let store;
const db = {
    getSync: (k, def) => (k in store ? store[k] : (def !== undefined ? def : null)),
    setSync: (k, v) => { store[k] = v; }
};
const cle = (k) => 't1_' + k;

const win = chargerScript('js/horaire.js', { db, cle });

beforeEach(() => {
    store = {
        t1_horaires: [
            { id: 'H_COPIE', seances: SEANCES_COPIE },
            { id: 'H_SSOT', seances: SEANCES_SSOT }
        ]
    };
});

describe('#332 · obtenirSeancesHoraire — priorité SSOT sur la copie pointeur', () => {

    it('désync copie/SSOT → la SSOT gagne (le bug du GC 00008)', () => {
        store['groupeCoursActif'] = { id: 'GC1', horaireId: 'H_COPIE' };   // copie périmée
        store['t1_groupesCours'] = [{ id: 'GC1', horaireId: 'H_SSOT' }];  // SSOT à jour
        expect(win.obtenirSeancesHoraire('C1')).toEqual(SEANCES_SSOT);
    });

    it('copie et SSOT alignées → comportement inchangé', () => {
        store['groupeCoursActif'] = { id: 'GC1', horaireId: 'H_SSOT' };
        store['t1_groupesCours'] = [{ id: 'GC1', horaireId: 'H_SSOT' }];
        expect(win.obtenirSeancesHoraire('C1')).toEqual(SEANCES_SSOT);
    });

    it('GC introuvable dans la SSOT → la copie sert de dernier recours', () => {
        store['groupeCoursActif'] = { id: 'GC_FANTOME', horaireId: 'H_COPIE' };
        store['t1_groupesCours'] = [{ id: 'GC1', horaireId: 'H_SSOT' }];
        expect(win.obtenirSeancesHoraire('C1')).toEqual(SEANCES_COPIE);
    });

    it('SSOT dit « pas d\'horaire » → la copie ne la contredit pas (chaîne de fallback)', () => {
        store['groupeCoursActif'] = { id: 'GC1', horaireId: 'H_COPIE' };
        store['t1_groupesCours'] = [{ id: 'GC1' }];                       // sans horaireId
        store['t1_seancesHoraire'] = [{ jour: 'vendredi' }];              // fallback 4
        expect(win.obtenirSeancesHoraire('C1')).toEqual([{ jour: 'vendredi' }]);
    });

    it('sans groupe-cours actif → chaîne de fallback historique intacte', () => {
        store['t1_horaireHebdo'] = [{ jour: 'mercredi' }];                // fallback 3
        expect(win.obtenirSeancesHoraire('C1')).toEqual([{ jour: 'mercredi' }]);
    });

});

// 2 janv. 2027 (constat de Grégoire) : `seancesHoraire_<coursId>` ne porte pas de trimestre. Un trimestre neuf sans horaire
// resservait celui d'un trimestre passé. Il ne vaut plus que pour un trimestre d'avant 2027.
describe('un trimestre sans horaire ne reprend pas celui d’un trimestre passé', () => {
    const VIEUX = [{ jour: 'lundi' }, { jour: 'mardi' }, { jour: 'jeudi' }];
    const actif = (t) => { win.obtenirTrimestreActif = () => t; };
    beforeEach(() => { store = { seancesHoraire_C1: VIEUX }; });
    afterEach(() => { delete win.obtenirTrimestreActif; });

    it('2027, sans groupe puis avec un groupe sans horaire → aucune séance, et rien n’est effacé', () => {
        actif({ id: 'h2027', annee: '2027' });
        expect(win.obtenirSeancesHoraire('C1')).toEqual([]);
        store.groupeCoursActif = { id: 'GC1' };
        store.t1_groupesCours = [{ id: 'GC1' }];
        expect(win.obtenirSeancesHoraire('C1')).toEqual([]);
        expect(store.seancesHoraire_C1).toEqual(VIEUX);
    });

    it('2027 → l’horaire du trimestre même continue de servir', () => {
        actif({ id: 'h2027', annee: 2027 });
        store.t1_horaireHebdo = [{ jour: 'vendredi' }];
        expect(win.obtenirSeancesHoraire('C1')).toEqual([{ jour: 'vendredi' }]);
    });

    it('un trimestre d’avant 2027, ou aucun trimestre actif → inchangé', () => {
        for (const t of [{ id: 'h2026', annee: '2026' }, { id: 'a2025', annee: 2025 }, null]) {
            actif(t);
            expect(win.obtenirSeancesHoraire('C1')).toEqual(VIEUX);
        }
    });
});
