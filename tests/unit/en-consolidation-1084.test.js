/**
 * #1084, entrées 7.13 et 7.14 (10 déc. 2026) — décision de Grégoire du 13 oct. 2026 : un critère resté sous le seuil sur
 * au moins trois productions, dont les résultats montent (IPB ≥ 3, ↗), se dit « En consolidation » et non plus
 * « Progression lente » ; il a sa place dans la phrase du bilan des fondamentaux, « (1 récente, 2 constantes,
 * 1 en consolidation) », et dans l'Aide. Avant : l'ancien mot partout, et le cas comptait dans le total sans entrer
 * dans aucune phrase. Vrais fichiers : profil-etudiant-calculs.js (le diagnostic), tableau-bord-apercu.js (le bilan),
 * index.html (le tableau de l'Aide, lu par la sentinelle du lot C).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { chargerAvecInterne, RACINE } from './_helpers/bac-suivi.js';
import { tranche } from './_helpers/tranche.js';

const dbVide = { getSync: (k, d) => (d !== undefined ? d : null), setSync() {}, get: async () => null, set: async () => {} };
function bilan(diagnostics) {
    const win = { pluriel: (n, s, p) => (n > 1 ? p : s) };
    chargerAvecInterne('js/tableau-bord-apercu.js', {
        db: dbVide, cle: (k) => 'test_' + k, echapperHtml: (s) => String(s == null ? '' : s),
        document: { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener() {} },
        criteresSuiviFondations: () => [], etiquettesSOLOLuesParDepistage: () => false,
        formaterPourcentage: (v) => v + ' %'
    }, win, ['_tousEtudiantsEnrichis', 'genererInterpretationSuiviFondamentaux']);
    const i = win.__audit['tableau-bord-apercu.js'];
    i._tousEtudiantsEnrichis = diagnostics.map((d) => ({ suivi: { diagnostic: d } }));
    return i.genererInterpretationSuiviFondamentaux();
}

describe('#1084 · 7.13 et 7.14 — « En consolidation »', () => {
    it('le diagnostic IPB ≥ 3, ↗ se nomme « En consolidation » ; « Progression lente » n’est plus écrit nulle part', () => {
        const calculs = readFileSync(path.join(RACINE, 'js/profil-etudiant-calculs.js'), 'utf8');
        const corps = tranche(calculs, 'function diagnostiquerSuiviApprentissage(', 'function diagnostiquerForcesChallenges(');
        expect(corps).toContain("diagnostic = 'En consolidation';");
        // L'ancien mot ne reste qu'en commentaire (l'histoire) : aucune chaîne de code ni cellule de l'Aide ne l'écrit.
        for (const f of ['js/profil-etudiant-calculs.js', 'js/tableau-bord-apercu.js']) {
            expect(readFileSync(path.join(RACINE, f), 'utf8'), f).not.toMatch(/['"]Progression lente['"]/);
        }
        expect(readFileSync(path.join(RACINE, 'index.html'), 'utf8')).not.toContain('<td>Progression lente</td>');
        expect(readFileSync(path.join(RACINE, 'index.html'), 'utf8')).toContain('<td>En consolidation</td>');
    });
    it('le bilan des fondamentaux le compte, dans la phrase des difficultés', () => {
        expect(bilan(['Difficulté récente', 'Difficulté constante', 'Difficulté constante', 'En consolidation']))
            .toContain('4 (100 %) en difficulté sur les fondamentaux (1 récente, 2 constantes, 1 en consolidation)');
        expect(bilan(['En consolidation', 'En consolidation']))
            .toContain('2 (100 %) en difficulté sur les fondamentaux (2 en consolidation)');
    });
});
