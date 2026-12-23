// =======================================================================
// #1375 — UN TRAIT POSÉ GARDE SON ÉPAISSEUR (23 déc. 2026)
// =======================================================================
// Symptôme vécu par Grégoire (signalé le 16 déc., repris le 23) : un trait de stylo déjà posé change d'épaisseur selon
// l'outil et l'épaisseur choisis ENSUITE dans la barre. Cause : `calculerEpaisseurPression` (js/travaux-outils.js)
// lisait l'outil actif et l'épaisseur active au lieu de ceux du trait ; le redessin de l'écran
// (js/travaux-annotation.js) et l'export (js/travaux-export-pdf.js) l'appelaient pour chaque point.
//
// Deux essais, dans la vraie application :
//   1. à l'écran : un trait tracé au stylet (épaisseur 4) est compté en pixels en direct, puis après redessin sous le
//      Stylo, sous le Surligneur, sous le Stylo réglé à 1 : le compte ne bouge pas ;
//   2. à l'export : la même production annotée (un trait de stylo, un trait de surligneur) est exportée trois fois,
//      la barre dans trois états : les versions annotées (image et PDF) portent la même encre.
// Mesures du 23 déc. sur main (080b6e4b0), Chromium, avant le correctif. Écran : 1 519 pixels en direct, 2 895 au
// redessin, 11 496 sous le Surligneur, 857 sous le Stylo à 1. Export en image, trait à 4 : 5 180 pixels sous le Stylo à 4,
// 21 300 sous le Surligneur, 1 284 sous le Stylo à 1 ; le PDF dérive de la même façon. Après : 1 519 partout à l'écran,
// 2 576 partout à l'export.
// ⛔ Élève et production fictifs.

import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

/** Les trois états de la barre sous lesquels un trait posé doit rester le même. */
const ETATS = [
    { nom: 'Stylo à 4', outil: 'stylo', epaisseur: 4 },
    { nom: 'Surligneur', outil: 'surligneur', epaisseur: null },
    { nom: 'Stylo à 1', outil: 'stylo', epaisseur: 1 }
];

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

/** Met la barre dans un état : l'outil, puis son épaisseur. */
async function reglerBarre(page, etat) {
    await page.evaluate((etat) => {
        window.travauxOutils.setOutilActif(etat.outil);
        if (etat.epaisseur) window.travauxOutils.setEpaisseurActive(etat.epaisseur);
    }, etat);
}

