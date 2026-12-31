import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
import { fichiersEnBaseSousWebkit } from './harness/fichiers-en-base-webkit.js';

// =======================================================================
// « RECEVOIR LES PRODUCTIONS », UN ZIP DE LÉA AUX NOMS DIFFICILES — 31 DÉCEMBRE 2026 (1.318.1, B2)
// =======================================================================
// Homonymes, accents retirés, pages dans le désordre, DA inconnu, photos de téléphone, fichiers illisibles :
// chaque fichier va à la bonne personne, le reste est signalé. Noms et images fictifs.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const LISTE = '9990001, Tremblay, Léa\n9990002, Tremblay, Léo\n9990003, Gagnon-Roy, Béatrice\n9990004, Côté, Zoé\n9990005, Martin, Lou\n9990006, Martineau, Yann';
const lea = (qui, da, page, heure) => `${qui}_${da}_Journal de lecture n 1${page}__Remis_le_2027-01-05_${heure}.png`;
// [nom dans le ZIP, à qui il va]
const REMISES = [
    [lea('Tremblay_Léa', '9990001', '', '09h00m00s'), '9990001'],
    [lea('Tremblay_Léo', '9990002', '', '09h01m00s'), '9990002'],
    [lea('Gagnon-Roy_Béatrice', '9990003', '-p2', '09h02m00s'), '9990003'],
    [lea('Gagnon-Roy_Béatrice', '9990003', '-p1', '09h03m00s'), '9990003'],
    ['Cote_Zoe_Journal.png', '9990004'],
    ['Martineau_Yann.png', '9990006'],
];
const A_CHOISIR = ['Tremblay.png', lea('Inconnu_Max', '9999999', '', '09h04m00s'), 'IMG_20270105_091233.png', 'IMG_20270105_091301.png'];

test('chaque fichier à la bonne personne, le reste signalé, deux photos du même jour jamais réunies', async ({ page }) => {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    const rappel = page.locator('#overlay-backup-reminder.actif');
    await page.addLocatorHandler(rappel, () => rappel.getByRole('button', { name: 'Plus tard' }).click());
    await page.setViewportSize({ width: 1180, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await fichiersEnBaseSousWebkit(page);
    await page.goto('file://' + path.join(racine, 'index.html'));
    await attendreApplication(page);
    await page.evaluate(() => { window.AccueilDemarches.basculer('recevoir-les-productions'); window.VueSimple.aller('classe'); });
    await page.locator('#vs-liste').fill(LISTE);
    await page.locator('[data-action="VueSimple.creerClasse"]').click();
    await expect(page.locator('#simple-classe-contenu .vs-succes')).toBeVisible();
    await page.evaluate(async () => {
        const coursId = db.getSync(cle('groupesCours'), [])[0].coursId;
        await modifierEtAnnoncer(cle('productions'), (l) => (l || []).concat([{ id: 'PROD_1', titre: 'Journal de lecture n° 1', type: 'travail', ponderation: 10, coursId }]), []);
        window.afficherSection('accueil');
    });
    await page.locator('[data-demarche="recevoir-les-productions"]').getByRole('button', { name: 'Commencer', exact: true }).click();
    await page.locator('#dr-production').selectOption('PROD_1');

    // Le ZIP : chaque image a une largeur à elle, qui la fait reconnaître après l'importation.
    const zip = await page.evaluateHandle(async (noms) => {
        const z = new JSZip();
        for (const [i, nom] of noms.entries()) {
            const c = document.createElement('canvas'); c.width = 300 + i; c.height = 400;
            c.getContext('2d').fillRect(0, 0, 10 + i, 10);
            z.file(nom, await new Promise((ok) => c.toBlob(ok, 'image/png')));
        }
        z.file('Martin_Lou_9990005_Journal.docx', 'xx');
        z.file('Martin_Lou_9990005_vide.pdf', '');
        z.file('__MACOSX/._Tremblay.png', 'xx');
        const d = new DataTransfer();
        d.items.add(new File([await z.generateAsync({ type: 'blob' })], 'Remises.zip', { type: 'application/zip' }));
        return d;
    }, REMISES.map((r) => r[0]).concat(A_CHOISIR));
    await page.dispatchEvent('#dr-zone', 'drop', { dataTransfer: zip });

    const ecran = page.locator('#demarche-recevoir-contenu');
    await expect(ecran).toContainText('4 productions sans étudiant·e');
    await expect(page.getByText('10 fichiers lus, 2 écartés').first()).toBeVisible();
    await expect(page.getByText('Martin_Lou_9990005_Journal.docx, Martin_Lou_9990005_vide.pdf').first()).toBeVisible();
    const file = await page.evaluate(() => travauxImport.obtenirFileDAttente().map((f) => [f.nomFichier, (f.etudiantAssocie || {}).da || '', f.groupeDocumentId]));
    expect(Object.fromEntries(file.map((f) => [f[0], f[1]]))).toEqual(Object.fromEntries(REMISES.concat(A_CHOISIR.map((n) => [n, '']))));
    expect(file.filter((f) => f[1] === '9990003').map((f) => f[0].match(/-p\d/)[0]), 'les pages dans l’ordre').toEqual(['-p1', '-p2']);
    expect(file.filter((f) => /^IMG_/.test(f[0])).map((f) => f[2]), 'deux photos, deux productions').toEqual(['', '']);

    await ecran.getByRole('button', { name: 'Importer 9 productions' }).click();
    await page.locator('#pipeline-modal-overlay').getByRole('button', { name: 'Oui, importer' }).click();
    await expect(ecran.locator('.vs-titre')).toHaveText('Classées', { timeout: 20000 });
    const lire = () => page.evaluate(async () => {
        const r = [];
        for (const f of db.getSync(cle('fichiersTravaux'), [])) {
            const b = await travauxStockage.recupererBlob(f.id);
            r.push([String(f.etudiantDA || ''), b && /^image/.test(b.type) ? (await createImageBitmap(b)).width : (b && b.type) || 'rien']);
        }
        return r.sort((a, b) => String(a).localeCompare(String(b)));
    });
    const recus = await lire();
    const de = (da) => recus.filter((r) => r[0] === da).map((r) => r[1]);
    expect([de('9990001'), de('9990002'), de('9990004'), de('9990006')]).toEqual([[300], [301], [304], [305]]);
    expect(de('9990003'), 'deux pages, un PDF').toEqual(['application/pdf']);
    expect(de('9990005'), 'rien pour Lou, dont les fichiers étaient illisibles').toEqual([]);
    expect(recus.filter((r) => !/^999000/.test(r[0])), 'les quatre autres gardés, sans personne').toHaveLength(4);

    await page.evaluate(() => db.flush());
    await page.reload();
    await attendreApplication(page);
    expect(await lire(), 'la même chose après un rechargement').toEqual(recus);
    expect(erreurs).toEqual([]);
});
