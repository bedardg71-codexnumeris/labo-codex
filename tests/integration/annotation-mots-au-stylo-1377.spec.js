// =======================================================================
// LES MOTS AU STYLO (#1377, 23 déc. 2026, visé 1.287)
// =======================================================================
// Décidé par Grégoire après essai au Pencil (page d'essai, hors de l'application) : les traits écrits de suite et proches
// forment un mot ; avec l'outil Sélection, toucher une lettre prend tout le mot (déplacer, supprimer, colorer) ;
// « Annuler » retire un trait à la fois. Valeurs FIXES : pause d'au plus 1,5 s, écart d'au plus 50 % de la hauteur de
// référence (vertical : 80 % de cette limite), hauteur de référence d'au moins 36 px d'écran.
// Jugé ici dans la vraie application : un mot de trois traits pris d'un toucher, deux mots espacés, la pause dépassée,
// « ou » entier, Annuler trait par trait, déplacer puis Annuler, dupliquer puis prendre la copie seule, Maj + toucher,
// les anciens traits (sans `mot`), un autre zoom, le changement de page et d'outil.
// ⚠ L'horloge du banc est avancée à la main (`__attendre`) : aucune attente réelle. Le Pencil réel n'est jugé par aucun banc.
// ⛔ Élève et production fictifs.

import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');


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
        const doc = new window.jspdf.jsPDF({ unit: 'pt', format: [612, 792] }); doc.addPage();
        const pdf = doc.output('blob');   // deux pages
        window.__blobsDuBanc = { FT_PNG: png, FT_PDF: pdf };
        const original = window.travauxStockage.recupererBlob;
        window.travauxStockage.recupererBlob = async function (id) {
            return Object.prototype.hasOwnProperty.call(window.__blobsDuBanc, id) ? window.__blobsDuBanc[id] : original.apply(this, arguments);
        };
        if (window.backupReminder) window.backupReminder.reporterApresMiseAJourDuCodex();
    });
}


async function ouvrirCopie(page, id = 'FT_PNG') {
    await monter(page);
    await page.evaluate(() => window.afficherSection('evaluations'));
    await page.waitForFunction(() => !!document.querySelector('#section-evaluations.active') && window.travauxUI.getModeCourant() === 'annoter', null, { timeout: 10000 });
    // pause-gardee : l'initialisation du module, lancée à +100 ms (#761), ne laisse aucune trace dans le DOM.
    await page.evaluate(() => new Promise((r) => setTimeout(r, 400)));
    await page.evaluate((id) => window.travauxUI.ouvrirFichier(id), id);
    await page.waitForFunction((id) => window.travauxVisionneuse.getFichierActuel()?.id === id && window.travauxAnnotation.estActif()
        && document.getElementById('travaux-canvas-annotation')?.width > 100, id, { timeout: 15000 });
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
        // Un trait de (x, y) a (x + l, y + h), en PIXELS D'ECRAN depuis le coin de la page affichee.
        window.__trait = (x, y, l, h) => {
            const r = document.getElementById('travaux-canvas-annotation').getBoundingClientRect();
            const f = (px, py) => [px / r.width, py / r.height];
            window.__attendre(40);   // deux traits du banc n'ont jamais la meme milliseconde (leur id en depend)
            window.__geste('pointerdown', ...f(x, y));
            for (let i = 1; i <= 4; i++) window.__geste('pointermove', ...f(x + l * i / 4, y + h * i / 4));
            window.__geste('pointerup', ...f(x + l, y + h));
        };
        // Un toucher de l'outil Selection, au meme repere ; `maj` pour Maj + toucher ; `vers` pour glisser avant de lever.
        window.__toucher = (x, y, options) => {
            const o = options || {};
            const c = document.getElementById('travaux-canvas-annotation'), r = c.getBoundingClientRect();
            const ev = (type, px, py) => { const init = { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'pen', isPrimary: true, shiftKey: !!o.maj,
                pressure: type === 'pointerup' ? 0 : 0.5, buttons: type === 'pointerup' ? 0 : 1, clientX: r.left + px, clientY: r.top + py };
                c.dispatchEvent(new PointerEvent(type, init)); };
            ev('pointerdown', x, y);
            const fin = o.vers || [x, y];
            if (o.vers) ev('pointermove', fin[0], fin[1]);
            ev('pointerup', fin[0], fin[1]);
        };
        // L'horloge du banc : la pause entre deux traits se regle sans attendre.
        const vraie = Date.now.bind(Date); let avance = 0;
        Date.now = () => vraie() + avance;
        window.__attendre = (ms) => { avance += ms; };
        window.__traits = (p) => ((window.travauxAnnotation.getAnnotationCourante().pages || {})[p || 0] || { strokes: [] }).strokes;
        window.__mots = (p) => window.__traits(p).map((t) => t.mot);
    });
}


