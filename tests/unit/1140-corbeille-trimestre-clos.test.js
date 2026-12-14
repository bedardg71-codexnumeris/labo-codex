import { describe, it, expect } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

// #1140 (14 déc. 2026, décision de Grégoire, 5 h 58) : ouvrir un trimestre CLOS épargne sa corbeille.
// `purgerCorbeilleExpiree` effaçait les copies jetées depuis plus de 30 jours, et leurs annotations,
// à l'ouverture de n'importe quel trimestre, clos compris.

const VIEILLE = new Date(Date.now() - 40 * 24 * 3600 * 1000).toISOString();

function monter(clos) {
    const store = {
        test_corbeilleFichiers: [{ id: 'F1', dateSuppression: VIEILLE }],
        test_annotationsTravaux: [{ fichierId: 'F1', x: 1 }]
    };
    const win = chargerScript('js/travaux-stockage.js', {
        db: {
            getSync: (k, d) => (k in store ? JSON.parse(JSON.stringify(store[k])) : d),
            setSync: (k, v) => { store[k] = v; }, get: async () => null, set: async () => {}, remove: async () => {}
        },
        cle: (k) => 'test_' + k, obtenirDonneesSelonMode: () => [],
        notifications: { info() {}, erreur() {}, succes() {} },
        estTrimestreArchive: () => clos
    });
    return { win, store };
}

describe('#1140 · la corbeille d\'un trimestre clos est épargnée', () => {
    it('trimestre clos : rien n\'est purgé', async () => {
        const { win, store } = monter(true);
        expect(await win.travauxStockage.purgerCorbeilleExpiree()).toBe(0);
        expect(store.test_corbeilleFichiers.map(f => f.id)).toEqual(['F1']);
        expect(store.test_annotationsTravaux.length).toBe(1);
    });
    it('trimestre ouvert : la copie expirée est purgée, comme avant', async () => {
        const { win, store } = monter(false);
        expect(await win.travauxStockage.purgerCorbeilleExpiree()).toBe(1);
        expect(store.test_corbeilleFichiers).toEqual([]);
        expect(store.test_annotationsTravaux).toEqual([]);
    });
});
