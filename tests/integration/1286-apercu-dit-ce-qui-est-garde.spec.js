import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ouvrirCopie } from './harness/banc-copie-annotation.js';

// =======================================================================
// #1286 — L'APERÇU D'ÉVALUATION › PRÉPARER DIT CE QUE L'IMPORT GARDE
// =======================================================================
//
// Vécu par Grégoire le 18 nov. 2026 : l'Aperçu annonçait 2550 x 3300 et 2,4 Mo pour une photo
// gardée à 1082 x 1400 et 226 Ko. Il annonçait les dimensions de « Rés. max. » ; l'import
// plafonne ensuite une photo gardée SEULE à 1 400 px, et pas une photo RÉUNIE à d'autres en PDF.
//
// L'invariant : ce que la colonne « Aperçu » annonce d'un fichier est ce qu'on relit en stock
// après le VRAI import (`_executerImportPipeline`), dans les trois cas : photo seule, photos
// réunies, PDF. Les photos sont deux vraies photos de copies fictives (tests/fixtures).
// Le stockage est une mémoire du banc (WebKit refuse les blobs en IndexedDB sous file://).

const ici = path.dirname(fileURLToPath(import.meta.url));
const photo = (nom) => fs.readFileSync(path.join(ici, '..', 'fixtures', 'perspective-coins', nom)).toString('base64');

async function importer(page, dpi) {
    const suivi = await ouvrirCopie(page);
    const r = await page.evaluate(async ([loutre, tapir, dpiVoulu]) => {
        // La CSP refuse `fetch` d'une data URL : les octets sont décodés à la main.
        const blobDe = async (b64) => new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], { type: 'image/jpeg' });
        const grande = await blobDe(loutre), autre = await blobDe(tapir);
        const { jsPDF } = window.jspdf;
        const texte = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'letter' });
        texte.text('Production fictive, tapée au clavier.', 72, 100);
        const pdf = texte.output('blob');
        const petite = await new Promise((res) => { const cv = document.createElement('canvas'); cv.width = 900; cv.height = 1200;
            const cx = cv.getContext('2d'); cx.fillStyle = '#f4f1ea'; cx.fillRect(0, 0, 900, 1200); cx.fillStyle = '#223'; cx.fillRect(100, 100, 500, 40); cv.toBlob(res, 'image/jpeg', 0.9); });

        const stock = new Map();
        window.travauxStockage.stockerBlob = async (id, blob) => { stock.set(id, blob); };

        const nom = (eleve, da, s) => 'Fictivenom_' + eleve + '_' + da + '_Devoir_1__Remis_le_2026-11-02_10h00m0' + s + 's';
        window.travauxImport.viderFileDAttente();
        window.travauxImport.ajouterFichiersEnAttente([
            new File([grande], nom('Alma', 9000001, 1) + '.jpg', { type: 'image/jpeg' }),      // photo seule
            new File([grande], nom('Basile', 9000002, 2) + '.jpg', { type: 'image/jpeg' }),    // deux photos réunies
            new File([autre], nom('Basile', 9000002, 3) + '.jpg', { type: 'image/jpeg' }),
            new File([pdf], nom('Clara', 9000003, 4) + '.pdf', { type: 'application/pdf' }),   // PDF seul
            new File([petite], nom('Denis', 9000004, 5) + '.jpg', { type: 'image/jpeg' })      // petite photo seule
        ]);
        const file = () => window.travauxImport.obtenirFileDAttente();
        for (let i = 0; i < 300 && !file().every((f) => f.estPDF ? f.definitionPDF : f.largeurOriginale); i++) await new Promise((res) => setTimeout(res, 100));
        window.travauxUI.afficherImport();
        const choix = document.getElementById('pipeline-opt-dpi');
        choix.value = String(dpiVoulu);
        choix.dispatchEvent(new Event('change', { bubbles: true }));
        await new Promise((res) => setTimeout(res, 900));   // le rafraîchissement différé des aperçus
        const conteneur = document.getElementById('evaluations-contenu-import');
        const annonces = file().map((f, i) => ({
            nom: f.nomFichier,
            lignes: Array.from(conteneur.querySelectorAll('#pipeline-res-cible-' + i + ' .pipeline-meta-ligne')).map((l) => l.textContent.trim()),
            poids: conteneur.querySelector('#pipeline-taille-cible-' + i).textContent.trim()
        }));

        await window.travauxUI._executerImportPipeline();

        const gardes = [];
        for (const m of window.db.getSync(window.cle('fichiersTravaux')).filter((x) => /^Fictivenom_/.test(x.nomFichier))) {
            const blob = stock.get(m.id);
            const g = { nom: m.nomFichier, type: m.typeMIME, octets: blob.size, images: [] };
            if (m.typeMIME === 'application/pdf') {
                const dims = window.PdfImagePerdue.dimensionsDesImages(new Uint8Array(await blob.arrayBuffer())) || [];
                g.images = dims.map((d) => [d.largeur, d.hauteur]);
            } else {
                const b = await createImageBitmap(blob);
                g.images = [[b.width, b.height]];
            }
            gardes.push(g);
        }
        return { annonces, gardes, pdfOctets: pdf.size };
    }, [photo('loutre-pleine-image.jpg'), photo('tapir-sur-le-bureau.jpg'), dpi]);
    return { r, suivi };
}

