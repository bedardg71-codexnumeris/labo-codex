// =======================================================================
// LE TRAIT DU STYLO, NET ET LISSÉ (23 déc. 2026, visé 1.287)
// =======================================================================
// Demande de Grégoire, après essai au Pencil sur son iPad (page « Essai du trait du Stylo ») : le rendu « Net et lissé ».
// Trois éléments, jugés ici dans la vraie application, sur un écran 2x simulé :
//   1. pleine finesse : les canevas d'annotation portent deux pixels par pixel CSS, et tout reste à sa place ;
//   2. trait lissé : un trait tremblé est moins haut, dessiné, que ses points ; ses deux bouts ne bougent pas ; le trait
//      en cours se dessine sur son propre canevas, puis passe tel quel sur celui des annotations ;
//   3. le point sans mouvement (le point du « i ») est gardé, enregistré et dessiné.
// Et l'export : le même trait lissé et le même point dans l'image annotée.
// Les traits posés AVANT (sans `largeurAuTrace`) gardent leur dessin : segments droits, point seul ignoré.
// ⚠ Chromium et WebKit simulent l'écran 2x ; l'iPad réel (mémoire, Pencil) n'est jugé par aucun banc.
// ⛔ Élève et production fictifs.

import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

test.use({ deviceScaleFactor: 2 });

async function monter(page) {
    page.on('dialog', (d) => d.dismiss().catch(() => {}));
    await page.goto(indexHtml); await page.waitForFunction(() => window.demarrageTermine === true);
    await page.waitForFunction(() => typeof window.db !== 'undefined' && window.db.ready && window.travauxUI && window.travauxStockage
        && window.travauxArchivage && window.travauxOutils && typeof window.executerActionEval === 'function'
        && typeof JSZip !== 'undefined' && window.jspdf && window.pdfjsLib, null, { timeout: 30000 });
    await page.evaluate(async () => {
        // security-ok: fixtures littérales du banc, aucune source externe.
        const T = 'ttrait', coursId = 'cours-trait';
        window.db.setSync('trimestres', [{ id: T, nom: 'Trimestre fictif', annee: 2026, session: 'A', actif: true }]);
        window.db.setSync('cours', [{ id: coursId, codeCours: 'FIC101', titre: 'Cours fictif' }]);
        window.db.setSync(T + '_groupesCours', [{ id: 'GCT', trimestreId: T, coursId, groupeNum: '01', pratiqueId: 'sommative', actif: true }]);
        window.db.setSync(T + '_groupeEtudiants', [{ da: 'FICTIF01', nom: 'Fictif', prenom: 'Alpha', groupe: '01', coursId, groupeCoursId: 'GCT' }]);
        window.db.setSync(T + '_productions', [{ id: 'P_FIC', titre: 'Production fictive', type: 'travail', ponderation: 10, groupeCoursId: 'GCT' }]);
        const base = { etudiantDA: 'FICTIF01', productionId: 'P_FIC', coursId, groupeCoursId: 'GCT', tailleFichier: 100, nombrePages: 1,
            stockage: 'indexeddb', thumbnailDataUrl: '', dateImport: '2026-12-01T12:00:00.000Z', dateModification: '2026-12-01T12:00:00.000Z',
            source: 'import-local', importePar: 'single', statut: 'present' };
        window.db.setSync(T + '_fichiersTravaux', [
            Object.assign({ id: 'FT_PNG', nomFichier: 'copie-fictive-a.png', typeMIME: 'image/png' }, base),
            Object.assign({ id: 'FT_PDF', nomFichier: 'copie-fictive-b.pdf', typeMIME: 'application/pdf' }, base)
        ]);
        window.trimestreActif = T;
        window.db.setSync('trimestreActif', T);
        window.db.setSync('infoCours', { id: coursId, codeCours: 'FIC101', groupe: '01', _groupeCoursId: 'GCT' });
        window.db.setSync('groupeCoursActif', { id: 'GCT', trimestreId: T });
        window.definirPreference('accompagnementActif', false);
        window.definirPreference('barreAnnotationDetachee', false);
        // Les copies : une page blanche, en PNG et en PDF.
        const cv = document.createElement('canvas'); cv.width = 800; cv.height = 1100;
        const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, 800, 1100);
        const png = await new Promise((ok) => cv.toBlob(ok, 'image/png'));
        const pdf = new window.jspdf.jsPDF({ unit: 'pt', format: [612, 792] }).output('blob');
        window.__blobsDuBanc = { FT_PNG: png, FT_PDF: pdf };
        const original = window.travauxStockage.recupererBlob;
        window.travauxStockage.recupererBlob = async function (id) {
            return Object.prototype.hasOwnProperty.call(window.__blobsDuBanc, id) ? window.__blobsDuBanc[id] : original.apply(this, arguments);
        };
        if (window.backupReminder) window.backupReminder.reporterApresMiseAJourDuCodex();
    });
}


