import { describe, it, expect, beforeEach } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

// 1.318.1, B2 (31 déc. 2026) : un téléphone Android nomme ses photos « IMG_20270105_091233.jpg ».
// Les sept derniers chiffres de la date se lisaient comme un DA (0270105) : toutes les photos du
// même jour, venues de plusieurs élèves, partageaient ce faux DA et se réunissaient en UNE production.

let win;
beforeEach(() => {
    win = chargerScript('js/travaux-import.js', {
        obtenirDonneesSelonMode: (q) => (q === 'groupeEtudiants' ? [{ da: '9990001', nom: 'Albatros', prenom: 'Ada' }] : []),
        db: { getSync: () => null, setSync: () => {} },
        notifications: { succes: () => {}, erreur: () => {}, info: () => {} }
    });
});
const preparer = (...noms) => win.travauxImport.ajouterFichiersEnAttente(noms.map((n) => {
    const b = new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], { type: 'image/jpeg' });
    b.name = n; b.lastModified = Date.UTC(2027, 0, 5);
    return b;
}));

describe('un DA est un nombre entier de sept chiffres', () => {
    it('deux photos du même jour restent deux productions, sans DA', () => {
        const f = preparer('IMG_20270105_091233.jpg', 'PXL_20270105_091301123.jpg');
        expect(f.map((x) => [x.daDetecte, x.groupeDocumentId])).toEqual([['', ''], ['', '']]);
    });
    it('« photo_20270105.jpg » non plus', () => {
        expect(preparer('photo_20270105.jpg')[0].daDetecte).toBe('');
    });
    it('les formes d’un vrai DA se lisent encore, même à côté d’une date', () => {
        const noms = ['9990001_travail.jpg', 'Albatros_Ada_9990001.jpg', 'DA9990001.jpg', 'DA_9990001b.jpg', 'Albatros 9990001 x.jpg',
            '20270105_9990001_page.jpg', '19990001_9990001.jpg', 'Albatros_9990001_Journal_Remis_le_2027-01-05_09h00m00s.jpg'];
        expect(noms.map((n) => preparer(n)[0].daDetecte)).toEqual(noms.map(() => '9990001'));
    });
    it('le nom et le titre d’une remise Léa se coupent au vrai DA', () => {
        const f = preparer('Albatros 19990001_9990001_Journal_Remis_le_2027-01-05_09h00m00s.jpg')[0];
        expect([f.parseLea.nom, f.parseLea.nomProduction]).toEqual(['Albatros 19990001', 'Journal']);
    });
});
