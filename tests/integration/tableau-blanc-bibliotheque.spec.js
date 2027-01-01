// Tableau blanc, lot C2-a (28 déc. 2026) — LA BIBLIOTHÈQUE DE TABLEAUX MODÈLES, sur la vraie page, la vraie base et le
// vrai magasin de fichiers : « Garder en bibliothèque », « Utiliser dans ce trimestre », remplacer un modèle, et ce que
// deviennent les FICHIERS des images quand le trimestre d'origine est supprimé, quand un codex voyage, en démo, dans un
// trimestre clos.
//
// Tous les fichiers du banc sont FICTIFS (tests/fixtures/tableau-blanc-images/). L'ordre des écritures, la réunion de
// deux codex et le fichier anonymisé sont jugés en Vitest (tests/unit/tableau-blanc-bibliotheque.test.js).
// PAS jugé ici : Safari, l'iPad, le Pencil. Break-tests : dits au rapport du lot (§ 5), nommés à la fin du fichier.
import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
import { fichiersEnBaseSousWebkit } from './harness/fichiers-en-base-webkit.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');
const F = path.join(__dirname, '..', 'fixtures', 'tableau-blanc-images');
const PAYSAGE = path.join(F, 'photo-paysage.jpg');
const PORTRAIT = path.join(F, 'photo-portrait.jpg');

test.use({ viewport: { width: 1180, height: 820 } });

const TRIMESTRES = [
    { id: 'a2026', nom: 'Automne 2026', session: 'A', annee: '2026', actif: false },
    { id: 'h2027', nom: 'Hiver 2027', session: 'H', annee: '2027', actif: true },
    { id: 'e2026', nom: 'Été 2026', session: 'E', annee: '2026', actif: false, archive: true, dateFin: '2026-08-20' }
];
const COURS = [{ id: 'C_BANC_1', codeCours: '601-101', nomCours: 'Cours du banc' }];
const ESPACE = {
    trimestres: TRIMESTRES, trimestreActif: 'h2027', cours: COURS,
    h2027_groupesCours: [{ id: 'GC_A', coursId: 'C_BANC_1', groupeNum: '00001', trimestreId: 'h2027', actif: true }],
    a2026_groupesCours: [{ id: 'GC_AUT', coursId: 'C_BANC_1', groupeNum: '00009', trimestreId: 'a2026', actif: true }],
    e2026_groupesCours: [{ id: 'GC_ETE', coursId: 'C_BANC_1', groupeNum: '00005', trimestreId: 'e2026', actif: true }]
};

const SCENE = '#model-tableau-scene';
const FENETRE = '#modalBibliothequeTableaux';

