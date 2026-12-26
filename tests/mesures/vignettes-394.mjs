// MESURE — la mémoire quand 394 vignettes sont refaites (#1026, lot C de la 1.295, 23 déc. 2026).
//
// Usage, depuis tests/ :   node mesures/vignettes-394.mjs [mode] [racine d'un arbre] [nombre] [chromium|webkit]
//   mode   : « affichage » (défaut) : 394 productions sans vignette dans une grille, qu'on fait défiler écran par
//            écran ; la file de `chargerThumbnailsConteneur` refait ce qui est visible.
//            « tout » : `genererMiniaturePDF` appelée 394 fois d'affilée, comme le faisait l'essai du 4 oct.
//            Sur un arbre d'avant le lot, ce mode donne le point de comparaison.
//   racine : un arbre du dépôt (défaut : celui-ci).
//   nombre : nombre de productions (défaut 394).
//
// Données fictives : des PDF d'une page fabriqués ici, alourdis à 1,9 Mo comme les copies mesurées le 4 oct.
// Chaque fichier est fabriqué au moment où il est lu, pour que le magasin du banc ne pèse pas dans la mesure.
//
// Ce qui est lu : la mémoire résidente de tous les processus de Chromium (`ps`), le tas JavaScript de la page
// (protocole de Chromium), avant, en route et à la fin après un passage forcé du ramasse-miettes.
// ⚠ Chromium sans écran, sous Linux : un indice. Le défaut d'origine a été mesuré dans le processus graphique de
// WebKit, sur le Mac ; seule une mesure là-bas tranche.

import { chromium, webkit } from '@playwright/test';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const mode = process.argv[2] || 'affichage';
const racine = path.resolve(process.argv[3] || '..');
const nombre = Number(process.argv[4] || 394);
const moteur = process.argv[5] || 'chromium';
const executable = '/opt/pw-browsers/chromium';

const navigateur = moteur === 'webkit' ? await webkit.launch()
    : await chromium.launch(fs.existsSync(executable) ? { executablePath: executable } : {});
const contexte = await navigateur.newContext({ viewport: { width: 1180, height: 820 } });
const page = await contexte.newPage();
page.on('dialog', (d) => d.dismiss().catch(() => {}));
const cdp = moteur === 'webkit' ? null : await contexte.newCDPSession(page);   // WebKit : mémoire résidente seulement
if (cdp) {
    await cdp.send('Performance.enable');
    await cdp.send('HeapProfiler.enable');
}
// Sous WebKit, seuls les processus du WebKit de Playwright (graphique compris), jamais ceux de Safari.
const DU_BANC = moteur === 'webkit' ? /(ms-playwright|pw-browsers)[^ ]*webkit/i : /chrom/i;

function residentMo() {
    const lignes = execSync('ps -eo rss,args').toString().split('\n').filter((l) => DU_BANC.test(l) && !/ps -eo/.test(l));
    return Math.round(lignes.reduce((s, l) => s + Number(l.trim().split(/\s+/)[0] || 0), 0) / 1024);
}
async function lire(etiquette) {
    const m = !cdp ? {} : Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
    const ligne = { etape: etiquette, residentMo: residentMo(), tasJsMo: cdp ? Math.round(m.JSHeapUsedSize / 1048576) : null };
    console.log(JSON.stringify(ligne));
    return ligne;
}

await page.goto('file://' + path.join(racine, 'index.html'));
await page.waitForFunction(() => window.demarrageTermine === true);
await page.waitForFunction(() => window.travauxStockage && typeof window.pdfjsLib !== 'undefined' && typeof window.db !== 'undefined');

