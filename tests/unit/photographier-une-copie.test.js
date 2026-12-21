import { describe, it, expect, beforeEach } from 'vitest';
import JSZip from 'jszip';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';

// =======================================================================
// « PHOTOGRAPHIER UNE COPIE » (20 déc. 2026) : trois lots
// =======================================================================
// Consigne validée par Grégoire le 20 déc. 2026 (cadrage : photographier une production depuis la
// liste des évaluations, la porter d'un appareil à l'autre sans codex).
//
//   A — le nom écrit au format de Léa est relu tel quel par `parserNomFichierLea`
//       (DA, production, page), y compris pour un titre accentué ou qui finit comme un
//       numéro de page ;
//   B — les photos d'une ligne entrent dans la file avec l'élève et la production de la ligne ;
//   C — le menu « Actions » offre « Photographier », sauf remplacée et non recevable ;
//   D — un ZIP déposé : fichiers gardés, écartés et nommés, `__MACOSX` et fichiers cachés
//       ignorés, magic bytes vérifiés, garde de poids ;
//   E — le ZIP d'envoi porte le vrai nom en mode anonymisé ; l'export ordinaire reste anonymisé.
//
// Noms manifestement fictifs (règle 6).
// Break-tests (20 déc.) : retirer le suffixe de page d'`ecrireNomFichierLea` rougit A (titre
// « Récap 2 ») ; retirer `__MACOSX` du tri rougit D ; lire `obtenirDonneesSelonMode` au lieu de
// la base réelle dans `preparerEnvoiCopies` rougit E ; retirer la garde `remplacee` rougit C.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

const JPEG = new Uint8Array([0xFF, 0xD8, 0xFF, 0xE0, 0, 0x10, 0x4A, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1]);
const PDF = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2D, 0x31, 0x2E, 0x34, 0x0A, 0x25, 0xE2, 0xE3, 0xCF, 0xD3, 0x0A, 0x0A]);
const TEXTE = new TextEncoder().encode('ceci est un texte, pas une image');

const ELEVES = [
    { da: '9000001', nom: 'Fictif-Tremblay', prenom: 'Alice' },
    { da: '9000002', nom: "O'Fictif", prenom: 'Béa' }
];
const PRODUCTIONS = [
    { id: 'prod-1', titre: 'Artefact 1' },
    { id: 'prod-2', titre: 'Récap 2' },
    { id: 'prod-3', titre: 'Écrit : l\'analyse (été)' }
];

let win, notes, journal;
function monterImport(extra) {
    notes = []; journal = [];
    const wie = chargerScript('js/import-export.js');
    const globaux = Object.assign({
        obtenirDonneesSelonMode: (c) => (c === 'groupeEtudiants' ? ELEVES : c === 'productions' ? PRODUCTIONS : []),
        travauxStockage: { genererMiniatureImage: async () => '', genererMiniaturePDF: async () => ({}), stockerThumbnail: () => {}, obtenirThumbnailSync: () => '' },
        sessionStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
        db: { getSync: (_k, d) => (d === undefined ? null : d), setSync: () => {} },
        cle: (c) => c,
        JSZip, File, Blob,
        validerZipSecurite: wie.validerZipSecurite,
        notifications: {
            info: (m, d) => notes.push({ type: 'info', m, d }),
            warning: (m, d) => notes.push({ type: 'warning', m, d }),
            erreur: (m, d) => notes.push({ type: 'erreur', m, d }),
            succes: () => {}
        }
    }, extra || {});
    win = chargerScript('js/travaux-import.js', globaux, {
        addEventListener: () => {}, removeEventListener: () => {},
        TailleFichier: { dire: (n) => Math.round(n / 1e6) + ' Mo' },
        enregistrerAction: (type, details) => journal.push(type + ' : ' + details)
    });
    return win.travauxImport;
}

beforeEach(() => { monterImport(); });

