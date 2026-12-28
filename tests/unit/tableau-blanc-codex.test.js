// Tableau blanc, lot A (27 déc. 2026) — ce que le codex fait de la liste des documents du tableau blanc, sur le VRAI
// js/codex.js et le VRAI js/trimestres.js.
//
// La réunion de deux codex verse dans le trimestre actif « le travail fait avant tout trimestre » (1.299, lot B). Une
// liste nue des documents du tableau blanc n'est ce travail-là que si l'espace d'ici n'a AUCUN trimestre. Avec un
// trimestre, c'est l'ancienne liste commune : elle ne se verse pas (elle arriverait loin de ses annotations), la
// répartition la range après la réunion (js/tableau-blanc-rangement.js).

import { describe, it, expect } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';
import { chargerCodex } from './_helpers/charger-codex.js';

const dbVide = { getSync: (k, d = null) => d, setSync: () => {}, removeSync: () => {}, keysSync: () => [] };
const trimestres = chargerScript('js/trimestres.js', { db: dbVide });
const win = chargerCodex();
win.travailSansTrimestre = trimestres.travailSansTrimestre;
const Codex = win.Codex;

const HIVER = { id: 'h2027', nom: 'Hiver 2027', actif: true };
const DOCS = [{ id: 'FM_1', nomFichier: 'un.png' }, { id: 'FM_2', nomFichier: 'deux.png' }];

describe('tableau blanc · le travail fait sans trimestre nomme les documents', () => {
    it('la liste nue est du travail sans trimestre (le codex ouvert l\'annonce avant de l\'effacer)', () => {
        const travail = trimestres.travailSansTrimestre({ fichiersModelisation: DOCS });
        expect(travail.map((t) => [t.cle, t.nombre])).toEqual([['fichiersModelisation', 2]]);
    });

    it('les mots : « 2 documents du tableau blanc », « 1 document du tableau blanc »', () => {
        expect(Codex._fenetreTravailSansTrimestre([{ cle: 'fichiersModelisation', nombre: 2 }]).message).toContain('2 documents du tableau blanc');
        expect(Codex._direLeTravailSansTrimestre([{ cle: 'fichiersModelisation', nombre: 1 }])).toBe('1 document du tableau blanc');
        const verse = Codex._verserLeTravailSansTrimestre({ fichiersModelisation: [DOCS[0]] }, { trimestres: [HIVER] });
        expect(verse.verses.map((v) => [v.cle, v.vers, v.nombre])).toEqual([['fichiersModelisation', 'h2027_fichiersModelisation', 1]]);
    });
});

describe('tableau blanc · la réunion de deux codex', () => {
    it('ici SANS trimestre : les documents sont versés dans le trimestre actif de l\'autre codex, avec le reste', () => {
        const r = Codex._verserLeTravailSansTrimestre({ fichiersModelisation: DOCS }, { trimestres: [HIVER] });
        expect(r.local.h2027_fichiersModelisation.map((f) => f.id)).toEqual(['FM_1', 'FM_2']);
        expect(r.local.fichiersModelisation).toBeUndefined();
    });

    it('ici AVEC un trimestre : l\'ancienne liste commune n\'est pas versée, la répartition s\'en charge', () => {
        const local = { trimestres: [HIVER], fichiersModelisation: DOCS, interventions: [{ id: 'I1' }] };
        const r = Codex._verserLeTravailSansTrimestre(local, { trimestres: [HIVER] });
        expect(r.verses.map((v) => v.cle), 'le reste du travail nu est versé comme avant').toEqual(['interventions']);
        expect(r.local.fichiersModelisation.map((f) => f.id), 'la liste reste sous son ancienne clé').toEqual(['FM_1', 'FM_2']);
        expect(r.local.h2027_fichiersModelisation).toBeUndefined();
    });

    it('la démo seule ici n\'est pas un trimestre réel : les documents sont versés', () => {
        const local = { trimestres: [{ id: 'demo', isDemo: true, actif: false }], fichiersModelisation: DOCS };
        const r = Codex._verserLeTravailSansTrimestre(local, { trimestres: [HIVER] });
        expect(r.verses.map((v) => v.cle)).toEqual(['fichiersModelisation']);
    });
});

describe('tableau blanc · la démo et le compte rendu', () => {
    it('un document ouvert pendant la démo est du démo : le codex ne l\'emporte pas', () => {
        expect(Codex.LISTES_DU_DEMO).toContain('demo_fichiersModelisation');
        const part = Codex.partDuDemo({
            demo_fichiersModelisation: [{ id: 'FM_DEMO' }, { id: 'FM_AUSSI_REEL' }],
            h2027_fichiersModelisation: [{ id: 'FM_AUSSI_REEL' }]
        });
        expect(Object.keys(part.ids)).toEqual(['FM_DEMO']);   // un id qu'un vrai trimestre désigne aussi n'est pas du démo
    });
});