await page.evaluate((nombre) => {
    window.db.setSync('trimestres', [{ id: 'mesure1026', nom: 'Trimestre fictif', actif: true }]);
    window.db.setSync('trimestreActif', 'mesure1026');
    const POIDS = 1.9 * 1024 * 1024;
    function pdfFictif(texte) {
        const flux = 'BT /F1 24 Tf 72 700 Td (' + texte + ') Tj ET';
        const lest = 'x'.repeat(POIDS);
        const objets = [
            '<< /Type /Catalog /Pages 2 0 R >>',
            '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
            '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
            '<< /Length ' + flux.length + ' >>\nstream\n' + flux + '\nendstream',
            '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
            '<< /Length ' + lest.length + ' >>\nstream\n' + lest + '\nendstream'
        ];
        let corps = '%PDF-1.4\n';
        const positions = [];
        objets.forEach((o, i) => { positions.push(corps.length); corps += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; });
        const table = corps.length;
        corps += 'xref\n0 7\n0000000000 65535 f \n';
        positions.forEach((p) => { corps += String(p).padStart(10, '0') + ' 00000 n \n'; });
        corps += 'trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n' + table + '\n%%EOF\n';
        return new Blob([corps], { type: 'application/pdf' });
    }
    const ids = Array.from({ length: nombre }, (_, i) => 'FT_mesure_' + String(i).padStart(3, '0'));
    window.db.getBlob = async (id) => ({ id, blob: pdfFictif(id) });
    window.travauxStockage.sauvegarderFichiersTravaux(ids.map((id) => ({
        id, etudiantDA: 'FICTIF', productionId: 'p', nomFichier: id + '.pdf', typeMIME: 'application/pdf',
        tailleFichier: POIDS, nombrePages: 1, stockage: 'indexeddb', thumbnailDataUrl: '', blobStatut: 'present', statut: 'actif'
    })));
    window.__mesure = { ids, pdfFictif };
}, nombre);

const depart = await lire('départ');
const debut = Date.now();
let pic = depart.residentMo;

if (mode === 'tout') {
    for (let i = 0; i < nombre; i += 50) {
        await page.evaluate(async ([de, a]) => {
            for (let k = de; k < a; k++) {
                const id = window.__mesure.ids[k];
                const r = await window.travauxStockage.genererMiniaturePDF(window.__mesure.pdfFictif(id));
                window.travauxStockage.stockerThumbnail(id, r.thumbnail);
            }
        }, [i, Math.min(i + 50, nombre)]);
        pic = Math.max(pic, (await lire('après ' + Math.min(i + 50, nombre))).residentMo);
    }
} else {
    // Une grille de 6 colonnes, des cases de 150 px, comme « Productions reçues ».
    await page.evaluate(async () => {
        const ecran = document.createElement('div');
        ecran.id = 'ecranMesure';
        ecran.style.cssText = 'position:absolute;top:0;left:0;width:1100px;z-index:99999;background:#fff;display:grid;grid-template-columns:repeat(6,1fr)';
        window.__mesure.ids.forEach((id) => {
            const boite = document.createElement('div');
            boite.style.cssText = 'height:150px';
            boite.innerHTML = '<img alt="" style="display:none"><span>PDF</span>';
            boite.firstChild.setAttribute('data-thumbnail-id', id);
            ecran.appendChild(boite);
        });
        document.body.appendChild(ecran);
        window.scrollTo(0, 0);
        await window.travauxStockage.chargerThumbnailsConteneur(ecran);
    });
    const faites = () => page.evaluate(() => document.querySelectorAll('#ecranMesure img[src^="data:image/jpeg"]').length);
    const premierEcran = await page.waitForFunction(() => document.querySelectorAll('#ecranMesure img[src^="data:image/jpeg"]').length >= 30, null, { timeout: 120000 })
        .then(() => Date.now() - debut);
    console.log(JSON.stringify({ etape: 'premier écran rempli', ms: premierEcran }));
    const hauteur = await page.evaluate(() => document.documentElement.scrollHeight);
    let prochaineLecture = 50;
    for (let y = 0; y < hauteur; y += 750) {
        await page.evaluate((y) => window.scrollTo(0, y), y);
        // L'écran visible est rempli quand plus aucune case visible n'attend.
        await page.waitForFunction(() => Array.from(document.querySelectorAll('#ecranMesure img')).every((img) => {
            const r = img.parentElement.getBoundingClientRect();
            return r.bottom <= 0 || r.top >= window.innerHeight || img.getAttribute('src');
        }), null, { timeout: 120000 });
        const n = await faites();
        if (n >= prochaineLecture) { pic = Math.max(pic, (await lire('après ' + n)).residentMo); prochaineLecture = n + 50; }
    }
    console.log(JSON.stringify({ etape: 'vignettes faites', nombre: await faites() }));
}

const duree = Date.now() - debut;
const fin = await lire('fin');
if (cdp) await cdp.send('HeapProfiler.collectGarbage');
await page.waitForTimeout(3000);
const repos = await lire('fin, après le ramasse-miettes');
console.log(JSON.stringify({
    moteur, mode, racine, nombre, dureeMs: duree,
    residentMo: { depart: depart.residentMo, pic: Math.max(pic, fin.residentMo), repos: repos.residentMo, retenu: repos.residentMo - depart.residentMo },
    tasJsMo: { depart: depart.tasJsMo, repos: repos.tasJsMo }
}));
await navigateur.close();