describe('A — le nom au format de Léa est relu par parserNomFichierLea', () => {
    const date = new Date(2026, 11, 20, 9, 5, 7);

    it('la forme exacte du nom', () => {
        const nom = win.travauxImport.ecrireNomFichierLea({ nom: 'Fictif-Tremblay', da: '9000001', titreProduction: 'Artefact 1', page: 2, date, typeMIME: 'image/jpeg' });
        expect(nom).toBe('Fictif_Tremblay_9000001_Artefact_1-p2_Remis_le_2026-12-20_09h05m07s.jpg');
    });

    it.each(PRODUCTIONS.map(p => [p.titre]))('aller-retour : « %s »', (titre) => {
        const T = win.travauxImport;
        for (const page of [1, 3]) {
            const nom = T.ecrireNomFichierLea({ nom: "O'Fictif 2e", da: '9000002', titreProduction: titre, page, date, typeMIME: 'image/jpeg' });
            const lu = T.parserNomFichierLea(nom);
            expect(lu.da).toBe('9000002');
            expect(lu.page).toBe(page);
            expect(lu.dateRemise.getTime()).toBe(date.getTime());
            // La production relue est celle que l'import apparie au titre : mêmes mots, mêmes chiffres.
            const mots = (t) => t.normalize('NFC').split(/[^a-zA-ZÀ-ÖØ-öø-ÿ0-9]+/).filter(Boolean).join(' ');
            expect(lu.nomProduction).toBe(mots(titre));
        }
    });

    it('toutes les pages d\'une prise tombent dans le même document', () => {
        const T = win.travauxImport;
        const cles = T.ajouterFichiersEnAttente([1, 2, 3].map(page =>
            new File([JPEG], T.ecrireNomFichierLea({ nom: 'Fictif', da: '9000001', titreProduction: 'Récap 2', page, date, typeMIME: 'image/jpeg' }), { type: 'image/jpeg' })
        )).map(p => p.groupeDocumentId);
        expect(cles).toHaveLength(3);
        expect(new Set(cles).size).toBe(1);
        expect(cles[0]).toBe('9000001_Récap-2');
    });

    it('l\'extension suit le type de la photo ; le JPEG par défaut', () => {
        const T = win.travauxImport;
        const base = { nom: 'Fictif', da: '9000001', titreProduction: 'A', page: 1, date };
        expect(T.ecrireNomFichierLea({ ...base, typeMIME: 'image/png' })).toMatch(/\.png$/);
        expect(T.ecrireNomFichierLea({ ...base, typeMIME: '' })).toMatch(/\.jpg$/);
    });
});

describe('B — les photos d\'une ligne entrent dans la file, élève et production préremplis', () => {
    it('nommerLesPhotos : une page par photo, dans l\'ordre', () => {
        const wp = chargerScript('js/photo-copie.js', { File });
        const date = new Date(2026, 11, 20, 10, 0, 0);
        const fichiers = wp.PhotoCopie.nommerLesPhotos(
            [new Blob([JPEG], { type: 'image/jpeg' }), new Blob([JPEG], { type: 'image/jpeg' })],
            { nom: 'Fictif-Tremblay', da: '9000001', titreProduction: 'Artefact 1', date },
            win.travauxImport.ecrireNomFichierLea);
        expect(fichiers.map(f => f.name)).toEqual([
            'Fictif_Tremblay_9000001_Artefact_1-p1_Remis_le_2026-12-20_10h00m00s.jpg',
            'Fictif_Tremblay_9000001_Artefact_1-p2_Remis_le_2026-12-20_10h00m00s.jpg'
        ]);
    });

    it('ajouterPhotosDeCopie : la ligne décide, pas le nom ni le sélecteur du lot', () => {
        const T = win.travauxImport;
        // Un nom qui désignerait une AUTRE production : la ligne l'emporte.
        const f = new File([JPEG], 'Fictif_9000001_Artefact_1-p1_Remis_le_2026-12-20_10h00m00s.jpg', { type: 'image/jpeg' });
        const prepares = T.ajouterPhotosDeCopie([f], { da: '9000001', productionId: 'prod-2' });
        expect(prepares).toHaveLength(1);
        expect(prepares[0].productionId).toBe('prod-2');
        expect(prepares[0].productionIdParFichier).toBe(true);
        expect(prepares[0].productionIdParLea).toBe(false);
        expect(prepares[0].etudiantDA).toBe('9000001');
        expect(prepares[0].etudiantAssocie.nom).toBe('Fictif-Tremblay');
        expect(T.obtenirFileDAttente()).toHaveLength(1);
    });
});