async function ouvrirCopie(page) {
    await monter(page);
    await page.evaluate(() => window.afficherSection('evaluations'));
    await page.waitForFunction(() => !!document.querySelector('#section-evaluations.active') && window.travauxUI.getModeCourant() === 'annoter', null, { timeout: 10000 });
    // pause-gardee : l'initialisation du module, lancée à +100 ms (#761), ne laisse aucune trace dans le DOM.
    await page.evaluate(() => new Promise((r) => setTimeout(r, 400)));
    await page.evaluate(() => window.travauxUI.ouvrirFichier('FT_PNG'));
    await page.waitForFunction(() => window.travauxVisionneuse.getFichierActuel()?.id === 'FT_PNG' && window.travauxAnnotation.estActif()
        && document.getElementById('travaux-canvas-annotation')?.width > 100, null, { timeout: 15000 });
    await page.evaluate(() => { const o = document.getElementById('overlay-backup-reminder'); if (o) o.remove(); });
    await page.evaluate(() => { window.travauxOutils.setOutilActif('stylo'); window.travauxOutils.setEpaisseurActive(2); });
    // Les gestes du banc, en fractions de la page affichée. Un événement fabriqué n'a pas d'événements coalescés.
    await page.evaluate(() => {
        window.__geste = (type, fx, fy) => {
            const c = document.getElementById('travaux-canvas-annotation');
            const r = c.getBoundingClientRect();
            const init = { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'pen', isPrimary: true,
                pressure: type === 'pointerup' ? 0 : 0.5, buttons: type === 'pointerup' ? 0 : 1,
                clientX: r.left + fx * r.width, clientY: r.top + fy * r.height };
            if (type === 'pointermove') init.coalescedEvents = [new PointerEvent(type, init)];
            c.dispatchEvent(new PointerEvent(type, init));
        };
        // L'encre d'un canevas : nombre de pixels, et sa boîte en fractions du canevas.
        window.__encre = (c) => {
            if (!c || !c.width || !c.height) return { n: 0 };
            const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
            let n = 0, x1 = c.width, y1 = c.height, x2 = -1, y2 = -1;
            for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
                if (d[(y * c.width + x) * 4 + 3] > 40) { n++; if (x < x1) x1 = x; if (x > x2) x2 = x; if (y < y1) y1 = y; if (y > y2) y2 = y; }
            }
            return n ? { n, x1: x1 / c.width, y1: y1 / c.height, x2: (x2 + 1) / c.width, y2: (y2 + 1) / c.height } : { n: 0 };
        };
        window.__traits = () => (Object.values(window.travauxAnnotation.getAnnotationCourante().pages)[0] || { strokes: [] }).strokes;
    });
}

const ANNOTATION = () => window.__encre(document.getElementById('travaux-canvas-annotation'));
const EN_COURS = () => window.__encre(document.querySelector('.travaux-canvas-trait-en-cours'));

