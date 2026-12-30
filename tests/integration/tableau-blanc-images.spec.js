// Tableau blanc, lot C-a (28 déc. 2026) — LES IMAGES D'UN TABLEAU, sur la vraie page, la vraie base et le vrai magasin
// de fichiers : poser des photos et des pages de documents, écrire dessus, les déplacer, les agrandir, les ordonner,
// cacher ce qui est écrit ; et ce que deviennent leurs FICHIERS (rechargement, suppression, copie d'un tableau, codex).
//
// Tous les fichiers du banc sont FICTIFS (tests/fixtures/tableau-blanc-images/, fabriqués par fabriquer.py).
// La géométrie, le rangement et les règles du codex sont jugés en Vitest (tests/unit/tableau-blanc-images.test.js).
// PAS jugé ici : un vrai HEIC (aucun décodeur dans Chromium), l'appareil photo de l'iPad, le Pencil, Safari.
// Break-tests : dits à la fin du fichier.
import { test, expect } from '@playwright/test';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
import { fichiersEnBaseSousWebkit } from './harness/fichiers-en-base-webkit.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');
const F = path.join(__dirname, '..', 'fixtures', 'tableau-blanc-images');
const PAYSAGE = path.join(F, 'photo-paysage.jpg');     // 1200 × 800
const PORTRAIT = path.join(F, 'photo-portrait.jpg');   // 600 × 900
const PETITE = path.join(F, 'photo-petite.png');       // 300 × 200
const FAUX = path.join(F, 'faux.jpg');                 // du texte sous un nom d'image
const PDF = path.join(F, 'document-trois-pages.pdf');  // la page 3 est tournée d'un quart de tour
const PDF_PROTEGE = path.join(F, 'document-protege.pdf');

test.use({ viewport: { width: 1180, height: 820 } });

const TRIMESTRES = [
    { id: 'a2026', nom: 'Automne 2026', session: 'A', annee: '2026', actif: false },
    { id: 'h2027', nom: 'Hiver 2027', session: 'H', annee: '2027', actif: true }
];
const COURS = [{ id: 'C_BANC_1', codeCours: '601-101', nomCours: 'Cours du banc' }];
const GROUPES = [{ id: 'GC_A', coursId: 'C_BANC_1', groupeNum: '00001', trimestreId: 'h2027', actif: true }];
const ESPACE = { trimestres: TRIMESTRES, trimestreActif: 'h2027', cours: COURS, h2027_groupesCours: GROUPES };

const SCENE = '#model-tableau-scene';
const LISTE = 'h2027_imagesTableauBlanc';

async function preparer(page) {
    await page.evaluate(() => {
        if (window.backupReminder) window.backupReminder.reporterApresMiseAJourDuCodex();
        if (window.Codex) window.Codex.proposerAvantSuppression = async () => true;
    });
}

async function demarrer(page, espace = ESPACE) {
    await fichiersEnBaseSousWebkit(page);
    await page.goto(indexHtml);
    await attendreApplication(page);
    await page.evaluate(async (donnees) => {
        Object.keys(donnees).forEach((k) => db.setSync(k, donnees[k]));
        await db.flush();
    }, espace);
    await recharger(page);
}

async function recharger(page) {
    await page.reload();
    await attendreApplication(page);
    await preparer(page);
}

async function ouvrirLOutil(page) {
    await page.evaluate(() => { afficherSection('animation'); });
    await expect(page.locator('#model-toolbar')).toBeVisible();
}

const ouvert = (page) => page.evaluate(() => {
    const t = window.modelisation.tableauOuvert();
    return t ? { id: t.id, objets: t.moteur.contenu().objets.length, vue: t.moteur.vue(), aEnregistrer: t.aEnregistrer } : null;
});
const objets = (page) => page.evaluate(() => window.modelisation.tableauOuvert().moteur.contenu().objets);
const images = async (page) => (await objets(page)).filter((o) => o.k === 'image');
const pris = (page) => page.evaluate(() => window.modelisation.tableauOuvert().moteur.selection().map((o) => o.id));
const memoire = (page) => page.evaluate(() => window.modelisation.tableauOuvert().moteur.mesurer().images);
const choisir = (page, id) => page.evaluate((id) => { window.travauxOutils.setOutilActif(id); }, id);
const annuler = (page) => page.evaluate(() => window.travauxAnnotation.annuler());
const retablir = (page) => page.evaluate(() => window.travauxAnnotation.retablir());

async function nouveauTableau(page) {
    const avant = await ouvert(page);
    await page.locator('#model-btn-tableaux').click();
    await page.locator('#model-tableaux-dropdown .tableau-menu-nouveau').click();
    await expect.poll(async () => { const o = await ouvert(page); return o && (!avant || o.id !== avant.id) ? o.id : null; }).not.toBeNull();
    await expect(page.locator(SCENE)).toBeVisible();
    return (await ouvert(page)).id;
}

async function tableauNeuf(page, espace) {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(String(e)));
    await demarrer(page, espace);
    await ouvrirLOutil(page);
    const id = await nouveauTableau(page);
    return { id, erreurs };
}

async function attendreEnregistre(page) {
    await expect.poll(async () => (await ouvert(page)).aEnregistrer, { timeout: 8000 }).toBe(false);
    await page.evaluate(() => db.flush());
}

/** « + Image › Photo… » avec ces fichiers ; attend que `n` images de plus soient posées. */
async function poserPhotos(page, fichiers, n = fichiers.length) {
    const avant = (await images(page)).length;
    await page.locator('#model-btn-image').click();
    const [selecteur] = await Promise.all([page.waitForEvent('filechooser'), page.locator('#model-image-photo').click()]);
    await selecteur.setFiles(fichiers);
    await expect.poll(async () => (await images(page)).length, { timeout: 10000 }).toBe(avant + n);
}

/** Ouvre la fenêtre des pages et y charge un PDF de l'appareil. */
async function ouvrirLesPages(page, fichier) {
    await page.locator('#model-btn-image').click();
    await page.locator('#model-image-pages').click();
    await expect(page.locator('#overlay-tableau-pages')).toBeVisible();
    if (!fichier) return;
    const [selecteur] = await Promise.all([page.waitForEvent('filechooser'), page.locator('#tableau-pages-du-poste').click()]);
    await selecteur.setFiles(fichier);
}

/** Les pixels peints d'une couche du tableau, nommée par sa classe. */
const peint = (page, couche) => page.evaluate((couche) => {
    const c = document.querySelector('#model-tableau-scene canvas.tableau-couche-' + couche);
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++;
    return n;
}, couche);

/** Ce que la base et le magasin portent pour les images du trimestre. */
const rangement = (page, trimestre = 'h2027') => page.evaluate(async (t) => {
    const liste = db.getSync(t + '_imagesTableauBlanc', []) || [];
    const fichiers = {};
    for (const f of liste) { const b = await travauxStockage.recupererBlob(f.id); fichiers[f.id] = b ? { taille: b.size, type: b.type } : null; }
    return { liste, fichiers, fiches: db.getSync(t + '_tableauxBlancs', []) || [] };
}, trimestre);
const fichierPresent = (page, id) => page.evaluate(async (id) => !!(await travauxStockage.recupererBlob(id)), id);

async function glisser(page, de, vers) {
    const r = await page.locator(SCENE).boundingBox();
    await page.mouse.move(r.x + de[0], r.y + de[1]);
    await page.mouse.down();
    await page.mouse.move(r.x + (de[0] + vers[0]) / 2, r.y + (de[1] + vers[1]) / 2, { steps: 3 });
    await page.mouse.move(r.x + vers[0], r.y + vers[1], { steps: 3 });
    await page.mouse.up();
}
async function toucher(page, x, y) {
    const r = await page.locator(SCENE).boundingBox();
    await page.mouse.move(r.x + x, r.y + y);
    await page.mouse.down();
    await page.mouse.up();
}
/** Laisse passer ce que le geste a lancé (deux images de l'écran, puis la file d'écriture), sans délai fixe. */
const souffler = (page) => page.evaluate(async () => {
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    await db.flush();
});
const erreurDite = (page) => page.locator('.notification-erreur').last();