describe('C — le menu « Actions » offre « Photographier »', () => {
    // `liste-evaluations.js` déclare ses fonctions au niveau du script : les deux qui composent
    // le menu sont exécutées telles qu'écrites, sur des globaux de banc.
    function fonction(source, nom) {
        const i = source.indexOf('\nfunction ' + nom + '(');
        return source.slice(i, source.indexOf('\n}\n', i) + 3);
    }
    function menu(ligne) {
        const source = readFileSync(path.join(racine, 'js/liste-evaluations.js'), 'utf8');
        const fabrique = new Function('window', 'echapperHtml', 'trouverFichierDeLigne', 'travauxExportPDF', 'travauxDoublonsUI',
            fonction(source, '_dossierPdfOffert') + fonction(source, '_photographierOffert') + fonction(source, 'genererDropdownActions') + '\nreturn genererDropdownActions;');
        const echapper = (t) => String(t).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
        return fabrique({ PhotoCopie: { ouvrir: () => {} } }, echapper, () => null, undefined, undefined)(ligne, null);
    }
    it('sur une ligne sans copie, évaluée ou non', () => {
        expect(menu({ da: '9000001', productionId: 'prod-1', statut: 'non-evalue' })).toContain('value="photographier|9000001|prod-1">Photographier</option>');
        expect(menu({ da: '9000001', productionId: 'prod-1', statut: 'evalue', evaluationId: 'e1', sansGrille: true })).toContain('>Photographier<');
    });
    it('pas sur une ligne remplacée ni non recevable', () => {
        expect(menu({ da: '9000001', productionId: 'prod-1', statut: 'remplacee', evaluationId: 'e1' })).not.toContain('Photographier');
        expect(menu({ da: '9000001', productionId: 'prod-1', statut: 'non-recevable', evaluationId: 'e1' })).not.toContain('Photographier');
    });
    it('un identifiant est échappé dans la valeur', () => {
        expect(menu({ da: '9000001', productionId: 'p"1', statut: 'non-evalue' })).toContain('photographier|9000001|p&quot;1');
    });
});