test('pleine finesse : sur un écran 2x, le canevas porte deux pixels par pixel CSS et le trait tombe sous le stylet', async ({ page }) => {
    test.setTimeout(60000);
    await ouvrirCopie(page);
    const tailles = await page.evaluate(() => {
        const a = document.getElementById('travaux-canvas-annotation'), s = document.getElementById('travaux-canvas-surligneur');
        const d = document.getElementById('travaux-canvas-document');
        const ra = a.getBoundingClientRect(), rd = d.getBoundingClientRect();
        return { dpr: window.devicePixelRatio, pxA: a.width, pxS: s.width, cssA: ra.width, cssH: ra.height, pxH: a.height, cssD: rd.width, hD: rd.height,
            gauche: ra.left - rd.left, haut: ra.top - rd.top };
    });
    expect(tailles.dpr, 'le banc simule un écran 2x').toBe(2);
    expect(tailles.cssA, 'le canevas d’annotation couvre la page affichée, pas plus').toBeCloseTo(tailles.cssD, 0);
    expect(tailles.cssH).toBeCloseTo(tailles.hD, 0);
    expect(Math.abs(tailles.gauche) + Math.abs(tailles.haut), 'il est posé sur la page').toBeLessThan(1);
    expect(tailles.pxA, 'deux pixels de canevas par pixel CSS').toBe(Math.round(tailles.cssA * 2));
    expect(tailles.pxH).toBe(Math.round(tailles.cssH * 2));
    expect(tailles.pxS, 'le canevas du surligneur suit').toBe(tailles.pxA);

    // Un trait horizontal de 0,30 à 0,70 de la largeur, à 0,40 de la hauteur : son encre est là, pas à la moitié.
    await page.evaluate(() => {
        window.__geste('pointerdown', 0.30, 0.40);
        for (let i = 1; i <= 20; i++) window.__geste('pointermove', 0.30 + i * 0.02, 0.40);
        window.__geste('pointerup', 0.70, 0.40);
    });
    const e = await page.evaluate(ANNOTATION);
    expect(e.n, 'le trait est dessiné').toBeGreaterThan(200);
    expect(e.x1, 'début du trait').toBeGreaterThan(0.29); expect(e.x1).toBeLessThan(0.31);
    expect(e.x2, 'fin du trait').toBeGreaterThan(0.69); expect(e.x2).toBeLessThan(0.71);
    expect((e.y1 + e.y2) / 2, 'hauteur du trait').toBeGreaterThan(0.395); expect((e.y1 + e.y2) / 2).toBeLessThan(0.405);
    const t = await page.evaluate(() => window.__traits()[0]);
    expect(t.points[0].x, 'le point enregistré est en fraction de la page').toBeCloseTo(0.30, 2);
    expect(t.largeurAuTrace, 'le trait porte la largeur de la page au tracé').toBeCloseTo(tailles.cssA, 0);

    // La sélection retrouve le trait là où il est (les mesures du module sont restées en pixels CSS).
    const restants = await page.evaluate(() => {
        window.travauxOutils.setOutilActif('selection');
        window.__geste('pointerdown', 0.50, 0.40); window.__geste('pointerup', 0.50, 0.40);
        window.travauxAnnotation.supprimerSelection();
        return window.__traits().length;
    });
    expect(restants, 'un toucher sur le trait le sélectionne : Supprimer l’enlève').toBe(0);
});

test('trait lissé : le trait en cours a son canevas, passe tel quel aux annotations, et son tremblé est adouci', async ({ page }) => {
    test.setTimeout(60000);
    await ouvrirCopie(page);
    // Un trait tremblé : il avance vers la droite en alternant de 3 px CSS au-dessus et au-dessous de sa ligne
    // (ses deux bouts sont sur la ligne : le lissage ne déplace pas les bouts).
    const hauteurCss = await page.evaluate(() => document.getElementById('travaux-canvas-annotation').getBoundingClientRect().height);
    const dy = 3 / hauteurCss;
    await page.evaluate((dy) => {
        window.__geste('pointerdown', 0.20, 0.50);
        for (let i = 1; i <= 60; i++) window.__geste('pointermove', 0.20 + i * 0.008, 0.50 + (i === 60 ? 0 : (i % 2 ? dy : -dy)));
    }, dy);
    const pendant = { annotation: await page.evaluate(ANNOTATION), enCours: await page.evaluate(EN_COURS) };
    expect(pendant.annotation.n, 'pendant le tracé, rien n’est encore posé sur le canevas des annotations').toBe(0);
    expect(pendant.enCours.n, 'le trait en cours se voit, sur son canevas').toBeGreaterThan(200);
    await page.evaluate(() => window.__geste('pointerup', 0.68, 0.50));
    const apres = { annotation: await page.evaluate(ANNOTATION), enCours: await page.evaluate(EN_COURS) };
    expect(apres.enCours.n, 'au lever du stylet, le canevas du trait en cours est vide').toBe(0);
    expect(apres.annotation.n, 'le trait posé a exactement l’encre du trait en cours').toBe(pendant.enCours.n);

    // Le même trait, privé de sa marque (comme un trait posé avant le 23 déc.) : segments droits, tremblé entier.
    const brut = await page.evaluate(() => {
        const t = window.__traits()[0]; const marque = t.largeurAuTrace; delete t.largeurAuTrace;
        window.travauxAnnotation.reRendreAnnotations();
        const e = window.__encre(document.getElementById('travaux-canvas-annotation'));
        t.largeurAuTrace = marque; window.travauxAnnotation.reRendreAnnotations();
        return e;
    });
    const lisse = await page.evaluate(ANNOTATION);
    expect(lisse.n, 'le redessin rend le trait posé, pixel pour pixel').toBe(apres.annotation.n);
    const hLisse = (lisse.y2 - lisse.y1) * hauteurCss, hBrut = (brut.y2 - brut.y1) * hauteurCss;
    console.log('hauteur du trait tremblé, px CSS →', JSON.stringify({ brut: hBrut, lisse: hLisse }));
    expect(hBrut, 'sans lissage, le tremblé de ±3 px se voit en entier').toBeGreaterThan(7.5);
    expect(hLisse, 'lissé, le tremblé est adouci de plus de la moitié').toBeLessThan(hBrut * 0.5);
    expect(lisse.x1, 'le début du trait n’a pas bougé').toBeCloseTo(brut.x1, 2);
    expect(lisse.x2, 'la fin du trait n’a pas bougé').toBeCloseTo(brut.x2, 2);
});