test.beforeEach(async ({ page }) => {
    page.setDefaultTimeout(20000);
    page.on('dialog', (d) => d.accept().catch(() => {}));
});

test.describe('images du tableau · poser une photo', () => {
    test('⭐ deux photos par « + Image › Photo… » : rangées, posées au centre, décalées, prises, la Sélection en main ; la page rechargée les rend', async ({ page }) => {
        const { id, erreurs } = await tableauNeuf(page);
        await expect(page.locator('#model-btn-image')).toBeVisible();
        await expect(page.locator('#model-tableau-ordre')).toBeHidden();
        await poserPhotos(page, [PAYSAGE, PORTRAIT]);
        const [a, b] = await images(page);
        // Le fichier et sa fiche : un JPEG réduit, à ses mesures.
        const r = await rangement(page);
        expect(r.liste.map((f) => [f.id, f.largeur, f.hauteur, f.typeMIME])).toEqual([[a.img, 1200, 800, 'image/jpeg'], [b.img, 600, 900, 'image/jpeg']]);
        expect(r.fichiers[a.img].type).toBe('image/jpeg');
        expect(r.fichiers[a.img].taille).toBe(r.liste[0].tailleFichier);
        expect(a.img.indexOf('TI_')).toBe(0);
        // Au centre de ce qu'on voit, la seconde décalée de la première ; jamais plus large que 60 % de la fenêtre.
        const scene = await page.locator(SCENE).boundingBox();
        expect(a.x + a.l / 2).toBeCloseTo(scene.width / 2, 0);
        expect(a.y + a.l * a.r / 2).toBeCloseTo(scene.height / 2, 0);
        expect((b.x + b.l / 2) - (a.x + a.l / 2)).toBeCloseTo(24, 0);
        expect(a.l * a.r).toBeLessThanOrEqual(scene.height * 0.6 + 1);
        expect(a.r).toBeCloseTo(800 / 1200, 3);
        expect(b.r).toBeCloseTo(900 / 600, 3);
        // Prises, la Sélection en main, « Mettre devant » offert.
        expect(await pris(page)).toEqual([a.id, b.id]);
        expect(await page.evaluate(() => window.travauxOutils.getOutilActif().id)).toBe('selection');
        await expect(page.locator('#model-tableau-ordre')).toBeVisible();
        await expect.poll(() => peint(page, 'images'), 'les images sont peintes sur leur couche').toBeGreaterThan(20000);
        expect(await peint(page, 'encre'), 'rien sur la couche de l\'encre').toBe(0);
        // Écrit : le contenu, et la fiche du tableau qui nomme ses images.
        await attendreEnregistre(page);
        const fiche = (await rangement(page)).fiches.find((f) => f.id === id);
        expect(fiche.images).toEqual([a.img, b.img]);

        await recharger(page);
        await ouvrirLOutil(page);
        await page.locator('#model-btn-tableaux').click();
        await page.locator('#model-tableaux-dropdown [data-action="modelisation.ouvrirTableau"]').click();
        await expect.poll(async () => (await ouvert(page))?.objets).toBe(2);
        expect(await images(page)).toEqual([a, b]);
        await expect.poll(() => peint(page, 'images'), 'repeintes depuis le magasin').toBeGreaterThan(20000);
        expect((await memoire(page)).absentes).toBe(0);
        expect(erreurs).toEqual([]);
    });

    test('⭐ une très grande photo est rangée à 1 600 px de grand côté ; une petite n\'est pas agrandie', async ({ page }) => {
        await tableauNeuf(page);
        const grande = await page.evaluate(async () => {
            const c = document.createElement('canvas');
            c.width = 4000; c.height = 3000;
            const x = c.getContext('2d');
            x.fillStyle = '#3b7a57'; x.fillRect(0, 0, 4000, 3000);
            x.fillStyle = '#ffffff'; x.fillRect(500, 500, 3000, 2000);
            const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.8));
            const o = new Uint8Array(await blob.arrayBuffer());
            let binaire = '';
            for (let i = 0; i < o.length; i += 0x8000) binaire += String.fromCharCode.apply(null, o.subarray(i, i + 0x8000));
            return btoa(binaire);
        });
        await poserPhotos(page, [{ name: 'grande-fictive.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(grande, 'base64') }, { name: 'photo-petite.png', mimeType: 'image/png', buffer: readFileSync(PETITE) }], 2);
        const r = await rangement(page);
        expect([r.liste[0].largeur, r.liste[0].hauteur]).toEqual([1600, 1200]);
        expect([r.liste[1].largeur, r.liste[1].hauteur]).toEqual([300, 200]);
        const [, petite] = await images(page);
        expect(petite.l, 'posée à sa taille, pas étirée').toBe(300);
    });

    test('⭐ un fichier qui n\'est pas une image, parmi deux : c\'est dit, l\'autre est posée ; le sélecteur annulé ne pose rien', async ({ page }) => {
        const { erreurs } = await tableauNeuf(page);
        await page.evaluate(() => {
            window.__dites = [];
            const dire = notifications.erreur;
            notifications.erreur = function () { window.__dites.push(arguments[0]); return dire.apply(notifications, arguments); };
        });
        await poserPhotos(page, [FAUX, PAYSAGE], 1);
        await expect(erreurDite(page)).toContainText('Image non posée');
        await expect(erreurDite(page)).toContainText('Un fichier n\u2019a pas pu être lu comme une image');
        expect((await rangement(page)).liste.length, 'aucune fiche pour le fichier refusé').toBe(1);
        // Un SVG se dessinerait (le navigateur sait le lire), mais ses octets ne sont pas ceux d'une image admise : refusé.
        const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="100"><rect width="200" height="100" fill="#c00"/></svg>';
        await page.locator('#model-btn-image').click();
        const [selecteur] = await Promise.all([page.waitForEvent('filechooser'), page.locator('#model-image-photo').click()]);
        await selecteur.setFiles({ name: 'dessin-fictif.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(svg) });
        await expect.poll(() => page.evaluate(() => window.__dites)).toEqual(['Image non posée', 'Image non posée']);
        expect((await images(page)).length).toBe(1);
        expect((await rangement(page)).liste.length).toBe(1);
        // Annuler le sélecteur du système.
        await page.locator('#model-btn-image').click();
        await Promise.all([page.waitForEvent('filechooser'), page.locator('#model-image-photo').click()]);
        expect(await page.locator('input.tableau-pose-fichier').count(), 'le sélecteur est ouvert').toBe(1);
        await page.evaluate(() => document.querySelector('input.tableau-pose-fichier').dispatchEvent(new Event('cancel')));
        await expect(page.locator('input.tableau-pose-fichier')).toHaveCount(0);
        expect((await images(page)).length).toBe(1);
        expect(await page.locator('input.tableau-pose-fichier').count(), 'le champ caché est retiré').toBe(0);
        expect(erreurs).toEqual([]);
    });

    test('⭐ plus de place sur l\'appareil : c\'est dit, rien n\'est posé, aucune fiche sans fichier', async ({ page }) => {
        await tableauNeuf(page);
        await page.evaluate(() => {
            window.__stocker = travauxStockage.stockerBlob;
            travauxStockage.stockerBlob = async () => { const e = new Error('plus de place (banc)'); e.name = 'QuotaExceededError'; throw e; };
        });
        await page.locator('#model-btn-image').click();
        const [selecteur] = await Promise.all([page.waitForEvent('filechooser'), page.locator('#model-image-photo').click()]);
        await selecteur.setFiles([PAYSAGE]);
        await expect(erreurDite(page)).toContainText('Espace insuffisant');
        expect((await images(page)).length).toBe(0);
        expect((await rangement(page)).liste).toEqual([]);
    });

    test('⭐ trimestre clos : « + Image » ne pose rien, et l\'image déjà posée ne se déplace pas', async ({ page }) => {
        const fiche = { id: 'TB_CLOS', nom: 'Tableau de l\'automne', fond: 'uni', groupeCoursId: 'GC_AUT', images: ['TI_ABSENTE'], dateCreation: '2026-10-01T12:00:00Z', dateModification: '2026-10-01T12:00:00Z' };
        const contenu = { version: 1, objets: [{ id: 'i1', k: 'image', img: 'TI_ABSENTE', x: 200, y: 100, l: 300, r: 0.5 }] };
        await demarrer(page, {
            trimestres: [Object.assign({}, TRIMESTRES[0], { archive: true, actif: true }), Object.assign({}, TRIMESTRES[1], { actif: false })],
            trimestreActif: 'a2026', cours: COURS,
            a2026_groupesCours: [{ id: 'GC_AUT', coursId: 'C_BANC_1', groupeNum: '00009', trimestreId: 'a2026', actif: true }],
            a2026_tableauxBlancs: [fiche], a2026_tableauBlanc_TB_CLOS: contenu, a2026_imagesTableauBlanc: [{ id: 'TI_ABSENTE', nomFichier: 'TI_ABSENTE.jpg' }]
        });
        await ouvrirLOutil(page);
        await page.locator('#model-btn-tableaux').click();
        await page.locator('#model-tableaux-dropdown [data-action="modelisation.ouvrirTableau"]').click();
        await expect.poll(async () => (await ouvert(page))?.id).toBe('TB_CLOS');
        let selecteurs = 0;
        page.on('filechooser', () => { selecteurs++; });
        await page.locator('#model-btn-image').click();
        await page.locator('#model-image-photo').click();
        await souffler(page);
        expect(selecteurs, 'le sélecteur ne s\'ouvre même pas').toBe(0);
        await choisir(page, 'selection');
        await glisser(page, [300, 150], [400, 250]);
        expect(await objets(page)).toEqual(contenu.objets);
        expect((await rangement(page, 'a2026')).liste.length).toBe(1);
    });
});

test.describe('images du tableau · poser des pages d\'un document', () => {
    test('⭐ un PDF de l\'appareil : ses vignettes, deux pages cochées, « Poser 2 pages » ; la page tournée arrive à l\'endroit, à 2 000 px', async ({ page }) => {
        const { erreurs } = await tableauNeuf(page);
        await ouvrirLesPages(page, PDF);
        const cases = page.locator('#tableau-pages-grille .tableau-pages-page');
        await expect(cases).toHaveCount(3);
        const poser = page.locator('#tableau-pages-poser');
        await expect(poser).toBeDisabled();
        await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('.tableau-pages-vignette')].filter((i) => i.naturalWidth > 0).length), { timeout: 15000 }).toBe(3);
        await cases.nth(0).click();
        await expect(poser).toHaveText('Poser 1 page');
        await cases.nth(2).click();
        await expect(poser).toHaveText('Poser 2 pages');
        await expect(cases.nth(2)).toHaveAttribute('aria-pressed', 'true');
        await cases.nth(1).click();
        await cases.nth(1).click();
        await expect(poser).toHaveText('Poser 2 pages');
        await expect(page.locator('.tableau-pages-annotations'), 'un PDF de l\'appareil n\'a pas d\'annotations').toBeHidden();
        await poser.click();
        await expect.poll(async () => (await images(page)).length, { timeout: 15000 }).toBe(2);
        await expect(page.locator('#overlay-tableau-pages')).toHaveCount(0);
        const r = await rangement(page);
        // Page 1 : lettre, debout. Page 3 : la même feuille tournée d'un quart de tour, donc couchée.
        expect([r.liste[0].largeur, r.liste[0].hauteur]).toEqual([1545, 2000]);
        expect([r.liste[1].largeur, r.liste[1].hauteur]).toEqual([2000, 1545]);
        const [p1, p3] = await images(page);
        expect(p1.r).toBeGreaterThan(1);
        expect(p3.r).toBeLessThan(1);
        expect(await pris(page)).toEqual([p1.id, p3.id]);
        expect(erreurs).toEqual([]);
    });

    test('⭐ un PDF protégé ou illisible : la fenêtre le dit et ne pose rien ; « Annuler » et Échap la ferment', async ({ page }) => {
        const { erreurs } = await tableauNeuf(page);
        await ouvrirLesPages(page, PDF_PROTEGE);
        await expect(page.locator('.tableau-pages-etat')).toContainText('protégé');
        await expect(page.locator('#tableau-pages-poser')).toBeDisabled();
        const [selecteur] = await Promise.all([page.waitForEvent('filechooser'), page.locator('#tableau-pages-du-poste').click()]);
        await selecteur.setFiles({ name: 'faux.pdf', mimeType: 'application/pdf', buffer: Buffer.from('Ceci n\'est pas un PDF.') });
        await expect(page.locator('.tableau-pages-etat')).toContainText('n\u2019a pas pu être lu');
        await page.locator('#overlay-tableau-pages').getByRole('button', { name: 'Annuler' }).click();
        await expect(page.locator('#overlay-tableau-pages')).toHaveCount(0);
        await ouvrirLesPages(page);
        await page.keyboard.press('Escape');
        await expect(page.locator('#overlay-tableau-pages')).toHaveCount(0);
        expect((await images(page)).length).toBe(0);
        expect((await rangement(page)).liste).toEqual([]);
        expect(erreurs).toEqual([]);
    });

    test('⭐ un document du tableau blanc : « Avec ses annotations » fond ce qui y est écrit dans l\'image ; décochée, la page est nue', async ({ page }) => {
        const erreurs = [];
        page.on('pageerror', (e) => erreurs.push(String(e)));
        await demarrer(page);
        // Un document fictif du tableau blanc (une image blanche), annoté d'un trait rouge épais en travers.
        await page.evaluate(async () => {
            const c = document.createElement('canvas');
            c.width = 600; c.height = 800;
            const x = c.getContext('2d');
            x.fillStyle = '#ffffff'; x.fillRect(0, 0, 600, 800);
            const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
            await travauxStockage.stockerBlob('FM_DOC', blob, '', '', { notifier: false });
            db.setSync('h2027_fichiersModelisation', [{ id: 'FM_DOC', nomFichier: 'feuille-fictive.png', typeMIME: 'image/png', tailleFichier: blob.size, source: 'modelisation', thumbnailDataUrl: '', dateImport: '2026-12-01T12:00:00Z' }]);
            const points = [];
            for (let i = 0; i <= 20; i++) points.push({ x: 0.2 + 0.03 * i, y: 0.3 + 0.02 * i, pressure: 0.5 });
            db.setSync('h2027_annotationsTravaux', [{ id: 'AN_FM_DOC', fichierId: 'FM_DOC', pages: { 0: { strokes: [{ tool: 'stylo', color: '#ff0000', lineWidth: 6, opacity: 1, points }], shapes: [], textAnnotations: [], stickers: [] } } }]);
            await db.flush();
        });
        await recharger(page);
        await ouvrirLOutil(page);
        await nouveauTableau(page);

        const rouges = (id) => page.evaluate(async (id) => {
            const b = await travauxStockage.recupererBlob(id);
            const i = await createImageBitmap(b);
            const c = document.createElement('canvas');
            c.width = i.width; c.height = i.height;
            const x = c.getContext('2d');
            x.drawImage(i, 0, 0);
            const d = x.getImageData(0, 0, c.width, c.height).data;
            let n = 0;
            for (let k = 0; k < d.length; k += 4) if (d[k] > 180 && d[k + 1] < 90 && d[k + 2] < 90) n++;
            return n;
        }, id);

        async function poserLaFeuille(avec) {
            await ouvrirLesPages(page);
            await page.locator('.tableau-pages-documents button').first().click();
            const coche = page.locator('#tableau-pages-avec-annotations');
            await expect(coche).toBeVisible();
            await expect(coche, 'cochée d\'office').toBeChecked();
            if (!avec) await coche.uncheck();
            // Un document d'une page : elle est cochée d'office.
            await expect(page.locator('#tableau-pages-poser')).toHaveText('Poser 1 page');
            const avant = (await images(page)).length;
            await page.locator('#tableau-pages-poser').click();
            await expect.poll(async () => (await images(page)).length, { timeout: 15000 }).toBe(avant + 1);
            return (await images(page))[avant].img;
        }
        const avec = await poserLaFeuille(true);
        const sans = await poserLaFeuille(false);
        expect(await rouges(avec), 'le trait rouge est dans l\'image').toBeGreaterThan(500);
        expect(await rouges(sans), 'la page nue n\'a rien de rouge').toBe(0);
        // Le document et son annotation n'ont pas changé.
        expect(await page.evaluate(() => db.getSync('h2027_annotationsTravaux', [])[0].pages[0].strokes.length)).toBe(1);
        expect(erreurs).toEqual([]);
    });
});