test('à l’écran : un trait de stylo posé à 4 garde ses pixels sous le Stylo, sous le Surligneur, puis sous le Stylo à 1', async ({ page }) => {
    test.setTimeout(60000);
    await monter(page);
    await page.evaluate(() => window.afficherSection('evaluations'));
    await page.waitForFunction(() => !!document.querySelector('#section-evaluations.active') && window.travauxUI.getModeCourant() === 'annoter', null, { timeout: 10000 });
    // pause-gardee : l'initialisation du module, lancée à +100 ms (#761), ne laisse aucune trace dans le DOM.
    await page.evaluate(() => new Promise((r) => setTimeout(r, 400)));
    await page.evaluate(() => window.travauxUI.ouvrirFichier('FT_PNG'));
    await page.waitForFunction(() => window.travauxVisionneuse.getFichierActuel()?.id === 'FT_PNG' && window.travauxAnnotation.estActif()
        && document.getElementById('travaux-canvas-annotation')?.width > 100, null, { timeout: 15000 });
    await page.evaluate(() => { const o = document.getElementById('overlay-backup-reminder'); if (o) o.remove(); });

    await reglerBarre(page, ETATS[0]);
    // Le trait : un stylet, pression 0,5, une ligne en biais de 40 points.
    await page.evaluate(() => {
        const c = document.getElementById('travaux-canvas-annotation');
        const r = c.getBoundingClientRect();
        // Un événement fabriqué n'a pas d'événements coalescés (la liste est vide) : on les lui donne, comme le
        // navigateur le fait pour un vrai stylet.
        const ev = (type, fx, fy) => {
            const init = { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'pen', isPrimary: true,
                pressure: type === 'pointerup' ? 0 : 0.5, buttons: type === 'pointerup' ? 0 : 1,
                clientX: r.left + fx * r.width, clientY: r.top + fy * r.height };
            if (type === 'pointermove') init.coalescedEvents = [new PointerEvent(type, init)];
            c.dispatchEvent(new PointerEvent(type, init));
        };
        ev('pointerdown', 0.2, 0.3);
        for (let i = 1; i <= 40; i++) ev('pointermove', 0.2 + i * 0.015, 0.3 + i * 0.005);
        ev('pointerup', 0.8, 0.5);
    });
    const encre = () => page.evaluate(() => {
        const c = document.getElementById('travaux-canvas-annotation');
        const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
        let n = 0;
        for (let k = 3; k < d.length; k += 4) if (d[k] > 40) n++;
        return n;
    });
    const trait = await page.evaluate(() => {
        const s = Object.values(window.travauxAnnotation.getAnnotationCourante().pages)[0].strokes;
        return { n: s.length, tool: s[0].tool, lineWidth: s[0].lineWidth, points: s[0].points.length };
    });
    expect(trait, 'le trait est enregistré avec son outil et son épaisseur').toMatchObject({ n: 1, tool: 'stylo', lineWidth: 4 });

    const enDirect = await encre();
    expect(enDirect, 'le trait est à l’écran').toBeGreaterThan(200);
    const mesures = { 'en direct': enDirect };
    for (const etat of ETATS) {
        await reglerBarre(page, etat);
        await page.evaluate(() => { window.travauxAnnotation.deselectionner?.(); window.travauxAnnotation.reRendreAnnotations(); });
        mesures[etat.nom] = await encre();
    }
    console.log('écran →', JSON.stringify(mesures));
    for (const etat of ETATS) {
        const ecart = Math.abs(mesures[etat.nom] - enDirect) / enDirect;
        expect(ecart, `sous « ${etat.nom} », le trait redessiné a les pixels du trait tracé (${mesures[etat.nom]} contre ${enDirect})`).toBeLessThan(0.05);
    }
    const lineWidth = await page.evaluate(() => Object.values(window.travauxAnnotation.getAnnotationCourante().pages)[0].strokes[0].lineWidth);
    expect(lineWidth, 'l’épaisseur enregistrée du trait n’a pas bougé').toBe(4);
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

test('à l’export : les versions annotées (image et PDF) portent la même encre, quel que soit l’état de la barre', async ({ page }) => {
    test.setTimeout(120000);
    await monter(page);
    const ZONES = { stylo4: { x1: 0.05, y1: 0.25, x2: 0.95, y2: 0.35 }, stylo2: { x1: 0.05, y1: 0.45, x2: 0.95, y2: 0.55 }, surligneur: { x1: 0.05, y1: 0.65, x2: 0.95, y2: 0.80 } };
    await page.evaluate(() => {
        // Trois traits comme Annoter les enregistre : deux de stylo (4 et 2, pression 0,5), un de surligneur (20).
        const ligne = (y) => Array.from({ length: 21 }, (_, i) => ({ x: 0.1 + i * 0.04, y, pressure: 0.5 }));
        const page0 = { shapes: [], textAnnotations: [], stickers: [], strokes: [
            { id: 'S_1', tool: 'stylo', color: '#1565c0', lineWidth: 4, opacity: 1, points: ligne(0.30) },
            { id: 'S_2', tool: 'stylo', color: '#1565c0', lineWidth: 2, opacity: 1, points: ligne(0.50) },
            { id: 'S_3', tool: 'surligneur', color: '#f9a825', lineWidth: 20, opacity: 0.5, points: ligne(0.72) }
        ] };
        for (const id of ['FT_PNG', 'FT_PDF']) {
            window.travauxStockage.sauvegarderAnnotationFichier({ id: 'ANN_' + id, fichierId: id, pages: { 0: page0 } });
        }
    });
    const mesures = {};
    for (const etat of ETATS) {
        await reglerBarre(page, etat);
        const r = await page.evaluate(async () => {
            const r = await window.travauxArchivage.exporterTravaux({ da: 'FICTIF01' });
            const o = new Uint8Array(await r.blob.arrayBuffer());
            let bin = '';
            for (let i = 0; i < o.length; i += 0x8000) bin += String.fromCharCode.apply(null, o.subarray(i, i + 0x8000));
            return { b64Zip: btoa(bin), echecs: r.echecs };
        });
        expect(r.echecs, etat.nom + ' : aucun échec').toEqual([]);
        mesures[etat.nom] = await page.evaluate(MESURER, { b64Zip: r.b64Zip, zones: ZONES });
    }
    console.log('export →', JSON.stringify(mesures));
    const reference = mesures[ETATS[0].nom];
    const fichiers = Object.keys(reference);
    expect(fichiers.length, 'deux versions annotées : l’image et le PDF').toBe(2);
    for (const f of fichiers) {
        for (const zone of Object.keys(ZONES)) expect(reference[f][zone], `${f} : le trait « ${zone} » est dans l’export`).toBeGreaterThan(200);
        // Dans l'image, un trait de 4 pèse le double d'un trait de 2 (même pression, même longueur). Le PDF, relu à
        // 612 points de large, a des traits trop fins pour ce rapport : on y exige seulement que 4 pèse plus que 2.
        const rapport = reference[f].stylo4 / reference[f].stylo2;
        if (/\.pdf$/.test(f)) expect(rapport, `${f} : le trait à 4 pèse plus que le trait à 2 (rapport ${rapport.toFixed(2)})`).toBeGreaterThan(1.2);
        else {
            expect(rapport, `${f} : le trait à 4 est deux fois plus épais que le trait à 2 (rapport ${rapport.toFixed(2)})`).toBeGreaterThan(1.8);
            expect(rapport, `${f} : rapport ${rapport.toFixed(2)}`).toBeLessThan(2.2);
        }
        for (const etat of ETATS.slice(1)) {
            expect(mesures[etat.nom][f], `${f} : sous « ${etat.nom} », la même encre que sous « ${ETATS[0].nom} »`).toEqual(reference[f]);
        }
    }
});