const dims = (ligne) => ligne.split(' x ').map(Number);
// « environ 226,4 Ko » → octets
const octets = (poids) => { const m = poids.match(/([\d\s.,]+)\s*(o|Ko|Mo)/); return parseFloat(m[1].replace(/\s/g, '').replace(',', '.')) * { o: 1, Ko: 1024, Mo: 1024 * 1024 }[m[2]]; };

test.describe('#1286 — l’Aperçu annonce ce qui est gardé', () => {
    test.setTimeout(120000);

    test('photo seule, photos réunies et PDF : la dimension annoncée est celle du fichier en stock (250 ppp)', async ({ page }) => {
        const { r, suivi } = await importer(page, 250);
        const annonce = (bout) => r.annonces.find((a) => a.nom.includes(bout));
        const garde = (bout) => r.gardes.find((g) => g.nom.includes(bout));

        // Photo seule : plafonnée à 1 400 px, et l'écran le dit.
        const seule = annonce('Alma'), seuleGardee = garde('Alma');
        expect(seuleGardee.type).toBe('image/jpeg');
        expect(dims(seule.lignes[0])).toEqual(seuleGardee.images[0]);
        expect(seuleGardee.images[0]).toEqual([1082, 1400]);
        expect(seule.lignes[1]).toBe('(seule : 1400 px max.)');
        expect(seule.poids).toMatch(/^environ /);
        expect(seuleGardee.octets / octets(seule.poids)).toBeGreaterThan(0.75);
        expect(seuleGardee.octets / octets(seule.poids)).toBeLessThan(1.3);

        // Photos réunies : un seul PDF, chaque page à la dimension annoncée, au-dessus du plafond.
        const reunies = r.annonces.filter((a) => a.nom.includes('Basile'));
        const pdfReuni = garde('Basile');
        expect(reunies.length).toBe(2);
        expect(pdfReuni.type).toBe('application/pdf');
        expect(pdfReuni.images).toEqual(reunies.map((a) => dims(a.lignes[0])));
        expect(pdfReuni.images).toEqual([[2550, 3300], [2750, 3667]]);   // plus de 2 500 px : gabarit 11 x 17 po
        reunies.forEach((a) => { expect(a.lignes[1]).toBe('(réuni en un seul PDF)'); expect(a.poids).toMatch(/^environ /); });
        const somme = reunies.reduce((s, a) => s + octets(a.poids), 0);
        expect(pdfReuni.octets / somme).toBeGreaterThan(0.75);
        expect(pdfReuni.octets / somme).toBeLessThan(1.3);

        // PDF seul : rien n'est touché, et son poids n'est pas une estimation.
        const pdf = annonce('Clara');
        expect(pdf.lignes[pdf.lignes.length - 1]).toBe('(aucun traitement)');
        expect(pdf.poids).not.toMatch(/environ/);
        expect(garde('Clara').octets).toBe(r.pdfOctets);

        // Petite photo seule : sous le plafond, elle garde ses dimensions, sans mention du plafond.
        const petite = annonce('Denis');
        expect(dims(petite.lignes[0])).toEqual(garde('Denis').images[0]);
        expect(petite.lignes.length).toBe(1);

        expect(suivi.erreurs).toEqual([]);
    });

    test('sans « Rés. max. », la photo seule reste plafonnée et les photos réunies gardent leurs pixels', async ({ page }) => {
        const { r } = await importer(page, 0);
        const annonce = (bout) => r.annonces.find((a) => a.nom.includes(bout));
        const garde = (bout) => r.gardes.find((g) => g.nom.includes(bout));
        expect(dims(annonce('Alma').lignes[0])).toEqual(garde('Alma').images[0]);
        expect(garde('Alma').images[0]).toEqual([1082, 1400]);
        expect(garde('Basile').images).toEqual([[2550, 3300], [3024, 4032]]);
        expect(garde('Basile').images).toEqual(r.annonces.filter((a) => a.nom.includes('Basile')).map((a) => dims(a.lignes[0])));
    });
});
