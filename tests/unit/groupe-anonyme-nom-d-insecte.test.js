/**
 * Mode anonymisé (Grégoire, 8 déc. 2026, 12 h 10, « C'est bon ») — LE SÉLECTEUR DE L'EN-TÊTE NE MONTRE PLUS LE
 * NUMÉRO DU GROUPE. « Groupe 1 » aurait pu nommer un vrai groupe : un nom d'insecte, dans l'ordre des groupes-cours
 * du trimestre, d'une liste fixe (Abeille, Libellule, Coccinelle, Grillon, puis la suite PROPOSÉE), sans chiffre.
 * Affichage seulement : rien n'est écrit ; le même numéro rend le même nom.
 *
 *   cd tests && npx vitest run unit/groupe-anonyme-nom-d-insecte.test.js
 *
 * Break-tests (8 déc. 2026) : l'en-tête qui garde `gr. ${groupe}` en anonymisation rend (b) rouge ; un ordre trié par
 * numéro (au lieu de l'ordre des groupes-cours) rend (a) rouge ; le nom tiré d'un compteur rend (a) rouge.
 */
import { describe, it, expect } from 'vitest';
import { monter, storeBase } from './_helpers/bac-suivi.js';

const GCS = [
    { id: 'GC7', coursId: 'C1', trimestreId: 'test', groupeNum: '00007', horaireId: '' },
    { id: 'GC2', coursId: 'C1', trimestreId: 'test', groupeNum: '00002', horaireId: '' },
    { id: 'GC9', coursId: 'C2', trimestreId: 'test', groupeNum: '9', horaireId: '' }
];
function store(mode) {
    return Object.assign(storeBase(), {
        modeApplication: mode,
        trimestres: [{ id: 'test', actif: true, session: 'a', annee: 2026, nom: 'Automne 2026' }],
        cours: [{ id: 'C1', codeCours: '601-101' }, { id: 'C2', codeCours: '601-102' }],
        test_groupesCours: JSON.parse(JSON.stringify(GCS)),
        groupeCoursActif: { id: 'GC2', coursId: 'C1' },
        test_horaires: [],
        test_groupeEtudiants: [{ da: '1', groupe: '00007' }, { da: '2', groupe: '00031' }, { da: '3', groupe: '00011' }]
    });
}
const MODULES = ['js/trimestre-v2-orchestre.js'];

describe('mode anonymisé · le nom d\'insecte du groupe', () => {
    it('(a) dans l\'ordre des groupes-cours, puis les autres numéros triés ; le même numéro, le même nom ; sans chiffre', () => {
        const b = monter(store('anonymisation'), { modules: MODULES });
        const nom = b.winModes.nomAnonymeDuGroupe;
        expect(['00007', '00002', '00009', '00011', '00031'].map(g => nom(g))).toEqual(
            ['Groupe Abeille', 'Groupe Libellule', 'Groupe Coccinelle', 'Groupe Grillon', 'Groupe Fourmi']);
        expect(nom('7')).toBe('Groupe Abeille');
        expect(nom('00044')).toBe('Groupe masqué');
        b.winModes.INSECTES_GROUPES.forEach(i => expect(i).not.toMatch(/\d/));
        expect(new Set(b.winModes.INSECTES_GROUPES).size).toBe(b.winModes.INSECTES_GROUPES.length);
    });

    it('(b) l\'en-tête en anonymisation : aucun numéro de groupe, le nom d\'insecte ; rien n\'est écrit', async () => {
        const st = store('anonymisation');
        const avant = JSON.stringify(st);
        const b = monter(st, { modules: MODULES });
        await b.win.peuplerDropdownGroupeCoursActif();
        const html = b.elements.selectGroupeCoursHeader.innerHTML;
        expect(html).toContain('data-principal="601-101 · Groupe Abeille"');
        expect(html).toContain('data-principal="601-101 · Groupe Libellule"');
        expect(html).toContain('data-principal="601-102 · Groupe Coccinelle"');
        expect(html).not.toMatch(/gr\.\s*0*\d|0000[279]/);
        expect(JSON.stringify(st)).toBe(avant);
    });

    it('(c) hors anonymisation, l\'en-tête garde le numéro', async () => {
        const b = monter(store('normal'), { modules: MODULES });
        await b.win.peuplerDropdownGroupeCoursActif();
        expect(b.elements.selectGroupeCoursHeader.innerHTML).toContain('data-principal="601-101 · gr. 00007"');
    });
});