test.describe('images du tableau · écrire dessus, déplacer, agrandir', () => {
    async function unePhoto(page) {
        const montage = await tableauNeuf(page);
        await poserPhotos(page, [PAYSAGE]);
        const [image] = await images(page);
        return Object.assign(montage, { image });
    }

    test('⭐ ce qui COMMENCE sur l\'image lui est attaché (trait, forme, texte) et la suit ; ce qui commence à côté reste libre', async ({ page }) => {
        const { image, erreurs } = await unePhoto(page);
        const cx = image.x + image.l / 2, cy = image.y + image.l * image.r / 2;
        await choisir(page, 'stylo');
        await glisser(page, [cx - 80, cy - 40], [cx + 60, cy + 30]);
        await glisser(page, [30, 30], [image.x + 40, image.y + 40]);   // commence dans le vide, finit sur l'image : libre
        await choisir(page, 'rectangle');
        await glisser(page, [cx + 20, cy - 60], [cx + 90, cy - 20]);
        let o = await objets(page);
        expect(o.map((x) => [x.k, x.sur || null, x.sl || null])).toEqual([['image', null, null], ['trait', image.id, image.l], ['trait', null, null], ['forme', image.id, image.l]]);
        // Les points du trait attaché se comptent depuis le coin de l'image.
        expect(o[1].p[0]).toBeCloseTo(image.l / 2 - 80, 0);
        expect(o[1].p[1]).toBeCloseTo(image.l * image.r / 2 - 40, 0);
        expect(o[3].x1).toBeCloseTo(image.l / 2 + 20, 0);
        const attaches = JSON.stringify([o[1], o[3]]);
        const libre = JSON.stringify(o[2]);

        // L'image déplacée : un seul objet change dans le contenu, et l'écriture se peint ailleurs.
        const avant = await peint(page, 'encre');
        await choisir(page, 'selection');
        await glisser(page, [image.x + 30, image.y + image.l * image.r - 20], [image.x + 130, image.y + image.l * image.r + 40]);
        o = await objets(page);
        expect(o[0].x).toBeCloseTo(image.x + 100, 0);
        expect(o[0].y).toBeCloseTo(image.y + 60, 0);
        expect(JSON.stringify([o[1], o[3]]), 'ce qui est attaché n\'est pas réécrit').toBe(attaches);
        expect(JSON.stringify(o[2]), 'le trait libre n\'a pas bougé').toBe(libre);
        // Le moteur repeint à l'image d'écran suivante : la lecture du canevas l'attend (lue trop tôt, elle était intermittente).
        await expect.poll(() => peint(page, 'encre'), 'l\'encre est repeinte, toute').toBeGreaterThan(avant * 0.9);
        // Toucher l'écriture attachée à sa NOUVELLE place la prend ; à l'ancienne, c'est l'image.
        await toucher(page, cx + 100 + 55, cy + 60 - 60);   // le bord haut du rectangle, déplacé
        expect(await pris(page)).toEqual([o[3].id]);
        await annuler(page);
        expect((await objets(page))[0].x).toBe(image.x);
        await retablir(page);
        expect((await objets(page))[0].x).toBeCloseTo(image.x + 100, 0);
        expect(erreurs).toEqual([]);
    });

    // Leçon de l'essai iPad de B2 (28 déc.) : un vrai contact tremble de quelques pixels avant de se lever.
    for (const source of ['pen', 'touch']) {
        test('⭐ ' + (source === 'pen' ? 'au Pencil' : 'au doigt') + ', un contact qui tremble : le Texte s\'ouvre SUR l\'image et lui est attaché ; le trait commencé dessus aussi', async ({ page }) => {
            const { image, erreurs } = await unePhoto(page);
            const contact = (type, x, y) => page.evaluate(([type, source, x, y]) => {
                const sc = document.getElementById('model-tableau-scene'); const r = sc.getBoundingClientRect();
                (type === 'pointerdown' ? sc : window).dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 41, pointerType: source, isPrimary: true, clientX: r.left + x, clientY: r.top + y, pressure: type === 'pointerup' ? 0 : 0.4, button: 0, buttons: type === 'pointerup' ? 0 : 1 }));
            }, [type, source, x, y]);
            if (source === 'touch') await page.evaluate(() => window.modelisation.tableauOuvert().moteur.definirEcrireAuDoigt(true));
            await choisir(page, 'texte');
            const x = image.x + 80, y = image.y + 70;
            await contact('pointerdown', x, y);
            await contact('pointermove', x + 5, y + 4);
            await contact('pointermove', x + 7, y + 6);
            await contact('pointerup', x + 7, y + 6);
            const zone = page.locator(SCENE + ' .tableau-zone-texte');
            await expect(zone).toHaveCount(1);
            await zone.click();
            await page.keyboard.type('Mot fictif');
            await choisir(page, 'stylo');
            await contact('pointerdown', x + 100, y + 60);
            for (let i = 1; i <= 6; i++) await contact('pointermove', x + 100 + i * 12 + (i % 2), y + 60 + (i % 3));
            await contact('pointerup', x + 172, y + 60);
            const o = await objets(page);
            expect(o.map((k) => [k.k, k.sur || null])).toEqual([['image', null], ['texte', image.id], ['trait', image.id]]);
            expect(o[1].text).toBe('Mot fictif');
            expect(o[1].x, 'le texte est compté depuis le coin de l\'image').toBeLessThan(image.l);
            expect(erreurs).toEqual([]);
        });
    }

    test('⭐ un coin agrandit l\'image sans la déformer ; l\'écriture attachée grandit avec elle, épaisseur comprise', async ({ page }) => {
        const { image, erreurs } = await unePhoto(page);
        await choisir(page, 'stylo');
        await page.evaluate(() => window.travauxOutils.setEpaisseurActive && window.travauxOutils.setEpaisseurActive(6));
        await glisser(page, [image.x + 60, image.y + 60], [image.x + 200, image.y + 60]);
        const trait0 = JSON.stringify((await objets(page))[1]);
        const boite = () => page.evaluate(() => {
            const c = document.querySelector('#model-tableau-scene canvas.tableau-couche-encre');
            const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
            let x1 = 1e9, x2 = -1, y1 = 1e9, y2 = -1;
            for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 128) { x1 = Math.min(x1, x); x2 = Math.max(x2, x); y1 = Math.min(y1, y); y2 = Math.max(y2, y); }
            return { l: x2 - x1 + 1, h: y2 - y1 + 1 };
        });
        const petit = await boite();
        // Le coin haut-gauche, tiré vers le haut et la gauche : le coin bas-droit ne bouge pas.
        await choisir(page, 'selection');
        await toucher(page, image.x + image.l - 30, image.y + image.l * image.r - 30);
        expect(await pris(page)).toEqual([image.id]);
        await glisser(page, [image.x, image.y], [image.x - 120, image.y - 40]);
        const [grande, trait] = await objets(page);
        expect(grande.r, 'les proportions sont gardées').toBe(image.r);
        expect(grande.l).toBeGreaterThan(image.l + 50);
        expect(grande.x + grande.l).toBeCloseTo(image.x + image.l, 0);
        expect(grande.y + grande.l * grande.r).toBeCloseTo(image.y + image.l * image.r, 0);
        expect(JSON.stringify(trait), 'le trait n\'est pas réécrit').toBe(trait0);
        const k = grande.l / image.l;
        // Même attente : le trait est repeint à l'image d'écran suivante.
        await expect.poll(async () => Math.abs((await boite()).l / petit.l - k), 'le trait s\'allonge comme l\'image').toBeLessThan(0.05);
        const grand = await boite();
        expect(grand.h / petit.h, 'son épaisseur suit').toBeGreaterThan(1 + (k - 1) * 0.5);
        await annuler(page);
        expect((await objets(page))[0]).toEqual(image);
        expect(erreurs).toEqual([]);
    });

    test('⭐ supprimer l\'image emporte ce qui est écrit dessus, Annuler remet tout ; Dupliquer copie l\'image AVEC son écriture, sur le même fichier', async ({ page }) => {
        const { image, erreurs } = await unePhoto(page);
        await choisir(page, 'stylo');
        await glisser(page, [image.x + 60, image.y + 60], [image.x + 200, image.y + 100]);
        await glisser(page, [20, 20], [80, 40]);
        await choisir(page, 'selection');
        await toucher(page, image.x + image.l - 30, image.y + image.l * image.r - 30);
        const avant = await objets(page);
        await page.locator('#model-conteneur-document #travaux-btn-supprimer').first().click();
        expect((await objets(page)).map((o) => o.k), 'le trait libre reste').toEqual(['trait']);
        await annuler(page);
        expect(await objets(page)).toEqual(avant);
        await toucher(page, image.x + image.l - 30, image.y + image.l * image.r - 30);
        await page.locator('#model-conteneur-document #travaux-btn-dupliquer').first().click();
        const apres = await objets(page);
        expect(apres.length).toBe(5);
        const copie = apres.find((o) => o.k === 'image' && o.id !== image.id);
        const suivi = apres.find((o) => o.sur === copie.id);
        expect(copie.img, 'le même fichier, pas un second').toBe(image.img);
        expect(suivi.p).toEqual(avant[1].p);
        expect((await rangement(page)).liste.length).toBe(1);
        expect(await pris(page)).toContain(copie.id);
        expect(erreurs).toEqual([]);
    });

    test('⭐ « Mettre devant », « Mettre derrière » : l\'ordre des images change, se voit au toucher, et se défait', async ({ page }) => {
        const { erreurs } = await tableauNeuf(page);
        await poserPhotos(page, [PAYSAGE, PORTRAIT]);
        const [a, b] = await images(page);
        const commun = [b.x + b.l / 2, b.y + 20];   // un point où les deux se couvrent
        await choisir(page, 'selection');
        await toucher(page, 5, 5);
        expect(await pris(page)).toEqual([]);
        await expect(page.locator('#model-tableau-ordre')).toBeHidden();
        await toucher(page, commun[0], commun[1]);
        expect(await pris(page), 'la dernière posée est devant').toEqual([b.id]);
        await page.locator('#model-tableau-ordre button', { hasText: 'Mettre derrière' }).click();
        expect((await images(page)).map((o) => o.id)).toEqual([b.id, a.id]);
        await toucher(page, 5, 5);
        await toucher(page, commun[0], commun[1]);
        expect(await pris(page)).toEqual([a.id]);
        await annuler(page);
        expect((await images(page)).map((o) => o.id)).toEqual([a.id, b.id]);
        await toucher(page, a.x + 10, a.y + a.l * a.r - 10);
        expect(await pris(page)).toEqual([a.id]);
        await page.locator('#model-tableau-ordre button', { hasText: 'Mettre devant' }).click();
        expect((await images(page)).map((o) => o.id)).toEqual([b.id, a.id]);
        expect(erreurs).toEqual([]);
    });

    test('⭐ « Cacher ce qui est écrit » : l\'encre disparaît, les images restent et se prennent encore ; écrire remontre tout ; un tableau rouvert montre tout', async ({ page }) => {
        const { image, id, erreurs } = await unePhoto(page);
        await choisir(page, 'stylo');
        await glisser(page, [image.x + 60, image.y + 60], [image.x + 200, image.y + 100]);
        await glisser(page, [20, 60], [120, 90]);
        const bouton = page.locator('#model-btn-cacher-ecrit');
        await expect(bouton).toHaveAttribute('aria-pressed', 'false');
        const encre = await peint(page, 'encre');
        const photos = await peint(page, 'images');
        expect(encre).toBeGreaterThan(100);
        await bouton.click();
        await expect(bouton).toHaveAttribute('aria-pressed', 'true');
        await expect.poll(() => peint(page, 'encre')).toBe(0);
        expect(await peint(page, 'images')).toBe(photos);
        expect((await objets(page)).length, 'rien n\'est retiré du contenu').toBe(3);
        // La Sélection ne prend que les images : le trait caché ne se prend pas, même touché.
        await choisir(page, 'selection');
        await toucher(page, 70, 75);
        expect(await pris(page)).toEqual([]);
        await toucher(page, image.x + 130, image.y + 80);
        expect(await pris(page)).toEqual([image.id]);
        await expect(bouton, 'prendre une image ne remontre rien').toHaveAttribute('aria-pressed', 'true');
        // Écrire remontre tout.
        await choisir(page, 'stylo');
        await glisser(page, [20, 120], [120, 150]);
        await expect(bouton).toHaveAttribute('aria-pressed', 'false');
        await expect.poll(() => peint(page, 'encre')).toBeGreaterThan(encre);
        // L'état ne s'enregistre pas.
        await bouton.click();
        await attendreEnregistre(page);
        expect(JSON.stringify(await page.evaluate(async (id) => [db.getSync('h2027_tableauxBlancs'), await db.get('h2027_tableauBlanc_' + id)], id))).not.toMatch(/cach/i);
        await page.locator('#model-btn-fermer').click();
        await expect.poll(() => ouvert(page)).toBeNull();
        await page.locator('#model-btn-tableaux').click();
        await page.locator('#model-tableaux-dropdown [data-action="modelisation.ouvrirTableau"]').click();
        await expect.poll(async () => (await ouvert(page))?.objets).toBe(4);
        await expect(bouton).toHaveAttribute('aria-pressed', 'false');
        await expect.poll(() => peint(page, 'encre')).toBeGreaterThan(encre);
        expect(erreurs).toEqual([]);
    });
});