/** Trois lettres serrées (8 px d'écart, 20 px de haut) à partir de x = 100, puis l'outil Sélection si demandé. */
const ECRIRE_MOT = (y = 200) => { [100, 120, 140].forEach((x) => window.__trait(x, y, 12, 20)); };

test('un mot de trois traits se prend d’un toucher ; deux mots espacés restent deux mots', async ({ page }) => {
    test.setTimeout(60000);
    await ouvrirCopie(page);
    const mots = await page.evaluate((ecrire) => {
        new Function('return ' + ecrire)()();
        window.__trait(300, 200, 12, 20);          // loin : un autre mot
        return window.__mots();
    }, ECRIRE_MOT.toString());
    expect(mots.length).toBe(4);
    expect(mots[0], 'le trait porte l’identifiant de son mot').toMatch(/^M_/);
    expect(mots[1]).toBe(mots[0]); expect(mots[2]).toBe(mots[0]);
    expect(mots[3], 'le trait éloigné ouvre un autre mot').not.toBe(mots[0]);

    const apres = await page.evaluate(() => {
        window.travauxOutils.setOutilActif('selection');
        window.__toucher(126, 210);                // sur la deuxième lettre
        window.travauxAnnotation.supprimerSelection();
        const restants = window.__mots().length;
        window.travauxAnnotation.annuler();
        return { restants, revenus: window.__mots().length };
    });
    expect(apres.restants, 'toucher une lettre prend le mot : Supprimer enlève ses trois traits').toBe(1);
    expect(apres.revenus, 'Annuler ramène le mot entier').toBe(4);
});

test('la pause : 1,4 s garde le mot, 1,6 s en ouvre un autre', async ({ page }) => {
    test.setTimeout(60000);
    await ouvrirCopie(page);
    const mots = await page.evaluate(() => {
        window.__trait(100, 200, 12, 20);
        window.__attendre(1400 - 40); window.__trait(120, 200, 12, 20);
        window.__attendre(1600 - 40); window.__trait(140, 200, 12, 20);
        return window.__mots();
    });
    expect(mots[1], 'pause de 1,4 s').toBe(mots[0]);
    expect(mots[2], 'pause de 1,6 s').not.toBe(mots[0]);
});

test('« ou » reste entier : le plancher de 36 px permet 18 px d’écart, 14 px en vertical', async ({ page }) => {
    test.setTimeout(60000);
    await ouvrirCopie(page);
    const mots = await page.evaluate(() => {
        const paire = (dx, dy) => { window.__attendre(5000); window.__trait(100, 200, 8, 8); window.__trait(108 + dx, 200 + dy, 8, 8); };
        paire(15, 0);                      // deux petites lettres à 15 px : un mot
        window.__attendre(5000); window.travauxOutils.setOutilActif('selection'); window.travauxOutils.setOutilActif('stylo');
        paire(21, 0);                      // à 21 px : deux mots
        paire(0, 8 + 12);                  // 12 px plus bas : un mot
        paire(0, 8 + 17);                  // 17 px plus bas : deux mots
        return window.__mots();
    });
    expect(mots[1], 'écart de 15 px').toBe(mots[0]);
    expect(mots[3], 'écart de 21 px').not.toBe(mots[2]);
    expect(mots[5], '12 px plus bas').toBe(mots[4]);
    expect(mots[7], '17 px plus bas').not.toBe(mots[6]);
});