describe('D — un ZIP déposé', () => {
    async function zipDe(entrees) {
        const zip = new JSZip();
        for (const [chemin, octets] of Object.entries(entrees)) zip.file(chemin, octets);
        const tampon = await zip.generateAsync({ type: 'uint8array' });
        return new File([tampon], 'copies_Artefact 1.zip', { type: 'application/zip' });
    }

    it('trierEntreesDuZip : gardés, écartés, ignorés', () => {
        const tri = win.travauxImport.trierEntreesDuZip([
            'a.jpg', 'dossier/b.PDF', '__MACOSX/a.jpg', '__MACOSX/dossier/._b.PDF', '.DS_Store', 'dossier/.DS_Store',
            'video.mov', 'notes.txt', 'sous.zip', '_evaluations.json', '_resume.json',
            'Eleve/Prod/c.pdf', 'Eleve/Prod/c_annote.pdf', 'seul_annote.pdf'
        ]);
        expect(tri.gardes).toEqual(['a.jpg', 'dossier/b.PDF', 'Eleve/Prod/c.pdf', 'seul_annote.pdf']);
        expect(tri.ecartes).toEqual(['video.mov', 'notes.txt', 'sous.zip']);
    });

    it('lireZipDeCopies : les copies sortent sous leur nom, un faux JPEG est écarté', async () => {
        const zip = await zipDe({
            'Fictif_9000001_Artefact_1-p1_Remis_le_2026-12-20_10h00m00s.jpg': JPEG,
            'dossier/Fictif_9000002_Artefact_1_Remis_le_2026-12-20_10h00m00s.pdf': PDF,
            '__MACOSX/._Fictif_9000001.jpg': JPEG,
            'faux.jpg': TEXTE,
            'lisezmoi.txt': TEXTE
        });
        const lu = await win.travauxImport.lireZipDeCopies(zip);
        expect(lu.erreur).toBeNull();
        expect(lu.fichiers.map(f => f.name)).toEqual([
            'Fictif_9000001_Artefact_1-p1_Remis_le_2026-12-20_10h00m00s.jpg',
            'Fictif_9000002_Artefact_1_Remis_le_2026-12-20_10h00m00s.pdf'
        ]);
        expect(lu.fichiers.map(f => f.type)).toEqual(['image/jpeg', 'application/pdf']);
        expect(lu.ecartes.sort()).toEqual(['faux.jpg', 'lisezmoi.txt']);
    });

    it('deposerFichiers : le ZIP est ouvert, annoncé, et ses copies reconnues par le DA', async () => {
        const zip = await zipDe({
            'Fictif_9000001_Artefact_1-p1_Remis_le_2026-12-20_10h00m00s.jpg': JPEG,
            'Fictif_9000001_Artefact_1-p2_Remis_le_2026-12-20_10h00m00s.jpg': JPEG,
            'lisezmoi.txt': TEXTE
        });
        const seul = new File([PDF], 'Fictif_9000002_Artefact_1_Remis_le_2026-12-19_08h00m00s.pdf', { type: 'application/pdf' });
        const prepares = await win.travauxImport.deposerFichiers([zip, seul]);
        expect(prepares).toHaveLength(3);
        expect(prepares.map(p => p.etudiantDA)).toEqual(['9000001', '9000001', '9000002']);
        expect(prepares.every(p => p.productionId === 'prod-1')).toBe(true);
        expect(notes[0]).toMatchObject({ type: 'warning', m: 'ZIP « copies_Artefact 1.zip » : 2 fichiers lus, 1 écarté (format non pris en charge)', d: 'lisezmoi.txt' });
        expect(notes[1]).toMatchObject({ type: 'info', m: '3 fichiers reçus.' });
        // Le journal du rapport de bug : des nombres, aucun nom de fichier.
        expect(journal.join(' | ')).not.toMatch(/Fictif|lisezmoi|copies_/);
    });

    it('un ZIP trop lourd est refusé avant d\'être lu', async () => {
        const T = win.travauxImport;
        const lourd = { name: 'gros.zip', type: 'application/zip', size: T.TAILLE_MAX_ZIP_DEPOT + 1, arrayBuffer: () => { throw new Error('lu'); } };
        const lu = await T.lireZipDeCopies(lourd);
        expect(lu.fichiers).toEqual([]);
        expect(lu.erreur).toContain('trop lourd');
        expect(T.TAILLE_MAX_ZIP_DEPOT).toBe(500 * 1000 * 1000);
        const prepares = await T.deposerFichiers([lourd]);
        expect(prepares).toEqual([]);
        expect(notes[0].type).toBe('erreur');
    });

    it('un ZIP illisible ou piégé (chemin remontant) est refusé', async () => {
        const T = win.travauxImport;
        const casse = new File([TEXTE], 'casse.zip', { type: 'application/zip' });
        expect((await T.lireZipDeCopies(casse)).erreur).toContain('illisible');
        const piege = await zipDe({ 'a/../../b.jpg': JPEG });
        // JSZip normalise certains chemins à l'écriture : le cas n'est éprouvé que s'il a survécu.
        const relu = await JSZip.loadAsync(await piege.arrayBuffer());
        if (Object.keys(relu.files).some(n => n.indexOf('..') !== -1)) {
            const lu = await T.lireZipDeCopies(piege);
            expect(lu.erreur).toContain('path traversal');
            expect(lu.fichiers).toEqual([]);
        }
    });

    it('la réimportation d\'une copie ne prend pas de ZIP (liste des copies inchangée)', () => {
        const source = readFileSync(path.join(racine, 'js/travaux-import.js'), 'utf8');
        expect(source).toMatch(/const EXTENSIONS_ACCEPTEES = \['\.pdf', '\.jpg', '\.jpeg', '\.png', '\.heic', '\.heif', '\.webp'\];/);
        expect(win.travauxImport.ajouterFichiersEnAttente([new File([TEXTE], 'x.zip', { type: 'application/zip' })])).toEqual([]);
    });
});

