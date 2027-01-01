import { describe, it, expect, beforeAll } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

// 1er janv. 2027 — comparer les appréciations de l'enseignement de plusieurs groupes (Labo › Bilan). Tout est fictif.

const store = {};
const db = { getSync: (k, d) => (k in store ? JSON.parse(JSON.stringify(store[k])) : (d !== undefined ? d : null)), setSync: () => { throw new Error('la comparaison n\'écrit rien'); }, keysSync: () => Object.keys(store) };
const ECHELLE = [{ valeur: '4', libelle: 'Tout à fait d’accord', sens: 'accord' }, { valeur: '3', libelle: 'Plutôt d’accord', sens: 'accord' },
    { valeur: '2', libelle: 'Plutôt en désaccord', sens: 'desaccord' }, { valeur: '1', libelle: 'Pas du tout d’accord', sens: 'desaccord' }, { valeur: '0', libelle: 'Ne s’applique pas', sens: 'na' }];
const q = (numero, texte, a, b, c, d, na = 0) => ({ numero, texte, comptes: { 4: a, 3: b, 2: c, 1: d, 0: na }, nbSansReponse: 0 });
const enr = (sections, plus) => Object.assign({ version: 1, echelle: ECHELLE, sections, forme: {} }, plus);

let C;
beforeAll(() => {
    const data = chargerScript('js/bilan-reflexif-data.js');
    const core = chargerScript('js/bilan-reflexif-core.js');
    const csv = chargerScript('js/bilan-reflexif-csv.js', { BILAN_REFLEXIF_DATA: data.BILAN_REFLEXIF_DATA, BilanReflexifCore: core.BilanReflexifCore }).BilanReflexifCSV;
    const A = chargerScript('js/appreciation-enseignement.js', { BilanReflexifCSV: csv, db }).AppreciationEnseignement;
    C = chargerScript('js/appreciation-comparaison.js', { AppreciationEnseignement: A, BilanReflexifCSV: csv, db, obtenirTrimestres: () => db.getSync('trimestres', []) }).AppreciationComparaison;
});
const lignes = (sections) => Object.fromEntries(sections.flatMap((s) => s.lignes).map((l) => [l.texte, l]));

describe('la même question, d\'un questionnaire à l\'autre', () => {
    it('se reconnaît à son texte, malgré la casse, les accents, la ponctuation, le numéro et la section', () => {
        const s = C.comparer([enr([{ id: '2', titre: 'Le cours', questions: [q('2.1', 'Le but est clair.', 5, 5, 0, 0)] }]),
            enr([{ id: '3', titre: '', questions: [q('3.4', 'LE BUT EST CLAIR', 2, 3, 5, 0)] }])]);
        expect(s).toHaveLength(1);
        expect(s[0].titre).toBe('Le cours');
        expect(s[0].lignes).toHaveLength(1);
        expect(s[0].lignes[0].numero).toBe('2.1');
        expect(s[0].lignes[0].ecart).toBe(50);
    });
    it('un questionnaire qui ne la pose pas donne null, et sans deux groupes il n\'y a pas d\'écart', () => {
        const l = lignes(C.comparer([enr([{ id: '1', titre: 'T', questions: [q('1', 'Commune', 9, 0, 1, 0), q('2', 'Propre au premier', 5, 0, 5, 0)] }]),
            enr([{ id: '1', titre: 'T', questions: [q('1', 'Commune', 8, 0, 2, 0), q('2', 'Propre au second', 1, 0, 9, 0)] }])]));
        expect(l['Propre au premier'].parGroupe[1]).toBeNull();
        expect(l['Propre au premier'].ecart).toBeNull();
        expect(l['Propre au second'].parGroupe[0]).toBeNull();
        expect(l['Commune'].ecart).toBe(10);
    });
    it('un texte posé deux fois se compare à son rang', () => {
        const deux = (a, b) => enr([{ id: '1', titre: '', questions: [q('1', 'Autre', a, 0, 10 - a, 0), q('2', 'Autre', b, 0, 10 - b, 0)] }]);
        expect(C.comparer([deux(10, 2), deux(9, 4)])[0].lignes.map((l) => l.ecart)).toEqual([10, 20]);
    });
});

