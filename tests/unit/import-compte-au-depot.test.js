import { describe, it, expect, beforeEach } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

// =======================================================================
// LE COMPTE DU DÉPÔT (9 déc. 2026)
// =======================================================================
// Vécu par Grégoire (iPad, 1.269.0) : 63 photos sélectionnées dans Fichiers (iCloud),
// 15 élèves sur 24 avec une copie, aucune erreur, aucun « Non associé ». Le sélecteur
// avait remis moins de fichiers que la sélection, et rien ne le laissait voir.
//
//   A — un dépôt sans refus annonce le compte reçu, en info ;
//   B — un format refusé est nommé à l'écran, en avertissement qui reste ;
//   C — le journal du rapport de bug ne porte ni nom de fichier ni nom d'élève ;
//   D — les deux entrées (glisser-déposer, sélecteur) passent par le compte.
//
// Noms manifestement fictifs (règle 6).
// Break-test (9 déc.) : retirer l'appel `annoncerDepot` du sélecteur rougit D ;
// mettre `nomsRefuses` dans `journal` rougit C.

let notes, journal, win;
beforeEach(() => {
    notes = []; journal = [];
    const globaux = {
        obtenirDonneesSelonMode: () => [],
        travauxStockage: { genererMiniatureImage: async () => '', genererMiniaturePDF: async () => ({}), stockerThumbnail: () => {}, obtenirThumbnailSync: () => '' },
        sessionStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
        db: { getSync: (_k, d) => (d === undefined ? null : d), setSync: () => {} },
        notifications: {
            info: (m, d) => notes.push({ type: 'info', m, d }),
            warning: (m, d) => notes.push({ type: 'warning', m, d }),
            succes: () => {}, erreur: () => {}
        }
    };
    win = chargerScript('js/travaux-import.js', globaux, {
        addEventListener: () => {}, removeEventListener: () => {},
        TailleFichier: { dire: () => '1 Ko' },
        enregistrerAction: (type, details) => journal.push(type + ' : ' + details)
    });
});

describe('bilanDuDepot', () => {
    it('A — sans refus : le compte reçu, en info', () => {
        const b = win.travauxImport.bilanDuDepot(54, []);
        expect(b.type).toBe('info');
        expect(b.message).toBe('54 fichiers reçus.');
        expect(b.journal).toBe('54 reçus, 0 refusé');
    });

    it('A — un seul fichier : au singulier', () => {
        expect(win.travauxImport.bilanDuDepot(1, []).message).toBe('1 fichier reçu.');
    });

    it('B — un refus : nommé, en avertissement', () => {
        const b = win.travauxImport.bilanDuDepot(3, ['Fictif_Alice_9000001_Artefact_9.mov']);
        expect(b.type).toBe('warning');
        expect(b.message).toBe('2 fichiers reçus, 1 refusé (format non pris en charge)');
        expect(b.details).toBe('Fictif_Alice_9000001_Artefact_9.mov');
    });

    it('C — le journal ne garde que des nombres et des extensions', () => {
        const b = win.travauxImport.bilanDuDepot(4, ['Fictif_Alice_9000001.MOV', 'Temoin_Boreal_9000002.docx']);
        expect(b.journal).toBe('2 reçus, 2 refusés (.mov, .docx)');
        expect(b.journal).not.toMatch(/Fictif|Temoin|9000001/);
    });
});

describe('les deux entrées du dépôt', () => {
    it('D — glisser-déposer et sélecteur annoncent le compte', async () => {
        const { readFileSync } = await import('node:fs');
        const path = await import('node:path');
        const { fileURLToPath } = await import('node:url');
        const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
        const source = readFileSync(path.join(racine, 'js/travaux-import.js'), 'utf8');
        // ↻ 20 déc. 2026 (« Photographier une production », lot 2) : les deux entrées passent par
        // `deposerFichiers`, qui ouvre les ZIP puis annonce le compte, une seule fois.
        expect(source).toMatch(/ajouterFichiersEnAttente\(remis\);\s*annoncerDepot\(remis, prepares\);/);
        expect(source).toMatch(/Array\.from\(e\.dataTransfer\.files\);\s*if \(fichiers\.length > 0\) \{\s*deposerFichiers\(fichiers\)/);
        expect(source).toMatch(/Array\.from\(input\.files\);\s*input\.remove\(\);\s*if \(fichiers\.length > 0\) \{\s*deposerFichiers\(fichiers\)/);
        expect((source.match(/ajouterFichiersEnAttente\(/g) || []).length).toBe(3);   // la définition, le dépôt, les photos d'une ligne
    });

    it('D — un dépôt réel : le refusé est dit, le journal reste sans nom', () => {
        const ecouteurs = {};
        const zone = { addEventListener: (t, f) => { ecouteurs[t] = f; }, classList: { add() {}, remove() {} } };
        win.travauxImport.initialiserDropZone(zone, () => {});
        const fichier = (nom, type) => { const b = new Blob([new Uint8Array([0x25, 0x50, 0x44, 0x46])], { type }); b.name = nom; b.lastModified = 0; return b; };
        ecouteurs.drop({
            preventDefault() {}, stopPropagation() {},
            dataTransfer: { files: [fichier('Fictif_Alice_9000001_Artefact_9.pdf', 'application/pdf'), fichier('Fictif_Alice_9000001_Artefact_9.mov', 'video/quicktime')] }
        });
        expect(notes).toEqual([{ type: 'warning', m: '1 fichier reçu, 1 refusé (format non pris en charge)', d: 'Fictif_Alice_9000001_Artefact_9.mov' }]);
        expect(journal).toEqual(['dépôt : 1 reçu, 1 refusé (.mov)']);
    });
});
