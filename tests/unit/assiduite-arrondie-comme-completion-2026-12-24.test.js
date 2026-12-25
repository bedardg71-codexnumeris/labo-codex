import { describe, it, expect } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

// L'ASSIDUITÉ S'ARRONDIT COMME LA COMPLÉTION (décision de Grégoire, 23 déc. 2026, revue des calculs, point 2).
// 23 périodes sur 40 valent 57,5 % ; la virgule flottante rend 57,49999999999999 et `Math.round` seul donnait 57,
// là où la complétion (`arrondirIndiceSurCent`, portfolio.js) donne 58 pour la même fraction.
// BREAK-TEST : remettre `Math.round(A * 100)` dans `calculerTousLesIndices` (js/indices.js) rend le premier essai rouge.

const DA = '2000001';
const { arrondirNoteAuDixieme } = chargerScript('js/note-pourcentage.js');
const { arrondirIndiceSurCent } = chargerScript('js/portfolio.js', { db: { getSync: (k, d) => d, setSync: () => {} }, cle: (k) => k });

function assiduiteLue(fraction) {
    const win = chargerScript('js/indices.js', {
        db: { getSync: (k, d) => d, setSync: () => {} }, cle: (k) => k, arrondirNoteAuDixieme,
        obtenirTypePratiqueActive: () => 'sommative', obtenirDonneesSelonMode: () => []
    });
    const indices = win.calculerTousLesIndices(DA,
        { sommatif: { [DA]: { indice: fraction, nombreSeances: 20, periodesOffertes: 40 } } },
        { [DA]: { actuel: { C: 58, P: 70 } } });
    return indices.A;
}

describe('revue des calculs, point 2 · l\'assiduité s\'arrondit comme la complétion', () => {
    it('23 périodes sur 40 : 58, comme la complétion (avant : 57)', () => {
        expect(23 / 40 * 100).not.toBe(57.5);   // le bruit qui faisait tomber la demie
        expect(assiduiteLue(23 / 40)).toBe(58);
        expect(arrondirIndiceSurCent(23 / 40)).toBe(58);
    });

    it('PARITÉ : pour chaque fraction n/40 et n/45, l\'assiduité rend l\'entier de la complétion', () => {
        for (const offertes of [40, 45, 60]) {
            for (let n = 0; n <= offertes; n++) {
                expect(assiduiteLue(n / offertes), n + '/' + offertes).toBe(arrondirIndiceSurCent(n / offertes));
            }
        }
    });

    it('ce qui ne change pas : 57,4 % reste 57 ; une assiduité inconnue reste `null`', () => {
        expect(assiduiteLue(0.574)).toBe(57);
        expect(assiduiteLue(null)).toBeNull();
    });
});