test('le point du « i » : un toucher sans mouvement est gardé, dessiné, tient au redessin, et Annuler l’enlève', async ({ page }) => {
    test.setTimeout(60000);
    await ouvrirCopie(page);
    await page.evaluate(() => { window.__geste('pointerdown', 0.40, 0.30); });
    expect((await page.evaluate(EN_COURS)).n, 'le point se voit dès que le stylet touche la page').toBeGreaterThan(4);
    await page.evaluate(() => { window.__geste('pointerup', 0.40, 0.30); });
    const traits = await page.evaluate(() => window.__traits().map((t) => ({ points: t.points.length, lisse: t.largeurAuTrace > 0 })));
    expect(traits, 'le point est un trait d’un seul point').toEqual([{ points: 1, lisse: true }]);
    const e = await page.evaluate(ANNOTATION);
    expect(e.n, 'le point est dessiné').toBeGreaterThan(4);
    expect(e.n, 'c’est un point, pas une tache').toBeLessThan(200);
    expect((e.x1 + e.x2) / 2).toBeCloseTo(0.40, 2);
    expect((e.y1 + e.y2) / 2).toBeCloseTo(0.30, 2);

    await page.evaluate(() => window.travauxAnnotation.reRendreAnnotations());
    expect((await page.evaluate(ANNOTATION)).n, 'il tient au redessin').toBe(e.n);
    await page.evaluate(() => window.travauxAnnotation.annuler());
    expect((await page.evaluate(ANNOTATION)).n, 'Annuler l’enlève').toBe(0);
    expect(await page.evaluate(() => window.__traits().length)).toBe(0);

    // Un point seul SANS la marque (il n'en existe pas dans le stock : ils étaient jetés) reste ignoré.
    const ancien = await page.evaluate(() => {
        window.__traits().push({ id: 'S_ancien', tool: 'stylo', color: '#1565c0', lineWidth: 2, opacity: 1, points: [{ x: 0.5, y: 0.5, pressure: 0.5 }] });
        window.travauxAnnotation.reRendreAnnotations();
        return window.__encre(document.getElementById('travaux-canvas-annotation')).n;
    });
    expect(ancien, 'un trait d’un point sans la marque ne dessine rien, comme avant').toBe(0);
});

/** Dans la page : pour chaque version annotée du ZIP, les pixels encrés de chaque zone. */
const MESURER = async ({ b64Zip, zones }) => {
    const z = await JSZip.loadAsync(Uint8Array.from(atob(b64Zip), (c) => c.charCodeAt(0)));
    const sortie = {};
    for (const nom of Object.keys(z.files)) {
        if (z.files[nom].dir || !/_annote.*\.(jpe?g|png|pdf)$/i.test(nom)) continue;
        const octets = await z.file(nom).async('uint8array');
        const c = document.createElement('canvas');
        if (/\.pdf$/i.test(nom)) {
            const doc = await pdfjsLib.getDocument({ data: octets }).promise;
            const p = await doc.getPage(1);
            const v = p.getViewport({ scale: 1 });
            c.width = v.width; c.height = v.height;
            await p.render({ canvasContext: c.getContext('2d'), viewport: v }).promise;
        } else {
            const img = new Image();
            await new Promise((ok, ko) => { img.onload = ok; img.onerror = ko; img.src = URL.createObjectURL(new Blob([octets])); });
            c.width = img.width; c.height = img.height;
            c.getContext('2d').drawImage(img, 0, 0);
        }
        const ctx = c.getContext('2d');
        const encres = {};
        for (const [cle, r] of Object.entries(zones)) {
            const x = Math.round(r.x1 * c.width), y = Math.round(r.y1 * c.height);
            const d = ctx.getImageData(x, y, Math.round((r.x2 - r.x1) * c.width), Math.round((r.y2 - r.y1) * c.height)).data;
            let n = 0;
            for (let k = 0; k < d.length; k += 4) if (d[k] < 200 || d[k + 1] < 200 || d[k + 2] < 200) n++;
            encres[cle] = n;
        }
        sortie[nom.split('/').pop()] = encres;
    }
    return sortie;
};