describe('l\'écart', () => {
    it('ignore « ne s\'applique pas » et un groupe sans réponse exprimée', () => {
        const l = lignes(C.comparer([1, 2, 3].map((n) => enr([{ id: '1', titre: '', questions: [n === 3 ? q('1', 'Q', 0, 0, 0, 0, 8) : q('1', 'Q', n * 3, 0, 10 - n * 3, 0, 4)] }]))));
        expect(l.Q.ecart).toBe(30);
    });
    it('est dit mince quand deux réponses du plus petit groupe suffisent', () => {
        const ec = (a, n) => C.comparer([enr([{ id: '1', titre: '', questions: [q('1', 'Q', a, 0, n - a, 0)] }]), enr([{ id: '1', titre: '', questions: [q('1', 'Q', 40, 0, 0, 0)] }])])[0].lignes[0];
        expect(ec(18, 20)).toMatchObject({ ecart: 10, mince: true });
        expect(ec(17, 20)).toMatchObject({ ecart: 15, mince: false });
        expect(ec(20, 20)).toMatchObject({ ecart: 0, mince: false });
    });
    it('classe les plus grands d\'abord, les non mesurables à la fin, l\'ordre du questionnaire à égalité', () => {
        const a = enr([{ id: '1', titre: '', questions: [q('1', 'Seule', 1, 0, 9, 0), q('2', 'Petit', 9, 0, 1, 0), q('3', 'Grand', 9, 0, 1, 0), q('4', 'Petit aussi', 9, 0, 1, 0)] }]);
        const b = enr([{ id: '1', titre: '', questions: [q('2', 'Petit', 8, 0, 2, 0), q('3', 'Grand', 2, 0, 8, 0), q('4', 'Petit aussi', 8, 0, 2, 0)] }]);
        expect(C.classerParEcart(C.comparer([a, b])).map((x) => x.ligne.texte)).toEqual(['Grand', 'Petit', 'Petit aussi', 'Seule']);
    });
    it('une section hors du classement dans un seul groupe l\'est ici', () => {
        const s = { id: '1', titre: 'L’élève', questions: [q('1', 'Q', 5, 0, 5, 0)] };
        expect(C.comparer([enr([s]), enr([s], { forme: { horsClassement: ['1'] } })])[0].horsClassement).toBe(true);
    });
});

describe('les groupes offerts', () => {
    it('de tous les trimestres, du plus ancien au plus récent, seulement ceux qui ont une appréciation', () => {
        const s = enr([]);
        Object.assign(store, {
            trimestres: [{ id: 'a30', nom: 'Automne 2030', annee: 2030, session: 'automne' }, { id: 'h30', nom: 'Hiver 2030', annee: 2030, session: 'H' }],
            cours: [{ id: 'C1', codeCours: 'FIC-101' }, { id: 'C2', codeCours: 'FIC-102' }],
            a30_groupesCours: [{ id: 'G2', coursId: 'C1', groupeNum: '00002' }, { id: 'G1', coursId: 'C1', groupeNum: '00001' }, { id: 'G3', coursId: 'C1', groupeNum: '00003' }],
            h30_groupesCours: [{ id: 'G1', coursId: 'C1', groupeNum: '00001' }],
            a30_appreciationEnseignement_gc_G1: s, a30_appreciationEnseignement_gc_G2: s, h30_appreciationEnseignement_gc_G1: s
        });
        expect(C.groupesDisponibles().map((g) => g.nom)).toEqual(['Hiver 2030, gr.\u00a01', 'Automne 2030, gr.\u00a01', 'Automne 2030, gr.\u00a02']);
        store.h30_groupesCours[0].coursId = 'C2';
        expect(C.groupesDisponibles()[0].nom).toBe('Hiver 2030, FIC-102, gr.\u00a01');
    });
});

it('deux échelles aux mots différents : la légende donne les deux', () => {
    expect(C.legendeCommune([[{ sens: 'accord', nuance: 'fort', libelle: 'Oui' }], [{ sens: 'desaccord', nuance: 'fort', libelle: 'Non' }, { sens: 'accord', nuance: 'fort', libelle: 'Toujours' }]]).map((r) => r.libelle)).toEqual(['Oui / Toujours', 'Non']);
});
