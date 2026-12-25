// =======================================================================
// #1299 — « RECEVOIR LES PRODUCTIONS », NOUS FAISONS, ÉTAPE 6 : LES NIVEAUX D'UNE AUTRE COPIE NE FONT PAS L'ÉTAPE
// =======================================================================
// Mesuré au banc (nous-faisons-recevoir-2026-11-19.spec.js, Chromium, 820 × 1180), une fois sur trois : à l'entrée du
// mode Évaluer, les menus ET l'évaluation vivante portent un instant « S, S, S, S » (la copie précédente), sous le DA et
// la production du fichier ouvert ; la garde `tenu` (trois passages, ≈ 360 ms) les prenait pour des niveaux choisis.
// Environ 800 ms plus tard, les menus sont vides.
// Correctif (js/parcours-recevoir.js, `tenu`) : trois passages suffisent après un état non rempli vu depuis l'entrée dans
// l'étape ; un état complet dès l'entrée (une évaluation rouverte) doit tenir PASSAGES_SANS_VIDE passages (≈ 1,4 s).
// Ce banc juge la garde seule, extraite du fichier tel qu'il est chargé. Témoin : la règle retirée, le cas mesuré
// (« S » pendant 7 passages, puis vide) refait avancer l'étape.

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SOURCE = readFileSync(path.join(racine, 'js/parcours-recevoir.js'), 'utf8');

function charger(muter) {
    const debut = SOURCE.indexOf('    function tenu(condition, horloge) {');
    const fin = SOURCE.indexOf('var PASSAGES_SANS_VIDE = 12;');
    if (debut === -1 || fin === -1) throw new Error('garde introuvable dans js/parcours-recevoir.js');
    const brut = SOURCE.slice(debut, fin) + 'var PASSAGES_SANS_VIDE = 12; var PASSAGE_MS = 60;';
    const code = muter ? muter(brut) : brut;
    if (muter && code === brut) throw new Error('Témoin inerte');
    return new Function(code + '\nreturn tenu;')();
}

/**
 * Joue une suite d'états (vrai : tout est rempli ; null : l'écran de l'évaluation n'est pas là) passage par passage, un
 * tous les `pas` ms (120 : la sonde) ; rend le premier passage où l'étape avance.
 */
function jouer(tenu, etats, pas = 120) {
    let rempli = false;
    let t = 1000;
    const garde = tenu(() => rempli, () => (t += pas));
    garde.reprendre();
    for (let i = 0; i < etats.length; i++) {
        rempli = etats[i];
        if (garde()) return i;
    }
    return -1;
}

const fois = (n, v) => Array(n).fill(v);
// Le cas mesuré : sept passages (≈ 800 ms) des niveaux de la copie précédente, puis les menus vides, jamais remplis.
const COPIE_PRECEDENTE = [...fois(7, true), ...fois(10, false)];

describe('#1299 · la garde de l\'étape 6', () => {
    it('les niveaux de la copie précédente, ≈ 800 ms, ne font pas avancer l\'étape', () => {
        expect(jouer(charger(), COPIE_PRECEDENTE)).toBe(-1);
    });

    it('des niveaux choisis après l\'entrée : trois passages suffisent', () => {
        expect(jouer(charger(), [...fois(4, false), ...fois(3, true)])).toBe(6);
        expect(jouer(charger(), [...COPIE_PRECEDENTE, ...fois(3, true)])).toBe(COPIE_PRECEDENTE.length + 2);
    });

    it('une évaluation déjà complète à l\'entrée (rouverte) avance, après ≈ 1,4 s', () => {
        expect(jouer(charger(), fois(20, true))).toBe(11);
    });

    it('« reprendre » oublie l\'état non rempli d\'un passage précédent', () => {
        const tenu = charger();
        let rempli = false;
        let t = 1000;
        const garde = tenu(() => rempli, () => (t += 120));
        garde(); garde();                 // un passage précédent, vide
        garde.reprendre();
        rempli = true;
        expect([garde(), garde(), garde()]).toEqual([false, false, false]);
    });

    it('break-test : sans la règle, la copie précédente fait l\'étape (rouge attendu)', () => {
        const sans = charger((s) => s.replace('return suite >= 3 && (vuFaux || suite >= PASSAGES_SANS_VIDE);', 'return suite >= 3;'));
        expect(jouer(sans, COPIE_PRECEDENTE)).toBe(2);
    });

    // 24 déc. 2026 (verdict Safari de la 1.291.0, voie sans fichier) : l'étape s'ouvre sur la Liste, puis l'écran de
    // l'évaluation montre environ 200 ms les niveaux de l'évaluation précédente.
    const DEPUIS_LA_LISTE = [...fois(5, null), ...fois(4, true), ...fois(10, false)];

    it('sans fichier : la Liste ne compte pas pour un état non rempli', () => {
        expect(jouer(charger(), DEPUIS_LA_LISTE)).toBe(-1);
        expect(jouer(charger(), [...DEPUIS_LA_LISTE, ...fois(3, true)])).toBe(DEPUIS_LA_LISTE.length + 2);
        expect(SOURCE).toContain('tenu(function () { return ecranEvaluationVisible() ? chaqueCritereAttribue() : null; })');
    });

    it('break-test : la Liste comptée comme un état non rempli fait l\'étape (rouge attendu)', () => {
        const sans = charger((s) => s.replace('if (ok === null) { suite = 0; vuFaux = false; return false; }', ''));
        expect(jouer(sans, DEPUIS_LA_LISTE)).toBe(7);
    });

    it('une rafale de défilements ne compte pas pour autant de passages', () => {
        const rafale = [false, ...fois(20, true)];
        expect(jouer(charger(), fois(15, true), 10)).toBe(-1);   // 150 ms en tout
        const sans = charger((s) => s.replace('if (suite > 0 && t - dernier < PASSAGE_MS) return false;', ''));
        expect(jouer(sans, rafale, 10)).toBe(3);                 // break-test : 30 ms suffisaient
        expect(jouer(charger(), rafale, 10)).toBeGreaterThan(3);
    });
});