test('Annuler retire un trait à la fois, et la lettre reprise rejoint le mot', async ({ page }) => {
    test.setTimeout(60000);
    await ouvrirCopie(page);
    const r = await page.evaluate((ecrire) => {
        new Function('return ' + ecrire)()();
        const mot = window.__mots()[0];
        window.__attendre(3000);                    // on regarde la lettre ratée…
        window.travauxAnnotation.annuler();
        const apresUn = window.__mots().length;
        window.__attendre(1000); window.__trait(140, 200, 12, 20);   // …on la reprend dans la seconde
        const repris = window.__mots();
        window.travauxAnnotation.annuler(); window.travauxAnnotation.annuler();
        const apresTrois = window.__mots().length;
        window.travauxAnnotation.annuler();
        window.__attendre(100); window.__trait(100, 200, 12, 20);    // le mot entier annulé : le trait suivant ouvre un mot neuf
        return { mot, apresUn, repris, apresTrois, neuf: window.__mots() };
    }, ECRIRE_MOT.toString());
    expect(r.apresUn, 'un Annuler, un trait').toBe(2);
    expect(r.repris.length).toBe(3);
    expect(r.repris[2], 'la lettre reprise après Annuler rejoint le mot').toBe(r.mot);
    expect(r.apresTrois, 'deux Annuler, deux traits').toBe(1);
    expect(r.neuf.length).toBe(1);
    expect(r.neuf[0], 'un mot annulé en entier ne sert plus de dernier mot').not.toBe(r.mot);
});

test('déplacer un mot déplace tous ses traits, et Annuler les ramène tous', async ({ page }) => {
    test.setTimeout(60000);
    await ouvrirCopie(page);
    const r = await page.evaluate((ecrire) => {
        new Function('return ' + ecrire)()();
        const x = () => window.__traits().map((t) => t.points[0].x);
        const largeur = document.getElementById('travaux-canvas-annotation').getBoundingClientRect().width;
        const avant = x();
        window.travauxOutils.setOutilActif('selection');
        window.__toucher(106, 210, { vers: [166, 210] });   // glisser la première lettre de 60 px
        const apres = x();
        window.travauxAnnotation.annuler();
        return { avant, apres, revenus: x(), pas: 60 / largeur };
    }, ECRIRE_MOT.toString());
    for (let i = 0; i < 3; i++) {
        expect(r.apres[i] - r.avant[i], 'trait ' + (i + 1) + ' déplacé').toBeCloseTo(r.pas, 4);
        expect(r.revenus[i], 'trait ' + (i + 1) + ' revenu').toBeCloseTo(r.avant[i], 6);
    }
});