test.describe('images du tableau · ce que deviennent les fichiers', () => {
    const fermer = async (page) => {
        await page.locator('#model-btn-fermer').click();
        await expect.poll(() => ouvert(page)).toBeNull();
    };
    const supprimerImage = async (page, image) => {
        await choisir(page, 'selection');
        await toucher(page, 5, 5);   // lâcher ce qui est pris
        await toucher(page, image.x + 15, image.y + image.l * image.r - 15);
        expect(await pris(page)).toEqual([image.id]);
        await page.locator('#model-conteneur-document #travaux-btn-supprimer').first().click();
    };

    test('⭐ une image supprimée garde son fichier tant qu\'Annuler peut la ramener ; il part à la fermeture du tableau', async ({ page }) => {
        const { erreurs } = await tableauNeuf(page);
        await poserPhotos(page, [PAYSAGE, PORTRAIT]);
        const [a, b] = await images(page);
        await supprimerImage(page, b);
        await attendreEnregistre(page);
        expect(await fichierPresent(page, b.img), 'le tableau est ouvert : Annuler peut la ramener').toBe(true);
        expect((await rangement(page)).liste.length).toBe(2);
        await annuler(page);
        expect((await images(page)).length).toBe(2);
        await expect.poll(() => peint(page, 'images')).toBeGreaterThan(20000);
        expect((await memoire(page)).absentes, 'ramenée, elle se repeint').toBe(0);
        await retablir(page);
        await fermer(page);
        await expect.poll(() => fichierPresent(page, b.img)).toBe(false);
        const r = await rangement(page);
        expect(r.liste.map((f) => f.id)).toEqual([a.img]);
        expect(r.fiches[0].images).toEqual([a.img]);
        expect(await fichierPresent(page, a.img)).toBe(true);
        expect(erreurs).toEqual([]);
    });

    test('⭐ un tableau copié partage ses images : l\'original supprimé, la copie les montre ; la copie supprimée, les fichiers partent', async ({ page }) => {
        const { id, erreurs } = await tableauNeuf(page);
        await poserPhotos(page, [PAYSAGE]);
        const [a] = await images(page);
        await attendreEnregistre(page);
        const rangee = (tid) => page.locator('#model-tableaux-dropdown .tableau-menu-rangee').filter({ has: page.locator('[data-param="' + tid + '"]') }).first();
        await page.locator('#model-btn-tableaux').click();
        await rangee(id).locator('[data-action="modelisation.dupliquerTableau"]').click();
        await expect.poll(async () => (await rangement(page)).fiches.length).toBe(2);
        const copie = (await rangement(page)).fiches.find((f) => f.id !== id);
        expect(copie.images).toEqual([a.img]);
        expect((await rangement(page)).liste.length, 'un seul fichier pour deux tableaux').toBe(1);

        const supprimerTableau = async (tid) => {
            if (!(await page.locator('#model-tableaux-dropdown').isVisible())) await page.locator('#model-btn-tableaux').click();
            await rangee(tid).locator('[data-action="modelisation.supprimerTableau"]').click();
            await page.getByRole('dialog').filter({ hasText: 'Supprimer le tableau' }).getByRole('button', { name: 'Supprimer' }).click();
        };
        await supprimerTableau(id);
        await expect.poll(async () => (await rangement(page)).fiches.length).toBe(1);
        await souffler(page);
        expect(await fichierPresent(page, a.img), 'la copie le désigne encore').toBe(true);
        expect((await rangement(page)).liste.length).toBe(1);
        // La copie s'ouvre et montre l'image.
        await page.evaluate((tid) => window.modelisation.ouvrirTableau(tid), copie.id);
        await expect.poll(async () => (await ouvert(page))?.id).toBe(copie.id);
        await expect.poll(() => peint(page, 'images')).toBeGreaterThan(20000);
        expect((await memoire(page)).absentes).toBe(0);
        await supprimerTableau(copie.id);
        await expect.poll(async () => (await rangement(page)).fiches.length).toBe(0);
        await expect.poll(() => fichierPresent(page, a.img)).toBe(false);
        expect((await rangement(page)).liste).toEqual([]);
        expect(erreurs).toEqual([]);
    });

    test('⭐ un fichier absent de l\'appareil : un cadre gris à la place de l\'image, le tableau s\'ouvre, rien n\'est retiré', async ({ page }) => {
        const { id, erreurs } = await tableauNeuf(page);
        await poserPhotos(page, [PAYSAGE]);
        const [a] = await images(page);
        await attendreEnregistre(page);
        const pleine = await peint(page, 'images');
        await fermer(page);
        await page.evaluate((idFichier) => db.deleteBlob(idFichier), a.img);
        await page.evaluate((tid) => window.modelisation.ouvrirTableau(tid), id);
        await expect.poll(async () => (await ouvert(page))?.id).toBe(id);
        await expect.poll(async () => (await memoire(page)).absentes).toBe(1);
        await expect.poll(() => peint(page, 'images'), 'le cadre occupe la place de l\'image').toBeGreaterThan(pleine * 0.95);
        // Le cadre est gris, pas la photo : au centre du mot, des pixels sombres sur fond clair.
        const gris = await page.evaluate(() => {
            const c = document.querySelector('#model-tableau-scene canvas.tableau-couche-images');
            const o = window.modelisation.tableauOuvert().moteur.contenu().objets[0];
            const k = c.width / c.getBoundingClientRect().width;   // un écran Retina peint deux pixels par point
            const d = c.getContext('2d').getImageData(Math.round((o.x + 5) * k), Math.round((o.y + 5) * k), 1, 1).data;
            return [d[0], d[1], d[2]];
        });
        expect(gris).toEqual([0xe3, 0xe6, 0xea]);
        // Elle se déplace quand même, et rien n'est retiré du contenu ni de la liste.
        await choisir(page, 'selection');
        await glisser(page, [a.x + 20, a.y + 20], [a.x + 60, a.y + 50]);
        expect((await images(page))[0].x).toBeCloseTo(a.x + 40, 0);
        await fermer(page);
        expect((await rangement(page)).liste.map((f) => f.id)).toEqual([a.img]);
        expect(erreurs).toEqual([]);
    });

    test('⭐ sur 30 images éparpillées, seules celles proches de la fenêtre sont décodées ; se déplacer libère les autres', async ({ page }) => {
        const { id } = await tableauNeuf(page);
        await poserPhotos(page, [PAYSAGE]);
        const [a] = await images(page);
        await attendreEnregistre(page);
        // Trente images, trente fichiers (le même contenu fictif, rangé trente fois), à 600 unités l'une de l'autre.
        await page.evaluate(async ({ id, a }) => {
            const blob = await travauxStockage.recupererBlob(a.img);
            const o = [];
            for (let i = 0; i < 30; i++) {
                const f = await window.TableauBlancTableaux.inscrireImage('h2027', blob, { largeur: 1200, hauteur: 800 });
                o.push({ id: 'img' + i, k: 'image', img: f.id, x: i * 600, y: 100, l: 400, r: a.r });
            }
            await window.TableauBlancTableaux.enregistrerContenu('h2027', id, { version: 1, objets: o });
            await db.flush();
        }, { id, a });
        await page.locator('#model-btn-fermer').click();
        await expect.poll(() => ouvert(page)).toBeNull();
        await page.evaluate((tid) => window.modelisation.ouvrirTableau(tid), id);
        await expect.poll(async () => (await ouvert(page))?.objets).toBe(30);
        // La fenêtre (1 071 unités) et sa marge d'une demi-fenêtre de chaque côté : trois images, pas trente.
        await expect.poll(async () => (await memoire(page)).decodees).toBe(3);
        let m = await memoire(page);
        expect(m.connues, 'les 27 autres ne sont même pas lues').toBe(3);
        const dpr = await page.evaluate(() => window.devicePixelRatio || 1);   // sur un écran Retina, le palier utile double
        expect(m.pixels, 'décodées au palier utile, pas à la taille du fichier').toBeLessThanOrEqual(3 * (400 * dpr) * (267 * dpr) * 1.1);
        // « Tout voir » : les trente entrent dans la fenêtre, toutes petites ; elles sont décodées petites.
        await page.evaluate(() => window.modelisation.tableauOuvert().moteur.toutVoir());
        await expect.poll(async () => (await memoire(page)).decodees, { timeout: 15000 }).toBe(30);
        m = await memoire(page);
        // Les trois déjà décodées gardent leur palier : seules les 27 neuves le sont au plus petit.
        expect(m.pixels).toBeLessThanOrEqual((27 + 3 * dpr * dpr) * 400 * 267 * 1.1);
        // Revenir à 100 % : la fenêtre n'en montre plus qu'une poignée, les autres sont libérées.
        await page.evaluate(() => window.modelisation.tableauOuvert().moteur.zoomCent());
        await expect.poll(async () => (await memoire(page)).decodees).toBeLessThanOrEqual(5);
    });
});

