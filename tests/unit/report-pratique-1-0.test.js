import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// 1.318.1 (C1) : en 1.0, « Activer cette pratique » n'écrivait que `modalitesEvaluation.pratique`. La purge de ce miroir
// effaçait le seul endroit où le choix était écrit : le groupe perdait sa pratique, et les notes tombaient.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SOURCE = readFileSync(path.join(racine, 'js/pratiques/modalites-evaluation.js'), 'utf8');

function purger(base) {
    const etat = JSON.parse(JSON.stringify(base));
    const window = { enumererTrimestres: () => [{ id: 'h31' }] };
    const db = {
        getSync: (k, d = null) => (k in etat ? JSON.parse(JSON.stringify(etat[k])) : d),
        setSync: (k, v) => { etat[k] = JSON.parse(JSON.stringify(v)); }
    };
    new Function('window', 'db', 'cle', 'console', SOURCE)(window, db, (k) => 'h31_' + k, console);
    window.modalitesEvaluation.purgerLegacy();
    return etat;
}
const PRATIQUES = [{ id: 'PR_A', type: 'standards' }, { id: 'PR_B', type: 'sommative' }];
const base = (m, groupes, plus) => Object.assign({ h31_modalitesEvaluation: m, h31_groupesCours: groupes, h31_pratiquesConfigurables: PRATIQUES }, plus);
const siennes = (etat) => etat.h31_groupesCours.map((g) => g.pratiqueId || null);

describe('le choix de pratique d\'un codex de la 1.0 est reporté sur ses groupes', () => {
    it('aucun groupe n\'a de pratique : celle des modalités leur revient, puis le miroir est effacé', () => {
        const etat = purger(base({ pratique: 'PR_A', pratiqueId: 'PR_B' }, [{ id: 'G1', pratiqueId: null }, { id: 'G2' }],
            { groupeCoursActif: { id: 'G1', trimestreId: 'h31', pratiqueId: null } }));
        expect(siennes(etat)).toEqual(['PR_A', 'PR_A']);
        expect(etat.groupeCoursActif.pratiqueId).toBe('PR_A');
        expect(etat.h31_modalitesEvaluation).toEqual({});
    });
    it('la bibliothèque encore commune à tous les trimestres sert aussi', () => {
        const etat = purger({ h31_modalitesEvaluation: { pratique: 'PR_B' }, h31_groupesCours: [{ id: 'G1' }], pratiquesConfigurables: PRATIQUES });
        expect(siennes(etat)).toEqual(['PR_B']);
    });
    it('un groupe a déjà sa pratique : les groupes font foi, rien n\'est reporté', () => {
        expect(siennes(purger(base({ pratique: 'PR_A' }, [{ id: 'G1', pratiqueId: 'PR_B' }, { id: 'G2', pratiqueId: null }])))).toEqual(['PR_B', null]);
    });
    it('une pratique introuvable ou un simple type ne donne rien à deviner', () => {
        expect(siennes(purger(base({ pratique: 'pan-standards', pratiqueId: 'PARTIE' }, [{ id: 'G1', pratiqueId: null }])))).toEqual([null]);
    });
});