test('dupliquer un mot : la copie est un autre mot, qui se prend seul ; Maj + toucher prend ou rend un mot entier', async ({ page }) => {
    test.setTimeout(60000);
    await ouvrirCopie(page);
    const r = await page.evaluate((ecrire) => {
        new Function('return ' + ecrire)()();
        const r = document.getElementById('travaux-canvas-annotation').getBoundingClientRect();
        window.travauxOutils.setOutilActif('selection');
        window.__toucher(106, 210);
        window.travauxAnnotation.dupliquerSelection();        // la copie est décalée de 2 % de la page
        const mots = window.__mots();
        window.travauxAnnotation.copierSelection(); window.travauxAnnotation.collerAnnotations();
        const colles = window.__mots();
        // Maj + toucher : le mot d'origine rejoint le mot collé dans la sélection, puis en ressort.
        window.__toucher(106, 210, { maj: true });
        window.__toucher(126, 210, { maj: true });            // une autre lettre du même mot : le mot entier ressort
        window.travauxAnnotation.supprimerSelection();        // il ne reste que le mot collé dans la sélection
        return { mots, colles, restants: window.__mots(), decalage: 0.02 * r.width };
    }, ECRIRE_MOT.toString());
    expect(r.mots.length).toBe(6);
    expect(new Set(r.mots.slice(0, 3)).size).toBe(1);
    expect(new Set(r.mots.slice(3)).size, 'les trois traits copiés forment UN mot').toBe(1);
    expect(r.mots[3], 'qui n’est pas le mot d’origine').not.toBe(r.mots[0]);
    expect(new Set(r.colles).size, 'coller donne encore un autre mot').toBe(3);
    expect(r.restants.length, 'seul le mot collé était pris : il part seul').toBe(6);
    expect(new Set(r.restants).size).toBe(2);
    expect(r.restants).not.toContain(r.colles[6]);
});

test('les anciens traits, sans mot, restent séparés', async ({ page }) => {
    test.setTimeout(60000);
    await ouvrirCopie(page);
    const restants = await page.evaluate((ecrire) => {
        new Function('return ' + ecrire)()();
        window.__traits().forEach((t) => { delete t.mot; });   // comme les traits posés avant la 1.287
        window.travauxOutils.setOutilActif('selection');
        window.__toucher(126, 210);
        window.travauxAnnotation.supprimerSelection();
        return window.__traits().length;
    }, ECRIRE_MOT.toString());
    expect(restants, 'un toucher ne prend qu’un trait').toBe(2);
});

test('à un autre zoom, la règle se mesure toujours en pixels d’écran', async ({ page }) => {
    test.setTimeout(60000);
    await ouvrirCopie(page);
    const largeurAvant = await page.evaluate(() => document.getElementById('travaux-canvas-annotation').getBoundingClientRect().width);
    await page.evaluate(async () => { await window.travauxVisionneuse.setZoomManuel(window.travauxVisionneuse.getZoomActuel() * 2); });
    await page.waitForFunction((l) => document.getElementById('travaux-canvas-annotation').getBoundingClientRect().width > l * 1.8, largeurAvant);
    const r = await page.evaluate(() => {
        window.__trait(100, 200, 8, 8); window.__trait(123, 200, 8, 8);     // 15 px d'écran : un mot
        window.__attendre(5000);
        window.__trait(100, 300, 8, 8); window.__trait(129, 300, 8, 8);     // 21 px d'écran : deux mots
        return window.__mots();
    });
    expect(r[1], '15 px d’écran au zoom doublé').toBe(r[0]);
    expect(r[3], '21 px d’écran au zoom doublé').not.toBe(r[2]);
});

test('changer de page ou d’outil ferme le mot', async ({ page }) => {
    test.setTimeout(60000);
    await ouvrirCopie(page, 'FT_PDF');
    await page.evaluate(() => { window.__trait(100, 200, 12, 20); });
    await page.evaluate(() => window.travauxVisionneuse.pageSuivante());
    await page.waitForFunction(() => window.travauxVisionneuse.getPageActuelle() === 2);
    const r = await page.evaluate(() => {
        window.__trait(120, 200, 12, 20);                    // même endroit, tout de suite, mais page 2
        window.travauxOutils.setOutilActif('selection'); window.travauxOutils.setOutilActif('stylo');
        window.__trait(140, 200, 12, 20);                    // même page, tout de suite, mais après un autre outil
        return { p1: window.__mots(0), p2: window.__mots(1) };
    });
    expect(r.p1.length).toBe(1); expect(r.p2.length).toBe(2);
    expect(r.p2[0], 'page suivante : un autre mot').not.toBe(r.p1[0]);
    expect(r.p2[1], 'après un changement d’outil : un autre mot').not.toBe(r.p2[0]);
});
