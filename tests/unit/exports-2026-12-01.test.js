/**
 * CORRECTIF DU 1er DÉC. 2026 — TROIS DÉFAUTS D'EXPORT ET UN DÉFAUT D'IMPORT, VÉCUS PAR GRÉGOIRE SUR L'IPAD.
 *
 *  A (#1337) · le PDF d'une seule rétroaction, ouvert dans son onglet, perdait son nom (« Unknown » à « Enregistrer
 *      dans Fichiers ») et son adresse `blob:` était rendue par une minuterie d'une minute (« WebKitBlobResource
 *      erreur 1 »). Tenu ici : le PDF reste offert sous son nom jusqu'au prochain export ou à la sortie de la
 *      section ; l'adresse n'est jamais rendue par une minuterie.
 *  B (#1338) · le partage du codex portait un `title` de 16 caractères, qu'iPadOS enregistrait comme un second
 *      fichier « texte.txt ». Tenu ici : l'appel de partage ne porte que `files`.
 *  C (#1339) · l'import d'une cartouche depuis un .txt avalait le pied du fichier dans le dernier commentaire.
 *      Tenu ici : une ligne de filets clôt le commentaire ; un commentaire sur plusieurs lignes reste entier.
 *  D (#1340) · tenu à l'écran par tests/integration/exports-2026-12-01.spec.js (une mise en page ne se mesure pas ici).
 *
 * Données manifestement fictives (règle 6).
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';
import { chargerCodex } from './_helpers/charger-codex.js';

afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

/* ------------------------------------------------------------------ A */

const ELEVES = [{ da: '2300001', nom: 'Fictifun', prenom: 'Ana' }];

function monterArchivage({ anonyme = false } = {}) {
    const telecharges = [];
    const annonces = [];
    const fauxWindow = {
        addEventListener: () => {}, removeEventListener: () => {},
        dispatchEvent: (ev) => { annonces.push(ev.type); },
        dasElevesSupprimes: () => new Set(),
        estModeAnonymisation: () => anonyme,
        open: () => ({ document: null, closed: false, location: { href: 'about:blank' }, close() { this.closed = true; } }),
        getComputedStyle: () => ({ getPropertyValue: () => '', fontFamily: 'system-ui' })
    };
    const document = {
        body: { classList: { contains: () => false } },
        getElementById: () => null, querySelector: () => null, querySelectorAll: () => [],
        createElement: (t) => ({ tagName: t, click() { if (this.download) telecharges.push({ nom: this.download, href: this.href }); }, style: {} }),
        addEventListener: () => {}, removeEventListener: () => {}
    };
    const eleves = anonyme ? [{ da: '2300001', nom: '', prenom: 'Élève 3' }] : ELEVES;
    const win = chargerScript('js/travaux-archivage.js', {
        db: { get: async () => null, getSync: (_k, d) => d, set: async () => {}, setSync: () => {} },
        cle: (k) => k,
        document,
        echapperHtml: (s) => String(s == null ? '' : s),
        obtenirDonneesSelonMode: (k) => ({ groupeEtudiants: eleves, evaluationsSauvegardees: [{ id: 'E1', etudiantDA: '2300001', productionId: 'P1', verrouillee: true }], productions: [{ id: 'P1', titre: 'Analyse fictive' }] })[k] || [],
        obtenirEtudiantsCoursActif: () => eleves,
        sauvegarderDonneesSelonMode: () => true,
        obtenirTrimestreActif: () => null,
        requestAnimationFrame: (f) => f(),
        CustomEvent: function (type, init) { this.type = type; this.detail = init && init.detail; },
        travauxStockage: { obtenirFichiersGroupeActif: () => [], obtenirFichiersAffiches: () => [], obtenirCorbeille: () => [], obtenirAnnotationFichier: () => null },
        travauxResolution: { trouverFichierPourEvaluation: () => null },
        travauxExportPDF: {
            genererDocPDF: async () => ({ doc: { output: () => new Blob(['%PDF-1.4'], { type: 'application/pdf' }) }, synthese: { ajoutee: true } }),
            genererDocSyntheseSeule: async () => ({ doc: { output: () => new Blob(['%PDF-1.4'], { type: 'application/pdf' }) }, synthese: { ajoutee: true } })
        },
        alert: () => {},
        JSZip: function () { this.file = () => {}; this.generateAsync = async () => new Blob(['zip']); }
    }, fauxWindow);
    return { archivage: win.travauxArchivage, telecharges, annonces };
}