describe('E — le ZIP d\'envoi : vrai nom en anonymisé ; l\'export ordinaire reste anonymisé', () => {
    const ANONYMES = [{ da: '9000001', nom: '', prenom: 'Élève 32' }, { da: '9000002', nom: '', prenom: 'Élève 7' }];
    const FICHIERS = [
        { id: 'f1', etudiantDA: '9000001', productionId: 'prod-1', nomFichier: 'IMG_0001.jpg', typeMIME: 'image/jpeg', dateImport: '2026-12-20T15:00:00.000Z' },
        { id: 'f2', etudiantDA: '9000001', productionId: 'prod-1', nomFichier: 'IMG_0002.jpg', typeMIME: 'image/jpeg', dateImport: '2026-12-20T15:00:00.000Z' },
        { id: 'f3', etudiantDA: '9000002', productionId: 'prod-1', nomFichier: 'Fictif_9000002_Autre_chose-p3_Remis_le_2026-12-01_08h00m00s.pdf', typeMIME: 'application/pdf', dateImport: '2026-12-02T15:00:00.000Z' },
        { id: 'f4', etudiantDA: '9000002', productionId: 'prod-2', nomFichier: 'ailleurs.pdf', typeMIME: 'application/pdf', dateImport: '2026-12-02T15:00:00.000Z' }
    ];

    function monterArchivage(anonymise) {
        const T = monterImport();
        const globaux = {
            JSZip, File, Blob,
            travauxImport: T,
            travauxStockage: {
                obtenirFichiersGroupeActif: () => FICHIERS,
                // Des octets : le JSZip de Node ne lit pas un Blob (le navigateur, si).
                recupererBlob: async (id) => (id === 'f2' ? null : (id === 'f1' ? JPEG : PDF)),
                marquerExporte: () => {}
            },
            // L'écran : anonymisé si le mode l'est. La base : toujours les vraies fiches.
            obtenirDonneesSelonMode: (c) => (c === 'groupeEtudiants' ? (anonymise ? ANONYMES : ELEVES) : c === 'productions' ? PRODUCTIONS : []),
            db: { getSync: (c, d) => (c === 'groupeEtudiants' ? ELEVES : d), setSync: () => {} },
            cle: (c) => c,
            obtenirTrimestreActif: () => ({ id: 'a2026', nom: 'Automne 2026' }),
            genererFichierAnnote: async () => null
        };
        return chargerScript('js/travaux-archivage.js', globaux, {
            estModeAnonymisation: () => anonymise,
            addEventListener: () => {}, removeEventListener: () => {}
        }).travauxArchivage;
    }

    async function nomsDe(blob) {
        const zip = await JSZip.loadAsync(await blob.arrayBuffer());
        return Object.keys(zip.files).filter(n => !zip.files[n].dir).sort();
    }

    for (const anonymise of [false, true]) {
        it('envoi, mode anonymisé ' + (anonymise ? 'actif' : 'inactif') + ' : noms réels, relus par l\'import, production de la copie', async () => {
            const A = monterArchivage(anonymise);
            const envoi = await A.preparerEnvoiCopies({ productionId: 'prod-1' });
            expect(envoi.nom).toBe('copies_Artefact 1.zip');
            expect(envoi.nbCopies).toBe(2);
            expect(envoi.echecs).toHaveLength(1);   // f2 : blob absent, nommé, le reste part
            const noms = await nomsDe(envoi.blob);
            expect(noms).toHaveLength(2);
            const lus = noms.map(n => win.travauxImport.parserNomFichierLea(n));
            expect(lus.map(l => l.da).sort()).toEqual(['9000001', '9000002']);
            // La production écrite est celle où la copie est RANGÉE, pas celle de son ancien nom.
            expect(lus.every(l => l.nomProduction === 'Artefact 1')).toBe(true);
            expect(noms.join(' ')).toContain('Fictif_Tremblay_9000001');
            expect(noms.join(' ')).not.toMatch(/Élève|Autre_chose|_annote|\.json/);
            // La remise d'origine garde sa date et sa page.
            expect(noms.find(n => n.includes('9000002'))).toBe('O_Fictif_9000002_Artefact_1-p3_Remis_le_2026-12-01_08h00m00s.pdf');
        });
    }

    it('export ordinaire en anonymisé : ni nom ni DA (inchangé)', async () => {
        const A = monterArchivage(true);
        const { blob } = await A.exporterTravaux({ productionId: 'prod-1' });
        const noms = (await nomsDe(blob)).join(' | ');
        expect(noms).toContain('Élève 32');
        expect(noms).not.toMatch(/Fictif|9000001|9000002|IMG_/);
    });

    it('deux copies d\'un même élève pour la production : deux noms distincts', () => {
        const A = monterArchivage(false);
        const pris = new Set();
        const n1 = A._nomCopiePourEnvoi(FICHIERS[0], ELEVES, PRODUCTIONS, pris);
        const n2 = A._nomCopiePourEnvoi(FICHIERS[1], ELEVES, PRODUCTIONS, pris);
        expect(n1).not.toBe(n2);
        expect(n1).toContain('-p1_'); expect(n2).toContain('-p2_');
    });

    it('rien à envoyer : pas de fichier', async () => {
        const A = monterArchivage(false);
        expect((await A.preparerEnvoiCopies({ productionId: 'prod-3' })).blob).toBeNull();
    });
});
