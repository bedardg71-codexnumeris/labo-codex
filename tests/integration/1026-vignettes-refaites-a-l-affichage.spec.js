import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racineProjet = path.resolve(__dirname, '..', '..');
const indexHtml = 'file://' + path.join(racineProjet, 'index.html');

// #1026 — LES VIGNETTES D'UN TRIMESTRE REVENU SE REFONT À L'AFFICHAGE (lot C de la 1.295).
//
// Les vignettes ne voyagent pas dans l'archive d'un trimestre : une production revenue montrait
// pour toujours l'icône de son type. Les refaire toutes d'un coup coûtait une minute et 1,36 Go
// (394 PDF, WebKit, 4 oct. 2026). `chargerThumbnailsConteneur` confie maintenant chaque emplacement
// resté vide à une file : ce qui est À L'ÉCRAN, une vignette à la fois, document PDF détruit après.
//
// POURQUOI AU NAVIGATEUR. La règle tient à ce qui est visible (IntersectionObserver) et au rendu de
// PDF.js : un banc Vitest ne voit ni l'un ni l'autre.
//
// CE QUE CHAQUE ESSAI PROUVE, et comment il rougit :
//   1. visible → refaite et rangée ; hors de l'écran → ni refaite, ni lue. Jamais deux documents PDF
//      ouverts ensemble, et chacun est détruit (sans le `finally` de genererMiniaturePDF : rouge).
//   2. aux archives, exportée, manquante, type sans aperçu : l'icône reste, aucun fichier n'est lu.
//   3. un PDF illisible n'est tenté qu'une fois, même si l'écran est rendu de nouveau.
//   4. cacher l'écran arrête la file ; le montrer de nouveau la reprend.
//
// Données fictives seulement. Aucun `page.click` ni `waitForTimeout` : on attend des rendus.
//
// Le magasin des fichiers est remplacé par un magasin en mémoire (portes `db.getBlob`) : le WebKit
// éphémère de Playwright refuse un Blob dans IndexedDB (repère du lot A de la 1.286).

const patternsAttendus = [
    /version\.json.*access control/i,
    /Cross origin requests are only supported/i,
    /Not allowed to load local resource/i,
    /Origin null is not allowed by Access-Control-Allow-Origin/i,
    /Failed to load resource/i,
    /Access to (fetch|XMLHttpRequest|script) at 'file:/i,
    /net::ERR_FAILED/i
];