test('à l’export : l’image annotée porte le même trait lissé et le point, et un ancien trait garde son dessin', async ({ page }) => {
    test.setTimeout(120000);
    await monter(page);
    const ZONES = { lisse: { x1: 0.05, y1: 0.25, x2: 0.95, y2: 0.35 }, ancien: { x1: 0.05, y1: 0.45, x2: 0.95, y2: 0.55 }, point: { x1: 0.35, y1: 0.65, x2: 0.45, y2: 0.75 } };
    await page.evaluate(() => {
        // Un trait tremblé (±3 px sur une page tracée à 800 px de large, de 1 100 px de haut), posé deux fois : avec
        // la marque du lissage, puis sans (trait d'avant le 23 déc.). Et un point seul.
        const tremble = (y) => Array.from({ length: 61 }, (_, i) => ({ x: 0.2 + i * 0.008, y: y + (i === 0 || i === 60 ? 0 : (i % 2 ? 3 : -3) / 1100), pressure: 0.5 }));
        const page0 = { shapes: [], textAnnotations: [], stickers: [], strokes: [
            { id: 'S_1', tool: 'stylo', color: '#1565c0', lineWidth: 2, opacity: 1, largeurAuTrace: 800, points: tremble(0.30) },
            { id: 'S_2', tool: 'stylo', color: '#1565c0', lineWidth: 2, opacity: 1, points: tremble(0.50) },
            { id: 'S_3', tool: 'stylo', color: '#1565c0', lineWidth: 2, opacity: 1, largeurAuTrace: 800, points: [{ x: 0.40, y: 0.70, pressure: 0.5 }] }
        ] };
        window.travauxStockage.sauvegarderAnnotationFichier({ id: 'ANN_FT_PNG', fichierId: 'FT_PNG', pages: { 0: page0 } });
        window.travauxStockage.sauvegarderAnnotationFichier({ id: 'ANN_FT_PDF', fichierId: 'FT_PDF', pages: { 0: page0 } });
    });
    const r = await page.evaluate(async () => {
        const r = await window.travauxArchivage.exporterTravaux({ da: 'FICTIF01' });
        const o = new Uint8Array(await r.blob.arrayBuffer());
        let bin = '';
        for (let i = 0; i < o.length; i += 0x8000) bin += String.fromCharCode.apply(null, o.subarray(i, i + 0x8000));
        return { b64Zip: btoa(bin), echecs: r.echecs };
    });
    expect(r.echecs).toEqual([]);
    const mesures = await page.evaluate(MESURER, { b64Zip: r.b64Zip, zones: ZONES });
    console.log('export →', JSON.stringify(mesures));
    const fichiers = Object.keys(mesures);
    expect(fichiers.length, 'deux versions annotées : l’image et le PDF').toBe(2);
    for (const f of fichiers) {
        expect(mesures[f].point, `${f} : le point est dans l’export`).toBeGreaterThan(2);
        expect(mesures[f].lisse, `${f} : le trait lissé est dans l’export`).toBeGreaterThan(100);
        // Le trait lissé suit une ligne presque droite : il porte nettement moins d'encre que le même trait en dents de scie.
        expect(mesures[f].lisse, `${f} : le trait lissé (${mesures[f].lisse}) pèse moins que l’ancien, en dents de scie (${mesures[f].ancien})`).toBeLessThan(mesures[f].ancien * (/\.pdf$/.test(f) ? 0.95 : 0.85)); // le PDF est relu à 612 points de large : traits fins, écart moindre
    }
});