/** Compte les adresses créées et rendues, sans toucher au vrai `URL`. */
function espionnerAdresses() {
    const creees = [];
    const rendues = [];
    vi.spyOn(URL, 'createObjectURL').mockImplementation(() => { const u = 'blob:fictif/' + (creees.length + 1); creees.push(u); return u; });
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation((u) => { rendues.push(u); });
    return { creees, rendues };
}

describe('A (#1337) — le PDF montré dans l\'onglet reste tenu, et se télécharge sous son nom', () => {
    it('après « Exporter pour Léa » d\'un seul PDF : la carte l\'offre, sous le nom du ZIP (Nom_DA_production_Evalue.pdf)', async () => {
        espionnerAdresses();
        const { archivage, telecharges, annonces } = monterArchivage();
        await archivage.lancerExportLea('P1', '2300001', false);
        expect(archivage.pdfDansLOnglet.courant()).toEqual({ nom: 'Fictifun_2300001_Analyse-fictive_Evalue.pdf', anonyme: false });
        expect(annonces).toContain('travaux-pdf-dans-onglet');
        expect(telecharges).toEqual([]);                       // l'onglet l'a reçu : rien n'est téléchargé d'office
        expect(archivage.pdfDansLOnglet.telecharger()).toBe(true);
        expect(telecharges.map((t) => t.nom)).toEqual(['Fictifun_2300001_Analyse-fictive_Evalue.pdf']);
    });

    it('en anonymisation : le nom anonyme seul, et la carte le sait (son message s\'arrête avant « le nom et le DA »)', async () => {
        espionnerAdresses();
        const { archivage } = monterArchivage({ anonyme: true });
        await archivage.lancerExportLea('P1', '2300001', false);
        const tenu = archivage.pdfDansLOnglet.courant();
        expect(tenu.anonyme).toBe(true);
        expect(tenu.nom).not.toContain('2300001');
    });

    it('l\'adresse de l\'onglet n\'est PAS rendue par une minuterie : une heure plus tard, elle tient encore', async () => {
        vi.useFakeTimers();
        const { rendues } = espionnerAdresses();
        const { archivage } = monterArchivage();
        const onglet = archivage.ongletDuPdf.ouvrir('2300001');
        expect(archivage.ongletDuPdf.montrer(onglet, new Blob(['%PDF']), 'Fictifun_2300001_X_Evalue.pdf')).toBe(true);
        expect(onglet.location.href).toBe('blob:fictif/1');
        vi.advanceTimersByTime(60 * 60 * 1000);
        expect(rendues).toEqual([]);
    });

    it('le prochain export rend l\'adresse et le PDF : la carte n\'offre plus rien', async () => {
        const { rendues } = espionnerAdresses();
        const { archivage, telecharges } = monterArchivage();
        await archivage.lancerExportLea('P1', '2300001', false);
        archivage.ongletDuPdf.ouvrir('2300001');               // l'export suivant ouvre son onglet
        expect(rendues).toEqual(['blob:fictif/1']);
        expect(archivage.pdfDansLOnglet.courant()).toBeNull();
        expect(archivage.pdfDansLOnglet.telecharger()).toBe(false);
        expect(telecharges).toEqual([]);
    });

    it('la sortie de la section : le PDF n\'est plus offert ; l\'adresse d\'un onglet encore ouvert tient jusqu\'au prochain export', async () => {
        const { rendues } = espionnerAdresses();
        const { archivage } = monterArchivage();
        await archivage.lancerExportLea('P1', '2300001', false);
        archivage.pdfDansLOnglet.quitter();
        expect(archivage.pdfDansLOnglet.courant()).toBeNull();
        expect(rendues).toEqual([]);                            // l'onglet est encore ouvert
        archivage.pdfDansLOnglet.oublier();                     // le prochain export
        expect(rendues).toEqual(['blob:fictif/1']);
    });

    it('la sortie de la section, l\'onglet déjà fermé : l\'adresse est rendue tout de suite', () => {
        const { rendues } = espionnerAdresses();
        const { archivage } = monterArchivage();
        const onglet = archivage.ongletDuPdf.ouvrir('2300001');
        archivage.ongletDuPdf.montrer(onglet, new Blob(['%PDF']), 'x.pdf', { lea: true });
        onglet.close();
        archivage.pdfDansLOnglet.quitter();
        expect(rendues).toEqual(['blob:fictif/1']);
    });

    it('« Dossier PDF » et « Exporter le PDF » (sans `lea`) : l\'adresse est tenue, mais la carte Léa n\'offre rien', () => {
        espionnerAdresses();
        const { archivage } = monterArchivage();
        const onglet = archivage.ongletDuPdf.ouvrir('2300001');
        archivage.ongletDuPdf.montrer(onglet, new Blob(['%PDF']), 'x.pdf');
        expect(archivage.pdfDansLOnglet.courant()).toBeNull();
    });
});

