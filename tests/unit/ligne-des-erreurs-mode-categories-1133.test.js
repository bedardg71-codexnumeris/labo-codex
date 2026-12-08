/**
 * #1133 (décision de Grégoire du 8 déc. 2026, 11 h 56) — le mode Catégories reste ; son PDF reçoit la ligne
 * « N erreurs sur M mots ». Une évaluation en mode Catégories porte `totalErreurs` (pas `erreurs`) dans
 * `donneesAlgorithmiques` : `construireCriteres` (synthese-retroaction-data.js) ne bâtissait pas `algo`, et le
 * rendu n'avait rien à imprimer. Rien n'est réécrit dans les données : la lecture accepte les deux champs.
 *
 *   cd tests && npx vitest run unit/ligne-des-erreurs-mode-categories-1133.test.js
 *
 * Break-test (8 déc. 2026) : sans le repli sur `totalErreurs`, (a) et (c) sont rouges ; (b) reste vert (témoin).
 */
import { describe, it, expect } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

function dbDepuisStore(store) {
    return {
        get: async (c) => (c in store ? store[c] : null),
        getSync: (c, d) => (c in store ? store[c] : (d !== undefined ? d : null)),
        set: async (c, v) => { store[c] = v; }, setSync: (c, v) => { store[c] = v; }
    };
}
const GRILLE = { id: 'G1', nom: 'Grille fictive', criteres: [{ id: 'CR', nom: 'Unités et chiffres significatifs', type: 'algorithmique', ponderation: 30 }] };

function algoDuPdf(donnees) {
    const ev = {
        id: 'ev-1', etudiantDA: 'A001', grilleId: 'G1', echelleId: '', cartoucheId: '', noteFinale: 50, niveauFinal: 'I',
        criteres: [{ critereId: 'CR', critereNom: 'Unités et chiffres significatifs', niveauSelectionne: 'I', ponderation: 30, retroaction: '' }],
        donneesAlgorithmiques: { CR: donnees }
    };
    const store = { grillesTemplates: [GRILLE], evaluationsSauvegardees: [ev] };
    const win = chargerScript('js/synthese-retroaction-data.js', { db: dbDepuisStore(store), cle: (k) => k, obtenirTrimestreActif: () => ({}) });
    return win.syntheseRetroactionData.construireFeedback(ev, null, null).criteria[0].algo;
}

describe('#1133 · la ligne des erreurs au PDF, en mode Catégories aussi', () => {
    it('(a) mode Catégories (`totalErreurs`, comme les vingt copies de la démo) : la ligne existe', () => {
        const algo = algoDuPdf({ codes: ['1', '4', '1'], mots: 500, totalErreurs: 15, sommePonderee: 15, noteCalculee: 15, pourcentage: 50 });
        expect(algo).not.toBeNull();
        expect([algo.erreurs, algo.mots, algo.noteCalculee, algo.pourcentage, algo.ponderation]).toEqual([15, 500, 15, 50, 30]);
    });

    it('(b) TÉMOIN, mode simple (`erreurs`) : la ligne d’hier, inchangée', () => {
        const algo = algoDuPdf({ erreurs: 7, mots: 400, noteCalculee: 20.25, pourcentage: 67.5 });
        expect([algo.erreurs, algo.mots]).toEqual([7, 400]);
    });

    it('(c) si les deux champs sont là, `erreurs` l’emporte ; un zéro en Catégories reste une ligne', () => {
        expect(algoDuPdf({ erreurs: 3, totalErreurs: 9, mots: 100 }).erreurs).toBe(3);
        expect(algoDuPdf({ totalErreurs: 0, mots: 100, noteCalculee: 30, pourcentage: 100 }).erreurs).toBe(0);
    });

    it('(d) sans nombre de mots, pas de ligne (comme hier)', () => {
        expect(algoDuPdf({ totalErreurs: 4 })).toBeNull();
    });
});