async function preparer(page) {
    await page.evaluate(() => {
        if (window.backupReminder) window.backupReminder.reporterApresMiseAJourDuCodex();
        if (window.Codex) window.Codex.proposerAvantSuppression = async () => true;
    });
}
async function recharger(page) {
    await page.reload();
    await attendreApplication(page);
    await preparer(page);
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
async function ouvrirLOutil(page) {
    await page.evaluate(() => { afficherSection('animation'); });
    await expect(page.locator('#model-toolbar')).toBeVisible();
}
/** Rend un autre trimestre actif, comme le ferait l'écran des trimestres, et recharge. */
async function activer(page, id) {
    await page.evaluate(async (id) => {
        db.setSync('trimestres', (db.getSync('trimestres', []) || []).map((t) => Object.assign({}, t, { actif: t.id === id })));
        db.setSync('trimestreActif', id);
        await db.flush();
    }, id);
    await recharger(page);
}

const ouvert = (page) => page.evaluate(() => {
    const t = window.modelisation.tableauOuvert();
    return t ? { id: t.id, aEnregistrer: t.aEnregistrer } : null;
});
const objets = (page) => page.evaluate(() => window.modelisation.tableauOuvert().moteur.contenu().objets);
const images = async (page) => (await objets(page)).filter((o) => o.k === 'image');
const memoire = (page) => page.evaluate(() => window.modelisation.tableauOuvert().moteur.mesurer().images);
const choisir = (page, id) => page.evaluate((id) => { window.travauxOutils.setOutilActif(id); }, id);
const peint = (page, couche) => page.evaluate((couche) => {
    const c = document.querySelector('#model-tableau-scene canvas.tableau-couche-' + couche);
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++;
    return n;
}, couche);
const fichierPresent = (page, id) => page.evaluate(async (id) => !!(await travauxStockage.recupererBlob(id)), id);
const erreurs = (page) => { const e = []; page.on('pageerror', (x) => e.push(String(x))); return e; };

async function nouveauTableau(page) {
    const avant = await ouvert(page);
    await page.locator('#model-btn-tableaux').click();
    await page.locator('#model-tableaux-dropdown .tableau-menu-nouveau').click();
    await expect.poll(async () => { const o = await ouvert(page); return o && (!avant || o.id !== avant.id) ? o.id : null; }).not.toBeNull();
    await expect(page.locator(SCENE)).toBeVisible();
    return (await ouvert(page)).id;
}
async function attendreEnregistre(page) {
    await expect.poll(async () => (await ouvert(page)).aEnregistrer, { timeout: 8000 }).toBe(false);
    await page.evaluate(() => db.flush());
}
async function poserPhotos(page, fichiers) {
    const avant = (await images(page)).length;
    await page.locator('#model-btn-image').click();
    const [selecteur] = await Promise.all([page.waitForEvent('filechooser'), page.locator('#model-image-photo').click()]);
    await selecteur.setFiles(fichiers);
    await expect.poll(async () => (await images(page)).length, { timeout: 10000 }).toBe(avant + fichiers.length);
}
async function tracer(page, de, vers) {
    await choisir(page, 'stylo');
    const r = await page.locator(SCENE).boundingBox();
    await page.mouse.move(r.x + de[0], r.y + de[1]);
    await page.mouse.down();
    await page.mouse.move(r.x + (de[0] + vers[0]) / 2, r.y + (de[1] + vers[1]) / 2, { steps: 3 });
    await page.mouse.move(r.x + vers[0], r.y + vers[1], { steps: 3 });
    await page.mouse.up();
}

/** Ce que la base et le magasin portent pour la bibliothèque. */
const bibliotheque = (page) => page.evaluate(async () => {
    const fiches = db.getSync('bibliothequeTableaux', []) || [];
    const liste = db.getSync('imagesTableauxBibliotheque', []) || [];
    const fichiers = {};
    for (const f of liste) { const b = await travauxStockage.recupererBlob(f.id); fichiers[f.id] = b ? { taille: b.size, type: b.type } : null; }
    const contenus = {};
    for (const m of fiches) contenus[m.id] = await db.get('bibliothequeTableau_' + m.id, null);
    return { fiches, liste, fichiers, contenus, cles: db.keysSync().filter((k) => /bibliothequeTableau|TableauxBibliotheque/.test(k)).sort() };
});
const duTrimestre = (page, t = 'h2027') => page.evaluate(async (t) => {
    const fiches = db.getSync(t + '_tableauxBlancs', []) || [];
    const contenus = {};
    for (const f of fiches) contenus[f.id] = await db.get(t + '_tableauBlanc_' + f.id, null);
    return { fiches, contenus, images: db.getSync(t + '_imagesTableauBlanc', []) || [] };
}, t);

/** « Garder en bibliothèque » par le menu des tableaux : ouvre la question. */
async function demanderDeGarder(page, id) {
    await page.locator('#model-btn-tableaux').click();
    await page.locator('#model-tableaux-dropdown [data-action="tableauBlancBibliotheque.garder"][data-param="' + id + '"]').click();
    await expect(page.locator('#overlay-tableau-garder')).toBeVisible();
}
/** Le geste entier : la question, ses réponses, puis l'attente du modèle rangé. */
async function garder(page, id, { nom, sansEcrit, choix } = {}) {
    const avant = await bibliotheque(page);
    await demanderDeGarder(page, id);
    if (nom !== undefined) await page.locator('#tableau-garder-nom').fill(nom);
    if (sansEcrit) await page.locator('#tableau-garder-avec-ecrit').uncheck();
    if (choix) await page.locator('#tableau-garder-' + choix).check();
    await page.locator('#tableau-garder-confirmer').click();
    await expect(page.locator('#overlay-tableau-garder')).toHaveCount(0);
    await expect.poll(async () => JSON.stringify((await bibliotheque(page)).fiches) !== JSON.stringify(avant.fiches), { timeout: 15000 }).toBe(true);
    await page.evaluate(() => db.flush());
    return bibliotheque(page);
}
async function ouvrirLaBibliotheque(page) {
    await page.locator('#model-btn-tableaux').click();
    await page.locator('#model-menu-bibliotheque').click();
    await expect(page.locator(FENETRE)).toBeVisible();
}
const boutonUtiliser = (page, id) => page.locator(FENETRE + ' [data-action="tableauBlancBibliotheque.utiliser"][data-param="' + id + '"]');

async function supprimerLeTableau(page, id) {
    await page.locator('#model-btn-tableaux').click();
    await page.locator('#model-tableaux-dropdown [data-action="modelisation.supprimerTableau"][data-param="' + id + '"]').click();
    await page.getByRole('dialog').filter({ hasText: 'Supprimer le tableau' }).getByRole('button', { name: 'Supprimer' }).click();
}

/** Un tableau à deux photos et un trait, dans le groupe affiché ; rend son id et ses deux images. */
async function tableauAPhotos(page, { sansAttendre } = {}) {
    await ouvrirLOutil(page);
    const id = await nouveauTableau(page);
    await poserPhotos(page, [PAYSAGE, PORTRAIT]);
    const [a, b] = await images(page);
    await tracer(page, [80, 520], [300, 560]);
    if (!sansAttendre) await attendreEnregistre(page);
    return { id, a, b };
}

test.beforeEach(async ({ page }) => {
    test.setTimeout(60000);   // garder, recharger, réutiliser : trente secondes sont justes sous WebKit
    page.setDefaultTimeout(20000);
    page.on('dialog', (d) => d.accept().catch(() => {}));
});

test.describe('bibliothèque de tableaux · garder, puis utiliser', () => {
    test('⭐ LE CAS DU LOT : un tableau à photos gardé, son trimestre supprimé, un autre clos définitivement, la page rechargée : le modèle utilisé montre ses photos', async ({ page }) => {
        const e = erreurs(page);
        await demarrer(page, Object.assign({}, ESPACE, {
            e2026_tableauxBlancs: [{ id: 'TB_ETE', nom: 'Tableau de l\'été', fond: 'uni', groupeCoursId: 'GC_ETE', dateCreation: '2026-06-01T12:00:00Z', dateModification: '2026-06-01T12:00:00Z' }],
            e2026_tableauBlanc_TB_ETE: { version: 1, objets: [] }
        }));
        const { id, a, b } = await tableauAPhotos(page);
        const avant = await duTrimestre(page);

        await demanderDeGarder(page, id);
        await expect(page.locator('#tableau-garder-nom')).toHaveValue(avant.fiches[0].nom);
        await expect(page.locator('#tableau-garder-avec-ecrit')).toBeChecked();
        await expect(page.locator('#tableau-garder-rappel')).toContainText('2 images');
        await expect(page.locator('#tableau-garder-remplacer')).toHaveCount(0);
        await page.locator('#tableau-garder-nom').fill('Schéma narratif');
        await page.locator('#tableau-garder-confirmer').click();
        await expect.poll(async () => (await bibliotheque(page)).fiches.length, { timeout: 15000 }).toBe(1);
        await page.evaluate(() => db.flush());

        const bib = await bibliotheque(page);
        const modele = bib.fiches[0];
        expect(modele.id).toMatch(/^TM_/);
        expect([modele.nom, modele.gardeDe, modele.source, modele.images]).toEqual(['Schéma narratif', id, 'personnel', [a.img, b.img]]);
        expect(modele.vue, 'la petite vue est un fichier').toMatch(/^TV_/);
        expect(bib.liste.map((f) => f.id).sort()).toEqual([a.img, b.img, modele.vue].sort());
        expect(bib.fichiers[modele.vue].type).toBe('image/jpeg');
        expect(bib.fichiers[modele.vue].taille, 'quelques dizaines de Ko au plus').toBeLessThan(90000);
        expect(bib.contenus[modele.id].objets.map((o) => o.k)).toEqual(['image', 'image', 'trait']);
        expect(bib.cles).toEqual(['bibliothequeTableau_' + modele.id, 'bibliothequeTableaux', 'imagesTableauxBibliotheque']);
        expect(await duTrimestre(page), 'le tableau du groupe ne change pas').toEqual(avant);

        // Le trimestre d'origine est supprimé, puis un autre est clos définitivement ; la page est rechargée deux fois.
        await activer(page, 'a2026');
        expect((await page.evaluate(() => supprimerTrimestre('h2027'))).success).toBe(true);
        expect(await page.evaluate(() => db.keysSync().filter((k) => k.indexOf('h2027') === 0))).toEqual([]);
        for (const f of [a.img, b.img, modele.vue]) expect(await fichierPresent(page, f), f + ' après la suppression').toBe(true);
        await recharger(page);
        expect((await page.evaluate(() => ClotureTrimestre.cloreDefinitivement('e2026'))).success).toBe(true);
        await recharger(page);
        for (const f of [a.img, b.img, modele.vue]) expect(await fichierPresent(page, f), f + ' après « Clore définitivement »').toBe(true);
        expect((await bibliotheque(page)).contenus[modele.id].objets.length).toBe(3);

        // De l'écran vide : la bibliothèque, puis « Utiliser dans ce trimestre ».
        await ouvrirLOutil(page);
        await page.locator('#model-vide-bibliotheque').click();
        await expect(page.locator(FENETRE)).toBeVisible();
        await expect(page.locator(FENETRE + ' #listeTableauxModeles')).toContainText('Schéma narratif');
        await expect(page.locator(FENETRE + ' #listeTableauxModeles')).toContainText('2 images');
        await expect(page.locator(FENETRE + ' .biblio2-rangee:not([data-groupe]) img.tableau-biblio-vue')).toHaveAttribute('src', /^data:image\/jpeg/);
        await boutonUtiliser(page, modele.id).click();
        await expect(page.locator(FENETRE)).toHaveCount(0);
        await expect.poll(async () => (await ouvert(page))?.id || null).not.toBeNull();
        await expect.poll(() => peint(page, 'images')).toBeGreaterThan(20000);
        expect((await memoire(page)).absentes).toBe(0);
        const la = await duTrimestre(page, 'a2026');
        expect(la.fiches.map((f) => [f.nom, f.modele, f.groupeCoursId, f.images])).toEqual([['Schéma narratif', modele.id, 'GC_AUT', [a.img, b.img]]]);
        expect(la.images.map((f) => f.id), 'les fiches des images sont inscrites au trimestre d\'arrivée ; la petite vue n\'y va pas').toEqual([a.img, b.img]);
        expect((await objets(page)).map((o) => o.k)).toEqual(['image', 'image', 'trait']);
        expect(e).toEqual([]);
    });

    test('⭐ la case décochée : seules les images viennent ; un nom déjà pris dans le groupe reçoit « (2) »', async ({ page }) => {
        await demarrer(page);
        const { id, a, b } = await tableauAPhotos(page);
        const nom = (await duTrimestre(page)).fiches[0].nom;
        const bib = await garder(page, id, { sansEcrit: true });
        const modele = bib.fiches[0];
        expect(modele.nom).toBe(nom);
        expect(bib.contenus[modele.id].objets.map((o) => o.k)).toEqual(['image', 'image']);
        expect((await duTrimestre(page)).contenus[id].objets.length, 'le tableau du groupe garde son trait').toBe(3);

        await ouvrirLaBibliotheque(page);
        await expect(page.locator(FENETRE + ' #listeTableauxDuTrimestre')).toContainText(nom);
        await boutonUtiliser(page, modele.id).click();
        await expect.poll(async () => { const o = await ouvert(page); return o && o.id !== id ? o.id : null; }).not.toBeNull();
        const la = await duTrimestre(page);
        expect(la.fiches.map((f) => f.nom).sort()).toEqual([nom, nom + ' (2)'].sort());
        expect(la.images.map((f) => f.id), 'aucune fiche en double').toEqual([a.img, b.img]);
        expect((await objets(page)).map((o) => o.k)).toEqual(['image', 'image']);
    });

    test('⭐ « Déjà gardé » : rien n\'est présélectionné ; « Remplacer » met le modèle à jour sans changer les tableaux déjà tirés ; « nouveau » en garde un second', async ({ page }) => {
        await demarrer(page);
        const { id, a, b } = await tableauAPhotos(page);
        const modele = (await garder(page, id, { nom: 'Modèle' })).fiches[0];
        // Un tableau tiré du modèle, avant le remplacement.
        await ouvrirLaBibliotheque(page);
        await boutonUtiliser(page, modele.id).click();
        await expect.poll(async () => { const o = await ouvert(page); return o && o.id !== id ? o.id : null; }).not.toBeNull();
        const tire = (await ouvert(page)).id;
        await attendreEnregistre(page);
        const contenuTire = (await duTrimestre(page)).contenus[tire];

        // Le tableau d'origine change : une photo de moins. Puis « Garder » de nouveau.
        await page.locator('#model-btn-tableaux').click();
        await page.locator('#model-tableaux-dropdown [data-action="modelisation.ouvrirTableau"][data-param="' + id + '"]').click();
        await expect.poll(async () => (await ouvert(page))?.id).toBe(id);
        await choisir(page, 'selection');
        const boite = await page.locator(SCENE).boundingBox();
        await page.mouse.click(boite.x + b.x + 20, boite.y + b.y + 20);
        await expect.poll(() => page.evaluate(() => window.modelisation.tableauOuvert().moteur.selection().map((o) => o.id))).toEqual([b.id]);
        await page.evaluate(() => window.modelisation.tableauOuvert().moteur.supprimerSelection());
        await expect.poll(async () => (await images(page)).length).toBe(1);
        await attendreEnregistre(page);

        await demanderDeGarder(page, id);
        await expect(page.locator('#tableau-garder-remplacer')).not.toBeChecked();
        await expect(page.locator('#tableau-garder-nouveau')).not.toBeChecked();
        await expect(page.locator('#tableau-garder-confirmer')).toBeDisabled();
        await expect(page.locator('#overlay-tableau-garder')).toContainText('Remplacer le modèle « Modèle »');
        await expect(page.locator('#tableau-garder-nom'), 'le nom du modèle lié est proposé').toHaveValue('Modèle');
        await page.locator('#tableau-garder-remplacer').check();
        await expect(page.locator('#tableau-garder-confirmer')).toBeEnabled();
        await page.locator('#tableau-garder-confirmer').click();
        await expect.poll(async () => (await bibliotheque(page)).fiches[0].images.length, { timeout: 15000 }).toBe(1);
        await page.evaluate(() => db.flush());
        const apres = await bibliotheque(page);
        expect(apres.fiches.map((f) => [f.id, f.images])).toEqual([[modele.id, [a.img]]]);
        expect(apres.fiches[0].vue, 'une vue neuve').not.toBe(modele.vue);
        expect(await fichierPresent(page, modele.vue), 'l\'ancienne vue est retirée').toBe(false);
        expect(apres.liste.map((f) => f.id).sort()).toEqual([a.img, apres.fiches[0].vue].sort());
        expect(await fichierPresent(page, b.img), 'le tableau tiré désigne encore la photo').toBe(true);
        expect((await duTrimestre(page)).contenus[tire], 'le tableau déjà tiré ne change pas').toEqual(contenuTire);

        const deux = await garder(page, id, { nom: 'Second', choix: 'nouveau' });
        expect(deux.fiches.map((f) => f.nom).sort()).toEqual(['Modèle', 'Second']);
    });

    test('⭐ supprimer un modèle : ses fichiers restent tant qu\'un tableau les désigne, et partent avec le dernier', async ({ page }) => {
        await demarrer(page);
        // Le trait vient d'être tracé : « Garder » enregistre le tableau ouvert d'abord, le modèle reçoit le dernier trait.
        const { id, a, b } = await tableauAPhotos(page, { sansAttendre: true });
        const gardee = await garder(page, id, { nom: 'À supprimer' });
        const modele = gardee.fiches[0];
        expect(gardee.contenus[modele.id].objets.map((o) => o.k)).toEqual(['image', 'image', 'trait']);
        // Le tableau d'origine est supprimé : la bibliothèque désigne encore les photos.
        await supprimerLeTableau(page, id);
        await expect.poll(async () => (await duTrimestre(page)).fiches.length).toBe(0);
        for (const f of [a.img, b.img]) expect(await fichierPresent(page, f), f + ' reste : le modèle le désigne').toBe(true);
        expect((await duTrimestre(page)).images).toEqual([]);

        await ouvrirLOutil(page);
        await page.locator('#model-vide-bibliotheque').click();
        await expect(page.locator(FENETRE)).toBeVisible();
        await page.locator(FENETRE + ' [data-action="tableauBlancBibliotheque.supprimer"][data-param="' + modele.id + '"]').evaluate((b) => b.click());
        await page.getByRole('dialog').filter({ hasText: 'Supprimer le modèle' }).getByRole('button', { name: 'Supprimer', exact: true }).click();
        await expect.poll(async () => (await bibliotheque(page)).fiches.length).toBe(0);
        await page.evaluate(() => db.flush());
        const bib = await bibliotheque(page);
        expect(bib.liste).toEqual([]);
        expect(bib.cles.filter((k) => k.indexOf('bibliothequeTableau_') === 0)).toEqual([]);
        for (const f of [a.img, b.img, modele.vue]) expect(await fichierPresent(page, f), f + ' est retiré').toBe(false);
    });
});

test.describe('bibliothèque de tableaux · le codex', () => {
    test('⭐ codex enregistré, ouvert sur un appareil vide : le modèle y est avec sa vue et ses photos, et se laisse utiliser par l\'écran', async ({ page, browser }) => {
        test.slow();   // deux appareils : le double de chargements
        await demarrer(page);
        const { id, a, b } = await tableauAPhotos(page);
        const modele = (await garder(page, id, { nom: 'Modèle qui voyage' })).fiches[0];
        // Le tableau d'origine est supprimé : SEULE la bibliothèque désigne les photos dans ce codex.
        await supprimerLeTableau(page, id);
        await expect.poll(async () => (await duTrimestre(page)).fiches.length).toBe(0);
        const rendu = await page.evaluate(async () => {
            window.SecuriteExportPreview.previewZipEtConfirmer = async () => true;
            const codex = await Codex.generer({ nom: 'Codex du banc', confirmerCopiesManquantes: async () => true });
            const zip = await JSZip.loadAsync(await codex.blob.arrayBuffer());
            const donnees = JSON.parse(await zip.file('donnees.json').async('string'));
            const o = new Uint8Array(await codex.blob.arrayBuffer());
            let binaire = '';
            for (let i = 0; i < o.length; i += 0x8000) binaire += String.fromCharCode.apply(null, o.subarray(i, i + 0x8000));
            return { b64: btoa(binaire), entrees: Object.keys(zip.files), cles: Object.keys(donnees).filter((k) => /bibliothequeTableau|TableauxBibliotheque/.test(k)).sort() };
        });
        expect(rendu.cles).toEqual(['bibliothequeTableau_' + modele.id, 'bibliothequeTableaux', 'imagesTableauxBibliotheque']);
        for (const f of [a.img, b.img, modele.vue]) expect(rendu.entrees.filter((x) => x.indexOf(f) !== -1).length, f + ' est dans le codex').toBeGreaterThanOrEqual(1);

        const contexte = await browser.newContext({ viewport: { width: 1180, height: 820 } });
        const ailleurs = await contexte.newPage();
        const e = erreurs(ailleurs);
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
        await recharger(ailleurs);
        const la = await bibliotheque(ailleurs);
        expect(la.fiches.map((f) => [f.id, f.nom, f.images, f.vue])).toEqual([[modele.id, 'Modèle qui voyage', [a.img, b.img], modele.vue]]);
        for (const f of [a.img, b.img, modele.vue]) expect(la.fichiers[f], f + ' est rangé sur l\'appareil neuf, après le démarrage').not.toBeNull();
        expect(await ailleurs.evaluate(() => db.getSync('bibliothequeTableau_' + db.getSync('bibliothequeTableaux')[0].id, 'INVISIBLE')), 'le contenu n\'est pas lu au démarrage').toBe('INVISIBLE');

        await ouvrirLOutil(ailleurs);
        await ailleurs.locator('#model-vide-bibliotheque').click();
        await expect(ailleurs.locator(FENETRE + ' .biblio2-rangee:not([data-groupe]) img.tableau-biblio-vue')).toHaveAttribute('src', /^data:image\/jpeg/);
        await boutonUtiliser(ailleurs, modele.id).click();
        await expect.poll(async () => (await ouvert(ailleurs))?.id || null).not.toBeNull();
        await expect.poll(() => peint(ailleurs, 'images')).toBeGreaterThan(20000);
        expect((await memoire(ailleurs)).absentes).toBe(0);
        await contexte.close();
        expect(e).toEqual([]);
    });
});

test.describe('bibliothèque de tableaux · démo, trimestre clos', () => {
    test('⭐ en démo : « Garder » n\'écrit rien dans la vraie bibliothèque ; un modèle s\'y utilise ; ni le retrait des copies du démo ni la démo quittée ne retirent ses fichiers', async ({ page }) => {
        await demarrer(page);
        const { id, a, b } = await tableauAPhotos(page);
        const modele = (await garder(page, id, { nom: 'Modèle réel' })).fiches[0];
        // Le tableau d'origine est supprimé : SEULE la bibliothèque désigne les photos quand la démo sera quittée.
        await supprimerLeTableau(page, id);
        await expect.poll(async () => (await duTrimestre(page)).fiches.length).toBe(0);
        await page.evaluate(() => db.flush());
        const avant = await bibliotheque(page);
        await page.evaluate(async () => { await activerModeDemo(); await db.flush(); });
        await recharger(page);
        expect(await page.evaluate(() => db.getSync('trimestreActif', null) || (obtenirTrimestreActif() || {}).id)).toBe('demo');
        await ouvrirLOutil(page);
        const enDemo = await nouveauTableau(page);
        await tracer(page, [100, 300], [300, 340]);
        await attendreEnregistre(page);
        // Le geste n'est pas offert ; appelé quand même, il refuse et n'écrit rien.
        await page.locator('#model-btn-tableaux').click();
        await expect(page.locator('#model-tableaux-dropdown [data-action="tableauBlancBibliotheque.garder"]')).toHaveCount(0);
        await page.keyboard.press('Escape');
        await page.evaluate((id) => window.tableauBlancBibliotheque.garder(id), enDemo);
        await expect(page.locator('#overlay-tableau-garder')).toHaveCount(0);
        expect(await page.evaluate((id) => window.TableauBlancBibliotheque.garder({ trimestreId: 'demo', id }, { nom: 'Forcé' }), enDemo)).toBeNull();
        expect((await bibliotheque(page)).fiches).toEqual(avant.fiches);

        // Utiliser un vrai modèle en démo : le tableau est du démo, les fichiers restent ceux de la bibliothèque.
        await page.evaluate(() => window.tableauBlancBibliotheque.ouvrir());
        await expect(page.locator(FENETRE)).toBeVisible();
        await expect(page.locator(FENETRE + ' [data-action="tableauBlancBibliotheque.garder"]')).toHaveCount(0);
        await boutonUtiliser(page, modele.id).click();
        await expect.poll(async () => { const o = await ouvert(page); return o && o.id !== enDemo ? o.id : null; }).not.toBeNull();
        await expect.poll(() => peint(page, 'images')).toBeGreaterThan(20000);
        await attendreEnregistre(page);

        // « Retirer les productions importées » (le retrait des copies du démo) ne prend pas les fichiers de la bibliothèque.
        const plan = await page.evaluate(async () => Object.keys((await planDuRetraitDesCopiesDuDemo()).ids));
        expect(plan.filter((x) => [a.img, b.img, modele.vue].indexOf(x) !== -1), 'aucun fichier de la bibliothèque dans le plan du retrait').toEqual([]);
        await page.evaluate(async () => { await retirerCopiesDuDemo(); await db.flush(); });
        for (const f of [a.img, b.img, modele.vue]) expect(await fichierPresent(page, f), f + ' après le retrait des copies du démo').toBe(true);
        await page.evaluate(async () => { await desactiverModeDemo(); await db.flush(); });
        await recharger(page);
        const apres = await bibliotheque(page);
        expect(apres.fiches).toEqual(avant.fiches);
        for (const f of [a.img, b.img, modele.vue]) expect(apres.fichiers[f], f + ' après la démo').not.toBeNull();
    });

    test('⭐ trimestre clos : garder est permis (il ne change pas), utiliser est refusé', async ({ page }) => {
        const fiche = { id: 'TB_CLOS', nom: 'Tableau de l\'automne', fond: 'quadrille', groupeCoursId: 'GC_AUT', dateCreation: '2026-10-01T12:00:00Z', dateModification: '2026-10-01T12:00:00Z' };
        const contenu = { version: 1, objets: [{ id: 't1', k: 'trait', o: 'stylo', c: '#111111', e: 2, p: [100, 100, 0, 300, 200, 0] }, { id: 'x1', k: 'inconnu-de-cette-version', z: 4 }] };
        await demarrer(page, Object.assign({}, ESPACE, {
            trimestres: [Object.assign({}, TRIMESTRES[0], { archive: true, actif: true }), Object.assign({}, TRIMESTRES[1], { actif: false })],
            trimestreActif: 'a2026', a2026_tableauxBlancs: [fiche], a2026_tableauBlanc_TB_CLOS: contenu,
            bibliothequeTableaux: [{ id: 'TM_DEJA', nom: 'Modèle déjà là', fond: 'uni', source: 'personnel', dateCreation: '2026-11-01T12:00:00Z', dateModification: '2026-11-01T12:00:00Z' }],
            bibliothequeTableau_TM_DEJA: { version: 1, objets: [] }
        }));
        await ouvrirLOutil(page);
        const avant = await duTrimestre(page, 'a2026');
        const bib = await garder(page, 'TB_CLOS', { nom: 'Gardé d\'un trimestre clos' });
        const modele = bib.fiches.filter((f) => f.id !== 'TM_DEJA')[0];
        expect(modele.gardeDe).toBe('TB_CLOS');
        expect(bib.contenus[modele.id].objets, 'un objet d\'un type inconnu est gardé tel quel').toEqual(contenu.objets);
        expect(await duTrimestre(page, 'a2026')).toEqual(avant);

        await page.evaluate(() => window.tableauBlancBibliotheque.ouvrir());
        await expect(page.locator(FENETRE)).toBeVisible();
        await boutonUtiliser(page, 'TM_DEJA').click();
        await page.evaluate(() => db.flush());
        expect((await duTrimestre(page, 'a2026')).fiches.map((f) => f.id)).toEqual(['TB_CLOS']);
        // Même appelé sans la fenêtre.
        await page.evaluate(() => window.tableauBlancBibliotheque.utiliser('TM_DEJA'));
        expect((await duTrimestre(page, 'a2026')).fiches.map((f) => f.id)).toEqual(['TB_CLOS']);
    });
});

test.describe('bibliothèque de tableaux · la fenêtre', () => {
    const modeles = (n) => Array.from({ length: n }, (_, i) => ({ id: 'TM_' + i, nom: 'Modèle ' + (i + 1), fond: 'uni', source: i === 0 ? 'luciole' : 'personnel', dateCreation: '2026-11-01T12:00:00Z', dateModification: '2026-11-' + String(10 + i) + 'T12:00:00Z' }));

    test('renommer, classer dans un dossier, et le modèle fourni par Luciole ne se renomme ni ne se supprime', async ({ page }) => {
        const espace = Object.assign({}, ESPACE, { bibliothequeTableaux: modeles(3) });
        modeles(3).forEach((m) => { espace['bibliothequeTableau_' + m.id] = { version: 1, objets: [] }; });
        await demarrer(page, espace);
        await ouvrirLOutil(page);
        await page.locator('#model-vide-bibliotheque').click();
        const liste = page.locator(FENETRE + ' #listeTableauxModeles');
        await expect(liste).toContainText('Fourni par Luciole');
        const html = await liste.innerHTML();
        expect(html.indexOf('Modèle 3'), 'le plus récent d\'abord').toBeLessThan(html.indexOf('Modèle 2'));
        expect(await page.locator(FENETRE + ' [data-action="tableauBlancBibliotheque.renommer"]').evaluateAll((l) => l.map((b) => b.dataset.param).sort())).toEqual(['TM_1', 'TM_2']);
        expect(await page.locator(FENETRE + ' [data-action="tableauBlancBibliotheque.supprimer"]').evaluateAll((l) => l.map((b) => b.dataset.param).sort())).toEqual(['TM_1', 'TM_2']);
        // Les cibles tactiles des gestes de passage.
        for (const b of await page.locator(FENETRE + ' [data-action="tableauBlancBibliotheque.utiliser"]').all()) {
            const r = await b.boundingBox();
            expect(Math.min(r.width, r.height), 'cible de 44 px').toBeGreaterThanOrEqual(44);
        }
        // Un nom hostile reste du texte.
        await page.evaluate(() => { window.TableauBlancBibliotheque.renommer('TM_1', '<img src=x onerror=window.__perce=1>'); });
        await page.evaluate(() => window.afficherBibliothequeTableaux());
        await expect(liste).toContainText('<img src=x onerror=window.__perce=1>');
        expect(await page.evaluate(() => window.__perce || 0)).toBe(0);
        expect(await liste.locator('img[src="x"]').count()).toBe(0);
    });
});

// BREAK-TESTS : dits dans le rapport du lot (plans de travail/RAPPORT-2026-12-28-tableau-blanc-lot-C2-a.md, § preuves).