async function ouvrir(page) {
    const erreurs = [];
    const estAttendue = (m) => patternsAttendus.some((re) => re.test(m));
    page.on('pageerror', (e) => { const m = `pageerror: ${e.message}`; if (!estAttendue(m)) erreurs.push(m); });
    page.on('dialog', (d) => d.dismiss().catch(() => {}));
    await page.setViewportSize({ width: 1180, height: 820 });
    await page.goto(indexHtml);
    await page.waitForFunction(() => window.demarrageTermine === true);
    await page.waitForFunction(() => window.travauxStockage && typeof window.travauxStockage.chargerThumbnailsConteneur === 'function'
        && typeof window.pdfjsLib !== 'undefined' && typeof window.db !== 'undefined');

    // Le montage commun : un trimestre fictif, un magasin de fichiers en mémoire, un compteur des
    // documents PDF ouverts (avec une barrière que l'essai 4 ferme), et de quoi bâtir un écran.
    await page.evaluate(() => {
        const trimestreId = 'test1026';
        window.db.setSync('trimestres', [{ id: trimestreId, nom: 'Trimestre test', actif: true }]);
        window.db.setSync('trimestreActif', trimestreId);

        const magasin = new Map();
        const lectures = [];
        window.db.getBlob = async (id) => { lectures.push(id); return magasin.has(id) ? { id, blob: magasin.get(id) } : null; };

        // Un PDF d'une page, valide (table des références calculée), 200 × 280 points.
        function pdfFictif(texte) {
            const objets = [
                '<< /Type /Catalog /Pages 2 0 R >>',
                '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
                '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 280] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
                null,
                '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'
            ];
            const flux = 'BT /F1 18 Tf 20 200 Td (' + texte + ') Tj ET';
            objets[3] = '<< /Length ' + flux.length + ' >>\nstream\n' + flux + '\nendstream';
            let corps = '%PDF-1.4\n';
            const positions = [];
            objets.forEach((o, i) => { positions.push(corps.length); corps += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; });
            const debutTable = corps.length;
            corps += 'xref\n0 6\n0000000000 65535 f \n';
            positions.forEach((p) => { corps += String(p).padStart(10, '0') + ' 00000 n \n'; });
            corps += 'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + debutTable + '\n%%EOF\n';
            return new Blob([corps], { type: 'application/pdf' });
        }

        const suivi = { ouverts: 0, maxOuverts: 0, demandes: 0, detruits: 0, barriere: null };
        // Les exports de PDF.js sont en lecture seule : on pose devant un objet qui en hérite.
        const pdfjsReel = window.pdfjsLib;
        const doublure = Object.create(pdfjsReel);
        window.pdfjsLib = doublure;
        // (defineProperty : l'export hérité est un accesseur sans mutateur, une affectation serait ignorée.)
        Object.defineProperty(doublure, 'getDocument', { value: function () {
            suivi.demandes += 1;
            suivi.ouverts += 1;
            suivi.maxOuverts = Math.max(suivi.maxOuverts, suivi.ouverts);
            const tache = pdfjsReel.getDocument.apply(pdfjsReel, arguments);
            if (suivi.barriere) {
                const reelle = tache.promise;
                const attente = suivi.barriere;
                tache.promise = attente.then(() => reelle);
            }
            const detruire = tache.destroy.bind(tache);
            let compte = false;
            tache.destroy = function () {
                if (!compte) { compte = true; suivi.ouverts -= 1; suivi.detruits += 1; }
                return detruire();
            };
            return tache;
        } });

        window.__1026 = {
            suivi, lectures, magasin, pdfFictif,
            fiche(id, extra) {
                return Object.assign({
                    id, etudiantDA: 'TEST1026', productionId: 'p1026', coursId: 'c1026', groupeCoursId: 'GC_1026',
                    nomFichier: id + '.pdf', typeMIME: 'application/pdf', tailleFichier: 900, nombrePages: 1,
                    stockage: 'indexeddb', thumbnailDataUrl: '', blobStatut: 'present', statut: 'actif'
                }, extra || {});
            },
            // Un écran : une colonne de cases de 140 px, comme les grilles de l'app (<img> cachée + icône).
            ecran(ids) {
                const ancien = document.getElementById('ecran1026');
                if (ancien) ancien.remove();
                const ecran = document.createElement('div');
                ecran.id = 'ecran1026';
                ecran.style.cssText = 'position:absolute;top:0;left:0;width:300px;z-index:99999;background:#fff';
                ids.forEach((id) => {
                    const boite = document.createElement('div');
                    boite.style.cssText = 'height:140px;width:120px';
                    const img = document.createElement('img');
                    img.setAttribute('data-thumbnail-id', id);
                    img.alt = '';
                    img.style.display = 'none';
                    const icone = document.createElement('span');
                    icone.textContent = 'PDF';
                    boite.appendChild(img);
                    boite.appendChild(icone);
                    ecran.appendChild(boite);
                });
                document.body.appendChild(ecran);
                window.scrollTo(0, 0);
                return ecran;
            },
            etat(ids) {
                return ids.map((id) => {
                    const img = document.querySelector('#ecran1026 img[data-thumbnail-id="' + id + '"]');
                    return !!img && (img.getAttribute('src') || '').indexOf('data:image/jpeg') === 0 && img.style.display !== 'none';
                });
            },
            // Deux images rendues : l'IntersectionObserver a livré ce qu'il avait à livrer.
            deuxImages() {
                return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 50))));
            }
        };
    });
    return erreurs;
}