test.describe('images du tableau · le codex', () => {
    test('⭐ codex enregistré, ouvert sur un appareil vide : le fichier de l\'image y est, le tableau s\'ouvre par l\'écran et la montre', async ({ page, browser }) => {
        test.slow();   // deux appareils : le double de chargements
        const { id, erreurs } = await tableauNeuf(page);
        await poserPhotos(page, [PAYSAGE]);
        const [a] = await images(page);
        await choisir(page, 'stylo');
        await glisser(page, [a.x + 60, a.y + 60], [a.x + 200, a.y + 100]);
        const rendu = await page.evaluate(async () => {
            window.SecuriteExportPreview.previewZipEtConfirmer = async () => true;
            const codex = await Codex.generer({ nom: 'Codex du banc', confirmerCopiesManquantes: async () => true });
            const zip = await JSZip.loadAsync(await codex.blob.arrayBuffer());
            const donnees = JSON.parse(await zip.file('donnees.json').async('string'));
            const o = new Uint8Array(await codex.blob.arrayBuffer());
            let binaire = '';
            for (let i = 0; i < o.length; i += 0x8000) binaire += String.fromCharCode.apply(null, o.subarray(i, i + 0x8000));
            return { b64: btoa(binaire), entrees: Object.keys(zip.files), liste: donnees.h2027_imagesTableauBlanc, fiches: donnees.h2027_tableauxBlancs };
        });
        expect(rendu.liste.map((f) => f.id)).toEqual([a.img]);
        expect(rendu.fiches[0].images).toEqual([a.img]);
        expect(rendu.entrees.filter((e) => e.indexOf(a.img) !== -1).length, 'le fichier de l\'image est dans le codex').toBeGreaterThanOrEqual(1);

        const contexte = await browser.newContext({ viewport: { width: 1180, height: 820 } });
        const ailleurs = await contexte.newPage();
        ailleurs.setDefaultTimeout(20000);
        ailleurs.on('dialog', (d) => d.accept().catch(() => {}));
        await fichiersEnBaseSousWebkit(ailleurs);
        await ailleurs.goto(indexHtml);
        await attendreApplication(ailleurs);
        await preparer(ailleurs);
        await ailleurs.evaluate(async (b64) => {
            const octets = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
            await Codex.charger(new File([octets], 'codex-du-banc.zip', { type: 'application/zip' }));
            await db.flush();
        }, rendu.b64);
        const la = await rangement(ailleurs);
        expect(la.liste.map((f) => [f.id, f.blobStatut || null])).toEqual([[a.img, null]]);
        expect(la.fichiers[a.img], 'le fichier est rangé sur l\'appareil neuf').not.toBeNull();
        await ailleurs.reload();
        await attendreApplication(ailleurs);
        await preparer(ailleurs);
        expect(await fichierPresent(ailleurs, a.img), 'le démarrage ne l\'a pas retiré').toBe(true);
        await ouvrirLOutil(ailleurs);
        await ailleurs.locator('#model-btn-tableaux').click();
        await ailleurs.locator('#model-tableaux-dropdown [data-action="modelisation.ouvrirTableau"]').click();
        await expect.poll(async () => (await ouvert(ailleurs))?.id).toBe(id);
        await expect.poll(() => peint(ailleurs, 'images')).toBeGreaterThan(20000);
        expect((await memoire(ailleurs)).absentes).toBe(0);
        expect((await objets(ailleurs)).map((o) => [o.k, o.sur || null])).toEqual([['image', null], ['trait', a.id]]);
        await expect.poll(() => peint(ailleurs, 'encre'), 'le trait attaché est peint').toBeGreaterThan(50);
        await contexte.close();
        expect(erreurs).toEqual([]);
    });
});