/* ------------------------------------------------------------------ B */

describe('B (#1338) — le partage du codex ne porte que le fichier', () => {
    it('`navigator.share` reçoit `files` seul : ni `title` ni `text` (iPadOS en faisait un « texte.txt »)', async () => {
        const partages = [];
        vi.stubGlobal('navigator', { canShare: (d) => !!(d && d.files && d.files.length === 1), share: async (d) => { partages.push(d); } });
        const win = chargerCodex();
        const rendu = await win.Codex.sauvegarder(new Blob(['PK'], { type: 'application/zip' }), 'codex-fictif.zip', {});
        expect(rendu.methode).toBe('share');
        expect(partages).toHaveLength(1);
        expect(Object.keys(partages[0])).toEqual(['files']);
        expect(partages[0].files).toHaveLength(1);
        expect(partages[0].files[0].name).toBe('codex-fictif.zip');
    });
});

/* ------------------------------------------------------------------ C */

const CRITERES = [{ id: 'CR_1', nom: 'Structure' }, { id: 'CR_2', nom: 'Rigueur' }];
const NIVEAUX = [{ code: 'I' }, { code: 'D' }, { code: 'M' }, { code: 'E' }];

const elementFictif = () => ({ innerHTML: '', textContent: '', value: '', style: {}, dataset: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    querySelector: () => null, querySelectorAll: () => [], appendChild() {}, addEventListener() {}, setAttribute() {}, removeAttribute() {} });

/** Importe `texte` comme un fichier .txt dans une cartouche ouverte ; rend ses commentaires et le compte annoncé. */
async function importerTxt(texte) {
    const cartouche = { id: 'CART_1', criteres: CRITERES, niveaux: NIVEAUX, commentaires: {} };
    let fini;
    const termine = new Promise((r) => { fini = r; });
    const annonces = [];
    const win = chargerScript('js/cartouches.js', {
        db: { get: async () => null, getSync: (k, d) => (d !== undefined ? d : null), set: async () => {}, setSync: () => {} },
        cle: (k) => 'a2026_' + k,
        echapperHtml: (t) => String(t == null ? '' : t),
        alert: (m) => { annonces.push('alerte : ' + m); fini(); }, confirm: () => true,
        // #1059 : la cartouche du banc n'est pas en base, l'annonce est donc l'avis « pas encore enregistrés ».
        notifications: { succes: (m) => { annonces.push(m); fini(); }, warning: (m) => { annonces.push(m); fini(); }, erreur: () => {}, info: () => {} },
        modifierEtAnnoncer: async () => undefined,
        cartoucheActuel: cartouche,
        calculerPourcentageComplete: async () => {},
        event: { target: {} },
        FileReader: function () { this.readAsText = (f) => { this.onload({ target: { result: f.contenu } }); }; },
        // La matrice se redessine après l'import : un élément d'écran quelconque lui suffit.
        document: { getElementById: () => elementFictif(), querySelector: () => null, querySelectorAll: () => [], addEventListener() {},
                    createElement: () => elementFictif() }
    });
    win.importerCartoucheDepuisTxt({ target: { files: [{ contenu: texte }], value: '' } });
    await termine;
    return { commentaires: cartouche.commentaires, annonces, win };
}