test('#1026 · 1. ce qui est à l\'écran est refait, une vignette à la fois ; le reste attend', async ({ page }) => {
    const erreurs = await ouvrir(page);
    const ids = Array.from({ length: 30 }, (_, i) => 'FT1026_' + String(i).padStart(2, '0'));

    await page.evaluate(async (ids) => {
        const o = window.__1026;
        ids.forEach((id) => o.magasin.set(id, o.pdfFictif(id)));
        window.travauxStockage.sauvegarderFichiersTravaux(ids.map((id) => o.fiche(id)));
        await window.travauxStockage.chargerThumbnailsConteneur(o.ecran(ids));
    }, ids);

    // 820 px de haut, des cases de 140 px : les 6 premières sont à l'écran.
    await page.waitForFunction((ids) => window.__1026.etat(ids.slice(0, 6)).every(Boolean) && window.__1026.suivi.ouverts === 0, ids, { timeout: 20000 });
    await page.evaluate(() => window.__1026.deuxImages());

    const bilan = await page.evaluate(async (ids) => {
        const o = window.__1026;
        const rangees = [];
        for (const id of ids) rangees.push(!!(await window.db.get('thumbnail_' + id, null)));
        return {
            faites: o.etat(ids).filter(Boolean).length, rangees: rangees.filter(Boolean).length,
            lectures: o.lectures.length, suivi: Object.assign({}, o.suivi, { barriere: null }),
            iconeCachee: document.querySelector('#ecran1026 img[data-thumbnail-id="' + ids[0] + '"]').nextElementSibling.style.display,
            iconeGardee: document.querySelector('#ecran1026 img[data-thumbnail-id="' + ids[29] + '"]').nextElementSibling.style.display
        };
    }, ids);
    expect(bilan.faites).toBe(6);
    expect(bilan.rangees).toBe(6);
    expect(bilan.lectures).toBe(6);                 // aucun fichier hors de l'écran n'a été lu
    expect(bilan.suivi.demandes).toBe(6);
    expect(bilan.suivi.maxOuverts).toBe(1);         // une à la fois
    expect(bilan.suivi.detruits).toBe(6);           // chaque document PDF est détruit
    expect(bilan.iconeCachee).toBe('none');
    expect(bilan.iconeGardee).toBe('');             // l'icône du type reste en attendant

    // Faire défiler amène les suivantes ; celles déjà faites ne sont pas refaites.
    await page.evaluate(() => window.scrollTo(0, 140 * 24));
    await page.waitForFunction((ids) => window.__1026.etat(ids.slice(24, 30)).every(Boolean) && window.__1026.suivi.ouverts === 0, ids, { timeout: 20000 });
    const apres = await page.evaluate((ids) => ({ faites: window.__1026.etat(ids).filter(Boolean).length, max: window.__1026.suivi.maxOuverts }), ids);
    expect(apres.faites).toBeLessThan(30);
    expect(apres.max).toBe(1);

    // Rendre l'écran de nouveau : les vignettes rangées se posent sans rien refaire.
    const demandesAvant = await page.evaluate(() => window.__1026.suivi.demandes);
    await page.evaluate(async (ids) => {
        window.scrollTo(0, 0);
        await window.travauxStockage.chargerThumbnailsConteneur(window.__1026.ecran(ids.slice(0, 6)));
        await window.__1026.deuxImages();
    }, ids);
    const rendu = await page.evaluate((ids) => ({ faites: window.__1026.etat(ids.slice(0, 6)), demandes: window.__1026.suivi.demandes }), ids);
    expect(rendu.faites.every(Boolean)).toBe(true);
    expect(rendu.demandes).toBe(demandesAvant);
    expect(erreurs).toEqual([]);
});

test('#1026 · 2. aux archives, exportée, manquante, sans aperçu : l\'icône reste, aucun fichier n\'est lu', async ({ page }) => {
    const erreurs = await ouvrir(page);
    const res = await page.evaluate(async () => {
        const o = window.__1026;
        const ids = ['FT_archives', 'FT_exportee', 'FT_manquante', 'FT_texte', 'FT_sans_fiche', 'FT_bonne'];
        ids.forEach((id) => o.magasin.set(id, o.pdfFictif(id)));   // même présent, le fichier ne doit pas être lu
        window.db.setSync('_copiesAuxArchives', { test1026: { ids: { FT_archives: true } } });
        window.travauxStockage.sauvegarderFichiersTravaux([
            o.fiche('FT_archives'),
            o.fiche('FT_exportee', { blobStatut: 'exporte' }),
            o.fiche('FT_manquante', { blobStatut: 'manquant' }),
            o.fiche('FT_texte', { typeMIME: 'text/plain', nomFichier: 'FT_texte.txt' }),
            o.fiche('FT_bonne')
        ]);
        const marquee = window.ReserveCopies.estAuxArchives('FT_archives');
        await window.travauxStockage.chargerThumbnailsConteneur(o.ecran(ids));
        return { ids, marquee };
    });
    expect(res.marquee).toBe(true);
    await page.waitForFunction(() => window.__1026.etat(['FT_bonne'])[0] && window.__1026.suivi.ouverts === 0, null, { timeout: 20000 });
    await page.evaluate(() => window.__1026.deuxImages());
    const bilan = await page.evaluate((ids) => ({ etat: window.__1026.etat(ids), lectures: window.__1026.lectures.slice(), demandes: window.__1026.suivi.demandes }), res.ids);
    expect(bilan.etat).toEqual([false, false, false, false, false, true]);
    expect(bilan.lectures).toEqual(['FT_bonne']);
    expect(bilan.demandes).toBe(1);
    expect(erreurs).toEqual([]);
});