test.describe('lot C-b · « Reprendre… » un tableau', () => {
    const GROUPES_HIVER = [GROUPES[0], { id: 'GC_B', coursId: 'C_BANC_1', groupeNum: '00002', trimestreId: 'h2027', actif: true }];
    const fiche = (id, nom, groupe, plus = {}) => Object.assign({ id, nom, fond: 'quadrille', groupeCoursId: groupe, dateCreation: '2026-10-01T12:00:00Z', dateModification: '2026-10-01T12:00:00Z' }, plus);
    const CONTENU_AUT = { version: 1, objets: [
        { id: 'i1', k: 'image', img: 'TI_AUT', x: 100, y: 80, l: 600, r: 2 / 3 },
        { id: 't1', k: 'trait', o: 'stylo', c: '#111111', e: 4, p: [50, 50, 0, 300, 200, 0], sur: 'i1', sl: 600 },
        { id: 't2', k: 'trait', o: 'stylo', c: '#111111', e: 4, p: [800, 100, 0, 900, 300, 0] }
    ] };
    const ESPACE_REPRISE = {
        trimestres: [Object.assign({}, TRIMESTRES[0], { archive: true }), TRIMESTRES[1]], trimestreActif: 'h2027', cours: COURS,
        h2027_groupesCours: GROUPES_HIVER,
        a2026_groupesCours: [{ id: 'GC_AUT', coursId: 'C_BANC_1', groupeNum: '00009', trimestreId: 'a2026', actif: true }],
        a2026_tableauxBlancs: [fiche('TB_AUT', 'Analyse du plan', 'GC_AUT', { images: ['TI_AUT'] })],
        a2026_tableauBlanc_TB_AUT: CONTENU_AUT,
        a2026_imagesTableauBlanc: [{ id: 'TI_AUT', nomFichier: 'TI_AUT.jpg', typeMIME: 'image/jpeg', largeur: 1200, hauteur: 800, source: 'tableau-blanc' }],
        h2027_tableauxBlancs: [fiche('TB_B', 'Tableau du groupe 2', 'GC_B')],
        h2027_tableauBlanc_TB_B: { version: 1, objets: [] }
    };
    const bouton = (page) => page.locator('#model-btn-reprendre');
    const fenetre = (page) => page.locator('#overlay-model-reprise [role="dialog"]');

    async function monter(page, espace = ESPACE_REPRISE) {
        const erreurs = [];
        page.on('pageerror', (e) => erreurs.push(String(e)));
        await demarrer(page, espace);
        await page.evaluate(async (b64) => {
            const octets = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
            await travauxStockage.stockerBlob('TI_AUT', new Blob([octets], { type: 'image/jpeg' }), '', '', { notifier: false });
            await window.changerGroupeCoursActifV2('GC_A');
            await db.flush();
        }, readFileSync(PAYSAGE).toString('base64'));
        await ouvrirLOutil(page);
        return erreurs;
    }
    const reprendre = async (page, id, avecEcrit = true) => {
        const avant = await ouvert(page);
        await bouton(page).click();
        if (!avecEcrit) await fenetre(page).locator('#model-reprise-avec-ecrit').uncheck();
        await fenetre(page).locator('.model-reprise-ligne[data-tableau="' + id + '"]').click();
        await expect.poll(async () => { const o = await ouvert(page); return o && (!avant || o.id !== avant.id) ? o.id : null; }).not.toBeNull();
        return (await ouvert(page)).id;
    };

    test('⭐ la fenêtre offre les tableaux des autres groupes et trimestres, la case cochée ; le tableau choisi arrive en COPIE, avec ses images et ce qui est écrit', async ({ page }) => {
        const erreurs = await monter(page);
        await expect(bouton(page)).toBeEnabled();
        await expect(bouton(page)).toHaveAttribute('title', 'Reprendre un document ou un tableau d’un autre groupe ou trimestre');
        await bouton(page).click();
        await expect(fenetre(page).locator('.modal-titre')).toHaveText('Reprendre un tableau');
        expect(await fenetre(page).locator('.model-reprise-part, .model-reprise-trimestre, .model-reprise-groupe, .model-reprise-ligne').allTextContents()).toEqual([
            'Hiver 2027', '601-101 · gr. 00002', 'Tableau du groupe 2',
            'Automne 2026', '601-101 · gr. 00009', 'Analyse du plan'
        ]);
        await expect(fenetre(page).locator('#model-reprise-avec-ecrit')).toBeChecked();
        await expect(fenetre(page).locator('.model-reprise-case')).toHaveText('Avec ce qui est écrit');
        const hauteurs = await fenetre(page).locator('.model-reprise-ligne, .model-reprise-case').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height));
        expect(Math.min(...hauteurs), 'une cible de 44 px au moins').toBeGreaterThanOrEqual(44);
        await page.keyboard.press('Escape');
        await expect(fenetre(page)).toHaveCount(0);
        expect((await rangement(page)).fiches.length, 'Échap ne reprend rien').toBe(1);

        const id = await reprendre(page, 'TB_AUT');
        expect(id).not.toBe('TB_AUT');
        const la = await rangement(page);
        expect(la.fiches.find((f) => f.id === id)).toMatchObject({ nom: 'Analyse du plan', fond: 'quadrille', repriseDe: 'TB_AUT', groupeCoursId: 'GC_A', images: ['TI_AUT'] });
        expect(la.liste.map((f) => f.id), 'la fiche de l\'image est inscrite à la liste d\'ici').toEqual(['TI_AUT']);
        expect((await objets(page)).map((o) => [o.k, o.sur || null])).toEqual([['image', null], ['trait', 'i1'], ['trait', null]]);
        await expect.poll(() => peint(page, 'images'), 'l\'image partagée est peinte').toBeGreaterThan(20000);
        expect((await memoire(page)).absentes).toBe(0);
        // La copie est affichée ici : « Reprendre… » ne l'offre pas.
        await bouton(page).click();
        expect(await fenetre(page).locator('.model-reprise-ligne').evaluateAll((els) => els.map((e) => e.getAttribute('data-tableau')))).toEqual(['TB_B', 'TB_AUT']);
        await page.keyboard.press('Escape');
        // L'original ne change pas.
        const original = await page.evaluate(async () => ({ fiches: db.getSync('a2026_tableauxBlancs', []), contenu: await db.get('a2026_tableauBlanc_TB_AUT') }));
        expect(original.fiches).toEqual(ESPACE_REPRISE.a2026_tableauxBlancs);
        expect(original.contenu).toEqual(CONTENU_AUT);
        // La page rechargée rend la copie.
        await attendreEnregistre(page);
        await recharger(page);
        expect((await rangement(page)).fiches.map((f) => f.id).sort()).toEqual([id, 'TB_B'].sort());
        expect(await page.evaluate((id) => db.get('h2027_tableauBlanc_' + id), id)).toMatchObject({ objets: [{ k: 'image' }, { k: 'trait' }, { k: 'trait' }] });
        expect(erreurs).toEqual([]);
    });

    test('⭐ case décochée : seules les images viennent ; la copie supprimée, le fichier RESTE (l\'original le désigne), l\'original supprimé ensuite, il part', async ({ page }) => {
        const erreurs = await monter(page);
        const id = await reprendre(page, 'TB_AUT', false);
        expect((await objets(page)).map((o) => o.k)).toEqual(['image']);
        await expect.poll(() => peint(page, 'images')).toBeGreaterThan(20000);
        expect(await peint(page, 'encre'), 'rien d\'écrit').toBe(0);

        await page.locator('#model-btn-tableaux').click();
        await page.locator('#model-tableaux-dropdown .tableau-menu-rangee').filter({ has: page.locator('[data-param="' + id + '"]') }).first().locator('[data-action="modelisation.supprimerTableau"]').click();
        await page.getByRole('dialog').filter({ hasText: 'Supprimer le tableau' }).getByRole('button', { name: 'Supprimer' }).click();
        await expect.poll(async () => (await rangement(page)).fiches.map((f) => f.id)).toEqual(['TB_B']);
        await souffler(page);
        expect((await rangement(page)).liste, 'sorti de la liste de l\'hiver').toEqual([]);
        expect(await fichierPresent(page, 'TI_AUT'), 'la liste de l\'automne le désigne encore').toBe(true);
        const r = await page.evaluate(async () => {
            const T = window.TableauBlancTableaux;
            return T.libererImages('a2026', T.supprimer('a2026', 'TB_AUT'));
        });
        expect(r.retires).toEqual(['TI_AUT']);
        expect(await fichierPresent(page, 'TI_AUT')).toBe(false);
        expect(erreurs).toEqual([]);
    });

    test('⭐ des documents ET des tableaux : deux parts nommées dans la même fenêtre ; un document se reprend comme avant', async ({ page }) => {
        const erreurs = await monter(page, Object.assign({}, ESPACE_REPRISE, {
            h2027_fichiersModelisation: [{ id: 'FM_B', nomFichier: 'texte-du-groupe-2.pdf', typeMIME: 'application/pdf', tailleFichier: 10, source: 'modelisation', groupeCoursId: 'GC_B', dateImport: '2026-12-01T12:00:00Z' }]
        }));
        await bouton(page).click();
        await expect(fenetre(page).locator('.modal-titre')).toHaveText('Reprendre un document ou un tableau');
        expect(await fenetre(page).locator('.model-reprise-part').allTextContents()).toEqual(['Documents', 'Tableaux']);
        expect(await fenetre(page).locator('.model-reprise-ligne').evaluateAll((els) => els.map((e) => e.getAttribute('data-id') || 'tableau:' + e.getAttribute('data-tableau')))).toEqual(['FM_B', 'tableau:TB_B', 'tableau:TB_AUT']);
        // Le fichier du document n'est pas sur l'appareil : la reprise du document le dit, comme au lot A.
        await fenetre(page).locator('.model-reprise-ligne[data-id="FM_B"]').click();
        await expect(erreurDite(page)).toContainText('Document introuvable');
        expect((await rangement(page)).fiches.length).toBe(1);
        expect(erreurs).toEqual([]);
    });

    test('⭐ un trimestre clos n\'est jamais la destination : « Reprendre… » n\'ouvre pas la fenêtre, aucun tableau n\'est créé', async ({ page }) => {
        const erreurs = [];
        page.on('pageerror', (e) => erreurs.push(String(e)));
        await demarrer(page, Object.assign({}, ESPACE_REPRISE, {
            trimestres: [Object.assign({}, TRIMESTRES[0], { archive: true, actif: true }), Object.assign({}, TRIMESTRES[1], { actif: false })],
            trimestreActif: 'a2026'
        }));
        await ouvrirLOutil(page);
        await page.evaluate(() => window.modelisation.reprendreDocument());
        await souffler(page);
        await expect(page.locator('#overlay-model-reprise')).toHaveCount(0);
        expect((await rangement(page, 'a2026')).fiches.map((f) => f.id)).toEqual(['TB_AUT']);
        // Même appelée sans la fenêtre, la reprise d'un tableau refuse d'écrire dans un trimestre clos.
        expect(await page.evaluate(() => window.refuserSiTrimestreClos(window.TableauBlancTableaux.cleListe('a2026'), 'banc', true))).toBe(true);
        expect(erreurs).toEqual([]);
    });
});

// BREAK-TESTS du lot C-b (28 déc. 2026), rejoués un à un puis remis : la case « Avec ce qui est écrit » ignorée à
// l'écran ; la copie rangée dans le groupe d'origine ; les tableaux déjà affichés offerts ; le refus du trimestre clos
// retiré d'avant la fenêtre ; les deux parts non nommées. Chacun fait rougir un essai du bloc « lot C-b ».

// BREAK-TESTS (28 déc. 2026), chacun rejoué sur ce banc puis remis. Voir le rapport du lot.