const FILET = '═'.repeat(60);

describe('C (#1339) — l\'import d\'une cartouche depuis un .txt s\'arrête avant le pied du fichier', () => {
    it('LE CAS DE GRÉGOIRE : le dernier commentaire ne porte pas « ═══ FIN DU CARTOUCHE ═══ »', async () => {
        const { commentaires, annonces } = await importerTxt([
            '## STRUCTURE',
            '**STRUCTURE (I)** : Le plan reste à bâtir.',
            '## RIGUEUR',
            '**RIGUEUR (E)** : Chaque affirmation est appuyée.',
            '',
            FILET,
            'FIN DU CARTOUCHE - ARTEFACT N°4',
            FILET
        ].join('\n'));
        expect(commentaires.CR_2_E).toBe('Chaque affirmation est appuyée.');
        expect(commentaires.CR_1_I).toBe('Le plan reste à bâtir.');
        expect(annonces).toEqual(['2 commentaires importés, pas encore enregistrés']);   // le compte reste juste
    });

    it('un commentaire sur plusieurs lignes reste entier', async () => {
        const { commentaires } = await importerTxt([
            '## STRUCTURE',
            '**STRUCTURE (M)** : Le plan est clair.',
            'Les transitions portent le raisonnement.',
            'La conclusion revient sur la question.',
            '**STRUCTURE (E)** : Tout se tient.'
        ].join('\n'));
        expect(commentaires.CR_1_M).toBe('Le plan est clair. Les transitions portent le raisonnement. La conclusion revient sur la question.');
        expect(commentaires.CR_1_E).toBe('Tout se tient.');
    });

    it('un filet AU MILIEU du fichier : ce qui le suit est ignoré jusqu\'au prochain « ## » ou « **Critère (N)** »', async () => {
        const { commentaires } = await importerTxt([
            '## STRUCTURE',
            '**STRUCTURE (I)** : Le plan reste à bâtir.',
            '=====',
            'NOTE DE TRAVAIL FICTIVE',
            '=====',
            '**STRUCTURE (D)** : Le plan se dessine.',
            '________',
            'autre note fictive',
            '## RIGUEUR',
            '**RIGUEUR (M)** : Les appuis sont justes.'
        ].join('\n'));
        expect(commentaires).toEqual({ CR_1_I: 'Le plan reste à bâtir.', CR_1_D: 'Le plan se dessine.', CR_2_M: 'Les appuis sont justes.' });
    });

    it('ce qu\'est une ligne de filets : au moins trois caractères de filet, et rien d\'autre', async () => {
        const { win } = await importerTxt('## STRUCTURE\n**STRUCTURE (I)** : x');
        ['═══', '=====', '---', '___', '***', '───', '═=-_*─', '  ═════  '].forEach((l) => expect(win.estLigneDeFilets(l), l).toBe(true));
        ['══', '--', '', '═══ FIN ═══', 'FIN', '- - -', '**STRUCTURE (I)** : x', '1 - 2 = -1'].forEach((l) => expect(win.estLigneDeFilets(l), l).toBe(false));
    });
});