test('#1026 · 3. un échec ne se retente pas, même si l\'écran est rendu de nouveau', async ({ page }) => {
    const erreurs = await ouvrir(page);
    await page.evaluate(async () => {
        const o = window.__1026;
        o.magasin.set('FT_illisible', new Blob(['ceci n\'est pas un PDF'], { type: 'application/pdf' }));
        o.magasin.set('FT_bonne', o.pdfFictif('bonne'));
        // FT_sans_fichier : sa fiche dit « présent », le magasin ne l'a pas.
        window.travauxStockage.sauvegarderFichiersTravaux([o.fiche('FT_illisible'), o.fiche('FT_sans_fichier'), o.fiche('FT_bonne')]);
        await window.travauxStockage.chargerThumbnailsConteneur(o.ecran(['FT_illisible', 'FT_sans_fichier', 'FT_bonne']));
    });
    await page.waitForFunction(() => window.__1026.etat(['FT_bonne'])[0], null, { timeout: 20000 });
    const premier = await page.evaluate(() => ({ lectures: window.__1026.lectures.slice(), demandes: window.__1026.suivi.demandes }));
    expect(premier.lectures.sort()).toEqual(['FT_bonne', 'FT_illisible', 'FT_sans_fichier']);
    expect(premier.demandes).toBe(2);

    for (let tour = 0; tour < 3; tour++) {
        await page.evaluate(async () => {
            await window.travauxStockage.chargerThumbnailsConteneur(window.__1026.ecran(['FT_illisible', 'FT_sans_fichier', 'FT_bonne']));
            await window.__1026.deuxImages();
        });
    }
    const bilan = await page.evaluate(() => ({
        lectures: window.__1026.lectures.length, demandes: window.__1026.suivi.demandes,
        etat: window.__1026.etat(['FT_illisible', 'FT_sans_fichier', 'FT_bonne'])
    }));
    expect(bilan.lectures).toBe(3);
    expect(bilan.demandes).toBe(2);
    expect(bilan.etat).toEqual([false, false, true]);
    expect(erreurs).toEqual([]);
});

test('#1026 · 4. quitter l\'écran arrête la file ; y revenir la reprend', async ({ page }) => {
    const erreurs = await ouvrir(page);
    const ids = Array.from({ length: 5 }, (_, i) => 'FT_file_' + i);
    await page.evaluate(async (ids) => {
        const o = window.__1026;
        ids.forEach((id) => o.magasin.set(id, o.pdfFictif(id)));
        window.travauxStockage.sauvegarderFichiersTravaux(ids.map((id) => o.fiche(id)));
        // La barrière retient le premier document PDF : la file est arrêtée sur lui, quatre attendent.
        o.suivi.barriere = new Promise((ouvrir) => { o.ouvrirBarriere = ouvrir; });
        await window.travauxStockage.chargerThumbnailsConteneur(o.ecran(ids));
    }, ids);
    await page.waitForFunction(() => window.__1026.suivi.demandes === 1, null, { timeout: 20000 });

    // L'écran est quitté (une section cachée est en `display:none`), puis la première se termine.
    await page.evaluate(async () => {
        const o = window.__1026;
        document.getElementById('ecran1026').style.display = 'none';
        await o.deuxImages();
        o.suivi.barriere = null;
        o.ouvrirBarriere();
    });
    await page.waitForFunction(() => window.__1026.suivi.ouverts === 0, null, { timeout: 20000 });
    await page.evaluate(() => window.__1026.deuxImages());
    const arrete = await page.evaluate(() => ({ demandes: window.__1026.suivi.demandes, lectures: window.__1026.lectures.length }));
    expect(arrete.demandes).toBe(1);
    expect(arrete.lectures).toBe(1);

    // Revenir : l'écran est rendu de nouveau, comme le font les sections de l'app.
    await page.evaluate(async (ids) => {
        await window.travauxStockage.chargerThumbnailsConteneur(window.__1026.ecran(ids));
    }, ids);
    await page.waitForFunction((ids) => window.__1026.etat(ids).every(Boolean), ids, { timeout: 20000 });
    const repris = await page.evaluate(() => ({ demandes: window.__1026.suivi.demandes, max: window.__1026.suivi.maxOuverts }));
    expect(repris.demandes).toBe(5);
    expect(repris.max).toBe(1);
    expect(erreurs).toEqual([]);
});
